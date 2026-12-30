// Every address belluh.com answers, in one place: the public pages (one address per language, written out as HTML at
// build time) and the app's own. Pure, so the build, the browser and the tests read the same list
// (tests/front-door.test.ts checks vercel.json against it).

export const RESOURCES = ['newsroom', 'stories', 'contact', 'safety-tips', 'how-belluh-works', 'nfaq', 'privacy-choices', 'accessibility'] as const;
export const LEGAL = ['privacy', 'terms', 'cookies', 'consumer-health-data', 'security'] as const;
export type LegalDoc = typeof LEGAL[number];

export const legalAt = (page: string): LegalDoc | null => LEGAL.find(r => page === `/${r}`) ?? null;
export const resourceAt = (page: string): string | null => RESOURCES.find(r => page === `/${r}`) ?? null;

/** Pages anyone can read, signed in or not. They need neither the app nor an account's connection. */
export const PUBLIC_PAGES: string[] = ['/', '/day', '/wedding', '/kiss', '/word', '/dare', '/draw', '/drawn', '/wall', '/half', '/vote', '/crush', '/quiz', '/invite', '/gift', '/give', '/inside', '/about', '/careers', '/careers/fellows', '/mission', '/impact', '/research', '/faq', '/press', ...RESOURCES.map(r => `/${r}`), ...LEGAL.map(r => `/${r}`)];

/** Pages of the app itself: signing in, and links that open something inside */
export const APP_PAGES = ['/try', '/numbers', '/login', '/signup', '/afterglow', '/locket', '/heartprint', '/passport'];
const APP_FOLDERS = [/^\/report/, /^\/we-have-been-acquired/, /^\/g\/[a-z0-9]{6,32}$/i];

/** Pages for one person, or two: they open from a link someone sent, and stay out of search results */
export const PERSONAL = ['/invite', '/gift', '/vote', '/quiz', '/drawn', '/wall', '/dare'];

/** An address without its last slash; "/index.html" is the home page */
export const tidy = (path: string): string => path.replace(/\/+$/, '').replace(/^\/index\.html$/, '') || '/';
export const isPublic = (page: string): boolean => PUBLIC_PAGES.includes(tidy(page));
/** Every address Belluh answers; anything else is a 404 */
export const knownPath = (path: string): boolean => { const p = tidy(path); return isPublic(p) || APP_PAGES.includes(p) || APP_FOLDERS.some(re => re.test(p)); };

/** A signed-in person's session is kept by Supabase under this kind of name */
export const SESSION_KEY = /^sb-[a-z0-9]+-auth-token$/;
/** Is someone signed in on this browser? (Read from storage, so it costs nothing and needs no account connection.) */
export const hasSession = (): boolean => { try { return Object.keys(localStorage).some(k => SESSION_KEY.test(k)); } catch { return false; } };

/** Does this visit need the app, or only a public page? The app is for a signed-in couple's home, for signing in, and
 *  for links that carry something only the app understands (an invite, a sign-in coming back from email or Google). */
export function wantsApp(v: { path: string; search: string; hash: string; signedIn: boolean; native?: boolean }): boolean {
  if (v.native) return true;
  const q = new URLSearchParams(v.search), h = new URLSearchParams(v.hash.replace(/^#/, ''));
  if (['tab', 'code', 'token_hash'].some(k => q.has(k)) || ['access_token', 'refresh_token'].some(k => h.has(k))) return true;
  if ([q, h].some(x => x.has('error_code') || x.has('error_description'))) return true;
  const p = tidy(v.path);
  // An invite opens inside the app for someone who's signed in; anyone else is welcomed at /invite first
  if (p === '/' || p === '/invite') return v.signedIn;
  return knownPath(p) && !isPublic(p);
}
