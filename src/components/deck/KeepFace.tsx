import React from 'react';
import { useI18n, useUi } from '../../i18n';
import datesUi from '../../i18n/ui/dates';
import { PlainFace } from './faces';

/** Two free ones had. What it costs, in one breath. */
const KeepFace: React.FC<{ every: string; price: string; failed: boolean }> = ({ every, price, failed }) => {
  const D = useUi(datesUi);
  const { f } = useI18n();
  return (
    <PlainFace art={['🎟️', '💞']} tone="rose" title={D.keepTitle} body={f(D.keepBody, { every })}>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-2.5"><span className="font-display text-[2.2rem] leading-none text-slate-900">{price}</span><span className="text-[15px] text-slate-600">{D.perMonth}</span></p>
      <p className="mt-3 text-[13.5px] leading-snug text-slate-500">{failed ? D.failed : D.keepNote}</p>
    </PlainFace>
  );
};

export default KeepFace;
