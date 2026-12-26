// "Happy New ████!" On December 31 the word nobody can say is in the one thing everybody wants to say. Each place with its own midnight and its own
// greeting, in three pieces: what comes before the word, the word, and what comes after it (docs/dont-say-it.md). In the order midnight gets there.
// Pure, so it's tested (tests/word.test.ts).
import { ems } from '../ems.ts';
import { endOf } from './day.ts';

export interface Greeting { /** The country, as ISO writes it: its name comes from the reader's own language */ cc: string; tz: string; /** What it's written in */ tag: string; text: [before: string, word: string, after: string] }
const g = (cc: string, tz: string, tag: string, before: string, word: string, after: string): Greeting => ({ cc, tz, tag, text: [before, word, after] });

export const GREETINGS: Greeting[] = [
  g('NZ', 'Pacific/Auckland', 'mi', 'Ngā mihi o te ', 'tau', ' hou!'),
  g('AU', 'Australia/Sydney', 'en', 'Happy New ', 'Year', '!'),
  g('JP', 'Asia/Tokyo', 'ja', 'よいお', '年', 'を！'),
  g('KR', 'Asia/Seoul', 'ko', '', '새해', ' 복 많이 받으세요!'),
  g('CN', 'Asia/Shanghai', 'zh-Hans', '新', '年', '快乐！'),
  g('TW', 'Asia/Taipei', 'zh-Hant', '新', '年', '快樂！'),
  g('HK', 'Asia/Hong_Kong', 'zh-Hant-HK', '新', '年', '快樂！'),
  g('SG', 'Asia/Singapore', 'en', 'Happy New ', 'Year', '!'),
  g('MY', 'Asia/Kuala_Lumpur', 'ms', 'Selamat ', 'Tahun', ' Baharu!'),
  g('PH', 'Asia/Manila', 'fil', 'Manigong Bagong ', 'Taon', '!'),
  g('ID', 'Asia/Jakarta', 'id', 'Selamat ', 'Tahun', ' Baru!'),
  g('TH', 'Asia/Bangkok', 'th', 'สวัสดี', 'ปี', 'ใหม่!'),
  g('VN', 'Asia/Ho_Chi_Minh', 'vi', 'Chúc mừng ', 'năm', ' mới!'),
  g('BD', 'Asia/Dhaka', 'bn', 'নতুন ', 'বছরের', ' শুভেচ্ছা!'),
  g('IN', 'Asia/Kolkata', 'hi', 'नया ', 'साल', ' मुबारक!'),
  g('AE', 'Asia/Dubai', 'ar', '', 'سنة', ' سعيدة!'),
  g('SA', 'Asia/Riyadh', 'ar', 'كل ', 'سنة', ' وأنتم بخير!'),
  g('TR', 'Europe/Istanbul', 'tr', 'Mutlu ', 'yıllar', '!'),
  g('KE', 'Africa/Nairobi', 'sw', 'Heri ya ', 'mwaka', ' mpya!'),
  g('EG', 'Africa/Cairo', 'ar', 'كل ', 'سنة', ' وإنتو طيبين!'),
  g('IL', 'Asia/Jerusalem', 'he', '', 'שנה', ' אזרחית טובה!'),
  g('GR', 'Europe/Athens', 'el', 'Καλή ', 'χρονιά', '!'),
  g('RO', 'Europe/Bucharest', 'ro', 'La mulți ', 'ani', '!'),
  g('FI', 'Europe/Helsinki', 'fi', 'Hyvää uutta ', 'vuotta', '!'),
  g('ZA', 'Africa/Johannesburg', 'en', 'Happy New ', 'Year', '!'),
  g('PL', 'Europe/Warsaw', 'pl', 'Szczęśliwego Nowego ', 'Roku', '!'),
  g('CZ', 'Europe/Prague', 'cs', 'Šťastný nový ', 'rok', '!'),
  g('HU', 'Europe/Budapest', 'hu', 'Boldog új ', 'évet', '!'),
  g('AT', 'Europe/Vienna', 'de', 'Prosit Neu', 'jahr', '!'),
  g('SE', 'Europe/Stockholm', 'sv', 'Gott nytt ', 'år', '!'),
  g('NO', 'Europe/Oslo', 'nb', 'Godt nytt ', 'år', '!'),
  g('DK', 'Europe/Copenhagen', 'da', 'Godt nyt', 'år', '!'),
  g('DE', 'Europe/Berlin', 'de', 'Frohes neues ', 'Jahr', '!'),
  g('CH', 'Europe/Zurich', 'gsw', 'Es guets neus ', 'Jahr', '!'),
  g('NL', 'Europe/Amsterdam', 'nl', 'Gelukkig nieuw', 'jaar', '!'),
  g('BE', 'Europe/Brussels', 'fr', 'Bonne ', 'année', ' !'),
  g('FR', 'Europe/Paris', 'fr', 'Bonne ', 'année', ' !'),
  g('IT', 'Europe/Rome', 'it', 'Buon ', 'anno', '!'),
  g('ES', 'Europe/Madrid', 'es', '¡Feliz ', 'Año', ' Nuevo!'),
  g('NG', 'Africa/Lagos', 'en', 'Happy New ', 'Year', '!'),
  g('PT', 'Europe/Lisbon', 'pt-PT', 'Bom ', 'ano', '!'),
  g('GB', 'Europe/London', 'en', 'Happy New ', 'Year', '!'),
  g('IE', 'Europe/Dublin', 'ga', 'Ath', 'bhliain', ' faoi mhaise!'),
  g('BR', 'America/Sao_Paulo', 'pt', 'Feliz ', 'Ano', ' Novo!'),
  g('AR', 'America/Argentina/Buenos_Aires', 'es', '¡Feliz ', 'Año', ' Nuevo!'),
  g('CL', 'America/Santiago', 'es', '¡Feliz ', 'Año', ' Nuevo!'),
  g('US', 'America/New_York', 'en', 'Happy New ', 'Year', '!'),
  g('CA', 'America/Toronto', 'fr', 'Bonne et heureuse ', 'année', ' !'),
  g('CO', 'America/Bogota', 'es', '¡Feliz ', 'año', '!'),
  g('PE', 'America/Lima', 'es', '¡Próspero ', 'Año', ' Nuevo!'),
  g('MX', 'America/Mexico_City', 'es', '¡Feliz ', 'Año', ' Nuevo!'),
];

