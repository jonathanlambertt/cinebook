-- Profiles you can edit, ready for following.
--
-- Usernames are 3 to 20 lowercase letters, numbers or underscores. Being
-- lowercase only, the unique constraint also stops two people taking the same
-- name with different capitals. Usernames stay optional: null passes the check.
alter table public.profiles
  add constraint profiles_username_format
    check (username ~ '^[a-z0-9_]{3,20}$'),
  add constraint profiles_display_name_length
    check (char_length(display_name) <= 50);

-- You can change your name, username and bio, and nothing else (not your id).
revoke update on public.profiles from authenticated;
grant update (username, display_name, bio) on public.profiles to authenticated;

-- How many different movies someone has logged. It takes a profile id so it'll
-- work for other people's profiles once following lets you read their logs; for
-- now row level security limits it to your own.
create function public.logged_movie_count(profile_id uuid)
returns bigint
language sql
stable
security invoker
set search_path = ''
as $$
  select count(distinct film_id)
  from public.logs
  where user_id = logged_movie_count.profile_id;
$$;

revoke execute on function public.logged_movie_count(uuid) from public, anon;
grant execute on function public.logged_movie_count(uuid) to authenticated;
