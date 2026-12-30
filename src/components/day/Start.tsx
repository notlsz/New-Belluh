// When did it start? One date, and what it was that day (docs/day.md). The date is the phone's own picker under a line that says it the way it's said here.
import React, { useState } from 'react';
import HeapView from '../word/HeapView';
import Title from '../front/Title';
import { actAt } from '../../lib/kiss/where';
import { canBe } from '../../lib/day/count';
import { WAITING } from '../../lib/day/things';
import DateField from './DateField';
import { WHY, type Why } from '../../lib/day/link';
import type { Say } from './useSay';

/** `of` is whoever has said theirs already: then it's two cards, and theirs stays shut */
const Start: React.FC<{ say: Say; head: string; sub: string; go: string; d: string; w: Why | null; onSay: (d: string, w: Why | null) => void; of?: string; me?: string; /** Whoever was asked, when the link didn't say their name */ setMe?: (v: string) => void; children?: React.ReactNode }> = ({ say, head, sub, go, d: was, w: did, onSay, of, me = '', setMe, children }) => {
  const { W, place, own } = say, [d, setD] = useState(was), [w, setW] = useState<Why | null>(did), [no, setNo] = useState(false), there = canBe(d), ok = there && (!setMe || !!me.trim()), field = <DateField say={say.long} value={d} onChange={v => { setD(v); setNo(false); }} label={W.when} />;
  // Where a kiss isn't talked about, nobody's asked about one
  const whys = WHY.filter(x => x !== 'kiss' || actAt(place, own) === 'kiss');
  return (
    <form className={`day-in is-start ${of ? 'is-turn' : ''}`} onSubmit={e => { e.preventDefault(); if (ok) onSay(d, w); else setNo(!there); }}>
      <div className="day-top"><Title first>{head}</Title><p className="day-sub">{sub}</p></div>
      <div className="day-mid">
        {of ? <div className="day-shut"><div><p className="day-who font-display">{of}</p><p className="day-said font-display" aria-hidden="true">{say.q}</p></div>
          <div>{setMe ? <input className="day-field" value={me} onChange={e => setMe(e.target.value)} placeholder={W.you} aria-label={W.you} maxLength={24} autoComplete="given-name" enterKeyHint="done" data-testid="day-you" /> : <p className="day-who font-display">{me}</p>}{field}</div></div> : field}
        <div className="day-under">
          <fieldset className="day-why" data-on={there ? '' : undefined}><legend>{W.what}</legend>
            <div>{whys.map(x => <button key={x} type="button" role="radio" aria-checked={w === x} onClick={() => setW(w === x ? null : x)}>{W.why[x]}</button>)}</div></fieldset>
          {!of && <div className="day-wait" aria-hidden="true"><HeapView ids={there ? [] : WAITING} pic={id => id} label="" /></div>}
        </div>
      </div>
      <div className="day-low">
        {no && <p className="day-no" role="alert">{W.no}</p>}
        <button type="submit" className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="day-go">{go}</button>
        {children}
      </div>
    </form>
  );
};
export default Start;
