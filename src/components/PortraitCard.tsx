import type { CSSProperties } from 'react'
import type { Portrait } from '../config/rounds'

interface Props {
  portrait: Portrait
  label: string
  band: number   // shared strip centre for both cards in the round (% of card height)
  strip: number  // strip height (%)
  shift: number  // vertical image offset (% of card) that lines this moustache up with the band
  inset: number  // side mask width (%)
  revealed: boolean
  disabled: boolean
  state: 'idle' | 'correct' | 'wrong' | 'dim'
  onPick: () => void
}

export const ZOOM = 1.14 // image is slightly oversized so it can be shifted without gaps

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
      <span className="panel panel-top" />
      <span className="panel panel-bottom" />
      <span className="panel panel-left" />
      <span className="panel panel-right" />
      <span className="tag">{revealed ? portrait.name : label}</span>
    </button>
  )
}
