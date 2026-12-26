// Drawing somebody (docs/draw-me.md): ten seconds, then the plaque, then it's on its way under a cloth. The same screen watches them draw back. Or
// the phone goes across the table, and nothing leaves it at all.
import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/draw';
import Easel from './Easel';
import Phrased from '../Phrased';
import { Framed } from './Framed';
import { Paper } from './Paper';
import { PlaqueForm } from './Plaque';
import Unveil, { DARK, HEAD, WHITE } from './Unveil';
import { buzz } from '../../lib/buzz';
import { nameFrom } from '../../lib/invite';
import { keptTwo, setTwo } from '../../lib/two';
import { webOrigin } from '../../lib/address';
import { draws, nextLook, type Seen } from '../../lib/draw/api';
import { dropDraw, holdPair, keepDraw, type Sent } from '../../lib/draw/keep';
import type { Drawing } from '../../lib/draw/ink';
import { leaveWayIn, wayIn } from '../../lib/draw/museum';
import { useSold } from '../../lib/draw/useSold';
import { hashOf, madeUpId, newKey, open as unlock, priceFrom, quoteFrom, ROOMS, seal, workFrom, workOut, type Work } from '../../lib/draw/work';
import { trackEvent } from '../../services/analytics';
import { go } from '../../lib/go';
import DragonflyMark from '../DragonflyMark';

const [ROSE, BLUE] = ROOMS;
/** Out through the phone's own share sheet, or onto the clipboard. The address, when neither works; null when they closed it again. */
export async function passOn(text: string, url: string): Promise<'shared' | 'copied' | string | null> {
  try { if (navigator.share && window.matchMedia('(pointer: coarse)').matches) { await navigator.share({ text, url }); return 'shared'; } } catch (e) { if ((e as Error)?.name === 'AbortError') return null; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); return 'copied'; } catch { return url; }
}
export const Mark: React.FC = () => <div className="absolute z-10 inset-x-0 top-0 h-[4rem] flex items-center justify-center pointer-events-none"><button type="button" onClick={() => go('/')} className="pointer-events-auto flex items-center gap-1.5" aria-label="Belluh"><DragonflyMark size={22} rippleOnMount={false} className="mark-ink" /><span className="font-display text-[24px] leading-none">Belluh</span></button></div>;
/** A room with something in the middle of it and what can be done about it below */
export const Hall: React.FC<{ bg: string; children: React.ReactNode; foot?: React.ReactNode; testid?: string; at?: string; /** For somebody who's never heard of Belluh */ mark?: boolean }> = ({ bg, children, foot, testid, at, mark }) => (
  <div className="absolute inset-0 overflow-y-auto overflow-x-hidden transition-[background-color] duration-700" style={{ background: bg, ['--hall' as any]: bg }} data-testid={testid} data-at={at}><div className="hall">{mark && <Mark />}<div className="hall-main">{children}</div>{foot && <div className="hall-foot">{foot}</div>}</div></div>
);
export const Covered: React.FC<{ room: typeof ROSE; className?: string }> = ({ room, className = '' }) => <div className={`hall-frame ${className}`}><Framed color={room.frame} paper={room.paper} cloth={room.cloth} /></div>;

/** What's just been drawn, in its frame, and its plaque to fill in */
export const Finish: React.FC<{ drawing: Drawing; room: typeof ROSE; form: React.ReactNode; children: React.ReactNode; testid?: string }> = ({ drawing, room, form, children, testid = 'finish' }) => {
  const T = useUi(words);
  return (
    <div className="absolute inset-0 overflow-y-auto overflow-x-hidden" style={{ background: room.bg }} data-testid={testid}>
      <div className="finish"><div className="finish-frame frame-in"><Framed color={room.frame} paper={room.paper}><Paper drawing={drawing} play={drawing.rule === 'dark' ? 2.4 : 0} /></Framed></div>
        <div className="finish-side"><h1 className={`${HEAD} text-[2rem] md:text-[2.5rem] mb-3.5`}>{T.plaque}</h1>{form}{children}</div></div>
    </div>
  );
};

