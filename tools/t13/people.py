"""Table 13: builds the friends and the chef from the CC0 MakeHuman data in the npm package ara3d-data.
Usage: python3 tools/t13/people.py <folder of ara3d-data>/package/assets  [who]  -> writes t13/p-<who>.bin and t13/p-<who>-*.webp"""
import gzip,struct,json,sys,os,math
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
A=sys.argv[1].rstrip('/')+'/';OUT=sys.argv[3] if len(sys.argv)>3 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','t13');os.makedirs(OUT,exist_ok=True)
DT={'Uint32Array':'<u4','Float32Array':'<f4','Uint8Array':'u1','Uint16Array':'<u2'}
def pack(f):
    d=gzip.open(A+f).read();n=struct.unpack('<I',d[4:8])[0];h=json.loads(d[8:8+n])
    end=max(a['offset']+a['length']*np.dtype(DT[a['type']]).itemsize for a in h['arrays']);b=(8+n+3)//4*4
    if b+end>len(d):b=len(d)-end
    return h['meta'],{a['name']:np.frombuffer(d,DT[a['type']],a['length'],b+a['offset']) for a in h['arrays']}
BM,BA=pack('base.pack');P0=BA['positions'].reshape(-1,3).astype('f8');BF=BA['faceVerts'].reshape(-1,4);BU=BA['faceUVs'].reshape(-1,4);BUV=BA['uvs'].reshape(-1,2)
TM,TA=pack('targets.pack')
def target(n):
    o,c,s=TM['targets'][n];r=np.zeros_like(P0);i=np.cumsum(TA['idx'][o:o+c].astype('i8'));
    xyz=[]
    for k in'xyz':
        v=(TA[k+'lo'][o:o+c].astype('i4')|(TA[k+'hi'][o:o+c].astype('i4')<<8)).astype('u2').astype('i2');xyz.append(np.cumsum(v.astype('i8'))*s)# stored as steps from one vertex to the next
    r[i]=np.stack(xyz,1);return r
# ---------- skeleton: the 163 bones are folded into 25
KEEP={'root':'hips','spine04':'spine','spine02':'chest','neck01':'neck','head':'head'}
for s in'LR':
    KEEP.update({'clavicle.'+s:'cl'+s,'upperarm01.'+s:'ua'+s,'lowerarm01.'+s:'fa'+s,'wrist.'+s:'ha'+s,'finger1-1.'+s:'t1'+s,'finger1-2.'+s:'t2'+s,'finger3-1.'+s:'f1'+s,'finger3-2.'+s:'f2'+s,'upperleg01.'+s:'th'+s,'lowerleg01.'+s:'sh'+s,'foot.'+s:'ft'+s})
BONES=['hips','spine','chest','neck','head']+[b+s for s in'LR' for b in('cl','ua','fa','ha','t1','t2','f1','f2','th','sh','ft')]
PAR={'hips':None,'spine':'hips','chest':'spine','neck':'chest','head':'neck'}
for s in'LR':PAR.update({'cl'+s:'chest','ua'+s:'cl'+s,'fa'+s:'ua'+s,'ha'+s:'fa'+s,'t1'+s:'ha'+s,'t2'+s:'t1'+s,'f1'+s:'ha'+s,'f2'+s:'f1'+s,'th'+s:'hips','sh'+s:'th'+s,'ft'+s:'sh'+s})
par={b['name']:b['parent'] for b in BM['bones']};names=[b['name'] for b in BM['bones']]
def fold(n):
    for k in(2,4,5):
        for j in(1,2,3):
            for s in'LR':
                if n=='finger%d-%d.%s'%(k,j,s):return('f1' if j==1 else'f2')+s
    while n and n not in KEEP:n=par[n]
    return KEEP.get(n,'hips')
MAPB=np.array([BONES.index(fold(n)) for n in names])
W0=np.zeros((len(P0),len(BONES)));off=BA['wOff'].astype('i8');vi=np.repeat(np.arange(len(P0)),np.diff(off));np.add.at(W0,(vi,MAPB[BA['wBone']]),BA['wVal'])
W0/=np.maximum(W0.sum(1,keepdims=True),1e-9)
E='expression/units/'
def morphs(e,chef):
    t=lambda n,k=1:target(E+e+'/'+n)*k
    blink=t('eye-left-closure')+t('eye-right-closure')
    op=t('mouth-open',.9 if chef else .8)
    if chef:smile=t('mouth-corner-puller',1.55)+t('mouth-retraction',.7)+t('mouth-part-later',.5)+t('eye-left-opened-up',.9)+t('eye-right-opened-up',.9)+t('eyebrows-left-inner-up',-.4)+t('eyebrows-right-inner-up',-.4)
    else:smile=t('mouth-corner-puller',.8)+t('eye-left-slit',.3)+t('eye-right-slit',.3)
    fear=t('eyebrows-left-inner-up',1)+t('eyebrows-right-inner-up',1)+t('eye-left-opened-up',.9)+t('eye-right-opened-up',.9)+t('mouth-retraction',.45)+t('mouth-open',.25)
    return[blink,op,smile,fear]
