import { useEffect, useState } from 'react'
import { fetchLeaderboard, isRemote, type ScoreRow } from '../lib/leaderboard'

const fmt = (ms: number) => `${(ms / 1000).toFixed(1)}s`

export function Leaderboard({ onBack, highlight }: { onBack: () => void; highlight?: string }) {
  const [rows, setRows] = useState<ScoreRow[] | null>(null)
  const [error, setError] = useState('')
  const load = () => {
    setRows(null); setError('')
    fetchLeaderboard().then(setRows).catch(e => setError(e.message))
  }
  useEffect(load, [])

  return (
    <section className="screen">
      <h2 className="h2">Santa's Hall of Fame</h2>
      <p className={`badge ${isRemote ? 'live' : 'demo'}`}>
        {isRemote ? '🌍 Global leaderboard' : '⚠ Local demo leaderboard — results stay on this device only'}
      </p>
      {error && (
        <div className="notice" role="alert">
          {error}. <button className="link" onClick={load}>Try again</button>
        </div>
      )}
      {!rows && !error && <p className="muted">Checking the Nice List…</p>}
      {rows && rows.length === 0 && <p className="muted">No scores yet. Be the first!</p>}
      {rows && rows.length > 0 && (
        <ol className="board">
          {rows.map((r, i) => (
            <li key={i} className={r.nickname === highlight ? 'me' : ''}>
              <span className="rank">{i + 1}</span>
              <span className="nick">{r.nickname}</span>
              <span className="pts">{r.score}/5</span>
              <span className="time">{fmt(r.duration_ms)}</span>
            </li>
          ))}
        </ol>
      )}
      <button className="btn btn-ghost" onClick={onBack}>Back</button>
    </section>
  )
}
