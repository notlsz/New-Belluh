// belluh.com/day: what day are you two on? (docs/day.md) One question anybody can answer, and the answer in a second. Then whether the other one says the same day, a line from everybody
// who's ahead of them, and what else a number can do. No account; what's sent is behind the link's #, sealed.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import OwnFoot from '../components/OwnFoot';
import Start from '../components/day/Start';
import Count from '../components/day/Count';
import Ask, { useAnswer } from '../components/day/Ask';
import Gap, { saidOf } from '../components/day/Gap';
import { Guest1, lastDay, Ours } from '../components/day/Dinner';
import { useSay } from '../components/day/useSay';
import { usePost } from '../components/day/usePost';
import Title from '../components/front/Title';
import OurBook, { type Ours as OurOwn } from '../components/day/Book';
import Came from '../components/day/Came';
import Lock from '../components/day/Lock';
import Letter, { Received } from '../components/day/Letter';
import More from '../components/day/More';
import Here from '../components/day/Here';
import moreUi from '../i18n/ui/dayMore';
import bookUi from '../i18n/ui/dayBook';
import { useUi } from '../i18n';
import { cameByInvite, day, isPlace, place as places, type Place } from '../lib/day/api';
import { calendar, saveCalendar } from '../lib/day/ics';
import { cameWith, letters, openBoth, openQuestion, ownLink, resultLink, sealBoth, tableId, type Book, type Both, type Envelope, type Invitation, type List, type Question, type Why } from '../lib/day/link';
import { asked as askedAll, books, cameFrom, keepAsked, keepBook, keepCame, keepOwn, ourBook, own as keptDay, type Asked } from '../lib/day/keep';
import { outlasted } from '../lib/day/things';
import { dayNumber, localDate, TONES, type Tone } from '../lib/deck';
import { nameFrom } from '../lib/invite';
import { passOn } from '../lib/passOn';
import { webOrigin } from '../lib/address';
import { openTwo, setTwo } from '../lib/two';
import { left } from '../lib/day/count';
import { rememberCta, trackEvent } from '../services/analytics';
import { go } from '../lib/go';
import { hasSession } from '../site/routes';

type Where = 'ask' | 'count' | 'two' | 'turn' | 'gap' | 'dinner' | 'guest' | 'gone' | 'more' | 'all' | 'lock' | 'letter' | 'envelope' | 'book' | 'came';
const ON: Record<Where, Tone> = { ask: 'butter', count: 'sky', two: 'rose', turn: 'rose', gap: 'rose', dinner: 'mint', guest: 'lilac', gone: 'paper', more: 'sky', all: 'peach', lock: 'paper', letter: 'butter', envelope: 'rose', book: 'butter', came: 'mint' };
/** How it came out, and which side of it is whoever's looking */
interface Out { both: Both; me: 0 | 1 | null; id: string; key: string; shut: string; new: boolean }

/** Only for whoever opens it: a list from before there was the book, a screen in a room, and what's printed */
const Lists = React.lazy(() => import('../components/day/List')), Room = React.lazy(() => import('../components/day/Room')), Poster = React.lazy(() => import('../components/day/Poster')), Cards = React.lazy(() => import('../components/day/Cards'));

