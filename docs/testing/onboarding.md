# Testing onboarding and invites

A script for the steps after sign-up (`app/onboarding/`), the inviter suggestion, the
"joined from your link" Activity event and the Invite friends buttons. Do
`docs/testing/profile-links.md` first: this builds on profile links.

The Simulator build (`pnpm ios`) uses the **test** database, which has the onboarding
migration. Before a TestFlight build, push it to production with `pnpm db:push:prod`.

You need two accounts: **A** (yours, with a username) and **B** (new each time). Use
email sign-up for B with throwaway addresses such as `you+b1@example.com`. Email
confirmation is off, so they sign straight in.

## 1. Existing accounts skip it

1. Sign in as A, who existed before onboarding.
2. Expected: Search, with no onboarding. (The migration marked every earlier account done.)

## 2. A plain sign-up

1. Sign out. On the landing screen, **Get started**.
2. Expected on iOS: "Create your account" with **Continue with email**, then **Continue
   with Apple** below it, "Have an account? Sign in" and the Terms notice. (On Android: the
   email form straight away.)
3. **Continue with email**: the form asks only for email and password. "Have an account?
   Sign in" swaps to the sign-in form (email and password, then "or" and Continue with
   Apple), and Back returns to the landing screen.
4. Get started → Continue with email → sign up as B.
5. Expected: **Set up your profile** straight away (Search doesn't show first), with an
   empty Name and Username, and no back button.
6. Type the name "Test Person". After a moment, Username fills in with `test_person` (or
   `test_person` plus numbers if that's taken), and `cinebook.app/@test_person` appears
   under it. Change the name: the username follows, until you type in Username yourself.
7. Type an invalid username (`ab`): the hint changes to the rules and Continue fades. Type
   a taken one (A's): Continue says "That username is taken".
8. Type a free one → **Continue**.
9. Expected: **Find your friends**, with a back button (to the profile step), no inviter
   card, the search, Invite friends and Done.
10. Search for A's username → **Follow**. Tap A's row: A's profile opens over it, and Back
    returns.
11. **Invite friends**: the share sheet with B's link. Cancel it.
12. **Done**: Search, with nothing to go back to. Profile shows "Test Person", B's username and
    1 Following.
13. Close and reopen the app: no onboarding.

With **Continue with Apple** (iOS, signed in to an Apple Account in the Simulator's
Settings): a new Apple ID gets the same onboarding, usually with Name already filled from
Apple and a username suggested from it. Sign in → **Continue with Apple** (under "or") with an
existing account skips onboarding.

## 3. Skipping everything

1. Sign up as a new B → **Later** on the profile step → **Skip** on the friends step.
2. Expected: Search. Profile shows no name or username ("Your profile").
3. Activity is empty: **Invite friends** under "Find people to follow" says "Choose a
   username first", and **Choose username** opens Edit profile.

## 4. Closing halfway

1. Sign up as a new B. On the profile step, close the app (swipe it away).
2. Reopen: onboarding again. (If the app was closed for a while, Search may show for a
   moment before onboarding replaces it.)

Also sign up from the **join sheet**: signed out, open a movie → Watchlist → Create
account → Continue with email. After signing up: onboarding, then Search (not the movie).

## 5. Invited by a link (the inviter suggestion)

1. Sign out. Open A's link: `xcrun simctl openurl booted 'cinebook:///@<A's username>'`.
2. Expected: "A is on Cinebook". **Create account** → Continue with email → sign up as a
   new B.
3. Expected: the profile step, then **Find your friends** with A's card at the top:
   "Invited you to Cinebook" and **✓ Follow** selected.
4. **Done**.
5. Expected: B follows A (Profile → Following shows A).
6. Sign out, sign in as A → **Activity**: "B joined Cinebook from your link" and "B
   followed you". Tapping the first opens B's profile.

Variations, a new B each time:

- **Unselect** Follow on A's card, then Done: B doesn't follow A. A still sees "joined
  from your link".
- **Skip** on the friends step: B doesn't follow A, and A still sees "joined".
- Open A's link signed out, tap Back, **close the app**, reopen, then Get started and
  sign up: A's card still appears (the link is remembered on the device for a day).
- Open A's link signed out, then **sign in** as an existing account instead: no
  onboarding, and A's profile opens over Search, as before.

## 6. Invite buttons

As an account that follows no one and has no followers, with a username:

| Where | Expected |
| --- | --- |
| Activity, empty | "Find people to follow", and under it **Invite friends** → share sheet |
| Find people, search `zzzzzz` | "No one found for “zzzzzz”. Not on Cinebook yet?" and **Invite them** → share sheet |
| Profile → Followers (0) | **Invite friends** → share sheet |
| Profile → Following (0) | **Invite friends** → share sheet |
| Someone else's empty Followers | No button |

## 7. Analytics (a local build, `pnpm ios`, with the dev Mixpanel token)

Mixpanel → Events, filtered to B's user id, after section 5:

- Join Prompt Viewed `action: profile`, Profile Link Opened `found: true`
- Signed Up `method: email`, `invited: true`
- Onboarding Step Viewed `profile`, then `friends`
- User Followed `source: invite`
- Onboarding Completed `followed_count: 1`, `chose_username: true`, `skipped: false`

After section 3: Onboarding Step Skipped `profile` and `friends`, and Onboarding Completed
`skipped: true`, `followed_count: 0`. Sharing from any button: Profile Shared with that
button's `surface`.
