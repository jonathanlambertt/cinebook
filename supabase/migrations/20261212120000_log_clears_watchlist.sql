-- Logging a movie takes it off the user's watchlist, since they've seen it.
--
-- log_movie deletes the user's watchlist row for the movie, if there is one,
-- in the same transaction as the log and the rating. It runs as the caller,
-- whom the "watchlist: delete own" policy and the delete grant already allow.
-- The signature is unchanged, so `create or replace` keeps its grants.
--
-- The Activity feed reads watchlist adds from the watchlist table, so the
-- movie's "added to watchlist" event leaves the feed, and the log takes its
-- place.

create or replace function public.log_movie(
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

  delete from public.watchlist w
  where w.user_id = (select auth.uid())
    and w.film_id = log_movie.film_id;
$$;
