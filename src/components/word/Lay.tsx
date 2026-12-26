// Setting a table (docs/dont-say-it.md): one person or everybody, two first names at most, what a slip costs. Then the phone's own share sheet, and
// whoever opens the link is playing. Or nothing is sent at all, and one phone keeps the score.
import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/word';
import Phrased from '../Phrased';
import { DARK, WHITE } from './Slips';
import { Big, Emoji } from '../../lib/emoji3d';
import { webOrigin } from '../../lib/address';
import { askHash, newKey, seal } from '../../lib/ask/quiz';
import { nameFrom } from '../../lib/invite';
import { keptTwo, setTwo } from '../../lib/two';
import { words as server } from '../../lib/word/api';
import { dayIn, zone } from '../../lib/word/day';
import { keepHere, keepSat, type Sat } from '../../lib/word/keep';
import type { Table } from '../../lib/word/table';
import { trackEvent } from '../../services/analytics';
import { wordsId } from '../../i18n/locale';

const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
export const makeId = (n: number): string => { let s = ''; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 248 && s.length < n) s += LETTERS[b % 31]; return s; };
/** Out through the phone's own share sheet, or onto the clipboard. The address, when neither works; null when they closed it again. */
export async function passOn(text: string, url: string): Promise<'shared' | 'copied' | string | null> {
  try { if (navigator.share && window.matchMedia('(pointer: coarse)').matches) { await navigator.share({ text, url }); return 'shared'; } } catch (e) { if ((e as Error)?.name === 'AbortError') return null; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); return 'copied'; } catch { return url; }
}
/** The next night the party is on: New Year's Eve, while it's still to come */
export const eveFrom = (today: string): string | null => { const y = today.slice(0, 4), eve = `${y}-12-31`; return today < eve && today >= `${y}-12-01` ? eve : null; };

