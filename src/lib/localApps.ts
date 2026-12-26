// The apps Bella gets things ready in, where the reader lives: the ones people there actually use (region.ts on the
// server holds the links). Shown under Apps in Ideas and goals, so a couple in Tokyo sees Tabelog and LINE, not OpenTable.

import type { Country } from '../i18n/locale';

export type AppCategory = 'table' | 'gifts' | 'food' | 'rides' | 'tickets';
export const LOCAL_APPS: Record<Country, Record<AppCategory, string[]>> = {
  US: { table: ['OpenTable', 'Resy'], gifts: ['Shop', 'Amazon', 'Target', 'UrbanStems'], food: ['DoorDash', 'Uber Eats', 'Instacart'], rides: ['Uber', 'Lyft'], tickets: ['Ticketmaster', 'Airbnb Experiences'] },
  CA: { table: ['OpenTable'], gifts: ['Amazon.ca'], food: ['Uber Eats', 'DoorDash', 'SkipTheDishes'], rides: ['Uber', 'Lyft'], tickets: ['Ticketmaster'] },
  GB: { table: ['OpenTable'], gifts: ['Bloom & Wild', 'Moonpig', 'Amazon.co.uk'], food: ['Deliveroo', 'Just Eat', 'Uber Eats'], rides: ['Uber', 'Bolt', 'TfL'], tickets: ['Ticketmaster'] },
  AU: { table: ['OpenTable'], gifts: ['Amazon.com.au'], food: ['Uber Eats', 'DoorDash'], rides: ['Uber', 'DiDi'], tickets: ['Ticketmaster'] },
  JP: { table: ['食べログ', 'ホットペッパー', 'OMAKASE'], gifts: ['楽天', 'Amazon.co.jp'], food: ['Uber Eats', '出前館'], rides: ['乗換案内', 'GO', 'Uber'], tickets: ['ぴあ', 'Airbnb'] },
  FR: { table: ['TheFork', 'Zenchef'], gifts: ['Amazon.fr', 'Fnac', 'Interflora'], food: ['Uber Eats', 'Deliveroo'], rides: ['RATP', 'Uber', 'G7'], tickets: ['Ticketmaster', 'Fnac Spectacles'] },
  IT: { table: ['TheFork'], gifts: ['Amazon.it', 'Interflora'], food: ['Glovo', 'Deliveroo', 'Just Eat'], rides: ['Trenitalia', 'Italo', 'FREENOW'], tickets: ['Ticketmaster', 'TicketOne'] },
  BR: { table: ['TheFork', 'Google Maps'], gifts: ['Mercado Livre', 'Amazon.com.br', 'Giuliana Flores'], food: ['iFood'], rides: ['Uber', '99'], tickets: ['Sympla', 'Ingresso.com'] },
  CN: { table: ['大众点评', '美团'], gifts: ['京东', '天猫', '淘宝'], food: ['美团外卖', '饿了么'], rides: ['滴滴'], tickets: ['大麦', '猫眼'] },
  CH: { table: ['TheFork'], gifts: ['Galaxus', 'Fleurop'], food: ['Uber Eats', 'Smood'], rides: ['SBB', 'Uber'], tickets: ['Ticketcorner', 'Ticketmaster'] },
  ES: { table: ['TheFork', 'Google Maps'], gifts: ['El Corte Inglés', 'Amazon.es', 'Interflora'], food: ['Glovo', 'Just Eat', 'Uber Eats'], rides: ['Cabify', 'Uber', 'Renfe'], tickets: ['Ticketmaster', 'Entradas.com'] },
  MX: { table: ['OpenTable', 'Google Maps'], gifts: ['Mercado Libre', 'Amazon.com.mx'], food: ['Rappi', 'Uber Eats', 'DiDi Food'], rides: ['Uber', 'DiDi'], tickets: ['Ticketmaster', 'Boletia'] },
  PT: { table: ['TheFork', 'Google Maps'], gifts: ['Fnac', 'Worten', 'El Corte Inglés'], food: ['Glovo', 'Uber Eats', 'Bolt Food'], rides: ['Uber', 'Bolt', 'CP'], tickets: ['Ticketline', 'BOL'] },
  KR: { table: ['캐치테이블', '네이버 예약'], gifts: ['카카오톡 선물하기', '쿠팡', '네이버 쇼핑'], food: ['배달의민족', '쿠팡이츠', '요기요'], rides: ['카카오 T', '네이버 지도'], tickets: ['NOL 티켓', 'YES24 티켓', '멜론티켓'] },
  OTHER: { table: ['TheFork', 'OpenTable', 'Google Maps'], gifts: ['Amazon'], food: ['Uber Eats'], rides: ['Uber'], tickets: ['Ticketmaster'] },
};

