// The night you forgot, handled while you watch. One message, then each thing Bella gets ready lands against a running clock,
// with where it came from and what it's waiting on (nothing reaches the partner or costs money without a yes). The same panic
// in four cities shows that she knows how love works where you live.
import React, { useEffect, useRef, useState } from 'react';
import BelluhOrb from '../BelluhOrb';
import Title, { Lead } from './Title';
import { useI18n, type Country } from '../../i18n';
import { Emoji } from '../../lib/emoji3d';
import { TONES } from '../../lib/deck';
import { calm } from '../../lib/useSeen';
import { useTwo } from '../../lib/two';
import type { Scene } from '../../i18n/cities';

type SceneKey = keyof ReturnType<typeof useI18n>['d']['scenes'];
const ART: Record<string, string> = { table: '🍽️', flowers: '💐', note: '💌', ride: '🚗', train: '🚆', gift: '🎁', place: '📍', money: '💳', skip: '🚫' };

/** The four cities shown: where the reader lives first, then the places couples there would recognize. */
export function citiesFor(country: Country, lang: string): SceneKey[] {
  switch (country) {
    case 'GB': return ['london', 'newyork', 'paris', 'tokyo'];
    case 'CA': return lang === 'fr' ? ['montreal', 'paris', 'newyork', 'tokyo'] : ['toronto', 'newyork', 'paris', 'tokyo'];
    case 'AU': return ['sydney', 'tokyo', 'london', 'newyork'];
    case 'JP': return ['tokyo', 'paris', 'newyork', 'rome'];
    case 'FR': return ['paris', 'rome', 'tokyo', 'newyork'];
    case 'IT': return ['rome', 'paris', 'tokyo', 'newyork'];
    case 'BR': return ['saopaulo', 'newyork', 'paris', 'tokyo'];
    case 'CN': return ['shanghai', 'tokyo', 'paris', 'newyork'];
    case 'KR': return ['tokyo', 'shanghai', 'paris', 'newyork'];
    case 'CH': return ['zurich', 'paris', 'rome', 'tokyo'];
    case 'ES': return ['madrid', 'paris', 'rome', 'newyork'];
    case 'MX': return ['mexicocity', 'madrid', 'newyork', 'paris'];
    case 'PT': return ['lisbon', 'madrid', 'paris', 'rome'];
    default: return ['newyork', 'tokyo', 'paris', 'rome'];
  }
}

/** Places the dictionaries have a city of. Everybody else's is fetched once it's known where they are (src/i18n/cities.ts). */
const WRITTEN = new Set(['US', 'GB', 'CA', 'AU', 'JP', 'FR', 'IT', 'BR', 'CN', 'CH', 'ES', 'MX', 'PT']);
const STEP_MS = 1000, FIRST_MS = 900, OVER = 10_000;
const doneAt = (s: { steps: unknown[] }) => FIRST_MS + s.steps.length * STEP_MS + 300;
const clock = (ms: number) => `0:${String(Math.min(59, Math.floor(ms / 1000))).padStart(2, '0')}`;

