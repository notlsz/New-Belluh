import { chosenFace, facedIn, faceOf } from './lib/avatar';
import { colorOf, isColorKey, keepColor, keptColor, keptTheirs } from './lib/colors';
import { splash, wear, type At } from './lib/wear';
import { isPlace } from './lib/open';
import { turnTo } from './lib/useTurn';
import React, { useState, useMemo, useEffect, useRef } from 'react';
import BelluhOrb from './components/BelluhOrb';
import DragonflyMark from './components/DragonflyMark';
/** A screen fetched when it's opened, not before anyone has seen their journal. A plain background (or nothing, for what
 *  lies over the page) stands in for the moment it takes. */
function later<P>(load: () => Promise<{ default: React.ComponentType<P> }>, whole = false): React.FC<P> {
  const Screen = React.lazy(load) as unknown as React.ComponentType<P>;
  return (p: P) => <React.Suspense fallback={whole ? <div className="min-h-screen bg-[#fcfcfc]" /> : null}><Screen {...(p as P & React.JSX.IntrinsicAttributes)} /></React.Suspense>;
}
const LoveMap = React.lazy(() => import('./pages/LoveMap'));
const Settle = React.lazy(() => import('./components/works/Settle'));
// Skip the blank page: photos read on this device become places, trips and firsts (with its EXIF reader, only when opened)
const PhotoStory = React.lazy(() => import('./components/PhotoStory'));
// Bring your story from the app you met on: a dating app's data download or screenshots, read on this device
const HowWeMet = React.lazy(() => import('./components/HowWeMet'));
// Other Half: the two of you as one face (docs/other-half.md)
const HalfMaker = React.lazy(() => import('./components/half/HalfMaker'));
const AskMaker = React.lazy(() => import('./components/ask/Maker'));
const DrawMaker = React.lazy(() => import('./components/draw/Make'));
const WordAlone = React.lazy(() => import('./components/word/Solo'));
const StoryApprovals = React.lazy(() => import('./components/StoryApprovals'));
const PassportPage = React.lazy(() => import('./pages/Passport'));
const GuidePage = React.lazy(() => import('./pages/GuidePage'));
const MissionPage = React.lazy(() => import('./pages/company/Mission'));
const ImpactPage = React.lazy(() => import('./pages/company/Impact'));
const ResearchPage = React.lazy(() => import('./pages/company/Research'));
const InsidePage = React.lazy(() => import('./pages/Inside'));
import { canStore } from './lib/consent';
import { identify } from './lib/trackers';
import { go } from './lib/go';
import { guardPhotos } from './lib/guardPhotos';
import { hasSession, isPublic, knownPath, legalAt, resourceAt, type LegalDoc } from './site/routes';
import { isNative } from './lib/native/platform';
import { splitPath, localeFor, pathIn } from './i18n/locale';
import { inviteIn, holdInvite, heldInvite, dropInvite, isYesTo } from './lib/invite';
import { comeIn, isGuest, justMade, keptIn } from './lib/oneTap';
import { FIRST_LINE, dropBegun, heldBegun, holdBegun, type Begun } from './lib/begun';
import { keepDayOne } from './lib/dayOne';
import { day } from './lib/day/api';
import { keptTwo, setTwo, twoFrom } from './lib/two';
import { dropGift, giftIn, giftToOpen, heldGift, holdGift } from './lib/gift';
const ResourcePage = React.lazy(() => import('./pages/company/Resources'));
const HelpCenter = React.lazy(() => import('./pages/company/HelpCenter'));
const PressPage = React.lazy(() => import('./pages/company/Press'));
const LegalPage = React.lazy(() => import('./pages/company/LegalPage'));
const NotFoundPage = React.lazy(() => import('./pages/NotFound'));
// The invite this visit came with, read once, before anything tidies the address
const openedInvite = inviteIn(window.location.search);
if (openedInvite) holdInvite(openedInvite.token);
// Coming back from Google without signing in
const signInRefused = /[?&#]error=/.test(window.location.search + window.location.hash);
// Coming back from Google or an email that was to keep what a guest has
const openedKept = keptIn(window.location.search, window.location.hash);
const guideSlug = window.location.pathname.match(/^\/g\/([a-z0-9]{6,32})\/?$/i)?.[1] ?? null;
import TabBar from './components/TabBar';
import Timeline from './pages/Timeline';
import Today from './pages/Today';
import Onboarding, { type Began } from './pages/Onboarding';
import KeepIt from './components/KeepIt';
import ColorSheet from './components/ColorSheet';
import { dateKey, ground, localDate, withDayOne, withDinner } from './lib/deck';
const screens = {
  journal: () => import('./pages/Journal'), coach: () => import('./pages/AICoach'), profile: () => import('./pages/Profile'),
};
const Journal = later(screens.journal);
const AICoach = later(screens.coach, true);
const Profile = later(screens.profile, true);
const Auth = later(() => import('./pages/Auth'), true);
const LandingPage = later(() => import('./pages/LandingPage'), true);
const About = later(() => import('./pages/About'), true);
const Careers = later(() => import('./pages/Careers'), true);
const AdminMetrics = later(() => import('./pages/AdminMetrics'), true);
const LegalModal = later(() => import('./components/LegalModal'));
const ArtifactModal = later(() => import('./components/ArtifactModal'));
import { CURRENT_USER, MOCK_INSIGHTS, DAILY_PROMPTS } from './constants';
import { JournalEntry, EntryType, Mood, User, CircleType, CircleStatus, ColorTheme } from './types';
import { Sparkles, X, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { supabase, readAs, signedIn } from './lib/supabaseClient';
import { useAdminAccess } from './hooks/useAdminAccess';
import { trackEvent, flushCta } from './services/analytics';
import { belluhAgent } from './services/belluhAgent';
import { belluh } from './lib/belluhPresence';
import { resolveMedia, repairLegacyUrl } from './services/media';
import { heldPage } from './lib/half/keep';
import { heldPair } from './lib/draw/keep';
import { makeInviteLink } from './services/invites';
import { hangHeld } from './lib/draw/museum';
import { held as heldWords } from './lib/word/keep';
import { bringHeld } from './lib/word/ours';
import type { One } from './lib/draw/who';
import { startKeepAdding } from './lib/memory';
import { streakFor, hideLockedAnswer, questionForDay } from './lib/daily';
import InviteFirst from './components/InviteFirst';

const Acquisition = later(() => import('./pages/Acquisition'), true);
const Report = later(() => import('./pages/Report'), true);
import { InOwn, useI18n, useUi } from './i18n';
import shell from './i18n/ui/shell';
import oneTapUi from './i18n/ui/oneTap';
import Saudade from './components/Saudade';
import datesUi from './i18n/ui/dates';
import { dates, duo } from './services/dates';

// Toast Component
const Toast = ({ message, type, onClose }: { message: string, type: 'success' | 'error' | 'info', onClose: () => void }) => {
  useEffect(() => {
    // Long enough to read it
    const timer = setTimeout(onClose, 4000 + Math.max(0, message.length - 40) * 55);
    return () => clearTimeout(timer);
  }, [message]);

  const bgColors = {
    success: 'bg-slate-900 text-white',
    error: 'bg-rose-500 text-white',
    info: 'bg-belluh-300 text-slate-900',
  };

  const Icons = {
    success: CheckCircle2,
    error: AlertCircle,
    info: Info,
  };

  const Icon = Icons[type];

  return (
    <div className="fixed top-[max(1.25rem,env(safe-area-inset-top))] inset-x-0 z-[200] flex justify-center px-5 pointer-events-none">
      <div role="status" className={`max-w-[27rem] flex items-center gap-3 px-6 py-4 rounded-[1.8rem] shadow-[0_18px_40px_-16px_rgba(15,23,42,0.45)] animate-slide-up pointer-events-auto [word-break:auto-phrase] ${bgColors[type]}`}>
        <Icon size={20} strokeWidth={2.5} className="shrink-0" />
        <span className="text-[15.5px] font-semibold leading-snug [text-wrap:pretty]">{message}</span>
      </div>
    </div>
  );
};


// Types for Invite Handling
type PendingInvite = {
  id: string; // Connection ID
  inviter: {
    id: string;
    name: string;
    avatar: string;
  }
};

// Theme and other settings are remembered on this device
const SETTINGS_KEY = 'belluh_settings';
const loadSavedSettings = (): Record<string, unknown> => {
  try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); } catch { return {}; }
};

