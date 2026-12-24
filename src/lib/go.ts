import { pathIn, splitPath } from '../i18n/locale';

// Moves between the public pages without a reload: the address changes, in the language being read, and the site's
// popstate handler (src/site/Site.tsx, or App's inside the app) shows the page.
export const go = (page: string) => {
  const here = splitPath(window.location.pathname), to = here.prefixed ? pathIn(page, here.locale) : page;
  if (window.location.pathname !== to) window.history.pushState({}, '', to);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0 });
};