def fit(meta,a,P):
    r=a['refs'].reshape(-1,3).astype('i8');w=a['weights'].reshape(-1,3).astype('f8');o=a['offsets'].reshape(-1,3).astype('f8').copy()
    for k,(i,j,d) in enumerate(meta['scale']):o[:,k]*=abs(P[i,k]-P[j,k])/d
    return(P[r]*w[:,:,None]).sum(1)+o,r,w
def tris(fs,fv,fu):
    s=np.concatenate([[0],np.cumsum(fs)]) if fs is not None else None;st=len(fv)//(len(fs));q=st
    v=fv.reshape(-1,q).astype('i8');u=fu.reshape(-1,q).astype('i8');T=[];U=[]
    for k in range(1,q-1):
        m=np.ones(len(v),bool) if q==3 else(fs>k+1)
        if k==2:m&=v[:,3]!=v[:,0]
        T.append(v[m][:,[0,k,k+1]]);U.append(u[m][:,[0,k,k+1]])
    return np.concatenate(T),np.concatenate(U)
def normals(P,T):
    n=np.zeros_like(P);f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    for k in range(3):np.add.at(n,T[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
BLOB=[];HDR={};POS=[0]
def put(a):
    b=a.tobytes();b+=b'\0'*(-len(b)%4);o=POS[0];BLOB.append(b);POS[0]+=len(b);return[o,a.size]
def emit(P,N,T,U,uv,W,M):
    """one material: unique (vertex,uv) pairs"""
    key=T.reshape(-1)*(10**6)+U.reshape(-1);un,inv=np.unique(key,return_inverse=True);v=un//10**6;t=un%10**6
    ws=np.argsort(-W[v],1)[:,:4];wv=np.take_along_axis(W[v],ws,1);wv/=np.maximum(wv.sum(1,keepdims=True),1e-9);wq=np.round(wv*255).astype(int);wq[:,0]+=255-wq.sum(1)
    q=lambda a:np.round(np.clip(a,-3.2,3.2)*1e4).astype('<i2')
    g={'n':len(v),'p':put(q(P[v]).reshape(-1)),'N':put(np.round(N[v]*127).astype('i1').reshape(-1)),'u':put(np.round(np.clip(uv[t],0,1)*65535).astype('<u2').reshape(-1)),'j':put(ws.astype('u1').reshape(-1)),'w':put(wq.astype('u1').reshape(-1)),'i':put(inv.reshape(-1).astype('<u2'))}
    if M is not None and max(np.abs(m[v]).max() for m in M)>1e-4:
        g['m']=[]
        for m in M:k=max(np.abs(m[v]).max(),1e-5)/127;g['m'].append(put(np.round(m[v]/k).astype('i1').reshape(-1))+[float('%.4g'%k)])
    assert len(v)<65536;return g
def tex(f):return Image.open(A+'textures/'+f)
def save(im,n,q=82):im.save(os.path.join(OUT,'p-'+n+'.webp'),quality=q,method=6)
def tint(im,col,amt=1.):
    a=np.asarray(im.convert('RGB')).astype('f4')/255;l=a@np.array([.3,.59,.11]);c=np.array(col)/255.;return Image.fromarray((np.clip(a*(1-amt)+l[...,None]*c*1.25*amt,0,1)*255).astype('u1'))
rng=np.random.RandomState(13)
def noise(h,w,cells,seed):
    r=np.random.RandomState(seed);o=np.zeros((h,w),'f4');a=.5
    for c in cells:o+=a*np.asarray(Image.fromarray((r.rand(c,c)*255).astype('u1')).resize((w,h),Image.BICUBIC)).astype('f4')/255;a*=.55
    return(o-o.min())/(o.max()-o.min())
def stains(im,amt,seed,col=(52,38,22)):
    a=np.asarray(im.convert('RGB')).astype('f4');h,w,_=a.shape;n=noise(h,w,[7,16,40,100],seed);k=np.clip((n-.56)*5,0,1)*amt;e=np.clip(1-np.abs(n-.6)*28,0,1)*.45*amt;k=np.clip(k*.75+e,0,1)[...,None]
    g=1-.32*noise(h,w,[5,20,60],seed+1)[...,None];return Image.fromarray(np.clip(a*g*(1-k)+np.array(col)*k,0,255).astype('u1'))
# ---------- the second chef: dried and fresh blood, painted in 3D so it runs down over every seam
def posmap(T,U,uv,p,n):
    """for every pixel of the picture: which point of the body is it"""
    X=np.zeros((n,n,3),'f4');M=np.zeros((n,n),bool)
    for t,u in zip(T,U):
        q=np.stack([uv[u,0]*n,(1-uv[u,1])*n],1);x0,y0=np.maximum(np.floor(q.min(0)).astype(int)-1,0);x1,y1=np.minimum(np.ceil(q.max(0)).astype(int)+2,n)
        if x1<=x0 or y1<=y0 or x1-x0>n*.9:continue
        a,b,c=q;d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-9:continue
        gx,gy=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5);w1=((gx-a[0])*(c[1]-a[1])-(c[0]-a[0])*(gy-a[1]))/d;w2=((b[0]-a[0])*(gy-a[1])-(gx-a[0])*(b[1]-a[1]))/d;w0=1-w1-w2
        e=2.2/max(1,np.sqrt(abs(d)));k=(w0>-e)&(w1>-e)&(w2>-e);v=w0[...,None]*p[t[0]]+w1[...,None]*p[t[1]]+w2[...,None]*p[t[2]];X[y0:y1,x0:x1][k]=v[k];M[y0:y1,x0:x1]|=k
    return X,M
def noise3(X,f,seed):
    """smooth noise in space; f = how fine along x,y,z (per metre)"""
    g=np.random.RandomState(seed).rand(32,32,32).astype('f4');q=X*np.array(f,'f4')+7.3;i=np.floor(q).astype(int);t=q-i;t=t*t*(3-2*t);o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):o=o+g[(i[...,0]+a)%32,(i[...,1]+b)%32,(i[...,2]+c)%32]*(t[...,0] if a else 1-t[...,0])*(t[...,1] if b else 1-t[...,1])*(t[...,2] if c else 1-t[...,2])
    return o
