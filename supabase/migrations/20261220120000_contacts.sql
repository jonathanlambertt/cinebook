-- Finding friends from the phone's contacts (app/contacts.tsx).
--
-- The app sends the SHA-256 of each contact's email address (trimmed and
-- lowercased), never the addresses, names or phone numbers, and gets back the
-- profiles they belong to. Nothing sent is stored.

create extension if not exists pgcrypto with schema extensions;

-- Whether people who have your email in their contacts can find you. On
-- unless you turn it off in Settings ("Let contacts find me").
alter table public.profiles
  add column findable_by_email boolean not null default true;

grant update (findable_by_email) on public.profiles to authenticated;

-- The profiles whose account email hashes to one of email_hashes (lowercase
-- hex SHA-256 of the lowercased address), with the hash each matched, so the
-- app can tell which contacts are already here. Reads auth.users, hence
-- security definer, which also skips row level security: so it leaves out, by
-- hand, the caller, hidden profiles, anyone who turned findable_by_email off,
-- and anyone either side has blocked. At most 1000 hashes a call, so the app
-- sends them in batches.
create function public.match_contacts(email_hashes text[])
returns table (id uuid, username text, display_name text, email_hash text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if coalesce(cardinality(email_hashes), 0) > 1000 then
    raise exception 'At most 1000 email hashes at a time'
      using errcode = '22023';
  end if;

  return query
    select distinct on (p.id) p.id, p.username, p.display_name, h.hash
    from unnest(email_hashes) as h(hash)
    join auth.users u
      on encode(extensions.digest(lower(btrim(u.email)), 'sha256'), 'hex')
        = lower(h.hash)
    join public.profiles p on p.id = u.id
    where p.id <> auth.uid()
      and not p.hidden
      and p.findable_by_email
      and not (p.id = any ((select public.hidden_user_ids())::uuid[]))
    order by p.id, h.hash;
end;
$$;

revoke execute on function public.match_contacts(text[]) from public, anon;
grant execute on function public.match_contacts(text[]) to authenticated;
