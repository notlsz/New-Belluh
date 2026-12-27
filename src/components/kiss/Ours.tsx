// The kiss in Belluh, over whatever page they're on (docs/kiss.md): the same screen as belluh.com/kiss, in the colors the two of them wear and with their
// names on it. What it drew hangs in the museum before they've opened their eyes.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/kiss';
import Stage from './Stage';
import Bell, { useBell } from './Bell';
import { useFound } from './said';
import { usePost } from './usePost';
import { TwoLines, useSongLine } from './SongLine';
import { useSong } from './useSong';
import { chordsIn, LONG } from '../../lib/kiss/song';
import type { Kissing } from './useKiss';
import { ACTS, yearsOf, type Act } from '../../lib/kiss/kiss';
import { actAt } from '../../lib/kiss/where';
import { keepAct, keptAct } from '../../lib/kiss/keep';
import { mayHear } from '../../lib/kiss/ear';
import { toneOf } from '../../lib/kiss/print';
import { roomsOf, type One } from '../../lib/draw/who';
import { Emoji } from '../../lib/emoji3d';

const Scan = React.lazy(() => import('./Scan')), Song = React.lazy(() => import('./Song'));

export const tonesOf = (me: One, them: One | null) => { const r = roomsOf(me, them); return [toneOf(r.mine.frame), toneOf(r.theirs.frame)] as const; };
export function useAct(): [Act, (a: Act) => void] { const { place, own } = useI18n(), [act, set] = useState<Act>(() => { const x = keptAct(); return ACTS.includes(x as Act) ? x as Act : actAt(place, own); }); return [act, a => { keepAct(a); set(a); }]; }

const Ours: React.FC<{ me: One; them: One | null; theirName: string; kiss: Kissing; onClose: () => void; /** The other one isn't in Belluh yet, and they're standing right here */ invite?: () => Promise<string | null> }> = ({ me, them, theirName, kiss, onClose: close, invite }) => {
  const T = useUi(words), { f, num } = useI18n(), post = usePost(), line = useSongLine(), song = useSong(me.id, them?.id ?? null), [act, setAct] = useAct(), box = useRef<HTMLDivElement>(null), called = useRef(kiss.now), tones = tonesOf(me, them), names: [string, string] | null = theirName ? [me.name, them?.name ?? theirName] : null, i = ACTS.indexOf(act), { last, x } = kiss, year = kiss.day.slice(0, 4), [scan, setScan] = useState(false), [singing, setSinging] = useState(false), many = (song.now?.sung.length ?? 0) > 1;
  // Whoever comes from a notification is here before the server has said that it's now
  if (kiss.now) called.current = true;
  // The kiss is over, and the next one is at a moment nobody knows: may the phone say so? Then back to where they were.
  const bell = useBell(!!them), did = useRef(false), [after, setAfter] = useState<{ go: () => void } | null>(null), leave = (go: () => void) => { if (did.current && bell.ask) { bell.seen(); setAfter({ go }); } else go(); }, onClose = () => leave(close);
  useEffect(() => { const was = document.body.style.overflow; document.body.style.overflow = 'hidden'; box.current?.focus(); return () => { document.body.style.overflow = was; }; }, []);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key !== 'Escape' || singing) return; if (document.querySelector('[data-testid="scan"]')) setScan(false); else onClose(); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); });
  const nth = last?.nth ?? 0, years = last && yearsOf(last.hung.at, last.hung.kiss.ms), span = years ? f(T.span, { a: String(years[0]), b: String(years[1]) }) : null, found = useFound()(last?.hung.late), over = nth > 1 ? f(T.nth[i], { n: num(nth) }) : undefined, left = x?.owed ?? { me: 0, them: 0 };
  /** What's still owed, under each name: a picture and a number, so it needs no words */
  const owes = (n: number) => (n > 0 ? <span className="kiss-owes"><Emoji e="💋" size="1.5em" now /><b>×{num(n)}</b></span> : null);
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={T.name} data-app data-testid="kiss-day" className="fixed inset-0 z-[125] font-sans text-slate-900 focus:outline-none">
      <Stage className="is-over" h1={false} onClose={onClose} tones={tones} names={names} act={act} onAct={setAct} note={span ?? found} score={song.score} first={{ now: !mayHear(), head: called.current ? T.now : T.open[i], sub: called.current ? T.nowB : T.openB, go: T.openGo }} onDone={k => { did.current = true; song.add(k); kiss.done(k); }} head={called.current ? T.now : undefined} sub={called.current ? T.nowB : undefined} tags={[owes(left.me), owes(left.them)]}>
        {(k, again, played, hear) => { const c = played.from + chordsIn(k.ms), out = { kiss: k, played, tones, names, day: kiss.day, over: span ?? (kiss.day.slice(5) === '01-01' && (x?.today.length ?? 0) <= 1 ? f(T.first[i], { y: year }) : found ?? over) }; return <>
          <p className="text-[1.0625rem] font-medium leading-snug [text-wrap:balance]" data-testid="kiss-song">{last?.paid ? <span className="block" data-testid="kiss-paid">{f(last.paid === 1 ? T.paid1 : T.paidN, { n: num(last.paid) })}</span> : null}{c >= LONG ? line.whole(Math.max(1, song.songs.length)) : <TwoLines long={line.long(c)} next={line.more(c)} />}</p>
          {invite && <button type="button" onClick={() => setScan(true)} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="kiss-both">{T.too}</button>}
          {/* The first one has nothing before it to be heard with. From the second on, what they'd want to know is how it goes together. */}
          <div className="grid w-full grid-cols-2 gap-2.5">{many ? <button type="button" onClick={() => setSinging(true)} className="deck-btn bg-white text-slate-900 hover:bg-slate-50" data-testid="kiss-ours">{T.playOurs}</button> : <button type="button" onClick={again} className="deck-btn bg-white text-slate-900 hover:bg-slate-50" data-testid="again">{T.again}</button>}<button type="button" disabled={!!post.busy} onClick={() => void post.go(out)} className={`deck-btn ${invite ? 'bg-white text-slate-900 hover:bg-slate-50' : 'bg-slate-900 text-white hover:bg-black'}`} data-testid="post">{post.label}</button></div>
          <div className="flex flex-wrap justify-center gap-x-5">{hear}<button type="button" disabled={!!post.busy} onClick={() => void post.go(out, 'link')} className="word-link" data-testid="kiss-send">{T.send}</button>{many && <button type="button" onClick={again} className="word-link" data-testid="again">{T.again}</button>}</div>
        </>; }}
      </Stage>
      {singing && song.now && <React.Suspense fallback={null}><Song song={song} title={names ? `${names[0]} & ${names[1]}` : me.name} sides={id => (song.mine(id) ? tones : [tones[1], tones[0]])} onClose={() => setSinging(false)} /></React.Suspense>}
      {after && bell.state && <Bell tones={tones} name={them?.name ?? ''} state={bell.state} onState={bell.set} onClose={() => { const g = after.go; setAfter(null); g(); }} />}
      {scan && invite && <React.Suspense fallback={null}><Scan invite={invite} bg={tones[0].ground} onClose={() => setScan(false)} /></React.Suspense>}
    </div>
  );
};
export default Ours;
