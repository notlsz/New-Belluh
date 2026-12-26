// "Happy New ████!" on its way out: the picture, and the line that goes with it (docs/dont-say-it.md). Used by the front page and by the word's own.
import { addressHere } from '../address';
import { trackEvent } from '../../services/analytics';
import type { Greeting } from './greetings';
import { blocks } from './say';

/** The big voice, as the page it's on has it */
export const faceOf = (tag?: string, cls = 'font-display'): string => { const x = document.createElement('span'); x.className = cls; if (tag) x.lang = tag; document.body.appendChild(x); const f = getComputedStyle(x).fontFamily; x.remove(); return f; };
/** `under`: when it may be said, for the picture; `url`: where the game is, in the language of whoever sends it. Null: they closed it again. */
export async function postHello(g: Greeting, free: boolean, under: string, url: string): Promise<'shared' | 'saved' | null> {
  const print = await import('./print'), [a, w, z] = g.text, blob = await print.hello({ g, free, under, bg: '#bda6fb', foot: addressHere('/word') /* short enough to type in */, face: faceOf(g.tag, 'hello'), serif: faceOf() });
  const how = blob ? await print.post(new File([blob], 'belluh.jpg', { type: 'image/jpeg' }), `${free ? g.text.join('') : `${a}${blocks(w)}${z} ${under}`} ${url}`) : null; if (how) trackEvent('word_posted', { hello: g.cc }); return how;
}
