// What hangs beside a work (docs/draw-me.md): its title, who made it out of whom, and one true thing about how it was drawn. The same card is
// filled in by whoever has just drawn it.
import React, { useMemo, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/draw';
import PlaqueCard from './PlaqueCard';
import Phrased from '../Phrased';
import { Big } from '../../lib/emoji3d';
import { ems } from '../../lib/ems';
import { noteFor, QUOTE, type Work } from '../../lib/draw/work';
import { factsOf } from '../../lib/draw/ink';

export type Words = typeof words extends { en: infer W } ? W : never;
/** Everything that's written about a work, in the reader's language */
export function usePlaque() {
  const T = useUi(words), { f, num } = useI18n();
  return {
    T,
    title: (w: Pick<Work, 'quote'>, or = '') => (w.quote ? f(T.quote, { q: w.quote }) : or),
    by: (w: Pick<Work, 'muse' | 'artist'>) => f(T.by, { muse: w.muse, artist: w.artist }),
    medium: (w: Pick<Work, 'drawing'>) => f(T.medium, { s: num(Math.max(1, Math.round(factsOf(w.drawing).used / 1000))) }),
    note: (w: Work) => { const s = noteFor(w), n = Object.fromEntries(Object.entries(s.n).map(([k, v]) => [k, num(v as number)])); return f(T.notes[s.id], { ...n, muse: w.muse, artist: w.artist }); },
  };
}

export const Plaque: React.FC<{ work: Work; /** Over it when nobody said anything */ or?: string; /** What the work is called, when the day gave it a title */ as?: string; price?: number | null; /** On the wall: only what it's worth, a gallery's red dot does the rest */ wall?: boolean; small?: boolean; className?: string }> = ({ work, or, as, price, wall, ...rest }) => {
  const P = usePlaque(); const who = [work.muse, work.artist], say = (s: string) => (s ? <Phrased text={s} whole={who} /> : undefined); return <PlaqueCard title={say(as || P.title(work, or))} said={as ? say(P.title(work)) : undefined} by={P.by(work)} how={P.medium(work)} note={say(P.note(work))} sold={typeof price === 'number' ? (wall ? P.T.prices : P.T.soldFor)[price] ?? null : null} {...rest} />;
};

const FIELD = 'block w-full bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none';
/** The same card, to fill in. Names that are known already aren't asked for. */
export const PlaqueForm: React.FC<{ quote: string; onQuote: (v: string) => void; ask: string; names?: { /** Left out when everybody knows who it is */ muse?: string; artist: string; onMuse?: (v: string) => void; onArtist?: (v: string) => void; askArtist?: string }; /** As soon as it can be told: how it was made, and what's true about it */ work?: Work | null }> = ({ quote, onQuote, ask, names, work }) => {
  const P = usePlaque(), { T } = P, [from, setFrom] = useState(() => Math.floor(Math.random() * T.quotes.length)), some = useMemo(() => Array.from({ length: 3 }, (_, i) => T.quotes[(from + i) % T.quotes.length]), [from, T]);
  return (
    <div>
      <div className="plaque">
        <div className="quote-box" style={{ ['--ask' as any]: (ems(ask) * 1.04).toFixed(2) }}><input value={quote} onChange={e => onQuote([...e.target.value].slice(0, QUOTE).join(''))} placeholder={ask} aria-label={ask} autoComplete="off" enterKeyHint="next" data-testid="quote" className={`${FIELD} font-display text-[1.6rem] leading-[1.15]`} /></div>
        {names && <div className={`mt-3 grid gap-2 ${names.muse === undefined ? '' : 'grid-cols-2'}`}>
          {([['muse', T.their, names.muse, names.onMuse], ['artist', names.askArtist ?? T.your, names.artist, names.onArtist]] as const).map(([k, l, v, on]) => v !== undefined && (
            <label key={k} className="min-w-0 rounded-[1rem] bg-[#f3f6f8] px-3.5 pt-2 pb-2.5"><span className="block text-[13.5px] font-semibold text-slate-600">{l}</span><input id={`draw-${k}`} value={v} readOnly={!on} onChange={e => on?.(e.target.value.slice(0, 24))} autoComplete={k === 'artist' ? 'given-name' : 'off'} autoCapitalize="words" spellCheck={false} enterKeyHint="done" className={`${FIELD} text-[17px] font-semibold leading-[1.4]`} /></label>
          ))}
        </div>}
        {work && <div className="plaque-in" data-testid="told-note"><p className="plaque-how mt-3">{P.medium(work)}</p><p className="plaque-note !mt-1"><Phrased text={P.note(work)} whole={[work.muse, work.artist]} /></p></div>}
      </div>
      <div className="draw-ideas mt-2.5 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setFrom(n => (n + 3) % T.quotes.length)} aria-label={T.others} title={T.others} className="-ml-1.5 w-11 h-11 flex items-center justify-center hover:opacity-65"><Big e="🎲" size={28} /></button>
        {some.map(q => <button key={q} type="button" onClick={() => onQuote(q.replace(/[.。]$/, ''))} className="draw-chip" data-testid="idea">{q}</button>)}
      </div>
    </div>
  );
};
