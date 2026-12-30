// The standing date, kept and sent (the thinking is in dates.ts, the words in datewords.ts): setting it up, finding real
// places on the map, asking the model for an evening, both of them answering, the table, the day itself and how it was.
// Used by the app (belluh-agent), by text (textline.ts), by Bella in conversation (the date_night tool) and by the hourly
// job (belluh-nudges). What one of them asked to avoid, or thought of an evening, is never in anything the other gets.

import { db, addMessage, type Ctx } from './agentdb.ts';
import { notify } from './notify.ts';
import { jsonAnswer } from './gemini.ts';
import { entriesBlock, factsBlock, sharedBetween, type EntryRow } from './agent.ts';
import { nextOccurrence, daysBetween, type StoredOccasion } from './occasions.ts';
import { pairOf } from './weekly.ts';
import { KITS, countryOf, mapLink, osmCountry, regionLinks } from './region.ts';
import { tableLinks } from './actions.ts';
import { callsOn } from './vapi.ts';
import { proactivityOf } from './activity.ts';
import { eitherMayBeUnsafe } from './unsafe.ts';
import { currencyOf, duoIn, eachOf, minor, money, SEASON, spends } from './prices.ts';
import { payView, subsOf, covers, paymentsOn, remindNow, soldAt, soldIn } from './pay.ts';
import { zoneAt } from './zones.ts';
import { holidayOn } from './hours.ts';
import { mapTurn } from './places.ts';
import { areaPlaces, placeCalled, reachOf } from './ownmap.ts';
import { dateWords, fillIn, tagFor, whenText, wordsIdOf, LANGUAGE, type DateReply } from './datewords.ts';
import {
  areaQuery, readArea, shortlist, planPrompt, readIdeas, plainIdea, wordsIn, pickEvening, eveningOn, dueToPlan, tooLate, isOver, onClock, localDay, addDays, metres, readSetup, feltTogether, outAt,
  dateLine, PLAN_SCHEMA, FREE_DATES, MAX_SWAPS, GIVE_UP, MINUTES,
  type Choice, type DateView, type Every, type Evening, type Felt, type Hint, type Idea, type NightView, type Person, type Place, type Setup, type Stop, type StopView, type Words,
} from './dates.ts';

type Result = { body: any; status: number };
const res = (body: any, status = 200): Result => ({ body, status });
const env = (k: string) => Deno.env.get(k) || undefined;
const UA = 'Belluh/1.0 (https://belluh.com; hello@belluh.com)';
/** Bella only writes in the daytime, on the reader's own clock */
const awake = (s: { tz: string }, now: Date) => { const h = Math.floor(onClock(now.toISOString(), s.tz).minutes / 60); return h >= 10 && h < 21; };
const first = (n?: string | null) => (n ?? '').trim().split(/\s+/)[0] || null;

interface Rhythm {
  id: string; user_a: string; user_b: string | null; started_by: string; every: Every; hour: string | null; budget: number | null; apart: boolean;
  guest_place: string | null; guest_lat: number | null; guest_lng: number | null; guest_country: string | null; guest_tz: string | null;
  paused_at: string | null; not_before: string | null; keep_asked_at: string | null; created_at: string;
}
type Kept = Idea & { lead: string };                       // lead: whose side `stops` is on, when they're in two places
interface Night {
  id: string; rhythm_id: string | null; user_a: string; user_b: string | null; on_day: string; starts_at: string; apart: boolean; idea: Kept; spare: Kept[]; tried: string[]; swaps: number;
  status: 'open' | 'on' | 'off'; in_a: string | null; in_b: string | null; no_by: string | null; felt_a: Felt | null; felt_b: Felt | null; said: Record<string, string>; plan_id: string | null; created_at: string;
}
/** One of the two, with everything planning and telling needs */
interface Side extends Person { id: string | null; name: string; tag: string | null; place: string | null; lat: number | null; lng: number | null; avoid: string | null; reach: boolean; picked: boolean }

// ---------- The map ----------

/** `name`: what it's called on the map, with its city. `rough`: only the city could be found, not the street or the corner */
export interface Found { lat: number; lng: number; country: string; radius: number; tz: string | null; name?: string; rough?: boolean }
/** Nobody could look: not the same as "it isn't there" */
export class MapDown extends Error {}

export async function cached<T>(key: string, days: number, get: () => Promise<T | null>): Promise<T | null> {
  const { data: had } = await db.from('date_areas').select('data, fetched_at').eq('key', key).maybeSingle();
  if (had && Date.now() - Date.parse(had.fetched_at) < days * 86_400_000) return had.data as T;
  let down: MapDown | null = null;
  const got = await get().catch(e => { console.error('map', String(e?.message ?? e).slice(0, 120)); if (e instanceof MapDown) down = e; return null; });
  if (got) await db.from('date_areas').upsert({ key, data: got, fetched_at: new Date().toISOString() });
  if (!got && !had && down) throw down;
  return got ?? (had?.data as T) ?? null;                  // last month's map is better than none
}

async function nominatim(q: string, country: string | null, limit = 1): Promise<any[]> {
  const u = new URL(`${env('OSM_SEARCH_BASE') ?? 'https://nominatim.openstreetmap.org'}/search`);
  for (const [k, v] of Object.entries({ q, format: 'jsonv2', addressdetails: '1', extratags: '1', limit: String(limit), ...(country ? { countrycodes: osmCountry(country) } : {}) })) u.searchParams.set(k, v);
  await mapTurn();
  const r = await fetch(u, { headers: { 'User-Agent': UA, 'Accept-Language': 'en' }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`nominatim ${r.status}`);
  const j = await r.json();
  return Array.isArray(j) ? j : [];
}

/** "Mission District, San Francisco" → a point, a radius to look within, and its clock. On our own map (ownmap.ts), and only if that can't be reached on the open map's. */
export async function findArea(place: string, country: string | null, o: { tz?: string | null; home?: boolean; /** Where they live, when it's known: "Fremont" is a part of Seattle and a city of its own */ near?: { lat: number; lng: number } | null } = {}): Promise<Found | null> {
  const p = place.replace(/\s+/g, ' ').trim().slice(0, 80);
  if (p.length < 2) return null;
  return cached<Found>(`at:${o.home ? 'home:' : ''}${country ?? ''}:${o.tz ?? ''}:${o.near ? `~${Math.round(o.near.lat)},${Math.round(o.near.lng)}:` : ''}${p.toLowerCase()}`, 180, async () => {
    const at = await placeCalled(p, { country, ...o, near: o.near ? { lat: o.near.lat, lng: o.near.lng } : null }).catch(e => { console.error('own map', String(e?.message ?? e).slice(0, 120)); return undefined; });
    if (at !== undefined) return at && { lat: +at.lat.toFixed(3), lng: +at.lng.toFixed(3), country: at.country, radius: reachOf(at.kind), tz: zoneAt(at.lat, at.lng, at.country), name: at.label, ...(at.rough ? { rough: true } : {}) };
    try {
      let hit = (await nominatim(p, country))[0];
      if (!hit && country) hit = (await nominatim(p, null))[0];
      const lat = Number(hit?.lat), lng = Number(hit?.lon), cc = String(hit?.address?.country_code ?? '').toUpperCase();
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || !/^[A-Z]{2}$/.test(cc)) return null;
      const box = (hit.boundingbox ?? []).map(Number), wide = box.length === 4 && box.every(Number.isFinite) ? metres({ lat: box[0], lng: box[2] }, { lat: box[1], lng: box[3] }) / 2 : 3000;
      // A neighbourhood is looked at whole; a city from its middle, where most evenings happen
      return { lat: +lat.toFixed(3), lng: +lng.toFixed(3), country: cc, radius: Math.round(Math.min(3500, Math.max(1500, wide))), tz: zoneAt(lat, lng, cc) };
    } catch (e) { throw new MapDown(String((e as Error)?.message ?? e)); }
  });
}

