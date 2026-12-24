// belluh.com/invite: what someone sees when their partner sends them the link. The marketing page used to greet them,
// with no word of who sent it. Now it says who, what the two of them get, and has one button. The photo and the type
// are the home page's, so it reads as the same place.
import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useI18n, useUi } from '../i18n';
import invitePage from '../i18n/ui/invitePage';
import DragonflyMark from '../components/DragonflyMark';
import { Emoji } from '../lib/emoji3d';
import { holdInvite, inviteIn } from '../lib/invite';

const Invite: React.FC<{ onGetStarted: () => void; onLogin: () => void }> = ({ onGetStarted, onLogin }) => {
  const T = useUi(invitePage);
  const { f } = useI18n();
  const [name, setName] = useState('');
  useEffect(() => {
    const invite = inviteIn(window.location.search);
    if (invite) { holdInvite(invite.token); setName(invite.from); }
    // The heading waits for the name when the link carries one (src/boot/head.ts, src/styles.css)
    delete document.documentElement.dataset.named;
  }, []);
  const facts: [string, string][] = [['✍️', T.write], ['🔒', name ? f(T.sees, { name }) : T.seesNoName], ['🗓️', T.bella]];
  return (
    <main className="relative min-h-[100svh] flex flex-col overflow-hidden bg-[#0f172a] text-white">
      <picture>
        <source type="image/avif" srcSet="/milestones/first-date.avif" />
        <img src="/milestones/first-date.webp" alt="" {...{ fetchpriority: 'high' }} className="absolute inset-0 w-full h-full object-cover object-[60%_center] md:object-[center_30%]" />
      </picture>
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/45 to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-[85%] bg-gradient-to-t from-black/85 via-black/45 to-transparent pointer-events-none" />
      <p className="relative pt-6 md:pt-8 flex items-center justify-center gap-1.5">
        <DragonflyMark size={24} rippleOnMount={false} /><span className="font-serif text-[22px] md:text-[24px] font-bold tracking-tight">Belluh</span>
      </p>
      <div className="relative mt-auto w-full max-w-[600px] mx-auto px-6 pt-40 pb-[max(2rem,env(safe-area-inset-bottom))] md:pb-16 md:text-center">
        <h1 className="invite-hello font-serif font-bold tracking-[-0.02em] leading-[1.04] text-[2.9rem] md:text-[4.25rem] break-words [text-wrap:balance] [word-break:auto-phrase]">{name ? f(T.hello, { name }) : T.helloNoName}</h1>
        <p className="mt-4 text-[17px] md:text-[1.2rem] leading-relaxed text-white/85 [text-wrap:pretty]">{T.sub}</p>
        <ul className="mt-6 space-y-3 md:inline-block md:text-left">
          {facts.map(([e, line]) => (
            <li key={e} className="flex items-center gap-3 text-[15px] md:text-base leading-snug text-white/90"><Emoji e={e} size={22} className="shrink-0" /><span>{line}</span></li>
          ))}
        </ul>
        <button type="button" onClick={onGetStarted} className="invite-hello group mt-8 w-full h-14 px-8 rounded-full bg-white text-[#1a1a1a] text-[16px] font-bold inline-flex items-center justify-center gap-2 hover:bg-white/90 transition-colors">
          <span className="truncate">{name ? f(T.join, { name }) : T.joinNoName}</span><ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
        </button>
        <button type="button" onClick={onLogin} className="mt-2 w-full h-12 rounded-full text-[15px] font-semibold text-white/90 hover:text-white underline-offset-4 hover:underline">{T.have}</button>
        <p className="mt-2 text-center text-[13px] text-white/65">{T.note}</p>
      </div>
    </main>
  );
};

export default Invite;
