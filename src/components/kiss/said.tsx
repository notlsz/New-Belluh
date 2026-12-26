// What's said about a kiss, in the reader's words (docs/kiss.md). By itself, so a page that only shows one doesn't bring the whole screen along.
import React from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/kiss';
import Phrased from '../Phrased';
import type { Fact, Side } from '../../lib/kiss/kiss';

export const BIG = 'font-display font-normal leading-[1.02] [text-wrap:balance] [html:lang(ja)_&]:leading-[1.16] [html:lang(zh)_&]:leading-[1.16] [html:lang(ko)_&]:leading-[1.16]';

/** What's true about it, as said under it */
export function useSaid(): { secs: (ms: number) => string; count: (s: number) => string; fact: (x: Fact, names: readonly [string, string] | null) => string } {
  const T = useUi(words), { f, tag } = useI18n(), one = new Intl.NumberFormat(tag, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), who = (s: Side, n: readonly [string, string] | null) => n?.[s] || T.sides[s], down = (ms: number) => Math.floor(ms / 100) / 10;
  return { secs: ms => f(T.secs, { n: one.format(down(ms)) }), count: s => one.format(down(s * 1000)), // A thumb nobody has put a name to isn't Mr or Ms anybody
    fact: (x, n) => (x.say === 'both' ? T.both : f(n?.[x.who] ? T[x.say] : T[x.say].replace('{name}님은', '{name}는').replace(/\{name\}(さん|님)/, '{name}'), { name: who(x.who, n), n: x.n ?? '' })) };
}

/** Every sentence on a line of its own: "One thumb each." "Then kiss." */
export const Said: React.FC<{ text: string; whole?: string[] }> = ({ text, whole }) => <>{(text.match(/[^.!?。！？।]+[.!?。！？।]*[”’"]?\s*/g) ?? [text]).map((l, i) => <span key={i} className="block"><Phrased text={l.trim()} whole={whole} /></span>)}</>;
