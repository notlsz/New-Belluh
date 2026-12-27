// The last card of the day (docs/kiss.md), and the only one that stays: two thumbs that stand like a heart, waiting for the two of them. Afterwards it's what
// they looked like today. When both phones have just said so, it's the first.
import React from 'react';
import { useI18n, useUi } from '../../i18n';
import words from '../../i18n/ui/kiss';
import Heart from './Heart';
import Print from './Print';
import { BIG, Said, useSaid } from './said';
import { ACTS, factsOf, type Act } from '../../lib/kiss/kiss';
import { apartOf, type Tone } from '../../lib/kiss/print';
import type { Hung } from '../../services/kiss';
import { Emoji } from '../../lib/emoji3d';

const KissFace: React.FC<{ tones: readonly [Tone, Tone]; names: [string, string] | null; act: Act; now?: boolean; hung?: Hung | null; owed?: { me: number; them: number }; /** On nobody's name yet */ alone?: string; /** In place of what it says */ head?: string; /** What their song gets next */ song?: string | null; me?: string; /** They aren't in one room (docs/afar.md): so many days since they were */ far?: number | null }> = ({ tones, names, act, now, hung, owed, alone, head, song, me, far }) => {
  const T = useUi(words), S = useSaid(), { f, num } = useI18n(), i = ACTS.indexOf(act), fact = hung ? factsOf(hung.kiss)[0] : null, mine = !hung || !me || hung.owner === me;
  // Whoever held the phone has the left thumb, and it's hung the way it was drawn: on the other one's phone the colors and names change places
  const g = hung || far === undefined ? 0 : apartOf(far ?? 0);
  const ts = mine ? tones : ([tones[1], tones[0]] as const), ns = names && (mine ? names : ([names[1], names[0]] as [string, string]));
  return (
    <div className="kiss-card" style={{ ['--a' as any]: ts[0].ground, ['--b' as any]: ts[1].ground, ...(g ? { ['--g' as any]: g.toFixed(3) } : {}) }} data-testid="kiss-card" data-at={hung ? 'hung' : now ? 'now' : 'wait'}>
      <div className="kiss-card-top">
        {hung ? <><h2 className={`${BIG} kiss-card-secs`}>{S.secs(hung.kiss.ms)}</h2>{fact && <p className={`${BIG} kiss-card-fact`}><Said text={S.fact(fact, ns)} whole={ns ?? []} /></p>}</>
          : <><h2 className={`${BIG} kiss-card-head ${now ? 'is-now' : ''}`}><Said text={head ?? (now ? T.now : names ? f(T.today[i], { name: names[1] }) : alone ?? T.ask[i])} whole={names ?? []} /></h2><p className="kiss-card-sub">{song ?? (now ? T.nowB : T.todayB)}</p></>}
      </div>
      <div className="kiss-card-heart">{hung ? <Print kiss={hung.kiss} tones={ts} room={.97} className="absolute inset-0" /> : <Heart tones={tones} apart={g} of={.74} />}</div>
      {!hung && names && owed && (owed.me > 0 || owed.them > 0) && <p className="kiss-tab kiss-card-tab" dir="ltr" data-testid="card-owed">{([[owed.me, names[0]], [owed.them, names[1]]] as const).map(([n, name]) => <span key={name} className="kiss-owes"><span className="font-display">{name}</span>{n > 0 && <><Emoji e="💋" size="1.35em" now /><b>×{num(n)}</b></>}</span>)}</p>}
    </div>
  );
};
export default KissFace;
