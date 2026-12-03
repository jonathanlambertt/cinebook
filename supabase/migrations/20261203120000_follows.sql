-- Following, and seeing other people's profiles.
--
-- Profiles, logs and watchlists are public to everyone signed in, and anyone
-- can follow anyone without asking. Ratings stay private until a screen shows
-- other people's. Since reads are no longer limited to your own rows, the app
-- filters its own-data queries by user id.

-- ── follows: one row per person following another ──────────────────────────

create table public.follows (
  follower_id uuid not null,
  followee_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  -- Named, because the app's queries pick which profile to embed by these names.
  constraint follows_follower_id_fkey foreign key (follower_id)
    references public.profiles (id) on delete cascade,
  constraint follows_followee_id_fkey foreign key (followee_id)
    references public.profiles (id) on delete cascade,
  constraint follows_not_self check (follower_id <> followee_id)
);

-- Someone's followers, newest first. The primary key covers who they follow.
create index follows_followee_created_at_idx
  on public.follows (followee_id, created_at desc);

alter table public.follows enable row level security;

create policy "follows: authenticated read" on public.follows
  for select to authenticated using (true);

create policy "follows: insert own" on public.follows
  for insert to authenticated
  with check ((select auth.uid()) = follower_id);

create policy "follows: delete own" on public.follows
  for delete to authenticated
  using ((select auth.uid()) = follower_id);

grant select, insert, delete on public.follows to authenticated;

-- ── Public profiles, logs and watchlists ─────────────────────────────────────
-- The tables already grant select to authenticated; only the policies change.

drop policy "profiles: read own" on public.profiles;
create policy "profiles: authenticated read" on public.profiles
  for select to authenticated using (true);

drop policy "logs: read own" on public.logs;
create policy "logs: authenticated read" on public.logs
  for select to authenticated using (true);

drop policy "watchlist: read own" on public.watchlist;
create policy "watchlist: authenticated read" on public.watchlist
  for select to authenticated using (true);

comment on function public.logged_movie_count(uuid) is
  'How many different movies someone has logged. Works for anyone''s profile.';

-- ── Finding people ───────────────────────────────────────────────────────────

-- People whose username starts with the search, or whose display name contains
-- it, leaving out the person searching. A leading @ is ignored, and % and _
-- match only themselves. Exact usernames come first, then other usernames,
-- then display names.
create function public.search_profiles(search text)
returns table (id uuid, username text, display_name text)
language sql
stable
security invoker
set search_path = ''
as $$
  with term as (
    select lower(ltrim(btrim(search_profiles.search), '@')) as plain
  ),
  pattern as (
    -- like's escape character is a backslash, so escape it first.
    select
      plain,
      replace(replace(replace(plain, '\', '\\'), '%', '\%'), '_', '\_')
        as escaped
    from term
  )
  select p.id, p.username, p.display_name
  from public.profiles p
  cross join pattern
  where pattern.plain <> ''
    and p.id <> (select auth.uid())
    and (
      p.username like pattern.escaped || '%'
      or p.display_name ilike '%' || pattern.escaped || '%'
    )
  order by
    p.username = pattern.plain desc nulls last,
    p.username like pattern.escaped || '%' desc nulls last,
    lower(coalesce(p.display_name, p.username)),
    p.id
  limit 30;
$$;

revoke execute on function public.search_profiles(text) from public, anon;
grant execute on function public.search_profiles(text) to authenticated;
