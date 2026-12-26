// belluh.com/gift?g=...: a year of Belluh, from someone who thought of them both. It arrives closed, with their names on the
// front; opening it lets the ticket out and says what it is. Whoever gave it lands here from Stripe (&s=...) with the same
// envelope, sealed, and a link to send. Nothing here needs an account until they start their year.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import { offerWays } from '../lib/passOn';
import giftPage from '../i18n/ui/giftPage';
import DragonflyMark from '../components/DragonflyMark';
import GiftEnvelope, { lookOf } from '../components/GiftEnvelope';
import { localeFor, pathIn } from '../i18n/locale';
import { buzz } from '../lib/buzz';
import { TONES } from '../lib/deck';
import { folded } from '../lib/ems';
import { dropDraft, giftIn, gifts, holdGift, paidIn, type GiftView } from '../lib/gift';
import { go } from '../lib/go';
import { hasSession } from '../site/routes';

type Act = [label: string, run: () => void];

const Gift: React.FC<{ onGetStarted: () => void; onLogin: () => void }> = ({ onGetStarted, onLogin }) => {
  const T = useUi(giftPage);
  const { d, f, lang, country } = useI18n();
  const [code, setCode] = useState<string | null>(null);
  const [paid, setPaid] = useState<string | null>(null);              // the giver, back from Stripe with this checkout
  const [found, setFound] = useState<GiftView | 'lost' | 'failed' | null>(null);
  const [open, setOpen] = useState(false);
  const [eager, setEager] = useState(false);                          // pressed before the gift was looked up
  const [copied, setCopied] = useState(false);
  const [spelled, setSpelled] = useState(false);
  const [again, setAgain] = useState(0);
  const stage = useRef<HTMLDivElement>(null), [out, setOut] = useState(0);

  useEffect(() => {
    const c = giftIn(window.location.search), s = paidIn(window.location.search);
    let off = false, t = 0, left = 30;
    const show = () => { delete document.documentElement.dataset.named; };
    if (!c) { setFound('lost'); show(); return; }
    setCode(c); setPaid(s);
    const look = () => void gifts.see(c).then(r => {
      if (off) return;
      setFound(r ?? 'failed'); show();
      if (!r || r === 'lost' || !s) return;
      if (r.state !== 'unpaid') dropDraft();
      else if (left--) t = window.setTimeout(look, 4000);              // some ways of paying take a moment
    });
    look();
    return () => { off = true; clearTimeout(t); show(); };
  }, [again]);

  const gift = found && typeof found === 'object' ? found : null, look = lookOf(gift?.look ?? 5), names = gift ? `${gift.one} & ${gift.two}` : '';
  useEffect(() => { if (eager && found) { setEager(false); if (gift?.state === 'ready') setOpen(true); } }, [eager, found]);
  const opened = !!gift && !paid && (open || gift.state === 'opened') || !!gift && !!paid && gift.state === 'opened';

  // Closed, the envelope is in the middle. Open, the ticket needs its room: all of it in the middle if that fits, otherwise
  // the ticket whole and the envelope as far as there's space.
  (typeof window === 'undefined' ? useEffect : useLayoutEffect)(() => {
    const box = stage.current, all = box?.querySelector<HTMLElement>('[role=img]'), env = box?.querySelector<HTMLElement>('[data-envelope]');
    if (!box || !all || !env || !opened) return;
    const fit = () => { const S = box.clientHeight, H = all.offsetHeight, E = env.offsetHeight; setOut(Math.round(H <= S ? (H - E) / 2 : H - S / 2 - E / 2)); };
    fit(); const o = new ResizeObserver(fit); o.observe(box); o.observe(all);
    return () => o.disconnect();
  }, [opened, names]);

  const link = () => `${window.location.origin}${pathIn('/gift', localeFor(lang, country))}?g=${code}`;
  const copy = async () => { offerWays(f(T.share, { names }), link()); try { await navigator.clipboard.writeText(link()); setCopied(true); setTimeout(() => setCopied(false), 2600); } catch { setSpelled(true); } };
  const send = async () => { try { await navigator.share({ text: f(T.share, { names }), url: link() }); } catch (e) { if ((e as Error)?.name !== 'AbortError') void copy(); } };
  const unseal = () => { if (!found) { setEager(true); return; } if (gift?.state === 'ready') { buzz(14); setOpen(true); } };
  const preview = () => { window.history.replaceState(window.history.state, '', `${window.location.pathname}?g=${code}`); setPaid(null); setOpen(false); window.scrollTo({ top: 0 }); };
  const retry = () => { setFound(null); setAgain(n => n + 1); };
  const start = () => { holdGift(code!); if (hasSession()) window.location.assign('/'); else onGetStarted(); };
  const home: Act = [T.home, () => go('/')], look_: Act = [T.look, preview], copy_: Act = [copied ? T.copied : T.copy, () => void copy()];

  const v: { title: string; sub?: string; main: Act; more?: Act[] } = !found ? { title: T.helloNoName, main: [T.openIt, unseal] }
    : found === 'failed' ? { title: T.failed, sub: T.failedSub, main: [T.again, retry] }
    : found === 'lost' ? { title: T.lost, sub: T.lostSub, main: home }
    : found.state === 'gone' ? { title: T.gone, sub: T.goneSub, main: home }
    : paid ? (found.state === 'opened' ? { title: T.opened, sub: f(T.openedSub, { names }), main: home }
      : found.state === 'unpaid' ? { title: T.paying, sub: T.payingSub, main: [T.again, retry] }
      : { title: T.yours, sub: found.mail ? T.yoursMail : T.yoursSub, ...(typeof navigator.share === 'function' ? { main: [T.send, () => void send()], more: [copy_, look_] } : { main: copy_, more: [look_] }) })
    : found.state === 'opened' ? { title: T.used, sub: T.usedSub, main: [T.logIn, onLogin], more: [home] }
    : found.state === 'unpaid' ? { title: T.wait, sub: T.waitSub, main: [T.again, retry] }
    : !open ? { title: f(T.hello, { name: found.from }), main: [T.openIt, unseal] }
    : { title: T.title, sub: T.sub, main: [T.start, start], ...(hasSession() ? {} : { more: [[T.have, () => { holdGift(code!); onLogin(); }]] }) };
  const bg = TONES[look.tone].bg;
  const buttons = (
    <>
      <button type="button" disabled={eager} onClick={v.main[1]} className="deck-btn w-full bg-slate-900 text-white hover:bg-black lg:w-auto lg:min-w-[15rem] lg:px-10">{v.main[0]}</button>
      {v.more?.map(([label, run]) => <button key={run === preview ? 'look' : 'more'} type="button" onClick={run} className="h-12 px-2 lg:px-0 text-[16px] font-semibold text-slate-900 hover:opacity-65">{label}</button>)}
    </>
  );

  return (
    <main className="relative min-h-[max(36rem,100svh)] flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,27.5rem)] lg:gap-14 xl:gap-20 lg:items-center px-5 lg:px-14 xl:px-[max(5rem,calc(50%-38.5rem))] pt-[4.7rem] lg:pt-[5rem] lg:pb-12 overflow-x-clip text-slate-900 transition-[background-color] duration-700" style={{ background: bg }}>
      <p className="absolute inset-x-0 top-0 h-[4.6rem] flex items-center justify-center gap-1.5"><DragonflyMark size={24} rippleOnMount={false} /><span className="font-display text-[24px] sm:text-[29px] leading-none">Belluh</span></p>
      <div className="w-full max-w-[33rem] mx-auto lg:max-w-none [word-break:auto-phrase]" aria-live="polite">
        <div key={v.title} className={`invite-hello ${found ? 'animate-fade-in' : ''}`}>
          <h1 className="hero-title font-display break-words [text-wrap:balance]" style={{ ['--ems' as any]: folded(v.title) }}>{v.title}</h1>
          {v.sub && <p className="mt-3 lg:mt-7 text-[16.5px] lg:text-[1.3rem] leading-[1.45] text-slate-800 max-w-[33rem] [text-wrap:pretty]">{v.sub}</p>}
        </div>
        <div className="invite-hello hidden lg:flex flex-wrap items-center gap-x-6 gap-y-2 mt-10">{buttons}</div>
        {spelled && <p className="hidden lg:block mt-5 text-[16px] font-semibold break-all select-all">{link()}</p>}
      </div>
      <div className="flex-1 lg:flex-none flex flex-col w-full max-w-[33rem] mx-auto lg:max-w-none">
        {/* The envelope is a button too: it's the thing people will want to touch */}
        <div ref={stage} className="relative flex-1 lg:flex-none mt-6 lg:mt-0 min-h-[16.5rem] lg:h-[min(38rem,calc(100svh-9rem))]" style={{ clipPath: 'inset(-6rem -3rem 0 -3rem)' }}>
          <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-[26rem] lg:w-[30rem] lg:max-w-none">
            <div onClick={paid || opened ? undefined : unseal} className={`absolute inset-x-0 bottom-1/2 mb-[-31.1%] ${paid || opened ? '' : 'cursor-pointer'}`}>
              <GiftEnvelope look={look} names={names} note={gift?.note ?? ''} from={gift?.from ?? ''} line={d.gift.withLove} closed={!opened} mailed={!!gift?.mail && !!paid} shut="0px" out={`${out}px`} className="" label={opened ? `${d.gift.yearFor} ${names}. ${gift?.note ?? ''} ${gift?.from ?? ''}` : names || T.helloNoName} />
            </div>
          </div>
        </div>
        <div className="invite-hello lg:hidden sticky bottom-0 z-10 -mx-5 px-5 pt-5 pb-4 flex flex-col transition-[background-color] duration-700" style={{ background: bg }}>{buttons}{spelled && <p className="text-center text-[15px] font-semibold break-all select-all">{link()}</p>}</div>
      </div>
    </main>
  );
};

export default Gift;
