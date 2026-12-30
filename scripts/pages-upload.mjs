// belluh.com's own files to Cloudflare Pages (docs/hosting.md): node scripts/pages-upload.mjs dist <file with the upload pass>
// Sends what Cloudflare doesn't have yet, the way its own tool does, and then the list of everything as one more file; the last line is that list's name there.
// Needs `npm i --no-save @noble/hashes` first: the site itself has no use for it.
import { blake3 } from '@noble/hashes/blake3.js';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const [dist, passFile] = process.argv.slice(2), API = 'https://api.cloudflare.com/client/v4/pages/assets', RULES = ['_headers', '_redirects'];
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webmanifest: 'application/manifest+json', txt: 'text/plain', md: 'text/markdown', xml: 'text/xml', svg: 'image/svg+xml', webp: 'image/webp', avif: 'image/avif', png: 'image/png', jpg: 'image/jpeg', ico: 'image/vnd.microsoft.icon', woff2: 'font/woff2', mp4: 'video/mp4', mp3: 'audio/mpeg', wasm: 'application/wasm', bin: 'application/octet-stream' };
const pass = readFileSync(passFile, 'utf8').match(/eyJ[\w-]+\.[\w-]+\.[\w-]+/)?.[0];
if (!pass) throw new Error('no upload pass in that file');
const minutes = () => (JSON.parse(Buffer.from(pass.split('.')[1], 'base64url')).exp - Date.now() / 1000) / 60;

const post = async (path, body) => {
  for (let i = 0; ; i++) try {
    const r = await fetch(`${API}/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${pass}` }, body: JSON.stringify(body) }), said = await r.json();
    if (!said.success) throw new Error(`${path}: ${r.status} ${JSON.stringify(said.errors).slice(0, 200)}`);
    return said.result;
  } catch (e) { if (i > 4 || minutes() < .1) throw e; await new Promise(ok => setTimeout(ok, 2 ** i * 1000)); }
};
const file = (name, bytes) => { const ext = extname(name).slice(1); if (!TYPE[ext]) throw new Error(`no type for ${name}`); return { name, bytes, type: TYPE[ext], hash: Buffer.from(blake3(Buffer.from(bytes.toString('base64') + ext))).toString('hex').slice(0, 32) }; };
const send = async files => {
  const missing = new Set(await post('check-missing', { hashes: files.map(f => f.hash) })), boxes = []; let sent = 0;
  for (const f of files) if (missing.delete(f.hash)) { const box = boxes.find(b => b.size + f.bytes.length < 12e6 && b.files.length < 300); if (box) { box.files.push(f); box.size += f.bytes.length; } else boxes.push({ size: f.bytes.length, files: [f] }); }
  const next = async () => { for (let b; (b = boxes.shift());) { await post('upload', b.files.map(f => ({ key: f.hash, value: f.bytes.toString('base64'), metadata: { contentType: f.type }, base64: true }))); sent += b.files.length; } };
  await Promise.all([next(), next(), next()]); await post('upsert-hashes', { hashes: files.map(f => f.hash) }); return sent;
};

const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
const files = walk(dist).map(p => relative(dist, p)).filter(n => !RULES.includes(n)).map(n => file(n, readFileSync(join(dist, n))));
console.log(`${files.length} files, ${await send(files)} of them new, with ${Math.round(minutes())} minutes left on the pass`);
const list = file('list.json', Buffer.from(JSON.stringify({ commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), rules: Object.fromEntries(RULES.map(n => [n, readFileSync(join(dist, n), 'utf8')])), manifest: Object.fromEntries(files.map(f => [`/${f.name}`, f.hash])) })));
await send([list]); console.log(`${files.length} /list.json ${list.hash}`);
