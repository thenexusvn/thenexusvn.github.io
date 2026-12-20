// Shared helpers for the Nexus AI server (Vercel functions). Files starting with _ are not routes.
// Secrets live only in Vercel's environment variables: GEMINI_API_KEY (required).
// Optional: FIREBASE_PROJECT (default nexus-4012e), ALLOWED_ORIGINS (comma list), DAILY_LIMIT_ALTAS, DAILY_LIMIT_LUMI, DAILY_LIMIT_TTS.
import { createRemoteJWKSet, jwtVerify } from 'jose';

export const KEY = () => process.env.GEMINI_API_KEY || '';
const PROJECT = process.env.FIREBASE_PROJECT || 'nexus-4012e';
const ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://thenexusvn.github.io').split(',').map(s => s.trim()).filter(Boolean);
const G = 'https://generativelanguage.googleapis.com/v1beta';

export function cors(req) {
  const o = req.headers.get('origin') || '';
  const ok = ORIGINS.includes(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
  return {
    'Access-Control-Allow-Origin': ok ? o : ORIGINS[0],
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Expose-Headers': 'X-Model',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}
export const json = (req, status, obj, extra = {}) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req), ...extra } });

// Every Nexus visitor has a Firebase account (anonymous if not signed in). Only tokens from our Firebase project pass.
const JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
export async function userOf(req) {
  const m = (req.headers.get('authorization') || '').match(/^Bearer\s+(.+)$/i);
  if (!m) return null;
  try {
    const { payload } = await jwtVerify(m[1], JWKS, { issuer: 'https://securetoken.google.com/' + PROJECT, audience: PROJECT });
    return payload.sub ? { uid: payload.sub, anon: (payload.firebase || {}).sign_in_provider === 'anonymous' } : null;
  } catch (_) { return null; }
}

// Per-user daily limits (kept in memory, so they reset when the server restarts; the Gemini free tier has its own cap too).
const used = new Map();
export function allow(uid, kind) {
  const lim = +(process.env['DAILY_LIMIT_' + kind.toUpperCase()] || { altas: 80, lumi: 200, tts: 120 }[kind] || 100);
  const day = new Date().toISOString().slice(0, 10), k = uid + '|' + kind + '|' + day;
  if (used.size > 50000) used.clear();
  const n = (used.get(k) || 0) + 1;
  if (n > lim) return false;
  used.set(k, n); return true;
}

// Pick the newest Gemini Flash models this key can use (no hard-coded version to go stale).
let models = null, modelsAt = 0;
export async function pickModels() {
  if (models && Date.now() - modelsAt < 6 * 3600e3) return models;
  const out = { chat: [], tts: [] };
  try {
    const r = await fetch(G + '/models?pageSize=1000', { headers: { 'x-goog-api-key': KEY() } });
    const j = await r.json();
    const ver = n => { const m = n.match(/gemini-(\d+(?:\.\d+)?)/); return m ? +m[1] : 0; };
    const list = (j.models || []).map(m => ({ id: m.name.replace(/^models\//, ''), meth: m.supportedGenerationMethods || [] }));
    const chat = list.filter(m => /^gemini-\d+(\.\d+)?-flash$/.test(m.id) && m.meth.includes('generateContent')).sort((a, b) => ver(b.id) - ver(a.id));
    const lite = list.filter(m => /^gemini-\d+(\.\d+)?-flash-lite$/.test(m.id) && m.meth.includes('generateContent')).sort((a, b) => ver(b.id) - ver(a.id));
    const tts = list.filter(m => /^gemini-\d+(\.\d+)?-flash(-preview)?-tts$/.test(m.id)).sort((a, b) => ver(b.id) - ver(a.id));
    out.chat = [...chat.slice(0, 2), ...lite.slice(0, 1)].map(m => m.id);
    out.tts = tts.slice(0, 2).map(m => m.id);
  } catch (_) {}
  if (!out.chat.length) out.chat = ['gemini-flash-latest', 'gemini-flash-lite-latest'];
  if (!out.tts.length) out.tts = ['gemini-3.8-flash-tts'];
  models = out; modelsAt = Date.now();
  return out;
}
export const gfetch = (path, body) => fetch(G + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY() }, body: JSON.stringify(body),
});
export const pretty = id => String(id).replace(/^gemini-/, 'Gemini ').replace(/-flash/, ' Flash').replace(/-lite/, '-Lite').replace(/-latest$/, '');