/** The same for everywhere Belluh is made at home in and doesn't have a way of writing of its own (src/i18n/place.ts), as Bella's kits have it */
const BY_PLACE: Record<string, Record<AppCategory, string[]>> = {
  DE: { table: ['OpenTable', 'Google Maps'], gifts: ['Amazon.de', 'OTTO', 'Fleurop'], food: ['Lieferando', 'Wolt', 'Uber Eats'], rides: ['FREENOW', 'Uber', 'DB Navigator'], tickets: ['Eventim', 'Ticketmaster'] },
  AT: { table: ['TheFork', 'Google Maps'], gifts: ['Amazon.de', 'Fleurop'], food: ['Lieferando', 'foodora', 'Wolt'], rides: ['Uber', 'Bolt', 'ÖBB'], tickets: ['oeticket'] },
  NL: { table: ['TheFork'], gifts: ['bol', 'Bloomon', 'Fleurop'], food: ['Thuisbezorgd', 'Uber Eats'], rides: ['NS', 'Uber', '9292'], tickets: ['Ticketmaster'] },
  BE: { table: ['TheFork', 'Resengo'], gifts: ['bol', 'Bongo', 'Interflora'], food: ['Deliveroo', 'Uber Eats', 'Takeaway.com'], rides: ['SNCB', 'STIB', 'Uber'], tickets: ['Ticketmaster'] },
  IE: { table: ['OpenTable'], gifts: ['Interflora', 'An Post'], food: ['Deliveroo', 'Just Eat', 'Uber Eats'], rides: ['FREENOW', 'Uber', 'Irish Rail'], tickets: ['Ticketmaster'] },
  SE: { table: ['TheFork'], gifts: ['Interflora', 'Prisjakt'], food: ['foodora', 'Wolt', 'Uber Eats'], rides: ['SL', 'Bolt', 'SJ'], tickets: ['Ticketmaster', 'Tickster'] },
  NO: { table: ['Google Maps'], gifts: ['Interflora', 'Prisjakt'], food: ['foodora', 'Wolt'], rides: ['Ruter', 'Vy', 'Uber'], tickets: ['Ticketmaster'] },
  DK: { table: ['DinnerBooking', 'TheFork'], gifts: ['Interflora', 'PriceRunner'], food: ['Wolt', 'Just Eat'], rides: ['Rejseplanen', 'DSB', 'Dantaxi'], tickets: ['Ticketmaster', 'Billetto'] },
  FI: { table: ['Google Maps'], gifts: ['Interflora', 'Verkkokauppa.com'], food: ['Wolt'], rides: ['HSL', 'VR', 'Bolt'], tickets: ['Lippu.fi', 'Ticketmaster'] },
  PL: { table: ['Google Maps'], gifts: ['Allegro', 'Poczta Kwiatowa'], food: ['Pyszne.pl', 'Glovo', 'Wolt'], rides: ['Bolt', 'Uber', 'FREENOW'], tickets: ['eBilet', 'Ticketmaster'] },
  CZ: { table: ['Google Maps'], gifts: ['Alza', 'Heureka'], food: ['Wolt', 'Foodora'], rides: ['Bolt', 'Uber', 'IDOS'], tickets: ['GoOut', 'Ticketmaster'] },
  HU: { table: ['Google Maps'], gifts: ['eMAG', 'Árukereső'], food: ['Wolt', 'Foodora'], rides: ['BudapestGO', 'Bolt'], tickets: ['Jegy.hu'] },
  RO: { table: ['Google Maps'], gifts: ['eMAG'], food: ['Glovo', 'Wolt', 'Bolt Food'], rides: ['Bolt', 'Uber'], tickets: ['iaBilet'] },
  GR: { table: ['Google Maps'], gifts: ['Skroutz'], food: ['efood', 'Wolt', 'Box'], rides: ['FREENOW', 'Uber'], tickets: ['more.com'] },
  TR: { table: ['Google Maps'], gifts: ['ÇiçekSepeti', 'Trendyol', 'Hepsiburada'], food: ['Yemeksepeti', 'Getir', 'Trendyol Go'], rides: ['BiTaksi', 'Uber'], tickets: ['Biletix', 'Passo'] },
  IL: { table: ['Ontopo', 'Tabit'], gifts: ['Zap'], food: ['Wolt', '10bis'], rides: ['Gett', 'Yango', 'Moovit'], tickets: ['Leaan'] },
  AE: { table: ['Google Maps'], gifts: ['noon', 'Amazon.ae', 'Floward'], food: ['Talabat', 'Deliveroo'], rides: ['Careem', 'Uber'], tickets: ['Platinumlist'] },
  SA: { table: ['Google Maps'], gifts: ['Floward', 'noon', 'Amazon.sa'], food: ['HungerStation', 'Jahez', 'Keeta'], rides: ['Uber', 'Careem'], tickets: ['WeBook'] },
  EG: { table: ['Google Maps'], gifts: ['Floward', 'Amazon.eg', 'noon'], food: ['Talabat', 'Breadfast'], rides: ['Uber', 'DiDi', 'inDrive'], tickets: ['Ticketsmarche'] },
  IN: { table: ['Zomato', 'EazyDiner'], gifts: ['Ferns N Petals', 'Amazon.in', 'Flipkart'], food: ['Swiggy', 'Zomato'], rides: ['Uber', 'Ola'], tickets: ['BookMyShow', 'District'] },
  BD: { table: ['Google Maps'], gifts: ['Daraz'], food: ['foodpanda', 'Foodi'], rides: ['Pathao', 'Uber'], tickets: ['Tickify'] },
  SG: { table: ['Chope'], gifts: ['Shopee', 'Lazada'], food: ['GrabFood', 'foodpanda'], rides: ['Grab', 'gojek', 'MRT'], tickets: ['SISTIC', 'Ticketmaster'] },
  MY: { table: ['Google Maps'], gifts: ['BloomThis', 'Shopee', 'Lazada'], food: ['GrabFood', 'foodpanda'], rides: ['Grab', 'MRT'], tickets: ['Ticket2U'] },
  ID: { table: ['Google Maps', 'WhatsApp'], gifts: ['Tokopedia', 'Shopee'], food: ['GoFood', 'GrabFood', 'ShopeeFood'], rides: ['Gojek', 'Grab'], tickets: ['Loket', 'tiket.com'] },
  TH: { table: ['Wongnai', 'Hungry Hub'], gifts: ['Shopee', 'Lazada'], food: ['LINE MAN', 'GrabFood'], rides: ['Grab', 'Bolt', 'BTS'], tickets: ['Thaiticketmajor'] },
  VN: { table: ['PasGo', 'Google Maps'], gifts: ['Shopee', 'Tiki', 'Lazada'], food: ['ShopeeFood', 'GrabFood'], rides: ['Grab', 'Be', 'Xanh SM'], tickets: ['Ticketbox'] },
  PH: { table: ['Google Maps', 'Messenger'], gifts: ['Shopee', 'Lazada'], food: ['GrabFood', 'foodpanda'], rides: ['Grab', 'JoyRide', 'Angkas'], tickets: ['SM Tickets', 'TicketNet'] },
  TW: { table: ['inline', 'EZTABLE'], gifts: ['momo', 'PChome', 'Shopee'], food: ['Uber Eats', 'foodpanda'], rides: ['Uber', 'MRT'], tickets: ['KKTIX', 'tixCraft'] },
  HK: { table: ['OpenRice'], gifts: ['HKTVmall'], food: ['foodpanda', 'Keeta'], rides: ['MTR', 'Uber', 'HKTaxi'], tickets: ['Cityline', 'URBTIX'] },
  NZ: { table: ['OpenTable', 'First Table'], gifts: ['Interflora', 'Trade Me'], food: ['Uber Eats', 'DoorDash'], rides: ['Uber'], tickets: ['Ticketmaster', 'Ticketek'] },
  ZA: { table: ['Dineplan'], gifts: ['NetFlorist', 'Takealot'], food: ['Uber Eats', 'Mr D', 'Checkers Sixty60'], rides: ['Uber', 'Bolt'], tickets: ['Webtickets', 'Quicket'] },
  NG: { table: ['Google Maps', 'WhatsApp'], gifts: ['Jumia', 'Konga'], food: ['Chowdeck', 'Glovo', 'FoodCourt'], rides: ['Bolt', 'Uber', 'inDrive'], tickets: ['Tix.africa'] },
  KE: { table: ['Google Maps', 'WhatsApp'], gifts: ['Jumia', 'Purpink'], food: ['Glovo', 'Uber Eats'], rides: ['Bolt', 'Uber', 'Little'], tickets: ['TicketSasa'] },
  AR: { table: ['Google Maps', 'WhatsApp'], gifts: ['Mercado Libre'], food: ['PedidosYa', 'Rappi'], rides: ['Uber', 'Cabify', 'DiDi'], tickets: ['AllAccess', 'Passline'] },
  CO: { table: ['Google Maps', 'WhatsApp'], gifts: ['Rappi', 'Mercado Libre', 'Falabella'], food: ['Rappi', 'DiDi Food'], rides: ['DiDi', 'Uber', 'inDrive'], tickets: ['TuBoleta', 'eTicketaBlanca'] },
  CL: { table: ['Google Maps'], gifts: ['Mercado Libre', 'Falabella'], food: ['PedidosYa', 'Rappi', 'Uber Eats'], rides: ['Uber', 'Cabify', 'DiDi'], tickets: ['PuntoTicket', 'Ticketmaster'] },
  PE: { table: ['Google Maps', 'WhatsApp'], gifts: ['Falabella', 'Mercado Libre'], food: ['Rappi', 'PedidosYa'], rides: ['Uber', 'Cabify', 'DiDi'], tickets: ['Teleticket', 'Joinnus'] },
};
/** What Bella uses where somebody lives. Their country's, else what goes for how their language is written. */
export const appsOf = (place: string, country: Country): Record<AppCategory, string[]> => BY_PLACE[place] ?? LOCAL_APPS[country];

export const RESEARCH_SOURCES = ['Europe PMC', 'Semantic Scholar', 'OpenAlex'];
