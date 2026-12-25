// Somebody's picture, when they chose one: a photo, or the drawn face they shuffled to. Everybody else is the first letter of their name on
// a solid color, the way the front page draws them: nobody is handed a stranger's face as their own. And nothing about anyone goes to the
// service that draws. Until December 25, 2026 the address of the picture was made from their email, and sent there by whoever looked at it.
import { colorOf } from './colors.ts';
import { letterFace } from './two.ts';

// Drawn faces stay friendly: the generator otherwise picks any mouth and eyes, including a green tongue, x-ed out eyes or tears, which
// read as a glitch on a love journal.
const CALM = 'mouth=smile,default,twinkle&eyes=default,happy,wink&eyebrows=default,defaultNatural,raisedExcitedNatural&facialHairProbability=0&accessoriesProbability=0';
const calm = (url: string) => (/[?&]mouth=/.test(url) || !/\/avataaars\//.test(url) ? url : `${url}${url.includes('?') ? '&' : '?'}${CALM}`);

/** Another drawn face, picked by a number that says nothing about them */
export const drawnFace = (n: number = Date.now()): string => calm(`https://api.dicebear.com/7.x/avataaars/svg?seed=${Math.floor(n)}`);

/** What they chose, or null. A drawn face made from an email or an account number was picked for them, not by them. */
export function chosenFace(url: string | null | undefined): string | null {
  if (!url || url.startsWith('data:image/svg+xml')) return null;
  if (!/api\.dicebear\.com\//.test(url)) return url;
  return /[?&]seed=\d{10,16}(?:&|$)/.test(url) ? calm(url) : null;
}

/** `mine`: your own side of the two (blue), or the other one's (pink), until they wear a color of their own (src/lib/colors.ts) */
export const faceOf = (url: string | null | undefined, name: string | null | undefined, mine: boolean, color?: string | null): string => chosenFace(url) ?? letterFace((name ?? '').trim(), mine ? 0 : 1, colorOf(color)?.shell);
/** The same face in another color. A picture stays the picture it is. */
export const facedIn = (face: string, mine: boolean, color: string | null | undefined): string => (face.startsWith('data:image/svg+xml') ? face.replace(/fill%3D%22%23[0-9a-f]{6}%22/, `fill%3D%22%23${(colorOf(color)?.shell ?? (mine ? '#9bbecb' : '#f0addd')).slice(1)}%22`) : face);
