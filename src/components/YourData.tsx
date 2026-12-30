import React, { useState } from 'react';
import { TONES } from '../lib/deck';
import { Emoji } from '../lib/emoji3d';
import SettingCard, { PRESS, PRESS_QUIET } from './SettingCard';
import LegalModal from './LegalModal';
import { useUi } from '../i18n';
import strings from '../i18n/ui/privacyCenter';
import { supabase } from '../lib/supabaseClient';
import { openPrivacyCenter, CONSENT_KEY } from '../lib/consent';
import { book, day } from '../lib/day/api';
import { namesOf, openLine, openWho } from '../lib/day/book';
import { openLetter, until } from '../lib/day/letter';
import { ourBooks, ourLetters } from '../services/together';

// Everything the signed-in person can read about themselves, table by table (GDPR access and portability, CCPA right
// to know). Each filter keeps it to rows that are theirs or that they share with their partner; RLS enforces the rest.
type Filter = { eq: string } | { or: string[] };
const TABLES: [string, Filter][] = [
  ['profiles', { eq: 'id' }],
  ['journal_entries', { eq: 'user_id' }],            // includes the facts Belluh keeps (tag system_facts)
  ['partner_connections', { or: ['user_id', 'partner_id'] }],
  ['partner_invites', { eq: 'inviter' }],
  ['partner_notes', { or: ['from_user', 'to_user'] }],
  ['occasions', { eq: 'user_id' }],
  ['plans', { or: ['created_by', 'partner_id'] }],
  ['couple_goals', { or: ['created_by', 'partner_id'] }],
  ['bookings', { or: ['user_id', 'partner_id'] }],
  ['us_messages', { or: ['user_a', 'user_b'] }],
  ['weekly_actions', { or: ['user_a', 'user_b'] }],
  ['weekly_checkins', { eq: 'user_id' }],
  ['jinx', { eq: 'user_id' }],
  ['drawings', { eq: 'user_id' }],
  ['kisses', { eq: 'owner' }],
  ['word_days', { eq: 'user_id' }],
  ['slips', { eq: 'owner' }],
  ['word_bans', { or: ['user_id', 'by'] }],
  ['agent_settings', { eq: 'user_id' }],
  ['agent_messages', { eq: 'user_id' }],
  ['agent_memories', { eq: 'user_id' }],
  ['agent_activity', { eq: 'user_id' }],
  ['personal_reminders', { eq: 'user_id' }],
  ['errands', { eq: 'user_id' }],
  ['watches', { eq: 'user_id' }],
  ['whatsapp_links', { eq: 'user_id' }],
  ['whatsapp_messages', { eq: 'user_id' }],
  ['push_subscriptions', { eq: 'user_id' }],
  ['native_push_tokens', { eq: 'user_id' }],
  ['calendar_feeds', { eq: 'user_id' }],
  ['conflict_logs', { eq: 'user_id' }],
  ['profile_looks', { eq: 'user_id' }],
  ['guides', { eq: 'user_id' }],
  ['privacy_consent', { eq: 'user_id' }],
];
const PAGE = 1000, MAX_PAGES = 50;

