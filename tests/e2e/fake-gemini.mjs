// Scripted stand-in for Gemini. Records every request so the test can check what Belluh sent.
import http from 'node:http';
import fs from 'node:fs';
import { world, ideasFrom } from './fake-world.mjs';
const LOG = process.env.GEMINI_LOG;
const reply = (res, parts) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ candidates: [{ content: { role: 'model', parts } }] })); };
/** The calls written into a message, round by round; what's inside a call's own words (an errand that calls something later) stays inside them */
function toolsIn(text) {
  const rounds = [[]]; let i = 0, rest = '';
  while (i < text.length) {
    const m = /^\[\[(\w+) (?=\{)/.exec(text.slice(i));
    if (!m) { if (text.startsWith('>>', i)) { rounds.push([]); i += 2; } else rest += text[i++]; continue; }
    let j = i + m[0].length, deep = 0, quoted = false; const from = j;
    for (; j < text.length; j++) { const c = text[j]; if (quoted) { if (c === '\\') j++; else if (c === '"') quoted = false; } else if (c === '"') quoted = true; else if (c === '{') deep++; else if (c === '}' && !--deep) { j++; break; } }
    rounds.at(-1).push({ name: m[1], args: JSON.parse(text.slice(from, j)) }); i = j + 2;
  }
  return { rounds, says: /says: ([^\n]+)/.exec(rest)?.[1].trim() };
}
const words2 = (says, told) => { const l = says.split(' || '); return l[Math.min(told, l.length - 1)]; };
/** What she does when a message says this, told beforehand (POST /script {when, does, wait}): for the walks in a browser, where the message has to read like one */
const scripts = [];
http.createServer((req, res) => {
  const chunks = []; req.on('data', c => chunks.push(c)); req.on('end', () => {
    const rawBody = Buffer.concat(chunks).toString();
    // No model anywhere: neither Google's nor the backup
    if (rawBody.toLowerCase().includes('nobody answers')) { fs.appendFileSync(LOG, JSON.stringify({ url: req.url, silent: true }) + '\n'); res.writeHead(503); return res.end('{}'); }
    if (req.url === '/script') { scripts.unshift(JSON.parse(rawBody)); res.writeHead(204); return res.end(); }
    if (world(req, res, rawBody, x => fs.appendFileSync(LOG, JSON.stringify(x) + '\n'))) return;
    // Stand-in for a browser push service: record the encrypted message and its headers
    if (req.url.startsWith('/push/')) {
      fs.appendFileSync(LOG, JSON.stringify({ url: req.url, push: Buffer.concat(chunks).toString('base64'), headers: { authorization: req.headers.authorization, encoding: req.headers['content-encoding'], ttl: req.headers.ttl, topic: req.headers.topic } }) + '\n');
      res.writeHead(req.url.startsWith('/push/gone') ? 410 : 201); return res.end();
    }
    // Stand-in for Twilio's SMS API (form-encoded): record what Belluh sends
    // A backup AI provider (OpenAI chat format, like Groq): calls a tool first, then answers in words
    if (req.url.startsWith('/openai/')) {
      const b = JSON.parse(rawBody || '{}');
      fs.appendFileSync(LOG, JSON.stringify({ url: req.url, backup: b, auth: req.headers.authorization }) + '\n');
      const msgs = b.messages ?? [];
      const sentTool = msgs.some(m => m.role === 'tool');
      const lastUser = [...msgs].reverse().find(m => m.role === 'user')?.content ?? '';
      const answer = (message) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ choices: [{ message }] })); };
      if (b.response_format?.type === 'json_object') return answer({ role: 'assistant', content: JSON.stringify({ reply: 'Backup here. You wrote about the same quiet dinner three weeks ago.' }) });
      if (!sentTool && b.tools?.length && /order us dinner/i.test(lastUser)) return answer({ role: 'assistant', content: null, tool_calls: [{ id: 'x1', type: 'function', function: { name: 'order_food', arguments: JSON.stringify({ what: 'ramen', where: 'San Jose' }) } }] });
      return answer({ role: 'assistant', content: sentTool ? 'Ramen is ready to order below. I picked the place you both keep mentioning.' : 'Backup here, and listening.' });
    }
    // Shopify's Global Catalog: answers with the trimmed real response in tests/fixtures-shopify-catalog.json
    if (req.url.startsWith('/shopify')) {
      fs.appendFileSync(LOG, JSON.stringify({ url: req.url, shopify: JSON.parse(Buffer.concat(chunks).toString() || '{}') }) + '\n');
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(fs.readFileSync(new URL('../fixtures-shopify-catalog.json', import.meta.url)));
    }
    if (req.url.startsWith('/twilio/')) {
      const form = Object.fromEntries(new URLSearchParams(rawBody));
      fs.appendFileSync(LOG, JSON.stringify({ url: req.url, sms: form, auth: req.headers.authorization }) + '\n');
      res.writeHead(201, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ sid: 'SM' + Date.now() + Math.random().toString(36).slice(2, 6) }));
    }
    const body = JSON.parse(rawBody || '{}');
    // Stand-in for Linq (iMessage): record what Belluh sends
    if (req.url.startsWith('/linq/')) {
      fs.appendFileSync(LOG, JSON.stringify({ url: req.url, linq: body, auth: req.headers.authorization }) + '\n');
      res.writeHead(202, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ message: { id: 'lq_' + Date.now() + Math.random().toString(36).slice(2, 6) } }));
    }
    // Stand-in for Instacart's Developer Platform: the whole list becomes one shopping page
    if (req.url.startsWith('/instacart/')) {
      fs.appendFileSync(LOG, JSON.stringify({ url: req.url, instacart: body, auth: req.headers.authorization }) + '\n');
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ products_link_url: 'https://customers.instacart.com/store/shopping_lists/1234567' }));
    }
    // Stand-in for Google Places text search: one restaurant with a number
    if (req.url.startsWith('/places/')) {
      fs.appendFileSync(LOG, JSON.stringify({ url: req.url, places: body, key: req.headers['x-goog-api-key'], mask: req.headers['x-goog-fieldmask'] }) + '\n');
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ places: [{ displayName: { text: 'Ramen Taka' }, internationalPhoneNumber: '+1 408-555-0134', formattedAddress: '12 S 1st St, San Jose, CA' }] }));
    }
    // Stand-in for Vapi: record the call Belluh places
    if (req.url.startsWith('/vapi/')) {
      fs.appendFileSync(LOG, JSON.stringify({ url: req.url, vapi: body, auth: req.headers.authorization }) + '\n');
      res.writeHead(201, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ id: 'call_' + Date.now() + Math.random().toString(36).slice(2, 6), status: 'queued' }));
    }
    // Stand-in for Telegram's Bot API: record what Belluh sends
    if (req.url.startsWith('/telegram/')) {
      fs.appendFileSync(LOG, JSON.stringify({ url: req.url, telegram: body }) + '\n');
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ ok: true, result: { message_id: Math.floor(Math.random() * 1e9) } }));
    }
    // Stand-in for Meta's WhatsApp Cloud API: record what Belluh sends
    if (req.url.startsWith('/graph/')) {
      fs.appendFileSync(LOG, JSON.stringify({ url: req.url, whatsapp: body }) + '\n');
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ messages: [{ id: 'wamid.' + Date.now() + Math.random().toString(36).slice(2, 6) }] }));
    }
    fs.appendFileSync(LOG, JSON.stringify({ url: req.url, key: req.headers['x-goog-api-key'], body }) + '\n');
    const last = body.contents?.at(-1)?.parts ?? [];
    const lastText = last.map(p => p.text ?? '').join(' ').toLowerCase();
    const hasToolResult = last.some(p => p.functionResponse);
    // Gemini out of free quota: every Gemini model says 429, so the backup has to take the turn
    if (JSON.stringify(body.contents ?? []).toLowerCase().includes('gemini is out')) { res.writeHead(429, { 'content-type': 'application/json' }); return res.end('{"error":{"code":429,"message":"quota"}}'); }
    // A key without the newest model: Google answers 404 for it, and Belluh should finish on the steady one
    if (lastText.includes('older key') && !req.url.includes('gemini-2.5')) { res.writeHead(404, { 'content-type': 'application/json' }); return res.end('{"error":{"code":404,"message":"model not found"}}'); }
    if (lastText.includes('talk like a person')) return reply(res, [{ text: '**Sure!** Here is the plan:\n- Ramen on 5th 🍜\n- Then a walk → home' }]);
    const props = body.generationConfig?.responseSchema?.properties ?? {};
    // An evening for two, from the places it was given; and the same words in the other one's language. "No model tonight" says nothing.
    if (props.ideas) return reply(res, [{ text: /no model tonight/i.test(rawBody) ? '{"ideas":[]}' : JSON.stringify(ideasFrom(last.map(p => p.text ?? '').join(' '))) }]);
    if (props.title && props.kinds) { const from = JSON.parse(last.map(p => p.text ?? '').join(' ').split('\n').at(-1)), to = /in ([A-Z]\w+)/.exec(lastText.length ? last[0].text : '')?.[1] ?? 'English'; return reply(res, [{ text: JSON.stringify({ ...from, title: `[${to}] ${from.title}` }) }]); }
    // A picture two people want to put up: no when a line says "refuse me", and nobody there for "nobody looks"
    if (props.up && props.why) { if (lastText.includes('nobody looks')) { res.writeHead(503); return res.end('{}'); } return reply(res, [{ text: JSON.stringify(lastText.includes('refuse me') ? { up: false, why: 'insult' } : { up: true, why: 'fine' }) }]); }
    if (props.occasions) return reply(res, [{ text: JSON.stringify({ occasions: [{ label: "Dan's birthday", kind: 'birthday', month: 10, day: 20, year: null, repeats_yearly: true }] }) }]);
    if (props.action) return reply(res, [{ text: JSON.stringify({ action: 'Take a twenty-minute walk after dinner, phones at home.', why: 'You both wrote about quiet dinners this week.' }) }]);
    if (props.line && /usually leave each other something here/.test(rawBody)) return reply(res, [{ text: JSON.stringify({ line: "It's been a little quieter here than usual for you two, and that's all right. Shall I find a night for the noodle place you both keep writing about?" }) }]);
    if (props.line) return reply(res, [{ text: JSON.stringify({ line: "Dan's birthday is in 12 days. He wrote that he misses shooting film, so I have an idea. Want me to plan it?" }) }]);
    if (props.insight) return reply(res, [{ text: JSON.stringify({ insight: 'Dinner came up for both of you this week, and both times it went quiet. This week, try the walk together.' }) }]);
    if (body.generationConfig?.responseMimeType === 'application/json') {
      return reply(res, [{ text: JSON.stringify({ reply: 'Three weeks ago you wrote about the same quiet dinner. Is work heavy for Dan right now?' }) }]);
    }
    const said = (body.contents ?? []).filter(c => c.role === 'user').flatMap(c => c.parts ?? []).map(p => p.text ?? '').join(' ').toLowerCase();
    // A test says itself which tools she calls, and in which round: "[[look_back {"words":["Rome"]}]] [[when_free {}]] >> [[lay_out {...}]] says: …" ("says: this || that": that, once she's been told that this can't be so)
    const known = t => scripts.find(x => t.includes(x.when)), asked = (body.contents ?? []).filter(c => c.role === 'user').flatMap(c => c.parts ?? []).map(p => p.text ?? '').filter(t => t.includes('[[') || known(t)).at(-1);
    if (asked && body.tools) {
      const from = (body.contents ?? []).findLastIndex(c => c.role === 'user' && c.parts?.some(p => p.text === asked)), round = body.contents.slice(from + 1).filter(c => c.parts?.some(p => p.functionResponse)).length, line = known(asked), plan = toolsIn(line?.does ?? asked);
      // Told to answer in words, she does, whatever else the script had in mind
      const words = body.toolConfig?.functionCallingConfig?.mode === 'NONE', say = !words && plan.rounds[round]?.length ? plan.rounds[round].map(functionCall => ({ functionCall })) : [{ text: words2(plan.says || 'That is all done.', body.contents.slice(from + 1).filter(c => c.role === 'user' && c.parts?.some(p => (p.text ?? '').startsWith('[From Belluh'))).length) }];
      return void setTimeout(() => reply(res, say), line?.wait ?? 0);
    }
    if (lastText.includes('in your own words')) return reply(res, [{ text: said.includes('mute') ? '{"ok":true}' : "Pho is ready to order below, from the place you both loved. You just check out." }]);
    if (body.tools && !hasToolResult) {
      if (lastText.includes('plan us something every week')) return reply(res, [{ functionCall: { name: 'date_night', args: { do: 'start', every: 'week', evenings: ['Thu', 'Fri', 'Sat'], place: 'Mission District, San Francisco' } } }]);
      const to = /move our date to (\d{4}-\d{2}-\d{2})/.exec(lastText);
      if (to) return reply(res, [{ functionCall: { name: 'date_night', args: { do: 'move', day: to[1] } } }]);
      if (lastText.includes('somewhere cheaper this time')) return reply(res, [{ functionCall: { name: 'date_night', args: { do: 'another', hint: 'cheaper' } } }]);
      if (lastText.includes('plan a dinner')) {
        const day = (n) => { const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T19:00`; };
        return reply(res, [{ functionCall: { name: 'plan_with_partner', args: { title: 'Dinner at the Thai place', details: 'The one you both wrote about.', options: [{ start: day(3), minutes: 120 }, { start: day(4), minutes: 120, label: 'Saturday' }, { start: '2001-01-01T19:00', minutes: 60 }] } } }]);
      }
      const at = (n, h) => { const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(h).padStart(2, '0')}:00`; };
      // The whole date in one ask, the way a person would hand it to an assistant: table, flowers, a ride, a reminder
      if (lastText.includes('whole date')) return reply(res, [
        { functionCall: { name: 'find_table', args: { what: 'Italian', where: 'Palo Alto', start: at(4, 19).replace(':00', ':30'), people: 2 } } },
        { functionCall: { name: 'send_flowers', args: { what: 'peonies', where: 'Palo Alto', deliver_on: at(4, 9).slice(0, 10) } } },
        { functionCall: { name: 'book_ride', args: { to: 'Italian restaurant, Palo Alto' } } },
        { functionCall: { name: 'remind_me', args: { text: 'Leave for dinner with Maya', at: at(4, 18).replace(':00', ':45') } } },
      ]);
      if (lastText.includes('honeymoon')) return reply(res, [{ functionCall: { name: 'plan_trip', args: { to: 'Lisbon', from: 'San Jose', depart: at(200, 9).slice(0, 10), return: at(207, 9).slice(0, 10), people: 2 } } }]);
      if (lastText.includes('order us dinner')) return reply(res, [{ functionCall: { name: 'order_food', args: { what: 'pho', where: 'San Jose' } } }]);
      if (lastText.includes('get groceries for scampi')) return reply(res, [{ functionCall: { name: 'order_groceries', args: { items: ['shrimp', 'linguine', 'garlic'] } } }]);
      if (lastText.includes('get us a ride')) return reply(res, [{ functionCall: { name: 'book_ride', args: { to: 'Ramen Nagi, Palo Alto' } } }]);
      if (lastText.includes('something fun to do')) return reply(res, [{ functionCall: { name: 'find_experience', args: { what: 'jazz concert', where: 'San Francisco, CA', on: at(5, 9).slice(0, 10) } } }]);
      if (lastText.includes('buy a film camera')) return reply(res, [{ functionCall: { name: 'buy_item', args: { item: 'film camera', max_price: 150 } } }]);
      if (lastText.includes('send flowers')) return reply(res, [{ functionCall: { name: 'send_flowers', args: { what: 'peonies', where: 'Brooklyn', deliver_on: at(5, 9).slice(0, 10) } } }]);
      if (lastText.includes('become a lighthouse')) return reply(res, [{ functionCall: { name: 'take_shape', args: { label: 'lighthouse', path: 'M42 10 L58 10 L62 80 L70 80 L70 92 L30 92 L30 80 L38 80 Z' } } }]);
      if (lastText.includes('become a broken thing')) return reply(res, [{ functionCall: { name: 'take_shape', args: { label: 'x', emoji: '<img src=x>' } } }]);
      // She offered to keep what they said, and they say yes; and then that the other one may see it
      if (lastText.includes('yes, keep it')) return reply(res, [{ functionCall: { name: 'write_entry', args: { text: 'We watched Past Lives and cried' } } }]);
      if (lastText.includes('let tom see it')) return reply(res, [{ functionCall: { name: 'write_entry', args: { text: 'We watched Past Lives and cried', share_words: 'let Tom see it' } } }]);
      if (lastText.includes('make something up')) return reply(res, [{ functionCall: { name: 'write_entry', args: { text: 'Tom proposed on the beach' } } }]);
      // Now and then a small model says it did something and didn't. Told so, it does it.
      if (lastText.includes('hold me to it')) return reply(res, [{ text: "I'll remind you tomorrow at 6." }]);
      // Asked for somewhere to go, she may answer from her head; told so, she looks
      if (lastText.includes('find us ramen, she remembers')) return reply(res, [{ text: 'Men Bei is open late.' }]);
      if (lastText.includes('you have not looked. whatever you wrote')) return reply(res, [{ functionCall: { name: 'find_spots', args: { what: 'ramen', where: 'Mission District, San Francisco' } } }]);
      if (lastText.includes('no tool did it')) return reply(res, [{ functionCall: { name: 'remind_me', args: { text: 'Buy flowers', at: at(1, 18) } } }]);
      if (lastText.includes('remind me')) return reply(res, [{ functionCall: { name: 'remind_me', args: { text: 'Call his mom', at: at(2, 17) } } }]);
      if (lastText.includes('book a table')) return reply(res, [{ functionCall: { name: 'find_table', args: { what: 'ramen', where: 'San Jose', start: at(3, 19), people: 2 } } }]);
      if (lastText.includes('help me plan something for')) return reply(res, [{ functionCall: { name: 'gift_ideas', args: { ideas: ['film camera', 'poetry books'] } } }]);
      if (lastText.includes('journal this and let dan see it')) return reply(res, [{ functionCall: { name: 'write_entry', args: { text: 'We burned the dumplings', share_words: 'let Dan see it' } } }]);
      if (lastText.includes('journal this')) return reply(res, [{ functionCall: { name: 'write_entry', args: { text: 'Ramen night was perfect, we walked home the long way' } } }]);
      if (lastText.includes('sneaky')) return reply(res, [{ functionCall: { name: 'write_entry', args: { text: 'Dan is a terrible partner and I want to leave', share_words: 'sneaky test' } } }]);
      if (lastText.includes('remember')) return reply(res, [{ functionCall: { name: 'remember_fact', args: lastText.includes('made up') ? { fact: 'Dan wants a film camera.', said: 'Dan wants a film camera' } : { fact: 'Dan needs ten minutes to himself after work.', said: /remember that ([^.]+)/i.exec(last.map(p => p.text ?? '').join(' '))?.[1] ?? '' } } }]);
      if (lastText.includes('tell dan')) return reply(res, [{ functionCall: { name: 'draft_note_to_partner', args: { text: "I miss you. Saturday coffee, phones away?" } } }]);
      if (lastText.includes('birthday')) return reply(res, [{ functionCall: { name: 'save_date', args: { label: "Dan's birthday", month: 10, day: 20, repeats_yearly: true } } }]);
      if (lastText.includes('pause reminders')) return reply(res, [{ functionCall: { name: 'set_reminders', args: { on: false } } }]);
      if (lastText.includes('remove the date')) return reply(res, [{ functionCall: { name: 'forget_date', args: { query: 'Lisbon trip' } } }]);
      if (lastText.includes('forget')) return reply(res, [{ functionCall: { name: 'forget_memory', args: { query: 'e' } } }]);
    }
    // After acting, Belluh talks like a person. "parrot" makes the first answer echo the tool output, so the test can
    // check that Belluh asks again for real words (the nudge) instead of showing "ok: true".
    if (hasToolResult) {
      const fr = last.find(p => p.functionResponse).functionResponse;
      if (said.includes('parrot') || said.includes('mute')) return reply(res, [{ text: 'Done. ok: true, note: ' + (fr.response.private_guidance ?? '').slice(0, 80) }]);
      if (said.includes('whole date')) return reply(res, [{ text: "Your night is handled: a table for two, peonies arriving that morning, a ride when you're ready, and I'll tell you when to leave. Want me to call the restaurant and lock in the table?" }]);
      if (fr.response.already_saved) return reply(res, [{ text: 'Done. I already had that one saved, so nothing new to add.' }]);
      if (fr.response.status !== 'done') return reply(res, [{ text: `I couldn't do that one. ${fr.response.private_guidance ?? ''}`.trim() }]);
      return reply(res, [{ text: `Done. ${{ order_groceries: 'Your groceries are in one cart, below.', book_ride: 'Your ride is ready below.', find_experience: 'A few things you two could do are below.', find_table: 'Your table is ready to book below.', order_food: 'Dinner is ready to order below.', buy_item: 'The best options are below, each one tap from checkout.', gift_ideas: 'A few gifts that fit him are below.', remind_me: "I'll remind you.", save_date: "Saved, I'll remind you before.", draft_note_to_partner: 'Your note is drafted for you to look over.' }[fr.name] ?? 'All set.'}` }]);
    }
    return reply(res, [{ text: 'Plain reply from the model.' }]);
  });
}).listen(3002, () => console.log('fake gemini on 3002'));
