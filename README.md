# Guess Santa's Stache! 🎅

Two moustaches. One Santa. React + TypeScript + Vite, no UI libraries.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Replace the 10 portraits
1. Put your images in `public/portraits/` (same framing on all, ~4:5 portrait, 350×440+ px).
2. Edit **`src/config/rounds.ts`** — one entry per round: `image` path, `name`,
   `y` (moustache centre, % from top) and `strip` (visible strip height, %).
3. `npm run dev`, play, and nudge `y` / `strip` until only the moustache shows. Game logic never changes.

## Supabase (global leaderboard)
1. Create a project at supabase.com.
2. SQL Editor → paste and run `supabase/schema.sql` (table, RLS, validated `submit_score` function).
3. Project Settings → API: copy the Project URL and the **anon public** key.
4. Copy `.env.example` to `.env.local` and fill `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.

Without these variables the game runs with a clearly labelled **local demo leaderboard** (browser only).

Server-side rules: clients cannot insert directly (RLS, no insert policy). Only `submit_score` writes:
nickname 1–20 chars, score 0–5, duration 3 s–1 h, `session_id` unique (duplicates ignored).
Note: with no login, a determined cheater can still call the function with fake values; this stops
casual abuse and duplicates, not a motivated attacker.

## Deploy
**Vercel:** push to GitHub → vercel.com/new → import repo (Vite is auto-detected) → add the two
`VITE_SUPABASE_*` env vars → Deploy.
**Netlify:** Add new site → import repo → build command `npm run build`, publish dir `dist` → add the two env vars → Deploy.
(Env vars are baked in at build time, so redeploy after changing them. The anon key is designed to be public.)

## Custom photo sets (players make their own rounds)
- On the welcome screen, **Make your own set**: pick two photos per round, drag the top/bottom edges so only the moustache shows, tick the correct one, and write the question.
- **Save on this device** (IndexedDB) or **Save & get share link** (`/?set=abc12345`, needs Supabase).
- Setup: run `supabase/custom-sets.sql` in the Supabase SQL Editor (creates the `set-photos` bucket, `photo_sets` table and the validated `create_photo_set` / `get_photo_set` functions).
- Limits: JPEG only (photos are resized in the browser), 600 KB per file, 2–10 rounds, 10 sets per IP per hour, 200 per hour overall. Links are unlisted but public. There is no content moderation: to take a set down, set `hidden = true` on its row in `photo_sets`.
- Custom sets are not added to the Hall of Fame.
