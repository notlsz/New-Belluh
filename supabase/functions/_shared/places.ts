// Spots near you: real places for a date (dinner, a wine bar, a museum, a park, a florist on the way) on Belluh's own map
// (ownmap.ts: OpenStreetMap, the whole world). What they asked for is read as kinds of place, cuisines and words in a
// name (wanted); what's there is weighed by how well it fits, how much care the map shows for it, how close it is, and
// whether it's open when they'd go. Each spot carries what's needed to choose and book it: kind, address, phone,
// website, hours, a map. Only when our own map can't be reached at all is the open map's search asked instead.

import { toE164 } from './vapi.ts';
import { openAt, opensNext, holidayOn, hoursOn, clock, type At } from './hours.ts';
import { metres, walkMinutes } from './dates.ts';
import { zoneAt } from './zones.ts';
import { doors, inEnglish } from './said.ts';
import { mapLink } from './region.ts';
import { placeCalled, reachOf, spotsAround, whereIs, inTheMiddle, fold, type FoundPlace, type Spotted, type Whereabouts } from './ownmap.ts';

const env = (k: string) => { try { return (globalThis as any).Deno?.env.get(k) ?? undefined; } catch { return undefined; } };
const OSM = () => env('OSM_SEARCH_BASE') || 'https://nominatim.openstreetmap.org';

// The map's search asks for at most one question a second, from all of us together: everybody here waits their turn
let turn = Promise.resolve();
export function mapTurn(): Promise<void> {
  const mine = turn; turn = mine.then(() => new Promise(r => setTimeout(r, env('OSM_SEARCH_BASE') ? 0 : 1100)));
  return mine;
}

export interface Spot {
  name: string;
  kind: string;            // "Ramen", "Wine bar", "Museum"
  address: string | null;
  phone: string | null;    // E.164, so Bella can call to book
  website: string | null;
  hours: string | null;    // as the place lists them, e.g. "Mo-Su 17:00-22:00"
  map: string;
  bookable: boolean;       // a restaurant, cafe or bar: a table can be booked
  lat?: number; lng?: number;
  /** The day they'd go, and when it's open then: pairs of minutes after midnight, none when it's closed all day. The app writes it in their own clock. */
  on?: { day: string; spans: [number, number][] } | null;
}

const EAT = /^(restaurant|cafe|bar|pub|biergarten|fast_food|food_court|ice_cream)$/;
const GOOD = /^(amenity|leisure|tourism|shop)$/;
const titleCase = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

/** "Mission District, San Francisco" → "san francisco": the place's address must be in this city. */
export function cityOf(where: string): string | null {
  const parts = where.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const last = parts[parts.length - 1] ?? '';
  // "SF, CA" / "Brooklyn, NY": a state code isn't the city
  const city = /^[a-z]{2}$/.test(last) && parts.length > 1 ? parts[parts.length - 2] : last;
  return city && city.length >= 3 ? city : null;
}

/** Nominatim results as spots: named places that are somewhere to go, in the right city, without repeats. */
/** Asking for food or drinks (a cuisine, dinner, a bar) rather than a museum, a park or a show. */
export const wantsFood = (what: string) => !/museum|park|gallery|beach|garden|trail|hike|theat|cinema|movie|view|zoo|aquarium|book|shop|store|market|spa|bowling|arcade|concert|music|comedy|class|studio|climb|skat|golf|kayak|boat|tour/i.test(what);

