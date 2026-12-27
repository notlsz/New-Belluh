// A little map of the world for the tests, packed the way scripts/map/build.py packs the real one: gzipped blocks of JSON
// one after the other, an index that says where each begins, a dated name on every file. Blocks are small on purpose, so
// that reading two neighbours, or a circle that spans several, is what the tests do too.
import { gzipSync } from 'node:zlib';
import { fold, shorter, shard, zcode } from '../../supabase/functions/_shared/ownmap.ts';

const trim = r => { r = [...r]; while (r[r.length - 1] === 0) r.pop(); return r; };
const TAG = { vegetarian: 1, vegan: 2, halal: 4, kosher: 8, 'gluten free': 16, 'step free': 32, 'has steps': 64, wine: 128 };

/** towns: { name, also, lat, lng, cc, kind, weight, parent, region }; places: { name, en, kind, lat, lng, worth, cuisine, hours, address, site, phone, tags } */
export function packMap({ towns, places, regions = {} }, { stamp = '20260101', rows = 3, shards = 16, perFile = 5 } = {}) {
  const files = {}, tables = {};
  const write = (table, blocks, more = {}) => {
    const sizes = [], first = [];
    let part = [];
    const close = () => { if (part.length) files[`${table}-${stamp}-${first.length - 1}.bin`] = Buffer.concat(part); part = []; };
    blocks.forEach((b, i) => { if (i % perFile === 0) { close(); first.push(i); } const z = gzipSync(JSON.stringify(b)); part.push(z); sizes.push(z.length); });
    close();
    tables[table] = { sizes, first, ...more };
  };
  const byPlace = (list, at, row) => {
    const sorted = list.map(x => ({ z: zcode(...at(x)), r: row(x) })).sort((a, b) => a.z - b.z), blocks = [], starts = [];
    let last = null;
    for (const { z, r } of sorted) {
      if (!blocks.length || (blocks[blocks.length - 1].length >= rows && z !== last)) { blocks.push([]); starts.push(z); }
      blocks[blocks.length - 1].push(trim(r)); last = z;
    }
    return [blocks, { starts }];
  };
  write('places', ...byPlace(places, p => [p.lat, p.lng], p => [p.name, p.kind, Math.round(p.lat * 1e5), Math.round(p.lng * 1e5), p.worth ?? 0, p.cuisine ?? 0, p.hours ?? 0, p.address ?? 0, p.site ?? 0, p.phone ?? 0, (p.tags ?? []).reduce((n, t) => n + TAG[t], 0), p.en ?? 0]));
  write('around', ...byPlace(towns.filter(t => !'ira'.includes(t.kind)), t => [t.lat, t.lng], t => [t.name, Math.round(t.lat * 1e4), Math.round(t.lng * 1e4), t.cc, t.kind, t.weight, t.parent ?? 0, t.region ?? 0]));
  const named = Array.from({ length: shards }, () => ({}));
  for (const t of towns) {
    const keys = new Map();
    for (const x of [t.name, ...(t.also ?? [])]) { const k = fold(x); keys.set(k, true); if (!keys.has(shorter(k))) keys.set(shorter(k), false); }
    for (const [k, whole] of keys) (named[shard(k, shards)][k] ??= []).push(trim([Math.round(t.lat * 1e4), Math.round(t.lng * 1e4), t.cc, whole ? t.kind : t.kind.toUpperCase(), whole ? t.weight : +(t.weight - 0.4).toFixed(1), t.name, t.parent ?? 0, t.region ?? 0]));
  }
  write('names', named, { regions });
  files['index.json'] = Buffer.from(JSON.stringify({ v: 1, made: '2026-01-01', stamp, ...tables }));
  return files;
}

/** Hands out parts of the files, as any host of static files does */
export function serveMap(files, name, range, res) {
  const b = files[name];
  if (!b) { res.writeHead(404); res.end(); return true; }
  const m = /^bytes=(\d+)-(\d+)$/.exec(range ?? '');
  if (!m) { res.writeHead(200, { 'content-type': name.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); res.end(b); return true; }
  const to = Math.min(+m[2], b.length - 1);
  res.writeHead(206, { 'content-range': `bytes ${m[1]}-${to}/${b.length}`, 'content-type': 'application/octet-stream' }); res.end(b.subarray(+m[1], to + 1)); return true;
}

/** The same without a server, for the unit tests. `asked` collects what was asked for. */
export const mapFetch = (files, asked = [], ranges = true) => async (url, init = {}) => {
  const name = String(url).split('/').pop(), b = files[name], m = ranges ? /^bytes=(\d+)-(\d+)$/.exec(init.headers?.Range ?? '') : null;
  asked.push(m ? `${name} ${m[1]}-${m[2]}` : name);
  if (!b) return new Response('', { status: 404 });
  return m ? new Response(b.subarray(+m[1], +m[2] + 1), { status: 206 }) : new Response(b);
};
