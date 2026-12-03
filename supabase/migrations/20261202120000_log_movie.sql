-- Logging a movie: one call that saves the log and the rating together.
--
-- Design notes:
-- * A log is a new row in logs (a rewatch adds another), and its rating also
--   becomes the user's current rating in ratings. Doing both in one function
--   makes them one transaction, so a failure can't leave a log without its
--   rating, and retrying can't add the same log twice.
-- * security invoker: it runs as the caller, so the logs and ratings policies
--   and grants still decide what it can write. It doesn't touch films: the app
--   caches the movie through the tmdb edge function first.
-- * Arguments share names with columns, and in SQL functions a column name wins,
--   so the body always qualifies arguments with the function's name.

create function public.log_movie(
  film_id bigint,
  watched_on date,
  rating smallint,
  is_rewatch boolean,
  review text default null
)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.logs (user_id, film_id, watched_on, rating, is_rewatch, review)
  values (
    (select auth.uid()),
    log_movie.film_id,
    log_movie.watched_on,
    log_movie.rating,
    log_movie.is_rewatch,
    log_movie.review
  );

  insert into public.ratings (user_id, film_id, rating, updated_at)
  values ((select auth.uid()), log_movie.film_id, log_movie.rating, now())
  on conflict (user_id, film_id) do update
    set rating = excluded.rating,
        updated_at = excluded.updated_at;
$$;

-- New functions are executable by everyone. Only signed-in users may call it.
revoke execute on function public.log_movie(bigint, date, smallint, boolean, text)
  from public, anon;
grant execute on function public.log_movie(bigint, date, smallint, boolean, text)
  to authenticated;