export function parseSpots(json: unknown, city: string | null, limit = 6, foodOnly = false, us = true): Spot[] {
  const out: Spot[] = [];
  const seen = new Set<string>();
  for (const p of (Array.isArray(json) ? json : []) as any[]) {
    const name = typeof p?.name === 'string' ? p.name.trim() : '';
    if (!name || !GOOD.test(String(p?.category ?? ''))) continue;
    if (foodOnly && !(p.category === 'amenity' && EAT.test(String(p.type ?? '')))) continue;
    const a = p.address ?? {};
    const town = [a.city, a.town, a.village, a.borough, a.suburb, a.city_district, a.neighbourhood].filter(Boolean).join(' | ').toLowerCase();
    if (city && !town.includes(city)) continue;
    const key = `${name.toLowerCase()}|${a.road ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const t = p.extratags ?? {};
    const type = String(p.type ?? '');
    const cuisine = typeof t.cuisine === 'string' ? t.cuisine.split(';')[0] : '';
    const kind = EAT.test(type) && cuisine ? titleCase(cuisine) + (type === 'restaurant' ? '' : ` ${type === 'bar' || type === 'pub' ? 'bar' : titleCase(type).toLowerCase()}`) : titleCase(type);
    const rawPhone = String(t.phone ?? t['contact:phone'] ?? '').split(';')[0].trim();
    const digits = rawPhone.replace(/\D/g, '');
    // Outside the US a number without its country code can't be dialed from here, so only full international ones count
    const phone = toE164(rawPhone.startsWith('+') ? rawPhone : !us ? '' : digits.length === 10 ? `+1${digits}` : digits.length === 11 && digits.startsWith('1') ? `+${digits}` : '');
    const web = String(t.website ?? t['contact:website'] ?? '').trim();
    const street = [a.house_number, a.road].filter(Boolean).join(' ');
    const address = [street, a.suburb ?? a.neighbourhood, a.city ?? a.town ?? a.village].filter(Boolean).join(', ') || null;
    const lat = Number(p.lat), lon = Number(p.lon);
    const map = new URL('https://www.google.com/maps/search/');
    map.searchParams.set('api', '1');
    map.searchParams.set('query', Number.isFinite(lat) && Number.isFinite(lon) ? `${name} ${lat},${lon}` : `${name} ${address ?? ''}`.trim());
    out.push({
      name: name.slice(0, 80), kind: kind.slice(0, 40), address: address ? address.slice(0, 120) : null, phone,
      website: /^https?:\/\//.test(web) ? web.slice(0, 200) : null,
      hours: typeof t.opening_hours === 'string' ? t.opening_hours.slice(0, 80) : null,
      map: map.toString(), bookable: p.category === 'amenity' && EAT.test(type),
    });
    if (out.length >= limit) break;
  }
  return out;
}

/** The phrasings Nominatim understands, best first. */
export function spotQueries(what: string, where: string): string[] {
  const w = what.trim(), at = where.trim();
  const plural = /s$/i.test(w) ? w : `${w}s`;
  return [...new Set([`${w}, ${at}`, `${plural} in ${at}`, `${w} in ${at}`, `${w} near ${at}`])];
}

/** Real places for what they asked (a cuisine, a kind of place) in where they are. Nominatim asks for at most one
 *  request a second, so phrasings are tried one after another and it stops as soon as it has enough. */
export async function findSpots(what: string, where: string, fetchImpl: typeof fetch = fetch, limit = 6, country = 'us'): Promise<Spot[]> {
  const w = what.replace(/\s+/g, ' ').trim().slice(0, 60), at = where.replace(/\s+/g, ' ').trim().slice(0, 80);
  if (w.length < 2 || at.length < 2) return [];
  const city = country === 'us' ? cityOf(at) : cityOf(at.replace(/,\s*[a-z]{2}$/i, ''));
  const found: Spot[] = [];
  for (const q of spotQueries(w, at)) {
    if (fetchImpl === fetch) await mapTurn();
    try {
      const u = new URL(`${OSM()}/search`);
      for (const [k, v] of Object.entries({ q, format: 'jsonv2', extratags: '1', addressdetails: '1', limit: '12', countrycodes: /^[a-z]{2}$/.test(country) ? country : 'us' })) u.searchParams.set(k, v);
      const r = await fetchImpl(u.toString(), { headers: { 'User-Agent': 'Belluh/1.0 (https://belluh.com; hello@belluh.com)', 'Accept-Language': 'en' }, signal: AbortSignal.timeout(6000) });
      if (!r.ok) continue;
      for (const s of parseSpots(await r.json(), city, limit, wantsFood(w), country === 'us')) if (!found.some(f => f.name === s.name && f.address === s.address)) found.push(s);
    } catch { /* try the next phrasing */ }
    if (found.length >= Math.min(limit, 4)) break;
  }
  return found.slice(0, limit);
}

// ---------- On our own map ----------

/** Shown under a reply that names places */
export const PLACES_CREDIT = { label: 'Places: OpenStreetMap', url: 'https://www.openstreetmap.org/copyright' };

const EATS = ['restaurant', 'fast_food', 'cafe', 'bar', 'pub', 'biergarten', 'food_court', 'ice_cream'], SITS = ['restaurant', 'cafe', 'bar', 'pub', 'biergarten'];
/** What somebody might ask for, and the kinds of place on the map that are it, best first */
const KINDS: [RegExp, string[]][] = [
  [/\b(movie theat(?:er|re)s?|cinemas?|movies?|films?)\b/, ['cinema']], [/\b(theat(?:er|re)s?|plays?|musicals?|opera|ballet)\b/, ['theatre', 'arts_centre']],
  [/\b(live music|concerts?|gigs?|music venues?|jazz(?: clubs?| bars?)?|blues)\b/, ['music_venue', 'nightclub', 'bar', 'pub', 'arts_centre', 'theatre', 'restaurant']], [/\bkaraoke\b/, ['karaoke_box', 'bar']],
  [/\b(bowling)\b/, ['bowling_alley', 'sport:bowling']], [/\b(ice ?skat\w*|ice rinks?|skating|skate)\b/, ['ice_rink', 'sport:ice_skating', 'sport:roller_skating']], [/\b(mini(?:ature)? ?golf|putt ?putt|crazy golf)\b/, ['miniature_golf']],
  [/\bescape (?:rooms?|games?)\b/, ['escape_game']], [/\barcades?\b/, ['amusement_arcade']], [/\b(climbing|bouldering)\b/, ['sport:climbing']], [/\b(pool halls?|billiards?|snooker)\b/, ['sport:billiards', 'bar', 'pub']], [/\b(go ?kart\w*|karting)\b/, ['sport:karting']], [/\btrampolin\w*\b/, ['sport:trampoline']], [/\b(padel)\b/, ['sport:padel']],
  [/\b(water ?parks?|water slides?)\b/, ['water_park']], [/\b(swim\w*|swimming pools?|pools?)\b/, ['swimming_pool', 'sport:swimming', 'water_park']], [/\b(spas?|onsens?|hot springs?|saunas?|bath ?houses?|hammams?|jjimjilbangs?|sento)\b/, ['spa', 'sauna', 'public_bath']],
  [/\b(theme parks?|amusement parks?|roller ?coasters?|rides)\b/, ['theme_park']], [/\b(botanic(?:al)? gardens?|gardens?)\b/, ['garden', 'park']], [/\b(parks?|picnics?|walks?|strolls?|green)\b/, ['park', 'garden']], [/\b(views?|viewpoints?|lookouts?|overlooks?|sunsets?|sunrises?|skyline)\b/, ['viewpoint', 'attraction', 'park']], [/\bbeach(?:es)?\b/, ['beach', 'beach_resort']],
  [/\baquariums?\b/, ['aquarium']], [/\bzoos?\b/, ['zoo']], [/\b(planetariums?|star ?gazing)\b/, ['planetarium']], [/\b(museums?|exhibitions?|exhibits?)\b/, ['museum', 'gallery']], [/\b(galler(?:y|ies)|art)\b/, ['gallery', 'museum', 'arts_centre', 'shop:art']],
  [/\b(book ?(?:shops?|stores?)|books?)\b/, ['shop:books', 'library']], [/\blibrar(?:y|ies)\b/, ['library']], [/\b(flowers?|florists?|bouquets?|roses|flower shops?)\b/, ['shop:florist']], [/\b(jewel(?:l)?ers?|jewel(?:l)?e?ry|rings?|necklaces?|earrings?)\b/, ['shop:jewelry']],
  [/\b(chocolates?|chocolatiers?)\b/, ['shop:chocolate', 'shop:confectionery']], [/\b(perfumes?|fragrances?|perfumer(?:y|ies))\b/, ['shop:perfumery']], [/\b(vinyl|record (?:shops?|stores?)|records)\b/, ['shop:music']], [/\b(antiques?|vintage)\b/, ['shop:antiques']], [/\b(toys?|toy ?stores?)\b/, ['shop:toys']], [/\b(board ?games?)\b/, ['shop:games', 'cafe']], [/\b(gifts?|presents?|souvenirs?|gift ?shops?)\b/, ['shop:gift', 'shop:art', 'shop:pottery']], [/\b(pottery|ceramics)\b/, ['shop:pottery', 'arts_centre']], [/\b(cheese(?: ?shops?| ?mongers?)?)\b/, ['shop:cheese']], [/\b(wine ?(?:shops?|stores?))\b/, ['shop:wine']],
  [/\b(bakery|bakeries|croissants?|bread|pastr(?:y|ies)|patisseries?)\b/, ['shop:bakery', 'shop:pastry', 'cafe']], [/\b(ice ?cream|gelato|gelateria|sorbet|frozen yogh?urt)\b/, ['ice_cream']], [/\b(desserts?|sweets?|cakes?|something sweet)\b/, ['shop:pastry', 'ice_cream', 'shop:confectionery', 'shop:bakery', 'cafe', 'shop:chocolate']],
  [/\b(tea ?(?:houses?|rooms?|shops?)?|matcha)\b/, ['cafe', 'shop:tea']], [/\b(coffee(?: ?shops?)?|caf[eé]s?|espresso|kissaten)\b/, ['cafe', 'shop:coffee']],
  [/\bbeer gardens?\b/, ['biergarten', 'pub']], [/\b(pubs?|beers?|brewer(?:y|ies)|taprooms?|brewpubs?)\b/, ['pub', 'craft:brewery', 'biergarten', 'bar']], [/\bwiner(?:y|ies)|vineyards?\b/, ['craft:winery', 'shop:wine']], [/\b(night ?clubs?|clubs?|clubbing|dancing)\b/, ['nightclub', 'bar']], [/\b(salsa|tango|bachata|danc(?:e|ing) (?:class(?:es)?|lessons?|studios?))\b/, ['dance']],
  [/\b(cocktails?|speakeas(?:y|ies)|bars?|drinks?|night ?caps?|izakayas?)\b/, ['bar', 'pub']], [/\b(food halls?|food courts?|night markets?|markets?)\b/, ['marketplace', 'food_court']], [/\b(hotels?|inns?|ryokans?|places? to stay|bed and breakfasts?)\b/, ['hotel']], [/\b(sights?|attractions?|landmarks?|things to (?:do|see)|sightseeing)\b/, ['attraction', 'museum', 'viewpoint', 'gallery', 'park']],
  [/\b(restaurants?|dinner|lunch|brunch|breakfast|supper|food|eat|table|bistros?|brasseries?|diners?|taverns?|trattorias?|osterias?|steakhouses?)\b/, ['restaurant', 'cafe', 'fast_food']],
];
/** Cuisines by what people call them, and how the map writes them */
const CUISINES: [RegExp, string[]][] = [
  [/\bramen\b/, ['ramen']], [/\b(sushi|omakase|sashimi)\b/, ['sushi', 'sashimi']], [/\bizakayas?\b/, ['izakaya', 'yakitori']], [/\b(yakitori)\b/, ['yakitori']], [/\b(udon|soba)\b/, ['udon', 'soba']], [/\btempura\b/, ['tempura']], [/\bokonomiyaki\b/, ['okonomiyaki']], [/\b(tonkatsu|katsu)\b/, ['tonkatsu', 'katsu']], [/\byakiniku\b/, ['yakiniku', 'barbecue']], [/\bjapanese\b/, ['japanese', 'sushi', 'ramen', 'izakaya', 'udon', 'soba', 'yakitori', 'tempura']],
  [/\bkorean (?:bbq|barbecue)\b/, ['korean_bbq', 'korean_barbecue', 'korean']], [/\b(korean|bibimbap)\b/, ['korean']], [/\b(dim ?sum)\b/, ['dim_sum', 'dimsum', 'cantonese']], [/\b(hot ?pot|shabu\w*)\b/, ['hotpot', 'hot_pot', 'shabu-shabu']], [/\b(dumplings?|jiaozi|gyoza)\b/, ['dumpling', 'dumplings', 'gyoza']], [/\b(sichuan|szechuan)\b/, ['sichuan', 'chinese']], [/\bcantonese\b/, ['cantonese', 'chinese']], [/\bchinese\b/, ['chinese', 'cantonese', 'sichuan', 'dim_sum', 'hotpot', 'dumpling', 'taiwanese']], [/\btaiwanese\b/, ['taiwanese']],
  [/\b(noodles?)\b/, ['noodle', 'noodles', 'ramen', 'udon', 'soba', 'pho']], [/\bthai\b/, ['thai']], [/\b(pho|banh mi)\b/, ['pho', 'vietnamese']], [/\bvietnamese\b/, ['vietnamese', 'pho']], [/\b(curry)\b/, ['curry', 'indian']], [/\bindian\b/, ['indian', 'curry', 'south_indian', 'north_indian']], [/\b(nepal(?:i|ese))\b/, ['nepalese', 'nepali']], [/\b(indonesian)\b/, ['indonesian']], [/\b(malaysian)\b/, ['malaysian']], [/\b(filipino)\b/, ['filipino']],
  [/\bpizzas?|pizzerias?\b/, ['pizza']], [/\bpasta\b/, ['pasta', 'italian', 'italian_pizza']], [/\bitalian|trattorias?|osterias?\b/, ['italian', 'pasta', 'pizza', 'italian_pizza']], [/\bbistros?\b/, ['bistro', 'brasserie', 'french']], [/\bbrasseries?\b/, ['brasserie', 'french', 'bistro']], [/\bfrench\b/, ['french', 'bistro', 'brasserie']], [/\b(tapas|pintxos)\b/, ['tapas', 'spanish']], [/\bspanish\b/, ['spanish', 'tapas']], [/\bportuguese\b/, ['portuguese']], [/\bgreek\b/, ['greek']], [/\bmediterranean\b/, ['mediterranean', 'greek']],
  [/\b(kebabs?|d[oö]ner)\b/, ['kebab', 'turkish', 'doner']], [/\bturkish\b/, ['turkish', 'kebab']], [/\b(lebanese|middle eastern|falafel|hummus)\b/, ['lebanese', 'middle_eastern', 'arab', 'falafel']], [/\bmoroccan\b/, ['moroccan']], [/\b(ethiopian|eritrean)\b/, ['ethiopian', 'eritrean']], [/\b(persian|iranian)\b/, ['persian', 'iranian']], [/\bgeorgian\b/, ['georgian']],
  [/\b(mexican|taquerias?)\b/, ['mexican', 'tacos', 'tex-mex']], [/\b(tacos?|burritos?)\b/, ['tacos', 'taco', 'burrito', 'mexican']], [/\bperuvian|ceviche\b/, ['peruvian', 'ceviche']], [/\b(brazilian|churrascarias?)\b/, ['brazilian']], [/\b(argentin(?:e|ian))\b/, ['argentinian', 'argentine', 'steak_house']],
  [/\bburgers?\b/, ['burger']], [/\b(steaks?|steak ?houses?)\b/, ['steak_house', 'steak']], [/\b(bbq|barbecue|barbeque|grill)\b/, ['barbecue', 'bbq', 'grill']], [/\b(seafood|oysters?|lobster)\b/, ['seafood', 'oysters', 'fish']], [/\b(fish and chips)\b/, ['fish_and_chips']], [/\b(fried chicken|wings)\b/, ['chicken', 'wings', 'fried_chicken']], [/\bamerican\b/, ['american']], [/\b(soul food|southern)\b/, ['soul_food', 'southern']], [/\b(fondue|swiss)\b/, ['fondue', 'swiss']], [/\bgerman\b/, ['german', 'bavarian']],
  [/\b(brunch|breakfast|pancakes?)\b/, ['brunch', 'breakfast', 'pancake']], [/\b(cr[eê]pes?)\b/, ['crepe']], [/\bwaffles?\b/, ['waffle']], [/\b(donuts?|doughnuts?)\b/, ['donut', 'doughnut']], [/\bbagels?\b/, ['bagel']], [/\b(boba|bubble tea)\b/, ['bubble_tea']], [/\bsandwich(?:es)?\b/, ['sandwich']], [/\bsalads?\b/, ['salad']], [/\bpoke\b/, ['poke', 'hawaiian']],
  // Kitchens the map writes and people ask for, by how often it has them
  [/\b(regional|typical|home ?style|(?:local|traditional|authentic) (?:food|cuisine|kitchen|cooking|dishes|dish|specialit(?:y|ies)|specialt(?:y|ies)))\b/, ['regional', 'local', 'traditional']], [/\basian\b/, ['asian', 'chinese', 'japanese', 'thai', 'vietnamese', 'korean']], [/\bwestern\b/, ['western', 'italian', 'french', 'steak_house', 'european', 'american']], [/\bfine dining|gastronomic\b/, ['fine_dining']], [/\bbuffets?\b/, ['buffet']],
  [/\btakoyaki\b/, ['takoyaki', 'okonomiyaki']], [/\b(unagi|eel)\b/, ['unagi', 'eel']], [/\bteppanyaki\b/, ['teppanyaki']], [/\b(kaiseki|kappo)\b/, ['kaiseki', 'japanese', 'fine_dining']], [/\b(gyudon|beef bowls?|donburi)\b/, ['beef_bowl', 'donburi', 'gyudon']], [/\b(gimbap|kimbap)\b/, ['gimbap', 'korean']], [/\b(malatang|mala)\b/, ['malatang', 'hotpot', 'sichuan']], [/\b(congee)\b/, ['congee']], [/\bbeef noodles?\b/, ['beef_noodle', 'noodle']],
  [/\b(austrian|heurigen?|beisl)\b/, ['austrian', 'heuriger', 'buschenschank']], [/\b(british|english|sunday roast)\b/, ['british', 'english', 'pub']], [/\birish\b/, ['irish']], [/\bbelgian\b/, ['belgian', 'friture']], [/\b(nordic|scandinavian|swedish|danish|norwegian|finnish)\b/, ['scandinavian', 'nordic', 'swedish', 'danish', 'norwegian', 'finnish']], [/\bpolish\b/, ['polish']], [/\b(russian)\b/, ['russian']], [/\bukrainian\b/, ['ukrainian']],
  [/\b(czech)\b/, ['czech']], [/\bhungarian\b/, ['hungarian']], [/\bromanian\b/, ['romanian']], [/\b(croatian|balkan|serbian|bosnian)\b/, ['croatian', 'balkan', 'serbian', 'bosnian']], [/\bbasque\b/, ['basque', 'basque_ciderhouse', 'tapas']], [/\bcatalan\b/, ['catalan', 'spanish']], [/\bgalician\b/, ['galician', 'spanish']], [/\b(gyros|souvlaki)\b/, ['gyros', 'souvlaki', 'greek']], [/\barmenian\b/, ['armenian']],
  [/\b(syrian|shawarma)\b/, ['syrian', 'shawarma', 'middle_eastern', 'arab', 'lebanese']], [/\begyptian\b/, ['egyptian', 'middle_eastern', 'arab']], [/\b(afghan)\b/, ['afghan']], [/\b(pakistani)\b/, ['pakistani', 'indian']], [/\b(sri lankan)\b/, ['sri_lankan']], [/\b(uzbek)\b/, ['uzbek']], [/\b(tibetan)\b/, ['tibetan', 'nepalese']], [/\b(laotian|lao)\b/, ['lao']], [/\bcambodian|khmer\b/, ['cambodian', 'khmer']], [/\b(african|west african|nigerian|senegalese)\b/, ['african', 'west_african', 'nigerian', 'senegalese']],
  [/\b(caribbean|jamaican|jerk)\b/, ['caribbean', 'jamaican', 'jerk']], [/\b(cuban)\b/, ['cuban']], [/\b(latin(?: american)?)\b/, ['latin_american', 'mexican', 'colombian', 'peruvian']], [/\b(colombian|venezuelan|arepas?)\b/, ['colombian', 'venezuelan', 'arepa']], [/\b(salvadoran|pupusas?)\b/, ['salvadoran', 'pupusa']], [/\bbolivian\b/, ['bolivian']], [/\bempanadas?\b/, ['empanada', 'argentinian']], [/\bcajun|creole\b/, ['cajun', 'creole']], [/\bhawaiian\b/, ['hawaiian', 'poke']],
  [/\bchurros?\b/, ['churro', 'churros']], [/\bhot ?dogs?\b/, ['hot_dog', 'hotdog']], [/\b(juice(?: bars?)?|smoothies?|acai|a[cç]a[ií])\b/, ['juice', 'smoothie', 'açaí', 'acai']], [/\bsoups?\b/, ['soup']], [/\b(galettes?)\b/, ['crepe', 'savory_pancakes']],
];
const DIETS: [RegExp, string][] = [[/\bvegan\b/, 'vegan'], [/\b(vegetarian|veggie)\b/, 'vegetarian'], [/\bhalal\b/, 'halal'], [/\bkosher\b/, 'kosher'], [/\bgluten.?free\b/, 'gluten free']];
// What says nothing about which place: the rest of a request in words
const PLAIN = new Set('a an the and or of for with in on at to near nearby around by me us we our two couple date night tonight evening tomorrow weekend good best nice great lovely cute romantic cozy cosy quiet calm cheap affordable inexpensive budget fancy upscale classy casual fun cool trendy hidden gem local authentic traditional real little small big new old open late early top rated popular famous favorite favourite outdoor outside indoor inside seating patio terrace place places spot spots somewhere something house shop shops store stores bar bars club room rooms style kind any some first second anniversary birthday walk drink drinks food dinner lunch classic modern lively vibrant intimate independent unique special perfect relaxed laid back chill aesthetic scenic pretty beautiful amazing excellent recommended highly view views with'.split(' '));

export interface Want { kinds: string[]; cuisines: string[]; diets: string[]; wine: boolean; words: string[]; all: string; /** Something in it that isn't a kind of place, however short */ left: boolean; /** In English, and what's written over the door of one */ en: string; doors: string[]; /** Their own word for it: trattoria, boteco, fado */ own: string[]; /** Dinner with a view, a cafe in the park: what the map can't promise */ near?: 'a view' | 'the water' | 'green' | null }
const OUTSIDE: Record<string, NonNullable<Want['near']>> = { viewpoint: 'a view', beach: 'the water', beach_resort: 'the water', park: 'green', garden: 'green' };
const EITHER = /(?<!\p{L})(?:or|oder|ou|oppure)(?!\p{L})|(?<!para|pra|com|sobre|até|em) o |または|それか|아니면|또는|이나|或者|还是|還是/iu;
// Names that sound like it. No more than that: the map doesn't say who has a view.
const SOUNDS = { 'a view': /\bsky|roof|view|vista|panoram|terrace|terrazza|terraza|terrasse|belvedere|top of|スカイ|天空|展望|空中|屋上|テラス|스카이|루프|전망|뷰|云顶|雲頂|天台|露台|观景|觀景/i, 'the water': /beach|sea|ocean|bay|pier|harbou?r|marina|water|lake|river|playa|plage|mer|mare|lido|strand|hafen|puerto|praia|海|湾|灣|港|浜|바다|비치|오션|해변/i, green: /garden|park|green|terrace|patio|jardin|garten|giardino|jard[ií]n|庭|森|公園|公园|정원|가든|숲/i };
/** What a country cooks at home. There the map mostly writes "regional", and nobody asks for that. */
const OWN: Record<string, string> = { IT: 'italian', FR: 'french', DE: 'german', AT: 'austrian', CH: 'swiss', BE: 'belgian', ES: 'spanish', PT: 'portuguese', GR: 'greek', JP: 'japanese', KR: 'korean', CN: 'chinese', TW: 'taiwanese', HK: 'cantonese', TH: 'thai', VN: 'vietnamese', IN: 'indian', ID: 'indonesian', MY: 'malaysian', PH: 'filipino', TR: 'turkish', LB: 'lebanese', MA: 'moroccan',
  MX: 'mexican', BR: 'brazilian', AR: 'argentinian', PE: 'peruvian', CO: 'colombian', VE: 'venezuelan', BO: 'bolivian', CU: 'cuban', JM: 'jamaican', US: 'american', GB: 'british', IE: 'irish', PL: 'polish', CZ: 'czech', HU: 'hungarian', RO: 'romanian', HR: 'croatian', UA: 'ukrainian', RU: 'russian', SE: 'swedish', DK: 'danish', NO: 'norwegian', FI: 'finnish', AM: 'armenian', GE: 'georgian', ET: 'ethiopian', NP: 'nepalese', PK: 'pakistani' };
const LOCAL = ['regional', 'local', 'traditional'];
/** An Italian restaurant in Italy is "regional" on the map more often than not, and something local in Lisbon is Portuguese */
export function there(want: Want, country: string): Want {
  const own = OWN[country]; if (!own) return want;
  const add = want.cuisines.includes(own) ? LOCAL : want.cuisines.includes('regional') ? [own] : [];
  return add.length ? { ...want, cuisines: [...want.cuisines, ...add.filter(c => !want.cuisines.includes(c))] } : want;
}
// Said of half the places in a town, so it tells one from another as little as "nice" does
const EVERYWHERE = new Set('restaurant restaurants ristorante ristoranti restaurante restaurantes resto cafe cafes coffee caffe kaffee kahve bars dinner diner lunch brunch breakfast cena pranzo jantar almoco comida comer essen abendessen museum museums museo musee museu park parks parque parc parco hotel hotels market shop shops store stores house food place places cinema movie movies film films casa casas maison haus salon sala theater theatre garden gardens walk art gallery music レストラン カフェ コーヒー 食堂 식당 맛집 카페 커피 餐厅 餐廳 餐馆 咖啡 咖啡馆 咖啡店 公園 公园 공원 美術館 博物館 박물관 미술관'.split(' '));
const ownWords = (what: string, over: string[], cuisines: string[]): string[] => [...new Set(fold(what).split(' ').filter(x => !PLAIN.has(x) && !EVERYWHERE.has(x) && !over.includes(x) && !cuisines.includes(x) && inEnglish(x) !== '' && (/[\u0e00-\u0e7f\u2e80-\uffdc]/.test(x) ? x.length > 1 && x.length < 6 : x.length > 3)).flatMap(x => (/^[a-z]{4,}s$/.test(x) ? [x, x.slice(0, -1)] : [x])))];
/** "a quiet wine bar", "ramen", "Zuni Cafe": kinds of place, cuisines, and what's left, which may be somebody's name */
export function wanted(what: string): Want {
  const en = inEnglish(what), w = ` ${en} `, kinds: string[] = [], cuisines: string[] = [];
  let rest = w;
  for (const [re, list] of CUISINES) if (re.test(w)) { cuisines.push(...list.filter(c => !cuisines.includes(c))); rest = rest.replace(new RegExp(re.source, 'g'), ' '); }
  for (const [re, list] of KINDS) if (re.test(rest) || (!cuisines.length && re.test(w))) { kinds.push(...list.filter(k => !kinds.includes(k))); rest = rest.replace(new RegExp(re.source, 'g'), ' '); }
  const diets = DIETS.filter(([re]) => re.test(w)).map(([re, d]) => { rest = rest.replace(new RegExp(re.source, 'g'), ' '); return d; });
  const wine = /\b(wine|vin|vino|enotecas?)\b/.test(w) && !kinds.includes('shop:wine');
  if (wine) { rest = rest.replace(/\b(wine|natural|vin|vino|enotecas?)\b/g, ' '); for (const k of ['bar', 'restaurant', 'cafe', 'pub']) if (!kinds.includes(k)) kinds.push(k); }
  // "A restaurant with a view" is a restaurant, not a viewpoint; "a park or a cafe" is either
  let near: Want['near'] = null;
  if ((cuisines.length || kinds.some(k => EATS.includes(k))) && kinds.some(k => OUTSIDE[k]) && !EITHER.test(what)) { near = OUTSIDE[kinds.find(k => OUTSIDE[k])!]; for (let i = kinds.length - 1; i >= 0; i--) if (OUTSIDE[kinds[i]] || kinds[i] === 'attraction') kinds.splice(i, 1); }
  const over = fold(rest).split(' ').filter(x => x && !PLAIN.has(x)), words = over.filter(x => x.length > 1);
  return { kinds, cuisines, diets, wine, words, near, en, doors: doors(en), own: ownWords(what, words, cuisines), all: fold(what), left: over.some(x => x.length > 1 || /[\u2e80-\uffdc]/.test(x)) };
}

/** The map's own word for a kitchen is mostly English, and now and then ラーメン, 川菜 or korean_food */
const asked = new Map<string, string>();
const kitchens = (l: string[]): string[] => (l.some(c => /[^\x00-\x7f]|_food$/.test(c)) ? l.flatMap(c => { if (!/[^\x00-\x7f]|_food$/.test(c)) return [c]; let en = asked.get(c); if (en === undefined) { en = inEnglish(c.replace(/_/g, ' ').replace(/ food$/, '')).replace(/ /g, '_'); if (asked.size < 5000) asked.set(c, en); } return en && en !== c ? [c, en === 'hot_pot' ? 'hotpot' : en] : [c]; }) : l);

const QUICK = new Set(['ramen', 'beef_bowl', 'burger', 'kebab', 'sandwich', 'chicken', 'fried_chicken', 'noodle', 'udon', 'soba', 'donut', 'bagel', 'hot_dog', 'fish_and_chips', 'friture', 'pizza', 'tacos']);
/** A word over the door: whole, or as German and Japanese build theirs ("Griechenbeisl", 炭火焼鳥) */
function written(name: string, signs: string[]): boolean {
  if (!signs.length) return false;
  const words = name.split(' '), whole = words.join('');
  return signs.some(d => (/[\u0e00-\u0e7f\u2e80-\uffdc]/.test(d) ? whole.includes(d) : words.some(w => w === d || w === `${d}s` || (d.length > 4 && w.endsWith(d)) || (d.length > 6 && w.startsWith(d)))));
}

/** Somewhere one goes in daylight: "Saturday" for a museum isn't seven in the evening */
export const byDay = (what: string): boolean => { const w = wanted(what); return !w.cuisines.length && !w.wine && w.kinds.length > 0 && ['park', 'garden', 'museum', 'gallery', 'zoo', 'aquarium', 'beach', 'cafe', 'viewpoint', 'marketplace', 'shop:'].some(k => w.kinds[0].startsWith(k)); };

const WINE = /\b(wine|wines|vin|vins|vino|vinos|vini|vinho|wein|enoteca|vinoteca|bodega|weinbar)\b|ワイン|와인|葡萄酒|红酒|紅酒/i;
/** How well a place is what they asked for: nothing when it isn't */
export function fits(s: Spotted, want: Want): number {
  const name = ` ${fold(s.name)} ${s.en ? fold(s.en) : ''} `, eats = EATS.includes(s.kind), cuisine = kitchens(s.cuisine);
  // Somebody asked for it by name. 寿司大 is a name in three letters; "La Taqueria" is one too, though each of its words is a kind of place.
  const near = /[\u2e80-\uffdc]/.test(want.all), whole = want.all.length > (near ? 2 : 3) && (name.includes(` ${want.all} `) || (near && name.replace(/ /g, '').includes(want.all.replace(/ /g, '')))), called = whole && want.left ? 14 : 0, said = want.words.filter(w => name.includes(` ${w} `) || (/[\u2e80-\uffdc]/.test(w) && name.replace(/ /g, '').includes(w))).length;
  if (called) return called;
  if (want.diets.length && eats && !want.diets.some(d => s.tags.includes(d) || (d === 'vegetarian' && s.tags.includes('vegan')) || s.cuisine.includes(d))) return 0;
  const theirs = written(name, want.own), over = theirs || written(name, want.doors);
  let v = 0;
  if (whole && want.all.includes(' ') && !want.cuisines.length && !want.kinds.includes(s.kind)) return want.kinds.length ? 8 : 12;
  if (want.cuisines.length) {
    if (!eats && !s.kind.startsWith('shop:')) return 0;
    const at = Math.min(...want.cuisines.map((c, i) => (cuisine.includes(c) ? i * 0.6 + cuisine.indexOf(c) * 0.5 : 99)));
    v = at < 99 ? 9 - Math.min(at, 5) : s.kind !== 'ice_cream' && (over || want.cuisines.slice(0, 2).some(c => name.includes(` ${c.replace(/_/g, ' ')} `))) ? 7 : 0;
    if (!v) return 0;
  } else if (want.wine) {
    if (!eats || !(s.tags.includes('wine') || WINE.test(`${s.name} ${s.en ?? ''}`) || cuisine.some(c => /wine/.test(c)))) return 0;
    v = (WINE.test(`${s.name} ${s.en ?? ''}`) ? 9 : 6) + (s.kind === 'bar' ? 2 : 0);
  } else if (want.kinds.length) {
    const i = want.kinds.indexOf(s.kind); if (i < 0) return 0;
    v = 9 - Math.min(i * 2.6, 7);
    // Jazz, karaoke: a bar only counts when it says so itself
    if (/jazz|blues|live music|concert|gig|karaoke|board ?game/.test(want.en) && [...SITS, 'nightclub'].includes(s.kind) && !over && !/jazz|blues|live|music|karaoke|board|game|ジャズ|재즈|爵士|カラオケ|노래/i.test(`${s.name} ${s.en ?? ''}`)) return 0;
  } else if (want.diets.length && eats) v = 7;
  else {
    // Nothing on the lists: a cuisine nobody thought of, or a name
    if (want.words.some(w => cuisine.includes(w))) v = 8; else if (!said || said < want.words.length) return 0;
  }
  // Dinner with a view isn't had standing up
  if (want.near === 'a view' && (s.kind === 'fast_food' || cuisine.some(c => QUICK.has(c)))) v -= 4;
  return v + said * 3 + (v > 0 ? (theirs ? 4 : over ? 2 : 0) : 0) + (want.near && SOUNDS[want.near].test(`${s.name} ${s.en ?? ''}`) ? 4 : 0) + (whole && want.all.includes(' ') ? 3 : 0);
}

const LABEL: Record<string, string> = { 'shop:music': 'Record shop', 'shop:art': 'Art shop', 'shop:books': 'Bookshop', 'shop:wine': 'Wine shop', 'shop:jewelry': 'Jeweler', 'shop:gift': 'Gift shop', 'shop:tea': 'Tea shop', 'shop:coffee': 'Coffee shop', 'shop:confectionery': 'Sweet shop', 'shop:pastry': 'Pastry shop', 'shop:perfumery': 'Perfume shop', 'shop:games': 'Game shop', 'shop:toys': 'Toy shop', 'shop:cheese': 'Cheese shop', 'shop:pottery': 'Pottery', 'shop:chocolate': 'Chocolate shop', arts_centre: 'Arts center', public_bath: 'Bathhouse', biergarten: 'Beer garden', escape_game: 'Escape room', theatre: 'Theater', miniature_golf: 'Mini golf', amusement_arcade: 'Arcade', karaoke_box: 'Karaoke', fast_food: 'Street food' };
const kindName = (s: Spotted, want: Want): string => {
  const c = want.cuisines.find(x => s.cuisine.includes(x)) ?? s.cuisine[0], bar = s.kind === 'bar' || s.kind === 'pub';
  if (want.wine && bar) return 'Wine bar';
  if (EATS.includes(s.kind) && c && !(s.kind === 'cafe' && c === 'coffee_shop') && !(s.kind === 'ice_cream' && c === 'ice_cream')) return `${titleCase(c)}${s.kind === 'restaurant' || s.kind === 'fast_food' ? '' : ` ${bar ? 'bar' : titleCase(s.kind).toLowerCase()}`}`;
  return LABEL[s.kind] ?? titleCase(s.kind.replace(/^(shop|sport|craft):/, ''));
};

/** Their own clock there, or the moment they said they'd go */
export function clockAt(when: string | null | undefined, tz: string | null, now = new Date()): At | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})/.exec(when ?? '');
  if (m) return { weekday: new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay(), minutes: +m[4] * 60 + +m[5], month: +m[2], day: +m[3] };
  if (!tz) return null;
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(now).map(x => [x.type, x.value]));
  return { weekday: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), minutes: +p.hour * 60 + +p.minute, month: +p.month, day: +p.day };
}

/** The best of what's there: what fits, what's looked after, what's close, and nothing that's closed when they'd go */
export function choose(list: Spotted[], want: Want, o: { at: At | null; radius: number; limit: number }): { s: Spotted; open: boolean | null; until: number | null }[] {
  const scored = list.flatMap(s => {
    const v = fits(s, want); if (!v) return [];
    const { open, until } = o.at ? openAt(s.hours, o.at, 45) : { open: null, until: null };
    return [{ s, open, until, v: v + s.worth * 0.7 + (open ? 2 : 0) - (s.away / Math.max(600, o.radius)) * 4 }];
  }).sort((a, b) => b.v - a.v);
  // Closed then: only somebody who asked for it by name hears about it
  const named = scored.filter(x => fits(x.s, want) >= 14), good = named.length ? named.slice(0, 3) : scored.filter(x => x.open !== false), out: typeof good = [];
  for (const x of good) if (!out.some(y => fold(y.s.name) === fold(x.s.name))) { out.push(x); if (out.length >= o.limit) break; }
  return out;
}

/** What she's told to do with them. The exam (scripts/bella-exam.mjs) tells her the same. */
export const spotsNote = (spots: Spot[], list: string): string => `${spots.length} real places are shown under your reply as cards with the address, hours and a ${spots.some(s => s.bookable) ? 'Reserve button (it books the table; you call the place when it has a phone and calls are on)' : 'map'}: ${list}. Recommend the two or three that fit them best, a line each on why: what they like, and what is written here about it (what it is, which street, how late, how far). Name no place that isn't in this list. You haven't been there: nothing about the food being good, how known or loved it is, the crowd, the light or the nearest station. Never say anything is booked. Do not paste links.`;
/** What Bella is told of what she found. Nobody looked, nothing there and no such place are three different things. */
export async function spotsForBella(what: string, where: string, w: Whereabouts & { when?: string | null; between?: string | null } = {}): Promise<{ spots: Spot[]; list: string; near: string | null } | { why: string }> {
  let got: Looked;
  try { got = await spotsFor(what, where, w); }
  catch (e) {
    console.error('own map', String((e as Error)?.message ?? e).slice(0, 120));
    const spots = await findSpots(what, where, fetch, 6, (w.country ?? 'us').toLowerCase()).catch(() => []);
    if (!spots.length) return { why: "The map could not be reached just now, so nobody looked. Say in one short line that you can't look at the moment. If you name anywhere anyway, say that it's from memory and may have closed. Don't try again in this reply." };
    got = { spots, near: where, rough: false, missed: null, notes: spots.map(s => (s.hours ? `hours: ${s.hours}` : 'hours not on the map')) };
  }
  if (!got.near) return { why: `"${got.missed ?? where}" isn't on the map. Try the city alone, or ask in one short question which city it's in.` };
  const far = howFar(w.country);
  if (got.each && got.each[1] > FAR) return { why: `${where} and ${w.between} are about ${far(got.each[1])} apart. That's a trip, not a dinner halfway: say so warmly, and offer what fits, a weekend somewhere they'd both like (plan_trip), or something at the same moment from where each of them is.` };
  if (!got.spots.length) return { why: `Nothing on the map that is ${what} around ${got.near}${w.when ? ' and open then' : ''}. Try once more with a broader kind of place. The map misses some, so if you still find none, say that you didn't find one, not that there is none, and don't name places from memory as if you had looked.` };
  const list = got.spots.map((s, i) => `${s.name} (${s.kind}${s.address ? `, ${s.address}` : ''}; ${got.notes[i]})`).join('; ');
  const halfway = got.each ? `. That's about halfway: for whoever starts in ${where} it's ${far(got.each[0])}, for whoever starts in ${w.between} ${far(got.each[1])}, as the crow flies. Say where it is and that it's about as far for both of you, and that you don't know how the trains or the traffic run` : '';
  return { spots: got.spots, near: got.near, list: `${list}. All around ${got.near}${got.later ? ". None of these is known to be open right now: say so first, in half a line, and then when they open" : ''}${halfway}${got.rough ? `: only the city could be found, not "${where}" itself, so say that` : ''}${got.missed ? `. Nothing there is called "${got.missed}": if that was a name they gave, say you didn't find it before offering these` : ''}${got.wish ? `. They would like one that ${got.wish}: the map doesn't know that about any of these. Say so in a few words, and that its own page or a call will tell` : ''}. The hours are what the map says for when they'd go${got.holiday ? `, and that day is ${got.holiday}: many places keep other hours then, or are full or closed. Say so in a few words, and that it's worth a call or a booking first` : ''}` };
}

