// belluh.com/numbers: the ten founders' check with what people really do in it (docs/numbers.md). For whoever runs Belluh, so it's in English, nothing links to it, and it opens with a key
// after the # that the database knows the hash of. Counts, and what people wrote to us; nobody's name, and nothing anybody keeps in Belluh.
import React, { useCallback, useEffect, useState } from 'react';
import { overall, parts, rules, type Raw, type Spot } from '../lib/numbers';
import { supabaseKey, supabaseUrl } from '../lib/supabaseUrl';
import { webOrigin } from '../lib/address';
import { TONES } from '../lib/deck';
import Money from '../components/Money';

const KEY = 'belluh_numbers', ok = (k: string | null | undefined): k is string => !!k && /^[a-z2-9]{32}$/.test(k);
const ask = async <T,>(fn: string, args: object): Promise<T | null | undefined> => { try { const r = await fetch(`${supabaseUrl}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: supabaseKey }, body: JSON.stringify(args) }); return r.ok ? await r.json() : undefined; } catch { return undefined; } };
/** Every language the page a place's poster leads to is written in, by the folder it's in */
const POSTERS: [string, string][] = [['', 'English'], ['ar', 'Arabic'], ['bn', 'Bengali'], ['zh', 'Chinese, simplified'], ['zh-hk', 'Chinese, Hong Kong'], ['zh-tw', 'Chinese, Taiwan'], ['da', 'Danish'], ['nl', 'Dutch'], ['fr', 'French'], ['de', 'German'], ['he', 'Hebrew'], ['hi', 'Hindi'], ['id', 'Indonesian'], ['it', 'Italian'], ['ja', 'Japanese'], ['ko', 'Korean'], ['ms', 'Malay'], ['nb', 'Norwegian'], ['pl', 'Polish'], ['pt', 'Portuguese, Brazil'], ['pt-pt', 'Portuguese, Portugal'], ['ro', 'Romanian'], ['es', 'Spanish'], ['es-mx', 'Spanish, Mexico'], ['sv', 'Swedish'], ['th', 'Thai'], ['tr', 'Turkish'], ['vi', 'Vietnamese']];
const num = (n: number) => new Intl.NumberFormat('en').format(n), HOW = ['Wouldn’t miss it', 'A little', 'Very much'];

const Place: React.FC<{ s: Spot; k: string; onDone: () => void }> = ({ s, k, onDone }) => {
  const [lang, setLang] = useState(''), [copied, setCopied] = useState(false), link = `${webOrigin()}${lang ? `/${lang}` : ''}/day?at=${s.code}`;
  return <li className="num-place" data-testid={`place-${s.code}`}>
    <p className="font-display">{s.name}</p><p>{num(s.seats - s.left)} of {num(s.seats)} seats are taken. {num(s.said)} {s.said === 1 ? 'couple has' : 'couples have'} said their day.{s.open ? '' : ' Closed.'}</p>
    <div className="num-do"><select value={lang} onChange={e => setLang(e.target.value)} aria-label="Language of the poster">{POSTERS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
      <a href={`${link}&poster`} target="_blank" rel="noreferrer" className="deck-btn bg-slate-900 text-white hover:bg-black inline-flex items-center justify-center" data-testid="place-poster">Print the poster</a>
      <button type="button" className="word-link" onClick={() => void navigator.clipboard.writeText(link).then(() => setCopied(true))}>{copied ? 'Copied' : 'Copy the link'}</button>
      <button type="button" className="word-link" onClick={() => void ask('place_open', { p_key: k, p_name: s.name, p_seats: s.seats, p_open: !s.open }).then(onDone)}>{s.open ? 'Close it' : 'Open it again'}</button></div></li>;
};

const inWords = (tag: string | null): string | null => { try { return tag ? new Intl.DisplayNames('en', { type: 'language' }).of(tag) ?? null : null; } catch { return null; } };
interface Heard { ref: string; how: 0 | 1 | 2; why: string; lang: string | null; on: string; /** Theirs is the last word, so it's ours to answer */ turn: boolean; talk: { ours: boolean; text: string; on: string }[] }
/** What somebody wrote, what's been said since, and room to answer. Who they are isn't here: a number of its own stands for them, and only the database knows whose. */
const One: React.FC<{ x: Heard; k: string; onDone: () => void }> = ({ x, k, onDone }) => {
  const [open, setOpen] = useState(false), [text, setText] = useState(''), [busy, setBusy] = useState(false), [note, setNote] = useState<string | null>(null), lang = inWords(x.lang);
  const send = async (e: React.FormEvent) => { e.preventDefault(); if (!text.trim() || busy) return; setBusy(true); const r = await ask<boolean>('talk_back', { p_key: k, p_ref: x.ref, p_text: text.trim() }); setBusy(false); if (r !== true) { setNote('It wasn’t sent. Try again.'); return; } setText(''); setOpen(false); setNote(null); onDone(); };
  return <li data-testid="heard" data-turn={x.turn ? '' : undefined}><p>{x.why}</p><small>{HOW[x.how]}, {x.on}{lang ? `, ${lang}` : ''}</small>
    {x.talk.map((t, i) => <div key={i} className="num-talk" data-ours={t.ours ? '' : undefined}><p>{t.text}</p><small>{t.ours ? 'You' : 'They'}, {t.on}</small></div>)}
    {open ? <form onSubmit={e => void send(e)} className="num-back"><textarea value={text} onChange={e => setText(e.target.value.slice(0, 1000))} rows={3} aria-label="Your answer" autoFocus data-testid="back-text" /><button type="submit" disabled={busy || !text.trim()} className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="back-send">Send it</button></form> : <button type="button" className="word-link" onClick={() => setOpen(true)} data-testid="back-open">{x.turn ? 'Write back' : 'Write again'}</button>}
    {note && <p role="alert">{note}</p>}</li>;
};

const Numbers: React.FC = () => {
  const [k, setK] = useState<string | null>(null), [raw, setRaw] = useState<Raw | null | undefined>(null), [name, setName] = useState(''), [seats, setSeats] = useState('100'), [note, setNote] = useState<string | null>(null), [shut, setShut] = useState(false), [heard, setHeard] = useState<Heard[]>([]);
  useEffect(() => { const h = new URLSearchParams(window.location.hash.slice(1)).get('k'); let v = ok(h) ? h : null; try { if (v) localStorage.setItem(KEY, v); else v = localStorage.getItem(KEY); } catch { /* storage off: the link opens it every time */ } if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname); if (ok(v)) setK(v); else setShut(true); document.title = 'Belluh in numbers'; }, []);
  const load = useCallback(() => { if (k) void ask<Raw>('numbers', { p_key: k }).then(r => { if (r === null) setShut(true); else setRaw(r); }); }, [k]), hear = useCallback(() => { if (k) void ask<Heard[]>('talks', { p_key: k }).then(r => { if (r) setHeard(r); }); }, [k]);
  useEffect(load, [load]); useEffect(hear, [hear]);
  if (shut) return <main className="num" style={{ background: TONES.paper.bg }}><h1 className="font-display">This page needs its key.</h1><p>It’s in the link that was sent to whoever runs Belluh.</p></main>;
  if (raw === undefined) return <main className="num" style={{ background: TONES.paper.bg }}><h1 className="font-display">The numbers couldn’t be reached.</h1><button type="button" onClick={load} className="deck-btn bg-slate-900 text-white">Try again</button></main>;
  if (!raw) return <main className="num" style={{ background: TONES.paper.bg }} aria-busy="true" />;
  const list = rules(raw), used = parts(raw).filter(p => p.n || raw.late), open = async (e: React.FormEvent) => { e.preventDefault(); const n = Math.round(Number(seats)); if (name.trim().length < 2 || !(n >= 1 && n <= 1000)) { setNote('It needs a name, and between 1 and 1,000 seats.'); return; } const r = await ask<Spot & { bad?: boolean }>('place_open', { p_key: k, p_name: name, p_seats: n, p_open: true }); if (!r || r.bad) { setNote('It couldn’t be opened.'); return; } setNote(`${r.name} is open.`); setName(''); load(); };
  return <main className="num font-sans text-slate-900" style={{ background: TONES.paper.bg }} data-testid="numbers">
    <header><h1 className="font-display"><b data-testid="overall">{overall(list).toFixed(1)}</b> out of ten</h1><p>Counted, not judged: what people did, against what each of the ten would want to see. Whatever nobody can say yet counts as nothing. {num(raw.people)} {raw.people === 1 ? 'person' : 'people'}, {num(raw.couples)} {raw.couples === 1 ? 'couple' : 'couples'}, {num(raw.couples_week)} of them new in the last seven days.</p></header>
    <ol className="num-rules">{list.map(x => <li key={x.who} data-testid="rule"><b className="font-display" aria-label={x.score === null ? 'Too early to say' : `${x.score} out of ten`}>{x.score === null ? '?' : x.score % 1 ? x.score.toFixed(1) : x.score}</b><div><h2 className="font-display">{x.asks}</h2><p>{x.now}{x.more ? ` ${num(x.more)} more ${x.kind}, and it can be said.` : ''}</p><p className="num-ten">{x.who}. A ten: {x.ten.charAt(0).toLowerCase() + x.ten.slice(1)}</p></div></li>)}</ol>
    <Money k={k!} />
    <section><h2 className="font-display">Places</h2><p>The first couples of a place have Duo for good, for nothing. It costs what planning for them costs, so open one at a time. Its poster is made for you.</p>
      <form onSubmit={e => void open(e)} className="num-open"><input value={name} onChange={e => setName(e.target.value)} placeholder="UCLA" aria-label="Name of the place" maxLength={60} data-testid="open-name" /><input value={seats} onChange={e => setSeats(e.target.value)} inputMode="numeric" aria-label="Seats" maxLength={4} data-testid="open-seats" /><button type="submit" className="deck-btn bg-slate-900 text-white hover:bg-black" data-testid="open-go">Open it</button></form>{note && <p role="status" className="num-note">{note}</p>}
      <ul className="num-places">{raw.places.map(s => <Place key={s.code} s={s} k={k!} onDone={load} />)}</ul></section>
    <section><h2 className="font-display">What’s opened</h2>{used.length && raw.late ? <><p>By the {num(raw.late)} {raw.late === 1 ? 'person' : 'people'} who’ve been here for more than a week and allow it to be counted, in the last 28 days. What’s at the bottom is what to take out first.</p><ul className="num-parts">{used.map(p => <li key={p.name}><span>{p.name}</span><i style={{ width: `${Math.max(1, p.share * 100)}%`, background: p.share >= .25 ? '#0f172a' : '#94a3b8' }} /><b>{num(p.n)}</b></li>)}</ul></> : <p>Nobody has been here for more than a week yet, or nobody who allows it to be counted.</p>}</section>
    <section><h2 className="font-display">What they’d miss</h2>{heard.length ? <><p>Answer every one of them yourself while you still can. They get it in Belluh, from “the people who make Belluh”, so sign it with your name. Whoever’s waiting for you is on top.</p><ul className="num-said">{heard.map(x => <One key={x.ref} x={x} k={k!} onDone={hear} />)}</ul></> : <p>Nobody has written anything yet. It’s asked once, two weeks in, of couples who are both here.</p>}</section>
  </main>;
};
export default Numbers;
