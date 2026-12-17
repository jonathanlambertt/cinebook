# Support runbook

How to handle what people write to support@cinebook.app about. The website's
`/support` page promises these, so keep the two in step.

## Reports

The terms promise that reports are reviewed within 24 hours. Check the `reports` table
in the production project every day, with the queries at the top of
`supabase/migrations/20261216120000_edit_logs.sql`. A report with a `log_id` is of that
log's review: `log_review` is the review as it was when reported, whatever its writer did
to it since. When something breaks the terms, remove it (edit the profile's fields in the
dashboard, or clear the review with the query there) or delete the account
(Authentication → Users), then mark the report resolved.

## Forgotten password

There's no "Forgot password?" yet, and Supabase's built-in email can't send to users,
so reset it by hand:

1. Only answer an email sent **from the account's own address**. Check it in
   Authentication → Users. If they signed up with Apple, tell them to use Continue with
   Apple instead; there's no password to reset.
2. In the production project's SQL Editor, set a temporary password (a long random
   one, e.g. from a password manager):

   ```sql
   update auth.users
   set encrypted_password = extensions.crypt('<temporary password>', extensions.gen_salt('bf'))
   where email = '<their email>';
   ```

3. Reply with the temporary password. The app has no way to change a password yet, so
   tell them it stays until password reset ships.

## Data requests

Someone may ask for a copy of their information, or for their analytics to be deleted
(the privacy policy offers both).

- **A copy**: their rows in `profiles`, `logs`, `ratings`, `watchlist`, `follows` (both
  sides), `blocks`, `reports` (the ones they made) and `invites`, exported from the SQL
  Editor as CSV.
- **Analytics**: Mixpanel events carry the Supabase user id as `$user_id` (and the
  device's anonymous id from before signing in). Delete them by that user id with
  Mixpanel's data deletion request (see Mixpanel's docs on GDPR and CCPA deletion for
  where it lives in your plan).
