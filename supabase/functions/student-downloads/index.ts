import {
  adminClient,
  bunnyReadyForSign,
  corsHeaders,
  json,
  profileFromJwt,
  publicDownloadRow,
  signBunnyUrl,
} from '../_shared/downloads.ts';

const INACTIVE_MESSAGE = 'ההורדות פתוחות לתלמידים פעילים בלבד. אם לדעתכם זו טעות, פנו למדריך או למנהל.';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return json(req, { error: 'הבקשה אינה נתמכת' }, 405);
  }

  try {
    const admin = adminClient();
    const profile = await profileFromJwt(req, admin);
    if (!profile) {
      return json(req, { error: 'צריך להתחבר כדי להוריד קבצים' }, 401);
    }
    if (profile.role !== 'student') {
      return json(req, { error: 'ההורדות מיועדות לתלמידים בלבד' }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || 'list');

    if (profile.subscription_status !== 'active') {
      if (action === 'sign') {
        return json(req, { error: INACTIVE_MESSAGE, allowed: false }, 403);
      }
      return json(req, { allowed: false, message: INACTIVE_MESSAGE, items: [] });
    }

    if (action === 'list') {
      const { data, error } = await admin
        .from('downloads')
        .select('id, name, description, kind, os, file_size_bytes, download_name, file_path, link_url, sort_order, is_visible')
        .eq('is_visible', true)
        .order('sort_order', { ascending: true })
        .order('id', { ascending: true });
      if (error) {
        console.error(JSON.stringify({ action: 'list', status: 500 }));
        return json(req, { error: 'לא הצלחנו לטעון את רשימת ההורדות. נסו שוב.' }, 500);
      }
      return json(req, {
        allowed: true,
        items: (data || []).map((row) => publicDownloadRow(row)),
      });
    }

    if (action === 'sign') {
      const id = Number(body?.id);
      if (!Number.isFinite(id) || id <= 0) {
        return json(req, { error: 'הפריט לא נמצא' }, 400);
      }
      const { data: row, error } = await admin
        .from('downloads')
        .select('id, name, kind, file_path, download_name, is_visible, link_url')
        .eq('id', id)
        .maybeSingle();
      if (error || !row || row.is_visible !== true) {
        return json(req, { error: 'הפריט לא נמצא' }, 404);
      }
      if (row.kind === 'link') {
        return json(req, { url: row.link_url, kind: 'link' });
      }
      if (!row.file_path) {
        return json(req, { error: 'הקובץ עדיין לא הועלה. נסו שוב מאוחר יותר.' }, 409);
      }
      if (!bunnyReadyForSign()) {
        return json(req, { error: 'ההורדות עדיין לא הוגדרו. פנו למנהל.' }, 503);
      }
      const signed = await signBunnyUrl(row.file_path, row.download_name || row.name);
      return json(req, {
        url: signed.url,
        filename: signed.filename,
        expires: signed.expires,
        kind: 'file',
      });
    }

    return json(req, { error: 'הבקשה אינה נתמכת' }, 400);
  } catch {
    console.error(JSON.stringify({ action: 'student-downloads', status: 500 }));
    return json(req, { error: 'משהו השתבש. נסו שוב.' }, 500);
  }
});
