// Bella noticing that two people have gone quiet, before they do. Couples rarely decide to drift: they get busy, the
// small things stop, and nobody marks the day they stopped. Bella can, because she knows the couple's own rhythm: how
// many days a week the two of them normally leave each other something here. When that falls away for two weeks running
// she says so, lightly, to one of them, with one small thing to do about it. The other isn't told that they've gone
// quiet: they just get asked out. Pure logic, unit-tested in Node (tests/quiet.test.ts).
//
// What she must never do is guess. A quiet journal is not a failing relationship: people travel, grieve, or are simply
// happy somewhere else. So she says only what she can see ("it's been quieter here than usual"), never who went quiet,
// never a number, never why, and she lets it go when they say not now. She stays silent when either of them has written
// anything that signals fear, violence or a crisis: "spend more time together" is the wrong thing to say then.

import { crisisSignal, dvSignal } from './safety.ts';

/** A day on which one of them left something both can see (the couple_days function: dates and people, no words) */
export interface Sign { day: string; by: string }
export interface Spell { usual: number; lately: number; since: string }
export interface PastWord { at: string; status?: string | null }

const DAY = 86_400_000;
const WEEKS = 8;            // how far back "usual" looks
const NEED_WEEKS = 4;       // a rhythm needs a month to show
const GONE = 35;            // nothing for this long isn't a quiet spell, it's a couple who stopped using Belluh

/**
 * The couple's own rhythm, then the last two weeks against it (one week for people who asked to hear more), or null when
 * nothing is out of the ordinary. It counts days, not things, so an evening of forty photos is one good day.
 * `today` and `together` (when they connected) are dates, like the signs.
 */
export function quietSpell(signs: Sign[], opts: { people: [string, string]; today: string; together?: string | null; weeks?: 1 | 2 }): Spell | null {
  const recentWeeks = opts.weeks ?? 2, today = Date.parse(opts.today);
  const back = (day: string) => Math.round((today - Date.parse(day.slice(0, 10))) / DAY);
  const seen = signs.map(s => ({ day: s.day.slice(0, 10), by: s.by, ago: back(s.day) })).filter(s => s.ago >= 0);
  if (!seen.length) return null;
  const last = Math.min(...seen.map(s => s.ago)), first = Math.max(...seen.map(s => s.ago));
  if (last > GONE) return null;

  // Week 0 is the last seven days, week 1 the seven before, and so on; each holds the days with a sign
  const start = Math.min(first, opts.together ? back(opts.together) : first);
  const known = Math.min(WEEKS + recentWeeks, Math.floor((start + 1) / 7));
  if (known - recentWeeks < NEED_WEEKS) return null;
  const weeks = Array.from({ length: known }, () => new Set<string>());
  const by = new Map<string, number>();
  for (const s of seen) {
    const w = Math.floor(s.ago / 7);
    if (w >= known) continue;
    weeks[w].add(s.day);
    if (w >= recentWeeks) by.set(s.by, (by.get(s.by) ?? 0) + 1);
  }
  const recent = weeks.slice(0, recentWeeks), before = weeks.slice(recentWeeks);
  const mean = (xs: Set<string>[]) => xs.reduce((n, x) => n + x.size, 0) / xs.length;
  const usual = mean(before), lately = mean(recent);

  // A rhythm: most weeks had something, and it came from both of them
  if (usual < (recentWeeks === 1 ? 3 : 2) || before.filter(w => w.size).length < before.length * 0.75) return null;
  const total = opts.people.reduce((n, p) => n + (by.get(p) ?? 0), 0);
  if (!total || opts.people.some(p => (by.get(p) ?? 0) / total < 0.2)) return null;
  // And it has clearly gone: a third of the usual or less, and in every recent week, not one slow week after a full one
  if (lately > usual / 3 || recent.some(w => w.size > usual / 2)) return null;
  return { usual: Math.round(usual * 10) / 10, lately: Math.round(lately * 10) / 10, since: seen.find(s => s.ago === last)!.day };
}

