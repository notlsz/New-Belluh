// Other Half, from the camera to the picture the two of them share (docs/other-half.md). One phone that's handed over, or
// two phones and a link: either way nobody sees anything until both halves are in, and then both see it at once.
import { addressHere } from '../../lib/address';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/half';
import deckUi from '../../i18n/ui/deck';
import DragonflyMark from '../DragonflyMark';
import PosterView from './PosterView';
import Tells, { GROUND } from './Tells';
import Viewfinder, { standing } from './Viewfinder';
import { closeEye, type Look } from '../../lib/half/eye';
import { between, halfHash, newKey, seal, SHEET, stamp, unseal, type Half, type HalfFacts, type Side, type Told } from '../../lib/half/half';
import { cutOut, pack, topOf, unpack } from '../../lib/half/pack';
import { drawPlain, drawPoster, lettersFor, PAIRS, serifHere, still, type Poster } from '../../lib/half/poster';
import { clip } from '../../lib/half/film';
import { halves, votes, type VoteView } from '../../lib/half/api';
import { doneWaiting, holdPage, keepVote, keepWaiting, madeHere } from '../../lib/half/keep';
import { localeFor, pathIn } from '../../i18n/locale';
import { nameFrom } from '../../lib/invite';
import { trackEvent } from '../../services/analytics';
import { offerWays } from '../../lib/passOn';

/** One side, ready to be drawn */
type Done = HalfFacts & { cut: HTMLCanvasElement };
type Step = 'shoot' | 'check' | 'tell' | 'sign' | 'pass' | 'turn' | 'seal' | 'ready' | 'loading' | 'asked' | 'both' | 'gone' | 'full';
const NAME = 'belluh_half_name';
/** Where the links lead: here, except from inside the iPhone and Android apps, whose own address means nothing to anyone else */
const siteHere = () => { const l = window.location; return /^https?:$/.test(l.protocol) && (l.hostname !== 'localhost' || l.port) ? l.origin : 'https://belluh.com'; };
/** A phone is handed over; at a laptop two people trade places */
const coarse = () => typeof window === 'undefined' || !window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
const lastName = () => { try { return nameFrom(localStorage.getItem(NAME)); } catch { return ''; } };

/** One side standing on its color, the other still empty */
const Alone: React.FC<{ cut: HTMLCanvasElement; ends: number; side: Side; other: React.ReactNode }> = ({ cut, ends, side, other }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { cut.className = 'block w-full h-full'; cut.style.transform = standing(ends); ref.current?.replaceChildren(cut); }, [cut, ends]);
  return (
    <div className="relative flex-1 min-h-0 [container-type:size]">
      <div ref={ref} className="absolute bottom-0 h-[min(100cqh,138.9cqw)] overflow-hidden" style={{ aspectRatio: `${SHEET.w / 2} / ${SHEET.h}`, [side === 'left' ? 'right' : 'left']: '50%' }} />
      <div className="absolute inset-y-0 w-1/2 flex items-center justify-center" style={{ [side === 'left' ? 'left' : 'right']: '50%' }}>{other}</div>
    </div>
  );
};

