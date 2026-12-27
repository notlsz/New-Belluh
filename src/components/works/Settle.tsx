// "What do you want to eat?" "I don't know, you pick." The same few cards on both phones, each swipes alone, and what they both want comes out
// (docs/belluh-agent.md, "Settling it"). What the other one turned down is never shown, nor that they did: the server doesn't tell this phone.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import '../../lib/emojiMore';
import works from '../../i18n/ui/works';
import datesUi from '../../i18n/ui/dates';
import Deck, { DeckButtons, type DeckHandle, type DeckItem } from '../deck/Deck';
import Burst from '../Burst';
import { Big } from '../../lib/emoji3d';
import { ground, type Tone } from '../../lib/deck';
import { buzz } from '../../lib/buzz';
import { tails } from '../../lib/tails';
import { trackEvent } from '../../services/analytics';
import { belluhAgent } from '../../services/belluhAgent';
import { cardsLeft, settle, type Choice, type Settle as It } from '../../services/settle';

const TONES_IN: Tone[] = ['butter', 'peach', 'mint', 'sky', 'lilac', 'rose'];
const H = 'font-display text-slate-900 [text-wrap:balance]';

const Face: React.FC<{ o: Choice }> = ({ o }) => (
  <div className="absolute inset-0 flex flex-col px-7 pt-7 pb-8 bg-white">
    <div className="flex-1 min-h-0 flex items-center justify-center"><Big e={o.emoji} size="min(44vw, 24dvh, 13rem)" /></div>
    <p className={`${H} text-[2.55rem] lg:text-[3rem] leading-[1.03] ${tails(o.title, 36, 'line-clamp-3')}`}>{o.title}</p>
    {o.line && <p className="mt-2.5 text-[17.5px] leading-[1.4] text-slate-700 line-clamp-3 [text-wrap:pretty]">{o.line}</p>}
  </div>
);

