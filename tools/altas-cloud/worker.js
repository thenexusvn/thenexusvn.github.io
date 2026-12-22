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
// Bindings: Workers AI, variable name AI → Gemma 4 26B (Altas 2.0)
// PER_USER_HOUR applies to each Altas version separately (Altas 5.0 has its own 30, Altas 4.0 its own 30, ...).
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
    let q; try { q = await req.json(); } catch (_) { return out(allow, 400, { error: 'json' }); }
    // Altas versions the person picks in the app (each one only uses its own brain, no silent switching):
    //   a5 Qwen 3.8 27B · a4 GPT-OSS 120B (+ web search) · a3 GPT-OSS 20B (+ web search) · a2 Gemma 4 26B (Cloudflare)
    // Older pages send no version: they get the old chain (Qwen, then 120B, then 20B, then Gemma).
    const brain = ['a5', 'a4', 'a3', 'a2'].includes(q.brain) ? q.brain : '';
    const hr = Math.floor(Date.now() / 3600e3), k = uid + ':' + (brain || 'all') + ':' + hr, n = (seen.get(k) || 0) + 1;
    seen.set(k, n); if (seen.size > 5000) seen.clear();
    if (n > PER_USER_HOUR) return out(allow, 429, { error: 'user-limit', retry: Math.ceil((3600e3 - Date.now() % 3600e3) / 1000), brain });
    const messages = (q.messages || []).slice(-40).map(m => ({ role: m.role === 'assistant' ? 'assistant' : m.role === 'system' ? 'system' : 'user', content: String(m.content || '').slice(0, 12000) }));
    const base = { messages, stream: true, temperature: Math.min(1, Math.max(0, +q.temperature || 0.7)), top_p: 0.9, max_completion_tokens: Math.min(q.think ? 6000 : 2000, Math.max(16, (q.max_tokens | 0 || 600) + (q.think ? 3000 : 0))) };
    const ask = (model, extra) => fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST', headers: { authorization: 'Bearer ' + env.GROQ_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ ...base, model, ...extra })
    });
    const QWEN = env.MODEL || 'qwen/qwen3.8-27b', BIG = env.FALLBACK || 'openai/gpt-oss-120b', SMALL = env.FALLBACK2 || 'openai/gpt-oss-20b';
    const GEMMA = env.GEMMA || '@cf/google/gemma-4-26b-a4b-it';
    const sseOne = (text, model, extra) => new Response('data: ' + JSON.stringify({ choices: [{ delta: { content: text } }], ...extra }) + '\n\ndata: [DONE]\n\n', { headers: { ...cors(allow), 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-altas-model': model } });
    // Chat and calls answer straight away (no hidden thinking, which used to eat the whole reply budget);
    // homework (think) lets the model reason first, hidden, with extra room for it.
    const askQwen = async () => {
      let r = await ask(QWEN, { reasoning_effort: q.think ? 'default' : 'none', reasoning_format: 'hidden' });
      if (r.status === 400) r = await ask(QWEN, { reasoning_format: 'hidden' });
      if (r.status === 400) r = await ask(QWEN, {});
      return r;
    };
    const askOss = async m => { const r = await ask(m, { reasoning_effort: q.think ? 'medium' : 'low', include_reasoning: false }); return r.status === 400 ? ask(m, {}) : r; };
    // Google's Gemma 4 26B on Cloudflare's own Workers AI (free daily allowance of its own, resets 00:00 UTC). Needs the binding named AI.
    const askGemma = async () => {
      if (!env.AI) return { err: 'no-ai-binding' };
      // Gemma 4 can think first, and its thinking counts against max_tokens: ask it not to, and leave room in case it still does
      const g0 = { messages, max_tokens: base.max_completion_tokens + 1500, temperature: base.temperature };
      const pick = res => String((res && (res.response ?? (res.choices && res.choices[0] && res.choices[0].message && res.choices[0].message.content))) || '')
        .replace(/<\|?channel\|?>thought[\s\S]*?<\|?channel\|?>/g, '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
      let res, last = '';
      for (const extra of [{ chat_template_kwargs: { enable_thinking: !!q.think }, reasoning_effort: q.think ? 'medium' : 'low' }, { chat_template_kwargs: { enable_thinking: !!q.think } }, {}]) {
        try { res = await env.AI.run(GEMMA, { ...g0, ...extra }); } catch (e) { last = String(e && e.message || e).slice(0, 200); if (/daily|allocation|neuron|4006/i.test(last)) break; continue; }
        const text = pick(res);
        if (text) return { text };
        const c = res && res.choices && res.choices[0];
        last = 'empty ' + JSON.stringify({ fin: c && c.finish_reason, keys: Object.keys((c && c.message) || res || {}), usage: res && res.usage }).slice(0, 220);
        break;
      }
      return { err: last || 'empty' };
    };
    const gemmaFail = g => /daily|allocation|neuron|limit|quota|4006/i.test(g.err)
      ? out(allow, 429, { error: 'quota', retry: Math.ceil((86400e3 - Date.now() % 86400e3) / 1000), brain, detail: 'gemma per day: ' + g.err })
      : out(allow, 502, { error: 'upstream', brain, detail: 'gemma: ' + g.err });
    // Questions about facts, places, people or news: let GPT-OSS search the web itself (Groq's built-in browser search),
    // then answer from what it found. If search is refused or fails, carry on with a normal answer below.
    const searchers = brain === 'a4' ? [BIG] : brain === 'a3' ? [SMALL] : brain === 'a2' ? [] : [env.SEARCH_MODEL || BIG, SMALL];
    if (q.search) {
      try {
        for (const sm of searchers) {
          const rs = await ask(sm, { stream: false, tools: [{ type: 'browser_search' }], tool_choice: 'auto', reasoning_effort: 'low', include_reasoning: false, max_completion_tokens: 2500 });
          if (!rs.ok) continue;
          const j = await rs.json();
          const m = j.choices && j.choices[0] && j.choices[0].message || {};
          const text = String(m.content || '').trim();
          if (!text) continue;
          const srcs = [];
          for (const t of (m.executed_tools || [])) for (const x of ((t.search_results && t.search_results.results) || [])) if (x.url && srcs.length < 6) srcs.push({ t: String(x.title || x.url).slice(0, 120), u: x.url });
          return sseOne(text, sm + '+search', { altas_sources: srcs });
        }
      } catch (_) {}
    }
    let used, r;
    if (brain === 'a2') { const g = await askGemma(); return g.text ? sseOne(g.text, GEMMA) : gemmaFail(g); }
    if (brain) { used = brain === 'a5' ? QWEN : brain === 'a4' ? BIG : SMALL; r = brain === 'a5' ? await askQwen() : await askOss(used); }
    else { // older pages: try each in turn (each has its own separate daily free quota)
      used = QWEN; r = await askQwen();
      if (!r.ok) { used = BIG; r = await askOss(used); }
      if (!r.ok) { used = SMALL; r = await askOss(used); }
      if (!r.ok && env.AI) { const g = await askGemma(); if (g.text) return sseOne(g.text, GEMMA); }
    }
    if (!r.ok) return out(allow, r.status === 429 ? 429 : 502, { error: r.status === 429 ? 'quota' : 'upstream', brain, status: r.status, detail: (await r.text()).slice(0, 300) });
    return new Response(r.body, { headers: { ...cors(allow), 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-altas-model': used } });
  }
};