const MILES = new Set(['US', 'GB', 'LR', 'MM']);
/** In the miles or the kilometres they count in at home */
const howFar = (country: string | null | undefined) => (m: number): string => (country && MILES.has(country) ? (m < 250 ? 'around the corner' : m < 16_000 ? `${(m / 1609.34).toFixed(1)} miles` : `${Math.round(m / 1609.34)} miles`) : m < 950 ? `${Math.max(50, Math.round(m / 50) * 50)} m` : m < 10_000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 1000)} km`);
/** Further apart than this, meeting halfway for the evening is no evening */
const FAR = 400_000;
// What people ask for that no map has
const FEELS: [RegExp, string][] = [[/\b(?:quiet|calm|peaceful|not too loud)\b|静か|落ち着|조용|안정|安静|清静|\bcalme|tranquill|\bruhig|tranquil|\bsossegad|\btenang|\bsakin|yên tĩnh|\brustig|\bcich|\blugn|هادئ|ησυχ|тих/iu, 'is quiet'], [/\bromantic|intimate|ロマンチ|로맨틱|분위기|浪漫|romantiq|intime|romantic|romantisch|rom[aâ]ntic|雰囲気|\bromantis|رومانسي|lãng mạn/iu, 'is romantic'], [/\b(?:cozy|cosy|snug)\b|居心地|아늑|温馨|溫馨|\bcosy|accoglient|gemütlich|acogedor|aconcheg/iu, 'is cozy'],
  [/\b(?:cheap|affordable|inexpensive|budget)\b|安い|저렴|싼|便宜|pas cher|économique|economic|günstig|billig|\bbarat/iu, 'is cheap'], [/\b(?:outdoor|outside|patio|terrace|al fresco)\b|テラス|屋外|테라스|야외|露天|户外|terrasse|en plein air|terrazza|all['’]aperto|draußen|terraza|al aire libre|ao ar livre/iu, 'has tables outside'], [/\b(?:fancy|upscale|classy)\b|高級|고급|高档|高檔|\bchic\b|elegant|\bschick|\bfino\b|chique/iu, 'is dressed up']];
export interface Looked {
  spots: Spot[]; near: string | null; rough: boolean; notes: string[];
  /** It's late: none of these is known to be open now, and nobody said when they'd go */ later?: boolean;
  /** New Year's Eve, say: the hours on the door may not hold */
  holiday?: string | null;
  /** Two of them set out from two places: how far each is from here, in metres as the crow flies */
  each?: [number, number];
  /** The words that could have been somebody's name, when nothing there is called that */
  missed: string | null;
  /** They asked for a view, the water, or somewhere quiet: which of these is that, the map doesn't know */
  wish?: string | null;
}
/**
 * Real places for what they asked, around where they are, that are open when they'd go. `near` is null when the place they named isn't on any map.
 * Throws when the map can't be reached, so that nobody is told "there is nothing there" when nobody looked.
 */
export async function spotsFor(what: string, where: string, w: Whereabouts & { when?: string | null; between?: string | null; limit?: number; now?: Date } = {}, fetchImpl: typeof fetch = fetch): Promise<Looked> {
  const first = await placeCalled(where, w, fetchImpl), limit = w.limit ?? 6;
  if (!first) return { spots: [], near: null, rough: false, notes: [], missed: null };
  // Two people, two front doors: somewhere about as far for both
  const other = w.between ? await placeCalled(w.between, { ...w, near: first }, fetchImpl) : null;
  if (w.between && !other) return { spots: [], near: null, rough: false, notes: [], missed: w.between };
  // The middle between two cities a day apart is a field, or a sea
  if (other && metres(first, other) > FAR) return { spots: [], near: first.label, rough: false, notes: [], missed: null, each: [0, metres(first, other)] };
  const at: FoundPlace = other ? await inTheMiddle(first, other, fetchImpl) : first, each: [number, number] | undefined = other ? [metres(at, first), metres(at, other)] : undefined;
  const want = there(wanted(what), at.country), us = at.country === 'US' || at.country === 'CA', tz = zoneAt(at.lat, at.lng, at.country), then = clockAt(w.when, tz, w.now), day = /^\d{4}-\d{2}-\d{2}/.exec(w.when ?? '')?.[0] ?? new Intl.DateTimeFormat('en-CA', { timeZone: tz ?? 'UTC' }).format(new Date());
  const holiday = holidayOn(at.country, day);
  const near = at.kind === 'c' || at.kind === 'v' ? 5000 : reachOf(at.kind); let radius = near, got: ReturnType<typeof choose> = [];
  // A few more a little further, and much further only when there's nothing at all
  for (let go = 0; go < 3 && got.length < (go < 2 ? Math.min(limit, 4) : 1); go++, radius *= 2.6) got = choose(await spotsAround(at, radius, fetchImpl), want, { at: then, radius, limit });
  // "The Strand, Manhattan": somebody who says a name means that one, and a name is worth a longer way
  const called = (s: Spotted) => { const n = ` ${fold(s.name)} ${fold(s.en ?? '')} `; return want.words.every(x => n.includes(` ${x}`) || (/[\u2e80-\uffdc]/.test(x) && n.replace(/ /g, '').includes(x))); };
  if (/\p{Lu}|[\p{Script=Han}\p{Script=Katakana}\p{Script=Hangul}]{2}/u.test(what) && want.words.some(x => x.length > (/[\u2e80-\uffdc]/.test(x) ? 1 : 3)) && !got.some(x => called(x.s))) {
    const there = choose((await spotsAround(at, 8000, fetchImpl)).filter(called), want, { at: null, radius: 8000, limit: 2 });
    if (there.length) got = [...there, ...got].slice(0, limit);
  }
  // Half past midnight, and every kitchen is closed. Whoever asked without saying when gets the places and when they open, not "there is none"
  const later = !w.when && !!then && !got.some(x => x.open);
  if (later) { radius = near; got = []; for (let go = 0; go < 3 && !got.length; go++, radius *= 2.6) got = choose(await spotsAround(at, radius, fetchImpl), want, { at: null, radius, limit: Math.min(limit, 4) }); }
  const opens = (s: Spotted) => { const n = then && opensNext(s.hours, then); return n ? `closed now, opens ${n.days === 0 ? 'today' : n.days === 1 ? 'tomorrow' : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][(then!.weekday + n.days) % 7]} at ${clock(n.at)}` : 'hours not on the map'; };
  // Close by it's in the same city; further out, whatever town it's really in
  const city = at.parent ?? ('ctvb'.includes(at.kind) ? at.name : null), towns = await Promise.all(got.map(({ s }) => (s.away < (at.parent ? 2500 : 5000) ? city : whereIs(s.lat, s.lng, fetchImpl).then(h => h.city, () => null))));
  const spots = got.map(({ s }, i): Spot => ({
    name: s.name.slice(0, 80), kind: kindName(s, want).slice(0, 40), address: [s.address, towns[i]].filter(Boolean).join(', ').slice(0, 120) || null, phone: s.phone && toE164(s.phone), website: s.site, hours: s.hours ? s.hours.slice(0, 220) : null,
    lat: s.lat, lng: s.lng, on: (h => (h && !holiday ? { day, spans: h } : null))(then && hoursOn(s.hours, then)), map: mapLink({ name: s.name, at: s.address, lat: s.lat, lng: s.lng }, at.country), bookable: SITS.includes(s.kind) || (us && s.kind === 'food_court'),
  }));
  const far = howFar(w.country ?? at.country), notes = got.map(({ s, open, until }) => [later ? opens(s) : open && until ? `open until ${clock(until)}` : open ? 'open' : open === false ? 'closed at that time' : 'hours not on the map', `${far(s.away)}${s.away < 250 && MILES.has(w.country ?? at.country) ? '' : ' away'}`, ...s.tags.filter(t => t !== 'wine')].join(', '));
  return { spots, near: at.label, rough: at.rough, notes, holiday, ...(later && got.length ? { later: true } : {}), wish: [want.near === 'a view' ? 'has a view' : want.near === 'the water' ? 'is by the water' : want.near ? 'is by a park or has a garden' : null, ...FEELS.filter(([re]) => re.test(what)).map(([, x]) => x)].filter(Boolean).slice(0, 2).join(' and ') || null, ...(each ? { each } : {}), missed: want.words.length && !got.some(({ s }) => want.words.some(w => ` ${fold(s.name)} ${fold(s.en ?? '')} ${s.cuisine.join(' ')} `.includes(w))) ? want.words.join(' ') : null };
}

// ---------- A day that holds ----------

/** On foot when it's near, else what a ride through a city takes, getting in and out of it too */
export const minutesBetween = (a: { lat: number; lng: number }, b: { lat: number; lng: number }): { walk: number | null; takes: number } => {
  const m = metres(a, b), walk = walkMinutes(m); return { walk: walk <= 40 ? walk : null, takes: Math.min(walk, 12 + Math.round(m / 400)) };
};

/** What doesn't hold in a day as it's laid out: somewhere that's closed when they'd be there, or further than the time between two parts. In words for Bella, who can put it right. */
export function wontHold(parts: { at: string; day: string; what: string; place: string | null }[], spots: Spot[]): string[] {
  const of = (p: { place: string | null }) => (p.place ? spots.find(s => fold(s.name) === fold(p.place!)) ?? null : null), at = (p: { at: string }) => +p.at.slice(0, 2) * 60 + +p.at.slice(3, 5), out: string[] = [];
  parts.forEach((p, i) => {
    const s = of(p), when = clockAt(`${p.day}T${p.at}`, null);
    if (s && when && openAt(s.hours, when, 30).open === false) { const h = hoursOn(s.hours, when); out.push(`${s.name} is closed at ${p.at} that day${h?.length ? ` (open ${h.map(([f, t]) => `${clock(f)} to ${clock(t)}`).join(' and ')})` : ' (closed all day)'}`); }
    const q = parts[i - 1], r = q && of(q); if (!s || !r || s === r || q.day !== p.day || s.lat == null || r.lat == null) return;
    const { takes } = minutesBetween({ lat: r.lat, lng: r.lng! }, { lat: s.lat, lng: s.lng! }), gap = at(p) - at(q);
    if (gap >= 0 && takes > gap - 20) out.push(`${r.name} to ${s.name} takes about ${takes} minutes, and there are ${gap} between ${q.at} and ${p.at}`);
  });
  return out.slice(0, 4);
}
