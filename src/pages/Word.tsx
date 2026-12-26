// belluh.com/word: the word nobody can say today (docs/dont-say-it.md). A black screen, a finger, and whoever has seen what's behind it is playing. Then
// it's for them alone, for somebody they pick, or for a whole table. Nothing here needs an account.
import React, { useEffect, useMemo, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import { wordsId } from '../i18n/locale';
import words from '../i18n/ui/word';
import front from '../i18n/ui/wordFront';
import SiteNav from '../components/SiteNav';
import Phrased from '../components/Phrased';
import Go from '../components/front/Go';
import Title, { Lead } from '../components/front/Title';
import Eve from '../components/front/Eve';
import Curtain from '../components/word/Curtain';
import { Clock, Top } from '../components/word/Said';
import { BIG, DARK, WHITE } from '../components/word/Slips';
import { Emoji } from '../lib/emoji3d';
import { usePost } from '../components/word/usePost';
import { buzz } from '../lib/buzz';
import { words as server } from '../lib/word/api';
import { colorOf, dayIn, endOf, wordOf, zone, type List } from '../lib/word/day';
import { alone, here, keepAlone, lastAlone, sat, type Alone, type Sat } from '../lib/word/keep';
import { rememberCta, trackEvent } from '../services/analytics';
import { go } from '../lib/go';
import { hasSession } from '../site/routes';

const Lay = React.lazy(() => import('../components/word/Lay')), Linked = React.lazy(() => import('../components/word/Linked')), Here = React.lazy(() => import('../components/word/Here'));

const Word: React.FC<{ onGetStarted: () => void; onLogin: () => void }> = ({ onGetStarted, onLogin }) => {
  const T = useUi(words), F = useUi(front), { f, num, lang, country } = useI18n(), id = wordsId(lang, country), post = usePost();
  // What day it is isn't known until this runs in somebody's browser: the page arrives with the curtain down
  const [day, setDay] = useState<string | null>(null), [me, setMe] = useState<Alone | null>(null), [list, setList] = useState<List | null>(null), [pop, setPop] = useState(false), [world, setWorld] = useState<number | null>(null), [out, setOut] = useState<Sat[]>([]), [phone, setPhone] = useState(false);
  const [open, setOpen] = useState<Sat | 'here' | 'lay' | 'eve' | null>(null), [note, setNote] = useState<string | null>(null);
  const look = () => { const d = dayIn(zone()); setDay(d); setMe(alone(d)); setOut(sat()); setPhone(!!here()); };
  useEffect(() => {
    look(); void import('../components/word/Game').then(m => m.loadList(id)).then(setList).catch(() => {});
    const h = () => { const part = window.location.hash.slice(1); if (part !== 'new' && part !== 'eve') return; window.history.replaceState(window.history.state, '', window.location.pathname); setOpen(part === 'eve' ? 'eve' : 'lay'); }; h(); window.addEventListener('hashchange', h);
    const back = () => { if (!document.hidden) look(); }; document.addEventListener('visibilitychange', back); return () => { window.removeEventListener('hashchange', h); document.removeEventListener('visibilitychange', back); };
  }, []);
  const entry = useMemo(() => (day && list ? wordOf(list, day) : null), [day, list]), before = useMemo(() => (day && !me ? lastAlone(day) : null), [day, me]), start = () => { rememberCta('word'); if (hasSession()) window.location.assign('/'); else onGetStarted(); };
  const uncover = () => { if (!day) return; const x = { at: Date.now(), said: [] }; keepAlone(day, x); setMe(x); setPop(true); trackEvent('word_seen', { alone: true }); };
  const said = () => { if (!day || !me) return; const x = { ...me, said: [...me.said, Date.now()] }; keepAlone(day, x); setMe(x); buzz([12, 30, 22]); trackEvent('word_said', { alone: true }); void server.tick(id).then(r => { if (typeof r.data === 'number') setWorld(r.data); }); };
  const close = () => { setOpen(null); look(); };
  const n = me?.said.length ?? 0, bg = me && day ? colorOf(day) : '#cdeedb';
  // A game has the whole screen, and nothing lies under it
  if (open === 'here' || (open && typeof open === 'object')) return <main className="word-full font-sans" style={{ background: bg }} data-testid="word-page" data-at="game"><React.Suspense fallback={null}>{open === 'here' ? <Here onClose={close} /> : <Linked key={open.id} sat={open} note={note} onClose={close} onStart={start} />}</React.Suspense></main>;
  return (
    <main className="font-sans text-slate-900 [word-break:auto-phrase]" style={{ background: bg }} data-testid="word-page" data-at={me ? 'seen' : 'curtain'}>
      <section className="word-room is-page" style={{ background: bg }}>
        {me && <SiteNav clear onHome={() => go('/')} onLogin={onLogin} onGetStarted={onGetStarted} />}
        <div className="word-alone">
          {entry && day ? <Top word={entry[0]} line={entry[1]} bait={entry[2]} pop={pop} most={560}><p className="word-clock">{!n ? (pop ? <>{T.seen}<br /></> : null) : <>{f(T.soFar, { n: num(n) })}<br /></>}<Clock end={endOf(day, zone())} now={Date.now} onOver={() => { setPop(false); look(); }} /></p></Top> : <div className="flex-1" />}
          {n > 0 && <p className="alone-pics" aria-hidden="true">{Array.from({ length: Math.min(n, 14) }, (_, i) => <Emoji key={i} e="🤐" size={30} now />)}</p>}
          <div className="word-alone-do">
            <button type="button" onClick={() => { trackEvent('word_lay_start'); setOpen('lay'); }} className={DARK} data-testid="play">{T.play}</button>
            <div className="grid grid-cols-2 gap-2.5"><button type="button" onClick={said} className={WHITE} data-testid="i-said">{T.mine}</button><button type="button" onClick={() => { if (day && entry) void post.go({ day, word: entry[0], pic: '🤐', mine: n }); }} disabled={post.busy} className={WHITE} data-testid="post">{post.busy ? T.posting : post.note ?? T.post}</button></div>
            <p className="min-h-[1.5rem] text-center text-[15.5px] font-semibold leading-snug" role="status">{note ?? (world ? f(T.world, { n: num(world) }) : null)}</p>
            {(out.length > 0 || phone) && <div className="flex flex-wrap justify-center gap-x-6">{phone && <button type="button" onClick={() => setOpen('here')} className="word-link" data-testid="still-here">{T.openAll}</button>}{out.slice(0, 3).map(s => <button key={s.id} type="button" onClick={() => setOpen(s)} className="word-link" data-testid="still-out">{s.two ? f(T.open, { name: s.them }) : T.openAll}</button>)}</div>}
          </div>
        </div>
        {!me && <Curtain within onOpen={uncover} stuck={!day} foot={o => <button type="button" onClick={o} className="deck-btn w-full bg-white text-slate-900 hover:bg-slate-100" data-testid="show">{T.show}</button>}>
          <button type="button" onClick={() => go('/')} className="word-mark is-in" aria-label="Belluh"><span className="font-display">Belluh</span></button>
          <h1 className={`${BIG} text-[clamp(2.7rem,12.6vw,7rem)]`}>{T.cover}</h1><p className="curtain-sub">{T.coverB}</p>
          {before && before.x.said.length > 0 && <p className="mt-6 text-[16px] font-semibold text-white">{f(before.x.said.length === 1 ? T.p1 : T.pN, { n: num(before.x.said.length), x: '████' })}</p>}
        </Curtain>}
      </section>
      <Eve onSet={() => { trackEvent('word_eve'); setOpen('eve'); }} onPlay={() => setOpen('lay')} />
      <section className="page-x py-20 md:py-28 bg-white"><div className="grid gap-10 lg:grid-cols-2 lg:gap-20"><div><Title>{F.title}</Title><Lead className="mt-5 max-w-xl text-slate-700">{F.lead}</Lead><button type="button" onClick={start} className="deck-btn mt-8 px-10 bg-slate-900 text-white hover:bg-black">{T.keepGo}</button></div>
        <div><h2 className="font-display text-[1.9rem] leading-none">{T.rulesT}</h2><ul className="word-rules mt-5">{T.rules.map(r => <li key={r}>{r}</li>)}</ul></div></div></section>
      <React.Suspense fallback={<div className="fixed inset-0 z-[120]" style={{ background: bg }} />}>{(open === 'lay' || open === 'eve') && <Lay looked={!!me} eve={open === 'eve'} bg={bg} onClose={close} onDone={(s, x) => { setNote(x); setOpen(s); look(); }} />}</React.Suspense>
    </main>
  );
};
export default Word;
