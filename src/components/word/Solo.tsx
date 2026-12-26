// The word in Belluh while the other one isn't there yet (docs/dont-say-it.md): the same screen as on the page, and the way in goes along behind the link.
import React, { useEffect, useRef, useState } from 'react';
import { useUi } from '../../i18n';
import words from '../../i18n/ui/word';
import Alone, { type Want } from './Alone';

const Solo: React.FC<{ me: string; them: string; invite: () => Promise<string | null>; onClose: () => void }> = ({ me, them, invite, onClose }) => {
  const T = useUi(words), box = useRef<HTMLDivElement>(null), [want, setWant] = useState<Want>(null);
  useEffect(() => { const was = document.body.style.overflow; document.body.style.overflow = 'hidden'; box.current?.focus(); const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[data-over], [data-testid="lay"]')) onClose(); }; window.addEventListener('keydown', key); return () => { document.body.style.overflow = was; window.removeEventListener('keydown', key); }; }, []);
  return <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={T.name} data-app data-testid="word-solo" className="word-full font-sans focus:outline-none [word-break:auto-phrase]"><Alone onClose={onClose} want={want} onWant={setWant} onStart={onClose} inside={{ me, them, invite }} /></div>;
};
export default Solo;
