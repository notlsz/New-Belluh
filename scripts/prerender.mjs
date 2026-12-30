// Writes belluh.com's public pages as finished HTML, one address per page and language (belluh.com/ja/about), after
// `vite build`. A visitor sees the page as soon as its HTML arrives, before any script; search engines and assistants
// that never run scripts can read it in every language; and none of it needs a server.
//
// Into dist/ go:
//   index.html, about.html, ja/index.html, ja/about.html, ...   the pages, each with its own title, description, preview
//                                                               card, language links and only the files it needs
//   app.html      the app's shell: a splash, then the app (signing in and everything behind it)
//   404.html      the same shell for an address nobody has: the site draws its "not found" page there
//   sitemap.xml, robots.txt, llms.txt
//
// Run by `npm run build`. The iOS and Android apps are built with `vite build` alone and don't need any of this.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';
import { build as bundle } from 'esbuild';
import { stylesheet } from './first-css.mjs';
import { groupOf } from './words.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), dist = join(root, 'dist'), work = join(root, 'node_modules/.belluh-prerender');
/** Where the site is reached: the addresses in shared links' previews, the sitemap and the canonical tags. belluh.com unless the host says otherwise
 *  (docs/hosting.md): a preview whose picture is at an address that doesn't answer shows no picture. */
const SITE = (process.env.SITE_URL ?? 'https://belluh.com').replace(/\/$/, '');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const template = readFileSync(join(dist, 'index.html'), 'utf8');
const chunks = JSON.parse(readFileSync(join(dist, '.vite/chunks.json'), 'utf8')); // from vite.config.ts, chunkMap
rmSync(join(dist, '.vite'), { recursive: true });

// The pages, drawn with every language at hand (scripts/words.mjs only splits the browser's build)
await build({ root, configFile: join(root, 'vite.config.ts'), logLevel: 'warn', build: { ssr: 'src/boot/prerender.tsx', outDir: work, emptyOutDir: true, copyPublicDir: false, rollupOptions: { output: { entryFileNames: 'prerender.mjs' } } } });
const { draw, isRtl, LOCALES, OWN_LOCALES, OWN_PAGES, PERSONAL, PUBLIC_PAGES, localeTag, pathIn, routeFor, wordsId } = await import(pathToFileURL(join(work, 'prerender.mjs')).href);

// The first thing in every page's head: which language, and is this the app (src/boot/head.ts)
const head = (await bundle({ entryPoints: [join(root, 'src/boot/head.ts')], bundle: true, minify: true, format: 'iife', target: 'es2019', write: false, logLevel: 'error' })).outputFiles[0].text.trim().replace(/<\/script/gi, '<\\/script');

/** Everything a module pulls in at once: scripts and styles, itself included */
function needs(...modules) {
  const js = new Set(), css = new Set();
  const walk = file => { if (js.has(file) || !chunks.files[file]) return; js.add(file); chunks.files[file].css.forEach(c => css.add(c)); chunks.files[file].imports.forEach(walk); };
  for (const m of modules) { const file = chunks.modules[m]; if (!file) throw new Error(`prerender: no script holds ${m}`); walk(file); }
  return { js: [...js], css: [...css] };
}
const entry = needs('index.tsx'); // already in the template
const sheets = Object.fromEntries([...new Set(Object.values(chunks.files).flatMap(f => f.css))].map(c => [c, stylesheet(readFileSync(join(dist, c), 'utf8'))]));
/** The two portraits, in the size this screen will ask for (sizes: as in the page, or a phone would fetch them twice) */
const HALVES = ['her', 'him'].map(w => `<link rel="preload" as="image" type="image/avif" imagesrcset="/half/${w}-1120.avif 1120w, /half/${w}-1798.avif 1798w" imagesizes="(min-width: 1024px) min(62vw, 110vh), 125vw" fetchpriority="high">`);
/** The photo of a night out: on the front page (FIRST_SIZES in src/components/front/HeroPhoto.tsx), and on an invitation's card */
const first = sizes => [`<link rel="preload" as="image" type="image/avif" imagesrcset="/milestones/first-date.avif 928w, /milestones/first-date-1392.avif 1392w, /milestones/first-date-1856.avif 1856w" imagesizes="${sizes}" fetchpriority="high">`];
const preloads = ({ js }, fonts, pictures = []) => [
  ...fonts.map(f => `<link rel="preload" as="font" type="font/woff2" href="/fonts/${f}.woff2" crossorigin>`),
  ...pictures,
  // Low: the page is already on screen without them, so the picture and the letters come first
  ...js.filter(j => !entry.js.includes(j)).map(j => `<link rel="modulepreload" crossorigin fetchpriority="low" href="/${j}">`),
].map(x => `    ${x}`).join('\n');

