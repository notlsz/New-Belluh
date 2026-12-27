// Belluh by text, shared by WhatsApp, SMS and Telegram. After a one-tap link, texting Belluh is talking to the same Belluh as in the app
// (same thread, memory and tools), plus short replies: SEND/DISCARD a note, 1-3/NONE for a plan, DID IT/NOT YET/SKIP,
// LIST/FORGET dates, STOP/START. Each webhook verifies its provider's signature, then hands every message here.

import {
  parseCommand, localDateParts, listReply, HELP_TEXT, NOT_LINKED_TEXT, NOT_LINKED_SMS_TEXT, NOT_LINKED_TELEGRAM_TEXT, NOT_LINKED_IMESSAGE_TEXT, NOT_LINKED_LINE_TEXT, type StoredOccasion,
} from './occasions.ts';
import { sendText } from './whatsapp.ts';
import { sendSms } from './sms.ts';
import { sendTelegram, telegramChat, quickReplies } from './telegram.ts';
import { sendLine, lineUser } from './line.ts';
import { sendLinq } from './linq.ts';
import { db, loadCtx, weekAction } from './agentdb.ts';
import { readDateReply } from './datewords.ts';
import { waitingOn, dateByText } from './datesdb.ts';
import { plainly } from './plainwords.ts';
import { readerTag } from './localize.ts';
import { chat, sendNote, planRespond, checkin, offerRespond, bookingDone, latestPrepared, placeCall } from './agentcore.ts';

export type Channel = 'whatsapp' | 'sms' | 'telegram' | 'imessage' | 'line';
export interface Inbound { channel: Channel; id: string; phone: string; sentAt: string; text: string; kind: string }

interface Link { user_id: string; timezone: string; reminders_enabled: boolean }

const CONNECT_AGAIN: Record<Channel, string> = { whatsapp: 'Connect WhatsApp', sms: 'Connect by text', telegram: 'Connect Telegram', imessage: 'Connect iMessage', line: 'Connect LINE' };
const NOT_LINKED: Record<Channel, string> = { whatsapp: NOT_LINKED_TEXT, sms: NOT_LINKED_SMS_TEXT, telegram: NOT_LINKED_TELEGRAM_TEXT, imessage: NOT_LINKED_IMESSAGE_TEXT, line: NOT_LINKED_LINE_TEXT };

/** Sends on whichever app the person is using; a Telegram chat is stored as "tg:<chat id>". */
export async function sendOn(channel: string | null, to: string, body: string): Promise<string | null> {
  const tg = telegramChat(to), ln = lineUser(to);
  if (channel === 'telegram' || tg) return tg ? sendTelegram(tg, body) : null;
  if (channel === 'line' || ln) return ln ? sendLine(ln, body, quickReplies(body)) : null;
  if (channel === 'imessage') return sendLinq(to, body);
  return channel === 'sms' ? sendSms(to, body) : sendText(to, body);
}

async function reply_(m: Inbound, userId: string | null, body: string) {
  const id = await sendOn(m.channel, m.phone, body);
  await db.from('whatsapp_messages').insert({ user_id: userId, direction: 'out', wa_message_id: id, phone_e164: m.phone, body, channel: m.channel });
}

async function handleLink(m: Inbound, code: string) {
  const { data: link } = await db.from('whatsapp_links').select('user_id, link_code_expires').eq('link_code', code).maybeSingle();
  if (!link || new Date(link.link_code_expires) < new Date()) {
    return reply_(m, null, `That code has expired or is wrong. Open Belluh, go to Me → Settings, and tap ${CONNECT_AGAIN[m.channel]} again.`);
  }
  // A number belongs to one account: release it from any earlier one first
  await db.from('whatsapp_links').update({ phone_e164: null }).eq('phone_e164', m.phone).neq('user_id', link.user_id);
  await db.from('whatsapp_links').update({
    phone_e164: m.phone, channel: m.channel, linked_at: new Date().toISOString(), last_inbound_at: new Date().toISOString(),
    link_code: null, link_code_expires: null,
  }).eq('user_id', link.user_id);
  await db.from('whatsapp_messages').update({ user_id: link.user_id }).eq('phone_e164', m.phone).is('user_id', null);
  return reply_(m, link.user_id, "You're connected ✓\n\n" + HELP_TEXT);
}

