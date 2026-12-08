# Plan: invite friends during onboarding

Status: **phases 1–5 built December 8, 2026** (section 9), with the decisions in section 10.
Changed while building: on iOS, Get started now offers Continue with email, then Continue
with Apple (Android goes straight to the form); Sign in stays one form with Apple below an
"or" divider. The name moved from the sign-up form into onboarding's first step, now "Set
up your profile" (name and username). Onboarding is its own stack that ends on Search, not
a modal over it.
The migration is on the test database only until this build ships. Not built: the first-log
card (declined), Invite Prompt Viewed/Dismissed (no dismissible prompts were built), the
per-person preview image and Smart App Banner (at launch), QR codes, contacts matching and
deferred deep linking (revisit with data). Testing: `docs/testing/onboarding.md`.

Cinebook is only as good as the people you follow: an empty Activity tab is the app at its worst.
This plan builds on profile links (`https://cinebook.app/@username`, the Share profile button and
the website's fallback page) to get new people following someone in their first minute, and to make
inviting friends easy to find without nagging.

## 0. Before deploying profile links (Part 1)

Part 1 is built but not live. In this order:

1. **Database**: `profile_preview` is on test and production. The onboarding migration
   (`20261208130000_onboarding_invites.sql`) is on test only: run `pnpm db:push:prod`
   before `pnpm build:ios` if the build includes onboarding.
2. **TestFlight public link**: App Store Connect → TestFlight → an external testing group → Public
   Link. External groups need the build to pass Beta App Review first.
3. **Vercel env vars**, under cinebook-site → Settings → Environment Variables → Production:
   - `TESTFLIGHT_URL`, the public link from step 2
   - `SUPABASE_URL`, `https://nzcgbltwtlrmrelalxwk.supabase.co`
   - `SUPABASE_PUBLISHABLE_KEY`, the production publishable key (as in EAS's `production`
     environment)

   `TESTFLIGHT_URL` is read at build time, and production builds fail without it, so add the vars
   before pushing. If you change them later, redeploy.
4. **Deploy the site** (commit and push cinebook-site), then check the association file and the
   pages with the `curl` commands in `docs/testing/profile-links.md`, sections 1–2.
5. **Choose a username** on your production account, so Share profile has a link.
6. **Build the app**: commit the app changes and run `pnpm build:ios`. It needs a new native build
   for the Associated Domains entitlement; an update can't add it. Make sure `app.json` says
   `applinks:cinebook.app`, not the `?mode=developer` testing variant. The build number goes up by
   itself; `version` only needs a bump once 1.0.0 is released on the App Store.
7. **Test** with `docs/testing/profile-links.md`, sections 3–6.

## 1. Where things stand

- Sign-up is one screen (`app/sign-up.tsx`: name, email and password, or Sign in with Apple). Then
  `RootNavigator` (`app/_layout.tsx`) opens Search. Nothing asks for a username, so new accounts
  have no profile link until they find Edit profile.
- A profile link opened signed out (`app/u/[username].tsx`) remembers the username in memory
  (`lib/pending-profile.ts`). After sign-up or sign-in, `RootNavigator` opens that profile. If the
  app is closed in between, or the app wasn't installed yet, the link is lost and the fallback page
  tells them to "tap the original link again".
- Find people (`app/find-people.tsx`) searches by name or username. The Activity tab's empty state
  links to it.
- No invite or onboarding analytics yet (see "Not tracked yet" in `docs/analytics.md`).

## 2. Onboarding as a short flow after sign-up

**Keep the sign-up form one screen.** Every field added there costs sign-ups. The new steps come
right **after** the account exists, so the friends step can search and follow for real.

New screens in `app/onboarding/` (a stack, in the signed-in group):

1. **Pick a username** (`onboarding/username.tsx`): prefilled with a suggestion from their name
   (`jon_lambert` → checked for availability with a new `username_available` function), editable.
   It comes first because a profile link needs one. **Skippable** ("Later").
2. **Find your friends** (`onboarding/friends.tsx`), **skippable** ("Skip" in the top-right corner
   and "Done" at the bottom), with three parts:
   - **The person who invited them**, if any (section 3), at the top with Follow already selected.
   - **Search** by name or username, reusing `useProfileSearch` and `PersonRow`.
   - **Invite friends**: a button that opens the share sheet with their new profile link and a
     short message.

   Everyone gets this step, invited or not. Someone who signs up without an inviter, such as a
   tester added directly in TestFlight, sees the same step without the inviter section: they can
   still search for people (including whoever added them) and invite friends with their own link.
   If they skipped the username step, **Invite friends** first offers to choose a username, as
   Share profile does today.
3. Done → Search tab. (A later "rate 5 movies you've seen" step could seed the Diary, but that's
   outside this plan.)

**How the app knows to show it:** add a `profiles.onboarded_at timestamptz` column, backfilled to
`created_at` for existing accounts so they never see it. `RootNavigator`'s sign-in effect checks
it: if null, go to `/onboarding/username`; otherwise go to Search as today. Finishing or skipping
the last step sets it, through a small `finish_onboarding()` function, since people can't update
that column directly. This covers email sign-up and Sign in with Apple the same way (the Apple flow
can't otherwise tell sign-up from sign-in except through `isNewAccount`). It's also resumable: if
the app is closed halfway, it picks up there next time.

**Rules:** every step can be skipped in one tap. No step blocks the app. Never show onboarding
again after it's finished or skipped.

## 3. Bringing the inviter along

Goal: someone who arrived through Jon's link sees Jon first in "Find your friends", with Follow
already selected.

1. **Signed-out link tap, then sign-up** (already half-built): when onboarding exists, the friends
   step should consume `takePendingProfile()` instead of `RootNavigator` pushing the profile after
   sign-in. Show "Jon invited you" with Follow pre-selected. Continuing follows; unselecting
   doesn't. It's not a silent auto-follow: following should be the new user's choice, and it
   appears in Jon's Activity.
2. **Make the pending username survive a restart**: save it in AsyncStorage with a 24-hour expiry
   instead of in memory, so "tap link → close app → open later → sign up" still works.
3. **The fresh-install gap** (tapped link, installed from TestFlight, opened the app: the link is
   gone). Options:

   | Option | How | Tradeoffs |
   | --- | --- | --- |
   | Tap the link again (today) | The fallback page says so | Free and honest; some people won't do it. |
   | "Who invited you?" field | A search box in the friends step, or the person's @username from the page | Explicit, private, no tech; needs them to remember the name. The page could show "When you sign up, search for **@jon**". |
   | Deferred deep linking service (Branch, AppsFlyer, Adjust) | The service matches the click and the first launch | Works, but a third-party SDK, a privacy policy change, App Privacy labels, and probabilistic matching that Apple frowns on. Not for the beta. |
   | Clipboard hand-off | The page copies the link; the app reads it at first launch | The site ships no JavaScript, and iOS shows a "pasted from Safari" banner or asks permission. Feels sneaky. No. |
   | Fingerprinting (IP + device) | Match the click to the install on the server | Against App Store rules (5.1.2, and ATT), and unreliable. No. |
   | App Store Smart App Banner (after launch) | `<meta name="apple-itunes-app" content="app-id=…, app-argument=https://cinebook.app/@jon">` on the page | Apple-supported, but only for App Store apps, and `app-argument` reaches the app only when it opens from the banner. Add at launch. |

   **Recommendation:** for the beta, keep "tap again", add the "search for @jon" line to the
   fallback page, and put the search in the friends step. Add the Smart App Banner at App Store
   launch. Reconsider a deferred deep linking service only if invite conversion data shows the
   gap matters.

## 4. Invites around the app

Principles: put invites where the empty space is (show them when they help), never interrupt a
flow, and never use badges, push notifications or repeat nags. Each prompt that can be dismissed
stays dismissed (a flag in AsyncStorage per prompt).

| Where | What | Notes |
| --- | --- | --- |
| Profile tab | **Share profile** (done) | Maybe an "Invite friends" row under the counts while you follow fewer than 3 people. |
| Activity tab, empty | "Invite friends" as a second button next to Find people | The best spot: the moment the app is visibly missing people. |
| Find people, no results | "Not on Cinebook yet? Invite them" → share sheet | They just searched for a specific friend who isn't there. |
| Followers / Following, empty (own) | Same invite button | |
| After the first log | A one-time card at the top of Diary: "Movies are better with friends", Invite and ✕ | Once, ever. It doesn't pop up over the log sheet. |
| After following someone with few followers | Nothing for now | Not worth it at beta scale. |

**The shared text:** "I'm logging movies on Cinebook. Follow me: https://cinebook.app/@jon". iOS
shares the URL alone (for the rich preview), so the text goes only where the sheet supports it
(Android `message`; iOS `message` plus `url` in Messages shows both, so test it). One helper,
`shareProfileLink(surface)`, so every surface shares the same way and tracks the same event.

## 5. Ways to find friends

| Method | Effort | Privacy | App Review | Verdict |
| --- | --- | --- | --- | --- |
| Share your link (done) | Done | Shares only what they choose | Nothing to review | Primary |
| Username / name search (done) | Done | Profiles are visible to everyone signed in already | Nothing | Keep, put in onboarding |
| QR code of your link | Small (a QR library, a "Show QR" sheet on Profile) | Same as the link | Nothing | Good for in person; later |
| Contacts matching | Large | You'd upload other people's phone numbers or emails, people who never agreed to anything. Hashing doesn't really protect phone numbers (they're easy to brute-force). Reveals who has an account (enumeration). Needs a privacy policy section and new App Privacy labels ("Contacts"). | Guideline 5.1.1 needs clear consent and a purpose string (`NSContactsUsageDescription`), must work fully if declined, and can't upload contacts without consent; 5.1.2 bars using them for anything else. iOS 18 lets people share only some contacts (limited access), so matches are partial anyway. | **Not now.** Cinebook doesn't collect phone numbers, so matching would only work by email. Revisit after launch, and if done, match on the server without storing what's uploaded, with rate limits. |
| Sign in with Apple / Google friend graph | n/a | | | Neither provides one. |
| Import from Letterboxd or others | Large | Their CSV export has no follows | | No |

## 6. Website changes (cinebook-site)

- **Fallback page copy** (`src/pages/Beta.tsx`): add "After you sign up, search for **@jon** to
  follow them", the fallback for the install gap.
- **Per-person preview image** (optional): a generated Open Graph image with the person's name, and
  later their avatar and recent posters. It needs `@vercel/og` (a new dependency) and an
  `api/og.ts` function. Nice but not necessary while the shared `og.png` works.
- **App Store launch**: swap `TESTFLIGHT_URL` for the App Store link, rename "Get the beta" to
  "Get Cinebook", and add the Smart App Banner meta tag with `app-argument`.
- **Android**: when there's an Android build, add `/.well-known/assetlinks.json` (package
  `app.cinebook` and its signing certificate SHA-256) and `intentFilters` with `autoVerify` in
  `app.json`. `+native-intent.tsx` already handles the path.
