import { pathIn, splitPath } from '../i18n/locale';
import { playPage } from '../i18n';

// Moves between the public pages without a reload: the address changes, in the language being read, and the site's
// popstate handler (src/site/Site.tsx, or App's inside the app) shows the page. "/inside#stories" opens at that part.
export const go = (page: string) => {
  const [path, part] = page.split('#'), here = splitPath(window.location.pathname);
  // The word of the day is played in more languages than the site is written in: its page in theirs is a document of its own
  const theirs = here.prefixed ? null : playPage(page); if (theirs) { window.location.assign(theirs); return; }
  const to = here.prefixed ? pathIn(path || '/', here.locale) : path || '/';
  if (window.location.pathname !== to || part) window.history.pushState({}, '', to + (part ? `#${part}` : ''));
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0 });
};
