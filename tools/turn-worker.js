// Cloudflare Worker cho Nexus: phát mật khẩu tạm (24 giờ) để gọi điện qua máy chủ TURN của Cloudflare.
// Khoá thật nằm trong Settings > Variables and Secrets của Worker (TURN_KEY_ID, TURN_KEY_API_TOKEN), không nằm trong code này.
const SITES = ['https://thenexusvn.github.io'];
export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const ok = SITES.includes(origin);
    const cors = { 'Access-Control-Allow-Origin': ok ? origin : SITES[0], 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (!ok) return new Response('forbidden', { status: 403, headers: cors });
    const r = await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/' + env.TURN_KEY_ID + '/credentials/generate-ice-servers', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + env.TURN_KEY_API_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl: 86400 })
    });
    if (!r.ok) return new Response('turn error ' + r.status, { status: 502, headers: cors });
    const j = await r.json();
    return new Response(JSON.stringify(j.iceServers || []), { headers: Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, cors) });
  }
};
