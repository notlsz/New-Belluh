// Runs in the page's head, before anything is drawn (scripts/prerender.mjs puts it there, minified). Three quick
// decisions that would otherwise show as a flash: a signed-in couple gets the app's splash instead of the landing page,
// a visitor gets the page in their own language, and an invitation waits for the sender's name (a gift, for whoever just
// paid for it, to be looked up). And two slow ones: what's tapped before the page can answer isn't lost, and a page whose
// script didn't arrive asks for it again.
import { detect, localeFor, ownOf, pathIn, splitPath, LOCALES, OWN_LOCALES, OWN_PAGES, type Lang } from '../i18n/locale';
import { hasSession, PERSONAL, wantsApp } from '../site/routes';

(() => {
  const l = window.location, html = document.documentElement, { locale, page, prefixed } = splitPath(l.pathname), q = new URLSearchParams(l.search);
  // A release takes the files of the one before it away, and for a moment the new ones aren't everywhere yet. A page whose script doesn't arrive loads itself again: three times at most, and a little later each time.
  const again = (): boolean => { try { const [n, at] = (sessionStorage.getItem('belluh_again') ?? '0 0').split(' ').map(Number), k = Date.now() - at < 60_000 ? n : 0; if (k > 2) return false; sessionStorage.setItem('belluh_again', `${k + 1} ${Date.now()}`); setTimeout(() => l.reload(), k * 2500); return true; } catch { return false; } };
  (window as { belluhAgain?: () => boolean }).belluhAgain = again;
  addEventListener('error', e => { const x = e.target as HTMLScriptElement | null; if (x && x.tagName === 'SCRIPT' && x.type === 'module') again(); }, true);
  let saved: string | null = null;
  try { saved = localStorage.getItem('belluh_lang'); } catch { /* storage blocked */ }
  if (wantsApp({ path: page, search: l.search, hash: l.hash, signedIn: hasSession() })) { html.dataset.boot = 'app'; return; }
  // Older invite links opened the home page; belluh.com/gift, with no gift in it, meant to give one
  const giving = page === '/gift' && !q.has('g'), to = page === '/' && q.has('invite') ? '/invite' : giving ? '/give' : page, paid = to === '/gift' && q.has('s');
  if ((to === '/invite' && q.get('from')) || paid) html.dataset.named = '';
  // The two nights the word of the day was made for, while they're coming up (docs/dont-say-it.md): New Year's Eve, and the day of lovers, in Brazil in June
  const now = new Date(), day = (now.getMonth() + 1) * 100 + now.getDate(), lovers = locale.lang === 'pt' && locale.country !== 'PT' ? 612 : 214;
  if ((day >= 1218 && day <= 1231) || day === 101) html.dataset.eve = 'ny'; /* on January 1 it may be said, and half the world is still waiting */ else if (day >= lovers - 11 && day <= lovers) html.dataset.eve = 'love';
  let want = locale;
  // An address with a language in it was chosen, except on a link from someone else: that opens in the reader's language,
  // not the sender's
  if ((!prefixed || (PERSONAL.includes(to) && !paid) || (['/half', '/day'].includes(to) && l.hash.length > 30)) && !q.has('lang')) {
    let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* none */ }
    const all = navigator.languages?.length ? navigator.languages : [navigator.language || 'en'], found = detect(all, tz), chose = LOCALES.some(x => x.lang === saved);
    want = localeFor(chose ? saved as Lang : found.lang, found.country);
    // The word of the day is played in more languages than the rest of the site is written in
    const own = !chose && OWN_PAGES.includes(to) && ownOf(all); if (own) want = OWN_LOCALES.find(x => x.own === own)!;
  }
  if (want !== locale || to !== page) { l.replace(pathIn(to, want) + l.search + l.hash); return; }
  // On a slow line the page can be read a second or two before it can answer. The button tapped meanwhile shows it's been heard, and is tapped again once somebody's listening (site.tsx).
  let heard: HTMLElement | null = null; const keep = (e: Event) => { const b = (e.target as Element).closest?.('button'); if (!b) return; heard?.removeAttribute('data-heard'); heard = b; b.dataset.heard = ''; };
  addEventListener('click', keep, true);
  (window as { belluhUp?: () => void }).belluhUp = () => { removeEventListener('click', keep, true); const b = heard; heard = null; if (b) { b.removeAttribute('data-heard'); if (b.isConnected) b.click(); } };
})();
