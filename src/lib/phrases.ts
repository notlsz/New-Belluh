// Where a line may break. Japanese and Chinese have no spaces, and a word cut in two at the end of a line looks like a
// mistake. Newer browsers can find the place themselves (word-break: auto-phrase), Safari and a canvas can't.

const SQUARE = /[\u3040-\u30ff\u4e00-\u9fff]/, KANA = /[\u3040-\u30ff]/, THAI = /[\u0e00-\u0e7f]/, SHUT = /^[、。，．！？!?」』）)”’…ー々〜]/, OPEN = /[「『（(“]$/;

/** The pieces of a line, in order, that shouldn't be broken inside. `whole`: names in it, which no dictionary knows. */
export function phrases(text: string, whole: string[] = []): string[] {
  const names = whole.filter(n => SQUARE.test(n) && text.includes(n)).sort((a, b) => b.length - a.length);
  if (names.length) return phrases(names.reduce((t, n, i) => t.split(n).join(String.fromCharCode(0xe000 + i)), text)).map(p => p.replace(/[\ue000-\ue00f]/g, c => names[c.charCodeAt(0) - 0xe000]));
  // Thai: a space is where a sentence breathes, and there's none between words
  if (THAI.test(text)) { let w = text.split(/(?<= )/); try { w = [...new (Intl as any).Segmenter('th', { granularity: 'word' }).segment(text)].map((x: any) => x.segment as string); } catch { /* as it's written */ } return w.reduce<string[]>((a, x) => (a.length && (/^[\s”’).!?ๆฯ]+$/.test(x) || /[“‘(]$/.test(a[a.length - 1])) ? [...a.slice(0, -1), a[a.length - 1] + x] : [...a, x]), []); }
  if (!SQUARE.test(text)) return text.split(/(?<= )/).filter(Boolean);
  const ja = KANA.test(text); let words: string[];
  try { words = [...new (Intl as any).Segmenter(ja ? 'ja' : 'zh', { granularity: 'word' }).segment(text)].map((x: any) => x.segment as string); } catch { words = [...text]; }
  const out: string[] = [];
  for (const w of words) {
    const last = out[out.length - 1];
    // Punctuation belongs to what it closes, a counter to its number; in Japanese, a short word in kana (を, で, して) or an ending (ました, しょう) leans on the
    // one before it, and お on the one after; in Chinese, 的 and its like do
    const leans = last !== undefined && (SHUT.test(w) || OPEN.test(last) || (/[0-9０-９]$/.test(last) && !SQUARE.test(last)) || /^(何度|何回|卫衣)$/.test(last + w) || (ja && (/^[お御ご]$/.test(last) || /[、。！？」』]お$/.test(last) || ((/^[\u3040-\u309f]{1,2}$/.test(w) || /^(しょう|ましょう|でしょう|ました|ません|ください)$/.test(w)) && !/^[お御ご]$/.test(w) && !/[、。！？…]$/.test(last)))));
    if (leans || (!ja && last !== undefined && /^[的了吗呢吧们着过馆上儿]$/.test(w))) out[out.length - 1] = last + w; else out.push(w);
  }
  return out;
}
