// Belluh's public pages: the landing page, the invitation, the company, help and legal pages. They come as finished
// HTML in the reader's language and need no account, so none of the app is here; the app opens in their place when
// someone signs in or starts.
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { dictOf, uiOf, loadWords } from '../i18n/words';
import { loadOwn, ownTable } from '../i18n/own';
import { splitPath, type Locale } from '../i18n/locale';
import { drawRest } from '../lib/drawRest';
import { firstDraw } from '../lib/firstDraw';
import { guardPhotos } from '../lib/guardPhotos';
import { go } from '../lib/go';
import { metaFor } from './meta';
import { routeFor, type View } from './pages';
import { hasSession, PERSONAL, tidy, wantsApp } from './routes';

export type Shown = { page: string; View: View };

/** A page with what it needs to be drawn: its code and its words */
export async function openPage(address: string, locale: Locale): Promise<Shown> {
  const page = tidy(address), route = routeFor(page);
  // One of the game's own languages needs its own words and nothing of the site's
  const [m] = await Promise.all([route.load(), locale.own ? loadOwn(locale.own) : loadWords(locale.lang, locale.country, ['front', ...route.words])]);
  if (!m) return new Promise<Shown>(() => {}); // it didn't arrive, and the page is about to load itself again (src/boot/head.ts)
  return { page, View: m.default };
}

const Site: React.FC<{ first: Shown; locale: Locale; onApp: () => void }> = ({ first, locale, onApp }) => {
  const [now, setNow] = useState(first);
  const { lang, country } = useI18n();
  const asked = useRef(0);
  // (There is no layout to wait for while the build draws the page)
  (typeof window === 'undefined' ? useEffect : useLayoutEffect)(() => { firstDraw.on = false; }, []);
  useEffect(() => guardPhotos(), []);
  useEffect(() => drawRest(document.getElementById('root')!), []);

  // A new address, by a link on the page or the browser's own Back
  useEffect(() => {
    const move = () => {
      const { locale: l, page } = splitPath(window.location.pathname), mine = ++asked.current;
      if (l !== locale) { window.location.reload(); return; } // another language's page is its own document
      if (wantsApp({ path: page, search: window.location.search, hash: window.location.hash, signedIn: hasSession() })) { onApp(); return; }
      if (page === now.page) return; // a section of the same page
      openPage(page, locale).then(next => { if (mine === asked.current) { setNow(next); window.scrollTo({ top: 0 }); } }).catch(() => window.location.reload());
    };
    window.addEventListener('popstate', move);
    return () => window.removeEventListener('popstate', move);
  }, [locale, now.page, onApp]);
  useEffect(() => {
    if (now === first) return;
    const own = locale.own; document.title = metaFor(now.page, { get d() { return dictOf(lang, country); }, ui: t => (own && ownTable(t, own)) || uiOf(t, lang, country) }).title;
    const part = window.location.hash.slice(1);
    // "/inside#stories" opens at that part, as soon as it's drawn, with everything above it at its real height
    if (!part) return;
    document.documentElement.dataset.drawn = '';
    let left = 40, t = 0;
    const land = () => { const el = document.getElementById(part); if (el) el.scrollIntoView(); else if (left--) t = window.setTimeout(land, 50); };
    t = window.setTimeout(land, 0);
    return () => clearTimeout(t);
  }, [now, first, lang, country]);

  const start = useCallback((page: '/signup' | '/login' | '/try') => {
    // An invite or a gift in the address stays with them through signing up
    window.history.pushState({ from: 'site' }, '', page + (PERSONAL.includes(now.page) ? window.location.search : ''));
    onApp();
  }, [now.page, onApp]);
  const props = {
    ...routeFor(now.page).props,
    page: now.page,
    onGetStarted: () => start('/signup'), onLogin: () => start('/login'), onTry: () => start('/try'),
    onShowLegal: (t: 'tos' | 'privacy') => go(t === 'tos' ? '/terms' : '/privacy'),
    onBack: () => go('/'), onGoToAbout: () => go('/about'), onGoToCareers: () => go('/careers'),
  };
  const view = <now.View key={now.page.startsWith('/careers') ? '/careers' : now.page} {...props} />;
  return now === first ? view : <React.Suspense fallback={null}>{view}</React.Suspense>;
};

export default Site;
