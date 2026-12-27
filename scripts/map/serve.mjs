// Belluh's own map from a folder on this machine, a part of a file at a time as GitHub hands it out.
// node scripts/map/serve.mjs <folder> [port]    then: MAP_BASE=http://127.0.0.1:<port>
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename, join } from 'node:path';

const [, , dir = 'map', port = '4300'] = process.argv;
createServer((q, r) => {
  const f = join(dir, basename(new URL(q.url, 'http://x').pathname));
  let size; try { size = statSync(f).size; } catch { r.writeHead(404); return r.end(); }
  const m = /^bytes=(\d+)-(\d+)$/.exec(q.headers.range ?? ''), a = m ? +m[1] : 0, b = m ? Math.min(+m[2], size - 1) : size - 1;
  if (a > b) { r.writeHead(416); return r.end(); }
  r.writeHead(m ? 206 : 200, { 'Content-Length': b - a + 1, 'Content-Type': f.endsWith('.json') ? 'application/json' : 'application/octet-stream', ...(m ? { 'Content-Range': `bytes ${a}-${b}/${size}` } : {}) });
  createReadStream(f, { start: a, end: b }).pipe(r);
}).listen(+port, '127.0.0.1', () => console.log(`map on ${port}`));
