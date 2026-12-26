// A wall that everybody draws one person on (docs/draw-me.md). It's one link: for a story, a group chat, a birthday. Whoever it's of pulls the
// cloths one by one, guesses whose it is, and hangs it or throws it out; whoever drew on it sees what hangs.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/draw';
import Easel from './Easel';
import Phrased from '../Phrased';
import { Framed } from './Framed';
import { Paper, speedFor } from './Paper';
import { Plaque, PlaqueForm, usePlaque } from './Plaque';
import { Covered, Finish, Hall, Mark } from './Make';
import { passOn } from '../../lib/passOn';
import { DARK, HEAD, WHITE } from './Unveil';
import Burst from '../Burst';
import { buzz } from '../../lib/buzz';
import { calm } from '../../lib/useSeen';
import { nameFrom } from '../../lib/invite';
import { keptTwo } from '../../lib/two';
import { addressHere, webOrigin } from '../../lib/address';
import { draws, type Hung } from '../../lib/draw/api';
import { drewOn, dropDraw, keepDraw, keepDrewOn, keepKnown, knownOn, type Sent } from '../../lib/draw/keep';
import { post, wallPicture } from '../../lib/draw/print';
import { hashOf, newKey, open as unlock, quoteFrom, seal, WALL, workFrom, workOut, type Work } from '../../lib/draw/work';
import type { Drawing } from '../../lib/draw/ink';
import { trackEvent } from '../../services/analytics';

const FIELD = 'w-full h-[4.4rem] rounded-[1.6rem] bg-white px-6 font-display text-[1.8rem] leading-none text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-[3px] focus:ring-slate-900';
const BUTTER = WALL[1], colorAt = (n: number) => WALL[(n - 1) % WALL.length];
interface On extends Hung { work: Work }
/** What's come in, opened with the key; the same one isn't opened twice */
function useWorks(key: string) {
  const kept = useRef(new Map<number, Work | null>());
  return async (list: Hung[]): Promise<On[]> => { const out: On[] = []; for (const h of list) { if (!kept.current.has(h.n)) kept.current.set(h.n, workFrom(await unlock(h.sealed, key, 'work'))); const w = kept.current.get(h.n); if (w) out.push({ ...h, work: w }); } return out; };
}
const useSerif = () => () => { const p = document.createElement('span'); p.className = 'font-display'; document.body.appendChild(p); const s = getComputedStyle(p).fontFamily; p.remove(); return s; };

/** Opening one: a name, and it's up */
export const WallMake: React.FC<{ onOpen: (s: Sent) => void; onClose: () => void }> = ({ onOpen, onClose }) => {
  const T = useUi(words), W = T.wall, { lang } = useI18n(), [name, setName] = useState(''), [busy, setBusy] = useState(false), [note, setNote] = useState<string | null>(null), n = nameFrom(name);
  useEffect(() => { const t = keptTwo(); if (t) setName(t.me); }, []);
  const open = async () => {
    if (!n || busy) return; setBusy(true); setNote(null); const key = newKey(), r = await draws.leave('many', await seal({ m: n }, key, 'card'), null, lang); setBusy(false); if (!r.data) { setNote(T.failed); return; }
    const s: Sent = { kind: 'many', id: r.data.id, key, owner: r.data.owner, name: n, me: n, at: Date.now() }; keepDraw(s); trackEvent('draw_wall_opened'); onOpen(s);
  };
  return (
    <div role="dialog" aria-modal="true" aria-label={W.door} className="fixed inset-0 z-[120] font-sans text-slate-900 overflow-y-auto [word-break:auto-phrase]" style={{ background: BUTTER.bg, ['--hall' as any]: BUTTER.bg }} data-testid="wall-make">
      <button type="button" onClick={onClose} aria-label={T.close} className="absolute z-20 top-2 right-2 w-12 h-12 flex items-center justify-center hover:opacity-65"><X size={23} /></button>
      <form className="hall" style={{ minHeight: '100svh' }} onSubmit={e => { e.preventDefault(); void open(); }}><div className="hall-main"><div className="hall-frame"><Framed color={BUTTER.frame} paper={BUTTER.paper}><span className="absolute inset-0 flex items-center justify-center font-display text-[clamp(3rem,16vw,5rem)] leading-none text-slate-900/80" aria-hidden="true">?</span></Framed></div>
        <h1 className={`${HEAD} mt-7 text-[clamp(2.1rem,9.6vw,3.3rem)]`}>{W.name}</h1><p className="mt-2 text-[17px] text-slate-800">{W.nameB}</p><input id="wall-name" value={name} onChange={e => setName(e.target.value.slice(0, 24))} aria-label={T.your} autoComplete="given-name" autoCapitalize="words" spellCheck={false} enterKeyHint="go" className={`${FIELD} mt-6 text-center`} /></div>
        <div className="hall-foot"><p className="min-h-[1.4rem] pb-1 text-[15px] font-semibold" role="status">{note}</p><button type="submit" disabled={!n || busy} className={DARK} data-testid="wall-open">{W.open}</button></div></form>
    </div>
  );
};

