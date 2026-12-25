// What nobody else would have noticed about the two of them, in one sentence (an example), and who gets to read it. From the
// old front page, where it was the line people remembered.
import React from 'react';
import { useUi } from '../../i18n';
import understood from '../../i18n/ui/understood';
import Title from './Title';
import { TONES } from '../../lib/deck';
import { Big } from '../../lib/emoji3d';

const Noticed: React.FC = () => {
  const T = useUi(understood);
  return (
    <section id="noticed" className="page-x py-28 md:py-44 scroll-mt-16" style={{ background: TONES.sky.bg }}>
      <Title className="max-w-6xl">{`${T.insightPre}${T.insightWord}${T.insightPost}`}</Title>
      <div className="mt-10 md:mt-16 grid gap-8 md:grid-cols-2 md:gap-16">
        <p className="flex items-start gap-4 text-[18px] md:text-[1.3rem] leading-[1.5] text-slate-800 [text-wrap:pretty]"><Big e="💡" size={44} className="shrink-0 -mt-1.5" /><span>{T.insightDetail}</span></p>
        <p className="flex items-start gap-4 text-[18px] md:text-[1.3rem] leading-[1.5] text-slate-800 [text-wrap:pretty]"><Big e="🔒" size={44} className="shrink-0 -mt-1.5" /><span>{T.vaultBody}</span></p>
      </div>
    </section>
  );
};
export default Noticed;
