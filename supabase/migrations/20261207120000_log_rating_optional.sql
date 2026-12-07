-- Logging a movie no longer needs a rating.
--
-- * log_movie's rating is now optional. With one, it's saved on the log and
--   becomes the user's current rating, as before. Without one, the log has none
--   and the user's current rating of the movie, if any, is left alone.
-- * Postgres wants every argument after one with a default to have a default
--   too, so the optional arguments move to the end. That changes the function's
--   signature, so it's dropped and made again, with its grants.

drop function public.log_movie(bigint, date, smallint, boolean, text);

create function public.log_movie(
  film_id bigint,
  watched_on date,
  is_rewatch boolean,
  rating smallint default null,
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
  select (select auth.uid()), log_movie.film_id, log_movie.rating, now()
  where log_movie.rating is not null
  on conflict (user_id, film_id) do update
    set rating = excluded.rating,
        updated_at = excluded.updated_at;
$$;

-- New functions are executable by everyone. Only signed-in users may call it.
revoke execute on function public.log_movie(bigint, date, boolean, smallint, text)
  from public, anon;
grant execute on function public.log_movie(bigint, date, boolean, smallint, text)
  to authenticated;
