// What Duo costs where the reader is, from the list the checkout charges by (supabase/functions/_shared/prices.ts), so
// the page never says one price and Stripe another. A page is written for its own language's country (euros in German,
// yen in Japanese); the reader's own follows once it's on screen, found from the phone's clock like the server does.
import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import type { Country, Lang } from '../i18n/locale';
import { duoIn, eachOf, money, SEASON } from '../../supabase/functions/_shared/prices';

/** The countries on the price list that the site has no way of writing of its own (src/i18n/locale.ts, Country) */
const ZONES: Record<string, string> = {
  'Europe/Berlin': 'DE', 'Europe/Busingen': 'DE', 'Europe/Vienna': 'AT', 'Europe/Amsterdam': 'NL', 'Europe/Brussels': 'BE', 'Europe/Dublin': 'IE', 'Europe/Helsinki': 'FI', 'Europe/Athens': 'GR',
  'Europe/Warsaw': 'PL', 'Europe/Prague': 'CZ', 'Europe/Budapest': 'HU', 'Europe/Bucharest': 'RO', 'Europe/Stockholm': 'SE', 'Europe/Oslo': 'NO', 'Europe/Copenhagen': 'DK', 'Europe/Istanbul': 'TR',
  'Asia/Hong_Kong': 'HK', 'Asia/Taipei': 'TW', 'Asia/Singapore': 'SG', 'Asia/Kuala_Lumpur': 'MY', 'Asia/Bangkok': 'TH', 'Asia/Jakarta': 'ID', 'Asia/Ho_Chi_Minh': 'VN', 'Asia/Saigon': 'VN', 'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN',
  'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA', 'Asia/Jerusalem': 'IL', 'Africa/Cairo': 'EG', 'Asia/Almaty': 'KZ', 'Africa/Johannesburg': 'ZA',
  'America/Santiago': 'CL', 'America/Bogota': 'CO', 'Pacific/Auckland': 'NZ',
};
export const priceCountry = (lang: Lang, country: Country, tz = ''): string => ZONES[tz] ?? (country !== 'OTHER' ? country : lang === 'de' ? 'DE' : 'US');

/** A year for two, as a gift: one price everywhere, in dollars (the giver may be in another country) */
const GIFT = 179.99;

export function pricesIn(where: string, lang: Lang) {
  const p = duoIn(where), own = `${lang}-${where}`;
  let tag = lang as string; try { if (Intl.NumberFormat.supportedLocalesOf([own]).length) tag = own; } catch { /* the language alone */ }
  return { where, currency: p.currency, amount: p.month, month: money(p.month, p.currency, tag), year: money(p.year, p.currency, tag), each: money(eachOf(p.year, SEASON.week, p.currency), p.currency, tag), none: money(0, p.currency, tag), dollars: p.currency === 'USD' && where !== 'US', gift: money(GIFT, 'USD', tag) };
}

export function usePrices() {
  const { lang, country } = useI18n();
  const [tz, setTz] = useState('');
  useEffect(() => { try { setTz(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { /* the page's own country */ } }, []);
  return pricesIn(priceCountry(lang, country, tz), lang);
}
