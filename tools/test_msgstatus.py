# Message status in CommsHub private chats: Đang gửi… / Đã gửi / Đã xem / Gửi không được (+ English). Run: python3 tools/test_msgstatus.py .
import sys, json, os
from playwright.sync_api import sync_playwright
d = sys.argv[1]
fake = open(os.path.join(d, 'tools', 'fakefb.js')).read()
cfg = 'window.NEXUS_FIREBASE_CONFIG={apiKey:"x",authDomain:"x",projectId:"x",appId:"x",databaseURL:"x"};window.NEXUS_VIDEO_UPLOAD=null;window.NEXUS_SCHOOL_EMAIL_DOMAIN="";'
R = 'dm_G1_OTHER'
store = {'rooms/' + R: {'type': 'dm', 'members': ['G1', 'OTHER'], 'owner': 'OTHER', 'name': '', 'names': {'G1': 'Minh Khoa', 'OTHER': 'Bạn Lan'}, 'last': 'Chào', 'lastBy': 'OTHER', 'lastAt': 1795520000000},
         'rooms/' + R + '/messages/a1': {'text': 'Chào Khoa', 'uid': 'OTHER', 'name': 'Bạn Lan', 'createdAt': 1795520000000},
         'profiles/OTHER': {'name': 'Bạn Lan', 'at': 1795520000000}}
ok = True
def check(n, c, x=''):
    global ok; print(('PASS ' if c else 'FAIL ') + n, x); ok = ok and bool(c)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME','/opt/pw-browsers/chromium'), args=['--no-sandbox'])
    ctx = b.new_context()
    def serve(r):
        f = r.request.url.split('nexus.test/')[1].split('#')[0].split('?')[0] or 'index.html'
        if f == 'firebase-config.js': return r.fulfill(body=cfg, content_type='text/javascript')
        r.fulfill(path=d + '/' + f)
    ctx.route('**/firebasejs/**', lambda r: r.fulfill(body=fake if 'app-compat' in r.request.url else '', content_type='text/javascript'))
    ctx.route('http://nexus.test/**', serve)
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script('localStorage.setItem("nexus-onb-v1","1");localStorage.setItem("nexus-xmas-hi","2026");localStorage.setItem("nexus-xmas-card","1");sessionStorage.setItem("fbstore",' + json.dumps(json.dumps(store)) + ')')
    pg.goto('http://nexus.test/index.html#sign-in'); pg.wait_for_timeout(800)
    pg.evaluate("document.querySelectorAll('.xm-hi,.onb').forEach(e=>e.remove());document.getElementById('siGoogle').click()"); pg.wait_for_timeout(500)
    pg.evaluate("location.hash='#commshub'"); pg.wait_for_timeout(400)
    pg.evaluate("document.querySelector('[data-room=\"%s\"]').click()" % R); pg.wait_for_timeout(400)
    st = lambda: pg.eval_on_selector_all('#msgs .mst', 'e=>e.map(x=>x.innerText)')
    seenMe = pg.evaluate("window.__RT['lz/m/seen_%s/G1']" % R)
    check('opening the chat marks it seen for the other person', bool(seenMe), seenMe)
    def send(t):
        pg.fill('#msgIn', t); pg.press('#msgIn', 'Enter'); pg.wait_for_timeout(350)
    send('Tin một')
    check('sent', st() == ['Đã gửi'], st())
    pg.evaluate("firebase.database().ref('lz/m/seen_%s/OTHER').set(Date.now())" % R); pg.wait_for_timeout(200)
    check('seen after the other person reads it', st() == ['Đã xem'], st())
    pg.evaluate("window.__FBhold=true"); send('Tin chậm')
    check('weak network shows sending', st() == ['Đang gửi…'], st())
    pg.evaluate("const n=Date.now;Date.now=()=>n()+30000"); pg.wait_for_timeout(3500)
    check('too slow shows failed with retry', st() == ['Gửi không đượcThử lại'] or st() == ['Gửi không được\nThử lại'] or (len(st())==1 and 'Gửi không được' in st()[0]), st())
    pg.evaluate("window.__FBflush()"); pg.wait_for_timeout(300)
    check('goes back to sent once it gets through', st() == ['Đã gửi'], st())
    pg.evaluate("window.__FBhold=false;window.__FBreject=true"); send('Tin lỗi')
    s = st(); check('rejected shows failed', len(s) == 1 and 'Gửi không được' in s[0], s)
    check('failed text stays in the chat, input is empty', 'Tin lỗi' in pg.inner_text('#msgs') and pg.input_value('#msgIn') == '')
    pg.evaluate("window.__FBreject=false"); pg.click('[data-retry]'); pg.wait_for_timeout(400)
    n = pg.evaluate("Object.entries(window.__FB).filter(([k,v])=>k.startsWith('rooms/%s/messages/')&&v.text==='Tin lỗi').length" % R)
    check('retry sends it once', n == 1 and st() == ['Đã gửi'], (n, st()))
    pg.evaluate("firebase.firestore().collection('rooms').doc('%s').collection('messages').doc('z9').set({text:'Ok nha',uid:'OTHER',name:'Bạn Lan',createdAt:Date.now()})" % R); pg.wait_for_timeout(300)
    check('my last message keeps its status under a reply', len(st()) == 1, st())
    pg.evaluate("window.NexusI18n.setLang('en')"); pg.wait_for_timeout(300)
    check('English', st() == ['Sent'], st())
    pg.evaluate("window.__FBhold=true"); send('slow'); pg.wait_for_timeout(200)
    check('English sending', 'Sending…' in st(), st())
    pg.evaluate("window.__FBhold=false;window.__FBflush();window.__FBreject=true"); send('bad'); pg.wait_for_timeout(200)
    check('English failed', any('Couldn’t send' in x and 'Retry' in x for x in st()), st())
    pg.screenshot(path='/tmp/mst.png')
    check('no page errors', not errs, errs)
    b.close()
print('ALL PASS' if ok else 'SOME FAILED')