/** Anything that isn't a short command is a message to Belluh: same thread, memory and tools as the app. */
async function talk(m: Inbound, link: Link, text: string) {
  const ctx = await loadCtx(link.user_id, link.timezone);
  const { messages } = await chat(ctx, text, 'chat', m.channel) as { messages: any[] };
  const reply = [...messages].reverse().find(x => x?.role === 'belluh')?.body ?? plainly([], { wrote: [text], tag: await readerTag(db, ctx.userId), country: ctx.country });
  const draft = messages.find(x => x?.role === 'note_draft');
  const extra = draft ? `\n\nNote to ${ctx.partnerName ?? 'your partner'}:\n"${draft.body}"\n\nReply SEND to send it, or DISCARD.` : '';
  const last = [...messages].reverse().find(x => x?.role === 'belluh');
  const cards = (last?.meta?.bookings ?? []) as { label: string; confirm?: string; seller?: string; call?: { place: string; status: string } }[];
  const callable = cards.find(c => c.call?.status === 'ready');
  const booked = !draft && cards.length ? (callable
    ? `\n\nReply CALL and I'll phone ${callable.call!.place} and book it for you, or BOOKED once you've done it yourself.`
    : cards[0].confirm === 'checkout' ? `\n\nOnce you've paid, I'll get the confirmation from ${cards[0].seller ?? 'the shop'} myself and let you know.`
    : `\n\nReply ${cards[0].label === 'I booked it' ? 'BOOKED' : 'ORDERED'} once it's done and I'll add it to your calendar and remind you.`) : '';
  // Links Belluh found (a table to book, gift ideas) come after the reply, one per line
  const links = (([...messages].reverse().find(x => x?.role === 'belluh')?.meta?.links ?? []) as { label: string; url: string }[])
    .map(l => `${l.label}: ${l.url}`).join('\n');
  return reply_(m, link.user_id, reply + (links ? `\n\n${links}` : '') + extra + booked);
}

/** SEND / DISCARD: the note Belluh just drafted. */
async function noteAction(m: Inbound, link: Link, send: boolean) {
  const { data: d } = await db.from('agent_messages').select('id, meta').eq('user_id', link.user_id).eq('role', 'note_draft')
    .eq('meta->>status', 'draft').gte('created_at', new Date(Date.now() - 2 * 864e5).toISOString())
    .order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (!d) return talk(m, link, m.text);
  if (!send) {
    await db.from('agent_messages').update({ meta: { ...(d.meta as object), status: 'discarded' } }).eq('id', d.id);
    return reply_(m, link.user_id, "Okay, I won't send it.");
  }
  const ctx = await loadCtx(link.user_id, link.timezone);
  const r = await sendNote(ctx, d.id);
  return reply_(m, link.user_id, r.status === 200 ? `Sent to ${ctx.partnerName ?? 'your partner'} ✓` : (r.body?.error ?? "Couldn't send it. Try again in the app."));
}

/** 1 / 2 / 3 / NONE: answering the plan your partner sent. */
async function planAnswer(m: Inbound, link: Link, option: number | null, note: string) {
  const { data: p } = await db.from('plans').select('id, options').eq('partner_id', link.user_id).eq('status', 'proposed')
    .order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (!p) return talk(m, link, m.text);
  const opts = p.options as { id: string }[];
  if (option !== null && !opts[option - 1]) return reply_(m, link.user_id, `Reply a number from 1 to ${opts.length}, or NONE.`);
  const ctx = await loadCtx(link.user_id, link.timezone);
  const r = await planRespond(ctx, p.id, option === null ? null : opts[option - 1].id, note);
  const text = (r.body?.messages ?? []).map((x: any) => x?.body).filter(Boolean).join('\n') || r.body?.error || 'Done.';
  return reply_(m, link.user_id, text);
}

/** DID IT / NOT YET / SKIP: this week's thing to try together. */
async function weekAnswer(m: Inbound, link: Link, status: string) {
  const ctx = await loadCtx(link.user_id, link.timezone);
  const { action } = await weekAction(ctx).catch(() => ({ action: null }));
  if (!action) return talk(m, link, m.text);
  const r = await checkin(ctx, action.id, status);
  const text = (r.body?.messages ?? []).map((x: any) => x?.body).filter(Boolean).join('\n') || 'Got it ✓';
  return reply_(m, link.user_id, text);
}

/** PLAN IT / NOT NOW: Belluh's latest offer (a birthday coming up, say). */
async function offerAnswer(m: Inbound, link: Link, accept: boolean) {
  const { data: o } = await db.from('agent_messages').select('id').eq('user_id', link.user_id).eq('meta->>kind', 'offer')
    .eq('meta->>status', 'open').gte('created_at', new Date(Date.now() - 7 * 864e5).toISOString())
    .order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (!o) return talk(m, link, m.text);
  const ctx = await loadCtx(link.user_id, link.timezone);
  const r = await offerRespond(ctx, o.id, accept, m.channel);
  const msgs = (r.body?.messages ?? []) as any[];
  const reply = [...msgs].reverse().find(x => x?.role === 'belluh');
  const links = ((reply?.meta?.links ?? []) as { label: string; url: string }[]).map(l => `${l.label}: ${l.url}`).join('\n');
  return reply_(m, link.user_id, (reply?.body ?? (accept ? 'On it.' : "Okay. I'll leave it.")) + (links ? `\n\n${links}` : ''));
}

