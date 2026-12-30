// The people who make Belluh wrote back (docs/numbers.md, "Would you miss it?"): what somebody said, what was answered, by hand, and room to say one thing more
import React, { useState } from 'react';
import Sheet from '../deck/Sheet';
import { useUi } from '../../i18n';
import datesUi from '../../i18n/ui/dates';
import ourUi from '../../i18n/ui/ourDays';
import { TONES } from '../../lib/deck';
import { urgent } from '../../lib/urgent';
import { placeHere } from '../../i18n/place';
import type { Said } from '../../services/together';

const Talk: React.FC<{ said: Said; name: string; onSay: (text: string) => Promise<boolean>; onClose: (sent: boolean) => void }> = ({ said, name, onSay, onClose }) => {
  const O = useUi(ourUi), D = useUi(datesUi), [text, setText] = useState(''), [busy, setBusy] = useState(false), [note, setNote] = useState<string | null>(null);
  const send = async () => { if (!text.trim() || busy) return; setBusy(true); const line = note ? null : await urgent(text, placeHere() ?? 'US'); if (line) { setNote(line); setBusy(false); return; } const ok = await onSay(text.trim().slice(0, 1000)); setBusy(false); if (ok) onClose(true); else setNote(D.failed); };
  return <Sheet title={O.back} bg={TONES.mint.bg} onClose={() => onClose(false)} testid="talk" foot={<button type="button" disabled={busy || !text.trim()} onClick={() => void send()} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="talk-send">{O.send}</button>}>
    <ol className="talk">{[{ id: 0, ours: false, text: said.why }, ...said.talk].map(x => <li key={x.id} data-ours={x.ours ? '' : undefined}><small>{x.ours ? 'Belluh' : name}</small><p>{x.text}</p></li>)}</ol>
    <textarea value={text} onChange={e => setText(e.target.value.slice(0, 1000))} aria-label={O.reply} placeholder={O.reply} rows={3} className="mt-5 w-full rounded-[1.4rem] bg-white px-5 py-4 text-[18px] leading-relaxed text-slate-900 placeholder:text-slate-500 resize-none focus:outline focus:outline-[3px] focus:outline-offset-2 focus:outline-slate-900" data-testid="talk-text" />
    <p role={note ? 'alert' : undefined} className="mt-3 text-[16px] leading-snug text-slate-800">{note ?? O.to}</p>
  </Sheet>;
};
export default Talk;
