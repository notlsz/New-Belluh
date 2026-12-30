// The ten founders' check, counted (docs/numbers.md, docs/growth/ten-founders.md): what each rule comes to, from what people really do. The counts come from the database's `numbers`
// (supabase/migrations/20270102010000_everybody.sql), which answers nobody without the key. Pure, unit-tested.
import { countryOfZone } from '../../supabase/functions/_shared/zones.ts';

type Count = [all: number, month: number, week: number];
export interface Raw {
  today: string; counts: Record<string, Count>; people: number; couples: number; couples_week: number; used: [string, number][]; late: number; back: { of: number; n: number } | null;
  lists: number; kept: { of: number; n: number }; zones: Record<string, number>; dated: { of: number; n: number }; paying: number; miss: { very: number; little: number; no: number };
  said: { how: 0 | 1 | 2; why: string; lang: string | null; on: string }[]; places: Spot[];
}
export interface Spot { code: string; name: string; seats: number; left: number; said: number; open: boolean }
/** `score` is out of ten; null while there are too few to say anything, and then `more` is how many are missing */
export interface Rule { who: string; asks: string; now: string; ten: string; score: number | null; more: number; kind: string }

/** What there is in Belluh, by the first words of what's counted when it's used (services/analytics.ts) */
export const PARTS: Record<string, string[]> = {
  'The word': ['word'], 'The kiss': ['kiss', 'far', 'song'], 'Drawing each other': ['draw', 'drawing', 'drawn'], 'Five picks': ['jinx'], 'Writing': ['journal', 'daily'], 'The evening': ['date', 'dates'], 'Their day': ['day'],
  'Bella': ['bella', 'belluh', 'chat', 'mediate'], 'The museum': ['museum', 'timeline', 'memory'], 'Other Half': ['half'], 'The week': ['weekly', 'report'], 'Photos': ['photo', 'from'], 'How we met': ['how'], 'Colors': ['color'], 'Settling it': ['settle', 'settled', 'gaps'],
};
/** How many of those in their second week or later open each part, most first. By the most opened of its words, so at least that many. */
export const parts = (r: Pick<Raw, 'used' | 'late'>): { name: string; n: number; share: number }[] => { const by = new Map(r.used); return Object.entries(PARTS).map(([name, words]) => { const n = Math.max(0, ...words.map(w => by.get(w) ?? 0)); return { name, n, share: r.late ? n / r.late : 0 }; }).sort((a, b) => b.n - a.n); };
const all = (r: Raw, what: string) => r.counts[what]?.[0] ?? 0, tenth = (x: number) => Math.round(Math.max(0, Math.min(1, x)) * 100) / 10, pct = (n: number, of: number) => `${of ? Math.round((n / of) * 100) : 0}%`;
export const countries = (zones: Record<string, number>): [string, number][] => { const m = new Map<string, number>(); for (const [z, n] of Object.entries(zones)) { const c = countryOfZone(z); if (c) m.set(c, (m.get(c) ?? 0) + n); } return [...m].sort((a, b) => b[1] - a[1]); };

export function rules(r: Raw): Rule[] {
  const began = all(r, 'book') + all(r, 'list') + all(r, 'day_table'), via = all(r, 'book_via') + all(r, 'list_via') + all(r, 'day_via'), best = [...r.places].sort((a, b) => (b.seats - b.left) / b.seats - (a.seats - a.left) / a.seats)[0] ?? null, taken = best ? best.seats - best.left : 0;
  const p = parts(r), open = p.filter(x => x.share >= .25).length, there = countries(r.zones), ten = there.filter(([, n]) => n >= 10).length, asked = r.miss.very + r.miss.little + r.miss.no, few = (n: number, need: number) => Math.max(0, need - n);
  /** A share only counts from so many on; a number that's simply too low is just a low score */
  const share = (n: number, of: number, target: number, need: number): Pick<Rule, 'score' | 'more'> => ({ score: of >= need ? tenth(n / of / target) : null, more: few(of, need) }), count = (n: number, target: number): Pick<Rule, 'score' | 'more'> => ({ score: tenth(n / target), more: 0 });
  return [
    { who: 'Nikita Bier', asks: 'Does it spread by itself?', now: `${via} of ${began} books, lists and tables were begun by somebody who came in through another one.`, ten: 'One in three.', kind: 'books, lists and tables', ...share(via, began, 1 / 3, 30) },
    { who: 'Peter Thiel', asks: 'Is there one place it owns?', now: best ? `${best.name}: ${taken} of the first ${best.seats} couples are in.` : 'No place is open yet.', ten: 'Every seat in one place.', kind: '', ...count(taken, best?.seats ?? 100) },
    { who: 'Elon Musk', asks: 'Is anything in it that nobody opens?', now: `${open} of ${p.length} parts are opened by at least a quarter of the people who’ve been here for more than a week.`, ten: 'Every part that’s left.', kind: 'people past their first week', ...share(open, p.length, 1, 0), ...(r.late < 30 ? { score: null, more: 30 - r.late } : {}) },
    { who: 'Larry Page', asks: 'Do both of them come back, most days?', now: r.back ? `${r.back.n} of ${r.back.of} couples who’ve been here for seven weeks both came on four of the last seven days.` : 'Nothing is counted yet.', ten: 'Four in ten.', kind: 'couples of seven weeks', ...share(r.back?.n ?? 0, r.back?.of ?? 0, .4, 20) },
    { who: 'Larry Ellison', asks: 'Is there more here every year than they could carry away in their heads?', now: `${r.kept.n} of ${r.kept.of} couples have a hundred days or more in Belluh.`, ten: 'A hundred couples.', kind: '', ...count(r.kept.n, 100) },
    { who: 'Eric Schmidt', asks: 'Does anybody pay?', now: `${r.paying} ${r.paying === 1 ? 'couple pays' : 'couples pay'}.`, ten: 'The first hundred.', kind: '', ...count(r.paying, 100) },
    { who: 'Adam Neumann', asks: 'Do they bring the people around them?', now: `${r.lists} ${r.lists === 1 ? 'book or list has' : 'books and lists have'} four couples or more in ${r.lists === 1 ? 'it' : 'them'}.`, ten: 'A hundred like that.', kind: '', ...count(r.lists, 100) },
    { who: 'Masayoshi Son', asks: 'Does it work in the next country, too?', now: `${ten} ${ten === 1 ? 'country has' : 'countries have'} ten couples or more; ${there.length} ${there.length === 1 ? 'has' : 'have'} one at least.`, ten: 'Ten countries.', kind: '', ...count(ten, 10) },
    { who: 'Sam Altman', asks: 'Would they miss it?', now: `${r.miss.very} of ${asked} would miss it very much.`, ten: 'Four in ten, and a hundred of them.', kind: 'answers', ...(asked < 20 ? { score: null, more: 20 - asked } : { score: tenth(Math.min(r.miss.very / asked / .4, r.miss.very / 100)), more: 0 }) },
    { who: 'Jeff Bezos', asks: 'Is it so good that they pay for it after two evenings?', now: `${r.dated.n} of ${r.dated.of} couples who’ve had two evenings planned pay for it.`, ten: 'One in twenty.', kind: 'couples with two evenings', ...share(r.dated.n, r.dated.of, .05, 40) },
  ].map(({ who, asks, now, ten: t, score, more, kind }) => ({ who, asks, now, ten: t, score, more, kind }));
}
/** The ten of them together. What nobody can say yet counts as nothing: it isn't a ten until it's been shown. */
export const overall = (l: Rule[]): number => Math.round((l.reduce((s, x) => s + (x.score ?? 0), 0) / l.length) * 10) / 10;
export { pct };
