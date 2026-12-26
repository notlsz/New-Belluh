// Opens a public page: takes over the HTML that arrived with it, and keeps the app ready behind it.
import React, { useEffect } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { I18nProvider } from '../i18n';
import { splitPath, wordsId } from '../i18n/locale';
import Site, { openPage } from '../site/Site';
import { firstDraw } from '../lib/firstDraw';
import { canStore } from '../lib/consent';
import { Boundary } from './Boundary';

/** Everything on the page answers now: whatever was tapped too early gets its turn (head.ts) */
const Up: React.FC = () => { useEffect(() => { const t = setTimeout(() => (window as { belluhUp?: () => void }).belluhUp?.(), 0); return () => clearTimeout(t); }, []); return null; };

const idle = (f: () => void, ms: number) => ('requestIdleCallback' in window ? window.requestIdleCallback(f, { timeout: ms }) : setTimeout(f, 200));

export async function startSite(el: HTMLElement): Promise<void> {
  const { locale, page, prefixed } = splitPath(window.location.pathname);
  const first = await openPage(page, locale);
  let root: Root;
  const openApp = () => {
    document.documentElement.dataset.boot = 'app'; // the splash, until the app has drawn
    // Someone who starts from the Japanese page carries on in Japanese
    if (prefixed && !locale.own && canStore('preferences')) { try { localStorage.setItem('belluh_lang', locale.lang); } catch { /* storage off */ } }
    void import('./app').then(m => { root.unmount(); extras.unmount(); return m.startApp(el); }).catch(() => window.location.reload());
  };
  // No Suspense around the page: React takes over what's inside one in a second pass, and anything that changes in
  // between (the reader's country) makes it draw the whole page once more for nothing. Everything here is loaded.
  const tree = <Boundary><I18nProvider locale={locale}><Site first={first} locale={locale} onApp={openApp} /><Up /></I18nProvider></Boundary>;
  // The HTML is this very page in this very language: React takes it over where it stands. Anything else is drawn new.
  if (el.dataset.page === `${locale.own ?? wordsId(locale.lang, locale.country)}:${page}` && el.firstElementChild) {
    firstDraw.on = true;
    // A page that isn't what the build drew is drawn again from nothing: slower, and always a mistake in a component's
    // first drawing (src/lib/firstDraw.ts). The check of every page (docs/front-door.md) fails on this message.
    root = hydrateRoot(el, tree, { onRecoverableError: e => console.warn('belluh: page drawn again', e) });
  } else {
    el.replaceChildren();
    root = createRoot(el);
    root.render(tree);
  }

  const over = document.body.appendChild(document.createElement('div')), extras = createRoot(over);
  idle(() => { void import('./Extras').then(({ default: Extras }) => extras.render(<Boundary><I18nProvider locale={locale}><Extras /></I18nProvider></Boundary>)); }, 2500);

  // The app is fetched ahead once they show interest, so Start free opens at once. Not on a metered or very slow line.
  const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (net?.saveData || /2g/.test(net?.effectiveType ?? '')) return;
  const ready = () => { off(); idle(() => { void import('./app').then(m => m.warm(locale.lang, locale.country)).catch(() => {}); }, 3000); };
  const off = () => { removeEventListener('scroll', ready); removeEventListener('pointerdown', ready); removeEventListener('keydown', ready); };
  // Somebody they love sent them this link: that's interest enough, and one tap lets them in
  if (page === '/invite') { ready(); return; }
  addEventListener('scroll', ready, { passive: true }); addEventListener('pointerdown', ready); addEventListener('keydown', ready);
}
