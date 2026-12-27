// Belluh's own map of the world: what every place is called, in the languages people call it by, and five million places
// two people might go. The open map's servers are run by volunteers: some refuse the addresses Supabase calls from, the
// others are often too busy, and a couple's evening can't wait for either. So once a month scripts/map/build.py takes the
// planet as open files and keeps what's needed in blocks of our own (docs/map.md). A name becomes a point with one small
// request, what's around it with a few, anywhere in the world, and nobody is told who asked.
//
// Three tables, all gzipped blocks of JSON in files of at most 24 MB, read a block at a time:
//   names   by the folded name:  { "trastevere": [[lat, lng, country, kind, weight, name?, parent?, region?], …] }, the kind a capital when
//           the key is only a part of the name ("mission" for Mission District)
//   around  by where it is:      [name, lat, lng, country, kind, weight, parent?, region?]
//   places  by where it is:      [name, kind, lat, lng, worth, cuisine?, hours?, address?, site?, phone?, tags?, name in English?]
// fold(), shorter(), shard() and zcode() must stay the same as in build.py: tests/ownmap.test.ts holds both to one list.

import { readArea, metres, type Place } from './dates.ts';
import { sameClock, zoneAt } from './zones.ts';
import { knownAs, type Known } from './known.ts';

const env = (k: string) => { try { return (globalThis as any).Deno?.env.get(k) ?? (globalThis as any).process?.env?.[k] ?? undefined; } catch { return undefined; } };
/** Where the files are, best first. Any host that answers a request for part of a file will do. */
const BASES = () => (env('MAP_BASE') || 'https://github.com/notlsz/New-Belluh/releases/download/map').split(',').map((b: string) => b.trim().replace(/\/$/, ''));

interface Table { sizes: number[]; first: number[]; starts?: number[]; regions?: Record<string, string> }
interface Index { v: number; made: string; stamp: string; places: Table; names: Table; around: Table }
type Which = 'places' | 'names' | 'around';

// ---------- Reading a block ----------

let index: { at: number; got: Promise<Index> } | null = null;
let offsets: Partial<Record<Which, number[]>> = {};
const blocks = new Map<string, Promise<any>>();                // the last ones read, newest last
const KEEP = 48;
/** GitHub answers with a signed address that's good for a while: ask for it once, not for every block */
const straight = new Map<string, { url: string; at: number }>();

/** For the tests: forget everything read so far */
export function forget() { index = null; offsets = {}; blocks.clear(); straight.clear(); }

async function part(file: string, from: number, to: number, fetchImpl: typeof fetch): Promise<Uint8Array> {
  const bases = BASES();
  for (let go = 0; go < Math.max(3, bases.length); go++) {
    const known = straight.get(file), url = known && Date.now() - known.at < 20 * 60_000 ? known.url : `${bases[go % bases.length]}/${file}`;
    try {
      const r = await fetchImpl(url, { headers: { Range: `bytes=${from}-${to}` }, signal: AbortSignal.timeout(9000) });
      if (r.status === 206 || r.status === 200) {
        if (r.url && r.url !== url) straight.set(file, { url: r.url, at: Date.now() });
        const b = new Uint8Array(await r.arrayBuffer());
        return r.status === 206 ? b : b.slice(from, to + 1);
      }
      await r.body?.cancel();
    } catch { /* once more */ }
    straight.delete(file);
  }
  throw new Error(`map: ${file} didn't come`);
}

