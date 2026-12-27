// The other phone (docs/afar.md): whether somebody's there, whether their thumb is down, and what this one's does, told to them. The room is one only the two of
// them know, and what they say in it is kept nowhere.
import { useEffect, useRef, useState } from 'react';
import type { Side } from '../../lib/kiss/kiss';
import { Room, type Here, type Told, type Who } from '../../lib/far/room';
import { openWire } from '../../lib/far/wire';
import { newId } from '../../lib/kiss/keep';
import { standIn } from '../../lib/far/stand';

export interface Far { side: Side; here: Here; them: Who; /** Days since they last were in one room */ days: number | null; /** Whether there's a line at all */ on: boolean; full: boolean; room: Room; sub: (ear: (e: Told) => void) => () => void }
const clock = () => performance.now();
/** `made`: somebody's trying Belluh out, and the other one was made up for it (docs/try.md): there's no second phone, so that one's thumb is played here */
export function useFar(name: string | null, o: { side: Side; me: Who; days?: number | null; made?: Who | null }): Far | null {
  const [, bump] = useState(0), [on, setOn] = useState(true), room = useRef<Room | null>(null), [made, setMade] = useState<string | null>(null);
  useEffect(() => {
    if (!name) { room.current = null; setMade(null); return; }
    let wire: ReturnType<typeof openWire> | null = null; const r = new Room({ id: newId().slice(0, 18), side: o.side, me: o.me, days: o.days ?? null, out: w => wire?.say(w), now: clock }); room.current = r; setMade(name);
    // Once the other one is there, nobody has to send the link any more
    const off = r.on(e => { if (e.k !== 'here') return; bump(n => n + 1); if (r.here !== 'out') void import('../../lib/sendWays').then(x => x.unoffer()).catch(() => {}); }), t = window.setInterval(() => r.tick(), 400);
    // It says that there's no line once there really is none, not while it's being laid
    let slow = window.setTimeout(() => setOn(false), 4000); const line = (v: boolean) => { window.clearTimeout(slow); if (v) { setOn(true); r.open(); } else slow = window.setTimeout(() => setOn(false), 2500); };
    wire = o.made ? standIn(o.made, o.side === 0 ? 1 : 0, w => r.got(w), clock) : openWire(name, w => r.got(w), line); if (o.made) line(true);
    // Whoever shuts it, or puts the phone away, is gone at once and not nine seconds later
    const away = () => { r.up(); r.bye(); }; window.addEventListener('pagehide', away);
    return () => { window.removeEventListener('pagehide', away); away(); off(); window.clearInterval(t); window.clearTimeout(slow); wire?.close(); room.current = null; setOn(true); };
  }, [name, o.side]);
  const r = room.current; if (!name || !r || made !== name) return null;
  return { side: o.side, here: r.here, them: r.them, days: r.days, on, full: r.full, room: r, sub: ear => r.on(ear) };
}