- **No invite codes needed**: the username is the invite code. A separate `/invite/<code>` page is
  only worth building if invites ever carry something a profile link can't (rewards, limited beta
  slots).
- **Measuring visits**: the site has no analytics by policy. If page visits matter, Vercel Web
  Analytics is cookie-free but still needs a privacy policy line. Or count `api/profile`
  invocations in Vercel's logs, which needs no change.

## 7. Database changes

New migration(s), each with RLS, policies and grants, as CLAUDE.md requires:

```sql
-- Onboarding
alter table public.profiles add column onboarded_at timestamptz;
update public.profiles set onboarded_at = created_at;  -- existing accounts skip it
-- finish_onboarding(): security definer, sets onboarded_at = now() for auth.uid() if null.
-- username_available(name text) returns boolean: for the username step's suggestion.

-- Who invited whom: one row per new account at most.
create table public.invites (
  invitee_id uuid primary key references public.profiles (id) on delete cascade,
  inviter_id uuid not null references public.profiles (id) on delete cascade,
  source text not null check (source in ('link', 'search')),
  created_at timestamptz not null default now(),
  check (invitee_id <> inviter_id)
);
-- RLS: insert only as the invitee, only within a day of the account being created
-- (record_invite(inviter_username) as a security definer function is simpler and
-- checks both); select where you're the inviter or the invitee. Grant select to
-- authenticated; no direct insert, update or delete.
```

