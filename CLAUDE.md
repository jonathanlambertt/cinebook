# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Cinebook is a social movie logging app for **iOS and Android**, built on Expo SDK 58 + Expo Router + strict TypeScript. So far it has the landing screen (`app/index.tsx`), the About slides (`app/about.tsx`, opened from "What is Cinebook?") and the tab bar (`app/(tabs)/`) with four tabs: Home, which shows a 3-column poster grid of this week's popular movies until you search for movies as you type; Diary, the movies you've logged, newest first, grouped by month; Activity, a feed, newest first, of the movies the people you follow log (with the rating), rate without logging and add to their watchlists, whom they follow, and who follows you. It leaves out your own activity, refreshes when pulled down and loads older events on scroll. Tapping an event opens its movie or person, and tapping the avatar opens the profile of whoever did it. With nothing to show, it's an empty state whose button (like the person-plus icon in its header) opens Find people (`app/find-people.tsx`), a search by name or @username as you type; and Profile. Profile shows your avatar (initials for now), name, @username and bio, counts of the movies you've logged and of followers and following (tapping either opens that list, `app/user/[id]/followers.tsx` or `following.tsx`), Edit profile (`app/edit-profile.tsx`, a modal for your name, username and bio) and a sideways strip of your watchlist's posters, whose "See all" opens the 4-column watchlist grid (`app/user/[id]/watchlist.tsx`). Tapping someone in a list of people opens their profile (`app/user/[id]/index.tsx`): the same header, counts and watchlist strip, with a Follow / Following button in place of Edit profile. Each row in a list has a small Follow button too, except your own, which opens your Profile tab. Its gear opens Settings (`app/settings.tsx`): an Appearance section to follow the phone or always use light or dark mode, and an Account section with Sign out and Delete account, which asks first, then deletes the account and everything in it for good. In the middle of the tab bar, a round + button opens the log flow (`app/log/`), a modal: pick a movie (`app/log/index.tsx`), then the log form (`app/log/[id].tsx`) with a required rating, the day you watched it, a Rewatch switch and an optional review. Tapping a poster or a search result opens the movie screen (`app/movie/[id].tsx`), which covers the tab bar. Its description shows 3 lines until you tap it or "More". Below it are the actions: "Log this movie", the main one, which opens the log form directly; then, side by side, "Rate" (or "8/10" once rated), which opens the rate screen (`app/rate/[id].tsx`), a modal with the rating scrubber, and "Watchlist", which adds the movie to your watchlist or removes it. Accounts are email and password: Get started opens sign-up (`app/sign-up.tsx`) and Sign in opens sign-in (`app/sign-in.tsx`). Email confirmation is off in the Supabase project for now, so signing up signs you straight in. Signed out, "Browse movies" on the landing screen opens the tabs without an account. Home and the movie screen work as usual. Diary, Activity and Profile show a prompt to create an account or sign in (`SignUpPrompt`, `components/sign-up-prompt.tsx`), though Profile keeps its gear, and Settings offers the same two buttons in place of Sign out and Delete account. The + button, Log this movie, Rate and Watchlist open the join sheet (`app/join.tsx`, a modal opened with `openJoin` from `components/require-sign-in.ts`), which asks the same, then puts sign-up or sign-in in its place.

