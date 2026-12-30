// Somebody else's book, for whoever has been sent it or has scanned it at a table (docs/day.md, "The book"): what day they're on themselves, then one line, then the day it opens. Whoever's
// ahead of the two is read on the day they get there; everybody else gets a morning. After that it's their turn to ask.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Title from '../front/Title';
import DateField from './DateField';
import { Outside } from './Letter';
import { useBook } from './useBook';
import { Big } from '../../lib/emoji3d';
import { ems } from '../../lib/ems';
import { buzz } from '../../lib/buzz';
import { calm } from '../../lib/useSeen';
import { nameFrom } from '../../lib/invite';
import { book } from '../../lib/day/api';
import { between, daysOf, getsThere, LONG, longest, namesOf, sealLine, sealWho, whoFrom, type Who } from '../../lib/day/book';
import { canBe } from '../../lib/day/count';
import { letters, type Book } from '../../lib/day/link';
import { books, keepBook, type Shelf } from '../../lib/day/keep';
import { dayNumber, localDate } from '../../lib/deck';
import { urgent } from '../../lib/urgent';
import { trackEvent } from '../../services/analytics';
import type { DayBookWords } from '../../i18n/ui/dayBook';
import type { DayMoreWords } from '../../i18n/ui/dayMore';
import type { Say } from './useSay';

/** The number runs up to where they are, quickly: it's what comes after it that counts here */
const Runs: React.FC<{ say: Say; n: number }> = ({ say, n }) => {
  const [now, setNow] = useState(() => (calm() || n < 3 ? n : 1)); useEffect(() => { if (calm() || n < 3) { setNow(n); return; } let run = 0; const from = performance.now(), step = (t: number) => { const p = Math.min(1, (t - from) / 1300); setNow(Math.max(1, Math.round(n * (1 - (1 - p) ** 4)))); if (p < 1) run = requestAnimationFrame(step); else buzz(18); }; run = requestAnimationFrame(step); return () => cancelAnimationFrame(run); }, [n]);
  return <h1 className="day-big font-display" style={{ ['--ems' as any]: ems(say.day(n)).toFixed(2) }} aria-label={say.day(n)} data-testid="came-n"><span aria-hidden="true">{say.day(now)}</span></h1>;
};

