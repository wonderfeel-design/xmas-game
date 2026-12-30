import { useCallback, useEffect, useRef, useState } from 'react'
import { PortraitCard } from './PortraitCard'
import { pairLayout } from '../lib/layout'
import { fileToJpegDataUrl } from '../lib/image'
import { hasSession } from '../lib/auth'
import { Turnstile, TURNSTILE_SITE_KEY } from './Turnstile'
import {
  type CustomSet, type SetRound, type SetSide, DEFAULT_PROMPT, MAX_ROUNDS, MIN_ROUNDS,
  canShare, deleteSet, deleteShared, emptyRound, listSets, saveSet, setUrl, shareSet, validateSet,
} from '../lib/sets'

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

// ───────────────────────── one photo + its strip controls ─────────────────────────
function SideEditor({ label, side, peek, band, strip, shift, onChange }: {
  label: string; side: SetSide; peek: boolean; band: number; strip: number; shift: number
  onChange: (s: SetSide) => void
}) {
  const [err, setErr] = useState('')
  const pick = async (f?: File) => {
    if (!f) return
    setErr('')
    try { onChange({ ...side, image: await fileToJpegDataUrl(f) }) } catch (e) { setErr((e as Error).message) }
  }
  const setTop = (v: number) => {
    let top = clamp(v, 0, side.bottom - 5)
    const bottom = side.bottom - top > 25 ? top + 25 : side.bottom
    onChange({ ...side, top, bottom })
  }
  const setBottom = (v: number) => {
    const bottom = clamp(v, side.top + 5, 100)
    const top = bottom - side.top > 25 ? bottom - 25 : side.top
    onChange({ ...side, top, bottom })
  }
  return (
    <div className="side">
      {side.image ? (
        <PortraitCard portrait={{ name: side.name || `Photo ${label}`, image: side.image, top: side.top, bottom: side.bottom }}
          label={`Photo ${label}`} band={band} strip={strip} shift={shift} inset={10}
          revealed={peek} disabled state="idle" onPick={() => {}} />
      ) : (
        <label className="slot">
          <span>+ Photo {label}</span>
          <input type="file" accept="image/*" onChange={e => void pick(e.target.files?.[0])} />
        </label>
      )}
      {side.image && (
        <>
          <label className="range">Top edge {side.top.toFixed(1)}%
            <input type="range" min={0} max={100} step={0.5} value={side.top} onChange={e => setTop(+e.target.value)} />
          </label>
          <label className="range">Bottom edge {side.bottom.toFixed(1)}%
            <input type="range" min={0} max={100} step={0.5} value={side.bottom} onChange={e => setBottom(+e.target.value)} />
          </label>
          <input className="input small" placeholder={`Name (optional)`} maxLength={24} value={side.name}
            onChange={e => onChange({ ...side, name: e.target.value })} aria-label={`Name for photo ${label}`} />
          <label className="link replace">Replace photo
            <input type="file" accept="image/*" onChange={e => void pick(e.target.files?.[0])} />
          </label>
        </>
      )}
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  )
}

function RoundEditor({ n, round, onChange, onRemove, canRemove }: {
  n: number; round: SetRound; onChange: (r: SetRound) => void; onRemove: () => void; canRemove: boolean
}) {
  const [peek, setPeek] = useState(false)
  const both = round.a.image && round.b.image
  const L = pairLayout(round.a.image ? round.a : undefined, round.b.image ? round.b : undefined)
  return (
    <fieldset className="round">
      <legend>Round {n}</legend>
      <div className="pair">
        <SideEditor label="A" side={round.a} peek={peek} band={L.band} strip={L.strip} shift={L.shiftL}
          onChange={a => onChange({ ...round, a })} />
        <SideEditor label="B" side={round.b} peek={peek} band={L.band} strip={L.strip} shift={L.shiftR}
          onChange={b => onChange({ ...round, b })} />
      </div>
      <div className="correct" role="radiogroup" aria-label={`Round ${n}: which photo is the correct one?`}>
        <span>Correct one:</span>
        {(['a', 'b'] as const).map(k => (
          <label key={k} className={round.correct === k ? 'on' : ''}>
            <input type="radio" name={`c${n}`} checked={round.correct === k} onChange={() => onChange({ ...round, correct: k })} />
            Photo {k.toUpperCase()} ✓
          </label>
        ))}
      </div>
      <div className="row">
        {both && <button type="button" className="link" onClick={() => setPeek(p => !p)}>{peek ? 'Hide full photos' : 'Peek at full photos'}</button>}
        {canRemove && <button type="button" className="link danger" onClick={onRemove}>Remove round</button>}
      </div>
    </fieldset>
  )
}

