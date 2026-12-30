// After "would you miss it?" (docs/numbers.md): why, in their own words, if they want to say. They're told who reads it before they write it.
import React, { useState } from 'react';
import Sheet from '../deck/Sheet';
import { useUi } from '../../i18n';
import datesUi from '../../i18n/ui/dates';
import ourUi from '../../i18n/ui/ourDays';
import { TONES } from '../../lib/deck';
import { urgent } from '../../lib/urgent';
import { placeHere } from '../../i18n/place';
import type { Miss } from '../../services/together';

const MissWhy: React.FC<{ how: Miss; onSay: (why: string) => Promise<boolean>; onClose: (sent: boolean) => void }> = ({ how, onSay, onClose }) => {
  const O = useUi(ourUi), D = useUi(datesUi), [why, setWhy] = useState(''), [busy, setBusy] = useState(false), [note, setNote] = useState<string | null>(null), title = how ? O.whyVery : O.whyNo;
  const send = async () => { if (!why.trim() || busy) return; setBusy(true); const line = note ? null : await urgent(why, placeHere() ?? 'US'); if (line) { setNote(line); setBusy(false); return; } const ok = await onSay(why.trim().slice(0, 500)); setBusy(false); if (ok) onClose(true); else setNote(D.failed); };
  return <Sheet title={title} bg={TONES.butter.bg} onClose={() => onClose(false)} testid="miss-why" foot={<div className="grid grid-cols-2 gap-3"><button type="button" onClick={() => onClose(false)} className="deck-btn bg-white text-slate-900 hover:bg-slate-50" data-testid="miss-skip">{O.skip}</button><button type="button" disabled={busy || !why.trim()} onClick={() => void send()} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="miss-send">{O.send}</button></div>}>
    <textarea value={why} onChange={e => setWhy(e.target.value.slice(0, 500))} aria-label={title} rows={4} className="w-full rounded-[1.4rem] bg-white px-5 py-4 text-[18px] leading-relaxed text-slate-900 resize-none focus:outline focus:outline-[3px] focus:outline-offset-2 focus:outline-slate-900" data-testid="miss-text" />
    {note ? <p role="alert" className="mt-3 text-[16px] font-semibold leading-snug text-slate-900">{note}</p> : <p className="mt-3 text-[16px] leading-snug text-slate-800">{O.to}</p>}
  </Sheet>;
};
export default MissWhy;
