# Testing Activity

Needs the `20261224120000_activity_reviews_sittings.sql` and
`20261224130000_activity_follower_groups.sql` migrations and two accounts, where A follows B
(four for the followers). Pull A's Activity down to refresh after each step.

## Watchlist adds

1. B adds one movie: "B saved <movie>", with its poster. Tapping it opens the movie.
2. B adds two more within the hour: the row becomes "B saved 3 movies", with 3 posters
   overlapping, the newest in front. Tapping it opens B's watchlist, newest first.
3. B adds more: the count goes up, and still 3 posters show.
4. B adds another over an hour after the last: a new row of its own.
5. B removes a movie, or logs it: the count goes down.

## New followers

1. B follows A: "B followed you". Tapping it opens B's profile.
2. C follows A within a day: "C and B followed you", with B's avatar on the right. Tapping it
   opens A's Followers, newest first.
3. D follows A too: "D and 2 others followed you", with C's and B's avatars overlapping.
4. Someone A follows follows somebody else: always a row of its own.
5. D unfollows A: they're gone from the row.

## Reviews

1. B logs a movie with a short review: it shows under the rating, with a line down its left
   side. Tapping the row opens the log's page.
2. B logs one with a long review: 4 lines show, ending in "…", and the log's page has it all.
3. B logs one without a review: no line, and the row is as tall as the others.
