// belluh.com/invite: what someone sees when their partner sends them the link. The marketing page used to greet them,
// with no word of who sent it. Now it says who, what the two of them get, and has one button. The photo and the type
// are the home page's, so it reads as the same place.
import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useI18n, useUi } from '../i18n';
import invitePage from '../i18n/ui/invitePage';
import DragonflyMark from '../components/DragonflyMark';
import FirstPhoto from '../components/FirstPhoto';
import { Emoji } from '../lib/emoji3d';
import { holdInvite, inviteIn, sayYes } from '../lib/invite';
import { eveningOf, type Evening } from '../lib/evening';

const Invite: React.FC<{ onGetStarted: () => void; onLogin: () => void }> = ({ onGetStarted, onLogin }) => {
  const T = useUi(invitePage);
  const { f, tag } = useI18n();
  const [name, setName] = useState('');
  const [evening, setEvening] = useState<Evening | null>(null);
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
  return (
    <main className="relative min-h-[100svh] flex flex-col overflow-hidden bg-[#0b0b0c] text-white">
      {/* The two of them get their own space: above the words on a phone, beside them on a laptop. Never under them. */}
      <div className="absolute inset-x-0 top-0 h-[56svh] min-h-[380px] lg:left-[45%] lg:h-full overflow-hidden">
        <FirstPhoto className="object-[center_24%] bg-[position:center_24%] md:object-[center_44%] md:bg-[position:center_44%] lg:object-[center_36%] lg:bg-[position:center_36%]" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#0b0b0c]/70 to-transparent lg:hidden" />
        <div className="absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-[#0b0b0c] via-[#0b0b0c]/75 to-transparent lg:hidden" />
        <div className="absolute inset-y-0 left-0 w-[38%] bg-gradient-to-r from-[#0b0b0c] to-transparent hidden lg:block" />
      </div>
      <div className="relative flex-1 flex flex-col w-full max-w-[600px] mx-auto px-6 lg:mx-0 lg:max-w-none lg:w-[45%] lg:pl-[max(4rem,calc(50vw-600px))] lg:pr-6">
        <p className="pt-6 lg:pt-10 flex items-center justify-center lg:justify-start gap-1.5">
          <DragonflyMark size={24} rippleOnMount={false} /><span className="font-serif text-[22px] lg:text-[24px] font-bold tracking-tight">Belluh</span>
        </p>
        <div className="mt-auto lg:my-auto pt-[max(33svh,236px)] [@media(max-height:780px)]:pt-[190px] lg:!pt-10 pb-[max(1.75rem,env(safe-area-inset-bottom))] md:pb-14 lg:pb-16 [word-break:auto-phrase]">
          <h1 className="invite-hello font-serif font-bold tracking-[-0.02em] leading-[1.04] text-[2.9rem] [@media(max-height:780px)]:text-[2.5rem] md:text-[4rem] lg:!text-[clamp(3.25rem,5.2vw,4.75rem)] break-words [text-wrap:balance]">{evening ? (name ? f(T.asksOut, { name }) : T.asksOutNoName) : name ? f(T.hello, { name }) : T.helloNoName}</h1>
          {evening && (
            <div className="invite-hello mt-6 rounded-[1.75rem] bg-[#fdeaf5] px-6 py-5 text-slate-900">
              <p className="text-[15px] font-semibold leading-snug text-[#9a3f7a]">{evening.when}</p>
              {evening.title && <p className="mt-1.5 font-serif text-[1.5rem] leading-[1.2] tracking-tight [text-wrap:balance]">{evening.title}</p>}
            </div>
          )}
          {!evening && <><p className="mt-4 text-[17px] [@media(max-height:780px)]:text-[16px] [@media(max-height:780px)]:leading-normal md:text-[1.2rem] leading-relaxed text-white/85 [text-wrap:balance]">{T.sub}</p>
          <ul className="mt-6 space-y-3 [@media(max-height:780px)]:mt-5 [@media(max-height:780px)]:space-y-2">
            {facts.map(([e, line]) => (
              <li key={e} className="flex items-center gap-3 text-[15px] md:text-base leading-snug text-white/90"><Emoji e={e} size={22} className="shrink-0" /><span>{line}</span></li>
            ))}
          </ul></>}
          <button type="button" onClick={() => { if (evening) sayYes(); onGetStarted(); }} className="invite-hello group mt-8 [@media(max-height:780px)]:mt-6 w-full h-14 px-8 rounded-full bg-white text-[#1a1a1a] text-[16px] font-bold inline-flex items-center justify-center gap-2 hover:bg-white/90 transition-colors">
            <span className="truncate">{evening ? T.imIn : name ? f(T.join, { name }) : T.joinNoName}</span><ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
          </button>
          <button type="button" onClick={onLogin} className="mt-2 w-full h-12 rounded-full text-[15px] font-semibold text-white/90 hover:text-white underline-offset-4 hover:underline">{T.have}</button>
          <p className="mt-1 text-center text-[13px] leading-snug text-white/65 [text-wrap:balance]">{evening ? T.inside : T.note}</p>
        </div>
      </div>
    </main>
  );
};

export default Invite;
