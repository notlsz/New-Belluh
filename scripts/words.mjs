// Splits Belluh's words by language for the site's build. In the code every part of the site keeps its words in one
// table with every language side by side (src/i18n/*.ts, src/i18n/ui/*.ts), which is how they're written and tested.
// Shipping it that way made every visitor download every language, so this plugin turns the tables into packs, one per
// language and part of the site, and src/i18n/words.packs.ts loads the reader's own. Development, tests and the pages
// written at build time (scripts/prerender.mjs) use the tables as they are.
import { readdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { build } from 'esbuild';

/** Which part of the site each table belongs to. Anything not named here is the signed-in app's. */
export const GROUPS = {
  front: ['site', 'hero', 'deck', 'datesLanding', 'dateCard', 'siteMeta', 'footerLinks', 'footerBubble', 'film', 'logoStrip', 'metOnApp', 'textingDemo', 'cameraRoll', 'clarityLanding', 'understood', 'quietNotice', 'science', 'receipt', 'two', 'colors', 'twist', 'forAll', 'drawFront', 'wordFront', 'kissFront', 'dayFront', 'ever'],
  invite: ['invitePage'],
  gift: ['giftPage'],
  half: ['half'],
  ask: ['ask'],
  draw: ['draw'],
  word: ['word'],
  kiss: ['kiss', 'far'],
  day: ['day', 'dayThings', 'dayMore', 'dayBook'],
  wedding: ['wedding'],
  privacy: ['privacyCenter', 'legal'],
  about: ['aboutPage'],
  careers: ['careersPage'],
  company: ['companyPages'],
  help: ['helpCenter'],
  legal: ['legalPages'],
  more: ['resourcePages', 'pressPage', 'notFound'],
};
export const LANGUAGES = [['en', 'US'], ['ja', 'JP'], ['ko', 'KR'], ['zh', 'CN'], ['fr', 'FR'], ['it', 'IT'], ['de', 'OTHER'], ['es', 'ES'], ['es', 'MX'], ['pt', 'BR'], ['pt', 'PT']];

/** Every table's name in a folder, and its part of the site */
export function groupOf(dir) {
  const names = readdirSync(join(dir, 'ui')).filter(f => f.endsWith('.ts')).map(f => basename(f, '.ts'));
  const of = Object.fromEntries(names.map(n => [n, Object.keys(GROUPS).find(g => GROUPS[g].includes(n)) ?? 'app']));
  const lost = Object.values(GROUPS).flat().filter(n => !names.includes(n));
  if (lost.length) throw new Error(`scripts/words.mjs names tables that aren't in src/i18n/ui: ${lost.join(', ')}`);
  return of;
}

/** { "front/ja": { dict, ui: { site: {...} } }, ... }, with everything missing already filled from English */
export async function packs(root) {
  const dir = join(root, 'src/i18n'), of = groupOf(dir), names = Object.keys(of);
  const entry = names.map((n, i) => `import t${i} from './ui/${n}.ts';`).join('\n')
    + `\nexport const tables = { ${names.map((n, i) => `${JSON.stringify(n)}: t${i}`).join(', ')} };`
    + `\nexport { dictFor } from './core.ts'; export { pickUi } from './ui.ts'; export { wordsId } from './locale.ts'; export { DAILY_QUESTIONS } from './questions.ts';`;
  const r = await build({ stdin: { contents: entry, resolveDir: dir, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'error' });
  const m = await import(`data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`);
  const out = {}, groups = [...Object.keys(GROUPS), 'app'];
  for (const [lang, country] of LANGUAGES) {
    const id = m.wordsId(lang, country), { app, ...front } = m.dictFor(lang, country);
    for (const g of groups) {
      out[`${g}/${id}`] = { ...(g === 'front' ? { dict: front } : g === 'app' ? { dict: app } : {}), ui: Object.fromEntries(names.filter(n => of[n] === g).map(n => [n, m.pickUi(m.tables[n], lang, country)])) };
    }
  }
  return { packs: out, of, groups, ids: LANGUAGES.map(([l, c]) => m.wordsId(l, c)), daily: m.DAILY_QUESTIONS };
}

const V = 'virtual:belluh-words';
export function words() {
  let root = process.cwd(), made;
  const get = () => (made ??= packs(root));
  return {
    name: 'belluh-words',
    apply: (config, { command }) => command === 'build' && !config.build?.ssr,
    enforce: 'pre',
    configResolved(c) { root = c.root; },
    resolveId(id) {
      return id === V || id.startsWith(`${V}/`) ? `\0${id}` : null;
    },
    async load(id) {
      const file = id.replace(/\\/g, '/').split('?')[0];
      if (file === `\0${V}`) {
        const { of, groups, ids } = await get();
        return `export const GROUP_OF = ${JSON.stringify(of)};\nexport const PACKS = {${groups.map(g => `${JSON.stringify(g)}: {${ids.map(i => `${JSON.stringify(i)}: () => import('${V}/${g}/${i}')`).join(', ')}}`).join(', ')}};`;
      }
      if (file.startsWith(`\0${V}/`)) return `export default ${JSON.stringify((await get()).packs[file.slice(V.length + 2)])};`;
      if (file.endsWith('/src/i18n/words.ts')) return `export * from './words.packs';`;
      const table = /\/src\/i18n\/ui\/([\w-]+)\.ts$/.exec(file);
      if (table) return `export default ${JSON.stringify(table[1])};`;
      // The daily questions keep their English text (answers are saved under it), without the rest of the dictionary
      if (file.endsWith('/src/i18n/questions.ts')) return `export const DAILY_QUESTIONS = ${JSON.stringify((await get()).daily)};`;
      return null;
    },
  };
}
/** Names each pack's file after what it holds (words-front-ja-<hash>.js), and keeps the tables' names together: on
 *  their own they'd be fifty files of thirty bytes */
export const wordsChunk = id => {
  if (id.startsWith(`\0${V}/`)) return `words-${id.slice(V.length + 2).replace('/', '-')}`;
  return id === `\0${V}` || /\/src\/i18n\/(ui\/[\w-]+|words(\.packs)?)\.ts$/.test(id.replace(/\\/g, '/')) ? 'words' : undefined;
};
