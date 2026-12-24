// The days going by while the page is read: it opens on day 1 and ends on day 10,957, and a small bar at the top counts the ones in
// between, and leaves again once the scrolling stops. The one button on it puts their names on the page, or sends it to the other
// one. Someone who opened that link is told who it's from before anything else.
import React, { useEffect, useRef, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import table from '../../i18n/ui/two';
import deckUi from '../../i18n/ui/deck';
import { sendTwo, toNames } from './Names';
import { widest } from '../../lib/ems';
import { dayAt, LAST_DAY, useTwo } from '../../lib/two';

const DayBar: React.FC = () => {
  const W = useUi(table), K = useUi(deckUi), { f, num, at } = useI18n(), two = useTwo();
  const [show, setShow] = useState<'' | 'hello' | 'days'>(''), [copied, setCopied] = useState(false), day = useRef<HTMLSpanElement>(null), said = useRef(0);
  const say = (n: number) => f(K.day, { n: num(n) }), sayRef = useRef(say); sayRef.current = say;
  const hello = !!two?.by, helloRef = useRef(hello), box = useRef<HTMLDivElement>(null); helloRef.current = hello;
  useEffect(() => {
    let raf = 0, typing = false, moved = false, rest = 0;
    const draw = () => {
      raf = 0;
      const a = document.getElementById('days'), z = document.getElementById('day-last'); if (!a || !z) return;
      const h = window.innerHeight, from = a.getBoundingClientRect().top - h * 0.35, to = z.getBoundingClientRect().top - h * 0.86, n = dayAt(-from / (to - from));
      const among = !typing && from <= 0 && to > 0;
      setShow(among ? (moved ? 'days' : '') : !typing && helloRef.current && window.scrollY < h * 0.8 ? 'hello' : '');
      if (n !== said.current && day.current) { said.current = n; day.current.textContent = sayRef.current(n); }
    };
    // The days go by while they scroll; stopping to read leaves the page to itself, unless they're on their way to the button
    const stop = () => { if (box.current?.matches(':hover, :focus-within')) { rest = window.setTimeout(stop, 900); return; } moved = false; on(); };
    const on = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const scrolled = () => { moved = true; window.clearTimeout(rest); rest = window.setTimeout(stop, 2600); on(); };
    // Out of the way of anyone who's typing
    const focus = (e: FocusEvent) => { typing = e.type === 'focusin' && /^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement).tagName); on(); };
    draw(); window.addEventListener('scroll', scrolled, { passive: true }); window.addEventListener('resize', on); document.addEventListener('focusin', focus); document.addEventListener('focusout', focus);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(rest); window.removeEventListener('scroll', scrolled); window.removeEventListener('resize', on); document.removeEventListener('focusin', focus); document.removeEventListener('focusout', focus); };
  }, [hello]);
  useEffect(() => { if (day.current && said.current) day.current.textContent = say(said.current); }, [K, two]);
  useEffect(() => { if (!copied) return; const id = window.setTimeout(() => setCopied(false), 3200); return () => window.clearTimeout(id); }, [copied]);

  const btn = 'h-9 px-4 rounded-full bg-white text-slate-900 text-[14.5px] font-semibold whitespace-nowrap max-w-[13.5rem] overflow-hidden text-ellipsis hover:bg-slate-100';
  return (
    <div ref={box} className={`day-bar ${show ? 'day-bar-in' : ''}`} {...(show ? {} : { inert: '' })} data-testid="day-bar">
      {show === 'hello' && two
        ? <button type="button" onClick={toNames} className="day-bar-pill !px-6 text-[16px] font-semibold">{f(W.got, { name: two.them })}</button>
        : (
          <div className="day-bar-pill">
            <span ref={day} aria-hidden="true" className="font-display text-[1.45rem] leading-none text-center" style={{ minWidth: `calc(${widest([say(LAST_DAY)])} * 1em)` }}>{say(1)}</span>
            {two
              ? <button type="button" onClick={async () => setCopied(await sendTwo(two, at('/'), W.share))} className={btn}>{copied ? f(W.copied, { name: two.them }) : f(K.sendTo, { name: two.them })}</button>
              : <button type="button" onClick={toNames} className={btn}>{W.add}</button>}
          </div>
        )}
    </div>
  );
};
export default DayBar;