async function handleForget(m: Inbound, link: Link, query: string) {
  const { data: matches } = await db.from('occasions')
    .select('id, label, month, day').eq('user_id', link.user_id).ilike('label', `%${query.replace(/[%_\\]/g, '')}%`);
  if (!matches?.length) return talk(m, link, m.text); // not a date: maybe a memory, which Belluh handles
  if (matches.length > 1) {
    const names = matches.slice(0, 10).map(x => x.label).join('\n');
    return reply_(m, link.user_id, `A few dates match "${query}":\n${names}\n\nSend FORGET with the full name of the one to remove.`);
  }
  await db.from('occasions').delete().eq('id', matches[0].id);
  return reply_(m, link.user_id, `Forgotten: ${matches[0].label}.`);
}

export async function handleInbound(m: Inbound) {
  // Providers retry deliveries; the unique message id makes each one count once
  const { error: dupErr } = await db.from('whatsapp_messages').insert({
    direction: 'in', wa_message_id: m.id, phone_e164: m.phone, body: m.text || `[${m.kind}]`, channel: m.channel,
  });
  if (dupErr) return; // already handled

  const cmd = parseCommand(m.text);
  if (cmd.type === 'link') return handleLink(m, cmd.code);

  const { data: link } = await db.from('whatsapp_links')
    .select('user_id, timezone, reminders_enabled').eq('phone_e164', m.phone).maybeSingle<Link>();
  if (!link) return reply_(m, null, NOT_LINKED[m.channel]);

  // Replies and reminders go to whichever app they texted from last
  await db.from('whatsapp_links').update({ last_inbound_at: new Date().toISOString(), channel: m.channel }).eq('user_id', link.user_id);
  await db.from('whatsapp_messages').update({ user_id: link.user_id }).eq('wa_message_id', m.id);

  if (!m.text) return reply_(m, link.user_id, 'I can only read text here for now. Photos and voice notes work in the Belluh app.');

  // An answer to the evening Bella planned for them ("IN", "ANOTHER, cheaper", "NOT THIS WEEK"), or to "how was it?"
  if (cmd.type === 'capture' && m.text.length <= 160 && (readDateReply(m.text, 'idea') || readDateReply(m.text, 'after'))) {
    const ctx = await loadCtx(link.user_id, link.timezone), w = await waitingOn(ctx), d = w && readDateReply(m.text, w.asked);
    if (w && d) return reply_(m, link.user_id, await dateByText(ctx, d, w.night));
  }

  switch (cmd.type) {
    case 'help': return reply_(m, link.user_id, HELP_TEXT);
    case 'stop':
      await db.from('whatsapp_links').update({ reminders_enabled: false }).eq('user_id', link.user_id);
      return reply_(m, link.user_id, "Paused. I won't message you first (reminders, plans, notes) until you text START. You can still text me anytime.");
    case 'start':
      await db.from('whatsapp_links').update({ reminders_enabled: true }).eq('user_id', link.user_id);
      return reply_(m, link.user_id, "I'm back on: reminders a week before and on the day, plus plans and notes from your partner.");
    case 'list': {
      const { data } = await db.from('occasions')
        .select('id, label, kind, month, day, year, repeats_yearly, mentioned_at').eq('user_id', link.user_id);
      return reply_(m, link.user_id, listReply((data ?? []) as StoredOccasion[], localDateParts(new Date(), link.timezone), link.timezone));
    }
    case 'forget': return handleForget(m, link, cmd.query);
    case 'send_note': return noteAction(m, link, true);
    case 'discard_note': return noteAction(m, link, false);
    case 'pick': return planAnswer(m, link, cmd.option, '');
    case 'none': return planAnswer(m, link, null, cmd.note);
    case 'checkin': return weekAnswer(m, link, cmd.status);
    case 'offer': return offerAnswer(m, link, cmd.accept);
    case 'booked': {
      const ctx = await loadCtx(link.user_id, link.timezone);
      const id = await latestPrepared(link.user_id);
      if (!id) return reply_(m, link.user_id, "I don't have anything waiting to be booked. Ask me for a table, flowers or a gift and I'll get it ready.");
      const r = await bookingDone(ctx, id, true);
      return reply_(m, link.user_id, r.body?.message?.body ?? 'Done.');
    }
    case 'call': {
      const ctx = await loadCtx(link.user_id, link.timezone);
      const { data } = await db.from('bookings').select('id').eq('user_id', link.user_id).eq('status', 'prepared').eq('call_status', 'ready')
        .gte('created_at', new Date(Date.now() - 7 * 86_400_000).toISOString()).order('created_at', { ascending: false }).limit(1);
      if (!data?.[0]) return talk(m, link, m.text);
      const r = await placeCall(ctx, data[0].id);
      return reply_(m, link.user_id, r.body?.message?.body ?? r.body?.error ?? "I'm on it.");
    }
    case 'capture': return talk(m, link, cmd.text);
  }
}
