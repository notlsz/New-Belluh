import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { rememberCta } from '../services/analytics';
import { usePrices } from '../lib/prices';
import { TONES } from '../lib/deck';
import { Big } from '../lib/emoji3d';
import { draft, gifts, keepDraft } from '../lib/gift';
import { useReturned } from '../lib/useReturned';
import { useI18n } from '../i18n';
import BelluhOrb from './BelluhOrb';
import GiftEnvelope, { LOOKS } from './GiftEnvelope';
import { sentences } from './Lines';
import Title from './front/Title';

/**
 * Give a couple a year of Duo: a season ticket for two, standing in its envelope. One question at a time beside it; the
 * ticket fills in as they answer, and what's being celebrated gives the whole section its color. Giving closes the
 * envelope while Stripe's page opens; what they come back to is a link to send (src/pages/Gift.tsx). Where there's nothing
 * to buy yet, it says so at the first answer, not the last.
 */
type Delivery = 'link' | 'them' | 'me';
const MAIL_DAYS = 7; // a card in the mail needs about a week
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** A small month calendar: days before `min` are out, the chosen day is filled in. */
function GiftCalendar({ min, value, soft, onPick }: { min: Date; value: string; soft: string; onPick: (k: string) => void }) {
  const { d, date, tag } = useI18n();
  // Weeks start on the day they do there: Sunday in the US, Japan and Brazil, Monday in most of Europe
  const weekStart = (() => { try { const w = (new (Intl as any).Locale(tag) as any).weekInfo ?? (new (Intl as any).Locale(tag) as any).getWeekInfo?.(); if (w?.firstDay) return w.firstDay % 7; } catch { /* older browsers */ } return /-(US|CA|JP|BR|IL)$/.test(tag) ? 0 : 1; })();
  const letters = Array.from({ length: 7 }, (_, i) => date(new Date(2024, 0, 7 + weekStart + i), { weekday: 'narrow' }));
  const [view, setView] = React.useState(() => { const at = value ? new Date(`${value}T12:00:00`) : min; return new Date(at.getFullYear(), at.getMonth(), 1); });
  const first = (view.getDay() - weekStart + 7) % 7;
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const minKey = dayKey(min), canBack = view > new Date(min.getFullYear(), min.getMonth(), 1);
  const turn = (n: number) => setView(new Date(view.getFullYear(), view.getMonth() + n, 1));
  return (
    <div className="w-full rounded-2xl p-3" style={{ background: soft }}>
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => canBack && turn(-1)} disabled={!canBack} aria-label={d.gift.prevMonth} className="h-11 w-11 grid place-items-center text-slate-900 disabled:opacity-20"><ChevronLeft size={20} /></button>
        <p className="text-[16px] font-semibold text-slate-900">{date(view, { month: 'long', year: 'numeric' })}</p>
        <button type="button" onClick={() => turn(1)} aria-label={d.gift.nextMonth} className="h-11 w-11 grid place-items-center text-slate-900"><ChevronRight size={20} /></button>
      </div>
      <div className="grid grid-cols-7 text-center text-[13px] font-semibold text-slate-600">{letters.map((l, i) => <span key={i} className="h-8 leading-8">{l}</span>)}</div>
      <div className="grid grid-cols-7">
        {Array.from({ length: first }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const at = new Date(view.getFullYear(), view.getMonth(), i + 1), k = dayKey(at), off = k < minKey, on = k === value;
          return <button key={k} type="button" disabled={off} aria-pressed={on} aria-label={date(at, { month: 'long', day: 'numeric' })} onClick={() => onPick(k)} className={`h-11 rounded-full text-[16px] ${on ? 'bg-slate-900 text-white font-semibold' : off ? 'text-slate-400' : 'text-slate-900 font-medium hover:bg-white'}`}>{i + 1}</button>;
        })}
      </div>
    </div>
  );
}