/** The owner's: everything that's come in */
export const WallOwn: React.FC<{ sent: Sent; onClose: () => void }> = ({ sent, onClose }) => {
  const T = useUi(words), W = T.wall, { f, num, at, lang } = useI18n(), { id, key, owner, name } = sent, opened = useWorks(key), serif = useSerif();
  const [works, setWorks] = useState<On[] | null>(null), [gone, setGone] = useState(false), [note, setNote] = useState<string | null>(null), [look, setLook] = useState<number | null>(null), [known, setKnown] = useState(() => knownOn(id)), [sure, setSure] = useState(false), [poster, setPoster] = useState<File | null>(null), lookingAt = useRef<number | null>(null); lookingAt.current = look;
  const poll = useRef<() => void>(() => {});
  useEffect(() => {
    let off = false, t = 0, quiet = 0, was = -1;
    const go = async () => { clearTimeout(t); if (off || document.hidden) return; const r = await draws.wall(id, { owner }); if (off) return; if (r.status === 404) { setGone(true); return; } if (r.data) { const all = await opened(r.data.works); if (off) return; if (all.length > was && was >= 0) { buzz([18, 60, 18]); quiet = 0; } was = all.length; setWorks(all); } t = window.setTimeout(go, Math.min(4000 + quiet++ * 900, 40_000)); };
    poll.current = () => void go(); void go(); const back = () => { if (!document.hidden) { quiet = 0; void go(); } }; document.addEventListener('visibilitychange', back); return () => { off = true; clearTimeout(t); document.removeEventListener('visibilitychange', back); };
  }, [id]);
  const url = `${webOrigin()}${at('/wall')}${hashOf(id, key)}`, hung = (works ?? []).filter(w => w.hung), under = (works ?? []).filter(w => w.hung === null), all = Object.keys(known).length, right = Object.values(known).filter(Boolean).length;
  const share = async () => { const r = await passOn(W.text, url); if (r === null) return; if (r !== 'shared') setNote(r === 'copied' ? W.copied : r); trackEvent('draw_wall_sent'); };
  // What's posted once there's something to show; before that, the empty frame that asks for it
  const count = hung.length; useEffect(() => { let off = false; setPoster(null); if (!works) return; const cjk = ['ja', 'zh', 'ko'].includes(lang), base = { bg: BUTTER.bg, cjk, serif: serif(), foot: addressHere(at('/draw')) }; void wallPicture(count ? { ...base, head: f(W.title, { name }), works: hung.map(w => ({ drawing: w.work.drawing, frame: colorAt(w.n).frame, paper: colorAt(w.n).paper, name: w.work.artist })) } : { ...base, head: `${W.me}\n${W.ten}`, works: [] }).then(b => { if (b && !off) setPoster(new File([b], 'belluh.jpg', { type: 'image/jpeg' })); }); return () => { off = true; }; }, [count, !!works]);
  const story = async () => { if (!poster) return; try { await navigator.clipboard.writeText(url); setNote(W.copied); } catch { /* the picture still goes */ } const r = await post(poster, count ? '' : url); if (r) trackEvent('draw_wall_posted', { n: count }); };
  const decide = async (n: number, yes: boolean) => { setWorks(ws => (ws ?? []).flatMap(w => (w.n === n ? (yes ? [{ ...w, hung: true }] : []) : [w]))); setLook(null); await draws.hang(id, owner, n, yes); };
  if (gone) return <Room onClose={onClose}><Hall bg={BUTTER.bg} foot={<button type="button" onClick={() => { dropDraw(id); onClose(); }} className={DARK}>{T.done}</button>}><Covered room={BUTTER} /><h1 className={`${HEAD} mt-7 text-[clamp(2.1rem,9.6vw,3.3rem)]`}>{W.closed}</h1></Hall></Room>;
  const now = look === null ? null : (works ?? []).find(w => w.n === look) ?? null;
  return (
    <Room onClose={onClose}>
      <div className="absolute inset-0 overflow-y-auto overflow-x-hidden" style={{ background: BUTTER.bg }} data-testid="wall-own" data-n={works?.length ?? -1}><div className="wall">
        <h1 className={`${HEAD} text-[clamp(2.2rem,10vw,4rem)] pr-10`}>{works && !works.length ? W.none : f(W.title, { name })}</h1>
        <p className="mt-3 text-[17px] leading-[1.42] text-slate-800 [text-wrap:pretty]" aria-live="polite">{works && !works.length ? W.noneB : under.length ? W.under : all ? f(W.score, { n: num(right), all: num(all) }) : '\u00a0'}</p>
        {works && !works.length ? <div className="hall-frame mx-auto mt-8"><Framed color={BUTTER.frame} paper={BUTTER.paper}><span className="absolute inset-0 flex items-center justify-center px-[10%] text-center font-display text-[clamp(1.6rem,8vw,2.6rem)] leading-[1.05] text-slate-900">{W.me}</span></Framed></div> : (
          <ul className="wall-grid">{[...under, ...hung].map(w => { const c = colorAt(w.n); return <li key={w.n}><button type="button" onClick={() => setLook(w.n)} className="wall-work" data-testid={w.hung ? 'hung' : 'under'} data-n={w.n} aria-label={w.hung ? f(T.by, { muse: w.work.muse, artist: w.work.artist }) : W.who}><Framed small color={c.frame} paper={c.paper} cloth={w.hung ? null : c.cloth}>{w.hung && <Paper drawing={w.work.drawing} />}</Framed><span className="wall-name">{w.hung ? w.work.artist : '?'}</span></button></li>; })}</ul>
        )}
        <div className="wall-foot"><p className="min-h-[1.5rem] pb-1 text-center text-[15px] font-semibold leading-snug [overflow-wrap:anywhere]" role="status">{note}</p>
          <div className="grid sm:grid-cols-2 gap-2.5"><button type="button" onClick={() => void share()} className={DARK} data-testid="wall-link">{W.link}</button><button type="button" onClick={() => void story()} disabled={!poster} className={`${WHITE} disabled:opacity-60`} data-testid="wall-story">{count ? W.post : W.story}</button></div>
          <button type="button" onClick={async () => { if (!sure) { setSure(true); return; } await draws.drop(id, owner); dropDraw(id); onClose(); }} className="mt-1 h-12 w-full text-[15.5px] font-semibold hover:opacity-65" data-testid="wall-down">{sure ? W.sure : W.down}</button></div>
      </div></div>
      {now && <Guess key={now.n} on={now} names={[...new Set((works ?? []).map(w => w.work.artist))]} asked={now.hung === null} onKnown={yes => { keepKnown(id, now.n, yes); setKnown(knownOn(id)); }} onDecide={yes => void decide(now.n, yes)} onClose={() => setLook(null)} />}
    </Room>
  );
};
const Room: React.FC<{ onClose: () => void; children: React.ReactNode }> = ({ onClose, children }) => {
  const T = useUi(words);
  useEffect(() => { const was = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = was; }; }, []);
  return <div role="dialog" aria-modal="true" aria-label={T.wall.door} className="fixed inset-0 z-[120] font-sans text-slate-900 overflow-hidden [word-break:auto-phrase]">{children}<button type="button" onClick={onClose} aria-label={T.close} className="absolute z-20 top-2 right-2 w-12 h-12 flex items-center justify-center hover:opacity-65"><X size={23} /></button></div>;
};

