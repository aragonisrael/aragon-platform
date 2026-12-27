import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

const CLAIM_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const MAX_SCENE_CHARS = 400_000;
const MAX_THUMB_CHARS = 80_000;
const MAX_PENDING = 400;
const PLAY_TTL_MS = 2 * 60 * 60 * 1000;
const CLAIM_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ALLOWED_ORIGINS = new Set([
  'https://www.aragon.co.il',
  'https://aragon.co.il',
  'https://aragon-platform.vercel.app',
  'https://aragon-vr-git-cursor-headset-vie-40bd62-info-33284744s-projects.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
]);
const BAD_WORDS = ['זין', 'כוס', 'שרמוט', 'מניאק', 'fuck', 'shit', 'sex'];

type Admin = SupabaseClient;

function corsHeaders(req: Request) {
  const origin = req.headers.get('Origin') || '';
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
  if (ALLOWED_ORIGINS.has(origin) || origin.startsWith('http://localhost:') || origin.startsWith('http://127.0.0.1:')) {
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

function logStatus(action: string, status: number) {
  console.log(JSON.stringify({ action, status }));
}

function clientIp(req: Request) {
  const forwarded = req.headers.get('x-forwarded-for') || '';
  const first = forwarded.split(',')[0]?.trim();
  return first || req.headers.get('cf-connecting-ip') || 'unknown';
}

function adminClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('missing admin env');
  return createClient(url, key);
}

function anonClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  if (!url || !key) throw new Error('missing anon env');
  return createClient(url, key);
}

function authEmailFromUser(username: string, userId: number) {
  const raw = String(username || '').trim();
  if (!raw) return null;
  if (raw === 'לוגיסטיקה') return 'logistics@aragon.auth';
  if (raw === 'יוניקורן') return 'unicorn@aragon.auth';
  if (/^[a-zA-Z0-9._+-]+$/.test(raw)) return `${raw.toLowerCase()}@aragon.auth`;
  return `uid${userId}@aragon.auth`;
}

async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function randomCode() {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => CLAIM_ALPHABET[b % CLAIM_ALPHABET.length]).join('');
}

function randomToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

async function readLimit(admin: Admin, key: string, windowMs: number) {
  const { data } = await admin.from('student_world_rate_limits').select('window_start, count').eq('key', key).maybeSingle();
  if (!data || Date.now() - new Date(data.window_start).getTime() > windowMs) {
    return { count: 0, fresh: true };
  }
  return { count: data.count, fresh: false };
}

async function bumpLimit(admin: Admin, key: string, windowMs: number) {
  const current = await readLimit(admin, key, windowMs);
  if (current.fresh) {
    await admin.from('student_world_rate_limits').upsert({
      key,
      window_start: new Date().toISOString(),
      count: 1,
    });
    return 1;
  }
  const next = current.count + 1;
  await admin.from('student_world_rate_limits').update({ count: next }).eq('key', key);
  return next;
}

async function hitLimit(admin: Admin, key: string, max: number, windowMs: number) {
  const current = await readLimit(admin, key, windowMs);
  if (current.count >= max) return true;
  await bumpLimit(admin, key, windowMs);
  return false;
}

async function isLimited(admin: Admin, key: string, max: number, windowMs: number) {
  const current = await readLimit(admin, key, windowMs);
  return current.count >= max;
}

async function deleteExpiredPending(admin: Admin) {
  await admin.from('student_worlds').delete().is('student_id', null).lt('claim_expires_at', new Date().toISOString());
}

function sceneOk(scene: unknown) {
  if (!scene || typeof scene !== 'object' || Array.isArray(scene)) return false;
  return JSON.stringify(scene).length <= MAX_SCENE_CHARS;
}

function thumbOk(thumbnail: unknown) {
  if (thumbnail == null || thumbnail === '') return true;
  return typeof thumbnail === 'string' && thumbnail.length <= MAX_THUMB_CHARS;
}

function cleanTitle(raw: unknown, fallback: string) {
  const title = String(raw || fallback).trim().slice(0, 40);
  const lower = title.toLowerCase();
  if (!title || BAD_WORDS.some((word) => lower.includes(word))) return fallback;
  return title;
}

async function studentFromJwt(req: Request, admin: Admin) {
  const header = req.headers.get('Authorization') || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await userClient.auth.getUser();
  if (error || !data?.user) return null;
  const { data: profile } = await admin
    .from('users')
    .select('id, username, role, is_active, auth_user_id')
    .eq('auth_user_id', data.user.id)
    .maybeSingle();
  if (!profile || profile.role !== 'student' || profile.is_active === false) return null;
  return profile;
}

