import { useI18n, useUi } from '../i18n';
import shell from '../i18n/ui/shell';
import map from '../i18n/ui/map';
import passport from '../i18n/ui/passport';
import deck from '../i18n/ui/deck';
import DragonflyMark from './DragonflyMark';
import { Emoji } from '../lib/emoji3d';
import React from 'react';

interface TabBarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  onCompose: () => void;
  badges?: Record<string, boolean>;
  /** With a partner connected, the Belluh tab is "Us": the two of you and Belluh. */
  usTab?: boolean;
  /** Laptops: the side panel folded down to its icons. */
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

// A floating pill on phones, a quiet sidebar on laptops. 3D emoji tabs: grey until chosen, then in color with a bounce.
// The map and Afterglow are part of Our story: on a phone they open from there, on a laptop there's room to list them.
const TabBar: React.FC<TabBarProps> = ({ currentTab, onTabChange, onCompose, badges = {}, usTab = false, collapsed = false, onToggleCollapse }) => {
  const tb = useI18n().d.app.tabs;
  const T = useUi(shell).tabs;
  const M = useUi(map);
  const P = useUi(passport);
  const D = useUi(deck);
  const tabs = [
    { id: 'today', emoji: '💞', label: D.today },
    { id: 'timeline', emoji: '📖', label: tb.story },
    { id: 'map', emoji: '🗺️', label: M.tab, wide: true },
    { id: 'afterglow', emoji: '🌅', label: P.tab, wide: true },
    { id: 'compose', emoji: '', label: tb.capture },
    { id: 'ai-coach', emoji: usTab ? '💬' : '✨', label: usTab ? tb.us : tb.bella },
    { id: 'profile', emoji: '🙂', label: tb.me },
  ];
  // On a phone, the map and Afterglow are inside Our story
  const at = (id: string) => currentTab === id;
  const within = at('map') || at('afterglow');

  return (
    <div className="fixed bottom-5 left-0 right-0 px-5 z-50 flex justify-center pointer-events-none lg:top-0 lg:bottom-0 lg:right-auto lg:w-[var(--sidebar-w,16rem)] lg:transition-[width] lg:duration-300 lg:px-0 lg:justify-start">
      <nav className={`pointer-events-auto rounded-[2.5rem] flex items-center justify-between px-2.5 py-2.5 max-w-[380px] w-full bg-white shadow-[0_24px_50px_-24px_rgba(15,23,42,0.35)] lg:max-w-none lg:h-full lg:flex-col lg:items-stretch lg:justify-start lg:gap-1 lg:rounded-none lg:shadow-none lg:bg-white ${collapsed ? 'lg:px-3' : 'lg:px-4'} lg:pt-7 lg:pb-6`}>
        <div className={`hidden lg:flex items-center gap-2 mb-7 order-first ${collapsed ? 'justify-center px-0' : 'px-3'}`}>
          <DragonflyMark size={28} />
          {!collapsed && <span className="font-display text-[27px] leading-none text-slate-900" aria-hidden="true">Belluh</span>}
        </div>
        {tabs.map((tab) => {
          if (tab.id === 'compose') {
            return (
              <button key={tab.id} aria-label={tab.label} onClick={onCompose}
                className={`mx-1 bg-slate-900 hover:bg-black text-white w-[3.25rem] h-[3.25rem] rounded-full flex items-center justify-center gap-2 group lg:order-1 lg:mx-0 lg:mb-5 lg:w-full lg:h-11 lg:rounded-xl lg:shadow-none`}>
                <span aria-hidden className="text-[30px] lg:text-[22px] font-bold leading-none -mt-0.5 group-hover:rotate-90 transition-transform duration-500">+&#xFE0E;</span>
                {!collapsed && <span className="hidden lg:inline text-sm font-bold">{tb.write}</span>}
              </button>
            );
          }
          const isActive = at(tab.id), lit = isActive || (tab.id === 'timeline' && within);
          return (
            <button key={tab.id} aria-label={tab.label} aria-current={isActive ? 'page' : undefined} title={tab.label} onClick={() => onTabChange(tab.id)}
              className={`relative ${tab.wide ? 'hidden lg:flex' : 'flex'} flex-col items-center justify-center w-[3.75rem] h-14 rounded-full lg:order-2 lg:w-full lg:h-11 lg:flex-row lg:rounded-xl ${collapsed ? 'lg:justify-center lg:px-0' : 'lg:justify-start lg:gap-3 lg:px-3'} ${isActive ? 'lg:bg-slate-100' : 'lg:hover:bg-slate-50'}`}>
              <span key={lit ? 'on' : 'off'} aria-hidden className={`leading-none transition-[filter,opacity] duration-300 ${lit ? `belluh-bounce-in ${isActive ? '' : 'lg:grayscale lg:opacity-50'}` : 'grayscale opacity-50 hover:opacity-80'}`}>
                <Emoji e={tab.emoji} size={27} className="lg:!w-[22px] lg:!h-[22px]" />
              </span>
              <span className={`mt-1 text-[10.5px] font-bold leading-none lg:mt-0 lg:text-[15px] lg:font-medium ${collapsed ? 'lg:hidden' : ''} ${isActive ? 'text-slate-900' : lit ? 'text-slate-900 lg:text-slate-600' : 'text-slate-500 lg:text-slate-600'}`}>{tab.label}</span>
              {badges[tab.id] && !isActive && (
                <span aria-label={T.newNote} className="absolute top-1.5 right-2.5 w-2.5 h-2.5 bg-[#f0addd] rounded-full ring-2 ring-white lg:static lg:ml-auto lg:ring-0" />
              )}
            </button>
          );
        })}
        {onToggleCollapse && (
          <button onClick={onToggleCollapse} aria-label={collapsed ? T.expandPanel : T.collapsePanel} title={collapsed ? T.expand : T.collapse}
            className={`hidden lg:flex order-3 mt-auto h-10 items-center gap-3 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-50 transition-colors ${collapsed ? 'justify-center' : 'px-3'}`}>
            <span aria-hidden className="text-lg font-bold leading-none">{collapsed ? '›' : '‹'}</span>
            {!collapsed && <span className="text-sm font-medium">{tb.collapse}</span>}
          </button>
        )}
      </nav>
    </div>
  );
};

export default TabBar;
