// The big days in somebody's own calendar (docs/day.md): 100, 500, 1,000, every year, up to ten years on. No account and no permission to send anything: their phone
// says it by itself, and the link in it opens the day. It never says whose days they are. Pure, so it's tested.
import { dateKey } from '../deck.ts';
import { ahead } from './count.ts';

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
/** A line is 75 bytes at most, and goes on under itself (RFC 5545) */
function fold(line: string): string { const out: string[] = []; let now = '', n = 0; for (const c of line) { const b = new TextEncoder().encode(c).length; if (n + b > (out.length ? 74 : 75)) { out.push(now); now = ''; n = 0; } now += c; n += b; } out.push(now); return out.join('\r\n '); }
export function calendar(one: Date, say: { day: (n: number) => string; years: (n: number) => string; url: string }, now = new Date()): { file: string; n: number } {
  const ends = new Date(now.getFullYear() + 10, now.getMonth(), now.getDate()), all = ahead(one, now, 60).filter(x => x.on <= ends), key = (d: Date) => dateKey(d).replace(/-/g, ''), stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  const days = all.map(x => { const end = new Date(x.on.getFullYear(), x.on.getMonth(), x.on.getDate() + 1), t = x.years ? say.years(x.years) : say.day(x.day);
    return ['BEGIN:VEVENT', `UID:${key(one)}-${x.years ? `y${x.years}` : x.day}@belluh.com`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${key(x.on)}`, `DTEND;VALUE=DATE:${key(end)}`, `SUMMARY:${esc(t)}`, `DESCRIPTION:${esc(say.url)}`, `URL:${say.url}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(t)}`, 'TRIGGER:PT9H', 'END:VALARM',
      // Two weeks before, while there's still a table to be had
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(t)}`, 'TRIGGER:-P13DT15H', 'END:VALARM', 'END:VEVENT']; }).flat();
  return { file: ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Belluh//Day//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', ...days, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n', n: all.length };
}