async function unzip(b: Uint8Array): Promise<any> {
  return JSON.parse(await new Response(new Blob([b as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
}

export function readIndex(fetchImpl: typeof fetch = fetch): Promise<Index> {
  // Every month has files of its own (the stamp in their names), and last month's stay a while: an index that's a few hours old still fits
  if (index && Date.now() - index.at < 6 * 3_600_000) return index.got;
  const got = (async () => {
    let why = '';
    for (const base of [...BASES(), BASES()[0]]) {
      try {
        const r = await fetchImpl(`${base}/index.json`, { signal: AbortSignal.timeout(9000) });
        const j = r.ok ? await r.json() as Index : (why = String(r.status), null);
        if (j?.v !== 1 || !j.places?.starts || !j.names?.sizes || !j.around?.starts) { why ||= 'not an index'; continue; }
        offsets = {}; blocks.clear();
        return j;
      } catch (e) { why = String((e as Error)?.message ?? e).slice(0, 80); }
    }
    throw new Error(`map: ${why}`);
  })();
  index = { at: Date.now(), got };
  got.catch(() => { if (index?.got === got) index = null; });
  return got;
}

const fileOf = (t: Table, i: number) => { let n = 0; while (n + 1 < t.first.length && t.first[n + 1] <= i) n++; return n; };

/** Where a block begins in its file: the lengths of the ones before it in the same file */
function offset(t: Table, which: Which, i: number): number {
  if (!offsets[which]) {
    const at: number[] = []; let o = 0, f = 0;
    t.sizes.forEach((s, k) => { if (f + 1 < t.first.length && t.first[f + 1] === k) { f++; o = 0; } at.push(o); o += s; });
    offsets[which] = at;
  }
  return offsets[which]![i];
}

/** These blocks, neighbours fetched together */
async function read(which: Which, ids: number[], fetchImpl: typeof fetch): Promise<any[]> {
  const ix = await readIndex(fetchImpl), t = ix[which], want = [...new Set(ids)].sort((a, b) => a - b), key = (i: number) => `${which}:${i}`;
  const missing = want.filter(i => !blocks.has(key(i)));
  const runs: number[][] = [];
  for (const i of missing) {
    const run = runs[runs.length - 1];
    if (run && i === run[run.length - 1] + 1 && run.length < 8 && fileOf(t, i) === fileOf(t, run[0])) run.push(i); else runs.push([i]);
  }
  for (const run of runs) {
    const file = `${which}-${ix.stamp}-${fileOf(t, run[0])}.bin`, from = offset(t, which, run[0]), last = run[run.length - 1];
    const bytes = part(file, from, offset(t, which, last) + t.sizes[last] - 1, fetchImpl);
    for (const i of run) {
      const p = bytes.then(b => unzip(b.slice(offset(t, which, i) - from, offset(t, which, i) - from + t.sizes[i])));
      p.catch(() => blocks.delete(key(i)));
      blocks.set(key(i), p);
    }
  }
  const got = await Promise.all(want.map(i => { const k = key(i), p = blocks.get(k)!; blocks.delete(k); blocks.set(k, p); return p; }));
  for (const k of blocks.keys()) { if (blocks.size <= KEEP) break; blocks.delete(k); }
  return got;
}

// ---------- The same as in build.py ----------

const LETTERS: Record<string, string> = { ß: 'ss', ı: 'i', ø: 'o', æ: 'ae', œ: 'oe', đ: 'd', ł: 'l', ð: 'd', þ: 'th', "'": '', '’': '', '‘': '', ʼ: '', '`': '', '´': '', ʻ: '' };
const ARTICLE = /^(the|le|la|les|el|los|las|il|lo|gli|der|die|das|den|al|o|os|as) (?=.)/;
const KIND_WORD = /(?<=.) (district|neighborhood|neighbourhood|area|quarter|ward|city|town|village|borough|county|viertel|kiez|mahallesi|mah|dong|gu|ku|station)$/;
const CJK_KIND = /(?<=^.{2,})(特别行政区|特別行政區|特别市|特別市|광역시|특별시|街道|地区|地區|商圈|区|區|市|町|村|镇|鎮|里|都|県|縣|府|省|駅|站|驛|구|동|시|읍|면|역)$/;

/** "Malasaña" and "malasana" are one name; so are "St. John's" and "saint johns" */
export function fold(s: string): string {
  const plain = [...s.toLowerCase()].map(c => LETTERS[c] ?? c).join('').normalize('NFKD').replace(/\p{Mn}+/gu, '').normalize('NFC');
  return plain.replace(/[^\p{L}\p{N}\p{M}]+/gu, ' ').trim().split(' ').map(w => (w === 'saint' ? 'st' : w === 'mount' ? 'mt' : w)).join(' ');
}
/** "mission district" is also "mission", "渋谷区" also "渋谷" */
export function shorter(k: string): string {
  const n = k.replace(ARTICLE, '').replace(KIND_WORD, '').replace(CJK_KIND, '');
  return n || k;
}
/** Which block of names a folded name is in */
export function shard(k: string, of = 4096): number {
  let h = 2166136261;
  for (const ch of k) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619) >>> 0;
  return h % of;
}
const cell = (v: number, span: number) => Math.min(65535, Math.max(0, Math.floor(v / span * 65536)));
const X = (lng: number) => cell(lng + 180, 360), Y = (lat: number) => cell(90 - lat, 180);
const spread = (v: number) => { v = (v | (v << 8)) & 0x00ff00ff; v = (v | (v << 4)) & 0x0f0f0f0f; v = (v | (v << 2)) & 0x33333333; return (v | (v << 1)) & 0x55555555; };
const weave = (x: number, y: number) => (spread(x) | (spread(y) << 1)) >>> 0;
/** A point as one number that keeps neighbours together */
export const zcode = (lat: number, lng: number): number => weave(X(lng), Y(lat));

/** The blocks that hold what's within so many metres of a point */
export function blocksAround(starts: number[], lat: number, lng: number, radius: number): number[] {
  const dLat = radius / 111_320, dLng = radius / (111_320 * Math.max(0.05, Math.cos(lat * Math.PI / 180)));
  const x0 = X(lng - dLng), x1 = X(lng + dLng), y0 = Y(lat + dLat), y1 = Y(lat - dLat);
  let s = 0; while (((Math.max(x1 - x0, y1 - y0)) >> s) > 5) s++;
  const at = (z: number) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= z) lo = m; else hi = m - 1; } return lo; };
  const out = new Set<number>();
  for (let cx = x0 >> s; cx <= x1 >> s; cx++) for (let cy = y0 >> s; cy <= y1 >> s; cy++) {
    const from = weave(cx << s, cy << s), to = from + 4 ** s - 1;
    for (let i = at(from), e = at(to); i <= e; i++) out.add(i);
  }
  return [...out].sort((a, b) => a - b);
}

// ---------- A name becomes a point ----------

type NameRow = [number, number, string, string, number, (string | 0)?, (string | 0)?, (string | 0)?];
/** c city, b borough, t town, s suburb, q quarter, n neighbourhood (or a station, a square, a postcode), v village, i island, r region, a state or prefecture */
export type Kind = 'c' | 'b' | 't' | 's' | 'q' | 'n' | 'v' | 'i' | 'r' | 'a';
export interface Spelled { name: string; lat: number; lng: number; country: string; kind: Kind; weight: number; parent: string | null; region: string | null; /** Found by a part of its name: "mission" for Mission District */ partly?: boolean }
export interface FoundPlace extends Spelled {
  label: string;                                           // "Mission District, San Francisco, California, US"
  /** Only the city was found, not the street or the corner that was asked for */
  rough: boolean;
}

