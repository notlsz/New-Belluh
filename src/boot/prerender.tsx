// Draws a public page to HTML, at build time, in Node (scripts/prerender.mjs runs it for every page in every language).
// The tree is the browser's own (src/boot/site.tsx), so React can take the HTML over where it stands.
import React from 'react';
import { renderToString } from 'react-dom/server';
import { I18nProvider } from '../i18n';
import { dictOf, reads, uiOf } from '../i18n/words';
import { LOCALES, OWN_LOCALES, OWN_PAGES, localeTag, pathIn, wordsId, type Locale } from '../i18n/locale';
import { loadOwn, ownTable } from '../i18n/own';
import { isRtl } from '../i18n';
import Site, { openPage } from '../site/Site';
import { metaFor, type Meta } from '../site/meta';
import { routeFor } from '../site/pages';
import { PERSONAL, PUBLIC_PAGES } from '../site/routes';
import { firstDraw } from '../lib/firstDraw';
import { fill } from '../i18n/locale';
import { priceCountry } from '../i18n/place';
import { pricesIn } from '../lib/prices';
import { Boundary } from './Boundary';

export { isRtl, LOCALES, OWN_LOCALES, OWN_PAGES, PERSONAL, PUBLIC_PAGES, localeTag, pathIn, routeFor, wordsId };

/** Every table of words by its name, to say which ones a page read */
const TABLES = new Map(Object.entries(import.meta.glob('../i18n/ui/*.ts', { eager: true, import: 'default' })).map(([file, table]) => [table, file.replace(/^.*\/|\.ts$/g, '')]));

/** `words`: the tables the page read to draw itself, and 'app' for the signed-in app's part of the dictionary */
export type Drawn = Meta & { html: string; words: string[]; faq?: { q: string; a: string }[]; plans?: { name: string; price: string; currency: string }[] };

export async function draw(page: string, locale: Locale): Promise<Drawn> {
  firstDraw.on = true;
  const first = await openPage(page, locale), d = dictOf(locale.lang, locale.country);
  reads.clear();
  const html = renderToString(<Boundary><I18nProvider locale={locale}><Site first={first} locale={locale} onApp={() => {}} /></I18nProvider></Boundary>), words = [...reads].map(t => (t === 'app' ? 'app' : TABLES.get(t) ?? '?'));
  const price = pricesIn(priceCountry(locale.lang, locale.country), locale.lang);
  const own = locale.own; if (own) await loadOwn(own); const meta = metaFor(page, { d, ui: t => (own && ownTable(t, own)) || uiOf(t, locale.lang, locale.country) });
  return {
    ...meta, html, words,
    // The home page's questions and prices, for search engines and assistants that read structured data
    ...(page === '/' ? { faq: d.faq.items.map(x => ({ q: x.q, a: fill(x.a, { apps: d.textApps, month: price.month, year: price.year }) })), plans: d.pricing.plans.slice(0, 2).map((p, i) => ({ name: p.name, price: String(i ? price.amount : 0), currency: price.currency })) } : {}),
  };
}
