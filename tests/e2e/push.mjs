// What a phone was sent, opened the way the phone opens it: the stand-in for a push service (fake-gemini.mjs) writes down what it got
import crypto from 'node:crypto';
import fs from 'node:fs';
const h = (x, k, i, n) => Buffer.from(crypto.hkdfSync('sha256', k, x, i, n));
export function openPush(end, ua, auth) {
  const read = p => { const b = Buffer.from(p.push, 'base64'), salt = b.subarray(0, 16), n = b[20], pub = b.subarray(21, 21 + n), ct = b.subarray(21 + n), ikm = h(auth, ua.computeSecret(pub), Buffer.concat([Buffer.from('WebPush: info\0'), ua.getPublicKey(), pub]), 32), d = crypto.createDecipheriv('aes-128-gcm', h(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16), h(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12)); d.setAuthTag(ct.subarray(ct.length - 16)); const x = Buffer.concat([d.update(ct.subarray(0, ct.length - 16)), d.final()]); return JSON.parse(x.subarray(0, x.length - 1).toString()); };
  return fs.readFileSync(process.env.GEMINI_LOG, 'utf8').split('\n').filter(Boolean).map(x => JSON.parse(x)).filter(x => x.push !== undefined && end.endsWith(x.url)).map(read);
}
