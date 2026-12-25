// Every pastel there is, to wear (docs/colors.md). A box of twenty-four, one that's only in the box this month, and any other mixed by
// hand. The color somebody picks is the ground of every screen of theirs; with none picked, each card brings its own (deck.ts, ground).
// Two people make one macaron: your color on top, theirs underneath. Pure, so it's tested (tests/colors.test.ts).

export interface Pastel { key: string; /** The ground of a screen */ bg: string; /** Lighter, for a panel on it */ soft: string; /** Deeper, for a shell or a face */ shell: string; /** Its shadow, in its own hue */ deep: string; /** Words in this color, readable on white and on the ground */ ink: string }

// ---------- OKLCH, where equal steps look equal ----------
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), gam = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const byte = (c: number) => Math.round(Math.max(0, Math.min(1, gam(c))) * 255).toString(16).padStart(2, '0');
const rgb = (hex: string) => [1, 3, 5].map(i => lin(parseInt(hex.slice(i, i + 2), 16) / 255)) as [number, number, number];
export function toLch(hex: string): [number, number, number] {
  const [r, g, b] = rgb(hex), l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}
function raw(L: number, C: number, h: number): [number, number, number] {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
/** The nearest color a screen can show: less of it, never another one */
export function fromLch(L: number, C: number, h: number): string {
  let c = C; while (c > 0.004 && raw(L, c, h).some(v => v < -0.0005 || v > 1.0005)) c -= 0.004;
  return `#${raw(L, c, h).map(byte).join('')}`;
}
export function contrast(a: string, b: string): number {
  const of = (x: string) => { const [r, g, bl] = rgb(x); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; }, [p, q] = [of(a), of(b)].sort((x, y) => y - x);
  return (p + 0.05) / (q + 0.05);
}

/** One color, and what goes with it */
function pastel(key: string, bg: string): Pastel {
  const [L, C, h] = toLch(bg), warm = C < 0.012 ? C : Math.max(C, 0.05);
  let l = 0.47, ink = fromLch(l, Math.min(0.13, warm * 2), h);
  while (l > 0.2 && Math.min(contrast(ink, bg), contrast(ink, '#ffffff')) < 5) { l -= 0.02; ink = fromLch(l, Math.min(0.13, warm * 2), h); }
  const sl = L - 0.04, sc = Math.min(C * 1.35 + 0.012, 0.115);
  return { key, bg, soft: fromLch(L + (1 - L) * 0.55, C * 0.5, h), shell: fromLch(sl, sc, h), deep: fromLch(sl - 0.2, sc * 1.5, h), ink };
}

// ---------- The box ----------
const BOX: [string, string][] = [
  ['ballet', '#ffdfe6'], ['rose', '#fbd5ea'], ['bubblegum', '#ffc3df'], ['strawberry', '#ffc9cf'], ['grapefruit', '#ffcdc1'], ['peach', '#ffd9c7'],
  ['apricot', '#ffdcb2'], ['butter', '#fde9a9'], ['lemon', '#fdf2a0'], ['vanilla', '#f8efd4'], ['pistachio', '#e0edb0'], ['matcha', '#cfe3b0'],
  ['sage', '#d2e2cd'], ['mint', '#cdeedb'], ['seafoam', '#bdeee0'], ['soda', '#beebf1'], ['sky', '#cfe9f3'], ['blueberry', '#cadef9'],
  ['periwinkle', '#d0d7fd'], ['lavender', '#dfd5fc'], ['ube', '#e9d1f8'], ['candyfloss', '#f6cdf1'], ['oat', '#ecdfcf'], ['cloud', '#e3eaf1'],
];
/** January to December: in the box for its month, and next year again. Whoever wears it keeps it for as long as they do. */
const MONTHS: [string, string][] = [
  ['firstsnow', '#e2effb'], ['loveletter', '#ffd3d9'], ['blossom', '#ffe0ee'], ['rain', '#d3e4ec'], ['lily', '#dff4dc'], ['hydrangea', '#d3d6fb'],
  ['seaglass', '#c3f0e4'], ['sunscreen', '#ffefc0'], ['goldenhour', '#ffd8a8'], ['pumpkin', '#fbd3b0'], ['cashmere', '#ecdccd'], ['frosting', '#ffe6e6'],
];
export const COLORS: readonly Pastel[] = BOX.map(([k, c]) => pastel(k, c));
const MONTHLY: readonly Pastel[] = MONTHS.map(([k, c]) => pastel(k, c));
export const monthColor = (now = new Date()): Pastel => MONTHLY[now.getMonth()];

/** Any other pastel: a place on the wheel, 0 to 359 */
export const mixKey = (hue: number): string => `mix-${((Math.round(hue) % 360) + 360) % 360}`;
export const hueOf = (key: string | null | undefined): number | null => { const m = /^mix-(\d{1,3})$/.exec(key ?? ''); return m && +m[1] < 360 ? +m[1] : null; };
const mixed = (hue: number): Pastel => pastel(mixKey(hue), fromLch(0.905, 0.075, hue));
/** The wheel laid out flat, in solid steps, for the strip a color is mixed on */
export const WHEEL: readonly string[] = Array.from({ length: 36 }, (_, i) => fromLch(0.86, 0.1, i * 10 + 5));

/** Colors from before the box, as the app kept them. "pink" was everybody's until they chose, so it's no choice. */
const OLD: Record<string, string> = { blue: 'blueberry', green: 'mint', lilac: 'ube', coral: 'grapefruit', sand: 'oat' };
export const EVERY = 'all';
/** What somebody wears, or null: every color, one with each card */
export function colorOf(key: string | null | undefined): Pastel | null {
  const hue = hueOf(key); if (hue !== null) return mixed(hue);
  const k = OLD[key ?? ''] ?? key;
  return COLORS.find(c => c.key === k) ?? MONTHLY.find(c => c.key === k) ?? null;
}
/** What may be kept with an account: the same words the database accepts (migration 20261226010000) */
export const isColorKey = (key: unknown): key is string => typeof key === 'string' && (key === EVERY || colorOf(key) !== null) && !(key in OLD);

/** The shades the app's older parts are drawn with (tailwind.config.js, belluh-25 to 900), made from one color */
export function shades(c: Pastel): Record<string, string> {
  const [L, C, h] = toLch(c.bg), k = Math.max(C, 0.03), up = (t: number) => fromLch(L + (1 - L) * t, C * (1 - t), h);
  return { 25: up(0.86), 50: up(0.72), 100: up(0.45), 200: c.bg, 300: c.shell, 400: fromLch(0.78, k * 1.5, h), 500: fromLch(0.68, k * 1.8, h), 600: fromLch(0.5, k * 1.8, h), 900: fromLch(0.33, k * 1.2, h) };
}

// ---------- On this device ----------
const KEY = 'belluh_color', THEIRS = 'belluh_color_theirs';
const read = (k: string): string | null => { try { const v = localStorage.getItem(k); return isColorKey(v) ? v : null; } catch { return null; } };
const write = (k: string, v: string | null) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* storage off: it's worn as long as the page is open */ } };
/** Picked here before there was an account, or since */
export const keptColor = (): string | null => read(KEY);
export const keepColor = (key: string | null): void => write(KEY, key);
/** The one they gave the other, on the front page */
export const keptTheirs = (): string | null => read(THEIRS);
export const keepTheirs = (key: string | null): void => write(THEIRS, key);
