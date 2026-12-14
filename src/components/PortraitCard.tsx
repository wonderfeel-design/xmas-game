import type { CSSProperties } from 'react'
import type { Portrait } from '../config/rounds'

interface Props {
  portrait: Portrait
  label: string
  revealed: boolean
  disabled: boolean
  state: 'idle' | 'correct' | 'wrong' | 'dim'
  onPick: () => void
}

// One full portrait + two solid CSS panels. The image never moves or resizes;
// only the panels slide away on reveal.
export function PortraitCard({ portrait, label, revealed, disabled, state, onPick }: Props) {
  const top = portrait.y - portrait.strip / 2
  const style = { '--top': `${top}%`, '--bottom': `${100 - (top + portrait.strip)}%` } as CSSProperties
  return (
    <button
      type="button"
      className={`card ${revealed ? 'revealed' : ''} ${state}`}
      style={style}
      onClick={onPick}
      disabled={disabled}
      aria-label={revealed ? `${label}: ${portrait.name}` : `Choose ${label}`}
    >
      <img src={portrait.image} alt={revealed ? portrait.name : ''} draggable={false} />
      <span className="panel panel-top" />
      <span className="panel panel-bottom" />
      <span className="tag">{revealed ? portrait.name : label}</span>
    </button>
  )
}
