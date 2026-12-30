// Day 999,999 (docs/day.md): the date it falls on, an invitation to it, and who's coming with what. The two of them see their list, a guest puts a name on it, and everybody who has is
// asked what day they're on themselves.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import HeapView from '../word/HeapView';
import Title from '../front/Title';
import { NameField } from './Ask';
import { Big } from '../../lib/emoji3d';
import { ems } from '../../lib/ems';
import { day, type Guest } from '../../lib/day/api';
import { dayOn, LAST } from '../../lib/day/count';
import { inviteLink, letters, tableId, type Invitation } from '../../lib/day/link';
import { dropGoing, goingTo, keepGoing, keepTable, table as keptTable, type Going, type Table } from '../../lib/day/keep';
import { newKey, seal, unseal } from '../../lib/ask/quiz';
import { nameFrom } from '../../lib/invite';
import { passOn } from '../../lib/passOn';
import { webOrigin } from '../../lib/address';
import { setTwo } from '../../lib/two';
import { nextLook } from '../../lib/word/api';
import { dayNumber, localDate } from '../../lib/deck';
import { trackEvent } from '../../services/analytics';
import type { Say } from './useSay';

export const THINGS = ['🎂', '🎺', '🍕', '🧊', '🕯️', '☕', '🐱', '💐', '🧀', '🎆', '🎸', '🍿'];
export const lastDay = (d: string): Date => dayOn(localDate(d)!, LAST);
interface Coming { all: number; guests: { n: number; name: string; brings: number }[] }

/** Who's coming, kept up to date while somebody's looking */
export function useComing(id: string | null, key: string): { list: Coming | null; again: () => void } {
  const [list, setList] = useState<Coming | null>(null), rev = useRef<number | null>(null), poke = useRef(() => {}), names = useRef(new Map<string, string>());
  useEffect(() => {
    if (!id) { setList(null); return; } let off = false, t = 0, quiet = Date.now(); rev.current = null;
    const look = async () => {
      clearTimeout(t); if (off || document.hidden) return; const r = await day.who(id, rev.current); if (off) return;
      if (r.data?.guests) { const open = await Promise.all(r.data.guests.map(async (g: Guest) => { if (!names.current.has(g.name)) names.current.set(g.name, nameFrom((await unseal(g.name, key, 'day-guest'))?.n)); return { n: g.n, name: names.current.get(g.name) ?? '', brings: g.brings }; })); if (off) return; rev.current = r.data.rev; quiet = Date.now(); setList({ all: r.data.all ?? open.length, guests: open.filter(g => g.name && THINGS[g.brings]) }); }
      t = window.setTimeout(look, nextLook(Date.now() - quiet, false));
    };
    poke.current = () => { quiet = Date.now(); void look(); }; void look(); const back = () => { if (!document.hidden) poke.current(); }; document.addEventListener('visibilitychange', back); return () => { off = true; clearTimeout(t); document.removeEventListener('visibilitychange', back); };
  }, [id, key]);
  return { list, again: useCallback(() => poke.current(), []) };
}
const many = (say: Say, n: number) => (n === 0 ? say.W.none : n === 1 ? say.W.one : say.f(say.W.coming, { n: say.num(n) }));
/** What they bring, in a heap; a tap says whose it is */
const Brought: React.FC<{ say: Say; list: Coming | null; onTap: (n: number) => void }> = ({ say, list, onTap }) => { const by = useMemo(() => new Map((list?.guests ?? []).map(g => [String(g.n), g])), [list]); return <div className="day-heap">{by.size > 0 && <HeapView ids={[...by.keys()].reverse()} pic={id => THINGS[by.get(id)?.brings ?? 0]} label={[...by.values()].map(g => `${g.name}: ${say.W.things[g.brings]}`).join(', ')} onTap={id => onTap(+id)} />}</div>; };

/** The invitation itself, as it looks on a fridge */
export const Card: React.FC<{ say: Say; names: React.ReactNode; d: string }> = ({ say, names, d }) => { const on = lastDay(d), date = say.date(on, { month: 'long', day: 'numeric' }), year = say.date(on, { year: 'numeric' }), w = Math.max(...[say.week(on), date, year].map(ems), 4.4);
  return <div className="day-card" style={{ ['--ems' as any]: w.toFixed(2) }}>{names && <div className="day-card-names font-display">{names}</div>}<p className="day-card-save">{say.W.save}</p><p className="day-card-date font-display"><span>{say.week(on)}</span><span>{date}</span><span>{year}</span></p><p className="day-card-day">{say.day(LAST)}</p></div>; };