/** One of them, up close: the cloth, the ten seconds, and whose it is */
const Guess: React.FC<{ on: On; names: string[]; asked: boolean; onKnown: (right: boolean) => void; onDecide: (hang: boolean) => void; onClose: () => void }> = ({ on, names, asked, onKnown, onDecide, onClose }) => {
  const T = useUi(words), W = T.wall, { f } = useI18n(), P = usePlaque(), room = colorAt(on.n), { work } = on, [stage, setStage] = useState<'covered' | 'falling' | 'playing' | 'ask' | 'told'>(asked ? 'covered' : 'told'), [said, setSaid] = useState<string | null>(null);
  // Four to choose from is a guess; with only one or two on the wall there's nothing to guess
  const some = useMemo(() => { const rest = names.filter(n => n !== work.artist).sort(() => Math.random() - .5).slice(0, 5); return [work.artist, ...rest].sort(() => Math.random() - .5); }, [on.n]), easy = names.length < 3, right = said === work.artist;
  const pull = () => { if (stage !== 'covered') return; buzz([30, 30, 60]); setStage('falling'); window.setTimeout(() => setStage('playing'), calm() ? 60 : 640); };
  const guess = (n: string) => { setSaid(n); setStage('told'); onKnown(n === work.artist); buzz(n === work.artist ? [20, 40, 90] : 30); trackEvent('draw_guessed', { right: n === work.artist }); };
  return (
    <div className="absolute inset-0 z-30 overflow-y-auto overflow-x-hidden" style={{ background: room.bg }} data-testid="guess" data-stage={stage}>
      {right && <Burst emoji={['💗', '✨', '🎉']} />}
      <button type="button" onClick={onClose} aria-label={T.close} className="absolute z-20 top-2 right-2 w-12 h-12 flex items-center justify-center hover:opacity-65"><X size={23} /></button>
      <div className="finish"><div className={`finish-frame ${stage === 'covered' ? 'cursor-pointer' : ''}`} onClick={pull}><Framed color={room.frame} paper={room.paper} cloth={stage === 'covered' || stage === 'falling' ? room.cloth : null} off={stage === 'falling'}>{stage !== 'covered' && stage !== 'falling' && <Paper drawing={work.drawing} play={stage === 'playing' ? speedFor(work.drawing, 4.2) : 0} onPlayed={() => { if (stage === 'playing') setStage(easy ? 'told' : 'ask'); }} label={P.by(work)} />}</Framed></div>
        <div className="finish-side">
          {(stage === 'covered' || stage === 'falling') && <button type="button" onClick={pull} className={DARK} data-testid="guess-pull">{T.pull}</button>}
          {stage === 'playing' && <button type="button" onClick={() => setStage(easy ? 'told' : 'ask')} className="block mx-auto h-11 px-4 text-[15.5px] font-semibold text-slate-800">{T.skip}</button>}
          {stage === 'ask' && <><h1 className={`${HEAD} text-[2rem] md:text-[2.6rem]`}>{W.who}</h1><div className="mt-4 flex flex-wrap gap-2">{some.map(n => <button key={n} type="button" onClick={() => guess(n)} className="draw-chip" data-testid="name">{n}</button>)}</div></>}
          {stage === 'told' && <>{said && <h1 className={`${HEAD} text-[2rem] md:text-[2.6rem] mb-3.5`} role="status" data-testid="told">{right ? W.knew : f(W.was, { artist: work.artist })}</h1>}<Plaque work={work} className="plaque-in" /><div className="mt-5 grid grid-cols-2 gap-2.5"><button type="button" onClick={() => onDecide(false)} className={WHITE} data-testid="bin">{W.bin}</button><button type="button" onClick={() => (asked ? onDecide(true) : onClose())} className={DARK} data-testid="hang-it">{asked ? W.hang : T.done}</button></div></>}
        </div></div>
    </div>
  );
};

