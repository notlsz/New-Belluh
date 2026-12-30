// The book, for the two of them (docs/day.md, "The book"): who's ahead of them, everybody who has written, and when each line opens. A line whose day it is opens with a tap; the others can
// be looked at and no more. In Belluh it's the same one on both phones.
import React, { useMemo, useState } from 'react';
import Title from '../front/Title';
import { useBook } from './useBook';
import { Big } from '../../lib/emoji3d';
import { ems, TIED } from '../../lib/ems';
import { buzz } from '../../lib/buzz';
import { newKey } from '../../lib/ask/quiz';
import { nameFrom } from '../../lib/invite';
import { passOn } from '../../lib/passOn';
import { webOrigin } from '../../lib/address';
import { setTwo } from '../../lib/two';
import { book } from '../../lib/day/api';
import { isOpen, namesOf, OLDER, openLine, road, type Entry } from '../../lib/day/book';
import { dayOn } from '../../lib/day/count';
import { linesCalendar, saveCalendar } from '../../lib/day/ics';
import { bookLink, letters, tableId, type Book } from '../../lib/day/link';
import { keepBook, type Shelf } from '../../lib/day/keep';
import { until } from '../../lib/day/letter';
import { dayNumber, localDate, TONES } from '../../lib/deck';
import { trackEvent } from '../../services/analytics';
import type { DayBookWords } from '../../i18n/ui/dayBook';
import type { DayMoreWords } from '../../i18n/ui/dayMore';
import type { Say } from './useSay';
import type { usePost } from './usePost';

export type Ours = Shelf & { owner: string };
/** How wide it is, for the first one, which is as large as fits. Vowels of its own that stand beside a letter (Hindi, Bengali) aren't counted by `ems`. */
const wide = (t: string) => (ems(t) * (TIED.test(t) ? 1.35 : 1)).toFixed(2);
/** When one opens, as short as it can be said: tomorrow, a date this year, and further off only which year */
const short = (say: Say, on: string) => { const d = localDate(on)!, left = until(on); return left === 1 ? say.first(say.tomorrow) : left < 320 ? say.date(d, { month: 'short', day: 'numeric' }) : say.year(d); };