/** What's around a point: OpenStreetMap, on our own map, kept for a month per kilometre square, so a second couple there costs nothing */
async function placesAround(a: { lat: number; lng: number; country: string }, radius: number, place: string): Promise<Place[]> {
  const lat = +a.lat.toFixed(2), lng = +a.lng.toFixed(2), house = !['DE', 'AT', 'CH', 'ES', 'IT', 'PT', 'NL', 'BE', 'BR', 'MX', 'AR', 'CL', 'CO', 'PL', 'CZ', 'HU', 'RO', 'SE', 'NO', 'DK', 'FI', 'GR', 'TR'].includes(a.country);
  const dial = a.country === 'US' || a.country === 'CA' ? '1' : '';
  const got = await cached<Place[]>(`spots:${lat},${lng}:${radius}`, 30, async () => {
    // Where few people live an evening is a drive away: the circle grows until there's something to choose from
    for (const reach of [radius, Math.max(8000, radius * 3), 25_000]) {
      const own = await areaPlaces({ lat, lng, country: a.country }, reach).catch(e => { console.error('own map', String(e?.message ?? e).slice(0, 120)); return null; });
      if (!own) break;
      if (own.length && (reach === 25_000 || own.filter(p => p.s === 'eat').length >= 6)) return own;
    }
    // Only when our own map can't be reached. Private.coffee's server is open to commercial use; nothing but a rounded point is sent
    for (const url of (env('DATES_OVERPASS_URL') ?? 'https://overpass.private.coffee/api/interpreter').split(',')) {
      try {
        const r = await fetch(url, { method: 'POST', body: `data=${encodeURIComponent(areaQuery(lat, lng, radius))}`, headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, signal: AbortSignal.timeout(28_000) });
        if (!r.ok) continue;
        const list = readArea((await r.json())?.elements, house, dial);
        if (list.length >= 5) return list;
      } catch { /* the next one */ }
    }
    // The map's search, one kind at a time (it asks for at most one question a second)
    const out: any[] = [];
    for (const kind of ['restaurants', 'bars', 'parks', 'cinemas']) {
      for (const p of await nominatim(`${kind} in ${place}`, a.country, 20).catch(() => [])) {
        out.push({ lat: Number(p.lat), lon: Number(p.lon), tags: { ...(p.extratags ?? {}), name: p.name, [p.category]: p.type, 'addr:street': p.address?.road, 'addr:housenumber': p.address?.house_number } });
      }
    }
    const list = readArea(out, house, dial);
    return list.length ? list : null;
  });
  return got ?? [];
}

/** While they're still filling in the rest: is this place on the map? What's around it is fetched meanwhile, so their first evening comes sooner. */
export async function lookAround(ctx: Ctx, place: string): Promise<Result> {
  // The map is somebody else's server, asked one thing a second at most: thirty places an hour each, and a ceiling for everyone
  const { data: may } = await db.rpc('ai_take_call', { p_user: ctx.userId, p_limit: 30, p_kind: 'maps', p_global_limit: 3000 });
  if (may !== true) return res({ found: null });
  const at = await findArea(place, ctx.country, { tz: ctx.timezone, home: true }).catch(() => undefined);
  if (at === undefined) return res({ found: null });
  if (!at) return res({ found: false });
  await placesAround(at, at.radius, place).catch(() => []);
  // What was understood, to be read back: "Mission District, San Francisco"
  return res({ found: true, country: at.country, name: at.name?.split(', ').slice(0, 2).join(', ') ?? null, ...(at.rough ? { rough: true } : {}) });
}

// ---------- Who they are ----------

const SETTINGS = 'user_id, timezone, country, lang, reminders_enabled, proactivity';
/** The two of them: whoever started it first, then the other (or what's known of someone who hasn't joined yet) */
async function sidesOf(r: Rhythm): Promise<{ lead: Side; other: Side }> {
  const ids = [r.user_a, r.user_b].filter(Boolean) as string[];
  const [{ data: ps }, { data: ss }, { data: prefs }] = await Promise.all([
    db.from('profiles').select('id, full_name, partner_name').in('id', ids),
    db.from('agent_settings').select(SETTINGS).in('user_id', ids),
    db.from('date_prefs').select('*').in('user_id', ids),
  ]);
  const leadId = ids.includes(r.started_by) ? r.started_by : r.user_a, otherId = ids.find(i => i !== leadId) ?? null;
  const side = (id: string | null, fallbackName: string | null): Side => {
    const p = ps?.find(x => x.id === id), s = ss?.find(x => x.user_id === id), d = prefs?.find(x => x.user_id === id);
    const guest = id !== leadId && !d?.place && !!r.guest_place;
    const phone = s?.timezone ?? null, country = (guest ? r.guest_country : d?.country) ?? countryOf(s?.country, phone);
    const at = guest ? { place: r.guest_place, lat: r.guest_lat, lng: r.guest_lng, zone: r.guest_tz } : { place: d?.place ?? null, lat: d?.lat ?? null, lng: d?.lng ?? null, zone: d?.lat != null && d?.lng != null && d?.country ? zoneAt(d.lat, d.lng, d.country) : null };
    return {
      id, name: first(p?.full_name) ?? fallbackName ?? 'Your partner', tag: s?.lang ?? null, country, tz: at.zone ?? phone ?? 'America/New_York', evenings: d?.evenings ?? [], picked: !!d?.evenings?.length,
      place: at.place, lat: at.lat, lng: at.lng, avoid: d?.avoid ?? null,
      // They asked for this themselves, or they let Bella write first
      reach: !!id && s?.reminders_enabled !== false && (id === r.started_by || proactivityOf(s?.proactivity) !== 'quiet'),
    };
  };
  const lead = side(leadId, null);
  const other = side(otherId, first(ps?.find(x => x.id === leadId)?.partner_name));
  // In one place, the other one's is the same place, whatever their phone says
  if (!r.apart) { other.tz = lead.tz; other.place = lead.place; other.lat = lead.lat; other.lng = lead.lng; other.country = lead.country; }
  return { lead, other };
}

export async function rhythmOf(ctx: Ctx): Promise<Rhythm | null> {
  if (ctx.partnerId) {
    const { user_a, user_b } = pairOf(ctx.userId, ctx.partnerId);
    const { data } = await db.from('date_rhythms').select('*').eq('user_a', user_a).eq('user_b', user_b!).maybeSingle();
    return data as Rhythm | null;
  }
  const { data } = await db.from('date_rhythms').select('*').eq('user_a', ctx.userId).is('user_b', null).maybeSingle();
  return data as Rhythm | null;
}
const nightsOf = async (r: { user_a: string; user_b: string | null }, limit = 40): Promise<Night[]> => {
  let q = db.from('date_nights').select('*').eq('user_a', r.user_a);
  q = r.user_b ? q.eq('user_b', r.user_b) : q.is('user_b', null);
  const { data } = await q.order('starts_at', { ascending: false }).limit(limit);
  return (data ?? []) as Night[];
};
/** The evening they're looking at: one waiting for answers, or one that's on and not over */
const current = (ns: Night[], now = new Date()): Night | null => ns.find(n => (n.status === 'open' && Date.parse(n.starts_at) > now.getTime()) || (n.status === 'on' && !isOver(n.starts_at, now))) ?? null;
const had = (ns: Night[], now = new Date()): Night[] => ns.filter(n => n.status === 'on' && isOver(n.starts_at, now));

// ---------- Planning ----------

const LIGHT: Partial<Record<Hint, (budget: number | null) => number | null>> = { cheaper: b => (b === null ? null : Math.floor(b / 2)) };