const Tonight: React.FC = () => {
  const { d, lang, country, place, f } = useI18n(), W = d.atWork, [home, setHome] = useState<Scene | null>(null);
  useEffect(() => { if (WRITTEN.has(place)) { setHome(null); return; } let off = false; void import('../../i18n/cities').then(m => { if (!off) setHome(m.CITIES[lang]?.[place] ?? null); }).catch(() => {}); return () => { off = true; }; }, [place, lang]);
  const far = citiesFor(country, lang).map(k => d.scenes[k]), scenes = home ? [home, ...far.filter(x => x.city !== home.city).slice(0, 3)] : far;
  const [scene, setScene] = useState(0);
  const [t, setT] = useState(0);            // ms since this scene started
  const [started, setStarted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const two = useTwo(), s = scenes[scene] ?? scenes[0];
  /** The same evening for whoever put their names on the page. English says he and she about its own couples, so those go too. */
  const named = (x: string) => (!two ? x : x.split(s.couple[1]).join(two.them).split(s.couple[0]).join(two.me).replace(/\b(?:he|she) (loves|saved)\b/, `${two.them} $1`).replace(/^(?:His|Her) favorite,/, 'A favorite,'));
  const total = doneAt(s), done = t >= total;
  const shown = Math.max(0, Math.min(s.steps.length, Math.floor((t - FIRST_MS) / STEP_MS) + 1));

  // Plays once when it comes into view; picking a city plays it there
  useEffect(() => {
    if (!ref.current) return;
    if (calm() || typeof IntersectionObserver === 'undefined') { setStarted(true); setT(OVER); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setStarted(true); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!started || t >= total) return;
    const id = window.setTimeout(() => setT(x => x + 100), 100);
    return () => window.clearTimeout(id);
  }, [started, t, total]);
  const pick = (i: number) => { setScene(i); setStarted(true); setT(calm() ? OVER : 0); };

  return (
    <section id="at-work" className="on-ink page-x py-20 md:py-24 scroll-mt-0 bg-slate-900 text-white">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,37rem)] gap-12 lg:gap-12 xl:gap-20 items-center">
        <div className="min-w-0">
          <Title>{[W.line1, W.line2]}</Title>
          <Lead className="mt-6 max-w-xl text-white/85">{W.body}</Lead>
          <p className="mt-6 flex items-start gap-3 max-w-xl text-[17px] md:text-[18px] font-semibold leading-snug"><Emoji e="🔒" size={26} className="shrink-0" /><span className="pt-px [text-wrap:balance]">{W.lock}</span></p>
          <div className="mt-8 md:mt-9 flex flex-wrap gap-1.5 sm:gap-2.5" role="tablist" aria-label={W.chooseCity}>
            {scenes.map((x, i) => <button key={x.city} type="button" role="tab" aria-selected={i === scene} onClick={() => pick(i)} className={`h-11 sm:h-12 px-[.95rem] sm:px-5 rounded-full text-[15px] sm:text-[16px] font-semibold transition-colors ${i === scene ? 'bg-white text-slate-900' : 'bg-white/[.14] text-white hover:bg-white/25'}`}>{x.city}</button>)}
          </div>
          <p className="mt-3.5 sm:mt-4 text-[15.5px] sm:text-[16px] leading-snug text-white/75">{s.via}</p>
        </div>

        <div ref={ref} className="min-w-0" role="tabpanel" aria-label={s.city}>
          <div className="rounded-[2.4rem] bg-white text-slate-900 px-5 pt-6 pb-8 sm:px-8 sm:pt-7 sm:pb-9 sm:min-h-[38.5rem]">
            <div className="flex items-center gap-3">
              <BelluhOrb size={44} />
              <p className="min-w-0"><span className="block text-[17px] font-semibold leading-snug">Bella</span><span className="block text-[14.5px] leading-snug text-slate-500">{f(W.withIn, { name: two?.me ?? s.couple[0], city: s.city })}</span></p>
              <p className="ml-auto text-right shrink-0"><span className="block text-[13.5px] font-semibold leading-none text-slate-500" aria-live="polite">{done ? W.doneIn : W.working}</span><span className="block mt-1.5 font-display text-[2.5rem] sm:text-[3rem] leading-none">{clock(Math.min(t, total))}</span></p>
            </div>
            <div className="mt-6 flex justify-end">
              <div className="max-w-[88%] rounded-[1.5rem] rounded-br-[.5rem] bg-slate-900 text-white px-5 py-3.5">
                <p className="text-[16.5px] leading-snug">{s.ask}</p>
                {s.askLang !== lang && s.gloss && s.gloss !== s.ask && <p className="mt-1.5 text-[14px] leading-snug text-white/75">{s.gloss}</p>}
              </div>
            </div>
            <ul className="mt-6 flex flex-col gap-5">
              {s.steps.map((st, i) => {
                const here = i < shown, next = i === shown && !done && started, own = 'yours' in st && st.yours, status = <span className="font-semibold" style={{ color: TONES[own ? 'rose' : 'sky'].ink }}>{st.status}</span>;
                return (
                  <li key={`${scene}-${i}`} className={`flex items-start sm:items-center gap-4 transition-[opacity,transform] duration-500 ${here ? '' : next ? 'opacity-45' : 'opacity-0 translate-y-2'}`}>
                    <Emoji e={ART[st.icon] ?? '💌'} size={42} className="shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] font-semibold leading-snug">{st.title}</span>
                      <span className="block mt-0.5 text-[15.5px] leading-snug text-slate-600">{here || !next ? named(st.detail) : W.finding}</span>
                      <span className="sm:hidden block mt-1 text-[15px] leading-snug">{status}</span>
                    </span>
                    <span className="hidden sm:block shrink-0 max-w-[8.5rem] text-right text-[15px] leading-snug">{status}</span>
                  </li>
                );
              })}
            </ul>
            <p className={`mt-7 font-display text-[1.5rem] sm:text-[1.7rem] leading-[1.16] [text-wrap:pretty] transition-opacity duration-700 ${done ? 'opacity-100' : 'opacity-0'}`} aria-hidden={!done}>{named(s.reply)}</p>
          </div>
          <p className="mt-4 text-center text-[14px] leading-snug text-white/65 [text-wrap:balance]">{W.footnote}</p>
        </div>
      </div>
    </section>
  );
};

export default Tonight;