/** Where their table is kept: on this phone, or, in Belluh, with the two of them (src/lib/deck.ts, dinnerOf) */
export interface Keeps { read: () => Pick<Table, 'owner' | 'key'> | null; save: (t: Table) => void }
/** Theirs: the date, the invitation, and the list */
export const Ours: React.FC<{ say: Say; d: string; names: [string, string]; setNames: (n: [string, string]) => void; post: { busy: boolean; note: string | null; label: string; go: (what: string, text: string, draw: (k: any) => Promise<Blob | null>) => Promise<void> }; keeps?: Keeps; /** In Belluh, for whoever hasn't got it for good yet: what it costs, and how to */ ever?: { line: string; buy: () => void } | null; onBack?: () => void; h1?: boolean }> = ({ say, d, names, setNames, post, keeps, ever, onBack, h1 }) => {
  const { W, f, at } = say, [mine, setMine] = useState<Table | null>(null), [note, setNote] = useState<string | null>(null), [who, setWho] = useState<number | null>(null), on = lastDay(d), a = nameFrom(names[0]), b = nameFrom(names[1]), both = a && b ? `${a} & ${b}` : '', [asking] = useState(!both);
  // In Belluh it's the one the two of them have; one that was set on this phone before they came in goes along
  useEffect(() => { let off = false; const t = keptTable(), ours = keeps?.read(); if (ours) void tableId(ours.owner).then(id => { if (!off) setMine({ ...ours, id, a: names[0], b: names[1], d }); }); else if (t && t.d === d) { setMine(t); keeps?.save(t); if (!a || !b) setNames([t.a, t.b]); } return () => { off = true; }; }, [d]);
  const { list, again } = useComing(mine?.id ?? null, mine?.key ?? ''), all = list?.all ?? 0, picked = list?.guests.find(g => g.n === who);
  const make = async (): Promise<Table | null> => { if (!a || !b) return null; if (mine && mine.d === d && mine.a === a && mine.b === b) return mine; const owner = mine?.owner ?? letters(32), t: Table = { owner, id: await tableId(owner), key: mine?.key ?? newKey(), a, b, d }; if (keeps) keeps.save(t); else keepTable(t); setMine(t); setTwo({ me: a, them: b }); return t; };
  const text = f(W.text, { date: say.long(on), last: say.last });
  const invite = async () => { const t = await make(); if (!t) return; const how = await passOn(text, inviteLink(webOrigin(), at('/day'), t)); trackEvent('day_invited', { how: how === null ? 'closed' : how === 'shared' || how === 'copied' ? how : 'shown' }); setNote(how === 'copied' ? W.copiedAll : how === 'shared' || how === null ? null : how); };
  const picture = async () => { const t = await make(); await post.go('save-the-date', t ? `${text} ${inviteLink(webOrigin(), at('/day'), t)}` : text, async k => (await import('../../lib/day/print')).invitePicture({ ...k, save: W.save, names: both, week: say.week(on), date: say.long(on), day: say.day(LAST), bg: '#cdeedb', paper: '#ffffff' })); };
  const off = async () => { if (!mine || !picked) return; if ((await day.off(mine.id, mine.owner, picked.n)).data) { setWho(null); again(); } else setNote(W.trouble); };
  return (
    <div className="day-in is-dinner">
      <div className="day-top"><Title first={h1}>{f(W.end, { last: say.last, weekday: say.week(on) })}</Title><p className="day-sub">{mine && list ? <b data-testid="day-coming">{many(say, all)}</b> : f(W.endB, { date: say.long(on) })}</p></div>
      {all > 0 ? <><Brought say={say} list={list} onTap={setWho} /><p className="day-next" aria-live="polite">{picked ? <>{picked.name}: {W.things[picked.brings]} <button type="button" className="word-link" onClick={() => void off()}>{f(W.off, { name: picked.name })}</button></> : '\u00a0'}</p></> : <div className="day-mid"><Card say={say} names={asking && !mine ? <span className="day-card-two"><NameField say={say} i={0} names={names} set={setNames} /><NameField say={say} i={1} names={names} set={setNames} /></span> : both} d={d} /></div>}
      <div className="day-low">
        {(note || post.note) && <p className="day-note" role="status">{note || post.note}</p>}
        <div className="grid w-full grid-cols-2 gap-2.5"><button type="button" disabled={!both} onClick={() => void invite()} className="deck-btn bg-slate-900 text-white hover:bg-black disabled:hover:bg-slate-900" data-testid="day-invite">{all ? W.more : W.invite}</button><button type="button" disabled={post.busy} onClick={() => void picture()} className="deck-btn bg-white text-slate-900 hover:bg-slate-50" data-testid="day-post">{post.label}</button></div>
        <div className="day-links">{ever && <button type="button" onClick={ever.buy} className="word-link" data-testid="day-ever">{ever.line}</button>}{onBack && <button type="button" onClick={onBack} className="word-link">{say.day(dayNumber(localDate(d)) ?? 1)}</button>}</div>
      </div>
    </div>
  );
};

