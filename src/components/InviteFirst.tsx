// Home until your partner joins. You've found each other; the one thing to do now is ask them out: Bella plans a real
// evening, and that evening is the invitation (a plain link works too). It's worked like the deck it will become. Below
// it, what opens once they're in, and a way to plan a surprise with Bella in the meantime.
import React, { useEffect, useRef, useState } from 'react';
import { makeInviteLink } from '../services/invites';
import { useI18n, useUi } from '../i18n';
import strings from '../i18n/ui/inviteFirst';
import onboarding from '../i18n/ui/onboarding';
import datesUi from '../i18n/ui/dates';
import card from '../i18n/ui/dateCard';
import deckUi from '../i18n/ui/deck';
import oneTap from '../i18n/ui/oneTap';
import howWeMetUi from '../i18n/ui/howWeMet';
import photoUi from '../i18n/ui/photoStory';
import twistUi from '../i18n/ui/twist';
import drawUi from '../i18n/ui/draw';
import wordUi from '../i18n/ui/word';
import { Emoji } from '../lib/emoji3d';
import { widest } from '../lib/ems';
import { phrases } from '../lib/phrases';
import Phrased from './Phrased';
import { dateKey, dayNumber, dayOneOf, ground } from '../lib/deck';
import { heldOwes } from '../lib/half/keep';
import { trackEvent } from '../services/analytics';
import kissUi from '../i18n/ui/kiss';
import KissFace from './kiss/KissFace';
import { tonesOf, useAct } from './kiss/Ours';
import { useHung } from './kiss/useHung';
import { useKiss } from './kiss/useKiss';
import { kept } from '../lib/kiss/keep';
import { useSaid } from './kiss/said';
import { ACTS } from '../lib/kiss/kiss';
import { offerWays } from '../lib/passOn';
import { whenText } from '../../supabase/functions/_shared/datewords';
import DateNight from './dates/DateNight';
import DateSetup from './dates/DateSetup';
import { useDates } from './dates/useDates';
import Deck, { DeckButtons, type DeckHandle, type DeckItem } from './deck/Deck';
import Sheet from './deck/Sheet';
import Ticket from './deck/Ticket';
import { EveningFace, LookingFace, PlainFace, RatherFace } from './deck/faces';

interface Pending { id: string; inviter: { id: string; name: string; avatar: string } }
interface Props {
  /** Only this browser can open it so far (KeepIt.tsx) */
  guest?: boolean;
  /** Made on this page a moment ago: nothing is planned yet, so the first card is there before the server has said so */
  fresh?: boolean;
  me: { id: string; name: string; avatar: string };
  onWrite: (prompt?: string) => void;
  partnerName?: string | null;
  facts?: string;
  pendingInvites?: Pending[];
  onAcceptInvite?: (id: string) => void;
  onDeclineInvite?: (id: string) => void;
  onAskBella: () => void;
  onLookAround: () => void;
  onHowWeMet?: () => void;
  onPhotos?: () => void;
  /** Half a face each, which the other one can answer without an account */
  onHalf?: () => void;
  /** Ten seconds each (docs/draw-me.md): drawing back is all it takes to be in here too */
  onDraw?: () => void;
  /** One word neither can say until midnight (docs/dont-say-it.md): whoever opens the link is playing, and in here with one more tap */
  onWord?: () => void;
  /** They came from a phone that said "now" (?tab=kiss) */
  openKiss?: boolean;
  color?: string | null;
}
const Museum = React.lazy(() => import('./draw/Museum')), KissDay = React.lazy(() => import('./kiss/Ours'));
const CARD_EMOJI = ['📖', '💬', '✨'];

