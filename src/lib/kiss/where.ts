// What two people there would do with both thumbs on one phone (docs/kiss.md, "At home"). Where a kiss isn't talked about, it's a hand in the other one's; in
// India it's a jhappi. Everybody can pick another. Pure, so it's tested (tests/kiss.test.ts).
import type { Own } from '../../i18n/locale.ts';
import type { Act } from './kiss.ts';

const HANDS = new Set(['AE', 'SA', 'EG', 'QA', 'KW', 'BH', 'OM', 'JO', 'IQ', 'YE', 'LY', 'DZ', 'MA', 'TN', 'PK', 'BD', 'ID', 'MY', 'BN', 'MV', 'AF']), HUG = new Set(['IN', 'NP', 'LK']);
export function actAt(place: string | null, own: Own | null = null): Act {
  if (own && ['ar', 'id', 'ms', 'bn'].includes(own)) return 'hands'; if (own === 'hi') return 'hug'; if (own) return 'kiss';
  return place && HANDS.has(place) ? 'hands' : place && HUG.has(place) ? 'hug' : 'kiss';
}
