-- Custom photo sets, SECURED (anonymous sign-in, per-user upload folders, reports, owner delete).
-- Requires: Authentication → Sign In / Providers → "Allow anonymous sign-ins" = ON
--           (and ideally Authentication → Bot and Abuse Protection → CAPTCHA = Cloudflare Turnstile).
--
-- Model: players are signed in anonymously (no registration). Each upload must go into a folder named
-- with the uploader's user id, and every shared set is owned by that user.

-- Public-read bucket (unlisted: files have random names and listing is not allowed). JPEG only, 600 KB max.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('set-photos', 'set-photos', true, 614400, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 614400, allowed_mime_types = array['image/jpeg'];

-- Remove the earlier, weaker policy if it was ever created.
drop policy if exists "anon upload set photos" on storage.objects;
drop policy if exists "users upload to own folder" on storage.objects;
drop policy if exists "users delete own photos" on storage.objects;

-- Signed-in (incl. anonymous) users may upload only to <their user id>/<uuid>.jpg, max 100 files each.
create policy "users upload to own folder" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'set-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'
    and (select count(*) from storage.objects o
         where o.bucket_id = 'set-photos' and o.owner_id = (select auth.uid())::text) < 100
  );
-- Owners may delete their own photos. There is no select policy, so nobody can list the bucket.
create policy "users delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'set-photos' and owner_id = (select auth.uid())::text);

create table if not exists public.photo_sets (
  id         text primary key check (id ~ '^[a-z0-9]{8}$'),
  title      text not null check (char_length(title) between 1 and 40),
  prompt     text not null check (char_length(prompt) between 1 and 80),
  rounds     jsonb not null,
  owner      uuid,
  ip_hash    text,
  hidden     boolean not null default false,   -- true = taken down (by owner, by reports, or by you)
  created_at timestamptz not null default now()
);
alter table public.photo_sets add column if not exists owner uuid;
alter table public.photo_sets enable row level security;   -- no policies: no direct access
revoke all on public.photo_sets from anon, authenticated;

create table if not exists public.set_reports (
  set_id     text not null references public.photo_sets(id) on delete cascade,
  reporter   text not null,
  created_at timestamptz not null default now(),
  primary key (set_id, reporter)
);
alter table public.set_reports enable row level security;
revoke all on public.set_reports from anon, authenticated;

-- Create a set. Caller must be signed in; photo paths must live in the caller's own folder.
create or replace function public.create_photo_set(p_title text, p_prompt text, p_rounds jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  t text := btrim(coalesce(p_title, ''));
  q text := btrim(coalesce(p_prompt, ''));
  r jsonb; side text; clean jsonb := '[]'::jsonb; one jsonb; sides jsonb;
  h text := md5(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', 'unknown'));
  path_re text;
  new_id text;
begin
  if uid is null then raise exception 'sign-in required'; end if;
  path_re := '^' || uid::text || '/[0-9a-f-]{36}\.jpg$';
  if char_length(t) < 1 or char_length(t) > 40 then raise exception 'invalid title'; end if;
  if char_length(q) < 1 or char_length(q) > 80 then raise exception 'invalid prompt'; end if;
  if jsonb_typeof(p_rounds) <> 'array' or jsonb_array_length(p_rounds) < 2 or jsonb_array_length(p_rounds) > 10 then
    raise exception 'a set needs 2 to 10 rounds';
  end if;
  if (select count(*) from photo_sets where owner = uid and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'too many sets, try again later';
  end if;
  if (select count(*) from photo_sets where ip_hash = h and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too many sets from this network, try again later';
  end if;
  if (select count(*) from photo_sets where created_at > now() - interval '1 hour') >= 200 then
    raise exception 'busy, try again later';
  end if;

  for r in select * from jsonb_array_elements(p_rounds) loop
    if r->>'correct' not in ('a', 'b') then raise exception 'invalid answer'; end if;
    sides := '{}'::jsonb;
    foreach side in array array['a', 'b'] loop
      one := r->side;
      if jsonb_typeof(one) <> 'object' then raise exception 'invalid round'; end if;
      if coalesce(one->>'path', '') !~ path_re then raise exception 'invalid photo'; end if;
      if not exists (select 1 from storage.objects o where o.bucket_id = 'set-photos' and o.name = one->>'path'
                     and o.owner_id = uid::text) then
        raise exception 'photo not uploaded';
      end if;
      if jsonb_typeof(one->'top') <> 'number' or jsonb_typeof(one->'bottom') <> 'number' then raise exception 'invalid mask'; end if;
      if (one->>'top')::numeric < 0 or (one->>'bottom')::numeric > 100
         or (one->>'bottom')::numeric - (one->>'top')::numeric < 5
         or (one->>'bottom')::numeric - (one->>'top')::numeric > 25 then
        raise exception 'invalid mask size';
      end if;
      if char_length(coalesce(one->>'name', '')) > 24 then raise exception 'name too long'; end if;
      sides := sides || jsonb_build_object(side, jsonb_build_object(
        'path', one->>'path', 'top', (one->>'top')::numeric, 'bottom', (one->>'bottom')::numeric,
        'name', btrim(coalesce(one->>'name', ''))));
    end loop;
    clean := clean || jsonb_build_array(sides || jsonb_build_object('correct', r->>'correct'));
  end loop;

  loop
    new_id := substr(md5(random()::text || clock_timestamp()::text), 1, 8);
    exit when not exists (select 1 from photo_sets where id = new_id);
  end loop;
  insert into photo_sets (id, title, prompt, rounds, owner, ip_hash) values (new_id, t, q, clean, uid, h);
  return new_id;
end $$;

-- Anyone with the link can read a set that is not taken down.
create or replace function public.get_photo_set(p_id text)
returns jsonb language sql security definer set search_path = public stable as $$
  select jsonb_build_object('id', id, 'title', title, 'prompt', prompt, 'rounds', rounds)
  from photo_sets where id = p_id and not hidden;
$$;

-- Anyone can report a set (once per user/network). 3 distinct reports hide it automatically.
create or replace function public.report_photo_set(p_id text)
returns void language plpgsql security definer set search_path = public as $$
declare
  who text := coalesce(auth.uid()::text,
                       md5(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', 'unknown')));
begin
  if not exists (select 1 from photo_sets where id = p_id) then return; end if;
  insert into set_reports (set_id, reporter) values (p_id, who) on conflict do nothing;
  if (select count(*) from set_reports where set_id = p_id) >= 3 then
    update photo_sets set hidden = true where id = p_id;
  end if;
end $$;

-- The owner can take their own set down.
create or replace function public.delete_photo_set(p_id text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'sign-in required'; end if;
  update photo_sets set hidden = true where id = p_id and owner = auth.uid();
  return found;
end $$;

revoke all on function public.create_photo_set(text, text, jsonb) from public, anon;
revoke all on function public.get_photo_set(text) from public;
revoke all on function public.report_photo_set(text) from public;
revoke all on function public.delete_photo_set(text) from public, anon;
grant execute on function public.create_photo_set(text, text, jsonb) to authenticated;
grant execute on function public.delete_photo_set(text) to authenticated;
grant execute on function public.get_photo_set(text) to anon, authenticated;
grant execute on function public.report_photo_set(text) to anon, authenticated;
