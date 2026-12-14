// Tiny pixel-art sprites drawn as crisp SVG rects.
// Legend: o = dark green outline, # = cream, r = red, g = gold, w = white, . = empty
const PAL: Record<string, string> = { o: '#174C39', '#': '#F8F1E5', r: '#B32632', g: '#C6A15B', w: '#ffffff', d: '#0f3326' }

function Sprite({ rows, px, className }: { rows: string[]; px: number; className?: string }) {
  const w = rows[0].length
  return (
    <svg className={className} width={w * px} height={rows.length * px} viewBox={`0 0 ${w} ${rows.length}`}
      shapeRendering="crispEdges" aria-hidden="true">
      {rows.flatMap((row, y) =>
        [...row].map((c, x) => (PAL[c] ? <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={PAL[c]} /> : null)),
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
