// What Bella is at right now, kept outside the screen it's shown on: close her sheet and open it again, and she's still at it, step by step.
// (Closing the app doesn't stop her either: her server finishes and tells the phone. See supabase/functions/belluh-agent/index.ts.)
import type { BellaStep } from '../services/belluhAgent';

export interface Job { id: number; steps: BellaStep[] }
let job: Job | null = null;
const ears = new Set<() => void>(), tell = () => ears.forEach(e => e());
export const working = (): Job | null => job;
export const onWorking = (ear: () => void): (() => void) => { ears.add(ear); return () => { ears.delete(ear); }; };
export function startJob(): { id: number; step: (s: BellaStep) => void; done: () => void } {
  const id = Date.now() + Math.random(); job = { id, steps: [] }; tell();
  return {
    id,
    step: s => { if (job?.id === id) { job = { id, steps: [...job.steps, s] }; tell(); } },
    done: () => { if (job?.id === id) { job = null; tell(); } },
  };
}
