# Testing onboarding and invites

A script for the steps after sign-up (`app/onboarding/`), the inviter suggestion, the
"joined from your link" Activity event, the contacts screen and the Invite friends buttons. Do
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
2. Expected: "Create your account" on the plain background: email and password,
   Continue, then "or" and **Continue with Apple** (iOS only), "Have an account? Sign in"
   and the notice: "By continuing, you agree to our", then "Privacy Policy and Terms of
   Service." together on the next line, each opening its page. Both links are underlined,
   on iOS with a softer underline than the link text, in light and dark mode.
3. "Have an account? Sign in" swaps to the sign-in form (email or username and password,
   then "or" and Continue with Apple, and the same notice), and Back returns to the
   landing screen.
4. Get started → sign up as B with email and password.
5. Expected: **Set up your profile** straight away (Search doesn't show first), with "This
   is how friends will find you.", an empty Name and Username, and no back button.
6. Type the name "Test Person". After a moment, Username fills in with `test_person` (or
   `test_person` plus numbers if that's taken), and `cinebook.app/@test_person` appears
   under it. Change the name: the username follows, until you type in Username yourself.
7. Type an invalid username (`ab`): the hint changes to the rules and Continue fades. Type
   a taken one (A's): Continue says "That username is taken".
8. Type a free one → **Continue**.
9. Expected: **Invite your friends**, with a back button (to the profile step), no Skip, "Cinebook
   is better with friends.", no inviter card, **Find friends from contacts**, **Share invite
   link** and Continue.
10. **Share invite link**: the share sheet with B's link. Cancel it.
11. **Find friends from contacts**: the contacts screen (section 6). Follow A there, then
    Back.
12. **Continue**: on a phone never asked about notifications, **Turn on notifications** ("Find
    out when friends follow you.", Turn on and Not now). Either one: Search, with nothing to
    go back to. Profile shows "Test Person", B's username and 1 Following.
13. Close and reopen the app: no onboarding.

With **Continue with Apple** (iOS, signed in to an Apple Account in the Simulator's
Settings): a new Apple ID gets the same onboarding, usually with Name already filled from
Apple and a username suggested from it. Sign in → **Continue with Apple** (under "or") with an
existing account skips onboarding.

## 3. Skipping what can be skipped

1. Sign up as a new B → **Later** on the profile step → **Continue** on the invite step (→ **Not
   now** on notifications, if it shows).
2. Expected: Search. Profile shows no name or username ("Your profile").
3. Activity is empty: **Invite friends** under "Find people to follow" says "Choose a
   username first", and **Choose username** opens Edit profile.

## 4. Closing halfway

1. Sign up as a new B. On the profile step, close the app (swipe it away).
2. Reopen: onboarding again. (If the app was closed for a while, Search may show for a
   moment before onboarding replaces it.)

Also sign up from the **join sheet**: signed out, open a movie → Watchlist → Create
account → sign up. After signing up: onboarding, then Search (not the movie).

## 5. Invited by a link (the inviter suggestion)

1. Sign out. Open A's link: `xcrun simctl openurl booted 'cinebook:///@<A's username>'`.
2. Expected: "A is on Cinebook". **Create account** → sign up as a new B.
3. Expected: the profile step, then **Invite your friends** with A's card under the text:
   "Invited you to Cinebook" and **✓ Follow** selected.
4. **Continue**.
5. Expected: B follows A (Profile → Following shows A).
6. Sign out, sign in as A → **Activity**: "B joined Cinebook from your link" and "B
   followed you". Tapping the first opens B's profile.

Variations, a new B each time:

- **Unselect** Follow on A's card, then Continue: B doesn't follow A. A still sees "joined
  from your link".
- Open A's link signed out, tap Back, **close the app**, reopen, then Get started and
  sign up: A's card still appears (the link is remembered on the device for a day).
- Open A's link signed out, then **sign in** as an existing account instead: no
  onboarding, and A's profile opens over Search, as before.

## 6. Contacts

The Simulator has sample contacts (Contacts app). Edit one and give it A's account email,
and keep one with a phone number and no email. Reset the prompt between runs with
`xcrun simctl privacy booted reset contacts app.cinebook`.

1. From onboarding's **Find friends from contacts**, or Activity → Find people → **Find
   friends from contacts** (shown until you type): the system prompt, with the text from
   `app.json`.
2. **Allow Full Access**. Expected: **On Cinebook** with A (Follow works, and tapping the row
   opens A's profile), then **Invite to Cinebook** with the other contacts that have a phone
   number, by name, each once, with its number and **Invite**.
3. **Invite**: on the Simulator, "Can't send texts". On a phone, Messages opens to that
   number with "Join me on Cinebook: https://cinebook.app/@…". Without a username: "Choose
   a username first".
4. iOS 18, reset, then **Select contacts** and pick only the one with A's email: just A, and
   **Choose more contacts** at the top, whose sheet adds more and refreshes the list.
5. Reset, then **Don't Allow**: "Allow Cinebook to see your contacts…" and **Open Settings**.
   Allow access there and come back: the list loads.
6. As A, Settings → Account: one card with **Let contacts find me** (a switch, the row as
   tall as Blocked accounts) and Blocked accounts, with no note under it. Turn the switch off. As B, the contacts screen
   no longer shows A (signing in again clears the last account's list). Turn it back on. Block B as A: A is
   gone from B's contacts list too.

## 7. Invite buttons

As an account that follows no one and has no followers, with a username:

| Where | Expected |
| --- | --- |
| Activity, empty | "Find people to follow", and under it **Invite friends** → share sheet |
| Find people, search `zzzzzz` | "No one found for “zzzzzz”. Not on Cinebook yet?" and **Invite them** → share sheet |
| Profile → Followers (0) | **Invite friends** → share sheet |
| Profile → Following (0) | **Invite friends** → share sheet |
| Someone else's empty Followers | No button |

## 8. Analytics (a local build, `pnpm ios`, with the dev Mixpanel token)

Mixpanel → Events, filtered to B's user id, after section 5:

- Join Prompt Viewed `action: profile`, Profile Link Opened `found: true`
- Signed Up `method: email`, `invited: true`
- Onboarding Step Viewed `profile`, then `friends`
- User Followed `source: invite`
- Onboarding Completed `followed_count: 1`, `chose_username: true`, `skipped: false`

After section 3: Onboarding Step Skipped `profile` (not `friends`), and Onboarding Completed
`skipped: false`, `followed_count: 0`. Sharing from any button: Profile Shared with that
button's `surface` (`onboarding` for Share invite link). After section 6: Contacts
Permission Answered (`granted`, `limited`, `source`), Contacts Matched (`contact_count`,
`match_count`), User Followed `source: contacts`, and Contact Invited when a text is sent.
