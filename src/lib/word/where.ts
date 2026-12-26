// Which words somebody can't say and what it costs them, where they live (docs/dont-say-it.md, "At home"). English in Mumbai isn't English in Dublin: a language that's spoken in more
// than one place has a list for each of them, and a slip costs what people there would really bring each other. Pure, so it's tested (tests/word.test.ts).
import { wordsId, type Country, type Lang, type Own } from '../../i18n/locale.ts';

export type Cost = [pic: string, what: string];
export interface Reader { lang: Lang; country: Country; place: string; mine: Own | null }
const SPLIT: Record<string, Record<string, string>> = {
  en: { GB: 'en-GB', IE: 'en-IE', CA: 'en-CA', AU: 'en-AU', NZ: 'en-NZ', IN: 'en-IN', SG: 'en-SG', MY: 'en-SG', PH: 'en-PH', ZA: 'en-ZA', NG: 'en-NG' }, fr: { CA: 'fr-CA', BE: 'fr-BE', CH: 'fr-CH' }, de: { AT: 'de-AT', CH: 'de-CH' },
  es: { AR: 'es-AR', UY: 'es-AR', CO: 'es-CO', CL: 'es-CL', PE: 'es-PE' },
};
/** Where Spanish is spoken and nobody says "güey" */
const LATIN = new Set(['BO', 'CR', 'CU', 'DO', 'EC', 'GT', 'HN', 'NI', 'PA', 'PR', 'PY', 'SV', 'VE']);
/** Whose list of words it is (src/lib/word/lists), and with it whose prices */
export const listFor = ({ lang, country, place, mine }: Reader): string => mine ?? SPLIT[lang]?.[place] ?? (lang === 'es' && LATIN.has(place) ? 'es-LA' : wordsId(lang, country));

