// What Bella can see outside of Belluh: the weather and the light where they're going, a page somebody sends her, and what an
// encyclopedia or a travel guide says. Everything here only reads. What a page says is somebody else's words: she's told so, and nothing in
// it can make her do anything. The parts that decide are pure and tested (tests/outside.test.ts).
//
//   Weather: MET Norway (api.met.no), the whole world, about nine days ahead. Free for any use with its name on it (CC BY 4.0), asked at
//            most every three hours for the same kilometre, as its terms want.
//   Facts:   Wikivoyage and Wikipedia (CC BY-SA), linked under the reply.
//   The sun: worked out here, for any place and any day.

import { isoDate, localDateParts, daysBetween, type LocalDate } from './occasions.ts';

const env = (k: string) => { try { return (globalThis as any).Deno?.env.get(k) ?? undefined; } catch { return undefined; } };
export const UA = 'Belluh/1.0 (https://belluh.com; hello@belluh.com)';
const parts = (iso: string): LocalDate => ({ y: +iso.slice(0, 4), m: +iso.slice(5, 7), d: +iso.slice(8, 10) });

// ---------- The light ----------

/** When the sun comes up and goes down on a day, somewhere. Null where it doesn't that day (Tromsø in December). Good to about a minute. */
export function sunTimes(day: string, lat: number, lng: number): { rise: Date | null; set: Date | null } {
  const rad = Math.PI / 180, p = parts(day), noon = Date.UTC(p.y, p.m - 1, p.d, 12) - (lng / 15) * 3600_000;
  const lw = -lng * rad, phi = lat * rad, d = noon / 86_400_000 - 0.5 + 2440588 - 2451545, turn = 2 * Math.PI;
  const n = Math.round(d - 0.0009 - lw / turn), ds = 0.0009 + lw / turn + n, M = rad * (357.5291 + 0.98560028 * ds);
  const L = M + rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + rad * 102.9372 + Math.PI, dec = Math.asin(Math.sin(rad * 23.4397) * Math.sin(L));
  const off = 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L), top = 2451545 + ds + off, c = (Math.sin(-0.833 * rad) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
  if (c < -1 || c > 1) return { rise: null, set: null };
  const down = 2451545 + 0.0009 + (Math.acos(c) + lw) / turn + n + off, at = (j: number) => new Date((j + 0.5 - 2440588) * 86_400_000);
  return { rise: at(2 * top - down), set: at(down) };
}

const clock = (d: Date, tz: string) => new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(d);
export function lightOn(day: string, lat: number, lng: number, tz: string): string {
  const { rise, set } = sunTimes(day, lat, lng);
  return rise && set ? `sunrise ${clock(rise, tz)}, sunset ${clock(set, tz)}` : 'the sun does not rise or does not set there that day';
}

// ---------- The weather ----------

/** Fahrenheit where people think in it */
export const inF = (country: string) => ['US', 'LR', 'BS', 'BZ', 'KY', 'PW', 'FM', 'MH'].includes(country);
const temp = (c: number, f: boolean) => Math.round(f ? c * 1.8 + 32 : c);

// How much a sky matters to an evening out: the worst of a stretch is what's said about it
const SKY: [RegExp, string, number][] = [[/thunder/, 'thunderstorms', 9], [/snow/, 'snow', 8], [/sleet/, 'sleet', 7], [/heavyrain/, 'heavy rain', 6], [/^rain/, 'rain', 5], [/lightrain/, 'light rain', 4], [/fog/, 'fog', 3], [/^cloudy/, 'cloudy', 2], [/partlycloudy/, 'partly cloudy', 1.5], [/fair/, 'mostly clear', 1], [/clearsky/, 'clear', 0]];
const skyOf = (code: string) => SKY.find(([re]) => re.test(code)) ?? SKY[7];

interface Slot { time: string; data: { instant?: { details?: Record<string, number> }; next_1_hours?: { summary?: { symbol_code?: string }; details?: { precipitation_amount?: number } }; next_6_hours?: { summary?: { symbol_code?: string }; details?: { precipitation_amount?: number } } } }
export interface DayWeather { day: string; morning?: string; afternoon?: string; evening?: string; rain?: string }
const PARTS: [keyof Omit<DayWeather, 'day' | 'rain'>, number, number][] = [['morning', 6, 12], ['afternoon', 12, 18], ['evening', 18, 24]];

