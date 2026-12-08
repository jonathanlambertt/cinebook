# Testing profile links

A script for checking profile links (`https://cinebook.app/@username`) from start to finish: the
website, the database, the app in the Simulator, a TestFlight build on a phone, and the two-person
invite. Work through it in order, since each part depends on the one before. Replace `jon` with a
real username from the database you're testing against, and `nobody_here` with one that doesn't
exist.

## 0. Before you start

- The `profile_preview` migration is on both databases (`pnpm db:push`, `pnpm db:push:prod`).
- You have a TestFlight **public link** (App Store Connect → TestFlight → External Testing → a
  group → Public Link). External testing needs the build to pass Beta App Review first.
- Your account has a username (Profile → Edit profile), so Share profile has a link to share.

## 1. Website (deploy it first)

The app's entitlement only works once Apple can fetch the site's association file, so the site
goes live before the app build.

1. In Vercel → cinebook-site → Settings → Environment Variables, add these to **Production**:

   | Name | Value |
   | --- | --- |
   | `TESTFLIGHT_URL` | your TestFlight public link (the App Store link at launch) |
   | `SUPABASE_URL` | the production project's URL, `https://nzcgbltwtlrmrelalxwk.supabase.co` |
   | `SUPABASE_PUBLISHABLE_KEY` | the production project's publishable key (the `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in EAS's `production` environment) |

   Optional, to try it on Preview deployments: the same names in **Preview** (the test project's
   URL and key work there), and Settings → Deployment Protection → **Protection Bypass for
   Automation**, so the function can fetch its own pages past Vercel's login.

2. Commit and push cinebook-site, and wait for the production deployment.

3. Check the association file. It must be a `200`, `content-type: application/json`, and no
   redirect (no `location` header):

   ```sh
   curl -sI https://cinebook.app/.well-known/apple-app-site-association
   curl -s -o /dev/null -w '%{http_code} %{content_type} redirect=%{redirect_url}\n' \
     https://cinebook.app/.well-known/apple-app-site-association
   curl -s https://cinebook.app/.well-known/apple-app-site-association | python3 -m json.tool
   ```

   The body should list `"appIDs": ["TQJ85WW2P4.app.cinebook"]` and the component `"/": "/@*"`.

4. Check the profile pages:

   ```sh
   # A real username: 200, its name in the title and Open Graph tags.
   curl -s -o /dev/null -w '%{http_code}\n' https://cinebook.app/@jon
   curl -s https://cinebook.app/@jon | grep -E '<title>|og:title|og:description|og:url|og:image"'
   # Capitals work too.
   curl -s https://cinebook.app/@JON | grep '<title>'
   # No such user, and not a username at all: 404, the plain beta page.
   curl -s -o /dev/null -w '%{http_code}\n' https://cinebook.app/@nobody_here
   curl -s https://cinebook.app/@nobody_here | grep '<title>'
   curl -s -o /dev/null -w '%{http_code}\n' 'https://cinebook.app/@bad!name'
   # The plain beta page, and the TestFlight link on it.
   curl -s https://cinebook.app/beta | grep -o 'href="https://testflight[^"]*"'
   # The rest of the site is unchanged.
   curl -s -o /dev/null -w '%{http_code}\n' https://cinebook.app/privacy
   ```

5. Open `https://cinebook.app/@jon` in a desktop browser. It should match the rest of the site,
   with the name, `@jon`, **Get the beta** (which opens the TestFlight link) and "Already installed?
   Tap the original link again to open their profile."

6. Check the link preview: paste `https://cinebook.app/@jon` into a Messages conversation with
   yourself (on the Mac is fine). It should show "Name (@jon) on Cinebook" with the Cinebook image.
   Messages caches previews, so after a change, test with a different username or add `?v=2`.

## 2. Database

