// Cloudflare Worker cho Nexus: tự kích hoạt gói khi tiền chuyển khoản về.
// SePay (sepay.vn) theo dõi tài khoản ngân hàng, có tiền vào là gọi webhook tới Worker này.
// Worker tìm mã đơn (NX + 6 ký tự) trong nội dung chuyển khoản, kiểm tra số tiền, rồi ghi gói vào Firestore bằng tài khoản bot.
// Biến bí mật đặt trong Settings > Variables and Secrets của Worker (không nằm trong code):
//   SEPAY_API_KEY  khoá API đặt khi tạo webhook bên SePay (kiểu xác thực "API Key")
//   BOT_EMAIL, BOT_PASSWORD  tài khoản Firebase email/mật khẩu dành riêng cho bot (UID của nó dán vào isBot() trong firestore.rules)
const FB_KEY = 'AIzaSyCzABiZ__kL-SoTBRSqm7E119AHHWiQfPk', PROJECT = 'nexus-4012e';
const DB = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
// giống ITEMS trong index.html: gói nào thì ghi gì vào entitlements
function grantOf(item) {
  if (item === 'all') return { all: true };
  if (item === 'rr_pack') return { rr: true };
  if (item === 'lz_pack') return { lz: true };
  if (item === 'sol_pack') return { sol: true };
  let m = /^(rr|lz)_d(\d+)$/.exec(item); if (m) return { [m[1] + 'Dia']: +m[2] };
  m = /^sol_c(\d+)$/.exec(item); if (m) return { solCash: +m[1] * 1000 };
  return null;
}
// giá thật (giống ITEMS và TIERS trong index.html): không tin giá ghi trong đơn
const TIERS = { 200: 19000, 500: 35000, 900: 55000, 1000: 70000, 2000: 109000 };
const PACKS = { all: 500000, rr_pack: 259000, lz_pack: 259000, sol_pack: 300000 };
const priceOf = item => PACKS[item] || TIERS[(/^(?:rr_d|lz_d|sol_c)(\d+)$/.exec(item) || [])[1]] || Infinity;
const json = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { 'Content-Type': 'application/json' } });
const val = v => v === true ? { booleanValue: true } : typeof v === 'number' ? { integerValue: String(Math.round(v)) } : { stringValue: String(v) };
const num = f => f ? +(f.integerValue ?? f.doubleValue ?? 0) : 0;
export default {
  async fetch(req, env) {
    if (req.method !== 'POST') return json({ ok: true, info: 'Nexus pay webhook' });
    const auth = req.headers.get('Authorization') || '';
    if (!env.SEPAY_API_KEY || auth !== 'Apikey ' + env.SEPAY_API_KEY) return json({ success: false, error: 'auth' }, 401);
    let t; try { t = await req.json(); } catch (_) { return json({ success: false, error: 'json' }, 400); }
    if (t.transferType && t.transferType !== 'in') return json({ success: true, skip: 'out' });
    const m = /NX[A-Z2-9]{6}/.exec(String((t.content || '') + ' ' + (t.code || '') + ' ' + (t.description || '')).toUpperCase());
    if (!m) return json({ success: true, skip: 'no code' });
    const code = m[0], paid = +t.transferAmount || 0;
    // đăng nhập bot
    const si = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + FB_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: env.BOT_EMAIL, password: env.BOT_PASSWORD, returnSecureToken: true }) });
    if (!si.ok) return json({ success: false, error: 'bot sign-in' }, 500);
    const H = { 'Authorization': 'Bearer ' + (await si.json()).idToken, 'Content-Type': 'application/json' };
    // tìm đơn theo mã
    const q = await fetch(DB + ':runQuery', { method: 'POST', headers: H, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'orders' }], where: { fieldFilter: { field: { fieldPath: 'code' }, op: 'EQUAL', value: { stringValue: code } } }, limit: 1 } }) });
    const rows = q.ok ? await q.json() : [];
    const doc = rows.find(r => r.document) && rows.find(r => r.document).document;
    if (!doc) return json({ success: true, skip: 'order not found', code });
    const F = doc.fields || {}, st = F.st && F.st.stringValue, item = F.item && F.item.stringValue, uid = F.uid && F.uid.stringValue, price = priceOf(item);
    if (st !== 'new') return json({ success: true, skip: 'already ' + st });
    if (paid < price) return json({ success: true, skip: 'amount too low', paid, price });
    const g = grantOf(item); if (!g || !uid) return json({ success: true, skip: 'bad item' });
    // cộng dồn vào entitlements
    const eName = `projects/${PROJECT}/databases/(default)/documents/entitlements/${uid}`;
    const er = await fetch(DB + '/entitlements/' + uid, { headers: H });
    const ef = er.ok ? ((await er.json()).fields || {}) : {};
    const fields = {}; for (const k in g) fields[k] = val(g[k] === true ? true : num(ef[k]) + g[k]);
    const writes = [
      { update: { name: eName, fields }, updateMask: { fieldPaths: Object.keys(fields) } },
      { update: { name: doc.name, fields: { st: { stringValue: 'done' }, paidRef: { stringValue: String(t.referenceCode || t.id || '').slice(0, 60) }, paidAmt: { integerValue: String(paid) } } }, updateMask: { fieldPaths: ['st', 'paidRef', 'paidAmt'] }, currentDocument: { updateTime: doc.updateTime }, updateTransforms: [{ fieldPath: 'doneAt', setToServerValue: 'REQUEST_TIME' }] }
    ];
    const c = await fetch(DB + ':commit', { method: 'POST', headers: H, body: JSON.stringify({ writes }) });
    if (!c.ok) return json({ success: false, error: 'commit ' + c.status }, 500);
    return json({ success: true, code, item });
  }
};
