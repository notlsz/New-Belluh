// The whole story, to look back in. Bella is shown the last forty pages of a journal; everything before that she has to look up, the way
// a person would leaf back. Any language: words are looked for as they are, without their accents, and a word that's on few pages counts
// for more than one that's on many. Pure, so it's tested in Node (tests/story.test.ts); storydb.ts fetches what may be looked in.

import { daysBetween, isoDate, localDateParts, type LocalDate } from './occasions.ts';

export interface Page {
  kind: 'page' | 'note' | 'plan' | 'date';
  at: string;                 // when it was written, or when it was
  who: string | null;         // whose words; null when it's something the two of them did
  text: string;
  shared: boolean;            // false: private to the one who's asking
  id?: string; photo?: boolean; answering?: string | null;
}
export interface StoryAsk { words: string[]; from: string | null; to: string | null; who: 'me' | 'them' | null }
export interface Hit extends Page { day: string; score: number }
export interface Found { hits: Hit[]; pages: number; days: number; byWord: Record<string, number>; first: string | null; last: string | null; looked: number }

/** Without accents, capitals or width: "Señor" is found by "senor", and ＲＯＭＡ by "roma". Hangul and kana are put back together. */
export const plain = (s: string): string => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase();
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f]/;

/** "2025", "2025-10" or "2025-10-12", as the first or the last day it means */
function edge(v: unknown, end: boolean): string | null {
  const m = typeof v === 'string' ? /^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?/.exec(v.trim()) : null;
  if (!m) return null;
  const y = +m[1], mo = m[2] ? +m[2] : end ? 12 : 1, last = new Date(Date.UTC(y, mo, 0)).getUTCDate(), d = m[3] ? Math.min(+m[3], last) : end ? last : 1;
  return y > 1950 && y < 2200 && mo >= 1 && mo <= 12 && d >= 1 ? isoDate({ y, m: mo, d }) : null;
}