const Day: React.FC<{ onGetStarted: () => void; onLogin: () => void }> = ({ onGetStarted, onLogin }) => {
  const say = useSay(), { W, f, num, own, at, place, N } = say, M = useUi(moreUi), B = useUi(bookUi), post = usePost(say), top = useRef<HTMLElement>(null), [list, setList] = useState<List | null>(null), [env, setEnv] = useState<Envelope | null>(null), [tone, setTone] = useState<Tone>('sky'), [spot, setSpot] = useState<Place | null>(null), [print, setPrint] = useState(false), [ours, setOurs] = useState<OurOwn | null>(null), [theirs, setTheirs] = useState<Book | null>(null), [room, setRoom] = useState<Book | null>(null), [cards, setCards] = useState<Book | null>(null), wants = useRef(false);
  const [where, setWhere] = useState<Where>('ask'), [d, setD] = useState(''), [w, setW] = useState<Why | null>(null), [still, setStill] = useState(false), [names, setNames] = useState<[string, string]>(['', '']), [q, setQ] = useState<Question | null>(null), [i, setI] = useState<Invitation | null>(null), [asked, setAsked] = useState<Asked | null>(null), [out, setOut] = useState<Out | null>(null), [note, setNote] = useState<string | null>(null), [from, setFrom] = useState(false), [ready, setReady] = useState(false);
  const n = useMemo(() => dayNumber(localDate(d)) ?? 1, [d]), to = (x: Where) => { setNote(null); setFrom(false); setWhere(x); top.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => {
    const came = cameWith(window.location.hash), two = openTwo(), had = keptDay(), waiting = askedAll()[0] ?? null; setOurs(ourBook()); wants.current = new URLSearchParams(window.location.search).has('book'); if (window.location.hash && came) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    if (two) setNames([two.me, two.them]); if (had) { setD(had.d); setW(had.w); } if (waiting) { setAsked(waiting); if (!two) setNames([waiting.me, waiting.them]); }
    (async () => {
      if (came?.is === 'question') { setQ(came.q); setNames([came.q.to, came.q.from]); trackEvent('day_opened', { what: 'question' }); const r = await day.look(came.q.id), both = r.data?.said ? await openBoth(r.data.said, came.q.key) : null; if (both && r.data) { setOut({ both, me: null, id: came.q.id, key: came.q.key, shut: r.data.said, new: false }); setWhere('gap'); } else setWhere('turn'); }
      else if (came?.is === 'result') { const both = await openBoth(came.shut, came.key); if (both) { const mine = askedAll().find(x => x.id === came.id); if (mine) keepAsked({ ...mine, shut: came.shut, seen: true }); setAsked(mine ? { ...mine, shut: came.shut } : null); setOut({ both, me: mine ? 0 : null, id: came.id, key: came.key, shut: came.shut, new: true }); setWhere('gap'); } else setWhere('gone'); trackEvent('day_opened', { what: 'result' }); }
      else if (came?.is === 'invitation') { cameByInvite(); setI(came.i); setWhere('guest'); trackEvent('day_opened', { what: 'invitation' }); }
      else if (came?.is === 'own') { setD(came.d); setW(had?.d === came.d ? had.w : null); keepOwn({ d: came.d, w: null }); setWhere(came.lock ? 'lock' : 'count'); trackEvent('day_opened', { what: came.lock ? 'lock' : 'calendar' }); }
      else if (came?.is === 'list') { cameByInvite(); setList(came.l); setWhere('all'); trackEvent('day_opened', { what: 'list' }); }
      // The two of them's own, from their calendar or the other one's phone; the screen in a room; or somebody else's, to write in
      else if (came?.is === 'book') {
        const mine = books().find(x => x.id === came.b.id); if (came.room) { setTheirs(came.b); setRoom(came.b); setWhere('came'); }
        else if ((came.owner && await tableId(came.owner) === came.b.id) || mine?.owner) { const x: OurOwn = { ...came.b, mine: [], at: Date.now(), ...mine, owner: (mine?.owner ?? came.owner)! }; keepBook(x); setOurs(x); if (!had) { setD(x.d); keepOwn({ d: x.d, w: null }); } if (!two) setNames([x.a, x.b]); setWhere('book'); }
        else { cameByInvite(); setTheirs(came.b); setWhere('came'); } }
      else if (came?.is === 'letter') { setEnv(came.l); if (!two && !waiting) setNames([came.l.to, came.l.from]); setWhere('envelope'); }
      else if (had) { setStill(false); setWhere(wants.current ? 'book' : 'count'); }
      setReady(true);
    })();
    // From a poster (docs/day.md, "A place"): how it stands there. Looking says nothing about them.
    const from = new URLSearchParams(window.location.search).get('at'), before = cameFrom(), code = isPlace(from) ? from : before?.code ?? null;
    if (isPlace(from) && new URLSearchParams(window.location.search).has('poster')) { void places.see(from).then(r => { if (r.data) { setSpot(r.data); setPrint(true); } }); return; }
    if (code) void places.see(code).then(r => { if (!r.data) return; setSpot(r.data); keepCame({ code, name: r.data.name, mine: before?.code === code ? before.mine : letters(32), at: isPlace(from) ? Date.now() : before!.at }); });
  }, []);
  // Another of these links, opened over this one: only what's after the # is different, so the browser wouldn't load anything
  useEffect(() => { const on = () => { if (cameWith(window.location.hash)) window.location.reload(); }; window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  // Somebody's answer comes in while whoever asked is looking at anything of theirs
  useAnswer(asked && !asked.shut ? asked : null, (both, shut, settled) => { if (!asked) return; const x = { ...asked, shut }; keepAsked(x); setAsked(x); if (settled !== null) keepOwn({ d: (settled ? both.b : both.a).d, w: (settled ? both.b : both.a).w }); setOut({ both, me: 0, id: asked.id, key: asked.key, shut, new: true }); if (where === 'two' || where === 'count' || where === 'more' || where === 'dinner') to('gap'); trackEvent('day_came', {}); });

  const start = () => { rememberCta('day'); if (hasSession()) window.location.assign('/'); else onGetStarted(); };
  const said = (day1: string, why: Why | null) => { setD(day1); setW(why); keepOwn({ d: day1, w: why }); setStill(false); trackEvent('day_said', { n: dayNumber(localDate(day1)) ?? 0, why: why ?? '' }); to(wants.current ? 'book' : 'count'); wants.current = false; };
  const answer = async (day1: string, why: Why | null) => {
    if (!q) return; const me = nameFrom(names[0]), a = await openQuestion(q); if (!a) { to('gone'); return; } const both: Both = { a, b: { n: me, d: day1, w: why } }, shut = await sealBoth(both, q.key);
    setD(day1); setW(why); keepOwn({ d: day1, w: why }); setTwo({ me, them: a.n }); setOut({ both, me: 1, id: q.id, key: q.key, shut, new: true }); trackEvent('day_answered', { same: a.d === day1, apart: saidOf(say, both).n }); to('gap'); await day.answer(q.id, shut);
  };
  const back = async () => { if (!out) return; const other = out.me === 1 ? out.both.a.n : out.both.b.n, how = await passOn(f(W.result, { a: out.both.a.n, x: say.long(localDate(out.both.a.d)!), b: out.both.b.n, y: say.long(localDate(out.both.b.d)!) }), resultLink(webOrigin(), at('/day'), out)); setNote(how === 'copied' ? f(W.copied, { name: other }) : how === 'shared' || how === null ? null : how); trackEvent('day_back', {}); };
  const settle = (side: 0 | 1) => { if (!out) return; const x = side ? out.both.b : out.both.a; void day.settle(out.id, side); setD(x.d); setW(x.w); keepOwn({ d: x.d, w: x.w }); setNames(out.me === 1 ? [out.both.b.n, out.both.a.n] : [out.both.a.n, out.both.b.n]); trackEvent('day_settled', { side }); setStill(false); to('count'); setNote(W.settled); };
  const pay = () => { if (!out) return; setTwo({ me: out.both.a.n, them: out.both.b.n }); trackEvent('day_paid', { n: saidOf(say, out.both).n }); window.location.assign(at('/kiss')); };
  const cal = () => { saveCalendar(calendar(localDate(d)!, { big: say.big, url: ownLink(webOrigin(), at('/day'), d) }, new Date(), place).file); setNote(W.calSaid); trackEvent('day_calendar', {}); };
  const picture = () => post.go(`day-${n}`, `${say.day(n)}. ${f(W.left, { n: num(left(n)) })} ${webOrigin()}${at('/day')}`, async k => { const all = outlasted(n, place, N), last = all[all.length - 1]; return (await import('../lib/day/print')).countPicture({ ...k, day: say.day(n), left: f(W.left, { n: num(left(n)) }), than: last ? f(W.than, { thing: last.name }) : W.early, pics: all.map(t => t.pic), bg: TONES.sky.bg }); });
  const postGap = () => { if (!out) return; const t = saidOf(say, out.both), x = (s: Both['a']) => ({ name: s.n, date: say.long(localDate(s.d)!), why: s.w ? W.why[s.w] : '' }); void post.go('day-one', `${t.apart} ${t.under} ${webOrigin()}${at('/day')}`, async k => (await import('../lib/day/print')).gapPicture({ ...k, a: x(out.both.a), b: x(out.both.b), apart: t.apart, under: t.under, bg: [TONES.rose.bg, TONES.sky.bg] })); };

  const them = nameFrom(names[1]), bg = TONES[ON[where]].bg, line = note || post.note;
  if (cards) return <React.Suspense fallback={null}><Cards say={say} B={B} b={cards} onBack={() => setCards(null)} /></React.Suspense>;
  if (print && spot) return <React.Suspense fallback={null}><Poster say={say} M={M} spot={spot} /></React.Suspense>;
  return (
    <main ref={top} className="font-sans text-slate-900 bg-white [word-break:auto-phrase]" data-testid="day-page" data-ready={ready ? '' : undefined}>
      <section className="day" data-at={where} style={{ background: where === 'gap' ? `linear-gradient(90deg, ${TONES.rose.bg} 50%, ${TONES.sky.bg} 50%)` : where === 'lock' ? TONES[tone].soft : bg }}>
        <div className="day-nav">{own ? <a href="/" className="word-mark" aria-label="Belluh"><span className="font-display">Belluh</span></a> : <SiteNav clear onHome={() => go('/')} onLogin={onLogin} onGetStarted={onGetStarted} />}</div>
        {where === 'ask' && <Start key="ask" say={say} head={W.ask} sub={W.askB} go={W.go} d={d} w={w} onSay={said}><p className="day-safe">{W.safe}</p></Start>}
        {where === 'count' && <Count key={`${d}-${still}`} say={say} n={n} still={still} onDone={() => setStill(true)}>
          {line && <p className="day-note" role="status" data-testid="day-note">{line}</p>}
          {spot && spot.left > 0 ? <Here say={say} M={M} spot={spot} setSpot={setSpot} d={d} onTake={start}><button type="button" onClick={() => to('two')} className="word-link" data-testid="day-same">{asked && !asked.shut ? f(W.wait, { name: asked.them }) : them ? f(W.same, { name: them }) : W.sameNone}</button></Here> : <>
            {!asked?.shut && !(out && out.new) && <button type="button" onClick={() => to('two')} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="day-same">{asked ? f(W.wait, { name: asked.them }) : them ? f(W.same, { name: them }) : W.sameNone}</button>}
            <button type="button" onClick={() => to('book')} className={`deck-btn w-full ${asked?.shut || out?.new ? 'bg-slate-900 text-white hover:bg-black' : 'bg-white text-slate-900 hover:bg-slate-50'}`} data-testid="day-who">{B.ahead}</button></>}
          <div className="day-links"><button type="button" onClick={() => void picture()} className="word-link" data-testid="day-picture">{post.label}</button><button type="button" onClick={() => to('more')} className="word-link" data-testid="day-more">{M.more}</button></div>
        </Count>}
        {where === 'more' && <More say={say} M={M} d={d} n={n} note={line} onLetter={() => to('letter')} onLock={() => to('lock')} onCal={cal} onLast={() => to('dinner')} onKeep={start} onAgain={() => to('ask')} onBack={() => to('count')} />}
        {where === 'book' && <OurBook say={say} M={M} B={B} d={d} names={names} setNames={setNames} post={post} ours={ours} onOurs={setOurs} onKeep={start} onRoom={setRoom} onCards={setCards} onBack={() => to('count')} />}
        {where === 'came' && theirs && <Came key={theirs.id} say={say} M={M} B={B} b={theirs} was={d && names[0] && names[1] ? { a: nameFrom(names[0]), b: nameFrom(names[1]), d } : null} onMine={(x, two) => { setD(x); setW(null); setNames(two); setTwo({ me: two[0], them: two[1] }); setStill(false); if (keptDay()?.d !== x) keepOwn({ d: x, w: null }); }} onYours={() => { trackEvent('day_from_guest', { to: 'book' }); if (d) to('book'); else { wants.current = true; to('ask'); } }} />}
        {where === 'all' && <React.Suspense fallback={null}><Lists say={say} M={M} came={list} d={d} names={names} post={post} onDay={(x, two) => { setD(x); setW(null); setNames(two); setStill(false); if (keptDay()?.d !== x) keepOwn({ d: x, w: null }); }} onBack={() => to(d ? 'count' : 'ask')} /></React.Suspense>}
        {where === 'lock' && <Lock say={say} M={M} d={d} tone={tone} onTone={setTone} post={post} onBack={() => to('count')} />}
        {where === 'letter' && <Letter say={say} M={M} d={d} names={names} setNames={setNames} country={place ?? 'US'} onBack={() => to('count')} />}
        {where === 'envelope' && env && <Received say={say} M={M} e={env} onReply={() => to(d ? 'letter' : 'ask')} onGone={() => to('gone')} />}
        {where === 'two' && <Ask say={say} d={d} w={w} names={names} setNames={setNames} asked={asked && !asked.shut ? asked : null} onAsked={setAsked} onBack={() => to('count')} />}
        {where === 'turn' && q && <Start key="turn" say={say} of={q.from} me={names[0]} setMe={q.to ? undefined : v => setNames([v, names[1]])} head={f(W.turn, { name: q.from })} sub={W.turnB} go={W.go} d="" w={null} onSay={(x, y) => void answer(x, y)}><p className="day-safe">{W.sealed}</p></Start>}
        {where === 'gap' && out && <Gap key={out.shut} say={say} both={out.both} still={!out.new}>{() => <>
          {line && <p className="day-note" role="status" data-testid="day-note">{line}</p>}
          {from ? <><p className="day-from font-display">{W.from}</p><div className="grid w-full grid-cols-2 gap-2.5">{([0, 1] as const).map(s => <button key={s} type="button" onClick={() => settle(s)} className="deck-btn bg-white text-slate-900 hover:bg-slate-50" data-testid={`day-from-${s}`}>{say.long(localDate((s ? out.both.b : out.both.a).d)!)}</button>)}</div></> : <>
            <div className="grid w-full grid-cols-2 gap-2.5">{out.me === 1 ? <button type="button" onClick={() => void back()} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="day-back">{f(W.back, { name: out.both.a.n })}</button> : saidOf(say, out.both).n ? <button type="button" onClick={pay} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="day-pay">{W.pay}</button> : <button type="button" onClick={() => settle(0)} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="day-on">{W.go}</button>}
              <button type="button" disabled={post.busy} onClick={postGap} className="deck-btn bg-white text-slate-900 hover:bg-slate-50" data-testid="day-post">{post.label}</button></div>
            <div className="day-links">{out.me === 1 && saidOf(say, out.both).n > 0 && <button type="button" onClick={pay} className="word-link" data-testid="day-pay">{W.pay}</button>}{saidOf(say, out.both).n > 0 ? <button type="button" onClick={() => setFrom(true)} className="word-link" data-testid="day-from">{W.from}</button> : out.me === 1 && <button type="button" onClick={() => settle(1)} className="word-link" data-testid="day-on">{W.go}</button>}</div></>}
        </>}</Gap>}
        {where === 'dinner' && <Ours say={say} d={d} names={names} setNames={setNames} post={post} onBack={() => to('count')} h1 />}
        {where === 'guest' && i && <Guest1 say={say} i={i} onOwn={() => { trackEvent('day_from_guest', {}); to(d ? 'count' : 'ask'); }} />}
        {where === 'gone' && <div className="day-in"><div className="day-top"><Title first>{W.gone}</Title></div><div className="day-mid" /><div className="day-low"><button type="button" onClick={() => to('ask')} className="deck-btn w-full bg-slate-900 text-white hover:bg-black">{W.ask}</button></div></div>}
      </section>
      {room && <React.Suspense fallback={null}><Room say={say} B={B} b={room} onClose={() => setRoom(null)} /></React.Suspense>}
      {own ? <OwnFoot own={own} page="/day" /> : <div className="far"><SiteFooter onTop={() => go('/')} onSection={id => go(['pricing', 'faq'].includes(id) ? `/#${id}` : `/inside#${id}`)} onGetStarted={onGetStarted} onLogin={onLogin} /></div>}
    </main>
  );
};
export default Day;
