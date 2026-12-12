-- Blocking and reporting people, which the App Store requires of apps where
-- people see what others write (names, usernames and bios so far).
--
-- * blocks: one row per person blocking another. A block hides the two from
--   each other both ways: profiles, diaries, ratings, watchlists, follows (and
--   so follow counts, lists of people and the Activity feed, which read them
--   as the caller) and people search. It also undoes follows both ways and
--   stops new ones. The blocked person isn't told.
-- * reports: one row per report of someone, read in the dashboard. To see
--   what's waiting:
--
--     select r.*, p.username, p.display_name, p.bio
--     from public.reports r
--     join public.profiles p on p.id = r.reported_user_id
--     where r.status = 'open'
--     order by r.created_at;
--
--   and once handled:
--
--     update public.reports set status = 'resolved', resolved_at = now()
--     where id = '<report id>';

-- ── blocks ───────────────────────────────────────────────────────────────────

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- Who has blocked someone. The primary key covers whom they've blocked.
create index blocks_blocked_id_idx on public.blocks (blocked_id);

-- No policies or grants: the app reads and writes blocks only through the
-- functions below, so nobody can see who has blocked them.
alter table public.blocks enable row level security;

-- Everyone the signed-in user has blocked or been blocked by. The policies
-- below call it as (select public.hidden_user_ids())::uuid[], so it runs once
-- per query, not once per row. (Without the cast, = any (select ...) compares
-- against the subquery's rows, each a whole array, and fails.)
create function public.hidden_user_ids()
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(other_id), '{}')
  from (
    select b.blocked_id as other_id
    from public.blocks b
    where b.blocker_id = (select auth.uid())
    union
    select b.blocker_id
    from public.blocks b
    where b.blocked_id = (select auth.uid())
  ) hidden;
$$;

revoke execute on function public.hidden_user_ids() from public, anon;
grant execute on function public.hidden_user_ids() to authenticated;

-- Blocks someone and undoes any follows between the two, either way. (People
-- can delete only follows where they're the follower, hence security definer.)
-- Blocking someone already blocked is fine.
create function public.block_user(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  insert into public.blocks (blocker_id, blocked_id)
  values (me, block_user.target)
  on conflict do nothing;

  delete from public.follows
  where (follower_id = me and followee_id = block_user.target)
     or (follower_id = block_user.target and followee_id = me);
end;
$$;

revoke execute on function public.block_user(uuid) from public, anon;
grant execute on function public.block_user(uuid) to authenticated;

-- Unblocks someone. Follows undone by the block stay undone.
create function public.unblock_user(target uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.blocks
  where blocker_id = (select auth.uid())
    and blocked_id = unblock_user.target;
$$;

revoke execute on function public.unblock_user(uuid) from public, anon;
grant execute on function public.unblock_user(uuid) to authenticated;

-- The people the signed-in user has blocked, most recently blocked first, for
-- Settings. Security definer, since their profiles are hidden from the caller.
create function public.blocked_profiles()
returns table (id uuid, username text, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.username, p.display_name
  from public.blocks b
  join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = (select auth.uid())
  order by b.created_at desc, p.id;
$$;

revoke execute on function public.blocked_profiles() from public, anon;
grant execute on function public.blocked_profiles() to authenticated;

-- ── Hiding blocked people ────────────────────────────────────────────────────
-- The read policies leave out rows belonging to anyone in hidden_user_ids().
-- activity_feed, search_profiles and logged_movie_count run as the caller, so
-- they follow along; profile_preview (signed out, so blocking can't apply)
-- doesn't.

drop policy "profiles: authenticated read" on public.profiles;
create policy "profiles: authenticated read" on public.profiles
  for select to authenticated
  using (not (id = any ((select public.hidden_user_ids())::uuid[])));

drop policy "logs: authenticated read" on public.logs;
create policy "logs: authenticated read" on public.logs
  for select to authenticated
  using (not (user_id = any ((select public.hidden_user_ids())::uuid[])));

drop policy "ratings: authenticated read" on public.ratings;
create policy "ratings: authenticated read" on public.ratings
  for select to authenticated
  using (not (user_id = any ((select public.hidden_user_ids())::uuid[])));

drop policy "watchlist: authenticated read" on public.watchlist;
create policy "watchlist: authenticated read" on public.watchlist
  for select to authenticated
  using (not (user_id = any ((select public.hidden_user_ids())::uuid[])));

drop policy "follows: authenticated read" on public.follows;
create policy "follows: authenticated read" on public.follows
  for select to authenticated
  using (
    not (follower_id = any ((select public.hidden_user_ids())::uuid[]))
    and not (followee_id = any ((select public.hidden_user_ids())::uuid[]))
  );

-- Nobody can follow someone they've blocked or been blocked by. (So no
-- follow notification goes out either.)
drop policy "follows: insert own" on public.follows;
create policy "follows: insert own" on public.follows
  for insert to authenticated
  with check (
    (select auth.uid()) = follower_id
    and not (followee_id = any ((select public.hidden_user_ids())::uuid[]))
  );

-- ── reports ──────────────────────────────────────────────────────────────────

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reported_user_id uuid not null references public.profiles (id) on delete cascade,
  -- Keep in step with REPORT_REASONS in lib/reports.ts.
  reason text not null check (
    reason in ('spam', 'harassment', 'hate', 'sexual', 'impersonation', 'other')
  ),
  details text check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  check (reporter_id <> reported_user_id)
);

-- One open report per person reported, per reporter: reporting someone again
-- before it's handled is a unique_violation, which the app treats as sent.
create unique index reports_open_once_idx
  on public.reports (reporter_id, reported_user_id)
  where status = 'open';

create index reports_open_created_at_idx
  on public.reports (created_at)
  where status = 'open';

alter table public.reports enable row level security;

-- People can send reports, as themselves, and never read them back.
create policy "reports: insert own" on public.reports
  for insert to authenticated
  with check ((select auth.uid()) = reporter_id);

-- Only these columns, so a report always starts open.
grant insert (reporter_id, reported_user_id, reason, details)
  on public.reports to authenticated;
