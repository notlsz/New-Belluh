// A table behind a link, for whoever sits at it (docs/dont-say-it.md).
import React, { useEffect, useState } from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/word';
import Game from './Game';
import { passOn } from '../../lib/passOn';
import { BIG, DARK } from './Slips';
import { useHome } from './useHome';
import { useLink } from './useLink';
import { webOrigin } from '../../lib/address';
import { askHash } from '../../lib/ask/quiz';
import { otherOf, seatOf } from '../../lib/word/table';
import { holdOurs, wayIn } from '../../lib/word/ours';
import { setTwo } from '../../lib/two';
import type { Sat } from '../../lib/word/keep';
import { rememberCta, trackEvent } from '../../services/analytics';

const Linked: React.FC<{ sat: Sat; note?: string | null; mark?: boolean; /** Already in Belluh: nothing to start */ inside?: boolean; onClose?: () => void; onStart: () => void; /** Their seat isn't there any more: somebody showed them out */ onLost?: () => void }> = ({ sat: s, note, mark, inside, onClose, onStart, onLost }) => {
  const T = useUi(words), { f, at } = useI18n(), { costOf } = useHome(T), store = useLink(s.id, s.key, s.mine, s.n ?? null, s.own), url = `${webOrigin()}${at('/dare')}${askHash(s.id, s.key)}`, [said, setSaid] = useState(note ?? null);
  useEffect(() => { if (!said) return; const t = window.setTimeout(() => setSaid(null), 6000); return () => clearTimeout(t); }, [said]);
  // Shown out by whoever set the table, or it was ended and set again
  const lost = store.state === 'on' && !!store.table && !s.own && !!s.n && !store.table.seats.some(x => x.n === s.n); useEffect(() => { if (lost) onLost?.(); }, [lost]);
  if (store.state === 'gone') return <div className="word-room" style={{ background: '#cdeedb' }} data-testid="gone"><div className="word-mid"><h1 className={`${BIG} text-[clamp(2.4rem,11vw,5rem)]`}>{T.gone}</h1><p className="word-sub">{T.goneB}</p></div><div className="word-do"><button type="button" onClick={() => (onClose ? onClose() : window.location.assign(at('/word')))} className={DARK}>{T.now}</button></div></div>;
  if (!store.table) return <div className="word-room" style={{ background: '#cdeedb' }} data-testid="opening"><div className="word-mid">{store.state === 'broken' && <h1 className={`${BIG} text-[clamp(2.4rem,11vw,5rem)]`}>{T.broken}</h1>}</div><div className="word-do">{store.state === 'broken' && <button type="button" onClick={store.again} className={DARK}>{T.retry}</button>}</div></div>;
  const t = store.table, cost = costOf(t);
  const bring = async (): Promise<string | null> => { const how = await passOn(t.two ? f(T.text, { cost: cost[1] }) : T.textAll, url); return how === null || how === 'shared' ? null : how === 'copied' ? (t.two ? f(T.copied, { name: otherOf(t)?.name ?? '' }) : T.copiedAll) : how; };
  /** What they've said so far goes along; whoever comes second is let straight in (src/lib/word/ours.ts) */
  const keep = async () => { const me = seatOf(t, t.me)?.name ?? s.me, them = otherOf(t)?.name ?? s.them; holdOurs(s, t, me, them); setTwo({ me, them }); rememberCta('word'); trackEvent('word_to_belluh'); await wayIn(s, store.invite ?? null); onStart(); };
  return <><Game store={store} mark={mark} onClose={onClose} onBring={bring} url={url} keep={inside ? null : t.two ? { onKeep: () => void keep() } : undefined} />{said && <p className="word-say is-over" role="status">{said}</p>}</>;
};
export default Linked;
