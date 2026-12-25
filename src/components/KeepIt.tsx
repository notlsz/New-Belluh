// Someone who came in with one tap has a Belluh that one browser can open (docs/one-tap.md). This makes it theirs on any phone:
// Google, or a link to their email. It also comes up before they log out, which for them would be the end of it.
import React, { useState } from 'react';
import Sheet from './deck/Sheet';
import GoogleIcon from './GoogleIcon';
import { Big } from '../lib/emoji3d';
import { TONES } from '../lib/deck';
import { homeAddress } from '../lib/homeAddress';
import { keepWithEmail, keepWithGoogle } from '../lib/oneTap';
import { trackEvent } from '../services/analytics';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/oneTap';
import auth from '../i18n/ui/auth';

interface Props {
  onClose: () => void;
  /** It's kept already, without a link */
  onKept: () => void;
  /** They were on their way out: this lets them go after all */
  onLeave?: () => void;
}
const KeepIt: React.FC<Props> = ({ onClose, onKept, onLeave }) => {
  const T = useUi(words), A = useUi(auth), { f } = useI18n();
  const [google] = useState(homeAddress), [email, setEmail] = useState(''), [busy, setBusy] = useState(false), [sentTo, setSentTo] = useState<string | null>(null), [no, setNo] = useState<string | null>(null);

  const withGoogle = async () => {
    setBusy(true); setNo(null); trackEvent('keep_google');
    if (await keepWithGoogle() === 'failed') { setNo(T.failed); setBusy(false); }
  };
  const withEmail = async (e?: React.FormEvent) => {
    e?.preventDefault(); const to = (sentTo ?? email).trim().toLowerCase(); if (!to || busy) return;
    setBusy(true); setNo(null); trackEvent('keep_email');
    const r = await keepWithEmail(to); setBusy(false);
    if (r === 'kept') { onKept(); return; }
    if (r === 'sent') { setSentTo(to); return; }
    setNo(r === 'taken' ? T.taken : r === 'busy' ? T.busy : T.failed); setSentTo(null);
  };
  const quiet = 'h-12 px-5 text-[16px] font-semibold text-slate-900 hover:opacity-65';
  return (
    <Sheet title={T.title} heading={false} bg={TONES.butter.bg} onClose={onClose} testid="keep-it">
      <div className="pt-9 pb-1 text-center [word-break:auto-phrase]">
        <Big e={sentTo ? '💌' : '🗝️'} size={104} className="mx-auto" style={{ transform: 'rotate(-8deg)' }} />
        <h2 className="mt-4 font-display text-[2.3rem] md:text-[2.7rem] leading-[1.03] text-slate-900 [text-wrap:balance]">{T.title}</h2>
        <p role="status" className="mt-3 mx-auto max-w-[27rem] text-[16.5px] leading-[1.45] text-slate-800 [text-wrap:pretty]">{sentTo ? f(T.sent, { email: sentTo }) : onLeave ? T.leaving : T.body}</p>
        {!sentTo && (
          <div className="mt-6 mx-auto max-w-[25rem]">
            {google && <>
              <button type="button" onClick={withGoogle} disabled={busy} className="deck-btn w-full bg-white text-slate-900 hover:bg-slate-50 !flex gap-3"><GoogleIcon /><span>{A.google}</span></button>
              <p className="my-3 text-[15px] text-slate-700">{A.or}</p>
            </>}
            <form onSubmit={withEmail} className="space-y-2.5">
              <label htmlFor="keep-email" className="sr-only">{A.email}</label>
              <input id="keep-email" type="email" required autoComplete="email" value={email} onChange={e => { setEmail(e.target.value); setNo(null); }} placeholder={A.email} className="w-full h-[3.6rem] bg-white rounded-2xl px-5 text-[17px] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900" />
              <button type="submit" disabled={busy} className="deck-btn w-full bg-slate-900 text-white hover:bg-black">{T.send}</button>
            </form>
          </div>
        )}
        {no && <p role="alert" className="mt-4 text-[15px] font-semibold leading-snug text-slate-900 [text-wrap:balance]">{no}</p>}
        <div className="mt-2 flex flex-wrap items-center justify-center">
          {sentTo && <button type="button" onClick={() => void withEmail()} disabled={busy} className={quiet}>{A.check.sendAgain}</button>}
          {onLeave && !sentTo && <button type="button" onClick={onLeave} className={quiet}>{T.leave}</button>}
        </div>
      </div>
    </Sheet>
  );
};
export default KeepIt;
