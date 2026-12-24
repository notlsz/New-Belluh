import { useI18n } from '../i18n';
import React, { useEffect, useState, useCallback } from 'react';
import { Trash2, Copy, Check } from 'lucide-react';
import SettingCard, { PRESS, PRESS_SOFT, PRESS_QUIET } from './SettingCard';
import { supabase } from '../lib/supabaseClient';

// Belluh's WhatsApp Business number, digits only, e.g. 15551234567. Set VITE_BELLUH_WHATSAPP_NUMBER in Cloudflare Pages.
const BELLUH_NUMBER: string = ((import.meta as any).env?.VITE_BELLUH_WHATSAPP_NUMBER || '').replace(/\D/g, '');

// Belluh's SMS number (Twilio), e.g. +15551234567. Set VITE_BELLUH_SMS_NUMBER in Cloudflare Pages. Either, both or neither can be set.
const SMS_NUMBER: string = (() => { const d = ((import.meta as any).env?.VITE_BELLUH_SMS_NUMBER || '').replace(/\D/g, ''); return d ? '+' + d : ''; })();
const smsHref = (code: string) => `sms:${SMS_NUMBER}?&body=${encodeURIComponent(`LINK ${code}`)}`;
const waHref = (code: string) => `https://wa.me/${BELLUH_NUMBER}?text=${encodeURIComponent(`LINK ${code}`)}`;

// Belluh's Telegram bot username (from @BotFather), e.g. BelluhBot. Set VITE_BELLUH_TELEGRAM_BOT in Cloudflare Pages. No business number needed.
const TG_BOT: string = ((import.meta as any).env?.VITE_BELLUH_TELEGRAM_BOT || '').replace(/^@/, '').replace(/[^A-Za-z0-9_]/g, '');
const tgHref = (code: string) => `https://t.me/${TG_BOT}?start=${code}`;

// Belluh's iMessage number (Linq), e.g. +15551234567. Set VITE_BELLUH_IMESSAGE_NUMBER in Cloudflare Pages. Messages sends it as iMessage.
const IMESSAGE_NUMBER: string = (() => { const d = ((import.meta as any).env?.VITE_BELLUH_IMESSAGE_NUMBER || '').replace(/\D/g, ''); return d ? '+' + d : ''; })();
const imHref = (code: string) => `sms:${IMESSAGE_NUMBER}?&body=${encodeURIComponent(`LINK ${code}`)}`;

// Belluh's LINE Official Account ID, e.g. @belluh. Set VITE_BELLUH_LINE_ID in Cloudflare Pages. LINE is how couples in Japan message.
const LINE_ID: string = (() => { const v = ((import.meta as any).env?.VITE_BELLUH_LINE_ID || '').trim().replace(/[^@A-Za-z0-9._-]/g, ''); return v ? (v.startsWith('@') ? v : '@' + v) : ''; })();
const lineHref = (code: string) => `https://line.me/R/oaMessage/${encodeURIComponent(LINE_ID)}/?${encodeURIComponent(`LINK ${code}`)}`;

type Via = 'whatsapp' | 'sms' | 'telegram' | 'imessage' | 'line';
/** The apps people text on where they live come first: LINE in Japan, WhatsApp in Europe, iMessage and SMS in the US. */
function channelOrder(): Via[] {
  let tz = '', lang = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''; lang = (navigator.language || '').toLowerCase(); } catch { /* defaults */ }
  if (tz === 'Asia/Tokyo' || lang.startsWith('ja')) return ['line', 'imessage', 'whatsapp', 'sms', 'telegram'];
  // Korea texts on KakaoTalk, which Belluh can't reach yet; plain texts and iMessage are the next most used
  if (tz === 'Asia/Seoul' || lang.startsWith('ko')) return ['sms', 'imessage', 'telegram', 'whatsapp', 'line'];
  if (/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky)/.test(tz) || tz === 'Pacific/Honolulu') return ['imessage', 'sms', 'whatsapp', 'telegram', 'line'];
  return ['whatsapp', 'imessage', 'telegram', 'sms', 'line'];
}


interface Occasion {
  id: string;
  source_message?: string | null;
  label: string;
  month: number;
  day: number;
  year: number | null;
  repeats_yearly: boolean;
  source: 'app' | Via;
  mentioned_at: string;
}

