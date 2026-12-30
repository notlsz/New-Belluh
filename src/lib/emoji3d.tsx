// Belluh's icons are 3D emoji, soft and glossy like Airbnb's and Pampam's: Microsoft's Fluent Emoji 3D (MIT license,
// github.com/microsoft/fluentui-emoji), saved as small webp files in public/emoji, named by code point. The same picture
// on every phone and computer; an emoji we don't have falls back to the system one.
import React from 'react';

const HAVE = new Set(["1f92a", "1f430", "1f607", "1f608", "1f47e", "1f341", "1f389", "1f37f", "1f4fa", "1f58d", "270d", "2195", "1f90d", "1f308", "1f380", "1f319", "1f352", "1f9f8", "1f984", "1f33b", "1f370", "1f451", "1f3a7", "1f340", "1f98b", "1fae7", "2744", "1faa9", "1f431", "1f353", "1f436", "1f4ce", "1f3f3", "1f9f3", "26f0", "1f3e8", "1f50d", "1fa90", "1f315", "1f6f0", "1f680", "2604", "1f31f", "1f6f8", "1f311", "1f52d", "1f305", "1f30a", "1f30d", "1f327", "1f32a", "1f333", "1f337", "1f338", "1f354", "1f35c", "1f35d", "1f363", "1f366", "1f377", "1f37a", "1f37d", "1f381", "1f382", "1f399", "1f39f", "1f3a1", "1f3a8", "1f3ac", "1f3ad", "1f3af", "1f3b5", "1f3b6", "1f3c6", "1f3ca", "1f3d6", "1f3df", "1f3f0", "1f420", "1f426", "1f437", "1f440", "1f44b", "1f457", "1f45b", "1f48c", "1f48d", "1f490", "1f497", "1f49e", "1f4a1", "1f4ab", "1f4ac", "1f4ad", "1f4b3", "1f4c4", "1f4c5", "1f4c6", "1f4c8", "1f4ca", "1f4cb", "1f4cd", "1f4d6", "1f4d8", "1f4da", "1f4de", "1f4e4", "1f4e5", "1f4e8", "1f4f5", "1f4f7", "1f4f8", "1f504", "1f512", "1f514", "1f515", "1f517", "1f525", "1f570", "1f58a", "1f5bc", "1f5c4", "1f5d1", "1f5d3", "1f5fa", "1f60a", "1f610", "1f61c", "1f630", "1f634", "1f642", "1f648", "1f64f", "1f686", "1f697", "1f6a8", "1f6ab", "1f6cd", "1f6dd", "1f6e1", "1f929", "1f942", "1f950", "1f958", "1f970", "1f97e", "1f992", "1f9e0", "1f9ec", "1f9ed", "1f9fa", "1f9fe", "1fa84", "1fac2", "1faf6", "23f0", "23f3", "23f8", "23f9", "2600", "2601", "2611", "2615", "2699", "26a0", "26a1", "26c5", "26e9", "26f5", "26fa", "2705", "2708", "2709", "270f", "2728", "2b50", "1f32e", "1f355", "1f35b", "1f95f", "1f969", "1f957", "1f368", "1f3b3", "26f8", "26f3", "1f3a4", "2668", "1f307", "1f3e0", "1f56f", "1f60d", "1f5dd", "1f579", "1f371", "1f41f", "1f99e", "1f9c6", "1f372", "1f959", "1f6bf", "1f9e6", "1f9e5", "1f979", "1f62d", "1f92b", "1f91d", "1f3a5", "1f35f", "1f9cb", "1f3b2", "1f633", "1f493", "1f92f", "1fae3", "1f4a5", "1f3c3", "1f973", "1f510", "1f48b", "1fa99", "1f486", "1f9f9", "1f4aa", "1f36b", "1f36e", "1fae2", "1f910", "1f9c9", "1f375", "1f9c7", "1f369", "1f9c0", "1f357", "1f34b", "1f36a", "1f95e", "1f37b", "1f964", "1f36c", "1fad3", "1f362", "1f9c1", "1f4f1", "1f331", "1f475", "1f474"]);

