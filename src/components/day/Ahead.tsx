// Their day, opened from the number on Home (docs/day.md): what they've outlasted, the days ahead with everything that can be on one, and who's coming on the last. Bella does what's asked
// of her here the way she does anything: she looks, shows it, and nothing is booked, ordered or paid before a yes.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Count from './Count';
import DateField from './DateField';
import Start from './Start';
import { lastDay, Ours, type Keeps } from './Dinner';
import OurBook, { type Ours as OurOwn } from './Book';
import Lock from './Lock';
import Letter, { Outside, Received } from './Letter';
import More from './More';
import { useSay } from './useSay';
import { usePost } from './usePost';
import Title from '../front/Title';
import { Big } from '../../lib/emoji3d';
import aheadUi from '../../i18n/ui/dayAhead';
import daysUi from '../../i18n/ui/days';
import deckUi from '../../i18n/ui/deck';
import moreUi from '../../i18n/ui/dayMore';
import ourUi from '../../i18n/ui/ourDays';
import bookUi from '../../i18n/ui/dayBook';
import everUi from '../../i18n/ui/ever';
import { useUi } from '../../i18n';
import { ahead, canBe, left } from '../../lib/day/count';
import { calendar, saveCalendar } from '../../lib/day/ics';
import { ownLink, type Book } from '../../lib/day/link';
import { dropLetter } from '../../lib/day/keep';
import type { Kept } from '../../services/together';
import { until } from '../../lib/day/letter';
import { envelopeOf, ourLetters, type Ours as Mail } from '../../services/together';
import { outlasted } from '../../lib/day/things';
import { dateKey, dayNumber, localDate, TONES, type Tone } from '../../lib/deck';
import { ems } from '../../lib/ems';
import { webOrigin } from '../../lib/address';
import { belluhAgent } from '../../services/belluhAgent';
import { trackEvent } from '../../services/analytics';

/** Something that's on already, on a date */
export interface On { id: string; date: string; title: string; when: string; open: () => void }
interface Ahead { key: string; name: string; on: Date }
const TONE: Tone[] = ['butter', 'rose', 'mint', 'lilac', 'peach'], THINGS = ['dinner', 'trip', 'flowers', 'gift', 'fun'] as const, PICS = { dinner: '🍽️', trip: '🧳', flowers: '💐', gift: '🎁', fun: '🎟️' };