/** Whether Bella may say it now: once a month at most, six weeks after a "not now", and four months after two in a row */
export function maySayQuiet(past: PastWord[], now = new Date()): boolean {
  const [a, b] = [...past].sort((x, y) => y.at.localeCompare(x.at));
  if (!a) return true;
  const days = (now.getTime() - Date.parse(a.at)) / DAY;
  if (a.status === 'dismissed') return days >= (b?.status === 'dismissed' ? 120 : 45);
  return days >= 30;
}

/**
 * She asks one of them, not both. Whoever planned something last gets the night off, as long as the other can be asked;
 * and if the one she asked says not now, or nothing for three days, she asks the other, once. Never after a yes: a plan
 * is on its way.
 */
export function myTurn(o: { iPlannedLast: boolean; partnerReachable: boolean; partnerAsked: PastWord | null }, now = new Date()): boolean {
  const days = o.partnerAsked ? (now.getTime() - Date.parse(o.partnerAsked.at)) / DAY : Infinity;
  if (days < 30) return o.partnerAsked!.status !== 'accepted' && days >= 3;
  return !(o.iPlannedLast && o.partnerReachable);
}

/** Early evening, when a couple might do something about it */
export const quietHour = (hour: number) => hour >= 17 && hour < 21;

/** Anything either of them wrote that means "do more together" could be the wrong thing to say */
export const somethingWrong = (texts: (string | null | undefined)[]): boolean => texts.some(x => !!x && (dvSignal(x) || crisisSignal(x)));

/** What the model is asked for: one line about the quiet, one small thing drawn from what they've shared */
export function quietInstruction(name: string, partner: string, apart: boolean): string {
  return [
    `${name} and ${partner} usually leave each other something here most weeks, and for a while they barely have. Write ${name} two short sentences.`,
    "First, say lightly that it's been quieter here than usual for the two of them, and that no reason is needed.",
    'Never say or hint who went quiet, never use numbers or dates, never guess why, never use the words drift, distance, problem or worry, and no guilt.',
    'Then offer one small, specific thing for this week, taken from something both of them have shared or enjoyed together. Never mention a private entry.',
    apart ? 'They live in different places, so it has to work from apart: a film started at the same moment, the same meal on a call, a walk with voice notes.' : 'It should fit in an evening and cost little. If what you know says they live in different places, make it something that works from apart.',
    'If you know nothing specific they both liked, return an empty string. Return JSON: {"line": string}.',
  ].join(' ');
}

const BLAME = /\b(drift\w*|distan\w+|haven['’]?t|hasn['’]?t|have not|has not|didn['’]?t|stopped|ignor\w+|neglect\w*|fault|worr\w+|problem\w*|trouble|losing|lost|never|struggl\w+|weeks?|months?)\b|\d/i;

/** The model's line is used only if it keeps to that; otherwise the plain one goes out */
export function quietLine(raw: string, partner: string, apart: boolean): string {
  const s = raw.replace(/\s+/g, ' ').trim().replace(/[\u2018\u2019]/g, "'");
  const fine = s.length >= 50 && s.length <= 340 && !BLAME.test(s.split(/(?<=[.!?])\s+/)[0] ?? '') && !/\b(drift\w*|fault|neglect\w*)\b/i.test(s);
  return fine ? s : `It's been quieter in here than usual for the two of you. No reason needed. Want me to ${apart ? `set up something small with ${partner}, like a film you start at the same moment` : `find one small thing for you and ${partner} this week`}?`;
}

/** What saying yes asks Bella for, in the person's words */
export const quietAsk = (partner: string, apart: boolean): string => (apart
  ? `Help me set up something small with ${partner} this week that works from apart, like a film we start at the same moment or the same dinner on a call. Suggest a time that suits both our time zones.`
  : `Find one small thing for ${partner} and me to do this week, something we'd both like, and suggest a time.`);
