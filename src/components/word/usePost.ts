// "I said ████ four times." The picture and the lines that go out into the world, with the word blacked out in both (docs/dont-say-it.md).
import { useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/word';
import { addressHere, webOrigin } from '../../lib/address';
import { colorOf, numberOf } from '../../lib/word/day';
import { result } from '../../lib/word/say';
import { trackEvent } from '../../services/analytics';

export interface Posted { day: string; word: string; pic: string; /** Whoever holds the phone, alone: how often */ mine?: number; /** Two or more: who said it how often, the one with the most first */ rows?: { name: string; n: number }[] }
export function usePost(): { busy: boolean; note: string | null; go: (p: Posted) => Promise<void> } {
  const T = useUi(words), { f, num, lang, at } = useI18n(), [busy, setBusy] = useState(false), [note, setNote] = useState<string | null>(null);
  const go = async (p: Posted) => {
    if (busy) return; setBusy(true); setNote(null); const print = await import('../../lib/word/print'), top = p.rows?.[0], n = top ? top.n : p.mine ?? 0, X = '{x}';
    const head = top ? (top.n ? f(top.n === 1 ? T.t1 : T.tN, { name: top.name, n: num(top.n) }) : f(T.t0, { name: top.name })) : n ? f(n === 1 ? T.p1 : T.pN, { n: num(n) }) : T.p0;
    const probe = document.createElement('span'); probe.className = 'font-display'; document.body.appendChild(probe); const serif = getComputedStyle(probe).fontFamily; probe.remove();
    const all = p.rows ? p.rows.reduce((a, r) => a + r.n, 0) : n, blob = await print.picture({ head: head.includes(X) ? head : `${head} ${X}`, word: p.word, under: n || top ? undefined : T.p0b, pic: all ? p.pic : p.rows ? '😇' : '🤐', n: all || 1, bg: colorOf(p.day), foot: addressHere('/word') /* short enough to type in, and it opens in whatever its reader reads */, cjk: ['ja', 'zh', 'ko'].includes(lang), serif });
    const text = p.rows || n ? result(f(T.head, { n: num(numberOf(p.day)) }), p.word, p.rows ?? [{ name: '', n }], p.pic, `${webOrigin()}${at('/word')}`) : `${T.p0} ${webOrigin()}${at('/word')}`;
    const how = blob ? await print.post(new File([blob], 'belluh.jpg', { type: 'image/jpeg' }), text) : null; setBusy(false); if (how) trackEvent('word_posted', { n: all, with: p.rows ? p.rows.length : 1 }); if (how === 'saved') setNote(T.saved);
  };
  return { busy, note, go };
}
