// Where somebody is, as ISO writes the country, from their phone's clock: for everything that belongs to a place and not to a language. Which apps people
// there text and book with, what a slip costs, which word they can't say (src/lib/word), whose city is first in "It's tonight. You forgot." The language and
// its spelling are decided in locale.ts, which knows fewer countries on purpose: it's in the head of every page. Pure, so it's tested (tests/place.test.ts).
import type { Country, Lang } from './locale.ts';

/** Each country and its zones, the continent as one letter; * is every zone that starts like that */
const ZONES = 'NZ PAuckland PChatham|AU U*|JP STokyo /Japan|KR SSeoul /ROK|CN SShanghai SUrumqi SChongqing SHarbin /PRC|TW STaipei /ROC|HK SHong_Kong /Hongkong SMacau SMacao|SG SSingapore /Singapore|MY SKuala_Lumpur SKuching|PH SManila|ID SJakarta SPontianak SMakassar SJayapura SUjung_Pandang|TH SBangkok|VN SHo_Chi_Minh SSaigon|BD SDhaka SDacca|IN SKolkata SCalcutta|PK SKarachi|LK SColombo|AE SDubai|SA SRiyadh|QA SQatar|KW SKuwait|BH SBahrain|OM SMuscat|TR EIstanbul SIstanbul /Turkey|KE FNairobi|EG FCairo|MA FCasablanca|IL SJerusalem STel_Aviv|GR EAthens|CY SNicosia SFamagusta|RO EBucharest|BG ESofia|FI EHelsinki|EE ETallinn|LV ERiga|LT EVilnius|UA ESimferopol EKyiv EKiev|ZA FJohannesburg|GH FAccra|NG FLagos|PL EWarsaw|CZ EPrague|SK EBratislava|HU EBudapest|HR EZagreb|SI ELjubljana|AT EVienna|SE EStockholm|NO EOslo|DK ECopenhagen|IS TReykjavik|DE EBerlin EBusingen|CH EZurich|LU ELuxembourg|NL EAmsterdam|BE EBrussels|FR EParis|IT ERome|MT EMalta|ES EMadrid FCeuta TCanary|PT ELisbon TMadeira TAzores|GB ELondon EBelfast /GB|IE EDublin|BR ANoronha ABelem AFortaleza ARecife AAraguaina AMaceio ABahia ASao_Paulo ACampo_Grande ACuiaba ASantarem APorto_Velho ABoa_Vista AManaus AEirunepe ARio_Branco|AR ABuenos_Aires ACordoba AMendoza AArgentina/*|UY AMontevideo|CL ASantiago ACoyhaique APunta_Arenas PEaster|PE ALima|EC AGuayaquil PGalapagos|CO ABogota|VE ACaracas|CR ACosta_Rica|PA APanama|GT AGuatemala|DO ASanto_Domingo|PR APuerto_Rico|MX AMexico_City ACancun AMerida AMonterrey AMatamoros AChihuahua ACiudad_Juarez AOjinaga AMazatlan ABahia_Banderas AHermosillo ATijuana|CA ASt_Johns AHalifax AGlace_Bay AMoncton AGoose_Bay ABlanc-Sablon AToronto AIqaluit AAtikokan AWinnipeg AResolute ARankin_Inlet ARegina ASwift_Current AEdmonton ACambridge_Bay AInuvik AVancouver ACreston ADawson_Creek AFort_Nelson AWhitehorse ADawson AMontreal|US ANew_York ADetroit AKentucky/Louisville AKentucky/Monticello AChicago AMenominee ADenver ABoise APhoenix ALos_Angeles AAnchorage AJuneau ASitka AMetlakatla AYakutat ANome AAdak PHonolulu AIndianapolis ALouisville /US/Pacific /US/Eastern /US/Central /US/Mountain AIndiana/* AKentucky/* ANorth_Dakota/*|KZ SAlmaty SQyzylorda SQostanay SAqtobe SAqtau SAtyrau SOral';
const ON: Record<string, string> = { A: 'America/', E: 'Europe/', S: 'Asia/', F: 'Africa/', P: 'Pacific/', U: 'Australia/', T: 'Atlantic/', I: 'Indian/', '/': '' };
let zones: Map<string, string> | null = null; const wide: [string, string][] = [];
function read(): Map<string, string> {
  if (zones) return zones; zones = new Map();
  for (const line of ZONES.split('|')) { const [cc, ...z] = line.split(' '); for (const x of z) { const full = ON[x[0]] + x.slice(1); if (full.endsWith('*')) wide.push([full.slice(0, -1), cc]); else zones.set(full, cc); } } return zones;
}
/** The country a clock is in, or, where the clock doesn't say, the one the browser's own language is from */
export function placeIn(tz: string, languages: readonly string[] = []): string | null {
  const at = read().get(tz) ?? wide.find(([start]) => tz.startsWith(start))?.[1]; if (at) return at;
  const region = languages[0]?.split('-').slice(1).find(x => /^[A-Za-z]{2}$/.test(x)); return region ? region.toUpperCase() : null;
}
export function placeHere(): string | null { try { return placeIn(Intl.DateTimeFormat().resolvedOptions().timeZone ?? '', navigator.languages?.length ? navigator.languages : [navigator.language]); } catch { return null; } }
/** The country whose price somebody pays: where their clock is, like the server says (supabase/functions/_shared/region.ts), and not how their English is spelled */
export const priceCountry = (lang: Lang, country: Country, tz = ''): string => (tz && placeIn(tz)) || (country !== 'OTHER' ? country : lang === 'de' ? 'DE' : 'US');
/** The places Belluh is made at home in: their own words, prices, feast days and apps. The forty largest economies (IMF, 2026) that it's sold in or read in, and the largest of every
 *  continent that isn't among them (docs/growth/global-decisions.md, "Home"). */
