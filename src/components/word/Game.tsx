// One game of Don't say it from curtain to midnight (docs/dont-say-it.md), whoever keeps its score: a link, one phone in the middle, or Belluh. For two
// it's a screen split between them, for more a stripe for everybody.
import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/word';
import Phrased from '../Phrased';
import DragonflyMark from '../DragonflyMark';
import Curtain from './Curtain';
import Over, { newYear } from './Over';
import { Stripes, stripeOf, Two, type Side } from './Board';
import { Clock, Last, Top } from './Said';
import { Ask, BIG, Caught, DARK, One, Quote, useHour, useSep, WHITE } from './Slips';
import { useHome } from './useHome';
import { usePost } from './usePost';
import type { Store } from './useLink';
import { buzz } from '../../lib/buzz';
import { nameFrom } from '../../lib/invite';
import { go } from '../../lib/go';
import { colorOf, endOf, plus, wordOf, type Entry } from '../../lib/word/day';
import { useList } from '../../lib/word/list';
import { apart, counts, dayNow, inOn, lastDay, otherOf, owed, ranked, said, seatOf, SEATS, type Seat, type Slip, type Table } from '../../lib/word/table';
import { keepShown, shown } from '../../lib/word/keep';
import { trackEvent } from '../../services/analytics';

const BigScreen = React.lazy(() => import('./Big')), Pay = React.lazy(() => import('../kiss/Pay'));
export const Mark: React.FC<{ light?: boolean }> = ({ light }) => <button type="button" onClick={() => go('/')} className="word-mark" aria-label="Belluh"><DragonflyMark size={22} rippleOnMount={false} className={light ? 'mark-light' : 'mark-ink'} /><span className="font-display">Belluh</span></button>;

