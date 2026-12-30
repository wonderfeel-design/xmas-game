-- Leaderboard: scores table + server-side validated submit_score().
create table if not exists public.scores (
  id          bigint generated always as identity primary key,
  session_id  uuid not null unique,                 -- one result per game session
  nickname    text not null check (char_length(nickname) between 1 and 20),
  score       smallint not null check (score between 0 and 5),
  duration_ms integer not null check (duration_ms between 3000 and 3600000),
  created_at  timestamptz not null default now()
);
create index if not exists scores_rank on public.scores (score desc, duration_ms asc);

alter table public.scores enable row level security;
-- Anyone can read the leaderboard; nobody can write directly.
drop policy if exists "public read" on public.scores;
create policy "public read" on public.scores for select using (true);
revoke insert, update, delete on public.scores from anon, authenticated;

-- Server-side validated insert. Duplicate session_id is silently ignored.
create or replace function public.submit_score(
  p_session_id uuid, p_nickname text, p_score int, p_duration_ms int
) returns boolean
language plpgsql security definer set search_path = public as $$
declare n text := btrim(coalesce(p_nickname, ''));
begin
  if char_length(n) < 1 or char_length(n) > 20 then raise exception 'invalid nickname'; end if;
  if p_score < 0 or p_score > 5 then raise exception 'invalid score'; end if;
  -- 5 rounds cannot realistically be finished in under 3s
  if p_duration_ms < 3000 or p_duration_ms > 3600000 then raise exception 'invalid duration'; end if;
  insert into public.scores (session_id, nickname, score, duration_ms)
  values (p_session_id, n, p_score, p_duration_ms)
  on conflict (session_id) do nothing;
  return found;
end $$;
revoke all on function public.submit_score from public;
grant execute on function public.submit_score to anon, authenticated;
