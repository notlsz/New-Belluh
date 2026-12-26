// Right under the first screen: what the word of the day does to two people (docs/dont-say-it.md). Somebody says it three times, blacked out, and owes
// more kisses each time. The button is the word itself; nobody is asked who they are.
import React, { useEffect, useRef, useState } from 'react';
import { useUi } from '../../i18n';
import words from '../../i18n/ui/wordFront';
import Go from './Go';
import Title, { Lead } from './Title';
import Phrased from '../Phrased';
import { calm } from '../../lib/useSeen';
import { SQUARE } from '../../lib/word/say';
import { trackEvent } from '../../services/analytics';
import { go } from '../../lib/go';

const HeapView = React.lazy(() => import('../word/HeapView'));
/** What each time costs */
const COSTS = [1, 3, 7], ids = (n: number) => Array.from({ length: n }, (_, i) => String(i));
const SayIt: React.FC = () => {
  const T = useUi(words), ref = useRef<HTMLDivElement>(null), [near, setNear] = useState(false), [at, setAt] = useState(3);
  useEffect(() => {
    const el = ref.current; if (!el || typeof IntersectionObserver === 'undefined') return; let t = 0, on = false;
    const close = new IntersectionObserver(([e]) => { if (e.isIntersecting) { close.disconnect(); setNear(true); } }, { rootMargin: '500px 0px' });
    const from = (n: number) => { setAt(n); t = window.setTimeout(() => from(n >= 3 ? 0 : n + 1), n >= 3 ? 6200 : n ? 1250 : 700); };
    const seen = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; clearTimeout(t); if (on && !calm()) { if (!was) from(0); } else setAt(3); }, { threshold: .3 });
    close.observe(el); seen.observe(el); return () => { close.disconnect(); seen.disconnect(); clearTimeout(t); };
  }, []);
  const act = <Go to="/word" onGo={() => { trackEvent('word_cta', { from: 'front' }); go('/word'); }} className="deck-btn w-full sm:w-auto sm:px-12 bg-slate-900 text-white hover:bg-black" testid="front-word">{T.go}</Go>;
  return (
    <section id="word" data-testid="say-it" className="page-x py-20 md:py-28 overflow-hidden" style={{ background: '#8fdcb0' }}>
      <div className="grid gap-x-14 xl:gap-x-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center">
        <div className="min-w-0"><Title>{T.title}</Title><Lead className="mt-5 md:mt-6 max-w-xl text-slate-800">{T.lead}</Lead><div className="mt-8 lg:mt-10 max-lg:hidden">{act}</div></div>
        <div ref={ref} className="say-it mt-10 lg:mt-0" data-at={at}>
          <div className="say-lines font-display">{T.says.map((s, i) => { const [a, b = ''] = s.split('{x}'); return <p key={i} className={i < at ? 'is-said' : ''}>{SQUARE.test(s) ? <Phrased text={a} /> : a}<span className="word-bar" />{b}</p>; })}</div>
          <div className="say-heap" aria-hidden="true">{near && <React.Suspense fallback={null}><HeapView ids={ids(at ? COSTS[at - 1] : 0)} pic="💋" label="" /></React.Suspense>}</div>
        </div>
        <div className="mt-8 lg:hidden">{act}</div>
      </div>
    </section>
  );
};
export default SayIt;