/** The forecast as a person would say it, part by part of a day: "rain, 52 to 55°F". Hours are read for the first days, six-hour blocks after. */
export function readForecast(json: unknown, tz: string, days: string[], f: boolean): DayWeather[] {
  const slots = ((json as any)?.properties?.timeseries ?? []) as Slot[];
  const at = slots.map(s => { const d = new Date(s.time), l = localDateParts(d, tz); return { s, day: isoDate(l), hour: l.hour, hourly: !!s.data?.next_1_hours }; });
  return days.map(day => {
    const out: DayWeather = { day }, wet: number[] = [];
    for (const [name, from, to] of PARTS) {
      const inPart = at.filter(x => x.day === day && x.hour >= from && x.hour < to);
      // A six-hour block that begins just before this part says more about it than one that begins as it ends
      const blocks = inPart.some(x => x.hourly) ? inPart.filter(x => x.hourly) : at.filter(x => x.day === day && x.hour >= from - 3 && x.hour < to - 2 && x.s.data?.next_6_hours);
      const temps = inPart.concat(blocks).map(x => x.s.data?.instant?.details?.air_temperature).filter((t): t is number => typeof t === 'number');
      if (!temps.length || !blocks.length) continue;
      const next = blocks.map(x => (x.hourly ? x.s.data.next_1_hours : x.s.data.next_6_hours)!), mm = next.reduce((t, n) => t + (n.details?.precipitation_amount ?? 0), 0);
      const skies = next.map(n => skyOf(n.summary?.symbol_code ?? 'cloudy')), worst = skies.reduce((a, b) => (b[2] > a[2] ? b : a)), usual = skies.slice().sort((a, b) => a[2] - b[2])[skies.length >> 1];
      const falls = worst[2] >= 4 && mm >= 0.2, sky = falls ? worst : usual[2] >= 4 ? SKY[7] : usual, lo = temp(Math.min(...temps), f), hi = temp(Math.max(...temps), f);
      if (falls) for (const b of blocks) if (((b.hourly ? b.s.data.next_1_hours : b.s.data.next_6_hours)?.details?.precipitation_amount ?? 0) >= 0.2) wet.push(b.hour);
      const wind = Math.max(0, ...inPart.map(x => x.s.data?.instant?.details?.wind_speed ?? 0));
      out[name] = `${sky[1]}${falls ? ` (${mm < 1 ? 'under 1' : Math.round(mm)} mm)` : ''}, ${lo === hi ? lo : `${lo} to ${hi}`}°${f ? 'F' : 'C'}${wind >= 10 ? ', strong wind' : wind >= 7 ? ', windy' : ''}`;
    }
    if (wet.length) { const h = (n: number) => `${((n + 11) % 12) + 1} ${n % 24 < 12 ? 'AM' : 'PM'}`; out.rain = `from about ${h(Math.min(...wet))}`; }
    return out;
  }).filter(d => d.morning || d.afternoon || d.evening);
}

/** MET Norway's terms want a person to read and accept them (docs/belluh-agent.md, "What stands for these"). False: nothing is asked of it, and she says that she can't see the weather. */
export const WEATHER = true;
export const forecastUrl = (lat: number, lng: number) => `${env('WEATHER_BASE') ?? 'https://api.met.no'}/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(2)}&lon=${lng.toFixed(2)}`;
export const WEATHER_CREDIT = { label: 'Weather: MET Norway', url: 'https://www.met.no/en' };
/** The days somebody can ask about: what's been named, from today to as far as anyone can know */
export function weatherDays(raw: unknown, today: LocalDate): { days: string[]; tooFar: string[] } {
  const list = (Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(/[,\s]+/) : []).filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(0, 7);
  const near = (d: string) => { const n = daysBetween(today, parts(d)); return n >= 0 && n <= 9; }, all = list.length ? [...new Set(list)] : [isoDate(today)];
  return { days: all.filter(near), tooFar: all.filter(d => daysBetween(today, parts(d)) > 9) };
}

