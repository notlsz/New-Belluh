// What Duo costs where the reader is, from the list the checkout charges by (supabase/functions/_shared/prices.ts), so
// the page never says one price and Stripe another. A page is written for its own language's country (euros in German,
// yen in Japanese); the reader's own follows once it's on screen, found from the phone's clock like the server does.
import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import type { Country, Lang } from '../i18n/locale';
import { placeIn } from '../i18n/place';
import { duoIn, eachOf, GIFT_USD, money, SEASON } from '../../supabase/functions/_shared/prices';

/** The country whose price somebody pays: where their clock is, like the server says (region.ts), and not how their English is spelled */
export const priceCountry = (lang: Lang, country: Country, tz = ''): string => (tz && placeIn(tz)) || (country !== 'OTHER' ? country : lang === 'de' ? 'DE' : 'US');

export function pricesIn(where: string, lang: Lang) {
  const p = duoIn(where), own = `${lang}-${where}`;
  let tag = lang as string; try { if (Intl.NumberFormat.supportedLocalesOf([own]).length) tag = own; } catch { /* the language alone */ }
  return { where, currency: p.currency, amount: p.month, month: money(p.month, p.currency, tag), year: money(p.year, p.currency, tag), each: money(eachOf(p.year, SEASON.week, p.currency), p.currency, tag), none: money(0, p.currency, tag), dollars: p.currency === 'USD' && where !== 'US', gift: money(GIFT_USD, 'USD', tag) };
}

export function usePrices() {
  const { lang, country } = useI18n();
  const [tz, setTz] = useState('');
  useEffect(() => { try { setTz(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { /* the page's own country */ } }, []);
  return pricesIn(priceCountry(lang, country, tz), lang);
}