const Settle: React.FC<{ id: string; name: string | null; onClose: () => void; /** Puts it to Bella, in their words */ onAsk: (text: string) => void }> = ({ id, name, onClose, onAsk }) => {
  const T = useUi(works).settle, X_ = useUi(datesUi).close, { f, num, d, tag } = useI18n(), who = name || T.other, box = useRef<HTMLDivElement>(null), deck = useRef<DeckHandle>(null);
  const [s, setS] = useState<It | null>(null), [gone, setGone] = useState(false), [step, setStep] = useState<'first' | 'hand' | null>(null), [rain, setRain] = useState(false), told = useRef(false), went = useRef(false), was = useRef<It['status'] | null>(null), sending = useRef(0);
  const put = useCallback((n: It | null) => {
    if (!n) return;
    // It has just been settled, here or on the other phone: the moment they both came for
    if (was.current === 'open' && n.status === 'settled') { setRain(true); buzz(30); trackEvent('settled', { n: n.options.length, both: n.both.length, one: n.one, phone: n.phone }); }
    if (was.current === 'open' && (n.status === 'settled' || n.status === 'none') && !told.current && !n.phone) { told.current = true; void belluhAgent.settled(n.id); }
    // Whoever asked has begun, so now the other one has them too
    if (n.status === 'open' && n.mine_asked && !n.sent && !n.phone && !went.current) { went.current = true; void belluhAgent.settleGo(n.id).then(r => { if (!r) went.current = false; }); }
    was.current = n.status; setS(n); if (n.status !== 'open' && !n.seen) void settle.seen(n.id);
  }, []);
  useEffect(() => { let off = false; settle.one(id).then(n => { if (off) return; if (!n) { setGone(true); return; } if (n.phone && n.status === 'open') setStep(cardsLeft(n, false).length === n.options.length ? 'first' : cardsLeft(n, false).length ? null : cardsLeft(n, true).length === n.options.length ? 'hand' : null); put(n); }); return () => { off = true; }; }, [id, put]);
  // The other one may be swiping right now
  useEffect(() => { if (!s || s.status !== 'open' || s.phone) return; const t = setInterval(() => { if (!document.hidden && !sending.current) void settle.one(id).then(n => { if (n && !sending.current) put(n); }); }, 2600); return () => clearInterval(t); }, [s?.status, s?.phone, id, put]);
  useEffect(() => { const over = document.body.style.overflow; document.body.style.overflow = 'hidden'; box.current?.focus(); const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', key); return () => { document.body.style.overflow = over; window.removeEventListener('keydown', key); }; }, []);
  useEffect(() => { if (gone) onClose(); }, [gone]);

  const second = !!s?.phone && cardsLeft(s, false).length === 0, left = useMemo(() => (s && s.status === 'open' ? cardsLeft(s, s.phone ? second : s.second) : []), [s, second]);
  const swipe = async (i: number, yes: boolean) => {
    const at = second; sending.current++;
    setS(o => { if (!o) return o; const k = o.phone && at ? 'after' : 'mine', a = Array.from({ length: o.options.length }, (_, j) => (j === i ? yes : (o[k] ?? [])[j] ?? null)); const n = { ...o, [k]: a }; if (o.phone && !at && a.every(x => typeof x === 'boolean')) setStep('hand'); return n; });
    const n = await settle.swipe(id, i, yes, at) ?? await settle.swipe(id, i, yes, at); sending.current--;
    // Whatever's been swiped since is on its way too: only the last answer is the whole of it, unless it's settled
    if (n && (!sending.current || n.status !== 'open')) put(n);
    else if (!n) setS(o => (o ? { ...o, [o.phone && at ? 'after' : 'mine']: (o[o.phone && at ? 'after' : 'mine'] ?? []).map((x, j) => (j === i ? null : x)) } : o));
  };
  const items: DeckItem[] = s ? left.map(i => ({ id: `${second}:${i}`, label: s.options[i].title, face: <Face o={s.options[i]} />, left: { label: T.no, run: () => void swipe(i, false) }, right: { label: T.yes, run: () => void swipe(i, true) } })) : [];
  const won = s?.status === 'settled' ? s.both.map(i => s.options[i]).filter(Boolean) : [], list = (xs: string[]) => { try { return new (Intl as any).ListFormat(tag, { type: 'conjunction' }).format(xs); } catch { return xs.join(', '); } };
  const tone: Tone = won.length ? 'butter' : s?.status === 'none' ? 'paper' : step ? 'lilac' : left.length ? TONES_IN[left[0] % TONES_IN.length] : 'sky', ask = (t: string) => { onClose(); onAsk(t); };
  const page = (art: React.ReactNode, title: React.ReactNode, line: React.ReactNode, foot: React.ReactNode, testid: string) => (
    <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center px-6 gap-5 overflow-y-auto" data-testid={testid}>{art}<div className="max-w-[34rem]">{title}{line && <p className="mt-4 text-[18px] leading-[1.45] text-slate-700 [text-wrap:pretty]">{line}</p>}</div><div className="mt-3 w-full max-w-[26rem] space-y-2">{foot}</div></div>
  );
  const main = 'deck-btn w-full bg-slate-900 text-white hover:bg-black', soft = 'deck-btn w-full bg-white text-slate-900 hover:bg-slate-50', quiet = 'h-12 w-full text-[16px] font-semibold text-slate-700 hover:text-slate-900';
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={s?.question ?? T.still} data-app data-over data-testid="settle" className="fixed inset-0 z-[128] flex flex-col font-sans text-slate-900 focus:outline-none transition-[background-color] duration-500 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.4rem,env(safe-area-inset-bottom))]" style={{ background: ground(tone) }}>
      <div className="w-full max-w-[33rem] mx-auto px-6 flex items-start justify-between gap-3">
        <div className="min-w-0 pt-2">{s && s.status === 'open' && !step && <><h2 className={`${H} text-[2rem] leading-[1.05]`} data-testid="settle-question">{s.question}</h2>{left.length > 0 && <p className="mt-1.5 text-[15.5px] font-semibold text-slate-700">{f(T.left, { n: num(left.length) })}</p>}</>}</div>
        <button type="button" onClick={onClose} aria-label={X_} className="shrink-0 w-12 h-12 -mr-2 flex items-center justify-center text-slate-900 hover:opacity-60"><X size={24} /></button>
      </div>
      {!s ? <div className="flex-1" aria-busy="true" />
        : won.length ? page(<div className="flex items-end justify-center gap-1">{won.slice(0, 5).map((o, i) => <Big key={i} e={o.emoji} size={won.length === 1 ? 'min(52vw, 15rem)' : 'min(24vw, 7rem)'} className="settle-in" />)}</div>,
          <><p className="text-[19px] font-semibold text-slate-700">{won.length === 1 ? T.both : T.these}</p><h2 className={`${H} mt-1 ${won.length === 1 ? 'text-[3.7rem] md:text-[5rem]' : 'text-[2.5rem] md:text-[3.2rem]'} leading-[1]`} data-testid="settle-won">{list(won.map(o => o.title))}</h2></>, won.length === 1 ? won[0].line : null,
          <><button type="button" onClick={() => ask(f(T.goAsk, { what: list(won.map(o => o.title)) }))} className={main} data-testid="settle-go">{T.go}</button>{won.length === 1 && won[0].url && <a href={won[0].url} target="_blank" rel="noopener noreferrer" className={soft}>{d.app.acts.map}<ArrowUpRight size={18} className="ml-1.5" /></a>}<button type="button" onClick={onClose} className={quiet}>{T.done}</button></>, 'settle-done')
          : s.status === 'none' ? page(<Big e="🃏" size="min(40vw, 11rem)" />, <h2 className={`${H} text-[3rem] md:text-[3.8rem] leading-[1.02]`}>{T.none}</h2>, T.noneLine, <><button type="button" onClick={() => ask(f(T.againAsk, { q: s.question }))} className={main} data-testid="settle-again">{T.again}</button><button type="button" onClick={onClose} className={quiet}>{T.done}</button></>, 'settle-none')
            : s.status === 'closed' ? page(<Big e="🃏" size="min(40vw, 11rem)" />, <h2 className={`${H} text-[2.6rem] leading-[1.02]`}>{s.question}</h2>, null, <button type="button" onClick={onClose} className={main}>{T.done}</button>, 'settle-closed')
              : step ? page(<Big e={step === 'first' ? '🫣' : '🤝'} size="min(42vw, 12rem)" />, <h2 className={`${H} text-[3.2rem] md:text-[4rem] leading-[1]`}>{step === 'first' ? T.first : f(T.hand, { name: who })}</h2>, step === 'first' ? (s.one ? T.rule : T.ruleAll) : T.handLine, <button type="button" onClick={() => setStep(null)} className={main} data-testid="settle-ready">{T.ready}</button>, `settle-${step}`)
                : !left.length ? page(<Big e="🤞" size="min(42vw, 12rem)" className="settle-wait" />, <h2 className={`${H} text-[3rem] md:text-[3.8rem] leading-[1.02]`}>{f(T.waitT, { name: who })}</h2>, T.wait, <button type="button" onClick={onClose} className={main}>{T.done}</button>, 'settle-wait')
                  : (
                    <div className="flex-1 min-h-0 w-full max-w-[33rem] mx-auto px-6 pt-4 flex flex-col" data-testid="settle-deck">
                      <div className="relative flex-1 min-h-0 max-h-[36rem]"><Deck ref={deck} items={items} hint={left.length === s.options.length} className="absolute inset-0" /></div>
                      <div className="pt-[2.2rem]"><DeckButtons item={items[0]} go={w => deck.current?.go(w)} /><p className="mt-3 text-center text-[14.5px] leading-snug text-slate-700 [text-wrap:balance]">{s.one ? T.rule : T.ruleAll}</p></div>
                    </div>
                  )}
      {rain && won.length > 0 && <Burst emoji={[...new Set(won.map(o => o.emoji)), '💞', '✨']} onDone={() => setRain(false)} />}
    </div>
  );
};
export default Settle;
