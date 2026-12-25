// The box of colors, opened in the app: from Settings, from your own page, or from a card on Home (docs/colors.md). What you pick is on at
// once, everywhere, and the one you're with sees it on you.
import React, { useState } from 'react';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/colors';
import { colorOf } from '../lib/colors';
import { groundSoft } from '../lib/deck';
import type { At } from '../lib/wear';
import Sheet from './deck/Sheet';
import { Macaron } from './Macaron';
import ColorBox, { useColorName } from './ColorBox';

const ColorSheet: React.FC<{ mine: string | null; theirs: string | null; name: string | null; onPick: (key: string, at: At | null) => void; onClose: () => void }> = ({ mine, theirs, name, onPick, onClose }) => {
  const T = useUi(words), { f } = useI18n(), nameOf = useColorName(), [n, setN] = useState(0), them = colorOf(theirs), me = colorOf(mine);
  const who = (name ?? '').trim().split(/\s+/)[0], pair = me && them ? T.pair.replace('{a}', nameOf(mine)).replace('{b}', nameOf(theirs)) : nameOf(mine);
  return (
    <Sheet title={T.title} bg={groundSoft('rose')} onClose={onClose} testid="colors">
      <div className="grid grid-cols-[minmax(0,1fr)_8.6rem] sm:grid-cols-[minmax(0,1fr)_11rem] items-center gap-4 pb-5">
        <div className="min-w-0"><p className="font-display text-[1.7rem] sm:text-[2rem] leading-[1.08] text-slate-900 [text-wrap:balance] [overflow-wrap:anywhere]" data-testid="wearing">{pair}</p>
          <p className="mt-1.5 text-[15.5px] leading-snug text-slate-700 [text-wrap:pretty]">{them && who ? f(T.they, { name: who, color: nameOf(theirs) }) : T.sub}</p></div>
        <Macaron top={me} bottom={them ?? me} jump={n ? { half: 0, n } : undefined} />
      </div>
      <ColorBox value={mine} every onPick={(key, at) => { onPick(key, at); if (at) setN(x => x + 1); }} />
      <button type="button" onClick={onClose} className="deck-btn w-full mt-5 bg-slate-900 text-white hover:bg-black">{T.done}</button>
    </Sheet>
  );
};
export default ColorSheet;
