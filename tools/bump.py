"""Run before every publish: gives index.html (and dev/) a new build id and writes version.json,
so open pages show the full-screen "There's an update" card. It also adds the note to whatsnew.json,
which the home page shows under "What's new today" until the day ends (Vietnam time).
Usage: python3 tools/bump.py ["Vietnamese note"] ["English note"] [--chi-tiet "vi detail" "en detail"] [--anh whatsnew/pic.jpg] [--khong-moi]
--khong-moi: do not add this release to What's new (for small internal fixes)."""
import re,sys,time,json,os,datetime
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
a=sys.argv[1:];desc=('','');img='';skip=False
if '--chi-tiet' in a:i=a.index('--chi-tiet');desc=(a[i+1],a[i+2]);del a[i:i+3]
if '--anh' in a:i=a.index('--anh');img=a[i+1];del a[i:i+2]
if '--khong-moi' in a:skip=True;a.remove('--khong-moi')
b=time.strftime('%Y%m%d%H%M%S');note=a[0] if len(a)>0 else '';note_en=a[1] if len(a)>1 else ''
for p in ['index.html','dev/index.html']:
    f=os.path.join(root,p)
    if not os.path.exists(f):continue
    s=open(f).read();s=re.sub(r'<meta name="nexus-build" content="[^"]*">','<meta name="nexus-build" content="%s">'%b,s);open(f,'w').write(s)
open(os.path.join(root,'version.json'),'w').write(json.dumps({'build':b,'note':note,'note_en':note_en},ensure_ascii=False)+'\n')
if note and not skip:
    vn=datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(hours=7)
    f=os.path.join(root,'whatsnew.json')
    try:items=json.load(open(f))
    except Exception:items=[]
    keep=(vn-datetime.timedelta(days=2)).strftime('%Y-%m-%d')
    items=[x for x in items if x.get('d','')>=keep]
    it={'d':vn.strftime('%Y-%m-%d'),'tm':vn.strftime('%H:%M'),'vi':note,'en':note_en or note}
    if desc[0]:it['dvi'],it['den']=desc
    if img:it['img']='/'+img.lstrip('/')
    items.append(it)
    open(f,'w').write(json.dumps(items,ensure_ascii=False,indent=1)+'\n')
print(b)
