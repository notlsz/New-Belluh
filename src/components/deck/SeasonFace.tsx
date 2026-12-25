import React from 'react';
import { useI18n, useUi } from '../../i18n';
import datesUi from '../../i18n/ui/dates';
import deckUi from '../../i18n/ui/deck';
import { PlainFace } from './faces';

/** They both loved one: the year of them, what it costs, and what each comes to */
const SeasonFace: React.FC<{ n: number; price: string; each: string; failed: boolean }> = ({ n, price, each, failed }) => {
  const D = useUi(datesUi), T = useUi(deckUi);
  const { f, num } = useI18n();
  return (
    <PlainFace art={['🎟️', '✨']} tone="rose" title={D.seasonTitle} body={f(D.seasonBody, { n: num(n) })}>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-2.5"><span className="font-display text-[2.2rem] leading-none text-slate-900">{price}</span><span className="text-[15px] text-slate-600">{D.perYear}</span></p>
      <p className="mt-2 text-[15px] font-semibold text-slate-900">{f(T.each, { price: each })}</p>
      <p className="mt-3 text-[13.5px] leading-snug text-slate-500">{failed ? D.failed : D.keepNote}</p>
    </PlainFace>
  );
};

export default SeasonFace;