export const HOMES = 'US CN DE JP GB IN FR IT BR CA AU MX ES KR TR ID NL SA CH PL TW IE BE SE IL AR SG AT AE NO TH CO VN MY PH BD DK RO ZA HK CZ EG CL PE PT NG FI GR HU NZ KE'.split(' ');
/** Where English is written the British way, besides the three locale.ts knows by name */
export const BRITISH = new Set('IE NZ IN SG HK MY ZA NG KE GH PK BD LK DE AT CH NL BE LU SE NO DK FI IS PL CZ SK HU RO BG GR CY MT HR SI EE LV LT FR IT ES PT TR AE SA QA KW BH OM EG'.split(' '));

/** What people there text on, most used first, of the ones Bella is on (docs/growth/global-decisions.md, and Infobip's table of September 2026). In English; every other language says it in
 *  its own dictionary. */
const WA = 'WhatsApp, iMessage or SMS', IM = 'iMessage, WhatsApp or SMS', TG = 'WhatsApp, Telegram or SMS';
export const TEXTING: Record<string, string> = {
  GB: WA, IE: WA, CA: IM, AU: IM, NZ: IM, JP: 'LINE, iMessage or WhatsApp', TW: 'LINE, iMessage or WhatsApp', TH: 'LINE, WhatsApp or iMessage', KR: 'SMS, iMessage or WhatsApp', CN: 'iMessage or SMS', HK: 'WhatsApp, iMessage or Telegram',
  IN: TG, SG: 'WhatsApp, Telegram or iMessage', MY: 'WhatsApp, Telegram or iMessage', ID: 'WhatsApp, Telegram or LINE', PH: TG, VN: 'iMessage, WhatsApp or Telegram', BD: TG, PK: TG,
  AE: 'WhatsApp, Telegram or iMessage', SA: 'WhatsApp, Telegram or iMessage', QA: 'WhatsApp, Telegram or iMessage', KW: 'WhatsApp, Telegram or iMessage', TR: 'WhatsApp, Telegram or iMessage', IL: 'WhatsApp, Telegram or iMessage', EG: TG, ZA: TG, NG: TG, KE: TG,
  DE: WA, AT: WA, CH: WA, NL: WA, BE: WA, FR: WA, IT: WA, ES: WA, PT: WA, FI: WA, PL: WA, CZ: WA, HU: WA, RO: WA, GR: WA, SE: IM, NO: IM, DK: IM, BR: WA, MX: WA, AR: WA, CO: WA, CL: WA, PE: WA,
};
/** Two people who could live there, for what Belluh shows somebody before they've typed two names. English pages only: every other language has its own two. */
export const NAMES: Record<string, [string, string]> = {
  GB: ['Amelia', 'Jack'], IE: ['Aoife', 'Conor'], CA: ['Emma', 'Liam'], AU: ['Matilda', 'Jack'], NZ: ['Aroha', 'Finn'], IN: ['Ananya', 'Arjun'], SG: ['Hui Min', 'Wei Jie'], HK: ['Ka Yan', 'Jason'], MY: ['Aisyah', 'Daniel'], PH: ['Bea', 'Miguel'], ZA: ['Lerato', 'Thabo'], NG: ['Ada', 'Tobi'], KE: ['Wanjiru', 'Brian'],
};
