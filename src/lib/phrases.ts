// Where a line may break. Japanese and Chinese have no spaces, and a word cut in two at the end of a line looks like a
// mistake. Newer browsers can find the place themselves (word-break: auto-phrase), Safari and a canvas can't.

const SQUARE = /[\u3040-\u30ff\u4e00-\u9fff]/, KANA = /[\u3040-\u30ff]/, SHUT = /^[、。，．！？!?」』）)”’…ー々〜]/, OPEN = /[「『（(“]$/;

/** The pieces of a line, in order, that shouldn't be broken inside */
export function phrases(text: string): string[] {
  if (!SQUARE.test(text)) return text.split(/(?<= )/).filter(Boolean);
  const ja = KANA.test(text); let words: string[];
  try { words = [...new (Intl as any).Segmenter(ja ? 'ja' : 'zh', { granularity: 'word' }).segment(text)].map((x: any) => x.segment as string); } catch { words = [...text]; }
  const out: string[] = [];
  for (const w of words) {
    const last = out[out.length - 1];
    // Punctuation belongs to what it closes, a counter to its number; in Japanese, a short word in kana (を, で, して) leans on the
    // one before it, and お on the one after
    const leans = last !== undefined && (SHUT.test(w) || OPEN.test(last) || (/[0-9０-９]$/.test(last) && !SQUARE.test(last)) || /^(何度|何回|卫衣)$/.test(last + w) || (ja && (/^[お御ご]$/.test(last) || /[、。！？」』]お$/.test(last) || (/^[\u3040-\u309f]{1,2}$/.test(w) && !/^[お御ご]$/.test(w) && !/[、。！？…]$/.test(last)))));
    if (leans) out[out.length - 1] = last + w; else out.push(w);
  }
  return out;
}
