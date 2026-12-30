// Anonymous Supabase sign-in over plain fetch (no registration, no extra dependency).
// Each player gets a throwaway user id, which owns the photos and sets they upload.
import { supabase } from './leaderboard'

interface Session { access_token: string; refresh_token: string; expires_at: number; user_id: string }
const KEY = 'stache-session'

const load = (): Session | null => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') } catch { return null } }
const save = (s: Session) => localStorage.setItem(KEY, JSON.stringify(s))
const now = () => Math.floor(Date.now() / 1000)
const headers = { apikey: '', 'Content-Type': 'application/json' }

function toSession(j: { access_token: string; refresh_token: string; expires_at?: number; expires_in?: number; user: { id: string } }): Session {
  return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at ?? now() + (j.expires_in ?? 3600), user_id: j.user.id }
}

/** True if this browser already has an anonymous user (so no CAPTCHA is needed to share). */
export const hasSession = () => { const s = load(); return !!s && s.expires_at > now() + 60 }
export const storedSession = () => load()

/** Returns a valid session, refreshing or creating an anonymous user as needed. */
export async function getSession(captchaToken?: string): Promise<Session> {
  const h = { ...headers, apikey: supabase.key }
  let s = load()
  if (s && s.expires_at > now() + 60) return s
  if (s) {
    const r = await fetch(`${supabase.url}/auth/v1/token?grant_type=refresh_token`, { method: 'POST', headers: h, body: JSON.stringify({ refresh_token: s.refresh_token }) })
    if (r.ok) { s = toSession(await r.json()); save(s); return s }
    localStorage.removeItem(KEY)
  }
  const r = await fetch(`${supabase.url}/auth/v1/signup`, {
    method: 'POST', headers: h,
    body: JSON.stringify({ data: {}, gotrue_meta_security: captchaToken ? { captcha_token: captchaToken } : {} }),
  })
  if (!r.ok) {
    const msg = await r.json().then(j => (j.msg || j.error_description || j.message) as string).catch(() => '')
    throw new Error(msg ? `Sign-in failed: ${msg}` : `Sign-in failed (${r.status})`)
  }
  s = toSession(await r.json()); save(s); return s
}