export interface GameProps {
  store: Store; onClose?: () => void; /** For whoever came by a link and has never heard of Belluh */ mark?: boolean; /** Sends the link again, or to one more */ onBring?: () => Promise<string | null>; url?: string | null; keep?: { onKeep: () => void } | null;
  /** In Belluh the two have the colors they wear, and each the word of their own day and language, and maybe one of their own that's banned */ colors?: [string, string]; own?: (n: number) => { word?: string; ban?: string | null }; /** Under the bait */ extra?: React.ReactNode; note?: React.ReactNode; /** On this side, while there's nothing on it */ mine?: React.ReactNode; onLines?: () => void; /** In Belluh a kiss is kept, too: it's paid there */ onPay?: () => void;
  /** Somebody who isn't at the table yet: what's on the curtain, and what happens when it's pulled */ intro?: { title: string; whole?: string[]; body: string; /** Has to say who they are */ ask?: boolean; go: string; onIn: (name: string) => void } | null;
}
const Game: React.FC<GameProps> = ({ store, onClose, mark, onBring, url, keep, colors, own, extra, note, mine, onLines, onPay, intro }) => {
  const T = useUi(words), { f, date } = useI18n(), { costOf } = useHome(T), hour = useHour(), sep = useSep(), post = usePost(), t = store.table!, list = useList(t.list), [, tick] = useState(0), again = () => tick(n => n + 1), acts = store.acts;
  const [pop, setPop] = useState(false), [ask, setAsk] = useState<{ k: Promise<string | 'early' | null>; who: number } | null>(null), [one, setOne] = useState<string | null>(null), [sheet, setSheet] = useState(false), [big, setBig] = useState(false), [say, setSay] = useState<string | null>(null), [name, setName] = useState(''), [paying, setPaying] = useState<[string[], string[]] | null>(null), [sure, setSure] = useState(false), last = useRef<string | null>(null);
  const day = dayNow(t, store.now()), me = seatOf(t, t.me), them = t.two ? otherOf(t) : undefined, looked = !!day && inOn(me, day, t.tz), prev = day ? lastDay(t, day) : null, past = prev && !shown(`over:${store.id}:${prev}`) ? prev : null, end = endOf(day ?? plus(t.from, -1), t.tz), entry: Entry | null = day && list ? wordOf(list, day) : null;
  const here = store.id === 'here', cost = costOf(t), pic = cost[0], names = apart(t.seats.map(s => s.name)), called = (n: number) => names[t.seats.findIndex(s => s.n === n)] ?? '?';
  // Nobody has to reload at midnight
  useEffect(() => { const left = end - store.now(); if (left > 0 && left < 2 ** 31) { const x = window.setTimeout(again, left + 60); return () => clearTimeout(x); } }, [end]);
  useEffect(() => { if (!say) return; const x = window.setTimeout(() => setSay(null), 5200); return () => clearTimeout(x); }, [say]);
  // On this phone somebody finds out that they were heard, once
  const hit = here || !looked ? undefined : t.slips.find(s => s.who === t.me && s.by !== t.me && s.plea === null && s.day === day && !shown(`caught:${store.id}:${s.k}`));
  const answer = (k: string, fair: boolean) => { keepShown(`caught:${store.id}:${k}`); void acts.plea(k, fair ? 'fair' : 'not'); again(); };
  const slip = (who: number, banned?: string) => {
    const seat = seatOf(t, who); if (!day || !seat) return; if (!here && !inOn(seat, day, t.tz)) { setSay(f(seat.looked ? T.notYet : T.waits, { name: seat.name })); return; }
    buzz([12, 30, 22]); trackEvent('word_said', { two: t.two, self: who === t.me }); const k = acts.slip(who, banned); setAsk({ k, who }); void k.then(r => { if (r && r !== 'early') { last.current = r; return; } setAsk(null); setSay(r === 'early' ? f(T.notYet, { name: seat.name }) : T.failed); });
  };
  /** Said once: what a tap on one of them is for */
  const tip = () => { if (t.two && !shown('tip:paid')) { keepShown('tip:paid'); window.setTimeout(() => setSay(T.paid), 900); } };
  const kept = async (line: string | null) => { const a = ask; setAsk(null); tip(); if (!a || !line) return; const k = await a.k; if (k && k !== 'early') void acts.quote(k, line); };
  const undo = async () => { const a = ask; setAsk(null); const k = a ? await a.k : null; if (k && k !== 'early') void acts.plea(k, 'not'); };
  const bring = async () => { if (!onBring) return; const n = await onBring(); if (n) setSay(n); };
  /** The word it was about: a day's, or the one that was banned */
  const wordOfSlip = (s: Slip) => s.word ?? own?.(s.who).word ?? (list ? wordOf(list, s.day)[0] : ''), sideColor = (n: number) => (t.two ? (n === t.me ? colors?.[0] : colors?.[1]) ?? stripeOf(n === 1 ? 1 : 3) : stripeOf(n, day ? colorOf(day) : undefined)), todays = day ? t.slips.filter(s => s.day === day && counts(s)) : [];
  const leave = async () => { if (!sure) { setSure(true); return; } setSheet(false); setSure(false); await acts.rise?.(t.me); if (onClose) onClose(); else go('/word'); };
  const owing = one ? t.slips.find(s => s.k === one) : null, close = onClose && <button type="button" onClick={onClose} aria-label={T.close} className="word-close"><X size={23} /></button>;

  const guest = nameFrom(name), dare = intro && <Curtain key="dare" stuck={intro.ask && !guest} onOpen={() => { setPop(true); intro.onIn(guest); setName(''); }} foot={o => <><button type="button" onClick={o} disabled={intro.ask && !guest} className="deck-btn w-full bg-white text-slate-900 hover:bg-slate-100" data-testid="im-in">{intro.go}</button>{!t.two && <button type="button" onClick={() => setBig(true)} className="deck-btn w-full mt-2.5 text-white hover:opacity-70 max-lg:!hidden" data-testid="big-screen">{T.big}</button>}</>}>
    {mark && <Mark light />}<h1 className={`${BIG} word-cover is-dare`}><Phrased text={intro.title} whole={intro.whole} /></h1><p className="curtain-sub">{intro.body}</p>
    {intro.ask && <label className="w-full max-w-[21rem] mt-7"><span className="sr-only">{T.yourName}</span><input value={name} onChange={e => setName(e.target.value)} maxLength={24} autoComplete="given-name" placeholder={T.yourName} className="word-field font-display text-center" data-testid="guest" /></label>}
  </Curtain>, screen = big && <React.Suspense fallback={null}><BigScreen table={{ ...t, seats: t.seats.map(s => ({ ...s, name: called(s.n) })) } as Table} day={day} entry={entry} pic={pic} url={url ?? null} now={store.now} onClose={() => setBig(false)} /></React.Suspense>;
  if (!day) return (
    <div className="word-room" style={{ background: colorOf(t.from) }} data-testid="soon">{mark && <Mark />}{close}
      <div className="word-mid"><h1 className={`${BIG} text-[clamp(2.4rem,11vw,5rem)]`}><Phrased text={f(T.soon, { date: date(new Date(`${t.from}T12:00:00`), { month: 'long', day: 'numeric' }) })} /></h1><p className="word-sub">{T.soonB}</p><div className="soon-names">{t.seats.map(s => <span key={s.n} className="font-display" style={{ background: stripeOf(s.n) }}>{called(s.n)}</span>)}</div></div>
      <div className="word-do">{say && <p className="word-say" role="status">{say}</p>}{onBring && <button type="button" onClick={() => void bring()} className={DARK} data-testid="bring">{T.bring}</button>}{keep !== undefined || !onClose ? null : <button type="button" onClick={onClose} className={WHITE}>{T.done}</button>}</div>{dare}{screen}
    </div>
  );
  if (past && list) return <Over table={t} day={past} word={wordOf(list, past)[0]} pic={pic} keep={keep} onNext={() => { keepShown(`over:${store.id}:${past}`); again(); }} />;
  if (!entry) return <div className="word-room" style={{ background: colorOf(day) }}>{close}</div>;

  const theirs: Seat | undefined = them, seated = !!theirs && (here || inOn(theirs, day, t.tz)), open = () => { setPop(true); void acts.look(); trackEvent('word_seen', { two: t.two }); };
  const sideOf = (s: Seat): Side => { const x = own?.(s.n), all = said(t, s.n), now = all.filter(y => y.day === day || (own && y.at > store.now() - 20 * 3_600_000)); return { seat: { ...s, name: called(s.n) }, color: sideColor(s.n), word: x?.word ?? entry[0], ban: x?.ban, owed: all.filter(owed), last: now[now.length - 1] ?? null, lastWord: now.length ? wordOfSlip(now[now.length - 1]) : undefined }; };
  const foot = <div className="word-foot"><button type="button" onClick={() => (onLines ? onLines() : setSheet(true))} data-testid="day-sheet">{onLines ? T.lines : T.today}</button><button type="button" onClick={() => void post.go({ day, word: entry[0], pic, rows: ranked(t, day).map(r => ({ name: called(r.seat.n), n: r.n })) })} disabled={post.busy} data-testid="post">{post.busy ? T.posting : post.note ?? T.post}</button></div>;
  const status = <>{extra}<Clock end={end} now={store.now} onOver={again} className="word-clock" /></>;
  return (
    <div className="word-room is-board" style={{ background: t.two ? undefined : colorOf(day) }} data-testid="game" data-at={looked ? 'on' : 'curtain'} data-day={day}>
      {t.two && me && theirs ? <Two me={sideOf(me)} them={sideOf(theirs)} line={entry[1]} bait={t.me % 2 ? entry[2] : entry[3]} pic={pic} pop={pop} foot={foot} mine={mine} wait={!seated} both={here} onSlip={slip} onOpen={setOne} onPay={pic !== '💋' ? undefined : onPay ?? (() => { const of = (n: number) => said(t, n).filter(owed).sort((a, b) => a.at - b.at).map(s => s.k); setPaying([of(t.me), of(theirs.n)]); })}
        note={note ?? (seated ? <p>{f(T.from, { name: theirs.name })}</p> : <><p>{f(theirs.looked ? T.notYet : T.waits, { name: theirs.name })}</p>{onBring && <button type="button" onClick={() => void bring()} data-testid="resend">{T.again}</button>}</>)}>{status}</Two> : (
        <div className="many" data-testid="many"><Top word={entry[0]} line={entry[1]} bait={t.me % 2 ? entry[2] : entry[3]} pop={pop}>{status}</Top>
          <p className="many-tap">{T.tapWho}</p><div className="many-rows"><Stripes rows={ranked(t, day).map(r => ({ ...r, seat: { ...r.seat, name: called(r.seat.n) } }))} me={t.me} pic={pic} bg={colorOf(day)} onTap={slip} late={s => !here && !inOn(s, day, t.tz)} /></div>
          <div className="many-do">{here ? <form onSubmit={e => { e.preventDefault(); const n = nameFrom(name); if (n) { acts.add?.(n); setName(''); } }}><input value={name} onChange={e => setName(e.target.value)} maxLength={24} placeholder={T.add} aria-label={T.add} className="word-field font-display" data-testid="add-name" />{nameFrom(name) && t.seats.length < SEATS && <button type="submit" className="deck-btn px-6 bg-slate-900 text-white">{T.start}</button>}</form> : onBring && <button type="button" onClick={() => void bring()} className={DARK} data-testid="bring">{T.bring}</button>}<button type="button" onClick={() => setBig(true)} className={`${WHITE} max-md:hidden`} data-testid="big-screen">{T.big}</button></div>{foot}</div>
      )}
      {mark && <Mark />}{close}
      {say && <p className="word-say is-over" role="status" data-testid="say">{say}</p>}
      {!looked && dare}{!looked && !dare && <Curtain onOpen={open} foot={o => <button type="button" onClick={o} className="deck-btn w-full bg-white text-slate-900 hover:bg-slate-100" data-testid="show">{T.show}</button>}><h1 className={`${BIG} word-cover`}><Phrased text={T.cover} /></h1><p className="curtain-sub">{T.coverB}</p>{close}</Curtain>}
      {ask && <Ask title={ask.who === t.me && !here ? T.whatMe : f(T.what, { name: called(ask.who) })} bg={sideColor(ask.who)} onKeep={l => void kept(l)} onSkip={() => void kept(null)} onUndo={() => void undo()} />}
      {hit && !ask && <Caught slip={hit} word={wordOfSlip(hit)} by={called(hit.by)} tz={t.tz} pic={pic} owe={t.two ? f(T.owe, { name: called(hit.by), cost: cost[1] }) : f(T.oweAll, { cost: cost[1] })} onFair={() => answer(hit.k, true)} onNot={() => answer(hit.k, false)} />}
      {owing && <One slip={owing} word={wordOfSlip(owing)} who={called(owing.who)} by={called(owing.by)} tz={t.tz} pic={pic} owes={T.owe && t.two ? f(T.owes, { name: called(owing.who), other: called(t.seats.find(s => s.n !== owing.who)?.n ?? 0) }) : ''} bg={sideColor(owing.who)} mine={owing.who === t.me || here} heard={owing.by === t.me} onPaid={() => { setOne(null); void acts.plea(owing.k, 'paid'); }} onNot={() => { setOne(null); void acts.plea(owing.k, 'not'); }} onClose={() => setOne(null)} />}
      {sheet && <div role="dialog" aria-modal="true" aria-label={T.today} data-app data-testid="sheet" className="word-over is-scroll" style={{ background: colorOf(day) }}><button type="button" onClick={() => { setSheet(false); setSure(false); }} aria-label={T.close} className="word-close"><X size={23} /></button>
        <div className="word-sheet"><h2 className={`${BIG} text-[clamp(2.2rem,10vw,3.8rem)]`}>{todays.length ? T.today : T.none}</h2>
          <ul className="word-lines">{[...todays].reverse().map(s => <li key={s.k}><button type="button" onClick={() => { setSheet(false); setOne(s.k); }} data-testid="line-of-day"><span className="font-display"><Quote text={s.quote} word={wordOfSlip(s)} /></span><span className="word-who">{called(s.who)}{sep}{hour(s.at, t.tz)}{s.plea === 'paid' ? `${sep}${T.settled}` : ''}</span></button></li>)}</ul>
          {t.two && <h3 className="mt-10 font-display text-[1.7rem]">{T.rulesT}</h3>}<ul className={`word-rules ${t.two ? '' : '!mt-10'}`}>{(t.two ? T.rules : T.rules.slice(0, 3)).map(r => <li key={r}>{r}</li>)}</ul>
          {keep && t.two && <div className="mt-11"><h3 className="font-display text-[1.7rem] leading-[1.1]">{T.keepT}</h3><p className="mt-2 text-[17px] leading-snug">{T.keepB}</p><button type="button" onClick={keep.onKeep} className={`${DARK} mt-4`} data-testid="sheet-keep">{T.keepGo}</button></div>}
          <div className="mt-8 grid gap-2.5">{onBring && <button type="button" onClick={() => void bring()} className={WHITE} data-testid="sheet-bring">{t.two ? T.again : T.bring}</button>}{mark && <button type="button" onClick={() => go('/word#new')} className={WHITE} data-testid="sheet-play">{T.play}</button>}{acts.rise && <button type="button" onClick={() => void leave()} className="h-12 px-4 text-[15.5px] font-semibold hover:opacity-65" data-testid="leave">{sure ? T.sure : t.own ? T.end : T.leave}</button>}</div></div></div>}
      {paying && me && theirs && <React.Suspense fallback={null}><Pay colors={[sideColor(t.me), sideColor(theirs.n)]} names={[called(t.me), called(theirs.n)]} owed={paying} onPaid={ids => ids.forEach(k => void acts.plea(k, 'paid'))} onClose={() => setPaying(null)} /></React.Suspense>}
      {newYear(day) && looked && !big && <Last end={end} now={store.now} />}
      {screen}
      <span className="sr-only" aria-live="polite">{ranked(t, day).map(r => `${called(r.seat.n)} ${r.n}`).join(', ')}</span>
    </div>
  );
};
export default Game;
