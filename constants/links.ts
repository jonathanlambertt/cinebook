/**
 * Links to people's profiles on the website (cinebook-site), which open the
 * app when it's installed (a universal link: `ios.associatedDomains` in
 * app.json, and the site's /.well-known/apple-app-site-association), and
 * otherwise show a page that links to the beta. `app/+native-intent.tsx` turns
 * them into the app's `/u/[username]` route.
 */
export const SITE_HOST = "cinebook.app";
export const SITE_URL = `https://${SITE_HOST}`;

/** Someone's profile link, e.g. https://cinebook.app/@jon. */
export function profileUrl(username: string): string {
  return `${SITE_URL}/@${username}`;
}

/** Where people write to us: Settings' Contact us, and the site's support page. */
export const SUPPORT_EMAIL = "support@cinebook.app";
