// ─────────────────────────────────────────────────────────────
// IMAGE CONFIG — the only file you edit to add/swap portraits.
// 1. Drop your image into /public/portraits/
// 2. Add or edit a round below (path relative to /public).
// 3. `top` and `bottom` are the edges of the visible strip as a
//    % of the image height (0 = top). Everything above `top` and
//    below `bottom` is hidden by the green masks. Keep the strip
//    about 9–11% tall: top just under the nose, bottom just under
//    the moustache. Tune by playing and nudging by 0.5–1.
// The game picks GAME_LENGTH random rounds from this pool each time.
// ─────────────────────────────────────────────────────────────
export interface Portrait {
  name: string
  image: string
  top: number
  bottom: number
}
export interface RoundConfig {
  id: number
  santa: Portrait
  ordinary: Portrait
}

export const GAME_LENGTH = 5

export const ROUNDS: RoundConfig[] = [
  {
    id: 1,
    santa: { name: 'Santa Nick', image: '/portraits/santa-01.jpg', top: 46, bottom: 55 },
    ordinary: { name: 'The Grandfather', image: '/portraits/grandfather.jpg', top: 47, bottom: 56 },
  },
  {
    id: 2,
    santa: { name: 'Santa Noël', image: '/portraits/santa-02.jpg', top: 44, bottom: 53 },
    ordinary: { name: 'The Barista', image: '/portraits/barista.jpg', top: 42, bottom: 51 },
  },
  {
    id: 3,
    santa: { name: 'Santa Klaus', image: '/portraits/santa-03.jpg', top: 54, bottom: 63 },
    ordinary: { name: 'The Office Worker', image: '/portraits/office-worker.jpg', top: 43, bottom: 52 },
  },
  {
    id: 4,
    santa: { name: 'Santa Kris', image: '/portraits/santa-04.jpg', top: 55, bottom: 64 },
    ordinary: { name: 'The Biker', image: '/portraits/biker.jpg', top: 46, bottom: 55 },
  },
  {
    id: 5,
    santa: { name: 'Santa Claus', image: '/portraits/santa-05.jpg', top: 46, bottom: 55 },
    ordinary: { name: 'El Pensionista', image: '/portraits/pensioner.jpg', top: 45, bottom: 54 },
  },
  // ── Bearded set (v2) ──
  {
    id: 6,
    santa: { name: 'Santa Jingle', image: '/portraits/santa-01-v2.jpg', top: 47, bottom: 56 },
    ordinary: { name: 'Bearded Grandfather', image: '/portraits/grandfather-v2.jpg', top: 47, bottom: 56 },
  },
  {
    id: 7,
    santa: { name: 'Santa Frost', image: '/portraits/santa-02-v2.jpg', top: 44, bottom: 53 },
    ordinary: { name: 'Bearded Barista', image: '/portraits/barista-v2.jpg', top: 43, bottom: 52 },
  },
  {
    id: 8,
    santa: { name: 'Santa Holly', image: '/portraits/santa-03-v2.jpg', top: 54, bottom: 63 },
    ordinary: { name: 'Bearded Office Worker', image: '/portraits/office-worker-v2.jpg', top: 44, bottom: 53 },
  },
  {
    id: 9,
    santa: { name: 'Santa Tinsel', image: '/portraits/santa-04-v2.jpg', top: 54, bottom: 63 },
    ordinary: { name: 'Bearded Biker', image: '/portraits/biker-v2.jpg', top: 45, bottom: 54 },
  },
  {
    id: 10,
    santa: { name: 'Santa Cocoa', image: '/portraits/santa-05-v2.jpg', top: 46, bottom: 55 },
    ordinary: { name: 'Bearded Pensioner', image: '/portraits/pensioner-v2.jpg', top: 46, bottom: 55 },
  },
]
