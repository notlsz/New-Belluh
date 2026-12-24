// "For every first, and every 78th.", after America.gov: photos of the moments worth asking about, each with an ask bar laid over
// it that types out what you could ask Bella. Six of them the same size, one in the middle; swipe, tap one, or write your own,
// and she takes it from there once you've signed up (the question waits inside the app).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import Title from './Title';
import { useUi } from '../../i18n';
import understood from '../../i18n/ui/understood';
import { TONES } from '../../lib/deck';
import { calm } from '../../lib/useSeen';
import { useNear } from '../../lib/useNear';

const SHOTS = ['just-married', 'first-date', 'first-kiss', 'first-baby', '78th-trip', '30th-anniversary'];
export const PENDING_ASK = 'belluh_pending_ask';

const Firsts: React.FC<{ onStart: () => void }> = ({ onStart }) => {
  const T = useUi(understood), [i, setI] = useState(2), [typed, setTyped] = useState<string | null>(null), [mine, setMine] = useState(''), [here, setHere] = useState(false);
  const [box, near] = useNear<HTMLElement>('600px 0px'), row = useRef<HTMLUListElement>(null), held = useRef(false), moving = useRef(0);

  const middle = useCallback((n: number, smooth = true) => {
    const el = row.current, card = el?.children[n] as HTMLElement | undefined; if (!el || !card) return;
    moving.current = Date.now(); el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: smooth && !calm() ? 'smooth' : 'auto' });
  }, []);
  // The third one starts in the middle, so there's one to see on each side
  useEffect(() => { middle(2, false); const fit = () => middle(at.current, false); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }, [middle]);
  const at = useRef(i); at.current = i;
  useEffect(() => {
    if (!box.current || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setHere(e.isIntersecting), { threshold: 0.45 }); io.observe(box.current); return () => io.disconnect();
  }, [box]);
  // Types the question out, then moves on to the next moment, unless they're busy with this one
  useEffect(() => {
    if (!here || calm()) return;
    const full = T.asks[i] ?? ''; setTyped(''); let n = 0;
    const t = setInterval(() => { n += 1; setTyped(full.slice(0, n)); if (n >= full.length) clearInterval(t); }, 30);
    const go = setTimeout(() => { if (!held.current) { const next = (i + 1) % SHOTS.length; setI(next); middle(next); } }, 5200);
    return () => { clearInterval(t); clearTimeout(go); };
  }, [here, i, T.asks, middle]);
  // Swiped by hand: whichever stops in the middle is the one
  const onScroll = () => {
    const el = row.current; if (!el || Date.now() - moving.current < 900) return;
    const c = el.scrollLeft + el.clientWidth / 2, n = [...el.children].reduce((best, x, k) => { const m = (x as HTMLElement).offsetLeft + (x as HTMLElement).offsetWidth / 2, b = el.children[best] as HTMLElement; return Math.abs(m - c) < Math.abs(b.offsetLeft + b.offsetWidth / 2 - c) ? k : best; }, 0);
    if (n !== at.current) { held.current = true; setMine(''); setI(n); }
  };
  const pick = (n: number) => () => { held.current = true; if (n === i) return; setMine(''); setI(n); middle(n); };
  const ask = (n: number) => (e: React.FormEvent) => { e.preventDefault(); try { localStorage.setItem(PENDING_ASK, ((n === i && mine.trim()) || T.asks[n] || '').slice(0, 500)); } catch { /* storage off */ } onStart(); };

  return (
    <section id="firsts" ref={box} className="py-20 md:py-24 scroll-mt-0 overflow-hidden" style={{ background: TONES.peach.bg }}>
      <Title className="page-x text-center">{T.firstsTitle}</Title>
      <ul ref={row} onScroll={onScroll} onPointerDown={() => { held.current = true; }} className="firsts relative mt-10 md:mt-14 flex gap-4 md:gap-6 overflow-x-auto snap-x snap-mandatory no-scrollbar">
        {SHOTS.map((k, n) => (
          <li key={k} onClick={pick(n)} className={`firsts-card relative shrink-0 snap-center rounded-[2.4rem] overflow-hidden bg-[#1a1210] text-white ${n === i ? '' : 'cursor-pointer'}`}>
            {near && <img src={`/milestones/${k}.webp`} alt="" decoding="async" draggable={false} className="absolute inset-0 w-full h-full object-cover" />}
            <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.62)_0,rgba(0,0,0,.4)_14%,rgba(0,0,0,0)_36%,rgba(0,0,0,0)_70%,rgba(0,0,0,.35)_100%)]" />
            <p className="relative px-6 pt-6 md:px-8 md:pt-8 font-display text-[2.3rem] md:text-[2.9rem] leading-none [text-wrap:balance]">{T.firsts[n]}</p>
            <form onSubmit={ask(n)} className="absolute inset-x-3 bottom-3 md:inset-x-4 md:bottom-4 h-[4rem] rounded-full bg-white flex items-center gap-2 pl-5 md:pl-6 pr-2">
              <label className="relative min-w-0 flex-1 h-full flex items-center">
                {/* Two lines of it on a phone: a box's own placeholder only ever has one */}
                {!(n === i && mine) && <span aria-hidden="true" className="absolute inset-0 flex items-center pointer-events-none"><span className="line-clamp-2 text-[15.5px] md:text-[17px] font-medium leading-[1.22] text-slate-700">{n === i && typed !== null ? typed : T.asks[n]}</span></span>}
                <input value={n === i ? mine : ''} onChange={e => setMine(e.target.value)} onFocus={() => { held.current = true; if (n !== i) pick(n)(); }} maxLength={500} aria-label={`${T.askLead}: ${T.asks[n]}`} className="relative w-full h-full bg-transparent text-[16px] md:text-[17px] font-medium text-slate-900 focus:outline-none" />
              </label>
              <button type="submit" tabIndex={n === i ? 0 : -1} aria-label={T.askLead} className="shrink-0 w-12 h-12 rounded-full bg-slate-900 hover:bg-black text-white flex items-center justify-center"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 10h13M11 4.5 16.5 10 11 15.5" /></svg></button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default Firsts;
