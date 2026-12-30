import React, { useState, useEffect, useMemo, useRef } from 'react';

import { useI18n, useUi } from '../i18n';
import profile from '../i18n/ui/profile';
import { drawnFace, faceOf } from '../lib/avatar';
import { Emoji, Big } from '../lib/emoji3d';
import bentoUi from '../i18n/ui/bento';
// The couple's own tiles: favorites, dislikes, their song, anything
type CustomTile = { id: string; title: string; value: string; emoji: string; size: TileSize; w?: number; h?: number };
type TileSize = 'S' | 'M' | 'L';
const CUSTOM_EMOJI = ['🌷', '🍣', '🎵', '🙅', '☕', '🐶', '🎬', '✨', '🍕', '💐', '🎁', '📚'];
const TILE_COLORS = [TONES.rose, TONES.sky, TONES.butter, TONES.lilac, TONES.mint, TONES.peach];
const H = 'font-display text-[2rem] md:text-[2.4rem] leading-[1.04] text-slate-900 [text-wrap:balance]';
const ICON_BTN = 'shrink-0 w-12 h-12 flex items-center justify-center text-slate-900 hover:opacity-60';
const FIELD = 'h-[3.25rem] w-full rounded-full px-5 text-[16px] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900';
const GREY = 'min-h-[3.25rem] px-5 py-2 rounded-full bg-slate-100 text-slate-900 text-[16.5px] leading-tight font-semibold hover:bg-slate-200 disabled:opacity-60 inline-flex items-center justify-center gap-2 text-center';
import DragBento, { type BentoItem } from '../components/DragBento';
import ProfileStudio from '../components/ProfileStudio';
const OurWorld = React.lazy(() => import('../components/OurWorld'));
import { User, LoveNote, Goal, Circle, CircleStatus, JournalEntry, Mood, RelationshipReceipt } from '../types';
import { Settings, Heart, Plus, ChevronRight, Users, Check, Mail, Archive, Star, Edit3, LogOut, Infinity, Receipt, Share2, MessageCircle, Twitter, Camera as CameraIcon, Calendar, Gift, MoreHorizontal, Sparkles } from 'lucide-react';
import { signedIn, supabase } from '../lib/supabaseClient';
import { makeInviteLink } from '../services/invites';
import { generateRelationshipReceipt } from '../services/geminiService';
import Duo from '../components/dates/Duo';
import WhatsAppDates from '../components/WhatsAppDates';
import CalendarSync from '../components/CalendarSync';
import { useTurn } from '../lib/useTurn';
import YourData from '../components/YourData';
import ClaritySettings from '../components/ClaritySettings';
import clarityUi from '../i18n/ui/clarity';
import { clarityApi } from '../services/clarity';
const ClarityPage = React.lazy(() => import('../components/ClarityPage'));
import NotificationsToggle from '../components/NotificationsToggle';
import { parseFactDate, ymdString } from '../../supabase/functions/_shared/facts';
import { dayNumber, dayOneOf, nextBigDay } from '../lib/deck';
import deckUi from '../i18n/ui/deck';
import inviteFirstUi from '../i18n/ui/inviteFirst';
import oneTap from '../i18n/ui/oneTap';
import { TONES, ground as groundOf } from '../lib/deck';
import { colorOf } from '../lib/colors';
import colorsUi from '../i18n/ui/colors';
import { useColorName } from '../components/ColorBox';
import { Macaron } from '../components/Macaron';
import Page from '../components/deck/Sheet';
import SettingCard, { PRESS, PRESS_QUIET } from '../components/SettingCard';

interface ProfileProps {
  user: User;
  /** Only this browser can open it so far (src/components/KeepIt.tsx) */
  guest?: boolean;
  entries?: JournalEntry[]; 
  streak?: number;
  onLogout?: () => void;
  onCircleChange: (circleId: string) => void;
  onCreateCircle?: (name: string) => void; 
  onArchiveCircle?: (circleId: string) => void;
  onRenameCircle?: (circleId: string, newName: string) => void;
  onUpdateUser: (updates: Partial<User>) => void;
  onShowLegal: (type: 'tos' | 'privacy') => void;
  onViewArtifact: (type: 'reel' | 'letter') => void;
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
  pendingInvites?: { id: string; inviter: { id: string; name: string; avatar: string; } }[];
  onAcceptInvite?: (id: string) => void;
  onDeclineInvite?: (id: string) => void;
}

// Updated Pastel Palette
const RECEIPT_COLORS = [
    { name: 'Classic', hex: '#ffffff', text: 'text-slate-900', border: 'border-slate-200' },
    { name: 'Blush', hex: '#ffe4e6', text: 'text-rose-950', border: 'border-rose-200' }, 
    { name: 'Miami', hex: '#cffafe', text: 'text-cyan-950', border: 'border-cyan-200' }, 
    { name: 'Matcha', hex: '#dcfce7', text: 'text-emerald-950', border: 'border-emerald-200' }, 
    { name: 'Lavender', hex: '#f3e8ff', text: 'text-purple-950', border: 'border-purple-200' }, 
    { name: 'Cream', hex: '#fef3c7', text: 'text-amber-950', border: 'border-amber-200' }, 
];