export const emojiKey = (e: string) => [...String(e ?? '').replace(/\uFE0F/g, '')].map(c => c.codePointAt(0)!.toString(16)).join('-');
export const emojiSrc = (e: string | null | undefined): string | null => {
  if (!e) return null; const k = emojiKey(e); return HAVE.has(k) ? `/emoji/${k}.webp` : null; };

/** One emoji as a 3D picture, sized like the text around it unless given a size. `now`: it's part of what's seen first. */
export const Emoji: React.FC<{ e: string | null | undefined; size?: number | string; className?: string; style?: React.CSSProperties; label?: string; now?: boolean }> = ({ e, size = '1.15em', className = '', style, label, now }) => {
  // A mood or sticker we don't know (older entries saved other words) shows nothing, never breaks the screen
  if (!e) return null;
  const src = emojiSrc(e);
  const dim = typeof size === 'number' ? `${size}px` : size;
  if (!src) return <span role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={`inline-block leading-none ${className}`} style={{ fontSize: dim, ...style }}>{e}</span>;
  return <img src={src} loading={now ? 'eager' : 'lazy'} decoding="async" alt={label ?? ''} aria-hidden={label ? undefined : true} draggable={false} className={`inline-block select-none align-[-0.18em] ${className}`} style={{ width: dim, height: dim, ...style }} />;
};

/** The ones that are ever shown large (a card's picture) also come twice as sharp, in public/emoji/big */
const BIG = new Set(["1f305", "1f307", "1f32e", "1f333", "1f337", "1f354", "1f355", "1f35b", "1f35c", "1f35d", "1f363", "1f368", "1f370", "1f371", "1f372", "1f377", "1f37a", "1f37d", "1f381", "1f382", "1f39f", "1f3a4", "1f3ac", "1f3ad", "1f3b3", "1f3b6", "1f3d6", "1f3df", "1f3e0", "1f41f", "1f420", "1f44b", "1f48c", "1f48d", "1f49e", "1f4ac", "1f4d6", "1f4da", "1f4f8", "1f52d", "1f56f", "1f579", "1f5bc", "1f5d3", "1f5dd", "1f60d", "1f642", "1f648", "1f942", "1f950", "1f957", "1f958", "1f959", "1f95f", "1f969", "1f97e", "1f99e", "1f9c6", "1f9fa", "2615", "2668", "26f3", "26f8", "2708", "2728", "1f634", "1f6bf", "1f436", "1f4fa", "1f9e6", "1f9e5", "1f5fa", "1f979", "1f62d", "1f451", "1f92b", "1f91d", "1f3a5", "1f35f", "1f9cb", "1f319", "1f37f", "1f3a1", "1f6cd", "1f3b2", "1f633", "1f493", "1f92f", "1fae3", "1f4c5", "1f440", "1fac2", "1f497", "1f389", "1f4a5", "1f3c3", "1f973", "1f970", "1f510", "270f", "1f48b", "1fa99", "1f486", "1f9f9", "1f4aa", "1f36b", "1f36e", "1fae2", "1f607", "1f910", "1f9c9", "1f375", "1f366", "1f9c7", "1f369", "1f9c0", "1f357", "1f34b", "1f36a", "1f95e", "1f37b", "1f964", "1f36c", "1fad3", "1f362", "1f9c1", "1f4f1", "1f331", "1f475", "1f474", "1f490"]);
/** What only the app needs is added by the app (src/lib/emojiMore.ts) */
export const alsoHave = (keys: string[]): void => { for (const k of keys) { HAVE.add(k); BIG.add(k); } };
export const Big: React.FC<{ e: string; /** Left out when the styles around it say */ size?: number | string; className?: string; style?: React.CSSProperties; now?: boolean }> = ({ e, size, className = '', style, now = true }) => {
  const k = emojiKey(e);
  if (!BIG.has(k)) return <Emoji e={e} size={size ?? '4rem'} className={className} style={style} now={now} />;
  const dim = typeof size === 'number' ? `${size}px` : size;
  return <img src={`/emoji/big/${k}.webp`} loading={now ? 'eager' : 'lazy'} decoding="async" alt="" aria-hidden draggable={false} className={`block select-none ${className}`} style={{ ...(dim ? { width: dim, height: dim } : {}), ...style }} />;
};
