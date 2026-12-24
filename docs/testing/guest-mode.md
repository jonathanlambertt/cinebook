# Testing guest ratings and "You might like"

Needs a local build (`pnpm ios`) on the test project, with the `tmdb` function deployed.
Sign out first.

## Guest ratings

1. **Try without an account** opens Search, with a card: 3 empty stars and "Rate 3 movies
   you've seen".
2. Open a movie. **Rate this movie** is the big button, with Log and Watchlist under it.
3. Drag the ruler: the button's label follows it, e.g. "Rate · 8".
4. Save. A toast says "Rated 8/10", the movie screen's button says the same with its
   star filled in, and Search's card says "1 of 3 rated".
5. Force quit and reopen: the rating is still there.
6. Rate two more. The 3rd opens **Save your ratings** in the rate screen's place.
7. **Not now**, then rate a 4th movie: the sheet opens again. Changing or removing one of
   the 3 still works, and removing one frees its place.
8. Sign up. "Saved your 3 ratings" shows during onboarding, and the movies' screens show
   the ratings. Do this with Apple too, on a real phone.
9. Sign out and rate a movie that account has already rated, plus a new one, then sign in
   again: the first keeps the account's rating, and the second is added.
10. Rate as a guest, then sign in with a poor connection: nothing is lost, and it finishes
    when you next open the app or come back to it.

## You might like

1. With nothing rated, logged or saved (or only ratings of 6 or less): just the popular
   movies, in one grid.
2. Rate a movie 7 or more: a strip after the first 6 popular movies, and another after the
   next 6.
3. No movie shows twice, and none is one you've rated, logged or saved.
4. Rate, log or save one of the picks and go back: it's gone from the strips.
