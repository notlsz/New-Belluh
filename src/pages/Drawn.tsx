// belluh.com/drawn#...: somebody drew you (docs/draw-me.md). It hangs there under a cloth, and the cloth comes off once you've drawn them. The
// server doesn't hand the drawing over before that, so there's no peeking.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/draw';
import Easel from '../components/draw/Easel';
import Phrased from '../components/Phrased';
import { PlaqueForm } from '../components/draw/Plaque';
import { Covered, Finish, Hall } from '../components/draw/Make';
import Unveil, { DARK, HEAD, WHITE } from '../components/draw/Unveil';
import { nameFrom } from '../lib/invite';
import { setTwo } from '../lib/two';
import { cameByDraw, draws } from '../lib/draw/api';
import { holdPair, madeHere } from '../lib/draw/keep';
import { wayIn } from '../lib/draw/museum';
import { useSold } from '../lib/draw/useSold';
import { buzz } from '../lib/buzz';
import type { Drawing } from '../lib/draw/ink';
import { hashIn, open as unlock, priceFrom, quoteFrom, ROOMS, seal, workFrom, workOut, type Work } from '../lib/draw/work';
import { rememberCta, trackEvent } from '../services/analytics';
import { go } from '../lib/go';
import { hasSession } from '../site/routes';

type State = 'opening' | 'covered' | 'easel' | 'plaque' | 'unveil' | 'closed' | 'broken' | 'mine';
const [ROSE, BLUE] = ROOMS, SEEN = 'belluh_draws_seen';

