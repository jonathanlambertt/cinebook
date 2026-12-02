-- Cinebook's initial schema, ported from movie-log's three migrations.
--
-- Design notes:
-- * logs is an append-only diary: a rewatch inserts a new row, so the rating
--   given at each watch is kept. Users can edit or delete their own rows to fix
--   mistakes, but a rewatch never overwrites an earlier one.
-- * ratings holds each user's current rating of a film, one row per (user,
--   film). Rating a film and saving a log both upsert it, so it's the single
--   answer to "what did I rate this?".
-- * films is a shared cache of TMDB data. Only the tmdb edge function writes it,
--   with the secret key, so clients get no write grants or policies on it.
-- * Every table gets explicit grants at the end. New Supabase projects don't
--   expose new tables to the Data API on their own.

-- ── profiles: one per auth user, created at sign-up ────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  display_name text,
  avatar_url text,
  bio text check (char_length(bio) <= 240),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: read own" on public.profiles
  for select using ((select auth.uid()) = id);

create policy "profiles: update own" on public.profiles
  for update using ((select auth.uid()) = id);

-- Copies the display name given at sign-up (supabase.auth.signUp's
-- options.data) into the new profile.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only the trigger should run it. Postgres checks EXECUTE when the trigger is
-- created, not when it fires.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ── films: shared TMDB cache, keyed by TMDB movie id ───────────────────────

create table public.films (
  id bigint primary key,
  title text not null,
  release_date date,
  poster_path text,
  backdrop_path text,
  runtime int,
  overview text,
  genres jsonb,
  tmdb_vote_average numeric(3, 1),
  tmdb_vote_count int,
  cached_at timestamptz not null default now()
);

alter table public.films enable row level security;

create policy "films: authenticated read" on public.films
  for select to authenticated using (true);

-- ── logs: the diary, one row per watch ─────────────────────────────────────

create table public.logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  film_id bigint not null references public.films (id),
  watched_on date not null default current_date,
  rating smallint check (rating between 1 and 10),
  is_rewatch boolean not null default false,
  review text,
  created_at timestamptz not null default now()
);

create index logs_user_watched_on_idx on public.logs (user_id, watched_on desc);
create index logs_user_film_idx on public.logs (user_id, film_id);

alter table public.logs enable row level security;

create policy "logs: read own" on public.logs
  for select using ((select auth.uid()) = user_id);

create policy "logs: insert own" on public.logs
  for insert with check ((select auth.uid()) = user_id);

create policy "logs: update own" on public.logs
  for update using ((select auth.uid()) = user_id);

create policy "logs: delete own" on public.logs
  for delete using ((select auth.uid()) = user_id);

-- ── watchlist: one row per saved film ──────────────────────────────────────

create table public.watchlist (
  user_id uuid not null references public.profiles (id) on delete cascade,
  film_id bigint not null references public.films (id),
  created_at timestamptz not null default now(),
  primary key (user_id, film_id)
);

alter table public.watchlist enable row level security;

create policy "watchlist: read own" on public.watchlist
  for select using ((select auth.uid()) = user_id);

create policy "watchlist: insert own" on public.watchlist
  for insert with check ((select auth.uid()) = user_id);

create policy "watchlist: delete own" on public.watchlist
  for delete using ((select auth.uid()) = user_id);

-- ── ratings: each user's current rating of a film ──────────────────────────

create table public.ratings (
  user_id uuid not null references public.profiles (id) on delete cascade,
  film_id bigint not null references public.films (id),
  rating smallint not null check (rating between 1 and 10),
  updated_at timestamptz not null default now(),
  primary key (user_id, film_id)
);

alter table public.ratings enable row level security;

create policy "ratings: read own" on public.ratings
  for select using ((select auth.uid()) = user_id);

create policy "ratings: insert own" on public.ratings
  for insert with check ((select auth.uid()) = user_id);

create policy "ratings: update own" on public.ratings
  for update using ((select auth.uid()) = user_id);

create policy "ratings: delete own" on public.ratings
  for delete using ((select auth.uid()) = user_id);

-- ── Grants ─────────────────────────────────────────────────────────────────
-- RLS decides which rows a role sees; grants decide whether it can reach the
-- table at all. Start from nothing, whatever the project's "automatically
-- expose new tables" setting granted, then give each role only what the
-- policies above use. Signed-out users (anon) get nothing.

revoke all on all tables in schema public from anon, authenticated;

grant select on public.films to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.logs, public.ratings to authenticated;
grant select, insert, delete on public.watchlist to authenticated;

-- The secret key's role, used by the tmdb edge function. It bypasses RLS.
grant all on all tables in schema public to service_role;
