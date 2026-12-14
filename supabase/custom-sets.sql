-- Custom photo sets. Run once in Supabase → SQL Editor (after schema.sql).
-- Public bucket for set photos: JPEG only, 600 KB max per file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('set-photos', 'set-photos', true, 614400, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 614400, allowed_mime_types = array['image/jpeg'];

drop policy if exists "anon upload set photos" on storage.objects;
create policy "anon upload set photos" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'set-photos' and name ~ '^[0-9a-f-]{36}\.jpg$');

create table if not exists public.photo_sets (
  id         text primary key check (id ~ '^[a-z0-9]{8}$'),
  title      text not null check (char_length(title) between 1 and 40),
  prompt     text not null check (char_length(prompt) between 1 and 80),
  rounds     jsonb not null,
  ip_hash    text,
  hidden     boolean not null default false,   -- set to true to take a set down
  created_at timestamptz not null default now()
);
alter table public.photo_sets enable row level security;   -- no policies: no direct access
revoke all on public.photo_sets from anon, authenticated;

create or replace function public.create_photo_set(p_title text, p_prompt text, p_rounds jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare
  t text := btrim(coalesce(p_title, ''));
  q text := btrim(coalesce(p_prompt, ''));
  r jsonb; side text; clean jsonb := '[]'::jsonb; one jsonb; sides jsonb;
  hdr text := coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', 'unknown');
  h text := md5(hdr);
  new_id text;
begin
  if char_length(t) < 1 or char_length(t) > 40 then raise exception 'invalid title'; end if;
  if char_length(q) < 1 or char_length(q) > 80 then raise exception 'invalid prompt'; end if;
  if jsonb_typeof(p_rounds) <> 'array' or jsonb_array_length(p_rounds) < 2 or jsonb_array_length(p_rounds) > 10 then
    raise exception 'a set needs 2 to 10 rounds';
  end if;
  if (select count(*) from photo_sets where ip_hash = h and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too many sets, try again later';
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
      if coalesce(one->>'path', '') !~ '^[0-9a-f-]{36}\.jpg$' then raise exception 'invalid photo'; end if;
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
  insert into photo_sets (id, title, prompt, rounds, ip_hash) values (new_id, t, q, clean, h);
  return new_id;
end $$;

create or replace function public.get_photo_set(p_id text)
returns jsonb language sql security definer set search_path = public stable as $$
  select jsonb_build_object('id', id, 'title', title, 'prompt', prompt, 'rounds', rounds)
  from photo_sets where id = p_id and not hidden;
$$;

revoke all on function public.create_photo_set(text, text, jsonb) from public;
revoke all on function public.get_photo_set(text) from public;
grant execute on function public.create_photo_set(text, text, jsonb) to anon, authenticated;
grant execute on function public.get_photo_set(text) to anon, authenticated;