def soft(x,a,b):x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def bleed(X,base,seed):
    """0..1: base = where blood is likely (0..1). Splashes, long runs, small drops"""
    n=noise3(X,(9,9,9),seed)*.5+noise3(X,(26,26,26),seed+1)*.3+noise3(X,(90,90,90),seed+5)*.2;runs=noise3(X,(48,2.6,48),seed+2)*.7+noise3(X,(110,5,110),seed+3)*.3;dr=noise3(X,(75,60,75),seed+4)
    return np.maximum(np.maximum(soft(n+base*.66,.86,.91),soft(runs+base*.62,.98,1.06)),soft(dr+base*.2,.93,.96)*.9)
def blood(a,k,X,seed):
    """a = picture, k = how much blood; thick places are nearly black"""
    d=noise3(X,(14,14,14),seed+9)[...,None];fr=soft(noise3(X,(20,7,20),seed+12),.62,.74)[...,None];old=np.array([58,14,9.])*(1-d)+np.array([22,7,6.])*d;c=old*(1-fr)+np.array([98,6,6.])*fr;gr=(.8+.4*noise3(X,(160,160,160),seed+13))[...,None];return a*(1-k[...,None]*.93)+c*gr*k[...,None]*.93
# ---------- who
def body(s,e,age,mus,wei,h,prop=.6):
    r=target('macrodetails/%s-%s-%s'%(e,s,age))
    r=r+target('macrodetails/universal-%s-%s-%s-%s'%(s,age,mus,wei))
    k='macrodetails/proportions/%s-%s-%s-%s-idealproportions'%(s,age,mus,wei)
    if k in TM['targets']:r=r+target(k)*prop
    k='macrodetails/height/%s-%s-%s-%s-%sheight'%(s,age,mus,wei,'max' if h>0 else'min')
    if k in TM['targets']:r=r+target(k)*abs(h)
    return r
def extra(d):
    r=0
    for k,v in d.items():
        if k in TM['targets']:r=r+target(k)*v
        else:print('  no target',k)
    return r
