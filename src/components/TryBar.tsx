// While somebody's trying Belluh out (docs/try.md): whose phone this is, one tap to the other one's, and out again. It lies under every sheet, so it's never in
// the way of what they've opened.
import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/try';
import { letterFace } from '../lib/two';
import { change, leave, trying } from '../lib/try';
import { trackEvent } from '../services/analytics';
import { BIG } from './kiss/said';

const TryBar: React.FC = () => {
  const T = useUi(words), { f } = useI18n(), [t] = useState(trying), [flip, setFlip] = useState(false), [sure, setSure] = useState(false), [out, setOut] = useState(false);
  useEffect(() => { if (!sure) return; const x = window.setTimeout(() => setSure(false), 5000); return () => window.clearTimeout(x); }, [sure]);
  useEffect(() => { if (!flip) return; const x = window.setTimeout(change, 950); return () => window.clearTimeout(x); }, [flip]);
  if (!t) return null; const o = t.on ? 0 : 1, name = t.names[o];
  return <>
    <div className="try-bar" data-testid="try-bar">
      <button type="button" onClick={() => { trackEvent('try_switch'); setFlip(true); }} className="try-be" data-testid="try-be"><img src={letterFace(name, o)} alt="" /><span>{f(T.be, { name })}</span></button>
      <button type="button" disabled={out} onClick={() => { if (!sure) { setSure(true); return; } setOut(true); void leave(); }} className={sure ? 'try-out is-sure' : 'try-out'} aria-label={T.leave} data-testid="try-leave">{sure ? T.sure : <><X size={17} /><span>{T.leave}</span></>}</button>
    </div>
    {flip && <div className="try-flip" style={{ background: o ? '#fbd5ea' : '#cfe9f3' }} role="status" data-testid="try-flip"><img src={letterFace(name, o)} alt="" /><p className={BIG}>{f(T.now, { name })}</p></div>}
  </>;
};
export default TryBar;
