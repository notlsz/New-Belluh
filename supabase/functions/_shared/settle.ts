// "What do you want to eat?" "I don't know, you pick." Bella deals the same few cards to both phones, each of them swipes on their own, and
// the first one both of them want is it. Nobody hears what the other said no to, not even that they said it: a card one of them wants stays
// quiet until the other wants it too. Pure (tests/settle.test.ts); settledb.ts keeps the swipes, where neither of them can read the other's.

export interface Choice { title: string; line: string | null; emoji: string; url: string | null }
export interface SettleDraft { question: string; options: Choice[]; one: boolean }          // one: the first they both want ends it (tonight); else all of them count (a cat's name)
export const FEWEST = 3, MOST = 10;

const s = (x: unknown, max: number) => (typeof x === 'string' ? x.replace(/[*_#`]/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : '');
const EMOJI = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2})(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier})*/u;
/** A picture for a card when she gave none, from what the question is about */
const PLAIN: [RegExp, string][] = [[/name|名前|이름|名字|nom|nome|namen?|nombre/i, '🏷️'], [/eat|dinner|lunch|food|食|먹|吃|mang|essen|comer|cena/i, '🍽️'], [/watch|film|movie|映画|영화|电影|serie/i, '🍿'], [/go|trip|travel|旅|여행|旅行|voyage|viagg|reise|viaj/i, '🧳']];
const plainFor = (q: string) => PLAIN.find(([re]) => re.test(q))?.[1] ?? '✨';

/** What she wants to put to them, checked. A string says what to mend. `links`: places she has just found, by name, so a card opens the right map. */
export function readSettle(raw: Record<string, unknown>, links: Record<string, string> = {}): SettleDraft | string {
  const question = s(raw.question, 90), seen = new Set<string>(), options: Choice[] = [];
  if (question.length < 3) return 'Give the question in their words, short: "What do we eat tonight?"';
  for (const o of Array.isArray(raw.options) ? raw.options : []) {
    const title = s(typeof o === 'string' ? o : (o as any)?.title, 48), key = title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    if (!title || !key || seen.has(key)) continue;
    seen.add(key);
    const given = s((o as any)?.emoji, 16), e = EMOJI.exec(given)?.[0] ?? EMOJI.exec(title)?.[0] ?? plainFor(question);
    options.push({ title: title.replace(EMOJI, '').trim() || title, line: s((o as any)?.line, 90) || null, emoji: e, url: links[key] ?? null });
    if (options.length >= MOST) break;
  }
  if (options.length < FEWEST) return `Give ${FEWEST} to ${MOST} different options, each a card: a title, a few words on why, one emoji.`;
  return { question, options, one: raw.one !== false };
}
export const keyOf = (title: string) => title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** One person's swipes: true, false, or null for a card they haven't come to */
export type Swipes = (boolean | null)[];
export const cleanSwipes = (x: unknown, n: number): Swipes => Array.from({ length: n }, (_, i) => (Array.isArray(x) && typeof x[i] === 'boolean' ? x[i] : null));
export const both = (a: Swipes, b: Swipes): number[] => a.map((v, i) => (v === true && b[i] === true ? i : -1)).filter(i => i >= 0);
export const through = (a: Swipes): boolean => a.every(v => v !== null);

export type SettleState = 'mine' | 'waiting' | 'settled' | 'none';
/** Where it stands for one of them. Never says what the other swiped, nor that something they want is waiting for the other. */
export function stateOf(o: { mine: Swipes; theirs: Swipes; one: boolean }): { state: SettleState; both: number[] } {
  const m = both(o.mine, o.theirs), done = through(o.mine) && through(o.theirs);
  if (o.one && m.length) return { state: 'settled', both: m.slice(0, 1) };
  if (done) return { state: m.length ? 'settled' : 'none', both: m };
  return { state: through(o.mine) ? 'waiting' : 'mine', both: o.one ? [] : through(o.mine) ? [] : [] };
}
/** The order the cards come in: hers for one of them, another for the other, so the first card doesn't win by being first */
export function orderFor(n: number, second: boolean): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  if (!second) return a;
  const step = [3, 5, 7, 2].find(k => n % k !== 0 && k < n) ?? 1;
  return a.map(i => (i * step + 1) % n);
}