function daysUntil(o: Occasion): number | null {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const at = (y: number) => new Date(y, o.month - 1, Math.min(o.day, new Date(y, o.month, 0).getDate()));
  let next: Date;
  if (o.repeats_yearly) {
    next = at(today.getFullYear());
    if (next < today) next = at(today.getFullYear() + 1);
  } else {
    if (o.year == null) return null;
    next = at(o.year);
    if (next < today) return null;
  }
  return Math.round((next.getTime() - today.getTime()) / 86_400_000);
}

const WhatsAppDates: React.FC<{ onShowToast: (m: string, t: 'success' | 'error' | 'info') => void; compact?: boolean }> = ({ onShowToast, compact }) => {
  const { d: { app: { me: M, tx: T, plate: P } }, f: fill, date: fmtDate } = useI18n();
  const [available, setAvailable] = useState(true);
  const [phone, setPhone] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const [occasions, setOccasions] = useState<Occasion[]>([]);
  const [copied, setCopied] = useState(false);
  const [via, setVia] = useState<Via>('whatsapp');

  const load = useCallback(async () => {
    const [{ data: link, error: linkErr }, { data: occ, error: occErr }] = await Promise.all([
      supabase.from('whatsapp_links').select('phone_e164').maybeSingle(),
      supabase.from('occasions').select('id, label, month, day, year, repeats_yearly, source, source_message, mentioned_at'),
    ]);
    if (linkErr || occErr) { setAvailable(false); return; } // feature not set up on this database yet
    setPhone(link?.phone_e164 ?? null);
    setOccasions((occ ?? []) as Occasion[]);
  }, []);

  useEffect(() => { load(); }, [load]);

  // While a code is showing, check every few seconds whether WhatsApp confirmed it
  useEffect(() => {
    if (!code || phone) return;
    const t = setInterval(load, 4000);
    const stop = setTimeout(() => setCode(null), 30 * 60 * 1000);
    return () => { clearInterval(t); clearTimeout(stop); };
  }, [code, phone, load]);

  useEffect(() => { if (phone && code) { setCode(null); onShowToast(T.okConnected, 'success'); } }, [phone, code, onShowToast]);

  const [readyCode, setReadyCode] = useState<string | null>(null);
  // Get a fresh code ready ahead of time, so one tap opens WhatsApp with "LINK <code>" already typed
  const prepare = useCallback(async () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const { data, error } = await supabase.rpc('request_whatsapp_link', { p_timezone: tz });
    if (!error && data) setReadyCode(data as string);
  }, []);
  useEffect(() => {
    if (!available || phone || (!BELLUH_NUMBER && !SMS_NUMBER && !TG_BOT)) return;
    prepare();
    const t = setInterval(prepare, 25 * 60 * 1000); // codes last 30 minutes
    return () => clearInterval(t);
  }, [available, phone, prepare]);

  const connect = async (channel: Via = 'whatsapp') => {
    setVia(channel);
    if (readyCode) { setCode(readyCode); return; } // the link itself opens WhatsApp or Messages
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const { data, error } = await supabase.rpc('request_whatsapp_link', { p_timezone: tz });
    if (error || !data) { onShowToast(T.failSetup, 'error'); return; }
    setCode(data as string);
  };

  const disconnect = async () => {
    const { error } = await supabase.from('whatsapp_links').delete().not('user_id', 'is', null);
    if (error) { onShowToast(T.failDisconnect, 'error'); return; }
    setPhone(null);
    onShowToast(T.disconnected, 'success');
  };

  const remove = async (o: Occasion) => {
    const { error } = await supabase.from('occasions').delete().eq('id', o.id);
    if (error) { onShowToast(T.failRemove, 'error'); return; }
    setOccasions(prev => prev.filter(x => x.id !== o.id));
  };

  if (!available) return null;

  const sorted = occasions
    .map(o => ({ o, days: daysUntil(o) }))
    .filter(x => x.days !== null)
    .sort((a, b) => (a.days as number) - (b.days as number));

  const openLink = !code ? null : via === 'line' && LINE_ID ? lineHref(code) : via === 'imessage' && IMESSAGE_NUMBER ? imHref(code) : via === 'telegram' && TG_BOT ? tgHref(code) : via === 'sms' && SMS_NUMBER ? smsHref(code) : BELLUH_NUMBER ? waHref(code) : null;
  const appName = via === 'line' ? 'LINE' : via === 'telegram' ? 'Telegram' : via === 'sms' || via === 'imessage' ? T.messages : 'WhatsApp';

  return (
    <SettingCard e="💬" tone={compact ? undefined : 'mint'} title={M.textBella} aside={phone && <button onClick={disconnect} className={`shrink-0 ${PRESS_QUIET}`}>{T.disconnect}</button>}>
      {!phone && !code && (
        <>
          <p className="font-semibold text-slate-900">{M.textTitle}</p>
          <p className="mt-0.5">{M.textBody}</p>
          {BELLUH_NUMBER || SMS_NUMBER || TG_BOT || IMESSAGE_NUMBER || LINE_ID ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {channelOrder().map(id => {
                const c = {
                  line: { on: !!LINE_ID, href: lineHref, label: fill(M.connect, { app: 'LINE' }), external: true },
                  imessage: { on: !!IMESSAGE_NUMBER, href: imHref, label: fill(M.connect, { app: 'iMessage' }), external: false },
                  whatsapp: { on: !!BELLUH_NUMBER, href: waHref, label: fill(M.connect, { app: 'WhatsApp' }), external: true },
                  telegram: { on: !!TG_BOT, href: tgHref, label: fill(M.connect, { app: 'Telegram' }), external: true },
                  sms: { on: !!SMS_NUMBER, href: smsHref, label: M.connectText, external: false },
                }[id];
                if (!c.on) return null;
                const btn = compact ? 'min-h-[3.25rem] px-5 py-2 rounded-full bg-slate-100 text-slate-900 text-[16.5px] leading-tight font-semibold inline-flex items-center justify-center text-center' : PRESS_SOFT;
                return readyCode ? (
                  <a key={id} href={c.href(readyCode)} target={c.external ? '_blank' : undefined} rel="noreferrer" onClick={() => connect(id)} className={btn}>{c.label}</a>
                ) : (
                  <button key={id} onClick={() => connect(id)} className={btn}>{c.label}</button>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 font-semibold text-slate-900">{T.soon}</p>
          )}
        </>
      )}

      {!phone && code && (
        <div className="mt-4 rounded-[1.5rem] bg-white p-5 text-center">
          <p>{openLink && via === 'telegram' ? T.openedTg : openLink ? fill(T.opened, { app: appName }) : fill(T.sendTo, { app: appName })}</p>
          <div className="mt-2 flex items-center justify-center gap-1">
            <span className="font-display text-[2.1rem] tracking-[0.06em] text-slate-900">LINK {code}</span>
            <button
              aria-label={T.copy}
              onClick={async () => { try { await navigator.clipboard.writeText(`LINK ${code}`); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } }}
              className="w-12 h-12 flex items-center justify-center text-slate-900 hover:opacity-60"
            >
              {copied ? <Check size={22} /> : <Copy size={22} />}
            </button>
          </div>
          {openLink && <a href={openLink} target={via === 'sms' || via === 'imessage' ? undefined : '_blank'} rel="noreferrer" className={`mt-3 ${PRESS}`}>{fill(T.openApp, { app: appName })}</a>}
          <p className="text-[15px] mt-3">{T.codeWorks}</p>
        </div>
      )}

      {phone && <p>{fill(T.connectedTo, { where: phone.startsWith('tg:') ? 'Telegram' : phone.startsWith('line:') ? 'LINE' : phone })}</p>}

      {!compact && sorted.length > 0 && (
        <ul className="mt-4 rounded-[1.5rem] bg-white pl-5 pr-2 py-2">
          {sorted.map(({ o, days }) => (
            <li key={o.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="text-[16.5px] font-semibold text-slate-900 leading-snug">{o.label}</p>
                <p className="text-[15px] text-slate-600 mt-0.5 leading-snug">
                  {fill(P.withDate, { line: fmtDate(new Date(o.year && !o.repeats_yearly ? o.year : 2000, o.month - 1, o.day), { month: 'long', day: 'numeric', ...(!o.repeats_yearly && o.year ? { year: 'numeric' } : {}) }), by: days === 0 ? P.today : days === 1 ? P.tomorrow : fill(P.inDays, { n: days as number }) })}
                  {' '}{o.source_message === 'Planned together in Belluh' ? T.planned : o.source_message === 'From your About us dates' ? T.fromFacts : fill(T.toldUs, { date: fmtDate(new Date(o.mentioned_at), { month: 'short', day: 'numeric', year: 'numeric' }) })}
                </p>
              </div>
              <button aria-label={fill(T.remove, { label: o.label })} onClick={() => remove(o)} className="shrink-0 w-12 h-12 flex items-center justify-center hover:opacity-60"><Trash2 size={20} /></button>
            </li>
          ))}
        </ul>
      )}
    </SettingCard>
  );
};

export default WhatsAppDates;
