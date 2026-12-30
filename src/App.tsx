import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ROUNDS, GAME_LENGTH, type Portrait } from './config/rounds'
import { Confetti, Moustache, Sparkles, Speaker } from './components/Decor'
import { startMusic, stopMusic } from './lib/music'
import { PortraitCard } from './components/PortraitCard'
import { SetBuilder } from './components/SetBuilder'
import { pairLayout } from './lib/layout'
import { fetchSharedSet, reportSet, type CustomSet } from './lib/sets'
import { Leaderboard } from './components/Leaderboard'
import { isRemote, submitScore } from './lib/leaderboard'

type Screen = 'welcome' | 'play' | 'final' | 'board' | 'sets'
interface Round { correct: Portrait; other: Portrait; correctLeft: boolean }

const OFFICIAL_PROMPT = 'Which moustache belongs to Santa?'
const SIDE = 10 // % hidden on each side of the strip (ears, hat, beard edges)
const shuffle = <T,>(a: T[]) => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}
const newGame = (set?: CustomSet | null): Round[] => {
  if (set) {
    return shuffle(set.rounds).map(r => {
      const other = r.correct === 'a' ? 'b' : 'a'
      const portrait = (k: 'a' | 'b') => ({ name: r[k].name.trim() || `Photo ${k.toUpperCase()}`, image: r[k].image, top: r[k].top, bottom: r[k].bottom })
      return { correct: portrait(r.correct), other: portrait(other), correctLeft: Math.random() < 0.5 }
    })
  }
  return shuffle(ROUNDS).slice(0, GAME_LENGTH).map(r => ({ correct: r.santa, other: r.ordinary, correctLeft: Math.random() < 0.5 }))
}