Why a table and not `profiles.invited_by`: it keeps profiles to what people edit, cascades
cleanly when either account is deleted, and leaves room for `source`. Deleting either person
deletes the row, which `delete-account` already gets through the cascade.

Possible later use: "Jon joined from your link" in the inviter's Activity (`activity_feed` would
read `invites`), and a count of "friends you've brought" on Profile. Both are optional.

## 8. Analytics (Mixpanel)

Add to `lib/analytics.ts` and the table in `docs/analytics.md`. Never send usernames, names or the
link itself.

| Event | Properties | When |
| --- | --- | --- |
| Profile Shared | `surface`: `profile`, `activity_empty`, `find_people`, `first_log`, `onboarding` | The share sheet reports `sharedAction` |
| Invite Prompt Viewed | `surface` | An invite card or button that can be dismissed is shown (not the permanent Profile button) |
| Invite Prompt Dismissed | `surface` | ✕ on a card |
| Profile Link Opened | `found: boolean` (plus the automatic `signed_in`) | `app/u/[username].tsx` resolves |
| Join Prompt Viewed | new `action: "profile"` | The signed-out profile-link screen |
| Signed Up | add `invited: boolean` | Whether a pending inviter existed at sign-up |
| Onboarding Step Viewed | `step`: `username`, `friends` | |
| Onboarding Step Skipped | `step` | |
| Onboarding Completed | `followed_count`, `chose_username: boolean`, `skipped: boolean` | |
| User Followed | add `source`: `invite`, `onboarding`, `profile`, `list`, `activity` | Today it has no properties |

