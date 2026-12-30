import React, { useEffect, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import { ownWords } from '../i18n/own';
import strings from '../i18n/ui/privacyCenter';
import { splitPath } from '../i18n/locale';
import { hasChosen, inGdprRegion, setConsent, openPrivacyCenter, CONSENT_EVENT } from '../lib/consent';

/** Not over anything somebody was sent (an invitation, a gift, half a face, a quiz, a drawing) or a sign-up form: their one button is where this
 *  would lie. And not over the first screen of a page with something to start on it: it asks once someone starts reading. Nothing that needs a yes is
 *  kept before the answer, so asking later changes nothing about their privacy. */
const SENT = ['/invite', '/gift', '/half', '/vote', '/quiz', '/drawn', '/wall', '/dare', '/signup', '/login'], STARTS = ['/', '/day', '/wedding', '/kiss', '/try', '/word', '/crush', '/draw'];
const notYet = () => { const { page } = splitPath(window.location.pathname); return SENT.includes(page) || (STARTS.includes(page) && window.scrollY < 160); };

/**
 * First-visit choice for people in the EEA, the UK and Switzerland (GDPR asks first). Everywhere else there is no
 * banner: US privacy laws are opt out, so the footer's "Your privacy choices" opens the center instead.
 * Hides for good once a choice is saved here, in the center, or on the account. No and yes are the same size.
 */
const ConsentBanner: React.FC = () => {
  const { own } = useI18n(), T = { ...useUi(strings), ...(own ? ownWords(own)?.consent : null) };
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (hasChosen() || !inGdprRegion()) return;
    const look = () => { if (!notYet() && !hasChosen()) setShow(true); };
    const hide = () => setShow(false);
    look();
    window.addEventListener('scroll', look, { passive: true }); window.addEventListener('popstate', look);
    window.addEventListener(CONSENT_EVENT, hide);
    return () => { window.removeEventListener('scroll', look); window.removeEventListener('popstate', look); window.removeEventListener(CONSENT_EVENT, hide); };
  }, []);

  if (!show) return null;
  const button = 'h-11 px-4 rounded-full text-sm font-semibold whitespace-nowrap overflow-hidden text-ellipsis border';
  return (
    <div role="region" aria-label={T.title} className="fixed inset-x-0 bottom-0 z-[90] p-3 sm:p-5 pointer-events-none">
      <div data-consent className="pointer-events-auto mx-auto max-w-md sm:max-w-3xl bg-white rounded-[1.6rem] border border-slate-100 shadow-xl p-4 sm:pl-6 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
        <p className="flex-1 min-w-0 text-[13px] sm:text-sm text-slate-600 leading-snug [text-wrap:pretty]">
          {T.bannerText} <button type="button" onClick={openPrivacyCenter} className="font-semibold text-slate-900 underline underline-offset-2">{T.manageChoices}</button>
        </p>
        <div className="grid grid-cols-2 gap-2 shrink-0 sm:min-w-[19rem]">
          <button type="button" onClick={() => setConsent({ preferences: false, usage: false, saleOptOut: true }, 'banner')} className={`${button} border-slate-300 text-slate-900 hover:bg-slate-50`}>{T.rejectAll}</button>
          <button type="button" onClick={() => setConsent({ preferences: true, usage: true }, 'banner')} className={`${button} border-slate-900 bg-slate-900 text-white hover:bg-slate-800`}>{T.acceptAll}</button>
        </div>
      </div>
    </div>
  );
};

export default ConsentBanner;
