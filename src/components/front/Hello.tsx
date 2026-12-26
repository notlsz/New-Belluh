// "Happy New ████!" (docs/dont-say-it.md): on December 31 the word nobody can say is in the one thing everybody wants to say. The greeting of whoever's reading, as large as it goes,
// and everybody else's on a belt under it: a bar lifts the second it's midnight there.
import React, { useEffect, useMemo, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import { wordsId } from '../../i18n/locale';
import front from '../../i18n/ui/wordFront';
import { eveOf, freeAt, GREETINGS, greetingFor, inOne, linesIn, nextFree, type Bit, type Greeting } from '../../lib/word/greetings';
import { clock } from '../../lib/word/day';

const RTL = /^(ar|he)/;
/** Some of it, the word under a bar until it's midnight. What closes the sentence never ends up on a line without the word. */
const Bits: React.FC<{ bits: Bit[]; free?: boolean }> = ({ bits, free }) => <>{bits.map(([t, word], i) => { if (!word) { const tied = i > 0 ? /^\S*/.exec(t)![0] : ''; return <React.Fragment key={i}>{t.slice(tied.length)}</React.Fragment>; } const after = bits[i + 1]?.[0] ?? ''; return <span key={i} className="hello-end"><span className={`hello-word ${free ? 'is-free' : ''}`}><span>{t}</span></span>{/^\S*/.exec(after)![0]}</span>; })}</>;
/** Read aloud, it's a word that's missing */
const said = (g: Greeting, free?: boolean) => ({ lang: g.tag, dir: RTL.test(g.tag) ? 'rtl' as const : 'ltr' as const, role: 'img', 'aria-label': free ? g.text.join('') : `${g.text[0]}…${g.text[2]}` });
export const Hello: React.FC<{ g: Greeting; free?: boolean }> = ({ g, free }) => <span className="hello font-display" {...said(g, free)}><span aria-hidden="true"><Bits bits={inOne(g).bits} free={free} /></span></span>;

/** Which night, whose greeting, and what may be said already. Nothing of it is known until this runs in somebody's browser. */
export function useEve(): { g: Greeting; eve: string | null; now: number; free: boolean } {
  const { lang, country, place, mine, own } = useI18n(), g = greetingFor(own ?? mine ?? wordsId(lang, country), place), [now, setNow] = useState(0);
  // A second at a time while midnight is going round; before that there's nothing to count
  useEffect(() => { let t = 0; const tick = () => { const n = Date.now(); setNow(n); const e = eveOf(n), start = freeAt(GREETINGS[0], e) - 86_400_000, end = freeAt(GREETINGS[GREETINGS.length - 1], e); t = window.setTimeout(tick, n > start && n < end + 2000 ? 1000 - (n % 1000) + 8 : 60_000); }; tick(); return () => clearTimeout(t); }, []);
  const eve = now ? eveOf(now) : null; return { g, eve, now, free: !!eve && freeAt(g, eve) <= now };
}
/** As large as it goes: on a phone on the lines that make it largest, on a wide screen on one, when it isn't a long one */
export const HelloBig: React.FC<{ g: Greeting; free: boolean }> = ({ g, free }) => {
  const lines = linesIn(g), one = inOne(g).wide;
  return <h2 className="hello-box" style={{ ['--w' as any]: (Math.max(...lines.map(l => l.wide)) * 1.07).toFixed(2), ['--all' as any]: (one * 1.06).toFixed(2) }}><span className={`hello hello-big font-display ${one < 8.6 ? 'is-one' : ''}`} {...said(g, free)}><span aria-hidden="true">{lines.map((l, i) => <React.Fragment key={i}>{i > 0 && ' '}<span className="hello-line"><Bits bits={l.bits} free={free} /></span></React.Fragment>)}</span></span></h2>;
};

export const Belt: React.FC<{ eve: string | null; now: number }> = ({ eve, now }) => {
  const T = useUi(front), { f, tag } = useI18n();
  const names = useMemo(() => { if (!eve) return null; try { const n = new Intl.DisplayNames([tag.replace(/-u-.*$/, ''), 'en'], { type: 'region', style: 'short' }); return (cc: string) => n.of(cc) ?? cc; } catch { return (cc: string) => cc; } }, [tag, !eve]);
  const next = eve ? nextFree(eve, now) : null, soon = next && next.at - now < 86_400_000 ? next : null, row = (again: boolean) => <ul className="belt-row" aria-hidden={again || undefined}>{GREETINGS.map(g => <li key={g.cc}><Hello g={g} free={!!eve && freeAt(g, eve) <= now} /><span className="belt-place">{names?.(g.cc) ?? '\u00a0'}</span></li>)}</ul>;
  return (
    <div className="belt" data-testid="belt" data-next={next?.x.cc}>
      <p className="belt-say font-sans" role={soon ? 'timer' : undefined}>{soon ? <>{f(T.eveN, { place: names?.(soon.x.cc) ?? '' })} <span className="tabular-nums" data-testid="belt-clock">{clock(soon.at - now)}</span></> : next || !eve ? T.eveW : null}</p>
      <div className="belt-run">{row(false)}{row(true)}</div>
    </div>
  );
};
