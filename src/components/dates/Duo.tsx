// Duo on your own page: what it costs, that one of you covers both, when it renews, and a cancel that takes two taps and
// no email. Nothing is here while payments are off, and in the iPhone and Android apps, where the stores don't allow it,
// only what someone already has.
import React, { useEffect, useState } from 'react';
import { Emoji } from '../../lib/emoji3d';
import { isNative } from '../../lib/native/platform';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/dates';
import { duo, type PayView } from '../../services/dates';
import { useReturned } from '../../lib/useReturned';
import { trackEvent } from '../../services/analytics';
import { MAIN, QUIET } from './DateCard';

const Duo: React.FC<{ partnerName: string | null }> = ({ partnerName }) => {
  const T = useUi(words);
  const { d, f, date, at } = useI18n();
  const [pay, setPay] = useState<PayView | null>(null);
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { let off = false; duo.status().then(p => { if (!off) setPay(p); }); return () => { off = true; }; }, []);
  useReturned(() => setBusy(false));
  if (!pay?.on || (!pay.duo && isNative())) return null;

  const day = (iso: string | null) => (iso ? date(new Date(iso), { month: 'long', day: 'numeric', year: 'numeric' }) : '');
  const go = async (what: () => Promise<{ url?: string | null } | null>) => {
    setBusy(true); setFailed(false);
    const r = await what();
    if (r?.url) { window.location.assign(r.url); return; }
    setBusy(false); setFailed(true);
  };
  const change = async (what: 'stop' | 'keep') => {
    setBusy(true); setFailed(false);
    trackEvent(what === 'stop' ? 'duo_cancelled' : 'duo_kept');
    const p = await duo[what]();
    setBusy(false); setSure(false);
    if (p) setPay(p); else setFailed(true);
  };
  // From someone who gave it to them: nothing to stop, nothing to renew, whichever of them opened it
  const given = pay.duo && pay.gift != null;
  const line = !pay.duo ? null
    : given ? `${pay.gift ? `${f(T.giftOn, { name: pay.gift })} ` : ''}${f(T.giftUntil, { date: day(pay.until) })}`
    : !pay.mine ? f(T.theyPay, { name: partnerName || d.common.partner })
    : `${f(pay.every === 'year' ? T.coversYear : T.covers, { price: pay.paid ?? '' })} ${f(pay.ending ? T.ends : T.renews, { date: day(pay.until) })}`;

  return (
    <section aria-label={T.duo} className="mb-12 rounded-[2rem] bg-[#e1f0f5] px-6 py-6 md:px-8 md:py-7 [word-break:auto-phrase]">
      <div className="flex items-center gap-3">
        <Emoji e="💞" size={32} />
        <h3 className="font-serif text-xl text-slate-900">{T.duo}</h3>
      </div>
      {pay.duo ? (
        <>
          <p className="mt-3 text-[15px] leading-relaxed text-slate-700 [text-wrap:pretty]">{line}</p>
          {pay.failed && <p className="mt-1 text-[15px] font-semibold text-[#9a3f7a]">{T.cardFailed}</p>}
          {pay.mine && !given && (sure ? (
            <div className="mt-4">
              <p className="text-[15px] font-semibold text-slate-900">{f(T.stopSure, { date: day(pay.until) })}</p>
              <div className="mt-3 flex items-center gap-2">
                <button type="button" disabled={busy} onClick={() => change('stop')} className={MAIN}>{T.stopYes}</button>
                <button type="button" disabled={busy} onClick={() => setSure(false)} className={QUIET}>{T.stopNo}</button>
              </div>
            </div>
          ) : (
            <div className="mt-2 -mx-3 flex flex-wrap items-center gap-x-1">
              {pay.ending ? <button type="button" disabled={busy} onClick={() => change('keep')} className={`${QUIET} !text-slate-900`}>{T.keep}</button> : <button type="button" disabled={busy} onClick={() => setSure(true)} className={QUIET}>{T.stop}</button>}
              <button type="button" disabled={busy} onClick={() => go(async () => ({ url: await duo.portal() }))} className={QUIET}>{T.receipts}</button>
            </div>
          ))}
          {!isNative() && <p className="-mx-3 mt-1"><a href={at('/give')} className={`${QUIET} inline-flex items-center`}>{T.giveOne}</a></p>}
        </>
      ) : (
        <>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-2.5"><span className="font-serif text-[1.9rem] leading-none text-slate-900">{pay.month}</span><span className="text-[15px] text-slate-600">{T.perMonth}</span></p>
          <div className="mt-5 flex flex-col md:flex-row md:items-center gap-1 md:gap-2">
            <button type="button" disabled={busy} onClick={() => { trackEvent('duo_checkout', { every: 'month', from: 'me' }); void go(() => duo.checkout('month')); }} className={`${MAIN} w-full md:w-auto`}>{busy ? T.opening : T.start}</button>
            <button type="button" disabled={busy} onClick={() => { trackEvent('duo_checkout', { every: 'year', from: 'me' }); void go(() => duo.checkout('year')); }} className={QUIET}>{f(T.orYear, { price: pay.year })}</button>
          </div>
          <p className="mt-3 text-[14px] leading-snug text-slate-600">{T.keepNote}</p>
        </>
      )}
      {failed && <p role="alert" className="mt-3 text-[14px] text-[#9a3f7a]">{T.failed}</p>}
    </section>
  );
};

export default Duo;