// What people call a city when they're in it
const SHORT: Record<string, string> = {
  sf: 'san francisco', frisco: 'san francisco', nyc: 'new york', ny: 'new york', la: 'los angeles', dc: 'washington', 'washington dc': 'washington', philly: 'philadelphia', vegas: 'las vegas', nola: 'new orleans', atl: 'atlanta', pdx: 'portland', slc: 'salt lake city', chitown: 'chicago', bk: 'brooklyn',
  cdmx: 'ciudad de mexico', df: 'ciudad de mexico', caba: 'buenos aires', sp: 'sao paulo', rj: 'rio de janeiro', bh: 'belo horizonte', kl: 'kuala lumpur', hk: 'hong kong', bkk: 'bangkok', hcmc: 'ho chi minh city', saigon: 'ho chi minh city', sg: 'singapore', jkt: 'jakarta', blr: 'bengaluru', bombay: 'mumbai', jozi: 'johannesburg', bcn: 'barcelona', ldn: 'london', adam: 'amsterdam', tpe: 'taipei',
};
// Names many places share, and the one everybody means when they'd like to go there: its country, and the part of it where that matters
const MEANT: Record<string, string> = {
  bali: 'ID', lombok: 'ID', ubud: 'ID', phuket: 'TH', krabi: 'TH', 'hoi an': 'VN', kyoto: 'JP', nara: 'JP', hakone: 'JP', jeju: 'KR', maldives: 'MV', goa: 'IN', jaipur: 'IN', udaipur: 'IN', petra: 'JO', cappadocia: 'TR', marrakech: 'MA', zanzibar: 'TZ',
  amalfi: 'IT', capri: 'IT', como: 'IT', 'lake como': 'IT', tuscany: 'IT', florence: 'IT', venice: 'IT', verona: 'IT', naples: 'IT', milan: 'IT', rome: 'IT', siena: 'IT', pisa: 'IT', sorrento: 'IT', positano: 'IT', athens: 'GR', santorini: 'GR', mykonos: 'GR', crete: 'GR', rhodes: 'GR', corfu: 'GR',
  provence: 'FR', nice: 'FR', paris: 'FR', versailles: 'FR', bordeaux: 'FR', cannes: 'FR', granada: 'ES', cordoba: 'ES', valencia: 'ES', seville: 'ES', toledo: 'ES', ibiza: 'ES', mallorca: 'ES', madrid: 'ES', barcelona: 'ES', porto: 'PT', sintra: 'PT', lisbon: 'PT', madeira: 'PT', bruges: 'BE', geneva: 'CH', lucerne: 'CH', dresden: 'DE', heidelberg: 'DE',
  cornwall: 'GB', bath: 'GB', york: 'GB', oxford: 'GB', london: 'GB', edinburgh: 'GB', dublin: 'IE', killarney: 'IE', oaxaca: 'MX', tulum: 'MX', cartagena: 'CO', havana: 'CU', ipanema: 'BR.21', copacabana: 'BR.21', leblon: 'BR.21', lima: 'PE', cusco: 'PE', sydney: 'AU', melbourne: 'AU', perth: 'AU', queenstown: 'NZ',
};
const COUNTRY: Record<string, string> = { usa: 'US', us: 'US', 'u s': 'US', 'u s a': 'US', america: 'US', uk: 'GB', 'u k': 'GB', england: 'GB', scotland: 'GB', wales: 'GB', 'great britain': 'GB', korea: 'KR', 'south korea': 'KR', uae: 'AE', holland: 'NL', czechia: 'CZ', turkey: 'TR', 'hong kong': 'HK', macau: 'MO', taiwan: 'TW' };
const LANGS = ['en', 'es', 'fr', 'de', 'it', 'pt', 'ja', 'ko', 'zh', 'zh-Hant', 'ar', 'hi', 'id', 'tr', 'nl', 'pl', 'vi', 'th'];
let countries: Map<string, string> | null = null;
/** A country by its name in any of the languages the app speaks */
export function countryNamed(k: string): string | null {
  if (COUNTRY[k]) return COUNTRY[k];
  if (!countries) {
    countries = new Map();
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (const lang of LANGS) {
      let names: Intl.DisplayNames; try { names = new Intl.DisplayNames([lang], { type: 'region', fallback: 'none' }); } catch { continue; }
      // "DD" is still answered with Germany's name: only the codes in use count
      for (const a of letters) for (const b of letters) { const n = names.of(a + b); if (n && !countries.has(fold(n)) && new Intl.Locale(`und-${a}${b}`).region === a + b) countries.set(fold(n), a + b); }
    }
  }
  return countries.get(k) ?? null;
}

const spelled = (k: string, r: NameRow, sub: boolean): Spelled => ({
  name: typeof r[5] === 'string' ? r[5] : k.replace(/(^|\s)\p{L}/gu, c => c.toUpperCase()),
  lat: r[0] / 1e4, lng: r[1] / 1e4, country: r[2], kind: r[3].toLowerCase() as Kind, weight: r[4] - (sub || r[3] < 'a' ? 0.4 : 0), parent: r[6] || null, region: r[7] || null, ...(sub || r[3] < 'a' ? { partly: true } : {}),
});

const AROUND = /^(downtown|central|inner|near|around|by|in|at|close to|cerca de|cerca del|près de|autour de|nähe|bei|vicino a|perto de) (?=.)/;
const STATION = /( station|駅|站|驛|역)$/;
/** Everything on the map called this. When nothing is, everything called by a part of it. */
export async function called(text: string, fetchImpl: typeof fetch = fetch): Promise<Spelled[]> {
  const k = fold(text), known = SHORT[k] ?? k, less = shorter(known), bare = shorter(known.replace(AROUND, '')), only = known.replace(ARTICLE, '') === less;
  const many = (await readIndex(fetchImpl)).names.sizes.length, look = async (key: string): Promise<NameRow[]> => (key.length && key.length <= 60 ? (await read('names', [shard(key, many)], fetchImpl))[0][key] ?? [] : []);
  const [whole, part] = await Promise.all([look(known), less !== known ? look(less) : []]), out: Spelled[] = [];
  const add = (key: string, rows: NameRow[], sub: boolean) => {
    for (const r of rows) {
      const s = spelled(key, r, sub);
      // "성수동" and "성수면" only share their first half: neither is short for the other. "The Mission" is, and a station is where its name says.
      if (sub && r[3] < 'a' && !only && !STATION.test(known)) continue;
      if (!out.some(o => o.country === s.country && Math.abs(o.lat - s.lat) < 0.03 && Math.abs(o.lng - s.lng) < 0.04)) out.push(s);
    }
  };
  add(known, whole, false); add(less, part, true);
  if (!out.length && bare !== less) add(bare, await look(bare), true);
  return out;
}

