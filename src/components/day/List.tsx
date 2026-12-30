// "Who's been together the longest?" (docs/day.md): one list for a group chat or a family. Whoever opens it sees who's on it and not for how long, until they've put themselves there,
// or somebody they know. Then the numbers run up, the longest first, and go on by themselves every night.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Title from '../front/Title';
import DateField from './DateField';
import { Big } from '../../lib/emoji3d';
import { ems } from '../../lib/ems';
import { buzz } from '../../lib/buzz';
import { calm } from '../../lib/useSeen';
import { newKey } from '../../lib/ask/quiz';
import { nameFrom } from '../../lib/invite';
import { passOn } from '../../lib/passOn';
import { webOrigin } from '../../lib/address';
import { setTwo } from '../../lib/two';
import { nextLook } from '../../lib/word/api';
import { day } from '../../lib/day/api';
import { between, nextOn, openTwoOn, ranked, sealTwo, twoFrom, type Row, type Two } from '../../lib/day/all';
import { canBe } from '../../lib/day/count';
import { calendarOf, saveCalendar } from '../../lib/day/ics';
import { letters, listLink, tableId, type List } from '../../lib/day/link';
import { keepList, lists, type Kept } from '../../lib/day/keep';
import { outlasted } from '../../lib/day/things';
import { dayNumber, localDate, TONES } from '../../lib/deck';
import { trackEvent } from '../../services/analytics';
import type { DayMoreWords } from '../../i18n/ui/dayMore';
import type { Say } from './useSay';
import type { usePost } from './usePost';

/** Everybody on it, kept up to date while somebody's looking. Null until it's been read. */
export function useList(l: List | null): { rows: Row[] | null; again: () => void } {
  const [rows, setRows] = useState<Row[] | null>(null), rev = useRef<number | null>(null), poke = useRef(() => {}), open = useRef(new Map<string, Two | null>());
  useEffect(() => {
    setRows(null); if (!l) return; let off = false, t = 0, quiet = Date.now(); rev.current = null;
    const look = async () => {
      clearTimeout(t); if (off || document.hidden) return; const r = await day.all(l.id, rev.current); if (off) return;
      if (r.data?.twos) { const all = await Promise.all(r.data.twos.map(async x => { if (!open.current.has(x.two)) open.current.set(x.two, await openTwoOn(x.two, l.key)); const two = open.current.get(x.two); return two ? { ...two, n: x.n } : null; })); if (off) return; rev.current = r.data.rev; quiet = Date.now(); setRows(ranked(all.filter((x): x is Two & { n: number } => !!x))); }
      else if (r.status === 0) setRows(x => x ?? []);
      t = window.setTimeout(look, nextLook(Date.now() - quiet, false));
    };
    poke.current = () => { quiet = Date.now(); void look(); }; void look(); const back = () => { if (!document.hidden) poke.current(); }; document.addEventListener('visibilitychange', back); return () => { off = true; clearTimeout(t); document.removeEventListener('visibilitychange', back); };
  }, [l?.id, l?.key]);
  return { rows, again: useCallback(() => poke.current(), []) };
}

/** Two names and a day. `ours`: whose own names they are is known, or asked for as such. */
const Put: React.FC<{ say: Say; M: DayMoreWords; ours: boolean; was: Two | null; go: string; busy: boolean; note: string | null; onPut: (t: Two) => void; children?: React.ReactNode }> = ({ say, M, ours, was, go, busy, note, onPut, children }) => {
  const { W } = say, [a, setA] = useState(was?.a ?? ''), [b, setB] = useState(was?.b ?? ''), [d, setD] = useState(was?.d ?? ''), [u, setU] = useState<string | null>(null), box = useRef<HTMLFormElement>(null), two = twoFrom({ a, b, d, ...(u ? { u } : {}) });
  const put = () => { if (two && !busy) onPut(two); else if (!canBe(d)) box.current?.querySelector<HTMLInputElement>('input[type=date]')?.focus(); else box.current?.querySelectorAll<HTMLInputElement>('.day-field')[nameFrom(a) ? 1 : 0]?.focus(); };
  return <form ref={box} className="day-put" onSubmit={e => { e.preventDefault(); put(); }}>
    <div className="day-pair">{([[a, setA], [b, setB]] as const).map(([v, set], i) => <input key={i} className="day-field" value={v} onChange={e => set(e.target.value)} placeholder={ours ? (i ? W.them : W.you) : M.name} aria-label={ours ? (i ? W.them : W.you) : `${M.name} ${say.num(i + 1)}`} maxLength={24} autoComplete={ours && !i ? 'given-name' : 'off'} enterKeyHint={i ? 'done' : 'next'} data-testid={`two-${i ? 'b' : 'a'}`} />)}</div>
    <DateField say={say.long} value={d} onChange={setD} label={W.when} />
    {/* Not everybody's still counting: a grandfather has a last day. It's asked for as a date, and nothing on the list says why. */}
    {!ours && canBe(d) && (u === null ? <button type="button" className="word-link" onClick={() => setU('')} data-testid="two-until">{M.until}</button> : <DateField say={say.long} value={u} onChange={setU} label={M.untilB} />)}
    <div className="day-low">{note && <p className="day-note" role="alert">{note}</p>}<button type="submit" disabled={busy} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="two-put">{go}</button>{children}</div>
  </form>;
};

