# Analytics

Cinebook sends product analytics to [Mixpanel](https://mixpanel.com), through
`lib/analytics.ts`. This is the tracking plan: what the app sends, and how each metric
is built from it.

## Projects

There are two Mixpanel projects, both in the US region:

- **Cinebook Dev**: its token goes in `.env.local`, for local builds.
- **Cinebook**: its token is in EAS's `production` environment, for TestFlight and
  App Store builds:

  ```bash
  pnpm exec eas env:set --environment production --name EXPO_PUBLIC_MIXPANEL_TOKEN --value <token> --visibility plaintext --non-interactive
  ```

Without a token, the app tracks nothing. Expo Go never sends anything either: it lacks
Mixpanel's native code, and the library's JavaScript fallback sends the screen after
signing out as the user who signed out. Test analytics in a local build (`pnpm ios`),
which behaves like TestFlight. Both projects should use **Simplified ID
Merge** (Project Settings → Identity Merge), the default for new projects.

## Who's who

Before signing up or in, Mixpanel knows a person only by an id it makes for the
device. Signing up or in calls `identify` with the Supabase user id, and Mixpanel joins
the device's earlier events to that user: that's how a funnel connects the landing
screen to signing up. Signing out calls `reset`, which starts a new anonymous id, so
two accounts on one phone are never joined.

Only the user id identifies someone. Never send an email, name, search text or review.

## Filtering out your own activity

Every event sent after `identify` carries the Supabase user id as the event property
`$user_id`, which reports call **User ID**. The app never creates Mixpanel user
profiles, so filter on that property. Once you use the production app yourself, take
your accounts out of the reports, since a handful of users makes your own activity a
large share of every number. (Local builds send to the Dev project, so only TestFlight
and App Store installs need this.)

1. Get each account's id. Yours: the **User UID** in the production Supabase project
   (Authentication → Users). A deleted account's: Mixpanel's Insights, Signed Up over
   all time, broken down by **User ID**.
2. On each report, click the global **Filter** and add **User ID is not `<id>`** for
   every account, set to match **all**. Or make a **Data View** (Growth plan and
   above) with those filters once, and every report and board uses it
   ([Mixpanel: Data Views](https://docs.mixpanel.com/docs/data-governance/data-views-and-classification)).
   Mixpanel's docs don't spell out the operator wording or whether one filter can take
   several ids, so use one filter per id if the menu doesn't offer several.
3. Check the numbers: Signed Up should fall by the accounts you excluded.

Which events can be filtered: the ones tracked after sign-in carry a User ID (Signed Up,
Signed In, Movie Logged, Movie Rated, Movie Added to Watchlist, User Followed, and so
Valuable Action). The ones before it don't (the landing and sign-up Screen Viewed events
and Join Prompt Viewed), and App Opened, Movie Searched and Movie Viewed carry it only
while signed in. So the filter can't remove your own visits from Landing bounce or from
the Main funnel's first two steps. That fades as real traffic grows. Until then, a
funnel from Signed Up to Valuable Action reads cleanly.

Deleting an account in the app doesn't delete its events from Mixpanel. To keep the
accounts used to test a release out of the reports, start the date range after that
day, or exclude their ids too.

## Events

Every event also has `signed_in` (true or false). Mixpanel adds the OS, app version
and device itself.

| Event | Properties | When |
|---|---|---|
| App Opened | | The app launches, or comes back from the background |
| Screen Viewed | `screen` | The focused screen changes. `screen` is its route: `/` (landing), `/search`, `/movie/[id]`, `/sign-up` (Get started: the email form, and Apple on iOS), `/sign-in`, `/onboarding`, `/contacts`… |
| Signed Up | `method`: `email` or `apple`, `invited` (they'd opened someone's profile link first), `from_guest` (they'd tried the app without an account on this phone first), `guest_rating_count` (how many movies they'd rated that way, 0 to 3) | An account is created |
| Signed In | `method`: `email`, `username` (the email or username field held a username) or `apple` | Someone signs in to an existing account |
| Movie Searched ★ | `source`: `search_tab` or `log`, `result_count` | A search, counted once typing pauses for a second and results load. `result_count` is the first page's, so at most 20 |
| Movie Viewed | `movie_id`, `movie_title` | A movie's screen opens and loads |
| Movie Logged ★ | `movie_id`, `rating` (null when logged without one), `is_rewatch`, `has_review` | A log is saved |
| Log Edited | `movie_id`, `rating` (after the edit, null when the log has none), `has_review` | Changes to a log are saved |
| Log Deleted | `movie_id` | A log is deleted |
| Movie Rated ★ | `movie_id`, `rating` | A rating is saved from the rate screen (logging sends only Movie Logged) |
| Guest Session Started | | "Try without an account" is tapped on the landing screen. Once per tap, so a guest who reopens the app and taps it again counts again |
| Guest Rating Made ★ | `movie_id`, `rating`, `guest_rating_count` (movies rated so far, this one included), `is_change` (it replaced their rating of the same movie) | A guest saves a rating, which stays on the phone |
| Guest Ratings Saved | `saved_count`, `already_rated_count` (left alone, since the account had rated them) | A guest's ratings reach the account they signed up or in to. They don't send Movie Rated |
| Recommendation Opened | `movie_id`, `position` (its place among the picks, across both strips, from 1) | A movie is opened from Search's "You might like" |
| Movie Added to Watchlist ★ | `movie_id` | A movie is added to the watchlist |
| User Followed ★ | `source`: `profile` (a profile's button), `list` (a row in Followers, Following or Find people), `onboarding` (a profile's button, opened during onboarding; before December 2026 also a row in onboarding's search, since removed), `contacts` (a row on the contacts screen) or `invite` (the inviter onboarding pre-selects) | Someone follows someone |
| User Reported | `reason`: `spam`, `harassment`, `hate`, `sexual`, `impersonation` or `other`, `content`: `profile` or `review` | A report of someone, or of a review of theirs, is sent (never the details they wrote, or the review) |
| User Blocked | `source`: `profile` (a profile's menu) or `report` (the button after reporting someone) | Someone blocks someone |
| User Unblocked | | Someone unblocks someone, from Blocked accounts in Settings |
| Join Prompt Viewed | `action`: `log`, `rate` (a guest tried to rate a 4th movie; before 1.4.0, any), `save_ratings` (after a guest's 3rd rating, or Save on Search), `watchlist` or `profile` (a profile link opened signed out) | Someone signed out tries something that needs an account |
| Profile Shared ★ | `surface`: `profile`, `onboarding` (Share invite link on the invite step), `contacts` (the contacts screen with no one on it), `activity_empty`, `find_people` or `followers_empty` (your empty Followers or Following) | The share sheet reports the profile link was shared. Android reports it whenever the sheet opens |
| Profile Link Opened | `found` | A profile link (`cinebook.app/@username`) opens the app and the username is looked up |
| Onboarding Step Viewed | `step`: `profile` (name and username), `friends` (Invite your friends: the inviter, contacts and the invite link) or `notifications` (only when the phone hasn't been asked about notifications) | An onboarding step opens |
| Onboarding Step Skipped | `step` | "Later" on the profile step or "Not now" on the notifications step (the invite step had a Skip until December 2026) |
| Onboarding Completed | `followed_count`, `chose_username`, `skipped` | The invite (`friends`) step ends, by Continue. `skipped` is always `false` now; it was `true` from that step's Skip, removed in December 2026. `followed_count` is everyone they follow by then. The notifications step may still follow; it sends its own events |
| Notification Permission Answered | `granted`, `source`: `onboarding`, `first_follow` (offered after the first follow outside onboarding) or `settings` | The system's notification prompt is answered |
| Notification Opened | `kind`: `follow` | A push notification is tapped |
| Contacts Permission Answered | `granted`, `limited` (only some contacts allowed, iOS 18), `source`: `onboarding` or `find_people` | The system's contacts prompt is answered, on opening the contacts screen |
| Contacts Matched | `contact_count`, `match_count`, `source` | The contacts screen checks the phone's contacts for people on Cinebook (only hashed emails are sent, and only counts are tracked) |
| Contact Invited ★ | `source` | A text with the profile link is sent to a contact from the contacts screen (Android reports it whenever Messages opens) |

Actions are tracked once the server has saved them, so failures don't count. Removing
a rating, removing from the watchlist and unfollowing aren't tracked.

★ **Valuable Action**: a custom event in Mixpanel (Lexicon → Custom Events) that
matches any of the starred events. It's what "using the product" means in the reports
below. Opening a movie's screen doesn't count. To change the definition, edit the
custom event in both projects. A new action worth counting needs adding there too.
Profile Shared and Contact Invited joined it in 1.2.0 (December 2026), so bringing a
friend in counts as using the product. Guest Rating Made joined it in 1.4.0. A custom event is worked out when a report runs,
so earlier Profile Shared events now count too, and past Valuable Action numbers can
rise a little.

## Reports

All on the "Cinebook – Core Metrics" dashboard.

1. **Daily active users**: Insights, Valuable Action, unique users, by day, broken down
   by `signed_in`. App Opened (unique users) alongside, to compare opening the app with
   using it.
2. **New user retention**: Retention, from Signed Up to Valuable Action, by day. Read
   Day 7 and Day 30. "On" counts people active on exactly that day, and "On or after"
   counts that day or any later one.
3. **Landing bounce**: Funnel, from Screen Viewed `screen = /` to Screen Viewed
   `screen ≠ /`, within 1 day. The conversion is the share who did anything else, and
   the rest bounced. Signed-in people never see the landing screen, so this measures
   new and signed-out visitors.
4. **Sign-ups**: Insights, Signed Up, total by day or week, broken down by `method`.
5. **Main funnel**: Screen Viewed `/` → Screen Viewed `/sign-up` → Signed Up → Valuable
   Action, within 7 days. Flows, starting at Screen Viewed `/`, shows the paths people
   actually take.
6. **Monthly active users**: Insights, Valuable Action, unique users, by month, filtered
   to `signed_in` = true (Movie Searched and Guest Rating Made are Valuable Actions that
   signed-out people can trigger, and they'd count as device ids). App Opened (unique users, same filter)
   alongside, to compare opening the app with using it, as in the daily report. Months
   are calendar months, so ignore the current month's bar until it ends. For a rolling
   30-day count, use Insights' rolling-window option for unique users. DAU ÷ MAU
   (stickiness) can be added once there's enough traffic: a formula of Valuable Action
   unique by day over unique by month, or Mixpanel's Stickiness report. Filter both
   sides to `signed_in` = true, since the daily report (1) breaks down by `signed_in`
   instead, and dividing a daily count that includes signed-out device ids by a monthly
   one that excludes them means nothing.

7. **Guest conversion** (1.4.0 and later): does trying the app first lead to more
   sign-ups? Three funnels, within 7 days, counting unique users:
   - Guests who rated: Guest Rating Made → Signed Up.
   - All guests: Guest Session Started → Signed Up. If this is close to the first,
     rating isn't what convinces people.
   - Never a guest: Screen Viewed `/` → Signed Up, filtered at step 2 to `from_guest` =
     false, for people who didn't do Guest Session Started.

   People choose which path they take, so a gap between them isn't proof by itself:
   also compare the sign-up rate from Screen Viewed `/` overall before and after 1.4.0.
   Guest Rating Made broken down by `guest_rating_count` shows how many reach the 3rd.

**Signup From Guest** is a custom event to make in both projects: Signed Up where
`from_guest` is true. The app doesn't send it separately, so sign-ups aren't counted
twice.

## Later

Reports left off the dashboard for now. The app still sends their events, so building
one later covers past data too.

- **Movie screen to action**: Funnels from Movie Viewed to each of Movie Logged, Movie
  Rated and Movie Added to Watchlist, within 1 day, counting unique users, broken down
  by `signed_in` at step 1 (whether they were signed in when they opened the movie).
  Each shows the share of people who opened a movie's screen and then did that action
  within a day. Don't hold `movie_id` constant: counting unique users enters each
  person once, at the first movie they open, so holding it counts only actions on that
  first movie. Worth adding once there are enough users for the rates to mean
  something.
- **Join prompts**: Insights, Join Prompt Viewed, total by day, broken down by
  `action`: how often signed-out people try to log, rate or add to the watchlist and
  hit the sign-up wall. Since 1.4.0, `rate` means a guest who used all 3 ratings.

## Invites

Profile links (`https://cinebook.app/@username`) are how people invite friends. Usernames
are never sent; `Profile Link Opened` says only whether the username exists.

- **Invite funnel**: Funnels, Profile Shared → Signed Up where `invited` is true → User
  Followed where `source` is `invite`. The first step is the sharer and the rest the
  invitee, so it can't count one person through; read it as volumes. Who invited whom is
  in the `invites` table.
- **Onboarding**: Funnels, Onboarding Step Viewed `profile` → Onboarding Step Viewed
  `friends` → Onboarding Completed. The number to move is the
  share of Onboarding Completed with `followed_count` of 1 or more.
- **Invite buttons**: Insights, Profile Shared, total, broken down by `surface`.
- **Notifications**: Insights, Notification Permission Answered, total, broken down by
  `source` and `granted`: which moment to ask works best. Notification Opened by `kind`
  shows whether they bring people back.

- **Contacts**: Funnels, Contacts Permission Answered `granted` → Contacts Matched →
  User Followed `contacts` or Contact Invited, broken down by `source`. Contacts Matched
  with `match_count` of 0 shows how often there's no one to follow yet.