type Step = 'easel' | 'plaque' | 'give' | 'theirs' | 'theirplaque' | 'watch' | 'unveil';
const Make: React.FC<{ open?: Sent | null; /** From inside the app: the way in goes with the link, so drawing back is all it takes to be in there too */ invite?: () => Promise<string | null>; /** Whose names are known already */ who?: { me: string; them: string }; onClose: () => void; onStart: () => void }> = ({ open, invite, who, onClose, onStart }) => {
  const T = useUi(words), { f, lang, at } = useI18n();
  const [step, setStep] = useState<Step>(open ? 'watch' : 'easel'), [sent, setSent] = useState<Sent | null>(open ?? null), [mine, setMine] = useState<Drawing | null>(null), [theirs, setTheirs] = useState<Drawing | null>(null), [tries, setTries] = useState(1), [back, setBack] = useState(1);
  const [muse, setMuse] = useState(''), [artist, setArtist] = useState(''), [quote, setQuote] = useState(''), [quote2, setQuote2] = useState(''), [note, setNote] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const [pair, setPair] = useState<{ ofMe: Work; ofThem: Work; paid: number | null; got: number | null; seen?: boolean } | null>(null), here = useRef(false);
  useEffect(() => { const t = who ?? keptTwo(); if (t) { setArtist(t.me); setMuse(t.them); } }, []);
  useEffect(() => { const was = document.body.style.overflow; document.body.style.overflow = 'hidden'; const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); return () => { document.body.style.overflow = was; window.removeEventListener('keydown', key); }; }, []);
  const a = nameFrom(artist), b = nameFrom(muse), hour = useRef(new Date().getHours()), work = (): Work | null => (mine && a && b ? { drawing: mine, quote: quoteFrom(quote), muse: b, artist: a, tries, hour: hour.current } : null);

  // Left with the server as soon as the plaque says enough, so the share sheet opens at once. Changed afterwards, it's another one.
  const ready = useRef<{ of: string; made: Promise<Sent | null> } | null>(null);
  const prepare = (): Promise<Sent | null> => {
    const w = work(); if (!w) return Promise.resolve(null); const out = workOut(w), of = JSON.stringify(out); if (ready.current?.of === of) return ready.current.made;
    const old = ready.current; void old?.made.then(s => { if (s) void draws.drop(s.id, s.owner); });
    const made = (async () => { const key = newKey(), r = await draws.leave('two', await seal({ a, m: b }, key, 'card'), await seal(out, key, 'work'), lang); return r.data ? { kind: 'two' as const, id: r.data.id, key, owner: r.data.owner, name: b, me: a, at: Date.now(), work: out } : null; })();
    ready.current = { of, made }; void made.then(s => { if (!s && ready.current?.of === of) ready.current = null; }); return made;
  };
  useEffect(() => { if (step !== 'plaque' || !a || !b) return; const t = window.setTimeout(() => void prepare(), 1100); return () => clearTimeout(t); }, [step, a, b, quote, mine]);
  const linkOf = (s: Sent) => `${webOrigin()}${at('/drawn')}${hashOf(s.id, s.key)}`;
  const pass = async (s: Sent): Promise<boolean> => { const r = await passOn(T.text, linkOf(s)); if (r === null) return false; if (r !== 'shared') setNote(r === 'copied' ? f(T.copied, { name: s.name }) : r); return true; };
  const send = async () => {
    if (busy) return; setBusy(true); setNote(null); const s = await prepare(); setBusy(false); if (!s) { setNote(T.failed); return; }
    if (!(await pass(s))) return; setTwo({ me: a, them: b }); keepDraw(s); setSent(s); trackEvent('draw_sent'); setStep('watch'); if (invite) void leaveWayIn(s.id, s.key, invite);
  };
  const drawn = (d: Drawing) => { if (step === 'theirs') { setTheirs(d); setStep('theirplaque'); } else { hour.current = new Date().getHours(); setMine(d); setStep('plaque'); } trackEvent('draw_drawn'); };
  const again = () => { if (step === 'theirplaque') { setBack(n => n + 1); setStep('theirs'); } else { setTries(n => n + 1); setStep('easel'); } };
  /** Both across one table: the one holding the phone now sees how they were seen first */
  const both = () => { const w = work(); if (!w || !theirs) return; here.current = true; setTwo({ me: a, them: b }); setPair({ ofMe: w, ofThem: { drawing: theirs, quote: quoteFrom(quote2), muse: a, artist: b, tries: back, hour: hour.current }, paid: null, got: null }); setStep('unveil'); };
  const start = async () => { if (!pair) return; const [m, t, paid, got] = here.current ? [pair.ofMe, pair.ofThem, pair.got, pair.paid] : [pair.ofThem, pair.ofMe, pair.paid, pair.got]; holdPair({ id: sent?.id ?? madeUpId(), key: here.current ? undefined : sent?.key, mine: m, theirs: t, paid, got }); setTwo({ me: m.artist, them: m.muse }); trackEvent('draw_to_belluh'); if (sent && !here.current && !invite) await wayIn(sent.id, sent.key, sent.owner); onStart(); };
  useSold(step === 'unveil' && !!sent && !here.current && pair?.got === null, async () => { const r = await draws.look(sent!.id, sent!.owner); return priceFrom((await unlock(r.data?.paid[0], sent!.key, 'paid'))?.p); }, got => { buzz([20, 40, 90]); setPair(p => (p ? { ...p, got } : p)); });
  const pay = async (i: number) => { setPair(p => (p ? { ...p, paid: i } : p)); if (sent && !here.current) void draws.pay(sent.id, await seal({ p: i }, sent.key, 'paid'), sent.owner); };

  return (
    <div role="dialog" aria-modal="true" aria-label={T.docTitle} data-testid="make" data-step={step} className="fixed inset-0 z-[120] font-sans text-slate-900 overflow-hidden [word-break:auto-phrase]" style={{ background: ROSE.bg }}>
      {step === 'easel' && <Easel title={b ? f(T.of, { name: b }) : T.think} colors={ROSE} onDone={drawn} onClose={onClose} />}
      {step === 'plaque' && mine && <Finish drawing={mine} room={ROSE} form={<PlaqueForm quote={quote} onQuote={setQuote} ask={T.says} names={{ muse, artist, onMuse: setMuse, onArtist: setArtist }} work={work()} />}>
        <div className="mt-5 grid gap-2.5"><button type="button" onPointerDown={() => void prepare()} onClick={() => void send()} disabled={!a || !b || busy} className={DARK} data-testid="send">{b ? f(T.send, { name: b }) : T.sendIt}</button>
          <div className="grid grid-cols-2 gap-2.5"><button type="button" onClick={again} className={WHITE} data-testid="again">{T.again}</button><button type="button" onClick={() => { trackEvent('draw_here'); setStep('give'); }} disabled={!a || !b} className={`${WHITE} disabled:opacity-50`} data-testid="here">{T.handOver}</button></div>
          <p className="min-h-[1.3rem] text-center text-[14px] leading-snug text-slate-700 [text-wrap:balance]" role="status">{note ?? T.sealed}</p></div>
      </Finish>}
      {step === 'give' && <Hall bg={BLUE.bg} testid="give" foot={<button type="button" onClick={() => setStep('theirs')} className={DARK} data-testid="am">{f(T.am, { name: b })}</button>}><Covered room={ROSE} /><h1 className={`${HEAD} mt-7 text-[clamp(2.2rem,10vw,3.4rem)]`}><Phrased text={f(T.give, { name: b })} whole={[b]} /></h1><p className="mt-3 text-[17.5px] text-slate-800">{T.giveB}</p></Hall>}
      {step === 'theirs' && <Easel title={f(T.of, { name: a })} colors={BLUE} onDone={drawn} onClose={onClose} />}
      {step === 'theirplaque' && theirs && <Finish drawing={theirs} room={BLUE} form={<PlaqueForm quote={quote2} onQuote={setQuote2} ask={f(T.saysName, { name: a })} work={{ drawing: theirs, quote: '', muse: a, artist: b, tries: back, hour: hour.current }} />}><div className="mt-5 grid gap-2.5"><button type="button" onClick={both} className={DARK} data-testid="hang">{T.hang}</button><button type="button" onClick={again} className={WHITE}>{T.again}</button></div></Finish>}
      {step === 'watch' && sent && <Watch sent={sent} note={note} onNote={setNote} onResend={() => void pass(sent)} onGone={() => { dropDraw(sent.id); onClose(); }} onBoth={p => { setPair(p); setStep('unveil'); }} />}
      {step === 'unveil' && pair && <Unveil ofMe={pair.ofMe} ofThem={pair.ofThem} room={here.current ? ROSE : BLUE} otherRoom={here.current ? BLUE : ROSE} paid={pair.paid} got={pair.got} seen={pair.seen} onPay={i => void pay(i)} main={{ label: invite ? T.hung : T.museum, body: T.museumB, run: () => void start() }} />}
      {step !== 'easel' && step !== 'theirs' && <button type="button" onClick={onClose} aria-label={T.close} className="absolute z-20 top-2 right-2 w-12 h-12 flex items-center justify-center hover:opacity-65"><X size={23} /></button>}
    </div>
  );
};
export default Make;

