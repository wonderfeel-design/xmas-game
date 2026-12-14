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
