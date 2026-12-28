import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

export type Admin = SupabaseClient;

export const ALLOWED_ORIGINS = new Set([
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

export const SIGNED_URL_TTL_SECONDS = 10 * 60;

export function corsHeaders(req: Request) {
  const origin = req.headers.get('Origin') || '';
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers':
      'authorization, apikey, content-type, x-client-info, x-download-id, x-file-name, x-file-size',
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

export function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(req) },
  });
}

export function adminClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('missing admin env');
  return createClient(url, key);
}

export function anonKey() {
  return Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY') || '';
}

export async function profileFromJwt(req: Request, admin: Admin) {
  const header = req.headers.get('Authorization') || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  const key = anonKey();
  if (!key) throw new Error('missing anon env');
  const userClient = createClient(Deno.env.get('SUPABASE_URL')!, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await userClient.auth.getUser();
  if (error || !data?.user) return null;
  const { data: profile } = await admin
    .from('users')
    .select('id, username, role, is_active, subscription_status, auth_user_id')
    .eq('auth_user_id', data.user.id)
    .maybeSingle();
  if (!profile || profile.is_active === false) return null;
  return profile;
}

export function bunnyConfig() {
  const pullHost = (Deno.env.get('BUNNY_DOWNLOADS_PULL_HOST') || '').trim().replace(/^https?:\/\//, '').replace(/\/$/, '');
  const tokenKey = (Deno.env.get('BUNNY_DOWNLOADS_TOKEN_KEY') || '').trim();
  return { pullHost, tokenKey };
}

export function bunnyReadyForSign() {
  const cfg = bunnyConfig();
  return Boolean(cfg.pullHost && cfg.tokenKey);
}

export function safeDownloadName(raw: unknown) {
  const base = String(raw || 'file').split(/[/\\]/).pop() || 'file';
  const cleaned = base.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 180);
  return cleaned || 'file';
}

export function encodeStoragePath(path: string) {
  return path
    .split('/')
    .filter(Boolean)
    .map((part) => encodeURIComponent(part))
    .join('/');
}

export function storageObjectPath(id: number, fileName: string) {
  return `files/${id}/${safeDownloadName(fileName)}`;
}

function toBase64Url(bytes: ArrayBuffer) {
  const bin = String.fromCharCode(...new Uint8Array(bytes));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export async function signBunnyUrl(filePath: string, downloadName: string) {
  const cfg = bunnyConfig();
  if (!cfg.pullHost || !cfg.tokenKey) {
    throw new Error('bunny sign env missing');
  }
  const path = `/${encodeStoragePath(filePath)}`;
  const expires = Math.floor(Date.now() / 1000) + SIGNED_URL_TTL_SECONDS;
  const filename = safeDownloadName(downloadName);
  const signingData = `filename=${filename}`;
  const message = `${path}${expires}${signingData}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(cfg.tokenKey),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  const token = `HS256-${toBase64Url(signature)}`;
  const url = new URL(`https://${cfg.pullHost}${path}`);
  url.searchParams.set('token', token);
  url.searchParams.set('expires', String(expires));
  url.searchParams.set('filename', filename);
  return { url: url.toString(), expires, filename };
}

export function publicDownloadRow(row: Record<string, unknown>) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    kind: row.kind,
    os: row.os,
    file_size_bytes: row.file_size_bytes,
    download_name: row.download_name,
    has_file: Boolean(row.file_path),
    link_url: row.kind === 'link' ? row.link_url : null,
    sort_order: row.sort_order,
  };
}

export function adminDownloadRow(row: Record<string, unknown>) {
  return {
    ...publicDownloadRow(row),
    file_path: row.file_path,
    is_visible: row.is_visible,
    updated_at: row.updated_at,
  };
}
