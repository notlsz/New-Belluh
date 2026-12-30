// belluh.com/day: what day are you two on? (docs/day.md) One question anybody can answer, and the answer in a second. Then whether the other one says the same day, and who's
// coming to dinner on day 999,999. No account; what's sent is behind the link's #, sealed.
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
import { day } from '../lib/day/api';
import { cameByInvite } from '../lib/day/api';
import { calendar } from '../lib/day/ics';
import { cameWith, openBoth, openQuestion, ownLink, resultLink, sealBoth, type Both, type Invitation, type Question, type Why } from '../lib/day/link';
import { asked as askedAll, keepAsked, keepOwn, own as keptDay, type Asked } from '../lib/day/keep';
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

type Where = 'ask' | 'count' | 'two' | 'turn' | 'gap' | 'dinner' | 'guest' | 'gone';
const ON: Record<Where, Tone> = { ask: 'butter', count: 'sky', two: 'rose', turn: 'rose', gap: 'rose', dinner: 'mint', guest: 'lilac', gone: 'paper' };
/** How it came out, and which side of it is whoever's looking */
interface Out { both: Both; me: 0 | 1 | null; id: string; key: string; shut: string; new: boolean }

const Day: React.FC<{ onGetStarted: () => void; onLogin: () => void }> = ({ onGetStarted, onLogin }) => {
  const say = useSay(), { W, f, num, own, at, place, N } = say, post = usePost(say), top = useRef<HTMLElement>(null);
  const [where, setWhere] = useState<Where>('ask'), [d, setD] = useState(''), [w, setW] = useState<Why | null>(null), [still, setStill] = useState(false), [names, setNames] = useState<[string, string]>(['', '']), [q, setQ] = useState<Question | null>(null), [i, setI] = useState<Invitation | null>(null), [asked, setAsked] = useState<Asked | null>(null), [out, setOut] = useState<Out | null>(null), [note, setNote] = useState<string | null>(null), [from, setFrom] = useState(false), [ready, setReady] = useState(false);
  const n = useMemo(() => dayNumber(localDate(d)) ?? 1, [d]), to = (x: Where) => { setNote(null); setFrom(false); setWhere(x); top.current?.scrollIntoView({ block: 'start' }); };
  useEffect(() => {
    const came = cameWith(window.location.hash), two = openTwo(), had = keptDay(), waiting = askedAll()[0] ?? null; if (window.location.hash && came) window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    if (two) setNames([two.me, two.them]); if (had) { setD(had.d); setW(had.w); } if (waiting) { setAsked(waiting); if (!two) setNames([waiting.me, waiting.them]); }
    (async () => {
      if (came?.is === 'question') { setQ(came.q); setNames([came.q.to, came.q.from]); trackEvent('day_opened', { what: 'question' }); const r = await day.look(came.q.id), both = r.data?.said ? await openBoth(r.data.said, came.q.key) : null; if (both && r.data) { setOut({ both, me: null, id: came.q.id, key: came.q.key, shut: r.data.said, new: false }); setWhere('gap'); } else setWhere('turn'); }
      else if (came?.is === 'result') { const both = await openBoth(came.shut, came.key); if (both) { const mine = askedAll().find(x => x.id === came.id); if (mine) keepAsked({ ...mine, shut: came.shut, seen: true }); setAsked(mine ? { ...mine, shut: came.shut } : null); setOut({ both, me: mine ? 0 : null, id: came.id, key: came.key, shut: came.shut, new: true }); setWhere('gap'); } else setWhere('gone'); trackEvent('day_opened', { what: 'result' }); }
      else if (came?.is === 'invitation') { cameByInvite(); setI(came.i); setWhere('guest'); trackEvent('day_opened', { what: 'invitation' }); }
      else if (came?.is === 'own') { setD(came.d); setW(had?.d === came.d ? had.w : null); keepOwn({ d: came.d, w: null }); setWhere('count'); trackEvent('day_opened', { what: 'calendar' }); }
      else if (had) { setStill(false); setWhere('count'); }
      setReady(true);
    })();
  }, []);
  // Another of these links, opened over this one: only what's after the # is different, so the browser wouldn't load anything
  useEffect(() => { const on = () => { if (cameWith(window.location.hash)) window.location.reload(); }; window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  // Somebody's answer comes in while whoever asked is looking at anything of theirs
  useAnswer(asked && !asked.shut ? asked : null, (both, shut, settled) => { if (!asked) return; const x = { ...asked, shut }; keepAsked(x); setAsked(x); if (settled !== null) keepOwn({ d: (settled ? both.b : both.a).d, w: (settled ? both.b : both.a).w }); setOut({ both, me: 0, id: asked.id, key: asked.key, shut, new: true }); if (where === 'two' || where === 'count' || where === 'dinner') to('gap'); trackEvent('day_came', {}); });

  const start = () => { rememberCta('day'); if (hasSession()) window.location.assign('/'); else onGetStarted(); };
  const said = (day1: string, why: Why | null) => { setD(day1); setW(why); keepOwn({ d: day1, w: why }); setStill(false); trackEvent('day_said', { n: dayNumber(localDate(day1)) ?? 0, why: why ?? '' }); to('count'); };
  const answer = async (day1: string, why: Why | null) => {
    if (!q) return; const me = nameFrom(names[0]), a = await openQuestion(q); if (!a) { to('gone'); return; } const both: Both = { a, b: { n: me, d: day1, w: why } }, shut = await sealBoth(both, q.key);
    setD(day1); setW(why); keepOwn({ d: day1, w: why }); setTwo({ me, them: a.n }); setOut({ both, me: 1, id: q.id, key: q.key, shut, new: true }); trackEvent('day_answered', { same: a.d === day1, apart: saidOf(say, both).n }); to('gap'); await day.answer(q.id, shut);
  };
  const back = async () => { if (!out) return; const other = out.me === 1 ? out.both.a.n : out.both.b.n, how = await passOn(f(W.result, { a: out.both.a.n, x: say.long(localDate(out.both.a.d)!), b: out.both.b.n, y: say.long(localDate(out.both.b.d)!) }), resultLink(webOrigin(), at('/day'), out)); setNote(how === 'copied' ? f(W.copied, { name: other }) : how === 'shared' || how === null ? null : how); trackEvent('day_back', {}); };
  const settle = (side: 0 | 1) => { if (!out) return; const x = side ? out.both.b : out.both.a; void day.settle(out.id, side); setD(x.d); setW(x.w); keepOwn({ d: x.d, w: x.w }); setNames(out.me === 1 ? [out.both.b.n, out.both.a.n] : [out.both.a.n, out.both.b.n]); trackEvent('day_settled', { side }); setStill(false); to('count'); setNote(W.settled); };
  const pay = () => { if (!out) return; setTwo({ me: out.both.a.n, them: out.both.b.n }); trackEvent('day_paid', { n: saidOf(say, out.both).n }); window.location.assign(at('/kiss')); };
  const cal = () => { const { file } = calendar(localDate(d)!, { day: say.day, years: say.years, url: ownLink(webOrigin(), at('/day'), d) }), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([file], { type: 'text/calendar;charset=utf-8' })); a.download = 'belluh.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 8000); setNote(W.calSaid); trackEvent('day_calendar', {}); };
  const picture = () => post.go(`day-${n}`, `${say.day(n)}. ${f(W.left, { n: num(left(n)) })} ${webOrigin()}${at('/day')}`, async k => { const all = outlasted(n, place, N), last = all[all.length - 1]; return (await import('../lib/day/print')).countPicture({ ...k, day: say.day(n), left: f(W.left, { n: num(left(n)) }), than: last ? f(W.than, { thing: last.name }) : W.early, pics: all.map(t => t.pic), bg: TONES.sky.bg }); });
  const postGap = () => { if (!out) return; const t = saidOf(say, out.both), x = (s: Both['a']) => ({ name: s.n, date: say.long(localDate(s.d)!), why: s.w ? W.why[s.w] : '' }); void post.go('day-one', `${t.apart} ${t.under} ${webOrigin()}${at('/day')}`, async k => (await import('../lib/day/print')).gapPicture({ ...k, a: x(out.both.a), b: x(out.both.b), apart: t.apart, under: t.under, bg: [TONES.rose.bg, TONES.sky.bg] })); };

  const them = nameFrom(names[1]), tone = TONES[ON[where]].bg, line = note || post.note;
  return (
    <main ref={top} className="font-sans text-slate-900 bg-white [word-break:auto-phrase]" data-testid="day-page" data-ready={ready ? '' : undefined}>
      <section className="day" data-at={where} style={{ background: where === 'gap' ? `linear-gradient(90deg, ${TONES.rose.bg} 50%, ${TONES.sky.bg} 50%)` : tone }}>
        <div className="day-nav">{own ? <a href="/" className="word-mark" aria-label="Belluh"><span className="font-display">Belluh</span></a> : <SiteNav clear onHome={() => go('/')} onLogin={onLogin} onGetStarted={onGetStarted} />}</div>
        {where === 'ask' && <Start key="ask" say={say} head={W.ask} sub={W.askB} go={W.go} d={d} w={w} onSay={said}><p className="day-safe">{W.safe}</p></Start>}
        {where === 'count' && <Count key={`${d}-${still}`} say={say} n={n} still={still} onDone={() => setStill(true)}>
          {line && <p className="day-note" role="status" data-testid="day-note">{line}</p>}
          {!asked?.shut && !(out && out.new) && <button type="button" onClick={() => to('two')} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="day-same">{asked ? f(W.wait, { name: asked.them }) : them ? f(W.same, { name: them }) : W.sameNone}</button>}
          <button type="button" onClick={() => to('dinner')} className={`deck-btn w-full ${asked?.shut || out?.new ? 'bg-slate-900 text-white hover:bg-black' : 'bg-white text-slate-900 hover:bg-slate-50'}`} data-testid="day-last">{f(W.end, { last: say.last, weekday: say.week(lastDay(d)) })}</button>
          <div className="day-links"><button type="button" onClick={() => void picture()} className="word-link" data-testid="day-picture">{post.label}</button><button type="button" onClick={cal} className="word-link" data-testid="day-cal">{W.cal}</button><button type="button" onClick={start} className="word-link" data-testid="day-keep">{W.keep}</button><button type="button" onClick={() => to('ask')} className="word-link">{W.again}</button></div>
        </Count>}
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
      {own ? <OwnFoot own={own} page="/day" /> : <div className="far"><SiteFooter onTop={() => go('/')} onSection={id => go(['pricing', 'faq'].includes(id) ? `/#${id}` : `/inside#${id}`)} onGetStarted={onGetStarted} onLogin={onLogin} /></div>}
    </main>
  );
};
export default Day;
