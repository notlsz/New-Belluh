// The first thing on Home: the date neither of you planned. An offer to begin with, then the evening itself, the word
// that it's on, how it was, and the quiet in between. Before a partner has joined, the same card is what you ask them
// out with. The server decides everything (supabase/functions/_shared/datesdb.ts); this draws it and passes on a tap.
import React, { useEffect, useRef, useState } from 'react';
import { Check, Phone } from 'lucide-react';
import { Emoji } from '../../lib/emoji3d';
import { isNative } from '../../lib/native/platform';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/dates';
import card from '../../i18n/ui/dateCard';
import { dates, duo, type Answer, type DateReply, type DateView, type Felt, type Hint, type NightView } from '../../services/dates';
import { makeInviteLink } from '../../services/invites';
import { saidYes } from '../../lib/invite';
import { trackEvent } from '../../services/analytics';
import { whenText } from '../../../supabase/functions/_shared/datewords';
import { googleCalendarUrl, icsCalendar } from '../../../supabase/functions/_shared/plans';
import DateCard, { MAIN, QUIET, Stickers, TONE, type Face } from './DateCard';
import DateSetup, { DayChips, Looking } from './DateSetup';

interface Props {
  me: Face & { id: string };
  /** Null until someone has joined */
  them: Face | null;
  /** What you call them, if Belluh knows */
  theirName?: string | null;
  onWrite: (prompt?: string) => void;
  /** Goes up when Home refreshes */
  tick?: number;
  /** What's on it now, for the screen around it; null when this server has no standing dates yet */
  onView?: (v: DateView | null) => void;
}