/** A guest: are you coming, with what, and then what day are you two on? */
export const Guest1: React.FC<{ say: Say; i: Invitation; onOwn: () => void }> = ({ say, i, onOwn }) => {
  const { W, f } = say, on = lastDay(i.d), [going, setGoing] = useState<Going | null>(null), [step, setStep] = useState<'asked' | 'what'>('asked'), [brings, setBrings] = useState<number | null>(null), [name, setName] = useState(''), [busy, setBusy] = useState(false), [note, setNote] = useState<string | null>(null), [who, setWho] = useState<number | null>(null);
  useEffect(() => { setGoing(goingTo(i.id)); }, [i.id]);
  const { list, again } = useComing(i.id, i.key), picked = list?.guests.find(g => g.n === who), all = list?.all ?? 0;
  const come = async () => {
    const n = nameFrom(name); if (!n || brings === null || busy) return; setBusy(true); setNote(null); const mine = going?.mine ?? letters(32), r = await day.come(i.id, mine, await seal({ n }, i.key, 'day-guest'), brings); setBusy(false);
    if (r.data?.n) { const g = { id: i.id, mine, n: r.data.n, name: n, brings }; keepGoing(g); setGoing(g); trackEvent('day_coming', { brings }); again(); } else setNote(r.data?.full ? W.full : W.trouble);
  };
  const leave = async () => { if (!going) return; if ((await day.off(i.id, going.mine, going.n)).data) { dropGoing(i.id); setGoing(null); setStep('asked'); again(); } };
  if (going) return (
    <div className="day-in is-dinner" data-testid="day-in-list">
      <div className="day-top"><Title first>{W.seen}</Title><p className="day-sub"><b data-testid="day-coming">{many(say, Math.max(1, all))}</b></p></div>
      <Brought say={say} list={list ?? { all: 1, guests: [going] }} onTap={setWho} />
      <p className="day-next" aria-live="polite">{picked ? <>{picked.name}: {W.things[picked.brings]}{picked.n === going.n && <> <button type="button" className="word-link" onClick={() => void leave()}>{f(W.off, { name: picked.name })}</button></>}</> : f(W.endB, { date: say.long(on) })}</p>
      <div className="day-low"><p className="day-and font-display">{W.and}</p><button type="button" onClick={onOwn} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="day-own">{W.go}</button></div>
    </div>
  );
  return (
    <form className="day-in is-dinner" onSubmit={e => { e.preventDefault(); if (step === 'asked') setStep('what'); else void come(); }}>
      <div className="day-top"><Title first>{step === 'asked' ? `${i.a} & ${i.b}` : W.bring}</Title>{step === 'asked' && <p className="day-sub">{f(W.dinner, { date: say.full(on) })} {f(W.dinnerB, { last: say.last })}</p>}</div>
      {step === 'asked' ? (all > 0 ? <><Brought say={say} list={list} onTap={setWho} /><p className="day-next" aria-live="polite">{picked ? <>{picked.name}: {W.things[picked.brings]}</> : many(say, all)}</p></> : <div className="day-mid"><Card say={say} names="" d={i.d} /></div>)
        : <div className="day-mid"><div className="day-things" role="radiogroup" aria-label={W.bring}>{THINGS.map((e, k) => <button key={e} type="button" role="radio" aria-checked={brings === k} aria-label={W.things[k]} title={W.things[k]} onClick={() => setBrings(k)}><Big e={e} className="w-full h-auto" /></button>)}</div><input className="day-field" value={name} onChange={e => setName(e.target.value)} placeholder={W.you} aria-label={W.you} maxLength={24} autoComplete="given-name" enterKeyHint="done" data-testid="day-guest" /></div>}
      <div className="day-low">{note && <p className="day-note" role="alert">{note}</p>}<button type="submit" disabled={step === 'what' && (busy || brings === null || !nameFrom(name))} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="day-yes">{step === 'asked' ? W.yes : W.put}</button></div>
    </form>
  );
};

