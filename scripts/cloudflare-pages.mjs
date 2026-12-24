// Cloudflare Pages output (2026-12-16): belluh.com moved off Vercel after the Hobby team was paused and every
// deployment answered DEPLOYMENT_DISABLED. Placetta made the same move on 2026-12-12 with the same kind of script.
//
// vercel.json stays the one source of truth for routes and headers. This reads it and writes into dist/:
//   _headers    its headers, plus a year's cache for Vite's hashed files under /assets
//   _redirects  any redirect or rewrite Pages does not already do by itself
//
// Pages does two things by itself, so vercel.json's "cleanUrls" needs no rule here:
//   /about is served from about.html (and /about.html is sent to /about), /ja/ from ja/index.html.
//   With a 404.html at the top of dist, an address nobody has is answered with it and a real 404. Belluh's 404.html is
//   the app's own shell (scripts/prerender.mjs), so it still draws the right screen; but every address the app answers
//   needs its rewrite in vercel.json to be a 200, and the script stops the build if one is missing.
// It also stops the build on what the free plan refuses: more than 20,000 files, or one file over 25 MiB.
//
// Run after `npm run build`: node scripts/cloudflare-pages.mjs (npm run build:cloudflare does both).
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const dist = join(root, "dist");
const v = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"));
const fail = (msg) => { console.error(`cloudflare-pages: ${msg}`); process.exit(1); };

if (!existsSync(join(dist, "index.html"))) fail("dist/index.html is missing: run `npm run build` first");
for (const f of ["404.html", "app.html", "ja/index.html"]) if (!existsSync(join(dist, f))) fail(`dist/${f} is missing: scripts/prerender.mjs writes it, and \`npm run build\` runs that`);

// Vercel's catch-all "/(.*)" or "/:path*" is Pages' "/*"; anything else with a pattern has to be ported by hand.
const toPages = (s) => s.replace(/\/\(\.\*\)$/, "/*").replace(/\/:[A-Za-z]\w*\*$/, "/*");
const plain = (s) => /^\/[\w\-./*:]*$/.test(s); // ":slug" means one part of a path on both
const pretty = (src, d) => d === `${src}.html` || src === `${d}.html` || d === `${src.replace(/\/$/, "")}/index.html`;

const lines = [];
for (const r of v.redirects ?? []) {
  const src = toPages(r.source);
  if (!plain(src)) fail(`redirect ${r.source} needs porting by hand`);
  if (pretty(src, r.destination)) continue;
  lines.push(`${src} ${r.destination} ${r.permanent ? 308 : 307}`);
}
for (const r of v.rewrites ?? []) {
  if (pretty(r.source, r.destination)) continue; // Pages finds about.html for /about by itself
  const src = toPages(r.source);
  if (!plain(src) || !plain(r.destination)) fail(`rewrite ${r.source} needs porting by hand`);
  lines.push(`${src} ${r.destination} 200`);
}
// The app's own addresses (src/site/routes.ts): without a rewrite each would answer 404, app or not
const app = readFileSync(join(root, "src/site/routes.ts"), "utf8").match(/APP_PAGES = \[([^\]]+)\]/)?.[1].match(/\/[\w-]+/g) ?? [];
const lost = [...app, "/g/:slug"].filter((p) => !lines.some((l) => l.startsWith(`${p} `)));
if (!app.length || lost.length) fail(`vercel.json has no rewrite for ${lost.join(", ") || "the app's pages"}`);
writeFileSync(join(dist, "_redirects"), lines.length ? lines.join("\n") + "\n" : "# Pages finds every page by itself\n");

const blocks = [];
for (const h of v.headers ?? []) {
  const src = toPages(h.source);
  if (!plain(src)) fail(`header rule ${h.source} needs porting by hand`);
  blocks.push(`${src}\n${h.headers.map((x) => `  ${x.key}: ${x.value}`).join("\n")}`);
}
// Vite names these by their content, so a new build never reuses a name and they can be kept for a year.
if (existsSync(join(dist, "assets"))) blocks.push("/assets/*\n  Cache-Control: public, max-age=31536000, immutable");
writeFileSync(join(dist, "_headers"), blocks.join("\n\n") + "\n");

// The free plan's limits, checked here so a deploy never fails halfway.
const files = [];
const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : files.push(p); } };
walk(dist);
if (files.length > 20000) fail(`${files.length} files, over Pages' 20,000`);
const big = files.filter((p) => statSync(p).size > 25 * 1024 * 1024);
if (big.length) fail(`over Pages' 25 MiB a file: ${big.map((p) => relative(dist, p)).join(", ")}`);
const wellKnown = files.filter((p) => relative(dist, p).startsWith(".well-known/")).map((p) => relative(dist, p));

console.log(`cloudflare-pages: ${files.length} files; _redirects ${lines.length} rules; _headers ${blocks.length} blocks; .well-known: ${wellKnown.join(", ") || "none (BELLUH_APPLE_TEAM_ID and BELLUH_ANDROID_CERT_SHA256 not set)"}`);