// ───────────────────────── my sets list + editor ─────────────────────────
export function SetBuilder({ onBack, onPlay }: { onBack: () => void; onPlay: (s: CustomSet) => void }) {
  const [sets, setSets] = useState<CustomSet[] | null>(null)
  const [draft, setDraft] = useState<CustomSet | null>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState('')
  const [captcha, setCaptcha] = useState(false)   // show the human check
  const captchaResolve = useRef<((t: string) => void) | null>(null)
  const captchaReject = useRef<((e: Error) => void) | null>(null)

  // Resolves with a CAPTCHA token, or '' when none is needed (no site key, or this browser already has an anonymous user).
  const askCaptcha = () => new Promise<string>((resolve, reject) => {
    if (!TURNSTILE_SITE_KEY || hasSession()) return resolve('')
    captchaResolve.current = resolve; captchaReject.current = reject; setCaptcha(true)
  })
  const onToken = useCallback((t: string) => { setCaptcha(false); captchaResolve.current?.(t) }, [])
  const onCaptchaError = useCallback((m: string) => { setCaptcha(false); captchaReject.current?.(new Error(m)) }, [])

  const refresh = () => listSets().then(s => setSets(s.sort((a, b) => a.title.localeCompare(b.title)))).catch(() => setSets([]))
  useEffect(() => { void refresh() }, [])

  const newSet = () => { setMsg(''); setDraft({ id: crypto.randomUUID(), title: '', prompt: DEFAULT_PROMPT, rounds: [emptyRound(), emptyRound()] }) }

  const save = async (andShare: boolean) => {
    if (!draft) return
    const problem = validateSet(draft)
    if (problem) { setMsg(problem); return }
    setMsg(''); setBusy('Saving…')
    try {
      let set = { ...draft, title: draft.title.trim(), prompt: draft.prompt.trim() }
      if (andShare) {
        const token = await askCaptcha()
        const { id, paths } = await shareSet(set, (d, t) => setBusy(`Uploading photos ${d}/${t}…`), token || undefined)
        set = { ...set, remoteId: id, remotePaths: paths }
      }
      await saveSet(set)
      setDraft(null); await refresh()
      if (andShare && set.remoteId) { await copy(setUrl(set.remoteId)); setMsg('Saved! Share link copied to your clipboard.') }
      else setMsg('Saved on this device.')
    } catch (e) { setMsg((e as Error).message) }
    setBusy('')
  }

  const copy = async (url: string) => {
    try { await navigator.clipboard.writeText(url) } catch { window.prompt('Copy this link:', url) }
  }
  const shareExisting = async (s: CustomSet) => {
    setMsg(''); setBusy('Uploading photos…')
    try {
      const token = await askCaptcha()
      const { id, paths } = await shareSet(s, (d, t) => setBusy(`Uploading photos ${d}/${t}…`), token || undefined)
      await saveSet({ ...s, remoteId: id, remotePaths: paths }); await refresh()
      await copy(setUrl(id)); setMsg('Share link copied to your clipboard.')
    } catch (e) { setMsg((e as Error).message) }
    setBusy('')
  }
  const remove = async (s: CustomSet) => {
    if (!window.confirm(s.remoteId
      ? `Delete “${s.title}”? This also takes down its share link and deletes the shared photos.`
      : `Delete “${s.title}” from this device?`)) return
    if (s.remoteId) {
      try { await deleteShared(s) } catch (e) {
        if (!window.confirm(`${(e as Error).message}\n\nDelete it from this device anyway? The shared copy stays online.`)) return
      }
    }
    await deleteSet(s.id); await refresh()
  }

  // ── editor ──
  if (draft) {
    const set = (patch: Partial<CustomSet>) => setDraft({ ...draft, ...patch })
    const setRound = (i: number, r: SetRound) => set({ rounds: draft.rounds.map((x, j) => (j === i ? r : x)) })
    return (
      <section className="screen builder">
        <h2 className="h2">{sets?.some(s => s.id === draft.id) ? 'Edit set' : 'New photo set'}</h2>
        <p className="muted">Each round is two photos. Slide the edges so only the moustache shows, then tick the correct one.</p>
        <label className="field">Set title
          <input className="input" maxLength={40} value={draft.title} placeholder="e.g. Is it Dad?" onChange={e => set({ title: e.target.value })} />
        </label>
        <label className="field">Question players see
          <input className="input" maxLength={80} value={draft.prompt} onChange={e => set({ prompt: e.target.value })} />
        </label>
        <p className="tiny">Tip: use portrait photos with the face centred. They’re cropped to 4:5 and shrunk automatically.</p>
        {draft.rounds.map((r, i) => (
          <RoundEditor key={i} n={i + 1} round={r} onChange={nr => setRound(i, nr)}
            canRemove={draft.rounds.length > MIN_ROUNDS} onRemove={() => set({ rounds: draft.rounds.filter((_, j) => j !== i) })} />
        ))}
        {draft.rounds.length < MAX_ROUNDS && (
          <button type="button" className="btn btn-ghost" onClick={() => set({ rounds: [...draft.rounds, emptyRound()] })}>+ Add round</button>
        )}
        {msg && <p className="err" role="alert">{msg}</p>}
        {busy && <p className="muted" aria-live="polite">{busy}</p>}
        {captcha && <div className="captcha"><p className="tiny">Quick check before sharing:</p><Turnstile onToken={onToken} onError={onCaptchaError} /></div>}
        <div className="stack">
          <button className="btn btn-red" disabled={!!busy} onClick={() => void save(false)}>Save on this device</button>
          <button className="btn btn-green" disabled={!!busy || !canShare} onClick={() => void save(true)}>Save &amp; get share link</button>
          {!canShare && <p className="tiny">Sharing is unavailable: Supabase isn’t configured.</p>}
          <button className="btn btn-ghost" disabled={!!busy} onClick={() => { setDraft(null); setMsg('') }}>Cancel</button>
        </div>
        <p className="tiny">Shared photos are visible to anyone with the link, and sets can be reported. Only upload photos you have the right to share.</p>
      </section>
    )
  }

  // ── list ──
  return (
    <section className="screen builder">
      <h2 className="h2">My photo sets</h2>
      <p className="muted">Make your own Guess-the-Stache. Play it here, or share a link with friends.</p>
      {msg && <p className="notice" role="status">{msg}</p>}
      {busy && <p className="muted" aria-live="polite">{busy}</p>}
      {captcha && <div className="captcha"><p className="tiny">Quick check before sharing:</p><Turnstile onToken={onToken} onError={onCaptchaError} /></div>}
      {!sets && <p className="muted">Loading…</p>}
      {sets && sets.length === 0 && <p className="muted">No sets yet.</p>}
      <ul className="setlist">
        {sets?.map(s => (
          <li key={s.id}>
            <div><strong>{s.title}</strong><span className="tiny">{s.rounds.length} rounds · {s.remoteId ? 'shared' : 'this device only'}</span></div>
            <div className="acts">
              <button className="btn mini btn-red" onClick={() => onPlay(s)}>Play</button>
              <button className="btn mini btn-ghost" onClick={() => { setMsg(''); setDraft(s) }}>Edit</button>
              {s.remoteId
                ? <button className="btn mini btn-ghost" onClick={() => void copy(setUrl(s.remoteId!)).then(() => setMsg('Link copied.'))}>Link</button>
                : <button className="btn mini btn-ghost" disabled={!canShare || !!busy} onClick={() => void shareExisting(s)}>Share</button>}
              <button className="btn mini btn-ghost" aria-label={`Delete ${s.title}`} onClick={() => void remove(s)}>✕</button>
            </div>
          </li>
        ))}
      </ul>
      <div className="stack">
        <button className="btn btn-green" onClick={newSet}>+ New set</button>
        <button className="btn btn-ghost" onClick={onBack}>Back</button>
      </div>
    </section>
  )
}
