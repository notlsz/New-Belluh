// Runs in the page's head, before anything is drawn (scripts/prerender.mjs puts it there, minified). Three quick
// decisions that would otherwise show as a flash: a signed-in couple gets the app's splash instead of the landing page,
// a visitor gets the page in their own language, and an invitation waits for the sender's name.
import { detect, localeFor, pathIn, splitPath, LOCALES, type Lang } from '../i18n/locale';
import { hasSession, wantsApp } from '../site/routes';

(() => {
  const l = window.location, html = document.documentElement, { locale, page, prefixed } = splitPath(l.pathname), q = new URLSearchParams(l.search);
  let saved: string | null = null;
  try { saved = localStorage.getItem('belluh_lang'); } catch { /* storage blocked */ }
  if (wantsApp({ path: page, search: l.search, hash: l.hash, signedIn: hasSession() })) { html.dataset.boot = 'app'; return; }
  // Older invite links opened the home page
  const to = page === '/' && q.has('invite') ? '/invite' : page;
  if (to === '/invite' && q.get('from')) html.dataset.named = '';
  let want = locale;
  // An address with a language in it was chosen, except an invitation: that opens in the reader's language, not the sender's
  if ((!prefixed || to === '/invite') && !q.has('lang')) {
    let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* none */ }
    const found = detect(navigator.languages?.length ? navigator.languages : [navigator.language || 'en'], tz);
    want = localeFor(LOCALES.some(x => x.lang === saved) ? saved as Lang : found.lang, found.country);
  }
  if (want !== locale || to !== page) l.replace(pathIn(to, want) + l.search + l.hash);
})();
