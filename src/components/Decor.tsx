export function Moustache({ size = 120 }: { size?: number }) {
  return (
    <svg className="stache-icon" width={size} viewBox="0 0 120 50" aria-hidden="true">
      <path
        d="M60 14 C48 2 28 2 14 12 C2 20 0 34 6 40 C10 30 22 24 34 28 C46 32 54 26 60 20 C66 26 74 32 86 28 C98 24 110 30 114 40 C120 34 118 20 106 12 C92 2 72 2 60 14 Z"
        fill="#F8F1E5" stroke="#174C39" strokeWidth="3" strokeLinejoin="round"
      />
    </svg>
  )
}

export function Sparkles() {
  const items = ['✦', '❄', '✦', '❄', '✧', '❄']
  return (
    <div className="sparkles" aria-hidden="true">
      {items.map((c, i) => <span key={i} className={`sp sp${i}`}>{c}</span>)}
    </div>
  )
}

const COLORS = ['#B32632', '#C6A15B', '#174C39', '#F8F1E5']
export function Confetti() {
  const bits = Array.from({ length: 24 }, (_, i) => i)
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map(i => (
        <i key={i} style={{
          left: `${(i * 37) % 100}%`,
          background: COLORS[i % 4],
          animationDelay: `${(i % 6) * 60}ms`,
          ['--dx' as string]: `${((i * 53) % 120) - 60}px`,
        }} />
      ))}
    </div>
  )
}
