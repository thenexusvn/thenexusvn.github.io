"""Table 13: tiles, wallpaper, dirt and marks painted by code. Usage: python3 tools/t13/surfaces.py -> t13/t-tiles*.webp, t-paper*.webp, t-dirt.webp"""
import os,numpy as np
from PIL import Image,ImageDraw,ImageFilter
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','t13');N=1024
def tn(cells,seed,amp=.55): # noise that repeats at the edges
    r=np.random.RandomState(seed);o=np.zeros((N,N),'f4');a=1.
    for c in cells:
        g=r.rand(c,c);g=np.pad(g,2,mode='wrap');s=N//c if N%c==0 else None;im=Image.fromarray((g*255).astype('u1')).resize((N*(c+4)//c,)*2,Image.BICUBIC);p=N*2//c;x=np.asarray(im).astype('f4')/255;o+=a*x[p:p+N,p:p+N];a*=amp
    return(o-o.min())/(o.max()-o.min())
def nr(h,rough,k):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k;l=np.sqrt(gx*gx+gy*gy+1);return Image.fromarray((np.stack([-gx/l*.5+.5,gy/l*.5+.5,np.clip(rough,.04,1)],2)*255).astype('u1'))
def sv(a,n,q=84):(a if isinstance(a,Image.Image) else Image.fromarray(np.clip(a,0,255).astype('u1'))).save(os.path.join(OUT,'t-'+n+'.webp'),quality=q,method=6)
# ---- old glazed tiles, 8 x 8 on 1.2 m
n=8;c=N//n;r=np.random.RandomState(4);yy,xx=np.mgrid[0:N,0:N];ux=(xx%c)/c;uy=(yy%c)/c;d=np.minimum(np.minimum(ux,1-ux),np.minimum(uy,1-uy))*c;ed=np.clip((d-2.5)/4,0,1);tid=(yy//c)*n+xx//c
tone=r.normal(0,1,n*n)[tid];n1=tn([4,8,16,64],1);n2=tn([8,32,128],2);n3=tn([4,16,64,256],3)
miss=np.isin(tid,[19]);chip=(n3>.72)&(d<16)
crack=np.zeros((N,N),'f4');im=Image.new('L',(N,N));dr=ImageDraw.Draw(im)
for t in(6,27,44,53,58):
    x,y=(t%n)*c+r.randint(20,c-20),(t//n)*c;px,py=x,y
    for _ in range(9):qx,qy=px+r.randint(-22,22),py+c/9;dr.line([px,py,qx,qy],fill=255,width=2);px,py=qx,qy
crack=np.asarray(im.filter(ImageFilter.GaussianBlur(.7))).astype('f4')/255
base=np.array([205,204,190.])[None,None]*(1+.035*tone[...,None])*(1-.16*n1[...,None]);grout=np.array([62,54,44.])
col=base*ed[...,None]+grout*(1-ed[...,None]);sm=np.clip((n2-.55)*3,0,1)*.35*(1-np.clip(d/30,0,1))+.0
col=col*(1-sm[...,None])+np.array([88,66,38.])*sm[...,None];col[chip]=col[chip]*.35+np.array([120,104,84.])*.55;col[miss]=np.array([92,82,70.])*(.8+.4*n3[miss][:,None]);col*=(1-.75*crack[...,None])
h=ed*1.-crack*.5;h=np.where(chip,h*.45,h);h=np.where(miss,.05+.25*n3,h)+.03*n2;h=h+((r.rand(n*n)-.5)[tid]*(ux-.5)+(r.rand(n*n)-.5)[tid]*(uy-.5))*.35
ro=.16+.2*n1+.6*(1-ed);ro=np.where(chip|miss,.95,ro);sv(col,'tiles');nr(h,ro,3.2).save(os.path.join(OUT,'t-tiles-n.webp'),quality=88,method=6)
# ---- faded wallpaper
S=128;u=(xx%S)/S-.5;v=((yy+(xx//S%2)*S//2)%S)/S-.5;rad=np.hypot(u,v*.75);th=np.arctan2(v,u);fl=(rad<.15+.075*np.cos(6*th))|((np.abs(rad-.3-.035*np.cos(8*th))<.016));leaf=(np.abs(u)<.03)&(np.abs(v)>.33)
pat=np.asarray(Image.fromarray(((fl|leaf)*255).astype('u1')).filter(ImageFilter.GaussianBlur(1.1))).astype('f4')/255;st=.5+.5*np.sign(np.sin(xx/N*np.pi*2*8));a=np.array([112,58,46.]);b=np.array([150,104,62.])
col=a*(1-.1*st[...,None]);col=col*(1-pat[...,None]*.62)+b*pat[...,None]*.62;fade=tn([2,4,16,64],9)[...,None];col=col*(.68+.5*fade)+np.array([30,26,18.])*fade*.5;w=np.clip((n2-.6)*4,0,1)[...,None];col=col*(1-.45*w)+np.array([52,42,26.])*.45*w
h=pat*.25+.3*n3;sv(col,'paper');nr(h,.72+.2*n1,2.).save(os.path.join(OUT,'t-paper-n.webp'),quality=86,method=6)
# ---- dirt used all over: red = big stains, green = fine dirt, blue = running drips
dr1=np.zeros((N,N),'f4')
for i in range(130):
    x,y,L,wd=r.randint(N),r.randint(N),r.randint(90,620),r.uniform(1.5,9);k=np.clip(1-np.abs(((np.arange(N)-x+N/2)%N)-N/2)/wd,0,1);yv=((np.arange(N)-y)%N)/L;f=np.where(yv<1,(1-yv)**.7*np.clip(yv*12,0,1),0);dr1=np.maximum(dr1,np.outer(f,k)*r.uniform(.3,1))
dr1=np.asarray(Image.fromarray((dr1*255).astype('u1')).filter(ImageFilter.GaussianBlur(1.6))).astype('f4')*(.6+.6*n3)
sv(np.stack([np.clip((tn([2,4,8,32,128],21)-.36)*2.1,0,1)*255,tn([16,64,256],22)*255,dr1],2),'dirt',80)
print('ok')
