// When are we both free? Read from what each of them has let Belluh know: the evenings that suit them, what's planned already, and, if
// they linked one, when their own calendar is taken. Only the times are read: what an event is called never leaves this file, and the other
// one is told "taken", never by what. Pure (tests/busy.test.ts); freedb.ts fetches the calendars.

import { daysInMonth, isoDate, localDateParts } from './occasions.ts';
import { zonedToUtc } from './plans.ts';

export interface Busy { from: number; to: number }            // milliseconds
const pad = (n: number) => String(n).padStart(2, '0');
const DAY = 86_400_000;
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const dow = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();

// Outlook names its zones its own way
const WINDOWS: Record<string, string> = { 'Pacific Standard Time': 'America/Los_Angeles', 'Mountain Standard Time': 'America/Denver', 'US Mountain Standard Time': 'America/Phoenix', 'Central Standard Time': 'America/Chicago', 'Eastern Standard Time': 'America/New_York', 'Atlantic Standard Time': 'America/Halifax', 'E. South America Standard Time': 'America/Sao_Paulo', 'Argentina Standard Time': 'America/Argentina/Buenos_Aires', 'SA Pacific Standard Time': 'America/Bogota', 'Central Standard Time (Mexico)': 'America/Mexico_City', 'GMT Standard Time': 'Europe/London', 'W. Europe Standard Time': 'Europe/Berlin', 'Central Europe Standard Time': 'Europe/Budapest', 'Central European Standard Time': 'Europe/Warsaw', 'Romance Standard Time': 'Europe/Paris', 'E. Europe Standard Time': 'Europe/Bucharest', 'FLE Standard Time': 'Europe/Kiev', 'Turkey Standard Time': 'Europe/Istanbul', 'Israel Standard Time': 'Asia/Jerusalem', 'Egypt Standard Time': 'Africa/Cairo', 'South Africa Standard Time': 'Africa/Johannesburg', 'Arab Standard Time': 'Asia/Riyadh', 'Arabian Standard Time': 'Asia/Dubai', 'India Standard Time': 'Asia/Kolkata', 'SE Asia Standard Time': 'Asia/Bangkok', 'Singapore Standard Time': 'Asia/Singapore', 'China Standard Time': 'Asia/Shanghai', 'Taipei Standard Time': 'Asia/Taipei', 'Tokyo Standard Time': 'Asia/Tokyo', 'Korea Standard Time': 'Asia/Seoul', 'AUS Eastern Standard Time': 'Australia/Sydney', 'New Zealand Standard Time': 'Pacific/Auckland', UTC: 'UTC' };
const okZone = (z: string): boolean => { try { new Intl.DateTimeFormat('en-US', { timeZone: z }); return true; } catch { return false; } };

interface When { day: string; clock: string | null; tz: string }       // clock null: the whole day
function readWhen(params: string, value: string, tz: string): When | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{0,2}(Z)?)?/.exec(value.trim());
  if (!m) return null;
  const named = /TZID="?([^";:]+)"?/i.exec(params)?.[1] ?? '', zone = m[6] ? 'UTC' : WINDOWS[named] ?? (named && okZone(named) ? named : tz);
  return { day: `${m[1]}-${m[2]}-${m[3]}`, clock: m[4] ? `${m[4]}:${m[5]}` : null, tz: zone };
}
const toMs = (w: When): number => (w.tz === 'UTC' ? Date.parse(`${w.day}T${w.clock ?? '00:00'}:00Z`) : Date.parse(zonedToUtc(`${w.day}T${w.clock ?? '00:00'}`, w.tz) ?? `${w.day}T${w.clock ?? '00:00'}:00Z`));
function minutesIn(d: string): number | null { const m = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/.exec(d); return m ? (+(m[1] ?? 0)) * 10080 + (+(m[2] ?? 0)) * 1440 + (+(m[3] ?? 0)) * 60 + +(m[4] ?? 0) : null; }

