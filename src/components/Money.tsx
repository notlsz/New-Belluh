// "Taking money" on belluh.com/numbers (docs/payments.md, "Switch it on"): whoever runs Belluh pastes the secret key of their own Stripe account, once. It goes straight to the server
// (supabase/functions/belluh-keys), is locked away there, and nothing here is ever told what it was.
import React, { useCallback, useEffect, useState } from 'react';
import { duoIn, money } from '../../supabase/functions/_shared/prices';
import { supabaseKey, supabaseUrl } from '../lib/supabaseUrl';

interface Stands { on: boolean; by: 'here' | 'github' | null; name: string; account: string; since: string | null; heard: string | null; was: string | null; paying: number; test: { name: string; heard: string | null } | null; no?: string }
const call = async <T,>(k: string, action: string, more: object = {}): Promise<T | null> => { try { const r = await fetch(`${supabaseUrl}/functions/v1/belluh-keys`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: supabaseKey }, body: JSON.stringify({ k, action, ...more }) }); return r.ok ? await r.json() : null; } catch { return null; } };
const day = (s: string) => new Date(s).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }), couples = (n: number) => (n ? `${n} ${n === 1 ? 'couple pays' : 'couples pay'}` : 'Nobody pays yet');
const WHY: Record<string, (s: Stands) => string> = {
  publishable: () => 'That’s the publishable key. The secret one starts with sk_.', shape: () => 'That isn’t a Stripe key. It starts with sk_live_ or sk_test_.', unknown: () => 'Stripe doesn’t know this key. Copy it again, all of it.',
  may: () => 'This key isn’t allowed to do everything Belluh needs. Use the secret key, not a restricted one.', charges: () => 'Stripe can’t take payments for this account yet. It has a question for you in your Stripe dashboard.',
  account: s => `Real money goes to ${s.name || s.was || 'another account'}, and this page can’t send it anywhere else.`, github: () => 'There’s a key on GitHub, and that one comes first.', paying: s => `${couples(s.paying)} by the month or the year. End those at Stripe first.`, down: () => 'Stripe didn’t answer. Try again in a minute.',
};

const Money: React.FC<{ k: string }> = ({ k }) => {
  const [s, setS] = useState<Stands | null | undefined>(undefined), [key, setKey] = useState(''), [busy, setBusy] = useState(false), [no, setNo] = useState<string | null>(null), [tried, setTried] = useState<{ paid: boolean; heard: boolean } | 'wait' | null>(null), [sure, setSure] = useState(false), [session] = useState(() => new URLSearchParams(window.location.search).get('tried'));
  const ask = useCallback(async (action: string, more?: object) => { setBusy(true); setNo(null); const r = await call<Stands>(k, action, more); setBusy(false); setSure(false); if (!r) { if (action === 'look') setS(null); else setNo('Belluh’s server didn’t answer. Try again in a minute.'); return; } setS(r); if (r.no) setNo((WHY[r.no] ?? WHY.down)(r)); }, [k]);
  useEffect(() => { void ask('look'); }, [ask]);
  // Back from Stripe's own page: is it paid there, and did Stripe tell us? The second takes a moment.
  useEffect(() => { if (!session) return; window.history.replaceState(window.history.state, '', window.location.pathname); let off = false, n = 0; setTried('wait');
    const look = async () => { const r = await call<{ paid: boolean; heard: boolean }>(k, 'tried', { session }); if (off) return; if ((!r?.paid || !r.heard) && n++ < 9) { setTimeout(() => void look(), 2000); return; } setTried({ paid: !!r?.paid, heard: !!r?.heard }); }; void look(); return () => { off = true; }; }, [k, session]);
  const hand = (e: React.FormEvent) => { e.preventDefault(); const it = key.trim(); if (!it || busy) return; setKey(''); void ask('hand', { key: it }); };
  const walk = async () => { setBusy(true); setNo(null); const r = await call<{ url?: string }>(k, 'try'); setBusy(false); if (r?.url) window.location.assign(r.url); else setNo(WHY.down(s!)); };
  if (s === undefined) return null; const p = duoIn('US'), $ = (n: number) => money(n, p.currency, 'en-US');
  const form = <form onSubmit={hand} className="num-open is-key"><input type="password" value={key} onChange={e => setKey(e.target.value)} placeholder="sk_live_…" aria-label="Your Stripe secret key" autoComplete="off" spellCheck={false} autoCapitalize="off" data-1p-ignore data-lpignore="true" maxLength={300} data-testid="stripe-key" /><button type="submit" disabled={busy || !key.trim()} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="stripe-hand">{busy ? 'One moment' : s?.test ? 'Use this one' : 'Switch it on'}</button></form>;
  const said = no && <p role="alert" data-testid="money-no">{no}</p>;
  return <section data-testid="money"><h2 className="font-display">Taking money</h2>
    {tried && !s?.on && <p role="status" data-testid="tried">{tried === 'wait' ? 'Asking Stripe.' : tried.paid && tried.heard ? 'It works: it’s paid, and Stripe told Belluh. Paste the real key and it’s on.' : tried.paid ? 'It’s paid, but Stripe hasn’t told Belluh yet. Paste the test key once more and walk through it again.' : 'That checkout wasn’t finished.'}</p>}
    {s === null ? <p>The server couldn’t say. <button type="button" className="word-link" onClick={() => void ask('look')}>Ask again</button></p> : s.on ? <>
      <p data-testid="money-on">On. It goes to {s.name || 'your account'} at Stripe{s.account ? `, the one that ends in ${s.account}` : ''}. {couples(s.paying)}.{s.by === 'here' && s.since ? ` Switched on ${day(s.since)}.` : ''}{s.by === 'here' ? s.heard ? ` Stripe last wrote to Belluh on ${day(s.heard)}.` : ' Stripe writes to Belluh from the first payment on.' : ''}</p>
      {s.by === 'here' && <div className="num-do">{sure ? <><button type="button" disabled={busy} onClick={() => void ask('off')} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="stripe-off-yes">Everything is free again</button><button type="button" className="word-link" onClick={() => setSure(false)}>Leave it on</button></> : <button type="button" className="word-link" onClick={() => setSure(true)} data-testid="stripe-off">Switch it off</button>}</div>}{said}</>
      : <><p data-testid="money-off">Belluh can’t take any yet, so everything in it is free. Paste the secret key of your Stripe account and it can, a minute later. From then on a couple’s first two evenings are free, and Duo is {$(p.month)} a month, {$(p.year)} a year or {$(p.ever)} once, in their own money, everywhere but the European Economic Area.</p>
        {s.test && <><p data-testid="money-test">There’s a test key from {s.test.name || 'your account'}. Nobody is asked to pay with it. Walk through a checkout yourself: the card is 4242 4242 4242 4242, with any later date and any code.</p><div className="num-do"><button type="button" disabled={busy} onClick={() => void walk()} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="stripe-try">Walk through it</button><button type="button" className="word-link" onClick={() => void ask('off', { test: true })}>Forget the test key</button></div></>}
        {form}{said}<p className="num-ten">It’s in Stripe under Developers, API keys. One that starts with sk_test_ asks nobody for money and lets you walk through a checkout first. It’s locked away on the server and never shown again.</p></>}
  </section>;
};
export default Money;
