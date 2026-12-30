// Duo on your own page: what it costs, that one of you covers both, when it renews, and a cancel that takes two taps and
// no email. Nothing is here while payments are off, and in the iPhone and Android apps, where the stores don't allow it,
// only what someone already has.
import React, { useEffect, useState } from 'react';
import { Big } from '../../lib/emoji3d';
import { TONES } from '../../lib/deck';
import Ticket from '../deck/Ticket';
import { PRESS, PRESS_QUIET } from '../SettingCard';
import { isNative } from '../../lib/native/platform';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/dates';
import everUi from '../../i18n/ui/ever';
import { PROMISE } from '../../../supabase/functions/_shared/prices';
import ourUi from '../../i18n/ui/ourDays';
import { LAST } from '../../lib/day/count';
import { duo, type PayView } from '../../services/dates';
import { useReturned } from '../../lib/useReturned';
import { trackEvent } from '../../services/analytics';

/** The stock season tickets are printed on, here and in the wallet (deck/Tickets.tsx) */
const PINK = '#f7a8d3';

const Duo: React.FC<{ partnerName: string | null }> = ({ partnerName }) => {
  const T = useUi(words), E = useUi(everUi), O = useUi(ourUi);
  const { d, f, num, date, at } = useI18n(), last = num(LAST);
  const [pay, setPay] = useState<PayView | null>(null);
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { let off = false; duo.status().then(p => { if (!off) setPay(p); }); return () => { off = true; }; }, []);
  useReturned(() => setBusy(false));
  // One of a place's first hundred: theirs, and said so also while nobody pays for anything yet
  const seat = pay?.seat ? <section aria-label={T.duo} className="mb-12" data-testid="duo-seat"><Ticket big paper={PINK} line="#ffffff" ink="#0f172a" icon="🎟️" when={f(O.seat, { place: pay.seat.name, n: num(pay.seat.n) })} title={f(O.seatB, { last })} /></section> : null;
  if (seat) return seat;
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
  const given = pay.duo && pay.gift != null, ever = pay.duo && pay.every === 'ever';
  const line = !pay.duo ? null
    : ever ? (pay.mine ? f(E.have, { last, price: pay.paid ?? '' }) : f(E.theirs, { last, name: partnerName || d.common.partner }))
    : given ? `${pay.gift ? `${f(T.giftOn, { name: pay.gift })} ` : ''}${f(T.giftUntil, { date: day(pay.until) })}`
    : !pay.mine ? f(T.theyPay, { name: partnerName || d.common.partner })
    : `${f(pay.every === 'year' ? T.coversYear : T.covers, { price: pay.paid ?? '' })} ${f(pay.ending ? T.ends : T.renews, { date: day(pay.until) })}`;

  const sorry = failed && <p role="alert" className="mt-3 text-[15px] font-semibold text-slate-900">{T.failed}</p>;

  // What they have: the ticket itself, and under it what can be done with it
  if (pay.duo) return (
    <section aria-label={T.duo} className="mb-12">
      <Ticket big paper={PINK} line="#ffffff" ink="#0f172a" icon="💞" when={T.duo} title={line ?? ''} />
      {pay.failed && <p className="mt-3 px-1 text-[16px] leading-snug font-semibold text-slate-900">{T.cardFailed}</p>}
      {pay.mine && !given && sure ? (
        <div className="mt-3 rounded-[1.7rem] p-5" style={{ background: TONES.paper.bg }}>
          <p className="text-[17px] leading-snug font-semibold text-slate-900 [text-wrap:pretty]">{f(T.stopSure, { date: day(pay.until) })}</p>
          <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
            <button type="button" disabled={busy} onClick={() => change('stop')} className={PRESS}>{T.stopYes}</button>
            <button type="button" disabled={busy} onClick={() => setSure(false)} className={PRESS_QUIET}>{T.stopNo}</button>
          </div>
        </div>
      ) : (
        <div className="mt-1.5 -mx-2 flex flex-wrap items-center gap-x-1">
          {!isNative() && <a href={at('/give')} className={`${PRESS_QUIET} !text-slate-900 inline-flex items-center`}>{T.giveOne}</a>}
          {/* whoever's covered isn't asked for a card */ !ever && pay.ever && (pay.mine || given) && !isNative() && <button type="button" disabled={busy} onClick={() => { trackEvent('duo_checkout', { every: 'ever', from: 'me' }); void go(() => duo.checkout('ever')); }} className={`${PRESS_QUIET} !text-slate-900`} data-testid="ever-up">{f(E.up, { last })}: {pay.ever}</button>}
          {pay.mine && !given && <>
            {ever ? null : pay.ending ? <button type="button" disabled={busy} onClick={() => change('keep')} className={`${PRESS_QUIET} !text-slate-900`}>{T.keep}</button> : <button type="button" disabled={busy} onClick={() => setSure(true)} className={PRESS_QUIET}>{T.stop}</button>}
            <button type="button" disabled={busy} onClick={() => go(async () => ({ url: await duo.portal() }))} className={PRESS_QUIET}>{T.receipts}</button>
          </>}
        </div>
      )}
      {sorry}
    </section>
  );

  // What they could have: the season ticket, with its stub to press
  return (
    <section aria-label={T.duo} className="season mb-12 [--cut:15.5rem] md:[--cut:19rem] [word-break:auto-phrase]" style={{ background: PINK, ['--line' as any]: '#fff' }}>
      <div className="px-6 md:px-8 pt-5 md:py-8 pb-5 flex flex-col justify-between">
        <div>
          <p className="flex items-center gap-2 text-[16px] font-semibold text-slate-900"><Big e="🎟️" size={26} className="shrink-0" now={false} />{T.duo}</p>
          <h3 className="mt-1.5 font-display text-[1.8rem] md:text-[2.5rem] leading-[1.04] text-slate-900 [text-wrap:balance]">{T.offerTitle}</h3>
        </div>
        <p className="mt-3 md:mt-5 flex flex-wrap items-baseline gap-x-2.5"><span className="font-display text-[2.1rem] md:text-[3.2rem] leading-none text-slate-900">{pay.month}</span><span className="text-[16.5px] text-slate-900">{T.perMonth}</span></p>
      </div>
      <div className="season-stub px-6 md:py-8 flex flex-col items-center justify-center text-center">
        <button type="button" disabled={busy} onClick={() => { trackEvent('duo_checkout', { every: 'month', from: 'me' }); void go(() => duo.checkout('month')); }} className="deck-btn w-full bg-slate-900 text-white hover:bg-black">{busy ? T.opening : T.start}</button>
        <button type="button" disabled={busy} onClick={() => { trackEvent('duo_checkout', { every: 'year', from: 'me' }); void go(() => duo.checkout('year')); }} className="min-h-[3rem] mt-1 text-[16.5px] font-semibold text-slate-900 hover:opacity-65">{f(T.orYear, { price: pay.year })}</button>
        {pay.ever && <button type="button" disabled={busy} onClick={() => { trackEvent('duo_checkout', { every: 'ever', from: 'me' }); void go(() => duo.checkout('ever')); }} className="min-h-[2.75rem] text-[16.5px] font-semibold leading-tight text-slate-900 hover:opacity-65 [text-wrap:balance]" data-testid="ever-buy">{f(E.or, { price: pay.ever, last })}</button>}
        {PROMISE && <p className="text-[16px] leading-snug font-semibold text-slate-900 [text-wrap:balance]" data-testid="promise">{E.promise}</p>}
        <p role={failed ? 'alert' : undefined} className={`mt-1 text-[14px] leading-snug text-slate-900 [text-wrap:balance] ${failed ? 'font-semibold' : ''}`}>{failed ? T.failed : T.keepNote}</p>
      </div>
    </section>
  );
};

export default Duo;
