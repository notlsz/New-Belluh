// A letter for a later day (docs/day.md): written now, sealed on this phone, and held back by the server until its day. Who it's for gets the envelope at once and can do nothing but
// look at it. That's the point of it.
import React, { useEffect, useMemo, useState } from 'react';
import Title from '../front/Title';
import { Big } from '../../lib/emoji3d';
import { ems } from '../../lib/ems';
import { buzz } from '../../lib/buzz';
import { newKey } from '../../lib/ask/quiz';
import { passOn } from '../../lib/passOn';
import { webOrigin } from '../../lib/address';
import { nameFrom } from '../../lib/invite';
import { setTwo } from '../../lib/two';
import { day } from '../../lib/day/api';
import { letters as draw, letterLink, type Envelope } from '../../lib/day/link';
import { dropLetter, keepLetter, letters, type Sent } from '../../lib/day/keep';
import { forWhich, LONGEST, openLetter, opensOn, sealLetter, until } from '../../lib/day/letter';
import { oneDay, saveCalendar } from '../../lib/day/ics';
import { dayNumber, localDate } from '../../lib/deck';
import { urgent } from '../../lib/urgent';
import { trackEvent } from '../../services/analytics';
import type { DayMoreWords } from '../../i18n/ui/dayMore';
import type { Say } from './useSay';

/** The envelope: whose it is, the day it's for and how long that is */
export const Outside: React.FC<{ say: Say; M: DayMoreWords; e: Envelope; shake?: boolean; onTap?: () => void }> = ({ say, M, e, shake, onTap }) => {
  const left = until(e.on), what = say.day(e.day); return <button type="button" className="day-envelope" data-shake={shake ? '' : undefined} onClick={onTap} data-testid="letter-outside"><Big e="💌" className="day-envelope-pic" /><span className="day-envelope-day font-display" style={{ ['--ems' as any]: ems(what).toFixed(2) }}>{what}</span><span className="day-envelope-left">{left <= 0 ? say.long(localDate(e.on)!) : left === 1 ? M.letterSoon : say.f(M.letterWait, { days: say.days(left) })}</span></button>;
};
const calendarFor = (say: Say, M: DayMoreWords, e: Envelope) => { saveCalendar(oneDay(localDate(e.on)!, `letter-${e.id}`, say.f(M.letterFrom, { name: e.from }), letterLink(webOrigin(), say.at('/day'), e))); trackEvent('day_calendar', { from: 'letter' }); };

