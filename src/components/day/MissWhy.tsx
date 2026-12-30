// "If Belluh were gone tomorrow, would you miss it?" (docs/numbers.md): three answers that look the same, and then why, in their own words, if they want to say. They're told who reads it
// before they write it.
import React, { useState } from 'react';
import Sheet from '../deck/Sheet';
import { useUi } from '../../i18n';
import datesUi from '../../i18n/ui/dates';
import ourUi from '../../i18n/ui/ourDays';
import { TONES } from '../../lib/deck';
import { urgent } from '../../lib/urgent';
import { placeHere } from '../../i18n/place';
import type { Miss } from '../../services/together';

const MissWhy: React.FC<{ onSay: (how: Miss, why?: string | null) => Promise<boolean>; /** `said`: it's been answered; `sent`: and they've written why */ onClose: (said: boolean, sent: boolean) => void }> = ({ onSay, onClose }) => {
  const O = useUi(ourUi), D = useUi(datesUi), [how, setHow] = useState<Miss | null>(null), [why, setWhy] = useState(''), [busy, setBusy] = useState(false), [note, setNote] = useState<string | null>(null), title = how === null ? O.miss : how ? O.whyVery : O.whyNo;
  const pick = async (x: Miss) => { if (busy) return; setBusy(true); setNote(null); const ok = await onSay(x); setBusy(false); if (ok) setHow(x); else setNote(D.failed); };
  const send = async () => { if (how === null || !why.trim() || busy) return; setBusy(true); const line = note ? null : await urgent(why, placeHere() ?? 'US'); if (line) { setNote(line); setBusy(false); return; } const ok = await onSay(how, why.trim().slice(0, 500)); setBusy(false); if (ok) onClose(true, true); else setNote(D.failed); };
  return <Sheet title={title} bg={TONES.butter.bg} onClose={() => onClose(how !== null, false)} testid="miss" foot={how === null ? undefined : <div className="grid grid-cols-2 gap-3"><button type="button" onClick={() => onClose(true, false)} className="deck-btn bg-white text-slate-900 hover:bg-slate-50" data-testid="miss-skip">{O.skip}</button><button type="button" disabled={busy || !why.trim()} onClick={() => void send()} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="miss-send">{O.send}</button></div>}>
    {how === null ? <div className="grid gap-2.5 pb-2">{([[2, O.very], [1, O.little], [0, O.no]] as const).map(([x, t]) => <button key={x} type="button" disabled={busy} onClick={() => void pick(x)} className="deck-btn w-full bg-white text-slate-900 hover:bg-slate-50" data-testid={`miss-${x}`}>{t}</button>)}</div>
      : <textarea value={why} onChange={e => setWhy(e.target.value.slice(0, 500))} aria-label={title} rows={4} className="w-full rounded-[1.4rem] bg-white px-5 py-4 text-[18px] leading-relaxed text-slate-900 resize-none focus:outline focus:outline-[3px] focus:outline-offset-2 focus:outline-slate-900" data-testid="miss-text" />}
    {note ? <p role="alert" className="mt-3 text-[16px] font-semibold leading-snug text-slate-900">{note}</p> : <p className="mt-3 text-[16px] leading-snug text-slate-800">{O.to}</p>}
  </Sheet>;
};
export default MissWhy;
