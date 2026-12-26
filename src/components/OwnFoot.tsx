// Under a page in a language the rest of the site isn't in: whose it is, the two pages everybody may read (in English), and every language it's in.
import React from 'react';
import { LANGS, useI18n, type Lang } from '../i18n';
import { OWN_LOCALES, OWNS, pathIn, type Own } from '../i18n/locale';
import { ownWords } from '../i18n/own';

/** What they call themselves */
const NAMES: Record<Own, string> = { nl: 'Nederlands', tr: 'Türkçe', pl: 'Polski', id: 'Bahasa Indonesia', ms: 'Bahasa Melayu', vi: 'Tiếng Việt', th: 'ไทย', ar: 'العربية', he: 'עברית', sv: 'Svenska', nb: 'Norsk', da: 'Dansk', ro: 'Română', hi: 'हिन्दी', bn: 'বাংলা', 'zh-TW': '繁體中文（台灣）', 'zh-HK': '廣東話（香港）' };
const OwnFoot: React.FC<{ own: Own; page: string }> = ({ own, page }) => {
  const { setLang } = useI18n(), [privacy, terms] = ownWords(own)?.foot ?? ['Privacy', 'Terms'];
  const to = (id: string) => { if (LANGS.some(l => l.id === id)) setLang(id as Lang); else window.location.assign(`${pathIn(page, OWN_LOCALES.find(l => l.own === id)!)}?lang=${id}`); };
  return <footer className="own-foot page-x" data-testid="own-foot"><a href="/" className="font-display own-mark">Belluh</a><a href="/privacy">{privacy}</a><a href="/terms">{terms}</a>
    <select value={own} onChange={e => to(e.target.value)} aria-label="Language" data-testid="game-lang">{[...LANGS.map(l => [l.id, l.name]), ...OWNS.map(id => [id, NAMES[id]])].map(([id, name]) => <option key={id} value={id} lang={id}>{name}</option>)}</select></footer>;
};
export default OwnFoot;
