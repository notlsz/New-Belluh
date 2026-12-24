import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { rememberCta } from '../services/analytics';
import { usePrices } from '../lib/prices';
import { supabaseUrl } from '../lib/supabaseUrl';
import { TONES, type Tone } from '../lib/deck';
import { Big } from '../lib/emoji3d';
import { useI18n, useUi } from '../i18n';
import deckUi from '../i18n/ui/deck';
import BelluhOrb from './BelluhOrb';
import { sentences } from './Lines';
import Title from './front/Title';

/**
 * Give a couple a year of Duo: a season ticket for two, standing in its envelope. One question at a time beside it; the
 * ticket fills in as they answer, and what's being celebrated gives the whole section its color. Giving slides the ticket
 * in, closes the flap and writes their names on the front. Set VITE_GIFT_CHECKOUT_URL to a checkout and the button pays;
 * until then the gift comes to us by email.
 */
const LOOKS: { tone: Tone; paper: string; e: string }[] = [ // in the order of gift.occasions
  { tone: 'sky', paper: '#63b5d5', e: '💞' }, { tone: 'butter', paper: '#f4bf3d', e: '💍' }, { tone: 'lilac', paper: '#a48ff0', e: '💐' },
  { tone: 'peach', paper: '#f59b72', e: '🎂' }, { tone: 'mint', paper: '#5fbf93', e: '🏠' }, { tone: 'rose', paper: '#ee83bf', e: '💌' },
];
type Look = typeof LOOKS[number];
const GIFT_CHECKOUT = (import.meta as any).env?.VITE_GIFT_CHECKOUT_URL as string | undefined;
const mix = (a: string, b: string, t: number) => `#${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;

function GiftEnvelope({ look, names, note, from, opens, given, mailed }: { look: Look; names: string; note: string; from: string; opens: string | null; given: boolean; mailed: boolean }) {
  const { d, f } = useI18n();
  const K = useUi(deckUi), g = d.gift, ink = TONES[look.tone].ink, inside = mix(look.paper, '#0f172a', 0.34), fold = mix(look.paper, '#ffffff', 0.24), sample = `${d.common.me} & ${d.common.partner}`;
  const paint = { transition: 'fill .6s' }, big = [...(names || sample)].length > 18;
  return (
    <div className="relative isolate mx-auto lg:mx-0 w-full max-w-[29rem] lg:max-w-[33rem] [--tuck:4.5rem]" style={{ clipPath: 'inset(-4rem -4rem 0 -4rem)', transform: given ? 'translateY(-4rem)' : 'none', transition: 'transform .9s cubic-bezier(.65,0,.35,1)' }} role="img" aria-label={`${g.preview}. ${g.yearFor} ${names || sample}. ${note}`}>
      <div className="relative z-10 px-[6%] [filter:drop-shadow(0_-10px_24px_rgba(15,23,42,.1))]" style={{ transform: given ? 'translateY(calc(100% - var(--tuck) + .9rem))' : 'none', transition: 'transform .9s cubic-bezier(.65,0,.35,1)' }}>
        <div className="ticket relative grid min-h-[16rem]" style={{ gridTemplateColumns: 'minmax(0,1fr) var(--stub)', ['--stub' as any]: '6rem', ['--line' as any]: TONES[look.tone].bg }}>
          <div className="pl-5 pr-4 pt-6 pb-[5.25rem] text-left">
            <p className="flex items-center gap-1.5 text-[14px] font-semibold leading-snug" style={{ color: ink }}><Big e={look.e} size={26} className="shrink-0" now={false} />{g.yearFor}</p>
            <p className={`mt-2 font-display text-slate-900 break-words [text-wrap:balance] transition-opacity ${big ? 'text-[1.4rem] leading-[1.1]' : 'text-[1.9rem] leading-[1.04]'} ${names ? '' : 'opacity-35'}`}>{names || sample}</p>
            <p className="mt-2.5 text-[14.5px] leading-[1.4] text-slate-600 line-clamp-5 [text-wrap:pretty]">{note}</p>
            {from && <p className="mt-1.5 text-[14.5px] font-semibold text-slate-900 break-words">{from}</p>}
          </div>
          <p className="pt-9 text-center font-display text-[1.45rem] leading-[1.02] text-slate-900">{K.admit}<br />{K.two}</p>
        </div>
      </div>
      <div className="relative -mt-[--tuck] aspect-[460/286]">
        {/* The inside of the envelope and its open flap, behind the ticket; the front pocket and the closed flap, before it */}
        <svg viewBox="0 0 460 140" preserveAspectRatio="none" aria-hidden className="absolute z-0 inset-x-0 bottom-[calc(100%-1px)] w-full h-[46%] origin-bottom" style={{ transform: given ? 'scaleY(0)' : 'none', transition: `transform .36s ease-in ${given ? '.8s' : '0s'}` }}><path d="M6 140 L206 16 Q230 1 254 16 L454 140 Z" fill={inside} style={paint} /></svg>
        <span className="absolute z-0 inset-x-0 top-0 bottom-1/4" style={{ background: inside, transition: 'background .6s' }} />
        <svg viewBox="0 0 460 286" aria-hidden className="absolute z-20 inset-0 w-full h-full">
          <path d="M0 0 L230 142 L460 0 V260 a26 26 0 0 1 -26 26 H26 a26 26 0 0 1 -26 -26 Z" fill={look.paper} style={paint} />
          <path d="M7 277 L204 119 Q230 99 256 119 L453 277 Q445 286 434 286 H26 Q15 286 7 277 Z" fill={fold} style={paint} />
        </svg>
        <svg viewBox="0 0 460 150" preserveAspectRatio="none" aria-hidden className="absolute z-30 inset-x-0 top-0 w-full h-[52%] origin-top" style={{ filter: 'drop-shadow(0 5px 7px rgba(15,23,42,.16))', transform: given ? 'none' : 'scaleY(0)', transition: `transform .42s ease-out ${given ? '1.16s' : '0s'}` }}><path d="M0 0 H460 L256 138 Q230 154 204 138 Z" fill={mix(look.paper, '#ffffff', 0.12)} style={paint} /></svg>
        <div className="absolute z-40 inset-x-0 bottom-0 px-6 pb-[6%] text-center" style={{ opacity: given ? 1 : 0, transition: `opacity .6s ${given ? '1.6s' : '0s'}` }}>
          <p className={`font-display text-slate-900 break-words ${big ? 'text-[1.35rem]' : 'text-[1.9rem]'} leading-[1.06]`}>{names}</p>
          <p className="mt-1.5 text-[15px] font-semibold text-slate-900">{opens ? f(g.toBeOpened, { day: opens }) : g.withLove}</p>
        </div>
        {/* A stamp, when it's going by mail */}
        <span className="absolute z-40 right-[5%] top-[36%] w-[13%] aspect-[4/5] bg-white grid place-items-center rounded-[3px]" style={{ opacity: mailed ? 1 : 0, transform: mailed ? 'rotate(5deg)' : 'rotate(16deg) scale(.6)', transition: 'opacity .3s, transform .4s cubic-bezier(.3,1.4,.5,1)' }}><Big e={look.e} size="68%" now={false} /></span>
      </div>
    </div>
  );
}

type Delivery = 'email' | 'them' | 'me';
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

function GiftSection() {
  const price = usePrices().gift;
  const { d, f, date } = useI18n();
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
  const [email, setEmail] = React.useState('');
  const [from, setFrom] = React.useState('');
  const [myEmail, setMyEmail] = React.useState('');
  const [when, setWhen] = React.useState('');
  const [picking, setPicking] = React.useState(false);
  const [tried, setTried] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [failed, setFailed] = React.useState('');
  const [given, setGiven] = React.useState(false);
  const form = React.useRef<HTMLFormElement>(null), asked = React.useRef<HTMLHeadingElement>(null), moved = React.useRef(false);
  const look = LOOKS[occasion % LOOKS.length], tone = TONES[look.tone];
  const shownNote = (note ?? g.occasions[occasion].note).trim() || g.occasions[occasion].note;
  const names = [one.trim(), two.trim()].filter(Boolean).join(' & ');
  const mail = delivery === 'them' || delivery === 'me';
  const minDay = new Date(); minDay.setDate(minDay.getDate() + (mail ? MAIL_DAYS : 0));
  const opens = when ? prettyDay(when) : null;
  const okEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

  // A new question is read out, and is where the keyboard carries on from
  React.useEffect(() => { if (moved.current) asked.current?.focus({ preventScroll: true }); }, [step, given]);
  const go = (n: number) => { moved.current = true; setTried(false); setPicking(false); setStep(n); };
  const reset = () => { setGiven(false); setOne(''); setTwo(''); setNote(null); setOccasion(0); setDelivery(null); setAddress(''); setEmail(''); setWhen(''); setFailed(''); go(0); };
  /** The button always works: what's missing is shown, and the cursor goes there */
  const check = (ok: boolean, then: () => void) => (e: React.FormEvent) => {
    e.preventDefault();
    if (ok) { then(); return; }
    setTried(true);
    requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>('[aria-invalid=true]')?.focus());
  };

  const give = async () => {
    if (sending) return;
    setSending(true); setFailed('');
    rememberCta('gift');
    try {
      const r = await fetch(`${supabaseUrl}/functions/v1/belluh-gift`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ partnerOne: one, partnerTwo: two, recipientEmail: email, giverName: from, giverEmail: myEmail, occasion: g.occasions[occasion].label, note: shownNote, delivery, address: mail ? address : '', deliverOn: when || null }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j?.id) throw new Error(j?.error || 'failed');
      if (GIFT_CHECKOUT) window.open(`${GIFT_CHECKOUT}${GIFT_CHECKOUT.includes('?') ? '&' : '?'}client_reference_id=${j.id}&prefilled_email=${encodeURIComponent(myEmail.trim())}`, '_blank', 'noopener');
      moved.current = true; setGiven(true);
    } catch (e: any) {
      setFailed(e?.message && e.message !== 'failed' ? e.message : g.failed);
    } finally { setSending(false); }
  };

  const deliveryLabel = delivery === 'email' ? g.email : delivery === 'them' ? g.mailThem : g.mailMe;
  const said = [{ at: 0, t: names }, { at: 1, t: g.occasions[occasion].label }, { at: 2, t: deliveryLabel }].filter(x => x.at < step);
  const [ask, ...more] = given ? sentences(f(g.thanks, { from: from.trim(), names })) : step === 0 ? [g.who] : step === 1 ? [g.what] : step === 2 ? sentences(g.how) : [f(g.last, { one: one.trim() || g.them, two: two.trim() || g.theirPerson })];
  const under = given ? [...more, GIFT_CHECKOUT ? g.payTab : f(g.payEmail, { email: myEmail.trim(), when: opens ? f(g.onDay, { day: opens }) : g.rightAfter })].join(' ') : more.join(' ');

  const input = (value: string, set: (v: string) => void, label: string, bad: boolean, more: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input value={value} onChange={e => set(e.target.value)} placeholder={label} aria-label={label} aria-invalid={tried && bad || undefined} {...more}
      className={`w-full min-w-0 h-[3.6rem] rounded-2xl px-5 text-[17px] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900 ${tried && bad ? 'ring-2 ring-slate-900' : ''}`} style={{ background: tone.soft }} />
  );
  const dark = 'deck-btn w-full bg-slate-900 text-white hover:bg-black', choice = (on: boolean) => `deck-btn w-full ${on ? 'bg-slate-900 text-white' : 'text-slate-900 hover:brightness-95'}`;

  const reply = given ? <button type="button" onClick={reset} className={choice(false)} style={{ background: tone.bg }}>{g.another}</button>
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
        {(['email', 'them', 'me'] as Delivery[]).map(x => (
          <button key={x} type="button" aria-pressed={delivery === x} onClick={() => { setDelivery(x); setWhen(''); setTried(false); if (x === 'email') go(3); }} className={choice(delivery === x && x !== 'email')} style={delivery === x && x !== 'email' ? undefined : { background: tone.bg }}>{x === 'email' ? g.email : x === 'them' ? g.mailThem : g.mailMeLong}</button>
        ))}
        {mail && <>
          {input(address, v => setAddress(v.slice(0, 200)), delivery === 'them' ? g.theirAddress : g.yourAddress, address.trim().length < 8, { autoFocus: true, autoComplete: delivery === 'me' ? 'street-address' : 'off' })}
          <button className={dark}>{d.common.next}</button>
        </>}
      </form>)
    : (
      <form ref={form} noValidate onSubmit={check(okEmail(email) && !!from.trim() && okEmail(myEmail), () => void give())} className="space-y-2.5">
        {input(email, setEmail, f(g.theirEmail, { one: one.trim() || g.their, two: two.trim() || g.partnerWord }), !okEmail(email), { type: 'email', inputMode: 'email', autoComplete: 'off' })}
        {input(from, v => setFrom(v.slice(0, 40)), g.yourName, !from.trim(), { autoComplete: 'given-name' })}
        {input(myEmail, setMyEmail, g.yourEmail, !okEmail(myEmail), { type: 'email', inputMode: 'email', autoComplete: 'email' })}
        <div role="group" aria-label={g.arrives} className="grid grid-cols-2 gap-2.5">
          <button type="button" aria-pressed={!when && !picking} onClick={() => { setWhen(''); setPicking(false); }} className={choice(!when && !picking)} style={!when && !picking ? undefined : { background: tone.bg }}>{mail ? g.asap : g.rightAway}</button>
          <button type="button" aria-pressed={!!when || picking} aria-expanded={picking} onClick={() => setPicking(p => !p)} className={choice(!!when || picking)} style={when || picking ? undefined : { background: tone.bg }}>{when ? date(new Date(`${when}T12:00:00`), { month: 'short', day: 'numeric' }) : g.pickDay}</button>
        </div>
        {picking && <GiftCalendar min={minDay} value={when} soft={tone.soft} onPick={k => { setWhen(k); setPicking(false); }} />}
        <button disabled={sending} className={dark}>{sending ? g.sealing : f(g.give, { price })}</button>
        {failed && <p className="text-[16px] font-semibold text-slate-900 text-center" role="alert">{failed}</p>}
      </form>);

  return (
    <section id="gift" className="page-x py-24 md:py-36 scroll-mt-16" style={{ background: tone.bg, transition: 'background-color .6s' }}>
      <div>
        <Title>{[g.title1, g.title2]}</Title>
        <p className="mt-6 max-w-2xl text-[18px] md:text-[1.3rem] leading-[1.5] text-slate-800 [text-wrap:pretty]">{g.sub}</p>
        <div className="mt-12 md:mt-16 grid gap-10 lg:grid-cols-2 lg:gap-20 items-center">
          <div>
            <GiftEnvelope look={look} names={names} note={shownNote} from={from.trim()} opens={opens} given={given} mailed={mail} />
            {given ? null : editingNote ? (
              <form onSubmit={e => { e.preventDefault(); setEditingNote(false); }} className="mt-6 flex items-center gap-2.5 max-w-[29rem] lg:max-w-[33rem] mx-auto lg:mx-0">
                <input autoFocus value={note ?? g.occasions[occasion].note} onChange={e => setNote(e.target.value.slice(0, 140))} aria-label={g.yourNote} className="w-full min-w-0 h-[3.6rem] rounded-2xl bg-white px-5 text-[17px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900" />
                <button className="deck-btn shrink-0 !px-6 bg-slate-900 text-white hover:bg-black">{d.common.done}</button>
              </form>
            ) : <p className="mt-4 text-center max-w-[29rem] lg:max-w-[33rem] mx-auto lg:mx-0"><button type="button" onClick={() => setEditingNote(true)} className="h-12 px-3 text-[17px] font-semibold text-slate-900 hover:opacity-65">{g.writeNote}</button></p>}
          </div>
          <div className="w-full max-w-[32rem] mx-auto lg:mx-0 lg:ml-auto rounded-[2.4rem] bg-white p-6 md:p-9 flex flex-col lg:min-h-[31rem]">
            <div className="flex items-center justify-between gap-4 text-[15.5px] leading-snug">
              <span className="inline-flex items-center gap-2 font-semibold text-slate-900"><BelluhOrb size={28} />Bella</span>
              <span className="text-right text-slate-600"><span className="font-semibold text-slate-900">{price}</span> {g.priceLine}</span>
            </div>
            {!given && said.length > 0 && <div className="mt-5 flex flex-wrap gap-2">{said.map(x => <button key={x.at} type="button" onClick={() => go(x.at)} title={g.changeThis} aria-label={`${x.t}. ${g.changeThis}`} className="max-w-full truncate h-11 px-4 rounded-full text-[15.5px] font-semibold text-slate-900 hover:brightness-95" style={{ background: tone.soft }}>{x.t}</button>)}</div>}
            <div key={given ? 'given' : step} role={given ? 'status' : undefined} className="flex-1 flex flex-col animate-fade-in">
              <h3 ref={asked} tabIndex={-1} className="mt-7 font-display text-[1.95rem] md:text-[2.4rem] leading-[1.05] text-slate-900 [text-wrap:balance] focus:outline-none">{ask}</h3>
              {under && <p className="mt-3 text-[17px] leading-[1.45] text-slate-600 [text-wrap:pretty]">{under}</p>}
              <div className="mt-auto pt-7">{reply}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default GiftSection;
