import React, { useState } from 'react';
import { ShoppingBag, PenLine, ArrowUpRight, Check, CheckCircle2, Lock, Phone, MapPin, Clock } from 'lucide-react';
import { belluhAgent, AgentMessage } from '../services/belluhAgent';
import PlanCard from './PlanCard';
import { prettyPhone } from '../lib/phone';
import { trackEvent } from '../services/analytics';
import { useI18n, useUi } from '../i18n';
import planActions from '../i18n/ui/planActions';
import datesUi from '../i18n/ui/dates';
import { TONES } from '../lib/deck';
import { openLine, type OpenOn } from '../lib/openHours';
import { tails } from '../lib/tails';
import { Emoji } from '../lib/emoji3d';

/** What Bella brings lies on white cards on the room's color: one main button in ink, the others quiet */
const CARD = 'rounded-[1.7rem] bg-white', MAIN = 'min-h-[3rem] px-5 rounded-full bg-slate-900 text-white text-[16px] font-semibold hover:bg-black disabled:opacity-60 inline-flex items-center justify-center gap-2',
  SOFT = 'min-h-[3rem] px-4 rounded-full bg-slate-100 text-slate-900 text-[16px] font-semibold hover:bg-slate-200 disabled:opacity-60 inline-flex items-center justify-center gap-2', QUIET = 'min-h-[3rem] px-2 text-[16px] font-semibold text-slate-600 hover:text-slate-900';
const THING: Record<string, string> = { table: '🍽️', trip: '✈️', flowers: '💐', gift: '🎁', dinner: '🍜', experience: '🎟️' };


/**
 * What Belluh did or offers, under its message: links it prepared (a table to book, gifts to buy), a yes or not now
 * on something it noticed, a plan still waiting on you, or "write about it" after a plan happened.
 */