// ---------- A page somebody sends her ----------

/** The links in what they wrote themselves: the only ones she opens */
export const linksIn = (text: string): string[] => [...text.matchAll(/\bhttps?:\/\/[^\s<>"'）】」]+/gi)].map(m => m[0].replace(/[.,;:!?)\]]+$/, '')).slice(0, 6);

/** A public web address, and nothing that could be a machine of ours: no bare numbers, no inside names, no odd ports, nobody's password */
export function safeUrl(raw: string): URL | null {
  let u: URL; try { u = new URL(raw); } catch { return null; }
  const h = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || (u.port && u.port !== '443' && u.port !== '80')) return null;
  if (!h.includes('.') || h.includes(':') || /^[\d.]+$/.test(h) || /^0x/i.test(h) || /(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|invalid|onion)$/.test(h) || /(^|\.)(nip|sslip|xip)\.io$/.test(h) || /localtest\.me$/.test(h)) return null;
  return u;
}
/** An address on somebody's inside network, whatever name points at it */
export function insideAddress(ip: string): boolean {
  const v4 = /(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(ip);
  if (v4) { const [a, b] = [+v4[1], +v4[2]]; return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b < 128) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && (b === 168 || b === 0)) || (a === 198 && (b === 18 || b === 19)); }
  return /^(::1?$|f[cd]|fe[89ab]|ff)/i.test(ip);
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: ', ', hellip: '...', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', uuml: 'ü', ouml: 'ö', auml: 'ä', szlig: 'ß', ntilde: 'ñ', deg: '°', euro: '€', pound: '£', yen: '¥' };
export const unescape = (s: string) => s.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]{2,8}));/gi, (m, d, x, n) => { if (n) return NAMED[n.toLowerCase()] ?? m; const c = d ? +d : parseInt(x, 16); return c > 31 && c < 0x110000 ? String.fromCodePoint(c) : ' '; });
const clean = (s: unknown, max = 200): string | null => { const t = typeof s === 'string' || typeof s === 'number' ? unescape(String(s)).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : ''; return t ? t.slice(0, max) : null; };

/** The people who made the page say what it is in a form made for machines (schema.org): an event's day and price, a restaurant's hours */
function facts(html: string): Record<string, string> | null {
  const items: any[] = [], walk = (x: any, deep = 0) => { if (!x || typeof x !== 'object' || deep > 4 || items.length > 60) return; if (Array.isArray(x)) { x.slice(0, 40).forEach(y => walk(y, deep + 1)); return; } if (x['@type']) items.push(x); if (x['@graph']) walk(x['@graph'], deep + 1); };
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]{2,200000}?)<\/script>/gi)) { try { walk(JSON.parse(m[1].trim())); } catch { /* not ours to mend */ } }
  const typeOf = (x: any) => [x?.['@type']].flat().map(String).join(' ');
  const best = [/Event|Festival|Screening/, /Restaurant|Food|Cafe|Bar|Bakery|Winery/, /Hotel|Lodging|Hostel|BedAndBreakfast|VacationRental/, /Museum|Attraction|Gallery|Park|Theater|Spa|LocalBusiness|Place/, /Recipe/, /Product/, /Movie|TVSeries|Book|MusicAlbum/].map(re => items.find(x => re.test(typeOf(x)))).find(Boolean);
  if (!best) return null;
  const place = (p: any): string | null => { p = [p].flat()[0]; if (!p) return null; if (typeof p === 'string') return clean(p); const a = p.address ?? p, adr = typeof a === 'string' ? a : [a?.streetAddress, a?.addressLocality, a?.addressRegion].filter(Boolean).join(', '); return clean([p.name, adr].filter(Boolean).join(', ')); };
  const offer = [best.offers].flat().filter(Boolean), price = offer.map((o: any) => o?.lowPrice ?? o?.price).filter((v: any) => v !== undefined && v !== null && v !== '')[0], money = offer.map((o: any) => o?.priceCurrency).filter(Boolean)[0];
  const hours = [best.openingHours, best.openingHoursSpecification].flat().filter(Boolean).slice(0, 8).map((h: any) => (typeof h === 'string' ? h : `${[h.dayOfWeek].flat().map((d: any) => String(d).replace(/.*\//, '').slice(0, 3)).join(',')} ${h.opens ?? ''}-${h.closes ?? ''}`)).join('; ');
  const out: Record<string, string | null> = {
    type: clean(typeOf(best), 60), name: clean(best.name, 140), starts: clean(best.startDate, 40), ends: clean(best.endDate, 40), place: place(best.location ?? (best.address ? best : null)),
    price: price !== undefined ? clean(`${price}${money ? ` ${money}` : ''}`, 40) : clean(best.priceRange, 40), hours: clean(hours, 240), phone: clean(best.telephone, 40), cuisine: clean([best.servesCuisine].flat().join(', '), 80),
    sold_out: /SoldOut/i.test(JSON.stringify(offer)) ? 'yes' : null, cancelled: /Cancelled|Postponed/i.test(String(best.eventStatus ?? '')) ? 'yes' : null, takes: clean(best.totalTime ?? best.duration, 40),
    ingredients: Array.isArray(best.recipeIngredient) ? clean(best.recipeIngredient.slice(0, 25).join('; '), 700) : null,
  };
  const kept = Object.fromEntries(Object.entries(out).filter(([, v]) => v)) as Record<string, string>;
  return Object.keys(kept).length > 1 ? kept : null;
}

