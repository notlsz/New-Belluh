// What two people have outlasted (docs/day.md): how many days each thing lasted, counted the way their own days are, first and last one included. When the start
// or the end is only known to the month, it's the longest it can have been, so nobody's told they've outlasted something they haven't. The dates are in
// tests/day.test.ts, which counts them again; what each is called is in src/i18n/ui/dayThings.ts and src/i18n/own. Pure.

export interface Thing { id: string; days: number; /** The 3D emoji it falls in as */ pic: string; /** Where people know it, when that isn't everywhere */ at?: string }
/** Known everywhere, in the order dayThings.ts names them in */
export const ALL: Thing[] = [
  { id: 'tennis', days: 3, pic: '🎾' }, { id: 'milk', days: 7, pic: '🥛' }, { id: 'moon', days: 9, pic: '🚀' }, { id: 'games', days: 17, pic: '🏃' }, { id: 'feb', days: 28, pic: '📅' }, { id: 'cup', days: 39, pic: '⚽' },
  { id: 'eighty', days: 80, pic: '🗺️' }, { id: 'pumpkin', days: 120, pic: '🎃' }, { id: 'venus', days: 225, pic: '🌌' }, { id: 'sun', days: 365, pic: '☀️' }, { id: 'empire', days: 411, pic: '🏙️' }, { id: 'space', days: 439, pic: '👩‍🚀' },
  { id: 'mars', days: 687, pic: '🔴' }, { id: 'eiffel', days: 794, pic: '🗼' }, { id: 'sail', days: 1083, pic: '⛵' }, { id: 'wait', days: 1461, pic: '🏆' }, { id: 'gate', days: 1604, pic: '🌉' }, { id: 'burj', days: 2191, pic: '🌇' },
  { id: 'beatles', days: 2793, pic: '🎸' }, { id: 'pluto', days: 3464, pic: '🛰️' }, { id: 'friends', days: 3515, pic: '🛋️' }, { id: 'opera', days: 5348, pic: '🎭' }, { id: 'ipod', days: 7505, pic: '🎧' }, { id: 'wall', days: 10316, pic: '🧱' },
  { id: 'saturn', days: 10760, pic: '🪐' }, { id: 'concorde', days: 12688, pic: '✈️' }, { id: 'halley', days: 27564, pic: '☄️' },
];
/** What people know where they live */
export const HERE: Thing[] = [
  { id: 'rushmore', days: 5142, pic: '⛰️', at: 'US' }, { id: 'crossrail', days: 4758, pic: '🚇', at: 'GB' }, { id: 'bigben', days: 1911, pic: '🔔', at: 'GB' }, { id: 'cntower', days: 1237, pic: '🗼', at: 'CA' }, { id: 'harbour', days: 3158, pic: '🌉', at: 'AU' }, { id: 'rings', days: 439, pic: '💍', at: 'NZ' }, { id: 'ted', days: 1107, pic: '📺', at: 'IE' },
  { id: 'ns', days: 731, pic: '🎒', at: 'SG' }, { id: 'probinsyano', days: 2511, pic: '📺', at: 'PH' }, { id: 'kyunki', days: 3049, pic: '📺', at: 'IN' }, { id: 'hzmb', days: 3236, pic: '🌉', at: 'HK MO CN' }, { id: 'petronas', days: 2375, pic: '🏙️', at: 'MY' }, { id: 'ol3', days: 6457, pic: '⚡', at: 'FI' }, { id: 'salonica', days: 6909, pic: '🚇', at: 'GR' },
  { id: 'vasa', days: 1, pic: '⛵', at: 'SE' }, { id: 'skam', days: 642, pic: '📺', at: 'NO' }, { id: 'osloopera', days: 1929, pic: '🎭', at: 'NO' }, { id: 'matador', days: 1149, pic: '📺', at: 'DK' }, { id: 'noordzuid', days: 5571, pic: '🚇', at: 'NL' }, { id: 'belgium', days: 542, pic: '🏛️', at: 'BE' },
  { id: 'army', days: 549, pic: '🎒', at: 'KR' }, { id: 'tokyotower', days: 571, pic: '🗼', at: 'JP' }, { id: 'skytree', days: 1326, pic: '🏙️', at: 'JP' }, { id: 'nest', days: 1649, pic: '🏟️', at: 'CN' }, { id: 'uni', days: 1400, pic: '🎓', at: 'CN' }, { id: 't101', days: 1981, pic: '🏙️', at: 'TW' },
  { id: 'elphi', days: 3573, pic: '🎻', at: 'DE' }, { id: 'ber', days: 5171, pic: '✈️', at: 'DE AT CH' }, { id: 'gotthard', days: 6055, pic: '🚇', at: 'CH IT AT LI' }, { id: 'notredame', days: 2065, pic: '⛪', at: 'FR BE CH LU MC' }, { id: 'sole', days: 3061, pic: '🚗', at: 'IT' }, { id: 'cuentame', days: 8113, pic: '📺', at: 'ES' }, { id: 'expo92', days: 176, pic: '🎡', at: 'ES' }, { id: 'expo98', days: 132, pic: '🎡', at: 'PT' },
  { id: 'avenida', days: 208, pic: '📺', at: 'BR' }, { id: 'betty', days: 562, pic: '📺', at: 'CO MX PE CL AR VE EC BO UY PY CR PA GT SV HN NI DO PR' }, { id: 'bellas', days: 10956, pic: '🏛️', at: 'MX' }, { id: 'bosphorus', days: 1349, pic: '🌉', at: 'TR' }, { id: 'pkin', days: 1177, pic: '🏛️', at: 'PL' }, { id: 'suez', days: 3860, pic: '🚢', at: 'EG' }, { id: 'suramadu', days: 2122, pic: '🌉', at: 'ID' }, { id: 'landmark', days: 1322, pic: '🏙️', at: 'VN' }, { id: 'padma', days: 2769, pic: '🌉', at: 'BD' },
];

/** A few that everybody knows, for before there's a day to count from */
export const WAITING = ['🗼', '🎃', '🚀', '⚽', '🪐', '🎸', '☀️', '🏙️', '🥛'];

/** What a language calls them (src/i18n/ui/dayThings.ts) */
export interface Named { all: readonly string[]; /** id:name, with a | between them */ here: string }
const read = (s: string) => new Map(s.split('|').filter(Boolean).map(x => { const i = x.indexOf(':'); return [x.slice(0, i), x.slice(i + 1)] as const; }));
export interface Past { id: string; pic: string; days: number; name: string }
/** All of them that can be told to somebody there, in their language, the shortest first */
export const known = (place: string | null, w: Named, here = read(w.here)): Past[] => [
  ...ALL.map((t, i) => ({ ...t, name: w.all[i] ?? '' })), ...HERE.filter(t => place && t.at!.split(' ').includes(place)).map(t => ({ ...t, name: here.get(t.id) ?? '' })),
].filter(t => t.name).map(({ id, pic, days, name }) => ({ id, pic, days, name })).sort((a, b) => a.days - b.days);
/** Behind them on day n: a thing that lasted 411 days is, from day 412 on */
export const outlasted = (n: number, place: string | null, w: Named): Past[] => known(place, w).filter(t => t.days < n);
/** The next one, and in how many days */
export function nextUp(n: number, place: string | null, w: Named): { thing: Past; days: number } | null { const t = known(place, w).find(x => x.days >= n); return t ? { thing: t, days: t.days + 1 - n } : null; }