const OurBook: React.FC<{ say: Say; M: DayMoreWords; B: DayBookWords; d: string; names: [string, string]; setNames: (n: [string, string]) => void; post: ReturnType<typeof usePost>; ours: Ours | null; onOurs: (x: Ours) => void; /** In Belluh it's kept there as soon as it's begun */ inside?: boolean; /** Into Belluh, where both of them have it */ onKeep?: () => void; onRoom: (b: Book) => void; onCards: (b: Book) => void; /** One of them, opened from Home */ first?: number | null; onBack: () => void }> = ({ say, M, B, d, names, setNames, post, ours, onOurs, inside, onKeep, onRoom, onCards, first, onBack }) => {
  const { W, f, num, at } = say, { all, breaks, broken, again } = useBook(ours), [view, setView] = useState<'road' | 'more' | 'break' | 'screen'>('road'), [tapped, setTapped] = useState<number | null>(null), [open, setOpen] = useState<{ e: Entry; text: string } | null>(null), [note, setNote] = useState<string | null>(null), [busy, setBusy] = useState(false), went = React.useRef(false);
  const start = localDate(ours?.d ?? d)!, n = dayNumber(start) ?? 1, a = nameFrom(names[0]), b = nameFrom(names[1]), rows = useMemo(() => road(all ?? [], broken), [all, broken]), waiting = rows.filter(e => e.on && !e.read), next = waiting[0], line = note || post.note;
  const show = (v: typeof view) => { setNote(null); setTapped(null); setView(v); };
  const share = async (x: Book) => { const how = await passOn(f(B.text, { n: num(dayNumber(localDate(x.d)) ?? 1) }), bookLink(webOrigin(), at('/day'), x)); trackEvent('day_book_sent', { how: how === null ? 'closed' : how === 'shared' || how === 'copied' ? how : 'shown' }); setNote(how === 'copied' ? W.copiedAll : how === 'shared' || how === null ? null : how); };
  const begin = async () => { if (busy) return; if (!a || !b) { document.querySelectorAll<HTMLInputElement>('.is-book .day-field')[a ? 1 : 0]?.focus(); return; } setBusy(true); const owner = letters(32), x: Ours = { id: await tableId(owner), key: newKey(), a, b, d, owner, mine: [], at: Date.now() }; keepBook(x); setTwo({ me: a, them: b }); setBusy(false); trackEvent('day_book', { inside: !!inside }); onOurs(x); await share(x); };
  const read = async (e: Entry) => {
    if (!ours || busy) return; if (!isOpen(e, broken)) { setTapped(tapped === e.n ? null : e.n); buzz(8); return; }
    setBusy(true); const r = await book.line(ours.id, ours.owner, e.n), text = r.data?.shut ? await openLine(r.data.shut, ours.key) : null; setBusy(false); if (!text) { setNote(r.data && !r.data.shut ? M.letterNot : W.trouble); return; } buzz([12, 60, 24]); setNote(null); setOpen({ e, text }); if (!e.read) { trackEvent('day_line_open', { on: e.days ? 'day' : 'morning' }); again(); }
  };
  React.useEffect(() => { if (went.current || !first || !all) return; const e = all.find(x => x.n === first); went.current = true; if (e) void read(e); }, [all, first]);
  const off = async (e: Entry) => { if (!ours) return; if ((await book.out(ours.id, ours.owner, e.n)).data) { setTapped(null); again(); } else setNote(W.trouble); };
  const tell = async (e: Entry) => { const how = await passOn(f(B.told, { n: num(n) }), `${webOrigin()}/day`); trackEvent('day_line_told', { days: e.days ?? 0 }); setNote(how === 'copied' ? f(W.copied, { name: e.who.a }) : how === 'shared' || how === null ? null : how); };
  const cal = () => { if (!ours) return; saveCalendar(linesCalendar(waiting.map(e => ({ id: `${ours.id}-${e.n}`, on: localDate(e.on!)!, title: f(M.letterFrom, { name: namesOf(e.who) }) })), bookLink(webOrigin(), at('/day'), ours, { owner: ours.owner }))); setNote(W.calSaid); trackEvent('day_calendar', { from: 'book' }); };
  const key = async () => { if (!ours) return; const how = await passOn(f(B.partner, { name: ours.b }), bookLink(webOrigin(), at('/day'), ours, { owner: ours.owner })); setNote(how === 'copied' ? f(W.copied, { name: ours.b }) : how === 'shared' || how === null ? null : how); };
  const farthest = waiting[waiting.length - 1], picture = () => { if (!farthest) return; const who = namesOf(farthest.who); void post.go('book', `${f(B.pic, { who })} ${f(B.picB, { year: say.year(localDate(farthest.on!)!) })} ${webOrigin()}${at('/day')}`, async k => (await import('../../lib/day/print')).bookPicture({ ...k, line: f(B.pic, { who }), opens: f(B.picB, { year: say.year(localDate(farthest.on!)!) }), bg: TONES.butter.bg })); };
  const screen = () => { if (!ours) return; if (window.innerWidth >= 900) onRoom(ours); else show('screen'); };
  const breaking = async (yes: boolean) => { if (!ours) return; const r = await book.break(ours.id, ours.owner, yes); if (!r.data) { setNote(W.trouble); return; } trackEvent('day_book_break', { yes }); again(); show('road'); };

  if (!ours) {
    const older = OLDER.filter(([, k]) => k > n).map(([k, x]) => [B[k], say.year(dayOn(start, x))]);
    return <form className="day-in is-book" onSubmit={e => { e.preventDefault(); void begin(); }}><div className="day-top"><Title>{B.ahead}</Title><p className="day-sub">{B.aheadB}</p></div>
      <div className="day-mid"><ul className="book-ahead">{[...older, [B.brother, say.tomorrow]].map(([who, when]) => <li key={who}><Big e="💌" size={44} /><b>{who}</b><span className="font-display">{when}</span></li>)}</ul></div>
      <div className="day-low">{(!nameFrom(names[0]) || !nameFrom(names[1])) && <div className="day-pair"><input className="day-field" value={names[0]} onChange={e => setNames([e.target.value, names[1]])} placeholder={W.you} aria-label={W.you} maxLength={24} autoComplete="given-name" enterKeyHint="next" data-testid="book-me" /><input className="day-field" value={names[1]} onChange={e => setNames([names[0], e.target.value])} placeholder={W.them} aria-label={W.them} maxLength={24} autoComplete="off" enterKeyHint="done" data-testid="book-them" /></div>}
        <button type="submit" disabled={busy} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="book-ask">{B.ask}</button><div className="day-links"><button type="button" onClick={onBack} className="word-link">{say.day(n)}</button>{!inside && <a href={at('/wedding')} className="word-link" data-testid="book-wed">{B.wed}</a>}</div></div></form>;
  }
  if (open) { const e = open.e; return <div className="day-in is-letter" data-testid="book-line" data-open=""><div className="day-top"><Title>{f(M.letterFrom, { name: namesOf(e.who) })}</Title><p className="day-sub">{e.days ? say.day(e.days) : say.first(say.full(localDate(e.on!)!))}</p></div>
    <div className="day-paper is-open"><p className="font-display" data-testid="book-said">{open.text}</p></div>
    <div className="day-low">{note && <p className="day-note" role="status">{note}</p>}<button type="button" onClick={() => void tell(e)} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="book-tell">{B.tell}</button><button type="button" onClick={() => { setNote(null); setOpen(null); }} className="word-link" data-testid="book-back">{waiting.length ? f(waiting.length === 1 ? B.one : B.many, { n: num(waiting.length) }) : B.who}</button></div></div>; }
  if (view === 'more') { const things: [string, string, () => void, string][] = [['📺', B.screen, screen, 'book-screen'], ['🍽️', B.cards, () => onCards(ours), 'book-cards'], ...(waiting.length ? [['📅', M.allCal, cal, 'book-cal'] as [string, string, () => void, string], ['📸', post.label, picture, 'book-post'] as [string, string, () => void, string]] : []), ...(inside ? [] : [['🗝️', f(B.partner, { name: ours.b }), () => void key(), 'book-key'] as [string, string, () => void, string]]), ...(waiting.length && !broken ? [['🫣', B.break, () => show('break'), 'book-break'] as [string, string, () => void, string]] : [])];
    return <div className="day-in is-coming is-more"><div className="day-top"><Title>{M.more}</Title></div><div className="day-on">{things.map(([e, t, go, id]) => <button key={id} type="button" onClick={go} data-testid={id}><Big e={e} size={40} /><span className="font-display">{t}</span></button>)}</div><div className="day-low">{line && <p className="day-note" role="status" data-testid="book-note">{line}</p>}<button type="button" onClick={() => show('road')} className="word-link" data-testid="book-back">{B.who}</button></div></div>; }
  if (view === 'screen') return <div className="day-in"><div className="day-top"><Title>{B.screen}</Title><p className="day-sub">{B.send}</p></div><div className="day-mid"><Big e="📺" size="min(13rem, 24svh)" /></div><div className="day-low">{note && <p className="day-note" role="status">{note}</p>}<button type="button" onClick={() => void passOn(B.screen, bookLink(webOrigin(), at('/day'), ours, { room: true })).then(how => setNote(how === 'copied' ? W.copiedAll : how === 'shared' || how === null ? null : how))} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="room-send">{B.sendGo}</button><div className="day-links"><button type="button" onClick={() => onRoom(ours)} className="word-link" data-testid="room-here">{B.screen}</button><button type="button" onClick={() => show('road')} className="word-link">{B.who}</button></div></div></div>;
  if (view === 'break') return <div className="day-in"><div className="day-top"><Title>{breaks ? f(B.breakOn, { date: say.long(breaks) }) : B.break}</Title><p className="day-sub">{B.breakB}</p></div><div className="day-mid"><Big e="🫣" size="min(13rem, 24svh)" /></div><div className="day-low">{note && <p className="day-note" role="alert">{note}</p>}<button type="button" onClick={() => (breaks ? void breaking(false) : show('road'))} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="break-no">{B.breakNo}</button>{!breaks && <button type="button" onClick={() => void breaking(true)} className="word-link" data-testid="break-go">{B.breakGo}</button>}</div></div>;
  const title = !rows.length ? B.none : !waiting.length ? B.read : f(waiting.length === 1 ? B.one : B.many, { n: num(waiting.length) }), sub = broken ? B.broken : breaks ? f(B.breakOn, { date: say.long(breaks) }) : next ? (isOpen(next) ? f(B.now, { who: namesOf(next.who) }) : f(B.next, { who: namesOf(next.who), date: until(next.on!) === 1 ? say.tomorrow : say.long(localDate(next.on!)!) })) : B.noneB;
  return <div className="day-in is-list is-road" data-testid="book"><div className="day-top"><Title>{all ? title : '\u00a0'}</Title><p className="day-sub" data-testid="book-next">{all ? sub : '\u00a0'}</p></div>
    {rows.length ? <ol className="day-rank">{rows.map((e, i) => { const open1 = isOpen(e, broken), what = e.read || !e.on ? '' : open1 ? M.letterOpen : short(say, e.on); return <li key={e.n} data-first={i || e.read || !e.on ? undefined : ''} data-open={open1 && !e.read ? '' : undefined} data-read={e.read ? '' : undefined}>
      <button type="button" onClick={() => void read(e)} aria-expanded={tapped === e.n}><Big e={e.read ? '📖' : e.on ? '💌' : '🤝'} size={i || e.read || !e.on ? 40 : 60} /><span className="day-rank-n font-display" style={{ ['--ems' as any]: wide(what || '00') }}>{what}</span><span className="day-rank-who">{namesOf(e.who)}</span></button>
      {tapped === e.n && <span className="day-rank-more">{e.on ? `${say.first(say.full(localDate(e.on)!))}. ${until(e.on) === 1 ? M.letterSoon : f(M.letterWait, { days: say.days(until(e.on)).replace(/ /g, '\u00a0') })}` : e.days ? say.day(e.days) : ''}<button type="button" className="word-link" onClick={() => void off(e)}>{f(W.off, { name: namesOf(e.who) })}</button></span>}</li>; })}</ol> : <div className="day-mid">{all && <Big e="💌" size="min(12rem, 24svh)" />}</div>}
    <div className="day-low is-stuck">
      {line && <p className="day-note" role="status" data-testid="book-note">{line}</p>}{!line && !inside && onKeep && waiting.length > 0 && <p className="day-safe">{B.keepB}</p>}
      <div className="grid w-full grid-cols-2 gap-2.5"><button type="button" onClick={() => void share(ours)} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="book-more">{rows.length ? B.more : B.ask}</button>{!inside && onKeep ? <button type="button" onClick={onKeep} className="deck-btn bg-white text-slate-900 hover:bg-slate-50" data-testid="book-keep">{B.keep}</button> : <button type="button" onClick={screen} className="deck-btn bg-white text-slate-900 hover:bg-slate-50" data-testid="book-screen">{B.screen}</button>}</div>
      <div className="day-links"><button type="button" onClick={() => show('more')} className="word-link" data-testid="book-else">{M.more}</button><button type="button" onClick={onBack} className="word-link">{say.day(n)}</button></div>
    </div></div>;
};
export default OurBook;