const BelluhActions: React.FC<{
  msg: AgentMessage;
  partnerName?: string | null;
  onAdded?: (added: AgentMessage[], updated: AgentMessage) => void;
  onCompose?: (prompt: string) => void;
  /** Puts a request to Bella in the chat box, for them to finish (a day and time) and send. */
  onAsk?: (prompt: string) => void;
  onBusy?: (busy: boolean) => void;
}> = ({ msg, partnerName, onAdded, onCompose, onAsk, onBusy }) => {
  const { d, f, tag } = useI18n(); const A = d.app.acts;
  const T = useUi(planActions).acts, { yours: yourDates, duo } = useUi(datesUi);
  const [status, setStatus] = useState<string | undefined>(msg.meta?.status);
  const [busy, setBusy] = useState(false);
  // Orders they said no to, remembered on this device so they stay closed
  const [denied, setDenied] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('belluh_denied') || '[]'); } catch { return []; } });
  const deny = (url: string) => { const next = [...denied, url].slice(-50); setDenied(next); trackEvent('belluh_order_denied'); try { localStorage.setItem('belluh_denied', JSON.stringify(next)); } catch { /* storage off */ } };
  // Real products Belluh found (Shopify brands), each opening the shop's checkout with it in the cart
  const products: { title: string; price: string; seller: string; image: string | null; url: string; total?: string; deliversTo?: string; ready?: boolean }[] = Array.isArray(msg.meta?.products) ? msg.meta.products.filter((p: any) => typeof p?.url === 'string' && p.url.startsWith('https://')) : [];
  const links: { label: string; url: string }[] = (Array.isArray(msg.meta?.links) ? msg.meta.links : []).filter((l: any) => !products.some(p => p.url === l.url));
  const kind = msg.meta?.kind;
  // Real places Bella found for a plan, each one tap from booking or directions
  type SpotCard = { name: string; kind: string; address: string | null; phone: string | null; website: string | null; map: string; bookable: boolean; on?: OpenOn | null };
  const open = (x: SpotCard) => openLine(x.on, tag);
  const spots: SpotCard[] = Array.isArray(msg.meta?.spots) ? msg.meta.spots.filter((x: any) => typeof x?.name === 'string' && typeof x?.map === 'string' && x.map.startsWith('https://')) : [];
  // What Belluh got ready, waiting for "I booked it" so it can go in the calendar, the reminders and the journal
  type Card = {
    id: string; kind: string; title: string; when: string | null; surprise: boolean; label: string; status: string;
    call?: { place: string; phone: string; status: string; note?: string };
    confirm?: 'call' | 'checkout' | 'ask'; seller?: string;           // how it gets confirmed: Bella's call, the shop, or their tap
    by?: 'bella' | 'person'; ref?: string | null; people?: number | null;   // once done: who confirmed it and what
  };
  const isOrder = (k: string) => k === 'flowers' || k === 'gift' || k === 'dinner';
  // "Booked by Bella, Sat, Oct 24 at 8:00 PM, table for 2, ref 4KD9": exactly what she confirmed
  const confirmedLine = (c: Card) => [isOrder(c.kind) ? T.orderedByBella : T.bookedByBella, c.when, c.kind === 'table' && c.people ? f(T.tableFor, { n: String(c.people) }) : null, c.ref ? f(isOrder(c.kind) ? T.orderRef : T.ref, { ref: c.ref }) : null].filter(Boolean).join(', ');
  // Bella's one "Did it go through?" for something she can't confirm herself
  const [checkStatus, setCheckStatus] = useState<string | undefined>(msg.meta?.status);
  const answerCheck = async (answer: 'yes' | 'not_yet' | 'no') => {
    const id = msg.meta?.booking_id;
    if (!id) return;
    setBusy(true);
    trackEvent('booking_check', { answer });
    const r = await belluhAgent.bookingAnswer(id, answer, msg.id);
    setBusy(false);
    if (!r) return;
    setCheckStatus(answer);
    onAdded?.(r.message ? [r.message] : [], { ...msg, meta: { ...msg.meta, status: answer } });
  };
  const [cards, setCards] = useState<Card[]>(Array.isArray(msg.meta?.bookings) ? msg.meta.bookings : []);
  const [cardBusy, setCardBusy] = useState<string | null>(null);
  const markBooking = async (id: string, done: boolean) => {
    setCardBusy(id);
    trackEvent(done ? 'booking_done' : 'booking_dismissed', { kind: cards.find(c => c.id === id)?.kind });
    const r = await belluhAgent.bookingDone(id, done);
    setCardBusy(null);
    if (!r) return;
    const next = cards.map(c => c.id === id ? { ...c, status: done ? 'booked' : 'dismissed' } : c);
    setCards(next);
    onAdded?.(r.message ? [r.message] : [], { ...msg, meta: { ...msg.meta, bookings: next } });
  };

  // "Call for me": Belluh phones the restaurant; what they said comes back as a message (and to their phone)
  const callFor = async (id: string) => {
    setCardBusy(id);
    trackEvent('booking_call', {});
    const r = await belluhAgent.bookingCall(id);
    setCardBusy(null);
    if (!r) return;
    const next = r.called ? cards.map(c => c.id === id && c.call ? { ...c, call: { ...c.call, status: 'calling' } } : c) : cards;
    setCards(next);
    onAdded?.(r.message ? [r.message] : [], { ...msg, meta: { ...msg.meta, bookings: next } });
  };

  const answer = async (accept: boolean) => {
    setBusy(true); onBusy?.(true);
    trackEvent(accept ? 'offer_accepted' : 'offer_dismissed', { kind });
    const r = await belluhAgent.offerRespond(msg.id, accept);
    const next = r ? (accept ? 'accepted' : 'dismissed') : status;
    setStatus(next);
    setBusy(false); onBusy?.(false);
    onAdded?.(r?.messages ?? [], { ...msg, meta: { ...msg.meta, status: next } });
  };

  return (
    <>
      {/* An order Bella got ready: nothing is spent until they allow it, and they pay on the shop's own page */}
      {products.filter(p => p.ready).slice(0, 1).map(p => denied.includes(p.url)
        ? <p key={p.url} className="mt-2.5 px-1 text-[15px] text-slate-700">{A.denied}</p>
        : (
        <div key={p.url} className={`mt-3 max-w-md p-5 ${CARD}`}>
          <div className="flex items-start gap-3">
            <ShoppingBag size={34} className="shrink-0" />
            <div className="min-w-0">
              <p className="text-[18px] font-semibold text-slate-900 leading-[1.25]">{f(A.orderAt, { seller: p.seller })}</p>
              <p className="mt-1 text-[15px] text-slate-600 leading-[1.4] [text-wrap:pretty]">{f(A.checkTerms, { seller: p.seller })}</p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3.5 rounded-[1.3rem] p-3" style={{ background: TONES.sky.soft }}>
            {p.image && <div className="w-20 h-20 shrink-0 rounded-[1rem] bg-white overflow-hidden"><img src={p.image} alt="" loading="lazy" className="w-full h-full object-cover" /></div>}
            <div className="min-w-0">
              <p className="text-[16px] font-semibold text-slate-900 leading-snug line-clamp-2">{p.title}</p>
              {p.deliversTo && <p className="mt-0.5 text-[14.5px] text-slate-600 line-clamp-1">{f(A.deliversTo, { place: p.deliversTo })}</p>}
            </div>
          </div>
          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-[16px] text-slate-600">{A.estTotal}</span>
            <span className="font-display text-[1.7rem] leading-none text-slate-900">{p.total ?? p.price}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button onClick={() => deny(p.url)} className={SOFT}>{A.deny}</button>
            <a href={p.url} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('belluh_order_allowed', { seller: p.seller.slice(0, 40) })}
              className={MAIN}>{A.allow} <ArrowUpRight size={18} /></a>
          </div>
        </div>
      ))}
      {products.filter(p => !p.ready).length > 0 && (
        <div className="mt-3 w-[calc(100vw-3.9rem)] pr-4 md:w-full md:pr-0 flex gap-2.5 overflow-x-auto no-scrollbar">
          {products.filter(p => !p.ready).map(p => (
            <a key={p.url} href={p.url} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('belluh_product_opened', { seller: p.seller.slice(0, 40) })}
              className={`group shrink-0 w-[232px] overflow-hidden flex flex-col ${CARD}`}>
              <div className="aspect-[4/3] overflow-hidden" style={{ background: TONES.sky.soft }}>
                {p.image ? <img src={p.image} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" /> : null}
              </div>
              <div className="flex-1 flex flex-col p-4">
                <p className="text-[16px] font-semibold text-slate-900 leading-snug line-clamp-2">{p.title}</p>
                <p className="mt-0.5 text-[14.5px] text-slate-600 truncate">{p.seller}</p>
                {p.ready && p.deliversTo && <p className="mt-1.5 text-[14.5px] text-slate-600 line-clamp-2">{f(A.deliversTo, { place: p.deliversTo })}</p>}
                <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                  <span className="font-display text-[1.35rem] leading-none text-slate-900">{p.ready && p.total ? p.total : p.price}{p.ready && <span className="ml-1 font-sans text-[14px] text-slate-600">{A.withTax}</span>}</span>
                  {p.ready
                    ? <span className="inline-flex items-center gap-1 h-10 px-4 rounded-full bg-slate-900 text-white text-[15px] font-semibold">{A.reviewPay}</span>
                    : <span className="inline-flex items-center gap-1 text-[15px] font-semibold text-slate-900">{A.checkout} <ArrowUpRight size={17} /></span>}
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
      {spots.length > 0 && (
        <div className="mt-3 w-[calc(100vw-3.9rem)] pr-4 md:w-full md:pr-0 flex gap-2.5 overflow-x-auto no-scrollbar">
          {spots.map(x => (
            <div key={`${x.name}|${x.address}`} className={`shrink-0 w-[286px] p-5 flex flex-col ${CARD}`}>
              <p className={`font-display text-[1.5rem] leading-[1.08] text-slate-900 ${tails(x.name)}`}>{x.name}</p>
              <p className="mt-1 text-[15px] font-semibold text-slate-600">{x.kind}</p>
              {x.address && <p className="mt-3 flex items-start gap-2 text-[15px] text-slate-700 leading-snug"><MapPin size={18} className="shrink-0" /><span className="line-clamp-2">{x.address}</span></p>}
              {open(x) && <p className="mt-1.5 flex items-start gap-2 text-[15px] leading-snug text-slate-700"><Clock size={18} className="shrink-0" /><span className="tabular-nums">{open(x)}</span></p>}
              <div className="mt-auto pt-4 flex flex-wrap items-center gap-1.5">
                {x.bookable && onAsk && (
                  <button onClick={() => { trackEvent('belluh_spot_reserve', {}); onAsk(x.address ? f(T.bookAtAddress, { name: x.name, address: x.address }) : f(T.bookAt, { name: x.name })); }}
                    className={MAIN}>{A.reserve}</button>
                )}
                <a href={x.map} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('belluh_spot_map', {})}
                  className={SOFT}>{A.map} <ArrowUpRight size={17} /></a>
                {x.phone && <a href={`tel:${x.phone}`} aria-label={f(A.callPlace, { name: x.name })} className={SOFT}><Phone size={18} />{T.call}</a>}
              </div>
            </div>
          ))}
        </div>
      )}
      {links.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {links.map(l => (
            <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('belluh_link_opened', { label: l.label.slice(0, 40) })}
              className="inline-flex items-center gap-2 min-h-[3rem] px-5 rounded-full bg-white text-[16px] font-semibold text-slate-900">
              {l.label} <ArrowUpRight size={18} className="shrink-0" />
            </a>
          ))}
        </div>
      )}
      {cards.filter(c => c.status !== 'dismissed').map(c => {
        return (
          <div key={c.id} className={`mt-3 max-w-md p-5 ${CARD}`}>
            <div className="flex items-start gap-3">
              <Emoji e={THING[c.kind] ?? '📅'} size={34} className="shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-[18px] font-semibold text-slate-900 leading-[1.25]">{c.title}</p>
                {c.when && !(c.status === 'booked' && c.by === 'bella') && <p className="mt-0.5 text-[15.5px] text-slate-600">{c.when}</p>}
                {c.call && c.status !== 'booked' && (
                  <p className="mt-1 text-[15px] leading-snug text-slate-600">
                    {c.call.status === 'calling' ? f(A.onPhone, { place: c.call.place })
                      : c.call.status === 'failed' ? f(A.called, { place: c.call.place, note: c.call.note ?? A.noFit })
                      : <>{c.call.place} <a href={`tel:${c.call.phone}`} className="font-semibold text-slate-900 underline underline-offset-4 decoration-slate-300">{prettyPhone(c.call.phone)}</a></>}
                  </p>
                )}
                {c.surprise && c.status !== 'booked' && <p className="mt-1.5 inline-flex items-center gap-1.5 text-[14.5px] text-slate-600"><Lock size={16} /> {f(A.surprise, { partner: partnerName ?? A.yourPartner })}</p>}
              </div>
            </div>
            {c.status === 'booked' && c.by === 'bella' ? (
              <p className="mt-3.5 flex items-start gap-2 text-[15.5px] leading-snug font-semibold text-slate-900"><CheckCircle2 size={20} className="shrink-0" /> <span>{confirmedLine(c)}</span></p>
            ) : c.status === 'booked' ? (
              <p className="mt-3.5 flex items-start gap-2 text-[15.5px] leading-snug font-semibold text-slate-900"><Check size={20} className="shrink-0" /> {c.when ? A.doneCal : A.doneMem}</p>
            ) : c.call?.status === 'calling' ? null : c.confirm === 'checkout' && c.seller ? (
              <div className="mt-3 flex items-center gap-3">
                <p className="text-[15px] text-slate-600 leading-snug">{f(T.confirmsOnPay, { seller: c.seller })}</p>
                <button disabled={cardBusy === c.id} onClick={() => markBooking(c.id, false)} className={`ml-auto shrink-0 ${QUIET}`}>{A.notNow}</button>
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                {c.call?.status === 'ready' && (
                  <button disabled={cardBusy === c.id} onClick={() => callFor(c.id)} className={MAIN}>
                    <Phone size={18} /> {cardBusy === c.id ? A.calling : A.callForMe}
                  </button>
                )}
                {c.call?.status !== 'calling' && c.call?.status !== 'ready' && (
                  <button disabled={cardBusy === c.id} onClick={() => markBooking(c.id, true)} className={c.call?.status === 'ready' ? SOFT : MAIN}>
                    {cardBusy === c.id && c.call?.status !== 'ready' ? A.saving : c.label}
                  </button>
                )}
                {c.call?.status !== 'calling' && (
                  <button disabled={cardBusy === c.id} onClick={() => markBooking(c.id, false)} className={QUIET}>{A.notNow}</button>
                )}
                {c.call?.status !== 'ready' && <span className="ml-auto text-[14px] text-slate-600 hidden sm:block">{A.tapDone}</span>}
              </div>
            )}
          </div>
        );
      })}
      {kind === 'offer' && status === 'open' && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button disabled={busy} onClick={() => answer(true)} className={MAIN}>
            {busy ? A.onIt : A.helpPlan}
          </button>
          <button disabled={busy} onClick={() => answer(false)} className={`px-3 ${QUIET}`}>{A.notNow}</button>
        </div>
      )}
      {kind === 'booking_check' && msg.meta?.booking_id && (!checkStatus || checkStatus === 'open') && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button disabled={busy} onClick={() => answerCheck('yes')} className={MAIN}>{busy ? A.saving : T.wentThrough}</button>
          <button disabled={busy} onClick={() => answerCheck('not_yet')} className="min-h-[3rem] px-5 rounded-full bg-white text-slate-900 text-[16px] font-semibold disabled:opacity-60">{T.notYet}</button>
          <button disabled={busy} onClick={() => answerCheck('no')} className={QUIET}>{T.skipIt}</button>
        </div>
      )}
      {kind === 'booking_check' && checkStatus && checkStatus !== 'open' && (
        <p className="mt-2.5 px-1 flex items-center gap-1.5 text-[15px] font-semibold text-slate-900">{checkStatus === 'yes' ? <><Check size={18} className="shrink-0" /> {A.doneCal}</> : checkStatus === 'not_yet' ? T.keptReady : T.setAside}</p>
      )}
      {kind === 'offer' && status === 'dismissed' && <p className="mt-2 px-1 text-[15px] text-slate-700">{A.okayNot}</p>}
      {kind === 'plan_nudge' && msg.meta?.plan_id && <div className="mt-3"><PlanCard planId={msg.meta.plan_id} partnerName={partnerName ?? null} /></div>}
      {(kind === 'date' || kind === 'duo') && <button type="button" onClick={() => window.dispatchEvent(new Event(kind === 'duo' ? 'belluh:duo' : 'belluh:dates'))} className={`mt-3 ${MAIN}`}>{kind === 'duo' ? duo : yourDates}</button>}
      {kind === 'after_plan' && onCompose && (
        <button onClick={() => onCompose(msg.meta?.prompt || A.howWasIt)} className="mt-3 inline-flex items-center gap-2 min-h-[3rem] px-5 rounded-full bg-white text-[16px] font-semibold text-slate-900">
          <PenLine size={20} /> {d.app.writeAboutIt}
        </button>
      )}
    </>
  );
};

export default BelluhActions;
