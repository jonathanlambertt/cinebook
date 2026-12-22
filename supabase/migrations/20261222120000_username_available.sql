-- Whether a username is free, checked as someone types one in onboarding or
-- Edit profile.
--
-- Security definer, since blocks hide profiles: asked through the select
-- policy, a username whose owner has blocked you would look free, and then
-- fail to save. It says only whether the name is taken, which trying to save
-- it already does, and never by whom. Your own username counts as free.
create function public.username_available(handle text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1
    from public.profiles p
    where p.username = lower(btrim(username_available.handle))
      and p.id <> (select auth.uid())
  );
$$;

revoke execute on function public.username_available(text) from public, anon;
grant execute on function public.username_available(text) to authenticated;
