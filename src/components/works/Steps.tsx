// What Bella is doing, while she does it (docs/belluh-agent.md): a line for each thing, with a tick when it's done. Nothing she does is out of sight.
import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import '../../lib/emojiMore';
import works from '../../i18n/ui/works';
import type { BellaStep } from '../../services/belluhAgent';
import { linesOf } from '../../lib/steps';
import { Emoji } from '../../lib/emoji3d';

const useWords = () => useUi(works);

const Steps: React.FC<{ steps: BellaStep[]; name: string | null }> = ({ steps, name }) => {
  const W = useWords(), { f, d } = useI18n(), lines = linesOf(steps, s => f(W.steps[s], { name: name ?? d.app.compose.yourPartner })), [long, setLong] = useState(false);
  // It's going to take a while: they don't have to stand there
  useEffect(() => { const t = setTimeout(() => setLong(true), 9000); return () => clearTimeout(t); }, []);
  return (
    <div className="pb-1.5 min-w-0 flex-1" role="status" data-testid="steps">
      <ul className="space-y-2">
        {lines.slice(-7).map(l => (
          <li key={l.key} className="flex items-center gap-2.5 text-[16px] leading-[1.3] animate-fade-in" data-state={l.state}>
            <span className="w-6 shrink-0 flex justify-center" aria-hidden="true"><Emoji e={l.e} size={22} now /></span>
            <span className={`min-w-0 flex-1 ${l.state === 'start' ? 'font-semibold text-slate-900 step-on' : l.state === 'failed' ? 'text-slate-600' : 'text-slate-800'}`}>
              <span className="block [text-wrap:pretty]">{l.say}</span>{l.detail && <span className="block truncate text-[14.5px] text-slate-700 font-medium">{l.detail}</span>}
            </span>
            {l.state === 'done' && <Check size={18} strokeWidth={2.6} className="shrink-0 text-slate-900" aria-hidden="true" />}
          </li>
        ))}
      </ul>
      {long && <p className="mt-3 text-[15px] text-slate-700 [text-wrap:pretty]" data-testid="steps-away">{W.away}</p>}
    </div>
  );
};
export default Steps;
