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

There are two projects: **test**, which Expo and local builds (`pnpm ios`) use, and
**production**, which TestFlight and App Store builds use. Set each up the same way.

1. Create a project in the [Supabase dashboard](https://supabase.com/dashboard). Leave
   its `public` schema empty: the migrations create everything.
2. In the dashboard, turn off **Authentication → Sign In / Providers → Email → Confirm
   email**, so a new account can sign in straight away. Under **Apple**, enable the
   provider and list `app.cinebook` under Client IDs.
3. Test project: copy `.env.example` to `.env.local` and fill in its URL and publishable
   key from **Project Settings → API Keys**. Git ignores `.env.local`. Production
   project: put its URL and key in EAS's `production` environment instead (the builder
   never sees `.env.local`):

   ```bash
   pnpm exec eas env:list production
   pnpm exec eas env:set --environment production --name EXPO_PUBLIC_SUPABASE_URL --value <url> --visibility plaintext --non-interactive
   pnpm exec eas env:set --environment production --name EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY --value <key> --visibility plaintext --non-interactive
   ```

4. Sign in to the Supabase CLI and link this folder to the **test** project. Linking
   asks for the database password:

   ```bash
   pnpm exec supabase login
   pnpm exec supabase link <test project ref>
   ```

5. Create the tables, then deploy the edge functions (the TMDB proxy and account
   deletion) with your TMDB token. Use the API Read Access Token (the long one) from
   [your TMDB API settings](https://www.themoviedb.org/settings/api), not the API Key.
   The `:prod` scripts and `--remote=<ref>` do the same for production:

   ```bash
   pnpm db:push
   pnpm exec supabase secrets set TMDB_API_KEY=<your read access token>
   pnpm functions:deploy

   pnpm db:push:prod
   pnpm exec supabase secrets set TMDB_API_KEY=<your read access token> --remote=<production ref>
   pnpm functions:deploy:prod
   ```

6. In the dashboard, turn on **Authentication → Rate Limits → IP forwarding**. Signing
   in by username goes through the `sign-in` edge function, which passes on each
   person's IP address, so the per-IP sign-in limit doesn't count everyone as one.

7. Push notifications. Turn on enhanced push security on
   [expo.dev](https://expo.dev) under **Access tokens** and create a token. Then give
   each project the token and a random secret of your choosing (the same secret in
   both places, a different one for each project):

   ```bash
   pnpm exec supabase secrets set EXPO_ACCESS_TOKEN=<expo token> PUSH_WEBHOOK_SECRET=<random secret>
   pnpm exec supabase secrets set EXPO_ACCESS_TOKEN=<expo token> PUSH_WEBHOOK_SECRET=<another random secret> --remote=<production ref>
   ```

   In each project's **SQL Editor**, save its URL and that secret in Vault, where the
   database's triggers read them:

   ```sql
   select vault.create_secret('https://<project ref>.supabase.co', 'project_url');
   select vault.create_secret('<that project''s random secret>', 'push_webhook_secret');
   ```

   Until both are set, nothing is sent. iOS also needs an Apple push key: say yes when
   `pnpm build:ios` offers to set up push notifications, or run
   `pnpm exec eas credentials`. Android needs a Firebase project, its
   `google-services.json` (`android.googleServicesFile` in `app.json`) and an FCM V1
   service account key uploaded with `eas credentials`; that isn't set up yet.

8. Sign in with Apple token revocation. Deleting an Apple account revokes its Apple
   tokens, which takes a Sign in with Apple key. In the Apple Developer account, under
   **Certificates, IDs & Profiles → Keys**, add a key with **Sign in with Apple**
   enabled and `app.cinebook` as its primary App ID, download the `.p8` (Apple offers
   it only once) and note its Key ID. Then give both projects the team ID, the Key ID
   and the key's contents. The key spans several lines, so set it in the dashboard
   (**Edge Functions → Secrets**), or write the three to a file and use `--env-file`
   (a value on one line may use `\n` for its newlines):

   ```bash
   pnpm exec supabase secrets set --env-file apple.env
   pnpm exec supabase secrets set --env-file apple.env --remote=<production ref>
   ```

   with `apple.env` holding `APPLE_TEAM_ID=TQJ85WW2P4`, `APPLE_KEY_ID=<key id>` and
   `APPLE_PRIVATE_KEY="<the .p8's contents>"`. Delete the file afterwards.

After adding a migration, push it to test first, then to production.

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
