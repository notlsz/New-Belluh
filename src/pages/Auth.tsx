import { avatarFor } from '../lib/avatar';
import React, { useState, useEffect } from 'react';
import { ArrowLeft, Eye, EyeOff, Check } from 'lucide-react';
import BelluhOrb from '../components/BelluhOrb';
import BelluhSpeech from '../components/BelluhSpeech';
import { belluh } from '../lib/belluhPresence';
import { supabase } from '../lib/supabaseClient';
import { useI18n, useUi } from '../i18n';
import authStrings from '../i18n/ui/auth';
import hero from '../i18n/ui/hero';
import deckUi from '../i18n/ui/deck';
import DragonflyMark from '../components/DragonflyMark';
import FirstPhoto from '../components/FirstPhoto';
import { Art } from '../components/deck/faces';
import Fit from '../components/deck/Fit';
import { dayNumber, localDate, TONES } from '../lib/deck';
import { peekDayOne } from '../lib/dayOne';
import { keptTwo } from '../lib/two';
import { widest } from '../lib/ems';
import { backWithInvite, heldInvite, inviteIn } from '../lib/invite';
import { giftIn, heldGift } from '../lib/gift';
import { isNative } from '../lib/native/platform';

// Google and the links in emails come back only to addresses Belluh's sign-in accepts: belluh.com, and its home while that
// is being moved (.github/workflows/supabase-deploy.yml adds it). On any other one, like a preview, Google would drop
// people off elsewhere, so only email and password are offered there.
const homeAddress = () => isNative() || /^((www\.)?belluh\.com|belluh\.placetta\.pages\.dev|localhost|127\.0\.0\.1)$/.test(window.location.hostname);

/** A translated sentence with {slots} filled by links or styled text, so word order stays the language's own. */
const withSlots = (s: string, slots: Record<string, React.ReactNode>) =>
  s.split(/(\{\w+\})/).map((part, i) => { const m = /^\{(\w+)\}$/.exec(part); return m && m[1] in slots ? <React.Fragment key={i}>{slots[m[1]]}</React.Fragment> : part; });

/** "At least 8 characters" after a comma, except where nouns or a script have no small letters */
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

interface AuthProps {
  onLogin: () => void;
  onShowLegal: (type: 'tos' | 'privacy') => void;
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
  initialView?: 'login' | 'signup';
  onBack?: () => void;
}

// Inline Google Logo for self-containment
const GoogleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.84z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

