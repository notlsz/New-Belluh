// What Bella knows of the one thing the two of them do every day (docs/kiss.md), so "how long was our longest?" has an answer. Only what's been measured: how
// long, who let go first, what's owed. How to be with it is said along with it. No imports, so it's tested as it is (tests/kiss.test.ts).
export interface KissRow { owner: string; day: string; ms: number; line: string }

const WHAT = ['', ' (a hug)', ' (holding hands)'];
/** "6.4 seconds, Maya let go first". Whoever held the phone had the left thumb. */
function said(k: KissRow, them: Record<string, string>): string {
  const [act, , let_] = (k.line.split('-')[2] ?? '').split('').map(Number), other = Object.keys(them).find(id => id !== k.owner) ?? '', who = let_ === 0 ? them[k.owner] : let_ === 1 ? them[other] : null;
  return `${(Math.round(k.ms / 100) / 10).toFixed(1)} seconds${WHAT[act] ?? ''}${who ? `, ${who} let go first` : ''}`;
}
/** `apart`: what they've held from afar, on two phones (docs/afar.md): how many gaps are open, and the last one */
export interface Apart { open: number; last: KissRow | null }
/** `n`: how many there have been in all; `rows`: the latest of them; `names`: the two of them, by id */
export function kissLine(rows: KissRow[], n: number, best: KissRow | null, owed: { name: string; n: number }[], names: Record<string, string>, today: string, apart: Apart | null = null): string | null {
  const far = apart?.last ? `When they aren't in one room they hold on from afar: a thumb each on two phones, for as long as both do. The last time: ${said(apart.last, names)}, on ${apart.last.day}. Each one's picture has a gap in the middle, as wide as the days it had been, and their next real kiss closes a gap every second. ${apart.open ? `Open now: ${apart.open}.` : 'None is open.'}` : '';
  if (!n || !rows.length) return far || null; const now = rows.filter(k => k.day === today).sort((a, b) => b.ms - a.ms)[0], due = owed.filter(o => o.n > 0);
  return [
    `The kiss of the day (once a day both their phones say "Now."; they put a thumb each on one phone and kiss, and it plays their song for as long as it lasts; the next kiss goes on where it stopped, about a month of kisses is a whole song, and each one hangs in their museum): ${n} so far.`,
    now ? `Today: ${said(now, names)}.` : 'None yet today.', best ? `The longest: ${said(best, names)}, on ${best.day}.` : '',
    due.length ? `Still owed, from saying the word of the day and the like: ${due.map(o => `${o.name} ${o.n}`).join(', ')}. A kiss pays one back every second.` : '',
    far, 'Answer when they ask, lightly and with these numbers only. Never grade it, never tell them to, and leave it out altogether after a fight or when something is wrong.',
  ].filter(Boolean).join(' ');
}
