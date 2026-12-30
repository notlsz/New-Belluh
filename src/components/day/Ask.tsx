// "Does Dan say the same day?" (docs/day.md): two names, a link with the answer sealed in it, and then a page that waits for the other one's.
import React, { useEffect, useRef, useState } from 'react';
import Title from '../front/Title';
import { day } from '../../lib/day/api';
import { openBoth, question, questionLink, type Both, type Why } from '../../lib/day/link';
import { keepAsked, type Asked } from '../../lib/day/keep';
import { nameFrom } from '../../lib/invite';
import { passOn } from '../../lib/passOn';
import { webOrigin } from '../../lib/address';
import { setTwo } from '../../lib/two';
import { nextLook } from '../../lib/word/api';
import { dayNumber, localDate } from '../../lib/deck';
import { trackEvent } from '../../services/analytics';
import type { Say } from './useSay';

/** One first name, in the card it belongs to */
export const NameField: React.FC<{ say: Say; i: 0 | 1; names: [string, string]; set: (n: [string, string]) => void }> = ({ say, i, names, set }) => (
  <input className="day-field" value={names[i]} onChange={e => set(i ? [names[0], e.target.value] : [e.target.value, names[1]])} placeholder={i ? say.W.them : say.W.you} aria-label={i ? say.W.them : say.W.you} maxLength={24} autoComplete={i ? 'off' : 'given-name'} enterKeyHint={i ? 'done' : 'next'} data-testid={i ? 'day-them' : 'day-you'} />
);

/** Looks whether they've said it, often at first and less and less, and not at all while nobody's looking */
export function useAnswer(x: Asked | null, on: (both: Both, shut: string, settled: 0 | 1 | null) => void) {
  const then = useRef(on); then.current = on;
  useEffect(() => {
    if (!x || x.shut) return; let off = false, t = 0; const from = Date.now();
    const look = async () => {
      clearTimeout(t); if (off || document.hidden) return; const r = await day.look(x.id); if (off) return;
      const both = r.data?.said ? await openBoth(r.data.said, x.key) : null; if (off) return; if (both && r.data) { then.current(both, r.data.said, r.data.settled); return; }
      t = window.setTimeout(look, nextLook(Date.now() - from, false));
    };
    void look(); const back = () => { if (!document.hidden) void look(); }; document.addEventListener('visibilitychange', back); window.addEventListener('focus', back); return () => { off = true; clearTimeout(t); document.removeEventListener('visibilitychange', back); window.removeEventListener('focus', back); };
  }, [x?.id, x?.shut]);
}

const Ask: React.FC<{ say: Say; d: string; w: Why | null; names: [string, string]; setNames: (n: [string, string]) => void; asked: Asked | null; onAsked: (x: Asked) => void; onBack: () => void }> = ({ say, d, w, names, setNames, asked, onAsked, onBack }) => {
  const { W, f, at } = say, [note, setNote] = useState<string | null>(null), [busy, setBusy] = useState(false), me = nameFrom(names[0]), them = nameFrom(names[1]), form = useRef<HTMLFormElement>(null);
  const link = useRef<string | null>(null);
  const send = async () => {
    if (!me || !them || busy) { form.current?.querySelector<HTMLInputElement>(me ? '[data-testid=day-them]' : '[data-testid=day-you]')?.focus(); return; } setBusy(true); setTwo({ me, them });
    // The same question again is the same link: whoever has it already needn't open another
    let x = asked && asked.them === them && asked.d === d ? asked : null;
    if (!link.current || !x) { const q = await question({ n: me, d, w }, them); link.current = questionLink(webOrigin(), at('/day'), q); x = { id: q.id, key: q.key, me, them, d, w, at: Date.now() }; }
    const how = await passOn(W.tell, link.current); setBusy(false); trackEvent('day_asked', { how: how === null ? 'closed' : how === 'shared' || how === 'copied' ? how : 'shown' }); if (how === null) return;
    keepAsked(x); onAsked(x); setNote(how === 'copied' ? f(W.copied, { name: them }) : how === 'shared' ? null : how);
  };
  return (
    <form ref={form} className="day-in" onSubmit={e => { e.preventDefault(); void send(); }}>
      <div className="day-top"><Title>{asked ? f(W.wait, { name: asked.them }) : them ? f(W.same, { name: them }) : W.sameNone}</Title><p className="day-sub">{asked ? W.waitB : W.sealed}</p></div>
      <div className="day-mid">
        <div className="day-shut" data-wait={asked ? '' : undefined}>{([0, 1] as const).map(i => <div key={i}>{asked ? <p className="day-who font-display">{i ? asked.them : asked.me}</p> : <NameField say={say} i={i} names={names} set={setNames} />}<p className="day-said font-display" aria-hidden={i ? true : undefined}>{i ? say.q : say.long(localDate(d)!)}</p></div>)}</div>
      </div>
      <div className="day-low">
        {note && <p className="day-note" role="status" data-testid="day-note">{note}</p>}
        <button type="submit" disabled={busy} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="day-send">{them ? f(W.ask1, { name: them }) : W.ask0}</button>
        <button type="button" onClick={onBack} className="word-link">{say.day(dayNumber(localDate(d)) ?? 1)}</button>
      </div>
    </form>
  );
};
export default Ask;
