import React from 'react';
import { useI18n, useUi } from '../i18n';
import receipt from '../i18n/ui/receipt';

// The evening, itemized. An illustration of the story, in the spirit of Belluh's own keepsake receipt.
const QTY = [1, 10000, 1, 50, 13];
const BARS = [3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 2, 1, 3, 2, 1, 1, 2, 3, 1, 2, 1, 3, 1];

const Receipt: React.FC = () => {
  const R = useUi(receipt);
  const { num } = useI18n();
  return (
    <figure className="relative mx-auto w-full max-w-[340px] rotate-[2.5deg] transition-transform duration-700 hover:rotate-0" aria-label={R.label}>
      <div style={{ clipPath: 'polygon(0 0,100% 0,100% calc(100% - 10px),95% 100%,90% calc(100% - 10px),85% 100%,80% calc(100% - 10px),75% 100%,70% calc(100% - 10px),65% 100%,60% calc(100% - 10px),55% 100%,50% calc(100% - 10px),45% 100%,40% calc(100% - 10px),35% 100%,30% calc(100% - 10px),25% 100%,20% calc(100% - 10px),15% 100%,10% calc(100% - 10px),5% 100%,0 calc(100% - 10px))' }} className="relative bg-white px-7 pt-8 pb-10 font-mono text-[13px] leading-relaxed text-slate-700 shadow-[0_40px_80px_-30px_rgba(63,116,134,0.45)]">
        <p className="text-center font-bold tracking-[0.25em] text-slate-900">{R.store}</p>
        <p className="text-center text-[11px] tracking-[0.2em] text-slate-400">{R.sub}</p>
        <div className="mt-7 space-y-2.5">
          {R.items.map((what, i) => (
            <div key={i} className="flex items-baseline gap-3">
              <span className="flex-1 min-w-0">{what}</span>
              <span className="tabular-nums text-slate-900">{num(QTY[i] ?? 1)}</span>
            </div>
          ))}
        </div>
        <div className="mt-7 flex items-baseline gap-3 font-bold text-slate-900">
          <span className="flex-1">{R.total}</span>
          <span className="text-right text-[#e58fc9]">{R.totalValue}</span>
        </div>
        <p className="mt-7 text-center text-[11px] tracking-[0.2em] text-slate-400">{R.footer}</p>
        <div className="mt-4 mx-auto flex h-10 w-48 items-stretch justify-center gap-[2px]" aria-hidden="true">
          {BARS.map((w, i) => <span key={i} className="bg-slate-800" style={{ width: w }} />)}
        </div>
      </div>
    </figure>
  );
};

export default Receipt;
