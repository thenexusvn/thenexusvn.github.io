// GET /api/health  ->  shows whether the key is set and which models were picked (never the key itself)
import { KEY, json, pickModels, cors } from './_lib.js';
export function OPTIONS(req) { return new Response(null, { status: 204, headers: cors(req) }); }
export async function GET(req) {
  if (!KEY()) return json(req, 200, { ok: false, key: false, note: 'Add GEMINI_API_KEY in Vercel > Settings > Environment Variables, then Redeploy.' });
  const m = await pickModels();
  return json(req, 200, { ok: true, key: true, chat: m.chat, tts: m.tts });
}