const FINER: Record<Kind, number> = { n: 0, q: 1, s: 2, v: 3, b: 3, t: 4, c: 5, i: 6, r: 7, a: 8 };
const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => metres(a, b) / 1000;

export interface Whereabouts {
  country?: string | null; tz?: string | null; near?: { lat: number; lng: number } | null;
  /** They're saying where they live or go out, not where they'd like to go: what's near them counts for more */
  home?: boolean;
}
/** How likely somebody in this country, on this clock, or near this point, means this one */
const likely = (s: Spelled, w: Whereabouts) => s.weight - (w.country && s.country !== w.country && 'sqn'.includes(s.kind) ? 0.8 : 0) + (w.country && s.country === w.country ? (w.home ? 1.4 : 0.8) + (w.tz && sameClock(zoneAt(s.lat, s.lng, s.country), w.tz) ? (w.home ? 0.9 : 0.3) : 0) : 0) + (w.near ? Math.max(0, 1.6 - km(s, w.near) / 60) : 0);

/** The part of town everybody means by this name (known.ts), marked among what the map has, or put there when the map doesn't call anything that */
type Meant = Spelled & { known?: Known };
function andKnown(list: Spelled[], k: string): Meant[] {
  const out: Meant[] = [...list];
  knownAs(k).forEach((x, n) => {
    // The first of them is the better known one. Not the city it's in, when that has the same name.
    const at = out.reduce((a, s, i) => (s.country === x.country && !'car'.includes(s.kind) && !(s as Meant).known && km(s, x) < 3 && (a < 0 || s.weight > out[a].weight) ? i : a), -1), known = x, less = Math.min(.3, n * .02);
    // "Seongsuyeok" is the station: it's called what they called it
    if (at >= 0) out[at] = { ...out[at], ...(/(?:yeok|[ -]eki|station|[駅站驛역])$/i.test(out[at].name) ? { name: x.name } : {}), partly: undefined, weight: Math.max(out[at].weight, 5.3 - less), parent: out[at].parent ?? x.city, known };
    else out.push({ name: x.name, lat: x.lat, lng: x.lng, country: x.country, kind: 'q', weight: 5.3 - less, parent: x.city, region: null, known });
  });
  return out;
}
/** How much that says about what these two mean: everything when it's in the city they live in, little when it's far from it */
const common = (s: Meant, w: Whereabouts, list: Spelled[]) => {
  if (!s.known || s.country !== w.country) return 0;
  if (w.near) return km(s, w.near) < 120 ? 3 : .5;
  if (w.tz && !sameClock(s.known.tz, w.tz)) return w.home ? 0 : .8;
  // Fremont is a part of Seattle and a city of its own, and either may be theirs
  return !w.home && list.some(o => o.kind === 'c' && o.weight >= 5 && o.country === w.country && km(o, s) > 45 && (!w.tz || sameClock(zoneAt(o.lat, o.lng, o.country), w.tz))) ? .4 : 2.4 + (s.known.tz === w.tz ? .2 : 0);
};

interface Best { place: Spelled; sure: number }
async function best(parts: string[], w: Whereabouts, fetchImpl: typeof fetch): Promise<Best | null> {
  const lists: Meant[][] = await Promise.all(parts.map(p => called(p, fetchImpl).then(l => andKnown(l, fold(p)))));
  const folded = parts.map(fold), land = folded.map(countryNamed), [cc, part] = (parts.length === 1 && MEANT[folded[0]]?.split('.')) || [];
  let top: (Best & { v: number; at: number }) | null = null;
  for (let i = 0; i < parts.length; i++) {
    for (const s of lists[i]) {
      // At home it's only the part of their own country that counts: nobody in Florida goes out in the other Venice
      let v = likely(s, w) + common(s, w, lists[i]) + (cc === s.country && (part ? part === s.region : !w.home) ? 2 : 0), sure = 0;
      for (let j = 0; j < parts.length; j++) {
        if (j === i) continue;
        const k = folded[j], other = SHORT[k] ?? k;
        let fits = 0;
        if (land[j] && land[j] === s.country) fits = 3;
        if (s.region && (k === s.region.toLowerCase() || k === fold(region(s) ?? ''))) fits = Math.max(fits, 4);
        const its = !!s.parent && (fold(s.parent) === other || shorter(fold(s.parent)) === shorter(other));
        if (its) fits = Math.max(fits, 4.2);
        for (const c of lists[j]) {
          // A state or a prefecture holds what's in it, however far; everything else what's near
          if (c.kind === 'a') { if (c.country === s.country && c.region === s.region && s.kind !== 'a') fits = Math.max(fits, 3.6); continue; }
          const d = km(s, c), reach = c.kind === 'r' ? 60 : c.kind === 'i' ? 80 : c.kind === 'c' || c.kind === 'b' ? 45 : 15;
          if (d <= reach && (d > 0.05 || c.kind !== s.kind)) fits = Math.max(fits, (its ? 4 : 3.4) + Math.min(1.4, c.weight / 5) - Math.min(2, d / (reach / 4)));
        }
        v += fits || -2.5; if (fits) sure++;
      }
      // Of two that fit each other ("Berlin, Kreuzberg"), the one inside the other is what's meant. Not a city's airport, called like the city.
      const inside = !!top && sure > 0 && sure === top.sure && i !== top.at && km(s, top.place) < 45;
      if (inside && lists[i].some(o => o !== s && o.weight > s.weight + 1.2 && FINER[o.kind] > FINER[s.kind] && km(o, s) < 45)) continue;
      if (!top || sure > top.sure || (sure === top.sure && (inside ? (FINER[s.kind] - FINER[top.place.kind] || s.weight - top.place.weight) < 0 : v > top.v))) top = { place: s, sure, v, at: i };
    }
  }
  return top;
}

