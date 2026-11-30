# Cinebook

A social movie logging app for iOS and Android. Rate, log, and share your movie taste
with friends.

Built with Expo SDK 58, Expo Router and TypeScript. So far there's a landing
screen, a short tour of what Cinebook is, and a Home tab where you can search for
movies. Get started goes straight to Home; Sign in doesn't do anything yet.

## Getting started

You'll need Node 22.13 or newer, [pnpm](https://pnpm.io) 11, and an iOS simulator,
Android emulator, or phone with Expo Go.

Movie data comes from [TMDB](https://www.themoviedb.org). Copy `.env.example` to
`.env.local` and paste in your API Read Access Token from
[your TMDB API settings](https://www.themoviedb.org/settings/api). Git ignores
`.env.local`, so the token stays out of the repo. It is built into the app, though, so
don't release the app until requests go through a server.

```bash
pnpm install
pnpm start        # then press i (iOS) or a (Android)
```

Checks:

```bash
pnpm typecheck
pnpm lint
```
