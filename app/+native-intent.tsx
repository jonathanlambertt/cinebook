/**
 * Rewrites profile links (https://cinebook.app/@username) into the app's
 * `/u/[username]` route, on a cold start and while the app is running. Expo
 * Router can't name a route `@[username]` (a segment is either fixed or a
 * whole parameter), so the website's URL is translated here, in one place.
 * Every other URL passes through unchanged.
 */

/** "@" then a username, in any case, since people type links by hand. */
const PROFILE_PATH = /^\/@([A-Za-z0-9_]{1,30})\/?$/;

/** The path of a whole URL or of a bare path, without its query or hash. */
function pathOf(url: string): string {
  // React Native's URL class only partly parses URLs, so do it by hand.
  return url
    .replace(/^[a-z][a-z0-9+.-]*:\/\/[^/?#]*/i, "")
    .replace(/[?#].*$/, "");
}

export function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}): string {
  try {
    const match = PROFILE_PATH.exec(pathOf(path));
    if (match) {
      return `/u/${match[1].toLowerCase()}`;
    }
  } catch {
    // Throwing here would crash the app, so let the router decide instead.
  }
  return path;
}
