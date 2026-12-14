import type { CSSProperties } from 'react'
import type { Portrait } from '../config/rounds'
import { Bauble, type BaubleColor } from './Decor'

interface Props {
  portrait: Portrait
  label: string
  band: number   // shared strip centre for both cards in the round (% of card height)
  strip: number  // strip height (% of image height)
  shift: number  // vertical image offset (% of card) that lines this moustache up with the band
  inset: number  // side mask width (%)
  revealed: boolean
  disabled: boolean
  state: 'idle' | 'correct' | 'wrong' | 'dim'
  onPick: () => void
}

export const ZOOM = 1.14 // image is slightly oversized so it can be shifted without gaps

// Ornaments sit on the mask edges (they are children of the panels, so they leave with them).
// They overlap the strip only slightly: just enough to hide nose, mouth and ears.
const TOP: [number, BaubleColor][] = [[24, 'gold'], [50, 'red'], [76, 'green']]
const BOTTOM: [number, BaubleColor][] = [[24, 'red'], [50, 'cream'], [76, 'gold']]

// One full portrait + four solid CSS panels (top, bottom, left, right).
// The image never moves or resizes on reveal; only the panels slide away.
export function PortraitCard({ portrait, label, band, strip, shift, inset, revealed, disabled, state, onPick }: Props) {
  const top = band - strip / 2
  const style = {
    '--top': `${top}%`, '--strip': `${strip}%`, '--bottom': `${100 - (top + strip)}%`,
    '--inset': `${inset}%`, '--shift': `${shift}%`, '--zoom': `${ZOOM * 100}%`,
  } as CSSProperties
  return (
    <button type="button" className={`card ${revealed ? 'revealed' : ''} ${state}`} style={style}
      onClick={onPick} disabled={disabled}
      aria-label={revealed ? `${label}: ${portrait.name}` : `Choose ${label}`}>
      <img src={portrait.image} alt={revealed ? portrait.name : ''} draggable={false} />
      <span className="panel panel-top">
        {TOP.map(([x, c]) => <span key={x} className="orn orn-top" style={{ left: `${x}%` }}><Bauble color={c} /></span>)}
      </span>
      <span className="panel panel-bottom">
        {BOTTOM.map(([x, c]) => <span key={x} className="orn orn-bottom" style={{ left: `${x}%` }}><Bauble color={c} /></span>)}
      </span>
      <span className="panel panel-left"><span className="orn orn-left"><Bauble color="red" /></span></span>
      <span className="panel panel-right"><span className="orn orn-right"><Bauble color="gold" /></span></span>
      <span className="tag">{revealed ? portrait.name : label}</span>
    </button>
  )
}