const BOX = 'relative rounded-[2rem] px-6 pt-8 pb-6 md:px-9 md:pt-10 md:pb-8 [word-break:auto-phrase]';
/** What's rarely needed, small and under the card */
const UNDER = 'h-11 px-3 rounded-full text-[14px] font-semibold text-slate-500 hover:text-slate-900 transition-colors disabled:opacity-60';
const FELT: Record<Felt, string> = { loved: '😍', fine: '🙂', not_us: '🙈' };
const TITLE = 'font-serif text-[1.7rem] md:text-[2.15rem] leading-[1.16] tracking-tight text-slate-900 [text-wrap:balance]';
const BODY = 'max-w-[38rem] text-[16px] leading-relaxed text-slate-700 [text-wrap:pretty]';
/** A table to book, a word that it's booked, and the calendar */
const WhenOn: React.FC<{ n: NightView; busy: boolean; onBooked: () => void; onCall: () => void; name: string; said: string | null }> = ({ n, busy, onBooked, onCall, name, said }) => {
  const C = useUi(card);
  const { d, f } = useI18n();
  const [cal, setCal] = useState(false);
  const pc = d.app.plan, b = n.book, places = [...n.stops, ...(n.theirs ? [n.theirs] : [])];
  const details = places.map(s => [s.name, s.at].filter(Boolean).join(', ')).join('\n');
  const event = { uid: `date-${n.id}`, title: n.title, starts_at: n.starts_at, minutes: 150, details };
  const file = () => {
    const url = URL.createObjectURL(new Blob([icsCalendar(n.title, [event])], { type: 'text/calendar' })), a = document.createElement('a');
    a.href = url; a.download = `${n.title.replace(/[^\p{L}\p{N} ]+/gu, '').trim() || 'date'}.ics`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  const booked = b?.state === 'booked' && [b.by === 'bella' ? C.bookedByBella : b.by === 'me' ? C.bookedByMe : f(C.bookedBy, { name }), b.ref ? f(C.ref, { ref: b.ref }) : null].filter(Boolean).join(', ');
  return (
    <div className="mt-6">
      {booked && <p className="flex items-center gap-2 text-[15px] font-semibold text-slate-900"><Check size={16} />{booked}</p>}
      {b?.state === 'calling' && <p className="flex items-center gap-2.5 text-[15px] font-semibold text-slate-900" role="status"><Phone size={20} />{C.calling}</p>}
      {b?.state === 'failed' && <p className="text-[15px] leading-snug text-slate-700">{b.note || C.noTable}</p>}
      {said && b?.state !== 'calling' && b?.state !== 'booked' && <p className="text-[15px] leading-snug text-slate-700">{said}</p>}
      <div className="mt-3 flex flex-col md:flex-row md:items-center gap-1 md:gap-2">
        {b && (b.state === 'none' || b.state === 'failed') && (b.call && b.state === 'none'
          ? <button type="button" disabled={busy} onClick={onCall} className={`${MAIN} w-full md:w-auto`}>{C.bookBella}</button>
          : b.url && <a href={b.url} target="_blank" rel="noreferrer" onClick={() => trackEvent('date_book_opened')} className={`${MAIN} w-full md:w-auto`}>{C.book}</a>)}
        <div className={`flex items-center gap-1 md:gap-2 ${b && (b.state === 'none' || b.state === 'failed') ? 'justify-center' : '-mx-3'}`}>
          {b && (b.state === 'none' || b.state === 'failed') && <button type="button" disabled={busy} onClick={onBooked} className={QUIET}>{C.booked}</button>}
          {!cal ? <button type="button" onClick={() => setCal(true)} className={QUIET}>{C.addCalendar}</button> : <>
            <a href={googleCalendarUrl(event)} target="_blank" rel="noreferrer" className={QUIET}>{pc.google}</a>
            <button type="button" onClick={file} className={QUIET}>{pc.appleOutlook}</button>
          </>}
        </div>
      </div>
    </div>
  );
};

const DateNight: React.FC<Props> = ({ me, them, theirName, onWrite, tick = 0, onView }) => {
  const T = useUi(words), C = useUi(card);
  const { d, f, tag, lang, country } = useI18n();
  const [view, setView] = useState<DateView | null>(() => dates.last(me.id));
  const [known, setKnown] = useState(view !== null);
  const [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState(false);
  const [looking, setLooking] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [asked, setAsked] = useState<'making' | 'copied' | 'shared' | 'failed' | null>(null);
  const [liked, setLiked] = useState<{ title: string; felt: Felt } | null>(null);
  const [mine, setMine] = useState<number[]>([4, 5, 6]);
  const [pay, setPay] = useState<'opening' | 'failed' | null>(null);

  const show = (v: DateView | null) => { setView(v); onView?.(v); };
  const calls = useRef(0);
  useEffect(() => {
    let gone = false; const n = ++calls.current;
    dates.view(me.id).then(v => { if (gone || n !== calls.current) return; setKnown(true); if (v || !dates.last(me.id)) show(v); });
    return () => { gone = true; };
  }, [me.id, them?.name, tick]);
  // They said "I'm in" on the invitation itself: once the two of you are connected, that was the answer
  const waiting = view && !view.solo && view.night?.status === 'open' && view.night.partner && !view.night.mine ? view.night.id : null;
  useEffect(() => { if (waiting && saidYes()) void answer('in'); }, [waiting]);
  // While Bella is on the phone with the restaurant, look again now and then
  const calling = view?.night?.book?.state === 'calling';
  useEffect(() => { if (!calling) return; const t = setInterval(() => { dates.view(me.id).then(v => { if (v) show(v); }); }, 12_000); return () => clearInterval(t); }, [calling, me.id]);

  // On a phone Bella floats over the bottom corner, where this card's buttons are: she steps aside until it has scrolled by (styles.css)
  const box = useRef<HTMLDivElement>(null), there = view ? 'card' : known ? 'none' : 'soon';
  useEffect(() => {
    const el = box.current, root = document.documentElement;
    if (!el || !('IntersectionObserver' in window)) return;
    let io: IntersectionObserver | null = null;
    const watch = () => {
      io?.disconnect();
      io = new IntersectionObserver(all => { if (all[all.length - 1].isIntersecting) root.dataset.date = 'here'; else delete root.dataset.date; }, { rootMargin: `${184 - window.innerHeight}px 0px -104px 0px` });
      io.observe(el);
    };
    watch(); window.addEventListener('resize', watch);
    return () => { io?.disconnect(); window.removeEventListener('resize', watch); delete root.dataset.date; };
  }, [there]);

  if (!view) return known ? null : <div ref={box} aria-hidden="true" className={`h-[17rem] rounded-[2rem] ${TONE.ask.bg} opacity-60 animate-pulse`} />;

  const name = (them?.name || theirName || view.partner || '').trim().split(/\s+/)[0] || d.common.partner, solo = view.solo, n = view.night, named = !!(them?.name || theirName || view.partner);
  const place = view.setup?.place ?? '';
  /** One tap, sent. `now` is how the card looks while the answer travels; if it doesn't arrive, it goes back. */
  const act = async (go: () => Promise<DateReply | null>, now?: DateView) => {
    const was = view;
    calls.current++; setBusy(true); setNote(null);
    if (now) setView(now);
    const r = await go();
    setBusy(false); setLooking(false);
    if (!r?.dates) { setView(was); setNote(T.failed); return null; }
    show(r.dates);
    if (r.no_more) setNote(C.noMore); else if (r.said) setNote(r.said);
    return r;
  };
  const answer = async (a: Answer, hint: Hint | null = null) => {
    if (!n) return;
    trackEvent('date_answer', { answer: a, hint });
    if (a === 'other') setLooking(true);
    const r = await act(() => dates.answer(me.id, n.id, a, hint), a === 'in' ? { ...view, night: { ...n, mine: true, status: n.partner ? 'on' : 'open' } } : undefined);
    if (r && (a === 'no' || r.dates?.night?.status === 'on')) window.dispatchEvent(new Event('belluh:refresh'));       // the calendar beside it changed too
  };

  // Before they've joined, the evening is the invitation: your yes, and a link that shows them the day and the title
  const askOut = async () => {
    if (!n) return;
    setAsked('making'); trackEvent('date_asked_out');
    const url = await makeInviteLink(lang, country, true).catch(() => null);
    if (!url) { setAsked('failed'); return; }
    const text = f(T.shareText, { when: whenText(n.starts_at, n.tz, tag), title: n.title, url });
    let how: 'copied' | 'shared' | null = null;
    try { if (navigator.share) { await navigator.share({ text }); how = 'shared'; } } catch (e) { if ((e as Error)?.name === 'AbortError') { setAsked(null); return; } }
    if (!how) try { await navigator.clipboard.writeText(text); how = 'copied'; } catch { setAsked('failed'); return; }
    setAsked(how);
    if (!n.mine) void act(() => dates.answer(me.id, n.id, 'in'));
  };
  const checkout = async (every: 'month' | 'year') => {
    setPay('opening'); trackEvent('duo_checkout', { every });
    const r = await duo.checkout(every);
    if (r?.url) { window.location.assign(r.url); return; }
    setPay(r?.already ? null : 'failed');
    if (r?.already) dates.view(me.id).then(v => { if (v) show(v); });
  };

  const sheetUi = sheet && <DateSetup me={me.id} view={view} name={name} onClose={() => setSheet(false)} onDone={v => { calls.current++; setSheet(false); setNote(null); show(v); }} />;
  const said = note && <p role="status" className="mt-3 px-1 text-[15px] text-slate-600">{note}</p>;
  const face: Face = { name: me.name, avatar: me.avatar };

  let body: React.ReactNode;
  if (looking) body = <section className={`${BOX} ${TONE.ask.bg}`}><Looking place={place} /></section>;

  else if (liked) body = (
    <section className={`${BOX} ${TONE.ask.bg}`}>
      <Stickers list={[FELT[liked.felt]]} />
      <h2 className={TITLE}>{liked.title}</h2>
      <p className="mt-2 text-[15px] text-slate-600">{C.onlyBella}</p>
      <div className="mt-6 flex items-center gap-1 md:gap-2">
        <button type="button" onClick={() => { const t = liked.title; setLiked(null); onWrite(t); }} className={`${MAIN} flex-1 md:flex-none`}>{C.writeIt}</button>
        <button type="button" onClick={() => setLiked(null)} className={QUIET}>{T.close}</button>
      </div>
    </section>
  );

  else if (view.after) {
    const past = view.after;
    body = (
      <section className={`${BOX} ${TONE.ask.bg}`}>
        <p className={`text-[15px] font-semibold leading-snug ${TONE.ask.ink}`}>{past.title}</p>
        <h2 className={`mt-2 ${TITLE}`}>{C.howWas}</h2>
        <div className="mt-6 grid grid-cols-3 gap-2 max-w-[30rem]">
          {([['loved', C.loved], ['fine', C.fine], ['not_us', C.notUs]] as [Felt, string][]).map(([k, text]) => (
            <button key={k} type="button" disabled={busy} onClick={async () => { trackEvent('date_felt', { felt: k }); if (await act(() => dates.felt(me.id, past.id, k))) setLiked({ title: past.title, felt: k }); }}
              className="group flex flex-col items-center gap-2.5 py-2 text-[15px] font-semibold leading-tight text-slate-800 text-center disabled:opacity-60">
              <Emoji e={FELT[k]} size={58} className="transition-transform duration-300 group-hover:scale-110 group-active:scale-95" />{text}
            </button>
          ))}
        </div>
        <p className="mt-5 text-[14px] text-slate-600">{C.onlyBella}</p>
      </section>
    );
  }

  else if (n) body = (
      <DateCard key={`${n.id}:${n.title}`} night={n} me={face} them={them} name={name} onAnswer={answer} busy={busy}
        asking={solo ? {
          text: asked === 'copied' ? T.copied : asked === 'failed' ? T.sendFailed : asked === 'shared' || n.mine ? T.shared : T.soloSees,
          button: <button type="button" disabled={asked === 'making'} onClick={askOut} className={`${MAIN} w-full md:w-auto`}>{asked === 'making' ? T.making : named ? f(T.send, { name }) : T.sendNoName}</button>,
        } : undefined}>
        <WhenOn n={n} busy={busy} name={name} said={note}
          onBooked={() => { trackEvent('date_booked'); void act(() => dates.booked(me.id, n.id)); }}
          onCall={() => { trackEvent('date_call'); void act(() => dates.call(me.id, n.id)); }} />
      </DateCard>
  );

  else if (!view.setup) body = (
    <section className={`${BOX} ${TONE.ask.bg}`}>
      <Stickers list={['🍜', '📚']} />
      <h2 className={TITLE}>{solo ? (named ? f(T.soloTitle, { name }) : T.soloTitleNoName) : T.offerTitle}</h2>
      <p className={`mt-3 ${BODY}`}>{solo ? T.soloBody : T.offerBody}</p>
      <div className="mt-6 flex flex-col md:flex-row md:items-center gap-3 md:gap-5">
        <button type="button" onClick={() => { trackEvent('dates_opened', { solo }); setSheet(true); }} className={`${MAIN} w-full md:w-auto`}>{T.offerCta}</button>
        {view.pay.left !== null && <p className="text-[15px] text-slate-600 text-center md:text-left">{T.onUs}</p>}
      </div>
    </section>
  );

  else if (view.setup.paused) body = (
    <section className="rounded-[2rem] bg-white shadow-soft px-6 py-5 flex items-center justify-between gap-4 [word-break:auto-phrase]">
      <p className="text-[15px] font-semibold text-slate-800">{T.paused}</p>
      <button type="button" disabled={busy} onClick={() => act(() => dates.pause(me.id, false))} className={`${QUIET} -mr-3 shrink-0`}>{T.resume}</button>
    </section>
  );

  // Two free ones had. In the iPhone and Android apps the stores don't allow this, so there it only waits.
  else if (view.pay.stopped && !isNative()) body = (
    <section className={`${BOX} ${TONE.ask.bg}`}>
      <Stickers list={['💞']} />
      <h2 className={TITLE}>{T.keepTitle}</h2>
      <p className={`mt-3 ${BODY}`}>{f(T.keepBody, { every: T.everyWords[view.setup.every] })}</p>
      <p className="mt-6 flex flex-wrap items-baseline gap-x-2.5"><span className="font-serif text-[2.1rem] leading-none text-slate-900">{view.pay.month}</span><span className="text-[15px] text-slate-600">{T.perMonth}</span></p>
      <div className="mt-5 flex flex-col md:flex-row md:items-center gap-1 md:gap-2">
        <button type="button" disabled={pay === 'opening'} onClick={() => checkout('month')} className={`${MAIN} w-full md:w-auto`}>{pay === 'opening' ? T.opening : T.keepCta}</button>
        <button type="button" disabled={pay === 'opening'} onClick={() => checkout('year')} className={QUIET}>{f(T.orYear, { price: view.pay.year })}</button>
      </div>
      <p className="mt-4 text-[14px] leading-snug text-slate-600">{pay === 'failed' ? T.failed : T.keepNote}</p>
    </section>
  );

  else body = (
    <section className="rounded-[2rem] bg-white shadow-soft px-5 md:px-7 py-5 flex items-center gap-3 md:gap-4 [word-break:auto-phrase]">
      <Emoji e="💞" size={36} className="shrink-0" />
      <div className="min-w-0 flex-1">
        {view.count > 0 && <p className="text-[15px] font-semibold text-slate-900">{view.count === 1 ? T.countOne : f(T.count, { n: String(view.count) })}</p>}
        <p className="text-[15px] leading-snug text-slate-600">{view.count > 0 ? T.next : T.searching}</p>
      </div>
      <button type="button" onClick={() => setSheet(true)} className={`${QUIET} -mr-3 shrink-0`}>{T.change}</button>
    </section>
  );

  const evening = n && !liked && !looking && !view.after ? n : null;
  return (
    <div ref={box} data-testid="date-night">
      {body}
      {n?.status !== 'on' && said}
      {evening && (
        <div className="mt-1.5 px-3 flex items-center justify-between">
          {(evening.mine && !solo) || evening.status === 'on' ? <button type="button" disabled={busy} onClick={() => answer('no')} className={UNDER}>{C.cameUp}</button> : <span />}
          <button type="button" onClick={() => setSheet(true)} className={UNDER}>{T.yours}</button>
        </div>
      )}
      {/* The one who didn't set it up says once which evenings are good for them too */}
      {evening?.mine && !solo && view.setup && !view.setup.picked && (
        <div className="mt-3 rounded-[2rem] bg-white shadow-soft pl-6 pr-6 pt-4 pb-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-[15px] font-semibold text-slate-900">{T.whichEvenings}</p>
            <button type="button" disabled={busy || !mine.length} onClick={() => { trackEvent('date_evenings'); void act(() => dates.start(me.id, { evenings: mine })); }} className={`${QUIET} -mr-3 !text-[#2f6577]`}>{T.save}</button>
          </div>
          <div className="mt-2 max-w-[30rem]"><DayChips value={mine} onChange={setMine} label={T.whichEvenings} /></div>
        </div>
      )}
      {sheetUi}
    </div>
  );
};

export default DateNight;
