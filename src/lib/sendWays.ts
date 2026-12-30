// Where a phone's share sheet is missing (a computer, the browser inside Instagram or TikTok) a link is copied, and for a few seconds the apps people there
// text on are one tap away, with the words already in them. The names are the apps' own, so there's nothing to translate. What's offered goes by where
// somebody is, the most used first (docs/growth/global-decisions.md). Pure up to `offer`, so it’s tested (tests/place.test.ts).
import { placeHere } from '../i18n/place.ts';

type App = 'W' | 'L' | 'T' | 'M' | 'V' | 'S';
/** WhatsApp, LINE, Telegram, Messenger, Viber, texts. Korea writes on KakaoTalk, which takes a link only from a paste, and China on WeChat, the same: there it's the copy that counts. */
const BY = Object.fromEntries('JP LS|TW LM|TH LM|KR S|CN -|HK WT|MO WT|SG WT|MY WT|ID WTL|PH MVT|VN MTW|IN WT|BD WM|PK WM|LK WV|NP MVW|KH TM|MM VM|UZ T|KZ WT|GE WVM|AE WT|SA WT|QA WT|KW WT|BH WT|OM WT|JO WT|LB WT|EG WM|MA WM|TN MW|DZ MW|TR WT|IL WT|ZA WT|NG WT|KE WT|GH WT|US SWM|CA SWM|AU SMW|NZ MWS|GB WMS|IE WMS|FR WMS|PL MWS|DK MSW|SE SMW|NO MSW|HU MVW|GR VMW|BG VMW|RS VW|HR WV|LT MW|LV WM|EE MW|IS MS|MT MW|CY VW|CZ WMS|SK MW|SI VW'
  .split('|').map(x => { const [place, apps] = x.split(' '); return [place, apps === '-' ? [] : [...apps] as App[]]; })) as Record<string, App[]>;
const REST: App[] = ['W', 'T', 'S'];
export type Way = readonly [name: string, href: string];
export interface On { phone: boolean; apple: boolean }

/** At most three, and only the ones that open from here: Messenger and Viber take a link from outside only on a phone, a text needs a phone or a Mac */
export function waysFor(place: string | null, said: string, to: string, on: On): Way[] {
  // Words that end with their own link have it taken off, for the apps that want the two apart
  const url = to || (said.match(/https?:\/\/\S+$/)?.[0] ?? ''), text = to ? said : said.slice(0, said.length - url.length).trim(); if (!url) return [];
  const both = encodeURIComponent(`${text} ${url}`.trim()), link = encodeURIComponent(url);
  const all: Record<App, Way | null> = {
    W: ['WhatsApp', `https://wa.me/?text=${both}`], L: ['LINE', `https://line.me/R/share?text=${both}`], T: ['Telegram', `https://t.me/share/url?url=${link}&text=${encodeURIComponent(text)}`],
    M: on.phone ? ['Messenger', `fb-messenger://share/?link=${link}`] : null, V: on.phone ? ['Viber', `viber://forward?text=${both}`] : null, S: on.phone || on.apple ? [on.apple ? 'iMessage' : 'SMS', `sms:?&body=${both}`] : null,
  };
  return (BY[place ?? ''] ?? REST).map(a => all[a]).filter((x): x is Way => !!x).slice(0, 3);
}

let up: HTMLElement | null = null, timer = 0, last = 0;
/** Whoever goes on to something else is done sending */
const on = (e: Event) => { const t = e.target as Element | null; if (up && t && !up.contains(t) && t.closest?.('button, a, input, textarea')) down(); };
const down = () => { window.clearTimeout(timer); window.clearTimeout(last); up?.remove(); up = null; window.removeEventListener('popstate', down); window.removeEventListener('pointerdown', on, true); };
/** As low as it can be with a row to itself: nothing that's tapped, or that says something, under it or beside it */
function settle(box: HTMLElement): void {
  const tall = window.innerHeight, h = box.offsetHeight, taken: [number, number][] = [];
  for (const el of document.querySelectorAll<HTMLElement>('button, a, input, textarea, h1, .day-next, [role="status"], [data-consent]')) {
    if (box.contains(el) || el.closest('.two-note') || (el.getAttribute('role') === 'status' && !el.textContent?.trim())) continue; const r = el.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > tall) continue;
    const x = Math.min(window.innerWidth - 1, Math.max(0, r.left + r.width / 2)), top = document.elementFromPoint(x, Math.min(tall - 1, Math.max(0, r.top + r.height / 2))); if (top && !el.contains(top) && !top.contains(el) && getComputedStyle(el).pointerEvents !== 'none') continue;
    taken.push([tall - r.bottom - 8, tall - r.top + 8]);
  }
  let low = 16; for (let i = 0; i < 40; i++) { const hit = taken.find(([from, to]) => low < to && low + h > from); if (!hit) break; low = hit[1]; } if (low > tall * 0.55) low = 16;
  box.style.bottom = `calc(${Math.round(low)}px + env(safe-area-inset-bottom))`; box.style.visibility = '';
}
/** The apps, over whatever is on the screen, until one is tapped or ten seconds have gone. Without an address, it's the one the words end with. */
export function offer(text: string, url = ''): void {
  try {
    down(); const ua = navigator.userAgent, phone = window.matchMedia('(pointer: coarse)').matches, ways = waysFor(placeHere(), text, url, { phone, apple: /iPhone|iPad|Macintosh/.test(ua) }); if (!ways.length) return;
    const box = document.createElement('div'); box.className = 'send-ways'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', ways.map(w => w[0]).join(', ')); box.dataset.testid = 'send-ways';
    for (const [name, href] of ways) {
      const a = document.createElement('a'); a.textContent = name; a.href = href; a.rel = 'noopener noreferrer'; if (/^https/.test(href)) a.target = '_blank'; a.addEventListener('click', () => window.setTimeout(down, 60)); box.append(a);
    }
    const wait = () => { window.clearTimeout(timer); timer = window.setTimeout(down, 10_000); };
    box.addEventListener('pointerenter', () => window.clearTimeout(timer)); box.addEventListener('pointerleave', wait); box.addEventListener('focusin', () => window.clearTimeout(timer)); box.addEventListener('focusout', wait);
    box.style.visibility = 'hidden'; document.body.append(box); up = box; wait(); last = window.setTimeout(down, 30_000); /* even with a mouse left lying on them */ window.addEventListener('popstate', down); window.addEventListener('pointerdown', on, true);
    window.setTimeout(() => { if (up === box) settle(box); }, 140); // once the word that it's copied is there, so the two don't cover each other
  } catch { /* it's copied, which is what counts */ }
}
export const unoffer = down;