WHO={
 'khoa':dict(s='male',e='asian',age='young',mus='averagemuscle',wei='averageweight',h=.25,skin='young_asian_male',hair='short01',eye='darkbrown',brow='eyebrow001',lash='eyelashes01',fit='male_casualsuit03',shoes='shoes01',cloth=lambda:tex('outfit_male_casualsuit03.jpg'),glasses=1),
 'my':dict(s='female',e='asian',age='young',mus='averagemuscle',wei='minweight',h=-.1,skin='young_asian_female',hair='long01',eye='brown',brow='eyebrow010',lash='eyelashes03',fit='female_casualsuit01',shoes='shoes06',cloth='my'),
 'tu':dict(s='male',e='asian',age='young',mus='maxmuscle',wei='averageweight',h=.1,skin='young_asian_male',hair='short02',eye='brownlight',brow='eyebrow007',lash='eyelashes01',fit='male_casualsuit05',shoes='shoes02',cloth=lambda:tex('outfit_male_casualsuit05.jpg')),
 'nam':dict(s='male',e='asian',age='young',mus='averagemuscle',wei='minweight',h=.15,skin='young_asian_male',hair='short04',eye='darkbrown',brow='eyebrow002',lash='eyelashes01',fit='male_casualsuit02',shoes='shoes06',cloth='nam'),
 'nu':dict(s='female',e='asian',age='young',mus='averagemuscle',wei='averageweight',h=.05,skin='young_asian_female',hair='ponytail01',eye='darkbrown',brow='eyebrow009',lash='eyelashes03',fit='female_casualsuit01',shoes='shoes02',cloth=lambda:tex('outfit_female_casualsuit01_racer.jpg')),
 'cop':dict(s='male',e='asian',age='old',mus='averagemuscle',wei='averageweight',h=.1,skin='middleage_asian_male',hair='short02',eye='darkbrown',brow='eyebrow002',lash='eyelashes01',fit='male_elegantsuit01',shoes='shoes03',cloth='cop'),
 'linh':dict(s='female',e='asian',age='young',mus='averagemuscle',wei='minweight',h=.2,skin='young_asian_female',hair='long01',eye='brown',brow='eyebrow010',lash='eyelashes03',fit='female_casualsuit01',shoes='shoes06',cloth='ma'),
 # only for the video on her phone (not shipped): python3 people.py <assets> va /tmp/out
 'va':dict(s='male',e='asian',age='young',mus='averagemuscle',wei='averageweight',h=.05,skin='young_asian_male',hair='short03',eye='brown',brow='eyebrow001',lash='eyelashes01',fit='male_casualsuit01',shoes='shoes01',cloth=lambda:tex('outfit_male_casualsuit01.jpg')),
 'vb':dict(s='female',e='asian',age='young',mus='averagemuscle',wei='averageweight',h=-.05,skin='young_asian_female',hair='ponytail01',eye='darkbrown',brow='eyebrow009',lash='eyelashes03',fit='female_casualsuit01',shoes='shoes02',cloth=lambda:tex('outfit_female_casualsuit01_racer.jpg')),
 'vc':dict(s='male',e='asian',age='young',mus='maxmuscle',wei='maxweight',h=.2,skin='young_asian_male',hair='afro01',eye='darkbrown',brow='eyebrow007',lash='eyelashes01',fit='male_casualsuit04',shoes='shoes02',cloth=lambda:tex('outfit_male_casualsuit04.jpg')),
 'ma':dict(s='female',e='asian',age='young',mus='averagemuscle',wei='minweight',h=.2,skin='young_asian_female',hair='long01',eye='ice',brow='eyebrow010',lash=None,fit='female_casualsuit01',shoes='shoes06',cloth='ma'),
 'chef2':dict(s='male',e='caucasian',age='old',mus='averagemuscle',wei='minweight',h=.62,skin='old_caucasian_male',hair=None,eye='grey',brow='eyebrow006',lash=None,fit='male_worksuit01',shoes='shoes03',cloth='chef2'),
 'chef':dict(s='male',e='caucasian',age='old',mus='maxmuscle',wei='maxweight',h=.32,skin='old_caucasian_male',hair=None,eye='ice',brow='eyebrow006',lash=None,fit='toigo_male_double-breasted_suit',shoes='shoes03',cloth='chef'),
}
def cloth(w,c):
    if callable(c):return c()
    if c=='my': # warm knit top, light jeans, logo painted over
        im=tex('outfit_female_casualsuit01.jpg').convert('RGB').resize((1024,1024),Image.LANCZOS);a=np.asarray(im).astype('f4');b=a.copy();y0=int(1024*.44)
        l=a@np.array([.3,.59,.11]);sh=l/ max(1,np.median(l[60:380,60:400]));sh=np.asarray(Image.fromarray((np.clip(sh,0,2)*100).astype('u1')).resize((256,256),Image.BOX).filter(ImageFilter.MedianFilter(25)).resize((1024,1024),Image.BICUBIC)).astype('f4')/100
        blue=(a[...,2]>a[...,0]*1.15)|(a[...,0]>a[...,2]*1.3);top=np.zeros((1024,1024),bool);top[:y0-6]=1;top[y0-6:,740:]=1;m=top&blue
        rib=1+.07*np.sin(np.arange(1024)*.9)[None,:];cr=np.array([176,92,84.]);sh=np.clip(sh,.82,1.12)
        b[m]=(cr[None,None]*(sh*rib)[...,None])[m];return Image.fromarray(np.clip(b,0,255).astype('u1'))
    if c=='nam':
        im=tex('outfit_male_casualsuit02.jpg').convert('RGB').resize((1024,1024),Image.LANCZOS);a=np.asarray(im).astype('f4');y0=int(1024*.44);l=a@np.array([.3,.59,.11]);sh=np.clip(l/np.median(l[60:380,40:220]),.85,1.1);b=a.copy();col=np.array([74,92,72.])*(1+.05*noise(1024,1024,[200,400],3))[...,None]*sh[...,None]
        b[:y0]=col[:y0];b[y0:,780:]=col[y0:,780:];return Image.fromarray(np.clip(b,0,255).astype('u1'))
    if c=='cop': # brown jacket, white shirt and tie
        a=np.asarray(tex('outfit_male_elegantsuit01.jpg').convert('RGB')).astype('f4');l=a.mean(2);b=a.copy();m=(l<75)&(np.ptp(a,2)<14);b[m]=(l[m]/42)[:,None]*np.array([88,72,56.]);return Image.fromarray(np.clip(b,0,255).astype('u1'))
    if c=='ma': # an old white nightdress, wet and dirty
        im=tex('outfit_female_casualsuit01.jpg').convert('RGB').resize((1024,1024),Image.LANCZOS);l=np.asarray(im.filter(ImageFilter.GaussianBlur(5))).astype('f4')@np.array([.3,.59,.11]);b=np.clip(l/np.median(l),.8,1.12)[...,None]*np.array([176,172,154.])
        return stains(Image.fromarray(np.clip(b,0,255).astype('u1')),1.1,17)
    if c=='chef2': # grey shirt, dark leather bib
        a=np.asarray(tex('outfit_male_worksuit01.jpg').convert('RGB').resize((1024,1024),Image.LANCZOS)).astype('f4');l=a@np.array([.3,.59,.11]);b=np.repeat((l/255)[...,None],3,2)*np.array([128,120,104.]);m=(a[...,2]>a[...,0]*1.12)|(l<110);b[m]=(np.clip(l[m]/125,.35,1.3))[:,None]*np.array([50,37,29.]);return Image.fromarray(np.clip(b,0,255).astype('u1'))
    if c=='chef':
        im=tex('outfit_toigo_male_double-breasted_suit_dye.jpg').convert('RGB');a=np.asarray(im).astype('f4');h=a.shape[0];b=np.clip(a*np.array([.86,.83,.75]),0,255);x=slice(int(h*.52),h);b[int(h*.36):,x]=a[int(h*.36):,x]*np.array([.22,.21,.2]);return stains(Image.fromarray(b.astype('u1')),.8,5)
