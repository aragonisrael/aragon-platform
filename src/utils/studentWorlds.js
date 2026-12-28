import { supabase } from '../supabaseClient'

const POST_LOGIN_PATH_KEY = 'aragon_post_login_path'
const CLAIM_CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/
const BLOCKED_TITLE_WORDS = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'dick',
  'pussy',
  'cock',
  'slut',
  'whore',
  'nigger',
  'faggot',
  'זין',
  'זיין',
  'כוס',
  'שרמוטה',
  'מניאק',
  'מזדיין',
  'תזדיין',
  'בן זונה',
  'בת זונה',
  'חרא',
  'חרה',
]

function normalizeTitle(title) {
  return String(title || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 40)
}

export function filterWorldTitle(title) {
  const cleaned = normalizeTitle(title)
  if (!cleaned) {
    return { ok: false, title: '', message: 'צריך שם לעולם.' }
  }

  const haystack = cleaned.toLowerCase()
  const blocked = BLOCKED_TITLE_WORDS.some((word) => haystack.includes(word.toLowerCase()))
  if (blocked) {
    return { ok: false, title: cleaned, message: 'השם לא תקין. בחרו שם אחר.' }
  }

  return { ok: true, title: cleaned, message: '' }
}

export function normalizeClaimCode(value) {
  return String(value || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6)
}

export function isClaimCode(value) {
  return CLAIM_CODE_RE.test(normalizeClaimCode(value))
}

export function savePostLoginPath(path) {
  try {
    if (typeof path === 'string' && path.startsWith('/student/vr')) {
      sessionStorage.setItem(POST_LOGIN_PATH_KEY, path)
    }
  } catch {
    // Ignore storage failures.
  }
}

let consumedPostLoginPath = null

export function consumePostLoginPath(role) {
  if (role !== 'student') return null
  if (consumedPostLoginPath) return consumedPostLoginPath
  try {
    const path = sessionStorage.getItem(POST_LOGIN_PATH_KEY)
    sessionStorage.removeItem(POST_LOGIN_PATH_KEY)
    if (path && path.startsWith('/student/vr')) {
      consumedPostLoginPath = path
      return path
    }
  } catch {
    // Ignore storage failures.
  }
  return null
}

export function studentWorldViewUrl({ workId, playToken, returnUrl }) {
  const host = typeof window !== 'undefined' ? window.location.hostname : ''
  const local = host === 'localhost' || host === '127.0.0.1'
  const base = local
    ? 'http://127.0.0.1:5173/'
    : 'https://www.aragon.co.il/aragonvr/'
  const params = new URLSearchParams({
    view: '1',
    work: workId,
    play: playToken,
    return: returnUrl,
  })
  return `${base}?${params.toString()}`
}

export function campusReturnUrl() {
  if (typeof window === 'undefined') return '/student/vr'
  return `${window.location.origin}/student/vr`
}

async function readFunctionError(error, data) {
  if (data && typeof data === 'object') return data
  const context = error?.context
  if (context && typeof context.json === 'function') {
    try {
      return await context.json()
    } catch {
      // Fall through to text parsing.
    }
  }
  if (context && typeof context.text === 'function') {
    try {
      const text = await context.text()
      return text ? JSON.parse(text) : null
    } catch {
      return null
    }
  }
  return null
}

export async function invokeStudentWorlds(body) {
  const { data: sessionData } = await supabase.auth.getSession()
  const token = sessionData?.session?.access_token
  if (!token) {
    return {
      ok: false,
      error: 'auth',
      message: 'צריך להתחבר מחדש.',
    }
  }

  const { data, error } = await supabase.functions.invoke('student-worlds', {
    body,
    headers: { Authorization: `Bearer ${token}` },
  })

  if (data && typeof data === 'object') {
    return data
  }

  const parsed = await readFunctionError(error, data)
  if (parsed && typeof parsed === 'object') {
    return parsed
  }

  return {
    ok: false,
    error: 'network',
    message: 'לא הצלחנו לדבר עם השרת. נסו שוב.',
  }
}

export function listStudentWorlds() {
  return invokeStudentWorlds({ action: 'list' })
}

export function claimStudentWorld(code) {
  return invokeStudentWorlds({ action: 'claim', code: normalizeClaimCode(code) })
}

export function renameStudentWorld(workId, title) {
  return invokeStudentWorlds({ action: 'rename', workId, title })
}

export function deleteStudentWorld(workId) {
  return invokeStudentWorlds({ action: 'delete', workId })
}

export function openStudentWorldPlay(workId) {
  return invokeStudentWorlds({ action: 'openPlay', workId })
}
