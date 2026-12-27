// The line between two phones (docs/afar.md): Supabase's Realtime, which passes a word on to whoever is in the same room and keeps none of it. The few lines of
// its protocol that this needs, instead of the whole client, because belluh.com/kiss doesn't load one (docs/front-door.md). The room's name is a long random
// one, and whoever doesn't have it can't be in it.
import { supabaseKey, supabaseUrl } from '../supabaseUrl';

export interface Wire { say: (word: Record<string, unknown>) => void; close: () => void }
export function openWire(room: string, got: (word: unknown) => void, state: (on: boolean) => void): Wire {
  const topic = `realtime:far-${room}`; let ws: WebSocket | null = null, ref = 0, join = '', on = false, shut = false, tries = 0, beat = 0, again = 0;
  const put = (event: string, payload: unknown, to = topic) => { try { ws?.send(JSON.stringify([to === topic ? join : null, String(++ref), to, event, payload])); } catch { /* it's closing */ } };
  const set = (v: boolean) => { if (on !== v) { on = v; state(v); } };
  const later = () => { set(false); window.clearInterval(beat); if (shut) return; window.clearTimeout(again); again = window.setTimeout(open, Math.min(8000, 350 * 2 ** tries++)); };
  function open() {
    if (shut) return; try { ws = new WebSocket(`${supabaseUrl.replace(/^http/, 'ws')}/realtime/v1/websocket?vsn=2.0.0&apikey=${encodeURIComponent(supabaseKey)}`); } catch { later(); return; }
    const w = ws;
    w.onopen = () => { join = String(++ref); w.send(JSON.stringify([join, join, topic, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, postgres_changes: [], private: false } }])); window.clearInterval(beat); beat = window.setInterval(() => put('heartbeat', {}, 'phoenix'), 25_000); };
    w.onmessage = m => {
      let x: any; try { x = JSON.parse(String(m.data)); } catch { return; } const [, r, to, event, payload] = Array.isArray(x) ? x : []; if (to !== topic) return;
      if (event === 'phx_reply' && r === join) { if (payload?.status === 'ok') { tries = 0; set(true); } else w.close(); } else if (event === 'broadcast' && payload?.event === 'far') got(payload.payload); else if (event === 'phx_error' || event === 'phx_close') w.close();
    };
    w.onclose = () => { if (ws === w) later(); };
  }
  open();
  // A phone that comes back from its pocket has lost it, and shouldn't wait for the next try
  const back = () => { if (!document.hidden && !shut && ws && ws.readyState > 1) { window.clearTimeout(again); tries = 0; open(); } }; document.addEventListener('visibilitychange', back);
  return { say: word => { if (on) put('broadcast', { type: 'broadcast', event: 'far', payload: word }); }, close: () => { shut = true; document.removeEventListener('visibilitychange', back); window.clearTimeout(again); window.clearInterval(beat); try { put('phx_leave', {}); ws?.close(); } catch { /* it was closed */ } } };
}
