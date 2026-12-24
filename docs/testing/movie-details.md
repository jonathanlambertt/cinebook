# Testing the movie screen's cast

On the iOS Simulator with a local build (`pnpm ios`), against the test project, after
`pnpm functions:deploy`. Pick a movie, e.g. from Search.

## 1. Cast

1. Open the movie.
2. Expected: under Rate and Watchlist, **Cast** with the top-billed names in pills, in a
   row that starts lined up with the text above and scrolls sideways out to the screen's
   edges (up to 20 names). Scrolling it doesn't scroll the screen.
3. A movie TMDB has no cast for (an obscure one): no Cast section.
4. Signed out (**Try without an account**): the same Cast.
