-- Puts back the Activity feed from the onboarding_invites migration: with
-- watchlist adds, and without the review column. It undoes
-- 20261221130000_activity_reviews.sql and 20261221140000_activity_no_watchlist.sql,
-- whose Activity redesign was set aside. Dropping the column changes the
-- return type, so the function is dropped and made again, with its grants.

drop function public.activity_feed(timestamptz, text, integer);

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
create function public.activity_feed(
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

revoke execute on function public.activity_feed(timestamptz, text, integer)
  from public, anon;
grant execute on function public.activity_feed(timestamptz, text, integer)
  to authenticated;
