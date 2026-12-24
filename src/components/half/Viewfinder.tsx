// The camera of Other Half: whoever stands in front of it sees themselves already cut out, in black and white, on their own
// side of the picture, with their nose on the line. There's nothing to line up. Where a page isn't allowed a camera (some
// apps open links in a browser of their own), the phone's own camera or a photo does the same.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useUi } from '../../i18n';
import words from '../../i18n/ui/half';
import { lookAt, wakeEye, type Look } from '../../lib/half/eye';
import { SHEET, type Side } from '../../lib/half/half';
import { cutOut, photoOf } from '../../lib/half/pack';
import { buzz } from '../../lib/buzz';
import { trackEvent } from '../../services/analytics';

type Hint = 'nobody' | 'straight' | 'closer' | 'back' | 'dark' | 'hold' | null;
export const hintFor = (l: Pick<Look, 'turned' | 'size' | 'light'> | null): Hint => (!l ? 'nobody' : l.size < 0.115 ? 'closer' : l.size > 0.46 ? 'back' : Math.abs(l.turned) > 0.3 ? 'straight' : l.light < 0.14 ? 'dark' : 'hold');

/** How far down the sheet has to go for the last of the photo to be at the bottom */
export const standing = (ends: number) => (ends > 0.985 ? 'none' : `translateY(${((1 - Math.max(0.79, ends - 0.042)) * 100).toFixed(1)}%)`);

const Viewfinder: React.FC<{ side: Side; pair: [string, string]; /** What stands where the other half will be */ other: React.ReactNode; onLook: (l: Look) => void }> = ({ side, pair, other, onLook }) => {
  const T = useUi(words);
  const [state, setState] = useState<'opening' | 'live' | 'none'>('opening'), [hint, setHint] = useState<Hint>(null), [problem, setProblem] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const video = useRef<HTMLVideoElement>(null), live = useRef<HTMLCanvasElement>(null), stream = useRef<MediaStream | null>(null), going = useRef(true), taking = useRef(false), done = useRef(onLook); done.current = onLook;

  const frame = useCallback((longest: number): ImageData | null => {
    const v = video.current; if (!v?.videoWidth) return null;
    const k = Math.min(1, longest / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
    const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(v, 0, 0, c.width, c.height); // as in a mirror
    return g.getImageData(0, 0, c.width, c.height);
  }, []);

  useEffect(() => {
    going.current = true; void wakeEye();
    const cam = navigator.mediaDevices?.getUserMedia;
    if (!cam) { setState('none'); return; }
    let off = false, wide = 496, slow = 0, lost = 0, seen = false;
    const loop = async () => {
      if (off) return;
      if (taking.current || document.hidden) { setTimeout(loop, 120); return; }
      const img = frame(640);
      if (img) {
        const t = performance.now();
        try {
          const l = await lookAt(img, { width: wide, steady: 0.45, again: seen });
          if (off) return;
          seen = !!l; lost = l ? 0 : lost + 1;
          if (l && !taking.current) { cutOut(l, side, live.current); if (live.current) { live.current.style.opacity = '1'; live.current.style.transform = standing(l.ends); } }
          else if (lost > 6 && live.current) live.current.style.opacity = '0';
          if (l || lost > 6) setHint(hintFor(l));
          // A slower phone gets a smaller picture to look at, never a slower one
          const ms = performance.now() - t; slow = slow ? slow * 0.8 + ms * 0.2 : ms; if (slow > 95 && wide > 310) { wide = wide > 400 ? 372 : 310; slow = 0; }
        } catch { if (!off) { setProblem(T.failed); setTimeout(loop, 1500); } return; }
      }
      requestAnimationFrame(() => void loop());
    };
    cam.call(navigator.mediaDevices, { audio: false, video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1440 } } }).then(async s => {
      if (off) { s.getTracks().forEach(t => t.stop()); return; }
      stream.current = s; const v = video.current!; v.srcObject = s; await v.play().catch(() => {}); setState('live'); trackEvent('half_camera'); void loop();
    }).catch(() => { if (!off) { setState('none'); trackEvent('half_no_camera'); } });
    return () => { off = true; going.current = false; stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; };
  }, [side, frame]);

  const settle = async (img: ImageData | null) => {
    try { const l = img && await lookAt(img); if (!going.current) return; if (l) { buzz(16); done.current(l); return; } setProblem(T.noFace); } catch { setProblem(T.failed); }
    taking.current = false; setBusy(false);
  };
  const take = () => { if (busy) return; taking.current = true; setBusy(true); setProblem(null); void settle(frame(2000)); };
  const picked = async (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; taking.current = true; setBusy(true); setProblem(null); await settle(await photoOf(f).catch(() => null)); };

  const mine = side === 'left', line = problem ?? (state === 'none' ? T.noCamera : state === 'opening' ? T.opening : hint ? T[hint] : T.opening);
  const file = (label: string, camera: boolean, className: string) => <label className={`${className} cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-slate-900`}>{label}<input type="file" accept="image/*" {...(camera ? { capture: 'user' as const } : {})} onChange={e => void picked(e)} className="sr-only" /></label>;

  return (
    <div className="absolute inset-0 flex flex-col">
      <p className="shrink-0 min-h-[3.2rem] flex items-center justify-center px-6 pt-1 text-center text-[16.5px] lg:text-[18px] font-semibold leading-snug text-slate-900 [text-wrap:balance]" role="status">{line}</p>
      <div className="relative flex-1 min-h-0 [container-type:size]">
        <video ref={video} playsInline muted aria-hidden className="absolute w-px h-px opacity-0 pointer-events-none" />
        {/* The sheet, as large as both ways allow, standing on the bottom of the room with its middle on the line */}
        <div className="absolute bottom-0 h-[min(100cqh,138.9cqw)] overflow-hidden" style={{ aspectRatio: `${SHEET.w / 2} / ${SHEET.h}`, [mine ? 'right' : 'left']: '50%' }}>
          <canvas ref={live} aria-hidden className="block w-full h-full opacity-0 transition-[opacity,transform] duration-300" data-testid="live-half" />
        </div>
        <div className="absolute inset-y-0 flex items-center justify-center" style={{ [mine ? 'left' : 'right']: '50%', width: '50%' }}>{other}</div>
        {busy && <span aria-hidden className="absolute inset-0 bg-white animate-[half-flash_.5s_ease-out_both]" />}
      </div>
      <div className="shrink-0 w-full max-w-[36rem] mx-auto grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 pt-4 pb-[max(1.1rem,env(safe-area-inset-bottom))]">
        {state === 'none' ? <div className="col-span-3 w-full max-w-[25rem] mx-auto grid gap-2.5">{file(T.camera, true, 'deck-btn w-full bg-slate-900 text-white hover:bg-black')}{file(T.photo, false, 'deck-btn w-full bg-white text-slate-900 hover:bg-slate-50')}</div> : (
          <>
            {file(T.photo, false, 'h-12 px-3 inline-flex items-center justify-self-start text-[15.5px] font-semibold text-slate-900 hover:opacity-65')}
            <button type="button" onClick={take} disabled={state !== 'live' || busy || hint === 'nobody'} aria-label={T.snap} data-testid="snap" className="w-[4.9rem] h-[4.9rem] rounded-full bg-white ring-[5px] ring-inset ring-slate-900 transition-transform active:scale-90 disabled:opacity-45" />
            <span />
          </>
        )}
      </div>
    </div>
  );
};
export default Viewfinder;
