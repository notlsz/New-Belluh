// A button that's a real address too. The page is there, words and all, a second or two before its scripts are on a slow phone, and a tap in
// between has to count: then it's an ordinary link. It also opens in a new tab when somebody asks for that.
import React from 'react';
import { useI18n } from '../../i18n';

const Go: React.FC<{ /** '/draw#new', or an address of the app like '/signup' */ to: string; onGo: () => void; className?: string; testid?: string; children: React.ReactNode }> = ({ to, onGo, className, testid, children }) => {
  const { at } = useI18n(), [path, part] = to.split('#');
  return <a href={`${path === '/signup' || path === '/try' ? path : at(path)}${part ? `#${part}` : ''}`} onClick={e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); onGo(); }} className={className} data-testid={testid}>{children}</a>;
};
export default Go;