/** What she asked for, cleaned: a few words, a stretch of time, whose. Null when there's nothing to look for. */
export function readAsk(raw: Record<string, unknown>, today: string): StoryAsk {
  const list = (Array.isArray(raw.words) ? raw.words : typeof raw.words === 'string' ? raw.words.split(/[,;、，]/) : []).filter((w): w is string => typeof w === 'string');
  const words = [...new Set(list.map(w => plain(w).replace(/["“”'’]/g, '').replace(/\s+/g, ' ').trim()).filter(w => w.length >= (CJK.test(w) ? 1 : 2)))].slice(0, 12).map(w => w.slice(0, 40));
  let from = edge(raw.from, false), to = edge(raw.to, true);
  if (from && to && from > to) [from, to] = [to, from];
  if (from && from > today) from = null;
  const who = raw.who === 'me' || raw.who === 'them' ? raw.who : null;
  return { words, from, to, who };
}

const LETTER = /[\p{L}\p{N}]/u;
/** How a word is on a page: whole, at the start of one (an ending in another language; a short word only with an s), or inside another */
function strength(text: string, w: string): number {
  if (CJK.test(w)) return text.includes(w) ? 1 : 0;
  let i = text.indexOf(w), best = 0;
  for (; i >= 0 && best < 1; i = text.indexOf(w, i + 1)) {
    const starts = i === 0 || !LETTER.test(text[i - 1]), rest = /^[\p{L}\p{N}]*/u.exec(text.slice(i + w.length, i + w.length + 12))![0];
    best = Math.max(best, starts && (!rest || rest === 's' || w.length >= 5) ? 1 : w.length >= 5 ? 0.5 : 0.1);
  }
  return best;
}
/** "beaches" also finds "beach" */
const stem = (w: string) => (CJK.test(w) || w.length < 5 ? w : w.replace(/(?:ies|es|s)$/, ''));

export function searchStory(pages: Page[], ask: StoryAsk, me: string, tz: string, limit = 12): Found {
  const inTime = pages.map(p => ({ ...p, day: isoDate(localDateParts(new Date(p.at), tz)) }))
    .filter(p => p.text.trim() && (!ask.from || p.day >= ask.from) && (!ask.to || p.day <= ask.to) && (!ask.who || (ask.who === 'me' ? p.who === me : p.who !== null && p.who !== me)));
  const byDay = (a: { at: string }, b: { at: string }) => a.at.localeCompare(b.at);
  const sum = (hits: { day: string; at: string }[]) => { const d = hits.map(h => h.day).sort(); return { pages: hits.length, days: new Set(d).size, first: d[0] ?? null, last: d[d.length - 1] ?? null }; };
  if (!ask.words.length) {
    // Only a stretch of time: the longest pages say the most about it, told in order
    const top = [...inTime].sort((a, b) => b.text.length - a.text.length).slice(0, limit).sort(byDay);
    return { hits: top.map(p => ({ ...p, score: 1 })), ...sum(inTime), byWord: {}, looked: inTime.length };
  }
  const texts = inTime.map(p => plain(`${p.answering ?? ''} ${p.text}`)), words = ask.words.map(stem);
  const on = words.map(w => texts.map(t => strength(t, w))), n = Math.max(1, texts.length);
  const rare = on.map(s => { const df = s.filter(x => x >= 0.5).length; return df ? Math.log(1 + n / df) : 0; });
  const scored = inTime.map((p, i) => ({ ...p, score: on.reduce((t, s, w) => t + s[i] * rare[w], 0), whole: on.some(s => s[i] >= 0.5) })).filter(p => p.score > 0 && p.whole);
  const best = Math.max(0, ...scored.map(p => p.score)), close = scored.filter(p => p.score >= best * 0.34).sort((a, b) => b.score - a.score || b.at.localeCompare(a.at));
  return {
    hits: close.slice(0, limit).map(({ whole: _w, ...p }) => p), ...sum(scored),
    byWord: Object.fromEntries(ask.words.map((w, i) => [w, on[i].filter(x => x >= 0.5).length] as const).filter(([, c]) => c > 0)), looked: inTime.length,
  };
}

const parts = (iso: string): LocalDate => ({ y: +iso.slice(0, 4), m: +iso.slice(5, 7), d: +iso.slice(8, 10) });
/** "3 days ago", "14 months ago", "2 years ago": so nobody has to count */
export function ago(day: string, today: string): string {
  const n = daysBetween(parts(day), parts(today));
  if (n <= 0) return n === 0 ? 'today' : `in ${-n} days`;
  if (n === 1) return 'yesterday';
  if (n < 45) return `${n} days ago`;
  const months = Math.round(n / 30.44);
  return months < 24 ? `${months} months ago` : `${Math.round((n / 365.25) * 10) / 10} years ago`.replace('.0', '');
}

/** What goes back to her: the pages with their dates, and the counts, so "how many times" is counted and not guessed */
export function forBella(f: Found, names: Record<string, string>, me: string, ask: StoryAsk, today: string): Record<string, unknown> {
  const when = ask.from || ask.to ? `between ${ask.from ?? 'the beginning'} and ${ask.to ?? 'today'}` : 'in all of it';
  if (!f.hits.length) return { found: [], note: `Nothing ${ask.words.length ? `with those words ` : ''}${when} (${f.looked} pages looked at). Try once more with other words for it, in the language they write in, or say plainly that you can't find it in their journal. Never guess.` };
  const kind = { page: '', note: 'note: ', plan: 'plan: ', date: 'date night: ' } as const;
  return {
    found: f.hits.map(h => ({
      day: `${h.day} (${ago(h.day, today)})`, who: h.who ? names[h.who] ?? 'their partner' : 'both of them',
      words: `${kind[h.kind]}${h.answering ? `answering "${h.answering.slice(0, 100)}": ` : ''}${h.text.replace(/\s+/g, ' ').slice(0, 420)}`,
      ...(h.photo ? { photo: true } : {}), ...(!h.shared && h.who === me ? { private: 'only they can see this' } : {}),
    })),
    counted: { pages: f.pages, different_days: f.days, first: f.first, last: f.last, ...(Object.keys(f.byWord).length ? { pages_with_word: f.byWord } : {}) },
    note: `Looked ${when}. Answer from these with the date, in their own words where it helps, and say so if it isn't there. For "how many times", count the days that really are it. The pages you use are shown under your reply.`,
  };
}