**Reports:**
- **Invite funnel:** Profile Shared → (another user) Profile Link Opened → Signed Up `invited=true`
  → User Followed `source=invite` → Valuable Action within 7 days. Mixpanel can't join the sharer
  to the invitee by itself. Count invited sign-ups per sharer from the `invites` table, or as an
  `invited_by` user property set on the invitee at sign-up (an id, not a name).
- **Onboarding:** Onboarding Step Viewed `username` → `friends` → Completed, and the share of new
  users who follow at least one person in their first session. **That number is the one to move.**
- **Prompt health:** Invite Prompt Viewed vs. Dismissed vs. Profile Shared per `surface`, to drop
  the surfaces that only annoy.

Decide whether Profile Shared counts as a Valuable Action (update the custom event in both
Mixpanel projects if so).

## 9. Suggested order

1. **Analytics for what exists** (Profile Shared, Profile Link Opened, Join Prompt Viewed
   `profile`), so there's a baseline. Small.
2. **Invite surfaces** (section 4) and the `shareProfileLink` helper. Small.
3. **Onboarding flow** with the username and friends steps, `onboarded_at`, and the AsyncStorage
   pending inviter. Medium.
4. **`invites` table** and Signed Up `invited`, User Followed `source`. Small to medium.
5. **Website**: fallback page copy now; preview image and Smart App Banner at launch.
6. **Revisit**: QR codes, contacts and deferred deep linking, based on the funnel data.

## 10. Decisions

Decided December 8, 2026:

- Username in onboarding: **optional**, prefilled from their name.
- Inviter: shown first with **Follow pre-selected**; Done follows them, Skip doesn't.
- Tell the inviter: **yes**, a "joined Cinebook from your link" event in their Activity.
- Invite buttons: the empty Activity tab, Find people with no results, and your own empty
  Followers and Following lists. **No** first-log card.
- Contacts matching, deferred deep linking, website analytics and Valuable Action: not
  decided; nothing built for them.

The questions as first asked:

1. **Username at sign-up:** optional (as planned) or required? Required makes every account
   shareable, but adds a wall.
2. **Inviter follow:** pre-selected Follow (as planned), or a plain suggestion with nothing
   selected? Or a mutual follow (the inviter automatically follows the new person back)? That one
   needs the inviter's consent, so probably not.
3. **Tell the inviter?** Show "Jon joined from your link" in their Activity, or keep invites
   invisible?
4. **Contacts matching:** rule it out for now, or keep it on the table for after launch?
5. **First-log card:** is one post-milestone prompt acceptable, or should invites appear only in
   empty states?
6. **Deferred deep linking:** is "tap the link again" acceptable through App Store launch, or
   should the Smart App Banner and a service be budgeted for then?
7. **Website analytics:** stay analytics-free and use Vercel function logs, or add cookie-free
   Vercel Web Analytics (and the privacy policy line) to measure link visits?
8. **Valuable Action:** should sharing your profile count?
