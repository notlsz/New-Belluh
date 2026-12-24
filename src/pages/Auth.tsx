import { avatarFor } from '../lib/avatar';
import React, { useState, useEffect } from 'react';
import { ArrowRight, ArrowLeft, Lock, Eye, EyeOff, Check, Mail } from 'lucide-react';
import BelluhOrb from '../components/BelluhOrb';
import BelluhSpeech from '../components/BelluhSpeech';
import { belluh } from '../lib/belluhPresence';
import { supabase } from '../lib/supabaseClient';
import { useI18n, useUi } from '../i18n';
import authStrings from '../i18n/ui/auth';
import { backWithInvite, heldInvite, inviteIn } from '../lib/invite';
import { isNative } from '../lib/native/platform';

// Google and the links in emails come back only to addresses Belluh's sign-in accepts: belluh.com, and its home while that
// is being moved (.github/workflows/supabase-deploy.yml adds it). On any other one, like a preview, Google would drop
// people off elsewhere, so only email and password are offered there.
const homeAddress = () => isNative() || /^((www\.)?belluh\.com|belluh\.placetta\.pages\.dev|localhost|127\.0\.0\.1)$/.test(window.location.hostname);

/** A translated sentence with {slots} filled by links or styled text, so word order stays the language's own. */
const withSlots = (s: string, slots: Record<string, React.ReactNode>) =>
  s.split(/(\{\w+\})/).map((part, i) => { const m = /^\{(\w+)\}$/.exec(part); return m && m[1] in slots ? <React.Fragment key={i}>{slots[m[1]]}</React.Fragment> : part; });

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
  const T = useUi(authStrings);
  const { f } = useI18n();
  // Came from their partner's link: say so, and keep the invite with them through signing up
  const [invite] = useState(() => { const here = inviteIn(window.location.search), held = heldInvite(); return here ?? (held ? { token: held, from: '' } : null); });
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
        // The confirmation email may be opened in another browser (a mail app's own, a laptop), so the invite goes with
        // the account as well as with the link
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: backWithInvite(window.location.origin, invite), ...(invite ? { data: { pending_invite: invite.token } } : {}) },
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
                  full_name: email.split('@')[0], 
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

  const Requirement = ({ met, text }: { met: boolean; text: string }) => (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors duration-300 ${met ? 'text-[#3f7486]' : 'text-slate-400'}`}>
      <Check size={13} strokeWidth={3} className={`transition-opacity duration-300 ${met ? 'opacity-100' : 'opacity-25'}`} />
      {text}
    </span>
  );

  const type = (set: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => { set(e.target.value); belluh.key(); };
  const line = sentTo ? T.bella.sent : isSignUp ? T.bella.signUp : T.bella.logIn;
  const field = 'w-full bg-white/90 border border-slate-200/80 rounded-2xl px-4 py-3.5 text-[16px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-[#CDE9F2]/70 focus:border-[#9bbecb] transition-all';

  return (
    <div className="min-h-[100svh] bg-[#fcfcfc] md:grid md:grid-cols-[1.05fr_1fr] relative overflow-hidden">
      <div className="absolute -top-40 -left-32 w-[560px] h-[560px] rounded-full bg-[#CDE9F2]/60 blur-[120px] pointer-events-none animate-float"></div>
      <div className="absolute -bottom-48 -right-24 w-[520px] h-[520px] rounded-full bg-[#f0addd]/25 blur-[120px] pointer-events-none animate-pulse-slow"></div>
      {onBack && (
        <button onClick={onBack} aria-label={T.back} className="group absolute z-20 top-4 left-3 md:top-7 md:left-7 inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium text-slate-500 hover:text-slate-900 hover:bg-white/70 transition-colors">
          <ArrowLeft size={18} className="transition-transform group-hover:-translate-x-0.5" />
          {T.back}
        </button>
      )}
      {/* Belluh's side: the living water, saying hello */}
      <div className="relative flex flex-col items-center justify-center px-6 pt-14 pb-3 md:p-12 md:bg-gradient-to-br md:from-[#eef7fa] md:via-white md:to-[#fdf2f9] md:overflow-hidden">
        <div className="relative flex flex-col items-center text-center animate-slide-up">
          <div className="relative">
            <div className="absolute inset-[-25%] rounded-full bg-[radial-gradient(circle,rgba(205,233,242,0.9)_0%,rgba(205,233,242,0)_65%)] blur-2xl pointer-events-none"></div>
            <span className="md:hidden"><BelluhOrb size={76} onTap={() => {}} label="Belluh" /></span>
            <span className="hidden md:inline-flex"><BelluhOrb size={230} onTap={() => {}} label="Belluh" /></span>
          </div>
          <p className="mt-3 md:mt-8 min-h-[1.75rem] font-serif text-lg md:text-2xl text-slate-600 max-w-xs md:max-w-sm [text-wrap:balance] [@media(max-height:700px)]:hidden md:!block" aria-live="polite">
            <BelluhSpeech key={line} text={line} delay={400} />
          </p>
          <p className="hidden md:block mt-10 font-serif text-4xl lg:text-5xl leading-[1.1] tracking-tight">
            <span className="text-[#9bbecb]">{T.heroLine1}</span><br /><span className="text-[#f0addd] italic">{T.heroLine2}</span>
          </p>
        </div>
      </div>

      {/* The form */}
      <div className="relative flex items-start md:items-center justify-center px-6 pb-10 pt-4 md:p-12">
        {sentTo ? (
        <div className="w-full max-w-sm animate-slide-up">
          <Mail size={28} className="text-[#9bbecb]" />
          <h1 className="mt-5 text-3xl md:text-4xl font-serif text-slate-900 tracking-tight">{T.check.title}</h1>
          <p className="mt-3 text-slate-500 leading-relaxed">{withSlots(T.check.body, { email: <span className="font-semibold text-slate-800">{sentTo}</span> })}</p>
          <button onClick={() => { setSentTo(null); setIsSignUp(false); setPassword(''); }} className="mt-8 w-full h-14 rounded-full bg-slate-900 text-white font-bold text-[15px] inline-flex items-center justify-center gap-2 hover:bg-black transition-colors">{T.check.confirmed} <ArrowRight size={16} /></button>
          <p className="mt-5 text-center text-sm text-slate-500">{T.check.nothingYet} <button type="button" onClick={resend} className="font-bold text-slate-900 hover:text-[#3f7486] transition-colors">{T.check.sendAgain}</button></p>
        </div>
        ) : (
        <div className="w-full max-w-sm animate-slide-up">
          <h1 className="text-3xl md:text-4xl font-serif text-slate-900 mb-2 tracking-tight">
            {!isSignUp ? T.welcomeBack : !invite ? T.startStory : invite.from ? f(T.joinTitle, { name: invite.from }) : T.joinTitleNoName}
          </h1>
          <p className="text-slate-500 mb-6 md:mb-7 [text-wrap:balance] [word-break:auto-phrase]">{!isSignUp ? T.pickUp : invite ? T.joinSub : T.freeToStart}</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="text-xs font-bold text-slate-700 ml-1">{T.email}</label>
              <input id="auth-email" type="email" autoComplete="email" value={email} onChange={type(setEmail)} placeholder="name@example.com" className={field} autoFocus required />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="auth-password" className="text-xs font-bold text-slate-700 ml-1">{T.password}</label>
                {!isSignUp && <button type="button" onClick={forgot} className="text-xs font-semibold text-slate-400 hover:text-slate-900 transition-colors mr-1">{T.forgot}</button>}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={type(setPassword)}
                  placeholder={isSignUp ? T.newPasswordPlaceholder : T.passwordPlaceholder}
                  className={`${field} pr-12`}
                  required
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? T.hidePassword : T.showPassword} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {isSignUp && (
                <div className="pt-2.5 px-1 grid grid-cols-2 gap-x-4 gap-y-2 animate-fade-in">
                  <Requirement met={hasMinLength} text={T.req.length} />
                  <Requirement met={hasLower} text={T.req.lower} />
                  <Requirement met={hasUpper} text={T.req.upper} />
                  <Requirement met={hasNumber} text={T.req.number} />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || !email || !password || (isSignUp && !isPasswordValid)}
              className="w-full h-14 bg-slate-900 text-white rounded-full font-bold text-[15px] hover:bg-black transition-all active:scale-[0.98] flex items-center justify-center gap-2 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.6)] disabled:opacity-25 disabled:shadow-none disabled:cursor-not-allowed !mt-7"
            >
              {loading ? <span>{isSignUp ? T.creating : T.opening}</span> : <><span>{isSignUp ? T.createAccount : T.logIn}</span><ArrowRight size={16} /></>}
            </button>
          </form>

          {google && <><p className="my-5 text-center text-sm text-slate-400">{T.or}</p>

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full h-14 bg-white text-slate-800 border border-slate-200 rounded-full font-bold text-[15px] hover:border-slate-400 transition-all active:scale-[0.98] flex items-center justify-center gap-3 disabled:opacity-70"
          >
            <GoogleIcon />
            <span>{T.google}</span>
          </button></>}


          {isSignUp && (
            <p className="text-center text-xs text-slate-400 mt-5 leading-relaxed">
              {withSlots(T.agree, {
                terms: <button type="button" onClick={() => onShowLegal('tos')} className="font-bold hover:text-slate-700 underline decoration-slate-300 underline-offset-2">{T.terms}</button>,
                privacy: <button type="button" onClick={() => onShowLegal('privacy')} className="font-bold hover:text-slate-700 underline decoration-slate-300 underline-offset-2">{T.privacy}</button>,
              })}
            </p>
          )}

          <p className="mt-6 text-center text-sm text-slate-500">
            {isSignUp ? T.haveAccount : T.newHere}{' '}
            <button type="button" onClick={() => setIsSignUp(!isSignUp)} className="font-bold text-slate-900 hover:text-[#3f7486] transition-colors">
              {isSignUp ? T.logIn : T.createAnAccount}
            </button>
          </p>

          <p className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Lock size={12} />
            {T.encrypted}
          </p>
        </div>
        )}
      </div>
    </div>
  );
};

export default Auth;