function title(score: number, total: number, custom: boolean) {
  if (custom) {
    const f = score / total
    return f === 1 ? 'Stache Master' : f >= 0.7 ? 'Keen-Eyed Elf' : f >= 0.4 ? 'Rookie Reindeer' : 'Lost in the Snow'
  }
  if (score === 5) return 'Santa’s Secret Agent'
  if (score === 4) return 'Certified Santa Detective'
  if (score === 3) return 'North Pole Intern'
  return 'Confused Christmas Elf'
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('welcome')
  const [nick, setNick] = useState(() => localStorage.getItem('stache-nick') || '')
  const [active, setActive] = useState<CustomSet | null>(null) // custom set being played (null = official game)
  const [loadMsg, setLoadMsg] = useState('')
  const [reported, setReported] = useState(false)
  const [rounds, setRounds] = useState<Round[]>(() => newGame())
  const [idx, setIdx] = useState(0)
  const [score, setScore] = useState(0)
  const [picked, setPicked] = useState<'left' | 'right' | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [save, setSave] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [copied, setCopied] = useState(false)
  const [music, setMusic] = useState(() => localStorage.getItem('stache-music') !== 'off')
  const startRef = useRef(0)
  const sessionRef = useRef(crypto.randomUUID())
  const finalScore = useRef(0)

  const total = rounds.length

  // Preload every portrait so reveals never flicker.
  useEffect(() => {
    ROUNDS.forEach(r => [r.santa, r.ordinary].forEach(p => { new Image().src = p.image }))
  }, [])
  useEffect(() => {
    active?.rounds.forEach(r => [r.a, r.b].forEach(p => { new Image().src = p.image }))
  }, [active])

  // Opening a shared link (?set=abc12345) loads that photo set.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('set')
    if (!id) return
    setLoadMsg('Loading shared set…')
    fetchSharedSet(id)
      .then(s => { if (s) { setActive(s); setLoadMsg('') } else setLoadMsg('That shared set was not found.') })
      .catch(e => setLoadMsg((e as Error).message))
  }, [])

  // Music: browsers need a user gesture first, so begin on the first tap/key if it's switched on.
  useEffect(() => {
    if (!music) { stopMusic(); return }
    const go = () => startMusic()
    window.addEventListener('pointerdown', go, { once: true })
    window.addEventListener('keydown', go, { once: true })
    const vis = () => (document.hidden ? stopMusic() : window.dispatchEvent(new Event('pointerdown')))
    document.addEventListener('visibilitychange', vis)
    return () => {
      window.removeEventListener('pointerdown', go); window.removeEventListener('keydown', go)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [music])
  const toggleMusic = () => {
    const next = !music
    setMusic(next); localStorage.setItem('stache-music', next ? 'on' : 'off')
    if (next) startMusic() // runs inside the click, so audio is allowed
  }

  const round = rounds[idx]
  const left = useMemo(() => (round?.correctLeft ? round.correct : round?.other), [round])
  const right = useMemo(() => (round?.correctLeft ? round.other : round?.correct), [round])
  // Line both moustaches up on one shared strip so the two cards match.
  const { band, strip, shiftL, shiftR } = pairLayout(left, right)
  const answered = picked !== null
  const correct = answered && (picked === 'left') === round.correctLeft

  const start = (set: CustomSet | null = active) => {
    const n = nick.trim().slice(0, 20)
    if (!n) return
    localStorage.setItem('stache-nick', n)
    setNick(n)
    setRounds(newGame(set)); setIdx(0); setScore(0); setPicked(null); setSave('idle')
    sessionRef.current = crypto.randomUUID()
    startRef.current = performance.now()
    setScreen('play')
  }

  const pick = (side: 'left' | 'right') => {
    if (answered) return
    setPicked(side)
    if ((side === 'left') === round.correctLeft) setScore(s => s + 1)
  }

  const doSave = useCallback(async (s: number, ms: number) => {
    setSave('saving')
    try {
      await submitScore({ sessionId: sessionRef.current, nickname: nick.trim(), score: s, durationMs: ms })
      setSave('saved')
    } catch { setSave('error') }
  }, [nick])

  const next = () => {
    if (idx + 1 < total) { setIdx(idx + 1); setPicked(null); return }
    const ms = Math.max(3000, Math.round(performance.now() - startRef.current))
    finalScore.current = score
    setElapsed(ms)
    setScreen('final')
    if (active) setSave('idle') // custom sets don't count for the Hall of Fame
    else void doSave(score, ms)
  }

  const share = async () => {
    const url = active?.remoteId ? `${window.location.origin}${window.location.pathname}?set=${active.remoteId}` : window.location.origin + window.location.pathname
    try { await navigator.clipboard.writeText(url) } catch { window.prompt('Copy this link:', url) }
    setCopied(true); setTimeout(() => setCopied(false), 2000)
  }

  const cardState = (side: 'left' | 'right') => {
    if (!answered) return 'idle'
    const isRight = (side === 'left') === round.correctLeft
    if (isRight) return 'correct'
    return picked === side ? 'wrong' : 'dim'
  }

  return (
    <main className="app">
      <Sparkles />
      <button type="button" className="music" onClick={toggleMusic} aria-pressed={music}
        aria-label={music ? 'Turn music off' : 'Turn music on'}>
        <Speaker on={music} /><span>{music ? 'On' : 'Off'}</span>
      </button>
      {screen === 'welcome' && (
        <section className="screen welcome">
          <Moustache size={8} />
          <h1 className="h1">Guess Santa’s Stache!</h1>
          <p className="sub">Two moustaches. One Santa.</p>
          {loadMsg && <p className="notice" role="status">{loadMsg}</p>}
          {active && (
            <p className="banner">
              Playing set: <strong>{active.title}</strong> · {active.rounds.length} rounds{' '}
              <button type="button" className="link" onClick={() => { setActive(null); window.history.replaceState(null, '', window.location.pathname) }}>
                Play the official game
              </button>
            </p>
          )}
          <form onSubmit={e => { e.preventDefault(); start() }} className="stack">
            <label className="sr" htmlFor="nick">Nickname</label>
            <input id="nick" className="input" value={nick} maxLength={20} placeholder="Your nickname"
              autoComplete="nickname" onChange={e => setNick(e.target.value)} />
            <button className="btn btn-red" type="submit" disabled={!nick.trim()}>Let's play</button>
            <button className="btn btn-ghost" type="button" onClick={() => setScreen('board')}>Leaderboard</button>
            <button className="btn btn-green" type="button" onClick={() => setScreen('sets')}>Make your own set</button>
          </form>
          {!isRemote && <p className="tiny">Demo mode: leaderboard is local to this device.</p>}
        </section>
      )}

      {screen === 'play' && round && (
        <section className="screen play">
          <header className="hud">
            <span>Round {idx + 1}/{total}</span>
            <span>Score {score}</span>
          </header>
          <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={idx + (answered ? 1 : 0)}>
            <div style={{ width: `${((idx + (answered ? 1 : 0)) / total) * 100}%` }} />
          </div>
          <p className="prompt">{active ? active.prompt : OFFICIAL_PROMPT}</p>
          <div className="cards">
            <PortraitCard key={`l${idx}`} portrait={left!} label="Left" band={band} strip={strip} shift={shiftL} inset={SIDE} revealed={answered} disabled={answered}
              state={cardState('left')} onPick={() => pick('left')} />
            <PortraitCard key={`r${idx}`} portrait={right!} label="Right" band={band} strip={strip} shift={shiftR} inset={SIDE} revealed={answered} disabled={answered}
              state={cardState('right')} onPick={() => pick('right')} />
          </div>
          <div className="result" aria-live="polite">
            {answered && (
              <>
                <p className={`verdict ${correct ? 'ok' : 'no'}`}>
                  {active
                    ? (correct ? 'Ho Ho Ho! You got it!' : 'Oh deer! Not that one!')
                    : (correct ? 'Ho Ho Ho! You found Santa!' : 'Oh deer! That’s not Santa!')}
                </p>
                <button className="btn btn-red" autoFocus onClick={next}>
                  {idx + 1 < total ? 'Next round' : 'See results'}
                </button>
              </>
            )}
          </div>
          {answered && correct && <Confetti key={idx} />}
        </section>
      )}

      {screen === 'final' && (
        <section className="screen final">
          <Moustache size={6} />
          <p className="sub">Final score</p>
          <p className="big">{finalScore.current}<small>/{total}</small></p>
          <h2 className="h2">{title(finalScore.current, total, !!active)}</h2>
          <p className="muted">Finished in {(elapsed / 1000).toFixed(1)}s</p>
          <p className="tiny" aria-live="polite">
            {active && 'Custom sets aren’t added to the Hall of Fame.'}
            {save === 'saving' && 'Saving to the Hall of Fame…'}
            {save === 'saved' && (isRemote ? 'Saved to the global Hall of Fame ✓' : 'Saved to the local demo leaderboard ✓')}
            {save === 'error' && <>Couldn’t save your score. <button className="link" onClick={() => doSave(finalScore.current, elapsed)}>Retry</button></>}
          </p>
          <div className="stack">
            <button className="btn btn-red" onClick={() => start()}>Play again</button>
            <button className="btn btn-green" onClick={() => setScreen('board')}>View leaderboard</button>
            <button className="btn btn-ghost" onClick={share}>{copied ? 'Link copied!' : active ? (active.remoteId ? 'Share this set' : 'Share game') : 'Share game'}</button>
          </div>
          {active?.id.startsWith('shared-') && active.remoteId && (
            <p className="tiny">
              {reported ? 'Thanks, we’ll take a look.' : <>Something wrong with this set?{' '}
                <button className="link" onClick={() => reportSet(active.remoteId!).then(() => setReported(true)).catch(() => setLoadMsg('Could not send the report.'))}>Report it</button></>}
            </p>
          )}
          {finalScore.current >= 3 && <Confetti />}
        </section>
      )}

      {screen === 'sets' && (
        <SetBuilder onBack={() => setScreen('welcome')}
          onPlay={set => { setActive(set); if (nick.trim()) start(set); else setScreen('welcome') }} />
      )}

      {screen === 'board' && (
        <Leaderboard highlight={nick.trim()} onBack={() => setScreen(elapsed && startRef.current ? 'final' : 'welcome')} />
      )}
    </main>
  )
}
