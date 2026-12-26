// Two names, and the rest of the page is about them. What's typed is printed on the ticket as it's typed; from the deck of days
// down to day 10,957 every part of the page says these two instead of the sample couple (WithNames in src/i18n/index.tsx).
// Nothing is sent anywhere: the names stay in this browser, and a link carries them after its # (src/lib/two.ts).
import React, { useEffect, useRef, useState } from 'react';
import Title, { Lead } from './Title';
import Fit from '../deck/Fit';
import { useI18n, useUi } from '../../i18n';
import table from '../../i18n/ui/two';
import deckUi from '../../i18n/ui/deck';
import { TONES } from '../../lib/deck';
import { LAST_DAY, openTwo, setTwo, twoFrom, twoLink, useTwo, type Two } from '../../lib/two';
import { offerWays } from '../../lib/passOn';
import { trackEvent } from '../../services/analytics';

/** Hands the page over with their names in it: the phone's own share sheet, or the link on the clipboard. True once copied. */
export async function sendTwo(two: Two, at: string, text: string): Promise<boolean> {
  const url = twoLink(window.location.origin, at, two); trackEvent('two_sent');
  if (navigator.share && window.matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url }); } catch { /* closed again */ } return false; }
  offerWays(text, url); try { await navigator.clipboard.writeText(url); return true; } catch { return false; }
}
/** To the names, with the first one ready to be typed */
export const toNames = (): void => {
  const box = document.getElementById('two'); if (!box) return;
  document.documentElement.dataset.drawn = '';
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  box.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
  document.getElementById('two-me')?.focus({ preventScroll: true });
};

const FIELD = 'w-full h-[4.25rem] lg:h-[4.6rem] rounded-[1.6rem] bg-white px-6 font-display text-[1.75rem] lg:text-[2rem] leading-none text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-[3px] focus:ring-slate-900';

const Names: React.FC<{ onStart: () => void }> = ({ onStart }) => {
  const W = useUi(table), K = useUi(deckUi), { d, f, num, at } = useI18n(), two = useTwo();
  const [me, setMe] = useState(''), [them, setThem] = useState(''), [copied, setCopied] = useState(false), counted = useRef(false);
  useEffect(() => {
    // On a slow line somebody can type before the page has woken up: the fields have it, and nobody heard
    const t = openTwo(), typed = (id: string) => (document.getElementById(id) as HTMLInputElement | null)?.value.slice(0, 24) ?? '', early = [typed('two-me'), typed('two-them')];
    if (early.some(Boolean)) { setMe(early[0]); setThem(early[1]); } else if (t) { setMe(t.me); setThem(t.them); counted.current = true; }
  }, []);
  // The page follows a breath behind the typing
  useEffect(() => {
    const id = window.setTimeout(() => { const t = twoFrom(me, them); setTwo(t); if (t && !counted.current) { counted.current = true; trackEvent('two_named'); } }, 280);
    return () => window.clearTimeout(id);
  }, [me, them]);
  useEffect(() => { if (!copied) return; const id = window.setTimeout(() => setCopied(false), 4000); return () => window.clearTimeout(id); }, [copied]);

  const field = (id: string, value: string, set: (v: string) => void, label: string, sample: string) => (
    <label className="block min-w-0 flex-1"><span className="block mb-2 text-[16px] font-semibold text-slate-900">{label}</span>
      <input id={id} value={value} onChange={e => set(e.target.value.slice(0, 24))} placeholder={sample} autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint={id === 'two-me' ? 'next' : 'done'}
        onKeyDown={e => { if (e.key !== 'Enter' || e.nativeEvent.isComposing) return; if (id === 'two-me') document.getElementById('two-them')?.focus(); else e.currentTarget.blur(); }} className={FIELD} />
    </label>
  );
  const names = `${me.trim() || d.common.me} &\u00a0${them.trim() || d.common.partner}`;
  return (
    <section id="two" className="page-x py-20 md:py-28 scroll-mt-0 overflow-hidden" style={{ background: TONES.mint.bg }} data-testid="two">
      {/* On a phone the ticket is above the fields, so it's still in sight with the keyboard up */}
      <div className="grid gap-x-16 xl:gap-x-24 lg:grid-cols-2 lg:content-center">
        <div className="lg:self-end">
          <Title>{two?.by ? f(W.got, { name: two.them }) : W.title}</Title>
          <Lead className="mt-5 md:mt-6 max-w-xl text-slate-800">{W.body}</Lead>
        </div>
        <div className="mt-9 lg:mt-10 lg:col-start-1 max-lg:order-last">
          <div className="flex flex-col sm:flex-row gap-4 max-w-[36rem]">{field('two-me', me, setMe, W.you, d.common.me)}{field('two-them', them, setThem, W.them, d.common.partner)}</div>
          {/* The button takes the note's place once there's somebody to send it to, and nothing moves */}
          <div className="mt-5 min-h-[3.625rem] flex flex-wrap items-center gap-x-5 gap-y-3" aria-live="polite">
            {two && <>
              <button type="button" onClick={onStart} className="deck-btn w-full sm:w-auto sm:px-8 bg-slate-900 text-white hover:bg-black" data-testid="two-open">{W.open}</button>
              <button type="button" onClick={async () => setCopied(await sendTwo(two, at('/'), W.share))} className="deck-btn w-full sm:w-auto sm:px-5 text-slate-900 hover:opacity-65" data-testid="two-send">{f(K.sendTo, { name: two.them })}</button>
            </>}
            <p className="text-[15.5px] leading-snug text-slate-700">{copied && two ? f(W.copied, { name: two.them }) : W.stay}</p>
          </div>
        </div>
        <div className="two-ticket max-lg:mt-9 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:self-center [filter:drop-shadow(0_30px_34px_rgba(12,60,36,0.18))]" aria-hidden="true">
          <div className="ticket relative grid bg-white" style={{ gridTemplateColumns: 'minmax(0,1fr) var(--stub)', ['--line' as any]: TONES.mint.bg }}>
            <div className="min-w-0 flex flex-col px-6 py-7 md:px-10 md:py-10">
              <p className="text-[15.5px] md:text-[17px] font-semibold leading-snug" style={{ color: TONES.mint.ink }}>{f(W.span, { a: num(1), b: num(LAST_DAY) })}</p>
              <div className="two-room mt-3 flex flex-col justify-end overflow-hidden"><Fit key={names.length > 14 ? 'long' : 'short'} as="p" text={names} max={84} min={26} className="!leading-[1.02] !tracking-[-0.03em] pb-[.14em] [text-wrap:balance] [overflow-wrap:anywhere]" /></div>
            </div>
            <div className="flex flex-col items-center justify-center text-center px-3"><p className="font-display text-[1.5rem] md:text-[2.1rem] leading-[1.04] text-slate-900">{K.admit}<br />{K.two}</p></div>
          </div>
        </div>
      </div>
    </section>
  );
};
export default Names;