const OG = { '/half': { image: '/og/half.jpg', alt: 'Half a face on blue, and a question mark on pink where the other half goes.' }, '/about': { image: '/og-supermarket.jpg', alt: 'A long supermarket aisle under bright lights, in black and white.' } };
const CJK = new Set(['ja', 'ko', 'zh']), LATIN = new Set(['nl', 'tr', 'pl', 'id', 'ms', 'vi', 'sv', 'nb', 'da', 'ro']);
/** The pages that open on a picture, and the ones in the big voice */
const PHOTO = { '/': first('(min-width: 1024px) and (min-aspect-ratio: 5/4) max(64vw, 81vh), max(100vw, 54vh)'), '/invite': first('(min-width: 1024px) 28rem, 94vw'), '/half': HALVES }, BIG = new Set([...Object.keys(PHOTO), '/inside', '/day', '/wedding', '/kiss', '/vote', '/crush', '/quiz', '/gift', '/give', '/word', '/dare']);
/** A link meant for someone is previewed with a card of its own */
const CARD = { '/invite': 'invite-', '/gift': 'gift-', '/give': 'gift-', '/vote': 'vote-', '/crush': 'crush-', '/quiz': 'quiz-', '/draw': 'draw-', '/drawn': 'drawn-', '/wall': 'wall-', '/kiss': 'kiss-', '/day': 'day-', '/wedding': 'wedding-', '/word': 'word-', '/dare': 'dare-' };
/** The letters on the first screen: Belluh's own faces for Latin scripts; Japanese, Korean and Chinese use the device's */
const fontsFor = (page, locale) => (locale.own && !LATIN.has(locale.own) ? ['belluh-display-latin'] : BIG.has(page) ? ['belluh-display-latin', 'inter-latin'] : CJK.has(locale.lang) ? [] : ['newsreader-latin', 'dm-sans-latin']).slice(0, CJK.has(locale.lang) ? 1 : 2);