const Drawn: React.FC<{ onGetStarted: () => void }> = ({ onGetStarted }) => {
  const T = useUi(words), { f, at } = useI18n(), [state, setState] = useState<State>('opening'), [who, setWho] = useState({ a: '', m: '' }), [drawing, setDrawing] = useState<Drawing | null>(null), [quote, setQuote] = useState(''), [tries, setTries] = useState(1), [note, setNote] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const [pair, setPair] = useState<{ ofMe: Work; ofThem: Work; paid: number | null; got: number | null; seen: boolean } | null>(null), link = useRef<{ id: string; key: string } | null>(null), hour = useRef(12);
  const both = async (first: string | undefined, answer: string | undefined, paid: [string | null, string | null], fresh: boolean) => {
    const l = link.current!, [ofMe, ofThem, p, g] = [workFrom(await unlock(first, l.key, 'work')), workFrom(await unlock(answer, l.key, 'work')), await unlock(paid[0], l.key, 'paid'), await unlock(paid[1], l.key, 'paid')]; if (!ofMe || !ofThem) { setState('closed'); return; }
    let seen = false; try { seen = !fresh && localStorage.getItem(SEEN) === l.id; } catch { /* storage off: the cloth is on again */ } setPair({ ofMe, ofThem, paid: priceFrom(p?.p), got: priceFrom(g?.p), seen }); setState('unveil');
  };
  const open = async () => {
    const l = hashIn(window.location.hash); if (!l) { window.location.replace(at('/draw')); return; } link.current = l; if (madeHere(l.id)) { setState('mine'); return; }
    setState('opening'); const r = await draws.open(l.id); if (r.status === 404) { setState('closed'); return; } if (!r.data) { setState('broken'); return; }
    const c = await unlock(r.data.card, l.key, 'card'), a = nameFrom(typeof c?.a === 'string' ? c.a : ''), m = nameFrom(typeof c?.m === 'string' ? c.m : ''); if (!a || !m) { setState('closed'); return; } setWho({ a, m }); cameByDraw(); trackEvent('drawn_opened');
    if (r.data.done) await both(r.data.first, r.data.answer, r.data.paid, false); else setState('covered');
  };
  useEffect(() => { void open(); const on = () => void open(); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  const begin = () => { const l = link.current; if (l) void draws.start(l.id); trackEvent('drawn_started'); setState('easel'); };
  const hang = async () => {
    const l = link.current; if (!l || !drawing || busy) return; setBusy(true); setNote(null); const w: Work = { drawing, quote: quoteFrom(quote), muse: who.a, artist: who.m, tries, hour: hour.current }, r = await draws.answer(l.id, await seal(workOut(w), l.key, 'work')); setBusy(false);
    if (r.status === 404) { setState('closed'); return; } if (!r.data?.first) { setNote(T.failed); return; } setTwo({ me: who.m, them: who.a }); trackEvent('drawn_answered'); await both(r.data.first, r.data.answer, [null, null], true);
  };
  useSold(state === 'unveil' && pair?.got === null, async () => { const l = link.current!, r = await draws.open(l.id); return priceFrom((await unlock(r.data?.paid[1], l.key, 'paid'))?.p); }, got => { buzz([20, 40, 90]); setPair(p => (p ? { ...p, got } : p)); });
  const pay = async (i: number) => { setPair(p => (p ? { ...p, paid: i } : p)); const l = link.current; if (l) void draws.pay(l.id, await seal({ p: i }, l.key, 'paid')); };
  const start = async () => { const l = link.current; if (!pair || !l) return; holdPair({ id: l.id, key: l.key, mine: pair.ofThem, theirs: pair.ofMe, paid: pair.paid, got: pair.got }); setTwo({ me: who.m, them: who.a }); rememberCta('drawn'); trackEvent('draw_to_belluh'); await wayIn(l.id, l.key); if (hasSession()) window.location.assign('/'); else onGetStarted(); };
  const big = `${HEAD} mt-7 text-[clamp(2.4rem,11vw,3.8rem)]`, body = 'mt-3 text-[17.5px] leading-[1.42] text-slate-800 [text-wrap:balance]', draw = () => go('/draw');
  return (
    <main className="fixed inset-0 overflow-hidden font-sans text-slate-900 [word-break:auto-phrase]" style={{ background: state === 'easel' || state === 'plaque' ? BLUE.bg : ROSE.bg }} data-testid="drawn-page" data-state={state}>
      {state === 'opening' && <Hall mark bg={ROSE.bg}><Covered room={ROSE} className="hall-lively" /></Hall>}
      {state === 'covered' && <Hall mark bg={ROSE.bg} testid="covered" foot={<button type="button" onClick={begin} className={DARK} data-testid="draw-back">{f(T.drawBack, { artist: who.a })}</button>}><Covered room={ROSE} /><h1 className={big}><Phrased text={f(T.drew, { artist: who.a })} whole={[who.a]} /></h1><p className={body}>{f(T.drewB, { artist: who.a })}</p></Hall>}
      {state === 'easel' && <Easel title={f(T.of, { name: who.a })} colors={BLUE} onDone={d => { hour.current = new Date().getHours(); setDrawing(d); setState('plaque'); trackEvent('draw_drawn'); }} onClose={() => setState('covered')} />}
      {state === 'plaque' && drawing && <Finish drawing={drawing} room={BLUE} form={<PlaqueForm quote={quote} onQuote={setQuote} ask={f(T.saysName, { name: who.a })} work={{ drawing, quote: '', muse: who.a, artist: who.m, tries, hour: hour.current }} />}><div className="mt-5 grid gap-2.5"><button type="button" onClick={() => void hang()} disabled={busy} className={DARK} data-testid="hang">{T.hang}</button><button type="button" onClick={() => { setTries(n => n + 1); setState('easel'); }} className={WHITE} data-testid="again">{T.again}</button><p className="min-h-[1.4rem] text-center text-[15px] font-semibold" role="status">{note}</p></div></Finish>}
      {state === 'unveil' && pair && <Unveil ofMe={pair.ofMe} ofThem={pair.ofThem} room={ROSE} otherRoom={BLUE} paid={pair.paid} got={pair.got} seen={pair.seen} onPay={i => void pay(i)} onSeen={() => { try { localStorage.setItem(SEEN, link.current!.id); } catch { /* storage off */ } }} main={{ label: T.museum, body: T.museumB, run: () => void start() }} />}
      {state === 'closed' && <Hall mark bg={ROSE.bg} testid="closed" foot={<button type="button" onClick={draw} className={DARK}>{T.drawOne}</button>}><Covered room={ROSE} /><h1 className={big}>{T.closed}</h1><p className={body}>{T.closedB}</p></Hall>}
      {state === 'broken' && <Hall mark bg={ROSE.bg} foot={<button type="button" onClick={() => void open()} className={DARK}>{T.retry}</button>}><Covered room={ROSE} /><h1 className={big}>{T.broken}</h1></Hall>}
      {state === 'mine' && <Hall mark bg={ROSE.bg} testid="mine" foot={<button type="button" onClick={draw} className={DARK}>{T.see}</button>}><Covered room={ROSE} /><h1 className={big}>{T.mine}</h1></Hall>}
    </main>
  );
};
export default Drawn;
