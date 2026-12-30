// Whether a place is open when two people would be there, from OpenStreetMap's opening_hours ("Mo-Fr 11:30-14:00,
// 17:00-22:00; Sa 17:00-23:00; Su off"). Nothing ruins an evening like a locked door, so a place that is closed is never
// suggested, and one whose hours can't be read is "unknown", never "open". It reads the common forms; anything it
// doesn't understand is unknown. Pure logic, unit-tested in Node (tests/dates.test.ts).

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A moment on the place's own clock */
export interface At { weekday: number; minutes: number; month: number; day: number }
/** open: true, false, or null when the hours can't tell. until: minutes after midnight it closes (past 1440 = after midnight) */
export interface Open { open: boolean | null; until: number | null }

type Span = [from: number, to: number];                       // minutes; `to` runs past 1440 after midnight
interface Rule { days: Set<number> | null; season: ((a: At) => boolean) | null; spans: Span[] | null; adds: boolean }   // spans null: closed

const range = (a: number, b: number, n: number): number[] => { const out = [a]; for (let i = a; i !== b && out.length <= n;) { i = (i + 1) % n; out.push(i); } return out; };
const UNREADABLE = Symbol('unreadable');

function times(s: string): Span[] | typeof UNREADABLE {
  const out: Span[] = [];
  for (const part of s.split(',').map(x => x.trim()).filter(Boolean)) {
    const m = /^(\d{1,2}):(\d{2})(?:\s*-\s*(\d{1,2}):(\d{2}))?(\+)?$/.exec(part);
    if (!m) return UNREADABLE;
    const from = +m[1] * 60 + +m[2];
    if (from > 1440) return UNREADABLE;
    if (m[3] === undefined) { if (!m[5]) return UNREADABLE; out.push([from, Math.max(from + 180, 1320)]); continue; }   // "17:00+": open end, at least three hours
    let to = +m[3] * 60 + +m[4];
    if (to <= from) to += 1440;
    out.push([from, to]);
  }
  return out.length ? out : UNREADABLE;
}

function rule(raw: string, adds: boolean): Rule | null | typeof UNREADABLE {
  let s = raw.replace(/"[^"]*"/g, ' ').replace(/\s+/g, ' ').trim();
  if (!s) return null;
  if (/^24\/7$/.test(s)) return { days: null, season: null, spans: [[0, 1440]], adds };
  // Months or dates first: "Apr-Oct", "Jun 15-Sep 1", "Dec 25"
  let season: Rule['season'] = null;
  const mo = new RegExp(`^(${MONTHS.join('|')})(?: (\\d{1,2}))?(?:\\s*-\\s*(?:(${MONTHS.join('|')})(?: (\\d{1,2}))?|(\\d{1,2})))?(?=[ :,]|$):?\\s*`).exec(s);
  if (mo) {
    const from = (MONTHS.indexOf(mo[1]) + 1) * 100 + (mo[2] ? +mo[2] : 1);
    const last = mo[3] ? (MONTHS.indexOf(mo[3]) + 1) * 100 + (mo[4] ? +mo[4] : 31) : mo[5] ? (MONTHS.indexOf(mo[1]) + 1) * 100 + +mo[5] : (MONTHS.indexOf(mo[1]) + 1) * 100 + (mo[2] ? +mo[2] : 31);
    season = a => { const k = a.month * 100 + a.day; return from <= last ? k >= from && k <= last : k >= from || k <= last; };
    s = s.slice(mo[0].length).trim();
    if (new RegExp(`^,?\\s*(${MONTHS.join('|')})`).test(s)) return UNREADABLE;   // a list of dates
  }
  // Then days: "Mo-Fr,Su", with public holidays skipped over (nobody can plan around what isn't in the calendar here)
  let days: Set<number> | null = null;
  const DAY = `(?:${DAYS.join('|')})`, TOKEN = `(?:${DAY}(?:\\s*-\\s*${DAY})?|PH|SH)`;
  const dm = new RegExp(`^(${TOKEN}(?:\\s*,\\s*${TOKEN})*)(?=[ :]|$):?\\s*`).exec(s);
  if (dm) {
    const set = new Set<number>(); let named = false;
    for (const t of dm[1].split(',').map(x => x.trim())) {
      if (t === 'PH' || t === 'SH') continue;
      named = true;
      const [a, b] = t.split('-').map(x => DAYS.indexOf(x.trim()));
      for (const d of b === undefined ? [a] : range(a, b, 7)) set.add(d);
    }
    if (!named) return null;                       // "PH off": says nothing about an ordinary day
    days = set;
    s = s.slice(dm[0].length).trim();
  }
  if (/^(off|closed)$/i.test(s)) return { days, season, spans: null, adds: false };
  if (!s) return season || days ? { days, season, spans: [[0, 1440]], adds } : null;   // "Apr-Oct": open then
  const t = times(s.replace(/\s*(open)$/i, ''));
  return t === UNREADABLE ? UNREADABLE : { days, season, spans: t, adds };
}

