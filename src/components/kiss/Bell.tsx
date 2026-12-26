// "Now." only works if the phone may say it, and nobody goes looking for that in Settings (docs/kiss.md). It's asked where it makes sense: when the first
// kiss is over and they want the next one. One question, on the same two colors, and "Not right now" is as easy.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/kiss';
import device from '../../i18n/ui/deviceSettings';
import Phrased from '../Phrased';
import Heart from './Heart';
import { BIG } from './said';
import type { Tone } from '../../lib/kiss/print';
import { enablePush, pushState, type PushState } from '../../services/push';
import { trackEvent } from '../../services/analytics';

const KEY = 'belluh_bell', DAYS = 3;
/** Asked already in these last few days */
const lately = (): boolean => { try { return Date.now() - Number(localStorage.getItem(KEY) ?? 0) < DAYS * 86_400_000; } catch { return true; } };
export const askedBell = (): void => { try { localStorage.setItem(KEY, String(Date.now())); } catch { /* it's asked again */ } };
/** Whether this phone will say "Now.", and if it won't, whether it's time to ask */
export function useBell(on: boolean): { state: PushState | null; ask: boolean; seen: () => void; set: (s: PushState) => void } {
  const [state, set] = useState<PushState | null>(null), [quiet, hush] = useState(lately);
  useEffect(() => { if (!on) return; let off = false; void pushState().then(s => { if (!off) set(s); }).catch(() => {}); return () => { off = true; }; }, [on]);
  return { state, ask: on && !quiet && (state === 'off' || state === 'needs-install'), seen: () => { askedBell(); hush(true); }, set };
}

const Bell: React.FC<{ tones: readonly [Tone, Tone]; name: string; state: PushState; onState: (s: PushState) => void; onClose: () => void }> = ({ tones, name, state, onState, onClose }) => {
  const T = useUi(words), P = useUi(device).push, { f } = useI18n(), box = useRef<HTMLDivElement>(null), [busy, setBusy] = useState(false), [failed, setFailed] = useState(false), can = state === 'off';
  useEffect(() => { askedBell(); box.current?.focus(); const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }; window.addEventListener('keydown', key, true); return () => window.removeEventListener('keydown', key, true); }, []);
  const yes = async () => { setBusy(true); setFailed(false); try { const s = await enablePush(); onState(s); trackEvent('kiss_bell', { state: s }); } catch { setFailed(true); } setBusy(false); };
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={T.every} data-app data-over data-testid="bell" data-state={state} className="fixed inset-0 z-[130] font-sans text-slate-900 focus:outline-none">
      <section className="kiss is-over" data-at="ready" style={{ ['--a' as any]: tones[0].ground, ['--b' as any]: tones[1].ground }}>
        <Heart tones={tones} calm={state !== 'on'} />
        <div className="kiss-top" aria-live="polite"><h2 className={`${BIG} kiss-ask`}><Phrased text={state === 'on' ? T.rings : T.every} /></h2><p className="kiss-sub">{state === 'on' ? (name ? f(T.ringsB, { name }) : '') : T.ringB}</p></div>
        <div className="kiss-low">
          {(state === 'needs-install' || state === 'blocked' || failed) && <p role="status" className="text-[1.0625rem] font-medium leading-snug [text-wrap:balance]">{failed ? P.failed : state === 'blocked' ? P.blocked : P.needsInstall}</p>}
          {can ? <div className="grid w-full grid-cols-2 gap-2.5"><button type="button" onClick={onClose} className="deck-btn bg-white text-slate-900 hover:bg-slate-50" data-testid="bell-no">{T.later}</button><button type="button" disabled={busy} onClick={() => void yes()} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="bell-yes">{busy ? T.posting : T.ring}</button></div>
            : <button type="button" onClick={onClose} className="deck-btn w-full bg-slate-900 text-white hover:bg-black" data-testid="bell-ok">{T.done}</button>}
        </div>
      </section>
    </div>
  );
};
export default Bell;
