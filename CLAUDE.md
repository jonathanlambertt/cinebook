# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Cinebook is a social movie logging app for **iOS and Android**, built on Expo SDK 58 + Expo Router + strict TypeScript. So far it has the landing screen (`app/index.tsx`) and the About slides (`app/about.tsx`, opened from "What is Cinebook?"). Get started and Sign in do nothing yet.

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

- Routes live in `app/` at the repo root; non-route code goes in top-level `components/`, `constants/`, `hooks/`, etc. The `@/*` alias maps to the repo root.
- `pnpm-workspace.yaml` must keep `nodeLinker: hoisted` — pnpm's symlinked layout breaks Metro and native module resolution. pnpm 11 reads settings only from that file.
- `app.json` enables the `typedRoutes` and `reactCompiler` experiments.

## Styling and theming

- No styling libraries. Use `StyleSheet.create` only.
- `constants/theme.ts` is the single source of truth for every design value. Never hardcode colors, spacing or type sizes in screens or components. (`app.json` repeats the two background colors for the splash screen, since it can't import them.)
- Colors are resolved per-render with `useTheme()` (`hooks/use-theme.ts`, follows the OS light/dark setting) and applied inline alongside static styles: `style={[styles.x, { color: theme.text }]}`.
- `brand` is intentionally blank (`undefined`). Keep using the tokens; anything using the accent falls back to neutrals while it is blank (`theme.accent ?? theme.text`).
- The font is Figtree, loaded in `app/_layout.tsx` (the splash screen stays up until it's ready). Import each weight from its own path (`@expo-google-fonts/figtree/400Regular`), since the package root bundles every weight. Set `fontFamily` from the theme on every `Text`, and pick weights by family, never with `fontWeight`.
- Icons are Lucide. Import each from its own path (`lucide-react-native/icons/film`), since the package root bundles every icon. Types such as `LucideIcon` come from the root with `import type`.
- Show the wordmark with `Wordmark` (`components/wordmark.tsx`), an SVG outline of "Cinebook" in Vadelma, sized by `wordmarkHeight`. Don't add the Vadelma font file to the project: it's a commercial font and the repo is public.
- `signInProvider` holds the Apple and Google sign-in button colors, which those companies' branding rules set. Use them only on those buttons.
