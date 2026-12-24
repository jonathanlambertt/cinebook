-- Activity groups new followers: people who follow the caller, each less than a
-- day after the last, are now one event. activity_feed gains, for those events
-- and null for every other:
-- * actor_count: how many people it has.
-- * other_actors: the newest 3 besides the actor, newest first, as objects with
--   id, username and display_name.
-- Otherwise the same as in the activity_reviews_sittings migration. New columns
-- change the return type, so the function is dropped and made again, with its
-- grants. Older app versions ignore the columns, and show only the newest one.

drop function public.activity_feed(timestamptz, text, integer);

-- One page of the signed-in user's feed, newest first. Events are:
-- * log: someone they follow logged a movie (with the log's rating and the
--   start of its review).
-- * rating: someone they follow rated a movie without logging it.
-- * watchlist: someone they follow added movies to their watchlist in one
--   sitting, each less than an hour after the last. Its film, time and id are
--   the newest one's.
-- * follow: someone they follow followed someone else, or people followed them,
--   each less than a day after the last. Its actor, time and id are the newest
--   one's.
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
  target_display_name text,
  review text,
  film_count integer,
  film_poster_paths text[],
  actor_count integer,
  other_actors jsonb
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
        null::uuid as target_id,
        -- Only the start: the feed shows a few lines, and the log's page all.
        left(l.review, 300) as review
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
        null::uuid as target_id,
        null::text as review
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
        null::uuid as target_id,
        null::text as review
      from public.watchlist w
      cross join params
      where w.user_id in (select user_id from followees)
        -- Only the newest of each sitting, which stands for all of it.
        and not exists (
          select 1
          from public.watchlist newer
          where newer.user_id = w.user_id
            and newer.created_at < w.created_at + interval '1 hour'
            and (newer.created_at, newer.film_id) > (w.created_at, w.film_id)
        )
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
        f.followee_id as target_id,
        null::text as review
      from public.follows f
      cross join params
      where (
          -- Someone they follow followed someone else...
          (
            f.follower_id in (select user_id from followees)
            and f.followee_id <> params.me
          )
          -- ...or anyone followed them: only the newest of each group, which
          -- stands for all of it.
          or (
            f.followee_id = params.me
            and not exists (
              select 1
              from public.follows newer
              where newer.followee_id = f.followee_id
                and newer.created_at < f.created_at + interval '1 day'
                and (newer.created_at, newer.follower_id)
                  > (f.created_at, f.follower_id)
            )
          )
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
        null::uuid as target_id,
        null::text as review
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
    target.display_name,
    e.review,
    sitting.film_count,
    sitting.film_poster_paths,
    followers.actor_count,
    followers.other_actors
  from events e
  join public.profiles actor on actor.id = e.actor_id
  left join public.films film on film.id = e.film_id
  left join public.profiles target on target.id = e.target_id
  -- The rest of a watchlist event's sitting: back from its newest movie to the
  -- latest one with none in the hour before it.
  left join lateral (
    select
      count(*)::integer as film_count,
      (
        array_agg(f.poster_path order by w.created_at desc, w.film_id desc)
      )[1:3] as film_poster_paths
    from public.watchlist w
    join public.films f on f.id = w.film_id
    where w.user_id = e.actor_id
      and w.created_at <= e.occurred_at
      and w.created_at >= (
        select oldest.created_at
        from public.watchlist oldest
        where oldest.user_id = e.actor_id
          and oldest.created_at <= e.occurred_at
          and not exists (
            select 1
            from public.watchlist older
            where older.user_id = oldest.user_id
              and older.created_at < oldest.created_at
              and older.created_at > oldest.created_at - interval '1 hour'
          )
        order by oldest.created_at desc
        limit 1
      )
  ) sitting on e.kind = 'watchlist'
  -- The rest of a group of the caller's new followers: back from the newest to
  -- the latest one with none in the day before them.
  left join lateral (
    select
      count(*)::integer as actor_count,
      coalesce(
        jsonb_agg(
          jsonb_build_object(
            'id', follower.id,
            'username', follower.username,
            'display_name', follower.display_name
          )
          order by follower.place
        ) filter (where follower.place between 2 and 4),
        '[]'::jsonb
      ) as other_actors
    from (
      select
        p.id,
        p.username,
        p.display_name,
        row_number() over (
          order by f.created_at desc, f.follower_id desc
        ) as place
      from public.follows f
      join public.profiles p on p.id = f.follower_id
      where f.followee_id = e.target_id
        and f.created_at <= e.occurred_at
        and f.created_at >= (
          select oldest.created_at
          from public.follows oldest
          where oldest.followee_id = e.target_id
            and oldest.created_at <= e.occurred_at
            and not exists (
              select 1
              from public.follows older
              where older.followee_id = oldest.followee_id
                and older.created_at < oldest.created_at
                and older.created_at > oldest.created_at - interval '1 day'
            )
          order by oldest.created_at desc
          limit 1
        )
    ) follower
  ) followers on e.kind = 'follow' and e.target_id = (select params.me from params)
  order by e.occurred_at desc, e.id desc
  limit (select params.page_size from params);
$$;

revoke execute on function public.activity_feed(timestamptz, text, integer)
  from public, anon;
grant execute on function public.activity_feed(timestamptz, text, integer)
  to authenticated;
