// belluh.com/invite: what someone sees when their partner sends them the link. It says who, shows the evening they're being
// asked to (or what the two of them get), and takes a yes the way they're used to giving one: to the right.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import invitePage from '../i18n/ui/invitePage';
import hero from '../i18n/ui/hero';
import DragonflyMark from '../components/DragonflyMark';
import FirstPhoto from '../components/FirstPhoto';
import Deck, { type DeckHandle, type DeckItem } from '../components/deck/Deck';
import { Art } from '../components/deck/faces';
import { Emoji } from '../lib/emoji3d';
import { holdInvite, inviteIn, sayYes, sayYesTo } from '../lib/invite';
import { eveningOf, type Evening } from '../lib/evening';
import { stickerFor } from '../lib/sticker';
import { TONES } from '../lib/deck';
import { widest } from '../lib/ems';
import { withSlots } from '../lib/withSlots';

const Invite: React.FC<{ onGetStarted: () => void; onLogin: () => void }> = ({ onGetStarted, onLogin }) => {
  const T = useUi(invitePage), H = useUi(hero);
  const { f, tag, d, at } = useI18n();
  const [name, setName] = useState('');
  const [evening, setEvening] = useState<Evening | null>(null);
  const deck = useRef<DeckHandle>(null);
  useEffect(() => {
    const invite = inviteIn(window.location.search);
    if (invite) { holdInvite(invite.token); setName(invite.from); }
    // The heading waits for the name when the link carries one (src/boot/head.ts, src/styles.css)
    const show = () => { delete document.documentElement.dataset.named; };
    if (!invite?.evening) { show(); return; }
    // It asks them out, so it waits for the day too: a second and a half at most, and then it stays an invitation
    let over = false;
    const late = setTimeout(() => { over = true; show(); }, 1500);
    eveningOf(invite.token, tag).then(e => { if (over) return; over = true; clearTimeout(late); if (e) setEvening(e); show(); });
    return () => { over = true; clearTimeout(late); show(); };
  }, []);
  const facts: [string, string][] = [['✍️', T.write], ['🔒', name ? f(T.sees, { name }) : T.seesNoName], ['🗓️', T.bella]];
  const title = evening ? (name ? f(T.asksOut, { name }) : T.asksOutNoName) : name ? f(T.hello, { name }) : T.helloNoName;
  const yes = { label: evening ? T.imIn : name ? f(T.join, { name }) : T.joinNoName, run: () => { const i = inviteIn(window.location.search); if (i) sayYesTo(i.token); if (evening) sayYes(); onGetStarted(); } };
  const wide = +widest([title]);
  const item: DeckItem = evening ? {
    id: 'evening', label: evening.title ?? evening.when, right: yes,
    face: (
      <div className="deck-face">
        <Art list={[evening.title ? stickerFor(evening.title) : '💌']} />
        <p className="text-[16px] font-semibold leading-snug" style={{ color: TONES.sky.ink }}>{evening.when}</p>
        {evening.title && <h2 className="mt-1.5 font-display deck-title text-slate-900">{evening.title}</h2>}
        <p className="deck-more mt-3">{T.inside}</p>
      </div>
    ),
  } : {
    id: 'us', label: T.sub, right: yes,
    face: (
      <div className="absolute inset-0 flex flex-col">
        <div className="relative flex-1 min-h-0 overflow-hidden bg-[#1a1210]"><FirstPhoto className="object-[center_36%] bg-[position:center_36%]" /></div>
        <ul className="shrink-0 px-6 py-5 lg:px-7 lg:py-6 space-y-3">{facts.map(([e, line]) => <li key={e} className="flex items-center gap-3 text-[15.5px] lg:text-[16.5px] font-medium leading-snug text-slate-900"><Emoji e={e} size={24} className="shrink-0" /><span className="[text-wrap:pretty]">{line}</span></li>)}</ul>
      </div>
    ),
  };
  const go = <button type="button" onClick={() => deck.current?.go('right')} className="deck-btn w-full bg-slate-900 text-white hover:bg-black lg:w-auto lg:min-w-[15rem] lg:px-10"><span className="truncate">{yes.label}</span></button>;
  // A yes makes an account (docs/one-tap.md), so what that means is said beside it; it opens on its own, and the invitation stays
  const legal = (page: string, text: string) => <a href={at(page)} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-slate-900">{text}</a>;
  const small = <>{T.note} <span className="font-normal">{withSlots(T.agree, { terms: legal('/terms', d.footer.terms), privacy: legal('/privacy', d.footer.privacyPolicy) })}</span></>;
  const have = <button type="button" onClick={onLogin} className="h-12 text-[16px] font-semibold text-slate-900 hover:opacity-65">{T.have}</button>;

  return (
    <main className="relative min-h-[max(36rem,100svh)] flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,27.5rem)] lg:gap-14 xl:gap-20 lg:items-center px-5 lg:px-14 xl:px-[max(5rem,calc(50%-38.5rem))] pt-[4.7rem] lg:pt-[5rem] pb-4 lg:pb-12 overflow-hidden text-slate-900 transition-[background-color] duration-700" style={{ background: evening ? TONES.sky.bg : TONES.rose.bg }}>
      <p className="absolute inset-x-0 top-0 h-[4.6rem] flex items-center justify-center gap-1.5"><DragonflyMark size={24} rippleOnMount={false} /><span className="font-display text-[24px] sm:text-[29px] leading-none">Belluh</span></p>
      <div className="w-full max-w-[33rem] mx-auto lg:max-w-none [word-break:auto-phrase]">
        <h1 className="invite-hello hero-title font-display break-words [text-wrap:balance]" style={{ ['--ems' as any]: (wide > 9 ? wide * 0.6 : wide).toFixed(2) }}>{title}</h1>
        <p className={`${evening ? 'invite-hello hidden lg:block' : ''} mt-3 lg:mt-7 text-[16.5px] lg:text-[1.3rem] leading-[1.45] text-slate-800 max-w-[33rem] [text-wrap:pretty] [@media(max-width:1023px)_and_(max-height:759px)]:hidden`}>{T.sub}</p>
        <div className="invite-hello hidden lg:flex items-center gap-7 mt-10">{go}{have}</div>
        <p className="hidden lg:block mt-5 max-w-[33rem] text-[15px] font-semibold leading-snug text-slate-700">{small}</p>
      </div>
      <div className="flex-1 lg:flex-none flex flex-col w-full max-w-[33rem] mx-auto lg:max-w-none">
        <div className="invite-hello relative flex-1 lg:flex-none mt-5 lg:mt-0 mx-1 lg:mx-0 min-h-[19rem] [@media(max-height:700px)]:min-h-[16.5rem] max-h-[37rem] lg:h-[min(38.5rem,calc(100svh-10rem))]">
          <Deck ref={deck} items={[item]} loose hint className="absolute inset-0" />
        </div>
        <div className="invite-hello lg:hidden pt-6 flex flex-col">{go}{have}</div>
        <p className="lg:hidden text-center text-[13px] leading-snug text-slate-700 [text-wrap:balance]">{small}</p>
        <p className="hidden lg:block mt-8 text-center text-[16px] font-semibold text-slate-800">{H.hint}</p>
      </div>
    </main>
  );
};

export default Invite;
