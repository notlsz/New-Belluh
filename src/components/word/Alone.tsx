// Today's word for whoever is by themselves with it: on belluh.com/word, and in Belluh while the other one isn't there yet (docs/dont-say-it.md). The
// curtain, the word, owning up, posting it, and from there a game with somebody, which then has the screen to itself.
import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import { useHome } from './useHome';
import words from '../../i18n/ui/word';
import Curtain from './Curtain';
import Phrased from '../Phrased';
import { Clock, Top } from './Said';
import { BIG, DARK, WHITE } from './Slips';
import { usePost } from './usePost';
import { Emoji } from '../../lib/emoji3d';
import { buzz } from '../../lib/buzz';
import { go } from '../../lib/go';
import { words as server } from '../../lib/word/api';
import { colorOf, dayIn, endOf, wordOf, zone } from '../../lib/word/day';
import { useList } from '../../lib/word/list';
import { alone, here, keepAlone, lastAlone, sat, type Alone as Mine, type Sat } from '../../lib/word/keep';
import { leaveWayIn } from '../../lib/word/ours';
import { trackEvent } from '../../services/analytics';

const Lay = React.lazy(() => import('./Lay')), Linked = React.lazy(() => import('./Linked')), Here = React.lazy(() => import('./Here'));
export type Want = 'lay' | 'eve' | null;
/** Before the browser has said what day it is */
export const GROUND = '#cdeedb';