function meta(page, locale, m) {
  const url = SITE + pathIn(page, locale), og = OG[page] ?? { image: `/og/${CARD[page] ?? ''}${locale.own ?? wordsId(locale.lang, locale.country)}.jpg`, alt: m.title };
  const tags = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}">`,
    // An invitation is for one person, a gift for two: they should unfurl in a chat, and not turn up in a search
    PERSONAL.includes(page) ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`,
    ...(PERSONAL.includes(page) ? [] : [...[...LOCALES, ...(OWN_PAGES.includes(page) ? OWN_LOCALES : [])].map(l => `<link rel="alternate" hreflang="${l.hreflang}" href="${SITE}${pathIn(page, l)}">`), `<link rel="alternate" hreflang="x-default" href="${SITE}${page}">`]),
    '<meta property="og:type" content="website">', '<meta property="og:site_name" content="Belluh">',
    `<meta property="og:locale" content="${locale.og}">`,
    `<meta property="og:title" content="${esc(m.title)}">`, `<meta property="og:description" content="${esc(m.description)}">`, `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${SITE}${og.image}">`, `<meta property="og:image:alt" content="${esc(og.alt)}">`, '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
    '<meta name="twitter:card" content="summary_large_image">', `<meta name="twitter:title" content="${esc(m.title)}">`, `<meta name="twitter:description" content="${esc(m.description)}">`, `<meta name="twitter:image" content="${SITE}${og.image}">`,
  ];
  if (page === '/') tags.push(`<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': `${SITE}/#org`, name: 'Belluh', url: SITE, logo: `${SITE}/icon-512.png`, email: 'elizabeth@belluh.com' },
      { '@type': 'WebSite', '@id': `${SITE}/#site`, name: 'Belluh', url: SITE, inLanguage: LOCALES.map(l => l.hreflang), publisher: { '@id': `${SITE}/#org` } },
      { '@type': 'WebApplication', name: 'Belluh', url, description: m.description, applicationCategory: 'LifestyleApplication', operatingSystem: 'Any', inLanguage: locale.hreflang, publisher: { '@id': `${SITE}/#org` },
        offers: m.plans.map(p => ({ '@type': 'Offer', name: p.name, price: p.price, priceCurrency: p.currency })) },
      { '@type': 'FAQPage', inLanguage: locale.hreflang, mainEntity: m.faq.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) },
    ],
  }).replace(/</g, '\\u003c')}</script>`);
  return tags.map(t => `    ${t}`).join('\n');
}

/** The template with a page's own head and body */
function fillIn({ lang, meta: tags = '', body = '', key = '', links = '', boot = true, attrs = '' }) {
  let html = template.replace('<html lang="en">', `<html lang="${lang}"${attrs}>`);
  html = html.replace('    <!--boot-->', () => (boot ? `    <script>${head}</script>` : '')).replace(/ {4}<!--page-->[\s\S]*?<!--\/page-->/, () => [tags, links].filter(Boolean).join('\n'));
  return html.replace('<div id="root"></div>', () => `<div id="root"${key ? ` data-page="${key}"` : ''}>${body}</div>`);
}
const save = (file, html) => { const to = join(dist, file); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, html); };

const groups = { ...groupOf(join(root, 'src/i18n')), app: 'app' };
let count = 0, bytes = 0;
for (const locale of [...LOCALES, ...OWN_LOCALES]) for (const page of locale.own ? OWN_PAGES : PUBLIC_PAGES) {
  const m = await draw(page, locale), id = locale.own ?? wordsId(locale.lang, locale.country), route = routeFor(page);
  // Words the browser wouldn't have yet would hold the whole page back, and make React draw it again now and then
  const late = m.words.filter(w => locale.own || !['front', ...route.words].includes(groups[w]));
  if (late.length) throw new Error(`prerender: ${page} reads ${late.map(w => (w === 'app' ? 'd.app' : w)).join(', ')} to draw itself, which its visitors don't have yet. Move the words to a table of the page's own (GROUPS in scripts/words.mjs).`);
  const files = needs('src/boot/site.tsx', route.file, ...(locale.own ? [`src/i18n/own/${id}.ts`] : ['front', ...route.words].map(g => `words:${g}/${id}`))), css = [...new Set([...entry.css, ...files.css])];
  let html = fillIn({ lang: locale.own ?? localeTag(locale.lang, locale.country), attrs: locale.own && isRtl(locale.own) ? ' dir="rtl"' : '', meta: meta(page, locale, m), body: m.html, key: `${id}:${page}`, links: preloads(files, fontsFor(page, locale), PHOTO[page]) });
  // The rules this page uses are in the page; the full stylesheet follows without holding the first drawing back
  const own = css.map(c => sheets[c](html)).join('');
  html = html.replace(/ *<link rel="stylesheet"[^>]*>\n?/g, '').replace('  </head>', () => `    <style>${own}</style>\n${css.map(c => `    <link rel="stylesheet" crossorigin href="/${c}" media="print" onload="this.media='all'">`).join('\n')}\n    <noscript>${css.map(c => `<link rel="stylesheet" href="/${c}">`).join('')}</noscript>\n  </head>`);
  save(`${locale.prefix}${page === '/' ? '/index' : page}.html`.slice(1), html);
  count++; bytes += html.length;
}

// The app's shell keeps the general title and card (a shared guide's link shows them) and stays out of search results
const shell = template.match(/<!--page-->([\s\S]*?)<!--\/page-->/)[1].trimEnd().replace(/^\n/, '').replaceAll('https://belluh.com', SITE) + '\n    <meta name="robots" content="noindex">';
save('app.html', fillIn({ lang: 'en', meta: shell, attrs: ' data-boot="app"', links: preloads(needs('src/boot/app.tsx'), []) }));
save('404.html', fillIn({ lang: 'en', meta: shell, links: preloads(needs('src/boot/site.tsx', 'src/pages/NotFound.tsx'), []) }));

const listed = PUBLIC_PAGES.filter(p => !PERSONAL.includes(p));
const every = p => [...LOCALES, ...(OWN_PAGES.includes(p) ? OWN_LOCALES : [])];
save('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${listed.flatMap(p => every(p).map(l =>
  `  <url><loc>${SITE}${pathIn(p, l)}</loc>${every(p).map(x => `<xhtml:link rel="alternate" hreflang="${x.hreflang}" href="${SITE}${pathIn(p, x)}"/>`).join('')}</url>`)).join('\n')}\n</urlset>\n`);
// (Invitations and gifts say "noindex" themselves. They aren't disallowed here: some chat apps ask this file before they
// draw a link's preview, and that picture is half of what's being sent.)
save('robots.txt', `# Everyone may read the public pages, assistants included. The app itself has nothing to index.\nUser-agent: *\nAllow: /\nDisallow: /login\nDisallow: /signup\nDisallow: /try\n\nSitemap: ${SITE}/sitemap.xml\n`);
const en = LOCALES[0], said = await Promise.all(listed.map(async p => [p, await draw(p, en)])), home = said[0][1];
save('llms.txt', `# Belluh\n\n> ${home.description}\n\nBelluh is a shared journal for two people in a relationship, with an AI called Bella who remembers what they write, plans dates, and reminds them both before the days that count. Entries are private until they're shared. It works in the browser and over text, in ${LOCALES.length} languages and regional versions.\n\n## Pages\n\n${said.map(([p, m]) => `- [${m.title}](${SITE}${p}): ${m.description}`).join('\n')}\n\n## Questions people ask\n\n${home.faq.map(x => `### ${x.q}\n${x.a}`).join('\n\n')}\n\n## In other languages\n\n${LOCALES.slice(1).map(l => `- ${l.hreflang}: ${SITE}${pathIn('/', l)}`).join('\n')}\n`);

console.log(`prerender: ${count} pages in ${LOCALES.length} languages, ${Math.round(bytes / count / 1024)} KB each on average; head script ${head.length} bytes`);
