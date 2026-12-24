import React from 'react';
import { useI18n } from '../i18n';
import { go } from '../lib/go';

/** A click that should open here, not in a new tab or window */
export const plainClick = (e: React.MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button);

/** A link to one of Belluh's public pages: its real address in the language being read, so it can be opened in a new tab,
 *  copied and followed by a search engine, and opened here without a reload. */
const PageLink: React.FC<{ to: string; onGo?: () => void } & React.AnchorHTMLAttributes<HTMLAnchorElement>> = ({ to, onGo, children, ...rest }) => {
  const { at } = useI18n();
  return <a {...rest} href={at(to)} onClick={e => { if (!plainClick(e)) return; e.preventDefault(); onGo?.(); go(to); }}>{children}</a>;
};

export default PageLink;