const Alone: React.FC<{
  /** The site's own bar, on the page */ nav?: React.ReactNode; onClose?: () => void; want: Want; onWant: (w: Want) => void; onGame?: (on: boolean) => void; onGround?: (bg: string) => void; onStart: () => void;
  /** In Belluh already: who the two are, and how the other one gets in behind the link */ inside?: { me: string; them: string; invite: () => Promise<string | null> };
}> = ({ nav, onClose, want, onWant, onGame, onGround, onStart, inside }) => {
  const T = useUi(words), { f, num } = useI18n(), { list: id } = useHome(T), post = usePost(), list = useList(id);
  // What day it is isn't known until this runs in somebody's browser: the page arrives with the curtain down
  const [day, setDay] = useState<string | null>(null), [me, setMe] = useState<Mine | null>(null), [pop, setPop] = useState(false), [world, setWorld] = useState<number | null>(null), [out, setOut] = useState<Sat[]>([]), [phone, setPhone] = useState(false), [open, setOpen] = useState<Sat | 'here' | null>(null), [note, setNote] = useState<string | null>(null);
  const look = () => { const d = dayIn(zone()); setDay(d); setMe(alone(d)); setOut(sat()); setPhone(!!here()); };
  useEffect(() => { look(); const back = () => { if (!document.hidden) look(); }; document.addEventListener('visibilitychange', back); return () => document.removeEventListener('visibilitychange', back); }, []);
  const bg = me && day ? colorOf(day) : GROUND, n = me?.said.length ?? 0; useEffect(() => onGround?.(bg), [bg]); useEffect(() => onGame?.(!!open), [!!open]);
  const entry = useMemo(() => (day && list ? wordOf(list, day) : null), [day, list]), before = useMemo(() => (day && !me ? lastAlone(day) : null), [day, me]);
  // Somebody quick has it open before the day has been looked up
  const uncover = () => { const d = day ?? dayIn(zone()), x = { at: Date.now(), said: [] }; keepAlone(d, x); setDay(d); setMe(x); setPop(true); trackEvent('word_seen', { alone: true }); };
  const said = () => { if (!day || !me) return; const x = { ...me, said: [...me.said, Date.now()] }; keepAlone(day, x); setMe(x); buzz([12, 30, 22]); trackEvent('word_said', { alone: true }); void server.tick(id).then(r => { if (typeof r.data === 'number') setWorld(r.data); }); };
  const close = () => { setOpen(null); setNote(null); look(); }, x1 = onClose && <button type="button" onClick={onClose} aria-label={T.close} className="word-close"><X size={23} /></button>;
  // A game has the whole screen, and nothing lies under it
  if (open) return <div className="word-full" style={{ background: bg }} data-at="game"><React.Suspense fallback={null}>{open === 'here' ? <Here onClose={close} /> : <Linked key={open.id} sat={open} note={note} inside={!!inside} onClose={close} onStart={onStart} />}</React.Suspense></div>;
  return (
    <>
      <section className={`word-room ${nav ? 'is-page' : 'is-board'}`} style={{ background: bg }} data-testid="alone" data-at={me ? 'seen' : 'curtain'}>
        {me && nav}{me && x1}
        <div className="word-alone">
          {entry && day ? <Top word={entry[0]} line={entry[1]} bait={entry[2]} pop={pop} most={560}><p className="word-clock">{!n ? (pop ? <>{T.seen}<br /></> : null) : <>{f(T.soFar, { n: num(n) })}<br /></>}<Clock end={endOf(day, zone())} now={Date.now} onOver={() => { setPop(false); look(); }} /></p></Top> : <div className="flex-1" />}
          {n > 0 && <p className="alone-pics" aria-hidden="true">{Array.from({ length: Math.min(n, 14) }, (_, i) => <Emoji key={i} e="🤐" size={30} now />)}</p>}
          <div className="word-alone-do">
            <button type="button" onClick={() => { trackEvent('word_lay_start'); onWant('lay'); }} className={DARK} data-testid="play">{inside?.them ? f(T.dare, { name: inside.them }) : T.play}</button>
            <div className="grid grid-cols-2 gap-2.5"><button type="button" onClick={said} className={WHITE} data-testid="i-said">{T.mine}</button><button type="button" onClick={() => { if (day && entry) void post.go({ day, word: entry[0], pic: '🤐', mine: n }); }} disabled={post.busy} className={WHITE} data-testid="post">{post.busy ? T.posting : post.note ?? T.post}</button></div>
            <p className="min-h-[1.5rem] text-center text-[15.5px] font-semibold leading-snug" role="status">{world ? f(T.world, { n: num(world) }) : null}</p>
            {(out.length > 0 || phone) && <div className="flex flex-wrap justify-center gap-x-6">{phone && <button type="button" onClick={() => setOpen('here')} className="word-link" data-testid="still-here">{T.openAll}</button>}{out.slice(0, 3).map(s => <button key={s.id} type="button" onClick={() => setOpen(s)} className="word-link" data-testid="still-out">{s.two ? f(T.open, { name: s.them }) : T.openAll}</button>)}</div>}
          </div>
        </div>
        {!me && <Curtain onOpen={uncover} foot={o => <button type="button" onClick={o} className="deck-btn w-full bg-white text-slate-900 hover:bg-slate-100" data-testid="show">{T.show}</button>}>
          {nav && <button type="button" onClick={() => go('/')} className="word-mark is-in" aria-label="Belluh"><span className="font-display">Belluh</span></button>}{x1}
          <h1 className={`${BIG} word-cover`}><Phrased text={T.cover} /></h1><p className="curtain-sub">{T.coverB}</p>
          {before && before.x.said.length > 0 && <p className="mt-6 text-[16px] font-semibold text-white">{f(before.x.said.length === 1 ? T.p1 : T.pN, { n: num(before.x.said.length), x: '████' })}</p>}
        </Curtain>}
      </section>
      <React.Suspense fallback={<div className="fixed inset-0 z-[120]" style={{ background: bg }} />}>{want && <Lay looked={!!me} eve={want === 'eve'} who={inside} bg={bg} onClose={() => { onWant(null); look(); }} onDone={(s, x) => { setNote(x); setOpen(s); onWant(null); look(); if (inside && s !== 'here' && s.two) void leaveWayIn(s.id, s.key, s.mine, inside.invite); }} />}</React.Suspense>
    </>
  );
};
export default Alone;
