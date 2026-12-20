// POST /api/tts {text, voice:'f'|'m', bot}  ->  audio/wav
import { KEY, cors, json, userOf, allow, pickModels, gfetch } from './_lib.js';

export function OPTIONS(req) { return new Response(null, { status: 204, headers: cors(req) }); }

function wav(pcm, rate = 24000) {
  const h = new DataView(new ArrayBuffer(44)), w = (o, s) => [...s].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); h.setUint32(4, 36 + pcm.length, true); w(8, 'WAVE'); w(12, 'fmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 1, true);
  h.setUint32(24, rate, true); h.setUint32(28, rate * 2, true); h.setUint16(32, 2, true); h.setUint16(34, 16, true); w(36, 'data'); h.setUint32(40, pcm.length, true);
  const out = new Uint8Array(44 + pcm.length); out.set(new Uint8Array(h.buffer), 0); out.set(pcm, 44); return out;
}
function findAudio(o, depth = 0) {
  if (!o || typeof o !== 'object' || depth > 8) return null;
  const mime = o.mime_type || o.mimeType || '';
  if (typeof o.data === 'string' && o.data.length > 200 && (/audio/.test(mime) || !mime)) return { data: o.data, mime };
  for (const v of Object.values(o)) { const f = findAudio(v, depth + 1); if (f) return f; }
  return null;
}

export async function POST(req) {
  if (!KEY()) return json(req, 503, { error: 'no_key' });
  const user = await userOf(req);
  if (!user) return json(req, 401, { error: 'auth' });
  if (!allow(user.uid, 'tts')) return json(req, 429, { error: 'daily_limit' });
  let b; try { b = await req.json(); } catch (_) { return json(req, 400, { error: 'bad_json' }); }
  const text = String(b.text || '').slice(0, 1500).trim();
  if (!text) return json(req, 400, { error: 'empty' });
  const voice = b.bot === 'altas' ? (b.voice === 'm' ? 'Charon' : 'Kore') : (b.voice === 'm' ? 'Puck' : 'Leda');
  const style = b.bot === 'altas' ? 'calm, clear and friendly, like a patient teacher' : 'cheerful, warm and playful, like a teenage best friend smiling while talking';
  const { tts } = await pickModels();

  for (const model of tts) {
    // Interactions API (current docs)
    try {
      const r = await gfetch('/interactions', {
        model, input: [{ type: 'user_input', content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style }] }] }],
        response_format: { type: 'audio', mime_type: 'audio/wav' }, generation_config: { speech_config: [{ voice }] },
      });
      if (r.ok) {
        const a = findAudio(await r.json());
        if (a) {
          let bytes = Uint8Array.from(Buffer.from(a.data, 'base64'));
          if (!(bytes[0] === 0x52 && bytes[1] === 0x49)) bytes = wav(bytes);
          return new Response(bytes, { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store', ...cors(req) } });
        }
      } else if (r.status === 429) { await r.text(); continue; }
      else await r.text();
    } catch (_) {}
    // generateContent speech (older form)
    try {
      const r = await gfetch(`/models/${model}:generateContent`, {
        contents: [{ role: 'user', parts: [{ text: `Say this in a ${style} voice: ${text}` }] }],
        generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
      });
      if (r.ok) {
        const a = findAudio(await r.json());
        if (a) {
          const rate = +((a.mime.match(/rate=(\d+)/) || [])[1] || 24000);
          let bytes = Uint8Array.from(Buffer.from(a.data, 'base64'));
          if (!(bytes[0] === 0x52 && bytes[1] === 0x49)) bytes = wav(bytes, rate);
          return new Response(bytes, { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store', ...cors(req) } });
        }
      } else await r.text();
    } catch (_) {}
  }
  return json(req, 502, { error: 'tts_failed' });
}