async function worldsForStudent(admin: Admin, studentId: number) {
  const { data } = await admin
    .from('student_worlds')
    .select('id, title, thumbnail, created_at, updated_at')
    .eq('student_id', studentId)
    .order('created_at', { ascending: true });
  return data || [];
}

async function nextTitle(admin: Admin, studentId: number) {
  const worlds = await worldsForStudent(admin, studentId);
  const used = new Set(worlds.map((world) => world.title));
  for (let n = 1; n <= 3; n += 1) {
    const title = `העולם שלי ${n}`;
    if (!used.has(title)) return title;
  }
  return `העולם שלי ${worlds.length + 1}`;
}

async function attachWorld(
  admin: Admin,
  studentId: number,
  pending: { id: string; scene: unknown; thumbnail: string | null },
  replaceId?: string,
) {
  const worlds = await worldsForStudent(admin, studentId);
  if (worlds.length >= 3) {
    if (!replaceId) {
      return { error: 'limit', worlds };
    }
    const owned = worlds.find((world) => world.id === replaceId);
    if (!owned) return { error: 'replace' };
    await admin.from('student_worlds').delete().eq('id', replaceId).eq('student_id', studentId);
  }
  const title = await nextTitle(admin, studentId);
  const { data, error } = await admin
    .from('student_worlds')
    .update({
      student_id: studentId,
      title,
      claim_code: null,
      claim_expires_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', pending.id)
    .is('student_id', null)
    .select('id, title, thumbnail, created_at, updated_at')
    .maybeSingle();
  if (error || !data) return { error: 'claim' };
  return { world: data };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(req) });
  }
  if (req.method !== 'POST') {
    logStatus('method', 405);
    return json(req, { ok: false, error: 'method' }, 405);
  }

  let action = '';
  try {
    const body = await req.json();
    action = String(body?.action || '');
    const admin = adminClient();
    const ip = clientIp(req);

    if (action === 'createPending') {
      await deleteExpiredPending(admin);
      if (await hitLimit(admin, `create:ip:${ip}:hour`, 8, 60 * 60 * 1000)) {
        logStatus(action, 429);
        return json(req, { ok: false, error: 'rate', message: 'נשלחו יותר מדי עולמות. נסו שוב בעוד כמה דקות.' }, 429);
      }
      if (await hitLimit(admin, `create:ip:${ip}:day`, 20, 24 * 60 * 60 * 1000)) {
        logStatus(action, 429);
        return json(req, { ok: false, error: 'rate', message: 'נשלחו יותר מדי עולמות היום. נסו שוב מחר.' }, 429);
      }
      const { count } = await admin
        .from('student_worlds')
        .select('id', { count: 'exact', head: true })
        .is('student_id', null);
      if ((count || 0) >= MAX_PENDING) {
        logStatus(action, 429);
        return json(req, { ok: false, error: 'busy', message: 'יש כרגע הרבה עולמות ממתינים. נסו שוב בעוד כמה דקות.' }, 429);
      }
      if (!sceneOk(body.scene) || !thumbOk(body.thumbnail)) {
        logStatus(action, 400);
        return json(req, { ok: false, error: 'invalid', message: 'העולם גדול מדי או לא תקין.' }, 400);
      }

      let inserted = null;
      for (let attempt = 0; attempt < 6; attempt += 1) {
        const claimCode = randomCode();
        const { data, error } = await admin
          .from('student_worlds')
          .insert({
            title: 'העולם שלי',
            scene: body.scene,
            thumbnail: body.thumbnail || null,
            claim_code: claimCode,
            claim_expires_at: new Date(Date.now() + CLAIM_TTL_MS).toISOString(),
          })
          .select('id, claim_code, claim_expires_at')
          .maybeSingle();
        if (!error && data) {
          inserted = data;
          break;
        }
      }
      if (!inserted) {
        logStatus(action, 500);
        return json(req, { ok: false, error: 'save', message: 'לא הצלחנו לשמור את העולם. נסו שוב.' }, 500);
      }
      logStatus(action, 200);
      return json(req, {
        ok: true,
        workId: inserted.id,
        claimCode: inserted.claim_code,
        expiresAt: inserted.claim_expires_at,
      });
    }

    if (action === 'getPlay') {
      const workId = String(body.workId || '');
      const play = String(body.play || '');
      if (!workId || !play) {
        logStatus(action, 400);
        return json(req, { ok: false, error: 'invalid' }, 400);
      }
      const { data } = await admin
        .from('student_worlds')
        .select('scene, play_token_hash, play_expires_at, student_id')
        .eq('id', workId)
        .maybeSingle();
      const hash = await sha256(play);
      if (
        !data ||
        !data.student_id ||
        !data.play_token_hash ||
        data.play_token_hash !== hash ||
        !data.play_expires_at ||
        new Date(data.play_expires_at).getTime() < Date.now()
      ) {
        logStatus(action, 404);
        return json(req, { ok: false, error: 'missing', message: 'העולם לא זמין. חזרו למתחם ונסו שוב.' }, 404);
      }
      logStatus(action, 200);
      return json(req, { ok: true, scene: data.scene });
    }

    if (action === 'teacherSave') {
      const username = String(body.username || '').trim();
      const password = String(body.password || '');
      if (!username || !password) {
        logStatus(action, 400);
        return json(req, { ok: false, error: 'invalid', message: 'נא למלא שם משתמש וסיסמה.' }, 400);
      }
      if (await isLimited(admin, `teacher:ip:${ip}`, 8, 15 * 60 * 1000)) {
        logStatus(action, 429);
        return json(req, { ok: false, error: 'rate', message: 'יותר מדי ניסיונות. חכו כמה דקות.' }, 429);
      }
      if (await isLimited(admin, `teacher:user:${username.toLowerCase()}`, 8, 15 * 60 * 1000)) {
        logStatus(action, 429);
        return json(req, { ok: false, error: 'rate', message: 'יותר מדי ניסיונות. חכו כמה דקות.' }, 429);
      }
      if (!sceneOk(body.scene) || !thumbOk(body.thumbnail)) {
        logStatus(action, 400);
        return json(req, { ok: false, error: 'invalid', message: 'העולם גדול מדי או לא תקין.' }, 400);
      }

      const { data: profile } = await admin
        .from('users')
        .select('id, username, role, is_active, auth_user_id')
        .eq('username', username)
        .maybeSingle();
      const email = profile ? authEmailFromUser(profile.username, profile.id) : null;
      if (!profile || profile.role !== 'student' || profile.is_active === false || !profile.auth_user_id || !email) {
        await bumpLimit(admin, `teacher:ip:${ip}`, 15 * 60 * 1000);
        await bumpLimit(admin, `teacher:user:${username.toLowerCase()}`, 15 * 60 * 1000);
        logStatus(action, 401);
        return json(req, { ok: false, error: 'auth', message: 'שם המשתמש או הסיסמה אינם נכונים.' }, 401);
      }

      const authClient = anonClient();
      const { data: authData, error: authError } = await authClient.auth.signInWithPassword({ email, password });
      await authClient.auth.signOut();
      if (authError || !authData?.user || authData.user.id !== profile.auth_user_id) {
        await bumpLimit(admin, `teacher:ip:${ip}`, 15 * 60 * 1000);
        await bumpLimit(admin, `teacher:user:${username.toLowerCase()}`, 15 * 60 * 1000);
        logStatus(action, 401);
        return json(req, { ok: false, error: 'auth', message: 'שם המשתמש או הסיסמה אינם נכונים.' }, 401);
      }

      const worlds = await worldsForStudent(admin, profile.id);
      if (worlds.length >= 3 && !body.replaceId) {
        logStatus(action, 409);
        return json(req, {
          ok: false,
          error: 'limit',
          message: 'יש לך 3 עולמות שמורים',
          worlds,
        }, 409);
      }
      if (worlds.length >= 3 && body.replaceId) {
        const owned = worlds.find((world) => world.id === body.replaceId);
        if (!owned) {
          logStatus(action, 400);
          return json(req, { ok: false, error: 'replace', message: 'לא מצאנו את העולם למחיקה.' }, 400);
        }
        await admin.from('student_worlds').delete().eq('id', body.replaceId).eq('student_id', profile.id);
      }
      const title = await nextTitle(admin, profile.id);
      const { data: world, error } = await admin
        .from('student_worlds')
        .insert({
          student_id: profile.id,
          title,
          scene: body.scene,
          thumbnail: body.thumbnail || null,
        })
        .select('id, title, thumbnail, created_at, updated_at')
        .maybeSingle();
      if (error || !world) {
        logStatus(action, 500);
        return json(req, { ok: false, error: 'save', message: 'לא הצלחנו לשמור את העולם. נסו שוב.' }, 500);
      }
      logStatus(action, 200);
      return json(req, { ok: true, world });
    }

    const student = await studentFromJwt(req, admin);
    if (!student) {
      logStatus(action || 'auth', 401);
      return json(req, { ok: false, error: 'auth', message: 'צריך להתחבר מחדש.' }, 401);
    }

    if (action === 'list') {
      logStatus(action, 200);
      return json(req, { ok: true, worlds: await worldsForStudent(admin, student.id) });
    }

    if (action === 'claim') {
      await deleteExpiredPending(admin);
      if (await isLimited(admin, `claim:student:${student.id}`, 5, 15 * 60 * 1000)) {
        logStatus(action, 429);
        return json(req, { ok: false, error: 'rate', message: 'יותר מדי ניסיונות. חכו כמה דקות ונסו שוב.' }, 429);
      }
      if (await isLimited(admin, `claim:ip:${ip}`, 20, 15 * 60 * 1000)) {
        logStatus(action, 429);
        return json(req, { ok: false, error: 'rate', message: 'יותר מדי ניסיונות. חכו כמה דקות ונסו שוב.' }, 429);
      }
      const code = String(body.code || '').trim().toUpperCase();
      const { data: pending } = await admin
        .from('student_worlds')
        .select('id, scene, thumbnail, claim_expires_at')
        .eq('claim_code', code)
        .is('student_id', null)
        .maybeSingle();
      if (!pending || !pending.claim_expires_at || new Date(pending.claim_expires_at).getTime() < Date.now()) {
        await bumpLimit(admin, `claim:student:${student.id}`, 15 * 60 * 1000);
        await bumpLimit(admin, `claim:ip:${ip}`, 15 * 60 * 1000);
        logStatus(action, 404);
        return json(req, { ok: false, error: 'code', message: 'הקוד שגוי או שפג תוקפו.' }, 404);
      }
      const attached = await attachWorld(admin, student.id, pending, body.replaceId);
      if (attached.error === 'limit') {
        logStatus(action, 409);
        return json(req, { ok: false, error: 'limit', message: 'יש לך 3 עולמות שמורים', worlds: attached.worlds }, 409);
      }
      if (attached.error) {
        logStatus(action, 400);
        return json(req, { ok: false, error: attached.error, message: 'לא הצלחנו לשמור את העולם. נסו שוב.' }, 400);
      }
      logStatus(action, 200);
      return json(req, { ok: true, world: attached.world });
    }

    if (action === 'rename') {
      const workId = String(body.workId || '');
      const title = cleanTitle(body.title, '');
      if (!workId || !title) {
        logStatus(action, 400);
        return json(req, { ok: false, error: 'invalid', message: 'השם לא תקין.' }, 400);
      }
      const { data } = await admin
        .from('student_worlds')
        .update({ title, updated_at: new Date().toISOString() })
        .eq('id', workId)
        .eq('student_id', student.id)
        .select('id, title, thumbnail, created_at, updated_at')
        .maybeSingle();
      if (!data) {
        logStatus(action, 404);
        return json(req, { ok: false, error: 'missing', message: 'לא מצאנו את העולם.' }, 404);
      }
      logStatus(action, 200);
      return json(req, { ok: true, world: data });
    }

    if (action === 'delete') {
      const workId = String(body.workId || '');
      const { data } = await admin
        .from('student_worlds')
        .delete()
        .eq('id', workId)
        .eq('student_id', student.id)
        .select('id')
        .maybeSingle();
      if (!data) {
        logStatus(action, 404);
        return json(req, { ok: false, error: 'missing', message: 'לא מצאנו את העולם.' }, 404);
      }
      logStatus(action, 200);
      return json(req, { ok: true });
    }

    if (action === 'openPlay') {
      const workId = String(body.workId || '');
      const { data } = await admin
        .from('student_worlds')
        .select('id')
        .eq('id', workId)
        .eq('student_id', student.id)
        .maybeSingle();
      if (!data) {
        logStatus(action, 404);
        return json(req, { ok: false, error: 'missing', message: 'לא מצאנו את העולם.' }, 404);
      }
      const play = randomToken();
      await admin
        .from('student_worlds')
        .update({
          play_token_hash: await sha256(play),
          play_expires_at: new Date(Date.now() + PLAY_TTL_MS).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', workId)
        .eq('student_id', student.id);
      logStatus(action, 200);
      return json(req, { ok: true, workId, play });
    }

    logStatus(action || 'unknown', 400);
    return json(req, { ok: false, error: 'action' }, 400);
  } catch {
    logStatus(action || 'error', 500);
    return json(req, { ok: false, error: 'server', message: 'תקלה בשרת. נסו שוב.' }, 500);
  }
});
