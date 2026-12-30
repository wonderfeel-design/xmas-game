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
2. Apply the database migrations in `supabase/migrations` (see "Applying the database" below), or paste them into the SQL Editor in order.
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

### Securing shared sets (one-time setup)
1. Supabase → Authentication → Sign In / Providers → turn **Allow anonymous sign-ins** ON. Players are signed in silently (no registration); each gets a throwaway user id that owns what they upload.
2. Apply the migration `supabase/migrations/*_custom_photo_sets.sql` (see below). It creates the `set-photos` bucket and `photo_sets` / `set_reports` tables and the functions `create_photo_set`, `get_photo_set`, `report_photo_set`, `delete_photo_set`.
3. Recommended: create a free Cloudflare Turnstile widget, put the **site key** in `VITE_TURNSTILE_SITE_KEY`, and paste the **secret key** in Supabase → Authentication → Bot and Abuse Protection (CAPTCHA provider: Cloudflare Turnstile). Without it, anyone can create anonymous users (Supabase limits this to 30 per hour per IP).

What the rules enforce (server-side, in Postgres/Storage RLS):
- Uploads need a signed-in user and must go into `<user id>/<uuid>.jpg` (JPEG, 600 KB max, 100 files per user). The bucket cannot be listed.
- A set can only reference photos its creator uploaded to their own folder. 2–10 rounds, strip 5–25%, 5 sets/hour/user, 10/hour/IP, 200/hour overall.
- Players can report a set; 3 distinct reports hide it automatically. The creator can delete their set (and its photos) from the browser that created it.
- To take a set down yourself: set `hidden = true` on its row in `photo_sets`.

Known limits: the bucket is public-read, so anyone who has a photo's URL can view it (the URLs are random, unlisted). Content is not moderated automatically; add an Edge Function that screens images if you need that. Anonymous users lose the ability to delete their set if they clear browser data. Custom sets are not added to the Hall of Fame.

## Applying the database (Supabase CLI)
All database changes live in `supabase/migrations` (both are safe to re-run). Run these on your own computer, in the project folder:

```bash
npm install
npx supabase login
npx supabase link --project-ref vnbpxtbznoqfdlddrmqf
npx supabase db push --dry-run   # preview what would change
npx supabase db push             # apply it to the hosted project
```

- `supabase/config.jsonc` turns on anonymous sign-ins. Before `npx supabase config push`, set `auth.site_url` in it to your deployed URL, because the push replaces the hosted setting.
- New database changes: `npx supabase migration new <name>`, edit the file, then `db push`.
- The CLI never needs your database password for `db push` after `link`; if it asks, reset it in the dashboard and enter it in your terminal only.
