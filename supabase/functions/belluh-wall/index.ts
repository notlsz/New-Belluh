// A lock screen's picture for today (docs/day.md, "The lock screen"): asked for by somebody's phone every morning. It's told the day it started and how it should look, keeps none of it,
// and answers with a picture.
// Deploy with: supabase functions deploy belluh-wall --no-verify-jwt   (a phone's own automation can't sign in)
import { wallOf, wallPng } from '../_shared/wall.ts';

Deno.serve(async (req) => {
  const open = { 'Access-Control-Allow-Origin': '*' }; if (req.method === 'OPTIONS') return new Response(null, { headers: { ...open, 'Access-Control-Allow-Headers': '*' } }); if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: open });
  const ask = wallOf(new URL(req.url).searchParams), png = ask && await wallPng(ask); if (!png) return new Response('Not found', { status: 404, headers: open });
  return new Response(req.method === 'HEAD' ? null : png, { headers: { ...open, 'Content-Type': 'image/png', 'Content-Length': String(png.length), 'Cache-Control': 'private, max-age=600', 'X-Robots-Tag': 'noindex' } });
});