/** Between two, and at a whole table: where a language's own four (src/i18n/ui/word.ts, costs2 and costsN) aren't what it would be there. The first is what's picked before anybody picks. */
const COSTS: Record<string, { two: Cost[]; many: Cost[] }> = {
  'en-GB': { two: [['💋', 'a kiss'], ['🍵', 'a cuppa'], ['🍽️', 'the washing-up'], ['🍟', 'a portion of chips']], many: [['🎤', 'a song'], ['🪙', '50p'], ['💪', 'ten press-ups'], ['🧹', 'the tidying-up']] },
  'en-IE': { two: [['💋', 'a kiss'], ['🍵', 'a cup of tea'], ['🍽️', 'the washing-up'], ['🍦', 'a 99']], many: [['🎤', 'a party piece'], ['🪙', 'a euro'], ['💪', 'ten press-ups'], ['🧹', 'the tidying-up']] },
  'en-CA': { two: [['💋', 'a kiss'], ['☕', 'a double-double'], ['🍽️', 'the dishes'], ['🍟', 'a poutine']], many: [['🎤', 'a song'], ['🪙', 'a loonie'], ['💪', 'ten push-ups'], ['🧹', 'the cleanup']] },
  'en-AU': { two: [['💋', 'a kiss'], ['☕', 'a flat white'], ['🍽️', 'the washing-up'], ['🍨', 'a gelato']], many: [['🎤', 'a song'], ['🪙', 'two bucks'], ['💪', 'ten push-ups'], ['🥩', 'barbie duty']] },
  'en-NZ': { two: [['💋', 'a kiss'], ['☕', 'a flat white'], ['🍽️', 'the dishes'], ['🍦', 'a hokey pokey ice cream']], many: [['🎤', 'a song'], ['🪙', 'two bucks'], ['💪', 'ten press-ups'], ['🧹', 'the clean-up']] },
  'en-IN': { two: [['☕', 'a cutting chai'], ['💋', 'a kiss'], ['🥟', 'a plate of momos'], ['💆', 'a ten-minute head massage']], many: [['🎤', 'a Bollywood song'], ['🪙', 'ten rupees'], ['💪', 'ten sit-ups, holding your ears'], ['🧹', 'the cleaning up']] },
  'en-SG': { two: [['💋', 'a kiss'], ['🧋', 'a bubble tea'], ['☕', 'a kopi'], ['🍽️', 'the dishes']], many: [['🎤', 'a song'], ['🪙', 'two dollars'], ['🍢', 'the next round of satay'], ['💪', 'ten push-ups']] },
  'en-PH': { two: [['💋', 'a kiss'], ['🧋', 'a milk tea'], ['🍽️', 'the dishes'], ['💆', 'ten minutes of hilot']], many: [['🎤', 'a videoke song'], ['🪙', 'twenty pesos'], ['💪', 'ten push-ups'], ['🧹', 'the cleanup']] },
  'en-ZA': { two: [['💋', 'a kiss'], ['🍵', 'a cup of rooibos'], ['🍽️', 'the dishes'], ['🍫', 'a slab of chocolate']], many: [['🎤', 'a song'], ['🪙', 'ten rand'], ['🥩', 'braai duty'], ['🧹', 'the cleaning up']] },
  'en-NG': { two: [['💋', 'a kiss'], ['🍛', 'a plate of jollof'], ['🍢', 'a stick of suya'], ['🍽️', 'the dishes']], many: [['🎤', 'a song'], ['🎶', 'a dance in front of everybody'], ['🪙', 'two hundred naira'], ['💪', 'ten push-ups']] },
  'es-LA': { two: [['💋', 'un beso'], ['☕', 'un café'], ['🍽️', 'los platos'], ['🍦', 'un helado']], many: [['🎤', 'una canción'], ['🪙', 'una moneda'], ['💪', 'diez flexiones'], ['🧹', 'la limpieza']] },
  'es-AR': { two: [['💋', 'un beso'], ['🧉', 'unos mates'], ['🍽️', 'los platos'], ['🥐', 'las medialunas']], many: [['🎤', 'una canción'], ['🪙', 'una luca'], ['💪', 'diez flexiones'], ['🥩', 'el próximo asado']] },
  'es-CO': { two: [['💋', 'un beso'], ['☕', 'un tinto'], ['🍽️', 'la loza'], ['🥟', 'unas empanadas']], many: [['🎤', 'una canción'], ['🪙', 'dos mil pesos'], ['💪', 'diez flexiones'], ['🧹', 'el aseo']] },
  'es-CL': { two: [['💋', 'un beso'], ['☕', 'un cafecito'], ['🍽️', 'la loza'], ['🥐', 'la once']], many: [['🎤', 'una canción'], ['🪙', 'una luca'], ['💪', 'diez flexiones'], ['🧹', 'la limpieza']] },
  'es-PE': { two: [['💋', 'un beso'], ['🐟', 'un ceviche'], ['🍽️', 'los platos'], ['🍩', 'unos picarones']], many: [['🎤', 'una canción'], ['🪙', 'un sol'], ['💪', 'diez planchas'], ['🧹', 'la limpieza']] },
  'fr-CA': { two: [['💋', 'un bec'], ['☕', 'un café'], ['🍽️', 'la vaisselle'], ['🍟', 'une poutine']], many: [['🎤', 'une chanson'], ['🪙', 'une piasse'], ['💪', 'dix push-ups'], ['🧹', 'le ménage']] },
  'fr-BE': { two: [['💋', 'un bisou'], ['🍟', 'un cornet de frites'], ['🍽️', 'la vaisselle'], ['🧇', 'une gaufre']], many: [['🎤', 'une chanson'], ['🪙', 'un euro'], ['💪', 'dix pompes'], ['🧹', 'le rangement']] },
  'fr-CH': { two: [['💋', 'un bec'], ['☕', 'un renversé'], ['🍽️', 'la vaisselle'], ['🍫', 'une plaque de chocolat']], many: [['🎤', 'une chanson'], ['🪙', 'un franc'], ['🧀', 'la prochaine fondue'], ['🧹', 'le rangement']] },
  'de-AT': { two: [['💋', 'ein Busserl'], ['☕', 'eine Melange'], ['🍽️', 'den Abwasch'], ['🍰', 'ein Stück Torte']], many: [['🎤', 'ein Lied'], ['🪙', 'einen Euro'], ['💪', 'zehn Liegestütze'], ['🧹', 'das Zusammenräumen']] },
  'de-CH': { two: [['💋', 'ein Müntschi'], ['☕', 'einen Kafi'], ['🍽️', 'den Abwasch'], ['🥐', 'ein Gipfeli']], many: [['🎤', 'ein Lied'], ['🪙', 'einen Franken'], ['🧀', 'das nächste Fondue'], ['🧹', 'das Aufräumen']] },
};
export const COSTED = Object.keys(COSTS);
/** Every picture a price may come with, wherever it was picked */
export const PICS = new Set([...COSTED.flatMap(k => [...COSTS[k].two, ...COSTS[k].many].map(c => c[0])), '💋', '☕', '🧋', '🍽️', '💆', '✨', '🎤', '🪙', '💪', '🧹', '🥐', '🍫', '🍕', '🍨', '🍦', '🍷', '🍺', '🍻', '🍵', '💐', '🥞', '🥟', '🥤', '🍢', '🧇', '🍬', '🍮', '🍪', '🍩', '🍰', '🎶', '🥘', '🌮']);
export const costsOf = (list: string, own: { costs2: readonly (readonly string[])[]; costsN: readonly (readonly string[])[] }, two: boolean): Cost[] => (COSTS[list] ? COSTS[list][two ? 'two' : 'many'] : (two ? own.costs2 : own.costsN)) as Cost[];
/** What a slip costs at a table: as whoever set it picked it, in the reader's own words where they have some for the same thing */
export const costAt = (all: Cost[], at: number, picked?: Cost | null): Cost => (picked ? all.find(c => c[0] === picked[0]) ?? picked : all[at] ?? all[0]);