const InviteFirst: React.FC<Props> = ({ guest, fresh, me, onWrite, partnerName, facts, pendingInvites = [], onAcceptInvite, onDeclineInvite, onAskBella, onLookAround, onHowWeMet, onPhotos, onHalf, onDraw, onWord, openKiss, color = null }) => {
  const T = useUi(strings), O = useUi(onboarding), D = useUi(datesUi), C = useUi(card), K = useUi(deckUi), H = useUi(howWeMetUi), P = useUi(photoUi), G = useUi(oneTap), W = useUi(twistUi), X = useUi(drawUi), Y = useUi(wordUi);
  const { f, num, tag, lang, country } = useI18n(), KI = useUi(kissUi), S = useSaid();
  const name = partnerName?.trim().split(/\s+/)[0] || '', day = dayNumber(dayOneOf(facts)), deck = useRef<DeckHandle>(null);
  const [state, setState] = useState<'idle' | 'making' | 'copied' | 'shared' | 'error'>('idle');
  const [link, setLink] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'setup' | 'evening' | null>(null);
  const [rather, setRather] = useState(false), owes = heldOwes(), [tick, setTick] = useState(0);
  useEffect(() => { const on = () => setTick(n => n + 1); window.addEventListener('belluh:refresh', on); return () => window.removeEventListener('belluh:refresh', on); }, []);
  // Null once the server has answered without one: it has no dates to plan yet, and then it's the link alone
  const d = useDates(me.id), view = d.view, night = view?.night ?? null, none = d.known && !view;

  // The one who isn't in Belluh yet may well be in the room: two thumbs on this phone, and there's something of theirs in it (docs/kiss.md)
  const one = { id: me.id, name: me.name.split(' ')[0], color }, kiss = useKiss(me.id, null, tick), onWall = useHung(one, null, tick).wall, [act] = useAct(), i = ACTS.indexOf(act), tones = tonesOf(one, null), [later, setLater] = useState(() => { try { return sessionStorage.getItem('belluh_kiss_later') === '1'; } catch { return false; } }), ask = !later && (kiss.known && kiss.x ? !kiss.x.n : !!fresh && !kept().length); // somebody who's just come has none, whatever the server is still about to say: the card doesn't wait for it, and none slides in front of another
  useEffect(() => { if (openKiss) kiss.setOpen(true); }, []);
  const hung = kiss.x?.today.length ? [...kiss.x.today].sort((a, b) => b.kiss.ms - a.kiss.ms)[0] : null;

  const send = async () => {
    setState('making');
    const url = link ?? await makeInviteLink(lang, country).catch(() => null);
    if (!url) { setState('error'); return; }
    setLink(url);
    // The words end with the link, so it isn't passed again (chats would show it twice)
    try { if (navigator.share) { await navigator.share({ text: f(O.shareText, { url }) }); setState('shared'); return; } } catch (err) { if ((err as Error)?.name === 'AbortError') { setState('idle'); return; } }
    offerWays(f(O.shareText, { url })); try { await navigator.clipboard.writeText(url); setState('copied'); } catch { setState('idle'); }
  };
  // Once the other one has the link there's something to lose: a guest is asked to keep it, one time
  const sent = state === 'shared' || state === 'copied' || d.asked === 'shared' || d.asked === 'copied';
  useEffect(() => {
    if (!guest || !sent) return;
    try { if (localStorage.getItem('belluh_keep_asked')) return; localStorage.setItem('belluh_keep_asked', '1'); } catch { return; }
    const t = setTimeout(() => window.dispatchEvent(new Event('belluh:keep')), 1600); return () => clearTimeout(t);
  }, [guest, sent]);
  const status = state === 'making' ? T.making : state === 'copied' ? T.copied : state === 'shared' ? T.shared : state === 'error' ? T.error : null;
  const asked = !!night && (d.asked === 'shared' || d.asked === 'copied' || night.mine), title = name ? f(D.soloTitle, { name }) : D.soloTitleNoName;

  let item: (DeckItem & { bare?: boolean; third?: { label: string; run: () => void } }) | null = null;
  if (night) {
    const other = night.more ? { label: C.another, stay: true, run: () => setRather(true) } : { label: C.notThis, stay: true, run: () => void d.answer('no') };
    if (d.looking) item = { id: 'looking', label: D.looking[0], bare: true, face: <LookingFace lines={D.looking.map(x => f(x, { place: (view?.setup?.place ?? '').split(',')[0].trim() }))} /> };
    else if (rather) item = { id: 'rather', label: C.rather, bare: true, face: <RatherFace onPick={h => { setRather(false); void d.answer('other', h); }} />, third: { label: K.notNow, run: () => setRather(false) } };
    else item = { id: `${night.id}:${night.title}`, label: night.title, open: () => setSheet('evening'), left: other, face: <EveningFace night={night} them={null} name={name} status={D.soloSees} />, right: { label: d.asked === 'making' ? D.making : name ? f(D.send, { name }) : D.sendNoName, stay: true, run: () => void d.askOut() } };
  } else if ((kiss.known || fresh) && (view ? !view.setup : fresh && !d.known)) item = { id: 'offer', label: title, face: <PlainFace art={['🍜', '📚']} tone="rose" label={owes ? f(K.owes, { name: owes }) : view && view.pay.left !== null ? D.onUs : undefined} title={D.soloBody} />, right: { label: D.offerCta, stay: true, run: () => { trackEvent('dates_opened', { solo: true }); setSheet('setup'); } } };

  // First of all, the two of them: before a date is asked for, and as the day's picture once it's been
  if (ask && !night) item = { id: 'kiss', label: KI.ctaOne[i], open: () => kiss.setOpen(true), face: <KissFace tones={tones} names={name ? [one.name, name] : null} act={act} head={name ? f(KI.here, { name }) : KI.hereOne} />, left: { label: KI.later, run: () => { setLater(true); try { sessionStorage.setItem('belluh_kiss_later', '1'); } catch { /* asked again next time */ } } }, right: { label: name ? f(KI.cta[i], { name }) : KI.ctaOne[i], stay: true, run: () => kiss.setOpen(true) } };

  const heading = (ask || !(kiss.known || fresh)) && !night && name ? `${one.name} & ${name}` : none ? T.title : title;
  const link2 = 'min-h-[2.75rem] py-1.5 inline-flex items-center gap-2.5 text-left text-[16px] font-semibold leading-snug text-slate-900 hover:opacity-70';
  return (
    <main className="min-h-[100dvh] transition-[background-color] duration-500" style={{ background: ground(night ? 'sky' : 'rose') }} data-testid="invite-first">
      <div className="max-w-[33rem] mx-auto px-6 pt-[max(1.35rem,env(safe-area-inset-top))] pb-14 lg:max-w-[72rem] lg:px-16 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,29rem)] lg:gap-20 lg:items-center lg:min-h-[100dvh]">
        <div>
          <div className="flex items-center h-[46px] lg:h-14">
            <img src={me.avatar} alt="" className="w-[42px] h-[42px] lg:w-14 lg:h-14 rounded-full object-cover bg-white ring-[3px] ring-white z-10" />
            <span aria-hidden="true" className="w-[42px] h-[42px] lg:w-14 lg:h-14 -ml-2 rounded-full border-[2.5px] border-dashed border-slate-900/35 flex items-center justify-center font-display text-[20px] lg:text-[26px] text-slate-900/60">{name ? name.charAt(0).toUpperCase() : '?'}</span>
            {day && <span className="ml-3.5 text-[16px] lg:text-[18px] font-semibold text-slate-900">{f(K.day, { n: num(day) })}</span>}
          </div>
          {pendingInvites.map(inv => (
            <div key={inv.id} className="mt-5 rounded-[1.6rem] bg-white p-4">
              <div className="flex items-center gap-3"><img src={inv.inviter.avatar} alt="" className="w-11 h-11 rounded-full object-cover bg-slate-100 shrink-0" /><p className="flex-1 text-[16px] font-semibold text-slate-900">{f(T.invitedYou, { name: inv.inviter.name })}</p></div>
              <div className="mt-3.5 grid grid-cols-2 gap-2"><button onClick={() => onDeclineInvite?.(inv.id)} className="h-12 rounded-full bg-slate-100 text-[15px] font-semibold text-slate-800 hover:bg-slate-200">{T.decline}</button><button onClick={() => onAcceptInvite?.(inv.id)} className="h-12 rounded-full bg-slate-900 text-white text-[15px] font-semibold hover:bg-black">{T.accept}</button></div>
            </div>
          ))}
          <div className="mt-3 lg:mt-7 [container-type:inline-size]"><h1 className="font-display text-slate-900 text-[length:min(clamp(2.5rem,13vw,3.3rem),calc(100cqw/var(--word,6)))] lg:text-[length:min(clamp(4rem,7vw,6.4rem),calc(100cqw/var(--word,6)))] leading-[1] lg:leading-[.96] !tracking-[-0.03em] [text-wrap:balance]" style={{ ['--word' as any]: widest(phrases(heading)) }}><Phrased text={heading} whole={[one.name, name]} /></h1></div>
          {none && <p className="mt-5 text-[18px] leading-relaxed text-slate-700 [text-wrap:pretty]">{name ? f(T.sub, { name }) : T.subNoName}</p>}
          <div className="hidden lg:block mt-9">{links()}</div>
        </div>

        {!none && (
          <div className="mt-5 lg:mt-0 lg:py-12">
            <div className="relative h-[clamp(21rem,56dvh,31rem)] lg:h-[min(33rem,66dvh)]">
              {item ? <Deck ref={deck} items={[item]} hint={!asked && !!night && !rather} className="absolute inset-0" /> : <div className="absolute inset-0 rounded-[2.4rem] bg-white/80 animate-pulse" aria-hidden="true" />}
            </div>
            <div className="pt-6">
              {item && !item.bare ? <DeckButtons item={item} go={w => deck.current?.go(w)} busy={d.busy || d.asked === 'making'} /> : <div className="h-[3.625rem] flex items-center justify-center">{item?.third && <button type="button" onClick={item.third.run} className="h-11 px-5 text-[15px] font-semibold text-slate-700">{item.third.label}</button>}</div>}
              {night && (asked || d.asked === 'failed' || d.note) && <p role="status" className="mt-4 text-center text-[15px] leading-snug text-slate-700 [text-wrap:balance]">{d.asked === 'copied' ? D.copied : d.asked === 'failed' ? D.sendFailed : d.note ?? D.shared}</p>}
            </div>
            {asked && night && <div className="mt-6"><Ticket when={whenText(night.starts_at, night.tz, tag)} title={night.title} stub={<span className="text-[13px] font-semibold leading-snug text-slate-500 [text-wrap:balance]">{f(C.waiting, { name: name || '…' })}</span>} /></div>}
          </div>
        )}
        <div className={none ? 'mt-8 lg:mt-0' : 'lg:hidden mt-7'}>{links()}</div>
      </div>

      {/* What came through a link hangs here already, before there are two of them to look at it */}
      {onDraw && <React.Suspense fallback={null}><Museum me={{ id: me.id, name: me.name.split(' ')[0], color }} them={null} theirName={name} entries={onWall} day={dateKey(new Date())} now={null} tick={tick} onDraw={onDraw} quiet /></React.Suspense>}
      <section className={`bg-white rounded-t-[2.6rem] lg:rounded-none ${onDraw ? 'relative' : ''}`}>
        <div className="max-w-[33rem] mx-auto px-6 pt-12 pb-16 lg:max-w-[72rem] lg:px-16 lg:py-24">
          <h2 className="font-display text-[2.1rem] lg:text-[3.2rem] leading-[1.04] text-slate-900 [text-wrap:balance]">{T.unlock}</h2>
          <ul className="mt-9 lg:mt-14 grid gap-9 lg:grid-cols-3 lg:gap-12">
            {T.cards.map((c, i) => <li key={i}><Emoji e={CARD_EMOJI[i]} size={54} /><p className="mt-4 font-display text-[1.6rem] leading-[1.1] text-slate-900">{c.t}</p><p className="mt-2 text-[16px] leading-relaxed text-slate-600">{c.b}</p></li>)}
          </ul>
          <div className="mt-12 lg:mt-16 grid gap-1 justify-items-start">
            {onHowWeMet && <button onClick={onHowWeMet} className={link2} data-testid="invite-met"><Emoji e="💞" size={24} />{H.open}</button>}
            {onPhotos && <button onClick={onPhotos} className={link2} data-testid="invite-photos"><Emoji e="📸" size={24} />{P.open}</button>}
          </div>
        </div>
      </section>

      {kiss.open && <React.Suspense fallback={null}><KissDay me={one} them={null} theirName={name} kiss={kiss} onClose={() => kiss.setOpen(false)} invite={() => makeInviteLink(lang, country)} /></React.Suspense>}
      {sheet === 'setup' && view && <DateSetup me={me.id} view={view} name={name || '…'} onClose={() => setSheet(null)} onDone={v => { setSheet(null); d.put(v); }} />}
      {sheet === 'evening' && <Sheet title={D.yours} heading={false} flush bg="#fdeaf5" onClose={() => setSheet(null)} testid="evening"><DateNight me={me} them={null} theirName={name || null} onWrite={p => { setSheet(null); onWrite(p); }} d={d} tight /></Sheet>}
    </main>
  );

  /** The other ways in and on */
  function links() {
    return (
      <div className="flex flex-col items-start gap-1">
        <button onClick={() => kiss.setOpen(true)} className={`${link2} !items-start`} data-testid="invite-kiss"><Emoji e="💋" size={24} className="mt-0.5" /><span>{name ? f(KI.cta[i], { name }) : KI.ctaOne[i]}<span className="block mt-0.5 text-[15px] font-medium text-slate-700 [text-wrap:balance]">{hung ? S.secs(hung.kiss.ms) : KI.todayB}</span></span></button>
        {onWord && <button onClick={onWord} className={`${link2} !items-start`} data-testid="invite-word"><Emoji e="🤐" size={24} className="mt-0.5" /><span>{name ? f(Y.dare, { name }) : Y.play}<span className="block mt-0.5 text-[15px] font-medium text-slate-700 [text-wrap:balance]">{Y.cover}</span></span></button>}
        {onDraw && <button onClick={onDraw} className={`${link2} !items-start`} data-testid="invite-draw"><Emoji e="✏️" size={24} className="mt-0.5" /><span>{name ? f(X.solo, { name }) : X.drawOne}<span className="block mt-0.5 text-[15px] font-medium text-slate-700 [text-wrap:balance]">{X.soloB}</span></span></button>}
        <button onClick={send} disabled={state === 'making'} className={`${link2} disabled:opacity-60`}><Emoji e="💌" size={24} />{name ? f(T.send, { name }) : T.sendNoName}</button>
        {status && <p aria-live="polite" className="pb-2 text-[14.5px] leading-snug text-slate-700">{status}</p>}
        {link && state === 'copied' && <p className="pb-2 text-[13px] text-slate-600 break-all select-all">{link}</p>}
        {onHalf && <button onClick={onHalf} className={link2} data-testid="invite-half"><Emoji e="📸" size={24} />{K.halfTitle.join(' ')}</button>}
        {/* No name yet may mean there's nobody yet, only somebody they think about */}
        {!name && <button onClick={() => window.dispatchEvent(new Event('belluh:ask'))} className={link2} data-testid="invite-ask"><Emoji e="😳" size={24} />{W.title}</button>}
        {guest && <button onClick={() => window.dispatchEvent(new Event('belluh:keep'))} className={link2} data-testid="invite-keep"><Emoji e="🗝️" size={24} />{G.title}</button>}
        <button onClick={onAskBella} className={link2}><Emoji e="🎁" size={24} />{T.surprise}</button>
        <button onClick={onLookAround} className={link2}><Emoji e="👋" size={24} />{T.lookAround}</button>
      </div>
    );
  }
};

export default InviteFirst;
