-- Onboarding after sign-up, and who invited whom.
--
-- * profiles.onboarded_at: when someone finished (or skipped) the steps after
--   sign-up. Null means the app shows them. Existing accounts count as done.
-- * invites: one row per account made from someone's profile link
--   (cinebook.app/@username), recorded by the app during onboarding. The
--   inviter sees it in Activity ("joined from your link").

-- ── Onboarding ───────────────────────────────────────────────────────────────

alter table public.profiles add column onboarded_at timestamptz;

update public.profiles set onboarded_at = created_at;

-- People can't update the column themselves (profiles grants update only on
-- username, display_name and bio), so the app marks it through this, once.
create function public.finish_onboarding()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles
  set onboarded_at = now()
  where id = (select auth.uid())
    and onboarded_at is null;
$$;

revoke execute on function public.finish_onboarding() from public, anon;
grant execute on function public.finish_onboarding() to authenticated;

-- ── Invites ──────────────────────────────────────────────────────────────────

create table public.invites (
  -- An account is invited at most once.
  invitee_id uuid primary key references public.profiles (id) on delete cascade,
  inviter_id uuid not null references public.profiles (id) on delete cascade,
  -- How: only profile links so far.
  source text not null default 'link' check (source in ('link')),
  created_at timestamptz not null default now(),
  check (invitee_id <> inviter_id)
);

-- For the inviter's Activity feed.
create index invites_inviter_created_at_idx
  on public.invites (inviter_id, created_at desc);

alter table public.invites enable row level security;

-- Each side of an invite can see it. Rows are only written by record_invite.
create policy "invites: read own" on public.invites
  for select to authenticated
  using ((select auth.uid()) in (inviter_id, invitee_id));

grant select on public.invites to authenticated;

