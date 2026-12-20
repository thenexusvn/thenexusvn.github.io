// POST /api/chat  {bot:'altas'|'lumi', voice, prog, lang, messages:[{r:'u'|'a', t, img?:dataURL}]}
// Answers as a plain-text stream. Header X-Model names the model used.
import { KEY, cors, json, userOf, allow, pickModels, gfetch, pretty } from './_lib.js';
import { altas, lumi } from './_prompts.js';

export function OPTIONS(req) { return new Response(null, { status: 204, headers: cors(req) }); }

export async function POST(req) {
  if (!KEY()) return json(req, 503, { error: 'no_key' });
  const user = await userOf(req);
  if (!user) return json(req, 401, { error: 'auth' });
  let b; try { b = await req.json(); } catch (_) { return json(req, 400, { error: 'bad_json' }); }
  const bot = b.bot === 'lumi' ? 'lumi' : 'altas';
  if (!allow(user.uid, bot)) return json(req, 429, { error: 'daily_limit' });

  const sys = bot === 'altas' ? altas({ prog: String(b.prog || ''), lang: b.lang }) : lumi({ voice: !!b.voice, lang: b.lang });
  const msgs = (Array.isArray(b.messages) ? b.messages : []).slice(-24);
  const contents = [];
  msgs.forEach((m, i) => {
    const parts = [];
    const img = typeof m.img === 'string' && m.img.match(/^data:(image\/(?:png|jpe?g|webp|gif|heic|heif));base64,([A-Za-z0-9+/=]+)$/);
    if (img && m.r === 'u' && i >= msgs.length - 4 && img[2].length < 2.8e6) parts.push({ inline_data: { mime_type: img[1], data: img[2] } });
    const t = String(m.t || '').slice(0, 16000);
    if (t) parts.push({ text: t });
    if (!parts.length) return;
    const role = m.r === 'a' ? 'model' : 'user';
    const last = contents[contents.length - 1];
    if (last && last.role === role) last.parts.push(...parts); else contents.push({ role, parts });
  });
  while (contents.length && contents[0].role !== 'user') contents.shift();
  if (!contents.length) return json(req, 400, { error: 'empty' });

  const body = {
    system_instruction: { parts: [{ text: sys }] },
    contents,
    generationConfig: { temperature: bot === 'altas' ? 0.4 : 0.9, maxOutputTokens: bot === 'altas' ? 8192 : (b.voice ? 400 : 2048) },
    safetySettings: ['HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH', 'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT']
      .map(category => ({ category, threshold: 'BLOCK_MEDIUM_AND_ABOVE' })),
  };

  const { chat } = await pickModels();
  let up = null, model = null, lastStatus = 0;
  for (const m of chat) {
    const r = await gfetch(`/models/${m}:streamGenerateContent?alt=sse`, body);
    if (r.ok && r.body) { up = r; model = m; break; }
    lastStatus = r.status;
    try { await r.text(); } catch (_) {}
    if (r.status === 400 || r.status === 401 || r.status === 403) break;
  }
  if (!up) return json(req, lastStatus === 429 ? 429 : 502, { error: lastStatus === 429 ? 'quota' : 'upstream', status: lastStatus });

  const enc = new TextEncoder(), dec = new TextDecoder();
  const stream = new ReadableStream({
    async start(ctl) {
      const rd = up.body.getReader(); let buf = '', any = false, blocked = false;
      try {
        for (;;) {
          const { value, done } = await rd.read(); if (done) break;
          buf += dec.decode(value, { stream: true });
          let k;
          while ((k = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, k).trim(); buf = buf.slice(k + 1);
            if (!line.startsWith('data:')) continue;
            let j; try { j = JSON.parse(line.slice(5)); } catch (_) { continue; }
            const c = (j.candidates || [])[0] || {};
            if (j.promptFeedback && j.promptFeedback.blockReason) blocked = true;
            if (c.finishReason === 'SAFETY' || c.finishReason === 'PROHIBITED_CONTENT') blocked = true;
            for (const p of ((c.content || {}).parts || [])) if (p.text && !p.thought) { any = true; ctl.enqueue(enc.encode(p.text)); }
          }
        }
      } catch (_) {}
      if (blocked && !any) ctl.enqueue(enc.encode('\u0000blocked'));
      ctl.close();
    },
  });
  return new Response(stream, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Model': pretty(model), ...cors(req) } });
}