/** Splits "Mo-Fr 10:00-12:00, Sa 10:00-14:00" at the commas that start a new rule, never at the ones between hours */
function pieces(spec: string): { text: string; adds: boolean }[] {
  const out: { text: string; adds: boolean }[] = [];
  for (const block of spec.split(/\s*;\s*/)) {
    const parts = block.split(new RegExp(`\\s*,\\s*(?=(?:${DAYS.join('|')}|PH|SH)(?:[-,\\s:]))`));
    let acc = '';
    const flush = (adds: boolean) => { if (acc.trim()) out.push({ text: acc.trim(), adds }); acc = ''; };
    let first = true;
    for (const p of parts) {
      // "Mo,We 10:00-12:00": a day list, still waiting for its hours, stays together
      if (acc && !/\d{1,2}:\d{2}|24\/7|\b(off|closed)\b/i.test(acc)) { acc += `,${p}`; continue; }
      if (acc) { flush(!first); first = false; }
      acc = p;
    }
    flush(!first);
  }
  return out;
}

/** The spans on one calendar day, or null when the hours don't say */
function onDay(rules: Rule[], a: At): Span[] | null {
  let found: Span[] | null = null;
  for (const r of rules) {
    if (r.season && !r.season(a)) continue;
    if (r.days && !r.days.has(a.weekday)) continue;
    if (r.spans === null) found = [];
    else found = r.adds && found ? [...found, ...r.spans] : r.spans;
  }
  // A place that lists its days is closed on the ones it leaves out
  return found ?? (rules.length ? [] : null);
}

function rulesOf(spec: string | null | undefined): Rule[] | null {
  const s = (spec ?? '').trim();
  if (!s || s.length > 400) return null;
  const rules: Rule[] = [];
  for (const p of pieces(s.split('||')[0])) {
    const r = rule(p.text, p.adds);
    if (r === UNREADABLE) return null;
    if (r) rules.push(r);
  }
  return rules.length ? rules : null;
}

/** The hours of one day, in minutes after its midnight (past 1440: into the night). Empty when it's closed all day, null when nobody can tell. */
export function hoursOn(spec: string | null | undefined, a: At): Span[] | null {
  const rules = rulesOf(spec), spans = rules && onDay(rules, a);
  return spans ? [...spans].sort((x, y) => x[0] - y[0]) : null;
}

/** Open at this moment and for the time they'd stay (90 minutes unless told otherwise)? */
export function openAt(spec: string | null | undefined, a: At, stay = 90): Open {
  const unknown: Open = { open: null, until: null }, rules = rulesOf(spec);
  if (!rules) return unknown;
  const today = onDay(rules, a) ?? [];
  // Last night's hours can run past midnight into this one
  const prev = new Date(Date.UTC(2025, a.month - 1, a.day) - 86_400_000);
  const yesterday = (onDay(rules, { weekday: (a.weekday + 6) % 7, minutes: 0, month: prev.getUTCMonth() + 1, day: prev.getUTCDate() }) ?? []).map(([f, t]): Span => [f - 1440, t - 1440]);
  let best: number | null = null;
  for (const [f, t] of [...today, ...yesterday]) if (a.minutes >= f && a.minutes + stay <= t) best = Math.max(best ?? 0, t);
  return best === null ? { open: false, until: null } : { open: true, until: best };
}