export interface Inside { keep: (e: Sent) => Promise<boolean>; hold: string; sent: string; done: string }
/** Writing one, and what's happened to the ones that are sealed */
const Letter: React.FC<{ say: Say; M: DayMoreWords; d: string; names: [string, string]; setNames: (n: [string, string]) => void; /** Between two who are both in Belluh: `keep` leaves it there for the other one, false when it couldn't be and a link has to do. What's said about it is said differently, too: there its key is kept with it. */ inside?: Inside; country: string; /** The day it's for when they came from one, and what it's called: a birthday, New Year's Day */ only?: { on: string; name: string }; onBack: () => void }> = ({ say, M, d, names, setNames, inside, country, only, onBack }) => {
  const { W, f, at, place } = say, days = useMemo(() => { const l = forWhich(localDate(d)!, new Date(), place).slice(0, 5); return only && !l.some(x => opensOn(x) === only.on) ? [{ day: dayNumber(localDate(d), localDate(only.on)!) ?? 1, on: localDate(only.on)! }, ...l] : l; }, [d, place, only?.on]), [pick, setPick] = useState(() => (only ? Math.max(0, days.findIndex(x => opensOn(x) === only.on)) : Math.max(0, days.findIndex(x => until(opensOn(x)) >= 14)))), [text, setText] = useState(''), [sent, setSent] = useState<Sent | null>(null), [note, setNote] = useState<string | null>(null), [busy, setBusy] = useState(false), [warned, setWarned] = useState(false), [them] = useState(nameFrom(names[1])), [had, setHad] = useState(() => letters().filter(l => until(l.on) > 0)), [there, setThere] = useState(false), x = days[pick], me = nameFrom(names[0]);
  const seal = async () => {
    if (!x || !text.trim() || !me || busy) return; setBusy(true); setNote(null);
    if (!warned) { const line = await urgent(text, country); if (line) { setNote(line); setWarned(true); setBusy(false); return; } }
    const key = newKey(), id = draw(12), mine = draw(32), r = await day.write(id, mine, await sealLetter(text.trim(), key), opensOn(x)); setBusy(false); if (!r.data?.ok) { setNote(W.trouble); return; }
    const e: Sent = { id, key, mine, from: me, to: nameFrom(names[1]), day: x.day, on: opensOn(x), at: Date.now() }; keepLetter(e); setHad(l => [e, ...l]); setSent(e); setText(''); setTwo({ me, them: nameFrom(names[1]) }); buzz([12, 60, 24]); trackEvent('day_letter', { days: until(e.on), inside: !!inside }); if (inside) setThere(await inside.keep(e));
  };
  const send = async (e: Sent) => { const how = await passOn(f(M.letterText, { date: say.long(localDate(e.on)!) }), letterLink(webOrigin(), at('/day'), e)); trackEvent('day_letter_sent', { how: how === null ? 'closed' : how === 'shared' || how === 'copied' ? how : 'shown' }); setNote(how === 'copied' ? f(W.copied, { name: e.to || '…' }) : how === 'shared' || how === null ? null : how); };
  const back = async (e: Sent) => { if (!(await day.unwrite(e.id, e.mine)).data) { setNote(W.trouble); return; } dropLetter(e.id); setHad(l => l.filter(y => y.id !== e.id)); setSent(null); setNote(M.letterOff); };
  if (sent) return <div className="day-in is-letter"><div className="day-top"><Title>{f(M.letterShut, { date: say.tight(say.long(localDate(sent.on)!)) })}</Title><p className="day-sub">{there ? inside!.hold : f(M.letterHold, { name: sent.to || W.them })}</p></div><div className="day-mid"><Outside say={say} M={M} e={sent} /></div>
    <div className="day-low">{note && <p className="day-note" role="status" data-testid="letter-note">{note}</p>}{there && !note && <p className="day-safe" data-testid="letter-there">{inside!.sent}</p>}{there ? <button type="button" onClick={onBack} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="letter-done">{inside!.done}</button> : <button type="button" onClick={() => void send(sent)} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="letter-send">{M.letterSend}</button>}
      <div className="day-links"><button type="button" onClick={() => { setSent(null); setThere(false); setNote(null); setWarned(false); }} className="word-link">{M.letterMore}</button><button type="button" onClick={() => void back(sent)} className="word-link" data-testid="letter-back">{M.letterBack}</button>{!there && <button type="button" onClick={onBack} className="word-link">{say.day(dayNumber(localDate(d)) ?? 1)}</button>}</div></div></div>;
  return <form className="day-in is-letter" onSubmit={e => { e.preventDefault(); void seal(); }}>
    <div className="day-top"><Title>{M.letter}</Title><p className="day-sub">{M.letterB}</p></div>
    <div className="day-tabs" role="radiogroup" aria-label={M.letterFor}>{days.map((v, i) => <button key={v.day} type="button" role="radio" aria-checked={i === pick} aria-selected={i === pick} onClick={() => setPick(i)}>{only?.on === opensOn(v) ? only.name : say.big(v)}</button>)}</div>
    <div className="day-paper"><textarea value={text} onChange={e => setText(e.target.value.slice(0, LONGEST))} placeholder={them ? f(M.letterDear, { name: them }) : M.letterDear0} aria-label={M.letter} className="font-display" data-testid="letter-text" />{x && <p>{say.full(x.on)}</p>}</div>
    <div className="day-low">{note && <p className="day-note" role="alert" data-testid="letter-note">{note}</p>}
      {(!me || !them) && <div className="day-pair">{!me || !names[0] ? <input className="day-field" value={names[0]} onChange={e => setNames([e.target.value, names[1]])} placeholder={W.you} aria-label={W.you} maxLength={24} autoComplete="given-name" data-testid="letter-me" /> : <input className="day-field" value={names[0]} onChange={e => setNames([e.target.value, names[1]])} aria-label={W.you} maxLength={24} data-testid="letter-me" />}<input className="day-field" value={names[1]} onChange={e => setNames([names[0], e.target.value])} placeholder={W.them} aria-label={W.them} maxLength={24} autoComplete="off" data-testid="letter-them" /></div>}
      <button type="submit" disabled={busy || !text.trim() || !me} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="letter-seal">{M.letterGo}</button>
      <div className="day-links">{had.slice(0, 2).map(h => <button key={h.id} type="button" onClick={() => { setNote(null); setSent(h); }} className="word-link">💌 {say.day(h.day)}</button>)}<button type="button" onClick={onBack} className="word-link">{say.day(dayNumber(localDate(d)) ?? 1)}</button></div></div>
  </form>;
};
export default Letter;