let regions: Record<string, string> = {};
const region = (s: Spelled): string | null => (s.region ? regions[`${s.country}.${s.region}`] ?? null : null);

/** Half a name that weighs less than this may well be another place */
const DOUBT = 4.3;
// "near Shibuya", "강남역 근처", "信義區附近": that's Shibuya, Gangnam station and Xinyi
const NEAR = /^(?:somewhere |anywhere )?(?:near|around|by|in|at|close to|cerca del?|près d[eu]|autour d[eu]|in der nähe von|nähe|bei|vicino a|dalle parti di|perto d[aeo]) (?=.)/i;
const NEARBY = /(?: ?(?:근처|근방|주변|쪽|일대)|の?(?:近く|周辺|あたり|辺り|付近|界隈)|附近|一带|一帶|周边|周邊|那边|那邊| area| neighbou?rhood| and around)$/i;
const JOINED = /[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff]/;

/**
 * "Mission District, San Francisco", "the mission sf", "Berlin Kreuzberg", "台北信義區", "Paris, Texas": the place that's meant.
 * Their own country comes first when a name is many places, unless one far away is much better known.
 */
export async function findPlace(text: string, w: Whereabouts = {}, fetchImpl: typeof fetch = fetch): Promise<FoundPlace | null> {
  const said = text.normalize('NFC').replace(/\s+/g, ' ').replace(/\([^)]*\)/g, ' ').trim().slice(0, 90), clean = said.replace(NEAR, '').replace(NEARBY, '').trim() || said;
  if (clean.length < 2 && !JOINED.test(clean)) return null;
  regions = (await readIndex(fetchImpl)).names.regions ?? {};
  const parts = clean.split(/\s*[,，、/|;]\s*/).map(p => p.trim()).filter(Boolean).slice(0, 4);
  if (!parts.length) return null;
  let got = await best(parts, w, fetchImpl), rough = false;
  // Only a city stands in for what wasn't found: "1200 Valencia San Francisco", "kaffeehaus wien"
  const city = async (p: string, least: number) => { const one = await best([p], w, fetchImpl); return one && 'cbt'.includes(one.place.kind) && !one.place.partly && one.place.weight >= (one.place.country === w.country ? least : least + 1) ? one : null; };
  if (parts.length === 1 && (!got || got.place.partly || (got.place.country !== w.country && got.place.weight < 4.5))) {
    // No comma: does it come apart into two names that are near each other?
    const p = parts[0], words = p.split(' '), pairs: [string, string][] = [], signs = [...p];
    if (words.length > 1) for (let i = 1; i < Math.min(words.length, 6); i++) pairs.push([words.slice(0, i).join(' '), words.slice(i).join(' ')]);
    else if (JOINED.test(p)) for (let i = 2; i <= Math.min(signs.length - 2, 8); i++) pairs.push([signs.slice(0, i).join('').replace(/[の的의]$/, ''), signs.slice(i).join('').replace(/^[の的의]/, '')]);
    const fit = (await Promise.all(pairs.map(x => best(x, w, fetchImpl)))).filter((t): t is NonNullable<typeof t> => !!t && t.sure > 0).sort((a, b) => likely(b.place, w) - likely(a.place, w))[0];
    if (fit) got = fit;
    else if (!got) for (const [a, b] of [...pairs].reverse()) { got = (await city(b, 4.6)) ?? (await city(a, 4.6)); if (got) { rough = true; break; } }
  } else if (parts.length > 1) {
    // Nothing fits together, or only half a name that's nowhere near the city: what's named last is the city
    const half = !!got && !!got.place.partly && got.place.weight < DOUBT;
    if (!got?.sure || half) {
      let town: Best | null = null;
      for (const p of [...parts].reverse()) { town = await city(p, 3); if (town) break; }
      if (!got?.sure || (town && km(town.place, got.place) > 20)) { got = town; rough = true; }
    }
  }
  if (!got) return null;
  // The first of several is what they're after: when only the others were found, it's the city that was found
  if (parts.length > 1 && got.sure && !knownAs(fold(parts[0])).length && !(await called(parts[0], fetchImpl)).length) rough = true;
  const s = got.place, r = region(s);
  return { ...s, rough, label: [s.name, s.parent && s.parent !== s.name ? s.parent : null, r && r !== s.name && r !== s.parent ? r : null, s.country].filter(Boolean).join(', ') };
}

// ---------- What the map doesn't call by that name: stations, streets, the nickname of a few blocks ----------

