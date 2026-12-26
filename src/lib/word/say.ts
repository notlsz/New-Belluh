// Saying something about the word without saying it (docs/dont-say-it.md): it's blacked out wherever it would be read by somebody who isn't playing.
// Pure, so it's tested (tests/word.test.ts).
export const SQUARE = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Somebody types a straight apostrophe or none; what they said is the same */
const loose = (w: string) => [...w.normalize('NFC')].map(c => (/[’'`´]/.test(c) ? "[’'`´]?" : /\s/.test(c) ? '\\s+' : esc(c))).join('');
/** Where the word is in what they said. In languages with spaces only as a word of its own, or with an ending on it. */
export function finds(quote: string, word: string): [number, number][] {
  const w = word.trim(); if (!w) return []; const re = SQUARE.test(w) ? new RegExp(loose(w), 'giu') : new RegExp(`(?<![\\p{L}\\p{M}])${loose(w)}`, 'giu');
  return [...quote.normalize('NFC').matchAll(re)].filter(m => m[0].length > 0).map(m => { const from = m.index!; let to = from + m[0].length; if (!SQUARE.test(w)) { const more = /^[\p{L}\p{M}]*/u.exec(quote.slice(to))![0]; if (more.length > (w.length > 3 ? 2 : 0)) return null; to += more.length; } return [from, to] as [number, number]; }).filter((x): x is [number, number] => !!x);
}
/** What they said in pieces, and which of them are the word */
export function pieces(quote: string, word: string): { text: string; hot: boolean }[] {
  const out: { text: string; hot: boolean }[] = []; let at = 0;
  for (const [a, b] of finds(quote, word)) { if (a > at) out.push({ text: quote.slice(at, a), hot: false }); out.push({ text: quote.slice(a, b), hot: true }); at = b; }
  if (at < quote.length) out.push({ text: quote.slice(at), hot: false }); return out;
}
/** As many black boxes as it has letters: it's a hint, and it's all anybody gets */
export const blocks = (word: string): string => [...word.trim()].map(c => (/\s/.test(c) ? ' ' : '█')).join('').replace(/█{13,}/g, '█'.repeat(12));
/** What they said, with the word blacked out */
export const hush = (quote: string, word: string): string => pieces(quote, word).map(p => (p.hot ? blocks(p.text) : p.text)).join('');
/** The day as text, for any chat: a line each, and what they owe as pictures. It says how it went and never about what. */
export function result(head: string, word: string, rows: { name: string; n: number }[], pic: string, address: string): string {
  return [head, blocks(word), ...rows.map(r => `${r.name} ${r.n ? pic.repeat(Math.min(r.n, 12)) + (r.n > 12 ? ` ×${r.n}` : '') : '😇'}`.trim()), address].join('\n');
}
/** The word on as many lines as make it largest: a phrase of three words isn't set the size of a caption. `ratio`: how high its room is for its width. */
export function linesOf(word: string, ems: (s: string) => number, parts: string[], ratio: number, most = 3): string[] {
  const all = parts.map(p => p.trim()).filter(Boolean), join = /\s/.test(word.trim()) ? ' ' : ''; const worth = (got: string[]) => { const wide = Math.max(...got.map(ems)); return Math.min(1 / wide, ratio / got.length) * (1 + .06 / wide); }; let best = [word.trim()], score = worth(best) * 1.1; if (all.length < 2) return best;
  const cut = (at: number, got: string[]): void => {
    if (at === all.length) { const s = worth(got); if (s > score) { score = s; best = got; } return; } if (got.length >= most) return;
    for (let i = at + 1; i <= all.length; i++) if (got.length || i < all.length) cut(i, [...got, all.slice(at, i).join(join)]);
  };
  cut(0, []); return best;
}