const HalfMaker: React.FC<{ link?: { id: string; key: string } | null; /** On belluh.com/half the address says which half is out; inside the app it's left alone */ page?: boolean; /** Who's signed in */ me?: string; onClose: () => void; /** Someone wants to keep it: it's held on this device (keep.ts) */ onStory: () => void }> = ({ link, page: onPage, me, onClose, onStory }) => {
  const T = useUi(words), K = useUi(deckUi), { f, num, lang, tag, country, date } = useI18n();
  const [step, setStepOnly] = useState<Step>(link ? 'loading' : 'shoot');
  const [side, setSide] = useState<Side>('left');                      // whose turn it is
  const [cut, setCut] = useState<HTMLCanvasElement | null>(null), [facts, setFacts] = useState<Partial<HalfFacts>>({});
  const [left, setLeft] = useState<Done | null>(null), [right, setRight] = useState<Done | null>(null);
  const [out, setOut] = useState<{ id: string; key: string } | null>(link ?? null);       // the packet, once there is one
  const [note, setNote] = useState<string | null>(null), setStep = (s: Step, why: string | null = null) => { setStepOnly(s); setNote(why); };
  const [busy, setBusy] = useState(false), [pair, setPair] = useState(0), [fresh, setFresh] = useState(true), [ground, setGround] = useState(GROUND[0]), [asking, setAsking] = useState(false);
  const [vote, setVote] = useState<VoteView | null>(null), [met, setMet] = useState(false), alive = useRef(true);
  useEffect(() => { alive.current = true; const was = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { alive.current = false; document.body.style.overflow = was; closeEye(); }; }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);

  const colors = PAIRS[pair], done = async (h: Half): Promise<Done> => { const { picture, side: _s, ...rest } = h; return { ...rest, cut: (await unpack(picture))[0] }; };
  const wrong = (status: number) => (status === 429 || status === 503 ? T.busy : T.failed);

  // ---- A link: ours, still waiting; theirs, to be answered; or one that's already whole ----
  const open = useCallback(async (id: string, key: string) => {
    setStep('loading');
    const first = await halves.get(id, 'left'); if (!alive.current) return;
    if (first.status === 404 || first.status === 410) { doneWaiting(id); setStep('gone'); return; }
    if (!first.data) { setNote(wrong(first.status)); return; }
    let one: Done; try { one = await done(await unseal(first.data, key, 'left')); } catch { setStep('gone'); return; }
    const second = await halves.get(id, 'right'); if (!alive.current) return;
    setLeft(one);
    if (second.data && second.status === 200) { try { setRight(await done(await unseal(second.data, key, 'right'))); setStep('both'); return; } catch { /* not theirs to read: it's as good as missing */ } }
    if (madeHere(id)) { setStep('ready'); return; }
    setSide('right'); setStep('asked'); trackEvent('half_opened');
  }, []);
  useEffect(() => { if (link) void open(link.id, link.key); }, [link?.id, link?.key]);

  // While theirs isn't in: asked often at first, then less, and again whenever this page is looked at
  useEffect(() => {
    if (step !== 'ready' || !out) return;
    let off = false, t = 0; const began = Date.now();
    const ask = async () => {
      if (off) return;
      if (!document.hidden) {
        const r = await halves.look(out.id); if (off) return;
        if (r.status === 404) { doneWaiting(out.id); setStep('gone'); return; }
        if (r.data?.both) { const g = await halves.get(out.id, 'right'); if (off) return; if (g.data) { try { const d = await done(await unseal(g.data, out.key, 'right')); if (!off) { setRight(d); setStep('both'); } return; } catch { /* asked again */ } } }
      }
      const age = Date.now() - began; if (age < 20 * 60_000) t = window.setTimeout(ask, age < 60_000 ? 4000 : age < 5 * 60_000 ? 12_000 : 40_000);
    };
    t = window.setTimeout(ask, 2500);
    const back = () => { if (!document.hidden) { clearTimeout(t); void ask(); } };
    document.addEventListener('visibilitychange', back);
    return () => { off = true; clearTimeout(t); document.removeEventListener('visibilitychange', back); };
  }, [step, out?.id]);

  // ---- Taking one ----
  const looked = (l: Look) => { const c = cutOut(l, side); setCut(c); setFacts({ ...stamp(), ends: l.ends, top: topOf(c, side), v: 1 }); setStep('check'); trackEvent('half_taken', { side }); };
  const told = (t: Told) => { setFacts(x => ({ ...x, told: t })); setStep('sign'); };
  const [name, setName] = useState(''), clean = nameFrom(name);
  useEffect(() => { if (step === 'sign') setName(side === 'left' || link ? lastName() || nameFrom(me) : ''); }, [step, side]);
  const mine = (): Done => ({ ...(facts as HalfFacts), name: clean, cut: cut! });
  const keepName = () => { if (side === 'left' || link) { try { localStorage.setItem(NAME, clean); } catch { /* asked again next time */ } } };

  const here = () => { keepName(); setLeft(mine()); setCut(null); setFacts({}); setSide('right'); setStep('pass'); trackEvent('half_here'); };
  const away = async () => {
    keepName(); const d = mine(); setLeft(d); setStep('seal');
    try {
      const key = newKey(), { cut: c, ...rest } = d, bytes = await seal({ ...rest, side: 'left', picture: await pack([c]) }, key), r = await halves.leave(bytes, key, lang);
      if (!alive.current) return;
      if (!r.data?.id) { setStep('sign', wrong(r.status)); return; }
      keepWaiting(r.data.id, key); setOut({ id: r.data.id, key }); setStep('ready'); trackEvent('half_sealed');
      if (onPage) window.history.replaceState(window.history.state, '', `${window.location.pathname}${halfHash(r.data.id, key)}`);
    } catch { if (alive.current) setStep('sign', T.failed); }
  };
  const answer = async () => {
    keepName(); const d = mine(); setNote(null);
    if (!link) { setRight(d); setStep('both'); return; }
    setBusy(true);
    try {
      const { cut: c, ...rest } = d, r = await halves.answer(link.id, await seal({ ...rest, side: 'right', picture: await pack([c]) }, link.key));
      if (!alive.current) return;
      if (r.status === 409) { setStep('full'); return; }
      if (r.status === 404) { setStep('gone'); return; }
      if (!r.data) { setNote(wrong(r.status)); return; }
      setRight(d); setStep('both'); trackEvent('half_answered');
    } catch { if (alive.current) setNote(T.failed); } finally { if (alive.current) setBusy(false); }
  };

  // ---- The picture ----
  const say = (t: Told | null) => (t?.own ?? (t?.n !== undefined ? T.tells[t.n] : '') ?? '');
  const gap = left && right && (link || out) ? between(left, right) : null, far = !!gap && (gap.hours > 0 || gap.days);
  const clock = (h: HalfFacts) => date(new Date(`${h.at}Z`), { hour: 'numeric', minute: '2-digit', timeZone: 'UTC', ...(gap?.years ? { year: 'numeric', month: 'short', day: 'numeric' } : gap?.days ? { weekday: 'short' } : {}) });
  const hours = gap ? num(Math.round(gap.hours * 2) / 2) : '';
  const apart = !gap ? '' : gap.years ? f(T.years, { year: String(Math.max(+left!.at.slice(0, 4), +right!.at.slice(0, 4))) }) : gap.hours > 0 ? (gap.seconds <= 120 ? f(T.apartFar, { s: num(gap.seconds), h: hours }) : f(T.clocks, { h: hours })) : gap.seconds <= 120 ? f(T.apart, { s: num(gap.seconds) }) : '';
  const poster = useMemo<Poster | null>(() => (left && right ? {
    left: left.cut, right: right.cut, ends: Math.min(left.ends, right.ends), top: Math.min(left.top, right.top), pair: colors, title: K.better, names: [left.name, right.name], tells: [say(right.told), say(left.told)],
    clocks: far ? [clock(left), clock(right)] : null, line: vote ? T.stake : apart || T.stake, foot: addressHere('/half'), serif: serifHere(), cjk: ['ja', 'zh', 'ko'].includes(lang),
  } : null), [left, right, colors, vote, T, lang, tag]);
  // Drawn ahead, so a press opens the share sheet at once (a phone only allows it right after the press)
  const [shot, setShot] = useState<Blob | null>(null), [film, setFilm] = useState<Blob | null>(null);
  useEffect(() => {
    setShot(null); setFilm(null); if (!poster || !met) return;
    let off = false; void lettersFor(poster).then(() => still(c => drawPoster(c, poster))).then(b => { if (!off) setShot(b); }).then(() => (off ? null : clip(poster))).then(b => { if (!off) setFilm(b); });
    return () => { off = true; };
  }, [poster, met]);
  useEffect(() => { if (step !== 'both') return; trackEvent('half_met', { far, two: !!(link || out) }); if (out) doneWaiting(out.id); }, [step]);

  const page = (p: string) => `${siteHere()}${pathIn(p, localeFor(lang, country))}`, voteLink = vote ? `${page('/vote')}?v=${vote.id}` : '';
  const copy = async (s: string) => { try { await navigator.clipboard.writeText(s); return true; } catch { return false; } };
  const [copied, setCopied] = useState(false);
  const flash = () => { setCopied(true); setTimeout(() => alive.current && setCopied(false), 2400); };
  const sendWords = async (text: string, url: string) => {
    try { if (navigator.share) { await navigator.share({ text, url }); trackEvent('half_sent'); return; } } catch (e) { if ((e as Error)?.name === 'AbortError') return; }
    offerWays(text, url); if (await copy(`${text} ${url}`)) flash(); else setNote(url);
  };
  /** Files alone: with words beside them some apps drop out of the list, Instagram first */
  const sendFile = async (b: Blob, video = false) => {
    const file = new File([b], video ? 'belluh-half.mp4' : 'belluh-half.jpg', { type: b.type });
    try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); trackEvent('half_shared', { video }); return; } } catch (e) { if ((e as Error)?.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); trackEvent('half_saved', { video });
  };
  const plain = async () => { if (poster) { const b = await still(c => drawPlain(c, poster)); if (b) await sendFile(b); } };
  const friends = async () => {
    if (!poster || !left || !right || busy) return; setBusy(true); setNote(null);
    try {
      const facts = { names: [left.name, right.name] as [string, string], told: [right.told, left.told] as [Told | null, Told | null], pair, ends: poster.ends, top: poster.top, clocks: poster.clocks ?? null, lang };
      const r = await votes.open(facts, await pack([left.cut, right.cut], 1000, 0.8)); if (!alive.current) return;
      if (!r.data?.id) { setNote(r.status === 422 ? T.refused : wrong(r.status)); return; }
      keepVote({ v: r.data.id, owner: r.data.owner, names: facts.names }); setFresh(false);
      setVote({ id: r.data.id, ...facts, picture: '', taps: [0, 0], mine: null, closes: new Date(Date.now() + 86_400_000).toISOString(), open: true }); trackEvent('half_vote_up');
    } catch { if (alive.current) setNote(T.failed); } finally { if (alive.current) setBusy(false); }
  };
  useEffect(() => {
    if (!vote?.id) return;
    let off = false, t = 0; const ask = async () => { if (off) return; if (!document.hidden) { const r = await votes.see(vote.id); if (!off && r.data?.taps) setVote(v => (v ? { ...v, taps: r.data!.taps, open: r.data!.open } : v)); } t = window.setTimeout(ask, 12_000); };
    t = window.setTimeout(ask, 6000); return () => { off = true; clearTimeout(t); };
  }, [vote?.id]);
  const post = () => { void copy(voteLink); setNote(T.postNote); const b = film ?? shot; if (b) void sendFile(b, b === film); };
  const story = async () => { const b = shot; if (!b || !left || !right) return; trackEvent('half_story'); await holdPage(b, { names: [left.name, right.name], tells: [say(right.told), say(left.told)] }); onStory(); };

  // ---- What's on the screen ----
  const ink = 'text-slate-900', big = 'font-display text-[clamp(2.1rem,9vw,3.4rem)] leading-[1.02] text-slate-900 [text-wrap:balance] [word-break:auto-phrase]', sub = 'mt-3 text-[17px] lg:text-[19px] leading-[1.42] text-slate-800 [text-wrap:balance]';
  const DARK = 'deck-btn w-full bg-slate-900 text-white hover:bg-black', WHITE = 'deck-btn w-full bg-white text-slate-900 hover:bg-slate-50', QUIET = 'h-12 px-3 inline-flex items-center justify-center text-[15.5px] font-semibold text-slate-900 hover:opacity-65';
  const shut = (who: string) => <span className="block max-w-[11ch] px-3 text-center font-display text-[clamp(1.5rem,6.4vw,2.6rem)] leading-[1.06] text-slate-900 [text-wrap:balance] [word-break:auto-phrase]">{who}</span>;
  const foot = (kids: React.ReactNode) => <div className="shrink-0 w-full max-w-[27rem] mx-auto px-5 pt-4 pb-[max(1.1rem,env(safe-area-inset-bottom))] grid gap-2.5">{note && <p className="text-center text-[15.5px] font-semibold leading-snug text-slate-900 [text-wrap:balance] break-words" role="alert">{note}</p>}{kids}</div>;
  const middle = (title: string, more?: string, kids?: React.ReactNode) => <div className="flex-1 min-h-0 overflow-y-auto flex flex-col"><div className="m-auto w-full max-w-[27rem] px-6 py-6 text-center"><h1 className={big}>{title}</h1>{more && <p className={sub}>{more}</p>}{kids && <div className="mt-8 grid gap-2.5">{kids}</div>}</div></div>;
  const lead = vote ? (vote.taps[0] === vote.taps[1] ? (vote.taps[0] ? T.even : '') : f(T.ahead, { name: vote.names[vote.taps[1] > vote.taps[0] ? 1 : 0] })) : '';
  const them = left?.name ? f(T.waits, { name: left.name }) : T.theirs;

  return (
    <div role="dialog" aria-modal="true" aria-label={T.docTitle} data-testid="half" data-step={step} className="fixed inset-0 z-[120] flex flex-col font-sans" style={{ backgroundColor: ground, transition: 'background-color .5s', backgroundImage: step === 'tell' ? 'none' : `linear-gradient(90deg, ${colors[0]} 50%, ${colors[1]} 50%)` }}>
      <header className="relative z-10 shrink-0 h-[3.6rem] flex items-center justify-center gap-1.5">
        <DragonflyMark size={22} rippleOnMount={false} className="mark-ink" /><span className={`font-display text-[24px] leading-none ${ink}`}>Belluh</span>
        <button type="button" onClick={onClose} aria-label={T.close} className="absolute right-1.5 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center text-slate-900"><X size={22} /></button>
      </header>
      <div className="relative flex-1 min-h-0 flex flex-col">
        {step === 'loading' && middle(note ?? T.opening, undefined, note ? <button type="button" onClick={() => link && void open(link.id, link.key)} className={DARK}>{T.retry}</button> : undefined)}
        {step === 'gone' && middle(T.gone, T.goneSub, <button type="button" onClick={() => { if (onPage) window.history.replaceState(null, '', window.location.pathname); setOut(null); setSide('left'); setLeft(null); setStep('shoot'); }} className={DARK}>{T.mine}</button>)}
        {step === 'full' && middle(T.full, undefined, <button type="button" onClick={onClose} className={DARK}>{T.home}</button>)}
        {step === 'asked' && <>
          <div className="shrink-0 px-6 pt-1 text-center"><h1 className={big}>{left?.name ? f(T.asked, { name: left.name }) : T.askedNoName}</h1><p className={`${sub} max-w-[24rem] mx-auto`}>{T.askedSub}</p></div>
          <div className="flex-1 min-h-0 grid grid-cols-2 items-center"><span className="flex justify-center">{shut(them)}</span><span className="flex justify-center font-display text-[clamp(5rem,30vw,11rem)] leading-none text-slate-900" aria-hidden>?</span></div>
          {foot(<><button type="button" onClick={() => setStep('shoot')} className={DARK}>{T.mine}</button><p className="text-center text-[13.5px] leading-snug text-slate-800 [text-wrap:balance]">{T.safe}</p></>)}
        </>}
        {step === 'shoot' && <Viewfinder key={side} side={side} pair={colors} other={shut(side === 'left' ? T.theirs : them)} onLook={looked} />}
        {step === 'check' && cut && <><Alone cut={cut} ends={facts.ends ?? 1} side={side} other={shut(side === 'left' ? T.theirs : them)} />{foot(<div className="grid grid-cols-2 gap-2.5"><button type="button" onClick={() => setStep('shoot')} className={WHITE}>{T.again}</button><button type="button" onClick={() => setStep('tell')} className={DARK}>{T.keep}</button></div>)}</>}
        {step === 'tell' && <Tells onTold={told} onGround={setGround} />}
        {step === 'sign' && middle(T.sign, undefined, (
          <form className="grid gap-2.5" onSubmit={e => { e.preventDefault(); if (clean && (side === 'right')) void answer(); }}>
            <input autoFocus value={name} onChange={e => setName(e.target.value.slice(0, 24))} placeholder={T.name} aria-label={T.name} autoComplete="given-name" enterKeyHint="done" className="w-full h-[4.2rem] rounded-[1.6rem] bg-white px-5 text-center font-display text-[1.8rem] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-[3px] focus:ring-slate-900" />
            {side === 'left' ? <><p className="mt-7 mb-1 text-[18px] font-semibold text-slate-900">{T.where}</p><button type="button" disabled={!clean} onClick={here} className={DARK}>{T.here}</button><button type="button" disabled={!clean} onClick={() => void away()} className={WHITE}>{T.away}</button></>
              : <button type="submit" disabled={!clean || busy} className={DARK}>{busy ? T.sealing : K.halfSee}</button>}
            {note && <p className="mt-2 text-[15.5px] font-semibold leading-snug text-slate-900 [text-wrap:balance]" role="alert">{note}</p>}
          </form>
        ))}
        {step === 'pass' && middle(coarse() ? T.pass : T.swap, T.passSub, <button type="button" onClick={() => setStep('turn')} className={DARK}>{T.passGo}</button>)}
        {step === 'turn' && middle(f(T.turn, { name: left?.name ?? '' }), T.turnSub, <button type="button" onClick={() => setStep('shoot')} className={DARK}>{T.mine}</button>)}
        {step === 'seal' && middle(T.sealing)}
        {step === 'ready' && left && out && <><div className="shrink-0 px-6 pt-1 text-center"><h1 className={big}>{T.ready}</h1><p className={`${sub} max-w-[24rem] mx-auto`}>{T.readySub}</p></div><Alone cut={left.cut} ends={left.ends} side="left" other={shut(T.theirs)} />{foot(<div className={typeof navigator !== 'undefined' && 'share' in navigator ? 'grid grid-cols-2 gap-2.5' : ''}>{typeof navigator !== 'undefined' && 'share' in navigator && <button type="button" onClick={() => void sendWords(T.text, `${page('/half')}${halfHash(out.id, out.key)}`)} className={`${DARK} order-2`}>{T.send}</button>}<button type="button" onClick={async () => { const u = `${page('/half')}${halfHash(out.id, out.key)}`; if (await copy(u)) flash(); else setNote(u); }} className={'share' in navigator ? WHITE : DARK}>{copied ? T.copied : T.copy}</button></div>)}</>}
        {step === 'both' && poster && <>
          <div className="relative flex-1 min-h-0 flex items-center justify-center"><PosterView poster={poster} play={fresh} onMet={() => setMet(true)} label={`${poster.names.join(' & ')}. ${K.better}`} className="block w-full h-full" /></div>
          <div className={`transition-opacity duration-500 ${met ? '' : 'opacity-0 pointer-events-none'}`}>
            {foot(vote ? <>
              <p className="text-center text-[16.5px] font-semibold leading-snug text-slate-900 [text-wrap:balance]" role="status">{vote.taps[0] + vote.taps[1] ? `${f(T.taps, { n: num(vote.taps[0] + vote.taps[1]) })}${/^(ja|zh)/.test(lang) ? '。' : '. '}${lead}` : `${T.up} ${T.upSub}`}</p>
              <div className="grid grid-cols-2 gap-2.5"><button type="button" onClick={() => void sendWords(T.textVote, voteLink)} className={WHITE}>{copied ? T.copied : T.sendLink}</button><button type="button" disabled={!shot} onClick={post} className={DARK}>{T.post}</button></div>
              <div className="flex flex-wrap justify-center gap-x-2 -my-1"><button type="button" disabled={!shot} onClick={() => void story()} className={QUIET}>{T.story}</button></div>
            </> : asking ? <>
              <p className="text-center text-[16.5px] font-semibold leading-snug text-slate-900 [text-wrap:balance]">{T.upAsk}</p>
              <div className="grid grid-cols-2 gap-2.5"><button type="button" disabled={busy} onClick={() => { setAsking(false); setNote(null); }} className={WHITE}>{K.notNow}</button><button type="button" disabled={busy} onClick={() => void friends()} className={DARK}>{T.putUp}</button></div>
            </> : <>
              <div className="flex justify-center gap-3.5 -mt-1 mb-1" role="group" aria-label={T.colors}>{PAIRS.map((x, i) => <button key={x[0] + x[1]} type="button" onClick={() => { setFresh(false); setPair(i); }} aria-label={`${T.colors} ${i + 1}`} aria-pressed={pair === i} className={`w-9 h-9 rounded-full transition-transform ${pair === i ? 'scale-100 ring-[3px] ring-slate-900' : 'scale-[.82]'}`} style={{ background: `linear-gradient(90deg, ${x[0]} 50%, ${x[1]} 50%)`, boxShadow: pair === i ? undefined : 'inset 0 0 0 2px rgba(15,23,42,.55)' }} />)}</div>
              <div className="grid grid-cols-2 gap-2.5"><button type="button" disabled={!shot} onClick={() => shot && void sendFile(shot)} className={WHITE}>{T.picture}</button><button type="button" onClick={() => { setAsking(true); setNote(null); }} className={DARK}>{T.friends}</button></div>
              <div className="flex flex-wrap justify-center gap-x-1 -my-1"><button type="button" disabled={!shot} onClick={() => void story()} className={QUIET}>{T.story}</button><button type="button" onClick={() => void plain()} className={QUIET}>{T.plain}</button></div>
            </>)}
          </div>
        </>}
      </div>
    </div>
  );
};
export default HalfMaker;
