// belluh.com/wall#...: draw me (docs/draw-me.md). The one page behind the link somebody puts in a story: to its owner it's their wall, to everybody
// else it's ten seconds and an empty frame.
import React, { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { WallOwn, WallVisit } from '../components/draw/Wall';
import { cameByDraw } from '../lib/draw/api';
import { madeHere, type Sent } from '../lib/draw/keep';
import { hashIn } from '../lib/draw/work';
import { go } from '../lib/go';

const Wall: React.FC<{ onGetStarted: () => void }> = () => {
  const { at } = useI18n(), [link, setLink] = useState<{ id: string; key: string } | null>(null), [own, setOwn] = useState<Sent | null>(null);
  useEffect(() => { const look = () => { const l = hashIn(window.location.hash); if (!l) { window.location.replace(at('/draw')); return; } const mine = madeHere(l.id); setOwn(mine); setLink(l); if (!mine) cameByDraw(); }; look(); window.addEventListener('hashchange', look); return () => window.removeEventListener('hashchange', look); }, []);
  return (
    <main className="fixed inset-0 overflow-hidden font-sans text-slate-900 [word-break:auto-phrase]" style={{ background: '#fde9a9' }} data-testid="wall-page">
      {link && !own && <WallVisit key={link.id} id={link.id} sealKey={link.key} onOwn={() => go('/draw#me')} />}
      {own && <WallOwn sent={own} onClose={() => go('/draw')} />}
    </main>
  );
};
export default Wall;