const Auth: React.FC<AuthProps> = ({ onLogin, onShowLegal, onShowToast, initialView = 'signup', onBack }) => {
  const T = useUi(authStrings), H = useUi(hero), K = useUi(deckUi);
  const { f, num, tag } = useI18n();
  const [one] = useState(peekDayOne);
  // Came from their partner's link: say so, and keep the invite with them through signing up
  const [invite] = useState(() => { const here = inviteIn(window.location.search), held = heldInvite(); return here ?? (held ? { token: held, from: '' } : null); });
  // Opened a gift, and wants to start their year: it's theirs as soon as they're in
  const [gift] = useState(() => giftIn(window.location.search) ?? heldGift());
  const [google] = useState(homeAddress);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(initialView === 'signup');
  // After signing up, until the email is confirmed: the address the link went to
  const [sentTo, setSentTo] = useState<string | null>(null);
  // Keep the address in step with the form (/signup or /login)
  useEffect(() => {
    const path = window.location.pathname;
    if ((path === '/login' || path === '/signup') && path !== (isSignUp ? '/signup' : '/login')) window.history.replaceState(window.history.state, '', (isSignUp ? '/signup' : '/login') + window.location.search);
  }, [isSignUp]);
  
  // Update state when initialView changes
  useEffect(() => {
      setIsSignUp(initialView === 'signup');
  }, [initialView]);
  
  // Requirement States
  const hasMinLength = password.length >= 8;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);

  const isPasswordValid = hasMinLength && hasLower && hasUpper && hasNumber;

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: backWithInvite(window.location.origin, invite) }
      });
      if (error) throw error;
    } catch (error: any) {
      onShowToast(error.message || T.toast.googleFailed, 'error');
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // One sign-in at a time: a second one while the first is still running (Enter pressed again, a double tap)
    // signs the first one out halfway, and the journal then loads as a logged-out visitor
    if (loading || !email || !password) return;
    
    if (isSignUp && !isPasswordValid) {
        onShowToast(T.toast.requirements, "error");
        return;
    }

    setLoading(true);
    const release = belluh.holdThinking();
    let stayBusy = false;

    try {
      if (isSignUp) {
        // The confirmation email may be opened in another browser (a mail app's own, a laptop), so the invite, and a gift,
        // go with the account as well as with the link
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: backWithInvite(window.location.origin, invite), ...(invite || gift ? { data: { ...(invite ? { pending_invite: invite.token } : {}), ...(gift ? { pending_gift: gift } : {}) } } : {}) },
        });
        
        if (error) throw error;
        
        // Supabase Security Pattern: If identities is empty, user exists but hidden.
        if (data.user && data.user.identities && data.user.identities.length === 0) {
            // You already have an account: log you in with what you just typed instead of stopping at "Create account"
            const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
            setIsSignUp(false);
            if (!loginError) { stayBusy = true; onLogin(); return; }
            onShowToast(T.toast.exists, "info");
            return;
        }
        
        // Successful Sign Up
        if (data.user && (!data.user.identities || data.user.identities.length > 0)) {
            // Signed straight in (no email check needed): go
            if (data.session) { onLogin(); return; }
            // Create basic profile
            await supabase.from('profiles').insert([
                { 
                  id: data.user.id, 
                  email: data.user.email, 
                  full_name: keptTwo()?.me ?? email.split('@')[0], 
                  avatar_url: avatarFor(data.user.email ?? data.user.id),
                  journal_streak: 0
                }
            ]);
            setSentTo(email);
        }
      } else {
        // Login Flow
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        // Signed in: keep showing that we're on it until the journal opens (this screen goes away then)
        stayBusy = true;
        onLogin();
      }
    } catch (error: any) {
      onShowToast(error.message || T.toast.authFailed, 'error');
    } finally {
      release();
      // If the journal hasn't opened within a few seconds, let them try again
      if (stayBusy) setTimeout(() => setLoading(false), 12000); else setLoading(false);
    }
  };

  const forgot = async () => {
    if (!email) { onShowToast(T.toast.emailFirst, 'info'); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    if (error) onShowToast(error.message, 'error');
    else onShowToast(f(T.toast.resetSent, { email }), 'success');
  };
  const resend = async () => {
    if (!sentTo) return;
    const { error } = await supabase.auth.resend({ type: 'signup', email: sentTo });
    onShowToast(error ? error.message : T.toast.sentAgain, error ? 'error' : 'success');
  };

  const type = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => { set(e.target.value); belluh.key(); };
  const line = sentTo ? T.bella.sent : isSignUp ? T.bella.signUp : T.bella.logIn;
  const field = 'w-full h-[3.6rem] text-ellipsis bg-white rounded-2xl px-5 text-[17px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900';
  // The page they came from, still beside the form: day 1 for someone starting, day 10,957 for someone coming back, and
  // their own day if they counted it on the front page
  const given = !!gift && !invite, day = isSignUp && !invite && !given ? dayNumber(localDate(one)) : 0, said = (n: number) => f(K.day, { n: num(n) }), old = !isSignUp && !sentTo;
  const bg = TONES[old ? 'lilac' : invite ? 'sky' : given ? 'butter' : 'rose'].bg, link = 'font-semibold text-slate-900 underline decoration-2 underline-offset-[5px] hover:opacity-65';
  const title = sentTo ? T.check.title : old ? T.welcomeBack : given ? T.giftTitle : day ? said(day) : !invite ? T.startStory : invite.from ? f(T.joinTitle, { name: invite.from }) : T.joinTitleNoName, wide = +widest([title]);
  const google_ = google && !sentTo && (
    <>
      <button type="button" onClick={handleGoogleLogin} disabled={loading} className="deck-btn w-full bg-white text-slate-900 hover:bg-slate-50 !flex items-center justify-center gap-3 disabled:opacity-70"><GoogleIcon /><span>{T.google}</span></button>
      <p className="my-3.5 text-center text-[15px] text-slate-700">{T.or}</p>
    </>
  );

  return (
    <div className="relative min-h-[100svh] lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,27.5rem)] lg:gap-14 xl:gap-20 lg:items-center px-5 lg:px-14 xl:px-[max(5rem,calc(50%-38.5rem))] pt-[4.9rem] lg:pt-[6rem] pb-8 lg:pb-12 overflow-hidden text-slate-900 transition-[background-color] duration-500" style={{ background: bg }}>
      <div className="absolute inset-x-0 top-0 h-[4.6rem] flex items-center justify-center">
        {onBack && <button type="button" onClick={onBack} aria-label={T.back} className="absolute left-2 lg:left-8 h-12 w-12 flex items-center justify-center text-slate-900 hover:opacity-65"><ArrowLeft size={24} /></button>}
        <span className="flex items-center gap-1.5"><DragonflyMark size={24} rippleOnMount={false} /><span className="font-display text-[24px] sm:text-[29px] leading-none">Belluh</span></span>
      </div>
      <div className="w-full max-w-[27rem] mx-auto">
        <h1 className="auth-title font-display [text-wrap:balance]" style={{ ['--ems' as any]: (wide > 8.6 ? wide * 0.6 : wide).toFixed(2) }}>{title}</h1>
        {sentTo ? (
          <div>
            <p className="mt-4 text-[17px] leading-[1.5] text-slate-800">{withSlots(T.check.body, { email: <span className="font-semibold text-slate-900 break-all">{sentTo}</span> })}</p>
            <button type="button" onClick={() => { setSentTo(null); setIsSignUp(false); setPassword(''); }} className="deck-btn w-full mt-8 bg-slate-900 text-white hover:bg-black">{T.check.confirmed}</button>
            <p className="mt-5 text-center text-[15.5px] text-slate-800">{T.check.nothingYet} <button type="button" onClick={resend} className={link}>{T.check.sendAgain}</button></p>
          </div>
        ) : (
          <>
            <p className="mt-3 text-[17px] leading-[1.45] text-slate-800 [text-wrap:balance] [word-break:auto-phrase]">{old ? T.pickUp : invite ? T.joinSub : given ? T.giftSub : T.freeToStart}</p>
            <div className="mt-6 lg:mt-7">
              {google_}
              <form onSubmit={handleSubmit} className="space-y-2.5">
                <label htmlFor="auth-email" className="sr-only">{T.email}</label>
                <input id="auth-email" type="email" autoComplete="email" value={email} onChange={type(setEmail)} placeholder={T.email} className={field} required />
                <label htmlFor="auth-password" className="sr-only">{T.password}</label>
                <div className="relative">
                  <input id="auth-password" type={showPassword ? 'text' : 'password'} autoComplete={isSignUp ? 'new-password' : 'current-password'} value={password} onChange={type(setPassword)} placeholder={isSignUp ? `${T.password}${/^(ja|zh)/.test(tag) ? '、' : ', '}${lower(T.newPasswordPlaceholder)}` : T.password} className={`${field} ${isSignUp ? 'pr-14' : 'pr-36'}`} required />
                  {!isSignUp && <button type="button" onClick={forgot} className="absolute right-[3.4rem] top-1/2 -translate-y-1/2 h-12 px-1.5 text-[15px] font-semibold text-slate-600 hover:text-slate-900">{T.forgot}</button>}
                  <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? T.hidePassword : T.showPassword} className="absolute right-1.5 top-1/2 -translate-y-1/2 h-12 w-12 flex items-center justify-center text-slate-500 hover:text-slate-900">{showPassword ? <EyeOff size={20} /> : <Eye size={20} />}</button>
                </div>
                {isSignUp && password && !isPasswordValid && (
                  <p className="px-1 pt-1 flex flex-wrap gap-x-4 gap-y-1 text-[14.5px]" aria-live="polite">{([[hasMinLength, T.req.length], [hasLower, T.req.lower], [hasUpper, T.req.upper], [hasNumber, T.req.number]] as [boolean, string][]).map(([met, text]) => <span key={text} className={`inline-flex items-center gap-1.5 ${met ? 'text-slate-900' : 'text-slate-600'}`}><Check size={15} className={met ? '' : 'opacity-25'} />{text}</span>)}</p>
                )}
                <button type="submit" disabled={loading} className="deck-btn w-full !mt-4 bg-slate-900 text-white hover:bg-black disabled:opacity-60">{loading ? (isSignUp ? T.creating : T.opening) : isSignUp ? T.createAccount : T.logIn}</button>
              </form>
              <p className="mt-5 text-center text-[16px] text-slate-800">{isSignUp ? T.haveAccount : T.newHere}{' '}<button type="button" onClick={() => setIsSignUp(!isSignUp)} className={link}>{isSignUp ? T.logIn : T.createAnAccount}</button></p>
              {isSignUp && (
                <p className="mt-6 text-center text-[13.5px] leading-relaxed text-slate-700 [text-wrap:balance]">
                  {withSlots(T.agree, {
                    terms: <button type="button" onClick={() => onShowLegal('tos')} className="underline underline-offset-2 hover:text-slate-900">{T.terms}</button>,
                    privacy: <button type="button" onClick={() => onShowLegal('privacy')} className="underline underline-offset-2 hover:text-slate-900">{T.privacy}</button>,
                  })}
                </p>
              )}
              <p className={`${isSignUp ? 'mt-2' : 'mt-6'} text-center text-[13.5px] leading-relaxed text-slate-700 [text-wrap:balance]`}>{T.encrypted}</p>
            </div>
          </>
        )}
      </div>
      {/* Beside the form on a laptop: the card, and Bella's word under it */}
      <div className="hidden lg:block" aria-hidden="true">
        <div className="relative h-[min(35rem,calc(100svh-14rem))]">
          <div key={`${old}-${!!sentTo}-${day}`} className="deck-card absolute inset-0 rounded-[2.75rem] overflow-hidden bg-white rotate-[-1.6deg] shadow-[0_34px_60px_-38px_rgba(30,20,60,0.5)] animate-fade-in">
            {sentTo ? <div className="deck-face"><Art list={['💌']} /><p className="font-display deck-title text-slate-900">{T.check.title}</p></div>
              : given && !old ? <div className="deck-face text-center"><Art list={['🎟️', '💌']} /><p className="font-display text-[4rem] leading-[1.02] text-slate-900">{K.admit}<br />{K.two}</p></div>
              : day ? <div className="deck-face text-center"><Art list={['🗓️', '💞']} /><div className="h-[7rem] flex flex-col justify-end overflow-hidden"><Fit as="p" text={said(day)} max={92} min={34} one className="!leading-[1.05]" /></div><p className="deck-more mt-2">{T.freeToStart}</p></div>
                : <DayCard photo={old ? '30th-anniversary' : null} day={said(old ? 10957 : 1)} line={H.days[old ? 4 : 0]} />}
          </div>
        </div>
        <p className="mt-9 flex items-center justify-center gap-3 text-[16.5px] font-semibold text-slate-800"><BelluhOrb size={34} /><span className="min-h-[1.5rem]"><BelluhSpeech key={line} text={line} delay={400} /></span></p>
      </div>
    </div>
  );
};

/** Day 1 or day 10,957, as on the front page */
const DayCard: React.FC<{ photo: string | null; day: string; line: string }> = ({ photo, day, line }) => (
  <div className="absolute inset-0 bg-[#1a1210]">
    {photo ? <picture><source type="image/avif" srcSet={`/milestones/${photo}.avif`} /><img src={`/milestones/${photo}.webp`} alt="" decoding="async" className="absolute inset-0 w-full h-full object-cover object-[center_30%]" /></picture> : <FirstPhoto className="object-[center_30%] bg-[position:center_30%]" />}
    <span className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.36)_0,rgba(0,0,0,0)_34%,rgba(0,0,0,0)_60%,rgba(0,0,0,.62)_100%)]" />
    <div className="deck-face text-white"><p className="font-display text-[4rem] leading-none">{day}</p><p className="mt-auto text-[1.3rem] font-medium leading-[1.35] [text-wrap:balance]">{line}</p></div>
  </div>
);

export default Auth;
