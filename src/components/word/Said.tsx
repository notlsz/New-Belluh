// The word nobody can say, as large as its room allows, on as many lines as make it largest. Every letter lands on its own the first time.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useUi } from '../../i18n';
import words from '../../i18n/ui/word';
import { ems, TIED } from '../../lib/ems';
import { phrases } from '../../lib/phrases';
import { linesOf, SQUARE } from '../../lib/word/say';
import { clock } from '../../lib/word/day';
import { buzz } from '../../lib/buzz';

/** How much of its size a line needs: more where characters fill their square, and where something hangs below it */
const high = (w: string) => (SQUARE.test(w) ? 1.16 : TIED.test(w) ? (/[\u0590-\u05ff]/.test(w) ? 1.08 : /[\u0e00-\u0e7f]/.test(w) ? 1.38 : 1.5) : /[gjpqyçşţQ]/.test(w) ? 1.1 : .98);
const wide = (s: string) => ems(s) * (SQUARE.test(s) ? 1.02 : 1.035);
/** Where letters change with the one next to them, only the font knows how wide a word is */
const measured = (el: Element, s: string): number | null => { try { const c = document.createElement('canvas').getContext('2d')!; c.font = `100px ${getComputedStyle(el).fontFamily}`; return c.measureText(s).width / 100 * 1.04; } catch { return null; } };
const Said: React.FC<{ word: string; /** It has just been uncovered */ pop?: boolean; most?: number; className?: string; /** What stands right above it and right under it, in the same room */ before?: React.ReactNode; after?: React.ReactNode }> = ({ word, pop, most = 420, className = '', before, after }) => {
  const box = useRef<HTMLDivElement>(null), top = useRef<HTMLDivElement>(null), low = useRef<HTMLDivElement>(null), say = useRef<HTMLParagraphElement>(null), tied = TIED.test(word), [set, setSet] = useState<{ lines: string[]; px: number } | null>(null), tall = high(word);
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const fit = () => { const w = el.clientWidth, h = el.clientHeight - (top.current?.offsetHeight ?? 0) - (low.current?.offsetHeight ?? 0); if (!w || h <= 0) return; const long = (s: string) => (tied && say.current && measured(say.current, s)) || wide(s), lines = SQUARE.test(word) && [...word].length < 4 ? [word] : linesOf(word, long, phrases(word), h / w / tall), px = Math.floor(Math.min(most, w / Math.max(...lines.map(long)), h / (lines.length * tall))); setSet(o => (o && o.px === px && o.lines.join('|') === lines.join('|') ? o : { lines, px })); };
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); for (const x of [top.current, low.current]) if (x) ro.observe(x); if (tied) document.fonts?.addEventListener?.('loadingdone', fit); return () => { ro.disconnect(); document.fonts?.removeEventListener?.('loadingdone', fit); };
  }, [word, most]);
  let n = 0;
  return (
    <div ref={box} className={`said ${className}`}>
      {before && <div ref={top} className="said-before">{before}</div>}
      <p ref={say} className={`said-word font-display ${pop ? 'is-pop' : ''}`} style={{ fontSize: set?.px ?? 0, lineHeight: tall }} aria-label={word} data-testid="the-word" data-word={word}>
        {(set?.lines ?? [word]).map((l, i) => <span key={i} className="said-line" aria-hidden="true">{(tied ? l.split(/(?<=\s)/) : [...l]).map((c, k) => <span key={k} style={{ ['--i' as any]: n++ }}>{c}</span>)}</span>)}
      </p>
      {after && <div ref={low} className="said-after">{after}</div>}
    </div>
  );
};
export default Said;

/** How long it still counts. Only this ticks, not the page around it. */
export const Clock: React.FC<{ end: number; now: () => number; onOver?: () => void; className?: string; bare?: boolean }> = ({ end, now, onOver, className = '', bare }) => {
  const T = useUi(words), [left, setLeft] = useState(() => end - now()), over = useRef(onOver); over.current = onOver;
  useEffect(() => { let t = 0; const tick = () => { const l = end - now(); setLeft(l); if (l <= 0) { over.current?.(); return; } t = window.setTimeout(tick, (l % 1000) + 12); }; tick(); return () => clearTimeout(t); }, [end]);
  const [a, b] = T.over.split('{t}'), c = <span className="tabular-nums">{clock(left)}</span>;
  return <span className={className} role="timer" data-testid="clock">{bare ? c : <>{a}{c}{b}</>}</span>;
};

/** The last ten seconds, a number at a time, over everything */
export const Last: React.FC<{ end: number; now: () => number }> = ({ end, now }) => {
  const [n, set] = useState(0);
  useEffect(() => { let t = 0; const tick = () => { const left = end - now(); if (left > 10_000) { set(0); t = window.setTimeout(tick, Math.min(2 ** 31 - 1, left - 10_000 + 8)); return; } if (left <= 0) { set(0); return; } set(Math.ceil(left / 1000)); buzz(18); t = window.setTimeout(tick, (left % 1000) + 8); }; tick(); return () => clearTimeout(t); }, [end]);
  return n > 0 ? <div className="last" role="timer" data-testid="last"><span key={n} className="font-display">{n}</span></div> : null;
};

/** Until midnight, don't say · the word · a line about it · the bait, which is another one for each of the two */
export const Top: React.FC<{ word: string; line: string; bait?: string; pop?: boolean; children?: React.ReactNode; most?: number }> = ({ word, line, bait, pop, children, most }) => {
  const T = useUi(words);
  return (
    <div className="word-top" data-testid="word-top">
      <Said word={word} pop={pop} most={most} before={<p className="word-until">{T.until}</p>} after={<p className={`word-line ${pop ? 'is-late' : ''}`}>{line}</p>} />
      {bait && <p className={`word-bait ${pop ? 'is-later' : ''}`} data-testid="bait"><b>{T.bait}</b><span>{bait}</span></p>}
      {children}
    </div>
  );
};