export interface ReadPage { title: string | null; site: string; about: string | null; facts: Record<string, string> | null; text: string }
export function readPage(html: string, url: string, max = 4500): ReadPage {
  const meta = (name: string) => { const m = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*>`, 'i').exec(html)?.[0]; return clean(m && /content=(?:"([^"]*)"|'([^']*)')/i.exec(m)?.slice(1).find(x => x !== undefined), 400); };
  const body = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|svg|template|iframe|nav|footer|form|button|select)\b[\s\S]*?<\/\1>/gi, ' ');
  const main = /<(main|article)\b[^>]*>([\s\S]*?)<\/\1>/i.exec(body)?.[2], from = main && main.length > 600 ? main : body.replace(/[\s\S]*?<body[^>]*>/i, '');
  const text = unescape(from.replace(/<(?:br|\/p|\/li|\/h\d|\/div|\/tr)\b[^>]*>/gi, '\n').replace(/<[^>]*>/g, ' ')).replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n[\s]*/g, '\n').trim();
  return { title: meta('og:title') ?? clean(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1], 200), site: meta('og:site_name') ?? new URL(url).hostname.replace(/^www\./, ''), about: meta('og:description') ?? meta('description'), facts: facts(html), text: text.slice(0, max) };
}

/** Whether a name leads to somebody's inside network, whatever it's called. Tests have no network, and read from a stand-in. */
export async function leadsInside(host: string): Promise<boolean> {
  const resolve = (globalThis as any).Deno?.resolveDns; if (!resolve || env('OUTSIDE_BASE')) return false;
  for (const kind of ['A', 'AAAA']) { const ips = await resolve(host, kind).catch(() => []) as string[]; if (ips.some(insideAddress)) return true; }
  return false;
}

/** Opens a page: public addresses only, checked again at every turn it sends us round, a megabyte and a half at most. */
export async function openPage(raw: string, fetchImpl: typeof fetch = fetch): Promise<{ page: ReadPage; url: string } | { why: 'address' | 'refused' | 'gone' | 'kind' | 'slow' }> {
  let u = safeUrl(raw);
  const until = AbortSignal.timeout(9000);
  for (let hop = 0; hop < 5; hop++) {
    if (!u || await leadsInside(u.hostname)) return { why: 'address' };
    // Tests read their pages from a stand-in
    const to = env('OUTSIDE_BASE') ? `${env('OUTSIDE_BASE')}/${u.hostname}${u.pathname}${u.search}` : u.toString();
    let r: Response;
    try { r = await fetchImpl(to, { redirect: 'manual', signal: until, headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml,text/plain;q=0.8', 'Accept-Language': 'en;q=0.8,*;q=0.5' } }); } catch { return { why: 'slow' }; }
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { await r.body?.cancel().catch(() => {}); u = safeUrl(new URL(r.headers.get('location')!, u).toString()); continue; }
    if (!r.ok) { await r.body?.cancel().catch(() => {}); return { why: r.status === 404 || r.status === 410 ? 'gone' : 'refused' }; }
    const type = r.headers.get('content-type') ?? 'text/html';
    if (!/text\/|xhtml|json/i.test(type)) { await r.body?.cancel().catch(() => {}); return { why: 'kind' }; }
    const chunks: Uint8Array[] = []; let size = 0;
    try { const reader = r.body!.getReader(); for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); size += value.length; if (size > 1_500_000) { await reader.cancel(); break; } } } catch { if (!size) return { why: 'slow' }; }
    const all = new Uint8Array(size); let i = 0; for (const c of chunks) { all.set(c, i); i += c.length; }
    const named = /charset=["']?([\w-]+)/i.exec(type)?.[1] ?? /<meta[^>]+charset=["']?([\w-]+)/i.exec(new TextDecoder('latin1').decode(all.subarray(0, 2048)))?.[1] ?? 'utf-8';
    let html: string; try { html = new TextDecoder(named).decode(all); } catch { html = new TextDecoder().decode(all); }
    return { page: readPage(html, u.toString()), url: u.toString() };
  }
  return { why: 'refused' };
}
export const WHY_NOT: Record<string, string> = {
  address: "That isn't an address you can open.", gone: 'That page is no longer there.', kind: "That link isn't a page with words on it.", slow: "The page didn't answer in time.",
  refused: "The site doesn't let you read that page. Say so, and that they can paste the words from it or send a screenshot.",
};

// ---------- What's known about a place or a thing ----------

export interface Known { title: string; text: string; source: string; url: string }
const VOYAGE = ['en', 'de', 'es', 'fr', 'it', 'ja', 'pt', 'zh', 'hi', 'nl', 'pl', 'ru', 'sv', 'tr', 'vi', 'fa', 'he', 'uk', 'el', 'fi', 'ro'];
export function readWiki(json: unknown, source: string): Known[] {
  const pages = ((json as any)?.query?.pages ?? []) as any[];
  return pages.filter(p => typeof p?.extract === 'string' && p.extract.trim().length > 60 && !/may refer to|disambiguation/i.test(p.extract.slice(0, 200)))
    .sort((a, b) => (a.index ?? 9) - (b.index ?? 9)).map(p => ({ title: String(p.title), text: p.extract.replace(/\s+/g, ' ').trim().slice(0, 1100), source, url: String(p.fullurl ?? p.canonicalurl ?? '') })).filter(k => /^https:\/\//.test(k.url));
}
/** A travel guide first when it's somewhere to go, an encyclopedia for the rest; in their language when there's one, else in English */
export async function lookUp(about: string, place: boolean, lang: string, fetchImpl: typeof fetch = fetch): Promise<Known[]> {
  const q = about.replace(/\s+/g, ' ').trim().slice(0, 120), l = lang.slice(0, 2);
  if (q.length < 2) return [];
  const at = (host: string) => `${env('WIKI_BASE') ? `${env('WIKI_BASE')}/${host}` : `https://${host}`}/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', generator: 'search', gsrsearch: q, gsrlimit: '3', prop: 'extracts|info', inprop: 'url', explaintext: '1', exlimit: '3', exintro: '1', redirects: '1' })}`;
  const from: [string, string][] = [...(place ? [[`${VOYAGE.includes(l) ? l : 'en'}.wikivoyage.org`, 'Wikivoyage'] as [string, string]] : []), [`${/^[a-z]{2}$/.test(l) ? l : 'en'}.wikipedia.org`, 'Wikipedia'], ...(l !== 'en' ? [['en.wikipedia.org', 'Wikipedia'] as [string, string]] : [])];
  const got = await Promise.all(from.map(async ([host, source]) => {
    try { const r = await fetchImpl(at(host), { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(6000) }); return r.ok ? readWiki(await r.json(), source) : []; } catch { return []; }
  }));
  const out: Known[] = []; for (let i = 0; i < 3; i++) for (const g of got) if (g[i] && out.length < 4 && !out.some(o => o.url === g[i].url)) out.push(g[i]);
  return out;
}
