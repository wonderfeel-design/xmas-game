// Custom photo sets: saved on this device (IndexedDB) and optionally shared via Supabase.
import { isRemote, supabase } from './leaderboard'

export interface SetSide { image: string; top: number; bottom: number; name: string }
export interface SetRound { a: SetSide; b: SetSide; correct: 'a' | 'b' }
export interface CustomSet { id: string; title: string; prompt: string; rounds: SetRound[]; remoteId?: string }

export const MAX_ROUNDS = 10
export const MIN_ROUNDS = 2
export const DEFAULT_PROMPT = 'Which moustache is the right one?'
export const emptySide = (): SetSide => ({ image: '', top: 45, bottom: 54, name: '' })
export const emptyRound = (): SetRound => ({ a: emptySide(), b: emptySide(), correct: 'a' })

/** Returns a human-readable problem, or '' when the set is ready to save. */
export function validateSet(s: CustomSet): string {
  if (!s.title.trim()) return 'Give your set a title.'
  if (!s.prompt.trim()) return 'Write the question players will see.'
  if (s.rounds.length < MIN_ROUNDS) return `Add at least ${MIN_ROUNDS} rounds.`
  for (let i = 0; i < s.rounds.length; i++) {
    const r = s.rounds[i]
    if (!r.a.image || !r.b.image) return `Round ${i + 1}: add both photos.`
    for (const side of [r.a, r.b]) {
      const h = side.bottom - side.top
      if (h < 5 || h > 25) return `Round ${i + 1}: the strip must be 5–25% tall.`
    }
  }
  return ''
}

// ── local storage (IndexedDB, no dependency) ──
function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open('stache', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('sets', { keyPath: 'id' })
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((res, rej) => {
    const req = fn(db.transaction('sets', mode).objectStore('sets'))
    req.onsuccess = () => res(req.result)
    req.onerror = () => rej(req.error)
  })
}
export const listSets = () => run<CustomSet[]>('readonly', s => s.getAll())
export const saveSet = (set: CustomSet) => run('readwrite', s => s.put(set))
export const deleteSet = (id: string) => run('readwrite', s => s.delete(id))

// ── sharing ──
export const canShare = isRemote
export const setUrl = (remoteId: string) => `${window.location.origin}${window.location.pathname}?set=${remoteId}`
const publicUrl = (path: string) => `${supabase.url}/storage/v1/object/public/set-photos/${path}`
const auth = () => ({ apikey: supabase.key, Authorization: `Bearer ${supabase.key}` })

async function uploadPhoto(dataUrl: string): Promise<string> {
  const blob = await (await fetch(dataUrl)).blob()
  const path = `${crypto.randomUUID()}.jpg`
  const res = await fetch(`${supabase.url}/storage/v1/object/set-photos/${path}`, {
    method: 'POST', headers: { ...auth(), 'Content-Type': 'image/jpeg' }, body: blob,
  })
  if (!res.ok) throw new Error(`Photo upload failed (${res.status})`)
  return path
}

/** Uploads photos, creates the shared set, returns its public id. */
export async function shareSet(set: CustomSet, onProgress?: (done: number, total: number) => void): Promise<string> {
  if (!isRemote) throw new Error('Sharing needs Supabase to be configured.')
  const total = set.rounds.length * 2
  let done = 0
  const up = async (side: SetSide) => {
    const path = await uploadPhoto(side.image)
    onProgress?.(++done, total)
    return { path, top: side.top, bottom: side.bottom, name: side.name.trim().slice(0, 24) }
  }
  const rounds = []
  for (const r of set.rounds) {
    const [a, b] = await Promise.all([up(r.a), up(r.b)])
    rounds.push({ a, b, correct: r.correct })
  }
  const res = await fetch(`${supabase.url}/rest/v1/rpc/create_photo_set`, {
    method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_title: set.title.trim(), p_prompt: set.prompt.trim(), p_rounds: rounds }),
  })
  if (!res.ok) {
    const msg = await res.json().then(j => j.message as string).catch(() => '')
    throw new Error(msg || `Could not create the share link (${res.status})`)
  }
  return (await res.json()) as string
}

export async function fetchSharedSet(id: string): Promise<CustomSet | null> {
  if (!isRemote || !/^[a-z0-9]{8}$/.test(id)) return null
  const res = await fetch(`${supabase.url}/rest/v1/rpc/get_photo_set`, {
    method: 'POST', headers: { ...auth(), 'Content-Type': 'application/json' }, body: JSON.stringify({ p_id: id }),
  })
  if (!res.ok) throw new Error(`Could not load this set (${res.status})`)
  const j = await res.json()
  if (!j) return null
  type RemoteSide = { path: string; top: number; bottom: number; name: string }
  const side = (s: RemoteSide): SetSide => ({ image: publicUrl(s.path), top: s.top, bottom: s.bottom, name: s.name })
  return {
    id: `shared-${j.id}`, remoteId: j.id, title: j.title, prompt: j.prompt,
    rounds: (j.rounds as { a: RemoteSide; b: RemoteSide; correct: 'a' | 'b' }[]).map(r => ({ a: side(r.a), b: side(r.b), correct: r.correct })),
  }
}
