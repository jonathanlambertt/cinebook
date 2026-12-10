-- Push notifications.
--
-- * push_tokens: each phone's Expo push token, and whose account it's signed
--   in to. Written only through register_push_token and unregister_push_token;
--   only the `push` edge function reads it (with the secret key).
-- * notify_follow: when someone follows you, a trigger asks the `push` edge
--   function, through pg_net, to send "<name> started following you".
--
-- The trigger needs two Vault secrets in each project, set once in the SQL
-- editor, since they differ between test and production (see the README):
--   select vault.create_secret('https://<ref>.supabase.co', 'project_url');
--   select vault.create_secret('<random>', 'push_webhook_secret');
-- The second must equal the function's PUSH_WEBHOOK_SECRET secret. Until both
-- are set, follows work as usual and nothing is sent.

create extension if not exists pg_net with schema extensions;

-- ── push_tokens ──────────────────────────────────────────────────────────────

create table public.push_tokens (
  -- An Expo push token, such as ExponentPushToken[…]: one per app install.
  token text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('ios', 'android')),
  updated_at timestamptz not null default now()
);

-- Someone's phones, to send them a notification.
create index push_tokens_user_id_idx on public.push_tokens (user_id);

-- No policies or grants: people reach it only through the functions below.
alter table public.push_tokens enable row level security;

-- Saves this phone's token for the signed-in user. A phone that signs in to
-- another account moves its token there, which a plain upsert under row level
-- security couldn't do, since the row belongs to the other account.
create function public.register_push_token(token text, platform text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.push_tokens (token, user_id, platform)
  select register_push_token.token, (select auth.uid()), register_push_token.platform
  where (select auth.uid()) is not null
  on conflict (token) do update
    set user_id = excluded.user_id,
        platform = excluded.platform,
        updated_at = now();
$$;

revoke execute on function public.register_push_token(text, text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;

-- Forgets this phone's token, before signing out. Only the signed-in user's.
create function public.unregister_push_token(token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_tokens t
  where t.token = unregister_push_token.token
    and t.user_id = (select auth.uid());
$$;

revoke execute on function public.unregister_push_token(text) from public, anon;
grant execute on function public.unregister_push_token(text) to authenticated;

-- ── Sending ──────────────────────────────────────────────────────────────────

-- Asks the `push` edge function to send a notification. pg_net sends it after
-- the transaction commits, without waiting for an answer, so a slow or failed
-- send never holds up or undoes what caused it. Its answers are kept for a
-- while in net._http_response.
create function public.send_push(payload jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  project_url text;
  webhook_secret text;
begin
  select decrypted_secret into project_url
  from vault.decrypted_secrets
  where name = 'project_url';

  select decrypted_secret into webhook_secret
  from vault.decrypted_secrets
  where name = 'push_webhook_secret';

  -- Not set up in this project yet.
  if project_url is null or webhook_secret is null then
    return;
  end if;

  perform net.http_post(
    url := rtrim(project_url, '/') || '/functions/v1/push',
    body := payload,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || webhook_secret
    )
  );
end;
$$;

-- Only triggers call it.
revoke execute on function public.send_push(jsonb) from public, anon, authenticated;

-- "<name> started following you."
create function public.notify_follow()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.send_push(jsonb_build_object(
    'kind', 'follow',
    'follower_id', new.follower_id,
    'followee_id', new.followee_id
  ));
  return null;
end;
$$;

revoke execute on function public.notify_follow() from public, anon, authenticated;

create trigger follows_notify
  after insert on public.follows
  for each row execute function public.notify_follow();
