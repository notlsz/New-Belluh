// While somebody's trying Belluh out (docs/try.md): whose phone this is, one tap to the other one's, and out again. It lies under every sheet, so it's never in
// the way of what they've opened.
import React, { useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/try';
import kiss from '../i18n/ui/kiss';
import { letterFace } from '../lib/two';
import { change, leave, sayNow, trying } from '../lib/try';
import { trackEvent } from '../services/analytics';
import { BIG } from './kiss/said';
import { toneOf } from '../lib/kiss/print';
import { roomsOf } from '../lib/draw/who';

const TryBar: React.FC = () => {
  const T = useUi(words), K = useUi(kiss), { f } = useI18n(), [t] = useState(trying), [flip, setFlip] = useState(false), [now, setNow] = useState(false), [sure, setSure] = useState(false), [out, setOut] = useState(false);
  useEffect(() => { if (!sure) return; const x = window.setTimeout(() => setSure(false), 5000); return () => window.clearTimeout(x); }, [sure]);
  useEffect(() => { if (!flip) return; const x = window.setTimeout(change, 950); return () => window.clearTimeout(x); }, [flip]);
  // Once a day it comes when nobody knows. Whoever's trying it gets it when they like, the same way it comes: a word that fills the phone, and then their thumbs
  const say = () => { trackEvent('try_now'); setNow(true); const from = Date.now(); void sayNow().then(() => window.setTimeout(() => window.location.assign('/?tab=kiss'), Math.max(0, 1100 - (Date.now() - from)))); };
  if (!t) return null; const o = t.on ? 0 : 1, name = t.names[o], R = roomsOf({ id: t.ids[t.on], name: t.names[t.on], color: null }, { id: t.ids[o], name, color: null });
  return <>
    <div className="try-bar" data-testid="try-bar">
      <button type="button" onClick={() => { trackEvent('try_switch'); setFlip(true); }} className="try-be" data-testid="try-be"><img src={letterFace(name, o)} alt="" /><span>{f(T.be, { name })}</span></button>
      <button type="button" disabled={now} onClick={say} className="try-now" aria-label={`${K.ring} ${K.now}`} data-testid="try-now"><Bell size={18} /><span>{K.now}</span></button>
      <button type="button" disabled={out} onClick={() => { if (!sure) { setSure(true); return; } setOut(true); void leave(); }} className={sure ? 'try-out is-sure' : 'try-out'} aria-label={T.leave} data-testid="try-leave">{sure ? T.sure : <><X size={17} /><span>{T.leave}</span></>}</button>
    </div>
    {now && <div className="try-flip" style={{ background: `linear-gradient(90deg, ${toneOf(R.mine.frame).ground} 50%, ${toneOf(R.theirs.frame).ground} 50%)` }} role="status" data-testid="try-says"><p className={`${BIG} is-now`}>{K.now}</p></div>}
    {flip && <div className="try-flip" style={{ background: o ? '#fbd5ea' : '#cfe9f3' }} role="status" data-testid="try-flip"><img src={letterFace(name, o)} alt="" /><p className={BIG}>{f(T.now, { name })}</p></div>}
  </>;
};
export default TryBar;
