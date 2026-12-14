// ─────────────────────────────────────────────────────────────
// IMAGE CONFIG — the only file you edit to swap portraits.
// 1. Drop your image into /public/portraits/
// 2. Change `image` below (path relative to /public).
// 3. Tune `y` (moustache centre, % of image height, 0 = top)
//    and `strip` (visible strip height, %) until only the
//    moustache shows. No game logic changes needed.
// ─────────────────────────────────────────────────────────────
export interface Portrait {
  name: string
  image: string
  y: number
  strip: number
}
export interface RoundConfig {
  id: number
  santa: Portrait
  ordinary: Portrait
}

export const ROUNDS: RoundConfig[] = [
  {
    id: 1,
    santa: { name: 'Santa Nick', image: '/portraits/santa-01.jpg', y: 50, strip: 14 },
    ordinary: { name: 'The Grandfather', image: '/portraits/grandfather.jpg', y: 51, strip: 14 },
  },
  {
    id: 2,
    santa: { name: 'Santa Noël', image: '/portraits/santa-02.jpg', y: 48, strip: 14 },
    ordinary: { name: 'The Barista', image: '/portraits/barista.jpg', y: 46, strip: 14 },
  },
  {
    id: 3,
    santa: { name: 'Santa Klaus', image: '/portraits/santa-03.jpg', y: 58, strip: 14 },
    ordinary: { name: 'The Office Worker', image: '/portraits/office-worker.jpg', y: 48, strip: 14 },
  },
  {
    id: 4,
    santa: { name: 'Santa Kris', image: '/portraits/santa-04.jpg', y: 59, strip: 14 },
    ordinary: { name: 'The Biker', image: '/portraits/biker.jpg', y: 51, strip: 14 },
  },
  {
    id: 5,
    santa: { name: 'Santa Claus', image: '/portraits/santa-05.jpg', y: 50, strip: 14 },
    ordinary: { name: 'El Pensionista', image: '/portraits/pensioner.jpg', y: 49, strip: 14 },
  },
]