/** A piece of a greeting, and whether it's the word */
export type Bit = [text: string, word: boolean];
const bitsOf = (s: string): Bit[] => s.split(/([\u0001][^\u0002]*[\u0002])/).filter(Boolean).map(x => (x[0] === '\u0001' ? [x.slice(1, -1), true] : [x, false]));
const marked = ({ text: [a, w, z] }: Greeting): string => `${a}\u0001${w}\u0002${z.replace(/^ (?=[!?])/, '\u00a0')}`, bare = (s: string) => ems(s.replace(/[\u0001\u0002]/g, ''));
/** The whole of it, on one line */
export const inOne = (g: Greeting): { bits: Bit[]; wide: number } => ({ bits: bitsOf(marked(g)), wide: bare(marked(g)) });
/** The lines it takes when it's set as large as a phone allows: "Happy New", and the bar under it. As wide as its longest word at least, and never broken inside one. */
export function linesIn(g: Greeting): { bits: Bit[]; wide: number }[] {
  const words = marked(g).split(' '), most = Math.max(5.6, ...words.map(bare)), out: string[] = []; for (const x of words) { const last = out[out.length - 1]; if (last !== undefined && bare(`${last} ${x}`) <= most) out[out.length - 1] = `${last} ${x}`; else out.push(x); }
  return out.map(l => ({ bits: bitsOf(l), wide: bare(l) }));
}

/** The eve that's coming, or the one that's still going on somewhere: December 31 of which year */
export function eveOf(now: number): string { const t = new Date(now - 12 * 3_600_000), y = t.getUTCFullYear(); return `${y}-12-31`; }
/** When it may be said there */
export const freeAt = (x: Greeting, eve: string): number => endOf(eve, x.tz);
/** The next place midnight gets to */
export function nextFree(eve: string, now: number): { x: Greeting; at: number } | null {
  let best: { x: Greeting; at: number } | null = null; for (const x of GREETINGS) { const at = freeAt(x, eve); if (at > now && (!best || at < best.at)) best = { x, at }; } return best;
}
const BY: Record<string, string> = { en: 'US', ja: 'JP', ko: 'KR', zh: 'CN', 'zh-TW': 'TW', 'zh-HK': 'HK', fr: 'FR', it: 'IT', de: 'DE', es: 'ES', 'es-MX': 'MX', pt: 'BR', 'pt-PT': 'PT', nl: 'NL', tr: 'TR', pl: 'PL', id: 'ID', ms: 'MY', vi: 'VN', th: 'TH', ar: 'AE', he: 'IL', sv: 'SE', nb: 'NO', da: 'DK', ro: 'RO', bn: 'BD' };
/** What somebody would say: their country's, when it's in the language they're reading, or their language's */
export function greetingFor(id: string, country?: string): Greeting {
  const theirs = GREETINGS.find(x => x.cc === country), own = GREETINGS.find(x => x.cc === (BY[id] ?? BY[id.split('-')[0]] ?? 'US')) ?? GREETINGS[1]; return theirs && theirs.tag.split('-')[0] === id.split('-')[0] ? theirs : own;
}
