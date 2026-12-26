// They're right here: the other one's phone looks at this one, and the museum is on both (docs/kiss.md). Nobody types a code.
import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useUi } from '../../i18n';
import words from '../../i18n/ui/kiss';
import oneTap from '../../i18n/ui/onboarding';
import Phrased from '../Phrased';
import { Code } from '../word/Big';
import { BIG } from './said';
import { passOn } from '../../lib/passOn';
import { trackEvent } from '../../services/analytics';

const Scan: React.FC<{ invite: () => Promise<string | null>; bg: string; onClose: () => void }> = ({ invite, bg, onClose }) => {
  const T = useUi(words), O = useUi(oneTap), [url, setUrl] = useState<string | null>(null), [bad, setBad] = useState(false), [note, setNote] = useState<string | null>(null), make = () => { setBad(false); void invite().then(u => { if (u) { setUrl(u); trackEvent('kiss_scan'); } else setBad(true); }).catch(() => setBad(true)); };
  useEffect(make, []);
  const send = async () => { if (!url) { make(); return; } const r = await passOn(O.shareText.replace('{url}', '').trim(), url); if (r && r !== 'shared') setNote(r === 'copied' ? T.copied : r); };
  return (
    <div role="dialog" aria-modal="true" aria-label={T.scan} data-app data-over data-testid="scan" className="fixed inset-0 z-[130] font-sans text-slate-900 flex flex-col items-center justify-center text-center gap-6 px-6 overflow-y-auto" style={{ background: bg }}>
      <button type="button" onClick={onClose} aria-label={T.close} className="word-close"><X size={23} /></button>
      <h2 className={`${BIG} text-[clamp(2.1rem,9.4vw,4rem)] max-w-[12em]`}><Phrased text={T.scan} /></h2>
      <div className="w-[min(17rem,66vw,42dvh)] aspect-square rounded-[2rem] bg-white p-5 flex items-center justify-center">{url ? <Code url={url} className="w-full h-full" /> : <span className="text-[16px] font-semibold">{bad ? <button type="button" onClick={make} className="word-link">{T.again}</button> : T.posting}</span>}</div>
      <p className="text-[18px] font-medium leading-snug">{T.scanB}</p>
      <button type="button" onClick={() => void send()} className="deck-btn px-8 bg-slate-900 text-white hover:bg-black">{note ?? T.sendIt}</button>
    </div>
  );
};
export default Scan;
