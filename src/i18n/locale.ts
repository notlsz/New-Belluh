// Who the reader is and how their language is written, without any of the words: which languages Belluh speaks, the
// language and country a browser belongs to, date and number formats, and each language's own address on the site
// (belluh.com/ja/, belluh.com/es-mx/). Small on purpose: the line of script that runs before the page is drawn
// (src/boot/head.ts) is built from it. Pure, so it's unit-tested (tests/i18n.test.ts, tests/front-door.test.ts).

export type Lang = 'en' | 'ja' | 'fr' | 'it' | 'pt' | 'zh' | 'de' | 'es' | 'ko';
export type Country = 'US' | 'GB' | 'CA' | 'AU' | 'JP' | 'FR' | 'IT' | 'BR' | 'CN' | 'CH' | 'ES' | 'MX' | 'PT' | 'KR' | 'OTHER';

export const LANGS: { id: Lang; name: string }[] = [
  { id: 'en', name: 'English' }, { id: 'ja', name: '日本語' }, { id: 'fr', name: 'Français' }, { id: 'it', name: 'Italiano' },
  { id: 'pt', name: 'Português' }, { id: 'es', name: 'Español' }, { id: 'zh', name: '简体中文' }, { id: 'ko', name: '한국어' }, { id: 'de', name: 'Deutsch' },
];


/** Where Spanish is read the way Spain writes it. Everywhere else (Mexico, the United States, the rest of the Americas)
 *  nobody says "vosotros": they get Mexico's words. Bella's server has the same rule (_shared/datewords.ts). */
const SPAIN: Country[] = ['ES', 'GB', 'FR', 'IT', 'PT', 'CH'];
/** Which set of words a reader gets: their language, or their country's way of writing it */
export const wordsId = (lang: Lang, country: Country): 'es-MX' | 'pt-PT' | Lang => (lang === 'es' && !SPAIN.includes(country) ? 'es-MX' : lang === 'pt' && country === 'PT' ? 'pt-PT' : lang);

/** Languages the word of the day is played in though the rest of Belluh isn't written in them yet (docs/dont-say-it.md, src/i18n/own): /nl/word, /nl/dare, /nl/kiss and /nl/day
 *  are there, /nl/about isn't. A link somebody sends has to open in the language the two of them speak; what's behind it can wait. */
export const OWNS = ['nl', 'tr', 'pl', 'id', 'ms', 'vi', 'th', 'ar', 'he', 'sv', 'nb', 'da', 'ro', 'hi', 'bn', 'zh-TW', 'zh-HK'] as const;
export type Own = typeof OWNS[number];
export const OWN_PAGES = ['/word', '/dare', '/kiss', '/day', '/wedding'];
/** The first of a reader's languages that we have anything in: null when that's one all of Belluh is in */
export function ownOf(languages: readonly string[]): Own | null {
  for (const l of languages) {
    const [base, ...more] = l.toLowerCase().split('-'), id = ({ no: 'nb', nn: 'nb', iw: 'he', in: 'id' } as Record<string, string>)[base] ?? base;
    if (base === 'zh') return more.some(x => x === 'hk' || x === 'mo') ? 'zh-HK' : more.some(x => x === 'tw' || x === 'hant') ? 'zh-TW' : null;
    if (LANGS.some(x => x.id === base)) return null; if ((OWNS as readonly string[]).includes(id)) return id as Own;
  } return null;
}

/** The public pages have one address per language, so each can be found, shared and read before any script runs.
 *  `country` is who the page is written for until the reader's own is known; `hreflang` is what search engines call it. */
export type Locale = { prefix: string; lang: Lang; country: Country; hreflang: string; og: string; own?: Own };
// Search engines send any Spanish reader outside Spain to the page written for the Americas
export const LOCALES: Locale[] = [
  { prefix: '', lang: 'en', country: 'US', hreflang: 'en', og: 'en_US' },
  { prefix: '/ja', lang: 'ja', country: 'JP', hreflang: 'ja', og: 'ja_JP' },
  { prefix: '/ko', lang: 'ko', country: 'KR', hreflang: 'ko', og: 'ko_KR' },
  { prefix: '/zh', lang: 'zh', country: 'CN', hreflang: 'zh-Hans', og: 'zh_CN' },
  { prefix: '/fr', lang: 'fr', country: 'FR', hreflang: 'fr', og: 'fr_FR' },
  { prefix: '/it', lang: 'it', country: 'IT', hreflang: 'it', og: 'it_IT' },
  { prefix: '/de', lang: 'de', country: 'OTHER', hreflang: 'de', og: 'de_DE' },
  { prefix: '/es', lang: 'es', country: 'ES', hreflang: 'es-ES', og: 'es_ES' },
  { prefix: '/es-mx', lang: 'es', country: 'MX', hreflang: 'es', og: 'es_LA' },
  { prefix: '/pt', lang: 'pt', country: 'BR', hreflang: 'pt', og: 'pt_BR' },
  { prefix: '/pt-pt', lang: 'pt', country: 'PT', hreflang: 'pt-PT', og: 'pt_PT' },
];
const own = (id: Own): Locale => ({ prefix: `/${id.toLowerCase()}`, lang: 'en', country: 'OTHER', hreflang: id, og: id.replace('-', '_'), own: id });
export const OWN_LOCALES: Locale[] = OWNS.map(own);
/** The address a reader's language lives at */
export const localeFor = (lang: Lang, country: Country): Locale =>
  LOCALES.find(l => l.lang === lang && wordsId(l.lang, l.country) === wordsId(lang, country)) ?? LOCALES[0];