const SAYS: Record<string, string> = { JP: 'ja', KR: 'ko', CN: 'zh', TW: 'zh', HK: 'zh', TH: 'th', MX: 'es', ES: 'es', AR: 'es', CO: 'es', CL: 'es', PE: 'es', BR: 'pt', PT: 'pt', FR: 'fr', BE: 'fr', IT: 'it', DE: 'de', AT: 'de', CH: 'de', ID: 'id', VN: 'vi', TR: 'tr', PL: 'pl', NL: 'nl', UA: 'uk', SE: 'sv', DK: 'da', NO: 'no', FI: 'fi', CZ: 'cs', GR: 'el', HU: 'hu', RO: 'ro', IL: 'he' };
/** The encyclopedias to ask: the one in the letters it's written with, then the country's, then English */
export function wikisFor(text: string, country?: string | null): string[] {
  const by: [RegExp, string][] = [[/[\u3040-\u30ff]/, 'ja'], [/[\uac00-\ud7af]/, 'ko'], [/[\u4e00-\u9fff]/, country === 'JP' ? 'ja' : 'zh'], [/[\u0e00-\u0e7f]/, 'th'], [/[\u0600-\u06ff]/, 'ar'], [/[\u0900-\u097f]/, 'hi'], [/[\u0980-\u09ff]/, 'bn'], [/[\u0590-\u05ff]/, 'he'], [/[\u0370-\u03ff]/, 'el'], [/[\u0400-\u04ff]/, 'uk']];
  const own = by.find(([re]) => re.test(text))?.[1];
  return own ? [own] : [...new Set([SAYS[country ?? ''] ?? 'en', 'en'])];
}

