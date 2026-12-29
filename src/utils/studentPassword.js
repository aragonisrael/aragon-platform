import { supabase } from '../supabaseClient';

const MISSING_AUTH_MESSAGE = 'לתלמיד אין משתמש כניסה מקושר';

async function readFunctionError(error, data) {
  if (data?.error) return data.error;
  const context = error?.context;
  if (context) {
    try {
      const payload = typeof context.json === 'function'
        ? await context.json()
        : JSON.parse(await context.text());
      if (payload?.error) return payload.error;
    } catch {
      try {
        const text = await context.text?.();
        if (text) {
          const payload = JSON.parse(text);
          if (payload?.error) return payload.error;
        }
      } catch {
        // Keep the generic fallback below.
      }
    }
  }
  return error?.message || 'עדכון הסיסמה נכשל';
}

/** עדכון סיסמת תלמיד ב-Auth ובטבלת users. רץ רק דרך פונקציית שרת עם service role. */
export async function updateStudentPassword(userId, password) {
  const { data, error } = await supabase.functions.invoke('update-student-password', {
    body: { userId, password },
  });

  if (error || data?.ok === false) {
    const message = await readFunctionError(error, data);
    const err = new Error(message === MISSING_AUTH_MESSAGE ? MISSING_AUTH_MESSAGE : message);
    err.code = data?.code;
    throw err;
  }

  return data;
}

export { MISSING_AUTH_MESSAGE };
