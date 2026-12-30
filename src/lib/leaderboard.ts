// Leaderboard client. Uses plain fetch against Supabase REST (no extra dependency).
// Writes go through the `submit_score` Postgres function (server-side validation).
export interface ScoreRow {
  nickname: string
  score: number
  duration_ms: number
  created_at: string
}

const URL_ = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, '')
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const isRemote = Boolean(URL_ && KEY)
export const supabase = { url: URL_ as string, key: KEY as string }

// New-style publishable keys (sb_publishable_…) are not JWTs: send them on `apikey` only.
// Legacy anon keys (eyJ…) are JWTs and are also sent as a Bearer token.
export const keyHeaders = (): Record<string, string> =>
  KEY?.startsWith('eyJ') ? { apikey: KEY, Authorization: `Bearer ${KEY}` } : { apikey: KEY! }
const headers = () => ({ ...keyHeaders(), 'Content-Type': 'application/json' })
const LOCAL_KEY = 'stache-local-leaderboard'
const SUBMITTED_KEY = 'stache-submitted'

const sortRows = (r: ScoreRow[]) =>
  [...r].sort((a, b) => b.score - a.score || a.duration_ms - b.duration_ms)

function readLocal(): ScoreRow[] {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]') } catch { return [] }
}
function submitted(): string[] {
  try { return JSON.parse(localStorage.getItem(SUBMITTED_KEY) || '[]') } catch { return [] }
}

export async function fetchLeaderboard(): Promise<ScoreRow[]> {
  if (!isRemote) return sortRows(readLocal()).slice(0, 50)
  const res = await fetch(
    `${URL_}/rest/v1/scores?select=nickname,score,duration_ms,created_at&order=score.desc,duration_ms.asc&limit=50`,
    { headers: headers() },
  )
  if (!res.ok) throw new Error(`Leaderboard unavailable (${res.status})`)
  return res.json()
}

export async function submitScore(p: { sessionId: string; nickname: string; score: number; durationMs: number }) {
  if (submitted().includes(p.sessionId)) return // duplicate guard (server enforces too)
  if (isRemote) {
    const res = await fetch(`${URL_}/rest/v1/rpc/submit_score`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ p_session_id: p.sessionId, p_nickname: p.nickname, p_score: p.score, p_duration_ms: p.durationMs }),
    })
    if (!res.ok) throw new Error(`Could not save score (${res.status})`)
  } else {
    const rows = readLocal()
    rows.push({ nickname: p.nickname, score: p.score, duration_ms: p.durationMs, created_at: new Date().toISOString() })
    localStorage.setItem(LOCAL_KEY, JSON.stringify(rows.slice(-100)))
  }
  localStorage.setItem(SUBMITTED_KEY, JSON.stringify([...submitted(), p.sessionId].slice(-50)))
}
