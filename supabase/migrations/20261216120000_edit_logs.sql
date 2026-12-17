-- Editing and deleting logs, and reporting a log's review.
--
-- Design notes:
-- * A rating came from a log when its updated_at equals the log's created_at
--   (see the activity migration). Changing or deleting that log changes the
--   rating too: it becomes the one from the most recently saved log of the
--   movie that has a rating, or none. A rating from the rate screen matches no
--   log, so it's never touched.
-- * Reviews are now shown to other people, so they can be reported. A report
--   keeps its own copy of the review, since the writer can now change or delete
--   the log. To see what's waiting:
--
--     select r.id, r.reason, r.details, r.log_id, r.log_review, r.created_at,
--            p.username, p.display_name, p.bio
--     from public.reports r
--     join public.profiles p on p.id = r.reported_user_id
--     where r.status = 'open'
--     order by r.created_at;
--
--   log_id is null when the report is of the person, not of a review. To remove
--   a review but keep the log:
--
--     update public.logs set review = null where id = '<log id>';
--
--   and once handled:
--
--     update public.reports set status = 'resolved', resolved_at = now()
--     where id = '<report id>';

-- ── Ratings put back from a log keep the log's time ──────────────────────────

-- A new rating is timed now, unless it's given the time of one of the user's
-- logs of the movie, as update_log and delete_log do. Timed now, it would show
-- in the feed as a new rating. Changing a rating in place always times it now.
create or replace function public.set_rating_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and exists (
    select 1
    from public.logs l
    where l.user_id = new.user_id
      and l.film_id = new.film_id
      and l.created_at = new.updated_at
  ) then
    return new;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

-- ── Editing a log ────────────────────────────────────────────────────────────

-- Replaces everything about one of the signed-in user's logs except its movie.
-- Left out, the rating and review are cleared. The user's rating of the movie
-- follows only when the log's rating changed, so editing a review can't bring
-- back a rating they removed.
create function public.update_log(
  log_id uuid,
  watched_on date,
  is_rewatch boolean,
  rating smallint default null,
  review text default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  log_film_id bigint;
  old_rating smallint;
  rated_at timestamptz;
begin
  select l.film_id, l.rating
  into log_film_id, old_rating
  from public.logs l
  where l.id = update_log.log_id and l.user_id = me
  for update;

  if not found then
    raise exception 'Log not found' using errcode = 'no_data_found';
  end if;

  update public.logs l
  set watched_on = update_log.watched_on,
      is_rewatch = update_log.is_rewatch,
      rating = update_log.rating,
      review = update_log.review
  where l.id = update_log.log_id and l.user_id = me;

  if update_log.rating is not distinct from old_rating then
    return;
  end if;

  select r.updated_at
  into rated_at
  from public.ratings r
  where r.user_id = me and r.film_id = log_film_id;

  if found then
    -- Set on the rate screen: leave it.
    if not exists (
      select 1
      from public.logs l
      where l.user_id = me
        and l.film_id = log_film_id
        and l.created_at = rated_at
    ) then
      return;
    end if;
  elsif update_log.rating is null then
    return;
  end if;

  -- Deleted and added again, since changing it in place would time it now.
  delete from public.ratings r
  where r.user_id = me and r.film_id = log_film_id;

  insert into public.ratings (user_id, film_id, rating, updated_at)
  select l.user_id, l.film_id, l.rating, l.created_at
  from public.logs l
  where l.user_id = me
    and l.film_id = log_film_id
    and l.rating is not null
  order by l.created_at desc
  limit 1;
end;
$$;

-- ── Deleting a log ───────────────────────────────────────────────────────────

-- Deletes one of the signed-in user's logs. If their rating of the movie came
-- from it, the rating goes back to the one from their last other rated log of
-- the movie, or to none. Does nothing when the log is already gone.
create function public.delete_log(log_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  log_film_id bigint;
  logged_at timestamptz;
begin
  delete from public.logs l
  where l.id = delete_log.log_id and l.user_id = me
  returning l.film_id, l.created_at into log_film_id, logged_at;

  if not found then
    return;
  end if;

  delete from public.ratings r
  where r.user_id = me
    and r.film_id = log_film_id
    and r.updated_at = logged_at;

  -- Not the log's rating: leave it.
  if not found then
    return;
  end if;

  insert into public.ratings (user_id, film_id, rating, updated_at)
  select l.user_id, l.film_id, l.rating, l.created_at
  from public.logs l
  where l.user_id = me
    and l.film_id = log_film_id
    and l.rating is not null
  order by l.created_at desc
  limit 1;
end;
$$;

-- New functions are executable by everyone. Only signed-in users may call them.
revoke execute on function public.update_log(uuid, date, boolean, smallint, text)
  from public, anon;
grant execute on function public.update_log(uuid, date, boolean, smallint, text)
  to authenticated;
revoke execute on function public.delete_log(uuid) from public, anon;
grant execute on function public.delete_log(uuid) to authenticated;

-- ── Reporting a review ───────────────────────────────────────────────────────

alter table public.reports
  -- The log whose review is reported, or null for a report of the person. Not
  -- a foreign key, so the report still says which log after it's deleted.
  add column log_id uuid,
  -- The review as it was when reported, from the trigger below.
  add column log_review text;

create function public.copy_reported_review()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Null when there's no such log, or it isn't the reported person's.
  new.log_review := (
    select l.review
    from public.logs l
    where l.id = new.log_id
      and l.user_id = new.reported_user_id
  );
  return new;
end;
$$;

-- Only the trigger calls it.
revoke execute on function public.copy_reported_review()
  from public, anon, authenticated;

create trigger reports_copy_review
  before insert on public.reports
  for each row execute function public.copy_reported_review();

-- People say which log, never what its review said. Starts from nothing again,
-- since a project that exposes new tables by default granted the whole table,
-- whatever the column grants said.
revoke all on public.reports from anon, authenticated;
grant insert (reporter_id, reported_user_id, reason, details, log_id)
  on public.reports to authenticated;

-- One open report per review, and one of the person, per reporter. Before, a
-- report of a second review would have counted as a repeat of the first.
drop index public.reports_open_once_idx;
create unique index reports_open_once_idx
  on public.reports (reporter_id, reported_user_id, log_id) nulls not distinct
  where status = 'open';
