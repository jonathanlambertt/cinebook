-- Ratings and reviews on the movie screen: what other people thought of a
-- movie, one entry per person.
--
-- Each person's entry is their latest log of the movie with a review, else
-- their latest log, else (if they only rated it) their rating. People you
-- follow come first, then entries with a review, then the newest. The caller
-- and hidden profiles are left out.
--
-- It runs as the caller (security invoker), so the select policies on logs,
-- ratings, profiles and follows apply: blocks either way are left out, and
-- signed-out people (anon) can't call it at all.
--
-- To get the next page, pass the last entry's followed, has_review,
-- occurred_at and user_id. total_count is how many entries there are in all,
-- the same on every page.

create index if not exists logs_film_idx on public.logs (film_id);
create index if not exists ratings_film_idx on public.ratings (film_id);

create function public.movie_reviews(
  movie_id bigint,
  after_followed boolean default null,
  after_has_review boolean default null,
  after_at timestamptz default null,
  after_user_id uuid default null,
  page_size integer default 30
)
returns table (
  user_id uuid,
  username text,
  display_name text,
  log_id uuid,
  rating smallint,
  review text,
  watched_on date,
  is_rewatch boolean,
  occurred_at timestamptz,
  followed boolean,
  has_review boolean,
  total_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$
  with params as (
    select
      (select auth.uid()) as me,
      least(greatest(movie_reviews.page_size, 1), 100) as page_size
  ),
  -- Each person's log to show: the latest with a review, else the latest.
  chosen_logs as (
    select distinct on (l.user_id)
      l.user_id,
      l.id,
      l.rating,
      l.review,
      l.watched_on,
      l.is_rewatch,
      l.created_at
    from public.logs l
    cross join params
    where l.film_id = movie_reviews.movie_id
      and l.user_id <> params.me
    order by
      l.user_id,
      (l.review is not null) desc,
      l.watched_on desc,
      l.created_at desc
  ),
  entries as (
    select
      cl.user_id,
      cl.id as log_id,
      cl.rating,
      cl.review,
      cl.watched_on,
      cl.is_rewatch,
      cl.created_at as occurred_at
    from chosen_logs cl
    union all
    -- People who rated it without ever logging it.
    select
      r.user_id,
      null::uuid,
      r.rating,
      null::text,
      null::date,
      false,
      r.updated_at
    from public.ratings r
    cross join params
    where r.film_id = movie_reviews.movie_id
      and r.user_id <> params.me
      and not exists (
        select 1 from chosen_logs cl where cl.user_id = r.user_id
      )
  ),
  ranked as (
    select
      e.*,
      p.username,
      p.display_name,
      exists (
        select 1
        from public.follows f
        where f.follower_id = params.me
          and f.followee_id = e.user_id
      ) as followed,
      e.review is not null as has_review,
      count(*) over () as total_count
    from entries e
    cross join params
    join public.profiles p on p.id = e.user_id
    where not p.hidden
  )
  select
    ranked.user_id,
    ranked.username,
    ranked.display_name,
    ranked.log_id,
    ranked.rating,
    ranked.review,
    ranked.watched_on,
    ranked.is_rewatch,
    ranked.occurred_at,
    ranked.followed,
    ranked.has_review,
    ranked.total_count
  from ranked
  where movie_reviews.after_at is null
    or (ranked.followed, ranked.has_review, ranked.occurred_at, ranked.user_id)
      < (
        movie_reviews.after_followed,
        movie_reviews.after_has_review,
        movie_reviews.after_at,
        movie_reviews.after_user_id
      )
  order by
    ranked.followed desc,
    ranked.has_review desc,
    ranked.occurred_at desc,
    ranked.user_id desc
  limit (select params.page_size from params);
$$;

revoke execute on function public.movie_reviews(
  bigint, boolean, boolean, timestamptz, uuid, integer
) from public, anon;
grant execute on function public.movie_reviews(
  bigint, boolean, boolean, timestamptz, uuid, integer
) to authenticated;
