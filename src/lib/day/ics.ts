// The big days in somebody's own calendar (docs/day.md): 100, 500, 1,000, every year, up to ten years on. No account and no permission to send anything: their phone
// says it by itself, and the link in it opens the day. It never says whose days they are. Pure, so it's tested.
import { dateKey } from '../deck.ts';
import { ahead, type Big } from './count.ts';

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
/** A line is 75 bytes at most, and goes on under itself (RFC 5545) */
function fold(line: string): string { const out: string[] = []; let now = '', n = 0; for (const c of line) { const b = new TextEncoder().encode(c).length; if (n + b > (out.length ? 74 : 75)) { out.push(now); now = ''; n = 0; } now += c; n += b; } out.push(now); return out.join('\r\n '); }
type Say = { big: (x: Big) => string; url: string };
const key = (d: Date) => dateKey(d).replace(/-/g, '');
/** `who`: whose days they are, when they aren't one's own */
function events(one: Date, all: Big[], say: Say, stamp: string, id: string, who = ''): string[] {
  return all.flatMap(x => { const end = new Date(x.on.getFullYear(), x.on.getMonth(), x.on.getDate() + 1), t = who ? `${who}: ${say.big(x)}` : say.big(x);
    return ['BEGIN:VEVENT', `UID:${id}-${x.years ? `y${x.years}` : x.months ? `m${x.months}` : x.day}@belluh.com`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${key(x.on)}`, `DTEND;VALUE=DATE:${key(end)}`, `SUMMARY:${esc(t)}`, `DESCRIPTION:${esc(say.url)}`, `URL:${say.url}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(t)}`, 'TRIGGER:PT9H', 'END:VALARM',
      // Two weeks before, while there's still a table to be had; for somebody else's, the evening before
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(t)}`, `TRIGGER:${who ? '-PT6H' : '-P13DT15H'}`, 'END:VALARM', 'END:VEVENT']; });
}
const file = (days: string[]) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Belluh//Day//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...days, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
const stampOf = (now: Date) => now.toISOString().replace(/[-:]|\.\d+/g, '');
export function calendar(one: Date, say: Say, now = new Date(), place: string | null = null): { file: string; n: number } {
  const ends = new Date(now.getFullYear() + 10, now.getMonth(), now.getDate()), all = ahead(one, now, 60, place).filter(x => x.on <= ends);
  return { file: file(events(one, all, say, stampOf(now), key(one))), n: all.length };
}
/** Everybody on a list, for two years: nobody forgets a friend's */
export function calendarOf(list: { id: string; who: string; one: Date }[], say: Say, now = new Date(), place: string | null = null): { file: string; n: number } {
  const ends = new Date(now.getFullYear() + 2, now.getMonth(), now.getDate()), all = list.map(x => ({ ...x, big: ahead(x.one, now, 30, place).filter(b => b.on <= ends && !b.months) })); return { file: file(all.flatMap(x => events(x.one, x.big, say, stampOf(now), x.id, x.who))), n: all.reduce((n, x) => n + x.big.length, 0) };
}
const single = (on: Date, id: string, title: string, url: string, now: Date) => ['BEGIN:VEVENT', `UID:${id}@belluh.com`, `DTSTAMP:${stampOf(now)}`, `DTSTART;VALUE=DATE:${key(on)}`, `DTEND;VALUE=DATE:${key(new Date(on.getFullYear(), on.getMonth(), on.getDate() + 1))}`, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(url)}`, `URL:${url}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT'];
/** One day, with a line of its own: when a letter opens */
export const oneDay = (on: Date, id: string, title: string, url: string, now = new Date()): string => file(single(on, id, title, url, now));
/** Every line that's still waiting in a book, each on its day, however far off that is */
export const linesCalendar = (all: { id: string; on: Date; title: string }[], url: string, now = new Date()): string => file(all.flatMap(x => single(x.on, `line-${x.id}`, x.title, url, now)));
/** Hands a calendar file to the phone */
export function saveCalendar(text: string): void { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' })); a.download = 'belluh.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); }