/** A place by its article: only one whose title has the words that were asked for, and near the city when one was named */
export async function fromWiki(text: string, w: Whereabouts = {}, city: FoundPlace | null = null, fetchImpl: typeof fetch = fetch): Promise<FoundPlace | null> {
  const head = fold(text.split(/[,，、/|;]/)[0]).replace(AROUND, '').replace(ARTICLE, ''), base = env('WIKI_BASE');
  if (!head) return null;
  const has = (title: string) => { const t = fold(title); return JOINED.test(head) || /[\u0e00-\u0e7f]/.test(head) ? t.replace(/ /g, '').includes(head.replace(/ /g, '')) : head.split(' ').every(x => ` ${t} `.includes(` ${x} `)); };
  for (const lang of wikisFor(text, w.country)) {
    const q = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', generator: 'search', gsrsearch: text.slice(0, 90), gsrlimit: '8', prop: 'coordinates', coprop: 'type|dim|country', colimit: 'max', coprimary: 'primary', redirects: '1' });
    let pages: any[] = [];
    try {
      const r = await fetchImpl(`${base ? `${base}/${lang}.wikipedia.org` : `https://${lang}.wikipedia.org`}/w/api.php?${q}`, { headers: { 'User-Agent': 'Belluh/1.0 (https://belluh.com; hello@belluh.com)' }, signal: AbortSignal.timeout(6000) });
      if (r.ok) pages = ((await r.json())?.query?.pages ?? []).sort((a: any, b: any) => (a.index ?? 9) - (b.index ?? 9)); else await r.body?.cancel();
    } catch { /* the next one */ }
    for (const p of pages) {
      const c = p?.coordinates?.[0], lat = Number(c?.lat), lng = Number(c?.lon), title = String(p?.title ?? '');
      if (!c || !Number.isFinite(lat) || !Number.isFinite(lng) || !has(title) || /^(mountain|river|waterbody|country|adm1st|event)$/.test(c.type ?? '')) continue;
      if (city && km({ lat, lng }, city) > 40) continue;
      const here = await whereIs(lat, lng, fetchImpl), country = here.country ?? (/^[A-Z]{2}$/.test(c.country ?? '') ? c.country : null);
      if (!country || (!city && w.country && country !== w.country && lang === 'en' && SAYS[country])) continue;
      const name = title.replace(/\s*[(（].*$/, '').split(',')[0].trim(), town = here.city && here.city !== name ? here.city : null;
      return { name, lat, lng, country, kind: 'n', weight: 3, parent: town, region: null, rough: false, label: [name, town, here.region && here.region !== town ? here.region : null, country].filter(Boolean).join(', ') };
    }
  }
  return null;
}

/** The place somebody means, however they call it. `rough`: only its city could be found. Throws when the map can't be reached. */
export async function placeCalled(text: string, w: Whereabouts = {}, fetchImpl: typeof fetch = fetch): Promise<FoundPlace | null> {
  const own = await findPlace(text, w, fetchImpl);
  // Half a name, or a hamlet on the other side of the world: somebody may well mean something better known
  // (and one at home, with nothing to go to: "Dadar" is a hamlet in Rajasthan on the map, and a part of Mumbai to everybody else)
  const unsure = !!own && !own.rough && (own.partly ? own.weight < DOUBT : (!!w.country && own.country !== w.country && own.weight < 3.9) || (own.kind === 'v' && own.weight < 2.8));
  if (own && !own.rough && !unsure) return own;
  return (own?.rough ? await somewhereIn(text, own, fetchImpl) : null) ?? (await fromWiki(text, w, own?.rough ? own : null, fetchImpl)) ?? own;
}

/** "Dolores Park, San Francisco": not where people live, but on the map of where they go */
async function somewhereIn(text: string, city: FoundPlace, fetchImpl: typeof fetch): Promise<FoundPlace | null> {
  const parts = text.split(/\s*[,，、/|;]\s*/).map(fold), heads = parts.length > 1 ? [parts[0]] : [fold(text).replace(fold(city.name), '').trim()];
  if (heads[0].length < 3) return null;
  const s = (await spotsAround(city, 9000, fetchImpl)).filter(x => heads.includes(fold(x.name)) || (x.en && heads.includes(fold(x.en)))).sort((a, b) => b.worth - a.worth)[0];
  return s ? { name: s.name, lat: s.lat, lng: s.lng, country: city.country, kind: 'n', weight: 3, parent: city.name, region: city.region, rough: false, label: [s.name, city.label].join(', ') } : null;
}

/** How far to look for an evening: a neighbourhood whole, a city from its middle, where most evenings happen */
export const reachOf = (k: Kind): number => ({ n: 1500, q: 1600, s: 2000, b: 3000, t: 2800, c: 3500, v: 3500, i: 8000, r: 12_000, a: 12_000 })[k];

// ---------- What's around a point ----------

type PlaceRow = [string, string, number, number, number?, (string | 0)?, (string | 0)?, (string | 0)?, (string | 0)?, (string | 0)?, number?, (string | 0)?];
export interface Spotted {
  name: string; en: string | null; kind: string; lat: number; lng: number; worth: number; cuisine: string[]; hours: string | null; address: string | null; site: string | null; phone: string | null;
  tags: string[]; away: number;
}
const TAGS: [number, string][] = [[1, 'vegetarian'], [2, 'vegan'], [4, 'halal'], [8, 'kosher'], [16, 'gluten free'], [32, 'step free'], [64, 'has steps'], [128, 'wine']];
// Where the number comes after the street
const AFTER = new Set(['DE', 'AT', 'CH', 'ES', 'IT', 'PT', 'NL', 'BE', 'BR', 'MX', 'AR', 'CL', 'CO', 'PE', 'PL', 'CZ', 'SK', 'HU', 'RO', 'BG', 'HR', 'SI', 'RS', 'SE', 'NO', 'DK', 'FI', 'GR', 'TR', 'UA', 'LT', 'LV', 'EE']);

const spotted = (r: PlaceRow, from: { lat: number; lng: number }, country: string): Spotted => {
  const lat = r[2] / 1e5, lng = r[3] / 1e5, [street, no] = String(r[7] || '').split('|'), phone = String(r[9] || '');
  return {
    name: r[0], en: r[11] || null, kind: r[1], lat, lng, worth: r[4] ?? 0, cuisine: r[5] ? String(r[5]).split(',') : [], hours: r[6] || null,
    address: street ? (no ? (AFTER.has(country) ? `${street} ${no}` : `${no} ${street}`) : street) : null,
    site: r[8] ? (/^https?:/.test(String(r[8])) ? String(r[8]) : `https://${r[8]}`) : null,
    // Without its country's number a phone can't be called from here; North America's are known by their length
    phone: phone.startsWith('+') ? phone : (country === 'US' || country === 'CA') && phone.replace(/^1/, '').length === 10 ? `+1${phone.replace(/^1/, '')}` : null,
    tags: TAGS.filter(([b]) => (r[10] ?? 0) & b).map(([, t]) => t), away: Math.round(metres({ lat, lng }, from)),
  };
};

/** Every place within so many metres, nearest first */
export async function spotsAround(at: { lat: number; lng: number; country: string }, radius: number, fetchImpl: typeof fetch = fetch): Promise<Spotted[]> {
  const { places } = await readIndex(fetchImpl);
  // In the middle of Tokyo or Paris a smaller circle already holds thousands
  let ids = blocksAround(places.starts!, at.lat, at.lng, radius);
  while (ids.length > 36 && radius > 700) { radius *= 0.8; ids = blocksAround(places.starts!, at.lat, at.lng, radius); }
  const out: Spotted[] = [];
  for (const rows of await read('places', ids, fetchImpl)) for (const r of rows as PlaceRow[]) { const s = spotted(r, at, at.country); if (s.away <= radius) out.push(s); }
  return out.sort((a, b) => a.away - b.away);
}

const AMENITY = new Set(['restaurant', 'fast_food', 'cafe', 'ice_cream', 'bar', 'pub', 'biergarten', 'nightclub', 'food_court', 'marketplace', 'cinema', 'theatre', 'arts_centre', 'music_venue', 'planetarium', 'karaoke_box', 'public_bath', 'library']);
const TOURISM = new Set(['museum', 'gallery', 'viewpoint', 'aquarium', 'zoo', 'theme_park', 'attraction', 'hotel', 'camp_site']);
/** One of our places as the open map writes it, so that the evening is chosen the same way whoever answered */
export function asTags(s: Spotted): Record<string, string> {
  const t: Record<string, string> = { name: s.name };
  if (s.en) t['name:en'] = s.en;
  if (AMENITY.has(s.kind)) t.amenity = s.kind;
  else if (TOURISM.has(s.kind)) t.tourism = s.kind;
  else if (s.kind === 'beach') t.natural = 'beach';
  else if (s.kind.startsWith('shop:')) t.shop = s.kind.slice(5);
  else t.leisure = s.kind;
  if (s.cuisine.length) t.cuisine = s.cuisine.join(';');
  if (s.hours) t.opening_hours = s.hours;
  if (s.address) t['addr:street'] = s.address;
  if (s.site) t.website = s.site;
  if (s.phone) t.phone = s.phone;
  for (const d of ['vegetarian', 'vegan', 'halal', 'kosher']) if (s.tags.includes(d)) t[`diet:${d}`] = 'yes';
  if (s.tags.includes('gluten free')) t['diet:gluten_free'] = 'yes';
  if (s.tags.includes('wine')) t['drink:wine'] = 'yes';
  if (s.tags.includes('step free')) t.wheelchair = 'yes'; else if (s.tags.includes('has steps')) t.wheelchair = 'no';
  return t;
}

const EVENING = new Set(['restaurant', 'cafe', 'ice_cream', 'bar', 'pub', 'biergarten', 'cinema', 'theatre', 'arts_centre', 'music_venue', 'planetarium', 'karaoke_box', 'public_bath', 'museum', 'gallery', 'aquarium', 'viewpoint', 'park', 'garden', 'beach', 'bowling_alley', 'ice_rink', 'miniature_golf', 'escape_game', 'amusement_arcade', 'shop:books']);
/** What an evening is planned from: the best of each sort around here, not all of a big city's thousands */
export async function areaPlaces(at: { lat: number; lng: number; country: string }, radius: number, fetchImpl: typeof fetch = fetch): Promise<Place[]> {
  const all = (await spotsAround(at, radius, fetchImpl)).filter(s => EVENING.has(s.kind)).sort((a, b) => b.worth - a.worth).slice(0, 1400), most: Record<string, number> = { eat: 220, drink: 120, do: 110, out: 50 };
  const list = all.flatMap(s => readArea([{ lat: s.lat, lon: s.lng, tags: asTags(s) }]).map(p => ({ ...p, r: s.worth })));
  list.sort((a, b) => b.r - a.r);
  return list.filter(p => (most[p.s] = (most[p.s] ?? 0) - 1) >= 0);
}

// ---------- A point becomes a name ----------

export interface Here { neighborhood: string | null; city: string | null; metro: string | null; region: string | null; country: string | null }
type AroundRow = [string, number, number, string, string, number, (string | 0)?, (string | 0)?];

/** What people would call where this is */
export async function whereIs(lat: number, lng: number, fetchImpl: typeof fetch = fetch): Promise<Here> {
  const { around, names } = await readIndex(fetchImpl); regions = names.regions ?? {};
  const at = { lat, lng }, near: (Spelled & { km: number })[] = [];
  for (const rows of await read('around', blocksAround(around.starts!, lat, lng, 14_000).slice(0, 24), fetchImpl)) for (const r of rows as AroundRow[]) {
    const s: Spelled = { name: r[0], lat: r[1] / 1e4, lng: r[2] / 1e4, country: r[3], kind: r[4] as Kind, weight: r[5], parent: r[6] || null, region: r[7] || null }, d = km(s, at);
    if (d <= 30) near.push({ ...s, km: d });
  }
  if (!near.length) return { neighborhood: null, city: null, metro: null, region: null, country: null };
  near.sort((a, b) => a.km - b.km);
  const own = near.filter(s => s.country === near[0].country);
  const hood = own.filter(s => 'nqs'.includes(s.kind) && s.km <= 2.2).sort((a, b) => a.km - a.weight / 4 - (b.km - b.weight / 4))[0] ?? null;
  const town = own.filter(s => 'ctv'.includes(s.kind)).sort((a, b) => a.km / (a.kind === 'c' ? 6 : a.kind === 't' ? 2.5 : 1.2) - a.weight / 3 - (b.km / (b.kind === 'c' ? 6 : b.kind === 't' ? 2.5 : 1.2) - b.weight / 3))[0] ?? null;
  const city = hood?.parent && hood.km < 1.6 && !(town && town.km < 1 && town.kind !== 'v') ? hood.parent : town?.name ?? hood?.parent ?? null;
  const by = town ?? hood ?? near[0], r = region(by);
  return { neighborhood: hood && hood.name !== city ? hood.name : null, city, metro: hood?.parent && hood.parent !== city ? hood.parent : r !== city ? r : null, region: r, country: near[0].country };
}

// ---------- Somewhere between two people ----------

/**
 * A place about as far for both of them that has somewhere to go: of the towns and neighborhoods near the middle, a better known one a little off it
 * before a village right on it. As the crow flies: nobody here knows how the trains run, and whoever says it says so.
 */
export async function inTheMiddle(a: FoundPlace, b: FoundPlace, fetchImpl: typeof fetch = fetch): Promise<FoundPlace> {
  const whole = metres(a, b); if (whole < 3000) return { ...a, rough: a.rough && b.rough };
  // Straight through the earth and back up: right also across the date line
  const xyz = (p: { lat: number; lng: number }) => { const la = p.lat * Math.PI / 180, ln = p.lng * Math.PI / 180; return [Math.cos(la) * Math.cos(ln), Math.cos(la) * Math.sin(ln), Math.sin(la)]; };
  const [p, q] = [xyz(a), xyz(b)], [x, y, z] = p.map((v, i) => v + q[i]), mid = { lat: Math.atan2(z, Math.hypot(x, y)) * 180 / Math.PI, lng: Math.atan2(y, x) * 180 / Math.PI };
  const { around, names } = await readIndex(fetchImpl); regions = names.regions ?? {};
  const near: (Spelled & { v: number })[] = [];
  for (let reach = Math.min(35_000, Math.max(2500, whole * 0.35)); !near.length && reach < 130_000; reach *= 2.2) {
    for (const rows of await read('around', blocksAround(around.starts!, mid.lat, mid.lng, reach).slice(0, 60), fetchImpl)) for (const r of rows as AroundRow[]) {
      const s: Spelled = { name: r[0], lat: r[1] / 1e4, lng: r[2] / 1e4, country: r[3], kind: r[4] as Kind, weight: r[5], parent: r[6] || null, region: r[7] || null };
      if ((s.kind === 'v' && s.weight < 3.4) || metres(s, mid) > reach) continue;
      const da = metres(s, a), dl = metres(s, b);
      near.push({ ...s, v: Math.min(s.weight, 5.5) - Math.abs(da - dl) / whole * 7 - (da + dl - whole) / whole * 6 });
    }
  }
  // Of the best few, the one with the most doors to open: nobody meets halfway to stand on a corner
  near.sort((x, y) => y.v - x.v);
  const some = near.slice(0, 24), doors = await Promise.all(some.map(s => spotsAround(s, 900, fetchImpl).then(l => l.filter(x => EVENING.has(x.kind)).length)));
  const best = some.map((s, i) => ({ ...s, v: s.v + Math.min(1.6, Math.log10(1 + doors[i]) * 1.1) - (doors[i] ? 0 : 1) })).sort((x, y) => y.v - x.v)[0] ?? null;
  if (!best) return { ...a, ...mid, name: a.name, kind: 'c', rough: true };
  const r = region(best);
  return { ...best, rough: false, label: [best.name, best.parent && best.parent !== best.name ? best.parent : null, r && r !== best.name && r !== best.parent ? r : null, best.country].filter(Boolean).join(', ') };
}
