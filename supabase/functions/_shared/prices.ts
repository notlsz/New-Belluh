// What Belluh costs and how money is written, country by country: Duo's price on the ladder in
// docs/growth/global-decisions.md (one price for the two of them, a year at six months' price), and the money an evening
// out is counted in. The website, the app and the checkout all read this file, so the price someone sees is the price
// they're charged. Pure logic, unit-tested in Node (tests/dates.test.ts).

/** Each country's money, and a normal dinner for two there: the middle step when they say what they like to spend */
const MONEY: Record<string, [currency: string, dinner: number]> = {
  US: ['USD', 80], CA: ['CAD', 90], GB: ['GBP', 60], IE: ['EUR', 70], AU: ['AUD', 100], NZ: ['NZD', 110],
  FR: ['EUR', 60], DE: ['EUR', 60], ES: ['EUR', 50], IT: ['EUR', 60], PT: ['EUR', 40], NL: ['EUR', 70], BE: ['EUR', 70], AT: ['EUR', 60], FI: ['EUR', 70], GR: ['EUR', 50],
  CH: ['CHF', 100], NO: ['NOK', 1000], SE: ['SEK', 900], DK: ['DKK', 700], PL: ['PLN', 200], CZ: ['CZK', 1200], HU: ['HUF', 18000], RO: ['RON', 250], TR: ['TRY', 2400],
  JP: ['JPY', 8000], KR: ['KRW', 60000], CN: ['CNY', 300], HK: ['HKD', 500], TW: ['TWD', 1600], SG: ['SGD', 100], MY: ['MYR', 120], TH: ['THB', 1000], ID: ['IDR', 400000], VN: ['VND', 600000], IN: ['INR', 2000],
  AE: ['AED', 250], SA: ['SAR', 250], IL: ['ILS', 300], EG: ['EGP', 1200], KZ: ['KZT', 20000], ZA: ['ZAR', 600],
  MX: ['MXN', 800], BR: ['BRL', 200], AR: ['ARS', 60000], CL: ['CLP', 40000], CO: ['COP', 160000], PE: ['PEN', 140],
  PH: ['PHP', 1200], BD: ['BDT', 2000], NG: ['NGN', 40000], KE: ['KES', 3000],
};
/** Money whose smallest coin is a whole one: Stripe takes these amounts as they are, the rest in hundredths */
const WHOLE = new Set(['JPY', 'KRW', 'VND', 'CLP']);

/** Duo, a month for the two of them. The year is six of these. Anywhere without a line pays the US price, in dollars. */
const DUO: Record<string, number> = {
  US: 29.99, CA: 39.99, AU: 44.99, NZ: 47.99, CH: 29.9, NO: 299, DK: 199, IL: 99,
  GB: 22.99, IE: 26.99, DE: 24.99, FR: 24.99, NL: 24.99, BE: 24.99, AT: 24.99, FI: 24.99, SE: 279, SG: 29.98, HK: 178, AE: 79,
  IT: 19.99, ES: 19.99, PT: 16.99, GR: 16.99, JP: 2900, KR: 27000, SA: 69, MX: 299,
  PL: 59.99, CZ: 399, HU: 5990, RO: 59.99, TW: 490, CL: 12990,
  BR: 59.9, CO: 39900, TR: 399, ZA: 219, MY: 49.9, TH: 349, VN: 229000, KZ: 4990,
  IN: 599, ID: 129000, EG: 299,
  PH: 549, PE: 44.9, KE: 1299, NG: 9900, BD: 799,
};

/** Duo until day 999,999, paid once: about what twelve months cost. Where a small coin a day comes to that, it's exactly that, a day for a year, and then nothing (`aDay`). */
const EVER: Record<string, number> = {
  US: 365, CA: 480, AU: 540, NZ: 575, CH: 365, NO: 3650, DK: 2400, IL: 1190,
  GB: 275, IE: 325, DE: 300, FR: 300, NL: 300, BE: 300, AT: 300, FI: 300, SE: 3650, SG: 365, HK: 2190, AE: 950,
  IT: 240, ES: 240, PT: 205, GR: 205, JP: 36500, KR: 365000, SA: 830, MX: 3650,
  PL: 730, CZ: 4800, HU: 73000, RO: 730, TW: 5900, CL: 155900,
  BR: 730, CO: 479000, TR: 4800, ZA: 2630, MY: 599, TH: 3650, VN: 2750000, KZ: 59900,
  IN: 7300, ID: 1550000, EG: 3650,
  PH: 6600, PE: 540, KE: 15600, NG: 119000, BD: 9600,
};

export interface Duo { country: string; currency: string; month: number; year: number; ever: number; /** What `ever` is a day, for a year, where that's a coin people have */ aDay: number | null }
export const currencyOf = (country: string): string => MONEY[country]?.[0] ?? 'USD';

/** The year, rounded the way prices are written there: $179.99, ¥17,400, R$359.40 → R$359.90 */
function yearly(month: number, currency: string): number {
  const six = month * 6;
  if (WHOLE.has(currency) || Number.isInteger(month)) return Math.round(six);
  const ending = Math.round((month % 1) * 100) / 100;                    // .99, .90 or .98, as the month ends
  return Math.round((Math.ceil(six) - 1 + ending) * 100) / 100;
}
/** Coins and small notes: what somebody may well have in a pocket */
const COINS = new Set([1, 2, 10, 20, 100, 200, 1000]);
export function duoIn(country: string): Duo {
  const c = DUO[country] && MONEY[country] ? country : 'US', currency = currencyOf(c);
  return { country: c, currency, month: DUO[c], year: yearly(DUO[c], currency), ever: EVER[c], aDay: COINS.has(EVER[c] / 365) ? EVER[c] / 365 : null };
}

/** An amount the way it's written there: $29.99, 24,99 €, ¥2,900, R$ 59,90. No cents when there are none, and dollars
 *  say whose they are where people use other ones (US$ 29,99 in Argentina). */
export function money(amount: number, currency: string, tag = 'en-US'): string {
  const digits = Number.isInteger(amount) ? 0 : 2;
  try {
    return new Intl.NumberFormat(tag, { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits }).format(amount).replace('\uffe5', '\u00a5');
  } catch { return `${amount} ${currency}`; }
}

/** "If Bella ever misses one of your days, you get it all back" (docs/payments.md, "A day that's missed"). It's the founder's money, so it's only said, on the price list, on Me and in the
 *  Terms, once he has said yes to it: this is where. */
export const PROMISE: boolean = false;
/** A year for two, as a gift: one price everywhere, in dollars (the giver may be in another country) */
export const GIFT_USD = 179.99;
/** How many dates a year holds, by how often they go out */
export const SEASON = { week: 52, two_weeks: 26, month: 12 } as const;
/** What each date of a year comes to, rounded up so it's never less than what they pay */
export const eachOf = (year: number, dates: number, currency: string): number => (WHOLE.has(currency) ? Math.ceil(year / dates) : Math.ceil(Math.round(year * 100) / dates) / 100);

/** The amount in Stripe's units: hundredths, or the amount itself where money has no cents */
export const minor = (amount: number, currency: string): number => (WHOLE.has(currency) ? Math.round(amount) : Math.round(amount * 100));

/** What they'd like to spend on an evening: nothing, half a dinner, a dinner, twice that */
export function spends(country: string): number[] {
  const d = MONEY[country]?.[1] ?? MONEY.US[1];
  return [0, d / 2, d, d * 2];
}