/** Whoever got the link: ten seconds, a name, and then what else hangs there */
export const WallVisit: React.FC<{ id: string; sealKey: string; onOwn: () => void }> = ({ id, sealKey, onOwn }) => {
  const T = useUi(words), W = T.wall, { f } = useI18n(), opened = useWorks(sealKey);
  const [state, setState] = useState<'opening' | 'hello' | 'easel' | 'plaque' | 'done' | 'full' | 'closed' | 'broken'>('opening'), [name, setName] = useState(''), [drawing, setDrawing] = useState<Drawing | null>(null), [tries, setTries] = useState(1), [quote, setQuote] = useState(''), [artist, setArtist] = useState(''), [works, setWorks] = useState<On[]>([]), [note, setNote] = useState<string | null>(null), [busy, setBusy] = useState(false), hour = useRef(12);
  const load = async () => {
    const mine = drewOn(id), r = await draws.wall(id, mine ? { mine } : {}); if (r.status === 404) { setState('closed'); return; } if (!r.data) { setState('broken'); return; }
    const card = await unlock(r.data.card, sealKey, 'card'), n = nameFrom(typeof card?.m === 'string' ? card.m : ''); if (!n) { setState('closed'); return; } setName(n); setWorks(await opened(r.data.works)); setState(mine ? 'done' : r.data.full ? 'full' : 'hello');
  };
  useEffect(() => { const t = keptTwo(); if (t) setArtist(t.me); void load(); }, [id]);
  const a = nameFrom(artist), add = async () => {
    if (!drawing || !a || busy) return; setBusy(true); setNote(null); const w: Work = { drawing, quote: quoteFrom(quote), muse: name, artist: a, tries, hour: hour.current }, r = await draws.add(id, await seal(workOut(w), sealKey, 'work')); setBusy(false);
    if (r.status === 404) { setState('closed'); return; } if (r.status === 409) { setState('full'); return; } if (!r.data) { setNote(T.failed); return; } keepDrewOn(id, r.data.mine); trackEvent('draw_hung'); setWorks(ws => [...ws, { n: r.data!.n, sealed: '', hung: null, work: w }]); setState('done'); void load();
  };
  const big = `${HEAD} mt-7 text-[clamp(2.2rem,10vw,3.5rem)]`;
  if (state === 'easel') return <Easel title={f(T.of, { name })} colors={BUTTER} onDone={d => { hour.current = new Date().getHours(); setDrawing(d); setState('plaque'); trackEvent('draw_drawn'); }} onClose={() => setState('hello')} />;
  if (state === 'plaque' && drawing) return <Finish drawing={drawing} room={BUTTER} form={<PlaqueForm quote={quote} onQuote={setQuote} ask={f(T.saysName, { name })} names={{ artist, onArtist: setArtist, askArtist: W.artist }} work={a ? { drawing, quote: '', muse: name, artist: a, tries, hour: hour.current } : null} />}>
    <div className="mt-5 grid grid-cols-2 gap-2.5"><button type="button" onClick={() => { setTries(n => n + 1); setState('easel'); }} className={WHITE}>{T.again}</button><button type="button" onClick={() => void add()} disabled={!a || busy} className={DARK} data-testid="wall-hang">{T.hang}</button></div><p className="min-h-[1.4rem] mt-2 text-center text-[15px] font-semibold" role="status">{note}</p></Finish>;
  if (state === 'hello') return <Hall mark bg={BUTTER.bg} testid="wall-hello" foot={<button type="button" onClick={() => { trackEvent('draw_wall_visit'); setState('easel'); }} className={DARK} data-testid="wall-go">{W.go}</button>}><div className="hall-frame"><Framed color={BUTTER.frame} paper={BUTTER.paper}><span className="absolute inset-0 flex items-center justify-center font-display text-[clamp(4rem,20vw,6rem)] leading-none text-slate-900/80" aria-hidden="true">?</span></Framed></div><h1 className={big}><Phrased text={f(W.draw, { name })} whole={[name]} /></h1><p className="mt-3 text-[17.5px] leading-[1.42] text-slate-800 [text-wrap:balance]">{f(W.drawB, { name })}</p></Hall>;
  if (state === 'done') { const others = works.filter(w => w.hung); return (
    <div className="absolute inset-0 overflow-y-auto overflow-x-hidden" style={{ background: BUTTER.bg }} data-testid="wall-done"><div className="wall"><Mark /><div className="text-center">{!others.length && <div className="hall-frame mx-auto mb-7 mt-4"><Framed color={BUTTER.frame} paper={BUTTER.paper} cloth={BUTTER.cloth} /></div>}<h1 className={`${HEAD} text-[clamp(2.2rem,10vw,3.8rem)]`}>{W.sent}</h1><p className="mt-3 text-[17.5px] leading-[1.42] text-slate-800 [text-wrap:balance]">{f(W.sentB, { name })}</p></div>
      {others.length > 0 && <><h2 className={`${HEAD} mt-10 text-[1.7rem]`}>{W.others}</h2><ul className="wall-grid">{others.map(w => { const c = colorAt(w.n); return <li key={w.n}><span className="wall-work"><Framed small color={c.frame} paper={c.paper}><Paper drawing={w.work.drawing} label={f(T.by, { muse: w.work.muse, artist: w.work.artist })} /></Framed><span className="wall-name">{w.work.artist}</span></span></li>; })}</ul></>}
      <div className="wall-foot"><button type="button" onClick={onOwn} className={DARK} data-testid="get-drawn">{W.too}</button></div></div></div>
  ); }
  const [title, body, act, run] = state === 'full' ? [W.full, W.fullB, W.door, onOwn] : state === 'broken' ? [T.broken, '', T.retry, () => { setState('opening'); void load(); }] : [W.closed, W.closedB, W.door, onOwn];
  if (state === 'opening') return <Hall mark bg={BUTTER.bg}><Covered room={BUTTER} className="hall-lively" /></Hall>;
  return <Hall mark bg={BUTTER.bg} testid="wall-shut" foot={<button type="button" onClick={run} className={DARK}>{act}</button>}><Covered room={BUTTER} /><h1 className={big}>{title}</h1>{body && <p className="mt-3 text-[17.5px] text-slate-800">{body}</p>}</Hall>;
};