/** "/ja/about" is the page /about in Japanese; an address without a language is English */
export function splitPath(pathname: string): { locale: Locale; page: string; prefixed: boolean } {
  const m = /^(\/[a-z]{2}(?:-[a-z]{2})?)(\/.*)?$/i.exec(pathname);
  const of = (all: Locale[]) => m && all.find(l => l.prefix && l.prefix === m[1].toLowerCase()), locale = of(LOCALES) || (m && OWN_PAGES.includes((m[2] ?? '').replace(/\.html$|\/+$/, '')) ? of(OWN_LOCALES) : null);
  const page = (locale ? m![2] || '/' : pathname).replace(/\/index\.html$/, '/').replace(/(.)\/+$/, '$1') || '/';
  return { locale: locale || LOCALES[0], page, prefixed: !!locale };
}
/** The same page in a language: ('/about', ja) is /ja/about, ('/', ja) is /ja/ */
export const pathIn = (page: string, locale: Locale): string => (locale.own && !OWN_PAGES.includes(page.split('#')[0]) ? page : `${locale.prefix}${page}`) || '/';

const TZ_COUNTRY: [RegExp, Country][] = [
  [/^Europe\/Madrid$|^Atlantic\/Canary$|^Africa\/Ceuta$/, 'ES'], [/^Europe\/Lisbon$|^Atlantic\/(Madeira|Azores)$/, 'PT'],
  [/^America\/(Mexico_City|Monterrey|Cancun|Tijuana|Merida|Chihuahua|Mazatlan|Hermosillo|Matamoros|Ojinaga|Bahia_Banderas)$/, 'MX'],
  [/^Asia\/Tokyo$/, 'JP'], [/^Asia\/Seoul$/, 'KR'], [/^Europe\/Paris$/, 'FR'], [/^Europe\/Rome$/, 'IT'], [/^Europe\/Zurich$/, 'CH'], [/^Europe\/(London|Belfast)$/, 'GB'],
  [/^America\/(Sao_Paulo|Fortaleza|Recife|Bahia|Manaus|Belem)$/, 'BR'], [/^Asia\/(Shanghai|Chongqing|Harbin|Urumqi)$/, 'CN'],
  [/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal)$/, 'CA'], [/^Australia\//, 'AU'],
  [/^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota)|Pacific\/Honolulu)/, 'US'],
];

/** Where they are and what they read, from the browser. Pure, so it's unit-tested. */
export function detect(languages: readonly string[], timeZone: string): { lang: Lang; country: Country } {
  const tzCountry = TZ_COUNTRY.find(([re]) => re.test(timeZone))?.[1];
  const first = (languages[0] || 'en').toLowerCase();
  const region = (first.split('-')[1] || '').toUpperCase();
  const country: Country = tzCountry ?? (['US', 'GB', 'CA', 'AU', 'JP', 'FR', 'IT', 'BR', 'CN', 'CH', 'ES', 'MX', 'PT', 'KR'].includes(region) ? region as Country : 'OTHER');
  // The first browser language Belluh speaks wins; Chinese only when it's simplified (mainland)
  for (const l of languages.map(x => x.toLowerCase())) {
    const base = l.split('-')[0];
    if (base === 'zh') { if (!/-(tw|hk|mo|hant)/.test(l)) return { lang: 'zh', country }; continue; }
    if (base === 'en' || base === 'ja' || base === 'fr' || base === 'it' || base === 'pt' || base === 'de' || base === 'es' || base === 'ko') return { lang: base as Lang, country };
  }
  const byCountry: Partial<Record<Country, Lang>> = { JP: 'ja', FR: 'fr', IT: 'it', BR: 'pt', CN: 'zh', CH: 'de', ES: 'es', MX: 'es', PT: 'pt', KR: 'ko' };
  return { lang: byCountry[country] ?? 'en', country };
}

/** BCP 47 tag for dates and numbers: en-GB writes 30 October, de-CH writes 24.50, ja-JP writes 10月30日. Where the country
 *  isn't one we know by name, it's the country most readers of that language are in. */
export function localeTag(lang: Lang, country: Country): string {
  const c = country === 'OTHER' ? '' : country;
  const fallback: Record<Lang, string> = { en: 'en-US', ja: 'ja-JP', fr: 'fr-FR', it: 'it-IT', pt: 'pt-BR', zh: 'zh-CN', de: 'de-DE', es: 'es-ES', ko: 'ko-KR' };
  if (!c) return fallback[lang];
  const tag = `${lang}-${c}`;
  try { return Intl.DateTimeFormat.supportedLocalesOf([tag]).length ? tag : fallback[lang]; } catch { return fallback[lang]; }
}

// British, Australian and Canadian English spell some words differently
const COMMONWEALTH: [RegExp, string][] = [[/\bfavorite/g, 'favourite'], [/\bFavorite/g, 'Favourite'], [/\bcolor/g, 'colour'], [/\bcenter/g, 'centre'], [/\bpersonalized/g, 'personalised'], [/\borganiz/g, 'organis']];
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
/** American spelling to the spelling of the UK, Australia and Canada */
export function respell(v: any): any {
  if (typeof v === 'string') return COMMONWEALTH.reduce((s, [re, to]) => s.replace(re, to), v);
  if (Array.isArray(v)) return v.map(respell);
  if (isObj(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, respell(x)]));
  return v;
}

/** English everywhere it's spelled the British way */
export const isCommonwealth = (lang: Lang, country: Country) => lang === 'en' && (country === 'GB' || country === 'AU' || country === 'CA');

/** Fills {words} in a string. */
export const fill = (s: string, vars: Record<string, string | number> = {}) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

