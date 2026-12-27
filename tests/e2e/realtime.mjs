// A stand-in for Supabase's Realtime, as much of it as Belluh uses (src/lib/far/wire.ts): join a room, say something, and everybody else in it hears it. WebSocket by hand, so the
// local server needs nothing installed.
import crypto from 'node:crypto';

const frame = text => { const b = Buffer.from(text), n = b.length, h = n < 126 ? Buffer.from([0x81, n]) : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255]) : null; return h ? Buffer.concat([h, b]) : Buffer.alloc(0); };
export function realtime(server) {
  const rooms = new Map();
  server.on('upgrade', (req, sock) => {
    if (!req.url.startsWith('/realtime/v1/websocket') || !/[?&]apikey=[\w.-]{20,}/.test(req.url)) { sock.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
    sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
    const mine = new Set(), say = x => { if (!sock.destroyed) sock.write(frame(JSON.stringify(x))); }, gone = () => { for (const t of mine) rooms.get(t)?.delete(say); mine.clear(); };
    let rest = Buffer.alloc(0);
    sock.on('data', d => {
      rest = Buffer.concat([rest, d]);
      for (;;) {
        if (rest.length < 6) return; let n = rest[1] & 127, at = 2; if (n === 126) { n = rest.readUInt16BE(2); at = 4; } if (rest.length < at + 4 + n) return;
        const op = rest[0] & 15, key = rest.subarray(at, at + 4), body = Buffer.from(rest.subarray(at + 4, at + 4 + n)).map((b, i) => b ^ key[i % 4]); rest = rest.subarray(at + 4 + n);
        if (op === 8) { gone(); sock.end(); return; } if (op !== 1) continue;
        let x; try { x = JSON.parse(Buffer.from(body).toString()); } catch { continue; } const [join, ref, topic, event, payload] = x;
        if (event === 'heartbeat') say([null, ref, 'phoenix', 'phx_reply', { status: 'ok', response: {} }]);
        else if (event === 'phx_join') { if (!rooms.has(topic)) rooms.set(topic, new Set()); rooms.get(topic).add(say); mine.add(topic); say([join, ref, topic, 'phx_reply', { status: 'ok', response: { postgres_changes: [] } }]); }
        else if (event === 'broadcast' && mine.has(topic)) { for (const o of rooms.get(topic)) if (o !== say) o([null, null, topic, 'broadcast', payload]); }
        else if (event === 'phx_leave') { rooms.get(topic)?.delete(say); mine.delete(topic); }
      }
    });
    sock.on('close', gone); sock.on('error', gone);
  });
}
