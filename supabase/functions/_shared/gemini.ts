// Server-side Gemini calls with function calling. The API key never reaches the browser. When Gemini can't answer
// (out of quota, down), the turn carries on with a backup provider (backups.ts).

import { backups, askBackup, toJsonSchema, type Backup } from './backups.ts';
import { quickest } from './quickest.ts';

export interface GeminiPart { text?: string; inlineData?: { mimeType: string; data: string }; functionCall?: { name: string; args?: Record<string, unknown> }; functionResponse?: unknown }
export interface GeminiContent { role: 'user' | 'model'; parts: GeminiPart[] }

// The one that writes and plans best, when Google can spare it
const BEST = () => Deno.env.get('GEMINI_AGENT_MODEL') || 'gemini-3.8-flash';
// The quick one, and its sister for when it can't. On December 24, 2026 the best one left Belluh's key waiting a minute, or said it was
// swamped, five times out of five; the quick one answered words and pictures in under a second, every time (scripts/ai-check.mjs).
const FAST = () => Deno.env.get('GEMINI_FAST_MODEL') || 'gemini-3.5-flash-lite';
const SPARE = 'gemini-3.1-flash-lite';
// Only keys that have used 2.5 before still get it
const OLD = () => Deno.env.get('GEMINI_MODEL') || 'gemini-2.5-flash';

const each = (...ms: string[]) => [...new Set(ms)];
/** Somebody is waiting for the answer: whoever is quick speaks first */
export const TALK = () => each(FAST(), SPARE, BEST(), OLD());
/** Nobody is waiting (the week's idea, a date planned in the night): the best one first, given a little time */
export const CALM = () => each(BEST(), FAST(), SPARE, OLD());

// 2.5 models spend output tokens on hidden "thinking"; short, warm replies don't need it
export const thinkingFor = (model: string) => (model.startsWith('gemini-2.5') ? { thinkingConfig: { thinkingBudget: 0 } } : {});

/** Generation settings per model family: 3.x thinks for itself and wants temperature 1; 2.5 replies straight away. */
const genFor = (model: string, temperature: number) => (model.startsWith('gemini-2.5') ? { temperature, maxOutputTokens: 8192, ...thinkingFor(model) } : { temperature: 1, maxOutputTokens: 8192 });