/** What whoever sent it sees until there's one back */
const Watch: React.FC<{ sent: Sent; note: string | null; onNote: (v: string | null) => void; onResend: () => void; onGone: () => void; onBoth: (p: { ofMe: Work; ofThem: Work; paid: number | null; got: number | null; seen?: boolean }) => void }> = ({ sent, note, onNote, onResend, onGone, onBoth }) => {
  const T = useUi(words), { f } = useI18n(), { id, key, owner, name } = sent, [seen, setSeen] = useState<Seen | null>(null), [closed, setClosed] = useState(false), [sure, setSure] = useState(false);
  useEffect(() => {
    let off = false, t = 0, now: Seen | null = null; const began = Date.now();
    const look = async () => {
      clearTimeout(t); if (off || document.hidden) return; const r = await draws.look(id, owner, !sent.work); if (off) return; if (r.status === 404) { setClosed(true); return; }
      if (r.data) {
        now = r.data; setSeen(now);
        if (now.done && now.answer) {
          const [ofMe, ofThem, p, g] = [workFrom(await unlock(now.answer, key, 'work')), workFrom(sent.work ?? await unlock(now.first, key, 'work')), await unlock(now.paid[1], key, 'paid'), await unlock(now.paid[0], key, 'paid')]; if (off) return;
          if (ofMe && ofThem) { const paid = priceFrom(p?.p); buzz([60, 40, 90]); onBoth({ ofMe, ofThem, paid, got: priceFrom(g?.p), seen: paid !== null }); return; } setClosed(true); return;
        }
      }
      t = window.setTimeout(look, nextLook(now, Date.now() - began));
    };
    void look(); const back = () => { if (!document.hidden) void look(); }; document.addEventListener('visibilitychange', back); return () => { off = true; clearTimeout(t); document.removeEventListener('visibilitychange', back); };
  }, [id]);
  const at = seen?.step ? 2 : seen?.opened ? 1 : 0, say = [[f(T.w0, { name }), T.w0b], [f(T.w1, { name }), T.w1b], [f(T.w2, { name }), T.w2b]][at];
  // The tab says it too, for whoever is pretending to work
  useEffect(() => { const was = document.title; return () => { document.title = was; }; }, []); useEffect(() => { if (at) { document.title = say[0]; buzz([18, 60, 18]); onNote(null); } }, [at]);
  if (closed) return <Hall bg={ROSE.bg} testid="gone" foot={<button type="button" onClick={onGone} className={DARK}>{T.done}</button>}><Covered room={ROSE} /><h1 className={`${HEAD} mt-7 text-[clamp(2.2rem,10vw,3.4rem)]`}>{T.closed}</h1></Hall>;
  return (
    <Hall bg={at === 2 ? BLUE.bg : ROSE.bg} testid="watch" at={String(at)} foot={<>
      <p className="min-h-[1.5rem] pb-1 text-center text-[15px] font-semibold leading-snug [overflow-wrap:anywhere]" role="status">{note}</p>
      <button type="button" onClick={onResend} className={WHITE} data-testid="resend">{T.resend}</button>
      <button type="button" onClick={async () => { if (!sure) { setSure(true); return; } await draws.drop(id, owner); onGone(); }} className="h-12 w-full px-4 text-[15.5px] font-semibold hover:opacity-65" data-testid="take-down">{sure ? T.sure : T.back}</button></>}>
      <Covered room={ROSE} className={at === 2 ? 'hall-lively' : ''} />
      <div aria-live="polite"><h1 key={at} className={`${HEAD} mt-7 text-[clamp(2.1rem,9.6vw,3.3rem)] ask-in`}><Phrased text={say[0]} whole={[name]} /></h1><p className="mt-3 text-[17.5px] leading-[1.42] text-slate-800 [text-wrap:balance]">{say[1]}</p></div>
    </Hall>
  );
};