async function readAll(table: string, filter: Filter, uid: string, extra?: (q: any) => any): Promise<unknown[] | { error: string }> {
  const rows: unknown[] = [];
  for (let p = 0; p < MAX_PAGES; p++) {
    let q: any = supabase.from(table).select('*');
    q = 'eq' in filter ? q.eq(filter.eq, uid) : q.or(filter.or.map(c => `${c}.eq.${uid}`).join(','));
    if (extra) q = extra(q);
    const { data, error } = await q.range(p * PAGE, p * PAGE + PAGE - 1);
    if (error) return { error: error.message };
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return rows;
}

/** Builds the export: account details, every table above, the guides' places, and this browser's privacy choice. */
export async function exportMyData(): Promise<Record<string, unknown>> {
  const { data: { session } } = await supabase.auth.getSession();
  const user = session?.user;
  if (!user) throw new Error('Not signed in');
  const out: Record<string, unknown> = {
    exported_at: new Date().toISOString(),
    format: 'Belluh data export, version 1. Photos and voice notes are listed by link inside your entries.',
    account: { id: user.id, email: user.email, phone: user.phone, created_at: user.created_at, last_sign_in_at: user.last_sign_in_at, user_metadata: user.user_metadata, identities: (user.identities ?? []).map(i => ({ provider: i.provider, created_at: i.created_at })) },
  };
  const tables: Record<string, unknown> = {};
  const results = await Promise.all(TABLES.map(([t, f]) => readAll(t, f, user.id)));
  TABLES.forEach(([t], i) => { const r = results[i]; if (Array.isArray(r) ? r.length : !/does not exist|schema cache|permission/i.test(r.error)) tables[t] = r; });
  const guideIds = Array.isArray(tables.guides) ? (tables.guides as { id: string }[]).map(g => g.id) : [];
  if (guideIds.length) {
    const { data } = await supabase.from('guide_places').select('*').in('guide_id', guideIds);
    tables.guide_places = data ?? [];
  }
  // What the two were settling: their own swipes. The other one's are nobody's to read, not even here.
  { const { data } = await supabase.rpc('settle_list'); if (Array.isArray(data) && data.length) tables.settles = data; }
  // Letters between the two of them, with what they say once their day has come; which of a place's first hundred they are; and what they told us
  { const l = await ourLetters.all(); if (l?.length) tables.letters = await Promise.all(l.map(async x => { const shut = until(x.on) <= 0 ? (await day.letter(x.id)).data?.shut : null; return { written_by_me: x.mine, written_at: x.at, opens: x.on, opened: x.read, text: shut ? await openLetter(shut, x.key) : null }; })); }
  // Everybody who's in their book, when each line opens, and what the ones they've read say. One that's open and hasn't been read stays that way: a download isn't reading it.
  { const l = await ourBooks.all(); if (l?.length) tables.book = (await Promise.all(l.map(async x => Promise.all(((await book.all(x.id, null)).data?.lines ?? []).map(async e => { const who = await openWho(e.who, x.key), shut = e.read ? (await book.line(x.id, x.owner, e.n)).data?.shut : null; return { from: who ? namesOf(who) : null, together_since: who?.d ?? null, opens: e.on, read: e.read, text: shut ? await openLine(shut, x.key) : null }; }))))).flat(); }
  for (const [fn, name] of [['place_mine', 'seat'], ['miss_mine', 'would_miss_belluh']]) { const { data } = await supabase.rpc(fn); if (data) tables[name] = data; }
  out.tables = tables;
  try { out.this_browser = { privacy_choices: JSON.parse(localStorage.getItem(CONSENT_KEY) || 'null') }; } catch { /* storage off */ }
  return out;
}

function downloadJson(data: unknown, name: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

interface Props {
  /** Show the Privacy Policy your own way; without it this section opens the policy itself. */
  onShowPolicy?: () => void;
  /** After the account is deleted. Default: sign out on this device and go to the home page. */
  onDeleted?: () => void;
}

const PILL = 'min-h-[3.25rem] px-6 py-2 rounded-full bg-slate-100 text-slate-900 text-[16.5px] leading-tight font-semibold hover:bg-slate-200 disabled:opacity-60 inline-flex items-center justify-center text-center';
const Row: React.FC<{ e: string; title: string; body: string; children?: React.ReactNode }> = ({ e, title, body, children }) => (
  <div className="rounded-[1.5rem] bg-white p-5">
    <div className="flex items-start gap-3.5">
      <Emoji e={e} size={28} className="shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-[17px] font-semibold text-slate-900 leading-snug">{title}</p>
        <p className="text-[15.5px] text-slate-600 mt-0.5 leading-[1.4]" aria-live="polite">{body}</p>
        <div className="mt-3.5">{children}</div>
      </div>
    </div>
  </div>
);

/** "Your data" for Settings: download a copy, privacy choices, the policy, and deleting the account. */
const YourData: React.FC<Props> = ({ onShowPolicy, onDeleted }) => {
  const T = useUi(strings);
  const [dl, setDl] = useState<'idle' | 'busy' | 'done' | 'fail'>('idle');
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState('');
  const [del, setDel] = useState<'idle' | 'busy' | 'fail'>('idle');
  const [policy, setPolicy] = useState(false);

  const download = async () => {
    setDl('busy');
    try { downloadJson(await exportMyData(), `belluh-my-data-${new Date().toISOString().slice(0, 10)}.json`); setDl('done'); }
    catch { setDl('fail'); }
  };

  const matches = typed.trim().toLocaleUpperCase() === T.deleteWord.toLocaleUpperCase();
  const remove = async () => {
    if (!matches) return;
    setDel('busy');
    try {
      const { data, error } = await supabase.functions.invoke('delete-account', { body: { confirm: true } });
      if (error || !data?.deleted) throw error ?? new Error('Not deleted');
      try { Object.keys(localStorage).filter(k => k.startsWith('belluh_') || k.startsWith('pending_')).forEach(k => localStorage.removeItem(k)); } catch { /* storage off */ }
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      if (onDeleted) onDeleted(); else window.location.assign('/');
    } catch { setDel('fail'); }
  };

  const status = dl === 'busy' ? T.downloading : dl === 'done' ? T.downloadDone : dl === 'fail' ? T.downloadFail : T.downloadBody;
  return (
    <SettingCard e="🗝️" tone="paper" title={T.dataTitle}>
      {policy && <LegalModal type="privacy" onClose={() => setPolicy(false)} />}
      <p>{T.dataIntro}</p>
      <div className="mt-4 space-y-2.5">
        <Row e="📥" title={T.downloadTitle} body={status}>
          <button type="button" onClick={download} disabled={dl === 'busy'} className={PRESS}>{T.downloadBtn}</button>
        </Row>
        <Row e="⚙️" title={T.choicesTitle} body={T.choicesBody}>
          <button type="button" onClick={openPrivacyCenter} className={PILL}>{T.choicesBtn}</button>
        </Row>
        <Row e="📄" title={T.policyTitle} body={T.policyBody}>
          <button type="button" onClick={() => (onShowPolicy ? onShowPolicy() : setPolicy(true))} className={PILL}>{T.policyBtn}</button>
        </Row>
        <Row e="🗑️" title={T.deleteTitle} body={T.deleteBody}>
          {!confirming ? <button type="button" onClick={() => setConfirming(true)} className={PILL}>{T.deleteBtn}</button> : (
            <div className="w-full">
              <label className="block text-[15px] font-semibold text-slate-900 mb-2" htmlFor="belluh-delete-confirm">{T.deleteConfirmLabel.replace('{word}', T.deleteWord)}</label>
              <input id="belluh-delete-confirm" value={typed} onChange={e => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false}
                className="h-[3.25rem] w-full rounded-full px-5 text-[16px] text-slate-900 outline-none focus:ring-2 focus:ring-slate-900" style={{ background: TONES.paper.bg }} />
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <button type="button" onClick={remove} disabled={!matches || del === 'busy'} className={PRESS}>{del === 'busy' ? T.deleting : T.deleteFinal}</button>
                <button type="button" onClick={() => { setConfirming(false); setTyped(''); setDel('idle'); }} className={PRESS_QUIET}>{T.cancel}</button>
              </div>
              {del === 'fail' && <p className="text-[15px] font-semibold text-slate-900 mt-2" role="alert">{T.deleteFail}</p>}
            </div>
          )}
        </Row>
      </div>
    </SettingCard>
  );
};

export default YourData;