/** Ideas for this evening, best first: from the model if it answers, from the map alone if it doesn't */
async function ideasFor(r: Rhythm, sides: { lead: Side; other: Side }, e: Evening, o: { hint: string | null; tried: string[]; past: Night[]; calm?: boolean }): Promise<Kept[]> {
  const { lead, other } = sides;
  const id = wordsIdOf(lead.tag), apart = r.apart && !!other.place;
  const home = o.hint === 'home', budget = LIGHT[o.hint as Hint]?.(r.budget) ?? r.budget;
  const around = async (s: Side, radius = 2500) => (s.lat === null || s.lng === null || home ? [] : placesAround({ lat: s.lat, lng: s.lng, country: s.country }, radius, s.place ?? ''));
  const ids = [lead.id, other.id].filter(Boolean) as string[];
  const [near, far, { data: rows }, { data: occ }] = await Promise.all([
    around(lead, (await findArea(lead.place ?? '', lead.country, { tz: lead.tz, home: true }).catch(() => null))?.radius), apart ? around(other, (await findArea(other.place ?? '', other.country, { tz: other.tz, home: true }).catch(() => null))?.radius) : Promise.resolve([] as Place[]),
    db.from('journal_entries').select('id, user_id, content, title, mood, is_shared, tags, created_at').in('user_id', ids).eq('is_shared', true).order('created_at', { ascending: false }).limit(120),
    db.from('occasions').select('label, kind, month, day, year, repeats_yearly').in('user_id', ids).eq('kind', 'anniversary'),
  ]);
  const all = (rows ?? []) as EntryRow[], names: Record<string, string> = { [lead.id!]: lead.name, ...(other.id ? { [other.id]: other.name } : {}) };
  // Only what both can see: this is read by both of them
  const shared = other.id ? sharedBetween(lead.id!, other.id, all) : all.filter(x => x.is_shared && x.content?.trim() && !x.tags?.some(t => t.startsWith('system_')));
  const words = shared.length ? entriesBlock(shared, names, '__nobody__', lead.tz, 30) : '';
  const past = had(o.past), been = past.flatMap(n => [...n.idea.stops, ...(n.idea.theirs ? [n.idea.theirs] : [])].map(s => s.name));
    const avoid = [lead, other].filter(s => s.avoid).map(s => `${s.name}: ${s.avoid}`);
  const at = onClock(e.starts_at, lead.tz), theirs = onClock(e.starts_at, other.tz);
  const list = (ps: Place[], on: typeof at, s: Side, start: number) => shortlist(ps, {
    at: on, been: [...been, ...o.tried], words, avoid: avoid.join(' '), seed: `${r.id}:${e.day}:${o.tried.length}`, start, eat: apart ? 22 : 34, rest: apart ? 14 : 20,
    near: o.hint === 'closer' && s.lat !== null ? { lat: s.lat, lng: s.lng! } : null, holiday: !!holidayOn(s.country, on.date),
  });
  const feast = holidayOn(lead.country, at.date) ?? (apart ? holidayOn(other.country, theirs.date) : null);
  const a = list(near, at, lead, 1), b = apart ? list(far, theirs, other, a.length + 1) : [];
  const lists: [Choice[], Choice[]] = [a, b];

  const say = (iso: string, tz: string) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  // An anniversary within three days either side: she knows, and plans like it
  const [y, m, d] = addDays(e.day, -3).split('-').map(Number), from = { y, m, d };
  const anniversary = ((occ ?? []) as StoredOccasion[]).map(x => { const n = nextOccurrence(x, from); return n ? daysBetween(from, n) - 3 : 99; }).find(x => x <= 3);
  const raw = await jsonAnswer('You are Bella, the AI in Belluh, who plans dates for couples. Answer with JSON only.', planPrompt({
    names: [lead.name, other.name], clocks: [say(e.starts_at, lead.tz), apart ? say(e.starts_at, other.tz) : null], places: [lead.place ?? 'home', apart ? other.place : null], lists, apart,
    budget, currency: currencyOf(lead.country), avoid, shared: words, facts: factsBlock(all.filter(x => x.is_shared), names),
    past: past.slice(0, 8).map(n => ({ title: wordsIn(n.idea, 'en').title, felt: feltTogether(n.felt_a, n.felt_b) })), tried: o.tried.slice(-8),
    near: [
      anniversary === undefined ? null : anniversary === 0 ? 'It is their anniversary that day.' : `Their anniversary is ${Math.abs(anniversary)} day${Math.abs(anniversary) === 1 ? '' : 's'} ${anniversary > 0 ? 'after' : 'before'} it.`,
      feast ? `That day is ${feast}: many places keep other hours, are full or are closed, so the hours in the lists may not hold. Let the evening belong to that day, and prefer what works without a booking.` : null,
    ].filter(Boolean).join(' ') || null,
    customs: KITS[lead.country]?.culture ?? '', language: LANGUAGE[id], hint: o.hint,
  }), PLAN_SCHEMA, [], { calm: o.calm }).catch(() => null);
  const good = readIdeas(raw, { lists, apart, budget, avoid, lang: id, start: at });
  if (good.length) return good.map(i => ({ ...i, lead: lead.id! }));
  const w = dateWords(lead.tag);
  const plain = plainIdea(lists, { apart, budget, lang: id, title: (x, z) => (z ? fillIn(w.title2, { first: x, second: z }) : x).slice(0, 90) });
  return plain ? [{ ...plain, lead: lead.id! }] : [];
}

