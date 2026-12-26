// The two halves as a page of their story: the picture, and what each told on the other. Made before there was an account
// it waits on this device (keep.ts) and goes in the first time Home opens; made inside the app it goes in right away.
import { uploadPrivate } from '../../services/media';
import { dropPage, heldPage, type FirstPage } from './keep';

export const pageWords = (p: Pick<FirstPage, 'names' | 'tells'>): string => [`${p.names.filter(Boolean).join(' & ')}.`, ...p.tells.filter(Boolean)].join(' ');

/** Puts the page that's waiting in the story, once. Null when there's none, false when it couldn't be kept yet. */
let busy = false;
export async function keepPage(add: (text: string, photo: string) => Promise<boolean>): Promise<boolean | null> {
  const p = heldPage(); if (!p || busy) return null; busy = true;
  try {
    const ref = await uploadPrivate('photos', await (await fetch(p.picture)).blob(), 'jpg', 'image/jpeg'); if (!ref) return false;
    if (!await add(pageWords(p), ref)) return false; dropPage(); return true;
  } catch { return false; } finally { busy = false; }
}