/** Whoever it's for. Before its day there's nothing to do but wait; on it, it opens. */
export const Received: React.FC<{ say: Say; M: DayMoreWords; e: Envelope; onReply: () => void; onGone: () => void; /** In Belluh the page around it has a heading of its own */ first?: boolean; /** What's said while it's shut, when that's not what the page says */ hold?: string; onOpen?: () => void }> = ({ say, M, e, onReply, onGone, first = true, hold, onOpen }) => {
  const { W, f } = say, [text, setText] = useState<string | null>(null), [shake, setShake] = useState(false), [note, setNote] = useState<string | null>(null), [busy, setBusy] = useState(false), left = until(e.on);
  useEffect(() => { let off = false; void day.letter(e.id).then(r => { if (!off && r.status === 200 && r.data === null) onGone(); }); trackEvent('day_opened', { what: 'letter', days: left }); return () => { off = true; }; }, [e.id]);
  const tap = async () => {
    if (left > 0) { buzz([8, 40, 8]); setShake(true); setNote(M.letterNot); setTimeout(() => setShake(false), 500); return; } if (busy) return; setBusy(true); const r = await day.letter(e.id); setBusy(false); if (r.status === 200 && r.data === null) { onGone(); return; }
    const t = r.data?.shut ? await openLetter(r.data.shut, e.key) : null; if (t) { buzz([12, 60, 24]); setText(t); trackEvent('day_letter_open', {}); onOpen?.(); } else setNote(r.data && !r.data.shut ? M.letterNot : W.trouble);
  };
  return <div className="day-in is-letter" data-testid="letter-in" data-open={text ? '' : undefined}>
    <div className="day-top"><Title first={first}>{f(M.letterFrom, { name: e.from })}</Title><p className="day-sub">{text ? say.big({ day: e.day, on: localDate(e.on)! }) : left > 0 ? hold ?? f(M.letterHold, { name: e.from }) : say.full(localDate(e.on)!)}</p></div>
    {text ? <div className="day-paper is-open"><p className="font-display" data-testid="letter-said">{text}</p></div> : <div className="day-mid"><Outside say={say} M={M} e={e} shake={shake} onTap={() => void tap()} /></div>}
    <div className="day-low">{note && !text && <p className="day-note" role="status" data-testid="letter-note">{note}</p>}
      {text ? <button type="button" onClick={onReply} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="letter-reply">{M.letterReply}</button> : left > 0 ? <button type="button" onClick={() => { calendarFor(say, M, e); setNote(W.calSaid); }} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="letter-cal">{M.letterCal}</button> : <button type="button" disabled={busy} onClick={() => void tap()} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="letter-open">{M.letterOpen}</button>}
      {!text && <button type="button" onClick={onReply} className="word-link" data-testid="letter-reply">{M.letterReply}</button>}</div></div>;
};