const Lists: React.FC<{ say: Say; M: DayMoreWords; came: List | null; d: string; names: [string, string]; post: ReturnType<typeof usePost>; /** Their own day has been said here */ onDay: (d: string, names: [string, string]) => void; onBack: () => void }> = ({ say, M, came, d, names, post, onDay, onBack }) => {
  const { W, N, f, num, at, place, date } = say, [kept, setKept] = useState<Kept | null>(() => (came ? lists().find(x => x.id === came.id) ?? null : lists()[0] ?? null)), [mode, setMode] = useState<'list' | 'add' | 'new'>('list'), [busy, setBusy] = useState(false), [note, setNote] = useState<string | null>(null), [who, setWho] = useState<number | null>(null), on: List | null = kept ?? came;
  const { rows, again } = useList(mode === 'new' ? null : on), inIt = !!kept?.mine.length, begin = mode === 'new' || !on, own = canBe(d) ? { a: names[0], b: names[1], d } : null;
  const put = async (l: Kept, t: Two): Promise<Kept | null> => {
    const mine = letters(32), r = await day.put(l.id, mine, await sealTwo(t, l.key)); if (!r.data?.n) { setNote(r.data?.full ? W.full : W.trouble); return null; }
    const next = { ...l, mine: [...l.mine, { n: r.data.n, key: mine }], at: Date.now() }; keepList(next); setKept(next); return next;
  };
  const share = async (l: List, n: number | null) => { const how = await passOn(n ? f(M.allText, { n: num(n) }) : M.allText0, listLink(webOrigin(), at('/day'), l)); trackEvent('day_list_sent', { how: how === null ? 'closed' : how === 'shared' || how === 'copied' ? how : 'shown' }); setNote(how === 'copied' ? W.copiedAll : how === 'shared' || how === null ? null : how); };
  const join = async (t: Two, ours: boolean) => { if (!on || busy) return; setBusy(true); setNote(null); const l = await put(kept ?? { ...on, mine: [], at: Date.now() }, t); setBusy(false); if (!l) return; if (ours && !t.u) { setTwo({ me: t.a, them: t.b }); onDay(t.d, [t.a, t.b]); } trackEvent('day_list_in', { ours }); buzz(18); setMode('list'); again(); };
  const start = async (t: Two) => { if (busy) return; setBusy(true); setNote(null); const owner = letters(32), l = await put({ id: await tableId(owner), key: newKey(), owner, mine: [], at: Date.now() }, t); setBusy(false); if (!l) return; setTwo({ me: t.a, them: t.b }); onDay(t.d, [t.a, t.b]); setMode('list'); trackEvent('day_list', {}); await share(l, dayNumber(localDate(t.d))); };
  const mine = new Set(kept?.mine.map(x => x.n)), first = rows?.[0], next = useMemo(() => (rows && rows.length > 1 ? nextOn(rows, new Date(), place) : null), [rows, place]);
  const off = async (n: number) => { if (!kept) return; const key = kept.owner ?? kept.mine.find(x => x.n === n)?.key; if (!key) return; if ((await day.out(kept.id, key, n)).data) { const l = { ...kept, mine: kept.mine.filter(x => x.n !== n) }; keepList(l); setKept(l); setWho(null); again(); } else setNote(W.trouble); };
  const cal = () => { if (!rows || !on) return; saveCalendar(calendarOf(rows.filter(r => !r.u).map(r => ({ id: `${on.id}-${r.n}`, who: `${r.a} & ${r.b}`, one: localDate(r.d)! })), { big: say.big, url: listLink(webOrigin(), at('/day'), on) }, new Date(), place).file); setNote(W.calSaid); trackEvent('day_calendar', { from: 'list' }); };
  const picture = () => { if (!rows) return; void post.go('together', `${M.all} ${webOrigin()}${at('/day')}`, async k => (await import('../../lib/day/print')).listPicture({ ...k, head: M.all, sum: rows.length > 1 ? f(M.allSum, { days: say.days(between(rows)) }) : '', rows: rows.slice(0, 7).map(r => ({ n: num(r.days), who: `${r.a} & ${r.b}`, pic: picFor(r.days) })), bg: TONES.peach.bg })); };
  const picFor = (n: number) => { const all = outlasted(n, place, N); return all[all.length - 1]?.pic ?? '🌱'; };

  if (begin) return <div className="day-in is-list"><div className="day-top"><Title>{M.all}</Title><p className="day-sub">{M.allB}</p></div>
    <div className="day-mid"><Put key="new" say={say} M={M} ours was={own} go={M.allSend} busy={busy} note={note} onPut={t => void start(t)}><button type="button" onClick={() => (mode === 'new' ? setMode('list') : onBack())} className="word-link">{own ? say.day(dayNumber(localDate(d)) ?? 1) : W.ask}</button></Put></div></div>;
  if (mode === 'add') return <div className="day-in is-list"><div className="day-top"><Title>{M.allWho}</Title><p className="day-sub">{M.allB}</p></div>
    <div className="day-mid"><Put key={`add-${kept?.mine.length ?? 0}`} say={say} M={M} ours={false} was={null} go={M.allPut} busy={busy} note={note} onPut={t => void join(t, false)}><button type="button" onClick={() => { setNote(null); setMode('list'); }} className="word-link">{inIt ? M.all : M.allIn}</button></Put></div></div>;
  // Not on it yet: who's there, and not for how long
  if (!inIt) return <div className="day-in is-list" data-testid="list-shut"><div className="day-top"><Title first>{M.all}</Title><p className="day-sub">{M.allTurn}</p></div>
    {!!rows?.length && <ul className="day-shutlist">{rows.slice(0, 6).map(r => <li key={r.n}><b>{r.a} & {r.b}</b><span className="font-display" aria-hidden="true">{say.q}</span></li>)}{rows.length > 6 && <li><b>+{num(rows.length - 6)}</b><span /></li>}</ul>}
    <div className="day-mid"><Put key="in" say={say} M={M} ours was={own} go={M.allIn} busy={busy} note={note} onPut={t => void join(t, true)}><button type="button" onClick={() => { setNote(null); setMode('add'); }} className="word-link" data-testid="list-add">{M.allAdd}</button></Put></div></div>;
  const line = note || post.note;
  return <div className="day-in is-list" data-testid="list"><div className="day-top"><Title first={!!came}>{M.all}</Title><p className="day-sub"><b data-testid="list-sum">{rows && rows.length > 1 ? f(M.allSum, { days: say.days(between(rows)) }) : M.allB}</b></p></div>
    <ol className="day-rank">{rows?.map((r, i) => <RankRow key={r.n} r={r} i={i} num={num} pic={picFor(r.days)} mine={mine.has(r.n)} open={who === r.n} onTap={() => setWho(who === r.n ? null : r.n)}>{who === r.n && <span className="day-rank-more">{say.long(localDate(r.d)!)}{(kept?.owner || mine.has(r.n)) && <button type="button" className="word-link" onClick={e => { e.stopPropagation(); void off(r.n); }}>{f(W.off, { name: `${r.a} & ${r.b}` })}</button>}</span>}</RankRow>)}</ol>
    {next && <p className="day-next" data-testid="list-next">{f(M.next, { names: `${next.row.a} & ${next.row.b}`, what: say.big(next.big).replace(/ /g, '\u00a0'), date: date(next.big.on, { weekday: 'long', month: 'long', day: 'numeric' }) })}</p>}
    <div className="day-low is-stuck">
      {line && <p className="day-note" role="status">{line}</p>}
      <div className="grid w-full grid-cols-2 gap-2.5"><button type="button" onClick={() => on && void share(on, own ? dayNumber(localDate(d)) : null)} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="list-send">{M.allSend}</button><button type="button" onClick={() => { setNote(null); setMode('add'); }} className="deck-btn bg-white text-slate-900 hover:bg-slate-50" data-testid="list-add">{M.allAdd}</button></div>
      <div className="day-links"><button type="button" disabled={post.busy || !first} onClick={picture} className="word-link" data-testid="list-post">{post.label}</button>{next && <button type="button" onClick={cal} className="word-link" data-testid="list-cal">{M.allCal}</button>}<button type="button" onClick={() => { setNote(null); setMode('new'); }} className="word-link" data-testid="list-new">{kept?.owner ? M.allNew : M.allYours}</button><button type="button" onClick={onBack} className="word-link" data-testid="list-own">{own ? say.day(dayNumber(localDate(d)) ?? 1) : W.ask}</button></div>
    </div></div>;
};
/** One of them: what they've outlasted last, their number, and who they are. The number runs up when it's first seen. */
const RankRow: React.FC<{ r: Row; i: number; num: (n: number) => string; pic: string; mine: boolean; open: boolean; onTap: () => void; children?: React.ReactNode }> = ({ r, i, num, pic, mine, open, onTap, children }) => {
  const [n, setN] = useState(calm() ? r.days : 0);
  useEffect(() => { if (calm()) { setN(r.days); return; } let run = 0; const from = performance.now() + Math.min(i, 8) * 70; const step = (t: number) => { const p = Math.min(1, Math.max(0, (t - from) / 900)); setN(Math.round(r.days * (1 - (1 - p) ** 3))); if (p < 1) run = requestAnimationFrame(step); }; run = requestAnimationFrame(step); return () => cancelAnimationFrame(run); }, [r.days]);
  return <li data-mine={mine ? '' : undefined} data-first={i ? undefined : ''}><button type="button" onClick={onTap} aria-expanded={open}><Big e={pic} size={i ? 40 : 60} /><span className="day-rank-n font-display" style={{ ['--ems' as any]: ems(num(r.days)).toFixed(2) }}><span className="sr-only">{num(r.days)}</span><span aria-hidden="true">{num(n)}</span></span><span className="day-rank-who">{r.a} & {r.b}</span></button>{children}</li>;
};
export default Lists;
