// "Now tell on them." One thing at a time, worked like the deck they met on: guilty to the right, innocent to the left. Or
// their own words.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Deck, { DeckButtons, type DeckHandle, type DeckItem } from '../deck/Deck';
import Fit from '../deck/Fit';
import { useUi } from '../../i18n';
import words from '../../i18n/ui/half';
import { Big } from '../../lib/emoji3d';
import { ownWords, TELL_MAX, type Told } from '../../lib/half/half';
import { TONES } from '../../lib/deck';
import { trackEvent } from '../../services/analytics';

/** One picture for each of the lines in src/i18n/ui/half.ts, in their order; the ones from home share the last */
const TELL_ART = ['😴', '🎬', '🍟', '🚿', '🐶', '📸', '🗝️', '🎤', '📺', '🧦', '🧥', '🗺️', '😭', '🍰', '💬', '👋'];
/** The lines in a new order every time, a well-known one first; the ones from home are said in their own words */
function dealt(n: number, local: string[]): Told[] {
  const all: Told[] = [...Array.from({ length: n }, (_, i) => ({ n: i })), ...local.map(own => ({ own }))];
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return all;
}
export const GROUND = [TONES.butter.bg, TONES.peach.bg, TONES.mint.bg, TONES.lilac.bg];

const Tells: React.FC<{ onTold: (t: Told) => void; /** The color it's played on, for the whole screen */ onGround: (color: string) => void }> = ({ onTold, onGround }) => {
  const T = useUi(words), deck = useRef<DeckHandle>(null);
  const [cards] = useState(() => dealt(T.tells.length, T.local)), [at, setAt] = useState(0), [own, setOwn] = useState<string | null>(null);
  useEffect(() => onGround(GROUND[at % GROUND.length]), [at]);
  const items = useMemo<DeckItem[]>(() => cards.map((c, i) => {
    const text = c.own ?? T.tells[c.n!];
    return {
      id: String(i), label: text, left: { label: T.innocent, run: () => { setAt(i + 1); if (i === cards.length - 1) setOwn(''); } }, right: { label: T.guilty, run: () => { trackEvent('half_told', { own: false }); onTold(c); } },
      face: <div className="deck-face"><div className="deck-art" aria-hidden="true"><Big e={c.own ? '🤫' : TELL_ART[c.n!]} style={{ transform: `rotate(${i % 2 ? 7 : -7}deg)` }} /></div><div className="h-[44%] shrink-0 flex flex-col justify-end overflow-hidden"><Fit text={text} max={46} min={22} whole /></div></div>,
    };
  }), [cards, T, onTold]);
  const writing = own !== null, said = ownWords(own ?? '');
  return (
    <div className="absolute inset-0 flex flex-col px-5 pb-[max(1rem,env(safe-area-inset-bottom))] overflow-y-auto">
      <h1 className="shrink-0 pt-1 text-center font-display text-[clamp(2rem,8.6vw,3.2rem)] leading-[1.02] text-slate-900 [text-wrap:balance] [word-break:auto-phrase]">{T.tell}</h1>
      {writing ? (
        <form className="w-full max-w-[27rem] m-auto pb-10" onSubmit={e => { e.preventDefault(); if (said) { trackEvent('half_told', { own: true }); onTold({ own: said }); } }}>
          {at >= cards.length && <p className="mb-4 text-center text-[16.5px] font-medium text-slate-800">{T.cleared}</p>}
          <input autoFocus value={own ?? ''} onChange={e => setOwn(e.target.value.slice(0, TELL_MAX))} maxLength={TELL_MAX} placeholder={T.ownHint} aria-label={T.own} enterKeyHint="done" className="w-full h-[4.2rem] rounded-[1.6rem] bg-white px-5 text-[18px] font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-[3px] focus:ring-slate-900" />
          <button type="submit" disabled={!said} className="deck-btn w-full mt-3 bg-slate-900 text-white hover:bg-black">{T.ownDone}</button>
          {at < cards.length && <button type="button" onClick={() => setOwn(null)} className="mx-auto mt-1.5 flex h-12 items-center px-4 text-[16px] font-semibold text-slate-800 hover:opacity-65">{T.cards}</button>}
        </form>
      ) : (
        <div className="w-full max-w-[25rem] flex-1 min-h-[24rem] max-h-[43rem] mx-auto my-auto flex flex-col">
          <div className="relative flex-1 min-h-[15rem] mt-6"><Deck ref={deck} items={items.slice(at, at + 3)} hint={at === 0} className="absolute inset-0" /></div>
          <DeckButtons item={items[at]} go={w => deck.current?.go(w)} className="mt-10" />
          <button type="button" onClick={() => setOwn('')} className="mx-auto mt-1 flex h-12 items-center px-4 text-[16px] font-semibold text-slate-800 hover:opacity-65">{T.own}</button>
        </div>
      )}
    </div>
  );
};
export default Tells;