Not decided yet (don't treat these as settled): brand color, app icon and splash image, and the bundle ID / Android package.

## Commands

The package manager is **pnpm** (Node >= 22.13, see `.nvmrc`). Prefer `pnpm exec` over `npx`.

```bash
pnpm install
pnpm start                      # Expo dev server (i / a to pick a target)
pnpm ios | pnpm android         # native build; asks for a bundle ID until app.json has one
pnpm typecheck                  # tsc --noEmit
pnpm lint                       # expo lint (eslint-config-expo flat config)
pnpm exec expo install <pkg>    # ALWAYS use this to add deps (SDK-compatible versions)
pnpm dlx expo-doctor            # not a local dependency, so exec won't find it
pnpm db:push                    # apply new migrations to the linked Supabase project
pnpm db:types                   # regenerate lib/database.types.ts from it
pnpm functions:deploy           # deploy the edge functions (no Docker needed)
```

The Supabase CLI is a pinned dev dependency (`pnpm exec supabase …`). It's v3: commands target the local stack unless given `--remote`, and settings live in `supabase/config.jsonc`.

Run `pnpm typecheck` and `pnpm lint` before declaring a task done.

## Platforms

iOS and Android only. Web is not a target: don't add `react-native-web`/`react-dom` or a `web` config, and check UI changes in the iOS Simulator or Android emulator.

## Repo-specific notes

- Routes live in `app/` at the repo root. `app/_layout.tsx` splits them with `Stack.Protected` into three groups: the landing, About, sign-in, sign-up and join screens for signed-out people only; the tabs, movie screen and Settings for everyone; everything else for signed-in people only. Add each new screen to one of them. A screen open to everyone must not call hooks that need a session when signed out: check `useSession()` and render a signed-out version instead, as the tabs, `RatingButton` and `WatchlistButton` do. Signing in or out moves to the right screen by itself, so don't navigate after it: signing in closes the signed-out screens and leaves you where you were, and signing out (or deleting your account) returns to the landing screen, from an effect in `RootNavigator`. Screens behind the tab bar go in `app/(tabs)/`, whose layout imports `Tabs` from `expo-router/js-tabs` (the `expo-router` export is deprecated). The bar is our own, `components/tab-bar.tsx`, so it has room for the log button: it draws each tab from its screen's `title` and `tabBarIcon` options and ignores the stock bar's other `tabBar*` options. The log flow is a modal with its own stack, so close all of it with `useCloseLog` (`hooks/use-close-log.ts`); `router.back()` only goes back one step. Non-route code goes in top-level `components/`, `constants/`, `hooks/`, etc. The `@/*` alias maps to the repo root.
- `pnpm-workspace.yaml` must keep `nodeLinker: hoisted` — pnpm's symlinked layout breaks Metro and native module resolution. pnpm 11 reads settings only from that file.
- `app.json` enables the `typedRoutes` and `reactCompiler` experiments. The route types in `.expo/types/router.d.ts` are written by the dev server, so start it once after adding a route, or `pnpm typecheck` rejects links to it.
- Gestures use `react-native-gesture-handler` v3's hooks (`usePanGesture`, not the deprecated `Gesture.Pan()`), inside the `GestureHandlerRootView` in `app/_layout.tsx`. Animations use `react-native-reanimated` v4: read and write shared values with `.get()` and `.set()`, which the React Compiler needs.

## Data

- The backend is Supabase. The app talks to it only through the client in `lib/supabase.ts`, configured by `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `.env.local` (gitignored). Both are built into the app, so never put the secret key in an `EXPO_PUBLIC_` variable.
- Read the session with `useSession()` (`hooks/use-session.tsx`). Signing out clears the TanStack Query cache, so the next account never sees the last one's data.
- Change the schema only with a new migration in `supabase/migrations/`, then `pnpm db:push` and `pnpm db:types`. Every table needs row level security, policies, and explicit `grant`s to `authenticated` for exactly what its policies allow. New Supabase projects don't expose tables without grants, and queries fail with `42501`. Grant nothing to `anon`.
- Movie data comes from TMDB, through the `tmdb` edge function (`supabase/functions/tmdb`), which holds the TMDB token as the `TMDB_API_KEY` secret. It answers signed-out people too, who send only the publishable key (so `verify_jwt` is off for it in `supabase/config.jsonc`, and `withSupabase({ auth: ["user", "publishable"] })` checks the request instead), but only signed-in users may cache a movie. It's also the only writer of the shared `films` cache.
- Accounts are deleted by the `delete-account` edge function (`supabase/functions/delete-account`, called from `lib/account.ts`), since deleting a user takes the secret key. It deletes only the user whose JWT it gets. Deleting the auth user deletes their profile, and the foreign keys delete everything that points at it, so a new table with user data needs `on delete cascade` to `profiles`. Every TMDB request in the app goes through `lib/tmdb.ts`, and screens read it through TanStack Query hooks in `hooks/use-movies.ts` (the client is in `lib/query-client.ts`). Pass the query's `signal` to each request so outdated ones are cancelled. When you change a response in the function, change `lib/tmdb.ts` to match.
- The edge function is Deno code: `tsc` and ESLint skip `supabase/functions`.
- TMDB search results have no runtime, so each `MovieRow` fetches its movie's details with `useMovieDetails`. The movie screen uses the same query, so it usually opens already loaded. TMDB allows about 40 requests a second.
- Show posters with `Poster` (`components/poster.tsx`) and backdrops with `Backdrop` (`components/backdrop.tsx`), which use `expo-image`.
- Ratings and the watchlist point at a `films` row, so saving one first calls `cacheMovie` (`lib/tmdb.ts`) to have the edge function write it. A rating is one row per user and movie in `ratings`, from 1 to 10, saved with an upsert. A trigger sets its `updated_at` from the database's clock, so don't send one.
- Each account has a `profiles` row, made at sign-up from the display name given there. People can update only its `username`, `display_name` and `bio` (column-level grants). Usernames are optional, 3 to 20 lowercase letters, numbers or underscores (`USERNAME_PATTERN` in `lib/profile.ts`, which a database check repeats: keep them in step). Read and save profiles through `hooks/use-profile.ts`; the logged movie count comes from the `logged_movie_count` database function, and people search from `search_profiles`. Call someone by `nameOf` (`lib/profile.ts`).
- The Activity feed comes from the `activity_feed` database function (`lib/activity.ts`, `hooks/use-activity.ts`), which reads it from `logs`, `ratings`, `watchlist` and `follows`: nothing is written when something happens. `log_movie` writes `now()` to both the log and the rating, so a rating whose `updated_at` equals a log's `created_at` came from that log, and the feed shows it only as the log. Pages continue from the last event's `occurred_at` and `id`. Keep `occurred_at` as the database's string for that, since a `Date` drops its microseconds, and read it for display with `parseTimestamp` (`lib/dates.ts`).
- Profiles, logs, ratings, watchlists and follows are public to everyone signed in. So row level security no longer keeps your own screens to your own rows: every query for someone's data filters by their user id (`.eq("user_id", …)`), and query keys for other people's data include their id.
- Following is a row in `follows` (`follower_id`, `followee_id`), with no approval step. People can add and delete only rows where they're the follower. Read and change follows through `hooks/use-follows.ts`, whose keys are all under `["follows"]`; `useToggleFollow` updates at once and rolls back on failure, like the watchlist.
- A log is a row in `logs`, one per watch, so a rewatch adds another. Save logs only with `logMovie` (`lib/logs.ts`), which calls the `log_movie` database function: it saves the log and makes its rating your rating of the movie in one transaction. Dates like `watched_on` are local days as YYYY-MM-DD: convert them with `lib/dates.ts`, never `toISOString` or `new Date(string)`, which shift the day by UTC.

## Styling and theming

- No styling libraries. Use `StyleSheet.create` only.
- `constants/theme.ts` is the single source of truth for every design value. Never hardcode colors, spacing or type sizes in screens or components. (`app.json` repeats the two background colors for the splash screen, since it can't import them.)
- Colors are resolved per-render with `useTheme()` (`hooks/use-theme.ts`, follows the OS light/dark setting unless Settings overrides it: `hooks/use-appearance.ts` saves the choice on the device and applies it with `Appearance.setColorScheme`) and applied inline alongside static styles: `style={[styles.x, { color: theme.text }]}`.
- `brand` is intentionally blank (`undefined`). Keep using the tokens; anything using the accent falls back to neutrals while it is blank (`theme.accent ?? theme.text`).
- The font is Figtree, loaded in `app/_layout.tsx` (the splash screen stays up until it, the saved session and the saved light or dark mode choice are ready). Import each weight from its own path (`@expo-google-fonts/figtree/400Regular`), since the package root bundles every weight. Set `fontFamily` from the theme on every `Text`, and pick weights by family, never with `fontWeight`.
- Icons are Lucide. Import each from its own path (`lucide-react-native/icons/film`), since the package root bundles every icon. Types such as `LucideIcon` come from the root with `import type`.
- Show the wordmark with `Wordmark` (`components/wordmark.tsx`), an SVG outline of "Cinebook" in Vadelma. Size it with its `height` prop, from `wordmarkHeight`. Don't add the Vadelma font file to the project: it's a commercial font and the repo is public.
- `backdrop` holds the colors drawn on top of a movie's backdrop, the same in light and dark mode. Use them only there.
- `signInProvider` holds the Apple and Google sign-in button colors, which those companies' branding rules set. Use them only on those buttons.
- `ratingRamp` holds the rating colors, red at 1 to teal at 10. Get a rating's color with `ratingColor` (`lib/rating-scale.ts`), and use them only for ratings, never for buttons or links.
- `danger` is the color for destructive actions, such as Delete account (`SecondaryButton` with `destructive`). Use it for nothing else.
