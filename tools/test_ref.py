# Invite code (Mã mời bạn bè) on the fake Firebase: python3 tools/test_ref.py <repo dir>
import sys, json, os
from playwright.sync_api import sync_playwright
d = sys.argv[1]
fake = open(os.path.join(d, 'tools', 'fakefb.js')).read()
cfg = 'window.NEXUS_FIREBASE_CONFIG={apiKey:"x",authDomain:"x",projectId:"x",appId:"x"};window.NEXUS_ADMIN_EMAILS=[];'
ok = True
def check(n, c, x=''):
    global ok; print(('PASS ' if c else 'FAIL ') + n, x); ok = ok and bool(c)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/opt/pw-browsers/chromium' if os.path.isfile('/opt/pw-browsers/chromium') else None)
    ctx = b.new_context(viewport={'width': 1280, 'height': 860})
    def serve(r):
        f = r.request.url.split('nexus.test/')[1].split('#')[0].split('?')[0] or 'index.html'
        if f == 'firebase-config.js': return r.fulfill(body=cfg, content_type='text/javascript')
        if not os.path.exists(d + '/' + f): return r.fulfill(status=404, body='')
        r.fulfill(path=d + '/' + f)
    ctx.route(lambda u: 'nexus.test' not in u, lambda r: r.abort())
    ctx.route('**/firebasejs/**', lambda r: r.fulfill(body=fake if 'app-compat' in r.request.url else '', content_type='text/javascript'))
    ctx.route('http://nexus.test/**', serve)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script('sessionStorage.setItem("fbstore",' + json.dumps(json.dumps({'refcodes/SAM123': {'uid': 'X'}, 'refcodes/TOM111': {'uid': 'Y', 'by': 'Z'}})) + ')')
    pg.goto('http://nexus.test/index.html#home'); pg.wait_for_timeout(800)
    pg.evaluate('NexusRef.open()'); pg.wait_for_timeout(200)
    check('signed out asks to sign in', pg.is_visible('.nref [data-r="login"]'))
    pg.evaluate('NexusRef.close()')
    pg.evaluate('NexusData.signInGoogle()'); pg.wait_for_timeout(500)
    pg.evaluate('NexusRef.open()'); pg.wait_for_timeout(500)
    code = pg.inner_text('.nref-code b')
    check('own code made from name', code.startswith('MINHK') and len(code) == 8, code)
    st = pg.evaluate('window.__FB')
    check('code stored', st.get('refcodes/' + code, {}).get('uid') == 'G1' and st.get('refowner/G1', {}).get('code') == code)
    pg.evaluate('NexusRef.close()'); pg.evaluate('NexusRef.open()'); pg.wait_for_timeout(400)
    check('same code next time', pg.inner_text('.nref-code b') == code)
    def use(c):
        pg.fill('#nrefIn', c); pg.click('.nref [data-r="use"]'); pg.wait_for_timeout(300)
        return pg.inner_text('#nrefErr') if pg.is_visible('#nrefErr') else ''
    check('own code refused', 'mã của bạn' in use(code))
    check('used code refused', 'đã có người dùng' in use('TOM111'))
    check('missing code refused', 'Không có mã' in use('ABC999'))
    check('bad code refused', 'Mã không đúng' in use('12'))
    use(' sam123 ')
    check('gift card shown', pg.is_visible('.nref-ok') and '80.000$' in pg.inner_text('.nref-ok') and '1.000 kim cương' in pg.inner_text('.nref-ok'))
    st = pg.evaluate('window.__FB')
    check('code marked used', st['refcodes/SAM123'].get('by') == 'G1' and st['refuse/G1']['code'] == 'SAM123')
    pg.evaluate('NexusRef.close()'); pg.evaluate('NexusRef.open()'); pg.wait_for_timeout(400)
    check('cannot enter a second code', not pg.is_visible('#nrefIn') and 'SAM123' in pg.inner_text('.nref-box'))
    check('city claim once', pg.evaluate("(async()=>[await NexusRef.claim('city'),await NexusRef.claim('city')])()") == [True, False])
    check('hoops claim once', pg.evaluate("(async()=>[await NexusRef.claim('hoops'),await NexusRef.claim('hoops')])()") == [True, False])
    pg.evaluate("NexusI18n.setLang('en')"); pg.wait_for_timeout(200)
    check('english', 'Invite code' in pg.inner_text('.nref-box'))
    pg.evaluate("NexusI18n.setLang('vi')")
    check('no page errors', not errs, errs)
    b.close()
print('ALL PASS' if ok else 'SOME FAILED'); sys.exit(0 if ok else 1)
