import {
  adminClient,
  adminDownloadRow,
  corsHeaders,
  json,
  profileFromJwt,
  safeDownloadName,
} from '../_shared/downloads.ts';

async function requireAdmin(req: Request) {
  const admin = adminClient();
  const profile = await profileFromJwt(req, admin);
  if (!profile) return { error: json(req, { error: 'צריך להתחבר כמנהל' }, 401) };
  if (profile.role !== 'admin') {
    return { error: json(req, { error: 'רק מנהל יכול לנהל את ההורדות' }, 403) };
  }
  return { admin, profile };
}

async function listItems(admin: ReturnType<typeof adminClient>) {
  const { data, error } = await admin
    .from('downloads')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });
  if (error) throw error;
  return (data || []).map((row) => adminDownloadRow(row));
}

function cleanFilePath(raw: unknown) {
  const value = String(raw || '').trim().replace(/^\/+/, '');
  if (!value) return null;
  if (value.includes('..') || value.includes('\\') || value.includes('://')) return null;
  return value.slice(0, 300);
}

function cleanSize(raw: unknown) {
  if (raw === null || raw === undefined || raw === '') return null;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return json(req, { error: 'הבקשה אינה נתמכת' }, 405);
  }

  try {
    const gate = await requireAdmin(req);
    if (gate.error) return gate.error;
    const { admin } = gate;
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || 'list');

    if (action === 'list') {
      return json(req, { items: await listItems(admin) });
    }

    if (action === 'create') {
      const name = String(body?.name || '').trim();
      const description = String(body?.description || '').trim();
      const kind = body?.kind === 'link' ? 'link' : 'file';
      const os = String(body?.os || 'Windows').trim() || 'Windows';
      const linkUrl = kind === 'link' ? String(body?.link_url || '').trim() : null;
      const filePath = kind === 'file' ? cleanFilePath(body?.file_path) : null;
      const downloadName = kind === 'file' ? safeDownloadName(body?.download_name || name) : null;
      const fileSize = kind === 'file' ? cleanSize(body?.file_size_bytes) : null;
      if (!name) return json(req, { error: 'צריך שם לפריט' }, 400);
      if (kind === 'link' && !linkUrl) return json(req, { error: 'צריך קישור לפריט מסוג קישור' }, 400);
      if (body?.file_path && kind === 'file' && !filePath) {
        return json(req, { error: 'נתיב הקובץ אינו תקין' }, 400);
      }
      const { data: last } = await admin
        .from('downloads')
        .select('sort_order')
        .order('sort_order', { ascending: false })
        .limit(1)
        .maybeSingle();
      const { error } = await admin.from('downloads').insert({
        name,
        description,
        kind,
        os,
        link_url: linkUrl,
        file_path: filePath,
        download_name: downloadName,
        file_size_bytes: fileSize,
        sort_order: (last?.sort_order || 0) + 1,
        is_visible: true,
      });
      if (error) return json(req, { error: 'יצירת הפריט נכשלה' }, 500);
      return json(req, { items: await listItems(admin) });
    }

    if (action === 'update') {
      const id = Number(body?.id);
      if (!Number.isFinite(id) || id <= 0) return json(req, { error: 'הפריט לא נמצא' }, 400);
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (typeof body?.name === 'string') patch.name = body.name.trim();
      if (typeof body?.description === 'string') patch.description = body.description.trim();
      if (typeof body?.os === 'string') patch.os = body.os.trim() || 'Windows';
      if (typeof body?.link_url === 'string') patch.link_url = body.link_url.trim();
      if (typeof body?.is_visible === 'boolean') patch.is_visible = body.is_visible;
      if (Number.isFinite(Number(body?.sort_order))) patch.sort_order = Number(body.sort_order);
      if (body?.file_path !== undefined) {
        const filePath = cleanFilePath(body.file_path);
        if (String(body.file_path || '').trim() && !filePath) {
          return json(req, { error: 'נתיב הקובץ אינו תקין' }, 400);
        }
        patch.file_path = filePath;
      }
      if (typeof body?.download_name === 'string') {
        patch.download_name = safeDownloadName(body.download_name);
      }
      if (body?.file_size_bytes !== undefined) {
        patch.file_size_bytes = cleanSize(body.file_size_bytes);
      }
      if (!patch.name && body?.name !== undefined) return json(req, { error: 'צריך שם לפריט' }, 400);
      const { error } = await admin.from('downloads').update(patch).eq('id', id);
      if (error) return json(req, { error: 'עדכון הפריט נכשל' }, 500);
      return json(req, { items: await listItems(admin) });
    }

    return json(req, { error: 'הבקשה אינה נתמכת' }, 400);
  } catch {
    return json(req, { error: 'משהו השתבש. נסו שוב.' }, 500);
  }
});
