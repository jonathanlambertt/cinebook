-- Profile links (https://cinebook.app/@username) need to say whose profile
-- they are before anyone signs in: on the website's fallback page and on the
-- app's signed-out screen. This is the one thing signed-out users (anon) may
-- read: a username's display name, and nothing else (no id, bio or activity).
-- The profiles table itself stays closed to anon.

create function public.profile_preview(handle text)
returns table (username text, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.username, p.display_name
  from public.profiles p
  where p.username = lower(btrim(profile_preview.handle));
$$;

revoke execute on function public.profile_preview(text) from public;
grant execute on function public.profile_preview(text) to anon, authenticated;
