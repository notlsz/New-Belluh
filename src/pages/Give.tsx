// belluh.com/give: the gift from the front page, at an address of its own. It's where a couple already on Belluh gives one
// (their front page is the app), where someone who stopped short of paying comes back to, and what to share before a holiday.
import React from 'react';
import GiftSection from '../components/GiftSection';
import SiteFooter from '../components/SiteFooter';
import SiteNav from '../components/SiteNav';
import { rememberCta } from '../services/analytics';
import { go } from '../lib/go';

const Give: React.FC<{ onGetStarted: () => void; onLogin: () => void }> = ({ onGetStarted, onLogin }) => {
  const start = (where: string) => () => { rememberCta(where); onGetStarted(); };
  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-[#f7a8d3] selection:text-slate-900 overflow-x-hidden relative">
      <SiteNav clear onHome={() => go('/')} onLogin={onLogin} onGetStarted={start('nav')} />
      <main><GiftSection page /></main>
      <div className="far"><SiteFooter onTop={() => go('/')} onSection={id => go(['pricing', 'faq'].includes(id) ? `/#${id}` : `/inside#${id}`)} onGetStarted={start('footer')} onLogin={onLogin} /></div>
    </div>
  );
};

export default Give;
