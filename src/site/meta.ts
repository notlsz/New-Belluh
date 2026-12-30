// What each public page is called and what it's about, from the page's own words, in the language it's read in: for the
// browser tab, search results and shared links. The build writes these into each page's HTML (scripts/prerender.mjs);
// the browser uses the title when you move between pages.
import type { Dict } from '../i18n/en';
import type { UiTable } from '../i18n/ui';
import { legalAt, resourceAt } from './routes';
import siteMeta from '../i18n/ui/siteMeta';
import half from '../i18n/ui/half';
import ask from '../i18n/ui/ask';
import draw from '../i18n/ui/draw';
import word from '../i18n/ui/word';
import kiss from '../i18n/ui/kiss';
import day from '../i18n/ui/day';
import wedding from '../i18n/ui/wedding';
import invitePage from '../i18n/ui/invitePage';
import giftPage from '../i18n/ui/giftPage';
import aboutPage from '../i18n/ui/aboutPage';
import careersPage from '../i18n/ui/careersPage';
import companyPages from '../i18n/ui/companyPages';
import helpCenter from '../i18n/ui/helpCenter';
import legalPages from '../i18n/ui/legalPages';
import pressPage from '../i18n/ui/pressPage';
import resourcePages, { type Slug } from '../i18n/ui/resourcePages';
import notFound from '../i18n/ui/notFound';

type Words = { d: Dict; ui: <T>(table: UiTable<T>) => T };
export type Meta = { title: string; description: string };

const named = (t: string) => `${t.replace(/[.。]$/, '')} | Belluh`;
/** The first plain sentence or two, short enough for a search result, never cut inside a word */
export function brief(s: string, max = 158): string {
  const text = s.replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const ends = [...text.slice(0, max).matchAll(/[.!?。！？](?=\s|$|[^\d\s])/g)].map(m => m.index! + 1).filter(i => i > max * 0.45);
  if (ends.length) return text.slice(0, ends[ends.length - 1]);
  const cut = text.slice(0, max - 1), at = cut.lastIndexOf(' ');
  return `${at > max * 0.6 ? cut.slice(0, at) : cut}…`.replace(/[,;:、，]…$/, '…');
}
const plain = (s: string, links: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_m, k) => links[k] ?? '');

export function metaFor(page: string, { d, ui }: Words): Meta {
  // First, because the game has pages in languages that have none of the words below (src/i18n/own)
  if (page === '/day') { const A = ui(day); return { title: A.docTitle, description: A.docLine }; }
  if (page === '/wedding') { const A = ui(wedding); return { title: A.docTitle, description: A.docLine }; }
  if (page === '/kiss') { const A = ui(kiss); return { title: A.docTitle, description: A.docLine }; }
  if (page === '/word') { const A = ui(word); return { title: A.docTitle, description: A.docLine }; }
  if (page === '/dare') { const A = ui(word); return { title: A.dareTitle, description: A.dareLine }; }
  const home = ui(siteMeta);
  if (page === '/') return { title: home.title, description: home.description };
  if (page === '/inside') return { title: named(d.nav.inside), description: brief(d.hero.sub) };
  if (page === '/half') { const H = ui(half); return { title: H.docTitle, description: H.docLine }; }
  if (page === '/vote') { const H = ui(half); return { title: H.voteTitle, description: H.voteLine }; }
  if (page === '/draw') { const A = ui(draw); return { title: A.docTitle, description: A.docLine }; }
  if (page === '/drawn') { const A = ui(draw); return { title: A.drawnTitle, description: A.drawnLine }; }
  if (page === '/wall') { const A = ui(draw); return { title: A.wallTitle, description: A.wallLine }; }
  if (page === '/crush') { const A = ui(ask); return { title: A.docTitle, description: A.docLine }; }
  if (page === '/quiz') { const A = ui(ask); return { title: A.linkTitle, description: A.linkLine }; }
  if (page === '/invite') { const I = ui(invitePage); return { title: I.docTitle, description: I.docLine }; }
  if (page === '/gift') { const G = ui(giftPage); return { title: G.docTitle, description: G.docLine }; }
  if (page === '/give') return { title: named(`${d.gift.title1}${/[\u3040-\u9fff]/.test(d.gift.title1) ? '' : ' '}${d.gift.title2}`), description: brief(d.gift.sub, 220) };
  if (page === '/about') { const A = ui(aboutPage); return { title: named(A.docTitle), description: brief(A.lede) }; }
  if (page === '/careers') { const C = ui(careersPage); return { title: named(C.pageTitle), description: brief(`${C.hero.title} ${C.hero.body}`) }; }
  if (page === '/careers/fellows') { const C = ui(careersPage); return { title: C.roles.fellow.title, description: brief(C.fellow.body1) }; }
  if (page === '/mission') { const C = ui(companyPages).mission; return { title: named(C.title), description: brief(`${C.todayA} ${C.todayB}`) }; }
  if (page === '/impact') { const C = ui(companyPages).impact; return { title: C.title, description: brief(`${C.heroTitle} ${C.why2}`) }; }
  if (page === '/research') { const C = ui(companyPages).research; return { title: C.title, description: brief(C.missionBody) }; }
  if (page === '/faq') { const H = ui(helpCenter); return { title: named(H.docTitle), description: brief(d.faq.items[2].a) }; }
  if (page === '/press') { const P = ui(pressPage); return { title: named(P.docTitle), description: brief(P.about) }; }
  const slug = resourceAt(page) as Slug | null;
  if (slug) { const R = ui(resourcePages).docs[slug]; return { title: named(R.eyebrow), description: brief(R.lede) }; }
  const legal = legalAt(page);
  if (legal) {
    const L = ui(legalPages), first = (items: unknown[]) => plain(String(items.find(x => typeof x === 'string') ?? ''), L.links);
    if (legal === 'privacy' || legal === 'terms') return { title: named(L.titles[legal]), description: legal === 'privacy' ? brief(d.faq.items[0].a) : home.description };
    if (legal === 'security') return { title: named(L.security.title), description: brief(L.security.lede) };
    const doc = legal === 'cookies' ? L.cookies : L.health;
    return { title: named(doc.title), description: brief(first(doc.intro)) };
  }
  const N = ui(notFound);
  return { title: named(N.title), description: N.sub };
}
