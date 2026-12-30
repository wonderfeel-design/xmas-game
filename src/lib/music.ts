// Chiptune "Jingle Bells" (public domain, 1857) generated with WebAudio — no audio file needed.
// Browsers only allow sound after a user gesture, so start() must be called from one.
type Note = [string, number] // [pitch, beats]; '' = rest

const MELODY: Note[] = [
  ['E4', 1], ['E4', 1], ['E4', 2], ['E4', 1], ['E4', 1], ['E4', 2],
  ['E4', 1], ['G4', 1], ['C4', 1.5], ['D4', 0.5], ['E4', 4],
  ['F4', 1], ['F4', 1], ['F4', 1.5], ['F4', 0.5], ['F4', 1], ['E4', 1], ['E4', 1], ['E4', 0.5], ['E4', 0.5],
  ['E4', 1], ['D4', 1], ['D4', 1], ['E4', 1], ['D4', 2], ['G4', 2],
]
const BASS_ROOTS = ['C3', 'C3', 'C3', 'C3', 'F3', 'C3', 'G3', 'C3'] // one per 4-beat bar, played on beats 1 and 3
const BPM = 150
const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const freq = (n: string) => 440 * Math.pow(2, (SEMI[n[0]] + 12 * (Number(n[1]) + 1) - 69) / 12)

let ctx: AudioContext | null = null
let master: GainNode | null = null
let timer: number | undefined
let playing = false
let nextBar = 0

function tone(type: OscillatorType, f: number, t: number, dur: number, vol: number) {
  const o = ctx!.createOscillator(), g = ctx!.createGain()
  o.type = type; o.frequency.value = f
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.05, dur * 0.95))
  o.connect(g); g.connect(master!); o.start(t); o.stop(t + dur)
}

function scheduleLoop(t0: number) {
  const beat = 60 / BPM
  let t = t0
  for (const [n, b] of MELODY) { if (n) tone('square', freq(n), t, b * beat, 0.35); t += b * beat }
  BASS_ROOTS.forEach((r, i) => {
    for (const off of [0, 2]) tone('triangle', freq(r), t0 + (i * 4 + off) * beat, 1.8 * beat, 0.5)
  })
  return t0 + 32 * beat
}

function pump() {
  if (!playing || !ctx) return
  // keep ~1 loop scheduled ahead
  while (nextBar < ctx.currentTime + 14) nextBar = scheduleLoop(nextBar)
}

export function startMusic() {
  if (playing) return
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  if (!AC) return
  if (!ctx) { ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.12; master.connect(ctx.destination) }
  void ctx.resume()
  playing = true
  nextBar = ctx.currentTime + 0.1
  pump()
  timer = window.setInterval(pump, 2000)
}

export function stopMusic() {
  playing = false
  window.clearInterval(timer)
  // Closing the context cancels everything already scheduled.
  void ctx?.close(); ctx = null; master = null
}
