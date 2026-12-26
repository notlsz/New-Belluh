// The word between the two of a couple, on the whole screen (docs/dont-say-it.md): the same game as behind a link, in the colors they wear, and whoever
// won yesterday may ban one of the other one's own words for today.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/word';
import Game from './Game';
import Phrased from '../Phrased';
import { passOn } from '../../lib/passOn';
import { BIG, DARK, WHITE } from './Slips';
import type { Ours } from './useOurs';
import { webOrigin } from '../../lib/address';
import { roomsOf, type One } from '../../lib/draw/who';
import { needed } from '../../lib/word/day';
import { keepShown, shown } from '../../lib/word/keep';
import { trackEvent } from '../../services/analytics';

const Lines = React.lazy(() => import('./Lines'));
const Day: React.FC<{ me: One; them: One; ours: Ours; onClose: () => void; onPay?: () => void }> = ({ me, them, ours, onClose, onPay }) => {
  const T = useUi(words), { f, num } = useI18n(), box = useRef<HTMLDivElement>(null), rooms = roomsOf(me, them), t = ours.today, [note, setNote] = useState<string | null>(null), [ban, setBan] = useState(false), [text, setText] = useState(''), [bad, setBad] = useState(false), [lines, setLines] = useState(false), [, again] = useState(0);
  useEffect(() => { const was = document.body.style.overflow; document.body.style.overflow = 'hidden'; box.current?.focus(); return () => { document.body.style.overflow = was; }; }, []);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key !== 'Escape' || document.querySelector('[data-over]')) return; if (lines) setLines(false); else if (ban) setBan(false); else onClose(); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [lines, ban]);
  useEffect(() => { if (!note) return; const x = window.setTimeout(() => setNote(null), 6000); return () => clearTimeout(x); }, [note]);
  const tell = async () => { const r = await passOn(T.tellText, `${webOrigin()}/?tab=word`); if (r && r !== 'shared') setNote(r === 'copied' ? f(T.told, { name: them.name }) : r); };
  const put = async () => { const w = text.trim(); if (!w) return; if (needed(w, t?.theirs?.lang)) { setBad(true); return; } trackEvent('word_banned'); setBan(false); setText(''); if (!(await ours.ban(w))) setNote(T.failed); };
  // The winner is asked once, as soon as there's a day to win; it stays there to tap until midnight
  const may = !!t?.won && !t.banned && !!t.mine, key = `ban:${ours.day}`; useEffect(() => { if (may && !shown(key)) { keepShown(key); const x = window.setTimeout(() => setBan(true), 3400); return () => clearTimeout(x); } }, [may]);
  const run = (t?.run ?? 0) > 1 ? <span className="word-clock">{f(T.run, { n: num(t!.run) })}</span> : null, small = 'word-link';
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={T.name} data-app data-testid="word-day" className="word-full !z-[115] font-sans text-slate-900 focus:outline-none [word-break:auto-phrase]" style={{ background: rooms.mine.frame }}>
      {ours.store.table ? <Game store={ours.store} onClose={onClose} colors={[rooms.mine.frame, rooms.theirs.frame]} own={n => (n === 1 ? { ban: t?.ban } : { word: ours.theirs ?? undefined, ban: t?.banned && !t.banned.vetoed ? t.banned.word : null })} extra={run} onPay={onPay} onLines={() => setLines(true)}
        note={t?.theirs ? <><p>{f(T.from, { name: them.name })}</p>{may && <button type="button" onClick={() => setBan(true)} data-testid="ban-open">{T.ban}</button>}{t.banned?.vetoed && <p>{f(T.vetoed, { name: them.name })}</p>}</> : <><p>{f(T.notYet, { name: them.name })}</p><button type="button" onClick={() => void tell()} data-testid="tell">{f(T.tell, { name: them.name })}</button></>}
        mine={t?.ban ? <><p>{f(T.banned, { name: them.name })}</p><button type="button" onClick={() => void ours.veto().then(() => again(v => v + 1))} data-testid="veto">{T.veto}</button></> : null} />
        : <div className="word-room" data-testid="day-opening"><div className="word-mid">{ours.known && <h1 className={`${BIG} text-[clamp(2.4rem,11vw,5rem)]`}>{T.broken}</h1>}</div><div className="word-do">{ours.known && <><button type="button" onClick={() => ours.store.again()} className={DARK}>{T.retry}</button><button type="button" onClick={onClose} className={WHITE}>{T.close}</button></>}</div></div>}
      {note && <p className={`word-say is-over ${small ? '' : ''}`} role="status">{note}</p>}
      {ban && <div role="dialog" aria-modal="true" aria-label={T.won} data-app data-testid="ban" className="word-over is-scroll" style={{ background: rooms.theirs.frame }}><div className="word-ask">
        <h2 className={`${BIG} text-[clamp(2rem,9.4vw,3.6rem)]`}><Phrased text={T.won} /></h2><p className="mt-3 text-[18px] leading-snug [text-wrap:balance]">{f(T.wonB, { name: them.name })}</p>
        <input value={text} onChange={e => { setText(e.target.value); setBad(false); }} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) void put(); }} maxLength={30} autoFocus placeholder={T.banPh} aria-label={T.banPh} enterKeyHint="done" className="word-field font-display mt-5" data-testid="ban-word" />
        <p className="mt-2 min-h-[1.5rem] text-[16px] font-semibold" role="status">{bad ? T.needed : null}</p>
        <div className="mt-2 grid grid-cols-2 gap-2.5"><button type="button" onClick={() => setBan(false)} className={WHITE}>{T.skip}</button><button type="button" onClick={() => void put()} disabled={!text.trim()} className={DARK} data-testid="ban-it">{T.ban}</button></div></div></div>}
      {lines && <React.Suspense fallback={null}><Lines me={me} them={them} onClose={() => setLines(false)} /></React.Suspense>}
    </div>
  );
};
export default Day;
