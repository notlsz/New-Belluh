// belluh.com/try: all of Belluh without signing up for any of it (docs/try.md). Two people we made up, a month they've had, and both of them are you.
import React, { useEffect, useState } from 'react';
import { useI18n, useUi } from '../i18n';
import words from '../i18n/ui/try';
import shell from '../i18n/ui/shell';
import Title, { Lead } from '../components/front/Title';
import { Emoji } from '../lib/emoji3d';
import { letterFace } from '../lib/two';
import { listFor } from '../lib/word/where';
import { ACTS } from '../lib/kiss/kiss';
import { actAt } from '../lib/kiss/where';
import { moveIn, trying } from '../lib/try';
import { trackEvent } from '../services/analytics';

const PICS = ['💋', '🤫', '✏️', '✨'], ACT_PICS = ['💋', '🫂', '🤝'];
const Try: React.FC = () => {
  const T = useUi(words), S = useUi(shell).app, { d, f, lang, country, place, own } = useI18n(), [at, setAt] = useState<'ready' | 'in' | 'no'>('ready'), names: [string, string] = [d.common.me, d.common.partner], act = actAt(place, own), i = ACTS.indexOf(act), say = { them: names[1] };
  useEffect(() => { document.title = `${T.docTitle} | Belluh`; if (trying()) window.location.replace('/'); }, [T]);
  const go = async () => {
    setAt('in'); trackEvent('try_open'); const html = document.documentElement.lang, ok = await moveIn(names, { lines: T.lines, birthday: name => f(T.birthday, { name }), met: S.dayWeMet }, { list: listFor({ lang, country, place, mine: own }), lang: /^[a-z]{2}(-[A-Z]{2})?$/.test(html) ? html : 'en', country: place, act }).catch(() => false);
    if (!ok) setAt('no');
  };
  const tips = [T.kiss[i], ...T.tips.map(x => f(x, say))];
  return (
    <main className="try-page font-sans text-slate-900" data-testid="try-page">
      <div className="page-x try-in">
        <a href="/" className="word-mark" aria-label="Belluh"><span className="font-display">Belluh</span></a>
        <div className="flex -space-x-4 rtl:space-x-reverse" aria-hidden="true">{names.map((n, k) => <img key={k} src={letterFace(n, k as 0 | 1)} alt="" className="h-[5.5rem] w-[5.5rem] rounded-full border-4 border-white object-cover" />)}</div>
        <Title first className="mt-6">{T.title}</Title><Lead className="mt-4 max-w-xl text-slate-800">{T.lead}</Lead>
        <button type="button" disabled={at === 'in'} onClick={() => void go()} className="deck-btn mt-7 w-full max-w-sm bg-slate-900 text-white hover:bg-black" data-testid="try-go">{at === 'in' ? T.wait : T.go}</button>
        <p className="mt-3 text-[1rem] font-medium" role="status" data-testid="try-said">{at === 'no' ? T.fail : T.free}</p>
        <h2 className="mt-14 font-display text-[1.9rem] leading-none">{T.tipsT}</h2>
        <ul className="mt-5 grid gap-4">{tips.map((x, k) => <li key={k} className="grid grid-cols-[2.6rem_1fr] items-center gap-3 text-[1.0625rem] leading-snug font-medium"><Emoji e={k ? PICS[k] : ACT_PICS[i]} size="2.2rem" now /><span>{x}</span></li>)}</ul>
      </div>
    </main>
  );
};
export default Try;
