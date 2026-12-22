// Altas Online: a tiny Cloudflare Worker that passes chat requests to Groq's free API.
// The Groq key lives only here, as the secret GROQ_KEY (never in the website's code).
// Only people signed in to Nexus can use it (their Firebase sign-in token is checked),
// and each person gets a fair share so one student cannot use up the school's free quota.
//
// Settings (Cloudflare dashboard → Worker → Settings → Variables):
//   GROQ_KEY  (secret)  the key from console.groq.com
//   MODEL     (text, optional) default "qwen/qwen3.8-27b"
//   FALLBACK  (text, optional) default "openai/gpt-oss-120b", used if MODEL is refused
//   FALLBACK2 (text, optional) default "openai/gpt-oss-20b", the third choice
// Bindings: Workers AI, variable name AI (optional) → Gemma 4 26B as the fourth choice
const PROJECT = 'nexus-4012e';
const ORIGINS = ['https://thenexusvn.github.io'];
const PER_USER_HOUR = 30; // requests per person per hour (approximate, per Worker instance)

let certs = null, certsAt = 0;
const seen = new Map();

const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const cors = o => ({ 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Expose-Headers': 'x-altas-model', 'Vary': 'Origin' });
const out = (o, status, body) => new Response(JSON.stringify(body), { status, headers: { ...cors(o), 'content-type': 'application/json' } });

async function verify(token) {
  const [h, p, s] = String(token || '').split('.');
  if (!s) return null;
  const head = JSON.parse(new TextDecoder().decode(b64u(h)));
  const body = JSON.parse(new TextDecoder().decode(b64u(p)));
  const now = Date.now() / 1000;
  if (body.aud !== PROJECT || body.iss !== 'https://securetoken.google.com/' + PROJECT || !(body.exp > now) || !body.sub) return null;
  if (!certs || Date.now() - certsAt > 3600e3) {
    const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com');
    certs = (await r.json()).keys; certsAt = Date.now();
  }
  const jwk = certs.find(k => k.kid === head.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(s), new TextEncoder().encode(h + '.' + p));
  return ok ? body.sub : null;
}

export default {
  async fetch(req, env) {
    const o = req.headers.get('Origin') || '';
    const allow = ORIGINS.includes(o) ? o : ORIGINS[0];
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(allow) });
    if (req.method !== 'POST' || !ORIGINS.includes(o)) return out(allow, 403, { error: 'origin' });
    let uid = null;
    try { uid = await verify((req.headers.get('authorization') || '').replace(/^Bearer /, '')); } catch (_) {}
    if (!uid) return out(allow, 401, { error: 'signin' });
    const hr = Math.floor(Date.now() / 3600e3), k = uid + ':' + hr, n = (seen.get(k) || 0) + 1;
    seen.set(k, n); if (seen.size > 5000) seen.clear();
    if (n > PER_USER_HOUR) return out(allow, 429, { error: 'user-limit' });
    let q; try { q = await req.json(); } catch (_) { return out(allow, 400, { error: 'json' }); }
    const messages = (q.messages || []).slice(-40).map(m => ({ role: m.role === 'assistant' ? 'assistant' : m.role === 'system' ? 'system' : 'user', content: String(m.content || '').slice(0, 12000) }));
    const base = { messages, stream: true, temperature: Math.min(1, Math.max(0, +q.temperature || 0.7)), top_p: 0.9, max_completion_tokens: Math.min(q.think ? 6000 : 2000, Math.max(16, (q.max_tokens | 0 || 600) + (q.think ? 3000 : 0))) };
    const ask = (model, extra) => fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST', headers: { authorization: 'Bearer ' + env.GROQ_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ ...base, model, ...extra })
    });
    const model = env.MODEL || 'qwen/qwen3.8-27b';
    // Chat and calls answer straight away (no hidden thinking, which used to eat the whole reply budget);
    // homework (think) lets the model reason first, hidden, with extra room for it.
    // Questions about facts, places, people or news: let GPT-OSS search the web itself (Groq's built-in browser search),
    // then answer from what it found. If search is refused or fails, carry on with a normal answer below.
    if (q.search) {
      try {
        // each model has its own daily free quota: if the first is used up, the second searches instead
        for (const sm of [env.SEARCH_MODEL || 'openai/gpt-oss-120b', env.FALLBACK2 || 'openai/gpt-oss-20b']) {
        const rs = await ask(sm, { stream: false, tools: [{ type: 'browser_search' }], tool_choice: 'auto', reasoning_effort: 'low', include_reasoning: false, max_completion_tokens: 2500 });
        if (rs.ok) {
          const j = await rs.json();
          const m = j.choices && j.choices[0] && j.choices[0].message || {};
          const text = String(m.content || '').trim();
          if (text) {
            const srcs = [];
            for (const t of (m.executed_tools || [])) for (const x of ((t.search_results && t.search_results.results) || [])) if (x.url && srcs.length < 6) srcs.push({ t: String(x.title || x.url).slice(0, 120), u: x.url });
            const sse = 'data: ' + JSON.stringify({ choices: [{ delta: { content: text } }], altas_sources: srcs }) + '\n\ndata: [DONE]\n\n';
            return new Response(sse, { headers: { ...cors(allow), 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-altas-model': sm + '+search' } });
          }
        }
        }
      } catch (_) {}
    }
    let used = model;
    let r = await ask(model, { reasoning_effort: q.think ? 'default' : 'none', reasoning_format: 'hidden' });
    if (r.status === 400) r = await ask(model, { reasoning_format: 'hidden' });
    if (r.status === 400) r = await ask(model, {});
    if (!r.ok) { // refused or busy: the backup model has its own separate free quota
      used = env.FALLBACK || 'openai/gpt-oss-120b';
      const r2 = await ask(used, { reasoning_effort: q.think ? 'medium' : 'low', include_reasoning: false });
      r = r2.status === 400 ? await ask(used, {}) : r2;
    }
    if (!r.ok) { // third choice: the small GPT-OSS, again with its own separate daily quota
      used = env.FALLBACK2 || 'openai/gpt-oss-20b';
      const r3 = await ask(used, { reasoning_effort: q.think ? 'medium' : 'low', include_reasoning: false });
      r = r3.status === 400 ? await ask(used, {}) : r3;
    }
    // fourth choice: Google's Gemma 4 26B on Cloudflare's own Workers AI (free daily allowance, separate from Groq).
    // Needs the Workers AI binding named AI (Settings → Bindings); without it this step is skipped.
    if (!r.ok && env.AI) {
      try {
        const gm = env.GEMMA || '@cf/google/gemma-4-26b-a4b-it';
        const res = await env.AI.run(gm, { messages, max_tokens: base.max_completion_tokens, temperature: base.temperature });
        const text = String((res && (res.response ?? (res.choices && res.choices[0] && res.choices[0].message && res.choices[0].message.content))) || '').trim();
        if (text) {
          const sse = 'data: ' + JSON.stringify({ choices: [{ delta: { content: text } }] }) + '\n\ndata: [DONE]\n\n';
          return new Response(sse, { headers: { ...cors(allow), 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-altas-model': gm } });
        }
      } catch (_) {}
    }
    if (!r.ok) return out(allow, r.status === 429 ? 429 : 502, { error: r.status === 429 ? 'quota' : 'upstream', status: r.status, detail: (await r.text()).slice(0, 300) });
    return new Response(r.body, { headers: { ...cors(allow), 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-altas-model': used } });
  }
};
