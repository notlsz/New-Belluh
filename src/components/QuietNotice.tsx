// "It sees what you might miss.", shown instead of said: ten weeks of two people leaving each other something, the last
// two gone quiet, and the line Bella sends one of them, word for word (supabase/functions/_shared/quiet.ts). Both buttons
// answer the way she does. Saying yes puts the two of them back in the last week.
import React, { useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import BelluhOrb from './BelluhOrb';
import BelluhSpeech from './BelluhSpeech';
import { useI18n, useUi } from '../i18n';
import table from '../i18n/ui/quietNotice';

/** Ten weeks, oldest first. A day one of them left something is their color: 1 is one of them, 2 the other. */
const WEEKS = [[1, 2, 1], [2, 1, 2, 1], [1, 2], [2, 1, 1, 2], [1, 2, 1], [2, 1, 2, 1], [1, 2, 2], [2, 1, 2], [1], []];
const ROWS = 4;
const COLOR = ['bg-slate-100', 'bg-[#f0addd]', 'bg-[#9bbecb]'];

const QuietNotice: React.FC = () => {
  const { d, f } = useI18n();
  const T = useUi(table);
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null);
  // The weeks fill in once they're on screen. The page arrives with them drawn, so nothing is missing without a script.
  const box = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState<'still' | 'wait' | 'go'>('still');
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    setPlay('wait');
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setPlay('go'); } }, { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const who = { partner: d.common.partner };
  const weeks = answer === 'yes' ? [...WEEKS.slice(0, -1), [1, 2]] : WEEKS;
  return (
    <div ref={box} className="[word-break:auto-phrase]">
      <div className="bg-white p-5 sm:p-7 rounded-3xl shadow-[0_30px_60px_-25px_rgba(15,23,42,0.22)] ring-1 ring-slate-100">
        <p className="text-[13px] font-semibold text-slate-400">{T.weeks}</p>
        <div className="mt-4 flex justify-between" aria-hidden="true">
          {weeks.map((w, i) => (
            <span key={i} className="flex flex-col-reverse gap-1 sm:gap-1.5">
              {Array.from({ length: ROWS }, (_, r) => (
                <span key={r} className={`block w-[clamp(1.1rem,5.2vw,1.55rem)] aspect-square lg:w-6 rounded-[6px] transition-[background-color,transform] duration-500 ease-out ${COLOR[play === 'wait' ? 0 : w[r] ?? 0]}`}
                  style={{ transitionDelay: play === 'go' && !answer ? `${i * 90 + r * 40}ms` : answer === 'yes' ? `${r * 160}ms` : '0ms' }} />
              ))}
            </span>
          ))}
        </div>
        <div className="mt-6 flex items-start gap-3">
          <span className="shrink-0"><BelluhOrb size={28} /></span>
          <p className="min-w-0 pt-0.5 font-serif text-[16px] md:text-[17px] leading-relaxed text-slate-800 [text-wrap:pretty]">{f(T.quiet, who)}</p>
        </div>
        <div className="mt-5 pl-10 min-h-[4rem] flex items-center" aria-live="polite">
          {answer === null ? (
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => setAnswer('yes')} className="h-11 px-5 rounded-full bg-slate-900 text-white text-sm font-bold whitespace-nowrap hover:bg-slate-800 transition-colors">{d.hero.planIt}</button>
              <button type="button" onClick={() => setAnswer('no')} className="h-11 px-4 rounded-full text-sm font-bold whitespace-nowrap text-slate-400 hover:text-slate-700 transition-colors">{d.hero.notNow}</button>
            </div>
          ) : (
            <p className="font-serif text-[16px] md:text-[17px] leading-relaxed text-slate-800 [text-wrap:pretty]"><BelluhSpeech key={answer} text={answer === 'yes' ? f(T.planned, who) : T.left} pace={2.2} /></p>
          )}
        </div>
      </div>
      <p className="mt-5 flex items-center gap-2.5 text-sm md:text-[15px] leading-snug text-slate-500"><Lock size={16} className="shrink-0" /><span className="[text-wrap:pretty]">{f(T.whisper, who)}</span></p>
    </div>
  );
};

export default QuietNotice;
