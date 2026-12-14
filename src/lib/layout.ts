// Shared geometry: lines both moustaches of a round up on one strip so the two cards match.
export const ZOOM = 1.14 // portraits are slightly oversized so they can be shifted without gaps
export interface Edge { top: number; bottom: number }

const centre = (p?: Edge) => (p ? (p.top + p.bottom) / 2 : 50)

export function pairLayout(l?: Edge, r?: Edge) {
  const avg = (centre(l) + centre(r)) / 2
  return {
    band: 50 + ZOOM * (avg - 50),
    strip: l && r ? Math.max(l.bottom - l.top, r.bottom - r.top) : 10,
    shiftL: l ? ZOOM * (avg - centre(l)) : 0,
    shiftR: r ? ZOOM * (avg - centre(r)) : 0,
  }
}
