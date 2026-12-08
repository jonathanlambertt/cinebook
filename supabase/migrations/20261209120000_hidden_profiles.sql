-- Accounts others shouldn't find, such as the one App Review signs in with.
-- A hidden profile is left out of people search and profile links, and
-- otherwise works as usual (it can still search for and follow people).
-- Nobody can change the flag from the app (authenticated may update only
-- username, display_name and bio); set it in the dashboard's SQL editor:
--
--   update public.profiles set hidden = true where id = '<user id>';

alter table public.profiles
  add column hidden boolean not null default false;

create or replace function public.search_profiles(search text)
returns table (id uuid, username text, display_name text)
language sql
stable
security invoker
set search_path = ''
as $$
  with term as (
    select lower(ltrim(btrim(search_profiles.search), '@')) as plain
  ),
  pattern as (
    -- like's escape character is a backslash, so escape it first.
    select
      plain,
      replace(replace(replace(plain, '\', '\\'), '%', '\%'), '_', '\_')
        as escaped
    from term
  )
  select p.id, p.username, p.display_name
  from public.profiles p
  cross join pattern
  where pattern.plain <> ''
    and p.id <> (select auth.uid())
    and not p.hidden
    and (
      p.username like pattern.escaped || '%'
      or p.display_name ilike '%' || pattern.escaped || '%'
    )
  order by
    p.username = pattern.plain desc nulls last,
    p.username like pattern.escaped || '%' desc nulls last,
    lower(coalesce(p.display_name, p.username)),
    p.id
  limit 30;
$$;

create or replace function public.profile_preview(handle text)
returns table (username text, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.username, p.display_name
  from public.profiles p
  where p.username = lower(btrim(profile_preview.handle))
    and not p.hidden;
$$;