const Came: React.FC<{ say: Say; M: DayMoreWords; B: DayBookWords; b: Book; /** Their own names and day, when this phone knows them */ was: Who | null; onMine: (d: string, names: [string, string]) => void; /** Now they ask whoever's ahead of them */ onYours: () => void }> = ({ say, M, B, b, was, onMine, onYours }) => {
  const { W, f, num, place } = say, both = `${b.a} & ${b.b}`, { all, again } = useBook(b), [shelf, setShelf] = useState<Shelf>(() => books().find(x => x.id === b.id) ?? { ...b, mine: [], at: Date.now() }), [view, setView] = useState<'who' | 'line' | 'shut' | 'list'>(shelf.mine.length ? 'list' : 'who');
  const [one, setOne] = useState(was?.a ?? ''), [two, setTwo] = useState(was?.b ?? ''), [d, setD] = useState(was?.d ?? ''), [u, setU] = useState<string | null>(null), [alone, setAlone] = useState(false), [text, setText] = useState(''), [note, setNote] = useState<string | null>(null), [busy, setBusy] = useState(false), [warned, setWarned] = useState(false), [last, setLast] = useState<{ n: number; key: string; on: string | null } | null>(null), [tapped, setTapped] = useState<number | null>(null), box = useRef<HTMLFormElement>(null);
  const who = whoFrom(alone ? { a: one } : { a: one, b: two, d, ...(u ? { u } : {}) }), ready = !!who && (alone || !!who.d), days = who ? daysOf(who) : null, there = getsThere(b.d, days), now = dayNumber(localDate(b.d)) ?? 1, mine = new Set(shelf.mine.map(x => x.n));
  const go = (v: typeof view) => { setNote(null); setTapped(null); setView(v); document.querySelector('.day')?.scrollIntoView({ block: 'start' }); };
  useEffect(() => { trackEvent('day_opened', { what: 'book' }); }, []);
  const next = () => { if (ready) { go('line'); return; } if (!nameFrom(one) || (!alone && !nameFrom(two))) box.current?.querySelectorAll<HTMLInputElement>('.day-field')[nameFrom(one) ? 1 : 0]?.focus(); else box.current?.querySelector<HTMLInputElement>('input[type=date]')?.focus(); };
  const seal = async (with1: boolean) => {
    if (!who || busy || (with1 && !text.trim())) return; setBusy(true); setNote(null);
    if (with1 && !warned) { const line = await urgent(text, place ?? 'US'); if (line) { setNote(line); setWarned(true); setBusy(false); return; } }
    const key = letters(32), r = await book.put(b.id, key, await sealWho(who, b.key), with1 ? await sealLine(text, b.key) : null, there); setBusy(false); if (!r.data?.n) { setNote(r.data?.full ? W.full : W.trouble); return; }
    const x = { n: r.data.n, key, on: r.data.on ?? null, ...(who.u ? { solo: true as const } : {}) }, s: Shelf = { ...shelf, mine: [...shelf.mine, x], at: Date.now() }; keepBook(s); setShelf(s); setLast(x); buzz([12, 60, 24]); trackEvent('day_line', { ahead: !!there, alone, line: with1 }); if (who.b && who.d && !who.u && s.mine.length === 1) onMine(who.d, [who.a, who.b]); again(); go(with1 ? 'shut' : 'list');
  };
  const back = async (n: number) => { const x = shelf.mine.find(y => y.n === n); if (!x) return; if (!(await book.out(b.id, x.key, n)).data) { setNote(W.trouble); return; } const s = { ...shelf, mine: shelf.mine.filter(y => y.n !== n) }; keepBook(s); setShelf(s); setLast(null); again(); setTapped(null); if (view === 'shut') go('who'); setNote(M.letterOff); };
  const another = () => { setOne(''); setTwo(''); setD(''); setU(null); setText(''); setAlone(false); setWarned(false); go('who'); }, solo = shelf.mine.some(x => x.solo),
    yours = <button type="button" onClick={!solo ? onYours : view === 'list' ? another : () => go('list')} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid={!solo ? 'came-yours' : view === 'list' ? 'came-more' : 'came-list'}>{!solo ? B.yours : view === 'list' ? M.letterMore : B.who}</button>;

  if (view === 'line' && who) return <form className="day-in is-letter is-came" onSubmit={e => { e.preventDefault(); void seal(true); }}>
    <div className="day-top">{days ? <Runs say={say} n={days} /> : <Title first>{who.a}</Title>}<p className="day-sub" data-testid="came-there">{there ? f(B.there, { names: both, date: say.full(localDate(there)!) }) : alone ? B.soonOne : B.soon}</p></div>
    <div className="day-paper"><textarea value={text} onChange={e => setText(e.target.value.slice(0, LONG))} placeholder={M.letterDear0} aria-label={M.letterDear0} className="font-display" data-testid="came-text" /></div>
    <div className="day-low">{note && <p className="day-note" role="alert" data-testid="came-note">{note}</p>}<button type="submit" disabled={busy || !text.trim()} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="came-seal">{M.letterGo}</button>{!alone && <button type="button" disabled={busy} onClick={() => void seal(false)} className="word-link" data-testid="came-skip">{B.skip}</button>}</div></form>;
  if (view === 'shut' && last?.on) return <div className="day-in is-letter" data-testid="came-shut"><div className="day-top"><Title first>{f(M.letterShut, { date: say.tight(say.long(localDate(last.on)!)) })}</Title><p className="day-sub">{f(B.hold, { names: both })}</p></div>
    <div className="day-mid"><Outside say={say} M={M} e={{ id: '', key: '', from: '', to: '', on: last.on, day: dayNumber(localDate(b.d), localDate(last.on)!) ?? now }} /></div>
    <div className="day-low">{note && <p className="day-note" role="status">{note}</p>}{yours}<div className="day-links">{!solo && <button type="button" onClick={() => go('list')} className="word-link" data-testid="came-list">{B.who}</button>}<button type="button" onClick={another} className="word-link" data-testid="came-more">{M.letterMore}</button><button type="button" onClick={() => void back(last.n)} className="word-link" data-testid="came-back">{M.letterBack}</button></div><p className="day-safe">{B.week}</p></div></div>;
  if (view === 'list') { const rows = longest(all ?? []), sum = between(rows); return <div className="day-in is-list" data-testid="came-all"><div className="day-top"><Title first>{M.all}</Title><p className="day-sub">{sum ? f(M.allSum, { days: say.days(sum) }) : '\u00a0'}</p></div>
    <ol className="day-rank">{rows.map((e, i) => <li key={e.n} data-mine={mine.has(e.n) ? '' : undefined} data-first={i || !e.days ? undefined : ''}><button type="button" onClick={() => setTapped(tapped === e.n ? null : e.n)} aria-expanded={tapped === e.n}><Big e={e.on ? '💌' : '🤝'} size={i || !e.days ? 40 : 60} /><span className="day-rank-n font-display" style={{ ['--ems' as any]: ems(e.days ? num(e.days) : '00').toFixed(2) }}>{e.days ? num(e.days) : ''}</span><span className="day-rank-who">{namesOf(e.who)}</span></button>
      {tapped === e.n && <span className="day-rank-more">{e.on ? f(M.letterShut, { date: say.long(localDate(e.on)!) }) : ''}{mine.has(e.n) && <button type="button" className="word-link" onClick={() => void back(e.n)}>{M.letterBack}</button>}</span>}</li>)}</ol>
    <div className="day-low is-stuck">{note && <p className="day-note" role="status">{note}</p>}{yours}{!solo && <div className="day-links"><button type="button" onClick={another} className="word-link" data-testid="came-more">{shelf.mine.length ? M.letterMore : W.go}</button></div>}</div></div>; }
  return <form ref={box} className="day-in is-list is-came" onSubmit={e => { e.preventDefault(); next(); }} data-testid="came"><div className="day-top"><Title first>{f(B.came, { names: both, n: num(now) })}</Title><p className="day-sub">{B.cameB}</p></div>
    <div className="day-mid"><div className="day-put">
      {alone ? <input className="day-field" value={one} onChange={e => setOne(e.target.value)} placeholder={W.you} aria-label={W.you} maxLength={24} autoComplete="given-name" enterKeyHint="done" data-testid="came-a" />
        : <><div className="day-pair"><input className="day-field" value={one} onChange={e => setOne(e.target.value)} placeholder={W.you} aria-label={W.you} maxLength={24} autoComplete="given-name" enterKeyHint="next" data-testid="came-a" /><input className="day-field" value={two} onChange={e => setTwo(e.target.value)} placeholder={W.them} aria-label={W.them} maxLength={24} autoComplete="off" enterKeyHint="done" data-testid="came-b" /></div><DateField say={say.long} value={d} onChange={setD} label={W.when} />
          {/* Not everybody's still counting: a grandmother writes for the two of them. It's asked for as a date, and nothing says why. */}
          {canBe(d) && (u === null ? <button type="button" className="word-link" onClick={() => setU('')} data-testid="came-until">{M.until}</button> : <DateField say={say.long} value={u} onChange={setU} label={M.untilB} />)}</>}
    </div></div>
    <div className="day-low">{note && <p className="day-note" role="alert">{note}</p>}<button type="submit" className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="came-go">{W.go}</button><div className="day-links"><button type="button" onClick={() => { setAlone(!alone); setNote(null); }} className="word-link" data-testid="came-alone">{alone ? B.two : B.alone}</button>{shelf.mine.length > 0 && <button type="button" onClick={() => go('list')} className="word-link">{B.who}</button>}</div><p className="day-safe">{f(B.seen, { names: both })}</p></div></form>;
};
export default Came;
