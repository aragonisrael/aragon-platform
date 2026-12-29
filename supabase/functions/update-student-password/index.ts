import { createClient } from 'npm:@supabase/supabase-js@2';

const ALLOWED_ORIGINS = new Set([
  'https://www.aragon.co.il',
  'https://aragon.co.il',
  'https://aragon-platform.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

const MISSING_AUTH_MESSAGE = 'לתלמיד אין משתמש כניסה מקושר';
const RESETTABLE_ROLES = new Set(['student', 'unicorn_student']);

function corsHeaders(req: Request) {
  const origin = req.headers.get('Origin') || '';
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
  if (
    ALLOWED_ORIGINS.has(origin) ||
    origin.startsWith('http://localhost:') ||
    origin.startsWith('http://127.0.0.1:')
  ) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(req) },
  });
}

function getAdminClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Supabase service role env is missing');
  return createClient(url, key);
}

async function requireResetCaller(req: Request) {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return { error: json(req, { ok: false, error: 'צריך להתחבר כדי לאפס סיסמה' }, 401) };
  }

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  if (!url || !anonKey) {
    return { error: json(req, { ok: false, error: 'Missing anon env' }, 500) };
  }

  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData?.user) {
    return { error: json(req, { ok: false, error: 'Invalid session' }, 401) };
  }

  const admin = getAdminClient();
  const { data: profile } = await admin
    .from('users')
    .select('id, username, role, is_active')
    .eq('auth_user_id', userData.user.id)
    .maybeSingle();

  if (!profile || profile.is_active === false || (profile.role !== 'admin' && profile.role !== 'unicorn')) {
    return { error: json(req, { ok: false, error: 'אין הרשאה לאפס סיסמה' }, 403) };
  }

  return { admin, profile };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders(req) });
  }

  if (req.method !== 'POST') {
    return json(req, { ok: false, error: 'Method not allowed' }, 405);
  }

  try {
    const gate = await requireResetCaller(req);
    if ('error' in gate && gate.error) return gate.error;
    const admin = gate.admin!;
    const caller = gate.profile!;

    const body = await req.json().catch(() => ({}));
    const userId = Number(body?.userId);
    const password = String(body?.password || '').trim();

    if (!userId) {
      return json(req, { ok: false, error: 'חסר מזהה תלמיד' }, 400);
    }
    if (password.length < 8) {
      return json(req, { ok: false, error: 'הסיסמה חייבת להכיל לפחות 8 תווים' }, 400);
    }

    const { data: student, error: studentErr } = await admin
      .from('users')
      .select('id, username, role, auth_user_id')
      .eq('id', userId)
      .maybeSingle();

    if (studentErr || !student) {
      return json(req, { ok: false, error: 'התלמיד לא נמצא' }, 404);
    }
    if (!RESETTABLE_ROLES.has(student.role)) {
      return json(req, { ok: false, error: 'אפשר לעדכן סיסמה רק לתלמיד' }, 400);
    }
    if (caller.role === 'unicorn' && student.role !== 'unicorn_student') {
      return json(req, { ok: false, error: 'אין הרשאה לאפס סיסמה' }, 403);
    }
    if (caller.role === 'admin' && student.role !== 'student' && student.role !== 'unicorn_student') {
      return json(req, { ok: false, error: 'אפשר לעדכן סיסמה רק לתלמיד' }, 400);
    }
    if (!student.auth_user_id) {
      return json(req, { ok: false, error: MISSING_AUTH_MESSAGE, code: 'missing_auth_user' }, 409);
    }

    const { error: authErr } = await admin.auth.admin.updateUserById(student.auth_user_id, {
      password,
    });
    if (authErr) {
      console.error(authErr);
      return json(req, { ok: false, error: 'עדכון סיסמת הכניסה נכשל' }, 500);
    }

    return json(req, { ok: true });
  } catch (err) {
    console.error(err);
    return json(req, { ok: false, error: 'עדכון הסיסמה נכשל' }, 500);
  }
});
