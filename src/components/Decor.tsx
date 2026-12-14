// Tiny pixel-art sprites drawn as crisp SVG rects.
// Legend: o = dark green outline, # = cream, r = red, g = gold, w = white, . = empty
const PAL: Record<string, string> = { o: '#174C39', '#': '#F8F1E5', r: '#B32632', g: '#C6A15B', w: '#ffffff', d: '#0f3326' }

export function Sprite({ rows, px, className, pal }: { rows: string[]; px: number; className?: string; pal?: Record<string, string> }) {
  const P = pal ? { ...PAL, ...pal } : PAL
  const w = rows[0].length
  return (
    <svg className={className} width={w * px} height={rows.length * px} viewBox={`0 0 ${w} ${rows.length}`}
      shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) =>
        [...row].map((c, x) => (P[c] ? <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={P[c]} /> : null)),
      )}
    </svg>
  )
}

const STACHE = [
  '......oooo....oooo......',
  '....oo####oooo####oo....',
  '..oo#####oo##oo#####oo..',
  '.o######oo####oo######o.',
  'o#####oo########oo#####o',
  'o###oo############oo###o',
  'oo#o..oo########oo..o#oo',
  '..oo....oooooooo....oo..',
]
const STAR = ['...g...', '...g...', '..ggg..', 'ggggggg', '..ggg..', '.gg.gg.', '.g...g.']
const FLAKE = ['..w.w..', '...w...', 'w.www.w', '..www..', 'w.www.w', '...w...', '..w.w..']
const HAT = [
  '.........ww.',
  '........wwww',
  '.......rrww.',
  '......rrrr..',
  '.....rrrrr..',
  '...rrrrrrr..',
  '..rrrrrrrr..',
  '.wwwwwwwwww.',
  '.wwwwwwwwww.',
]

export function Moustache({ size = 6 }: { size?: number }) {
  return (
    <div className="stache-icon">
      <Sprite rows={STACHE} px={size} />
    </div>
  )
}
export function SantaHat({ px = 4 }: { px?: number }) { return <Sprite rows={HAT} px={px} /> }

export function Sparkles() {
  return (
    <div className="sparkles" aria-hidden="true">
      <span className="sp sp0"><Sprite rows={STAR} px={3} /></span>
      <span className="sp sp1"><Sprite rows={FLAKE} px={4} className="flake" /></span>
      <span className="sp sp2"><Sprite rows={STAR} px={2} /></span>
      <span className="sp sp3"><Sprite rows={FLAKE} px={5} className="flake" /></span>
      <span className="sp sp4"><Sprite rows={STAR} px={3} /></span>
      <span className="sp sp5"><Sprite rows={HAT} px={3} /></span>
    </div>
  )
}

const COLORS = ['#B32632', '#C6A15B', '#174C39', '#F8F1E5']
export function Confetti() {
  return (
    <div className="confetti" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => (
        <i key={i} style={{
          left: `${(i * 37) % 100}%`, background: COLORS[i % 4],
          animationDelay: `${(i % 6) * 60}ms`, ['--dx' as string]: `${((i * 53) % 120) - 60}px`,
        }} />
      ))}
    </div>
  )
}

// Christmas baubles used as ornaments on the mask edges. X = body colour, w = shine, g = gold cap.
const BAUBLE = [
  '...ggg...',
  '....g....',
  '..ooooo..',
  '.oXXXXXo.',
  'oXwwXXXXo',
  'oXwXXXXXo',
  'oXXXXXXXo',
  'oXXXXXXXo',
  '.oXXXXXo.',
  '..ooooo..',
]
export type BaubleColor = 'red' | 'gold' | 'green' | 'cream'
const BODY: Record<BaubleColor, string> = { red: '#B32632', gold: '#C6A15B', green: '#2e9e5b', cream: '#F8F1E5' }
export function Bauble({ color }: { color: BaubleColor }) {
  return <Sprite rows={BAUBLE} px={1} pal={{ X: BODY[color] }} className="bauble" />
}

const SPEAKER = [
  '....oo....',
  '...ooo..o.',
  'oooooo...o',
  'oooooo.o.o',
  'oooooo.o.o',
  'oooooo...o',
  '...ooo..o.',
  '....oo....',
]
const SPEAKER_OFF = [
  '....oo....',
  '...ooo.r.r',
  'oooooo..r.',
  'oooooo.r.r',
  'oooooo....',
  'oooooo....',
  '...ooo....',
  '....oo....',
]
export function Speaker({ on }: { on: boolean }) { return <Sprite rows={on ? SPEAKER : SPEAKER_OFF} px={3} /> }
