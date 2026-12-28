import { supabase } from '../supabaseClient';

const FUNCTIONS_BASE = 'https://ohskpvihxwxtvsgrcbak.supabase.co/functions/v1';
const PUBLISHABLE_KEY = 'sb_publishable_fkcWFHL8-KpMWJXunFegfA_tbIG4OX1';

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  if (!token) {
    const err = new Error('צריך להתחבר מחדש');
    err.status = 401;
    throw err;
  }
  return {
    Authorization: `Bearer ${token}`,
    apikey: PUBLISHABLE_KEY,
  };
}

async function parseJson(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { error: 'השרת החזיר תשובה לא צפויה' };
  }
}

export async function callDownloadsFunction(name, body) {
  const headers = await authHeaders();
  const response = await fetch(`${FUNCTIONS_BASE}/${name}`, {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body || {}),
  });
  const data = await parseJson(response);
  if (!response.ok) {
    const err = new Error(data?.error || 'הבקשה נכשלה');
    err.status = response.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function formatFileSize(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return '';
  if (value < 1024 * 1024) return `${Math.max(1, Math.round(value / 1024))}KB`;
  return `${(value / (1024 * 1024)).toFixed(value >= 10 * 1024 * 1024 ? 0 : 1)}MB`;
}
