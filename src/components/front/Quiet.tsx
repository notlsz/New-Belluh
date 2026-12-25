// "It sees what you might miss.", shown instead of said: ten weeks of two people leaving each other something, the last two gone
// quiet, and in the space that leaves, the line Bella sends one of them, word for word (supabase/functions/_shared/quiet.ts).
// Both buttons answer the way she does. Saying yes puts the two of them back in the last week.
import React, { useState } from 'react';
import BelluhOrb from '../BelluhOrb';
import Title, { Lead } from './Title';
import { useI18n, useUi } from '../../i18n';
import table from '../../i18n/ui/quietNotice';
import understood from '../../i18n/ui/understood';
import { Emoji } from '../../lib/emoji3d';
import { TONES } from '../../lib/deck';
import { useSeen } from '../../lib/useSeen';
import { useTwo } from '../../lib/two';

/** Ten weeks, oldest first. A day one of them left something is their color: 1 is one of them, 2 the other. */
const WEEKS = [[1, 2, 1], [2, 1, 2, 1], [1, 2], [2, 1, 1, 2], [1, 2, 1], [2, 1, 2, 1], [1, 2, 2], [2, 1, 2], [1], []];
const COLOR = ['rgba(255,255,255,.5)', '#f0addd', '#9bbecb'];

/** What's said and the note she sends start at the same line */
const COLUMNS = 'lg:gap-x-12 xl:gap-x-16 lg:grid-cols-[minmax(0,1fr)_25rem] xl:grid-cols-[minmax(0,1fr)_29rem]';
const SAID = 'font-display text-[1.6rem] md:text-[1.85rem] leading-[1.12] text-slate-900 [text-wrap:pretty]';

const Quiet: React.FC = () => {
  const { d, f, lang } = useI18n(), two = useTwo(), T = useUi(table), U = useUi(understood);
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null), [box, play] = useSeen<HTMLDivElement>(0.4);
  // Any name takes 님 in Korean, and what follows it then fits every name
  const who = { partner: two && lang === 'ko' ? `${two.them}님` : d.common.partner }, weeks = answer === 'yes' ? [...WEEKS.slice(0, -1), [1, 2, 1]] : WEEKS;
  return (
    <section id="quiet" className="page-x py-20 md:py-24 scroll-mt-0 overflow-hidden" style={{ background: TONES.lilac.bg }}>
      <div className={`grid gap-6 lg:items-end ${COLUMNS}`}>
        <Title>{[U.pattern1, U.pattern2]}</Title>
        <Lead className="text-slate-800 lg:pb-1">{T.body}</Lead>
      </div>
      <div ref={box} className={`mt-12 md:mt-14 grid gap-7 items-center ${COLUMNS}`}>
        <div>
          <p className="mb-4 text-[16px] font-semibold text-slate-900">{T.weeks}</p>
          <div className="quiet-weeks" aria-hidden="true">
            {weeks.map((w, i) => (
              <span key={i} className="quiet-week">
                {[0, 1, 2, 3].map(r => <span key={r} className="quiet-day" style={{ background: COLOR[play === 'wait' ? 0 : w[r] ?? 0], transitionDelay: play === 'go' && !answer ? `${i * 90 + r * 45}ms` : answer === 'yes' ? `${r * 180}ms` : '0ms' }} />)}
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="rounded-[2.4rem] bg-white p-6 md:p-8">
            <BelluhOrb size={44} />
            {/* Her answer takes the question's place, and the card keeps its size */}
            <div className="mt-4 grid [&>*]:[grid-area:1/1]">
              <div className={answer ? 'invisible' : ''}>
                <p className={SAID}>{f(T.quiet, who)}</p>
                <div className="mt-6 flex flex-wrap gap-2 sm:gap-2.5">
                  <button type="button" onClick={() => setAnswer('yes')} className="deck-btn !px-5 sm:!px-8 max-sm:!text-[16px] bg-slate-900 text-white hover:bg-black">{d.hero.planIt}</button>
                  <button type="button" onClick={() => setAnswer('no')} className="deck-btn !px-3.5 sm:!px-6 max-sm:!text-[16px] text-slate-900" style={{ background: TONES.lilac.soft }}>{d.hero.notNow}</button>
                </div>
              </div>
              <p className={`${SAID} ${answer ? 'its-on' : 'pointer-events-none'}`} aria-live="polite">{answer && (answer === 'yes' ? f(T.planned, who) : T.left)}</p>
            </div>
          </div>
          <p className="mt-5 flex items-start gap-3 text-[16px] font-medium leading-snug text-slate-900"><Emoji e="🔒" size={24} className="shrink-0" /><span className="pt-px [text-wrap:balance]">{f(T.whisper, who)}</span></p>
        </div>
      </div>
    </section>
  );
};

export default Quiet;