const NO_DATE = () => new Date(NaN);
const FROM_PROFILE = 'From your About us dates';
const isSet = (d?: Date) => d instanceof Date && !isNaN(d.getTime());
const toInput = (d: Date) => isSet(d) ? ymdString({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() }) : '';
const fromInput = (v: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : NO_DATE(); };
const fromStored = (v: unknown) => { const x = parseFactDate(v); return x ? new Date(x.y, x.m - 1, x.d) : NO_DATE(); };
/** Next time a yearly date comes round (for birthdays and anniversaries). */
const nextYearly = (d: Date) => { const now = new Date(); now.setHours(0,0,0,0); const n = new Date(now.getFullYear(), d.getMonth(), d.getDate()); if (n < now) n.setFullYear(now.getFullYear() + 1); return n; };
const Profile: React.FC<ProfileProps> = ({ user, guest, entries = [], streak = 0, onLogout, onCircleChange, onCreateCircle, onArchiveCircle, onRenameCircle, onUpdateUser, onShowLegal, onViewArtifact, onShowToast, pendingInvites = [], onAcceptInvite, onDeclineInvite }) => {
  const { d: L, f: fill, date: fmtDate, num, tag, textApps, lang, country } = useI18n();
  const K = useUi(deckUi);
  const M = L.app.me;
  const T = useUi(profile), G = useUi(oneTap), CO = useUi(colorsUi), colorName = useColorName();
  const CL = useUi(clarityUi), I = useUi(inviteFirstUi);
  /** "4 years ago", "in 12 days", "2年前", "dans 12 jours": past dates count back, birthdays count to the next one. */
  const relative = (when: Date, mode: 'past' | 'future') => {
    const target = mode === 'future' ? nextYearly(when) : when;
    const a = new Date(target); a.setHours(0, 0, 0, 0);
    const b = new Date(); b.setHours(0, 0, 0, 0);
    const days = Math.round((a.getTime() - b.getTime()) / 86400000);
    try {
      const rtf = new Intl.RelativeTimeFormat(tag, { numeric: 'auto' });
      if (Math.abs(days) >= 365 && mode === 'past') return rtf.format(-Math.floor(-days / 365.25), 'year');
      if (Math.abs(days) >= 60 && mode === 'past') return rtf.format(-Math.floor(-days / 30.44), 'month');
      return rtf.format(days, 'day');
    } catch { return days === 0 ? M.today : days === 1 ? M.tomorrow : days > 0 ? fill(M.inDays, { d: days }) : fill(M.daysAgo, { d: -days }); }
  };
  const [activeTab, setActiveTab] = useState<'us' | 'me'>('us');
  const [activeCircleId, setActiveCircleId] = useState(user.activeCircleId);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  // "Turn off my notifications", "connect my calendar": Bella brings them to the setting itself (src/lib/open.ts)
  const [turned, setTurned] = useState<string | null>(null);
  useTurn(['settings', 'calendar', 'notifications', 'dates'], to => { if (to === 'dates') setTurned('dates'); else { setShowSettingsModal(true); setTurned(to); } });
  useEffect(() => { if (!turned) return; const t = setTimeout(() => { document.querySelector(`[data-turn="${turned}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); setTurned(null); }, 380); return () => clearTimeout(t); }, [turned]);
  // Clarity: this person's private page, off until they turn it on in Settings (never shown in the couple's views)
  const [clarityOn, setClarityOn] = useState(false);
  const [clarityOpen, setClarityOpen] = useState(false);
  useEffect(() => { let live = true; clarityApi.status().then(r => { if (live && r) setClarityOn(r.on); }); return () => { live = false; }; }, [user.id]);
  // The Settings shortcut shows once the dates backend is deployed
  const [datesReady, setDatesReady] = useState(false);
  useEffect(() => { supabase.from('occasions').select('id').limit(1).then(({ error }) => setDatesReady(!error)); }, []);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editAvatar, setEditAvatar] = useState(user.avatar);
  const [isCreatingCircle, setIsCreatingCircle] = useState(false);
  const [newCircleName, setNewCircleName] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteStatus, setInviteStatus] = useState<'idle' | 'searching' | 'sent' | 'not-found'>('idle');
  const [invitingCircleId, setInvitingCircleId] = useState<string | null>(null);
  
  // Circle Editing State
  const [editingCircle, setEditingCircle] = useState<Circle | null>(null);
  const [editCircleName, setEditCircleName] = useState('');

  // Editable Facts State
  const [facts, setFacts] = useState({ firstMet: NO_DATE(), firstKiss: NO_DATE(), firstDate: NO_DATE(), partnerBday: NO_DATE(), anniversary: NO_DATE() });
  const [factConfigs, setFactConfigs] = useState<Record<string, { size: string; hidden: boolean }>>({
      timeTogether: { size: 'standard', hidden: false }, nextAnniversary: { size: 'standard', hidden: false }, firstMet: { size: 'standard', hidden: false }, firstKiss: { size: 'standard', hidden: false }, firstDate: { size: 'standard', hidden: false }, partnerBday: { size: 'standard', hidden: false }, anniversary: { size: 'standard', hidden: false }, 
  });
  const [isEditingFacts, setIsEditingFacts] = useState(false);
  const [customs, setCustoms] = useState<CustomTile[]>([]);
  const [tileOrder, setTileOrder] = useState<string[]>([]);
  const B = useUi(bentoUi);

  // Avatar Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  
  // Receipt State
  const [receiptData, setReceiptData] = useState<RelationshipReceipt | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [generatingReceipt, setGeneratingReceipt] = useState(false);
  const [receiptColorIdx, setReceiptColorIdx] = useState(0);

  const activeCircle = user.circles.find(c => c.id === activeCircleId);
  const activeCircles = user.circles.filter(c => c.status === CircleStatus.Active);
  const archivedCircles = user.circles.filter(c => c.status === CircleStatus.Archived);


  const ourDay = useMemo(() => dayNumber(dayOneOf(user.relationshipFacts)), [user.relationshipFacts]);
  const totalMemoriesUs = entries.length;
  const totalMemoriesMe = entries.filter(e => e.userId === user.id).length;
  const sharedThisMonth = useMemo(() => {
      const now = new Date();
      return entries.filter(e => { const d = new Date(e.timestamp as any); return !e.isPrivate && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth(); }).length;
  }, [entries]);

  useEffect(() => {
    if (user.relationshipFacts) {
        try {
            const parsed = JSON.parse(user.relationshipFacts);
            setFacts({
                firstMet: fromStored(parsed.firstMet),
                firstKiss: fromStored(parsed.firstKiss),
                firstDate: fromStored(parsed.firstDate),
                partnerBday: fromStored(parsed.partnerBday),
                anniversary: fromStored(parsed.anniversary),
            });
            if (parsed.configs) setFactConfigs(prev => ({...prev, ...parsed.configs}));
            if (Array.isArray(parsed.order)) setTileOrder(parsed.order.filter((x: any) => typeof x === 'string').slice(0, 60));
            if (Array.isArray(parsed.custom)) setCustoms(parsed.custom.filter((c: any) => c && typeof c.title === 'string').slice(0, 24));
        } catch (e) { console.error("Failed to parse relationship facts", e); }
    }
  }, [user.relationshipFacts, activeCircle?.id]);

  const handleCircleSwitch = (id: string) => { setActiveCircleId(id); onCircleChange(id); };
  const handleEditCircleOpen = (circle: Circle) => { setEditingCircle(circle); setEditCircleName(circle.name); };
  const handleTriggerInvite = (circleId: string) => { setInvitingCircleId(circleId); setShowInviteModal(true); setEditingCircle(null); };
  const handleCreateCircle = () => { if (newCircleName.trim() && onCreateCircle) { onCreateCircle(newCircleName); setIsCreatingCircle(false); setNewCircleName(''); } };
  
  const handleRenameSubmit = () => {
      if (editingCircle && editCircleName.trim() && onRenameCircle) {
          onRenameCircle(editingCircle.id, editCircleName);
          setEditingCircle(null);
      }
  };

  const handleArchiveSubmit = () => {
      if (editingCircle && onArchiveCircle) {
          onArchiveCircle(editingCircle.id);
          setEditingCircle(null);
      }
  };

  const handleSaveProfile = () => { onUpdateUser({ name: editName, avatar: editAvatar }); setIsEditingProfile(false); };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      setIsUploading(true);
      try {
          const fileExt = (file.name.split('.').pop() || 'jpg').replace(/[^a-z0-9]/gi, '').slice(0, 5) || 'jpg';
          const fileName = `avatars/${user.id}-${Date.now()}.${fileExt}`;
          const { error } = await supabase.storage.from('journal-media').upload(fileName, file, { upsert: false });
          if (error) throw error;
          const { data } = supabase.storage.from('journal-media').getPublicUrl(fileName);
          const publicUrl = data.publicUrl + '?t=' + Date.now();
          setEditAvatar(publicUrl);
          onShowToast(T.photoUploaded, "success");
      } catch (error) { console.error("Upload failed:", error); onShowToast(T.photoFailed, "error"); } finally { setIsUploading(false); }
  };

  const handleGenerateReceipt = async () => {
      setGeneratingReceipt(true); setShowReceipt(true);
      if (!receiptData) {
          const data = await generateRelationshipReceipt(entries, `${user.name} & ${user.partnerName || T.partner}`);
          setReceiptData(data);
      }
      setGeneratingReceipt(false);
  };

  const handleShare = async (platform?: 'whatsapp' | 'twitter' | 'copy') => {
      if (!receiptData) return;
      const shareText = `🧾 ${T.shareHeading}\n\n${receiptData.merchantName}\n${fill(T.shareDate, { date: receiptData.date })}\n${fill(T.shareTotal, { total: receiptData.total })}\n\n"${receiptData.footerQuote}"\n\n${T.shareFooter}`;
      if (platform === 'whatsapp') window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank');
      else if (platform === 'twitter') window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`, '_blank');
      else if (platform === 'copy') { await navigator.clipboard.writeText(shareText); onShowToast(T.receiptCopied, "success"); }
      else if (navigator.share) await navigator.share({ title: T.shareTitle, text: shareText, url: window.location.href });
      else handleShare('copy');
  };

  const handleCopyInviteLink = async () => {
      // A one-time link; it doesn't contain your account ID
      const inviteUrl = await makeInviteLink(lang, country).catch(() => null);
      if (!inviteUrl) { onShowToast(T.inviteLinkFailed, "error"); return; }
      try { await navigator.clipboard.writeText(inviteUrl); onShowToast(T.inviteLinkCopiedOnce, "success"); } catch (err) { onShowToast(T.linkCopyFailed, "error"); }
  };

  const handleInviteSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!inviteEmail.trim() || !invitingCircleId) return;
      
      setInviteStatus('searching');
      try {
          const { data: partnerId } = await supabase.rpc('find_user_by_email', { p_email: inviteEmail.trim() });
          if (!partnerId) { setInviteStatus('not-found'); return; }
          if (partnerId === user.id) { onShowToast(T.cantInviteSelf, "error"); setInviteStatus('idle'); return; }

          const { error } = await supabase.from('partner_connections').insert({ user_id: user.id, partner_id: partnerId, status: 'pending' });
          if (error && error.code !== '23505') { console.error(error); onShowToast(fill(T.inviteFailed, { error: error.message }), 'error'); setInviteStatus('idle'); return; }
          
          // --- MULTI-PARTNER LOGIC ---
          // If inviting to a specific circle, also create a system_circle_member entry to link them to this specific group context
          if (invitingCircleId) {
              await supabase.from('journal_entries').insert({
                  user_id: user.id,
                  type: 'Milestone',
                  tags: ['system_circle_member', `circle:${invitingCircleId}`, `member:${partnerId}`],
                  content: 'Added new member',
                  is_shared: true,
                  date: new Date().toISOString()
              });
          }

          setInviteStatus('sent');
          onShowToast(T.inviteSent, 'success');
          setTimeout(() => { setShowInviteModal(false); setInviteStatus('idle'); setInviteEmail(''); }, 2000);
          
      } catch (err) { console.error(err); setInviteStatus('idle'); }
  };

  const saveFacts = async () => {
    setIsEditingFacts(false);
    const keep = (d: Date) => (isSet(d) ? toInput(d) : null);
    const payload = { firstMet: keep(facts.firstMet), firstKiss: keep(facts.firstKiss), firstDate: keep(facts.firstDate), partnerBday: keep(facts.partnerBday), anniversary: keep(facts.anniversary), configs: factConfigs };
    // How they met is said while signing up (src/pages/Onboarding.tsx), not here: it stays as it is
    let met: string | undefined; try { met = JSON.parse(user.relationshipFacts || '{}').met; } catch { /* nothing saved yet */ }
    const factsText = JSON.stringify({ ...payload, ...(met ? { met } : {}), order: tileOrder, custom: customs.filter(c => c.title.trim() || c.value.trim()).map(c => ({ ...c, title: c.title.slice(0, 40), value: c.value.slice(0, 160) })) });
    try {
        const currentUser = await signedIn();
        if (!currentUser) return;
        const { data: existingFacts } = await supabase.from('journal_entries').select('id').eq('user_id', currentUser.id).contains('tags', ['system_facts']).maybeSingle();
        if (existingFacts) await supabase.from('journal_entries').update({ content: factsText }).eq('id', existingFacts.id);
        else await supabase.from('journal_entries').insert({ user_id: currentUser.id, content: factsText, type: 'Milestone', tags: ['system_facts', `circle:${activeCircleId}`], is_shared: true, date: new Date().toISOString() });
        onUpdateUser({ relationshipFacts: factsText });
        await syncFactDates(currentUser.id);
        onShowToast(M.saved, "success");
    } catch (e) { console.error("Error saving facts:", e); onShowToast(T.factsFailed, "error"); }
  };

  // The yearly ones become dates Belluh reminds you about (in the app and on WhatsApp), like any date you tell it.
  const syncFactDates = async (uid: string) => {
    const partnerFirst = (user.partnerName || activeMembers.find(m => m.id !== user.id)?.name || '').split(' ')[0];
    const wanted: { kind: string; label: string; d: Date }[] = [
      { kind: 'anniversary', label: T.ourAnniversary, d: facts.anniversary },
      { kind: 'birthday', label: partnerFirst ? fill(M.birthday, { partner: partnerFirst }) : M.partnerBirthday, d: facts.partnerBday },
      { kind: 'first_date', label: T.ourFirstDate, d: facts.firstDate },
    ];
    try {
      await supabase.from('occasions').delete().eq('user_id', uid).eq('source_message', FROM_PROFILE);
      const rows = wanted.filter(w => isSet(w.d)).map(w => ({
        user_id: uid, kind: w.kind, label: w.label, month: w.d.getMonth() + 1, day: w.d.getDate(), year: w.d.getFullYear(),
        repeats_yearly: true, source: 'app', source_message: FROM_PROFILE,
      }));
      // one at a time, so a date already saved another way (same label and day) is simply skipped
      for (const r of rows) await supabase.from('occasions').insert(r);
    } catch (e) { console.error('Could not sync dates', e); }
  };

  const currentColor = RECEIPT_COLORS[receiptColorIdx];

  // Dynamic Members for "Us" Display
  const activeMembers = useMemo(() => {
      if (!activeCircle || !activeCircle.memberProfiles || activeCircle.memberProfiles.length === 0) {
          return [
              { id: user.id, name: user.name, avatar: user.avatar },
              { id: 'p1', name: user.partnerName || T.partner, avatar: user.partnerAvatar || faceOf(null, user.partnerName, false) }
          ];
      }
      return activeCircle.memberProfiles;
  }, [activeCircle, user]);

  const ground = groundOf('rose');

  return (
    <div className="pb-32 min-h-screen bg-paper">
      <div className={`transition-[background-color] duration-300 ${activeTab === 'us' ? 'rounded-b-[2.6rem] md:rounded-b-[3.4rem] pb-5 md:pb-11' : ''}`} style={activeTab === 'us' ? { background: ground } : undefined}>
          <div className="max-w-4xl mx-auto px-5 md:px-6 pt-4 md:pt-5 flex items-center justify-between">
              <div role="tablist" aria-label={T.whosePage} className={`rounded-full p-1 flex text-[15px] font-semibold ${activeTab === 'us' ? 'bg-white/55' : 'bg-slate-100'}`}>
                  <button role="tab" aria-selected={activeTab === 'us'} onClick={() => setActiveTab('us')} className={`h-10 px-5 rounded-full transition-colors ${activeTab === 'us' ? 'bg-white text-slate-900' : 'text-slate-600 hover:text-slate-900'}`}>{M.us}</button>
                  <button role="tab" aria-selected={activeTab === 'me'} onClick={() => setActiveTab('me')} className={`h-10 px-5 rounded-full transition-colors ${activeTab === 'me' ? 'bg-white text-slate-900' : 'text-slate-600 hover:text-slate-900'}`}>{M.me}</button>
              </div>
              <button onClick={() => setShowSettingsModal(true)} aria-label={T.settings} className={`-mr-2 ${ICON_BTN}`}><Settings size={27} /></button>
          </div>
          {activeTab === 'us' && (
              <div className="max-w-4xl mx-auto px-5 md:px-6">
                  {activeCircle?.status === CircleStatus.Archived ? (
                      <div className="mt-6 rounded-[1.9rem] bg-white p-5 flex items-center gap-4">
                          <Archive size={36} className="shrink-0" />
                          <p className="text-[16px] leading-[1.45] text-slate-700">{T.archivedNotice}</p>
                      </div>
                  ) : activeCircleId === 'constellation' ? (
                      <div className="mt-6 rounded-[1.9rem] bg-white p-5 flex items-center gap-4">
                          <Star size={36} className="shrink-0" />
                          <div>
                              <h3 className="font-display text-[1.6rem] leading-[1.08] text-slate-900">{T.constellation}</h3>
                              <p className="mt-1 text-[16px] leading-[1.45] text-slate-700">{T.constellationBody}</p>
                          </div>
                      </div>
                  ) : (
                      <div className="flex flex-col items-center pt-3 md:pt-7">
                          <div className="relative flex items-center justify-center">
                              {activeMembers.map((member, index) => (
                                  <div key={member.id} className={`relative ${activeMembers.length <= 2 ? 'w-[6.25rem] h-[6.25rem] md:w-32 md:h-32' : activeMembers.length <= 4 ? 'w-20 h-20 md:w-24 md:h-24' : 'w-16 h-16 md:w-20 md:h-20'} rounded-full ring-[5px] ring-white overflow-hidden bg-white belluh-float belluh-wiggle ${index > 0 ? (activeMembers.length <= 4 ? '-ml-5' : '-ml-4') : ''}`} style={{ animationDelay: `${index * -2.3}s` }}>
                                      <img src={member.avatar} className="w-full h-full object-cover" alt={member.name} />
                                  </div>
                              ))}
                          </div>
                          <h2 className="text-[3.1rem] md:text-[4.4rem] leading-[1] font-display text-slate-900 mt-4 md:mt-6 text-center [text-wrap:balance]">
                              {activeMembers.map(m => m.name.split(' ')[0]).join(' & ')}
                          </h2>
                          {ourDay && <p className="mt-1.5 font-display text-[1.9rem] md:text-[2.2rem] leading-none text-slate-700">{fill(K.day, { n: num(ourDay) })}</p>}
                          <div className={`mt-5 md:mt-6 grid ${streak > 0 ? 'grid-cols-3 max-w-md' : 'grid-cols-2 max-w-xs'} gap-2.5 w-full text-center`}>
                              {[
                                  { n: streak, label: streak === 1 ? M.dayInRow : M.daysInRow, e: '🔥', r: '-3deg' },
                                  { n: sharedThisMonth, label: M.sharedMonth, e: '💌', r: '2deg' },
                                  { n: totalMemoriesUs, label: totalMemoriesUs === 1 ? M.memory : M.memories, e: '📸', r: '-2deg' },
                              ].slice(streak > 0 ? 0 : 1).map((x, i) => (
                                  <div key={x.label} className="belluh-pop rounded-[1.7rem] bg-white px-2 py-3 md:py-4 flex flex-col items-center" style={{ animationDelay: `${120 + i * 80}ms` }}>
                                      <p className="flex items-center gap-1.5 font-display text-[2.2rem] leading-none text-slate-900"><Emoji e={x.e} size={27} style={{ transform: `rotate(${x.r})` }} />{num(x.n)}</p>
                                      <p className="mt-1.5 text-[13px] font-medium leading-tight text-slate-600 [text-wrap:balance]">{x.label}</p>
                                  </div>
                              ))}
                          </div>
                      </div>
                  )}
              </div>
          )}
      </div>

      {pendingInvites && pendingInvites.length > 0 && (
          <div className="max-w-4xl mx-auto px-5 md:px-6 mt-5 animate-slide-up">
              <div className="rounded-[1.9rem] p-5 md:p-6" style={{ background: TONES.mint.bg }}>
                  <h3 className="flex items-center gap-3 font-display text-[1.6rem] leading-[1.08] text-slate-900"><Mail size={36} className="shrink-0" />{T.pendingInvite}</h3>
                  {pendingInvites.map(invite => (
                      <div key={invite.id} className="mt-4 rounded-[1.5rem] bg-white p-4">
                          <div className="flex items-center gap-3.5">
                              <img src={invite.inviter.avatar} alt={T.inviterAlt} className="w-14 h-14 rounded-full bg-slate-100 object-cover" />
                              <div className="min-w-0">
                                  <p className="text-[17px] font-semibold leading-snug text-slate-900">{fill(T.connectWith, { name: invite.inviter.name })}</p>
                                  <p className="text-[15px] leading-snug text-slate-600">{fill(T.wantsToLink, { name: invite.inviter.name })}</p>
                              </div>
                          </div>
                          <div className="mt-3.5 grid grid-cols-2 gap-2">
                              <button onClick={() => onDeclineInvite && onDeclineInvite(invite.id)} className={GREY}>{I.decline}</button>
                              <button onClick={() => onAcceptInvite && onAcceptInvite(invite.id)} className={PRESS}>{I.accept}</button>
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      )}

      {guest && (
          <div className="max-w-4xl mx-auto px-5 md:px-6 mt-5" data-testid="me-keep">
              <div className="rounded-[1.9rem] p-5 md:p-6 md:flex md:items-center md:gap-6" style={{ background: TONES.butter.bg }}>
                  <div className="flex-1 min-w-0 flex items-start gap-4">
                      <Emoji e="🗝️" size={44} className="shrink-0" />
                      <div className="min-w-0"><h3 className="font-display text-[1.6rem] leading-[1.08] text-slate-900">{G.title}</h3><p className="mt-1.5 text-[16px] leading-[1.45] text-slate-700 [text-wrap:pretty]">{G.body}</p></div>
                  </div>
                  <button onClick={() => window.dispatchEvent(new Event('belluh:keep'))} className="deck-btn w-full md:w-auto md:px-9 mt-4 md:mt-0 bg-slate-900 text-white hover:bg-black">{G.cta}</button>
              </div>
          </div>
      )}

      <div className="max-w-4xl mx-auto px-5 md:px-6 pt-4 md:pt-8">
      {activeTab === 'us' ? (
          <div className="animate-fade-in">
              
              {activeCircle?.status !== CircleStatus.Archived && activeCircleId !== 'constellation' && (
                  <div>
                      <Duo partnerName={(user.partnerName || '').split(' ')[0] || null} />
                      {/* A map with nowhere on it says nothing: it's here from the first place they pin (in the Museum, Map) */}
                      {entries.some(e => typeof e.lat === 'number') && <div className="mb-12"><React.Suspense fallback={null}><OurWorld entries={entries} /></React.Suspense></div>}

                      {/* Relationship Facts Grid */}
                      {activeCircle && (
                          <div className="mb-12 relative">
                              <div className="flex items-center justify-between gap-3 mb-4 scroll-mt-6" data-turn="dates">
                                  <h3 className={H}>{M.yourDates}</h3>
                                  <button onClick={() => isEditingFacts ? saveFacts() : setIsEditingFacts(true)} className={`shrink-0 h-12 rounded-full text-[16px] font-semibold transition-colors inline-flex items-center gap-2 ${isEditingFacts ? 'px-6 bg-slate-900 text-white' : 'px-2 text-slate-900 hover:opacity-65'}`}>
                                      {isEditingFacts ? L.common.done : <><Edit3 size={20} /> {L.common.edit}</>}
                                  </button>
                              </div>
                              {(() => {
                                  const partnerFirst = (user.partnerName || activeMembers.find(m => m.id !== user.id)?.name || '').split(' ')[0];
                                  const rows = [
                                      { key: 'anniversary', label: M.together, icon: Sparkles, mode: 'past' as const },
                                      { key: 'firstMet', label: M.firstMet, icon: Users, mode: 'past' as const },
                                      { key: 'firstDate', label: M.firstDate, icon: Calendar, mode: 'past' as const },
                                      { key: 'firstKiss', label: M.firstKiss, icon: Heart, mode: 'past' as const },
                                      { key: 'partnerBday', label: partnerFirst ? fill(M.birthday, { partner: partnerFirst }) : M.partnerBirthday, icon: Gift, mode: 'future' as const },
                                  ];
                                  const f = facts as Record<string, Date>;
                                  // The next day worth marking: a big day of theirs or the anniversary, whichever comes first
                                  const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
                                  const annivIn = isSet(facts.anniversary) ? Math.round((nextYearly(facts.anniversary).getTime() - midnight.getTime()) / 86400000) : NaN;
                                  const mark = ourDay ? nextBigDay(ourDay) : null;
                                  const ahead = !isNaN(annivIn) && (!mark || annivIn <= mark.days)
                                      ? (annivIn === 0 ? M.anniversaryToday : fill(M.anniversaryIn, { d: num(annivIn), days: annivIn === 1 ? M.day : M.days }))
                                      : mark ? fill(M.dayIn, { n: num(mark.day), d: num(mark.days), days: mark.days === 1 ? M.day : M.days }) : null;
                                  const anySet = rows.some(r => isSet(f[r.key]));
                                  if (!anySet && !isEditingFacts) return (
                                      <div className="rounded-[1.9rem] px-6 py-8 text-center" style={{ background: TONES.butter.bg }}>
                                          <Big e="💞" size={84} className="mx-auto" now={false} />
                                          <p className="mt-4 font-display text-[2.1rem] leading-[1.04] text-slate-900 [text-wrap:balance]">{M.inviteTitle}</p>
                                          <p className="mt-2.5 text-[16.5px] leading-[1.45] text-slate-700 max-w-sm mx-auto [text-wrap:pretty]">{M.inviteBody}</p>
                                          <button onClick={() => setIsEditingFacts(true)} className="deck-btn mt-6 px-8 bg-slate-900 text-white hover:bg-black">{M.inviteButton}</button>
                                      </div>
                                  );
                                  // A bento of your dates, after Pampam and Zenly: a big "days together" tile, then a tile per date,
                                  // each its own solid pastel with a 3D emoji. Tiles side by side are the same size.
                                  const TILE: Record<string, { e: string; bg: string; ink: string; w: number }> = {
                                      anniversary: { e: '💞', ...TILE_COLORS[0], w: 2 },
                                      firstMet: { e: '🫂', ...TILE_COLORS[1], w: 2 },
                                      firstDate: { e: '🥂', ...TILE_COLORS[2], w: 2 },
                                      firstKiss: { e: '💗', ...TILE_COLORS[3], w: 3 },
                                      partnerBday: { e: '🎂', ...TILE_COLORS[4], w: 3 },
                                  };
                                  const LEGACY: Record<string, number> = { S: 2, M: 3, L: 6 };
                                  const dims = (key: string, fallbackW: number) => { const c: any = factConfigs[key] ?? {}; return { w: c.w ?? LEGACY[c.size] ?? fallbackW, h: c.h ?? 1 }; };
                                  // What isn't filled in isn't shown: one button adds it. Whatever's there fills the row, as long as they haven't arranged it themselves.
                                  const shown = rows.filter(r => isEditingFacts || isSet(f[r.key])), own = customs.filter(c => isEditingFacts || c.title.trim() || c.value.trim()), count = shown.length + own.length;
                                  const share = (w: number) => (isEditingFacts ? w : count === 1 ? 6 : count === 2 || count === 4 ? 3 : count === 3 ? 2 : w);
                                  const updateCustom = (id: string, p: Partial<CustomTile>) => setCustoms(cs => cs.map(c => c.id === id ? { ...c, ...p } : c));
                                  const addCustom = (title: string) => { setCustoms(cs => [...cs, { id: Math.random().toString(36).slice(2, 10), title, value: '', emoji: CUSTOM_EMOJI[cs.length % CUSTOM_EMOJI.length], size: 'S', w: 2, h: 1 }]); setIsEditingFacts(true); };
                                  const items: BentoItem[] = [
                                      ...shown.map(r => {
                                          const d = f[r.key], t = TILE[r.key];
                                          return { id: r.key, ...dims(r.key, share(t.w)), node: (
                                              <div className="h-full rounded-[1.7rem] p-5 flex flex-col justify-between gap-4" style={{ background: t.bg }}>
                                                  <Emoji e={t.e} size={40} />
                                                  <div className="min-w-0">
                                                      <p className="text-[14.5px] font-semibold leading-tight text-slate-700">{r.label}</p>
                                                      {isEditingFacts ? (
                                                          <input type="date" aria-label={r.label} value={toInput(d)} onChange={e => setFacts({ ...facts, [r.key]: fromInput(e.target.value) })} className="mt-2 h-12 w-full min-w-0 rounded-full bg-white pl-3 pr-2 text-[14px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900" />
                                                      ) : (
                                                          <>
                                                              <p className="tile-day mt-1 font-display leading-tight text-slate-900 whitespace-nowrap">{fmtDate(d, { month: 'short', day: 'numeric', year: r.mode === 'past' ? 'numeric' : undefined })}</p>
                                                              <p className="mt-0.5 text-[14px] leading-tight text-slate-700">{relative(d, r.mode)}</p>
                                                          </>
                                                      )}
                                                  </div>
                                              </div>
                                          ) };
                                      }),
                                      ...own.map((c, i) => {
                                          const col = TILE_COLORS[(i + 5) % TILE_COLORS.length];
                                          return { id: c.id, w: c.w ?? LEGACY[c.size] ?? 2, h: c.h ?? 1, node: (
                                              <div className="relative h-full rounded-[1.7rem] p-5 flex flex-col justify-between gap-4" style={{ background: col.bg }}>
                                                  {isEditingFacts
                                                      ? <button type="button" onClick={() => updateCustom(c.id, { emoji: CUSTOM_EMOJI[(CUSTOM_EMOJI.indexOf(c.emoji) + 1) % CUSTOM_EMOJI.length] })} aria-label={B.emoji} className="self-start"><Emoji e={c.emoji} size={40} /></button>
                                                      : <Emoji e={c.emoji} size={40} />}
                                                  {isEditingFacts && <button type="button" onClick={() => setCustoms(cs => cs.filter(x => x.id !== c.id))} aria-label={B.remove} className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white text-slate-900 font-bold">✕&#xFE0E;</button>}
                                                  {isEditingFacts ? (
                                                      <div className="space-y-2">
                                                          <input value={c.title} onChange={e => updateCustom(c.id, { title: e.target.value.slice(0, 40) })} placeholder={B.titlePh} aria-label={B.titlePh} className="w-full h-11 rounded-full bg-white px-4 text-[15px] font-semibold text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900" />
                                                          <input value={c.value} onChange={e => updateCustom(c.id, { value: e.target.value.slice(0, 160) })} placeholder={B.valuePh} aria-label={B.valuePh} className="w-full h-11 rounded-full bg-white px-4 text-[15px] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900" />
                                                      </div>
                                                  ) : (
                                                      <div className="min-w-0">
                                                          <p className="text-[14.5px] font-semibold leading-tight text-slate-700">{c.title}</p>
                                                          <p className="tile-day mt-1 font-display leading-[1.12] text-slate-900 [text-wrap:pretty]">{c.value}</p>
                                                      </div>
                                                  )}
                                              </div>
                                          ) };
                                      }),
                                  ];
                                  // The order they arranged, with anything new at the end
                                  const rank = (id: string) => { const k = tileOrder.indexOf(id); return k < 0 ? 1000 + items.findIndex(x => x.id === id) : k; };
                                  items.sort((a, b) => rank(a.id) - rank(b.id));
                                  const move = (dragId: string, overId: string) => {
                                      const ids = items.map(x => x.id).filter(x => x !== dragId);
                                      ids.splice(ids.indexOf(overId) + (items.findIndex(x => x.id === dragId) < items.findIndex(x => x.id === overId) ? 1 : 0), 0, dragId);
                                      setTileOrder(ids);
                                  };
                                  const resize = (id: string, w: number, h: number) => {
                                      if (customs.some(c => c.id === id)) updateCustom(id, { w, h });
                                      else setFactConfigs(prev => ({ ...prev, [id]: { ...(prev[id] ?? { hidden: false, size: 'standard' }), w, h } as any }));
                                  };
                                  return (<>
                                      <DragBento items={items} editing={isEditingFacts} onMove={move} onSize={resize} resizeLabel={B.size}
                                          head={ahead && !isEditingFacts ? (
                                              <div className="belluh-pop rounded-[1.9rem] p-6 md:p-7 flex items-center gap-5" style={{ gridColumn: '1 / -1', background: TONES.peach.bg }}>
                                                  <Big e="🥰" size={76} className="shrink-0" now={false} />
                                                  <p className="min-w-0 font-display text-[1.75rem] md:text-[2.3rem] leading-[1.06] text-slate-900 [text-wrap:balance]">{ahead}</p>
                                              </div>
                                          ) : null}
                                          tail={isEditingFacts &&
                                              <div className="rounded-[1.7rem] p-5" style={{ gridColumn: '1 / -1', background: TONES.paper.bg }}>
                                                  <p className="text-[16px] font-semibold text-slate-900">{B.addOwn}</p>
                                                  <div className="mt-2.5 flex flex-wrap gap-2">
                                                      {B.ideas.filter(x => !customs.some(c => c.title === x)).map(x => (
                                                          <button key={x} type="button" onClick={() => addCustom(x)} className="h-11 px-4 rounded-full bg-white text-[15px] font-semibold text-slate-900">{x}</button>
                                                      ))}
                                                      <button type="button" onClick={() => addCustom('')} className="h-11 w-11 rounded-full bg-slate-900 text-white text-xl font-bold" aria-label={B.addOwn}>+&#xFE0E;</button>
                                                  </div>
                                              </div>
                                          } />
                                      {!isEditingFacts && <button type="button" onClick={() => setIsEditingFacts(true)} className="mt-3 w-full h-14 rounded-full text-[17px] font-semibold text-slate-900" style={{ background: TONES.paper.bg }} data-testid="facts-add">+&#xFE0E; {B.addOwn}</button>}
                                  </>);
                              })()}
                          </div>
                      )}

                      {datesReady && <button onClick={() => setShowSettingsModal(true)} className="w-full mb-12 rounded-[1.9rem] p-5 md:p-6 flex items-center gap-4 text-left" style={{ background: TONES.mint.bg }}>
                          <Big e="💬" size={48} className="shrink-0" now={false} />
                          <span className="flex-1 min-w-0">
                              <span className="block font-display text-[1.6rem] leading-[1.08] text-slate-900 [text-wrap:balance]">{T.connectedTitle}</span>
                              <span className="block text-[16px] leading-[1.4] text-slate-700 mt-1 [text-wrap:pretty]">{fill(T.connectedBody, { apps: textApps })}</span>
                          </span>
                          <ChevronRight size={24} className="text-slate-900 shrink-0" />
                      </button>}

                      {/* Keepsakes: three of the same size */}
                      <h3 className={`mb-4 ${H}`}>{T.keepsakes}</h3>
                      <div className="grid gap-2.5 md:grid-cols-3">
                          {[
                              { e: '💌', bg: TONES.rose.bg, name: T.futureLetter, sub: fill(T.opensIn, { year: new Date().getFullYear() + 5 }), go: () => onViewArtifact('letter') },
                              { e: '🎬', bg: TONES.lilac.bg, name: T.chapterReel, sub: T.highlights, go: () => onViewArtifact('reel') },
                              { e: '🧾', bg: TONES.butter.bg, name: T.printReceipt, sub: T.receiptSub, go: handleGenerateReceipt },
                          ].map(k => (
                              <button key={k.name} type="button" onClick={k.go} className="rounded-[1.7rem] p-5 text-left flex items-center gap-4 md:flex-col md:items-start md:justify-between md:min-h-[13rem]" style={{ background: k.bg }}>
                                  <Big e={k.e} size={52} className="shrink-0" now={false} />
                                  <span className="min-w-0">
                                      <span className="block font-display text-[1.6rem] leading-[1.08] text-slate-900">{k.name}</span>
                                      <span className="block mt-0.5 text-[15.5px] leading-snug text-slate-700">{k.sub}</span>
                                  </span>
                              </button>
                          ))}
                      </div>
                  </div>
              )}
          </div>
      ) : (
          <div className="animate-fade-in pb-20">
              <ProfileStudio userId={user.id} name={user.name} avatar={user.avatar} subtitle={`${totalMemoriesMe} ${totalMemoriesMe === 1 ? M.memory : M.memories}`}
                memoryPhotos={entries.filter(e => e.userId === user.id && e.mediaUrl && !/\.(webm|mp3|m4a|ogg|wav|mp4|mov)(\?|$)/i.test(e.mediaUrl)).map(e => e.mediaUrl!).slice(0, 24)}
                onEditProfile={() => setIsEditingProfile(true)} editLabel={T.editProfile} />

              {/* Circles: the people you keep a journal with */}
              <h3 className={`mb-4 ${H}`}>{T.yourCircles}</h3>
              <div className="mb-10 space-y-2.5">
                  {activeCircles.map((circle, i) => (
                      <div key={circle.id} className="rounded-[1.7rem] pl-5 pr-2 flex items-center gap-2" style={{ background: TILE_COLORS[i % TILE_COLORS.length].bg }}>
                          <button onClick={() => handleCircleSwitch(circle.id)} className="flex-1 min-w-0 text-left py-4">
                              <span className="block font-display text-[1.6rem] leading-[1.1] text-slate-900 truncate">{circle.name}</span>
                              <span className="block mt-0.5 text-[15.5px] text-slate-700">{activeCircleId === circle.id ? <span className="font-semibold text-slate-900">{T.openNow}</span> : (T.circleTypes[circle.type as keyof typeof T.circleTypes] || circle.type || T.circle)}{circle.members.length > 2 ? fill(T.people, { n: circle.members.length }) : ''}</span>
                          </button>
                          <button onClick={() => handleEditCircleOpen(circle)} aria-label={fill(T.manageNamed, { name: circle.name })} className={ICON_BTN}><MoreHorizontal size={24} /></button>
                      </div>
                  ))}
                  {isCreatingCircle ? (
                      <div className="rounded-[1.7rem] p-4" style={{ background: TONES.paper.bg }}>
                          <input type="text" value={newCircleName} onChange={(e) => setNewCircleName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleCreateCircle()} placeholder={T.nameCircle} aria-label={T.nameCircle} className={`bg-white ${FIELD}`} autoFocus />
                          <div className="mt-2.5 flex items-center gap-1.5">
                              <button onClick={handleCreateCircle} disabled={!newCircleName.trim()} className={PRESS}>{T.create}</button>
                              <button onClick={() => setIsCreatingCircle(false)} className={PRESS_QUIET}>{T.cancel}</button>
                          </div>
                      </div>
                  ) : (
                      <button onClick={() => setIsCreatingCircle(true)} className={GREY}><Plus size={18} /> {T.newCircle}</button>
                  )}
              </div>

              {archivedCircles.length > 0 && (
                  <>
                      <h3 className={`mb-4 ${H}`}>{T.pastChapters}</h3>
                      <div className="mb-10 space-y-2.5">
                          {archivedCircles.map(circle => (
                              <div key={circle.id} className="rounded-[1.7rem] pl-5 pr-2 flex items-center gap-2" style={{ background: TONES.paper.bg }}>
                                  <button onClick={() => handleCircleSwitch(circle.id)} className="flex-1 min-w-0 text-left py-4">
                                      <span className="block font-display text-[1.6rem] leading-[1.1] text-slate-900 truncate">{circle.name}</span>
                                      <span className="block mt-0.5 text-[15.5px] text-slate-700">{T.keptReadOnly}</span>
                                  </button>
                                  <button onClick={() => handleEditCircleOpen(circle)} aria-label={fill(T.manageNamed, { name: circle.name })} className={ICON_BTN}><MoreHorizontal size={24} /></button>
                              </div>
                          ))}
                      </div>
                  </>
              )}

              <h3 className={`mb-4 ${H}`}>{T.yourStory}</h3>
              <div className="space-y-2.5">
                  {[
                      { e: '⭐', bg: TONES.butter.bg, name: T.everyMoment, sub: T.allCircles, go: () => handleCircleSwitch('constellation') },
                      ...(clarityOn ? [{ e: '🫧', bg: TONES.lilac.bg, name: CL.name, sub: CL.navSub, go: () => setClarityOpen(true) }] : []),
                  ].map(k => (
                      <button key={k.name} onClick={k.go} className="w-full rounded-[1.7rem] p-5 flex items-center gap-4 text-left" style={{ background: k.bg }}>
                          <Big e={k.e} size={48} className="shrink-0" now={false} />
                          <span className="flex-1 min-w-0">
                              <span className="block font-display text-[1.6rem] leading-[1.08] text-slate-900 [text-wrap:balance]">{k.name}</span>
                              <span className="block mt-0.5 text-[15.5px] leading-snug text-slate-700">{k.sub}</span>
                          </span>
                          <ChevronRight size={24} className="shrink-0 text-slate-900" />
                      </button>
                  ))}
              </div>
          </div>
      )}
      </div>

      {/* Edit Circle Modal */}
      {editingCircle && (
          <Page title={T.manageCircle} onClose={() => setEditingCircle(null)}>
              <label htmlFor="circle-name" className="block text-[15px] font-semibold text-slate-900 mb-2">{T.name}</label>
              <div className="flex gap-2">
                  <input id="circle-name" type="text" value={editCircleName} onChange={(e) => setEditCircleName(e.target.value)} className={`min-w-0 flex-1 ${FIELD}`} style={{ background: TONES.paper.bg }} />
                  <button onClick={handleRenameSubmit} aria-label={T.saveChanges} disabled={!editCircleName.trim() || editCircleName === editingCircle.name} className={`shrink-0 ${PRESS}`}><Check size={20} /></button>
              </div>
              <div className="mt-6 grid gap-2">
                  {editingCircle.status === CircleStatus.Active && <button onClick={() => handleTriggerInvite(editingCircle.id)} className={PRESS}>{T.invitePartner}</button>}
                  <button onClick={handleArchiveSubmit} className={GREY}>{editingCircle.status === CircleStatus.Archived ? T.restoreCircle : T.archiveCircle}</button>
              </div>
          </Page>
      )}

      {clarityOpen && clarityOn && <React.Suspense fallback={null}><ClarityPage onClose={() => setClarityOpen(false)} onTurnedOff={() => { setClarityOn(false); setClarityOpen(false); }} /></React.Suspense>}

      {/* Settings Dialog Overlay */}
      {showSettingsModal && (
          <Page title={T.settings} onClose={() => setShowSettingsModal(false)} testid="settings">
              <div className="space-y-2.5">
                  {/* Connected: texting Belluh and calendars */}
                  <WhatsAppDates onShowToast={onShowToast} />
                  <div data-turn="notifications" className="scroll-mt-4"><NotificationsToggle onShowToast={onShowToast} /></div>
                  <div data-turn="calendar" className="scroll-mt-4 space-y-2.5"><CalendarSync onShowToast={onShowToast} partnerName={user.partnerName || null} /></div>
                  <ClaritySettings on={clarityOn} onChange={v => { setClarityOn(v); if (!v) setClarityOpen(false); }} />

                  {/* The color your whole Belluh wears */}
                  <section className="rounded-[1.9rem] p-5 md:p-6 grid grid-cols-[minmax(0,1fr)_7.4rem] sm:grid-cols-[minmax(0,1fr)_9.5rem] items-center gap-x-4 gap-y-4" style={{ background: groundOf('rose') }} data-testid="color-setting">
                      <div className="min-w-0"><h3 className="font-display text-[1.6rem] leading-[1.08] text-slate-900 [text-wrap:balance]">{CO.title}</h3><p className="mt-2 text-[16px] leading-[1.45] text-slate-700 [text-wrap:pretty]">{colorOf(user.color) ? fill(CO.you, { color: colorName(user.color) }) : CO.sub}</p></div>
                      <Macaron top={colorOf(user.color)} bottom={colorOf(user.partnerColor) ?? colorOf(user.color)} />
                      <button onClick={() => window.dispatchEvent(new Event('belluh:colors'))} className={`col-span-2 ${PRESS}`}>{CO.open}</button>
                  </section>
                  <YourData />

                  <section className="rounded-[1.9rem] p-5 md:p-6" style={{ background: TONES.paper.bg }}>
                      <h3 className="font-display text-[1.6rem] leading-[1.08] text-slate-900">{T.account}</h3>
                      <div className="mt-2">
                          {[{ t: T.terms, go: () => onShowLegal('tos'), i: <ChevronRight size={22} /> }, { t: T.privacy, go: () => onShowLegal('privacy'), i: <ChevronRight size={22} /> }, { t: T.logOut, go: onLogout, i: <LogOut size={24} /> }].map(x => (
                              <button key={x.t} onClick={x.go} className="w-full min-h-[3.25rem] flex items-center justify-between gap-3 text-left text-[17px] font-semibold text-slate-900 hover:opacity-65">{x.t}{x.i}</button>
                          ))}
                      </div>
                  </section>
              </div>
              <button onClick={() => setShowSettingsModal(false)} className="deck-btn w-full mt-5 bg-slate-900 text-white hover:bg-black">{L.common.done}</button>
          </Page>
      )}

      {/* ... Other Modals (Receipt, Invite, EditProfile) kept as is ... */}
      {/* Receipt Modal */}
      {showReceipt && (
           <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-xl z-[100] flex items-center justify-center p-4 animate-fade-in" onClick={() => setShowReceipt(false)}>
               {generatingReceipt || !receiptData ? (
                   <div className="flex flex-col items-center gap-6 text-white animate-pulse">
                       <div className="w-20 h-20 bg-white/10 rounded-full flex items-center justify-center backdrop-blur-md"><Receipt size={40} className="text-white/80" /></div>
                       <p className="font-semibold text-[13px] text-white/60">{T.workingItOut}</p>
                   </div>
               ) : (
                   <div className="flex flex-col items-center gap-6 animate-slide-up w-full max-w-[360px]" onClick={e => e.stopPropagation()}>
                       <div className="w-full max-h-[65vh] overflow-y-auto no-scrollbar overflow-x-visible px-2 pb-4 pt-2">
                           <div className="w-[340px] relative shadow-2xl transition-all duration-500 mx-auto" style={{ filter: 'drop-shadow(0px 20px 30px rgba(0,0,0,0.3))' }}>
                                <div className={`relative w-full p-8 pb-12 transition-colors duration-500 ${currentColor.text}`} style={{ backgroundColor: currentColor.hex }}>
                                    <div className="absolute top-0 left-0 w-full h-3 -mt-3" style={{ background: `radial-gradient(circle at 10px 10px, ${currentColor.hex} 10px, transparent 10.5px)`, backgroundSize: '20px 20px', backgroundPosition: 'top center', transform: 'rotate(180deg)' }}></div>
                                    <div className="flex flex-col items-center mb-8 relative z-10">
                                         <div className="w-12 h-12 border-2 border-current rounded-full flex items-center justify-center mb-4 opacity-80"><Infinity size={24} /></div>
                                         <h2 className="font-mono text-xl font-bold uppercase tracking-widest text-center leading-tight mb-2">{receiptData.merchantName}</h2>
                                         <p className="font-mono text-[10px] uppercase tracking-widest opacity-60">{receiptData.date}, {new Date().toLocaleTimeString(tag, {hour: '2-digit', minute:'2-digit'})}</p>
                                    </div>
                                    <div className="border-b border-dashed border-current opacity-30 mb-6"></div>
                                    <div className="space-y-4 font-mono text-xs mb-8">
                                        {receiptData.items.map((item, idx) => (
                                            <div key={idx} className="flex justify-between items-start gap-4">
                                                <div className="flex gap-2"><span className="opacity-50">{item.qty}</span><span className="font-semibold tracking-tight">{item.desc}</span></div>
                                                <span className="font-bold whitespace-nowrap">{item.price}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="border-b border-dashed border-current opacity-30 mb-6"></div>
                                    <div className="space-y-2 font-mono text-xs mb-8">
                                        <div className="flex justify-between"><span className="opacity-60">{T.subtotal}</span><span>{receiptData.subtotal}</span></div>
                                        <div className="flex justify-between"><span className="opacity-60">{T.emotionalTax}</span><span>{receiptData.tax}</span></div>
                                        <div className="flex justify-between text-xl font-bold mt-4 pt-4 border-t border-dashed border-current border-opacity-30"><span>{T.total}</span><span>{receiptData.total}</span></div>
                                    </div>
                                    <div className="text-center">
                                        <p className="font-mono text-[10px] uppercase opacity-60 mb-6 max-w-[200px] mx-auto leading-relaxed">"{receiptData.footerQuote}"</p>
                                        <div className="h-10 w-4/5 mx-auto opacity-80 mix-blend-multiply" style={{ background: `repeating-linear-gradient(90deg, currentColor 0px, currentColor 2px, transparent 2px, transparent 4px, currentColor 4px, currentColor 5px, transparent 5px, transparent 8px, currentColor 8px, currentColor 11px, transparent 11px, transparent 12px)` }}></div>
                                        <p className="font-mono text-[8px] uppercase tracking-[0.3em] mt-2 opacity-40">{T.thankYou}</p>
                                    </div>
                                    <div className="absolute inset-0 opacity-[0.03] pointer-events-none mix-blend-multiply" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }}></div>
                                    <div className="absolute bottom-0 left-0 w-full h-3 -mb-3" style={{ background: `radial-gradient(circle at 10px 0, ${currentColor.hex} 10px, transparent 10.5px)`, backgroundSize: '20px 10px', backgroundRepeat: 'repeat-x' }}></div>
                                </div>
                           </div>
                       </div>
                       <div className="flex flex-col items-center gap-6 w-full animate-fade-in shrink-0" style={{ animationDelay: '0.2s' }}>
                           <div className="flex gap-3 bg-white/10 backdrop-blur-md p-2 rounded-full border border-white/20 overflow-x-auto max-w-full">
                               {RECEIPT_COLORS.map((color, idx) => (
                                   <button key={idx} onClick={() => setReceiptColorIdx(idx)} className={`w-8 h-8 rounded-full border-2 shrink-0 transition-all ${receiptColorIdx === idx ? 'border-white scale-110 shadow-lg' : 'border-transparent opacity-80 hover:opacity-100'}`} style={{ backgroundColor: color.hex }} title={T.colors[color.name as keyof typeof T.colors] || color.name} />
                               ))}
                           </div>
                           <div className="flex gap-4">
                               <button onClick={() => handleShare()} className="flex items-center gap-2 px-6 py-3 bg-white text-slate-900 rounded-full font-bold text-sm shadow-xl hover:bg-slate-50 hover:scale-105 active:scale-95 transition-all"><Share2 size={16} /><span>{T.share}</span></button>
                               <div className="flex gap-2">
                                   <button onClick={() => handleShare('copy')} className="w-12 h-12 bg-white/20 text-white rounded-full flex items-center justify-center hover:bg-white/30 transition-all backdrop-blur-md border border-white/10"><CameraIcon size={20} /></button>
                                   <button onClick={() => handleShare('twitter')} className="w-12 h-12 bg-white/20 text-white rounded-full flex items-center justify-center hover:bg-white/30 transition-all backdrop-blur-md border border-white/10"><Twitter size={20} /></button>
                                   <button onClick={() => handleShare('whatsapp')} className="w-12 h-12 bg-white/20 text-white rounded-full flex items-center justify-center hover:bg-white/30 transition-all backdrop-blur-md border border-white/10"><MessageCircle size={20} /></button>
                               </div>
                           </div>
                       </div>
                   </div>
               )}
           </div>
      )}

      {/* Partner Invite Modal Dialog */}
      {showInviteModal && (
          <Page title={T.invitePartner} onClose={() => setShowInviteModal(false)}>
              {inviteStatus === 'sent' ? (
                  <div className="text-center py-6 animate-pop">
                      <Big e="💌" size={92} className="mx-auto" />
                      <p className="mt-4 font-display text-[1.9rem] leading-[1.06] text-slate-900">{T.inviteSent}</p>
                  </div>
              ) : (
                  <>
                      <p className="text-[16.5px] leading-[1.45] text-slate-700 [text-wrap:pretty]">{T.inviteBody}</p>
                      <button onClick={handleCopyInviteLink} className={`mt-5 w-full ${PRESS}`}>{T.copyInviteLink}</button>
                      <p className="my-4 text-center text-[15px] text-slate-600">{T.orViaEmail}</p>
                      <form onSubmit={handleInviteSubmit}>
                          <input type="email" required value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder={T.emailPlaceholder} aria-label={T.emailPlaceholder} className={FIELD} style={{ background: TONES.paper.bg }} />
                          {inviteStatus === 'not-found' && <p role="alert" className="mt-2 px-1 text-[15px] font-semibold text-slate-900">{T.userNotFound}</p>}
                          <button type="submit" disabled={inviteStatus === 'searching'} className={`mt-2.5 w-full ${GREY}`}>{inviteStatus === 'searching' ? <Loader2 size={20} /> : T.sendInvite}</button>
                      </form>
                  </>
              )}
          </Page>
      )}

      {/* Profile Modification Modal */}
      {isEditingProfile && (
          <Page title={T.editProfile} onClose={() => setIsEditingProfile(false)}>
              <div className="flex flex-col items-center">
                  <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
                  <button type="button" aria-label={T.uploadPhoto} className="relative" onClick={() => fileInputRef.current?.click()}>
                      <img src={faceOf(editAvatar, editName, true)} className={`w-32 h-32 rounded-full object-cover transition-opacity ${isUploading ? 'opacity-50' : ''}`} alt={T.profileAlt} />
                      {isUploading && <span className="absolute inset-0 flex items-center justify-center"><Loader2 size={24} className="text-slate-900" /></span>}
                  </button>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <button onClick={() => fileInputRef.current?.click()} className={GREY}>{T.uploadPhoto}</button>
                      <button onClick={() => setEditAvatar(drawnFace())} className={GREY}>{T.shuffleArt}</button>
                  </div>
              </div>
              <label htmlFor="profile-name" className="mt-6 block text-[15px] font-semibold text-slate-900 mb-2">{T.name}</label>
              <input id="profile-name" type="text" value={editName} onChange={e => setEditName(e.target.value)} className={FIELD} style={{ background: TONES.paper.bg }} />
              <button onClick={handleSaveProfile} className="deck-btn w-full mt-5 bg-slate-900 text-white hover:bg-black">{T.saveChanges}</button>
          </Page>
      )}
    </div>
  );
};

// Inline helper components
const Loader2 = ({ size, className }: { size: number, className?: string }) => (<div className={`animate-spin ${className}`} style={{ width: size, height: size }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-full h-full"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></svg></div>);

export default Profile;
