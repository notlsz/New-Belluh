// Ways in to Bella (docs/belluh-agent.md): what somebody might say to her, in the words they'd use, sent with one tap. Somebody who has never talked to her sees what works before there's a
// story to go back through; after that there are four a day above the box, others tomorrow, and never one they've just used. Every one of them is something she really does
// (scripts/bella-exam.mjs asks her all of them). Pure, tested in tests/ways.test.ts.

export type Way = 'week' | 'eat' | 'day' | 'say' | 'year' | 'back' | 'free' | 'mind' | 'sunday' | 'apart' | 'patterns' | 'write';
export const WAY_ART: Record<Way, string> = { week: '🌱', eat: '🍜', day: '🗓️', say: '💌', year: '📖', back: '📖', free: '🕰️', mind: '💭', sunday: '🔁', apart: '🌍', patterns: '🔍', write: '✍️' };
export const A_DAY = 4;

/** A first visit: each a card, next to "We had a fight" when there are two of them */
export const firstWays = (two: boolean): Way[] => (two ? ['eat', 'day', 'say'] : ['eat', 'day', 'patterns', 'write']);

/** Today's. `age`: how many days back their story goes. `day`: any number that's another one tomorrow. */
export function dayWays(o: { two: boolean; age: number; day: number; week?: boolean; used?: (w: Way) => boolean }): Way[] {
  // Something about them, something to do, something she'll keep doing: they take turns, so no day has four of a kind
  const past: Way[] = o.age >= 360 ? ['year', 'mind'] : o.age >= 21 ? ['back', 'mind'] : ['mind'], pool: Way[] = o.two ? ['eat', past[0], 'free', 'day', past[1] ?? 'say', 'sunday', 'apart', 'say'] : ['day', ...(o.age >= 21 ? past.slice(0, 1) : []), 'eat', 'patterns', 'write'];
  const all = [...new Set(pool)], from = ((o.day * 3) % all.length + all.length) % all.length, turn = all.map((_, i) => all[(from + i) % all.length]).filter(w => !o.used?.(w));
  return [...(o.week ? (['week'] as Way[]) : []), ...turn].slice(0, A_DAY);
}

/** The weekend day that's next, and never today: a whole day is planned before it begins */
export function nextFree(now: Date): Date { const d = new Date(now); do d.setDate(d.getDate() + 1); while (d.getDay() !== 6 && d.getDay() !== 0); return d; }