/** `page`: on a page of its own (src/pages/Give.tsx), under the bar */
function GiftSection({ page = false }: { page?: boolean }) {
  const price = usePrices().gift;
  const { d, f, date, tag } = useI18n();
  const g = d.gift;
  const prettyDay = (k: string) => date(new Date(`${k}T12:00:00`), { weekday: 'long', month: 'long', day: 'numeric' });
  const [step, setStep] = React.useState(0);
  const [one, setOne] = React.useState('');
  const [two, setTwo] = React.useState('');
  const [occasion, setOccasion] = React.useState(0);
  const [note, setNote] = React.useState<string | null>(null);
  const [editingNote, setEditingNote] = React.useState(false);
  const [delivery, setDelivery] = React.useState<Delivery | null>(null);
  const [address, setAddress] = React.useState('');
  const [from, setFrom] = React.useState('');
  const [myEmail, setMyEmail] = React.useState('');
  const [when, setWhen] = React.useState('');
  const [picking, setPicking] = React.useState(false);
  const [tried, setTried] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [free, setFree] = React.useState(false);                       // nothing to buy, from where they are
  const [told, setTold] = React.useState(false);
  const form = React.useRef<HTMLFormElement>(null), asked = React.useRef<HTMLHeadingElement>(null), moved = React.useRef(false), checked = React.useRef(false);
  const look = LOOKS[occasion % LOOKS.length], tone = TONES[look.tone];
  const shownNote = (note ?? g.occasions[occasion].note).trim() || g.occasions[occasion].note;
  const names = [one.trim(), two.trim()].filter(Boolean).join(' & ');
  const mail = delivery === 'them' || delivery === 'me';
  const minDay = new Date(); minDay.setDate(minDay.getDate() + (mail ? MAIL_DAYS : 0));
  const opens = mail && when ? prettyDay(when) : null;
  const okEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

  // Back from Stripe without paying: everything is as they left it, whichever way they came back
  React.useEffect(() => {
    const was = draft(); if (!was) return;
    checked.current = true;
    setOne(was.one ?? ''); setTwo(was.two ?? ''); setOccasion(was.occasion ?? 0); setNote(was.note ?? null); setDelivery(was.delivery ?? null);
    setAddress(was.address ?? ''); setFrom(was.from ?? ''); setMyEmail(was.myEmail ?? ''); setWhen(was.when ?? ''); setStep(3);
  }, []);
  useReturned(() => setSending(false));

  // A new question is read out, and is where the keyboard carries on from
  React.useEffect(() => { if (moved.current) asked.current?.focus({ preventScroll: true }); }, [step, free]);
  const go = (n: number) => {
    moved.current = true; setTried(false); setPicking(false); setStep(n);
    if (!checked.current) { checked.current = true; void gifts.sold().then(yes => { if (!yes) setFree(true); }); }
  };
  /** The button always works: what's missing is shown, and the cursor goes there */
  const check = (ok: boolean, then: () => void) => (e: React.FormEvent) => {
    e.preventDefault();
    if (ok) { then(); return; }
    setTried(true);
    requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>('[aria-invalid=true]')?.focus());
  };

  const give = async () => {
    if (sending) return;
    setSending(true); setFailed(false);
    rememberCta('gift');
    keepDraft({ one, two, occasion, note, delivery, address, from, myEmail, when });
    const r = await gifts.give({ partnerOne: one, partnerTwo: two, giverName: from, giverEmail: myEmail, occasion: g.occasions[occasion].label, look: occasion, note: shownNote, delivery, address: mail ? address : '', deliverOn: (mail && when) || null, lang: tag });
    if (r?.url) { window.location.assign(r.url); return; }
    setSending(false);
    if (r?.sold === false) setFree(true); else setFailed(true);
  };
  const tell = async () => {
    const url = window.location.origin + window.location.pathname;
    try { if (navigator.share) { await navigator.share({ url }); return; } } catch (e) { if ((e as Error)?.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); setTold(true); setTimeout(() => setTold(false), 2600); } catch { /* nothing to copy with */ }
  };

  const deliveryLabel = delivery === 'link' ? g.link : delivery === 'them' ? g.mailThem : g.mailMeLong;
  const said = [{ at: 0, t: names }, { at: 1, t: g.occasions[occasion].label }, { at: 2, t: deliveryLabel }].filter(x => x.at < step);
  const [ask, ...more] = free ? [g.freeTitle, g.free] : step === 0 ? [g.who] : step === 1 ? [g.what] : step === 2 ? sentences(g.how) : [g.fromWho, g.fromWhy];

  const input = (value: string, set: (v: string) => void, label: string, bad: boolean, more: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input value={value} onChange={e => set(e.target.value)} placeholder={label} aria-label={label} aria-invalid={tried && bad || undefined} {...more}
      className={`w-full min-w-0 h-[3.6rem] rounded-2xl px-5 text-[17px] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900 ${tried && bad ? 'ring-2 ring-slate-900' : ''}`} style={{ background: tone.soft }} />
  );
  const dark = 'deck-btn w-full bg-slate-900 text-white hover:bg-black', choice = (on: boolean) => `deck-btn w-full ${on ? 'bg-slate-900 text-white' : 'text-slate-900 hover:brightness-95'}`;

  const reply = free ? <button type="button" onClick={() => void tell()} className={dark}>{told ? g.copied : g.tell}</button>
    : step === 0 ? (
      <form ref={form} noValidate onSubmit={check(!!one.trim() && !!two.trim(), () => go(1))}>
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5">
          {input(one, v => setOne(v.slice(0, 40)), d.common.me, !one.trim(), { autoComplete: 'off' })}
          <span aria-hidden className="font-display text-[1.7rem] leading-none text-slate-900">&amp;</span>
          {input(two, v => setTwo(v.slice(0, 40)), d.common.partner, !two.trim(), { autoComplete: 'off' })}
        </div>
        <button className={`${dark} mt-3`}>{d.common.next}</button>
      </form>)
    : step === 1 ? (
      <div className="grid grid-cols-2 gap-2.5">{g.occasions.map((o, i) => (
        <button key={o.label} type="button" onClick={() => { setOccasion(i); setNote(null); go(2); }} className="min-h-[4.6rem] rounded-2xl px-3.5 sm:px-4 py-3 flex flex-col sm:flex-row items-start sm:items-center gap-1.5 sm:gap-2.5 text-left text-[16px] font-semibold leading-tight text-slate-900 hover:brightness-95" style={{ background: TONES[LOOKS[i % LOOKS.length].tone].bg }}>
          <Big e={LOOKS[i % LOOKS.length].e} size={34} className="shrink-0" now={false} /><span className="min-w-0 max-w-full break-words">{o.label}</span>
        </button>))}
      </div>)
    : step === 2 ? (
      <form ref={form} noValidate onSubmit={check(address.trim().length >= 8, () => go(3))} className="space-y-2.5">
        {(['link', 'them', 'me'] as Delivery[]).map(x => (
          <button key={x} type="button" aria-pressed={delivery === x} onClick={() => { setDelivery(x); setWhen(''); setTried(false); if (x === 'link') go(3); }} className={choice(delivery === x && x !== 'link')} style={delivery === x && x !== 'link' ? undefined : { background: tone.bg }}>{x === 'link' ? g.link : x === 'them' ? g.mailThem : g.mailMeLong}</button>
        ))}
        {mail && <>
          {input(address, v => setAddress(v.slice(0, 200)), delivery === 'them' ? g.theirAddress : g.yourAddress, address.trim().length < 8, { autoFocus: true, autoComplete: delivery === 'me' ? 'street-address' : 'off' })}
          <button className={dark}>{d.common.next}</button>
        </>}
      </form>)
    : (
      <form ref={form} noValidate onSubmit={check(!!from.trim() && okEmail(myEmail), () => void give())} className="space-y-2.5">
        {input(from, v => setFrom(v.slice(0, 40)), g.yourName, !from.trim(), { autoComplete: 'given-name' })}
        {input(myEmail, setMyEmail, g.yourEmail, !okEmail(myEmail), { type: 'email', inputMode: 'email', autoComplete: 'email' })}
        {mail && <div role="group" aria-label={g.arrives} className="grid grid-cols-2 gap-2.5">
          <button type="button" aria-pressed={!when && !picking} onClick={() => { setWhen(''); setPicking(false); }} className={choice(!when && !picking)} style={!when && !picking ? undefined : { background: tone.bg }}>{g.asap}</button>
          <button type="button" aria-pressed={!!when || picking} aria-expanded={picking} onClick={() => setPicking(p => !p)} className={choice(!!when || picking)} style={when || picking ? undefined : { background: tone.bg }}>{when ? date(new Date(`${when}T12:00:00`), { month: 'short', day: 'numeric' }) : g.pickDay}</button>
        </div>}
        {picking && <GiftCalendar min={minDay} value={when} soft={tone.soft} onPick={k => { setWhen(k); setPicking(false); }} />}
        <button disabled={sending} className={dark}>{sending ? g.sealing : f(g.give, { price })}</button>
        <p className={`pt-1 text-center [text-wrap:balance] ${failed ? 'text-[16px] font-semibold text-slate-900' : 'text-[14px] leading-snug text-slate-600'}`} role={failed ? 'alert' : undefined}>{failed ? g.failed : g.once}</p>
      </form>);

  return (
    <section id="gift" className={`page-x scroll-mt-16 ${page ? 'pt-32 pb-20 md:pt-40 md:pb-32' : 'py-24 md:py-36'}`} style={{ background: tone.bg, transition: 'background-color .6s' }}>
      <div>
        <Title first={page}>{[g.title1, g.title2]}</Title>
        <p className="mt-6 max-w-2xl text-[18px] md:text-[1.3rem] leading-[1.5] text-slate-800 [text-wrap:pretty]">{g.sub}</p>
        <div className="mt-12 md:mt-16 grid gap-10 lg:grid-cols-2 lg:gap-20 items-center">
          <div>
            <GiftEnvelope look={look} names={names} note={shownNote} from={from.trim()} line={opens ? f(g.toBeOpened, { day: opens }) : g.withLove} closed={sending} mailed={mail} className="mx-auto lg:mx-0 max-w-[29rem] lg:max-w-[33rem]" label={`${g.preview}. ${g.yearFor} ${names || `${d.common.me} & ${d.common.partner}`}. ${shownNote}`} />
            {editingNote ? (
              <form onSubmit={e => { e.preventDefault(); setEditingNote(false); }} className="mt-6 flex items-center gap-2.5 max-w-[29rem] lg:max-w-[33rem] mx-auto lg:mx-0">
                <input autoFocus value={note ?? g.occasions[occasion].note} onChange={e => setNote(e.target.value.slice(0, 140))} aria-label={g.yourNote} className="w-full min-w-0 h-[3.6rem] rounded-2xl bg-white px-5 text-[17px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900" />
                <button className="deck-btn shrink-0 !px-6 bg-slate-900 text-white hover:bg-black">{d.common.done}</button>
              </form>
            ) : <p className="mt-4 text-center max-w-[29rem] lg:max-w-[33rem] mx-auto lg:mx-0"><button type="button" onClick={() => setEditingNote(true)} className="h-12 px-3 text-[17px] font-semibold text-slate-900 hover:opacity-65">{g.writeNote}</button></p>}
          </div>
          <div className="w-full max-w-[32rem] mx-auto lg:mx-0 lg:ml-auto rounded-[2.4rem] bg-white p-6 md:p-9 flex flex-col lg:min-h-[31rem]">
            <div className="flex items-center justify-between gap-4 text-[15.5px] leading-snug">
              <span className="inline-flex items-center gap-2 font-semibold text-slate-900"><BelluhOrb size={28} />Bella</span>
              {!free && <span className="text-right text-slate-600"><span className="font-semibold text-slate-900">{price}</span> {g.priceLine}</span>}
            </div>
            {!free && said.length > 0 && <div className="mt-5 flex flex-wrap gap-2">{said.map(x => <button key={x.at} type="button" onClick={() => go(x.at)} title={g.changeThis} aria-label={`${x.t}. ${g.changeThis}`} className="max-w-full truncate h-11 px-4 rounded-full text-[15.5px] font-semibold text-slate-900 hover:brightness-95" style={{ background: tone.soft }}>{x.t}</button>)}</div>}
            <div key={free ? 'free' : step} role={free ? 'status' : undefined} className="flex-1 flex flex-col animate-fade-in">
              <h3 ref={asked} tabIndex={-1} className="mt-7 font-display text-[1.95rem] md:text-[2.4rem] leading-[1.05] text-slate-900 [text-wrap:balance] focus:outline-none">{ask}</h3>
              {more.length > 0 && <p className="mt-3 text-[17px] leading-[1.45] text-slate-600 [text-wrap:pretty]">{more.join(' ')}</p>}
              <div className="mt-auto pt-7">{reply}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default GiftSection;