// A model that just said no is left alone for a while, by this copy of the server
const resting = new Map<string, number>();
const awake = (models: string[]) => { const up = models.filter(m => (resting.get(m) ?? 0) < Date.now()); return up.length ? up : models; };
/** For how long: not here, an hour; nothing left today, half an hour; too many this minute, as long as Google says; swamped or silent, three minutes */
export function restFor(status: number, said = ''): number {
  if (status === 400) return 0;
  if (status === 404 || status === 403) return 3600_000;
  if (status !== 429) return 180_000;
  return /PerDay/i.test(said) ? 1800_000 : Math.min(120, Number(/"retryDelay":\s*"(\d+)/.exec(said)?.[1] ?? 30)) * 1000;
}
/** Words, or something to do: a turn of nothing but private thoughts is no answer */
const speaks = (c: GeminiContent | null) => !!c?.parts?.some(p => p.functionCall || p.inlineData || (!(p as any).thought && p.text?.trim()));

export interface Asked {
  /** Nobody is waiting: CALM(), one after the other, each given its time */
  calm?: boolean;
  models?: string[];
  /** Filled with what each model said when it had no answer: an HTTP status, or 0 for no answer at all */
  tried?: number[];
}

/**
 * Asks Gemini and returns the answer with the model that gave it. When somebody is waiting the quick one is asked, the next as well if it
 * hasn't answered in a second and a half (it usually has in 0.8) or says it can't, and whoever speaks first is the answer (quickest.ts). A model can be missing for this
 * key (400/403/404), out of quota (429) or down (5xx, or silent); any of those moves on to the next.
 */
export async function geminiFirst(bodyFor: (model: string) => unknown, { calm = false, models = calm ? CALM() : TALK(), tried }: Asked = {}): Promise<{ content: GeminiContent; model: string } | null> {
  if (!Deno.env.get('GEMINI_API_KEY')) return null;
  const ask = async (m: string, signal: AbortSignal): Promise<{ content: GeminiContent; model: string } | null> => {
    for (let slip = 0; ; slip++) {
      const r = await callRaw(bodyFor(m), m, signal).catch(() => ({ ok: false, status: 0, content: null, rest: restFor(0) }));
      if (r.ok && speaks(r.content)) return { content: r.content!, model: m };
      // An empty answer is a slip (a tool call it garbled), not a no: the same one is asked once more
      if (r.ok && !slip && !signal.aborted) continue;
      // Called off because another one spoke first says nothing about this one
      if (!signal.aborted || (signal.reason as Error)?.name === 'TimeoutError') { tried?.push(r.status); if (!r.ok && r.rest) resting.set(m, Date.now() + r.rest); }
      return null;
    }
  };
  const order = awake(models);
  if (calm) {
    for (const m of order) { const got = await ask(m, AbortSignal.timeout(m === BEST() ? 30_000 : 20_000)); if (got) return got; }
    return null;
  }
  // Nobody waits half a minute to be told nothing: nine seconds, then the backup, or everybody once more when there is none (whoever asks
  // who said what decides for itself)
  return quickest(order.map(m => (stop: AbortSignal) => ask(m, AbortSignal.any([stop, AbortSignal.timeout(9_000)]))), { hedge: 1400, patience: 9_500, rounds: tried || backups().length ? 1 : 2, rest: 400 });
}

async function callRaw(body: unknown, model: string, signal?: AbortSignal): Promise<{ ok: boolean; status: number; content: GeminiContent | null; rest: number }> {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) throw new Error('Missing secret GEMINI_API_KEY');
  const res = await fetch(`${Deno.env.get('GEMINI_API_BASE') ?? 'https://generativelanguage.googleapis.com'}/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify(body), signal,
  });
  if (!res.ok) {
    const said = await res.text();
    console.error('Gemini failed', model, res.status, said.slice(0, 500));
    return { ok: false, status: res.status, content: null, rest: restFor(res.status, said) };
  }
  const json = await res.json();
  return { ok: true, status: res.status, content: json?.candidates?.[0]?.content ?? null, rest: 0 };
}

/** What a model kept to itself (Gemini 3 signs its thoughts, and refuses a tool call without one) means nothing to another one, and a
 *  backup has none: whoever picks the turn up is told so the way Google asks */
export const unsigned = (contents: GeminiContent[]): GeminiContent[] => contents.map(c => ({ ...c, parts: c.parts.map(p => ((p as any).thoughtSignature || p.functionCall ? { ...p, thoughtSignature: 'skip_thought_signature_validator' } : p)) }));

/**
 * Runs a conversation turn, executing tool calls through `runTool` until the model answers in text
 * (at most `maxRounds` tool rounds). Returns the final text, or null if the model failed.
 */
/** True when a reply parrots tool output ("ok: true", "note:", JSON keys) instead of talking to the person. */
export function looksLikeToolEcho(text: string): boolean {
  return /\b(?:ok|success)\s*["']?\s*[:=]\s*["']?(?:true|false)\b|\bstatus\s*["']?\s*:\s*["']?(?:done|could not)|\bprivate_guidance\b|"\w+"\s*:|functionResponse|function_?call|tool_code|default_api|already_saved|^\s*done\.?\s*(?:ok\b|note\b|\{)/i.test(text);
}

// What the model sees after a tool runs: plainly marked as private guidance, so it talks instead of quoting it
const forModel = (r: Record<string, unknown>) => {
  const { ok, note, error, ...rest } = r ?? {};
  return { status: ok === false || error ? 'could not do it' : 'done', ...(note || error ? { private_guidance: String(note ?? error) } : {}), ...rest };
};

// She said it was done and it wasn't. They never see that message.
const NOT_DONE = '[From Belluh, not from them. They have not seen your last message. It says something is done, but no tool did it this time, so nothing has been saved, set or sent. If their last message asks for it, call the tool now, and if it cannot be done, say so plainly. If you did it earlier in this conversation, it still stands: do not do it again, just answer them. If they asked for nothing, answer them again without saying it is done.]';
// What can be insisted on: it's for them alone, reaches nobody else and costs nothing
const OWN = ['remind_me', 'write_entry', 'save_date', 'remember_fact'];
const NUDGE = 'Now reply to them as Belluh, in your own words: one to three natural sentences saying what you did or found and what you would pick. Never quote tool results, their keys or their guidance.';

export async function chatWithTools(opts: {
  system: string;
  contents: GeminiContent[];
  tools: unknown[];
  runTool: (name: string, args: Record<string, unknown> | undefined) => Promise<Record<string, unknown>>;
  maxRounds?: number;
  /** Filled with the tools that worked this turn, in order */
  ran?: string[];
  /** Whether words say something was done (agent.ts, saysDone): when no tool ran, she's told so, and does it */
  claims?: (text: string) => boolean;
  /**
   * A tool that runs on the person's phone, not here (look_in_photos). When the model asks for it before any tool has
   * run in this request, the turn stops: its parts land in `paused` and this returns null, for the app to run it.
   */
  pauseOn?: string;
  paused?: { parts: GeminiPart[] | null };
}): Promise<string | null> {
  const contents = [...opts.contents];
  // Who has been answering in this turn
  let model: string | null = null;
  let usedTools = false;
  // Once a backup has answered in this turn, the rest of the turn stays with it
  let via: Backup | null = null;
  const viaBackup = async (toolsOn: boolean) => {
    for (const b of via ? [via] : backups()) {
      const c = await askBackup(b, { system: opts.system, contents, tools: opts.tools, toolsOn });
      if (c) { via = b; return c; }
    }
    return null;
  };
  const ask = async (toolsOn: boolean, only: string[] | null = null) => {
    if (via) return viaBackup(toolsOn);
    const c = await askGemini(toolsOn, only);
    return c ?? viaBackup(toolsOn);
  };
  const askGemini = async (toolsOn: boolean, only: string[] | null) => {
    const body = (m: string) => ({
      systemInstruction: { parts: [{ text: opts.system }] },
      contents: m === (model ?? FAST()) ? contents : unsigned(contents),
      tools: [{ functionDeclarations: opts.tools }],
      ...(only ? { toolConfig: { functionCallingConfig: { mode: 'ANY', allowedFunctionNames: only } } } : toolsOn ? {} : { toolConfig: { functionCallingConfig: { mode: 'NONE' } } }),
      generationConfig: genFor(m, 0.7),
    });
    // Whoever answered last in this turn goes on (Gemini 3 replays its own thought signatures)
    const got = await geminiFirst(body, { models: model ? each(model, ...TALK()) : TALK() });
    if (got) model = got.model;
    return got?.content ?? null;
  };
  // A small model sometimes asks for the very thing it has just done. It isn't done twice: one line in a journal, one reminder, one note.
  const did = new Set<string>(), same = (p: GeminiPart) => `${p.functionCall!.name}:${JSON.stringify(p.functionCall!.args ?? {}).toLowerCase().replace(/[\s\p{P}]+/gu, '')}`;
  // Only visible words count as the answer (never hidden thoughts)
  const words = (c: GeminiContent) => (c.parts ?? []).filter(p => !(p as any).thought && !p.functionCall).map(p => p.text ?? '').join('').trim();
  // After acting, a reply that parrots tool output or says nothing gets one more try, in words only
  const finish = async (last: GeminiContent | null): Promise<string | null> => {
    const text = last ? words(last) : '';
    if (!usedTools || (text && !looksLikeToolEcho(text))) return text || null;
    if (last && text) contents.push({ role: 'model', parts: last.parts });
    const tail = contents[contents.length - 1];
    if (tail?.role === 'user') tail.parts = [...tail.parts, { text: NUDGE }]; else contents.push({ role: 'user', parts: [{ text: NUDGE }] });
    const again = await ask(false);
    const retry = again ? words(again) : '';
    return retry && !looksLikeToolEcho(retry) ? retry : null;
  };
  const own = OWN.filter(n => (opts.tools as { name?: string }[]).some(t => t?.name === n));
  let told = 0;
  for (let round = 0; round <= (opts.maxRounds ?? 3); round++) {
    // Told once, she does it or says something else. If she only says it again, she's given nothing but the tools for it.
    const reply = await ask(true, told === 2 && own.length ? own : null);
    if (!reply) return usedTools ? finish(null) : null;
    const calls = (reply.parts ?? []).filter(p => p.functionCall);
    if (!calls.length) {
      if (did.size || told === 2 || !opts.claims?.(words(reply))) return finish(reply);   // `did` holds only what worked
      told++; contents.push({ role: 'model', parts: reply.parts }, { role: 'user', parts: [{ text: NOT_DONE }] });
      continue;
    }
    if (calls.every(p => did.has(same(p)))) return finish(null);
    if (opts.pauseOn && opts.paused && !usedTools && calls.some(p => p.functionCall!.name === opts.pauseOn)) { opts.paused.parts = reply.parts; return null; }
    // The model's parts go back verbatim (Gemini 3 needs its thought signatures)
    contents.push({ role: 'model', parts: reply.parts });
    const responses: GeminiPart[] = [];
    for (const p of calls) {
      const again = did.has(same(p)), result = again ? { ok: true, note: 'You have just done this. Now talk to them.' } : await opts.runTool(p.functionCall!.name, p.functionCall!.args);
      if (!again && result?.ok !== false && !result?.error) { did.add(same(p)); opts.ran?.push(p.functionCall!.name); }
      responses.push({ functionResponse: { name: p.functionCall!.name, response: forModel(result) } });
    }
    usedTools = true;
    contents.push({ role: 'user', parts: responses });
  }
  // Still calling tools after every round: ask for the words
  return finish(null);
}

/** One structured JSON answer, no tools. `how` says who is asked, and hands back what they said when nobody could (Asked). */
export async function jsonAnswer(system: string, prompt: string, schema: unknown, images: { mimeType: string; data: string }[] = [], how: Asked = {}): Promise<unknown | null> {
  const body = (m: string) => ({
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [...images.map(inlineData => ({ inlineData })), { text: prompt }] }],
    generationConfig: { ...genFor(m, 0.6), responseMimeType: 'application/json', responseSchema: schema },
  });
  const parse = (t: string | undefined) => { try { return t ? JSON.parse(t.replace(/^```(?:json)?\s*|\s*```$/g, '')) : null; } catch { return null; } };
  const out = parse((await geminiFirst(body, how))?.content?.parts?.filter(p => !(p as any).thought).map(p => p.text ?? '').join(''));
  if (out || images.length) return out;
  // Gemini couldn't answer: the backups get the same question, with the shape spelled out
  const shaped = `${system}\n\nAnswer with one JSON object only, matching this JSON Schema:\n${JSON.stringify(toJsonSchema(schema))}`;
  for (const b of backups()) {
    const c = await askBackup(b, { system: shaped, contents: [{ role: 'user', parts: [{ text: prompt }] }], json: true, temperature: 0.6 });
    const o = parse(c?.parts?.map(p => p.text ?? '').join(''));
    if (o) return o;
  }
  return null;
}