-- Records that the signed-in user was invited by whoever has this username.
-- Only while they're still onboarding a new account (made within a day), and
-- only once; anything else is quietly ignored, so the app needn't check.
create function public.record_invite(inviter_username text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  inviter uuid;
begin
  select p.id into inviter
  from public.profiles p
  where p.username = lower(btrim(record_invite.inviter_username));

  if me is null or inviter is null or inviter = me then
    return;
  end if;

  if not exists (
    select 1
    from public.profiles p
    where p.id = me
      and p.onboarded_at is null
      and p.created_at > now() - interval '1 day'
  ) then
    return;
  end if;

  insert into public.invites (invitee_id, inviter_id)
  values (me, inviter)
  on conflict (invitee_id) do nothing;
end;
$$;

revoke execute on function public.record_invite(text) from public, anon;
grant execute on function public.record_invite(text) to authenticated;

-- ── The feed gains "joined" ──────────────────────────────────────────────────
-- The same function as in the activity migration, plus invites. Its grants
-- carry over.

-- One page of the signed-in user's feed, newest first. Events are:
-- * log: someone they follow logged a movie (with the log's rating).
-- * rating: someone they follow rated a movie without logging it.
-- * watchlist: someone they follow added a movie to their watchlist.
-- * follow: someone they follow followed someone else, or anyone followed them.
-- * joined: someone made an account from their profile link (invites).
-- Their own activity is left out.
--
-- To get the next page, pass the last event's occurred_at and id as before_at
-- and before_id. The id breaks ties between events at the same moment, so
-- paging never skips or repeats one. Each kind's newest page_size events are
-- found first, then merged.
create or replace function public.activity_feed(
  before_at timestamptz default null,
  before_id text default null,
  page_size integer default 30
)
returns table (
  id text,
  kind text,
  occurred_at timestamptz,
  actor_id uuid,
  actor_username text,
  actor_display_name text,
  film_id bigint,
  film_title text,
  film_poster_path text,
  film_release_date date,
  rating smallint,
  target_id uuid,
  target_username text,
  target_display_name text
)
language sql
stable
security invoker
set search_path = ''
as $$
  with params as (
    select
      (select auth.uid()) as me,
      activity_feed.before_at as before_at,
      activity_feed.before_id as before_id,
      least(greatest(activity_feed.page_size, 1), 100) as page_size
  ),
  followees as (
    select f.followee_id as user_id
    from public.follows f
    cross join params
    where f.follower_id = params.me
  ),
  events as (
    (
      select
        'log:' || l.id::text as id,
        'log' as kind,
        l.created_at as occurred_at,
        l.user_id as actor_id,
        l.film_id as film_id,
        l.rating as rating,
        null::uuid as target_id
      from public.logs l
      cross join params
      where l.user_id in (select user_id from followees)
        and (
          params.before_at is null
          or (l.created_at, 'log:' || l.id::text)
            < (params.before_at, params.before_id)
        )
      order by occurred_at desc, id desc
      limit (select params.page_size from params)
    )
    union all
    (
      select
        'rating:' || r.user_id::text || ':' || r.film_id::text as id,
        'rating' as kind,
        r.updated_at as occurred_at,
        r.user_id as actor_id,
        r.film_id as film_id,
        r.rating as rating,
        null::uuid as target_id
      from public.ratings r
      cross join params
      where r.user_id in (select user_id from followees)
        -- Saved by logging the movie: the log already shows it.
        and not exists (
          select 1
          from public.logs l
          where l.user_id = r.user_id
            and l.film_id = r.film_id
            and l.created_at = r.updated_at
        )
        and (
          params.before_at is null
          or (r.updated_at, 'rating:' || r.user_id::text || ':' || r.film_id::text)
            < (params.before_at, params.before_id)
        )
      order by occurred_at desc, id desc
      limit (select params.page_size from params)
    )
    union all
    (
      select
        'watchlist:' || w.user_id::text || ':' || w.film_id::text as id,
        'watchlist' as kind,
        w.created_at as occurred_at,
        w.user_id as actor_id,
        w.film_id as film_id,
        null::smallint as rating,
        null::uuid as target_id
      from public.watchlist w
      cross join params
      where w.user_id in (select user_id from followees)
        and (
          params.before_at is null
          or (w.created_at, 'watchlist:' || w.user_id::text || ':' || w.film_id::text)
            < (params.before_at, params.before_id)
        )
      order by occurred_at desc, id desc
      limit (select params.page_size from params)
    )
    union all
    (
      select
        'follow:' || f.follower_id::text || ':' || f.followee_id::text as id,
        'follow' as kind,
        f.created_at as occurred_at,
        f.follower_id as actor_id,
        null::bigint as film_id,
        null::smallint as rating,
        f.followee_id as target_id
      from public.follows f
      cross join params
      where (
          -- Someone they follow followed someone else...
          (
            f.follower_id in (select user_id from followees)
            and f.followee_id <> params.me
          )
          -- ...or anyone followed them.
          or f.followee_id = params.me
        )
        and (
          params.before_at is null
          or (f.created_at, 'follow:' || f.follower_id::text || ':' || f.followee_id::text)
            < (params.before_at, params.before_id)
        )
      order by occurred_at desc, id desc
      limit (select params.page_size from params)
    )
    union all
    (
      select
        'joined:' || i.invitee_id::text as id,
        'joined' as kind,
        i.created_at as occurred_at,
        i.invitee_id as actor_id,
        null::bigint as film_id,
        null::smallint as rating,
        null::uuid as target_id
      from public.invites i
      cross join params
      where i.inviter_id = params.me
        and (
          params.before_at is null
          or (i.created_at, 'joined:' || i.invitee_id::text)
            < (params.before_at, params.before_id)
        )
      order by occurred_at desc, id desc
      limit (select params.page_size from params)
    )
  )
  select
    e.id,
    e.kind,
    e.occurred_at,
    e.actor_id,
    actor.username,
    actor.display_name,
    e.film_id,
    film.title,
    film.poster_path,
    film.release_date,
    e.rating,
    e.target_id,
    target.username,
    target.display_name
  from events e
  join public.profiles actor on actor.id = e.actor_id
  left join public.films film on film.id = e.film_id
  left join public.profiles target on target.id = e.target_id
  order by e.occurred_at desc, e.id desc
  limit (select params.page_size from params);
$$;