const WD: Record<string, number> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
/** The days a repeating event falls on, from its first day to `until`. Every kind people's calendars really make. */
function daysOf(rule: string, first: string, fromDay: string, until: string): string[] {
  const r = Object.fromEntries(rule.split(';').map(p => p.split('=')).filter(p => p.length === 2)) as Record<string, string>;
  const every = Math.max(1, Number(r.INTERVAL ?? 1) || 1), count = r.COUNT ? Number(r.COUNT) : null, last = r.UNTIL ? `${r.UNTIL.slice(0, 4)}-${r.UNTIL.slice(4, 6)}-${r.UNTIL.slice(6, 8)}` : null, end = last && last < until ? last : until;
  const by = (r.BYDAY ?? '').split(',').map(x => /^([+-]?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/.exec(x)).filter((x): x is RegExpExecArray => !!x).map(x => ({ n: x[1] ? +x[1] : 0, d: WD[x[2]] }));
  const out: string[] = []; let seen = 0;
  const take = (d: string) => { if (d < first || d > end || (count !== null && seen >= count)) return; seen++; if (d >= fromDay) out.push(d); };
  const inMonth = (y: number, m: number): string[] => {
    const n = daysInMonth(y, m), day = (d: number) => `${y}-${pad(m)}-${pad(d)}`;
    if (by.length) return by.flatMap(({ n: k, d }) => { const all = Array.from({ length: n }, (_, i) => day(i + 1)).filter(x => dow(x) === d); return k ? [all[k > 0 ? k - 1 : all.length + k]].filter(Boolean) : all; }).sort();
    return (r.BYMONTHDAY ? r.BYMONTHDAY.split(',').map(Number) : [+first.slice(8)]).map(d => (d < 0 ? n + 1 + d : d)).filter(d => d >= 1 && d <= n).map(day).sort();
  };
  const [fy, fm] = [+first.slice(0, 4), +first.slice(5, 7)];
  for (let i = 0; i < 4000; i++) {
    let days: string[], start: string;
    if (r.FREQ === 'DAILY') { start = addDays(first, i * every); days = !by.length || by.some(b => b.d === dow(start)) ? [start] : []; }
    else if (r.FREQ === 'WEEKLY') { const w = addDays(first, -((dow(first) + 7 - (WD[r.WKST ?? 'MO'] ?? 1)) % 7) + i * 7 * every); start = w; days = by.length ? Array.from({ length: 7 }, (_, k) => addDays(w, k)).filter(d => by.some(b => b.d === dow(d))) : [addDays(first, i * 7 * every)]; }
    else if (r.FREQ === 'MONTHLY') { const k = fy * 12 + fm - 1 + i * every; days = inMonth(Math.floor(k / 12), (k % 12) + 1); start = `${Math.floor(k / 12)}-${pad((k % 12) + 1)}-01`; }
    else if (r.FREQ === 'YEARLY') { const y = fy + i * every, ms = r.BYMONTH ? r.BYMONTH.split(',').map(Number) : [fm]; days = ms.flatMap(m => inMonth(y, m)); start = `${y}-01-01`; }
    else return first >= fromDay && first <= end ? [first] : [];
    if (start > end || (count !== null && seen >= count)) break;
    days.forEach(take);
  }
  return out;
}

/** When a calendar is taken between two moments. A whole day counts only when it's part of a longer stretch away; a birthday doesn't. */
export function readCalendar(ics: string, from: Date, to: Date, tz: string): Busy[] {
  const text = ics.replace(/\r?\n[ \t]/g, ''), events: { uid: string; at: When; ms: number; long: number; rule: string | null; skip: Set<number>; instead: number | null; off: boolean }[] = [];
  for (const block of text.split(/BEGIN:VEVENT/).slice(1, 6000)) {
    const lines = block.split(/END:VEVENT/)[0].split(/\r?\n/), get = (n: string) => { const l = lines.find(x => x.startsWith(`${n}:`) || x.startsWith(`${n};`)); if (!l) return null; const c = l.search(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/); return { params: l.slice(n.length, c), value: l.slice(c + 1) }; };
    const st = get('DTSTART'), at = st && readWhen(st.params, st.value, tz); if (!at) continue;
    const en = get('DTEND'), dur = get('DURATION'), end = en && readWhen(en.params, en.value, tz), ms = toMs(at);
    const long = end ? toMs(end) - ms : dur ? (minutesIn(dur.value) ?? 60) * 60_000 : at.clock ? 0 : DAY, rec = get('RECURRENCE-ID'), recAt = rec && readWhen(rec.params, rec.value, tz);
    const skip = new Set(lines.filter(l => /^EXDATE[;:]/.test(l)).flatMap(l => { const c = l.indexOf(':'); return l.slice(c + 1).split(',').map(v => readWhen(l.slice(6, c), v, tz)).filter((w): w is When => !!w).map(toMs); }));
    events.push({ uid: get('UID')?.value ?? '', at, ms, long, rule: get('RRULE')?.value ?? null, skip, instead: recAt ? toMs(recAt) : null, off: /CANCELLED/i.test(get('STATUS')?.value ?? '') || /TRANSPARENT/i.test(get('TRANSP')?.value ?? '') });
  }
  const moved = new Set(events.filter(e => e.instead !== null).map(e => `${e.uid}|${e.instead}`)), out: Busy[] = [];
  const add = (ms: number, long: number, whole: boolean) => { if (long <= 0 || (whole && long < 2 * DAY)) return; if (ms < to.getTime() && ms + long > from.getTime()) out.push({ from: ms, to: ms + long }); };
  for (const e of events) {
    if (e.off) continue;
    if (!e.rule || e.instead !== null) { add(e.ms, e.long, !e.at.clock); continue; }
    const back = new Date(from.getTime() - e.long - 2 * DAY).toISOString().slice(0, 10), until = new Date(to.getTime() + DAY).toISOString().slice(0, 10);
    for (const day of daysOf(e.rule, e.at.day, back, until)) { const ms = toMs({ ...e.at, day }); if (!e.skip.has(ms) && !moved.has(`${e.uid}|${ms}`)) add(ms, e.long, !e.at.clock); }
  }
  // Told as stretches: two things that touch are one
  out.sort((a, b) => a.from - b.from); const joined: Busy[] = [];
  for (const b of out) { const l = joined[joined.length - 1]; if (l && b.from <= l.to) l.to = Math.max(l.to, b.to); else joined.push({ ...b }); }
  return joined.slice(0, 400);
}

// ---------- The two of them together ----------

export interface Side { name: string; tz: string; evenings: number[]; busy: Busy[] | null }      // evenings: the ones that suit them (0 is Sunday); busy null: no calendar linked
export interface Taken { from: number; to: number; what: string }                                  // what the two of them have together already
export interface FreeDay { day: string; free: boolean; why: string | null; sure: boolean }
export const EVENING: [string, string] = ['18:00', '22:30'];

/** The next days, one by one: is the evening open for both? `sure` when a calendar said so, not only the evenings they like. */
export function freeEvenings(o: { from: string; days: number; people: Side[]; taken: Taken[]; now: Date; clock?: [string, string] }): FreeDay[] {
  const [a, b] = o.clock ?? EVENING, tz = o.people[0].tz;
  return Array.from({ length: Math.min(31, Math.max(1, o.days)) }, (_, i) => {
    const day = addDays(o.from, i), start = Date.parse(zonedToUtc(`${day}T${a}`, tz) ?? `${day}T${a}:00Z`), end = Date.parse(zonedToUtc(`${day}T${b}`, tz) ?? `${day}T${b}:00Z`), wd = dow(day);
    const over = (x: Busy) => Math.min(x.to, end) - Math.max(x.from, start) >= 45 * 60_000, had = o.taken.find(over), sure = o.people.every(p => p.busy !== null);
    if (end < o.now.getTime() + 3600_000) return { day, free: false, why: 'over', sure };
    if (had) return { day, free: false, why: `they have "${had.what}"`, sure: true };
    const taken = o.people.filter(p => p.busy?.some(over)).map(p => p.name), not = o.people.filter(p => p.busy === null && p.evenings.length > 0 && !p.evenings.includes(wd)).map(p => p.name);
    if (taken.length) return { day, free: false, why: `${taken.join(' and ')} ${taken.length > 1 ? 'have' : 'has'} something`, sure: true };
    if (not.length) return { day, free: false, why: `not an evening that suits ${not.join(' or ')}`, sure: false };
    return { day, free: true, why: null, sure };
  });
}

/** What goes back to her: the open evenings by name, why the others aren't, and what isn't known */
export function freeForBella(days: FreeDay[], people: Side[], partnerThere: boolean): Record<string, unknown> {
  const said = (day: string) => `${new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long' }).format(new Date(`${day}T00:00:00Z`))} ${day}`;
  const blind = people.filter(p => p.busy === null && !p.evenings.length).map(p => p.name), open = days.filter(d => d.free);
  return {
    both_free: open.slice(0, 8).map(d => `${said(d.day)}, evening`), taken: days.filter(d => !d.free && d.why !== 'over').slice(0, 10).map(d => `${said(d.day)}: ${d.why}`),
    from: people.map(p => `${p.name}: ${p.busy !== null ? 'their calendar' : p.evenings.length ? 'the evenings they said suit them' : 'nothing known'}`).join('; '),
    note: `${blind.length ? `Nothing is known about when ${blind.join(' and ')} ${blind.length > 1 ? 'are' : 'is'} free, so don't say ${blind.length > 1 ? 'they are' : 'they are'} for certain: say it looks open from what you know. They can link their calendar under Settings, Calendar (you only see when it's taken), or just say which evenings suit them. ` : ''}Lead with the one evening you'd pick and why, name one more${partnerThere ? ', and offer to ask the other one (plan_with_partner)' : ''}. Never say what a taken evening is taken by.`,
  };
}

/** The address a calendar gives out, however it's pasted: webcal:// is https:// */
export const calendarUrl = (raw: string): string => raw.trim().replace(/^webcals?:\/\//i, 'https://');
export const looksLikeCalendar = (text: string): boolean => /BEGIN:VCALENDAR/i.test(text.slice(0, 2000));
export const isoToday = (tz: string, now = new Date()): string => isoDate(localDateParts(now, tz));
