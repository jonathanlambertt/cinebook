# Cinebook

A social movie logging app for iOS and Android. Rate, log, and share your movie taste
with friends.

Built with Expo SDK 58, Expo Router and TypeScript, on a Supabase backend. So far you
can:

- search for movies and see their details, with or without an account
- sign up and sign in with email and password
- log the movies you watch, rate them and keep a watchlist
- look back through your diary, month by month
- find people, follow them and see their profiles
- follow what the people you follow are watching in the Activity feed
- edit your profile, choose light or dark mode, and sign out or delete your account

## Getting started

You'll need Node 22.13 or newer, [pnpm](https://pnpm.io) 11, an iOS simulator, Android
emulator, or phone with Expo Go, and a [Supabase](https://supabase.com) project.

```bash
pnpm install
```

### Supabase

Accounts and data live in Supabase. Movie data comes from
[TMDB](https://www.themoviedb.org), through a Supabase edge function that keeps the TMDB
token out of the app.

1. Create a project in the [Supabase dashboard](https://supabase.com/dashboard). Leave
   its `public` schema empty: the migrations create everything.
2. In the dashboard, turn off **Authentication → Sign In / Providers → Email → Confirm
   email**, so a new account can sign in straight away.
3. Copy `.env.example` to `.env.local` and fill in the project URL and publishable key
   from **Project Settings → API Keys**. Git ignores `.env.local`.
4. Sign in to the Supabase CLI and link this folder to the project. Linking asks for the
   database password:

   ```bash
   pnpm exec supabase login
   pnpm exec supabase link <project-ref>
   ```

5. Create the tables, then deploy the edge functions (the TMDB proxy and account
   deletion) with your TMDB token. Use the API Read Access Token (the long one) from
   [your TMDB API settings](https://www.themoviedb.org/settings/api), not the API Key:

   ```bash
   pnpm db:push
   pnpm exec supabase secrets set TMDB_API_KEY=<your read access token>
   pnpm functions:deploy
   ```

### Analytics (optional)

The app sends product analytics to [Mixpanel](https://mixpanel.com). To see them, make a
Mixpanel project for development and put its token in `.env.local` as
`EXPO_PUBLIC_MIXPANEL_TOKEN`. Without one, nothing is tracked.
[docs/analytics.md](docs/analytics.md) lists the events and the reports built on them.

Mixpanel's native module needs a development build (`pnpm ios` / `pnpm android`). In
Expo Go, it falls back to its JavaScript mode and logs a warning.

### Run it

```bash
pnpm start        # then press i (iOS) or a (Android)
```

Checks:

```bash
pnpm typecheck
pnpm lint
```

On a fresh clone, run `pnpm start` once before `pnpm typecheck`. The dev server writes
the route types into `.expo/`, which git ignores, and the type check fails on links
between screens until it has.

After changing the schema with a new migration in `supabase/migrations/`, run
`pnpm db:push`, then `pnpm db:types` to regenerate `lib/database.types.ts`.
