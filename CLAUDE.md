# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Cinebook is a social movie logging app for **iOS and Android**, built on Expo SDK 58 + Expo Router + strict TypeScript. So far it has the landing screen (`app/index.tsx`), the About slides (`app/about.tsx`, opened from "What is Cinebook?") and the tab bar (`app/(tabs)/`) with one tab, Home, where you can search for movies as you type (results can't be tapped yet). Accounts aren't built: Get started goes straight to Home (`/home`) and Sign in does nothing yet.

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
```

Run `pnpm typecheck` and `pnpm lint` before declaring a task done.

## Platforms

iOS and Android only. Web is not a target: don't add `react-native-web`/`react-dom` or a `web` config, and check UI changes in the iOS Simulator or Android emulator.

## Repo-specific notes

- Routes live in `app/` at the repo root. Screens behind the tab bar go in `app/(tabs)/`, whose layout imports `Tabs` from `expo-router/js-tabs` (the `expo-router` export is deprecated). Non-route code goes in top-level `components/`, `constants/`, `hooks/`, etc. The `@/*` alias maps to the repo root.
- `pnpm-workspace.yaml` must keep `nodeLinker: hoisted` — pnpm's symlinked layout breaks Metro and native module resolution. pnpm 11 reads settings only from that file.
- `app.json` enables the `typedRoutes` and `reactCompiler` experiments.

## Data

- Movie data comes from TMDB. Every TMDB request goes through `lib/tmdb.ts`, and screens read it through TanStack Query hooks in `hooks/use-movies.ts` (the client is in `lib/query-client.ts`). Pass the query's `signal` to each request so outdated ones are cancelled.
- The token is `EXPO_PUBLIC_TMDB_READ_ACCESS_TOKEN` in `.env.local` (gitignored; the repo is public). `EXPO_PUBLIC_` values are readable in a released app, so move TMDB behind a server before release.
- TMDB search results have no runtime, so each `MovieRow` fetches its own. TMDB allows about 40 requests a second.
- Show posters with `Poster` (`components/poster.tsx`), which uses `expo-image`.

## Styling and theming

- No styling libraries. Use `StyleSheet.create` only.
- `constants/theme.ts` is the single source of truth for every design value. Never hardcode colors, spacing or type sizes in screens or components. (`app.json` repeats the two background colors for the splash screen, since it can't import them.)
- Colors are resolved per-render with `useTheme()` (`hooks/use-theme.ts`, follows the OS light/dark setting) and applied inline alongside static styles: `style={[styles.x, { color: theme.text }]}`.
- `brand` is intentionally blank (`undefined`). Keep using the tokens; anything using the accent falls back to neutrals while it is blank (`theme.accent ?? theme.text`).
- The font is Figtree, loaded in `app/_layout.tsx` (the splash screen stays up until it's ready). Import each weight from its own path (`@expo-google-fonts/figtree/400Regular`), since the package root bundles every weight. Set `fontFamily` from the theme on every `Text`, and pick weights by family, never with `fontWeight`.
- Icons are Lucide. Import each from its own path (`lucide-react-native/icons/film`), since the package root bundles every icon. Types such as `LucideIcon` come from the root with `import type`.
- Show the wordmark with `Wordmark` (`components/wordmark.tsx`), an SVG outline of "Cinebook" in Vadelma. Size it with its `height` prop, from `wordmarkHeight`. Don't add the Vadelma font file to the project: it's a commercial font and the repo is public.
- `signInProvider` holds the Apple and Google sign-in button colors, which those companies' branding rules set. Use them only on those buttons.