Check that `profile_preview` answers signed out and that the tables are still closed. Use the
production URL and key from step 1.1 (or the test project's, from `.env.local`):

```sh
URL=https://nzcgbltwtlrmrelalxwk.supabase.co
KEY=<production publishable key>

# Name and username only: [{"username":"jon","display_name":"..."}]
curl -s -X POST "$URL/rest/v1/rpc/profile_preview" -H "apikey: $KEY" \
  -H 'Content-Type: application/json' -d '{"handle":"jon"}'; echo
# No one: []
curl -s -X POST "$URL/rest/v1/rpc/profile_preview" -H "apikey: $KEY" \
  -H 'Content-Type: application/json' -d '{"handle":"nobody_here"}'; echo
# Still closed: 401 with code 42501 for both.
curl -s "$URL/rest/v1/profiles?select=id&limit=1" -H "apikey: $KEY"; echo
curl -s -X POST "$URL/rest/v1/rpc/search_profiles" -H "apikey: $KEY" \
  -H 'Content-Type: application/json' -d '{"search":"a"}'; echo
```

## 3. App in the Simulator (development build)

`pnpm ios` builds and opens the app in the Simulator. It talks to the **test** database, so use
usernames from there. `pnpm ios` reuses an existing `ios/` folder, so after a change to `app.json`
(such as the new Associated Domains entitlement) run `pnpm exec expo prebuild --platform ios --clean`
first. The custom-scheme tests below don't need the entitlement.

The custom scheme, `cinebook:///@jon`, skips universal links and tests only the app's own routing.
It works whatever Apple has cached, so start with it. iOS asks Open in “Cinebook”? each time;
tap Open.

```sh
xcrun simctl openurl booted 'cinebook:///@jon'
```

Run each case below while the app is open (warm start), then again after closing it (cold start):

```sh
xcrun simctl terminate booted app.cinebook
xcrun simctl openurl booted 'cinebook:///@jon'
```

| # | Setup | Link | Expected |
| --- | --- | --- | --- |
| 3.1 | Signed in | `@jon` (someone else) | Jon's profile, with Follow. Back returns to where you were, or to Search after a cold start. |
| 3.2 | Signed in | `@JON` | The same profile (usernames are lowercase). |
| 3.3 | Signed in | your own username | Your Profile tab, not a second copy of the tabs. |
| 3.4 | Signed in | `@nobody_here` | "No one on Cinebook goes by @nobody_here." with Find people. |
| 3.5 | Signed out (Profile → gear → Sign out) | `@jon` | "Jon is on Cinebook" with Create account and Sign in. |
| 3.6 | Continue from 3.5 | Tap **Sign in** and sign in | Search, then Jon's profile opens on top. Back goes to Search. |
| 3.7 | Signed out | `@jon`, then **Create account** → Continue with email, with a new email | Onboarding, and on Find your friends, Jon's card with Follow selected. Done follows Jon. |
| 3.8 | Signed out | `@jon`, tap Back, then Get started on the landing screen and sign up | Jon's card still appears in onboarding, since the link is remembered on the device for a day. |
| 3.9 | Signed out | `@nobody_here` | "No one on Cinebook goes by @nobody_here." |
| 3.10 | Signed in | Profile → **Share profile** | The share sheet with `https://cinebook.app/@<you>`. Copy it and check the link. |
| 3.11 | Signed in, username cleared in Edit profile | Profile → **Share profile** | "Choose a username first". **Choose username** opens Edit profile. |
| 3.12 | Any | `xcrun simctl openurl booted 'cinebook://movie/550'` | Other deep links still work (Fight Club's movie screen). |

Then try the https form. It opens the app only if the Simulator has fetched the association file
(see section 6). If it opens Safari instead, the website side is working but iOS hasn't picked up
the association yet:

```sh
xcrun simctl openurl booted 'https://cinebook.app/@jon'
```

## 4. TestFlight build on a phone

The Associated Domains entitlement is native, so it needs a **new build**. An over-the-air update
can't add it.

1. Commit the app changes, then run `pnpm build:ios`. EAS adds the Associated Domains capability to
   the `app.cinebook` App ID, builds, and uploads to TestFlight. If the build fails on signing, run
   `pnpm exec eas credentials` and let it regenerate the provisioning profile.
2. Install the new build from TestFlight. TestFlight builds use the **production** database.
3. iOS fetches the association file when the app is installed. Give it a minute, then test with
   links you **tap**, not type:
   - Put `https://cinebook.app/@jon` in a note in Notes, or send it to yourself in Messages, and
     tap it. Cinebook should open on Jon's profile.
   - Long-press the link. The menu should offer **Open in "Cinebook"**.
4. Things that are **expected** to open Safari, not the app:
   - Typing or pasting the URL into Safari's address bar.
   - Tapping the link on a cinebook.app page in Safari (same domain).
   - Any link after you've tapped the `cinebook.app` breadcrumb in the top-right corner of the
     app. iOS then remembers that you prefer Safari for the domain. To undo it, long-press a link →
     Open in "Cinebook", or pull down on the Safari page and tap **Open** in the banner.
5. Repeat cases 3.1–3.11 on the phone using https links from Notes or Messages.

## 5. The two-person test

You (A) have the TestFlight build and a username. Your friend (B) has an iPhone without Cinebook.
B needs the TestFlight app from the App Store, and the public link must be open to new testers.

1. **A** opens Profile → **Share profile** → Messages, and sends the link to B.
2. **B** sees a preview in Messages: "A's name (@a) on Cinebook" with the Cinebook image.
3. **B** taps it. Safari opens the cinebook.app page with A's name and **Get the beta**.
4. **B** taps **Get the beta** → TestFlight → Accept → Install.
5. **B** opens Cinebook from TestFlight and signs up (email, or Sign in with Apple). They land on
   Search. Nothing remembers the link yet, which is expected without deferred deep linking.
6. **B** goes back to Messages and taps the **same link** again. Cinebook opens on A's profile.
7. **B** taps **Follow**.
8. **A** opens Activity and sees that B followed them, and Profile shows one more follower.

Variations worth one run each:

- B taps the link (step 6) while **signed out**: B sees "A is on Cinebook" → Create account, and
  after signing up lands on A's profile.
- B taps the link while the app is fully closed (swipe it away first): cold start, same result.

## 6. Apple's cache of the association file

iOS doesn't fetch `apple-app-site-association` from cinebook.app itself. It asks Apple's CDN,
which fetches the file when an app with the entitlement is installed and caches it for up to a day
or so. A change to the file can therefore take a while to reach devices.

- See what Apple has cached (Apple's copy, not Vercel's):

  ```sh
  curl -s https://app-site-association.cdn-apple.com/a/v1/cinebook.app
  ```

  If this differs from `https://cinebook.app/.well-known/apple-app-site-association`, phones still
  have the old file. A `404` here means Apple hasn't fetched it yet, or couldn't (check step 1.3).

- **Developer mode** skips the CDN and fetches straight from cinebook.app, but only in development
  builds (`pnpm ios`, not TestFlight):
  1. Change the entitlement in `app.json` **for local testing only**, and don't commit it:
     `"associatedDomains": ["applinks:cinebook.app?mode=developer"]`.
  2. `pnpm ios` (it re-runs prebuild, so the entitlement changes).
  3. Turn on Settings → Developer → **Associated Domains Development**, on the phone or in the
     Simulator. On a phone, the Developer menu appears once Xcode has run an app on it.
  4. Delete and reinstall the app whenever the file changes. iOS fetches it at install.
  5. Put `app.json` back before `pnpm build:ios`.

- Without developer mode, after changing the file: deploy, check the CDN copy with the curl above,
  then delete and reinstall the app.