for who,w in WHO.items():
    if who!=sys.argv[2] if len(sys.argv)>2 else who in('va','vb','vc'):continue
    BLOB.clear();POS[0]=0
    two=who=='chef2';chef=who=='chef' or two;P=P0+body(w['s'],w['e'],w['age'],w['mus'],w['wei'],w['h'])
    if two:P=P+extra({'head/head-fat-decr':1,'cheek/l-cheek-bones-incr':1,'cheek/r-cheek-bones-incr':1,'cheek/l-cheek-volume-decr':1,'cheek/r-cheek-volume-decr':1,'eyes/l-eye-push1-in':1,'eyes/r-eye-push1-in':1,'chin/chin-jaw-drop-incr':1,'chin/chin-height-incr':.5,'nose/nose-hump-incr':.8,'nose/nose-scale-depth-decr':.3,'head/head-scale-vert-incr':.35})
    elif chef:P=P+extra({'head/head-fat-decr':.6,'cheek/l-cheek-bones-incr':.7,'cheek/r-cheek-bones-incr':.7,'eyes/l-eye-push1-in':.6,'eyes/r-eye-push1-in':.6,'chin/chin-jaw-drop-incr':.4,'nose/nose-hump-incr':.5})
    ma=who=='ma'
    if ma:P=P+extra({'head/head-fat-decr':1,'cheek/l-cheek-bones-incr':.8,'cheek/r-cheek-bones-incr':.8,'cheek/l-cheek-volume-decr':1,'cheek/r-cheek-volume-decr':1,'chin/chin-jaw-drop-incr':1,'eyes/l-eye-scale-incr':.6,'eyes/r-eye-scale-incr':.6})
    if who=='tu':P=P+extra({'chin/chin-width-incr':.4,'nose/nose-scale-horiz-decr':.3})
    if who=='khoa':P=P+extra({'head/head-oval':.6,'nose/nose-scale-vert-incr':.2})
    if who=='nam':P=P+extra({'head/head-round':.4})
    if who=='linh':P=P+extra({'eyes/l-eye-scale-incr':.45,'eyes/r-eye-scale-incr':.45,'head/head-oval':.7,'nose/nose-scale-horiz-decr':.35,'chin/chin-width-decr':.4})
    if who=='vc':P=P+extra({'head/head-round':.6})
    if who in('my','nu'):P=P+extra({'eyes/l-eye-scale-incr':.25,'eyes/r-eye-scale-incr':.25})
    M=morphs(w['e'],chef);fm,fa=pack('proxies/outfit_%s.pack'%w['fit']);sm,sa=pack('proxies/shoes_%s.pack'%w['shoes'])
    body_v=np.unique(BF);gy=min(P[body_v,1].min(),fit(sm,sa,P)[0][:,1].min())
    J={}
    for n,b in KEEP.items():J[b]=P[BM['joints'][n+'____head']].mean(0)
    J['hips']=(P[BM['joints']['upperleg01.L____head']].mean(0)+P[BM['joints']['upperleg01.R____head']].mean(0))/2+np.array([0,.5,0])
    tail={'head':P[BM['joints']['head____tail']].mean(0)};eye=(P[BM['joints']['eye.L____head']].mean(0)+P[BM['joints']['eye.R____head']].mean(0))/2
    tr=lambda p:(p-np.array([0,gy,0]))*.1
    H={'j':{k:[round(float(x),4) for x in tr(v)] for k,v in J.items()},'eye':[round(float(x),4) for x in tr(eye)],'top':round(float(tr(P[body_v]).max(0)[1]),4),'g':{}}
    gone=np.zeros(len(P0),bool);
    for a in(fa,sa):gone[a['deleteVerts']]=1
    keepf=~gone[BF].any(1);bt,bu=BF[keepf],BU[keepf]
    T=np.concatenate([bt[:,[0,1,2]],bt[:,[0,2,3]]]).astype('i8');U=np.concatenate([bu[:,[0,1,2]],bu[:,[0,2,3]]]).astype('i8');ok=(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2]);T,U=T[ok],U[ok]
    FT=np.concatenate([BF[:,[0,1,2]],BF[:,[0,2,3]]]).astype('i8');N=normals(P,FT)
    # new skin atlas: only the head and the hands are kept, the head gets most of the room
    hw=W0[:,[BONES.index('head'),BONES.index('neck'),BONES.index('chest')]].sum(1);isH=hw[T].mean(1)>.5
    head_only=~np.isin(T,np.where(~isH)[0]).all(1)
    ec=(P[BM['joints']['eye.L____head']].mean(0)+P[BM['joints']['eye.R____head']].mean(0))/2;tg,ta=pack('proxies/teeth_teeth_base.pack');tp=fit(tg,ta,P)[0];MOUTH=(np.array([ec[0],tp[tp[:,2]>tp[:,2].max()-.15][:,1].mean(),tp[:,2].max()])-ec)*.1
    S=tex('skin_%s%s.jpg'%(w['skin'],'_bare' if chef else'')).convert('RGB');SW,SH=S.size;AT=Image.new('RGB',(1024,1024),(150,105,80))
    root=np.arange(len(BUV))
    while 1: # islands of the uv map
        m=root[U].min(1);n=root.copy()
        for k in range(3):np.minimum.at(n,U[:,k],m)
        n=n[n]
        if (n==root).all():break
        root=n
    IS=[]
    for c in np.unique(root[U]):
        m=(root[U]==c).any(1);ids=np.unique(U[m]);q=BUV[ids];head=isH[m].mean()>.5;big=np.ptp(q,0).max()*SW;k=1. if head and big>400 else(.62 if big>150 else .4)
        IS.append((m,ids,q.min(0),q.max(0),k))
    def layout(sc):
        x=y=sh=0;R=[]
        for i in sorted(range(len(IS)),key=lambda i:-(IS[i][3][1]-IS[i][2][1])*IS[i][4]):
            m,ids,lo,hi,k=IS[i];W=int((hi[0]-lo[0])*SW*k*sc)+1;Hh=int((hi[1]-lo[1])*SH*k*sc)+1
            if x+W+6>1024:x=0;y+=sh;sh=0
            if x+W+6>1024 or y+Hh+6>1024:return None
            R.append((i,x+3,y+3,W,Hh));x+=W+6;sh=max(sh,Hh+6)
        return R
    sc=1.2
    while layout(sc) is None:sc*=.97
    newuv=BUV.astype('f8').copy();NU=U
    for i,x,y,W,Hh in layout(sc):
        m,ids,lo,hi,k=IS[i];px=3/(k*sc);box=(lo[0]*SW-px,(1-hi[1])*SH-px,hi[0]*SW+px,(1-lo[1])*SH+px);AT.paste(S.crop(tuple(int(round(v)) for v in box)).resize((W+6,Hh+6),Image.LANCZOS),(x-3,y-3))
        q=BUV[ids];newuv[ids,0]=(x+(q[:,0]-lo[0])/max(hi[0]-lo[0],1e-6)*W)/1024;newuv[ids,1]=1-(y+(hi[1]-q[:,1])/max(hi[1]-lo[1],1e-6)*Hh)/1024
    print('  ',who,'islands',len(IS),'scale %.2f'%sc)
    # paint every texel the mesh does not use with plain skin
    mask=Image.new('L',(1024,1024));d=ImageDraw.Draw(mask)
    for t in NU:d.polygon([(newuv[k,0]*1024,(1-newuv[k,1])*1024) for k in t],fill=255)
    mask=mask.filter(ImageFilter.MaxFilter(9));at=np.asarray(AT).astype('f4');mk=np.asarray(mask)>0;avg=at[mk].mean(0);at[~mk]=avg
    if chef: # sick grey skin, dark wet eyes
        l=at@np.array([.3,.59,.11]);at=at*.45+l[...,None]*np.array([1.0,.97,.86])*.5;at*=(1-.18*noise(1024,1024,[9,30,90],8))[...,None]
        el=np.zeros((1024,1024),'f4')
        for s in'LR':
            c=P[BM['joints']['eye.%s____head'%s]].mean(0);d3=np.linalg.norm((P-c)*np.array([1,1.1,.6]),axis=1)
            kk=d3[T]<.42;X=(newuv[NU[kk],0]*1023).astype(int);Y=((1-newuv[NU[kk],1])*1023).astype(int);V=np.clip((.42-d3[T[kk]])/.2,0,1)
            for i in range(len(X)):e=el[max(0,Y[i]-7):Y[i]+8,max(0,X[i]-7):X[i]+8];np.maximum(e,V[i],out=e)
        el=np.asarray(Image.fromarray((el*255).astype('u1')).filter(ImageFilter.GaussianBlur(9))).astype('f4')/255;at=at*(1-el[...,None]*.72)+np.array([46,18,22])*el[...,None]*.6
    P1=tr(P)
    if ma: # drowned skin, black veins, black round the eyes, a mouth that is torn too wide
        X,_=posmap(T,NU,newuv,P1,1024);E=tr(eye);x=X[...,0]-E[0];y=X[...,1]-E[1];z=X[...,2]-E[2];ax=np.abs(x);front=soft(z,-.075,-.03)
        l=at@np.array([.3,.59,.11]);l=l*.8+np.median(l[mk])*.2;at=l[...,None]*np.array([.97,1.,.95])*1.0;at*=(.72+.32*noise3(X,(14,14,14),31)+.14*noise3(X,(130,130,130),32))[...,None]
        v=noise3(X,(46,24,46),40)*.6+noise3(X,(120,80,120),42)*.4;vein=np.clip(1-np.abs(v-.5)*34,0,1)*soft(noise3(X,(13,13,13),43),.45,.7)*.42;at*=(1-vein[...,None]*np.array([.62,.55,.48]))
        eb=(np.exp(-((ax-.032)/.017)**2-((y+.001)/.0135)**2)*1.1+.45*np.exp(-((ax-.033)/.03)**2-((y+.006)/.026)**2)*(.6+.7*noise3(X,(70,70,70),47)))*front;run=np.exp(-((ax-.033)/.006)**2)*soft(-y,.0,.02)*(1-soft(-y,.05,.11))*soft(noise3(X,(140,6,140),44),.3,.6)*front;dk=np.maximum(np.clip(eb,0,1)*.97,run*.72)
        mo=MOUTH[1];cy=mo+np.clip(ax-.02,0,.06)*.5;mth=np.exp(-((y-cy)/.0055)**2)*(1-soft(ax,.05,.062))*front;sm2=np.exp(-((ax)/.045)**4-((y-mo+.004)/.02)**2)*front*(.1+.75*soft(noise3(X,(60,45,60),45),.3,.75));crack=mth*0
        dk=np.maximum.reduce([dk,mth*.97,sm2,crack]);at=at*(1-dk[...,None])+np.array([7,5,7])*dk[...,None];arm=soft(np.abs(X[...,0]),.45,.75);at*=(1-arm[...,None]*.55*np.array([.9,1,1]))
    if two: # grey dead skin, a torn mouth sewn up to the ears, blood from the mouth, red arms
        X,_=posmap(T,NU,newuv,P1,1024);E=tr(eye);x=X[...,0]-E[0];y=X[...,1]-E[1];z=X[...,2]-E[2];front=soft(z,-.075,-.03);headp=soft(y,-.17,-.13)
        l=at@np.array([.3,.59,.11]);at=at*.35+l[...,None]*np.array([.86,.87,.78])*.5;v=noise3(X,(22,13,22),70)*.75+noise3(X,(80,60,80),72)*.25;vein=np.clip(1-np.abs(v-.5)*30,0,1)*soft(noise3(X,(11,11,11),73),.5,.68)*.45;at*=(1-vein[...,None]*np.array([.75,.6,.35]));blot=soft(noise3(X,(16,16,16),74),.5,.75)[...,None];at=at*(1-blot*.4)+np.array([92,74,66.])*blot*.4;at*=(.55+.42*noise3(X,(12,12,12),71)+.24*noise3(X,(150,150,150),75))[...,None]
        ax=np.abs(x);mo=E[1]+MOUTH[1];cy=MOUTH[1]+np.clip(ax-.022,0,.06)*.62;cut=np.exp(-((y-cy)/.0032)**2)*soft(ax,.018,.026)*(1-soft(ax,.066,.072))*front;sore=np.exp(-((y-cy)/.011)**2)*soft(ax,.012,.026)*(1-soft(ax,.07,.082))*front
        st=np.zeros_like(cut)
        for q in np.arange(.029,.068,.0078):st=np.maximum(st,np.exp(-((ax-q-(y-cy)*.25)/.0011)**2)*(np.abs(y-cy)<.0085)*front)
        at=at*(1-sore[...,None]*.7)+np.array([92,22,20.])*sore[...,None]*.7;at=at*(1-cut[...,None])+np.array([26,2,3.])*cut[...,None];at=at*(1-st[...,None]*.95)+np.array([12,9,8.])*st[...,None]*.95
        scar=np.exp(-((x+.03-(y-.03)*.35)/.0022)**2)*soft(y,-.035,-.02)*(1-soft(y,.075,.09))*front;at=at*(1-scar[...,None]*.85)+np.array([84,16,16.])*scar[...,None]*.85
        eb=np.exp(-((ax-.032)/.017)**2-((y+.002)/.015)**2)*front;at=at*(1-eb[...,None]*.7)+np.array([22,4,7.])*eb[...,None]*.7
        base=np.maximum.reduce([np.exp(-(x/.04)**2)*soft(-y,.05,.09)*front*.84,np.exp(-((ax-.034)/.008)**2)*soft(-y,.012,.03)*(1-soft(-y,.09,.12))*front*.62,soft(y,.09,.14)*.42,(1-headp)*.3*(np.abs(X[...,0])<.3),soft(np.abs(X[...,0]),.4,.72)*.95])
        at=blood(at,bleed(X,base,80),X,80);print('   mouth',MOUTH)
    save(Image.fromarray(np.clip(at,0,255).astype('u1')),who+'-skin',84)
    MM=[m*.1 for m in M];hb=W0[:,BONES.index('head')]+W0[:,BONES.index('neck')]
    # head faces first, so the player's own head can be left out of the picture
    hd=hb[T].mean(1)>.5;order=np.concatenate([np.where(~hd)[0],np.where(hd)[0]]);H['g']['skin']=emit(P1,N,T[order],NU[order],newuv,W0,MM);H['g']['skin']['body']=int((~hd).sum()*3)
    def prox(name,f,key,img=None,morph=False,size=512,q=80,cut=None):
        m,a=pack('proxies/'+f) if isinstance(f,str) else f;p,r,ww=fit(m,a,P);T,U=tris(a['faceSizes'],a['faceVerts'],a['faceUVs']);T,U=(T,U) if cut is None else (lambda k:(T[k],U[k]))(p[T].mean(1)[:,2]>p[:,2].max()-cut);Wp=(W0[r]*ww[:,:,None]).sum(1);Wp=np.maximum(Wp,0);Wp/=np.maximum(Wp.sum(1,keepdims=True),1e-9)
        mm=[(k[r]*ww[:,:,None]).sum(1) for k in MM] if morph else None;p=tr(p);H['g'][key]=emit(p,normals(p,T),T,U,a['uvs'].reshape(-1,2),Wp,mm)
        if img is not None:save(img.resize((size,size),Image.LANCZOS),who+'-'+key,q)
        return m
    ci=cloth(w,w['cloth']).convert('RGB');rough=None
    if two: # the whole front has been splashed for years; wet blood shines (roughness goes to the blue channel below)
        cp=tr(fit(fm,fa,P)[0]);cT,cU=tris(fa['faceSizes'],fa['faceVerts'],fa['faceUVs']);X,_=posmap(cT,cU,fa['uvs'].reshape(-1,2),cp,1024);h0=X[...,1]
        base=soft(X[...,2],-.03,.08)*(.35+.6*np.exp(-((h0-1.12)/.3)**2))+.12+.25*(1-soft(h0,.05,.4));k=bleed(X,base,90);a=np.asarray(ci).astype('f4')*(.3+.55*noise3(X,(8,8,8),95)+.3*noise3(X,(45,30,45),96))[...,None]*np.array([1,.93,.8]);ci=Image.fromarray(np.clip(blood(a,k,X,90),0,255).astype('u1'));rough=k
    prox(who,(fm,fa),'cloth',ci,size=1024)
    nm=fm['material'].get('normal')
    if nm:x=np.asarray(tex(nm).convert('RGB').resize((512,512),Image.LANCZOS)).copy();x[...,2]=205 if rough is None else np.asarray(Image.fromarray((215-rough*95).astype('u1')).resize((512,512)));save(Image.fromarray(x),who+'-clothn',84) # red green = normal, blue = roughness
    else:save(Image.new('RGB',(16,16),(128,128,225)),who+'-clothn')
    prox(who,(sm,sa),'shoes',tex(sm['material']['diffuse']).convert('RGB'),size=256)
    if w['hair']:
        im=tex('hair_%s.png'%w['hair']).convert('RGBA');prox(who,'hair_%s.pack'%w['hair'],'hair',im,size=1024 if w['hair'] in('long01','ponytail01') else 512,q=78)
    ei=tex('eyes_%s.png'%w['eye']).convert('RGB')
    if ma:x=np.asarray(ei).astype('f4');ei=Image.fromarray(np.clip(x*.35+150,0,255).astype('u1')) # blind white eyes
    if two:x=np.asarray(ei).astype('f4');ei=Image.fromarray(np.clip(x*np.array([.95,.62,.5]),0,255).astype('u1'))
    prox(who,'eyes_low-poly.pack','eyes',ei,True,256,88)
    prox(who,'eyebrows_%s.pack'%w['brow'],'brow',tex('eyebrows_%s.png'%w['brow']).convert('RGBA'),True,256)
    if w['lash']:prox(who,'eyelashes_%s.pack'%w['lash'],'lash',tex('eyelashes_%s.png'%w['lash']).convert('RGBA'),True,256)
    ti=tex('teeth_teeth_base.png').convert('RGBA')
    if ma:x=np.asarray(ti).astype('f4').copy();x[...,:3]*=np.array([.4,.34,.24]);ti=Image.fromarray(x.astype('u1'))
    if chef:x=np.asarray(ti).astype('f4').copy();x[...,:3]*=np.array([.62,.3,.2] if two else[.78,.66,.42]);ti=Image.fromarray(x.astype('u1'))
    prox(who,'teeth_teeth_%s.pack'%('shape03' if chef or ma else'base'),'teeth',ti,True,256,cut=.22 if chef or ma else .13)
    H['glasses']=w.get('glasses',0);H.update(bones=BONES,par=[BONES.index(PAR[b]) if PAR[b] else -1 for b in BONES])
    j=json.dumps(H,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(os.path.join(OUT,'p-'+who+'.bin'),'wb').write(b'T13P'+struct.pack('<I',len(j))+j+b''.join(BLOB));print('  bin',8+len(j)+POS[0])
    print(who,'height',H['top'],{k:(g['n'],g['i'][1]//3) for k,g in H['g'].items()})