/** Their letters to each other, once both are in Belluh: what waits, and to look again when one has been sealed, opened or taken back */
export interface Letters { all: Mail[]; changed: () => void }
const Room = React.lazy(() => import('./Room')), Cards = React.lazy(() => import('./Cards'));
const AheadDay: React.FC<{ me: string; them: string | null; one: Date | null; on: On[]; table: Keeps; onDayOne: (v: string) => Promise<boolean>; onAsk: (text: string) => void; onClose: () => void; first?: 'coming' | 'letter' | 'book' | { letter: string } | { line: number }; letters?: Letters | null; /** The book everybody has written them a line in, on both their phones */ book: { kept: Kept | null; keep: (b: Kept) => Promise<void>; again: () => Promise<void> }; /** What keeping it until then costs, where it can be bought */ ever?: { price: string; buy: () => void } | null }> = ({ me, them, one, on, table, onDayOne, onAsk, onClose, first, letters, book, ever }) => {
  const say = useSay(), { W, N, f, num, tag, lang, place, date } = say, A = useUi(aheadUi), E = useUi(everUi), M = useUi(moreUi), B = useUi(bookUi), O = useUi(ourUi), T = useUi(deckUi), NAMES = useUi(daysUi) as Record<string, string>, post = usePost(say), box = useRef<HTMLDivElement>(null), [at, setAt] = useState<'count' | 'coming' | 'last' | 'start' | 'change' | 'more' | 'book' | 'lock' | 'letter' | 'envelope'>(typeof first === 'object' ? ('letter' in first ? 'envelope' : 'book') : one ? first ?? 'count' : 'start'), [d, setD] = useState(one ? dateKey(one) : ''), [more, setMore] = useState<Ahead[]>([]), [pick, setPick] = useState(0), [names, setNames] = useState<[string, string]>([me, them ?? '']), [note, setNote] = useState<string | null>(null), [busy, setBusy] = useState(false), [still, setStill] = useState(false), [tone, setTone] = useState<Tone>('sky'), [mail, setMail] = useState<Mail | null>(() => (typeof first === 'object' && 'letter' in first ? letters?.all.find(l => l.id === first.letter) ?? null : null)), [only, setOnly] = useState<{ on: string; name: string } | undefined>(undefined), [room, setRoom] = useState<Book | null>(null), [cards, setCards] = useState<Book | null>(null);
  const start = canBe(d) ? localDate(d)! : null, n = dayNumber(start) ?? 1, go = (x: typeof at) => { setNote(null); setAt(x); box.current?.scrollTo({ top: 0 }); };
  useEffect(() => { const was = document.activeElement as HTMLElement | null; box.current?.focus(); document.body.style.overflow = 'hidden'; const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', key); was?.focus?.(); }; }, []);
  // What isn't one of their own numbers comes from the server: a birthday they've told her, a day couples there keep
  useEffect(() => { let off = false; belluhAgent.ideas().then(r => { if (off || !r?.days) return; setMore(r.days.flatMap(x => { const on = localDate(x.on); return on ? [{ key: x.on, on, name: x.kind === 'occasion' ? x.label : lang !== 'en' && x.local ? x.local : NAMES[x.name] ?? x.name }] : []; })); }).catch(() => {}); return () => { off = true; }; }, [lang]);
  const days = useMemo(() => { const own = start ? ahead(start, new Date(), 3, place).map(x => ({ key: dateKey(x.on), on: x.on, name: say.big(x) })) : [], taken = new Set(own.map(x => x.key)); const near = [...own, ...more.filter(x => !taken.has(x.key))].sort((a, b) => +a.on - +b.on).slice(0, 7), there = new Set(near.map(x => x.key)), waiting = [...new Map((letters?.all ?? []).filter(l => !l.read && until(l.on) > 0 && !there.has(l.on)).map(l => [l.on, l])).values()].map(l => ({ key: l.on, on: localDate(l.on)!, name: say.day(l.day) })); return [...near, ...waiting].sort((a, b) => +a.on - +b.on).map(x => ({ ...x, name: x.name.charAt(0).toLocaleUpperCase(tag) + x.name.slice(1) })); }, [d, more, say, tag, letters?.all]);
  const x = days[Math.min(pick, days.length - 1)], away = (to: Date) => { const k = Math.round((Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) / 86_400_000); try { const s = new Intl.RelativeTimeFormat(tag, { numeric: 'auto' }).format(k, 'day'); return s.charAt(0).toLocaleUpperCase(tag) + s.slice(1); } catch { return ''; } };
  const ask = (what: typeof THINGS[number] | 'all') => { if (!x) return; const how = what === 'all' ? A.askAll : what === 'dinner' ? A.askDinner : what === 'trip' ? A.askTrip : what === 'fun' ? A.askFun : them ? f(what === 'flowers' ? A.askFlowers : A.askGift, { name: them }) : `${A[what]}.`; trackEvent('day_ask', { what }); onClose(); onAsk(`${x.name}, ${say.full(x.on)}. ${how}`); };
  const save = async (v: string) => { setBusy(true); const ok = await onDayOne(v); setBusy(false); if (!ok) { setNote(W.trouble); return; } setD(v); setStill(false); trackEvent('day_said', { n: dayNumber(localDate(v)) ?? 0, from: 'home' }); go('count'); };
  const cal = () => { if (!start) return; saveCalendar(calendar(start, { big: say.big, url: ownLink(webOrigin(), say.at('/day'), d) }, new Date(), place).file); setNote(W.calSaid); trackEvent('day_calendar', { from: 'home' }); };
  const picture = () => post.go(`day-${n}`, `${say.day(n)}. ${f(W.left, { n: num(left(n)) })} ${webOrigin()}${say.at('/day')}`, async k => { const all = outlasted(n, place, N), last = all[all.length - 1]; return (await import('../../lib/day/print')).countPicture({ ...k, day: say.day(n), left: f(W.left, { n: num(left(n)) }), than: last ? f(W.than, { thing: last.name }) : W.early, pics: all.map(t => t.pic), bg: TONES.sky.bg }); });
  const floor: Tone = at === 'count' || at === 'more' ? 'sky' : at === 'last' ? 'mint' : at === 'coming' ? TONE[pick % TONE.length] : at === 'book' ? 'butter' : at === 'envelope' ? 'rose' : at === 'lock' ? tone : 'butter', line = note || post.note, here = x ? on.filter(o => o.date === x.key) : [], waits = x ? (letters?.all ?? []).filter(l => l.on === x.key && !l.read) : [], env = mail && envelopeOf(mail, me, them ?? '');
  const ours = useMemo<OurOwn | null>(() => (book.kept ? { ...book.kept, a: names[0], b: names[1], mine: [], at: 0 } : null), [book.kept, names]);
  const inside = letters && them ? { keep: async (e: { id: string; mine: string; key: string; day: number }) => { const ok = await ourLetters.keep(e); if (ok) letters.changed(); return ok; }, hold: f(O.hold, { name: them }), sent: f(O.inside, { name: them }), done: T.gotIt } : undefined;
  const take = async () => { if (!mail) return; if (!(await ourLetters.take(mail.id))) { setNote(W.trouble); return; } dropLetter(mail.id); letters?.changed(); setMail(null); go(start ? 'count' : 'start'); setNote(M.letterOff); };
  if (cards) return <React.Suspense fallback={null}><div className="day is-over"><Cards say={say} B={B} b={cards} onBack={() => setCards(null)} /></div></React.Suspense>;
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={start ? say.day(n) : W.ask} className="day is-over font-sans" style={{ background: at === 'lock' ? TONES[floor].soft : TONES[floor].bg }} data-at={at} data-testid="day-ahead">
      <button type="button" onClick={onClose} aria-label={A.close} className="word-close"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg></button>
      {at === 'start' && <Start say={say} head={W.ask} sub={W.askB} go={W.go} d="" w={null} onSay={v => void save(v)}>{note && <p className="day-note" role="alert">{note}</p>}</Start>}
      {at === 'count' && start && <Count key={d} say={say} n={n} still={still} onDone={() => setStill(true)}>
        {line && <p className="day-note" role="status">{line}</p>}
        <button type="button" onClick={() => { setPick(0); go('coming'); }} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="day-coming-up">{days[0] ? `${days[0].name}: ${away(days[0].on).toLocaleLowerCase(tag)}` : A.coming}</button>
        <button type="button" onClick={() => go('book')} className="deck-btn w-full bg-white text-slate-900 hover:bg-slate-50" data-testid="day-who">{B.ahead}</button>
        <div className="day-links"><button type="button" onClick={() => void picture()} className="word-link">{post.label}</button><button type="button" onClick={() => go('more')} className="word-link" data-testid="day-more">{M.more}</button></div>
      </Count>}
      {at === 'coming' && <div className="day-in is-coming">
        <div className="day-tabs" role="tablist" aria-label={A.coming}>{days.map((v, i) => <button key={v.key} type="button" role="tab" aria-selected={i === pick} onClick={() => setPick(i)}>{v.name}</button>)}</div>
        {x && <><div className="day-top"><h1 className="day-big font-display" style={{ ['--ems' as any]: Math.max(3, ems(x.name)).toFixed(2) }} data-testid="day-name">{x.name}</h1><p className="day-sub">{away(x.on)}. {date(x.on, { weekday: 'long', month: 'long', day: 'numeric', ...(x.on.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }) })}</p></div>
          <div className="day-on">
            {waits.map(l => <button key={l.id} type="button" onClick={() => { setMail(l); go('envelope'); }} className="is-on" data-testid="day-waits"><Big e="💌" size={40} /><span className="font-display">{l.mine ? O.yours : f(O.forYou, { name: them ?? '' })}</span></button>)}
            {here.map(o => <button key={o.id} type="button" onClick={o.open} className="is-on"><Big e="✅" size={40} /><span className="font-display">{o.title}</span></button>)}
            {THINGS.map(k => <button key={k} type="button" onClick={() => ask(k)} data-testid={`day-${k}`}><Big e={PICS[k]} size={40} /><span className="font-display">{A[k]}</span></button>)}
            {!waits.some(l => l.mine) && start && <button type="button" onClick={() => { setOnly({ on: x.key, name: x.name }); go('letter'); }} data-testid="day-write"><Big e="💌" size={40} /><span className="font-display">{O.letter}</span></button>}
          </div>
          <div className="day-low"><button type="button" onClick={() => ask('all')} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="day-all">{A.all}</button><p className="day-safe">{A.safe}</p><button type="button" onClick={() => go('count')} className="word-link">{say.day(n)}</button></div></>}
      </div>}
      {at === 'more' && start && <More say={say} M={M} d={d} n={n} note={line} onLetter={() => { setOnly(undefined); go('letter'); }} onLock={() => go('lock')} onCal={cal} onLast={() => go('last')} onAgain={() => go('change')} again={A.change} onBack={() => go('count')} />}
      {at === 'book' && (start || ours) && <OurBook say={say} M={M} B={B} d={d} names={names} setNames={setNames} post={post} ours={ours} onOurs={x => void book.keep({ id: x.id, owner: x.owner, key: x.key, d: x.d })} inside onRoom={setRoom} onCards={setCards} first={typeof first === 'object' && 'line' in first ? first.line : null} onBack={() => { void book.again(); go(start ? 'count' : 'start'); }} />}
      {at === 'lock' && start && <Lock say={say} M={M} d={d} tone={tone} onTone={setTone} post={post} onBack={() => go('count')} />}
      {at === 'letter' && start && <Letter key={only?.on ?? ''} say={say} M={M} d={d} names={names} setNames={setNames} inside={inside} country={place ?? 'US'} only={only} onBack={() => go('count')} />}
      {at === 'envelope' && env && (mail!.mine ? <div className="day-in is-letter"><div className="day-top"><Title>{f(M.letterShut, { date: say.long(localDate(mail!.on)!) })}</Title><p className="day-sub">{f(O.hold, { name: them ?? '' })}</p></div><div className="day-mid"><Outside say={say} M={M} e={env} /></div><div className="day-low">{note && <p className="day-note" role="status">{note}</p>}<button type="button" onClick={() => go('coming')} className="deck-btn w-full bg-slate-900 text-white hover:bg-black">{T.gotIt}</button><button type="button" onClick={() => void take()} className="word-link" data-testid="letter-back">{M.letterBack}</button></div></div>
        : <Received key={mail!.id} say={say} M={M} e={env} first={false} hold={f(O.hold, { name: them ?? '' })} onOpen={() => letters?.changed()} onReply={() => { setOnly(undefined); go(start ? 'letter' : 'start'); }} onGone={() => { letters?.changed(); go(start ? 'count' : 'start'); setNote(W.gone); }} />)}
      {room && <React.Suspense fallback={null}><Room say={say} B={B} b={room} onClose={() => setRoom(null)} /></React.Suspense>}
      {at === 'last' && start && <Ours say={say} d={d} names={names} setNames={setNames} post={post} keeps={table} ever={ever ? { line: `${f(E.up, { last: say.last })}: ${ever.price}`, buy: ever.buy } : null} onBack={() => go('count')} />}
      {at === 'change' && <form className="day-in" onSubmit={e => { e.preventDefault(); const v = new FormData(e.currentTarget).get('day'); if (typeof v === 'string' && canBe(v)) void save(v); else setNote(W.no); }}>
        <div className="day-top"><Title>{W.from}</Title><p className="day-sub">{W.askB}</p></div><div className="day-mid"><Change say={say} d={d} /></div>
        <div className="day-low">{note && <p className="day-no" role="alert">{note}</p>}<button type="submit" disabled={busy} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="day-go">{W.go}</button><button type="button" onClick={() => go('count')} className="word-link">{say.day(n)}</button></div></form>}
    </div>
  );
};
const Change: React.FC<{ say: ReturnType<typeof useSay>; d: string }> = ({ say, d }) => { const [v, setV] = useState(d); return <><DateField say={say.long} value={v} onChange={setV} label={say.W.when} /><input type="hidden" name="day" value={v} /></>; };
export default AheadDay;