const Lay: React.FC<{ /** Has today's word been seen here */ looked: boolean; /** Straight to a whole table, on New Year's Eve */ eve?: boolean; /** Names that are known, from inside Belluh */ who?: { me: string; them: string }; bg: string; onDone: (s: Sat | 'here', note: string | null) => void; onClose: () => void }> = ({ looked, eve, who, bg, onDone, onClose }) => {
  const T = useUi(words), { f, lang, country, at, date } = useI18n(), list = wordsId(lang, country), today = dayIn(zone()), night = eveFrom(today);
  const [kind, setKind] = useState<'two' | 'many' | null>(eve ? 'many' : who?.them ? 'two' : null), [me, setMe] = useState(who?.me ?? ''), [them, setThem] = useState(who?.them ?? ''), [cost, setCost] = useState(0), [day, setDay] = useState(eve && night ? night : today), [note, setNote] = useState<string | null>(null), [busy, setBusy] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (who) return; const t = keptTwo(); if (t) { setMe(m => m || t.me); setThem(x => x || t.them); } }, []);
  useEffect(() => { const was = document.body.style.overflow; document.body.style.overflow = 'hidden'; box.current?.focus(); const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); return () => { document.body.style.overflow = was; window.removeEventListener('keydown', key); }; }, []);
  const two = kind === 'two', a = nameFrom(me), b = two ? nameFrom(them) : '', ok = !!a && (!two || !!b), costs = two ? T.costs2 : T.costsN, price = costs[cost] ?? costs[0];
  // Everything about it is made here and left with the server while the share sheet is still opening
  const ready = useRef<{ of: string; id: string; key: string; mine: string; made: Promise<boolean> } | null>(null);
  const prepare = () => {
    if (!ok) return null; const of = [a, b, cost, day, kind].join('|'); if (ready.current?.of === of) return ready.current; const old = ready.current; if (old) void old.made.then(x => { if (x) void server.rise(old.id, old.mine, 1); });
    const id = makeId(12), mine = makeId(32), key = newKey(), made = (async () => { const [card, name] = await Promise.all([seal({ a, ...(b ? { m: b } : {}), c: cost }, key, 'card'), seal({ n: a }, key, 'seat')]); for (let i = 0; i < 3; i++) { const r = await server.lay({ id, mine, two, card, name, lang: list, tz: zone(), day, looked: looked && day === today }); if (r.data?.rev) return true; if (r.data?.many || (r.status >= 400 && r.status < 500 && i)) return false; await new Promise(q => setTimeout(q, 500 * (i + 1))); } return false; })();
    ready.current = { of, id, key, mine, made }; return ready.current;
  };
  const send = async () => {
    const r = prepare(); if (!r || busy) return; setBusy(true); setNote(null); const url = `${webOrigin()}${at('/dare')}${askHash(r.id, r.key)}`, how = await passOn(two ? f(T.text, { cost: price[1] }) : T.textAll, url); if (how === null) { setBusy(false); return; }
    if (!(await r.made)) { ready.current = null; setBusy(false); setNote(T.failed); return; }
    if (two) setTwo({ me: a, them: b }); const s = { id: r.id, key: r.key, mine: r.mine, own: true, two, me: a, them: b }; keepSat(s); trackEvent('word_laid', { two, cost, later: day !== today }); onDone({ ...s, at: Date.now() }, how === 'shared' ? null : how === 'copied' ? (two ? f(T.copied, { name: b }) : T.copiedAll) : how);
  };
  const alone = () => {
    if (!ok) return; const now = looked ? Date.now() : null, t: Table = { two, list, tz: zone(), from: day, cost, seats: [{ n: 1, name: a, looked: now }, ...(two ? [{ n: 2, name: b, looked: now }] : [])], slips: [], me: 1, own: true };
    if (two) setTwo({ me: a, them: b }); keepHere(t); trackEvent('word_here', { two }); onDone('here', null);
  };
  const field = 'word-field font-display', chip = (on: boolean) => `word-chip ${on ? 'is-on' : ''}`;
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={T.who} data-app data-testid="lay" data-kind={kind ?? ''} className="fixed inset-0 z-[120] font-sans text-slate-900 focus:outline-none overflow-y-auto overflow-x-hidden [word-break:auto-phrase]" style={{ background: bg }}>
      <button type="button" onClick={onClose} aria-label={T.close} className="fixed z-20 top-2 right-2 w-12 h-12 flex items-center justify-center hover:opacity-65"><X size={23} /></button>
      {!kind ? (
        <div className="lay-kinds"><h1 className="lay-ask font-display"><Phrased text={T.who} /></h1>
          {([['two', '💋', T.one, '#ffa9c8'], ['many', '🎤', T.many, '#ffd35c']] as const).map(([k, e, say, c]) => <button key={k} type="button" onClick={() => { setKind(k); setCost(0); }} className="lay-kind" style={{ background: c }} data-testid={`lay-${k}`}><Big e={k === 'two' ? T.costs2[0][0] : e} className="lay-pic" /><span className="font-display">{say}</span></button>)}
        </div>
      ) : (
        <div className="lay-form"><h1 className="lay-ask font-display"><Phrased text={T.who} /></h1>
          <div className={`grid gap-2.5 items-end ${two ? 'grid-cols-2' : ''}`}>
            <label className="min-w-0"><span className="word-label">{T.yourName}</span><input value={me} onChange={e => setMe(e.target.value)} maxLength={24} autoComplete="given-name" className={field} data-testid="lay-me" /></label>
            {two && <label className="min-w-0"><span className="word-label">{T.them}</span><input value={them} onChange={e => setThem(e.target.value)} maxLength={24} autoComplete="off" className={field} data-testid="lay-them" /></label>}
          </div>
          <fieldset className="mt-6"><legend className="word-label">{T.price}</legend><div className="flex flex-wrap gap-2">{costs.map(([e, say], i) => <button key={say} type="button" onClick={() => setCost(i)} aria-pressed={cost === i} className={chip(cost === i)} data-testid={`cost-${i}`}><Emoji e={e} size={22} now />{say}</button>)}</div></fieldset>
          {!two && night && <fieldset className="mt-6"><legend className="word-label">{T.when}</legend><div className="flex flex-wrap gap-2">{[today, night].map(d => <button key={d} type="button" onClick={() => setDay(d)} aria-pressed={day === d} className={chip(day === d)} data-testid={`night-${d}`}>{date(new Date(`${d}T12:00:00`), { month: 'long', day: 'numeric' })}</button>)}</div></fieldset>}
          <div className="mt-8 grid gap-2.5"><button type="button" onPointerDown={() => void prepare()} onClick={() => void send()} disabled={!ok || busy} className={DARK} data-testid="lay-send">{two ? (b ? f(T.dare, { name: b }) : T.play) : T.dareAll}</button>
            {day === today && <button type="button" onClick={alone} disabled={!ok || busy} className={WHITE} data-testid="lay-here">{T.phone}</button>}</div>
          <p className="mt-3 min-h-[1.5rem] text-center text-[15px] font-semibold leading-snug [overflow-wrap:anywhere]" role="status">{note}</p>
        </div>
      )}
    </div>
  );
};
export default Lay;
