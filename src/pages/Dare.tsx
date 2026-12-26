// belluh.com/dare#...: "Maya bets you can't last until midnight." (docs/dont-say-it.md) Whoever opens it finds a black curtain with that on it; behind it
// is the word, and from then on they're playing. The same link for everybody at a table, and on a laptop it's the big screen as well.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/word';
import Game from '../components/word/Game';
import Linked from '../components/word/Linked';
import { makeId } from '../components/word/Lay';
import { useHome } from '../components/word/useHome';
import { BIG, DARK, WHITE } from '../components/word/Slips';
import { useLink } from '../components/word/useLink';
import { askHash, askIn, seal } from '../lib/ask/quiz';
import { webOrigin } from '../lib/address';
import { go } from '../lib/go';
import { cameByWord, words as server } from '../lib/word/api';
import { dayNow } from '../lib/word/table';
import { dropSat, keepSat, satAt, type Sat } from '../lib/word/keep';
import { rememberCta, trackEvent } from '../services/analytics';
import { hasSession } from '../site/routes';

const Full: React.FC<{ title: string; body?: string; children: React.ReactNode; testid: string }> = ({ title, body, children, testid }) => <div className="word-room" style={{ background: '#cdeedb' }} data-testid={testid}><div className="word-mid"><h1 className={`${BIG} text-[clamp(2.4rem,11vw,5rem)]`}>{title}</h1>{body && <p className="word-sub">{body}</p>}</div><div className="word-do">{children}</div></div>;
/** Not at the table yet */
const Asked: React.FC<{ id: string; sealKey: string; onIn: (s: Sat) => void }> = ({ id, sealKey, onIn }) => {
  const T = useUi(words), { f, at } = useI18n(), { costOf } = useHome(T), store = useLink(id, sealKey, null, 2, false), mine = useRef(''), [state, setState] = useState<'at' | 'full' | 'failed'>('at'), t = store.table, card = store.card, url = `${webOrigin()}${at('/dare')}${askHash(id, sealKey)}`;
  const sit = async (name: string, again = false) => {
    if (!t || !card) return; const who = t.two ? t.seats.find(s => s.n !== 1)?.name ?? card.m ?? name : name, looked = !!dayNow(t, store.now()); mine.current ||= makeId(32); const sealed = await seal({ n: who }, sealKey, 'seat');
    for (let i = 0; i < 4; i++) {
      const r = await server.sit(id, mine.current, sealed, looked, again); if (r.data?.full) { setState('full'); store.fresh?.(); return; }
      if (r.data?.n) { keepSat({ id, key: sealKey, mine: mine.current, own: false, two: t.two, me: who, them: card.a, n: r.data.n }); trackEvent('word_sat', { two: t.two, again }); const s = satAt(id); onIn(s ?? { id, key: sealKey, mine: mine.current, own: false, two: t.two, me: who, them: card.a, n: r.data.n, at: Date.now() }); return; }
      if (r.status === 200 && !r.data) { store.again(); return; } await new Promise(q => setTimeout(q, 700 * (i + 1)));
    }
    setState('failed');
  };
  const home = <button type="button" onClick={() => go('/word')} className={DARK} data-testid="todays">{T.now}</button>;
  if (store.state === 'gone') return <Full testid="gone" title={T.gone} body={T.goneB}>{home}</Full>;
  if (state === 'failed' || store.state === 'broken') return <Full testid="broken" title={T.broken}><button type="button" onClick={() => { setState('at'); store.again(); }} className={DARK} data-testid="retry">{T.retry}</button></Full>;
  if (!t || !card) return <div className="word-room" style={{ background: '#0b0b0c' }} data-testid="opening" />;
  // A link for two that somebody else has opened already. Or it was them, somewhere else.
  if (state === 'full' || (t.two && (store.taken ?? 0) > 1)) return <Full testid="full" title={T.full} body={T.goneB}>{home}{t.two && <button type="button" onClick={() => { setState('at'); void sit('', true); }} className={WHITE} data-testid="its-me">{f(T.itsMe, { name: t.seats.find(s => s.n !== 1)?.name ?? '' })}</button>}</Full>;
  const cost = costOf(t);
  return <Game store={t.two ? store : { ...store, table: { ...t, me: 0 } }} mark url={url} intro={{ title: f(t.two ? T.bets : T.all, { name: card.a }), whole: [card.a], body: f(t.two ? T.betsB : T.allB, { name: card.a, cost: cost[1] }), ask: !t.two, go: dayNow(t, store.now()) ? T.show : T.in, onIn: n => void sit(n) }} />;
};
const Dare: React.FC<{ onGetStarted: () => void }> = ({ onGetStarted }) => {
  const { at } = useI18n(), [link, setLink] = useState<{ id: string; key: string } | null>(null), [seat, setSeat] = useState<Sat | null>(null);
  useEffect(() => { const look = () => { const l = askIn(window.location.hash); if (!l) { window.location.replace(at('/word')); return; } const s = satAt(l.id); setSeat(s && s.key === l.key ? s : null); setLink({ id: l.id, key: l.key }); if (!s) cameByWord(); }; look(); window.addEventListener('hashchange', look); return () => window.removeEventListener('hashchange', look); }, []);
  const start = () => { rememberCta('word'); if (hasSession()) window.location.assign('/'); else onGetStarted(); };
  return (
    <main className="fixed inset-0 overflow-y-auto overflow-x-hidden font-sans text-slate-900 [word-break:auto-phrase]" style={{ background: '#0b0b0c' }} data-testid="dare-page">
      {link && (seat ? <Linked key={seat.id} sat={seat} mark onStart={start} onLost={() => { dropSat(seat.id); setSeat(null); }} /> : <Asked key={link.id} id={link.id} sealKey={link.key} onIn={setSeat} />)}
    </main>
  );
};
export default Dare;
