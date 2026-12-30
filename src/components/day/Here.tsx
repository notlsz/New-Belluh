// For whoever came from a place's poster (docs/day.md, "A place"): the first hundred couples there have Duo for good, and whether anybody there has been together longer. Their day is only
// sent when they ask that.
import React, { useState } from 'react';
import { place, type Place } from '../../lib/day/api';
import { cameFrom } from '../../lib/day/keep';
import { trackEvent } from '../../services/analytics';
import type { DayMoreWords } from '../../i18n/ui/dayMore';
import type { Say } from './useSay';

const Here: React.FC<{ say: Say; M: DayMoreWords; spot: Place; setSpot: (p: Place) => void; d: string; onTake: () => void; children?: React.ReactNode }> = ({ say, M, spot, setSpot, d, onTake, children }) => {
  const { W, f, num } = say, [busy, setBusy] = useState(false), [note, setNote] = useState<string | null>(null), said = spot.longer !== null;
  const ask = async () => { const mine = cameFrom()?.mine; if (!mine || busy) return; setBusy(true); const r = await place.say(spot.code, mine, d); setBusy(false); if (r.data && !r.data.many) { setSpot(r.data); trackEvent('day_place', { longer: r.data.longer }); } else setNote(W.trouble); };
  return <>
    <p className="day-safe" data-testid="place-said">{f(M.seat, { n: num(spot.seats), place: spot.name, last: say.last })} <b>{f(M.seatLeft, { n: num(spot.left) })}</b></p>
    <button type="button" onClick={onTake} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="place-take">{M.seatGo}</button>
    {said ? <p className="day-place font-display" data-testid="place-longer">{spot.said <= 1 ? f(M.placeFirst, { place: spot.name }) : <>{spot.longer ? f(M.placeLong, { n: num(spot.longer) }) : M.placeTop} <span>{f(M.placeSaid, { n: num(spot.said), place: spot.name })}</span></>}</p>
      : <button type="button" disabled={busy} onClick={() => void ask()} className="deck-btn w-full bg-white text-slate-900 hover:bg-slate-50" data-testid="place-ask">{f(M.placeAsk, { place: spot.name })}</button>}
    {note && <p className="day-note" role="alert">{note}</p>}{children}
  </>;
};
export default Here;