const App: React.FC = () => {
  const { f, lang, country } = useI18n();
  const T = useUi(shell).app;
  const DW = useUi(datesUi), paid = DW.thanks, O = useUi(oneTapUi);
  const loadedUserId = useRef<string | null>(null);
  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const hereRef = useRef(false); // the same, for listeners that outlive a render
  hereRef.current = isAuthenticated;
  const [isLoading, setIsLoading] = useState(true); // Added loading state to prevent flash
  const [opening, setOpening] = useState(false); // signed in, journal on its way
  // Laptops: the side panel can fold down to its icons, and stays the way you left it
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => { try { return localStorage.getItem('belluh_sidebar') === 'collapsed'; } catch { return false; } });
  useEffect(() => {
    document.documentElement.style.setProperty('--sidebar-w', sidebarCollapsed ? '5rem' : '16rem');
    try { if (canStore('preferences')) localStorage.setItem('belluh_sidebar', sidebarCollapsed ? 'collapsed' : 'open'); } catch { /* storage off */ }
  }, [sidebarCollapsed]);
  // Belluh Memory's Keep adding: new photos in a kept folder are indexed when signed-in people come back (desktop Chrome and Edge)
  useEffect(() => { if (isAuthenticated) startKeepAdding(); }, [isAuthenticated]);
  const [isOnboarding, setIsOnboarding] = useState(false);
  // In with one tap (docs/one-tap.md). `cards`: the first ones are on screen and carry on while the account is made behind them.
  // `joining`: they said yes to an invitation and are on their way in. `form`: one tap couldn't do it, so here's the form.
  const [cards, setCards] = useState(false), [joining, setJoining] = useState(false), [form, setForm] = useState(false);
  /** Only this browser can open their Belluh so far, and the sheet that changes that: opened by them, or before logging out */
  const [guest, setGuest] = useState(false), [keep, setKeep] = useState<'open' | 'leaving' | null>(null);
  useEffect(() => { const open = () => setKeep('open'); window.addEventListener('belluh:keep', open); return () => window.removeEventListener('belluh:keep', open); }, []);
  
  // View State for Unauthenticated Users ('landing' | 'auth' | 'about' | 'careers' | 'acquisition' | 'report' | 'mission' | 'impact' | 'research' | 'inside' | 'resource' | 'legal' | 'faq' | 'press' | 'notfound')
  const getInitialAuthView = () => {
    const path = splitPath(window.location.pathname).page;
    if (!hasSession() && (path === '/invite' || openedInvite || signInRefused)) return 'auth'; // joining, or trying again
    if (path.startsWith('/report')) return 'report';
    if (path.startsWith('/we-have-been-acquired')) return 'acquisition';
    if (path.startsWith('/careers')) return 'careers';
    if (path === '/mission') return 'mission';
    if (path === '/impact') return 'impact';
    if (path === '/research') return 'research';
    if (path === '/inside') return 'inside';
    if (resourceAt(path)) return 'resource';
    if (legalAt(path)) return 'legal';
    if (path === '/faq') return 'faq';
    if (path === '/press') return 'press';
    if (!knownPath(path)) return 'notfound';
    if (path === '/about') return 'about';
    if (path === '/login' || path === '/signup') return 'auth';
    return 'landing';
  };
  const [authView, setAuthView] = useState<'landing' | 'auth' | 'about' | 'careers' | 'acquisition' | 'report' | 'mission' | 'impact' | 'research' | 'inside' | 'resource' | 'legal' | 'faq' | 'press' | 'notfound'>(getInitialAuthView());
  /** Choosing a password: 'first' for someone who came in with one tap and has never had one */
  const [recovering, setRecovering] = useState<boolean | 'first'>(false);
  const [resource, setResource] = useState<string | null>(resourceAt(splitPath(window.location.pathname).page));
  const [legal, setLegal] = useState<LegalDoc | null>(legalAt(splitPath(window.location.pathname).page));
  const [newPassword, setNewPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>(window.location.pathname === '/login' ? 'login' : 'signup');
  // Where Log in / Start free was pressed, so Back on the login page returns there
  const lastPublicView = useRef<'landing' | 'about' | 'careers' | 'mission' | 'impact' | 'research' | 'inside' | 'resource' | 'legal' | 'faq' | 'press' | 'notfound'>('landing');
  useEffect(() => { if (authView !== 'auth' && authView !== 'acquisition' && authView !== 'report' && authView !== 'resource' && authView !== 'legal' && authView !== 'faq' && authView !== 'press' && authView !== 'notfound') lastPublicView.current = authView; }, [authView]);
  
  // App State
  // A notification opens Home with Belluh's panel up (?tab=belluh), and Stripe's page with your card and receipts comes
  // back to your own page, where Duo is (?tab=me). Then the address is tidied.
  const [openedTab] = useState(() => new URLSearchParams(window.location.search).get('tab')), /** The other one's thumb is waiting on another phone (docs/afar.md) */ [openedFar] = useState(() => new URLSearchParams(window.location.search).has('far'));
  useEffect(() => {
    if (openedTab !== 'belluh' && openedTab !== 'me' && openedTab !== 'draw' && openedTab !== 'word' && openedTab !== 'kiss') return;
    const url = new URL(window.location.href);
    url.searchParams.delete('tab'); url.searchParams.delete('far');
    window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
  }, [openedTab]);
  // /afterglow opens Our Afterglow, called Heartprint outside English (the QR code a partner scans points here); /locket, /heartprint and /passport still work
  const [currentTab, setCurrentTab] = useState(() => (['/afterglow', '/locket', '/heartprint', '/passport'].includes(window.location.pathname.replace(/\/+$/, '')) ? 'afterglow' : openedTab === 'me' ? 'profile' : 'today'));
  // Our story opens at an entry when a card on Home was about it
  const [storyAt, setStoryAt] = useState<string | null>(null);
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [composePrompt, setComposePrompt] = useState<string | undefined>(undefined);
  // Saudade (src/components/Saudade.tsx): words said for the journal, and Bella opened as a mediator
  const [composeText, setComposeText] = useState<string | undefined>(undefined);
  const [belluhMediate, setBelluhMediate] = useState(false);
  useEffect(() => { if (!isComposeOpen) setComposeText(undefined); }, [isComposeOpen]);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  // What Belluh's features may read: everything you can see, minus your partner's locked answer to today's question
  const readableEntries = useMemo(() => hideLockedAnswer(entries, loadedUserId.current ?? '', questionForDay(DAILY_PROMPTS)), [entries]);
  const storyFrom = useMemo(() => readableEntries.reduce<number | null>((m, e) => { const t = +new Date(e.timestamp); return Number.isFinite(t) && (m === null || t < m) ? t : m; }, null), [readableEntries]);
  const [streak, setStreak] = useState(0);
  
  const [photosOpen, setPhotosOpen] = useState(false);
  const [howWeMetOpen, setHowWeMetOpen] = useState(false);
  const [halfOpen, setHalfOpen] = useState<{ link: { id: string; key: string } | null } | null>(null);
  // "Still have a crush on Tom?": the quiz they'd send a crush, for the one they have (docs/plot-twist.md)
  // Drawing somebody who isn't here yet; their way in is behind the link (docs/draw-me.md)
  const [drawOpen, setDrawOpen] = useState(false);
  /** Today's word, alone while they wait (Solo) and between the two of them (Today) */
  const [wordOpen, setWordOpen] = useState(openedTab === 'word'), [wordNow, setWordNow] = useState(false);
  /** Today's portrait, asked for from the plus: the museum opens it */
  const [drawNow, setDrawNow] = useState(0);
  const [askOpen, setAskOpen] = useState(false);
  useEffect(() => { const open = () => setAskOpen(true); window.addEventListener('belluh:ask', open); return () => window.removeEventListener('belluh:ask', open); }, []);
  useEffect(() => { const open = () => setWordOpen(true); window.addEventListener('belluh:word', open); return () => window.removeEventListener('belluh:word', open); }, []);
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [approvalsKey, setApprovalsKey] = useState(0);
  /** A question put to the two of them, being swiped (src/components/works/Settle.tsx); a phone's notification leads straight to it */
  const [settleId, setSettleId] = useState<string | null>(() => { const q = new URLSearchParams(window.location.search).get('settle'); return q && /^[0-9a-f-]{36}$/i.test(q) ? q : null; });
  useEffect(() => { const open = (e: Event) => { const id = (e as CustomEvent<string>).detail; if (id) setSettleId(id); }; window.addEventListener('belluh:settle', open); return () => window.removeEventListener('belluh:settle', open); }, []);
  
  // Pending Invites State
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);
  
  // Notification State
  const [notification, setNotification] = useState<{ message: string, type: 'success' | 'error' | 'info' } | null>(null);

  // Belluh's short reply after you write, and notes from your partner waiting in the Belluh tab
  const [belluhReply, setBelluhReply] = useState<string | null>(null);
  const [unreadNotes, setUnreadNotes] = useState(0);
  const [newFromBelluh, setNewFromBelluh] = useState(false);
  // A question asked from Home or an entry card, waiting for the Belluh tab to send it
  const [belluhAsk, setBelluhAsk] = useState<string | null>(null);
  // Asking Belluh from Home opens the conversation as a panel over Home, instead of sending you to another tab
  const [belluhSheet, setBelluhSheet] = useState(openedTab === 'belluh');
  const askBelluh = (message: string) => { setBelluhAsk(message || null); setBelluhReply(null); setNewFromBelluh(false); setBelluhSheet(true); };
  // A question asked on the landing page before signing up: Bella answers it once they're in
  useEffect(() => {
    if (!isAuthenticated || isLoading || isOnboarding) return;
    let q: string | null = null;
    try { q = localStorage.getItem('belluh_pending_ask'); localStorage.removeItem('belluh_pending_ask'); } catch { /* storage off */ }
    if (q && q.trim()) askBelluh(q.trim());
  }, [isAuthenticated, isLoading, isOnboarding]);
  useEffect(() => {
    if (!belluhSheet) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setBelluhSheet(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [belluhSheet]);
  // With a partner connected, the tab is "Us": the two of you and Belluh together
  const [hasPartner, setHasPartner] = useState(false);
  // Belluh is for two: until a partner joins, home is the invite (InviteFirst). Known by the time the
  // journal has loaded, so nobody sees one flash before the other; "Look around first" lets someone in for this visit.
  const [partnerKnown, setPartnerKnown] = useState(false), [isNew, setIsNew] = useState(false);
  const [lookAround, setLookAround] = useState(() => { try { return sessionStorage.getItem('belluh_look_around') === '1'; } catch { return false; } });
  // The tab opens where the news is: your own thread when a note or something from Belluh is waiting, otherwise Us
  const [tabSpace, setTabSpace] = useState<'me' | 'us'>('us');
  const [inviteOffer, setInviteOffer] = useState<{ token: string; name: string } | null>(null);
  const currentTabRef = useRef(currentTab);
  useEffect(() => { currentTabRef.current = currentTab; if (currentTab === 'ai-coach') setBelluhReply(null); }, [currentTab]);
  const [inviteBusy, setInviteBusy] = useState(false);
  // An invitation is asked about once: the link stays in this page's memory, and loading the journal again would ask again
  const answeredInvite = useRef<string | null>(null);
  const openedGift = useRef<string | null>(null);

  const answerInvite = async (accept: boolean) => {
    if (!inviteOffer) return;
    answeredInvite.current = inviteOffer.token;
    setInviteBusy(true);
    if (accept) {
      const { error } = await supabase.rpc('accept_partner_invite', { p_token: inviteOffer.token });
      if (error) showNotification(T.inviteExpired, "error");
      else {
        showNotification(f(T.connectedWith, { name: inviteOffer.name }), "success");
        const u = await signedIn();
        if (u) loadUserData(u);
      }
    }
    dropInvite();
    setInviteOffer(null);
    setInviteBusy(false);
  };
  useEffect(() => {
    if (!isAuthenticated) return;
    void signedIn().then(u => { if (u) belluhAgent.saveTimeZone(u.id); });
    const check = () => {
      belluhAgent.unreadNotes().then(setUnreadNotes);
      belluhAgent.hasNewFromBelluh().then(setNewFromBelluh);
    };
    check();
    const t = setInterval(check, 60_000);
    return () => clearInterval(t);
  }, [isAuthenticated]);

  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotification({ message, type });
  };

  // Initialize with empty user state for fresh start
  const [user, setUser] = useState<User>({
      id: '',
      name: '',
      avatar: faceOf(null, '', true),
      partnerName: undefined,
      circles: [],
      isPremium: false,
      joinDate: new Date(),
      activeCircleId: 'c1',
      settings: { ...CURRENT_USER.settings, ...loadSavedSettings() } as any,
      hasCompletedOnboarding: false,
      detectedPersona: CURRENT_USER.detectedPersona,
      color: keptColor()
  });
  

  // Legal Modal State
  const [legalModalOpen, setLegalModalOpen] = useState<'tos' | 'privacy' | null>(null);
  
  // Artifact Modal State
  const [artifactModalOpen, setArtifactModalOpen] = useState<'reel' | 'letter' | null>(null);

  // STEALTH ADMIN ACCESS HOOK
  const { showAdmin, setShowAdmin, isUserAdmin } = useAdminAccess(user.id);

  // The color they wear, on every screen (docs/colors.md). Picked before there was an account, it's worn from the first card on.
  React.useLayoutEffect(() => wear(user.color), [user.color]);
  const [colorsOpen, setColorsOpen] = useState(false), savingColor = useRef(0);
  useEffect(() => { const open = () => setColorsOpen(true); window.addEventListener('belluh:colors', open); return () => window.removeEventListener('belluh:colors', open); }, []);
  const handleColor = (key: string, at: At | null) => {
    const id = user.id, mine = (face: string) => facedIn(face, true, key);
    splash(at, () => {
      setUser(prev => ({ ...prev, color: key, avatar: mine(prev.avatar), circles: prev.circles.map(c => ({ ...c, memberProfiles: c.memberProfiles?.map(m => (m.id === id ? { ...m, avatar: mine(m.avatar) } : m)) })) }));
      setEntries(prev => prev.map(e => (e.userId === id ? { ...e, authorAvatar: mine(e.authorAvatar) } : e)));
    });
    keepColor(key); window.clearTimeout(savingColor.current);
    // Once they've stopped sliding
    savingColor.current = window.setTimeout(() => { void saveColor(id, key); trackEvent('color_picked', { front: false }); }, 700);
  };
  // "Make it lilac": Bella has saved it already, so here it only has to be worn
  useEffect(() => { const on = (e: Event) => { const c = (e as CustomEvent<string>).detail; if (typeof c === 'string' && c !== user.color) handleColor(c, null); }; window.addEventListener('belluh:wear', on); return () => window.removeEventListener('belluh:wear', on); }, [user.color, user.id]);
  const saveColor = async (id: string, color: string) => { const { error } = await supabase.from('profiles').upsert({ id, color }, { onConflict: 'id' }); if (error) trackEvent('color_failed', { message: error.message.slice(0, 200) }); };

  // Sync authView with URL
  useEffect(() => {
    const handlePopState = () => {
      const { page: path, prefixed } = splitPath(window.location.pathname);
      // Back to a public page: on the web that's the site's own document, in its language
      if (prefixed || (!isNative() && !hereRef.current && isPublic(path) && !hasSession())) { window.location.reload(); return; }
      if (path.startsWith('/we-have-been-acquired')) setAuthView('acquisition');
      else if (path.startsWith('/careers')) setAuthView('careers');
      else if (path === '/mission' || path === '/impact' || path === '/research' || path === '/inside') setAuthView(path.slice(1) as 'mission');
      else if (resourceAt(path)) { setResource(resourceAt(path)); setAuthView('resource'); }
      else if (legalAt(path)) { setLegal(legalAt(path)); setAuthView('legal'); }
      else if (path === '/faq' || path === '/press') setAuthView(path.slice(1) as 'faq');
      else if (!knownPath(path)) setAuthView('notfound');
      else if (path === '/about') setAuthView('about');
      else if (path === '/login' || path === '/signup') { setAuthMode(path === '/login' ? 'login' : 'signup'); setAuthView('auth'); }
      else setAuthView('landing');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const path = window.location.pathname;
    if (guideSlug) return;
    if (authView === 'landing' && path !== '/') window.history.pushState({}, '', '/');
    else if (authView === 'about' && path !== '/about') window.history.pushState({}, '', '/about');
    else if (authView === 'careers' && !path.startsWith('/careers')) window.history.pushState({}, '', '/careers');
    else if ((authView === 'mission' || authView === 'impact' || authView === 'research' || authView === 'inside') && path !== `/${authView}`) window.history.pushState({}, '', `/${authView}`);
    else if (authView === 'resource' || authView === 'legal' || authView === 'faq' || authView === 'press' || authView === 'notfound') { /* the address already names the page */ }
    else if (authView === 'acquisition' && !path.startsWith('/we-have-been-acquired')) window.history.pushState({}, '', '/we-have-been-acquired');
    else if (authView === 'report' && !path.startsWith('/report')) window.history.pushState({}, '', '/report');
    else if (authView === 'auth' && !isAuthenticated && path !== '/login' && path !== '/signup') window.history.pushState({}, '', (authMode === 'login' ? '/login' : '/signup') + (openedInvite ? window.location.search : ''));
  }, [authView]);
  // Signed out, on the web, with a public page to show (after logging out, say): the site has it, in the reader's
  // language and at its own address. Inside the iOS and Android apps there is no site behind this, so it opens here; so
  // does it when this browser still holds a login that didn't open, which the site would send straight back.
  const leaving = !isAuthenticated && !isLoading && !guideSlug && !isNative() && !hasSession() && !['auth', 'acquisition', 'report', 'notfound'].includes(authView);
  useEffect(() => {
    if (!leaving) return;
    const at = splitPath(window.location.pathname);
    window.location.replace(at.prefixed ? window.location.pathname : pathIn(authView === 'landing' ? '/' : at.page, localeFor(lang, country)));
  }, [leaving]);
  // The other tabs are a tap away once the journal is on screen
  useEffect(() => {
    if (!isAuthenticated) return;
    const t = setTimeout(() => { void Promise.allSettled(Object.values(screens).map(load => load())); }, 1200);
    return () => clearTimeout(t);
  }, [isAuthenticated]);
  // Before signing in, photos on the site can't be dragged out, saved, copied or opened on their own
  useEffect(() => (isAuthenticated ? undefined : guardPhotos()), [isAuthenticated]);
  // Once signed in, the address no longer says /login
  useEffect(() => {
    if (isAuthenticated && ['/login', '/signup', '/invite'].includes(window.location.pathname)) window.history.replaceState({}, '', `/${window.location.search}`);
  }, [isAuthenticated]);

  // --- Auth Helpers ---

  const resetUserState = () => {
      setIsAuthenticated(false);
      setEntries([]);
      setStreak(0);
      setUser({
          id: '',
          name: '',
          avatar: faceOf(null, '', true),
          partnerName: undefined,
          circles: [],
          isPremium: false,
          joinDate: new Date(),
          activeCircleId: 'c1',
          settings: { ...CURRENT_USER.settings, ...loadSavedSettings() } as any,
          hasCompletedOnboarding: false,
          detectedPersona: CURRENT_USER.detectedPersona,
          color: null
      });
      setIsLoading(false);
  };

  // The latest login Supabase handed us, straight from its sign-in answer
  const lastSession = useRef<any>(null);
  const loadUserData = async (sessionUser: any, attempt = 1): Promise<void> => {
      // Which step it reached, so a load that stalls says where (recorded after 12 seconds)
      let stage = 'start';
      const stall = setTimeout(() => { trackEvent('load_stalled', { attempt, stage }); }, 12000);
      try {
        // Only read the journal once this browser really holds the login: a request sent without it is treated
        // as a logged-out visitor, which the database refuses
        // Every read below carries that login explicitly, from Supabase's own sign-in answer if the browser's saved
        // copy isn't readable yet, so it can never go out as a logged-out visitor
        const { data: { session: live } } = await supabase.auth.getSession();
        const token = (live?.user?.id === sessionUser.id ? live?.access_token : null) ?? (lastSession.current?.user?.id === sessionUser.id ? lastSession.current?.access_token : null);
        if (!token) throw new Error('no login token yet');
        const db = readAs(token);
        trackEvent('app_opened', { source: 'web' });

        // --- HANDLE INVITE LINKS (Persistent) ---
        // From the address, from this device, or from the account itself: the confirmation email may have been opened in
        // another browser than the one the invite was opened in
        const kept = sessionUser.user_metadata?.pending_invite as string | undefined;
        const inviteToken = [openedInvite?.token, heldInvite(), kept].find(t => !!t && t !== answeredInvite.current) ?? null;
        if (kept) { holdInvite(inviteToken!); void supabase.auth.updateUser({ data: { pending_invite: null } }).then(() => {}, () => {}); }

        // They said yes on the invitation itself a moment ago: connected, and not asked again
        let joined = false;
        if (inviteToken && isYesTo(inviteToken) && answeredInvite.current !== inviteToken) {
            answeredInvite.current = inviteToken;
            const { error } = await db.rpc('accept_partner_invite', { p_token: inviteToken });
            if (error) showNotification(T.inviteExpired, 'error'); else { joined = true; trackEvent('invite_yes'); const from = openedInvite?.from || keptTwo()?.them; if (from) showNotification(f(T.connectedWith, { name: from }), 'success'); }
            dropInvite();
        // Invite links carry a one-time token. We ask before connecting: opening a link alone never links accounts.
        } else if (inviteToken) {
            const { data: inviterName, error: previewError } = await db.rpc('preview_partner_invite', { p_token: inviteToken });
            const rpcMissing = !!previewError && /could not find the function|PGRST202/i.test(`${previewError.message} ${(previewError as any).code ?? ''}`);
            const isLegacyUserId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(inviteToken);
            if (inviterName) {
                setInviteOffer({ token: inviteToken, name: inviterName as string });
            } else if (rpcMissing && isLegacyUserId && inviteToken !== sessionUser.id) {
                // Before the new invite system is installed: send a request the other person must accept
                const { error: reqError } = await db.from('partner_connections')
                    .insert({ user_id: sessionUser.id, partner_id: inviteToken, status: 'pending' });
                if (!reqError || reqError.code === '23505') showNotification(T.requestSent, "success");
                dropInvite();
            } else {
                showNotification(T.inviteExpired, "error");
                dropInvite();
            }
        }

        // A year someone gave them, which they chose to start (src/pages/Gift.tsx): opened as soon as they're in, once, for
        // the two of them. If the server can't be reached it stays in hand for the next visit.
        const keptGift = sessionUser.user_metadata?.pending_gift, giftCode = giftToOpen(giftIn(window.location.search), heldGift(), keptGift);
        if (giftCode && openedGift.current !== giftCode) {
            openedGift.current = giftCode; holdGift(giftCode);
            if (keptGift) void supabase.auth.updateUser({ data: { pending_gift: null } }).then(() => {}, () => {});
            void duo.open(giftCode).then(async r => {
                if (!r?.state) { openedGift.current = null; return; }
                dropGift();
                const said = { open: f(DW.giftOn, { name: r.from ?? '' }), later: DW.giftLater, opened: DW.giftUsed, unpaid: DW.giftUnpaid, gone: DW.giftGone, unknown: '' }[r.state];
                if (said) showNotification(said, r.state === 'open' ? 'success' : 'info');
                if (r.state !== 'open') return;
                await dates.pause(sessionUser.id, false);
                window.dispatchEvent(new CustomEvent('belluh:refresh', { detail: { first: true } }));
            });
        }

        try {
            const url = new URL(window.location.href);
            if (url.searchParams.has('g')) { url.searchParams.delete('g'); window.history.replaceState({}, document.title, url.toString()); }
            if (url.searchParams.has('invite')) {
                url.searchParams.delete('invite'); url.searchParams.delete('from'); url.searchParams.delete('date');
                if (splitPath(url.pathname).page === '/invite') url.pathname = '/';
                window.history.replaceState({}, document.title, url.toString());
            }
        } catch (e) { console.debug(e); }

        // 1. Who they're with, who has asked, and how Bella looks for them, at the same time. An account this page made a moment ago has
        //    none of it and has written nothing, so Home doesn't wait to be told so.
        stage = 'connections';
        const none = { data: [], error: null }, fresh = justMade(sessionUser.id) && !joined;
        setIsNew(fresh);
        const [{ data: connections, error: connectionsError }, { data: pendingRows }, { data: look }]: any[] = fresh ? [none, none, { data: null }] : await Promise.all([
            db.from('partner_connections').select('*').eq('status', 'connected').or(`user_id.eq.${sessionUser.id},partner_id.eq.${sessionUser.id}`),
            db.from('partner_connections').select('*').eq('partner_id', sessionUser.id).eq('status', 'pending'),
            db.from('agent_settings').select('shape').eq('user_id', sessionUser.id).maybeSingle(),
        ]);
        if (connectionsError) throw new Error(`partners: ${connectionsError.message}`);
        // Each partner once (a connection can exist in both directions), oldest first: your first partner is
        // always chapter "c1", the way your entries were tagged when you wrote them
        let connectedUserIds: string[] = [];
        if (connections && connections.length > 0) {
            const sorted = [...connections].sort((a: any, b: any) => String(a.created_at ?? '').localeCompare(String(b.created_at ?? '')));
            connectedUserIds = [...new Set(sorted.map((c: any) => String(c.user_id === sessionUser.id ? c.partner_id : c.user_id).toLowerCase()))];
        }

        stage = 'entries';
        // 2. The journal, and who wrote it, at the same time
        const initialUserIds = [sessionUser.id, ...connectedUserIds];
        // Everything but the photos, which some older entries store inline (hundreds of KB each): they follow right
        // after the journal is on screen
        const [{ data: dbEntries, error: entriesError }, { data: closeProfiles }]: any[] = fresh ? [none, { data: [{ id: sessionUser.id, full_name: sessionUser.user_metadata?.full_name ?? null }] }] : await Promise.all([
            db.from('journal_entries')
                .select('id, user_id, content, title, mood, type, is_shared, is_favorite, tags, audio_url, date, created_at, lat, lng, place')
                .in('user_id', initialUserIds)
                .order('created_at', { ascending: false }),
            db.from('profiles').select('*').in('id', initialUserIds),
        ]);
        // A failed read must never look like an empty journal: try again rather than showing nothing
        if (entriesError) throw new Error(`journal: ${entriesError.message}`);

        let extendedMemberIds: string[] = [];
        if (dbEntries) {
             const memberEntries = dbEntries.filter((e: any) => e.tags && e.tags.includes('system_circle_member'));
             memberEntries.forEach((m: any) => {
                 const memberTag = m.tags.find((t: string) => t.startsWith('member:'));
                 if (memberTag) {
                     const mid = memberTag.split(':')[1];
                     if (mid && !initialUserIds.includes(mid)) extendedMemberIds.push(mid);
                 }
             });
        }
        
        // 3. And anyone they've added to a circle
        stage = 'profiles';
        const { data: addedProfiles }: any = extendedMemberIds.length ? await db.from('profiles').select('*').in('id', [...new Set(extendedMemberIds)]) : none;
        const allProfiles: any[] = [...(closeProfiles ?? []), ...(addedProfiles ?? [])];
        
        // In the order you connected, so chapters never swap places between visits
        const connectedProfiles = connectedUserIds.map(id => allProfiles?.find((p: any) => String(p.id).toLowerCase() === id)).filter(Boolean) as any[];
        const myProfile = allProfiles?.find((p: any) => p.id === sessionUser.id);

        stage = 'circles';
        // 5. Build Circles
        const newCircles: any[] = [];
        const myName = myProfile?.full_name?.trim() || sessionUser.user_metadata?.full_name || sessionUser.email?.split('@')[0], myFirstName = myName?.split(' ')[0] || T.me;
        
        // Their color is on the account. One picked on the front page, or in Settings before the account kept it, goes there now.
        const before = colorOf(loadSavedSettings().colorTheme as string)?.key, here = keptColor() ?? before ?? null, myColor = isColorKey(myProfile?.color) ? myProfile.color as string : here;
        keepColor(myColor); if (myColor && myColor !== myProfile?.color) void saveColor(sessionUser.id, myColor);
        // Until the other one has picked, it's the one they were given on the front page
        const colorFor = (p: any): string | null => (p?.id === sessionUser.id ? myColor : isColorKey(p?.color) ? p.color : String(p?.id).toLowerCase() === connectedUserIds[0] ? keptTheirs() : null);
        const getCircleMetadata = (circleId: string) => {
            const isMeta = (e: any) => e.tags && e.tags.includes('system_circle_metadata') && e.tags.includes(`circle:${circleId}`);
            // Your own setting for this circle wins; otherwise use your partner's
            const metaEntry = dbEntries?.find((e: any) => isMeta(e) && e.user_id === sessionUser.id)
                ?? dbEntries?.find((e: any) => isMeta(e));
            return {
                name: metaEntry?.title, // Overridden name
                isArchived: metaEntry?.tags?.includes('status:archived') // Overridden status
            };
        };

        const getExtraMembers = (circleId: string) => {
            const members: string[] = [];
            if (dbEntries) {
                // "c1" and "partner_…" are your own names for your chapters (your partner's "c1" is a different
                // chapter), so only the people you added count there
                const mineOnly = circleId === 'c1' || circleId.startsWith('partner_');
                const memberEntries = dbEntries.filter((e: any) =>
                    e.tags && e.tags.includes('system_circle_member') && e.tags.includes(`circle:${circleId}`) && (!mineOnly || e.user_id === sessionUser.id)
                );
                memberEntries.forEach((m: any) => {
                    const tag = m.tags.find((t: string) => t.startsWith('member:'));
                    if (tag) members.push(tag.split(':')[1].toLowerCase());
                });
            }
            return members;
        };

        // Your first chapter is with your first partner, unless you added that partner into it yourself: then it
        // was built around the next one (that's how it looked when you added them), and stays that way
        const addedToFirst = new Set(getExtraMembers('c1'));
        const firstIdx = connectedProfiles.findIndex((pp: any) => !addedToFirst.has(String(pp.id).toLowerCase()));
        if (firstIdx > 0) connectedProfiles.unshift(...connectedProfiles.splice(firstIdx, 1));

        if (connectedProfiles.length > 0) {
            connectedProfiles.forEach((pProfile, index) => {
                const partnerFirstName = pProfile.full_name?.trim().split(' ')[0] || T.partner;
                let circleName = f(T.pairName, { me: myFirstName, partner: partnerFirstName });
                const circleId = index === 0 ? 'c1' : `partner_${pProfile.id}`;
                const meta = getCircleMetadata(circleId);
                if (meta.name) circleName = meta.name;

                const baseMembers = [sessionUser.id, pProfile.id];
                const extraMembers = getExtraMembers(circleId);
                const allMembers = [...new Set([...baseMembers, ...extraMembers])];

                const profiles = allMembers.map(mid => {
                    const prof = allProfiles?.find((p: any) => p.id === mid);
                    return {
                        id: mid,
                        name: prof?.full_name || T.unknown,
                        avatar: faceOf(prof?.avatar_url, prof?.full_name, mid === sessionUser.id, colorFor(prof))
                    };
                });

                newCircles.push({
                    id: circleId,
                    name: circleName,
                    type: CircleType.Couple as any,
                    status: meta.isArchived ? CircleStatus.Archived : CircleStatus.Active,
                    members: allMembers,
                    memberProfiles: profiles,
                    themeColor: '#f0addd',
                    avatar: faceOf(pProfile.avatar_url, pProfile.full_name, false, colorFor(pProfile)),
                    startDate: new Date()
                });
            });
        } else {
             const circleId = 'c1';
             const meta = getCircleMetadata(circleId);
             const extraMembers = getExtraMembers(circleId);
             const allMembers = [...new Set([sessionUser.id, ...extraMembers])];
             const profiles = allMembers.map(mid => {
                const prof = allProfiles?.find((p: any) => p.id === mid);
                return {
                    id: mid,
                    name: prof?.full_name || T.unknown,
                    avatar: faceOf(prof?.avatar_url, prof?.full_name, mid === sessionUser.id, colorFor(prof))
                };
            });

             newCircles.push({
                id: circleId,
                name: meta.name || f(T.ownSpace, { name: myFirstName }),
                type: CircleType.Custom as any,
                status: meta.isArchived ? CircleStatus.Archived : CircleStatus.Active,
                members: allMembers,
                memberProfiles: profiles,
                themeColor: '#cbd5e1'
             });
        }

        if (dbEntries) {
            const systemEntries = dbEntries.filter((e: any) => e.tags && e.tags.includes('system_circle_def'));
            systemEntries.forEach((e: any) => {
                const baseMembers = [e.user_id]; 
                const extraMembers = getExtraMembers(e.id);
                const allMembers = [...new Set([...baseMembers, ...extraMembers])];
                const profiles = allMembers.map(mid => {
                    const prof = allProfiles?.find((p: any) => p.id === mid);
                    return {
                        id: mid,
                        name: prof?.full_name || T.unknown,
                        avatar: faceOf(prof?.avatar_url, prof?.full_name, mid === sessionUser.id, colorFor(prof))
                    };
                });
                const isArchived = e.tags && e.tags.includes('status:archived');
                newCircles.push({
                    id: e.id,
                    name: e.title || T.untitledCircle,
                    type: CircleType.Custom,
                    status: isArchived ? CircleStatus.Archived : CircleStatus.Active,
                    members: allMembers,
                    memberProfiles: profiles,
                    themeColor: e.content || '#cbd5e1', 
                    startDate: new Date(e.created_at)
                });
            });
        }

        stage = 'pending';
        if (pendingRows && pendingRows.length > 0) {
            const inviterIds = pendingRows.map((r: any) => r.user_id);
            const { data: inviters } = await db.from('profiles').select('*').in('id', inviterIds);
            const invites: PendingInvite[] = pendingRows.map((r: any) => {
                const inviter = inviters?.find((p: any) => p.id === r.user_id);
                return {
                    id: r.id,
                    inviter: {
                        id: inviter?.id || r.user_id,
                        name: inviter?.full_name || T.unknownUser,
                        avatar: faceOf(inviter?.avatar_url, inviter?.full_name, false)
                    }
                };
            });
            setPendingInvites(invites);
        } else {
            setPendingInvites([]);
        }

        let relationshipFacts = '';
        if (dbEntries) {
            const factsEntry = dbEntries.find((e: any) => e.tags && e.tags.includes('system_facts'));
            if (factsEntry) relationshipFacts = factsEntry.content;
        }

        // Partner → the chapter you share with them
        const chapterOf = new Map<string, string>();
        newCircles.forEach((c: any) => { if (c.type === CircleType.Couple) c.members.filter((m: string) => m !== sessionUser.id).forEach((m: string) => { if (!chapterOf.has(String(m).toLowerCase())) chapterOf.set(String(m).toLowerCase(), c.id); }); });

        const contentEntries = dbEntries ? dbEntries.filter((e: any) => 
            // Never show another person's private entries
            (e.user_id === sessionUser.id || e.is_shared) &&
            (!e.tags || (
                !e.tags.includes('system_circle_def') && 
                !e.tags.includes('system_circle_member') &&
                !e.tags.includes('system_facts') &&
                !e.tags.includes('system_circle_metadata')
            ))
        ) : [];
        
        // The same letter beside what they write as at the top of Home: the name they go by here
        const goesBy = (p: any) => (p?.id === connectedProfiles[0]?.id && myProfile?.partner_name) || p?.full_name;
        const mappedEntries: JournalEntry[] = contentEntries.map((e: any) => {
            const isMine = e.user_id === sessionUser.id;
            let authorName = T.unknown;
            let authorAvatar = '';

            const authorProfile = allProfiles?.find((p: any) => p.id === e.user_id);
            if (authorProfile) {
                authorName = isMine ? (myProfile?.full_name || T.me) : authorProfile.full_name;
                authorAvatar = faceOf(authorProfile.avatar_url, isMine ? myName : goesBy(authorProfile), isMine, colorFor(authorProfile));
            } else {
                authorName = isMine ? T.me : T.friend;
                authorAvatar = faceOf(null, isMine ? myName : null, isMine, isMine ? myColor : null);
            }

            // Which chapter it belongs to. A partner's entry belongs to your chapter with them, whatever they tagged
            // on their side (their "c1" is their first partner, not necessarily you). Older apps wrote ids in capitals.
            const circleTag = e.tags && Array.isArray(e.tags) ? e.tags.find((t: string) => t.startsWith('circle:')) : null;
            const tagged = circleTag ? circleTag.slice('circle:'.length) : 'c1';
            const norm = (id: string) => /^(partner_)?[0-9a-f-]{36}$/i.test(id) ? id.toLowerCase() : id;
            let entryCircleId = norm(tagged);
            if (!isMine) {
                const theirs = chapterOf.get(String(e.user_id).toLowerCase());
                const custom = newCircles.some((c: any) => c.id === entryCircleId && c.type === CircleType.Custom && c.members.includes(e.user_id));
                if (theirs && !custom) entryCircleId = theirs;
            }
            // Never lose an entry: a chapter id that no longer exists (a partner who is now your first chapter, say)
            // goes to the chapter with that partner, or else your first chapter
            if (!newCircles.some((c: any) => c.id === entryCircleId)) {
                const pid = entryCircleId.startsWith('partner_') ? entryCircleId.slice('partner_'.length) : String(e.user_id).toLowerCase();
                entryCircleId = chapterOf.get(pid) ?? 'c1';
            }

            return {
                id: e.id,
                userId: e.user_id,
                authorName,
                authorAvatar,
                content: e.content || '',
                // Added from photos: dated the day the photos were taken, not the day they were added
                timestamp: new Date(e.date && Array.isArray(e.tags) && e.tags.includes('from_photos') ? e.date : e.created_at),
                type: e.type as EntryType,
                mood: e.mood as Mood,
                prompt: e.title,
                isPrivate: !e.is_shared,
                circleId: entryCircleId, 
                likes: e.is_favorite ? 1 : 0, 
                isLiked: e.is_favorite,
                mediaUrl: repairLegacyUrl(e.photo_url),
                audioUrl: repairLegacyUrl(e.audio_url),
                lat: typeof e.lat === 'number' ? e.lat : undefined,
                lng: typeof e.lng === 'number' ? e.lng : undefined,
                location: e.place || undefined,
            };
        });
        stage = 'media';
        // Private voice notes and photos get fresh links each time the journal loads
        // Never let slow storage hold up the journal: entries show, and media fills in what it can
        // The journal shows now; photos and private voice-note links fill in a moment later
        setEntries(mappedEntries.map(e => ({ ...e, mediaUrl: undefined, audioUrl: e.audioUrl?.startsWith('sb://') ? undefined : e.audioUrl })));
        const shownIds = new Set(mappedEntries.map(e => e.id));
        const audioRefs = mappedEntries.filter(e => e.audioUrl?.startsWith('sb://')).map(e => [e.id, e.audioUrl!] as const);
        void (async () => {
            try {
                const { data: photoRows } = await db.from('journal_entries').select('id, photo_url').in('user_id', initialUserIds).not('photo_url', 'is', null);
                const photos = new Map<string, string>();
                (photoRows ?? []).forEach((r: any) => { const u = repairLegacyUrl(r.photo_url); if (u && shownIds.has(r.id)) photos.set(r.id, u); });
                const links = await resolveMedia([...photos.values(), ...audioRefs.map(([, a]) => a)]).catch(() => new Map<string, string>());
                const audio = new Map(audioRefs.map(([id, a]) => [id, links.get(a)]));
                setEntries(prev => prev.map(e => {
                    const p = photos.get(e.id);
                    const mediaUrl = p ? (p.startsWith('sb://') ? links.get(p) : p) : e.mediaUrl;
                    return { ...e, mediaUrl, audioUrl: audio.get(e.id) ?? e.audioUrl };
                }));
            } catch (err: any) { trackEvent('media_failed', { message: String(err?.message ?? err).slice(0, 200) }); }
        })();

        // Streak = consecutive days you both wrote (yours alone until your partner writes), counting back from today or yesterday
        setStreak(streakFor(mappedEntries, sessionUser.id));

        const primaryPartner = connectedProfiles.length > 0 ? connectedProfiles[0] : null;
        setHasPartner(connectedUserIds.length > 0); setPartnerKnown(true);
        setPartnerId(primaryPartner?.id ? String(primaryPartner.id) : null);
        // Said on the first cards of an earlier visit, and not saved before the page was closed. Facts saved since then are newer.
        let begun = heldBegun(sessionUser.id);
        if (begun && relationshipFacts) begun = { ...begun, one: null, met: null };
        const displayPartnerName = myProfile?.partner_name || begun?.name || primaryPartner?.full_name || undefined;

        // Parse user settings if available in profile (assuming we store them later, for now defaults)
        // Here we just use default, could expand profile table to store settings JSON
        
        setUser(prev => ({ 
            ...prev, 
            id: sessionUser.id, 
            name: myName || T.user,
            avatar: faceOf(myProfile?.avatar_url, myName, true, myColor),
            color: myColor,
            partnerColor: primaryPartner ? colorFor(primaryPartner) : keptTheirs(),
            partnerPicked: isColorKey(primaryPartner?.color),
            partnerName: displayPartnerName,
            partnerAvatar: primaryPartner ? faceOf(primaryPartner.avatar_url, displayPartnerName, false, colorFor(primaryPartner)) : undefined,
            circles: newCircles as any,
            // Stay in the circle you were in, if it still exists
            activeCircleId: newCircles.some((c: any) => c.id === prev.activeCircleId) ? prev.activeCircleId : 'c1',
            isPremium: false,
            settings: { ...CURRENT_USER.settings, ...loadSavedSettings() },
            hasCompletedOnboarding: !!displayPartnerName,
            relationshipFacts: relationshipFacts
        }));
        
        // Onboarding is only for someone new: an account made in the last day, no partner named or connected, nothing written yet, and not finished before
        let onboardedHere = false;
        try { onboardedHere = localStorage.getItem(`belluh_onboarded:${sessionUser.id}`) === '1'; } catch { /* storage blocked */ }
        const hasWritten = mappedEntries.some(e => e.userId === sessionUser.id);
        const createdAt = Date.parse((sessionUser as any).created_at ?? '');
        const oldAccount = Number.isFinite(createdAt) && Date.now() - createdAt > 24 * 3600_000;
        setIsOnboarding(!oldAccount && !displayPartnerName && !primaryPartner && !hasWritten && !onboardedHere);
        
        // Belluh looks the way they left it: the shape saved on the account, on any device
        try {
            const here = belluh.savedHere();
            if (look?.shape) belluh.restore(look.shape as any);
            else if (here) void db.from('agent_settings').upsert({ user_id: sessionUser.id, shape: here, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }).then(() => {}, () => {});
            // (a Supabase query only runs once it's awaited or .then-ed)
            belluh.keepOnAccount(saved => { readAs(lastSession.current?.access_token ?? token).from('agent_settings').upsert({ user_id: sessionUser.id, shape: saved, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }).then(({ error }) => { if (error) trackEvent('shape_save_failed', { message: error.message.slice(0, 200) }); }); });
        } catch { /* the shape is a nicety: never hold up the journal */ }

        if (begun) { const b = begun; if (b.line) setEntries(prev => [firstLine(b, sessionUser.id, myName || T.user), ...prev]); void saveBegun(sessionUser.id, b); }
        stage = 'done';
        setGuest(isGuest(sessionUser));
        setIsAuthenticated(true);
        identify(sessionUser.id);
        trackEvent('load_done', { attempt, entries: mappedEntries.length });
      } catch (err: any) {
          console.error("Failed to load user data", err);
          // Record exactly what broke (no journal text), so it can be fixed
          let exp = 0; try { exp = JSON.parse(atob(String(lastSession.current?.access_token ?? '').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).exp ?? 0; } catch { /* none */ }
          let storageOk = true; try { localStorage.setItem('belluh_probe', 'x'.repeat(2048)); localStorage.removeItem('belluh_probe'); } catch { storageOk = false; }
          trackEvent('load_failed', { attempt, stage, has_login: !!lastSession.current, token_exp_in_s: exp ? exp - Math.floor(Date.now() / 1000) : null, storage_ok: storageOk, message: String(err?.message ?? err).slice(0, 300), stack: String(err?.stack ?? '').slice(0, 1200) });
          if (attempt < 5) { await new Promise(r => setTimeout(r, 700 * attempt)); return loadUserData(sessionUser, attempt + 1); }
          // Let the next "Log in" try again instead of being ignored
          loadedUserId.current = null;
          showNotification(T.loadFailed, "error");
      } finally {
          clearTimeout(stall);
          setIsLoading(false); setOpening(false);
      }
  };

  // Initialize Supabase Auth & Data
  useEffect(() => {
    let mounted = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        lastSession.current = session ?? null;
        // Kept, in this tab or another one
        if (mounted && session?.user && session.user.id === loadedUserId.current) setGuest(isGuest(session.user));
        // Token refreshes happen every hour and must not reload everything or reset your place
        if (event === 'SIGNED_IN') {
            if (session?.user && mounted && loadedUserId.current !== session.user.id) {
                loadedUserId.current = session.user.id;
                const u = session.user;
                // The moment the login is accepted, leave the login screen: the journal opens in front of them
                setOpening(true); setIsLoading(true);
                setTimeout(() => loadUserData(u), 0);
                setTimeout(flushCta, 1500); // which landing button brought them in
            }
        } else if (event === 'PASSWORD_RECOVERY') {
            if (mounted) setRecovering(true);
            if (session?.user && mounted && loadedUserId.current !== session.user.id) { loadedUserId.current = session.user.id; const u = session.user; setTimeout(() => loadUserData(u), 0); }
        } else if (event === 'SIGNED_OUT') {
            loadedUserId.current = null;
            belluh.keepOnAccount(null);
            if (mounted) resetUserState();
        }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user && mounted && loadedUserId.current !== session.user.id) {
            loadedUserId.current = session.user.id;
            loadUserData(session.user);
        }
        else if (!session?.user && mounted) setIsLoading(false);
    });

    return () => { 
        mounted = false;
        subscription.unsubscribe();
    };
  }, []);

  // Back from the checkout: Belluh looks the payment up itself before saying so, and the next date is planned right away
  useEffect(() => {
    if (!isAuthenticated || !user.id) return;
    const url = new URL(window.location.href), back = url.searchParams.get('duo');
    if (!back) return;
    url.searchParams.delete('duo');
    window.history.replaceState({}, document.title, url.toString());
    if (!back.startsWith('cs_')) return;
    void duo.done(back).then(async r => {
      if (!r?.done) return;
      showNotification(paid, 'success');
      await dates.pause(user.id, false);
      window.dispatchEvent(new CustomEvent('belluh:refresh', { detail: { first: true } }));
    });
  }, [isAuthenticated, user.id]);

  // The button under something Bella wrote: your dates are on Home, Duo is on your own page
  useEffect(() => {
    const go = (e: Event) => { setBelluhSheet(false); setCurrentTab(e.type === 'belluh:duo' ? 'profile' : 'today'); window.scrollTo({ top: 0 }); if (e.type !== 'belluh:duo') setTimeout(() => window.dispatchEvent(new Event('belluh:evening')), 60); };
    window.addEventListener('belluh:dates', go); window.addEventListener('belluh:duo', go);
    return () => { window.removeEventListener('belluh:dates', go); window.removeEventListener('belluh:duo', go); };
  }, []);

  // Bella opens a place in here when she's asked to, and so does the button under her answer (src/lib/open.ts)
  useEffect(() => {
    const open = (e: Event) => {
      const to = (e as CustomEvent<unknown>).detail; if (!isPlace(to)) return;
      const there = (tab: string, turn?: string) => { setBelluhSheet(false); setBelluhMediate(false); setIsComposeOpen(false); setCurrentTab(tab); if (turn) turnTo(turn); window.scrollTo({ top: 0 }); };
      if (to === 'goals' || to === 'activity' || to === 'memory') { turnTo(to); if (!belluhSheet && currentTab !== 'ai-coach') askBelluh(''); }
      else if (to === 'colors') { setBelluhSheet(false); setColorsOpen(true); }
      else if (to === 'write') { setBelluhSheet(false); handleCompose(); }
      else if (to === 'journal' || to === 'museum' || to === 'song') there('timeline', to);
      else if (to === 'map' || to === 'afterglow') there(to);
      else if (to === 'calendar' || to === 'notifications' || to === 'settings' || to === 'dates') there('profile', to);
      // Alone, there's no one to draw or play with yet: the way in for the other one
      else if (to === 'draw' && !hasPartner) { there('today'); setDrawOpen(true); }
      else if (to === 'word' && !hasPartner) { there('today'); setWordOpen(true); }
      else there('today', to === 'home' || to === 'invite' ? undefined : to);
    };
    window.addEventListener('belluh:open', open); return () => window.removeEventListener('belluh:open', open);
  }, [belluhSheet, currentTab, hasPartner]);

  const partnerHasEntry = useMemo(() => {
    const today = new Date();
    return entries.some(e => 
        e.userId !== user.id && 
        e.circleId === user.activeCircleId &&
        e.timestamp.getDate() === today.getDate() && 
        e.timestamp.getMonth() === today.getMonth() &&
        e.timestamp.getFullYear() === today.getFullYear()
    );
  }, [entries, user.id, user.activeCircleId]);

  const handleLogin = () => {};

  const handleLogout = async () => {
      // For someone only this browser knows, logging out is the end of it: they're told, and can keep it first
      if (guest && keep !== 'leaving') { setKeep('leaving'); return; }
      setKeep(null);
      try {
        dropBegun(user.id); keepColor(null);
        await supabase.auth.signOut();
      } finally {
        resetUserState();
      }
  };

  // What they said on the first cards. Home has it at once; the server gets it right after, and this device holds it until it does.
  const handleOnboardingComplete = async ({ me, name: partnerName, line, one, met }: Began) => {
    const { data: { session } } = await supabase.auth.getSession(), who = session?.user;
    // Whatever happens below, onboarding is done: it never shows again for this person
    try { if (who?.id ?? user.id) localStorage.setItem(`belluh_onboarded:${who?.id ?? user.id}`, '1'); } catch { /* storage blocked */ }
    if (who) {
      // Their own name and what they call their partner: Bella and the other one go by these. Their own is from the front page or the card
      // that asked, when there was only an email to go by or nothing; else the one they came with (Google gives one, and makes no profile).
      const mine = me && (!who.email || user.name === who.email.split('@')[0]) ? me : user.name && user.name !== T.user ? user.name : null;
      const begun: Begun = { me: mine, name: partnerName, line, one: one ? dateKey(one) : null, met, at: new Date().toISOString() };
      setUser(prev => ({ ...prev, name: mine ?? prev.name, partnerName: partnerName || prev.partnerName, hasCompletedOnboarding: true, ...(one || met ? { relationshipFacts: withDayOne(prev.relationshipFacts, one, met) } : {}) }));
      if (line) setEntries(prev => [firstLine(begun, who.id, mine ?? user.name), ...prev]);
      holdBegun(who.id, begun); void saveBegun(who.id, begun);
    }
    setIsOnboarding(false);
  };
  const firstLine = (b: Begun, id: string, name: string): JournalEntry => ({ id: FIRST_LINE, userId: id, authorName: name, authorAvatar: faceOf(null, name, true, keptColor()), content: b.line, timestamp: new Date(b.at), type: EntryType.Freeform, isPrivate: true, circleId: 'c1', likes: 0, isLiked: false });
  // One part after another, and each part let go of once the server has it
  const saving = useRef(false);
  const saveBegun = async (id: string, b: Begun) => {
    if (saving.current) return;
    saving.current = true;
    let left = b; const done = (x: Partial<Begun>) => { left = { ...left, ...x }; holdBegun(id, left); }, failed = (part: string, message: string) => trackEvent('begun_failed', { part, message: message.slice(0, 200) });
    try {
      if (left.me || left.name) {
        const { error } = await supabase.from('profiles').upsert({ id, ...(left.name ? { partner_name: left.name } : {}), ...(left.me ? { full_name: left.me } : {}) }, { onConflict: 'id' });
        if (error) failed('names', error.message); else done({ me: null, name: '' });
      }
      if (left.line) {
        const { data, error } = await supabase.from('journal_entries').insert([{ user_id: id, content: left.line, type: 'Freeform', is_shared: false, is_favorite: false, tags: ['onboarding', 'first_magic_moment', 'circle:c1'], date: left.at }]).select('id').single();
        if (error) failed('line', error.message); else { done({ line: '' }); setEntries(prev => prev.map(e => (e.id === FIRST_LINE ? { ...e, id: data.id } : e))); }
      }
      if (left.one || left.met) { if (await saveDayOne(localDate(left.one), left.met)) done({ one: null, met: null }); else failed('day one', ''); }
    } catch (err: any) { failed('all', String(err?.message ?? err)); } finally { saving.current = false; }
  };

  // The last of the first cards: now there's something to keep, so now there's an account. The same screen says so until Home is there.
  const completeRef = useRef(handleOnboardingComplete); completeRef.current = handleOnboardingComplete;
  const startEarly = (me: string) => { setCards(true); void comeIn(me || null); };
  const finishStart = async (b: Began) => {
    setCards(true); trackEvent('one_tap_start');
    if (!(await comeIn(b.me || null))) {
      // The form, with what they've said already waiting on the other side of it
      setTwo(twoFrom(b.me, b.name)); if (b.one) keepDayOne(`${b.one.getFullYear()}-${String(b.one.getMonth() + 1).padStart(2, '0')}-${String(b.one.getDate()).padStart(2, '0')}`);
      setForm(true); setCards(false); return;
    }
    for (let i = 0; i < 100 && !hereRef.current; i++) await new Promise(r => setTimeout(r, 40));
    await completeRef.current(b);
    setCards(false);
  };
  // Someone who starts, with nothing in hand but themselves, is dealt the first cards; a yes to an invitation is let in. A gift
  // still goes through the form: it's worth money, and shouldn't hang on one browser.
  const starts = !isAuthenticated && !hasSession() && authView === 'auth' && authMode === 'signup' && !form && !guideSlug, waitingInvite = openedInvite?.token ?? heldInvite();
  const lettingIn = joining || (starts && isYesTo(waitingInvite)), dealt = cards || (starts && !lettingIn && !openedInvite && !signInRefused && !giftIn(window.location.search) && !heldGift());
  useEffect(() => {
    if (!lettingIn || joining) return;
    setJoining(true);
    // From a drawing they go by the name on it; from an invitation, by the one they're called there
    void comeIn(openedInvite ? null : keptTwo()?.me ?? null).then(ok => { if (!ok) { setForm(true); setJoining(false); } });
  }, [lettingIn, joining]);
  useEffect(() => { if (isAuthenticated) setJoining(false); }, [isAuthenticated]);

  // Back from Google, or from the link in the email: say how it went, once, and tidy the address
  const saidKept = useRef(false);
  useEffect(() => {
    if (!openedKept || !isAuthenticated || saidKept.current) return;
    saidKept.current = true;
    const url = new URL(window.location.href); ['kept', 'error', 'error_code', 'error_description'].forEach(k => url.searchParams.delete(k)); url.hash = '';
    window.history.replaceState({}, document.title, url.toString());
    if (guest) { showNotification(openedKept.error === 'identity_already_exists' ? O.takenGoogle : O.failed, 'error'); setKeep('open'); return; }
    showNotification(O.kept, 'success'); trackEvent('kept', { by: openedKept.by });
    // An email has no password yet, and other phones will ask for one
    if (openedKept.by === 'email') setRecovering('first');
  }, [isAuthenticated, guest]);

  const handleUpdateUser = async (updates: Partial<User>) => {
      if (updates.relationshipFacts) {
          setUser(prev => ({ ...prev, ...updates }));
          return;
      }
      
      // Theme Update
      if (updates.settings) {
          setUser(prev => {
              const settings = { ...prev.settings, ...updates.settings };
              try { if (canStore('preferences')) localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* storage blocked */ }
              return { ...prev, settings };
          });
          return;
      }

      const currentUser = await signedIn();
      if (!currentUser) return;

      // The letter follows the name, so it's never saved as a picture
      const name = updates.name !== undefined ? updates.name : user.name, avatar_url = chosenFace(updates.avatar !== undefined ? updates.avatar : user.avatar);
      await supabase.from('profiles').upsert({ id: currentUser.id, email: currentUser.email, full_name: name, avatar_url });
      setUser(prev => ({ ...prev, name, avatar: faceOf(avatar_url, name, true, prev.color) }));
      showNotification(T.profileUpdated, 'success');
  };

  const handleCreateCircle = async (name: string) => {
      const currentUser = await signedIn();
      if (!currentUser) return;

      const randomColor = '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0');
      const { error } = await supabase.from('journal_entries').insert([{
          user_id: currentUser.id,
          title: name,
          content: randomColor, 
          type: 'Milestone', 
          tags: ['system_circle_def'], 
          is_shared: false,
          date: new Date().toISOString()
      }]);

      if (!error) {
          showNotification(T.circleCreated, 'success');
          loadUserData(currentUser);
      } else {
          showNotification(T.circleCreateFailed, 'error');
      }
  };

  const handleRenameCircle = async (circleId: string, newName: string) => {
      const currentUser = await signedIn();
      if (!currentUser) return;

      const isCustom = user.circles.find(c => c.id === circleId && c.type === CircleType.Custom && !c.id.startsWith('c1') && !c.id.startsWith('partner_'));

      if (isCustom) {
          const { error } = await supabase.from('journal_entries').update({ title: newName }).eq('id', circleId);
          if (!error) {
              setUser(prev => ({
                  ...prev,
                  circles: prev.circles.map(c => c.id === circleId ? { ...c, name: newName } : c)
              }));
              showNotification(T.circleRenamed, 'success');
          }
      } else {
          const { data: existingMeta } = await supabase
            .from('journal_entries')
            .select('id, tags')
            .eq('user_id', currentUser.id)
            .contains('tags', ['system_circle_metadata', `circle:${circleId}`])
            .limit(1)
            .maybeSingle();

          let renameError: unknown = null;
          if (existingMeta) {
              ({ error: renameError } = await supabase.from('journal_entries').update({ title: newName }).eq('id', existingMeta.id));
          } else {
              ({ error: renameError } = await supabase.from('journal_entries').insert([{
                  user_id: currentUser.id,
                  title: newName,
                  type: 'Milestone',
                  tags: ['system_circle_metadata', `circle:${circleId}`],
                  is_shared: true,
                  date: new Date().toISOString()
              }]));
          }
          if (renameError) { showNotification(T.renameFailed, 'error'); return; }
          
          setUser(prev => ({
              ...prev,
              circles: prev.circles.map(c => c.id === circleId ? { ...c, name: newName } : c)
          }));
          showNotification(T.circleRenamed, 'success');
      }
  };

  const handleArchiveCircle = async (circleId: string) => {
      const currentUser = await signedIn();
      if (!currentUser) return;

      const circle = user.circles.find(c => c.id === circleId);
      if (!circle) return;
      
      const isArchiving = circle.status === CircleStatus.Active;
      const newStatus = isArchiving ? CircleStatus.Archived : CircleStatus.Active;

      const isCustom = circle.type === CircleType.Custom && !circle.id.startsWith('c1') && !circle.id.startsWith('partner_');

      if (isCustom) {
          const { data: entry } = await supabase.from('journal_entries').select('tags').eq('id', circleId).single();
          if (entry) {
              let newTags = entry.tags || [];
              if (isArchiving) newTags.push('status:archived');
              else newTags = newTags.filter((t: string) => t !== 'status:archived');
              await supabase.from('journal_entries').update({ tags: newTags }).eq('id', circleId);
          }
      } else {
          const { data: existingMeta } = await supabase
            .from('journal_entries')
            .select('id, tags')
            .eq('user_id', currentUser.id)
            .contains('tags', ['system_circle_metadata', `circle:${circleId}`])
            .limit(1)
            .maybeSingle();

          if (existingMeta) {
              let newTags = existingMeta.tags || [];
              if (isArchiving) newTags.push('status:archived');
              else newTags = newTags.filter((t: string) => t !== 'status:archived');
              await supabase.from('journal_entries').update({ tags: newTags }).eq('id', existingMeta.id);
          } else {
              await supabase.from('journal_entries').insert([{
                  user_id: currentUser.id,
                  type: 'Milestone',
                  tags: ['system_circle_metadata', `circle:${circleId}`, ...(isArchiving ? ['status:archived'] : [])],
                  is_shared: true,
                  date: new Date().toISOString()
              }]);
          }
      }

      setUser(prev => ({
          ...prev,
          circles: prev.circles.map(c => c.id === circleId ? { ...c, status: newStatus } : c)
      }));
      showNotification(isArchiving ? T.circleArchived : T.circleRestored, 'success');
  };

  const handleAcceptInvite = async (connectionId: string) => {
      setPendingInvites(prev => prev.filter(i => i.id !== connectionId));
      try {
          const { error } = await supabase
              .from('partner_connections')
              .update({ status: 'connected' })
              .eq('id', connectionId);
          if (error) throw error;
          showNotification(T.inviteAccepted, 'success');
          const user = await signedIn();
          if (user) loadUserData(user);
      } catch (error) {
          showNotification(T.acceptFailed, 'error');
          const user = await signedIn();
          if (user) loadUserData(user);
      }
  };

  const handleDeclineInvite = async (connectionId: string) => {
      setPendingInvites(prev => prev.filter(i => i.id !== connectionId));
      try {
          await supabase.from('partner_connections').delete().eq('id', connectionId);
          showNotification(T.inviteDeclined, 'success');
      } catch (error) {
          showNotification(T.declineFailed, 'error');
      }
  };

  const handleCompose = (prompt?: string) => {
      setComposePrompt(prompt);
      setIsComposeOpen(true);
  };

  // Saves what they ticked on the photo story: entries (each a pin on the map) and dates for Bella. The photos
  // themselves never reach this function; only captions, days and rounded coordinates do.
  const savePhotoStory = async (plan: { entries: any[]; occasions: any[] }): Promise<number> => {
    const currentUser = await signedIn();
    if (!currentUser) return 0;
    let saved = 0;
    if (plan.entries.length) {
      const rows = plan.entries.map(r => ({ ...r, user_id: currentUser.id }));
      const { data, error } = await supabase.from('journal_entries').insert(rows).select('id, created_at, date, content, lat, lng, is_shared, tags');
      if (error) { console.error('Saving from photos', error); return 0; }
      const added: JournalEntry[] = (data ?? []).map((d: any) => ({
        id: d.id, userId: currentUser.id, authorName: user.name, authorAvatar: user.avatar, content: d.content || '',
        timestamp: new Date(d.date || d.created_at), type: EntryType.Freeform, isPrivate: !d.is_shared,
        circleId: user.activeCircleId, likes: 0, isLiked: false,
        lat: typeof d.lat === 'number' ? d.lat : undefined, lng: typeof d.lng === 'number' ? d.lng : undefined,
      }));
      saved += added.length;
      setEntries(prev => [...added, ...prev]);
    }
    // One at a time, so a date already saved (same label and day) is simply skipped
    for (const o of plan.occasions) {
      const { error } = await supabase.from('occasions').insert({ ...o, user_id: currentUser.id });
      if (!error) saved++;
    }
    trackEvent('photo_story_saved', { entries: plan.entries.length, occasions: plan.occasions.length });
    return saved;
  };

  // Saves a "How we met" chapter: the entry with the person's own words, the day they matched for Bella, and any line
  // that may be the partner's words as a pending approval. Which app it was is only in the entry's tags, and only when
  // they chose to name it; it is never sent to analytics.
  const saveHowWeMet = async (rows: import('./lib/datingImport').ChapterRows): Promise<boolean> => {
    const currentUser = await signedIn();
    if (!currentUser) return false;
    const { data, error } = await supabase.from('journal_entries').insert([{ ...rows.entry, user_id: currentUser.id }]).select('id, created_at, date, content, is_shared, tags').single();
    if (error || !data) { console.error('Saving how we met', error); return false; }
    setEntries(prev => [{
      id: data.id, userId: currentUser.id, authorName: user.name, authorAvatar: user.avatar, content: data.content || '',
      timestamp: new Date(data.date || data.created_at), type: EntryType.Milestone, prompt: rows.entry.title, isPrivate: !data.is_shared,
      circleId: user.activeCircleId === 'constellation' ? 'c1' : user.activeCircleId, likes: 0, isLiked: false,
    }, ...prev]);
    if (rows.occasion) await supabase.from('occasions').insert({ ...rows.occasion, user_id: currentUser.id });
    if (rows.pending) {
      const { addApproval } = await import('./services/storyApprovals');
      await addApproval({ ...rows.pending, owner_id: currentUser.id }, partnerId);
      setApprovalsKey(k => k + 1);
    }
    trackEvent('how_we_met_saved', { lines: rows.entry.content.split('\n\n').length - 1, pending: rows.pending ? rows.pending.lines.length : 0 });
    return true;
  };

  /** Day 1 of the two of you, kept with your other dates (src/pages/Profile.tsx) and remembered each year. Whoever says it last is right: it goes in as the newest. */
  /** The dates and what goes with them, in the one entry the two of them share */
  const writeFacts = async (id: string, factsText: string): Promise<boolean> => {
    const circle = user.activeCircleId === 'constellation' ? 'c1' : user.activeCircleId, { data: old } = await supabase.from('journal_entries').select('id').eq('user_id', id).contains('tags', ['system_facts']);
    const { error } = await supabase.from('journal_entries').insert({ user_id: id, content: factsText, type: 'Milestone', tags: ['system_facts', `circle:${circle}`], is_shared: true, date: new Date().toISOString() });
    if (error) { console.error('Saving the dates', error); return false; }
    if (old?.length) await supabase.from('journal_entries').delete().in('id', old.map(x => x.id));
    setUser(prev => ({ ...prev, relationshipFacts: factsText })); return true;
  };
  /** Who's coming to dinner on day 999,999: from now on the two of them have the same list, and it stays (docs/day.md) */
  const saveDinner = async (t: { id: string; owner: string; key: string }) => { const u = await signedIn(); if (!u) return; await writeFacts(u.id, withDinner(user.relationshipFacts, t)); await day.keep(t.id, t.owner, true); trackEvent('day_table_kept'); };
  const saveDayOne = async (one: Date | null, met: string | null = null): Promise<boolean> => {
    const currentUser = await signedIn();
    if (!currentUser) return false;
    if (!(await writeFacts(currentUser.id, withDayOne(user.relationshipFacts, one, met)))) return false;
    if (!one) return true;
    await supabase.from('occasions').delete().eq('user_id', currentUser.id).eq('source_message', 'day one');
    await supabase.from('occasions').insert({ user_id: currentUser.id, kind: 'first_met', label: T.dayWeMet, month: one.getMonth() + 1, day: one.getDate(), year: one.getFullYear(), repeats_yearly: true, source: 'app', source_message: 'day one' });
    trackEvent('day_one_saved');
    return true;
  };

  const handleAddEntry = async (content: string, mood: Mood | undefined, type: EntryType, prompt?: string, isPrivate?: boolean, audioUrl?: string, mediaUrl?: string, where?: { lat: number; lng: number } | null): Promise<boolean> => {
    const currentUser = await signedIn();
    if (!currentUser) return false;

    // Store storage references (never links that expire); resolve them for display
    const links = await resolveMedia([audioUrl, mediaUrl]);
    const showAudio = audioUrl ? links.get(audioUrl) ?? (audioUrl.startsWith('sb://') ? undefined : audioUrl) : undefined;
    const showPhoto = mediaUrl ? links.get(mediaUrl) ?? (mediaUrl.startsWith('sb://') ? undefined : mediaUrl) : undefined;

    const { data, error } = await supabase.from('journal_entries').insert([{
        user_id: currentUser.id,
        content,
        type,
        mood,
        title: prompt,
        is_shared: !isPrivate,
        audio_url: audioUrl ?? null,
        photo_url: mediaUrl ?? null,
        ...(where ? { lat: where.lat, lng: where.lng } : {}),
        date: new Date().toISOString(),
        tags: [`circle:${user.activeCircleId}`] 
    }]).select().single();

    if (data && !error) {
         trackEvent('journal_entry_created', { type, mood });
         const newEntry: JournalEntry = {
            id: data.id,
            userId: currentUser.id,
            authorName: user.name,
            authorAvatar: user.avatar,
            content,
            timestamp: new Date(data.created_at),
            type,
            mood,
            prompt,
            isPrivate: isPrivate || false,
            circleId: user.activeCircleId, 
            likes: 0,
            isLiked: false,
            lat: where?.lat, lng: where?.lng,
            audioUrl: showAudio,
            mediaUrl: showPhoto
        };
        setEntries(prev => {
            const next = [newEntry, ...prev];
            setStreak(streakFor(next, currentUser.id));
            return next;
        });
        setComposePrompt(undefined);
        // From the plus it's shown hanging (src/pages/Journal.tsx), which says it better
        if (!isComposeOpen) showNotification(T.memoryCaptured, 'success');
        // Belluh may have something to add. Quietly skipped if it doesn't, or if the agent isn't deployed.
        belluhAgent.react(data.id).then(res => {
          if (!res?.message?.body) return;
          // On Home it appears right under the entry; elsewhere, as a small card
          window.dispatchEvent(new CustomEvent('belluh:entry-reply', { detail: res.message }));
          if (currentTabRef.current !== 'ai-coach' && currentTabRef.current !== 'timeline') setBelluhReply(res.message.body);
        });
        return true;
    }
    showNotification(T.saveFailed, 'error');
    return false;
  };

  /** The two halves they put together, as a page of their story: right away, or once there's an account to put it in */
  const putHalf = async () => { const { keepPage } = await import('./lib/half/story'); if (await keepPage((text, photo) => handleAddEntry(text, undefined, EntryType.Photo, undefined, false, undefined, photo)) === false) showNotification(T.saveFailed, 'error'); };
  const halfHeld = useRef(false);
  useEffect(() => { if (isAuthenticated && !isOnboarding && user.id && !halfHeld.current && heldPage()) { halfHeld.current = true; void putHalf(); } }, [isAuthenticated, isOnboarding, user.id]);

  /** The two drawings from a link, by the door of their museum; and the way in for the other one, behind that same link (docs/draw-me.md) */
  const putPair = async () => { const r = await hangHeld(dateKey(new Date()), { solo: !hasPartner, invite: () => makeInviteLink(lang, country) }); if (!r) return; window.dispatchEvent(new Event('belluh:refresh')); if (r.token && r.token !== answeredInvite.current) setInviteOffer({ token: r.token, name: r.name }); };
  useEffect(() => { if (isAuthenticated && !isOnboarding && !isLoading && partnerKnown && user.id && heldPair()) void putPair(); }, [isAuthenticated, isOnboarding, isLoading, partnerKnown, user.id]);
  /** What the two of them said on a link before there was a Belluh to keep it in, and the way in for the other one (docs/dont-say-it.md) */
  const putWords = async () => { const r = await bringHeld({ solo: !hasPartner, invite: () => makeInviteLink(lang, country) }); if (!r) return; window.dispatchEvent(new Event('belluh:refresh')); if (r.token && r.token !== answeredInvite.current) setInviteOffer({ token: r.token, name: r.name }); };
  useEffect(() => { if (isAuthenticated && !isOnboarding && !isLoading && partnerKnown && user.id && heldWords()) void putWords(); }, [isAuthenticated, isOnboarding, isLoading, partnerKnown, user.id]);
  // Playing by themselves when the other one comes in: from here on it's between the two of them
  useEffect(() => { if (hasPartner && wordOpen) { setWordOpen(false); setWordNow(true); } }, [hasPartner, wordOpen]);
  // They come in while this is open: at home with them at once, without anybody reloading anything
  useEffect(() => {
    if (!isAuthenticated || isOnboarding || isLoading || !partnerKnown || hasPartner || !user.id) return; let off = false, t = 0; const began = Date.now(), id = user.id;
    const look = async () => {
      clearTimeout(t); if (off || document.hidden) return; const { data } = await supabase.from('partner_connections').select('id').eq('status', 'connected').or(`user_id.eq.${id},partner_id.eq.${id}`).limit(1); if (off) return;
      if (data?.length) { const u = await signedIn(); if (u && !off) { trackEvent('partner_came_in'); void loadUserData(u); } return; } t = window.setTimeout(look, Math.min(5000 + (Date.now() - began) / 12, 60_000));
    };
    t = window.setTimeout(look, 5000); const back = () => { if (!document.hidden) void look(); }; document.addEventListener('visibilitychange', back); return () => { off = true; clearTimeout(t); document.removeEventListener('visibilitychange', back); };
  }, [isAuthenticated, isOnboarding, isLoading, partnerKnown, hasPartner, user.id]);
  /** Whose museum the open chapter is: the two of a couple, or somebody who's still waiting for the other one */
  const museumOf = useMemo<{ me: One; them: One | null; theirName: string } | null>(() => {
    const c = user.circles.find(x => x.id === user.activeCircleId), me: One = { id: user.id, name: user.name.split(' ')[0], color: user.color ?? null }; if (!c || !user.id) return null;
    if (c.type !== CircleType.Couple) return c.id === 'c1' && !hasPartner ? { me, them: null, theirName: (user.partnerName ?? '').split(' ')[0] } : null;
    const id = c.members.find(m => m !== user.id), p = c.memberProfiles?.find(m => m.id === id); return id ? { me, them: { id, name: (p?.name || user.partnerName || T.partner).split(' ')[0], color: id === partnerId ? user.partnerColor ?? null : null }, theirName: (p?.name ?? '').split(' ')[0] } : null;
  }, [user.circles, user.activeCircleId, user.id, user.name, user.color, user.partnerName, user.partnerColor, hasPartner, partnerId, T]);

  const handleUpdateEntry = async (entryId: string, newContent: string) => {
    const { error } = await supabase.from('journal_entries').update({ content: newContent }).eq('id', entryId);
    if (!error) {
        setEntries(prev => prev.map(e => e.id === entryId ? { ...e, content: newContent } : e));
        showNotification(T.entryUpdated, 'success');
    }
  };

  const handleDeleteEntry = async (entryId: string) => {
      const { error } = await supabase.from('journal_entries').delete().eq('id', entryId);
      if (!error) {
        setEntries(prev => prev.filter(e => e.id !== entryId));
        showNotification(T.entryDeleted, 'success');
      }
  };

  const handleLikeEntry = async (entryId: string) => {
    const entry = entries.find(e => e.id === entryId);
    if (!entry) return;
    const newLikedState = !entry.isLiked;
    
    setEntries(prevEntries => prevEntries.map(e => {
      if (e.id === entryId) {
        return { ...e, isLiked: newLikedState, likes: (e.likes || 0) + (newLikedState ? 1 : -1) };
      }
      return e;
    }));

    await supabase.from('journal_entries').update({ is_favorite: newLikedState }).eq('id', entryId);
  };

  const handleCircleChange = (circleId: string) => setUser({...user, activeCircleId: circleId});

  // --- Rendering ---
  // A shared guide (belluh.com/g/<link>) opens for anyone, signed in or not
  if (guideSlug) return <React.Suspense fallback={<div className="min-h-screen bg-[#fdf0e9]" />}><GuidePage slug={guideSlug} /></React.Suspense>;
  if (dealt) return (
    <>
      <Onboarding key="start" onComplete={finishStart} me={isAuthenticated ? null : keptTwo()?.me ?? null} fresh={{ onBack: () => (window.history.state?.from === 'site' ? window.history.back() : setAuthView(lastPublicView.current)), onLogin: () => setAuthMode('login'), onLegal: type => setLegalModalOpen(type), onLast: startEarly }} />
      {legalModalOpen && <LegalModal type={legalModalOpen} onClose={() => setLegalModalOpen(null)} />}
    </>
  );
  if (lettingIn) return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-7 px-6 text-center" style={{ background: ground('rose') }} role="status" data-testid="joining">
      <BelluhOrb size={112} thinking /><p className="font-display text-[clamp(2.6rem,12vw,4.4rem)] leading-[1] text-slate-900 [text-wrap:balance]">{openedInvite?.from || keptTwo()?.them ? f(O.two, { name: openedInvite?.from || keptTwo()!.them }) : O.twoNoName}</p>
    </div>
  );
  if (isLoading) return <div className="min-h-screen bg-[#fcfcfc] flex flex-col items-center justify-center gap-5" role="status" aria-label={T.opening}><DragonflyMark size={64} rippleOnMount={false} className="animate-pulse" />{opening && <p className="text-sm text-slate-400">{T.opening}</p>}</div>;
  if (showAdmin && isUserAdmin) return <AdminMetrics onBack={() => setShowAdmin(false)} />;

  if (authView === 'legal' && legal) {
      return (
        <React.Suspense fallback={<div className="min-h-screen bg-[#fffefd]" />}>
          <LegalPage key={legal} doc={legal} onGetStarted={() => { setAuthMode('signup'); setAuthView('auth'); }} onLogin={() => { setAuthMode('login'); setAuthView('auth'); }} onShowLegal={(type) => go(type === 'tos' ? '/terms' : '/privacy')} />
        </React.Suspense>
      );
  }
  if (authView === 'faq' || authView === 'press') {
      const Page = authView === 'faq' ? HelpCenter : PressPage;
      return (
        <React.Suspense fallback={<div className="min-h-screen bg-[#fffefd]" />}>
          <Page onGetStarted={() => { setAuthMode('signup'); setAuthView('auth'); }} onLogin={() => { setAuthMode('login'); setAuthView('auth'); }} onShowLegal={(type) => go(type === 'tos' ? '/terms' : '/privacy')} />
        </React.Suspense>
      );
  }
  if (authView === 'notfound') {
      return (
        <>
          <React.Suspense fallback={<div className="min-h-screen bg-[#fffefd]" />}>
            <NotFoundPage onGetStarted={() => { setAuthMode('signup'); setAuthView('auth'); }} onLogin={() => { setAuthMode('login'); setAuthView('auth'); }} onShowLegal={(type) => setLegalModalOpen(type)} />
          </React.Suspense>
          {legalModalOpen && <LegalModal type={legalModalOpen} onClose={() => setLegalModalOpen(null)} />}
        </>
      );
  }
  // The company pages are for everyone, signed in or not
  if (authView === 'resource' && resource) {
      return (
        <>
          <React.Suspense fallback={<div className="min-h-screen bg-[#fffefd]" />}>
            <ResourcePage key={resource} slug={resource} onGetStarted={() => { setAuthMode('signup'); setAuthView('auth'); }} onLogin={() => { setAuthMode('login'); setAuthView('auth'); }} onShowLegal={(type) => setLegalModalOpen(type)} />
          </React.Suspense>
          {legalModalOpen && <LegalModal type={legalModalOpen} onClose={() => setLegalModalOpen(null)} />}
        </>
      );
  }
  if (authView === 'mission' || authView === 'impact' || authView === 'research' || authView === 'inside') {
      const Page = { mission: MissionPage, impact: ImpactPage, research: ResearchPage, inside: InsidePage }[authView] as React.ComponentType<any>;
      return (
        <>
          <React.Suspense fallback={<div className="min-h-screen bg-[#fffefd]" />}>
            <Page onGetStarted={() => { setAuthMode('signup'); setAuthView('auth'); }} onLogin={() => { setAuthMode('login'); setAuthView('auth'); }} onShowLegal={(type: 'tos' | 'privacy') => setLegalModalOpen(type)} onGoToAbout={() => setAuthView('about')} />
          </React.Suspense>
          {legalModalOpen && <LegalModal type={legalModalOpen} onClose={() => setLegalModalOpen(null)} />}
        </>
      );
  }

  if (leaving) return <div className="min-h-screen bg-[#fcfcfc]" />;
  if (!isAuthenticated) {
      if (authView === 'landing') {
          return (
              <>
                <LandingPage 
                    onGetStarted={() => { setAuthMode('signup'); setAuthView('auth'); }} 
                    onLogin={() => { setAuthMode('login'); setAuthView('auth'); }} 
                    onTry={() => window.location.assign('/try')}
                />
                {legalModalOpen && <LegalModal type={legalModalOpen} onClose={() => setLegalModalOpen(null)} />}
                {notification && <Toast message={notification.message} type={notification.type} onClose={() => setNotification(null)} />}
              </>
          );
      }
      
      if (authView === 'about') {
          return (
            <>
            <About 
                onBack={() => setAuthView('landing')} 
                onGetStarted={() => { setAuthMode('signup'); setAuthView('auth'); }} 
                onLogin={() => { setAuthMode('login'); setAuthView('auth'); }} 
                onShowLegal={(type) => setLegalModalOpen(type)}
                onGoToCareers={() => setAuthView('careers')}
            />
            {legalModalOpen && <LegalModal type={legalModalOpen} onClose={() => setLegalModalOpen(null)} />}
            </>
          );
      }

      if (authView === 'careers') {
          return (
            <>
            <Careers 
                onBack={() => setAuthView('landing')} 
                onGetStarted={() => { setAuthMode('signup'); setAuthView('auth'); }} 
                onLogin={() => { setAuthMode('login'); setAuthView('auth'); }} 
                onShowLegal={(type) => setLegalModalOpen(type)}
                onGoToAbout={() => setAuthView('about')}
            />
            {legalModalOpen && <LegalModal type={legalModalOpen} onClose={() => setLegalModalOpen(null)} />}
            </>
          );
      }

      if (authView === 'acquisition') {
          return <Acquisition />;
      }
      
      if (authView === 'report') {
          return <Report />;
      }

      // 'auth' view
      return (
        <>
            <Auth 
                initialView={authMode}
                // From a public page, Back is the browser's own: the same page, where they left it
                onBack={() => (window.history.state?.from === 'site' ? window.history.back() : setAuthView(lastPublicView.current))}
                onLogin={handleLogin} 
                onShowLegal={(type) => setLegalModalOpen(type)} 
                onShowToast={showNotification} 
            />
            {legalModalOpen && <LegalModal type={legalModalOpen} onClose={() => setLegalModalOpen(null)} />}
            {notification && <Toast message={notification.message} type={notification.type} onClose={() => setNotification(null)} />}
        </>
      );
  }

  // Shown over any screen, including onboarding, so someone who signs up from a link is asked right away
  const inviteModal = inviteOffer ? (
        <div className="fixed inset-0 z-[150] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-white rounded-[2rem] max-w-sm w-full p-8 text-center shadow-2xl animate-scale-in">
            <div className="w-fit mx-auto mb-5 text-[#9bbecb]" aria-hidden="true"><Sparkles size={30} strokeWidth={1.5} /></div>
            <h2 className="font-serif text-2xl text-slate-900 mb-3">{f(T.inviteTitle, { name: inviteOffer.name })}</h2>
            <p className="text-sm text-slate-500 leading-relaxed mb-7">{T.inviteBody}</p>
            <button disabled={inviteBusy} onClick={() => answerInvite(true)} className="w-full py-4 rounded-full bg-[#f0addd] text-white font-bold hover:bg-[#e57ec3] disabled:opacity-60">{T.connect}</button>
            <button disabled={inviteBusy} onClick={() => answerInvite(false)} className="w-full py-3 mt-2 text-sm font-bold text-slate-400 hover:text-slate-700">{T.notNow}</button>
          </div>
        </div>
      ) : null;

  // After a password reset link: choose the new one
  const recoveryModal = recovering ? (
        <div className="fixed inset-0 z-[160] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
          <form className="bg-white rounded-[2rem] max-w-sm w-full p-8 shadow-2xl animate-scale-in" onSubmit={async e => {
              e.preventDefault();
              const ok = newPassword.length >= 8 && /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword) && /[0-9]/.test(newPassword);
              if (!ok) { showNotification(T.passwordRule, 'error'); return; }
              const { error } = await supabase.auth.updateUser({ password: newPassword });
              if (error) { showNotification(error.message, 'error'); return; }
              setRecovering(false); setNewPassword(''); showNotification(T.passwordUpdated, 'success');
          }}>
            <h2 className="font-serif text-2xl text-slate-900">{recovering === 'first' ? O.pass : T.newPasswordTitle}</h2>
            <p className="mt-2 text-sm text-slate-500">{recovering === 'first' ? `${O.passWhy} ` : ''}{T.passwordHint}</p>
            <input type="password" autoComplete="new-password" autoFocus value={newPassword} onChange={e => setNewPassword(e.target.value)} aria-label={T.newPasswordLabel} className="mt-6 w-full bg-white border border-slate-200 rounded-2xl px-4 py-3.5 text-[16px] focus:outline-none focus:ring-4 focus:ring-[#CDE9F2]/70 focus:border-[#9bbecb]" />
            <button type="submit" className="mt-5 w-full h-12 rounded-full bg-slate-900 text-white font-bold text-sm hover:bg-black">{T.savePassword}</button>
            <button type="button" onClick={() => setRecovering(false)} className="mt-2 w-full h-10 text-sm font-semibold text-slate-400 hover:text-slate-700">{T.notNow}</button>
          </form>
        </div>
      ) : null;

  if (isOnboarding) return <>{inviteModal}{recoveryModal}{notification && <Toast message={notification.message} type={notification.type} onClose={() => setNotification(null)} />}<Onboarding onComplete={handleOnboardingComplete} partnerName={user.partnerName || inviteOffer?.name || null} me={user.name === T.user ? null : user.name} /></>;
  // Home is the invite until a partner joins (Bella stays reachable, to plan a surprise for them)
  // Today is for the two of you as you are now, whichever chapter Our story is open at
  const todayCircle = user.circles.find(c => c.id === user.activeCircleId && c.status === CircleStatus.Active && c.type !== CircleType.Custom)?.id ?? 'c1';
  const inviteFirst = isAuthenticated && partnerKnown && !hasPartner && !lookAround && currentTab !== 'ai-coach' && !belluhSheet;

  return (
    <div data-app className={`bg-paper min-h-screen text-slate-800 font-sans selection:bg-belluh-100 selection:text-belluh-900 overflow-x-hidden animate-fade-in ${inviteFirst ? '' : 'lg:pl-[var(--sidebar-w,16rem)] lg:transition-[padding] lg:duration-300'}`}>
      {inviteFirst && <InviteFirst openKiss={openedTab === 'kiss'} color={user.color} onWord={() => setWordOpen(true)} onDraw={() => setDrawOpen(true)} guest={guest} fresh={isNew} me={{ id: user.id, name: user.name, avatar: user.avatar }} onWrite={p => handleCompose(p)} partnerName={user.partnerName || null} facts={user.relationshipFacts} onHowWeMet={() => setHowWeMetOpen(true)} onPhotos={() => setPhotosOpen(true)} onHalf={() => setHalfOpen({ link: null })} pendingInvites={pendingInvites} onAcceptInvite={handleAcceptInvite} onDeclineInvite={handleDeclineInvite}
        onAskBella={() => { trackEvent('invite_first_bella'); setCurrentTab('ai-coach'); }}
        onLookAround={() => { trackEvent('invite_first_look_around'); try { sessionStorage.setItem('belluh_look_around', '1'); } catch { /* private mode */ } setLookAround(true); }} />}
      {!inviteFirst && currentTab === 'today' && <Today key={user.id} guest={guest} entries={entries.filter(e => e.circleId === todayCircle)} me={{ id: user.id, name: user.name, avatar: user.avatar }} them={hasPartner ? { name: user.partnerName || T.partner, avatar: user.partnerAvatar || faceOf(null, user.partnerName, false) } : null} partnerName={user.partnerName}
        themId={partnerId} draw={openedTab === 'draw'} word={wordNow || openedTab === 'word'} kiss={openedTab === 'kiss' ? (openedFar ? 'far' : true) : false} colors={{ mine: user.color ?? null, theirs: user.partnerColor ?? null, picked: !!user.partnerPicked }} onColor={handleColor} facts={user.relationshipFacts} onDayOne={saveDayOne} onDinner={t => void saveDinner(t)} onAsk={askBelluh} onLike={handleLikeEntry} onCompose={handleCompose} onOpenBella={() => askBelluh('')} onStory={id => { setStoryAt(id ?? null); setCurrentTab('timeline'); if (!id) window.scrollTo({ top: 0 }); }} onPhotos={() => setPhotosOpen(true)} onHowWeMet={() => setHowWeMetOpen(true)} onHalf={link => setHalfOpen({ link: link ?? null })} say={showNotification}
        reply={belluhReply} onReply={talk => { setBelluhReply(null); if (talk) askBelluh(''); }}
        approvals={<React.Suspense fallback={null}><StoryApprovals key={approvalsKey} me={user.id} partnerId={partnerId} partnerName={user.partnerName} onChanged={() => { supabase.auth.getUser().then(({ data: { user: u } }) => { if (u) loadUserData(u); }); }} /></React.Suspense>} />}
      {!inviteFirst && currentTab === 'timeline' && <Timeline entries={entries.filter(e => user.activeCircleId === 'constellation' || e.circleId === user.activeCircleId)} currentUserId={user.id} partnerName={user.partnerName} avatars={hasPartner ? [user.avatar, user.partnerAvatar || faceOf(null, user.partnerName, false)] : [user.avatar]} activeCircleId={user.activeCircleId} circles={user.circles} onCircleChange={handleCircleChange} onLikeEntry={handleLikeEntry} onCompose={handleCompose} onDeleteEntry={handleDeleteEntry} onUpdateEntry={handleUpdateEntry} onAskBelluh={askBelluh} onOpenBelluh={() => askBelluh('')} onPhotos={() => setPhotosOpen(true)} onHowWeMet={() => setHowWeMetOpen(true)} onMap={() => setCurrentTab('map')} onAfterglow={() => setCurrentTab('afterglow')} at={storyAt} facts={user.relationshipFacts} museum={museumOf} drawNow={drawNow} onDrawn={() => setDrawNow(0)} onDrawThem={() => setDrawOpen(true)} />}
      {!inviteFirst && currentTab === 'map' && <React.Suspense fallback={<div className="fixed inset-0 bg-[#fbe3f1]" />}><LoveMap entries={readableEntries.filter(e => user.activeCircleId === 'constellation' || e.circleId === user.activeCircleId)} currentUserId={user.id} myName={user.name} onPhotos={() => setPhotosOpen(true)} /></React.Suspense>}
      {currentTab === 'ai-coach' && <AICoach insights={MOCK_INSIGHTS} entryTexts={readableEntries.map(e => e.content)} storyFrom={storyFrom} userName={user.name} initialMessage={belluhAsk} onInitialMessageSent={() => setBelluhAsk(null)} onCompose={(prompt) => handleCompose(prompt)} initialSpace={hasPartner ? tabSpace : undefined} />}
      {belluhSheet && (
        <div className="fixed inset-0 z-[70] bg-paper animate-slide-up" role="dialog" aria-label="Bella">
          <AICoach insights={MOCK_INSIGHTS} entryTexts={readableEntries.map(e => e.content)} storyFrom={storyFrom} userName={user.name} initialMessage={belluhAsk} onInitialMessageSent={() => setBelluhAsk(null)} onCompose={(prompt) => { setBelluhSheet(false); handleCompose(prompt); }} initialSpace="me" inSheet startMediating={belluhMediate} onClose={() => { setBelluhSheet(false); setBelluhMediate(false); }} />
        </div>
      )}
      {!inviteFirst && currentTab === 'afterglow' && <React.Suspense fallback={null}><PassportPage userName={user.name} partnerName={user.partnerName || null} hasPartner={hasPartner} onHowWeMet={() => setHowWeMetOpen(true)} /></React.Suspense>}
      {!inviteFirst && currentTab === 'profile' && <Profile user={user} guest={guest} entries={readableEntries} streak={streak} onCircleChange={handleCircleChange} onCreateCircle={handleCreateCircle} onArchiveCircle={handleArchiveCircle} onRenameCircle={handleRenameCircle} onLogout={handleLogout} onUpdateUser={handleUpdateUser} onShowLegal={(type) => setLegalModalOpen(type)} onViewArtifact={(type) => setArtifactModalOpen(type)} onShowToast={showNotification} pendingInvites={pendingInvites} onAcceptInvite={handleAcceptInvite} onDeclineInvite={handleDeclineInvite} />}
      
      {notification && <Toast message={notification.message} type={notification.type} onClose={() => setNotification(null)} />}
      {inviteModal}
      {recoveryModal}
      {colorsOpen && <ColorSheet mine={user.color ?? null} theirs={user.partnerColor ?? null} name={user.partnerName || null} onPick={handleColor} onClose={() => setColorsOpen(false)} />}
      {keep && <KeepIt onClose={() => setKeep(null)} onKept={() => { setKeep(null); setGuest(false); showNotification(O.kept, 'success'); }} onLeave={keep === 'leaving' ? handleLogout : undefined} />}
      {belluhReply && currentTab !== 'ai-coach' && currentTab !== 'today' && !isComposeOpen && (
        <div className="fixed bottom-28 left-0 right-0 px-6 z-[55] flex justify-center animate-slide-up lg:bottom-8 lg:left-[var(--sidebar-w,16rem)]">
          <div className="max-w-[24rem] w-full bg-white rounded-[1.8rem] shadow-[0_24px_50px_-20px_rgba(15,23,42,0.35)] pl-5 pr-2 py-4 flex gap-3">
            <div className="shrink-0"><BelluhOrb size={26} /></div>
            <button className="text-left flex-1 min-w-0" onClick={() => { setBelluhReply(null); setCurrentTab('ai-coach'); }}>
              <p className="text-[14px] font-semibold text-slate-500">Bella</p>
              <p className="mt-0.5 text-[16px] leading-snug text-slate-900 line-clamp-3">{belluhReply}</p>
              <p className="text-[15px] font-semibold text-slate-900 mt-2">{T.reply}</p>
            </button>
            <button aria-label={T.dismiss} onClick={() => setBelluhReply(null)} className="h-11 w-11 -mt-2 flex items-center justify-center text-slate-500 hover:text-slate-900 self-start"><X size={18} /></button>
          </div>
        </div>
      )}
      {!inviteFirst && !isComposeOpen && !belluhSheet && currentTab !== 'ai-coach' && (
        <Saudade partnerName={user.partnerName || null} hasPartner={hasPartner} currentTab={currentTab} onGo={tab => setCurrentTab(tab)}
          onWrite={text => { setComposeText(text || undefined); handleCompose(); }} onFight={() => { setBelluhMediate(true); askBelluh(''); }} onAsk={askBelluh} />
      )}
      {!inviteFirst && <TabBar currentTab={currentTab} usTab={hasPartner} collapsed={sidebarCollapsed} onToggleCollapse={() => setSidebarCollapsed(c => !c)} badges={{ 'ai-coach': unreadNotes > 0 || newFromBelluh }} onTabChange={(tab) => { trackEvent('tab_changed', { tab }); if (tab === 'ai-coach') { setTabSpace(unreadNotes > 0 || newFromBelluh ? 'me' : 'us'); setUnreadNotes(0); setNewFromBelluh(false); setBelluhReply(null); } const onPassport = window.location.pathname.replace(/\/+$/, '') === '/passport'; if (tab === 'passport' && !onPassport) window.history.pushState({}, '', '/passport'); else if (tab !== 'passport' && onPassport) window.history.replaceState({}, '', '/'); setCurrentTab(tab); }} onCompose={() => handleCompose()} />}
      {isComposeOpen && <div className="fixed inset-0 z-[60] bg-paper animate-slide-up"><button onClick={() => setIsComposeOpen(false)} aria-label={T.close} className="absolute top-4 left-2 md:left-6 md:top-6 w-12 h-12 flex items-center justify-center text-slate-900 hover:opacity-60 z-50"><X size={24} /></button><Journal initialText={composeText} onAddEntry={handleAddEntry} onDone={() => setIsComposeOpen(false)} partnerName={user.partnerName || ''} initialPrompt={composePrompt} userName={user.name} partnerHasEntry={partnerHasEntry} who={museumOf} onDraw={museumOf?.them ? () => { setIsComposeOpen(false); setCurrentTab('timeline'); setDrawNow(n => n + 1); } : undefined} /></div>}
      
      {wordOpen && isAuthenticated && partnerKnown && !hasPartner && <React.Suspense fallback={<div className="fixed inset-0 z-[110] bg-[#0b0b0c]" />}><InOwn><WordAlone me={user.name.split(' ')[0]} them={(user.partnerName ?? '').split(' ')[0]} invite={() => makeInviteLink(lang, country)} onClose={() => { setWordOpen(false); window.dispatchEvent(new Event('belluh:refresh')); }} /></InOwn></React.Suspense>}
      {drawOpen && <React.Suspense fallback={<div className="fixed inset-0 z-[120] bg-[#fbd5ea]" />}><DrawMaker who={{ me: user.name.split(' ')[0], them: (user.partnerName ?? '').split(' ')[0] }} invite={() => makeInviteLink(lang, country)} onClose={() => { setDrawOpen(false); window.dispatchEvent(new Event('belluh:refresh')); }} onStart={() => { setDrawOpen(false); void putPair(); }} /></React.Suspense>}
      {settleId && isAuthenticated && !isLoading && <React.Suspense fallback={<div className="fixed inset-0 z-[128] bg-[#fde9a9]" />}><Settle key={settleId} id={settleId} name={user.partnerName?.trim().split(/\s+/)[0] || null} onClose={() => { setSettleId(null); window.dispatchEvent(new Event('belluh:refresh')); }}
        onAsk={t => { if (belluhSheet || currentTab === 'ai-coach') window.dispatchEvent(new CustomEvent('belluh:say', { detail: t })); else askBelluh(t); }} /></React.Suspense>}
      {askOpen && <React.Suspense fallback={<div className="fixed inset-0 z-[120] bg-[#cfe9f3]" />}><AskMaker onClose={() => setAskOpen(false)} onStart={() => setAskOpen(false)} /></React.Suspense>}
      {halfOpen && <React.Suspense fallback={<div className="fixed inset-0 z-[120] bg-[linear-gradient(90deg,#9bbecb_50%,#f0addd_50%)]" />}><HalfMaker link={halfOpen.link} me={user.name.split(' ')[0]} onClose={() => { setHalfOpen(null); window.dispatchEvent(new Event('belluh:refresh')); }} onStory={() => { setHalfOpen(null); void putHalf(); }} /></React.Suspense>}
      {howWeMetOpen && <React.Suspense fallback={null}><HowWeMet userId={user.id} circleId={user.activeCircleId === 'constellation' ? 'c1' : user.activeCircleId} partnerName={user.partnerName} onClose={() => setHowWeMetOpen(false)} onSave={saveHowWeMet} /></React.Suspense>}
      {photosOpen && <React.Suspense fallback={null}><PhotoStory userId={user.id} circleId={user.activeCircleId === 'constellation' ? 'c1' : user.activeCircleId} partnerName={user.partnerName} onClose={() => setPhotosOpen(false)} onSave={savePhotoStory} onOpenMap={() => setCurrentTab('map')} /></React.Suspense>}

      {legalModalOpen && <LegalModal type={legalModalOpen} onClose={() => setLegalModalOpen(null)} />}
      
      {artifactModalOpen && <ArtifactModal type={artifactModalOpen} onClose={() => setArtifactModalOpen(null)} entries={readableEntries} currentUserId={user.id} userName={user.name} partnerName={user.partnerName || T.partner} />}
    </div>
  );
};

export default App;