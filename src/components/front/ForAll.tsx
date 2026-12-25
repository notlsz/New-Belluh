// For dates, for remembering, for fun, for everything in between. What Belluh is for, in four lines anyone gets in four seconds; each one goes to
// the part of the page that shows it.
import React from 'react';
import { useUi } from '../../i18n';
import table from '../../i18n/ui/forAll';
import { Big } from '../../lib/emoji3d';
import { ems } from '../../lib/ems';
import { trackEvent } from '../../services/analytics';

const LINES = [{ k: 'dates', e: '🍜', to: 'dates' }, { k: 'memory', e: '📖', to: 'camera-roll' }, { k: 'fun', e: '🕹️', to: 'crush' }, { k: 'between', e: '💞', to: 'between' }] as const;

const ForAll: React.FC<{ onShow: (id: string) => void }> = ({ onShow }) => {
  const T = useUi(table), widest = Math.max(...LINES.map(l => ems(T[l.k].t)));
  return (
    <section id="for" data-testid="for-all" className="page-x py-20 md:py-28 scroll-mt-0 overflow-hidden" style={{ background: '#fde9a9' }}>
      <ul className="for-all" style={{ ['--word' as any]: (widest * 1.04).toFixed(2) }}>
        {LINES.map(l => (
          <li key={l.k}><button type="button" onClick={() => { trackEvent('for_line', { to: l.k }); onShow(l.to); }} className="for-line">
            <Big e={l.e} className="for-art" now={false} />
            <span className="min-w-0"><span className="for-big font-display">{T[l.k].t}</span><span className="for-small">{T[l.k].b}</span></span>
          </button></li>
        ))}
      </ul>
    </section>
  );
};
export default ForAll;