/** The same idea in the other one's language, when they read Belluh in different ones */
async function inBoth(idea: Kept, sides: { lead: Side; other: Side }): Promise<Kept> {
  const need = [...new Set([sides.lead, sides.other].filter(s => s.id).map(s => wordsIdOf(s.tag)))].filter(l => !idea.words[l]);
  if (!need.length || idea.plain) return idea;
  const from = wordsIn(idea, idea.lang), words = { ...idea.words };
  for (const l of need) {
    const out = await jsonAnswer('You translate short, warm messages naturally and faithfully. Answer with JSON only.',
      `Rewrite these words about a date for two people in ${LANGUAGE[l] ?? 'plain, warm English'}, the way someone there would say it to friends. Keep the names of people and places exactly. Keep empty strings empty and the list the same length.\n\n${JSON.stringify({ title: from.title, how: from.how ?? '', why: from.why ?? '', ask: from.ask ?? '', kinds: from.kinds })}`,
      { type: 'OBJECT', properties: { title: { type: 'STRING' }, how: { type: 'STRING' }, why: { type: 'STRING' }, ask: { type: 'STRING' }, kinds: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['title', 'how', 'why', 'ask', 'kinds'] }).catch(() => null) as any;
    const s = (v: unknown, max: number) => (typeof v === 'string' && v.trim() && v.length <= max ? v.replace(/\s+/g, ' ').trim() : null);
    const title = s(out?.title, 90);
    if (title) words[l] = { title, how: from.how ? s(out.how, 420) : null, why: from.why ? s(out.why, 320) : null, ask: from.ask ? s(out.ask, 220) : null, kinds: Array.isArray(out.kinds) && out.kinds.length === from.kinds.length ? out.kinds.map((k: unknown) => s(k, 50) ?? '') : from.kinds };
  }
  return { ...idea, words };
}

const person = (s: Side): Person => ({ evenings: s.evenings, tz: s.tz, country: s.country });
const nextFor = (r: Rhythm, s: { lead: Side; other: Side }, ns: Night[], now: Date): Evening | null => {
  const last = [...ns].sort((a, b) => (a.on_day < b.on_day ? 1 : -1))[0];
  return pickEvening({
    // "Not this week" is about this week: the next one comes a week later, also for two people who go out once a month
    every: last?.status === 'off' && last.no_by ? 'week' : r.every,
    a: { ...person(s.lead), evenings: s.lead.evenings.length ? s.lead.evenings : [4, 5, 6] }, b: s.other.id || r.apart ? person(s.other) : null, apart: r.apart && !!s.other.place, hour: r.hour,
    last: last?.on_day ?? null, now,
  });
};

/** Plans one evening and keeps it. Null when there's nothing good yet; she looks again later. */
async function plan(r: Rhythm, ns: Night[], now: Date, o: { evening?: Evening | null; told?: string; changed?: string | null } = {}): Promise<Night | null> {
  const s = await sidesOf(r), e = o.evening ?? nextFor(r, s, ns, now);
  if (!e) return null;
  // Planned in the night there's time for the best one; with one of them looking at it, whoever is quick
  const ideas = await ideasFor(r, s, e, { hint: null, tried: [], past: ns, calm: !o.told });
  if (!ideas.length) return null;
  const idea = await inBoth(ideas[0], s);
  const { data, error } = await db.from('date_nights').insert({
    rhythm_id: r.id, user_a: r.user_a, user_b: r.user_b, on_day: e.day, starts_at: e.starts_at, apart: r.apart && !!s.other.place, idea, spare: ideas.slice(1),
    // One is looking at it right now; the other had heard of the evening this one replaces, so they hear about it as soon as they're up
    said: { ...(o.told ? { [`${sideKey(r, o.told)}:idea`]: now.toISOString() } : {}), ...(o.changed ? { [`${sideKey(r, o.changed)}:changed`]: now.toISOString() } : {}) },
  }).select('*').single();
  if (error) { if (error.code !== '23505') console.error('date night', error.code, error.message); return null; }
  return data as Night;
}

// ---------- What they see ----------

const localStart = (iso: string, tz: string) => { const c = onClock(iso, tz); return `${c.date}T${String(Math.floor(c.minutes / 60)).padStart(2, '0')}:${String(c.minutes % 60).padStart(2, '0')}`; };
/** Somewhere two people would want a table: the first stop that serves food, or a bar */
const tableAt = (n: Night): Stop | null => (n.apart ? null : n.idea.stops.find(s => s.sort === 'eat') ?? null);
/** "Mission District, San Francisco, CA" → "San Francisco" */
const cityIn = (place: string | null): string => { const p = (place ?? '').split(',').map(x => x.trim()).filter(Boolean); return (p.length > 1 && /^[A-Za-z]{2}$/.test(p.at(-1)!) ? p.at(-2) : p.at(-1)) ?? ''; };
function bookUrl(s: Stop, place: string | null, country: string, iso: string, tz: string): string | null {
  const args = { what: s.name, where: cityIn(place), people: 2, start: localStart(iso, tz) };
  return (regionLinks('table', args, country) ?? tableLinks(args, tz))[0]?.url ?? s.web;
}

async function nightView(n: Night, me: string, sides: { lead: Side; other: Side }, tag: string | null): Promise<NightView> {
  const lang = wordsIdOf(tag), w = wordsIn(n.idea, lang), mineIsLead = n.idea.lead === me || !n.user_b, my = sides.lead.id === me ? sides.lead : sides.other, their = my === sides.lead ? sides.other : sides.lead;
  const view = (s: Stop, kind: string, country: string): StopView => ({ name: s.name, en: s.en, kind, icon: s.icon, at: s.at, map: mapLink(s, country), web: s.web, until: s.until, sort: s.sort, sure: s.sure });
  const leadStops = n.idea.stops.map((s, i) => view(s, w.kinds[i] ?? '', sides.lead.country));
  const far = n.idea.theirs ? view(n.idea.theirs, w.kinds[n.idea.stops.length] ?? '', sides.other.country) : null;
  const t = tableAt(n), country = sides.lead.country;
  let book: NightView['book'] = null;
  if (t) {
    const { data: b } = await db.from('bookings').select('user_id, status, call_status, call_summary, confirmed_by, confirm_ref').eq('night_id', n.id).neq('status', 'dismissed').order('created_at', { ascending: false }).limit(1).maybeSingle();
    const booked = b?.status === 'booked';
    book = {
      state: booked ? 'booked' : b?.call_status === 'calling' ? 'calling' : b?.call_status === 'failed' ? 'failed' : 'none',
      by: booked ? (b!.confirmed_by === 'bella' ? 'bella' : b!.user_id === me ? 'me' : 'partner') : null, ref: booked ? b!.confirm_ref ?? null : null,
      note: b?.call_status === 'failed' ? String(b.call_summary ?? '').slice(0, 200) || null : null,
      call: callsOn() && country === 'US' && !!t.phone && b?.call_status !== 'failed', url: bookUrl(t, sides.lead.place, country, n.starts_at, sides.lead.tz),
    };
  }
  const a = n.user_a === me;
  return {
    id: n.id, status: n.status as 'open' | 'on', starts_at: n.starts_at, tz: my.tz, title: w.title, how: w.how, why: w.why, ask: w.ask,
    stops: mineIsLead || !far ? leadStops : [far], theirs: far ? (mineIsLead ? far : leadStops[0] ?? null) : null, walk: n.idea.walk,
    cost: n.idea.cost ? money(n.idea.cost, currencyOf(country), tagFor(tag)) : null, free: n.idea.cost === 0, home: n.idea.home, plain: !!n.idea.plain,
    mine: !!(a ? n.in_a : n.in_b), partner: !!(a ? n.in_b : n.in_a), more: n.swaps < MAX_SWAPS, apart: n.apart, their_tz: n.apart ? their.tz : null, plan: n.plan_id, book,
  };
}

/** Sold to these two: where each of them is. When one of them is where it isn't sold yet, it's free for both. */
const soldTo = (s: { lead: Side; other: Side }): boolean => soldIn(s.lead.country) && soldIn(s.other.country);
/** The country whose price is theirs: where their evenings are, if they've said, else where they live. The card and the
 *  checkout both ask here, so what's shown is what's paid. */
export async function priceFor(ctx: Ctx): Promise<{ country: string; sold: boolean }> {
  const r = await rhythmOf(ctx);
  if (!r) return { country: ctx.country, sold: soldAt(ctx.country, ctx.timezone) };
  const s = await sidesOf(r);
  return { country: (s.lead.id === ctx.userId ? s.lead : s.other).country, sold: soldTo(s) };
}

/** A year of dates at their rhythm, and what each comes to */
function season(country: string, every: Every, tag: string): { season: number; each: string } {
  const p = duoIn(country), n = SEASON[every] ?? SEASON.week;
  return { season: n, each: money(eachOf(p.year, n, p.currency), p.currency, tag) };
}

export async function datesView(ctx: Ctx, now = new Date()): Promise<DateView> {
  const r = await rhythmOf(ctx);
  const { data: s } = await db.from('agent_settings').select('lang').eq('user_id', ctx.userId).maybeSingle();
  const tag = s?.lang ?? null;
  const base = { partner: ctx.partnerName, solo: !ctx.partnerId, country: ctx.country, currency: currencyOf(ctx.country), spends: spends(ctx.country).map(n => ({ n, text: money(n, currencyOf(ctx.country), tagFor(tag)) })), out_at: outAt(ctx.country) };
  if (!r) {
    const pay = await payView(db, ctx.userId, ctx.partnerId, ctx.country, tagFor(tag), soldAt(ctx.country, ctx.timezone));
    return { ...base, setup: null, night: null, after: null, past: [], count: 0, pay: { ...pay, left: pay.on && !pay.duo ? FREE_DATES : null, stopped: false, ...season(ctx.country, 'week', tagFor(tag)) } };
  }
  const [sides, ns] = await Promise.all([sidesOf(r), nightsOf(r)]);
  const me = sides.lead.id === ctx.userId ? sides.lead : sides.other, them = me === sides.lead ? sides.other : sides.lead;
  const pay = await payView(db, ctx.userId, ctx.partnerId, me.country, tagFor(tag), soldTo(sides));
  const cur = current(ns, now), done = had(ns, now), a = r.user_a === ctx.userId, lang = wordsIdOf(tag);
  const waiting = done.find(n => !(a ? n.felt_a : n.felt_b) && now.getTime() - Date.parse(n.starts_at) < 5 * 86_400_000);
  const country = sides.lead.country, left = pay.on && !pay.duo ? Math.max(0, FREE_DATES - done.length) : null;
  return {
    ...base, country, currency: currencyOf(country), spends: spends(country).map(n => ({ n, text: money(n, currencyOf(country), tagFor(tag)) })), out_at: outAt(country),
    setup: {
      every: r.every, evenings: me.evenings, hour: r.hour, budget: r.budget, place: me.place, their_place: r.apart ? them.place : null, avoid: me.avoid, apart: r.apart,
      paused: !!r.paused_at, mine: r.started_by === ctx.userId, picked: me.picked,
    },
    night: cur ? await nightView(cur, ctx.userId, sides, tag) : null,
    after: !cur || cur.status !== 'on' || Date.parse(cur.starts_at) - now.getTime() > 86_400_000 ? (waiting ? { id: waiting.id, title: wordsIn(waiting.idea, lang).title, starts_at: waiting.starts_at, tz: me.tz } : null) : null,
    past: done.slice(0, 30).map(n => ({ title: wordsIn(n.idea, lang).title, starts_at: n.starts_at, tz: me.tz, places: [...n.idea.stops, ...(n.idea.theirs ? [n.idea.theirs] : [])].map(x => x.name), loved: n.felt_a === 'loved' && n.felt_b === 'loved', icon: (n.idea.stops[0] ?? n.idea.theirs)?.icon ?? null })),
    count: done.length, pay: { ...pay, left, stopped: left === 0 && !cur, ...season(me.country, r.every, tagFor(tag)) },
  };
}

// ---------- Telling them ----------

const sideKey = (n: { user_a: string }, id: string): 'a' | 'b' => (n.user_a === id ? 'a' : 'b');
const once = async (n: Night, id: string, what: string): Promise<boolean> => (await db.rpc('date_say_once', { p_night: n.id, p_who: sideKey(n, id), p_what: what })).data === true;

/** Where, as it's said in a message: "Taishoken, then Dolores Park, 6 min on foot." */
function whereLine(n: Night, to: Side, other: Side): string {
  const w = dateWords(to.tag), i = n.idea;
  if (i.home) return w.home;
  if (i.theirs) {
    const mine = i.lead === to.id ? i.stops[0] : i.theirs, theirs = i.lead === to.id ? i.theirs : i.stops[0];
    return fillIn(w.apart, { mine: mine.name, name: other.name, theirs: theirs.name });
  }
  const [a, b] = i.stops;
  return b ? fillIn(w.then, { first: a.name, second: b.name, n: i.walk ?? 5 }) : `${a.name}${/[ぁ-んァ-ン一-龥]/.test(w.home) ? '。' : '.'}`;
}
function ideaLines(n: Night, to: Side, other: Side, sides: { lead: Side }): string[] {
  const w = dateWords(to.tag), words = wordsIn(n.idea, wordsIdOf(to.tag));
  const cost = n.idea.cost ? fillIn(w.cost, { cost: money(n.idea.cost, currencyOf(sides.lead.country), tagFor(to.tag)) }) : n.idea.cost === 0 ? w.free : null;
  return [`${whenText(n.starts_at, to.tz, to.tag)}: ${words.title}.`, n.idea.plain && !n.idea.theirs && n.idea.stops.length < 2 ? null : whereLine(n, to, other), words.how, words.why, cost].filter(Boolean) as string[];
}

/** One message about their dates: in their thread, on their phone, and by text. `reply` is only for texting; the app has
 *  buttons. `quietly`: only in the thread, because it's night where they are. */
async function tell(to: Pick<Side, 'id' | 'reach'>, text: string, meta: object, reply: string | null = null, o: { push?: string; quietly?: boolean; url?: string } = {}): Promise<void> {
  await addMessage(to.id!, 'belluh', text, { kind: 'date', ...meta });
  if (to.reach && !o.quietly) await notify(to.id, reply ? `${text}\n\n${reply}` : text, { title: 'Bella', push: o.push ?? text.split('\n')[0], tag: 'date', url: o.url ?? '/' });     // Home, where the evening and its buttons are
}
/** The same about one evening, said once */
async function send(n: Night, to: Side, what: string, text: string, reply: string | null = null, o: { push?: string; quietly?: boolean } = {}): Promise<boolean> {
  if (!to.id || !(await once(n, to.id, what))) return false;
  await tell(to, text, { night_id: n.id, about: what.split(':')[0], week: `${n.id}:${what}` }, reply, o);
  return true;
}
const ideaKey = (n: Night) => `idea${n.swaps ? `:${n.swaps}` : ''}`;

/** The idea, to one of them. `why` it comes now: it's the first ever, their partner said yes, or it's simply the next one. */
async function tellIdea(n: Night, to: Side, other: Side, sides: { lead: Side; other: Side }, r: Rhythm, firstEver: boolean): Promise<boolean> {
  const w = dateWords(to.tag), k = sideKey(n, to.id!), theirsIn = !!(k === 'a' ? n.in_b : n.in_a), heard = Object.keys(n.said).some(x => x.startsWith(`${k}:idea`));
  const head = heard ? w.fresh : n.said[`${k}:changed`] ? fillIn(w.changed, { name: other.name }) : firstEver && r.started_by !== to.id ? fillIn(w.first, { name: other.name, every: w.every[r.every] }) : null;
  const lines = ideaLines(n, to, other, sides);
  const tail = theirsIn ? fillIn(w.partnerIn, { name: other.name }) : null;
  const sent = await send(n, to, ideaKey(n), [head, ...lines, tail].filter(Boolean).join('\n'), w.reply, { push: `${theirsIn ? `${fillIn(w.partnerIn, { name: other.name })} ` : ''}${lines[0]}` });
  if (sent) await db.from('agent_activity').insert({ user_id: to.id, action: 'planned_date', detail: wordsIn(n.idea, wordsIdOf(to.tag)).title.slice(0, 200), ok: true });   // nothing she does on her own is out of sight
  return sent;
}

/** "It's on", with the table to book for whoever reads it on their phone. `here`: they just said yes, so it's on their screen. */
async function tellOn(n: Night, to: Side, sides: { lead: Side }, now: Date, here = false): Promise<boolean> {
  const w = dateWords(to.tag), t = tableAt(n), text = fillIn(w.on, { when: whenText(n.starts_at, to.tz, to.tag, now), title: wordsIn(n.idea, wordsIdOf(to.tag)).title });
  const url = t && !(callsOn() && sides.lead.country === 'US' && t.phone) ? bookUrl(t, sides.lead.place, sides.lead.country, n.starts_at, sides.lead.tz) : null;
  return send(n, to, 'on', text, url ? fillIn(w.book, { url }) : null, { quietly: here });
}

/** Both are in: it goes in both calendars, and each hears it's on (in the morning, if it's night where they are) */
async function makeItReal(n: Night, sides: { lead: Side; other: Side }, justSaid: string, now: Date): Promise<void> {
  const { lead, other } = sides, w = wordsIn(n.idea, wordsIdOf(lead.tag));
  const details = [...n.idea.stops, ...(n.idea.theirs ? [n.idea.theirs] : [])].map(s => [s.name, s.at].filter(Boolean).join(', ')).join('\n') || w.how || null;
  const { data: p } = await db.from('plans').insert({
    created_by: lead.id, partner_id: other.id, title: w.title.slice(0, 140), details: details?.slice(0, 1000) ?? null, options: [{ id: 'a', starts_at: n.starts_at, minutes: MINUTES, label: null }],
    status: 'confirmed', chosen_option: 'a', timezone: lead.tz,
  }).select('id').single();
  if (p) await db.from('date_nights').update({ plan_id: p.id }).eq('id', n.id);
  for (const to of [lead, other]) if (to.id === justSaid || awake(to, now)) await tellOn(n, to, sides, now, to.id === justSaid);
}

// ---------- What they do ----------

/** A table that's still theirs for an evening that isn't happening: said once to whoever called it off, and nothing reminds them of it later */
async function leftTable(n: Night, tag: string | null): Promise<string | null> {
  const { data: bs } = await db.from('bookings').update({ status: 'dismissed' }).eq('night_id', n.id).in('status', ['prepared', 'booked']).select('place, title, booked_at');
  const b = bs?.find(x => x.booked_at);
  return b ? fillIn(dateWords(tag).tableStill, { place: b.place ?? b.title }) : null;
}
/** Takes an evening back because something about it changed (the place, the day, a pause). It's as if it never was: not one
 *  they had, not one they turned down, and not one nobody answered. Says whether the other one had heard of it. */
async function takeBack(n: Night, by: Side, other: Side, now: Date): Promise<{ heard: boolean; table: string | null }> {
  const k = other.id && sideKey(n, other.id), heard = !!k && (n.status === 'on' || !!n[`in_${k}`] || Object.keys(n.said).some(x => x.startsWith(`${k}:`)));
  const table = await leftTable(n, by.tag);
  if (n.plan_id) await db.from('plans').update({ status: 'cancelled', updated_at: now.toISOString() }).eq('id', n.plan_id);
  await db.from('date_nights').delete().eq('id', n.id);
  return { heard, table };
}
/** The other one had heard of the evening that changed: this is what it is now, or that it's off. In the morning, if it's night where they are. */
async function tellChange(n: Night | null, other: Side, by: Side, sides: { lead: Side; other: Side }, r: Rhythm, now: Date): Promise<void> {
  if (n) { if (awake(other, now)) await tellIdea(n, other, by, sides, r, false); return; }
  await tell(other, fillIn(dateWords(other.tag).offTheirs, { name: by.name }), { about: 'off' }, null, { quietly: !awake(other, now) });
}

/** Sets it up, or changes it, and has the first evening ready straight away */
export async function startDates(ctx: Ctx, raw: unknown, o: { resume?: boolean } = {}, now = new Date()): Promise<Result> {
  const s = readSetup(raw), had_ = await rhythmOf(ctx), sides = had_ && await sidesOf(had_);
  const iLead = !sides || sides.lead.id === ctx.userId, my = sides && (iLead ? sides.lead : sides.other);
  const { data: rows } = await db.from('date_prefs').select('*').in('user_id', [ctx.userId, ctx.partnerId].filter(Boolean) as string[]);
  const mine = rows?.find(x => x.user_id === ctx.userId), theirs = rows?.find(x => x.user_id === ctx.partnerId);

  // Where I go out: what I said just now, or what's known already, whichever of us said it
  const known = my?.place && my.lat != null && my.lng != null ? my : mine?.place && mine.lat != null ? mine : null, place = s.place ?? known?.place ?? null;
  if (!place) return res({ error: 'place', need: 'place' }, 400);
  const looked = (p: string, country: string | null, o = {}) => findArea(p, country, o).catch(e => { if (e instanceof MapDown) return 'down' as const; throw e; });
  const at = s.place || !known ? await looked(place, ctx.country, { tz: ctx.timezone, home: true }) : null;
  if (at === 'down') return res({ error: 'map' }, 503);
  if (!at && (s.place || !known)) return res({ error: 'place', need: 'place' }, 422);
  const spot = (p: string, x: { lat: number; lng: number; country: string }) => ({ place: p, lat: x.lat, lng: x.lng, country: x.country });
  const me = spot(place, (at ?? known) as { lat: number; lng: number; country: string }), nowhere = { place: null, lat: null, lng: null, country: null };

  // Two places: what was said, or simply what the map says about where each of us said they go out
  let apart = had_?.apart ?? false, them: Found | null = null;
  if (s.theirPlace) {
    const far = await looked(s.theirPlace, null);
    if (far === 'down') return res({ error: 'map' }, 503);
    them = far;
    if (!them) return res({ error: 'their_place', need: 'their_place' }, 422);
    apart = metres(me, them) > 60_000;
  } else if (s.theirPlace === null) apart = false;
  else if (s.place && theirs?.place && theirs.lat != null && theirs.lng != null) apart = metres(me, theirs) > 60_000;

  // In one place, where you go out is one thing, whoever changes it. It's kept with the one who started this.
  const save = (id: string, fields: object) => db.from('date_prefs').upsert({ user_id: id, ...fields, updated_at: now.toISOString() }, { onConflict: 'user_id' });
  const evenings = s.evenings ?? (mine?.evenings?.length ? mine.evenings : null) ?? (had_ ? [] : [4, 5, 6]), saidWhere = !!s.place || s.theirPlace !== undefined;
  await save(ctx.userId, { evenings, ...(iLead || apart ? me : nowhere), ...(s.avoid !== undefined ? { avoid: s.avoid } : {}) });
  if (!iLead && !apart && saidWhere) await save(sides!.lead.id!, me);
  if (iLead && !apart && theirs?.place && saidWhere) await save(ctx.partnerId!, nowhere);
  // Theirs goes with them if they've said where themselves; until then it's kept beside the rhythm, also for someone who hasn't joined
  const theirRow = !!them && apart && !!ctx.partnerId && (!iLead || !!theirs?.place);
  if (theirRow) await save(ctx.partnerId!, spot(s.theirPlace!, them!));
  const guest: Partial<Rhythm> = them && apart && !theirRow ? { guest_place: s.theirPlace, guest_lat: them.lat, guest_lng: them.lng, guest_country: them.country, guest_tz: them.tz }
    : saidWhere && !apart ? { guest_place: null, guest_lat: null, guest_lng: null, guest_country: null, guest_tz: null } : {};

  const go = !had_ || !!o.resume;
  const fields = { ...(s.every ? { every: s.every } : {}), ...(s.hour !== undefined ? { hour: s.hour } : {}), ...(s.budget !== undefined ? { budget: s.budget } : {}), ...guest, apart, ...(go ? { paused_at: null } : {}), not_before: null, updated_at: now.toISOString() };
  let r = had_;
  if (had_) { const { data } = await db.from('date_rhythms').update(fields).eq('id', had_.id).select('*').single(); r = data as Rhythm; }
  else {
    const pair = pairOf(ctx.userId, ctx.partnerId);
    const { data, error } = await db.from('date_rhythms').insert({ ...pair, started_by: ctx.userId, every: 'two_weeks', budget: spends(at?.country ?? ctx.country)[2], ...fields }).select('*').single();
    if (error && error.code !== '23505') { console.error('rhythm', error.code, error.message); return res({ error: 'failed' }, 500); }
    r = (data as Rhythm) ?? await rhythmOf(ctx);
  }
  if (!r) return res({ error: 'failed' }, 500);
  if (r.paused_at) return res({ dates: await datesView(ctx, now) });

  const ns = await nightsOf(r), cur = current(ns, now);
  // What they changed matters to the idea on the table: it's planned again, for an evening that still suits. Which
  // evenings are good only matters if this one isn't, and never after they've said yes to it.
  const saidYes = !!cur && !!cur[`in_${sideKey(cur, ctx.userId)}`], day = !!cur && !!s.evenings && !saidYes && !s.evenings.includes(onClock(cur.starts_at, my?.tz ?? ctx.timezone).weekday);
  if (cur?.status === 'open' && had_ && (saidWhere || s.budget !== undefined || s.hour !== undefined || day)) {
    const both = await sidesOf(r), by = both.lead.id === ctx.userId ? both.lead : both.other, other = by === both.lead ? both.other : both.lead;
    const { heard } = await takeBack(cur, by, other, now);
    const n = await planNow(ctx, r, ns.filter(n => n.id !== cur.id), now, heard ? other.id : null);
    if (heard) await tellChange(n, other, by, both, r, now);
  } else if (!cur) await planNow(ctx, r, ns, now);
  return res({ dates: await datesView(ctx, now) });
}

/** An evening right now, while they're looking, if they may have one and nothing says it's the wrong moment */
async function planNow(ctx: Ctx, r: Rhythm, ns: Night[], now: Date, changed: string | null = null): Promise<Night | null> {
  const s = await sidesOf(r);
  if (!(await mayGoOn(r, s, ns, now))) return null;
  const e = nextFor(r, s, ns, now);
  // The first one always; after that only when it's time, so changing a setting doesn't bring next month's date today
  if (!e || (ns.length && !dueToPlan(e, now))) return null;
  if (r.user_b && await eitherMayBeUnsafe([r.user_a, r.user_b])) { await hold(r, 24, now); return null; }
  const n = await plan(r, ns, now, { evening: e, told: ctx.userId, changed });
  if (!n) await hold(r, 1, now);
  return n;
}
/** When she'll look again. The same field for every reason, so it says nothing about why. */
const hold = async (r: Rhythm, hours: number, now: Date): Promise<void> => { await db.from('date_rhythms').update({ not_before: new Date(now.getTime() + hours * 3_600_000).toISOString() }).eq('id', r.id); };

/** The free ones, then Duo. Nobody is limited while payments are off. */
async function mayGoOn(r: Rhythm, s: { lead: Side; other: Side }, ns: Night[], now: Date): Promise<boolean> {
  if (!soldTo(s) || had(ns, now).length < FREE_DATES || !(await paymentsOn(db))) return true;
  return (await subsOf(db, [r.user_a, r.user_b].filter(Boolean) as string[])).some(s => covers(s, now));
}

const mineIn = async (ctx: Ctx, nightId: string): Promise<{ n: Night; r: Rhythm | null } | null> => {
  if (!/^[0-9a-f-]{36}$/i.test(nightId)) return null;
  const { data: n } = await db.from('date_nights').select('*').eq('id', nightId).maybeSingle();
  if (!n || (n.user_a !== ctx.userId && n.user_b !== ctx.userId)) return null;
  const { data: r } = n.rhythm_id ? await db.from('date_rhythms').select('*').eq('id', n.rhythm_id).maybeSingle() : { data: null };
  return { n: n as Night, r: r as Rhythm | null };
};

/** "I'm in", "Another idea" or "Not this week" */
export async function answerDate(ctx: Ctx, nightId: string, answer: string, hint: string | null = null, now = new Date()): Promise<Result> {
  const got = await mineIn(ctx, nightId);
  if (!got || !got.r) return res({ error: 'Not found' }, 404);
  const { r } = got, key = sideKey(got.n, ctx.userId), stamp = now.toISOString();
  let n = got.n;
  const view = async (extra: object = {}) => res({ dates: await datesView(ctx, now), ...extra });
  if (Date.parse(n.starts_at) < now.getTime()) return view();
  const sides = await sidesOf(r), me = sides.lead.id === ctx.userId ? sides.lead : sides.other, them = me === sides.lead ? sides.other : sides.lead;

  if (answer === 'in') {
    if (n.status !== 'open') return view();
    const { data } = await db.from('date_nights').update({ [`in_${key}`]: stamp, updated_at: stamp }).eq('id', n.id).eq('status', 'open').select('*').maybeSingle();
    if (!data) return view();
    n = data as Night;
    if (n.in_a && n.in_b) {
      // Two yeses in the same second make one evening
      const { data: won } = await db.from('date_nights').update({ status: 'on', updated_at: stamp }).eq('id', n.id).eq('status', 'open').select('*').maybeSingle();
      if (won) await makeItReal(won as Night, sides, ctx.userId, now);
    } else if (them.id && awake(them, now)) await tellIdea(n, them, me, sides, r, await isFirst(n));
    return view();
  }

  if (answer === 'other') {
    if (n.status !== 'open') return view();
    if (n.swaps >= MAX_SWAPS) return view({ no_more: true });
    const seen = [...n.tried, wordsIn(n.idea, n.idea.lang).title, ...n.idea.stops.map(s => s.name)];
    let next: Kept | undefined, spare = n.spare;
    if (!hint && spare.length) { next = spare[0]; spare = spare.slice(1); }
    else {
      const ns = await nightsOf(r), e: Evening = { day: n.on_day, starts_at: n.starts_at, shared: true };
      const fresh = await ideasFor(r, sides, e, { hint, tried: seen, past: ns });
      next = fresh[0]; spare = fresh.slice(1);
      if (!next && n.spare.length) { next = n.spare[0]; spare = n.spare.slice(1); }
    }
    if (!next) return view({ no_more: true });
    next = await inBoth(next, sides);
    // A new idea is nobody's yes yet, and whoever heard about the last one hears about this one when there's a yes to go with it
    await db.from('date_nights').update({ idea: next, spare, tried: seen.slice(-30), swaps: n.swaps + 1, in_a: null, in_b: null, said: { ...n.said, [`${key}:idea:${n.swaps + 1}`]: stamp }, updated_at: stamp }).eq('id', n.id).eq('swaps', n.swaps).eq('status', 'open');
    return view();
  }

  if (answer === 'no') {
    const { data } = await db.from('date_nights').update({ status: 'off', no_by: ctx.userId, updated_at: stamp }).eq('id', n.id).neq('status', 'off').select('*').maybeSingle();
    if (data && n.plan_id) await db.from('plans').update({ status: 'cancelled', updated_at: stamp }).eq('id', n.plan_id);
    // Only if they'd heard about it; and never why
    if (data && them.id && Object.keys(n.said).some(k => k.startsWith(`${sideKey(n, them.id!)}:`))) await send(n, them, 'off', fillIn(dateWords(them.tag).offTheirs, { name: me.name }), null, { quietly: !awake(them, now) });
    const said = data ? await leftTable(n, me.tag) : null;
    return view(said ? { said } : {});
  }
  return res({ error: 'Bad answer' }, 400);
}
/** The first evening these two ever had an idea for */
const isFirst = async (n: Night): Promise<boolean> => { const { count } = await db.from('date_nights').select('id', { count: 'exact', head: true }).eq('rhythm_id', n.rhythm_id!); return (count ?? 1) <= 1; };

/** How it was, for Bella only. The other one never sees it, unless both loved it. */
export async function feltDate(ctx: Ctx, nightId: string, felt: string, now = new Date()): Promise<Result> {
  if (felt !== 'loved' && felt !== 'fine' && felt !== 'not_us') return res({ error: 'Bad answer' }, 400);
  const got = await mineIn(ctx, nightId);
  if (!got) return res({ error: 'Not found' }, 404);
  await db.from('date_nights').update({ [`felt_${sideKey(got.n, ctx.userId)}`]: felt, updated_at: now.toISOString() }).eq('id', got.n.id);
  return res({ dates: await datesView(ctx, now) });
}

export async function pauseDates(ctx: Ctx, paused: boolean, now = new Date()): Promise<Result> {
  const r = await rhythmOf(ctx);
  if (!r) return res({ error: 'Not found' }, 404);
  await db.from('date_rhythms').update({ paused_at: paused ? now.toISOString() : null, not_before: null, updated_at: now.toISOString() }).eq('id', r.id);
  const ns = await nightsOf(r), cur = current(ns, now);
  if (paused && cur?.status === 'open') {
    // An evening that's on stays on. One that was still a question goes, and the other one hears why it did, if they'd heard of it.
    const s = await sidesOf(r), by = s.lead.id === ctx.userId ? s.lead : s.other, other = by === s.lead ? s.other : s.lead;
    if ((await takeBack(cur, by, other, now)).heard) await tell(other, fillIn(dateWords(other.tag).pausedBy, { name: by.name }), { about: 'paused' }, null, { quietly: !awake(other, now) });
  } else if (!paused && !cur) await planNow(ctx, { ...r, paused_at: null }, ns, now);
  return res({ dates: await datesView(ctx, now) });
}

/** "We've booked it": the table is theirs, and the other one sees it too */
export async function bookedDate(ctx: Ctx, nightId: string): Promise<Result> {
  const got = await mineIn(ctx, nightId), t = got && tableAt(got.n);
  if (!got || !t) return res({ error: 'Not found' }, 404);
  const { data: b } = await db.from('bookings').select('id').eq('night_id', nightId).eq('status', 'booked').limit(1);
  if (!b?.length) await db.from('bookings').insert({ user_id: ctx.userId, partner_id: ctx.partnerId, kind: 'table', title: t.name.slice(0, 160), starts_at: got.n.starts_at, place: t.name.slice(0, 160), status: 'booked', booked_at: new Date().toISOString(), confirmed_by: 'person', night_id: nightId });
  return res({ dates: await datesView(ctx) });
}
/** The booking for Bella's call to the restaurant: made here, rung by agentcore's placeCall */
export async function callForDate(ctx: Ctx, nightId: string): Promise<string | null> {
  const got = await mineIn(ctx, nightId), t = got && tableAt(got.n);
  if (!got?.r || !t?.phone || got.n.status !== 'on' || !callsOn()) return null;
  const { data: had_ } = await db.from('bookings').select('id, status, call_status').eq('night_id', nightId).neq('status', 'dismissed').order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (had_) return had_.status === 'prepared' && had_.call_status === 'ready' ? had_.id : null;
  const { data } = await db.from('bookings').insert({ user_id: ctx.userId, partner_id: ctx.partnerId, kind: 'table', title: t.name.slice(0, 160), starts_at: got.n.starts_at, place: t.name.slice(0, 160), phone: t.phone, people: 2, call_status: 'ready', confirm_via: 'call', night_id: nightId }).select('id').single();
  return data?.id ?? null;
}

// ---------- By text ----------

/** What Bella last asked this person about their dates and is still waiting on: an idea, or how it was */
export async function waitingOn(ctx: Ctx, now = new Date()): Promise<{ asked: 'idea' | 'after'; night: Night } | null> {
  const r = await rhythmOf(ctx);
  if (!r?.user_b) return null;
  const ns = await nightsOf(r, 6), key = sideKey(r, ctx.userId);
  const done = had(ns, now)[0];
  if (done && !done[`felt_${key}`] && done.said[`${key}:after`] && now.getTime() - Date.parse(done.starts_at) < 5 * 86_400_000) return { asked: 'after', night: done };
  const cur = current(ns, now);
  return cur && cur.said[`${key}:${ideaKey(cur)}`] ? { asked: 'idea', night: cur } : null;
}
export async function dateByText(ctx: Ctx, d: DateReply, night: Night, now = new Date()): Promise<string> {
  const { data: s } = await db.from('agent_settings').select('lang').eq('user_id', ctx.userId).maybeSingle();
  const w = dateWords(s?.lang), name = ctx.partnerName ?? '';
  if (d.do === 'loved' || d.do === 'fine' || d.do === 'not_us') { await feltDate(ctx, night.id, d.do, now); return d.do === 'loved' ? w.loved : d.do === 'fine' ? w.fine : w.notUs; }
  const out = await answerDate(ctx, night.id, d.do, d.hint, now), v = out.body?.dates as DateView | undefined, n = v?.night;
  if (d.do === 'no') return [w.off, out.body?.said].filter(Boolean).join('\n');
  if (out.body?.no_more || !n) return n ? w.noMore : w.looking;
  const title = n.title, when = whenText(n.starts_at, n.tz, s?.lang, now);
  if (n.status === 'on') return [fillIn(w.on, { when, title }), n.book?.state === 'none' && n.book.url ? fillIn(w.book, { url: n.book.url }) : null].filter(Boolean).join('\n');
  if (d.do === 'in') return fillIn(w.youIn, { name });
  // The new idea, said the way the first one was
  const got = await mineIn(ctx, night.id), sides = got?.r && await sidesOf(got.r);
  if (!got || !sides) return w.looking;
  const me = sides.lead.id === ctx.userId ? sides.lead : sides.other;
  return [w.fresh, ...ideaLines(got.n, me, me === sides.lead ? sides.other : sides.lead, sides), '', w.reply].join('\n');
}

/** For Bella in conversation: where the standing date is up to */
export async function dateStatus(ctx: Ctx, now = new Date()): Promise<string | null> {
  const r = await rhythmOf(ctx);
  if (!r) return null;
  const [s, ns] = await Promise.all([sidesOf(r), nightsOf(r, 6)]), cur = current(ns, now), a = r.user_a === ctx.userId, me = s.lead.id === ctx.userId ? s.lead : s.other;
  return dateLine({
    every: r.every, paused: !!r.paused_at, place: s.lead.place ?? 'home', partner: ctx.partnerName ?? 'their partner',
    night: cur ? { title: wordsIn(cur.idea, 'en').title, when: whenText(cur.starts_at, me.tz, 'en-US', now), status: cur.status, mine: (a ? cur.in_a : cur.in_b) ? 'in' : null, theirs: (a ? cur.in_b : cur.in_a) ? 'in' : null, places: cur.idea.stops.map(x => x.name).join(', then ') } : null,
  });
}

/** Moves the current idea to another day they name, if everything in it still stands; otherwise plans that day afresh */
export async function moveDate(ctx: Ctx, day: string, hour: string | null, now = new Date()): Promise<Result> {
  const r = await rhythmOf(ctx);
  if (!r || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return res({ error: 'Not found' }, 404);
  const ns = await nightsOf(r), cur = current(ns, now), s = await sidesOf(r);
  const today = localDay(now, s.lead.tz);
  if (day < today || Date.parse(day) - Date.parse(today) > 60 * 86_400_000) return res({ error: 'Pick a day in the next two months.' }, 400);
  const e = eveningOn(day, person(s.lead), r.apart ? person(s.other) : null, r.apart && !!s.other.place, hour ?? r.hour);
  if (!e || Date.parse(e.starts_at) < now.getTime() + 3_600_000) return res({ error: 'That day is too soon to plan.' }, 400);
  const by = s.lead.id === ctx.userId ? s.lead : s.other, other = by === s.lead ? s.other : s.lead;
  const { heard, table } = cur ? await takeBack(cur, by, other, now) : { heard: false, table: null };
  let n: Night | null = null;
  if (r.user_b && await eitherMayBeUnsafe([r.user_a, r.user_b])) await hold(r, 24, now);
  else if (await mayGoOn(r, s, ns, now)) n = await plan(r, ns.filter(n => n.id !== cur?.id), now, { evening: e, told: ctx.userId, changed: heard ? other.id : null });
  if (heard) await tellChange(n, other, by, s, r, now);
  if (table) return res({ dates: await datesView(ctx, now), said: table });
  return res({ dates: await datesView(ctx, now) });
}

// ---------- Every hour ----------

/** One round for every couple with a standing date. `force` ignores the hour of day (testing). */
export async function dateRounds(onlyUser: string | null, force = false, now = new Date()): Promise<Record<string, number>> {
  const out: Record<string, number> = {}, bump = (k: string) => { out[k] = (out[k] ?? 0) + 1; };
  let q = db.from('date_rhythms').select('*').not('user_b', 'is', null).is('paused_at', null).order('updated_at').limit(1000);
  if (onlyUser) q = q.or(`user_a.eq.${onlyUser},user_b.eq.${onlyUser}`);
  const { data: rs } = await q;
  for (const r of (rs ?? []) as Rhythm[]) {
    try { await round(r, force, now, bump); } catch (e) { console.error('date round', r.id, String((e as Error)?.message ?? e).slice(0, 200)); bump('dates_error'); }
  }
  return out;
}

async function round(r: Rhythm, force: boolean, now: Date, bump: (k: string) => void): Promise<void> {
  const [s, ns] = await Promise.all([sidesOf(r), nightsOf(r, 12)]);
  const both: [Side, Side][] = [[s.lead, s.other], [s.other, s.lead]];
  const up = (x: Side) => force || awake(x, now);

  // The morning after: how was it?
  const last = had(ns, now)[0];
  if (last && now.getTime() - Date.parse(last.starts_at) < 3 * 86_400_000) for (const [me] of both) {
    if (last[`felt_${sideKey(last, me.id!)}`] || !up(me) || (!force && onClock(now.toISOString(), me.tz).date === onClock(last.starts_at, me.tz).date)) continue;
    const w = dateWords(me.tag);
    if (await send(last, me, 'after', fillIn(w.after, { title: wordsIn(last.idea, wordsIdOf(me.tag)).title }), w.replyAfter)) bump('dates_after');
  }

  let cur = current(ns, now);
  if (cur?.status === 'open' && tooLate(cur.starts_at, now)) {
    // Nobody is chased on the evening itself
    await db.from('date_nights').update({ status: 'off', updated_at: now.toISOString() }).eq('id', cur.id).eq('status', 'open');
    cur.status = 'off'; cur = null; bump('dates_let_go');
  }
  if (cur?.status === 'on') {
    for (const [me, them] of both) {
      if (!up(me)) continue;
      const today = onClock(now.toISOString(), me.tz), day = onClock(cur.starts_at, me.tz);
      // It became an evening while they slept
      if (!cur.said[`${sideKey(cur, me.id!)}:on`] && today.date !== day.date) { if (await tellOn(cur, me, s, now)) bump('dates_on'); continue; }
      if (today.date !== day.date || Date.parse(cur.starts_at) - now.getTime() < 3_600_000) continue;
      const w = dateWords(me.tag), words = wordsIn(cur.idea, wordsIdOf(me.tag));
      const text = [`${whenText(cur.starts_at, me.tz, me.tag, now)}: ${words.title}.`, cur.idea.plain ? null : whereLine(cur, me, them), words.ask ? fillIn(w.ask, { ask: words.ask }) : null].filter(Boolean).join('\n');
      if (await send(cur, me, 'day', text)) bump('dates_day');
    }
    return;
  }
  if (cur) {
    const firstEver = ns.length <= 1, age = now.getTime() - Date.parse(cur.created_at);
    for (const [me, them] of both) {
      const k = sideKey(cur, me.id!), t = sideKey(cur, them.id!), told = cur.said[`${k}:${ideaKey(cur)}`], theirsTold = cur.said[`${t}:${ideaKey(cur)}`];
      const mine = cur[`in_${k}`], theirs = cur[`in_${t}`];
      if (mine || !up(me)) continue;
      // Whoever set it up saw the first one on the screen: the other hears about it with their yes, or the next day without
      if (!told) { if (!theirsTold || theirs || cur.said[`${k}:changed`] || age > 20 * 3_600_000) if (await tellIdea(cur, me, them, s, r, firstEver)) bump('dates_told'); continue; }
      // One nudge, only when the other is already in
      if (theirs && now.getTime() - Date.parse(told) > 20 * 3_600_000 && Date.parse(cur.starts_at) - now.getTime() > 6 * 3_600_000) {
        const w = dateWords(me.tag), text = `${fillIn(w.partnerIn, { name: them.name })}\n${ideaLines(cur, me, them, s)[0]}`;
        if (await send(cur, me, 'nudge', text, w.reply)) bump('dates_nudged');
      }
    }
    return;
  }

  // Nothing ahead of them. Ideas nobody answered, one after another, mean they've stopped looking: so she stops asking.
  const recent = ns.slice(0, GIVE_UP);
  if (recent.length === GIVE_UP && recent.every(n => n.status === 'off' && !n.in_a && !n.in_b && !n.no_by)) { await db.from('date_rhythms').update({ paused_at: now.toISOString() }).eq('id', r.id); bump('dates_rested'); return; }
  if (r.not_before && Date.parse(r.not_before) > now.getTime()) return;
  if (!(await mayGoOn(r, s, ns, now))) {
    // Asked once, of whoever set it up, and only after an evening that wasn't a miss
    const l = had(ns, now)[0], k = l && sideKey(l, s.lead.id!), felt = l && l[`felt_${k!}`];
    if (!r.keep_asked_at && l && felt && felt !== 'not_us' && up(s.lead)) {
      const p = await payView(db, s.lead.id!, s.other.id, s.lead.country, tagFor(s.lead.tag)), { data: won } = await db.from('date_rhythms').update({ keep_asked_at: now.toISOString() }).eq('id', r.id).is('keep_asked_at', null).select('id');
      if (won?.length && await send(l, s.lead, 'keep', fillIn(dateWords(s.lead.tag).keep, { price: p.month }))) bump('dates_keep');
    }
    return;
  }
  const e = nextFor(r, s, ns, now);
  if (!e || !dueToPlan(e, now) || !(up(s.lead) || up(s.other))) return;
  if (await eitherMayBeUnsafe([r.user_a, r.user_b!])) return hold(r, 24, now);
  const n = await plan(r, ns, now, { evening: e });
  if (!n) return hold(r, 3, now);
  bump('dates_planned');
  for (const [me, them] of both) if (up(me)) { if (await tellIdea(n, me, them, s, r, !ns.length)) bump('dates_told'); }
}

/** Duo renews on its own, so whoever pays is told in time (pay.ts, remindNow), whatever else they've asked Bella not to write about */
export async function renewalRounds(onlyUser: string | null, force = false, now = new Date()): Promise<number> {
  if (!(await paymentsOn(db))) return 0;
  const at = (d: number) => new Date(now.getTime() + d * 86_400_000).toISOString();
  let q = db.from('subscriptions').select('*').eq('status', 'active').eq('ending', false).not('payer', 'is', null)
    .or(`and(every.eq.year,paid_until.gte.${at(14)},paid_until.lte.${at(30)}),and(every.eq.month,created_at.lte.${at(-340)})`).limit(1000);
  if (onlyUser) q = q.eq('payer', onlyUser);
  const { data } = await q;
  let n = 0;
  for (const s of data ?? []) {
    if (!remindNow(s, now)) continue;
    const { data: a } = await db.from('agent_settings').select('timezone, lang').eq('user_id', s.payer).maybeSingle(), tz = a?.timezone ?? 'America/New_York', tag = tagFor(a?.lang);
    if (!force && !awake({ tz }, now)) continue;
    const mark = db.from('subscriptions').update({ reminded_at: now.toISOString() }).eq('id', s.id);       // told once, also when two rounds overlap
    const { data: won } = await (s.reminded_at ? mark.eq('reminded_at', s.reminded_at) : mark.is('reminded_at', null)).select('id');
    if (!won?.length) continue;
    const date = new Intl.DateTimeFormat(tag, { month: 'long', day: 'numeric', year: 'numeric', timeZone: tz }).format(new Date(s.paid_until)), price = money(minor(1, s.currency) === 1 ? s.amount : s.amount / 100, s.currency, tag);
    await tell({ id: s.payer, reach: true }, fillIn(dateWords(tag).renews, { date, price }), { kind: 'duo' }, null, { url: '/?tab=me' });
    n++;
  }
  return n;
}

/** The names of plans that are standing dates, which have their own "how was it?" */
export async function datePlanIds(planIds: string[]): Promise<Set<string>> {
  if (!planIds.length) return new Set();
  const { data } = await db.from('date_nights').select('plan_id').in('plan_id', planIds);
  return new Set((data ?? []).map(x => x.plan_id as string));
}