/** For somebody who asks while it's closed: in how many days it next opens (0: later today), and at what minute. Null when nobody can tell, or not within a week. */
export function opensNext(spec: string | null | undefined, a: At): { days: number; at: number } | null {
  const rules = rulesOf(spec); if (!rules) return null;
  for (let k = 0; k < 8; k++) {
    const d = new Date(Date.UTC(2025, a.month - 1, a.day) + k * 86_400_000), from = (onDay(rules, { weekday: (a.weekday + k) % 7, minutes: 0, month: d.getUTCMonth() + 1, day: d.getUTCDate() }) ?? []).map(([f]) => f).filter(f => k > 0 || f > a.minutes).sort((x, y) => x - y)[0];
    if (from !== undefined) return { days: k, at: from };
  }
  return null;
}

/** "22:00", "01:30": closing time as the model reads it */
export const clock = (minutes: number): string => { const m = ((minutes % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

// ---------- Days when the hours on the door aren't the hours behind it ----------

const CHRISTMAS = new Set('US CA MX GB IE FR DE AT CH IT ES PT NL BE LU DK SE NO FI IS PL CZ SK HU RO HR SI GR LT LV EE UA AU NZ BR AR CL CO PE EC UY PY BO VE CR PA GT DO PR PH ZA'.split(' '));
const BOXING = new Set('GB IE CA AU NZ DE AT CH NL LU DK SE NO FI IS PL CZ SK HU HR IT ZA'.split(' ')), EASTER_MONDAY = new Set('GB IE FR DE AT CH IT NL BE LU DK SE NO FI IS PL CZ SK HU HR SI GR AU NZ ZA'.split(' '));
const LUNAR: Record<string, string> = { CN: 'chinese', HK: 'chinese', MO: 'chinese', TW: 'chinese', SG: 'chinese', MY: 'chinese', VN: 'chinese', KR: 'dangi' };
const dayNo = (day: string, plus = 0) => new Date(Date.parse(`${day}T12:00:00Z`) + plus * 86_400_000);
/** Month and day on the moon's calendar: 101 is its first */
const moonDay = (d: Date, calendar: string): number => { const p = Object.fromEntries(new Intl.DateTimeFormat(`en-u-ca-${calendar}`, { month: 'numeric', day: 'numeric', timeZone: 'UTC' }).formatToParts(d).map(x => [x.type, parseInt(x.value, 10)])); return p.month * 100 + p.day; };
/** Easter Sunday, by the rule everybody west of the Orthodox churches keeps */
function easter(y: number): string {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return `${y}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String((n % 31) + 1).padStart(2, '0')}`;
}
/** What day it is there, when it's one on which places keep other hours or none. In English, for Bella. Null on an ordinary day. */
export function holidayOn(country: string, day: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const y = +day.slice(0, 4), md = +day.slice(5, 7) * 100 + +day.slice(8), moon = LUNAR[country];
  if (moon) {
    // Counted a day wide on either side: the calendar in here is worked out from the sky, and in some years it's a day off the one on their wall
    const m = moonDay(dayNo(day), moon);
    if ((m >= 101 && m <= 104) || [1, 2].some(n => moonDay(dayNo(day, n), moon) === 101)) return 'part of Lunar New Year';
    if (m >= 814 && m <= 816 && !['VN', 'SG', 'MY'].includes(country)) return country === 'KR' ? 'part of Chuseok' : 'part of the Mid-Autumn Festival';
  }
  if (country === 'JP' && (md === 1231 || (md >= 101 && md <= 103))) return 'part of the New Year holidays';
  if (md === 1231) return "New Year's Eve";
  if (md === 101) return "New Year's Day";
  if (CHRISTMAS.has(country)) {
    if (md === 1224) return 'Christmas Eve';
    if (md === 1225) return 'Christmas Day';
    if (md === 1226 && BOXING.has(country)) return 'the day after Christmas';
    if (country !== 'GR' && country !== 'RO' && country !== 'UA') { const e = easter(y), monday = dayNo(e, 1).toISOString().slice(0, 10); if (day === e) return 'Easter Sunday'; if (day === monday && EASTER_MONDAY.has(country)) return 'Easter Monday'; }
  }
  if (country === 'US' && md >= 1122 && md <= 1128 && dayNo(day).getUTCDay() === 4) return 'Thanksgiving';
  return null;
}
