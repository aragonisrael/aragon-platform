import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const AUTH_EMAIL_DOMAIN = 'aragon.auth';
const AUTH_EMAIL_LOCAL_ALIASES = {
  לוגיסטיקה: 'logistics',
};
const ASCII_LOCAL_RE = /^[a-zA-Z0-9._+-]+$/;
const PROVISIONER_ROLES = new Set(['admin', 'instructor', 'temp_instructor', 'unicorn']);
const MIGRATE_ROLES = new Set(['admin']);

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

function getAdminClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('Supabase service role env is missing');
  return createClient(url, key);
}

function authEmailFromUser(user) {
  const raw = String(user.username || '').trim();
  if (!raw) return null;
  if (AUTH_EMAIL_LOCAL_ALIASES[raw]) {
    return `${AUTH_EMAIL_LOCAL_ALIASES[raw]}@${AUTH_EMAIL_DOMAIN}`;
  }
  if (ASCII_LOCAL_RE.test(raw)) {
    return `${raw.toLowerCase()}@${AUTH_EMAIL_DOMAIN}`;
  }
  return `uid${user.id}@${AUTH_EMAIL_DOMAIN}`;
}

function readRequestPassword(body) {
  const password = String(body?.password || '').trim();
  if (password.length < 8) return null;
  return password;
}

async function requireCaller(req, allowedRoles) {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return { error: jsonResponse({ ok: false, error: 'Missing auth' }, 401) };
  }

  const url = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  if (!url || !anonKey) {
    return { error: jsonResponse({ ok: false, error: 'Missing anon env' }, 500) };
  }

  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userErr } = await userClient.auth.getUser();
  if (userErr || !userData?.user) {
    return { error: jsonResponse({ ok: false, error: 'Invalid session' }, 401) };
  }

  const admin = getAdminClient();
  const { data: profile } = await admin
    .from('users')
    .select('username, role')
    .eq('auth_user_id', userData.user.id)
    .maybeSingle();

  if (!profile || !allowedRoles.has(profile.role)) {
    return { error: jsonResponse({ ok: false, error: 'Forbidden' }, 403) };
  }

  return { admin, profile };
}

function callerMayProvision(callerRole, targetRole) {
  if (callerRole === 'admin') return true;
  if (callerRole === 'instructor' || callerRole === 'temp_instructor') {
    return targetRole === 'student';
  }
  if (callerRole === 'unicorn') return targetRole === 'unicorn_student';
  return false;
}

async function provisionOne(admin, user, password) {
  if (user.auth_user_id) {
    return { username: user.username, status: 'already_linked', auth_user_id: user.auth_user_id };
  }

  const email = authEmailFromUser(user);
  if (!email) {
    return { username: user.username, status: 'error', error: 'Cannot build auth email' };
  }

  if (!password) {
    return { username: user.username, status: 'error', error: 'Password required' };
  }

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      app_username: user.username,
      app_role: user.role,
      app_user_id: user.id,
    },
  });

  if (createErr) {
    const { data: listData, error: listErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listErr) {
      return { username: user.username, status: 'error', error: createErr.message };
    }
    const existing = (listData?.users || []).find((u) => (u.email || '').toLowerCase() === email.toLowerCase());
    if (!existing) {
      return { username: user.username, status: 'error', error: createErr.message };
    }

    const { error: linkErr } = await admin
      .from('users')
      .update({ auth_user_id: existing.id })
      .eq('id', user.id);

    if (linkErr) {
      return { username: user.username, status: 'error', error: linkErr.message };
    }
    return { username: user.username, status: 'linked_existing', auth_user_id: existing.id, email };
  }

  const authUserId = created.user?.id;
  if (!authUserId) {
    return { username: user.username, status: 'error', error: 'Auth user missing id' };
  }

  const { error: linkErr } = await admin
    .from('users')
    .update({ auth_user_id: authUserId })
    .eq('id', user.id);

  if (linkErr) {
    return { username: user.username, status: 'error', error: linkErr.message, auth_user_id: authUserId };
  }

  return { username: user.username, status: 'created', auth_user_id: authUserId, email };
}

async function provisionList(admin, users, password) {
  const results = [];
  for (const user of users || []) {
    results.push(await provisionOne(admin, user, password));
  }
  const created = results.filter((r) => r.status === 'created' || r.status === 'linked_existing').length;
  const failed = results.filter((r) => r.status === 'error').length;
  const skipped = results.filter((r) => r.status === 'already_linked').length;
  return {
    ok: failed === 0,
    summary: { total: results.length, created, failed, skipped },
    results,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const body = await req.json().catch(() => ({}));
    const mode = body?.mode || 'one';

    if (mode === 'one' || mode === 'provision_many') {
      const gate = await requireCaller(req, PROVISIONER_ROLES);
      if (gate.error) return gate.error;
      const admin = gate.admin;
      const callerRole = gate.profile.role;
      const password = readRequestPassword(body);
      if (!password) {
        return jsonResponse({ ok: false, error: 'Password required' }, 400);
      }

      if (mode === 'one') {
        const userId = Number(body?.userId);
        if (!userId) return jsonResponse({ ok: false, error: 'userId required' }, 400);

        const { data: user, error } = await admin
          .from('users')
          .select('id, username, role, auth_user_id')
          .eq('id', userId)
          .single();

        if (error || !user) {
          return jsonResponse({ ok: false, error: error?.message || 'User not found' }, 404);
        }
        if (!callerMayProvision(callerRole, user.role)) {
          return jsonResponse({ ok: false, error: 'Forbidden' }, 403);
        }

        const result = await provisionOne(admin, user, password);
        return jsonResponse({ ok: result.status !== 'error', result });
      }

      const userIds = Array.isArray(body?.userIds) ? body.userIds.map(Number).filter(Boolean) : [];
      if (!userIds.length) return jsonResponse({ ok: false, error: 'userIds required' }, 400);

      const { data: users, error } = await admin
        .from('users')
        .select('id, username, role, auth_user_id')
        .in('id', userIds);

      if (error) return jsonResponse({ ok: false, error: error.message }, 500);
      if ((users || []).some((user) => !callerMayProvision(callerRole, user.role))) {
        return jsonResponse({ ok: false, error: 'Forbidden' }, 403);
      }
      return jsonResponse(await provisionList(admin, users, password));
    }

    if (mode === 'migrate_instructors' || mode === 'migrate_students') {
      const gate = await requireCaller(req, MIGRATE_ROLES);
      if (gate.error) return gate.error;
      return jsonResponse({
        ok: false,
        error: 'Password must be provided in the request',
      }, 400);
    }

    return jsonResponse({ ok: false, error: 'Unknown mode' }, 400);
  } catch (err) {
    console.error(err);
    return jsonResponse({ ok: false, error: String(err) }, 500);
  }
});
