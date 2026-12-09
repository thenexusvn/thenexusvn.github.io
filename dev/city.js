/* Nexus City: open-world 3D sandbox for Nexus TheArena.
   Original city, characters and vehicles. Needs THREE r128 as a global.
   Exposes window.NexusCity2.create(opts). */
(function(){
'use strict';
const T=window.THREE;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)], hyp=Math.hypot;
const angD=(a,b)=>{let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;};
const lerpA=(a,b,k)=>a+angD(b,a)*k;
const fmt$=n=>'$'+Math.round(n).toLocaleString('vi-VN');
const L=(vi,en)=>(window.NexusI18n&&window.NexusI18n.lang==='en')?en:vi;const LL=L;
const TT=s=>(window.NexusI18n&&window.NexusI18n.t)?window.NexusI18n.t(s):s;
const lin=c=>new T.Color(c).convertSRGBToLinear();

/* ---------- city layout constants ---------- */
const CELL=64,N=14,HALF=N*CELL/2,RW=14,LANE=3.5,SW=4;
let HLV=0,IY=0,IHL,SEAOK=false;const HGROUND={},ROADX=[];
const road=i=>i*CELL-HALF;
const SAND0=HALF+RW/2,WATER=HALF+72;
const EXT={x0:-HALF-26,x1:WATER-3,z0:-HALF-26,z1:HALF+26};
/* west hills: terrain heights live in HGRID (built later); heightAt is 0 everywhere else */
EXT.z1=HALF+70;EXT.x1=WATER+18;
const HZ={x0:-800,x1:-456,z0:-110,z1:480};let HGRID=null;
const WL={x0:-1385,x1:-790,z0:-112,z1:440};
/* raised decks (harbour quay and piers) with their own floor height; hidden diamonds; the towns out in the country */
const PADS=[],DIAS=[],TOWNS=[];
/* the wilds north and west of the city: their own height grid; WA is the part the player may walk in */
const WZ={x0:-1500,x1:545,z0:-1700,z1:-110},WA={x0:-1300,x1:EXT.x1,z0:-1500,z1:-110},WILD={};let WGRID=null;
/* the airport sits on reclaimed land off the south beach; a causeway joins it to the city */
const AP={x0:-620,x1:660,z0:640,z1:1010,y:.35},CW={x0:-10.4,x1:10.4,z0:EXT.z1-14,z1:AP.z0+2},AREAS=[EXT,HZ,WA,AP,CW,WL];
function inAirport(x,z){return(x>AP.x0&&x<AP.x1&&z>AP.z0&&z<AP.z1)||(x>CW.x0&&x<CW.x1&&z>CW.z0&&z<CW.z1);}
function inHZ(x,z){return x<HZ.x1&&x>HZ.x0&&z>HZ.z0&&z<HZ.z1;}
function inWild(x,z){return x>WZ.x0&&x<WZ.x1&&z>WZ.z0&&z<WZ.z1&&!(x>EXT.x0&&z>EXT.z0);}
function inHills(x,z){return inHZ(x,z)||inWild(x,z);}
function onDock(x,z){const d=WILD.dock;return d&&x>d.x0&&x<d.x1&&z>d.z0&&z<d.z1;}
function heightAt(x,z){for(let i=0;i<PADS.length;i++){const p=PADS[i];if(x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1)return p.y;}if(z>CW.z0&&inAirport(x,z))return AP.y;let G=null;if(inHZ(x,z))G=HGRID;else if(inWild(x,z)){G=WGRID;if(G&&onDock(x,z))return Math.max(WILD.dock.y,gridH(G,x,z));}return G?gridH(G,x,z):0;}
function gridH(G,x,z){const fx=(x-G.X0)/G.ST,fz=(z-G.Z0)/G.ST,ix=clamp(Math.floor(fx),0,G.NX-2),iz=clamp(Math.floor(fz),0,G.NZ-2),tx=fx-ix,tz=fz-iz,H=G.H,a=H[iz*G.NX+ix],b=H[iz*G.NX+ix+1],c=H[(iz+1)*G.NX+ix],d=H[(iz+1)*G.NX+ix+1];return(a*(1-tx)+b*tx)*(1-tz)+(c*(1-tx)+d*tx)*tz;}
const FLOOR=3.6,BAY=3.2,FT_W=4*BAY,FT_H=4*FLOOR;
// a river runs west to east through block row RIVER_J and out to the sea; every north-south road crosses it on a bridge
const RIVER_J=4,RZ0=road(RIVER_J)+RW/2,RZ1=road(RIVER_J+1)-RW/2,BIG_BRIDGE=7;
const SPECIAL={'8,7':'bank','3,6':'police','10,2':'hospital','4,10':'school','6,12':'stadium','10,11':'mall','5,2':'cars','2,11':'guns','7,9':'food','11,8':'gym','1,5':'garage','2,8':'gas','11,6':'gas'};
function district(i,j){
  if(j===RIVER_J)return'river';
  if(i===N-1)return'beach';
  const s=SPECIAL[i+','+j];if(s)return s;
  if((i===9&&j===9)||(i===1&&j===2)||(i===5&&j===12)||(i===12&&j===12)||(i===7&&j===0))return'park';
  if((i<=2&&j>=9)||(i>=11&&j<=2))return'res';
  if(i>=8&&j<=1)return'industrial';
  if(i>=6&&i<=10&&j>=6&&j<=10)return'downtown';
  if((i*7+j*3)%4===0)return'tube';
  return'mid';
}

/* ---------- geometry builder ---------- */
class GB{
  constructor(){this.p=[];this.n=[];this.u=[];this.i=[];}
  quad(a,b,c,d,n,uv){const o=this.p.length/3;for(const v of[a,b,c,d])this.p.push(v[0],v[1],v[2]);for(let k=0;k<4;k++)this.n.push(n[0],n[1],n[2]);for(const t of uv)this.u.push(t[0],t[1]);this.i.push(o,o+1,o+2,o,o+2,o+3);}
  tri(a,b,c,n,uv){const o=this.p.length/3;for(const v of[a,b,c])this.p.push(v[0],v[1],v[2]);for(let k=0;k<3;k++)this.n.push(n[0],n[1],n[2]);for(const t of uv)this.u.push(t[0],t[1]);this.i.push(o,o+1,o+2);}
  box(x0,x1,y0,y1,z0,z1,o){o=o||{};const uw=o.uw||FT_W,uh=o.uh||FT_H,uo=o.uo||0,V=y=>y/uh;
    const side=(a,b,c,d,n,len)=>this.quad(a,b,c,d,n,[[uo,V(y0)],[uo+len/uw,V(y0)],[uo+len/uw,V(y1)],[uo,V(y1)]]);
    side([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],x1-x0);
    side([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],x1-x0);
    side([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],z1-z0);
    side([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],z1-z0);
    const tb=o.top===undefined?this:o.top;
    if(tb){const s=o.ts||8;tb.quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],[[x0/s,-z1/s],[x1/s,-z1/s],[x1/s,-z0/s],[x0/s,-z0/s]]);}
  }
  flat(x0,x1,y,z0,z1,s){s=s||4;this.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],[0,1,0],[[x0/s,-z1/s],[x1/s,-z1/s],[x1/s,-z0/s],[x0/s,-z0/s]]);}
  geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2));g.setIndex(this.i);g.computeBoundingSphere();return g;}
}
function mergeGeos(list){const gb=new GB();for(const g0 of list){const g=g0.index?g0.toNonIndexed():g0;const p=g.attributes.position.array,n=g.attributes.normal.array,u=g.attributes.uv?g.attributes.uv.array:null;const o=gb.p.length/3,cnt=p.length/3;for(let k=0;k<p.length;k++)gb.p.push(p[k]);for(let k=0;k<n.length;k++)gb.n.push(n[k]);for(let k=0;k<cnt;k++){gb.u.push(u?u[k*2]:0,u?u[k*2+1]:0);gb.i.push(o+k);}}return gb.geo();}

const _v1=new T.Vector3(),_v2=new T.Vector3(),_q=new T.Quaternion(),_m4=new T.Matrix4();
/* rounded sidewalk slab: rounded-rectangle top plus curb sides */
const CRAD=3.2;
function inCut(b,x,z){const dx=Math.min(x-b.x0,b.x1-x),dz=Math.min(z-b.z0,b.z1-z);return dx<CRAD&&dz<CRAD&&hyp(CRAD-dx,CRAD-dz)>CRAD;}
function rslab(gb,x0,x1,z0,z1,y1,r){const pts=[],seg=5;for(const[cx,cz,a0]of[[x1-r,z1-r,0],[x0+r,z1-r,Math.PI/2],[x0+r,z0+r,Math.PI],[x1-r,z0+r,Math.PI*1.5]])for(let k=0;k<=seg;k++){const a=a0+k/seg*Math.PI/2;pts.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r]);}
  const mx=(x0+x1)/2,mz=(z0+z1)/2,U=(x,z)=>[x/4,-z/4];let u=0;
  for(let k=0;k<pts.length;k++){const a=pts[k],b=pts[(k+1)%pts.length];gb.tri([mx,y1,mz],[b[0],y1,b[1]],[a[0],y1,a[1]],[0,1,0],[U(mx,mz),U(b[0],b[1]),U(a[0],a[1])]);
    const dx=b[0]-a[0],dz=b[1]-a[1],l=hyp(dx,dz);if(l<1e-4)continue;const n=[dz/l,0,-dx/l];gb.quad([b[0],0,b[1]],[a[0],0,a[1]],[a[0],y1,a[1]],[b[0],y1,b[1]],n,[[(u+l)/4,0],[u/4,0],[u/4,y1/4],[(u+l)/4,y1/4]]);u+=l;}}
/* a straight flat strip between two points (park paths) */
function dpath(gb,ax,az,bx,bz,w,y){const dx=bx-ax,dz=bz-az,l=hyp(dx,dz),nx=-dz/l*w/2,nz=dx/l*w/2;const v=[[ax-nx,y,az-nz],[bx-nx,y,bz-nz],[bx+nx,y,bz+nz],[ax+nx,y,az+nz]];
  const cr=(v[1][0]-v[0][0])*(v[3][2]-v[0][2])-(v[1][2]-v[0][2])*(v[3][0]-v[0][0]);const q=cr<0?v:[v[0],v[3],v[2],v[1]];gb.quad(q[0],q[1],q[2],q[3],[0,1,0],q.map(p=>[p[0]/4,-p[2]/4]));}
let seed2=7771;const sr2=(a,b)=>{seed2=(seed2*16807)%2147483647;return a+((seed2-1)/2147483646)*(b-a);};
function buildVC(parts){let tot=0;const arr=[];for(const p of parts){const g=p.geo.index?p.geo.toNonIndexed():p.geo.clone();_m4.compose(_v1.set(...(p.pos||[0,0,0])),_q.identity(),_v2.set(...(p.scale||[1,1,1])));g.applyMatrix4(_m4);arr.push([g,lin(p.color||'#ffffff')]);tot+=g.attributes.position.count;}
  const pos=new Float32Array(tot*3),nor=new Float32Array(tot*3),col=new Float32Array(tot*3),uv=new Float32Array(tot*2);let o=0;
  for(const[g,c]of arr){const n=g.attributes.position.count;pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);if(g.attributes.uv)uv.set(g.attributes.uv.array,o*2);for(let i=0;i<n;i++){col[(o+i)*3]=c.r;col[(o+i)*3+1]=c.g;col[(o+i)*3+2]=c.b;}o+=n;g.dispose();}
  const G=new T.BufferGeometry();G.setAttribute('position',new T.BufferAttribute(pos,3));G.setAttribute('normal',new T.BufferAttribute(nor,3));G.setAttribute('color',new T.BufferAttribute(col,3));G.setAttribute('uv',new T.BufferAttribute(uv,2));G.computeBoundingSphere();return G;}
/* ---------- canvas textures ---------- */
let MAXANISO=0,GFX_T='mid';
function makeTex(w,h,draw,o){o=o||{};const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new T.CanvasTexture(c);if(o.repeat!==false)t.wrapS=t.wrapT=T.RepeatWrapping;if(o.srgb!==false)t.encoding=T.sRGBEncoding;t.anisotropy=o.aniso||(GFX_T==='ultra'?16:GFX_T==='low'?1:4);if(MAXANISO)t.anisotropy=Math.min(t.anisotropy,MAXANISO);return t;}
function speckle(g,w,h,base,n,a){g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){const d=Math.random()<.5;g.fillStyle=d?`rgba(0,0,0,${Math.random()*a})`:`rgba(255,255,255,${Math.random()*a})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2.5,1+Math.random()*2.5);}}

/* ======================================================================= */
function create(opt){
const view=opt.view,root=opt.hudRoot,MOBILE=!!opt.mobile;
/* graphics tier: low = Smooth, mid = Good, ultra = Ultra (old saves said 'high', which is Good now) */
const GFX=opt.gfx==='low'?'low':opt.gfx==='ultra'?'ultra':'mid';GFX_T=GFX;
// tiers: Smooth = lean (hard shadows, 1x resolution, no post FX, fewer people, shorter view); Good = balanced;
// Ultra = everything on: supersampled 1.5-2x resolution, 4096 soft shadows, AO, god rays, 16x texture filtering, sharper drawn textures, busier streets, longer view, never auto-downgraded
const DPR=window.devicePixelRatio||1;
const Q=MOBILE?{peds:16,traffic:16,shadows:true,pr:1,cull:130,tex:256}
  :GFX==='low'?{peds:22,traffic:20,shadows:true,pr:1,cull:140,tex:256}
  :GFX==='ultra'?{peds:46,traffic:44,shadows:true,pr:Math.min(2,Math.max(1.5,DPR)),cull:235,tex:1024}
  :{peds:34,traffic:34,shadows:true,pr:Math.min(DPR,1.25),cull:175,tex:512};
if(MOBILE)Q.shadows=false;

/* ---------- save ---------- */
const SAVE_KEY=opt.mode==='story'?'nexus-city2-story':'nexus-city2-save';
let save={money:500,char:'joseph',tutDone:false,bankCD:0,heists:0,hour:17,radio:0,outfit:'base',outfits:['base'],cap:false,capOwned:false,up:{str:0,hp:0,run:0},weapons:{},ammo:{pistol:0,smg:0,rifle:0},armor:0,garage:[],apt:false,lang:null};
try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s)Object.assign(save,s);else if(opt.mode==='story'){save.money=1500;save.tutDone=true;}}catch(_){}
save.up=Object.assign({str:0,hp:0,run:0},save.up);save.ammo=Object.assign({pistol:0,smg:0,rifle:0},save.ammo);save.weapons=save.weapons||{};save.garage=save.garage||[];save.outfits=save.outfits||['base'];
{const MIG={bike:'p_drift',hatch:'p_drift',sedan:'p_storm',minivan:'p_storm',taxi:'p_storm',van:'p_titan',suv:'p_titan',pickup:'p_raptor',jeep:'p_raptor',coupe:'p_shark',muscle:'p_classic',sports:'p_volt',limo:'p_royal',bus:'p_royal',super:'p_neon',hyper:'p_aero'};for(const o of save.garage)if(MIG[o.type]){o.type=MIG[o.type];o.tuned=false;}}
const maxHp=()=>100+50*(save.up.hp|0);
if(opt.char)save.char=opt.char;if(save.char==='minh'||!save.char)save.char='joseph';if(save.char==='vy')save.char='oscar';
function writeSave(){try{save.hour=Math.round(tod.hour*100)/100;}catch(_){}try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch(_){}if(opt.mode==='story'){if(opt.onStory)opt.onStory(save);}else if(opt.onSave)opt.onSave(save);}

/* ---------- renderer, scene, sky ---------- */
const renderer=new T.WebGLRenderer({antialias:!MOBILE,powerPreference:'high-performance'});
renderer.setPixelRatio(Q.pr);MAXANISO=renderer.capabilities.getMaxAnisotropy()||4;
renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
renderer.shadowMap.enabled=Q.shadows;renderer.shadowMap.type=GFX==='low'?T.PCFShadowMap:T.PCFSoftShadowMap;
view.appendChild(renderer.domElement);
const scene=new T.Scene();
scene.fog=new T.Fog(lin('#f3b48a'),90,MOBILE?Q.cull+150:Q.cull+300);
const camera=new T.PerspectiveCamera(60,1,.2,2800);
const sunDir=new T.Vector3(.78,.3,-.45).normalize();
// sky: gradient + sun/moon disc + drifting clouds + stars at night. Colours are display-space (no tone mapping), like before.
const skyMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:new T.Color('#283a7a')},mid:{value:new T.Color('#e58c8c')},hor:{value:new T.Color('#ffc48c')},low:{value:new T.Color('#c89a86')},sunDir:{value:sunDir},sunCol:{value:new T.Color(1,.72,.42)},sunI:{value:1},night:{value:0},cloudLit:{value:new T.Color('#fff0e0')},cloudDark:{value:new T.Color('#b08090')},ct:{value:0},cover:{value:0}},
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 top,mid,hor,low,sunDir,sunCol,cloudLit,cloudDark;uniform float sunI,night,ct,cover;varying vec3 vP;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){vec3 d=normalize(vP);float h=d.y;vec3 c=mix(hor,mid,smoothstep(0.,.2,h));c=mix(c,top,smoothstep(.2,.8,h));if(h<0.)c=mix(hor,low,smoothstep(0.,-.15,h));
vec3 sd=normalize(sunDir);float s=max(dot(d,sd),0.);c+=sunCol*pow(s,18.)*.55*sunI+vec3(1.,.93,.75)*pow(s,900.)*2.5*sunI;
float m=max(dot(d,-sd),0.);c+=vec3(.85,.9,1.)*smoothstep(.9994,.9997,m)*night*.9+vec3(.3,.35,.5)*pow(m,40.)*night*.25;
if(h>0.){vec3 sp=d*420.;float st=hs(floor(sp.xz+sp.y*3.1));c+=vec3(step(.9965,st))*night*smoothstep(.05,.3,h)*(.6+.4*sin(ct*3.+st*90.));
vec2 cp=d.xz/(h+.12)*1.6+vec2(ct*.012,ct*.004);float cl=fbm(cp);float a=smoothstep(.5,.78,cl)*smoothstep(0.,.12,h)*(1.-smoothstep(.65,1.,h));
a=smoothstep(.5-cover*.4,.78-cover*.34,cl)*smoothstep(0.,.12,h)*(1.-smoothstep(.65,1.,h)*(1.-cover));
vec3 cc=mix(cloudDark,cloudLit,clamp((cl-.5)*2.5+.35*s,0.,1.))*(1.-cover*.5);c=mix(c,cc,a*(.88+cover*.1));}
gl_FragColor=vec4(c,1.);}`});
const sky=new T.Mesh(new T.SphereGeometry(2400,32,16),skyMat);sky.renderOrder=-1;scene.add(sky);
let ENV=null;
try{const pm=new T.PMREMGenerator(renderer);const es=new T.Scene();es.add(new T.Mesh(new T.SphereGeometry(100,32,16),skyMat));ENV=pm.fromScene(es,.03).texture;pm.dispose();
  // some GPUs/drivers return a broken (black/NaN) PMREM; probe it before trusting it
  const rt=new T.WebGLRenderTarget(8,8),ts=new T.Scene();ts.environment=ENV;ts.add(new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.4})));
  const tc=new T.PerspectiveCamera(40,1,.1,10);tc.position.z=3;renderer.setRenderTarget(rt);renderer.render(ts,tc);const px=new Uint8Array(256);renderer.readRenderTargetPixels(rt,0,0,8,8,px);renderer.setRenderTarget(null);rt.dispose();
  let sum=0;for(let i=0;i<px.length;i+=4)sum+=px[i]+px[i+1]+px[i+2];if(!(sum>300))ENV=null;}catch(e){ENV=null;}
scene.environment=ENV;
const ENV_OK=!!ENV;
const hemi=new T.HemisphereLight(lin('#ffe0c6'),lin('#4b3c56'),.7);scene.add(hemi);
const sun=new T.DirectionalLight(lin('#ffcf9c'),2.4);
sun.castShadow=Q.shadows;sun.shadow.mapSize.set(GFX==='ultra'?4096:GFX==='low'?1024:2048,GFX==='ultra'?4096:GFX==='low'?1024:2048);
{const c=sun.shadow.camera;c.left=-80;c.right=80;c.top=80;c.bottom=-80;c.near=5;c.far=500;}
sun.shadow.bias=-.0004;sun.shadow.normalBias=.04;scene.add(sun);scene.add(sun.target);

/* ---------- materials ---------- */
const MC={};
function mat(c,r,m,ex){r=r===undefined?.8:r;m=m||0;const k=c+'|'+r+'|'+m+(ex?'x':'');if(!MC[k])MC[k]=new T.MeshStandardMaterial(Object.assign({color:lin(c),roughness:r,metalness:m},ex||{}));return MC[k];}
function emat(c,i){i=i===undefined?1:i;const k='e|'+c+'|'+i;if(!MC[k])MC[k]=new T.MeshStandardMaterial({color:lin('#202020'),emissive:lin(c),emissiveIntensity:i,roughness:.35});return MC[k];}
/* ---------- HDRI reflections: real sky photos (Poly Haven, CC0) reflected in car paint, glass, chrome and water.
   Three HDRIs (day, golden hour, night) are swapped by time of day; the general scene lighting is unchanged. ---------- */
const HDR={names:{day:'kloofendal_48d_partly_cloudy_puresky',gold:'venice_sunset',night:'satara_night'},tex:{},cur:'',mats:new Set(),t:0,on:!MOBILE&&GFX!=='low'};
function envProbe(E,min){try{const rt=new T.WebGLRenderTarget(8,8),ts=new T.Scene();ts.add(new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshStandardMaterial({color:0xffffff,metalness:1,roughness:.4,envMap:E})));
  const tc=new T.PerspectiveCamera(40,1,.1,10);tc.position.z=3;renderer.setRenderTarget(rt);renderer.render(ts,tc);const px=new Uint8Array(256);renderer.readRenderTargetPixels(rt,0,0,8,8,px);renderer.setRenderTarget(null);rt.dispose();let sum=0;for(let i=0;i<px.length;i+=4)sum+=px[i]+px[i+1]+px[i+2];return sum>(min||300);}catch(_){return false;}}
function hdrJs(src){return new Promise((res,rej)=>{if(T.RGBELoader)return res();const sc=document.createElement('script');sc.src=src;sc.onload=res;sc.onerror=rej;document.head.appendChild(sc);});}
async function hdrLoad(k){if(HDR.tex[k]!==undefined)return HDR.tex[k];HDR.tex[k]=null;
  try{await hdrJs('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/RGBELoader.js');
    const t=await new Promise((r,j)=>new T.RGBELoader().setDataType(T.UnsignedByteType).load('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/'+HDR.names[k]+'_1k.hdr',r,null,j));
    const pm=new T.PMREMGenerator(renderer);const e=pm.fromEquirectangular(t).texture;t.dispose();pm.dispose();const ok=envProbe(e,12);HDR.tex[k]=ok?e:false;if(!ok)console.warn('hdri probe failed',k);return HDR.tex[k];}catch(err){console.warn('hdri',err);HDR.tex[k]=false;return false;}}
function hdrReg(m){if(m)HDR.mats.add(m);const e=HDR.cur&&HDR.tex[HDR.cur];if(e&&m){m.envMap=e;m.needsUpdate=true;}return m;}
function hdrTick(dt){if(!HDR.on)return;HDR.t-=dt;if(HDR.t>0)return;HDR.t=1;const h=((tod.hour%24)+24)%24,k=h>=7.3&&h<17.2?'day':(h>=17.2&&h<19.9)||(h>=5&&h<7.3)?'gold':'night';
  const inten=k==='night'?.55:k==='gold'?1.15:1;for(const m of HDR.mats)m.envMapIntensity=(m.userData.envBase||1)*inten;
  if(k===HDR.cur)return;HDR.cur=k;hdrLoad(k).then(e=>{if(HDR.cur!==k)return;for(const m of HDR.mats){m.envMap=e||null;m.needsUpdate=true;}
    // the photo sky also lights the whole city (image-based lighting) and shows in wet asphalt
    if(e){scene.environment=e;if(ASPH){ASPH.envMap=e;ASPH.needsUpdate=true;}}else scene.environment=ENV;});}
const GLASS=new T.MeshStandardMaterial({color:lin(ENV_OK?'#0e141c':'#1d2733'),roughness:ENV_OK?.06:.12,metalness:ENV_OK?.9:.25,envMapIntensity:1.2});GLASS.userData.envBase=1.2;hdrReg(GLASS);
const S=Q.tex,C=S/4;
const TX={
  asphalt:makeTex(1024,1024,(g,w,h)=>{speckle(g,w,h,'#3b3a40',26000,.2);for(let i=0;i<5;i++){const x=Math.random()*w,y=Math.random()*h,pw=rnd(90,220),ph=rnd(60,160);g.fillStyle=`rgba(${Math.random()<.5?'20,20,24':'80,80,86'},.22)`;g.fillRect(x,y,pw,ph);g.strokeStyle='rgba(15,15,18,.5)';g.lineWidth=2.5;g.strokeRect(x,y,pw,ph);}g.fillStyle='rgba(0,0,0,.09)';for(let i=0;i<26;i++){g.beginPath();g.ellipse(Math.random()*w,Math.random()*h,20+Math.random()*70,8+Math.random()*34,Math.random()*3,0,7);g.fill();}for(let i=0;i<9;i++){const gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,'rgba(10,10,14,.35)');gr.addColorStop(1,'rgba(10,10,14,0)');g.save();g.translate(Math.random()*w,Math.random()*h);g.scale(rnd(14,38),rnd(8,20));g.fillStyle=gr;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();}g.strokeStyle='rgba(12,12,14,.6)';for(let i=0;i<22;i++){g.lineWidth=rnd(.8,2);g.beginPath();let x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);for(let k=0;k<rnd(4,9);k++){x+=rnd(-28,28);y+=rnd(-28,28);g.lineTo(x,y);}g.stroke();}}),
  walk:makeTex(512,512,(g,w,h)=>{speckle(g,w,h,'#bdb5a8',10000,.12);for(let i=0;i<26;i++){const x=Math.random()*w,y=Math.random()*h,r=6+Math.random()*26;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(60,50,40,.14)');gr.addColorStop(1,'rgba(60,50,40,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);}g.strokeStyle='rgba(50,45,40,.25)';g.lineWidth=1;for(let i=0;i<10;i++){let x=Math.random()*w,y=Math.random()*h;g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++){x+=rnd(-14,14);y+=rnd(-14,14);g.lineTo(x,y);}g.stroke();}g.strokeStyle='rgba(60,50,40,.28)';g.lineWidth=2;for(let x=0;x<=w;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}for(let y=0;y<=h;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}}),
  grass:makeTex(512,512,(g,w,h)=>{speckle(g,w,h,'#5a8c3c',16000,.2);for(let i=0;i<60;i++){const x=Math.random()*w,y=Math.random()*h,r=10+Math.random()*50;const gr=g.createRadialGradient(x,y,0,x,y,r);const d=Math.random()<.5;gr.addColorStop(0,d?'rgba(120,100,60,.16)':'rgba(30,70,20,.16)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);}g.strokeStyle='rgba(30,70,20,.35)';for(let i=0;i<1500;i++){const x=Math.random()*w,y=Math.random()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd(-2,2),y-rnd(3,7));g.stroke();}g.strokeStyle='rgba(30,70,20,.35)';for(let i=0;i<500;i++){const x=Math.random()*w,y=Math.random()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd(-2,2),y-rnd(3,7));g.stroke();}}),
  sand:makeTex(256,256,(g,w,h)=>speckle(g,w,h,'#e6cf9c',5000,.16)),
  gravel:makeTex(256,256,(g,w,h)=>speckle(g,w,h,'#6d6a66',6000,.25)),
  shingleRed:makeTex(256,256,(g,w,h)=>{g.fillStyle='#8a4b3a';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=16){for(let x=(y/16)%2?-16:0;x<w;x+=32){g.fillStyle=`rgb(${120+rnd(-14,14)|0},${62+rnd(-8,8)|0},${48+rnd(-6,6)|0})`;g.fillRect(x+1,y+1,30,14);}g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,y+14,w,2);}}),
  shingleGrey:makeTex(256,256,(g,w,h)=>{g.fillStyle='#4b4f58';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=16){for(let x=(y/16)%2?-16:0;x<w;x+=32){const v=70+rnd(-10,10)|0;g.fillStyle=`rgb(${v},${v+4},${v+12})`;g.fillRect(x+1,y+1,30,14);}g.fillStyle='rgba(0,0,0,.4)';g.fillRect(0,y+14,w,2);}}),
  foliage:makeTex(256,256,(g,w,h)=>{g.fillStyle='#8a8a8a';g.fillRect(0,0,w,h);for(let i=0;i<1400;i++){const x=Math.random()*w,y=Math.random()*h,r=2+Math.random()*6,v=110+Math.random()*120|0;g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.ellipse(x,y,r,r*.6,Math.random()*3,0,7);g.fill();}for(let i=0;i<500;i++){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(Math.random()*w,Math.random()*h,2,2);}}),
  needles:makeTex(256,256,(g,w,h)=>{g.fillStyle='#7c7c7c';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const x=Math.random()*w,y=Math.random()*h,v=90+Math.random()*130|0;g.strokeStyle=`rgb(${v},${v},${v})`;g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+rnd(-3,3),y+rnd(4,9));g.stroke();}for(let y=0;y<h;y+=32){g.fillStyle='rgba(0,0,0,.22)';g.fillRect(0,y,w,5);}}),
  leaf:makeTex(128,512,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#3e7a2e';g.lineWidth=5;g.beginPath();g.moveTo(w/2,h);g.lineTo(w/2,0);g.stroke();for(let y=20;y<h-10;y+=9){const l=(1-Math.abs(y/h-.45)*1.4)*w*.48;g.strokeStyle=`rgb(${50+rnd(0,25)|0},${110+rnd(0,40)|0},${40+rnd(0,20)|0})`;g.lineWidth=4;g.beginPath();g.moveTo(w/2,y);g.lineTo(w/2-l,y-26);g.moveTo(w/2,y);g.lineTo(w/2+l,y-26);g.stroke();}},{repeat:false})
};
TX.asphalt.repeat.set(1,1);
function shadeHex(hex,l){const c=new T.Color(hex),o={};c.getHSL(o);c.setHSL(o.h,o.s,clamp(o.l+l/100,0,1));return '#'+c.getHexString();}
function facade(style,p){
  const lit=[];for(let i=0;i<16;i++)lit.push(Math.random()<(style==='glass'?.25:style==='house'?.3:.2));
  const win={glass:[.04,.04,.92,.78],apt:[.22,.18,.56,.56],deco:[.08,.28,.84,.4],brick:[.25,.25,.5,.42],house:[.3,.28,.4,.42],stone:[.32,.12,.36,.66]}[style];
  const glassG=(g,x,y,w,h,a,b)=>{const gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,a);gr.addColorStop(1,b);g.fillStyle=gr;g.fillRect(x,y,w,h);};
  const map=makeTex(S,S,(g)=>{
    if(style==='glass'){g.fillStyle=p.frame;g.fillRect(0,0,S,S);}
    else if(style==='brick'){g.fillStyle='#7d4535';g.fillRect(0,0,S,S);const bh=S/48;for(let y=0;y<S;y+=bh){const off=(y/bh)%2?bh*1.5:0;for(let x=-off;x<S;x+=bh*3){g.fillStyle=`rgb(${118+rnd(-18,18)|0},${62+rnd(-10,10)|0},${48+rnd(-8,8)|0})`;g.fillRect(x+1,y+1,bh*3-2,bh-2);}}}
    else{speckle(g,S,S,p.wall,S*6,.07);}
    if(style==='house'){g.fillStyle='rgba(0,0,0,.07)';for(let y=0;y<S;y+=S/40)g.fillRect(0,y,S,1.5);}
    if(style==='stone'){g.strokeStyle='rgba(0,0,0,.12)';g.lineWidth=1.5;for(let y=0;y<S;y+=S/16){g.beginPath();g.moveTo(0,y);g.lineTo(S,y);g.stroke();}}
    for(let r=0;r<4;r++)for(let c=0;c<4;c++){
      const x=c*C,y=r*C,[wx,wy,ww,wh]=win,X=x+wx*C,Y=y+wy*C,W=ww*C,H=wh*C,L=lit[r*4+c];
      if(style==='glass'){glassG(g,X,Y,W,H,p.g1,p.g2);g.fillStyle='rgba(255,255,255,.09)';g.beginPath();g.moveTo(X+W*.1,Y+H);g.lineTo(X+W*.55,Y);g.lineTo(X+W*.75,Y);g.lineTo(X+W*.3,Y+H);g.fill();g.fillStyle=p.span;g.fillRect(x,y+C*.82,C,C*.18);g.fillStyle=p.frame;g.fillRect(X+W/2-1,Y,2,H);}
      else{
        if(style==='deco'){g.fillStyle=p.accent;g.fillRect(x,y+C*.84,C,C*.07);g.fillRect(x,y+C*.12,C,C*.03);}
        if(p.trim){g.fillStyle=p.trim;g.fillRect(X-C*.03,Y-C*.03,W+C*.06,H+C*.06);}
        glassG(g,X,Y,W,H,L?'#ffe2b0':'#9cc0d6',L?'#e7a35a':'#2c4558');
        if(!L&&Math.random()<.45){g.fillStyle=pick(['rgba(220,200,170,.65)','rgba(180,200,220,.6)','rgba(230,170,170,.6)']);g.fillRect(X,Y,W*.42,H);}
        g.fillStyle='rgba(0,0,0,.28)';if(style==='deco'||style==='brick'||style==='stone'){for(let k=1;k<4;k++)g.fillRect(X+W*k/4-1,Y,2,H);}else{g.fillRect(X+W/2-1,Y,2,H);g.fillRect(X,Y+H*.45,W,2);}
        if(style==='house'&&p.shutter){g.fillStyle=p.shutter;g.fillRect(X-C*.12,Y,C*.09,H);g.fillRect(X+W+C*.03,Y,C*.09,H);}
        if(p.trim){g.fillStyle=p.trim;g.fillRect(X-C*.05,Y+H,W+C*.1,C*.04);}
        if(style==='apt'&&r%2===0&&p.balcony){g.fillStyle='rgba(40,40,45,.75)';g.fillRect(x+C*.12,y+C*.8,C*.76,C*.03);for(let k=0;k<9;k++)g.fillRect(x+C*.12+k*C*.095,y+C*.8,2,C*.12);g.fillRect(x+C*.12,y+C*.92,C*.76,C*.02);}
      }
      if(L&&style==='glass'){g.fillStyle='rgba(255,210,140,.32)';g.fillRect(X,Y,W,H);}
    }
    if(style!=='glass'){for(let r=0;r<4;r++)for(let c=0;c<4;c++){const[wx,wy,ww,wh]=win,X=c*C+wx*C,Y=r*C+wy*C+wh*C,W=ww*C;for(let k=0;k<5;k++){const sx=X+Math.random()*W,len=C*(.15+Math.random()*.5);const gr=g.createLinearGradient(0,Y,0,Y+len);gr.addColorStop(0,'rgba(40,32,24,.22)');gr.addColorStop(1,'rgba(40,32,24,0)');g.fillStyle=gr;g.fillRect(sx,Y,1+Math.random()*2.5,len);}}
      for(let i=0;i<40;i++){const x=Math.random()*S,y=Math.random()*S,r=8+Math.random()*40;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(30,25,20,.06)');gr.addColorStop(1,'rgba(30,25,20,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}}
    else{for(let i=0;i<30;i++){g.fillStyle=`rgba(255,255,255,${Math.random()*.05})`;g.fillRect(Math.random()*S,Math.random()*S,Math.random()*S*.4,1);}}
  },{aniso:16});
  const emi=makeTex(S,S,(g)=>{g.fillStyle='#000';g.fillRect(0,0,S,S);for(let r=0;r<4;r++)for(let c=0;c<4;c++)if(lit[r*4+c]){const[wx,wy,ww,wh]=win,X=c*C+wx*C,Y=r*C+wy*C,W=ww*C,H=wh*C;const tint=pick(style==='glass'?['#a88050','#8a7450','#7f8ea8','#b08a58']:['#ffbf70','#ffd394','#ffe2b5','#f4a95c','#bcd6ff','#ffc98a']),k=rnd(.55,1);const gr=g.createLinearGradient(0,Y,0,Y+H);gr.addColorStop(0,tint);gr.addColorStop(1,shadeHex(tint,-38*k));g.globalAlpha=k;g.fillStyle=gr;g.fillRect(X,Y,W,H);const v=Math.random();g.fillStyle='rgba(0,0,0,.55)';if(v<.25){for(let y=Y+H*.06;y<Y+H*.6;y+=H*.09)g.fillRect(X,y,W,H*.035);}else if(v<.5){g.fillRect(X,Y,W*rnd(.2,.38),H);g.fillRect(X+W*rnd(.62,.8),Y,W,H);}else if(v<.62){g.fillRect(X+W*.3,Y+H*.45,W*.22,H*.55);g.beginPath();g.arc(X+W*.41,Y+H*.38,W*.08,0,7);g.fill();}g.globalAlpha=1;}});
  const fm=new T.MeshStandardMaterial({map,emissiveMap:emi,emissive:new T.Color(1,1,1),emissiveIntensity:style==='glass'?.5:.75,roughness:style==='glass'?(ENV_OK?.18:.4):.85,metalness:style==='glass'&&ENV_OK?.55:0,envMapIntensity:style==='glass'?1:.4});
  fm.userData.style=style;fm.userData.wall=p.wall||(style==='brick'?'#7d4535':p.frame);fm.userData.trim=p.trim;fm.userData.frame=p.frame;fm.userData.baseE=fm.emissiveIntensity;fm.userData.baseEnv=fm.envMapIntensity;NIGHTM.push(fm);return fm;
}
const NIGHTM=[];
const FAC={
  glassBlue:facade('glass',{frame:'#2a3340',span:'#1d242e',g1:'#a9c6dc',g2:'#2c4a66'}),
  glassTeal:facade('glass',{frame:'#22333a',span:'#16262b',g1:'#a6e0dc',g2:'#1f5a62'}),
  glassBronze:facade('glass',{frame:'#3a3028',span:'#2a221c',g1:'#e8c9a0',g2:'#5a4430'}),
  glassSilver:facade('glass',{frame:'#6a7078',span:'#4a5058',g1:'#dfe8ef',g2:'#62707e'}),
  aptPink:facade('apt',{wall:'#d8a596',trim:'#ece4d8',balcony:1}),
  aptMint:facade('apt',{wall:'#9fb5a4',trim:'#e6e8e0',balcony:1}),
  aptPeach:facade('apt',{wall:'#d9b48e',trim:'#efe4d2'}),
  aptCream:facade('apt',{wall:'#d6ccb6',trim:'#ede8de',balcony:1}),
  aptLav:facade('apt',{wall:'#aea6bd',trim:'#e9e6ee'}),
  decoPink:facade('deco',{wall:'#d9aab0',accent:'#3a8f8a'}),
  decoTeal:facade('deco',{wall:'#93bdb5',accent:'#c06a78'}),
  decoYellow:facade('deco',{wall:'#dcc58e',accent:'#3f6f9e'}),
  decoWhite:facade('deco',{wall:'#ddd8cc',accent:'#c8704f'}),
  brick:facade('brick',{trim:'#2a2a2a'}),
  houseWhite:facade('house',{wall:'#e0dbd0',trim:'#f0ede6',shutter:'#3d5a80'}),
  houseBlue:facade('house',{wall:'#8faabf',trim:'#ecebe6',shutter:'#2b3a55'}),
  houseYellow:facade('house',{wall:'#d8c38a',trim:'#efe9dc',shutter:'#6b4a2b'}),
  houseSage:facade('house',{wall:'#a4b39a',trim:'#ecebe4',shutter:'#44523a'}),
  stone:facade('stone',{wall:'#cdbf9f',trim:'#e2d8c4'}),
  white:facade('stone',{wall:'#d6d6d2',trim:'#e8e8e4'}),
  policeBlue:facade('apt',{wall:'#3f63a8',trim:'#e9eef8'})
};
/* ---------- foliage: alpha-tested leaf cards (much fuller and softer than solid blobs) ---------- */
const LEAFTX=makeTex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);
  for(let i=0;i<340;i++){const a=Math.random()*Math.PI*2,rr=Math.sqrt(Math.random())*112,x=128+Math.cos(a)*rr,y=128+Math.sin(a)*rr*.92,l=5+Math.random()*9,v=150+Math.random()*95|0;
    g.save();g.translate(x,y);g.rotate(Math.random()*Math.PI);g.fillStyle=`rgb(${v*.82|0},${v},${v*.7|0})`;g.beginPath();g.ellipse(0,0,l,l*.48,0,0,7);g.fill();g.strokeStyle='rgba(40,60,30,.35)';g.lineWidth=1;g.beginPath();g.moveTo(-l,0);g.lineTo(l,0);g.stroke();g.restore();}
  g.fillStyle='#ffffff';g.fillRect(0,236,20,20);},{repeat:false});
const NEEDLETX=makeTex(256,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#8a7a60';g.lineWidth=3;g.beginPath();g.moveTo(4,h/2);g.lineTo(w-6,h/2);g.stroke();
  for(let x=6;x<w-8;x+=2.2){const t=x/w,len=(1-t*.7)*h*.46*(.75+Math.random()*.35);for(const s of[-1,1]){const v=140+Math.random()*90|0;g.strokeStyle=`rgb(${v*.8|0},${v},${v*.85|0})`;g.lineWidth=1.3;g.beginPath();g.moveTo(x,h/2);g.lineTo(x+len*.55,h/2+s*len);g.stroke();}}
  g.fillStyle='#ffffff';g.fillRect(0,h-12,12,12);},{repeat:false});
const FOLIAGE=(tex)=>{const m=new T.MeshStandardMaterial({map:tex,alphaTest:.45,vertexColors:true,roughness:.92});m.userData.depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:tex,alphaTest:.45});return m;};
const LEAFM=FOLIAGE(LEAFTX),NEEDLEM=FOLIAGE(NEEDLETX);let PINEG=null,BROADG2=null;
function folBuilder(){const P=[],N=[],U=[],C=[];const col=new T.Color();
  return{P,N,U,C,
    card(cx,cy,cz,ax,ay,az,bx,by,bz,nx,ny,nz,u0,u1,v0,v1,hex,k){col.copy(lin(hex)).multiplyScalar(k||1);
      const v=[[cx-ax-bx,cy-ay-by,cz-az-bz,u0,v0],[cx+ax-bx,cy+ay-by,cz+az-bz,u1,v0],[cx+ax+bx,cy+ay+by,cz+az+bz,u1,v1],[cx-ax+bx,cy-ay+by,cz-az+bz,u0,v1]];
      for(const i of[0,1,2,0,2,3,0,2,1,0,3,2]){const q=v[i];P.push(q[0],q[1],q[2]);N.push(nx,ny,nz);U.push(q[3],q[4]);C.push(col.r,col.g,col.b);}},
    solid(geo,hex,uv){const g=geo.index?geo.toNonIndexed():geo;const p=g.attributes.position.array,n=g.attributes.normal.array;col.copy(lin(hex));for(let i=0;i<p.length/3;i++){P.push(p[i*3],p[i*3+1],p[i*3+2]);N.push(n[i*3],n[i*3+1],n[i*3+2]);U.push(uv[0],uv[1]);C.push(col.r,col.g,col.b);}},
    geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.computeBoundingSphere();return g;}};}
// broadleaf tree: trunk + a few branches + ~30 leaf cards spread through an ellipsoid crown, normals pointing out of the crown
function broadleafGeo(o){o=o||{};let s=o.seed||7;const r=()=>{s=(s*16807)%2147483647;return(s-1)/2147483646;};
  const B=folBuilder(),cy=o.cy||4.3,R=o.r||2.1,H=o.h||1.7,n=o.n||(MOBILE?20:32),hex=o.color||'#5f9a45';
  B.solid(new T.CylinderGeometry(.13,.24,cy+.2,7).translate(0,(cy+.2)/2,0),'#5e4430',[.03,.03]);
  for(let k=0;k<3;k++){const a=k/3*Math.PI*2+.4,br=new T.CylinderGeometry(.05,.09,1.6,5).translate(0,.8,0).rotateZ(.7).rotateY(a).translate(0,cy-.9,0);B.solid(br,'#5e4430',[.03,.03]);}
  for(let i=0;i<n;i++){const th=r()*Math.PI*2,ph=Math.acos(1-2*r()),rr=Math.pow(r(),.45);const dx=Math.sin(ph)*Math.cos(th),dy=Math.cos(ph),dz=Math.sin(ph)*Math.sin(th);
    const px=dx*R*rr*.85,py=cy+dy*H*rr*.85,pz=dz*R*rr*.85;const sz=(1.1+r()*.7)*(R/2.1);
    // random card orientation
    const a1=r()*Math.PI*2,a2=(r()-.5)*Math.PI;const ax=Math.cos(a1)*Math.cos(a2)*sz/2,ay=Math.sin(a2)*sz/2,az=Math.sin(a1)*Math.cos(a2)*sz/2;
    let bx=-Math.sin(a1)*sz/2,by=(r()-.5)*sz*.6,bz=Math.cos(a1)*sz/2;
    const nl=Math.hypot(dx,dy*1.2+.25,dz)||1,shade=.62+.48*rr+(dy>0?.12:0);B.card(px,py,pz,ax,ay,az,bx,by,bz,dx/nl,(dy*1.2+.25)/nl,dz/nl,.1,.9,.1,.9,hex,shade);}
  return B.geo();}
// conifer: tiers of drooping branch cards around a tall trunk
function coniferGeo(o){o=o||{};let s=o.seed||11;const r=()=>{s=(s*16807)%2147483647;return(s-1)/2147483646;};
  const B=folBuilder(),Ht=o.h||9.6,R0=o.r||3.0,hex=o.color||'#557f4c';
  B.solid(new T.CylinderGeometry(.09,.3,Ht,7).translate(0,Ht/2,0),'#4e3a2a',[.02,.05]);
  const tiers=MOBILE?9:14;for(let t=0;t<tiers;t++){const k=t/(tiers-1),y=1.5+k*(Ht-2.1),R=R0*(1-k*.88)+.3,nb=Math.max(5,Math.round((MOBILE?9:13)-k*7));
    for(let j=0;j<nb;j++){const a=j/nb*Math.PI*2+t*.7+r()*.3,ca=Math.cos(a),sa=Math.sin(a),droop=.35+r()*.2;
      const len=R*(.95+r()*.3),wid=len*.62;const ex=ca*len/2,ey=-Math.sin(droop)*len/2,ez=sa*len/2;const cx=ex,cy=y+ey,cz=ez;
      const bx=-sa*wid/2,bz=ca*wid/2;const shade=.7+.45*(1-k*.3)*(.85+r()*.3);
      B.card(cx,cy,cz,ex,ey,ez,bx,0,bz,ca*.35,.94,sa*.35,.06,.98,.06,.94,hex,shade);}}
  // a small spike at the top
  B.card(0,Ht+.2,0,0,.7,0,.35,0,0,0,0,1,.06,.98,.06,.94,hex,1.1);B.card(0,Ht+.2,0,0,.7,0,0,0,.35,1,0,0,.06,.98,.06,.94,hex,1.1);
  return B.geo();}
function instFol(geo,m,list,fn){const im=inst(geo,m,list,fn,true);if(im){im.customDepthMaterial=m.userData.depth;im.frustumCulled=false;}return im;}

/* ---------- grass tufts around the player on the hills and in the wilds (one instanced mesh, recycled as you move) ---------- */
const GRASSTX=makeTex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<70;i++){const x=6+Math.random()*(w-12),ht=h*(.45+Math.random()*.55),lean=(Math.random()-.5)*26,v=120+Math.random()*110|0;
  const gr=g.createLinearGradient(0,h,0,h-ht);gr.addColorStop(0,`rgb(${v*.62|0},${v*.8|0},${v*.45|0})`);gr.addColorStop(1,`rgb(${v*.88|0},${v},${v*.6|0})`);g.fillStyle=gr;g.beginPath();g.moveTo(x-2.2,h);g.quadraticCurveTo(x+lean*.4,h-ht*.6,x+lean,h-ht);g.quadraticCurveTo(x+lean*.4+1,h-ht*.6,x+2.2,h);g.fill();}},{repeat:false});
const GRASS=(()=>{if(MOBILE)return null;const CELL=1.05,RAD=30,NC=Math.ceil(RAD*2/CELL),COUNT=NC*NC;
  const q=[];for(let k=0;k<3;k++){const a=k/3*Math.PI;const ca=Math.cos(a)*.55,sa=Math.sin(a)*.55;q.push([-ca,0,-sa,0,0],[ca,0,sa,1,0],[ca,.42,sa,1,1],[-ca,0,-sa,0,0],[ca,.42,sa,1,1],[-ca,.42,-sa,0,1],[-ca,0,-sa,0,0],[ca,.42,sa,1,1],[ca,0,sa,1,0],[-ca,0,-sa,0,0],[-ca,.42,-sa,0,1],[ca,.42,sa,1,1]);}
  const P=[],N=[],U=[];for(const v of q){P.push(v[0],v[1],v[2]);N.push(0,1,0);U.push(v[3],v[4]);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('normal',new T.Float32BufferAttribute(N,3));geo.setAttribute('uv',new T.Float32BufferAttribute(U,2));
  const m=new T.MeshStandardMaterial({map:GRASSTX,alphaTest:.4,color:lin('#8fb26a'),roughness:1});
  const im=new T.InstancedMesh(geo,m,COUNT);im.frustumCulled=false;im.receiveShadow=Q.shadows;im.count=0;scene.add(im);
  const hsh=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);};const dm=new T.Object3D();let lx=1e9,lz=1e9;
  return{update(px,pz){if(Math.abs(px-lx)<3&&Math.abs(pz-lz)<3)return;lx=px;lz=pz;let n=0;const ix0=Math.floor((px-RAD)/CELL),iz0=Math.floor((pz-RAD)/CELL);const RR=(HZ.road||[]).filter(p=>Math.abs(p[0]-px)<RAD+8&&Math.abs(p[1]-pz)<RAD+8);
      for(let a=0;a<NC;a++)for(let b=0;b<NC;b++){const ix=ix0+a,iz=iz0+b,r1=hsh(ix,iz),r2=hsh(iz,ix);const x=(ix+r1)*CELL,z=(iz+r2)*CELL;if((x-px)*(x-px)+(z-pz)*(z-pz)>RAD*RAD)continue;
        if(!inHills(x,z)||TOWNS.some(t=>hyp(x-t.x,z-t.z)<t.r*.6)||PADS.some(p=>x>p.x0-1&&x<p.x1+1&&z>p.z0-1&&z<p.z1+1))continue;if(RR.length&&inHZ(x,z)&&RR.some(p=>(p[0]-x)*(p[0]-x)+(p[1]-z)*(p[1]-z)<20))continue;const y=heightAt(x,z);if(y<.35)continue;if(inWild(x,z)&&WGRID&&WGRID.RD){const G=WGRID,gx=Math.round((x-G.X0)/G.ST),gz=Math.round((z-G.Z0)/G.ST);if(gx>=0&&gz>=0&&gx<G.NX&&gz<G.NZ&&G.RD[gz*G.NX+gx]<7)continue;}
        const s=.75+hsh(ix*3,iz*7)*.6;dm.position.set(x,y-.04,z);dm.rotation.set(0,r1*6.28,0);dm.scale.set(s,s*(.8+r2*.6),s);dm.updateMatrix();im.setMatrixAt(n++,dm.matrix);}
      im.count=n;im.instanceMatrix.needsUpdate=true;}};})();

const ROOF=new T.MeshStandardMaterial({map:TX.gravel,roughness:.95});
const SHINGLE={red:new T.MeshStandardMaterial({map:TX.shingleRed,roughness:.9}),grey:new T.MeshStandardMaterial({map:TX.shingleGrey,roughness:.9})};
function textTex(text,o){o=o||{};const w=o.w||512,h=o.h||128;return makeTex(w,h,(g)=>{g.fillStyle=o.bg||'rgba(0,0,0,0)';g.fillRect(0,0,w,h);g.font=`700 ${o.size||64}px ${o.font||'"Space Grotesk",Inter,system-ui,sans-serif'}`;g.textAlign='center';g.textBaseline='middle';if(o.glow){g.shadowColor=o.glow;g.shadowBlur=18;}g.fillStyle=o.fg||'#fff';g.fillText(text,w/2,h/2+2);if(o.glow){g.shadowBlur=36;g.fillText(text,w/2,h/2+2);}},{repeat:false});}
function sign(text,x,y,z,ry,w,h,o){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:textTex(text,o),transparent:true,toneMapped:false,fog:true}));m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);return m;}

/* ---------- colliders (spatial hash) ---------- */
const HC=24,hash=new Map();let stamp=0;
const hk=(ix,iz)=>ix*4096+iz;
const cellOf=v=>Math.floor((v+2000)/HC);
function addCol(c){c.s=0;const x0=c.t==='b'?c.x0:c.x-c.r,x1=c.t==='b'?c.x1:c.x+c.r,z0=c.t==='b'?c.z0:c.z-c.r,z1=c.t==='b'?c.z1:c.z+c.r;
  for(let ix=cellOf(x0);ix<=cellOf(x1);ix++)for(let iz=cellOf(z0);iz<=cellOf(z1);iz++){const k=hk(ix,iz);let a=hash.get(k);if(!a)hash.set(k,a=[]);a.push(c);}return c;}
const blds=[];
function colB(x0,x1,z0,z1,h){const c=addCol({t:'b',x0,x1,z0,z1,h});blds.push(c);return c;}
function query(x,z,r,cb){stamp++;for(let ix=cellOf(x-r);ix<=cellOf(x+r);ix++)for(let iz=cellOf(z-r);iz<=cellOf(z+r);iz++){const a=hash.get(hk(ix,iz));if(!a)continue;for(const c of a){if(c.s===stamp||c.off)continue;c.s=stamp;cb(c);}}}
function resolve(x,z,r){let px=0,pz=0,hit=false;
  query(x,z,r,c=>{if(c.off||(c.lv!==undefined&&!lvOK(c))||(c.hl!==undefined&&c.hl!==HLV))return;if(c.t==='b'){const cx=clamp(x,c.x0,c.x1),cz=clamp(z,c.z0,c.z1),dx=x-cx,dz=z-cz,d2=dx*dx+dz*dz;if(d2<r*r){hit=true;if(d2>1e-8){const d=Math.sqrt(d2);px+=dx/d*(r-d);pz+=dz/d*(r-d);}else{const l=x-c.x0,rr=c.x1-x,t=z-c.z0,b=c.z1-z,m=Math.min(l,rr,t,b);if(m===l)px-=l+r;else if(m===rr)px+=rr+r;else if(m===t)pz-=t+r;else pz+=b+r;}}}
    else{const dx=x-c.x,dz=z-c.z,d=hyp(dx,dz),R=r+c.r;if(d<R&&d>1e-6){hit=true;px+=dx/d*(R-d);pz+=dz/d*(R-d);}}});
  if(x<2500){const ins=(qx,qz)=>AREAS.some(a=>qx>=a.x0&&qx<=a.x1&&qz>=a.z0&&qz<=a.z1)||(SEAOK&&seaZone(qx,qz));
    if(!(ins(x-r,z)&&ins(x+r,z)&&ins(x,z-r)&&ins(x,z+r))){let bd=1e9,bp=null;for(const a of AREAS){const cx=clamp(x,a.x0+r,a.x1-r),cz=clamp(z,a.z0+r,a.z1-r),d=hyp(cx-x,cz-z);if(d<bd){bd=d;bp=[cx-x,cz-z];}}if(bp){px+=bp[0];pz+=bp[1];hit=true;}}
    const LK=WILD.lake;if(LK&&!onDock(x,z)){const dx=x-LK.x,dz=z-LK.z,d=hyp(dx,dz),Rr=LK.r-2+r;if(d<Rr&&d>1e-6){px+=dx/d*(Rr-d);pz+=dz/d*(Rr-d);hit=true;}}}
  return hit?[px,pz]:null;}
function inBld(x,z,y){let r=false;query(x,z,0,c=>{if(!r&&c.t==='b'&&!c.off&&(c.hl===undefined||c.hl===HLV)&&(c.lv===undefined||lvOK(c))&&(y===undefined||c.y0===undefined||y>c.y0-.6)&&x>c.x0-.3&&x<c.x1+.3&&z>c.z0-.3&&z<c.z1+.3&&(y===undefined||y<c.h+.6))r=true;});return r;}
function los(x0,z0,x1,z1){const n=Math.ceil(hyp(x1-x0,z1-z0)/3);for(let i=1;i<n;i++){const t=i/n;if(inBld(x0+(x1-x0)*t,z0+(z1-z0)*t,4))return false;}return true;}

/* ---------- build the city ---------- */
let seed=20261123;const sr=(a,b)=>{seed=(seed*16807)%2147483647;return a+((seed-1)/2147483646)*(b-a);};const spick=a=>a[Math.floor(sr(0,a.length-.001))];
const blocks=[];for(let i=0;i<N;i++)for(let j=0;j<N;j++)blocks.push({i,j,x0:road(i)+RW/2,x1:road(i+1)-RW/2,z0:road(j)+RW/2,z1:road(j+1)-RW/2,d:district(i,j)});
const BK=(i,j)=>blocks[i*N+j];
/* ---------- architectural detail: floor ledges, cornices, plinths, corner pilasters, parapets, glass fins, roof plant ---------- */
const BLD=[];
function wrapGB(gb,k){const ob=gb.box.bind(gb);gb.box=(x0,x1,y0,y1,z0,z1,o)=>{ob(x0,x1,y0,y1,z0,z1,o);if(!(o&&o.top===null)&&y1-y0>4.5)BLD.push({k,x0,x1,y0,y1,z0,z1});};return gb;}
function buildDetails(){if(!BLD.length)return;
  let rs=9137;const r=(a,b)=>{rs=(rs*16807)%2147483647;return a+((rs-1)/2147483646)*(b-a);};
  const P=[],N=[],C=[],I=[];const col=new T.Color();
  const face=(a,b,c,d,n)=>{const o=P.length/3;for(const v of[a,b,c,d]){P.push(v[0],v[1],v[2]);N.push(n[0],n[1],n[2]);C.push(col.r,col.g,col.b);}I.push(o,o+1,o+2,o,o+2,o+3);};
  const box=(x0,x1,y0,y1,z0,z1,hex,noTop)=>{col.copy(lin(hex));
    face([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1]);face([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1]);
    face([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0]);face([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0]);
    if(!noTop)face([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0]);face([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0]);};
  // a ring of four boxes hugging the walls (dx = outward depth)
  const band=(b,y0,y1,dx,hex)=>{box(b.x0-dx,b.x1+dx,y0,y1,b.z1,b.z1+dx,hex);box(b.x0-dx,b.x1+dx,y0,y1,b.z0-dx,b.z0,hex);box(b.x1,b.x1+dx,y0,y1,b.z0,b.z1,hex);box(b.x0-dx,b.x0,y0,y1,b.z0,b.z1,hex);};
  const covered=b=>BLD.some(o=>o!==b&&o.y0>=b.y1-.3&&o.x0<b.x1&&o.x1>b.x0&&o.z0<b.z1&&o.z1>b.z0);
  const lite=MOBILE;
  for(const b of BLD){const m=FAC[b.k];if(!m)continue;const st=m.userData.style,wall=m.userData.wall||'#cccccc',trim=m.userData.trim||shadeHex(wall,12),dark=shadeHex(wall,-22);const W=b.x1-b.x0,D=b.z1-b.z0,H=b.y1-b.y0,top=!covered(b);
    if(st==='glass'){const fin=m.userData.frame||'#2a3340';
      if(!lite){for(const[ax,len]of[['x',W],['z',D]]){const n=Math.max(1,Math.round(len/BAY));for(let i=0;i<=n;i++){const t=i/n;if(ax==='x'){const x=b.x0+W*t;box(x-.05,x+.05,b.y0,b.y1,b.z1,b.z1+.22,fin,true);box(x-.05,x+.05,b.y0,b.y1,b.z0-.22,b.z0,fin,true);}else{const z=b.z0+D*t;box(b.x1,b.x1+.22,b.y0,b.y1,z-.05,z+.05,fin,true);box(b.x0-.22,b.x0,b.y0,b.y1,z-.05,z+.05,fin,true);}}}}
      if(b.y0<1)band(b,b.y0,b.y0+4.2,.12,shadeHex(fin,-10));
      if(top){band(b,b.y1,b.y1+.9,.06,fin);if(W>8&&D>8){const pw=W*r(.3,.45),pd=D*r(.3,.45),cx=(b.x0+b.x1)/2+r(-1,1),cz=(b.z0+b.z1)/2+r(-1,1);box(cx-pw/2,cx+pw/2,b.y1,b.y1+r(3,4.5),cz-pd/2,cz+pd/2,'#8d939a');
          box(cx-pw/2+.5,cx-pw/2+1.6,b.y1,b.y1+r(4.5,6),cz+pd/2+.6,cz+pd/2+1.7,'#7a8088');}}
      continue;}
    // masonry styles
    const floors=Math.round(H/FLOOR);
    if(b.y0<1)band(b,b.y0,b.y0+.75,.04,dark);// plinth
    const every=lite?2:1;for(let y=Math.ceil((b.y0+1)/FLOOR)*FLOOR;y<b.y1-1.2;y+=FLOOR*every)band(b,y-.09,y+.07,.05,trim);
    if(st==='deco'||st==='stone'||st==='brick'){const pw=.55,pd=.12,hex=st==='brick'?'#6a3a2c':trim;for(const[x,z,sx,sz]of[[b.x0,b.z0,-1,-1],[b.x1,b.z0,1,-1],[b.x0,b.z1,-1,1],[b.x1,b.z1,1,1]]){box(Math.min(x,x-sx*pw+sx*pd),Math.max(x,x-sx*pw+sx*pd),b.y0,b.y1,Math.min(z,z-sz*pw+sz*pd),Math.max(z,z-sz*pw+sz*pd),hex,true);}}
    if(top){band(b,b.y1-.55,b.y1+.05,.32,trim);band(b,b.y1+.05,b.y1+.95,.0001,trim);// cornice + parapet (inside face)
      box(b.x0+.2,b.x1-.2,b.y1,b.y1+.95,b.z1-.25,b.z1,trim);box(b.x0+.2,b.x1-.2,b.y1,b.y1+.95,b.z0,b.z0+.25,trim);box(b.x1-.25,b.x1,b.y1,b.y1+.95,b.z0,b.z1,trim);box(b.x0,b.x0+.25,b.y1,b.y1+.95,b.z0,b.z1,trim);
      if(W>7&&D>7){const sx=r(b.x0+1.5,b.x1-4.5),sz=r(b.z0+1.5,b.z1-4.5);box(sx,sx+3,b.y1,b.y1+2.6,sz,sz+3,shadeHex(wall,-8));// stair hut
        if(!lite)for(let k=0;k<2;k++){const vx=r(b.x0+1,b.x1-1.5),vz=r(b.z0+1,b.z1-1.5);box(vx,vx+.35,b.y1,b.y1+r(.8,1.6),vz,vz+.35,'#6e7176');}}}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeBoundingSphere();
  const me=addMesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.82}),true);me.frustumCulled=false;BLD.length=0;}

const FB={};for(const k in FAC)FB[k]=wrapGB(new GB(),k);
const RB=new GB(),SWB=new GB(),GRB=new GB(),PKB=new GB(),SHB={red:new GB(),grey:new GB()},DRB=new GB();
const props={lamp:[],palm:[],tank:[],ac:[],hedge:[],bench:[],door:[],column:[],tl:[],tree:[],hydrant:[],bin:[],mail:[],board:[],flood:[]};
const spots={parking:[],parkedPolice:[],driveway:[],display:[]};
const SP={shops:[]},GDOORS=[],COURTS=[];
function gdoor(x,z,h,room,w,ht,col){// a door on a building facade that leads into one of the shared interiors
  const fx=Math.sin(h),fz=Math.cos(h);if(Math.abs(fz)>.5)props.door.push([x,.25,z+fz*.05,w||2,ht||2.8,.12,col||'#2a3038']);else props.door.push([x+fx*.05,.25,z,.12,ht||2.8,w||2,col||'#2a3038']);
  GDOORS.push({id:'d'+GDOORS.length,x:x+fx*1.4,z:z+fz*1.4,h,room});}
const shieldSigns=[];
// MISC: small coloured boxes (awnings, balconies, hoops, pumps...) merged into ONE vertex-coloured mesh at the end
const MISC=[],GLB=new GB(),_bx={};let ASPH=null;
function mbox(x0,x1,y0,y1,z0,z1,color){MISC.push({geo:_bx.g||(_bx.g=new T.BoxGeometry(1,1,1)),pos:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],scale:[x1-x0,y1-y0,z1-z0],color});}
function shopFront(b,o){// generic shop: building at the back of the block, glass front and sign facing the south road, door marker in front
  const ix0=b.x0+SW,ix1=b.x1-SW,iz0=b.z0+SW,iz1=b.z1-SW,cx=(b.x0+b.x1)/2;const x0=ix0+(o.inset||3),x1=ix1-(o.inset||3),z0=iz0+2,z1=iz1-(o.front||14),h=o.h||8;
  FB[o.key].box(x0,x1,.25,h,z0,z1,{top:RB,uo:sr(0,1)});colB(x0,x1,z0,z1,h);
  GLB.quad([x0+2,.4,z1+.05],[x1-2,.4,z1+.05],[x1-2,3.6,z1+.05],[x0+2,3.6,z1+.05],[0,0,1],[[0,0],[1,0],[1,1],[0,1]]);
  mbox(x0+1,x1-1,3.7,4.0,z1,z1+2.2,o.awn||'#c1f354');
  shieldSigns.push([o.sign,cx,Math.min(h-1.4,6.2),z1+.07,0,Math.min(16,x1-x0-2),2,{fg:o.fg||'#fff',bg:o.bg||'#111',size:64,glow:o.glow}]);
  props.door.push([cx,.25,z1+.05,2.2,3,.12,'#20262e']);PKB.flat(ix0,ix1,.27,z1+1,iz1,6);
  const door={x:cx,z:z1+1.4};if(o.shop)SP.shops.push({id:o.shop,x:door.x,z:door.z});return{door,x0,x1,z0,z1,h};}
function houseAt(x0,x1,z0,z1,face,key,two,roof){
  const h=two?6.8:3.6;FB[key].box(x0,x1,.25,.25+h,z0,z1,{top:null,uo:sr(0,1)});
  const y0=.25+h,hr=2.4,o=.45;const zc=(z0+z1)/2,hd=(z1-z0)/2+o,s=4,sl=hyp(hd,hr);
  const R=SHB[roof];const nS=new T.Vector3(0,hd,hr).normalize(),nN=new T.Vector3(0,hd,-hr).normalize();
  R.quad([x0-o,y0,z1+o],[x1+o,y0,z1+o],[x1+o,y0+hr,zc],[x0-o,y0+hr,zc],[nS.x,nS.y,nS.z],[[0,0],[(x1-x0+2*o)/s,0],[(x1-x0+2*o)/s,sl/s],[0,sl/s]]);
  R.quad([x1+o,y0,z0-o],[x0-o,y0,z0-o],[x0-o,y0+hr,zc],[x1+o,y0+hr,zc],[nN.x,nN.y,nN.z],[[0,0],[(x1-x0+2*o)/s,0],[(x1-x0+2*o)/s,sl/s],[0,sl/s]]);
  const W=FB[key],v=y=>y/FT_H;
  W.tri([x1,y0,z1],[x1,y0,z0],[x1,y0+hr,zc],[1,0,0],[[0,v(y0)],[(z1-z0)/FT_W,v(y0)],[(z1-z0)/2/FT_W,v(y0+hr)]]);
  W.tri([x0,y0,z0],[x0,y0,z1],[x0,y0+hr,zc],[-1,0,0],[[0,v(y0)],[(z1-z0)/FT_W,v(y0)],[(z1-z0)/2/FT_W,v(y0+hr)]]);
  colB(x0,x1,z0,z1,y0+hr);
  const cx=(x0+x1)/2,fz=face<0?z0:z1;props.door.push([cx,.25,fz+face*.04,1.1,2.2,.12,'#6b4428']);
  return{door:{x:cx,z:fz+face*1.6},cx,fz};
}
/* houses for sale: three lots on block 12,2 (cheap), two on 12,1 (villas), the whole of 12,0 for the mansion */
const HOUSES=[{id:'hs1',n:['Nhà gỗ ven biển','Beach shack'],p:20000},{id:'hs2',n:['Nhà cấp 4 sân vườn','Garden bungalow'],p:64000},{id:'hs3',n:['Nhà phố hiện đại','Modern townhouse'],p:160000},
  {id:'hs4',n:['Biệt thự hiện đại','Modern villa'],p:440000,gar:1},{id:'hs5',n:['Biệt thự hồ bơi','Pool villa'],p:960000,gar:1},{id:'hs6',n:['Dinh thự Trắng','The White Mansion'],p:1900000,gar:1}];
const ESTATE={'12,2':[0,1,2],'12,1':[3,4],'12,0':[5]};
for(const b of blocks){
  if(b.d==='river'){addCol({t:'b',x0:b.x0-.4,x1:b.x1+.4,z0:b.z0,z1:b.z1,h:.3});continue;}
  rslab(SWB,b.x0,b.x1,b.z0,b.z1,.25,CRAD);
  const ix0=b.x0+SW,ix1=b.x1-SW,iz0=b.z0+SW,iz1=b.z1-SW,cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
  // street lamps along the curb
  for(const s of[0,1,2,3])for(let k=1;k<=2;k++){const t=k/3;let x,z;if(s===0){x=b.x0+(b.x1-b.x0)*t;z=b.z0+.9;}else if(s===1){x=b.x0+(b.x1-b.x0)*t;z=b.z1-.9;}else if(s===2){x=b.x0+.9;z=b.z0+(b.z1-b.z0)*t;}else{x=b.x1-.9;z=b.z0+(b.z1-b.z0)*t;}props.lamp.push([x,z,s,addCol({t:'c',x,z,r:.2})]);}
  const d=b.d;
  // street furniture: hydrants and bins near the curb, street trees on calmer blocks
  if(d!=='beach'){for(let k=0;k<2;k++){const s=sr(0,1),side=Math.floor(sr(0,3.99));const t=.15+s*.7;let x,z;if(side===0){x=b.x0+(b.x1-b.x0)*t;z=b.z0+.7;}else if(side===1){x=b.x0+(b.x1-b.x0)*t;z=b.z1-.7;}else if(side===2){x=b.x0+.7;z=b.z0+(b.z1-b.z0)*t;}else{x=b.x1-.7;z=b.z0+(b.z1-b.z0)*t;}
    const L=k?props.bin:props.hydrant,col=addCol({t:'c',x,z,r:.3});col.smash={k:k?'bin':'hyd',i:L.length};L.push([x,z,side]);}}
  // more street trees, benches and mailboxes along the sidewalk (own random stream so the rest of the city stays put)
  if(d!=='beach'&&d!=='park'&&d!=='industrial'&&d!=='stadium'){const at=(s,t,ins)=>s===0?[b.x0+(b.x1-b.x0)*t,b.z0+ins]:s===1?[b.x0+(b.x1-b.x0)*t,b.z1-ins]:s===2?[b.x0+ins,b.z0+(b.z1-b.z0)*t]:[b.x1-ins,b.z0+(b.z1-b.z0)*t];
    const free=(x,z,r)=>!props.hydrant.some(p=>hyp(p[0]-x,p[1]-z)<r)&&!props.bin.some(p=>hyp(p[0]-x,p[1]-z)<r);
    for(const s of[0,1,2,3]){for(const t of[.2,.8]){if(sr2(0,1)<.7){const[x,z]=at(s,t,1.3);if(free(x,z,1.6)){props.tree.push([x,z,sr2(.75,1.05)]);addCol({t:'c',x,z,r:.3});}}}
      if(sr2(0,1)<.45){const[x,z]=at(s,.42,1.25);if(free(x,z,1.6)){props.bench.push([x,z,s<2?0:Math.PI/2]);addCol({t:'c',x,z,r:.5});}}
      if(sr2(0,1)<.3){const[x,z]=at(s,.58,.75);if(free(x,z,1.2)){const col=addCol({t:'c',x,z,r:.3});col.smash={k:'mail',i:props.mail.length};props.mail.push([x,z,s]);}}}}
  if(d==='mid'||d==='res'||d==='hospital'||d==='police'||d==='tube'||d==='school'){for(const s of[0,1,2,3])for(const t of[.5]){let x,z;if(s===0){x=b.x0+(b.x1-b.x0)*t;z=b.z0+1.3;}else if(s===1){x=b.x0+(b.x1-b.x0)*t;z=b.z1-1.3;}else if(s===2){x=b.x0+1.3;z=b.z0+(b.z1-b.z0)*t;}else{x=b.x1-1.3;z=b.z0+(b.z1-b.z0)*t;}if(sr(0,1)<.75){props.tree.push([x,z,sr(.8,1.15)]);addCol({t:'c',x,z,r:.3});}}}
  if(d==='downtown'){
    const split=sr(0,1)<.5;const parts=split?[[ix0,(ix0+ix1)/2-1,iz0,iz1],[(ix0+ix1)/2+1,ix1,iz0,iz1]]:[[ix0,ix1,iz0,iz1]];
    for(const[x0,x1,z0,z1]of parts){const m=1.5;const h=Math.round(sr(42,118)/FLOOR)*FLOOR;const key=spick(['glassBlue','glassTeal','glassBronze','glassSilver']);
      let a0=x0+m,a1=x1-m,c0=z0+m,c1=z1-m,y=.25;const tiers=h>70?3:2;gdoor((a0+a1)/2,c1,0,'office',3.2,3.4,'#22323f');
      for(let t=0;t<tiers;t++){const th=t===tiers-1?h-(y-.25):Math.round(h*(t===0?.55:.27)/FLOOR)*FLOOR;FB[key].box(a0,a1,y,y+th,c0,c1,{top:RB,uo:sr(0,1)});if(t===0)colB(a0,a1,c0,c1,h);y+=th;const ins=Math.min(a1-a0,c1-c0)*.11;a0+=ins;a1-=ins;c0+=ins;c1-=ins;}
      for(let k=0;k<3;k++)props.ac.push([sr(a0+1,a1-1),y,sr(c0+1,c1-1)]);
      if(sr(0,1)<.6&&a1-a0>9)props.board.push([a0,a1,c0,c1,y,Math.floor(sr(0,3.99))]);
    }
  }else if(d==='mid'){
    const L=(ix1-ix0)/2;
    for(let a=0;a<2;a++)for(let c=0;c<2;c++){const x0=ix0+a*L,z0=iz0+c*L;
      if(sr(0,1)<.16){PKB.flat(x0+.5,x0+L-.5,.27,z0+.5,z0+L-.5,6);spots.parking.push([x0+L/2,z0+L/2]);continue;}
      const s=[sr(.8,2.2),sr(.8,2.2),sr(.8,2.2),sr(.8,2.2)],h=Math.round(sr(10,30)/FLOOR)*FLOOR;const key=spick(['aptPink','aptMint','aptPeach','aptCream','aptLav']);
      const a0=x0+s[0],a1=x0+L-s[1],c0=z0+s[2],c1=z0+L-s[3];FB[key].box(a0,a1,.25,.25+h,c0,c1,{top:RB,uo:sr(0,1)});colB(a0,a1,c0,c1,h);gdoor((a0+a1)/2,c?c1:c0,c?0:Math.PI,'flat',1.8,2.6,'#5a3d28');
      if(sr(0,1)<.6)props.tank.push([(a0+a1)/2+sr(-2,2),.25+h,(c0+c1)/2+sr(-2,2)]);}
  }else if(d==='beach'){
    const L=(iz1-iz0)/2;
    for(let c=0;c<2;c++){const z0=iz0+c*L+1.5,z1=iz0+(c+1)*L-1.5,x0=ix0+2,x1=ix1-1;const h=Math.round(sr(11,24)/FLOOR)*FLOOR;const key=spick(['decoPink','decoTeal','decoYellow','decoWhite']);
      FB[key].box(x0,x1,.25,.25+h,z0,z1,{top:RB,uo:sr(0,1)});colB(x0,x1,z0,z1,h);
      const nm=spick(['OCEAN','FLAMINGO','PALMS','SUNSET','CORAL','MARINA','BREEZE','TROPIC','LUNA','SEAGLASS']),col=spick(['#ff5fa2','#3ef0e0','#ffd166','#b48cff']);
      shieldSigns.push([nm,x1+.06,.25+h-2.2,(z0+z1)/2,Math.PI/2,Math.min(12,z1-z0-2),2.6,{fg:col,glow:col,size:80}]);if(b.i===N-1&&b.j===9&&c===0){SP.apt={x:x0-1.6,z:(z0+z1)/2};props.door.push([x0-.05,.25,(z0+z1)/2,.12,2.6,1.6,'#2a9d8f']);}else gdoor(x0,(z0+z1)/2,-Math.PI/2,'hotel',2.6,3,'#2a3a48');}
    for(let z=b.z0+4;z<b.z1-2;z+=9)props.palm.push([b.x1-1.6,z]);
  }else if(d==='industrial'){
    const x0=ix0+1,x1=ix1-1,z0=iz0+1,z1=iz1-(sr(0,1)<.5?12:1);const h=sr(8,13);FB.brick.box(x0,x1,.25,.25+h,z0,z1,{top:RB,uo:sr(0,1)});colB(x0,x1,z0,z1,h);gdoor((x0+x1)/2,z1,0,'ware',3.6,3.6,'#5a5f66');
    if(z1<iz1-5){PKB.flat(x0,x1,.27,z1+1,iz1,6);spots.parking.push([x0+6,z1+6]);}
  }else if(d==='res'&&ESTATE[b.i+','+b.j]){GRB.flat(ix0,ix1,.26,iz0,iz1,6);const ids=ESTATE[b.i+','+b.j],lw=(ix1-ix0)/ids.length;ids.forEach((k,q)=>{HOUSES[k].lot={x0:ix0+q*lw,x1:ix0+(q+1)*lw,z0:iz0,z1:iz1};});
  }else if(d==='res'){
    GRB.flat(ix0,ix1,.26,iz0,iz1,6);
    const L=(ix1-ix0)/3;
    for(let row=0;row<2;row++)for(let k=0;k<3;k++){
      const lx0=ix0+k*L,face=row===0?-1:1;const hw=sr(8,9.5),hdp=sr(7.5,8.5);
      const hx0=lx0+(L-hw)/2-1.6,hx1=hx0+hw;const hz0=row===0?iz0+6:iz1-6-hdp,hz1=hz0+hdp;
      const key=spick(['houseWhite','houseBlue','houseYellow','houseSage']),roof=spick(['red','grey']);
      const hs=houseAt(hx0,hx1,hz0,hz1,face,key,sr(0,1)<.55,roof);
      const dx0=hx1+.4,dx1=Math.min(lx0+L-.3,hx1+3.6);DRB.flat(dx0,dx1,.27,row===0?iz0:hz0-0,row===0?hz1:iz1,4);
      spots.driveway.push([(dx0+dx1)/2,row===0?iz0+3:iz1-3,row===0?Math.PI:0]);
      if(k<2)props.hedge.push([lx0+L,.25,(row===0?(iz0+hz1)/2:(hz0+iz1)/2),.6,1.1,row===0?hz1-iz0:iz1-hz0]);
      if(sr(0,1)<.6)props.palm.push([lx0+1.6,row===0?iz0+2.2:iz1-2.2]);
      if(b.i===1&&b.j===10&&row===0&&k===1){SP.house={door:hs.door,x:hs.cx,z:hs.fz,bag:{x:hs.cx-3.2,z:iz0+2.6}};SP.myGar={x0:dx0,x1:dx1,z0:hz0,z1:hz1,face};}else GDOORS.push({id:'d'+GDOORS.length,x:hs.door.x,z:hs.door.z,h:face>0?0:Math.PI,room:'flat'});
    }
  }else if(d==='park'){const CT=b.i===12&&b.j===12,PR=CT?{palm:[],tree:[],bench:[]}:props,AC=CT?()=>{}:addCol;if(CT)COURTS.push({cx,cz,ix0,ix1,iz0,iz1});
    if(CT){SWB.flat(ix0,ix1,.265,iz0,iz1,4);}else{GRB.flat(ix0,ix1,.26,iz0,iz1,6);SWB.flat(cx-1.6,cx+1.6,.27,iz0,iz1,4);SWB.flat(ix0,ix1,.272,cz-1.6,cz+1.6,4);
    dpath(SWB,ix0+.5,iz0+.5,ix1-.5,iz1-.5,2.4,.274);dpath(SWB,ix0+.5,iz1-.5,ix1-.5,iz0+.5,2.4,.276);}
    const pW=ix1-ix0,pH=iz1-iz0,dDiag=(x,z)=>{const u=(x-ix0)/pW,v=(z-iz0)/pH;return Math.min(Math.abs(u-v),Math.abs(u+v-1))*Math.min(pW,pH)/1.414;};
    for(let k=0;k<9;k++){const x=sr(ix0+3,ix1-3),z=sr(iz0+3,iz1-3);if(Math.abs(x-cx)<4||Math.abs(z-cz)<4||dDiag(x,z)<3)continue;PR.palm.push([x,z]);}
    for(let k=0;k<12;k++){const x=sr(ix0+3,ix1-3),z=sr(iz0+3,iz1-3);if(Math.abs(x-cx)<5||Math.abs(z-cz)<5||dDiag(x,z)<3.5||PR.palm.some(p=>hyp(p[0]-x,p[1]-z)<4))continue;PR.tree.push([x,z,sr(1,1.5)]);AC({t:'c',x,z,r:.4});}
    for(let k=0,n=0;k<60&&n<16;k++){const x=sr2(ix0+2.5,ix1-2.5),z=sr2(iz0+2.5,iz1-2.5);if(Math.abs(x-cx)<4.5||Math.abs(z-cz)<4.5||dDiag(x,z)<3.4||PR.tree.some(p=>hyp(p[0]-x,p[1]-z)<5)||PR.palm.some(p=>hyp(p[0]-x,p[1]-z)<4))continue;n++;
      if(sr2(0,1)<.3)PR.palm.push([x,z]);else{PR.tree.push([x,z,sr2(.9,1.45)]);AC({t:'c',x,z,r:.4});}}
    for(const[x,z,r]of[[cx+5,cz-2.6,0],[cx-5,cz+2.6,Math.PI],[cx-2.6,cz-6,Math.PI/2]])PR.bench.push([x,z,r]);
    SP['park'+b.i+b.j]={x:cx,z:cz};if(b.i===9&&b.j===9)SP.parkMain={x:cx,z:cz};
  }else if(d==='bank'){
    const x0=ix0+3,x1=ix1-3,z0=iz0+2,z1=iz1-10;FB.stone.box(x0,x1,.25,16.2,z0,z1,{top:RB});colB(x0,x1,z0,z1,16);
    FB.stone.box(x0-.6,x1+.6,16.2,17.4,z0-.6,z1+.6,{top:RB});
    for(let k=0;k<3;k++)FB.stone.box(x0+4-k*.6,x1-4+k*.6,.25,.25+(3-k)*.3,z1,z1+6-k*1.4,{top:SWB,ts:4});
    for(let k=0;k<6;k++){const x=x0+5+k*((x1-x0-10)/5);props.column.push([x,z1+2.4]);addCol({t:'c',x,z:z1+2.4,r:.55});}
    FB.stone.box(x0+3,x1-3,13.2,15,z1,z1+3.2,{top:RB});
    shieldSigns.push(['NGÂN HÀNG NEXUS',(x0+x1)/2,14.1,z1+3.25,0,18,1.6,{fg:'#203048',size:58,bg:'rgba(0,0,0,0)'}]);
    SP.bank={door:{x:(x0+x1)/2,z:z1+1.2},front:z1};
    props.door.push([(x0+x1)/2,.25,z1+.05,3.2,4.2,.15,'#2c2418']);
  }else if(d==='police'){
    const x0=ix0+2,x1=ix1-2,z0=iz0+2,z1=iz1-14;FB.policeBlue.box(x0,x1,.25,12.2,z0,z1,{top:RB});colB(x0,x1,z0,z1,12);
    PKB.flat(ix0,ix1,.27,z1+1,iz1,6);spots.parkedPolice.push([cx-6,z1+7,Math.PI/2],[cx+6,z1+7,Math.PI/2]);
    shieldSigns.push(['CẢNH SÁT',cx,10,z1+.06,0,12,2,{fg:'#ffffff',size:70,bg:'#1f3a75'}]);
    SP.police={x:cx,z:iz1+1.5};SP.policeDoor={x:cx,z:z1+1.4};props.door.push([cx,.25,z1+.05,2.4,3,.12,'#1b2433']);
  }else if(d==='hospital'){
    const x0=ix0+2,x1=ix1-2,z0=iz0+2,z1=iz1-9;FB.white.box(x0,x1,.25,21.8,z0,z1,{top:RB});colB(x0,x1,z0,z1,22);
    shieldSigns.push(['BỆNH VIỆN',cx,18,z1+.06,0,14,2.2,{fg:'#d62828',size:70,bg:'#ffffff'}]);
    SP.hospital={x:cx,z:iz1+1.5};SP.hospitalDoor={x:cx,z:z1+1.4};props.door.push([cx,.25,z1+.05,3,3,.12,'#8fb8d0']);
    mbox(cx-4,cx+4,3.4,3.7,z1,z1+3,'#d62828');
  }else if(d==='tube'){
    // Vietnamese tube houses: narrow, deep, different heights and colours, two rows back to back
    for(const row of[0,1]){let x=ix0;while(x<ix1-3.5){const w=Math.min(sr(4,6.2),ix1-x);const dep=sr(13,19),fl=Math.floor(sr(2,5.99)),h=.25+fl*3.2;const key=spick(['aptPink','aptMint','aptPeach','aptCream','aptLav','decoYellow','decoTeal']);
      const z0=row?iz1-dep:iz0,z1=row?iz1:iz0+dep;FB[key].box(x+.05,x+w-.05,.25,h,z0,z1,{top:RB,uo:sr(0,1)});colB(x,x+w,z0,z1,h);
      const fz=row?z1:z0,s=row?1:-1;mbox(x+.3,x+w-.3,3.2,3.45,row?fz:fz-1.6,row?fz+1.6:fz,spick(['#e63946','#2a9d8f','#e9c46a','#3a86ff','#f4a261','#6c757d']));
      for(let f=1;f<fl;f++)mbox(x+.4,x+w-.4,.25+f*3.2,.25+f*3.2+.12,row?fz:fz-.9,row?fz+.9:fz,'#d8d8d8');
      if(sr(0,1)<.5)props.ac.push([x+w/2,h,(z0+z1)/2]);props.door.push([x+w/2,.25,fz+s*.04,1.6,2.4,.1,spick(['#3b3b3b','#6b4428','#28536b'])]);GDOORS.push({id:'d'+GDOORS.length,x:x+w/2,z:fz+s*1.3,h:row?0:Math.PI,room:'flat'});x+=w;}}
  }else if(d==='school'){
    const h=.25+3*FLOOR,k='aptCream';
    FB[k].box(ix0+1,ix1-1,.25,h,iz0+1,iz0+12,{top:RB});colB(ix0+1,ix1-1,iz0+1,iz0+12,h);
    FB[k].box(ix0+1,ix0+10,.25,h,iz0+12,iz1-16,{top:RB});colB(ix0+1,ix0+10,iz0+12,iz1-16,h);
    FB[k].box(ix1-10,ix1-1,.25,h,iz0+12,iz1-16,{top:RB});colB(ix1-10,ix1-1,iz0+12,iz1-16,h);
    shieldSigns.push(['TRƯỜNG THPT NEXUS',cx,h-2,iz0+12.07,0,20,2.2,{fg:'#1d3557',bg:'#f1faee',size:60}]);
    mbox(cx-7,cx+7,.26,.3,iz1-14,iz1-1,'#3a6ea5');for(const s of[-1,1]){mbox(cx+s*6.6-.1,cx+s*6.6+.1,.3,3.4,cz+14,cz+14.2,'#eeeeee');}
    for(const z of[iz1-13.5,iz1-1.5]){mbox(cx-.08,cx+.08,.3,3,z,z+.01,'#dddddd');mbox(cx-.6,cx+.6,2.6,3.4,z-.05,z+.05,'#ffffff');}
    mbox(ix1-4,ix1-3.8,.25,10,iz1-4,iz1-3.8,'#cccccc');mbox(ix1-3.8,ix1-1.6,8.6,10,iz1-3.95,iz1-3.85,'#c1f354');addCol({t:'c',x:ix1-3.9,z:iz1-3.9,r:.2});
    SP.school={x:cx,z:iz1+1.5};
  }else if(d==='stadium'){
    GRB.flat(ix0+8,ix1-8,.26,iz0+8,iz1-8,6);mbox(cx-.1,cx+.1,.27,.29,iz0+8,iz1-8,'#ffffff');
    const st=(x0,x1,z0,z1)=>{for(let t=0;t<4;t++){const fx=(x1-x0)>(z1-z0),i0=t*1.6;if(fx){const zA=z0<cz?z1-i0-1.6:z0+i0,zB=zA+1.6;mbox(x0,x1,.25,2+t*2.4,Math.min(zA,zB),Math.max(zA,zB),t%2?'#9aa3ad':'#c0c6cc');}else{const xA=x0<cx?x1-i0-1.6:x0+i0;mbox(xA,xA+1.6,.25,2+t*2.4,z0,z1,t%2?'#9aa3ad':'#c0c6cc');}}colB(x0,x1,z0,z1,10);};
    st(ix0,ix1,iz0,iz0+7);st(ix0,cx-5,iz1-7,iz1);st(cx+5,ix1,iz1-7,iz1);st(ix0,ix0+7,iz0+7,iz1-7);st(ix1-7,ix1,iz0+7,iz1-7);
    for(const[x,z]of[[ix0+1,iz0+1],[ix1-1,iz0+1],[ix0+1,iz1-1],[ix1-1,iz1-1]]){mbox(x-.3,x+.3,.25,24,z-.3,z+.3,'#5a5f66');mbox(x-1.6,x+1.6,23,25,z-.4,z+.4,'#2a2e33');props.flood.push([x,z,24]);}
    shieldSigns.push(['SÂN VẬN ĐỘNG NEXUS',cx-14,8,iz1+.07,0,14,1.8,{fg:'#c1f354',bg:'#0b0d10',size:54}]);gdoor(cx+11,iz1,0,'court',2.6,3);shieldSigns.push(['NHÀ THI ĐẤU BÓNG RỔ',cx+11,4.3,iz1+.07,0,7,1.1,{fg:'#ffffff',bg:'#1b3e7a',size:50}]);SP.arena={x:cx+11,z:iz1+1.5};SP.stadium={x:cx,z:iz1+1.5};
  }else if(d==='mall'){
    const r=shopFront(b,{key:'glassTeal',h:20,inset:1,front:16,sign:'NEXUS PLAZA',fg:'#ffffff',bg:'#7b2cbf',awn:'#ad8dff',shop:'clothes'});
    for(let k=0;k<4;k++)spots.parking.push([b.x0+10+k*12,r.z1+8]);
  }else if(d==='cars'){
    const r=shopFront(b,{key:'glassSilver',h:9,inset:2,front:20,sign:'NEXUS MOTORS',fg:'#111',bg:'#c1f354',awn:'#e9edf2',shop:'cars'});
    for(let k=0;k<3;k++)spots.display.push([cx-12+k*12,r.z1+9,Math.PI*.15]);
  }else if(d==='guns'){shopFront(b,{key:'brick',h:7,inset:8,sign:'SÚNG TẦM XA',fg:'#fff',bg:'#8f1a20',awn:'#3a3a3a',shop:'guns'});}
  else if(d==='food'){shopFront(b,{key:'aptPeach',h:10,inset:6,sign:'CƠM TẤM CÔ BA',fg:'#3a2000',bg:'#ffb703',awn:'#e63946',shop:'food'});}
  else if(d==='gym'){shopFront(b,{key:'brick',h:9,inset:4,sign:'VÕ ĐƯỜNG RỒNG XANH',fg:'#ffffff',bg:'#1b4332',awn:'#2d6a4f',shop:'gym'});}
  else if(d==='garage'){shopFront(b,{key:'brick',h:8,inset:3,front:18,sign:'GARAGE SƠN MỚI',fg:'#111',bg:'#ffd166',awn:'#555b63',shop:'garage'});}
  else if(d==='gas'){
    // gas station: canopy over pumps by the road, small shop behind
    const r=shopFront(b,{key:'decoWhite',h:5,inset:10,front:24,sign:'XĂNG NEXUS · MART',fg:'#ffffff',bg:'#e63946',awn:'#e63946',shop:'mart'});
    const z0=r.z1+6,z1=iz1-2;mbox(cx-14,cx+14,5.4,6.2,z0,z1,'#f1f1f1');mbox(cx-14,cx+14,6.2,6.5,z0,z1,'#e63946');
    for(const x of[cx-12,cx+12])for(const z of[z0+1,z1-1]){mbox(x-.25,x+.25,.25,5.4,z-.25,z+.25,'#d8d8d8');addCol({t:'c',x,z,r:.35});}
    for(const x of[cx-5,cx+5]){mbox(x-.5,x+.5,.25,1.8,(z0+z1)/2-.35,(z0+z1)/2+.35,'#2b2d42');mbox(x-.4,x+.4,1.2,1.6,(z0+z1)/2+.35,(z0+z1)/2+.37,'#c1f354');addCol({t:'c',x,z:(z0+z1)/2,r:.6});}
    props.flood.push([cx-8,(z0+z1)/2,5.2],[cx+8,(z0+z1)/2,5.2]);
  }
}
// river: water strip below street level, stone embankments, bridges with railings, one cable-stayed bridge
{const WY=-1.6,SB=new GB(),xa=-1600,xb=WATER+40;
  const wg=new T.PlaneGeometry(xb-xa,RZ1-RZ0);wg.rotateX(-Math.PI/2);const rw=new T.Mesh(wg,new T.MeshStandardMaterial({color:lin('#2a6f7f'),roughness:.15,metalness:.2,envMapIntensity:1}));rw.position.set((xa+xb)/2,WY,(RZ0+RZ1)/2);rw.receiveShadow=Q.shadows;scene.add(rw);
  SB.quad([xa,-4,RZ0],[xb,-4,RZ0],[xb,0,RZ0],[xa,0,RZ0],[0,0,1],[[xa/4,-1],[xb/4,-1],[xb/4,0],[xa/4,0]]);
  SB.quad([xb,-4,RZ1],[xa,-4,RZ1],[xa,0,RZ1],[xb,0,RZ1],[0,0,-1],[[xb/4,-1],[xa/4,-1],[xa/4,0],[xb/4,0]]);
  for(let i=0;i<=N;i++){const x=road(i);SB.box(x-RW/2,x+RW/2,-.8,0,RZ0,RZ1,{uw:4,uh:4,top:null});for(const s of[-1,1]){mbox(x+s*(RW/2-.15)-.15,x+s*(RW/2-.15)+.15,0,1.05,RZ0,RZ1,'#cfd4da');}
    for(const z of[RZ0+12,RZ1-12])SB.box(x-3,x+3,-4,-.8,z-1,z+1,{uw:4,uh:4,top:null});
    for(const z of[RZ0+8,(RZ0+RZ1)/2,RZ1-8])for(const s of[-1,1])props.lamp.push([x+s*(RW/2-.4),z,s<0?3:2]);}
  addMesh(SB.geo(),new T.MeshStandardMaterial({map:TX.walk,color:lin('#9a948a'),roughness:.95}),true);
  // cable-stayed bridge: A-frame pylon over the middle of the big bridge, fans of cables to both ends
  const bx=road(BIG_BRIDGE),bz=(RZ0+RZ1)/2,TOP=46;for(const s of[-1,1]){const g=new T.BoxGeometry(1.2,TOP+2,1.6);g.translate(0,(TOP+2)/2,0);g.rotateZ(-s*.1);MISC.push({geo:g,pos:[bx+s*(RW/2+2.4),-1,bz],color:'#e9edf2'});}
  mbox(bx-RW/2-3,bx+RW/2+3,TOP-6,TOP-4.6,bz-.8,bz+.8,'#e9edf2');
  const cp=[];for(const s of[-1,1])for(let k=1;k<=7;k++)for(const e of[-1,1]){cp.push(bx+s*(RW/2+.2),TOP-2-k*.8,bz,bx+s*(RW/2-.15),1,bz+e*(4+k*3.6));}
  const cg=new T.BufferGeometry();cg.setAttribute('position',new T.Float32BufferAttribute(cp,3));scene.add(new T.LineSegments(cg,new T.LineBasicMaterial({color:lin('#f4f6f8')})));
  SP.bigBridge={x:bx,z:bz};}
// ground pieces around the city and river, sand split by the river mouth
{const cx0=road(0)-RW/2,cx1=SAND0,cz0=road(0)-RW/2,cz1=road(N)+RW/2,G=new GB(),S=new GB(),R=new GB();
  G.flat(-1600,cx1,-.05,-1700,cz0,20);G.flat(-1600,cx0,-.05,cz0,RZ0,20);G.flat(-1600,cx0,-.05,RZ1,cz1,20);
  const ggr=addMesh(G.geo(),new T.MeshStandardMaterial({map:TX.grass,color:lin('#9fb08a'),roughness:1}),false);
  for(let j=0;j<=N;j++)R.flat(cx0,SAND0,0,road(j)-RW/2,road(j)+RW/2,14);
  for(let i=0;i<=N;i++)for(let s=0;s<N;s++)R.flat(road(i)-RW/2,road(i)+RW/2,0,road(s)+RW/2,road(s+1)-RW/2,14);
  for(const b of blocks)if(b.d!=='river')for(const[ax,az]of[[b.x0,b.z0],[b.x1-CRAD,b.z0],[b.x0,b.z1-CRAD],[b.x1-CRAD,b.z1-CRAD]])R.flat(ax,ax+CRAD,0,az,az+CRAD,14);
  addMesh(R.geo(),ASPH=new T.MeshStandardMaterial({map:TX.asphalt,roughness:.92}),false);
  addCol({t:'b',x0:EXT.x0-5,x1:-HALF-45,z0:RZ0,z1:RZ1,h:.3});addCol({t:'b',x0:-HALF-5.5,x1:cx0+.4,z0:RZ0,z1:RZ1,h:.3});addCol({t:'b',x0:SAND0-.4,x1:HALF+5.5,z0:RZ0,z1:RZ1,h:.3});addCol({t:'b',x0:HALF+45,x1:EXT.x1+5,z0:RZ0,z1:RZ1,h:.3});}
// meshes for static city
function addMesh(geo,m,cast){const me=new T.Mesh(geo,m);me.castShadow=!!cast&&Q.shadows;me.receiveShadow=Q.shadows;scene.add(me);return me;}
/* ---------- the sea (east and south) and curved beaches ---------- */
const shoreE=z=>WATER+8+16*Math.sin(z*.011+.7)+8*Math.sin(z*.029+2.1)+28*Math.exp(-Math.pow((z+HALF-96)/80,2));
const shoreS=x=>HALF+64+14*Math.sin(x*.012+1.3)+7*Math.sin(x*.033);
const CZ1=road(N)+RW/2;
/* sand height: dry and level near the city, sloping under the water past the shore */
const HWY_D0=HALF+26;function hwySD(x,z){const D=HWY_D0,R=46,qx=Math.abs(x)-(D-R),qz=Math.abs(z)-(D-R);return Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-R;}
function beachH(x,z){const dE=x-shoreE(z),dS=x<SAND0+30?z-shoreS(x):-1e9,d=Math.max(dE,dS);
  const rE=x>=SAND0?clamp((x-SAND0)/6,0,1):0,rS=z>=CZ1?clamp((z-CZ1)/6,0,1):0,hb=clamp((Math.abs(hwySD(x,z))-20)/5,0,1),dry=.02+.23*Math.max(rE,rS)*hb,y=dry-Math.max(0,d+10)*.055;
  return y>-3?y:Math.max(-46,-3-(d-44.5)*.13+(d>70?Math.sin(x*.021)*Math.cos(z*.017)*2.2*Math.min(1,(d-70)/60):0));}
/* one water grid shaped like an L: everything east of the beach plus everything south of the city */
const WST=MOBILE?48:24,WX0=-1600,WX1=WATER+1400,WZ0=-1700,WZ1=2000,WNX=Math.round((WX1-WX0)/WST)+1,WNZ=Math.round((WZ1-WZ0)/WST)+1;
const waterG=new T.BufferGeometry();
{const pos=[],idx=[];for(let iz=0;iz<WNZ;iz++)for(let ix=0;ix<WNX;ix++)pos.push(WX0+ix*WST,0,WZ0+iz*WST);
  const wet=(x,z)=>x>WATER+88||z>HALF+148||(beachH(x,z)<.05&&Math.abs(hwySD(x,z))>21.5),sea=(x,z)=>(z>RZ0-2&&z<RZ1+2&&x>SAND0-1&&z<CZ1)||((x>SAND0+4||z>CZ1+4)&&(wet(x-WST/2,z-WST/2)||wet(x+WST/2,z-WST/2)||wet(x-WST/2,z+WST/2)||wet(x+WST/2,z+WST/2)));
  for(let iz=0;iz<WNZ-1;iz++)for(let ix=0;ix<WNX-1;ix++){const x=WX0+(ix+.5)*WST,z=WZ0+(iz+.5)*WST;if(!sea(x,z))continue;const a=iz*WNX+ix,b=a+1,c=a+WNX,d=c+1;idx.push(a,c,b,b,c,d);}
  waterG.setAttribute('position',new T.Float32BufferAttribute(pos,3));waterG.setIndex(idx);waterG.computeVertexNormals();waterG.computeBoundingSphere();}
const water=new T.Mesh(waterG,new T.MeshStandardMaterial({color:lin('#1d7f99'),roughness:.12,metalness:.25,envMapIntensity:1.1,transparent:true,opacity:.95,side:T.DoubleSide}));water.position.set(0,.02,0);water.receiveShadow=Q.shadows;water.frustumCulled=false;scene.add(water);water.material.userData.envBase=1.1;hdrReg(water.material);
const waterBase=Float32Array.from(waterG.attributes.position.array);
/* beach mesh: east strip and south strip, wet sand darker near the waterline; the river mouth stays open */
{const pos=[],uv=[],col=[],idx=[];const dry=new T.Color('#ffffff'),wet=new T.Color('#b39673'),cc=new T.Color();
  const grid=(x0,x1,z0,z1,st,skip)=>{const nx=Math.round((x1-x0)/st)+1,nz=Math.round((z1-z0)/st)+1,o=pos.length/3;
    for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){const x=x0+ix*st,z=z0+iz*st,y=beachH(x,z);pos.push(x,y,z);uv.push(x/6,z/6);cc.copy(dry).lerp(wet,clamp((.32-y)/.3,0,1));col.push(cc.r,cc.g,cc.b);}
    for(let iz=0;iz<nz-1;iz++)for(let ix=0;ix<nx-1;ix++){const z=z0+(iz+.5)*st;if(skip&&skip(z))continue;const a=o+iz*nx+ix,b=a+1,c=a+nx,d=c+1;idx.push(a,c,b,b,c,d);}};
  grid(SAND0,WATER+90,-1700,CZ1,3,z=>z>RZ0-1&&z<RZ1+1);
  grid(-1600,WATER+90,CZ1,HALF+150,3);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  const m=addMesh(g,new T.MeshStandardMaterial({map:TX.sand,vertexColors:true,roughness:1}),false);m.frustumCulled=false;}
/* foam: a soft white band along the waterline that breathes in and out */
const foamTex=makeTex(256,64,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<900;i++){const y=h*.5+(Math.random()-.5)*h*.8*Math.random();g.fillStyle=`rgba(255,255,255,${.15+Math.random()*.5})`;g.fillRect(Math.random()*w,y,2+Math.random()*7,1+Math.random()*2);}
  const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
const foamMat=new T.MeshBasicMaterial({map:foamTex,transparent:true,opacity:.6,depthWrite:false,fog:true,polygonOffset:true,polygonOffsetFactor:-3});
{const gb=new GB(),W=2.6;let u=0;const line=[];
  for(let z=-1700;z<CZ1;z+=4){if(z>RZ0-6&&z<RZ1+6){if(line.length){addFoam(line);line.length=0;}continue;}line.push([shoreE(z)-8.2,z]);}
  for(let x=shoreE(CZ1)-8.2;x>-1600;x-=4)line.push([x,shoreS(x)-8.2]);
  addFoam(line);
  function addFoam(L){for(let k=0;k<L.length-1;k++){const a=L[k],b=L[k+1],tx=b[0]-a[0],tz=b[1]-a[1],l=hyp(tx,tz)||1,nx=-tz/l*W,nz=tx/l*W;const y=.2;
      const v=[[a[0]-nx,y,a[1]-nz],[b[0]-nx,y,b[1]-nz],[b[0]+nx,y,b[1]+nz],[a[0]+nx,y,a[1]+nz]];const cr=(v[1][0]-v[0][0])*(v[3][2]-v[0][2])-(v[1][2]-v[0][2])*(v[3][0]-v[0][0]);const q=cr<0?v:[v[0],v[3],v[2],v[1]];
      const u0=u/12,u1=(u+l)/12;gb.quad(q[0],q[1],q[2],q[3],[0,1,0],cr<0?[[u0,0],[u1,0],[u1,1],[u0,1]]:[[u0,0],[u0,1],[u1,1],[u1,0]]);u+=l;}}
  const m=new T.Mesh(gb.geo(),foamMat);m.frustumCulled=false;m.renderOrder=2;scene.add(m);}
function foamUpdate(){foamTex.offset.y=Math.sin(time*.9)*.18;foamTex.offset.x+=.0006;foamMat.opacity=.42+.22*Math.sin(time*.9+1);}
addMesh(SWB.geo(),new T.MeshStandardMaterial({map:TX.walk,roughness:.9}),false);
addMesh(GRB.geo(),new T.MeshStandardMaterial({map:TX.grass,roughness:1}),false);
if(PKB.p.length)addMesh(PKB.geo(),new T.MeshStandardMaterial({map:TX.asphalt,roughness:.95}),false);
if(DRB.p.length)addMesh(DRB.geo(),new T.MeshStandardMaterial({map:TX.walk,roughness:.9}),false);
for(const k in FB)if(FB[k].p.length)addMesh(FB[k].geo(),FAC[k],true);buildDetails();
addMesh(RB.geo(),ROOF,true);
for(const k in SHB)if(SHB[k].p.length)addMesh(SHB[k].geo(),SHINGLE[k],true);
for(const s of shieldSigns)sign(...s);
if(MISC.length)addMesh(buildVC(MISC),new T.MeshStandardMaterial({vertexColors:true,roughness:.75}),true);
if(GLB.p.length)addMesh(GLB.geo(),GLASS,false);
// road markings
{const Y=new GB(),Wt=new GB();const yv=.03;
  for(let k=0;k<=N;k++){const c=road(k);for(let s=0;s<N;s++){const a=road(s)+RW/2+2,b=road(s+1)-RW/2-2;
      Y.flat(c-.22,c-.08,yv,a,b,99);Y.flat(c+.08,c+.22,yv,a,b,99);Y.flat(a,b,yv,c-.22,c-.08,99);Y.flat(a,b,yv,c+.08,c+.22,99);
      Wt.flat(c-RW/2+.3,c-.3,yv,b-.6,b-.2,99);Wt.flat(c+.3,c+RW/2-.3,yv,a+.2,a+.6,99);Wt.flat(b-.6,b-.2,yv,c+.3,c+RW/2-.3,99);Wt.flat(a+.2,a+.6,yv,c-RW/2+.3,c-.3,99);
    }
    for(let s=0;s<=N;s++){const zc=road(s);for(let q=-RW/2+1;q<RW/2-1;q+=1.6){Wt.flat(c+q,c+q+.8,yv,zc+RW/2-.2+.4,zc+RW/2+1.8,99);Wt.flat(c+q,c+q+.8,yv,zc-RW/2-1.8,zc-RW/2-.2,99);Wt.flat(zc+RW/2+.2,zc+RW/2+1.8,yv,c+q,c+q+.8,99);Wt.flat(zc-RW/2-1.8,zc-RW/2-.2,yv,c+q,c+q+.8,99);}}
  }
  addMesh(Y.geo(),mat('#e8c24a',.7),false);addMesh(Wt.geo(),mat('#e9e6df',.7),false);}
// instanced props
const dummy=new T.Object3D();const LIM={},LAMPS=[];let LAMPGLOW=null;
/* ===================== OPEN SEA: the floor keeps going down past the beaches (to about 46 m), reefs, kelp, fish, turtles, rays, a whale and a shipwreck ===================== */
const SEA={x0:WX0+40,x1:WX1-40,z0:WZ0+40,z1:WZ1-40,uw:false,reefs:[],kelp:null,kelpL:[],fish:null,schools:[],big:[],chests:[],wreck:null};
function seaWave(x,z){return Math.sin(x*.06+time*1.3)*.08+Math.cos(z*.05+time*.9)*.06+Math.sin((x+z)*.13+time*2.1)*.04+.02;}
function onPad(x,z){for(let i=0;i<PADS.length;i++){const p=PADS[i];if(x>p.x0-.3&&x<p.x1+.3&&z>p.z0-.3&&z<p.z1+.3)return true;}return false;}
/* the height of the sea floor at x,z, or null where it is land, a quay, a pier, the river or the airport */
function seaZone(x,z){if(x>SEA.x1||z>SEA.z1||x<SEA.x0||z<SEA.z0||(x<SAND0&&z<CZ1))return false;if(z>RZ0-3&&z<RZ1+3&&x<WATER+60)return false;return!(inAirport(x,z)||inHZ(x,z)||(inWild(x,z)&&beachH(x,z)>-.06)||onPad(x,z));}
function seaFloorAt(x,z){if(x>SEA.x1||z>SEA.z1||x<SEA.x0||z<SEA.z0)return null;if(x<SAND0&&z<CZ1)return null;
  if(z>RZ0-3&&z<RZ1+3&&x<WATER+60)return null;if(inAirport(x,z)||inHZ(x,z)||onPad(x,z))return null;
  const y=beachH(x,z);return y<-.06?y:null;}
/* deep floor mesh beyond the beach strips: sand in the shallows, blue-green silt further out */
{const st=MOBILE?32:16,pos=[],col=[],uv=[],idx=[],c=new T.Color(),cS=new T.Color('#e3d2a6'),cD=new T.Color('#5d8f93'),cR=new T.Color('#8a9a6a');
  const part=(x0,x1,z0,z1)=>{const nx=Math.round((x1-x0)/st)+1,nz=Math.round((z1-z0)/st)+1,o=pos.length/3;
    for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){const x=x0+ix*st,z=z0+iz*st,y=beachH(x,z)-.04;pos.push(x,y,z);uv.push(x/7,z/7);c.copy(cS).lerp(cD,clamp((-y-4)/32,0,1));if(Math.sin(x*.05)*Math.cos(z*.043)>.5)c.lerp(cR,.3);col.push(c.r,c.g,c.b);}
    for(let iz=0;iz<nz-1;iz++)for(let ix=0;ix<nx-1;ix++){const a=o+iz*nx+ix,b=a+1,cc=a+nx,d=cc+1;idx.push(a,cc,b,b,cc,d);}};
  part(WATER+86,WX1,WZ0,WZ1);part(WX0,WATER+86,HALF+146,WZ1);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({map:TX.sand,vertexColors:true,roughness:1}));m.receiveShadow=false;scene.add(m);}
/* reefs: clusters of coral, rocks and kelp on the slope, placed the same way every time */
{const SR=(()=>{let s=4242;return()=>{s=(s*16807)%2147483647;return s/2147483647;};})(),sr=(a,b)=>a+SR()*(b-a);
  const spot=(mn,mx)=>{for(let k=0;k<60;k++){const east=SR()<.6,x=east?WATER+25+SR()*560:-760+SR()*1560,z=east?-980+SR()*1560:HALF+60+SR()*560;
      if(x>AP.x0-40&&x<AP.x1+40&&z>AP.z0-40&&z<AP.z1+40)continue;if(Math.abs(x-WATER-60)<20&&Math.abs(z-(HALF-70))<12)continue;const y=seaFloorAt(x,z);if(y!=null&&y<-mn&&y>-mx)return[x,y,z];}return null;};
  const CC=['#ff6f61','#ff9f1c','#f15bb5','#9b5de5','#00bbf9','#fee440','#e76f51','#2ec4b6','#ff477e','#ffd6a5'];
  const brain=[],branch=[],fan=[],tube=[],rock=[],kelp=[],star=[];
  for(let r=0;r<(MOBILE?45:85);r++){const p=spot(3.5,30);if(!p)continue;SEA.reefs.push({x:p[0],y:p[1],z:p[2]});const n=MOBILE?7:13;
    for(let i=0;i<n;i++){const a=SR()*6.283,d=SR()*9,x=p[0]+Math.cos(a)*d,z=p[2]+Math.sin(a)*d,y=seaFloorAt(x,z);if(y==null)continue;const q={x,y,z,s:sr(.5,1.5),r:SR()*6.283,c:CC[(SR()*CC.length)|0]},t=SR();
      if(t>=.8&&t<.92)q.c=SR()<.5?'#6b6f73':'#585c55';(t<.24?brain:t<.5?branch:t<.66?fan:t<.8?tube:t<.92?rock:star).push(q);}
    for(let i=0;i<(MOBILE?3:7);i++){const a=SR()*6.283,d=4+SR()*10,x=p[0]+Math.cos(a)*d,z=p[2]+Math.sin(a)*d,y=seaFloorAt(x,z);if(y!=null&&y<-3)kelp.push({x,y,z,s:Math.min(-y-1.2,sr(3,9)),r:SR()*6.283,p:SR()*6});}}
  for(let i=0;i<(MOBILE?60:140);i++){const p=spot(2.5,46);if(p)rock.push({x:p[0],y:p[1],z:p[2],s:sr(.6,2.6),r:SR()*6.283,c:SR()<.5?'#6b6f73':'#585c55'});}
  const cm=new T.MeshStandardMaterial({roughness:.75,metalness:0}),cc=new T.Color();
  const put=(geo,list,fn,sh)=>{if(!list.length)return null;const im=new T.InstancedMesh(geo,sh||cm,list.length);list.forEach((q,i)=>{dummy.position.set(q.x,q.y,q.z);dummy.rotation.set(0,q.r,0);dummy.scale.setScalar(q.s);if(fn)fn(q,dummy);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);cc.set(q.c||'#3f8f4a');im.setColorAt(i,cc);});im.instanceColor.needsUpdate=true;scene.add(im);return im;};
  put(new T.SphereGeometry(.8,12,8,0,6.283,0,Math.PI/2).scale(1,.75,1),brain);
  {const L=[];for(let k=0;k<6;k++){const g=new T.CylinderGeometry(.05,.11,1.3,6);g.translate(0,.65,0);g.rotateZ((k%3-1)*.45);g.rotateY(k*1.05);L.push(g);const g2=new T.CylinderGeometry(.035,.06,.7,6);g2.translate(0,.35,0);g2.rotateZ(.7);g2.rotateY(k*1.05+.4);g2.translate(Math.sin(k*1.05)*.3,.8,Math.cos(k*1.05)*.3);L.push(g2);}put(mergeGeos(L),branch);}
  put(new T.CircleGeometry(.9,14,0,Math.PI).translate(0,.1,0),fan,null,new T.MeshStandardMaterial({roughness:.8,side:T.DoubleSide}));
  {const L=[];for(let k=0;k<7;k++){const h=.5+((k*37)%10)/10;const g=new T.CylinderGeometry(.09,.07,h,8,1,true);g.translate(Math.sin(k*2.3)*.25,h/2,Math.cos(k*2.3)*.25);L.push(g);}put(mergeGeos(L),tube,null,new T.MeshStandardMaterial({roughness:.7,side:T.DoubleSide}));}
  put(new T.DodecahedronGeometry(.9,0).scale(1,.6,1),rock);
  {const sh=new T.Shape();for(let k=0;k<10;k++){const a=k/10*6.283,r=k%2?.12:.32;sh[k?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}const g=new T.ExtrudeGeometry(sh,{depth:.05,bevelEnabled:false});g.rotateX(-Math.PI/2);g.translate(0,.05,0);put(g,star);}
  /* kelp: tall ribbons that sway while you are under water */
  if(kelp.length){const g=new T.PlaneGeometry(.35,1,1,4);g.translate(0,.5,0);const im=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:lin('#4f7d2a'),roughness:.8,side:T.DoubleSide,transparent:true,opacity:.92}),kelp.length);im.instanceMatrix.setUsage(T.DynamicDrawUsage);SEA.kelp=im;SEA.kelpL=kelp;scene.add(im);seaKelp(0);}
  /* fish: one instanced mesh, drawn as schools around the reefs nearest the camera */
  {const b=new T.SphereGeometry(.16,8,6);b.scale(.55,.8,1.5);const t=new T.ConeGeometry(.12,.22,4);t.rotateX(-Math.PI/2);t.translate(0,0,-.3);const NF=MOBILE?60:150;
    const im=new T.InstancedMesh(mergeGeos([b,t]),new T.MeshStandardMaterial({roughness:.35,metalness:.25}),NF);im.instanceMatrix.setUsage(T.DynamicDrawUsage);im.frustumCulled=false;
    const FC=['#ffb703','#fb8500','#8ecae6','#219ebc','#ff70a6','#e9ff70','#c0c0c8','#70d6ff'];for(let i=0;i<NF;i++){cc.set(FC[Math.floor(i/15)%FC.length]);im.setColorAt(i,cc);}im.instanceColor.needsUpdate=true;im.visible=false;scene.add(im);SEA.fish=im;}
  /* big animals: sea turtles, manta rays and one whale far out */
  const mk=(parts)=>{const g=new T.Group();g.add(new T.Mesh(buildVC(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.7})));g.visible=false;scene.add(g);return g;};
  const turtle=()=>mk([{geo:new T.SphereGeometry(.7,12,8).scale(1,.38,1.25),pos:[0,0,0],color:'#6b7f3a'},{geo:new T.SphereGeometry(.22,10,8),pos:[0,0,1],color:'#a3a15a'},{geo:new T.BoxGeometry(1.1,.06,.35).rotateY(.5),pos:[-.75,-.05,.35],color:'#8a8f4e'},{geo:new T.BoxGeometry(1.1,.06,.35).rotateY(-.5),pos:[.75,-.05,.35],color:'#8a8f4e'},{geo:new T.BoxGeometry(.5,.05,.25),pos:[-.45,-.05,-.75],color:'#8a8f4e'},{geo:new T.BoxGeometry(.5,.05,.25),pos:[.45,-.05,-.75],color:'#8a8f4e'}]);
  const ray=()=>mk([{geo:new T.SphereGeometry(1,14,6).scale(1.8,.12,1),pos:[0,0,0],color:'#2b3440'},{geo:new T.CylinderGeometry(.03,.06,2.2,5).rotateX(Math.PI/2),pos:[0,0,-1.9],color:'#1b2229'}]);
  const whale=()=>mk([{geo:new T.SphereGeometry(2.2,16,12).scale(1,.9,4.2),pos:[0,0,0],color:'#3c4f63'},{geo:new T.SphereGeometry(2.05,16,12).scale(.95,.5,3.9),pos:[0,-.75,.4],color:'#c7ccd1'},{geo:new T.BoxGeometry(6.5,.25,1.6),pos:[0,-.2,-8.6],color:'#33465a'},{geo:new T.BoxGeometry(3.4,.18,1.1).rotateY(.35),pos:[-2.4,-.9,2.2],color:'#33465a'},{geo:new T.BoxGeometry(3.4,.18,1.1).rotateY(-.35),pos:[2.4,-.9,2.2],color:'#33465a'}]);
  for(let i=0;i<(MOBILE?3:6);i++){const r=SEA.reefs[(i*7)%Math.max(1,SEA.reefs.length)];if(r)SEA.big.push({g:turtle(),x:r.x,z:r.z,y:r.y+2.2,R:sr(10,22),v:sr(.05,.09)*(SR()<.5?-1:1),a:SR()*6.283,bob:.6});}
  for(let i=0;i<(MOBILE?2:4);i++){const r=SEA.reefs[(i*11+3)%Math.max(1,SEA.reefs.length)];if(r)SEA.big.push({g:ray(),x:r.x,z:r.z,y:r.y+3.5,R:sr(16,30),v:sr(.04,.07)*(SR()<.5?-1:1),a:SR()*6.283,bob:.4,flap:1});}
  SEA.big.push({g:whale(),x:WATER+430,z:-140,y:-24,R:120,v:.022,a:0,bob:1.2});
  /* a sunken cargo ship lying on its side, with a treasure chest beside it; two more chests hidden on reefs */
  {const wx=WATER+250,wz=150,wy=seaFloorAt(wx,wz)||-28,g=new T.Group();g.position.set(wx,wy,wz);g.rotation.set(.12,.7,.38);
    g.add(new T.Mesh(buildVC([{geo:new T.BoxGeometry(7,4.2,34),pos:[0,1.6,0],color:'#5a3e2e'},{geo:new T.CylinderGeometry(0,3.5,7,4).rotateX(Math.PI/2).rotateY(Math.PI/4).scale(1,.85,1),pos:[0,1.9,20.5],color:'#5a3e2e'},{geo:new T.BoxGeometry(6.6,.2,33),pos:[0,3.75,0],color:'#6f5a43'},
      {geo:new T.BoxGeometry(5,3.2,6),pos:[0,5.4,-10],color:'#7d6e5c'},{geo:new T.BoxGeometry(5.2,.3,6.3),pos:[0,7.1,-10],color:'#5f5548'},{geo:new T.CylinderGeometry(.25,.32,11,8),pos:[0,9,3],color:'#4a3a2c'},{geo:new T.CylinderGeometry(.2,.28,6,8).rotateZ(1.1),pos:[2.4,6.4,11],color:'#4a3a2c'},
      {geo:new T.CylinderGeometry(.9,1,3.4,10),pos:[0,6.8,-4],color:'#6a2f22'},{geo:new T.BoxGeometry(6.8,1.4,34.2),pos:[0,-.1,0],color:'#2f4a3a'}]),new T.MeshStandardMaterial({vertexColors:true,roughness:.95})));
    scene.add(g);SEA.wreck={x:wx,z:wz,y:wy};addCol({t:'c',x:wx,z:wz,r:5.5});
    const cs=[[wx+9,wz-6,15000],[0,0,4000],[0,0,8000]];const r1=SEA.reefs[5],r2=SEA.reefs[23];if(r1){cs[1][0]=r1.x+3;cs[1][1]=r1.z+2;}if(r2){cs[2][0]=r2.x-3;cs[2][1]=r2.z+1;}
    cs.forEach(([x,z,v],i)=>{if(!x)return;const y=seaFloorAt(x,z);if(y==null)return;const c=new T.Group();c.position.set(x,y,z);c.rotation.y=i*1.3;
      c.add(new T.Mesh(buildVC([{geo:new T.BoxGeometry(1.2,.6,.8),pos:[0,.3,0],color:'#7a4a22'},{geo:new T.BoxGeometry(1.26,.08,.86),pos:[0,.15,0],color:'#c9a227'},{geo:new T.BoxGeometry(1.26,.08,.86),pos:[0,.5,0],color:'#c9a227'}]),new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.3})));
      const lid=new T.Mesh(buildVC([{geo:new T.CylinderGeometry(.4,.4,1.2,10,1,false,0,Math.PI).rotateZ(Math.PI/2),pos:[0,0,0],color:'#7a4a22'}]),new T.MeshStandardMaterial({vertexColors:true,roughness:.6}));lid.position.set(0,.6,-.0);const lp=new T.Group();lp.position.set(0,0,-.4);lid.position.set(0,.6,.4);lp.add(lid);c.add(lp);
      const gl=new T.Mesh(new T.SphereGeometry(.35,10,8),new T.MeshBasicMaterial({color:lin('#ffd76a'),transparent:true,opacity:.7,toneMapped:false}));gl.position.y=.7;c.add(gl);scene.add(c);SEA.chests.push({i,x,y,z,v,lid:lp,gl});});}}
function seaKelp(t){const im=SEA.kelp;if(!im)return;SEA.kelpL.forEach((q,i)=>{dummy.position.set(q.x,q.y,q.z);dummy.rotation.set(Math.sin(t*.8+q.p)*.12,q.r,Math.cos(t*.6+q.p)*.1);dummy.scale.set(1,q.s,1);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);});im.instanceMatrix.needsUpdate=true;}
let seaLifeT=0;
function seaLifeTick(dt){const cp=camera.position,near=cp.x>SAND0-40||cp.z>CZ1-40;if(!near){if(SEA.fish)SEA.fish.visible=false;for(const b of SEA.big)b.g.visible=false;return;}
  const under=SEA.uw||P.swim;seaLifeT+=dt;
  if(under&&SEA.kelp)seaKelp(time);
  for(const b of SEA.big){const d=hyp(b.x-cp.x,b.z-cp.z);b.g.visible=under&&d<b.R+160;if(!b.g.visible)continue;b.a+=b.v*dt;const x=b.x+Math.cos(b.a)*b.R,z=b.z+Math.sin(b.a)*b.R,fl=seaFloorAt(x,z);
    const y=Math.min(fl==null?b.y:Math.max(b.y,fl+1.2),-1.5)+Math.sin(time*.5+b.R)*b.bob;b.g.position.set(x,y,z);b.g.rotation.set(0,-b.a+(b.v>0?0:Math.PI),b.flap?Math.sin(time*1.6)*.15:0);}
  const im=SEA.fish;if(!im)return;if(!under){im.visible=false;return;}im.visible=true;
  const rs=SEA.reefs.map(r=>[hyp(r.x-cp.x,r.z-cp.z),r]).sort((a,b)=>a[0]-b[0]).slice(0,Math.ceil(im.count/15));
  for(let i=0;i<im.count;i++){const s=rs[Math.floor(i/15)];if(!s||s[0]>140){dummy.position.set(0,-999,0);dummy.scale.setScalar(.001);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);continue;}
    const r=s[1],k=i%15,sp=.35+(Math.floor(i/15)%3)*.12,a=time*sp+k*.42+r.x,R=4+(k%5)*.6+Math.sin(time*.3+r.z)*1.5,y=Math.min(-1,r.y+2.2+(k%4)*.45+Math.sin(time*.9+k)*.3);
    dummy.position.set(r.x+Math.cos(a)*R,y,r.z+Math.sin(a)*R);dummy.rotation.set(0,-a,0);dummy.scale.setScalar(.8+((i*7)%5)*.15);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);}
  im.instanceMatrix.needsUpdate=true;
  for(const c of SEA.chests){const got=(save.chests||[]).includes(c.i);c.lid.rotation.x=got?-1.2:0;c.gl.visible=!got;if(!got)c.gl.scale.setScalar(1+Math.sin(time*3+c.i)*.15);}}
function inst(geo,m,list,fn,cast){if(!list.length)return null;const im=new T.InstancedMesh(geo,m,list.length);list.forEach((p,i)=>{dummy.position.set(0,0,0);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);fn(p,dummy,i);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);});im.castShadow=!!cast&&Q.shadows;im.receiveShadow=Q.shadows;scene.add(im);return im;}
{const pole=new T.CylinderGeometry(.08,.12,6.2,8);pole.translate(0,3.1,0);const arm=new T.BoxGeometry(.1,.1,1.6);arm.translate(0,6.1,.75);const head=new T.BoxGeometry(.45,.18,.7);head.translate(0,6.0,1.45);
  const rot=s=>s===0?Math.PI:s===1?0:s===2?-Math.PI/2:Math.PI/2;
  const place=(p,d)=>{d.position.set(p[0],.25,p[1]);d.rotation.y=rot(p[2]);};
  LIM.pole=inst(pole,mat('#3a3d42',.5,.6),props.lamp,place,true);LIM.arm=inst(arm,mat('#3a3d42',.5,.6),props.lamp,place,false);LIM.head=inst(head,emat('#ffd9a0',1.6),props.lamp,place,false);LIM.off=inst(head,mat('#2a2c30',.6,.5),props.lamp,(p,d)=>{d.position.set(p[0],-60,p[1]);d.scale.set(.001,.001,.001);},false);for(const k in LIM)if(LIM[k]){LIM[k].frustumCulled=false;LIM[k].instanceMatrix.setUsage(T.DynamicDrawUsage);}props.lamp.forEach((p,i)=>{const col=p[3]||addCol({t:'c',x:p[0],z:p[1],r:.2});col.lamp=i;LAMPS.push({i,x:p[0],z:p[1],s:p[2],col,down:0,t:0,ang:0,yaw:rot(p[2])});});}
{const tr=new T.CylinderGeometry(.18,.32,8.5,7,8);const p=tr.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)+4.25;p.setX(i,p.getX(i)+Math.pow(y/8.5,2)*1.1);}tr.translate(0,4.25,0);tr.computeVertexNormals();
  const fr=[];for(let k=0;k<9;k++){const g=new T.PlaneGeometry(1.25,4.2,1,6);const q=g.attributes.position;for(let i=0;i<q.count;i++){const v=(q.getY(i)+2.1)/4.2;q.setZ(i,-v*v*1.6);}g.translate(0,2.1,0);g.rotateX(-Math.PI/2+.5);g.rotateY(k/9*Math.PI*2+rnd(-.2,.2));g.translate(1.1,8.5,0);fr.push(g);}
  const frG=mergeGeos(fr);frG.computeVertexNormals();
  const place=(p,d,i)=>{d.position.set(p[0],.25,p[1]);d.rotation.y=(i*2.39)%6.28;const s=.85+((i*37)%30)/100;d.scale.set(s,s,s);};
  inst(tr,mat('#8a6a4a',.95),props.palm,place,true);
  inst(frG,new T.MeshStandardMaterial({map:TX.leaf,alphaTest:.45,side:T.DoubleSide,roughness:.8}),props.palm,place,true);
  for(const p of props.palm)addCol({t:'c',x:p[0]+.6,z:p[1],r:.35});}
{const g=new T.CylinderGeometry(1.1,1.1,2.4,12);g.translate(0,1.2,0);inst(g,mat('#9a9ca0',.6,.4),props.tank,(p,d)=>d.position.set(p[0],p[1],p[2]),true);
  const a=new T.BoxGeometry(2.2,1.3,1.6);a.translate(0,.65,0);inst(a,mat('#b9bbbe',.6,.3),props.ac,(p,d)=>d.position.set(p[0],p[1],p[2]),true);
  const hb=new T.BoxGeometry(1,1,1);hb.translate(0,.5,0);inst(hb,mat('#3f6b30',1),props.hedge,(p,d)=>{d.position.set(p[0],p[1],p[2]);d.scale.set(p[3],p[4],p[5]);},true);
  const bn=new T.BoxGeometry(1.8,.5,.55);bn.translate(0,.45,0);inst(bn,mat('#7a5232',.8),props.bench,(p,d)=>{d.position.set(p[0],.26,p[1]);d.rotation.y=p[2];},true);
  const col=new T.CylinderGeometry(.5,.55,12.8,14);col.translate(0,7,0);inst(col,mat('#eee6d6',.7),props.column,(p,d)=>d.position.set(p[0],.25,p[1]),true);
  const dg=new T.BoxGeometry(1,1,1);dg.translate(0,.5,0);if(props.door.length){const parts=[];for(const p of props.door){parts.push({geo:dg,pos:[p[0],p[1],p[2]],scale:[p[3],p[4],p[5]],color:p[6]});const tx=p[3]>p[5];parts.push({geo:dg,pos:[p[0],p[1]+p[4],p[2]],scale:[tx?p[3]+.3:p[3]+.02,.14,tx?p[5]+.02:p[5]+.3],color:'#d8d2c4'});}const m=new T.Mesh(buildVC(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.1}));m.castShadow=false;m.receiveShadow=Q.shadows;scene.add(m);}}
/* ---------- west hills: real terrain with a winding mountain road up to a lookout ---------- */
{const X0=HZ.x0,Z0=HZ.z0,ST=4,NX=Math.round((HZ.x1-X0)/ST)+1,NZ=Math.round((HZ.z1-Z0)/ST)+1;
  const ss=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
  const nz=(x,z)=>Math.sin(x*.021+z*.013)*.5+Math.sin(x*.047-z*.039+1.3)*.3+Math.sin(x*.11+z*.09+2.1)*.12;
  const mask=(x,z)=>ss(HZ.x1,HZ.x1-70,x)*ss(HZ.x0,HZ.x0+50,x)*ss(HZ.z0,HZ.z0+60,z)*ss(HZ.z1,HZ.z1-45,z);
  const PCX=-694,PCZ=184;let TOPH=60;
  const nat=(x,z)=>{const d=hyp(x-PCX,z-PCZ);const k=Math.pow(Math.max(0,1-d/340),1.3);return mask(x,z)*((TOPH+2)*k+5*nz(x,z)*Math.min(1,d/60)+3*nz(z*1.7,x*1.3));};
  /* road centre line: Catmull-Rom through hand-placed points, resampled every 2 m */
  const CP=[[-452,128],[-472,128],[-520,131],[-572,150],[-607,196],[-614,256],[-592,307],[-548,338],[-516,378],[-528,423],[-586,446],[-656,442],[-712,408],[-744,348],[-748,282],[-728,218],[-694,184]];
  const raw=[];for(let k=0;k<CP.length-1;k++){const p0=CP[Math.max(0,k-1)],p1=CP[k],p2=CP[k+1],p3=CP[Math.min(CP.length-1,k+2)];
    for(let t=0;t<1;t+=1/40){const t2=t*t,t3=t2*t;raw.push([.5*(2*p1[0]+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),.5*(2*p1[1]+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]);}}
  raw.push(CP[CP.length-1]);
  const RP=[raw[0]];let acc=0;for(let k=1;k<raw.length;k++){const a=raw[k-1],b=raw[k],l=hyp(b[0]-a[0],b[1]-a[1]);acc+=l;if(acc>=2){RP.push(b);acc=0;}}ROADX.push(RP);
  const n=RP.length,DS=2;
  /* road heights follow the hill, smoothed, with a 9 % grade limit; flat where it meets the city */
  /* road climbs evenly from the city to the summit: at most about 9 % in the steepest part */
  TOPH=Math.min(62,(n-16)*DS*.09/1.5);const h=RP.map((p,i)=>{const u=clamp((i-15)/(n-16),0,1);return TOPH*u*u*(3-2*u);});
  const TOP=h[n-1],PC=RP[n-1],PR=17;
  /* height grid: natural hill, blended into the road band and the lookout plaza */
  const HG=new Float32Array(NX*NZ),RW2=5,BL=16;
  for(let iz=0;iz<NZ;iz++)for(let ix=0;ix<NX;ix++){const x=X0+ix*ST,z=Z0+iz*ST;let v=nat(x,z),bd=1e9,bh=0;
    let bi=0;for(let i=0;i<n;i+=1){const dx=x-RP[i][0],dz=z-RP[i][1],d2=dx*dx+dz*dz;if(d2<bd){bd=d2;bi=i;}}bh=h[bi];
    for(const j of[bi-1,bi]){if(j<0||j>=n-1)continue;const ax=RP[j][0],az=RP[j][1],ex=RP[j+1][0]-ax,ez=RP[j+1][1]-az,L2=ex*ex+ez*ez||1,t=clamp(((x-ax)*ex+(z-az)*ez)/L2,0,1),qx=ax+ex*t-x,qz=az+ez*t-z,d2=qx*qx+qz*qz;if(d2<=bd){bd=d2;bh=h[j]+(h[j+1]-h[j])*t;}}
    const d=Math.sqrt(bd),reach=RW2+1.5+Math.max(10,Math.abs(v-bh)*1.8);if(d<reach){const w=1-ss(RW2+1.5,reach,d);v=v*(1-w)+bh*w;}
    const dp=hyp(x-PC[0],z-PC[1]);if(dp<PR+12){const w=1-ss(PR,PR+12,dp);v=v*(1-w)+TOP*w;}
    if(x>HZ.x1-8)v*=ss(HZ.x1,HZ.x1-8,x);v*=clamp((Math.abs(hwySD(x,z))-21)/18,0,1);HG[iz*NX+ix]=Math.max(.04,v);}
  HGRID={X0,Z0,ST,NX,NZ,H:HG};
  /* terrain mesh with grass, dirt near the road and rock on steep slopes */
  const pos=[],nor=[],uv=[],col=[],idx=[];const gc=new T.Color(),rock=new T.Color('#8c8478'),dirt=new T.Color('#a38c66'),gA=new T.Color('#88a36a'),gB=new T.Color('#5f7f45');
  for(let iz=0;iz<NZ;iz++)for(let ix=0;ix<NX;ix++){const x=X0+ix*ST,z=Z0+iz*ST,y=HG[iz*NX+ix];pos.push(x,y,z);uv.push(x/6,z/6);
    const hx=HG[iz*NX+Math.min(NX-1,ix+1)]-HG[iz*NX+Math.max(0,ix-1)],hz=HG[Math.min(NZ-1,iz+1)*NX+ix]-HG[Math.max(0,iz-1)*NX+ix];const nn=new T.Vector3(-hx,2*ST,-hz).normalize();nor.push(nn.x,nn.y,nn.z);
    const slope=1-nn.y;gc.copy(gA).lerp(gB,clamp(.5+nz(x*2,z*2),0,1));gc.lerp(rock,clamp((slope-.12)*4,0,1));
    let bd=1e9;for(let i=0;i<n;i+=3){const dx=x-RP[i][0],dz=z-RP[i][1];bd=Math.min(bd,dx*dx+dz*dz);}if(bd<(RW2+5)*(RW2+5))gc.lerp(dirt,.55);col.push(gc.r,gc.g,gc.b);}
  for(let iz=0;iz<NZ-1;iz++)for(let ix=0;ix<NX-1;ix++){const a=iz*NX+ix,b=a+1,c=a+NX,d=c+1;idx.push(a,c,b,b,c,d);}
  const tg=new T.BufferGeometry();tg.setAttribute('position',new T.Float32BufferAttribute(pos,3));tg.setAttribute('normal',new T.Float32BufferAttribute(nor,3));tg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));tg.setAttribute('color',new T.Float32BufferAttribute(col,3));tg.setIndex(idx);tg.computeBoundingSphere();
  addMesh(tg,new T.MeshStandardMaterial({map:TX.grass,vertexColors:true,roughness:1}),false).receiveShadow=Q.shadows;
  /* road ribbon, gravel shoulders, lines, guard rails */
  const RD=new GB(),SH=new GB(),YL=new GB(),WL=new GB(),RL=new GB(),W=RW2*.9;const posts=[];
  const side=(i,off)=>{const a=RP[Math.max(0,i-1)],b=RP[Math.min(n-1,i+1)],tx=b[0]-a[0],tz=b[1]-a[1],l=hyp(tx,tz)||1;return[RP[i][0]+(-tz/l)*off,RP[i][1]+(tx/l)*off];};
  const strip=(gb,o0,o1,dy,ts,from,to,every)=>{for(let i=from;i<to;i++){if(every&&Math.floor(i/every)%2)continue;const y0=h[i]+dy,y1=h[i+1]+dy;const a0=side(i,o0),a1=side(i,o1),b0=side(i+1,o0),b1=side(i+1,o1);
    const v=[[a0[0],y0,a0[1]],[a1[0],y0,a1[1]],[b1[0],y1,b1[1]],[b0[0],y1,b0[1]]];const cr=(v[1][0]-v[0][0])*(v[3][2]-v[0][2])-(v[1][2]-v[0][2])*(v[3][0]-v[0][0]);const q=cr<0?v:[v[0],v[3],v[2],v[1]];
    const s0=i*DS/ts,s1=(i+1)*DS/ts;gb.quad(q[0],q[1],q[2],q[3],[0,1,0],cr<0?[[0,s0],[1,s0],[1,s1],[0,s1]]:[[0,s0],[0,s1],[1,s1],[1,s0]]);}};
  strip(RD,-W,W,.07,8,0,n-1);strip(SH,-W-1.4,-W,.05,6,0,n-1);strip(SH,W,W+1.4,.05,6,0,n-1);
  strip(YL,-.16,-.04,.085,4,10,n-1);strip(YL,.04,.16,.085,4,10,n-1);strip(WL,-W+.15,-W+.3,.085,4,10,n-1);strip(WL,W-.3,W-.15,.085,4,10,n-1);
  const rail=(off)=>{for(let i=16;i<n-1;i++){const a=side(i,off),b=side(i+1,off);for(const[y0,y1]of[[.52,.78]]){const p0=[a[0],h[i]+y0,a[1]],p1=[b[0],h[i+1]+y0,b[1]],p2=[b[0],h[i+1]+y1,b[1]],p3=[a[0],h[i]+y1,a[1]];const tx=b[0]-a[0],tz=b[1]-a[1],l=hyp(tx,tz)||1;
      RL.quad(p0,p1,p2,p3,[-tz/l,0,tx/l],[[i/2,0],[(i+1)/2,0],[(i+1)/2,1],[i/2,1]]);RL.quad(p1,p0,p3,p2,[tz/l,0,-tx/l],[[0,0],[1,0],[1,1],[0,1]]);}
      if(i%2===0){posts.push([a[0],h[i],a[1]]);addCol({t:'c',x:a[0],z:a[1],r:.3});}}};
  rail(W+1.9);rail(-W-1.9);
  addMesh(RD.geo(),ASPH,false);addMesh(SH.geo(),new T.MeshStandardMaterial({map:TX.gravel,color:lin('#b8ab95'),roughness:1}),false);
  addMesh(YL.geo(),mat('#e8c24a',.7),false);addMesh(WL.geo(),mat('#e9e6df',.7),false);addMesh(RL.geo(),new T.MeshStandardMaterial({color:lin('#c3c8ce'),roughness:.35,metalness:.85,side:T.DoubleSide}),true);
  const pg=new T.BoxGeometry(.14,.85,.14);pg.translate(0,.42,0);const pim=inst(pg,mat('#9aa0a6',.4,.7),posts,(p,d)=>d.position.set(p[0],p[1],p[2]),true);if(pim)pim.frustumCulled=false;
  /* lookout plaza: stone floor, low wall with railing, benches, telescope, lamp posts */
  {const pl=new T.CircleGeometry(PR,48);pl.rotateX(-Math.PI/2);const m=new T.Mesh(pl,new T.MeshStandardMaterial({map:TX.walk,color:lin('#d8cfbf'),roughness:.9}));m.position.set(PC[0],TOP+.08,PC[1]);m.receiveShadow=Q.shadows;scene.add(m);
    const wall=new T.TorusGeometry(PR,.35,8,64,Math.PI*1.55);wall.rotateX(Math.PI/2);wall.rotateY(Math.PI*.22);const wm=new T.Mesh(wall,mat('#cfc6b6',.85));wm.position.set(PC[0],TOP+.45,PC[1]);wm.castShadow=Q.shadows;scene.add(wm);
    const tel=new T.Group();const tb1=new T.Mesh(new T.CylinderGeometry(.06,.09,1.1,10),mat('#4a4e55',.4,.7));tb1.position.y=.55;tel.add(tb1);const tb2=new T.Mesh(new T.CylinderGeometry(.12,.16,.7,12),mat('#2f6fa6',.4,.5));tb2.rotation.z=Math.PI/2-.2;tb2.position.set(.15,1.2,0);tel.add(tb2);tel.position.set(PC[0]+PR*.55,TOP+.08,PC[1]-PR*.2);tel.rotation.y=-.6;scene.add(tel);
    {const bg=new T.BoxGeometry(1.8,.12,.5);bg.translate(0,.45,0);const bb=new T.BoxGeometry(1.8,.5,.08);bb.translate(0,.75,-.22);const bl=new T.BoxGeometry(.1,.45,.45);bl.translate(0,.22,0);const geo=mergeGeos([bg,bb,bl.clone().translate(-.75,0,0),bl.translate(.75,0,0)]);geo.computeVertexNormals();
      for(const a of[.4,1.1,2.1]){const b=new T.Mesh(geo,mat('#7a5232',.8));b.position.set(PC[0]+Math.cos(a)*(PR-3),TOP+.08,PC[1]+Math.sin(a)*(PR-3));b.rotation.y=Math.atan2(PC[0]-b.position.x,PC[1]-b.position.z)+Math.PI;b.castShadow=Q.shadows;scene.add(b);addCol({t:'c',x:b.position.x,z:b.position.z,r:.7});}}
    for(let k=0;k<5;k++){const a=k/5*Math.PI*2+.3;props.flood.push([PC[0]+Math.cos(a)*(PR-1.2),PC[1]+Math.sin(a)*(PR-1.2),TOP+4.2]);}
    SP.lookout={x:PC[0],z:PC[1],y:TOP};}
  /* hillside letters facing the city and a road sign at the foot of the climb */
  {const lx=-596,lz=232,ly=heightAt(lx,lz);sign('NEXUS',lx+2,ly+6,lz,Math.PI/2,46,12,{fg:'#ffffff',size:200,w:1024,h:256,font:'"Space Grotesk",Inter,system-ui,sans-serif'});}
  sign('ĐÈO NEXUS · ĐIỂM NGẮM CẢNH',-478,4.2,121,Math.PI/2,8,1.2,{fg:'#ffffff',bg:'#2f7a46',size:52,w:1024,h:150});
  {const ph=new T.CylinderGeometry(.08,.08,3.6,8);ph.translate(0,1.8,0);const mm=new T.Mesh(ph,mat('#8a8f96',.5,.6));mm.position.set(-478,0,121);scene.add(mm);}
  /* pine forest: trunk and two cones per tree, away from the road */
  {const trees=[];const rng=(()=>{let s=7;return()=>{s=(s*16807)%2147483647;return s/2147483647;};})();
    for(let k=0;k<(MOBILE?260:620);k++){const x=X0+rng()*(HZ.x1-X0-30),z=Z0+rng()*(HZ.z1-Z0);if(mask(x,z)<.25)continue;let bd=1e9;for(let i=0;i<n;i+=4){const dx=x-RP[i][0],dz=z-RP[i][1];bd=Math.min(bd,dx*dx+dz*dz);}if(bd<15*15)continue;if(hyp(x-PC[0],z-PC[1])<PR+8)continue;if(Math.abs(hwySD(x,z))<22)continue;
      const y=heightAt(x,z);if(heightAt(x+3,z)-y>2.4||heightAt(x,z+3)-y>2.4)continue;trees.push([x,y,z,.8+rng()*.7]);if(bd<60*60)addCol({t:'c',x,z,r:.45});}
    const tr=new T.CylinderGeometry(.18,.28,3,6);tr.translate(0,1.5,0);const c1=new T.ConeGeometry(2.2,4.2,8);c1.translate(0,4.2,0);const c2=new T.ConeGeometry(1.6,3.4,8);c2.translate(0,6.4,0);const cones=mergeGeos([c1,c2]);cones.computeVertexNormals();
    const pl=(p,d,i)=>{d.position.set(p[0],p[1]-.1,p[2]);d.scale.setScalar(p[3]);d.rotation.y=i*1.7;};
    instFol(PINEG||(PINEG=coniferGeo({seed:11})),NEEDLEM,trees,pl);}
  HZ.road=RP;HZ.roadH=h;}
/* ===== the wilds: terrain + roads (pure math, no three.js) ===== */
function wildBuild(ST,EXTX0,EXTZ0){
  const WX0=-1500,WX1=545,WZ0=-1700,WZ1=-110;
  const X0=WX0,Z0=WZ0,NX=Math.round((WX1-X0)/ST)+1,NZ=Math.round((WZ1-Z0)/ST)+1;
  const cl=(v,a,b)=>v<a?a:v>b?b:v,hy=Math.hypot;
  const ss=(a,b,v)=>{const t=cl((v-a)/(b-a),0,1);return t*t*(3-2*t);};
  const nz=(x,z)=>Math.sin(x*.013+z*.009)*.5+Math.sin(x*.031-z*.027+1.3)*.3+Math.sin(x*.071+z*.063+2.1)*.15+Math.sin(x*.17-z*.15)*.05;
  const bump=(x,z,cx,cz,r)=>{const t=hy(x-cx,z-cz)/r;return t>=1?0:(1-t*t)*(1-t*t);};
  const cityD=(x,z)=>hy(Math.max(0,EXTX0-x),Math.max(0,EXTZ0-z));
  const PL={lake:{x:-230,z:-930,r:95},village:{x:-640,z:-720,r:80},camp:{x:150,z:-1080,r:22},summit:{x:-520,z:-1330,r:15},mine:{x:-985,z:-985,r:16},farm:{x:-900,z:-600},meadow:{x:-40,z:-570},forest:{x:190,z:-800},oldq:{x:-375,z:-612,r:95},harbor:{x:385,z:-655,r:105},highland:{x:-540,z:-1050,r:92},minetown:{x:-1030,z:-800,r:84}};
  const nat0=(x,z)=>{const dc=cityD(x,z),u=cl(dc/650,0,1);
    let v=3+24*u*u+(5+11*u)*nz(x,z);
    v+=30*ss(-1100,-1420,z)*(.75+.25*nz(x*1.7,z*1.3));
    v+=48*bump(x,z,PL.summit.x,PL.summit.z,300)+78*bump(x,z,-1090,-1110,240)+70*bump(x,z,270,-1330,230)+26*bump(x,z,200,-790,170)+18*bump(x,z,-420,-560,150);
    v+=160*Math.max(ss(-1290,-1480,x),ss(-1490,-1680,z));
    v*=ss(0,80,dc)*ss(-110,-175,z)*ss(445,385,x);
    return Math.max(.04,v);};
  const L=PL.lake;{let m=1e9;for(let a=0;a<6.28;a+=.2)m=Math.min(m,nat0(L.x+Math.cos(a)*(L.r+25),L.z+Math.sin(a)*(L.r+25)));L.y=Math.round(Math.min(nat0(L.x,L.z),m)-2);}
  PL.farm.r=75;const flats=[[PL.village,90,40],[PL.camp,22,25],[PL.mine,16,18],[PL.farm,75,40],[PL.oldq,95,50],[PL.harbor,105,40],[PL.highland,92,50],[PL.minetown,84,45]];for(const[p]of flats)p.y=nat0(p.x,p.z);PL.harbor.y=1.2;PL.oldq.y=5;
  /* ---- roads: Catmull-Rom through hand-placed points, resampled every 2 m ---- */
  const spline=CP=>{const raw=[];for(let k=0;k<CP.length-1;k++){const p0=CP[Math.max(0,k-1)],p1=CP[k],p2=CP[k+1],p3=CP[Math.min(CP.length-1,k+2)];
      for(let t=0;t<1;t+=1/60){const t2=t*t,t3=t2*t;raw.push([.5*(2*p1[0]+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),.5*(2*p1[1]+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]);}}
    raw.push(CP[CP.length-1]);const RP=[raw[0]];let acc=0;for(let k=1;k<raw.length;k++){const a=raw[k-1],b=raw[k];acc+=hy(b[0]-a[0],b[1]-a[1]);if(acc>=2){RP.push(b);acc=0;}}return RP;};
  const flatAt=(x,z,v)=>{for(const[p,r,f]of flats){const d=hy(x-p.x,z-p.z);if(d<r+f){const w=1-ss(r,r+f,d);v=v*(1-w)+p.y*w;}}return v;};
  const profile=(RP,h0,h1,g)=>{const n=RP.length;let h=RP.map(p=>flatAt(p[0],p[1],nat0(p[0],p[1])));
    for(let it=0;it<6;it++){const o=h.slice();for(let i=0;i<n;i++){let s=0,c=0;for(let j=Math.max(0,i-10);j<=Math.min(n-1,i+10);j++){s+=o[j];c++;}h[i]=s/c;}}
    if(h0!=null)for(let i=0;i<Math.min(n,14);i++)h[i]=h0;if(h1!=null)h[n-1]=h1;
    const G=g*2;for(let rep=0;rep<3;rep++){for(let i=1;i<n;i++)h[i]=cl(h[i],h[i-1]-G,h[i-1]+G);for(let i=n-2;i>=0;i--)h[i]=cl(h[i],h[i+1]-G,h[i+1]+G);if(h0!=null)for(let i=0;i<Math.min(n,14);i++)h[i]=h0;}
    for(let it=0;it<3;it++){const o=h.slice();for(let i=1;i<n-1;i++)h[i]=(o[i-1]+o[i]*2+o[i+1])/4;if(h0!=null)for(let i=0;i<Math.min(n,14);i++)h[i]=h0;}
    return h;};
  const R1=spline([[0,-452],[0,-492],[4,-540],[-18,-610],[-78,-676],[-160,-728],[-262,-768],[-382,-772],[-500,-748],[-590,-726],[-640,-720],[-700,-728],[-790,-768],[-858,-846],[-890,-938],[-870,-1030],[-800,-1100],[-720,-1130],[-640,-1110],[-580,-1150],[-620,-1200],[-700,-1215],[-740,-1260],[-700,-1300],[-630,-1300],[-580,-1340],[-540,-1336]]);
  const R2=spline([[-172,-736],[-200,-786],[-232,-812],[-178,-828],[-112,-848],[-62,-898],[-2,-958],[58,-1006],[106,-1046],[138,-1068]]);
  const h1=profile(R1,0,null,.15);
  /* branch starts on the main road: take its height there */
  let jb=0,jd=1e9;R1.forEach((p,i)=>{const d=hy(p[0]-R2[0][0],p[1]-R2[0][1]);if(d<jd){jd=d;jb=i;}});
  const h2=profile(R2,null,null,.11);{const d=h1[jb]-h2[0];for(let i=0;i<R2.length;i++){const w=Math.max(0,1-i/40);h2[i]+=d*w;}}
  PL.summit.y=h1[h1.length-1];PL.camp.y=h2[h2.length-1]*.5+PL.camp.y*.5;
  /* more roads: to the harbour and the old quarter straight out of the city, and branches off the main road to the highland town and the mining town */
  const R3=spline([[384,-452],[384,-492],[386,-540],[390,-580],[392,-620],[392,-680],[392,-740],[384,-770]]),h3=profile(R3,0,null,.12);
  const R6=spline([[-256,-452],[-256,-492],[-258,-536],[-262,-572],[-282,-596],[-320,-600],[-380,-600],[-450,-600],[-500,-618],[-545,-655],[-582,-698],[-600,-722]]),h6=profile(R6,0,null,.12);
  const branch=(P,g)=>{let pj=0,pd=1e9;R1.forEach((p,i)=>{const d=hy(p[0]-P[0][0],p[1]-P[0][1]);if(d<pd){pd=d;pj=i;}});const h=profile(P,null,null,g),d=h1[pj]-h[0];for(let i=0;i<P.length;i++){const w=Math.max(0,1-i/40);h[i]+=d*w;}return{P,h,par:0,pj};};
  const B4=branch(spline([[-640,-1112],[-614,-1080],[-588,-1056],[-556,-1048],[-500,-1048],[-440,-1048],[-392,-1056]]),.12);
  const B7=branch(spline([[-858,-846],[-905,-828],[-950,-808],[-990,-800],[-1050,-800],[-1110,-800],[-1150,-800]]),.12);
  const roads=[{P:R1,h:h1,kind:'asph',gate:[0,-440]},{P:R2,h:h2,kind:'gravel',par:0,pj:jb},{P:R3,h:h3,kind:'asph',gate:[384,-440]},{P:R6,h:h6,kind:'asph',gate:[-256,-440]},Object.assign(B4,{kind:'asph'}),Object.assign(B7,{kind:'gravel'})];
  /* ---- nearest-road distance and road height per grid cell (rasterised, 2 m samples) ---- */
  const RD=new Float32Array(NX*NZ).fill(1e9),RH=new Float32Array(NX*NZ),RM=48;
  for(const r of roads)for(let i=0;i<r.P.length;i++){const[px,pz]=r.P[i],ix0=Math.max(0,Math.floor((px-RM-X0)/ST)),ix1=Math.min(NX-1,Math.ceil((px+RM-X0)/ST)),iz0=Math.max(0,Math.floor((pz-RM-Z0)/ST)),iz1=Math.min(NZ-1,Math.ceil((pz+RM-Z0)/ST));
    for(let iz=iz0;iz<=iz1;iz++)for(let ix=ix0;ix<=ix1;ix++){const d=hy(X0+ix*ST-px,Z0+iz*ST-pz),k=iz*NX+ix;if(d<RD[k]){RD[k]=d;RH[k]=r.h[i];}}}
  const SUMR=PL.summit.r;
  const H=new Float32Array(NX*NZ);
  for(let iz=0;iz<NZ;iz++)for(let ix=0;ix<NX;ix++){const x=X0+ix*ST,z=Z0+iz*ST,k=iz*NX+ix;let v=nat0(x,z);
    // lake bowl, a rim around it, a little island, and a cliff on the north shore for the waterfall
    const dl=hy(x-L.x,z-L.z);if(dl<L.r)v=L.y-1.4-7*(1-(dl/L.r)**2)+Math.max(0,5.5*bump(x,z,L.x+32,L.z+14,15));else if(dl<L.r+45){const w=ss(L.r,L.r+45,dl);v=(L.y+.7)*(1-w)+v*w;}
    const cf=(L.y+36)*ss(L.z-L.r+1,L.z-L.r-11,z)*(1-ss(28,68,Math.abs(x-L.x)));if(dl>L.r-2)v=Math.max(v,cf);
    v=flatAt(x,z,v);
    // the river keeps flowing west through its own valley
    if(x<EXTX0+2){const dzr=Math.max(RZ0-z,z-RZ1);if(dzr<16)v=dzr<=0?-3:-3*(1-ss(0,16,dzr))+v*ss(0,16,dzr);}
    // rock face behind the old mine portal
    {const M=PL.mine,ux=-105/163.4,uz=-125/163.4,ex=M.x+ux*13,ez=M.z+uz*13,dm=(x-ex)*ux+(z-ez)*uz,lat=Math.abs((x-ex)*uz-(z-ez)*ux);if(dm>-1&&lat<16)v=Math.max(v,M.y+Math.min(14,(dm+1)*3.2)*(1-ss(9,16,lat)));}
    const ds=hy(x-PL.summit.x,z-PL.summit.z);if(ds<330)v=Math.min(v,PL.summit.y+1+Math.max(0,ds-SUMR)*.075+Math.max(0,ds-200)*.5);if(ds<SUMR+22){const w=1-ss(SUMR,SUMR+22,ds);v=v*(1-w)+PL.summit.y*w;}
    const d=RD[k];if(d<RM){const bh=RH[k],reach=Math.min(RM,10+Math.max(9,Math.abs(v-bh)*1.5));if(d<reach){const w=1-ss(8,reach,d);v=v*(1-w)+bh*w;}}
    if(v>0)v*=clamp((Math.abs(hwySD(x,z))-21)/18,0,1);H[k]=Math.max(-12,v);}
  const G={X0,Z0,ST,NX,NZ,H,RD};
  return{G,roads,PL,nat0,ss,nz,bump,jb,WX0,WX1,WZ0,WZ1};}
/* ---------- the wilds north and west of the city: meadow, pine forest, a lake with a waterfall, a village with farms,
   a campsite, an old mine, a lighthouse and a mountain summit, joined by a country road ---------- */
{const glowTex0=()=>makeTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,230,190,1)');r.addColorStop(.3,'rgba(255,170,80,.5)');r.addColorStop(1,'rgba(255,120,40,0)');g.fillStyle=r;g.fillRect(0,0,64,64);},{repeat:false});
  const W=wildBuild(MOBILE?8:6,EXT.x0,EXT.z0),G=W.G,PL=W.PL,ss=W.ss,nz=W.nz;WGRID=G;
  Object.assign(WILD,{PL,roads:W.roads,jb:W.jb,lake:PL.lake,gems:[],places:[],anim:{}});
  /* West Nexus: a new town on the flat land south of the river, reached by an avenue out of the city's west side */
  {const poly=CP=>{const o=[];for(let k=0;k<CP.length-1;k++){const a=CP[k],b=CP[k+1],l=hyp(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/2));for(let t=0;t<n;t++)o.push([a[0]+(b[0]-a[0])*t/n,a[1]+(b[1]-a[1])*t/n]);}o.push(CP[CP.length-1]);return o;};
    const hh=P=>P.map(p=>Math.max(.02,heightAt(p[0],p[1])));const R=W.roads,add=(CP,o)=>{const P=poly(CP);const r=Object.assign({P,h:hh(P),kind:'asph',urban:true,w:5.5},o);if(r.par!=null){let pj=0,pd=1e9;R[r.par].P.forEach((p,i)=>{const d=hyp(p[0]-P[0][0],p[1]-P[0][1]);if(d<pd){pd=d;pj=i;}});r.pj=pj;}R.push(r);return R.length-1;};
    const r5=add([[-452,-102],[-560,-102],[-700,-102],[-790,-102],[-840,-92],[-872,-60],[-880,0],[-880,150]],{gate:[-440,-102],urban:false,w:4.6});
    const av=add([[-880,150],[-980,150],[-1080,150],[-1200,150],[-1330,150]],{par:r5});
    add([[-1080,150],[-1080,60],[-1080,-30],[-1080,-85]],{par:av});const so=add([[-1080,150],[-1080,240],[-1080,330],[-1080,420]],{par:av});
    add([[-1080,330],[-980,330],[-900,330]],{par:so});add([[-1200,150],[-1200,60],[-1200,-30]],{par:av});add([[-1200,150],[-1200,250],[-1200,330]],{par:av});}
  const L=PL.lake,{X0,Z0,ST,NX,NZ,H,RD}=G;
  const rng=(()=>{let s=4242;return()=>{s=(s*16807)%2147483647;return s/2147483647;};})();
  const rdAt=(x,z)=>{const ix=clamp(Math.round((x-X0)/ST),0,NX-1),iz=clamp(Math.round((z-Z0)/ST),0,NZ-1);return RD[iz*NX+ix];};
  const inCity=(x,z)=>x>EXT.x0-4&&z>EXT.z0-4;
  /* ---- terrain mesh: grass, wildflowers in the meadow, dark forest floor, rock on steep slopes, snow up high, mud round the lake ---- */
  {const n=NX*NZ,pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),col=new Float32Array(n*3),c=new T.Color();
    const gA=new T.Color('#8fae6c'),gB=new T.Color('#5d7f43'),fl=new T.Color('#d8cf63'),fw=new T.Color('#e9e4d6'),forest=new T.Color('#4a6a36'),rock=new T.Color('#8a8378'),snow=new T.Color('#f2f4f6'),mud=new T.Color('#7d6b52'),dirt=new T.Color('#a08a64');
    for(let iz=0;iz<NZ;iz++)for(let ix=0;ix<NX;ix++){const k=iz*NX+ix,x=X0+ix*ST,z=Z0+iz*ST,y=H[k];pos[k*3]=x;pos[k*3+1]=y;pos[k*3+2]=z;uv[k*2]=x/6;uv[k*2+1]=z/6;
      const hx=H[iz*NX+Math.min(NX-1,ix+1)]-H[iz*NX+Math.max(0,ix-1)],hz=H[Math.min(NZ-1,iz+1)*NX+ix]-H[Math.max(0,iz-1)*NX+ix],l=Math.hypot(hx,2*ST,hz);nor[k*3]=-hx/l;nor[k*3+1]=2*ST/l;nor[k*3+2]=-hz/l;
      const slope=1-2*ST/l,nn=nz(x*2.3,z*2.3);c.copy(gA).lerp(gB,clamp(.5+nn,0,1));
      const city=Math.hypot(Math.max(0,EXT.x0-x),Math.max(0,EXT.z0-z));
      if(city<260&&nz(x*5.1,z*4.7)>.55)c.lerp(nz(x*3,z*7)>0?fl:fw,.55);
      if(city>230)c.lerp(forest,clamp((city-230)/200,0,.6)*clamp(.6+nz(x*.7,z*.9),0,1));
      c.lerp(rock,clamp((slope-.18)*3.2,0,1));if(y>92)c.lerp(snow,clamp((y-92)/18,0,1)*clamp(1-(slope-.35)*2,0,1));
      const dl=Math.hypot(x-L.x,z-L.z);if(dl<L.r+5)c.lerp(mud,clamp((L.r+5-dl)/6,0,1));{const M=PL.mine,dm=Math.hypot(x-(M.x-8.4),z-(M.z-10));if(dm<24)c.lerp(rock,clamp((24-dm)/8,0,.85));}if(RD[k]<11)c.lerp(dirt,.45);
      col[k*3]=c.r;col[k*3+1]=c.g;col[k*3+2]=c.b;}
    const idx=[];for(let iz=0;iz<NZ-1;iz++)for(let ix=0;ix<NX-1;ix++){const x=X0+(ix+.5)*ST,z=Z0+(iz+.5)*ST;if(inCity(x,z)||x>452)continue;const a=iz*NX+ix,b=a+1,cc=a+NX,d=cc+1;idx.push(a,cc,b,b,cc,d);}
    const tg=new T.BufferGeometry();tg.setAttribute('position',new T.BufferAttribute(pos,3));tg.setAttribute('normal',new T.BufferAttribute(nor,3));tg.setAttribute('uv',new T.BufferAttribute(uv,2));tg.setAttribute('color',new T.BufferAttribute(col,3));tg.setIndex(idx);tg.computeBoundingSphere();
    const tm=addMesh(tg,new T.MeshStandardMaterial({map:TX.grass,vertexColors:true,roughness:1}),false);tm.receiveShadow=Q.shadows;}
  /* ---- roads: asphalt main road with lines and reflector posts, gravel road to the lake and the campsite ---- */
  const posts=[];
  W.roads.forEach((r,ri)=>{const RP=r.P,h=r.h,n=RP.length,DS=2,AS=r.kind!=='gravel',Wd=r.w||(AS?4.4:3.6);
    const side=(i,off)=>{const a=RP[Math.max(0,i-1)],b=RP[Math.min(n-1,i+1)],tx=b[0]-a[0],tz=b[1]-a[1],l=hyp(tx,tz)||1;return[RP[i][0]+(-tz/l)*off,RP[i][1]+(tx/l)*off];};
    const strip=(gb,o0,o1,dy,ts,from,to,every)=>{for(let i=from;i<to;i++){if(every&&Math.floor(i/every)%2)continue;const y0=h[i]+dy,y1=h[i+1]+dy,a0=side(i,o0),a1=side(i,o1),b0=side(i+1,o0),b1=side(i+1,o1);
      const v=[[a0[0],y0,a0[1]],[a1[0],y0,a1[1]],[b1[0],y1,b1[1]],[b0[0],y1,b0[1]]];const cr=(v[1][0]-v[0][0])*(v[3][2]-v[0][2])-(v[1][2]-v[0][2])*(v[3][0]-v[0][0]);const q=cr<0?v:[v[0],v[3],v[2],v[1]];
      const s0=i*DS/ts,s1=(i+1)*DS/ts;gb.quad(q[0],q[1],q[2],q[3],[0,1,0],cr<0?[[0,s0],[1,s0],[1,s1],[0,s1]]:[[0,s0],[0,s1],[1,s1],[1,s0]]);}};
    const RDg=new GB(),SH=new GB(),SB=r.urban?3.2:1.3,SY=r.urban?.24:.1;strip(RDg,-Wd,Wd,.12,8,0,n-1);strip(SH,-Wd-SB,-Wd,SY,6,0,n-1);strip(SH,Wd,Wd+SB,SY,6,0,n-1);
    if(AS){addMesh(RDg.geo(),ASPH,false);const YL=new GB(),WL=new GB();strip(YL,-.15,-.03,.135,4,16,n-1,4);strip(WL,-Wd+.15,-Wd+.3,.135,4,16,n-1);strip(WL,Wd-.3,Wd-.15,.135,4,16,n-1);
      addMesh(YL.geo(),mat('#e8c24a',.7),false);addMesh(WL.geo(),mat('#e9e6df',.7),false);}
    else addMesh(RDg.geo(),new T.MeshStandardMaterial({map:TX.gravel,color:lin('#b49c76'),roughness:1}),false);
    addMesh(SH.geo(),r.urban?new T.MeshStandardMaterial({map:TX.walk,roughness:.9}):new T.MeshStandardMaterial({map:TX.gravel,color:lin('#a9987c'),roughness:1}),false);
    if(!r.urban)for(let i=20;i<n;i+=12)for(const o of[-Wd-1.8,Wd+1.8]){const p=side(i,o);posts.push([p[0],h[i]+.05,p[1]]);}});
  {const pg=new T.BoxGeometry(.14,1,.14);pg.translate(0,.5,0);const rf=new T.BoxGeometry(.16,.12,.16);rf.translate(0,.86,0);
    const g=buildVC([{geo:pg,color:'#efefe9'},{geo:rf,color:'#ff9f1c'}]);const im=inst(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.6}),posts,(p,d)=>d.position.set(p[0],p[1],p[2]),false);if(im)im.frustumCulled=false;}
  /* ---- lake: water, dock with a rowboat, a little island, the waterfall on the cliff ---- */
  {const wg=new T.CircleGeometry(L.r+3,96);wg.rotateX(-Math.PI/2);const wm=new T.Mesh(wg,new T.MeshStandardMaterial({color:lin('#2c7c8c'),roughness:.08,metalness:.25,transparent:true,opacity:.9}));wm.position.set(L.x,L.y,L.z);scene.add(wm);
    const dz0=L.z+L.r+2,dz1=L.z+L.r-14,dy=L.y+.55;WILD.dock={x0:L.x-1.6,x1:L.x+1.6,z0:dz1,z1:dz0,y:dy};
    const dk=new GB();for(let z=dz1;z<dz0;z+=.5)dk.box(L.x-1.5,L.x+1.5,dy-.12,dy,z,z+.42,{uw:1,uh:1,ts:1});const dm=addMesh(dk.geo(),mat('#8a6a48',.85),true);
    const pp=[];for(let z=dz1;z<dz0;z+=3)for(const s of[-1.4,1.4])pp.push([L.x+s,z]);const pgeo=new T.CylinderGeometry(.13,.13,4,6);pgeo.translate(0,-1.6,0);inst(pgeo,mat('#5a4030',.9),pp,(p,d)=>d.position.set(p[0],dy,p[1]),false);
    const boat=buildVC([{geo:new T.BoxGeometry(1.4,.5,3.6),pos:[0,.15,0],color:'#c8553d'},{geo:new T.BoxGeometry(1.2,.12,3.3),pos:[0,.42,0],color:'#e8dcc6'},{geo:new T.BoxGeometry(1.1,.08,.3),pos:[0,.5,.4],color:'#8a6a48'}]);
    const bm=new T.Mesh(boat,new T.MeshStandardMaterial({vertexColors:true,roughness:.7}));bm.position.set(L.x+3.4,L.y,dz1+4);bm.rotation.y=.15;scene.add(bm);WILD.anim.boat=bm;
    // waterfall: a sheet of moving water down the cliff on the north shore, foam at the bottom
    const ft=makeTex(128,256,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<70;i++){const x=Math.random()*w,a=.25+Math.random()*.5;g.fillStyle=`rgba(${220+Math.random()*35|0},${240+Math.random()*15|0},255,${a})`;g.fillRect(x,0,1+Math.random()*4,h);}
      for(let i=0;i<120;i++){g.fillStyle='rgba(255,255,255,.55)';g.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*5,6+Math.random()*20);}});
    const fall=new T.Mesh(new T.PlaneGeometry(16,38),new T.MeshBasicMaterial({map:ft,transparent:true,opacity:.88,depthWrite:false,toneMapped:false}));fall.position.set(L.x,L.y+18,L.z-L.r-2.6);scene.add(fall);WILD.anim.fall=ft;
    const fg=new T.CircleGeometry(9,32);fg.rotateX(-Math.PI/2);const foam=new T.Mesh(fg,new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.5,depthWrite:false}));foam.position.set(L.x,L.y+.06,L.z-L.r+4);scene.add(foam);WILD.anim.foam=foam;
    sign('HỒ GƯƠNG',L.x-6,L.y+3.2,L.z+L.r+6,Math.PI,6,1.1,{fg:'#ffffff',bg:'#2f5a46',size:60,w:512,h:110});
    {const ph=new T.CylinderGeometry(.07,.07,3,6);ph.translate(0,1.5,0);for(const dx of[-8.6,-3.4]){const m=new T.Mesh(ph,mat('#5a4030',.9));m.position.set(L.x+dx,heightAt(L.x+dx,L.z+L.r+6),L.z+L.r+6);scene.add(m);}}
    WILD.places.push({id:'lake',n:'Hồ Gương',en:'Mirror Lake',x:L.x,z:L.z+L.r+10,r:60,rw:250},{id:'fall',n:'Thác Bạc',en:'Silver Falls',x:L.x,z:L.z-L.r+8,r:34,rw:300});}
  /* ---- houses and farm buildings (all merged: one vertex-coloured mesh, one roof mesh) ---- */
  const HP=[],RF=new GB();
  function house(cx,cz,w,d,hgt,wall,rot,y0,roofCol){const hw=rot?d/2:w/2,hd=rot?w/2:d/2,y=y0;HP.push({geo:new T.BoxGeometry(hw*2,hgt,hd*2),pos:[cx,y+hgt/2,cz],color:wall},{geo:new T.BoxGeometry(hw*2+.3,.5,hd*2+.3),pos:[cx,y+.25,cz],color:'#6d655b'});
    // door + windows on the long sides
    const fs=rot?[[1,0],[-1,0]]:[[0,1],[0,-1]];for(const[fx,fz]of fs){const ox=fx*(hw+.03),oz=fz*(hd+.03),len=rot?hd*2:hw*2;
      HP.push({geo:new T.BoxGeometry(fx?.06:1.1,2,fz?.06:1.1),pos:[cx+ox,y+1,cz+oz],color:'#4b3526'});
      for(const t of[-.32,.32]){const wx=rot?0:t*len,wz=rot?t*len:0;HP.push({geo:new T.BoxGeometry(fx?.06:1.2,1,fz?.06:1.2),pos:[cx+ox+wx,y+hgt*.6,cz+oz+wz],color:'#a9cfe0'});}}
    // gable roof along the long axis
    const o=.45,rh=Math.min(hw,hd)*.75+.6,top=y+hgt,ax=!rot,L0=ax?hw+o:hd+o,S=(ax?hd:hw)+o;
    const P=(a,b,yy)=>ax?[cx+a,yy,cz+b]:[cx+b,yy,cz+a];
    const s1=[P(-L0,-S,top),P(L0,-S,top),P(L0,0,top+rh),P(-L0,0,top+rh)],s2=[P(L0,S,top),P(-L0,S,top),P(-L0,0,top+rh),P(L0,0,top+rh)];
    const nrm=(q)=>{const u=[q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]],v=[q[3][0]-q[0][0],q[3][1]-q[0][1],q[3][2]-q[0][2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n);n=n.map(a=>a/l);if(n[1]<0){q.reverse();n=n.map(a=>-a);}return n;};
    for(const q of[s1,s2]){const n=nrm(q);RF.quad(q[0],q[1],q[2],q[3],n,[[0,0],[L0/2,0],[L0/2,S/2.2],[0,S/2.2]]);}
    for(const e of[-1,1]){const a=P(e*(L0-o),-S+o,top),b=P(e*(L0-o),S-o,top),c=P(e*(L0-o),0,top+rh);const ok=ax?e>0:e<0;HP.push();RF.tri(...(ok?[a,c,b]:[a,b,c]),ax?[e,0,0]:[0,0,e],[[0,0],[1,0],[.5,1]]);RF.tri(...(ok?[a,b,c]:[a,c,b]),ax?[-e,0,0]:[0,0,-e],[[0,0],[1,0],[.5,1]]);}
    colB(cx-hw,cx+hw,cz-hd,cz+hd,hgt+rh);}
  /* ---- the village: cabins along the road, a shop and a café you can use, a well ---- */
  {const V=PL.village,vy=V.y;const walls=['#d9c7a5','#c9a27a','#e8dcc6','#b9886a','#d4b48c','#e2d2b8'];let k=0;WILD.shops=[];
    const spots=[[-46,-30,0],[-8,-34,0],[34,-30,0],[-58,-64,1],[14,-66,0],[-44,30,0],[-4,34,0],[38,30,0],[-16,66,1],[58,-4,1]];
    for(const[dx,dz,r]of spots){const x=V.x+dx,z=V.z+dz;if(rdAt(x,z)<12)continue;const w=7+(k%3),d=6+(k%2);house(x,z,w,d,3.4,walls[k%walls.length],r,vy,0);
      if(k===1)WILD.shops.push({id:'mart',x,z:z+(dz<0?4.2:-4.2),n:'Tạp hoá Làng Thông'});if(k===5)WILD.shops.push({id:'food',x,z:z+(dz<0?4.2:-4.2),n:'Quán cơm Làng Thông'});k++;}
    for(const s of WILD.shops)sign(s.id==='mart'?'TẠP HOÁ':'QUÁN CƠM',s.x,vy+3,s.z+(s.z>V.z?-.05:.05)+(s.z>V.z?-.5:.5),s.z>V.z?Math.PI:0,3.4,.8,{fg:'#fff',bg:s.id==='mart'?'#b5382b':'#2b6cb0',size:64,w:512,h:120});
    const wl=buildVC([{geo:new T.CylinderGeometry(1.2,1.3,1,14),pos:[0,.5,0],color:'#9a958c'},{geo:new T.CylinderGeometry(1,1,.05,14),pos:[0,.98,0],color:'#1f3b4a'},{geo:new T.BoxGeometry(.15,2.4,.15),pos:[-1.1,1.2,0],color:'#5a4030'},{geo:new T.BoxGeometry(.15,2.4,.15),pos:[1.1,1.2,0],color:'#5a4030'},{geo:new T.BoxGeometry(2.8,.12,1.6),pos:[0,2.45,0],color:'#7a3b2e'}]);
    const wm=new T.Mesh(wl,new T.MeshStandardMaterial({vertexColors:true,roughness:.85}));wm.position.set(V.x+12,vy,V.z+14);wm.castShadow=Q.shadows;scene.add(wm);addCol({t:'c',x:V.x+12,z:V.z+14,r:1.4});
    {const R1=W.roads[0];let bi=0,bd=1e9;R1.P.forEach((p,i)=>{const dd=hyp(p[0]-(V.x+75),p[1]-V.z);if(dd<bd){bd=dd;bi=i;}});const a=R1.P[bi-1],b=R1.P[bi+1],tx=b[0]-a[0],tz=b[1]-a[1],l=hyp(tx,tz),sx=R1.P[bi][0]+(-tz/l)*8,sz=R1.P[bi][1]+(tx/l)*8,sy=heightAt(sx,sz);
    sign('LÀNG THÔNG',sx,sy+3.4,sz,Math.atan2(tx,tz)+Math.PI,6,1.2,{fg:'#fff',bg:'#7a5232',size:64,w:512,h:110});for(const o of[-2.6,2.6]){const pm=new T.Mesh(new T.CylinderGeometry(.09,.09,4,6),mat('#5a4030',.9));pm.position.set(sx+(tx/l)*o,sy+2,sz+(tz/l)*o);scene.add(pm);}}
    for(const[dx,dz]of[[-30,-12],[20,-12],[-20,12],[30,12],[70,-14]])props.flood.push([V.x+dx,V.z+dz,vy+4.2]);
    WILD.places.push({id:'village',n:'Làng Thông',en:'Pine Village',x:V.x,z:V.z,r:70,rw:250});SP.village={x:V.x,z:V.z};}
  /* ---- farm: barn, silo, fields of wheat and vegetables, fences, hay bales ---- */
  {const F=PL.farm,fy=F.y;house(F.x+30,F.z-30,16,11,6,'#9c2f2a',0,fy);
    const silo=buildVC([{geo:new T.CylinderGeometry(3,3,12,18),pos:[0,6,0],color:'#c9ced4'},{geo:new T.SphereGeometry(3,18,8,0,Math.PI*2,0,Math.PI/2),pos:[0,12,0],color:'#9aa3ad'}]);
    const sm=new T.Mesh(silo,new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.4}));sm.position.set(F.x+46,fy,F.z-34);sm.castShadow=Q.shadows;scene.add(sm);addCol({t:'c',x:F.x+46,z:F.z-34,r:3.1});
    const cols=['#d6b24a','#6f9a3a','#8a6a3e','#c9a43a','#5d8a34','#a3c25a'];const fence=[];
    const fields=[[-50,-40,34,22],[-50,-8,34,22],[-10,10,36,24],[30,10,32,24],[-50,26,34,20],[-10,44,36,18]];
    fields.forEach(([dx,dz,w,d],i)=>{const x0=F.x+dx,z0=F.z+dz,gb=new GB();gb.flat(x0,x0+w,fy+.12,z0,z0+d,3);
      const tex=makeTex(64,64,(g,ww,hh)=>{g.fillStyle=cols[i%cols.length];g.fillRect(0,0,ww,hh);g.fillStyle='rgba(0,0,0,.18)';for(let y=0;y<hh;y+=8)g.fillRect(0,y,ww,3);});
      addMesh(gb.geo(),new T.MeshStandardMaterial({map:tex,roughness:1}),false);
      for(let t=0;t<=w;t+=3){fence.push([x0+t,z0,0]);fence.push([x0+t,z0+d,0]);}for(let t=0;t<=d;t+=3){fence.push([x0,z0+t,1]);fence.push([x0+w,z0+t,1]);}});
    const fp=buildVC([{geo:new T.BoxGeometry(.12,1,.12),pos:[0,.5,0],color:'#7a5a3a'},{geo:new T.BoxGeometry(3,.1,.06),pos:[1.5,.75,0],color:'#9a7a52'},{geo:new T.BoxGeometry(3,.1,.06),pos:[1.5,.4,0],color:'#9a7a52'}]);
    inst(fp,new T.MeshStandardMaterial({vertexColors:true,roughness:.9}),fence,(p,d)=>{d.position.set(p[0],fy,p[1]);d.rotation.y=p[2]?-Math.PI/2:0;},false);
    const hay=[];for(let i=0;i<14;i++)hay.push([F.x+rng()*50-20,F.z+60+rng()*14]);const hg=new T.CylinderGeometry(.8,.8,1.2,12);hg.rotateZ(Math.PI/2);hg.translate(0,.8,0);
    inst(hg,mat('#d8b960',.95),hay,(p,d,i)=>{d.position.set(p[0],fy,p[1]);d.rotation.y=i;},true);hay.forEach(p=>addCol({t:'c',x:p[0],z:p[1],r:.8}));
    WILD.places.push({id:'farm',n:'Nông trại Đồi Gió',en:'Windy Hill Farm',x:F.x,z:F.z,r:70,rw:200});}
  /* ---- campsite: tents, a campfire you can rest at, log seats ---- */
  {const C=PL.camp,cy=C.y;const tents=[[-7,-5,'#e07a3a'],[6,-8,'#3a7a5a'],[9,5,'#3a5aa8']];
    for(const[dx,dz,c]of tents){const tg=new T.ConeGeometry(2.1,2.5,4);tg.translate(0,1.25,0);const m=new T.Mesh(tg,mat(c,.85));m.position.set(C.x+dx,cy,C.z+dz);m.rotation.y=Math.PI/4+dx*.1;m.castShadow=Q.shadows;scene.add(m);addCol({t:'c',x:C.x+dx,z:C.z+dz,r:1.6});}
    const fire=new T.Group();const stones=[];for(let a=0;a<10;a++)stones.push({geo:new T.DodecahedronGeometry(.22),pos:[Math.cos(a/10*6.28)*.8,.1,Math.sin(a/10*6.28)*.8],color:'#7d7a74'});
    stones.push({geo:new T.CylinderGeometry(.1,.1,1.4,6).rotateZ(Math.PI/2).rotateY(.6),pos:[0,.15,0],color:'#4a3324'},{geo:new T.CylinderGeometry(.1,.1,1.4,6).rotateZ(Math.PI/2).rotateY(-.7),pos:[0,.2,0],color:'#4a3324'});
    fire.add(new T.Mesh(buildVC(stones),new T.MeshStandardMaterial({vertexColors:true,roughness:.9})));
    const f1=new T.Mesh(new T.ConeGeometry(.45,1.3,8),new T.MeshBasicMaterial({color:'#ff7a1a',transparent:true,opacity:.9,toneMapped:false}));f1.position.y=.75;
    const f2=new T.Mesh(new T.ConeGeometry(.25,.9,8),new T.MeshBasicMaterial({color:'#ffd27a',transparent:true,opacity:.95,toneMapped:false}));f2.position.y=.6;fire.add(f1,f2);
    const gl=new T.Mesh(new T.CircleGeometry(8,24).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:makeTex(64,64,(g,w,h)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,160,60,.9)');r.addColorStop(1,'rgba(255,120,40,0)');g.fillStyle=r;g.fillRect(0,0,w,h);},{repeat:false}),transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));gl.position.y=.05;fire.add(gl);
    {const sp=new T.Sprite(new T.SpriteMaterial({map:glowTex0(),color:'#ffb060',transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));sp.scale.set(6,6,1);sp.position.y=1.1;fire.add(sp);WILD.anim.fireSp=sp;}
    fire.position.set(C.x,cy,C.z+2);scene.add(fire);WILD.anim.fire={f1,f2,gl};addCol({t:'c',x:C.x,z:C.z+2,r:.9});
    const lg=new T.CylinderGeometry(.28,.28,2.2,8);lg.rotateZ(Math.PI/2);lg.translate(0,.28,0);const logs=[[0,4.2,0],[-3.3,1.6,1.1],[3.3,1.6,-1.1]];
    inst(lg,mat('#6b4a32',.9),logs,(p,d)=>{d.position.set(C.x+p[0],cy,C.z+2+p[1]);d.rotation.y=p[2];},true);
    SP.camp={x:C.x,z:C.z+2};WILD.places.push({id:'camp',n:'Khu cắm trại Thông Reo',en:'Whispering Pines Camp',x:C.x,z:C.z,r:30,rw:200});
    WILD.parks=[['suv',C.x-12,C.z+10,.4,'#3d5a40'],['bike',C.x-8,C.z+14,.9,'#d35400']];}
  /* ---- old mine: timber portal into the mountain, rails and a mine cart ---- */
  {const M=PL.mine,my=M.y,dx=-105,dz=-125,l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l,ry=Math.atan2(ux,uz);
    const ex=M.x+ux*13,ez=M.z+uz*13;const g=new T.Group();g.position.set(ex,my,ez);g.rotation.y=ry;scene.add(g);
    const wood=mat('#5e4430',.9);const add=(geo,m,x,y,z)=>{const me=new T.Mesh(geo,m);me.position.set(x,y,z);me.castShadow=Q.shadows;g.add(me);return me;};
    add(new T.BoxGeometry(5.6,5.2,8),mat('#0b0b0c',1),0,2.4,3.2);
    add(new T.BoxGeometry(.5,4.6,.5),wood,-2.5,2.3,-.6);add(new T.BoxGeometry(.5,4.6,.5),wood,2.5,2.3,-.6);add(new T.BoxGeometry(6.2,.6,.6),wood,0,4.8,-.6);
    const rail=new T.BoxGeometry(.08,.1,16);for(const s of[-.55,.55])add(rail,mat('#6d6f73',.4,.8),s,.15,-7);
    for(let t=0;t<16;t+=1.2)add(new T.BoxGeometry(1.6,.08,.25),wood,0,.06,-14.5+t);
    const cart=add(new T.BoxGeometry(1.4,.9,2),mat('#5b4a3a',.6,.4),0,.75,-9);add(new T.BoxGeometry(1.2,.3,1.8),mat('#2b2b2d',1),0,1.15,-9);
    add(new T.BoxGeometry(.25,.35,.25),new T.MeshBasicMaterial({color:'#ffc46b',toneMapped:false}),2.2,3.4,-.9);
    const s=sign('MỎ CŨ · NGUY HIỂM',0,5.6,-.95,0,4.6,.8,{fg:'#ffde59',bg:'#3a2a1a',size:60,w:512,h:100});scene.remove(s);g.add(s);s.rotation.y=Math.PI;
    for(const sx of[-2.5,2.5]){const wx=ex+Math.cos(ry)*sx,wz=ez-Math.sin(ry)*sx;addCol({t:'c',x:wx,z:wz,r:.5});}
    {const bx=ex+ux*3,bz=ez+uz*3;addCol({t:'c',x:bx,z:bz,r:2.6});}
    WILD.mineIn={x:ex-ux*.9,z:ez-uz*.9,y:my};WILD.places.push({id:'mine',n:'Mỏ Cũ',en:'The Old Mine',x:M.x,z:M.z,r:26,rw:300});}
  /* ---- summit: stone plaza, lattice radio mast with a blinking light, flag, benches ---- */
  {const S=PL.summit,sy=S.y;const pl=new T.CircleGeometry(S.r,48);pl.rotateX(-Math.PI/2);const m=new T.Mesh(pl,new T.MeshStandardMaterial({map:TX.walk,color:lin('#cfc6b6'),roughness:.9}));m.position.set(S.x,sy+.1,S.z);m.receiveShadow=Q.shadows;scene.add(m);
    const wall=new T.TorusGeometry(S.r,.22,6,64,Math.PI*1.6);wall.rotateX(Math.PI/2);wall.rotateY(-Math.PI*.15);const wm=new T.Mesh(wall,mat('#bfb6a6',.85));wm.position.set(S.x,sy+.3,S.z);scene.add(wm);
    const lt=makeTex(64,256,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#e04040';g.lineWidth=5;g.strokeRect(2,0,w-4,h);for(let y=0;y<h;y+=32){g.beginPath();g.moveTo(0,y);g.lineTo(w,y+32);g.moveTo(w,y);g.lineTo(0,y+32);g.stroke();g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}},{repeat:true});lt.repeat.set(1,4);
    const mast=new T.Mesh(new T.CylinderGeometry(.45,2.2,30,4,1,true),new T.MeshStandardMaterial({map:lt,transparent:true,alphaTest:.4,side:T.DoubleSide,roughness:.6,metalness:.5}));mast.position.set(S.x+6,sy+15,S.z-5);mast.rotation.y=Math.PI/4;scene.add(mast);
    const bl=new T.Mesh(new T.SphereGeometry(.35,10,8),new T.MeshBasicMaterial({color:'#ff2a2a',toneMapped:false}));bl.position.set(S.x+6,sy+30.4,S.z-5);scene.add(bl);WILD.anim.blink=bl;addCol({t:'c',x:S.x+6,z:S.z-5,r:2});
    const fp=new T.Mesh(new T.CylinderGeometry(.06,.06,7,6),mat('#c9ced4',.3,.8));fp.position.set(S.x-6,sy+3.6,S.z+3);scene.add(fp);
    const flag=new T.Mesh(new T.PlaneGeometry(2.4,1.5,8,1),new T.MeshBasicMaterial({map:textTex('NEXUS',{bg:'#c1f354',fg:'#11140c',size:90,w:256,h:160}),side:T.DoubleSide}));flag.position.set(S.x-4.8,sy+6.3,S.z+3);scene.add(flag);WILD.anim.flag=flag;
    sign('ĐỈNH NEXUS',S.x-2,sy+1.6,S.z+S.r-1.5,Math.PI,5,1,{fg:'#fff',bg:'#3b3a40',size:56,w:512,h:100});
    for(let k=0;k<4;k++){const a=k/4*Math.PI*2+.4;props.flood.push([S.x+Math.cos(a)*(S.r-1.5),S.z+Math.sin(a)*(S.r-1.5),sy+4.2]);}
    WILD.places.push({id:'summit',n:'Đỉnh Nexus',en:'Nexus Peak',x:S.x,z:S.z,r:18,rw:1000});SP.summit={x:S.x,z:S.z,y:sy};
    WILD.parkSummit=['sports',S.x+8,S.z+6,2.4,'#e63946'];}
  /* ---- lighthouse on the north beach, beam turns at night ---- */
  {const lz=-1260,lx=shoreE(lz)-34,ly=.25;const st=makeTex(64,256,(g,w,h)=>{for(let y=0;y<h;y+=64){g.fillStyle='#f4f1ea';g.fillRect(0,y,w,32);g.fillStyle='#c0392b';g.fillRect(0,y+32,w,32);}});
    const tw=new T.Mesh(new T.CylinderGeometry(2.1,3,24,24),new T.MeshStandardMaterial({map:st,roughness:.6}));tw.position.set(lx,ly+12,lz);tw.castShadow=Q.shadows;scene.add(tw);
    const gal=new T.Mesh(new T.CylinderGeometry(3,3,.4,24),mat('#2b2e33',.5,.6));gal.position.set(lx,ly+24.2,lz);scene.add(gal);
    const lamp=new T.Mesh(new T.CylinderGeometry(1.6,1.6,2.4,16),new T.MeshBasicMaterial({color:'#fff2b0',toneMapped:false}));lamp.position.set(lx,ly+25.6,lz);scene.add(lamp);
    const cap=new T.Mesh(new T.ConeGeometry(2.2,2,16),mat('#c0392b',.5));cap.position.set(lx,ly+27.8,lz);scene.add(cap);
    const bg=new T.ConeGeometry(4,90,16,1,true);bg.translate(0,-45,0);bg.rotateZ(Math.PI/2);const bm=new T.MeshBasicMaterial({color:'#fff6c8',transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false});
    const beam=new T.Group();beam.add(new T.Mesh(bg,bm));const b2=new T.Mesh(bg,bm);b2.rotation.y=Math.PI;beam.add(b2);beam.position.set(lx,ly+25.6,lz);scene.add(beam);WILD.anim.beam={g:beam,m:bm,lamp};
    house(lx-12,lz+6,7,6,3.2,'#f2efe6',1,ly);addCol({t:'c',x:lx,z:lz,r:3.1});
    WILD.places.push({id:'light',n:'Hải đăng Mũi Bắc',en:'North Cape Lighthouse',x:lx,z:lz,r:30,rw:250});SP.lighthouse={x:lx,z:lz};}
  /* ---- named spots with no buildings ---- */
  WILD.places.push({id:'meadow',n:'Đồng cỏ Hoa Dại',en:'Wildflower Meadow',x:PL.meadow.x,z:PL.meadow.z,r:60,rw:150},{id:'forest',n:'Rừng Thông Già',en:'Old Pine Forest',x:PL.forest.x,z:PL.forest.z,r:70,rw:200});
  if(SP.lookout)WILD.places.push({id:'lookout',n:'Điểm ngắm Đèo Nexus',en:'Nexus Pass Lookout',x:SP.lookout.x,z:SP.lookout.z,r:20,rw:200});
  addCol({t:'b',x0:WA.x0-5,x1:-HWY_D0-22,z0:RZ0,z1:RZ1,h:.3});
  addMesh(RF.geo(),new T.MeshStandardMaterial({map:TX.shingleRed,roughness:.85}),true);
  {const hm=new T.Mesh(buildVC(HP.filter(p=>p.geo)),new T.MeshStandardMaterial({vertexColors:true,roughness:.85}));hm.castShadow=hm.receiveShadow=Q.shadows;scene.add(hm);}
  /* ---- road signs at the city exit and the lake turn-off ---- */
  {const sp=new T.CylinderGeometry(.08,.08,3.4,8);sp.translate(0,1.7,0);for(const[x,z,t,ry]of[[9,-468,'↑ HỒ GƯƠNG · LÀNG THÔNG · ĐỈNH NEXUS',0],[-150,-748,'→ HỒ GƯƠNG · KHU CẮM TRẠI',Math.PI*.15]]){const y=heightAt(x,z);sign(t,x,y+3.6,z,ry,9,1.1,{fg:'#fff',bg:'#2f7a46',size:44,w:1024,h:120});const m=new T.Mesh(sp,mat('#8a8f96',.5,.6));m.position.set(x,y,z);scene.add(m);}}
  /* ---- forest: pines on the hills and mountains, broadleaf trees and boulders in the meadow ---- */
  {const pines=[],broad=[],rocks=[];const NP=MOBILE?1300:3600,NB=MOBILE?160:420,NR=MOBILE?120:300;
    const ok=(x,z,road)=>{if(inCity(x,z)||x>425||z<W.WZ0+200||x<W.WX0+190)return false;if(Math.hypot(Math.max(0,EXT.x0-x),Math.max(0,EXT.z0-z))<30)return false;if(rdAt(x,z)<road)return false;
      if(Math.hypot(x-L.x,z-L.z)<L.r+8)return false;for(const p of[PL.village,PL.camp,PL.mine,PL.summit,PL.farm,PL.oldq,PL.harbor,PL.highland,PL.minetown]){if(Math.hypot(x-p.x,z-p.z)<(p.r||20)+14)return false;}if(SP.lighthouse&&Math.hypot(x-SP.lighthouse.x,z-SP.lighthouse.z)<20)return false;return true;};
    for(let k=0;k<NP*4&&pines.length<NP;k++){const x=W.WX0+rng()*(W.WX1-W.WX0),z=W.WZ0+rng()*(W.WZ1-W.WZ0);if(!ok(x,z,10))continue;const y=heightAt(x,z);if(y>104)continue;
      const city=Math.hypot(Math.max(0,EXT.x0-x),Math.max(0,EXT.z0-z)),dens=clamp((city-120)/260,0,1)*clamp(.55+nz(x*.8,z*.8),0,1);if(rng()>dens)continue;
      if(Math.abs(heightAt(x+3,z)-y)>2.6||Math.abs(heightAt(x,z+3)-y)>2.6)continue;pines.push([x,y,z,.75+rng()*.8]);addCol({t:'c',x,z,r:.45});}
    for(let k=0;k<NB*6&&broad.length<NB;k++){const x=W.WX0+rng()*(W.WX1-W.WX0),z=W.WZ0+rng()*(W.WZ1-W.WZ0);if(!ok(x,z,9))continue;const city=Math.hypot(Math.max(0,EXT.x0-x),Math.max(0,EXT.z0-z));if(city>420||rng()<.35)continue;const y=heightAt(x,z);broad.push([x,y,z,.8+rng()*.6]);addCol({t:'c',x,z,r:.5});}
    for(let k=0;k<NR*6&&rocks.length<NR;k++){const x=W.WX0+rng()*(W.WX1-W.WX0),z=W.WZ0+rng()*(W.WZ1-W.WZ0);if(!ok(x,z,9))continue;const y=heightAt(x,z);if(y<30&&Math.hypot(x-L.x,z-L.z)>L.r+40&&rng()<.7)continue;const s=.6+rng()*2.2;rocks.push([x,y,z,s]);if(s>1)addCol({t:'c',x,z,r:s*.8});}
    const tr=new T.CylinderGeometry(.18,.3,3,6,1,true);tr.translate(0,1.5,0);const c1=new T.ConeGeometry(2.3,4.4,8,1,true);c1.translate(0,4.3,0);const c2=new T.ConeGeometry(1.7,3.6,8,1,true);c2.translate(0,6.6,0);const c3=new T.ConeGeometry(1.1,2.6,8,1,true);c3.translate(0,8.4,0);const cones=mergeGeos([c1,c2,c3]);cones.computeVertexNormals();
    const pl=(p,d,i)=>{d.position.set(p[0],p[1]-.15,p[2]);d.scale.setScalar(p[3]);d.rotation.y=i*1.7;};
    instFol(PINEG||(PINEG=coniferGeo({seed:11})),NEEDLEM,pines,pl);
    const bt=new T.CylinderGeometry(.22,.32,3.2,6);bt.translate(0,1.6,0);const cn=new T.IcosahedronGeometry(2.4,0);cn.translate(0,4.4,0);
    instFol(BROADG2||(BROADG2=broadleafGeo({seed:5,cy:4.4,r:2.4,h:1.9,color:'#6a9e48'})),LEAFM,broad,pl);
    const rg=new T.DodecahedronGeometry(1,0);const ri=inst(rg,mat('#8d877d',.95),rocks,(p,d,i)=>{d.position.set(p[0],p[1]+p[3]*.25,p[2]);d.scale.set(p[3]*1.2,p[3]*.8,p[3]);d.rotation.set(i*.7,i*1.3,0);},true);if(ri)ri.frustumCulled=false;}
  /* ---- 20 hidden Nexus gems to find around the wilds and the hills ---- */
  {const C=PL.camp,S=PL.summit,F=PL.farm,V=PL.village,M=WILD.mineIn;const pts=[[S.x-9,S.z-6],[L.x+14,L.z-L.r-24],[L.x+2,L.z+L.r-12],[C.x+10,C.z-14],[M.x,M.z],[F.x+36,F.z-46],[V.x+12,V.z+18],[SP.lighthouse.x+5,SP.lighthouse.z+4],
      [PL.meadow.x+20,PL.meadow.z+10],[PL.forest.x+8,PL.forest.z-30],[270,-1330],[-1090,-1110],[-420,-560],[300,-620],[-1200,-480],[-300,-1180],[480,-1460]];
    if(SP.lookout)pts.push([SP.lookout.x+6,SP.lookout.z+9]);pts.push([-760,300],[-560,-260]);
    for(const[x,z]of pts.slice(0,20)){WILD.gems.push({x,z,y:heightAt(x,z)+1.3});}
    const g=new T.OctahedronGeometry(.45,0);const m=new T.MeshStandardMaterial({color:lin('#7ef9ff'),emissive:lin('#38d8ff'),emissiveIntensity:1.6,roughness:.2,metalness:.3});
    const im=new T.InstancedMesh(g,m,WILD.gems.length);im.frustumCulled=false;im.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(im);WILD.gemIM=im;}
}
/* ---------- TOWNS: five new places spread over the map, each with its own look, doors you can walk through and hidden diamonds ----------
   Old Quarter (lanterns, canal, covered bridge, pagoda) · North Harbour (quay, piers, boats, cranes, containers)
   Cloud Hill highland town (villas, church, night market, pines) · Silver Mine frontier town (false fronts, boardwalks, water tower, windmill)
   West Nexus (glass towers, plaza fountain, cinema, villas with pools, football pitch) */
{const PL=WILD.PL,RNG=(()=>{let s=777;return()=>{s=(s*16807)%2147483647;return s/2147483647;};})(),rr=(a,b)=>a+RNG()*(b-a),rp=a=>a[Math.floor(RNG()*a.length)];
  const FACG={},flatRoof=new GB(),tileR=new GB(),tileG=new GB(),gw={},VC=[],BOX1=new T.BoxGeometry(1,1,1),CYL=new T.CylinderGeometry(1,1,1,10);
  const LANT={'#ff3b30':[],'#ffcc33':[],'#ff8a1f':[],'#c86bff':[]},LAMPS=[],TREES=[],PINES=[],FLOW=[],STR=[],BOATS=[],MILLS=[];
  const fb=k=>FACG[k]||(FACG[k]=wrapGB(new GB(),k));
  const rdW=(x,z)=>{const G=WGRID;if(!G)return 1e9;const ix=Math.round((x-G.X0)/G.ST),iz=Math.round((z-G.Z0)/G.ST);if(ix<0||iz<0||ix>=G.NX||iz>=G.NZ)return 1e9;return G.RD[iz*G.NX+ix];};
  const vb=(x0,x1,y0,y1,z0,z1,c)=>VC.push({geo:BOX1,pos:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],scale:[Math.max(.01,x1-x0),Math.max(.01,y1-y0),Math.max(.01,z1-z0)],color:c});
  const vc=(x,y0,y1,z,r,c)=>VC.push({geo:CYL,pos:[x,(y0+y1)/2,z],scale:[r,y1-y0,r],color:c});
  const gwb=c=>gw[c]||(gw[c]=new GB());
  const nq=(gb,q,s)=>{const u=[q[1][0]-q[0][0],q[1][1]-q[0][1],q[1][2]-q[0][2]],v=[q[3][0]-q[0][0],q[3][1]-q[0][1],q[3][2]-q[0][2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(n[0],n[1],n[2])||1;n=n.map(a=>a/l);
    if(n[1]<0){q=q.slice().reverse();n=n.map(a=>-a);}const L=Math.hypot(u[0],u[1],u[2]),W=Math.hypot(v[0],v[1],v[2]);gb.quad(q[0],q[1],q[2],q[3],n,[[0,0],[L/s,0],[L/s,W/s],[0,W/s]]);};
  const tri2=(gb,a,b,c)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(n[0],n[1],n[2])||1;n=n.map(q=>q/l);
    gb.tri(a,b,c,n,[[0,0],[1,0],[.5,1]]);gb.tri(a,c,b,n.map(q=>-q),[[0,0],[1,0],[.5,1]]);};
  /* gable roof over a box; ax 'x' puts the ridge along x */
  function gable(gb,x0,x1,z0,z1,y,rh,ax,o,wallC){o=o==null?.5:o;
    if(ax==='x'){const zm=(z0+z1)/2;nq(gb,[[x0-o,y,z0-o],[x1+o,y,z0-o],[x1+o,y+rh,zm],[x0-o,y+rh,zm]],2.2);nq(gb,[[x1+o,y,z1+o],[x0-o,y,z1+o],[x0-o,y+rh,zm],[x1+o,y+rh,zm]],2.2);
      if(wallC)for(const x of[x0,x1])tri2(gwb(wallC),[x,y,z0],[x,y,z1],[x,y+rh,zm]);}
    else{const xm=(x0+x1)/2;nq(gb,[[x0-o,y,z1+o],[x0-o,y,z0-o],[xm,y+rh,z0-o],[xm,y+rh,z1+o]],2.2);nq(gb,[[x1+o,y,z0-o],[x1+o,y,z1+o],[xm,y+rh,z1+o],[xm,y+rh,z0-o]],2.2);
      if(wallC)for(const z of[z0,z1])tri2(gwb(wallC),[x0,y,z],[x1,y,z],[xm,y+rh,z]);}}
  /* hipped roof (four slopes), used for the pagoda tiers and the villas */
  function hip(gb,x0,x1,z0,z1,y,rh,o){o=o==null?.6:o;const a=x0-o,b=x1+o,c=z0-o,d=z1+o,w=b-a,dd=d-c,k=Math.min(w,dd)/2,top=y+rh;
    if(w>=dd){const r0=a+k,r1=b-k,zm=(c+d)/2;nq(gb,[[a,y,c],[b,y,c],[r1,top,zm],[r0,top,zm]],2.2);nq(gb,[[b,y,d],[a,y,d],[r0,top,zm],[r1,top,zm]],2.2);tri2(gb,[a,y,d],[a,y,c],[r0,top,zm]);tri2(gb,[b,y,c],[b,y,d],[r1,top,zm]);}
    else{const r0=c+k,r1=d-k,xm=(a+b)/2;nq(gb,[[a,y,d],[a,y,c],[xm,top,r0],[xm,top,r1]],2.2);nq(gb,[[b,y,c],[b,y,d],[xm,top,r1],[xm,top,r0]],2.2);tri2(gb,[a,y,c],[b,y,c],[xm,top,r0]);tri2(gb,[b,y,d],[a,y,d],[xm,top,r1]);}}
  /* a building: textured facade box + collider; returns the top height */
  function bld(k,x0,x1,z0,z1,y,h,flat){fb(k).box(x0,x1,y-.8,y+h,z0,z1,{top:flat===false?null:flatRoof,uo:RNG()});colB(x0,x1,z0,z1,y+h);return y+h;}
  /* a door on a facade facing h (0:+z, PI:-z, PI/2:+x, -PI/2:-x) that leads into one of the interiors */
  function door(x,z,h,room,y,w,ht,col,txt){const fx=Math.round(Math.sin(h)),fz=Math.round(Math.cos(h));w=w||1.6;ht=ht||2.5;col=col||'#4b3526';
    if(fz)vb(x-w/2,x+w/2,y,y+ht,z+fz*.0-.07,z+fz*.0+.07+fz*.02,col);else vb(x-.07,x+.07+fx*.02,y,y+ht,z-w/2,z+w/2,col);
    if(fz)vb(x-w/2-.15,x+w/2+.15,y+ht,y+ht+.18,z-.1,z+.1,'#e8dfcc');else vb(x-.1,x+.1,y+ht,y+ht+.18,z-w/2-.15,z+w/2+.15,'#e8dfcc');
    GDOORS.push({id:'t'+GDOORS.length,x:x+fx*1.4,z:z+fz*1.4,h,room,txt});}
  const lamp=(x,z,y)=>{LAMPS.push([x,y,z]);props.flood.push([x,z,y+4.6]);addCol({t:'c',x,z,r:.18});};
  const tree=(x,z,y,s)=>{TREES.push([x,y,z,s||1]);addCol({t:'c',x,z,r:.45});};
  const pine=(x,z,y,s)=>{PINES.push([x,y,z,s||1]);addCol({t:'c',x,z,r:.45});};
  const lanternString=(x0,z0,x1,z1,y,sag,step)=>{const n=Math.max(2,Math.round(hyp(x1-x0,z1-z0)/(step||1.6)));const keys=Object.keys(LANT);let px=x0,pz=z0,py=y;
    for(let i=1;i<=n;i++){const t=i/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,yy=y-sag*4*t*(1-t);STR.push(px,py,pz,x,yy,z);px=x;pz=z;py=yy;if(i<n)LANT[keys[(i+Math.round(Math.abs(x0)))%4]].push([x,yy-.35,z]);}};
  const town=(id,n,en,x,z,r,rw)=>{WILD.places.push({id,n,en,x,z,r:r*.6,rw});TOWNS.push({id,x,z,r});};
  const dia=(x,z,y)=>DIAS.push({x,z,y:(y==null?heightAt(x,z):y)+1.1});
  const archSign=(text,x,z,y,ry,span,col)=>{const c=Math.cos(ry),s=Math.sin(ry),ax=c,az=-s;for(const e of[-1,1]){const px=x+ax*e*span/2,pz=z+az*e*span/2;vb(px-.35,px+.35,y,y+6.2,pz-.35,pz+.35,col);addCol({t:'c',x:px,z:pz,r:.4});}
    const bx=Math.abs(ax)>.5;if(bx)vb(x-span/2-.6,x+span/2+.6,y+6.2,y+6.8,z-.45,z+.45,col);else vb(x-.45,x+.45,y+6.2,y+6.8,z-span/2-.6,z+span/2+.6,col);
    sign(text,x+Math.sin(ry)*.47,y+5.6,z+Math.cos(ry)*.47,ry,Math.min(span-1.4,9),1.1,{fg:'#fff',bg:col,size:64,w:1024,h:128});sign(text,x-Math.sin(ry)*.47,y+5.6,z-Math.cos(ry)*.47,ry+Math.PI,Math.min(span-1.4,9),1.1,{fg:'#fff',bg:col,size:64,w:1024,h:128});};

  /* ======== 1. PHỐ CỔ ĐÈN LỒNG — Lantern Old Quarter ======== */
  {const O=PL.oldq,y=O.y,Z=-600,SN=-611.5,SS=-588.5;
    const pave=new GB();pave.flat(-462,-292,y+.14,SN,Z-5.7,3);pave.flat(-462,-292,y+.14,Z+5.7,SS-.01,3);
    const COLS=['houseYellow','decoYellow','houseYellow','aptPeach','houseYellow','stone'],WALLC={houseYellow:'#d8c38a',decoYellow:'#dcc58e',aptPeach:'#d9b48e',stone:'#cdbf9f'};
    const row=(xa,xb,side)=>{let x=xa;while(x<xb-5){const w=Math.min(xb-x,rr(6.2,8.2));if(w<5)break;const k=rp(COLS),h=rr(6.4,7.6),z0=side<0?SN-12:SS,z1=side<0?SN:SS+12;
        const top=bld(k,x,x+w,z0,z1,y,h,false);gable(tileR,x,x+w,z0,z1,top,2.3,'x',.55,WALLC[k]);
        const fz=side<0?z1:z0,o=side<0?1:-1;// street side
        vb(x+.4,x+w-.4,y+3.5,y+3.65,fz+o*0,fz+o*1.1,'#6b3f24');for(let px=x+.6;px<x+w-.4;px+=.5)vb(px-.03,px+.03,y+3.65,y+4.5,fz+o*1.05-.03,fz+o*1.05+.03,'#6b3f24');vb(x+.4,x+w-.4,y+4.45,y+4.55,fz+o*1.02,fz+o*1.1,'#6b3f24');
        for(const t of[.28,.72])vb(x+w*t-.55,x+w*t+.55,y+4.0,y+5.6,fz+o*.02-.01,fz+o*.06,'#355c4a');
        vb(x+.3,x+w-.3,y+2.9,y+3.0,fz,fz+o*1.6,rp(['#b23a48','#2b6cb0','#2f855a','#c05621']));
        LANT[rp(Object.keys(LANT))].push([x+w*.25,y+3.2,fz+o*1.3]);LANT[rp(Object.keys(LANT))].push([x+w*.75,y+3.2,fz+o*1.3]);
        const rm=RNG();door(x+w/2,fz,side<0?0:Math.PI,rm<.12?'mart':rm<.2?'clothes':'flat',y,1.5,2.5,'#5a3a22');
        x+=w;}};
    row(-458,-386,-1);row(-379,-296,-1);row(-458,-403,1);row(-338,-296,1);
    // the teahouse: a wider building with a sign
    {const x0=-386,x1=-379;vb(x0,x1,y,y+.15,SN-12,SN,'#8c8174');}
    for(let x=-452;x<=-300;x+=8)lanternString(x,SN+.5,x+3,SS-.5,y+6.2,1.2,1.5);
    // pagoda in a stone yard on the south side
    {const cx=-380,cz=-566,pv=new GB();pv.flat(-402,-358,y+.15,-588.4,-544,3);addMesh(pv.geo(),new T.MeshStandardMaterial({map:TX.walk,color:lin('#b9ad98'),roughness:.95}),false);
      let s=8,yy=y;for(let t=0;t<3;t++){const h=t?2.6:3.4;vb(cx-s/2,cx+s/2,yy,yy+h,cz-s/2,cz+s/2,t?'#9b3328':'#a33b2b');for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])vc(cx+a*s/2,yy,yy+h,cz+b*s/2,.22,'#5a2418');yy+=h;hip(tileR,cx-s/2,cx+s/2,cz-s/2,cz+s/2,yy,1.4,1.3);yy+=.9;s-=2.2;}
      vc(cx,yy+.4,yy+3,cz,.12,'#c9a227');VC.push({geo:new T.SphereGeometry(.35,10,8),pos:[cx,yy+3.1,cz],color:'#f2c84b'});colB(cx-4,cx+4,cz-4,cz+4,yy);
      vb(cx-1,cx+1,y,y+.9,cz+6,cz+7,'#7a7a72');LANT['#ff3b30'].push([cx-4.4,y+3,cz+4.4],[cx+4.4,y+3,cz+4.4],[cx-4.4,y+3,cz-4.4],[cx+4.4,y+3,cz-4.4]);
      for(const[a,b]of[[-16,-14],[16,-14],[-16,14],[16,14]])tree(cx+a,cz+b,y,1.1);dia(cx+5.5,cz-6);}
    // canal behind the north row with a covered bridge
    {const z0=-656,z1=-646,cx=-377;const wg=new GB();wg.flat(-462,-292,y-.7,z0,z1,6);const wm=addMesh(wg.geo(),new T.MeshStandardMaterial({color:lin('#2f6f6a'),roughness:.1,metalness:.2}),false);
      vb(-462,-292,y-1.6,y+.25,z0-.6,z0,'#8a8578');vb(-462,-292,y-1.6,y+.25,z1,z1+.6,'#8a8578');
      colX(-462,cx-3.2,z0,z1,3);colX(cx+3.2,-292,z0,z1,3);
      vb(cx-3,cx+3,y+.05,y+.3,z0-1.5,z1+1.5,'#7a4a2a');for(const a of[-1,1])for(const b of[z0-1.2,(z0+z1)/2,z1+1.2])vc(cx+a*2.7,y+.3,y+3,b,.14,'#9b2f22');
      gable(tileR,cx-3,cx+3,z0-1.5,z1+1.5,y+3,1.6,'z',.5,'#9b2f22');colX(cx-3.3,cx-2.6,z0-1.5,z1+1.5,3);colX(cx+2.6,cx+3.3,z0-1.5,z1+1.5,3);
      sign('CẦU MÁI ĐỎ',cx,y+3.4,z1+1.95,0,3.2,.5,{fg:'#ffe08a',bg:'#5a1a12',size:56,w:512,h:96});dia(-300,z1+2.2);dia(-456,z0-2.5);
      for(let x=-455;x<-300;x+=14){tree(x,z1+5,y,.9);tree(x+7,z0-5,y,.9);}}
    // tea house on the south side of the main street
    {const x0=-356,x1=-340,z0=SS,z1=SS+13;const top=bld('decoYellow',x0,x1,z0,z1,y,7.2,false);gable(tileR,x0,x1,z0,z1,top,2.6,'x',.6,'#dcc58e');door((x0+x1)/2,z0,Math.PI,'tea',y,2,2.6,'#5a1a12',()=>L('Vào Trà quán Phố Cổ','Enter the Old Quarter Teahouse'));
      sign('TRÀ QUÁN PHỐ CỔ',(x0+x1)/2,y+5.4,z0-.08,Math.PI,5.5,.8,{fg:'#ffe08a',bg:'#5a1a12',size:60,w:1024,h:140});}
    archSign('PHỐ CỔ ĐÈN LỒNG',-290,Z,y,Math.PI/2,13,'#8f1d16');
    for(let x=-450;x<-300;x+=24){lamp(x,SN+6.3,y);lamp(x+12,SS-6.3,y);}
    dia(-383,SN-14);dia(-460,SS+6);
    town('oldq','Phố Cổ Đèn Lồng','Lantern Old Quarter',O.x,-600,110,600);
    addMesh(pave.geo(),new T.MeshStandardMaterial({map:TX.walk,color:lin('#c9b79a'),roughness:.95}),false);}

  /* ======== 2. CẢNG BẮC — North Harbour ======== */
  {const H=PL.harbor,y=H.y,QX0=446,QX1=538,QZ0=-736,QZ1=-574;
    PADS.push({x0:QX0,x1:QX1+.5,z0:QZ0,z1:QZ1,y:y+.05});
    const deck=new GB();deck.box(QX0,QX1,y-3,y+.05,QZ0,QZ1,{uw:4,uh:4,top:undefined});addMesh(deck.geo(),new T.MeshStandardMaterial({map:TX.walk,color:lin('#a7a39b'),roughness:.95}),true);
    vb(QX1-.4,QX1,y+.05,y+.25,QZ0,QZ1,'#e8c24a');for(let z=QZ0+4;z<QZ1;z+=8)vc(QX1-.6,y+.05,y+.6,z,.2,'#2a2e33');
    // three finger piers out into the sea, walkable
    for(const pz of[-716,-655,-594]){const p={x0:QX1-.5,x1:612,z0:pz-3,z1:pz+3,y:y-.15};PADS.push(p);AREAS.push({x0:QX0,x1:612,z0:pz-3.2,z1:pz+3.2});
      const g=new GB();for(let x=p.x0;x<p.x1;x+=.6)g.box(x,x+.52,p.y-.18,p.y,p.z0,p.z1,{uw:1,uh:1,top:undefined});addMesh(g.geo(),mat('#8a6a48',.85),true);
      for(let x=p.x0+2;x<p.x1;x+=4)for(const s of[p.z0+.2,p.z1-.2])vc(x,-2,p.y+.6,s,.16,'#5a4030');
      // boats moored on both sides
      for(const s of[-1,1]){if(RNG()<.25)continue;const bx=rr(560,595),bz=pz+s*7.5;BOATS.push({x:bx,z:bz,c:rp(['#e63946','#2a9d8f','#f4f1ea','#3a86ff','#ffb703']),len:rr(8,12),ph:RNG()*6});}}
    AREAS.push({x0:QX0,x1:QX1+.5,z0:QZ0,z1:QZ1});
    // containers and a gantry crane on the quay
    const CC=['#c0392b','#2e86de','#27ae60','#f39c12','#8e44ad','#16a085','#d35400'];
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){const x0=462+j*7,z0=-650+i*3,n=1+Math.floor(RNG()*3);for(let k=0;k<n;k++){vb(x0,x0+6,y+k*2.6,y+k*2.6+2.55,z0,z0+2.5,rp(CC));}colX(x0,x0+6,z0,z0+2.5,n*2.6);}
    dia(476,-653.5);
    {const cz0=-700,cz1=-676,cx0=500,cx1=530,H2=y+26;for(const x of[cx0,cx1])for(const z of[cz0,cz1]){vb(x-.6,x+.6,y,H2,z-.6,z+.6,'#e8b400');addCol({t:'c',x,z,r:.8});}
      vb(cx0-.8,cx1+.8,H2,H2+1.6,cz0-.8,cz0+.8,'#e8b400');vb(cx0-.8,cx1+.8,H2,H2+1.6,cz1-.8,cz1+.8,'#e8b400');vb(cx0-12,cx1+26,H2+1.6,H2+3,(cz0+cz1)/2-1,(cz0+cz1)/2+1,'#e8b400');vb(cx0+6,cx0+12,H2+3,H2+6,(cz0+cz1)/2-2,(cz0+cz1)/2+2,'#33383f');
      for(let k=0;k<8;k++){const x=cx0+2+k*3.5;vb(x-.08,x+.08,y+1,H2,cz0-.1,cz0+.1,'#c99c00');}props.flood.push([cx0,cz0,H2+1],[cx1,cz1,H2+1]);}
    // warehouses and the fish market between the road and the quay
    const W2=['brick','brick','stone'];
    {const x0=404,x1=444;let z=-744;const plan=[[22,'ware','CHỢ CÁ CẢNG BẮC'],[18,'sea','NHÀ HÀNG HẢI SẢN BIỂN XANH'],[14,'mart','TẠP HOÁ BẾN CẢNG'],[30,'ware','KHO HÀNG 07'],[22,'ware','KHO HÀNG 08'],[20,'hotel','NHÀ NGHỈ THUYỀN TRƯỞNG']];
      for(const[d,room,nm]of plan){const z0=z,z1=z+d-2,h=room==='hotel'?13:room==='sea'?6:rr(8,10),k=room==='sea'?'decoWhite':room==='hotel'?'aptMint':rp(W2);const top=bld(k,x0,x1,z0,z1,y,h,true);
        const sea=room==='sea',dx=sea?x1:x0,hh=sea?Math.PI/2:-Math.PI/2;door(dx,(z0+z1)/2,hh,room,y,room==='ware'?3.6:1.8,room==='ware'?3.6:2.6,room==='ware'?'#5a5f66':'#2a3a48',room==='sea'?()=>L('Vào Nhà hàng Hải sản Biển Xanh','Enter the Blue Sea seafood restaurant'):null);
        sign(nm,dx+(sea?.08:-.08),y+Math.min(h-1,5),(z0+z1)/2,hh,Math.min(d-3,9),.9,{fg:'#fff',bg:sea?'#1d5f8a':room==='hotel'?'#2f6b4f':'#33383f',size:52,w:1024,h:110});
        if(sea){vb(x1,x1+6,y,y+.15,z0,z1,'#9a7a58');for(let k=0;k<3;k++){const tz=z0+3+k*5;vc(x1+3,y,y+.75,tz,.6,'#f4f1ea');vc(x1+3,y,y+2.6,tz,.04,'#ddd');VC.push({geo:new T.ConeGeometry(1.4,.7,10),pos:[x1+3,y+2.8,tz],color:rp(['#e63946','#2a9d8f','#ffb703'])});}}
        z+=d;}
      dia(x0-1.5,-695);}
    // fishermen's houses on the hillside west of the road
    {let z=-744;const KK=['aptMint','aptPeach','houseBlue','aptCream','houseWhite','aptLav'];while(z<-570){const d=rr(12,16),x1=380,x0=x1-rr(12,16),h=rr(7,14),k=rp(KK);bld(k,x0,x1,z,z+d,y,h,true);door(x1,z+d/2,Math.PI/2,'flat',y,1.4,2.4,'#5a3d28');z+=d+rr(3,6);}
      dia(358,-600);}
    for(let z=-740;z<-560;z+=20){lamp(399.5,z,y);lamp(384.5,z+10,y);}
    for(const p of[[392,-760],[300,-740],[310,-600]])tree(p[0],p[1],y,1);
    archSign('CẢNG BẮC NEXUS',392,-548,heightAt(392,-548),0,13,'#1d5f8a');dia(610,-594);dia(608,-716);
    town('harbor','Cảng Bắc','North Harbour',430,-655,110,600);}

  /* ======== 3. ĐỒI MÂY — Cloud Hill highland town ======== */
  {const Hh=PL.highland,y=Hh.y,Z=-1048,SN=Z-7.5,SS=Z+7.5;
    const pave=new GB();
    // villas with steep roofs, gardens and white fences
    const VK=['houseWhite','houseBlue','houseSage','houseYellow','houseWhite'];const villa=(x,side,room)=>{const w=11,d=9,z0=side<0?SN-6-d:SS+6,z1=z0+d,k=rp(VK),top=bld(k,x-w/2,x+w/2,z0,z1,y,6.6,false);
        hip(tileG,x-w/2,x+w/2,z0,z1,top,3.2,.7);vb(x+2,x+3,top,top+3.6,z0+2,z0+3,'#7a6a5a');
        const fz=side<0?z1:z0,o=side<0?1:-1;door(x,fz,side<0?0:Math.PI,room||'flat',y,1.5,2.5,'#2f4a5f');
        for(let t=-5;t<=5;t+=.6)vb(x+t-.04,x+t+.04,y,y+.9,fz+o*5.6-.04,fz+o*5.6+.04,'#f4f1ea');vb(x-5.5,x-.9,y+.75,y+.85,fz+o*5.6-.05,fz+o*5.6+.05,'#f4f1ea');vb(x+.9,x+5.5,y+.75,y+.85,fz+o*5.6-.05,fz+o*5.6+.05,'#f4f1ea');
        for(let t=0;t<16;t++)FLOW.push([x+rr(-5,5),y,fz+o*rr(1,4.8),rp(['#ff6b9a','#ffd166','#c77dff','#ff8fab','#f94144','#ffffff'])]);
        pave.flat(x-.8,x+.8,y+.04,Math.min(fz,fz+o*5.6),Math.max(fz,fz+o*5.6),2);};
    for(let x=-605;x<=-470;x+=27){if(x>-600)villa(x,-1);if(x<-480)villa(x,1);}
    // hotel
    {const x0=-640,x1=-616,z0=SN-16,z1=SN-2,top=bld('houseWhite',x0,x1,z0,z1,y,10,false);hip(tileG,x0,x1,z0,z1,top,4,.8);door((x0+x1)/2,z1,0,'hotel',y,2.4,2.8,'#2f4a5f',()=>L('Vào Khách sạn Đồi Mây','Enter the Cloud Hill Hotel'));
      sign('KHÁCH SẠN ĐỒI MÂY',(x0+x1)/2,y+7.6,z1+.08,0,8,1,{fg:'#ffffff',bg:'#3d5677',size:60,w:1024,h:128});}
    // stone church with a steeple
    {const x0=-458,x1=-442,z0=SS+4,z1=SS+34,cx=(x0+x1)/2;bld('stone',x0,x1,z0,z1,y,9,false);gable(tileG,x0,x1,z0,z1,y+9,4.5,'z',.4,'#cdbf9f');
      const tz0=z0-4,tz1=z0+1.5;bld('stone',cx-3,cx+3,tz0,tz1,y,20,false);hip(tileG,cx-3,cx+3,tz0,tz1,y+20,7,.3);vb(cx-.08,cx+.08,y+27,y+29.4,(tz0+tz1)/2-.08,(tz0+tz1)/2+.08,'#e8e1cf');vb(cx-.7,cx+.7,y+28.4,y+28.6,(tz0+tz1)/2-.08,(tz0+tz1)/2+.08,'#e8e1cf');
      VC.push({geo:new T.CircleGeometry(1.1,20).rotateY(Math.PI),pos:[cx,y+15,tz0-.02],color:'#f4f1ea'});
      door(cx,tz0,Math.PI,'church',y,2.2,3.4,'#5a3a22',()=>L('Vào Nhà thờ Đồi Mây','Enter Cloud Hill Church'));
      for(const t of[.3,.5,.7])vb(x1+.02,x1+.06,y+3,y+6.5,z0+(z1-z0)*t-.6,z0+(z1-z0)*t+.6,'#5a8fc9');dia(x0-1.8,z1-2);}
    // night market: striped stalls with string lights along the east end
    for(let x=-436;x<=-400;x+=6)for(const s of[-1,1]){const z=s<0?SN-2.4:SS+2.4;vb(x-2.2,x+2.2,y,y+.95,z-1,z+1,'#7a5a3a');for(const a of[-1,1])for(const b of[-1,1])vb(x+a*2.1-.05,x+a*2.1+.05,y,y+2.6,z+b*.95-.05,z+b*.95+.05,'#ddd');
      vb(x-2.4,x+2.4,y+2.6,y+2.75,z-1.3,z+1.3,rp(['#e63946','#2a9d8f','#ffb703','#7b2cbf']));for(let k=0;k<5;k++)VC.push({geo:BOX1,pos:[x-1.6+k*.8,y+1.05,z],scale:[.5,.2,.5],color:rp(['#f4a261','#e9c46a','#a33b20','#6a994e','#ff8fab'])});colX(x-2.2,x+2.2,z-1,z+1,2.7);}
    lanternString(-438,SN-1,-398,SN-1,y+3.4,.6,1.3);lanternString(-438,SS+1,-398,SS+1,y+3.4,.6,1.3);
    sign('CHỢ ĐÊM ĐỒI MÂY',-418,y+4.8,SN-1.2,0,7,1,{fg:'#ffd166',bg:'#3a1f4a',size:60,w:1024,h:128});
    for(let x=-620;x<-400;x+=22){lamp(x,SN-.6,y);lamp(x+11,SS+.6,y);}
    // ring of pines around the town
    for(let k=0;k<70;k++){const a=RNG()*6.28,r=rr(70,110),x=Hh.x+Math.cos(a)*r*1.3,z=Hh.z+Math.sin(a)*r*.75;if(Math.abs(z-Z)<12||rdW(x,z)<10)continue;pine(x,z,heightAt(x,z),rr(.8,1.4));}
    archSign('ĐỒI MÂY',-566,-1050,y,Math.PI/2,12,'#3d5677');
    dia(-610,SS+18);dia(-392,SN-6);dia(-520,SN-26);
    addMesh(pave.geo(),new T.MeshStandardMaterial({map:TX.walk,color:lin('#cfc6b4'),roughness:.95}),false);
    town('highland','Đồi Mây','Cloud Hill',-520,-1050,100,700);}

  /* ======== 4. MỎ BẠC — Silver Mine frontier town ======== */
  {const M=PL.minetown,y=M.y,Z=-800,SN=Z-7.6,SS=Z+7.6;const WOOD=['#8b5a3c','#a0703f','#6f4a2f','#b88b5a','#7d5236','#9c6b45'];
    for(const s of[-1,1]){const z0=s<0?Z-7.6:Z+4.9,z1=s<0?Z-4.9:Z+7.6;const g=new GB();for(let x=-1112;x<-992;x+=.55)g.box(x,x+.5,y+.05,y+.35,z0,z1,{uw:1,uh:1,top:undefined});addMesh(g.geo(),mat('#7a5a3e',.9),false);}
    const plan=[['saloon','SALOON CHIM ƯNG',16,9.5],['police','VĂN PHÒNG CẢNH SÁT TRƯỞNG',11,7],['mart','CỬA HÀNG TỔNG HỢP',12,7.5],['guns','THỢ SÚNG',9,7],['flat','TIỆM CẮT TÓC',8,6],['hotel','KHÁCH SẠN MỎ BẠC',14,10],['flat','',9,6.5],['diner','QUÁN ĂN THỢ MỎ',11,7],['ware','KHO QUẶNG',14,8],['flat','',9,6]];
    let xs={'-1':-1110,'1':-1110},i=0;
    for(const[room,nm,w,h]of plan){const s=i%2?1:-1;i++;const x0=xs[s],x1=x0+w;xs[s]=x1+rr(2,4);const z0=s<0?SN-12:SS,z1=s<0?SN:SS+12,col=rp(WOOD);
      vb(x0,x1,y-.5,y+h,z0,z1,col);colB(x0,x1,z0,z1,y+h);vb(x0-.1,x1+.1,y+h,y+h+.15,z0-.1,z1+.1,'#4a3424');
      const fz=s<0?z1:z0,o=s<0?1:-1;vb(x0,x1,y+h,y+h+2.4,fz-o*.15,fz+o*.05,col);vb(x0+.2,x1-.2,y+h+1.9,y+h+2.2,fz+o*.06,fz+o*.12,'#3a2a1c');
      for(let px=x0+.25;px<x1;px+=.32)vb(px-.015,px+.015,y,y+h,fz+o*.02,fz+o*.04,'#4a3424');
      vb(x0,x1,y+3.2,y+3.35,fz,fz+o*2.6,'#5a4030');for(const t of[x0+.3,x1-.3])vb(t-.1,t+.1,y,y+3.2,fz+o*2.5-.1,fz+o*2.5+.1,'#5a4030');
      for(const t of[.25,.75])vb(x0+w*t-.6,x0+w*t+.6,y+1.2,y+2.6,fz+o*.02,fz+o*.07,'#a9cfe0');
      if(nm)sign(nm,(x0+x1)/2,y+h+1.1,fz+o*.2,s<0?0:Math.PI,Math.min(w-1,9),1,{fg:'#f4e2c0',bg:'#3a2a1c',size:54,w:1024,h:120,font:'Georgia,serif'});
      const nmF=room==='saloon'?()=>L('Vào Saloon Chim Ưng','Enter the Eagle Saloon'):room==='police'?()=>L('Vào văn phòng cảnh sát trưởng','Enter the sheriff\'s office'):null;
      door((x0+x1)/2,fz,s<0?0:Math.PI,room,y,room==='saloon'?2.2:1.5,2.6,'#3a2414',nmF);
      if(room==='saloon'){vb(x0+2,x0+2.2,y,y+1.1,fz+o*3.2,fz+o*3.4,'#5a4030');vb(x0+1,x0+5,y+1,y+1.1,fz+o*3.2,fz+o*3.4,'#5a4030');}}
    // water tower, windmill, wagon, barrels
    {const x=-1080,z=-770;for(const a of[-1,1])for(const b of[-1,1])vb(x+a*2.4-.15,x+a*2.4+.15,y,y+9,z+b*2.4-.15,z+b*2.4+.15,'#5a4030');vc(x,y+9,y+13,z,3.2,'#7d5236');VC.push({geo:new T.ConeGeometry(3.5,1.6,12),pos:[x,y+13.8,z],color:'#4a3424'});addCol({t:'c',x,z,r:3});dia(x+4.5,z+3);}
    {const x=-985,z=-772,hb=y+11;vb(x-1.2,x+1.2,y,hb,z-1.2,z+1.2,'#a0703f');colB(x-1.2,x+1.2,z-1.2,z+1.2,hb);const g=new T.Group();g.position.set(x,hb-1,z+1.3);
      for(let k=0;k<4;k++){const b=new T.Mesh(new T.BoxGeometry(.5,5.5,.06),mat('#e9dfc9',.8));b.position.y=2.75;const p=new T.Group();p.rotation.z=k*Math.PI/2;p.add(b);g.add(p);}scene.add(g);MILLS.push(g);}
    for(const[bx,bz]of[[-1075,-764],[-1073.8,-764.6],[-1074.5,-763.3],[-990,-766],[-991,-767.2]]){vc(bx,y,y+1,bz,.4,'#6f4a2f');addCol({t:'c',x:bx,z:bz,r:.42});}
    {const x=-960,z=Z+14;vb(x-1.1,x+1.1,y+.7,y+1.5,z-2,z+2,'#8b5a3c');for(const a of[-1,1])for(const b of[-1.5,1.5])VC.push({geo:new T.CylinderGeometry(.6,.6,.12,12).rotateZ(Math.PI/2),pos:[x+a*1.15,y+.6,z+b],color:'#3a2a1c'});colX(x-1.2,x+1.2,z-2,z+2,1.6);}
    for(let x=-1100;x<-990;x+=20)lamp(x,SN+.8,y);
    archSign('MỎ BẠC',-990,Z,y,Math.PI/2,11,'#5a3a22');
    for(let k=0;k<40;k++){const a=RNG()*6.28,r=rr(55,95),x=M.x+Math.cos(a)*r,z=M.z+Math.sin(a)*r;if(Math.abs(z-Z)<26||rdW(x,z)<9||hyp(x+1080,z+770)<8||hyp(x+985,z+772)<6)continue;pine(x,z,heightAt(x,z),rr(.8,1.3));}
    dia(-1113,SN-13);dia(-998,SS+13);dia(-1045,SS+14);
    town('minetown','Thị trấn Mỏ Bạc','Silver Mine Town',M.x,Z,95,700);}

  /* ======== 5. NEXUS TÂY — West Nexus, a modern new town ======== */
  {const y=0,E=8.7;
    // downtown towers
    const tower=(k,x0,x1,z0,z1,h,dx,dz,dh)=>{let a0=x0,a1=x1,c0=z0,c1=z1,yy=y;const tiers=h>60?3:h>35?2:1;for(let t=0;t<tiers;t++){const th=t===tiers-1?h-yy:Math.round(h*(t===0?.55:.27));fb(k).box(a0,a1,yy,yy+th,c0,c1,{top:flatRoof,uo:RNG()});if(t===0)colB(a0,a1,c0,c1,h);yy+=th;const ins=Math.min(a1-a0,c1-c0)*.11;a0+=ins;a1-=ins;c0+=ins;c1-=ins;}
      vb(a0+1,a0+3,yy,yy+3,c0+1,c0+3,'#5a5f66');door(dx,dz,dh,'office',y,3,3.2,'#22323f',null);};
    tower('glassBlue',-1188,-1158,-26,6,86,-1173,6,0);tower('glassTeal',-1150,-1112,-24,16,64,-1112,-4,Math.PI/2);tower('glassSilver',-1188,-1140,36,80,52,-1164,80,0);tower('glassBronze',-1128,-1092,46,138,34,-1110,138,0);
    tower('glassSilver',-1300,-1262,-26,18,58,-1281,18,0);tower('glassBlue',-1250,-1212,-20,30,74,-1212,5,Math.PI/2);tower('decoWhite',-1300,-1260,44,90,22,-1280,90,0);
    {const x0=-1252,x1=-1212,z0=60,z1=138;bld('glassTeal',x0,x1,z0,z1,y,14,true);door(x1,90,Math.PI/2,'gym',y,2.4,2.8,'#22323f',null);door(x1,122,Math.PI/2,'clothes',y,2.4,2.8,'#22323f',null);
      sign('NEXUS FIT · THỜI TRANG TÂY',x1+.08,y+10,105,Math.PI/2,12,1.3,{fg:'#fff',bg:'#7b2cbf',size:56,w:1024,h:120});}
    // plaza with a fountain, cinema, mall, car showroom and café
    {const pz=new GB();pz.flat(-1071,-888,y+.06,-60,141,4);addMesh(pz.geo(),new T.MeshStandardMaterial({map:TX.walk,color:lin('#d9d2c4'),roughness:.9}),false);
      const fx=-980,fzz=50;vc(fx,y,y+.7,fzz,9,'#c9c2b3');vc(fx,y+.7,y+.72,fzz,8.4,'#3a8fb7');vc(fx,y,y+3,fzz,1,'#c9c2b3');vc(fx,y+3,y+3.3,fzz,2.6,'#c9c2b3');vc(fx,y+3.3,y+4.6,fzz,.4,'#c9c2b3');addCol({t:'c',x:fx,z:fzz,r:9.1});
      const jet=new T.Mesh(new T.CylinderGeometry(.15,.6,3,10,1,true),new T.MeshBasicMaterial({color:0xcfefff,transparent:true,opacity:.55}));jet.position.set(fx,y+6,fzz);scene.add(jet);WILD.anim.jet=jet;
      for(let a=0;a<6.28;a+=.785)tree(fx+Math.cos(a)*22,fzz+Math.sin(a)*22,y,1);
      {const x0=-1066,x1=-1026,z0=-55,z1=-12;bld('decoTeal',x0,x1,z0,z1,y,13,true);door(-1046,z1,0,'cinema',y,3.2,3,'#1d1f22',()=>L('Vào Rạp chiếu phim Nexus','Enter Nexus Cinema'));
        sign('RẠP PHIM NEXUS',-1046,y+9.6,z1+.08,0,14,2,{fg:'#ffd166',bg:'#1d1f22',size:80,w:1024,h:150});for(let k=0;k<12;k++)LANT['#ffcc33'].push([x0+2+k*3.3,y+12.2,z1+.3]);}
      {const x0=-950,x1=-893,z0=-55,z1=0;bld('glassSilver',x0,x1,z0,z1,y,16,true);door(-921,z1,0,'mall',y,4,3.2,'#22323f',null);door(x0,-28,-Math.PI/2,'mart',y,2.4,2.8,'#22323f',null);
        sign('NEXUS TÂY MALL',-921,y+13,z1+.08,0,16,2,{fg:'#fff',bg:'#e63946',size:84,w:1024,h:150});}
      {const x0=-950,x1=-893,z0=88,z1=136;bld('glassBlue',x0,x1,z0,z1,y,9,true);door(-921,z0,Math.PI,'cars',y,4,3.2,'#22323f',null);sign('NEXUS MOTORS TÂY',-921,y+7,z0-.08,Math.PI,12,1.4,{fg:'#111',bg:'#c1f354',size:72,w:1024,h:130});}
      {const x0=-1066,x1=-1036,z0=100,z1=136;bld('decoPink',x0,x1,z0,z1,y,8,true);door(-1051,z0,Math.PI,'diner',y,2.2,2.8,'#22323f',null);sign('QUÁN CƠM TÂY THÀNH',-1051,y+6.2,z0-.08,Math.PI,10,1.2,{fg:'#3a2000',bg:'#ffb703',size:62,w:1024,h:128});
        for(let k=0;k<4;k++){const tz=z0-5,tx=x0+4+k*6.5;vc(tx,y,y+.75,tz,.6,'#f4f1ea');vc(tx,y,y+2.6,tz,.04,'#ddd');VC.push({geo:new T.ConeGeometry(1.5,.7,10),pos:[tx,y+2.8,tz],color:'#ffb703'});}}
      dia(-1069,-58);dia(-890,139);}
    // apartments
    {let x=-1190;while(x<-1110){const w=Math.min(rr(22,30),-1092-x);if(w<14)break;const k=rp(['aptPink','aptLav','aptCream','decoTeal','aptMint']);bld(k,x,x+w,165,205,y,rr(18,34),true);door(x+w/2,165,Math.PI,'flat',y,2,2.8,'#2a3038',null);bld(rp(['aptPink','aptLav','aptCream']),x,x+w,250,312,y,rr(14,26),true);door(x+w/2,312,0,'flat',y,2,2.8,'#2a3038',null);x+=w+6;}dia(-1150,228);}
    // villas with pools
    const villa=(cx,cz,face)=>{const w=14,d=11,x0=cx-w/2,z0=cz-d/2,k=rp(['houseWhite','houseBlue','white','houseSage']);bld(k,x0,x0+w,z0,z0+d,y,7,true);vb(x0+2,x0+8,y+7,y+7.4,z0+1,z0+d-1,'#f4f1ea');
      const pz=face>0?z0+d+3:z0-9;vb(x0+1,x0+10,y,y+.18,pz,pz+6,'#e8e4da');vb(x0+1.6,x0+9.4,y+.16,y+.19,pz+.6,pz+5.4,'#38b6d8');colX(x0+1,x0+10,pz,pz+6,.4);
      door(cx+4,face>0?z0+d:z0,face>0?0:Math.PI,'flat',y,1.6,2.6,'#3a2a1c',null);for(let t=0;t<3;t++)tree(x0+w+3,z0+t*5,y,.8);};
    for(const cx of[-1310,-1270,-1230])for(const cz of[180,225,270,315])villa(cx,cz,cz<250?-1:1);
    for(const cx of[-1050,-1010,-970,-930])villa(cx,400,-1);
    dia(-1330,330);dia(-912,425);
    // football pitch and park
    {const x0=-1060,x1=-960,z0=175,z1=305,g=new GB();g.flat(x0,x1,y+.05,z0,z1,6);addMesh(g.geo(),new T.MeshStandardMaterial({map:TX.grass,color:lin('#6fbf5a'),roughness:1}),false);
      const ln='#f4f4f2';vb(x0+2,x1-2,y+.06,y+.08,z0+2,z0+2.15,ln);vb(x0+2,x1-2,y+.06,y+.08,z1-2.15,z1-2,ln);vb(x0+2,x0+2.15,y+.06,y+.08,z0+2,z1-2,ln);vb(x1-2.15,x1-2,y+.06,y+.08,z0+2,z1-2,ln);vb(x0+2,x1-2,y+.06,y+.08,(z0+z1)/2-.07,(z0+z1)/2+.07,ln);
      for(const zz of[z0+2,z1-2]){const cx=(x0+x1)/2;vb(cx-3.7,cx-3.5,y,y+2.4,zz-.1,zz+.1,ln);vb(cx+3.5,cx+3.7,y,y+2.4,zz-.1,zz+.1,ln);vb(cx-3.7,cx+3.7,y+2.3,y+2.45,zz-.1,zz+.1,ln);}
      for(let z=z0;z<z1;z+=12){tree(-950,z+6,y,1.1);tree(-915,z,y,1);}dia(-905,240);}
    for(let x=-1320;x<-890;x+=24){lamp(x,150-E+.6,y);lamp(x+12,150+E-.6,y);}for(let z=-70;z<420;z+=24){lamp(-1080-E+.6,z,y);lamp(-1080+E-.6,z+12,y);}for(let z=-60;z<140;z+=24)lamp(-880-6.2,z,y);
    archSign('NEXUS TÂY',-800,-102,heightAt(-800,-102),Math.PI/2,12,'#2b6cb0');
    town('westside','Nexus Tây','West Nexus',-1100,150,190,800);}

  /* ======== build the shared meshes ======== */
  for(const k in FACG)if(FACG[k].p.length)addMesh(FACG[k].geo(),FAC[k],true);buildDetails();
  if(flatRoof.p.length)addMesh(flatRoof.geo(),ROOF,false);
  if(tileR.p.length)addMesh(tileR.geo(),SHINGLE.red,true);if(tileG.p.length)addMesh(tileG.geo(),SHINGLE.grey,true);
  for(const c in gw)addMesh(gw[c].geo(),mat(c,.9),false);
  for(let s=0;s<VC.length;s+=4000){const m=new T.Mesh(buildVC(VC.slice(s,s+4000)),new T.MeshStandardMaterial({vertexColors:true,roughness:.8}));m.castShadow=Q.shadows;m.receiveShadow=Q.shadows;scene.add(m);}
  if(STR.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(STR,3));scene.add(new T.LineSegments(g,new T.LineBasicMaterial({color:0x2a2420})));}
  {const lg=new T.SphereGeometry(.26,10,8);lg.scale(1,1.3,1);for(const c in LANT){const im=inst(lg,new T.MeshBasicMaterial({color:new T.Color(c),toneMapped:false}),LANT[c],(p,d)=>d.position.set(p[0],p[1],p[2]),false);if(im){im.frustumCulled=false;}}}
  {const pole=new T.CylinderGeometry(.08,.12,4.8,8);pole.translate(0,2.4,0);const head=new T.SphereGeometry(.32,10,8);head.translate(0,4.95,0);
    const im1=inst(pole,mat('#2b2f36',.5,.5),LAMPS,(p,d)=>d.position.set(p[0],p[1],p[2]),true),im2=inst(head,new T.MeshBasicMaterial({color:0xfff1c8,toneMapped:false}),LAMPS,(p,d)=>d.position.set(p[0],p[1],p[2]),false);for(const im of[im1,im2])if(im)im.frustumCulled=false;}
  {const pl=(p,d,i)=>{d.position.set(p[0],p[1]-.15,p[2]);d.scale.setScalar(p[3]);d.rotation.y=i*1.7;};
    const bt=new T.CylinderGeometry(.22,.32,3.2,6);bt.translate(0,1.6,0);const cn=new T.IcosahedronGeometry(2.4,0);cn.translate(0,4.4,0);
    instFol(BROADG2||(BROADG2=broadleafGeo({seed:5,cy:4.4,r:2.4,h:1.9,color:'#6a9e48'})),LEAFM,TREES,pl);
    const tr=new T.CylinderGeometry(.18,.3,3,6,1,true);tr.translate(0,1.5,0);const c1=new T.ConeGeometry(2.3,4.4,8,1,true);c1.translate(0,4.3,0);const c2=new T.ConeGeometry(1.7,3.6,8,1,true);c2.translate(0,6.6,0);const c3=new T.ConeGeometry(1.1,2.6,8,1,true);c3.translate(0,8.4,0);const cones=mergeGeos([c1,c2,c3]);cones.computeVertexNormals();
    instFol(PINEG||(PINEG=coniferGeo({seed:11})),NEEDLEM,PINES,pl);
    const fg=new T.SphereGeometry(.16,6,5);const groups={};for(const f of FLOW)(groups[f[3]]||(groups[f[3]]=[])).push(f);for(const c in groups){const im=inst(fg,mat(c,.7),groups[c],(p,d)=>{d.position.set(p[0],p[1]+.28,p[2]);},false);if(im)im.frustumCulled=false;}}
  // fishing boats that bob on the swell
  for(const b of BOATS){const g=new T.Group();const L2=b.len;g.add(new T.Mesh(buildVC([{geo:new T.BoxGeometry(2.6,1.1,L2),pos:[0,.35,0],color:b.c},{geo:new T.BoxGeometry(2.7,.18,L2+.1),pos:[0,.95,0],color:'#f4f1ea'},{geo:new T.CylinderGeometry(0,1.3,2.2,4).rotateX(Math.PI/2).rotateZ(Math.PI/4),pos:[0,.45,L2/2+1],color:b.c},
      {geo:new T.BoxGeometry(1.9,1.6,2.6),pos:[0,1.8,-L2*.15],color:'#f4f1ea'},{geo:new T.BoxGeometry(1.95,.5,2.65),pos:[0,2.2,-L2*.15],color:'#20303a'},{geo:new T.BoxGeometry(.12,4.5,.12),pos:[0,3,L2*.2],color:'#5a4030'},{geo:new T.BoxGeometry(.06,.06,L2*.6),pos:[0,4.8,0],color:'#5a4030'}]),new T.MeshStandardMaterial({vertexColors:true,roughness:.7})));
    g.position.set(b.x,.05,b.z);g.rotation.y=RNG()<.5?Math.PI/2:-Math.PI/2;g.children[0].castShadow=Q.shadows;scene.add(g);b.g=g;addCol({t:'b',x0:b.x-L2/2,x1:b.x+L2/2,z0:b.z-1.4,z1:b.z+1.4,h:3});}
  WILD.anim.boats=BOATS;WILD.anim.mills=MILLS;}

/* ---------- Nexus International Airport: built on reclaimed land off the south beach, joined to the city by a causeway.
   Runway 09/27, taxiway, apron with jet bridges, a walk-in glass terminal, control tower, hangars with planes you can fly ---------- */
const AIR={planes:[],gates:[],lights:[]};
function colX(x0,x1,z0,z1,h){return addCol({t:'b',x0,x1,z0,z1,h});}
function shapeBox(w,h,d,f,ws){const g=new T.BoxGeometry(w,h,d,ws||1,1,1);const p=g.attributes.position;for(let i=0;i<p.count;i++){const r=f(p.getX(i),p.getY(i),p.getZ(i));p.setXYZ(i,r[0],r[1],r[2]);}g.computeVertexNormals();return g;}
/* airliner, nose towards +z, wheels touch y=0 */
function airlinerGeo(liv,tail){const W='#f2f3f5',G='#c3c7cd',D='#18202b',P=[];
  const fus=new T.CylinderGeometry(2,2,26,20);fus.rotateX(Math.PI/2);P.push({geo:fus,pos:[0,3.2,0],color:W});
  P.push({geo:new T.SphereGeometry(2,20,12),pos:[0,3.2,13],scale:[1,1,2.1],color:W});
  const tc=new T.ConeGeometry(2,9,20);tc.rotateX(-Math.PI/2);P.push({geo:tc,pos:[0,3.7,-17.5],scale:[1,.82,1],color:W});
  P.push({geo:new T.BoxGeometry(4.1,.42,25.6),pos:[0,3.45,0],color:liv},{geo:new T.BoxGeometry(4.06,.5,25.6),pos:[0,2.15,0],color:G});
  const wb=new T.BoxGeometry(.06,.34,.3);for(let z=-11;z<=11.2;z+=.9)for(const s of[-1,1])P.push({geo:wb,pos:[s*1.86,3.95,z],color:D});
  for(const s of[-1,1])P.push({geo:new T.BoxGeometry(.07,1.8,.95),pos:[s*1.92,3.3,10.4],color:'#9aa1aa'});
  P.push({geo:new T.BoxGeometry(2.4,.42,1.1),pos:[0,4.05,14.4],color:D});
  P.push({geo:shapeBox(34,.45,6,(x,y,z)=>{const t=Math.abs(x)/17;return[x,y+t*1.1,z*(1-t*.62)-t*5];},2),pos:[0,2.35,1],color:W});
  for(const s of[-1,1]){const en=new T.CylinderGeometry(1.05,1.15,4.2,16);en.rotateX(Math.PI/2);P.push({geo:en,pos:[s*6.4,1.45,3],color:G});
    const ii=new T.CylinderGeometry(.88,.88,.1,16);ii.rotateX(Math.PI/2);P.push({geo:ii,pos:[s*6.4,1.45,5.12],color:D},{geo:new T.BoxGeometry(.3,.9,2.6),pos:[s*6.4,2.15,2.2],color:G});}
  P.push({geo:shapeBox(.4,7,6.5,(x,y,z)=>{const t=(y+3.5)/7;return[x*(1-t*.5),y,z*(1-t*.5)-t*3.6];}),pos:[0,8.4,-18.4],color:tail});
  P.push({geo:shapeBox(13,.3,3.6,(x,y,z)=>{const t=Math.abs(x)/6.5;return[x,y+t*.5,z*(1-t*.5)-t*2.2];},2),pos:[0,4.1,-19.6],color:W});
  const wh=new T.CylinderGeometry(.5,.5,.42,12);wh.rotateZ(Math.PI/2);
  P.push({geo:new T.CylinderGeometry(.12,.12,1.7,6),pos:[0,1.35,10.6],color:'#3a3f46'},{geo:wh,pos:[0,.5,10.6],color:'#15171a'});
  for(const s of[-1,1])P.push({geo:new T.CylinderGeometry(.16,.16,1.6,6),pos:[s*2.7,1.3,-.6],color:'#3a3f46'},{geo:wh,pos:[s*2.45,.5,-.6],color:'#15171a'},{geo:wh,pos:[s*2.95,.5,-.6],color:'#15171a'});
  return buildVC(P);}
/* small propeller plane, nose towards +z, wheels touch y=0 */
function cessnaGeo(liv){const W='#f4f4f2',D='#1c2430',P=[];
  P.push({geo:shapeBox(1.3,1.5,7.5,(x,y,z)=>{const t=Math.min(1,(z+3.75)/7.5*1.6);return[x*(.32+.68*t),y*(.42+.58*t)+(1-t)*.38,z];}),pos:[0,1.5,0],color:W});
  P.push({geo:new T.BoxGeometry(1.34,.16,6.4),pos:[0,1.25,.4],color:liv});
  for(const s of[-1,1])P.push({geo:new T.BoxGeometry(.06,.55,1.5),pos:[s*.66,2.0,1.6],color:D});
  P.push({geo:new T.BoxGeometry(1.1,.5,.06),pos:[0,2.0,2.45],color:D});
  P.push({geo:shapeBox(11,.16,1.6,(x,y,z)=>{const t=Math.abs(x)/5.5;return[x,y,z*(1-t*.3)];},2),pos:[0,2.38,1.2],color:W},{geo:new T.BoxGeometry(11.04,.17,.3),pos:[0,2.38,.55],color:liv});
  for(const s of[-1,1]){const st=new T.BoxGeometry(.07,1.2,.12);st.rotateZ(s*.95);P.push({geo:st,pos:[s*1.5,1.75,1.2],color:'#9aa1aa'});}
  P.push({geo:shapeBox(.14,1.6,1.4,(x,y,z)=>{const t=(y+.8)/1.6;return[x,y,z*(1-t*.4)-t*.5];}),pos:[0,2.6,-3.3],color:liv});
  P.push({geo:shapeBox(3.6,.1,1,(x,y,z)=>[x,y,z*(1-Math.abs(x)/1.8*.3)],2),pos:[0,1.85,-3.4],color:W});
  P.push({geo:new T.BoxGeometry(1.05,1,.6),pos:[0,1.5,4.0],color:W});const sp=new T.ConeGeometry(.24,.5,10);sp.rotateX(Math.PI/2);P.push({geo:sp,pos:[0,1.5,4.55],color:'#d1d5db'});
  const wh=new T.CylinderGeometry(.3,.3,.2,10);wh.rotateZ(Math.PI/2);P.push({geo:wh,pos:[0,.3,3.2],color:'#15171a'},{geo:new T.BoxGeometry(.08,.8,.08),pos:[0,.7,3.2],color:'#3a3f46'});
  for(const s of[-1,1]){P.push({geo:wh,pos:[s*1.1,.3,.6],color:'#15171a'});const g2=new T.BoxGeometry(.07,.9,.07);g2.rotateZ(s*.6);P.push({geo:g2,pos:[s*.75,.7,.6],color:'#3a3f46'});}
  return buildVC(P);}
/* NEXUS ONE: long-range private jet, gloss black with gold, nose towards +z, wheels touch y=0 */
function sjetGeo(){const B='#0f1115',G='#c9a24a',D='#0a1c2b',S='#1b1e24',M='#c9ced4',P=[];const Y=2.3;const rg=(g,x,y,z)=>{if(x)g.rotateX(x);if(y)g.rotateY(y);if(z)g.rotateZ(z);return g;};
  const fus=new T.CylinderGeometry(1.25,1.25,16,28);fus.rotateX(Math.PI/2);P.push({geo:fus,pos:[0,Y,0],color:B});
  P.push({geo:rg(new T.SphereGeometry(1.25,28,16,0,Math.PI*2,0,Math.PI/2),Math.PI/2),pos:[0,Y,8],scale:[1,.92,2.6],color:B});
  const tc=new T.CylinderGeometry(1.25,.32,7,28);tc.rotateX(Math.PI/2);P.push({geo:tc,pos:[0,Y+.35,-11.5],scale:[1,.9,1],color:B});
  P.push({geo:new T.BoxGeometry(2.52,.11,17),pos:[0,Y+.12,-.5],color:G},{geo:new T.BoxGeometry(2.4,.5,19),pos:[0,Y-.95,-1],color:S});
  for(let z=-5.2;z<=5.6;z+=1.15)for(const s of[-1,1])P.push({geo:new T.SphereGeometry(.2,10,8),pos:[s*1.2,Y+.5,z],scale:[.35,1.25,1],color:D});
  P.push({geo:rg(shapeBox(1.9,.5,1.25,(x,y,z)=>[x*(1-(y+.25)*.6),y,z-(y+.25)*.9]),-.18),pos:[0,Y+.82,9.6],color:D});
  for(const s of[-1,1])P.push({geo:rg(new T.BoxGeometry(.06,.36,1),0,s*.18),pos:[s*1.08,Y+.62,9.7],color:D});
  for(const s of[1]){P.push({geo:new T.BoxGeometry(.04,1.75,.05),pos:[s*1.26,Y+.1,6.4],color:G},{geo:new T.BoxGeometry(.04,1.75,.05),pos:[s*1.26,Y+.1,7.3],color:G},{geo:new T.BoxGeometry(.04,.05,.95),pos:[s*1.26,Y+.97,6.85],color:G});}
  P.push({geo:shapeBox(19,.26,4.2,(x,y,z)=>{const t=Math.abs(x)/9.5;return[x,y+t*.55,z*(1-t*.72)-t*4.2];},4),pos:[0,Y-.75,-.5],color:B});
  P.push({geo:shapeBox(19.05,.05,.35,(x,y,z)=>{const t=Math.abs(x)/9.5;return[x,y+t*.55,z-t*4.2+(1-t*.72)*2.1-.17];},4),pos:[0,Y-.6,-.5],color:G});
  for(const s of[-1,1])P.push({geo:rg(shapeBox(.1,1.5,1.1,(x,y,z)=>[x,y,z-(y+.75)*.5]),0,0,s*-.12),pos:[s*9.55,Y+.45,-5],color:G});
  for(const s of[-1,1]){const n=new T.CylinderGeometry(.62,.55,3.6,20);n.rotateX(Math.PI/2);P.push({geo:n,pos:[s*2.05,Y+.85,-7.3],color:M});
    const i=new T.CylinderGeometry(.5,.5,.05,20);i.rotateX(Math.PI/2);P.push({geo:i,pos:[s*2.05,Y+.85,-5.48],color:'#111'});const ex=new T.CylinderGeometry(.42,.3,.6,16);ex.rotateX(Math.PI/2);P.push({geo:ex,pos:[s*2.05,Y+.85,-9.35],color:'#2a2a2a'});
    P.push({geo:new T.BoxGeometry(1.1,.18,1.6),pos:[s*1.45,Y+.85,-7.3],color:B},{geo:new T.BoxGeometry(.04,.62,3.2),pos:[s*2.68,Y+.85,-7.3],color:G});}
  P.push({geo:shapeBox(.3,4.4,3.6,(x,y,z)=>{const t=(y+2.2)/4.4;return[x*(1-t*.5),y,z*(1-t*.45)-t*2.6];}),pos:[0,Y+3.2,-12],color:B});
  P.push({geo:new T.BoxGeometry(.32,.12,1.6),pos:[0,Y+3.4,-12.6],color:G});
  P.push({geo:shapeBox(7.6,.18,2,(x,y,z)=>{const t=Math.abs(x)/3.8;return[x,y,z*(1-t*.5)-t*1.2];},2),pos:[0,Y+5.35,-14.2],color:B},{geo:new T.BoxGeometry(7.7,.04,.12),pos:[0,Y+5.46,-13.3],color:G});
  const wh=new T.CylinderGeometry(.42,.42,.3,14);wh.rotateZ(Math.PI/2);
  P.push({geo:new T.CylinderGeometry(.09,.09,1.4,8),pos:[0,1.1,7.6],color:M},{geo:wh,pos:[0,.42,7.6],color:'#111'});
  for(const s of[-1,1])P.push({geo:new T.CylinderGeometry(.12,.12,1.3,8),pos:[s*1.7,1.05,-1.2],color:M},{geo:wh,pos:[s*1.55,.42,-1.2],color:'#111'},{geo:wh,pos:[s*1.88,.42,-1.2],color:'#111'});
  return buildVC(P);}
const SJM=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.22,metalness:.55,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.2});
const PLANEM=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.25,envMapIntensity:.9}),SKYPM=new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.2,fog:false});
const NAVG=new T.SphereGeometry(.22,8,6),NAVR=new T.MeshBasicMaterial({color:'#ff3030',toneMapped:false}),NAVGN=new T.MeshBasicMaterial({color:'#30ff60',toneMapped:false}),NAVW=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false});
function makePlane(type,liv,tail,o){o=o||{};const g=new T.Group(),inner=new T.Group();g.add(inner);g.rotation.order='YXZ';
  const geo=type==='cessna'?cessnaGeo(liv):type==='sjet'?sjetGeo():airlinerGeo(liv,tail||liv),m=new T.Mesh(geo,o.sky?SKYPM:type==='sjet'?SJM:PLANEM);m.castShadow=Q.shadows&&!o.sky;inner.add(m);
  if(type==='jet')inner.scale.setScalar(.55);
  const span=type==='cessna'?5.5:type==='sjet'?9.6:17,ly=type==='cessna'?2.38:type==='sjet'?2.2:3.5,lz=type==='cessna'?1.2:type==='sjet'?-5.2:-3.5;
  const l=new T.Mesh(NAVG,NAVR);l.position.set(span,ly,lz);const r=new T.Mesh(NAVG,NAVGN);r.position.set(-span,ly,lz);const s=new T.Mesh(NAVG,NAVW);s.position.set(0,type==='cessna'?3.4:type==='sjet'?7.9:11.8,type==='cessna'?-3.9:type==='sjet'?-15:-22);inner.add(l,r,s);
  let prop=null;if(type==='cessna'){prop=new T.Mesh(new T.BoxGeometry(.13,2.1,.05),new T.MeshStandardMaterial({color:'#2a2c30',roughness:.6}));prop.position.set(0,1.5,4.66);inner.add(prop);}
  let glow=null;if(o.sky){glow=new T.Sprite(new T.SpriteMaterial({map:AIR.glowTex,color:'#ff6a6a',transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,toneMapped:false}));glow.scale.set(30,30,1);glow.position.y=2;inner.add(glow);}
  scene.add(g);return{type,g,inner,prop,strobe:s,glow,x:0,y:0,z:0,h:0,p:0,r:0,spd:0,thr:0,air:false};}
{const A={x0:-620,x1:660,z0:640,z1:1010},Y=AP.y,RZ=950,RW2=22.5,TZ=880;AIR.RZ=RZ;AIR.TZ=TZ;
  AIR.glowTex=makeTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.5)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);},{repeat:false});
  const conc=makeTex(512,512,(g,w,h)=>{speckle(g,w,h,'#a9a59c',9000,.1);g.strokeStyle='rgba(60,55,50,.35)';g.lineWidth=2;for(let i=0;i<=w;i+=128){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();}for(let i=0;i<14;i++){const x=Math.random()*w,y=Math.random()*h,r=10+Math.random()*40;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(40,35,30,.18)');gr.addColorStop(1,'rgba(40,35,30,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r);}});
  const CONC=new T.MeshStandardMaterial({map:conc,roughness:.9}),RWM=new T.MeshStandardMaterial({map:TX.asphalt,color:lin('#7d7d80'),roughness:.95});
  // platform, sea wall, grass
  {const gb=new GB();gb.box(A.x0,A.x1,-5,Y-.02,A.z0,A.z1,{uw:6,uh:6,ts:6});addMesh(gb.geo(),CONC,true);
    const gr=new GB();gr.flat(A.x0+2,A.x1-2,Y,A.z0+2,A.z1-2,8);addMesh(gr.geo(),new T.MeshStandardMaterial({map:TX.grass,color:lin('#b8c79a'),roughness:1}),false);}
  // concrete: landside road + parking, apron, hangar apron; asphalt: runway, taxiway, links
  const CG=new GB(),AG=new GB();
  CG.flat(-260,250,Y+.05,646,688,8);CG.flat(-340,620,Y+.05,750,870,8);CG.flat(280,620,Y+.05,700,760,8);CG.flat(-560,-370,Y+.05,690,760,8);
  AG.flat(-565,605,Y+.09,RZ-RW2,RZ+RW2,10);AG.flat(-545,585,Y+.085,TZ-11.5,TZ+11.5,10);for(const x of[-545,-200,200,585])AG.flat(x-11.5,x+11.5,Y+.08,TZ+11.5,RZ-RW2,10);AG.flat(-20,20,Y+.08,868,TZ-11.5,10);
  addMesh(CG.geo(),CONC,false);addMesh(AG.geo(),RWM,false);
  // markings
  {const WM=new GB(),YM=new GB(),y1=Y+.12;
    for(let x=-470;x<500;x+=50)WM.flat(x,x+30,y1,RZ-.45,RZ+.45,2);
    WM.flat(-565,605,y1,RZ-RW2+1,RZ-RW2+1.9,2);WM.flat(-565,605,y1,RZ+RW2-1.9,RZ+RW2-1,2);
    for(const[xa,dir]of[[-560,1],[600,-1]]){for(let k=0;k<12;k++){const z0=RZ-RW2+3+k*3.5+(k>5?3:0);WM.flat(Math.min(xa,xa+dir*30),Math.max(xa,xa+dir*30),y1,z0,z0+1.8,2);}
      for(const off of[150,300])for(const s of[-1,1]){const x0=xa+dir*off;WM.flat(Math.min(x0,x0+dir*22),Math.max(x0,x0+dir*22),y1,RZ+s*7-1.2,RZ+s*7+1.2,2);}}
    for(let x=-545;x<585;x+=6)YM.flat(x,x+4,y1-.01,TZ-.15,TZ+.15,2);
    for(const g of[-190,-100,-10])YM.flat(g-.15,g+.15,y1-.02,752,868,2);
    addMesh(WM.geo(),mat('#eeeeea',.6),false);addMesh(YM.geo(),mat('#f2c230',.6),false);
    for(const[x,t,ry]of[[-520,'09',-Math.PI/2],[560,'27',Math.PI/2]]){const pl=new T.Mesh(new T.PlaneGeometry(24,14),new T.MeshStandardMaterial({map:textTex(t,{w:256,h:150,size:140,fg:'#f2f2ee'}),transparent:true,roughness:.6}));pl.rotation.order='YXZ';pl.rotation.set(-Math.PI/2,ry,0);pl.position.set(x,Y+.125,RZ);scene.add(pl);}}
  // runway, threshold, taxiway and approach lights
  {const W=[],GN=[],RD=[],BL=[];for(let x=-560;x<=600;x+=60)for(const s of[-1,1])W.push([x,RZ+s*(RW2+.8)]);
    for(let z=RZ-RW2;z<=RZ+RW2;z+=4){GN.push([-566,z]);RD.push([606,z]);}
    for(let x=-545;x<=585;x+=30)for(const s of[-1,1])BL.push([x,TZ+s*12.2]);
    for(let x=620;x<=800;x+=20)for(const dz of[-6,-3,0,3,6])W.push([x,RZ+dz]);
    const lg=new T.BoxGeometry(.45,.35,.45);lg.translate(0,.18,0);
    for(const[LST,c]of[[W,'#fff6dc'],[GN,'#40ff70'],[RD,'#ff4040'],[BL,'#4f7dff']]){const im=inst(lg,new T.MeshBasicMaterial({color:c,toneMapped:false}),LST,(p,d)=>d.position.set(p[0],p[0]>A.x1?1.2:Y,p[1]),false);if(im)im.frustumCulled=false;}
    const pg=new T.CylinderGeometry(.12,.12,6,6);pg.translate(0,-2,0);const pp=[];for(let x=680;x<=800;x+=20)pp.push([x,RZ]);inst(pg,mat('#6a6e75',.6),pp,(p,d)=>d.position.set(p[0],1.2,p[1]),false);}
  // causeway: deck, road, sidewalks, rails, lamp posts
  {const z0=CW.z0,z1=CW.z1+4,dk=new GB();dk.box(-11,11,-4,Y-.01,z0+40,z1,{uw:6,uh:6,ts:6});addMesh(dk.geo(),CONC,true);
    const rd=new GB();rd.flat(-7.5,7.5,Y+.02,z0,z1,8);addMesh(rd.geo(),ASPH,false);const sw=new GB();sw.box(-10.5,-7.5,Y,Y+.15,z0,z1,{uw:4,uh:4,ts:4});sw.box(7.5,10.5,Y,Y+.15,z0,z1,{uw:4,uh:4,ts:4});addMesh(sw.geo(),new T.MeshStandardMaterial({map:TX.walk,roughness:.9}),false);
    const rl=new GB();for(const s of[-1,1]){rl.box(s*10.6-.1,s*10.6+.1,Y+.15,Y+1.1,z0+30,z1,{uw:2,uh:2,ts:2});}addMesh(rl.geo(),mat('#c9ccd1',.4,.6),false);
    const ym=new GB();for(let z=z0;z<z1;z+=6)ym.flat(-.12,.12,Y+.03,z,z+3.5,2);addMesh(ym.geo(),mat('#f2c230',.6),false);
    const pp=[];for(let z=z0+12;z<z1;z+=30)pp.push([-1,z]);for(const p of pp)props.flood.push([p[0]*9.8,p[1],Y+6.5]);
    const pl=new T.Mesh(new T.CylinderGeometry(.6,.8,6,10),CONC);for(let z=z0+60;z<z1;z+=24)for(const s of[-1,1]){const m=pl.clone();m.position.set(s*8,-3,z);scene.add(m);}
    sign(L('↓ SÂN BAY QUỐC TẾ NEXUS','↓ NEXUS INTERNATIONAL AIRPORT'),0,7.2,CW.z0+6,0,13,1.3,{fg:'#fff',bg:'#1f4f8a',size:44,w:1024,h:110});
    {const m=new T.Mesh(new T.BoxGeometry(.25,7,.25),mat('#8a8f96',.5,.6));for(const s of[-6.4,6.4]){const c=m.clone();c.position.set(s,3.5,CW.z0+6);scene.add(c);}}}
  /* ---- terminal: glass hall you can walk through, check-in islands, departures board, seats, café, three gates ---- */
  const TX0=-230,TX1=30,TZ0=690,TZ1=745,TH=16;AIR.term={x0:TX0,x1:TX1,z0:TZ0,z1:TZ1,h:TH};
  {const glassM=new T.MeshStandardMaterial({color:lin('#9fc3d6'),roughness:.08,metalness:.6,transparent:true,opacity:.38,envMapIntensity:1.4,side:T.DoubleSide,depthWrite:false});
    const floorT=makeTex(512,512,(g,w,h)=>{speckle(g,w,h,'#d9d6cf',6000,.06);g.strokeStyle='rgba(120,115,105,.35)';g.lineWidth=2;for(let i=0;i<=w;i+=64){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke();g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke();}});
    const fl=new GB();fl.flat(TX0,TX1,Y+.1,TZ0,TZ1,6);const fm=addMesh(fl.geo(),new T.MeshStandardMaterial({map:floorT,roughness:.25,metalness:.1,emissive:lin('#4a4840'),emissiveIntensity:.35,envMapIntensity:.8}),false);
    // roof slab with a wavy overhang on the landside
    const rf=new GB();rf.box(TX0-4,TX1+4,TH,TH+1.2,TZ0-22,TZ1+5,{uw:8,uh:8,ts:8});addMesh(rf.geo(),mat('#e4e6e9',.5,.3),true);
    const cl=new GB();for(let x=TX0+6;x<TX1-4;x+=12)cl.box(x,x+8,TH-.35,TH-.05,TZ0+4,TZ1-4,{uw:2,uh:2,ts:2});const clm=addMesh(cl.geo(),new T.MeshBasicMaterial({color:'#fff7e6',toneMapped:false}),false);
    // glass walls with door gaps, solid end walls; colliders for every solid piece
    const wallSeg=(x0,x1,z,gaps)=>{let cur=x0;const segs=[];for(const g of gaps.sort((a,b)=>a-b)){segs.push([cur,g-4]);cur=g+4;}segs.push([cur,x1]);
      for(const[a,b]of segs){if(b-a<.5)continue;const m=new T.Mesh(new T.BoxGeometry(b-a,TH,.25),glassM);m.position.set((a+b)/2,Y+TH/2,z);scene.add(m);colB(a,b,z-.3,z+.3,TH);
        const mu=new GB();for(let x=a;x<=b;x+=4)mu.box(x-.08,x+.08,Y,Y+TH,z-.18,z+.18,{uw:1,uh:1,ts:1});mu.box(a,b,Y+TH*.5-.08,Y+TH*.5+.08,z-.18,z+.18,{uw:1,uh:1,ts:1});addMesh(mu.geo(),mat('#5c636b',.4,.7),false);}};
    wallSeg(TX0,TX1,TZ0,[-180,-100,-20]);wallSeg(TX0,TX1,TZ1,[-190,-100,-10]);
    for(const x of[TX0,TX1]){const m=new T.Mesh(new T.BoxGeometry(.8,TH,TZ1-TZ0),mat('#d8dadd',.6));m.position.set(x,Y+TH/2,(TZ0+TZ1)/2);scene.add(m);colB(x-.4,x+.4,TZ0,TZ1,TH);}
    // columns
    const col=new T.CylinderGeometry(.55,.55,TH,12);col.translate(0,TH/2,0);const cols=[];for(let x=TX0+20;x<TX1;x+=30)for(const z of[TZ0+12,TZ1-12])cols.push([x,z]);for(let x=TX0+5;x<TX1;x+=30)cols.push([x,TZ0-18]);
    inst(col,mat('#eceef0',.4,.2),cols,(p,d)=>d.position.set(p[0],Y,p[1]),true);cols.forEach(p=>addCol({t:'c',x:p[0],z:p[1],r:.6}));
    // check-in islands with belts and signs
    const P=[];['A','B','C','D'].forEach((k,i)=>{const x=TX0+28+i*44;P.push({geo:new T.BoxGeometry(22,1.1,2.2),pos:[x,Y+.55,TZ0+20],color:'#3d4a5c'},{geo:new T.BoxGeometry(22,.12,1.2),pos:[x,Y+1.16,TZ0+20],color:'#e9ecef'},{geo:new T.BoxGeometry(22,.5,1),pos:[x,Y+.3,TZ0+22],color:'#20252c'});colX(x-11,x+11,TZ0+18.8,TZ0+23,1.2);
      const s=sign(L('QUẦY ','CHECK-IN ')+k,x,Y+4.8,TZ0+19.8,Math.PI,6,1.1,{fg:'#fff',bg:'#1f4f8a',size:56,w:512,h:96});});
    // seats near the gates
    const seat=buildVC([{geo:new T.BoxGeometry(6,.12,.6),pos:[0,.48,0],color:'#2f6fa6'},{geo:new T.BoxGeometry(6,.6,.1),pos:[0,.8,-.28],color:'#2f6fa6'},{geo:new T.BoxGeometry(.1,.46,.5),pos:[-2.8,.23,0],color:'#6b7280'},{geo:new T.BoxGeometry(.1,.46,.5),pos:[2.8,.23,0],color:'#6b7280'}]);
    const seats=[];for(const gx of[-190,-100,-10])for(const dx of[-14,-7,7,14])for(const z of[TZ1-12,TZ1-9])seats.push([gx+dx,z]);inst(seat,new T.MeshStandardMaterial({vertexColors:true,roughness:.6}),seats,(p,d)=>d.position.set(p[0],Y+.06,p[1]),true);
    seats.forEach(p=>colX(p[0]-3,p[0]+3,p[1]-.4,p[1]+.4,1));
    // gate desks, gate signs
    for(const[i,gx]of[-190,-100,-10].entries()){P.push({geo:new T.BoxGeometry(4,1.1,1.2),pos:[gx-6,Y+.55,TZ1-4],color:'#2b3440'});colX(gx-8,gx-4,TZ1-4.6,TZ1-3.4,1.2);
      sign(L('CỬA ','GATE ')+(i+1)+(i===2?L(' · BAY NGẮM CẢNH',' · SIGHTSEEING'):''),gx,Y+5.5,TZ1-.6,Math.PI,i===2?9:4,1.1,{fg:'#111',bg:'#f2c230',size:i===2?44:56,w:i===2?1024:512,h:100});
      AIR.gates.push({x:gx-6,z:TZ1-5.6,tour:i===2});}
    // café and duty free
    P.push({geo:new T.BoxGeometry(10,1.1,2),pos:[TX1-14,Y+.55,TZ0+34],color:'#6b4a32'},{geo:new T.BoxGeometry(10,.1,2.2),pos:[TX1-14,Y+1.15,TZ0+34],color:'#e8e2d6'});colX(TX1-19,TX1-9,TZ0+33,TZ0+35,1.2);
    sign('NEXUS CAFÉ',TX1-14,Y+3.6,TZ0+33.2,Math.PI,5,1,{fg:'#fff',bg:'#6b4a32',size:56,w:512,h:100});
    P.push({geo:new T.BoxGeometry(18,3.2,6),pos:[TX0+20,Y+1.6,TZ1-24],color:'#e8e0d0'});colB(TX0+11,TX0+29,TZ1-27,TZ1-21,3.2);sign('DUTY FREE',TX0+20,Y+4,TZ1-20.9,0,7,1.2,{fg:'#111',bg:'#f6f1e6',size:60,w:512,h:96});
    {const hm=new T.Mesh(buildVC(P),new T.MeshStandardMaterial({vertexColors:true,roughness:.6}));hm.castShadow=hm.receiveShadow=Q.shadows;scene.add(hm);}
    // departures board
    const bt=makeTex(1024,512,(g,w,h)=>{g.fillStyle='#0b0f16';g.fillRect(0,0,w,h);g.fillStyle='#f2c230';g.font='700 46px Inter,sans-serif';g.fillText(L('KHỞI HÀNH · DEPARTURES','DEPARTURES'),30,60);g.font='600 34px "Courier New",monospace';
      const rows=[['08:40','NX101',L('Hà Nội','Hanoi'),'A1',L('Đúng giờ','On time')],['09:15','NX220','Đà Nẵng','A2',L('Lên máy bay','Boarding')],['10:05','NX318','Singapore','B4',L('Đúng giờ','On time')],['11:30','NX404','Tokyo','C2',L('Trễ 20p','Delayed 20m')],['12:10','NX777',L('Ngắm cảnh Nexus','Nexus sightseeing'),L('Cửa 3','Gate 3'),L('Mở bán vé','Tickets on sale')],['13:45','NX512','Seoul','D1',L('Đúng giờ','On time')],['15:20','NX090','Bangkok','B2',L('Đúng giờ','On time')]];
      rows.forEach((r,i)=>{const y=120+i*54;g.fillStyle=i%2?'#121927':'#0e1420';g.fillRect(20,y-38,w-40,50);g.fillStyle='#ffe9a6';g.fillText(r[0],34,y);g.fillStyle='#9ad1ff';g.fillText(r[1],170,y);g.fillStyle='#fff';g.fillText(r[2],330,y);g.fillStyle='#9ad1ff';g.fillText(r[3],700,y);g.fillStyle=/Trễ|Delayed/.test(r[4])?'#ff7a7a':'#7ef9a0';g.fillText(r[4],790,y);});},{repeat:false});
    for(const z of[TZ0+.5]){const b=new T.Mesh(new T.PlaneGeometry(16,8),new T.MeshBasicMaterial({map:bt,toneMapped:false}));b.position.set(-100,Y+10.5,TZ0+30);b.rotation.y=Math.PI;scene.add(b);const b2=b.clone();b2.rotation.y=0;b2.position.z=TZ0+30.05;scene.add(b2);}
    {const fr=new T.Mesh(new T.BoxGeometry(16.6,8.6,.3),mat('#2b2f36',.5,.5));fr.position.set(-100,Y+10.5,TZ0+30.02);scene.add(fr);}
    // big name on the landside roof edge
    sign(L('SÂN BAY QUỐC TẾ NEXUS','NEXUS INTERNATIONAL AIRPORT'),-100,TH+3.2,TZ0-22.4,Math.PI,46,4,{fg:'#ffffff',bg:'rgba(0,0,0,0)',size:70,w:1600,h:140,glow:'#9ad1ff'});
    // canopy columns over the drop-off lane
    props.flood.push([-200,668,Y+7],[-120,668,Y+7],[-40,668,Y+7],[20,668,Y+7]);
    sign(L('GA ĐI · DEPARTURES','DEPARTURES'),-100,Y+8.6,TZ0-21.7,Math.PI,12,1.4,{fg:'#fff',bg:'#1f4f8a',size:52,w:1024,h:120});
    AIR.arrive={x:-100,z:TZ0+40};SP.airport={x:-100,z:670};
    WILD.places.push({id:'airport',n:'Sân bay quốc tế Nexus',en:'Nexus International Airport',x:-100,z:700,r:60,rw:250});}
  // jet bridges + parked airliners at gates 1 and 2, the sightseeing airliner at gate 3
  {const jb=new T.BoxGeometry(4,3.4,22),jm=mat('#c9ced4',.5,.4);for(const gx of[-190,-100,-10]){const m=new T.Mesh(jb,jm);m.position.set(gx,Y+6.4,TZ1+11);m.castShadow=Q.shadows;scene.add(m);
      const pl=new T.Mesh(new T.CylinderGeometry(.45,.45,4.7,8),jm);pl.position.set(gx,Y+2.35,TZ1+16);scene.add(pl);addCol({t:'c',x:gx,z:TZ1+16,r:.6});}
    const liv=[['#1f4f8a','#1f4f8a'],['#c0392b','#c0392b'],['#16a34a','#c1f354']];[-190,-100,-10].forEach((gx,i)=>{const p=makePlane('airliner',liv[i][0],liv[i][1]);p.x=gx;p.z=TZ1+22+17;p.y=Y;p.h=Math.PI;p.g.position.set(p.x,p.y,p.z);p.g.rotation.y=p.h;colX(gx-2.2,gx+2.2,p.z-17.5,p.z+22,7);
      if(i===2){AIR.tour=p;p.home={x:p.x,z:p.z,h:p.h};}});}
  /* ---- control tower ---- */
  {const x=150,z=770,g=new T.Group();g.position.set(x,Y,z);scene.add(g);const sh=new T.Mesh(new T.CylinderGeometry(3.2,4.2,44,18),mat('#e7e8ea',.6));sh.position.y=22;sh.castShadow=Q.shadows;g.add(sh);
    const cab=new T.Mesh(new T.CylinderGeometry(7,5.5,5,8),new T.MeshStandardMaterial({color:lin('#2c4a60'),roughness:.1,metalness:.7,envMapIntensity:1.4}));cab.position.y=46.5;g.add(cab);
    const rf=new T.Mesh(new T.CylinderGeometry(7.6,7.6,1,8),mat('#d0d3d8',.5));rf.position.y=49.5;g.add(rf);const ant=new T.Mesh(new T.CylinderGeometry(.12,.12,8,6),mat('#8a8f96',.4,.7));ant.position.y=54;g.add(ant);
    const bc=new T.Mesh(new T.SphereGeometry(.45,10,8),new T.MeshBasicMaterial({color:'#5cff8a',toneMapped:false}));bc.position.y=58.2;g.add(bc);AIR.beacon=bc;addCol({t:'c',x,z,r:4.3});
    sign(L('ĐÀI KIỂM SOÁT','CONTROL TOWER'),x,Y+4,z-4.35,Math.PI,6,1,{fg:'#fff',bg:'#3b4048',size:50,w:512,h:90});}
  /* ---- hangars with planes you can fly ---- */
  {const hm=new T.MeshStandardMaterial({map:conc,color:lin('#b9bec4'),roughness:.6,metalness:.4,side:T.DoubleSide});AIR.hangars=[];
    for(const[i,cx]of[345,440,535].entries()){const zb=700,zf=760,Wd=76,H=18;const arch=new T.CylinderGeometry(1,1,zf-zb,24,1,true,-Math.PI/2,Math.PI);arch.rotateX(-Math.PI/2);
      const m=new T.Mesh(arch,hm);m.scale.set(Wd/2,H,1);m.position.set(cx,Y,(zb+zf)/2);m.castShadow=Q.shadows;scene.add(m);
      const back=new T.Mesh(new T.CircleGeometry(1,24,0,Math.PI),hm);back.scale.set(Wd/2,H,1);back.position.set(cx,Y,zb);scene.add(back);
      const rim=new T.Mesh(new T.TorusGeometry(1,.012,6,32,Math.PI),mat('#d64532',.5));rim.scale.set(Wd/2,H,40);rim.position.set(cx,Y,zf);scene.add(rim);
      colB(cx-Wd/2,cx-Wd/2+1.2,zb,zf,H*.6);colB(cx+Wd/2-1.2,cx+Wd/2,zb,zf,H*.6);colB(cx-Wd/2,cx+Wd/2,zb-.6,zb+.6,H);
      sign(L('NHÀ CHỨA ','HANGAR ')+(i+1),cx,Y+H*.78,zf+.2,0,12,1.6,{fg:'#fff',bg:'#3b4048',size:60,w:640,h:100});
      for(let k=0;k<3;k++)props.flood.push([cx-20+k*20,zf-14,Y+H*.75]);AIR.hangars.push({x:cx,z:(zb+zf)/2});}}
  /* ---- fuel farm, windsock, ground vehicles ---- */
  {const P=[];for(const[x,z]of[[-520,712],[-480,712],[-440,712],[-520,742],[-480,742]]){P.push({geo:new T.CylinderGeometry(8,8,9,20),pos:[x,Y+4.5,z],color:'#e8e9eb'},{geo:new T.CylinderGeometry(8.2,8.2,.6,20),pos:[x,Y+9.2,z],color:'#c9ccd1'});addCol({t:'c',x,z,r:8.2});}
    P.push({geo:new T.CylinderGeometry(.12,.12,7,6),pos:[-450,Y+3.5,905],color:'#d8dbe0'});
    for(const[x,z,c]of[[-260,820,'#f2c230'],[-150,826,'#f2c230'],[60,830,'#e8e9eb'],[-60,812,'#3d6ea8']]){P.push({geo:new T.BoxGeometry(2.4,1.6,5),pos:[x,Y+1.2,z],color:c},{geo:new T.BoxGeometry(2.2,1.1,1.8),pos:[x,Y+2.3,z+1.4],color:'#2b3440'});colX(x-1.2,x+1.2,z-2.5,z+2.5,2.5);}
    const m=new T.Mesh(buildVC(P),new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.2}));m.castShadow=Q.shadows;scene.add(m);
    const sock=new T.Mesh(new T.ConeGeometry(.7,4,12,1,true),new T.MeshStandardMaterial({color:lin('#ff7a1a'),side:T.DoubleSide,roughness:.8}));sock.rotation.z=Math.PI/2;sock.position.set(-448,Y+6.6,905);scene.add(sock);AIR.sock=sock;}
  // parked cars in the car park
  for(let k=0;k<8;k++)WILD.parks.push([pick(['sedan','suv','sports','taxi']),80+k*16,712,0,null]);
  /* ---- flyable planes: two Cessnas and a private jet ---- */
  AIR.fly=[['cessna',345,730,0,'#c0392b'],['jet',440,730,0,'#1f2937'],['cessna',535,730,0,'#1f4f8a'],['cessna',-300,840,Math.PI/2,'#16a34a']].map(([t,x,z,h,c])=>{const p=makePlane(t,c,c);p.x=x;p.z=z;p.h=h;p.y=Y;p.home={x,z,h};p.flyable=true;p.g.position.set(x,Y,z);p.g.rotation.y=h;AIR.planes.push(p);return p;});
  /* ---- airliners crossing the sky and one that lands and takes off here ---- */
  AIR.sky=[[1500,420,.034,'#1f4f8a'],[2100,520,-.028,'#c0392b'],[1100,330,.045,'#16a34a']].map(([R,alt,w,c],i)=>{const p=makePlane('airliner',c,c,{sky:true});p.R=R;p.alt=alt;p.w=w;p.a=i*2.1;return p;});
  AIR.traffic=makePlane('airliner','#7c3aed','#7c3aed');AIR.traffic.st='wait';AIR.traffic.t=8;AIR.traffic.g.visible=false;
}
/* ---------- contact shadow round the foot of every building (fake ambient occlusion) ---------- */
{const gb=new GB(),Wd=2.4;const tex=makeTex(8,64,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.35,'rgba(0,0,0,.45)');gr.addColorStop(1,'rgba(0,0,0,0)');g.clearRect(0,0,w,h);g.fillStyle=gr;g.fillRect(0,0,w,h);},{repeat:false,srgb:false});
  for(const c of blds){if(c.x0>2400||c.h<2.2)continue;const cx=(c.x0+c.x1)/2,cz=(c.z0+c.z1)/2,b=blockAt(cx,cz);const y=(b&&cx>b.x0&&cx<b.x1&&cz>b.z0&&cz<b.z1?.25:heightAt(cx,cz))+.035;if(Math.abs(heightAt(c.x0,c.z0)-heightAt(c.x1,c.z1))>1.5)continue;
    const{x0,x1,z0,z1}=c;const q=(a,b2,cc,d)=>gb.quad(a,b2,cc,d,[0,1,0],[[0,0],[1,0],[1,1],[0,1]]);
    q([x0,y,z1],[x1,y,z1],[x1+Wd,y,z1+Wd],[x0-Wd,y,z1+Wd]);q([x1,y,z0],[x0,y,z0],[x0-Wd,y,z0-Wd],[x1+Wd,y,z0-Wd]);q([x1,y,z1],[x1,y,z0],[x1+Wd,y,z0-Wd],[x1+Wd,y,z1+Wd]);q([x0,y,z0],[x0,y,z1],[x0-Wd,y,z1+Wd],[x0-Wd,y,z0-Wd]);}
  const geo=gb.geo();const fixUV=geo.attributes.uv;for(let i=0;i<fixUV.count;i+=4){fixUV.setXY(i,.5,0);fixUV.setXY(i+1,.5,0);fixUV.setXY(i+2,.5,1);fixUV.setXY(i+3,.5,1);}
  const m=new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,toneMapped:false}));m.renderOrder=1;m.frustumCulled=false;scene.add(m);}
/* ---------- extra city dressing (all instanced or merged: a handful of draw calls) ---------- */
const SMI={};
const VCM=new T.MeshStandardMaterial({vertexColors:true,roughness:.85}),VCMI=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
// round street/park trees: trunk + lumpy canopy merged into one vertex-coloured geometry, one InstancedMesh
{const can=new T.IcosahedronGeometry(1.9,1);const cp=can.attributes.position;for(let i=0;i<cp.count;i++){const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i),k=1+Math.sin(x*3.1+z*2.3)*.12+Math.cos(y*4.2)*.08;cp.setXYZ(i,x*k,y*k*.85,z*k);}can.computeVertexNormals();
  const can2=new T.IcosahedronGeometry(1.3,1);
  const g=broadleafGeo({seed:3,cy:4.1,r:2.0,h:1.6});const im=instFol(g,LEAFM,props.tree,(p,d,i)=>{d.position.set(p[0],.25,p[1]);d.rotation.y=i*1.7;d.scale.setScalar(p[2]);});
  if(im){const c=new T.Color();props.tree.forEach((p,i)=>{c.setHSL(.2+((i*13)%10)/90,.25+((i*7)%10)/50,.72+((i*11)%10)/60);c.multiplyScalar(1.25);im.setColorAt(i,c);});im.instanceColor.needsUpdate=true;}}
// hydrants and bins
{const hy=buildVC([{geo:new T.CylinderGeometry(.16,.18,.7,10),pos:[0,.35,0],color:'#c8281e'},{geo:new T.SphereGeometry(.17,10,6,0,Math.PI*2,0,Math.PI/2),pos:[0,.7,0],color:'#c8281e'},{geo:new T.CylinderGeometry(.06,.06,.42,6).rotateZ(Math.PI/2),pos:[0,.48,0],color:'#d8d8d8'}]);
  SMI.hyd=inst(hy,VCM,props.hydrant,(p,d)=>d.position.set(p[0],.25,p[1]),true);
  const bn=buildVC([{geo:new T.CylinderGeometry(.32,.27,.95,12),pos:[0,.475,0],color:'#2f6b4a'},{geo:new T.CylinderGeometry(.35,.35,.08,12),pos:[0,.98,0],color:'#24302a'}]);
  SMI.bin=inst(bn,VCM,props.bin,(p,d)=>d.position.set(p[0],.25,p[1]),true);
  const mb=buildVC([{geo:new T.BoxGeometry(.5,.62,.42),pos:[0,.78,0],color:'#2459b8'},{geo:new T.CylinderGeometry(.21,.21,.5,12,1,false,0,Math.PI).rotateZ(Math.PI/2),pos:[0,1.09,0],color:'#2459b8'},{geo:new T.BoxGeometry(.1,.47,.1),pos:[0,.235,0],color:'#2a2e35'},{geo:new T.BoxGeometry(.3,.04,.02),pos:[0,.98,.22],color:'#0e1830'},{geo:new T.BoxGeometry(.36,.1,.02),pos:[0,.7,.22],color:'#f2f2f2'}]);
  SMI.mail=inst(mb,VCM,props.mail,(p,d)=>{d.position.set(p[0],.25,p[1]);d.rotation.y=p[2]===0?Math.PI:p[2]===1?0:p[2]===2?-Math.PI/2:Math.PI/2;},true);
  for(const k in SMI)if(SMI[k]){SMI[k].frustumCulled=false;SMI[k].instanceMatrix.setUsage(T.DynamicDrawUsage);}}
// rooftop billboards with original ads, one atlas texture
{const ADS=[['NEXUS COLA','Mát lạnh cả ngày','#e63946','#ffffff'],['SONICDECK','Nhạc mới mỗi tuần','#1a1036','#c9b6ff'],['BÁNH MÌ CÔ BA','Nóng giòn 24/7','#ffb703','#3a2000'],['TRÀ SỮA MÂY','Mua 1 tặng 1','#ffd6e8','#7a1f4a'],['THE 7-VAULT','Đề cương miễn phí','#0d1b12','#c1f354'],['XE ĐIỆN VOLTA','Lái thử hôm nay','#0b5394','#ffffff'],['COURTDRAFT','Rủ trận 5v5 chiều nay','#f4a261','#1d1d1d'],['PHỞ ĐÊM','Mở tới 3 giờ sáng','#14213d','#ffd166']];
  const atlas=makeTex(1024,1024,(g)=>{ADS.forEach((a,i)=>{const x=(i%2)*512,y=Math.floor(i/2)*256;const gr=g.createLinearGradient(x,y,x+512,y+256);gr.addColorStop(0,a[2]);gr.addColorStop(1,a[2]+'cc');g.fillStyle=gr;g.fillRect(x,y,512,256);
    g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=8;g.strokeRect(x+10,y+10,492,236);g.fillStyle=a[3];g.textAlign='center';g.textBaseline='middle';g.font='800 64px "Space Grotesk",Inter,sans-serif';g.fillText(a[0],x+256,y+108,470);g.font='600 32px Inter,sans-serif';g.globalAlpha=.85;g.fillText(a[1],x+256,y+176,470);g.globalAlpha=1;});},{repeat:false});
  const FB2=new GB(),MB=new GB();
  props.board.forEach((p,i)=>{const[a0,a1,c0,c1,y,dir]=p,ad=i%ADS.length,u0=(ad%2)/2,u1=u0+.5,v1=1-Math.floor(ad/2)/4,v0=v1-.25,uv=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
    const along=dir<2?a1-a0:c1-c0,w=Math.min(14,along*.8),h=w/2,y0=y+2.2,y1=y0+h;
    if(dir<2){const xc=(a0+a1)/2,x0=xc-w/2,x1=xc+w/2,z=dir===0?c1-1.2:c0+1.2,s=dir===0?1:-1;
      MB.box(x0-.2,x1+.2,y0-.2,y1+.2,z-.25,z,{top:MB});for(const px of[x0+1,x1-1])MB.box(px-.15,px+.15,y,y0,z-.3,z-.05,{top:null});
      if(s>0)FB2.quad([x0,y0,z+.02],[x1,y0,z+.02],[x1,y1,z+.02],[x0,y1,z+.02],[0,0,1],uv);else FB2.quad([x1,y0,z-.27],[x0,y0,z-.27],[x0,y1,z-.27],[x1,y1,z-.27],[0,0,-1],uv);}
    else{const zc=(c0+c1)/2,z0=zc-w/2,z1=zc+w/2,x=dir===2?a1-1.2:a0+1.2,s=dir===2?1:-1;
      MB.box(x-.25,x,y0-.2,y1+.2,z0-.2,z1+.2,{top:MB});for(const pz of[z0+1,z1-1])MB.box(x-.3,x-.05,y,y0,pz-.15,pz+.15,{top:null});
      if(s>0)FB2.quad([x+.02,y0,z1],[x+.02,y0,z0],[x+.02,y1,z0],[x+.02,y1,z1],[1,0,0],uv);else FB2.quad([x-.27,y0,z0],[x-.27,y0,z1],[x-.27,y1,z1],[x-.27,y1,z0],[-1,0,0],uv);}});
  if(FB2.p.length){const bm=new T.MeshStandardMaterial({map:atlas,emissiveMap:atlas,emissive:new T.Color(1,1,1),emissiveIntensity:.6,roughness:.6});bm.userData.baseE=.6;NIGHTM.push(bm);addMesh(FB2.geo(),bm,false);addMesh(MB.geo(),mat('#4a4f57',.5,.5),true);}}
// beach Ferris wheel (spins slowly) and a pier out over the water
const FW={x:SAND0+40,z:-HALF+96,y:19,R:15};
{const legs=[];for(const sx of[-2.6,2.6])for(const sz of[-1,1]){const L=hyp(FW.y,8.5);const g=new T.BoxGeometry(.5,L,.5);g.translate(0,L/2,0);g.rotateX(sz*Math.atan2(8.5,FW.y));legs.push({geo:g,pos:[sx,0,-sz*8.5],color:'#e9edf2'});}
  legs.push({geo:new T.CylinderGeometry(.5,.5,5.8,12).rotateZ(Math.PI/2),pos:[0,FW.y,0],color:'#b9c0c8'});
  const base=new T.Mesh(buildVC(legs),VCM);base.position.set(FW.x,.02,FW.z);base.castShadow=Q.shadows;scene.add(base);
  for(const sx of[-2.6,2.6])for(const sz of[-8.5,8.5])addCol({t:'c',x:FW.x+sx,z:FW.z+sz,r:.5});
  const wp=[];for(const sx of[-1.2,1.2]){wp.push({geo:new T.TorusGeometry(FW.R,.22,6,64).rotateY(Math.PI/2),pos:[sx,0,0],color:'#f4f6f8'});wp.push({geo:new T.TorusGeometry(FW.R*.55,.14,6,40).rotateY(Math.PI/2),pos:[sx,0,0],color:'#f4f6f8'});
    for(let k=0;k<16;k++){const g=new T.BoxGeometry(.14,FW.R,.14);g.translate(0,FW.R/2,0);g.rotateX(k/16*Math.PI*2);wp.push({geo:g,pos:[sx,0,0],color:'#dfe4ea'});}}
  const wheel=new T.Mesh(buildVC(wp),VCM);const bulbs=new T.Mesh(new T.TorusGeometry(FW.R+.25,.12,4,64).rotateY(Math.PI/2),emat('#ff7ad9',1.4));
  FW.g=new T.Group();FW.g.add(wheel,bulbs);FW.g.position.set(FW.x,FW.y,FW.z);scene.add(FW.g);FW.bulbs=bulbs.material;
  const cab=buildVC([{geo:new T.BoxGeometry(1.9,1.6,1.6),pos:[0,-1.2,0],color:'#ff5fa2'},{geo:new T.BoxGeometry(2.1,.15,1.8),pos:[0,-.35,0],color:'#ffffff'}]);
  FW.cabs=new T.InstancedMesh(cab,VCMI,12);FW.cabs.castShadow=Q.shadows;scene.add(FW.cabs);
  const cc=new T.Color();for(let k=0;k<12;k++){cc.set(['#ff5fa2','#3ef0e0','#ffd166','#b48cff'][k%4]).multiplyScalar(1.6);FW.cabs.setColorAt(k,cc);}FW.cabs.instanceColor.needsUpdate=true;
  const pier=new GB();const pz=HALF-70,px0=Math.round(shoreE(HALF-70)-24),px1=px0+130;pier.box(px0,px1,1.1,1.5,pz-5,pz+5,{uw:4,uh:4,top:pier,ts:3});
  for(let x=px0+4;x<px1;x+=8)for(const s of[-4.4,4.4])pier.box(x-.25,x+.25,-2,1.1,pz+s-.25,pz+s+.25,{uw:4,uh:4,top:null});
  for(const s of[-4.9,4.9])pier.box(px0,px1,1.5,2.4,pz+s-.08,pz+s+.08,{uw:4,uh:4,top:pier,ts:3});
  addMesh(pier.geo(),new T.MeshStandardMaterial({map:TX.walk,color:lin('#b08a64'),roughness:.9}),true);FW.pier={x0:px0,x1:px1,z:pz};}
function fwUpdate(dt){const a=time*.06;FW.g.children[0].rotation.x=a;FW.g.children[1].rotation.x=a;if(hyp(FW.x-P.x,FW.z-P.z)>Q.cull+120)return;
  for(let k=0;k<12;k++){const t=a+k/12*Math.PI*2;dummy.position.set(FW.x,FW.y+Math.cos(t)*FW.R,FW.z+Math.sin(t)*FW.R);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();FW.cabs.setMatrixAt(k,dummy.matrix);}FW.cabs.instanceMatrix.needsUpdate=true;}
// distant hills ring (land side only), haze-blended in display space like the sky
const hillMat=new T.ShaderMaterial({fog:false,side:T.DoubleSide,uniforms:{haze:{value:new T.Color('#ffc48c')},hk:{value:.45},lk:{value:1}},
  vertexShader:'attribute vec3 color;varying vec3 vC;varying float vH;void main(){vC=color;vH=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 haze;uniform float hk,lk;varying vec3 vC;varying float vH;void main(){float k=clamp(hk+(1.-smoothstep(0.,90.,vH))*.25,0.,1.);gl_FragColor=vec4(mix(vC*lk,haze,k),1.);}'});
{const SEG=180,RR=[1750,1850,2000,2150,2300],pos=[],col=[],idx=[];const fb=a=>{let v=0,amp=1,f=1;for(let o=0;o<4;o++){v+=amp*(Math.sin(a*f*3+o*1.7)*.5+Math.sin(a*f*7.3+o*4.1)*.3+.8);amp*=.5;f*=2.1;}return v/3;};
  const L=new T.Vector3(.6,.7,-.4).normalize();
  for(let s=0;s<=SEG;s++){const a=s/SEG*Math.PI*2,cx=Math.cos(a),cz=Math.sin(a),w=clamp((.25-cx)/.45,0,1),w2=w*w*(3-2*w),H=(120+220*fb(a))*w2;
    const prof=[0,.55,1,.75,.35];RR.forEach((r,k)=>{const jitter=k===0||k===4?0:fb(a*2.3+k)*30;pos.push(cx*(r+jitter),H*prof[k]*(k===2?1+.25*Math.sin(a*11):1)-2,cz*(r+jitter));});}
  for(let s=0;s<SEG;s++)for(let k=0;k<RR.length-1;k++){const a=s*RR.length+k,b=a+RR.length;idx.push(a,b,a+1,a+1,b,b+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const nr=g.attributes.normal,pp=g.attributes.position,lo=new T.Color('#6f8a4c'),mid2=new T.Color('#8a7a55'),hi=new T.Color('#b0a28a'),c=new T.Color();
  for(let i=0;i<pp.count;i++){const y=pp.getY(i),sg=nr.getY(i)<0?-1:1,nl=Math.max(0,sg*(nr.getX(i)*L.x+nr.getY(i)*L.y+nr.getZ(i)*L.z));c.copy(lo).lerp(mid2,clamp(y/90,0,1)).lerp(hi,clamp((y-90)/80,0,1));c.multiplyScalar(.45+.6*nl);col.push(c.r,c.g,c.b);}
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));const m=new T.Mesh(g,hillMat);m.frustumCulled=false;scene.add(m);}
// soft glow sprites for street lamps (and the pier), faded in at night
const glowTex=makeTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,240,210,1)');r.addColorStop(.25,'rgba(255,200,130,.55)');r.addColorStop(1,'rgba(255,170,90,0)');g.fillStyle=r;g.fillRect(0,0,64,64);},{repeat:false});
const glowMat=new T.PointsMaterial({size:4.2,map:glowTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0,sizeAttenuation:true});
{const gp=[];const rot=s=>s===0?Math.PI:s===1?0:s===2?-Math.PI/2:Math.PI/2;for(const p of props.lamp){const r=rot(p[2]);gp.push(p[0]+Math.sin(r)*1.45,6.1,p[1]+Math.cos(r)*1.45);}
  for(const f of props.flood)gp.push(f[0],f[2],f[1]);
  for(let x=FW.pier.x0+6;x<FW.pier.x1;x+=12)for(const s of[-4.9,4.9])gp.push(x,3,FW.pier.z+s);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(gp,3));const pts=new T.Points(g,glowMat);pts.frustumCulled=false;scene.add(pts);LAMPGLOW=g;}
const LAMPM=emat('#ffd9a0',1.6);
/* warm light pools under street lamps: one quad on the road and one on the pavement per lamp, faded in at night */
const poolTex=makeTex(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,214,150,.95)');r.addColorStop(.35,'rgba(255,190,120,.45)');r.addColorStop(.75,'rgba(255,170,100,.1)');r.addColorStop(1,'rgba(255,160,90,0)');g.fillStyle=r;g.fillRect(0,0,128,128);},{repeat:false});
const poolMat=new T.MeshBasicMaterial({map:poolTex,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4});
let POOLG=null;const POOLV=[];
{const gb=new GB(),RAD=5.2;
  for(const L of LAMPS){const hx=L.x+Math.sin(L.yaw)*1.45,hz=L.z+Math.cos(L.yaw)*1.45;const out=[Math.sin(L.yaw),Math.cos(L.yaw)];
    const cx=L.x-out[0]*.9,cz=L.z-out[1]*.9;/* curb line point */
    const uv=(x,z)=>[(x-hx)/(RAD*2)+.5,(z-hz)/(RAD*2)+.5];const start=gb.p.length/3;POOLV.push(start);
    const quad=(a0,a1,b0,b1,y)=>{/* a: along the curb, b: distance from curb (positive = road side) */
      const tx=-out[1],tz=out[0];const P=(a,b)=>[cx+tx*a+out[0]*b,y,cz+tz*a+out[1]*b];const v=[P(a0,b0),P(a1,b0),P(a1,b1),P(a0,b1)];
      const up=(v[1][0]-v[0][0])*(v[3][2]-v[0][2])-(v[1][2]-v[0][2])*(v[3][0]-v[0][0])<0;const o=up?v:[v[0],v[3],v[2],v[1]];gb.quad(o[0],o[1],o[2],o[3],[0,1,0],o.map(q=>uv(q[0],q[2])));};
    quad(-RAD,RAD,0,RAD+1.5,.035);quad(-RAD,RAD,-RAD+1.5,0,.27);}
  POOLG=gb.geo();const m=new T.Mesh(POOLG,poolMat);m.frustumCulled=false;m.renderOrder=1;scene.add(m);}
function poolShow(i,on){if(!POOLG)return;const a=POOLG.attributes.position,st=POOLV[i];for(let k=0;k<8;k++){const y=on?(k<4?.035:.27):-80;a.setY(st+k,y);}a.needsUpdate=true;}
{const mh=makeTex(128,128,(g)=>{g.fillStyle='#2b2b2e';g.beginPath();g.arc(64,64,62,0,7);g.fill();g.strokeStyle='#4a4a4f';g.lineWidth=5;g.beginPath();g.arc(64,64,56,0,7);g.stroke();g.strokeStyle='#1a1a1c';g.lineWidth=3;for(let k=-48;k<=48;k+=12){g.beginPath();g.moveTo(64+k,64-Math.sqrt(48*48-k*k));g.lineTo(64+k,64+Math.sqrt(48*48-k*k));g.stroke();}},{repeat:false});
  const dr=makeTex(128,64,(g)=>{g.fillStyle='#3a3a3e';g.fillRect(0,0,128,64);g.fillStyle='#0b0b0d';for(let x=8;x<120;x+=12)g.fillRect(x,8,6,48);},{repeat:false});
  const mg=new T.CircleGeometry(.5,20);mg.rotateX(-Math.PI/2);const dg=new T.PlaneGeometry(.9,.36);dg.rotateX(-Math.PI/2);
  const mhs=[],drs=[];for(let k=0;k<=N;k++)for(let s2=0;s2<N;s2++){const c=road(k),mid=(road(s2)+road(s2+1))/2;if((k+s2)%2===0){mhs.push([c+LANE*.5,mid,0]);mhs.push([mid,c-LANE*.5,0]);}
    drs.push([c-RW/2+.25,mid-6,1]);drs.push([c+RW/2-.25,mid+6,1]);drs.push([mid+6,c-RW/2+.25,0]);drs.push([mid-6,c+RW/2-.25,0]);}
  const a=inst(mg,new T.MeshStandardMaterial({map:mh,roughness:.55,metalness:.6,polygonOffset:true,polygonOffsetFactor:-2}),mhs,(p,d)=>{d.position.set(p[0],.028,p[1]);},false);
  const b=inst(dg,new T.MeshStandardMaterial({map:dr,roughness:.6,metalness:.5,polygonOffset:true,polygonOffsetFactor:-2}),drs,(p,d)=>{d.position.set(p[0],.028,p[1]);d.rotation.y=p[2]?Math.PI/2:0;},false);
  if(a)a.frustumCulled=false;if(b)b.frustumCulled=false;}
/* ---------- knock-down street lamps ---------- */
const _lq=new T.Quaternion(),_lqy=new T.Quaternion(),_lm=new T.Matrix4(),_lv=new T.Vector3(),_ls=new T.Vector3(1,1,1),_lz=new T.Matrix4().makeScale(0,0,0),_UP=new T.Vector3(0,1,0);
function lampPose(L){_lqy.setFromAxisAngle(_UP,L.yaw);if(L.ang>0){_lq.setFromAxisAngle(L.ax,L.ang).multiply(_lqy);}else _lq.copy(_lqy);
  _lm.compose(_lv.set(L.x,.25,L.z),_lq,_ls);LIM.pole.setMatrixAt(L.i,_lm);LIM.arm.setMatrixAt(L.i,_lm);
  if(L.down){LIM.head.setMatrixAt(L.i,_lz);LIM.off.setMatrixAt(L.i,_lm);}else{LIM.head.setMatrixAt(L.i,_lm);LIM.off.setMatrixAt(L.i,_lz);}
  for(const k of['pole','arm','head','off'])LIM[k].instanceMatrix.needsUpdate=true;}
const LDOWN=[];
function knockLamp(i,dx,dz,byPlayer){const L=LAMPS[i];if(!L||L.down)return;L.down=1;L.t=0;L.ang=0;L.col.off=true;L.ax=new T.Vector3(dz,0,-dx).normalize();L.respawn=120;LDOWN.push(L);
  if(LAMPGLOW){const a=LAMPGLOW.attributes.position;a.setY(i,-200);a.needsUpdate=true;}poolShow(i,false);
  if(byPlayer){sfx('crash');cam.shake=Math.max(cam.shake,.2);}fx3(L.x+dx*.4,1.1,L.z+dz*.4,false);}
function lampHits(c){const sp=hyp(c.vx,c.vz);if(sp<4.5)return;const sc=c.spec||{},CO=sc.co||1.25,CR=(sc.cr||1.15)+.3,fx=Math.sin(c.h),fz=Math.cos(c.h);
  query(c.x,c.z,CO+CR+.6,col=>{if((col.lamp==null&&!col.smash)||col.off)return;for(const o of[CO,0,-CO]){if(hyp(c.x+fx*o-col.x,c.z+fz*o-col.z)<CR){if(sp>8)dentCar(c,col.x,col.z,sp*(col.lamp!=null?.8:.45));if(col.lamp!=null){knockLamp(col.lamp,c.vx/sp,c.vz/sp,c===P.car);c.vx*=.78;c.vz*=.78;}else{smashProp(col,c.vx/sp,c.vz/sp,sp,c===P.car);const k=col.smash.k==='tl'?.82:.93;c.vx*=k;c.vz*=k;}break;}}});}
/* small street props fly off, traffic lights topple, hydrants burst into a fountain */
const SMF=[],JETS=[];const jetMat=new T.MeshBasicMaterial({color:'#d9f0ff',transparent:true,opacity:.55,depthWrite:false});
{const jg=new T.CylinderGeometry(.08,.55,5.5,10,1,true);jg.translate(0,2.75,0);const sg=new T.CircleGeometry(1.6,16);sg.rotateX(-Math.PI/2);
  for(let k=0;k<4;k++){const g=new T.Group();g.add(new T.Mesh(jg,jetMat));const sp=new T.Mesh(sg,jetMat);sp.position.y=.02;g.add(sp);g.visible=false;scene.add(g);JETS.push({g,t:0});}}
function smPose(f){const S=f.col.smash;if(S.k==='tl'){const q=_q.setFromAxisAngle(f.ax,f.ang),B=_v1.set(f.x,.25,f.z);
    for(const[k,ox,oy,oz]of[['pole',0,0,0],['head',0,0,0],['ns',0,5.4,.27],['ew',.27,4.9,0]]){dummy.position.set(ox,oy,oz).applyQuaternion(q).add(B);dummy.quaternion.copy(q);dummy.scale.set(1,1,1);dummy.updateMatrix();TL[k].setMatrixAt(S.i,dummy.matrix);TL[k].instanceMatrix.needsUpdate=true;}return;}
  const im=SMI[S.k];dummy.position.set(f.px,f.py,f.pz);dummy.rotation.set(f.rx,f.ry,f.rz);dummy.scale.set(1,1,1);dummy.updateMatrix();im.setMatrixAt(S.i,dummy.matrix);im.instanceMatrix.needsUpdate=true;}
function smashProp(col,dx,dz,sp,byPlayer){col.off=true;const S=col.smash,f={col,x:col.x,z:col.z,t:0,respawn:S.k==='tl'?120:90,live:1};
  if(S.k==='tl'){f.ax=new T.Vector3(dz,0,-dx).normalize();f.ang=0;}
  else{const v=Math.min(sp,30);f.px=col.x;f.py=.25;f.pz=col.z;f.vx=dx*v*.75+rnd(-1.5,1.5);f.vz=dz*v*.75+rnd(-1.5,1.5);f.vy=3+v*.22;f.rx=0;f.ry=S.k==='mail'?SMI.mail&&0:0;f.rz=0;f.wx=rnd(-6,6);f.wy=rnd(-4,4);f.wz=rnd(-6,6);
    if(S.k==='mail'){const p=props.mail[S.i];f.ry=p[2]===0?Math.PI:p[2]===1?0:p[2]===2?-Math.PI/2:Math.PI/2;}
    if(S.k==='hyd'){const j=JETS.find(j=>j.t<=0)||JETS[0];j.t=22;j.g.position.set(col.x,.25,col.z);j.g.visible=true;}}
  SMF.push(f);if(byPlayer){sfx('crash');cam.shake=Math.max(cam.shake,S.k==='tl'?.2:.08);}fx3(col.x,.8,col.z,S.k==='hyd');}
function smashUpdate(dt){for(let k=SMF.length-1;k>=0;k--){const f=SMF[k],S=f.col.smash;
    if(f.live){f.t+=dt;if(S.k==='tl'){const u=Math.min(1,f.t/.9),top=Math.PI/2-.06;let a=top*u*u;if(f.t>.9){const b=Math.min(1,(f.t-.9)/.5);a=top-Math.sin(b*Math.PI)*.1*(1-b);}f.ang=a;if(f.t>1.4)f.live=0;}
      else{f.vy-=20*dt;f.px+=f.vx*dt;f.py+=f.vy*dt;f.pz+=f.vz*dt;f.rx+=f.wx*dt;f.ry+=f.wy*dt;f.rz+=f.wz*dt;const b=blockAt(f.px,f.pz),gy=(b&&f.px>b.x0&&f.px<b.x1&&f.pz>b.z0&&f.pz<b.z1?.25:heightAt(f.px,f.pz))+.15;
        if(f.py<gy){f.py=gy;if(f.vy<-2){f.vy*=-.3;f.vx*=.55;f.vz*=.55;f.wx*=.5;f.wy*=.5;f.wz*=.5;}else{f.vy=0;f.vx*=.8;f.vz*=.8;f.wx*=.7;f.wy*=.7;f.wz*=.7;}
          if(hyp(f.vx,f.vz)<.3&&f.t>1){f.live=0;f.rx=Math.round(f.rx/(Math.PI/2))*(Math.PI/2);f.rz=Math.round(f.rz/(Math.PI/2))*(Math.PI/2);f.py=gy-.15+(Math.abs(Math.sin(f.rx))+Math.abs(Math.sin(f.rz))>.5?.25:0);}}
        if(f.t>6)f.live=0;}
      smPose(f);}
    else{f.respawn-=dt;if(f.respawn<=0&&hyp(f.x-P.x,f.z-P.z)>80){f.col.off=false;if(S.k==='tl'){f.ang=0;}else{f.px=f.x;f.py=.25;f.pz=f.z;f.rx=f.rz=0;f.ry=0;if(S.k==='mail'){const p=props.mail[S.i];f.ry=p[2]===0?Math.PI:p[2]===1?0:p[2]===2?-Math.PI/2:Math.PI/2;}}smPose(f);SMF.splice(k,1);}}}
  for(const j of JETS){if(j.t<=0)continue;j.t-=dt;const a=Math.min(1,j.t/3);j.g.scale.set(1+Math.sin(time*23)*.06,(.85+Math.sin(time*17)*.08+Math.sin(time*5.3)*.05)*a,1+Math.cos(time*19)*.06);if(j.t<=0)j.g.visible=false;}
  jetMat.opacity=.4+Math.sin(time*11)*.08;}
/* car headlight beams on the road at night (nearest cars only, one instanced draw) */
const BEAMN=MOBILE?8:18;let BEAM=null;
{const tex=makeTex(128,256,(g,w,h)=>{const id=g.createImageData(w,h),D=id.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=1-y/(h-1),u=(x/(w-1))*2-1,wid=.3+.7*Math.sqrt(v),e=1-Math.abs(u)/wid;
      const a=e<=0?0:Math.pow(Math.min(1,e*1.4),1.2)*Math.pow(1-v,.75)*Math.min(1,v/.04)*(.75+.25*Math.cos(u*9)*(1-v));const o=(y*w+x)*4;D[o]=255;D[o+1]=246;D[o+2]=220;D[o+3]=Math.round(clamp(a,0,1)*255);}g.putImageData(id,0,0);},{repeat:false});
  const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);g.rotateY(Math.PI);g.translate(0,0,.5);
  const m=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,opacity:0,polygonOffset:true,polygonOffsetFactor:-4});
  BEAM=new T.InstancedMesh(g,m,BEAMN);BEAM.frustumCulled=false;BEAM.count=0;BEAM.renderOrder=1;BEAM.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(BEAM);}
const _bl=[];
function beamUpdate(){const nk=1-tod.day;if(nk<.08||P.inside){BEAM.visible=false;return;}BEAM.visible=true;BEAM.material.opacity=Math.min(1,(nk-.08)*1.4)*.5;
  const cp=camera.position;_bl.length=0;for(const c of cars){if(!c.mesh.visible||c.hp<=0)continue;const d=hyp(c.x-cp.x,c.z-cp.z);if(d<170)_bl.push([d,c]);}_bl.sort((a,b)=>a[0]-b[0]);
  const n=Math.min(BEAMN,_bl.length);for(let k=0;k<n;k++){const c=_bl[k][1],fx=Math.sin(c.h),fz=Math.cos(c.h),L=(c.spec&&c.spec.len||4.6)/2-.2,x=c.x+fx*L,z=c.z+fz*L;
    dummy.position.set(x,heightAt(x+fx*6,z+fz*6)+.06,z);dummy.rotation.set(0,c.h,0);dummy.scale.set(9,1,19);dummy.updateMatrix();BEAM.setMatrixAt(k,dummy.matrix);}
  BEAM.count=n;BEAM.instanceMatrix.needsUpdate=true;}
function lampUpdate(dt){for(let k=LDOWN.length-1;k>=0;k--){const L=LDOWN[k];
    if(L.t<1.4){L.t+=dt;const u=Math.min(1,L.t/.8),top=Math.PI/2-.04;let a=top*u*u;if(L.t>.8){const b=(L.t-.8)/.6;a=top-Math.sin(Math.min(1,b)*Math.PI)*.12*(1-b);}L.ang=a;lampPose(L);}
    else{L.respawn-=dt;if(L.respawn<=0&&hyp(L.x-P.x,L.z-P.z)>80){L.down=0;L.ang=0;L.col.off=false;lampPose(L);if(LAMPGLOW){const a=LAMPGLOW.attributes.position;a.setY(L.i,6.1);a.needsUpdate=true;}poolShow(L.i,true);LDOWN.splice(k,1);}}}}

/* ---------- day / night cycle: 1 game hour = 30 s, a full day = 12 min ---------- */
// [hour, skyTop, skyMid, horizon, below, fog, sunColour, sunIntensity, hemiSky, hemiGround, hemiI, night, cloudLit, cloudDark]
const NIGHT_K=['#0a1028','#16204a','#2a3660','#161c30','#26304e','#a8b8ff',.3,'#8a9cd0','#3a3650',.8,1,'#4a5478','#1e2440'];
const TODK=[[0,...NIGHT_K],[5.3,'#1a2350','#6a5a8a','#e89a80','#6a5060','#a07a80','#ffb48a',.7,'#9a90b0','#3a3040',.45,.5,'#f0b0a0','#6a5070'],
  [7,'#3a6ab8','#9ac0e0','#f0d8c0','#b0a090','#d8d0c8','#ffe2c0',1.9,'#d0e0f0','#4b4a46',.6,0,'#ffffff','#b8c0d0'],
  [12,'#2f66c8','#7fb2e6','#cfe4f2','#a8b0b0','#c8dae6','#fff6e6',2.6,'#dceaff','#4f4a40',.65,0,'#ffffff','#c0c8d8'],
  [16,'#3466b8','#8ab4e0','#e6e0d0','#b0a898','#d8d4c8','#ffe8c8',2.4,'#e8e8f0','#4f4a46',.65,0,'#fffaf0','#c8c0c8'],
  [18.3,'#283a7a','#e58c8c','#ffc48c','#c89a86','#f3b48a','#ffcf9c',2.4,'#ffe0c6','#4b3c56',.7,0,'#fff0e0','#b08090'],
  [19.6,'#1c2658','#7a4a7a','#d86a5a','#6a4a5a','#8a5a6a','#ff8a5a',.9,'#a890b0','#3a3040',.68,.45,'#ff9a7a','#4a3050'],
  [21,...NIGHT_K],[24,...NIGHT_K]].map(k=>k.map(v=>typeof v==='string'?new T.Color(v):v));
const _ca=new T.Color(),_cb=new T.Color(),SUN_AZ=new T.Vector2(.78,-.45).normalize();
const tod={hour:+save.hour||17,day:1,lightDir:new T.Vector3()};
function todApply(){const h=((tod.hour%24)+24)%24;let a=0;while(a<TODK.length-2&&TODK[a+1][0]<=h)a++;const A=TODK[a],B=TODK[a+1],k=(h-A[0])/(B[0]-A[0]||1);
  const C=(i,out)=>out.copy(A[i]).lerp(B[i],k),F=i=>A[i]+(B[i]-A[i])*k;const U=skyMat.uniforms;
  C(1,U.top.value);C(2,U.mid.value);C(3,U.hor.value);C(4,U.low.value);C(5,_ca);scene.fog.color.copy(_ca).convertSRGBToLinear();
  C(6,_cb);U.sunCol.value.copy(_cb);sun.color.copy(_cb).convertSRGBToLinear();C(8,_ca);hemi.color.copy(_ca).convertSRGBToLinear();C(9,_ca);hemi.groundColor.copy(_ca).convertSRGBToLinear();hemi.intensity=F(10);
  C(12,U.cloudLit.value);C(13,U.cloudDark.value);U.night.value=F(11);
  const p=(h-5.4)/14.2,el=p>0&&p<1?Math.sin(Math.PI*p)*1.05:-.8*Math.sin(Math.PI*clamp((h<5.4?h+24-19.6:h-19.6)/9.8,0,1));
  sunDir.set(SUN_AZ.x*Math.cos(el),Math.sin(el),SUN_AZ.y*Math.cos(el)).normalize();
  const day=clamp(el*4+.15,0,1);tod.day=day;U.sunI.value=day;
  if(day>.02){tod.lightDir.copy(sunDir);sun.intensity=F(7)*Math.max(.25,day);}else{tod.lightDir.copy(sunDir).negate();sun.color.set('#b0c0ff').convertSRGBToLinear();sun.intensity=.75;}
  if(tod.lightDir.y<.12){tod.lightDir.y=.12;tod.lightDir.normalize();}
  const nk=1-day;renderer.toneMappingExposure=1+.3*nk;for(const m of NIGHTM){m.emissiveIntensity=m.userData.baseE*(.15+1.25*nk);if(m.userData.baseEnv!==undefined)m.envMapIntensity=m.userData.baseEnv*(.3+.7*day);}
  LAMPM.emissiveIntensity=.2+2.4*nk;FW.bulbs.emissiveIntensity=.4+2.2*nk;glowMat.opacity=nk*.85;poolMat.opacity=Math.max(0,nk-.15)*.9;glowMat.visible=nk>.03;
  hillMat.uniforms.haze.value.copy(U.hor.value);hillMat.uniforms.lk.value=.22+.78*day;}
/* ---------- weather: clear / cloudy / rain with wet roads, rain streaks, thunder ---------- */
const weather={w:0,target:0,hold:40,flash:0};
const RAINN=MOBILE?500:1300,rainPos=new Float32Array(RAINN*6),rainG=new T.BufferGeometry();
for(let i=0;i<RAINN;i++){const x=rnd(-35,35),y=rnd(0,30),z=rnd(-35,35);rainPos.set([x,y,z,x+.06,y+.7,z+.03],i*6);}
rainG.setAttribute('position',new T.BufferAttribute(rainPos,3));
const rainMat=new T.LineBasicMaterial({color:lin('#b8c4d4'),transparent:true,opacity:0,depthWrite:false});const rain=new T.LineSegments(rainG,rainMat);rain.frustumCulled=false;scene.add(rain);
const FOG_RAIN=new T.Color('#7d8590');
/* multiplayer: everyone shares one sky. Time of day and weather are worked out from the server clock, so all players
   see the same hour, the same rain and the same lightning at the same moment */
const wNow=()=>(Date.now()+MPOFF)/1000;
const wHash=x=>{const v=Math.sin(x*127.1+311.7)*43758.5453;return v-Math.floor(v);};
const wTgt=k=>{const r=wHash(k);return r<.5?0:r<.72?.35:1;};
function mpHour(){return(wNow()/30+17)%24;}
function mpWeather(){const s=wNow(),k=Math.floor(s/110),a=wTgt(k-1),b=wTgt(k),e=s-k*110;return{s,target:b,w:a+clamp(b-a,-e*.04,e*.04)};}
function weatherUpdate(dt){if(MPMODE){const r=mpWeather();if(r.target===1&&weather.target!==1&&weather.mpOn)showPrompt(L('Trời bắt đầu mưa','It is starting to rain'),2);weather.target=r.target;weather.w=r.w;weather.mpOn=1;
    const j=Math.floor(r.s*2);if(j!==weather.fj){weather.fj=j;if(r.w>.85&&!P.inside&&wHash(j*.731+5)<1/28){weather.flash=.25;setTimeout(()=>sfx('thunder'),300+wHash(j*.37)*1500);}}}
  else{weather.hold-=dt;if(weather.hold<=0){const r=Math.random();weather.target=r<.5?0:r<.72?.35:1;weather.hold=rnd(60,160);if(weather.target===1)showPrompt(L('Trời bắt đầu mưa','It is starting to rain'),2);}
  weather.w+=clamp(weather.target-weather.w,-dt*.04,dt*.04);}const w=weather.w;
  const show=w>.4&&!P.inside;rain.visible=show;if(show){const cp=camera.position,fall=26*dt;rainMat.opacity=Math.min(.55,(w-.4)*1.2);for(let i=0;i<RAINN;i++){const o=i*6;let y=rainPos[o+1]-fall;if(y<0)y+=30;rainPos[o+1]=y;rainPos[o+4]=y+.7;}rainG.attributes.position.needsUpdate=true;rain.position.set(Math.round(cp.x),cp.y-12,Math.round(cp.z));}
  if(!MPMODE&&w>.85&&!P.inside&&Math.random()<dt/14){weather.flash=.25;setTimeout(()=>sfx('thunder'),rnd(300,1800));}
  if(weather.flash>0)weather.flash-=dt;}
function weatherApply(){const w=weather.w,U=skyMat.uniforms;U.cover.value=Math.min(1,w*1.1);
  for(const k of['top','mid','hor','low'])U[k].value.lerp(FOG_RAIN,w*.55).multiplyScalar(1-w*.25*(1-tod.day*.5));
  scene.fog.color.lerp(_ca.copy(FOG_RAIN).multiplyScalar(.35+.65*tod.day).convertSRGBToLinear(),w*.7);scene.fog.far=(MOBILE?Q.cull+150:Q.cull+300)*(1-.5*w);scene.fog.near=90*(1-.6*w);
  sun.intensity*=1-.7*w;U.sunI.value*=1-.85*w;hemi.intensity*=1-.2*w;
  if(weather.flash>0){hemi.intensity+=2.5*weather.flash;}
  if(ASPH){ASPH.roughness=.92-.6*w;ASPH.color.setScalar(1-.35*w);ASPH.envMapIntensity=.3+1.2*w;}}
function clockText(){const h=((tod.hour%24)+24)%24;return String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor((h%1)*60)).padStart(2,'0');}
// traffic lights
const TL=[];
{for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const sx=i<N?1:-1,sz=j<N?1:-1;const x=road(i)+sx*(RW/2+1.1),z=road(j)+sz*(RW/2+1.1),o={i,j,x,z};TL.push(o);o.col=addCol({t:'c',x,z,r:.22});o.col.smash={k:'tl',i:TL.length-1};}
  const pole=new T.CylinderGeometry(.1,.12,5.2,8);pole.translate(0,2.6,0);const head=new T.BoxGeometry(.5,1.2,.5);head.translate(0,5.4,0);
  TL.pole=inst(pole,mat('#2c2f33',.5,.6),TL,(p,d)=>d.position.set(p.x,.25,p.z),true);TL.head=inst(head,mat('#1c1e21',.6,.4),TL,(p,d)=>d.position.set(p.x,.25,p.z),false);
  const lamp=new T.SphereGeometry(.17,10,8);
  TL.ns=inst(lamp,new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),TL,(p,d)=>d.position.set(p.x,5.65,p.z+.27),false);
  TL.ew=inst(lamp,new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),TL,(p,d)=>d.position.set(p.x+.27,5.15,p.z),false);
  for(const k of['pole','head','ns','ew']){TL[k].frustumCulled=false;TL[k].instanceMatrix.setUsage(T.DynamicDrawUsage);}}
const LC={G:new T.Color('#3dff7a'),Y:new T.Color('#ffc93d'),R:new T.Color('#ff3b3b')};
function light(i,j,axis,t){const c=(t+((i*7+j*3)%10)*2)%20;const ns=c<8?'G':c<10?'Y':'R',ew=c<10?'R':c<18?'G':'Y';return axis==='NS'?ns:ew;}
function paintLights(t){TL.forEach((p,k)=>{TL.ns.setColorAt(k,LC[light(p.i,p.j,'NS',t)]);TL.ew.setColorAt(k,LC[light(p.i,p.j,'EW',t)]);});TL.ns.instanceColor.needsUpdate=true;TL.ew.instanceColor.needsUpdate=true;}

/* ---------- humans ---------- */
const HG={torso:new T.CylinderGeometry(.2,.165,.56,12),pelvis:new T.BoxGeometry(.34,.17,.22),neck:new T.CylinderGeometry(.055,.06,.12,8),head:new T.SphereGeometry(.135,16,12),
  hair:new T.SphereGeometry(.142,16,10,0,Math.PI*2,0,Math.PI*.55),hairLong:new T.BoxGeometry(.27,.34,.09),upper:new T.CylinderGeometry(.064,.056,.3,8),fore:new T.CylinderGeometry(.053,.045,.27,8),
  hand:new T.SphereGeometry(.052,8,6),thigh:new T.CylinderGeometry(.09,.072,.46,8),shin:new T.CylinderGeometry(.07,.056,.43,8),foot:new T.BoxGeometry(.11,.08,.27),eye:new T.SphereGeometry(.019,6,4),
  nose:new T.BoxGeometry(.03,.05,.04),cap:new T.CylinderGeometry(.148,.15,.09,14),brim:new T.BoxGeometry(.24,.02,.13),skirt:new T.CylinderGeometry(.19,.27,.34,12),shadow:new T.CircleGeometry(.4,12)};
HG.upper.translate(0,-.15,0);HG.fore.translate(0,-.135,0);HG.thigh.translate(0,-.23,0);HG.shin.translate(0,-.215,0);HG.shadow.rotateX(-Math.PI/2);
const SKIN=['#f3d2b8','#e8b896','#d39b72','#b07650','#8a5a3a','#6a4229'],HAIR=['#1a1410','#2d1f15','#4a3020','#7a5230','#c9a165','#151515','#8b3a2f'];
const SHIRT=['#e63946','#f1faee','#457b9d','#2a9d8f','#e9c46a','#f4a261','#ffffff','#8ecae6','#ff8fab','#3a86ff','#8338ec','#06d6a0','#ffb703','#1d3557','#e5e5e5'],PANTS=['#2b2f3a','#3a4a6b','#5c4b3b','#1f1f1f','#6b7280','#c2b280','#2f4858'],SHOES=['#f4f4f4','#1d1d1d','#7a4a2a','#c0392b','#2c3e50'];
const shadowMat=new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.28,depthWrite:false});
const HUMAT=new T.MeshStandardMaterial({vertexColors:true,roughness:.82});
const humanPool=[];
/* realistic-ish people: smooth lathe-turned bodies, face with eyes, brows, ears and mouth, real hair styles, hands, sneakers, jackets */
const HG2=(()=>{const V=(x,y)=>new T.Vector2(x,y);
  const limb=(r0,r1,len,bul)=>{const p=[];const n=5;for(let i=0;i<=n;i++){const a=i/n*Math.PI/2;p.push(V(Math.sin(a)*r1,-len-Math.cos(a)*r1*.7));}
    p.push(V(r1*1.03,-len*.78),V((r0+r1)/2*(1+bul),-len*.42),V(r0*1.02,-len*.12));for(let i=0;i<=n;i++){const a=(1-i/n)*Math.PI/2;p.push(V(Math.sin(a)*r0,Math.cos(a)*r0*.65));}return new T.LatheGeometry(p,14);};
  const torso=(w,c,s)=>new T.LatheGeometry([V(0,-.02),V(w*.98,-.015),V(w,.05),V(w*1.08,.14),V(c,.28),V(c*1.02,.38),V(s,.45),V(s*.93,.52),V(s*.62,.565),V(.075,.59),V(0,.595)],18);
  const pelvis=(w)=>new T.LatheGeometry([V(0,-.14),V(w*.72,-.13),V(w*.97,-.06),V(w,.03),V(w*.9,.085),V(0,.09)],18);
  const belt=new T.TorusGeometry(.163,.014,6,28);belt.rotateX(Math.PI/2);
  const pony=new T.CylinderGeometry(.045,.018,.34,10);pony.translate(0,-.17,0);pony.rotateX(.42);
  const longH=new T.CylinderGeometry(.115,.09,.34,16,1,true,Math.PI*.55,Math.PI*.9);longH.translate(0,-.17,0);
  const bun=new T.SphereGeometry(.06,12,10);
  const thumb=new T.CylinderGeometry(.014,.012,.05,6);thumb.rotateZ(.6);
  return{torsoM:torso(.15,.195,.205),torsoF:torso(.13,.175,.172),pelvisM:pelvis(.165),pelvisF:pelvis(.182),belt,
    upper:limb(.058,.046,.3,.12),fore:limb(.047,.035,.27,.1),thigh:limb(.092,.064,.45,.08),shin:limb(.066,.044,.42,.14),
    head:new T.SphereGeometry(.118,24,18),jaw:new T.SphereGeometry(.09,18,12),ear:new T.SphereGeometry(.026,8,6),nose:new T.SphereGeometry(.021,10,8),eye:new T.SphereGeometry(.0185,10,8),iris:new T.SphereGeometry(.0105,8,6),
    brow:new T.BoxGeometry(.048,.011,.014),mouth:new T.BoxGeometry(.044,.009,.01),neck:new T.CylinderGeometry(.052,.058,.13,12),
    hairCap:new T.SphereGeometry(.126,24,12,0,Math.PI*2,0,Math.PI*.36),hairBack:new T.SphereGeometry(.124,20,10,Math.PI*.85,Math.PI*1.3,Math.PI*.3,Math.PI*.33),pony,longH,bun,
    bust:new T.SphereGeometry(.068,14,10),panel:new T.BoxGeometry(.12,.38,.016),collar:new T.TorusGeometry(.085,.016,6,20,Math.PI),
    hand:new T.SphereGeometry(.048,12,10),thumb,shoe:new T.SphereGeometry(.07,14,10),sole:new T.BoxGeometry(.118,.03,.275),glasses:new T.TorusGeometry(.024,.004,6,14),cap:HG.cap,brim:HG.brim,skirt:HG.skirt,shadow:HG.shadow};})();
/* hair spikes, sunglasses, baseball cap, eyelids and lips (Dec 2026 look pass) */
const SUNM=new T.MeshStandardMaterial({vertexColors:true,roughness:.14,metalness:.65});
(()=>{const G=HG2,C=[0,.018,-.008],R=[.1285,.141,.1386],rq=new T.Quaternion(),up=new T.Vector3(0,1,0),M4=new T.Matrix4();
  const tuft=(pts,len,rad,dirF,flat,sink)=>{const A=[],B=[];pts.forEach(([th,ph],i)=>{const n=new T.Vector3(Math.sin(th)*Math.sin(ph),Math.cos(th),Math.sin(th)*Math.cos(ph)),p=new T.Vector3(C[0]+R[0]*n.x,C[1]+R[1]*n.y,C[2]+R[2]*n.z),nn=new T.Vector3(n.x/R[0],n.y/R[1],n.z/R[2]).normalize(),d=dirF(nn,ph).normalize();
    const L=len*(.72+((i*37)%11)/22),g=new T.ConeGeometry(rad*(.85+((i*13)%5)/12),L,5,1,true);g.translate(0,L/2,0);if(flat)g.scale(1,1,flat);rq.setFromUnitVectors(up,d);g.applyMatrix4(M4.makeRotationFromQuaternion(rq));const sk=sink||.014;g.translate(p.x-d.x*sk,p.y-d.y*sk,p.z-d.z*sk);(i%2?B:A).push({geo:g});});
    return[buildVC(A),buildVC(B)];};
  const crown=[[.05,0]];for(const[th,n,o]of[[.36,7,.2],[.68,11,.1],[.98,14,.25]])for(let k=0;k<n;k++)crown.push([th,o+k*Math.PI*2/n]);
  const back=v=>new T.Vector3(0,.32,-.5).add(v);
  G.spk=tuft(crown,.055,.023,v=>new T.Vector3(0,.15,-.75).add(v),.7);G.spkTall=tuft(crown,.095,.026,back);
  const dense=[[.05,0]];for(const[th,n,o]of[[.3,8,0],[.58,13,.2],[.86,17,.1],[1.06,19,.3]])for(let k=0;k<n;k++)dense.push([th,o+k*Math.PI*2/n]);
  G.spkBuzz=tuft(dense,.026,.016,v=>v.clone());
  const fr=[];for(let k=0;k<11;k++)fr.push([1.02+(k%2)*.05,-1.15+k*.23]);
  G.fringe=tuft(fr,.058,.026,(v,ph)=>new T.Vector3(Math.sin(ph)*.35,-1,.25).add(v.clone().multiplyScalar(.35)),.45);
  const top=[];for(const[th,n,o]of[[.3,6,0],[.62,10,.3],[.9,14,0]])for(let k=0;k<n;k++)top.push([th,o+k*Math.PI*2/n]);
  G.strands=tuft(top,.05,.03,v=>new T.Vector3(0,-.6,-1).add(v.clone().multiplyScalar(.5)),.3,.02);
  G.lensL=new T.SphereGeometry(.034,18,12).scale(1.1,.78,.3).rotateY(-.22);G.lensR=new T.SphereGeometry(.034,18,12).scale(1.1,.78,.3).rotateY(.22);
  G.bridge=new T.BoxGeometry(.024,.007,.008);G.hinge=new T.BoxGeometry(.034,.009,.009);G.temple=new T.BoxGeometry(.007,.009,.118);
  G.crown=new T.SphereGeometry(.136,22,10,0,Math.PI*2,0,Math.PI*.5);G.band=new T.TorusGeometry(.137,.007,6,28).rotateX(Math.PI/2);G.button=new T.SphereGeometry(.014,8,6);
  G.peak=new T.CylinderGeometry(.125,.125,.012,22,1,false,-Math.PI*.5,Math.PI).rotateX(.14);G.seam=new T.BoxGeometry(.004,.004,.004);
  G.delt=new T.SphereGeometry(.068,14,10);G.lid=new T.SphereGeometry(.0205,12,6,0,Math.PI*2,0,Math.PI*.42);G.lash=new T.BoxGeometry(.04,.005,.01);G.lip=new T.SphereGeometry(.024,14,8);G.blush=new T.SphereGeometry(.024,10,8);})();
const mixHex=(a,b,k)=>{const A=new T.Color(a),B=new T.Color(b);return '#'+A.lerp(B,k).getHexString();};
function makeHuman(o){
  const mk=(parts,parent,pos)=>{const me=new T.Mesh(buildVC(parts),HUMAT);me.castShadow=Q.shadows;if(pos)me.position.set(...pos);parent.add(me);return me;};
  const F=!!o.female,G=HG2,style=o.hairStyle||(o.longHair?'long':F?'pony':'short'),top=o.jacket||o.shirt;
  const root=new T.Group(),hips=new T.Group();root.rotation.order='YXZ';hips.position.y=.95;root.add(hips);if(F)root.scale.setScalar(.95);
  const hp=[{geo:F?G.pelvisF:G.pelvisM,color:o.pants,scale:[1,1,.72]},{geo:G.belt,color:'#2a2522',pos:[0,.06,0],scale:[F?1.08:1,1,.72]}];if(o.skirt)hp.push({geo:G.skirt,color:o.pants,pos:[0,-.1,0]});mk(hp,hips);
  const spine=new T.Group();spine.position.y=.06;hips.add(spine);
  const sp=[{geo:F?G.torsoF:G.torsoM,color:top,scale:[1,1,.64]},{geo:G.neck,color:o.skin,pos:[0,.62,0],scale:[1.15,1,1.1]}];
  if(F)for(const s of[-1,1])sp.push({geo:G.bust,color:top,pos:[s*.06,.335,.05],scale:[.9,.8,.62]});
  if(o.jacket){sp.push({geo:G.panel,color:o.shirt,pos:[0,.27,F?.118:.124]});sp.push({geo:G.collar,color:o.jacket,pos:[0,.55,.02],scale:[1.2,1,1]});}
  mk(sp,spine);
  const head=new T.Group();head.position.y=.775;spine.add(head);
  const sk=o.skin,dk=mixHex(sk,'#000000',.18),hd=[{geo:G.head,color:sk,scale:[.95,1.1,1.04]},{geo:G.jaw,color:o.beard?mixHex(sk,o.hair,.55):sk,pos:[0,-.062,.022],scale:[F?.86:.96,.74,.95]},
    {geo:G.ear,color:dk,pos:[-.112,-.005,0],scale:[.5,1,.8]},{geo:G.ear,color:dk,pos:[.112,-.005,0],scale:[.5,1,.8]},{geo:G.nose,color:sk,pos:[0,-.018,.118],scale:[.8,1.35,1.1]},
    {geo:G.mouth,color:'#5a2b2a',pos:[0,-.069,.1035],scale:[.95,.6,1]}];
  const lipC=F?'#b4505c':mixHex(sk,'#8f4a46',.55);hd.push({geo:G.lip,color:mixHex(lipC,'#000000',.12),pos:[0,-.064,.1],scale:[.95,.26,.42]},{geo:G.lip,color:lipC,pos:[0,-.075,.099],scale:[.85,.34,.46]});
  for(const s of[-1,1]){hd.push({geo:G.lid,color:mixHex(sk,'#000000',.1),pos:[s*.041,.0175,.097],scale:[1.08,.9,.86]});if(F)hd.push({geo:G.lash,color:'#1a1210',pos:[s*.042,.029,.11]},{geo:G.blush,color:mixHex(sk,'#e07a7a',.22),pos:[s*.058,-.028,.094],scale:[.9,.6,.3]});}
  for(const s of[-1,1])hd.push({geo:G.eye,color:'#f3efe8',pos:[s*.041,.016,.097],scale:[1,.8,.8]},{geo:G.iris,color:'#2a1c12',pos:[s*.041,.016,.111]},{geo:G.brow,color:o.hair,pos:[s*.042,.05,.106]});
  if(o.glasses){const fr='#0d0d0f',gl=[{geo:G.lensL,color:'#060607',pos:[-.043,.017,.12]},{geo:G.lensR,color:'#060607',pos:[.043,.017,.12]},{geo:G.bridge,color:fr,pos:[0,.025,.126]}];
    for(const s of[-1,1])gl.push({geo:G.hinge,color:fr,pos:[s*.087,.028,.111]},{geo:G.temple,color:fr,pos:[s*.105,.028,.054]});const gm=new T.Mesh(buildVC(gl),SUNM);head.add(gm);}
  if(style!=='bald'){hd.push({geo:G.hairCap,color:o.hair,pos:[0,.018,-.008],scale:style==='buzz'?[.98,1.02,1.02]:[1.02,1.12,1.1]},{geo:G.hairBack,color:o.hair,pos:[0,.0,-.006],scale:[1.02,1.12,1.1]});
    if(style==='pony')hd.push({geo:G.pony,color:o.hair,pos:[0,.03,-.115]},{geo:G.bun,color:o.hair,pos:[0,.035,-.118],scale:[.7,.7,.7]});
    if(style==='long')hd.push({geo:G.longH,color:o.hair,pos:[0,-.0,-.012],scale:[1,1.05,1.05]});
    if(style==='bun')hd.push({geo:G.bun,color:o.hair,pos:[0,.1,-.09]});
    const hl=mixHex(o.hair,'#ffffff',.14),hd2=mixHex(o.hair,'#000000',.25);
    if(!o.cap){const sp=style==='spiky'?G.spkTall:style==='short'?G.spk:style==='buzz'?G.spkBuzz:G.strands;hd.push({geo:sp[0],color:o.hair},{geo:sp[1],color:style==='buzz'?hd2:hl});}
    if(F&&!o.cap)hd.push({geo:G.fringe[0],color:o.hair},{geo:G.fringe[1],color:hl});}
  if(o.cap){const cd=mixHex(o.cap,'#000000',.22);hd.push({geo:G.crown,color:o.cap,pos:[0,.03,-.004],scale:[.99,1,1.07]},{geo:G.band,color:cd,pos:[0,.034,-.004],scale:[.99,1,1.07]},{geo:G.button,color:cd,pos:[0,.166,-.004],scale:[1,.5,1]},{geo:G.peak,color:cd,pos:[0,.038,.072],scale:[.95,1,1.05]});}
  mk(hd,head);
  const arm={},el={},wrs={},ank={},sleeve=o.sleeve===false?o.skin:top,fore=o.longSleeve||o.jacket?top:o.skin;
  for(const s of[-1,1]){const sh=new T.Group();sh.position.set(s*(F?.2:.222),.5,0);sh.rotation.z=s*.07;spine.add(sh);mk([{geo:G.upper,color:sleeve,scale:F?[.9,1,.9]:[1,1,1]},{geo:G.delt,color:sleeve,pos:[0,-.006,0],scale:F?[.78,.7,.78]:[.86,.74,.86]}],sh);const e=new T.Group();e.position.y=-.3;sh.add(e);
    mk([{geo:G.fore,color:fore,scale:F?[.9,1,.9]:[1,1,1]}],e);const wr=new T.Group();wr.position.y=-.285;e.add(wr);mk([{geo:G.hand,color:o.skin,pos:[0,-.015,.005],scale:[.72,1,.42]},{geo:G.thumb,color:o.skin,pos:[-s*.03,.005,.018]}],wr);arm[s]=sh;el[s]=e;wrs[s]=wr;}
  const leg={},kn={},legC=o.skirt?o.skin:o.pants;
  for(const s of[-1,1]){const hpG=new T.Group();hpG.position.set(s*(F?.095:.09),-.04,0);hips.add(hpG);mk([{geo:G.thigh,color:legC,scale:F?[1.04,1,1]:[1,1,1]}],hpG);const k=new T.Group();k.position.y=-.46;hpG.add(k);
    mk([{geo:G.shin,color:legC}],k);const an=new T.Group();an.position.y=-.42;k.add(an);mk([{geo:G.shoe,color:o.shoes,pos:[0,-.01,.055],scale:[.85,.62,1.9]},{geo:G.sole,color:'#e9e7e2',pos:[0,-.045,.05]}],an);leg[s]=hpG;kn[s]=k;ank[s]=an;}
  if(!Q.shadows){const sh=new T.Mesh(G.shadow,shadowMat);sh.position.y=.03;root.add(sh);}
  scene.add(root);
  return{root,hips,spine,head,armL:arm[-1],armR:arm[1],elL:el[-1],elR:el[1],legL:leg[-1],legR:leg[1],knL:kn[-1],knR:kn[1],anL:ank[-1],anR:ank[1],wrL:wrs[-1],wrR:wrs[1],ph:Math.random()*6,punchT:0,side:1,guard:0,ko:0,koK:0,hitT:0};
}
function resetHuman(H){H.ko=0;H.koK=0;H.guard=0;H.punchT=0;H.hitT=0;H.kickT=0;H.windT=0;H.block=0;H.blockHold=false;H.root.rotation.set(0,0,0);H.root.visible=true;}
function randomLook(kind){const f=Math.random()<.45;const o={female:f,skin:pick(SKIN),hair:pick(HAIR),shirt:pick(SHIRT),pants:pick(PANTS),shoes:pick(SHOES),hairStyle:f?pick(['long','long','pony','bun']):pick(['short','short','spiky','buzz','bald']),beard:!f&&Math.random()<.3,glasses:Math.random()<.15,jacket:Math.random()<.25?pick(['#3d5677','#2b2b2b','#6b4a32','#4a5d3a','#7a1f2b']):null,skirt:f&&Math.random()<.3,sleeve:Math.random()<.6};
  if(kind==='cop')Object.assign(o,{shirt:'#1f2d4d',pants:'#18203a',shoes:'#111111',cap:'#16203a',longSleeve:false,skirt:false,longHair:false,jacket:null,hairStyle:o.female?'bun':'buzz'});
  if(kind==='guard')Object.assign(o,{shirt:'#5b6470',pants:'#25292f',shoes:'#111111',cap:'#2a2e35',skirt:false,jacket:null});
  if(kind==='fighter')Object.assign(o,{female:false,shirt:pick(['#b3261e','#151515','#f1c40f']),sleeve:false,pants:pick(['#1f1f1f','#2b2f3a']),longHair:false,skirt:false,hairStyle:pick(['buzz','bald','short']),jacket:null});
  return o;}
const CHARS={joseph:{female:false,skin:'#c98e66',hair:'#17110d',hairStyle:'short',beard:true,shirt:'#ecebe6',jacket:'#3d5677',pants:'#27344b',shoes:'#f2f2f0',sleeve:true,longSleeve:true,cap:null},
  oscar:{female:true,skin:'#e9bf9b',hair:'#3a2418',hairStyle:'pony',shirt:'#b23a48',pants:'#1e2127',shoes:'#f5f5f3',sleeve:false}};
CHARS.minh=CHARS.joseph;CHARS.vy=CHARS.oscar;
function animHuman(H,dt,spd,t){
  if(H.ko>0||H.koK>0){const tgt=H.ko>0?1:0;H.koK+=(tgt-H.koK)*Math.min(1,dt*(tgt?6:2.5));if(H.koK<.01&&!H.ko)H.koK=0;H.root.rotation.x=-Math.PI/2*H.koK;H.root.position.y+=.18*H.koK;if(H.ko>0)return;}
  const amp=Math.min(1,spd/5.5),run=spd>7;
  H.ph+=dt*(spd>.2?3+spd*.75:0);const s=Math.sin(H.ph),c=Math.cos(H.ph);
  H.legL.rotation.x=s*.72*amp;H.legR.rotation.x=-s*.72*amp;
  H.knL.rotation.x=Math.max(0,-s)*1.15*amp+.05;H.knR.rotation.x=Math.max(0,s)*1.15*amp+.05;
  let aL=-s*.65*amp,aR=s*.65*amp,eL=-.25-.35*amp,eR=-.25-.35*amp;
  if(H.guard>0){aL=-1.05;aR=-.95;eL=-1.7;eR=-1.7;}
  if(H.block>0){H.block-=dt*(H.blockHold?0:1);aL=-1.5;aR=-1.45;eL=-2.25;eR=-2.2;}
  let twist=0,lean=null,hipDrop=0;
  if(H.hold>0&&!(H.aim>0)){aR=-.35;eR=-.6;}
  if(H.aim>0){const ap=H.aimP||0;aR=-1.52-ap;eR=0;if(H.two){aL=-1.35-ap;eL=-.55;}twist=.12;}
  // wind-up: the attacker pulls the arm (or leg) back first, so hits can be read and blocked
  if(H.windT>0){H.windT-=dt;const k=clamp(1-H.windT/(H.windD||.3),0,1);if(H.windKick){lean=-.12*k;hipDrop=.03*k;}else if(H.side>0){aR=.35*k-.9;eR=-2.1;twist=-.45*k;}else{aL=.35*k-.9;eL=-2.1;twist=.45*k;}}
  if(H.punchT>0){H.punchT-=dt;const k=1-H.punchT/.32,ext=k<.35?k/.35:Math.max(0,1-(k-.35)/.65);if(H.side>0){aR=-1.6*ext+aR*(1-ext);eR=eR*(1-ext);}else{aL=-1.6*ext+aL*(1-ext);eL=eL*(1-ext);}twist=H.side*.55*ext;lean=.18*ext;}
  if(H.kickT>0){H.kickT-=dt;const k=1-H.kickT/.5,ext=k<.38?k/.38:Math.max(0,1-(k-.38)/.62);H.legR.rotation.x=-1.55*ext+H.legR.rotation.x*(1-ext);H.knR.rotation.x=.05+1.3*(1-ext)*Math.min(1,k*3);H.legL.rotation.x=.18*ext;H.knL.rotation.x=.25*ext+.05;aL=-1.1;aR=-.5;eL=-1.9;eR=-1.2;twist=.3*ext;lean=-.32*ext;hipDrop=.06*ext;}
  H.armL.rotation.x=aL;H.armR.rotation.x=aR;H.elL.rotation.x=eL;H.elR.rotation.x=eR;
  H.spine.rotation.y=twist;H.spine.rotation.x=lean!==null?lean:run?.2:H.guard>0?.12:.04*amp+(amp<.05?Math.sin(t*2)*.012:0);
  H.hips.position.y=.95+Math.abs(c)*.045*amp-(run?.04:0)-hipDrop-(H.guard>0&&amp<.2?.05:0);
  H.head.rotation.x=0;H.head.rotation.y=0;
  // natural motion: hip sway and counter-rotating shoulders, feet that roll heel-to-toe, wrists, breathing and weight shift when idle
  if(H.anL){const sp=amp*(run?1.15:1);H.hips.rotation.y=s*.11*sp;H.hips.rotation.z=c*.035*sp;H.spine.rotation.y+=-s*.17*sp;H.head.rotation.y=s*.08*sp;
    const footL=-(H.legL.rotation.x+H.knL.rotation.x),footR=-(H.legR.rotation.x+H.knR.rotation.x);
    H.anL.rotation.x=footL*.85+(H.legL.rotation.x<-.15?.35*amp:0);H.anR.rotation.x=footR*.85+(H.legR.rotation.x<-.15?.35*amp:0);
    if(run&&!(H.aim>0)&&!(H.punchT>0)&&!(H.guard>0)&&!(H.block>0)){H.elL.rotation.x=Math.min(H.elL.rotation.x,-1.45);H.elR.rotation.x=Math.min(H.elR.rotation.x,-1.45);H.knL.rotation.x+=Math.max(0,-s)*.35;H.knR.rotation.x+=Math.max(0,s)*.35;}
    H.wrL.rotation.x=-.12-Math.max(0,-s)*.2*amp;H.wrR.rotation.x=-.12-Math.max(0,s)*.2*amp;
    if(amp<.05&&!(H.guard>0)&&!(H.aim>0)){const b=Math.sin(t*1.6+H.ph);H.spine.scale.y=1+b*.008;H.hips.rotation.z=Math.sin(t*.45+H.ph)*.025;H.head.rotation.y=Math.sin(t*.37+H.ph*2)*.18;H.head.rotation.x=Math.sin(t*.29+H.ph)*.05;H.armL.rotation.z=-.07-b*.012;H.armR.rotation.z=.07+b*.012;}
    else{H.spine.scale.y=1;H.armL.rotation.z=-.07;H.armR.rotation.z=.07;}}
  if(H.hitT>0){H.hitT-=dt;const k=Math.min(1,H.hitT*4);H.spine.rotation.x=-.42*k;H.spine.rotation.y+=(H.hitSide||1)*.35*k;H.head.rotation.x=-.35*k;H.head.rotation.y=(H.hitSide||1)*.4*k;}
}

/* ---------- cars ---------- */
const CAR_T={
  sedan:{hl:.72,tl:.82,w:1.86,wr:.36,wz:1.42,yb:.32,len:4.6,lower:[[-2.25,.32],[-2.33,.58],[-2.28,.86],[-2.02,.98],[-1.45,1.0],[1.05,1.0],[2.02,.9],[2.3,.76],[2.34,.5],[2.24,.32]],cabin:[[-1.47,.97],[-.98,1.42],[.36,1.44],[1.08,.97]],roof:[-.98,.36,1.43],max:40,acc:12,brk:30,grip:7,mass:1.3},
  sports:{hl:.56,tl:.66,w:1.92,wr:.35,wz:1.38,yb:.27,len:4.45,lower:[[-2.15,.27],[-2.22,.55],[-2.1,.8],[-1.35,.86],[.95,.84],[2.0,.66],[2.24,.5],[2.22,.33],[2.12,.27]],cabin:[[-1.35,.84],[-.72,1.18],[.18,1.2],[.98,.84]],roof:[-.72,.18,1.19],max:52,acc:19,brk:34,grip:8.6,mass:1.15},
  suv:{hl:.92,tl:1.0,w:2.0,wr:.44,wz:1.5,yb:.45,len:4.8,lower:[[-2.35,.45],[-2.42,.8],[-2.4,1.12],[1.35,1.14],[2.2,1.06],[2.4,.88],[2.42,.55],[2.3,.45]],cabin:[[-2.3,1.12],[-2.2,1.82],[.82,1.84],[1.4,1.13]],roof:[-2.2,.82,1.83],max:37,acc:10.5,brk:28,grip:6.3,mass:1.8}};
CAR_T.taxi=Object.assign({},CAR_T.sedan,{max:39});CAR_T.police=Object.assign({},CAR_T.sedan,{max:47,acc:16,grip:7.7,mass:1.45});
CAR_T.super={hl:.5,tl:.6,w:2.02,wr:.36,wz:1.45,yb:.25,len:4.6,lower:[[-2.3,.25],[-2.38,.5],[-2.25,.74],[-1.3,.8],[1.0,.78],[2.1,.55],[2.35,.42],[2.32,.28],[2.2,.25]],cabin:[[-1.4,.78],[-.6,1.12],[.3,1.13],[1.1,.78]],roof:[-.6,.3,1.12],max:62,acc:24,brk:38,grip:9.5,mass:1.2};
CAR_T.bike={wr:.3,wz:.66,w:.7,len:1.9,max:36,acc:17,brk:26,grip:9,mass:.45,cr:.55,co:.45,bike:true};
Object.assign(CAR_T,{
  hatch:{hl:.7,tl:.85,w:1.76,wr:.32,wz:1.22,yb:.3,len:3.95,lower:[[-1.92,.3],[-1.98,.6],[-1.95,.95],[-1.85,1.0],[.85,.98],[1.75,.85],[1.98,.7],[2.0,.45],[1.9,.3]],cabin:[[-1.9,.97],[-1.78,1.48],[.2,1.5],[.9,.97]],roof:[-1.75,.2,1.49],max:36,acc:11.5,brk:30,grip:7.4,mass:1.0,co:1.05,cr:1.05},
  coupe:{hl:.62,tl:.72,w:1.9,wr:.35,wz:1.4,yb:.3,len:4.5,lower:[[-2.2,.3],[-2.26,.6],[-2.15,.86],[-1.6,.9],[1.0,.88],[2.05,.74],[2.28,.55],[2.25,.32],[2.15,.3]],cabin:[[-1.6,.88],[-.85,1.28],[.15,1.3],[1.02,.88]],roof:[-.85,.15,1.29],max:47,acc:16,brk:32,grip:8,mass:1.2},
  muscle:{hl:.72,tl:.82,w:1.98,wr:.38,wz:1.55,yb:.33,len:4.95,lower:[[-2.4,.33],[-2.46,.62],[-2.4,.92],[-1.9,.96],[1.25,.98],[2.3,.92],[2.47,.78],[2.47,.48],[2.38,.33]],cabin:[[-1.85,.95],[-1.1,1.3],[.15,1.32],[1.05,.96]],roof:[-1.1,.15,1.31],max:50,acc:20,brk:30,grip:6.8,mass:1.5,co:1.4},
  pickup:{hl:.98,tl:1.0,w:2.02,wr:.44,wz:1.75,yb:.5,len:5.3,lower:[[-2.6,.5],[-2.66,.8],[-2.64,1.22],[1.0,1.2],[2.35,1.12],[2.6,.95],[2.62,.6],[2.5,.5]],cabin:[[-.75,1.18],[-.62,1.9],[.55,1.92],[1.15,1.18]],roof:[-.62,.55,1.91],max:38,acc:11,brk:27,grip:6,mass:2.0,co:1.6,cr:1.2},
  van:{hl:.9,tl:.9,w:2.0,wr:.38,wz:1.7,yb:.42,len:5.2,lower:[[-2.6,.42],[-2.62,.8],[-2.62,2.42],[.35,2.42],[.35,1.18],[1.6,1.14],[2.45,1.0],[2.6,.85],[2.6,.5],[2.5,.42]],cabin:[[.3,1.16],[.3,2.4],[.75,2.4],[1.65,1.16]],roof:[.3,.75,2.41],hip:.98,max:32,acc:8.5,brk:24,grip:5.8,mass:2.4,co:1.6,cr:1.2},
  minivan:{hl:.85,tl:1.0,w:1.95,wr:.37,wz:1.5,yb:.38,len:4.95,lower:[[-2.42,.38],[-2.48,.75],[-2.45,1.05],[1.3,1.02],[2.2,.9],[2.45,.72],[2.45,.48],[2.35,.38]],cabin:[[-2.4,1.03],[-2.3,1.82],[.55,1.84],[1.4,1.02]],roof:[-2.3,.55,1.83],max:36,acc:10,brk:27,grip:6.4,mass:1.7,co:1.4},
  jeep:{hl:1.12,tl:1.15,w:2.0,wr:.5,wz:1.38,yb:.62,len:4.45,lower:[[-2.15,.62],[-2.2,.9],[-2.2,1.35],[1.0,1.35],[2.12,1.3],[2.22,1.1],[2.22,.75],[2.1,.62]],cabin:[[-2.1,1.33],[-2.05,2.12],[.4,2.12],[.95,1.33]],roof:[-2.05,.4,2.11],max:39,acc:12.5,brk:27,grip:6.8,mass:1.9,co:1.2,cr:1.2},
  limo:{hl:.72,tl:.82,w:1.95,wr:.37,wz:2.55,yb:.32,len:7.2,lower:[[-3.55,.32],[-3.62,.6],[-3.58,.92],[-3.2,.98],[2.3,.98],[3.25,.88],[3.55,.74],[3.6,.48],[3.5,.32]],cabin:[[-3.1,.96],[-2.6,1.42],[1.6,1.44],[2.35,.96]],roof:[-2.6,1.6,1.43],max:38,acc:9,brk:26,grip:6,mass:2.2,co:2.4,cr:1.12,offs:[2.4,0,-2.4]},
  legend:{hl:.42,tl:.58,w:2.12,wr:.37,wz:1.52,yb:.2,len:4.78,lower:[[-2.3,.2],[-2.4,.5],[-2.26,.74],[-1.15,.8],[.9,.64],[2.12,.4],[2.45,.28],[2.4,.21],[2.26,.2]],cabin:[[-1.25,.76],[-.38,1.03],[.18,1.03],[1.12,.64]],roof:[-.38,.18,1.02],hip:.19,max:94,acc:42,brk:50,grip:12.5,mass:1.1},
  hyper:{hl:.45,tl:.62,w:2.05,wr:.36,wz:1.5,yb:.22,len:4.7,lower:[[-2.35,.22],[-2.42,.55],[-2.3,.78],[-1.2,.84],[1.0,.72],[2.15,.48],[2.4,.36],[2.36,.24],[2.25,.22]],cabin:[[-1.3,.8],[-.45,1.08],[.25,1.08],[1.05,.74]],roof:[-.45,.25,1.07],hip:.2,max:74,acc:30,brk:42,grip:10.5,mass:1.15},
  bus:{hl:.75,tl:.9,w:2.5,wr:.52,wz:3.4,yb:.48,len:11.1,lower:[[-5.5,.48],[-5.56,.9],[-5.56,1.25],[5.42,1.25],[5.56,1.1],[5.56,.55],[5.45,.48]],cabin:[[-5.5,1.23],[-5.5,2.72],[5.5,2.72],[5.56,1.23]],roof:[-5.5,5.5,2.76],hip:1.05,seatZ:4.5,max:27,acc:6,brk:20,grip:5,mass:6,co:3.9,cr:1.4,offs:[3.9,1.3,-1.3,-3.9]}});
CAR_T.ambulance=Object.assign({},CAR_T.van,{max:40,acc:13});
const CAR_BODY={sedan:'sedan',sports:'sports',suv:'suv',taxi:'sedan',police:'sedan',super:'super',bike:'bike',hatch:'hatch',coupe:'coupe',muscle:'muscle',pickup:'pickup',van:'van',minivan:'minivan',jeep:'jeep',limo:'limo',hyper:'hyper',bus:'bus',legend:'legend',ambulance:'van'};

/* ---------- premium cars: ten bodies that only exist in Nexus Motors and your garage, never in traffic.
   top = hard top speed in m/s (300 km/h), max a bit above so the car actually reaches it ---------- */
const PTOP=300/3.6;
Object.assign(CAR_T,{
  p_aero:{hl:.4,tl:.62,w:2.12,wr:.37,wz:1.58,yb:.2,len:4.95,lower:[[-2.45,.2],[-2.53,.56],[-2.42,.84],[-1.6,.88],[-.9,.86],[.7,.66],[1.9,.42],[2.46,.27],[2.43,.2]],cabin:[[-1.2,.86],[-.5,1.08],[.1,1.08],[.95,.63]],roof:[-.5,.1,1.07],hip:.19,acc:40,brk:50,grip:11.5,mass:1.15},
  p_volt:{hl:.7,tl:.8,w:1.96,wr:.36,wz:1.45,yb:.28,len:4.72,lower:[[-2.3,.28],[-2.37,.6],[-2.29,.88],[-1.8,.92],[1.2,.9],[2.15,.72],[2.37,.5],[2.3,.3],[2.2,.28]],cabin:[[-1.9,.92],[-.6,1.4],[.5,1.42],[1.25,.9]],roof:[-.6,.5,1.41],acc:36,brk:44,grip:10,mass:1.4},
  p_titan:{hl:.98,tl:1.05,w:2.1,wr:.46,wz:1.62,yb:.5,len:5.12,lower:[[-2.5,.5],[-2.57,.85],[-2.55,1.2],[1.4,1.22],[2.35,1.15],[2.56,.95],[2.57,.6],[2.45,.5]],cabin:[[-2.48,1.2],[-2.42,1.98],[1.0,2.0],[1.5,1.21]],roof:[-2.42,1.0,1.99],acc:28,brk:38,grip:8.4,mass:2.0,co:1.45,cr:1.2},
  p_raptor:{hl:1.2,tl:1.2,w:2.2,wr:.55,wz:1.8,yb:.7,len:5.5,lower:[[-2.75,.7],[-2.8,1.0],[-2.78,1.4],[1.1,1.4],[2.45,1.32],[2.72,1.15],[2.75,.82],[2.62,.7]],cabin:[[-.8,1.38],[-.65,2.15],[.6,2.17],[1.25,1.39]],roof:[-.65,.6,2.16],acc:27,brk:36,grip:8,mass:2.3,co:1.65,cr:1.25},
  p_classic:{hl:.72,tl:.78,w:1.9,wr:.38,wz:1.5,yb:.3,len:4.62,lower:[[-2.25,.3],[-2.32,.62],[-2.2,.88],[-1.5,.9],[1.3,.9],[2.2,.8],[2.33,.55],[2.25,.32],[2.15,.3]],cabin:[[-1.35,.89],[-1.08,1.2],[-.45,1.22],[-.1,.89]],roof:[-1.08,-.45,1.21],acc:30,brk:40,grip:9,mass:1.3},
  p_shark:{hl:.56,tl:.68,w:1.98,wr:.36,wz:1.5,yb:.26,len:4.82,lower:[[-2.38,.26],[-2.44,.58],[-2.4,.84],[-2.1,.86],[1.1,.84],[2.15,.62],[2.42,.45],[2.38,.28],[2.28,.26]],cabin:[[-2.25,.85],[-2.0,1.22],[.2,1.26],[1.05,.84]],roof:[-2.0,.2,1.25],acc:34,brk:44,grip:10,mass:1.3},
  p_neon:{hl:.8,tl:.95,w:2.05,wr:.4,wz:1.6,yb:.35,len:5.0,lower:[[-2.5,.35],[-2.5,1.0],[-2.0,1.05],[2.1,.95],[2.5,.8],[2.5,.4],[2.42,.35]],cabin:[[-2.0,1.04],[-.2,1.75],[.3,1.75],[1.9,.96]],roof:[-.2,.3,1.74],seatZ:.15,acc:33,brk:42,grip:9.2,mass:1.6,co:1.45},
  p_royal:{hl:.78,tl:.86,w:2.0,wr:.4,wz:1.75,yb:.34,len:5.46,lower:[[-2.65,.34],[-2.72,.62],[-2.66,.95],[-2.2,1.02],[1.55,1.04],[2.5,.95],[2.72,.8],[2.74,.5],[2.62,.34]],cabin:[[-1.95,1.0],[-1.35,1.5],[.55,1.52],[1.4,1.03]],roof:[-1.35,.55,1.51],acc:30,brk:40,grip:8.8,mass:1.7,co:1.55},
  p_drift:{hl:.56,tl:.7,w:1.98,wr:.34,wz:1.3,yb:.24,len:4.24,lower:[[-2.05,.24],[-2.12,.55],[-2.05,.82],[-1.55,.86],[.9,.84],[1.9,.66],[2.12,.48],[2.08,.27],[1.98,.24]],cabin:[[-1.55,.85],[-.9,1.22],[.15,1.24],[.95,.84]],roof:[-.9,.15,1.23],acc:36,brk:46,grip:10.5,mass:1.1},
  p_storm:{hl:.78,tl:.92,w:1.86,wr:.38,wz:1.3,yb:.42,len:4.1,lower:[[-1.98,.42],[-2.04,.72],[-2.0,1.02],[-1.9,1.06],[.85,1.04],[1.8,.92],[2.04,.75],[2.04,.5],[1.94,.42]],cabin:[[-1.95,1.04],[-1.8,1.56],[.2,1.58],[.92,1.04]],roof:[-1.8,.2,1.57],acc:35,brk:44,grip:10.2,mass:1.15,co:1.05,cr:1.1}});
/* name, price, accent colour (light bars, underglow, rim rings, stripes) and the paint colours it ships in */
const PREM={
  p_drift:{n:['Nexus Drift RS','Nexus Drift RS'],p:15000,ac:'#ff2bd6',cols:['#f4f4f2','#111418','#ffd166']},
  p_storm:{n:['Storm Rally','Storm Rally'],p:20000,ac:'#ffb703',cols:['#1d4ed8','#f4f4f2','#c1121f']},
  p_shark:{n:['Shark GT Wagon','Shark GT Wagon'],p:28000,ac:'#38bdf8',cols:['#334155','#0f766e','#f4f4f2']},
  p_classic:{n:['Classic Roadster 1962','Classic Roadster 1962'],p:32000,ac:'#e9c46a',cols:['#9b1c1c','#0b3d2e','#f3ead3']},
  p_volt:{n:['Volt EV Lumen','Volt EV Lumen'],p:38000,ac:'#22d3ee',cols:['#e5e7eb','#0b1220','#64748b']},
  p_royal:{n:['Royal Sovereign','Royal Sovereign'],p:45000,ac:'#d4a017',cols:['#0b0c10','#3b0a1e','#e5e7eb']},
  p_titan:{n:['Titan Grand SUV','Titan Grand SUV'],p:50000,ac:'#f8fafc',cols:['#111418','#475569','#7c2d12']},
  p_raptor:{n:['Raptor Trophy Truck','Raptor Trophy Truck'],p:55000,ac:'#f97316',cols:['#f4f4f2','#1f2937','#365314']},
  p_neon:{n:['Neon Wedge','Neon Wedge'],p:70000,ac:'#c026d3',cols:['#9ca3af','#0b0c10','#e5e7eb']},
  p_aero:{n:['Aero Hyper One','Aero Hyper One'],p:90000,ac:'#c1f354',cols:['#c1f354','#111418','#ff4d00']}};
/* top speed climbs with the price: the cheapest 200 km/h, the most expensive 350 km/h */
const PKMH={p_drift:200,p_storm:215,p_shark:230,p_classic:245,p_volt:260,p_royal:275,p_titan:290,p_raptor:305,p_neon:325,p_aero:350};
for(const k in PREM){PREM[k].kmh=PKMH[k];CAR_T[k].top=PKMH[k]/3.6;CAR_T[k].max=CAR_T[k].top*1.08;CAR_T[k].acc=Math.max(CAR_T[k].acc,CAR_T[k].top*.42);CAR_BODY[k]=k;}
CAR_T.legend.top=500/3.6;CAR_T.legend.max=500/3.6*1.08;CAR_T.legend.acc=60;CAR_T.legend.brk=64;CAR_T.legend.grip=13;
const isPrem=t=>!!PREM[t];
const CARC=['#c0392b','#f4f4f2','#1d3557','#2a9d8f','#e9c46a','#111418','#8d99ae','#6c757d','#3a86ff','#ff8fab','#7b2cbf','#e76f51','#264653','#d4d8dd','#ffb703'];
const CG={};
/* ---------- car bodies: lofted from the side profile, with rounded plan view, tumblehome and real cross-sections ---------- */
function carLoft(poly,hw0,opt){// poly: side-view points [z,y]; returns indexed geometry + sampler
  const P=poly;const zs=P.map(p=>p[0]),zmin=Math.min(...zs),zmax=Math.max(...zs),zc=(zmin+zmax)/2,hl=(zmax-zmin)/2;
  const span=z=>{let lo=1e9,hi=-1e9;for(let k=0;k<P.length;k++){const a=P[k],b=P[(k+1)%P.length];const z0=Math.min(a[0],b[0]),z1=Math.max(a[0],b[0]);if(z<z0-1e-6||z>z1+1e-6)continue;
      if(Math.abs(b[0]-a[0])<1e-6){lo=Math.min(lo,a[1],b[1]);hi=Math.max(hi,a[1],b[1]);continue;}const t=(z-a[0])/(b[0]-a[0]),y=a[1]+(b[1]-a[1])*t;lo=Math.min(lo,y);hi=Math.max(hi,y);}return[lo,hi];};
  const hwAt=z=>{const e=clamp((Math.abs((z-zc)/hl)-(opt.endStart||.68))/(1-(opt.endStart||.68)),0,1);return hw0*(1-(opt.endPinch||.13)*e*e);};
  const nT=opt.nTop||5,nB=opt.nBot||6,tum=opt.tum||.06,tf=opt.tumFrom==null?.5:opt.tumFrom,M=opt.ring||24,bul=opt.bulge||0;
  const tumF=yRel=>1-tum*clamp((yRel-tf)/(1-tf),0,1);
  // unit ring: x factor and relative height for each of the M+1 points
  const RX=[],RY=[];for(let k=0;k<=M;k++){const th=k/M*Math.PI*2,c=Math.cos(th),s=Math.sin(th),nn=s>=0?nT:nB;const sy=Math.sign(s)*Math.pow(Math.abs(s),2/nn),sx=Math.sign(c)*Math.pow(Math.abs(c),2/nn);RY.push((sy+1)/2);RX.push(sx);}
  const xAt=(yRel,hw)=>{const up=yRel>=.5,nn=up?nT:nB,v=Math.abs(2*yRel-1);const sx=Math.pow(Math.max(0,1-Math.pow(v,nn)),1/nn);return hw*sx*tumF(yRel)*(1+bul*Math.sin(Math.PI*clamp(yRel,0,1)));};
  // slice positions: dense, plus both sides of every profile vertex
  let sl=[];const NS=opt.slices||44;for(let i=0;i<=NS;i++){const u=i/NS;sl.push(zmin+(zmax-zmin)*(.5-.5*Math.cos(Math.PI*u)));}
  for(const z of zs){sl.push(z-.004,z+.004);}sl=sl.map(z=>clamp(z,zmin+.002,zmax-.002)).sort((a,b)=>a-b).filter((z,i,a)=>!i||z-a[i-1]>.0015);
  const pos=[],uv=[],ring=[];
  for(const z of sl){const[lo,hi]=span(z);const h=Math.max(.002,hi-lo),hw=hwAt(z);const r=[];
    for(let k=0;k<=M;k++){const yRel=RY[k];const x=hw*RX[k]*tumF(yRel)*(1+bul*Math.sin(Math.PI*yRel));r.push(pos.length/3);pos.push(x,lo+h*yRel,z);uv.push(0,0);}
    ring.push({z,lo,hi,r});}
  const quads=[];// [a,b,c,d,meta]
  for(let i=0;i<ring.length-1;i++){const A=ring[i],B=ring[i+1];for(let k=0;k<M;k++){const q=[A.r[k],B.r[k],B.r[k+1],A.r[k+1]];quads.push(q);}}
  // caps
  const caps=[];for(const[R,dir]of[[ring[0],-1],[ring[ring.length-1],1]]){const ci=pos.length/3;pos.push(0,(R.lo+R.hi)/2,R.z);uv.push(0,0);for(let k=0;k<M;k++)caps.push(dir>0?[ci,R.r[k],R.r[k+1]]:[ci,R.r[k+1],R.r[k]]);}
  return{pos,uv,quads,caps,ring,M,span,hwAt,xAt,zmin,zmax,RY};}
function loftGeo(L,filter){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(L.pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(L.uv,2));
  const id=[];L.quads.forEach((q,i)=>{if(filter&&!filter(q,i))return;id.push(q[0],q[3],q[2],q[0],q[2],q[1]);});if(!filter||filter('cap'))for(const c of L.caps)id.push(c[0],c[1],c[2]);
  g.setIndex(id);g.computeVertexNormals();return g;}
function carGeos(b){if(CG[b])return CG[b];const s=CAR_T[b];
  const sh=new T.Shape();const L=s.lower;sh.moveTo(L[0][0],L[0][1]);for(let k=1;k<L.length;k++)sh.lineTo(L[k][0],L[k][1]);
  const R=s.wr+.07,ph=Math.asin(clamp((s.yb-s.wr)/R,-1,1));
  sh.lineTo(s.wz+R*Math.cos(ph),s.yb);sh.absarc(s.wz,s.wr,R,ph,Math.PI-ph,false);sh.lineTo(-s.wz+R*Math.cos(ph),s.yb);sh.absarc(-s.wz,s.wr,R,ph,Math.PI-ph,false);sh.lineTo(L[0][0],L[0][1]);
  const poly=sh.getPoints(14).map(p=>[p.x,p.y]);
  const tall=b==='van'||b==='bus';
  const BL=carLoft(poly,s.w/2,{nTop:tall?8:5,nBot:tall?10:6,tum:tall?.03:.07,bulge:.02,endPinch:tall?.05:.15,endStart:tall?.85:.62,slices:tall?40:52});
  const cabPoly=s.cabin.map(p=>[p[0],p[1]]);
  const shoulder=BL.xAt(.94,s.w/2);const CL=carLoft(cabPoly,tall?s.w/2-.03:shoulder,{nTop:tall?9:3.2,nBot:16,tum:tall?.04:.26,tumFrom:0,endPinch:tall?.03:.12,endStart:.5,slices:tall?30:36});
  // split the greenhouse: roof skin and B-pillars are paint, the rest is glass
  const r0=s.roof[0],r1=s.roof[1],bp=(r0+r1)/2-.15,M=CL.M;
  const isPaint=(q,i)=>{const ri=Math.floor(i/M),k=i%M,A=CL.ring[ri],B=CL.ring[ri+1];const zA=A.z,zB=B.z;const yRel=(CL.RY[k]+CL.RY[k+1])/2;
    const inRoof=zA>=r0-.05&&zB<=r1+.05;if(inRoof&&yRel>(tall?.97:.86))return true;if(!tall&&zA>=bp-.06&&zB<=bp+.06&&yRel<.9)return true;return false;};
  const glass=loftGeo(CL,(q,i)=>q==='cap'?true:!isPaint(q,i)),roof=loftGeo(CL,(q,i)=>q==='cap'?false:isPaint(q,i));
  roof.scale(1.004,1.004,1);
  // tyre: rounded sidewalls; rim: dark barrel, 5 silver spokes, lip ring and hub, brake disc
  const wr=s.wr,tp=[[wr*.64,-.13],[wr*.9,-.134],[wr*.97,-.118],[wr,-.08],[wr*1.005,0],[wr,.08],[wr*.97,.118],[wr*.9,.134],[wr*.64,.13]].map(p=>new T.Vector2(p[0],p[1]));
  const tire=new T.LatheGeometry(tp,26).rotateZ(Math.PI/2);
  const rimParts=[{geo:new T.CylinderGeometry(wr*.64,wr*.64,.22,22).rotateZ(Math.PI/2),color:'#24272b'},{geo:new T.CylinderGeometry(wr*.46,wr*.46,.235,20).rotateZ(Math.PI/2),color:'#3a3d42'}];
  for(const sx of[-1,1]){rimParts.push({geo:new T.TorusGeometry(wr*.62,.016,6,26).rotateY(Math.PI/2),pos:[sx*.112,0,0],color:'#d8dde2'},{geo:new T.CylinderGeometry(wr*.13,wr*.13,.02,10).rotateZ(Math.PI/2),pos:[sx*.118,0,0],color:'#c4c9cf'});
    rimParts.push({geo:new T.CylinderGeometry(wr*.4,wr*.4,.012,20).rotateZ(Math.PI/2),pos:[sx*.1,0,0],color:'#7b8087'});
    for(let k=0;k<10;k++){const a=k/10*Math.PI*2+(k%2?.13:-.13),sp=new T.BoxGeometry(.016,wr*.5,.04).translate(0,wr*.34,0).rotateX(a);rimParts.push({geo:sp,pos:[sx*.114,0,0],color:'#d6dbe0'});}}
  return CG[b]={BL,CL,lower:loftGeo(BL),cabin:glass,roof,tire,rimParts};}
const lightBox=new T.BoxGeometry(.36,.12,.06),grille=new T.BoxGeometry(1,.16,.08),plate=new T.BoxGeometry(.42,.13,.03),mirror=new T.BoxGeometry(.18,.1,.12),barG=new T.BoxGeometry(.5,.12,.28);
const BAR={r:new T.MeshStandardMaterial({color:0x220000,emissive:lin('#ff1a2a'),emissiveIntensity:3}),b:new T.MeshStandardMaterial({color:0x000022,emissive:lin('#1a5bff'),emissiveIntensity:3})};
const copText=textTex('CẢNH SÁT',{fg:'#1b2a55',size:70,bg:'rgba(0,0,0,0)'}),taxiText=textTex('TAXI',{fg:'#111',size:90,bg:'#f5c518',w:256,h:128});
const DETAILM=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),WHEELM=new T.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.4});
const TRIMM=hdrReg(new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.75}));
const CM={};
function carMeshes(b){if(CM[b])return CM[b];const s=CAR_T[b],cg=carGeos(b),BL=cg.BL,tall=b==='van'||b==='bus';
  const fz=BL.zmax+.012,rz=BL.zmin-.012,belt=s.cabin[0][1];
  // side x of the body surface at height y, slice z
  const sideX=(z,y)=>{const[lo,hi]=BL.span(z);const yRel=clamp((y-lo)/Math.max(.01,hi-lo),0,1);return BL.xAt(yRel,BL.hwAt(z));};
  const mz=s.cabin[3][0]-.15,mx=sideX(mz,belt)+.06;
  const paint=buildVC([{geo:cg.lower},{geo:cg.roof},{geo:mirror,pos:[-mx,belt+.08,mz]},{geo:mirror,pos:[mx,belt+.08,mz]}]);
  const det=[],trim=[],add=(g,p,c,a)=>(a||det).push({geo:g,pos:p,color:c});
  const fy=(z)=>BL.span(z),fw=BL.hwAt(BL.zmax-.01),rw=BL.hwAt(BL.zmin+.01);
  for(const x of[-1,1]){// lamps: lens + bright core, indicators
    add(new T.BoxGeometry(.42,.13,.05),[x*(fw-.3),s.hl,fz],'#c9d2dc',trim);add(new T.BoxGeometry(.26,.07,.03),[x*(fw-.3),s.hl,fz+.02],'#fffaf0');add(new T.BoxGeometry(.1,.05,.03),[x*(fw-.08),s.hl-.02,fz+.015],'#ffa526');
    add(new T.BoxGeometry(.44,.14,.05),[x*(rw-.3),s.tl,rz],'#6a0a0a',trim);add(new T.BoxGeometry(.32,.07,.03),[x*(rw-.3),s.tl,rz-.02],'#ff1e1e');add(new T.BoxGeometry(.1,.06,.03),[x*(rw-.06),s.tl,rz-.02],'#ffb020');
    // side: chrome belt strip, dark skirt, door handles, door seams, mirrors' glass
    if(!tall){const z0=s.cabin[0][0]+.1,z1=s.cabin[3][0]-.1,zm=(z0+z1)/2;add(new T.BoxGeometry(.012,.025,z1-z0),[x*(sideX(zm,belt-.03)+.004),belt-.03,zm],'#cfd5dc',trim);
      for(const hz of[zm+.35,zm-.75])add(new T.BoxGeometry(.02,.035,.17),[x*(sideX(hz,belt-.16)+.01),belt-.16,hz],'#c0c6cc',trim);
      for(const dz of[zm+.95,zm-.15,zm-1.15])if(dz>s.lower[0][0]+.6&&dz<BL.zmax-.6)add(new T.BoxGeometry(.008,(belt-s.yb)*.82,.012),[x*(sideX(dz,(belt+s.yb)/2)+.003),(belt+s.yb)/2+.02,dz],'#1a1b1e');}
    add(new T.BoxGeometry(.03,.12,s.wz*2-(s.wr+.07)*2-.1),[x*(sideX(0,s.yb+.07)-.01),s.yb+.06,0],'#141518');
  }
  // front: grille with chrome surround, lower intake, plate; rear: plate, diffuser, exhaust
  add(new T.BoxGeometry(Math.min(1.1,fw*1.1),.2,.04),[0,s.hl-.04,fz],'#c4cad1',trim);add(new T.BoxGeometry(Math.min(1.0,fw),.15,.05),[0,s.hl-.04,fz+.01],'#0b0c0e');
  add(new T.BoxGeometry(fw*1.3,.12,.04),[0,s.yb+.14,fz-.01],'#0f1012');add(new T.BoxGeometry(.5,.13,.02),[0,s.yb+.32,fz+.012],'#f0f0ec');
  add(new T.BoxGeometry(.5,.13,.02),[0,s.tl-.27,rz-.012],'#f0f0ec');add(new T.BoxGeometry(rw*1.4,.1,.04),[0,s.yb+.1,rz+.01],'#121315');
  add(new T.CylinderGeometry(.045,.045,.16,10).rotateX(Math.PI/2),[-rw*.55,s.yb+.08,rz-.05],'#9aa0a6',trim);
  // dark wheel housings so you cannot see through the arches
  for(const z of[s.wz,-s.wz])add(new T.BoxGeometry(s.w-.62,s.wr*1.5,(s.wr+.07)*2-.05),[0,s.wr+.05,z],'#0a0a0b');
  // lighting details: LED daytime strips over the headlights, projector lenses, a light bar across the tail on sporty cars
  const sporty=['sports','super','hyper','legend','coupe','muscle'].includes(b),exotic=['super','hyper','legend'].includes(b);
  for(const x of[-1,1]){add(new T.BoxGeometry(.38,.018,.02),[x*(fw-.3),s.hl+.078,fz+.028],'#eaf6ff');
    for(const o of[-.09,.09])add(new T.CylinderGeometry(.04,.04,.02,12).rotateX(Math.PI/2),[x*(fw-.3)+o,s.hl,fz+.035],'#fffdf4');}
  if(sporty){add(new T.BoxGeometry(rw*1.5,.022,.02),[0,s.tl+.06,rz-.035],'#ff2424');
    // body kit: front splitter, side skirts, diffuser fins, exhaust tips
    add(new T.BoxGeometry(fw*1.7,.03,.2),[0,s.yb+.03,fz-.02],'#121315',trim);
    for(const x of[-1,1])add(new T.BoxGeometry(.06,.07,Math.max(.6,s.wz*2-(s.wr+.1)*2)),[x*(sideX(0,s.yb+.05)+.02),s.yb+.035,0],'#121315',trim);
    for(let k=-2;k<=2;k++)add(new T.BoxGeometry(.02,.1,.2),[k*rw*.28,s.yb+.06,rz+.05],'#0c0c0d');
    const pipes=exotic?[-.3,-.18,.18,.3]:b==='muscle'?[-.55,.55]:[-.22,.22];for(const px of pipes)add(new T.CylinderGeometry(.05,.055,.18,14).rotateX(Math.PI/2),[px*rw,s.yb+.1,rz-.06],'#b9bec4',trim);
    // rear wing on the fast ones, hood vents on exotics
    if(exotic||b==='sports'){const wz=rz+.32,top=BL.span(wz)[1];for(const x of[-1,1])add(new T.BoxGeometry(.035,.2,.1),[x*rw*.55,top+.09,wz],'#151618',trim);
      add(new T.BoxGeometry(rw*1.75,.035,.34),[0,top+.2,wz-.02],'#17181b',trim);for(const x of[-1,1])add(new T.BoxGeometry(.03,.12,.38),[x*rw*.875,top+.19,wz-.02],'#17181b',trim);}
    if(exotic){const vz=BL.zmax-.75,top=BL.span(vz)[1];for(const x of[-1,1])for(let k=0;k<4;k++)add(new T.BoxGeometry(.2,.012,.025),[x*fw*.35,top+.004,vz+k*.06],'#0a0a0b');}}
  const wheel=buildVC([{geo:cg.tire,color:'#121314'}].concat(cg.rimParts));
  return CM[b]={paint,glass:cg.cabin,detail:buildVC(det),trim:trim.length?buildVC(trim):null,wheel,fz,rz};}
/* driver-side front door (local +x) that can swing open, the dark opening behind it, and a seated driver */
const DG={},ARMG=new T.BoxGeometry(.1,.1,.46).translate(0,0,.21).rotateX(.42),WHEELG=new T.TorusGeometry(.17,.025,6,18),HOLEM=new T.MeshBasicMaterial({color:'#121418'});
function doorGeo(b){if(DG[b])return DG[b];const s=CAR_T[b],R=s.wr+.07,belt=s.cabin[0][1];
  const z1=Math.min(s.cabin[3][0]-.05,s.wz-R-.05),z0=z1-1.15,yb=s.yb+.1,L=z1-z0,hh=belt+.01-yb;
  const panel=new T.BoxGeometry(.05,hh,L);panel.translate(.033,yb+hh/2,-L/2);
  const gz0=Math.max(z0+.08,s.roof[0]),gz1=Math.min(z1-.12,s.roof[1]),gh=s.roof[2]-.1-(belt+.02);
  const glass=new T.BoxGeometry(.03,gh,Math.max(.2,gz1-gz0));glass.translate(.03,belt+.02+gh/2,(gz0+gz1)/2-z1);
  const det=buildVC([{geo:new T.BoxGeometry(.03,.04,.16),color:'#1a1c20',pos:[.072,belt-.12,-L+.28]},{geo:new T.BoxGeometry(.012,hh,.012),color:'#0c0d10',pos:[.058,yb+hh/2,-L]}]);
  const hole=new T.PlaneGeometry(L-.04,hh-.04).rotateY(Math.PI/2);hole.translate(0,yb+hh/2,(z0+z1)/2);
  const sc=.85,hip=s.hip!=null?s.hip:s.roof[2]-1.04*sc-.06,sz=s.seatZ!=null?s.seatZ:s.cabin[3][0]-.98,sx=s.w/2-.52;
  return DG[b]={panel,glass,det,hole,z0,z1,zc:(z0+z1)/2,seat:{x:sx,z:sz,hip,sc}};}
function bustGeo(b,o){const S=doorGeo(b).seat,sc=S.sc,x=S.x,z=S.z,y=S.hip;
  return buildVC([{geo:HG.torso,color:o.shirt,pos:[x,y+.32*sc,z],scale:[sc*(o.female?.9:1),sc,.66*sc]},{geo:HG.neck,color:o.skin,pos:[x,y+.66*sc,z]},
    {geo:HG.head,color:o.skin,pos:[x,y+.88*sc,z],scale:[sc,1.12*sc,1.05*sc]},{geo:HG.hair,color:o.hair,pos:[x,y+.9*sc,z],scale:[1.03*sc,1.04*sc,1.1*sc]},
    {geo:ARMG,color:o.sleeve===false?o.skin:o.shirt,pos:[x-.2*sc,y+.56*sc,z]},{geo:ARMG,color:o.sleeve===false?o.skin:o.shirt,pos:[x+.2*sc,y+.56*sc,z]},
    {geo:WHEELG,color:'#18191c',pos:[x,y+.5*sc,z+.5]}].concat(o.glasses?[{geo:HG2.lensL,color:'#060607',pos:[x-.047*sc,y+.9*sc,z+.133*sc],scale:[sc,sc,sc]},{geo:HG2.lensR,color:'#060607',pos:[x+.047*sc,y+.9*sc,z+.133*sc],scale:[sc,sc,sc]}]:[],
    o.cap?[{geo:HG2.crown,color:o.cap,pos:[x,y+.93*sc,z],scale:[1.12*sc,1.05*sc,1.15*sc]},{geo:HG2.peak,color:mixHex(o.cap,'#000000',.22),pos:[x,y+.94*sc,z+.08*sc],scale:[1.1*sc,sc,1.15*sc]}]:[]));}
function setDriverLook(c,o){const m=c.m;if(!m.drv)return;if(m.drv.geometry)m.drv.geometry.dispose();m.drv.geometry=bustGeo(m.body,o);}
const carPool={};
function makeCar(type,color){
  const pl=carPool[type];if(pl&&pl.length){const m=pl.pop();dentFix(m);m.g.visible=true;if(m.door){m.door.visible=m.hole.visible=false;m.door.rotation.y=0;m.drv.visible=false;}m.bg.rotation.set(0,0,0);m.bg.position.y=0;if(m.rider)m.rider.root.visible=false;if(type!=='police'&&type!=='taxi')m.paint.color.copy(lin(color));for(const w of m.wheels)w.rotation.x=0;return m;}
  if(type==='bike')return makeBike(color);
  const b=CAR_BODY[type],s=CAR_T[b],M=carMeshes(b),g=new T.Group(),bg=new T.Group();g.add(bg);
  const pc={color:lin(type==='police'?'#14171d':type==='taxi'?'#f5c518':color),roughness:ENV_OK?.3:.35,metalness:ENV_OK?.5:.15};const paint=!MOBILE&&(ENV_OK||HDR.on)?new T.MeshPhysicalMaterial(Object.assign(pc,{clearcoat:.8,clearcoatRoughness:.04,envMapIntensity:.5,roughness:.42,metalness:.12})):new T.MeshStandardMaterial(pc);if(paint.isMeshPhysicalMaterial){paint.userData.envBase=.5;hdrReg(paint);}
  if(PREM[type]||type==='legend'){if(paint.isMeshPhysicalMaterial){paint.clearcoat=1;paint.clearcoatRoughness=.02;paint.roughness=.22;paint.metalness=.6;}else{paint.roughness=.25;paint.metalness=.55;}}
  const body=new T.Mesh(M.paint,paint);body.castShadow=Q.shadows;bg.add(body);
  const gl=new T.Mesh(M.glass,PREM[type]?PGLASS:GLASS);gl.castShadow=Q.shadows;bg.add(gl);bg.add(new T.Mesh(M.detail,DETAILM));if(M.trim)bg.add(new T.Mesh(M.trim,TRIMM));
  if(type==='police'){const door=new T.Mesh(new T.BoxGeometry(s.w+.03,.4,2.1),mat('#f4f5f7',.35,.2));door.position.set(0,.66,-.1);bg.add(door);
    const tg=buildVC([{geo:new T.PlaneGeometry(1.5,.32).rotateY(Math.PI/2),pos:[s.w/2+.03,.66,-.1]},{geo:new T.PlaneGeometry(1.5,.32).rotateY(-Math.PI/2),pos:[-(s.w/2+.03),.66,-.1]}]);
    bg.add(new T.Mesh(tg,new T.MeshBasicMaterial({map:copText,transparent:true})));
    const r=new T.Mesh(barG,BAR.r);r.position.set(-.28,s.roof[2]+.1,(s.roof[0]+s.roof[1])/2);const bl=new T.Mesh(barG,BAR.b);bl.position.set(.28,s.roof[2]+.1,(s.roof[0]+s.roof[1])/2);bg.add(r,bl);}
  if(type==='taxi'){const sg=new T.Mesh(new T.BoxGeometry(.7,.24,.3),new T.MeshBasicMaterial({map:taxiText,toneMapped:false}));sg.position.set(0,s.roof[2]+.16,(s.roof[0]+s.roof[1])/2);bg.add(sg);}
  if(type==='super'){const sp=new T.Mesh(new T.BoxGeometry(s.w-.2,.06,.5),mat('#111418',.4,.3));sp.position.set(0,.98,s.lower[0][0]+.35);bg.add(sp);}
  carExtras(type,s,bg,paint);
  const wheels=[],steer=[];
  for(const[sx,sz]of[[-1,1],[1,1],[-1,-1],[1,-1]]){const pv=new T.Group();pv.position.set(sx*(s.w/2-.13),s.wr,sz*s.wz);const w=new T.Mesh(M.wheel,WHEELM);w.castShadow=Q.shadows;pv.add(w);g.add(pv);wheels.push(w);if(sz>0)steer.push(pv);}
  if(PREM[type])premWheels(type,s,g,wheels);
  if(!Q.shadows){const sh=new T.Mesh(new T.PlaneGeometry(s.w+.3,s.len+.2).rotateX(-Math.PI/2),shadowMat);sh.position.y=.04;g.add(sh);}
  const D=doorGeo(b),door=new T.Group();door.position.set(s.w/2+.003,0,D.z1);door.add(new T.Mesh(D.panel,paint),new T.Mesh(D.glass,GLASS),new T.Mesh(D.det,DETAILM));door.visible=false;bg.add(door);
  const hole=new T.Mesh(D.hole,HOLEM);hole.position.x=s.w/2+.004;hole.visible=false;bg.add(hole);
  const drv=new T.Mesh(bustGeo(b,CHARS.minh),HUMAT);drv.visible=false;bg.add(drv);
  scene.add(g);return{g,bg,wheels,steer,paint,spec:Object.assign({},CAR_T[type]),body:b,door,hole,drv,D};
}
/* body-specific details: wings, bull bars, spare wheels, bus pillars and destination sign */
const XG={};let busSignTex=null;
const PGLASS=hdrReg(new T.MeshStandardMaterial({color:lin('#05070a'),roughness:.04,metalness:.95,envMapIntensity:1.4}));PGLASS.userData.envBase=1.4;
const PACM={},pacm=c=>PACM[c]||(PACM[c]=new T.MeshBasicMaterial({color:lin(c),toneMapped:false}));
const PGLOWM={},pglow=c=>PGLOWM[c]||(PGLOWM[c]=new T.MeshBasicMaterial({color:lin(c),transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));
/* coloured ring on each rim that spins with the wheel, and a neon glow on the road under the car */
function premWheels(type,s,g,wheels){const ac=PREM[type].ac;const rg=XG['rr'+type]||(XG['rr'+type]=buildVC([{geo:new T.TorusGeometry(s.wr*.7,.028,6,28).rotateY(Math.PI/2),pos:[.125,0,0]},{geo:new T.TorusGeometry(s.wr*.7,.028,6,28).rotateY(Math.PI/2),pos:[-.125,0,0]}]));
  for(const w of wheels)w.add(new T.Mesh(rg,pacm(ac)));
  const ug=new T.Mesh(new T.PlaneGeometry(s.w+.5,s.len+.3).rotateX(-Math.PI/2),pglow(ac));ug.position.y=.035;ug.renderOrder=2;g.add(ug);}
/* each premium model gets its own kit so none of them reads like a street car with new paint */
function premKit(type,s,bg,paint){const ac=PREM[type].ac,dk='#121316',ch='#d9dee4',BL=carGeos(type).BL,fz=BL.zmax+.02,rz=BL.zmin-.02,top=z=>BL.span(z)[1],fw=BL.hwAt(BL.zmax-.05),rw=BL.hwAt(BL.zmin+.05),w2=s.w/2;
  const D=[],A=[],add=(arr,geo,pos,color)=>arr.push({geo,pos,color}),bx=(x,y,z)=>new T.BoxGeometry(x,y,z),cy=(r,h,n)=>new T.CylinderGeometry(r,r,h,n||14);
  // every premium car: full-width light bars front and back, accent pinstripe down both sides, black roof
  add(A,bx(fw*1.7,.035,.03),[0,s.hl+.1,fz+.01]);add(A,bx(rw*1.8,.04,.03),[0,s.tl+.04,rz-.01]);
  for(const x of[-1,1])add(A,bx(.012,.025,s.len*.72),[x*(w2+.012),(s.yb+s.cabin[0][1])/2+.05,0]);
  const rz0=s.roof[0],rz1=s.roof[1];add(D,bx(Math.max(.5,s.w*.62),.025,Math.max(.3,rz1-rz0+.1)),[0,s.roof[2]+.018,(rz0+rz1)/2],'#0b0c0e');
  if(type==='p_aero'){const zf=rz+.9;add(D,bx(.05,.42,1.5),[0,top(zf)+.18,zf+.2],dk);add(D,bx(s.w+.2,.05,.55),[0,top(rz+.35)+.52,rz+.32],dk);for(const x of[-1,1]){add(D,bx(.05,.5,.3),[x*w2*.62,top(rz+.35)+.27,rz+.32],dk);add(D,bx(.06,.22,.9),[x*(w2-.02),.55,-.6],'#050506');add(A,bx(.02,.02,.9),[x*(w2+.01),.68,-.6]);}
    add(D,bx(fw*1.9,.04,.35),[0,s.yb+.03,fz-.05],dk);add(A,bx(.6,.02,.02),[0,s.yb+.06,fz+.12]);}
  if(type==='p_volt'){for(const x of[-1,1])add(D,bx(.03,.06,s.len*.55),[x*(w2+.01),s.yb+.12,0],'#0b0c0e');add(A,bx(.04,.012,1.6),[0,s.roof[2]+.04,(rz0+rz1)/2]);
    for(let k=0;k<5;k++)add(A,bx(.4,.014,.02),[0,s.hl-.06-k*.05,fz+.01]);}
  if(type==='p_titan'){for(const x of[-1,1]){add(D,bx(.05,.05,rz1-rz0+.6),[x*s.w*.38,s.roof[2]+.1,(rz0+rz1)/2],ch);add(D,bx(.22,.06,s.len*.5),[x*(w2+.1),s.yb+.05,0],dk);}
    add(D,bx(fw*1.3,.42,.05),[0,s.hl-.05,fz+.01],ch);for(let k=0;k<6;k++)add(D,bx(fw*1.2,.025,.06),[0,s.hl-.22+k*.07,fz+.03],'#08090a');add(D,cy(.05,.12,10).rotateX(Math.PI/2),[0,top(fz-.6)+.06,fz-.6],ch);}
  if(type==='p_raptor'){add(D,bx(s.w*.9,.12,.25),[0,s.roof[2]+.12,rz1-.1],dk);for(let k=-3;k<=3;k++)add(A,bx(.16,.08,.03),[k*.22,s.roof[2]+.12,rz1+.04]);
    add(D,bx(s.w*.95,.08,.08),[0,s.hl-.2,fz+.28],dk);for(const x of[-1,1]){add(D,bx(.08,.5,.08),[x*.6,s.hl-.12,fz+.25],dk);add(D,bx(.16,.14,1.4),[x*(w2+.05),s.wr+.45,s.wz],dk);add(D,bx(.16,.14,1.4),[x*(w2+.05),s.wr+.45,-s.wz],dk);add(D,bx(.06,.6,.06),[x*w2*.8,1.7,-1.0],dk);}
    add(D,bx(s.w*.85,.06,.06),[0,2.0,-1.0],dk);add(D,cy(.5,.3,18).rotateZ(Math.PI/2),[0,1.62,-2.2],'#111');}
  if(type==='p_classic'){for(const x of[-1,1]){add(D,cy(.13,.05,18).rotateX(Math.PI/2),[x*(fw-.35),s.hl,fz+.02],ch);add(A,cy(.09,.06,16).rotateX(Math.PI/2),[x*(fw-.35),s.hl,fz+.03]);add(D,bx(.02,.1,s.len*.8),[x*(w2+.02),s.yb+.3,0],ch);}
    add(D,bx(fw*1.5,.05,.08),[0,s.yb+.2,fz+.03],ch);add(D,bx(rw*1.5,.05,.08),[0,s.yb+.2,rz-.03],ch);add(D,cy(.34,.18,20).rotateX(Math.PI/2),[0,.8,rz-.12],'#111');add(D,cy(.2,.19,16).rotateX(Math.PI/2),[0,.8,rz-.12],ch);
    for(const x of[-.35,.35])add(D,bx(.2,.012,1.6),[x,top(1.4)+.006,1.4],'#f4f4f2');}
  if(type==='p_shark'){for(const x of[-1,1])for(let k=0;k<4;k++)add(D,bx(.02,.03,.35),[x*(w2+.005),.55+k*.05,1.2],'#050506');    add(A,bx(.12,.012,(rz1-rz0)+2.6),[0,s.roof[2]+.03,(rz0+rz1)/2+.4]);add(D,bx(s.w*.8,.04,.3),[0,s.roof[2]+.03,rz0-.05],dk);}
  if(type==='p_neon'){for(const x of[-1,1]){add(A,bx(.02,.02,s.len*.95),[x*(w2+.01),1.0,0]);add(A,bx(.02,.9,.02),[x*(w2*.8),1.35,-.1]);}add(A,bx(s.w*.9,.02,.02),[0,1.06,fz-.05]);}
  if(type==='p_royal'){add(D,bx(.5,.36,.05),[0,s.hl-.02,fz+.02],ch);for(let k=0;k<8;k++)add(D,bx(.012,.32,.06),[-.21+k*.06,s.hl-.02,fz+.03],'#08090a');add(D,bx(.04,.12,.06),[0,top(fz-.15)+.06,fz-.15],'#d4a017');
    for(const x of[-1,1])add(D,bx(.015,.05,s.len*.85),[x*(w2+.015),s.cabin[0][1]-.04,0],ch);}
  if(type==='p_drift'){const wz=rz+.3,tp=top(wz);add(D,bx(s.w+.3,.04,.42),[0,tp+.45,wz],dk);for(const x of[-1,1]){add(D,bx(.04,.45,.2),[x*w2*.6,tp+.22,wz],dk);add(D,bx(.03,.16,.5),[x*(w2+.15),tp+.42,wz],dk);
      add(D,bx(.22,.02,.12),[x*(fw-.1),s.yb+.25,fz-.08],dk);add(D,bx(.12,.2,1.0),[x*(w2+.05),s.wr+.25,s.wz],dk);add(D,bx(.12,.2,1.0),[x*(w2+.05),s.wr+.25,-s.wz],dk);}
    for(const x of[-.3,.3])add(A,bx(.12,.012,1.4),[x,top(1.2)+.008,1.2]);}
  if(type==='p_storm'){add(D,bx(.6,.18,.6),[0,s.roof[2]+.09,(rz0+rz1)/2+.3],dk);for(let k=-1.5;k<=1.5;k++){add(D,cy(.1,.06,14).rotateX(Math.PI/2),[k*.27,top(fz-.25)+.12,fz-.2],dk);add(A,cy(.075,.065,14).rotateX(Math.PI/2),[k*.27,top(fz-.25)+.12,fz-.17]);}
    for(const x of[-1,1]){add(D,bx(.3,.3,.02),[x*(w2-.25),.22,-s.wz-.5],'#111');add(D,bx(.3,.3,.02),[x*(w2-.25),.22,s.wz-.5],'#111');}}
  if(D.length){const m=new T.Mesh(XG['pk'+type]||(XG['pk'+type]=buildVC(D)),DETAILM);m.castShadow=Q.shadows;bg.add(m);}
  if(A.length)bg.add(new T.Mesh(XG['pa'+type]||(XG['pa'+type]=buildVC(A.map(o=>({geo:o.geo,pos:o.pos})))),pacm(ac)));}
function carExtras(type,s,bg,paint){const dk='#15171b',ch='#b9bec5';if(PREM[type]){premKit(type,s,bg,paint);return;}
  const P2=(parts,m)=>{const me=new T.Mesh(buildVC(parts),m||DETAILM);me.castShadow=Q.shadows;bg.add(me);};
  if(type==='legend'){const z=s.lower[0][0]+.35;XG.legend=XG.legend||buildVC([{geo:new T.BoxGeometry(s.w+.1,.06,.5),pos:[0,1.18,z],color:'#111111'},{geo:new T.BoxGeometry(.08,.42,.2),pos:[-.55,.98,z],color:'#111111'},{geo:new T.BoxGeometry(.08,.42,.2),pos:[.55,.98,z],color:'#111111'},{geo:new T.BoxGeometry(s.w-.5,.07,.05),pos:[0,.32,s.lower[0][0]-.02],color:'#ff2a2a'},{geo:new T.BoxGeometry(s.w-.3,.05,.06),pos:[0,.28,s.lower[6][0]+.02],color:'#d4a017'},{geo:new T.BoxGeometry(.04,.12,1.2),pos:[-(s.w/2-.02),.42,-.3],color:'#111111'},{geo:new T.BoxGeometry(.04,.12,1.2),pos:[s.w/2-.02,.42,-.3],color:'#111111'}]);bg.add(new T.Mesh(XG.legend,DETAILM));}
  if(type==='ambulance'){P2([{geo:new T.BoxGeometry(s.w+.03,.22,3.3),pos:[0,1.05,-.95],color:'#d62828'},{geo:new T.BoxGeometry(s.w+.03,.07,3.3),pos:[0,1.6,-.95],color:'#1f5f8b'},{geo:new T.BoxGeometry(s.w-.2,.12,.08),pos:[0,.55,2.62],color:dk}]);
    if(!XG.ambT)XG.ambT={side:new T.MeshBasicMaterial({map:textTex(L('CẤP CỨU 115','AMBULANCE 115'),{fg:'#d62828',bg:'#ffffff',size:64,w:512,h:96})}),cross:new T.MeshBasicMaterial({map:makeTex(128,128,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#d62828';g.fillRect(w*.38,h*.12,w*.24,h*.76);g.fillRect(w*.12,h*.38,w*.76,h*.24);},{repeat:false})})};
    for(const sx of[-1,1]){const p=new T.Mesh(new T.PlaneGeometry(2.2,.42),XG.ambT.side);p.position.set(sx*(s.w/2+.02),1.33,-1.1);p.rotation.y=sx*Math.PI/2;bg.add(p);const q=new T.Mesh(new T.PlaneGeometry(.62,.62),XG.ambT.cross);q.position.set(sx*(s.w/2+.02),1.98,-.5);q.rotation.y=sx*Math.PI/2;bg.add(q);}
    const rc=new T.Mesh(new T.PlaneGeometry(.75,.75),XG.ambT.cross);rc.position.set(0,1.8,-2.64);rc.rotation.y=Math.PI;bg.add(rc);
    const bars=[];for(const[x,cl]of[[-.6,'#ff2020'],[-.2,'#e8f0ff'],[.2,'#ff2020'],[.6,'#e8f0ff']]){const b=new T.Mesh(new T.BoxGeometry(.36,.14,.3),pacm(cl));b.position.set(x,2.5,.2);bg.add(b);bars.push(b);}
    for(const x of[-.9,.9]){const b=new T.Mesh(new T.BoxGeometry(.16,.12,.05),pacm(x<0?'#ff2020':'#e8f0ff'));b.position.set(x,2.3,-2.64);bg.add(b);bars.push(b);}bg.userData.amb=bars;}
  if(type==='hyper'){const z=s.lower[0][0]+.3;XG.hyper=XG.hyper||buildVC([{geo:new T.BoxGeometry(s.w-.1,.05,.42),pos:[0,1.12,z],color:dk},{geo:new T.BoxGeometry(.06,.35,.18),pos:[-.6,.94,z],color:dk},{geo:new T.BoxGeometry(.06,.35,.18),pos:[.6,.94,z],color:dk},{geo:new T.BoxGeometry(.05,.22,.42),pos:[-(s.w/2-.05),1.2,z],color:dk},{geo:new T.BoxGeometry(.05,.22,.42),pos:[s.w/2-.05,1.2,z],color:dk},{geo:new T.BoxGeometry(s.w-.4,.08,.05),pos:[0,.3,s.lower[0][0]-.02],color:'#ff3030'}]);bg.add(new T.Mesh(XG.hyper,DETAILM));}
  if(type==='muscle'){const sc=new T.Mesh(new T.BoxGeometry(.6,.14,.9),paint);sc.position.set(0,1.02,1.75);bg.add(sc);XG.mus=XG.mus||buildVC([{geo:new T.BoxGeometry(.5,.1,.05),pos:[0,1.02,2.2],color:dk},{geo:new T.BoxGeometry(.22,.012,1.2),pos:[-.18,1.325,-.47],color:'#f4f4f2'},{geo:new T.BoxGeometry(.22,.012,1.2),pos:[.18,1.325,-.47],color:'#f4f4f2'}]);
    bg.add(new T.Mesh(XG.mus,DETAILM));}
  if(type==='jeep'){XG.jeep=XG.jeep||buildVC([{geo:new T.CylinderGeometry(.42,.42,.26,18).rotateX(Math.PI/2),pos:[0,1.15,-2.35],color:'#151515'},{geo:new T.CylinderGeometry(.26,.26,.27,10).rotateX(Math.PI/2),pos:[0,1.15,-2.35],color:ch},
      {geo:new T.BoxGeometry(1.7,.08,.08),pos:[0,.85,2.3],color:dk},{geo:new T.BoxGeometry(1.7,.08,.08),pos:[0,1.15,2.32],color:dk},{geo:new T.BoxGeometry(.08,.4,.08),pos:[-.6,1.0,2.3],color:dk},{geo:new T.BoxGeometry(.08,.4,.08),pos:[.6,1.0,2.3],color:dk},
      {geo:new T.BoxGeometry(.06,.08,2.2),pos:[-.75,2.2,-.8],color:dk},{geo:new T.BoxGeometry(.06,.08,2.2),pos:[.75,2.2,-.8],color:dk},{geo:new T.BoxGeometry(1.56,.05,.06),pos:[0,2.22,-1.6],color:dk},{geo:new T.BoxGeometry(1.56,.05,.06),pos:[0,2.22,0],color:dk},
      {geo:new T.BoxGeometry(.3,.06,.5),pos:[-1.05,.75,1.38],color:dk},{geo:new T.BoxGeometry(.3,.06,.5),pos:[1.05,.75,1.38],color:dk},{geo:new T.BoxGeometry(.3,.06,.5),pos:[-1.05,.75,-1.38],color:dk},{geo:new T.BoxGeometry(.3,.06,.5),pos:[1.05,.75,-1.38],color:dk}]);bg.add(new T.Mesh(XG.jeep,DETAILM));}
  if(type==='pickup'){XG.pk=XG.pk||buildVC([{geo:new T.BoxGeometry(s.w-.3,.03,1.75),pos:[0,1.235,-1.7],color:'#202226'},{geo:new T.BoxGeometry(.06,.06,1.8),pos:[-(s.w/2-.08),1.27,-1.7],color:ch},{geo:new T.BoxGeometry(.06,.06,1.8),pos:[s.w/2-.08,1.27,-1.7],color:ch},{geo:new T.BoxGeometry(s.w-.1,.14,.1),pos:[0,.55,2.6],color:ch},{geo:new T.BoxGeometry(s.w-.1,.14,.1),pos:[0,.55,-2.68],color:ch}]);bg.add(new T.Mesh(XG.pk,DETAILM));}
  if(type==='van'){XG.van=XG.van||buildVC([{geo:new T.BoxGeometry(s.w-.1,.16,.1),pos:[0,.55,2.6],color:dk},{geo:new T.BoxGeometry(s.w-.1,.16,.1),pos:[0,.55,-2.66],color:dk},{geo:new T.BoxGeometry(.012,1.0,1.5),pos:[s.w/2+.003,1.6,-1.2],color:'#f4f4f2'},{geo:new T.BoxGeometry(.012,1.0,1.5),pos:[-(s.w/2+.003),1.6,-1.2],color:'#f4f4f2'},{geo:new T.BoxGeometry(.02,2.0,.02),pos:[0,1.4,-2.635],color:dk}]);bg.add(new T.Mesh(XG.van,DETAILM));}
  if(type==='limo'){XG.limo=XG.limo||buildVC([{geo:new T.BoxGeometry(s.w+.02,.05,6.6),pos:[0,.62,0],color:ch},{geo:new T.BoxGeometry(.04,.3,.04),pos:[0,1.06,3.4],color:ch}]);bg.add(new T.Mesh(XG.limo,DETAILM));}
  if(type==='bus'){if(!busSignTex)busSignTex=textTex('05  NEXUS · TRUNG TÂM',{fg:'#ffb000',bg:'#111',size:60,w:1024,h:96});
    const parts=[{geo:new T.BoxGeometry(s.w-.04,.22,10.9),pos:[0,2.86,0]},{geo:new T.BoxGeometry(1.6,.3,2.6),pos:[0,3.05,-1]}];for(let z=-5.1;z<=5.1;z+=1.7)parts.push({geo:new T.BoxGeometry(s.w-.12,1.5,.12),pos:[0,1.98,z]});
    const cap=new T.Mesh(buildVC(parts),paint);cap.castShadow=Q.shadows;bg.add(cap);
    P2([{geo:new T.BoxGeometry(s.w+.02,.3,10.8),pos:[0,.75,0],color:'#f4f4f2'},{geo:new T.BoxGeometry(s.w-.2,.12,.08),pos:[0,.55,5.58],color:dk},{geo:new T.BoxGeometry(s.w-.2,.12,.08),pos:[0,.55,-5.6],color:dk},{geo:new T.BoxGeometry(.03,1.35,1.0),pos:[-(s.w/2+.01),1.4,4.0],color:'#20242a'},{geo:new T.BoxGeometry(.03,1.35,1.0),pos:[-(s.w/2+.01),1.4,.2],color:'#20242a'}]);
    const sg=new T.Mesh(new T.PlaneGeometry(1.9,.24),new T.MeshBasicMaterial({map:busSignTex,toneMapped:false}));sg.position.set(0,2.55,5.565);bg.add(sg);}}
// motorbike: paint parts + dark frame, two wheels, optional NPC rider attached for traffic bikes
let BIKEG=null;
function makeBike(color){const s=CAR_T.bike;if(!BIKEG){BIKEG={paint:buildVC([{geo:new T.BoxGeometry(.34,.3,.7),pos:[0,.78,.15]},{geo:new T.BoxGeometry(.5,.5,.25),pos:[0,.9,.72]},{geo:new T.BoxGeometry(.4,.22,.7),pos:[0,.72,-.45]}]),
    dark:buildVC([{geo:new T.BoxGeometry(.3,.12,.75),pos:[0,.9,-.3],color:'#151515'},{geo:new T.BoxGeometry(.12,.12,1.5),pos:[0,.48,0],color:'#2a2a2a'},{geo:new T.BoxGeometry(.7,.05,.05),pos:[0,1.12,.62],color:'#202020'},{geo:new T.BoxGeometry(.05,.55,.05),pos:[0,.85,.66],color:'#888888'},{geo:new T.BoxGeometry(.18,.12,.05),pos:[0,.95,.86],color:'#fff4dc'},{geo:new T.BoxGeometry(.16,.08,.05),pos:[0,.78,-.82],color:'#ff2020'}]),
    wheel:buildVC([{geo:new T.CylinderGeometry(s.wr,s.wr,.12,16).rotateZ(Math.PI/2),color:'#151515'},{geo:new T.CylinderGeometry(s.wr*.55,s.wr*.55,.13,10).rotateZ(Math.PI/2),color:'#b9bec5'}])};}
  const g=new T.Group(),bg=new T.Group();g.add(bg);const paint=new T.MeshStandardMaterial({color:lin(color),roughness:ENV_OK?.3:.4,metalness:ENV_OK?.5:.1});
  const a=new T.Mesh(BIKEG.paint,paint),d=new T.Mesh(BIKEG.dark,WHEELM);a.castShadow=d.castShadow=Q.shadows;bg.add(a,d);
  const wheels=[],steer=[];for(const sz of[1,-1]){const pv=new T.Group();pv.position.set(0,s.wr,sz*s.wz);const w=new T.Mesh(BIKEG.wheel,WHEELM);w.castShadow=Q.shadows;pv.add(w);bg.add(pv);wheels.push(w);if(sz>0)steer.push(pv);}
  const rider=makeHuman(randomLook('ped'));scene.remove(rider.root);rider.root.position.set(0,.05,-.25);bg.add(rider.root);rideBikePose(rider);rider.root.visible=false;
  if(!Q.shadows){const sh=new T.Mesh(new T.PlaneGeometry(.8,2).rotateX(-Math.PI/2),shadowMat);sh.position.y=.04;g.add(sh);}
  scene.add(g);return{g,bg,wheels,steer,paint,rider,spec:Object.assign({},CAR_T.bike),body:'bike'};}
function rideBikePose(H){H.hips.position.y=.88;H.legL.rotation.x=H.legR.rotation.x=-1.25;H.legL.rotation.z=.12;H.legR.rotation.z=-.12;H.knL.rotation.x=H.knR.rotation.x=1.45;H.armL.rotation.x=H.armR.rotation.x=-1.1;H.elL.rotation.x=H.elR.rotation.x=-.35;H.spine.rotation.x=.28;H.spine.rotation.y=0;}

/* ---------- entities ---------- */
const cars=[],npcs=[];
let time=0;
function newCar(type,x,z,h,kind,color){if(!color)color=type==='limo'?pick(['#111418','#111418','#f4f4f2']):type==='bus'?pick(['#f2b705','#2a9d8f','#d62828','#3a86ff']):pick(CARC);const m=makeCar(type,color);if(m.rider)m.rider.root.visible=kind==='traffic';const c={type,x,z,h,color,vx:0,vz:0,vf:0,steer:0,kind,m,mesh:m.g,wheels:m.wheels,steerW:m.steer,spec:m.spec,mass:m.spec.mass,driver:kind==='traffic'||kind==='police',ai:null,stuck:0,hp:100,doorA:0,doorT:0};cars.push(c);if(c.driver&&m.drv){c.look=randomLook(kind==='police'?'cop':'ped');setDriverLook(c,c.look);}syncCar(c);return c;}
function syncCar(c){if(c.y>.25){const fx=Math.sin(c.h),fz=Math.cos(c.h),f=hwySurf(c.x+fx*1.4,c.z+fz*1.4,c.y),b=hwySurf(c.x-fx*1.4,c.z-fz*1.4,c.y),yf=f==null?c.y:f,yb=b==null?c.y:b;c.mesh.rotation.order='YXZ';c.mesh.position.set(c.x,c.y+.02,c.z);c.mesh.rotation.set(Math.atan2(yb-yf,2.8),c.h,0);return;}
  if(!inHills(c.x,c.z)){c.mesh.position.set(c.x,0,c.z);c.mesh.rotation.set(0,c.h,0);return;}const fx=Math.sin(c.h),fz=Math.cos(c.h);
  const hf=heightAt(c.x+fx*1.4,c.z+fz*1.4),hb=heightAt(c.x-fx*1.4,c.z-fz*1.4),hr=heightAt(c.x+fz*.9,c.z-fx*.9),hl=heightAt(c.x-fz*.9,c.z+fx*.9);
  c.mesh.rotation.order='YXZ';c.mesh.position.set(c.x,(hf+hb+hr+hl)/4+.08,c.z);c.mesh.rotation.set(Math.atan2(hb-hf,2.8),c.h,Math.atan2(hr-hl,1.8));}
function removeCar(c){c.mesh.visible=false;(carPool[c.type]=carPool[c.type]||[]).push(c.m);const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);}
function carStep(c,dt,thr,brk,st,hb){
  const s=c.spec,fx=Math.sin(c.h),fz=Math.cos(c.h),rx=-fz,rz=fx;
  let vf=c.vx*fx+c.vz*fz,vl=c.vx*rx+c.vz*rz;
  if(thr>0){if(vf<-.5)vf+=s.brk*thr*dt;else vf+=s.acc*thr*dt*Math.max(0,1-vf/s.max);}if(s.top&&vf>s.top)vf=s.top;
  if(brk>0){if(vf>.5)vf-=s.brk*brk*dt;else vf-=s.acc*.55*brk*dt*Math.max(0,1+vf/(s.max*.3));}
  if(!thr&&!brk){vf-=vf*.18*dt+Math.sign(vf)*Math.min(Math.abs(vf),1.2*dt);}
  if(hb)vf-=Math.sign(vf)*Math.min(Math.abs(vf),11*dt);
  vl-=vl*Math.min(1,(hb?1.6:s.grip)*dt);
  const maxSt=.62/(1+Math.abs(vf)/22+Math.max(0,Math.abs(vf)-45)/40);c.steer+=(st*maxSt-c.steer)*Math.min(1,9*dt);
  const yaw=vf*Math.tan(c.steer)/2.7*(hb?1.35:1);c.h-=yaw*dt;
  const nfx=Math.sin(c.h),nfz=Math.cos(c.h),nrx=-nfz,nrz=nfx;
  c.vx=nfx*vf+nrx*vl;c.vz=nfz*vf+nrz*vl;c.vf=vf;
  c.x+=c.vx*dt;c.z+=c.vz*dt;
  // static collision with two circles
  lampHits(c);if(inHills(c.x,c.z)){const fx=Math.sin(c.h),fz=Math.cos(c.h),sl=(heightAt(c.x-fx*1.4,c.z-fz*1.4)-heightAt(c.x+fx*1.4,c.z+fz*1.4))/2.8;c.vx+=fx*9.8*sl*dt*.7;c.vz+=fz*9.8*sl*dt*.7;}const CO=s.co||1.25,CR=s.cr||1.15;for(const o of(s.offs||[CO,-CO])){const cx=c.x+nfx*o,cz=c.z+nfz*o,p=resolve(cx,cz,CR);if(p){c.x+=p[0];c.z+=p[1];const l=hyp(p[0],p[1])||1,nx=p[0]/l,nz=p[1]/l,vn=c.vx*nx+c.vz*nz;if(vn<0){c.vx-=nx*vn*1.35;c.vz-=nz*vn*1.35;if(-vn>6)dentCar(c,cx-nx*CR,cz-nz*CR,-vn);if(-vn>9)onCrash(c,-vn);}}}
  for(const w of c.wheels)w.rotation.x+=vf*dt/c.spec.wr;for(const p of c.steerW)p.rotation.y=-c.steer;
  {const dp=susStep(c,dt,vf,yaw);if(dp&&Math.abs(vf)>6){const k=Math.pow(.992,dp);c.vx*=k;c.vz*=k;c.vf*=k;if(c===P.car)c.h+=rnd(-1,1)*.004*dp;}}
  syncCar(c);
}

/* ---------- player ---------- */
const P={x:0,z:0,y:0,vy:0,h:0,hp:maxHp(),boostT:0,car:null,H:makeHuman(CHARS[save.char]||CHARS.minh),punchCD:0,lastPunch:-9,koT:0,dirty:0,inv:0,moving:0,combo:0,pend:null,lunge:0,kvx:0,kvz:0,blocking:false,blockStart:-9,getUp:false};
function spawnAt(x,z,h){P.inside=null;P.sit=null;P.tray=null;curDoor=null;P.x=x;P.z=z;P.h=h||0;P.y=0;P.vy=0;cam.yaw=P.h;P.H.root.visible=true;}
const cam={yaw:0,pitch:.28,dist:6.5,lastDrag:-1e9,drag:null,shake:0};

/* ---------- traffic ---------- */
const DIRS=[[1,0],[-1,0],[0,1],[0,-1]];
const inb=i=>i>=0&&i<=N;
function pickDir(a,d){let o=DIRS.filter(q=>!(q[0]===-d[0]&&q[1]===-d[1])&&inb(a[0]+q[0])&&inb(a[1]+q[1]));if(!o.length)o=[[-d[0],-d[1]]];if(o.length>1&&Math.random()<.5){const s=o.find(q=>q[0]===d[0]&&q[1]===d[1]);if(s)return s;}return pick(o);}
function lanePt(a,d,t){return[road(a[0])+d[0]*t-d[1]*LANE,road(a[1])+d[1]*t+d[0]*LANE];}
const axisOf=d=>d[0]?'EW':'NS';
function nearestNode(x,z){return[clamp(Math.round((x+HALF)/CELL),0,N),clamp(Math.round((z+HALF)/CELL),0,N)];}
function spawnTraffic(near){for(let tries=0;tries<20;tries++){const a=[Math.floor(rnd(0,N+1)),Math.floor(rnd(0,N+1))];const d=pickDir(a,[0,0]);const t=rnd(8,CELL-18);const[x,z]=lanePt(a,d,t);const dist=hyp(x-P.x,z-P.z);if(near&&(dist<70||dist>Q.cull))continue;if(cars.some(c=>hyp(c.x-x,c.z-z)<10))continue;
  const c=newCar(pick(['sedan','sedan','sedan','suv','suv','sports','taxi','bike','bike','bike','hatch','hatch','coupe','muscle','pickup','pickup','van','minivan','minivan','jeep','limo','hyper','bus']),x,z,Math.atan2(d[0],d[1]),'traffic');c.ai={a,d,next:pickDir([a[0]+d[0],a[1]+d[1]],d),cruise:rnd(11,15),wait:0,ghost:0};const v=c.ai.cruise*.7;c.vx=Math.sin(c.h)*v;c.vz=Math.cos(c.h)*v;return c;}return null;}
function trafficAI(c,dt){
  const ai=c.ai,d=ai.d;const ax=road(ai.a[0]),az=road(ai.a[1]);let t=(c.x-ax)*d[0]+(c.z-az)*d[1];
  if(t>CELL-3){ai.a=[ai.a[0]+d[0],ai.a[1]+d[1]];ai.d=ai.next;ai.next=pickDir([ai.a[0]+ai.d[0],ai.a[1]+ai.d[1]],ai.d);return trafficAI(c,0);}
  const sp=Math.max(0,c.vf),L=5+sp*.45;let tx,tz;
  if(t+L<=CELL-RW/2){[tx,tz]=lanePt(ai.a,d,t+L);}else{const turn=ai.next[0]!==d[0]||ai.next[1]!==d[1];const na=[ai.a[0]+d[0],ai.a[1]+d[1]];const rem=t+L-CELL;[tx,tz]=lanePt(na,ai.next,turn?Math.max(RW/2+1,rem):rem);}
  const err=angD(Math.atan2(tx-c.x,tz-c.z),c.h);const st=clamp(-err*2.2,-1,1);
  let target=ai.cruise;const toNode=CELL-t;{const hd=rfHumpAhead(c.x,c.z,Math.sin(c.h),Math.cos(c.h));if(hd)target=Math.min(target,3+hd*.3);}
  if((ai.next[0]!==d[0]||ai.next[1]!==d[1])&&toNode<22)target=Math.min(target,7);
  const nxt=[ai.a[0]+d[0],ai.a[1]+d[1]];const L8=light(nxt[0],nxt[1],axisOf(d),time);
  const stop=toNode-RW/2-2.5;if(L8!=='G'&&stop>-.5&&stop<16&&!(L8==='Y'&&stop<4))target=Math.min(target,Math.max(0,stop*.9));
  let block=99;if(ai.ghost>0)ai.ghost-=dt;else{const fx=Math.sin(c.h),fz=Math.cos(c.h);
    const chk=(x,z,lat)=>{const dx=x-c.x,dz=z-c.z,ah=dx*fx+dz*fz;if(ah>0&&ah<12&&Math.abs(dx*-fz+dz*fx)<lat)block=Math.min(block,ah);};
    for(const o of cars)if(o!==c)chk(o.x,o.z,2.4);if(!P.car)chk(P.x,P.z,1.6);for(const n of npcs)if(n.onRoad)chk(n.x,n.z,1.4);}
  if(block<99){target=Math.min(target,Math.max(0,(block-5.5)*1.2));ai.wait+=dt;if(ai.wait>7){ai.ghost=2.5;ai.wait=0;}}else ai.wait=0;
  const v=c.vf;let thr=0,brk=0;if(v<target-.4)thr=clamp((target-v)/4,0,1);else if(v>target+.4)brk=clamp((v-target)/3,0,1);
  carStep(c,dt,thr,brk,st,false);
  const[lx,lz]=lanePt(ai.a,d,clamp(t,0,CELL));if(hyp(lx-c.x,lz-c.z)>16&&t>0&&t<CELL){c.kind='parked';c.ai=null;c.driver=true;}
}

/* ---------- pedestrians & NPC humans ---------- */
function perim(b,s){const x0=b.x0+2,x1=b.x1-2,z0=b.z0+2,z1=b.z1-2,w=x1-x0,d=z1-z0,L=2*(w+d);s=((s%L)+L)%L;if(s<w)return[x0+s,z0,1,0];s-=w;if(s<d)return[x1,z0+s,0,1];s-=d;if(s<w)return[x1-s,z1,-1,0];s-=w;return[x0,z1-s,0,-1];}
function perimS(b,x,z){const x0=b.x0+2,x1=b.x1-2,z0=b.z0+2,z1=b.z1-2,w=x1-x0,d=z1-z0;const cx=clamp(x,x0,x1),cz=clamp(z,z0,z1);const dl=[Math.abs(cz-z0),Math.abs(cx-x1),Math.abs(cz-z1),Math.abs(cx-x0)];const m=dl.indexOf(Math.min(...dl));return m===0?cx-x0:m===1?w+cz-z0:m===2?w+d+x1-cx:2*w+d+z1-cz;}
function blockAt(x,z){const i=Math.floor((x+HALF)/CELL),j=Math.floor((z+HALF)/CELL);return i>=0&&j>=0&&i<N&&j<N?BK(i,j):null;}
const MPMODE=opt.mode==='multi'&&!!(opt.mp&&opt.mp.db);let MPID=1;let MPOFF=0;const MPGUEST={on:false};
function seedLook(s){const r0=Math.random;let a=s>>>0;Math.random=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};try{return randomLook('ped');}finally{Math.random=r0;}}
function newNPC(kind,x,z,o){let H,ls=0;if(MPMODE&&kind==='ped'&&!(o&&o.look)){ls=1+Math.floor(Math.random()*2e9);o=Object.assign(o||{},{look:seedLook(ls)});}if(o&&o.look){H=makeHuman(o.look);delete o.look;}else if(kind==='ped'&&humanPool.length){H=humanPool.pop();resetHuman(H);}else H=makeHuman(randomLook(kind));const n=Object.assign({kind,x,z,h:rnd(0,6.28),H,hp:kind==='cop'?90:kind==='guard'?90:kind==='fighter'?110:60,state:'walk',spd:0,t:0,cd:rnd(.3,1),dir:Math.random()<.5?1:-1,walkSpd:rnd(1.2,1.7),b:null,s:0,vx:0,vz:0,kvx:0,kvz:0,stag:0,kd:0,windT:0,pend:0,atkK:'punch'},o||{});n.maxHp=n.hp;n.ls=ls;n.mpid=MPID++;npcs.push(n);if(kind==='cop'||kind==='guard')giveCopGun(n);n.H.root.position.set(x,0,z);return n;}
function removeNPC(n){if(n.kind==='ped'&&!n.mission&&!MPMODE){n.H.root.visible=false;humanPool.push(n.H);}else{scene.remove(n.H.root);n.H.root.traverse(o=>{if(o.geometry&&o.material===HUMAT)o.geometry.dispose();});}const i=npcs.indexOf(n);if(i>=0)npcs.splice(i,1);}
function spawnPed(){for(let k=0;k<20;k++){const a=rnd(0,6.28),r=rnd(40,Q.cull-20);const b=blockAt(P.x+Math.cos(a)*r,P.z+Math.sin(a)*r);if(!b||b.d==='river'||b.d==='stadium')continue;const s=rnd(0,200);const p=perim(b,s);if(hyp(p[0]-P.x,p[1]-P.z)<30)continue;const n=newNPC('ped',p[0],p[1],{b,s,fighter:Math.random()<.3});return n;}}
function koNPC(n,by){n.state='down';n.H.ko=1;n.t=rnd(12,18);n.hp=0;if(by==='player'&&!n.mission){if(n.kind==='cop'){crime(2,true);}else crime(1,false);}}
function hurtNPC(n,dmg,fx,fz,by,knock){if(n.state==='down')return;if(n.inv){fx3(n.x,1.4,n.z,false);sfx('ric');n.H.hitT=.08;if(!n.invT||time-n.invT>2.2){n.invT=time;showPrompt(n.invMsg||L('Đang có giáp','Shielded'),1.5);}return;}n.hp-=dmg;const H=n.H;H.hitT=.3;H.hitSide=Math.random()<.5?-1:1;
  const kb=knock?7.5:3.2;n.kvx+=fx*kb;n.kvz+=fz*kb;n.stag=knock?.5:.38;n.windT=0;n.pend=0;H.windT=0;H.punchT=0;
  if(n.hp<=0){koNPC(n,by);return;}
  if(knock){n.kd=1.5;H.ko=1;}
  if(by==='player'){if(n.kind==='ped'){if(n.fighter){n.state='fight';n.t=25;}else{n.state='flee';n.t=7;}crime(1,false);}else if(n.kind==='cop'){crime(1,true);n.state='fight';}else{n.state='fight';n.t=30;}}}
function npcUpdate(n,dt){
  const H=n.H,dp=hyp(n.x-P.x,n.z-P.z);
  if(dp>Q.cull+20&&(n.kind==='ped')){removeNPC(n);return;}
  const vis=dp<Q.cull;H.root.visible=vis;
  let spd=0;
  if(n.kvx||n.kvz){n.x+=n.kvx*dt;n.z+=n.kvz*dt;const f=Math.exp(-7*dt);n.kvx*=f;n.kvz*=f;if(Math.abs(n.kvx)+Math.abs(n.kvz)<.05)n.kvx=n.kvz=0;const p=resolve(n.x,n.z,.35);if(p){n.x+=p[0];n.z+=p[1];}}
  if(n.stag>0)n.stag-=dt;H.aim=0;
  if(n.state==='down'){n.t-=dt;if(n.t<=0){H.ko=0;n.hp=n.kind==='ped'?40:60;n.state=n.kind==='ped'?'flee':'fight';n.t=8;}}
  else if(n.kd>0){n.kd-=dt;H.guard=0;if(n.kd<=0){H.ko=0;n.stag=.75;}}
  else{
    // car threats & hits
    for(const c of cars){const sp=Math.abs(c.vf);if(sp<3||(c.y||0)>2.5)continue;const dx=n.x-c.x,dz=n.z-c.z;if(dx*dx+dz*dz>64)continue;const fx=Math.sin(c.h),fz=Math.cos(c.h),lz=dx*fx+dz*fz,lx=dx*-fz+dz*fx;
      if(Math.abs(lx)<1.25&&Math.abs(lz)<2.55){if(sp>5){const s=Math.sign(c.vf);n.x+=fx*s*2.2;n.z+=fz*s*2.2;n.hp-=sp*3.2;koNPC(n,null);n.t=Math.max(n.t,10);if(c===P.car)crime(n.kind==='cop'?2:1,n.kind==='cop');c.vx*=.9;c.vz*=.9;return;}else{n.x+=dx>0?.1:-.1;}}
      else if(lz*Math.sign(c.vf)<0&&Math.abs(lx)<3&&n.state==='walk'&&sp>7){n.state='flee';n.t=3;}}
    if(n.state==='walk'){
      if(n.b){n.s+=n.dir*n.walkSpd*dt;const p=perim(n.b,n.s);n.x=p[0];n.z=p[1];n.h=Math.atan2(p[2]*n.dir,p[3]*n.dir);spd=n.walkSpd;}
      else if(n.kind==='cop'||n.kind==='guard'){n.state='fight';}
    }else if(n.state==='flee'){
      n.t-=dt;const ax=n.x-P.x,az=n.z-P.z,l=hyp(ax,az)||1;const tx=ax/l,tz=az/l;n.h=lerpA(n.h,Math.atan2(tx,tz),Math.min(1,dt*8));spd=6.2;n.x+=Math.sin(n.h)*spd*dt;n.z+=Math.cos(n.h)*spd*dt;
      if(n.t<=0&&n.kind==='ped'){n.state='walk';n.b=blockAt(n.x,n.z)||n.b;if(n.b)n.s=perimS(n.b,n.x,n.z);}
    }else if(n.state==='fight'){
      n.t-=dt;H.guard=1;
      const tgtCar=P.car;const tx=P.x,tz=P.z;n.h=lerpA(n.h,Math.atan2(tx-n.x,tz-n.z),Math.min(1,dt*7));
      const reach=tgtCar?2.6:1.3,face=Math.atan2(tx-n.x,tz-n.z);n.cd-=dt;
      if(n.stag>0){/* staggered: can't act */}
      else if((n.kind==='cop'||n.kind==='guard')&&npcShoot(n,dt)){spd=0;}
      else if(n.windT>0){n.windT-=dt;spd=0;if(n.windT<=0){if(n.atkK==='kick')H.kickT=.5;else H.punchT=.32;n.pend=n.atkK==='kick'?.19:.11;sfx('swing');}}
      else if(n.pend>0){n.pend-=dt;if(n.pend<=0&&!P.car&&P.koT<=0&&hyp(n.x-P.x,n.z-P.z)<(n.atkK==='kick'?2.15:1.75))playerHitBy(n);}
      else if(dp>reach+.25){
        if(dp>4.5||tgtCar){spd=dp>6?6:3.4;n.x+=Math.sin(n.h)*spd*dt;n.z+=Math.cos(n.h)*spd*dt;}
        else{// circle the player while closing in, like a real scrap
          const ang=face+n.dir*(n.cd>0?1.25:.35);spd=n.cd>0?2:3.2;n.x+=Math.sin(ang)*spd*dt;n.z+=Math.cos(ang)*spd*dt;if(Math.random()<dt*.4)n.dir=-n.dir;}}
      else if(!tgtCar){
        if(n.cd<=0&&P.koT<=0){const kickP=n.kind==='fighter'?.3:n.kind==='cop'?.12:n.kind==='guard'?.15:.08;n.atkK=Math.random()<kickP?'kick':'punch';n.windT=n.atkK==='kick'?.42:rnd(.22,.3);H.windT=H.windD=n.windT;H.windKick=n.atkK==='kick';if(!H.windKick)H.side=-H.side;n.cd=(n.kind==='cop'?rnd(1,1.5):rnd(.85,1.4))+n.windT;}
        else if(dp<.9){spd=1.6;n.x-=Math.sin(face)*spd*dt;n.z-=Math.cos(face)*spd*dt;}
        else{const ang=face+Math.PI/2*n.dir;spd=.9;n.x+=Math.sin(ang)*spd*dt;n.z+=Math.cos(ang)*spd*dt;}}
      if(n.kind==='cop'){if(stars===0){n.state='leave';}}
      else if((n.kind==='ped'||n.kind==='fighter'&&!n.mission)&&(n.t<=0||dp>35||P.car)){n.state='flee';n.t=4;H.guard=0;}
      if(n.kind==='guard'&&dp>45&&!n.story){n.state='leave';}
    }else if(n.state==='leave'){H.guard=0;spd=4;n.h=lerpA(n.h,Math.atan2(n.x-P.x,n.z-P.z),dt*4);n.x+=Math.sin(n.h)*spd*dt;n.z+=Math.cos(n.h)*spd*dt;if(dp>70)removeNPC(n);}
    if(n.state!=='fight')H.guard=0;
    const p=resolve(n.x,n.z,.35);if(p){n.x+=p[0];n.z+=p[1];if(n.state==='walk'&&n.b){n.dir=-n.dir;}}
  }
  n.onRoad=!blockAt(n.x,n.z)||(()=>{const b=blockAt(n.x,n.z);return n.x<b.x0||n.x>b.x1||n.z<b.z0||n.z>b.z1;})();
  if(vis){H.root.position.set(n.x,n.onRoad?heightAt(n.x,n.z):groundY(n.x,n.z),n.z);H.root.rotation.y=n.h;animHuman(H,dt,spd,time);}
}

/* ---------- player combat & damage ---------- */
let flashT=0;
function hurtPlayer(d,src){if(P.koT>0||P.inv>0)return;if(save.armor>0){const a=Math.min(save.armor,d*.75);save.armor-=a;d-=a;}P.hp-=d;flashT=.35;P.H.hitT=.2;if(src){const dx=P.x-src.x,dz=P.z-src.z,l=hyp(dx,dz)||1;P.x+=dx/l*.3;P.z+=dz/l*.3;}if(P.hp<=0)wasted();}
/* combat: 3-hit combo (jab, cross, kick), hold to block, timed block = parry. No weapons, no blood. */
const ATK=[{dmg:[13,17],t:.11,cd:.24,kind:'jab',side:-1,reach:1.75},{dmg:[18,23],t:.12,cd:.28,kind:'cross',side:1,reach:1.8},{dmg:[30,38],t:.19,cd:.55,kind:'kick',reach:2.1,knock:true}];
let hitStop=0,lastFoe=null;
function nearestFoe(r,cone){let best=null,bd=r;for(const n of npcs){if(n.state==='down')continue;const d=hyp(n.x-P.x,n.z-P.z);if(d<bd&&(cone===undefined||Math.abs(angD(Math.atan2(n.x-P.x,n.z-P.z),P.h))<cone)){bd=d;best=n;}}return best;}
function playerPunch(){mpPunch=1;
  if(P.car||P.koT>0||P.punchCD>0||P.blocking)return;
  const step=time-P.lastPunch<.8?(P.combo+1)%3:0;P.combo=step;const A=ATK[step];P.punchCD=A.cd;P.lastPunch=time;const H=P.H;
  if(A.kind==='kick')H.kickT=.5;else{H.side=A.side;H.punchT=.32;}
  let best=nearestFoe(3,1.3)||nearestFoe(2.2);let bd=best?hyp(best.x-P.x,best.z-P.z):3;
  if(bag){const d=hyp(bag.x-P.x,bag.z-P.z);if(d<bd&&Math.abs(angD(Math.atan2(bag.x-P.x,bag.z-P.z),P.h))<1.3){best=bag;bd=d;}}
  if(best){P.h=Math.atan2(best.x-P.x,best.z-P.z);if(bd>A.reach-.5)P.lunge=Math.min(1.2,bd-(A.reach-.6));}
  P.pend={t:A.t,best,A};sfx('swing');
}
function resolvePlayerHit(pe){const best=pe.best,A=pe.A;if(!best||P.car)return;const d=hyp(best.x-P.x,best.z-P.z);if(d>A.reach)return;const fx=Math.sin(P.h),fz=Math.cos(P.h),hy=A.kind==='kick'?1.05:1.45;
  if(best===bag){bag.vel+=A.kind==='kick'?5:3;bag.hits++;cam.shake=.08;sfx('hit');fx3(bag.x-fx*.3,hy,bag.z-fz*.3,false);return;}
  const n=best,bc=n.kind==='fighter'?.28+(n.mission&&mis?mis.wave*.06:0):n.kind==='cop'?.22:n.kind==='guard'?.25:n.fighter?.12:0;
  lastFoe={n,t:time};
  if(A.kind!=='kick'&&n.windT<=0&&n.pend<=0&&n.stag<=0&&n.state==='fight'&&Math.random()<bc){n.H.block=.35;n.kvx+=fx*1.5;n.kvz+=fz*1.5;hurtNPC(n,rnd(...A.dmg)*.2,0,0,'player');n.stag=0;n.H.hitT=0;sfx('block');fx3(n.x-fx*.4,hy,n.z-fz*.4,true);showPrompt('Đối thủ đỡ đòn · dùng cú đá (đòn 3) để phá thế đỡ',1.2);return;}
  hurtNPC(n,rnd(...A.dmg),fx,fz,'player',A.knock);cam.shake=A.knock?.2:.1;hitStop=A.knock?.09:.05;sfx(A.knock?'heavy':'hit');fx3(n.x-fx*.35,hy,n.z-fz*.35,false);}
function playerHitBy(n){const kick=n.atkK==='kick';let d=(n.kind==='cop'?7:n.kind==='guard'?8:6+(n.mission&&mis?mis.wave:0))*(kick?1.6:1);
  const facing=Math.abs(angD(Math.atan2(n.x-P.x,n.z-P.z),P.h))<1.4;const fx=Math.sin(n.h),fz=Math.cos(n.h);
  if(P.blocking&&facing){if(time-P.blockStart<.28){n.stag=1.1;n.windT=0;n.pend=0;n.kvx-=fx*3;n.kvz-=fz*3;n.H.hitT=.3;cam.shake=.12;hitStop=.08;sfx('block');fx3(P.x+fx*-.5,1.4,P.z+fz*-.5,true);showPrompt('Đỡ đúng lúc! Đối thủ mất thăng bằng',1);return;}
    d*=.2;sfx('block');fx3(P.x-fx*.5,1.4,P.z-fz*.5,true);P.kvx=(P.kvx||0)+fx*1.2;P.kvz=(P.kvz||0)+fz*1.2;}
  else{sfx(kick?'heavy':'hit');fx3(P.x-fx*.4,kick?1:1.45,P.z-fz*.4,false);P.H.hitSide=Math.random()<.5?-1:1;P.kvx=(P.kvx||0)+fx*(kick?6:2.5);P.kvz=(P.kvz||0)+fz*(kick?6:2.5);cam.shake=kick?.22:.12;}
  hurtPlayer(d,null);
  if(kick&&!(P.blocking&&facing)&&P.hp>0&&P.koT<=0){P.koT=1.25;P.H.ko=1;P.getUp=true;}}
// impact flashes: small pool of additive sprites (white/yellow on hit, pale blue on block)
const fxTex=makeTex(64,64,(g)=>{g.translate(32,32);const r=g.createRadialGradient(0,0,0,0,0,30);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.3,'rgba(255,240,200,.8)');r.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=r;g.beginPath();for(let k=0;k<16;k++){const a=k/16*Math.PI*2,rr=k%2?11:30;g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}g.closePath();g.fill();},{repeat:false});
const FXP=[];for(let k=0;k<6;k++){const s=new T.Sprite(new T.SpriteMaterial({map:fxTex,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,toneMapped:false}));s.visible=false;s.renderOrder=5;scene.add(s);FXP.push({s,t:0});}
function fx3(x,y,z,blk){const f=FXP.find(f=>f.t<=0)||FXP[0];f.t=.2;f.s.position.set(x,y,z);f.s.material.color.set(blk?'#9fd8ff':'#fff2c8');f.s.material.rotation=Math.random()*3;f.s.visible=true;}
// engine smoke from damaged cars (grey puffs, small pool)
const smkTex=makeTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,30);r.addColorStop(0,'rgba(200,200,200,.9)');r.addColorStop(1,'rgba(160,160,160,0)');g.fillStyle=r;g.fillRect(0,0,64,64);},{repeat:false});
const SMK=[];for(let k=0;k<22;k++){const s=new T.Sprite(new T.SpriteMaterial({map:smkTex,transparent:true,depthWrite:false,color:0x888888}));s.visible=false;scene.add(s);SMK.push({s,t:0,vy:0});}let smkT=0,smkI=0;
function smokeUpdate(dt){smkT-=dt;if(smkT<=0){smkT=.09;for(const c of cars){if(c.hp>=40||!c.mesh.visible||hyp(c.x-P.x,c.z-P.z)>60)continue;const f=SMK[smkI++%SMK.length],fx=Math.sin(c.h),fz=Math.cos(c.h);f.t=1.6;f.s.position.set(c.x+fx*1.6+rnd(-.3,.3),1.1,c.z+fz*1.6+rnd(-.3,.3));f.s.material.color.set(c.hp<=0?'#3a3a3a':'#9a9a9a');f.s.visible=true;}
    for(const c of cars)if(c.hp<=0&&c.kind==='traffic')bailOut(c);}
  for(const f of SMK){if(f.t<=0)continue;f.t-=dt;f.s.position.y+=dt*1.6;const k=1-f.t/1.6;f.s.scale.setScalar(.8+k*2.6);f.s.material.opacity=.55*(1-k);if(f.t<=0)f.s.visible=false;}}
function fxUpdate(dt){smokeUpdate(dt);for(const f of FXP){if(f.t<=0)continue;f.t-=dt;const k=1-f.t/.2;f.s.scale.setScalar(.35+k*.9);f.s.material.opacity=Math.max(0,1-k);if(f.t<=0)f.s.visible=false;}}
// tiny synthesized sound effects (own AudioContext, created on first key/click)
let sfxAC=null;
function sfxInit(){if(sfxAC)return;const C=window.AudioContext||window.webkitAudioContext;if(!C)return;try{sfxAC=new C();const b=sfxAC.createBuffer(1,sfxAC.sampleRate*.3,sfxAC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;sfxAC.nb=b;sfxAC.out=sfxAC.createGain();sfxAC.out.gain.value=.32;sfxAC.out.connect(sfxAC.destination);}catch(_){sfxAC=null;}}
function sfx(k){const a=sfxAC;if(!a||!active)return;if(a.state==='suspended')a.resume();const t=a.currentTime;
  const nz=(dur,f,type,v)=>{const s=a.createBufferSource();s.buffer=a.nb;const fl=a.createBiquadFilter();fl.type=type;fl.frequency.value=f;const g=a.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(fl);fl.connect(g);g.connect(a.out);s.start(t);s.stop(t+dur+.02);};
  const th=(f0,f1,dur,v)=>{const o=a.createOscillator(),g=a.createGain();o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(a.out);o.start(t);o.stop(t+dur+.02);};
  if(k==='swing')nz(.12,1400,'bandpass',.18);
  else if(k==='hit'){nz(.09,900,'lowpass',.8);th(160,60,.12,.7);}
  else if(k==='heavy'){nz(.16,700,'lowpass',1);th(120,40,.2,.9);}
  else if(k==='block'){nz(.06,2600,'bandpass',.6);th(420,300,.06,.25);}
  else if(k==='bounce'){th(120,62,.1,.45);nz(.05,500,'lowpass',.25);}
  else if(k==='thump'){th(85,40,.16,.55);nz(.07,260,'lowpass',.5);}
  else if(k==='clunk'){th(70,30,.22,.85);nz(.12,700,'lowpass',.9);nz(.06,2500,'highpass',.15);}
  else if(k==='swish'){nz(.22,5200,'highpass',.16);}
  else if(k==='rim'){th(820,520,.18,.22);th(1240,760,.12,.1);}
  else if(k==='door'){th(140,90,.12,.4);nz(.05,3000,'highpass',.15);}
  else if(k==='cash'){const o=(f,d)=>{const s=a.createOscillator(),g=a.createGain();s.type='triangle';s.frequency.value=f;g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(.35,t+d+.01);g.gain.exponentialRampToValueAtTime(.001,t+d+.25);s.connect(g);g.connect(a.out);s.start(t+d);s.stop(t+d+.3);};o(1320,0);o(1760,.08);}
  else if(k==='crash'){nz(.35,900,'lowpass',1.2);th(90,35,.3,.8);nz(.25,4000,'highpass',.3);}
  else if(k==='pistol'){nz(.12,2200,'lowpass',1.3);th(220,60,.1,.9);}
  else if(k==='pop'){nz(.06,900,'lowpass',1.1);th(140,45,.07,.7);}
  else if(k==='smg'){nz(.07,2600,'lowpass',1);th(260,90,.06,.6);}
  else if(k==='rifle'){nz(.2,1800,'lowpass',1.5);th(160,45,.16,1);nz(.3,600,'lowpass',.4);}
  else if(k==='ric'){th(2400,900,.08,.12);}
  else if(k==='empty'){th(900,800,.03,.2);}
  else if(k==='horn'){for(const f of[392,494]){const o=a.createOscillator(),g=a.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.12,t);g.gain.setValueAtTime(.12,t+.35);g.gain.exponentialRampToValueAtTime(.001,t+.45);const fl=a.createBiquadFilter();fl.type='lowpass';fl.frequency.value=1800;o.connect(fl);fl.connect(g);g.connect(a.out);o.start(t);o.stop(t+.5);}}
  else if(k==='thunder'){const s=a.createBufferSource();s.buffer=a.nb;s.loop=true;const fl=a.createBiquadFilter();fl.type='lowpass';fl.frequency.value=260;const g=a.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(1.4,t+.15);g.gain.exponentialRampToValueAtTime(.001,t+3.2);s.connect(fl);fl.connect(g);g.connect(a.out);s.start(t);s.stop(t+3.3);}}
/* continuous sounds: engine, tyre screech, siren, rain, city ambience */
let LOOPS=null;
function loopsInit(){const a=sfxAC;if(!a||LOOPS)return;const mk=(type,f)=>{const s=a.createBufferSource();s.buffer=a.nb;s.loop=true;const fl=a.createBiquadFilter();fl.type=type;fl.frequency.value=f;const g=a.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(a.out);s.start();return{g,fl};};
  const eo=a.createOscillator();eo.type='sawtooth';const eo2=a.createOscillator();eo2.type='square';const ef=a.createBiquadFilter();ef.type='lowpass';ef.frequency.value=500;const eg=a.createGain();eg.gain.value=0;eo.connect(ef);eo2.connect(ef);ef.connect(eg);eg.connect(a.out);eo.start();eo2.start();
  const so=a.createOscillator();so.type='square';const lfo=a.createOscillator();lfo.frequency.value=1.6;const lg=a.createGain();lg.gain.value=260;lfo.connect(lg);lg.connect(so.frequency);so.frequency.value=900;const sf=a.createBiquadFilter();sf.type='lowpass';sf.frequency.value=1800;const sg=a.createGain();sg.gain.value=0;so.connect(sf);sf.connect(sg);sg.connect(a.out);so.start();lfo.start();
  LOOPS={eo,eo2,ef,eg,sg,screech:mk('bandpass',2200),rain:mk('lowpass',2400),amb:mk('lowpass',380),surf:mk('lowpass',600)};}
/* rev: Space on cars that top out at 300 km/h or more (and the Legend) blips the engine, spits flames and pops */
const REV={t:0,car:null,pop:0};const revCar=c=>!!(c&&c.spec&&c.spec.top&&c.spec.top*3.6>=300);
const FLM=new T.MeshBasicMaterial({color:lin('#ff8a2a'),transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
function revTick(c,dt,on){if(REV.car!==c){REV.car=c;REV.t=0;if(!c.revHint){c.revHint=1;showPrompt(L('Siêu xe: giữ SPACE để rồ bô','Supercar: hold SPACE to rev'),2.2);}}
  const was=REV.t;REV.t=on?Math.min(1,REV.t+dt*3.2):Math.max(0,REV.t-dt*2.4);
  if(!c.flm){const s=c.spec,BL=carGeos(CAR_BODY[c.type]||c.type).BL,g=new T.Group();for(const x of[-.42,.42]){const f=new T.Mesh(new T.ConeGeometry(.11,.7,10).rotateX(-Math.PI/2),FLM);f.position.set(x*Math.min(1,s.w/2),Math.max(.28,s.yb+.1),BL.zmin-.38);g.add(f);}c.m.g.add(g);c.flm=g;}
  REV.pop-=dt;let fl=REV.t>.35?REV.t*(.6+Math.random()*.6):0;
  if(!on&&was>.45&&REV.pop<=0){REV.pop=rnd(.07,.16);if(Math.random()<.7){sfx('pop');fl=1.4;}}
  c.flm.visible=fl>0;if(fl>0)for(const f of c.flm.children)f.scale.set(.7+fl*.5,.7+fl*.5,.5+fl*1.1);
  c.m.bg.rotation.z=Math.sin(time*70)*.012*REV.t;}
let engineRun=false;function engineOn(){engineRun=true;}function engineOff(){engineRun=false;}
function audioUpdate(dt){if(REV.car&&P.car!==REV.car){if(REV.car.flm)REV.car.flm.visible=false;REV.car.m.bg.rotation.z=0;REV.car=null;REV.t=0;}if(!sfxAC)return;loopsInit();const Lp=LOOPS,t=sfxAC.currentTime,k=.08,on=active&&!paused;
  const c=P.car;let eg=0,ef=60,sc=0;if(on&&c&&engineRun){const v=Math.abs(c.vf),gear=Math.min(4,Math.floor(v/9)),r=(v-gear*9)/9;ef=(c.type==='bike'?70:45)+gear*12+r*55;eg=c.hp>0?.06+Math.min(.06,v*.002):0;if(REV.car===c&&REV.t>0){ef+=REV.t*240;eg+=REV.t*.12;}
    const rx=-Math.cos(c.h),rz=Math.sin(c.h),vl=Math.abs(c.vx*rx+c.vz*rz);sc=vl>3.5&&v>6?Math.min(.35,(vl-3.5)*.06):0;}
  Lp.eo.frequency.setTargetAtTime(ef,t,k);Lp.eo2.frequency.setTargetAtTime(ef*.5,t,k);Lp.ef.frequency.setTargetAtTime(300+ef*6,t,k);Lp.eg.gain.setTargetAtTime(eg,t,k);Lp.screech.g.gain.setTargetAtTime(sc,t,.05);
  let sd=1e9;if(on&&stars>0&&!P.inside)for(const p of cars)if(p.kind==='police'){const d=hyp(p.x-P.x,p.z-P.z);if(d<sd)sd=d;}Lp.sg.gain.setTargetAtTime(sd<120?.05*(1-sd/120):0,t,.2);
  const out=on&&!P.inside;Lp.rain.g.gain.setTargetAtTime(out?weather.w*.22:(on?weather.w*.05:0),t,.5);Lp.amb.g.gain.setTargetAtTime(out?.05+.05*tod.day:0,t,.5);
  Lp.surf.g.gain.setTargetAtTime(out&&P.x>SAND0-30?Math.min(.18,(P.x-SAND0+30)*.004):0,t,.5);}
/* ---------- guns: pistol, SMG, rifle. Hits knock people out (no blood); they wake up later ---------- */
const WEAP={pistol:{n:'Súng lục',dmg:24,rate:.3,spread:.018,range:70,auto:false,len:.26,two:false},smg:{n:'Tiểu liên',dmg:12,rate:.085,spread:.05,range:55,auto:true,len:.46,two:true},rifle:{n:'Súng trường',dmg:38,rate:.22,spread:.01,range:120,auto:true,len:.82,two:true}};
const WORDER=['fist','pistol','smg','rifle'];
P.weapon='fist';P.trigger=false;P.fireCD=0;P.aiming=false;
let weaponMesh=null;const WMESH={};
function gunGeo(w){if(WMESH[w])return WMESH[w];const L2=WEAP[w].len,parts=[{geo:new T.BoxGeometry(.055,L2,.1),pos:[0,-.3-L2/2+.08,.04],color:'#1c1d20'},{geo:new T.BoxGeometry(.05,.1,.14),pos:[0,-.27,-.06],color:'#2b2b2b'}];
  if(w!=='pistol')parts.push({geo:new T.BoxGeometry(.05,.16,.1),pos:[0,-.3-L2*.45,-.07],color:'#2b2b2b'},{geo:new T.BoxGeometry(.06,.2,.1),pos:[0,-.2,.02],color:w==='rifle'?'#5c4433':'#1c1d20'});
  return WMESH[w]=buildVC(parts);}
const GUNM=new T.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.5});
function attachWeapon(){if(weaponMesh&&weaponMesh.parent)weaponMesh.parent.remove(weaponMesh);weaponMesh=null;if(P.weapon==='fist')return;weaponMesh=new T.Mesh(gunGeo(P.weapon),GUNM);weaponMesh.castShadow=Q.shadows;P.H.elR.add(weaponMesh);}
function selectWeapon(w){if(w!=='fist'&&!save.weapons[w]){showPrompt(L('Chưa có súng này · mua ở Súng Tầm Xa','You do not own this gun · buy it at Long Range Guns'),1.6);return;}P.weapon=w;P.trigger=false;attachWeapon();hudT=0;lastHUD='';if(w==='fist'){if(typeof aimOff==='function')aimOff();}else if(!MOBILE)showPrompt(L('Di chuột để ngắm · B để bắn · bấm 1 để cất súng','Move the mouse to aim · B to shoot · press 1 to put the gun away'),2.6);}
function cycleWeapon(){const own=WORDER.filter(w=>w==='fist'||save.weapons[w]);const i=own.indexOf(P.weapon);selectWeapon(own[(i+1)%own.length]);}
function giveCopGun(n){const m=new T.Mesh(gunGeo('pistol'),GUNM);n.H.elR.add(m);n.gun=true;}
// tracers (one LineSegments, pooled) and muzzle flashes (reuse the impact sprites)
const TRN=8,trPos=new Float32Array(TRN*6),trGeo=new T.BufferGeometry();trGeo.setAttribute('position',new T.BufferAttribute(trPos,3));
const tracer=new T.LineSegments(trGeo,new T.LineBasicMaterial({color:0xfff2b0,transparent:true,opacity:.8,toneMapped:false}));tracer.frustumCulled=false;scene.add(tracer);let trI=0;const trT=new Float32Array(TRN);
function addTracer(a,b){const k=trI++%TRN,o=k*6;trPos.set([a.x,a.y,a.z,b.x,b.y,b.z],o);trT[k]=.06;trGeo.attributes.position.needsUpdate=true;}
function tracerUpdate(dt){let ch=false;for(let k=0;k<TRN;k++)if(trT[k]>0){trT[k]-=dt;if(trT[k]<=0){trPos.fill(0,k*6,k*6+6);ch=true;}}if(ch)trGeo.attributes.position.needsUpdate=true;}
const _o=new T.Vector3(),_d=new T.Vector3(),_m=new T.Vector3();
function muzzlePos(H,out){if(H===P.H&&weaponMesh){weaponMesh.updateWorldMatrix(true,false);return out.set(0,-.3-WEAP[P.weapon].len+.05,.04).applyMatrix4(weaponMesh.matrixWorld);}H.elR.updateWorldMatrix(true,false);return out.set(0,-.55,0).applyMatrix4(H.elR.matrixWorld);}
// ray vs people (vertical capsules), cars (spheres), buildings (marching) and ground
function rayHit(o,d,range,ignore){let best=range,hit=null,kind=null;
  for(const n of npcs){if(n===ignore||n.state==='down'||n.H.root.visible===false)continue;const dx=n.x-o.x,dz=n.z-o.z,hh=d.x*d.x+d.z*d.z;if(hh<1e-6)continue;const t=(dx*d.x+dz*d.z)/hh;if(t<0||t>best)continue;const px=o.x+d.x*t-n.x,pz=o.z+d.z*t-n.z,y=o.y+d.y*t;if(px*px+pz*pz<.16&&y>.1&&y<1.85){best=t;hit=n;kind='npc';}}
  if(ignore!==P&&!P.car&&!P.inside){const dx=P.x-o.x,dz=P.z-o.z,hh=d.x*d.x+d.z*d.z,t=(dx*d.x+dz*d.z)/hh;if(t>0&&t<best){const px=o.x+d.x*t-P.x,pz=o.z+d.z*t-P.z,y=o.y+d.y*t;if(px*px+pz*pz<.16&&y>.1&&y<1.85){best=t;hit=P;kind='player';}}}
  for(const c of cars){if(c===P.car&&ignore===P)continue;const r=c.type==='bike'?.8:1.7;_m.set(c.x-o.x,(c.y||0)+.9-o.y,c.z-o.z);const t=_m.dot(d);if(t<0||t>best)continue;const q=_m.lengthSq()-t*t;if(q<r*r){best=t-Math.sqrt(r*r-q);hit=c;kind='car';}}
  if(d.y<-1e-3){const t=-o.y/d.y;if(t<best){best=t;hit=null;kind='ground';}}
  for(let t=1;t<best;t+=1){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t;if(inBld(x,z,y)&&y<60){best=t;hit=null;kind='wall';break;}}
  return{t:best,hit,kind};}
function fireWeapon(){const w=P.weapon,W=WEAP[w];if(!W)return;if(save.ammo[w]<=0){sfx('empty');showPrompt(L('Hết đạn · mua thêm ở Súng Tầm Xa','Out of ammo · buy more at Long Range Guns'),1.4);P.trigger=false;return;}
  save.ammo[w]--;P.fireCD=W.rate;P.lastShot=time;P.lastPunch=time;sfx(w);cam.shake=Math.max(cam.shake,w==='rifle'?.06:.03);
  muzzlePos(P.H,_o);if(P.aiming){camera.updateMatrixWorld();camera.getWorldDirection(_d);const co=camera.position.clone();const ch=rayHit(co,_d.clone(),W.range+8,P);const tgt=co.addScaledVector(_d,ch.kind?ch.t:60);_d.copy(tgt).sub(_o).normalize();}
  else{const f=nearestFoe(W.range*.6,1.2);if(f){P.h=Math.atan2(f.x-P.x,f.z-P.z);_d.set(f.x-_o.x,1.25-_o.y,f.z-_o.z).normalize();}else _d.set(Math.sin(P.h),0,Math.cos(P.h));}
  _d.x+=rnd(-1,1)*W.spread;_d.y+=rnd(-1,1)*W.spread;_d.z+=rnd(-1,1)*W.spread;_d.normalize();
  const r=rayHit(_o,_d,W.range,P),end=_o.clone().addScaledVector(_d,r.t);addTracer(_o,end);fx3(_o.x,_o.y,_o.z,false);if(stHeli&&stHeliHit(_o,_d,r.t,W.dmg*.35))r.kind=null;
  if(r.kind==='npc'){const n=r.hit;lastFoe={n,t:time};hurtNPC(n,W.dmg*rnd(.85,1.15),_d.x,_d.z,'player',w==='rifle'&&Math.random()<.4);if(n.kind==='cop')crime(2,true);fx3(end.x,end.y,end.z,true);}
  else if(r.kind==='car'){const c=r.hit;c.hp-=W.dmg*.5;sfx('ric');fx3(end.x,end.y,end.z,false);if(c.kind==='police')crime(1,true);if(c.driver&&c.kind==='traffic'&&Math.random()<.4)bailOut(c);}
  else if(r.kind){sfx('ric');fx3(end.x,end.y,end.z,true);}
  // gunfire scares people nearby; cops who see it react
  for(const n of npcs)if((n.kind==='ped'&&!n.fighter)&&n.state==='walk'&&hyp(n.x-P.x,n.z-P.z)<40){n.state='flee';n.t=rnd(6,10);}
  if(copsSee())crime(1,false);
  if(!W.auto)P.trigger=false;if(save.ammo[w]<=0)hudT=0;}
function bailOut(c){c.kind='parked';c.ai=null;c.driver=false;if(c.m.rider)c.m.rider.root.visible=false;const lx=Math.cos(c.h),lz=-Math.sin(c.h);const n=newNPC('ped',c.x+lx*2,c.z+lz*2,{state:'flee',t:8});n.b=blockAt(n.x,n.z);}
// cops with guns (3+ stars) and the helicopter (5 stars) shoot back
function npcShoot(n,dt){if(!n.gun||(stars<3&&n.kind!=='guard')||P.koT>0||(P.inside&&n.x<2500))return false;const dp=hyp(n.x-P.x,n.z-P.z);if(dp>(n.story?46:32)||dp<2.2)return false;if(!los(n.x,n.z,P.x,P.z))return false;
  n.H.aim=1;n.scd=(n.scd||rnd(.6,1.2))-dt;if(n.scd>0)return true;if(n.story&&n.boss){n.bn=(n.bn|0)+1;n.scd=n.bn%3?.13:rnd(.6,1.0);}else n.scd=n.story?rnd(.5,.9):rnd(.8,1.4);
  muzzlePos(n.H,_o);const t=P.car||P;_d.set(t.x-_o.x,1.2-_o.y,t.z-_o.z).normalize();let pHit=(n.story?.52:.42)-(P.car?Math.min(.25,Math.abs(P.car.vf)*.01):0)-(P.moving>7?.15:0)+(dp<10?.15:0);
  const miss=Math.random()>pHit;if(miss){_d.x+=rnd(-.08,.08);_d.y+=rnd(-.04,.06);_d.z+=rnd(-.08,.08);_d.normalize();}
  const r=rayHit(_o,_d,40,n),end=_o.clone().addScaledVector(_d,r.t);addTracer(_o,end);fx3(_o.x,_o.y,_o.z,false);sfx('pistol');
  if(!miss&&P.car&&hyp(t.x-n.x,t.z-n.z)<40){P.car.hp-=4;if(Math.random()<.3)hurtPlayer(4,null);}else if(r.kind==='player'){hurtPlayer(n.story?(n.boss?16:8+(STORY?Math.min(6,SS.ch|0):0)):7,n);P.H.hitT=.25;}else if(r.kind){sfx('ric');}
  return true;}
function heliShoot(dt){if(!heli.on||stars<5||P.inside)return;heli.scd=(heli.scd||1.5)-dt;if(heli.scd>0)return;heli.scd=rnd(1.2,2);const t=P.car||P;_o.set(heli.x,heli.y-1,heli.z);_d.set(t.x-_o.x,1-_o.y,t.z-_o.z).normalize();_d.x+=rnd(-.03,.03);_d.z+=rnd(-.03,.03);_d.normalize();
  const r=rayHit(_o,_d,90,null),end=_o.clone().addScaledVector(_d,r.t);addTracer(_o,end);sfx('smg');if(r.kind==='player')hurtPlayer(5,null);else if(P.car&&hyp(end.x-P.car.x,end.z-P.car.z)<2.5){P.car.hp-=3;}}
let bag=null;
function makeBag(x,z){const g=new T.Group();const fr=new T.Mesh(new T.BoxGeometry(.12,2.6,.12),mat('#333',.5,.6));fr.position.set(-.6,1.3,0);g.add(fr);const top=new T.Mesh(new T.BoxGeometry(.8,.1,.12),mat('#333',.5,.6));top.position.set(-.25,2.6,0);g.add(top);
  const piv=new T.Group();piv.position.set(0,2.55,0);g.add(piv);const b=new T.Mesh(new T.CylinderGeometry(.28,.28,1.1,14),mat('#8b1e1e',.7));b.position.y=-.9;b.castShadow=Q.shadows;piv.add(b);
  g.position.set(x,.25,z);scene.add(g);addCol({t:'c',x:x-.6,z,r:.15});return{x,z,g,piv,swing:0,hits:0,vel:0};}

/* ---------- wanted level & police ---------- */
let stars=0,seenT=0,evadeT=0,lastSeen=null,bustT=0,crimeCD=0;
const heli={on:false,g:null,x:0,z:0,y:46,rotor:null,beam:null};
function crime(n,force){if(crimeCD>0&&!force&&stars>0)return;crimeCD=1.2;const witnessed=force||copsSee()||Math.random()<.55;if(!witnessed)return;const b=stars;stars=Math.min(5,Math.max(stars+n,force&&n>=2?2:stars+n));evadeT=0;lastSeen={x:P.x,z:P.z};if(b===0&&stars>0)banner('Bị truy nã','Thoát khỏi tầm nhìn của cảnh sát để mất sao');}
function copsSee(){const t=P.car||P;for(const c of cars)if(c.kind==='police'){const d=hyp(c.x-t.x,c.z-t.z);if(d<75&&(d<16||los(c.x,c.z,t.x,t.z)))return true;}for(const n of npcs)if(n.kind==='cop'&&n.state!=='down'){const d=hyp(n.x-t.x,n.z-t.z);if(d<40&&(d<10||los(n.x,n.z,t.x,t.z)))return true;}if(heli.on&&hyp(heli.x-t.x,heli.z-t.z)<42)return true;return false;}
function spawnCop(){const cand=[];for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const d=hyp(road(i)-P.x,road(j)-P.z);if(d>85&&d<170)cand.push([i,j]);}if(!cand.length)return;const n=pick(cand);const x=road(n[0]),z=road(n[1]);if(cars.some(c=>hyp(c.x-x,c.z-z)<6))return;const c=newCar('police',x,z,Math.atan2(P.x-x,P.z-z),'police');c.ai={wp:null,from:n,rev:0,deployed:0};}
function policeAI(c,dt){
  const ai=c.ai,t=P.car||P,dist=hyp(t.x-c.x,t.z-c.z);
  if(stars===0){ai.leave=(ai.leave||0)+dt;carStep(c,dt,.35,0,0,false);if(ai.leave>8||dist>Q.cull)removeCar(c);return;}
  let tx=t.x,tz=t.z;if(!(seenT>0)&&lastSeen){tx=lastSeen.x;tz=lastSeen.z;}
  if(P.car){tx+=P.car.vx*.4;tz+=P.car.vz*.4;}
  const dt2=hyp(tx-c.x,tz-c.z);
  if(dt2>16&&!los(c.x,c.z,tx,tz)){
    if(!ai.wp){const n=nearestNode(c.x,c.z);ai.from=n;ai.wp=hyp(road(n[0])-c.x,road(n[1])-c.z)>8?n:null;}
    if(!ai.wp||hyp(road(ai.wp[0])-c.x,road(ai.wp[1])-c.z)<8){const n=ai.wp||ai.from,pn=nearestNode(tx,tz);const di=Math.sign(pn[0]-n[0]),dj=Math.sign(pn[1]-n[1]);const s=di&&dj?(Math.abs(pn[0]-n[0])>=Math.abs(pn[1]-n[1])?[di,0]:[0,dj]):[di,dj];ai.from=n;ai.wp=s[0]||s[1]?[n[0]+s[0],n[1]+s[1]]:null;}
    if(ai.wp){tx=road(ai.wp[0]);tz=road(ai.wp[1]);}
  }else ai.wp=null;
  const err=angD(Math.atan2(tx-c.x,tz-c.z),c.h);let st=clamp(-err*2.4,-1,1),thr=1,brk=0;
  if(ai.rev>0){ai.rev-=dt;thr=0;brk=1;st=-st;}
  else{if(Math.abs(err)>1.2&&c.vf>14){thr=0;brk=.7;}
    const onFoot=!P.car||Math.abs(P.car.vf)<3;if(dist<16&&onFoot){thr=0;brk=1;if(Math.abs(c.vf)<2&&ai.deployed<=0&&npcs.filter(n=>n.kind==='cop').length<6){ai.deployed=25;for(const s of[-1,1]){const n=newNPC('cop',c.x+Math.cos(c.h)*s*2.2,c.z-Math.sin(c.h)*s*2.2,{state:'fight'});n.car=c;}}}
    if(Math.abs(c.vf)<1.2&&thr>0){c.stuck+=dt;if(c.stuck>.9){ai.rev=1;c.stuck=0;ai.stuckN=(ai.stuckN||0)+1;}}else c.stuck=0;}
  if(ai.deployed>0)ai.deployed-=dt;
  carStep(c,dt,thr,brk,st,false);
  if(dist>Q.cull+60||(ai.stuckN||0)>8)removeCar(c);
}
function wantedUpdate(dt){
  crimeCD-=dt;
  if(stars<=0){bustT=0;if(heli.on)heliOff();return;}
  const wantCars=[0,1,2,3,4,5][stars];const have=cars.filter(c=>c.kind==='police').length;
  if(have<wantCars&&Math.random()<dt*1.5)spawnCop();
  if(stars>=4&&!heli.on)heliOn();if(stars<4&&heli.on)heliOff();
  const see=copsSee()||(P.inside&&stars>0);if(see){seenT=1;const o=P.inside?(P.outside||SP.bank.door):(P.car||P);lastSeen={x:o.x,z:o.z};evadeT=0;}else{seenT=0;evadeT+=dt;const need=9+stars*2.5;if(evadeT>need){stars=0;evadeT=0;lastSeen=null;banner('Đã thoát truy nã','Cảnh sát thôi tìm kiếm');}}
  // arrest
  let near=false;for(const n of npcs)if(n.kind==='cop'&&n.state==='fight'&&hyp(n.x-P.x,n.z-P.z)<1.7)near=true;for(const c of cars)if(c.kind==='police'&&hyp(c.x-P.x,c.z-P.z)<6.5)near=near||!!P.car;
  const slow=P.car?Math.abs(P.car.vf)<3:(time-P.lastPunch>2&&P.moving<.5);
  if(near&&slow&&stars<=3){bustT+=dt;if(bustT>2.4)busted();}else bustT=Math.max(0,bustT-dt);
}
function heliOn(){heli.on=true;if(!heli.g){const g=new T.Group();const body=new T.Mesh(new T.SphereGeometry(1.4,16,12),mat('#1c2230',.4,.5));body.scale.set(1,.9,1.9);g.add(body);const tail=new T.Mesh(new T.CylinderGeometry(.18,.32,5,8),mat('#1c2230',.4,.5));tail.rotation.x=Math.PI/2;tail.position.z=-3.6;g.add(tail);
  const glass=new T.Mesh(new T.SphereGeometry(1.0,12,10,0,Math.PI*2,0,Math.PI/2),GLASS);glass.position.set(0,.2,1.2);glass.rotation.x=.6;g.add(glass);
  const rot=new T.Mesh(new T.BoxGeometry(9,.06,.3),mat('#111',.5));rot.position.y=1.5;g.add(rot);const rot2=rot.clone();rot2.rotation.y=Math.PI/2;g.add(rot2);
  for(const s of[-1,1]){const sk=new T.Mesh(new T.BoxGeometry(.1,.1,3),mat('#222',.5,.5));sk.position.set(s*.9,-1.4,0);g.add(sk);}
  const bm=new T.Mesh(new T.ConeGeometry(7,46,24,1,true),new T.MeshBasicMaterial({color:0xfff2c0,transparent:true,opacity:.11,depthWrite:false,side:T.DoubleSide}));bm.position.y=-23;g.add(bm);
  heli.g=g;heli.rot=[rot,rot2];scene.add(g);heli.x=P.x-80;heli.z=P.z-80;}heli.g.visible=true;}
function heliOff(){heli.on=false;if(heli.g)heli.g.visible=false;}
function heliUpdate(dt){if(!heli.on)return;const t=P.car||P;const dx=t.x-heli.x,dz=t.z-heli.z,d=hyp(dx,dz);const sp=Math.min(26,d*1.4);if(d>.5){heli.x+=dx/d*sp*dt;heli.z+=dz/d*sp*dt;}heli.g.position.set(heli.x,heli.y+Math.sin(time*1.3)*.6,heli.z);heli.g.rotation.y=Math.atan2(dx,dz);heli.g.rotation.x=Math.min(.25,sp/100);for(const r of heli.rot)r.rotation.y+=dt*28;}

/* ---------- respawn ---------- */
function clearChaos(){stars=0;evadeT=0;lastSeen=null;bustT=0;for(const c of cars.filter(c=>c.kind==='police'))removeCar(c);for(const n of npcs.filter(n=>n.kind==='cop'||n.kind==='guard'||n.kind==='fighter'))removeNPC(n);heliOff();}
function exitCarNow(){if(P.fall)fallEnd();if(P.boat)boatLeave(true);if(P.plane){P.plane=null;}if(P.tour){P.tour=null;const T0=AIR.tour;T0.x=T0.home.x;T0.z=T0.home.z;T0.h=T0.home.h;T0.y=AP.y;T0.p=T0.r=0;poseP(T0);}if(P.seq){const q=P.seq;P.seq=null;q.c.doorT=0;q.c.pseat=false;if(q.k==='in'&&q.kind0&&q.c.driver)q.c.kind=q.kind0;}if(!P.car){P.H.root.visible=true;return;}radioStop();engineOff();dismount();P.car.kind='parked';P.car.driver=false;P.car.pseat=false;P.car=null;P.H.root.visible=true;}
function mount(c){if(c.type!=='bike')return;const H=P.H;scene.remove(H.root);H.root.position.set(0,.05,-.25);H.root.rotation.set(0,0,0);c.m.bg.add(H.root);H.root.visible=true;rideBikePose(H);P.bike=c;}
function dismount(){if(!P.bike)return;const H=P.H;P.bike.m.bg.remove(H.root);scene.add(H.root);H.legL.rotation.z=H.legR.rotation.z=0;H.hips.position.y=.95;H.root.rotation.set(0,0,0);P.bike=null;}
function loseDirty(){const d=P.dirty;P.dirty=0;if(heist&&heist.stage!=='done')heist=null;return d;}
function wasted(){if(STORY)stDied();const fine=Math.min(save.money,Math.max(100,Math.round(save.money*.08)));save.money-=fine;const d=loseDirty();exitCarNow();clearChaos();failMission('Bất tỉnh giữa nhiệm vụ');
  P.koT=3.2;P.H.ko=1;setTimeout(()=>{P.H.ko=0;P.koT=0;P.hp=maxHp();spawnAt(SP.hospital.x,SP.hospital.z,0);P.inv=3;},2600);
  if(!STORY)banner('BẤT TỈNH',`Tỉnh dậy ở bệnh viện · viện phí ${fmt$(fine)}${d?` · mất ${fmt$(d)} tiền nóng`:''}`,3.6);writeSave();}
function busted(){const fine=Math.min(save.money,Math.round(save.money*.1));save.money-=fine;const d=loseDirty();exitCarNow();clearChaos();failMission('Bị bắt giữa nhiệm vụ');
  P.hp=maxHp();spawnAt(SP.police.x,SP.police.z,0);P.inv=3;banner('BỊ BẮT',`Nộp phạt ${fmt$(fine)}${d?` · tịch thu ${fmt$(d)} tiền nóng`:''}`,3.6);writeSave();}

/* ---------- car enter / exit ---------- */
function groundY(x,z){const b=blockAt(x,z);return b&&x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&!inCut(b,x,z)?.25:heightAt(x,z);}
function L2W(c,lx,lz){const ch=Math.cos(c.h),sh=Math.sin(c.h);return[c.x+lx*ch+lz*sh,c.z-lx*sh+lz*ch];}
const DOOR_OPEN=1.15,ease=k=>k<.5?2*k*k:1-2*(1-k)*(1-k);
function doorsUpdate(dt){for(const c of cars){const m=c.m;if(!m.door)continue;
    if(c.doorA!==c.doorT){const d=c.doorT-c.doorA,st=dt*(c.doorT>c.doorA?3.6:4.4);c.doorA=Math.abs(d)<=st?c.doorT:c.doorA+Math.sign(d)*st;
      if(c.doorA===0&&c.doorT===0&&c.slam){c.slam=0;if(hyp(c.x-P.x,c.z-P.z)<25)sfx('door');}}
    const open=c.doorA>.002;m.door.visible=m.hole.visible=open;if(open)m.door.rotation.y=-ease(c.doorA/DOOR_OPEN)*DOOR_OPEN;
    m.drv.visible=!!(c.driver||c.pseat)&&c.mesh.visible&&hyp(c.x-P.x,c.z-P.z)<70;}}
function seqCancel(){const q=P.seq;if(!q)return;P.seq=null;const c=q.c;c.slam=1;c.doorT=0;if(q.k==='in'){if(q.kind0&&c.driver){c.kind=q.kind0;}P.H.root.visible=true;c.pseat=false;}else finishExit(q);}
function startEnter(c){const D=c.m.D,o=L2W(c,c.spec.w/2+.6,D.zc-.25);if(resolve(o[0],o[1],.32)||Math.abs(c.vf)>4)return false;
  const q={k:'in',c,ph:'walk',t:0,kind0:null};if(c.driver){q.kind0=c.kind;c.kind='held';c.ai=null;}c.vx=c.vz=c.vf=0;P.seq=q;P.blocking=false;P.pend=null;return true;}
function startExit(c){const D=c.m.D,o=L2W(c,c.spec.w/2+.6,D.zc-.25);if(resolve(o[0],o[1],.32))return false;
  c.vx=c.vz=c.vf=0;radioStop();engineOff();P.seq={k:'out',c,ph:'open',t:0};c.doorT=DOOR_OPEN;sfx('door');return true;}
function finishEnter(c){c.kind='player';c.ai=null;c.driver=false;c.pseat=true;setDriverLook(c,CHARS[save.char]||CHARS.minh);P.car=c;P.H.root.visible=false;mount(c);engineOn();P.blocking=false;P.pend=null;cam.lastDrag=-1e9;tutEvent('enter');
  if(radio.idx>=0&&radioPlay())showPrompt('Radio: '+radioNames()[radio.idx]+' · R đổi bài',1.8);}
function finishExit(q){const c=q.c;P.seq=null;P.y=c.y||0;dismount();c.kind='parked';c.driver=false;c.pseat=false;P.car=null;P.H.root.visible=true;c.slam=1;c.doorT=0;radioStop();engineOff();tutEvent('exit');}
function pullDriver(c){const a=L2W(c,c.spec.w/2+.25,c.m.D.zc-.1),pol=c.kind==='police'||c.type==='police'||(P.seq&&P.seq.kind0==='police');
  const n=newNPC(pol?'cop':'ped',a[0],a[1],{look:c.look||randomLook(pol?'cop':'ped'),state:'down',t:99,onRoad:true});n.h=c.h-Math.PI/2;n.b=null;c.driver=false;
  if(pol){crime(2,true);}else{crime(1,false);if(Math.random()<.3){n.fighter=true;}}return n;}
function seqUpdate(dt){const q=P.seq,c=q.c,H=P.H,D=c.m.D,S=D.seat;q.t+=dt;let spd=0;const out=L2W(c,c.spec.w/2+.6,D.zc-.25),seat=L2W(c,S.x,S.z),faceIn=c.h-Math.PI/2,faceOut=c.h+Math.PI/2;
  if(q.k==='in'){
    if(q.ph==='walk'){const dx=out[0]-P.x,dz=out[1]-P.z,d=hyp(dx,dz);if(d>.08&&q.t<1.6){const st=Math.min(d,4.6*dt);P.x+=dx/d*st;P.z+=dz/d*st;P.h=lerpA(P.h,Math.atan2(dx,dz),1-Math.exp(-14*dt));spd=4.6;}else{P.x=out[0];P.z=out[1];q.ph='open';q.t=0;c.doorT=DOOR_OPEN;sfx('door');}}
    else if(q.ph==='open'){P.h=lerpA(P.h,faceIn,1-Math.exp(-14*dt));if(q.t>.42){q.t=0;q.ph=c.driver?'pull':'climb';if(c.driver)q.n=pullDriver(c);}}
    else if(q.ph==='pull'){const n=q.n,k=Math.min(1,q.t/.6),e=ease(k),src=L2W(c,c.spec.w/2+.25,D.zc-.1),dst=L2W(c,c.spec.w/2+1.4,D.zc-1.4);
      if(n&&npcs.includes(n)){n.x=src[0]+(dst[0]-src[0])*e;n.z=src[1]+(dst[1]-src[1])*e;n.h=faceIn;if(k>.55)n.H.ko=1;if(q.t>1.05){n.t=1.3;n.onRoad=false;}}
      P.x=out[0]+(dst[0]-out[0])*.12*Math.sin(k*Math.PI);P.z=out[1]+(dst[1]-out[1])*.12*Math.sin(k*Math.PI);P.h=lerpA(P.h,faceIn,1-Math.exp(-10*dt));
      if(q.t>1.05){q.ph='climb';q.t=0;}}
    else if(q.ph==='climb'){const k=Math.min(1,q.t/.55),e=ease(k);P.x=out[0]+(seat[0]-out[0])*e;P.z=out[1]+(seat[1]-out[1])*e;P.h=lerpA(faceIn,c.h,e);
      if(k>.6&&H.root.visible){H.root.visible=false;c.pseat=true;setDriverLook(c,CHARS[save.char]||CHARS.minh);}
      if(k>=1){q.ph='close';q.t=0;c.slam=1;c.doorT=0;}}
    else if(q.ph==='close'){if(q.t>.3){P.seq=null;finishEnter(c);return;}}
  }else{
    if(q.ph==='open'){P.x=seat[0];P.z=seat[1];P.h=c.h;if(q.t>.38){q.ph='climb';q.t=0;c.pseat=false;H.root.visible=true;}}
    else if(q.ph==='climb'){const k=Math.min(1,q.t/.55),e=ease(k);P.x=seat[0]+(out[0]-seat[0])*e;P.z=seat[1]+(out[1]-seat[1])*e;P.h=lerpA(c.h,faceOut,e);spd=k<1?2.5:0;if(k>=1){P.h=faceOut;finishExit(q);}}
  }
  P.y=groundY(P.x,P.z);H.root.position.set(P.x,P.y,P.z);H.root.rotation.y=P.h;animHuman(H,dt,spd,time);
  // hands on the door, then a tug when pulling someone out, and a step up into the seat
  if(q.ph==='open'&&q.k==='in'){H.armR.rotation.x=-1.15;H.elR.rotation.x=-.3;}
  if(q.ph==='pull'){const k=Math.min(1,q.t/.6);H.armL.rotation.x=H.armR.rotation.x=-1.35+k*.6;H.elL.rotation.x=H.elR.rotation.x=-.5;H.spine.rotation.x=-.32*Math.sin(Math.min(1,q.t/.8)*Math.PI);}
  if(q.ph==='climb'){const k=Math.min(1,q.t/.55),u=Math.sin(k*Math.PI);H.legR.rotation.x=-1.1*u;H.knR.rotation.x=1.2*u;H.spine.rotation.x=.35*u;H.root.position.y+=.18*u;}
}
function toggleCar(){if(MP.on&&(P.ride||mpRideNear())){const o=mpRideOpt();if(o){o.fn();return;}}
  if(P.koT>0||P.seq||P.fall)return;
  if(boatToggle())return;
  if(P.tour){endTour();return;}if(P.plane){exitPlane();return;}if(!P.car){const pl=nearPlane();if(pl){enterPlane(pl);return;}}
  if(P.car){const c=P.car;if(Math.abs(c.vf)>6){showPrompt('Giảm tốc để xuống xe',1.2);return;}
    if(c.m.door&&Math.abs(c.vf)<4.5&&!P.inside&&startExit(c))return;
    const lx=Math.cos(c.h),lz=-Math.sin(c.h);let ok=false;for(const s of[1.9,-1.9]){const x=c.x+lx*s,z=c.z+lz*s;if(!resolve(x,z,.4)){P.x=x;P.z=z;ok=true;break;}}if(!ok){P.x=c.x+Math.sin(c.h)*3.2;P.z=c.z+Math.cos(c.h)*3.2;}
    dismount();engineOff();c.kind='parked';c.driver=false;c.pseat=false;P.car=null;P.H.root.visible=true;P.h=c.h;P.y=c.y||0;radioStop();tutEvent('exit');return;}
  let best=null,bd=4.5;for(const c of cars){if(c.noEnter)continue;const d=hyp(c.x-P.x,c.z-P.z);if(d<bd){bd=d;best=c;}}
  if(!best)return;
  if(best.m.door&&best.hp>0&&startEnter(best)){if(best.type==='police'&&!best.driver)crime(1,true);return;}
  if(best.type==='police'&&!best.driver)crime(1,true);
  if(best.m.rider)best.m.rider.root.visible=false;
  if(best.driver){const lx=Math.cos(best.h),lz=-Math.sin(best.h);const n=newNPC(best.kind==='police'?'cop':'ped',best.x+lx*2,best.z+lz*2);
    if(best.kind==='police'){crime(2,true);n.state='fight';}else{if(Math.random()<.3){n.state='fight';n.t=20;n.fighter=true;}else{n.state='flee';n.t=6;}crime(1,false);}n.b=blockAt(n.x,n.z);}
  best.kind='player';best.ai=null;best.driver=false;best.pseat=true;if(best.m.drv)setDriverLook(best,CHARS[save.char]||CHARS.minh);P.car=best;P.H.root.visible=false;mount(best);engineOn();P.blocking=false;P.pend=null;cam.lastDrag=-1e9;tutEvent('enter');
  if(radio.idx>=0&&radioPlay())showPrompt('Radio: '+radioNames()[radio.idx]+' · R đổi bài',1.8);
}

/* ---------- heist, safehouse, missions ---------- */
let heist=null;
function markerRing(color,r){const g=new T.Group();const ring=new T.Mesh(new T.TorusGeometry(r||1.6,.08,8,40),new T.MeshBasicMaterial({color,toneMapped:false}));ring.rotation.x=Math.PI/2;ring.position.y=.35;const disc=new T.Mesh(new T.CircleGeometry(r||1.6,32),new T.MeshBasicMaterial({color,transparent:true,opacity:.22,depthWrite:false}));disc.rotation.x=-Math.PI/2;disc.position.y=.3;
  const col=new T.Mesh(new T.CylinderGeometry(.5,.5,70,12,1,true),new T.MeshBasicMaterial({color,transparent:true,opacity:.16,depthWrite:false,fog:false,side:T.DoubleSide}));col.position.y=35;g.add(ring,disc,col);scene.add(g);return g;}
const MK={bank:markerRing(0x4ade80),house:markerRing(0xffffff,1.3),target:markerRing(0xffd166,2.2)};MK.target.visible=false;
const GIVERS={deliver:{name:'Giao hàng gấp',col:0xffd166,css:'#ffd166'},race:{name:'Đua đường phố',col:0x4cc9f0,css:'#4cc9f0'},fight:{name:'Ẩu đả đường phố',col:0xff5d5d,css:'#ff5d5d'}};
const giverPos={deliver:null,race:null,fight:null};
function sidewalkSpot(filter){for(let k=0;k<50;k++){const b=pick(blocks);if(b.d==='river'||filter&&!filter(b))continue;const p=perim(b,rnd(0,200));if(resolve(p[0],p[1],.6))continue;return{x:p[0],z:p[1]};}return{x:0,z:0};}
for(const k in GIVERS){GIVERS[k].m=markerRing(GIVERS[k].col,1.4);}
function placeGivers(){giverPos.deliver=sidewalkSpot(b=>b.d==='mid');giverPos.race=sidewalkSpot(b=>b.d==='downtown'||b.d==='beach');const pk=SP.parkMain;giverPos.fight={x:pk.x+6,z:pk.z};for(const k in GIVERS){const p=giverPos[k];GIVERS[k].m.position.set(p.x,.25,p.z);GIVERS[k].m.visible=true;}}
let mis=null;
function setTarget(x,z){MK.target.visible=true;MK.target.position.set(x,.1,z);if(mis){mis.tx=x;mis.tz=z;}}
function nodeAround(a,b){const c=[];for(let i=0;i<=N;i++)for(let j=0;j<=N;j++){const d=hyp(road(i)-P.x,road(j)-P.z);if(d>=a&&d<=b)c.push([i,j]);}const n=c.length?pick(c):nearestNode(P.x,P.z);return lanePt(n,[1,0],0);}
function startMission(k){
  if(mis||heist&&heist.stage!=='done')return;
  if(k==='race'&&!P.car){showPrompt('Cần lên xe để đua',1.5);return;}
  mis={k,left:0};for(const g in GIVERS)GIVERS[g].m.visible=false;
  if(k==='deliver'){mis.stage='pickup';const p=nodeAround(60,150);setTarget(p[0],p[1]);mis.left=70;banner('Giao hàng gấp','Lấy gói hàng ở điểm vàng');}
  if(k==='race'){let n=nearestNode(P.x,P.z),d=[0,0];mis.cps=[];for(let q=0;q<6;q++){for(let s=0;s<3;s++){d=pickDir(n,d);n=[n[0]+d[0],n[1]+d[1]];}mis.cps.push(lanePt(n,[0,0],0));}
    mis.cp=0;setTarget(...mis.cps[0]);let L=0,px=P.x,pz=P.z;for(const c of mis.cps){L+=hyp(c[0]-px,c[1]-pz);px=c[0];pz=c[1];}mis.left=Math.round(L/23+14);banner('Đua đường phố','Qua 6 điểm trước khi hết giờ');}
  if(k==='fight'){mis.left=150;mis.wave=0;mis.cx=giverPos.fight.x-6;mis.cz=giverPos.fight.z;nextFighter();banner('Ẩu đả đường phố','Hạ gục 3 đối thủ, không dùng xe');}
}
function nextFighter(){mis.wave++;const a=rnd(0,6.28);const n=newNPC('fighter',mis.cx+Math.cos(a)*8,mis.cz+Math.sin(a)*8,{state:'fight',t:999,mission:true});n.hp=n.maxHp=90+mis.wave*25;mis.f=n;showPrompt(`Đối thủ ${mis.wave}/3`,1.6);}
function endMission(){mis=null;MK.target.visible=false;placeGivers();}
function winMission(r,txt){save.money+=r;writeSave();banner('+'+fmt$(r),txt);endMission();}
function failMission(txt){if(!mis)return;for(const n of npcs.filter(n=>n.mission))removeNPC(n);banner('Nhiệm vụ thất bại',txt);endMission();}
function missionUpdate(dt){
  for(const k in GIVERS)GIVERS[k].m.children[0].rotation.z+=dt;
  MK.target.children[0].scale.setScalar(1+Math.sin(time*5)*.06);
  if(!mis)return;mis.left-=dt;const t=P.car||P;const at=mis.tx!==undefined&&MK.target.visible&&hyp(mis.tx-t.x,mis.tz-t.z)<5.5;
  if(mis.k==='deliver'){if(at&&mis.stage==='pickup'){mis.stage='drop';const p=nodeAround(140,260);setTarget(p[0],p[1]);mis.left=Math.round(hyp(p[0]-t.x,p[1]-t.z)/12+24);banner('Đã lấy hàng','Giao tới điểm vàng trước khi hết giờ');}else if(at&&mis.stage==='drop'){winMission(600,'Giao hàng thành công');return;}}
  if(mis.k==='race'&&at){mis.cp++;if(mis.cp>=mis.cps.length){winMission(900,'Về đích');return;}setTarget(...mis.cps[mis.cp]);}
  if(mis.k==='fight'){if(P.car){failMission('Không được dùng xe');return;}if(hyp(P.x-mis.cx,P.z-mis.cz)>45){failMission('Bạn bỏ chạy khỏi trận');return;}
    if(mis.f&&mis.f.state==='down'){const f=mis.f;setTimeout(()=>removeNPC(f),3000);mis.f=null;if(mis.wave>=3){winMission(700,'Bạn thắng cả 3 trận');return;}setTimeout(()=>{if(mis&&mis.k==='fight')nextFighter();},1800);}}
  if(mis&&mis.left<=0)failMission('Hết giờ');
}
function heistUpdate(dt){
  MK.bank.visible=!heist||heist.stage==='vault';MK.bank.children[0].rotation.z+=dt;
  if(!heist)return;
  if(heist.stage==='vault'){const V=ROOMS.bank.vault,d=hyp(P.x-V.x,P.z-V.z);
    if(d>7||P.inside!=='bank'){heist=null;banner('Bỏ dở vụ cướp','Bạn rời ngân hàng quá sớm');return;}
    heist.prog+=dt/12;if(heist.prog>=1){heist.stage='escape';P.dirty=Math.round(rnd(18000,32000)/100)*100;stars=Math.max(stars,4);evadeT=0;lastSeen={x:SP.bank.door.x,z:SP.bank.door.z};save.bankCD=Date.now()+240000;save.heists++;writeSave();banner('Đã vét két',`${fmt$(P.dirty)} tiền nóng · cắt đuôi cảnh sát rồi mang về nhà`,3.5);}}
}
function stashAtHome(){if(stars>0){showPrompt('Cắt đuôi cảnh sát trước khi vào nhà',1.6);return;}const d=P.dirty;P.dirty=0;if(d){save.money+=d;heist=null;}P.hp=maxHp();writeSave();banner(d?'+'+fmt$(d):'Đã lưu game',d?'Vụ cướp thành công · đã cất tiền và lưu game':'Hồi đầy máu tại nhà');tutEvent('save');}
function startHeist(){if(Date.now()<save.bankCD){showPrompt(`Ngân hàng đang canh gác kỹ, quay lại sau ${Math.ceil((save.bankCD-Date.now())/60000)} phút`,2);return;}if(stars>0){showPrompt('Cắt đuôi cảnh sát trước khi cướp',1.6);return;}if(mis){showPrompt('Xong nhiệm vụ hiện tại trước',1.4);return;}
  heist={stage:'vault',prog:0};stars=2;evadeT=0;lastSeen={x:SP.bank.door.x,z:SP.bank.door.z};banner(L('BÁO ĐỘNG','ALARM'),L('Đứng gần cửa két 12 giây · bảo vệ đang tới','Stay by the vault for 12 seconds · guards incoming'));
  const R=ROOMS.bank;for(const s of[-1,1]){newNPC('guard',R.door.x+s*3,R.door.z-1,{state:'fight',t:999});}}
function sleepHome(){stashAtHome();if(stars===0){const h=tod.hour;if(h>20||h<6){tod.hour=7;banner(L('Chào buổi sáng','Good morning'),L('Bạn đã ngủ tới 7 giờ sáng','You slept until 7 AM'));}}}

/* ---------- shops: food, mart, clothes, guns, cars, dojo, garage, beach apartment ---------- */
const OUTFITS={base:{n:'Đồ mặc định',p:0},white:{n:'Áo thun trắng',p:150,shirt:'#f1faee',pants:'#2b2f3a',sleeve:false},sport:{n:'Đồ thể thao đỏ',p:250,shirt:'#e63946',pants:'#1f1f1f',shoes:'#f4f4f4',sleeve:false},
  shirt:{n:'Sơ mi xanh dài tay',p:300,shirt:'#457b9d',pants:'#3a4a6b',longSleeve:true,sleeve:true},summer:{n:'Váy hè hồng',p:350,shirt:'#ffd6e8',pants:'#ff8fab',skirt:true,sleeve:false},hoodie:{n:'Hoodie đen',p:450,shirt:'#151515',pants:'#262b36',longSleeve:true,sleeve:true},
  leather:{n:'Áo khoác da nâu',p:700,shirt:'#4a2c1c',pants:'#111111',shoes:'#1d1d1d',longSleeve:true,sleeve:true},nexus:{n:'Bộ Nexus chanh tím',p:900,shirt:'#c1f354',pants:'#2a1d4a',shoes:'#ad8dff',sleeve:false}};
function playerLook(){const b=Object.assign({},CHARS[save.char]||CHARS.minh),o=OUTFITS[save.outfit]||{};for(const k of['shirt','pants','shoes','sleeve','longSleeve','skirt'])if(o[k]!==undefined)b[k]=o[k];if(o.shirt!==undefined){b.jacket=null;if(o.longSleeve===undefined)b.longSleeve=false;}b.cap=save.cap?'#1d1d1d':null;if(save.outfit==='nexus'&&save.cap)b.cap='#ad8dff';if(save.hairStyle)b.hairStyle=save.hairStyle;if(save.hairCol)b.hair=save.hairCol;if(save.beard!==undefined&&save.beard!==null)b.beard=save.beard;if(save.glasses)b.glasses=true;return b;}
function rebuildPlayer(){const old=P.H;const H=makeHuman(playerLook());H.root.position.copy(old.root.position);H.root.rotation.copy(old.root.rotation);H.root.visible=old.root.visible;scene.remove(old.root);old.root.traverse(o=>{if(o.geometry&&o.material===HUMAT)o.geometry.dispose();});P.H=H;if(weaponMesh)attachWeapon();}
const VEH={bike:{n:'Xe máy',p:1500},hatch:{n:'Xe hatchback nhỏ',p:4500},sedan:{n:'Sedan gia đình',p:6000},minivan:{n:'Xe gia đình 7 chỗ',p:8500},van:{n:'Xe tải van',p:9000},suv:{n:'SUV 7 chỗ',p:11000},pickup:{n:'Bán tải',p:13000},jeep:{n:'Xe địa hình gầm cao',p:16000},coupe:{n:'Coupe 2 cửa',p:18000},muscle:{n:'Xe cơ bắp Mỹ',p:22000},sports:{n:'Xe thể thao',p:24000},limo:{n:'Limousine',p:35000},bus:{n:'Xe buýt thành phố',p:40000},super:{n:'Siêu xe Nexus GT',p:60000},hyper:{n:'Siêu xe Hyper X',p:95000},legend:{n:'Siêu xe Huyền Thoại',p:0,unique:true}};
for(const k in PREM)VEH[k]={n:L(PREM[k].n[0],PREM[k].n[1]),p:PREM[k].p,prem:1};
const SHOPS={
  food:{n:'Cơm Tấm Cô Ba',items:[{n:'Bánh mì thịt',d:'+25 máu',p:8,ok:()=>!P.tray,fn:()=>takeFood({n:TT('Bánh mì thịt'),hp:25,col:'#c98b4a'})},{n:'Cơm tấm sườn bì chả',d:'+60 máu',p:18,ok:()=>!P.tray,fn:()=>takeFood({n:TT('Cơm tấm sườn bì chả'),hp:60,col:'#a33b20'})},{n:'Phở bò tái',d:'Hồi đầy máu',p:25,ok:()=>!P.tray,fn:()=>takeFood({n:TT('Phở bò tái'),hp:200,col:'#e9c46a'})},{n:'Trà sữa trân châu',d:'+15 máu, chạy nhanh hơn 60 giây',p:12,ok:()=>!P.tray,fn:()=>takeFood({n:TT('Trà sữa trân châu'),hp:15,boost:1,col:'#d4a373'})}]},
  tea:{n:'Trà quán Phố Cổ',items:[{n:'Trà sen nóng',d:'+20 máu',p:6,ok:()=>!P.tray,fn:()=>takeFood({n:TT('Trà sen nóng'),hp:20,col:'#c9a227'})},{n:'Bánh đậu xanh',d:'+30 máu',p:8,ok:()=>!P.tray,fn:()=>takeFood({n:TT('Bánh đậu xanh'),hp:30,col:'#e9c46a'})},{n:'Cao lầu',d:'+70 máu',p:20,ok:()=>!P.tray,fn:()=>takeFood({n:TT('Cao lầu'),hp:70,col:'#c98b4a'})},{n:'Cà phê trứng',d:'+15 máu, chạy nhanh hơn 60 giây',p:10,ok:()=>!P.tray,fn:()=>takeFood({n:TT('Cà phê trứng'),hp:15,boost:1,col:'#d4a373'})}]},
  sea:{n:'Nhà hàng Hải sản Biển Xanh',items:[{n:'Mực nướng',d:'+40 máu',p:14,ok:()=>!P.tray,fn:()=>takeFood({n:TT('Mực nướng'),hp:40,col:'#f4a261'})},{n:'Tôm hùm bơ tỏi',d:'Hồi đầy máu',p:60,ok:()=>!P.tray,fn:()=>takeFood({n:TT('Tôm hùm bơ tỏi'),hp:200,col:'#e63946'})},{n:'Cá kho tộ',d:'+60 máu',p:22,ok:()=>!P.tray,fn:()=>takeFood({n:TT('Cá kho tộ'),hp:60,col:'#8a4b2a'})},{n:'Nước dừa',d:'+15 máu',p:5,ok:()=>!P.tray,fn:()=>takeFood({n:TT('Nước dừa'),hp:15,col:'#f1faee'})}]},
  saloon:{n:'Saloon Chim Ưng',items:[{n:'Đậu hầm thịt xông khói',d:'+45 máu',p:12,ok:()=>!P.tray,fn:()=>takeFood({n:TT('Đậu hầm thịt xông khói'),hp:45,col:'#8a4b2a'})},{n:'Bò nướng than',d:'Hồi đầy máu',p:40,ok:()=>!P.tray,fn:()=>takeFood({n:TT('Bò nướng than'),hp:200,col:'#6b2e1a'})},{n:'Bia gừng',d:'+15 máu, chạy nhanh hơn 60 giây',p:7,ok:()=>!P.tray,fn:()=>takeFood({n:TT('Bia gừng'),hp:15,boost:1,col:'#e9c46a'})}]},
  bar:{n:'Quầy bar Nexus Grand',items:[{n:'Nước cam ép',d:'+15 máu',p:6,fn:()=>heal(15)},{n:'Cà phê sữa đá',d:'+10 máu, chạy nhanh hơn 60 giây',p:9,fn:()=>{heal(10);P.boostT=60;}},{n:'Mocktail nhiệt đới',d:'+35 máu',p:15,fn:()=>heal(35)},{n:'Bít tết bò',d:'Hồi đầy máu',p:45,fn:()=>heal(999)}]},
  mart:{n:'Xăng Nexus Mart',items:[{n:'Snack khoai tây',d:'+10 máu',p:4,fn:()=>heal(10)},{n:'Nước tăng lực',d:'Chạy nhanh hơn 60 giây',p:7,fn:()=>{P.boostT=60;}},{n:'Bộ sơ cứu',d:'Hồi đầy máu',p:120,fn:()=>heal(999)},{n:'Sửa xe nhanh',d:'Hồi 50% độ bền cho xe bạn đang lái',p:60,need:'car',fn:()=>{P.car.hp=Math.min(100,P.car.hp+50);}}]},
  clothes:{n:'Nexus Plaza · Thời trang',kind:'clothes'},
  guns:{n:'Súng Tầm Xa',items:[{n:'Súng lục',d:'Bắn từng phát, kèm 36 viên',p:1200,w:'pistol'},{n:'Súng tiểu liên',d:'Bắn liên thanh, kèm 120 viên',p:4500,w:'smg'},{n:'Súng trường',d:'Bắn xa, mạnh, kèm 60 viên',p:9000,w:'rifle'},
    {n:'Đạn súng lục ×36',d:'',p:60,a:'pistol',q:36},{n:'Đạn tiểu liên ×120',d:'',p:150,a:'smg',q:120},{n:'Đạn súng trường ×60',d:'',p:200,a:'rifle',q:60},{n:'Áo giáp',d:'Đỡ 75% sát thương tới khi hết giáp',p:400,fn:()=>{save.armor=100;},ok:()=>save.armor<100},{n:L('Dù nhảy','Parachute'),d:L('Bấm 3 khi đang rơi trên trời để bung dù · dùng được mãi','Press 3 while falling to open it · reusable forever'),p:2500,para:1}]},
  cars:{n:'Nexus Motors',kind:'cars'},
  gym:{n:'Võ đường Rồng Xanh',items:[{n:'Sức mạnh I',d:'Đòn tay chân mạnh hơn 20%',p:1500,ok:()=>save.up.str<1,fn:()=>{save.up.str=1;}},{n:'Sức mạnh II',d:'Mạnh hơn 40% (cần Sức mạnh I)',p:4000,ok:()=>save.up.str===1,fn:()=>{save.up.str=2;}},
    {n:'Thể lực',d:'Máu tối đa 150',p:3000,ok:()=>save.up.hp<1,fn:()=>{save.up.hp=1;P.hp=maxHp();}},{n:'Chạy bền',d:'Chạy nhanh hơn 15%',p:2000,ok:()=>save.up.run<1,fn:()=>{save.up.run=1;}}]},
  garage:{n:'Garage Sơn Mới',items:[{n:'Sửa xe',d:'Xe như mới',p:150,need:'car',fn:()=>{P.car.hp=100;}},{n:'Sơn màu mới',d:'Đổi màu xe. Nếu cảnh sát không thấy bạn, xoá truy nã',p:300,need:'car',fn:()=>{const col=pick(CARC);if(P.car.type!=='police'&&P.car.type!=='taxi')P.car.m.paint.color.copy(lin(col));if(P.car.owned){const o=save.garage[P.car.owned-1];if(o)o.color=col;}if(stars>0&&!seenT){stars=0;evadeT=0;lastSeen=null;banner(L('Đã thoát truy nã','Wanted level cleared'),L('Xe mới sơn, cảnh sát mất dấu','Fresh paint, the police lost you'));}}},
    {n:'Độ động cơ',d:'Xe đang lái nhanh hơn 15%',p:2500,need:'car',ok:()=>P.car&&!P.car.tuned,fn:()=>{P.car.tuned=true;P.car.spec.max*=1.15;P.car.spec.acc*=1.15;if(P.car.owned){const o=save.garage[P.car.owned-1];if(o)o.tuned=true;}}}]}};
function heal(n){P.hp=Math.min(maxHp(),P.hp+n);}
let shopOpen=null;
function shopItems(id){const S=SHOPS[id];if(S.kind==='clothes'){const L2=[];for(const k in OUTFITS){const o=OUTFITS[k],own=save.outfits.includes(k);if(S.own&&!own)continue;L2.push({n:o.n,d:own?(save.outfit===k?L('Đang mặc','Wearing'):L('Đã có · bấm để mặc','Owned · tap to wear')):'',p:own?0:o.p,label:own?(save.outfit===k?'✓':L('Mặc','Wear')):null,dis:save.outfit===k,fn:()=>{if(!own)save.outfits.push(k);save.outfit=k;rebuildPlayer();}});}
    if(!S.own||save.capOwned)L2.push({n:L('Mũ lưỡi trai','Baseball cap'),d:save.capOwned?(save.cap?L('Đang đội · bấm để bỏ','On · tap to remove'):L('Đã có · bấm để đội','Owned · tap to wear')):'',p:save.capOwned?0:80,label:save.capOwned?(save.cap?L('Bỏ','Remove'):L('Đội','Wear')):null,fn:()=>{save.capOwned=true;save.cap=!save.cap;rebuildPlayer();}});return L2;}
  if(S.kind==='cars'){return Object.keys(VEH).filter(k=>VEH[k].prem).map(k=>({n:VEH[k].n,d:(save.garage.some(o=>o.type===k)?L('Đã có trong garage · ','Already in your garage · '):'')+PREM[k].kmh+L(' km/h · không bao giờ hư · giao về garage nhà bạn',' km/h · never breaks · delivered to your home garage'),p:VEH[k].p,img:k,fn:()=>buyVehicle(k,PREM[k].cols[0])}));}
  return S.items.map(it=>{if(it.para)return Object.assign({},it,{dis:!!save.para,label:save.para?L('Đã có','Owned'):null,fn:()=>{save.para=true;showPrompt(L('Đã có dù · bấm 3 khi đang rơi để bung dù','Parachute ready · press 3 while falling to open it'),2.6);}});
    if(it.w){const own=!!save.weapons[it.w];return Object.assign({},it,{dis:own,label:own?L('Đã có','Owned'):null,fn:()=>{save.weapons[it.w]=true;save.ammo[it.w]+=({pistol:36,smg:120,rifle:60})[it.w];selectWeapon(it.w);}});}
    if(it.a)return Object.assign({},it,{dis:!save.weapons[it.a],d:save.weapons[it.a]?L('Đang có ','You have ')+save.ammo[it.a]:L('Cần mua súng trước','Buy the gun first'),fn:()=>{save.ammo[it.a]+=it.q;}});
    const dis=(it.need==='car'&&!P.car)||(it.ok&&!it.ok());return Object.assign({},it,{dis,d:it.need==='car'&&!P.car?L('Cần lái xe tới đây','Drive a car here first'):it.d});});}
/* menus, the map and pause give the mouse back; closing them takes it again if it was captured */
let relock=false;
function freeMouse(){if(document.pointerLockElement===cv){relock=true;try{document.exitPointerLock();}catch(_){}}lockHintUpd();}
function backMouse(){if(relock&&!shopOpen&&!mapOpen&&!paused){relock=false;mouseLock();}lockHintUpd();}
function lockHintUpd(){if(hud&&hud.lockHint)hud.lockHint.hidden=MOBILE||document.pointerLockElement===cv||!!shopOpen||mapOpen||paused||!active;}
/* a studio photo of a car for the shop list: rendered once with the game's own renderer and kept as an image */
const THUMB={};let thumbRig=null;
function carThumb(type,color){const key=type+'|'+color;if(THUMB[key])return THUMB[key];
  try{if(!thumbRig){const sc=new T.Scene();sc.background=lin('#1b1e24');sc.add(new T.HemisphereLight(0xdfe8ff,0x2a2c33,.75));const d1=new T.DirectionalLight(0xffffff,1.5);d1.position.set(5,7,6);sc.add(d1);const d2=new T.DirectionalLight(0x9fc4ff,.9);d2.position.set(-6,3,-4);sc.add(d2);
      const fl=new T.Mesh(new T.CircleGeometry(5.5,40).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:lin('#2b2f37'),roughness:.55,metalness:.2}));sc.add(fl);
      const cv=document.createElement('canvas');cv.width=320;cv.height=180;thumbRig={sc,cam:new T.PerspectiveCamera(26,1,.1,100),cv};}
    const R=thumbRig,el=renderer.domElement,W=el.width,H=el.height,m=makeCar(type,color);R.sc.add(m.g);m.g.position.set(0,0,0);m.g.rotation.set(0,0,0);
    const s=CAR_T[type]||{len:4.5},dist=s.len*2.35+2.6;R.cam.aspect=W/H;R.cam.position.set(dist*.62,dist*.3,dist*.78);R.cam.lookAt(0,.75,0);R.cam.updateProjectionMatrix();
    const sh=renderer.shadowMap.enabled,ex=renderer.toneMappingExposure;renderer.shadowMap.enabled=false;renderer.toneMappingExposure=.95;renderer.setRenderTarget(null);renderer.render(R.sc,R.cam);renderer.shadowMap.enabled=sh;renderer.toneMappingExposure=ex;
    const g=R.cv.getContext('2d'),ch=Math.min(H,W*180/320)*.7,cw=ch*320/180;g.drawImage(el,(W-cw)/2,(H-ch)/2,cw,ch,0,0,320,180);
    scene.add(m.g);m.g.visible=false;(carPool[type]=carPool[type]||[]).push(m);return THUMB[key]=R.cv.toDataURL('image/jpeg',.86);}catch(e){console.warn('thumb',e);return '';}}
function openShop(id){shopOpen=id;freeMouse();keys.clear();renderShop();hud.shop.hidden=false;sfx('door');tutEvent('shop');}
function closeShop(){shopOpen=null;hud.shop.hidden=true;writeSave();backMouse();}
function renderShop(){const id=shopOpen;if(!id)return;const its=shopItems(id);hud.shop.querySelector('h3').textContent=SHOPS[id].n;hud.shop.querySelector('.nc-cash').textContent=fmt$(save.money);
  const ul=hud.shop.querySelector('.nc-items');ul.innerHTML='';its.forEach((it,i)=>{const b=document.createElement('button');b.type='button';const poor=it.p>save.money;b.disabled=!!it.dis||poor&&!it.label;
    b.innerHTML=`<span class="k">${i+1}</span>${it.img?`<img class="nc-carpic" alt="" src="${carThumb(it.img,PREM[it.img]?PREM[it.img].cols[0]:'#888888')}">`:''}<span class="t"><b></b><small></small></span><span class="p"></span>`;b.querySelector('b').textContent=it.n;b.querySelector('small').textContent=it.d||'';b.querySelector('.p').textContent=it.label||(it.p?fmt$(it.p):L('Miễn phí','Free'));
    if(it.img)b.classList.add('car');b.addEventListener('click',()=>buyItem(it));ul.appendChild(b);});}
function buyItem(it){if(it.dis)return;if(it.p>save.money){showPrompt(L('Không đủ tiền','Not enough money'),1.2);return;}save.money-=it.p;it.fn();sfx(it.p?'cash':'door');writeSave();renderShop();if(it.p)showPrompt(L('Đã mua: ','Bought: ')+it.n,1.4);}
function buyVehicle(k,cl){const col=cl||(PREM[k]?pick(PREM[k].cols):pick(CARC));save.garage.push({type:k,color:col});writeSave();closeShop();
  {const hg=houseGarage();if(hg)setWaypoint(hg.gdoor.x,hg.gdoor.z,L('Garage ','Garage · ')+L(hg.n[0],hg.n[1]));else if(SP.myGar)setWaypoint(SP.myGar.door.x,SP.myGar.door.z,L('Garage nhà bạn','Your garage'));}
  banner(VEH[k].n,L('Xe đã được đưa về garage nhà bạn · vào garage để lái','Delivered to your home garage · go in to drive it'),4);}
function ownCar(c){Object.defineProperty(c,'hp',{get:()=>100,set:()=>{},configurable:true});c.owned=c.owned||1;c.unbreak=1;return c;}
function garageSpawn(){if(!save.garage.length){showPrompt(L('Gara trống · mua xe ở Nexus Motors','Garage is empty · buy cars at Nexus Motors'),1.8);return;}
  save.gIdx=((save.gIdx|0)+1)%save.garage.length;const o=save.garage[save.gIdx];for(const c of cars.slice())if(c.owned&&c!==P.car&&c.kind==='parked'&&hyp(c.x-homeCar.x,c.z-homeCar.z)<14)removeCar(c);
  const c=newCar(o.type,SP.garage.x,SP.garage.z,SP.garage.h,'parked',o.color);c.driver=false;ownCar(c);c.owned=save.gIdx+1;if(o.tuned){c.tuned=true;c.spec.max*=1.15;c.spec.acc*=1.15;}showPrompt(L('Đã lấy ','Pulled out ')+VEH[o.type].n+' · '+(save.gIdx+1)+'/'+save.garage.length,1.6);}
const APT_PRICE=50000;
SHOPS.wardrobe={n:'Tủ quần áo',kind:'clothes',own:true};
/* ---------- interiors: house, hospital, bank (built far east of the map, entered through doors) ---------- */
const ROOMS={},IM=[],IE=[];
/* ---------- interior textures: drawn once on canvases ---------- */
const ITS=MOBILE?256:512;
const shade=(hex,l)=>{const c=new T.Color(hex),o={};c.getHSL(o);c.setHSL(o.h,o.s,clamp(o.l+l/100,0,1));return '#'+c.getHexString();};
function grain(g,w,h,n,a){for(let i=0;i<n;i++){g.fillStyle=Math.random()<.5?`rgba(0,0,0,${Math.random()*a})`:`rgba(255,255,255,${Math.random()*a})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2);}}
function plankTex(base,dark,rows){return makeTex(ITS,ITS,(g,w,h)=>{rows=rows||6;const rh=h/rows;g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let r=0;r<rows;r++){let x=-Math.random()*w*.6;while(x<w){const len=w*(.38+Math.random()*.45);g.fillStyle=shade(base,rnd(-7,6));g.fillRect(x,r*rh,len,rh);
    for(let k=0;k<14;k++){g.strokeStyle=`rgba(40,20,5,${.05+Math.random()*.09})`;g.lineWidth=.6+Math.random();g.beginPath();const y=r*rh+Math.random()*rh;g.moveTo(x,y);g.bezierCurveTo(x+len*.3,y+rnd(-2,2),x+len*.7,y+rnd(-2,2),x+len,y+rnd(-1.5,1.5));g.stroke();}
    if(Math.random()<.35){g.fillStyle='rgba(60,30,10,.25)';g.beginPath();g.ellipse(x+len*Math.random(),r*rh+rh/2,rnd(3,7),rnd(1.5,3),0,0,6.28);g.fill();}
    g.fillStyle=dark;g.fillRect(x,r*rh,1.6,rh);x+=len;}
    g.fillStyle=dark;g.fillRect(0,r*rh,w,1.4);}grain(g,w,h,1200,.05);});}
function tileTex(base,grout,n,v){return makeTex(ITS,ITS,(g,w,h)=>{g.fillStyle=grout;g.fillRect(0,0,w,h);const s=w/n,gp=Math.max(1.5,w/170);
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){g.fillStyle=shade(base,rnd(-v,v));g.fillRect(i*s+gp/2,j*s+gp/2,s-gp,s-gp);const gr=g.createLinearGradient(i*s,j*s,i*s+s,j*s+s);gr.addColorStop(0,'rgba(255,255,255,.07)');gr.addColorStop(1,'rgba(0,0,0,.05)');g.fillStyle=gr;g.fillRect(i*s+gp/2,j*s+gp/2,s-gp,s-gp);}
  grain(g,w,h,900,.035);});}
function marbleTex(base,vein,n){return makeTex(ITS,ITS,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let k=0;k<7;k++){const gr=g.createRadialGradient(rnd(0,w),rnd(0,h),0,rnd(0,w),rnd(0,h),w*.6);gr.addColorStop(0,'rgba(255,255,255,.08)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);}
  for(let k=0;k<(n||30);k++){g.strokeStyle=vein;g.globalAlpha=.06+Math.random()*.3;g.lineWidth=.5+Math.random()*2;g.beginPath();let x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);
    for(let s=0;s<7;s++){const nx=x+rnd(-w*.2,w*.2),ny=y+rnd(-h*.12,h*.22);g.quadraticCurveTo((x+nx)/2+rnd(-25,25),(y+ny)/2+rnd(-25,25),nx,ny);x=nx;y=ny;}g.stroke();}
  g.globalAlpha=1;g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=2;g.strokeRect(0,0,w,h);grain(g,w,h,700,.03);});}
function plasterTex(base){return makeTex(ITS,ITS,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let k=0;k<40;k++){const gr=g.createRadialGradient(rnd(0,w),rnd(0,h),0,rnd(0,w),rnd(0,h),rnd(20,90));gr.addColorStop(0,Math.random()<.5?'rgba(0,0,0,.025)':'rgba(255,255,255,.04)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);}grain(g,w,h,2200,.035);});}
function wallpaperTex(base,ink){return makeTex(ITS,ITS,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);const s=w/4;
  for(let i=0;i<4;i++){g.fillStyle='rgba(255,255,255,.07)';g.fillRect(i*s,0,s/2,h);}
  g.fillStyle=ink;g.globalAlpha=.16;for(let i=0;i<4;i++)for(let j=0;j<4;j++){const cx=i*s+s/2+(j%2?s/2:0),cy=j*s+s/2;g.beginPath();g.ellipse(cx%w,cy,s*.08,s*.2,0,0,6.28);g.fill();g.beginPath();g.ellipse(cx%w,cy,s*.2,s*.06,0,0,6.28);g.fill();}
  g.globalAlpha=1;grain(g,w,h,1500,.03);});}
function ceilTileTex(base){return makeTex(ITS,ITS,(g,w,h)=>{g.fillStyle='#cfd2d4';g.fillRect(0,0,w,h);const s=w/2;
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){g.fillStyle=base;g.fillRect(i*s+3,j*s+3,s-6,s-6);g.fillStyle='rgba(0,0,0,.08)';for(let k=0;k<260;k++)g.fillRect(i*s+6+Math.random()*(s-12),j*s+6+Math.random()*(s-12),1.4,1.4);}});}
function carpetTex(base,border){return makeTex(ITS,ITS,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);grain(g,w,h,9000,.08);if(border){g.strokeStyle=border;g.lineWidth=w*.03;g.strokeRect(w*.03,h*.03,w*.94,h*.94);g.lineWidth=w*.008;g.strokeRect(w*.09,h*.09,w*.82,h*.82);}},{});}
function fabricTex(base){return makeTex(ITS/2,ITS/2,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let y=0;y<h;y+=2){g.fillStyle=`rgba(0,0,0,${.04+Math.random()*.04})`;g.fillRect(0,y,w,1);}for(let x=0;x<w;x+=3){g.fillStyle=`rgba(255,255,255,${.02+Math.random()*.03})`;g.fillRect(x,0,1,h);}grain(g,w,h,800,.05);});}
function stoneTex(base){return makeTex(ITS,ITS,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);const rh=h/4;for(let r=0;r<4;r++){const off=r%2?w/4:0;for(let c=-1;c<3;c++){const x=c*w/2+off;g.fillStyle=shade(base,rnd(-4,4));g.fillRect(x+2,r*rh+2,w/2-4,rh-4);}}grain(g,w,h,3000,.05);g.strokeStyle='rgba(0,0,0,.12)';for(let r=0;r<=4;r++){g.beginPath();g.moveTo(0,r*rh);g.lineTo(w,r*rh);g.stroke();}});}
function viewTex(night){return makeTex(512,256,(g,w,h)=>{const sk=g.createLinearGradient(0,0,0,h);sk.addColorStop(0,'#7fb2e6');sk.addColorStop(.62,'#d6e8f4');sk.addColorStop(1,'#e9dcc4');g.fillStyle=sk;g.fillRect(0,0,w,h);
  for(let k=0;k<5;k++){g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.ellipse(rnd(0,w),rnd(15,70),rnd(30,70),rnd(6,12),0,0,6.28);g.fill();}
  let x=0;while(x<w){const bw=rnd(24,60),bh=rnd(50,150);g.fillStyle=shade('#8a96a6',rnd(-10,8));g.fillRect(x,h-bh,bw,bh);g.fillStyle='rgba(255,255,255,.28)';for(let yy=h-bh+8;yy<h-10;yy+=10)for(let xx=x+5;xx<x+bw-6;xx+=8)if(Math.random()<.6)g.fillRect(xx,yy,4,5);x+=bw+rnd(2,10);}
  for(let k=0;k<9;k++){g.fillStyle=shade('#3f6b3a',rnd(-8,8));g.beginPath();g.arc(rnd(0,w),h-rnd(0,10),rnd(14,30),0,6.28);g.fill();}},{repeat:false});}
function paintingTex(seed){return makeTex(256,192,(g,w,h)=>{const P=[['#1d3557','#457b9d','#e63946','#f1faee'],['#264653','#2a9d8f','#e9c46a','#f4a261'],['#3d405b','#81b29a','#f2cc8f','#e07a5f']][seed%3];
  const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,P[1]);gr.addColorStop(1,P[0]);g.fillStyle=gr;g.fillRect(0,0,w,h);
  if(seed%3===0){g.fillStyle=P[3];g.beginPath();g.arc(w*.7,h*.32,26,0,6.28);g.fill();g.fillStyle=P[0];g.beginPath();g.moveTo(0,h);g.lineTo(w*.35,h*.45);g.lineTo(w*.6,h*.75);g.lineTo(w*.8,h*.5);g.lineTo(w,h);g.fill();}
  else for(let k=0;k<14;k++){g.fillStyle=P[k%4];g.globalAlpha=.75;g.fillRect(rnd(0,w),rnd(0,h),rnd(15,70),rnd(15,70));}g.globalAlpha=1;},{repeat:false});}
function screenTex(kind){return makeTex(256,160,(g,w,h)=>{if(kind==='tv'){const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#14325c');gr.addColorStop(1,'#2a9d8f');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.9)';g.font='700 26px Inter,sans-serif';g.fillText('NEXUS TV',18,42);g.font='15px Inter,sans-serif';g.fillText('Bản tin thành phố 18:00',18,68);g.fillStyle='#e63946';g.fillRect(0,h-28,w,28);g.fillStyle='#fff';g.font='700 14px Inter,sans-serif';g.fillText('TRỰC TIẾP · Giao thông thông thoáng',10,h-10);}
  else if(kind==='ecg'){g.fillStyle='#03120c';g.fillRect(0,0,w,h);g.strokeStyle='#38ff8a';g.lineWidth=2.5;g.beginPath();let x=0;g.moveTo(0,90);while(x<w){g.lineTo(x+20,90);g.lineTo(x+26,70);g.lineTo(x+31,120);g.lineTo(x+36,40);g.lineTo(x+42,95);g.lineTo(x+60,90);x+=60;}g.stroke();g.fillStyle='#38ff8a';g.font='700 26px Inter,sans-serif';g.fillText('72',w-56,34);}
  else if(kind==='atm'){g.fillStyle='#0b3d63';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font='700 22px Inter,sans-serif';g.fillText('NEXUS BANK',20,40);g.font='15px Inter,sans-serif';g.fillText('Vui lòng đưa thẻ vào',20,80);g.fillStyle='#ffc93d';g.fillRect(20,100,w-40,6);}
  else{g.fillStyle='#e8eef5';g.fillRect(0,0,w,h);g.fillStyle='#2f6fa6';g.fillRect(0,0,w,22);for(let y=34;y<h-8;y+=14){g.fillStyle='rgba(0,0,0,.25)';g.fillRect(12,y,rnd(80,w-30),6);}}},{repeat:false});}
/* materials by key; map:null means plain colour */
const ITX={
  oak:{map:plankTex('#b07a45','#5e3a18'),r:.48},walnut:{map:plankTex('#5d3b22','#26150a',10),r:.4},
  tileW:{map:tileTex('#e9edf0','#b7c0c6',4,2.5),r:.28},tileK:{map:tileTex('#d9d3c7','#8f877a',6,4),r:.3},
  lawn:{map:makeTex(ITS,ITS,(g,w,h)=>{for(let i=0;i<4;i++){g.fillStyle=i%2?'#4f8f3a':'#5c9e44';g.fillRect(0,i*h/4,w,h/4);}for(let k=0;k<4000;k++){g.fillStyle=Math.random()<.5?'rgba(20,60,10,.18)':'rgba(190,230,140,.14)';g.fillRect(Math.random()*w,Math.random()*h,1.5,3);}}),r:.95},
  paving:{map:makeTex(ITS,ITS,(g,w,h)=>{g.fillStyle='#cfc6b4';g.fillRect(0,0,w,h);const t=w/4;for(let i=0;i<4;i++)for(let j=0;j<4;j++){const o=(j%2)*t/2;g.fillStyle=['#d8d0bf','#c9bfac','#ddd5c6'][(i+j)%3];g.fillRect(i*t+o+3,j*t+3,t-6,t-6);}}),r:.8},
  luxFloor:{map:makeTex(ITS,ITS,(g,w,h)=>{const t=w/2;for(let i=0;i<2;i++)for(let j=0;j<2;j++){g.fillStyle=(i+j)%2?'#f6f2ea':'#efe9dd';g.fillRect(i*t,j*t,t,t);g.strokeStyle='rgba(120,110,95,.18)';g.lineWidth=1.4;for(let v=0;v<5;v++){g.beginPath();let x=i*t+Math.random()*t,y=j*t+Math.random()*t;g.moveTo(x,y);for(let q=0;q<6;q++){x+=rnd(-30,30);y+=rnd(-30,30);g.lineTo(x,y);}g.stroke();}}
    g.strokeStyle='#c9a227';g.lineWidth=w/90;for(let q=0;q<=2;q++){g.beginPath();g.moveTo(q*t,0);g.lineTo(q*t,h);g.stroke();g.beginPath();g.moveTo(0,q*t);g.lineTo(w,q*t);g.stroke();}
    g.fillStyle='#1c1d21';for(let q=0;q<=2;q++)for(let r=0;r<=2;r++){g.beginPath();const x=q*t,y=r*t,d=w/22;g.moveTo(x,y-d);g.lineTo(x+d,y);g.lineTo(x,y+d);g.lineTo(x-d,y);g.fill();}}),r:.06},
  herring:{map:makeTex(ITS,ITS,(g,w,h)=>{g.fillStyle='#6b4423';g.fillRect(0,0,w,h);const pw=w/16,pl=w/4;g.save();g.translate(w/2,h/2);g.rotate(Math.PI/4);for(let i=-12;i<12;i++)for(let j=-12;j<12;j++){const x=i*pl/2,y=j*pw*2+(i%2?pw:0);const c=['#8a5a32','#7a4c28','#9a6a3c','#704522'][(i*7+j*3&3)];g.fillStyle=c;if(i%2)g.fillRect(x,y,pw,pl*.5);else g.fillRect(x,y,pl*.5,pw);g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;if(i%2)g.strokeRect(x,y,pw,pl*.5);else g.strokeRect(x,y,pl*.5,pw);}g.restore();}),r:.32},
  luxWall:{map:makeTex(ITS,ITS,(g,w,h)=>{g.fillStyle='#f1eadc';g.fillRect(0,0,w,h);const m=w*.08;g.strokeStyle='rgba(0,0,0,.12)';g.lineWidth=w/60;g.strokeRect(m,m,w-2*m,h-2*m);g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=w/120;g.strokeRect(m+w/50,m+w/50,w-2*m-w/25,h-2*m-w/25);g.strokeStyle='#c9a227';g.lineWidth=w/256;g.strokeRect(m+w/22,m+w/22,w-2*m-w/11,h-2*m-w/11);}),r:.7},
  velvetG:{map:fabricTex('#1f4d3a'),r:.9},velvetR:{map:fabricTex('#6d1a2a'),r:.9},leather:{map:fabricTex('#c9a27a'),r:.55},
  marble:{map:marbleTex('#efe8dc','#7d6f5e'),r:.1},marbleDk:{map:marbleTex('#2f3237','#bdb5a6',22),r:.12},marbleTop:{map:marbleTex('#f4f1ec','#8b8b8b',18),r:.12},
  plaster:{map:plasterTex('#f2eee6'),r:.95},plasterW:{map:plasterTex('#f4f6f7'),r:.9},mint:{map:plasterTex('#a8d5c2'),r:.7},
  paper:{map:wallpaperTex('#e8dcc4','#8a6a3a'),r:.92},stone:{map:stoneTex('#e2d6bf'),r:.75},
  ceilT:{map:ceilTileTex('#f1f1ef'),r:.95},carpet:{map:carpetTex('#8f1a20','#d4a640'),r:1},rug:{map:carpetTex('#3e5a7a','#d9c7a3'),r:1},rugB:{map:carpetTex('#7a5a3e','#e8d8b8'),r:1},
  sofa:{map:fabricTex('#46596e'),r:.95},blanket:{map:fabricTex('#2f6fa6'),r:.95},teal:{map:fabricTex('#4fa3a5'),r:.95},curtain:{map:fabricTex('#c9b48f'),r:.95},curtainH:{map:fabricTex('#8fc7c1'),r:.95},
  white:{c:'#f4f4f2',r:.55},offwhite:{c:'#e9e6df',r:.6},cab:{c:'#f0ece4',r:.45},dark:{c:'#1b1d21',r:.35},black:{c:'#0b0c0e',r:.18,m:.2},
  steel:{c:'#b9c0c8',r:.32,m:.9},chrome:{c:'#eef1f4',r:.12,m:1},gold:{c:'#d8aa45',r:.22,m:1},brass:{c:'#b9873a',r:.3,m:1},
  red:{c:'#b3202a',r:.6},blue:{c:'#2a5ca8',r:.5},green:{c:'#2f7a46',r:.8},leaf:{c:'#3d7a3a',r:.85},pot:{c:'#a8653e',r:.8},paperW:{c:'#fbfbf8',r:.9},
};
const IMAT={};
function imat(k){if(IMAT[k])return IMAT[k];const d=ITX[k];const m=new T.MeshStandardMaterial({map:d.map||null,color:d.map?0xffffff:lin(d.c),roughness:d.r,metalness:d.m||0});if(d.map)d.map.anisotropy=8;return IMAT[k]=m;}
const IB={},ICY={};
/* textured box; ts = metres per texture repeat; bottom face only when asked */
function itb(k,x0,x1,y0,y1,z0,z1,o){o=o||{};y0+=IY;y1+=IY;const ts=o.ts||1.2,gb=IB[k]||(IB[k]=new GB());gb.box(x0,x1,y0,y1,z0,z1,{uw:ts,uh:ts,ts,top:o.noTop?null:undefined});
  if(o.bot)gb.quad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],[[x0/ts,z0/ts],[x1/ts,z0/ts],[x1/ts,z1/ts],[x0/ts,z1/ts]]);
  if(o.col)addCol({t:'b',x0,x1,z0,z1,h:y1,hl:IHL});}
function ceilQ(k,x0,x1,y,z0,z1,ts){ts=ts||1.2;(IB[k]||(IB[k]=new GB())).quad([x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],[0,-1,0],[[x0/ts,z0/ts],[x1/ts,z0/ts],[x1/ts,z1/ts],[x0/ts,z1/ts]]);}
function cyl(k,x,y0,y1,z,r0,r1,seg,ax){y0+=IY;y1+=IY;const g=new T.CylinderGeometry(r1==null?r0:r1,r0,y1-y0,seg||18);if(ax==='x')g.rotateZ(Math.PI/2);if(ax==='z')g.rotateX(Math.PI/2);g.translate(x,ax?y0:(y0+y1)/2,z);(ICY[k]||(ICY[k]=[])).push(g);}
function sph(k,x,y,z,r,sy){y+=IY;const g=new T.SphereGeometry(r,14,10);if(sy)g.scale(1,sy,1);g.translate(x,y,z);(ICY[k]||(ICY[k]=[])).push(g);}
function ibox(x0,x1,y0,y1,z0,z1,color,col){y0+=IY;y1+=IY;IM.push({geo:_bx.g||(_bx.g=new T.BoxGeometry(1,1,1)),pos:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],scale:[x1-x0,y1-y0,z1-z0],color});if(col)addCol({t:'b',x0,x1,z0,z1,h:y1,hl:IHL});}
const IGLOW=[];/* emissive planes: [texture or colour, x,y,z, w,h, ry, strength] */
function glow(src,x,y,z,w,h,ry,k){IGLOW.push([src,x,y+IY,z,w,h,ry||0,k==null?1:k]);}
const VIEW=viewTex();
/* a window on a wall: frame, sill, outdoor view and curtains. side: 'n' (z0 wall), 'w' (x0), 'e' (x1) */
function iwin(R,side,a,y0,w,h,curt){const f='white',t=.08;
  if(side==='n'){const z=R.z0;glow(VIEW,a,y0+h/2,z+.02,w,h,0,.95);itb(f,a-w/2-t,a+w/2+t,y0-t,y0,z,z+.14);itb(f,a-w/2-t,a+w/2+t,y0+h,y0+h+t,z,z+.06);itb(f,a-w/2-t,a-w/2,y0,y0+h,z,z+.06);itb(f,a+w/2,a+w/2+t,y0,y0+h,z,z+.06);itb(f,a-.025,a+.025,y0,y0+h,z,z+.05);
    if(curt){itb(curt,a-w/2-.55,a-w/2-.05,.1,y0+h+.25,z+.08,z+.2);itb(curt,a+w/2+.05,a+w/2+.55,.1,y0+h+.25,z+.08,z+.2);cyl('brass',a,y0+h+.3,y0+h+.3+w+1.4,z+.16,.02,.02,8,'x');}}
  else{const x=side==='w'?R.x0:R.x1,s=side==='w'?1:-1,ry=side==='w'?Math.PI/2:-Math.PI/2;glow(VIEW,x+s*.02,y0+h/2,a,w,h,ry,.95);
    itb(f,Math.min(x,x+s*.14),Math.max(x,x+s*.14),y0-t,y0,a-w/2-t,a+w/2+t);itb(f,Math.min(x,x+s*.06),Math.max(x,x+s*.06),y0+h,y0+h+t,a-w/2-t,a+w/2+t);
    itb(f,Math.min(x,x+s*.06),Math.max(x,x+s*.06),y0,y0+h,a-w/2-t,a-w/2);itb(f,Math.min(x,x+s*.06),Math.max(x,x+s*.06),y0,y0+h,a+w/2,a+w/2+t);
    if(curt){itb(curt,Math.min(x+s*.08,x+s*.2),Math.max(x+s*.08,x+s*.2),.1,y0+h+.25,a-w/2-.55,a-w/2-.05);itb(curt,Math.min(x+s*.08,x+s*.2),Math.max(x+s*.08,x+s*.2),.1,y0+h+.25,a+w/2+.05,a+w/2+.55);}}}
function pframe(tex,x,y,z,w,h,ry){glow(tex,x,y,z,w,h,ry,.85);const s=Math.sin(ry),c=Math.cos(ry),d=.05;
  /* simple dark frame drawn as four thin boxes facing the room */
  if(Math.abs(s)<.5){const za=z-.03,zb=z+.04;itb('walnut',x-w/2-.06,x+w/2+.06,y-h/2-.06,y-h/2,za,zb,{bot:1});itb('walnut',x-w/2-.06,x+w/2+.06,y+h/2,y+h/2+.06,za,zb);itb('walnut',x-w/2-.06,x-w/2,y-h/2,y+h/2,za,zb);itb('walnut',x+w/2,x+w/2+.06,y-h/2,y+h/2,za,zb);}
  else{const a=Math.min(x,x+d*s),b=Math.max(x,x+d*s);itb('walnut',a,b,y-h/2-.06,y-h/2,z-w/2-.06,z+w/2+.06);itb('walnut',a,b,y+h/2,y+h/2+.06,z-w/2-.06,z+w/2+.06);itb('walnut',a,b,y-h/2,y+h/2,z-w/2-.06,z-w/2);itb('walnut',a,b,y-h/2,y+h/2,z+w/2,z+w/2+.06);}}
function plant(x,z,s){s=s||1;cyl('pot',x,0,.45*s,z,.24*s,.3*s,16);cyl('dark',x,.42*s,.45*s,z,.27*s,.27*s,16);for(let k=0;k<5;k++)sph('leaf',x+rnd(-.18,.18)*s,(.75+k*.12)*s,z+rnd(-.18,.18)*s,(.26-k*.02)*s,1.2);addCol({t:'c',x,z,r:.3*s});}
/* room shell: floor, ceiling, four walls with a doorway on the z1 (front) side, skirting board and optional lower wainscot */
function room(id,cx,cz,w,d,h,o){const x0=cx-w/2,x1=cx+w/2,z0=cz-d/2,z1=cz+d/2,t=.3,dw=1.4,wa=o.wall,fl=o.floor;
  itb(fl,x0,x1,-.2,0,z0,z1,{ts:o.fts||1.6});if(!o.noCeil)ceilQ(o.ceil||'plaster',x0,x1,h,z0,z1,o.cts||1.2);
  itb(wa,x0-t,x0,0,h,z0,z1,{col:1,ts:o.wts});itb(wa,x1,x1+t,0,h,z0,z1,{col:1,ts:o.wts});itb(wa,x0,x1,0,h,z0-t,z0,{col:1,ts:o.wts});
  itb(wa,x0,cx-dw,0,h,z1,z1+t,{col:1,ts:o.wts});itb(wa,cx+dw,x1,0,h,z1,z1+t,{col:1,ts:o.wts});itb(wa,cx-dw,cx+dw,2.8,h,z1,z1+t,{ts:o.wts,bot:1});
  const sk=o.skirt||'walnut',sh=.12,e=.025;itb(sk,x0,x0+e,0,sh,z0,z1);itb(sk,x1-e,x1,0,sh,z0,z1);itb(sk,x0,x1,0,sh,z0,z0+e);itb(sk,x0,cx-dw,0,sh,z1-e,z1);itb(sk,cx+dw,x1,0,sh,z1-e,z1);
  if(o.wain){const wh=o.wainH||1.1,wk=o.wain;itb(wk,x0,x0+e*1.4,sh,wh,z0,z1);itb(wk,x1-e*1.4,x1,sh,wh,z0,z1);itb(wk,x0,x1,sh,wh,z0,z0+e*1.4);itb(wk,x0,cx-dw,sh,wh,z1-e*1.4,z1);itb(wk,cx+dw,x1,sh,wh,z1-e*1.4,z1);
    const rk=o.rail||sk;itb(rk,x0,x0+.06,wh,wh+.06,z0,z1);itb(rk,x1-.06,x1,wh,wh+.06,z0,z1);itb(rk,x0,x1,wh,wh+.06,z0,z0+.06);itb(rk,x0,cx-dw,wh,wh+.06,z1-.06,z1);itb(rk,cx+dw,x1,wh,wh+.06,z1-.06,z1);}
  if(o.crown){itb(o.crown,x0,x1,h-.1,h,z0,z0+.08,{bot:1});itb(o.crown,x0,x0+.08,h-.1,h,z0,z1,{bot:1});itb(o.crown,x1-.08,x1,h-.1,h,z0,z1,{bot:1});itb(o.crown,x0,x1,h-.1,h,z1-.08,z1,{bot:1});}
  /* door frame and mat */
  itb('walnut',cx-dw-.1,cx-dw,0,2.8,z1-.04,z1+t+.02);itb('walnut',cx+dw,cx+dw+.1,0,2.8,z1-.04,z1+t+.02);itb('walnut',cx-dw-.1,cx+dw+.1,2.8,2.9,z1-.04,z1+t+.02,{bot:1});
  ibox(cx-.9,cx+.9,0,.015,z1-.9,z1-.1,'#3b332b');
  return ROOMS[id]={x0,x1,z0,z1,h,door:{x:cx,z:z1-1.3},lights:[]};}
/* ======== HOUSE: bedroom corner, living room, kitchen ======== */
{const H=room('house',3000,0,14,12,3.2,{wall:'paper',floor:'oak',fts:1.8,wts:1.4,ceil:'plaster',crown:'white'}),x0=H.x0,x1=H.x1,z0=H.z0,z1=H.z1;
  // bedroom: double bed against the back wall, nightstands, lamp, picture, rug, wardrobe on the left wall
  itb('rugB',x0+.4,x0+3.9,0,.012,z0+1.4,z0+4.6,{ts:3.5});
  itb('walnut',x0+.5,x0+2.6,0,1.15,z0+.05,z0+.16,{col:1});itb('walnut',x0+.5,x0+2.6,0,.32,z0+.16,z0+2.5,{col:1});
  itb('white',x0+.55,x0+2.55,.32,.56,z0+.18,z0+2.45);itb('blanket',x0+.52,x0+2.58,.5,.62,z0+.85,z0+2.48,{ts:.8});itb('blanket',x0+.52,x0+2.58,.2,.6,z0+2.42,z0+2.5,{ts:.8});
  itb('paperW',x0+.65,x0+1.5,.56,.72,z0+.24,z0+.7);itb('paperW',x0+1.6,x0+2.45,.56,.72,z0+.24,z0+.7);
  for(const nx of[x0+2.7]){itb('walnut',nx,nx+.55,0,.55,z0+.06,z0+.5,{col:1});itb('dark',nx+.03,nx+.52,.3,.32,z0+.47,z0+.5);cyl('brass',nx+.28,.55,.95,z0+.26,.05,.025,10);cyl('offwhite',nx+.28,.92,1.15,z0+.26,.18,.12,16);glow('#ffd59a',nx+.28,1.03,z0+.26,.001,.001,0,0);}
  pframe(paintingTex(0),x0+1.55,1.85,z0+.03,1.3,.85,0);
  H.bed={x:x0+3.2,z:z0+1.8};
  itb('walnut',x0+.02,x0+.66,0,2.3,z0+3.1,z0+4.9,{col:1});itb('dark',x0+.66,x0+.68,.1,2.2,z0+3.99,z0+4.01);cyl('brass',x0+.7,1.1,1.3,z0+3.9,.015,.015,8);cyl('brass',x0+.7,1.1,1.3,z0+4.1,.015,.015,8);
  H.wardrobe={x:x0+1.3,z:z0+4};
  iwin(H,'w',z0+6.6,.95,1.5,1.35,'curtain');
  // bookshelf divider between bedroom and living room
  itb('walnut',x0+4.4,x0+4.75,0,2,z0+.05,z0+2.4,{col:1});
  for(let r=0;r<4;r++){itb('walnut',x0+4.4,x0+4.75,.05+r*.5,.08+r*.5,z0+.05,z0+2.4);let z=z0+.12;while(z<z0+2.3){const bw=rnd(.04,.09),bh=rnd(.24,.38);ibox(x0+4.45,x0+4.7,.08+r*.5,.08+r*.5+bh,z,z+bw,pick(['#8b2d2d','#2d4f8b','#3c6e47','#c9a227','#6b4a8b','#e6e0d0','#2b2b2b']));z+=bw+.01;}}
  // living room: TV wall, sofa, coffee table, floor lamp, plant
  itb('rug',x0+5.2,x0+9.6,0,.012,z0+2.6,z0+6.2,{ts:4.4});
  itb('walnut',x0+5.4,x0+8.8,0,.5,z0+.08,z0+.55,{col:1});itb('dark',x0+5.45,x0+8.75,.12,.4,z0+.54,z0+.56);
  itb('black',x0+5.6,x0+8.6,.9,2.6,z0+.07,z0+.13);glow(screenTex('tv'),x0+7.1,1.75,z0+.14,2.85,1.6,0,.9);
  itb('sofa',x0+5.2,x0+9.2,0,.45,z0+6.1,z0+7.1,{col:1,ts:.9});itb('sofa',x0+5.2,x0+9.2,.45,1.05,z0+6.85,z0+7.15,{ts:.9});itb('sofa',x0+5.05,x0+5.35,0,.75,z0+6.1,z0+7.15,{ts:.9});itb('sofa',x0+9.05,x0+9.35,0,.75,z0+6.1,z0+7.15,{ts:.9});
  for(let k=0;k<3;k++)itb('sofa',x0+5.4+k*1.25,x0+6.55+k*1.25,.45,.6,z0+6.15,z0+6.85,{ts:.9});
  itb('walnut',x0+6.1,x0+8.3,.38,.44,z0+3.6,z0+4.7,{col:1,bot:1});for(const[a,b]of[[x0+6.2,z0+3.7],[x0+8.15,z0+3.7],[x0+6.2,z0+4.55],[x0+8.15,z0+4.55]])itb('walnut',a,a+.06,0,.38,b,b+.06);
  cyl('dark',x0+9.8,0,.03,z0+7.4,.18,.18,16);cyl('brass',x0+9.8,.03,1.55,z0+7.4,.018,.018,8);cyl('offwhite',x0+9.8,1.5,1.82,z0+7.4,.22,.15,18);
  plant(x0+9.9,z0+.6,1.1);
  iwin(H,'n',x0+10.1,1.05,1.1,1.3,'curtain');
  // kitchen: L counter, sink, stove, hood, upper cabinets, fridge, dining table
  const kx=x1-.68;
  itb('cab',kx,x1,0,.86,z0+.05,z0+4.6,{col:1});itb('marbleTop',kx-.04,x1,.86,.9,z0+.05,z0+4.6,{ts:1});
  itb('cab',x1-3.3,x1,0,.86,z0+.05,z0+.7,{col:1});itb('marbleTop',x1-3.3,x1,.86,.9,z0+.05,z0+.74,{ts:1});
  for(let z=z0+.8;z<z0+4.5;z+=.6)itb('dark',kx-.005,kx,.1,.8,z,z+.005);for(let x=x1-3.2;x<x1-.7;x+=.6)itb('dark',x,x+.005,.1,.8,z0+.7,z0+.705);
  itb('steel',kx+.08,x1-.08,.82,.9,z0+2.2,z0+2.9);cyl('chrome',x1-.12,.9,1.25,z0+2.55,.02,.02,8);
  itb('black',x1-2.9,x1-1.9,.9,.92,z0+.12,z0+.66);for(const[a,b]of[[x1-2.65,z0+.27],[x1-2.15,z0+.27],[x1-2.65,z0+.52],[x1-2.15,z0+.52]])cyl('dark',a,.92,.93,b,.1,.1,14);
  itb('steel',x1-3,x1-1.8,1.65,1.95,z0+.05,z0+.55,{bot:1});
  itb('cab',kx+.25,x1,1.5,2.3,z0+.05,z0+4.6,{bot:1});itb('cab',x1-3.3,x1-.68,1.5,2.3,z0+.05,z0+.38,{bot:1});
  itb('tileK',kx+.001,x1,.9,1.5,z0+.05,z0+4.6,{ts:.6});itb('tileK',x1-3.3,x1,.9,1.5,z0+.05,z0+.06,{ts:.6});
  itb('steel',x1-.85,x1-.05,0,1.95,z0+5.1,z0+5.95,{col:1});itb('dark',x1-.86,x1-.85,1.2,1.21,z0+5.1,z0+5.95);cyl('chrome',x1-.9,.5,1.1,z0+5.2,.015,.015,8);cyl('chrome',x1-.9,1.35,1.8,z0+5.2,.015,.015,8);
  H.fridge={x:x1-1.7,z:z0+5.5};
  itb('oak',x1-3.6,x1-1.8,.74,.78,z0+7.4,z0+8.6,{col:1,bot:1,ts:1});for(const[a,b]of[[x1-3.5,z0+7.5],[x1-1.96,z0+7.5],[x1-3.5,z0+8.44],[x1-1.96,z0+8.44]])itb('walnut',a,a+.06,0,.74,b,b+.06);
  for(const[a,b,s]of[[x1-3.2,z0+7.05,-1],[x1-2.3,z0+7.05,-1],[x1-3.2,z0+8.95,1],[x1-2.3,z0+8.95,1]]){itb('walnut',a-.22,a+.22,.44,.48,b-.22,b+.22,{bot:1});itb('walnut',a-.22,a+.22,.48,.95,b+s*.2,b+s*.24);}
  cyl('dark',x1-2.7,2.4,3.2,z0+8,.006,.006,6);cyl('brass',x1-2.7,2.25,2.42,z0+8,.26,.08,18);
  glow('#fff1d6',x1-2.7,2.24,z0+8,.001,.001,0,0);
  H.lights=[[x0+2.2,2.5,z0+2.6,.85,'#ffcf96',9],[x0+7.2,2.9,z0+4.2,1.15,'#ffe6c4',12],[x1-2.4,2.6,z0+4.8,1,'#fff0d8',10]];
  for(const p of[[x0+7.2,z0+4.2],[x1-2.2,z0+2.6]])IE.push([p[0],H.h-.04,p[1]]);}
/* ======== HOSPITAL: reception, waiting area, four-bed ward ======== */
{const R=room('hospital',3100,0,24,16,3.6,{wall:'plasterW',floor:'tileW',fts:1.2,wts:1.6,ceil:'ceilT',cts:1.2,wain:'mint',wainH:1.15,rail:'steel',skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=3100;
  // reception desk with counter top, monitors and sign
  itb('white',cx-4,cx+4,0,1.1,z0+5,z0+6,{col:1});itb('oak',cx-4.1,cx+4.1,1.1,1.16,z0+4.95,z0+6.25,{bot:1});itb('blue',cx-4.01,cx+4.01,.15,.35,z0+5.99,z0+6.01);
  itb('white',cx-3.6,cx+3.6,.72,.76,z0+4.3,z0+5,{bot:1});
  for(const x of[cx-2,cx+1.5]){itb('black',x-.35,x+.35,.86,1.3,z0+4.55,z0+4.6);glow(screenTex('doc'),x,1.08,z0+4.61,.64,.4,0,.9);itb('dark',x-.04,x+.04,.76,.86,z0+4.5,z0+4.6);}
  R.desk={x:cx,z:z0+7.2};
  sign('BỆNH VIỆN NEXUS',cx,2.75,z0+.04,0,6,.75,{fg:'#1f6f8b',size:72,w:1024,h:128});
  glow('#e63946',cx-3.8,2.75,z0+.05,.18,.55,0,1.2);glow('#e63946',cx-3.8,2.75,z0+.05,.55,.18,0,1.2);
  sign('TIẾP NHẬN',cx,1.45,z0+6.27,0,1.8,.36,{fg:'#ffffff',bg:'#2a5ca8',size:56,w:512,h:96});
  // four-bed ward against the back wall, curtains, IV poles, monitors
  for(let k=0;k<4;k++){const x=x0+2.6+k*2.6;
    itb('steel',x-.5,x+.5,.38,.5,z0+.3,z0+2.3,{col:1});for(const[a,b]of[[x-.45,z0+.35],[x+.4,z0+.35],[x-.45,z0+2.2],[x+.4,z0+2.2]])itb('steel',a,a+.05,0,.38,b,b+.05);
    itb('white',x-.48,x+.48,.5,.68,z0+.32,z0+2.28);itb('teal',x-.5,x+.5,.62,.72,z0+1.05,z0+2.3,{ts:.8});itb('paperW',x-.35,x+.35,.68,.8,z0+.4,z0+.8);
    itb('steel',x-.5,x+.5,.5,1.1,z0+.28,z0+.34);itb('chrome',x-.52,x-.49,.72,.98,z0+.9,z0+2);itb('chrome',x+.49,x+.52,.72,.98,z0+.9,z0+2);
    cyl('chrome',x+.75,0,1.9,z0+.6,.014,.014,8);sph('white',x+.75,1.82,z0+.6,.08,1.6);cyl('dark',x+.75,0,.03,z0+.6,.16,.16,12);
    itb('white',x-.95,x-.6,0,.75,z0+.2,z0+.6,{col:1});itb('dark',x-.92,x-.63,1.35,1.62,z0+.06,z0+.1);glow(screenTex('ecg'),x-.775,1.485,z0+.105,.27,.22,0,1);
    if(k<3){itb('curtainH',x+1.22,x+1.28,.25,2.7,z0+.1,z0+2.6);cyl('chrome',x+1.25,2.75,2.75+2.5,z0+1.35,.012,.012,8,'z');}}
  iwin(R,'w',z0+5,1.2,1.8,1.4,null);iwin(R,'w',z0+10.5,1.2,1.8,1.4,null);
  // waiting area chairs, table with magazines, plants, vending machine, water cooler
  for(let row=0;row<2;row++)for(let k=0;k<5;k++){const x=x1-8+k*1.15,z=z1-4.2+row*1.7;itb('steel',x-.5,x+.5,.4,.45,z-.28,z+.28,{col:1});itb('blue',x-.46,x+.46,.45,.52,z-.26,z+.26);itb('blue',x-.46,x+.46,.52,.95,z+.2,z+.28);itb('steel',x-.45,x-.41,0,.4,z-.2,z+.2);itb('steel',x+.41,x+.45,0,.4,z-.2,z+.2);}
  itb('oak',x1-2.2,x1-.4,.42,.46,z1-3.2,z1-2.4,{col:1,bot:1});itb('dark',x1-2.1,x1-.5,0,.42,z1-3.1,z1-2.5);ibox(x1-1.9,x1-1.4,.46,.48,z1-3,z1-2.7,'#d62828');ibox(x1-1.2,x1-.7,.46,.48,z1-2.95,z1-2.6,'#2a9d8f');
  plant(x1-.6,z1-.9,1.2);plant(x0+.6,z1-.9,1.2);
  itb('dark',x0+.1,x0+1.1,0,1.9,z1-3.5,z1-2.7,{col:1});glow('#bfe6ff',x0+1.11,1.15,z1-3.1,.7,1.2,Math.PI/2,.7);itb('chrome',x0+1.1,x0+1.12,.2,.35,z1-3.4,z1-2.8);
  itb('white',x0+.15,x0+.55,0,1.05,z1-5,z1-4.6,{col:1});cyl('blue',x0+.35,1.05,1.45,z1-4.8,.16,.16,14);
  pframe(paintingTex(2),x1-.03,1.9,z0+8.5,1.2,.8,-Math.PI/2);
  sign('PHÒNG CHỜ',x1-4.5,2.6,z1-.02,Math.PI,2.2,.42,{fg:'#ffffff',bg:'#2f7a46',size:56,w:512,h:96});
  sign('KHU ĐIỀU TRỊ',x0+5.3,3.05,z0+2.9,0,2.6,.4,{fg:'#ffffff',bg:'#1f6f8b',size:52,w:512,h:96});
  for(let x=x0+2;x<x1-1;x+=4)for(let z=z0+2;z<z1-1;z+=4)IE.push([x,R.h-.04,z]);
  R.lights=[[x0+6,3.3,z0+3,1.1,'#eef6ff',13],[cx+2,3.3,z0+5.5,1.1,'#f2f8ff',14],[x1-5,3.3,z1-4,1,'#f2f8ff',13]];}
/* ======== BANK: marble hall, teller counters, vault ======== */
{const B=room('bank',3200,0,30,22,6,{wall:'stone',floor:'marble',fts:2.2,wts:2.2,ceil:'plaster',cts:2,wain:'walnut',wainH:1.3,rail:'brass',crown:'stone'}),x0=B.x0,x1=B.x1,z0=B.z0,z1=B.z1,cx=3200;
  // dark marble border inlay and red carpet runner
  itb('marbleDk',x0,x1,0,.006,z0+9.6,z0+10,{ts:2});itb('marbleDk',x0,x1,0,.006,z1-1.6,z1-1.2,{ts:2});
  itb('carpet',cx-2,cx+2,0,.014,z0+10,z1-1.2,{ts:4});
  // teller counters: walnut body, marble top, glass screen with chrome frame, brass name plates
  for(let k=0;k<4;k++){const x=x0+4+k*7.3;itb('walnut',x-2.6,x+2.6,0,1.15,z0+8,z0+8.8,{col:1,ts:1.4});itb('marbleTop',x-2.65,x+2.65,1.15,1.2,z0+7.95,z0+8.9,{bot:1});
    itb('brass',x-2.6,x+2.6,.12,.16,z0+8.8,z0+8.83);
    itb('chrome',x-2.62,x-2.56,1.2,2.45,z0+8.38,z0+8.44);itb('chrome',x+2.56,x+2.62,1.2,2.45,z0+8.38,z0+8.44);itb('chrome',x-2.62,x+2.62,2.42,2.48,z0+8.38,z0+8.44,{bot:1});
    itb('brass',x-.35,x+.35,1.2,1.32,z0+8.75,z0+8.8);
    itb('oak',x-1.2,x+1.2,.74,.78,z0+6.2,z0+7.2,{col:1,bot:1});itb('black',x-.32,x+.32,.86,1.28,z0+6.5,z0+6.55);glow(screenTex('doc'),x,1.07,z0+6.56,.58,.38,0,.85);}
  // marble columns with base and capital
  for(const x of[x0+6,x1-6])for(const z of[z0+12,z0+17]){cyl('marble',x,.25,5.6,z,.5,.5,24);cyl('marbleDk',x,0,.25,z,.68,.68,24);cyl('marbleDk',x,5.6,6,z,.62,.5,24);addCol({t:'c',x,z,r:.62});}
  // vault: steel wall, big round door, spokes and bolts
  itb('steel',cx-4,cx+4,0,6,z0,z0+1.2,{col:1,ts:2});cyl('chrome',cx,2.3,2.3+.55,z0+1.2,2.15,2.15,40,'z');cyl('steel',cx,2.3,2.3+.6,z0+1.2,1.6,1.6,40,'z');
  cyl('dark',cx,2.3,2.3+.72,z0+1.2,.42,.42,20,'z');for(let k=0;k<4;k++){const a=k*Math.PI/4;const g=new T.BoxGeometry(2.1,.12,.12);g.rotateZ(a);g.translate(cx,2.3,z0+1.6);(ICY.chrome=ICY.chrome||[]).push(g);}
  for(let k=0;k<12;k++){const a=k/12*6.283;cyl('dark',cx+Math.cos(a)*1.9,2.3+Math.sin(a)*1.9,2.3+Math.sin(a)*1.9+.12,z0+1.5,.07,.07,8,'z');}
  B.vault={x:cx,z:z0+4};
  // sign, clock, chandeliers, rope stands, benches, ATMs, plants, cameras
  sign('NGÂN HÀNG NEXUS',cx,4.7,z0+1.25,0,7.5,.9,{fg:'#e9c46a',size:78,w:1024,h:128,glow:'rgba(233,196,106,.35)'});
  sign('NEXUS BANK',cx,4.7,z1-.02,Math.PI,5,.7,{fg:'#e9c46a',size:78,w:1024,h:128});
  cyl('brass',x1-.08,3.6,3.6+.08,z0+12,.42,.42,28,'x');glow(makeTex(128,128,(g)=>{g.fillStyle='#f8f4ea';g.beginPath();g.arc(64,64,62,0,6.28);g.fill();g.strokeStyle='#222';g.lineWidth=6;g.beginPath();g.moveTo(64,64);g.lineTo(64,22);g.moveTo(64,64);g.lineTo(96,70);g.stroke();for(let k=0;k<12;k++){const a=k/12*6.28;g.fillStyle='#222';g.fillRect(64+Math.cos(a)*50-2,64+Math.sin(a)*50-2,4,4);}},{repeat:false}),x1-.13,3.6,z0+12,.7,.7,-Math.PI/2,.8);
  for(const z of[z0+12.5,z0+18]){cyl('gold',cx,5.2,6,z,.015,.015,6);cyl('gold',cx,4.85,5.25,z,.55,.25,18);for(let k=0;k<8;k++){const a=k/8*6.283;sph('chrome',cx+Math.cos(a)*.62,4.8,z+Math.sin(a)*.62,.07);}glow('#ffe3b0',cx,4.86,z,.001,.001,0,0);}
  for(const s of[-1,1])for(let z=z0+11;z<z1-2;z+=2.4){const x=cx+s*2.4;cyl('gold',x,0,.95,z,.035,.035,10);cyl('gold',x,0,.04,z,.18,.18,16);sph('gold',x,1,z,.07);if(z+2.4<z1-2){const g=new T.CylinderGeometry(.03,.03,2.4,8);g.rotateX(Math.PI/2);g.translate(x,.86,z+1.2);(ICY.red=ICY.red||[]).push(g);}}
  for(const x of[x0+4,x1-4]){itb('walnut',x-1.6,x+1.6,.42,.5,z1-5.2,z1-4.6,{col:1,bot:1});itb('walnut',x-1.6,x+1.6,.5,1,z1-4.65,z1-4.55);itb('dark',x-1.5,x-1.4,0,.42,z1-5.1,z1-4.7);itb('dark',x+1.4,x+1.5,0,.42,z1-5.1,z1-4.7);}
  for(const x of[x0+1.2,x1-1.2]){itb('steel',x-.5,x+.5,0,1.9,z1-3.2,z1-2.6,{col:1});glow(screenTex('atm'),x,1.32,z1-2.59,.6,.38,0,.95);itb('dark',x-.3,x+.3,1,1.05,z1-2.6,z1-2.45);}
  plant(x0+1,z0+10.6,1.4);plant(x1-1,z0+10.6,1.4);plant(cx-3.2,z1-.9,1.2);plant(cx+3.2,z1-.9,1.2);
  for(const x of[x0+.5,x1-.5]){itb('dark',x-.15,x+.15,5.2,5.45,z0+9,z0+9.35,{bot:1});glow('#ff2a2a',x,5.3,z0+9.36,.03,.03,0,2);}
  pframe(paintingTex(0),x0+.03,3,z0+15,2.2,1.4,Math.PI/2);pframe(paintingTex(1),x1-.03,3,z0+17,2.2,1.4,-Math.PI/2);
  B.lights=[[cx,4.6,z0+12.5,1.25,'#ffd9a6',18],[cx,4.6,z0+18,1.1,'#ffdcaa',16],[cx,4.4,z0+4.5,.9,'#fff0dc',14]];}
/* ======== MORE INTERIORS: restaurant, police station, every shop, and shared rooms for the city's other buildings ======== */
const XROOM={food:'diner',mart:'mart',guns:'guns',gym:'gym',clothes:'plaza',cars:'cars'};
function sitPose(H,eat){H.root.rotation.x=0;H.hips.position.y=.5;H.legL.rotation.x=H.legR.rotation.x=-1.5;H.legL.rotation.z=.06;H.legR.rotation.z=-.06;H.knL.rotation.x=H.knR.rotation.x=1.5;H.spine.rotation.set(.06,0,0);H.armL.rotation.x=-.85;H.elL.rotation.x=-.55;
  if(eat!=null&&eat>=0){const k=.5+.5*Math.sin(eat);H.armR.rotation.x=-.95-.5*k;H.elR.rotation.x=-.7-1.25*k;H.head.rotation.x=.14-.12*k;}else{H.armR.rotation.x=-.85;H.elR.rotation.x=-.55;H.head.rotation.x=0;}H.head.rotation.y=0;}
const EXTRAS=[];
function extra(look,x,z,h,sit){const H=makeHuman(look);EXTRAS.push({H,x,z});H.root.position.set(x,0,z);H.root.rotation.y=h;if(sit)sitPose(H,-1);else{H.armL.rotation.x=H.armR.rotation.x=-.08;H.elL.rotation.x=H.elR.rotation.x=-.2;}return H;}
/* chair facing h (0:+z, PI:-z, PI/2:+x, -PI/2:-x); the seat goes into R.seats so the player can sit on it */
function chair(R,x,z,h,col,taken){const fx=Math.round(Math.sin(h)),fz=Math.round(Math.cos(h)),c=col||'walnut',w=.23;
  itb(c,x-w,x+w,.42,.48,z-w,z+w);for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])itb('dark',x+a*.19-.025,x+a*.19+.025,0,.42,z+b*.19-.025,z+b*.19+.025);
  const bx=x-fx*.21,bz=z-fz*.21;if(fz)itb(c,x-w,x+w,.48,1.02,bz-.03,bz+.03);else itb(c,bx-.03,bx+.03,.48,1.02,z-w,z+w);
  addCol({t:'c',x,z,r:.22,hl:IHL});const s={x,z,h,taken:!!taken,y:IY};R.seats.push(s);return s;}
function rtable(x,z,r,top){cyl(top||'oak',x,.73,.77,z,r,r,22);cyl('dark',x,.03,.73,z,.05,.05,8);cyl('dark',x,0,.03,z,.32,.32,14);addCol({t:'c',x,z,r:r+.05});}
function sofa(R,x,z,h,len,col){const fx=Math.round(Math.sin(h)),fz=Math.round(Math.cos(h)),c=col||'sofa';
  if(fz){itb(c,x-len/2,x+len/2,.1,.45,z-.45,z+.45,{col:1});const bz=z-fz*.36;itb(c,x-len/2,x+len/2,.45,.95,bz-.1,bz+.1);itb(c,x-len/2-.15,x-len/2,.1,.7,z-.45,z+.45);itb(c,x+len/2,x+len/2+.15,.1,.7,z-.45,z+.45);
    for(let k=0;k<Math.round(len/.8);k++){const sx=x-len/2+.4+k*(len/Math.round(len/.8));R.seats.push({x:sx,z:z+fz*.05,h,sofa:1,y:IY});}}
  else{itb(c,x-.45,x+.45,.1,.45,z-len/2,z+len/2,{col:1});const bx=x-fx*.36;itb(c,bx-.1,bx+.1,.45,.95,z-len/2,z+len/2);itb(c,x-.45,x+.45,.1,.7,z-len/2-.15,z-len/2);itb(c,x-.45,x+.45,.1,.7,z+len/2,z+len/2+.15);
    for(let k=0;k<Math.round(len/.8);k++){const sz=z-len/2+.4+k*(len/Math.round(len/.8));R.seats.push({x:x+fx*.05,z:sz,h,sofa:1});}}}
function act(R,x,z,r,txt,fn,ok){(R.acts||(R.acts=[])).push({x,z,r,txt,fn,ok,y:IHL!==undefined?IY:undefined});}
function menuTex(title,rows,bg,fg){return makeTex(512,384,(g,w,h)=>{g.fillStyle=bg||'#1d1f22';g.fillRect(0,0,w,h);g.fillStyle=fg||'#ffb703';g.font='800 44px Inter,sans-serif';g.textAlign='center';g.fillText(title,w/2,58);
  g.fillRect(40,74,w-80,3);g.font='600 27px Inter,sans-serif';rows.forEach((r,i)=>{g.textAlign='left';g.fillStyle='#f4f1ea';g.fillText(r[0],40,124+i*52);g.textAlign='right';g.fillStyle=fg||'#ffb703';g.fillText(r[1],w-40,124+i*52);});});}
function noticeTex(t1,t2,col){return makeTex(256,320,(g,w,h)=>{g.fillStyle='#f3ecd8';g.fillRect(0,0,w,h);g.fillStyle=col||'#8f1a20';g.font='800 40px Inter,sans-serif';g.textAlign='center';g.fillText(t1,w/2,52);
  g.fillStyle='#3a3a3a';g.fillRect(58,76,140,150);g.fillStyle='#c9b79a';g.beginPath();g.arc(128,130,34,0,7);g.fill();g.fillRect(86,170,84,56);g.fillStyle='#222';g.font='700 26px Inter,sans-serif';g.fillText(t2,w/2,268);});}
const LOOT={},DINERS=[];let curDoor=null;
/* ---- RESTAURANT: order at the counter, carry the tray, sit at a table and eat ---- */
{const R=room('diner',3300,0,22,16,3.4,{wall:'plasterW',floor:'tileK',fts:.9,wts:1.6,ceil:'plaster',wain:'red',wainH:1.05,rail:'white',skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=3300;R.seats=[];
  // kitchen behind the counter: stoves, hood, fridge, shelves with pots
  itb('steel',x0+.2,x1-.2,0,.92,z0+.1,z0+.8,{col:1});itb('dark',x0+.2,x1-.2,.92,.96,z0+.1,z0+.8);for(let k=0;k<4;k++){const x=cx-5+k*1.6;cyl('black',x,.96,.99,z0+.45,.16,.16,14);cyl('steel',x+.05,.99,1.2,z0+.45,.14,.12,14);}
  itb('steel',cx-6,cx+1,2.2,2.6,z0+.05,z0+1.1);itb('white',x1-2,x1-.3,0,2.1,z0+.1,z0+.85,{col:1});itb('chrome',x1-1.95,x1-1.9,.9,1.6,z0+.86,z0+.9);
  for(const y of[1.6,2.0])itb('walnut',x0+.4,x0+4,y,y+.04,z0+.05,z0+.4);for(let k=0;k<5;k++){cyl('steel',x0+.8+k*.7,1.64,1.84,z0+.22,.12,.12,12);cyl('red',x0+.8+k*.7,2.04,2.2,z0+.22,.1,.1,10);}
  // the counter with a glass food display, register and stools
  itb('red',cx-6,cx+6,0,1.0,z0+2.6,z0+3.4,{col:1});itb('marbleTop',cx-6.1,cx+6.1,1.0,1.06,z0+2.5,z0+3.5,{bot:1});itb('white',cx-6,cx+6,.12,.22,z0+3.39,z0+3.42);
  ibox(cx-4,cx+1,1.06,1.42,z0+2.7,z0+3.3,'#cfe8ef');for(let k=0;k<6;k++)ibox(cx-3.8+k*.8,cx-3.3+k*.8,1.07,1.16,z0+2.8,z0+3.2,['#c98b4a','#e9c46a','#a33b20','#f4f1ea','#6a994e','#d4a373'][k]);
  itb('black',cx+2.5,cx+3.1,1.06,1.3,z0+2.8,z0+3.2);glow('#38ff8a',cx+2.8,1.25,z0+3.21,.4,.1,0,1);
  for(let k=0;k<4;k++){const x=cx+3.8+k*.6;cyl('chrome',x,0,.72,z0+3.9,.035,.035,8);cyl('red',x,.72,.8,z0+3.9,.2,.2,14);}
  glow(menuTex('THỰC ĐƠN',[['Bánh mì thịt','$8'],['Cơm tấm sườn bì chả','$18'],['Phở bò tái','$25'],['Trà sữa trân châu','$12']]),cx-1,2.35,z0+1.13,2.6,1.6,0,1);
  sign('CƠM TẤM CÔ BA',cx+4.2,2.55,z0+1.12,0,3.2,.6,{fg:'#3a2000',bg:'#ffb703',size:64,w:1024,h:160});
  R.counter={x:cx-1,z:z0+4.3};act(R,cx-1,z0+4.2,2.3,()=>P.tray?L('Bạn đang cầm khay · ra bàn ngồi ăn','You are holding a tray · sit at a table'):L('Gọi món','Order food'),()=>{if(!P.tray)openShop('food');});
  extra(Object.assign(randomLook('ped'),{shirt:'#f4f1ea',pants:'#2b2b2b',cap:'#f4f1ea',jacket:null}),cx-1,z0+1.9,0);extra(Object.assign(randomLook('ped'),{shirt:'#e63946',jacket:null}),cx-4.4,z0+1.4,Math.PI*.1);
  // dining room: eight tables with two chairs each, some customers already eating
  const cust=[[0,0],[2,1],[5,0],[6,1]];let ti=0;
  for(const tx of[cx-7.4,cx-3.9,cx+3.9,cx+7.4])for(const tz of[z0+7.6,z0+11.6]){rtable(tx,tz,.55);const a=chair(R,tx,tz-.82,0,'walnut'),b=chair(R,tx,tz+.82,Math.PI,'walnut');
    for(const[i,s]of cust)if(i===ti){const ch=s?b:a;ch.taken=true;const H=extra(randomLook('ped'),ch.x,ch.z,ch.h,true);cyl('white',tx,.77,.79,tz+(s?.3:-.3),.15,.15,14);sph('red',tx,.82,tz+(s?.3:-.3),.08,.5);DINERS.push(H);}
    cyl('white',tx+.25,.77,.9,tz,.03,.03,6);ti++;}
  // booths along both side walls
  for(const s of[-1,1]){const x=s<0?x0+.7:x1-.7;for(const z of[z0+6,z0+9.5,z0+13]){itb('oak',x-.45,x+.45,.74,.78,z-.5,z+.5,{col:1});itb('dark',x-.05,x+.05,0,.74,z-.05,z+.05);}}
  plant(x0+.6,z1-.8,1.1);plant(x1-.6,z1-.8,1.1);pframe(paintingTex(1),x0+.03,2.1,z0+9.5,1.6,1,Math.PI/2);pframe(paintingTex(2),x1-.03,2.1,z0+9.5,1.6,1,-Math.PI/2);
  for(let x=x0+2.5;x<x1-1;x+=4)for(let z=z0+2.5;z<z1-1;z+=4)IE.push([x,R.h-.04,z]);
  R.lights=[[cx,3.1,z0+3,1.1,'#ffe2b8',14],[cx-5,3.1,z0+10,1,'#ffd9a6',13],[cx+5,3.1,z0+10,1,'#ffd9a6',13]];}
/* ---- POLICE STATION: front desk, offices, holding cells, armoury ---- */
{const R=room('police',3380,0,26,18,3.6,{wall:'plasterW',floor:'tileW',fts:1.2,wts:1.6,ceil:'ceilT',cts:1.2,wain:'blue',wainH:1.1,rail:'steel',skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=3380;R.seats=[];
  sign('CẢNH SÁT NEXUS',cx,3.0,z0+.04,0,5,.6,{fg:'#ffffff',bg:'#1f3a75',size:64,w:1024,h:128});
  // front desk across the hall
  itb('walnut',cx-4,cx+4,0,1.1,z0+9,z0+9.8,{col:1});itb('marbleTop',cx-4.1,cx+4.1,1.1,1.16,z0+8.9,z0+9.95,{bot:1});itb('blue',cx-4.01,cx+4.01,.2,.4,z0+9.79,z0+9.82);
  for(const x of[cx-2,cx+2]){itb('black',x-.32,x+.32,1.16,1.55,z0+9.1,z0+9.15);glow(screenTex('doc'),x,1.36,z0+9.16,.58,.34,0,.9);}
  extra(randomLook('cop'),cx-1,z0+8.4,0);R.desk={x:cx,z:z0+10.6};
  act(R,cx,z0+10.5,2.6,()=>stars>0?L('Đầu thú: nộp phạt ','Turn yourself in: pay a fine of ')+fmt$(stars*250)+L(' để xoá truy nã',' to clear your wanted level'):L('Nói chuyện với trực ban','Talk to the desk officer'),()=>{
    if(stars>0){const f=stars*250;if(save.money<f){showPrompt(L('Không đủ tiền nộp phạt','Not enough money for the fine'),1.6);return;}save.money-=f;stars=0;evadeT=0;lastSeen=null;sfx('cash');writeSave();banner(L('ĐÃ NỘP PHẠT','FINE PAID'),L('Bạn không còn bị truy nã','You are no longer wanted'));}
    else showPrompt(pick([L('“Hôm nay thành phố yên bình. Lái xe cẩn thận nhé!”','“Quiet day in the city. Drive safe!”'),L('“Có gì bất thường cứ báo cho chúng tôi.”','“Report anything unusual to us.”'),L('“Đừng chạy quá tốc độ trên cầu lớn!”','“No speeding on the big bridge!”')]),2.4);});
  // waiting chairs by the entrance
  for(let k=0;k<4;k++)chair(R,x0+2+k*.6,z1-3,Math.PI/2,'blue');
  for(let k=0;k<4;k++)chair(R,x1-2-k*.6,z1-3,-Math.PI/2,'blue');
  // two office desks with computers and chairs
  for(const x of[x0+4,x1-4]){itb('oak',x-1.1,x+1.1,.74,.78,z0+5,z0+6,{col:1,bot:1});itb('dark',x-1.05,x-.95,0,.74,z0+5.05,z0+5.95);itb('dark',x+.95,x+1.05,0,.74,z0+5.05,z0+5.95);
    itb('black',x-.3,x+.3,.8,1.2,z0+5.2,z0+5.25);glow(screenTex('doc'),x,1.0,z0+5.26,.54,.32,0,.9);chair(R,x,z0+6.7,Math.PI,'dark');ibox(x+.5,x+.9,.78,.8,z0+5.4,z0+5.8,'#f3ecd8');}
  extra(randomLook('cop'),x0+4,z0+6.7,Math.PI,true);R.seats[R.seats.length-2].taken=true;
  // holding cells along the back wall with bars
  for(let k=0;k<3;k++){const a=cx-1.5+k*3,b=a+3;itb('plasterW',b-.1,b+.1,0,R.h,z0,z0+3.2,{col:1});itb('steel',a+.3,b-.3,0,.45,z0+.2,z0+.9,{col:1});
    for(let x=a+.2;x<b-.1;x+=.25)cyl('chrome',x,0,2.9,z0+3.2,.025,.025,6);itb('steel',a,b,2.85,2.95,z0+3.15,z0+3.25);addCol({t:'b',x0:a,x1:b,z0:z0+3.1,z1:z0+3.3,h:3});}
  itb('plasterW',cx-1.6,cx-1.4,0,R.h,z0,z0+3.2,{col:1});
  // armoury lockers, notice board with wanted posters, flag, plants
  for(let k=0;k<5;k++){const z=z0+1+k*.62;itb('steel',x1-.65,x1-.05,0,2,z-.3,z+.3,{col:1});itb('dark',x1-.66,x1-.65,1.5,1.7,z-.2,z+.2);}
  act(R,x1-1.4,z0+2.2,1.8,()=>L('Tủ vũ khí: áo giáp · $350','Armoury: body armour · $350'),()=>{if(save.armor>=100){showPrompt(L('Bạn đã có giáp đầy','Your armour is full'),1.4);return;}if(save.money<350){showPrompt(L('Không đủ tiền','Not enough money'),1.2);return;}save.money-=350;save.armor=100;sfx('cash');writeSave();showPrompt(L('Đã mặc áo giáp','Armour on'),1.4);});
  itb('walnut',x0+.04,x0+.1,1.2,2.4,z0+1,z0+4);for(let k=0;k<3;k++)glow(noticeTex(L('TRUY NÃ','WANTED'),'$'+(k+1)*500),x0+.11,1.8,z0+1.6+k*1,.7,.88,Math.PI/2,.9);
  cyl('chrome',x0+.6,0,2.6,z0+7.5,.03,.03,8);ibox(x0+.63,x0+.65,1.7,2.5,z0+7.5,z0+8.7,'#d62828');plant(x0+.7,z1-.8,1.2);plant(x1-.7,z1-.8,1.2);
  for(let x=x0+2.5;x<x1-1;x+=4)for(let z=z0+2.5;z<z1-1;z+=4)IE.push([x,R.h-.04,z]);
  R.lights=[[cx,3.3,z0+4,1.1,'#eef6ff',14],[x0+5,3.3,z1-5,1,'#eef6ff',13],[x1-5,3.3,z1-5,1,'#eef6ff',13]];}
/* ---- MINI MART at the gas station ---- */
{const R=room('mart',3460,0,18,14,3.2,{wall:'plasterW',floor:'tileW',fts:.9,wts:1.6,ceil:'ceilT',cts:1.2,skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=3460;R.seats=[];
  const PC=['#e63946','#ffb703','#2a9d8f','#3a86ff','#f4a261','#6a994e','#ff8fab','#8338ec','#f1faee'];
  for(const ax of[cx-4.5,cx-1.5,cx+1.5]){itb('steel',ax-.35,ax+.35,0,1.8,z0+2.5,z0+8,{col:1});for(const y of[.15,.6,1.05,1.5])for(let z=z0+2.6;z<z0+7.9;z+=.42){const c=PC[Math.floor(Math.abs(Math.sin(z*7.3+y*3+ax))*9)];ibox(ax-.42,ax-.35,y,y+.32,z,z+.34,c);ibox(ax+.35,ax+.42,y,y+.32,z,z+.34,PC[(PC.indexOf(c)+3)%9]);}}
  for(let k=0;k<5;k++){const x=x0+1+k*1.2;itb('white',x-.58,x+.58,0,2.2,z0+.05,z0+.8,{col:1});glow('#dff4ff',x,1.15,z0+.81,1.05,1.9,0,.55);for(const y of[.4,.9,1.4,1.85])for(let j=0;j<5;j++)ibox(x-.5+j*.2,x-.38+j*.2,y,y+.25,z0+.5,z0+.62,PC[(j+k)%9]);}
  itb('white',x1-4.5,x1-.3,0,1.0,z1-4.2,z1-3.5,{col:1});itb('marbleTop',x1-4.6,x1-.25,1.0,1.05,z1-4.3,z1-3.4,{bot:1});itb('black',x1-2.8,x1-2.2,1.05,1.3,z1-4.1,z1-3.7);ibox(x1-1.6,x1-.6,1.05,1.12,z1-4.2,z1-3.6,'#c1f354');
  itb('walnut',x1-4.4,x1-.3,1.4,2.2,z1-5.9,z1-5.6,{col:1});for(let k=0;k<8;k++)ibox(x1-4.2+k*.48,x1-3.85+k*.48,1.5+(k%2)*.35,1.78+(k%2)*.35,z1-5.95,z1-5.9,PC[k]);
  extra(Object.assign(randomLook('ped'),{shirt:'#e63946',cap:'#e63946',jacket:null}),x1-2.2,z1-4.9,0);
  act(R,x1-2.4,z1-2.8,2.2,L('Thanh toán tại quầy','Pay at the counter'),()=>openShop('mart'));
  sign('XĂNG NEXUS · MART',cx,2.6,z0+.84,0,4,.5,{fg:'#ffffff',bg:'#e63946',size:60,w:1024,h:128});
  plant(x0+.6,z1-.8,1);for(let x=x0+2.5;x<x1-1;x+=3.5)for(let z=z0+2.5;z<z1-1;z+=3.5)IE.push([x,R.h-.04,z]);
  R.lights=[[cx,3,z0+5,1.2,'#f4fbff',14],[cx+4,3,z1-4,1,'#f4fbff',12]];}
/* ---- GUN SHOP ---- */
{const R=room('guns',3540,0,18,14,3.4,{wall:'stone',floor:'oak',fts:1.4,wts:1.8,ceil:'plaster',wain:'walnut',wainH:1.0,rail:'dark',skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=3540;R.seats=[];
  itb('dark',cx-5,cx+5,0,1.0,z0+4,z0+4.8,{col:1});ibox(cx-5,cx+5,1.0,1.08,z0+3.95,z0+4.85,'#9fc3cf');for(let k=0;k<8;k++)ibox(cx-4.6+k*1.15,cx-4+k*1.15,.92,.97,z0+4.2,z0+4.55,'#1c1d20');
  itb('walnut',x0+1,x1-1,.9,2.8,z0+.05,z0+.12);for(let r=0;r<3;r++)for(let k=0;k<7;k++){const x=x0+2+k*2,y=1.25+r*.55;ibox(x-.7,x+.6,y,y+.1,z0+.13,z0+.2,'#1c1d20');ibox(x-.2,x,y-.18,y,z0+.13,z0+.2,'#3a2a1c');ibox(x+.4,x+.65,y-.05,y+.15,z0+.13,z0+.2,'#2b2b2b');}
  extra(Object.assign(randomLook('ped'),{shirt:'#4a5d3a',beard:true,female:false,hairStyle:'buzz',cap:'#2b2b2b'}),cx,z0+3,0);
  act(R,cx,z0+5.7,2.6,L('Xem súng ở quầy','Browse the counter'),()=>openShop('guns'));
  for(let k=0;k<3;k++)glow(noticeTex(L('BIA TẬP','TARGET'),'','#8f1a20'),x0+.11,1.9,z0+7+k*1.6,.7,.88,Math.PI/2,.9);
  sign('SÚNG TẦM XA',cx,3.0,z0+.13,0,3.6,.45,{fg:'#fff',bg:'#8f1a20',size:60,w:1024,h:128});
  for(let x=x0+2.5;x<x1-1;x+=4)for(let z=z0+2.5;z<z1-1;z+=4)IE.push([x,R.h-.04,z]);R.lights=[[cx,3.1,z0+4,1.1,'#ffe8c8',14],[cx,3.1,z1-4,.9,'#ffe8c8',12]];}
/* ---- GYM: ring, bags, weights ---- */
{const R=room('gym',3620,0,24,16,4.5,{wall:'paper',floor:'oak',fts:1.4,wts:1.6,ceil:'plaster',wain:'green',wainH:1.2,rail:'dark',skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=3620;R.seats=[];
  // boxing ring
  const rx=cx+5,rz=z0+5;itb('blue',rx-3,rx+3,0,.6,rz-3,rz+3,{col:1});for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])cyl('red',rx+a*2.9,.6,1.9,rz+b*2.9,.07,.07,10);
  for(const y of[1.0,1.35,1.7]){itb('white',rx-2.9,rx+2.9,y,y+.03,rz-2.92,rz-2.88);itb('white',rx-2.9,rx+2.9,y,y+.03,rz+2.88,rz+2.92);itb('white',rx-2.92,rx-2.88,y,y+.03,rz-2.9,rz+2.9);itb('white',rx+2.88,rx+2.92,y,y+.03,rz-2.9,rz+2.9);}
  // heavy bags hanging on chains
  const bags=[];for(let k=0;k<3;k++){const x=x0+2+k*2.2,z=z0+3;cyl('red',x,.9,2.1,z,.22,.22,14);cyl('chrome',x,2.1,R.h,z,.015,.015,6);addCol({t:'c',x,z,r:.3});bags.push({x,z});}
  for(const b of bags)act(R,b.x,b.z+.9,1.2,L('Đấm bao cát','Hit the heavy bag'),()=>{P.h=Math.PI;P.H.side=-(P.H.side||1);P.H.punchT=.32;sfx('hit');gymHits++;if(gymHits%15===0)showPrompt(L('Tập tốt lắm! Mồ hôi ướt áo rồi','Good workout! You are drenched in sweat'),1.6);});
  // dumbbell rack and benches
  itb('dark',x0+.3,x0+.9,0,.9,z0+7,z0+11,{col:1});for(let k=0;k<6;k++){const z=z0+7.3+k*.6;ibox(x0+.35,x0+.85,.92,1.04,z-.08,z+.08,'#151515');}
  for(const z of[z0+8,z0+11]){itb('dark',x0+3,x0+4.6,.38,.48,z-.2,z+.2,{col:1});itb('chrome',x0+3.1,x0+4.5,1.08,1.12,z-.01,z+.01);cyl('black',x0+3.1,1.1,1.16,z,.2,.2,14,'x');cyl('black',x0+4.44,1.1,1.16,z,.2,.2,14,'x');}
  itb('blue',x0+6,x0+11,0,.04,z0+8,z0+12);
  // reception
  itb('white',x1-5,x1-.3,0,1.05,z1-4.4,z1-3.7,{col:1});itb('oak',x1-5.1,x1-.25,1.05,1.1,z1-4.5,z1-3.6,{bot:1});extra(Object.assign(randomLook('fighter'),{female:false}),x1-2.5,z1-5.1,0);
  act(R,x1-2.6,z1-2.9,2.2,L('Đăng ký tập luyện','Sign up for training'),()=>openShop('gym'));
  extra(randomLook('fighter'),rx-1,rz,Math.PI/2).root.position.y=.6;extra(randomLook('fighter'),rx+1,rz,-Math.PI/2).root.position.y=.6;
  sign('VÕ ĐƯỜNG RỒNG XANH',cx-3,3.6,z0+.04,0,5,.7,{fg:'#ffffff',bg:'#1b4332',size:60,w:1024,h:128});
  for(let x=x0+2.5;x<x1-1;x+=4.5)for(let z=z0+2.5;z<z1-1;z+=4.5)IE.push([x,R.h-.04,z]);R.lights=[[rx,4.2,rz,1.2,'#fff3dc',15],[x0+5,4.2,z0+8,1,'#fff3dc',14],[x1-4,4.2,z1-4,1,'#fff3dc',12]];}
/* ---- CLOTHES STORE in Nexus Plaza ---- */
{const R=room('clothes',3700,0,22,16,4,{wall:'plasterW',floor:'marble',fts:2,wts:1.6,ceil:'plaster',crown:'white',skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=3700;R.seats=[];
  const CC=['#e63946','#1d3557','#2a9d8f','#f1faee','#ffb703','#7b2cbf','#111418','#ff8fab','#6a994e','#c1f354'];
  for(const rz of[z0+4,z0+7.5])for(const rx of[cx-5.5,cx+5.5]){cyl('chrome',rx-1.6,0,1.6,rz,.025,.025,6);cyl('chrome',rx+1.6,0,1.6,rz,.025,.025,6);itb('chrome',rx-1.6,rx+1.6,1.58,1.62,rz-.02,rz+.02);
    for(let k=0;k<12;k++){const x=rx-1.45+k*.26;ibox(x-.02,x+.02,.75,1.55,rz-.28,rz+.28,CC[(k+Math.round(rx+rz))%10]);}addCol({t:'b',x0:rx-1.7,x1:rx+1.7,z0:rz-.35,z1:rz+.35,h:1.7});}
  // mannequins wearing the store outfits
  const ok=Object.keys(OUTFITS);for(let k=0;k<4;k++){const o=OUTFITS[ok[k%ok.length]];const H=extra({female:k%2===1,skin:'#e8e4de',hair:'#e8e4de',shirt:o.shirt||'#ffffff',pants:o.pants||'#222',shoes:o.shoes||'#222',sleeve:o.sleeve,longSleeve:o.longSleeve,skirt:o.skirt,hairStyle:'bald'},cx-4.5+k*3,z0+1.4,0);H.root.position.y=.3;cyl('white',cx-4.5+k*3,0,.3,z0+1.4,.4,.4,18);addCol({t:'c',x:cx-4.5+k*3,z:z0+1.4,r:.45});}
  // mirrors and fitting rooms
  glow('#cfe3ee',x0+.05,1.4,z0+10,1.2,2.2,Math.PI/2,.7);act(R,x0+.8,z0+10,1.4,L('Soi gương','Check the mirror'),()=>showPrompt(pick([L('Trông bạn ngầu đấy!','Looking sharp!'),L('Bộ này hợp với bạn','That outfit suits you')]),1.6));
  for(let k=0;k<3;k++){const z=z0+4+k*1.6;itb('walnut',x1-1.6,x1-1.55,0,2.4,z-.8,z+.8);itb('curtainH',x1-1.65,x1-1.6,.2,2.3,z-.6,z+.6);}
  itb('white',x1-6,x1-2,0,1.05,z1-4.4,z1-3.7,{col:1});itb('marbleTop',x1-6.1,x1-1.9,1.05,1.1,z1-4.5,z1-3.6,{bot:1});extra(Object.assign(randomLook('ped'),{female:true,shirt:'#7b2cbf',jacket:null}),x1-4,z1-5.2,0);
  act(R,x1-4,z1-2.9,2.2,L('Thử đồ và mua sắm','Try on and shop'),()=>openShop('clothes'));
  sign('NEXUS PLAZA · THỜI TRANG',cx,3.3,z0+.04,0,5,.6,{fg:'#ffffff',bg:'#7b2cbf',size:56,w:1024,h:128});
  sofa(R,x0+1.2,z1-4,Math.PI/2,2.4,'sofa');
  for(let x=x0+2.5;x<x1-1;x+=4)for(let z=z0+2.5;z<z1-1;z+=4)IE.push([x,R.h-.04,z]);R.lights=[[cx,3.7,z0+4,1.2,'#fff4e6',15],[cx,3.7,z1-5,1.1,'#fff4e6',14]];}
/* ---- CAR SHOWROOM: three cars on turntables, sales desk ---- */
const SHOWCARS=[];
{const R=room('cars',3780,0,28,20,5,{wall:'plasterW',floor:'marble',fts:2.4,wts:2,ceil:'plaster',crown:'white',skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=3780;R.seats=[];
  for(const[k,t,c]of[[0,'hyper','#ff7a1a'],[1,'muscle','#1d3557'],[2,'jeep','#4a5d3a']]){const x=cx-8+k*8,z=z0+6;cyl('chrome',x,0,.12,z,3,3,36);addCol({t:'c',x,z,r:2.8});const m=makeCar(t,c);m.g.position.set(x,.12,z);m.g.rotation.y=.6+k*.4;SHOWCARS.push(m.g);}
  itb('white',cx-2.5,cx+2.5,0,1.05,z1-5.4,z1-4.6,{col:1});itb('marbleTop',cx-2.6,cx+2.6,1.05,1.1,z1-5.5,z1-4.5,{bot:1});extra(Object.assign(randomLook('ped'),{jacket:'#111418',shirt:'#f4f4f2'}),cx,z1-6.1,0);
  act(R,cx,z1-3.8,2.4,L('Mua xe mới','Buy a new car'),()=>openShop('cars'));
  sign('NEXUS MOTORS',cx,4.1,z0+.04,0,6,.9,{fg:'#111',bg:'#c1f354',size:72,w:1024,h:160});
  sofa(R,x0+1,z1-6,Math.PI/2,2.4,'sofa');sofa(R,x1-1,z1-6,-Math.PI/2,2.4,'sofa');plant(x0+.7,z1-.8,1.3);plant(x1-.7,z1-.8,1.3);
  for(let x=x0+3;x<x1-1;x+=5)for(let z=z0+3;z<z1-1;z+=5)IE.push([x,R.h-.04,z]);R.lights=[[cx-8,4.6,z0+6,1.3,'#ffffff',16],[cx+8,4.6,z0+6,1.3,'#ffffff',16],[cx,4.6,z1-6,1.1,'#fff4e6',14]];}
/* ---- shared rooms for the rest of the city: home, office lobby, hotel lobby, warehouse ---- */
{const R=room('flat',3860,0,12,10,3,{wall:'paper',floor:'oak',fts:1.6,wts:1.4,ceil:'plaster',crown:'white'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=3860;R.seats=[];
  itb('rug',cx-2.4,cx+1.4,0,.012,z0+4.5,z0+7.5,{ts:3});sofa(R,cx-.5,z0+7.9,Math.PI,2.4,'sofa');itb('walnut',cx-1.2,cx+.2,.35,.4,z0+5.6,z0+6.4,{col:1});
  itb('dark',cx-2,cx+1,.4,.9,z0+3.7,z0+4.1,{col:1});itb('black',cx-1.6,cx+.6,1.0,2.2,z0+3.85,z0+3.9);glow(screenTex('tv'),cx-.5,1.6,z0+3.91,2.1,1.12,0,.95);
  itb('white',x1-3.6,x1-.1,0,.9,z0+.1,z0+.75,{col:1});itb('marbleTop',x1-3.65,x1-.1,.9,.94,z0+.05,z0+.8);itb('white',x1-.8,x1-.1,0,1.9,z0+.8,z0+1.5,{col:1});itb('white',x1-3.6,x1-1.2,1.5,2.2,z0+.05,z0+.4);
  R.fridge={x:x1-1.3,z:z0+1.6};act(R,x1-1.4,z0+1.8,1.5,L('Tủ lạnh: ăn nhẹ, +20 máu','Fridge: a snack, +20 HP'),()=>{heal(20);showPrompt(L('Ngon!','Tasty!'),1);});
  rtable(x1-2.4,z0+3.4,.45);chair(R,x1-3.2,z0+3.4,Math.PI/2);chair(R,x1-1.6,z0+3.4,-Math.PI/2);
  itb('walnut',x0+.1,x0+2.2,0,.35,z0+.1,z0+2.4,{col:1});itb('white',x0+.15,x0+2.15,.35,.55,z0+.15,z0+2.35);itb('blanket',x0+.12,x0+2.18,.5,.6,z0+1,z0+2.38,{ts:.8});itb('walnut',x0+.1,x0+2.2,0,1.1,z0+.05,z0+.12);
  act(R,x0+2.7,z0+1.4,1.6,L('Nằm nghỉ: hồi 40 máu','Lie down: +40 HP'),()=>{heal(40);sfx('door');showPrompt(L('Nghỉ ngơi xong, khoẻ hơn rồi','Rested, feeling better'),1.6);});
  iwin(R,'w',z0+6,1,1.5,1.3,'curtain');pframe(paintingTex(1),x0+1.2,1.8,z0+.03,1.1,.75,0);plant(x0+.5,z1-.6,1);
  R.lights=[[cx,2.8,z0+4,1,'#ffe2b8',12],[x0+2,2.8,z0+2,.8,'#ffd9a6',9]];IE.push([cx,R.h-.04,z0+4],[x0+2,R.h-.04,z0+2]);}
let gymHits=0;
{const R=room('office',3940,0,22,16,5,{wall:'stone',floor:'marble',fts:2.2,wts:2,ceil:'plaster',crown:'stone',skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=3940;R.seats=[];
  itb('walnut',cx-3,cx+3,0,1.15,z0+5,z0+5.9,{col:1});itb('marbleTop',cx-3.1,cx+3.1,1.15,1.2,z0+4.9,z0+6,{bot:1});extra(Object.assign(randomLook('ped'),{jacket:'#2b2b2b'}),cx,z0+4.3,0);
  for(const x of[cx-1.5,cx+1.5]){itb('black',x-.3,x+.3,1.2,1.55,z0+5.1,z0+5.15);glow(screenTex('doc'),x,1.38,z0+5.16,.55,.3,0,.9);}
  act(R,cx,z0+6.8,2.4,L('Hỏi lễ tân','Ask the receptionist'),()=>showPrompt(pick([L('“Chào bạn! Toà nhà mở cửa tới 22 giờ.”','“Hello! The building is open until 10 pm.”'),L('“Phòng họp tầng 12 đang kín lịch.”','“The 12th floor meeting rooms are fully booked.”'),L('“Bạn cần gặp ai ạ?”','“Who are you here to see?”'),L('“Thang máy chỉ cho nhân viên có thẻ. Mất thẻ thì... đừng hỏi tôi chợ đen ở cảng nhé.”','“Lifts are staff only, key card needed. Lost yours? Don’t ask me about the black market by the harbour.”')]),2.2));
  for(let k=0;k<3;k++){const x=cx-5+k*5;itb('chrome',x-1,x+1,0,2.6,z0+.05,z0+.15);itb('dark',x-.01,x+.01,0,2.6,z0+.15,z0+.17);glow('#ff9a3c',x,2.85,z0+.16,.3,.12,0,1.2);}
  act(R,cx,z0+1.3,3,()=>save.towerCard?L('Thang máy lên tầng 40 (quẹt thẻ)','Lift to the 40th floor (swipe card)'):L('Gọi thang máy','Call the lift'),()=>towerLift(true));
  sofa(R,x0+1.2,z0+9,Math.PI/2,3.2,'sofa');sofa(R,x1-1.2,z0+9,-Math.PI/2,3.2,'sofa');itb('walnut',x0+2.2,x0+3,.4,.45,z0+8,z0+10,{col:1});
  itb('red',x1-.9,x1-.1,0,1.9,z1-4.5,z1-3.7,{col:1});glow('#bfe6ff',x1-.91,1.2,z1-4.1,.6,1.2,-Math.PI/2,.8);
  act(R,x1-1.6,z1-4.1,1.4,L('Máy bán nước · $3: +15 máu','Vending machine · $3: +15 HP'),()=>{if(save.money<3){showPrompt(L('Không đủ tiền','Not enough money'),1.2);return;}save.money-=3;heal(15);sfx('cash');showPrompt(L('Mát lạnh!','Ice cold!'),1);});
  plant(x0+.7,z1-.8,1.4);plant(x1-.7,z1-.8,1.4);plant(cx-4.5,z0+5.5,1.2);plant(cx+4.5,z0+5.5,1.2);
  sign('NEXUS TOWER',cx,4.3,z0+.04,0,5,.7,{fg:'#203048',size:64,bg:'rgba(0,0,0,0)',w:1024,h:128});
  for(let x=x0+3;x<x1-1;x+=4.5)for(let z=z0+3;z<z1-1;z+=4.5)IE.push([x,R.h-.04,z]);R.lights=[[cx,4.6,z0+5,1.2,'#fff4e6',16],[cx,4.6,z1-5,1,'#fff4e6',14]];}
{const R=room('hotel',4020,0,22,16,4.5,{wall:'paper',floor:'marble',fts:2,wts:1.4,ceil:'plaster',wain:'walnut',wainH:1.2,rail:'brass',crown:'white'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=4020;R.seats=[];
  itb('rugB',cx-3,cx+3,0,.012,z0+6,z1-2,{ts:3.5});
  // bar on the left with stools and bottles
  itb('walnut',x0+.4,x0+1.2,0,1.1,z0+2,z0+9,{col:1});itb('marbleTop',x0+.35,x0+1.3,1.1,1.15,z0+1.9,z0+9.1,{bot:1});for(let k=0;k<5;k++){const z=z0+2.8+k*1.3;cyl('brass',x0+1.8,0,.75,z,.035,.035,8);cyl('red',x0+1.8,.75,.83,z,.21,.21,14);}
  for(let k=0;k<14;k++)cyl(['green','brass','red','teal'][k%4],x0+.12,1.5+(k%2)*.5,1.5+(k%2)*.5+.3,z0+2.4+k*.45,.05,.05,8);itb('walnut',x0+.04,x0+.25,1.48,1.5,z0+2,z0+9);itb('walnut',x0+.04,x0+.25,1.98,2,z0+2,z0+9);
  extra(Object.assign(randomLook('ped'),{shirt:'#f4f4f2',jacket:'#111418'}),x0+.2+.3,z0+5.5,Math.PI/2).root.position.x=x0+.05+.35;
  act(R,x0+2.2,z0+5.5,2.2,L('Gọi đồ ở quầy bar','Order at the bar'),()=>openShop('bar'));
  // reception and room rental
  itb('walnut',x1-5,x1-.4,0,1.15,z0+3,z0+3.8,{col:1});itb('marbleTop',x1-5.1,x1-.35,1.15,1.2,z0+2.9,z0+3.9,{bot:1});extra(Object.assign(randomLook('ped'),{female:true,shirt:'#1d3557',jacket:null}),x1-2.6,z0+2.3,0);
  act(R,x1-2.7,z0+4.6,2.2,L('Thuê phòng · $80: ngủ, hồi máu, lưu game','Rent a room · $80: sleep, heal, save'),()=>{if(stars>0){showPrompt(L('Cắt đuôi cảnh sát trước đã','Lose the police first'),1.6);return;}if(save.money<80){showPrompt(L('Không đủ tiền','Not enough money'),1.2);return;}save.money-=80;P.hp=maxHp();const h=tod.hour,night=h>=18||h<6;if(night)tod.hour=8;writeSave();sfx('cash');banner(L('NGHỈ TẠI KHÁCH SẠN','HOTEL STAY'),L('Hồi đầy máu','Full health')+(night?L(' · trời đã sáng',' · it is morning'):'')+L(' · đã lưu game',' · game saved'));});
  sofa(R,cx-1.5,z0+8,0,2.4,'sofa');sofa(R,cx-1.5,z0+11.6,Math.PI,2.4,'sofa');itb('walnut',cx-2.5,cx-.5,.38,.43,z0+9.3,z0+10.3,{col:1});
  sofa(R,x1-1.2,z0+10,-Math.PI/2,2.4,'sofa');
  // chandelier and piano
  cyl('gold',cx,R.h-.6,R.h,z0+9.8,.6,.2,12);sph('white',cx,R.h-.75,z0+9.8,.35,.6);
  itb('black',x1-3.6,x1-1.6,0,1.0,z1-4.2,z1-3,{col:1});itb('white',x1-3.55,x1-1.65,.8,.85,z1-3.05,z1-2.85);
  act(R,x1-2.6,z1-2.4,1.4,L('Đánh đàn piano','Play the piano'),()=>{sfx('horn');showPrompt(L('♪ Một bản nhạc vui tai','♪ A cheerful little tune'),1.6);});
  sign('NEXUS GRAND HOTEL',cx+3,3.7,z0+.04,0,5,.65,{fg:'#c9a227',size:60,bg:'rgba(0,0,0,0)',w:1024,h:128});
  plant(x1-.7,z1-.8,1.4);plant(cx+3.5,z1-.8,1.2);
  R.lights=[[cx,4.0,z0+9.8,1.3,'#ffd9a6',16],[x0+2,4.0,z0+5,1,'#ffc98a',12],[x1-3,4.0,z0+4,1,'#ffe2b8',12]];IE.push([x0+2,R.h-.04,z0+5],[x1-3,R.h-.04,z0+4],[cx,R.h-.04,z1-2.5]);}
{const R=room('ware',4100,0,24,18,7,{wall:'stone',floor:'stone',fts:2.5,wts:2.5,ceil:'ceilT',cts:2,skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=4100;R.seats=[];
  for(const rx of[x0+3,x0+8,x1-8,x1-3]){for(const y of[0,1.8,3.6]){itb('steel',rx-1.2,rx+1.2,y+1.6,y+1.7,z0+1,z0+9);}for(const[a,b]of[[-1.2,z0+1],[1.1,z0+1],[-1.2,z0+8.9],[1.1,z0+8.9]])itb('blue',rx+a,rx+a+.1,0,5.4,b,b+.1);
    addCol({t:'b',x0:rx-1.25,x1:rx+1.25,z0:z0+.95,z1:z0+9.05,h:5.4});for(const y of[0,1.7,3.5])for(let z=z0+1.3;z<z0+8.6;z+=1.25)if(Math.sin(z*3+rx+y)>-.5)itb('walnut',rx-.55,rx+.55,y+(y?.02:0),y+1.1,z,z+1.05);}
  // forklift and pallets
  const fx=cx,fz=z1-6;ibox(fx-.7,fx+.7,.3,1.3,fz-1,fz+.6,'#f2b705');ibox(fx-.6,fx+.6,1.3,2.4,fz-.6,fz+.4,'#20242a');ibox(fx-.75,fx+.75,2.4,2.5,fz-1,fz+.6,'#f2b705');ibox(fx-.5,fx-.4,0,2.6,fz+.7,fz+.8,'#333');ibox(fx+.4,fx+.5,0,2.6,fz+.7,fz+.8,'#333');ibox(fx-.5,fx+.5,.1,.15,fz+.8,fz+2,'#333');
  for(const s of[-1,1])cyl('black',s<0?fx-.82:fx+.62,.3,.5,fz-.6,.3,.3,12,'x');addCol({t:'c',x:fx,z:fz,r:1.1});
  for(let k=0;k<3;k++){const x=x0+3+k*2;itb('oak',x-.6,x+.6,0,.15,z1-3,z1-1.8,{col:1});itb('walnut',x-.5,x+.5,.15,1,z1-2.9,z1-1.9);}
  itb('walnut',x1-2.4,x1-1.2,0,.9,z1-3.2,z1-2.2,{col:1});ibox(x1-2.42,x1-1.18,.6,.7,z1-3.22,z1-2.18,'#c1f354');
  act(R,x1-1.8,z1-1.7,1.6,L('Lục thùng hàng','Search the crate'),()=>{const k=curDoor&&curDoor.id||'w';if(time-(LOOT[k]||-1e9)<300){showPrompt(L('Thùng trống rỗng · quay lại sau','The crate is empty · come back later'),1.6);return;}LOOT[k]=time;const m=Math.round(rnd(40,160));save.money+=m;sfx('cash');showPrompt(L('Tìm được ','Found ')+fmt$(m),1.6);});
  for(let x=x0+3;x<x1-1;x+=6)for(let z=z0+3;z<z1-1;z+=6)IE.push([x,R.h-.04,z]);R.lights=[[cx,6.6,z0+5,1.2,'#e8f0ff',16],[cx,6.6,z1-5,1.1,'#e8f0ff',15]];}
/* ---- town interiors: teahouse, seafood restaurant, church, saloon, cinema ---- */
{const R=room('tea',4180,0,18,14,3.4,{wall:'plasterW',floor:'oak',fts:1.4,wts:1.6,ceil:'oak',cts:1.6,wain:'walnut',wainH:1.0,rail:'red',skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=4180;R.seats=[];
  itb('walnut',cx-4,cx+4,0,1.0,z0+2.6,z0+3.3,{col:1});itb('oak',cx-4.1,cx+4.1,1.0,1.05,z0+2.5,z0+3.4,{bot:1});for(let k=0;k<5;k++){cyl('brass',cx-3+k*1.5,1.05,1.3,z0+2.95,.13,.1,12);cyl('brass',cx-3+k*1.5,1.3,1.38,z0+2.95,.04,.04,8);}
  for(const y of[1.4,1.9,2.4])itb('walnut',x0+.5,x1-.5,y,y+.04,z0+.05,z0+.35);for(let k=0;k<14;k++)cyl(['green','red','brass','white'][k%4],x0+1+k*1.1,1.44+(k%3)*.5,1.44+(k%3)*.5+.25,z0+.2,.09,.09,10);
  extra(Object.assign(randomLook('ped'),{female:true,shirt:'#b23a48',jacket:null}),cx,z0+1.9,0);
  act(R,cx,z0+4.2,2.3,()=>P.tray?L('Bạn đang cầm khay · tới bàn ngồi','You are holding a tray · sit at a table'):L('Gọi trà và bánh','Order tea and snacks'),()=>{if(!P.tray)openShop('tea');});
  for(const tx of[x0+3,x0+7,x1-7,x1-3])for(const tz of[z0+7,z0+10.5]){if(Math.abs(tx-cx)<1.5)continue;itb('walnut',tx-.55,tx+.55,.55,.6,tz-.55,tz+.55,{col:1});itb('dark',tx-.05,tx+.05,0,.55,tz-.05,tz+.05);
    chair(R,tx,tz-.85,0,'red');chair(R,tx,tz+.85,Math.PI,'red');cyl('white',tx,.6,.68,tz,.06,.05,10);}
  for(let k=0;k<6;k++)sph('red',x0+2+k*2.8,2.7,z0+6+(k%2)*3,.24,1.3);
  pframe(paintingTex(2),x0+.03,2.0,z0+8,1.8,1.1,Math.PI/2);pframe(paintingTex(1),x1-.03,2.0,z0+8,1.8,1.1,-Math.PI/2);plant(x0+.7,z1-.8,1.2);plant(x1-.7,z1-.8,1.2);
  for(let x=x0+2.5;x<x1-1;x+=4)for(let z=z0+2.5;z<z1-1;z+=4)IE.push([x,R.h-.04,z]);R.lights=[[cx,3.1,z0+4,1,'#ffcf9a',13],[cx,3.1,z1-4,1,'#ffcf9a',12]];
  DIAS.push({x:x1-.8,z:z0+1.2,y:1.1});}
{const R=room('sea',4260,0,20,14,3.5,{wall:'plasterW',floor:'tileW',fts:1,wts:1.6,ceil:'plaster',wain:'blue',wainH:1.1,rail:'white',skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=4260;R.seats=[];
  // aquariums along the back wall with fish
  for(let k=0;k<3;k++){const x=cx-6+k*6;itb('dark',x-2.2,x+2.2,0,.9,z0+.1,z0+1.1,{col:1});glow('#47b6e8',x,1.55,z0+1.12,4.3,1.3,0,.9);for(let f=0;f<5;f++)sph(['red','brass','white','teal','gold'][f],x-1.6+f*.8,1.2+(f%3)*.3,z0+.9,.09,.7);}
  itb('white',x1-6,x1-.3,0,1.05,z1-4.4,z1-3.7,{col:1});itb('marbleTop',x1-6.1,x1-.25,1.05,1.1,z1-4.5,z1-3.6,{bot:1});extra(Object.assign(randomLook('ped'),{shirt:'#f4f1ea',jacket:null,cap:'#f4f1ea'}),x1-3,z1-5.2,0);
  act(R,x1-3,z1-2.9,2.2,()=>P.tray?L('Bạn đang cầm khay · tới bàn ngồi','You are holding a tray · sit at a table'):L('Gọi món hải sản','Order seafood'),()=>{if(!P.tray)openShop('sea');});
  for(const tx of[x0+3,x0+7.5,cx+2])for(const tz of[z0+4.5,z0+8.5]){rtable(tx,tz,.55,'oak');chair(R,tx-.85,tz,Math.PI/2,'blue');chair(R,tx+.85,tz,-Math.PI/2,'blue');}
  glow('#bfe6ff',x0+.05,1.9,z0+7,6,1.6,Math.PI/2,.75);for(let k=0;k<4;k++)itb('walnut',x0+.04,x0+.08,1.1,2.7,z0+4+k*2,z0+4.06+k*2);
  sign('BIỂN XANH',cx,2.9,z0+.04,0,3.6,.5,{fg:'#fff',bg:'#1d5f8a',size:60,w:512,h:96});plant(x0+.7,z1-.8,1.1);
  for(let x=x0+2.5;x<x1-1;x+=4)for(let z=z0+2.5;z<z1-1;z+=4)IE.push([x,R.h-.04,z]);R.lights=[[cx,3.2,z0+4,1.1,'#eaf6ff',14],[cx,3.2,z1-4,1,'#fff1dc',12]];
  DIAS.push({x:x0+.8,z:z0+1.6,y:1.1});}
{const R=room('church',4340,0,16,28,8,{wall:'stone',floor:'marble',fts:2,wts:2.4,ceil:'plaster',crown:'stone',skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=4340;R.seats=[];
  itb('stone',cx-3,cx+3,0,.35,z0+.2,z0+4,{col:1});itb('white',cx-1.4,cx+1.4,.35,1.3,z0+1.4,z0+2.4,{col:1});ibox(cx-1.45,cx+1.45,1.3,1.36,z0+1.35,z0+2.45,'#c9a227');
  ibox(cx-.06,cx+.06,1.36,2.4,z0+1.85,z0+1.95,'#c9a227');ibox(cx-.4,cx+.4,2.0,2.1,z0+1.85,z0+1.95,'#c9a227');
  for(const s of[-1,1])for(let k=0;k<3;k++){const x=cx+s*(1.8+k*.3);cyl('white',x,1.3,1.6+k*.1,z0+2.6,.04,.04,8);sph('gold',x,1.66+k*.1,z0+2.6,.04,1.6);}
  act(R,cx,z0+5,2.4,L('Thắp nến cầu nguyện (+15 máu)','Light a candle and pray (+15 HP)'),()=>{heal(15);sfx('door');showPrompt(L('Lòng bình yên hơn','You feel at peace'),1.6);});
  for(let r=0;r<6;r++){const z=z0+7.5+r*2.6;for(const s of[-1,1]){const xa=s<0?x0+1.2:cx+1.2,xb=s<0?cx-1.2:x1-1.2;itb('walnut',xa,xb,.42,.48,z-.25,z+.25,{col:1});itb('walnut',xa,xb,.48,1.0,z+.25,z+.33);
    for(let x=xa+.5;x<xb-.2;x+=.75)R.seats.push({x,z,h:Math.PI});}}
  const SG=['#e63946','#3a86ff','#ffb703','#2a9d8f','#8338ec'];for(let k=0;k<5;k++){const z=z0+5+k*4.5;glow(SG[k],x0+.05,4.5,z,1.2,3.2,Math.PI/2,1.1);glow(SG[(k+2)%5],x1-.05,4.5,z,1.2,3.2,-Math.PI/2,1.1);}
  glow('#ffd9a6',cx,5.8,z0+.04,2.4,2.4,0,1);
  for(let z=z0+4;z<z1-1;z+=5)IE.push([cx,R.h-.04,z]);R.lights=[[cx,7,z0+4,1.2,'#ffe2b8',16],[cx,7,z0+16,1,'#ffe2b8',14]];
  DIAS.push({x:x1-.8,z:z0+.8,y:1.1});}
{const R=room('saloon',4420,0,20,16,4,{wall:'oak',floor:'oak',fts:1.2,wts:1.4,ceil:'oak',cts:1.6,wain:'walnut',wainH:1.1,rail:'brass',skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=4420;R.seats=[];
  itb('walnut',x0+1,x1-6,0,1.15,z0+3,z0+3.8,{col:1});itb('walnut',x0+.9,x1-5.9,1.15,1.22,z0+2.9,z0+3.9,{bot:1});itb('brass',x0+1,x1-6,.15,.2,z0+3.85,z0+3.95);
  for(const y of[1.5,2.1])itb('walnut',x0+1,x1-6,y,y+.05,z0+.05,z0+.4);for(let k=0;k<18;k++)cyl(['green','brass','red','teal'][k%4],x0+1.3+k*.7,1.55+(k%2)*.6,1.55+(k%2)*.6+.32,z0+.22,.06,.06,8);
  extra(Object.assign(randomLook('ped'),{shirt:'#f4f1ea',beard:true,female:false,jacket:'#3a2414',cap:'#3a2a1c'}),cx-2,z0+2.3,0);
  act(R,cx-2,z0+4.6,2.4,()=>P.tray?L('Bạn đang cầm khay · tới bàn ngồi','You are holding a tray · sit at a table'):L('Gọi đồ ở quầy','Order at the bar'),()=>{if(!P.tray)openShop('saloon');});
  for(const[tx,tz]of[[x0+3,z0+8],[x0+7,z0+11],[cx+2,z0+8],[cx+6,z0+11],[cx-2,z1-3]]){rtable(tx,tz,.6,'walnut');chair(R,tx-.9,tz,Math.PI/2,'walnut');chair(R,tx+.9,tz,-Math.PI/2,'walnut');}
  itb('black',x1-4,x1-1.6,0,1.25,z0+1,z0+2.2,{col:1});itb('white',x1-3.95,x1-1.65,.82,.86,z0+2.2,z0+2.4);act(R,x1-2.8,z0+3,1.4,L('Đánh piano','Play the piano'),()=>{sfx('horn');showPrompt(L('♪ Một điệu nhạc miền Tây','♪ A honky-tonk tune'),1.6);});
  ibox(cx-1.2,cx+1.2,2.6,3.2,z0+.05,z0+.15,'#e9dfc9');ibox(cx-.1,cx+.1,2.4,3.4,z0+.05,z0+.1,'#4a3424');
  for(let x=x0+2.5;x<x1-1;x+=4)for(let z=z0+2.5;z<z1-1;z+=4)IE.push([x,R.h-.04,z]);R.lights=[[cx,3.7,z0+4,1,'#ffc98a',13],[cx,3.7,z1-4,1,'#ffc98a',12]];
  DIAS.push({x:x1-.8,z:z1-2.2,y:1.1});}
let CINE=null;
{const R=room('cinema',4500,0,22,20,7,{wall:'dark',floor:'rugB',fts:2,wts:2,ceil:'plaster',skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=4500;R.seats=[];
  const cv=document.createElement('canvas');cv.width=512;cv.height=256;const tex=new T.CanvasTexture(cv);const sc=new T.Mesh(new T.PlaneGeometry(14,7),new T.MeshBasicMaterial({map:tex,toneMapped:false}));sc.position.set(cx,3.9,z0+.06);scene.add(sc);CINE={cv,tex,t:0};
  ibox(cx-7.3,cx+7.3,.2,.3,z0+.02,z0+.1,'#111');
  for(let r=0;r<5;r++){const z=z0+6+r*2.2;for(let x=cx-7;x<=cx+7;x+=1){if(Math.abs(x-cx)<.6)continue;chair(R,x,z,Math.PI,'red');}}
  itb('red',x1-5,x1-.3,0,1.05,z1-4.4,z1-3.7,{col:1});itb('marbleTop',x1-5.1,x1-.25,1.05,1.1,z1-4.5,z1-3.6,{bot:1});extra(Object.assign(randomLook('ped'),{shirt:'#d62828',cap:'#d62828',jacket:null}),x1-2.6,z1-5.2,0);
  act(R,x1-2.6,z1-2.9,2.2,()=>P.tray?L('Bạn đang cầm bắp rang · tìm ghế ngồi xem phim','You have popcorn · find a seat and watch'):L('Mua bắp rang và nước · $10','Buy popcorn and a drink · $10'),()=>{if(P.tray)return;if(save.money<10){showPrompt(L('Không đủ tiền','Not enough money'),1.2);return;}save.money-=10;sfx('cash');P.tray={n:TT('Bắp rang bơ'),hp:30,col:'#f2d16b'};trayMesh('#f2d16b');banner(L('BẮP RANG BƠ','POPCORN'),L('Tìm một ghế và bấm E để ngồi xem phim','Find a seat and press E to watch the film'));});
  R.lights=[[cx,6.5,z1-4,1.1,'#ffd9a6',18],[cx,6.5,z0+6,.8,'#cfe0ff',16]];IE.push([cx,R.h-.04,z1-3],[cx-6,R.h-.04,z1-3],[cx+6,R.h-.04,z1-3]);
  DIAS.push({x:x0+.8,z:z0+3,y:1.1});}
/* diamonds hidden inside the city's shared interiors */
for(const[id,fx,fz]of[['diner',.06,.1],['police',.6,.45],['mart',.94,.1],['gym',.05,.08],['ware',.96,.3],['hotel',.97,.75],['office',.5,.22],['flat',.13,.88],['clothes',.95,.4],['cars',.04,.08],['guns',.96,.9]]){const R=ROOMS[id];DIAS.push({x:R.x0+(R.x1-R.x0)*fx,z:R.z0+(R.z1-R.z0)*fz,y:1.1});}
/* ================= BASKETBALL: 2 outdoor courts in the sports park + an indoor arena =================
   FIBA dimensions: court 28 x 15 m, rim 3.05 m high, rim centre 1.575 m from the baseline, backboard 1.8 x 1.05 m at 1.2 m,
   key 4.9 x 5.8 m, three-point arc 6.75 m (0.9 m from the sidelines in the corners). Walk up to a hoop and press E to shoot. */
const BB={hoops:[],score:0,made:0,taken:0,streak:0,ball:null,shot:null,board:null};
const CPX=64,CL=32,CWD=18,OX=2,OY=1.5;// texture: 64 px per metre, 32 x 18 m incl. apron
function courtCanvas(indoor){const W=CL*CPX,H=CWD*CPX;const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const X=m=>(OX+m)*CPX,Y=m=>(OY+m)*CPX,R=m=>m*CPX;
  if(indoor){// maple strips, staggered seams, darker stained apron
    g.fillStyle='#d9a86a';g.fillRect(0,0,W,H);const sw=7;
    for(let y=0;y<H;y+=sw){let x=-Math.random()*300;while(x<W){const L=180+Math.random()*320,t=Math.random();g.fillStyle=`hsl(${30+t*6},${48+t*10}%,${60+t*12}%)`;g.fillRect(x,y,L,sw-1);
      g.fillStyle='rgba(120,70,30,.10)';for(let k=0;k<6;k++)g.fillRect(x+Math.random()*L,y+1,8+Math.random()*30,1);g.fillStyle='rgba(60,30,10,.35)';g.fillRect(x+L-1,y,1,sw);x+=L;}
      g.fillStyle='rgba(70,40,15,.25)';g.fillRect(0,y+sw-1,W,1);}
    g.fillStyle='rgba(95,45,15,.55)';g.fillRect(0,0,W,Y(0));g.fillRect(0,Y(15),W,H-Y(15));g.fillRect(0,0,X(0),H);g.fillRect(X(28),0,W-X(28),H);
  }else{g.fillStyle='#3d7d4e';g.fillRect(0,0,W,H);g.fillStyle='#2c5f9e';g.fillRect(X(0),Y(0),R(28),R(15));
    for(let i=0;i<9000;i++){g.fillStyle=`rgba(${Math.random()<.5?255:0},${Math.random()<.5?255:0},255,${Math.random()*.035})`;g.fillRect(Math.random()*W,Math.random()*H,2,2);}
    for(let i=0;i<40;i++){g.fillStyle='rgba(0,0,0,.05)';g.beginPath();g.ellipse(Math.random()*W,Math.random()*H,20+Math.random()*60,8+Math.random()*20,Math.random()*3,0,7);g.fill();}}
  const key=indoor?'rgba(30,70,140,.78)':'#b23b3b';
  for(const end of[0,1]){const bx=end?28-1.575:1.575,dir=end?-1:1;// paint
    g.fillStyle=key;g.fillRect(end?X(28-5.8):X(0),Y(7.5-2.45),R(5.8),R(4.9));}
  g.fillStyle=indoor?'rgba(30,70,140,.78)':'#b23b3b';g.beginPath();g.arc(X(14),Y(7.5),R(1.8),0,7);g.fill();
  if(indoor){g.fillStyle='#f5f1e8';g.font=`900 ${R(.9)}px Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText('NEXUS',X(14),Y(7.5));
    g.save();g.globalAlpha=.55;g.fillStyle='#1b3e7a';g.font=`900 ${R(1.1)}px Arial`;g.translate(X(7),Y(7.5));g.rotate(-Math.PI/2);g.fillText('NEXUS ARENA',0,0);g.restore();
    g.save();g.globalAlpha=.55;g.fillStyle='#1b3e7a';g.font=`900 ${R(1.1)}px Arial`;g.translate(X(21),Y(7.5));g.rotate(Math.PI/2);g.fillText('NEXUS ARENA',0,0);g.restore();}
  g.strokeStyle='#ffffff';g.lineWidth=R(.05)+1;g.lineCap='butt';
  const line=(a,b,c,d)=>{g.beginPath();g.moveTo(X(a),Y(b));g.lineTo(X(c),Y(d));g.stroke();};
  g.strokeRect(X(0),Y(0),R(28),R(15));line(14,0,14,15);g.beginPath();g.arc(X(14),Y(7.5),R(1.8),0,7);g.stroke();
  for(const end of[0,1]){const bx=end?28-1.575:1.575,s=end?-1:1,base=end?28:0;
    g.strokeRect(end?X(28-5.8):X(0),Y(7.5-2.45),R(5.8),R(4.9));
    const fx=base+s*5.8;g.beginPath();g.arc(X(fx),Y(7.5),R(1.8),end?Math.PI/2:-Math.PI/2,end?Math.PI*1.5:Math.PI/2);g.stroke();
    g.setLineDash([R(.3),R(.3)]);g.beginPath();g.arc(X(fx),Y(7.5),R(1.8),end?-Math.PI/2:Math.PI/2,end?Math.PI/2:Math.PI*1.5);g.stroke();g.setLineDash([]);
    const a=Math.asin(6.6/6.75),cx=bx+s*Math.cos(a)*6.75;line(base,.9,cx,.9);line(base,14.1,cx,14.1);
    g.beginPath();if(end)g.arc(X(bx),Y(7.5),R(6.75),Math.PI-a,Math.PI+a);else g.arc(X(bx),Y(7.5),R(6.75),-a,a);g.stroke();
    g.beginPath();if(end)g.arc(X(bx),Y(7.5),R(1.25),Math.PI/2,Math.PI*1.5);else g.arc(X(bx),Y(7.5),R(1.25),-Math.PI/2,Math.PI/2);g.stroke();
    for(const yy of[7.5-2.45,7.5+2.45])for(const d of[1.75,2.6,3.45])line(base+s*d,yy,base+s*d,yy+(yy<7.5?-.1:.1));}
  return cv;}
let COURTTX_IN=null,COURTTX_OUT=null;
function courtTex(indoor){const k=indoor?'in':'out';if(indoor&&COURTTX_IN)return COURTTX_IN;if(!indoor&&COURTTX_OUT)return COURTTX_OUT;
  const t=new T.CanvasTexture(courtCanvas(indoor));t.encoding=T.sRGBEncoding;t.anisotropy=MAXANISO||8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return indoor?(COURTTX_IN=t):(COURTTX_OUT=t);}
const BALLTX=makeTex(256,128,(g,w,h)=>{g.fillStyle='#d4621e';g.fillRect(0,0,w,h);for(let i=0;i<3000;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.12})`;g.fillRect(Math.random()*w,Math.random()*h,1.5,1.5);}
  g.strokeStyle='#1a1008';g.lineWidth=3;g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();for(const x of[w/4,w*3/4]){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
  for(const x of[0,w/2]){g.beginPath();for(let y=0;y<=h;y+=2){const xx=x+w/4+Math.sin(y/h*Math.PI)*w*.17*(x?-1:1);y?g.lineTo(xx,y):g.moveTo(xx,y);}g.stroke();}},{repeat:false});
const NETTX=makeTex(128,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#f4f4f4';g.lineWidth=2.2;for(let k=-8;k<16;k++){g.beginPath();g.moveTo(k*16,0);g.lineTo(k*16+h,h);g.stroke();g.beginPath();g.moveTo(k*16+h,0);g.lineTo(k*16,h);g.stroke();}},{repeat:true});
const FENCETX=makeTex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#c9ced4';g.lineWidth=2;for(let k=-4;k<8;k++){g.beginPath();g.moveTo(k*32,0);g.lineTo(k*32+h,h);g.stroke();g.beginPath();g.moveTo(k*32+h,0);g.lineTo(k*32,h);g.stroke();}},{repeat:true});
const BBM={ball:new T.MeshStandardMaterial({map:BALLTX,roughness:.75}),rim:mat('#e0561b',.4,.6),net:new T.MeshStandardMaterial({map:NETTX,alphaTest:.4,side:T.DoubleSide,roughness:.9}),
  steel:mat('#9aa1a9',.35,.85),dark:mat('#1d2126',.6,.3),pad:mat('#1b3e7a',.85),white:mat('#f4f4f2',.5),
  glass:new T.MeshPhysicalMaterial({color:0xdfefff,roughness:.05,metalness:0,transmission:.85,transparent:true,opacity:.35,depthWrite:false}),
  fence:new T.MeshStandardMaterial({map:FENCETX,alphaTest:.35,side:T.DoubleSide,metalness:.6,roughness:.4})};FENCETX.repeat.set(14,17);
const boardTex=(glass)=>makeTex(256,150,(g,w,h)=>{g.clearRect(0,0,w,h);if(!glass){g.fillStyle='#f6f6f4';g.fillRect(0,0,w,h);}const c=glass?'#ffffff':'#1a1a1a';g.strokeStyle=c;g.lineWidth=7;g.strokeRect(4,4,w-8,h-8);
  const iw=w*.59/1.8,ih=h*.45/1.05;g.lineWidth=6;g.strokeRect(w/2-iw/2,h-ih-h*.15/1.05,iw,ih);},{repeat:false});
const BOARD_O=boardTex(false),BOARD_G=boardTex(true);
/* one hoop: s=+1 basket faces +x (hoop on the low-x baseline), -1 faces -x */
function buildHoop(par,bx,bz,s,indoor,y0){y0=y0||0;const g=new T.Group();par.add(g);const add=(geo,m,x,y,z)=>{const me=new T.Mesh(geo,m);me.position.set(x,y,z);me.castShadow=true;me.receiveShadow=true;g.add(me);return me;};
  const boardX=bx-s*.375,rimY=y0+3.05;
  if(indoor){add(new T.BoxGeometry(.03,1.05,1.8),BBM.glass,boardX,y0+2.9+.525,bz);const ln=new T.Mesh(new T.PlaneGeometry(1.8,1.05),new T.MeshBasicMaterial({map:BOARD_G,transparent:true,depthWrite:false}));ln.position.set(boardX+s*.02,y0+3.425,bz);ln.rotation.y=s*Math.PI/2;g.add(ln);
    add(new T.BoxGeometry(.06,1.11,.04),BBM.dark,boardX,y0+3.425,bz-.92);add(new T.BoxGeometry(.06,1.11,.04),BBM.dark,boardX,y0+3.425,bz+.92);add(new T.BoxGeometry(.08,.1,1.86),BBM.pad,boardX,y0+2.86,bz);add(new T.BoxGeometry(.06,.04,1.84),BBM.dark,boardX,y0+3.97,bz);
    // stanchion: padded base behind the baseline, arm reaching over the court
    const baseX=bx-s*3.6;add(new T.BoxGeometry(1.6,1.05,1.2),BBM.pad,baseX,y0+.53,bz);add(new T.BoxGeometry(.25,2.9,.25),BBM.pad,baseX+s*.4,y0+2.1,bz);
    const arm=add(new T.BoxGeometry(2.9,.18,.18),BBM.steel,(baseX+boardX)/2+s*.2,y0+3.25,bz);arm.rotation.z=s*.18;add(new T.BoxGeometry(.5,.5,.5),BBM.dark,boardX-s*.3,y0+3.35,bz);
    addCol({t:'b',x0:Math.min(baseX-.8,baseX+.8),x1:Math.max(baseX-.8,baseX+.8),z0:bz-.6,z1:bz+.6});}
  else{const BF=BBM.boardFace||(BBM.boardFace=new T.MeshStandardMaterial({map:BOARD_O,roughness:.45}));const bm=new T.Mesh(new T.BoxGeometry(.04,1.05,1.8),[BF,BF,BBM.white,BBM.white,BBM.white,BBM.white]);
    bm.position.set(boardX,y0+3.425,bz);bm.castShadow=true;g.add(bm);
    const px=bx-s*1.75;add(new T.CylinderGeometry(.09,.1,3.55,14),BBM.steel,px,y0+1.78,bz);add(new T.CylinderGeometry(.06,.07,.9,10),BBM.steel,px+s*.42,y0+3.6,bz).rotation.z=-s*1.05;
    add(new T.BoxGeometry(1.45,.08,.08),BBM.steel,(px+boardX)/2,y0+3.2,bz);add(new T.BoxGeometry(.4,.6,.6),BBM.steel,boardX-s*.22,y0+3.4,bz);add(new T.CylinderGeometry(.25,.25,.05,16),BBM.dark,px,y0+.03,bz);
    addCol({t:'c',x:px,z:bz,r:.18});}
  // rim, flange and net
  const rim=add(new T.TorusGeometry(.225,.011,8,36),BBM.rim,bx,rimY,bz);rim.rotation.x=Math.PI/2;add(new T.BoxGeometry(.16,.03,.14),BBM.rim,boardX+s*.08,rimY,bz);
  const net=add(new T.CylinderGeometry(.225,.15,.42,20,1,true),BBM.net,bx,rimY-.21,bz);net.castShadow=false;
  const hp={x:bx,z:bz,y:rimY,s,net,inside:indoor?'court':null,y0};BB.hoops.push(hp);return hp;}
function buildCourt(par,cx,cz,indoor,y0){y0=y0||0;// court centred on (cx,cz), length along x
  const fl=new T.Mesh(new T.PlaneGeometry(CL,CWD),new T.MeshStandardMaterial({map:courtTex(indoor),roughness:indoor?.28:.85,metalness:0}));fl.rotation.x=-Math.PI/2;fl.position.set(cx,y0+.006,cz);fl.receiveShadow=true;par.add(fl);
  buildHoop(par,cx-14+1.575,cz,1,indoor,y0);buildHoop(par,cx+14-1.575,cz,-1,indoor,y0);
  // a rack of balls by the sideline
  const rk=new T.Group();par.add(rk);rk.position.set(cx-4,y0,cz+CWD/2-.6);const fr=new T.Mesh(new T.BoxGeometry(1.4,.05,.45),BBM.steel);fr.position.y=.55;rk.add(fr);
  for(const x of[-.6,.6])for(const z of[-.2,.2]){const l=new T.Mesh(new T.CylinderGeometry(.02,.02,.55,6),BBM.steel);l.position.set(x,.28,z);rk.add(l);}
  for(let k=0;k<5;k++){const b=new T.Mesh(new T.SphereGeometry(.12,16,12),BBM.ball);b.position.set(-.5+k*.25,.7,0);b.rotation.set(k,k*2,0);b.castShadow=true;rk.add(b);}}
/* ---------- outdoor: two fenced courts with floodlights, benches and a water fountain ---------- */
function buildParkCourts(C){const g=new T.Group();scene.add(g);const{cx,cz}=C;const z1=cz-9.75,z2=cz+9.75;
  buildCourt(g,cx,z1,false,.27);buildCourt(g,cx,z2,false,.27);
  const fx0=cx-16.6,fx1=cx+16.6,fz0=cz-19.6,fz1=cz+19.6,H=3.6;
  const fenceSide=(ax,az,bx,bz,gap)=>{const L=hyp(bx-ax,bz-az),n=Math.max(1,Math.round(L/3));for(let k=0;k<n;k++){const t0=k/n,t1=(k+1)/n,mx=ax+(bx-ax)*(t0+t1)/2,mz=az+(bz-az)*(t0+t1)/2;
      if(gap&&hyp(mx-gap.x,mz-gap.z)<2)continue;const seg=L/n,p=new T.Mesh(new T.PlaneGeometry(seg,H),BBM.fence);p.position.set(mx,.27+H/2,mz);p.rotation.y=Math.atan2(bx-ax,bz-az)-Math.PI/2;g.add(p);
      const x0=ax+(bx-ax)*t0,z0=az+(bz-az)*t0;const post=new T.Mesh(new T.CylinderGeometry(.035,.035,H+.1,6),BBM.steel);post.position.set(x0,.27+H/2,z0);g.add(post);
      const rail=new T.Mesh(new T.CylinderGeometry(.025,.025,seg,6),BBM.steel);rail.rotation.z=Math.PI/2;rail.rotation.y=Math.atan2(bx-ax,bz-az)+Math.PI/2;rail.position.set(mx,.27+H,mz);g.add(rail);
      const a=Math.min(x0,ax+(bx-ax)*t1),b2=Math.max(x0,ax+(bx-ax)*t1),c=Math.min(z0,az+(bz-az)*t1),d=Math.max(z0,az+(bz-az)*t1);addCol({t:'b',x0:a-.05,x1:b2+.05,z0:c-.05,z1:d+.05});}};
  fenceSide(fx0,fz0,fx1,fz0,{x:cx,z:fz0});fenceSide(fx0,fz1,fx1,fz1,{x:cx,z:fz1});fenceSide(fx0,fz0,fx0,fz1,{x:fx0,z:cz});fenceSide(fx1,fz0,fx1,fz1,{x:fx1,z:cz});
  for(const[x,z]of[[fx0+.5,fz0+.5],[fx1-.5,fz0+.5],[fx0+.5,fz1-.5],[fx1-.5,fz1-.5],[fx0+.5,cz],[fx1-.5,cz]]){const p=new T.Mesh(new T.CylinderGeometry(.11,.15,9,10),BBM.steel);p.position.set(x,.27+4.5,z);p.castShadow=true;g.add(p);
    const hd=new T.Mesh(new T.BoxGeometry(.9,.35,.5),BBM.dark);hd.position.set(x+(x<cx?.4:-.4),.27+9,z);hd.lookAt(cx,0,z<cz?z1:z2);g.add(hd);const lens=new T.Mesh(new T.PlaneGeometry(.75,.25),new T.MeshBasicMaterial({color:0xfff6d8,toneMapped:false}));lens.position.copy(hd.position);lens.position.y-=.18;lens.rotation.x=-Math.PI/2;g.add(lens);addCol({t:'c',x,z,r:.18});}
  for(const z of[z1,z2])for(const x of[cx-6,cx+6]){const bz=z+(z<cz?-8.4:8.4)*0+ (z<cz?-8.6:8.6);const b=new T.Group();b.position.set(x,.27,z<cz?fz0+1.1:fz1-1.1);g.add(b);
    const seat=new T.Mesh(new T.BoxGeometry(2.4,.06,.4),mat('#8a5a32',.8));seat.position.y=.45;b.add(seat);for(const sx of[-1,1]){const l=new T.Mesh(new T.BoxGeometry(.06,.45,.4),BBM.dark);l.position.set(sx*1.05,.22,0);b.add(l);}}
  const sign=new T.Mesh(new T.PlaneGeometry(6,1.1),new T.MeshBasicMaterial({map:textTex('SÂN BÓNG RỔ NEXUS',{fg:'#ffffff',bg:'#2c5f9e',size:60,w:512,h:96}),toneMapped:false}));sign.position.set(cx,.27+H+.75,fz1+.02);g.add(sign);
  const s2=sign.clone();s2.position.set(cx,.27+H+.75,fz0-.02);s2.rotation.y=Math.PI;g.add(s2);
  SP.courts={x:cx,z:fz1+1.5};}
/* ---------- indoor arena ---------- */
{const R=room('court',4900,0,40,30,11,{wall:'plasterW',floor:'oak',fts:1.4,wts:2.2,ceil:'ceilT',cts:2,wain:'blue',wainH:1.4,rail:'steel',skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=(x0+x1)/2,cz=(z0+z1)/2-1.5;
  const g=new T.Group();scene.add(g);buildCourt(g,cx,cz,true,0);
  // bleachers on both long sides, rows of plastic seats
  for(const side of[-1,1]){const zEdge=cz+side*(CWD/2+.4);for(let r=0;r<5;r++){const zA=zEdge+side*r*.85,zB=zA+side*.85,y=.45+r*.42;itb('dark',cx-14,cx+14,0,y,Math.min(zA,zB),Math.max(zA,zB),{ts:2,col:r===0});
      for(let k=0;k<26;k++){const sx=cx-13+k*1.04,sz=(zA+zB)/2+side*.1;ibox(sx-.22,sx+.22,y,y+.08,sz-.2,sz+.2,r%2?'#c0392b':'#1b3e7a');ibox(sx-.22,sx+.22,y,y+.42,sz+side*.17,sz+side*.21,r%2?'#c0392b':'#1b3e7a');}}
    if(side<0)addCol({t:'b',x0:cx-14,x1:cx+14,z0:zEdge-5*.85,z1:zEdge});else addCol({t:'b',x0:cx-14,x1:cx+14,z0:zEdge,z1:zEdge+5*.85});}
  // scoreboard on the back wall and banners
  const sb=document.createElement('canvas');sb.width=512;sb.height=256;const sbt=new T.CanvasTexture(sb);sbt.encoding=T.sRGBEncoding;
  BB.board={cv:sb,tx:sbt,draw(){const g2=sb.getContext('2d');g2.fillStyle='#07090c';g2.fillRect(0,0,512,256);g2.strokeStyle='#2a2f36';g2.lineWidth=8;g2.strokeRect(4,4,504,248);
    g2.font='bold 28px Arial';g2.textAlign='center';g2.fillStyle='#c1f354';g2.fillText('NEXUS ARENA',256,42);g2.fillStyle='#9aa3ad';g2.font='bold 22px Arial';let G1=null;try{G1=HP.game;}catch(_){}g2.fillText(G1?L('BẠN','YOU'):L('ĐIỂM','POINTS'),128,86);g2.fillText(G1?'BOT':L('VÀO RỔ','MADE'),384,86);
    g2.font='bold 96px "Courier New",monospace';g2.fillStyle='#ff3b2f';g2.fillText(String(G1?G1.sc[0]:BB.score).padStart(2,'0'),128,180);g2.fillStyle='#ffb000';g2.fillText(String(G1?G1.sc[1]:BB.made).padStart(2,'0'),384,180);
    g2.font='bold 22px Arial';g2.fillStyle='#7df9ff';g2.fillText(L('Chuỗi ','Streak ')+BB.streak+' · '+L('Ném ','Shots ')+BB.taken,256,232);sbt.needsUpdate=true;}};BB.board.draw();
  const sbm=new T.Mesh(new T.PlaneGeometry(6,3),new T.MeshBasicMaterial({map:sbt,toneMapped:false}));sbm.position.set(cx,7.2,z0+.05);g.add(sbm);const sbf=new T.Mesh(new T.BoxGeometry(6.4,3.4,.3),BBM.dark);sbf.position.set(cx,7.2,z0+.02-.15);g.add(sbf);
  for(const[k,x]of[[0,cx-12],[1,cx+12]]){const bn=new T.Mesh(new T.PlaneGeometry(3,4.2),new T.MeshBasicMaterial({map:textTex(k?'NEXUS ★ 2026':L('VÔ ĐỊCH','CHAMPIONS'),{fg:'#ffd166',bg:k?'#7b2cbf':'#1b3e7a',size:46,w:256,h:360}),toneMapped:false}));bn.position.set(x,7.2,z0+.05);g.add(bn);}
  // ceiling light panels (emissive) + point lights
  for(let i=-2;i<=2;i++)for(const zz of[-6,0,6]){const lp=new T.Mesh(new T.PlaneGeometry(2.6,.6),new T.MeshBasicMaterial({color:0xfffbea,toneMapped:false}));lp.rotation.x=Math.PI/2;lp.position.set(cx+i*6.5,10.95,cz+zz);g.add(lp);}
  R.lights.push([cx-8,9,cz,2.6,'#fff6e0',34],[cx+8,9,cz,2.6,'#fff6e0',34],[cx,9,cz+6,2.2,'#fff6e0',30]);R.bright=true;}
/* ---------- basketball mode: dribble, crossover, jump shot, layup, dunk, steal, block, and 1v1 against a bot ----------
   Enter with E on a court. Controls (keyboard / on-screen buttons):
   attack: J shoot · K layup · L dunk · Space crossover · E leave      defence: J steal · K/Space block */
const HP={on:false,hoop:null,ball:null,PA:null,bot:null,game:null,ui:null,uiKey:'',tipT:0};
function bbNearHoop(){if(P.car)return null;let best=null,bd=1e9;for(const h of BB.hoops){if((h.inside||null)!==(P.inside||null))continue;const dx=P.x-h.x,dz=P.z-h.z,d=hyp(dx,dz);if(d>12||dx*h.s<-.3||Math.abs(dz)>7.6)continue;if(d<bd){bd=d;best=h;}}return best?{h:best,d:bd}:null;}
function bbOption(){if(HP.on)return null;const n=bbNearHoop();if(!n)return null;return{k:'E',txt:L('Chơi bóng rổ','Play basketball'),fn:()=>hpEnter(n.h)};}
function bbShoot(){hpKey('j');}
// ---- geometry helpers around the active hoop (half court) ----
const hpRim=()=>HP.hoop;
function hpFloor(){return HP.hoop.y0+(HP.hoop.inside?0:.0);}
function hpClamp(a){const h=HP.hoop,xb=h.x-h.s*1.575,xm=xb+h.s*14;const lo=Math.min(xb,xm)+.35,hi=Math.max(xb,xm)-.35;a.x=clamp(a.x,lo,hi);a.z=clamp(a.z,h.z-7.15,h.z+7.15);}
function hpTop(dist){const h=HP.hoop;return{x:h.x+h.s*dist,z:h.z};}
const dRim=a=>hyp(a.x-HP.hoop.x,a.z-HP.hoop.z);
// ---- actors: the player proxy and the bot share the same fields ----
function hpActor(H,isBot){return{H,x:0,z:0,y:0,h:0,vy:0,act:null,hand:1,dph:0,spd:0,isBot,stun:0,cool:0,jy:0};}
function hpEnter(h){HP.on=true;HP.hoop=h;HP.PA=HP.PA||hpActor(P.H,false);HP.PA.H=P.H;HP.ball={st:'held',owner:HP.PA,x:P.x,y:1,z:P.z,vx:0,vy:0,vz:0,spin:0};hpUI(true);
  if(P.weapon!=='fist')selectWeapon('fist');banner(L('Bóng rổ','Basketball'),MOBILE?L('Dùng các nút bên phải · bấm 1v1 để solo với bot','Use the buttons on the right · tap 1v1 to play a bot'):L('J ném · K layup · L úp rổ · Space đảo bóng · V solo 1v1 với bot · E thoát','J shoot · K layup · L dunk · Space crossover · V 1v1 vs bot · E leave'),4);}
function hpExit(){HP.on=false;{const H=P.H;H.armL.rotation.z=-.07;H.armR.rotation.z=.07;H.spine.rotation.z=0;}if(HP.bot){scene.remove(HP.bot.H.root);HP.bot=null;}HP.game=null;if(HP.ballMesh)HP.ballMesh.visible=false;HP.ball=null;hpUI(false);if(BB.board)BB.board.draw();P.H.root.position.y=P.y;}
function hpBallMesh(){if(!HP.ballMesh){HP.ballMesh=new T.Mesh(new T.SphereGeometry(.12,20,16),BBM.ball);HP.ballMesh.castShadow=true;scene.add(HP.ballMesh);}HP.ballMesh.visible=true;return HP.ballMesh;}
// ---- 1v1 ----
function hp1v1(){if(!HP.on)return;if(HP.game){showPrompt(L('Đang solo rồi','Already playing'),1);return;}
  if(!HP.bot){const look=Object.assign(randomLook('ped'),{female:false,shirt:'#d62828',sleeve:false,longSleeve:false,jacket:null,pants:'#1b1b1b',shoes:'#f4f4f4',cap:null,skirt:false,hairStyle:pick(['buzz','short','bald'])});
    const H=makeHuman(look);HP.bot=hpActor(H,true);HP.bot.name=pick(['Bot Tuấn','Bot Khang','Bot Long','Bot Minh']);}
  HP.game={sc:[0,0],to:11,poss:0,clear:false,pause:0,shots:0};hpReset(0);banner('SOLO 1V1',L(`Bạn đấu với ${HP.bot.name} · ai tới 11 điểm trước thắng · bóng ném trúng ngoài vạch = 3 điểm`,`You vs ${HP.bot.name} · first to 11 · shots beyond the arc count 3`),4);}
function hpReset(poss){const g=HP.game;g.poss=poss;g.clear=false;const off=poss===0?HP.PA:HP.bot,def=poss===0?HP.bot:HP.PA;const t=hpTop(8.2),d=hpTop(4.6);
  off.x=t.x;off.z=t.z+rnd(-1.5,1.5);def.x=d.x;def.z=off.z*.5+d.z*.5;for(const a of[off,def]){a.act=null;a.y=hpFloor();a.vy=0;a.jy=0;a.stun=0;}
  if(off===HP.PA||def===HP.PA){P.x=HP.PA.x;P.z=HP.PA.z;}HP.ball={st:'held',owner:off,x:off.x,y:1,z:off.z,vx:0,vy:0,vz:0,spin:0};hpFace(off,HP.hoop);hpFace(def,off);if(BB.board)BB.board.draw();}
function hpFace(a,t){a.h=Math.atan2(t.x-a.x,t.z-a.z);}
// ---- input ----
function hpKey(k){if(!HP.on)return false;const A=HP.PA,b=HP.ball;if(!b)return false;
  if(k==='e'||k==='q'){hpExit();return true;}
  if(k==='1v1'||k==='v'){hp1v1();return true;}
  if(A.act&&A.act.k!=='cross')return true;
  const mine=b.st==='held'&&b.owner===A;
  if(mine){if(k==='j')hpStart(A,'shot');else if(k==='k')hpStart(A,dRim(A)<5.2?'layup':'shot');else if(k==='l'){if(dRim(A)<3.8)hpStart(A,'dunk');else showPrompt(L('Lại gần rổ hơn để úp (dưới 3,8 m)','Get closer to dunk (under 3.8 m)'),1.3);}else if(k===' ')hpStart(A,'cross');else return false;return true;}
  if(k==='j')hpStart(A,'steal');else if(k==='k'||k==='l'||k===' ')hpStart(A,'block');else return false;return true;}
// ---- actions ----
const ACT={shot:1.05,layup:1.05,dunk:1.55,cross:.36,steal:.5,block:.85};
function hpStart(A,k){if(A.act||A.stun>0)return;const b=HP.ball;if((k==='shot'||k==='layup'||k==='dunk'||k==='cross')&&!(b.st==='held'&&b.owner===A))return;
  A.act={k,t:0,dur:ACT[k],rel:false,sx:A.x,sz:A.z};if(k==='cross'){A.act.dir=-A.hand;sfx('swing');}if(k==='steal'||k==='block')sfx('swing');
  if(k==='shot'||k==='layup'||k==='dunk'){hpFace(A,HP.hoop);const g=HP.game;A.act.d=dRim(A);if(g&&g.clear&&g.poss===(A.isBot?1:0)){A.act.noCount=true;}}
  // defender reaction to a shot
  const other=A===HP.PA?HP.bot:HP.PA;if(other&&other.isBot&&(k==='shot'||k==='layup'||k==='dunk')&&hyp(other.x-A.x,other.z-A.z)<2.8&&!other.act&&other.stun<=0)setTimeout(()=>{if(HP.on&&HP.bot===other&&!other.act)hpStart(other,'block');},rnd(90,220));}
function hpLerp(a,b,k){return a+(b-a)*k;}
const sm=x=>x<0?0:x>1?1:x*x*(3-2*x);
function hpActUpdate(A,dt){const a=A.act;if(!a)return;a.t+=dt;const u=a.t/a.dur,h=HP.hoop;
  if(a.k==='shot'){A.jy=a.t>.22&&a.t<.92?Math.sin(Math.PI*(a.t-.22)/.7)*.52:0;if(!a.rel&&a.t>=.5){a.rel=true;hpRelease(A,'shot');}}
  else if(a.k==='layup'){if(a.t<.45){const tx=h.x+h.s*1.1,tz=h.z+(A.z>h.z?.6:-.6),dx=tx-A.x,dz=tz-A.z,d=hyp(dx,dz);if(d>.2){const s=Math.min(d,dt*6.2);A.x+=dx/d*s;A.z+=dz/d*s;}A.h=lerpA(A.h,Math.atan2(h.x-A.x,h.z-A.z),dt*10);}
    A.jy=a.t>.45&&a.t<1?Math.sin(Math.PI*(a.t-.45)/.55)*.78:0;if(!a.rel&&a.t>=.7){a.rel=true;hpRelease(A,'layup');}}
  else if(a.k==='dunk'){if(a.t<.42){const tx=h.x+h.s*.55,tz=h.z,dx=tx-A.x,dz=tz-A.z,d=hyp(dx,dz);if(d>.1){const s=Math.min(d,dt*Math.max(6,d/.4*1.2));A.x+=dx/d*s;A.z+=dz/d*s;}hpFace(A,h);}
    A.jy=a.t<.42?0:a.t<.78?sm((a.t-.42)/.36)*1.18:a.t<1.18?1.12-Math.sin((a.t-.78)*9)*.03:Math.max(0,1.12*(1-sm((a.t-1.18)/.3)));
    if(!a.rel&&a.t>=.8){a.rel=true;hpRelease(A,'dunk');cam.shake=Math.max(cam.shake,.12);}}
  else if(a.k==='cross'){const side=a.dir,fx=Math.cos(A.h),fz=-Math.sin(A.h);if(a.t<.22){const s=dt*3.6;A.x+=fx*side*s;A.z+=fz*side*s;}if(!a.sw&&a.t>.17){a.sw=true;A.hand=side;}
    const o=A===HP.PA?HP.bot:HP.PA;if(!a.chk&&a.t>.2&&o&&!o.act&&hyp(o.x-A.x,o.z-A.z)<1.6){a.chk=true;if(Math.random()<(o.isBot?.33:.25)){o.stun=.9;showPrompt(o.isBot?L('Bẻ cổ chân!','Ankle breaker!'):L('Bị qua người!','Crossed over!'),1.2);}}}
  else if(a.k==='steal'){if(a.t<.18){A.x+=Math.sin(A.h)*dt*3;A.z+=Math.cos(A.h)*dt*3;}const b=HP.ball;if(!a.done&&a.t>.18){a.done=true;const o=b.owner;if(b.st==='held'&&o&&o!==A&&hyp(o.x-A.x,o.z-A.z)<1.35&&!(o.act&&o.act.k!=='cross')){if(Math.random()<(A.isBot?.3:.33)){hpGive(A,true);sfx('block');showPrompt(A.isBot?L('Bị cướp bóng!','Stolen!'):L('Cướp bóng!','Steal!'),1.2);}}}}
  else if(a.k==='block'){A.jy=a.t<.7?Math.sin(Math.PI*a.t/.7)*.58:0;}
  if(a.t>=a.dur){A.act=null;A.jy=0;A.cool=.15;}}
function hpGive(A,clear){const b=HP.ball;b.st='held';b.owner=A;b.vx=b.vy=b.vz=0;const g=HP.game;if(g){const np=A.isBot?1:0;if(np!==g.poss){g.poss=np;g.clear=!!clear;}}}
// ---- ball release, flight, rim and floor ----
function hpRelease(A,kind){const h=HP.hoop,b=HP.ball;const o=A===HP.PA?HP.bot:HP.PA,d=Math.max(.5,A.act.d||dRim(A));const hd=hpHand(A,1);
  let p=kind==='dunk'?.97:kind==='layup'?.86:clamp(.9-(d-1)*.072,.2,.88);let blocked=false;
  if(o){const dd=hyp(o.x-A.x,o.z-A.z),air=o.act&&o.act.k==='block'&&o.jy>.22;p*=dd<1.2?(kind==='dunk'?.9:.55):dd<2?.75:dd<3?.9:1;if(air&&dd<1.6&&Math.random()<(kind==='dunk'?.22:kind==='layup'?.35:.42))blocked=true;}
  if(!A.isBot&&!HP.game){p=Math.min(.95,p+.05);BB.taken++;}
  const make=!blocked&&Math.random()<p,pts=kind!=='dunk'&&kind!=='layup'&&d>6.75?3:2;b.st='air';b.owner=null;b.shooter=A;b.kind=kind;b.pts=pts;b.noCount=!!A.act.noCount;
  if(blocked){b.x=hd.x;b.y=hd.y;b.z=hd.z;const ang=Math.atan2(A.x-o.x,A.z-o.z);b.vx=Math.sin(ang)*rnd(3,5);b.vz=Math.cos(ang)*rnd(3,5);b.vy=rnd(1,2.5);b.st='loose';sfx('block');showPrompt(o.isBot?L('Bị chắn bóng!','Blocked!'):L('CHẮN BÓNG!','BLOCKED!'),1.3);return;}
  const miss=make?null:{x:rnd(-.25,.25),z:(Math.random()<.5?-1:1)*rnd(.22,.34)};
  b.fl={sx:hd.x,sy:hd.y,sz:hd.z,tx:h.x+(miss?miss.x:0),ty:h.y+(miss?.04:.03),tz:h.z+(miss?miss.z:0),t:0,T:kind==='dunk'?.12:kind==='layup'?.42:.62+d*.05,apex:kind==='dunk'?h.y+.2:kind==='layup'?h.y+.55:Math.max(hd.y,h.y)+.85+d*.12,make,miss};}
function hpHand(A,side){const e=side>0?A.H.elR:A.H.elL;e.updateWorldMatrix(true,false);const v=new T.Vector3(0,-.33,.06).applyMatrix4(e.matrixWorld);if(!(typeof v.x==='number'&&isFinite(v.x)))return{x:A.x+Math.sin(A.h)*.3,y:A.y+A.jy+1.9,z:A.z+Math.cos(A.h)*.3};return v;}
function hpBallUpdate(dt){const b=HP.ball,h=HP.hoop,m=hpBallMesh(),fl=hpFloor()+.12;
  if(b.st==='held'){const A=b.owner;if(A.act&&(A.act.k==='shot'||A.act.k==='layup'||A.act.k==='dunk')&&!A.act.rel){const p=hpHand(A,1),q=hpHand(A,-1);b.x=(p.x+q.x)/2;b.y=(p.y+q.y)/2+.04;b.z=(p.z+q.z)/2;if(A.act.k==='layup'){b.x=p.x;b.y=p.y+.08;b.z=p.z;}}
    else{// dribble: the ball bounces between the floor and the dribbling hand
      A.dph+=dt*(A.spd>3?11:8.5);const c=Math.abs(Math.cos(A.dph)),side=A.act&&A.act.k==='cross'?(1-2*sm(A.act.t/.3))*-A.act.dir:A.hand;const fx=Math.sin(A.h),fz=Math.cos(A.h),rx=Math.cos(A.h),rz=-Math.sin(A.h);
      const lead=A.spd>3?.55:.32,hx=A.x+fx*lead+rx*side*.3,hz=A.z+fz*lead+rz*side*.3,top=A.y+A.jy+.88;b.x=hx;b.z=hz;b.y=fl+(top-fl)*c;if(c<.12&&!b.down){b.down=true;sfx('bounce');}if(c>.5)b.down=false;}
    m.position.set(b.x,b.y,b.z);m.rotation.x+=dt*6;return;}
  if(b.st==='air'&&b.fl){const f=b.fl;f.t+=dt;const u=Math.min(1,f.t/f.T),x=f.sx+(f.tx-f.sx)*u,z=f.sz+(f.tz-f.sz)*u,y=(1-u)*(1-u)*f.sy+2*u*(1-u)*(2*f.apex-(f.sy+f.ty)/2)+u*u*f.ty;b.x=x;b.y=y;b.z=z;m.rotation.z-=dt*10;
    if(u>=1){b.fl=null;if(f.make){b.st='drop';b.dt=0;h.net.scale.set(1,1.3,1);sfx(b.kind==='dunk'?'heavy':'swish');hpScore(b);}else{if(!HP.game)BB.streak=0;b.st='loose';const out=Math.sign(f.miss.z)||1;b.vx=-h.s*rnd(.6,2.2);b.vy=rnd(1.8,3.4);b.vz=out*rnd(.8,2.4);sfx('rim');}}
    m.position.set(b.x,b.y,b.z);return;}
  if(b.st==='drop'){b.dt+=dt;h.net.scale.y+=(1-h.net.scale.y)*Math.min(1,dt*7);b.y-=dt*(1.6+b.dt*9.8);m.position.set(b.x,b.y,b.z);if(b.y<fl+.4){b.st='loose';b.vx=rnd(-.5,.5);b.vy=0;b.vz=rnd(-.5,.5);}return;}
  if(b.st==='loose'){b.vy-=9.8*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;if(b.y<fl){b.y=fl;if(Math.abs(b.vy)>1.3)sfx('bounce');b.vy=-b.vy*.66;b.vx*=.86;b.vz*=.86;}const f2=Math.exp(-.4*dt);b.vx*=f2;b.vz*=f2;
    // stay on the half court
    const xb=h.x-h.s*1.575,xm=xb+h.s*14;const lo=Math.min(xb,xm),hi=Math.max(xb,xm);if(b.x<lo||b.x>hi){b.vx=-b.vx*.5;b.x=clamp(b.x,lo,hi);}if(Math.abs(b.z-h.z)>7.5){b.vz=-b.vz*.5;b.z=clamp(b.z,h.z-7.5,h.z+7.5);}
    m.position.set(b.x,b.y,b.z);m.rotation.x+=b.vz*dt*3;m.rotation.z-=b.vx*dt*3;
    if(!HP.game&&b.y<fl+.3&&Math.hypot(b.vx,b.vz)<1.2){hpGive(HP.PA,false);}// practice: the ball comes back to you
    if(!(HP.game&&HP.game.pause>0))for(const A of[HP.PA,HP.bot])if(A&&!A.act&&A.stun<=0&&hyp(A.x-b.x,A.z-b.z)<.75&&b.y<1.7){const shooterTeam=b.shooter?(b.shooter.isBot?1:0):-1;hpGive(A,HP.game&&shooterTeam!==-1&&shooterTeam!==(A.isBot?1:0));break;}}}
function hpScore(b){const g=HP.game,A=b.shooter,pts=b.pts;
  if(!g){BB.made++;BB.streak++;BB.score+=pts;const cash=pts===3?25:b.kind==='dunk'?20:10;save.money+=cash;banner(b.kind==='dunk'?L('ÚP RỔ!','SLAM DUNK!'):pts===3?L('BA ĐIỂM!','THREE!'):L('VÀO!','BUCKET!'),`+${pts} · +${fmt$(cash)}`,1.3);if(BB.board)BB.board.draw();return;}
  if(b.noCount){showPrompt(L('Không tính: chưa ra ngoài vạch 3 điểm sau khi đổi bóng','No basket: take it beyond the arc after a change of possession'),2.2);g.pause=1;g.next=A.isBot?0:1;return;}
  const t=A.isBot?1:0;g.sc[t]+=pts;banner(A.isBot?`${HP.bot.name} +${pts}`:(b.kind==='dunk'?L('ÚP RỔ!','SLAM DUNK!'):pts===3?L('BA ĐIỂM!','THREE!'):L('VÀO!','BUCKET!'))+` +${pts}`,`${L('Bạn','You')} ${g.sc[0]} - ${g.sc[1]} ${HP.bot.name}`,1.6);if(BB.board)BB.board.draw();
  if(g.sc[t]>=g.to){g.over=t===0?'win':'lose';g.endT=1;g.pause=99;return;}
  g.pause=1.1;g.next=t===0?1:0;}
// ---- bot brain ----
function hpBot(dt){const B=HP.bot,A=HP.PA,b=HP.ball,h=HP.hoop,g=HP.game;if(!B)return;B.cool-=dt;
  if(B.stun>0){B.stun-=dt;B.spd=0;return;}
  if(B.act)return;let tx=B.x,tz=B.z,sp=0;
  if(b.st==='held'&&b.owner===B){// offence
    const d=dRim(B),gap=hyp(A.x-B.x,A.z-B.z);B.think=(B.think||0)-dt;
    if(g&&g.clear){if(d<7.3){const o=hpTop(8);tx=o.x;tz=B.z;sp=5;}else g.clear=false;}
    else{if(B.think<=0){B.think=rnd(.35,.7);if(d<2.6){hpStart(B,Math.random()<.4?'dunk':'layup');return;}if(d<7.4&&gap>1.9&&Math.random()<.45){hpStart(B,'shot');return;}if(gap<1.3&&Math.random()<.3){hpStart(B,'cross');return;}if(d<4.6&&Math.random()<.5){hpStart(B,Math.random()<.3?'dunk':'layup');return;}if(d<6.2&&Math.random()<.18){hpStart(B,'shot');return;}}
      const side=(B.z>h.z?1:-1)*(gap<1.5?1.6:.6);tx=h.x+h.s*1.4;tz=h.z+side;sp=4.9;}}
  else if(b.st==='held'&&b.owner===A){// defence: stay between the player and the rim
    const dx=h.x-A.x,dz=h.z-A.z,d=hyp(dx,dz)||1;tx=A.x+dx/d*1.15;tz=A.z+dz/d*1.15;sp=5.4;hpFace(B,A);
    if(hyp(A.x-B.x,A.z-B.z)<1.15&&B.cool<=0&&Math.random()<dt*.55&&!(A.act&&A.act.k==='cross')){hpStart(B,'steal');B.cool=1.2;return;}}
  else{tx=b.x;tz=b.z;sp=5.8;}
  const dx=tx-B.x,dz=tz-B.z,d=hyp(dx,dz);if(d>.12){const s=Math.min(d,sp*dt);B.x+=dx/d*s;B.z+=dz/d*s;B.spd=sp*Math.min(1,d/.5);if(!(b.owner===A&&b.st==='held'))B.h=lerpA(B.h,Math.atan2(dx,dz),1-Math.exp(-10*dt));}else B.spd=0;
  if(b.st==='held'&&b.owner===A)hpFace(B,A);}
// ---- poses: blended on top of the walk/run cycle ----
function hpPose(A,dt){const H=A.H,a=A.act,hasBall=HP.ball&&HP.ball.st==='held'&&HP.ball.owner===A,k=1-Math.exp(-dt*22);
  const set=(o,ax,v)=>{o.rotation[ax]=hpLerp(o.rotation[ax],v,k);};
  // athletic stance: bent knees, low hips, slight lean
  const low=A.spd<3?1:.5;H.legL.rotation.x-=.32*low;H.legR.rotation.x-=.32*low;H.knL.rotation.x+=.55*low;H.knR.rotation.x+=.55*low;H.hips.position.y-=.1*low;H.spine.rotation.x+=.14;
  if(!a){if(hasBall){const c=Math.abs(Math.cos(A.dph)),dr=A.hand>0?H.armR:H.armL,de=A.hand>0?H.elR:H.elL,ot=A.hand>0?H.armL:H.armR,oe=A.hand>0?H.elL:H.elR;
      dr.rotation.x=-.45-.25*c;de.rotation.x=-.75+.45*(1-c);dr.rotation.z=A.hand*.18;ot.rotation.x=-.75;oe.rotation.x=-1.25;ot.rotation.z=-A.hand*.35;}
    else{// defensive slide: arms out wide
      H.armL.rotation.x=-.55;H.armR.rotation.x=-.55;H.armL.rotation.z=-.85;H.armR.rotation.z=.85;H.elL.rotation.x=-.5;H.elR.rotation.x=-.5;H.hips.position.y-=.05;}
    return;}
  const t=a.t;H.armL.rotation.z=-.07;H.armR.rotation.z=.07;
  if(a.k==='shot'){const g=sm(t/.22),rise=sm((t-.22)/.28),fol=t>.5?1:0;
    H.knL.rotation.x+=.6*g*(1-rise);H.knR.rotation.x+=.6*g*(1-rise);H.legL.rotation.x-=.35*g*(1-rise);H.legR.rotation.x-=.35*g*(1-rise);H.hips.position.y-=.12*g*(1-rise);
    if(A.jy>.05){H.knL.rotation.x=.35;H.knR.rotation.x=.25;H.legL.rotation.x=-.15;H.legR.rotation.x=.05;}
    H.armR.rotation.x=hpLerp(-1.2,-2.85,rise);H.elR.rotation.x=fol?hpLerp(-1.4,-.05,sm((t-.5)/.1)):hpLerp(-1.6,-1.4,rise);H.armL.rotation.x=hpLerp(-1.2,-2.5,rise)*(fol?1-sm((t-.5)/.2)*.5:1);H.elL.rotation.x=hpLerp(-1.6,-1.1,rise);H.armL.rotation.z=-.25*rise;H.spine.rotation.x=.05;}
  else if(a.k==='layup'){const air=t>.45;if(!air){const s=Math.sin(t*16);H.legL.rotation.x=s*.8;H.legR.rotation.x=-s*.8;H.knL.rotation.x=.5+Math.max(0,-s);H.knR.rotation.x=.5+Math.max(0,s);H.armR.rotation.x=-1.1;H.elR.rotation.x=-1.4;H.armL.rotation.x=-1.1;H.elL.rotation.x=-1.4;}
    else{const r=sm((t-.45)/.25);H.legL.rotation.x=-1.35*r;H.knL.rotation.x=1.5*r;H.legR.rotation.x=.25;H.knR.rotation.x=.2;H.armR.rotation.x=hpLerp(-1.1,-3.0,r);H.elR.rotation.x=hpLerp(-1.4,-.15,r);H.armL.rotation.x=-1.2;H.elL.rotation.x=-1.2;H.armL.rotation.z=-.4;H.spine.rotation.x=-.05;}}
  else if(a.k==='dunk'){if(t<.42){const s=Math.sin(t*20);H.legL.rotation.x=s*.9;H.legR.rotation.x=-s*.9;H.knL.rotation.x=.4+Math.max(0,-s)*1.2;H.knR.rotation.x=.4+Math.max(0,s)*1.2;H.armL.rotation.x=H.armR.rotation.x=-1;H.elL.rotation.x=H.elR.rotation.x=-1.3;H.spine.rotation.x=.3;}
    else if(t<.8){const r=sm((t-.42)/.3);H.armL.rotation.x=H.armR.rotation.x=hpLerp(-1,-3.05,r);H.elL.rotation.x=H.elR.rotation.x=hpLerp(-1.3,-.35,r);H.knL.rotation.x=H.knR.rotation.x=hpLerp(1.2,.6,r);H.legL.rotation.x=H.legR.rotation.x=-.4;H.spine.rotation.x=-.1;}
    else if(t<1.18){const sw=Math.sin((t-.8)*10)*.15;H.armL.rotation.x=H.armR.rotation.x=-2.95;H.elL.rotation.x=H.elR.rotation.x=-.15;H.armL.rotation.z=-.25;H.armR.rotation.z=.25;H.legL.rotation.x=H.legR.rotation.x=.25+sw;H.knL.rotation.x=H.knR.rotation.x=.5;H.spine.rotation.x=-.12+sw*.5;}
    else{const r=sm((t-1.18)/.3);H.armL.rotation.x=H.armR.rotation.x=hpLerp(-2.9,-.4,r);H.elL.rotation.x=H.elR.rotation.x=-.4;H.knL.rotation.x=H.knR.rotation.x=hpLerp(.5,.9,r);H.legL.rotation.x=H.legR.rotation.x=-.45*r;H.hips.position.y-=.12*r;}}
  else if(a.k==='cross'){const c=1-2*sm(t/.3);const dr=H.armR,dl=H.armL;dr.rotation.x=-.5;dl.rotation.x=-.5;H.elR.rotation.x=-.6;H.elL.rotation.x=-.6;H.armR.rotation.z=.1+(c<0?.4:0);H.armL.rotation.z=-.1-(c>0?.4:0);H.spine.rotation.z=-a.dir*.18*Math.sin(Math.PI*t/.36);H.hips.position.y-=.08;H.spine.rotation.x+=.12;}
  else if(a.k==='steal'){const r=Math.sin(Math.PI*Math.min(1,t/.4));H.armR.rotation.x=-1.45*r-.3;H.elR.rotation.x=-.2;H.spine.rotation.x+=.35*r;H.legL.rotation.x=-.7*r;H.knL.rotation.x=.9*r;}
  else if(a.k==='block'){const r=sm(t/.25);H.armL.rotation.x=H.armR.rotation.x=hpLerp(-.6,-3.05,r);H.elL.rotation.x=H.elR.rotation.x=-.1;H.armL.rotation.z=-.15;H.armR.rotation.z=.15;H.knL.rotation.x=A.jy>.05?.3:.8;H.knR.rotation.x=A.jy>.05?.3:.8;}}
// ---- per-frame ----
function hpPlayer(dt,fwd,side,sprint){const A=HP.PA;P.H.guard=0;P.H.hold=0;P.H.aim=0;A.x=P.x;A.z=P.z;A.y=P.y;A.h=P.h;
  if(A.stun>0){A.stun-=dt;fwd=side=0;}
  const locked=A.act&&A.act.k!=='cross'&&A.act.k!=='steal';let spd=0;
  if(!locked){const y=cam.yaw,fx=Math.sin(y),fz=Math.cos(y),rx=-Math.cos(y),rz=Math.sin(y);let mx=fx*fwd+rx*side,mz=fz*fwd+rz*side;const n=hyp(mx,mz);
    if(n>.05){const def=!(HP.ball.st==='held'&&HP.ball.owner===A);spd=(sprint?6.6:4.4)*Math.min(1,n);mx/=n;mz/=n;A.x+=mx*spd*dt;A.z+=mz*spd*dt;
      if(def&&HP.bot)hpFace(A,HP.ball.owner&&HP.ball.st==='held'?HP.ball.owner:HP.ball);else A.h=lerpA(A.h,Math.atan2(mx,mz),1-Math.exp(-12*dt));}}
  A.spd=spd;hpActUpdate(A,dt);const p=resolve(A.x,A.z,.38);if(p){A.x+=p[0];A.z+=p[1];}hpClamp(A);
  if(HP.bot){const B=HP.bot,dx=A.x-B.x,dz=A.z-B.z,d=hyp(dx,dz);if(d<.72&&d>1e-3){const o=(.72-d)/2;A.x+=dx/d*o;A.z+=dz/d*o;B.x-=dx/d*o;B.z-=dz/d*o;}}
  P.x=A.x;P.z=A.z;P.h=A.h;P.moving=spd;P.y=hpFloor()+(P.inside?0:0);
  P.H.root.position.set(P.x,P.y+A.jy,P.z);P.H.root.rotation.y=P.h;animHuman(P.H,dt,A.act?0:spd,time);hpPose(A,dt);}
function bbUpdate(dt){if(!HP.on)return;const h=HP.hoop;
  if(P.car||P.koT>0||(h.inside||null)!==(P.inside||null)||hyp(P.x-h.x,P.z-h.z)>26){hpExit();return;}
  const g=HP.game;if(g&&g.over){g.endT-=dt;if(g.endT<=0){const win=g.over==='win';banner(win?L('BẠN THẮNG!','YOU WIN!'):L('BẠN THUA','YOU LOST'),`${g.sc[0]} - ${g.sc[1]}`+(win?' · +$500':''),4);if(win){save.money+=500;sfx('cash');writeSave();}HP.game=null;if(HP.bot){scene.remove(HP.bot.H.root);HP.bot=null;}hpGive(HP.PA,false);if(BB.board)BB.board.draw();}}
  if(g&&g.clear&&HP.ball.st==='held'&&HP.ball.owner&&dRim(HP.ball.owner)>6.9)g.clear=false;if(g&&g.pause>0){g.pause-=dt;if(g.pause<=0&&g.next!=null){const n=g.next;g.next=null;hpReset(n);}}
  if(HP.bot){const B=HP.bot;hpBot(dt);hpActUpdate(B,dt);hpClamp(B);B.y=hpFloor();B.H.root.position.set(B.x,B.y+B.jy,B.z);B.H.root.rotation.y=B.h;animHuman(B.H,dt,B.act?0:B.spd,time);hpPose(B,dt);}
  hpBallUpdate(dt);hpUIUpdate();}
// ---- on-screen buttons ----
function hpUI(show){if(!HP.ui){const d=document.createElement('div');d.className='nc-hp';d.innerHTML='<div class="nc-hp-sc"></div><div class="nc-hp-b"></div>';root.appendChild(d);HP.ui=d;
    d.querySelector('.nc-hp-b').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-hk]');if(!b)return;e.preventDefault();e.stopPropagation();hpKey(b.dataset.hk);});}
  HP.ui.hidden=!show;HP.uiKey='';}
function hpUIUpdate(){if(!HP.ui)return;const A=HP.PA,b=HP.ball,mine=b&&b.st==='held'&&b.owner===A,g=HP.game;const key=[mine,!!g,g&&g.sc.join('-'),g&&g.clear,dRim(A)<3.8].join('|');if(key===HP.uiKey)return;HP.uiKey=key;
  const B=(k,l,s)=>`<button type="button" data-hk="${k}"><b>${l}</b>${MOBILE?'':`<kbd>${s}</kbd>`}</button>`;
  HP.ui.querySelector('.nc-hp-b').innerHTML=(mine?B('j',L('Ném','Shoot'),'J')+B('k',L('Layup','Layup'),'K')+B('l',L('Úp rổ','Dunk'),'L')+B(' ',L('Đảo bóng','Crossover'),'Space'):B('j',L('Cướp bóng','Steal'),'J')+B('k',L('Chắn bóng','Block'),'K'))+(g?'':B('1v1',L('Solo 1v1','1v1 bot'),'V'))+B('e',L('Thoát','Leave'),'E');
  HP.ui.querySelector('.nc-hp-sc').innerHTML=g?`<span>${L('Bạn','You')} <b>${g.sc[0]}</b></span><i>${L('tới','to')} ${g.to}</i><span><b>${g.sc[1]}</b> ${HP.bot?HP.bot.name:'Bot'}</span>${g.clear?`<em>${g.poss===0?L('Đưa bóng ra ngoài vạch 3 điểm','Take it beyond the arc'):L('Bot đang đưa bóng ra ngoài','Bot is clearing the ball')}</em>`:''}`:`<em>${L('Tập ném','Practice')} · ${BB.made}/${BB.taken}</em>`;}

/* ================= SHOPS 2: 24h store, barber, nail salon · store robberies · NEXUS MALL (3 floors, escalators, elevator) · a door on every building =================
   Robbery: walk to any shop counter and press X (or aim a gun at the cashier). With a gun the cashier puts his hands up and fills a bag;
   barehanded you knock him out and empty the till. Then crack the safe in the back: the dial spins, the door swings open and the cash flies out. */
const MALLS={};let MALL={X:6300,Z:0,lv:0,ramp:null,Y:[0,6,12]};
function lvOK(c){if(c.off)return false;if(c.lv===undefined)return true;if(typeof c.lv==='string')return MALL.ramp===c.lv;return !MALL.ramp&&MALL.lv===c.lv;}
function mcol(x0,x1,z0,z1,y0,y1,lv){return addCol({t:'b',x0,x1,z0,z1,h:y1,y0,lv});}
ITX.mglass={c:'#bfe3ef',r:.05};IMAT.mglass=new T.MeshStandardMaterial({color:lin('#cfeaf3'),roughness:.04,metalness:.2,transparent:true,opacity:.22,depthWrite:false,envMapIntensity:1.2});
ITX.pinkW={map:plasterTex('#f6dbe4'),r:.85};ITX.mallTile={map:tileTex('#c9c1b4','#8f877b',2,4),r:.22};ITX.sage={map:plasterTex('#d9e4d6'),r:.85};ITX.navy={c:'#22324a',r:.6};ITX.leather={c:'#7a1f24',r:.45};ITX.oakDk={map:plankTex('#7a5232','#3a2412'),r:.5};
/* a unit frame: u runs along the shop front, v from the front (0) to the back (D); h = the direction the front faces */
function UF(x0,x1,z0,z1,front){const f={front};
  if(front==='z1'){f.W=x1-x0;f.D=z1-z0;f.p=(u,v)=>[x0+u,z1-v];f.h=0;}
  else if(front==='z0'){f.W=x1-x0;f.D=z1-z0;f.p=(u,v)=>[x1-u,z0+v];f.h=Math.PI;}
  else if(front==='x1'){f.W=z1-z0;f.D=x1-x0;f.p=(u,v)=>[x1-v,z1-u];f.h=Math.PI/2;}
  else{f.W=z1-z0;f.D=x1-x0;f.p=(u,v)=>[x0+v,z0+u];f.h=-Math.PI/2;}
  f.r=(u0,u1,v0,v1)=>{const a=f.p(u0,v0),b=f.p(u1,v1);return[Math.min(a[0],b[0]),Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[1],b[1])];};return f;}
function ubox(F,k,u0,u1,y0,y1,v0,v1,o){const[a,b,c,d]=F.r(u0,u1,v0,v1);if(k[0]==='#')ibox(a,b,y0,y1,c,d,k);else itb(k,a,b,y0,y1,c,d,o&&o.ts?{ts:o.ts}:undefined);if(o&&o.col)mcol(a,b,c,d,y0,y1,o.lv);}
function ucyl(F,k,u,v,y0,y1,r0,r1,seg){const[x,z]=F.p(u,v);cyl(k,x,y0,y1,z,r0,r1,seg);}
/* ---------- safe ---------- */
const SAFE_M={body:new T.MeshStandardMaterial({color:lin('#30353c'),roughness:.32,metalness:.85}),door:new T.MeshStandardMaterial({color:lin('#454b54'),roughness:.28,metalness:.9}),
  chrome:new T.MeshStandardMaterial({color:lin('#e9edf1'),roughness:.12,metalness:1}),gold:new T.MeshStandardMaterial({color:lin('#e0b04a'),roughness:.22,metalness:1,emissive:lin('#5a3c08'),emissiveIntensity:.6}),
  cash:new T.MeshStandardMaterial({color:lin('#5a9e62'),roughness:.85}),band:new T.MeshStandardMaterial({color:lin('#f3e6c2'),roughness:.8}),inner:new T.MeshStandardMaterial({color:lin('#15171a'),roughness:.9}),
  bag:new T.MeshStandardMaterial({color:lin('#2b2b2b'),roughness:.9}),red:new T.MeshBasicMaterial({color:0xff2a2a,toneMapped:false})};
function makeSafe(x,y,z,h){const g=new T.Group();g.position.set(x,y,z);g.rotation.y=h;scene.add(g);const W=.92,H=1.08,D=.78,t=.07;
  // merged parts: one mesh per material so a safe costs a handful of draw calls
  const parts={};const bx=(k,w,hh,d,px,py,pz,rz)=>{const b=new T.BoxGeometry(w,hh,d);if(rz)b.rotateZ(rz);b.translate(px,py,pz);(parts[k]||(parts[k]=[])).push(b);};
  const flush=(par,k,m)=>{if(!parts[k])return null;const me=new T.Mesh(mergeGeos(parts[k]),m);me.castShadow=me.receiveShadow=Q.shadows;par.add(me);parts[k]=null;return me;};
  bx('b',W,H,t,0,H/2,-D/2+t/2);bx('b',t,H,D,-W/2+t/2,H/2,0);bx('b',t,H,D,W/2-t/2,H/2,0);bx('b',W,t,D,0,H-t/2,0);bx('b',W,.14,D,0,.07,0);bx('b',W-2*t,.03,D-t-.04,0,H*.52,-.02);flush(g,'b',SAFE_M.body);
  bx('i',W-2*t,H-.2,.01,0,H/2,-D/2+t+.01);flush(g,'i',SAFE_M.inner);
  const loot=[];for(let i=0;i<3;i++)for(let j=0;j<2;j++){const p=new T.Vector3(-.25+i*.25,H*.52+.05+j*.075,-.05);bx('c',.2,.07,.11,p.x,p.y,p.z);bx('n',.04,.075,.115,p.x,p.y,p.z);loot.push({p,m:SAFE_M.cash});}
  for(let i=0;i<3;i++){const p=new T.Vector3(-.27+i*.27,.18,0);bx('g',.24,.07,.11,p.x,p.y,p.z);loot.push({p,m:SAFE_M.gold});}
  const lootM=[flush(g,'c',SAFE_M.cash),flush(g,'n',SAFE_M.band),flush(g,'g',SAFE_M.gold)];
  const piv=new T.Group();piv.position.set(-W/2,0,D/2);g.add(piv);bx('d',W,H,.08,W/2,H/2,.04);bx('d',W*.8,H*.8,.02,W/2,H/2,.085);flush(piv,'d',SAFE_M.door);
  for(let k=0;k<3;k++)bx('s',.024,.26,.024,W*.5,H*.32,.12,k*Math.PI/3);flush(piv,'s',SAFE_M.chrome);
  const dg=new T.Group();dg.position.set(W*.5,H*.6,.1);piv.add(dg);const dial=new T.Mesh(new T.CylinderGeometry(.12,.12,.05,28),SAFE_M.chrome);dial.rotation.x=Math.PI/2;dg.add(dial);const tk=new T.Mesh(new T.BoxGeometry(.02,.07,.02),SAFE_M.gold);tk.position.set(0,.085,.03);dg.add(tk);
  const led=new T.Mesh(new T.BoxGeometry(.05,.05,.02),SAFE_M.red);led.position.set(W*.85,H*.85,.09);piv.add(led);
  return{g,piv,dg,loot,lootM,led};}
/* ---------- robbable shops ---------- */
const ROBS=[],EXTRA_ACTS=[];let ROB=null,robLast=null,robAim=0;
function robReg(o){const r=Object.assign({st:'idle',t:0,cool:0,y:0,pay:[160,420],spay:[700,1800]},o);ROBS.push(r);return r;}
function robNear(){if(!P.inside||P.car)return null;let best=null,bd=1e9;for(const r of ROBS){if(r.room!==P.inside||Math.abs((r.y||0)-P.y)>2.2)continue;const d=hyp(P.x-r.cx,P.z-r.cz);if(d<bd){bd=d;best=r;}}return best?{r:best,d:bd}:null;}
function robPose(r,k){const H=r.cash;if(!H)return;if(k==='rest'){H.root.rotation.x=0;H.root.position.y=r.y;H.armL.rotation.set(-.08,0,-.07);H.armR.rotation.set(-.08,0,.07);H.elL.rotation.x=H.elR.rotation.x=-.2;H.spine.rotation.x=0;H.head.rotation.x=0;}
  else if(k==='up'){H.armL.rotation.set(-2.95,0,-.25);H.armR.rotation.set(-2.95,0,.25);H.elL.rotation.x=H.elR.rotation.x=-.15;}}
function robReset(r){r.st='idle';r.t=0;robPose(r,'rest');if(r.safe){r.safe.piv.rotation.y=0;for(const m of r.safe.lootM)if(m)m.visible=true;r.safe.led.material=SAFE_M.red;}if(r.bag)r.bag.visible=false;}
function robAlarm(){const a=sfxAC;if(!a||!active)return;const t=a.currentTime;for(let i=0;i<6;i++){const o=a.createOscillator(),g=a.createGain();o.type='square';o.frequency.setValueAtTime(i%2?880:660,t+i*.22);g.gain.setValueAtTime(.0001,t+i*.22);g.gain.linearRampToValueAtTime(.07,t+i*.22+.02);g.gain.linearRampToValueAtTime(.0001,t+i*.22+.2);o.connect(g);g.connect(a.out);o.start(t+i*.22);o.stop(t+i*.22+.22);}}
function robClick(f){const a=sfxAC;if(!a||!active)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type='square';o.frequency.value=f||rnd(1500,2100);g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.001,t+.05);o.connect(g);g.connect(a.out);o.start(t);o.stop(t+.06);}
function robDing(){const a=sfxAC;if(!a||!active)return;const t=a.currentTime;for(const[f,d]of[[988,0],[1319,.16]]){const o=a.createOscillator(),g=a.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t+d);g.gain.linearRampToValueAtTime(.12,t+d+.02);g.gain.exponentialRampToValueAtTime(.001,t+d+.9);o.connect(g);g.connect(a.out);o.start(t+d);o.stop(t+d+1);}}
const FLY=[];
function robFly(from,amount,mat){if(amount){save.money+=amount;writeSave();}const m=new T.Mesh(new T.BoxGeometry(.2,.07,.11),mat||SAFE_M.cash);m.position.copy(from);scene.add(m);FLY.push({m,a:from.clone(),t:0,amount});}
function flyUpdate(dt){for(let i=FLY.length-1;i>=0;i--){const f=FLY[i];f.t+=dt/.55;const k=Math.min(1,f.t),b=new T.Vector3(P.x,P.y+1.2,P.z);f.m.position.lerpVectors(f.a,b,k);f.m.position.y+=Math.sin(k*Math.PI)*.9;f.m.rotation.x+=dt*14;f.m.rotation.y+=dt*9;
    if(k>=1){scene.remove(f.m);f.m.geometry.dispose();FLY.splice(i,1);if(f.amount)sfx('cash');}}}
let robUI=null;
function robUIEl(){if(robUI)return robUI;const d=document.createElement('div');d.className='nc-rob';
  d.innerHTML='<style>.nc-rob .rb{position:absolute;left:50%;top:62%;transform:translateX(-50%);width:min(380px,74vw);text-align:center;font:700 14px Inter,sans-serif;color:#fff;text-shadow:0 1px 3px #000}.nc-rob .rb div{height:11px;border-radius:6px;background:rgba(0,0,0,.6);margin-top:7px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.15)}.nc-rob .rb i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ff3b47,#ffd166)}'
    +'.nc-rob .rbtn{position:absolute;left:50%;bottom:118px;transform:translateX(-50%);pointer-events:auto;background:#d62828;color:#fff;border:0;border-radius:999px;padding:10px 20px 10px 12px;font:800 15px Inter,sans-serif;box-shadow:0 6px 20px rgba(214,40,40,.45);cursor:pointer;display:flex;gap:9px;align-items:center}.nc-rob .rbtn kbd{background:#fff;color:#d62828;border-radius:6px;padding:2px 7px;font:800 13px Inter,sans-serif}'
    +'.nc-rob .rflash{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle,rgba(255,40,40,0) 40%,rgba(255,40,40,.35));opacity:0;transition:opacity .25s}.nc-rob .rflash.on{opacity:1}</style>'
    +'<div class="rflash"></div><div class="rb" hidden><b></b><div><i></i></div></div><button type="button" class="rbtn" hidden><kbd>X</kbd><span></span></button>';
  hudEl.appendChild(d);const b=d.querySelector('.rbtn');b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();sfxInit();robKey();});if(MOBILE)b.querySelector('kbd').remove();
  robUI={bar:d.querySelector('.rb'),barT:d.querySelector('.rb b'),barI:d.querySelector('.rb i'),btn:b,btnT:b.querySelector('span'),flash:d.querySelector('.rflash')};return robUI;}
function robStart(r,armed){if(Date.now()<r.cool){showPrompt(L('Tiệm vừa bị cướp · quay lại sau ','This store was just robbed · come back in ')+Math.ceil((r.cool-Date.now())/60000)+L(' phút',' min'),2);return;}
  if(ROB&&ROB!==r)return;ROB=r;r.armed=armed;r.st=armed?'hold':'fight';r.t=0;r.hit=0;P.h=Math.atan2(r.cash.root.position.x-P.x,r.cash.root.position.z-P.z);cam.shake=.18;robAlarm();crime(2,true);
  const u=robUIEl();u.flash.classList.add('on');setTimeout(()=>u.flash.classList.remove('on'),900);
  banner(L('CƯỚP TIỆM!','STICK-UP!'),armed?L('Chĩa súng · thu ngân đang bỏ tiền vào túi','Gun out · the cashier is filling a bag'):L('Hạ gục thu ngân rồi vét quầy tiền','Knock the cashier out and empty the till'),2.6);}
function robKey(){const n=robNear();if(!n)return;const r=n.r;if(r.st==='idle'&&n.d<3.4)robStart(r,P.weapon!=='fist'&&!!save.weapons[P.weapon]);
  else if(r.st==='regdone'&&r.safe&&hyp(P.x-r.sx,P.z-r.sz)<2.2)robCrack(r);}
function robCrack(r){if(r.st!=='regdone')return;r.st='crack';r.t=0;r.ck=0;P.h=Math.atan2(r.safe.g.position.x-P.x,r.safe.g.position.z-P.z);showPrompt(L('Đang dò mã két...','Cracking the combination...'),1.4);}
function robOption(){const n=robNear();if(!n)return null;const r=n.r;
  if(r.st==='regdone'&&r.safe&&hyp(P.x-r.sx,P.z-r.sz)<2.2)return{k:'E',txt:L('Phá két sắt','Crack the safe'),fn:()=>robCrack(r)};
  if(r.st==='crack'||r.st==='open')return{k:'E',txt:L('Đang phá két...','Cracking the safe...'),fn:()=>{}};return null;}
function robDecor(o){const n=robNear();if(n&&n.r.st==='idle'&&n.d<3.4&&!MOBILE)o.txt+=' · X: '+L('cướp tiệm','rob the store');return o;}
function robTick(dt){const u=robUI||(hudEl?robUIEl():null);if(!u)return;
  if(robLast!==P.inside){robLast=P.inside;for(const r of ROBS)if(r.room===P.inside&&r.st!=='idle'&&(r.st!=='done'||Date.now()>=r.cool))robReset(r);if(ROB&&ROB.room!==P.inside){if(ROB.st!=='done'&&ROB.st!=='regdone')robReset(ROB);ROB=null;}}
  const n=robNear();
  // gun pointed at the cashier for half a second starts a robbery too
  if(!ROB&&n&&n.r.st==='idle'&&n.d<5&&P.aiming&&Date.now()>=n.r.cool){const c=n.r.cash.root.position;if(Math.abs(angD(Math.atan2(c.x-P.x,c.z-P.z),cam.yaw))<.32){robAim+=dt;if(robAim>.5){robAim=0;robStart(n.r,true);}}else robAim=0;}else robAim=0;
  const showBtn=n&&((n.r.st==='idle'&&n.d<3.4&&Date.now()>=n.r.cool)||(n.r.st==='regdone'&&MOBILE&&hyp(P.x-n.r.sx,P.z-n.r.sz)<2.2));u.btn.hidden=!showBtn||!!shopOpen;
  if(showBtn)u.btnT.textContent=n.r.st==='idle'?L('Cướp tiệm','Rob the store'):L('Phá két','Crack the safe');
  MK_SAFE.visible=false;let bar=null;const r=ROB;
  if(r){const H=r.cash;r.t+=dt;
    if(r.st==='hold'){const k=Math.min(1,r.t/.5);H.armL.rotation.x=H.armR.rotation.x=-.08-2.87*k;H.armL.rotation.z=-.07-.18*k;H.armR.rotation.z=.07+.18*k;H.elL.rotation.x=H.elR.rotation.x=-.2+.05*k;H.head.rotation.x=-.1*k;if(r.t>1){r.st='bag';r.t=0;if(r.bag){r.bag.visible=true;r.bag.scale.setScalar(.2);}}}
    else if(r.st==='bag'){const s=r.t*9;H.armR.rotation.set(-1.05+Math.sin(s)*.45,0,.1);H.armL.rotation.set(-1.0+Math.cos(s)*.45,0,-.1);H.elL.rotation.x=H.elR.rotation.x=-.9;H.head.rotation.x=.35;H.spine.rotation.x=.18;
      if(r.bag)r.bag.scale.setScalar(.2+.8*Math.min(1,r.t/3.2));if(Math.random()<dt*3)sfx('swing');bar=[L('Thu ngân đang bỏ tiền vào túi...','The cashier is filling the bag...'),r.t/3.2];
      if(r.t>=3.2){const pay=Math.round(rnd(r.pay[0],r.pay[1])/10)*10;const from=r.bag?r.bag.getWorldPosition(new T.Vector3()):H.root.position.clone().setY(r.y+1.1);if(r.bag)r.bag.visible=false;robFly(from,pay,SAFE_M.bag);H.spine.rotation.x=0;H.head.rotation.x=0;robPose(r,'up');
        r.st='regdone';r.t=0;banner('+'+fmt$(pay),r.safe?L('Két sắt ở phía sau · lại gần bấm E để phá','The safe is in the back · walk up and press E to crack it'):L('Chạy đi trước khi cảnh sát tới!','Run before the cops arrive!'),2.8);if(!r.safe){r.st='done';r.cool=Date.now()+150000;ROB=null;}}}
    else if(r.st==='fight'){P.h=lerpA(P.h,Math.atan2(H.root.position.x-P.x,H.root.position.z-P.z),.3);for(const tt of[0,.42,.84])if(r.t-dt<tt&&r.t>=tt){P.punchCD=0;playerPunch();}
      for(const tt of[.18,.6,1.02])if(r.t-dt<tt&&r.t>=tt){sfx('hit');r.hit=.25;cam.shake=Math.max(cam.shake,.07);}
      if(r.hit>0){r.hit-=dt;const j=Math.max(0,r.hit)/.25;H.spine.rotation.x=-.35*j;H.head.rotation.x=-.4*j;H.armL.rotation.x=H.armR.rotation.x=-.5*j-.08;}
      if(r.t>1.2){const k=Math.min(1,(r.t-1.2)/.45),e=k*k;H.root.rotation.x=-Math.PI/2*e;H.root.position.y=r.y+.16*e;H.armL.rotation.x=H.armR.rotation.x=-2.2*e;if(r.t-dt<1.2)sfx('heavy');}
      bar=r.t<1.2?null:[L('Vét tiền trong quầy...','Emptying the till...'),(r.t-1.2)/1.1];
      if(r.t>=2.3){const pay=Math.round(rnd(r.pay[0],r.pay[1])/10)*10;robFly(new T.Vector3(r.cx,r.y+1.1,r.cz),Math.round(pay/2));robFly(new T.Vector3(r.cx+.2,r.y+1.15,r.cz),pay-Math.round(pay/2));
        r.st='regdone';r.t=0;banner('+'+fmt$(pay),r.safe?L('Két sắt ở phía sau · lại gần bấm E để phá','The safe is in the back · walk up and press E to crack it'):L('Chạy đi trước khi cảnh sát tới!','Run before the cops arrive!'),2.8);if(!r.safe){r.st='done';r.cool=Date.now()+150000;ROB=null;}}}
    else if(r.st==='regdone'){if(r.safe){MK_SAFE.visible=true;MK_SAFE.position.set(r.sx,r.y+.05,r.sz);MK_SAFE.children[0].rotation.z+=dt;}}
    else if(r.st==='crack'){const near=hyp(P.x-r.sx,P.z-r.sz)<2.6;if(near){r.t+=0;r.ck=(r.ck||0)+dt;}else r.t-=dt;
      const p=Math.min(1,(r.ck||0)/5);r.safe.dg.rotation.z+=dt*(Math.sin(r.ck*3)>0?7:-5);if(Math.floor(r.ck*5)!==Math.floor((r.ck-dt)*5)&&near)robClick();
      if(near){P.h=lerpA(P.h,Math.atan2(r.safe.g.position.x-P.x,r.safe.g.position.z-P.z),.2);P.H.punchT=Math.max(P.H.punchT||0,Math.sin(r.ck*6)>.9?.12:0);}
      bar=[near?L('Đang dò mã két · giữ vị trí','Cracking the combination · stay close'):L('Quay lại két sắt!','Get back to the safe!'),p];
      if(p>=1){r.st='open';r.t=0;robClick(2600);setTimeout(()=>robClick(3100),120);r.safe.led.material=SAFE_M.gold;}}
    else if(r.st==='open'){const k=Math.min(1,r.t/1.1),e=1-Math.pow(1-k,3);r.safe.piv.rotation.y=-1.95*e;if(r.t-dt<.05)sfx('heavy');
      if(r.t>.7&&!r.paid){r.paid=1;const tot=Math.round(rnd(r.spay[0],r.spay[1])/10)*10;r.lastPay=tot;const L2=r.safe.loot;const each=Math.floor(tot/L2.length);r.safe.g.updateMatrixWorld();const wps=L2.map(l=>l.p.clone().applyMatrix4(r.safe.g.matrixWorld));for(const m of r.safe.lootM)if(m)m.visible=false;L2.forEach((l,i)=>setTimeout(()=>robFly(wps[i],i===L2.length-1?tot-each*(L2.length-1):each,l.m),i*110));}
      if(r.t>2.4){r.st='done';r.paid=0;r.cool=Date.now()+150000;ROB=null;stars=Math.max(stars,3);evadeT=0;lastSeen={x:P.x,z:P.z};robAlarm();
        banner(L('PHÁ KÉT THÀNH CÔNG','SAFE CRACKED')+' +'+fmt$(r.lastPay||0),L('3 sao truy nã · chạy ra ngoài và cắt đuôi cảnh sát','3 wanted stars · get out and lose the cops'),3.4);}}}
  u.bar.hidden=!bar;if(bar){u.barT.textContent=bar[0];u.barI.style.width=Math.round(clamp(bar[1],0,1)*100)+'%';}
  flyUpdate(dt);}
const MK_SAFE=markerRing(0xffd166,.75);MK_SAFE.visible=false;
/* place a safe in a free corner the player can walk to (flood fill from the door), as close to the cashier as possible */
function autoSafe(R,cash,y){const st=.5,x0=R.x0+.4,z0=R.z0+.4,nx=Math.floor((R.x1-R.x0-.8)/st)+1,nz=Math.floor((R.z1-R.z0-.8)/st)+1,ok=new Uint8Array(nx*nz),seen=new Uint8Array(nx*nz);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)ok[j*nx+i]=resolve(x0+i*st,z0+j*st,.42)?0:1;
  const si=Math.round((R.door.x-x0)/st),sj=Math.round((R.door.z-.6-z0)/st);const q=[];if(si>=0&&si<nx&&sj>=0&&sj<nz&&ok[sj*nx+si]){q.push(sj*nx+si);seen[sj*nx+si]=1;}
  while(q.length){const c=q.pop(),i=c%nx,j=(c-i)/nx;for(const[di,dj]of[[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=nx||b>=nz)continue;const k=b*nx+a;if(!seen[k]&&ok[k]){seen[k]=1;q.push(k);}}}
  let best=null,bd=1e9;const cx=cash.root.position.x,cz=cash.root.position.z;
  const tryWall=(sx,sz,h)=>{const ax=Math.cos(h),az=-Math.sin(h);if(resolve(sx,sz,.42)||resolve(sx+ax*.3,sz+az*.3,.42)||resolve(sx-ax*.3,sz-az*.3,.42))return;const fx=Math.sin(h),fz=Math.cos(h),px=sx+fx*1.0,pz=sz+fz*1.0;const i=Math.round((px-x0)/st),j=Math.round((pz-z0)/st);if(i<0||j<0||i>=nx||j>=nz||!seen[j*nx+i])return;
    if(hyp(sx-R.door.x,sz-R.door.z)<4.5)return;const d=hyp(sx-cx,sz-cz);if(d<1.4)return;if(d<bd){bd=d;best={x:sx,z:sz,h,px,pz};}};
  for(let x=R.x0+.9;x<R.x1-.9;x+=.5){tryWall(x,R.z0+.55,0);}for(let z=R.z0+.9;z<R.z1-.9;z+=.5){tryWall(R.x0+.55,z,Math.PI/2);tryWall(R.x1-.55,z,-Math.PI/2);}
  if(!best)return null;const s=makeSafe(best.x,y||0,best.z,best.h);addCol({t:'b',x0:best.x-.5,x1:best.x+.5,z0:best.z-.5,z1:best.z+.5,h:(y||0)+1.1});return{s,px:best.px,pz:best.pz};}
function cashBag(x,y,z){const b=new T.Mesh(new T.SphereGeometry(.2,12,9),SAFE_M.bag);b.scale.setScalar(.2);b.position.set(x,y,z);b.visible=false;scene.add(b);return b;}
/* ---------- shop furnishing by type (also used for the mall units) ---------- */
const SHOPTYPE={
  mart24:{n:'Nexus 24h',kind:'market',bg:'#0f9d58',fg:'#fff',cols:['#e63946','#ffb703','#2a9d8f','#3a86ff','#f4a261','#6a994e','#ff8fab','#8338ec'],fridge:1,floor:'tileW'},
  pharmacy:{n:L('Nhà thuốc Hoa Sen','Lotus Pharmacy'),kind:'market',bg:'#1b998b',fg:'#fff',cols:['#ffffff','#e0f2f1','#80cbc4','#4db6ac','#ef5350','#90caf9'],floor:'tileW',shop:'pharmacy'},
  tech:{n:'Nexus Tech',kind:'market',bg:'#111827',fg:'#7dd3fc',cols:['#1f2937','#374151','#111827','#0ea5e9','#e5e7eb'],floor:'marbleDk',shop:'tech',pay:[300,700],spay:[1500,3200]},
  toys:{n:L('Thế Giới Đồ Chơi','Toy World'),kind:'market',bg:'#ff6b6b',fg:'#fff',cols:['#ff595e','#ffca3a','#8ac926','#1982c4','#6a4c93','#ff924c'],floor:'oak',shop:'toys'},
  books:{n:L('Nhà sách Gió','Wind Bookstore'),kind:'market',bg:'#3d405b',fg:'#f2cc8f',cols:['#8d5524','#c68642','#3d405b','#81b29a','#e07a5f','#f2cc8f','#264653'],floor:'oak',shop:'books'},
  cosm:{n:L('Mỹ phẩm Mây','Cloud Cosmetics'),kind:'market',bg:'#ffafcc',fg:'#5a1a3a',cols:['#ffc8dd','#ffafcc','#cdb4db','#ffffff','#e5989b'],floor:'marble',shop:'cosm'},
  clothes:{n:L('Lụa Boutique','Silk Boutique'),kind:'fashion',bg:'#ad8dff',fg:'#fff',floor:'oak',shop:'clothes'},
  urban:{n:'Urban Wear',kind:'fashion',bg:'#1d1d1d',fg:'#c1f354',floor:'marbleDk',shop:'clothes'},
  shoes:{n:'Sneaker Lab',kind:'fashion',bg:'#f8f9fa',fg:'#e63946',floor:'oak',shop:'clothes',shoes:1},
  sport:{n:L('Thể Thao 24','Sport 24'),kind:'fashion',bg:'#e63946',fg:'#fff',floor:'oakDk',shop:'clothes'},
  outlet:{n:'Nexus Outlet',kind:'fashion',bg:'#ffd166',fg:'#1d1d1d',floor:'oak',shop:'clothes'},
  jewel:{n:L('Kim Hoàn Ngọc Bảo','Ngoc Bao Jewellers'),kind:'jewel',bg:'#1d1d1d',fg:'#e0b04a',floor:'marbleDk',shop:'jewel',pay:[600,1400],spay:[4000,8000]},
  watch:{n:L('Đồng Hồ Thời Gian','Time Watches'),kind:'jewel',bg:'#0b2545',fg:'#e0b04a',floor:'marbleDk',shop:'watch',pay:[500,1100],spay:[2500,5000]},
  optic:{n:L('Kính Mắt Sáng','Bright Optics'),kind:'jewel',bg:'#ffffff',fg:'#1d3557',floor:'marble',shop:'optic'},
  bags:{n:L('Túi Xinh','Pretty Bags'),kind:'fashion',bg:'#ffb4a2',fg:'#6d2e46',floor:'marble',shop:'bags'},
  barber:{n:L('Tóc Đẹp Barber','Good Hair Barber'),kind:'salon',bg:'#1d3557',fg:'#fff',floor:'tileK',shop:'barber',pole:1},
  nails:{n:L('Nail Hồng','Pink Nails'),kind:'salon',bg:'#ff8fab',fg:'#fff',floor:'marble',shop:'nails',nails:1},
  arcade:{n:'Arcade Nexus',kind:'arcade',bg:'#240046',fg:'#ff4ecd',floor:'navy',shop:'arcade'},
  coffee:{n:L('Cà Phê Gác Mái','Attic Coffee'),kind:'food',bg:'#6f4e37',fg:'#fff',floor:'oakDk',shop:'coffee'},
  com:{n:L('Cơm Tấm Cô Ba',"Co Ba's Broken Rice"),kind:'food',bg:'#ffb703',fg:'#1d1d1d',floor:'tileK',shop:'food'},
  pizza:{n:L('Pizza Lửa Hồng','Pink Flame Pizza'),kind:'food',bg:'#c1121f',fg:'#fff',floor:'tileK',shop:'pizza'},
  boba:{n:L('Trà Sữa Mây','Cloud Bubble Tea'),kind:'food',bg:'#a47148',fg:'#fff',floor:'tileW',shop:'boba'},
  pho:{n:L('Phở Hà Thành','Ha Thanh Pho'),kind:'food',bg:'#bc4749',fg:'#fff',floor:'tileK',shop:'pho'},
  bbq:{n:L('Lẩu Nướng Khói','Smoke Hotpot & Grill'),kind:'food',bg:'#370617',fg:'#ffba08',floor:'oakDk',shop:'bbq'},
  sushi:{n:L('Sushi Sóng','Wave Sushi'),kind:'food',bg:'#f1faee',fg:'#e63946',floor:'oak',shop:'sushi'},
  kem:{n:L('Kem Tuyết','Snow Ice Cream'),kind:'food',bg:'#bde0fe',fg:'#1d3557',floor:'tileW',shop:'kem'}};
SHOPTYPE.mart24.shop='mart24';SHOPTYPE.barber.shop='barber';SHOPTYPE.nails.shop='nails';
const STEX={},SIGNGB={};
function shopSignQ(t,x,y,z,h,w,hh){const g=SIGNGB[t]||(SIGNGB[t]=new GB());const rx=Math.cos(h),rz=-Math.sin(h),n=[Math.sin(h),0,Math.cos(h)];g.quad([x-rx*w/2,y-hh/2,z-rz*w/2],[x+rx*w/2,y-hh/2,z+rz*w/2],[x+rx*w/2,y+hh/2,z+rz*w/2],[x-rx*w/2,y+hh/2,z-rz*w/2],n,[[0,0],[1,0],[1,1],[0,1]]);}
function signMat(t){if(STEX[t])return STEX[t];const S=SHOPTYPE[t];const tx=textTex(S.n,{fg:S.fg,bg:S.bg,size:66,w:1024,h:160,glow:S.fg});return STEX[t]=new T.MeshBasicMaterial({map:tx,toneMapped:false});}
function shopSign(t,x,y,z,h,w,hh){const m=new T.Mesh(new T.PlaneGeometry(w,hh),signMat(t));m.position.set(x,y,z);m.rotation.y=h;scene.add(m);return m;}
function furnish(F,type,y,lv,roomId,R){const S=SHOPTYPE[type],W=F.W,D=F.D,col={col:1,lv},hc=y+(R&&R.unitH||3.2);
  ubox(F,S.floor||'oak',.05,W-.05,y,y+.012,.05,D-.05);
  const cash=extra(Object.assign(randomLook('ped'),{shirt:S.bg==='#ffffff'||S.bg==='#f8f9fa'||S.bg==='#f1faee'?S.fg:S.bg,jacket:null}),...F.p(W-3,D-1.8),F.h);cash.root.position.y=y;
  // the counter, the till and the menu/brand panel behind it
  ubox(F,'white',W-5.2,W-1,y,y+1.0,D-3.3,D-2.6,col);ubox(F,'marbleTop',W-5.3,W-.95,y+1.0,y+1.05,D-3.4,D-2.5);ubox(F,'#16181c',W-2.6,W-2.0,y+1.05,y+1.3,D-3.1,D-2.75);ubox(F,'#c1f354',W-2.55,W-2.05,y+1.27,y+1.3,D-3.1,D-2.95);
  {const[a,b]=F.p(W-3.2,D-.06);const bb=new T.Mesh(new T.PlaneGeometry(3.4,.8),signMat(type));bb.position.set(a,y+2.3,b);bb.rotation.y=F.h;scene.add(bb);}
  const bag=cashBag(0,0,0);{const[a,b]=F.p(W-3.6,D-2.95);bag.position.set(a,y+1.25,b);}
  const PC=S.cols||['#e63946','#ffb703','#2a9d8f','#3a86ff','#f4a261'];
  if(S.kind==='market'){for(const u of[2.4,4.9]){if(u>W-6)continue;ubox(F,'steel',u-.32,u+.32,y,y+1.7,1.6,D-2.4,col);for(const yy of[.2,.65,1.1])for(let v=1.7;v<D-2.5;v+=.55){const c=PC[Math.floor(Math.abs(Math.sin(v*7.1+yy*3+u))*PC.length)];ubox(F,c,u-.4,u-.32,y+yy,y+yy+.32,v,v+.42);ubox(F,PC[(PC.indexOf(c)+2)%PC.length],u+.32,u+.4,y+yy,y+yy+.32,v,v+.42);}}
    ubox(F,'white',2.9,W-5.6,y,y+2.1,D-.55,D-.05,col);for(const yy of[.3,.85,1.4])for(let u=3;u<W-5.8;u+=.5)ubox(F,PC[Math.floor(Math.abs(Math.sin(u*5.3+yy))*PC.length)],u,u+.38,y+yy,y+yy+.35,D-.5,D-.38);
    if(S.fridge){ubox(F,'white',.05,.75,y,y+2.1,1.2,D-2.6,col);const[a,b]=F.p(.78,(D-1.4)/2+.6);glow('#dff4ff',a,y+1.1,b,D-4.2,1.8,F.h+Math.PI/2,.6);}
    if(type==='tech'){for(let u=1.2;u<W-6;u+=1.6){const[a,b]=F.p(u,D-.04);glow('#38bdf8',a,y+1.6,b,1.2,.7,F.h,.8);}}}
  else if(S.kind==='fashion'){const GC=['#e63946','#f1faee','#457b9d','#1d3557','#ffb703','#2a9d8f','#ad8dff','#111111','#f4a261'];
    for(const v of[2.0,4.2]){if(v>D-3)continue;for(const[u]of[[1.2],[W-6.2]])ucyl(F,'chrome',u,v,y,y+1.55,.025,.025,8);
      ubox(F,'chrome',1.2,W-6.2,y+1.5,y+1.55,v-.02,v+.02);for(let u=1.5;u<W-6.4;u+=.32)ubox(F,GC[Math.floor(Math.abs(Math.sin(u*9.7+v))*GC.length)],u,u+.07,y+.55,y+1.45,v-.28,v+.28);
      mcol(...F.r(1.0,W-6.0,v-.3,v+.3),y,y+1.6,lv);}
    for(const u of[1.0,W-6.6]){ubox(F,'#e9e6df',u-.22,u+.22,y,y+.06,.8,1.25);ubox(F,'#e9e6df',u-.04,u+.04,y+.06,y+.95,.98,1.06);ubox(F,GC[(u*3|0)%GC.length],u-.24,u+.24,y+.95,y+1.6,.88,1.16);ubox(F,'#f3d2b8',u-.1,u+.1,y+1.6,y+1.85,.92,1.12);}
    if(S.shoes){ubox(F,'white',.8,W-5.6,y,y+2.2,D-.5,D-.05,col);for(const yy of[.35,.8,1.25,1.7])for(let u=1;u<W-5.9;u+=.55)ubox(F,GC[Math.floor(Math.abs(Math.sin(u*3.1+yy*5))*GC.length)],u,u+.34,y+yy,y+yy+.14,D-.45,D-.2);}
    else{const[a,b]=F.p(1.6,D-.04);glow('#dfeff5',a,y+1.4,b,1.2,2.2,F.h,.45);}}
  else if(S.kind==='jewel'){for(const[u0,u1,v0,v1]of[[.8,W-6,1.6,2.2],[.8,1.4,2.2,D-2.2]]){ubox(F,'dark',u0,u1,y,y+.9,v0,v1,col);ubox(F,'#bfe6f2',u0,u1,y+.9,y+1.12,v0,v1);for(let u=u0+.15;u<u1-.1;u+=.35)for(let v=v0+.15;v<v1-.1;v+=.3)ubox(F,(u*7|0)%3?'#e0b04a':'#e8eef5',u,u+.09,y+.92,y+.97,v,v+.06);}
    ubox(F,'#e0b04a',.8,W-6,y+1.12,y+1.14,1.6,2.2);const[a,b]=F.p(3.5,D-.04);glow('#fff1cc',a,y+1.8,b,3,1.1,F.h,.5);}
  else if(S.kind==='salon'){for(let k=0;k<3;k++){const u=1.3+k*1.7;if(u>W-6)break;const v=D-1.0;if(S.nails){ubox(F,'white',u-.5,u+.5,y,y+.75,v-1.4,v-.9,col);ubox(F,'#ff8fab',u-.55,u+.55,y+.75,y+.79,v-1.45,v-.85);ubox(F,'pinkW',u-.25,u+.25,y,y+.45,v-.6,v-.2);for(let j=0;j<6;j++)ubox(F,PC[j%PC.length]||'#e63946',u-.4+j*.14,u-.32+j*.14,y+.79,y+.9,v-1.3,v-1.24);}
      else{ubox(F,'leather',u-.3,u+.3,y+.35,y+.6,v-.3,v+.3,col);ubox(F,'leather',u-.3,u+.3,y+.6,y+1.25,v+.2,v+.3);ubox(F,'chrome',u-.05,u+.05,y,y+.35,v-.05,v+.05);ubox(F,'dark',u-.32,u+.32,y,y+.04,v-.32,v+.32);}
      const[a,b]=F.p(u,D-.04);glow('#e8f4fa',a,y+1.55,b,.9,1.1,F.h,.55);ubox(F,'white',u-.55,u+.55,y+.9,y+.95,D-.3,D-.05);}
    if(S.pole){const[a,b]=F.p(.35,-.25);cyl('white',a,y+1.6,y+2.6,b,.1,.1,12);cyl('red',a,y+1.9,y+2.3,b,.105,.105,12);sph('chrome',a,y+2.65,b,.11);}
    if(S.nails)for(let j=0;j<14;j++)ubox(F,['#e63946','#ff8fab','#ffb703','#8338ec','#2a9d8f','#111','#f1faee'][j%7],.06,.14,y+1.0+(j%2)*.3,y+1.18+(j%2)*.3,1.2+(j>>1)*.3,1.32+(j>>1)*.3);}
  else if(S.kind==='food'){ubox(F,'steel',.6,W-5.6,y,y+.92,D-.8,D-.05,col);ubox(F,'dark',.6,W-5.6,y+.92,y+.96,D-.8,D-.05);for(let u=1.2;u<W-6;u+=1.3)ucyl(F,'black',u,D-.45,y+.96,y+.99,.15,.15,14);
    ubox(F,'steel',.6,W-5.6,y+2.0,y+2.4,D-1.0,D-.05);const[a,b]=F.p(Math.max(2.4,(W-5)/2),D-.04);glow(menuTex(S.n.toUpperCase().slice(0,22),[[L('Món chính','Mains'),'$18'],[L('Món nhẹ','Snacks'),'$8'],[L('Đồ uống','Drinks'),'$6']],S.bg,S.fg),a,y+1.65,b,2.4,1.1,F.h,.95);
    for(const u of[1.2,3.2])if(u<W-6){ubox(F,'oak',u-.5,u+.5,y+.72,y+.76,1.2,2.0);ubox(F,'dark',u-.04,u+.04,y,y+.72,1.55,1.65);mcol(...F.r(u-.5,u+.5,1.2,2.0),y,y+.8,lv);}}
  else if(S.kind==='arcade'){for(let k=0;k<4;k++){const u=1.0+k*1.25;if(u>W-6)break;ubox(F,'#2b2d42',u-.4,u+.4,y,y+1.85,D-1.0,D-.2,col);const[a,b]=F.p(u,D-1.02);glow(['#ff4ecd','#00f5d4','#fee440','#9b5de5'][k],a,y+1.35,b,.6,.45,F.h,.9);ubox(F,'#111',u-.35,u+.35,y+.9,y+.98,D-1.25,D-1.0);}
    for(let k=0;k<3;k++){const v=1.4+k*1.3;if(v>D-3)break;ubox(F,'#2b2d42',.2,.9,y,y+1.85,v-.4,v+.4,col);const[a,b]=F.p(.92,v);glow(['#00bbf9','#f15bb5','#fee440'][k],a,y+1.35,b,.6,.45,F.h-Math.PI/2,.9);}}
  const[ax,az]=F.p(W-3.1,D-4.3);if(R){act(R,ax,az,2.4,()=>L('Mua ở quầy · ','Buy at the counter · ')+S.n,()=>openShop(S.shop||type));R.acts[R.acts.length-1].y=y;}
  // safe in the back-left corner, behind a little partition
  const[sx,sz]=F.p(1.0,D-.55);const sf=makeSafe(sx,y,sz,F.h);mcol(sx-.55,sx+.55,sz-.55,sz+.55,y,y+1.1,lv);const[spx,spz]=F.p(1.0,D-1.6);
  const r=robReg({room:roomId,cx:ax,cz:az,cash,safe:sf,sx:spx,sz:spz,y,bag,name:S.n,pay:S.pay||[160,420],spay:S.spay||[700,1800]});
  return r;}
/* ---------- the menus for the new shops ---------- */
function gift(n,en,d,den,p){return{n:L(n,en),d:L(d,den),p,fn:()=>{save.items=save.items||{};save.items[n]=(save.items[n]|0)+1;banner(L(n,en),L('Đã cất vào túi đồ','Added to your bag'));}};}
function food(n,en,hp,p,col,boost){return{n:L(n,en),d:hp>=200?L('Hồi đầy máu','Full health'):'+'+hp+L(' máu',' HP')+(boost?L(', chạy nhanh 60 giây',', run faster for 60 s'):''),p,ok:()=>!P.tray,fn:()=>takeFood({n:L(n,en),hp,col,boost})};}
function hairItem(n,en,style,p){return{n:L(n,en),d:L('Kiểu tóc mới','New haircut'),p,fn:()=>{save.hairStyle=style;rebuildPlayer();banner(L('Tóc mới!','Fresh cut!'),L(n,en));}};}
function hairCol(n,en,c,p){return{n:L(n,en),d:L('Nhuộm màu tóc','Hair colour'),p,fn:()=>{save.hairCol=c;rebuildPlayer();banner(L('Tóc mới!','Fresh colour!'),L(n,en));}};}
Object.assign(SHOPS,{
  mart24:{n:L('Nexus 24h · cửa hàng tiện lợi','Nexus 24h · convenience store'),items:[{n:L('Mì ly','Cup noodles'),d:'+20'+L(' máu',' HP'),p:3,fn:()=>heal(20)},{n:L('Bánh bao nóng','Hot steamed bun'),d:'+30'+L(' máu',' HP'),p:5,fn:()=>heal(30)},{n:L('Nước tăng lực','Energy drink'),d:L('Chạy nhanh 60 giây','Run faster for 60 s'),p:6,fn:()=>{P.boostT=60;}},{n:L('Cơm nắm','Rice ball'),d:'+40'+L(' máu',' HP'),p:7,fn:()=>heal(40)},{n:L('Bộ sơ cứu','First aid kit'),d:L('Hồi đầy máu','Full health'),p:110,fn:()=>heal(999)}]},
  pharmacy:{n:L('Nhà thuốc Hoa Sen','Lotus Pharmacy'),items:[{n:L('Băng cá nhân','Plasters'),d:'+25'+L(' máu',' HP'),p:6,fn:()=>heal(25)},{n:L('Vitamin tổng hợp','Multivitamins'),d:'+60'+L(' máu',' HP'),p:25,fn:()=>heal(60)},{n:L('Hộp cứu thương','Medkit'),d:L('Hồi đầy máu','Full health'),p:90,fn:()=>heal(999)}]},
  tech:{n:'Nexus Tech',items:[{n:L('Máy quét sóng cảnh sát','Police scanner'),d:L('Giảm 1 sao truy nã','Drops 1 wanted star'),p:450,ok:()=>stars>0,fn:()=>{stars=Math.max(0,stars-1);evadeT=0;}},gift('Tai nghe không dây','Wireless earbuds','Đồ sưu tầm','Collectible',220),gift('Điện thoại Nexus X','Nexus X phone','Đồ sưu tầm','Collectible',1200),gift('Máy chơi game cầm tay','Handheld console','Đồ sưu tầm','Collectible',650)]},
  toys:{n:L('Thế Giới Đồ Chơi','Toy World'),items:[gift('Gấu bông khổng lồ','Giant teddy bear','Đồ sưu tầm','Collectible',60),gift('Xe điều khiển','RC car','Đồ sưu tầm','Collectible',140),gift('Bộ xếp hình thành phố','City building set','Đồ sưu tầm','Collectible',90)]},
  books:{n:L('Nhà sách Gió','Wind Bookstore'),items:[gift('Truyện tranh Nexus','Nexus comic','Đồ sưu tầm','Collectible',8),gift('Sách nấu ăn','Cookbook','Đồ sưu tầm','Collectible',15),gift('Bản đồ thành phố','City map','Đồ sưu tầm','Collectible',5)]},
  cosm:{n:L('Mỹ phẩm Mây','Cloud Cosmetics'),items:[gift('Son môi','Lipstick','Đồ sưu tầm','Collectible',25),gift('Nước hoa','Perfume','Đồ sưu tầm','Collectible',120),{n:L('Mặt nạ dưỡng da','Face mask'),d:'+30'+L(' máu',' HP'),p:12,fn:()=>heal(30)}]},
  jewel:{n:L('Kim Hoàn Ngọc Bảo','Ngoc Bao Jewellers'),items:[gift('Nhẫn bạc','Silver ring','Trang sức','Jewellery',300),gift('Dây chuyền vàng','Gold chain','Trang sức','Jewellery',2200),gift('Nhẫn kim cương','Diamond ring','Trang sức','Jewellery',12000)]},
  watch:{n:L('Đồng Hồ Thời Gian','Time Watches'),items:[gift('Đồng hồ thể thao','Sports watch','Đồ sưu tầm','Collectible',180),gift('Đồng hồ cơ','Mechanical watch','Đồ sưu tầm','Collectible',1500),gift('Đồng hồ vàng','Gold watch','Đồ sưu tầm','Collectible',9000)]},
  optic:{n:L('Kính Mắt Sáng','Bright Optics'),items:[{n:L('Kính râm','Sunglasses'),d:save.glasses?L('Đang đeo · bấm để tháo','Wearing · tap to remove'):L('Đeo ngay','Wear them now'),p:80,fn:()=>{save.glasses=!save.glasses;rebuildPlayer();}},gift('Kính áp tròng','Contact lenses','Đồ sưu tầm','Collectible',30)]},
  bags:{n:L('Túi Xinh','Pretty Bags'),items:[gift('Túi tote','Tote bag','Đồ sưu tầm','Collectible',45),gift('Ba lô du lịch','Travel backpack','Đồ sưu tầm','Collectible',110),gift('Túi da cao cấp','Designer handbag','Đồ sưu tầm','Collectible',2400)]},
  barber:{n:L('Tóc Đẹp Barber','Good Hair Barber'),items:[hairItem('Tóc ngắn gọn','Short cut','short',25),hairItem('Đầu đinh','Buzz cut','buzz',20),hairItem('Tóc dựng gai','Spiky','spiky',35),hairItem('Cạo trọc','Shaved','bald',15),hairItem('Tóc dài','Long hair','long',60),hairItem('Buộc đuôi ngựa','Ponytail','pony',40),hairItem('Búi tóc','Bun','bun',40),
    hairCol('Nhuộm đen','Black dye','#151515',30),hairCol('Nhuộm nâu hạt dẻ','Chestnut dye','#7a5230',35),hairCol('Nhuộm vàng','Blonde dye','#e0c070',45),hairCol('Nhuộm bạch kim','Platinum dye','#e8e8e8',60),hairCol('Nhuộm đỏ','Red dye','#b3202a',50),hairCol('Nhuộm xanh','Blue dye','#2a5ca8',50),
    {n:L('Cạo râu / để râu','Shave / grow a beard'),d:L('Đổi qua lại','Toggle'),p:15,fn:()=>{save.beard=!(save.beard===undefined?(CHARS[save.char]||{}).beard:save.beard);rebuildPlayer();}}]},
  nails:{n:L('Nail Hồng','Pink Nails'),items:[{n:L('Sơn gel','Gel polish'),d:'+30'+L(' máu',' HP'),p:20,fn:()=>{heal(30);banner(L('Móng xinh!','Nice nails!'),L('Thư giãn, hồi 30 máu','Relaxed, +30 HP'));}},{n:L('Đắp bột','Acrylic set'),d:'+60'+L(' máu',' HP'),p:45,fn:()=>{heal(60);banner(L('Móng xinh!','Nice nails!'),L('Hồi 60 máu','+60 HP'));}},{n:L('Massage tay chân','Hand and foot massage'),d:L('Hồi đầy máu, chạy nhanh 60 giây','Full health, run faster for 60 s'),p:80,fn:()=>{heal(999);P.boostT=60;banner(L('Thư giãn','Relaxed'),L('Hồi đầy máu','Full health'));}}]},
  arcade:{n:'Arcade Nexus',items:[{n:L('Máy gắp thú','Claw machine'),d:L('50% gắp được gấu bông','50% chance to win a teddy'),p:5,fn:()=>{if(Math.random()<.5){save.items=save.items||{};save.items['Gấu bông']=(save.items['Gấu bông']|0)+1;banner(L('GẮP TRÚNG!','GOT ONE!'),L('Bạn được 1 gấu bông','You won a teddy bear'));}else showPrompt(L('Trượt rồi, thử lại!','Missed, try again!'),1.4);}},{n:L('Đua xe arcade','Arcade racer'),d:L('Thắng được $30','Win $30'),p:10,fn:()=>{if(Math.random()<.4){save.money+=30;banner(L('VỀ NHẤT!','FIRST PLACE!'),'+$30');}else showPrompt(L('Về nhì rồi!','Second place!'),1.4);}}]},
  coffee:{n:L('Cà Phê Gác Mái','Attic Coffee'),items:[food('Cà phê sữa đá','Iced milk coffee',10,4,'#6f4e37',1),food('Bạc xỉu','Bac xiu',12,5,'#d4a373',1),food('Bánh croissant','Croissant',25,6,'#e9c46a')]},
  pizza:{n:L('Pizza Lửa Hồng','Pink Flame Pizza'),items:[food('Pizza hải sản','Seafood pizza',70,16,'#e76f51'),food('Pizza phô mai','Cheese pizza',55,12,'#f4a261'),food('Nước ngọt','Soft drink',10,3,'#c1121f',1)]},
  boba:{n:L('Trà Sữa Mây','Cloud Bubble Tea'),items:[food('Trà sữa trân châu','Bubble milk tea',15,6,'#d4a373',1),food('Trà đào cam sả','Peach lemongrass tea',12,5,'#f4a261',1),food('Sữa tươi đường đen','Brown sugar milk',18,7,'#8a5a3a',1)]},
  pho:{n:L('Phở Hà Thành','Ha Thanh Pho'),items:[food('Phở bò tái','Rare beef pho',200,9,'#e9c46a'),food('Phở gà','Chicken pho',80,8,'#f1e3b5'),food('Quẩy','Fried dough',15,2,'#d4a373')]},
  bbq:{n:L('Lẩu Nướng Khói','Smoke Hotpot and Grill'),items:[food('Lẩu thái','Thai hotpot',200,30,'#e63946'),food('Ba chỉ nướng','Grilled pork belly',70,14,'#8a4b2a'),food('Trà đá','Iced tea',8,1,'#c9a227')]},
  sushi:{n:L('Sushi Sóng','Wave Sushi'),items:[food('Cơm cuộn cá hồi','Salmon roll',45,12,'#f4a261'),food('Sashimi tổng hợp','Sashimi platter',120,28,'#e76f51'),food('Trà xanh','Green tea',10,3,'#6a994e',1)]},
  kem:{n:L('Kem Tuyết','Snow Ice Cream'),items:[food('Kem ốc quế','Ice cream cone',15,3,'#fbe7c6'),food('Kem dừa','Coconut ice cream',25,6,'#f1faee'),food('Bingsu xoài','Mango bingsu',40,9,'#ffb703')]}});
SHOPS.food.n=SHOPS.food.n||'Cơm Tấm Cô Ba';
/* ---------- street shops: 24h store, barber, nail salon (shared interiors, entered from doors all over the city) ---------- */
for(const[id,cx,w,d,wall,ceil]of[['mart24',5100,14,11,'plasterW','ceilT'],['barber',5180,12,10,'paper','plaster'],['nails',5260,12,10,'pinkW','plaster']]){
  const R=room(id,cx,0,w,d,3.4,{wall,floor:'tileW',fts:1,wts:1.6,ceil,cts:1.2,skirt:'dark'});R.seats=[];
  const F=UF(R.x0,R.x1,R.z0,R.z1,'z1');furnish(F,id,0,undefined,id,R);
  for(let x=R.x0+2.5;x<R.x1-1;x+=3.5)for(let z=R.z0+2;z<R.z1-1;z+=3.5)IE.push([x,R.h-.04,z]);R.lights=[[cx,3.2,R.z0+3,.9,'#fff4e6',13],[cx,3.2,R.z1-3,.7,'#fff4e6',11]];plant(R.x0+.7,R.z1-.8,.9);}
/* robberies in the existing shops: find the counter that opens the shop, the cashier standing behind it, and drop a safe in a free corner */
for(const[room,key,pay,spay]of[['mart','mart'],['guns','guns',[400,900],[1800,3500]],['diner','food'],['gym','gym'],['clothes','clothes'],['cars','cars',[500,1200],[2500,5000]],['hotel','bar',[300,700]],['tea','tea'],['sea','sea'],['saloon','saloon'],['cinema','Bắp rang']]){
  const R=ROOMS[room];if(!R||!R.acts)continue;const a=R.acts.find(a=>String(a.fn).includes(key));if(!a)continue;
  let cash=null,bd=5.5;for(const e of EXTRAS){if(e.x<R.x0||e.x>R.x1||e.z<R.z0||e.z>R.z1)continue;const d=hyp(e.x-a.x,e.z-a.z);if(d<bd){bd=d;cash=e.H;}}if(!cash)continue;
  const sf=autoSafe(R,cash,0);const bag=cashBag(0,0,0);{const c=cash.root.position,dx=a.x-c.x,dz=a.z-c.z,l=hyp(dx,dz)||1;bag.position.set(c.x+dx/l*.7,1.15,c.z+dz/l*.7);}
  robReg({room,cx:a.x,cz:a.z,cash,safe:sf&&sf.s,sx:sf&&sf.px,sz:sf&&sf.pz,y:0,bag,pay:pay||[160,420],spay:spay||[700,1800]});}
const ESC=[];
/* ================= NEXUS MALL: 3 floors around a glass-roofed atrium, criss-cross escalators, a glass elevator, 26 shops and a food court ================= */
function buildMall(id,MX,MZ,TITLE,LT,tint){const M={id,X:MX,Z:MZ,lv:0,ramp:null,Y:[0,6,12],title:TITLE};MALLS[id]=M;
{const Y=M.Y,X=v=>MX+v,Z=v=>MZ+v;
  const R=room(id,MX,MZ,64,48,18,{wall:'sage',floor:'mallTile',fts:2.4,wts:3,ceil:'ceilT',cts:2.4,skirt:'dark'});R.seats=[];R.unitH=5.7;M.R=R;
  // floor slabs of level 1 and 2 with the atrium (|x|<12,|z|<8) and the elevator shaft (|x|<1.6, -20<z<-16) cut out
  const slab=(y,a,b,c,d)=>{itb('mallTile',X(a),X(b),y-.3,y,Z(c),Z(d),{ts:2.4});ceilQ('ceilT',X(a),X(b),y-.31,Z(c),Z(d),2.4);};
  for(const y of[Y[1],Y[2]]){slab(y,-32,32,8,24);slab(y,-32,-1.6,-24,-8);slab(y,1.6,32,-24,-8);slab(y,-1.6,1.6,-24,-20);slab(y,-1.6,1.6,-16,-8);slab(y,-32,-12,-8,8);slab(y,12,32,-8,8);
    // glass balustrade round the atrium, gaps where the escalators land
    const rail=(x0,x1,z0,z1)=>{itb('mglass',X(x0),X(x1),y,y+1.05,Z(z0),Z(z1));itb('chrome',X(x0),X(x1),y+1.05,y+1.1,Z(z0),Z(z1));mcol(X(x0),X(x1),Z(z0),Z(z1),y,y+1.1,y===Y[1]?1:2);};
    rail(-12,12,-8.06,-7.94);rail(-12,12,7.94,8.06);
    if(y===Y[1]){rail(-12.06,-11.94,-8,-5.3);rail(-12.06,-11.94,-2.7,2.7);rail(-12.06,-11.94,5.3,8);rail(11.94,12.06,-8,8);}
    else{rail(-12.06,-11.94,-8,8);rail(11.94,12.06,-8,2.7);rail(11.94,12.06,5.3,8);}
    const cy=y===Y[2]?17.96:y+5.66;for(let x=-30;x<=30;x+=6)for(const z of[-12,12])if(Math.abs(x)>1||z>0)IE.push([X(x),cy,Z(z)]);for(const x of[-18,18])for(const z of[-4,4])IE.push([X(x),cy,Z(z)]);}
  for(let x=-30;x<=30;x+=6)for(const z of[-12,12,20])IE.push([X(x),Y[1]-.35,Z(z)]);for(const x of[-18,18])for(const z of[-4,4])IE.push([X(x),Y[1]-.35,Z(z)]);
  // skylight over the atrium and a big window wall over the entrance
  {const sk=new T.Mesh(new T.PlaneGeometry(24,16),new T.MeshBasicMaterial({color:lin('#dcefff'),toneMapped:false}));sk.rotation.x=Math.PI/2;sk.position.set(MX,17.94,MZ);scene.add(sk);
    for(let k=-2;k<=2;k++)itb('dark',X(k*5.6-.1),X(k*5.6+.1),17.6,17.95,Z(-8),Z(8));glow(VIEW,MX,10.5,MZ+23.9,40,13,Math.PI,.95);for(let k=-4;k<=4;k++)itb('dark',X(k*5-.12),X(k*5+.12),4.2,17,Z(23.75),Z(23.95));}
  // entrance hall: NEXUS MALL letters, planters, a directory board
  sign(TITLE,MX,4.9,MZ+23.8,Math.PI,14,2.2,{fg:'#ffffff',bg:'rgba(0,0,0,0)',size:110,w:1024,h:160,glow:tint});
  for(const sx of[-1,1]){plant(X(sx*6),Z(21),1.3);plant(X(sx*10),Z(21),1.3);}
  glow(menuTex(TITLE,[[L('Tầng 1 · Mua sắm, trang sức','Floor 1 · Shopping, jewellery'),''],[L('Tầng 2 · Thời trang, làm đẹp, arcade','Floor 2 · Fashion, beauty, arcade'),''],[L('Tầng 3 · Khu ẩm thực','Floor 3 · Food court'),''],[L('Thang máy ở phía sau','Elevator at the back'),'']],'#111827','#c1f354'),X(-6),2.1,Z(14.2),1.8,1.35,0,.95);
  itb('dark',X(-6.95),X(-5.05),0,1.45,Z(14.05),Z(14.15));mcol(X(-7),X(-5),Z(14),Z(14.2),0,2.8,0);
  // back-centre service core around the elevator, all floors
  for(const[a,b]of[[-8,-1.8],[1.8,8]]){itb('marbleDk',X(a),X(b),0,18,Z(-24),Z(-16),{ts:2});addCol({t:'b',x0:X(a),x1:X(b),z0:Z(-24),z1:Z(-16),h:18});}
  itb('steel',X(-1.8),X(-1.6),0,18,Z(-20.2),Z(-16));itb('steel',X(1.6),X(1.8),0,18,Z(-20.2),Z(-16));itb('steel',X(-1.8),X(1.8),0,18,Z(-20.4),Z(-20.2));
  addCol({t:'b',x0:X(-1.8),x1:X(-1.6),z0:Z(-20.2),z1:Z(-16),h:18});addCol({t:'b',x0:X(1.6),x1:X(1.8),z0:Z(-20.2),z1:Z(-16),h:18});addCol({t:'b',x0:X(-1.8),x1:X(1.8),z0:Z(-20.4),z1:Z(-20.2),h:18});
  for(const y of Y){itb('marbleDk',X(-1.8),X(1.8),y+2.8,y+(y===Y[2]?6:6)-.3,Z(-16.1),Z(-15.9));glow(textTex(L('THANG MÁY','ELEVATOR'),{fg:'#c1f354',bg:'#111',size:54,w:512,h:96}),MX,y+3.3,MZ-15.85,1.8,.34,0,1);
    for(const sx of[-1,1])glow(textTex('WC',{fg:'#fff',bg:'#1d3557',size:70,w:256,h:128}),X(sx*5),y+2.4,MZ-15.95,.9,.45,0,1);}
  const UNITS=[];// [level, x0,x1,z0,z1, front, type]
  const back=[[-32,-20],[-20,-8],[8,20],[20,32]],side=[[-16,-3],[-3,10]];
  const LT0=[['mart24','jewel','tech','pharmacy','clothes','shoes','toys','books'],['barber','nails','urban','cosm','sport','watch','bags','optic','arcade','coffee'],['com','pizza','boba','pho','bbq','sushi','kem','coffee','outlet','arcade']];
  for(let lv=0;lv<3;lv++){const T0=(LT||LT0)[lv];let i=0;for(const[a,b]of back)UNITS.push([lv,a,b,-24,-16,'z1',T0[i++]]);for(const[c,d]of side){UNITS.push([lv,-32,-24,c,d,'x1',T0[i++]]);UNITS.push([lv,24,32,c,d,'x0',T0[i++]]);}
    if(lv>0){UNITS.push([lv,-32,-8,16,24,'z0',T0[i++]]);UNITS.push([lv,8,32,16,24,'z0',T0[i++]]);}}
  for(const[lv,a,b,c,d,front,type]of UNITS){const y=Y[lv],F=UF(X(a),X(b),Z(c),Z(d),front),W=F.W,D=F.D,top=lv===2?18:y+5.7;
    // party walls, the glass front with a 3.2 m opening, a header with the shop sign
    ubox(F,'plasterW',-.1,.1,y,top,0,D,{col:1,lv});ubox(F,'plasterW',W-.1,W+.1,y,top,0,D,{col:1,lv});
    const o0=W/2-1.6,o1=W/2+1.6;ubox(F,'mglass',.1,o0,y,y+3.6,-.04,.04,{col:1,lv});ubox(F,'mglass',o1,W-.1,y,y+3.6,-.04,.04,{col:1,lv});
    for(const u of[.1,o0,o1,W-.1])ubox(F,'dark',u-.05,u+.05,y,y+3.6,-.06,.06);ubox(F,'plasterW',.1,W-.1,y+3.6,top,-.12,.02);ubox(F,'dark',.1,W-.1,y,y+.12,-.07,.07);
    const[sx,sz]=F.p(W/2,-.14);shopSign(type,sx,y+4.6,sz,F.h,Math.min(W-2,8),1.25);
    for(let u=2;u<W-1;u+=3.5)for(let v=2;v<D-1;v+=3.5){const[px,pz]=F.p(u,v);IE.push([px,top-.04,pz]);}
    furnish(F,type,y,lv,id,R);}
  // food court tables on the top floor, benches and planters along the corridors
  for(const x of[-26,-20,-14,14,20,26])for(const z of[-12,12]){const y=Y[2];cyl('marbleTop',X(x),y+.73,y+.77,Z(z),.6,.6,22);cyl('dark',X(x),y,y+.73,Z(z),.05,.05,8);for(const a of[0,1.57,3.14,4.71]){const cx=X(x)+Math.sin(a)*.95,cz=Z(z)+Math.cos(a)*.95;cyl('red',cx,y+.42,y+.48,cz,.2,.2,14);cyl('dark',cx,y,y+.42,cz,.03,.03,6);}mcol(X(x)-.7,X(x)+.7,Z(z)-.7,Z(z)+.7,y,y+.8,2);}
  for(let lv=0;lv<3;lv++){const y=Y[lv];for(const x of[-20,20]){itb('oak',X(x-1.2),X(x+1.2),y,y+.45,Z(-12.3),Z(-11.7));mcol(X(x-1.2),X(x+1.2),Z(-12.3),Z(-11.7),y,y+.5,lv);}
    for(const[x,z]of[[-15,-10.5],[15,-10.5],[-15,10.5],[15,10.5]]){cyl('pot',X(x),y,y+.55,Z(z),.45,.55,16);for(let k=0;k<5;k++)sph('leaf',X(x)+rnd(-.3,.3),y+.9+k*.18,Z(z)+rnd(-.3,.3),.42-k*.04,1.15);mcol(X(x)-.55,X(x)+.55,Z(z)-.55,Z(z)+.55,y,y+1.5,lv);}}
  // a few shoppers
  for(const[lv,x,z,h]of[[0,-16,-11,.4],[0,17,-10,-.6],[0,-4,15,3],[0,9,12,2.5],[1,-18,-11,0],[1,20,11,3.1],[1,-25,10,1.6],[2,-21,-13,0],[2,19,-12,.3],[2,-6,12,3]]){const H=extra(randomLook('ped'),X(x),Z(z),h);H.root.position.y=Y[lv];}
  R.lights=[[MX,5.2,MZ,1.2,'#fff4e6',30],[MX-18,5.2,MZ-12,1,'#fff4e6',22],[MX+18,5.2,MZ+12,1,'#fff4e6',22]];}
/* ---------- escalators: A climbs from the ground floor (east) to floor 2 (west), B from floor 2 (west) to floor 3 (east) ---------- */
{const stepTex=makeTex(64,64,(g,w,h)=>{g.fillStyle='#3b3f45';g.fillRect(0,0,w,h);g.fillStyle='#9aa1a9';for(let x=0;x<w;x+=4)g.fillRect(x,0,2,h);g.fillStyle='#ffd166';g.fillRect(0,0,w,3);});stepTex.wrapS=stepTex.wrapT=T.RepeatWrapping;
  const stepM=new T.MeshStandardMaterial({map:stepTex,metalness:.6,roughness:.45,side:T.DoubleSide});const glassM=IMAT.mglass,steelM=new T.MeshStandardMaterial({color:lin('#c9ced4'),metalness:.9,roughness:.25}),railM=new T.MeshStandardMaterial({color:lin('#111'),roughness:.5});
  const mk=(id,z0,z1,xa,ya,xb,yb)=>{const g=new GB(),len=hyp(xb-xa,yb-ya),n=[-(yb-ya)/len*Math.sign(xb-xa),Math.abs(xb-xa)/len,0];
    g.quad([xa,ya+.02,z1],[xb,yb+.02,z1],[xb,yb+.02,z0],[xa,ya+.02,z0],n,[[0,0],[len/0.4,0],[len/0.4,1],[0,1]]);const me=new T.Mesh(g.geo(),stepM);me.receiveShadow=Q.shadows;scene.add(me);
    const ang=Math.atan2(yb-ya,xb-xa),mx=(xa+xb)/2,my=(ya+yb)/2;
    const bar=(m,w,h,d,dy,z)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(mx,my+dy,z);b.rotation.z=ang;scene.add(b);return b;};
    bar(steelM,len,.7,z1-z0+.3,-.42,(z0+z1)/2);for(const z of[z0-.06,z1+.06]){bar(glassM,len,1.0,.04,.55,z);bar(railM,len,.08,.12,1.08,z);bar(steelM,len,.18,.12,.05,z);}
    for(const[x,y]of[[xa,ya],[xb,yb]]){const p=new T.Mesh(new T.BoxGeometry(1.2,.03,z1-z0),steelM);p.position.set(x+Math.sign(xb-xa)*(x===xa?-.6:.6),y+.015,(z0+z1)/2);scene.add(p);}
    for(const z of[z0-.12,z1+.12]){const x0=Math.min(xa,xb),x1=Math.max(xa,xb);addCol({t:'b',x0,x1,z0:z-.06,z1:z+.06,h:Math.max(ya,yb)+1.2,lv:id});}
    ESC.push({id,z0,z1,xa,ya,xb,yb,tex:stepTex});};
  mk('A',MZ-5.2,MZ-2.8,MX+12,0,MX-12,6);addCol({t:'b',x0:MX-1,x1:MX+11.3,z0:MZ-5.35,z1:MZ-2.65,h:3,y0:0,lv:0});mk('B',MZ+2.8,MZ+5.2,MX-12,6,MX+12,12);}
/* ---------- elevator: glass cab in the back core; call it from any floor, choose a floor inside ---------- */
const ELEV={y:0,lvl:0,tgt:0,st:'idle',door:1,dc:[],pan:[]};M.elev=ELEV;
{const cz=MZ-18;const g=new T.Group();g.position.set(MX,0,cz);scene.add(g);ELEV.g=g;
  const steel=new T.MeshStandardMaterial({color:lin('#c9ced4'),metalness:.9,roughness:.22}),floorM=new T.MeshStandardMaterial({color:lin('#2b2d31'),roughness:.4}),lightM=new T.MeshBasicMaterial({color:lin('#fff6e0'),toneMapped:false}),mir=new T.MeshStandardMaterial({color:lin('#dfe7ee'),metalness:1,roughness:.05});
  const add=(m,w,h,d,x,y,z)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);g.add(b);return b;};
  add(floorM,3.2,.12,3.9,0,-.06,0);add(steel,3.2,.1,3.9,0,2.75,0);add(lightM,2.2,.02,2.6,0,2.69,0);add(mir,3.2,2.7,.06,0,1.35,-1.95);add(steel,.06,2.7,3.9,-1.6,1.35,0);add(steel,.06,2.7,3.9,1.6,1.35,0);add(railM2(),2.8,.05,.05,0,.95,-1.85);
  function railM2(){return new T.MeshStandardMaterial({color:lin('#111'),roughness:.4});}
  const pan=add(new T.MeshBasicMaterial({color:lin('#111'),toneMapped:false}),.3,.5,.04,1.35,1.3,-1.9);
  for(let k=0;k<3;k++){const y=M.Y[k];const ps=[];for(const s of[-1,1]){const p=new T.Mesh(new T.BoxGeometry(1.6,2.75,.06),steel);p.position.set(MX+s*.8,y+1.4,MZ-15.95);scene.add(p);ps.push(p);}ELEV.pan.push(ps);
    ELEV.dc.push(addCol({t:'b',x0:MX-1.6,x1:MX+1.6,z0:MZ-16.15,z1:MZ-15.9,h:y+3,y0:y,lv:k}));}}
  return M;}
function elevGo(k){const E=MALL.elev;if(!E||E.st!=='idle')return;if(E.lvl===k&&E.door>.9)return;E.tgt=k;E.st='closing';}
SHOPS.elev={n:L('Thang máy · chọn tầng','Elevator · choose a floor'),items:[0,1,2].map(k=>({n:[L('Tầng 1 · Mua sắm, trang sức','Floor 1 · Shopping, jewellery'),L('Tầng 2 · Thời trang, làm đẹp, arcade','Floor 2 · Fashion, beauty, arcade'),L('Tầng 3 · Khu ẩm thực','Floor 3 · Food court')][k],d:'',p:0,label:'→',ok:()=>!MALL.elev||MALL.elev.lvl!==k,fn:()=>{closeShop();elevGo(k);}}))};
function inShaft(x,z){const lx=x-MALL.X,lz=z-MALL.Z;return Math.abs(lx)<1.6&&lz>-20.2&&lz<-15.95;}
function mallGround(x,z,y){const lx=x-MALL.X,lz=z-MALL.Z;MALL.ramp=null;if(inShaft(x,z))return MALL.elev.y;let g=0;const inVoid=Math.abs(lx)<12&&Math.abs(lz)<8;
  if(!inVoid){if(6<=y+.7)g=6;if(12<=y+.7)g=12;}
  if(Math.abs(lx)<=12.6){if(lz>-5.2&&lz<-2.8){const ry=clamp((12-lx)/24*6,0,6);if(ry<=y+.7&&ry>=g-.01){g=ry;MALL.ramp=lx<12&&lx>-12?'A':null;}}
    if(lz>2.8&&lz<5.2){const ry=clamp(6+(lx+12)/24*6,6,12);if(ry<=y+.7&&ry>=g-.01){g=ry;MALL.ramp=lx<12&&lx>-12?'B':null;}}}
  return g;}
function mallOption(){if(!MALLS[P.inside])return null;MALL=MALLS[P.inside];const ELEV=MALL.elev;const lz=P.z-MALL.Z,lx=P.x-MALL.X;
  if(inShaft(P.x,P.z)&&ELEV.st==='idle')return{k:'E',txt:L('Thang máy · chọn tầng','Elevator · choose a floor'),fn:()=>openShop('elev')};
  if(Math.abs(lx)<2.4&&lz>-16&&lz<-13.4&&ELEV.st==='idle'&&(ELEV.lvl!==MALL.lv||ELEV.door<.5))return{k:'E',txt:L('Gọi thang máy','Call the elevator'),fn:()=>elevGo(MALL.lv)};
  return null;}
let mallAmb=null;
function mallTick(dt){const cur=MALLS[P.inside];if(cur)MALL=cur;const inM=!!cur;if(!mallAmb){mallAmb=new T.HemisphereLight(lin('#fff6ea'),lin('#b9b3a8'),0);scene.add(mallAmb);}mallAmb.intensity=inM?.28:0;
  for(const e of ESC)e.tex.offset.x=(e.tex.offset.x+dt*1.4/.4)%1;
  for(const k in MALLS){const Mm=MALLS[k],E=Mm.elev;if(E.st==='closing'){E.door=Math.max(0,E.door-dt*1.5);if(E.door<=0)E.st=E.lvl===E.tgt?'opening':'moving';}
    else if(E.st==='moving'){const ty=Mm.Y[E.tgt],d=ty-E.y,s=Math.min(Math.abs(d),dt*2.6);E.y+=Math.sign(d)*s;if(Math.abs(ty-E.y)<.001){E.y=ty;E.lvl=E.tgt;E.st='opening';if(Mm===cur)robDing();}}
    else if(E.st==='opening'){E.door=Math.min(1,E.door+dt*1.5);if(E.door>=1)E.st='idle';}
    E.g.position.y=E.y;E.pan.forEach((ps,k2)=>{const o=(k2===E.lvl&&E.st!=='moving')?E.door:0;ps[0].position.x=Mm.X-.8-o*1.45;ps[1].position.x=Mm.X+.8+o*1.45;});
    E.dc.forEach((c,k2)=>{c.off=k2===E.lvl&&E.door>.75&&E.st!=='moving';});}
  if(!inM){MALL.ramp=null;return;}const E=MALL.elev;
  if(inShaft(P.x,P.z)&&(E.st==='moving')){P.y=E.y;P.vy=0;P.H.root.position.y=E.y;}
  MALL.lv=P.y>=10.8?2:P.y>=4.8?1:0;
  if(MALL.ramp==='A')P.x-=dt*1.3;else if(MALL.ramp==='B')P.x+=dt*1.3;
  const Rl=MALL.R.lights,y=MALL.Y[MALL.lv];Rl[0][0]=P.x;Rl[0][1]=y+5.2;Rl[0][2]=P.z;Rl[1][1]=Rl[2][1]=y+5.2;}
buildMall('mall',6300,0,'NEXUS MALL',null,'#c1f354');
buildMall('plaza',6420,0,'NEXUS PLAZA',[['clothes','jewel','watch','cosm','urban','shoes','bags','optic'],['sport','outlet','tech','toys','books','pharmacy','barber','nails','arcade','coffee'],['pho','bbq','sushi','kem','pizza','boba','com','coffee','outlet','arcade']],'#ad8dff');
MALL=MALLS.mall;
/* ---------- a door on every building that has none: offices, flats, warehouses, and new 24h stores, barbers and nail salons ---------- */
const SHOP2POI=[];
{const pts=[];const grab=(o,d)=>{if(!o||d>3||typeof o!=='object'||o.isObject3D)return;if(typeof o.x==='number'&&typeof o.z==='number')pts.push(o);if(Array.isArray(o))o.forEach(v=>grab(v,d+1));else for(const k in o)grab(o[k],d+1);};grab(SP,0);
  for(const d of GDOORS)pts.push(d);
  const cyc=['mart24','barber','nails'];let nShop=0,nAll=0;const doorParts=[];
  // the downtown mall entrance on the biggest downtown building
  let mallB=null;{let ba=0;for(const c of blds){if(c.x0>2400)continue;const b=blockAt((c.x0+c.x1)/2,(c.z0+c.z1)/2);if(!b||b.d!=='downtown')continue;if(SP.shops.some(s=>s.x>c.x0-6&&s.x<c.x1+6&&s.z>c.z0-6&&s.z<c.z1+6))continue;const a=(c.x1-c.x0)*(c.z1-c.z0);if(a>ba&&a<6000){ba=a;mallB=c;}}}
  const addDoor=(x,z,h,room)=>{const fx=Math.sin(h),fz=Math.cos(h),ox=x+fx*1.4,oz=z+fz*1.4;if(resolve(ox,oz,.45)||inBld(ox,oz)||resolve(x+fx*3,z+fz*3,.6)||inBld(x+fx*3,z+fz*3))return false;
      const gy=groundY(ox,oz);const w=room==='mall'?3.6:room==='ware'?3.4:1.8,ht=room==='mall'||room==='ware'?3.3:2.6;
      if(Math.abs(fz)>.5)doorParts.push([x,gy,z+fz*.06,w,ht,.12,room==='flat'?'#5a3d28':'#22323f'],[x,gy+ht,z+fz*.07,w+.3,.16,.14,'#e8dfcc']);else doorParts.push([x+fx*.06,gy,z,.12,ht,w,room==='flat'?'#5a3d28':'#22323f'],[x+fx*.07,gy+ht,z,.14,.16,w+.3,'#e8dfcc']);
      GDOORS.push({id:'x'+GDOORS.length,x:ox,z:oz,h,room});pts.push({x:ox,z:oz});
      if(SHOPTYPE[room]){const S=SHOPTYPE[room];shopSignQ(room,x+fx*.1,gy+ht+.75,z+fz*.1,h,3.8,.62);SHOP2POI.push({n:S.n,x:ox,z:oz,i:S.bg==='#f8f9fa'?'#e63946':S.bg});}
      if(room==='mall'){sign('NEXUS MALL',x+fx*.12,gy+ht+1.6,z+fz*.12,h,12,2,{fg:'#fff',bg:'#e63946',size:96,w:1024,h:160});SP.mall={x:ox,z:oz};}
      return true;};
  // a face already has a door if any known door point sits within 3 m in front of it
  const faceHas=(c,h)=>{const fx=Math.round(Math.sin(h)),fz=Math.round(Math.cos(h));for(const p of pts){if(fz){const z=fz>0?c.z1:c.z0,d=(p.z-z)*fz;if(d>-1&&d<3.2&&p.x>c.x0-1&&p.x<c.x1+1)return true;}else{const x=fx>0?c.x1:c.x0,d=(p.x-x)*fx;if(d>-1&&d<3.2&&p.z>c.z0-1&&p.z<c.z1+1)return true;}}return false;};
  const faces=c=>{const cx=(c.x0+c.x1)/2,cz=(c.z0+c.z1)/2;return[[cx,c.z1,0,c.x1-c.x0,'x'],[cx,c.z0,Math.PI,c.x1-c.x0,'x'],[c.x1,cz,Math.PI/2,c.z1-c.z0,'z'],[c.x0,cz,-Math.PI/2,c.z1-c.z0,'z']];};
  if(mallB){for(const[x,z,h]of faces(mallB))if(addDoor(x,z,h,'mall'))break;for(const d of GDOORS)if(d.x>mallB.x0-3.5&&d.x<mallB.x1+3.5&&d.z>mallB.z0-3.5&&d.z<mallB.z1+3.5){d.room='mall';d.txt=null;}}
  for(const c of blds){if(c.x0>2400||c===mallB)continue;const w=c.x1-c.x0,d=c.z1-c.z0,a=w*d;if(w<4||d<4||a>9000)continue;const cx=(c.x0+c.x1)/2,cz=(c.z0+c.z1)/2,gy=groundY(cx,cz),hh=c.h-gy;if(hh<3)continue;
    if(AIR.term&&cx>AIR.term.x0-5&&cx<AIR.term.x1+5&&cz>AIR.term.z0-5&&cz<AIR.term.z1+5)continue;
    for(const[x,z,h,len,ax]of faces(c)){if(len<5||faceHas(c,h))continue;
      let room=hh>22?(nAll%5===0?'hotel':'office'):a>900&&hh<14?'ware':'flat';if(room!=='ware'&&hh<18&&nAll%6===1)room=cyc[nShop%3];
      for(const off of[0,-len/4,len/4]){const px=ax==='x'?x+off:x,pz=ax==='z'?z+off:z;if(addDoor(px,pz,h,room)){nAll++;if(SHOPTYPE[room])nShop++;break;}}}}
  for(const t in SIGNGB){const m=new T.Mesh(SIGNGB[t].geo(),signMat(t));scene.add(m);}
  for(const p of doorParts)IM.push({geo:_bx.g||(_bx.g=new T.BoxGeometry(1,1,1)),pos:[p[0],p[1]+p[4]/2,p[2]],scale:[p[3],p[4],p[5]],color:p[6]});
  console.log('[nexus] doors added',nAll,'shops',nShop);}
function shopsTick(dt){mallTick(dt);houseTick(dt);robTick(dt);ceoTick(dt);sjTick(dt);}

/* ================= THE SECRET JET: black market key card → Nexus Tower 40th floor → CEO safe → secret key → locked hangar at the airport → NEXUS ONE =================
   save.towerCard, save.secretKey, save.hangarOpen and save.ceoCool persist, so the chain is only done once. */
/* ---------- black market (a back room near the harbour) ---------- */
{const R=room('bmarket',7100,0,14,11,3.2,{wall:'navy',floor:'tileK',fts:1,wts:1.6,ceil:'dark',cts:1.2,skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=7100;R.seats=[];
  for(const[x,z,s]of[[x0+1,z0+1,1.1],[x0+2.2,z0+1,.9],[x0+1,z0+2.3,1],[x1-1.1,z1-2,1.1],[x1-1.1,z1-3.3,.9],[x0+1,z1-2.5,1]]){itb('oakDk',x-s/2,x+s/2,0,s,z-s/2,z+s/2,{col:1});itb('dark',x-s/2-.01,x+s/2+.01,s*.45,s*.55,z-s/2-.01,z+s/2+.01);}
  itb('dark',cx-1.6,cx+1.6,0,.78,z0+3.2,z0+4,{col:1});itb('black',cx-1.7,cx+1.7,.78,.82,z0+3.1,z0+4.1);itb('black',cx-.5,cx+.3,.82,.84,z0+3.3,z0+3.8);glow('#38bdf8',cx-.1,1.05,z0+3.32,.75,.42,-.25,1);
  extra(Object.assign(randomLook('ped'),{jacket:'#111',shirt:'#222',cap:'#111'}),cx,z0+2.4,0);
  for(let k=0;k<7;k++){const x=x1-.5,z=z0+1.4+k*.55;itb('dark',x-.06,x,1.2,2.1,z-.2,z+.2);itb('black',x-.32,x-.06,1.35+(k%2)*.3,1.5+(k%2)*.3,z-.18,z+.18);}
  for(let x=x1-.9;x<=x1-.1;x+=.1)itb('chrome',x-.008,x+.008,0,2.4,z0+.8,z0+.82);
  glow(textTex(L('CHỢ ĐEN','BLACK MARKET'),{fg:'#ff2bd6',bg:'#0b0b10',size:72,w:768,h:150,glow:'#ff2bd6'}),cx,2.55,z0+.04,3.2,.62,0,1.2);
  glow(textTex(L('KHÔNG HỎI · KHÔNG KỂ','NO QUESTIONS · NO STORIES'),{fg:'#fee440',bg:'#0b0b10',size:40,w:768,h:90}),x0+.04,1.9,(z0+z1)/2,2.6,.3,Math.PI/2,1);
  act(R,cx,z0+5,2.4,()=>L('Nói chuyện với tay buôn','Talk to the dealer'),()=>openShop('bmarket'));
  R.lights=[[cx,2.6,z0+3.5,1.3,'#ff4fd8',9],[cx,2.6,z1-3,.7,'#ffb36b',8]];for(const[x,z]of[[cx,z0+3.5],[cx,z1-3]]){cyl('black',x,2.7,3.2,z,.01,.01,4);sph('white',x,2.65,z,.08);}}
/* ---------- your home garage: a showroom with 12 bays for every car you own ---------- */
const GAR={disp:[],page:0,slots:[]};
{const W=32,Dp=26,cx=7500,R=room('mygarage',cx,0,W,Dp,5,{wall:'plasterW',floor:'marbleDk',fts:2.4,wts:2,ceil:'ceilT',cts:1.2,skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1;
  for(let k=0;k<6;k++){const x=cx-12.5+k*5;GAR.slots.push({x,z:z0+3.7,h:0,ax:x,az:z0+6.7},{x,z:z1-4.9,h:Math.PI,ax:x,az:z1-7.9});}
  for(const s of GAR.slots){for(const dx of[-2.5,2.5])itb('white',s.x+dx-.06,s.x+dx+.06,0,.012,s.z-2.7,s.z+2.7);itb('white',s.x-2.5,s.x+2.5,0,.012,s.h?s.z+2.64:s.z-2.76,s.h?s.z+2.76:s.z-2.64);
    s.col=addCol({t:'b',x0:s.x-1.05,x1:s.x+1.05,z0:s.z-2.35,z1:s.z+2.35,h:1.4,off:true});}
  for(let x=cx-12;x<=cx+12;x+=8){itb('white',x-3,x+3,4.86,4.96,-4.3,-3.7);itb('white',x-3,x+3,4.86,4.96,3.1,3.7);}
  glow('#c1f354',cx,4.55,z0+.04,W-1,.07,0,2.2);glow('#c1f354',x0+.04,4.55,0,Dp-1,.07,Math.PI/2,2.2);glow('#c1f354',x1-.04,4.55,0,Dp-1,.07,-Math.PI/2,2.2);
  glow(textTex(L('GARAGE CỦA BẠN','YOUR GARAGE'),{fg:'#c1f354',bg:'#0b0c10',size:78,w:900,h:160,glow:'#c1f354'}),cx,3.7,z0+.05,6.4,1.15,0,1.25);
  itb('dark',cx-.7,cx+.7,0,1.2,z0+.2,z0+.5,{col:1});glow('#38bdf8',cx,1.05,z0+.52,1.1,.5,0,1.2);
  act(R,cx,z0+1.4,1.5,()=>L('Bảng điều khiển · ','Control panel · ')+save.garage.length+L(' xe',' cars')+(save.garage.length>12?L(' · E: trang tiếp',' · E: next page'):''),()=>{if(save.garage.length>12){GAR.page=(GAR.page+1)%Math.ceil(save.garage.length/12);garShow();showPrompt(L('Trang ','Page ')+(GAR.page+1),1.2);}});
  GAR.slots.forEach((s,i)=>act(R,s.ax,s.az,2.1,()=>{const o=garAt(i);return L('Lái ','Drive ')+VEH[o.type].n+L(' ra đường',' out');},()=>garDrive(i),()=>!!garAt(i)));
  R.lights=[[cx-8,4.6,-3,1.5,'#ffffff',22],[cx+8,4.6,-3,1.5,'#ffffff',22],[cx,4.6,4,1.4,'#eef4ff',22]];}
/* ===================== HOUSES FOR SALE: six homes from a wooden shack to the White Mansion =====================
   kits below sit against a wall: z is the wall plane, s=+1 for the back wall (furniture runs toward +z), -1 for the front wall */
const HB=(k,x0,x1,y0,y1,a,b,o)=>itb(k,x0,x1,y0,y1,Math.min(a,b),Math.max(a,b),o);
function houseSleep(){fade(()=>{tod.hour=7.2;todApply();P.hp=maxHp();writeSave();});banner(L('Chào buổi sáng!','Good morning!'),L('Đã ngủ một giấc · hồi đầy máu · đã lưu game','You slept · full health · game saved'),2.4);}
function pianoPlay(){if(!sfxAC)return;const notes=[523,587,659,698,784,880,988,1047,988,880,784,659,698,587,523];notes.forEach((f,i)=>{const t=sfxAC.currentTime+i*.2,o=sfxAC.createOscillator(),g=sfxAC.createGain();o.type='triangle';o.frequency.value=f*(Math.random()<.2?1.5:1);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+.6);o.connect(g);g.connect(sfxAC.destination);o.start(t);o.stop(t+.65);});showPrompt(L('♪ Bạn đang chơi đàn…','♪ You play a tune…'),2.4);}
const HK={
  bed(R,x,z,s,w,bl,one){HB('walnut',x-w/2-.1,x+w/2+.1,0,1.25,z,z+s*.12,{col:1});HB('walnut',x-w/2,x+w/2,.15,.4,z+s*.1,z+s*2.2,{col:1});HB('white',x-w/2+.05,x+w/2-.05,.4,.6,z+s*.15,z+s*2.15);HB(bl||'blanket',x-w/2,x+w/2,.55,.66,z+s*.85,z+s*2.2,{ts:.8});
    for(const q of w>1.5?[-1,1]:[0]){const px=x+q*w/4;HB('paperW',px-.32,px+.32,.6,.74,z+s*.2,z+s*.62);}
    for(const q of one?[1]:[-1,1]){const nx=x+q*(w/2+.42);HB('walnut',nx-.27,nx+.27,0,.55,z+s*.05,z+s*.5,{col:1});cyl('brass',nx,.55,.95,z+s*.27,.04,.025,10);cyl('offwhite',nx,.92,1.15,z+s*.27,.17,.11,14);glow('#ffd59a',nx,1.04,z+s*.27,.001,.001,0,0);}
    act(R,x,z+s*2.65,1.5,()=>L('Ngủ · qua đêm, hồi đầy máu, lưu game','Sleep · skip the night, full health, save'),houseSleep);},
  kitchen(R,x0,x1,z,s,lux){const t=lux?'marbleTop':'marbleTop';HB('cab',x0,x1-1,0,.9,z,z+s*.62,{col:1});HB(t,x0,x1-1,.9,.95,z,z+s*.66);HB('cab',x0,x1-1,1.55,2.2,z,z+s*.36);
    for(let k=0;k<2;k++){cyl('black',x0+.6+k*.5,.95,.97,z+s*.3,.13,.13,14);}cyl('steel',x0+.6,.97,1.15,z+s*.3,.12,.1,12);HB('steel',x0+1.6,x0+2.3,.9,.96,z+s*.1,z+s*.52);cyl('chrome',x0+1.95,.96,1.25,z+s*.1,.02,.02,8);
    if(lux){HB('steel',x0+.2,x0+1.2,1.62,1.9,z+s*.02,z+s*.5);}
    HB('steel',x1-.95,x1-.05,0,2.0,z,z+s*.72,{col:1});HB('chrome',x1-.9,x1-.86,.9,1.7,z+s*.73,z+s*.76);HB('dark',x1-.95,x1-.05,1.18,1.2,z+s*.72,z+s*.73);
    act(R,x1-.5,z+s*1.35,1.5,()=>L('Tủ lạnh · ăn uống (+40 máu)','Fridge · grab a snack (+40 HP)'),()=>{heal(40);sfx('door');showPrompt(L('Ngon! +40 máu','Tasty! +40 HP'),1.3);});},
  island(x,z,l){itb('cab',x-l/2,x+l/2,0,.9,z-.5,z+.5,{col:1});itb('marbleTop',x-l/2-.1,x+l/2+.1,.9,.95,z-.6,z+.6);for(let k=0;k<3;k++){const sx=x-l/3+k*l/3;cyl('chrome',sx,0,.66,z+.95,.03,.03,8);cyl('dark',sx,.66,.72,z+.95,.18,.18,14);}},
  table(R,x,z,n,top){const len=Math.max(1.2,Math.ceil(n/2)*.8);itb(top||'walnut',x-len/2,x+len/2,.72,.78,z-.5,z+.5,{col:1});for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])itb('dark',x+a*(len/2-.08)-.03,x+a*(len/2-.08)+.03,0,.72,z+b*.4-.03,z+b*.4+.03);
    for(let k=0;k<Math.ceil(n/2);k++){const cx=x-len/2+.4+k*.8;chair(R,cx,z-.85,0);if(k*2+1<n)chair(R,cx,z+.85,Math.PI);}cyl('white',x,.78,.98,z,.07,.05,10);sph('leaf',x,1.02,z,.12);},
  tv(R,x,z,s,w){HB('dark',x-w/2-.2,x+w/2+.2,0,.5,z+s*.05,z+s*.5,{col:1});HB('black',x-w/2,x+w/2,.85,.85+w*.56,z+s*.03,z+s*.09);glow(TVTEX,x,.85+w*.28,z+s*.1,w-.1,w*.56-.08,s>0?0:Math.PI,.9);
    act(R,x+w/2+.6,z+s*1.1,1.2,()=>L('Xem TV · nghỉ ngơi (+15 máu)','Watch TV · relax (+15 HP)'),()=>{heal(15);showPrompt(L('📺 Bản tin Nexus City: thời tiết đẹp, kẹt xe nhẹ ở trung tâm.','📺 Nexus City news: fine weather, light traffic downtown.'),2.6);});},
  bath(R,x,z,s,lux){if(lux){cyl('white',x-.9,0,.55,z+s*1.1,1.0,1.0,24);cyl('blue',x-.9,.5,.56,z+s*1.1,.86,.86,24);}else{HB('white',x-1.7,x-.05,0,.55,z+s*.05,z+s*.85,{col:1});ibox(x-1.6,x-.15,.5,.54,Math.min(z+s*.15,z+s*.75),Math.max(z+s*.15,z+s*.75),'#7ec8e3');}
    HB('white',x+.45,x+.85,0,.42,z+s*.1,z+s*.62,{col:1});HB('white',x+.45,x+.85,.42,.85,z+s*.05,z+s*.22);HB('white',x+1.25,x+1.95,.78,.88,z+s*.05,z+s*.5,{col:1});HB('white',x+1.45,x+1.75,0,.78,z+s*.1,z+s*.35);glow('#cfe3ee',x+1.6,1.6,z+s*.03,.7,.85,s>0?0:Math.PI,.6);
    act(R,x+.3,z+s*1.7,1.4,()=>L('Tắm · sảng khoái (+25 máu)','Shower · freshen up (+25 HP)'),()=>{heal(25);sfx('door');showPrompt(L('🚿 Sảng khoái! +25 máu','🚿 Refreshed! +25 HP'),1.4);});},
  pc(R,x,z,s){HB('walnut',x-.8,x+.8,.72,.76,z+s*.05,z+s*.75,{col:1});for(const a of[-1,1])HB('dark',x+a*.74-.03,x+a*.74+.03,0,.72,z+s*.1,z+s*.7);HB('black',x-.45,x+.45,.95,1.45,z+s*.2,z+s*.24);glow('#38bdf8',x,1.2,z+s*.25,.84,.44,s>0?0:Math.PI,1);
    HB('dark',x-.25,x+.25,.77,.79,z+s*.4,z+s*.6);cyl('dark',x,0,.45,z+s*1.1,.05,.05,8);cyl('black',x,.45,.52,z+s*1.1,.24,.24,14);
    act(R,x+1.1,z+s*1.1,1.2,()=>L('Máy tính · mua xe online (Nexus Motors)','Computer · buy cars online (Nexus Motors)'),()=>openShop('cars'));},
  ward(R,x,z,s,w){w=w||1.8;HB('walnut',x-w/2,x+w/2,0,2.3,z+s*.02,z+s*.65,{col:1});HB('dark',x-.01,x+.01,.1,2.2,z+s*.65,z+s*.67);cyl('brass',x-.12,1.0,1.3,z+s*.7,.015,.015,8);cyl('brass',x+.12,1.0,1.3,z+s*.7,.015,.015,8);
    act(R,x,z+s*1.2,1.3,()=>L('Tủ quần áo · thay đồ','Wardrobe · change clothes'),()=>openShop('wardrobe'));},
  safe(R,x,z,s){HB('steel',x-.4,x+.4,0,.9,z+s*.05,z+s*.72,{col:1});cyl('chrome',x+.1,.5,.5,z+s*.74,.09,.09,14,'z');HB('dark',x-.36,x+.36,.04,.06,z+s*.72,z+s*.73);
    act(R,x,z+s*1.25,1.2,()=>L('Két sắt · cất tiền, lưu game, hồi máu','Safe · stash cash, save, heal'),stashAtHome);},
  gym(R,x,z){itb('black',x-.22,x+.22,.38,.5,z-.7,z+.7,{col:1});cyl('steel',x,1.05,1.05,z-.2,.02,.02,8,'x');HB('steel',x-1,x+1,1.03,1.07,z-.22,z-.18);for(const a of[-1,1]){cyl('black',x+a*.9,1.05,1.05,z-.2,.22,.22,16,'x');itb('dark',x+a*.6-.03,x+a*.6+.03,0,1.1,z-.25,z-.15);}
    itb('black',x+1.6,x+2.4,0,.25,z-1,z+.9,{col:1});itb('dark',x+1.6,x+2.4,.25,1.3,z-1,z-.9);for(let k=0;k<4;k++)cyl('black',x-1.6,.15+k*.18,.15+k*.18,z-.8+k*.4,.08,.08,10,'x');
    act(R,x,z+1.2,1.4,()=>L('Tập tạ · khỏe hơn, chạy nhanh hơn 3 phút','Work out · stronger, run faster for 3 min'),()=>{P.boostT=180;sfx('heavy');banner(L('Tập xong!','Workout done!'),L('Chạy nhanh hơn trong 3 phút','You run faster for 3 minutes'),2);});},
  piano(R,x,z,s,grand){if(grand){cyl('black',x,.75,1.0,z+s*1.1,.9,.9,28);itb('black',x-.75,x+.75,.75,1.0,z+s*.2>z+s*1.1?z+s*1.1:z+s*.2,Math.max(z+s*.2,z+s*1.1),{col:1});for(const a of[-.6,.6,0])cyl('black',x+a,0,.75,z+s*(a?.4:1.7),.05,.05,8);HB('white',x-.7,x+.7,.76,.8,z+s*.02,z+s*.22);HB('black',x-.7,x+.7,1.0,1.6,z+s*1.0,z+s*1.04);}
    else{HB('black',x-.75,x+.75,0,1.25,z+s*.05,z+s*.62,{col:1});HB('white',x-.7,x+.7,.72,.76,z+s*.62,z+s*.82);}
    act(R,x+1.2,z+s*(grand?2.4:1.2),1.3,()=>L('Chơi đàn piano','Play the piano'),pianoPlay);},
  bar(R,x,z,s,len){HB('walnut',x-len/2,x+len/2,0,1.05,z+s*1.4,z+s*2.0,{col:1});HB('marbleTop',x-len/2-.05,x+len/2+.05,1.05,1.1,z+s*1.35,z+s*2.05);HB('walnut',x-len/2,x+len/2,1.4,1.44,z,z+s*.3);HB('walnut',x-len/2,x+len/2,1.9,1.94,z,z+s*.3);
    for(let k=0;k<len*3;k++){const bx=x-len/2+.2+k*.33;cyl(['green','red','gold','brass','blue'][k%5],bx,1.44,1.74,z+s*.15,.045,.035,8);cyl(['brass','green','red'][k%3],bx+.1,1.94,2.2,z+s*.15,.04,.03,8);}
    for(let k=0;k<Math.floor(len/.8);k++){const sx=x-len/2+.5+k*.8;cyl('chrome',sx,0,.76,z+s*2.5,.03,.03,8);cyl('red',sx,.76,.82,z+s*2.5,.19,.19,14);}
    act(R,x,z+s*3.0,1.5,()=>L('Quầy bar · uống một ly (+25 máu)','Bar · pour a drink (+25 HP)'),()=>{heal(25);showPrompt(L('🍹 +25 máu','🍹 +25 HP'),1.2);});},
  pool(R,x0,x1,z0,z1){for(const[a,b,c,d]of[[x0-.4,x1+.4,z0-.4,z0],[x0-.4,x1+.4,z1,z1+.4],[x0-.4,x0,z0,z1],[x1,x1+.4,z0,z1]])itb('white',a,b,0,.12,c,d);ibox(x0,x1,-.02,.04,z0,z1,'#2aa7d8');ibox(x0+.3,x1-.3,.04,.05,z0+.3,z1-.3,'#4fc3ec');
    for(let k=0;k<2;k++){const lx=x0+1+k*1.2;itb('white',lx,lx+.8,0,.32,z1+.8,z1+2.6,{col:1});itb('white',lx,lx+.8,.3,.7,z1+2.3,z1+2.6);}
    act(R,(x0+x1)/2,(z0+z1)/2,Math.max(2,(x1-x0)/3),()=>L('Bơi · hồi đầy máu','Swim · full health'),()=>{P.hp=maxHp();sfx('bounce');banner(L('Bơi xong!','Nice swim!'),L('Hồi đầy máu','Full health'),1.8);});},
  cinema(R,x,z,s,w){HB('black',x-w/2-.15,x+w/2+.15,.8,.8+w*.5+.15,z+s*.02,z+s*.08);glow(screenTex('tv'),x,.875+w*.25,z+s*.1,w,w*.5,s>0?0:Math.PI,1);
    for(let r=0;r<2;r++)sofa(R,x,z+s*(4+r*2.2),s>0?Math.PI:0,w*.7,'red');
    act(R,x-w/2-.3,z+s*2,1.5,()=>L('Rạp phim tại gia · xem phim (+20 máu)','Home cinema · watch a movie (+20 HP)'),()=>{heal(20);showPrompt(L('🎬 Đang chiếu phim hành động…','🎬 Now showing: an action movie…'),2.4);});},
  shelf(x,z,s,len){HB('walnut',x-len/2,x+len/2,0,2.3,z+s*.02,z+s*.4,{col:1});for(let r=0;r<5;r++){HB('walnut',x-len/2,x+len/2,.05+r*.45,.08+r*.45,z+s*.02,z+s*.4);let bx=x-len/2+.05;while(bx<x+len/2-.1){const bw=.05+Math.random()*.05,bh=.24+Math.random()*.14;ibox(bx,bx+bw,.08+r*.45,.08+r*.45+bh,Math.min(z+s*.05,z+s*.35),Math.max(z+s*.05,z+s*.35),['#8b2d2d','#2d4f8b','#3c6e47','#c9a227','#6b4a8b','#e6e0d0','#2b2b2b'][Math.floor(Math.random()*7)]);bx+=bw+.01;}}},
  plant(x,z,big){cyl('pot',x,0,big?.6:.4,z,big?.3:.2,big?.24:.16,14);sph('leaf',x,big?1.1:.65,z,big?.55:.32,1.3);},
  rug(x0,x1,z0,z1,k){itb(k||'rug',x0,x1,0,.012,z0,z1,{ts:Math.max(2,x1-x0)});},
  chand(x,z,y){cyl('gold',x,y-.6,y,z,.02,.02,6);cyl('gold',x,y-.7,y-.6,z,.5,.3,20);for(let k=0;k<8;k++){const a=k/8*6.283;sph('white',x+Math.sin(a)*.45,y-.78,z+Math.cos(a)*.45,.07);}glow('#fff1c9',x,y-.8,z,.001,.001,0,0);},
  win(x,z,ry,w){pframe(VIEW,x,1.75,z,w||1.6,1.5,ry);},
  art(x,y,z,ry,seed,w){pframe(paintingTex(seed),x,y,z,w||1.3,(w||1.3)*.66,ry);},
  stairs(x,z,w,n){for(let i=0;i<n;i++)itb('marble',x-w/2,x+w/2,0,(i+1)*.2,z-(i+1)*.34,z-i*.34,{col:1});const top=n*.2,zt=z-n*.34;itb('marble',x-w/2-1,x+w/2+1,0,top,zt-2.2,zt,{col:1});
    for(const a of[-1,1]){itb('gold',x+a*(w/2+.05)-.03,x+a*(w/2+.05)+.03,.9,.95,zt,z);}for(const a of[-1,1])cyl('gold',x+a*(w/2+.6),top,top+1,zt-1.1,.04,.04,8);itb('gold',x-w/2-1,x+w/2+1,top+.95,top+1,zt-2.2,zt-2.15);},
  garage(R,x,z,s,H){HB('steel',x-1.6,x+1.6,0,2.8,z+s*.02,z+s*.1);for(let k=0;k<9;k++)HB('dark',x-1.55,x+1.55,.2+k*.3,.23+k*.3,z+s*.1,z+s*.12);glow('#c1f354',x,3.05,z+s*.1,1.6,.22,s>0?0:Math.PI,1.2);
    act(R,x,z+s*1.3,1.6,()=>L('Vào garage xe của bạn','Enter your car garage'),()=>{GAR.page=0;GAR.from=H.id;garShow();enterInterior('mygarage',{x:H.gdoor.x,z:H.gdoor.z+.2,h:Math.PI});});}};
function wallZ(k,z,xa,xb,h,g0,g1){if(g0==null){itb(k,xa,xb,0,h,z-.08,z+.08,{col:1});return;}itb(k,xa,g0,0,h,z-.08,z+.08,{col:1});itb(k,g1,xb,0,h,z-.08,z+.08,{col:1});itb(k,g0,g1,2.5,h,z-.08,z+.08);}
function wallX(k,x,za,zb,h,g0,g1){if(g0==null){itb(k,x-.08,x+.08,0,h,za,zb,{col:1});return;}itb(k,x-.08,x+.08,0,h,za,g0,{col:1});itb(k,x-.08,x+.08,0,h,g1,zb,{col:1});itb(k,x-.08,x+.08,2.5,h,g0,g1);}
/* ===================== shared house animation: TVs that actually play, ceiling fans, fires, aquariums ===================== */
const HANIM={};const TVC=document.createElement('canvas');TVC.width=256;TVC.height=144;const TVTEX=new T.CanvasTexture(TVC);TVTEX.encoding=T.sRGBEncoding;let tvT=0,tvF=-1;
function tvDraw(dt){tvT+=dt;const f=(tvT*12)|0;if(f===tvF)return;tvF=f;const g=TVC.getContext('2d'),w=256,h=144,s=tvT;const ch=Math.floor(s/12)%3;
  if(ch===0){const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#0f6e8c');gr.addColorStop(1,'#123a5a');g.fillStyle=gr;g.fillRect(0,0,w,h);for(let i=0;i<6;i++){g.fillStyle='rgba(255,255,255,.12)';g.fillRect(((i*60+s*40)%(w+60))-60,30+i*12,40,6);}
    g.fillStyle='#fff';g.font='bold 20px sans-serif';g.fillText('NEXUS TV',12,30);g.font='12px sans-serif';g.fillText(L('Thời sự 18:00','City news 18:00'),12,48);g.fillStyle='#e63946';g.fillRect(0,h-24,w,24);g.fillStyle='#fff';g.font='bold 12px sans-serif';const tk=L('TRỰC TIẾP · Giao thông thông thoáng · Thời tiết đẹp · Nexus Mall giảm giá 30% · ','LIVE · Traffic is flowing · Fine weather · Nexus Mall 30% off · ');g.fillText(tk+tk,-((s*50)%(g.measureText(tk).width)),h-8);}
  else if(ch===1){g.fillStyle='#2d6a4f';g.fillRect(0,0,w,h);g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=2;g.strokeRect(10,10,w-20,h-20);g.beginPath();g.moveTo(w/2,10);g.lineTo(w/2,h-10);g.stroke();g.beginPath();g.arc(w/2,h/2,18,0,7);g.stroke();
    const bx=w/2+Math.sin(s*1.3)*90,by=h/2+Math.sin(s*2.1)*40;g.fillStyle='#fff';g.beginPath();g.arc(bx,by,4,0,7);g.fill();for(let i=0;i<6;i++){g.fillStyle=i<3?'#e63946':'#4361ee';g.beginPath();g.arc(w/2+Math.sin(s+i*1.7)*(80-i*6),h/2+Math.cos(s*.8+i)*45,5,0,7);g.fill();}g.fillStyle='rgba(0,0,0,.6)';g.fillRect(8,8,70,16);g.fillStyle='#fff';g.font='bold 11px sans-serif';g.fillText('NXS 2 - 1 HCM',12,20);}
  else{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#ff9e6d');gr.addColorStop(1,'#5a189a');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='#ffd166';g.beginPath();g.arc(200,58,16,0,7);g.fill();for(let l=0;l<3;l++){g.fillStyle=['#3c096c','#240046','#10002b'][l];g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=8)g.lineTo(x,86+l*14+Math.sin((x+s*30*(l+1))*.03+l)*9);g.lineTo(w,h);g.fill();}g.fillStyle='#c1f354';g.fillRect(110+Math.sin(s)*14,118,34,8);}
  TVTEX.needsUpdate=true;}
const FANM=new T.MeshStandardMaterial({color:lin('#5d3b22'),roughness:.5}),FANG=new T.MeshStandardMaterial({color:lin('#d8aa45'),roughness:.3,metalness:1});
function hFan(room,x,y,z){const g=new T.Group();g.position.set(x,y+IY,z);const hub=new T.Mesh(new T.CylinderGeometry(.14,.14,.18,12),FANG);g.add(hub);const rod=new T.Mesh(new T.CylinderGeometry(.02,.02,.4,6),FANG);rod.position.y=.28;g.add(rod);
  for(let i=0;i<5;i++){const b=new T.Mesh(new T.BoxGeometry(.72,.02,.15),FANM);b.position.x=.48;const p=new T.Group();p.rotation.y=i/5*6.283;p.add(b);g.add(p);}const l=new T.Mesh(new T.SphereGeometry(.12,10,8),new T.MeshBasicMaterial({color:lin('#fff1cf'),toneMapped:false}));l.position.y=-.12;g.add(l);scene.add(g);(HANIM[room]=HANIM[room]||[]).push(['spin',g,4.5]);}
function hFire(room,x,z,s,small){const W=small?.9:1.5;HB('stone',x-W,x+W,0,small?2.2:2.8,z,z+s*.55,{col:1});HB('black',x-W*.6,x+W*.6,.3,1.25,z+s*.5,z+s*.56);HB('walnut',x-W-.1,x+W+.1,small?2.2:2.8,(small?2.2:2.8)+.1,z,z+s*.7);
  const fm=new T.MeshBasicMaterial({color:lin('#ff8a2a'),transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),fl=[];for(let i=0;i<4;i++){const m=new T.Mesh(new T.ConeGeometry(.12+Math.random()*.06,.55,8),fm);m.position.set(x-W*.4+i*W*.27,.6+IY,z+s*.3);scene.add(m);fl.push(m);}(HANIM[room]=HANIM[room]||[]).push(['fire',fl]);
  return{x,z:z+s*.9};}
function hAqua(room,x,z,s,w){HB('walnut',x-w/2-.1,x+w/2+.1,0,.8,z,z+s*.5,{col:1});HB('walnut',x-w/2-.1,x+w/2+.1,2,2.15,z,z+s*.5);glow('#1b78b8',x,1.4,z+s*.45,w,1.2,s>0?0:Math.PI,1.1);
  const fish=[];for(let i=0;i<Math.round(w*1.6);i++){const c=['#ff8c42','#ffd166','#ef476f','#06d6a0','#4cc9f0'][i%5],g=new T.Group(),b=new T.Mesh(new T.SphereGeometry(.07,8,6),new T.MeshStandardMaterial({color:lin(c),roughness:.4}));b.scale.set(1.6,.9,.5);g.add(b);
    const y=rnd(1,1.85)+IY;g.position.set(rnd(x-w/2+.2,x+w/2-.2),y,z+s*.38);scene.add(g);fish.push({g,x0:x-w/2+.2,x1:x+w/2-.2,v:rnd(.2,.5)*(Math.random()<.5?-1:1),y,p:Math.random()*6});}(HANIM[room]=HANIM[room]||[]).push(['fish',fish]);}
function runAnim(list,dt,t){for(const a of list){if(a[0]==='spin')a[1].rotation.y+=dt*a[2];else if(a[0]==='spinX')a[1].rotation.x+=dt*a[2];else if(a[0]==='sway')a[1].rotation.z=Math.sin(t*a[2]+a[3])*a[4];else if(a[0]==='swayY')a[1].rotation.y=Math.sin(t*a[2]+a[3])*a[4];else if(a[0]==='uv'){a[1].offset.x+=dt*a[2];a[1].offset.y+=dt*a[2]*.6;}
    else if(a[0]==='fire'){a[1].forEach((m,i)=>{const s=.8+Math.sin(t*14+i*2.1)*.15+Math.random()*.15;m.scale.set(s,s*(1+Math.random()*.3),s);});}
    else if(a[0]==='fish'){for(const f of a[1]){f.g.position.x+=f.v*dt;if(f.g.position.x>f.x1||f.g.position.x<f.x0)f.v=-f.v;f.g.rotation.y=f.v>0?0:Math.PI;f.g.position.y=f.y+Math.sin(t*1.3+f.p)*.08;}}
    else if(a[0]==='koi'){for(const f of a[1]){f.a+=dt*f.v;f.g.position.set(a[2]+Math.sin(f.a)*f.r,a[3],a[4]+Math.cos(f.a*1.3)*f.r*.6);f.g.rotation.y=f.a+Math.PI/2;}}
    else if(a[0]==='fly'){for(const b of a[1]){b.t+=dt;b.g.position.set(b.x+Math.sin(b.t*.4+b.p)*b.r,b.y+Math.sin(b.t*1.7+b.p)*.4,b.z+Math.cos(b.t*.33+b.p)*b.r);const fl=Math.sin(b.t*22)*.9;b.w1.rotation.z=fl;b.w2.rotation.z=-fl;b.g.rotation.y=b.t*.4+b.p;}}
    else if(a[0]==='fount'){const p=a[1].geometry.attributes.position.array,H=a[5]||3.2;a[2].forEach((q,i)=>{q.t+=dt;if(q.t>1.4){q.t=0;q.a=Math.random()*6.283;}const r=q.t*1.5*q.s*(a[6]||1),y=H+q.t*2.2-3.68*q.t*q.t;p[i*3]=a[3]+Math.sin(q.a)*r;p[i*3+1]=Math.max(a[7]||.5,y);p[i*3+2]=a[4]+Math.cos(q.a)*r;});a[1].geometry.attributes.position.needsUpdate=true;}
    else if(a[0]==='bub'){const p=a[1].geometry.attributes.position.array;a[2].forEach((q,i)=>{q.t+=dt*.9;if(q.t>1){q.t=0;q.a=Math.random()*6.283;q.r=Math.random()*(a[6]||1.05);}p[i*3]=a[3]+Math.sin(q.a)*q.r;p[i*3+1]=a[4]+q.t*.18;p[i*3+2]=a[5]+Math.cos(q.a)*q.r;});a[1].geometry.attributes.position.needsUpdate=true;}
    else if(a[0]==='fall'){const p=a[1].geometry.attributes.position.array;a[2].forEach((q,i)=>{q.t+=dt;if(q.t>1){q.t=0;q.x=a[3]+rnd(-a[6],a[6]);}p[i*3]=q.x;p[i*3+1]=a[4]-q.t*q.t*a[7];p[i*3+2]=a[5]+q.t*.6;});a[1].geometry.attributes.position.needsUpdate=true;}}}
function pointsFx(n,col,size){const pg=new T.BufferGeometry(),pos=new Float32Array(n*3);pg.setAttribute('position',new T.BufferAttribute(pos,3));const pts=new T.Points(pg,new T.PointsMaterial({color:lin(col),size,transparent:true,opacity:.85,depthWrite:false}));pts.frustumCulled=false;scene.add(pts);return pts;}
function roomHop(id,x,z,h){fade(()=>{P.inside=id;P.x=x;P.z=z;P.y=0;P.vy=0;P.h=h;cam.yaw=h;HLV=0;camera.position.set(x-Math.sin(h)*3,2,z-Math.cos(h)*3);sfx('door');});}

/* ===================== the mansion's private estate: an open-air garden behind the house ===================== */
const GDN={cx:9200,w:120,d:90};
function buildGarden(MR){const cx=GDN.cx,R=room('hs6g',cx,0,GDN.w,GDN.d,4,{wall:'stone',floor:'lawn',fts:6,wts:2,noCeil:true,skirt:'stone'});R.open=true;R.seats=[];HGROUND.hs6g=()=>0;const x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,k=HK,A=HANIM.hs6g=[];GDN.R=R;
  R.doorTo={txt:()=>L('Vào lại dinh thự','Back into the mansion'),fn:()=>roomHop('hs6',MR.x1-1.8,-3,-Math.PI/2)};
  // the back of the mansion along the house side of the garden
  itb('luxWall',x0,x1,4,13,z1,z1+.3,{ts:3.4});for(let x=x0+4;x<x1-2;x+=6){if(Math.abs(x-cx)<3)continue;pframe(VIEW,x,2.2,z1-.03,2.2,2.6,Math.PI);pframe(VIEW,x,7,z1-.03,2.2,2.6,Math.PI);}for(const y of[4,9])itb('white',x0,x1,y,y+.3,z1-.4,z1);
  itb('white',cx-8,cx+8,4.3,4.5,z1-4,z1);for(const x of[cx-7.5,cx-2.5,cx+2.5,cx+7.5])cyl('marble',x,0,4.3,z1-3.7,.28,.28,18);
  // terrace: paving, outdoor lounge, fire pit, barbecue
  itb('paving',x0,x1,0,.04,z1-9,z1,{ts:2.4});
  sofa(R,cx-12,z1-6,Math.PI/2,3,'leather');sofa(R,cx-8,z1-6,-Math.PI/2,3,'leather');{cyl('stone',cx-10,0,.45,z1-6,.9,1,20);const fm=new T.MeshBasicMaterial({color:lin('#ff8a2a'),transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),fl=[];for(let i=0;i<5;i++){const m=new T.Mesh(new T.ConeGeometry(.16,.7,8),fm);m.position.set(cx-10+Math.sin(i*1.3)*.4,.75,z1-6+Math.cos(i*1.3)*.4);scene.add(m);fl.push(m);}A.push(['fire',fl]);
    act(R,cx-10,z1-7.6,1.4,()=>L('Bếp lửa ngoài trời · sưởi ấm (+30 máu)','Fire pit · warm up (+30 HP)'),()=>{heal(30);showPrompt('🔥 +30',1.2);});}
  {const bx=cx+10,bz=z1-6;itb('steel',bx-1,bx+1,0,.95,bz-.4,bz+.4,{col:1});itb('black',bx-.9,bx+.9,.95,1.0,bz-.35,bz+.35);for(let i=0;i<4;i++)cyl('red',bx-.6+i*.4,1.0,1.06,bz,.08,.08,8,'x');
    const sm=pointsFx(30,'#d9d9d9',.12),ph=[];for(let i=0;i<30;i++)ph.push({t:Math.random(),x:bx});A.push(['fall',sm,ph.map(q=>({t:q.t,x:bx})),bx,1.0,bz,.6,-1.6]);
    act(R,bx,bz-1.3,1.4,()=>L('Tiệc nướng BBQ · ăn (+50 máu)','Barbecue · grab a plate (+50 HP)'),()=>{heal(50);showPrompt('🍖 +50',1.2);});}
  // infinity pool with a waterfall, loungers, umbrellas and a swim-up bar
  {const px0=cx-17,px1=cx+17,pz0=z1-26,pz1=z1-12;k.pool(R,px0,px1,pz0,pz1);const wm=new T.MeshStandardMaterial({map:waterTexAnim(),emissive:lin('#0d5f8a'),emissiveIntensity:.3,roughness:.04,metalness:.1,transparent:true,opacity:.78});wm.map.repeat.set(5,2);
    const wp=new T.Mesh(new T.PlaneGeometry(px1-px0,pz1-pz0).rotateX(-Math.PI/2),wm);wp.position.set(cx,.07,(pz0+pz1)/2);scene.add(wp);A.push(['uv',wm.map,.03]);
    itb('stone',cx-4,cx+4,0,2.6,pz0-1.2,pz0-.4,{col:1});glow('#bfe9ff',cx,1.4,pz0-.38,7,2.2,0,.5);const fall=pointsFx(120,'#e6f7ff',.08),q=[];for(let i=0;i<120;i++)q.push({t:Math.random(),x:cx+rnd(-3.5,3.5)});A.push(['fall',fall,q,cx,2.6,pz0-.35,3.5,2.5]);
    for(let i=0;i<6;i++){const lx=px0+2+i*5.4;for(const z of[pz1+1.8]){itb('white',lx-.4,lx+.4,0,.35,z,z+1.9,{col:1});itb('white',lx-.4,lx+.4,.35,.75,z+1.6,z+1.9);itb('teal',lx-.35,lx+.35,.36,.4,z+.05,z+1.6);}if(i%2===0){cyl('white',lx+1.3,0,2.4,pz1+2.6,.04,.04,8);cyl('teal',lx+1.3,2.2,2.6,pz1+2.6,.02,1.4,10);}}
    itb('walnut',px1-6,px1-1,0,1.1,pz0+1,pz0+2,{col:1});itb('marbleTop',px1-6.1,px1-.9,1.1,1.15,pz0+.9,pz0+2.1);for(let i=0;i<8;i++)cyl(['green','red','gold','blue'][i%4],px1-5.7+i*.6,1.15,1.4,pz0+1.5,.04,.03,8);
    act(R,px1-3.5,pz0+3,1.6,()=>L('Quầy bar hồ bơi · cocktail (+30 máu)','Pool bar · cocktail (+30 HP)'),()=>{heal(30);showPrompt('🍹 +30',1.2);});
    // hot tub
    {const hx=px0-5,hz=(pz0+pz1)/2;cyl('stone',hx,0,.7,hz,2,2.05,32);const tm=new T.MeshStandardMaterial({map:waterTexAnim(),emissive:lin('#0d5f8a'),emissiveIntensity:.4,transparent:true,opacity:.9});const tw=new T.Mesh(new T.CircleGeometry(1.8,32).rotateX(-Math.PI/2),tm);tw.position.set(hx,.66,hz);scene.add(tw);A.push(['uv',tm.map,.09]);
      const bb=pointsFx(50,'#ffffff',.07),ph=[];for(let i=0;i<50;i++)ph.push({a:Math.random()*6.283,r:Math.random()*1.7,t:Math.random()});A.push(['bub',bb,ph,hx,.66,hz,1.7]);addCol({t:'c',x:hx,z:hz,r:2.05});
      act(R,hx+2.6,hz,1.5,()=>L('Bồn nước nóng · thư giãn (hồi đầy máu)','Hot tub · relax (full health)'),()=>{P.hp=maxHp();showPrompt('♨️',1);});}}
  // tennis court on the left
  {const tx0=x0+4,tx1=x0+22,tz0=-12,tz1=24;ibox(tx0-2,tx1+2,0,.03,tz0-3,tz1+3,'#2f6b4f');ibox(tx0,tx1,.03,.05,tz0,tz1,'#2b5fa6');for(const[a,b,c,d]of[[tx0,tx1,tz0,tz0+.08],[tx0,tx1,tz1-.08,tz1],[tx0,tx0+.08,tz0,tz1],[tx1-.08,tx1,tz0,tz1],[(tx0+tx1)/2-.04,(tx0+tx1)/2+.04,tz0+5,tz1-5],[tx0,tx1,tz0+5,tz0+5.08],[tx0,tx1,tz1-5.08,tz1-5]])ibox(a,b,.05,.06,c,d,'#ffffff');
    itb('white',tx0-.3,tx1+.3,0,.95,(tz0+tz1)/2-.03,(tz0+tz1)/2+.03);for(const x of[tx0-.3,tx1+.3])cyl('steel',x,0,1.05,(tz0+tz1)/2,.04,.04,8);addCol({t:'b',x0:tx0-.3,x1:tx1+.3,z0:(tz0+tz1)/2-.05,z1:(tz0+tz1)/2+.05,h:1});
    for(const[a,b,c,d]of[[tx0-2.2,tx0-2,tz0-3,tz1+3],[tx1+2,tx1+2.2,tz0-3,tz1+3],[tx0-2,tx1+2,tz0-3.2,tz0-3]])ibox(a,b,0,3,c,d,'#2b2f35',1);
    act(R,(tx0+tx1)/2,tz1-1,1.6,()=>L('Sân tennis · đánh một séc','Tennis court · play a set'),()=>{sfx('bounce');showPrompt(Math.random()<.55?L('🎾 Bạn thắng 6–4!','🎾 You win 6–4!'):L('🎾 Thua sát nút 5–7','🎾 Close loss 5–7'),1.8);});}
  // helipad with a helicopter whose rotor turns
  {const hx=x1-16,hz=10;cyl('dark',hx,0,.12,hz,8,8,40);cyl('white',hx,.12,.14,hz,7.6,7.6,40);cyl('dark',hx,.14,.15,hz,7.2,7.2,40);ibox(hx-2.2,hx-1.4,.15,.17,hz-3,hz+3,'#f4f4f2');ibox(hx+1.4,hx+2.2,.15,.17,hz-3,hz+3,'#f4f4f2');ibox(hx-1.4,hx+1.4,.15,.17,hz-.4,hz+.4,'#f4f4f2');
    for(let i=0;i<12;i++){const a=i/12*6.283;glow('#c1f354',hx+Math.sin(a)*7.9,.3,hz+Math.cos(a)*7.9,.001,.001,0,0);sph('white',hx+Math.sin(a)*7.9,.2,hz+Math.cos(a)*7.9,.1);}
    const g=new T.Group();g.position.set(hx,.15,hz);g.rotation.y=-.6;const bm=new T.MeshStandardMaterial({color:lin('#111418'),roughness:.25,metalness:.6}),gl=new T.MeshStandardMaterial({color:lin('#0a1a2a'),roughness:.05,metalness:.9});
    const body=new T.Mesh(new T.SphereGeometry(1.6,20,14),bm);body.scale.set(1,.85,1.6);body.position.y=1.7;g.add(body);const cock=new T.Mesh(new T.SphereGeometry(1.3,18,12,0,6.283,0,1.3),gl);cock.scale.set(1,.8,1.3);cock.position.set(0,1.95,1.1);g.add(cock);
    const tail=new T.Mesh(new T.CylinderGeometry(.18,.4,5,10),bm);tail.rotation.x=Math.PI/2;tail.position.set(0,2,-4);g.add(tail);const fin=new T.Mesh(new T.BoxGeometry(.1,1.3,.8),bm);fin.position.set(0,2.6,-6.3);g.add(fin);
    for(const a of[-1,1]){const sk=new T.Mesh(new T.BoxGeometry(.12,.12,4.2),bm);sk.position.set(a*1.1,.2,0);g.add(sk);}const stripe=new T.Mesh(new T.BoxGeometry(3.24,.12,2.8),new T.MeshBasicMaterial({color:lin('#c1f354'),toneMapped:false}));stripe.position.set(0,1.4,0);g.add(stripe);
    const rot=new T.Group();rot.position.y=3.25;for(let i=0;i<4;i++){const bl=new T.Mesh(new T.BoxGeometry(5.2,.05,.3),bm);bl.position.x=2.6;const p=new T.Group();p.rotation.y=i*Math.PI/2;p.add(bl);rot.add(p);}g.add(rot);const tr=new T.Group();tr.position.set(.25,2.6,-6.3);for(let i=0;i<2;i++){const bl=new T.Mesh(new T.BoxGeometry(.04,1.1,.12),bm);const p=new T.Group();p.rotation.x=i*Math.PI/2;p.add(bl);tr.add(p);}g.add(tr);scene.add(g);
    A.push(['spin',rot,1.2],['spinX',tr,8]);addCol({t:'c',x:hx,z:hz,r:2.2});act(R,hx-4,hz,2,()=>L('Trực thăng riêng · Nexus Air One','Private helicopter · Nexus Air One'),()=>showPrompt(L('🚁 Trực thăng riêng của dinh thự (đang chờ phi công)','🚁 The estate helicopter (waiting for its pilot)'),2.2));}
  // formal garden at the back: hedge rings, a grand fountain, statues, roses, topiary
  {const fx=cx,fz=z0+20;for(const[r,gap]of[[14,1],[9,1]]){for(let i=0;i<64;i++){const a=i/64*6.283;if(Math.abs(Math.sin(a))<.16&&gap)continue;const x=fx+Math.sin(a)*r,z=fz+Math.cos(a)*r;itb('leaf',x-.75,x+.75,0,1.3,z-.75,z+.75,{col:1,ts:1});}}
    cyl('marble',fx,0,.7,fz,4.2,4.4,48);const wm=new T.MeshStandardMaterial({map:waterTexAnim(),emissive:lin('#0d5f8a'),emissiveIntensity:.3,transparent:true,opacity:.9});const w=new T.Mesh(new T.CircleGeometry(4,48).rotateX(-Math.PI/2),wm);w.position.set(fx,.66,fz);scene.add(w);A.push(['uv',wm.map,.03]);
    cyl('marble',fx,.6,2.6,fz,.4,.6,20);cyl('marble',fx,2.6,2.9,fz,1.8,1.3,40);cyl('marble',fx,2.9,4,fz,.2,.3,16);cyl('marble',fx,4,4.2,fz,.9,.6,30);sph('gold',fx,4.6,fz,.35);addCol({t:'c',x:fx,z:fz,r:4.4});
    const fp=pointsFx(160,'#e6f7ff',.09),ph=[];for(let i=0;i<160;i++)ph.push({t:Math.random()*1.4,a:Math.random()*6.283,s:rnd(.9,1.5)});A.push(['fount',fp,ph,fx,fz,4.6,1.4,.66]);
    act(R,fx,fz+5.2,1.8,()=>L('Đài phun nước lớn · ước một điều (+20 máu)','Grand fountain · make a wish (+20 HP)'),()=>{heal(20);sfx('cash');showPrompt('🪙',1);});
    for(let i=0;i<8;i++){const a=i/8*6.283+.2,x=fx+Math.sin(a)*11.5,z=fz+Math.cos(a)*11.5;itb('marble',x-.45,x+.45,0,1,z-.45,z+.45,{col:1});cyl('marble',x,1,1.9,z,.22,.28,12);sph('marble',x,2.15,z,.26);}
    for(let i=0;i<40;i++){const a=i/40*6.283,x=fx+Math.sin(a)*16.5,z=fz+Math.cos(a)*16.5;if(Math.abs(Math.sin(a))<.12)continue;sph(['red','gold','white','red'][i%4],x,.45,z,.32);sph('leaf',x,.25,z,.4);}}
  for(const x of[x0+30,x1-30])for(const z of[z0+6,z0+34]){cyl('leaf',x,0,.2,z,.6,.6,16);cyl('leaf',x,.2,1.4,z,.55,.05,16);cyl('leaf',x,1.2,2.4,z,.42,.04,16);cyl('leaf',x,2.2,3.2,z,.28,.02,16);addCol({t:'c',x,z,r:.6});}
  // koi pond with a little bridge and a gazebo
  {const kx=x1-22,kz=z0+18;cyl('stone',kx,0,.25,kz,6,6.2,40);const km=new T.MeshStandardMaterial({color:lin('#1f6f7a'),emissive:lin('#0a3a40'),emissiveIntensity:.3,roughness:.08});const kw=new T.Mesh(new T.CircleGeometry(5.7,40).rotateX(-Math.PI/2),km);kw.position.set(kx,.22,kz);scene.add(kw);
    const koi=[];for(let i=0;i<9;i++){const g=new T.Group(),b=new T.Mesh(new T.SphereGeometry(.16,8,6),new T.MeshStandardMaterial({color:lin(['#ff7b00','#ffffff','#ff4d00'][i%3]),roughness:.4}));b.scale.set(.6,.5,1.8);g.add(b);scene.add(g);koi.push({g,a:Math.random()*6,v:rnd(.25,.5),r:rnd(1.5,4.6)});}A.push(['koi',koi,kx,.2,kz]);
    for(let i=0;i<7;i++)itb('walnut',kx-6.4+i*.0,kx+6.4,.25+Math.sin(i/6*Math.PI)*.5,.35+Math.sin(i/6*Math.PI)*.5,kz-1+i*.33,kz-1+(i+1)*.33);addCol({t:'c',x:kx,z:kz-2.6,r:3.4});addCol({t:'c',x:kx,z:kz+2.8,r:3.2});
    act(R,kx-6.6,kz,1.6,()=>L('Hồ cá koi · cho cá ăn','Koi pond · feed the fish'),()=>showPrompt(L('🐟 Cá koi bơi lại ăn','🐟 The koi swim over to eat'),1.6));
    const gx=x0+24,gz=z0+18;cyl('white',gx,0,.3,gz,4,4,8);for(let i=0;i<8;i++){const a=i/8*6.283;cyl('white',gx+Math.sin(a)*3.6,.3,3.2,gz+Math.cos(a)*3.6,.12,.12,10);}cyl('white',gx,3.2,3.4,gz,4.2,4.2,8);cyl('teal',gx,3.4,5,gz,4.2,.1,8);sofa(R,gx,gz,0,3,'leather');}
  // putting green, trees, palms, garden lamps, butterflies
  {ibox(x1-38,x1-24,0,.03,z0+3,z0+9,'#3d8b3d');cyl('white',x1-26,0,1.6,z0+6,.02,.02,6);ibox(x1-26,x1-25.4,1.2,1.6,z0+6,z0+6.02,'#e63946');act(R,x1-31,z0+10,1.6,()=>L('Sân golf mini · đánh một gậy','Putting green · take a putt'),()=>showPrompt(Math.random()<.4?L('⛳ Hole-in-one!','⛳ Hole in one!'):L('⛳ Suýt vào…','⛳ Just missed…'),1.6));}
  for(let z=z0+3;z<z1-10;z+=7){for(const x of[x0+1.8,x1-1.8]){cyl('walnut',x,0,5,z,.22,.3,10);for(let i=0;i<6;i++){const a=i/6*6.283;const g=new T.ConeGeometry(.35,2.4,5);g.rotateZ(Math.PI/2.3);g.rotateY(a);g.translate(x,5+IY,z);(ICY.leaf||(ICY.leaf=[])).push(g);}}}
  for(let x=x0+8;x<x1-6;x+=12)for(const z of[z1-10,z0+38]){cyl('black',x,0,3,z,.06,.08,8);sph('white',x,3.15,z,.18);glow('#ffe6a8',x,3.15,z,.001,.001,0,0);}
  {const bm=[];for(let i=0;i<16;i++){const g=new T.Group(),c=['#ffd166','#ff6b6b','#ffffff','#a0c4ff'][i%4],m=new T.MeshBasicMaterial({color:lin(c),side:T.DoubleSide});const w1=new T.Mesh(new T.PlaneGeometry(.18,.14),m),w2=w1.clone();w1.position.x=.09;w2.position.x=-.09;const p1=new T.Group(),p2=new T.Group();p1.add(w1);p2.add(w2);g.add(p1,p2);scene.add(g);bm.push({g,w1:p1,w2:p2,t:0,p:Math.random()*6,x:cx+rnd(-30,30),z:rnd(z0+8,z1-14),y:rnd(.8,1.8),r:rnd(2,6)});}A.push(['fly',bm]);}
  // a stone path and tree avenue from the pool to the fountain, flower beds, benches, scattered shade trees, a pergola for dinner outside
  {const zA=z0+35,zB=z1-27.5;itb('paving',cx-2,cx+2,0,.035,zA,zB,{ts:2.4});for(let z=zA+2;z<zB-1;z+=5){for(const a of[-1,1]){cyl('walnut',cx+a*5,0,3.2,z,.22,.32,10);sph('leaf',cx+a*5,4.2,z,1.9,1.1);for(let i=0;i<4;i++)sph(['red','gold','white','blue'][i%4],cx+a*(2.7+i*.35),.3,z+1.2,.22);addCol({t:'c',x:cx+a*5,z,r:.35});}}
    for(let z=zA+4.5;z<zB-2;z+=10)for(const a of[-1,1]){itb('walnut',cx+a*3.1-.3,cx+a*3.1+.3,.42,.5,z-1,z+1,{col:1});itb('dark',cx+a*3.1-.25,cx+a*3.1+.25,0,.42,z-.9,z+.9);}}
  for(const[x,z]of[[x0+35,z0+40],[x0+32,z0+50],[x1-36,z0+42],[x1-48,z0+37],[x1-30,z0+32],[x0+40,z0+30],[x1-12,z0+45],[x0+30,z0+8]]){cyl('walnut',x,0,3.6,z,.3,.45,10);sph('leaf',x,4.6,z,2.6,1.05);sph('leaf',x+1,5.4,z-.6,1.6);addCol({t:'c',x,z,r:.5});}
  {const px=x1-40,pz=z1-34;for(const a of[-4,4])for(const b of[-3,3]){cyl('white',px+a,0,2.9,pz+b,.12,.12,10);addCol({t:'c',x:px+a,z:pz+b,r:.15});}for(let i=-4;i<=4;i+=.8)itb('white',px+i-.06,px+i+.06,2.9,3.05,pz-3.4,pz+3.4);for(const b of[-3,3])itb('white',px-4.3,px+4.3,2.75,2.9,pz+b-.08,pz+b+.08);
    for(let i=0;i<14;i++)sph('leaf',px+rnd(-4,4),3.1,pz+rnd(-3,3),.5,.5);itb('paving',px-5,px+5,0,.035,pz-4,pz+4,{ts:2.4});k.table(R,px,pz,8,'walnut');}
  R.lights=[];}

/* ===================== THE WHITE MANSION (hs6): two real floors, a walkable grand staircase, and things that move =====================
   floors: ground y 0, upper y 5.5 over the back half (z < -2); the front half is a double-height hall.
   colliders carry hl (0 ground, 1 upper) and only count on the floor you are on (HLV) */
const MAN={on:false};
function mansionGround(x,z,y){const M=MAN,lx=x-M.cx;let g=0;
  if(Math.abs(lx)<M.SW&&z>M.SZ-.05&&z<M.SB){const sy=clamp((M.SB-z)/(M.SB-M.SZ)*M.UP,0,M.UP);if(sy<=y+.8)g=Math.max(g,sy);}
  if(z<=M.SZ+.02&&y+.8>=M.UP)g=Math.max(g,M.UP);
  HLV=y>M.UP*.62?1:0;return g;}
function manChandelier(x,y,z,s){const g=new T.Group();g.position.set(x,y,z);const gm=new T.MeshStandardMaterial({color:lin('#d8aa45'),roughness:.25,metalness:1}),cm=new T.MeshStandardMaterial({color:lin('#ffffff'),emissive:lin('#fff1cf'),emissiveIntensity:.9,roughness:.05,metalness:.2,transparent:true,opacity:.92});
  const rod=new T.Mesh(new T.CylinderGeometry(.03,.03,1.4*s,6),gm);rod.position.y=.7*s;g.add(rod);
  for(const[r,yy]of[[1.3,0],[.9,-.5],[.5,-.95]]){const t=new T.Mesh(new T.TorusGeometry(r*s,.04*s,6,40),gm);t.rotation.x=Math.PI/2;t.position.y=yy*s;g.add(t);const n=Math.round(r*18);for(let k=0;k<n;k++){const a=k/n*6.283,c=new T.Mesh(new T.OctahedronGeometry(.07*s,0),cm);c.scale.y=2.2;c.position.set(Math.sin(a)*r*s,yy*s-.25*s,Math.cos(a)*r*s);g.add(c);}
    for(let k=0;k<Math.round(r*6);k++){const a=k/Math.round(r*6)*6.283,f=new T.Mesh(new T.SphereGeometry(.06*s,8,6),new T.MeshBasicMaterial({color:lin('#ffe6a8'),toneMapped:false}));f.position.set(Math.sin(a)*r*s,yy*s+.12*s,Math.cos(a)*r*s);g.add(f);}}
  const ball=new T.Mesh(new T.SphereGeometry(.35*s,16,12),cm);ball.position.y=-1.35*s;g.add(ball);scene.add(g);return g;}
function waterTexAnim(){return makeTex(256,256,(g,w,h)=>{g.fillStyle='#2aa7d8';g.fillRect(0,0,w,h);g.strokeStyle='rgba(255,255,255,.38)';g.lineWidth=3;for(let k=0;k<26;k++){g.beginPath();const x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);for(let q=0;q<5;q++)g.quadraticCurveTo(x+rnd(-40,40),y+rnd(-40,40),x+rnd(-60,60),y+rnd(-60,60));g.stroke();}});}
function buildMansion(R,H,x0,x1,z0,z1,cx,WL){const k=HK,UP=5.5,SZ=-2,SB=14,SW=3.5;Object.assign(MAN,{cx,UP,SZ,SB,SW,R,anim:[]});HGROUND[H.id]=mansionGround;
  // ---------------- grand staircase (walkable) ----------------
  IHL=undefined;const NS=28;for(let i=0;i<NS;i++){const zb=SB-i*(SB-SZ)/NS,za=SB-(i+1)*(SB-SZ)/NS,y=(i+1)*UP/NS;itb('marble',cx-SW,cx+SW,0,y,za,zb,{ts:2});itb('carpet',cx-1.7,cx+1.7,y,y+.02,za,zb,{ts:1.2});itb('gold',cx-1.75,cx-1.7,y,y+.03,za,zb);itb('gold',cx+1.7,cx+1.75,y,y+.03,za,zb);
    for(const a of[-1,1]){itb('marble',a<0?cx-SW-.3:cx+SW,a<0?cx-SW:cx+SW+.3,0,y+.35,za,zb,{ts:2});if(i%2===0)cyl('gold',cx+a*(SW+.15),y+.35,y+1.15,(za+zb)/2,.035,.035,8);itb('gold',cx+a*(SW+.15)-.06,cx+a*(SW+.15)+.06,y+1.12,y+1.2,za,zb);}}
  for(const a of[-1,1]){cyl('marble',cx+a*(SW+.15),0,1.4,SB+.1,.22,.22,16);cyl('gold',cx+a*(SW+.15),1.4,1.55,SB+.1,.26,.22,16);sph('white',cx+a*(SW+.15),1.75,SB+.1,.2);glow('#ffe6a8',cx+a*(SW+.15),1.75,SB+.32,.001,.001,0,0);}
  addCol({t:'b',x0:cx-SW-.32,x1:cx-SW,z0:SZ,z1:SB,h:12});addCol({t:'b',x0:cx+SW,x1:cx+SW+.32,z0:SZ,z1:SB,h:12});addCol({t:'c',x:cx-SW-.15,z:SB+.1,r:.25});addCol({t:'c',x:cx+SW+.15,z:SB+.1,r:.25});
  addCol({t:'b',x0:cx-SW,x1:cx+SW,z0:SZ-.25,z1:SZ+.05,h:UP,hl:0});
  // ---------------- upper floor slab + gallery rail ----------------
  itb('herring',x0,x1,UP-.3,UP,z0,SZ,{ts:3});ceilQ('ceilT',x0,x1,UP-.31,z0,SZ,1.2);itb('white',x0,x1,UP-.55,UP,SZ-.02,SZ+.1);itb('gold',x0,x1,UP-.42,UP-.36,SZ+.1,SZ+.12);
  for(const[a,b]of[[x0,cx-SW],[cx+SW,x1]]){ibox(a,b,UP,UP+1,SZ-.03,SZ+.03,'#bfe3f0');itb('gold',a,b,UP+1,UP+1.07,SZ-.06,SZ+.06);for(let x=a+.6;x<b;x+=2.2)cyl('gold',x,UP,UP+1,SZ,.03,.03,8);addCol({t:'b',x0:a,x1:b,z0:SZ-.12,z1:SZ+.12,h:12,hl:1});}
  for(const a of[-1,1])addCol({t:'b',x0:a<0?cx-SW-.3:cx+SW,x1:a<0?cx-SW:cx+SW+.3,z0:SZ-.6,z1:SZ,h:12,hl:1});
  // ---------------- ground floor: the double-height hall ----------------
  IHL=0;IY=0;
  for(const x of[cx-9,cx+9])for(const z of[1,9]){cyl('marble',x,0,10.6,z,.45,.45,24);cyl('gold',x,0,.35,z,.62,.62,24);cyl('gold',x,10.2,10.6,z,.5,.62,24);addCol({t:'c',x,z,r:.5,hl:0});}
  MAN.anim.push(['spin',manChandelier(cx-12,9.2,7,1.25),.12],['spin',manChandelier(cx+12,9.2,7,1.25),-.12],['spin',manChandelier(cx,9.6,15.2,.9),.2]);
  // tall windows, art and sconces
  for(const z of[4,10,15]){k.win(x0+.03,z,Math.PI/2,2.2);pframe(VIEW,x0+.03,6.8,z,2.2,2.6,Math.PI/2);k.win(x1-.03,z,-Math.PI/2,2.2);pframe(VIEW,x1-.03,6.8,z,2.2,2.6,-Math.PI/2);}
  k.art(cx-16,3.2,SZ+.12,0,21,3.6);k.art(cx+16,3.2,SZ+.12,0,23,3.6);for(const x of[cx-20,cx-6,cx+6,cx+20])glow('#ffd59a',x,3.6,z1-.04,.25,.4,Math.PI,1.2);
  // car showroom turntable (left front): your best car slowly turning under a spotlight
  {const tx=cx-15,tz=10.5;cyl('black',tx,0,.22,tz,3.4,3.5,40);cyl('gold',tx,.22,.25,tz,3.45,3.45,40);addCol({t:'c',x:tx,z:tz,r:3.45,hl:0});
    const disc=new T.Group();disc.position.set(tx,.25,tz);scene.add(disc);const top=new T.Mesh(new T.CylinderGeometry(3.2,3.2,.06,48),new T.MeshStandardMaterial({color:lin('#15171c'),roughness:.15,metalness:.6}));disc.add(top);
    const ring=new T.Mesh(new T.TorusGeometry(3.25,.035,6,64),new T.MeshBasicMaterial({color:lin('#c1f354'),toneMapped:false}));ring.rotation.x=Math.PI/2;ring.position.y=.04;disc.add(ring);MAN.disc=disc;MAN.anim.push(['spin',disc,.35]);
    glow(textTex(L('BỘ SƯU TẬP','THE COLLECTION'),{fg:'#d8aa45',bg:'#0b0c10',size:64,w:640,h:120}),tx,.9,tz+3.9,2.4,.45,0,1);
    act(R,tx+3.9,tz,1.6,()=>L('Bộ sưu tập · xe đang trưng bày: ','The collection · on show: ')+(MAN.carType?VEH[MAN.carType].n:''),()=>showPrompt(L('Xe trưng bày là chiếc xịn nhất trong garage của bạn','The turntable shows the best car in your garage'),2));}
  // fountain (right front)
  {const fx=cx+15,fz=10.5;cyl('marble',fx,0,.55,fz,2.7,2.8,40);const wm=new T.MeshStandardMaterial({map:waterTexAnim(),color:0xffffff,emissive:lin('#0d5f8a'),emissiveIntensity:.35,roughness:.05,metalness:.1,transparent:true,opacity:.92});
    const wa=new T.Mesh(new T.CircleGeometry(2.5,40).rotateX(-Math.PI/2),wm);wa.position.set(fx,.57,fz);scene.add(wa);MAN.anim.push(['uv',wm.map,.03]);
    cyl('marble',fx,.5,1.8,fz,.3,.45,20);cyl('marble',fx,1.8,2.05,fz,1.2,.9,32);cyl('marble',fx,2.05,2.9,fz,.15,.22,16);cyl('gold',fx,2.9,3.2,fz,.55,.35,20);addCol({t:'c',x:fx,z:fz,r:2.8,hl:0});
    const N=90,pg=new T.BufferGeometry(),pos=new Float32Array(N*3);pg.setAttribute('position',new T.BufferAttribute(pos,3));const pts=new T.Points(pg,new T.PointsMaterial({color:lin('#dff4ff'),size:.09,transparent:true,opacity:.85}));scene.add(pts);
    const ph=[];for(let i=0;i<N;i++)ph.push({t:Math.random()*1.4,a:Math.random()*6.283,s:rnd(.8,1.1)});MAN.anim.push(['fount',pts,ph,fx,fz]);
    act(R,fx-3.3,fz,1.6,()=>L('Đài phun nước · ném đồng xu ước (+20 máu)','Fountain · toss a coin and make a wish (+20 HP)'),()=>{heal(20);sfx('cash');showPrompt(L('🪙 Điều ước đã được gửi!','🪙 Wish made!'),1.4);});}
  // aquarium wall beside the front door with fish swimming
  {const ax0=cx-12,ax1=cx-3.5,az=z1-.35;itb('walnut',ax0-.15,ax1+.15,.4,.6,az-.3,z1,{col:1});itb('walnut',ax0-.15,ax1+.15,3.2,3.4,az-.3,z1);glow('#1b78b8',(ax0+ax1)/2,1.9,z1-.08,ax1-ax0,2.6,Math.PI,1.1);
    const fish=[];for(let i=0;i<14;i++){const c=['#ff8c42','#ffd166','#ef476f','#06d6a0','#4cc9f0'][i%5],g=new T.Group(),b=new T.Mesh(new T.SphereGeometry(.12,8,6),new T.MeshStandardMaterial({color:lin(c),roughness:.4}));b.scale.set(1.6,.9,.5);g.add(b);
      const tl=new T.Mesh(new T.ConeGeometry(.09,.16,4),b.material);tl.rotation.z=Math.PI/2;tl.position.x=-.24;g.add(tl);g.position.set(rnd(ax0+.4,ax1-.4),rnd(.9,2.9),z1-.22);scene.add(g);fish.push({g,x0:ax0+.4,x1:ax1-.4,v:rnd(.3,.8)*(Math.random()<.5?-1:1),y:g.position.y,p:Math.random()*6});}
    MAN.anim.push(['fish',fish]);}
  // butler by the door
  {const bl=newButler(cx+3.6,15.2,-Math.PI/2);MAN.butler=bl;addCol({t:'c',x:cx+3.6,z:15.2,r:.35,hl:0});
    act(R,cx+2.6,15.2,1.5,()=>L('Quản gia · phục vụ đồ uống (hồi đầy máu)','Butler · bring me a drink (full health)'),()=>{P.hp=maxHp();MAN.bow=1.2;sfx('cash');showPrompt(L('🤵 "Mời ông chủ dùng ạ."','🤵 "Your drink, sir."'),2);});}
  // lounge: fireplace with real flames, TV above it, velvet sofas
  {const fz=4.5;itb('marbleDk',x0,x0+.7,0,3.2,fz-1.8,fz+1.8,{col:1,ts:2});itb('black',x0+.6,x0+.72,.3,1.5,fz-1,fz+1);itb('gold',x0+.68,x0+.76,1.5,1.6,fz-1.9,fz+1.9);
    const fm=new T.MeshBasicMaterial({color:lin('#ff8a2a'),transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}),fl=[];for(let i=0;i<5;i++){const m=new T.Mesh(new T.ConeGeometry(.16+Math.random()*.08,.7,8),fm);m.position.set(x0+.85,.65,fz-.6+i*.3);scene.add(m);fl.push(m);}MAN.anim.push(['fire',fl]);MAN.fire={x:x0+1.2,z:fz};
    itb('black',x0+.7,x0+.78,3.4,5.6,fz-2.1,fz+2.1);glow(TVTEX,x0+.8,4.5,fz,4,2.1,Math.PI/2,.95);
    sofa(R,x0+6.4,fz,-Math.PI/2,4.2,'velvetG');sofa(R,x0+3.6,fz-3.2,0,2.6,'velvetG');sofa(R,x0+3.6,fz+3.2,Math.PI,2.6,'velvetG');itb('marbleTop',x0+3,x0+4.6,.38,.44,fz-.9,fz+.9,{col:1});cyl('gold',x0+3.8,0,.38,fz,.2,.3,12);k.rug(x0+1.4,x0+7.4,fz-3.6,fz+3.6,'rugB');
    act(R,x0+2,fz,1.6,()=>L('Lò sưởi · sưởi ấm và xem TV (+30 máu)','Fireplace · warm up and watch TV (+30 HP)'),()=>{heal(30);showPrompt(L('🔥 Ấm áp! +30 máu','🔥 Cosy! +30 HP'),1.4);});}
  // grand piano and a little stage on the right
  itb('walnut',x1-9,x1-2,0,.25,1.5,7,{ts:2});k.piano(R,x1-5.5,2,1,1);for(const p of[[x1-1.2,1.4],[x1-1.2,7.2],[cx-9,13.5],[cx+9,13.5]])k.plant(p[0],p[1],1);
  // ---------------- ground floor, under the gallery ----------------
  k.pool(R,x0+3,x0+17,z0+3,z0+12);{const wm=new T.MeshStandardMaterial({map:waterTexAnim(),color:0xffffff,emissive:lin('#0d5f8a'),emissiveIntensity:.3,roughness:.04,metalness:.1,transparent:true,opacity:.75});wm.map.repeat.set(3,2);const wp=new T.Mesh(new T.PlaneGeometry(14,9).rotateX(-Math.PI/2),wm);wp.position.set(x0+10,.065,z0+7.5);scene.add(wp);MAN.anim.push(['uv',wm.map,.025]);MAN.pool={x:x0+10,z:z0+7.5};}
  k.bar(R,cx,z0,1,6);k.gym(R,cx-4.5,-8.6);
  {const bx=cx+4.2,bz=-8.8;itb('walnut',bx-1.4,bx+1.4,0,.8,bz-.8,bz+.8,{col:1});ibox(bx-1.25,bx+1.25,.8,.84,bz-.65,bz+.65,'#1f6b3a');for(let i=0;i<10;i++)sph(['red','gold','blue','green','white'][i%5],bx-.8+(i%4)*.35,.9,bz-.3+Math.floor(i/4)*.3,.05);
    act(R,bx,bz+1.6,1.4,()=>L('Bàn bi-a · chơi một ván','Pool table · play a frame'),()=>{sfx('block');showPrompt(Math.random()<.5?L('🎱 Bạn thắng ván này!','🎱 You won the frame!'):L('🎱 Suýt nữa… thua sát nút','🎱 So close… you lost'),1.8);});}
  k.kitchen(R,cx+9,x1-.1,z0,1,1);k.island(cx+16,z0+3.8,4.5);
  // glass doors out to the garden estate
  itb('gold',x1-.1,x1,0,3.2,-4.6,-4.5);itb('gold',x1-.1,x1,0,3.2,-1.5,-1.4);itb('gold',x1-.1,x1,3.1,3.2,-4.6,-1.4);glow(VIEW,x1-.06,1.55,-3,2.9,3.1,-Math.PI/2,1);
  act(R,x1-1.2,-3,1.7,()=>L('Ra khu vườn · hồ bơi vô cực, sân tennis, trực thăng','Out to the estate · infinity pool, tennis, helicopter'),()=>roomHop('hs6g',GDN.cx,GDN.d/2-1.8,Math.PI));k.table(R,cx+16,-8.4,12,'walnut');k.chand(cx+16,-8.4,UP-.3);k.chand(x0+10,z0+7.5,UP-.3);k.garage(R,x1-2.5,z1,-1,H);
  // ---------------- upper floor (y 5.5) ----------------
  IHL=1;IY=UP;const FZ=-4.2;
  wallX(WL,cx-9,z0,FZ,UP);wallX(WL,cx+7,z0,FZ,UP);wallZ(WL,FZ,x0,cx-9,UP,cx-14,cx-12.2);wallZ(WL,FZ,cx-9,cx+7,UP,cx-1.2,cx+1.2);wallZ(WL,FZ,cx+7,x1,UP,cx+10.5,cx+12.3);
  // master suite
  k.bed(R,x0+8,z0,1,2.4,'velvetR');k.ward(R,x0+2.2,z0,1,2.6);k.safe(R,x0+13.6,z0,1);k.rug(x0+5,x0+11,z0+3,z0+7,'carpet');k.bath(R,x0+4,FZ,-1,0);k.chand(x0+8,-11,UP-.2);
  {const jx=x0+12.6,jz=-9.5;cyl('marble',jx,0,.6,jz,1.3,1.35,32);const wm=new T.MeshStandardMaterial({map:waterTexAnim(),emissive:lin('#0d5f8a'),emissiveIntensity:.35,roughness:.05,transparent:true,opacity:.9});const w=new T.Mesh(new T.CircleGeometry(1.15,32).rotateX(-Math.PI/2),wm);w.position.set(jx,UP+.56,jz);scene.add(w);MAN.anim.push(['uv',wm.map,.08]);
    const N=40,pg=new T.BufferGeometry(),pos=new Float32Array(N*3);pg.setAttribute('position',new T.BufferAttribute(pos,3));const pts=new T.Points(pg,new T.PointsMaterial({color:lin('#ffffff'),size:.06,transparent:true,opacity:.8}));scene.add(pts);const ph=[];for(let i=0;i<N;i++)ph.push({a:Math.random()*6.283,r:Math.random()*1.05,t:Math.random()});MAN.anim.push(['bub',pts,ph,jx,UP+.56,jz]);
    addCol({t:'c',x:jx,z:jz,r:1.35,hl:1});act(R,jx-1.9,jz,1.4,()=>L('Bồn sục · thư giãn (hồi đầy máu)','Jacuzzi · relax (full health)'),()=>{P.hp=maxHp();showPrompt(L('🛁 Thư giãn quá!','🛁 So relaxing!'),1.6);});}
  for(let z=-15;z<=-8;z+=6)pframe(VIEW,x0+.03,2.3,z,2.4,2.8,Math.PI/2);
  // home cinema with a moving picture
  {const sx=cx-1,sw=8.4;itb('black',sx-sw/2-.2,sx+sw/2+.2,.8,5.2,z0,z0+.08);const cv=document.createElement('canvas');cv.width=256;cv.height=128;const tx=new T.CanvasTexture(cv);tx.encoding=T.sRGBEncoding;
    const scr=new T.Mesh(new T.PlaneGeometry(sw,sw*.47),new T.MeshBasicMaterial({map:tx,toneMapped:false}));scr.position.set(sx,UP+3,z0+.1);scene.add(scr);MAN.cine={cv,tx,t:0};
    sofa(R,sx,-11.5,Math.PI,6.4,'velvetR');sofa(R,sx,-8.6,Math.PI,7.2,'velvetR');itb('black',sx-4,sx+4,0,.35,-9.6,-9.1);
    act(R,sx+4.4,-10,1.5,()=>L('Rạp phim · xem phim, ăn bắp (+30 máu)','Cinema · watch a film with popcorn (+30 HP)'),()=>{heal(30);showPrompt(L('🍿 Phim hay quá! +30 máu','🍿 Great film! +30 HP'),1.6);});}
  // library + office
  k.shelf(cx+10,z0,1,4.6);k.shelf(cx+15,z0,1,4.6);k.shelf(cx+20.5,z0,1,4.6);k.pc(R,cx+15,-12.6,1);sph('blue',cx+21,1.3,-10,.4);cyl('gold',cx+21,0,.9,-10,.06,.15,10);sofa(R,cx+11,-8,0,2.4,'leather');k.rug(cx+9,cx+22,-14,-6,'rugB');k.chand(cx+15,-11,UP-.2);
  for(let z=-15;z<=-8;z+=6)pframe(VIEW,x1-.03,2.3,z,2.4,2.8,-Math.PI/2);
  // gallery corridor
  for(const p of[[x0+1,-3],[cx-6,-3],[cx+6,-3],[x1-1,-3]])k.plant(p[0],p[1],1);
  IY=0;IHL=undefined;
  R.lights=[[cx,3,10,.9,'#fff1dc',18],[cx,9.5,8,1.3,'#fff1dc',34],[cx-15,6,10.5,1.1,'#ffffff',14]];buildGarden(R);}
function newButler(x,z,h){const H=makeHuman(Object.assign(randomLook('guard'),{jacket:'#111214',shirt:'#f4f4f2',pants:'#111214',hat:null,cap:false}));H.root.position.set(x,0,z);H.root.rotation.y=h;return H;}
/* every frame inside the mansion: animations and the three room lights follow you between floors */
function houseTick(dt){const t=time,id=P.inside;if(id&&/^cafe\d/.test(id)&&HANIM[id])runAnim(HANIM[id],dt,t);if(id&&/^hs\d/.test(id)){if(HANIM[id])runAnim(HANIM[id],dt,t);if(id!=='hs6g')tvDraw(dt);}
  if(id!=='hs6'){MAN.on=false;if(!id)HLV=((P.car?P.car.y:P.y)||0)>4.5?1:0;else if(!HGROUND[id])HLV=0;return;}MAN.on=true;
  for(const a of MAN.anim){if(a[0]==='spin')a[1].rotation.y+=dt*a[2];else if(a[0]==='uv'){a[1].offset.x+=dt*a[2];a[1].offset.y+=dt*a[2]*.6;}
    else if(a[0]==='fire'){a[1].forEach((m,i)=>{const s=.8+Math.sin(t*14+i*2.1)*.15+Math.random()*.15;m.scale.set(s,s*(1+Math.random()*.3),s);});}
    else if(a[0]==='fish'){for(const f of a[1]){f.g.position.x+=f.v*dt;if(f.g.position.x>f.x1||f.g.position.x<f.x0)f.v=-f.v;f.g.rotation.y=f.v>0?0:Math.PI;f.g.position.y=f.y+Math.sin(t*1.3+f.p)*.12;}}
    else if(a[0]==='fount'){const p=a[1].geometry.attributes.position.array;a[2].forEach((q,i)=>{q.t+=dt;if(q.t>1.4){q.t=0;q.a=Math.random()*6.283;}const r=q.t*1.5*q.s,y=3.2+q.t*2.2-4.9*q.t*q.t*.75;p[i*3]=a[3]+Math.sin(q.a)*r;p[i*3+1]=Math.max(.5,y);p[i*3+2]=a[4]+Math.cos(q.a)*r;});a[1].geometry.attributes.position.needsUpdate=true;}
    else if(a[0]==='bub'){const p=a[1].geometry.attributes.position.array;a[2].forEach((q,i)=>{q.t+=dt*.9;if(q.t>1){q.t=0;q.a=Math.random()*6.283;q.r=Math.random()*1.05;}p[i*3]=a[3]+Math.sin(q.a)*q.r;p[i*3+1]=a[4]+q.t*.18;p[i*3+2]=a[5]+Math.cos(q.a)*q.r;});a[1].geometry.attributes.position.needsUpdate=true;}}
  // the cinema film: a sunset drive with moving hills
  const C=MAN.cine;if(C&&P.y>3){C.t+=dt;if(((C.t*20)|0)!==C.f){C.f=(C.t*20)|0;const g=C.cv.getContext('2d'),w=256,h=128,s=C.t*30;const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#ff7e5f');gr.addColorStop(1,'#2b1055');g.fillStyle=gr;g.fillRect(0,0,w,h);
      g.fillStyle='#ffd166';g.beginPath();g.arc(180,60,18,0,7);g.fill();for(let l=0;l<3;l++){g.fillStyle=['#3a1c5c','#24123f','#120a26'][l];g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=8)g.lineTo(x,80+l*12+Math.sin((x+s*(l+1))*.03+l)*10);g.lineTo(w,h);g.fill();}
      g.fillStyle='#c1f354';g.fillRect(100+Math.sin(C.t)*10,104,34,8);g.fillStyle='#111';g.fillRect(104+Math.sin(C.t)*10,110,6,4);g.fillRect(124+Math.sin(C.t)*10,110,6,4);C.tx.needsUpdate=true;}}
  // turntable car: the best car in your garage
  const want=save.garage.some(o=>o.type==='legend')?'legend':(()=>{let b=null;for(const o of save.garage)if(PREM[o.type]&&(!b||PREM[o.type].p>PREM[b].p))b=o.type;return b||'p_aero';})();
  if(MAN.carType!==want){if(MAN.car){MAN.car.g.visible=false;MAN.disc.remove(MAN.car.g);scene.add(MAN.car.g);(carPool[MAN.carType]=carPool[MAN.carType]||[]).push(MAN.car);}const o=save.garage.find(q=>q.type===want);MAN.car=makeCar(want,o?o.color:(PREM[want]?PREM[want].cols[0]:'#d4a017'));MAN.disc.add(MAN.car.g);MAN.car.g.position.set(0,.03,0);MAN.car.g.rotation.set(0,0,0);MAN.car.g.visible=true;MAN.carType=want;}
  // butler idles, bows when you come close
  const B=MAN.butler;if(B){animHuman(B,dt,0,t);const nearB=hyp(P.x-B.root.position.x,P.z-B.root.position.z)<3&&P.y<1;MAN.bow=Math.max(0,(MAN.bow||0)-dt);const bw=MAN.bow>0?.6:nearB?.3:0;MAN.bws=(MAN.bws||0)+(bw-(MAN.bws||0))*Math.min(1,dt*4);B.spine.rotation.x=MAN.bws;B.root.rotation.y=Math.atan2(P.x-B.root.position.x,P.z-B.root.position.z)*(nearB?1:0)+(nearB?0:-Math.PI/2);}
  // lights: one follows you, one lights your floor, the third is the fire / pool / turntable spot
  const Rl=MAN.R.lights,up=P.y>MAN.UP*.62;Rl[0][0]=P.x;Rl[0][1]=P.y+3.4;Rl[0][2]=P.z;Rl[0][3]=.85;Rl[0][5]=16;
  if(up){Rl[1][0]=MAN.cx;Rl[1][1]=10.4;Rl[1][2]=-10;Rl[1][3]=1.1;Rl[1][5]=30;Rl[2][0]=MAN.cx-1;Rl[2][1]=9;Rl[2][2]=-6;Rl[2][3]=.6;Rl[2][4]='#c9b5ff';}
  else{Rl[1][0]=MAN.cx;Rl[1][1]=9.6;Rl[1][2]=8;Rl[1][3]=1.35;Rl[1][5]=34;
    if(P.z<MAN.SZ&&P.x<MAN.cx-5){Rl[2][0]=MAN.pool.x;Rl[2][1]=4.6;Rl[2][2]=MAN.pool.z;Rl[2][3]=.9;Rl[2][4]='#7fd3ff';Rl[2][5]=18;}
    else if(P.x<MAN.cx-8&&P.z<8){Rl[2][0]=MAN.fire.x;Rl[2][1]=1.2;Rl[2][2]=MAN.fire.z;Rl[2][3]=1.1+Math.sin(t*17)*.2+Math.random()*.15;Rl[2][4]='#ff9a4a';Rl[2][5]=12;}
    else{Rl[2][0]=MAN.cx-15;Rl[2][1]=6;Rl[2][2]=10.5;Rl[2][3]=1.2;Rl[2][4]='#ffffff';Rl[2][5]=14;}}
  if(typeof mallAmb!=='undefined'&&mallAmb)mallAmb.intensity=.24;}

/* the six interiors */
const HSZ=[[10,8,2.8,'oak','oak'],[16,12,3.2,'paper','herring'],[22,16,3.4,'luxWall','herring'],[30,22,4,'luxWall','herring'],[36,26,4.2,'luxWall','luxFloor'],[60,40,11,'luxWall','luxFloor']];
HOUSES.forEach((H,t)=>{const[w,d,h,wa,fl]=HSZ[t],cx=8000+t*130,R=room(H.id,cx,0,w,d,h,{wall:wa,floor:fl,fts:fl==='herring'?3:fl==='luxFloor'?2.6:t>=3?2.2:1.8,wts:wa==='luxWall'?3.2:1.6,ceil:t>=3?'ceilT':'plaster',crown:t>=2?'white':null,skirt:t>=3?'white':'walnut'});R.seats=[];H.room=H.id;
  const x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,k=HK,WL=wa;if(t===5){buildMansion(R,H,x0,x1,z0,z1,cx,WL);return;}
  if(t===0){k.bed(R,x0+1.25,z0,1,1.4,'blanket',1);k.ward(R,x0+3.7,z0,1,1.5);k.tv(R,cx+.8,z0,1,1.1);k.kitchen(R,x1-3.3,x1-.1,z0,1);k.table(R,x1-1.7,.9,2,'oak');sofa(R,cx+.8,z0+3.4,Math.PI,1.4,'sofa');
    wallX(WL,x0+2.6,1.1,z1,h);wallZ(WL,1.1,x0,x0+2.6,h,x0+1.2,x0+2.2);HB('white',x0+.15,x0+1.1,0,2.2,z1-.1,z1-1.1);ibox(x0+.2,x0+1.05,.02,.05,z1-1.05,z1-.15,'#7ec8e3');HB('white',x0+1.6,x0+2,0,.42,z1-.1,z1-.6,{col:1});
    act(R,x0+1.4,2.2,1.1,()=>L('Tắm · sảng khoái (+25 máu)','Shower · freshen up (+25 HP)'),()=>{heal(25);showPrompt(L('🚿 +25 máu','🚿 +25 HP'),1.2);});
    k.safe(R,x1-.6,z1,-1);k.rug(cx-.6,cx+2.2,z0+1.6,z0+4.2);k.plant(x1-.5,z1-2.2);k.art(x1-.03,1.7,-1.5,-Math.PI/2,3,1);R.lights=[[cx,2.6,0,1.2,'#ffd9a8',16]];}
  if(t===1){wallX(WL,x0+6,z0,z1,h,1.6,3.1);k.bed(R,x0+3,z0,1,1.6,'blanket');k.safe(R,x0+5.3,z0,1);k.ward(R,x0+1.3,z1,-1);k.pc(R,x0+4.2,z1,-1);k.rug(x0+1.2,x0+4.8,z0+2.4,z0+4.6,'rugB');
    wallX(WL,x1-4.2,z0,z0+4.2,h);wallZ(WL,z0+4.2,x1-4.2,x1,h,x1-2.8,x1-1.6);k.bath(R,x1-2.4,z0,1);
    k.tv(R,x0+9,z0,1,1.8);sofa(R,x0+9,z0+4.2,Math.PI,2.6,'sofa');k.rug(x0+7,x0+11,z0+1.6,z0+4.8);k.kitchen(R,x1-4.8,x1-.1,z1,-1);k.table(R,x1-2.8,.6,4);
    k.plant(x0+6.6,z1-.6);k.plant(x1-4.6,z0+.5);k.art(x0+.03,1.7,0,Math.PI/2,5);k.win(x1-.03,-.8,-Math.PI/2);k.win(x0+.03,-2.5,Math.PI/2);
    R.lights=[[x0+3,3,-2,1.1,'#ffd9a8',14],[x0+9,3,-1,1.2,'#fff1dc',16],[x1-3,3,2,1.1,'#fff1dc',14]];}
  if(t===2){wallX(WL,x0+7,z0,z1,h,2.2,3.6);k.bed(R,x0+3.5,z0,1,1.8,'blanket');k.ward(R,x0+6.0,z0,1,1.4);k.rug(x0+1.6,x0+5.4,z0+2.6,z0+5);
    wallZ(WL,z0+7,x0,x0+7,h,x0+5,x0+6.4);k.bath(R,x0+2.2,z0+7.1,1,1);k.safe(R,x0+6.3,z1,-1);k.ward(R,x0+1.2,z1,-1,1.6);
    k.tv(R,x0+11.5,z0,1,2.4);sofa(R,x0+11.5,z0+4.6,Math.PI,3.2,'sofa');sofa(R,x0+9.3,z0+3.2,Math.PI/2,1.8,'sofa');k.rug(x0+8.6,x0+14.4,z0+1.8,z0+5.6,'rugB');
    k.kitchen(R,x1-6,x1-.1,z0,1,1);k.island(x1-3.2,z0+3.2,3);k.table(R,x1-3.4,z0+7.6,6,'oak');
    wallZ(WL,3.4,x1-6.5,x1,h,x1-5.9,x1-4.6);k.pc(R,x1-2,z1,-1);k.gym(R,x1-3.6,5.7-0);k.shelf(x1-5.2,z1,-1,1.6);
    for(const p of[[x0+7.6,z1-.6],[x1-.6,-2.2],[x0+14.8,z0+.6]])k.plant(p[0],p[1],1);k.art(x0+11.5,2.6,z0+.03,0,7,2.2);k.art(x0+.03,1.8,z1-3,Math.PI/2,9);k.win(x1-.03,-3,-Math.PI/2,2.2);k.win(x0+.03,-3.5,Math.PI/2,2);
    R.lights=[[x0+3.5,3.2,-4,1.1,'#ffd9a8',16],[x0+11.5,3.2,-3,1.3,'#fff1dc',18],[x1-3.5,3.2,-2,1.2,'#fff1dc',18],[x1-3,3.2,5,1,'#e8f0ff',12]];}
  if(t>=3){const big=t===5,lux=t>=4;
    // master suite on the left: bed, wardrobe, safe, bathroom with jacuzzi
    const sw=big?14:9;wallX(WL,x0+sw,z0,z1,h,-1.2,.6);k.bed(R,x0+sw/2,z0,1,2.1,'blanket');k.ward(R,x0+1.4,z0,1,2.2);k.safe(R,x0+sw-1,z0,1);k.rug(x0+sw/2-2.4,x0+sw/2+2.4,z0+2.8,z0+5.6,'rugB');
    wallZ(WL,z0+(big?11:9),x0,x0+sw,h,x0+sw-2.4,x0+sw-1);k.bath(R,x0+2.6,z0+(big?11:9)+.1,1,1);k.ward(R,big?x0+12.6:x0+sw-3.4,z1,-1,2);k.pc(R,x0+2.2,z1,-1);
    if(big){k.shelf(x0+7,z1,-1,3);k.shelf(x0+10.4,z1,-1,3);k.art(x0+sw/2,2.8,z0+.03,0,11,2.4);}
    // lounge with TV wall, two sofas, piano and bar
    const lx=x0+sw+(big?9:7);k.tv(R,lx,z0,1,big?3.4:2.8);sofa(R,lx,z0+5,Math.PI,4,'sofa');sofa(R,lx-3.2,z0+3.2,Math.PI/2,2.4,'sofa');sofa(R,lx+3.2,z0+3.2,-Math.PI/2,2.4,'sofa');k.rug(lx-3,lx+3,z0+1.8,z0+5.8,'rugB');
    k.piano(R,lx-(big?6:4.5),z1,-1,lux);if(big)k.bar(R,cx+6,z0,1,4.5);else k.bar(R,cx+5.5,z1,-1,3);
    // kitchen, island and a long dining table on the right
    const kx=x1-(big?9:7);k.kitchen(R,kx-3,x1-.1,z0,1,1);k.island(kx,z0+3.4,3.6);k.table(R,kx,z0+(big?8:7.4),big?12:8,'walnut');
    // garage, gym and plants
    k.garage(R,x1-2.5,z1,-1,H);if(t===3)k.gym(R,lx,-1.5);else k.gym(R,x0+sw+3,3);
    if(t===4){k.pool(R,lx-4,lx+4,z0+8,z0+12.5);k.cinema(R,kx,z1,-1,4);}
    if(big){k.pool(R,lx-6,lx+6,z0+8.5,z0+14);k.cinema(R,kx,z1,-1,5);k.stairs(cx,z1-7,5,9);for(const cxx of[lx-7.5,lx+7.5])for(const cz of[-12,6])cyl('white',cxx,0,h,cz,.32,.32,20);
      k.chand(lx,z0+4,h);k.chand(cx,z1-3.5,h);k.chand(kx,z0+8,h);k.art(lx,3.6,z0+.03,0,13,3.2);}
    for(const p of[[x0+sw+.7,z0+.7],[x1-.7,z1-.7],[x0+sw+.7,z1-.7],[lx+(big?8:6),z0+.7]])k.plant(p[0],p[1],1);
    for(let q=0;q<(big?4:3);q++){k.win(x0+.03,z0+3+q*6,Math.PI/2,2.4);k.win(x1-.03,z0+3+q*6,-Math.PI/2,2.4);}
    R.lights=big?[[x0+7,h-.4,-8,.6,'#ffd9a8',20],[lx,h-.4,-6,.7,'#fff1dc',22],[kx,h-.4,-4,.65,'#fff1dc',20],[cx,h-.4,10,.6,'#e8f0ff',20]]:[[x0+sw/2,h-.4,-5,.6,'#ffd9a8',16],[lx,h-.4,-3,.75,'#fff1dc',18],[kx,h-.4,-2,.7,'#fff1dc',17],[cx,h-.4,7,.55,'#bfe6ff',16]];}
});
/* living touches for the five other homes: ceiling fans, fireplaces, aquariums (all animated) */
HOUSES.forEach((H,t)=>{if(t===5)return;const R=ROOMS[H.id],x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=(x0+x1)/2,h=R.h,id=H.id;
  if(t===0){hFan(id,cx+.8,h-.45,-.8);}
  if(t===1){hFan(id,x0+9,h-.45,-1);hFan(id,x0+3,h-.45,-2.2);hFan(id,x1-2.8,h-.45,2.4);}
  if(t===2){hFan(id,x0+11.5,h-.45,-3.6);hFan(id,x0+3.5,h-.45,-4.4);hFan(id,x1-3.2,h-.45,-4);hFire(id,x0+14,z1,-1,1);hAqua(id,x0+8.7,z0,1,1.8);}
  if(t===3){for(const x of[x0+16,x1-7,x0+4.5])hFan(id,x,h-.5,-4);hAqua(id,x0+18.8,z0,1,2.1);hFire(id,x0+24,z1,-1,1);}
  if(t===4){for(const x of[x0+16,x1-7,x0+4.5])hFan(id,x,h-.5,-5);hAqua(id,x0+20,z0,1,3);hFire(id,x0+24,z0,1);}});


if(!Array.isArray(save.houses))save.houses=[];
const ownHouse=H=>save.houses.includes(H.id);
function houseSigns(){for(const H of HOUSES)if(H.sale){const own=ownHouse(H);H.sale.visible=H.salePost.visible=!own;}}
function houseGuests(H){const out=[];if(MP.on)for(const id in MP.others){const d=MP.others[id].d;if(d&&d.hs&&String(d.hs).split(',').includes(H.id))out.push(d.n);}return out;}
for(const H of HOUSES)SHOPS['buy_'+H.id]={n:L(H.n[0],H.n[1]),items:[{n:L('Mua căn nhà này','Buy this house'),d:L(['Giường, bếp nhỏ, TV cũ, két sắt, góc tắm','Phòng ngủ, phòng tắm, bếp, bàn ăn, máy tính, TV','2 khu ngủ, bồn tắm, bếp đảo, bàn 6 ghế, phòng làm việc, góc gym','Phòng master, bể sục, bar, piano, bếp đảo, bàn 8 ghế, gym, GARAGE XE','Như biệt thự + hồ bơi trong nhà, rạp phim, GARAGE XE','Sảnh cầu thang lớn, đèn chùm, hồ bơi, rạp phim, thư viện, bar, piano lớn, bàn 12 ghế, GARAGE XE'][HOUSES.indexOf(H)],
    ['Bed, small kitchen, old TV, safe, shower corner','Bedroom, bathroom, kitchen, dining table, computer, TV','2 sleeping areas, bathtub, island kitchen, 6-seat table, office, gym corner','Master suite, jacuzzi, bar, piano, island kitchen, 8-seat table, gym, CAR GARAGE','Everything in the villa + indoor pool, home cinema, CAR GARAGE','Grand staircase hall, chandeliers, pool, cinema, library, bar, grand piano, 12-seat table, CAR GARAGE'][HOUSES.indexOf(H)]),p:H.p,ok:()=>!ownHouse(H),fn:()=>buyHouse(H)}]};
function buyHouse(H){if(ownHouse(H))return;save.houses.push(H.id);writeSave();closeShop();houseSigns();
  banner(L(H.n[0],H.n[1]),H.gar?L('Nhà của bạn! Garage xe đã chuyển về đây (garage cũ vẫn dùng được)','It is yours! Your car garage now opens here too (the old one still works)'):L('Nhà của bạn! Bạn bè chơi multiplayer cũng vào được','It is yours! Friends in multiplayer can come in too'),3.2);}
function houseGarage(){let b=null;for(const H of HOUSES)if(H.gar&&ownHouse(H)&&H.gdoor)b=H;return b;}
function houseOption(near){for(const H of HOUSES){if(!H.door)continue;
    if(H.gdoor&&ownHouse(H)&&near(H.gdoor,2.4))return{k:'E',txt:L('Vào garage của bạn · ','Enter your garage · ')+save.garage.length+L(' xe',' cars'),fn:()=>{GAR.page=0;GAR.from=H.id;garShow();enterInterior('mygarage',{x:H.gdoor.x,z:H.gdoor.z+.2,h:Math.PI});}};
    if(!near(H.door,2.2))continue;const nm=L(H.n[0],H.n[1]);
    if(ownHouse(H))return{k:'E',txt:L('Vào nhà: ','Enter: ')+nm,fn:()=>enterInterior(H.id,H.ex)};
    const g=houseGuests(H);if(g.length)return{k:'E',txt:L('Vào nhà của ','Visit ')+g[0]+L('',"'s house")+' · '+nm,fn:()=>enterInterior(H.id,H.ex)};
    return{k:'E',txt:L('Nhà đang bán · ','For sale · ')+nm+' · '+fmt$(H.p)+L(' · E xem',' · E to view'),fn:()=>openShop('buy_'+H.id)};}
  return null;}
function garAt(i){return save.garage[GAR.page*12+i]||null;}
function garShow(){for(const d of GAR.disp){d.m.g.visible=false;(carPool[d.t]=carPool[d.t]||[]).push(d.m);}GAR.disp=[];
  if(GAR.page*12>=save.garage.length)GAR.page=0;
  GAR.slots.forEach((s,i)=>{const o=garAt(i);s.col.off=!o;if(!o||!CAR_BODY[o.type]&&o.type!=='bike')return;const m=makeCar(o.type,o.color||'#888888');m.g.position.set(s.x,0,s.z);m.g.rotation.set(0,s.h,0);GAR.disp.push({m,t:o.type});});}
function garDrive(i){const o=garAt(i);if(!o)return;const idx=GAR.page*12+i;exitInterior();
  setTimeout(()=>{const HG=GAR.from&&HOUSES.find(h=>h.id===GAR.from),G=HG&&HG.gout?HG.gout:SP.myGar?SP.myGar.out:SP.garage;
    for(const q of cars.slice())if(q.owned&&q!==P.car&&q.kind==='parked'&&hyp(q.x-G.x,q.z-G.z)<9)removeCar(q);const q=newCar(o.type,G.x,G.z,G.h,'parked',o.color);q.driver=false;ownCar(q);q.owned=idx+1;save.gIdx=idx;
    q.kind='player';q.ai=null;q.pseat=true;if(q.m.drv)setDriverLook(q,CHARS[save.char]||CHARS.minh);P.car=q;P.H.root.visible=false;mount(q);engineOn();P.blocking=false;P.pend=null;cam.lastDrag=-1e9;
    banner(VEH[o.type].n,(o.type==='legend'?500:PREM[o.type]?PREM[o.type].kmh:Math.round(q.spec.max*3.6))+L(' km/h · xe của bạn không bao giờ hư',' km/h · your cars never break'),2.6);},520);}
SHOPS.bmarket={n:L('Chợ đen','Black market'),items:[
  {n:L('Thẻ nhân viên Nexus Tower','Nexus Tower staff key card'),d:save.towerCard?L('Đã có','You have it'):L('Mở thang máy lên tầng 40','Opens the lifts to the 40th floor'),p:2500,ok:()=>!save.towerCard,fn:()=>{save.towerCard=true;banner(L('THẺ NHÂN VIÊN','STAFF KEY CARD'),L('Vào sảnh Nexus Tower (toà văn phòng), bấm E ở thang máy để lên tầng 40','Go to the Nexus Tower lobby (any office tower), press E at the lifts for the 40th floor'),4.2);}},
  {n:L('Xoá hồ sơ truy nã','Wipe your wanted record'),d:L('Xoá hết sao truy nã','Clears every wanted star'),p:900,ok:()=>stars>0,fn:()=>{stars=0;evadeT=0;banner(L('SẠCH HỒ SƠ','RECORD WIPED'),L('Cảnh sát không còn tìm bạn','The police stopped looking'),2.4);}},
  {n:L('Áo giáp chợ đen','Black market armour'),d:L('Hồi đầy máu','Full health'),p:250,fn:()=>heal(999)}]};
/* ---------- the 40th floor: CEO office with a big safe (secret key inside) ---------- */
const CEO={st:'idle',t:0,safe:null,R:null,back:null};
{const R=room('penthouse',7200,0,20,14,3.8,{wall:'plasterW',floor:'walnut',fts:1.6,wts:2,ceil:'plaster',cts:1.4,crown:'white',skirt:'dark'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=7200;R.seats=[];CEO.R=R;
  glow(VIEW,cx,1.95,z0+.04,19.4,3.4,0,1);for(let x=x0+2;x<x1;x+=2.5)itb('dark',x-.05,x+.05,0,3.8,z0+.02,z0+.12);
  itb('rug',cx-4,cx+4,0,.012,z0+3,z0+8,{ts:3});itb('walnut',cx-1.8,cx+1.8,0,.76,z0+4.4,z0+5.4,{col:1});itb('black',cx-1.9,cx+1.9,.76,.8,z0+4.3,z0+5.5);
  glow(screenTex('doc'),cx-.6,1.1,z0+4.62,.6,.34,Math.PI,.9);glow(screenTex('tv'),cx+.6,1.1,z0+4.62,.6,.34,Math.PI,.9);
  itb('leather',cx-.4,cx+.4,.45,.55,z0+5.7,z0+6.3);itb('leather',cx-.4,cx+.4,.55,1.25,z0+6.2,z0+6.35);sofa(R,x0+1.2,z0+5,Math.PI/2,3.2,'sofa');sofa(R,x1-1.2,z0+5,-Math.PI/2,3.2,'sofa');
  for(let k=0;k<4;k++){const x=x0+2+k*1.2;itb('walnut',x-.55,x+.55,0,2.6,z1-.5,z1-.1,{col:1});for(const y of[.5,1.1,1.7,2.3])for(let j=0;j<6;j++)ibox(x-.5+j*.17,x-.36+j*.17,y,y+.4,z1-.45,z1-.2,['#8d5524','#3d405b','#81b29a','#e07a5f','#264653','#f2cc8f'][(j+k)%6]);}
  pframe(paintingTex(2),x1-3,2,z1-.04,1.6,1.1,Math.PI);plant(x0+.7,z0+.8,1.3);plant(x1-.7,z0+.8,1.3);
  sign('NEXUS HOLDINGS · 40F',cx,3.3,z1-.05,Math.PI,5,.5,{fg:'#c9a24a',size:54,bg:'rgba(0,0,0,0)',w:1024,h:110});
  const sx=x1-1.1,sz=z1-2.6;const sf=makeSafe(sx,0,sz,-Math.PI/2);sf.g.scale.setScalar(1.35);CEO.safe=sf;CEO.sx=sx-1.7;CEO.sz=sz;addCol({t:'b',x0:sx-.7,x1:sx+.7,z0:sz-.7,z1:sz+.7,h:1.5});
  act(R,sx-1.6,sz,1.6,()=>CEO.st==='idle'?L('Phá két giám đốc','Crack the CEO safe'):L('Đang phá két...','Cracking...'),()=>ceoCrack());
  const lx=x0+3;for(const x of[lx-1.3,lx+1.3]){itb('chrome',x-1,x+1,0,2.6,z1-.15,z1-.05);itb('dark',x-.01,x+.01,0,2.6,z1-.17,z1-.15);}
  act(R,lx,z1-1.3,2.2,()=>L('Thang máy xuống sảnh','Lift down to the lobby'),()=>towerLift(false));
  R.door={x:-1e6,z:-1e6};CEO.lift={x:lx,z:z1-1.6};
  R.lights=[[cx,3.5,z0+5,1.1,'#fff1dc',14],[cx,3.5,z1-4,.9,'#fff1dc',12]];IE.push([cx,R.h-.04,z0+5],[cx,R.h-.04,z1-4]);}
function towerLift(up){if(up&&!save.towerCard){showPrompt(L('Thang máy cần thẻ nhân viên · nghe nói chợ đen ở cảng có bán','The lifts need a staff key card · word is the black market by the harbour sells one'),2.6);return;}
  fade(()=>{if(up){CEO.back={x:P.x,z:P.z};P.inside='penthouse';P.x=CEO.lift.x;P.z=CEO.lift.z;P.h=Math.PI;cam.yaw=Math.PI;}else{const O=ROOMS.office;P.inside='office';P.x=CEO.back?CEO.back.x:O.door.x;P.z=CEO.back?CEO.back.z:O.z0+2.4;P.h=0;cam.yaw=0;}P.y=0;P.vy=0;P.sit=null;camera.position.set(P.x,2,P.z+(up?3:-3));robDing();});}
function ceoCrack(){if(CEO.st!=='idle')return;if(save.secretKey&&Date.now()<(save.ceoCool||0)){showPrompt(L('Két vừa bị phá · quay lại sau ','The safe was just emptied · come back in ')+Math.ceil(((save.ceoCool||0)-Date.now())/60000)+L(' phút',' min'),2);return;}
  CEO.st='crack';CEO.t=0;robAlarm();crime(2,true);banner(L('PHÁ KÉT GIÁM ĐỐC','CEO SAFE'),L('Đứng sát két · báo động đã kêu','Stay by the safe · the alarm is ringing'),2.4);}
function ceoTick(dt){if(!CEO.safe)return;const u=robUI;const s=CEO.safe;
  if(P.inside!=='penthouse'){if(CEO.st==='crack')CEO.st='idle';if(CEO.st==='done'&&Date.now()>=(save.ceoCool||0)){CEO.st='idle';s.piv.rotation.y=0;for(const m of s.lootM)if(m)m.visible=true;}return;}
  if(CEO.st==='crack'){const near=hyp(P.x-CEO.sx,P.z-CEO.sz)<2.6;if(near){CEO.t+=dt;P.h=lerpA(P.h,Math.atan2(s.g.position.x-P.x,s.g.position.z-P.z),.2);}s.dg.rotation.z+=dt*(Math.sin(CEO.t*3)>0?7:-5);
    if(near&&Math.floor(CEO.t*5)!==Math.floor((CEO.t-dt)*5))robClick();if(u){u.bar.hidden=false;u.barT.textContent=near?L('Đang dò mã két giám đốc...','Cracking the CEO safe...'):L('Quay lại két!','Get back to the safe!');u.barI.style.width=Math.round(Math.min(1,CEO.t/7)*100)+'%';}
    if(CEO.t>=7){CEO.st='open';CEO.t=0;s.led.material=SAFE_M.gold;robClick(2600);if(u)u.bar.hidden=true;}}
  else if(CEO.st==='open'){CEO.t+=dt;const k=Math.min(1,CEO.t/1.2),e=1-Math.pow(1-k,3);s.piv.rotation.y=-1.95*e;if(CEO.t-dt<.05)sfx('heavy');
    if(CEO.t>.8&&!CEO.paid){CEO.paid=1;const first=!save.secretKey,tot=first?8000:2500;s.g.updateMatrixWorld();const wps=s.loot.map(l=>l.p.clone().applyMatrix4(s.g.matrixWorld));for(const m of s.lootM)if(m)m.visible=false;const each=Math.floor(tot/wps.length);
      wps.forEach((w,i)=>setTimeout(()=>robFly(w,i===wps.length-1?tot-each*(wps.length-1):each,s.loot[i].m),i*110));
      if(first){save.secretKey=true;setTimeout(()=>{robFly(wps[0].clone().setY(wps[0].y+.3),0,SAFE_M.gold);banner(L('CHÌA KHOÁ BÍ MẬT','THE SECRET KEY'),L('Chìa khắc logo sân bay Nexus · có một nhà chứa bị khoá ở sân bay','Engraved with the Nexus airport logo · there is a locked hangar at the airport'),4.5);setWaypoint(HANG.x,HANG.z+12,L('Nhà chứa bí mật','Secret hangar'));},1300);}
      else banner(L('PHÁ KÉT THÀNH CÔNG','SAFE CRACKED')+' +'+fmt$(tot),L('Chạy đi trước khi cảnh sát tới!','Run before the cops arrive!'),2.6);}
    if(CEO.t>2.6){CEO.st='done';CEO.paid=0;save.ceoCool=Date.now()+5*60000;stars=Math.max(stars,3);evadeT=0;writeSave();}}}
/* ---------- the locked hangar at the airport ---------- */
const HANG={x:-400,z:722,z0:695,z1:752,w:50,H:12,open:0,doors:[],col:null};
{const Y=AP.y,x0=HANG.x-HANG.w/2,x1=HANG.x+HANG.w/2,z0=HANG.z0,z1=HANG.z1,H=HANG.H,gap=13;
  const wallM=new T.MeshStandardMaterial({color:lin('#2b2f36'),roughness:.55,metalness:.5}),trimM=new T.MeshStandardMaterial({color:lin('#c9a24a'),roughness:.3,metalness:1}),floorM=new T.MeshStandardMaterial({color:lin('#3a3d43'),roughness:.18,metalness:.3,envMapIntensity:1.2});
  const box=(m,a,b,y0,y1,c,d)=>{const me=new T.Mesh(new T.BoxGeometry(b-a,y1-y0,d-c),m);me.position.set((a+b)/2,Y+(y0+y1)/2,(c+d)/2);me.castShadow=me.receiveShadow=Q.shadows;scene.add(me);return me;};
  box(wallM,x0,x1,0,H,z0-.6,z0);box(wallM,x0-.6,x0,0,H,z0,z1);box(wallM,x1,x1+.6,0,H,z0,z1);box(wallM,x0-.6,x1+.6,H,H+.8,z0-.6,z1+.4);
  box(wallM,x0,HANG.x-gap,0,H,z1,z1+.6);box(wallM,HANG.x+gap,x1,0,H,z1,z1+.6);box(wallM,HANG.x-gap,HANG.x+gap,10.4,H,z1,z1+.6);box(trimM,x0-.6,x1+.6,H+.8,H+1,z1+.3,z1+.5);
  colB(x0-.6,x1+.6,z0-.6,z0,H);colB(x0-.6,x0,z0,z1,H);colB(x1,x1+.6,z0,z1,H);colB(x0,HANG.x-gap,z1,z1+.6,H);colB(HANG.x+gap,x1,z1,z1+.6,H);
  box(floorM,x0,x1,.06,.1,z0,z1);const ym=new T.MeshBasicMaterial({color:lin('#f2c230')});for(const s of[-1,1])box(ym,HANG.x+s*11-.1,HANG.x+s*11+.1,.1,.11,z0+4,z1);box(ym,HANG.x-.1,HANG.x+.1,.1,.11,z0+4,z1);
  for(let x=x0+6;x<x1-3;x+=10){const l=box(new T.MeshBasicMaterial({color:lin('#fff6e0'),toneMapped:false}),x-2.5,x+2.5,H-.25,H-.1,z0+6,z1-6);}
  const pl=new T.PointLight(lin('#fff1dc'),1.4,60,1.6);pl.position.set(HANG.x,Y+9,HANG.z);scene.add(pl);HANG.light=pl;
  for(const x of[x0+1.2,x1-1.2])for(let k=0;k<4;k++){box(new T.MeshStandardMaterial({color:lin(k%2?'#c1121f':'#1d3557'),roughness:.4,metalness:.4}),x-.5,x+.5,0,1.8,z0+6+k*1.4,z0+7.1+k*1.4);}
  {const tx=textTex('NEXUS ONE',{fg:'#c9a24a',bg:'rgba(0,0,0,0)',size:110,w:1024,h:180,glow:'#c9a24a'});const m=new T.Mesh(new T.PlaneGeometry(16,2.8),new T.MeshBasicMaterial({map:tx,transparent:true,toneMapped:false}));m.position.set(HANG.x,Y+8,z0+.05);scene.add(m);}
  {const tx=textTex(L('KHU VỰC CẤM · NHÀ CHỨA 0','RESTRICTED · HANGAR 0'),{fg:'#ffffff',bg:'#7f1d1d',size:56,w:1024,h:110});const m=new T.Mesh(new T.PlaneGeometry(14,1.5),new T.MeshBasicMaterial({map:tx,toneMapped:false}));m.position.set(HANG.x,Y+11.2,z1+.65);scene.add(m);}
  const dm=new T.MeshStandardMaterial({color:lin('#3b4048'),roughness:.45,metalness:.7});for(const s of[-1,1]){const d=new T.Mesh(new T.BoxGeometry(gap,10.4,.4),dm);d.position.set(HANG.x+s*gap/2,Y+5.2,z1+.9);d.castShadow=Q.shadows;scene.add(d);
    for(let k=1;k<5;k++){const r=new T.Mesh(new T.BoxGeometry(gap-.4,.08,.45),trimM);r.position.y=-5.2+k*2.1;d.add(r);}HANG.doors.push({m:d,s});}
  HANG.col=addCol({t:'b',x0:HANG.x-gap,x1:HANG.x+gap,z0:z1+.6,z1:z1+1.2,h:10.4});
  const pad=new T.Mesh(new T.BoxGeometry(.5,.8,.15),new T.MeshStandardMaterial({color:lin('#111'),roughness:.4}));pad.position.set(HANG.x+gap+1.4,Y+1.4,z1+.7);scene.add(pad);
  HANG.led=new T.Mesh(new T.BoxGeometry(.3,.08,.04),new T.MeshBasicMaterial({color:0xff2a2a,toneMapped:false}));HANG.led.position.set(HANG.x+gap+1.4,Y+1.7,z1+.79);scene.add(HANG.led);HANG.pad={x:HANG.x+gap+1.4,z:z1+2};
  SP.secretHangar={x:HANG.x,z:z1+3};}
/* the jet itself */
const SJ=(()=>{const p=makePlane('sjet','#0f1115','#c9a24a');const Y=AP.y;p.x=HANG.x;p.z=HANG.z-2;p.h=0;p.y=Y;p.home={x:p.x,z:p.z,h:0};p.flyable=true;p.g.position.set(p.x,Y,p.z);AIR.planes.push(p);return p;})();
function hangarOpen(anim){if(anim&&!save.hangarOpen){save.hangarOpen=true;writeSave();}save.hangarOpen=true;HANG.col.off=true;HANG.led.material.color.set(0x30ff60);if(!anim)HANG.open=1;}
if(save.hangarOpen)hangarOpen(false);
function secretOption(){if(P.car||P.plane||P.inside)return null;
  if(!save.hangarOpen&&hyp(P.x-HANG.pad.x,P.z-HANG.pad.z)<3.2)return save.secretKey?{k:'E',txt:L('Dùng chìa khoá bí mật · mở nhà chứa','Use the secret key · open the hangar'),fn:()=>{hangarOpen(true);sfx('heavy');cam.shake=.2;banner('NEXUS ONE',L('Chiếc máy bay riêng nhanh nhất thành phố · đã là của bạn','The fastest private jet in the city · it is yours now'),4);}}
    :{k:'E',txt:L('Cửa bị khoá','Locked'),fn:()=>showPrompt(L('Cần chìa khoá bí mật · nghe đồn nó nằm trong két giám đốc trên tầng 40 Nexus Tower','You need the secret key · rumour says it is in the CEO safe on the 40th floor of Nexus Tower'),3)};
  if(!SJ.air&&SJ.spd<1&&!(SJ.wreck>0)&&(save.hangarOpen)){const fx=Math.cos(SJ.h),fz=-Math.sin(SJ.h),dx=SJ.x+fx*2.4+Math.sin(SJ.h)*5.2,dz=SJ.z+fz*2.4+Math.cos(SJ.h)*5.2;if(hyp(P.x-dx,P.z-dz)<3.2)return{k:'E',txt:L('Vào khoang Nexus One · F để lái','Board the Nexus One cabin · F to fly'),fn:()=>enterInterior('sjcabin',{x:dx,z:dz,h:SJ.h+Math.PI/2})};}
  return null;}
function sjTick(dt){if(HANG.open<1&&save.hangarOpen){HANG.open=Math.min(1,HANG.open+dt*.25);}for(const d of HANG.doors)d.m.position.x=HANG.x+d.s*(6.5+HANG.open*12.5);SJ.locked=!save.hangarOpen;}
/* ---------- the cabin: cockpit up front, club seats, sofa, bar ---------- */
{const R=room('sjcabin',7300,0,7.2,20,3.4,{wall:'paper',floor:'carpet',fts:1,wts:1.2,ceil:'plaster',cts:1,skirt:'walnut'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=7300;R.seats=[];
  glow(VIEW,cx,1.7,z0+.05,6.4,1.7,0,1);itb('dark',x0,x1,0,1,z0+.05,z0+1.6,{col:1});for(const s of[-1,1])glow(['#38bdf8','#c1f354'][s<0?0:1],cx+s*.9,1.12,z0+1.61,.9,.3,0,1);
  for(const s of[-1,1]){itb('leather',cx+s*.95-.32,cx+s*.95+.32,.4,.55,z0+2.2,z0+2.8);itb('leather',cx+s*.95-.32,cx+s*.95+.32,.55,1.3,z0+2.75,z0+2.9);}
  act(R,cx,z0+2.6,1.6,()=>L('Ngồi ghế lái · cất cánh','Take the captain seat · fly'),()=>sjFly());
  itb('walnut',x0,cx-.7,0,R.h,z0+3.4,z0+3.55,{col:1});itb('walnut',cx+.7,x1,0,R.h,z0+3.4,z0+3.55,{col:1});itb('walnut',cx-.7,cx+.7,2.5,R.h,z0+3.4,z0+3.55,{bot:1});
  for(const z of[z0+5,z0+7.6,z0+15.2]){for(const s of[-1,1]){chair(R,cx+s*2.2,z,s>0?-Math.PI/2:Math.PI/2);itb('leather',cx+s*2.2-.4,cx+s*2.2+.4,.4,.55,z-.4,z+.4);itb('leather',cx+s*(2.2+.33)-.07,cx+s*(2.2+.33)+.07,.55,1.2,z-.4,z+.4);itb('walnut',cx+s*1.05-.45,cx+s*1.05+.45,.66,.7,z-.4,z+.4,{col:1});}}
  sofa(R,x0+.45,z0+10.5,Math.PI/2,2.6,'sofa');itb('walnut',x1-.7,x1-.05,0,1.05,z0+9.6,z0+11.6,{col:1});itb('marbleTop',x1-.75,x1-.05,1.05,1.09,z0+9.6,z0+11.6);
  for(let k=0;k<5;k++)ibox(x1-.4,x1-.3,1.09,1.38,z0+9.8+k*.35,z0+9.9+k*.35,['#c9a24a','#8a1c1c','#1d3557','#e9e3d4','#2a9d8f'][k]);
  for(let z=z0+4.6;z<z1-1.5;z+=1.3)for(const s of[-1,1])glow('#cfe8ff',s<0?x0+.04:x1-.04,1.5,z,.5,.7,s<0?Math.PI/2:-Math.PI/2,.9);
  ibox(cx-1.6,cx-1.55,R.h-.03,R.h-.01,z0+3.6,z1,'#c9a24a');ibox(cx+1.55,cx+1.6,R.h-.03,R.h-.01,z0+3.6,z1,'#c9a24a');glow(textTex('NEXUS ONE',{fg:'#c9a24a',bg:'#0f1115',size:60,w:512,h:110}),cx,3.05,z1-.04,1.6,.34,Math.PI,1);
  R.lights=[[cx,R.h-.3,z0+6,1,'#ffe6c4',13],[cx,R.h-.3,z1-5,.9,'#ffe6c4',13]];IE.push([cx,R.h-.03,z0+6],[cx,R.h-.03,z0+10],[cx,R.h-.03,z0+14],[cx,R.h-.03,z1-3]);}
function sjFly(){fade(()=>{P.inside=null;curDoor=null;P.sit=null;P.x=SJ.x;P.z=SJ.z;P.y=SJ.y;enterPlane(SJ);});}
/* Nexus Tower: the office door closest to the city centre gets the name, a sign and a map marker (all office doors still lead to the same lobby) */
{let best=null,bd=1e9;for(const d of GDOORS){if(d.room!=='office'||d.x>2400)continue;const dd=hyp(d.x,d.z);if(dd<bd){bd=dd;best=d;}}
  if(best){best.txt=()=>L('Vào Nexus Tower','Enter Nexus Tower');SP.tower={x:best.x,z:best.z};const fx=Math.sin(best.h),fz=Math.cos(best.h),gy=groundY(best.x,best.z);
    sign('NEXUS TOWER',best.x-fx*1.3,gy+5.2,best.z-fz*1.3,best.h,9,1.5,{fg:'#ffffff',bg:'#203048',size:90,w:1024,h:150});}}
/* the black market is the back door of a building near the harbour */
{const hb=TOWNS.find(t=>t.id==='harbor')||{x:430,z:-655};let best=null,bd=1e9;for(const d of GDOORS){if(d.room!=='flat'&&d.room!=='ware')continue;const dd=hyp(d.x-hb.x,d.z-hb.z);if(dd<bd){bd=dd;best=d;}}
  if(best){best.room='bmarket';best.txt=null;SP.bmarket={x:best.x,z:best.z};const fx=Math.sin(best.h),fz=Math.cos(best.h),gy=groundY(best.x,best.z);sign(L('CHỢ ĐEN','BLACK MARKET'),best.x-fx*1.25,gy+3.2,best.z-fz*1.25,best.h,2.6,.55,{fg:'#ff2bd6',bg:'#0b0b10',size:60,w:640,h:130,glow:'#ff2bd6'});}}

/* ===================== CAFÉS: five neighbourhood coffee shops in tube houses around the city =====================
   each café has a sign, plastic stools on the pavement, its own interior (cafe1..cafe5, built far away like every interior),
   a barista, regulars, a menu you can order from and seats where you drink it */
{const SIY=IY,SIHL=IHL;IY=0;IHL=undefined;
  ITX.brick={map:makeTex(ITS,ITS,(g,w,h)=>{g.fillStyle='#d7cfc4';g.fillRect(0,0,w,h);const bw=w/4,bh=h/10;for(let r=0;r<10;r++)for(let k=-1;k<5;k++){const x=k*bw+(r%2)*bw/2;g.fillStyle=shade('#9a4a32',rnd(-14,14));g.fillRect(x+3,r*bh+3,bw-6,bh-6);}grain(g,w,h,1600,.06);}),r:.85};
  ITX.concrete={map:plasterTex('#a29f99'),r:.75};ITX.ochre={map:plasterTex('#e9c46a'),r:.85};ITX.sky={map:plasterTex('#d4ebf5'),r:.85};ITX.copper={c:'#b87333',r:.25,m:1};
  ITX.tileBlue={map:tileTex('#eaf3fa','#6f9cc4',6,6),r:.25};ITX.planks={map:plankTex('#8a5a33','#3e2512',8),r:.5};
  ITX.gachBong={map:makeTex(ITS,ITS,(g,w,h)=>{const n=4,s=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=i*s,y=j*s;g.fillStyle='#efe6d2';g.fillRect(x,y,s,s);g.fillStyle='#3f7d73';
      g.beginPath();g.moveTo(x+s/2,y+s*.12);g.lineTo(x+s*.88,y+s/2);g.lineTo(x+s/2,y+s*.88);g.lineTo(x+s*.12,y+s/2);g.closePath();g.fill();g.fillStyle='#c8553d';g.beginPath();g.arc(x+s/2,y+s/2,s*.17,0,6.283);g.fill();
      g.fillStyle='#d9a441';for(const[a,b]of[[0,0],[1,0],[0,1],[1,1]]){g.beginPath();g.arc(x+a*s,y+b*s,s*.16,0,6.283);g.fill();}g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=2;g.strokeRect(x,y,s,s);}grain(g,w,h,1200,.04);}),r:.32};
  const menuTex=(title,items,bg,fg,ac)=>makeTex(512,300,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=ac;g.lineWidth=6;g.strokeRect(10,10,w-20,h-20);g.fillStyle=ac;g.textAlign='center';g.font='700 40px "Space Grotesk",Inter,sans-serif';g.fillText(title,w/2,62);
    g.textAlign='left';g.font='26px Inter,sans-serif';items.forEach((it,k)=>{const y=112+k*44;g.fillStyle=fg;g.fillText(it[0],34,y);g.textAlign='right';g.fillText('$'+it[1],w-34,y);g.textAlign='left';g.fillStyle='rgba(255,255,255,.2)';g.fillRect(34,y+12,w-68,1);});},{repeat:false});
  const CAFES=[
    {n:L('Cà Phê Phố Cổ','Old Quarter Coffee'),sn:L('CÀ PHÊ PHỐ CỔ','OLD QUARTER COFFEE'),bg:'#2f5d50',fg:'#f6e7b0',wall:'ochre',floor:'gachBong',fts:1.6,ceil:'planks',wain:'green',tb:'walnut',ch:'walnut',
      menu:[['Cà phê phin đen','Black phin coffee',10,3,'#3b2416',1],['Cà phê nâu đá','Iced milk coffee',12,4,'#8a5a33',1],['Bánh mì pate','Pate banh mi',40,6,'#d9a441'],['Trà đá','Iced tea',5,1,'#c9a227']]},
    {n:L('Nexus Roastery','Nexus Roastery'),sn:'NEXUS ROASTERY',bg:'#1b1d21',fg:'#e9b872',wall:'brick',floor:'concrete',fts:2.4,ceil:'dark',tb:'planks',ch:'dark',
      menu:[['Espresso','Espresso',10,4,'#2a160c',1],['Cold brew','Cold brew',14,6,'#4a2a14',1],['Latte','Latte',14,6,'#c8a27a',1],['Bánh sừng bò','Croissant',28,7,'#e9c46a']]},
    {n:L('Cà Phê Sách Mây','Cloud Book Café'),sn:L('CÀ PHÊ SÁCH MÂY','CLOUD BOOK CAFÉ'),bg:'#f1e9da',fg:'#5a3e2b',wall:'paper',floor:'herring',fts:1.4,ceil:'plaster',tb:'oak',ch:'oak',
      menu:[['Cà phê cốt dừa','Coconut coffee',14,6,'#efe6d2',1],['Matcha latte','Matcha latte',14,6,'#8fbf6a'],['Bánh flan','Caramel flan',25,5,'#e9c46a'],['Trà gừng mật ong','Ginger honey tea',12,4,'#d9a441']]},
    {n:L('Cà Phê Muối Biển','Sea Salt Coffee'),sn:L('CÀ PHÊ MUỐI BIỂN','SEA SALT COFFEE'),bg:'#2b6cb0',fg:'#ffffff',wall:'sky',floor:'tileBlue',fts:1.2,ceil:'plaster',wain:'blue',tb:'white',ch:'white',
      menu:[['Cà phê muối','Salt coffee',14,5,'#c8a27a',1],['Sinh tố bơ','Avocado smoothie',30,7,'#8fbf6a'],['Nước dừa tươi','Fresh coconut',20,5,'#f1faee'],['Bánh tráng nướng','Grilled rice paper',35,6,'#e76f51']]},
    {n:L('Cà Phê Trứng Gác Nhỏ','Little Attic Egg Coffee'),sn:L('CÀ PHÊ TRỨNG GÁC NHỎ','LITTLE ATTIC EGG COFFEE'),bg:'#6b2d1a',fg:'#ffe8b0',wall:'walnut',floor:'oak',fts:1.4,ceil:'walnut',h:3.0,tb:'walnut',ch:'red',
      menu:[['Cà phê trứng','Egg coffee',16,6,'#e9c46a',1],['Ca cao trứng','Egg cocoa',16,6,'#7b4a2a'],['Bánh quy bơ','Butter cookies',20,4,'#e9c46a'],['Sữa chua nếp cẩm','Black rice yogurt',25,5,'#5b2a4a']]}];
  const look=o=>Object.assign(randomLook('ped'),o||{});
  CAFES.forEach((C,i)=>{const id='cafe'+(i+1),cx=10000+i*60,W=13,D=15,h=C.h||3.4;
    const R=room(id,cx,0,W,D,h,{wall:C.wall,floor:C.floor,fts:C.fts,wts:1.6,ceil:C.ceil,cts:1.4,skirt:'dark',wain:C.wain,wainH:1.0,rail:'walnut'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1;R.seats=[];R.cafe=C;
    SHOPS[id]={n:C.n,items:C.menu.map(m=>food(m[0],m[1],m[2],m[3],m[4],m[5]))};
    // the bar along the back: counter, espresso machine, grinder, cups, cake case, menu board, barista
    itb(C.tb,cx-3.6,cx+3.6,0,1.02,z0+2.3,z0+3.0,{col:1});itb(i===1?'copper':'marbleTop',cx-3.7,cx+3.7,1.02,1.07,z0+2.2,z0+3.1,{bot:1});
    itb('steel',cx-2.6,cx-1.3,1.07,1.55,z0+2.35,z0+2.85);itb('red',cx-2.6,cx-1.3,1.5,1.55,z0+2.35,z0+2.85);itb('black',cx-2.5,cx-1.4,1.25,1.3,z0+2.86,z0+2.9);for(const gx of[-2.3,-1.6])cyl('black',cx+gx,1.12,1.22,z0+2.95,.04,.04,8);
    cyl('black',cx-.7,1.07,1.35,z0+2.6,.1,.12,12);cyl('mglass',cx-.7,1.35,1.6,z0+2.6,.1,.06,12);
    for(let k=0;k<6;k++)cyl('white',cx+.1+k*.18,1.07,1.15,z0+2.5+(k%2)*.15,.045,.04,10);
    itb('mglass',cx+1.4,cx+3.4,1.07,1.5,z0+2.3,z0+2.95);for(let k=0;k<6;k++)sph(['red','gold','offwhite','brass','green','red'][k],cx+1.65+k*.32,1.15,z0+2.62,.1,.6);
    for(const y of[1.55,2.05])for(const[a,b]of[[x0+.8,cx-1.7],[cx+1.7,x1-.8]])itb(C.tb,a,b,y,y+.04,z0+.05,z0+.4);for(let k=0;k<16;k++){const bx=x0+1.1+k*.7;if(Math.abs(bx-cx)<1.9)continue;cyl(['brass','white','green','red','black'][k%5],bx,1.59+(k%2)*.5,1.59+(k%2)*.5+.22,z0+.22,.07,.06,10);}
    glow(menuTex(C.sn,C.menu.map(m=>[L(m[0],m[1]),m[3]]),C.bg,C.fg,C.fg),cx,h-1.05,z0+.06,2.8,1.64,0,1);
    extra(look({shirt:C.bg,jacket:null,cap:null}),cx-.3,z0+1.55,0);
    act(R,cx,z0+3.8,2.4,()=>P.tray?L('Bạn đang cầm đồ uống · tới ghế trống để ngồi','You are holding a drink · walk to a free seat'):L('Gọi đồ ở ','Order at ')+C.n,()=>{if(!P.tray)openShop(id);});
    // tables: two rows of four, a regular or two at some of them
    let k=0;for(const tz of[z0+6,z0+9.6])for(const tx of[x0+2.2,x0+5.2,x1-5.2,x1-2.2]){const sq=i===1||i===3;if(sq){itb(C.tb,tx-.5,tx+.5,.74,.78,tz-.5,tz+.5,{col:1});itb('dark',tx-.04,tx+.04,0,.74,tz-.04,tz+.04);}else rtable(tx,tz,.48,C.tb==='white'?'marbleTop':C.tb);
      const t1=k%3===0,t2=k%4===1;chair(R,tx,tz-.85,0,C.ch,t1);chair(R,tx,tz+.85,Math.PI,C.ch,t2);if(t1)extra(look(),tx,tz-.85,0,true);if(t2)extra(look(),tx,tz+.85,Math.PI,true);
      cyl('white',tx+.15,.78,.88,tz,.05,.04,10);k++;}
    plant(x0+.6,z1-.7,1.1);plant(x1-.6,z1-.7,1.1);
    // each café has its own character
    if(i===0){hFan(id,cx-3,h-.35,z0+7.5);hFan(id,cx+3,h-.35,z0+7.5);for(const s of['w','e'])iwin(R,s,z0+8,1.0,1.6,1.4,'green');
      itb('walnut',x1-1.6,x1-.2,0,.9,z0+4,z0+4.6,{col:1});itb('dark',x1-1.4,x1-.5,.9,1.25,z0+4.1,z0+4.5);glow('#ffcf8a',x1-.95,1.07,z0+4.51,.5,.18,0,1);
      for(let q=0;q<3;q++)pframe(paintingTex(q),x0+.04,2.0,z0+5+q*2.4,1.1,.8,Math.PI/2);ibox(x1-.06,x1-.02,2.1,2.5,z0+12,z0+12.4,'#f4f1ea');}
    if(i===1){const dr=new T.Mesh(new T.CylinderGeometry(.55,.55,1.1,22).rotateZ(Math.PI/2),new T.MeshStandardMaterial({color:lin('#b87333'),metalness:1,roughness:.25}));dr.position.set(x1-2.2,1.25,z0+4.6);scene.add(dr);(HANIM[id]=HANIM[id]||[]).push(['spinX',dr,1.4]);
      itb('black',x1-3.1,x1-1.3,0,.7,z0+4,z0+5.2,{col:1});cyl('copper',x1-2.2,1.8,2.6,z0+4.2,.25,.12,14);cyl('steel',x1-2.2,.7,.8,z0+5.6,.45,.45,20);for(let q=0;q<5;q++)sph('brass',x1-2.2+rnd(-.3,.3),.83,z0+5.6+rnd(-.3,.3),.05,.6);
      for(let q=0;q<6;q++){const bx=x0+2+q*1.8;cyl('black',bx,h-.9,h,z0+8,.008,.008,4);sph('brass',bx,h-.95,z0+8,.05);glow('#ffb35a',bx,h-1.06,z0+8,.001,.001,0,0);}
      itb('planks',x0+.3,x0+.9,0,.95,z0+4,z1-3,{col:1});for(let q=0;q<4;q++){glow('#9fd3ff',x0+.95,1.12,z0+5+q*1.6,.4,.26,Math.PI/2,.95);}
      for(let q=0;q<8;q++)ibox(x0+1.2,x0+1.6,0,.5+(q%3)*.05,z1-2.6-q*.0,z1-2.2,'#6b4a32');}
    if(i===2){for(const s of[-1,1]){const x=s<0?x0+.05:x1-.45;itb('walnut',Math.min(x,x+.4),Math.max(x,x+.4),0,2.6,z0+4,z1-2.5,{col:1});
        for(let y=.3;y<2.5;y+=.55)for(let z=z0+4.15;z<z1-2.7;z+=rnd(.06,.12)){const bw=rnd(.04,.09),bh=rnd(.28,.42);ibox(s<0?x0+.15:x1-.4,s<0?x0+.4:x1-.15,y,y+bh,z,z+bw,pick(['#7a1f2b','#1d3557','#2a9d8f','#e9c46a','#3d405b','#f4a261','#5a3e2b','#264653']));z+=bw;}}
      itb('rugB',cx-2,cx+2,0,.012,z1-4.4,z1-2,{ts:3});sofa(R,cx,z1-1.7,Math.PI,2.6,'velvetG');cyl('brass',cx+2.2,0,1.5,z1-1.6,.03,.03,8);cyl('offwhite',cx+2.2,1.45,1.7,z1-1.6,.22,.15,16);glow('#ffd59a',cx+2.2,1.55,z1-1.6,.001,.001,0,0);}
    if(i===3){hFan(id,cx,h-.35,z0+8);for(const[hx,hz]of[[x0+1.6,z1-3.4],[x1-1.6,z1-3.4]]){for(const dz of[-1.3,1.3])itb('planks',hx-.07,hx+.07,0,1.8,hz+dz-.07,hz+dz+.07,{col:1});
        const hm=new T.Mesh(new T.CylinderGeometry(.42,.42,2.4,16,1,true,Math.PI*.6,Math.PI*.8).rotateX(Math.PI/2),new T.MeshStandardMaterial({map:ITX.teal.map,side:T.DoubleSide,roughness:.9}));const g=new T.Group();g.position.set(hx,1.3,hz);hm.position.y=-.32;g.add(hm);scene.add(g);(HANIM[id]=HANIM[id]||[]).push(['sway',g,1.3,hx,.07]);
        R.seats.push({x:hx,z:hz,h:Math.PI/2,sofa:1,y:0});}
      itb('blue',x0+.05,x0+.1,1.2,2.6,z0+5,z0+10);pframe(makeTex(256,160,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#8ed1fc');gr.addColorStop(.55,'#d8f1ff');gr.addColorStop(.56,'#1e6fa8');gr.addColorStop(1,'#0b3d63');g.fillStyle=gr;g.fillRect(0,0,w,h);g.fillStyle='#fff6c2';g.beginPath();g.arc(w*.75,h*.3,16,0,6.283);g.fill();g.strokeStyle='#ffffff';g.lineWidth=2;for(let y=100;y<h;y+=14){g.beginPath();for(let x=0;x<=w;x+=8)g.lineTo(x,y+Math.sin(x*.08+y)*3);g.stroke();}},{repeat:false}),x0+.12,1.9,z0+7.5,4.6,1.3,Math.PI/2);
      itb('white',x1-.4,x1-.3,.3,2.4,z0+5,z0+5.6);for(const[px,pz]of[[x0+.7,z0+4.2],[x1-.7,z0+11]])plant(px,pz,1.4);}
    if(i===4){for(let q=0;q<26;q++){const t=q/25;glow(pick(['#ffd27a','#ffb35a','#fff1c1']),x0+.8+t*(W-1.6),h-.25-Math.abs(Math.sin(t*Math.PI*5))*.35,z0+7+Math.sin(t*9)*.6,.001,.001,0,0);sph('gold',x0+.8+t*(W-1.6),h-.25-Math.abs(Math.sin(t*Math.PI*5))*.35,z0+7+Math.sin(t*9)*.6,.035);}
      hFire(id,x0+2.5,z1,-1,true);
      const cat=(x,y,z,ry,c)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;const m=new T.MeshStandardMaterial({color:lin(c),roughness:.9});const b=new T.Mesh(new T.SphereGeometry(.17,14,10),m);b.scale.set(1,.7,1.5);b.position.y=.12;g.add(b);
        const hd=new T.Mesh(new T.SphereGeometry(.1,12,10),m);hd.position.set(0,.2,.2);g.add(hd);for(const s of[-1,1]){const e=new T.Mesh(new T.ConeGeometry(.035,.07,6),m);e.position.set(s*.05,.3,.21);g.add(e);}
        const tl=new T.Mesh(new T.CylinderGeometry(.025,.02,.32,6),m);tl.rotation.z=Math.PI/2;tl.position.set(.14,.06,-.18);g.add(tl);scene.add(g);(HANIM[id]=HANIM[id]||[]).push(['swayY',tl,2.2,x,.45]);};
      cat(x0+1.4,0,z0+10.3,.6,'#e08a3c');cat(cx+3.2,1.07,z0+2.6,-.4,'#2b2b2b');
      cyl('brass',x1-1.2,.9,1.0,z0+4.3,.22,.22,16);itb('walnut',x1-1.6,x1-.8,0,.9,z0+4,z0+4.6,{col:1});const hn=new T.ConeGeometry(.3,.6,16,1,true);hn.rotateX(-Math.PI/2.6);hn.translate(x1-1.2,1.35,z0+4.5);(ICY.brass||(ICY.brass=[])).push(hn);}
    for(let x=x0+2.5;x<x1-1;x+=4)for(let z=z0+2.5;z<z1-1;z+=4)IE.push([x,R.h-.04,z]);
    const wc=i===1?'#ffb35a':i===3?'#e8f4ff':'#ffd9a6';R.lights=[[cx,h-.3,z0+4,1,wc,13],[cx,h-.3,z1-4,1,wc,12]];});
  // the street side: tube-house doors around the city become the cafés
  const doors=GDOORS.filter(d=>d.room==='flat'&&Math.abs(d.x)<HALF-6&&Math.abs(d.z)<HALF-6&&(d.h===0||Math.abs(d.h-Math.PI)<.01));const used=[];SP.cafes=[];
  [[-260,-230],[230,-120],[-150,260],[250,240],[-20,-330]].forEach((tg,i)=>{let best=null,bd=1e9;for(const d of doors){if(used.includes(d)||used.some(u=>hyp(u.x-d.x,u.z-d.z)<120))continue;const dd=hyp(d.x-tg[0],d.z-tg[1]);if(dd<bd){bd=dd;best=d;}}if(!best)return;used.push(best);
    const C=CAFES[i],id='cafe'+(i+1),fx=Math.sin(best.h),fz=Math.cos(best.h),Fx=best.x-fx*1.3,Fz=best.z-fz*1.3,tx=Math.cos(best.h),tz=-Math.sin(best.h);
    best.room=id;best.txt=()=>L('Vào ','Enter ')+C.n;SP.cafes.push({n:C.n,x:best.x,z:best.z});
    sign(C.sn,Fx+fx*1.64,3.32,Fz+fz*1.64,best.h,3.8,.62,{fg:C.fg,bg:C.bg,size:58,w:768,h:124,font:'"Space Grotesk",Inter,system-ui,sans-serif'});
    sign('☕',Fx+fx*.06+tx*1.4,2.2,Fz+fz*.06+tz*1.4,best.h,.55,.55,{fg:C.fg,bg:C.bg,size:90,w:128,h:128});
    const parts=[],tc=pick(['#d62828','#2a6fdb','#2a9d8f']);for(const side of[-1,1]){const ax=Fx+fx*1.05+tx*side*2.2,az=Fz+fz*1.05+tz*side*2.2;
      parts.push({geo:new T.BoxGeometry(.6,.04,.6),pos:[ax,.25+.46,az],color:tc},{geo:new T.BoxGeometry(.5,.44,.5),pos:[ax,.25+.22,az],color:tc});
      for(const[a,b]of[[.55,0],[-.55,0],[0,-.52]])parts.push({geo:new T.CylinderGeometry(.15,.13,.3,12),pos:[ax+tx*a+fx*b,.25+.15,az+tz*a+fz*b],color:pick(['#d62828','#2a6fdb','#f2c200'])});
      addCol({t:'c',x:ax,z:az,r:.42});
      const H=extra(look(),ax+tx*.55*side,az+tz*.55*side,best.h+Math.PI/2*side*-1,true);H.root.position.y=.25;H.hips.position.y=.36;}
    const me=new T.Mesh(buildVC(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.55}));me.castShadow=Q.shadows;scene.add(me);});
  IY=SIY;IHL=SIHL;}

/* ===================== FAST FOOD: four fast-food chains in tube houses around the city =====================
   each one has a bright sign, an awning and a pole sign outside, its own interior (ff1..ff4, rooms at x 10400+60i),
   a counter with light-box menus, staff in uniform, order kiosks, booths and tables where you eat what you order */
{const SIY=IY,SIHL=IHL;IY=0;IHL=undefined;
  ITX.ffCheck={map:makeTex(ITS,ITS,(g,w,h)=>{const n=8,s=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){g.fillStyle=(i+j)%2?'#1b1d21':'#f4f4f2';g.fillRect(i*s,j*s,s,s);}grain(g,w,h,1400,.04);}),r:.22};
  ITX.ffTile={map:tileTex('#fbfbf8','#cfd4d8',4,4),r:.25};
  ITX.ceilT=ITX.ceilT||{c:'#f1f1ef',r:.95};
  const FF=[
    {n:L('Burger Bùng Nổ','Boom Burger'),sn:L('BURGER BÙNG NỔ','BOOM BURGER'),ic:'🍔',bg:'#d62828',fg:'#ffd23f',wall:'#f7d046',floor:'ffCheck',
      menu:[['Burger bò phô mai','Cheeseburger',45,8,'#c98b4a'],['Burger gà giòn','Crispy chicken burger',40,7,'#e9c46a'],['Khoai tây chiên','French fries',20,4,'#f2c200'],['Nước ngọt có ga','Soda',10,3,'#5a2e1a',1],['Combo Bùng Nổ','Boom combo',200,15,'#d62828',1]]},
    {n:L('Gà Giòn Nexus','Nexus Crispy Chicken'),sn:L('GÀ GIÒN NEXUS','NEXUS CRISPY CHICKEN'),ic:'🍗',bg:'#e85d04',fg:'#ffffff',wall:'#ffe8d1',floor:'ffTile',
      menu:[['Gà rán 2 miếng','2-piece fried chicken',50,9,'#c46a1c'],['Cánh gà cay','Spicy wings',35,7,'#b3202a'],['Cơm gà sốt','Chicken rice bowl',60,9,'#e9c46a'],['Trà đào','Peach tea',10,3,'#f4a261',1],['Xô gà gia đình','Family bucket',200,18,'#e85d04']]},
    {n:L('Pizza Mặt Trăng','Moon Pizza'),sn:L('PIZZA MẶT TRĂNG','MOON PIZZA'),ic:'🍕',bg:'#1d6b3a',fg:'#fff3d6',wall:'#f3e3c3',floor:'herring',
      menu:[['Pizza phô mai','Cheese pizza (slice)',35,6,'#f2c200'],['Pizza hải sản','Seafood pizza (slice)',45,8,'#e76f51'],['Mì Ý sốt bò','Spaghetti bolognese',55,9,'#b3202a'],['Nước chanh','Lemonade',10,3,'#f1faee',1],['Pizza cả bánh','Whole pizza',200,16,'#e9c46a']]},
    {n:L('Hotdog Tia Chớp','Lightning Hot Dog'),sn:L('HOTDOG TIA CHỚP','LIGHTNING HOT DOG'),ic:'🌭',bg:'#1d3557',fg:'#ffd23f',wall:'#d8e6f3',floor:'ffTile',
      menu:[['Hotdog cổ điển','Classic hot dog',35,6,'#c0392b'],['Hotdog phô mai','Cheese hot dog',40,7,'#f2c200'],['Xúc xích nướng','Grilled sausage',25,5,'#8a3a1a'],['Sữa lắc','Milkshake',15,4,'#f7c6d0',1],['Combo Tia Chớp','Lightning combo',200,14,'#1d3557',1]]}];
  const menuTex=(C)=>makeTex(768,360,(g,w,h)=>{g.fillStyle='#111214';g.fillRect(0,0,w,h);g.fillStyle=C.bg;g.fillRect(0,0,w,76);g.fillStyle=C.fg;g.textAlign='center';g.font='700 44px "Space Grotesk",Inter,sans-serif';g.fillText(C.ic+' '+C.sn,w/2,54);
    g.font='28px Inter,sans-serif';C.menu.forEach((m,k)=>{const y=124+k*50;g.textAlign='left';g.fillStyle='#ffffff';g.fillText(L(m[0],m[1]),40,y);g.textAlign='right';g.fillStyle=C.fg==='#ffffff'?'#ffd23f':C.fg;g.fillText('$'+m[3],w-40,y);g.fillStyle='rgba(255,255,255,.14)';g.fillRect(40,y+14,w-80,1);});},{repeat:false});
  const promoTex=(C,big,line)=>makeTex(360,360,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h*.42,10,w/2,h*.42,w*.7);gr.addColorStop(0,C.fg==='#ffffff'?'#ffb35a':C.fg);gr.addColorStop(1,C.bg);g.fillStyle=gr;g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';g.font='170px sans-serif';g.fillText(big,w/2,h*.42);
    g.fillStyle='#ffffff';g.font='700 34px "Space Grotesk",Inter,sans-serif';g.fillText(line,w/2,h*.86);},{repeat:false});
  const look=o=>Object.assign(randomLook('ped'),o||{});
  const anim=(id,a)=>(HANIM[id]=HANIM[id]||[]).push(a);
  const M=c=>new T.MeshStandardMaterial({color:lin(c),roughness:.6});
  FF.forEach((C,i)=>{const id='ff'+(i+1),cx=10400+i*60,W=16,D=16,h=3.6;
    ITX['ffw'+i]={map:plasterTex(C.wall),r:.8};ITX['ffb'+i]={c:C.bg,r:.45};ITX['fff'+i]={map:fabricTex(C.bg),r:.7};
    const R=room(id,cx,0,W,D,h,{wall:'ffw'+i,floor:C.floor,fts:i===2?1.4:2,wts:1.6,ceil:'plasterW',cts:1.4,skirt:'dark',wain:'ffb'+i,wainH:.9,rail:'steel'}),x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1;R.seats=[];R.cafe=C;
    SHOPS[id]={n:C.n,items:C.menu.map(m=>food(m[0],m[1],m[2],m[3],m[4],m[5]))};
    // counter across the back, steel top, registers, light-box menus, kitchen behind
    itb('ffb'+i,cx-5,cx+5,0,1.05,z0+3.4,z0+4.1,{col:1});itb('steel',cx-5.1,cx+5.1,1.05,1.1,z0+3.3,z0+4.2,{bot:1});
    for(const rx of[-3,0,3]){itb('black',cx+rx-.25,cx+rx+.25,1.1,1.2,z0+3.6,z0+3.95);itb('dark',cx+rx-.2,cx+rx+.2,1.2,1.48,z0+3.75,z0+3.8);glow('#8fd3ff',cx+rx,1.34,z0+3.81,.36,.22,0,1);}
    for(const tx of[-1.5,1.5]){itb('red',cx+tx-.22,cx+tx+.22,1.1,1.13,z0+3.95,z0+4.15);sph('gold',cx+tx-.06,1.17,z0+4.05,.07,.6);itb('white',cx+tx+.02,cx+tx+.16,1.13,1.25,z0+4.0,z0+4.1);}
    glow(menuTex(C),cx,h-1.0,z0+.06,4.2,1.97,0,1);
    glow(promoTex(C,C.ic,L('Ngon nhanh!','Fast & tasty!')),cx-4.6,h-1.0,z0+.06,1.7,1.7,0,1);
    glow(promoTex(C,'🥤',L('Combo · $'+C.menu[4][3],'Combo · $'+C.menu[4][3])),cx+4.6,h-1.0,z0+.06,1.7,1.7,0,1);
    // kitchen line: fryer, grill, drinks fountain, heat-lamp shelf with wrapped food
    itb('steel',x0+.5,x1-.5,0,.95,z0+.4,z0+1.3,{col:1});
    itb('black',cx-4.6,cx-3.2,.95,1.0,z0+.5,z0+1.2);for(const bx of[-4.25,-3.55]){itb('steel',cx+bx-.25,cx+bx+.25,1.0,1.18,z0+.6,z0+1.1);itb('black',cx+bx-.03,cx+bx+.03,1.18,1.4,z0+1.05,z0+1.1);}
    itb('dark',cx-2.6,cx-.6,.95,1.0,z0+.5,z0+1.2);for(let q=0;q<4;q++)cyl('ffb'+i,cx-2.35+q*.45,1.0,1.04,z0+.85,.14,.14,14);
    itb('steel',cx+.4,cx+2.2,.95,1.75,z0+.45,z0+.95);for(let q=0;q<4;q++){itb(['red','ffb'+i,'green','gold'][q],cx+.6+q*.42,cx+.9+q*.42,1.3,1.6,z0+.95,z0+.98);cyl('black',cx+.75+q*.42,1.18,1.3,z0+1.05,.03,.03,6);}
    itb('steel',cx+2.8,cx+4.8,1.4,1.44,z0+.5,z0+1.2);for(let q=0;q<8;q++)ibox(cx+2.9+q*.23,cx+3.08+q*.23,1.44,1.54,z0+.65+(q%2)*.25,z0+.85+(q%2)*.25,q%2?C.fg:C.bg);glow('#ff9a3c',cx+3.8,1.9,z0+.85,1.8,.05,0,1.4);
    extra(look({shirt:C.bg,jacket:null,cap:C.bg,skirt:false}),cx-3,z0+2.9,0);extra(look({shirt:C.bg,jacket:null,cap:C.bg,skirt:false}),cx+3,z0+2.9,0);extra(look({shirt:C.bg,jacket:null,cap:C.bg,skirt:false}),cx-1.6,z0+1.8,Math.PI);
    act(R,cx,z0+4.9,2.6,()=>P.tray?L('Bạn đang cầm khay · tới ghế trống để ngồi ăn','You are holding a tray · walk to a free seat'):L('Gọi món ở ','Order at ')+C.n,()=>{if(!P.tray)openShop(id);});
    // self-order kiosks by the door
    for(const kx of[x0+1.2,x1-1.2]){itb('black',kx-.3,kx+.3,0,1.7,z1-3.2,z1-2.9,{col:1});glow(promoTex(C,C.ic,L('Chạm để gọi','Tap to order')),kx,1.25,z1-2.89,.48,.6,0,1);
      act(R,kx,z1-2.4,1.1,()=>P.tray?L('Bạn đang cầm khay · tới ghế trống','You are holding a tray · find a seat'):L('Máy gọi món ','Order kiosk · ')+C.n,()=>{if(!P.tray)openShop(id);});}
    // booths along both side walls, small tables in between
    for(const s of[-1,1]){const bx=s<0?x0+.5:x1-.5,hh=s<0?Math.PI/2:-Math.PI/2;
      for(const bz of[z0+6.2,z0+9.4]){sofa(R,bx,bz-1.05,hh,1.6,'fff'+i);sofa(R,bx,bz+1.05,hh,1.6,'fff'+i);
        itb('ffb'+i,s<0?x0+.15:x1-1.35,s<0?x0+1.35:x1-.15,.72,.76,bz-.35,bz+.35,{col:1});itb('dark',s<0?x0+.7:x1-.8,s<0?x0+.8:x1-.7,0,.72,bz-.05,bz+.05);
        cyl('white',bx-s*.1,.76,.9,bz,.05,.04,10);}}
    // free-standing tables in the middle
    let k=0;for(const tz of[z0+6.6,z0+9.8])for(const tx of[cx-2.2,cx+2.2]){itb('ffb'+i,tx-.55,tx+.55,.74,.78,tz-.45,tz+.45,{col:1});itb('steel',tx-.04,tx+.04,0,.74,tz-.04,tz+.04);
      const t1=k%2===0,t2=k===3;chair(R,tx,tz-.8,0,'ffb'+i,t1);chair(R,tx,tz+.8,Math.PI,'ffb'+i,t2);if(t1)extra(look(),tx,tz-.8,0,true);if(t2)extra(look(),tx,tz+.8,Math.PI,true);
      ibox(tx-.18,tx+.18,.78,.8,tz-.12,tz+.12,'#c9a227');k++;}
    // a couple of regulars in the booths
    extra(look(),x0+.55,z0+6.2-1.05,Math.PI/2,true);extra(look(),x1-.55,z0+9.4+1.05,-Math.PI/2,true);
    // bin with tray shelf, plants
    itb('ffb'+i,x1-1.2,x1-.4,0,1.0,z1-1.4,z1-.7,{col:1});itb('steel',x1-1.25,x1-.35,1.0,1.04,z1-1.45,z1-.65);glow(textTex(L('CẢM ƠN','THANK YOU'),{fg:'#ffffff',size:44,w:256,h:64}),x1-.8,.6,z1-1.41,.7,.18,Math.PI,1);
    plant(x0+.7,z1-.8,1.1);
    // each chain's signature piece
    if(i===0){const g=new T.Group();g.position.set(cx+4.3,1.55,z0+3.75);const add=(geo,c,y)=>{const m=new T.Mesh(geo,M(c));m.position.y=y;g.add(m);};
      add(new T.CylinderGeometry(.42,.4,.14,24),'#d9a441',0);add(new T.CylinderGeometry(.45,.45,.12,24),'#5a2e1a',.13);add(new T.BoxGeometry(.78,.03,.78),'#f2c200',.2);add(new T.CylinderGeometry(.47,.47,.04,24),'#5fbf3a',.24);
      const tp=new T.Mesh(new T.SphereGeometry(.44,24,12,0,Math.PI*2,0,Math.PI/2),M('#e0a84e'));tp.scale.y=.6;tp.position.y=.26;g.add(tp);scene.add(g);anim(id,['spin',g,.9]);
      cyl('steel',cx+4.3,1.1,1.5,z0+3.75,.025,.025,6);}
    if(i===1){const g=new T.Group();g.position.set(cx+4.3,1.5,z0+3.75);const b=new T.Mesh(new T.CylinderGeometry(.42,.32,.6,20,1,true),new T.MeshStandardMaterial({map:makeTex(256,64,(c,w,hh)=>{for(let q=0;q<8;q++){c.fillStyle=q%2?'#ffffff':'#e85d04';c.fillRect(q*w/8,0,w/8,hh);}},{repeat:true}),side:T.DoubleSide,roughness:.6}));g.add(b);
      for(let q=0;q<6;q++){const a=q/6*6.283,d=new T.Mesh(new T.SphereGeometry(.13,10,8),M('#c46a1c'));d.scale.set(1,1.4,1);d.position.set(Math.cos(a)*.22,.36,Math.sin(a)*.22);g.add(d);}scene.add(g);anim(id,['spin',g,.8]);
      cyl('steel',cx+4.3,1.1,1.25,z0+3.75,.025,.025,6);}
    if(i===2){sph('red',x1-2.2,.95,z0+1.9,1.05,.75);itb('steel',x1-3.4,x1-1.0,0,.95,z0+.9,z0+2.9,{col:1});glow('#ff7b1c',x1-2.2,1.25,z0+2.98,.8,.4,0,1.6);
      const fl=[];for(let q=0;q<3;q++){const m=new T.Mesh(new T.ConeGeometry(.12,.35,8),new T.MeshBasicMaterial({color:lin('#ffb347'),toneMapped:false}));m.position.set(x1-2.5+q*.3,1.18,z0+2.7);scene.add(m);fl.push(m);}anim(id,['fire',fl]);
      for(let q=0;q<5;q++)pframe(paintingTex(q),x0+.04,2.1,z0+4.8+q*2,1.0,.75,Math.PI/2);}
    if(i===3){itb('steel',cx-4.8,cx-3.2,1.1,1.2,z1-12.2+0,z1-12.2+.5);for(let q=0;q<6;q++){const r=new T.Group();r.position.set(cx-4.7+q*.28,1.26,z1-11.95);const s=new T.Mesh(new T.CylinderGeometry(.045,.045,.5,10),M('#a63a1a'));s.rotation.x=Math.PI/2;r.add(s);scene.add(r);anim(id,['spinX',r,3+q*.2]);}
      for(let q=0;q<10;q++){const t=q/9;glow(q%2?'#ffd23f':'#4dabf7',x0+1+t*(W-2),h-.2,z0+11,.001,.001,0,0);sph('gold',x0+1+t*(W-2),h-.22,z0+11,.04);}}
    for(let x=x0+2.5;x<x1-1;x+=3.5)for(let z=z0+2.5;z<z1-1;z+=3.5)IE.push([x,R.h-.04,z]);
    R.lights=[[cx,h-.3,z0+4,1.3,'#fff4e0',15],[cx,h-.3,z1-4,1.3,'#fff4e0',14]];R.bright=true;});
  // the street side: tube-house doors around the city become the fast-food shops
  const doors=GDOORS.filter(d=>d.room==='flat'&&Math.abs(d.x)<HALF-6&&Math.abs(d.z)<HALF-6&&(d.h===0||Math.abs(d.h-Math.PI)<.01));const used=[];SP.fastfood=[];
  const far=(d,r)=>!(SP.cafes||[]).some(c=>hyp(c.x-d.x,c.z-d.z)<r)&&!used.some(u=>hyp(u.x-d.x,u.z-d.z)<r*1.5);
  [[110,-250],[-300,60],[60,170],[320,30]].forEach((tg,i)=>{let best=null,bd=1e9;for(const d of doors){if(used.includes(d)||!far(d,70))continue;const dd=hyp(d.x-tg[0],d.z-tg[1]);if(dd<bd){bd=dd;best=d;}}if(!best)return;used.push(best);
    const C=FF[i],id='ff'+(i+1),fx=Math.sin(best.h),fz=Math.cos(best.h),Fx=best.x-fx*1.3,Fz=best.z-fz*1.3,tx=Math.cos(best.h),tz=-Math.sin(best.h);
    best.room=id;best.txt=()=>L('Vào ','Enter ')+C.n;SP.fastfood.push({n:C.n,ic:C.ic,x:best.x,z:best.z});
    sign(C.sn,Fx+fx*1.64,3.32,Fz+fz*1.64,best.h,4.2,.68,{fg:C.fg,bg:C.bg,size:58,w:820,h:132,font:'"Space Grotesk",Inter,system-ui,sans-serif',glow:C.fg});
    sign(C.ic,Fx+fx*.06+tx*1.4,2.2,Fz+fz*.06+tz*1.4,best.h,.6,.6,{fg:C.fg,bg:C.bg,size:96,w:128,h:128});
    const parts=[];
    // striped awning over the door
    for(let q=0;q<8;q++){const a=(q-3.5)*.55;parts.push({geo:new T.BoxGeometry(.55,.14,1.3).rotateZ(0).rotateX(-.25).rotateY(best.h),pos:[Fx+fx*2.25+tx*a,2.78,Fz+fz*2.25+tz*a],color:q%2?C.bg:'#ffffff'});}
    // pole sign at the kerb with the chain's icon
    const px=Fx+fx*4.2+tx*2.6,pz=Fz+fz*4.2+tz*2.6;parts.push({geo:new T.CylinderGeometry(.09,.11,5.2,10),pos:[px,2.6,pz],color:'#9aa3ad'});addCol({t:'c',x:px,z:pz,r:.15});
    sign(C.ic,px+fx*.02,5.6,pz+fz*.02,best.h,1.3,1.3,{fg:C.fg,bg:C.bg,size:96,w:128,h:128});sign(C.ic,px-fx*.02,5.6,pz-fz*.02,best.h+Math.PI,1.3,1.3,{fg:C.fg,bg:C.bg,size:96,w:128,h:128});
    // two outdoor tables with umbrellas
    for(const side of[-1,1]){const ax=Fx+fx*1.4+tx*side*2.6,az=Fz+fz*1.4+tz*side*2.6;
      parts.push({geo:new T.CylinderGeometry(.4,.4,.04,16),pos:[ax,.75,az],color:'#f4f4f2'},{geo:new T.CylinderGeometry(.04,.04,2.3,8),pos:[ax,1.15,az],color:'#9aa3ad'},{geo:new T.ConeGeometry(1.1,.45,8),pos:[ax,2.3,az],color:C.bg});
      addCol({t:'c',x:ax,z:az,r:.45});const sx=ax+tx*.75*side,sz=az+tz*.75*side;parts.push({geo:new T.BoxGeometry(.42,.45,.42),pos:[sx,.225,sz],color:C.bg});extra(look(),sx,sz,best.h+Math.PI/2*side*-1,true);}
    const me=new T.Mesh(buildVC(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.55}));me.castShadow=Q.shadows;scene.add(me);});
  IY=SIY;IHL=SIHL;}

for(const C of COURTS)buildParkCourts(C);
/* ===================== YACHT CABINS: five interiors, from a speedboat cuddy to the Nexus Royale with its own open-air sun deck ===================== */
const YVIEW=makeTex(512,256,(g,w,h)=>{const sk=g.createLinearGradient(0,0,0,h*.56);sk.addColorStop(0,'#4f9fe6');sk.addColorStop(1,'#dff1fa');g.fillStyle=sk;g.fillRect(0,0,w,h*.56);
  for(let k=0;k<6;k++){g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.ellipse(rnd(0,w),rnd(12,80),rnd(30,80),rnd(6,13),0,0,6.28);g.fill();}
  g.fillStyle='#5f8a72';g.beginPath();g.ellipse(w*.72,h*.56,70,12,0,Math.PI,0);g.fill();g.fillStyle='#7aa58a';g.beginPath();g.ellipse(w*.2,h*.56,40,6,0,Math.PI,0);g.fill();
  const se=g.createLinearGradient(0,h*.56,0,h);se.addColorStop(0,'#3b93bf');se.addColorStop(1,'#0c4a72');g.fillStyle=se;g.fillRect(0,h*.56,w,h*.44);
  for(let k=0;k<420;k++){const y=h*.56+Math.pow(Math.random(),1.6)*h*.44;g.fillStyle=`rgba(255,255,255,${.15+Math.random()*.4})`;g.fillRect(Math.random()*w,y,2+Math.random()*6*(y/h),1);}},{repeat:false});
const YROOM={},YCX=11600;
function ywin(R,side,a,y0,w,h){const x=side==='w'?R.x0:R.x1,s=side==='w'?1:-1,ry=side==='w'?Math.PI/2:-Math.PI/2,xa=Math.min(x,x+s*.08),xb=Math.max(x,x+s*.08);glow(YVIEW,x+s*.03,y0+h/2,a,w,h,ry,.95);
  itb('chrome',xa,xb,y0-.06,y0,a-w/2-.06,a+w/2+.06);itb('chrome',xa,xb,y0+h,y0+h+.06,a-w/2-.06,a+w/2+.06);itb('chrome',xa,xb,y0,y0+h,a-w/2-.06,a-w/2);itb('chrome',xa,xb,y0,y0+h,a+w/2,a+w/2+.06);}
function ywinZ(z,s,a,y0,w,h){const za=Math.min(z,z+s*.08),zb=Math.max(z,z+s*.08);glow(YVIEW,a,y0+h/2,z+s*.03,w,h,s>0?0:Math.PI,.95);
  itb('chrome',a-w/2-.06,a+w/2+.06,y0-.06,y0,za,zb);itb('chrome',a-w/2-.06,a+w/2+.06,y0+h,y0+h+.06,za,zb);itb('chrome',a-w/2-.06,a-w/2,y0,y0+h,za,zb);itb('chrome',a+w/2,a+w/2+.06,y0,y0+h,za,zb);}
function yport(R,side,a,y){const x=side==='w'?R.x0:R.x1,s=side==='w'?1:-1;glow(YVIEW,x+s*.03,y,a,.42,.42,side==='w'?Math.PI/2:-Math.PI/2,.95);cyl('chrome',x+s*.02,y-.0,y,a,.26,.26,20,'x');}
function ydrink(R,x,z,hp,txt){act(R,x,z,1.4,()=>txt,()=>{heal(hp);sfx('door');showPrompt('🍹 +'+hp,1.2);});}
function yshower(R,x,z){act(R,x,z,1.1,()=>L('Tắm · sảng khoái (+25 máu)','Shower · freshen up (+25 HP)'),()=>{heal(25);showPrompt(L('🚿 +25 máu','🚿 +25 HP'),1.2);});}
/* 1 · Silverwave: a cuddy cabin with a V-berth, a mini galley and portholes */
{const R=room('yt1',YCX,0,5.4,4.6,2.15,{wall:'cab',floor:'oak',fts:1.4,ceil:'plasterW',skirt:'walnut'});R.seats=[];YROOM.y1=R;const x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,cx=YCX;
  HK.bed(R,cx,z0,1,1.6,'teal',1);itb('walnut',x0,x0+.65,0,.9,z1-2.9,z1-1.3,{col:1});itb('marbleTop',x0,x0+.7,.9,.95,z1-2.95,z1-1.25);cyl('steel',x0+.35,.95,.97,z1-2.2,.16,.16,14);cyl('chrome',x0+.12,.95,1.2,z1-2.2,.02,.02,8);
  itb('steel',x1-.7,x1,0,.85,z1-2.5,z1-1.8,{col:1});ydrink(R,x1-1.2,z1-2.15,30,L('Tủ lạnh mini · nước ngọt (+30 máu)','Mini fridge · cold drink (+30 HP)'));
  for(const a of[z0+1.2,z0+2.8]){yport(R,'w',a,1.5);yport(R,'e',a,1.5);}itb('rugB',cx-1,cx+1,0,.012,z1-2.6,z1-1.2,{ts:2});
  for(const p of[[cx,z0+2.2]])IE.push([p[0],R.h-.04,p[1]]);R.lights=[[cx,1.9,z0+1.8,.9,'#ffe6c4',8],[cx,1.9,z1-1.5,.8,'#fff0d8',7]];}
/* 2 · Seagull: double cabin, dinette, galley, TV, shower */
{const cx=YCX+140,R=room('yt2',cx,0,8.2,5.8,2.3,{wall:'cab',floor:'oak',fts:1.6,ceil:'plasterW',crown:'white',skirt:'walnut'});R.seats=[];YROOM.y2=R;const x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1;
  HK.bed(R,x0+1.7,z0,1,1.6,'blanket');HK.tv(R,x1-1.7,z0,1,1.1);sofa(R,x1-.55,z1-2.5,-Math.PI/2,2.2,'teal');rtable(x1-1.5,z1-2.5,.45,'oak');
  itb('walnut',x0,x0+.65,0,.9,z1-3.2,z1-1.2,{col:1});itb('marbleTop',x0,x0+.7,.9,.95,z1-3.25,z1-1.15);cyl('steel',x0+.35,.95,.97,z1-2.6,.17,.17,14);for(let k=0;k<2;k++)cyl('black',x0+.35,.95,.97,z1-1.6-k*.0,.12,.12,14);
  itb('steel',x0,x0+.7,0,1.7,z1-3.95,z1-3.25,{col:1});ydrink(R,x0+1.2,z1-3.6,35,L('Tủ lạnh · ăn nhẹ (+35 máu)','Fridge · grab a snack (+35 HP)'));
  itb('white',cx-.2,cx+.9,0,2.0,z0+.05,z0+.15);glow('#bfe6ff',cx+.35,1.1,z0+.16,.9,1.6,0,.35);yshower(R,cx+.35,z0+.9);
  ywin(R,'w',z0+2.6,1.1,1.8,.55);ywin(R,'e',z0+1.5,1.1,1.6,.55);ywin(R,'e',z1-2.5,1.15,1.6,.55);itb('rugB',x1-2.6,x1-.9,0,.012,z1-3.5,z1-1.5,{ts:2});
  IE.push([x0+1.7,R.h-.04,z0+1.6],[x1-2,R.h-.04,z1-2.4]);R.lights=[[x0+1.8,2,z0+1.8,.9,'#ffe6c4',9],[x1-2,2,z1-2.4,.9,'#fff0d8',9]];}
/* 3 · Pearl: salon with a leather sofa, island galley, master bed, wine fridge */
{const cx=YCX+280,R=room('yt3',cx,0,11,6.6,2.4,{wall:'cab',floor:'herring',fts:3,ceil:'plasterW',crown:'white',skirt:'white'});R.seats=[];YROOM.y3=R;const x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1;
  HK.bed(R,x0+2.2,z0,1,1.8,'blanket');HK.ward(R,x0+.9,z1,-1,1.3);HK.tv(R,x1-2.2,z0,1,1.4);sofa(R,x1-.55,.4,-Math.PI/2,2.8,'leather');sofa(R,x1-2.2,z1-.6,Math.PI,2,'leather');rtable(x1-1.8,.4,.5,'marbleTop');
  HK.island(cx-2.6,z1-2.4,1.8);itb('cab',cx-1.4,cx+1,0,.9,z0+.05,z0+.65,{col:1});itb('marbleTop',cx-1.45,cx+1.05,.9,.95,z0,z0+.7);itb('dark',cx+1.1,cx+1.7,0,1.4,z0+.05,z0+.6,{col:1});glow('#ffcf8a',cx+1.4,.8,z0+.61,.45,1,0,.6);
  ydrink(R,cx+1.4,z0+1.2,40,L('Tủ rượu vang · một ly (+40 máu)','Wine fridge · a glass (+40 HP)'));
  for(const s of['w','e'])ywin(R,s,s==='w'?-.6:-1.2,1.05,3.2,.7);ywinZ(z0,1,x1-4.3,1.2,1.4,.7);HK.rug(x1-3.2,x1-.9,-.9,1.7,'rug');plant(x1-.5,z0+.5,.8);
  IE.push([x0+2.2,R.h-.04,z0+1.8],[cx,R.h-.04,z1-2.4],[x1-2,R.h-.04,0]);R.lights=[[x0+2.2,2.1,z0+1.8,.95,'#ffe6c4',10],[cx,2.1,z1-2.4,.95,'#fff0d8',10],[x1-2,2.1,0,.95,'#ffe6c4',10]];}
/* 4 · Sunset: master suite behind a wall, salon with TV, dining for six, galley, aquarium, bathtub */
{const cx=YCX+440,R=room('yt4',cx,0,15,8.4,2.6,{wall:'luxWall',wts:3.2,floor:'herring',fts:3,ceil:'ceilT',crown:'white',skirt:'white'});R.seats=[];YROOM.y4=R;const x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,pz=z0+3.6;
  wallZ('luxWall',pz,x0,x1,R.h,cx-3.2,cx-1.8);
  HK.bed(R,cx+1.5,z0,1,2,'velvetR');HK.ward(R,x0+1.2,pz,-1,1.6);HK.bath(R,x1-2.2,z0,1,true);HK.art(cx+1.5,1.75,z0+.03,0,4,1.4);ywin(R,'w',z0+1.5,1.1,2,.8);ywin(R,'e',z0+2.8,1.2,1.2,.6);
  HK.tv(R,cx+3.2,pz+.08,1,1.8);sofa(R,cx+3.2,pz+3.2,Math.PI,2.8,'velvetG');sofa(R,x1-.55,pz+2,-Math.PI/2,2,'velvetG');rtable(cx+3.2,pz+1.9,.5,'marbleTop');HK.rug(cx+1.3,cx+5.1,pz+1,pz+2.8,'rug');
  HK.table(R,x0+3.2,pz+2.3,6,'walnut');HK.chand(x0+3.2,pz+2.3,2.55);hAqua('yt4',cx-.2,pz+.08,1,1.8);
  itb('cab',x0+.05,x0+.7,0,.9,pz+.4,z1-1,{col:1});itb('marbleTop',x0,x0+.75,.9,.95,pz+.35,z1-.95);cyl('steel',x0+.4,.95,.97,pz+1.6,.18,.18,14);ydrink(R,x0+1.3,z1-1.6,45,L('Bếp · ăn tối (+45 máu)','Galley · dinner (+45 HP)'));
  ywin(R,'w',pz+2.4,1.1,1.6,.8);ywin(R,'e',pz+2.4,1.1,2.4,.8);plant(x1-.5,z1-.6,1);
  IE.push([cx+1.5,R.h-.04,z0+1.8],[cx+3.2,R.h-.04,pz+2],[x0+3.2,R.h-.04,pz+2.3]);R.lights=[[cx+1.5,2.3,z0+1.8,1,'#ffe0b8',11],[cx+3.2,2.3,pz+2,1.05,'#fff0d8',12],[x0+3.2,2.3,pz+2.3,1,'#ffd9a6',11]];}
/* 5 · Nexus Royale: grand salon, piano, bar, dining for ten, aquarium, master suite with bathtub and safe, gym, glass doors to the sun deck */
const YDECK={cx:13000,w:40,d:20};
{const cx=YCX+640,R=room('yt5',cx,0,30,14,3.4,{wall:'luxWall',wts:3.4,floor:'luxFloor',fts:2.6,ceil:'ceilT',crown:'white',skirt:'white'});R.seats=[];YROOM.y5=R;const x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,A=HANIM.yt5=HANIM.yt5||[];
  const sx=x0+8.5,gx=x1-6.5;wallX('luxWall',sx,z0,z1,R.h,-.2,1.6);wallX('luxWall',gx,z0,z1,R.h,-.2,1.6);
  // master suite
  HK.bed(R,x0+4.3,z0,1,2.3,'velvetR');HK.ward(R,x0+1.4,z1,-1,1.8);HK.safe(R,x0+3.2,z1,-1);HK.bath(R,sx-2.3,z1,-1,true);
  HK.art(x0+4.3,2.2,z0+.03,0,6,1.6);ywin(R,'w',-3.4,1.1,3,1.2);ywin(R,'w',3.6,1.1,2,1.2);HK.rug(x0+2.6,x0+6,z0+2.8,z0+5.4,'carpet');HK.chand(x0+4.3,-1.5,R.h-.05);
  // grand salon (between the suite wall sx and the gym wall gx)
  sofa(R,cx-2,z0+1.3,0,3,'velvetG');sofa(R,cx-2,z0+4.6,Math.PI,3,'velvetG');rtable(cx-2,z0+2.95,.6,'marbleTop');HK.rug(cx-4.2,cx+.2,z0+.6,z0+5.3,'carpet');
  HK.tv(R,cx+4.6,z0,1,2.4);sofa(R,cx+4.6,z0+3.6,Math.PI,3.2,'velvetG');hAqua('yt5',cx-4.6,z0,1,2.4);
  HK.piano(R,cx-4,z1,-1,true);HK.bar(R,cx+5,z1,-1,3.4);HK.table(R,cx+.5,1.1,10,'walnut');
  HK.chand(cx-2,z0+3,R.h-.05);HK.chand(cx+.5,1.1,R.h-.05);HK.chand(cx+4.6,z0+2.4,R.h-.05);
  ywinZ(z0,1,cx+1.3,1.1,1.6,1.5);ywinZ(z0,1,gx-1.6,1.1,1.6,1.5);ywinZ(z1,-1,cx-2.25,1.1,1.4,1.3);ywinZ(z1,-1,gx-.9,1.1,1.1,1.3);
  plant(sx+.6,z0+1.1,1.2);plant(gx-.6,z1-.6,1.2);plant(sx+.6,z1-.6,1.2);HK.art(cx-2,2.1,z0+.03,0,2,1.4);
  glow('#a9dcf5',cx,1.4,z1-.03,2.7,2.7,Math.PI,.35);
  act(R,gx-.9,2.6,1.5,()=>P.ytour?L('Rời du thuyền · về bến','Leave the yacht · back to the dock'):L('Lên buồng lái','Up to the helm'),()=>yachtRoomExit());
  // gym and spa at the bow end
  HK.gym(R,x1-3.2,z0+2.4);ywin(R,'e',-3,1.1,3.2,1.4);ywin(R,'e',3.4,1.1,2.4,1.4);
  {const hx=x1-2.6,hz=z1-2.6;cyl('marble',hx,0,.6,hz,1.4,1.45,28);const tm=new T.MeshStandardMaterial({map:waterTexAnim(),emissive:lin('#0d5f8a'),emissiveIntensity:.4,transparent:true,opacity:.9});const tw=new T.Mesh(new T.CircleGeometry(1.25,28).rotateX(-Math.PI/2),tm);tw.position.set(hx,.57,hz);scene.add(tw);A.push(['uv',tm.map,.09]);
    const bb=pointsFx(36,'#ffffff',.06),ph=[];for(let i=0;i<36;i++)ph.push({a:Math.random()*6.283,r:Math.random()*1.1,t:Math.random()});A.push(['bub',bb,ph,hx,.57,hz,1.1]);addCol({t:'c',x:hx,z:hz,r:1.45});
    act(R,hx-1.9,hz,1.5,()=>L('Bể sục spa · thư giãn (hồi đầy máu)','Spa tub · relax (full health)'),()=>{P.hp=maxHp();showPrompt('♨️',1);});}
  for(let x=sx+2;x<gx-1;x+=4)for(const z of[-4,0,4])IE.push([x,R.h-.04,z]);IE.push([x0+4.3,R.h-.04,-3],[x0+4.3,R.h-.04,2],[x1-3.2,R.h-.04,-2]);
  R.doorTo={txt:()=>L('Ra boong sau · hồ bơi, jacuzzi, quầy bar, DJ','Out to the sun deck · pool, hot tub, bar, DJ'),fn:()=>roomHop('yt5d',YDECK.cx,YDECK.d/2-2.2,Math.PI)};
  R.lights=[[cx-2,3.1,z0+3,1.25,'#ffe2b8',15],[cx+2.5,3.1,1,1.2,'#fff0d8',15],[x0+4.3,3,-.5,1.05,'#ffd9a6',12]];R.bright=true;}
/* the open-air sun deck: rails all round, the open sea beyond, pool, hot tub, loungers, bar, DJ booth, swim platform with jet skis */
{const cx=YDECK.cx,R=room('yt5d',cx,0,YDECK.w,YDECK.d,1.15,{wall:'white',floor:'oak',fts:1.1,noCeil:true,skirt:'white'});R.open=true;R.seats=[];HGROUND.yt5d=()=>0;YROOM.deck=R;const x0=R.x0,x1=R.x1,z0=R.z0,z1=R.z1,A=HANIM.yt5d=HANIM.yt5d||[];
  R.doorTo={txt:()=>L('Vào lại phòng khách du thuyền','Back into the salon'),fn:()=>roomHop('yt5',YCX+640,YROOM.y5.z1-2.2,Math.PI)};
  const sea=new T.Mesh(new T.PlaneGeometry(1400,1400).rotateX(-Math.PI/2),water.material);sea.position.set(cx,-2.6,0);scene.add(sea);
  itb('white',x0-.3,x1+.3,-2.6,-.2,z0-.3,z1+.3,{ts:3});itb('blue',x0-.32,x1+.32,-1.1,-.85,z0-.32,z1+.32,{ts:3});itb('gold',x0-.33,x1+.33,-.55,-.5,z0-.33,z1+.33,{ts:3});
  itb('white',x0-1,cx-1.45,0,8.2,z1+.05,z1+.45,{ts:3});itb('white',cx+1.45,x1+1,0,8.2,z1+.05,z1+.45,{ts:3});itb('white',cx-1.45,cx+1.45,2.8,8.2,z1+.05,z1+.45,{ts:3});glow('#a9dcf5',cx,1.4,z1+.04,2.8,2.8,Math.PI,.45);for(const y of[2.1,5.4])glow('#1a2733',cx,y+.8,z1-.02,YDECK.w-4,1.5,Math.PI,1);itb('white',x0,x1,3.7,3.95,z1-5,z1,{bot:1});for(const x of[x0+1,cx-8,cx+8,x1-1])cyl('chrome',x,0,3.7,z1-4.8,.07,.07,10);
  itb('white',x0,x1,7.2,7.45,z1-3,z1+.4,{bot:1});cyl('white',cx+12,8.2,11.5,z1-.5,.12,.08,10);sph('white',cx+12,10.4,z1-.5,.55);cyl('dark',cx+6,8.2,9,z1-.6,.4,.4,12);
  {const px0=cx-7,px1=cx+5,pz0=z0+3,pz1=z0+9;HK.pool(R,px0,px1,pz0,pz1);const wm=new T.MeshStandardMaterial({map:waterTexAnim(),emissive:lin('#0d5f8a'),emissiveIntensity:.3,roughness:.04,metalness:.1,transparent:true,opacity:.8});wm.map.repeat.set(3,2);
    const wp=new T.Mesh(new T.PlaneGeometry(px1-px0,pz1-pz0).rotateX(-Math.PI/2),wm);wp.position.set((px0+px1)/2,.07,(pz0+pz1)/2);scene.add(wp);A.push(['uv',wm.map,.03]);}
  {const hx=cx+11,hz=z0+5;cyl('white',hx,0,.75,hz,2,2.05,32);const tm=new T.MeshStandardMaterial({map:waterTexAnim(),emissive:lin('#0d5f8a'),emissiveIntensity:.4,transparent:true,opacity:.9});const tw=new T.Mesh(new T.CircleGeometry(1.8,32).rotateX(-Math.PI/2),tm);tw.position.set(hx,.72,hz);scene.add(tw);A.push(['uv',tm.map,.09]);
    const bb=pointsFx(50,'#ffffff',.07),ph=[];for(let i=0;i<50;i++)ph.push({a:Math.random()*6.283,r:Math.random()*1.7,t:Math.random()});A.push(['bub',bb,ph,hx,.72,hz,1.7]);addCol({t:'c',x:hx,z:hz,r:2.05});
    act(R,hx-2.7,hz,1.6,()=>L('Jacuzzi trên boong · ngắm biển (hồi đầy máu)','Deck hot tub · sea view (full health)'),()=>{P.hp=maxHp();showPrompt('♨️',1);});}
  for(let i=0;i<6;i++){const lx=x0+2+i*1.3;itb('white',lx-.4,lx+.4,0,.35,z0+1,z0+2.9,{col:1});itb('white',lx-.4,lx+.4,.35,.75,z0+.95,z0+1.25);itb('teal',lx-.35,lx+.35,.36,.4,z0+1.25,z0+2.85);}
  for(const ux of[x0+4,x0+8]){cyl('chrome',ux,0,2.4,z0+4.2,.04,.04,8);cyl('teal',ux,2.2,2.6,z0+4.2,.02,1.5,12);}
  {const bx=x1-5,bz=z1-7;itb('walnut',bx-2.5,bx+2.5,0,1.1,bz,bz+.7,{col:1});itb('marbleTop',bx-2.6,bx+2.6,1.1,1.15,bz-.05,bz+.75);for(let i=0;i<8;i++)cyl(['green','red','gold','blue'][i%4],bx-2.1+i*.6,1.15,1.42,bz+.35,.045,.035,8);
    for(let k=0;k<4;k++){const sx=bx-1.8+k*1.2;cyl('chrome',sx,0,.76,bz-.7,.03,.03,8);cyl('red',sx,.76,.82,bz-.7,.19,.19,14);}ydrink(R,bx,bz-1.3,35,L('Quầy bar trên boong · cocktail (+35 máu)','Deck bar · cocktail (+35 HP)'));}
  {const dx=x0+5,dz=z1-7;itb('black',dx-1.3,dx+1.3,0,1.05,dz,dz+.8,{col:1});glow('#ff4fd8',dx,.6,dz-.01,2.4,.12,Math.PI,1.4);glow('#3ef0e0',dx,.85,dz-.01,2.4,.08,Math.PI,1.4);for(const a of[-.6,.6])cyl('dark',dx+a,1.05,1.1,dz+.4,.28,.28,18);
    act(R,dx,dz-1.1,1.5,()=>L('Bàn DJ · bật nhạc tiệc','DJ booth · start the party'),()=>{for(let i=0;i<6;i++)setTimeout(()=>sfx(i%2?'thump':'bounce'),i*260);showPrompt(L('🎵 Tiệc trên du thuyền bắt đầu!','🎵 The yacht party is on!'),2);});}
  rtable(cx-12,z1-8,.7,'oak');for(let k=0;k<4;k++){const a=k/4*6.283;chair(R,cx-12+Math.sin(a)*1.25,z1-8+Math.cos(a)*1.25,a+Math.PI,'white');}
  // swim platform past the stern rail with two jet skis
  itb('oak',x0+6,x1-6,-1.55,-1.35,z0-3.2,z0-.3,{ts:1.2});for(const jx of[cx-6,cx+6]){const g=new T.Mesh(buildVC([{geo:new T.BoxGeometry(1.1,.5,3),pos:[0,.25,0],color:'#ffffff'},{geo:new T.BoxGeometry(1.0,.25,1.2),pos:[0,.6,-.3],color:'#1d7fd1'},{geo:new T.BoxGeometry(.7,.12,.12),pos:[0,.95,.4],color:'#222222'}]),new T.MeshStandardMaterial({vertexColors:true,roughness:.4}));g.position.set(jx,-1.35,z0-1.8);scene.add(g);}
  for(let x=x0+1;x<x1;x+=2.5)glow('#ffe9b0',x,1.25,z0+.02,.14,.14,0,1.5);R.lights=[[cx,3,z1-3,1.1,'#ffe9c4',16],[cx-12,2.5,z1-8,1,'#ffe9c4',12]];}
function z1_(R){return R.z1;}
/* build the meshes: one per textured material, cylinders per material, coloured props, glowing planes */
{for(const k in IB){const m=new T.Mesh(IB[k].geo(),imat(k));m.receiveShadow=Q.shadows;scene.add(m);}
  for(const k in ICY){const m=new T.Mesh(mergeGeos(ICY[k]),imat(k));m.receiveShadow=Q.shadows;scene.add(m);}
  if(IM.length){const m=new T.Mesh(buildVC(IM),new T.MeshStandardMaterial({vertexColors:true,roughness:.6}));scene.add(m);}
  for(const[src,x,y,z,w,h,ry,k]of IGLOW){if(!k)continue;const isTex=typeof src!=='string';const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial(isTex?{map:src,toneMapped:false,color:new T.Color(k,k,k)}:{color:lin(src).multiplyScalar(k),toneMapped:false}));m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);}
  const pg=new T.BoxGeometry(1.2,.05,1.2);inst(pg,emat('#fff6e0',1.4),IE,(p,d)=>d.position.set(p[0],p[1],p[2]),false);}
/* indoor lights: a fixed number of point lights moved into the room the player is in */
const ILIGHTS=[];for(let k=0;k<(MOBILE?1:3);k++){const l=new T.PointLight(0xffffff,0,14,2);scene.add(l);ILIGHTS.push(l);}
function interiorLights(){const R=P.inside&&ROOMS[P.inside];
  if(R&&!R.open){sun.intensity*=.12;hemi.intensity=R.bright?.75:Math.min(hemi.intensity,.32);}
  rain.visible=!R||!!R.open;
  ILIGHTS.forEach((l,i)=>{const s=R&&R.lights[i];if(s){l.position.set(s[0],s[1],s[2]);l.intensity=s[3]*(MOBILE?1.6:1);l.color.set(s[4]).convertSRGBToLinear();l.distance=s[5]||14;}else l.intensity=0;});}
function fade(fn){const f=hud.fade;f.classList.add('on');setTimeout(()=>{fn();setTimeout(()=>f.classList.remove('on'),120);},260);}
function enterInterior(id,out){if(P.car)return;const R=ROOMS[id];curDoor=out||null;fade(()=>{P.outside=out?{x:out.x-Math.sin(out.h)*1.2,z:out.z-Math.cos(out.h)*1.2,h:out.h}:{x:P.x,z:P.z,h:P.h+Math.PI};P.sit=null;P.inside=id;P.x=R.door.x;P.z=R.door.z-.6;P.y=0;P.vy=0;P.h=Math.PI;cam.yaw=Math.PI;camera.position.set(P.x,2,P.z+3);sfx('door');if(id==='bank')tutEvent('bank');});}
function exitInterior(){if(heist&&heist.stage==='vault'){heist=null;banner(L('Bỏ dở vụ cướp','Heist abandoned'),L('Bạn rời két quá sớm','You left the vault too early'));for(const n of npcs.filter(n=>n.kind==='guard'))removeNPC(n);}
  if(P.sit)P.sit=null;if(P.tray){heal(P.tray.hp);if(P.tray.boost)P.boostT=60;P.tray=null;showPrompt(L('Bạn ăn mang đi trên đường','You ate it on the go'),1.6);}
  const o=P.outside||{x:SP.house.door.x,z:SP.house.door.z,h:0};fade(()=>{P.inside=null;curDoor=null;P.x=o.x+Math.sin(o.h)*1.2;P.z=o.z+Math.cos(o.h)*1.2;P.h=o.h;cam.yaw=o.h;camera.position.set(P.x-Math.sin(o.h)*5,3,P.z-Math.cos(o.h)*5);sfx('door');});}
function checkup(){const c=50;if(P.hp>=maxHp()){showPrompt(L('Bạn đang khoẻ','You are already healthy'),1.2);return;}if(save.money<c){showPrompt(L('Không đủ tiền','Not enough money'),1.2);return;}save.money-=c;P.hp=maxHp();sfx('cash');banner(L('Khám xong','All patched up'),L('Hồi đầy máu · ','Full health · ')+fmt$(c));}

/* ---------- GPS: pick a place on the big map, get a route along the roads ---------- */
const gps={wp:null,pts:null,len:0,t:0,key:'',col:'#ff5fd2',mesh:null,arrived:0};
const arrowTex=makeTex(64,64,(g)=>{g.clearRect(0,0,64,64);g.strokeStyle='#fff';g.lineWidth=11;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(18,10);g.lineTo(42,32);g.lineTo(18,54);g.stroke();},{repeat:true});
const routeMat=new T.MeshBasicMaterial({map:arrowTex,color:0xff5fd2,transparent:true,opacity:.9,depthWrite:false,side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2});
function roadProj(x,z){const i=clamp(Math.round((x+HALF)/CELL),0,N),j=clamp(Math.round((z+HALF)/CELL),0,N);let best;
  {const rx=road(i),zz=clamp(z,road(0),road(N)),s=clamp(Math.floor((zz+HALF)/CELL),0,N-1);best={x:rx,z:zz,d:Math.abs(x-rx)+Math.abs(z-zz),a:[i,s],b:[i,s+1]};}
  {const rz=road(j),xx=clamp(x,road(0),road(N)),s=clamp(Math.floor((xx+HALF)/CELL),0,N-1),d=Math.abs(z-rz)+Math.abs(x-xx);if(d<best.d)best={x:xx,z:rz,d,a:[s,j],b:[s+1,j]};}return best;}
function planRouteCity(fx,fz,tx,tz){const s=roadProj(fx,fz),e=roadProj(tx,tz),NN=N+1,nid=n=>n[0]*NN+n[1];
  const pts=[[fx,fz],[s.x,s.z]];
  if(nid(s.a)===nid(e.a)&&nid(s.b)===nid(e.b)){pts.push([e.x,e.z],[tx,tz]);return pts;}
  const dist=new Map(),prev=new Map(),open=[];const push=(key,c,pk)=>{if(dist.has(key)&&dist.get(key)<=c)return;dist.set(key,c);prev.set(key,pk);open.push([c,key]);};
  for(const n of[s.a,s.b])push(nid(n)*5+4,hyp(road(n[0])-s.x,road(n[1])-s.z),-1);
  const goal=new Map();for(const n of[e.a,e.b])goal.set(nid(n),hyp(road(n[0])-e.x,road(n[1])-e.z));
  let bestK=-1,bestC=1e9;
  while(open.length){let mi=0;for(let k=1;k<open.length;k++)if(open[k][0]<open[mi][0])mi=k;const[c,key]=open.splice(mi,1)[0];if(c>dist.get(key))continue;if(c>=bestC)break;
    const id=Math.floor(key/5),dir=key%5,node=[Math.floor(id/NN),id%NN];const g=goal.get(id);if(g!==undefined&&c+g<bestC){bestC=c+g;bestK=key;}
    DIRS.forEach((d,di)=>{const a=node[0]+d[0],b=node[1]+d[1];if(!inb(a)||!inb(b))return;push((a*NN+b)*5+di,c+CELL+(dir!==4&&dir!==di?16:0),key);});}
  const chain=[];for(let k=bestK;k>=0;k=prev.get(k)){const id=Math.floor(k/5);chain.push([road(Math.floor(id/NN)),road(id%NN)]);}
  chain.reverse();for(const p of chain)pts.push(p);pts.push([e.x,e.z],[tx,tz]);
  const out=[pts[0]];for(let k=1;k<pts.length;k++){const q=out[out.length-1];if(hyp(pts[k][0]-q[0],pts[k][1]-q[1])>.5)out.push(pts[k]);}return out;}
function gpsTarget(){if(gps.wp)return{x:gps.wp.x,z:gps.wp.z,col:'#ff5fd2',name:gps.wp.name};
  if(MK.target.visible)return{x:MK.target.position.x,z:MK.target.position.z,col:'#ffd166',name:mis?'Mục tiêu':'Điểm vàng'};
  if(heist&&heist.stage==='escape'&&stars===0)return{x:SP.house.door.x,z:SP.house.door.z,col:'#ffffff',name:'Nhà an toàn'};return stTarget();}
function buildRouteMesh(pts,col){if(gps.mesh){scene.remove(gps.mesh);gps.mesh.geometry.dispose();gps.mesh=null;}if(!pts||pts.length<2)return;
  const gb=new GB(),W=.75;let u=0,L=0;const yAt=(x,z)=>{const b=blockAt(x,z);return b&&x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1?.33:Math.max(.09,heightAt(x,z)+.24);};
  for(let k=0;k<pts.length-1&&L<360;k++){let[x0,z0]=pts[k],[x1,z1]=pts[k+1];const l=hyp(x1-x0,z1-z0);if(l<.01)continue;const dx=(x1-x0)/l,dz=(z1-z0)/l,nx=-dz*W,nz=dx*W;
    const steps=Math.max(1,Math.ceil(l/8));for(let s=0;s<steps;s++){const a0=s/steps,a1=(s+1)/steps,ax=x0+(x1-x0)*a0,az=z0+(z1-z0)*a0,bx=x0+(x1-x0)*a1,bz=z0+(z1-z0)*a1,ya=yAt(ax,az),yb=yAt(bx,bz),u0=u+l*a0/2.2,u1=u+l*a1/2.2;
      gb.quad([ax-nx,ya,az-nz],[bx-nx,yb,bz-nz],[bx+nx,yb,bz+nz],[ax+nx,ya,az+nz],[0,1,0],[[u0,1],[u1,1],[u1,0],[u0,0]]);}
    u+=l/2.2;L+=l;}
  routeMat.color.set(col);gps.mesh=new T.Mesh(gb.geo(),routeMat);gps.mesh.renderOrder=2;scene.add(gps.mesh);}
function gpsUpdate(dt){arrowTex.offset.x-=dt*1.4;gps.t-=dt;const tg=gpsTarget(),me=P.car||P;
  if(gps.wp&&hyp(gps.wp.x-me.x,gps.wp.z-me.z)<9){showPrompt('Đã tới '+gps.wp.name,2);clearWaypoint(false);return;}
  if(!tg){if(gps.pts){gps.pts=null;buildRouteMesh(null);}return;}
  if(gps.t>0&&gps.pts)return;gps.t=.4;
  const pts=planRoute(me.x,me.z,tg.x,tg.z);let L=0;for(let k=0;k<pts.length-1;k++)L+=hyp(pts[k+1][0]-pts[k][0],pts[k+1][1]-pts[k][1]);gps.len=L;gps.name=tg.name;gps.col=tg.col;
  const key=pts.slice(2,-2).map(p=>p.join(',')).join('|')+tg.col+Math.round(me.x/4)+','+Math.round(me.z/4);gps.pts=pts;if(key!==gps.key){gps.key=key;buildRouteMesh(pts,tg.col);}}
function setWaypoint(x,z,name){gps.wp={x,z,name:name||'Điểm đánh dấu'};gps.t=0;gps.key='';showPrompt('Đã đặt điểm đến: '+gps.wp.name+' · G để huỷ',2);}
function clearWaypoint(say){if(!gps.wp)return;gps.wp=null;gps.t=0;gps.key='';if(say)showPrompt('Đã huỷ chỉ đường',1.2);}
function poiList(){const L=[{n:'Nhà an toàn',x:SP.house.door.x,z:SP.house.door.z,i:'house'},{n:'Ngân hàng Nexus',x:SP.bank.door.x,z:SP.bank.door.z,i:'bank'},{n:'Bệnh viện',x:SP.hospital.x,z:SP.hospital.z,i:'hosp'},{n:'Đồn cảnh sát',x:SP.police.x,z:SP.police.z,i:'police'},
  {n:'Công viên trung tâm',x:SP.parkMain.x,z:SP.parkMain.z,i:'#5fbf5a'},...(SP.courts?[{n:LL('Sân bóng rổ ngoài trời','Outdoor courts'),x:SP.courts.x,z:SP.courts.z,i:'#2c5f9e'}]:[]),...(SP.arena?[{n:LL('Nhà thi đấu bóng rổ','Basketball arena'),x:SP.arena.x,z:SP.arena.z,i:'#e0561b'}]:[]),{n:'Vòng quay bãi biển',x:FW.x-10,z:FW.z,i:'#ff7ad9'},{n:'Cầu tàu',x:FW.pier.x0-2,z:FW.pier.z,i:'#3ef0e0'}];
  const SC={food:'#ffb703',mart:'#e63946',clothes:'#ad8dff',guns:'#8f1a20',cars:'#c1f354',gym:'#2d6a4f',garage:'#ffd166'};const seen={};for(const sh of SP.shops){if(sh.id==='mart'&&seen.mart)continue;seen[sh.id]=1;L.push({n:sh.id==='clothes'?'Nexus Plaza':SHOPS[sh.id].n,x:sh.x,z:sh.z,i:SC[sh.id]||'#fff'});}
  if(SP.mall)L.push({n:'Nexus Mall',x:SP.mall.x,z:SP.mall.z,i:'#c1f354'});if(SP.tower)L.push({n:'Nexus Tower',x:SP.tower.x,z:SP.tower.z,i:'#4d7cff'});if(SP.bmarket)L.push({n:LL('Chợ đen','Black market'),x:SP.bmarket.x,z:SP.bmarket.z,i:'#ff2bd6'});if(SP.secretHangar)L.push({n:save.hangarOpen?'Nexus One':LL('Khu vực bị khoá','Restricted area'),x:SP.secretHangar.x,z:SP.secretHangar.z,i:save.hangarOpen?'#c9a24a':'#6b7280'});for(const s of SHOP2POI.filter((s,i,a)=>a.findIndex(o=>o.n===s.n)===i))L.push(s);
  if(SP.cafes)for(const cf of SP.cafes)L.push({n:'☕ '+cf.n,x:cf.x,z:cf.z,i:'#a0522d'});
  if(SP.fastfood)for(const ff of SP.fastfood)L.push({n:ff.ic+' '+ff.n,x:ff.x,z:ff.z,i:'#ff7b1c'});
  if(SEA.wreck)L.push({n:LL('Tàu đắm · rương kho báu','Shipwreck · treasure chest'),x:SEA.wreck.x,z:SEA.wreck.z,i:'#ffd166'});
  L.push({n:LL('Bến du thuyền Nexus','Nexus Marina'),x:MARINA.door.x,z:MARINA.door.z,i:'#4fc3ec'});
  for(const H of HOUSES)if(H.door)L.push({n:LL(H.n[0],H.n[1])+(save.houses&&save.houses.includes(H.id)?LL(' (của bạn)',' (yours)'):' · '+fmt$(H.p)),x:H.door.x,z:H.door.z,i:save.houses&&save.houses.includes(H.id)?'#7ef9a0':'#ffd166'});
  if(SP.school)L.push({n:'Trường THPT Nexus',x:SP.school.x,z:SP.school.z,i:'#f1faee'});if(SP.stadium)L.push({n:'Sân vận động',x:SP.stadium.x,z:SP.stadium.z,i:'#9aa3ad'});if(SP.apt)L.push({n:save.apt?'Căn hộ của bạn':'Căn hộ ven biển (bán)',x:SP.apt.x,z:SP.apt.z,i:'#2a9d8f'});if(SP.bigBridge)L.push({n:'Cầu dây văng',x:SP.bigBridge.x,z:SP.bigBridge.z-40,i:'#e9edf2'});
  if(!mis)for(const k in GIVERS)if(giverPos[k])L.push({n:GIVERS[k].name,x:giverPos[k].x,z:giverPos[k].z,i:GIVERS[k].css});
  if(WILD.places)for(const p of WILD.places)L.push({n:LL(p.n,p.en)+(save.disc[p.id]?' ✓':''),x:p.x,z:p.z,i:save.disc[p.id]?'#7ef9a0':'#b9c2cc'});return L.map(p=>Object.assign(p,{n:TT(p.n)}));}
/* ---------- car radio: plays the Nexus Originals from SonicDeck (original, generated music only) ---------- */
const radio={on:false,idx:typeof save.radio==='number'?save.radio:0};
function radioNames(){return(window.NexusTracks||[]).map(t=>t.t);}
function radioPlay(){const S=window.NexusSynth,names=radioNames();if(!S||!names.length)return false;if(radio.idx<0||radio.idx>=names.length)radio.idx=0;if(S.playing&&!radio.on)return false;S.play(radio.idx,0);radio.on=true;return true;}
function radioStop(){if(radio.on&&window.NexusSynth)window.NexusSynth.stop();radio.on=false;}
function radioNext(){if(!P.car){showPrompt('Lên xe để nghe radio',1.2);return;}const names=radioNames();if(!names.length||!window.NexusSynth){showPrompt('Radio chưa sẵn sàng',1.2);return;}
  if(!radio.on){if(window.NexusSynth.playing){showPrompt('Đang phát nhạc từ SonicDeck',1.4);return;}radioPlay();}else{radio.idx++;if(radio.idx>=names.length){radio.idx=-1;radioStop();save.radio=-1;showPrompt('Radio: tắt',1.4);return;}radioPlay();}
  save.radio=radio.idx;showPrompt('Radio: '+names[radio.idx]+' · R đổi bài',1.8);}

/* ---------- tutorial (optional) ---------- */
const TUT=[
  {t:'Đi lại',d:'Dùng W A S D hoặc phím mũi tên để đi.',ok:()=>tut.moved>8},
  {t:'Camera',d:'Bấm vào màn hình một lần, rồi chỉ cần di chuột hoặc touchpad để xoay camera (Esc để hiện chuột). Trên điện thoại thì vuốt màn hình.',ok:()=>tut.turned>1.2},
  {t:'Chạy',d:'Giữ Shift trong lúc đi để chạy nhanh.',ok:()=>tut.sprint>1.5},
  {t:'Đánh nhau',d:'Bấm J hoặc click trái để đánh. Bấm liền 3 lần ra combo: đấm trái, đấm phải, đá. Giữ K hoặc chuột phải để đỡ. Đánh bao cát 3 lần.',ok:()=>bag&&bag.hits>=3,mark:()=>bag},
  {t:'Lên xe',d:'Lại gần chiếc xe đậu ở lối vào nhà rồi bấm F.',ok:()=>!!P.car,mark:()=>homeCar},
  {t:'Lái xe',d:'W tăng tốc, S phanh và lùi, A/D lái, Space phanh tay. Lái tới điểm vàng.',ok:()=>tut.drove,mark:()=>tut.drivePt},
  {t:'Xuống xe',d:'Dừng lại và bấm F để xuống xe.',ok:()=>!P.car},
  {t:'Bản đồ',d:'Bấm M (hoặc nút Bản đồ) để mở bản đồ. Bấm vào một địa điểm để được chỉ đường, mũi tên sẽ hiện trên mặt đường.',ok:()=>tut.map},
  {t:'Cửa hàng',d:'Ghé một cửa hàng và bấm E ở cửa. Cơm Tấm Cô Ba bán đồ ăn hồi máu. Bấm số để mua, E để đóng.',ok:()=>tut.shop,mark:()=>SP.shops.find(s=>s.id==='food')},
  {t:'Vũ khí',d:L('Súng mua ở Súng Tầm Xa. Phím 1 tay không, phím 2 cầm súng (bấm tiếp để đổi súng), phím 3 bung dù khi đang rơi.','Guns are sold at Long Range Guns. Key 1 bare hands, key 2 holds a gun (again to switch), key 3 opens the parachute while falling.')+L(' Cầm súng là vòng ngắm hiện giữa màn hình, di chuột để ngắm, vẫn đi bằng WASD, bấm B để bắn. Bắn người là phạm tội.',' Holding a gun shows a crosshair in the middle of the screen: move the mouse to aim, keep walking with WASD, press B to shoot. Shooting people is a crime.'),ok:()=>tut.wT>8},
  {t:'Nhà an toàn',d:'Bấm E ở cửa để vào nhà. Tới giường và bấm E để ngủ: lưu game, hồi máu, cất tiền.',ok:()=>tut.saved,mark:()=>P.inside?null:SP.house.door},
  {t:'Xong',d:'Bạn đã sẵn sàng. Cướp ngân hàng ở cột xanh lá giữa trung tâm, rồi cắt đuôi cảnh sát và mang tiền về nhà.',ok:()=>tut.doneT>6}
];
const tut={on:!!opt.tutorial,step:0,moved:0,turned:0,sprint:0,drove:false,map:false,saved:false,shop:false,wT:0,doneT:0,drivePt:null};
function tutEvent(e){if(!tut.on)return;if(e==='save')tut.saved=true;if(e==='map')tut.map=true;if(e==='shop')tut.shop=true;}
function tutSkipStep(){if(!tut.on)return;tut.step++;if(tut.step>=TUT.length)endTut();else{hudT=0;lastHUD='';}}
function tutUpdate(dt){if(!tut.on)return;const s=TUT[tut.step];if(s.t==='Lái xe'&&!tut.drivePt){const p=lanePt(nearestNode(P.x,P.z),[1,0],0);const q=nodeAround(70,110);tut.drivePt={x:q[0],z:q[1]};}
  if(s.t==='Lái xe'&&tut.drivePt&&P.car&&hyp(P.car.x-tut.drivePt.x,P.car.z-tut.drivePt.z)<6)tut.drove=true;
  if(s.t==='Xong')tut.doneT+=dt;if(s.t==='Vũ khí')tut.wT+=dt;
  if(s.ok()){tut.step++;if(tut.step>=TUT.length){endTut();return;}}
  const m=TUT[tut.step].mark&&TUT[tut.step].mark();if(m&&!mis){MK.target.visible=true;MK.target.position.set(m.x,.1,m.z);}else if(!mis)MK.target.visible=false;}
function endTut(){tut.on=false;save.tutDone=true;writeSave();if(!mis)MK.target.visible=false;hud.help.hidden=true;}

/* ---------- world init ---------- */
wildPark();const homeCar=newCar('sports',spots.driveway.length?SP.house.x+6.2:0,SP.house.z+5,Math.PI,'parked',save.char==='oscar'?'#ff4d6d':'#c1f354');
homeCar.driver=false;{const rp=roadProj(SP.house.door.x,SP.house.door.z),hz=Math.abs(rp.z-SP.house.door.z)>Math.abs(rp.x-SP.house.door.x);SP.garage=hz?{x:rp.x+8,z:rp.z+(SP.house.door.z>rp.z?LANE:-LANE),h:SP.house.door.z>rp.z?Math.PI/2:-Math.PI/2}:{x:rp.x+(SP.house.door.x>rp.x?LANE:-LANE),z:rp.z,h:0};SP.garageBtn={x:SP.house.door.x+4.5,z:SP.house.door.z};}
for(const s of spots.display)newCar(pick(['sports','super','suv']),s[0],s[1],s[2],'parked').driver=false;{const dw=spots.driveway.find(s=>Math.abs(s[0]-(SP.house.x+6))<6&&Math.abs(s[1]-SP.house.z)<12);if(dw){homeCar.x=dw[0];homeCar.z=dw[1];homeCar.h=dw[2];syncCar(homeCar);}}
for(const s of spots.parking.slice(0,14))newCar(pick(['sedan','suv','sports']),s[0]+rnd(-3,3),s[1]+rnd(-3,3),pick([0,Math.PI/2,Math.PI,-Math.PI/2]),'parked');
for(const s of spots.driveway)if(Math.random()<.45&&hyp(s[0]-homeCar.x,s[1]-homeCar.z)>4)newCar(pick(['sedan','suv']),s[0],s[1],s[2],'parked');
for(const s of spots.parkedPolice)newCar('police',s[0],s[1],s[2],'parked');
/* the garage building beside your house: walls, roof, a slatted roll-up door with a lit sign */
if(SP.myGar){const G=SP.myGar,f=G.face,fz=f<0?G.z0:G.z1,bz=f<0?G.z1:G.z0,x0=G.x0,x1=G.x1,h=3.4,gx=(x0+x1)/2,gy=groundY(gx,fz),zA=Math.min(fz,bz),zB=Math.max(fz,bz);
  const wm=mat('#e9e4da',.85),parts=[];const bx=(a0,a1,y0,y1,b0,b1,col)=>parts.push({geo:new T.BoxGeometry(a1-a0,y1-y0,b1-b0),pos:[(a0+a1)/2,gy+(y0+y1)/2,(b0+b1)/2],color:col});
  bx(x0,x0+.2,0,h,zA,zB,'#e9e4da');bx(x1-.2,x1,0,h,zA,zB,'#e9e4da');bx(x0,x1,0,h,f<0?zB-.2:zA,f<0?zB:zA+.2,'#e9e4da');bx(x0-.15,x1+.15,h,h+.25,zA-.15,zB+.15,'#3b3f46');
  bx(x0,x1,h-.5,h,f<0?zA:zB-.2,f<0?zA+.2:zB,'#e9e4da');bx(x0+.05,x1-.05,0,.08,zA,zB,'#9aa0a6');
  const gm=new T.Mesh(buildVC(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.85}));gm.castShadow=gm.receiveShadow=Q.shadows;scene.add(gm);
  const cv=document.createElement('canvas');cv.width=256;cv.height=256;const g2=cv.getContext('2d');g2.fillStyle='#c9ced4';g2.fillRect(0,0,256,256);for(let y=0;y<256;y+=21){g2.fillStyle='#8f959c';g2.fillRect(0,y,256,3);g2.fillStyle='#e3e7ea';g2.fillRect(0,y+3,256,2);}
  const dt=new T.CanvasTexture(cv);dt.encoding=T.sRGBEncoding;const door=new T.Mesh(new T.PlaneGeometry(x1-x0-.5,h-.55),new T.MeshStandardMaterial({map:dt,roughness:.5,metalness:.6}));
  door.position.set(gx,gy+(h-.55)/2,fz+(f<0?-.02:.02));door.rotation.y=f<0?Math.PI:0;scene.add(door);
  sign(L('GARAGE','GARAGE'),gx,gy+h-.25,fz+(f<0?-.04:.04),f<0?Math.PI:0,Math.min(3,x1-x0-.3),.45,{fg:'#c1f354',bg:'#0b0c10',size:70,w:512,h:96,glow:'#c1f354'});
  const lamp=new T.Mesh(new T.BoxGeometry(x1-x0-.6,.05,.08),new T.MeshBasicMaterial({color:lin('#fff6dc'),toneMapped:false}));lamp.position.set(gx,gy+h-.55,fz+(f<0?-.06:.06));scene.add(lamp);
  addCol({t:'b',x0,x1,z0:zA,z1:zB,h});
  G.door={x:gx,z:fz+(f<0?-1:1)};G.out={x:gx,z:fz+(f<0?-3.2:3.2),h:f<0?Math.PI:0};SP.garageBtn=G.door;
  // your free car waits on the road, not in front of the garage door
  if(hyp(homeCar.x-G.out.x,homeCar.z-G.out.z)<5){homeCar.x=SP.garage.x;homeCar.z=SP.garage.z;homeCar.h=SP.garage.h;syncCar(homeCar);}
  for(const q of cars.slice())if(q!==homeCar&&q.kind==='parked'&&hyp(q.x-gx,q.z-(zA+zB)/2)<(zB-zA)/2+4)removeCar(q);}
/* the six houses outside: each one built from boxes, a roof, real glass, warm windows; garage doors on the three big ones */
{const EM=new T.MeshStandardMaterial({vertexColors:true,roughness:.8}),EG=hdrReg(new T.MeshStandardMaterial({vertexColors:true,roughness:.06,metalness:.9,envMapIntensity:1.3})),EL=new T.MeshStandardMaterial({color:lin('#2b2014'),emissive:lin('#ffc27a'),emissiveIntensity:.42}),
  EP=new T.MeshStandardMaterial({color:lin('#1f9fd6'),emissive:lin('#0d5f8a'),emissiveIntensity:.5,roughness:.05,metalness:.2});EG.userData.envBase=1.3;
  const prism=(len,dep,rh)=>{const s=new T.Shape();s.moveTo(-dep/2,0);s.lineTo(dep/2,0);s.lineTo(0,rh);s.lineTo(-dep/2,0);const g=new T.ExtrudeGeometry(s,{depth:len,bevelEnabled:false});g.rotateY(Math.PI/2);g.translate(-len/2,0,0);return g;};
  const hip=(w,d,rh)=>{const g=new T.CylinderGeometry(.02,1,rh,4,1);g.rotateY(Math.PI/4);g.scale(w/1.414,1,d/1.414);g.translate(0,rh/2,0);return g;};
  for(const H of HOUSES){if(!H.lot)continue;const lt=H.lot,t=HOUSES.indexOf(H),cx=(lt.x0+lt.x1)/2,S=[[7,6,3,7],[11,9,3.4,7],[12,11,6.8,7],[17,13,7.4,9],[18,14,7.4,10],[34,18,12.5,14]][t],w=S[0],d=S[1],h=S[2],fz=lt.z0+S[3],bz=fz+d,gy=groundY(cx,fz+d/2);
    const A=[],G=[],LT=[],PL=[];const B=(arr,x0,x1,y0,y1,z0,z1,col)=>arr.push({geo:new T.BoxGeometry(x1-x0,y1-y0,z1-z0),pos:[(x0+x1)/2,gy+(y0+y1)/2,(z0+z1)/2],color:col});const Gx=(g,x,y,z,col)=>A.push({geo:g,pos:[x,gy+y,z],color:col});
    const win=(x,y,ww,hh,lit,z)=>{z=z==null?fz:z;B(G,x-ww/2,x+ww/2,y,y+hh,z-.07,z+.02,'#2a3a4a');B(A,x-ww/2-.08,x+ww/2+.08,y-.1,y,z-.14,z+.02,'#f4f4f2');if(lit&&Math.random()<.6)B(LT,x-ww/2+.06,x+ww/2-.06,y+.06,y+hh-.06,z-.075,z-.072,'#fff');};
    const tree=(x,z,s,palm)=>{if(palm){Gx(new T.CylinderGeometry(.12*s,.2*s,5*s,8),x,2.5*s,z,'#8a6a45');for(let k=0;k<6;k++){const g=new T.ConeGeometry(.35*s,2.4*s,5);g.rotateZ(Math.PI/2.3);g.rotateY(k/6*6.283);Gx(g,x,5*s,z,'#3d8b3d');}}else{Gx(new T.CylinderGeometry(.14*s,.2*s,2*s,8),x,1*s,z,'#6b4a2b');Gx(new T.SphereGeometry(1.3*s,10,8),x,2.6*s,z,'#4f8a3a');}};
    B(A,cx-.8,cx+.8,0,.05,lt.z0,fz,'#c9c2b4');// front path
    if(t===0){B(A,cx-w/2,cx+w/2,.3,h,fz,bz,'#8a5a3c');for(let y=.6;y<h;y+=.34)B(A,cx-w/2-.02,cx+w/2+.02,y,y+.04,fz-.02,bz+.02,'#6b4429');B(A,cx-w/2-.1,cx+w/2+.1,0,.3,fz-.1,bz+.1,'#5a4a3a');
      Gx(prism(w+.8,d+.8,1.8),cx,h,(fz+bz)/2,'#4a3324');B(A,cx-1.6,cx+1.6,.25,.4,fz-1.6,fz,'#9a7552');for(const a of[-1.5,1.5])B(A,cx+a-.06,cx+a+.06,.4,2.6,fz-1.55,fz-1.43,'#6b4429');B(A,cx-1.8,cx+1.8,2.6,2.7,fz-1.8,fz+.1,'#4a3324');
      B(A,cx-.5,cx+.5,.4,2.3,fz-.06,fz,'#5a3a22');win(cx-2.2,1.1,1,1,1);win(cx+2.2,1.1,1,1,1);}
    if(t===1){B(A,cx-w/2,cx+w/2,0,h,fz,bz,'#efe3c8');B(A,cx-w/2-.05,cx+w/2+.05,0,.5,fz-.05,bz+.05,'#c9b48f');Gx(hip(w+1,d+1,2.4),cx,h,(fz+bz)/2,'#b5523b');
      B(A,cx-2.4,cx+2.4,0,.2,fz-2,fz,'#d9cdb3');for(const a of[-2.2,2.2])B(A,cx+a-.12,cx+a+.12,.2,h,fz-1.9,fz-1.65,'#ffffff');B(A,cx-2.5,cx+2.5,h-.2,h,fz-2.1,fz,'#ffffff');
      B(A,cx-.6,cx+.6,0,2.3,fz-.06,fz,'#7a3b25');for(const a of[-3.6,-2,2,3.6])win(cx+a,1.1,1.1,1.3,1);for(const a of[-1,1])tree(cx+a*(w/2+.9),fz-3,.8);
      for(const a of[-1,1])B(A,cx+a*(w/2+.4)-.2,cx+a*(w/2+.4)+.2,0,.8,lt.z0+.5,bz,'#3f6b35');}
    if(t===2){B(A,cx-w/2,cx+w/2,0,3.4,fz,bz,'#f2f2ef');B(A,cx-w/2-1,cx+w/2-.4,3.4,6.8,fz-1.2,bz,'#3a3f46');for(let x=cx-w/2-.9;x<cx+1;x+=.22)B(A,x,x+.12,3.6,6.6,fz-1.27,fz-1.2,'#a0703c');
      B(A,cx-w/2-1.1,cx+w/2-.3,6.8,7.0,fz-1.3,bz+.1,'#f2f2ef');B(G,cx-w/2+.4,cx-.8,.5,3.0,fz-.08,fz+.01,'#2a3a4a');B(LT,cx-w/2+.5,cx-.9,.6,2.9,fz-.085,fz-.08);B(G,cx+1.6,cx+w/2-.3,4,6.3,fz-1.27,fz-1.19,'#2a3a4a');
      B(A,cx-.5,cx+.5,0,2.5,fz-.06,fz,'#1f2329');win(cx+3.8,1,1.6,1.8,1);B(G,cx-w/2-1,cx+w/2-.4,3.4,4.4,fz-1.4,fz-1.36,'#9fc3d6');tree(cx+w/2+.4,fz-2.5,1);B(A,cx-w/2-.1,cx+w/2+.1,0,.15,fz-3,fz,'#b9b2a4');}
    if(t>=3){const W2=t===5;const body=W2?'#f7f5ef':t===4?'#e9dcc4':'#f4f4f2',up=W2?'#f7f5ef':t===4?'#8a5a32':'#2a2e35';
      if(!W2){B(A,cx-w/2,cx+w/2,0,3.7,fz,bz,body);B(A,cx-w/2+2,cx+w/2-1,3.7,7.2,fz+1,bz,up);B(A,cx-w/2-.6,cx+w/2+.6,7.2,7.45,fz-.8,bz+.6,'#f4f4f2');B(A,cx-w/2-.4,cx+w/2+.4,3.7,3.9,fz-1.4,bz+.4,'#f4f4f2');
        B(G,cx-w/2+.5,cx-1,.4,3.4,fz-.08,fz+.01,'#2a3a4a');B(LT,cx-w/2+.6,cx-1.1,.5,3.3,fz-.085,fz-.08);B(G,cx-w/2+2.4,cx+w/2-1.5,4.2,6.8,fz+.92,fz+1.01,'#2a3a4a');B(LT,cx-w/2+3,cx+w/2-3,4.3,6.7,fz+.915,fz+.912);
        B(G,cx-w/2+.4,cx+w/2-.4,4.9,5.0,fz-.4,fz-.35,'#9fc3d6');B(A,cx-.6,cx+.6,0,2.6,fz-.06,fz,'#1f2329');
        if(t===4){B(A,cx-w/2-1,cx+w/2+1,0,.12,lt.z0+1,fz-1,'#d8cbb0');const px0=cx-w/2+1,px1=cx+1.6;B(PL,px0,px1,.15,.2,lt.z0+2.4,fz-2.4,'#000');B(A,px0-.3,px1+.3,0,.16,lt.z0+2.1,fz-2.1,'#f4f4f2');
          for(const a of[px0-1.5,px1+1.5])tree(a,lt.z0+1.8,.9,1);for(let k=0;k<3;k++)B(A,px1+1+k*1.1,px1+1.8+k*1.1,.12,.45,fz-4,fz-2.2,'#ffffff');}}
      else{const cw=20;B(A,cx-cw/2,cx+cw/2,0,h,fz,bz,body);for(const a of[-1,1])B(A,cx+a*(cw/2+3.5)-3.5,cx+a*(cw/2+3.5)+3.5,0,7.2,fz+1,bz,body);
        for(const y of[3.5,7])B(A,cx-w/2,cx+w/2,y,y+.25,fz-.05+(Math.abs(y-7)<.1?1:0),bz,'#e3ddd0');Gx(hip(cw+1.2,d+1.2,3.2),cx,h,(fz+bz)/2,'#5b6470');for(const a of[-1,1])Gx(hip(8,d-1,2.2),cx+a*(cw/2+3.5),7.2,(fz+bz)/2+.5,'#5b6470');
        for(let k=0;k<6;k++){const x=cx-6.25+k*2.5;Gx(new T.CylinderGeometry(.38,.42,8.3,16),x,1.15+4.15,fz-3.2,'#ffffff');}B(A,cx-7.6,cx+7.6,0,.5,fz-4.6,fz,'#efeae0');B(A,cx-7.6,cx+7.6,.5,1.15,fz-4.3,fz,'#efeae0');
        B(A,cx-7.4,cx+7.4,9.45,10.1,fz-3.8,fz-.2,'#ffffff');{const s=new T.Shape();s.moveTo(-7.7,0);s.lineTo(7.7,0);s.lineTo(0,2.4);s.lineTo(-7.7,0);Gx(new T.ExtrudeGeometry(s,{depth:3.6,bevelEnabled:false}),cx,10.1,fz-3.8,'#ffffff');}
        B(A,cx-1,cx+1,1.15,4.2,fz-.08,fz,'#c9a227');for(const y of[1.4,4.9,8.2])for(const a of[-6.5,-4,4,6.5])win(cx+a,y,1.4,2.2,1);for(const a of[-1,1])for(const y of[1.4,4.6])for(const q of[-2,0,2])win(cx+a*(cw/2+3.5)+q,y,1.1,1.9,1,fz+1);
        const fx=cx,fzz=lt.z0+6;Gx(new T.CylinderGeometry(3,3.2,.6,28),fx,.3,fzz,'#f4f4f2');B(PL,fx-2.3,fx+2.3,.6,.65,fzz-2.3,fzz+2.3,'#000');Gx(new T.CylinderGeometry(.35,.5,2.2,12),fx,1.4,fzz,'#f4f4f2');Gx(new T.CylinderGeometry(1,1,.25,20),fx,2.4,fzz,'#f4f4f2');
        for(const a of[-1,1]){tree(cx+a*12.5,lt.z0+3,1.1);tree(cx+a*12.5,lt.z0+8,1.1);B(A,cx+a*9-.25,cx+a*9+.25,0,3.6,lt.z0+1,lt.z0+1.5,'#2b2b2b');}B(A,cx-w/2-1,cx+w/2+1,0,.08,lt.z0,fz-4.6,'#cfc6b4');}
      // garage door on the right of the facade
      const gx=W2?cx+13.5:cx+w/2-2.8,gz=W2?fz+1:fz;B(A,gx-2.2,gx+2.2,0,3.0,gz-.08,gz-.02,'#c9ced4');for(let k=0;k<10;k++)B(A,gx-2.15,gx+2.15,.15+k*.28,.18+k*.28,gz-.11,gz-.08,'#8f959c');B(LT,gx-2,gx+2,3.05,3.15,gz-.12,gz-.1);
      B(A,gx-2.4,gx+2.4,0,.04,lt.z0,gz,'#9aa0a6');H.gdoor={x:gx,z:gz-1};H.gout={x:gx,z:gz-3.6,h:Math.PI};}
    const mk=(arr,m,sh)=>{if(!arr.length)return;const me=new T.Mesh(buildVC(arr.filter(Boolean)),m);me.castShadow=me.receiveShadow=!!sh&&Q.shadows;scene.add(me);};mk(A,EM,1);mk(G,EG);mk(LT,EL);mk(PL,EP);
    addCol({t:'b',x0:cx-w/2,x1:cx+w/2,z0:fz,z1:bz,h});if(t===5){addCol({t:'b',x0:cx-17,x1:cx+17,z0:fz+1,z1:bz,h:7.2});
      const F=[],gz=lt.z0+.4;for(let x=lt.x0+.6;x<lt.x1-.6;x+=.3){if(Math.abs(x-cx)<3.4)continue;F.push({geo:new T.BoxGeometry(.05,1.9,.05),pos:[x,gy+.95,gz],color:'#1a1a1a'});}
      F.push({geo:new T.BoxGeometry(lt.x1-lt.x0-1.2,.08,.08),pos:[cx,gy+1.85,gz],color:'#c9a227'},{geo:new T.BoxGeometry(lt.x1-lt.x0-1.2,.06,.06),pos:[cx,gy+.3,gz],color:'#1a1a1a'});
      for(const a of[-3.6,3.6,lt.x0-cx+.6,lt.x1-cx-.6]){F.push({geo:new T.BoxGeometry(.7,2.6,.7),pos:[cx+a,gy+1.3,gz],color:'#f4f4f2'},{geo:new T.SphereGeometry(.3,12,8),pos:[cx+a,gy+2.9,gz],color:'#ffffff'});}
      for(const a of[-1,1]){for(let z=lt.z0+1.5;z<lt.z1-1;z+=1.6)F.push({geo:new T.BoxGeometry(1.2,1.6,1.6),pos:[a<0?lt.x0+.9:lt.x1-.9,gy+.8,z],color:'#2f6b35'});
        for(let z=lt.z0+2;z<fz-5;z+=3.2){F.push({geo:new T.ConeGeometry(.7,2.4,10),pos:[cx+a*5.5,gy+1.4,z],color:'#2f6b35'},{geo:new T.CylinderGeometry(.5,.45,.5,10),pos:[cx+a*5.5,gy+.25,z],color:'#f4f4f2'});}
        for(let z=lt.z0+2.5;z<fz-4;z+=4){F.push({geo:new T.CylinderGeometry(.06,.08,3.4,8),pos:[cx+a*3.4,gy+1.7,z],color:'#1a1a1a'},{geo:new T.SphereGeometry(.22,10,8),pos:[cx+a*3.4,gy+3.5,z],color:'#fff3d0'});}
        for(let x=0;x<6;x++)F.push({geo:new T.SphereGeometry(.35,8,6),pos:[cx+a*(9+x*1.3),gy+.35,fz-1.2],color:['#e63946','#ffd166','#ffffff'][x%3]});}
      F.push({geo:new T.BoxGeometry(20.4,.9,.5),pos:[cx,gy+h+.45,fz+.25],color:'#f4f4f2'});for(let x=-10;x<=10;x+=.6)F.push({geo:new T.CylinderGeometry(.08,.1,.7,6),pos:[cx+x,gy+h+.35,fz+.25],color:'#ffffff'});
      const fm=new T.Mesh(buildVC(F),EM);fm.castShadow=Q.shadows;scene.add(fm);const gl=new T.Mesh(new T.SphereGeometry(.22,10,8),new T.MeshBasicMaterial({color:lin('#fff1cf'),toneMapped:false}));for(const a of[-3.6,3.6]){const q=gl.clone();q.position.set(cx+a,gy+2.9,gz);scene.add(q);}}
    H.door={x:cx,z:fz-1.1};H.ex={x:cx,z:fz-.8,h:Math.PI};
    // for-sale board on the lawn
    const sg=new T.Mesh(new T.PlaneGeometry(1.8,1.1),new T.MeshBasicMaterial({map:textTex(L('BÁN · ','FOR SALE · ')+fmt$(H.p),{fg:'#111',bg:'#ffd166',size:58,w:512,h:300}),toneMapped:false}));sg.position.set(cx-2.6-(t>=3?2:0),gy+1.3,lt.z0+1.5);sg.rotation.y=Math.PI;scene.add(sg);H.sale=sg;
    const post=new T.Mesh(new T.BoxGeometry(.08,1.2,.08),EM);post.position.set(sg.position.x,gy+.6,sg.position.z+.03);scene.add(post);H.salePost=post;}
  houseSigns();}

/* ===================== NEXUS EXPRESSWAY: an elevated ring road over the ground ring, like Hanoi's Ring Road 3 =====================
   ground level: a 4-lane ring 16.5 m outside the city edge road. Above it, on single columns with hammerhead caps,
   a 4-lane viaduct 9.5 m up. Each side has two ramp zones; in a zone the outer lane of each carriageway peels off
   as a ramp between the ground road and the deck (one on-ramp and one off-ramp per direction per side). */
const HWY={D:HWY_D0,R:46,Y:9.5,W:12,AW:16.4,ZA:70,ZR:150,pts:[],len:0,ramps:[]};
HWY.E=HWY.D-HWY.R;HWY.L1=2*HWY.E;HWY.A=Math.PI/2*HWY.R;HWY.len=4*HWY.L1+4*HWY.A;
function hwyAt(s){const{D,R,E,L1,A}=HWY;s=((s%HWY.len)+HWY.len)%HWY.len;let k=0;const SL=[L1,A,L1,A,L1,A,L1,A];while(s>SL[k]&&k<7){s-=SL[k];k++;}
  if(k===0)return{x:-E+s,z:-D,tx:1,tz:0,nx:0,nz:-1};if(k===2)return{x:D,z:-E+s,tx:0,tz:1,nx:1,nz:0};if(k===4)return{x:E-s,z:D,tx:-1,tz:0,nx:0,nz:1};if(k===6)return{x:-D,z:E-s,tx:0,tz:-1,nx:-1,nz:0};
  const C=[[E,-E,-Math.PI/2],[E,E,0],[-E,E,Math.PI/2],[-E,-E,Math.PI]][(k-1)/2],f=C[2]+s/R,c=Math.cos(f),sn=Math.sin(f);return{x:C[0]+c*R,z:C[1]+sn*R,tx:-sn,tz:c,nx:c,nz:sn};}
function ringS(x,z){const{E,L1,A,R}=HWY,ax=Math.abs(x),az=Math.abs(z);
  const top=()=>x+E,bot=()=>2*L1+2*A+(E-x),rgt=()=>L1+A+(z+E),lft=()=>3*L1+3*A+(E-z);
  if(ax<=E&&az<=E)return az>=ax?(z<0?top():bot()):(x>0?rgt():lft());if(ax<=E)return z<0?top():bot();if(az<=E)return x>0?rgt():lft();
  const f=Math.atan2(z-Math.sign(z)*E,x-Math.sign(x)*E);if(x>0&&z<0)return L1+(f+Math.PI/2)*R;if(x>0)return 2*L1+A+f*R;if(z>0)return 3*L1+2*A+(f-Math.PI/2)*R;return 4*L1+3*A+((f<0?f+2*Math.PI:f)-Math.PI)*R;}
{for(let s=0;s<HWY.len;s+=2){const p=hwyAt(s);p.s=s;HWY.pts.push(p);}
  const p=HWY.pts[0];HWY.posOuter=(-p.tz*p.nx+p.tx*p.nz)>0;
  /* interchange zones: two per straight side. In a zone each carriageway gets a 4th lane outside its 3 through lanes:
     an exit lane that peels off (taper), a separate 1-lane ramp between deck and ground, then a merge lane that joins
     the through lanes (taper). In travel order a side has an off-ramp (deck → ground) and then an on-ramp (ground → deck). */
}
/* place the zones once the crossing roads are known: a crossing may pass under a zone only where its lane is 5.5 m up or more */
function hwyZones(gapAt){const ZL=2*HWY.ZA+HWY.ZR;HWY.ramps.length=0;
  const mk=(a,first)=>[1,-1].map(sd=>{const dir=((sd>0)===HWY.posOuter)?1:-1,on=(dir>0)!==first;return{a,b:a+ZL,s0:a+HWY.ZA,s1:a+HWY.ZA+HWY.ZR,sd,dir,on,up:on===(dir>0)};});
  const ok=rs=>rs.every(r=>{for(let s=Math.floor(r.a)-4;s<=r.b+4;s+=2)if(gapAt(s)&&(s<r.a||s>r.b||rampY(r,s)<5.5))return false;return true;});
  for(let k=0;k<4;k++){const sk=k*(HWY.L1+HWY.A),lo=sk+14,hi=sk+HWY.L1-8-ZL;let end1=lo-40;
    for(const[pref,first]of[[sk+80,true],[sk+HWY.L1-80-ZL,false]]){let best=null;
      for(let d=0;d<=HWY.L1&&!best;d+=6)for(const a of d?[pref+d,pref-d]:[pref]){if(a<Math.max(lo,end1+40)||a>hi)continue;const rs=mk(a,first);if(ok(rs)){best=rs;break;}}
      if(best){HWY.ramps.push(...best);end1=best[0].b;}}}}
/* the zone a carriageway side (sd) is in at s, if any */
function hwyZone(s,sd){s=((s%HWY.len)+HWY.len)%HWY.len;for(const r of HWY.ramps)if(r.sd===sd&&s>=r.a&&s<=r.b)return r;return null;}
/* outer edge of the extra lane at s: tapers from the deck edge to full width over 40 m at both ends of the zone */
const zoneW=(r,s)=>{const t=clamp(Math.min(s-r.a,r.b-s)/40,0,1);return HWY.W+.4+(HWY.AW-HWY.W-.4)*t*t*(3-2*t);};
function rampAt(s,o){if(Math.abs(o)<HWY.W+.2)return null;const r=hwyZone(s,Math.sign(o));return r&&Math.abs(o)<=zoneW(r,s)+.3?r:null;}
/* height of the extra lane: deck height at its deck end, ground at its ground end, an eased slope on the ramp */
const rampY=(r,s)=>{const k=clamp((s-r.s0)/(r.s1-r.s0),0,1),e=k*k*(3-2*k)*.35+k*.65;return HWY.Y*(r.up?e:1-e);};
/* the surface under something at (x,z) that is at height y: the deck / a ramp if it is near enough above, else the ground */
function hwySurf(x,z,y){const o=hwySD(x,z),ao=Math.abs(o);if(ao>HWY.AW+.6)return null;const s=ringS(x,z);let r=null;if(ao>HWY.W+.3){r=rampAt(s,o);if(!r)return null;}
  const g=Math.max(0,heightAt(x,z)),up=r?Math.max(rampY(r,s),g):HWY.Y;
  if(y+1.15>=up&&up>g+.12)return up;return g;}
function hwyNear(x,z){return{d:Math.abs(hwySD(x,z)),s:ringS(x,z)};}
function buildHighway(){const XR=[...ROADX];if(WILD.roads)for(const r of WILD.roads)XR.push(r.P);{const cw=[];for(let z=430;z<540;z+=2)cw.push([0,z]);XR.push(cw);}
  for(const p of HWY.pts){p.gap=false;for(const R of XR){for(let i=0;i<R.length;i+=1){const q=R[i];if(Math.abs(q[0]-p.x)<17&&Math.abs(q[1]-p.z)<17&&hyp(q[0]-p.x,q[1]-p.z)<16){p.gap=true;break;}}if(p.gap)break;}}
  /* beach crossings: openings in both ground rails and the median on the east and south straights, away from the ramp zones, with zebra stripes and a sign */
  {const free=s=>!HWY.ramps.some(r=>s>r.a-25&&s<r.b+25),cs=[];for(let s=0;s<HWY.len;s+=4){const q=hwyAt(s);if(!(q.x>HALF||q.z>HALF))continue;if(Math.abs(q.tx)>.01&&Math.abs(q.tz)>.01)continue;if(!free(s)||HWY.pts.some(p=>p.gap&&Math.abs(p.s-s)<30))continue;if(cs.length&&s-cs[cs.length-1]<140)continue;cs.push(s);}
    for(const p of HWY.pts)if(cs.some(c=>Math.abs(p.s-c)<8))p.gap=true;HWY.beachX=[];HWY.beachS=cs;const parts=[];
    for(const c of cs){const q=hwyAt(c);HWY.beachX.push({x:q.x,z:q.z});for(let o=-HWY.AW+.8;o<HWY.AW-.5;o+=1.3)parts.push({geo:new T.BoxGeometry(Math.abs(q.tx)>.5?4:.6,.03,Math.abs(q.tx)>.5?.6:4),pos:[q.x+q.nx*o,.05,q.z+q.nz*o],color:'#f4f4f2'});
      const sx=q.x+q.nx*(HWY.AW+3)+q.tx*4.5,sz=q.z+q.nz*(HWY.AW+3)+q.tz*4.5,h=Math.atan2(-q.nx,-q.nz);parts.push({geo:new T.CylinderGeometry(.06,.06,2.6,8),pos:[sx,1.3,sz],color:'#8a939c'});
      sign(L('🏖 LỐI RA BIỂN','🏖 TO THE BEACH'),sx-q.nx*.08,2.5,sz-q.nz*.08,h,2.4,.5,{fg:'#ffffff',bg:'#1d7fd1',size:52,w:600,h:120});
      const si=q.x-q.nx*(HWY.AW+3)-q.tx*4.5,sj=q.z-q.nz*(HWY.AW+3)-q.tz*4.5;parts.push({geo:new T.CylinderGeometry(.06,.06,2.6,8),pos:[si,1.3,sj],color:'#8a939c'});sign(L('🏖 LỐI RA BIỂN','🏖 TO THE BEACH'),si+q.nx*.08,2.5,sj+q.nz*.08,h+Math.PI,2.4,.5,{fg:'#ffffff',bg:'#1d7fd1',size:52,w:600,h:120});}
    if(parts.length){const m=new T.Mesh(buildVC(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.6}));m.receiveShadow=Q.shadows;scene.add(m);}}
  hwyZones(s=>HWY.pts[((Math.round(s/2))%HWY.pts.length+HWY.pts.length)%HWY.pts.length].gap);
  const P2=HWY.pts,n=P2.length,Y=HWY.Y,W=HWY.W,WE=W+.4,y0=i=>Math.max(0,heightAt(P2[i].x,P2[i].z)),off=(i,o)=>[P2[i].x+P2[i].nx*o,P2[i].z+P2[i].nz*o];
  const G={rd:new GB(),dk:new GB(),ln:new GB(),lny:new GB(),br:new GB(),by:new GB(),rl:new GB(),ry:new GB(),cn:new GB()};
  const OF=(o,i)=>typeof o==='function'?o(i):o;
  // a horizontal strip between offsets o0..o1 (numbers or functions of i) at height fy(i,o) — skip(i) leaves holes; stop(i) = last point
  const strip=(gb,o0,o1,fy,ts,every,skip)=>{for(let i=0;i<n;i++){const j=(i+1)%n;if(every&&Math.floor(P2[i].s/every)%2)continue;if(skip&&skip(i))continue;const oa0=OF(o0,i),oa1=OF(o1,i),ob0=OF(o0,j),ob1=OF(o1,j);if(Math.abs(oa1-oa0)<.02&&Math.abs(ob1-ob0)<.02)continue;
      const a0=off(i,oa0),a1=off(i,oa1),b0=off(j,ob0),b1=off(j,ob1);
      const v=[[a0[0],fy(i,oa0),a0[1]],[a1[0],fy(i,oa1),a1[1]],[b1[0],fy(j,ob1),b1[1]],[b0[0],fy(j,ob0),b0[1]]];const cr=(v[1][0]-v[0][0])*(v[3][2]-v[0][2])-(v[1][2]-v[0][2])*(v[3][0]-v[0][0]);const q=cr<0?v:[v[0],v[3],v[2],v[1]];
      const s0=P2[i].s/ts,s1=s0+2/ts;gb.quad(q[0],q[1],q[2],q[3],[0,1,0],cr<0?[[0,s0],[1,s0],[1,s1],[0,s1]]:[[0,s0],[0,s1],[1,s1],[1,s0]]);}};
  // a vertical band along offset o (number or function) from fyB to fyT (both sides drawn)
  const band=(gb,o,fyB,fyT,skip)=>{for(let i=0;i<n;i++){if(skip&&skip(i))continue;const j=(i+1)%n,a=off(i,OF(o,i)),b=off(j,OF(o,j));const p0=[a[0],fyB(i),a[1]],p1=[b[0],fyB(j),b[1]],p2=[b[0],fyT(j),b[1]],p3=[a[0],fyT(i),a[1]];
      gb.quad(p0,p1,p2,p3,[P2[i].nx,0,P2[i].nz],[[0,0],[1,0],[1,1],[0,1]]);gb.quad(p1,p0,p3,p2,[-P2[i].nx,0,-P2[i].nz],[[0,0],[1,0],[1,1],[0,1]]);}};
  const gY=i=>y0(i)+.06;
  // ---------- zone lookup per point and side: Z[sd][i] = {r, eo (outer edge), h (lane height), part: 'deck' | 'ramp' | 'ground'} ----------
  const Z={'1':[],'-1':[]};
  for(const r of HWY.ramps)for(let i=Math.ceil(r.a/2);i<=Math.floor(r.b/2);i++){const s=P2[i].s,ry=rampY(r,s),part=s>r.s0&&s<r.s1?'ramp':ry>Y/2?'deck':'ground';
    Z[r.sd][i]={r,eo:zoneW(r,s),ry,h:Math.max(y0(i)+.06,ry+.06),part};}
  const zAt=(sd,i)=>Z[sd][i]||null,zEnd=(sd,i,part)=>{const a=Z[sd][i],b=Z[sd][(i+1)%n];return!!(a&&b&&a.part===part&&b.part===part&&(a.eo>WE+.1||b.eo>WE+.1));};
  const inZ=sd=>i=>!!(Z[sd][i]&&Z[sd][(i+1)%n]);
  const zEo=sd=>i=>{const z=Z[sd][i];return sd*(z?z.eo:WE);},zH=sd=>i=>{const z=Z[sd][i];return z?z.h:Y+.06;};
  const exits=[];for(let i=1;i<N;i++)exits.push(-HALF+i*CELL);const isExit=p=>{const ax=Math.abs(p.x)>Math.abs(p.z);const v=ax?p.z:p.x;return exits.some(e=>Math.abs(v-e)<11)&&Math.abs(Math.abs(ax?p.x:p.z)-HWY.D)<2;};
  // ---------- ground road (+ short paved links to the city streets on the inner side) ----------
  strip(G.rd,-WE,WE,i=>gY(i),10);strip(G.rd,-(HWY.D-HALF-6),-WE,i=>gY(i)-.012,10,0,i=>!isExit(P2[i])||!isExit(P2[(i+1)%n]));
  for(const o of[-1,1])strip(G.lny,o-.08,o+.08,i=>gY(i)+.015,4);
  for(const sd of[-1,1]){strip(G.ln,sd*11.6-.08,sd*11.6+.08,i=>gY(i)+.015,4,0,i=>zEnd(sd,i,'ground'));
    for(const o of[4.3,7.9])strip(G.ln,sd*o-.07,sd*o+.07,i=>gY(i)+.015,4,6);}
  // ---------- deck: slab top, edges, box girder, columns with hammerhead caps ----------
  strip(G.dk,-WE,WE,()=>Y+.06,10);
  for(const o of[-1,1])strip(G.lny,o-.08,o+.08,()=>Y+.072,4);
  for(const sd of[-1,1]){strip(G.ln,sd*11.6-.08,sd*11.6+.08,()=>Y+.072,4,0,i=>zEnd(sd,i,'deck'));for(const o of[4.3,7.9])strip(G.ln,sd*o-.07,sd*o+.07,()=>Y+.072,4,6);}
  strip(G.cn,-WE,WE,()=>Y-.5,10);
  for(const sd of[-1,1])band(G.cn,sd*WE,()=>Y-.5,()=>Y+.06,i=>zEnd(sd,i,'deck'));
  // ---------- the extra lane in each zone: exit lane → ramp → merge lane ----------
  for(const sd of[-1,1]){const sk=i=>!inZ(sd)(i),eo=zEo(sd),hh=zH(sd),zf=(i,o)=>hh(i);
    strip(G.dk,sd*WE,eo,zf,10,0,sk);
    // dashed lane line between the through lanes and the extra lane (deck end / ground end), solid edges on the ramp
    strip(G.ln,sd*12.1-.12,sd*12.1+.12,(i)=>hh(i)+.014,4,3,i=>sk(i)||Z[sd][i].part==='ramp'||!(zEnd(sd,i,'deck')||zEnd(sd,i,'ground')));
    strip(G.ln,i=>eo(i)-sd*.45,i=>eo(i)-sd*.3,(i)=>hh(i)+.014,4,0,i=>sk(i)||Z[sd][i].eo<WE+.6);
    strip(G.ln,sd*12.95-.08,sd*12.95+.08,(i)=>hh(i)+.014,4,0,i=>sk(i)||Z[sd][i].part!=='ramp');
    // underside and fascias where the lane is in the air
    const air=i=>sk(i)||Z[sd][i].ry<.6||Z[sd][(i+1)%n].ry<.6;
    strip(G.cn,sd*WE,eo,(i)=>hh(i)-.55,10,0,air);band(G.cn,eo,i=>hh(i)-.55,i=>hh(i)+.02,air);band(G.cn,sd*(WE+.05),i=>hh(i)-.55,i=>hh(i)+.02,i=>air(i)||Z[sd][i].part!=='ramp');}
  // ---------- columns ----------
  {const parts=[];for(let s=15;s<HWY.len;s+=30){const p=hwyAt(s),gy=Math.max(0,heightAt(p.x,p.z)),i=Math.round(s/2)%n;if(P2[i].gap)continue;const ry=Math.atan2(p.tx,p.tz);
      const col=new T.CylinderGeometry(.85,1,Y-1.6-gy,16);col.scale(1,1,1.6);col.rotateY(ry);parts.push({geo:col,pos:[p.x,gy+(Y-1.6-gy)/2,p.z],color:'#bdb8ae'});
      const cap=new T.BoxGeometry(18,1.3,2.6);cap.rotateY(ry+Math.PI/2);parts.push({geo:cap,pos:[p.x,Y-1.05,p.z],color:'#c9c4ba'});addCol({t:'c',x:p.x,z:p.z,r:.95,hl:0,hwy:1});}
    // the extra lane stands on its own slim columns where it is high enough
    for(const sd of[-1,1])for(let i=0;i<n;i+=8){const z=Z[sd][i];if(!z||z.ry<2.6||z.eo<WE+2||P2[i].gap)continue;const q=off(i,sd*(WE+z.eo)/2),gy=y0(i),hgt=z.ry-.5-gy;
      parts.push({geo:new T.CylinderGeometry(.42,.5,hgt,12),pos:[q[0],gy+hgt/2,q[1]],color:'#bdb8ae'});if(z.ry>5.4)addCol({t:'c',x:q[0],z:q[1],r:.5,hl:0,hwy:1});}
    const pm=new T.Mesh(buildVC(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.85}));pm.castShadow=Q.shadows;pm.receiveShadow=true;scene.add(pm);}
  // ---------- barriers ----------
  const jersey=(o,fy,skip,coll)=>{band(G.br,o-.3,i=>fy(i),i=>fy(i)+.95,skip);band(G.br,o+.3,i=>fy(i),i=>fy(i)+.95,skip);strip(G.br,o-.3,o+.3,(i)=>fy(i)+.95,4,0,skip);strip(G.by,o-.12,o+.12,(i)=>fy(i)+.965,4,0,skip);
    if(coll)for(let i=0;i<n;i++){if(skip&&skip(i))continue;const a=off(i,o);addCol(Object.assign({t:'c',x:a[0],z:a[1],r:.36,hwy:1},coll));}};
  jersey(0,i=>gY(i),i=>P2[i].gap,{hl:0});jersey(0,i=>Y+.06,null,{hl:1});
  // guard rails: metal beam with yellow reflector strips on posts; coll(i) gives the collider level for post i (or false = none)
  const rail=(o,fy,skip,coll,step)=>{const oo=(i,d)=>OF(o,i)+d;band(G.rl,o,i=>fy(i)+.55,i=>fy(i)+.95,skip);band(G.ry,i=>oo(i,.035),i=>fy(i)+.7,i=>fy(i)+.8,i=>(skip&&skip(i))||Math.floor(P2[i].s/4)%2);band(G.ry,i=>oo(i,-.035),i=>fy(i)+.7,i=>fy(i)+.8,i=>(skip&&skip(i))||Math.floor(P2[i].s/4)%2);
    for(let i=0;i<n;i+=1){if(skip&&skip(i))continue;const a=off(i,OF(o,i)),y=fy(i);if(i%2===0){G.rl.quad([a[0]-.08,y,a[1]],[a[0]+.08,y,a[1]],[a[0]+.08,y+1,a[1]],[a[0]-.08,y+1,a[1]],[P2[i].nx,0,P2[i].nz],[[0,0],[1,0],[1,1],[0,1]]);G.rl.quad([a[0],y,a[1]-.08],[a[0],y,a[1]+.08],[a[0],y+1,a[1]+.08],[a[0],y+1,a[1]-.08],[1,0,0],[[0,0],[1,0],[1,1],[0,1]]);}
      if(i%(step||1)===0){const hl=coll(i);if(hl!==false)addCol({t:'c',x:a[0],z:a[1],r:.3,hl,hwy:1});}}};
  for(const sd of[1,-1]){const R=sd*(W+.35),eo=zEo(sd),hh=zH(sd);
    // ground edge rail: open at streets, crossings and where the extra lane is on the ground
    rail(R,i=>gY(i),i=>P2[i].gap||(sd<0&&isExit(P2[i]))||zEnd(sd,i,'ground'),()=>0);
    // deck edge rail: open where the extra lane is at deck level
    rail(R,()=>Y+.06,i=>zEnd(sd,i,'deck'),()=>1);
    // the extra lane: outer rail all along, inner rail along the ramp
    const zs=i=>!inZ(sd)(i)||Z[sd][i].eo<WE+.15,lvl=i=>Z[sd][i].ry>4.5?1:0;
    rail(i=>eo(i)-sd*.05,hh,i=>zs(i)||(Z[sd][i].part==='ground'&&(P2[i].gap||(sd<0&&isExit(P2[i])))),lvl,1);
    rail(sd*12.7,hh,i=>!inZ(sd)(i)||Z[sd][i].part!=='ramp'||Z[sd][(i+1)%n].part!=='ramp',lvl,1);}
  const add=(gb,m,sh)=>{const me=new T.Mesh(gb.geo(),m);me.receiveShadow=true;me.castShadow=!!sh&&Q.shadows;scene.add(me);return me;};
  add(G.rd,ASPH);add(G.dk,ASPH,1);add(G.ln,mat('#f2f0ea',.6));add(G.lny,mat('#f0c43a',.6));add(G.cn,new T.MeshStandardMaterial({color:lin('#c3beb4'),roughness:.9,side:T.DoubleSide}),1);
  add(G.br,new T.MeshStandardMaterial({color:lin('#eceae4'),roughness:.8,side:T.DoubleSide}),1);add(G.by,new T.MeshBasicMaterial({color:lin('#f2c230'),side:T.DoubleSide}));
  add(G.rl,new T.MeshStandardMaterial({color:lin('#e6eaee'),roughness:.25,metalness:.7,side:T.DoubleSide}),1);add(G.ry,new T.MeshBasicMaterial({color:lin('#ffcc00'),side:T.DoubleSide,toneMapped:false}));
  // anything else standing on the ground carriageway or the ground ends of the extra lanes stops blocking it
  const clr=(a)=>query(a[0],a[1],1.2,cl=>{if(cl.hwy||(cl.t==='b'&&(cl.x1-cl.x0)*(cl.z1-cl.z0)>600))return;const hit=cl.t==='c'?hyp(cl.x-a[0],cl.z-a[1])<(cl.r||0)+1.1:a[0]>cl.x0-1.1&&a[0]<cl.x1+1.1&&a[1]>cl.z0-1.1&&a[1]<cl.z1+1.1;if(hit)cl.off=true;});
  for(let i=0;i<n;i+=2){for(let o=-W+.4;o<=W-.4;o+=2.3)clr(off(i,o));for(const sd of[-1,1]){const z=Z[sd][i];if(z&&z.ry<4.5)for(let o=WE+.6;o<z.eo-.3;o+=1.6)clr(off(i,sd*o));}
    if(isExit(P2[i]))for(let o=WE;o<HWY.D-HALF-6;o+=2)clr(off(i,-o));}
  // deck lamps on the median, every 36 m
  {const parts=[],heads=[];for(let s=0;s<HWY.len;s+=36){const p=hwyAt(s),y=Y+.06;parts.push({geo:new T.CylinderGeometry(.1,.14,9,8),pos:[p.x,y+5.4,p.z],color:'#8d949b'});
      for(const sd of[-1,1]){const g=new T.BoxGeometry(.1,.1,3.4);g.rotateY(Math.atan2(p.nx,p.nz));parts.push({geo:g,pos:[p.x+p.nx*sd*1.6,y+9.8,p.z+p.nz*sd*1.6],color:'#8d949b'});heads.push([p.x+p.nx*sd*3.2,y+9.65,p.z+p.nz*sd*3.2]);}}
    const pm=new T.Mesh(buildVC(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.6}));pm.castShadow=Q.shadows;scene.add(pm);
    const hg=new T.BoxGeometry(.7,.14,.35),hm=new T.MeshBasicMaterial({color:lin('#ffe2a8'),toneMapped:false});const im=new T.InstancedMesh(hg,hm,heads.length),o3=new T.Object3D();heads.forEach((h,i)=>{o3.position.set(h[0],h[1],h[2]);o3.updateMatrix();im.setMatrixAt(i,o3.matrix);});scene.add(im);}
  // gantries on the deck (not inside a zone), and zone signs
  const DEST=[[L('SÂN BAY','AIRPORT'),'↓'],[L('CẢNG BẮC','NORTH HARBOR'),'↑'],[L('ĐỒI MÂY','CLOUD HILLS'),'←'],[L('BÃI BIỂN','BEACH'),'→'],[L('TRUNG TÂM','DOWNTOWN'),'•']];
  for(let k=0,s=60;s<HWY.len;s+=210,k++){if(HWY.ramps.some(r=>s>r.a-12&&s<r.b+12))continue;const p=hwyAt(s),y=Y+.06;const parts=[];
    for(const o of[-W-.7,W+.7])parts.push({geo:new T.BoxGeometry(.4,7.2,.4),pos:[p.x+p.nx*o,y+3.6,p.z+p.nz*o],color:'#7b838b'});{const g=new T.BoxGeometry(2*W+1.6,.5,.4);g.rotateY(Math.atan2(p.nx,p.nz)-Math.PI/2);parts.push({geo:g,pos:[p.x,y+7,p.z],color:'#7b838b'});}
    scene.add(new T.Mesh(buildVC(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.6})));const d=DEST[k%DEST.length];
    for(const dir of[1,-1]){const fx=p.tx*dir,fz=p.tz*dir,face=Math.atan2(-fx,-fz);for(const[o,t]of[[-6,'NEXUS EXPRESSWAY'],[6,d[1]+' '+d[0]]]){const oo=o*dir;sign(t,p.x+p.nx*oo-fx*.25,y+6.1,p.z+p.nz*oo-fz*.25,face,7.6,1.5,{fg:'#ffffff',bg:'#0d6b3a',size:56,w:1024,h:200});}}}
  const SO={fg:'#ffffff',bg:'#0d6b3a',size:52,w:768,h:160};
  for(const r of HWY.ramps){const dir=r.dir,face=s=>{const q=hwyAt(s);return Math.atan2(-q.tx*dir,-q.tz*dir);},put=(t,u,y,o)=>{const s=dir>0?r.a+u:r.b-u,q=hwyAt(s);sign(t,q.x+q.nx*r.sd*o,y+2.9,q.z+q.nz*r.sd*o,face(s),4.6,1,SO);};
    const lo=0,hi=Y;
    if(r.on){put(L('↗ LÊN CAO TỐC','↗ ONTO THE EXPRESSWAY'),-30,lo,W+.9);put(L('LÀN NHẬP · NHƯỜNG ĐƯỜNG','MERGE · GIVE WAY'),HWY.ZA+HWY.ZR+6,hi,HWY.AW+.9);}
    else{put(L('↘ LỐI RA 300 M','↘ EXIT 300 M'),-300,hi,W+.9);put(L('↘ LỐI RA','↘ EXIT'),-20,hi,W+.9);put(L('LÀN NHẬP · NHƯỜNG ĐƯỜNG','MERGE · GIVE WAY'),HWY.ZA+HWY.ZR+6,lo,HWY.AW+.9);}}
  HWY.built=true;}
/* highway traffic: 3 through lanes each way on the deck and on the ground; cars in the outer lane sometimes take a ramp */
const HWY_LANES=[2.5,6.1,9.7];
function hwyLaneOff(dir,lane){const outer=(dir>0)===HWY.posOuter;return(outer?1:-1)*HWY_LANES[lane|0];}
function hwySpawn(nearS){const dir=Math.random()<.5?1:-1,deck=Math.random()<.6,s=nearS+rnd(70,Q.cull-10)*(Math.random()<.5?1:-1),lane=Math.random()<.4?0:Math.random()<.55?1:2,sd=hwyLaneOff(dir,0)>0?1:-1;
  if(lane===2&&hwyZone(s,sd))return;const p=hwyAt(s),o=hwyLaneOff(dir,lane),x=p.x+p.nx*o,z=p.z+p.nz*o,y=deck?HWY.Y:Math.max(0,heightAt(x,z));
  if(cars.some(c=>hyp(c.x-x,c.z-z)<12&&Math.abs((c.y||0)-y)<3))return;const c=newCar(pick(['sedan','hatch','suv','sports','coupe','van','pickup','super','muscle','taxi']),x,z,Math.atan2(p.tx*dir,p.tz*dir),'traffic');c.y=y;c.hwy={s,dir,lane,deck,v:rnd(26,34)*(lane===2?.88:lane===1?.96:1),cv:0};c.hwy.cv=c.hwy.v;syncCar(c);}
function hwyAI(c,dt){const H=c.hwy;let want=H.v;const cy=c.y||0,sd=hwyLaneOff(H.dir,0)>0?1:-1;
  if(ACC.on&&ACC.lv===(H.deck?1:0)&&!H.z){let ds=((ACC.s-H.s)*H.dir)%HWY.len;if(ds<0)ds+=HWY.len;if(ds<150)want=Math.min(want,ACC.dir===H.dir?10+ds*.12:17+ds*.1);}
  // the outer lane: decide once per zone whether to leave by the ramp (off at deck level, on at ground level)
  if(!H.z&&H.lane===2){const r=hwyZone(H.s,sd);if(r&&r!==H.zSeen){H.zSeen=r;const u=r.dir>0?H.s-r.a:r.b-H.s;if(u<12&&(r.on?!H.deck:H.deck)&&Math.random()<.55)H.z=r;}}
  let ou=null;if(H.z){const r=H.z,u=r.dir>0?H.s-r.a:r.b-H.s;if(u>=2*HWY.ZA+HWY.ZR){H.deck=r.on;H.z=null;}else{const e=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};ou=9.7+4.7*e(u/45)-4.7*e((u-(2*HWY.ZA+HWY.ZR-45))/45);if(u>HWY.ZA-15&&u<HWY.ZA+HWY.ZR+15)want=Math.min(want,22);}}
  for(const o of cars){if(o===c||Math.abs((o.y||0)-cy)>3)continue;const dx=o.x-c.x,dz=o.z-c.z;if(dx*dx+dz*dz>900)continue;const fx=Math.sin(c.h),fz=Math.cos(c.h),ahead=dx*fx+dz*fz,lat=Math.abs(dx*fz-dz*fx);if(ahead>0&&ahead<26&&lat<2.2)want=Math.min(want,o.hwy&&o.hwy.dir===H.dir?Math.max(0,o.hwy.cv-2+(ahead-10)*.6):Math.max(0,(ahead-8)*1.2));}
  if(HWY.xing!=null&&!H.deck&&!H.z){let ds=((HWY.xing-H.s)*H.dir)%HWY.len;if(ds<0)ds+=HWY.len;if(ds<110)want=Math.min(want,Math.max(0,(ds-13)*.55));}
  if(!P.car&&Math.abs((P.y||0)-cy)<3){const dx=P.x-c.x,dz=P.z-c.z,fx=Math.sin(c.h),fz=Math.cos(c.h),ahead=dx*fx+dz*fz,lat=Math.abs(dx*fz-dz*fx);if(ahead>0&&ahead<24&&lat<2)want=Math.min(want,Math.max(0,(ahead-6)*1.2));}
  H.cv+=(want-H.cv)*Math.min(1,dt*(want<H.cv?3:.8));H.s+=H.cv*dt*H.dir;H.s=((H.s%HWY.len)+HWY.len)%HWY.len;const p=hwyAt(H.s),o=ou!=null?sd*ou:hwyLaneOff(H.dir,H.lane);c.x=p.x+p.nx*o;c.z=p.z+p.nz*o;c.h=Math.atan2(p.tx*H.dir,p.tz*H.dir);c.vf=H.cv;c.vx=Math.sin(c.h)*H.cv;c.vz=Math.cos(c.h)*H.cv;
  const g=Math.max(0,heightAt(c.x,c.z));c.y=H.z?Math.max(g,rampY(H.z,H.s)):H.deck?HWY.Y:g;for(const w of c.wheels||[])w.rotation.x+=H.cv*dt/.34;syncCar(c);susStep(c,dt,H.cv,0);}
function hwyTick(dt){if(!HWY.built)return;const t=P.car||P,nr=hwyNear(t.x,t.z);HWY.nearD=nr.d;if(MPGUEST.on||P.inside)return;accTick(dt);
  const cnt=cars.filter(c=>c.hwy&&c.kind==='traffic').length,want=nr.d<Q.cull?Math.round(Q.traffic*.8):0;if(cnt<want&&Math.random()<dt*4)hwySpawn(nr.s);
  if(nr.d<30){if(!HWY.toldT||time-HWY.toldT>120){HWY.toldT=time;banner(L('Cao tốc Nexus trên cao','Nexus Elevated Expressway'),L('Trên cao 9,5 m · 6 làn đi thẳng · làn ra, nhánh lên/xuống và làn nhập ở mọi phía','Elevated 9.5 m · 6 through lanes · exit lanes, ramps and merge lanes on every side'),2.6);}}}
/* the height a car or a walker should stand at; the deck and ramps only count if you are already up there */
function carY(c){const s=hwySurf(c.x,c.z,c.y||0);return s==null?null:s;}

buildHighway();for(const q of cars.slice())if(q.kind==='parked'&&hwyNear(q.x,q.z).d<19.5)removeCar(q);
for(const H of HOUSES)if(H.lot)for(const q of cars.slice())if(q.kind==='parked'&&q.x>H.lot.x0-1&&q.x<H.lot.x1+1&&q.z>H.lot.z0&&q.z<H.lot.z1)removeCar(q);
/* ===================== ROAD WEAR & TRAFFIC CALMING =====================
   potholes, open holes, patched swells and speed humps on city streets and on the expressway, steel expansion joints on the deck.
   Each one is a small analytic height field kept in an 8 m hash (RFH); the suspension (susStep) samples it under every wheel,
   and the kerb of every city block (.25 m) counts too, so cars bounce over kerbs, humps and potholes. */
var RFH=null;
const RF=[],RFC=8,rfK=(ix,iz)=>(ix+4000)*8000+(iz+4000);
function rfAdd(f){const R=(f.t==='pot'||f.t==='hole')?f.r*1.3:Math.hypot(f.a,f.b);RF.push(f);
  for(let ix=Math.floor((f.x-R)/RFC);ix<=Math.floor((f.x+R)/RFC);ix++)for(let iz=Math.floor((f.z-R)/RFC);iz<=Math.floor((f.z+R)/RFC);iz++){const k=rfK(ix,iz);let L=RFH.get(k);if(!L)RFH.set(k,L=[]);L.push(f);}return f;}
function rfRad(f,th){return f.r*(1+.16*Math.sin(3*th+f.sd)+.09*Math.sin(5*th+f.sd*2.3)+.05*Math.sin(9*th+f.sd*.7));}
function rfH(f,x,z){const dx=x-f.x,dz=z-f.z;
  if(f.t==='pot'||f.t==='hole'){const d2=dx*dx+dz*dz;if(d2>f.r*f.r*1.7)return 0;const k=Math.sqrt(d2)/rfRad(f,Math.atan2(dz,dx));if(k>=1)return 0;return -f.d*(1-Math.pow(k,6));}
  const u=dx*f.tx+dz*f.tz,v=-dx*f.tz+dz*f.tx;if(Math.abs(u)>=f.a||Math.abs(v)>=f.b)return 0;const cu=Math.cos(Math.PI/2*u/f.a);let h=f.h*cu*cu;
  if(f.t==='swell'){const e=clamp((f.b-Math.abs(v))/.6,0,1);h*=e*e*(3-2*e);}return h;}
function rfProf(f,u,v){const cu=Math.cos(Math.PI/2*clamp(u/f.a,-1,1));let h=f.h*cu*cu;if(f.t==='swell'){const e=clamp((f.b-Math.abs(v))/.6,0,1);h*=e*e*(3-2*e);}return h;}
function onWalk(x,z){if(x<-HALF||x>HALF||z<-HALF||z>HALF)return false;const b=blockAt(x,z);return !!b&&b.d!=='river'&&x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&!inCut(b,x,z);}
/* lv 0: the ground (city streets, ground ring, kerbs) · lv 1: the expressway deck · anything else: nothing */
function roadOff(x,z,lv){let h=0;if(RFH){const L=RFH.get(rfK(Math.floor(x/RFC),Math.floor(z/RFC)));if(L)for(const f of L)if(f.lv===lv)h+=rfH(f,x,z);}if(lv===0&&onWalk(x,z))h+=.25;return h;}
function rfHumpAhead(x,z,fx,fz){if(!RFH)return 0;for(const dd of[4,8,12,16]){const hx=x+fx*dd,hz=z+fz*dd,L=RFH.get(rfK(Math.floor(hx/RFC),Math.floor(hz/RFC)));if(L)for(const f of L)if(f.t==='hump'&&rfH(f,hx,hz)>0)return dd;}return 0;}
function buildRoadWear(){RFH=new Map();let rs=20261207;const R0=()=>{rs=(rs*16807)%2147483647;return(rs-1)/2147483646;},RR=(a,b)=>a+R0()*(b-a);
  const W=(s,u,v)=>[s.x+s.tx*u-s.tz*v,s.z+s.tz*u+s.tx*v],humps=[];
  // city street segments between intersections (not the bridges over the river)
  const segs=[];
  for(let j=0;j<=N;j++)for(let i=0;i<N;i++){const x0=road(i)+RW/2,x1=road(i+1)-RW/2;segs.push({x:(x0+x1)/2,z:road(j),tx:1,tz:0,len:x1-x0,d:[j>0?BK(i,j-1).d:'',j<N?BK(i,j).d:'']});}
  for(let i=0;i<=N;i++)for(let j=0;j<N;j++){if(j===RIVER_J)continue;const z0=road(j)+RW/2,z1=road(j+1)-RW/2;segs.push({x:road(i),z:(z0+z1)/2,tx:0,tz:1,len:z1-z0,d:[i>0?BK(i-1,j).d:'',i<N?BK(i,j).d:'']});}
  for(const s of segs){const has=k=>s.d.includes(k),calm=has('school')||has('hospital')||has('res')||has('tube')||has('park'),rough=has('industrial')||has('tube')||has('beach'),lim=s.len/2-7,mine=[];
    const free=(u,v,r)=>mine.every(m=>hyp(m[0]-u,m[1]-v)>m[2]+r+1);
    if(has('school')||has('hospital')||(calm&&R0()<.35)){const u=RR(-8,8);mine.push([u,0,7]);const[x,z]=W(s,u,0);humps.push(rfAdd({t:'hump',x,z,tx:s.tx,tz:s.tz,a:.5,b:6.9,h:.1,lv:0,y:.02}));}
    if(R0()<(rough?.7:.38)){const n=1+Math.floor(R0()*3),side=R0()<.5?-1:1;let u0=RR(-lim,lim),v0=side*RR(1.6,5.6);
      for(let k=0;k<n;k++){const u=clamp(u0+(k?RR(-2.5,2.5):0),-lim,lim),v=clamp(v0+(k?RR(-1.2,1.2):0),-6,6),r=RR(.32,.72);if(Math.abs(v)<.9||!free(u,v,r))continue;mine.push([u,v,r]);const[x,z]=W(s,u,v);
        rfAdd({t:'pot',x,z,r,d:RR(.05,.1),sd:RR(0,6.28),wet:R0()<.28,lv:0,y:.03});}}
    if(R0()<(rough?.15:.06)){const side=R0()<.5?-1:1,u=RR(-lim,lim),v=side*RR(3.2,5.2),r=RR(1.0,1.45);if(free(u,v,r)){mine.push([u,v,r]);const[x,z]=W(s,u,v);rfAdd({t:'hole',x,z,r,d:RR(.16,.23),sd:RR(0,6.28),wet:R0()<.4,lv:0,y:.03});}}
    if(R0()<.14){const side=R0()<.5?-1:1,u=RR(-lim+3,lim-3),v=side*3.5,a=RR(2.6,3.8);if(free(u,v,a)){mine.push([u,v,a]);const[x,z]=W(s,u,v);rfAdd({t:'swell',x,z,tx:s.tx,tz:s.tz,a,b:1.9,h:RR(.1,.16),lv:0,y:.012});}}}
  // the ground ring under the viaduct: potholes, a few holes and swells, never where a ramp leaves the road
  const sgn=()=>R0()<.5?-1:1;
  for(let k=0;k<64;k++){const s=RR(0,HWY.len),o=sgn()*RR(1.9,11.2);if(rampAt(s,o))continue;const p=hwyAt(s),x=p.x+p.nx*o,z=p.z+p.nz*o,y=Math.max(0,heightAt(x,z))+.06,q=R0();
    if(RF.some(f=>f.lv===0&&hyp(f.x-x,f.z-z)<6))continue;
    if(q<.7)rfAdd({t:'pot',x,z,r:RR(.32,.7),d:RR(.05,.1),sd:RR(0,6.28),wet:R0()<.2,lv:0,y:y+.03});
    else if(q<.8)rfAdd({t:'hole',x,z,r:RR(.9,1.3),d:RR(.14,.2),sd:RR(0,6.28),wet:R0()<.3,lv:0,y:y+.03});
    else{const lo=Math.sign(o)*[2.5,6.1,9.7][Math.floor(R0()*3)],x2=p.x+p.nx*lo,z2=p.z+p.nz*lo;rfAdd({t:'swell',x:x2,z:z2,tx:p.tx,tz:p.tz,a:RR(2.6,3.6),b:1.8,h:RR(.08,.13),lv:0,y:y+.012});}}
  // the deck: a steel expansion joint every 32 m and a few worn spots on the through lanes
  const joints=[];for(let s=16;s<HWY.len;s+=32){const p=hwyAt(s);const put=(o,b)=>joints.push(rfAdd({t:'joint',x:p.x+p.nx*o,z:p.z+p.nz*o,tx:p.tx,tz:p.tz,a:.16,b,h:.02,lv:1,y:HWY.Y+.075}));
    put(0,HWY.W+.42);}
  for(let k=0;k<12;k++){const s=RR(0,HWY.len),o=sgn()*RR(.9,3.6),p=hwyAt(s);rfAdd({t:'pot',x:p.x+p.nx*o,z:p.z+p.nz*o,r:RR(.3,.55),d:RR(.04,.07),sd:RR(0,6.28),wet:false,lv:1,y:HWY.Y+.09});}
  /* ---- meshes ---- */
  const potTex=wet=>makeTex(256,256,(g,w,h)=>{const c=w/2,R=w/2;g.clearRect(0,0,w,h);
      for(let k=0;k<7;k++){const a=k/7*6.283+Math.random()*.6;g.strokeStyle='rgba(18,18,18,.55)';g.lineWidth=2;g.beginPath();let x=c+Math.cos(a)*R*.8,y=c+Math.sin(a)*R*.8;g.moveTo(x,y);for(let q=0;q<4;q++){x+=Math.cos(a+rnd(-.6,.6))*R*.05;y+=Math.sin(a+rnd(-.6,.6))*R*.05;g.lineTo(x,y);}g.stroke();}
      const gr=g.createRadialGradient(c,c,0,c,c,R*.86);gr.addColorStop(0,wet?'#29323b':'#4c463f');gr.addColorStop(.62,wet?'#222a31':'#3a3631');gr.addColorStop(.9,'#191919');gr.addColorStop(1,'#202020');
      g.fillStyle=gr;g.beginPath();g.arc(c,c,R*.86,0,6.283);g.fill();
      for(let i=0;i<900;i++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*R*.78,l=Math.random();g.fillStyle=l<.5?`rgba(150,140,125,${rnd(.2,.6)})`:`rgba(0,0,0,${rnd(.2,.5)})`;g.fillRect(c+Math.cos(a)*r,c+Math.sin(a)*r,rnd(1,3.5),rnd(1,3.5));}
      if(wet){g.fillStyle='rgba(160,190,215,.28)';for(let i=0;i<5;i++){g.beginPath();g.ellipse(c+rnd(-30,30),c+rnd(-30,30),rnd(12,40),rnd(3,7),rnd(0,3),0,6.283);g.fill();}}
      g.strokeStyle='rgba(40,40,40,.9)';g.lineWidth=R*.05;g.beginPath();g.arc(c,c,R*.88,0,6.283);g.stroke();},{repeat:false});
  const dec=o=>Object.assign({side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4},o);
  const potM=new T.MeshStandardMaterial(dec({map:potTex(false),roughness:.95})),wetM=new T.MeshStandardMaterial(dec({map:potTex(true),roughness:.15,metalness:.25})),holeM=new T.MeshStandardMaterial(dec({map:potM.map,color:lin('#8c8c8c'),roughness:.95})),holeW=new T.MeshStandardMaterial(dec({map:wetM.map,color:lin('#9a9a9a'),roughness:.12,metalness:.3}));
  const G={pot:new GB(),wet:new GB(),hole:new GB(),holeW:new GB(),hump:new GB(),swell:new GB(),joint:new GB(),rub:new GB()},UP=[0,1,0],EXT=1.18,SEG=26;
  for(const f of RF){if(f.t==='pot'||f.t==='hole'){const gb=f.t==='pot'?(f.wet?G.wet:G.pot):(f.wet?G.holeW:G.hole);let pa=null,ua=null;
      for(let k=0;k<=SEG;k++){const th=k/SEG*6.283,r=rfRad(f,th)*EXT,P3=[f.x+Math.cos(th)*r,f.y,f.z+Math.sin(th)*r],U=[.5+.5*Math.cos(th),.5+.5*Math.sin(th)];
        if(pa)gb.tri([f.x,f.y,f.z],P3,pa,UP,[[.5,.5],U,ua]);pa=P3;ua=U;}}
    else if(f.t==='hump'||f.t==='swell'){const gb=G[f.t],nu=f.t==='hump'?10:14,nv=f.t==='hump'?1:4,nx=-f.tz,nz=f.tx;const pt=(i,j)=>{const u=-f.a+2*f.a*i/nu,v=-f.b+2*f.b*j/nv,x=f.x+f.tx*u+nx*v,z=f.z+f.tz*u+nz*v;return[x,f.y+rfProf(f,u,v),z,u,v];};
      for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1),sl=(b[1]-a[1])/(2*f.a/nu),n=[-f.tx*sl,1,-f.tz*sl],l=Math.hypot(...n),N3=[n[0]/l,n[1]/l,n[2]/l];
        const uv=q=>f.t==='hump'?[q[4]/2,(q[3]+f.a)/(2*f.a)]:[(q[4]+f.b)/(2*f.b),(q[3]+f.a)/(2*f.a)];gb.quad([a[0],a[1],a[2]],[d[0],d[1],d[2]],[c[0],c[1],c[2]],[b[0],b[1],b[2]],N3,[uv(a),uv(d),uv(c),uv(b)]);}}
    else if(f.t==='joint'){const nx=-f.tz,nz=f.tx,q=(gb,ua,ub,y)=>{const A=(u,v)=>[f.x+f.tx*u+nx*v,y,f.z+f.tz*u+nz*v];gb.quad(A(ua,-f.b),A(ua,f.b),A(ub,f.b),A(ub,-f.b),UP,[[0,0],[f.b,0],[f.b,1],[0,1]]);};
      q(G.joint,-.16,.16,f.y);q(G.rub,-.03,-.01,f.y+.004);q(G.rub,.01,.03,f.y+.004);}}
  const stripe=makeTex(128,32,(g,w,h)=>{for(let k=0;k<4;k++){g.fillStyle=k%2?'#141414':'#f2c200';g.fillRect(k*w/4,0,w/4,h);}for(let i=0;i<500;i++){g.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},${rnd(.05,.25)})`;g.fillRect(rnd(0,w),rnd(0,h),2,2);}});
  const patch=makeTex(128,128,(g,w,h)=>{speckle(g,w,h,'#3b3c3f',2600,.35);g.strokeStyle='rgba(120,120,118,.8)';g.lineWidth=4;g.strokeRect(2,2,w-4,h-4);g.strokeStyle='rgba(15,15,15,.5)';g.lineWidth=1.5;for(let k=0;k<5;k++){g.beginPath();g.moveTo(rnd(0,w),rnd(0,h));g.lineTo(rnd(0,w),rnd(0,h));g.stroke();}},{repeat:false});
  const mk=(gb,m)=>{if(!gb.p.length)return;const me=new T.Mesh(gb.geo(),m);me.receiveShadow=Q.shadows;scene.add(me);};
  mk(G.pot,potM);mk(G.wet,wetM);mk(G.hole,holeM);mk(G.holeW,holeW);
  mk(G.hump,new T.MeshStandardMaterial({side:T.DoubleSide,map:stripe,roughness:.7,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
  mk(G.swell,new T.MeshStandardMaterial({side:T.DoubleSide,map:patch,roughness:.92,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));
  mk(G.joint,new T.MeshStandardMaterial({side:T.DoubleSide,color:lin('#9aa1a8'),metalness:.85,roughness:.35,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));mk(G.rub,new T.MeshStandardMaterial({side:T.DoubleSide,color:lin('#0d0d0d'),roughness:.9}));
  // a warning sign 14 m before every speed hump, on the right of each direction of travel
  const sT=makeTex(128,176,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#d62828';g.beginPath();g.moveTo(w/2,4);g.lineTo(w-4,112);g.lineTo(4,112);g.closePath();g.fill();g.fillStyle='#ffffff';g.beginPath();g.moveTo(w/2,22);g.lineTo(w-20,102);g.lineTo(20,102);g.closePath();g.fill();
    g.fillStyle='#111';g.beginPath();g.ellipse(w/2,90,26,14,0,Math.PI,0);g.fill();g.fillRect(28,89,72,4);g.fillStyle='#ffffff';g.fillRect(2,120,w-4,52);g.strokeStyle='#111';g.lineWidth=3;g.strokeRect(3,121,w-6,50);
    g.fillStyle='#111';g.font='700 20px Inter,Arial,sans-serif';g.textAlign='center';g.fillText(L('GỜ GIẢM','SPEED'),w/2,143);g.fillText(L('TỐC','HUMP'),w/2,165);},{repeat:false});
  const SG=new GB(),PL=[];
  for(const f of humps)for(const dir of[1,-1]){const nx=-f.tz,nz=f.tx,fx=f.tx*dir,fz=f.tz*dir,rx=-fz,rz=fx;// rx,rz: the right-hand side of a car going (fx,fz)
    const bx=f.x-fx*14+rx*7.7,bz=f.z-fz*14+rz*7.7;if(!onWalk(bx,bz))continue;
    const w=.62,hh=.85,y0=1.55,tx=-rx,tz=-rz;// the plate faces the oncoming car (-fx,-fz)
    const A=[bx-tx*w/2,y0,bz-tz*w/2],B=[bx+tx*w/2,y0,bz+tz*w/2],C=[bx+tx*w/2,y0+hh,bz+tz*w/2],D=[bx-tx*w/2,y0+hh,bz-tz*w/2];SG.quad(A,B,C,D,[-fx,0,-fz],[[0,0],[1,0],[1,1],[0,1]]);
    PL.push({geo:new T.CylinderGeometry(.035,.035,2.45,6),pos:[bx+fx*.03,.25+1.22,bz+fz*.03],color:'#8d949b'});}
  if(SG.p.length){const me=new T.Mesh(SG.geo(),new T.MeshStandardMaterial({map:sT,transparent:true,alphaTest:.4,side:T.DoubleSide,roughness:.6}));scene.add(me);}
  if(PL.length)scene.add(new T.Mesh(buildVC(PL),new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.5})));
  RF.humps=humps.length;}
buildRoadWear();

/* ---------- suspension: four corner springs with dampers and bump stops, sampled along the path so nothing is skipped at speed ---------- */
function susStep(c,dt,vf,yaw){const m=c.m;if(!m||!m.bg||dt<=0)return 0;const s=c.spec,bike=!!s.bike;
  const sp=c.sus||(c.sus={y:0,yv:0,p:0,pv:0,r:0,rv:0,lv:vf,g:[0,0,0,0],hitT:0,on:false});const acc=clamp((vf-sp.lv)/dt,-60,60);sp.lv=vf;
  const cp=camera.position;if(c!==P.car&&(!c.mesh.visible||Math.abs(c.x-cp.x)+Math.abs(c.z-cp.z)>150)){if(sp.on){sp.on=false;sp.y=sp.yv=sp.p=sp.pv=sp.r=sp.rv=0;sp.g=[0,0,0,0];m.bg.position.y=0;m.bg.rotation.x=m.bg.rotation.z=0;if(!bike)for(const w of c.wheels)if(w.parent)w.parent.position.y=s.wr;}return 0;}
  sp.on=true;const yc=c.y||0,lv=yc>.25?(yc>HWY.Y-.6?1:-1):0,hw=bike?0:s.w/2-.13,wz=s.wz,ch=Math.cos(c.h),sh=Math.sin(c.h);
  const WH=bike?[[0,1],[0,-1]]:[[-1,1],[1,1],[-1,-1],[1,-1]],nW=WH.length;
  const x1=c.x,z1=c.z,x0=x1-(c.vx||0)*dt,z0=z1-(c.vz||0)*dt,dist=Math.hypot(x1-x0,z1-z0),n=clamp(Math.ceil(Math.max(dt*90,dist/.18)),1,c===P.car?24:6),h=dt/n;
  // soft, well-damped springs (about 1.6 Hz, damping ratio ~0.55); when a wheel runs out of travel the body is lifted with it (no launch)
  const K=bike?90:105,C=bike?9:11,TR=.07,EX=.14,IP=.8,pT=clamp(-acc*.0022,-.03,.035),rT=bike?clamp(c.steer*Math.min(1,Math.abs(vf)/8)*1.2,-.6,.6):clamp(-vf*yaw*.006,-.04,.04);
  let imp=0,deep=0;const g=sp.g,gv=[0,0,0,0];
  for(let k=1;k<=n;k++){const f=k/n,px=x0+(x1-x0)*f,pz=z0+(z1-z0)*f;let fy=0,fp=0,fr=0;
    for(let i=0;i<nW;i++){const sx=WH[i][0],sz=WH[i][1],lx=sx*hw,lz=sz*wz,wx=px+lx*ch+lz*sh,wzz=pz-lx*sh+lz*ch;
      const gn=lv<0?0:roadOff(wx,wzz,lv);gv[i]=clamp((gn-g[i])/h,-3,3);g[i]=gn;if(gn<-.12)deep++;
      const a=-sz*wz,b=sx*hw,cy=sp.y+a*sp.p+b*sp.r,cv=sp.yv+a*sp.pv+b*sp.rv,comp=gn-cy;
      const F=comp<-EX?-9.8:K*comp+C*(gv[i]-cv);fy+=F;fp+=F*a;fr+=F*b;}
    const yA=fy/nW,pA=fp/(nW*wz*wz*IP)+K/IP*pT;sp.yv+=yA*h;sp.pv+=pA*h;
    if(bike)sp.rv+=((rT-sp.r)*40-sp.rv*12)*h;else sp.rv+=(fr/(nW*hw*hw*IP)+K/IP*rT)*h;
    sp.yv=clamp(sp.yv,-2.5,2.5);sp.pv=clamp(sp.pv,-1.2,1.2);if(!bike)sp.rv=clamp(sp.rv,-1.2,1.2);
    sp.y+=sp.yv*h;sp.p+=sp.pv*h;sp.r+=sp.rv*h;
    // travel limit: a corner may not sink more than TR below its wheel; lift it there and take away the closing speed
    for(let pass=0;pass<2;pass++)for(let i=0;i<nW;i++){const sx=WH[i][0],sz=WH[i][1],a=-sz*wz,b=bike?0:sx*hw,cy=sp.y+a*sp.p+b*sp.r,d=g[i]-cy-TR;if(d<=0)continue;
      const W2=1+1/IP+(bike?0:1/IP),cv=sp.yv+a*sp.pv+b*sp.rv,rel=Math.max(0,gv[i]-cv);if(rel>1)imp=Math.max(imp,rel);
      sp.y+=d/W2;sp.p+=a/(wz*wz*IP)*d/W2;if(!bike)sp.r+=b/(hw*hw*IP)*d/W2;
      sp.yv+=rel/W2*.9;sp.pv+=a/(wz*wz*IP)*rel/W2*.9;if(!bike)sp.rv+=b/(hw*hw*IP)*rel/W2*.9;}}
  sp.y=clamp(sp.y,-.15,.4);sp.p=clamp(sp.p,-.1,.1);sp.r=bike?sp.r:clamp(sp.r,-.08,.08);
  m.bg.position.y=sp.y;m.bg.rotation.x=sp.p;m.bg.rotation.z=sp.r;
  if(!bike)for(let i=0;i<4;i++){const w=c.wheels[i];if(!w||!w.parent)continue;const a=-WH[i][1]*wz,b=WH[i][0]*hw,cy=sp.y+a*sp.p+b*sp.r;w.parent.position.y=s.wr+Math.max(g[i],cy-EX);}
  if(c===P.car&&imp>1&&time-sp.hitT>.14){sp.hitT=time;sfx(imp>2.4?'clunk':'thump');cam.shake=Math.max(cam.shake,Math.min(.12,imp*.025));}
  return deep;}

/* ===================== EXPRESSWAY ACCIDENTS =====================
   every few minutes two cars crash on the outer lanes of the expressway (on the deck or on the ground ring) a few hundred metres from you.
   A police car comes with its siren and puts out cones while an officer waves traffic past, an ambulance comes for the injured,
   then the ambulance and the police leave and the wrecks are towed away when you are not looking. */
const ACC={on:false,next:rnd(45,90),objs:[],hum:[],cones:[],veh:[],wrecks:[],told:false};
let ACCG=null;
function accGeo(){if(ACCG)return ACCG;const cone=buildVC([{geo:new T.ConeGeometry(.17,.62,14),pos:[0,.34,0],color:'#ff6a13'},{geo:new T.CylinderGeometry(.115,.135,.1,14),pos:[0,.38,0],color:'#f4f4f4'},{geo:new T.CylinderGeometry(.075,.09,.08,14),pos:[0,.52,0],color:'#f4f4f4'},{geo:new T.BoxGeometry(.42,.04,.42),pos:[0,.02,0],color:'#1a1a1a'}]);
  const str=buildVC([{geo:new T.BoxGeometry(.62,.08,1.95),pos:[0,.78,0],color:'#c9ced4'},{geo:new T.BoxGeometry(.58,.12,1.85),pos:[0,.88,0],color:'#f7f7f5'},{geo:new T.BoxGeometry(.6,.05,1.2),pos:[0,.96,-.3],color:'#e76f51'},{geo:new T.BoxGeometry(.5,.14,.4),pos:[0,.98,.7],color:'#ffffff'},
    ...[[-.25,.8],[.25,.8],[-.25,-.8],[.25,-.8]].flatMap(([x,z])=>[{geo:new T.CylinderGeometry(.025,.025,.7,6),pos:[x,.4,z],color:'#9aa1a8'},{geo:new T.CylinderGeometry(.06,.06,.04,10).rotateZ(Math.PI/2),pos:[x,.06,z],color:'#111'}])]);
  const sign=new T.MeshBasicMaterial({map:textTex(L('⚠ TAI NẠN · ĐI CHẬM','⚠ ACCIDENT · SLOW DOWN'),{fg:'#111',bg:'#ffcf33',size:52,w:512,h:110}),side:T.DoubleSide,toneMapped:false});
  const oil=new T.MeshStandardMaterial({map:makeTex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);const gr=g.createRadialGradient(w/2,h/2,4,w/2,h/2,w/2);gr.addColorStop(0,'rgba(8,8,10,.85)');gr.addColorStop(.7,'rgba(15,15,20,.55)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);},{repeat:false}),transparent:true,depthWrite:false,roughness:.08,metalness:.4,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
  return ACCG={cone,str,sign,oil,coneM:new T.MeshStandardMaterial({vertexColors:true,roughness:.6})};}
function accPos(s,o){const p=hwyAt(s),x=p.x+p.nx*o,z=p.z+p.nz*o;return{x,z,y:ACC.lv?HWY.Y:Math.max(0,heightAt(x,z)),h:Math.atan2(p.tx*ACC.dir,p.tz*ACC.dir),p};}
function accHuman(look,s,o,face,pose){const q=accPos(s,o),H=makeHuman(look);H.root.position.set(q.x,q.y+.06,q.z);H.root.rotation.y=q.h+face;H.armL.rotation.x=H.armR.rotation.x=-.08;H.elL.rotation.x=H.elR.rotation.x=-.2;ACC.hum.push({H,pose:pose||'',ph:Math.random()*6});return H;}
function accObj(o){scene.add(o);ACC.objs.push(o);return o;}
function accSpot(nearS,lv){const n=HWY.pts.length;for(let k=0;k<60;k++){const dir=Math.random()<.5?1:-1,s=((nearS+(Math.random()<.5?1:-1)*rnd(230,380))%HWY.len+HWY.len)%HWY.len,sd=((dir>0)===HWY.posOuter)?1:-1;let ok=true;
    for(let q=-80;q<=80;q+=8){const sq=((s+q)%HWY.len+HWY.len)%HWY.len;if(hwyZone(sq,sd)){ok=false;break;}const pi=HWY.pts[(Math.round((s+q)/2)%n+n)%n];if(!lv&&Math.abs(q)<50&&pi&&pi.gap){ok=false;break;}}if(ok)return{s,dir,sd};}return null;}
function accStart(){const t=P.car||P,nr=hwyNear(t.x,t.z),lv0=(t.y||0)>4.5?1:(Math.random()<.55?1:0);let lv=lv0,sp=accSpot(nr.s,lv);if(!sp&&!lv){lv=1;sp=accSpot(nr.s,1);}if(!sp)return false;
  Object.assign(ACC,{on:true,s:sp.s,dir:sp.dir,sd:sp.sd,lv,t:0,phase:'crash',told:false,objs:[],hum:[],cones:[],veh:[],wrecks:[],sirT:{},leaveT:0,flash:0,copsGone:false,lt:0});
  const{s:S,dir,sd}=ACC,G=accGeo();
  for(const[ds,o,yaw,type]of[[0,sd*9.4,.85,pick(['sedan','hatch','suv','coupe','minivan'])],[dir*5.8,sd*7.3,-2.5,pick(['sedan','pickup','van','taxi','hatch'])]]){const q=accPos(S+ds,o),c=newCar(type,q.x,q.z,q.h+yaw*dir,'wreck');c.y=q.y;c.hp=22;c.noEnter=true;c.driver=false;c.m.bg.rotation.z=.035*sd;syncCar(c);{const f=ACC.wrecks.length?-1:1,hx=Math.sin(c.h),hz=Math.cos(c.h),L2=(c.spec.len||4.5)/2;dentCar(c,c.x+hx*L2*f+hz*.5,c.z+hz*L2*f-hx*.5,22);dentCar(c,c.x+hx*L2*f*.8-hz*.4,c.z+hz*L2*f*.8+hx*.4,16);}ACC.wrecks.push(c);}
  const q0=accPos(S+dir*2.6,sd*8.6),deb=[];for(let k=0;k<34;k++){const a=rnd(0,6.28),r=rnd(.3,4.5),gl=k%3===0;deb.push({geo:new T.BoxGeometry(gl?rnd(.04,.1):rnd(.12,.5),gl?.015:rnd(.03,.1),gl?rnd(.04,.1):rnd(.1,.4)).rotateY(rnd(0,3)),pos:[Math.cos(a)*r,.03,Math.sin(a)*r],color:gl?'#bfe3ef':pick(['#1b1d21','#2b2e33','#55585e','#8b9096',ACC.wrecks[k%2].color||'#777'])});}
  const dm=accObj(new T.Mesh(buildVC(deb),new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.3})));dm.position.set(q0.x,q0.y+.04,q0.z);
  for(const[ds,o,r]of[[dir*1.5,sd*8.4,1.4],[dir*5,sd*7.6,.9]]){const q=accPos(S+ds,o),me=accObj(new T.Mesh(new T.PlaneGeometry(r*2,r*1.5).rotateX(-Math.PI/2),G.oil));me.position.set(q.x,q.y+.075,q.z);me.rotation.y=rnd(0,3);}
  ACC.x=q0.x;ACC.z=q0.z;ACC.y=q0.y;return true;}
/* emergency vehicles drive in on the through lane (o 2.5), slide over to their spot, park, and later leave the same way */
function accVeh(kind,delay){ACC.veh.push({kind,delay,st:'wait'});}
function accVehGo(v){const{s:S,dir,sd}=ACC,type=v.kind==='amb'?'ambulance':'police';v.s=S-dir*rnd(320,380);v.o=sd*2.5;v.v=24;v.tS=v.kind==='amb'?S+dir*15:S-dir*15;v.tO=sd*(v.kind==='amb'?8.9:8.5);
  const q=accPos(v.s,v.o),c=newCar(type,q.x,q.z,q.h,'acc',type==='ambulance'?'#f4f5f7':undefined);c.y=q.y;c.driver=false;c.noRob=true;v.c=c;v.st='in';v.siren=true;
  if(type==='police'){v.bars=[];c.m.bg.traverse(o=>{if(o.material===BAR.r||o.material===BAR.b)v.bars.push(o);});}else v.bars=c.m.bg.userData.amb||[];}
function accVehMove(v,dt){const{dir,sd}=ACC,c=v.c;let want=v.st==='out'?30:26,rem=v.st==='in'?(v.tS-v.s)*dir:1e9;
  if(v.st==='in'){if(rem<80){const k=clamp(1-rem/80,0,1),e=k*k*(3-2*k);v.o=sd*2.5+(v.tO-sd*2.5)*e;want=Math.min(want,Math.max(1.2,rem*.42));}if(rem<.35){v.st='park';v.v=0;accArrive(v);return;}}
  if(v.st==='out'){v.run=(v.run||0)+v.v*dt;const k=clamp(v.run/45,0,1);v.o=v.o0+(sd*2.5-v.o0)*k*k*(3-2*k);}
  const fx=Math.sin(c.h),fz=Math.cos(c.h);for(const o of cars){if(o===c||Math.abs((o.y||0)-(c.y||0))>3)continue;const dx=o.x-c.x,dz=o.z-c.z;if(dx*dx+dz*dz>1200)continue;const ah=dx*fx+dz*fz,lat=Math.abs(dx*fz-dz*fx);if(ah>0&&ah<32&&lat<2.3)want=Math.min(want,Math.max(0,(ah-9)*1.1));}
  v.v+=(want-v.v)*Math.min(1,dt*(want<v.v?2.5:.7));v.s+=v.v*dt*dir;const q=accPos(v.s,v.o),px=c.x,pz=c.z;c.x=q.x;c.z=q.z;c.y=q.y;const mv=hyp(c.x-px,c.z-pz);if(mv>.02)c.h=Math.atan2(c.x-px,c.z-pz);
  c.vf=v.v;c.vx=Math.sin(c.h)*v.v;c.vz=Math.cos(c.h)*v.v;for(const w of c.wheels||[])w.rotation.x+=v.v*dt/(c.spec.wr||.36);syncCar(c);susStep(c,dt,v.v,0);}
function accArrive(v){const{s:S,dir,sd}=ACC,G=accGeo();v.c.h=accPos(v.tS,v.tO).h-(v.kind==='amb'?0:.12*sd*dir);syncCar(v.c);
  if(v.kind==='police'){v.siren=false;
    const pts=[];for(let d=-58;d<=-26;d+=4){const k=(d+58)/32;pts.push([d,11.3-(11.3-5.1)*k]);}for(let d=-22;d<=26;d+=6)pts.push([d,5.1]);for(let d=30;d<=42;d+=4)pts.push([d,5.1+(d-26)/16*6]);
    for(const[d,o]of pts){const q=accPos(S+dir*d,sd*o),me=accObj(new T.Mesh(G.cone,G.coneM));me.position.set(q.x,q.y+.06,q.z);me.castShadow=Q.shadows;ACC.cones.push({m:me,y0:q.y+.06,vx:0,vy:0,vz:0,fly:false});}
    {const q=accPos(S-dir*72,sd*11.1),g=new T.Group();g.position.set(q.x,q.y+.06,q.z);g.rotation.y=q.h+Math.PI;const pl=new T.Mesh(new T.PlaneGeometry(1.9,.42),G.sign);pl.position.y=1.15;pl.rotation.x=-.12;g.add(pl);
      for(const x of[-.75,.75]){const lg=new T.Mesh(new T.BoxGeometry(.05,1.1,.05),mat('#2b2b2b'));lg.position.set(x,.52,.12);lg.rotation.x=.18;g.add(lg);}accObj(g);}
    accHuman(randomLook('cop'),S-dir*36,sd*6.3,Math.PI,'wave');accHuman(randomLook('cop'),S+dir*1,sd*11.3,-Math.PI/2*sd*dir,'talk');}
  else{v.siren=false;const look=()=>Object.assign(randomLook('ped'),{shirt:'#f4f6f8',pants:'#1f5f8b',jacket:null,cap:null,skirt:false,sleeve:true});
    accHuman(look(),S+dir*8.2,sd*10.4,Math.PI,'kneel');accHuman(look(),S+dir*9.6,sd*11.4,Math.PI-.4*sd,'');const q=accPos(S+dir*9,sd*9.8),st=accObj(new T.Mesh(G.str,new T.MeshStandardMaterial({vertexColors:true,roughness:.5,metalness:.2})));st.position.set(q.x,q.y+.06,q.z);st.rotation.y=q.h+.3;
    ACC.phase='scene';ACC.leaveT=rnd(55,85);}}
function accSiren(kind,vol){const a=sfxAC;if(!a||!active||vol<.01)return;const t=a.currentTime,o=a.createOscillator(),f=a.createBiquadFilter(),g=a.createGain();o.type='square';f.type='lowpass';f.frequency.value=1800;
  const hi=kind==='amb'?960:880,lo=kind==='amb'?770:660;for(let k=0;k<2;k++){o.frequency.setValueAtTime(hi,t+k*.5);o.frequency.setValueAtTime(lo,t+k*.5+.25);}
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.04);g.gain.setValueAtTime(vol,t+.94);g.gain.exponentialRampToValueAtTime(.0001,t+1);o.connect(f);f.connect(g);g.connect(a.out);o.start(t);o.stop(t+1.02);}
function accClear(){for(const o of ACC.objs)scene.remove(o);for(const h of ACC.hum){scene.remove(h.H.root);h.H.root.traverse(o=>{if(o.geometry&&o.material===HUMAT)o.geometry.dispose();});}
  for(const c of ACC.wrecks)if(cars.includes(c)&&c!==P.car){c.noEnter=false;c.m.bg.rotation.z=0;removeCar(c);}
  for(const v of ACC.veh)if(v.c&&cars.includes(v.c)&&v.c!==P.car){for(const b of v.bars||[])b.visible=true;removeCar(v.c);}
  if(ACC.pl){scene.remove(ACC.pl);ACC.pl=null;}Object.assign(ACC,{on:false,objs:[],hum:[],cones:[],veh:[],wrecks:[],next:time+rnd(150,280)});}
function accSeen(x,y,z){const v=_accV.set(x,y+1,z).project(camera);return v.z<1&&Math.abs(v.x)<1.15&&Math.abs(v.y)<1.15;}
const _accV=new T.Vector3();
function accTick(dt){const t=P.car||P;
  if(!ACC.on){if(time<ACC.next||!HWY.built)return;const nr=hwyNear(t.x,t.z);if(nr.d>320){ACC.next=time+20;return;}if(!accStart()){ACC.next=time+30;return;}accVeh('police',rnd(7,11));accVeh('amb',rnd(19,25));return;}
  ACC.t+=dt;const dP=hyp(t.x-ACC.x,t.z-ACC.z);if(dP>1100){accClear();return;}
  if(!ACC.told&&dP<420&&Math.abs((t.y||0)-ACC.y)<4){ACC.told=true;banner(L('⚠ Tai nạn phía trước','⚠ Accident ahead'),L('Làn ngoài bị chặn · giảm tốc độ, đi làn trong','Outer lanes closed · slow down and keep to the inner lane'),3);}
  for(const v of ACC.veh){if(v.c&&v.c===P.car){v.gone=true;continue;}if(v.gone)continue;
    if(v.st==='wait'){if(ACC.t>=v.delay)accVehGo(v);continue;}if(v.st==='in'||v.st==='out')accVehMove(v,dt);
    if(v.st==='out'&&(v.run>650||hyp(v.c.x-P.x,v.c.z-P.z)>Q.cull+60)){for(const b of v.bars||[])b.visible=true;removeCar(v.c);v.gone=true;continue;}
    const on=Math.floor(time*6+(v.kind==='amb'?1:0))%2===0;if(v.bars)v.bars.forEach((b,i)=>b.visible=(i%2===0)===on);
    if(v.siren){v.sT=(v.sT||0)-dt;if(v.sT<=0){v.sT=1;const d=hyp(v.c.x-P.x,v.c.z-P.z);if(d<320)accSiren(v.kind,.14*Math.pow(1-d/320,2));}}}
  // one flashing light for the whole scene, on the parked police car
  const pv=ACC.veh.find(v=>v.kind==='police'&&v.st==='park'&&!v.gone);if(pv&&!ACC.pl){ACC.pl=new T.PointLight(0xff2a2a,0,26,2);scene.add(ACC.pl);}
  if(ACC.pl){if(pv){ACC.pl.position.set(pv.c.x,(pv.c.y||0)+2.2,pv.c.z);const on=Math.floor(time*6)%2===0;ACC.pl.color.setHex(on?0xff2a2a:0x2a5bff);ACC.pl.intensity=2.6;}else{scene.remove(ACC.pl);ACC.pl=null;}}
  for(const h of ACC.hum){const H=h.H,ph=time*4+h.ph;if(h.pose==='wave'){H.armR.rotation.x=-1.5;H.armR.rotation.z=-.3+Math.sin(ph*1.3)*.55;H.elR.rotation.x=-.3;}
    else if(h.pose==='talk'){H.armL.rotation.x=-.5+Math.sin(ph*.7)*.2;H.elL.rotation.x=-1.1;H.head&&(H.head.rotation.y=Math.sin(ph*.3)*.4);}
    else if(h.pose==='kneel'){H.hips.position.y=.55;H.legL.rotation.x=-1.4;H.knL.rotation.x=1.45;H.legR.rotation.x=.1;H.knR.rotation.x=1.5;H.spine.rotation.x=.5;H.armL.rotation.x=H.armR.rotation.x=-.9+Math.sin(ph)*.12;}}
  // cones a car drives into fly off and lie on the road
  const pc=P.car;for(const k of ACC.cones){const m=k.m;if(k.fly){k.vy-=9.8*dt;m.position.x+=k.vx*dt;m.position.y+=k.vy*dt;m.position.z+=k.vz*dt;m.rotation.x+=dt*7;k.vx*=1-dt*.8;k.vz*=1-dt*.8;if(m.position.y<=k.y0&&k.vy<0){m.position.y=k.y0+.15;k.fly=false;k.down=true;m.rotation.set(Math.PI/2,m.rotation.y,0);}continue;}
    if(pc&&!k.down&&Math.abs((pc.y||0)-ACC.y)<2&&hyp(pc.x-m.position.x,pc.z-m.position.z)<1.25&&Math.abs(pc.vf||0)>1.5){k.fly=true;k.vx=pc.vx*.9+rnd(-1,1);k.vz=pc.vz*.9+rnd(-1,1);k.vy=rnd(2,4.5);sfx('bounce');}}
  if(ACC.phase==='scene'){ACC.leaveT-=dt;if(ACC.leaveT<=0){ACC.phase='leaving';ACC.lt=0;const a=ACC.veh.find(v=>v.kind==='amb');if(a&&!a.gone&&a.st==='park'){a.st='out';a.o0=a.o;a.run=0;a.siren=true;}
      ACC.hum=ACC.hum.filter(h=>{if(h.pose==='kneel'||(h.H.root.position&&h.pose==='')){scene.remove(h.H.root);return false;}return true;});for(const o of ACC.objs.slice())if(o.geometry===accGeo().str){scene.remove(o);}}}
  else if(ACC.phase==='leaving'){ACC.lt+=dt;if(ACC.lt>9&&!ACC.copsGone){ACC.copsGone=true;for(const h of ACC.hum)scene.remove(h.H.root);ACC.hum=[];for(const k of ACC.cones)scene.remove(k.m);ACC.cones=[];const p=ACC.veh.find(v=>v.kind==='police');if(p&&!p.gone&&p.st==='park'){p.st='out';p.o0=p.o;p.run=0;}}
    if(ACC.copsGone&&ACC.lt>24&&(ACC.veh.every(v=>v.gone||v.st==='wait')||ACC.lt>90)){const vis=ACC.wrecks.some(c=>cars.includes(c)&&accSeen(c.x,c.y||0,c.z));if(!vis||dP>220){ACC.copsGone=false;accClear();}}}}

for(const c of cars)c.driver=false;
MK.bank.position.set(SP.bank.door.x,.27,SP.bank.door.z);MK.house.position.set(SP.house.door.x,.27,SP.house.door.z);
bag=makeBag(SP.house.bag.x,SP.house.bag.z);
spawnAt(SP.house.door.x,SP.house.door.z-1.5,0);
placeGivers();
for(let k=0;k<Q.traffic;k++)spawnTraffic(false);
for(let k=0;k<Q.peds;k++)spawnPed();
paintLights(0);
todApply();weatherApply();
if(save.outfit!=='base'||save.cap)rebuildPlayer();

/* ---------- HUD ---------- */
const css=document.createElement('style');css.textContent=`
.nc{position:absolute;inset:0;pointer-events:none;font-family:Inter,system-ui,sans-serif;color:#fff}
.nc *{box-sizing:border-box}
.nc [hidden]{display:none!important}
.nc-tr{position:absolute;right:18px;top:62px;text-align:right;display:grid;gap:2px;justify-items:end}
.nc-money{font:400 40px Impact,Haettenschweiler,"Arial Narrow Bold","Oswald",sans-serif;letter-spacing:.04em;color:#4fae4a;-webkit-text-stroke:2px #0a0a0a;text-shadow:0 2px 0 #000;paint-order:stroke fill;font-variant-numeric:tabular-nums}
.nc-dirty{font:600 15px Inter,sans-serif;color:#7dffa0;-webkit-text-stroke:.8px #0a0a0a;paint-order:stroke fill}
.nc-stars{font-size:28px;letter-spacing:2px;color:#f2c230;-webkit-text-stroke:1.4px #000;paint-order:stroke fill}
.nc-stars i{font-style:normal;color:rgba(255,255,255,.28)}.nc-stars i.on{color:#fff}
.nc-stars.blink i.on{animation:ncb .6s steps(2) infinite}@keyframes ncb{50%{opacity:.3}}
.nc-fist{min-width:44px;height:44px;padding:0 10px;border-radius:10px;background:rgba(0,0,0,.45);display:flex;align-items:center;gap:6px;justify-content:center;font:700 14px Inter,sans-serif;margin-top:4px;pointer-events:auto;cursor:pointer}.nc-fist .e{font-size:22px}
.nc-lock{position:absolute;left:50%;top:64px;transform:translateX(-50%);background:rgba(0,0,0,.62);color:#fff;font:600 13px Inter,sans-serif;padding:8px 14px;border-radius:999px;pointer-events:none;white-space:nowrap}
.nc-cross{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border:2px solid rgba(255,255,255,.9);border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.5)}.nc-cross{transition:transform .15s,border-color .1s,opacity .15s;opacity:.55}.nc-cross.aim{transform:scale(1.35);opacity:1}.nc-cross.hot{border-color:#ff3b47;box-shadow:0 0 0 1px rgba(0,0,0,.5),0 0 12px rgba(255,59,71,.8)}.nc-cross.hot::after{background:#ff3b47}.nc-cross::after{content:'';position:absolute;left:50%;top:50%;width:3px;height:3px;margin:-1.5px;background:#fff;border-radius:50%}
.nc-mini{position:absolute;left:18px;bottom:18px;width:230px}
.nc-mini canvas{display:block;width:230px;height:150px;border-radius:10px;border:2px solid rgba(0,0,0,.6);box-shadow:0 4px 18px rgba(0,0,0,.35)}
.nc-ar{height:5px!important;margin-top:3px!important}.nc-ar i{background:#5aa9ff!important}
.nc-hp{height:8px;margin-top:6px;border-radius:4px;background:rgba(0,0,0,.55);overflow:hidden}.nc-hp i{display:block;width:100%;height:100%;background:linear-gradient(180deg,#e0473b,#a8231b);transform-origin:left center;transition:transform .2s}
.nc-help{position:absolute;left:18px;top:62px;max-width:340px;background:rgba(10,10,14,.82);border-radius:10px;padding:12px 14px;font-size:14px;line-height:1.45;pointer-events:auto}
.nc-help b{display:block;color:#c1f354;font-size:12px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:4px}
.nc-help button{margin-top:10px;background:none;border:1px solid rgba(255,255,255,.3);color:#fff;border-radius:8px;padding:5px 10px;font:500 12px Inter,sans-serif;cursor:pointer}
.nc-obj{position:absolute;left:50%;bottom:26px;transform:translateX(-50%);text-align:center;font-size:17px;font-weight:600;-webkit-text-stroke:.8px #000;paint-order:stroke fill;max-width:70vw}
.nc-obj span{color:#ffd166}
.nc-prompt{position:absolute;left:50%;bottom:76px;transform:translateX(-50%);background:rgba(10,10,14,.8);padding:8px 14px;border-radius:9px;font-size:14px;white-space:nowrap}
.nc-prompt:empty{display:none}
.nc-prompt kbd{display:inline-block;min-width:22px;padding:1px 6px;margin-right:6px;border-radius:5px;background:#fff;color:#111;font:700 13px Inter,sans-serif;text-align:center}
.nc-banner{position:absolute;left:50%;top:34%;transform:translate(-50%,-50%);text-align:center;opacity:0;transition:opacity .3s}
.nc-banner.on{opacity:1}.nc-banner b{display:block;font:700 clamp(40px,8vw,84px) "Space Grotesk",sans-serif;-webkit-text-stroke:2px #000;paint-order:stroke fill;letter-spacing:.02em}
.nc-banner span{font-size:16px;font-weight:600;-webkit-text-stroke:.7px #000;paint-order:stroke fill}
.nc-speed{position:absolute;right:22px;bottom:20px;font:400 50px Impact,Haettenschweiler,"Arial Narrow Bold",sans-serif;letter-spacing:.03em;line-height:1;text-align:right;-webkit-text-stroke:1.2px #000;paint-order:stroke fill}
.nc-speed small{display:block;font:600 12px Inter,sans-serif}
.nc-bar{position:absolute;left:50%;top:60%;transform:translateX(-50%);width:min(360px,70vw);text-align:center;font-size:14px;font-weight:600}
.nc-bar div{height:10px;border-radius:5px;background:rgba(0,0,0,.55);margin-top:6px;overflow:hidden}.nc-bar i{display:block;height:100%;background:#4ade80}
.nc-flash{position:absolute;inset:0;box-shadow:inset 0 0 160px rgba(255,0,0,.75);opacity:0;transition:opacity .15s}
.nc-map{position:absolute;inset:0;background:rgba(6,8,12,.94);display:flex;align-items:center;justify-content:center;gap:18px;padding:56px 16px 16px;pointer-events:auto}
.nc-map canvas{max-width:min(70vw,84vh);max-height:84vh;width:auto;height:auto;aspect-ratio:1;border-radius:12px;cursor:crosshair;touch-action:none}
.nc-side{width:240px;max-height:84vh;overflow:auto;display:grid;gap:8px;align-content:start;font-size:13px;color:#cfd2da}
.nc-side b{color:#fff;font:700 18px "Space Grotesk",Inter,sans-serif}
.nc-side p{margin:0;line-height:1.45}
.nc-side button{display:flex;align-items:center;gap:8px;width:100%;text-align:left;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);color:#fff;border-radius:9px;padding:8px 10px;font:500 13px Inter,sans-serif;cursor:pointer}
.nc-side button:hover{background:rgba(255,255,255,.12)}
.nc-side button i{width:10px;height:10px;border-radius:50%;flex:none}
.nc-side .nc-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.nc-side .nc-row button{justify-content:center}
.nc-gps{display:flex;align-items:center;gap:6px;margin-bottom:6px;font-size:13px;font-weight:600;-webkit-text-stroke:.6px #000;paint-order:stroke fill}
.nc-gps:empty{display:none}.nc-gps i{width:10px;height:10px;border-radius:50%;flex:none;border:1.5px solid #000}
.nc-clock{font:400 26px Impact,Haettenschweiler,"Arial Narrow Bold",sans-serif;letter-spacing:.05em;color:#e8e6df;-webkit-text-stroke:1.4px #000;paint-order:stroke fill;font-variant-numeric:tabular-nums}
.nc-foe{position:absolute;left:50%;top:70px;transform:translateX(-50%);width:min(260px,60vw);text-align:center;font-size:12px;font-weight:600;-webkit-text-stroke:.6px #000;paint-order:stroke fill}
.nc-win{position:absolute;inset:0;z-index:30;display:grid;place-items:center;background:radial-gradient(circle at 50% 40%,rgba(40,30,0,.55),rgba(0,0,0,.82));pointer-events:auto;animation:ncwin .8s ease}.nc-win-in{text-align:center;color:#fff;padding:26px 22px;max-width:min(560px,92vw);font-family:inherit}.nc-win-in small{letter-spacing:.3em;color:#ffd166;font-weight:700;font-size:12px}.nc-win-in h2{font-size:clamp(34px,7vw,64px);margin:8px 0;line-height:1;background:linear-gradient(180deg,#fff6c9,#ffd166 45%,#c98a00);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 4px 18px rgba(255,200,60,.5))}.nc-win-n{font-weight:700;color:#ffe9a8;margin:0 0 14px}.nc-win-s{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-bottom:14px}.nc-win-s span{background:rgba(255,255,255,.1);padding:6px 12px;border-radius:999px;font-weight:600}.nc-win-r{display:grid;gap:6px;background:rgba(255,209,102,.12);border:1px solid rgba(255,209,102,.45);border-radius:14px;padding:14px;margin-bottom:16px}.nc-win-r b{color:#ffd166}.nc-win-r em{font-style:normal;font-size:13px;color:#e9e3c8}.nc-win-b{border:0;border-radius:999px;padding:12px 26px;font-weight:800;font-size:15px;background:linear-gradient(180deg,#ffe08a,#ffb703);color:#1a1200;cursor:pointer}@keyframes ncwin{from{opacity:0;transform:scale(1.08)}to{opacity:1;transform:none}}
.nc-hp{position:absolute;inset:0;pointer-events:none;z-index:8}.nc-hp[hidden]{display:none}.nc-hp-sc{position:absolute;top:58px;left:50%;transform:translateX(-50%);display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center;background:rgba(8,10,14,.72);border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:6px 14px;color:#fff;font-weight:700;font-size:14px;max-width:92vw}.nc-hp-sc b{font-size:20px;color:#ffd166;margin:0 2px}.nc-hp-sc i{font-style:normal;color:#9aa3ad;font-size:12px}.nc-hp-sc em{font-style:normal;color:#7df9ff;font-size:12px;width:100%;text-align:center}.nc-hp-b{position:absolute;right:14px;top:50%;transform:translateY(-50%);display:grid;gap:8px;pointer-events:auto}.nc-hp-b button{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:132px;border:1px solid rgba(255,255,255,.18);border-radius:14px;padding:10px 12px;background:linear-gradient(180deg,rgba(230,110,40,.92),rgba(170,60,15,.92));color:#fff;font:700 14px system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35);touch-action:none}.nc-hp-b button:active{transform:scale(.96)}.nc-hp-b button[data-hk='e']{background:rgba(20,24,30,.85)}.nc-hp-b button[data-hk='1v1']{background:linear-gradient(180deg,#3d6bff,#2a3fb0)}.nc-hp-b kbd{font:600 11px system-ui;background:rgba(0,0,0,.3);border-radius:6px;padding:2px 6px}@media (pointer:coarse){.nc-hp-b{right:auto;left:12px;top:42%}.nc-hp-b button{min-width:96px;padding:12px 10px}}
.nc-foe div{height:7px;border-radius:4px;background:rgba(0,0,0,.6);margin-top:4px;overflow:hidden}.nc-foe i{display:block;height:100%;background:#ff6b5d;transform-origin:left center;transition:transform .15s}
@media (max-width:760px){.nc-map{flex-direction:column;padding-top:52px}.nc-map canvas{max-width:92vw;max-height:56vh}.nc-side{width:92vw;max-height:30vh}}
.nc-fade{position:absolute;inset:0;background:#000;opacity:0;transition:opacity .25s}.nc-fade.on{opacity:1}
.nc-shop{position:absolute;inset:0;background:rgba(6,8,12,.72);display:grid;place-items:center;pointer-events:auto}
.nc-shopbox{width:min(460px,92vw);max-height:86vh;overflow:auto;background:#101318;border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:18px;display:grid;gap:10px}
.nc-shophead{display:flex;justify-content:space-between;align-items:baseline;gap:10px}.nc-shophead h3{margin:0;font:700 22px "Space Grotesk",Inter,sans-serif}.nc-cash{font:700 18px "Space Grotesk",Inter,sans-serif;color:#c1f354}
.nc-items{display:grid;gap:6px}.nc-items button{display:grid;grid-template-columns:26px 1fr auto;gap:10px;align-items:center;text-align:left;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);border-radius:10px;padding:9px 12px;color:#fff;font:500 14px Inter,sans-serif;cursor:pointer}
.nc-items button.car{grid-template-columns:26px 136px 1fr auto;padding-top:8px;padding-bottom:8px}.nc-carpic{width:136px;height:76px;border-radius:8px;object-fit:cover;display:block;box-shadow:0 2px 10px rgba(0,0,0,.35)}.nc-items button:hover:not(:disabled){background:rgba(193,243,84,.12);border-color:rgba(193,243,84,.4)}.nc-items button:disabled{opacity:.45;cursor:default}
.nc-items .k{width:24px;height:24px;border-radius:6px;background:#fff;color:#111;display:grid;place-items:center;font-weight:700;font-size:12px}.nc-items small{display:block;color:#aab;font-size:12px;margin-top:2px}.nc-items .p{font:700 15px "Space Grotesk",Inter,sans-serif;color:#c1f354}
.nc-shopbox p{margin:0;color:#99a;font-size:12px}.nc-shopx{justify-self:end;background:none;border:1px solid rgba(255,255,255,.3);color:#fff;border-radius:8px;padding:6px 14px;font:500 13px Inter,sans-serif;cursor:pointer}
.nc-touch{position:absolute;inset:0}
.nc-joy{position:absolute;left:26px;bottom:200px;width:130px;height:130px;border-radius:50%;background:rgba(255,255,255,.1);border:2px solid rgba(255,255,255,.3);pointer-events:auto;touch-action:none}
.nc-joy i{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:rgba(255,255,255,.7)}
.nc-btns{position:absolute;right:14px;bottom:84px;display:grid;grid-template-columns:repeat(2,58px);gap:9px;pointer-events:auto}
.nc-btns button{width:58px;height:58px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(0,0,0,.45);color:#fff;font:700 12px Inter,sans-serif;touch-action:none}
@media (max-width:700px){.nc-mini{width:150px}.nc-mini canvas{width:150px;height:110px}.nc-money{font-size:24px}.nc-help{max-width:62vw;font-size:12.5px}.nc-speed{bottom:auto;top:170px;font-size:30px}.nc-obj{bottom:170px;font-size:14px}.nc-prompt{bottom:auto;top:118px;white-space:normal;max-width:80vw;text-align:center}.nc-tr{top:58px}}`;
root.appendChild(css);
const hudEl=document.createElement('div');hudEl.className='nc';hudEl.innerHTML=`
<div class="nc-flash"></div><div class="nc-fade"></div><div class="nc-shop" hidden><div class="nc-shopbox"><div class="nc-shophead"><h3></h3><span class="nc-cash"></span></div><div class="nc-items"></div><p>Bấm số hoặc chạm để mua · E để đóng</p><button type="button" class="nc-shopx">Đóng</button></div></div>
<div class="nc-help" hidden><b></b><div></div><button type="button" class="nc-skip1">Bỏ qua bước này</button> <button type="button" class="nc-skipall">Tắt hướng dẫn</button></div>
<div class="nc-tr"><div class="nc-clock"></div><div class="nc-money"></div><div class="nc-dirty"></div><div class="nc-stars"></div><div class="nc-fist" title="Đổi vũ khí (1-3)"><span class="e">✊</span></div></div><div class="nc-cross" hidden></div><div class="nc-lock" hidden>${L('Bấm vào màn hình để điều khiển bằng chuột / touchpad','Click the screen to control with the mouse / touchpad')}</div>
<div class="nc-foe" hidden><span></span><div><i></i></div></div>
<div class="nc-mini"><div class="nc-gps"></div><canvas width="460" height="300"></canvas><div class="nc-hp"><i></i></div><div class="nc-hp nc-ar" hidden><i></i></div></div>
<div class="nc-obj"></div><div class="nc-prompt"></div>
<div class="nc-bar" hidden>Đang vét két<div><i></i></div></div>
<div class="nc-speed" hidden></div>
<div class="nc-banner"><b></b><span></span></div>
<div class="nc-map" hidden><canvas width="900" height="900"></canvas><div class="nc-side"><b>Chỉ đường</b><p>Bấm vào một điểm trên bản đồ hoặc chọn địa điểm bên dưới. Đường đi hiện trên mặt đường và bản đồ nhỏ.</p><div class="nc-poi" style="display:grid;gap:6px"></div><div class="nc-row"><button type="button" class="nc-clr">Huỷ chỉ đường</button><button type="button" class="nc-close">Đóng (M)</button></div></div></div>
<div class="nc-touch" hidden><div class="nc-joy"><i></i></div><div class="nc-btns"><button data-b="punch">Đấm</button><button data-b="block">Đỡ</button><button data-b="jump">Nhảy<br>Phanh</button><button data-b="car">Xe</button><button data-b="act">E</button><button data-b="sprint">Chạy</button><button data-b="map">Bản đồ</button><button data-b="radio">Radio</button></div></div>`;
root.appendChild(hudEl);
const $h=s=>hudEl.querySelector(s);
const hud={help:$h('.nc-help'),money:$h('.nc-money'),dirty:$h('.nc-dirty'),stars:$h('.nc-stars'),mini:$h('.nc-mini canvas'),hp:$h('.nc-hp i'),obj:$h('.nc-obj'),prompt:$h('.nc-prompt'),bar:$h('.nc-bar'),barI:$h('.nc-bar i'),speed:$h('.nc-speed'),banner:$h('.nc-banner'),flash:$h('.nc-flash'),map:$h('.nc-map'),mapC:$h('.nc-map canvas'),touch:$h('.nc-touch'),gps:$h('.nc-gps'),fistEl:$h('.nc-fist'),cross:$h('.nc-cross'),armor:$h('.nc-ar i'),shop:$h('.nc-shop'),clock:$h('.nc-clock'),foe:$h('.nc-foe'),foeN:$h('.nc-foe span'),foeI:$h('.nc-foe i'),poi:$h('.nc-poi')};
hud.lockHint=$h('.nc-lock');hud.lockHint.hidden=MOBILE;
hud.help.querySelector('.nc-skipall').addEventListener('click',endTut);hud.help.querySelector('.nc-skip1').addEventListener('click',tutSkipStep);$h('.nc-fist').addEventListener('click',()=>{if(!active)return;if(save.para&&(P.fall&&!P.fall.chute||P.plane&&P.plane.air))paraKey();else cycleWeapon();});hud.fade=$h('.nc-fade');$h('.nc-shopx').addEventListener('click',closeShop);
let banT=0,promptT=0,promptTxt='';
function banner(t,d,dur){hud.banner.querySelector('b').textContent=t;hud.banner.querySelector('span').textContent=d||'';hud.banner.classList.add('on');clearTimeout(banT);banT=setTimeout(()=>hud.banner.classList.remove('on'),(dur||2.6)*1000);}
function showPrompt(t,dur){promptTxt=t;promptT=dur||1.5;}
// minimap background
const MAPX0=WA.x0-10,MAPX1=WATER+60,MAPZ0=WA.z0-10,MAPZ1=AP.z1+10,MK1=1.2;
const mapBg=document.createElement('canvas');mapBg.width=Math.ceil((MAPX1-MAPX0)*MK1);mapBg.height=Math.ceil((MAPZ1-MAPZ0)*MK1);
{const g=mapBg.getContext('2d'),X=x=>(x-MAPX0)*MK1,Z=z=>(z-MAPZ0)*MK1;g.fillStyle='#55683f';g.fillRect(0,0,mapBg.width,mapBg.height);g.fillStyle='#3b3a40';g.fillRect(X(-HALF-RW/2-3),Z(-HALF-RW/2-3),(2*HALF+RW+6)*MK1,(2*HALF+RW+6)*MK1);
  g.fillStyle='#d9c08c';g.fillRect(X(SAND0),0,mapBg.width,mapBg.height);g.fillRect(0,Z(road(N)+RW/2),mapBg.width,mapBg.height);
  g.fillStyle='#2b86a3';g.beginPath();g.moveTo(X(shoreE(MAPZ0)-8),0);for(let z=MAPZ0;z<=MAPZ1;z+=4)g.lineTo(X(shoreE(z)-8),Z(z));for(let x=shoreE(MAPZ1)-8;x>=MAPX0;x-=4)g.lineTo(X(x),Z(Math.min(MAPZ1,shoreS(x)-8)));g.lineTo(0,mapBg.height);g.lineTo(mapBg.width,mapBg.height);g.lineTo(mapBg.width,0);g.closePath();g.fill();
  {g.save();g.strokeStyle='#e8a33d';g.lineWidth=Math.max(3,18*MK1);g.lineJoin='round';g.beginPath();HWY.pts.forEach((p,k)=>k?g.lineTo(X(p.x),Z(p.z)):g.moveTo(X(p.x),Z(p.z)));g.closePath();g.stroke();g.strokeStyle='#fff3d6';g.lineWidth=Math.max(1,1.2*MK1);g.stroke();g.restore();}
  for(const b of blocks){g.fillStyle=b.d==='river'?'#2b86a3':b.d==='park'||b.d==='stadium'?'#5f9442':b.d==='res'?'#6f9a52':'#a39d94';g.fillRect(X(b.x0),Z(b.z0),(b.x1-b.x0)*MK1,(b.z1-b.z0)*MK1);}
  g.fillStyle='#2b86a3';g.fillRect(0,Z(RZ0),X(road(0)-RW/2),(RZ1-RZ0)*MK1);g.fillRect(X(SAND0),Z(RZ0),mapBg.width,(RZ1-RZ0)*MK1);
  for(const c of blds){g.fillStyle=c.h>40?'#57545e':'#6f6b74';g.fillRect(X(c.x0),Z(c.z0),(c.x1-c.x0)*MK1,(c.z1-c.z0)*MK1);}
  /* west hills: shaded by height, mountain road and lookout */
  if(HGRID){const G=HGRID;for(let iz=0;iz<G.NZ-1;iz++)for(let ix=0;ix<G.NX-1;ix++){const v=G.H[iz*G.NX+ix];if(v<.5)continue;const k=clamp(v/70,0,1);g.fillStyle=`rgb(${85+k*70|0},${104+k*50|0},${63+k*40|0})`;g.fillRect(X(G.X0+ix*G.ST),Z(G.Z0+iz*G.ST),G.ST*MK1+1,G.ST*MK1+1);}}
  if(WGRID){const G=WGRID;for(let iz=0;iz<G.NZ-1;iz++)for(let ix=0;ix<G.NX-1;ix++){const x=G.X0+ix*G.ST,z=G.Z0+iz*G.ST;if(x>440||(x>EXT.x0&&z>EXT.z0)||x<MAPX0-8||z<MAPZ0-8)continue;const v=G.H[iz*G.NX+ix];const k=clamp(v/110,0,1);
      g.fillStyle=v>95?'#e8eaec':`rgb(${85+k*80|0},${104+k*40|0},${63+k*55|0})`;g.fillRect(X(x),Z(z),G.ST*MK1+1,G.ST*MK1+1);}
    const LK=WILD.lake;g.fillStyle='#2b86a3';g.beginPath();g.arc(X(LK.x),Z(LK.z),LK.r*MK1,0,7);g.fill();
    g.lineJoin='round';g.lineCap='round';WILD.roads.forEach((r,ri)=>{g.beginPath();r.P.forEach((p,k)=>{k?g.lineTo(X(p[0]),Z(p[1])):g.moveTo(X(p[0]),Z(p[1]));});g.strokeStyle=r.kind==='gravel'?'#8a7556':'#3b3a40';g.lineWidth=(r.kind==='gravel'?7:9)*MK1;g.stroke();});
    g.fillStyle='#2b86a3';g.fillRect(X(WA.x0-10),Z(RZ0),X(EXT.x0)-X(WA.x0-10),(RZ1-RZ0)*MK1);
    for(const c of blds)if(c.x0<EXT.x0||c.z0<EXT.z0){g.fillStyle='#8a5a44';g.fillRect(X(c.x0),Z(c.z0),(c.x1-c.x0)*MK1,(c.z1-c.z0)*MK1);}}
  {const rr=(x0,x1,z0,z1,c)=>{g.fillStyle=c;g.fillRect(X(x0),Z(z0),(x1-x0)*MK1,(z1-z0)*MK1);};rr(CW.x0,CW.x1,CW.z0,CW.z1,'#4a4a50');rr(AP.x0,AP.x1,AP.z0,AP.z1,'#8b9a74');
    rr(-260,250,646,688,'#b9b4aa');rr(-340,620,750,870,'#b9b4aa');rr(280,620,700,760,'#b9b4aa');rr(-565,605,927.5,972.5,'#3b3a40');rr(-545,585,868.5,891.5,'#46454b');
    g.fillStyle='#e8e8e4';for(let x=-470;x<500;x+=50)g.fillRect(X(x),Z(949),30*MK1,2*MK1);if(AIR.term){const A=AIR.term;rr(A.x0,A.x1,A.z0,A.z1,'#dfe4ea');}for(const h of AIR.hangars||[])rr(h.x-38,h.x+38,700,760,'#c9ced4');}
  if(HZ.road){g.lineJoin='round';g.lineCap='round';g.beginPath();HZ.road.forEach((p,k)=>{k?g.lineTo(X(p[0]),Z(p[1])):g.moveTo(X(p[0]),Z(p[1]));});g.strokeStyle='#3b3a40';g.lineWidth=10*MK1;g.stroke();
    const L=HZ.road[HZ.road.length-1];g.fillStyle='#d8cfbf';g.beginPath();g.arc(X(L[0]),Z(L[1]),17*MK1,0,7);g.fill();}}
const mm=hud.mini.getContext('2d');
function icon(g,x,y,type,s){s=s||1;g.save();g.translate(x,y);g.scale(s,s);g.lineWidth=2;g.strokeStyle='#000';
  if(type==='bank'){g.fillStyle='#4ade80';g.beginPath();g.arc(0,0,9,0,7);g.fill();g.stroke();g.fillStyle='#062';g.font='700 12px Inter';g.textAlign='center';g.textBaseline='middle';g.fillText('$',0,1);}
  else if(type==='house'){g.fillStyle='#fff';g.beginPath();g.moveTo(-8,1);g.lineTo(0,-8);g.lineTo(8,1);g.lineTo(5,1);g.lineTo(5,8);g.lineTo(-5,8);g.lineTo(-5,1);g.closePath();g.fill();g.stroke();}
  else if(type==='hosp'){g.fillStyle='#fff';g.fillRect(-8,-8,16,16);g.strokeRect(-8,-8,16,16);g.fillStyle='#d62828';g.fillRect(-2,-6,4,12);g.fillRect(-6,-2,12,4);}
  else if(type==='police'){g.fillStyle='#3d6fd6';g.beginPath();g.moveTo(0,-9);g.lineTo(8,-5);g.lineTo(6,6);g.lineTo(0,9);g.lineTo(-6,6);g.lineTo(-8,-5);g.closePath();g.fill();g.stroke();}
  else{g.fillStyle=type;g.beginPath();g.arc(0,0,7,0,7);g.fill();g.stroke();}g.restore();}
function drawMini(){const g=mm,Wd=hud.mini.width,Hd=hud.mini.height,k=1.6;g.save();g.fillStyle='#55683f';g.fillRect(0,0,Wd,Hd);g.translate(Wd/2,Hd*.62);g.rotate(cam.yaw+Math.PI);g.scale(k/MK1,k/MK1);const t=P.car||P;g.drawImage(mapBg,-(t.x-MAPX0)*MK1,-(t.z-MAPZ0)*MK1);g.restore();
  const tr=(x,z)=>{const dx=(x-t.x)*k,dz=(z-t.z)*k,c=Math.cos(cam.yaw+Math.PI),s=Math.sin(cam.yaw+Math.PI);let sx=dx*c-dz*s,sy=dx*s+dz*c;const mx=Wd/2-12,myT=Hd*.62-12,myB=Hd*.38-12;sx=clamp(sx,-mx,mx);sy=clamp(sy,-myT,myB);return[Wd/2+sx,Hd*.62+sy];};
  if(gps.pts){const c0=Math.cos(cam.yaw+Math.PI),s0=Math.sin(cam.yaw+Math.PI);g.save();g.beginPath();g.rect(0,0,Wd,Hd);g.clip();g.lineWidth=6;g.lineJoin='round';g.lineCap='round';g.strokeStyle='rgba(0,0,0,.55)';
    const path=()=>{g.beginPath();gps.pts.forEach((p,k)=>{const dx=(p[0]-t.x)*k1,dz=(p[1]-t.z)*k1,x=Wd/2+dx*c0-dz*s0,y=Hd*.62+dx*s0+dz*c0;k?g.lineTo(x,y):g.moveTo(x,y);});};const k1=k;
    path();g.lineWidth=8;g.stroke();path();g.lineWidth=4.5;g.strokeStyle=gps.col;g.stroke();g.restore();}
  if(gps.wp){const p=tr(gps.wp.x,gps.wp.z);pin(g,p[0],p[1],1);}
  if(lastSeen&&stars>0&&!seenT){const p=tr(lastSeen.x,lastSeen.z);g.fillStyle='rgba(255,60,60,.18)';g.strokeStyle='rgba(255,80,80,.6)';g.beginPath();g.arc(p[0],p[1],60,0,7);g.fill();g.stroke();}
  icon(g,...tr(SP.bank.door.x,SP.bank.door.z),'bank');icon(g,...tr(SP.house.door.x,SP.house.door.z),'house');icon(g,...tr(SP.hospital.x,SP.hospital.z),'hosp',.8);icon(g,...tr(SP.police.x,SP.police.z),'police',.8);
  if(!mis&&!(heist&&heist.stage==='vault'))for(const kk in GIVERS)icon(g,...tr(giverPos[kk].x,giverPos[kk].z),GIVERS[kk].css,.8);
  if(MK.target.visible)icon(g,...tr(MK.target.position.x,MK.target.position.z),'#ffd166',1.1);
  if(MP.on)for(const id in MP.others){const o=MP.others[id];if((o.d.i||null)!==(P.inside||null))continue;const p=tr(o.x,o.z);g.fillStyle='#c1f354';g.strokeStyle='#0a0c14';g.lineWidth=2;g.beginPath();g.arc(p[0],p[1],5,0,7);g.fill();g.stroke();}
  for(const c of cars)if(c.kind==='police'&&stars>0){const p=tr(c.x,c.z);g.fillStyle=Math.floor(time*6)%2?'#ff3b3b':'#3b7bff';g.beginPath();g.arc(p[0],p[1],4,0,7);g.fill();}
  const h=(P.car?P.car.h:P.h);g.save();g.translate(Wd/2,Hd*.62);g.rotate(cam.yaw-h);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.moveTo(0,-10);g.lineTo(7,8);g.lineTo(0,4);g.lineTo(-7,8);g.closePath();g.fill();g.stroke();g.restore();}
function pin(g,x,y,s){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#ff5fd2';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-3,-6,-9,-9,-9,-15);g.arc(0,-15,9,Math.PI,0);g.bezierCurveTo(9,-9,3,-6,0,0);g.fill();g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(0,-15,3.5,0,7);g.fill();g.restore();}
const mapS=()=>hud.mapC.width/Math.max(mapBg.width,mapBg.height),mapOY=()=>(hud.mapC.height-mapBg.height*mapS())/2;
function drawBigMap(){const c=hud.mapC,g=c.getContext('2d'),s=mapS();g.fillStyle='#111';g.fillRect(0,0,c.width,c.height);const oy=mapOY();g.drawImage(mapBg,0,oy,mapBg.width*s,mapBg.height*s);
  const tr=(x,z)=>[(x-MAPX0)*MK1*s,(z-MAPZ0)*MK1*s+oy];
  if(gps.pts){g.lineJoin='round';g.lineCap='round';const path=()=>{g.beginPath();gps.pts.forEach((p,k)=>{const q=tr(p[0],p[1]);k?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]);});};path();g.lineWidth=7;g.strokeStyle='rgba(0,0,0,.6)';g.stroke();path();g.lineWidth=4;g.strokeStyle=gps.col;g.stroke();}
  // labels never overlap: icons first, then each name tries right, left, above, below; names that do not fit appear when you hover the dot
  const items=poiList().map(p=>({p,q:tr(p.x,p.z)})),boxes=[],hit=b=>b.x0<2||b.x1>c.width-2||b.y0<oy+70||boxes.some(o=>b.x0<o.x1&&b.x1>o.x0&&b.y0<o.y1&&b.y1>o.y0);
  for(const it of items){icon(g,it.q[0],it.q[1],it.p.i,it.p.i.length>6?1.3:1.6);boxes.push({x0:it.q[0]-10,x1:it.q[0]+10,y0:it.q[1]-10,y1:it.q[1]+10});}
  g.font='700 17px Inter';g.lineJoin='round';MAPLAB=[];
  const drawLab=(t,x,y,al,col)=>{g.textAlign=al;g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.85)';g.strokeText(t,x,y);g.fillStyle=col||'#fff';g.fillText(t,x,y);};
  for(const it of items){const t=it.p.n,w=g.measureText(t).width,[x,y]=it.q;let done=false;
    for(const[cx,cy,al]of[[x+13,y+6,'left'],[x-13,y+6,'right'],[x,y-15,'center'],[x,y+28,'center']]){const x0=al==='left'?cx:al==='right'?cx-w:cx-w/2,b={x0:x0-2,x1:x0+w+2,y0:cy-15,y1:cy+5};if(hit(b))continue;boxes.push(b);drawLab(t,cx,cy,al);done=true;break;}
    MAPLAB.push({x,y,t,shown:done});}
  if(MAPHOV&&!MAPHOV.shown){g.font='800 18px Inter';const w=g.measureText(MAPHOV.t).width;g.fillStyle='rgba(10,12,20,.88)';g.fillRect(MAPHOV.x+12,MAPHOV.y-14,w+16,26);g.strokeStyle='#c1f354';g.lineWidth=1.5;g.strokeRect(MAPHOV.x+12,MAPHOV.y-14,w+16,26);g.textAlign='left';g.fillStyle='#fff';g.fillText(MAPHOV.t,MAPHOV.x+20,MAPHOV.y+5);}
  // other players in multiplayer, always on top
  let mpOn=false;try{mpOn=MP.on;}catch(_){}
  if(mpOn)for(const id in MP.others){const o=MP.others[id];if((o.d.i||null)!==null)continue;const q=tr(o.x,o.z);g.fillStyle='#c1f354';g.strokeStyle='#0a0c14';g.lineWidth=3;g.beginPath();g.arc(q[0],q[1],8,0,7);g.fill();g.stroke();
    g.font='800 16px Inter';const nm=String(o.name||'Player').slice(0,18),w=g.measureText(nm).width;g.fillStyle='rgba(10,12,20,.85)';g.fillRect(q[0]-w/2-7,q[1]-34,w+14,22);g.fillStyle='#c1f354';g.textAlign='center';g.fillText(nm,q[0],q[1]-18);}
  g.textAlign='left';
  if(MK.target.visible)icon(g,...tr(MK.target.position.x,MK.target.position.z),'#ffd166',1.6);
  if(gps.wp){const q=tr(gps.wp.x,gps.wp.z);pin(g,q[0],q[1],1.6);}
  const t=P.car||P,p=tr(t.x,t.z),h=P.car?P.car.h:P.h;g.save();g.translate(p[0],p[1]);g.rotate(Math.PI-h);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.moveTo(0,-13);g.lineTo(9,10);g.lineTo(0,5);g.lineTo(-9,10);g.closePath();g.fill();g.stroke();g.restore();
  g.fillStyle='#fff';g.font='700 26px "Space Grotesk",Inter';g.textAlign='left';g.fillText('NEXUS CITY',16,mapOY()+34);
  if(WILD.places){g.font='600 19px Inter';g.fillStyle='#d6f5ff';g.fillText(L('Khám phá ','Explored ')+WILD.places.filter(p=>save.disc[p.id]).length+'/'+WILD.places.length+'   ·   '+L('Kim cương ','Diamonds ')+(save.dia||[]).length+'/'+DIAS.length+'   ·   '+L('Ngọc Nexus ','Nexus gems ')+save.gems.length+'/'+WILD.gems.length,16,mapOY()+62);}}
function renderPOI(){hud.poi.innerHTML='';for(const p of poiList()){const b=document.createElement('button');b.type='button';const col=p.i==='bank'?'#4ade80':p.i==='house'?'#ffffff':p.i==='hosp'?'#d62828':p.i==='police'?'#3d6fd6':p.i;b.innerHTML='<i style="background:'+col+'"></i>';b.appendChild(document.createTextNode(p.n));b.addEventListener('click',()=>{setWaypoint(p.x,p.z,p.n);gpsUpdate(0);drawBigMap();});hud.poi.appendChild(b);}}
let MAPLAB=[],MAPHOV=null,mapT=0;
hud.mapC.addEventListener('mousemove',e=>{const c=hud.mapC,r=c.getBoundingClientRect(),px=(e.clientX-r.left)*c.width/r.width,py=(e.clientY-r.top)*c.height/r.height;let best=null,bd=16;for(const l of MAPLAB){const d=Math.hypot(l.x-px,l.y-py);if(d<bd){bd=d;best=l;}}if(best!==MAPHOV){MAPHOV=best;hud.mapC.style.cursor=best?'pointer':'';drawBigMap();}});
let mapOpen=false;function toggleMap(){mapOpen=!mapOpen;hud.map.hidden=!mapOpen;if(mapOpen)freeMouse();else backMouse();if(mapOpen){gps.t=0;gpsUpdate(0);drawBigMap();renderPOI();tutEvent('map');}}
hud.mapC.addEventListener('click',e=>{const c=hud.mapC,r=c.getBoundingClientRect(),px=(e.clientX-r.left)*c.width/r.width,py=(e.clientY-r.top)*c.height/r.height,s=mapS();
  const x=px/(MK1*s)+MAPX0,z=(py-mapOY())/(MK1*s)+MAPZ0;
  if(gps.wp&&hyp(gps.wp.x-x,gps.wp.z-z)*MK1*s<16){clearWaypoint(true);gpsUpdate(0);drawBigMap();return;}
  let best=null,bd=22;for(const p of poiList()){const d=hyp(p.x-x,p.z-z)*MK1*s;if(d<bd){bd=d;best=p;}}
  if(best)setWaypoint(best.x,best.z,best.n);else setWaypoint(clamp(x,WA.x0+2,EXT.x1-2),clamp(z,WA.z0+2,EXT.z1-2),'Điểm đánh dấu');
  gpsUpdate(0);drawBigMap();});
$h('.nc-clr').addEventListener('click',()=>{clearWaypoint(true);gpsUpdate(0);drawBigMap();});
$h('.nc-close').addEventListener('click',toggleMap);

/* ---------- input ---------- */
const keys=new Set();let active=false;const K=k=>keys.has(k);
const joy={x:0,y:0,id:null},tb={jump:false,sprint:false,block:false};
/* ---------- gun aiming (desktop): B = raise the gun and show the aim circle; B again = shoot. While aiming, the mouse/touchpad
   or WASD/arrows move the circle; right click or Esc lowers the gun. A light aim assist snaps to the nearest target on raise
   and pulls the circle gently when it is almost on someone. ---------- */
const AIM={on:false,pitch:0,onT:false};
const aimArmed=()=>P.weapon!=='fist'&&!P.car&&!P.plane&&!P.tour&&!P.sit&&!P.seq;
function aimTargets(){const out=[];for(const n of npcs){if(n.state==='down'||!n.H||!n.H.root.visible)continue;out.push({x:n.x,y:(n.y||0)+1.25,z:n.z});}
  if(typeof stHeli!=='undefined'&&stHeli&&stHeli.g&&!stHeli.dead)out.push({x:stHeli.g.position.x,y:stHeli.g.position.y,z:stHeli.g.position.z,heli:1});return out;}
function aimEye(){return {x:P.x-Math.cos(cam.yaw)*.75,y:1.9+P.y,z:P.z+Math.sin(cam.yaw)*.75};}
function aimAssist(snap,dt){const W=WEAP[P.weapon];if(!W)return;const e=aimEye();let best=null,bs=snap?.75:.09;
  for(const t of aimTargets()){const dx=t.x-e.x,dz=t.z-e.z,d=Math.hypot(dx,dz);if(d>W.range||d<1.5)continue;const yw=Math.atan2(dx,dz),pt=-Math.atan2(t.y-e.y,d);
    const sc=Math.abs(angD(yw,cam.yaw))+Math.abs(pt-AIM.pitch)*.7;if(sc<bs){bs=sc;best={yw,pt};}}
  if(!best)return;const k=snap?1:1-Math.exp(-5*dt);cam.yaw=lerpA(cam.yaw,best.yw,k);AIM.pitch+=(best.pt-AIM.pitch)*k;}
function aimOn(){if(!aimArmed()||MOBILE)return;AIM.on=true;AIM.pitch=clamp(-(cam.pitch-.28)*.9,-.5,.4);P.trigger=false;cam.lastDrag=performance.now();}
function aimOff(){if(!AIM.on)return;AIM.on=false;P.trigger=false;cam.pitch=clamp(.28-AIM.pitch/.9,.12,.6);}
function mouseLock(){if(MOBILE||!active||paused||mapOpen||shopOpen||document.pointerLockElement===cv)return;try{const r=cv.requestPointerLock&&cv.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(_){}}
function aimKey(){if(!aimArmed()){if(P.weapon==='fist'&&!P.car)showPrompt(L('Bấm 2 để cầm súng (bấm tiếp để đổi súng) rồi bấm B để bắn','Press 2 to hold a gun (again to switch guns), then B to shoot'),1.8);return;}
  if(!AIM.on)aimOn();P.trigger=true;}
function onKey(e){if(!active)return;sfxInit();const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();if(movKey(k)||cinKey(k)){keys.clear();return;}if(e.repeat){keys.add(k);return;}
  if(shopOpen){if(k==='e'||k==='backspace')closeShop();else if(/^[1-9]$/.test(k)){const it=shopItems(shopOpen)[+k-1];if(it)buyItem(it);}return;}
  if(k==='m')toggleMap();else if(mapOpen)return;
  if(HP.on&&hpKey(k)){keys.add(k);return;}
  if(k==='f')toggleCar();if(k==='b'&&!MOBILE)aimKey();if(k==='x')robKey();if(k==='j'){if(P.weapon!=='fist'&&!P.car){if(!MOBILE)aimKey();else P.trigger=true;}else playerPunch();}if(k==='h'&&P.car)sfx('horn');if(k==='1')selectWeapon('fist');if(k==='2')gunKey();if(k==='3')paraKey();if(k==='e')interact();if(k==='r')radioNext();if(k==='g')clearWaypoint(true);if(k==='c')cam.lastDrag=-1e9,cam.yaw=P.car?P.car.h:P.h;keys.add(k);}
const offKey=e=>{const k=e.key.toLowerCase();keys.delete(k);if(k==='j'||k==='b')P.trigger=false;};
window.addEventListener('keydown',onKey);window.addEventListener('keyup',offKey);
const cv=renderer.domElement;
cv.addEventListener('pointerdown',e=>{sfxInit();if(e.pointerType==='mouse'&&e.button===2)cam.rmb=true;if(e.pointerType==='mouse'&&document.pointerLockElement!==cv){mouseLock();if(e.button===0)return;}cam.drag={x:e.clientX,y:e.clientY,id:e.pointerId,t:performance.now(),moved:0,mouse:e.pointerType==='mouse'};try{cv.setPointerCapture(e.pointerId);}catch(_){}});
// mouse / touchpad look: once the mouse is captured (one click on the game), just moving it turns the camera, like Last Zone
document.addEventListener('pointermove',e=>{if(document.pointerLockElement!==cv||!active||e.pointerType==='touch')return;const mx=e.movementX||0,my=e.movementY||0;if(Math.abs(mx)>300||Math.abs(my)>300)return;
  cam.yaw-=mx*.0024;if(AIM.on)AIM.pitch=clamp(AIM.pitch+my*.0018,-1.15,.55);else cam.pitch=clamp(cam.pitch+my*.0018,.05,1.05);cam.lastDrag=performance.now();tut.turned+=Math.abs(mx*.0024);});
document.addEventListener('pointerlockchange',lockHintUpd);
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointermove',e=>{if(document.pointerLockElement===cv)return;const d=cam.drag;if(!d||d.id!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;d.x=e.clientX;d.y=e.clientY;d.moved+=Math.abs(dx)+Math.abs(dy);cam.yaw-=dx*.006;cam.pitch=clamp(cam.pitch+dy*.004,.05,1.05);cam.lastDrag=performance.now();tut.turned+=Math.abs(dx*.006);});
const endDrag=e=>{if(e.pointerType==='mouse'&&(e.button===2||e.type==='pointercancel'))cam.rmb=false;if(e.button===0||e.type==='pointercancel')P.trigger=false;const d=cam.drag;if(!d||d.id!==e.pointerId)return;cam.drag=null;if(d.mouse&&e.button===0&&d.moved<6&&performance.now()-d.t<300&&active&&!mapOpen&&P.weapon==='fist'){if(HP.on)hpKey('j');else playerPunch();}};
cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);
cv.addEventListener('wheel',e=>{cam.dist=clamp(cam.dist+e.deltaY*.01,4,14);e.preventDefault();},{passive:false});
cv.addEventListener('contextmenu',e=>e.preventDefault());
if(MOBILE){hud.touch.hidden=false;const jEl=$h('.nc-joy'),kn=$h('.nc-joy i');
  const mv=e=>{const r=jEl.getBoundingClientRect();let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);const m=hyp(dx,dy),R=50;if(m>R){dx*=R/m;dy*=R/m;}joy.x=dx/R;joy.y=-dy/R;kn.style.transform=`translate(${dx}px,${dy}px)`;};
  jEl.addEventListener('pointerdown',e=>{joy.id=e.pointerId;try{jEl.setPointerCapture(e.pointerId);}catch(_){}mv(e);});jEl.addEventListener('pointermove',e=>{if(joy.id===e.pointerId)mv(e);});
  const je=e=>{if(joy.id!==e.pointerId)return;joy.id=null;joy.x=joy.y=0;kn.style.transform='';};jEl.addEventListener('pointerup',je);jEl.addEventListener('pointercancel',je);
  hudEl.querySelectorAll('.nc-btns button').forEach(b=>{const k=b.dataset.b;b.addEventListener('pointerdown',e=>{e.preventDefault();if(!active)return;sfxInit();if(k==='punch'){if(P.weapon!=='fist'&&!P.car)P.trigger=true;else playerPunch();}if(k==='car')toggleCar();if(k==='act')interact();if(k==='map')toggleMap();if(k==='radio')radioNext();if(k==='jump')tb.jump=true;if(k==='block')tb.block=true;if(k==='sprint')tb.sprint=!tb.sprint,b.style.background=tb.sprint?'rgba(193,243,84,.5)':'';});
    const up=()=>{if(k==='punch')P.trigger=false;if(k==='jump')tb.jump=false;if(k==='block')tb.block=false;};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);});}

/* ---------- interaction ---------- */
const DOORTXT={office:()=>L('Vào toà văn phòng (sảnh Nexus Tower)','Enter the office tower (Nexus Tower lobby)'),bmarket:()=>L('Gõ cửa sau','Knock on the back door'),mart24:()=>L('Vào Nexus 24h','Enter Nexus 24h'),barber:()=>L('Vào tiệm cắt tóc','Enter the barber shop'),nails:()=>L('Vào tiệm làm móng','Enter the nail salon'),mall:()=>L('Vào trung tâm thương mại Nexus Mall','Enter Nexus Mall'),plaza:()=>L('Vào trung tâm thương mại Nexus Plaza','Enter Nexus Plaza mall'),court:()=>L('Vào nhà thi đấu bóng rổ','Enter the basketball arena'),tea:()=>L('Vào trà quán','Enter the teahouse'),sea:()=>L('Vào nhà hàng hải sản','Enter the seafood restaurant'),church:()=>L('Vào nhà thờ','Enter the church'),saloon:()=>L('Vào saloon','Enter the saloon'),cinema:()=>L('Vào rạp phim','Enter the cinema'),hotel:()=>L('Vào khách sạn','Enter the hotel'),ware:()=>L('Vào nhà kho','Enter the warehouse'),office:()=>L('Vào toà nhà','Enter the building'),mart:()=>L('Vào cửa hàng tạp hoá','Enter the store'),guns:()=>L('Vào tiệm súng','Enter the gun shop'),gym:()=>L('Vào phòng tập','Enter the gym'),clothes:()=>L('Vào shop quần áo','Enter the clothes shop'),cars:()=>L('Vào showroom xe','Enter the car showroom'),diner:()=>L('Vào quán ăn','Enter the restaurant'),police:()=>L('Vào đồn cảnh sát','Enter the police station'),flat:()=>L('Vào nhà','Go inside'),office:()=>L('Vào toà nhà văn phòng','Enter the office tower'),hotel:()=>L('Vào khách sạn','Enter the hotel'),ware:()=>L('Vào nhà kho','Enter the warehouse')};
/* sitting, carrying a tray, eating at a table */
let TRAYM=null;
function trayMesh(col){if(!TRAYM){TRAYM=new T.Group();TRAYM.add(new T.Mesh(buildVC([{geo:new T.BoxGeometry(.5,.03,.36),color:'#7a4a24'},{geo:new T.CylinderGeometry(.15,.12,.03,16),pos:[-.06,.03,0],color:'#f4f1ea'},{geo:new T.CylinderGeometry(.045,.04,.14,10),pos:[.17,.085,.08],color:'#e9e2d0'},{geo:new T.CylinderGeometry(.01,.01,.12,5),pos:[.17,.18,.08],color:'#d62828'}]),HUMAT));
    TRAYM.food=new T.Mesh(new T.SphereGeometry(.1,12,8).scale(1.2,.45,1),new T.MeshStandardMaterial({roughness:.7}));TRAYM.food.position.set(-.06,.07,0);TRAYM.add(TRAYM.food);}
  TRAYM.food.material.color.copy(lin(col||'#c98b4a'));return TRAYM;}
function takeFood(f){const RM=P.inside&&ROOMS[P.inside];if(!RM||!RM.seats||!RM.seats.length){heal(f.hp);if(f.boost)P.boostT=60;return;}P.tray=f;trayMesh(f.col);closeShop();setTimeout(()=>banner(L('MANG KHAY RA BÀN','CARRY IT TO A TABLE'),L('Tới một chiếc ghế trống và bấm E để ngồi ăn','Walk to a free chair and press E to sit and eat')),900);}
function sitDown(st){P.sit={s:st,left:P.tray?6:0,t:0};P.x=st.x;P.z=st.z;P.h=st.h;P.y=st.y||0;P.vy=0;P.aiming=false;keys.clear();if(P.tray)showPrompt(L('Chúc ngon miệng!','Enjoy your meal!'),1.4);}
function standUp(){const S=P.sit;if(!S)return;const st=S.s;P.sit=null;const rx=Math.cos(st.h),rz=-Math.sin(st.h);for(const d of[.75,-.75,0]){const x=st.x+rx*d-Math.sin(st.h)*(d?0:.7),z=st.z+rz*d-Math.cos(st.h)*(d?0:.7);if(!resolve(x,z,.38)||d===0){P.x=x;P.z=z;break;}}
  const H=P.H;H.legL.rotation.z=H.legR.rotation.z=0;H.root.rotation.x=0;}
function sitUpdate(dt){const S=P.sit,H=P.H,st=S.s;P.moving=0;P.h=st.h;H.root.position.set(st.x,P.y,st.z);H.root.rotation.set(0,st.h,0);
  if(S.left>0&&P.tray){const d=Math.min(dt,S.left);S.left-=d;heal(P.tray.hp*d/6);if(S.left<=0){if(P.tray.boost)P.boostT=60;banner(L('ĂN XONG','ALL DONE'),P.tray.n+L(' · no căng bụng',' · you are full'));P.tray=null;}}
  sitPose(H,S.left>0?time*3.2:null);
  const mv=K('w')||K('a')||K('s')||K('d')||K('arrowup')||K('arrowdown')||K('arrowleft')||K('arrowright')||Math.abs(joy.x)+Math.abs(joy.y)>.3;if(mv&&!(S.left>0))standUp();}
function trayUpdate(){const want=!!P.tray;if(!want){if(TRAYM&&TRAYM.parent)TRAYM.parent.remove(TRAYM);return;}const m=trayMesh(P.tray.col);if(m.parent!==P.H.root)P.H.root.add(m);
  if(P.sit)m.position.set(0,.785,.58);else{m.position.set(0,1.02,.4);const H=P.H;H.armL.rotation.x=H.armR.rotation.x=-.8;H.elL.rotation.x=H.elR.rotation.x=-.75;}}
function interactOption(){if(P.fall)return null;if(MP.on){const ro=mpRideOpt();if(ro)return ro;}const t=P.car||P,near=(p,r)=>p&&hyp(P.x-p.x,P.z-p.z)<r;{const yo=yachtOption();if(yo)return yo;}if(!P.car&&!P.inside&&!P.boat){const ho=houseOption(near);if(ho)return ho;}{const so=stDoorOption()||bbOption();if(so)return so;}
  if(P.inside){const R=ROOMS[P.inside];
    if(P.sit)return{k:'E',txt:P.sit.left>0?L('Đang ăn · bấm E để đứng dậy','Eating · press E to stand up'):L('Đứng dậy','Stand up'),fn:standUp};
    {const mo=mallOption()||robOption();if(mo)return mo;}
    if(R.doorTo&&near(R.door,1.8)&&P.y<2)return{k:'E',txt:R.doorTo.txt(),fn:R.doorTo.fn};
    if(near(R.door,1.8)&&P.y<2)return{k:'E',txt:L('Ra ngoài','Go outside'),fn:exitInterior};
    if(R.acts)for(const a of R.acts)if(near(a,a.r||2)&&(a.y===undefined||Math.abs(P.y-a.y)<2.2)&&(!a.ok||a.ok()))return robDecor({k:'E',txt:typeof a.txt==='function'?a.txt():a.txt,fn:a.fn});
    if(R.seats){let b=null,bd=1.3;for(const st of R.seats){if(st.taken||Math.abs((st.y||0)-P.y)>1.6)continue;const d=hyp(P.x-st.x,P.z-st.z);if(d<bd){bd=d;b=st;}}if(b)return{k:'E',txt:P.tray?L('Ngồi xuống ăn','Sit down and eat'):L('Ngồi xuống','Sit down'),fn:()=>sitDown(b)};}
    if(P.inside==='house'){if(near(R.bed,2.2))return{k:'E',txt:P.dirty?L('Cất tiền và lưu game','Stash the cash and save'):L('Ngủ: lưu game, hồi máu','Sleep: save and heal'),fn:sleepHome};if(near(R.wardrobe,2))return{k:'E',txt:L('Tủ quần áo','Wardrobe'),fn:()=>openShop('wardrobe')};if(near(R.fridge,2))return{k:'E',txt:L('Tủ lạnh: ăn nhẹ, +30 máu','Fridge: grab a snack, +30 HP'),fn:()=>{heal(30);showPrompt(L('Ngon!','Tasty!'),1);}};}
    if(P.inside==='hospital'&&near(R.desk,2.6))return{k:'E',txt:L('Khám bệnh: hồi đầy máu · $50','Check-up: full health · $50'),fn:checkup};
    if(P.inside==='bank'&&near(R.vault,3.2)&&!heist)return{k:'E',txt:L('Cướp két','Rob the vault'),fn:startHeist};
    return null;}
  if(P.tour)return{k:'F',txt:L('Kết thúc chuyến bay','End the flight'),fn:toggleCar,noE:true};
  if(P.plane)return P.plane.air||P.plane.spd>4?null:{k:'F',txt:L('Xuống máy bay','Leave the plane'),fn:toggleCar,noE:true};
  if(!P.car)for(const g of AIR.gates)if(g.tour&&near(g,2.8))return{k:'E',txt:L('Bay ngắm cảnh Nexus · $250','Nexus sightseeing flight · $250'),fn:bookTour};
  {const so=secretOption();if(so)return so;}
  if(!P.car){const pl=nearPlane();if(pl)return{k:'F',txt:L('Lên máy bay','Board the plane'),fn:toggleCar,noE:true};}
  if(!P.car&&near(SP.house.door,2.6))return{k:'E',txt:L('Vào nhà','Enter house'),fn:()=>enterInterior('house')};
  if(!P.car&&near(SP.bank.door,2.6))return{k:'E',txt:L('Vào ngân hàng','Enter bank'),fn:()=>enterInterior('bank')};
  if(!P.car&&near(SP.hospitalDoor,2.6))return{k:'E',txt:L('Vào bệnh viện','Enter hospital'),fn:()=>enterInterior('hospital')};
  if(!P.car&&near(SP.policeDoor,2.6))return{k:'E',txt:L('Vào đồn cảnh sát','Enter the police station'),fn:()=>enterInterior('police',{x:SP.policeDoor.x,z:SP.policeDoor.z,h:0})};
  if(!P.car&&near(SP.garageBtn,2.4))return{k:'E',txt:L('Vào garage của bạn · ','Enter your garage · ')+save.garage.length+L(' xe',' cars'),fn:()=>{GAR.page=0;GAR.from=null;garShow();enterInterior('mygarage',{x:SP.garageBtn.x,z:SP.garageBtn.z+(SP.myGar&&SP.myGar.face<0?.2:-.2),h:SP.myGar&&SP.myGar.face<0?Math.PI:0});}};
  if(!P.car&&near(SP.camp,3.6))return{k:'E',txt:L('Nghỉ bên lửa trại: hồi máu, qua đêm','Rest by the campfire: heal, skip the night'),fn:campRest};
  if(!P.car&&WILD.shops)for(const sh of WILD.shops)if(near(sh,2.8))return{k:'E',txt:L('Vào ','Enter ')+sh.n,fn:()=>openShop(sh.id)};
  if(!P.car&&near(SP.apt,2.6))return save.apt?{k:'E',txt:L('Căn hộ: lưu game, hồi máu','Apartment: save and heal'),fn:stashAtHome}:{k:'E',txt:L('Mua căn hộ ven biển · ','Buy beach apartment · ')+fmt$(APT_PRICE),fn:()=>{if(save.money<APT_PRICE){showPrompt(L('Không đủ tiền','Not enough money'),1.4);return;}save.money-=APT_PRICE;save.apt=true;sfx('cash');writeSave();banner(L('Căn hộ ven biển','Beach apartment'),L('Nhà an toàn thứ hai: lưu game, hồi máu, cất tiền','Second safehouse: save, heal, stash cash'));}};
  for(const s of SP.shops){const r=s.id==='garage'?5.5:2.6;if((s.id==='garage'||!P.car)&&hyp(t.x-s.x,t.z-s.z)<r)return{k:'E',txt:s.id==='clothes'?L('Vào trung tâm thương mại Nexus Plaza','Enter Nexus Plaza mall'):L('Vào ','Enter ')+TT(SHOPS[s.id].n),fn:XROOM[s.id]?()=>enterInterior(XROOM[s.id],{x:s.x,z:s.z,h:0}):()=>openShop(s.id)};}
  if(!P.car){let gd=null,bd=1.8;for(const d of GDOORS){const dd=Math.abs(P.x-d.x)+Math.abs(P.z-d.z);if(dd<bd){bd=dd;gd=d;}}if(gd)return{k:'E',txt:gd.txt?gd.txt():DOORTXT[gd.room]?DOORTXT[gd.room]():L('Vào trong','Go inside'),fn:()=>enterInterior(gd.room,gd)};}
  if(!mis&&!(heist&&heist.stage==='vault'))for(const k in GIVERS){const p=giverPos[k];if(p&&hyp(t.x-p.x,t.z-p.z)<3.2)return{k:'E',txt:'Nhận việc: '+GIVERS[k].name,fn:()=>startMission(k)};}
  if(P.seq)return null;
  if(!P.car){let best=null,bd=4.5;for(const c of cars){if(c.noEnter)continue;const d=hyp(c.x-P.x,c.z-P.z);if(d<bd){bd=d;best=c;}}if(best)return{k:'F',txt:best.driver?(best.kind==='police'?'Cướp xe cảnh sát':'Kéo tài xế ra, lấy xe'):'Lên xe',fn:toggleCar,noE:true};}
  else if(Math.abs(P.car.vf)<6)return{k:'F',txt:'Xuống xe',fn:toggleCar,noE:true};
  return null;}
function interact(){const o=interactOption();if(o&&!o.noE)o.fn();}

/* ---------- player update ---------- */
function playerUpdate(dt){
  P.punchCD-=dt;if(P.inv>0)P.inv-=dt;
  if(P.kvx||P.kvz){P.x+=P.kvx*dt;P.z+=P.kvz*dt;const f=Math.exp(-8*dt);P.kvx*=f;P.kvz*=f;if(Math.abs(P.kvx)+Math.abs(P.kvz)<.05)P.kvx=P.kvz=0;const p=resolve(P.x,P.z,.38);if(p){P.x+=p[0];P.z+=p[1];}}
  if(P.seq&&(P.koT>0||!cars.includes(P.seq.c)))seqCancel();
  if(P.seq){seqUpdate(dt);return;}
  if(P.fall){fallStep(dt);return;}
  if(P.tour){tourStep(dt);return;}
  if(P.sit){sitUpdate(dt);trayUpdate();return;}
  if(P.plane&&P.koT<=0){const pl=P.plane,inp={thr:(K('w')||tb.sprint?1:0)-(K('s')||tb.jump?1:0),pitch:clamp((K('arrowup')?1:0)-(K('arrowdown')?1:0)+(MOBILE?joy.y:0),-1,1),turn:clamp((K('d')||K('arrowright')?1:0)-(K('a')||K('arrowleft')?1:0)+joy.x,-1,1)};planeStep(pl,dt,inp);if(P.plane&&pl.air)skyCollide(pl);if(P.plane){P.x=pl.x;P.z=pl.z;P.y=pl.y;}P.moving=pl.spd;return;}
  if(P.koT>0){P.koT-=dt;if(P.getUp&&P.koT<.5){P.H.ko=0;P.getUp=false;}P.pend=null;P.blocking=false;P.H.blockHold=false;if(!P.car){P.H.root.position.set(P.x,P.y,P.z);}animHuman(P.H,dt,0,time);return;}
  if(P.pend){P.pend.t-=dt;if(P.pend.t<=0){const pe=P.pend;P.pend=null;resolvePlayerHit(pe);}}
  const armed=P.weapon!=='fist'&&!P.car;if(!MOBILE){if(aimArmed()&&!AIM.on)aimOn();else if(AIM.on&&!aimArmed())aimOff();}if(AIM.on)aimAssist(false,dt);
  if(document.pointerLockElement===cv&&(paused||mapOpen||shopOpen||!active))try{document.exitPointerLock();}catch(_){}
  const wantAim=armed&&(AIM.on||tb.block);P.aiming=wantAim;P.fireCD-=dt;
  P.H.hold=armed?1:0;P.H.two=armed&&WEAP[P.weapon].two;P.H.aim=wantAim||armed&&time-(P.lastShot||-9)<.6?1:0;P.H.aimP=wantAim?(AIM.on?-AIM.pitch:(cam.pitch-.28)*-.9):0;
  if(wantAim)P.h=lerpA(P.h,cam.yaw,1-Math.exp(-20*dt));
  if(armed&&P.trigger&&P.fireCD<=0)fireWeapon();
  const wantBlock=!armed&&!P.car&&(K('k')||cam.rmb||tb.block);if(wantBlock&&!P.blocking)P.blockStart=time;P.blocking=wantBlock;P.H.blockHold=wantBlock;if(wantBlock)P.H.block=.1;
  if(P.blocking){const f=nearestFoe(5);if(f)P.h=lerpA(P.h,Math.atan2(f.x-P.x,f.z-P.z),1-Math.exp(-14*dt));}
  if(P.lunge>0&&!P.car){const s=Math.min(P.lunge,dt*9);P.lunge-=s;P.x+=Math.sin(P.h)*s;P.z+=Math.cos(P.h)*s;}
  const fwd=P.ride?0:clamp((K('w')||K('arrowup')?1:0)-(K('s')||K('arrowdown')?1:0)+joy.y,-1,1),side=P.ride?0:clamp((K('d')||K('arrowright')?1:0)-(K('a')||K('arrowleft')?1:0)+joy.x,-1,1);
  const jump=K(' ')||tb.jump,sprint=K('shift')||tb.sprint;
  if(HP.on&&!P.car){hpPlayer(dt,fwd,side,sprint);return;}
  if(P.boat){boatDrive(dt,fwd,side);return;}
  cam.yaw+=((K('q')?1:0)-(K('e')&&false?1:0))*0;
  if(P.car){const c=P.car,dead=c.hp<=0||!!c.stall;if(dead&&!c.deadSaid){c.deadSaid=1;showPrompt(L('Xe hỏng máy · xuống xe hoặc tới garage','The engine is dead · get out or visit a garage'),2.4);}
    const rv=revCar(c);if(rv)revTick(c,dt,jump&&!dead);
    {const ns=Math.min(6,Math.max(1,Math.ceil(Math.abs(c.vf)*dt/1.6)));for(let si=0;si<ns;si++){carStep(c,dt/ns,dead?0:Math.max(0,fwd),dead?.3:Math.max(0,-fwd),side,rv?false:jump);const hy=carY(c);c.y=hy==null?0:hy;}}P.x=c.x;P.z=c.z;seaCar(c,dt);P.moving=Math.abs(c.vf);if(tut.on&&TUT[tut.step].t==='Lái xe');return;}
  if(!P.inside&&swimStep(dt,fwd,side,jump,sprint))return;
  const y=cam.yaw,fx=Math.sin(y),fz=Math.cos(y),rx=-Math.cos(y),rz=Math.sin(y);let mx=fx*fwd+rx*side,mz=fz*fwd+rz*side;const n=hyp(mx,mz);let spd=0;
  const busy=P.punchCD>0&&time-P.lastPunch<.25;
  if(n>.05){spd=(P.blocking?1.8:P.aiming?(AIM.on&&!busy?(sprint?7.2:4.4):2.4):busy?1.2:sprint?9.5*(1+.15*(save.up.run|0))*(P.boostT>0?1.15:1):4.6)*Math.min(1,n)*(P.inside?1:P.wade||1);mx/=n;mz/=n;P.x+=mx*spd*dt;P.z+=mz*spd*dt;if(!P.blocking&&!busy&&!P.aiming)P.h=lerpA(P.h,Math.atan2(mx,mz),1-Math.exp(-12*dt));tut.moved+=spd*dt;if(sprint)tut.sprint+=dt;}
  P.moving=spd;
  const p=resolve(P.x,P.z,.38);if(p){P.x+=p[0];P.z+=p[1];}
  for(const c of cars){const dx=P.x-c.x,dz=P.z-c.z;if(dx*dx+dz*dz>16)continue;const fx2=Math.sin(c.h),fz2=Math.cos(c.h),lz=dx*fx2+dz*fz2,lx=dx*-fz2+dz*fx2;if(Math.abs(lx)<1.35&&Math.abs(lz)<2.6){const sp=Math.abs(c.vf);if(sp>6&&c!==P.car){hurtPlayer(sp*2.4,c);if(P.hp>0){P.koT=1.4;P.H.ko=1;setTimeout(()=>{P.H.ko=0;},1100);}P.x+=fx2*Math.sign(c.vf)*2;P.z+=fz2*Math.sign(c.vf)*2;}else{const ox=1.35-Math.abs(lx),oz=2.6-Math.abs(lz);if(ox<oz){P.x+=-fz2*Math.sign(lx)*ox;P.z+=fx2*Math.sign(lx)*ox;}else{P.x+=fx2*Math.sign(lz)*oz;P.z+=fz2*Math.sign(lz)*oz;}}}}
  for(const n2 of npcs){if(n2.state==='down')continue;const dx=P.x-n2.x,dz=P.z-n2.z,d=hyp(dx,dz);if(d<.7&&d>0){P.x+=dx/d*(.7-d)*.5;P.z+=dz/d*(.7-d)*.5;n2.x-=dx/d*(.7-d)*.5;n2.z-=dz/d*(.7-d)*.5;}}
  const hws=!P.inside&&HWY.built?hwySurf(P.x,P.z,P.y):null;const ground=MALLS[P.inside]?mallGround(P.x,P.z,P.y):HGROUND[P.inside]?HGROUND[P.inside](P.x,P.z,P.y):hws!=null?hws:(()=>{const b=blockAt(P.x,P.z);return b&&P.x>b.x0&&P.x<b.x1&&P.z>b.z0&&P.z<b.z1&&!inCut(b,P.x,P.z)?.25:seaGround(P.x,P.z);})();
  if(jump&&P.y<=ground+.001)P.vy=6.5;P.vy-=20*dt;P.y+=P.vy*dt;if(P.y<ground){P.y=ground;P.vy=0;}
  const near=npcs.some(n2=>n2.state==='fight'&&hyp(n2.x-P.x,n2.z-P.z)<4);P.H.guard=near||time-P.lastPunch<1.2?1:0;
  P.H.root.position.set(P.x,P.y,P.z);P.H.root.rotation.y=P.h;animHuman(P.H,dt,spd,time);trayUpdate();
  if(P.boostT>0)P.boostT-=dt;const MH=maxHp();if(P.hp<MH&&time-P.lastPunch>4)P.hp=Math.min(MH,P.hp+dt*(P.hp<50?2:.6));
}

/* ===================== THE SEA AT RUN TIME: swimming and diving, cars that flood and stall, the marina and five yachts you can buy, drive and live in ===================== */
P.o2=1;P.swP=1.45;
const YT=[
  {k:'y1',n:['Xuồng cao tốc Sóng Bạc','Silverwave speedboat'],p:45000,len:8.5,w:2.7,D:.75,draft:.55,max:24,acc:6.5,turn:1.3,cam:11,camY:2.2,hull:'#f4f4f2',stripe:'#1d7fd1',bot:'#1b2a3a',deck:'#c69c6d',open:1,helm:[.45,.75,-.6],
    d:['86 km/h · cabin nhỏ: giường, tủ lạnh mini, cửa sổ tròn','86 km/h · small cabin: bunk, mini fridge, portholes']},
  {k:'y2',n:['Du thuyền Hải Âu','Seagull cruiser'],p:120000,len:12,w:3.8,D:1.05,draft:.8,max:18,acc:4.6,turn:1,cam:14,camY:2.8,hull:'#ffffff',stripe:'#0b3d91',bot:'#7a1f2b',deck:'#c69c6d',open:1,helm:[.7,1.05,-1.9],
    d:['65 km/h · giường đôi, bàn ăn, bếp, TV, phòng tắm','65 km/h · double bed, dinette, galley, TV, shower']},
  {k:'y3',n:['Du thuyền Ngọc Trai','Pearl sport yacht'],p:260000,len:16,w:4.6,D:1.25,draft:1,max:21,acc:4.4,turn:.85,cam:18,camY:3.4,hull:'#f4f4f2',stripe:'#2b2d42',bot:'#2b2d42',deck:'#c69c6d',open:0,helm:[.9,1.25,1.6],
    d:['76 km/h · phòng khách sofa da, bếp đảo, giường master, tủ rượu','76 km/h · leather salon, island galley, master bed, wine fridge']},
  {k:'y4',n:['Du thuyền Hoàng Hôn','Sunset flybridge'],p:550000,len:22,w:6,D:1.6,draft:1.4,max:16,acc:3.3,turn:.7,cam:24,camY:4.6,hull:'#fbfbf8',stripe:'#8d6e3f',bot:'#1b2a3a',deck:'#c69c6d',open:1,helm:[.9,4.05,1],
    d:['58 km/h · phòng master, bồn tắm, bàn ăn 6 chỗ, bể cá, buồng lái trên cao','58 km/h · master suite, bathtub, dining for six, aquarium, flybridge']},
  {k:'y5',n:['Siêu du thuyền Nexus Royale','Nexus Royale superyacht'],p:950000,len:38,w:8.5,D:2.4,draft:2.2,max:14,acc:2.2,turn:.5,cam:40,camY:8,hull:'#13233a',stripe:'#c9a227',bot:'#0b1420',deck:'#c69c6d',open:0,helm:[1,7.8,6.5],
    d:['50 km/h · 3 tầng: sảnh lớn, đèn chùm, piano, quầy bar, bàn 10 chỗ, phòng master, spa, phòng gym, boong hồ bơi, jacuzzi, DJ, sân trực thăng','50 km/h · 3 decks: grand salon, chandeliers, piano, bar, dining for ten, master suite, spa, gym, pool deck, hot tub, DJ, helipad']}];
const YBY={};YT.forEach((Y,i)=>{Y.i=i;Y.room='yt'+(i+1);YBY[Y.k]=Y;});
if(!save.yachts||typeof save.yachts!=='object'||Array.isArray(save.yachts))save.yachts={};save.chests=save.chests||[];
/* hull: lofted sections from stern to bow, coloured bands (topsides, stripe, boot top, antifouling), teak deck, smooth normals */
function yHull(Y){const L=Y.len,W=Y.w,D=Y.D,dr=Y.draft,S=clamp(L/14,.6,2),NS=28,pr=[];
  for(let i=0;i<=NS;i++){const t=i/NS,hw=W/2*(t<.55?1:Math.max(.02,Math.sqrt(Math.max(0,1-Math.pow((t-.55)/.45,2.2))))),yD=D+(t>.45?Math.pow((t-.45)/.55,2)*D*.38:0),yK=-dr*(t<.78?1:1-(t-.78)/.22*.9);
    pr.push({z:-L/2+t*L,pts:[[hw,yD],[hw*.995,yD-.14*S],[hw*.99,yD-.4*S],[hw*.95,.1],[hw*.8,yK*.45],[0,yK]],yD,hw});}
  const BC=[Y.hull,Y.stripe,Y.hull,Y.bot,Y.bot],pos=[],col=[],band=[],c=new T.Color(),tri=(a,b,d,k,o)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      if(nx*o[0]+ny*o[1]+nz*o[2]<0){const t=b;b=d;d=t;}pos.push(...a,...b,...d);c.set(k).convertSRGBToLinear();for(let q=0;q<3;q++){col.push(c.r,c.g,c.b);band.push(k+(o[1]>.9?'d':o[2]<-.9?'t':''));}};
  for(let i=0;i<NS;i++){const A=pr[i],B=pr[i+1];for(const sx of[-1,1])for(let j=0;j<5;j++){const a=[sx*A.pts[j][0],A.pts[j][1],A.z],b=[sx*B.pts[j][0],B.pts[j][1],B.z],d=[sx*B.pts[j+1][0],B.pts[j+1][1],B.z],e=[sx*A.pts[j+1][0],A.pts[j+1][1],A.z];
      const o=[sx,(a[1]+d[1])/2+dr*.3,0];tri(a,b,d,BC[j],o);tri(a,d,e,BC[j],o);}
    tri([-A.hw,A.yD,A.z],[A.hw,A.yD,A.z],[B.hw,B.yD,B.z],Y.deck,[0,1,0]);tri([-A.hw,A.yD,A.z],[B.hw,B.yD,B.z],[-B.hw,B.yD,B.z],Y.deck,[0,1,0]);}
  {const A=pr[0];for(const sx of[-1,1])for(let j=0;j<5;j++)tri([sx*A.pts[j][0],A.pts[j][1],A.z],[sx*A.pts[j+1][0],A.pts[j+1][1],A.z],[0,A.pts[2][1]*.5,A.z],j<3?Y.hull:Y.bot,[0,0,-1]);}
  const nrm=new Float32Array(pos.length),acc=new Map(),key=i=>band[i]+'|'+pos[i*3].toFixed(3)+','+pos[i*3+1].toFixed(3)+','+pos[i*3+2].toFixed(3);
  for(let i=0;i<pos.length/9;i++){const p=pos,o=i*9,ux=p[o+3]-p[o],uy=p[o+4]-p[o+1],uz=p[o+5]-p[o+2],vx=p[o+6]-p[o],vy=p[o+7]-p[o+1],vz=p[o+8]-p[o+2],n=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx];
    for(let q=0;q<3;q++){const k=key(i*3+q),a=acc.get(k);if(a){a[0]+=n[0];a[1]+=n[1];a[2]+=n[2];}else acc.set(k,n.slice());}}
  for(let i=0;i<pos.length/3;i++){const a=acc.get(key(i)),l=Math.hypot(a[0],a[1],a[2])||1;nrm[i*3]=a[0]/l;nrm[i*3+1]=a[1]/l;nrm[i*3+2]=a[2]/l;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nrm,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeBoundingSphere();return g;}
/* the parts above the hull, per model: painted parts, glass, chrome and lights */
const YMAT={body:new T.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.08}),hull:new T.MeshStandardMaterial({vertexColors:true,roughness:.22,metalness:.12}),glass:new T.MeshStandardMaterial({vertexColors:true,roughness:.04,metalness:.85}),chrome:new T.MeshStandardMaterial({color:lin('#e8edf2'),roughness:.15,metalness:1}),lite:new T.MeshBasicMaterial({color:lin('#ffd9a0'),toneMapped:false})};
hdrReg&&[YMAT.hull,YMAT.glass,YMAT.chrome].forEach(m=>{try{hdrReg(m);}catch(_){}});
function yParts(Y){const D=Y.D,B=[],G=[],C=[],Li=[],bx=(w,h,d,x,y,z,col,rx)=>{const g=new T.BoxGeometry(w,h,d);if(rx)g.rotateX(rx);B.push({geo:g,pos:[x,y,z],color:col});},gl=(w,h,d,x,y,z,rx,col)=>{const g=new T.BoxGeometry(w,h,d);if(rx)g.rotateX(rx);G.push({geo:g,pos:[x,y,z],color:col||'#1c3042'});},
    rod=(x0,y0,z0,x1,y1,z1,r)=>{const l=Math.hypot(x1-x0,y1-y0,z1-z0),g=new T.CylinderGeometry(r||.03,r||.03,l,6);g.translate(0,l/2,0);const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(x1-x0,y1-y0,z1-z0).normalize());g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q));g.translate(x0,y0,z0);C.push(g);},
    rail=(hw,z0,z1,y,h)=>{for(const s of[-1,1]){rod(s*hw,y+h,z0,s*hw,y+h,z1,.025);for(let z=z0;z<=z1+.01;z+=1.2)rod(s*hw,y,z,s*hw,y+h,z,.02);}},W=Y.w,Lh=Y.len/2,CR='#e9e6df',WH='#f7f7f5';
  if(Y.k==='y1'){bx(1.1,.95,.75,.45,D+.47,-.25,WH);gl(2.2,.55,.05,0,D+1.15,.25,-.55);bx(.55,.45,.55,-.5,D+.22,-1.2,CR);bx(.55,.6,.12,-.5,D+.75,-1.45,CR);bx(.55,.45,.55,.5,D+.22,-1.2,CR);bx(.55,.6,.12,.5,D+.75,-1.45,CR);
    bx(1.8,.16,2,0,D+.26,2.35,CR);bx(2.3,.45,.6,0,D+.22,-3.1,CR);bx(2.3,.5,.12,0,D+.65,-3.35,CR);for(const s of[-.55,.55]){bx(.48,1.05,.6,s,D-.05,-Lh-.25,'#16181c');bx(.5,.32,.64,s,D+.55,-Lh-.25,'#f4f4f2');}
    bx(.9,.06,.06,.45,D+.98,-.05,'#222222');rail(W/2-.15,.8,Lh-.8,D+.1,.45);}
  if(Y.k==='y2'){bx(3,1.1,4.4,0,D+.55,1.3,WH);gl(3.02,.38,3.4,0,D+.62,1.4);gl(2.9,.75,.06,0,D+1.3,-.95,-.85);bx(3.2,.1,3.4,0,D+2.15,-1.5,WH);for(const s of[-1,1])for(const z of[-3,0])rod(s*1.45,D+1.1,z,s*1.45,D+2.1,z,.04);
    bx(.9,.9,.5,.7,D+.45,-1.3,WH);bx(.6,.5,.6,.7,D+.25,-2.1,CR);bx(3.2,.45,.6,0,D+.22,-4.6,CR);bx(.6,.45,2,-1.3,D+.22,-3.6,CR);bx(.6,.45,2,1.3,D+.22,-3.6,CR);bx(3.2,.5,.12,0,D+.65,-4.9,CR);bx(3.4,.12,1,0,.35,-Lh-.5,Y.deck);
    bx(2,.14,1.8,0,D+1.15,1.8,CR);rail(W/2-.15,3.6,Lh-1.2,D+.1,.6);Li.push({geo:new T.BoxGeometry(3.05,.05,4.42),pos:[0,D+.02,1.3]});}
  if(Y.k==='y3'){bx(3.9,2.2,6.6,0,D+1.1,-.2,WH);gl(3.93,.85,5.6,0,D+1.45,0);gl(3.6,1.5,.06,0,D+1.15,3.35,-.72);bx(4.1,.14,8.2,0,D+2.27,-1.2,WH);gl(2.6,.02,3,0,D+2.35,0,0,'#0d1a24');
    for(const s of[-1,1]){rod(s*1.8,D+2.3,-4.8,s*1.6,D+3.4,-3.6,.09);}rod(-1.6,D+3.4,-3.6,1.6,D+3.4,-3.6,.08);bx(.7,.35,.7,0,D+3.6,-3.6,'#f4f4f2');
    bx(3.4,.18,2.4,0,D+.28+.35,5.3,CR);bx(4,.45,.65,0,D+.22,-6.3,CR);bx(.65,.45,2.2,-1.75,D+.22,-5.2,CR);bx(.65,.45,2.2,1.75,D+.22,-5.2,CR);bx(1.2,.7,.8,0,D+.35,-5.1,'#8a5a32');bx(4.4,.14,1.4,0,.45,-Lh-.7,Y.deck);rail(W/2-.15,3.4,Lh-1.5,D+.1,.6);
    Li.push({geo:new T.BoxGeometry(3.96,.05,6.62),pos:[0,D+.02,-.2]});}
  if(Y.k==='y4'){bx(5.4,2.3,11,0,D+1.15,.4,WH);gl(5.43,1.05,9.6,0,D+1.45,.5);gl(5,1.6,.06,0,D+1.3,6,-.62);bx(5.6,.16,12.6,0,D+2.38,-.4,WH);
    for(const s of[-1,1])gl(.04,.8,7.5,s*2.75,D+2.86,-.8,0,'#6fa6c2');gl(5.5,.8,.04,0,D+2.86,2.95,0,'#6fa6c2');bx(1.4,.95,.8,.9,D+2.93,1.6,WH);bx(.6,.5,.6,.9,D+2.7,.6,CR);bx(.6,.5,.6,-.4,D+2.7,.6,CR);bx(3.8,.45,.7,0,D+2.7,-3.6,CR);
    bx(4.8,.1,4.8,0,D+4.7,-.2,WH);for(const s of[-1,1])for(const z of[-2.3,1.9])rod(s*2.2,D+2.46,z,s*2.2,D+4.65,z,.05);rod(0,D+4.75,-1.5,0,D+6.2,-1.5,.06);bx(.9,.25,.25,0,D+6.1,-1.5,'#f4f4f2');bx(.6,.3,.6,0,D+4.95,.8,'#f4f4f2');
    bx(4.6,.18,3.2,0,D+.75,7.8,CR);bx(5,.45,.7,0,D+.22,-8,CR);bx(1.6,.7,1,0,D+.35,-6.6,'#8a5a32');bx(5.6,.14,1.8,0,.5,-Lh-.9,Y.deck);rail(W/2-.15,6.4,Lh-2,D+.1,.7);rail(W/2-.15,-Lh+.5,-6,D+.1,.7);
    Li.push({geo:new T.BoxGeometry(5.46,.06,11.02),pos:[0,D+.03,.4]},{geo:new T.BoxGeometry(5.62,.05,12.62),pos:[0,D+2.3,-.4]});}
  if(Y.k==='y5'){const G1=D,G2=D+2.9,G3=D+5.6;bx(7.8,2.9,23,0,G1+1.45,.5,WH);gl(7.83,1.45,21,0,G1+1.6,.6);bx(8.1,.16,27,0,G2,-1.2,WH);bx(7.2,2.6,16,0,G2+1.3,-.8,WH);gl(7.23,1.3,14.6,0,G2+1.45,-.7);bx(7.5,.16,19,0,G3,-1.6,WH);
    bx(6.2,2.2,8.4,0,G3+1.1,1.2,WH);gl(6.23,1,7.6,0,G3+1.25,1.3);gl(5.8,1.5,.06,0,G3+1.2,5.5,-.6);bx(6.6,.16,10.4,0,G3+2.25,.6,WH);gl(6.6,.06,.06,0,G3+2.32,5.8,0,'#c9a227');
    for(const y of[G2+.1,G3+.1])bx(8.1,.06,.06,0,y,8.7,'#c9a227');bx(7.86,.08,.08,0,G1+2.85,12,'#c9a227');
    rod(0,G3+2.3,-.5,0,G3+6.2,-.5,.12);bx(2.6,.14,.14,0,G3+5.4,-.5,'#f4f4f2');for(const s of[-1,1]){bx(.9,.9,.9,s*1.6,G3+2.85,-1.8,'#f7f7f5');}bx(.5,.5,.5,0,G3+6.4,-.5,'#f7f7f5');
    {const g=new T.CylinderGeometry(3.4,3.4,.12,32);B.push({geo:g,pos:[0,G1+.06+.35,15.2],color:'#2a2e33'});const g2=new T.CylinderGeometry(3.1,3.1,.13,32);B.push({geo:g2,pos:[0,G1+.07+.35,15.2],color:'#3a3f45'});
      bx(.35,.02,2,-.6,G1+.49,15.2,'#ffffff');bx(.35,.02,2,.6,G1+.49,15.2,'#ffffff');bx(.9,.02,.35,0,G1+.49,15.2,'#ffffff');}
    bx(6.6,.2,5.4,0,G1+.1,-9.6,'#c69c6d');bx(4.2,.3,3,0,G1+.2,-9.8,'#2aa7d8');for(let i=0;i<4;i++)bx(.75,.35,1.9,-2.8+i*1.85,G1+.35,-13.2,CR);
    {const g=new T.CylinderGeometry(1.4,1.4,.6,24);B.push({geo:g,pos:[0,G3+.35,-6.4],color:'#ffffff'});const g2=new T.CylinderGeometry(1.25,1.25,.05,24);B.push({geo:g2,pos:[0,G3+.62,-6.4],color:'#2aa7d8'});}
    bx(7.6,.18,2.4,0,.55,-Lh-1.2,Y.deck);rail(W/2-.2,6,Lh-3,G1+.1,.8);rail(3.9,-10,7,G2+.08,.9);rail(3.6,-10.5,-3,G3+.08,.9);
    Li.push({geo:new T.BoxGeometry(7.85,.08,23.02),pos:[0,G1+.04,.5]},{geo:new T.BoxGeometry(8.12,.06,27.02),pos:[0,G2-.1,-1.2]},{geo:new T.BoxGeometry(7.52,.06,19.02),pos:[0,G3-.1,-1.6]});}
  return{B,G,C,Li};}
const YGEO={};
function makeYacht(Y){let t=YGEO[Y.k];if(!t){const p=yParts(Y);t=YGEO[Y.k]={hull:yHull(Y),body:p.B.length?buildVC(p.B):null,glass:p.G.length?buildVC(p.G):null,chrome:p.C.length?mergeGeos(p.C):null,lite:p.Li.length?buildVC(p.Li):null};}
  const g=new T.Group(),add=(geo,m,cast)=>{if(!geo)return;const me=new T.Mesh(geo,m);me.castShadow=!!cast&&Q.shadows;me.receiveShadow=Q.shadows;g.add(me);return me;};
  add(t.hull,YMAT.hull,true);add(t.body,YMAT.body,true);add(t.glass,YMAT.glass);add(t.chrome,YMAT.chrome);g.lite=add(t.lite,YMAT.lite);scene.add(g);return g;}
/* the marina: a pontoon that carries on from the south finger pier of North Harbour, a sales office, a slip for every model */
const MARINA={};
{const pp=PADS.find(p=>Math.abs(p.x1-612)<.6&&p.z0<-590&&p.z1>-600)||{y:1.1,z0:-597,z1:-591},py=pp.y,z0=pp.z0,z1=pp.z1,X0=611.5,X1=772;MARINA.y=py;
  PADS.push({x0:X0,x1:X1,z0,z1,y:py});AREAS.push({x0:X0-.5,x1:X1,z0:z0-.2,z1:z1+.2});
  const oz0=z0-15,oz1=z0+.2;PADS.push({x0:613,x1:633,z0:oz0,z1:z0,y:py});AREAS.push({x0:613,x1:633,z0:oz0,z1:z0+.2});
  const g=new GB();for(let x=X0;x<X1;x+=.6)g.box(x,x+.52,py-.22,py,z0,z1,{uw:1,uh:1,top:undefined});for(let x=613;x<633;x+=.6)g.box(x,x+.52,py-.22,py,oz0,z0,{uw:1,uh:1,top:undefined});addMesh(g.geo(),mat('#9a7650',.85),true);
  const parts=[];for(let x=X0+3;x<X1;x+=6)for(const z of[z0+.15,z1-.15])parts.push({geo:new T.CylinderGeometry(.16,.16,py+3.2,8),pos:[x,(py-3.2)/2+.3,z],color:'#5a4030'});
  for(let x=X0+5;x<X1;x+=10){parts.push({geo:new T.CylinderGeometry(.07,.09,3.4,8),pos:[x,py+1.7,z1-.4],color:'#2a2e33'},{geo:new T.SphereGeometry(.22,10,8),pos:[x,py+3.45,z1-.4],color:'#fff4d6'});parts.push({geo:new T.BoxGeometry(.5,.12,.18),pos:[x+2,py+.06,z1-.2],color:'#c0c4c8'});}
  // the sales office: glass box with a white roof and a blue band
  const ox0=616,ox1=630,ozA=oz0+2,ozB=z0-2.2;parts.push({geo:new T.BoxGeometry(ox1-ox0,.3,ozB-ozA),pos:[(ox0+ox1)/2,py+3.6,(ozA+ozB)/2],color:'#f4f4f2'},{geo:new T.BoxGeometry(ox1-ox0+1.2,.25,ozB-ozA+1.2),pos:[(ox0+ox1)/2,py+3.85,(ozA+ozB)/2],color:'#1d7fd1'});
  for(const[x,z]of[[ox0,ozA],[ox1,ozA],[ox0,ozB],[ox1,ozB]])parts.push({geo:new T.BoxGeometry(.25,3.6,.25),pos:[x,py+1.8,z],color:'#f4f4f2'});
  parts.push({geo:new T.BoxGeometry(3,1,1),pos:[(ox0+ox1)/2,py+.5,ozB-1.3],color:'#f4f4f2'},{geo:new T.BoxGeometry(3.1,.06,1.1),pos:[(ox0+ox1)/2,py+1.02,ozB-1.3],color:'#1d7fd1'});
  addMesh(buildVC(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.6}),true);
  const glass=new T.Mesh(buildVC([{geo:new T.BoxGeometry(ox1-ox0-.2,3.3,.06),pos:[(ox0+ox1)/2,py+1.75,ozA]},{geo:new T.BoxGeometry(.06,3.3,ozB-ozA),pos:[ox0,py+1.75,(ozA+ozB)/2]},{geo:new T.BoxGeometry(.06,3.3,ozB-ozA),pos:[ox1,py+1.75,(ozA+ozB)/2]},
    {geo:new T.BoxGeometry(4.6,3.3,.06),pos:[ox0+2.4,py+1.75,ozB]},{geo:new T.BoxGeometry(4.6,3.3,.06),pos:[ox1-2.4,py+1.75,ozB]}].map(p=>Object.assign(p,{color:'#9fd3ea'}))),new T.MeshStandardMaterial({vertexColors:true,roughness:.05,metalness:.6,transparent:true,opacity:.45}));scene.add(glass);
  colB(ox0,ox1,ozA,ozA+.2,py+3.6);colB(ox0-.1,ox0+.1,ozA,ozB,py+3.6);colB(ox1-.1,ox1+.1,ozA,ozB,py+3.6);colB(ox0,ox0+4.7,ozB-.1,ozB+.1,py+3.6);colB(ox1-4.7,ox1,ozB-.1,ozB+.1,py+3.6);colB((ox0+ox1)/2-1.5,(ox0+ox1)/2+1.5,ozB-1.8,ozB-.8,py+1);
  sign(L('BẾN DU THUYỀN NEXUS','NEXUS MARINA'),(ox0+ox1)/2,py+4.6,ozB+.05,0,8,1.1,{fg:'#ffffff',bg:'#0b3d91',size:64,w:1024,h:140});
  sign(L('DU THUYỀN · BÁN & THUÊ BẾN','YACHTS · SALES & BERTHS'),(ox0+ox1)/2,py+3.05,ozB+.06,0,4.6,.5,{fg:'#0b3d91',bg:'#ffffff',size:44,w:900,h:96});
  MARINA.door={x:(ox0+ox1)/2,z:ozB-2.6,y:py};MARINA.desk={x:(ox0+ox1)/2,z:ozB-2.4};
  const SX=[628,648,673,703,743];YT.forEach((Y,i)=>{Y.slot={x:SX[i],z:z1+Y.w/2+1.7,h:Math.PI/2};});
  for(const Y of YT)sign(L(Y.n[0],Y.n[1])+' · '+fmt$(Y.p),Y.slot.x,py+1.1,z1-.05,Math.PI,Math.min(7,Y.len*.45),.5,{fg:'#ffffff',bg:'#13233a',size:44,w:900,h:96});}
/* every yacht in the world: the five showroom models and the ones you own */
const YB=[];
function yachtSpawn(Y,own){const g=makeYacht(Y),s=save.yachts[Y.k],ok=own&&s&&seaFloorAt(s.x,s.z)!=null&&seaFloorAt(s.x,s.z)<-Y.draft-.3;
  const b={Y,g,own,x:ok?s.x:Y.slot.x,z:ok?s.z:Y.slot.z,h:ok?s.h:Y.slot.h,v:0,st:0,pitch:0,roll:0,ph:Math.random()*6,y:0,wk:0};YB.push(b);boatPose(b,0);return b;}
function yachtsInit(){for(const b of YB.splice(0)){scene.remove(b.g);}for(const Y of YT)yachtSpawn(Y,!!save.yachts[Y.k]);}
yachtsInit();
function boatPose(b,dt){const Y=b.Y,wv=seaWave(b.x,b.z),k=12/Y.len,sp=Math.abs(b.v)/Y.max;b.y=wv+Math.sin(time*1.1+b.ph)*.05*k-.05+sp*.12;
  const tp=-sp*.06+Math.sin(time*.9+b.ph)*.012*k,tr=-b.st*sp*.1+Math.sin(time*.7+b.ph)*.02*k;b.pitch+=(tp-b.pitch)*Math.min(1,dt*3);b.roll+=(tr-b.roll)*Math.min(1,dt*3);
  b.g.position.set(b.x,b.y,b.z);b.g.rotation.order='YXZ';b.g.rotation.set(b.pitch,b.h,b.roll);if(b.g.lite)b.g.lite.visible=tod.hour<6.5||tod.hour>18;}
function boatLocal(b,x,z){const dx=x-b.x,dz=z-b.z,fx=Math.sin(b.h),fz=Math.cos(b.h);return[dx*fz-dz*fx,dx*fx+dz*fz];}
function boatWorld(b,lx,lz){const fx=Math.sin(b.h),fz=Math.cos(b.h);return[b.x+lx*fz+lz*fx,b.z-lx*fx+lz*fz];}
function boatClear(b,x,z,h){const Y=b.Y,fx=Math.sin(h),fz=Math.cos(h);for(const lz of[Y.len*.48,Y.len*.2,-Y.len*.2,-Y.len*.48])for(const lx of[-Y.w*.45,0,Y.w*.45]){const px=x+lx*fz+lz*fx,pz=z-lx*fx+lz*fz,f=seaFloorAt(px,pz);
    if(f==null||f>-Y.draft-.15||inBld(px,pz))return false;if(FW.pier&&px>FW.pier.x0-1&&px<FW.pier.x1+1&&Math.abs(pz-FW.pier.z)<6)return false;}
  for(const o of YB){if(o===b)continue;const[lx,lz]=boatLocal(o,x,z);if(Math.abs(lx)<o.Y.w/2+Y.w/2&&Math.abs(lz)<o.Y.len/2+Y.len*.35)return false;}return true;}
function boatStep(b,dt,thr,brk,st){const Y=b.Y;let v=b.v;
  if(thr>0)v+=Y.acc*thr*dt*Math.max(0,1-Math.pow(Math.max(0,v)/Y.max,2));if(brk>0)v-=(v>.3?Y.acc*1.3:Y.acc*.55*Math.max(0,1+v/(Y.max*.3)))*brk*dt;
  v-=v*(thr||brk?.025:.22)*dt+Math.sign(v)*Math.min(Math.abs(v),.2*dt);b.st+=(st-b.st)*Math.min(1,2.5*dt);
  const yaw=Y.turn*b.st*clamp(Math.abs(v)/3,0,1)*Math.sign(v||1)/(1+Math.abs(v)/28),nh=b.h-yaw*dt,nx=b.x+Math.sin(nh)*v*dt,nz=b.z+Math.cos(nh)*v*dt;
  const sx=b.x+Math.sin(b.h)*v*dt,sz=b.z+Math.cos(b.h)*v*dt;if(boatClear(b,nx,nz,nh)){b.x=nx;b.z=nz;b.h=nh;}else if(boatClear(b,sx,sz,b.h)){b.x=sx;b.z=sz;}else{if(Math.abs(v)>4){sfx('clunk');if(b===P.boat)cam.shake=.35;splash(b.x+Math.sin(b.h)*Y.len*.45,b.z+Math.cos(b.h)*Y.len*.45,14,1);}v=-v*.2;if(boatClear(b,b.x,b.z,nh))b.h=nh;}
  b.v=v;boatPose(b,dt);
  b.wk-=dt;if(Math.abs(v)>2.5&&b.wk<=0){b.wk=.07;const[sx,sz]=boatWorld(b,0,-Y.len/2-.3);wakeAdd(sx,sz,b.h,Y.w*.55,Math.min(1,Math.abs(v)/Y.max));if(Math.abs(v)>8){const[ax,az]=boatWorld(b,(Math.random()<.5?-1:1)*Y.w*.45,Y.len*.35);splash(ax,az,2,.6);}}}
function helmPos(b){const Y=b.Y,h=Y.helm,[x,z]=boatWorld(b,h[0],h[2]);return[x,b.y+h[1],z];}
/* driving: W/S throttle, A/D steer, E cabin when stopped, F leave */
let yAudio=null;
function yAudioOn(){try{const a=sfxAC;if(!a||yAudio)return;const o=a.createOscillator(),o2=a.createOscillator(),f=a.createBiquadFilter(),g=a.createGain();o.type='sawtooth';o2.type='square';o.frequency.value=42;o2.frequency.value=63;f.type='lowpass';f.frequency.value=380;g.gain.value=0;o.connect(f);o2.connect(f);f.connect(g);g.connect(a.out);o.start();o2.start();yAudio={o,o2,f,g};}catch(_){yAudio=null;}}
function yAudioOff(){if(!yAudio)return;try{yAudio.o.stop();yAudio.o2.stop();yAudio.g.disconnect();}catch(_){}yAudio=null;}
function boatDrive(dt,fwd,side){const b=P.boat;boatStep(b,dt,Math.max(0,fwd),Math.max(0,-fwd),side);const[hx,hy,hz]=helmPos(b);P.x=b.x;P.z=b.z;P.y=hy;P.moving=Math.abs(b.v);
  P.H.root.visible=!!b.Y.open;P.H.root.position.set(hx,hy,hz);P.H.root.rotation.set(0,b.h,0);animHuman(P.H,dt,0,time);
  if(yAudio){const s=Math.abs(b.v)/b.Y.max,t=sfxAC.currentTime;yAudio.o.frequency.setTargetAtTime(38+s*70+Math.abs(fwd)*8,t,.2);yAudio.o2.frequency.setTargetAtTime(57+s*105,t,.2);yAudio.g.gain.setTargetAtTime(active?.035+s*.05:0,t,.15);}}
function boatBoard(b){if(!b.own){showPrompt(L('Du thuyền trưng bày · mua ở văn phòng bến','Showroom yacht · buy it at the marina office'),1.8);return;}
  if(P.swim)swimEnd();P.boat=b;b.v=0;P.vy=0;P.blocking=false;P.pend=null;P.aiming=false;cam.lastDrag=-1e9;cam.yaw=b.h;sfx('door');yAudioOn();
  banner(L(b.Y.n[0],b.Y.n[1]),MOBILE?L('Cần gạt: lái · Chạy: ga · Nút xe: rời thuyền','Stick: steer · Run: throttle · Car button: leave'):L('W/S: ga · A/D: lái · E: vào cabin khi dừng · F: rời thuyền','W/S: throttle · A/D: steer · E: cabin when stopped · F: leave'),3);}
function boatLeave(force){const b=P.boat;if(!b)return;if(!force&&Math.abs(b.v)>3){showPrompt(L('Giảm tốc để rời thuyền','Slow down to leave the boat'),1.2);return;}
  P.boat=null;yAudioOff();P.H.root.visible=true;P.H.root.rotation.set(0,b.h,0);save.yachts[b.Y.k]={x:Math.round(b.x*10)/10,z:Math.round(b.z*10)/10,h:Math.round(b.h*1000)/1000};b.v=0;writeSave();if(force)return;
  let spot=null;for(const s of[1,-1])for(const lz of[0,-.25,.25,-.4,.4]){const[x,z]=boatWorld(b,s*(b.Y.w/2+1),lz*b.Y.len);if(spot)break;if(seaFloorAt(x,z)==null&&AREAS.some(a=>x>=a.x0&&x<=a.x1&&z>=a.z0&&z<=a.z1)&&!inBld(x,z)){spot=[x,z];}}
  if(spot){P.x=spot[0];P.z=spot[1];P.y=heightAt(P.x,P.z);showPrompt(L('Đã lên bờ','Back on the dock'),1.2);}else{const[x,z]=boatWorld(b,b.Y.w/2+1.2,0);P.x=x;P.z=z;P.y=-.6;splash(x,z,10,.8);sfx('swish');showPrompt(L('Bạn nhảy xuống biển · bơi về bến hoặc lên lại thuyền bằng F','You jumped in · swim to shore or climb back aboard with F'),2.4);}
  P.h=b.h;cam.yaw=b.h;}
function nearBoat(r){let best=null,bd=1e9;for(const b of YB){const[lx,lz]=boatLocal(b,P.x,P.z);const ex=Math.abs(lx)-b.Y.w/2,ez=Math.abs(lz)-b.Y.len/2;if(ex<(r||4.2)&&ez<1.6){const d=Math.max(ex,ez);if(d<bd){bd=d;best=b;}}}return best;}
function boatToggle(){if(P.boat){boatLeave(false);return true;}if(P.car||P.plane||P.tour||P.inside)return false;const b=nearBoat();if(!b)return false;boatBoard(b);return true;}
/* cabins: E at the helm (stopped) or next to your yacht; showroom yachts can be toured before you buy */
function yachtCabin(b,tour){const R=ROOMS[b.Y.room];if(!R)return;yAudioOff();fade(()=>{if(P.swim)swimEnd();P.cabinBoat=tour?null:b;P.ytour=!!tour;if(tour)P.outside={x:P.x,z:P.z,h:P.h+Math.PI};P.boat=null;P.sit=null;P.inside=b.Y.room;P.x=R.door.x;P.z=R.door.z-.6;P.y=0;P.vy=0;P.h=Math.PI;cam.yaw=Math.PI;
  P.H.root.visible=true;P.H.root.rotation.set(0,Math.PI,0);camera.position.set(P.x,2,P.z+3);sfx('door');});
  if(tour)banner(L(b.Y.n[0],b.Y.n[1]),L('Xem thử bên trong · giá ','Have a look inside · price ')+fmt$(b.Y.p),2.4);}
function yachtRoomExit(){if(P.ytour){P.ytour=false;exitInterior();return;}const b=P.cabinBoat;if(!b){exitInterior();return;}
  fade(()=>{P.inside=null;P.cabinBoat=null;curDoor=null;P.boat=b;b.v=0;cam.yaw=b.h;camera.position.set(b.x-Math.sin(b.h)*b.Y.cam,b.y+b.Y.camY+4,b.z-Math.cos(b.h)*b.Y.cam);yAudioOn();sfx('door');});}
for(const Y of YT){const R=ROOMS[Y.room];if(R&&Y.k!=='y5')R.doorTo={txt:()=>P.ytour?L('Rời du thuyền · về bến','Leave the yacht · back to the dock'):L('Lên buồng lái','Up to the helm'),fn:yachtRoomExit};}
function buyYacht(Y){if(save.yachts[Y.k])return;save.yachts[Y.k]={x:Y.slot.x,z:Y.slot.z,h:Y.slot.h};writeSave();closeShop();const b=YB.find(o=>o.Y===Y);if(b)b.own=true;
  banner(L(Y.n[0],Y.n[1]),L('Du thuyền của bạn đang đậu ở bến · tới gần bấm F để lái, E để vào cabin','Your yacht is moored at the marina · walk up and press F to drive, E for the cabin'),3.4);}
function marinaShop(){SHOPS.marina={n:L('Bến du thuyền Nexus','Nexus Marina'),items:YT.map(Y=>({n:L(Y.n[0],Y.n[1]),d:(save.yachts[Y.k]?L('Đã sở hữu · ','Owned · '):'')+L(Y.d[0],Y.d[1]),p:Y.p,ok:()=>!save.yachts[Y.k],fn:()=>buyYacht(Y)})).concat(
    Object.keys(save.yachts).length?[{n:L('Gọi du thuyền về bến','Bring my yachts back to the marina'),d:L('Đưa mọi du thuyền của bạn về chỗ đậu','Moves every yacht you own back to its berth'),p:0,fn:()=>{for(const b of YB)if(b.own&&b!==P.boat){b.x=b.Y.slot.x;b.z=b.Y.slot.z;b.h=b.Y.slot.h;b.v=0;save.yachts[b.Y.k]={x:b.x,z:b.z,h:b.h};}closeShop();showPrompt(L('Du thuyền đã về bến','Your yachts are back at the marina'),1.6);}}]:[])};
  openShop('marina');}
function yachtOption(){if(P.inside)return null;const near=(p,r)=>p&&hyp(P.x-p.x,P.z-p.z)<r;
  if(P.boat){if(Math.abs(P.boat.v)<1.5)return{k:'E',txt:L('Vào cabin du thuyền · F: rời thuyền','Enter the cabin · F: leave the boat'),fn:()=>yachtCabin(P.boat)};return null;}
  if(P.car||P.plane||P.tour)return null;
  if(P.swim){for(const c of SEA.chests){if((save.chests||[]).includes(c.i))continue;if(hyp(P.x-c.x,P.z-c.z)<2.6&&Math.abs(P.y-c.y)<3)return{k:'E',txt:L('Mở rương kho báu','Open the treasure chest'),fn:()=>{save.chests.push(c.i);save.money+=c.v;sfx('cash');writeSave();banner(L('KHO BÁU!','TREASURE!'),L('Bạn tìm được ','You found ')+fmt$(c.v),2.6);}};}}
  if(near(MARINA.desk,3.2)&&Math.abs(P.y-MARINA.y)<1.5)return{k:'E',txt:L('Văn phòng bến · mua du thuyền','Marina office · buy a yacht'),fn:marinaShop};
  if(P.swim){const dp=seaFloorAt(P.x,P.z);return{k:MOBILE?L('Đỡ','Block'):'C',txt:(MOBILE?L('Giữ nút Đỡ để lặn · nút Nhảy để nổi','Hold Block to dive · Jump to swim up'):L('Giữ C để lặn · Space để nổi','Hold C to dive · Space to swim up'))+(dp!=null?L(' · sâu ',' · depth ')+Math.round(-dp)+' m':''),fn:()=>{},noE:true};}
  const b=nearBoat(4.2);if(b){const nm=L(b.Y.n[0],b.Y.n[1]);if(b.own)return{k:'E',txt:L('Vào cabin · ','Cabin · ')+nm+L(' · F: lái',' · F: drive'),fn:()=>yachtCabin(b)};
    return{k:'E',txt:L('Xem bên trong · ','Look inside · ')+nm+' · '+fmt$(b.Y.p),fn:()=>yachtCabin(b,true)};}
  return null;}
/* wake: foam patches left behind moving boats */
const WAKE={n:MOBILE?60:140,i:0,L:[]};
{const g=new T.PlaneGeometry(1,1.4).rotateX(-Math.PI/2);WAKE.m=new T.InstancedMesh(g,new T.MeshBasicMaterial({map:foamTex,color:0xffffff,transparent:true,opacity:.55,depthWrite:false,fog:true}),WAKE.n);WAKE.m.frustumCulled=false;WAKE.m.instanceMatrix.setUsage(T.DynamicDrawUsage);WAKE.m.renderOrder=3;scene.add(WAKE.m);
  for(let i=0;i<WAKE.n;i++)WAKE.L.push({t:9,x:0,z:0,h:0,w:1,k:1});}
function wakeAdd(x,z,h,w,k){const q=WAKE.L[WAKE.i++%WAKE.n];q.t=0;q.x=x;q.z=z;q.h=h;q.w=w;q.k=k;}
/* splashes and bubbles */
const SPL={n:120,i:0,L:[]};
{const pg=new T.BufferGeometry();SPL.pos=new Float32Array(SPL.n*3).fill(-999);pg.setAttribute('position',new T.BufferAttribute(SPL.pos,3));SPL.pts=new T.Points(pg,new T.PointsMaterial({color:lin('#f2fbff'),size:.32,transparent:true,opacity:.85,depthWrite:false}));SPL.pts.frustumCulled=false;scene.add(SPL.pts);
  for(let i=0;i<SPL.n;i++)SPL.L.push({t:9,x:0,y:-999,z:0,vx:0,vy:0,vz:0});}
function splash(x,z,n,pow){const y=seaWave(x,z);for(let k=0;k<n;k++){const q=SPL.L[SPL.i++%SPL.n],a=Math.random()*6.283,s=(1+Math.random()*2)*pow;q.t=0;q.x=x;q.y=y;q.z=z;q.vx=Math.cos(a)*s;q.vz=Math.sin(a)*s;q.vy=(2+Math.random()*3)*pow;}}
const BUB={n:28,L:[]};
{const pg=new T.BufferGeometry();BUB.pos=new Float32Array(BUB.n*3).fill(-999);pg.setAttribute('position',new T.BufferAttribute(BUB.pos,3));BUB.pts=new T.Points(pg,new T.PointsMaterial({color:lin('#dff6ff'),size:.12,transparent:true,opacity:.75,depthWrite:false}));BUB.pts.frustumCulled=false;scene.add(BUB.pts);
  for(let i=0;i<BUB.n;i++)BUB.L.push({t:Math.random()*2,x:0,y:-999,z:0});}
/* swimming: Space up, C / Ctrl down (phone: jump / block buttons), oxygen for 40 s under water */
function swimEnd(){P.swim=false;P.H.root.rotation.order='XYZ';P.H.root.rotation.x=0;}
function seaGround(x,z){const sf=P.inside?null:seaFloorAt(x,z);return sf!=null?sf:heightAt(x,z);}
function swimStep(dt,fwd,side,up,sprint){const f=seaFloorAt(P.x,P.z),deep=f!=null&&f<-1.3;
  if(!deep&&!(P.swim&&f!=null&&f<-1.0)){if(P.swim)swimEnd();P.wade=f!=null&&f<-.4?clamp(1+f*.45,.5,1):1;if(P.o2<1)P.o2=Math.min(1,P.o2+dt/2.5);return false;}
  if(!P.swim){if(Math.abs(P.vy)>4||P.y>.5)splash(P.x,P.z,10,.7);P.swim=true;P.vy=0;sfx('swish');}
  const surf=seaWave(P.x,P.z)-.42,down=K('c')||(MOBILE&&tb.block);
  const y=cam.yaw,fx=Math.sin(y),fz=Math.cos(y),rx=-Math.cos(y),rz=Math.sin(y);let mx=fx*fwd+rx*side,mz=fz*fwd+rz*side;const n=hyp(mx,mz);let spd=0;
  const under=P.y<surf-.3;if(n>.05){spd=(sprint?4.3:2.6)*Math.min(1,n);mx/=n;mz/=n;P.x+=mx*spd*dt;P.z+=mz*spd*dt;P.h=lerpA(P.h,Math.atan2(mx,mz),1-Math.exp(-6*dt));}
  const vy=up?2.4:down?-2.4:(P.y<surf-.15?.35:0);P.y=Math.min(surf,Math.max(f+.35,P.y+vy*dt));if(!up&&!down&&P.y>surf-.15)P.y+=(surf-P.y)*Math.min(1,dt*6);
  const p=resolve(P.x,P.z,.38);if(p){P.x+=p[0];P.z+=p[1];}
  for(const b of YB){const[lx,lz]=boatLocal(b,P.x,P.z),ex=b.Y.w/2+.4-Math.abs(lx),ez=b.Y.len/2+.3-Math.abs(lz);if(ex>0&&ez>0){if(ex<ez){const[wx,wz]=boatWorld(b,Math.sign(lx||1)*(b.Y.w/2+.4),lz);P.x=wx;P.z=wz;}else{const[wx,wz]=boatWorld(b,lx,Math.sign(lz||1)*(b.Y.len/2+.3));P.x=wx;P.z=wz;}}}
  P.moving=spd;const tp=up?1.0:down?2.05:1.42;P.swP+=(tp-P.swP)*Math.min(1,dt*4);
  const s=Math.sin(P.swP)*.85;P.H.root.rotation.order='YXZ';P.H.root.position.set(P.x-Math.sin(P.h)*s,P.y,P.z-Math.cos(P.h)*s);P.H.root.rotation.set(P.swP,P.h,0);animHuman(P.H,dt,spd>0?spd*1.5:1.4,time);
  if(under){P.o2-=dt/150;if(P.o2<.25&&Math.floor(time*2)%4===0)showPrompt(MOBILE?L('Sắp hết dưỡng khí! Bấm nhảy để nổi lên','Low on air! Tap jump to swim up'):L('Sắp hết dưỡng khí! Giữ Space để nổi lên','Low on air! Hold Space to swim up'),.6);}else P.o2=Math.min(1,P.o2+dt/1.5);
  if(P.o2<=0){P.o2=0;P.hp-=12*dt;flashT=.2;if(P.hp<=0){P.o2=1;swimEnd();wasted();return true;}}
  if(!P.swimTip){P.swimTip=1;banner(L('Đang bơi','Swimming'),MOBILE?L('Nút nhảy: nổi lên · nút đỡ: lặn xuống · coi chừng dưỡng khí','Jump: swim up · Block: dive · watch your air'):L('Giữ C: lặn xuống · Space: nổi lên · Shift: bơi nhanh · coi chừng dưỡng khí','Hold C: dive · Space: swim up · Shift: swim fast · watch your air'),3.2);}
  return true;}
/* cars in the sea: they sink to the floor, slow down, fill with water and stall. Your own cars are towed back to the garage, never broken */
function seaCar(c,dt){const f=seaFloorAt(c.x,c.z);if(f==null||(c.y||0)>.25){if(c.wet){c.wet=false;}if(c.flood>0)c.flood=Math.max(0,c.flood-dt*.05);return;}
  const d=-f;if(!c.wet&&Math.abs(c.vf)>5)splash(c.x,c.z,18,Math.min(1.6,Math.abs(c.vf)/12));c.wet=true;c.y=f;seaCarPose(c);
  const k=c.stall?0:Math.exp(-dt*(.25+d*1.5));c.vx*=k;c.vz*=k;c.vf*=k;if(d>.35&&Math.abs(c.vf)>3&&Math.random()<dt*8)splash(c.x+Math.sin(c.h)*2,c.z+Math.cos(c.h)*2,2,.5);
  if(d>.5)c.flood=Math.min(1,(c.flood||0)+dt*(d-.4)*.4);
  if(!c.stall&&(d>1||c.flood>=1)){c.stall=true;c.deadSaid=1;if(!c.owned)c.hp=0;if(c===P.car){engineOff();radioStop();sfx('clunk');banner(L('XE CHẾT MÁY','ENGINE FLOODED'),c.owned?L('Nước vào máy · xuống xe đi, xe của bạn sẽ được kéo về garage','Water in the engine · get out, your car will be towed back to the garage'):L('Nước tràn vào máy, xe hỏng luôn rồi','Water flooded the engine, this car is done'),3.2);}}
  if(c===P.car&&d>1.9&&!P.seq){const lx=Math.cos(c.h),lz=-Math.sin(c.h);exitCarNow();P.x=c.x+lx*(c.spec.w/2+.8);P.z=c.z+lz*(c.spec.w/2+.8);P.y=Math.max(f+.4,-1.5);showPrompt(L('Xe chìm rồi! Bơi lên đi','The car is sinking! Swim up'),2);}}
function seaCarPose(c){const fx=Math.sin(c.h),fz=Math.cos(c.h),f=c.y,ff=seaFloorAt(c.x+fx*1.4,c.z+fz*1.4),fb=seaFloorAt(c.x-fx*1.4,c.z-fz*1.4),yf=ff==null?f:ff,yb=fb==null?f:fb;
  c.mesh.rotation.order='YXZ';c.mesh.position.set(c.x,(yf+yb)/2,c.z);c.mesh.rotation.set(Math.atan2(yb-yf,2.8),c.h,0);}
function seaParked(c,dt){c.vx=c.vz=c.vf=0;const d=hyp(c.x-P.x,c.z-P.z);if((c.owned&&c.stall&&d>60)||(!c.owned&&d>220)){if(c.owned&&c.stall)showPrompt(L('Xe ngập nước của bạn đã được kéo về garage','Your flooded car was towed back to the garage'),2);removeCar(c);}}
/* under water: blue fog, no sky, a tint over the screen */
const _uwA=new T.Color('#1e88a8'),_uwB=new T.Color('#06263a'),_uwC=new T.Color();
function seaCamFx(){const cp=camera.position,sf=P.inside?null:seaFloorAt(cp.x,cp.z),uw=sf!=null&&cp.y<seaWave(cp.x,cp.z)-.05;
  if(uw){const dep=clamp(-cp.y/42,0,1),day=.35+.65*(tod.day==null?1:tod.day);_uwC.copy(_uwA).lerp(_uwB,dep).multiplyScalar(day);scene.fog.color.copy(_uwC).convertSRGBToLinear();scene.fog.near=.5;scene.fog.far=(MOBILE?40:62)*(1-dep*.3);sky.visible=false;scene.background=scene.fog.color;}
  else if(SEA.uw){sky.visible=true;scene.background=null;}
  SEA.uw=uw;if(!SEA.ov&&hudEl){const o=document.createElement('div');o.style.cssText='position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .25s;background:radial-gradient(ellipse at 50% 20%,rgba(120,220,255,.10),rgba(0,40,70,.45));z-index:1';hudEl.prepend(o);SEA.ov=o;}
  if(SEA.ov){const v=uw?'1':'0';if(SEA.ov.style.opacity!==v)SEA.ov.style.opacity=v;}}
function seaHud(){if(!hudEl)return;if(!SEA.o2){const d=document.createElement('div');d.style.cssText='position:absolute;left:50%;top:64px;transform:translateX(-50%);width:170px;padding:4px 8px;border-radius:10px;background:rgba(6,30,48,.62);color:#dff6ff;font:600 12px Inter,system-ui,sans-serif;text-align:center;pointer-events:none;display:none;z-index:5';
    d.innerHTML='<div></div><div style="height:6px;border-radius:4px;background:rgba(255,255,255,.18);margin-top:3px;overflow:hidden"><i style="display:block;height:100%;width:100%;background:#4fc3f7;border-radius:4px"></i></div>';hudEl.appendChild(d);SEA.o2=d;SEA.o2i=d.querySelector('i');SEA.o2t=d.firstChild;}
  const show=P.swim&&P.o2<.999;SEA.o2.style.display=show?'block':'none';if(show){SEA.o2t.textContent=L('Dưỡng khí','Air')+' '+Math.round(P.o2*100)+'%';SEA.o2i.style.width=Math.round(P.o2*100)+'%';SEA.o2i.style.background=P.o2<.25?'#ef4444':'#4fc3f7';}}
function seaTick(dt){HWY.xing=null;if(!P.car&&!P.boat&&!P.inside&&HWY.beachS&&(P.y||0)<4){const sd=Math.abs(hwySD(P.x,P.z));if(sd<HWY.AW+6){const rs=ringS(P.x,P.z);for(const c of HWY.beachS)if(Math.abs(rs-c)<9)HWY.xing=c;}}
seaLifeTick(dt);if(P.inside&&/^yt/.test(P.inside)){if(HANIM[P.inside])runAnim(HANIM[P.inside],dt,time);tvDraw(dt);}
  for(const b of YB){if(b===P.boat)continue;if(hyp(b.x-P.x,b.z-P.z)>Q.cull+150){b.g.visible=false;continue;}b.g.visible=true;if(Math.abs(b.v)>.05)boatStep(b,dt,0,0,0);else boatPose(b,dt);}
  const wm=WAKE.m;let any=false;for(let i=0;i<WAKE.n;i++){const q=WAKE.L[i];q.t+=dt;if(q.t>3.2){dummy.position.set(0,-999,0);dummy.scale.setScalar(.001);}else{any=true;const a=q.t/3.2;dummy.position.set(q.x,seaWave(q.x,q.z)+.06,q.z);dummy.rotation.set(0,q.h,0);dummy.scale.set(q.w*(1+a*2.6),1,1+a*.6);dummy.scale.multiplyScalar(Math.max(.05,(1-a)*q.k+.2));}dummy.updateMatrix();wm.setMatrixAt(i,dummy.matrix);}
  wm.instanceMatrix.needsUpdate=true;wm.visible=any;
  {let live=false;for(let i=0;i<SPL.n;i++){const q=SPL.L[i];if(q.t<1.6){q.t+=dt;q.vy-=9.8*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.y<seaWave(q.x,q.z)-.2)q.t=9;live=true;}SPL.pos[i*3]=q.x;SPL.pos[i*3+1]=q.t<1.6?q.y:-999;SPL.pos[i*3+2]=q.z;}SPL.pts.geometry.attributes.position.needsUpdate=true;SPL.pts.visible=live;}
  {const on=P.swim&&P.y<seaWave(P.x,P.z)-.7;BUB.pts.visible=on||BUB.live;BUB.live=false;if(BUB.pts.visible){const hx=P.x+Math.sin(P.h)*.85,hz=P.z+Math.cos(P.h)*.85;for(let i=0;i<BUB.n;i++){const q=BUB.L[i];q.t+=dt;q.y+=dt*(1.2+i%3*.3);if(q.t>2||q.y>seaWave(q.x,q.z)-.05){if(on){q.t=0;q.x=hx+rnd(-.2,.2);q.y=P.y+.2;q.z=hz+rnd(-.2,.2);}else q.y=-999;}else BUB.live=true;BUB.pos[i*3]=q.x+Math.sin(q.t*6+i)*.05;BUB.pos[i*3+1]=q.y;BUB.pos[i*3+2]=q.z;}BUB.pts.geometry.attributes.position.needsUpdate=true;}}}
/* ---------- the wilds at run time: discoveries, gems, villagers, animated bits, GPS along the country roads ---------- */
save.disc=save.disc||{};save.gems=save.gems||[];
function wildPark(){for(const p of(WILD.parks||[]).concat(WILD.parkSummit?[WILD.parkSummit]:[]))newCar(p[0],p[1],p[2],p[3],'parked',p[4]);}
let wildT=0,wildFog=1;const VIL=[];
function inWildArea(x,z){return z<EXT.z0||(x<EXT.x0&&z<HZ.z0)||(x<HZ.x0&&z<WL.z1);}
/* Nexus diamonds: hidden in the towns, the countryside and inside buildings */
let DIAIM=null;save.dia=save.dia||[];const TPED=[];
function diaUpdate(dt){if(!DIAS.length)return;if(!DIAIM){const g=new T.OctahedronGeometry(.42,0);g.scale(1,1.5,1);DIAIM=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:lin('#bff3ff'),emissive:new T.Color('#4fd2ff'),emissiveIntensity:.9,roughness:.08,metalness:.35}),DIAS.length);DIAIM.frustumCulled=false;DIAIM.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(DIAIM);}
  const me=P.car||P,got=save.dia,N=DIAS.length;for(let i=0;i<N;i++){const g=DIAS[i],have=got.includes(i);dummy.position.set(g.x,g.y+Math.sin(time*2.4+i)*.15,g.z);dummy.rotation.set(0,time*2+i,0);dummy.scale.setScalar(have?.0001:1+.08*Math.sin(time*6+i));dummy.updateMatrix();DIAIM.setMatrixAt(i,dummy.matrix);
    if(!have&&Math.abs(me.x-g.x)<3&&Math.abs(me.z-g.z)<3&&hyp(me.x-g.x,me.z-g.z)<(P.car?2.6:1.6)&&Math.abs((P.car?heightAt(me.x,me.z):P.y)-(g.y-1.1))<2.6){got.push(i);save.money+=500;sfx('cash');const n=got.length;
      if(n>=N){save.money+=50000;banner(L('ĐÃ TÌM ĐỦ KIM CƯƠNG NEXUS','ALL NEXUS DIAMONDS FOUND'),L('Thưởng thêm $50.000','Bonus $50,000'),4);}else banner(L('KIM CƯƠNG NEXUS ','NEXUS DIAMOND ')+n+'/'+N,'+$500 · '+L('còn '+(N-n)+' viên đang trốn đâu đó',(N-n)+' more hidden out there'),2.6);writeSave();}}
  dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);DIAIM.instanceMatrix.needsUpdate=true;
  if(CINE&&P.inside==='cinema'){CINE.t+=dt;if(CINE.t>.08){CINE.t=0;const g=CINE.cv.getContext('2d'),w=512,h=256,k=time*.6;const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,`hsl(${(k*40)%360},60%,45%)`);gr.addColorStop(1,`hsl(${(k*40+120)%360},60%,25%)`);g.fillStyle=gr;g.fillRect(0,0,w,h);
      g.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<6;i++){const x=(i*97+k*60)%(w+80)-40,y=150+Math.sin(k*2+i)*40;g.beginPath();g.arc(x,y,18+i*3,0,7);g.fill();}g.fillStyle='#111';g.fillRect(0,h-40,w,40);g.fillStyle='#ffd166';g.font='700 26px Inter,sans-serif';g.textAlign='center';g.fillText(TT('NEXUS CITY: CUỘC PHIÊU LƯU MỚI'),w/2,h-12);CINE.tex.needsUpdate=true;}}}
function wildUpdate(dt){const A=WILD.anim,nk=1-tod.day,me=P.car||P;diaUpdate(dt);
  if(A.jet){const k=1+Math.sin(time*6)*.08;A.jet.scale.set(k,1+Math.sin(time*3)*.1,k);}
  if(A.mills)for(const m of A.mills)m.rotation.z+=dt*.9;
  if(A.boats)for(const b of A.boats)if(b.g){b.g.position.y=.05+Math.sin(time*1.3+b.ph)*.12;b.g.rotation.z=Math.sin(time*1.1+b.ph)*.04;}
  const wf=inWildArea(me.x,me.z)?(MOBILE?1.5:2.2):1;wildFog+=(wf-wildFog)*Math.min(1,dt*.6);scene.fog.far*=wildFog;
  if(A.fall)A.fall.offset.y+=dt*1.4;
  if(A.foam){const k=1+Math.sin(time*3)*.06;A.foam.scale.set(k,1,k);A.foam.material.opacity=.42+Math.sin(time*5)*.08;}
  if(A.fire){const f=A.fire,k=1+Math.sin(time*17)*.12+Math.sin(time*29)*.08;f.f1.scale.set(1,k,1);f.f2.scale.set(1,1.3-k*.3,1);f.gl.material.opacity=.35+nk*.65;if(A.fireSp){A.fireSp.material.opacity=.25+nk*.75;const q=5.5+Math.sin(time*13)*.4;A.fireSp.scale.set(q,q,1);}}
  if(A.blink)A.blink.visible=Math.floor(time*1.2)%2===0;
  if(A.flag)A.flag.rotation.y=Math.sin(time*1.7)*.25;
  if(A.beam){const b=A.beam;b.g.rotation.y+=dt*.9;b.g.visible=nk>.15;b.m.opacity=.16*Math.min(1,(nk-.15)*3);b.lamp.material.color.setHex(nk>.15?0xfff2b0:0xb8b8a8);}
  if(A.boat){A.boat.position.y=WILD.lake.y+Math.sin(time*1.4)*.06;A.boat.rotation.z=Math.sin(time*1.1)*.04;}
  // gems spin and bob; walk or drive through one to pick it up
  const im=WILD.gemIM;if(im){const got=save.gems,N=WILD.gems.length;WILD.gems.forEach((g,i)=>{const have=got.includes(i);dummy.position.set(g.x,g.y+Math.sin(time*2+i)*.18,g.z);dummy.rotation.set(0,time*1.6+i,0);dummy.scale.setScalar(have?.0001:1);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);
      if(!have&&Math.abs(me.x-g.x)<3.2&&Math.abs(me.z-g.z)<3.2&&hyp(me.x-g.x,me.z-g.z)<(P.car?3:1.9)&&Math.abs((P.car?heightAt(me.x,me.z):P.y)-(g.y-1.3))<3){got.push(i);save.money+=150;sfx('cash');const n=got.length;
        if(n>=N){save.money+=5000;banner(L('ĐÃ TÌM ĐỦ NGỌC NEXUS','ALL NEXUS GEMS FOUND'),L('Thưởng thêm $5.000','Bonus $5,000'),4);}else banner(L('NGỌC NEXUS ','NEXUS GEM ')+n+'/'+N,'+$150 · '+L('còn '+(N-n)+' viên ở ngoài kia',(N-n)+' more out there'),2.6);writeSave();}});
    dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);im.instanceMatrix.needsUpdate=true;}
  wildT-=dt;if(wildT>0)return;wildT=.5;
  for(const p of WILD.places){if(save.disc[p.id])continue;if(hyp(me.x-p.x,me.z-p.z)<p.r){save.disc[p.id]=1;save.money+=p.rw;sfx('cash');const k=WILD.places.filter(q=>save.disc[q.id]).length;
      banner(L('KHÁM PHÁ: ','DISCOVERED: ')+L(p.n,p.en),'+'+fmt$(p.rw)+' · '+L('Đã khám phá ','Explored ')+k+'/'+WILD.places.length,3.4);writeSave();break;}}
  const V=SP.village;if(V){for(let i=VIL.length-1;i>=0;i--)if(!npcs.includes(VIL[i]))VIL.splice(i,1);
    if(hyp(me.x-V.x,me.z-V.z)<150&&VIL.length<6){const a=Math.random()*6.28,r=8+Math.random()*30,x=V.x+Math.cos(a)*r,z=V.z+Math.sin(a)*r;if(!resolve(x,z,.4)&&hyp(x-P.x,z-P.z)>25){const n=newNPC('ped',x,z,{b:null,state:'walk'});n.h=Math.random()*6.28;VIL.push(n);}}}
  // townsfolk walking about in the new towns
  for(let i=TPED.length-1;i>=0;i--)if(!npcs.includes(TPED[i]))TPED.splice(i,1);
  if(!P.inside)for(const t of TOWNS){if(hyp(me.x-t.x,me.z-t.z)>t.r+60)continue;const lim=t.id==='westside'?14:9;for(let tries=0;tries<3&&TPED.length<lim;tries++){const a=Math.random()*6.28,r=Math.random()*t.r*.8,x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r;
      if(resolve(x,z,.5)||hyp(x-P.x,z-P.z)<22)continue;const n=newNPC('ped',x,z,{b:null,state:'walk'});n.h=Math.random()*6.28;TPED.push(n);}break;}}
function campRest(){if(stars>0){showPrompt(L('Cắt đuôi cảnh sát trước đã','Lose the police first'),1.6);return;}P.hp=maxHp();const h=tod.hour,night=h>=18||h<6;if(night)tod.hour=7;writeSave();sfx('door');
  banner(L('NGHỈ BÊN LỬA TRẠI','RESTED BY THE FIRE'),L('Hồi đầy máu','Full health')+(night?L(' · trời đã sáng',' · it is morning'):'')+L(' · đã lưu game',' · game saved'),3);}
function wildNearest(x,z){let best=null,bd=1e9;WILD.roads.forEach((r,ri)=>{for(let i=0;i<r.P.length;i+=3){const d=hyp(r.P[i][0]-x,r.P[i][1]-z);if(d<bd){bd=d;best={ri,i};}}});return best;}
function wildPath(a,b){const R=WILD.roads,seg=(ri,i0,i1)=>{const P=R[ri].P,o=[],st=i1>=i0?5:-5;for(let i=i0;st>0?i<i1:i>i1;i+=st)o.push(P[i]);o.push(P[i1]);return o;};
  // climb from a node to the root of its road tree: list of [road, index where we join it]
  const chain=n=>{const c=[[n.ri,n.i]];let r=n.ri;while(R[r].par!=null){c.push([R[r].par,R[r].pj]);r=R[r].par;}return c;};
  const ca=chain(a),cb=chain(b);let ia=-1,ib=-1;for(let x=0;x<ca.length&&ia<0;x++)for(let y=0;y<cb.length;y++)if(ca[x][0]===cb[y][0]){ia=x;ib=y;break;}
  if(ia<0){const ra=ca[ca.length-1][0],rb=cb[cb.length-1][0],ga=R[ra].gate,gb=R[rb].gate;let o=[];for(let x=0;x<ca.length;x++)o=o.concat(seg(ca[x][0],ca[x][1],0));o=o.concat(planRouteCity(ga[0],ga[1],gb[0],gb[1]));let t=[];for(let y=0;y<cb.length;y++)t=seg(cb[y][0],0,cb[y][1]).concat(t);return o.concat(t);}
  let o=[];for(let x=0;x<ia;x++)o=o.concat(seg(ca[x][0],ca[x][1],0));o=o.concat(seg(ca[ia][0],ca[ia][1],cb[ib][1]));let t=[];for(let y=0;y<ib;y++)t=seg(cb[y][0],0,cb[y][1]).concat(t);return o.concat(t);}
function planRoute(fx,fz,tx,tz){const fa=inAirport(fx,fz)&&fz>CW.z0+20,ta=inAirport(tx,tz)&&tz>CW.z0+20;if(fa&&ta)return[[fx,fz],[tx,tz]];if(ta)return planRoute(fx,fz,0,HALF-3).concat([[0,CW.z0+4],[0,AP.z0+8],[tx,tz]]);if(fa)return[[fx,fz],[0,AP.z0+8],[0,CW.z0+4]].concat(planRoute(0,HALF-3,tx,tz));
  const fw=inWildArea(fx,fz),tw=inWildArea(tx,tz);if(!WILD.roads||(!fw&&!tw))return planRouteCity(fx,fz,tx,tz);
  const rootOf=n=>{let r=n.ri;while(WILD.roads[r].par!=null)r=WILD.roads[r].par;return r;};let pts;
  if(fw&&tw)pts=[[fx,fz]].concat(wildPath(wildNearest(fx,fz),wildNearest(tx,tz)),[[tx,tz]]);
  else if(tw){const nb=wildNearest(tx,tz),rr=rootOf(nb),gt=WILD.roads[rr].gate;pts=planRouteCity(fx,fz,gt[0],gt[1]).concat(wildPath({ri:rr,i:0},nb),[[tx,tz]]);}
  else{const na=wildNearest(fx,fz),rr=rootOf(na),gt=WILD.roads[rr].gate;pts=[[fx,fz]].concat(wildPath(na,{ri:rr,i:0}),planRouteCity(gt[0],gt[1],tx,tz));}
  const out=[pts[0]];for(let k=1;k<pts.length;k++){const q=out[out.length-1];if(hyp(pts[k][0]-q[0],pts[k][1]-q[1])>.5)out.push(pts[k]);}return out;}
/* ---------- planes at run time: flying your own plane, airliners crossing the sky, airport traffic, the sightseeing flight ---------- */
const PT={cessna:{max:62,acc:.55,vr:24,stall:18,turn:.95,bank:.75,pitch:.9,taxi:1.1,rad:5,side:2.8,cam:15},sjet:{max:230,acc:.55,vr:46,stall:34,turn:1,bank:.95,pitch:.9,taxi:.9,rad:7,side:3.6,cam:22},jet:{max:135,acc:.32,vr:50,stall:40,turn:.62,bank:.8,pitch:.7,taxi:.6,rad:8,side:4.4,cam:26}};
function planeGround(x,z){const b=blockAt(x,z);if(b&&x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1)return{y:inCut(b,x,z)?0:.25,land:true};const LK=WILD.lake,inLake=LK&&hyp(x-LK.x,z-LK.z)<LK.r-2;
  const land=!inLake&&AREAS.some(a=>x>=a.x0&&x<=a.x1&&z>=a.z0&&z<=a.z1);return{y:inLake?LK.y:land?heightAt(x,z):0,land};}
function poseP(p){p.g.position.set(p.x,p.y,p.z);p.g.rotation.set(-p.p,p.h,p.r);}
function nearPlane(){let best=null,bd=1e9;for(const p of AIR.planes){if(p.wreck>0||p.air||p===P.plane||p.locked)continue;const d=hyp(P.x-p.x,P.z-p.z),r=p.type==='jet'||p.type==='sjet'?9:6;if(d<r&&d<bd){bd=d;best=p;}}return best;}
function enterPlane(p){P.plane=p;p.thr=0;p.spd=0;P.H.root.visible=false;P.aiming=false;radioStop();cam.lastDrag=-1e9;
  showPrompt(MOBILE?L('Cần gạt: ngóc/chúi mũi, lượn · Chạy: tăng ga · Phanh: giảm ga','Stick: pitch and turn · Run: throttle up · Brake: throttle down'):L('W/S: ga · ↑/↓: ngóc/chúi mũi · A/D: lượn · F: xuống khi đã dừng','W/S: throttle · ↑/↓: nose up/down · A/D: turn · F: get out when stopped'),6);}
function exitPlane(){const p=P.plane;if(!p)return;if(p.air||p.spd>4){if(p.air&&save.para){bailOut(p,false,false);return;}showPrompt(p.air?L('Hạ cánh rồi mới xuống được · hoặc mua dù ở Súng Tầm Xa để nhảy dù','Land before getting out · or buy a parachute at Long Range Guns to jump'):L('Hạ cánh và dừng hẳn rồi mới xuống được','Land and stop before getting out'),2.2);return;}
  const s=PT[p.type].side;for(const d of[s,-s]){const x=p.x+Math.cos(p.h)*d,z=p.z-Math.sin(p.h)*d;if(!resolve(x,z,.4)){P.x=x;P.z=z;break;}}P.plane=null;p.thr=0;P.H.root.visible=true;P.y=planeGround(P.x,P.z).y;P.h=p.h;}
function crashPlane(p,water){p.wreck=30;p.air=false;p.spd=0;p.thr=0;for(let k=0;k<6;k++)fx3(p.x+rnd(-4,4),p.y+rnd(0,4),p.z+rnd(-4,4),true);sfx('crash');cam.shake=Math.max(cam.shake,.6);p.g.visible=false;
  if(P.plane===p){P.plane=null;P.H.root.visible=true;const g=planeGround(p.x,p.z);if(water||!g.land){P.x=AIR.arrive.x;P.z=AIR.arrive.z;banner(L('MÁY BAY RƠI XUỐNG NƯỚC','PLANE DITCHED'),L('Cứu hộ đã đưa bạn về sân bay','Rescuers brought you back to the airport'),3);}else{P.x=p.x;P.z=p.z;const q=resolve(P.x,P.z,.4);if(q){P.x+=q[0];P.z+=q[1];}banner(L('MÁY BAY RƠI','PLANE DOWN'),L('Máy bay sẽ được đưa về nhà chứa','The plane will be back in its hangar'),3);}
    P.y=planeGround(P.x,P.z).y;hurtPlayer(55);P.koT=2.2;P.H.ko=1;P.getUp=true;}}
function planeStep(p,dt,inp){const S=PT[p.type],ox=p.x,oz=p.z,oy=p.y;
  p.thr=clamp(p.thr+inp.thr*.5*dt,0,1);const tgt=p.thr*S.max;p.spd+=(tgt-p.spd)*(tgt>p.spd?S.acc:.25)*dt;
  if(!p.air){if(inp.thr<0&&p.thr<.05)p.spd=Math.max(0,p.spd-10*dt);
    p.h-=inp.turn*S.taxi*dt*clamp(p.spd/10,.25,1)*(p.spd>.5?1:0);p.r+=(0-p.r)*Math.min(1,6*dt);
    if(inp.pitch>0&&p.spd>S.vr){p.p=Math.min(p.p+.45*dt,.22);if(p.p>.07){p.air=true;p.y+=.5;p.toldVr=0;}}else p.p+=(0-p.p)*Math.min(1,4*dt);
    if(p.spd>S.vr*.6&&inp.pitch>0&&p.spd<=S.vr&&!p.toldVr){p.toldVr=1;showPrompt(L('Tăng tốc thêm để cất cánh','More speed to take off'),1.4);}}
  else{p.r+=(inp.turn*S.bank-p.r)*Math.min(1,2.6*dt);p.h-=Math.sin(p.r)*S.turn*dt;
    p.p+=inp.pitch*S.pitch*dt;if(!inp.pitch)p.p-=p.p*.25*dt;p.p=clamp(p.p,-.7,.75);
    const lift=clamp((p.spd-S.stall)/(S.vr-S.stall),0,1);if(lift<1){p.p-=(1-lift)*.7*dt;if(!p.toldStall&&p.spd<S.stall){p.toldStall=1;showPrompt(L('Mất lực nâng · tăng ga, chúi mũi xuống','Stalling · more throttle, nose down'),1.6);}}else p.toldStall=0;
    p.spd-=Math.sin(p.p)*9.8*.55*dt;p.spd=Math.max(0,p.spd);p.y+=(Math.sin(p.p)*p.spd-(1-lift)*12)*dt;p.y=Math.min(p.y,1100);}
  const cp=Math.cos(p.p);p.x+=Math.sin(p.h)*cp*p.spd*dt;p.z+=Math.cos(p.h)*cp*p.spd*dt;
  if(hyp(p.x,p.z)>2700){p.h=lerpA(p.h,Math.atan2(-p.x,-p.z),Math.min(1,.9*dt));if(!p.toldEdge){p.toldEdge=1;showPrompt(L('Hết vùng bay · quay lại thành phố','Edge of the airspace · turning back'),2);}}else p.toldEdge=0;
  const g=planeGround(p.x,p.z);
  // landing assist: close to solid ground the wings level, the nose flares and the sink rate is held to a gentle touchdown
  if(p.air&&g.land){const agl=p.y-g.y;if(agl<32){const k=1-agl/32;
      if(!inp.turn)p.r+=(0-p.r)*Math.min(1,(1.5+3*k)*dt);
      if(inp.pitch<=0){const tgt=-.1+.07*k;if(p.p<tgt||(!inp.pitch&&p.thr<.6))p.p+=(tgt-p.p)*Math.min(1,(1+2.5*k)*dt);}
      if(p.p<-.05&&!p.toldFlare&&agl<20){p.toldFlare=1;showPrompt(L('Gần mặt đất · tự động nâng mũi','Close to the ground · auto flare'),1.4);}
      const maxSink=2.5+agl*.45;if((p.y-oy)/dt<-maxSink)p.y=oy-maxSink*dt;}else p.toldFlare=0;}
  if(p.air){if(p.y<=g.y){const vs=(p.y-oy)/Math.max(dt,1e-4);
      if(!g.land||vs<-30||Math.abs(p.r)>1.05||p.p<-.75){p.y=g.y;crashPlane(p,!g.land);return;}
      const rough=vs<-9||Math.abs(p.r)>.55;p.y=g.y;p.p=Math.max(0,p.p);p.r=0;
      if(rough){p.spd*=.75;p.y=g.y+.6;p.p=.05;p.bounce=(p.bounce||0)+1;cam.shake=Math.max(cam.shake,.4);sfx('crash');if(P.plane===p)hurtPlayer(8);showPrompt(L('Hạ cánh mạnh! Máy bay nảy lên','Hard landing! The plane bounced'),1.6);if(p.bounce<3){p.air=true;p.toldVr=0;poseP(p);return;}}
      p.air=false;p.bounce=0;p.toldFlare=0;cam.shake=Math.max(cam.shake,.12);showPrompt(L('Hạ cánh!','Touchdown!'),1.2);}}
  else{if(!g.land&&p.spd>1){crashPlane(p,true);return;}p.y=g.y;}
  // hitting buildings, trees and poles
  let hit=false;const rr=S.rad*(p.type==='jet'?.45:.4);query(p.x,p.z,S.rad+2,c=>{if(hit||c.off||c.lv!==undefined)return;if(c.t==='b'){if(p.y<c.h+g.y-.3&&p.x>c.x0-rr&&p.x<c.x1+rr&&p.z>c.z0-rr&&p.z<c.z1+rr)hit=true;}else if(c.r!==undefined&&!c.lamp&&p.y-g.y<9&&hyp(p.x-c.x,p.z-c.z)<c.r+rr*.6)hit=true;});
  if(hit){if(p.air||p.spd>14){crashPlane(p,false);return;}p.x=ox;p.z=oz;p.spd=0;p.thr=0;}
  poseP(p);}
/* the sightseeing flight: a fixed path over the city, the coast and the wilds, then back to land */
const TOUR=(()=>{const W=[[-520,0,950],[-150,0,950],[140,24,950],[430,95,940],[720,165,760],[640,200,300],[540,220,-200],[520,235,-800],[500,240,-1230],[160,245,-1130],[-220,235,-960],[-520,265,-1330],[-720,225,-920],[-640,210,-660],[-690,200,170],[-320,190,110],[-20,180,-60],[320,170,260],[900,160,720],[1550,140,960],[1050,80,950],[560,0,950],[-160,0,950]];
  const raw=[];for(let k=0;k<W.length-1;k++){const p0=W[Math.max(0,k-1)],p1=W[k],p2=W[k+1],p3=W[Math.min(W.length-1,k+2)];for(let t=0;t<1;t+=1/40){const t2=t*t,t3=t2*t;raw.push([0,1,2].map(j=>.5*(2*p1[j]+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3)));}}raw.push(W[W.length-1]);
  const pts=[],s=[];let acc=0;for(let i=0;i<raw.length;i++){if(i)acc+=hyp(raw[i][0]-raw[i-1][0],raw[i][2]-raw[i-1][2]);const[x,y,z]=raw[i],onRw=Math.abs(z-AIR.RZ)<30&&x>-570&&x<610&&y<6;const gq=planeGround(x,z);pts.push([x,onRw?AP.y:Math.max(AP.y+y,gq.y+(gq.land&&!inAirport(x,z)?45:3)),z]);s.push(acc);}
  return{pts,s,S:acc,poi:[['Bãi biển & vòng quay','The beach & Ferris wheel',500,-352],['Hải đăng Mũi Bắc','North Cape Lighthouse',SP.lighthouse?SP.lighthouse.x:500,SP.lighthouse?SP.lighthouse.z:-1260],['Khu cắm trại Thông Reo','Whispering Pines Camp',150,-1080],['Hồ Gương & Thác Bạc','Mirror Lake & Silver Falls',-230,-960],['Đỉnh Nexus','Nexus Peak',-520,-1330],['Làng Thông','Pine Village',-640,-720],['Đèo Nexus','Nexus Pass',-694,184],['Trung tâm & Ngân hàng Nexus','Downtown & Nexus Bank',0,0],['Sân bay quốc tế Nexus','Nexus International Airport',0,850]]};})();
function bookTour(){if(stars>0){showPrompt(L('Cắt đuôi cảnh sát trước đã','Lose the police first'),1.6);return;}if(save.money<250){showPrompt(L('Không đủ tiền · vé $250','Not enough money · ticket $250'),1.6);return;}
  save.money-=250;sfx('cash');P.tour={s:0,i:0,shown:{},v:0};const T0=AIR.tour;T0.air=true;P.H.root.visible=false;cam.lastDrag=-1e9;
  banner('NX777 · NEXUS AIR',L('Bay ngắm cảnh · cài dây an toàn','Sightseeing flight · seatbelts on'),3);showPrompt(L('F: kết thúc chuyến bay bất cứ lúc nào','F: end the flight at any time'),4);}
function endTour(){const T0=AIR.tour;P.tour=null;T0.x=T0.home.x;T0.z=T0.home.z;T0.h=T0.home.h;T0.y=AP.y;T0.p=T0.r=0;T0.air=false;poseP(T0);
  P.x=AIR.arrive.x;P.z=AIR.arrive.z;P.y=AP.y;P.H.root.visible=true;banner(L('HẠ CÁNH AN TOÀN','LANDED SAFELY'),L('Cảm ơn bạn đã bay cùng Nexus Air','Thanks for flying Nexus Air'),3);writeSave();}
function tourStep(dt){const q=P.tour,R=TOUR,T0=AIR.tour;const v=Math.min(95,6+Math.sqrt(2*3*q.s),Math.sqrt(2*4.2*Math.max(0,R.S-q.s))+1);q.v=v;q.s+=v*dt;
  if(q.s>=R.S){endTour();return;}while(q.i<R.s.length-2&&R.s[q.i+1]<q.s)q.i++;const i=q.i,k=clamp((q.s-R.s[i])/Math.max(1e-3,R.s[i+1]-R.s[i]),0,1),a=R.pts[i],b=R.pts[i+1];
  const x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k,z=a[2]+(b[2]-a[2])*k,dx=b[0]-a[0],dz=b[2]-a[2],hd=hyp(dx,dz),nh=Math.atan2(dx,dz);
  const dh=((nh-T0.h+Math.PI*3)%(Math.PI*2))-Math.PI;T0.r+=(clamp(-dh/Math.max(dt,1e-3)*.9,-.5,.5)-T0.r)*Math.min(1,2*dt);T0.h=nh;T0.p+=(Math.atan2(b[1]-a[1],hd||1)-T0.p)*Math.min(1,3*dt);T0.x=x;T0.y=y;T0.z=z;poseP(T0);
  P.x=x;P.z=z;P.y=y;P.moving=v;
  for(const[n,en,px,pz]of R.poi){if(q.shown[n])continue;if(hyp(px-x,pz-z)<380&&y>20){q.shown[n]=1;showPrompt(L('Bên dưới: ','Below: ')+L(n,en),3.2);break;}}}
function airUpdate(dt){const nk=1-tod.day,blink=Math.floor(time*1.3)%2===0;
  for(const p of AIR.sky){if(p.down||p.gone>0)continue;const oh=p.h;p.a+=p.w*dt;p.x=Math.cos(p.a)*p.R;p.z=-300+Math.sin(p.a)*p.R;p.h=Math.atan2(-Math.sin(p.a)*p.w,Math.cos(p.a)*p.w);p.y=p.alt;p.r=p.w>0?-.18:.18;p.p=0;poseP(p);p.strobe.visible=blink;if(p.glow){p.glow.visible=nk>.2&&blink;}}
  for(const p of AIR.planes){if(p.prop)p.prop.rotation.z+=(p===P.plane?(.5+p.thr*1.2+p.spd*.02):0)*60*dt;p.strobe.visible=p===P.plane?blink:false;
    if(p.wreck>0){p.wreck-=dt;if(p.wreck<=0){if(hyp(P.x-p.home.x,P.z-p.home.z)>60){p.x=p.home.x;p.z=p.home.z;p.h=p.home.h;p.y=AP.y;p.p=p.r=0;p.spd=p.thr=0;p.g.visible=true;poseP(p);}else p.wreck=5;}}}
  if(AIR.beacon)AIR.beacon.material.color.setHex(Math.floor(time*1.6)%2?0x5cff8a:0xffffff);if(AIR.sock)AIR.sock.rotation.y=Math.sin(time*.7)*.4;
  AIR.tour.strobe.visible=!!P.tour&&blink;
  // a widebody that lands from the east, rolls out, turns round and takes off again
  const tr=AIR.traffic,Y=AP.y;if(tr.down||tr.gone>0)return;tr.t-=dt;
  if(tr.st==='wait'){if(tr.t<=0&&!P.tour){tr.st='land';tr.k=0;tr.g.visible=true;tr.spd=75;}}
  else if(tr.st==='land'){tr.k+=dt*75/2080;const k=Math.min(1,tr.k);tr.x=2600-2080*k;tr.z=AIR.RZ;tr.y=Y+250*(1-k);tr.h=-Math.PI/2;tr.p=.05;tr.r=0;if(k>=1){tr.st='roll';tr.y=Y;tr.p=0;}}
  else if(tr.st==='roll'){tr.spd=Math.max(0,tr.spd-4*dt);tr.x-=tr.spd*dt;if(tr.spd<=0){tr.st='hold';tr.t=14;}}
  else if(tr.st==='hold'){if(tr.t<=0){tr.st='pivot';tr.t=9;}}
  else if(tr.st==='pivot'){tr.h=-Math.PI/2+Math.PI*(1-Math.max(0,tr.t)/9);if(tr.t<=0){tr.st='takeoff';tr.spd=0;tr.h=Math.PI/2;}}
  else if(tr.st==='takeoff'){tr.spd=Math.min(82,tr.spd+3*dt);tr.x+=tr.spd*dt;if(tr.spd>58){tr.p+=(.13-tr.p)*Math.min(1,dt);tr.y+=Math.sin(tr.p)*tr.spd*dt;}if(tr.x>2900){tr.st='wait';tr.t=50;tr.g.visible=false;}}
  if(tr.st!=='wait'){poseP(tr);tr.strobe.visible=blink;}}
/* ================= SKY CRASH: mid-air collisions with bot planes, explosions with flying debris, freefall and the parachute =================
   Bot planes: AIR.sky (high airliners), AIR.bots (low circuits over the city), AIR.traffic. skyCollide(pl) tests the player's plane against them.
   A hit: fireball + smoke + debris (BOOM), the bot breaks and falls (skyDown). The player's free plane falls too; NEXUS ONE (p.keep) goes back home.
   The player is thrown out and falls (P.fall, fallStep). Hitting the ground without a parachute = wasted() (hospital).
   Parachute: bought at Long Range Guns (save.para, reusable), key 3 opens it while falling (paraKey). In a flying plane, 3 or F jumps out with it. */
const SKYR={cessna:[5.5,1.6],sjet:[10,2.3],jet:[9.5,2],airliner:[18,3.5]};
AIR.bots=[['cessna','#e76f51',620,170,.05,0,-150],['jet','#0ea5e9',950,250,-.034,-100,-250],['cessna','#f4d35e',430,140,-.07,250,120],['jet','#e11d48',1350,320,.027,0,-300],['cessna','#7c3aed',700,210,.045,-350,-500]].map(([t,c,R,alt,w,cx,cz],i)=>{const p=makePlane(t,c,c);p.type=t;p.R=R;p.alt=alt;p.w=w;p.cx=cx;p.cz=cz;p.a=i*1.7;p.col=c;p.bot=true;p.x=cx+R;p.z=cz;p.y=alt;p.h=p.p=p.r=0;poseP(p);return p;});
for(const p of AIR.sky){p.type=p.type||'airliner';p.bot=true;}AIR.traffic.bot=true;AIR.traffic.type=AIR.traffic.type||'airliner';
SJ.keep=true;
const BOOM={fire:[],smoke:[],deb:[],down:[],n:90};
{const ft=makeTex(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,31);r.addColorStop(0,'rgba(255,250,220,1)');r.addColorStop(.25,'rgba(255,190,70,.95)');r.addColorStop(.6,'rgba(230,80,20,.6)');r.addColorStop(1,'rgba(120,20,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);},{repeat:false});
  for(let k=0;k<16;k++){const s=new T.Sprite(new T.SpriteMaterial({map:ft,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));s.visible=false;s.renderOrder=6;scene.add(s);BOOM.fire.push({s,t:0,L:1,a:1,b:4,vy:0});}
  for(let k=0;k<44;k++){const s=new T.Sprite(new T.SpriteMaterial({map:smkTex,transparent:true,depthWrite:false,color:0x333333}));s.visible=false;scene.add(s);BOOM.smoke.push({s,t:0,L:1,a:1,b:4,vy:0});}
  const dm=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.65,metalness:.35}),BOOM.n);dm.instanceMatrix.setUsage(T.DynamicDrawUsage);dm.frustumCulled=false;dm.castShadow=false;
  const z=new T.Matrix4().makeScale(0,0,0),wc=new T.Color(1,1,1);for(let i=0;i<BOOM.n;i++){dm.setMatrixAt(i,z);dm.setColorAt(i,wc);BOOM.deb.push({on:false});}scene.add(dm);BOOM.dm=dm;BOOM.i=0;BOOM.fi=0;BOOM.si=0;}
function boomFire(x,y,z,a,b,L,vy){const f=BOOM.fire[BOOM.fi++%BOOM.fire.length];f.t=L;f.L=L;f.a=a;f.b=b;f.vy=vy||0;f.s.position.set(x,y,z);f.s.material.rotation=Math.random()*6;f.s.visible=true;}
function boomSmoke(x,y,z,a,b,L,c){const f=BOOM.smoke[BOOM.si++%BOOM.smoke.length];f.t=L;f.L=L;f.a=a;f.b=b;f.vy=1.5+Math.random()*2;f.s.position.set(x,y,z);f.s.material.color.set(c||'#2e2e2e');f.s.visible=true;}
function boomDebris(x,y,z,n,pow,vx,vz,cols){for(let k=0;k<n;k++){const d=BOOM.deb[BOOM.i++%BOOM.n],u=Math.random()*6.283,v=Math.random()*2-1,q=Math.sqrt(1-v*v),s=(6+Math.random()*16)*pow;
    Object.assign(d,{on:true,x,y,z,vx:Math.cos(u)*q*s+(vx||0)*.5,vy:v*s+4*pow,vz:Math.sin(u)*q*s+(vz||0)*.5,rx:Math.random()*6,ry:Math.random()*6,rz:0,wx:rnd(-9,9),wy:rnd(-9,9),sx:rnd(.25,1.3)*pow,sy:rnd(.08,.4)*pow,sz:rnd(.25,1)*pow,rest:0,k:1});
    BOOM.dm.setColorAt((BOOM.i-1)%BOOM.n,new T.Color(cols[k%cols.length]));}BOOM.dm.instanceColor.needsUpdate=true;}
function boom(x,y,z,pow,vx,vz,cols){for(let k=0;k<6;k++)boomFire(x+rnd(-3,3)*pow,y+rnd(-2,3)*pow,z+rnd(-3,3)*pow,3*pow,rnd(12,20)*pow,rnd(.8,1.4),rnd(0,3));
  for(let k=0;k<10;k++)boomSmoke(x+rnd(-4,4)*pow,y+rnd(-1,4)*pow,z+rnd(-4,4)*pow,4*pow,rnd(18,30)*pow,rnd(4,6.5));
  boomDebris(x,y,z,Math.round(26*Math.min(1.4,pow)),pow,vx,vz,cols||['#f4f4f2','#9ca3af','#1f2937','#3a3a3a']);
  const d=hyp(camera.position.x-x,camera.position.z-z);cam.shake=Math.max(cam.shake,clamp(1.1-d/400,.15,1));sfx('thunder');sfx('crash');sfx('heavy');}
const _bm=new T.Matrix4(),_bq=new T.Quaternion(),_be=new T.Euler(),_bp=new T.Vector3(),_bs=new T.Vector3();
function skyVel(p){if(p.R)return[-Math.sin(p.a)*p.R*p.w,Math.cos(p.a)*p.R*p.w];const s=p.spd||0,c=Math.cos(p.p||0);return[Math.sin(p.h)*c*s,Math.cos(p.h)*c*s];}
/* a plane breaks up and falls; on the ground it blows up. bots come back later, free planes go back to their hangar */
function skyDown(p,vx,vz){if(p.down)return;p.down={vx,vz,vy:-2,sp:rnd(-1.4,1.4),sr:rnd(1.2,2.6)*(Math.random()<.5?-1:1),st:0};p.air=false;if(!p.bot){p.wreck=999;p.spd=p.thr=0;}BOOM.down.push(p);}
function skyHome(p){p.x=p.home.x;p.z=p.home.z;p.h=p.home.h;p.y=AP.y;p.p=p.r=0;p.spd=p.thr=0;p.air=false;p.down=null;p.wreck=0;p.g.visible=true;poseP(p);}
function skyTick(dt){
  // the low bot planes fly their circuits
  for(const p of AIR.bots){if(p.gone>0){p.gone-=dt;if(p.gone>0)continue;p.gone=0;p.down=null;p.g.visible=true;}if(p.down)continue;p.a+=p.w*dt;p.x=p.cx+Math.cos(p.a)*p.R;p.z=p.cz+Math.sin(p.a)*p.R;p.h=Math.atan2(-Math.sin(p.a)*p.w,Math.cos(p.a)*p.w);p.y=p.alt+Math.sin(time*.2+p.R)*12;p.r=p.w>0?-.22:.22;p.p=0;poseP(p);}
  for(const p of AIR.sky)if(p.gone>0){p.gone-=dt;if(p.gone<=0){p.gone=0;p.down=null;p.g.visible=true;}}
  {const tr=AIR.traffic;if(tr.gone>0){tr.gone-=dt;if(tr.gone<=0){tr.gone=0;tr.down=null;tr.st='wait';tr.t=40;}}}
  // falling wrecks
  for(let i=BOOM.down.length-1;i>=0;i--){const p=BOOM.down[i],D=p.down;D.vy=Math.max(D.vy-9.8*dt,-70);D.vx*=Math.exp(-.25*dt);D.vz*=Math.exp(-.25*dt);p.x+=D.vx*dt;p.z+=D.vz*dt;p.y+=D.vy*dt;
    p.p=Math.max(-1.2,(p.p||0)-.5*dt);p.r+=D.sr*dt;p.h+=D.sp*dt;poseP(p);D.st-=dt;if(D.st<=0){D.st=.07;boomSmoke(p.x,p.y+2,p.z,2,9,3,'#2b2b2b');if(Math.random()<.6)boomFire(p.x+rnd(-1,1),p.y+2,p.z+rnd(-1,1),1.5,4,.35);}
    const g=planeGround(p.x,p.z);if(p.y<=g.y){p.y=g.y;BOOM.down.splice(i,1);p.g.visible=false;const big=p.type==='airliner'?1.6:1.1;
      if(g.land)boom(p.x,g.y+2,p.z,big,D.vx,D.vz,['#9ca3af',p.col||'#f4f4f2','#1f2937','#3a3a3a']);else{splash(p.x,p.z,24,2.2);boomSmoke(p.x,g.y+2,p.z,6,26,4,'#cfd8dc');sfx('crash');}
      if(p.bot){p.gone=p===AIR.traffic?50:45;}else{p.down=null;p.wreck=30;p.air=false;}}}
  // explosion sprites
  for(const f of BOOM.fire){if(f.t<=0)continue;f.t-=dt;const k=1-f.t/f.L;f.s.scale.setScalar(f.a+(f.b-f.a)*Math.sqrt(k));f.s.position.y+=f.vy*dt;f.s.material.opacity=Math.max(0,1-k*k);f.s.material.color.setRGB(1,1-k*.55,1-k*.8);if(f.t<=0)f.s.visible=false;}
  for(const f of BOOM.smoke){if(f.t<=0)continue;f.t-=dt;const k=1-f.t/f.L;f.s.scale.setScalar(f.a+(f.b-f.a)*Math.sqrt(k));f.s.position.y+=f.vy*dt;f.s.material.opacity=.75*Math.min(1,k*6)*(1-k);if(f.t<=0)f.s.visible=false;}
  // debris
  let any=false;const dm=BOOM.dm;for(let i=0;i<BOOM.n;i++){const d=BOOM.deb[i];if(!d.on)continue;any=true;
    if(!d.rest){d.vy-=14*dt;d.vx*=Math.exp(-.35*dt);d.vz*=Math.exp(-.35*dt);d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.rx+=d.wx*dt;d.ry+=d.wy*dt;
      const g=planeGround(d.x,d.z);if(d.y<=g.y+d.sy*.5){if(!g.land){d.on=false;dm.setMatrixAt(i,_bm.makeScale(0,0,0));continue;}if(Math.abs(d.vy)>5){d.y=g.y+d.sy*.5;d.vy*=-.3;d.vx*=.5;d.vz*=.5;d.wx*=.5;d.wy*=.5;}else{d.y=g.y+d.sy*.5;d.rest=12;d.rx=0;d.rz=0;}}}
    else{d.rest-=dt;if(d.rest<1)d.k=Math.max(0,d.rest);if(d.rest<=0){d.on=false;dm.setMatrixAt(i,_bm.makeScale(0,0,0));continue;}}
    _be.set(d.rx,d.ry,d.rz);_bq.setFromEuler(_be);_bp.set(d.x,d.y,d.z);_bs.set(d.sx*d.k,d.sy*d.k,d.sz*d.k);dm.setMatrixAt(i,_bm.compose(_bp,_bq,_bs));}
  if(any||BOOM.wasAny)dm.instanceMatrix.needsUpdate=true;BOOM.wasAny=any;
  if(P.fall)paraPose(dt);}
/* the player's plane against every bot plane in the sky */
function skyCollide(pl){const A=SKYR[pl.type]||SKYR.cessna,ay=pl.y+A[1];const list=AIR.bots.concat(AIR.sky);if(AIR.traffic.st!=='wait')list.push(AIR.traffic);
  for(const b of list){if(b.down||b.gone>0||!b.g.visible)continue;const B=SKYR[b.type]||SKYR.airliner,lim=(A[0]+B[0])*.5+1;const dx=b.x-pl.x,dy=b.y+B[1]-ay,dz=b.z-pl.z;if(Math.abs(dx)>lim||Math.abs(dz)>lim||Math.abs(dy)>lim)continue;if(dx*dx+dy*dy+dz*dz>lim*lim)continue;
    const[bvx,bvz]=skyVel(b),[pvx,pvz]=skyVel(pl);boom((pl.x+b.x)/2,(ay+b.y+B[1])/2,(pl.z+b.z)/2,b.type==='airliner'?1.7:1.3,(bvx+pvx)/2,(bvz+pvz)/2,['#f4f4f2','#9ca3af',b.col||'#c0392b','#1f2937',pl.type==='sjet'?'#0f1115':'#e5e7eb']);
    skyDown(b,bvx*.6,bvz*.6);
    banner(L('VA CHẠM TRÊN KHÔNG!','MID-AIR COLLISION!'),save.para?L('Bấm 3 để bung dù!','Press 3 to open your parachute!'):L('Không có dù · bạn đang rơi tự do','No parachute · you are in freefall'),3.2);
    bailOut(pl,false,true);return true;}
  return false;}
/* leaving a flying plane: freefall starts. auto: open the parachute after a moment (jumped with key 3) */
function bailOut(pl,auto,hit){const[vx,vz]=skyVel(pl);P.plane=null;P.H.root.visible=true;P.aiming=false;P.koT=0;P.H.ko=0;
  if(pl.keep){if(!hit){boomSmoke(pl.x,pl.y+2,pl.z,2,6,1.5,'#dddddd');}skyHome(pl);showPrompt(L('Nexus One đã tự bay về nhà chứa','The Nexus One flew itself back to the hangar'),2.6);}
  else if(hit)skyDown(pl,vx*.5,vz*.5);else skyDown(pl,vx*.9,vz*.9);
  P.x=pl.x;P.z=pl.z;P.y=pl.y+(hit?3:1.5);P.vy=0;P.fall={vx:vx*.4,vz:vz*.4,vy:hit?6:2,chute:false,open:0,t:0,auto:auto?.6:-1,hud:{x:P.x,y:P.y,z:P.z,spd:0}};
  P.H.root.rotation.order='YXZ';cam.lastDrag=-1e9;if(!hit)showPrompt(save.para?L('Nhảy dù! Bấm 3 để bung dù','Skydiving! Press 3 to open the parachute'):L('Bạn đang rơi tự do!','You are in freefall!'),2.4);}
/* key 3 */
function paraKey(){if(!save.para){showPrompt(L('Chưa có dù · mua ở Súng Tầm Xa','No parachute · buy one at Long Range Guns'),1.8);return;}
  if(P.plane&&P.plane.air){bailOut(P.plane,true,false);return;}
  if(!P.fall){showPrompt(L('Chỉ bung dù được khi đang rơi trên không','You can only open the parachute while falling through the air'),1.8);return;}
  if(P.fall.chute)return;P.fall.chute=true;P.fall.open=0;sfx('swish');sfx('thump');paraMesh().visible=true;cam.shake=Math.max(cam.shake,.15);
  showPrompt(MOBILE?L('Dù đã bung · cần gạt để lượn','Parachute open · steer with the stick'):L('Dù đã bung · WASD để lượn','Parachute open · WASD to steer'),2.4);}
let PARA=null;
function paraMesh(){if(PARA)return PARA;const g=new T.Group();
  const tx=makeTex(256,32,(c,w,h)=>{for(let k=0;k<8;k++){c.fillStyle=k%2?'#1f2937':'#c1f354';c.fillRect(k*w/8,0,w/8+1,h);}},{repeat:false});
  const sg=new T.SphereGeometry(4,24,8,0,Math.PI*2,0,.8);const dome=new T.Mesh(sg,new T.MeshStandardMaterial({map:tx,side:T.DoubleSide,roughness:.8}));dome.scale.y=.45;dome.position.y=5;g.add(dome);
  const pts=[],rr=4*Math.sin(.8),ry=5+4*Math.cos(.8)*.45;for(let k=0;k<8;k++){const a=k/8*Math.PI*2;pts.push(Math.cos(a)*rr,ry,Math.sin(a)*rr,Math.cos(a)*.2,1.45,Math.sin(a)*.12);}
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.add(new T.LineSegments(lg,new T.LineBasicMaterial({color:0x222222})));
  g.visible=false;scene.add(g);PARA=g;g.dome=dome;return g;}
function paraPose(dt){const F=P.fall;if(!F||!F.chute||!PARA)return;F.open=Math.min(1,F.open+dt*1.8);const k=F.open,e=1-(1-k)*(1-k);PARA.position.set(P.x,P.y,P.z);PARA.rotation.set(0,P.h,0,'YXZ');PARA.rotation.order='YXZ';PARA.rotation.x=F.lean||0;PARA.scale.set(.2+.8*e,.3+.7*e,.2+.8*e);}
function fallEnd(){if(!P.fall)return;P.fall=null;if(PARA)PARA.visible=false;const H=P.H;H.root.rotation.set(0,P.h,0);H.root.rotation.order='XYZ';}
function fallStep(dt){const F=P.fall;F.t+=dt;if(F.auto>0){F.auto-=dt;if(F.auto<=0&&!F.chute)paraKey();}if(MOBILE&&tb.jump&&!F.chute&&save.para)paraKey();
  const fwd=clamp((K('w')||K('arrowup')?1:0)-(K('s')||K('arrowdown')?1:0)+joy.y,-1,1),side=clamp((K('d')||K('arrowright')?1:0)-(K('a')||K('arrowleft')?1:0)+joy.x,-1,1);
  const y=cam.yaw,mx=Math.sin(y)*fwd-Math.cos(y)*side,mz=Math.cos(y)*fwd+Math.sin(y)*side;
  if(!F.chute){F.vy=Math.max(F.vy-9.8*dt,-55);const tx=mx*12,tz=mz*12;F.vx+=(tx-F.vx)*Math.min(1,.6*dt);F.vz+=(tz-F.vz)*Math.min(1,.6*dt);}
  else{F.vy+=(-4.2-F.vy)*Math.min(1,2.2*dt);const tx=mx*8,tz=mz*8;F.vx+=(tx-F.vx)*Math.min(1,1.2*dt);F.vz+=(tz-F.vz)*Math.min(1,1.2*dt);}
  P.x+=F.vx*dt;P.z+=F.vz*dt;P.y+=F.vy*dt;const r=hyp(P.x,P.z);if(r>2700){P.x*=2700/r;P.z*=2700/r;}
  const hs=hyp(F.vx,F.vz);if(hs>1)P.h=lerpA(P.h,Math.atan2(F.vx,F.vz),1-Math.exp(-3*dt));else if(fwd||side)P.h=lerpA(P.h,Math.atan2(mx,mz),1-Math.exp(-3*dt));
  F.lean=clamp(fwd*.18,-.18,.18);F.hud.x=P.x;F.hud.y=P.y;F.hud.z=P.z;F.hud.spd=Math.sqrt(F.vx*F.vx+F.vy*F.vy+F.vz*F.vz);P.moving=0;
  // the ground: terrain, water, or a roof
  const g=planeGround(P.x,P.z);let gy=g.y,roof=false;query(P.x,P.z,1,c=>{if(c.t==='b'&&!c.off&&c.lv===undefined&&c.h&&P.x>c.x0&&P.x<c.x1&&P.z>c.z0&&P.z<c.z1&&g.y+c.h>gy){gy=g.y+c.h;roof=true;}});
  const H=P.H;H.root.position.set(P.x,P.y,P.z);
  if(P.y<=gy){const v=-F.vy,safe=F.chute&&v<15;P.y=gy;
    if(safe){fallEnd();P.vy=0;if(roof||!g.land){const q=resolve(P.x,P.z,.38);if(q&&roof){P.x+=q[0];P.z+=q[1];}}if(g.land){P.y=g.y;}sfx('thump');showPrompt(L('Đáp đất an toàn!','Safe landing!'),1.6);return;}
    fallEnd();if(!g.land)splash(P.x,P.z,20,1.6);else{fx3(P.x,P.y+.6,P.z,false);sfx('heavy');}cam.shake=Math.max(cam.shake,.7);P.vy=0;
    wasted();return;}
  // pose: belly-down and arms out in freefall, upright holding the lines under the canopy
  animHuman(H,dt,0,time);H.root.rotation.order='YXZ';
  if(!F.chute){H.root.rotation.set(1.25,P.h,0);H.armL.rotation.x=H.armR.rotation.x=-2.3+Math.sin(time*9)*.08;H.elL.rotation.x=H.elR.rotation.x=-.4;H.legL.rotation.x=.25;H.legR.rotation.x=.2;H.knL.rotation.x=H.knR.rotation.x=.6;}
  else{H.root.rotation.set(0,P.h,side*-.12);H.armL.rotation.x=H.armR.rotation.x=-2.7;H.elL.rotation.x=H.elR.rotation.x=-.3;H.legL.rotation.x=.12;H.legR.rotation.x=-.05;H.knL.rotation.x=H.knR.rotation.x=.15;}}
/* key 2: hold a gun, press again to switch to the next one you own */
function gunKey(){const own=WORDER.filter(w=>w!=='fist'&&save.weapons[w]);if(!own.length){selectWeapon('pistol');return;}
  if(P.weapon==='fist'){selectWeapon(own.includes(P.lastGun)?P.lastGun:own[0]);}else{const i=own.indexOf(P.weapon);selectWeapon(own[(i+1)%own.length]);}P.lastGun=P.weapon;}
/* ---------- crumple damage: the body caves in where the car is hit ----------
   dentCar(c,wx,wz,imp): world hit point + impact speed. Each car mesh gets its own copy of the shared geometry
   on the first dent (dentFix restores the shared one when the car goes back to the pool). Owned cars never dent. */
const DENT={max:.42,hid:0};
function dentHash(x,y,z){const v=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return v-Math.floor(v);}
function dentFix(m){if(!m.dents)return;for(const d of m.dents){d.mesh.geometry.dispose();d.mesh.geometry=d.orig;}m.dents=null;}
function dentCar(c,wx,wz,imp,wy){if(!c||c.owned||c.type==='bike'||!c.m||!c.m.bg||imp<5)return;const m=c.m,s=c.spec||{},hw=(s.w||1.9)/2,hl=(s.len||4.5)/2;
  const dx=wx-c.x,dz=wz-c.z,ch=Math.cos(c.h),sh=Math.sin(c.h);let lx=dx*ch-dz*sh,lz=dx*sh+dz*ch;lx=Math.max(-hw,Math.min(hw,lx));lz=Math.max(-hl,Math.min(hl,lz));
  const side=Math.abs(lx)/hw>Math.abs(lz)/hl,ux=side?-Math.sign(lx):-lx/hl*.25,uz=side?-lz/hl*.15:-Math.sign(lz),ul=Math.hypot(ux,uz)||1,px=ux/ul,pz=uz/ul,ly=wy==null?.62:wy;
  const depth=Math.min(.3,(imp-4)*.02),Rr=.55+Math.min(.65,imp*.028),seed=++DENT.hid;
  if(!m.dents){m.dents=[];for(const me of m.bg.children){if(!me.isMesh||me===m.drv||me===m.hole||!me.geometry||!me.geometry.attributes.position)continue;const o=me.geometry;me.geometry=o.clone();m.dents.push({mesh:me,orig:o});}}
  for(const d of m.dents){const g=d.mesh.geometry,P=g.attributes.position,a=P.array,o=d.orig.attributes.position.array,N=g.attributes.normal,ix=g.index;let hit=false;const tri=ix?null:new Uint8Array(P.count/3|0);
    for(let i=0;i<P.count;i++){const k=i*3,ox=o[k],oy=o[k+1],oz=o[k+2],ex=ox-lx,ey=(oy-ly)*1.3,ez=oz-lz,dd=Math.sqrt(ex*ex+ey*ey+ez*ez);if(dd>=Rr)continue;
      const f=1-dd/Rr,w=f*f*(3-2*f),r1=dentHash(ox+seed,oy,oz),r2=dentHash(oz,ox-seed,oy),r3=dentHash(oy,oz,ox+seed*.7),push=depth*w*(.55+r1*.9);
      let nx=a[k]+px*push+(r2-.5)*depth*w*.5,ny=a[k+1]-(r3*.6)*depth*w*.45,nz=a[k+2]+pz*push+(r3-.5)*depth*w*.5;
      const tx=nx-ox,ty=ny-oy,tz=nz-oz,tl=Math.sqrt(tx*tx+ty*ty+tz*tz);if(tl>DENT.max){const q=DENT.max/tl;nx=ox+tx*q;ny=oy+ty*q;nz=oz+tz*q;}
      a[k]=nx;a[k+1]=ny;a[k+2]=nz;hit=true;if(tri)tri[i/3|0]=1;}
    if(!hit)continue;P.needsUpdate=true;
    if(ix||!N)g.computeVertexNormals();else{const n=N.array;for(let t=0;t<tri.length;t++){if(!tri[t])continue;const b=t*9;_v1.set(a[b+3]-a[b],a[b+4]-a[b+1],a[b+5]-a[b+2]);_v2.set(a[b+6]-a[b],a[b+7]-a[b+1],a[b+8]-a[b+2]);_v1.cross(_v2).normalize();for(let j=0;j<3;j++){n[b+j*3]=_v1.x;n[b+j*3+1]=_v1.y;n[b+j*3+2]=_v1.z;}}N.needsUpdate=true;}
    g.computeBoundingSphere();}
  c.dented=(c.dented||0)+1;}
/* ---------- car-car collisions ---------- */
function onCrash(c,imp){if(c.sus){c.sus.pv+=Math.min(.4,imp*.008);c.sus.yv+=Math.min(.5,imp*.01);}if(c===P.car)sfx('crash');if(c===P.car){cam.shake=Math.min(.5,imp/40);P.car.hp-=imp*.6;}}
function carPairs(){const L=cars.filter(c=>Math.abs(c.x-P.x)<90&&Math.abs(c.z-P.z)<90);
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];const ddx=b.x-a.x,ddz=b.z-a.z;const lim=(a.spec.len||4.6)/2+(b.spec.len||4.6)/2+1.5;if(ddx*ddx+ddz*ddz>lim*lim||Math.abs((a.y||0)-(b.y||0))>2.5)continue;
    const ca=a.spec.co||1.2,cb=b.spec.co||1.2,RS=(a.spec.cr||1.12)+(b.spec.cr||1.12);for(const ia of(a.spec.offs||[-ca,ca]))for(const ib of(b.spec.offs||[-cb,cb])){const ax=a.x+Math.sin(a.h)*ia,az=a.z+Math.cos(a.h)*ia,bx=b.x+Math.sin(b.h)*ib,bz=b.z+Math.cos(b.h)*ib;const dx=bx-ax,dz=bz-az,d=hyp(dx,dz);if(d>=RS||d<1e-4)continue;
      const nx=dx/d,nz=dz/d,pen=RS-d,ma=a.kind==='parked'?a.mass*1.5:a.mass,mb=b.kind==='parked'?b.mass*1.5:b.mass,wa=mb/(ma+mb),wb=ma/(ma+mb);
      a.x-=nx*pen*wa;a.z-=nz*pen*wa;b.x+=nx*pen*wb;b.z+=nz*pen*wb;
      const rv=(b.vx-a.vx)*nx+(b.vz-a.vz)*nz;if(rv<0){const J=-1.25*rv/(1/ma+1/mb);a.vx-=J*nx/ma;a.vz-=J*nz/ma;b.vx+=J*nx/mb;b.vz+=J*nz/mb;
        const imp=-rv;if(imp>6){const ra=a.spec.cr||1.12,rb=b.spec.cr||1.12;dentCar(a,ax+nx*ra,az+nz*ra,imp);dentCar(b,bx-nx*rb,bz-nz*rb,imp);}if(imp>3){const pc=a===P.car?a:b===P.car?b:null;if(pc){const o=pc===a?b:a;cam.shake=Math.min(.45,imp/35);if(o.kind==='police'&&imp>6)crime(1,true);
          if(o.kind==='traffic'&&imp>11&&Math.random()<.35){o.kind='parked';o.ai=null;o.driver=false;o.slam=1;o.doorA=DOOR_OPEN*.9;o.doorT=0;const lx=Math.cos(o.h),lz=-Math.sin(o.h);const n=newNPC('ped',o.x+lx*2,o.z+lz*2,{state:'fight',t:20,fighter:true,look:o.look});showPrompt('Tài xế nổi giận xuống xe',1.4);}}}}
      syncCar(a);syncCar(b);}}}
function parkedPhysics(c,dt){if(Math.abs(c.vx)+Math.abs(c.vz)<.05){c.vx=c.vz=0;return;}carStep(c,dt,0,.6,0,false);}

/* ---------- camera ---------- */
const camPos=new T.Vector3();
function camUpdate(dt){
  const FP=P.tour?AIR.tour:P.plane;const t=FP?{x:FP.x,y:FP.y+(P.tour?5:2.6),z:FP.z}:P.boat?{x:P.boat.x,y:P.boat.y+P.boat.Y.camY,z:P.boat.z}:P.car?{x:P.car.x,y:1.5+(P.car.y>.25||P.car.wet?P.car.y:heightAt(P.car.x,P.car.z)),z:P.car.z}:{x:P.x,y:(P.swim?.35:1.55)+P.y,z:P.z};
  if(P.boat&&performance.now()-cam.lastDrag>1400&&Math.abs(P.boat.v)>1.5)cam.yaw=lerpA(cam.yaw,P.boat.v<-.5?P.boat.h+Math.PI:P.boat.h,1-Math.exp(-2*dt));
  if(FP&&performance.now()-cam.lastDrag>1400&&(FP.spd>2||P.tour))cam.yaw=lerpA(cam.yaw,FP.h,1-Math.exp(-2.4*dt));
  cam.yaw+=((K('q')?1:0)-(K('e')&&P.car?1:0))*2.2*dt;
  if(P.car&&performance.now()-cam.lastDrag>1400&&Math.abs(P.car.vf)>2){const tgt=P.car.vf<-1?P.car.h+Math.PI:P.car.h;cam.yaw=lerpA(cam.yaw,tgt,1-Math.exp(-2.6*dt));}
  const dist=P.tour?48:P.boat?P.boat.Y.cam+Math.min(8,Math.abs(P.boat.v)*.25):P.plane?PT[P.plane.type].cam+P.plane.spd*.05:P.fall?(P.fall.chute?10:8):P.car?Math.max(9,cam.dist+3.5)+Math.min(4,Math.abs(P.car.vf)*.08)+Math.max(0,((P.car.spec.len||4.6)-4.8)*.9):P.aiming?3.1:P.inside?Math.min(cam.dist,4.2):cam.dist,p=AIM.on&&!P.car?clamp(.12+AIM.pitch*.35,-.05,.35):P.inside?Math.min(cam.pitch,.3):cam.pitch+(P.car?.04:0);const shx=P.aiming?-Math.cos(cam.yaw)*.75:0,shz=P.aiming?Math.sin(cam.yaw)*.75:0;t.x+=shx;t.z+=shz;
  let cx=t.x-Math.sin(cam.yaw)*dist*Math.cos(p),cz=t.z-Math.cos(cam.yaw)*dist*Math.cos(p),cy=t.y+dist*Math.sin(p)+(P.car?.8:.3);if(P.swim&&P.y<seaWave(P.x,P.z)-.9)cy=Math.min(cy,t.y+.9);
  if(P.inside){const R=ROOMS[P.inside],RH=R.open?Math.max(R.h,14):R.h;let k=1;for(;k>.18;k-=.04){const x=t.x+(cx-t.x)*k,z=t.z+(cz-t.z)*k,y=t.y+(cy-t.y)*k;if(x>R.x0+.3&&x<R.x1-.3&&z>R.z0+.3&&z<R.z1-.3&&y<RH-.3&&!inBld(x,z,y))break;}cx=t.x+(cx-t.x)*k;cz=t.z+(cz-t.z)*k;cy=Math.min(t.y+(cy-t.y)*k,RH-.3);}else for(let k=1;k>.15;k-=.1){const x=t.x+(cx-t.x)*k,z=t.z+(cz-t.z)*k,y=t.y+(cy-t.y)*k;if(!inBld(x,z,y)){cx=x;cz=z;cy=y;break;}}
  if(!P.inside){const sf=seaFloorAt(cx,cz);cy=Math.max(cy,sf!=null?sf+.6:heightAt(cx,cz)+.7);if(sf!=null&&!(P.swim&&P.y<seaWave(P.x,P.z)-.9)&&!(P.car&&P.car.wet&&P.car.y<-1.2))cy=Math.max(cy,.5);}
  if(!FP&&AIR.term){const A=AIR.term;if(t.x>A.x0&&t.x<A.x1&&t.z>A.z0&&t.z<A.z1){cy=Math.min(cy,AP.y+A.h-1.5);cx=clamp(cx,A.x0+.8,A.x1-.8);cz=clamp(cz,A.z0+.8,A.z1-.8);}}const kk=1-Math.exp(-12*dt);camPos.set(cx,cy,cz);camera.position.lerp(camPos,kk);
  if(cam.shake>0){cam.shake-=dt;camera.position.x+=rnd(-1,1)*cam.shake;camera.position.y+=rnd(-1,1)*cam.shake*.6;}
  if(AIM.on&&!FP&&!P.car){const fx=Math.sin(cam.yaw),fz=Math.cos(cam.yaw);camera.lookAt(t.x+fx*20,t.y+.35-Math.tan(AIM.pitch)*20,t.z+fz*20);}else camera.lookAt(t.x,t.y+(P.aiming?.35:.6),t.z);
  sky.position.copy(camera.position);seaCamFx();
  const L=tod.lightDir;sun.position.set(t.x+L.x*220,L.y*220,t.z+L.z*220);sun.target.position.set(t.x,0,t.z);sun.target.updateMatrixWorld();
}

/* ---------- HUD update ---------- */
let hudT=0,miniT=0,lightT=0,lastHUD='';
function hudUpdate(dt){
  seaHud();
  hudT-=dt;miniT-=dt;if(promptT>0)promptT-=dt;
  hud.flash.style.opacity=flashT>0?Math.min(1,flashT*3):(P.hp<30?.35+Math.sin(time*6)*.15:0);if(flashT>0)flashT-=dt;
  if(miniT<=0){drawMini();miniT=1/15;}
  if(hudT>0)return;hudT=.1;
  const gt=gps.pts&&gps.name?`<i style="background:${gps.col}"></i>${gps.name} · ${gps.len>950?(gps.len/1000).toFixed(1)+' km':Math.round(gps.len/10)*10+' m'}`:'';if(hud.gps.innerHTML!==gt)hud.gps.innerHTML=gt;
  hud.cross.hidden=!(P.aiming||P.weapon!=='fist'&&!P.car&&!MOBILE);hud.cross.classList.toggle('aim',P.aiming);if(P.aiming&&(AIM.hk=(AIM.hk|0)+1)%3===0){camera.getWorldDirection(_aimD);const W=WEAP[P.weapon];const r=W?rayHit(camera.position.clone(),_aimD.clone(),W.range+8,P):{};let hot=r.kind==='npc'&&r.hit.state!=='down';if(!hot&&typeof stHeli!=='undefined'&&stHeli&&stHeli.g&&!stHeli.dead){const hp=stHeli.g.position,v=hp.clone().sub(camera.position);const along=v.dot(_aimD);hot=along>0&&v.clone().addScaledVector(_aimD,-along).length()<4;}hud.cross.classList.toggle('hot',!!hot);}else if(!P.aiming)hud.cross.classList.remove('hot');const wk=P.weapon+'|'+(save.ammo[P.weapon]|0);if(hud.fistEl.dataset.k!==wk){hud.fistEl.dataset.k=wk;hud.fistEl.innerHTML=P.weapon==='fist'?'<span class="e">✊</span>':'<span></span><b></b>';if(P.weapon!=='fist'){hud.fistEl.querySelector('span').textContent=TT(WEAP[P.weapon].n);hud.fistEl.querySelector('b').textContent=save.ammo[P.weapon]|0;}}
  const ck=clockText();if(hud.clock.textContent!==ck)hud.clock.textContent=ck;
  const f=lastFoe&&time-lastFoe.t<5&&(npcs.includes(lastFoe.n)||lastFoe.n.heli&&stHeli)?lastFoe.n:null;hud.foe.hidden=!f;
  if(f){hud.foeN.textContent=f.boss?f.boss:f.mission&&f.story?L('Đàn em Syndicate','Syndicate thug'):f.mission?`Đối thủ ${mis?mis.wave:''}`:{ped:'Người đi đường',fighter:'Dân anh chị',cop:'Cảnh sát',guard:'Bảo vệ'}[f.kind]||'Đối thủ';hud.foeI.style.transform=`scaleX(${Math.max(0,f.hp)/(f.maxHp||100)})`;}
  const io=interactOption();const pr=promptT>0?promptTxt:io?`<kbd>${io.k}</kbd>${io.txt}`:'';
  let obj='';
  if(heist&&heist.stage==='escape')obj=stars>0?'Cắt đuôi cảnh sát để mang tiền về':'Mang <span>tiền nóng</span> về nhà an toàn (biểu tượng mái nhà)';
  else if(mis){const s=Math.max(0,Math.ceil(mis.left));if(mis.k==='deliver')obj=(mis.stage==='pickup'?'Lấy gói hàng ở <span>điểm vàng</span>':'Giao hàng tới <span>điểm vàng</span>')+` · ${s}s`;if(mis.k==='race')obj=`Đua: điểm <span>${mis.cp+1}/${mis.cps.length}</span> · ${s}s`;if(mis.k==='fight')obj=`Ẩu đả: hạ đối thủ <span>${mis.wave}/3</span> · ${s}s`;}
  else if(STORY&&(!P.inside||P.inside==='tower'))obj=stObj()+(stars>0?' · '+L('Cắt đuôi cảnh sát','Lose the police'):'');
  else if(stars>0)obj='Thoát khỏi tầm nhìn cảnh sát';
  const key=[pr,obj,Math.round(save.money),P.dirty,stars,!!seenT,Math.round(P.hp),Math.round(save.armor),P.car?Math.round(Math.abs(P.car.vf)*3.6):P.boat?Math.round(Math.abs(P.boat.v)*3.6):-1,heist&&heist.stage==='vault'?Math.round(heist.prog*100):-1,tut.on?tut.step:-1].join('|');
  if(key===lastHUD)return;lastHUD=key;
  hud.prompt.innerHTML=pr;hud.obj.innerHTML=obj;hud.money.textContent=fmt$(save.money);hud.dirty.textContent=P.dirty?'Tiền nóng: '+fmt$(P.dirty):'';
  hud.stars.innerHTML=[0,1,2,3,4].map(i=>`<i class="${i<stars?'on':''}">★</i>`).join('');hud.stars.classList.toggle('blink',stars>0&&!seenT);
  hud.hp.style.transform=`scaleX(${Math.max(0,P.hp)/maxHp()})`;hud.armor.style.transform=`scaleX(${Math.max(0,save.armor)/100})`;hud.armor.parentNode.hidden=!(save.armor>0);hud.hp.style.background=P.hp<30?'#ef4444':'#4ade80';
  const FPl=P.tour?AIR.tour:P.plane||(P.fall&&P.fall.hud);const sp=FPl?Math.round((P.tour?P.tour.v:FPl.spd)*3.6):P.car?Math.round(Math.abs(P.car.vf)*3.6):P.boat?Math.round(Math.abs(P.boat.v)*3.6):-1;hud.speed.hidden=sp<0;if(sp>=0)hud.speed.innerHTML=FPl?`${sp}<small>km/h · ${Math.max(0,Math.round(FPl.y-planeGround(FPl.x,FPl.z).y))} m${P.plane?' · '+L('ga ','thr ')+Math.round(P.plane.thr*100)+'%':''}</small>`:`${sp}<small>km/h</small>`;
  hud.bar.hidden=!(heist&&heist.stage==='vault');if(heist&&heist.stage==='vault')hud.barI.style.width=Math.round(heist.prog*100)+'%';
  if(tut.on){const s=TUT[tut.step];hud.help.hidden=false;hud.help.querySelector('b').textContent=`Hướng dẫn ${tut.step+1}/${TUT.length} · ${s.t}`;hud.help.querySelector('div').textContent=s.d;}else hud.help.hidden=true;
}

/* ---------- main loop ---------- */
let raf=0,last=0,paused=true,dead=false;
function step(dt){
  time+=dt;
  SEAOK=true;playerUpdate(dt);SEAOK=false;
  for(const c of cars.slice()){if(c===P.car)continue;if(c.kind==='traffic'){if(c.hwy)hwyAI(c,dt);else trafficAI(c,dt);}else if(c.kind==='police'&&c.ai)policeAI(c,dt);else if(c.wet)seaParked(c,dt);else if(c.kind!=='acc')parkedPhysics(c,dt);
    const d=hyp(c.x-P.x,c.z-P.z);c.mesh.visible=d<Q.cull+30;if(c.kind==='traffic'&&d>Q.cull+50)removeCar(c);}
  carPairs();
  for(const n of npcs.slice())npcUpdate(n,dt);
  wantedUpdate(dt);heliUpdate(dt);heistUpdate(dt);shopsTick(dt);missionUpdate(dt);storyUpdate(dt);bbUpdate(dt);tutUpdate(dt);gpsUpdate(dt);fxUpdate(dt);fwUpdate(dt);
  tod.hour=MPMODE&&!MOV.on?mpHour():(tod.hour+dt/30)%24;todApply();weatherUpdate(dt);weatherApply();interiorLights();skyMat.uniforms.ct.value=time;tracerUpdate(dt);heliShoot(dt);lampUpdate(dt);smashUpdate(dt);beamUpdate();doorsUpdate(dt);wildUpdate(dt);airUpdate(dt);skyTick(dt);
  hwyTick(dt);seaTick(dt);
  if(!MPGUEST.on){if(cars.filter(c=>c.kind==='traffic'&&!c.hwy).length<Q.traffic&&Math.random()<dt*2)spawnTraffic(true);
  if(npcs.filter(n=>n.kind==='ped').length<Q.peds&&Math.random()<dt*3)spawnPed();}
  lightT-=dt;if(lightT<=0){paintLights(time);lightT=.25;}
  const on=Math.floor(time*5)%2===0;BAR.r.emissiveIntensity=on?4:.2;BAR.b.emissiveIntensity=on?.2:4;
  if(bag){bag.vel+=(-bag.swing*14-bag.vel*2.5)*dt;bag.swing+=bag.vel*dt;bag.piv.rotation.x=bag.swing;}
  // water waves
  if(WN){WN.offset.x=(WN.offset.x+dt*.006)%1;WN.offset.y=(WN.offset.y+dt*.0035)%1;}
  foamUpdate();if(Math.floor(time*20)%2===0){const pa=waterG.attributes.position;for(let i=0;i<pa.count;i++){const x=waterBase[i*3],z=waterBase[i*3+2];pa.array[i*3+1]=Math.sin(x*.06+time*1.3)*.08+Math.cos(z*.05+time*.9)*.06+Math.sin((x+z)*.13+time*2.1)*.04;}pa.needsUpdate=true;waterG.computeVertexNormals();}
}
let perfT=0,perfN=0,lowQ=false;const _aimD=new T.Vector3();
function adapt(raw){if(lowQ||paused||GFX==='ultra')return;perfT+=raw;perfN++;if(perfT>4){const avg=perfT/perfN;perfT=0;perfN=0;
  // step down gently: resolution first, then bloom, then shadows (each only if it is still slow)
  if(avg>.03&&(PP.ao||PP.gr)){PP.ao=PP.gr=false;return;}
  if(avg>.034&&renderer.getPixelRatio()>1){renderer.setPixelRatio(1);resize();return;}
  if(avg>.04&&PP.on){PP.on=false;return;}
  if(avg>.05){lowQ=true;if(renderer.shadowMap.enabled){renderer.shadowMap.enabled=false;sun.castShadow=false;scene.traverse(o=>{if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true);}});}resize();}}}
/* ---------- post-processing: HDR-ish bloom, a San Andreas style colour grade (warm highlights, cool shadows, smog haze),
   vignette, film grain and FXAA. Off on phones and switched off automatically if the frame rate drops. ---------- */
const PP=(()=>{const gl2=renderer.capabilities.isWebGL2;const o={on:GFX!=='low',w:1,h:1,ao:GFX==='ultra',gr:GFX==='ultra',dof:0,focus:20};
  const depthOK=gl2||!!renderer.extensions.get('WEBGL_depth_texture');if(!depthOK){o.ao=o.gr=false;}
  const mkRT=(w,h,ms,depth)=>{const opt={minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,type:T.UnsignedByteType};
    const rt=ms&&gl2&&T.WebGLMultisampleRenderTarget?new T.WebGLMultisampleRenderTarget(w,h,opt):new T.WebGLRenderTarget(w,h,opt);if(rt.samples!==undefined&&ms)rt.samples=4;
    if(depth){rt.depthTexture=new T.DepthTexture(w,h);rt.depthTexture.type=gl2?T.UnsignedIntType:T.UnsignedShortType;}return rt;};
  // Ultra renders without MSAA so the depth buffer can be read (ambient occlusion, sun shafts, depth of field); FXAA smooths the edges instead
  const useDepth=depthOK&&GFX==='ultra';
  const main=mkRT(4,4,!useDepth,useDepth),b1=mkRT(4,4),b2=mkRT(4,4),b3=mkRT(4,4),b4=mkRT(4,4),aoA=mkRT(4,4),aoB=mkRT(4,4),grA=mkRT(4,4),grB=mkRT(4,4),dfA=mkRT(4,4),dfB=mkRT(4,4);
  const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),tri=new T.BufferGeometry();tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));tri.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));
  const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const pass=(fs,u,ext)=>{const m=new T.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false});if(ext)m.extensions={derivatives:true};m.toneMapped=false;const sc=new T.Scene();const me=new T.Mesh(tri,m);me.frustumCulled=false;sc.add(me);return{m,sc,u};};
  const LIN=`uniform float cNear,cFar;float viewZ(float d){return (cNear*cFar)/((cFar-cNear)*d-cFar);}`;
  const bright=pass(`uniform sampler2D tDiffuse;uniform vec2 px;uniform float thr;varying vec2 vUv;
    vec3 s(vec2 o){return texture2D(tDiffuse,vUv+o*px).rgb;}
    void main(){vec3 c=(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.25;float l=max(c.r,max(c.g,c.b));float k=smoothstep(thr,thr+.25,l);gl_FragColor=vec4(c*k,1.);}`,{tDiffuse:{value:null},px:{value:new T.Vector2()},thr:{value:.72}});
  const blur=pass(`uniform sampler2D tDiffuse;uniform vec2 dir;varying vec2 vUv;
    void main(){vec4 c=texture2D(tDiffuse,vUv)*.227;c+=texture2D(tDiffuse,vUv+dir*1.385)*.316;c+=texture2D(tDiffuse,vUv-dir*1.385)*.316;c+=texture2D(tDiffuse,vUv+dir*3.23)*.07;c+=texture2D(tDiffuse,vUv-dir*3.23)*.07;gl_FragColor=c;}`,{tDiffuse:{value:null},dir:{value:new T.Vector2()}});
  const copy=pass(`uniform sampler2D tDiffuse;varying vec2 vUv;void main(){gl_FragColor=texture2D(tDiffuse,vUv);}`,{tDiffuse:{value:null}});
  // ambient occlusion from the depth buffer (scalable AO style spiral sampling, view-space normals from derivatives)
  const ao=pass(`uniform sampler2D tDepth;uniform vec2 px;uniform float tanH,aspect,radius,inten,seed;varying vec2 vUv;${LIN}
    vec3 vpos(vec2 uv){float d=texture2D(tDepth,uv).x;float z=viewZ(d);return vec3((uv*2.-1.)*vec2(tanH*aspect,tanH)*-z,z);}
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453);}
    void main(){float d=texture2D(tDepth,vUv).x;if(d>.99999){gl_FragColor=vec4(1.);return;}vec3 P=vpos(vUv);vec3 N=normalize(cross(dFdx(P),dFdy(P)));
      float rs=radius/(-P.z*tanH*2.)*1.;float a0=hash(vUv*1000.)*6.2832,occ=0.;
      for(int i=0;i<12;i++){float fi=float(i)+.5;float r=rs*fi/12.;float an=a0+fi*2.4;vec2 uv=vUv+vec2(cos(an),sin(an))*r*vec2(1./aspect,1.);
        vec3 S=vpos(uv)-P;float l=length(S);occ+=max(0.,dot(N,S/l)-.08)*(1.-smoothstep(radius*.6,radius*1.8,l));}
      float a=clamp(1.-occ/12.*inten,0.,1.);gl_FragColor=vec4(a,a,a,1.);}`,
    {tDepth:{value:null},px:{value:new T.Vector2()},tanH:{value:.5},aspect:{value:1},radius:{value:1.6},inten:{value:1.9},seed:{value:0},cNear:{value:.2},cFar:{value:2800}},true);
  // sun shafts: sky pixels near the sun, smeared toward the sun on screen
  const grMask=pass(`uniform sampler2D tDiffuse,tDepth;uniform vec2 sun;uniform float aspect;varying vec2 vUv;
    void main(){float d=texture2D(tDepth,vUv).x;vec3 c=texture2D(tDiffuse,vUv).rgb;float sky=step(.9999,d);vec2 q=(vUv-sun)*vec2(aspect,1.);float k=sky*(1.-smoothstep(0.,.55,length(q)));gl_FragColor=vec4(c*k,1.);}`,
    {tDiffuse:{value:null},tDepth:{value:null},sun:{value:new T.Vector2(.5,.5)},aspect:{value:1}});
  const grBlur=pass(`uniform sampler2D tDiffuse;uniform vec2 sun;varying vec2 vUv;
    void main(){vec2 d=(vUv-sun)/48.*.9;vec2 uv=vUv;vec3 c=vec3(0.);float w=1.;for(int i=0;i<48;i++){uv-=d;c+=texture2D(tDiffuse,uv).rgb*w;w*=.96;}gl_FragColor=vec4(c/18.,1.);}`,{tDiffuse:{value:null},sun:{value:new T.Vector2(.5,.5)}});
  const fin=pass(`uniform sampler2D tDiffuse,tB1,tB2,tAO,tGR,tDOF,tDepth;uniform vec2 px;uniform float bloom,time,grade,night,grain,aa,aoOn,grI,dof,focus;varying vec2 vUv;${LIN}
    float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    vec3 fxaa(vec2 uv){vec3 rgbM=texture2D(tDiffuse,uv).rgb;if(aa<.5)return rgbM;vec3 L=vec3(.299,.587,.114);
      float lM=dot(rgbM,L),lNW=dot(texture2D(tDiffuse,uv+vec2(-1.,-1.)*px).rgb,L),lNE=dot(texture2D(tDiffuse,uv+vec2(1.,-1.)*px).rgb,L),lSW=dot(texture2D(tDiffuse,uv+vec2(-1.,1.)*px).rgb,L),lSE=dot(texture2D(tDiffuse,uv+vec2(1.,1.)*px).rgb,L);
      float mn=min(lM,min(min(lNW,lNE),min(lSW,lSE))),mx=max(lM,max(max(lNW,lNE),max(lSW,lSE)));if(mx-mn<max(.0312,mx*.125))return rgbM;
      vec2 d=vec2(-((lNW+lNE)-(lSW+lSE)),((lNW+lSW)-(lNE+lSE)));float rd=max((lNW+lNE+lSW+lSE)*.03125,.0078);float ri=1./(min(abs(d.x),abs(d.y))+rd);d=clamp(d*ri,-8.,8.)*px;
      vec3 a=.5*(texture2D(tDiffuse,uv+d*(1./3.-.5)).rgb+texture2D(tDiffuse,uv+d*(2./3.-.5)).rgb);vec3 b=a*.5+.25*(texture2D(tDiffuse,uv-d*.5).rgb+texture2D(tDiffuse,uv+d*.5).rgb);float lb=dot(b,L);return(lb<mn||lb>mx)?a:b;}
    vec3 toS(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
    void main(){vec3 c=fxaa(vUv);
      if(aoOn>.5){float a=texture2D(tAO,vUv).r;c*=mix(1.,a,.85);}
      if(dof>.01){float z=-viewZ(texture2D(tDepth,vUv).x);float coc=clamp(abs(z-focus)/max(2.,focus*.6),0.,1.)*dof;c=mix(c,texture2D(tDOF,vUv).rgb,coc);}
      c+=(texture2D(tB1,vUv).rgb*.75+texture2D(tB2,vUv).rgb*.9)*bloom;
      if(grI>.001)c+=texture2D(tGR,vUv).rgb*grI*vec3(1.,.86,.62);
      float l=dot(c,vec3(.2126,.7152,.0722));
      // colour grade: richer colour, cool blue-grey shadows, warm amber highlights, a little smog lift
      vec3 g=mix(vec3(l),c,1.06);g*=mix(vec3(.9,.95,1.06),vec3(1.09,1.,.84),smoothstep(.02,.6,l));g=g*.95+vec3(.02,.016,.009);
      c=mix(c,g,grade);
      c=toS(c);
      // filmic S-curve contrast in display space
      c=mix(c,c*c*(3.-2.*c),.26*grade);
      vec2 q=vUv-.5;float v=smoothstep(.85,.25,length(q*vec2(1.15,1.)));c*=mix(1.,v,.4+night*.12);
      c+=(hash(vUv*vec2(1931.,1213.)+fract(time*7.))-.5)*grain;
      gl_FragColor=vec4(c,1.);}`,{tDiffuse:{value:null},tB1:{value:null},tB2:{value:null},tAO:{value:null},tGR:{value:null},tDOF:{value:null},tDepth:{value:null},px:{value:new T.Vector2()},bloom:{value:.55},time:{value:0},grade:{value:1},night:{value:0},grain:{value:.03},
      aa:{value:main.samples?0:1},aoOn:{value:0},grI:{value:0},dof:{value:0},focus:{value:20},cNear:{value:.2},cFar:{value:2800}});
  o.setSize=(w,h)=>{o.w=w;o.h=h;main.setSize(w,h);const w2=Math.max(1,w>>1),h2=Math.max(1,h>>1),w4=Math.max(1,w>>2),h4=Math.max(1,h>>2),w8=Math.max(1,w>>3),h8=Math.max(1,h>>3);
    b1.setSize(w4,h4);b2.setSize(w4,h4);b3.setSize(w8,h8);b4.setSize(w8,h8);aoA.setSize(w2,h2);aoB.setSize(w2,h2);grA.setSize(w4,h4);grB.setSize(w4,h4);dfA.setSize(w4,h4);dfB.setSize(w4,h4);};
  const run=(p,src,dst)=>{if(src)p.u.tDiffuse.value=src.texture;renderer.setRenderTarget(dst);renderer.render(p.sc,cam);};
  const blur2=(a,b)=>{blur.u.dir.value.set(1/a.width,0);run(blur,a,b);blur.u.dir.value.set(0,1/a.height);run(blur,b,a);};
  const _sv=new T.Vector3();
  o.render=()=>{if(!o.on){renderer.setRenderTarget(null);renderer.render(scene,camera);return;}
    renderer.setRenderTarget(main);renderer.render(scene,camera);const u=fin.u,dt=main.depthTexture;
    bright.u.px.value.set(1/o.w,1/o.h);const nk=1-tod.day;bright.u.thr.value=.78-nk*.22;run(bright,main,b1);blur2(b1,b2);
    run(bright,b1,b3);bright.u.thr.value=0;blur2(b3,b4);
    u.cNear.value=ao.u.cNear.value=camera.near;u.cFar.value=ao.u.cFar.value=camera.far;
    // ambient occlusion (Ultra)
    u.aoOn.value=0;if(dt&&o.ao){const A=ao.u;A.tDepth.value=dt;A.tanH.value=Math.tan(camera.fov*Math.PI/360);A.aspect.value=camera.aspect;A.seed.value=0;renderer.setRenderTarget(aoA);renderer.render(ao.sc,cam);blur2(aoA,aoB);u.tAO.value=aoA.texture;u.aoOn.value=1;}
    // sun shafts (Ultra, sun above the horizon and in front of the camera)
    u.grI.value=0;if(dt&&o.gr&&!P.inside&&tod.day>.05){_sv.copy(sunDir).multiplyScalar(1000).add(camera.position).project(camera);
      if(_sv.z<1&&Math.abs(_sv.x)<1.6&&Math.abs(_sv.y)<1.6){const sx=_sv.x*.5+.5,sy=_sv.y*.5+.5;grMask.u.tDepth.value=dt;grMask.u.sun.value.set(sx,sy);grMask.u.aspect.value=camera.aspect;run(grMask,main,grA);grBlur.u.sun.value.set(sx,sy);run(grBlur,grA,grB);
        const low=1-Math.min(1,Math.max(0,sunDir.y-.05)/.6);u.tGR.value=grB.texture;u.grI.value=(.35+.65*low)*Math.min(1,tod.day*3)*(1-weather.w*.8)*.9*(1-Math.min(1,Math.max(Math.abs(_sv.x),Math.abs(_sv.y))-.6));}}
    // depth of field in film scenes
    u.dof.value=0;if(dt&&o.dof>.01){run(copy,main,dfA);blur2(dfA,dfB);blur2(dfA,dfB);u.tDOF.value=dfA.texture;u.tDepth.value=dt;u.dof.value=o.dof;u.focus.value=o.focus;}
    if(dt)u.tDepth.value=dt;
    u.tDiffuse.value=main.texture;u.tB1.value=b1.texture;u.tB2.value=b3.texture;u.px.value.set(1/o.w,1/o.h);u.time.value=time;u.night.value=nk;u.bloom.value=.42+nk*.45;
    renderer.setRenderTarget(null);renderer.render(fin.sc,cam);};
  return o;})();
/* ================= STORY MODE: "Lật đổ Ông Trùm" =================
   ch 0: buy a gun · ch 1-5: beat the boss of each town (1 key card each) · ch 6: Syndicate Tower rooftop, final boss + escape helicopter · ch 7: done.
   3 lives: dying wakes you in hospital with progress kept; losing all 3 sends you back to the first boss (key cards lost). */
const STORY=opt.mode==='story';
const ST_TOWNS=[['oldq',L('Lantern Mike','Lantern Mike'),L('Phố Cổ Đèn Lồng','Lantern Old Quarter')],['harbor',L('Shark Henry','Shark Henry'),L('Cảng Bắc','North Harbor')],['highland',L('Cloud Rio','Cloud Rio'),L('Đồi Mây','Cloud Hills')],['minetown',L('Silver Michael','Silver Michael'),L('Thị trấn Mỏ Bạc','Silver Mine Town')],['westside',L('Desert Han','Desert Han'),L('Nexus Tây','Nexus West')]];
const ST_FACE=[{skin:'#c9956b',hair:'#dddddd',hairStyle:'buzz',beard:true},{skin:'#a8714f',hair:'#1a1a1a',hairStyle:'short',beard:false},{skin:'#e0b08a',hair:'#0d0d0d',hairStyle:'long',glasses:true,beard:false},{skin:'#b07a55',hair:'#8a8a8a',hairStyle:'bald',beard:true},{skin:'#d9a77c',hair:'#111111',hairStyle:'buzz',beard:false,glasses:true}];
const ST_LOOKS=[{shirt:'#7a1020',pants:'#1a1a1a',jacket:'#c0392b',cap:null},{shirt:'#1d3557',pants:'#22313f',jacket:'#457b9d',cap:'#0b1a2a'},{shirt:'#eeeeee',pants:'#30343a',jacket:'#6c757d',cap:null},{shirt:'#3b2f2f',pants:'#4a3b2a',jacket:'#8d6e63',cap:'#5d4037'},{shirt:'#2d6a4f',pants:'#1b4332',jacket:'#1b1b1b',cap:'#2d6a4f'}];
const ST_BODY=ST_LOOKS.map((l,i)=>Object.assign({female:false,shoes:'#111111',sleeve:true,longSleeve:true,skirt:false,glasses:false},l,ST_FACE[i]));
const VUONG_LOOK={female:false,skin:'#c9956b',hair:'#111111',hairStyle:'short',beard:true,glasses:true,shirt:'#f5f5f5',jacket:'#111111',pants:'#111111',shoes:'#111111',cap:null,sleeve:true,longSleeve:true};
if(STORY){save.story=Object.assign({ch:0,keys:[0,0,0,0,0],lives:3,done:false,deaths:0,t0:Date.now()},save.story||{});}
const SS=STORY?save.story:null;
let stGang=null,stTower=null,stHeli=null,stWin=null;
// a walkable spot near each town centre for the boss fight
function stSpot(i){const t=TOWNS.find(o=>o.id===ST_TOWNS[i][0]);if(!t)return null;if(t.spot)return t.spot;
  for(let k=0;k<400;k++){const a=k*2.399,r=8+k*.25,x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r;if(resolve(x,z,1.2))continue;if(Math.abs(heightAt(x,z)-heightAt(x+3,z+3))>1.2)continue;return t.spot={x,z};}
  return t.spot={x:t.x,z:t.z};}
// tower door: a downtown sidewalk spot closest to the city centre
let stDoor=null;
function stDoorSpot(){if(stDoor)return stDoor;const bs=blocks.filter(b=>b.d==='downtown').sort((a,b)=>hyp((a.x0+a.x1)/2,(a.z0+a.z1)/2)-hyp((b.x0+b.x1)/2,(b.z0+b.z1)/2));
  for(const b of bs){for(let s=0;s<200;s+=2.5){const p=perim(b,s);if(resolve(p[0],p[1],.8))continue;if(SP.bank&&hyp(p[0]-SP.bank.door.x,p[1]-SP.bank.door.z)<12)continue;return stDoor={x:p[0],z:p[1]};}}
  return stDoor={x:0,z:0};}
const stDoorMk=STORY?markerRing('#ff3b3b',1.6):null;
/* ---------- Syndicate Tower rooftop (built east of the interiors, at ground level; the city below is a painted skyline) ---------- */
const TW={cx:5600,cz:0,w:46,d:46};
if(STORY){const x0=TW.cx-TW.w/2,x1=TW.cx+TW.w/2,z0=TW.cz-TW.d/2,z1=TW.cz+TW.d/2,g=new T.Group();scene.add(g);
  const fl=new T.Mesh(new T.BoxGeometry(TW.w,1,TW.d),mat('#6b6f75',.92));fl.position.set(TW.cx,-.5,TW.cz);fl.receiveShadow=true;g.add(fl);
  const tiles=makeTex(256,256,(c,w,h)=>{c.fillStyle='#7b8087';c.fillRect(0,0,w,h);c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=3;for(let i=0;i<=4;i++){c.beginPath();c.moveTo(i*64,0);c.lineTo(i*64,h);c.stroke();c.beginPath();c.moveTo(0,i*64);c.lineTo(w,i*64);c.stroke();}for(let i=0;i<500;i++){c.fillStyle=`rgba(0,0,0,${Math.random()*.08})`;c.fillRect(Math.random()*w,Math.random()*h,3,3);}});
  tiles.repeat.set(TW.w/4,TW.d/4);const top=new T.Mesh(new T.PlaneGeometry(TW.w,TW.d),new T.MeshStandardMaterial({map:tiles,roughness:.9}));top.rotation.x=-Math.PI/2;top.position.set(TW.cx,.01,TW.cz);top.receiveShadow=true;g.add(top);
  const pm=mat('#5d6268',.85);const wall=(ax0,ax1,az0,az1,h)=>{const m=new T.Mesh(new T.BoxGeometry(ax1-ax0,h,az1-az0),pm);m.position.set((ax0+ax1)/2,h/2,(az0+az1)/2);m.castShadow=m.receiveShadow=true;g.add(m);addCol({t:'b',x0:ax0,x1:ax1,z0:az0,z1:az1});};
  wall(x0-.4,x1+.4,z0-.4,z0,1.15);wall(x0-.4,x1+.4,z1,z1+.4,1.15);wall(x0-.4,x0,z0,z1,1.15);wall(x1,x1+.4,z0,z1,1.15);
  // cover: AC units, vents, a stair hut with the door back down
  for(const[ax,az,w,d,h]of[[-12,-4,3,2,1.6],[10,-2,2.4,2.4,1.4],[-6,8,4,1.6,1.3],[8,10,2,3,1.7],[-15,12,2.6,2.6,1.5],[15,-12,3,1.8,1.4],[0,2,2,2,1.2]]){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat('#9aa0a6',.6,.3));m.position.set(TW.cx+ax,h/2,TW.cz+az);m.castShadow=m.receiveShadow=true;g.add(m);addCol({t:'b',x0:TW.cx+ax-w/2,x1:TW.cx+ax+w/2,z0:TW.cz+az-d/2,z1:TW.cz+az+d/2});}
  const hut=new T.Mesh(new T.BoxGeometry(6,3.2,2.6),mat('#4a4f55',.8));hut.position.set(TW.cx,1.6,z1-1.7);g.add(hut);addCol({t:'b',x0:TW.cx-3,x1:TW.cx+3,z0:z1-3,z1:z1-.4});
  const dr=new T.Mesh(new T.BoxGeometry(1.4,2.4,.08),mat('#8a1c1c',.5));dr.position.set(TW.cx,1.2,z1-3.05);g.add(dr);
  // helipad
  const hp=makeTex(256,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.strokeStyle='#ffd166';c.lineWidth=12;c.beginPath();c.arc(128,128,112,0,7);c.stroke();c.fillStyle='#ffd166';c.font='bold 150px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('H',128,136);},{repeat:false});
  const pad=new T.Mesh(new T.CircleGeometry(6,40),new T.MeshStandardMaterial({map:hp,transparent:true,roughness:.8}));pad.rotation.x=-Math.PI/2;pad.position.set(TW.cx,.03,TW.cz-14);g.add(pad);
  const crate=new T.Mesh(new T.BoxGeometry(1.2,.8,.8),mat('#3d5a2a',.7));crate.position.set(TW.cx-4,.4,z1-6);g.add(crate);addCol({t:'b',x0:TW.cx-4.6,x1:TW.cx-3.4,z0:z1-6.4,z1:z1-5.6});
  // the city far below: ground, streets of light and a ring of towers
  const gnd=new T.Mesh(new T.PlaneGeometry(1400,1400),mat('#2a2d33',.95));gnd.rotation.x=-Math.PI/2;gnd.position.set(TW.cx,-80,TW.cz);g.add(gnd);
  const keys=Object.keys(FAC);let rs=77;const rr=(a,b)=>{rs=(rs*16807)%2147483647;return a+(rs-1)/2147483646*(b-a);};const BG={};
  for(let i=0;i<140;i++){const a=rr(0,6.283),d=rr(48,320),bx=TW.cx+Math.cos(a)*d,bz=TW.cz+Math.sin(a)*d,w=rr(14,34),dd=rr(14,34),top=-80+rr(18,d<90?55:70);const k=keys[i%keys.length];(BG[k]||(BG[k]=new GB())).box(bx-w/2,bx+w/2,-80,Math.min(top,-12),bz-dd/2,bz+dd/2,{});}
  for(const k in BG)g.add(new T.Mesh(BG[k].geo(),FAC[k]));
  ROOMS.tower={x0,x1,z0,z1,h:60,open:true,door:{x:TW.cx,z:z1-7.8},lights:[],acts:[{x:TW.cx-4,z:z1-6,r:2.2,txt:()=>L('Thùng đạn: nạp đầy đạn','Ammo crate: refill ammo'),fn:()=>{let any=false;for(const w in save.weapons)if(save.weapons[w]){save.ammo[w]=Math.max(save.ammo[w]|0,w==='pistol'?72:w==='smg'?240:120);any=true;}if(!any){save.weapons.pistol=1;save.ammo.pistol=72;}sfx('cash');showPrompt(L('Đã nạp đầy đạn','Ammo refilled'),1.4);}}]};}
/* ---------- boss helicopter ---------- */
function stHeliMake(){const g=new T.Group();const b=new T.Mesh(new T.SphereGeometry(1.6,18,14),mat('#111318',.35,.6));b.scale.set(1,.85,2);g.add(b);
  const gl=new T.Mesh(new T.SphereGeometry(1.1,14,10,0,6.3,0,1.4),new T.MeshStandardMaterial({color:0x223344,roughness:.1,metalness:.8}));gl.position.set(0,.35,1.6);gl.rotation.x=-.5;g.add(gl);
  const tail=new T.Mesh(new T.CylinderGeometry(.2,.4,5,8),mat('#111318',.4,.5));tail.rotation.x=Math.PI/2;tail.position.set(0,.4,-4.2);g.add(tail);
  const stripe=new T.Mesh(new T.BoxGeometry(3.25,.25,2.5),mat('#d4a017',.3,.8));stripe.position.y=-.2;g.add(stripe);
  for(const s of[-1,1]){const sk=new T.Mesh(new T.BoxGeometry(.12,.12,3.4),mat('#222',.5,.5));sk.position.set(s*1.1,-1.55,0);g.add(sk);}
  const rot=new T.Mesh(new T.BoxGeometry(11,.06,.35),mat('#1a1a1a',.6));rot.position.y=1.55;g.add(rot);const rot2=rot.clone();rot2.rotation.y=Math.PI/2;g.add(rot2);
  const tr=new T.Mesh(new T.BoxGeometry(.06,1.8,.25),mat('#1a1a1a',.6));tr.position.set(.3,.6,-6.6);g.add(tr);
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});scene.add(g);return{g,rot:[rot,rot2,tr]};}
/* ---------- fireworks for the ending ---------- */
const FWK=[];
function burst(x,y,z,col){const n=90,p=new Float32Array(n*3),v=[];for(let i=0;i<n;i++){p[i*3]=x;p[i*3+1]=y;p[i*3+2]=z;const a=Math.random()*6.283,b=Math.acos(2*Math.random()-1),s=rnd(9,15);v.push([Math.sin(b)*Math.cos(a)*s,Math.cos(b)*s,Math.sin(b)*Math.sin(a)*s]);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));const m=new T.PointsMaterial({color:col,size:.5,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false});const pt=new T.Points(g,m);scene.add(pt);FWK.push({pt,v,t:0});sfx('crash');}
function fwkUpdate(dt){for(let i=FWK.length-1;i>=0;i--){const f=FWK[i];f.t+=dt;const a=f.pt.geometry.attributes.position;for(let k=0;k<f.v.length;k++){const v=f.v[k];v[1]-=9*dt;v[0]*=.985;v[1]*=.985;v[2]*=.985;a.array[k*3]+=v[0]*dt;a.array[k*3+1]+=v[1]*dt;a.array[k*3+2]+=v[2]*dt;}a.needsUpdate=true;f.pt.material.opacity=Math.max(0,1-f.t/2.2);if(f.t>2.2){scene.remove(f.pt);f.pt.geometry.dispose();FWK.splice(i,1);}}}
/* ---------- helpers ---------- */
function stKeys(){return SS?SS.keys.reduce((a,b)=>a+(b?1:0),0):0;}
function stClearGang(){if(stGang){for(const n of stGang.list)if(npcs.includes(n))removeNPC(n);stGang=null;}}
function stSpawnGang(i){const p=stSpot(i),list=[];const lk=Object.assign(randomLook('guard'),ST_BODY[i]);
  const boss=newNPC('guard',p.x,p.z,{state:'fight',t:999,mission:true,story:true,boss:ST_TOWNS[i][1],look:lk});boss.hp=boss.maxHp=900+i*220;boss.H.root.scale.setScalar(1.12);list.push(boss);
  for(let k=0;k<5+i;k++){const a=k/(5+i)*6.283,x=p.x+Math.cos(a)*7,z=p.z+Math.sin(a)*7,q=resolve(x,z,.6)?p:{x,z};const n=newNPC('guard',q.x,q.z,{state:'fight',t:999,mission:true,story:true,look:Object.assign(randomLook('guard'),{jacket:ST_LOOKS[i].jacket})});n.hp=n.maxHp=200+i*30;list.push(n);}
  stGang={i,boss,list,said:false,intro:false,half:false,hp0:0};cine({type:'title',hold:2.6,slow:.55,kick:L('Đang vào lãnh địa','Entering territory'),title:ST_TOWNS[i][2],c:ST_COL[i][0],c2:'#ffffff',snd:'slow',sub:L('Đàn em của '+ST_TOWNS[i][1]+' đã thấy bạn','The crew of '+ST_TOWNS[i][1]+' has spotted you')});}
function stTarget(){if(!STORY||SS.done||P.inside)return null;
  if(SS.ch===0){const g=SP.shops.find(s=>s.id==='guns');return g?{x:g.x,z:g.z,col:'#ff3b3b',name:L('Cửa hàng súng','Gun shop')}:null;}
  if(SS.ch>=1&&SS.ch<=5){const p=stSpot(SS.ch-1);return{x:p.x,z:p.z,col:'#ff3b3b',name:ST_TOWNS[SS.ch-1][1]};}
  if(SS.ch===6){const d=stDoorSpot();return{x:d.x,z:d.z,col:'#ff3b3b',name:L('Tháp Syndicate','Syndicate Tower')};}return null;}
function stObj(){if(!STORY)return'';const lv=`<span>❤ ${SS.lives}</span> · 🔑 ${stKeys()}/5 · `;
  if(SS.done)return L('Đã phá đảo Nexus City','Nexus City completed');
  if(SS.ch===0)return lv+L('Mua một khẩu súng ở <span>Súng Tầm Xa</span> (đường đỏ)','Buy a gun at <span>Long Range Guns</span> (red route)');
  if(SS.ch>=1&&SS.ch<=5)return lv+(stGang?L('Hạ <span>'+ST_TOWNS[SS.ch-1][1]+'</span>','Take down <span>'+ST_TOWNS[SS.ch-1][1]+'</span>'):L('Tới '+ST_TOWNS[SS.ch-1][2]+', tìm <span>'+ST_TOWNS[SS.ch-1][1]+'</span> (đường đỏ)','Go to '+ST_TOWNS[SS.ch-1][2]+' and find <span>'+ST_TOWNS[SS.ch-1][1]+'</span> (red route)'));
  if(SS.ch===6){if(P.inside==='tower'){const ph=stTower&&stTower.phase;if(stHeli)return lv+L('Bắn rơi <span>trực thăng của Chú Philip</span> · tránh vòng đỏ (tên lửa)!','Shoot down <span>Philip\'s helicopter</span> · dodge the red rings (rockets)!');if(ph==='philip')return lv+(stTower.boss.inv?L('Hạ hết <span>vệ sĩ áo đỏ</span> để phá giáp Chú Philip','Drop every <span>red-jacket guard</span> to break Philip\'s shield'):L('Bắn <span>Chú Philip</span>!','Shoot <span>Uncle Philip</span>!'));return lv+L('Hạ <span>Ông Trùm Vương</span> trên sân thượng','Take down <span>Boss Vương</span> on the roof');}return lv+L('Vào <span>Tháp Syndicate</span> ở trung tâm (đường đỏ)','Enter <span>Syndicate Tower</span> downtown (red route)');}
  return '';}
function stDoorOption(){if(!STORY||SS.ch!==6||P.inside||P.car)return null;const d=stDoorSpot();if(hyp(P.x-d.x,P.z-d.z)>2.6)return null;
  return{k:'E',txt:L('Vào Tháp Syndicate','Enter Syndicate Tower'),fn:stEnterTower};}
function stEnterTower(){if(stars>0){showPrompt(L('Cắt đuôi cảnh sát trước đã','Lose the police first'),1.6);return;}const d=stDoorSpot();enterInterior('tower',{x:d.x,z:d.z,h:0});setTimeout(stStartTower,420);}
function stStartTower(){stTowerReset();const list=[];stTower={list,phase:'fight',waves:[.66,.33],rk:[],wt:0};
  if(SS.twist){stPhilipStart(true);return;}
  const lk=Object.assign(randomLook('guard'),VUONG_LOOK);
  const boss=newNPC('guard',TW.cx,TW.cz-8,{state:'fight',t:999,mission:true,story:true,boss:L('Ông Trùm Vương','Boss Vương'),look:lk});boss.hp=boss.maxHp=2600;boss.H.root.scale.setScalar(1.18);list.push(boss);stTower.boss=boss;
  for(let k=0;k<8;k++){const x=TW.cx+(k%4-1.5)*8,z=TW.cz-14+Math.floor(k/4)*14+(k%2?3:-3);stGuard(x,z,260,'#111111');}
  stTowerIntro();}
/* one more gunman on the roof; if the spot is blocked he appears near the middle */
function stGuard(x,z,hp,col){let q={x,z};if(resolve(x,z,.6))q={x:TW.cx+rnd(-8,8),z:TW.cz+rnd(-8,8)};const n=newNPC('guard',q.x,q.z,{state:'fight',t:999,mission:true,story:true,look:Object.assign(randomLook('guard'),{jacket:col||'#111111',shirt:'#222222'})});n.hp=n.maxHp=hp;stTower.list.push(n);return n;}
function stWave(k,hp,col){const out=[];for(let a=0;a<k;a++){const t=a/k*6.283+rnd(-.3,.3);out.push(stGuard(TW.cx+Math.sin(t)*17,TW.cz+Math.cos(t)*17,hp,col));}return out;}
const stAlive=n=>npcs.includes(n)&&n.state!=='down'&&n.hp>0;
/* the twist: Philip walks out, shoots Vương and takes over the fight */
function stTwist(){const T2=stTower;T2.phase='twist';T2.boss.inv=true;stTips().fight=true;
  setTimeout(()=>playFilm(filmTwist(),()=>{if(!stTower||P.inside!=='tower')return;SS.twist=1;writeSave();stPhilipStart(false);}),900);}
function stPhilipStart(retry){const T2=stTower;if(T2.boss&&npcs.includes(T2.boss))removeNPC(T2.boss);
  const ph=newNPC('guard',TW.cx-3.5,TW.cz+2,{state:'fight',t:999,mission:true,story:true,boss:L('Chú Philip','Uncle Philip'),look:Object.assign({},CAST.tu.look)});ph.hp=ph.maxHp=3400;ph.H.root.scale.setScalar(1.1);ph.invMsg=L('Chú Philip đang có giáp · hạ hết vệ sĩ áo đỏ trước','Philip is shielded · take out the red-jacket guards first');
  T2.list.push(ph);T2.boss=ph;T2.phase='philip';T2.waves=[.66,.33];T2.shield=stWave(5,300,'#7a1010');ph.inv=true;
  if(retry)cine({type:'intro',wait:true,at:ph,atName:L('Kẻ chủ mưu','The mastermind'),kick:L('Hồi cuối · thử lại','Final act · retry'),title:L('Chú Philip','Uncle Philip'),tag:L('Lần này con không thoát đâu.','You will not walk away this time.'),say:['tu','Lần này con không thoát đâu.','You will not walk away this time.'],stats:['❤ 3400',L('Giáp + vệ sĩ','Shield + guards'),'🚁'],c:'#ff3b47',c2:'#3a0a0a',snd:'boss',flash:true});
  cine({type:'tip',wait:true,kick:L('Chú Philip','Uncle Philip'),title:L('Phá giáp rồi mới bắn được','Break the shield first'),c:'#ff3b47',c2:'#ffd166',snd:'boss',
    steps:[['🛡',L('vệ sĩ áo đỏ còn sống thì Philip không mất máu','while any red-jacket guard lives, Philip takes no damage')],['🎯',L('hạ hết áo đỏ → giáp vỡ → dồn Philip','drop every red jacket → shield breaks → hit Philip')],['⚠',L('mất 1/3 máu hắn lại gọi thêm áo đỏ','every third of his health he calls more red jackets')],['⬛',L('núp sau máy lạnh, đừng đứng yên','use the AC units as cover, never stand still')]]});}
function stTowerTick(dt){const T2=stTower,b=T2.boss;for(const n of T2.list)if(n.state==='leave'&&npcs.includes(n)){n.state='fight';n.t=999;}
  if(T2.phase==='fight'){if(b&&T2.waves.length&&b.hp<=b.maxHp*T2.waves[0]){T2.waves.shift();stWave(4,260,'#111111');cine({type:'title',hold:1.6,slow:.25,kick:L('Ông Trùm gọi viện binh','The Boss calls for backup'),title:L('Thêm 4 tay súng!','4 more gunmen!'),c:'#d4a017',c2:'#ffffff',snd:'slow'});}
    if(b&&(b.hp<=b.maxHp*.2||b.state==='down')){b.hp=Math.max(b.hp,1);if(b.state==='down'){b.state='fight';}stTwist();}}
  else if(T2.phase==='philip'){if(!stAlive(b)&&b.hp<=0){b.hp=1;b.state='fight';}
    if(b.inv&&T2.shield&&T2.shield.every(n=>!stAlive(n))){b.inv=false;cine({type:'stamp',hold:1.6,slow:.2,kick:L('Chú Philip','Uncle Philip'),title:L('Giáp đã vỡ!','Shield down!'),c:'#ffd166',c2:'#ff3b47',snd:'stamp'});}
    if(T2.waves.length&&b.hp<=b.maxHp*T2.waves[0]){T2.waves.shift();T2.shield=stWave(5,300+(2-T2.waves.length)*60,'#7a1010');b.inv=true;cine({type:'title',hold:1.8,slow:.25,kick:L('Chú Philip gọi viện binh','Philip calls in more men'),title:L('Giáp đã bật lại','His shield is back up'),c:'#ff3b47',c2:'#ffd166',snd:'slow'});}
    if(b.hp<=b.maxHp*.12){T2.phase='escape';const x=b.x,z=b.z;removeNPC(b);stHeli=stHeliMake();stHeli.hp=stHeli.max=450;stHeli.t=0;stHeli.g.position.set(x,1.8,z);stHeli.a=0;sfx('horn');stHeliTip();}}
  else if(T2.phase==='escape'&&stHeli&&!stHeli.dead){T2.wt+=dt;if(T2.wt>22&&T2.list.filter(stAlive).length<7){T2.wt=0;stWave(3,280,'#7a1010');showPrompt(L('Thêm tay súng lên mái!','More gunmen on the roof!'),1.6);}}
  for(let k=T2.rk.length-1;k>=0;k--){const r=T2.rk[k];r.t-=dt;const s=1+Math.sin(r.t*18)*.06;r.m.scale.set(s,1,s);r.m.material.opacity=.35+.4*(1-r.t/1.3);
    if(r.t<=0){scene.remove(r.m);T2.rk.splice(k,1);for(let q=0;q<6;q++)fx3(r.x+rnd(-2,2),r.y+rnd(.2,1.5),r.z+rnd(-2,2),false);sfx('crash');sfx('heavy');if(stHeli)addTracer(stHeli.g.position.clone(),new T.Vector3(r.x,r.y,r.z));if(hyp(P.x-r.x,P.z-r.z)<4.6&&P.koT<=0)hurtPlayer(40,null);}}
  if(stHeli)stHeliTick(dt);}
function stRocket(){const y=P.H.root.position.y-(P.y||0)+.06;const m=new T.Mesh(new T.RingGeometry(3.4,4.6,36).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:lin('#ff2a2a'),transparent:true,opacity:.4,depthWrite:false,toneMapped:false}));const lead=P.moving>3?.6:0;
  const x=P.x+Math.sin(P.h)*lead*P.moving*.4,z=P.z+Math.cos(P.h)*lead*P.moving*.4;m.position.set(x,y,z);scene.add(m);stTower.rk.push({m,x,y,z,t:1.3});sfx('horn');}
function stHeliTick(dt){const T2=stTower,H=stHeli;H.t+=dt;for(const r of H.rot)r.rotation.y+=dt*(r===H.rot[2]?0:28);H.rot[2].rotation.x+=dt*30;const g=H.g;
  if(!H.dead){if(H.t<3){g.position.y=1.8+H.t*5;}else{H.a+=dt*.42;const R=22,y=15+Math.sin(H.t*.7)*3;g.position.set(TW.cx+Math.sin(H.a)*R,y,TW.cz+Math.cos(H.a)*R);}
    g.rotation.y=Math.atan2(P.x-g.position.x,P.z-g.position.z);g.rotation.z=Math.sin(H.t)*.08;
    H.scd=(H.scd==null?2:H.scd)-dt;if(H.t>3&&H.scd<=0&&P.koT<=0){H.scd=rnd(.45,.85);_o.copy(g.position);_o.y-=1;_d.set(P.x-_o.x,1.1-_o.y,P.z-_o.z).normalize();_d.x+=rnd(-.035,.035);_d.z+=rnd(-.035,.035);_d.normalize();const r=rayHit(_o,_d,90,null),end=_o.clone().addScaledVector(_d,r.t);addTracer(_o,end);sfx('smg');if(r.kind==='player')hurtPlayer(9,null);}
    H.rcd=(H.rcd==null?4:H.rcd)-dt;if(H.t>4&&H.rcd<=0&&P.koT<=0){H.rcd=rnd(2.4,3.4)*(H.hp<H.max*.5?.75:1);stRocket();}
    if(H.hp<=0){H.dead=true;H.vy=0;stHeliDown();for(let k=0;k<6;k++)setTimeout(()=>{if(stHeli)fx3(g.position.x+rnd(-2,2),g.position.y+rnd(-1,1),g.position.z+rnd(-2,2),false);sfx('crash');},k*180);}}
  else{H.vy-=12*dt;g.position.y+=H.vy*dt;g.rotation.y+=dt*6;g.position.x+=(g.position.x-TW.cx)*dt*.4;g.position.z+=(g.position.z-TW.cz)*dt*.4;if(g.position.y<-70){scene.remove(g);stHeli=null;for(const n of T2.list)if(npcs.includes(n))n.state='leave';T2.phase='won';stVictory();}}}
function stTowerReset(){if(stTower){for(const n of stTower.list)if(npcs.includes(n))removeNPC(n);for(const r of stTower.rk||[])scene.remove(r.m);}stTower=null;if(stHeli){scene.remove(stHeli.g);stHeli=null;}}
function stHeliHit(o,d,range,dmg){if(!stHeli||stHeli.dead)return false;const MX=stHeli.max||100;const H=stHeli.g.position;_m.set(H.x-o.x,H.y-o.y,H.z-o.z);const t=_m.dot(d);if(t<0||t>range)return false;const q=_m.lengthSq()-t*t;if(q>3.2*3.2)return false;
  if(stHeli.t<3){sfx('ric');return true;}stHeli.hp-=dmg;if(!stHeli.half&&stHeli.hp<=MX/2&&stHeli.hp>0){stHeli.half=true;cine({type:'title',hold:1.5,slow:.2,kick:L('Trực thăng','Helicopter'),title:L('Bốc khói rồi!','It is smoking!'),c:'#ff8a3d',c2:'#ffd166',snd:'slow'});}fx3(H.x+rnd(-1,1),H.y+rnd(-.5,.5),H.z+rnd(-1,1),false);sfx('ric');lastFoe={n:{boss:L('Trực thăng Ông Trùm','Boss helicopter'),hp:Math.max(0,stHeli.hp),maxHp:MX,heli:true},t:time};return true;}
function stDied(){if(!STORY||SS.done)return;SS.lives--;SS.deaths=(SS.deaths|0)+1;stClearGang();stTowerReset();
  if(SS.lives<=0){SS.lives=3;SS.keys=[0,0,0,0,0];SS.twist=0;SS.ch=Math.min(SS.ch,1);if(SS.ch>0)SS.ch=1;stFail(true);}
  else stFail(false);
  writeSave();}
function stWinBoss(i){SS.keys[i]=1;SS.ch=Math.min(6,SS.ch+1);while(SS.ch<=5&&SS.keys[SS.ch-1])SS.ch++;sfx('cash');P.hp=maxHp();save.money+=2000;
  writeSave();stKeyStamp(i);
  const g=stGang;stGang=null;setTimeout(()=>{if(g)for(const n of g.list)if(npcs.includes(n)&&n.state==='down')removeNPC(n);},6000);for(const n of g.list)if(n!==g.boss&&n.state!=='down'){n.state='leave';n.story=false;}}
let stEnding=false;
function stVictory(){if(stWin||stEnding)return;stEnding=true;setTimeout(()=>playFilm(filmEnding(),()=>{stEnding=false;stVictoryCard();}),2600);}
function stVictoryCard(){if(stWin)return;SS.done=true;SS.ch=7;const mins=Math.round((Date.now()-(SS.t0||Date.now()))/60000);
  let lg={};try{lg=JSON.parse(localStorage.getItem('nexus-city2-legend')||'{}');}catch(_){}const first=!lg.done;
  if(first){lg={done:true,claimed:false,at:Date.now()};try{localStorage.setItem('nexus-city2-legend',JSON.stringify(lg));}catch(_){}}
  writeSave();if(opt.onStory)opt.onStory(save);cinSfx('win');
  for(let k=0;k<14;k++)setTimeout(()=>burst(P.x+rnd(-25,25),rnd(18,32),P.z+rnd(-25,25),pick(['#ffd166','#ff5fd2','#7df9ff','#c1f354','#ff6b5d'])),k*450);
  stWin=document.createElement('div');stWin.className='nc-win';
  stWin.innerHTML=`<div class="nc-win-in"><small>${L('THE SYNDICATE ĐÃ SỤP ĐỔ','THE SYNDICATE HAS FALLEN')}</small><h2>${L('PHÁ ĐẢO NEXUS CITY','NEXUS CITY COMPLETE')}</h2><p class="nc-win-n">${L('Danh hiệu: Huyền Thoại Nexus','Title: Nexus Legend')}</p>
    <div class="nc-win-s"><span>⏱ ${mins} ${L('phút','min')}</span><span>💀 ${SS.deaths|0} ${L('lần ngã','falls')}</span><span>🔑 5/5</span></div>
    ${first?`<div class="nc-win-r"><b>${L('Phần thưởng','Rewards')}</b><span>🏎️ ${L('Siêu xe Huyền Thoại (chỉ có 1 chiếc)','Legend supercar (one of a kind)')}</span><span>💰 $500.000</span><em>${L('Đã chuyển vào chế độ "Vào thẳng thành phố" · xe nằm trong gara nhà bạn','Sent to "Go straight to the city" · the car is in your home garage')}</em></div>`
      :`<div class="nc-win-r"><b>${L('Bạn đã phá đảo trước đó','You already beat the game')}</b><em>${L('Chơi lại Story mode không nhận thêm xe hay tiền','Replaying Story mode gives no extra car or money')}</em></div>`}
    <button type="button" class="nc-win-b">${L('Về menu','Back to menu')}</button></div>`;
  root.appendChild(stWin);stWin.querySelector('button').addEventListener('click',()=>{stWin.remove();stWin=null;if(opt.onMenu)opt.onMenu();});}
function storyUpdate(dt){fwkUpdate(dt);if(!STORY||MOV.on)return;if(stTower&&P.inside!=='tower'&&P.koT<=0)stTowerReset();
  if(stDoorMk){const show=SS.ch===6&&!P.inside;stDoorMk.visible=show;if(show){const d=stDoorSpot();stDoorMk.position.set(d.x,.25,d.z);stDoorMk.children[0].rotation.z+=dt;}}
  if(SS.done)return;
  if(SS.ch===0&&Object.keys(save.weapons).some(w=>save.weapons[w])){SS.ch=1;writeSave();stArmed();}
  if(SS.ch>=1&&SS.ch<=5&&!P.inside){const i=SS.ch-1,p=stSpot(i),t=P.car||P,d=hyp(t.x-p.x,t.z-p.z);
    if(!stGang&&d<85&&P.koT<=0)stSpawnGang(i);
    if(stGang){if(d>170){stClearGang();showPrompt(L('Bạn đã rời khỏi khu trùm','You left the boss area'),1.6);}
      else{for(const n of stGang.list)if(n.state==='leave'&&n.story){n.state='fight';n.t=999;}const b=stGang.boss;
        if(!stGang.intro&&d<42&&P.koT<=0){stGang.intro=true;stGang.hp0=P.hp;stIntro(i);}
        else if(stGang.intro&&!stTips().fight&&(P.hp<stGang.hp0-1||stGang.list.some(n=>n.hp<n.maxHp)))stFightTip();
        if(stGang&&!stGang.half&&b.hp>0&&b.hp<=b.maxHp*.5){stGang.half=true;stHalf(b);}
        if(!npcs.includes(b)||b.state==='down'||b.hp<=0)stWinBoss(i);}}}
  if(!SS.done&&P.koT<=0){if(stars>0)stWantedTip();else if(P.hp>0&&P.hp<maxHp()*.35)stLowTip();}
  if(SS.ch===6&&P.inside==='tower'&&stTower)stTowerTick(dt);}
/* ---------- story cinematics: the game slows to a freeze-frame, big animated title cards, how-to panels and stingers ---------- */
const CIN={ts:1,tgt:1,q:[],cur:null,el:null,leave:0,yaw:null,dist0:null,duck:null};
const cnE=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cinCss=document.createElement('style');cinCss.textContent=`
.cn{position:absolute;inset:0;z-index:40;pointer-events:none;font-family:"Space Grotesk",Inter,system-ui,sans-serif;color:#fff;overflow:hidden}
.cn.wait{pointer-events:auto;cursor:pointer}
.cn-bar{position:absolute;left:0;right:0;height:12vh;background:#000;transition:transform .7s cubic-bezier(.2,.8,.2,1);z-index:1}
.cn-bar.t{top:0;transform:translateY(-101%)}.cn-bar.b{bottom:0;transform:translateY(101%)}
.cn.bars .cn-bar{transform:none}
.cn-tint{position:absolute;inset:0;opacity:0;transition:opacity .8s;background:radial-gradient(ellipse at 50% 50%,rgba(0,0,0,0) 35%,rgba(0,0,0,.78) 100%)}
.cn.on .cn-tint{opacity:1}
.cn.k-tip .cn-tint{background:linear-gradient(90deg,rgba(0,0,0,.85) 0%,rgba(0,0,0,.55) 55%,rgba(0,0,0,.15) 100%)}
.cn.k-title .cn-tint,.cn.k-stamp .cn-tint{background:radial-gradient(ellipse at 50% 50%,rgba(0,0,0,.55) 0%,rgba(0,0,0,.35) 45%,rgba(0,0,0,.8) 100%)}
.cn.k-fail .cn-tint{background:radial-gradient(ellipse at 50% 50%,rgba(120,0,0,.15) 20%,rgba(60,0,0,.85) 100%)}
.cn-flash{position:absolute;inset:0;background:#fff;opacity:0}
.cn-flash.go{animation:cnFlash .55s ease-out}
@keyframes cnFlash{0%{opacity:.85}100%{opacity:0}}
.cn-ptr{position:absolute;left:0;top:0;opacity:0;transition:opacity .4s;z-index:2}
.cn-ptr.on{opacity:1}
.cn-ptr i{position:absolute;left:-46px;top:-46px;width:92px;height:92px;border-radius:50%;border:3px solid var(--c,#ff3b5c);box-shadow:0 0 24px var(--c,#ff3b5c);animation:cnRing 1.2s ease-in-out infinite}
.cn-ptr b{position:absolute;left:56px;top:-62px;white-space:nowrap;font-size:15px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;background:var(--c,#ff3b5c);color:#fff;padding:4px 10px;transform:skewX(-10deg)}
.cn-ptr b:before{content:"";position:absolute;left:-30px;bottom:-14px;width:34px;height:3px;background:var(--c,#ff3b5c);transform:rotate(-40deg);transform-origin:right}
@keyframes cnRing{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}}
.cn-stage{position:absolute;inset:0;z-index:3}
.cn-card{position:absolute}
.cn-card.out{animation:cnOut .38s ease-in forwards}
@keyframes cnOut{to{opacity:0;transform:translateY(-14px) scale(.97);filter:blur(6px)}}
.cn-kick{display:inline-flex;align-items:center;gap:10px;font-size:clamp(13px,1.5vw,18px);font-weight:800;letter-spacing:.32em;text-transform:uppercase;color:var(--c,#ff5fa2);animation:cnKick .7s cubic-bezier(.2,.8,.2,1) both}
.cn-kick:before{content:"";width:42px;height:3px;background:currentColor;box-shadow:0 0 12px currentColor}
@keyframes cnKick{from{opacity:0;transform:translateX(-40px);letter-spacing:.8em}to{opacity:1;transform:none}}
.cn-title{margin:.12em 0 0;font-size:clamp(46px,8.4vw,128px);line-height:.9;font-weight:900;font-style:italic;text-transform:uppercase;letter-spacing:-.01em;
  background:linear-gradient(100deg,#fff 0%,#fff 38%,var(--c2,#ffb36b) 70%,var(--c,#ff5fa2) 100%);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 6px 0 rgba(0,0,0,.55)) drop-shadow(0 0 30px rgba(0,0,0,.5));animation:cnTitle .9s cubic-bezier(.16,.9,.2,1) .12s both}
@keyframes cnTitle{0%{opacity:0;transform:scale(1.35) translateY(10px);letter-spacing:.3em;filter:blur(16px)}60%{opacity:1}100%{opacity:1;transform:none;filter:drop-shadow(0 6px 0 rgba(0,0,0,.55)) drop-shadow(0 0 30px rgba(0,0,0,.5))}}
.cn-sub{margin:.7em 0 0;max-width:min(760px,86vw);font-family:Inter,system-ui,sans-serif;font-size:clamp(16px,1.7vw,22px);line-height:1.45;font-weight:600;color:rgba(255,255,255,.92);text-shadow:0 2px 10px rgba(0,0,0,.9);animation:cnUp .7s ease .55s both}
@keyframes cnUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
.cn-steps{list-style:none;margin:1.1em 0 0;padding:0;display:grid;gap:10px}
.cn-steps li{display:flex;align-items:center;gap:14px;font-family:Inter,system-ui,sans-serif;font-size:clamp(15px,1.55vw,20px);font-weight:600;text-shadow:0 2px 8px rgba(0,0,0,.9);animation:cnStep .55s cubic-bezier(.2,.8,.2,1) var(--d,.6s) both}
@keyframes cnStep{from{opacity:0;transform:translateX(-30px)}to{opacity:1;transform:none}}
.cn kbd{display:inline-grid;place-items:center;min-width:44px;padding:6px 12px;border-radius:9px;background:rgba(255,255,255,.95);color:#111;font:800 clamp(13px,1.3vw,17px) Inter,system-ui,sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.45),0 0 0 2px var(--c,#ff5fa2);white-space:nowrap}
.cn-go{margin-top:1.4em;display:flex;align-items:center;gap:10px;font:700 15px Inter,system-ui,sans-serif;letter-spacing:.06em;color:rgba(255,255,255,.8);opacity:0;transition:opacity .4s}
.cn.ready .cn-go{opacity:1;animation:cnPulse 1.4s ease-in-out infinite}
@keyframes cnPulse{50%{opacity:.45}}
/* tip panel: left side, like a director stepping in */
.cn-tip{left:6vw;top:50%;transform:translateY(-50%);max-width:min(880px,88vw);padding-left:26px;border-left:5px solid var(--c,#ff5fa2)}
.cn-tip:before{content:"";position:absolute;left:-5px;top:0;width:5px;height:0;background:#fff;animation:cnLine .8s ease .2s forwards}
@keyframes cnLine{to{height:100%}}
/* boss intro: freeze-frame name card */
.cn-intro{left:0;bottom:15vh;width:100%;height:auto}
.cn-slash{position:absolute;left:-5vw;bottom:-2vh;width:78vw;height:calc(100% + 4vh);background:linear-gradient(100deg,var(--c,#ff3b5c),var(--c2,#7a1020));clip-path:polygon(0 0,100% 0,88% 100%,0 100%);opacity:.92;animation:cnSlash .6s cubic-bezier(.2,.9,.2,1) both;box-shadow:0 20px 60px rgba(0,0,0,.5)}
@keyframes cnSlash{from{transform:translateX(-100%)}to{transform:none}}
.cn-intro .cn-in{position:relative;padding:22px 0 22px 7vw}
.cn-intro .cn-kick{color:#fff}
.cn-intro .cn-title{background:none;color:#fff;-webkit-background-clip:initial;background-clip:initial}
.cn-tag{margin:.5em 0 0;font:600 italic clamp(16px,1.8vw,24px) Inter,system-ui,sans-serif;color:rgba(255,255,255,.95);animation:cnUp .6s ease .6s both}
.cn-stats{display:flex;gap:10px;margin-top:12px;animation:cnUp .6s ease .8s both}
.cn-stats span{background:rgba(0,0,0,.55);padding:5px 12px;font:800 14px Inter,system-ui,sans-serif;letter-spacing:.08em}
.cn-intro .cn-go{padding-left:7vw}
/* centred cards */
.cn-mid{left:50%;top:50%;transform:translate(-50%,-50%);width:min(1100px,92vw);text-align:center}
.cn-mid .cn-kick:after{content:"";width:42px;height:3px;background:currentColor;box-shadow:0 0 12px currentColor}
.cn-mid .cn-sub{margin-left:auto;margin-right:auto}
.cn-mid .cn-go{justify-content:center}
/* stamp: key card earned */
.cn-stamp .cn-title{animation:cnSlam .62s cubic-bezier(.2,1.4,.3,1) .05s both}
@keyframes cnSlam{0%{opacity:0;transform:scale(2.8) rotate(-7deg);filter:blur(10px)}55%{opacity:1;transform:scale(.94) rotate(1deg);filter:none}75%{transform:scale(1.04)}100%{opacity:1;transform:none}}
.cn-cards{display:flex;justify-content:center;gap:clamp(8px,1.4vw,18px);margin-top:22px}
.cn-cards i{width:clamp(38px,4.6vw,62px);aspect-ratio:3/4.2;border-radius:8px;border:2px solid rgba(255,255,255,.35);background:rgba(0,0,0,.45);position:relative;overflow:hidden}
.cn-cards i.on{border-color:#ffd166;background:linear-gradient(150deg,#ffe9a3,#ffb703 55%,#d4860b);box-shadow:0 0 22px rgba(255,190,40,.75)}
.cn-cards i.on:after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.8) 50%,transparent 70%);transform:translateX(-120%);animation:cnShine 1.1s ease var(--d,0s) both}
.cn-cards i.new{animation:cnPop .55s cubic-bezier(.2,1.6,.3,1) .45s both}
@keyframes cnPop{0%{transform:scale(0) rotate(-30deg)}100%{transform:none}}
@keyframes cnShine{to{transform:translateX(120%)}}
.cn-big{font:900 italic clamp(60px,10vw,150px) "Space Grotesk",Inter,sans-serif;line-height:.9;color:#ffd166;text-shadow:0 6px 0 rgba(0,0,0,.55),0 0 40px rgba(255,190,40,.6);animation:cnSlam .62s cubic-bezier(.2,1.4,.3,1) .3s both}
/* fail */
.cn-fail .cn-title{background:none;color:#ff3b47;-webkit-background-clip:initial;background-clip:initial;filter:drop-shadow(0 6px 0 rgba(0,0,0,.6));animation:cnGlitch .9s steps(2) both}
@keyframes cnGlitch{0%{opacity:0;transform:scale(1.6)}20%{opacity:1;transform:translate(-8px,3px) scale(1.05)}35%{transform:translate(6px,-2px)}50%{transform:translate(-3px,1px)}100%{opacity:1;transform:none}}
.cn-hearts{display:flex;justify-content:center;gap:16px;margin-top:18px;font-size:clamp(34px,4vw,54px)}
.cn-hearts span{filter:drop-shadow(0 4px 0 rgba(0,0,0,.5))}
.cn-hearts span.lost{animation:cnBreak .9s ease .7s both}
.cn-hearts span.gone{opacity:.22;filter:grayscale(1)}
@keyframes cnBreak{0%{transform:none}30%{transform:scale(1.35)}100%{transform:translateY(40px) rotate(25deg) scale(.6);opacity:.15;filter:grayscale(1)}}
.cine-on .nc>*{transition:opacity .5s}.cine-on .nc>*:not(.nc-foe){opacity:.12}
@media (max-width:700px){.cn-tip{left:5vw;top:auto;bottom:14vh;transform:none}.cn-intro{bottom:14vh}.cn-slash{width:100vw}}
`;document.head.appendChild(cinCss);
function cinEl(){if(CIN.el)return CIN.el;const d=document.createElement('div');d.className='cn';
  d.innerHTML='<div class="cn-bar t"></div><div class="cn-bar b"></div><div class="cn-tint"></div><div class="cn-flash"></div><div class="cn-ptr"><i></i><b></b></div><div class="cn-stage"></div>';
  root.appendChild(d);d.addEventListener('pointerdown',e=>{if(CIN.cur&&CIN.cur.wait){e.preventDefault();e.stopPropagation();cinNext();}});return CIN.el=d;}
/* stingers, synthesised on the game's audio context */
function cinSfx(k){try{sfxInit();}catch(_){}const a=sfxAC;if(!a)return;if(a.state==='suspended')a.resume();const t0=a.currentTime+.02;
  if(!a.cin){a.cin=a.createGain();a.cin.gain.value=.6;a.cin.connect(a.destination);}const out=a.cin;
  const osc=(type,f0,f1,at,dur,v,lp)=>{const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f0,t0+at);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,t0+at+dur);
    g.gain.setValueAtTime(.0001,t0+at);g.gain.exponentialRampToValueAtTime(v,t0+at+.015);g.gain.exponentialRampToValueAtTime(.0001,t0+at+dur);let n=o;if(lp){const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;o.connect(f);n=f;}n.connect(g);g.connect(out);o.start(t0+at);o.stop(t0+at+dur+.05);};
  const nz=(at,dur,v,type,f0,f1)=>{const s=a.createBufferSource();s.buffer=a.nb;s.loop=true;const f=a.createBiquadFilter();f.type=type;f.frequency.setValueAtTime(f0,t0+at);f.frequency.exponentialRampToValueAtTime(f1,t0+at+dur);
    const g=a.createGain();g.gain.setValueAtTime(.0001,t0+at);g.gain.exponentialRampToValueAtTime(v,t0+at+Math.min(.08,dur*.3));g.gain.exponentialRampToValueAtTime(.0001,t0+at+dur);s.connect(f);f.connect(g);g.connect(out);s.start(t0+at);s.stop(t0+at+dur+.05);};
  const chord=(fs,at,dur,v,type,lp)=>fs.forEach(f=>{osc(type||'sawtooth',f,f,at,dur,v,lp||1800);osc(type||'sawtooth',f*1.006,f*1.006,at,dur,v*.7,lp||1800);});
  if(k==='in'){nz(0,.75,.55,'lowpass',5000,160);osc('sine',120,36,.05,1.3,.95);osc('triangle',55,50,.05,1.6,.35);}
  else if(k==='out'){nz(0,.38,.35,'bandpass',300,5200);osc('sine',70,150,0,.3,.3);}
  else if(k==='boss'){for(const at of[0,.2,.4]){osc('sine',130,38,at,.4,.95);nz(at,.12,.5,'lowpass',2500,400);}chord([110,130.8,164.8],.55,1.6,.09,'sawtooth',900);osc('sine',55,40,.55,1.8,.7);}
  else if(k==='stamp'){nz(0,.3,1,'lowpass',2000,300);osc('sine',95,30,0,1.2,1);osc('square',1318,1318,.02,.5,.06);osc('square',1760,1760,.05,.7,.05);chord([523.3,659.3,784],.22,1.3,.06,'sawtooth',2400);chord([659.3,784,1046.5],.5,1.4,.05,'triangle',3000);}
  else if(k==='fail'){osc('sawtooth',220,48,0,1.7,.16,1100);osc('sine',75,28,0,1.6,.9);nz(0,1.1,.4,'lowpass',900,120);}
  else if(k==='win'){[523.3,659.3,784,1046.5,1318.5].forEach((f,i)=>osc('square',f,f,i*.11,.45,.07,3000));chord([523.3,659.3,784,1046.5],.6,2.2,.05,'sawtooth',2600);osc('sine',65,40,.6,1.4,.8);}
  else if(k==='ring'){osc('sine',880,880,0,.35,.18);osc('sine',1320,1320,0,.35,.12);osc('sine',880,880,.42,.35,.18);osc('sine',1320,1320,.42,.35,.12);}
  else if(k==='slow'){nz(0,.9,.45,'lowpass',3000,200);osc('sine',90,32,0,1,.85);}}
function cinDuck(on){const a=sfxAC;if(!a||!a.out)return;const g=a.out.gain,t=a.currentTime;if(on){if(CIN.duck==null)CIN.duck=g.value;g.cancelScheduledValues(t);g.setTargetAtTime(CIN.duck*.3,t,.15);}else if(CIN.duck!=null){g.cancelScheduledValues(t);g.setTargetAtTime(CIN.duck,t,.25);CIN.duck=null;}}
/* o: {type:'tip'|'intro'|'stamp'|'title'|'fail'|'flash', kick,title,sub,steps:[[key,text]],tag,stats,c,c2,wait,hold,slow,snd,at(npc),onDone} */
function cine(o){if(!STORY)return;CIN.q.push(o);if(!CIN.cur&&CIN.leave<=0)cinPlay();}
function cinPlay(){const el=cinEl(),o=CIN.q.shift();if(!o){cinEnd();return;}CIN.cur=o;o.t=0;
  const freeze=o.wait;CIN.tgt=freeze?0:(o.slow!=null?o.slow:1);
  el.className='cn on k-'+o.type+(freeze||o.bars?' bars':'')+(o.wait?' wait':'');el.style.setProperty('--c',o.c||'#ff5fa2');el.style.setProperty('--c2',o.c2||'#ffb36b');
  root.classList.add('cine-on');cinDuck(true);
  view.style.transition='filter .8s ease';view.style.filter=o.type==='fail'?'grayscale(.9) contrast(1.15) brightness(.8)':freeze?'saturate(.35) contrast(1.12) brightness(.85)':'saturate(.7) contrast(1.08)';
  if(o.flash){const f=el.querySelector('.cn-flash');f.classList.remove('go');void f.offsetWidth;f.classList.add('go');}
  const go=o.wait?`<div class="cn-go"><kbd>Space</kbd><span>${L('hoặc bấm chuột để tiếp tục','or click to continue')}</span></div>`:'';
  const steps=(o.steps||[]).map((s,i)=>`<li style="--d:${(.75+i*.14).toFixed(2)}s"><kbd>${cnE(s[0])}</kbd><span>${cnE(s[1])}</span></li>`).join('');
  const kick=o.kick?`<div class="cn-kick">${cnE(o.kick)}</div>`:'';const sub=o.sub?`<p class="cn-sub">${cnE(o.sub)}</p>`:'';let h='';
  if(o.type==='tip')h=`<div class="cn-card cn-tip">${kick}<h2 class="cn-title">${cnE(o.title)}</h2>${sub}${steps?`<ol class="cn-steps">${steps}</ol>`:''}${go}</div>`;
  else if(o.type==='intro')h=`<div class="cn-card cn-intro"><div class="cn-slash"></div><div class="cn-in">${kick}<h2 class="cn-title">${cnE(o.title)}</h2>${o.tag?`<p class="cn-tag">“${cnE(o.tag)}”</p>`:''}${o.stats?`<div class="cn-stats">${o.stats.map(s=>`<span>${cnE(s)}</span>`).join('')}</div>`:''}${go}</div></div>`;
  else if(o.type==='stamp')h=`<div class="cn-card cn-mid cn-stamp">${kick}<h2 class="cn-title">${cnE(o.title)}</h2>${o.big?`<div class="cn-big">${cnE(o.big)}</div>`:''}${o.cards?`<div class="cn-cards">${o.cards.map((v,i)=>`<i class="${v?'on':''}${v===2?' new':''}" style="--d:${(.5+i*.08).toFixed(2)}s"></i>`).join('')}</div>`:''}${sub}${go}</div>`;
  else if(o.type==='fail')h=`<div class="cn-card cn-mid cn-fail">${kick}<h2 class="cn-title">${cnE(o.title)}</h2>${o.hearts?`<div class="cn-hearts">${o.hearts.map(v=>`<span class="${v===2?'lost':v?'':'gone'}">❤️</span>`).join('')}</div>`:''}${sub}${go}</div>`;
  else h=`<div class="cn-card cn-mid">${kick}<h2 class="cn-title">${cnE(o.title)}</h2>${sub}${steps?`<ol class="cn-steps" style="justify-content:center">${steps}</ol>`:''}${go}</div>`;
  el.querySelector('.cn-stage').innerHTML=h;
  const ptr=el.querySelector('.cn-ptr');ptr.classList.toggle('on',!!o.at);ptr.style.opacity='0';if(o.at)ptr.querySelector('b').textContent=o.atName||o.title||'';
  if(o.at){CIN.yaw=Math.atan2(o.at.x-P.x,o.at.z-P.z);if(CIN.dist0==null){CIN.dist0=cam.dist;}}
  if(o.snd)cinSfx(o.snd);else if(freeze)cinSfx('in');if(o.say)setTimeout(()=>{if(CIN.cur===o)say(o.say[0],L(o.say[1],o.say[2]));},700);}
function cinNext(){const o=CIN.cur;if(!o||CIN.leave>0)return;if(o.wait&&o.t<.9)return;const el=cinEl();const card=el.querySelector('.cn-card');if(card)card.classList.add('out');
  el.classList.remove('wait','ready');el.querySelector('.cn-ptr').classList.remove('on');if(o.wait&&!CIN.q.length)cinSfx('out');CIN.leave=.38;CIN.cur=null;CIN.yaw=null;
  try{keys.clear();P.trigger=false;}catch(_){}if(o.onDone)try{o.onDone();}catch(e){console.warn(e);}}
function cinEnd(){const el=CIN.el;CIN.tgt=1;if(el){el.className='cn';el.querySelector('.cn-stage').innerHTML='';}root.classList.remove('cine-on');view.style.filter='';cinDuck(false);if(CIN.dist0!=null){cam.dist=CIN.dist0;CIN.dist0=null;}}
const _cv=new T.Vector3();
function cinTick(dt){const k=CIN.tgt<CIN.ts?3:2.6;CIN.ts+=(CIN.tgt-CIN.ts)*(1-Math.exp(-k*dt));if(CIN.tgt===0&&CIN.ts<.02)CIN.ts=0;if(CIN.tgt===1&&CIN.ts>.995)CIN.ts=1;
  if(CIN.leave>0){CIN.leave-=dt;if(CIN.leave<=0){CIN.leave=0;if(CIN.q.length)cinPlay();else cinEnd();}return;}
  const o=CIN.cur;if(!o)return;o.t+=dt;const el=CIN.el;
  if(o.wait&&o.t>.9&&!el.classList.contains('ready'))el.classList.add('ready');
  if(!o.wait&&o.hold&&o.t>=o.hold)cinNext();
  if(o.at&&el){const H=o.at.H&&o.at.H.root;if(H&&H.parent){H.getWorldPosition(_cv);_cv.y+=2.3;_cv.project(camera);const r=view.getBoundingClientRect(),rr=root.getBoundingClientRect();
      const ptr=el.querySelector('.cn-ptr');const vis=_cv.z<1&&Math.abs(_cv.x)<1.1&&Math.abs(_cv.y)<1.1;ptr.style.opacity=vis?'':'0';ptr.style.transform=`translate(${(_cv.x*.5+.5)*r.width+r.left-rr.left}px,${(-_cv.y*.5+.5)*r.height+r.top-rr.top}px)`;}}
  if(CIN.yaw!=null){cam.yaw=lerpA(cam.yaw,CIN.yaw,1-Math.exp(-2.2*dt));cam.lastDrag=performance.now();if(CIN.dist0!=null)cam.dist+=(CIN.dist0*.82-cam.dist)*(1-Math.exp(-1.5*dt));}}
function cinKey(k){if(!CIN.cur&&CIN.leave<=0)return false;if(CIN.cur&&CIN.cur.wait){if(k===' '||k==='enter'||k==='e'||k==='j')cinNext();return true;}return false;}
/* ---------- the story script ---------- */
const ST_TAG=[[ 'Giữ Phố Cổ bằng nắm đấm và tiền bảo kê.','Rules the Old Quarter with fists and protection money.'],['Mọi chuyến hàng qua Cảng Bắc đều phải nộp phần cho hắn.','Every shipment through the North Harbor pays his cut.'],['Không ai thấy hắn tới. Chỉ thấy hắn đi.','Nobody sees him coming. Only leaving.'],['Ngồi trên núi bạc, nuôi cả một đội đầu gấu.','Sits on a mountain of silver and a crew of thugs.'],['Cắn một lần là đủ. Đừng để hắn áp sát.','One bite is enough. Do not let him close in.']];
const ST_COL=[['#ff3b47','#7a1020'],['#2f8dff','#0d2a55'],['#b9c2cc','#3a4048'],['#c58a4a','#4a2c14'],['#2fd47a','#0e3d24']];
function stTips(){return SS.tips||(SS.tips={});}
function stOnce(id){const t=stTips();if(t[id])return false;t[id]=1;writeSave();return true;}
function stOpening(){if(SS.done)return;
  if(SS.ch===0&&stOnce('open')){playFilm(filmOpening(),stMission1);}
  else if(SS.ch===0)stMission1();
  else if(SS.ch>=1&&SS.ch<=6){const i=SS.ch-1;
    cine({type:'title',hold:3.4,slow:.35,kick:L('Story mode · tiếp tục','Story mode · continued'),title:SS.ch===6?L('Hồi cuối','Final act'):L('Chương ','Chapter ')+SS.ch,c:SS.ch===6?'#ffd166':ST_COL[i][0],c2:SS.ch===6?'#ff8a3d':'#ffffff',snd:'slow',
      sub:SS.ch===6?L('Đủ 5 mảnh thẻ. Tháp Syndicate đang chờ ở trung tâm.','All 5 key cards. Syndicate Tower is waiting downtown.'):L(`Tìm ${ST_TOWNS[i][1]} ở ${ST_TOWNS[i][2]} · ❤ ${SS.lives} mạng · 🔑 ${stKeys()}/5`,`Find ${ST_TOWNS[i][1]} in ${ST_TOWNS[i][2]} · ❤ ${SS.lives} lives · 🔑 ${stKeys()}/5`)});}}
function stMission1(){cine({type:'tip',wait:true,kick:L('Nhiệm vụ 1','Mission 1'),title:L('Gặp Chú Philip','Meet Uncle Philip'),c:'#c1f354',c2:'#ffd166',snd:'boss',
    sub:L('Chú Philip chờ ở Súng Tầm Xa. Theo đường đỏ, vào tiệm và mua vũ khí đầu tiên. Bạn có $1.500.','Uncle Philip is waiting at Long Range Guns. Follow the red route, go in and buy your first weapon. You have $1,500.'),
    steps:[['M',L('mở bản đồ · đường đỏ luôn chỉ chỗ cần tới','open the map · the red route always shows where to go')],['W A S D',L('đi · giữ Shift để chạy','move · hold Shift to run')],['F',L('lên xe gần nhất cho nhanh','jump into the nearest car to get there faster')],['E',L('vào tiệm · bấm số để mua','enter the shop · press a number to buy')]]});}
function stArmed(){cine({type:'stamp',hold:2.6,slow:.25,kick:L('Mở khoá','Unlocked'),title:L('Vũ khí đầu tiên','First weapon'),c:'#ffd166',c2:'#ff8a3d',snd:'stamp',flash:true});
  if(stOnce('gun'))cine({type:'tip',wait:true,kick:L('Hướng dẫn','How to'),title:L('Bắn súng','Shooting'),c:'#ffd166',c2:'#ff8a3d',
    steps:[['1 – 4',L('đổi vũ khí · 1 là tay không','switch weapons · 1 is fists')],['2 – 4',L('cầm súng · vòng ngắm hiện giữa màn hình','hold a gun · the aim circle appears in the middle')],[L('Chuột / touchpad','Mouse / touchpad'),L('di chuyển để ngắm, không cần bấm · vòng đỏ là trúng','just move it to aim, no clicking · red means on target')],['B',L('bắn · giữ B để xả liên tục','shoot · hold B to keep firing')],['!',L('bắn người ngoài phố là bị truy nã','shooting people on the street gets you wanted')]]});
  cine({type:'tip',wait:true,kick:L('Chương 1','Chapter 1'),title:ST_TOWNS[0][2],c:ST_COL[0][0],c2:'#ffb36b',sub:L(`Trùm đầu tiên, ${ST_TOWNS[0][1]}, đang giữ khu này. Theo đường đỏ để tìm hắn.`,`The first boss, ${ST_TOWNS[0][1]}, runs this district. Follow the red route to find him.`)});}
function stIntro(i){const g=stGang;if(!g)return;const b=g.boss;
  cine({type:'intro',wait:true,at:b,atName:L('Trùm','Boss'),kick:L(`Chương ${i+1} · ${ST_TOWNS[i][2]}`,`Chapter ${i+1} · ${ST_TOWNS[i][2]}`),title:ST_TOWNS[i][1],tag:L(ST_TAG[i][0],ST_TAG[i][1]),
    stats:[L('Đàn em Syndicate','Syndicate henchman'),`❤ ${b.maxHp}`,L(`${g.list.length-1} đàn em`,`${g.list.length-1} henchmen`),'🔑 '+(stKeys()+1)+'/5'],c:ST_COL[i][0],c2:ST_COL[i][1],snd:'boss',flash:true});}
function stFightTip(){if(!stOnce('fight'))return;
  cine({type:'tip',wait:true,kick:L('Giữa trận · hướng dẫn','Mid-fight · how to'),title:L('Cách hạ trùm','How to beat a boss'),c:'#ff3b47',c2:'#ffb36b',snd:'slow',
    steps:[['Click / J',L('đánh · bấm liền 3 lần ra combo đấm, đấm, đá','attack · tap 3 times for a punch, punch, kick combo')],[L('Giữ chuột phải / K','Hold right click / K'),L('đỡ đòn · đỡ đúng lúc hắn ra đòn sẽ làm hắn choáng','block · blocking right as he swings stuns him')],['2 – 4',L('rút súng nếu có · bắn từ xa an toàn hơn','pull a gun if you have one · range is safer')],['Shift',L('chạy vòng ra, hạ đàn em trước để không bị vây','circle away and drop the henchmen first so you are not surrounded')]]});}
function stHalf(n){cine({type:'title',hold:1.5,slow:.18,kick:n.boss||'',title:L('Còn một nửa máu!','Half health!'),c:'#ff3b47',c2:'#ffd166',snd:'slow'});}
function stWhenFree(fn,d){const t=setInterval(()=>{if(!CIN.cur&&!CIN.q.length&&CIN.leave<=0&&!MOV.on){clearInterval(t);setTimeout(fn,d||1200);}},400);}
function stKeyStamp(i){const k=stKeys();stWhenFree(()=>stCall(k),1500);
  cine({type:'stamp',hold:3.6,slow:.12,kick:L(`${ST_TOWNS[i][1]} đã gục`,`${ST_TOWNS[i][1]} is down`),title:L('Mảnh thẻ khoá','Key card'),big:k+'/5',cards:SS.keys.map((v,j)=>j===i?2:v?1:0),c:'#ffd166',c2:'#ff8a3d',snd:'stamp',flash:true,
    sub:k>=5?L('+$2.000 · Đủ 5 mảnh!','+$2,000 · All five!'):L(`+$2.000 · tiếp theo: ${ST_TOWNS[SS.ch-1][2]}`,`+$2,000 · next: ${ST_TOWNS[SS.ch-1][2]}`)});
  if(k>=5)cine({type:'title',wait:true,kick:L('Hồi cuối','Final act'),title:L('Tháp Syndicate đã mở','Syndicate Tower is open'),c:'#ffd166',c2:'#ff5fa2',snd:'boss',
    sub:L('Ông Trùm Vương đang chờ trên sân thượng. Theo đường đỏ tới trung tâm. Cắt đuôi cảnh sát trước khi vào.','Boss Vương is waiting on the roof. Follow the red route downtown. Lose the police before you go in.')});
  else if(stOnce('afterkey'))cine({type:'tip',wait:true,kick:L('Mẹo','Tip'),title:L('Hồi sức trước trận sau','Recover before the next fight'),c:'#2fd47a',c2:'#c1f354',
    steps:[['E',L('ngủ ở nhà an toàn: lưu game, hồi đầy máu','sleep at your safehouse: save and full health')],['🍚',L('Cơm Tấm Cô Ba bán đồ ăn hồi máu','Cô Ba\'s Broken Rice sells healing food')],['🔫',L('mua thêm súng và áo giáp bằng tiền thưởng','spend the reward on guns and armor')]]});}
function stTowerIntro(){cine({type:'intro',wait:true,at:stTower&&stTower.boss,atName:L('Ông Trùm','The Boss'),kick:L('Thủ lĩnh Syndicate · Hồi cuối','Leader of the Syndicate · Final act'),title:L('Ông Trùm Vương','Boss Vương'),
    tag:L('Con trai của Jonathan. Mày không biết ba mày từng là người của tao à?','Jonathan\'s boy. Did you know your father used to work for me?'),say:['vuong','Con trai của Jonathan. Mày không biết ba mày từng là người của tao à?','Jonathan\'s boy. Did you know your father used to work for me?'],stats:['❤ 2600',L('8 vệ sĩ + viện binh','8 guards + backup'),'?'],c:'#d4a017',c2:'#3a2a00',snd:'boss',flash:true});
  if(stOnce('tower'))cine({type:'tip',wait:true,kick:L('Sân thượng','Rooftop'),title:L('Sống sót trên mái','Survive the roof'),c:'#ffd166',c2:'#ff8a3d',
    steps:[['E',L('thùng đạn cạnh cửa: nạp đầy đạn bao nhiêu lần cũng được','ammo crate by the door: refill as often as you like')],['⬛',L('núp sau máy lạnh và lỗ thông gió','take cover behind AC units and vents')],['🎯',L('hạ vệ sĩ trước, rồi dồn Ông Trùm','drop the bodyguards first, then go for the Boss')]]});}
function stHeliTip(){cine({type:'tip',wait:true,kick:L('Chú Philip đang bỏ chạy!','Philip is getting away!'),title:L('Bắn rơi trực thăng','Shoot down the helicopter'),c:'#ff3b47',c2:'#ffd166',snd:'boss',flash:true,
    steps:[['⭕',L('vòng đỏ dưới chân = tên lửa sắp rơi · chạy ra ngay','red ring under you = incoming rocket · get out of it now')],['2 – 4',L('chọn súng bắn nhanh nhất','pick your fastest-firing gun')],[L('Chuột','Mouse'),L('di chuột ngắm lên thân trực thăng','move the mouse onto the helicopter body')],[L('Giữ B','Hold B'),L('xả đạn liên tục','keep firing')],['Shift',L('chạy liên tục · hắn bắn trả từ trên cao','keep moving · he shoots back from above')],['E',L('hết đạn thì ra thùng đạn cạnh cửa','out of ammo? hit the crate by the door')]]});}
function stHeliDown(){cine({type:'stamp',hold:2.6,slow:.15,kick:L('Trúng rồi!','Direct hit!'),title:L('Trực thăng đang rơi','The helicopter is going down'),c:'#ffd166',c2:'#ff5fa2',snd:'stamp',flash:true});}
function stFail(lost){const h=[0,1,2].map(j=>j<SS.lives?1:j===SS.lives&&!lost?2:0);
  if(lost)cine({type:'fail',hold:4.4,slow:.15,kick:L('Hết mạng','Out of lives'),title:L('Nhiệm vụ thất bại','Mission failed'),hearts:[2,2,2],snd:'fail',c:'#ff3b47',
    sub:L('Mất hết mảnh thẻ khoá. Làm lại từ trùm đầu tiên với 3 mạng mới.','All key cards are lost. Start again from the first boss with 3 new lives.')});
  else cine({type:'fail',hold:3.4,slow:.15,kick:L('Story mode','Story mode'),title:L('Gục ngã','You went down'),hearts:h,snd:'fail',c:'#ff3b47',
    sub:L(`Tỉnh lại ở bệnh viện · còn ${SS.lives} mạng · tiến độ vẫn được giữ`,`You wake up in hospital · ${SS.lives} lives left · progress kept`)});}
function stWantedTip(){if(!stOnce('wanted'))return;cine({type:'tip',wait:true,kick:L('Cảnh báo','Warning'),title:L('Bị truy nã','Wanted'),c:'#2f8dff',c2:'#ff3b47',snd:'slow',
    steps:[['★',L('càng nhiều sao, cảnh sát càng đông và càng mạnh tay','more stars means more police and heavier force')],['👁',L('chạy khỏi tầm nhìn của cảnh sát cho tới khi sao tắt','break line of sight until the stars fade')],['🚗',L('lên xe chạy cho nhanh','grab a car to get away faster')],['🏢',L('đang bị truy nã thì không vào được Tháp Syndicate','you cannot enter Syndicate Tower while wanted')]]});}
function stLowTip(){if(!stOnce('lowhp'))return;cine({type:'tip',wait:true,kick:L('Nguy hiểm','Danger'),title:L('Máu thấp','Low health'),c:'#ff3b47',c2:'#ffd166',snd:'slow',
    steps:[['Shift',L('rút lui khỏi trận ngay','back off from the fight now')],['🍚',L('Cơm Tấm Cô Ba bán đồ ăn hồi máu','Cô Ba\'s Broken Rice sells healing food')],['E',L('ngủ ở nhà để hồi đầy máu','sleep at home for full health')],['❤',L(`còn ${SS.lives} mạng · gục là mất 1 mạng`,`${SS.lives} lives left · going down costs one`)]]});}

/* ======== STORY FILM "Món nợ của Cha": in-engine cutscenes with voiced dialogue (speech synthesis), subtitles,
   scripted actors, camera moves, flashback grade, fire, music, and phone calls during play ======== */
const isEN=()=>L('v','e')==='e';
const CAST={
  minh:{n:['Joseph','Joseph'],look:CHARS.minh,col:'#7ec3ff',pitch:.9,rate:1.02,male:true},
  linh:{n:['Oscar','Oscar'],look:CHARS.oscar,col:'#ff9fb8',pitch:1.2,rate:1.04},
  ba:{n:['Jonathan · Ba','Jonathan · Father'],look:{female:false,skin:'#b77c58',hair:'#a8a8a8',hairStyle:'short',beard:true,shirt:'#5b6b4a',pants:'#3b3b3b',shoes:'#2a2522',sleeve:true,longSleeve:true},col:'#ffd166',pitch:.72,rate:.9,male:true},
  tu:{n:['Chú Philip','Uncle Philip'],look:{female:false,skin:'#c08a62',hair:'#222222',hairStyle:'bald',beard:true,glasses:true,shirt:'#d9d2c3',jacket:'#2b2b2b',pants:'#262a33',shoes:'#111111',sleeve:true},col:'#c1f354',pitch:.78,rate:.96,male:true},
  lao:{n:['Lantern Mike','Lantern Mike'],look:ST_BODY[0],col:'#ff5a4a',pitch:.58,rate:.88,male:true},
  thug:{n:['Đàn em','Henchman'],look:{female:false,skin:'#b98260',hair:'#111111',hairStyle:'buzz',shirt:'#1a1a1a',jacket:'#7a1f2b',pants:'#141414',shoes:'#111111'},col:'#ff5a4a',pitch:.66,rate:1,male:true},
  gang:{n:['Cả năm đàn em','All five henchmen'],look:ST_BODY[1],col:'#ff8a3d',pitch:.62,rate:1,male:true},
  vuong:{n:['Ông Trùm Vương','Boss Vương'],look:VUONG_LOOK,col:'#d4a017',pitch:.55,rate:.86,male:true},
  nurse:{n:['Y tá','Nurse'],look:{female:true,skin:'#e9bf9b',hair:'#2a1a12',hairStyle:'bun',shirt:'#9fd3e6',pants:'#9fd3e6',shoes:'#f5f5f3',sleeve:false},col:'#9fd3e6',pitch:1.15,rate:1.05}};
/* ---- voices ---- */
const VO={ok:!!(window.speechSynthesis&&window.SpeechSynthesisUtterance),gen:0};
if(VO.ok)try{speechSynthesis.getVoices();speechSynthesis.addEventListener&&speechSynthesis.addEventListener('voiceschanged',()=>{});}catch(_){VO.ok=false;}
function voVoice(male){if(!VO.ok)return null;const lg=isEN()?'en':'vi';let vs=[];try{vs=speechSynthesis.getVoices().filter(v=>(v.lang||'').toLowerCase().replace('_','-').startsWith(lg));}catch(_){}
  if(!vs.length)return null;const M=/\bmale\b|daniel|alex|fred|david|james|thomas|aaron|arthur|rishi|guy|mark|oliver|nam\b|minh|an\b/i,F=/female|samantha|karen|victoria|zira|moira|tessa|susan|linh|hoai|my\b|nữ/i;
  const pref=vs.filter(v=>male?M.test(v.name)&&!/female/i.test(v.name):F.test(v.name));const loc=vs.filter(v=>v.localService);return(pref[0]||loc[0]||vs[0]);}
/* speak one line; cb fires once when it ends (or after a safe estimate if speech is unavailable) */
function say(who,text,cb){const c=CAST[who]||{},est=1+String(text).length*(isEN()?.062:.07);let done=false,g=++VO.gen;const fin=()=>{if(done)return;done=true;cb&&cb();};
  if(!VO.ok){setTimeout(fin,est*1000);return;}
  try{const u=new SpeechSynthesisUtterance(text);u.lang=isEN()?'en-US':'vi-VN';const v=voVoice(!!c.male);if(v)u.voice=v;u.pitch=c.pitch||1;u.rate=c.rate||1;u.volume=1;
    u.onend=fin;u.onerror=()=>setTimeout(fin,600);speechSynthesis.speak(u);setTimeout(fin,(est*2.2+2.5)*1000);}catch(_){setTimeout(fin,est*1000);}}
function voStop(){VO.gen++;try{VO.ok&&speechSynthesis.cancel();}catch(_){}}
/* ---- overlay ---- */
const movCss=document.createElement('style');movCss.textContent=`
.mv{position:absolute;inset:0;z-index:45;pointer-events:none;font-family:"Space Grotesk",Inter,system-ui,sans-serif;color:#fff;overflow:hidden}
.mv .cn-bar{transform:none}
.mv-black{position:absolute;inset:0;background:#000;opacity:1;transition:opacity .7s ease;z-index:4}
.mv-black.off{opacity:0}
.mv-grain{position:absolute;inset:0;z-index:2;opacity:0;transition:opacity .6s;background:repeating-linear-gradient(0deg,rgba(255,240,200,.05) 0 1px,transparent 1px 3px);mix-blend-mode:overlay}
.mv.flash .mv-grain{opacity:1;animation:mvFlick .18s steps(2) infinite}
@keyframes mvFlick{50%{opacity:.6}}
.mv.flash:after{content:"";position:absolute;inset:0;z-index:2;box-shadow:inset 0 0 160px 40px rgba(40,20,0,.75)}
.mv-sub{position:absolute;left:50%;bottom:calc(12vh + 22px);transform:translateX(-50%);z-index:5;max-width:min(980px,90vw);background:rgba(0,0,0,.5);padding:6px 16px;border-radius:8px;text-align:center;font:600 clamp(17px,1.9vw,25px)/1.4 Inter,system-ui,sans-serif;text-shadow:0 2px 6px #000,0 0 2px #000;opacity:0;transition:opacity .25s}
.mv-sub.on{opacity:1}
.mv-sub b{font-family:"Space Grotesk",Inter,sans-serif;font-weight:800;margin-right:.45em}
.mv-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(1100px,92vw);text-align:center;z-index:5}
.mv-card .cn-kick:after{content:"";width:42px;height:3px;background:currentColor;box-shadow:0 0 12px currentColor}
.mv-card .cn-sub{margin-left:auto;margin-right:auto}
.mv-card.out{animation:cnOut .6s ease-in forwards}
.mv-loc{position:absolute;left:6vw;bottom:calc(12vh + 26px);z-index:5;font:800 clamp(14px,1.5vw,19px) Inter,system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase;animation:cnKick .8s ease both}
.mv-loc small{display:block;font-weight:600;letter-spacing:.08em;opacity:.75;text-transform:none;margin-top:4px}
.mv-skip{position:absolute;right:24px;top:calc(12vh + 14px);z-index:6;display:flex;align-items:center;gap:10px;font:700 13px Inter,system-ui,sans-serif;color:rgba(255,255,255,.75);pointer-events:auto;cursor:pointer}
.mv-skip i{width:70px;height:4px;border-radius:2px;background:rgba(255,255,255,.25);overflow:hidden}.mv-skip i:before{content:"";display:block;height:100%;width:var(--p,0%);background:#fff}
.mv-who{position:absolute;left:5vw;top:30%;z-index:5;display:flex;align-items:stretch;gap:0;animation:mvWhoIn .55s cubic-bezier(.2,.9,.2,1) both}
.mv-who.out{animation:mvWhoOut .45s ease-in forwards}
.mv-who i{width:10px;background:var(--c);box-shadow:0 0 24px var(--c)}
.mv-who div{padding:14px 70px 16px 20px;background:linear-gradient(100deg,rgba(0,0,0,.82),rgba(0,0,0,.55) 75%,rgba(0,0,0,0));clip-path:polygon(0 0,100% 0,92% 100%,0 100%)}
.mv-who small{display:block;font:800 13px Inter,system-ui,sans-serif;letter-spacing:.28em;text-transform:uppercase;color:var(--c);animation:cnKick .6s ease .15s both}
.mv-who b{display:block;font:900 italic clamp(46px,6.4vw,92px)/.95 "Space Grotesk",Inter,sans-serif;text-transform:uppercase;letter-spacing:-.01em;margin:.08em 0 .1em;text-shadow:0 5px 0 rgba(0,0,0,.5);animation:cnSlam .6s cubic-bezier(.2,1.4,.3,1) .1s both}
.mv-who span{display:block;font:600 clamp(15px,1.5vw,20px) Inter,system-ui,sans-serif;color:rgba(255,255,255,.92);animation:cnUp .6s ease .45s both}
@keyframes mvWhoIn{from{opacity:0;transform:translateX(-80px) skewX(-8deg)}to{opacity:1;transform:none}}
@keyframes mvWhoOut{to{opacity:0;transform:translateX(-60px)}}
.mv-ring{position:absolute;left:0;top:0;z-index:4;width:0;height:0;opacity:0;transition:opacity .3s}
.mv-ring.on{opacity:1}
.mv-ring:before{content:"";position:absolute;left:-40px;top:-40px;width:80px;height:80px;border-radius:50%;border:3px solid var(--c);box-shadow:0 0 20px var(--c);animation:cnRing 1.1s ease-in-out infinite}
.mv-flash{position:absolute;inset:0;z-index:3;background:#fff;opacity:0;pointer-events:none}.mv-flash.go{animation:cnFlash .5s ease-out}
.mov-on .nc{display:none}
.mv-roll{position:absolute;left:50%;top:100%;transform:translateX(-50%);z-index:5;text-align:center;width:min(700px,90vw);font:600 18px/1.8 Inter,system-ui,sans-serif}
.mv-roll h3{font:900 italic 54px "Space Grotesk",Inter,sans-serif;margin:0 0 .3em;background:linear-gradient(100deg,#fff,#ffd166,#ff5fa2);-webkit-background-clip:text;background-clip:text;color:transparent}
.mv-roll em{display:block;font-style:normal;font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:#ffd166;margin-top:1.6em}
/* phone calls during play */
.mv-phone{position:absolute;right:18px;top:26%;z-index:44;width:min(330px,80vw);background:linear-gradient(160deg,rgba(18,20,30,.94),rgba(8,9,14,.94));border:1px solid rgba(255,255,255,.14);border-radius:22px;padding:14px 16px;color:#fff;font-family:Inter,system-ui,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.55);transform:translateX(120%);transition:transform .45s cubic-bezier(.2,.9,.2,1)}
.mv-phone.on{transform:none}
.mv-phone header{display:flex;align-items:center;gap:12px}
.mv-av{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font:900 20px "Space Grotesk",Inter,sans-serif;color:#111;flex:none}
.mv-phone header b{display:block;font:800 16px "Space Grotesk",Inter,sans-serif}.mv-phone header small{color:rgba(255,255,255,.6);font-size:12px}
.mv-phone.ring .mv-av{animation:mvRing .5s ease-in-out infinite}
@keyframes mvRing{0%,100%{transform:rotate(0)}25%{transform:rotate(-12deg)}75%{transform:rotate(12deg)}}
.mv-phone p{margin:12px 0 0;font-size:15px;line-height:1.45;min-height:2.9em}
.mv-phone p b{font-weight:800;margin-right:6px}
.mv-wave{display:flex;gap:3px;height:14px;align-items:end;margin-left:auto}.mv-wave i{width:3px;background:#7df9a0;border-radius:2px;animation:mvWave .7s ease-in-out infinite}
.mv-wave i:nth-child(2){animation-delay:.15s}.mv-wave i:nth-child(3){animation-delay:.3s}.mv-wave i:nth-child(4){animation-delay:.45s}
@keyframes mvWave{0%,100%{height:3px}50%{height:14px}}
`;document.head.appendChild(movCss);
const MOV={on:false,film:null,si:-1,s:null,t:0,li:0,lt:0,speaking:false,doneT:-1,end:0,cast:{},fx:null,cars:[],music:null,skip:0,skipHeld:false,el:null,keep:null,cb:null};
function movEl(){if(MOV.el)return MOV.el;const d=document.createElement('div');d.className='mv';
  d.innerHTML='<div class="cn-bar t"></div><div class="cn-bar b"></div><div class="mv-grain"></div><div class="mv-flash"></div><div class="mv-ring"></div><div class="mv-stage"></div><div class="mv-sub"></div><div class="mv-skip"><span></span><i></i></div><div class="mv-black"></div>';
  root.appendChild(d);d.querySelector('.mv-skip').addEventListener('pointerdown',e=>{e.preventDefault();MOV.skipHeld=true;});window.addEventListener('pointerup',()=>{MOV.skipHeld=false;});
  window.addEventListener('keyup',e=>{if(e.key===' ')MOV.skipHeld=false;});return MOV.el=d;}
/* ---- actors ---- */
function actor(id,who,x,z,h,o){const c=CAST[who];const look=Object.assign({},c.look,o&&o.look||{});const H=makeHuman(look);resetHuman(H);if(o&&o.scale)H.root.scale.setScalar(o.scale);
  const a={id,who,H,x,z,h:h||0,spd:0,path:null,v:0,pose:o&&o.pose||null,talk:0,y:o&&o.y,inside:o&&o.inside};MOV.cast[id]=a;return a;}
function walk(a,pts,v){a.path=pts.map(p=>({x:p[0],z:p[1]}));a.v=v||1.5;}
function actTick(a,dt){let spd=0;if(a.path&&a.path.length){const p=a.path[0],dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz);if(d<.12){a.path.shift();if(!a.path.length)a.path=null;}else{const s=Math.min(d,a.v*dt);a.x+=dx/d*s;a.z+=dz/d*s;a.h=lerpA(a.h,Math.atan2(dx,dz),1-Math.exp(-10*dt));spd=a.v;}}
  if(a.face!=null&&!a.path)a.h=lerpA(a.h,a.face,1-Math.exp(-6*dt));
  a.spd+=(spd-a.spd)*Math.min(1,dt*8);const H=a.H;const y=a.y!=null?a.y:a.inside?0:groundY(a.x,a.z);
  H.root.position.set(a.x,y,a.z);H.root.rotation.y=a.h;H.root.rotation.x=0;animHuman(H,dt,a.spd,time+MOV.t);
  const T0=MOV.t;
  if(a.pose==='cross'){H.armL.rotation.x=-.75;H.armR.rotation.x=-.75;H.elL.rotation.x=-1.75;H.elR.rotation.x=-1.75;H.armL.rotation.z=.5;H.armR.rotation.z=-.5;}
  else if(a.pose==='reach'){H.armR.rotation.x=-.95;H.elR.rotation.x=-.35;}
  else if(a.pose==='aim'){H.armR.rotation.x=-1.55;H.elR.rotation.x=0;H.armR.rotation.z=0;H.spine.rotation.y=.12;}
  else if(a.pose==='kneel'){H.legL.rotation.x=-1.45;H.knL.rotation.x=1.5;H.legR.rotation.x=.15;H.knR.rotation.x=1.65;H.spine.rotation.x=.32;H.head.rotation.x=.3;H.armL.rotation.x=-.3;H.armR.rotation.x=-.5;H.elR.rotation.x=-1.2;}
  else if(a.pose==='dead'){H.root.rotation.x=-1.52;H.armL.rotation.z=.9;H.armR.rotation.z=-.9;}
  else if(a.pose==='hug'){H.armL.rotation.x=-1.25;H.armR.rotation.x=-1.25;H.elL.rotation.x=-1.1;H.elR.rotation.x=-1.1;}
  else if(a.pose==='salute'){H.armR.rotation.x=-1.25;H.elR.rotation.x=-2.1;H.spine.rotation.x=.12;H.head.rotation.x=.18;}
  else if(a.pose==='wrench'){H.armR.rotation.x=-.45;H.elR.rotation.x=-.9;}
  else if(a.pose==='cry'){H.head.rotation.x=.35;H.armL.rotation.x=-1.3;H.elL.rotation.x=-2.3;H.armR.rotation.x=-1.25;H.elR.rotation.x=-2.3;}
  else if(a.pose==='recline'){H.root.rotation.x=-1.05;H.legL.rotation.x=-1.4;H.legR.rotation.x=-1.4;H.knL.rotation.x=.15;H.knR.rotation.x=.15;}
  else{H.armL.rotation.z=-.07;H.armR.rotation.z=.07;}
  if(a.talk>0&&!H.ko){a.talk-=dt;H.head.rotation.x+=Math.sin(T0*9.5)*.05;H.head.rotation.y+=Math.sin(T0*3.1)*.09;if(!a.pose&&a.spd<.3){H.armR.rotation.x+=-.35-Math.sin(T0*4.2)*.22;H.elR.rotation.x=-1.1+Math.sin(T0*3)*.2;}}}
function movClear(){if(MOV.lights){for(const l of MOV.lights)scene.remove(l);MOV.lights=[];}for(const k in MOV.cast){const a=MOV.cast[k];scene.remove(a.H.root);}MOV.cast={};for(const c of MOV.cars)removeCar(c);MOV.cars=[];fireOff();}
/* ---- fire and smoke for the flashback ---- */
let FIRE=null;
function fireOn(pts,big){if(!FIRE){const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.6)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
    const tex=new T.CanvasTexture(cv),P2=[];for(let i=0;i<90;i++){const m=new T.SpriteMaterial({map:tex,color:'#ff8a2a',transparent:true,depthWrite:false,blending:T.AdditiveBlending});const s=new T.Sprite(m);s.visible=false;scene.add(s);P2.push({s,t:0,life:1,vx:0,vy:0,vz:0,smoke:false});}
    const light=new T.PointLight('#ff7a2a',0,26,1.6);scene.add(light);FIRE={tex,P:P2,light,pts:[],on:false,k:0,smk:[]};
    for(let i=0;i<40;i++){const m=new T.SpriteMaterial({map:tex,color:'#1b1714',transparent:true,depthWrite:false,opacity:0});const s=new T.Sprite(m);s.visible=false;scene.add(s);FIRE.smk.push({s,t:0,life:1});}}
  FIRE.pts=pts;FIRE.on=true;FIRE.k=big?1:.15;FIRE.light.position.set(pts[0][0],2.5,pts[0][2]);}
function fireOff(){if(!FIRE)return;FIRE.on=false;FIRE.light.intensity=0;for(const p of FIRE.P)p.s.visible=false;for(const p of FIRE.smk)p.s.visible=false;}
function fireTick(dt){if(!FIRE||!FIRE.on)return;const F=FIRE;F.light.intensity=(2.2+Math.sin(MOV.t*23)*.5+Math.sin(MOV.t*7.3)*.6)*F.k*3;
  const rate=Math.round(70*F.k*dt*10);for(let n=0;n<rate;n++){const p=F.P.find(p=>p.t<=0);if(!p)break;const o=F.pts[(Math.random()*F.pts.length)|0];p.t=p.life=.6+Math.random()*.7;p.x=o[0]+rnd(-1.2,1.2);p.y=o[1]+rnd(0,.6);p.z=o[2]+rnd(-.5,.5);p.vx=rnd(-.3,.3);p.vy=rnd(2,4.2);p.vz=rnd(-.3,.3);p.sz=rnd(.7,1.4)*(.6+F.k*.6);p.s.visible=true;}
  for(const p of F.P){if(p.t<=0)continue;p.t-=dt;if(p.t<=0){p.s.visible=false;continue;}const k=1-p.t/p.life;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.s.position.set(p.x,p.y,p.z);p.s.scale.setScalar(p.sz*(1-k*.6));
    p.s.material.color.setHSL(.02+.07*(1-k),1,.36+.14*(1-k));p.s.material.opacity=Math.min(.85,(1-k)*1.3);}
  if(Math.random()<dt*14*F.k){const p=F.smk.find(p=>p.t<=0);if(p){const o=F.pts[(Math.random()*F.pts.length)|0];p.t=p.life=3+Math.random()*2;p.x=o[0]+rnd(-1,1);p.y=o[1]+2.5;p.z=o[2];p.s.visible=true;}}
  for(const p of F.smk){if(p.t<=0)continue;p.t-=dt;if(p.t<=0){p.s.visible=false;continue;}const k=1-p.t/p.life;p.y+=1.6*dt;p.x+=.4*dt;p.s.position.set(p.x,p.y,p.z);p.s.scale.setScalar(2+k*6);p.s.material.opacity=.55*Math.sin(k*Math.PI);}}
/* ---- score: slow synth pads and bells, different per mood ---- */
function movMusic(mood){const a=sfxAC;if(MOV.music){const m=MOV.music;try{m.g.gain.setTargetAtTime(0,a.currentTime,.5);setTimeout(()=>{try{m.g.disconnect();}catch(_){}},3000);}catch(_){}MOV.music=null;}
  if(!mood||!a)return;const g=a.createGain();g.gain.value=0;g.gain.setTargetAtTime(mood==='fire'?.13:.1,a.currentTime,1);g.connect(a.destination);
  const P2={sad:[[220,261.6,329.6],[174.6,220,261.6],[130.8,196,261.6],[196,246.9,293.7]],hope:[[261.6,329.6,392],[196,246.9,293.7],[220,261.6,329.6],[174.6,220,261.6]],
    tense:[[146.8,174.6,220],[138.6,174.6,207.7]],fire:[[110,130.8,164.8],[103.8,130.8,155.6]],title:[[130.8,196,261.6],[146.8,220,293.7]]}[mood];
  MOV.music={g,prog:P2,i:0,next:a.currentTime+.05,mood};}
function musicTick(){const m=MOV.music,a=sfxAC;if(!m||!a)return;while(m.next<a.currentTime+.25){const ch=m.prog[m.i%m.prog.length],t=m.next,len=m.mood==='tense'||m.mood==='fire'?2.4:4;
    for(const f of ch)for(const det of[-4,4]){const o=a.createOscillator(),gg=a.createGain(),fl=a.createBiquadFilter();o.type='sawtooth';o.frequency.value=f;o.detune.value=det;fl.type='lowpass';fl.frequency.value=m.mood==='fire'?500:900;
      gg.gain.setValueAtTime(0,t);gg.gain.linearRampToValueAtTime(.05,t+len*.35);gg.gain.linearRampToValueAtTime(0,t+len+.6);o.connect(fl);fl.connect(gg);gg.connect(m.g);o.start(t);o.stop(t+len+.7);}
    {const o=a.createOscillator(),gg=a.createGain();o.type='sine';o.frequency.value=ch[0]/2;gg.gain.setValueAtTime(0,t);gg.gain.linearRampToValueAtTime(.16,t+.4);gg.gain.linearRampToValueAtTime(0,t+len+.4);o.connect(gg);gg.connect(m.g);o.start(t);o.stop(t+len+.5);}
    if(m.mood==='sad'||m.mood==='hope'){const arp=[ch[0]*2,ch[1]*2,ch[2]*2,ch[1]*2];arp.forEach((f,j)=>{const tt=t+j*len/4,o=a.createOscillator(),gg=a.createGain();o.type='triangle';o.frequency.value=f;gg.gain.setValueAtTime(.0001,tt);gg.gain.exponentialRampToValueAtTime(.09,tt+.01);gg.gain.exponentialRampToValueAtTime(.0001,tt+1.6);o.connect(gg);gg.connect(m.g);o.start(tt);o.stop(tt+1.7);});}
    if(m.mood==='tense'){for(let j=0;j<8;j++){const tt=t+j*len/8,o=a.createOscillator(),gg=a.createGain();o.type='square';o.frequency.value=ch[0]/2;gg.gain.setValueAtTime(.0001,tt);gg.gain.exponentialRampToValueAtTime(.05,tt+.01);gg.gain.exponentialRampToValueAtTime(.0001,tt+.18);o.connect(gg);gg.connect(m.g);o.start(tt);o.stop(tt+.2);}}
    if(m.mood==='fire'&&a.nb){const s=a.createBufferSource();s.buffer=a.nb;s.loop=true;const f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;f.Q.value=.7;const gg=a.createGain();gg.gain.setValueAtTime(0,t);gg.gain.linearRampToValueAtTime(.35,t+.3);gg.gain.linearRampToValueAtTime(0,t+len+.2);s.connect(f);f.connect(gg);gg.connect(m.g);s.start(t);s.stop(t+len+.3);}
    m.i++;m.next+=len;}}
/* ---- player ---- */
function playFilm(shots,cb){if(MOV.on){cb&&cb();return;}try{sfxInit();}catch(_){}const el=movEl();MOV.on=true;MOV.film=shots;MOV.si=-1;MOV.cb=cb;MOV.skip=0;MOV.skipHeld=false;
  MOV.keep={x:P.x,z:P.z,h:P.h,inside:P.inside,hour:tod.hour,fov:camera.fov,car:P.car};if(P.car)toggleCar&&toggleCar();
  el.className='mv';el.style.display='';el.querySelector('.mv-black').classList.remove('off');el.querySelector('.mv-skip span').textContent=L('Giữ Space để bỏ qua','Hold Space to skip');
  root.classList.add('mov-on');keys.clear();cinDuck(true);movNext();}
function movNext(){const el=MOV.el;MOV.si++;const s=MOV.film[MOV.si];movClear();el.querySelector('.mv-stage').innerHTML='';subOff();
  if(!s){movEnd();return;}MOV.s=s;MOV.t=0;MOV.frz=0;MOV.ring=null;if(MOV.el)MOV.el.querySelector('.mv-ring').classList.remove('on');MOV.li=0;MOV.lt=s.lines&&s.lines[0]&&s.lines[0][3]!=null?s.lines[0][3]:.8;MOV.speaking=false;MOV.doneT=-1;MOV.end=0;
  P.inside=s.inside||null;if(s.px!=null){P.x=s.px;P.z=s.pz;}P.vy=0;P.y=0;
  view.style.transition='filter .6s';view.style.filter=s.flash?'sepia(.85) saturate(1.3) contrast(1.15) brightness(.92)':(s.grade||'');el.classList.toggle('flash',!!s.flash);
  if(s.music!==undefined&&(!MOV.music||MOV.music.mood!==s.music))movMusic(s.music);
  camera.fov=s.fov||48;camera.updateProjectionMatrix();
  if(gps.mesh)gps.mesh.visible=false;if(s.setup)s.setup();
  if(s.loc)el.querySelector('.mv-stage').insertAdjacentHTML('beforeend',`<div class="mv-loc">${cnE(s.loc[0])}<small>${cnE(s.loc[1]||'')}</small></div>`);
  if(s.card)setTimeout(()=>{if(MOV.s===s)el.querySelector('.mv-stage').insertAdjacentHTML('beforeend',`<div class="mv-card" style="--c:${s.card.c||'#ff5fa2'};--c2:${s.card.c2||'#ffb36b'}">${s.card.kick?`<div class="cn-kick">${cnE(s.card.kick)}</div>`:''}<h2 class="cn-title">${cnE(s.card.title)}</h2>${s.card.sub?`<p class="cn-sub">${cnE(s.card.sub)}</p>`:''}</div>`);if(s.card.snd)cinSfx(s.card.snd);},(s.card.at||.6)*1000);
  movCam(0);const b=el.querySelector('.mv-black');if(s.black)b.classList.remove('off');else setTimeout(()=>b.classList.add('off'),30);}
function subOn(who,text){const el=MOV.el.querySelector('.mv-sub'),c=CAST[who]||{};el.innerHTML=`<b style="color:${c.col||'#fff'}">${cnE(c.n?L(c.n[0],c.n[1]):'')}</b>${cnE(text)}`;el.classList.add('on');}
function subOff(){if(MOV.el)MOV.el.querySelector('.mv-sub').classList.remove('on');}
const _ma=new T.Vector3(),_mb=new T.Vector3();
function movCam(dt){const s=MOV.s;if(!s||!s.cam)return;const C=s.cam,dur=s.camT||s.dur||6;let k=clamp(MOV.t/dur,0,1);k=s.linear?k:k*k*(3-2*k);
  const A=C[0],B=C[1]||C[0];const p=[0,1,2].map(i=>A.p[i]+(B.p[i]-A.p[i])*k),l=[0,1,2].map(i=>A.l[i]+(B.l[i]-A.l[i])*k);
  let fx=0,fy=0;if(s.follow){const a=MOV.cast[s.follow];if(a){fx=a.x;fy=a.z;}}
  PP.dof=GFX==='ultra'?.9:0;PP.focus=Math.max(1.5,Math.hypot(p[0]-l[0],p[1]-l[1],p[2]-l[2]));
  const hand=s.hand?Math.sin(MOV.t*1.3)*.03:0;camera.position.set(p[0]+fx,p[1]+hand,p[2]+fy);camera.lookAt(l[0]+fx,l[1]+hand*.5,l[2]+fy);
  sky.position.copy(camera.position);const Ld=tod.lightDir;sun.position.set(l[0]+fx+Ld.x*220,Ld.y*220,l[2]+fy+Ld.z*220);sun.target.position.set(l[0]+fx,0,l[2]+fy);sun.target.updateMatrixWorld();}
/* character intro: freeze-frame, name card slams in, a ring marks who it is */
const WHO={joseph:()=>['Joseph',L('Nhân vật chính','The hero'),L('Về Nexus City sau 5 năm làm ăn xa','Back in Nexus City after five years away'),'#7ec3ff'],
  oscar:()=>['Oscar',L('Em gái của Joseph','Joseph\'s little sister'),L('Ở nhà chăm Father suốt 5 năm','Stayed home with Father for five years'),'#ff9fb8'],
  jonathan:()=>['Jonathan',L('Bố của Joseph và Oscar','Father of Joseph and Oscar'),L('Joseph gọi ông là “Father” · chủ garage','Joseph calls him “Father” · owns the garage'),'#ffd166'],
  philip2:()=>[L('Chú Philip','Uncle Philip'),L('Kẻ đứng sau Syndicate','The man behind the Syndicate'),L('Bạn thân 30 năm của Jonathan · người ra lệnh đốt tiệm','Jonathan\'s friend of 30 years · ordered the fire'),'#ff3b47'],
  philip:()=>['Philip',L('Bạn thân 30 năm của Jonathan','Jonathan\'s friend of 30 years'),L('Joseph gọi là “Uncle Philip” · bán súng','Joseph calls him “Uncle Philip” · sells guns'),'#c1f354'],
  henry:()=>['Shark Henry',L('Đàn em Syndicate · trùm số 2','Syndicate henchman · boss no. 2'),L('Giữ Cảng Bắc · mọi chuyến hàng đều phải nộp phần','Runs North Harbor · every shipment pays his cut'),'#2f8dff'],
  rio:()=>['Cloud Rio',L('Đàn em Syndicate · trùm số 3','Syndicate henchman · boss no. 3'),L('Giữ Đồi Mây · không ai thấy hắn tới','Runs Cloud Hills · nobody sees him coming'),'#b9c2cc'],
  michael:()=>['Silver Michael',L('Đàn em Syndicate · trùm số 4','Syndicate henchman · boss no. 4'),L('Giữ Thị trấn Mỏ Bạc · nuôi cả đội đầu gấu','Runs Silver Mine Town · keeps a crew of thugs'),'#c58a4a'],
  han:()=>['Desert Han',L('Đàn em Syndicate · trùm số 5','Syndicate henchman · boss no. 5'),L('Giữ Nexus Tây · cắn một lần là đủ','Runs Nexus West · one bite is enough'),'#2fd47a'],
  vuong:()=>[L('Ông Trùm Vương','Boss Vương'),L('Thủ lĩnh Syndicate','Leader of the Syndicate'),L('Nắm cả năm khu phố · năm tên trùm đều nghe lệnh hắn','Owns all five districts · the five bosses answer to him'),'#d4a017'],
  mike:()=>['Lantern Mike',L('Đàn em Syndicate · trùm số 1','Syndicate henchman · boss no. 1'),L('Giữ Phố Cổ Đèn Lồng cho Ông Trùm Vương','Runs the Lantern Old Quarter for Boss Vương'),'#ff5a4a']};
function movWho(ak,id){const el=MOV.el,w=WHO[id]();const st=el.querySelector('.mv-stage'),old=st.querySelector('.mv-who');if(old)old.remove();
  st.insertAdjacentHTML('beforeend',`<div class="mv-who" style="--c:${w[3]}"><i></i><div><small>${cnE(w[1])}</small><b>${cnE(w[0])}</b><span>${cnE(w[2])}</span></div></div>`);
  const f=el.querySelector('.mv-flash');f.classList.remove('go');void f.offsetWidth;f.classList.add('go');
  MOV.frz=3;MOV.ring=MOV.cast[ak]||null;const rg=el.querySelector('.mv-ring');rg.style.setProperty('--c',w[3]);rg.classList.toggle('on',!!MOV.ring);
  view.style.filter='saturate(.15) contrast(1.25) brightness(1.05)';cinSfx('slow');const s=MOV.s;
  setTimeout(()=>{if(MOV.s!==s)return;const c=st.querySelector('.mv-who');if(c)c.classList.add('out');rg.classList.remove('on');MOV.ring=null;setTimeout(()=>{if(c)c.remove();},500);},8500);}
function movRing(){const a=MOV.ring,rg=MOV.el.querySelector('.mv-ring');if(!a||!a.H.root.parent){return;}a.H.head.getWorldPosition(_ma);_ma.y+=.15;_ma.project(camera);
  const r=view.getBoundingClientRect(),rr=root.getBoundingClientRect();rg.style.opacity=_ma.z<1?'':'0';rg.style.transform=`translate(${(_ma.x*.5+.5)*r.width+r.left-rr.left}px,${(-_ma.y*.5+.5)*r.height+r.top-rr.top}px)`;}
function movTick(dt){const s=MOV.s;if(!s)return;const el=MOV.el;
  if(paused){return;}
  movRing();if(MOV.frz>0){MOV.frz-=dt;if(MOV.frz<=0)view.style.filter=s.flash?'sepia(.85) saturate(1.3) contrast(1.15) brightness(.92)':(s.grade||'');return;}
  MOV.t+=dt;keys.clear();
  try{step(dt);}catch(e){console.warn(e);}
  P.H.root.visible=false;if(gps.mesh)gps.mesh.visible=false;if(s.px!=null){P.x=s.px;P.z=s.pz;}
  if(s.tod!=null){tod.hour=s.tod;todApply();}
  for(const k in MOV.cast)actTick(MOV.cast[k],dt);fireTick(dt);musicTick();
  if(s.who)for(const w of s.who)if(!w.done&&MOV.t>=w[0]){w.done=true;movWho(w[1],w[2]);}
  if(s.acts)for(const a of s.acts)if(!a.done&&MOV.t>=a[0]){a.done=true;try{a[1]();}catch(e){console.warn(e);}}
  if(s.tick)s.tick(dt,MOV.t);
  movCam(dt);
  // dialogue
  const lines=s.lines||[];
  if(MOV.li<lines.length&&!MOV.speaking&&MOV.t>=MOV.lt){const ln=lines[MOV.li],txt=L(ln[1],ln[2]),who=ln[0];MOV.speaking=true;subOn(who,txt);
    for(const k in MOV.cast){const a=MOV.cast[k];if(ln[4]?k===ln[4]:a.who===who)a.talk=99;}const myLi=MOV.li;
    say(who,txt,()=>{if(MOV.s!==s||MOV.li!==myLi)return;MOV.speaking=false;MOV.li++;for(const k in MOV.cast)MOV.cast[k].talk=0;subOff();const nx=lines[MOV.li];MOV.lt=MOV.t+(nx&&nx[3]!=null?nx[3]:.35);});}
  if(MOV.li>=lines.length&&!MOV.speaking&&MOV.doneT<0)MOV.doneT=MOV.t;
  // skip
  if(MOV.skipHeld){MOV.skip+=dt;if(MOV.skip>1){MOV.skip=0;MOV.skipHeld=false;voStop();movEnd();return;}}else MOV.skip=Math.max(0,MOV.skip-dt*2);
  el.querySelector('.mv-skip i').style.setProperty('--p',Math.round(MOV.skip*100)+'%');
  // end of shot
  if(MOV.end>0){MOV.end-=dt;if(MOV.end<=0)movNext();return;}
  if(MOV.doneT>=0&&MOV.t>=Math.max(s.dur||0,MOV.doneT+(s.tail!=null?s.tail:1))){if(s.cut){movNext();}else{el.querySelector('.mv-black').classList.remove('off');const cd=el.querySelector('.mv-card');if(cd)cd.classList.add('out');MOV.end=.75;}}}
function movEnd(){voStop();PP.dof=0;if(gps.mesh)gps.mesh.visible=true;movClear();movMusic(null);const el=MOV.el;MOV.on=false;MOV.s=null;el.style.display='none';root.classList.remove('mov-on');view.style.filter='';subOff();
  const K=MOV.keep;if(K){tod.hour=K.hour;todApply();camera.fov=K.fov;camera.updateProjectionMatrix();P.inside=K.inside;P.x=K.x;P.z=K.z;P.h=K.h;cam.yaw=K.h;P.H.root.visible=true;}
  cinDuck(false);keys.clear();const cb=MOV.cb;MOV.cb=null;if(cb)setTimeout(cb,60);}
function movKey(k){if(!MOV.on)return false;if(k===' ')MOV.skipHeld=true;return true;}
/* ---- phone calls while you play ---- */
const PH={q:[],cur:null,el:null};
function phoneCall(who,lines){if(!STORY)return;PH.q.push({who,lines});if(!PH.cur)phNext();}
function phNext(){const c=PH.q.shift();if(!c){PH.cur=null;if(PH.el)PH.el.classList.remove('on');return;}PH.cur=c;
  if(!PH.el){PH.el=document.createElement('div');PH.el.className='mv-phone';root.appendChild(PH.el);}const ca=CAST[c.who];
  PH.el.innerHTML=`<header><div class="mv-av" style="background:${ca.col}">${cnE(L(ca.n[0],ca.n[1]).trim()[0])}</div><div><b>${cnE(L(ca.n[0],ca.n[1]))}</b><small>${L('Cuộc gọi đến…','Incoming call…')}</small></div><div class="mv-wave" hidden><i></i><i></i><i></i><i></i></div></header><p></p>`;
  PH.el.classList.add('on','ring');let i=0;const p=PH.el.querySelector('p'),sm=PH.el.querySelector('small'),wv=PH.el.querySelector('.mv-wave');
  cinSfx('ring');setTimeout(()=>cinSfx('ring'),900);
  const next=()=>{if(i>=c.lines.length){sm.textContent=L('Đã kết thúc','Call ended');wv.hidden=true;setTimeout(()=>{PH.el.classList.remove('on');setTimeout(phNext,600);},1600);return;}
    const ln=c.lines[i++],who=ln[0],txt=L(ln[1],ln[2]),cc=CAST[who];p.innerHTML=`<b style="color:${cc.col}">${cnE(L(cc.n[0],cc.n[1]))}:</b>${cnE(txt)}`;say(who,txt,()=>setTimeout(next,300));};
  setTimeout(()=>{PH.el.classList.remove('ring');sm.textContent=L('Đang nghe máy','On the line');wv.hidden=false;sfx('door');next();},2100);}
/* ---- the script ---- */
function filmAnchors(){const G=SP.shops.find(s=>s.id==='garage')||{x:SP.house.door.x,z:SP.house.door.z},HD=SP.hospitalDoor,R=ROOMS.hospital,B=SP.bank.door;return{G,HD,R,B,bed:R.x0+2.6+3*2.6};}
function filmOpening(){const{G,HD,R,B,bed}=filmAnchors();const gx=G.x,gz=G.z-1.25;return[
  {black:true,dur:3.6,tod:18.2,px:gx,pz:gz,music:'sad',cam:[{p:[0,300,0],l:[0,0,1]}],card:{kick:L('Nexus City','Nexus City'),title:L('Năm năm sau','Five years later'),c:'#ffd166',c2:'#ffffff',at:.3},tail:0},
  {dur:9,tod:18.3,px:B.x,pz:B.z,camT:11,cam:[{p:[B.x-170,120,B.z+190],l:[B.x,10,B.z]},{p:[B.x-80,70,B.z+120],l:[B.x+10,20,B.z-20]}],linear:true,
    lines:[['minh','Năm năm. Con đi làm xa, gửi từng đồng về để ba mở rộng cái tiệm sửa xe.','Five years. I worked far away and sent every cent home so Father could grow his repair shop.',.9],['minh','Hôm nay con về. Con muốn làm ba bất ngờ.','Today I am back. I wanted to surprise him.']]},
  {dur:7,tod:18.5,px:gx,pz:gz,loc:[L('Garage của ông Jonathan','Jonathan\'s Garage'),L('Khu phố phía tây','West side')],
    setup(){const m=actor('m','minh',gx-14,gz+2.2,Math.PI/2);walk(m,[[gx-2.2,gz+2.2]],1.45);fireOn([[gx-3,0,gz-.2],[gx+2,0,gz-.2]],false);},
    cam:[{p:[-6,1.4,4.2],l:[0,1.5,0]},{p:[-3,1.5,3.6],l:[1,1.4,0]}],follow:'m',hand:true,who:[[1.4,'m','joseph']],
    lines:[['minh','…Gì thế này?','…What is this?',4.6]]},
  {dur:3,tod:18.5,px:gx,pz:gz,cut:true,setup(){const m=actor('m','minh',gx-2.2,gz+2.2,Math.PI*.9);m.face=Math.PI;fireOn([[gx-3,0,gz-.2],[gx+2,0,gz-.2],[gx,0,gz-.3]],false);},
    cam:[{p:[gx-1.5,1.6,gz+6.5],l:[gx,3.5,gz-3]},{p:[gx-1.6,1.4,gz+5.5],l:[gx,4.5,gz-4]}],tail:.2},
  {dur:5,tod:18.5,px:gx,pz:gz,setup(){const m=actor('m','minh',gx-2.2,gz+2.2,Math.PI);m.face=Math.PI/2;const l=actor('l','linh',gx+11,gz+2.6,-Math.PI/2);walk(l,[[gx-.9,gz+2.3]],4.2);},
    who:[[2.9,'l','oscar']],acts:[[3.4,()=>{MOV.cast.l.face=-Math.PI/2;MOV.cast.l.pose='hug';MOV.cast.m.pose='hug';}]],
    cam:[{p:[gx-5,1.7,gz+6],l:[gx+2,1.4,gz+2]},{p:[gx-4.4,1.6,gz+5],l:[gx-1.4,1.4,gz+2.2]}],
    lines:[['linh','Anh Joseph!','Joseph!',3.1],['minh','Oscar? Tiệm của ba sao thế này? Ba đâu?','Oscar? What happened to Father\'s shop? Where is he?'],['linh','Đêm qua… người của Syndicate tới. Ba không chịu nộp tiền bảo kê…','Last night… the Syndicate came. Father refused to pay them…']]},
  /* flashback */
  {dur:4,tod:23.2,px:gx,pz:gz,flash:true,music:'tense',loc:[L('Đêm hôm trước','The night before'),L('Hồi tưởng','Flashback')],
    who:[[1,'b','jonathan']],setup(){const b=actor('b','ba',gx,gz+.9,0,{pose:'wrench'});},cam:[{p:[gx+3,1.3,gz+5],l:[gx,1.4,gz+.5]},{p:[gx+1.8,1.5,gz+3.8],l:[gx,1.5,gz+.8]}],
    lines:[['ba','Muộn rồi, tiệm đóng cửa.','It is late. The shop is closed.',1.8]]},
  {dur:6,tod:23.2,px:gx,pz:gz,flash:true,cut:true,
    setup(){actor('b','ba',gx,gz+.9,0,{pose:'wrench'});const L1=actor('lao','lao',gx+1,gz+10,Math.PI);walk(L1,[[gx+.2,gz+3.2]],1.3);const t1=actor('t1','thug',gx+2.6,gz+10.5,Math.PI);walk(t1,[[gx+1.8,gz+3.9]],1.3);const t2=actor('t2','thug',gx-1.4,gz+10.8,Math.PI);walk(t2,[[gx-1.3,gz+3.7]],1.3);},
    who:[[5.4,'lao','mike']],cam:[{p:[gx-.6,1.7,gz-1],l:[gx+.5,1.4,gz+6]},{p:[gx-.4,1.6,gz-.4],l:[gx+.3,1.5,gz+4.5]}],
    lines:[['lao','Ông Jonathan. Tháng này ông lại quên nộp tiền cho Ông Trùm.','Jonathan. You forgot to pay the Boss again this month.',5.6],['ba','Tiệm này tôi gầy dựng bằng hai bàn tay. Không đưa đồng nào cho tụi bây hết.','I built this shop with my own two hands. You get nothing from me.']]},
  {dur:7,tod:23.2,px:gx,pz:gz,flash:true,cut:true,
    setup(){actor('b','ba',gx,gz+.9,0,{pose:'wrench'});const L1=actor('lao','lao',gx+.2,gz+3.2,Math.PI);actor('t1','thug',gx+1.8,gz+3.9,Math.PI);actor('t2','thug',gx-1.3,gz+3.7,Math.PI);},
    acts:[[3.6,()=>{const t=MOV.cast.t1;t.path=[{x:gx+.5,z:gz+1.9}];t.v=3;}],[4.3,()=>{const t=MOV.cast.t1;t.H.side=1;t.H.punchT=.32;cinSfx('stamp');}],[4.45,()=>{const b=MOV.cast.b;b.H.hitT=.4;b.H.hitSide=1;b.pose=null;}],[4.9,()=>{MOV.cast.b.H.ko=1;}],
      [5.6,()=>{fireOn([[gx-3,0,gz-.2],[gx+2,0,gz-.2],[gx,0,gz-.1]],true);cinSfx('in');movMusic('fire');}]],
    cam:[{p:[gx+4.5,1.5,gz+4],l:[gx,1.3,gz+1.6]},{p:[gx+5.5,2.2,gz+6],l:[gx,1.5,gz+.5]}],
    lines:[['lao','Vậy thì để lửa nói chuyện với ông.','Then let the fire talk to you.',.8]],tail:1.6},
  {dur:5,tod:23.2,px:gx,pz:gz,flash:true,cut:true,setup(){const b=actor('b','ba',gx-.3,gz+1.9,0);b.H.ko=1;b.H.koK=1;fireOn([[gx-3,0,gz-.2],[gx+2,0,gz-.2],[gx,0,gz-.1]],true);const L1=actor('lao','lao',gx+.2,gz+3.2,0);walk(L1,[[gx+1,gz+11]],1.2);},
    cam:[{p:[gx-6,4,gz+9],l:[gx,2,gz]},{p:[gx-9,7,gz+14],l:[gx,3,gz]}],tail:.8},
  /* hospital */
  {dur:6,tod:20.5,inside:'hospital',px:bed+1,pz:R.z0+4,music:'sad',loc:[L('Bệnh viện Nexus','Nexus Hospital'),L('Phòng hồi sức','Recovery ward')],
    setup(){const b=actor('b','ba',bed,R.z0+2.15,0,{inside:true,y:.66});b.H.ko=1;b.H.koK=1;const m=actor('m','minh',bed+.95,R.z0+1.5,-Math.PI/2,{inside:true,pose:'reach'});const l=actor('l','linh',bed-.2,R.z0+3.3,Math.PI,{inside:true,pose:'cry'});},
    cam:[{p:[bed+3.4,1.9,R.z0+5],l:[bed,.9,R.z0+1.2]},{p:[bed+2.4,1.6,R.z0+3.6],l:[bed+.2,1,R.z0+1.4]}],
    lines:[['linh','Bác sĩ nói ba bị chấn thương đầu. Chưa biết khi nào mới tỉnh…','The doctor says Father has a head injury. They do not know when he will wake up…',1],['minh','Ba ơi… con về rồi đây.','Father… I am home.']]},
  {dur:6,tod:20.5,inside:'hospital',px:bed+1,pz:R.z0+4,cut:true,
    setup(){const b=actor('b','ba',bed,R.z0+2.15,0,{inside:true,y:.66});b.H.ko=1;b.H.koK=1;const m=actor('m','minh',bed+.95,R.z0+1.5,-Math.PI/2,{inside:true});const l=actor('l','linh',bed-.2,R.z0+3.3,Math.PI,{inside:true});
      m.face=Math.PI*.75;},
    cam:[{p:[bed+.2,1.55,R.z0+3.2],l:[bed+.95,1.55,R.z0+1.5]},{p:[bed+.35,1.6,R.z0+2.9],l:[bed+.95,1.6,R.z0+1.5]}],
    lines:[['minh','Ai làm chuyện này?','Who did this?',.6],['linh','Lantern Mike ở Phố Cổ. Nhưng hắn chỉ là chó săn. Cả năm khu phố đều nộp tiền cho Ông Trùm Vương.','Lantern Mike from the Old Quarter. But he is just a dog on a leash. All five districts pay Boss Vương.'],
      ['minh','Vậy anh sẽ lấy lại từng khu một. Bắt đầu từ Lantern Mike.','Then I will take them back one by one. Starting with Lantern Mike.']]},
  /* the Syndicate on the tower roof */
  {dur:3,tod:19.4,inside:'tower',px:TW.cx,pz:TW.cz+4,music:'tense',loc:[L('Cùng lúc đó · Tháp Syndicate','Meanwhile · Syndicate Tower'),L('Sân thượng','The roof')],
    setup(){filmGang(false);},cam:[{p:[TW.cx+14,9,TW.cz+12],l:[TW.cx,1.5,TW.cz-8]},{p:[TW.cx+9,6,TW.cz+6],l:[TW.cx,1.5,TW.cz-8]}],tail:.3},
  ...['mike','henry','rio','michael','han'].map((id,i)=>{const hx=TW.cx-8+i*4;return{dur:6,tod:19.4,inside:'tower',px:TW.cx,pz:TW.cz+4,cut:i>0,setup(){filmGang(false);},who:[[.5,'h'+i,id]],
    cam:[{p:[hx-.2,1.9,TW.cz-8.4],l:[hx+1.3,1.75,TW.cz-4]},{p:[hx-.1,1.85,TW.cz-7.2],l:[hx+1.1,1.8,TW.cz-4]}],tail:.4};}),
  {dur:6,tod:19.4,inside:'tower',px:TW.cx,pz:TW.cz+4,cut:true,setup(){filmGang(false);},who:[[.7,'v','vuong']],
    cam:[{p:[TW.cx+2.6,2.2,TW.cz-2.4],l:[TW.cx,2.1,TW.cz-12]},{p:[TW.cx+1.6,2.1,TW.cz-6.8],l:[TW.cx,2.2,TW.cz-12]}],
    lines:[['vuong','Đêm qua tiệm của lão Jonathan đã thành tro. Kẻ nào không nộp tiền, kết cục cũng như thế.','Last night Jonathan\'s shop burned to ash. Anyone who does not pay ends up the same way.',3.4],
      ['vuong','Nghe nói thằng con trai của lão vừa về thành phố.','I hear his son just came back to town.'],
      ['lao','Để tôi lo nó, thưa Ông Trùm.','Leave him to me, Boss.',.4,'h0'],
      ['vuong','Không. Năm đứa bây giữ chặt khu của mình. Nó bước vào khu nào, khu đó xử nó.','No. All five of you hold your districts. Whatever district he walks into, that district finishes him.',.4]]},
  {dur:5,tod:19.4,inside:'tower',px:TW.cx,pz:TW.cz+4,cut:true,setup(){filmGang(true);},
    cam:[{p:[TW.cx+1.5,3.6,TW.cz-16.5],l:[TW.cx,1.4,TW.cz-3]},{p:[TW.cx+.8,4.6,TW.cz-18.5],l:[TW.cx,1.3,TW.cz-3]}],
    lines:[['gang','Vâng, thưa Ông Trùm!','Yes, Boss!',.8],['vuong','Đi đi.','Go.',.5]],tail:1.2},
  /* uncle Tư */
  {dur:6,tod:21,px:HD.x,pz:HD.z+4,music:'tense',
    setup(){const c=newCar('muscle',HD.x+5,HD.z+5.5,Math.PI/2,'movie','#2b2b2b');MOV.cars.push(c);const t=actor('t','tu',HD.x+4.6,HD.z+3.7,-Math.PI*.8,{pose:'cross'});const m=actor('m','minh',HD.x,HD.z+.4,0);walk(m,[[HD.x+2.6,HD.z+2.6]],1.4);},
    who:[[1.2,'t','philip']],acts:[[2.4,()=>{MOV.cast.m.face=Math.atan2(2,1.1);}]],
    cam:[{p:[HD.x-2,1.6,HD.z+8],l:[HD.x+3.5,1.4,HD.z+3]},{p:[HD.x+.5,1.6,HD.z+7.2],l:[HD.x+3.6,1.5,HD.z+3.2]}],
    lines:[['tu','Thằng Joseph đó hả? Lớn quá rồi.','Is that you, Joseph? Look how you have grown.',2.6],['minh','Chú Philip.','Uncle Philip.'],
      ['tu','Ba con với chú là anh em ba chục năm. Muốn đụng Syndicate thì tay không không được đâu con.','Your dad and I have been brothers for thirty years. You cannot take on the Syndicate empty-handed.'],
      ['tu','Ghé tiệm Súng Tầm Xa. Chú lấy giá anh em cho con.','Come by Long Range Guns. I will give you the family price.'],['minh','Cảm ơn chú.','Thank you, Uncle.']]},
  {dur:7,tod:21,px:gx,pz:gz,music:'title',camT:8,cam:[{p:[gx+6,3,gz+10],l:[gx,3,gz]},{p:[gx+30,40,gz+70],l:[gx,10,gz]}],linear:true,
    card:{kick:L('Nexus City · Story mode','Nexus City · Story mode'),title:L('Món nợ của Cha','A Debt to My Father'),sub:L('Lấy lại năm khu phố. Đưa Ông Trùm Vương ra trả giá.','Take back five districts. Make Boss Vương pay.'),c:'#ffd166',c2:'#ff5fa2',at:.4,snd:'boss'},tail:0}];}
function filmGun(a){const m=new T.Mesh(gunGeo('pistol'),GUNM);a.H.elR.add(m);return a;}
function filmTwist(){const cx=TW.cx,cz=TW.cz,set=dead=>{filmLight(cx,5,cz-4,'#ffd9a8',2.2,34);filmLight(cx-6,3,cz+2,'#9fc3ff',1.2,22);filmLight(cx+5,3,cz-2,'#ff7a5a',1.3,22);
    const v=actor('v','vuong',cx,cz-6,0,{inside:true,scale:1.18,pose:dead?'dead':'kneel',y:dead?.22:-.46});const m=filmGun(actor('m','minh',cx+.5,cz+1.5,Math.PI,{inside:true,pose:'aim'}));return{v,m};};
  return[
  {dur:8,tod:19.4,inside:'tower',px:cx,pz:cz+4,music:'tense',setup(){set(false);},
    cam:[{p:[cx+3.2,1.4,cz-2.4],l:[cx,1,cz-6]},{p:[cx+2.2,1.25,cz-3.5],l:[cx,1,cz-6]}],
    lines:[['vuong','Khoan… khoan đã. Mày tưởng giết tao là xong à?','Wait… wait. You think killing me ends this?',1,'v'],['minh','Ông đốt tiệm của ba tôi.','You burned my father\'s shop.',.4,'m'],
      ['vuong','Tao chỉ làm theo lệnh thôi, thằng nhóc. Mày chưa từng hỏi ai trả tiền cho tao…','I only followed orders, kid. You never once asked who was paying me…',.4,'v']]},
  {dur:7,tod:19.4,inside:'tower',px:cx,pz:cz+4,cut:true,setup(){set(false);const t=filmGun(actor('t','tu',cx-8,cz+9,Math.PI*.8,{inside:true,pose:'aim'}));walk(t,[[cx-3.5,cz+2]],1.7);},
    who:[[1.6,'t','philip2']],acts:[[5,()=>{const t=MOV.cast.t,v=MOV.cast.v;t.face=Math.atan2(v.x-t.x,v.z-t.z);}],[5.9,()=>{sfx('pistol');const v=MOV.cast.v;v.pose='dead';v.y=.22;}]],
    cam:[{p:[cx-.6,1.7,cz-4.2],l:[cx-5,1.4,cz+6]},{p:[cx-1.4,1.6,cz-3],l:[cx-3.8,1.4,cz+2.4]}],
    lines:[['tu','Nói nhiều quá đó, Vương.','You always did talk too much, Vương.',4.2,'t']]},
  {dur:12,tod:19.4,inside:'tower',px:cx,pz:cz+4,cut:true,music:'tense',setup(){const a=set(true);const t=filmGun(actor('t','tu',cx-3.5,cz+2,0,{inside:true,pose:'aim'}));t.h=Math.atan2(a.m.x-t.x,a.m.z-t.z);a.m.h=Math.atan2(t.x-a.m.x,t.z-a.m.z);},
    cam:[{p:[cx+2.6,1.7,cz+4.6],l:[cx-3.5,1.6,cz+2]},{p:[cx+1.8,1.65,cz+3.7],l:[cx-3.5,1.7,cz+2]}],
    lines:[['minh','Chú Philip…?','Uncle Philip…?',.6,'m'],['tu','Syndicate chưa bao giờ là của Vương. Hắn chỉ là con rối. Người cầm dây là chú.','The Syndicate was never Vương\'s. He was a puppet. I held the strings.',.4,'t'],
      ['tu','Ba con không chịu bán garage. Nên chú cho đốt nó.','Your father would not sell me the garage. So I had it burned.',.3,'t'],['minh','Ba coi chú như anh ruột!','Father treated you like a brother!',.3,'m'],
      ['tu','Cuộc gọi xin lỗi hôm trước? Là mồi để dụ con lên đây. Người đâu, giết nó!','That apology call? Bait, to bring you up here. Men, kill him!',.3,'t']],
    card:{kick:L('Bước ngoặt','Plot twist'),title:L('Chú Philip là kẻ chủ mưu','Uncle Philip was behind it all'),sub:L('Hạ Chú Philip để chấm dứt Syndicate','Take down Uncle Philip to end the Syndicate'),c:'#ff3b47',c2:'#ffd166',at:10.5,snd:'boss'},tail:2.2}];}
function filmLight(x,y,z,col,int,dist){const l=new T.PointLight(col,int,dist||30,1.4);l.position.set(x,y,z);scene.add(l);(MOV.lights||(MOV.lights=[])).push(l);return l;}
function filmGang(salute){filmLight(TW.cx,5,TW.cz-8,'#ffd9a8',2.2,34);filmLight(TW.cx-6,3,TW.cz-2,'#9fc3ff',1.2,22);filmLight(TW.cx+6,3,TW.cz-2,'#ff9a6a',1.2,22);const v=actor('v','vuong',TW.cx,TW.cz-12,0,{inside:true,scale:1.18});v.pose='cross';
  for(let i=0;i<5;i++){const a=actor('h'+i,'gang',TW.cx-8+i*4,TW.cz-4,Math.PI,{inside:true,scale:1.08,look:ST_BODY[i]});if(salute)a.pose='salute';}}
function filmEnding(){const{G,HD,R,B,bed}=filmAnchors();const gx=G.x,gz=G.z-1.25,bx=road(N-1)+1.8;return[
  {black:true,dur:3,tod:9,px:gx,pz:gz,music:'hope',cam:[{p:[0,300,0],l:[0,0,1]}],card:{kick:'',title:L('Sáng hôm sau','The next morning'),c:'#ffd166',c2:'#ffffff',at:.3},tail:0},
  {dur:7,tod:9,inside:'hospital',px:bed+1,pz:R.z0+4,loc:[L('Bệnh viện Nexus','Nexus Hospital'),''],
    setup(){const b=actor('b','ba',bed,R.z0+1.75,0,{inside:true,y:.86,pose:'recline'});const l=actor('l','linh',bed-.9,R.z0+1.6,Math.PI/2,{inside:true});const m=actor('m','minh',R.x0+11,R.z1-2,Math.PI,{inside:true});walk(m,[[bed+1,R.z0+2.6]],1.3);},
    acts:[[4.5,()=>{MOV.cast.m.face=-Math.PI*.8;}]],
    cam:[{p:[bed+3,1.7,R.z0+5.5],l:[bed+.5,1.1,R.z0+1.6]},{p:[bed+2.2,1.5,R.z0+4.4],l:[bed+.3,1.1,R.z0+1.6]}],
    lines:[['ba','Joseph… con về rồi.','Joseph… you came home.',4.8],['minh','Con về rồi, ba.','I am home, Father.']]},
  {dur:6,tod:9,inside:'hospital',px:bed+1,pz:R.z0+4,cut:true,
    setup(){actor('b','ba',bed,R.z0+1.75,0,{inside:true,y:.86,pose:'recline'});actor('l','linh',bed-.9,R.z0+1.6,Math.PI/2,{inside:true,pose:'hug'});const m=actor('m','minh',bed+1,R.z0+2.6,-Math.PI*.8,{inside:true});},
    cam:[{p:[bed+.6,1.35,R.z0+3.4],l:[bed,1.2,R.z0+1.2]},{p:[bed+.5,1.3,R.z0+3.1],l:[bed,1.2,R.z0+1.2]}],
    lines:[['ba','Ông Trùm nói đúng. Hồi trẻ ba từng chạy việc cho hắn. Ba bỏ đi để mở tiệm, để hai đứa được sống đàng hoàng.','The Boss told you the truth. When I was young I ran jobs for him. I walked away to open the shop, so you two could live clean.',.6],
      ['ba','Đó là món nợ ba chưa bao giờ trả xong.','That was the debt I never finished paying.'],['minh','Món nợ đó, con trả rồi.','That debt is paid now, Father.']]},
  {dur:9,tod:18.3,px:bx,pz:-20,music:'hope',loc:[L('Ba tháng sau','Three months later'),L('Đường ven biển','Coast road')],
    setup(){const c=newCar('legend',bx,-60,0,'movie','#e8b730');MOV.cars.push(c);MOV.drive=c;},
    tick(dt,t){const c=MOV.drive;if(!c)return;c.z=-60+t*14;P.x=c.x;P.z=c.z;c.x=bx;c.h=0;syncCar(c);if(c.wheels)for(const w of c.wheels)w.rotation.x+=dt*14/.37;},
    cam:[{p:[bx+7,1.2,-62],l:[bx,1,-52]},{p:[bx+9,3,-48],l:[bx,1,-58+9*14]}],
    lines:[['linh','Ba tháng sau, Garage ông Jonathan mở cửa lại. Lần này không ai dám tới thu tiền nữa.','Three months later, Jonathan\'s Garage opened again. This time, nobody came to collect.',1.6],
      ['ba','Chạy chậm thôi con. Xe này chỉ có một chiếc trên đời.','Easy, son. There is only one of these in the world.'],['minh','Con biết mà, ba.','I know, Father.']]},
  {dur:12,tod:18.6,px:bx,pz:40,cam:[{p:[bx+30,25,40],l:[bx,0,60]},{p:[bx+60,60,10],l:[bx,0,90]}],linear:true,
    setup(){const c=newCar('legend',bx,40,0,'movie','#e8b730');MOV.cars.push(c);MOV.drive=c;MOV.el.querySelector('.mv-stage').insertAdjacentHTML('beforeend',`<div class="mv-roll"><h3>${L('Món nợ của Cha','A Debt to My Father')}</h3>${L('Một câu chuyện ở Nexus City','A Nexus City story')}<em>${L('Nhân vật','Cast')}</em>Joseph · Oscar · ${L('Ông Jonathan','Jonathan')}<em>${L('Phản diện','Villains')}</em>${ST_TOWNS.map(t=>t[1]).join(' · ')} · ${L('Ông Trùm Vương','Boss Vương')} · ${L('Chú Philip','Uncle Philip')}<em>${L('Làm bởi','Made by')}</em>The Nexus · TheArena<em>${L('Cảm ơn bạn đã chơi','Thank you for playing')}</em></div>`);},
    tick(dt,t){const c=MOV.drive;if(c){c.z=40+t*14;syncCar(c);P.x=c.x;P.z=c.z;}const r=MOV.el.querySelector('.mv-roll');if(r)r.style.transform=`translateX(-50%) translateY(${-t*95}px)`;},tail:0}];}
/* story beats in play: phone calls between chapters */
function stCall(k){if(k===1)phoneCall('linh',[['linh','Anh ơi! Bác sĩ nói tim ba đập đều hơn rồi.','Joseph! The doctor says Father\'s heartbeat is steadier.'],['minh','Tốt. Còn bốn thằng nữa.','Good. Four more to go.'],['linh','Anh cẩn thận. Shark Henry ở Cảng Bắc ác hơn nhiều.','Be careful. Shark Henry up at North Harbor is much worse.']]);
  else if(k===2)phoneCall('tu',[['tu','Con làm Syndicate loạn hết rồi đó Joseph.','You have the whole Syndicate rattled, Joseph.'],['tu','Cloud Rio ở Đồi Mây đang săn con. Đừng để hắn áp sát.','Cloud Rio up in Cloud Hills is hunting you. Do not let him get close.'],['minh','Sao chú biết rõ vậy?','How do you know all this?'],['tu','…Chú quen nhiều người. Thôi, đi đi.','…I know people. Go on.']]);
  else if(k===3)phoneCall('linh',[['linh','Anh… ba mấp máy môi. Hình như ba gọi tên anh.','Joseph… Father\'s lips moved. I think he said your name.'],['minh','Nói với ba là anh sắp về.','Tell him I am coming home soon.']]);
  else if(k===4){phoneCall('linh',[['linh','Anh! Em thấy Chú Philip ngồi với người của Ông Trùm ở bến cảng. Chú đưa họ một phong bì.','Joseph! I saw Uncle Philip at the docks with the Boss\'s men. He handed them an envelope.'],['minh','…Chú Philip?','…Uncle Philip?']]);
    phoneCall('tu',[['tu','Joseph… chú xin lỗi. Năm đó chú nợ Ông Trùm. Chính chú chỉ chỗ tiệm của ba con.','Joseph… I am sorry. I owed the Boss. I was the one who told them where your father\'s shop was.'],['minh','Ba coi chú như anh ruột.','Father treated you like a brother.'],
      ['tu','Desert Han biết con tới. Đi đường phía nam. Đó là điều cuối cùng chú làm được cho con.','Desert Han knows you are coming. Take the south road. That is the last thing I can do for you.']]);}
  else if(k===5)phoneCall('linh',[['linh','Anh ơi… ba tỉnh rồi! Ba muốn nói chuyện với anh.','Joseph… Father is awake! He wants to talk to you.'],['ba','Joseph… đừng để thù hận nuốt mất con. Về với ba.','Joseph… do not let hatred swallow you. Come home.'],['minh','Con sẽ về, ba. Sau khi chuyện này kết thúc.','I will, Father. As soon as this is over.']]);}

/* ======== MULTIPLAYER: one shared city for everyone on the site (Firebase Realtime Database).
   Each player writes a small state record ~5 times a second to /mp/players/{uid}; everyone else's are drawn as
   ghosts (walking people or their car) with a name tag. NPCs, traffic and police stay local to each player. ======== */
const MP={off:0,on:opt.mode==='multi'&&!!(opt.mp&&opt.mp.db),db:opt.mp&&opt.mp.db,uid:opt.mp&&opt.mp.uid,name:(opt.mp&&opt.mp.name)||'Player',others:{},t:0,n:0,el:null,ref:null,list:null,last:''};
function lookFor(k,o,cap){const b=Object.assign({},CHARS[k]||CHARS.minh),of=OUTFITS[o]||{};for(const q of['shirt','pants','shoes','sleeve','longSleeve','skirt'])if(of[q]!==undefined)b[q]=of[q];if(of.shirt!==undefined){b.jacket=null;if(of.longSleeve===undefined)b.longSleeve=false;}b.cap=cap?'#1d1d1d':null;return b;}
function mpTag(name){const cv=document.createElement('canvas');cv.width=512;cv.height=112;const g=cv.getContext('2d');g.font='800 54px Inter,system-ui,sans-serif';const w=Math.min(500,g.measureText(name).width+56);
  g.fillStyle='rgba(10,12,20,.72)';const x=(512-w)/2;g.beginPath();g.moveTo(x+28,14);g.arcTo(x+w,14,x+w,98,28);g.arcTo(x+w,98,x,98,28);g.arcTo(x,98,x,14,28);g.arcTo(x,14,x+w,14,28);g.fill();
  g.fillStyle='#c1f354';g.textAlign='center';g.textBaseline='middle';g.fillText(name,256,58);const tx=new T.CanvasTexture(cv);tx.encoding=T.sRGBEncoding;
  const s=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:false,transparent:true}));s.scale.set(2.6,.57,1);s.renderOrder=5;scene.add(s);return s;}
function mpDrop(id){const o=MP.others[id];if(!o)return;mpEntsClear(o);scene.remove(o.H.root);if(o.tag){scene.remove(o.tag);o.tag.material.map.dispose();o.tag.material.dispose();}if(o.car){o.car.g.visible=false;(carPool[o.ct]=carPool[o.ct]||[]).push(o.car);}delete MP.others[id];}

/* smooth network motion: keep the last few snapshots of each remote thing and draw it a little in the past, interpolating
   between two real snapshots (or extrapolating briefly if one is late) so 20 updates a second look like 60+ fps motion */
function snapPush(o,x,y,z,h){const t=performance.now(),b=o.sb||(o.sb=[]);const l=b[b.length-1];if(l&&t-l[0]<4){l[1]=x;l[2]=y;l[3]=z;l[4]=h;return;}b.push([t,x,y,z,h]);if(b.length>40)b.shift();}
function snapAt(o,delay){const b=o.sb;if(!b||!b.length)return null;const rt=performance.now()-delay;if(rt<=b[0][0])return b[0];
  for(let i=b.length-1;i>0;i--){const a=b[i-1],c=b[i];if(rt>=a[0]){if(rt<=c[0]){const k=(rt-a[0])/Math.max(1,c[0]-a[0]);return[rt,a[1]+(c[1]-a[1])*k,a[2]+(c[2]-a[2])*k,a[3]+(c[3]-a[3])*k,lerpA(a[4],c[4],k)];}break;}}
  const c=b[b.length-1],a=b.length>1?b[b.length-2]:c,gap=Math.max(1,c[0]-a[0]),k=Math.min(250,rt-c[0])/gap;if(gap>600)return c;return[rt,c[1]+(c[1]-a[1])*k,c[2]+(c[2]-a[2])*k,c[3]+(c[3]-a[3])*k,lerpA(c[4],c[4]+angD(c[4],a[4]),k)];}
function mpSet(id,d){if(!d||id===MP.uid)return;let o=MP.others[id];
  if(!o){o=MP.others[id]={d,x:d.x,z:d.z,y:d.y||0,h:d.h||0,spd:0,H:makeHuman(lookFor(d.k,d.o,d.cap)),tag:mpTag(String(d.n||'Player').slice(0,18)),car:null,ct:'',name:d.n};resetHuman(o.H);}
  else{if(d.n!==o.name){scene.remove(o.tag);o.tag=mpTag(String(d.n||'Player').slice(0,18));o.name=d.n;}if(d.k!==o.d.k||d.o!==o.d.o||d.cap!==o.d.cap){scene.remove(o.H.root);o.H=makeHuman(lookFor(d.k,d.o,d.cap));resetHuman(o.H);}o.d=d;}
  snapPush(o,d.x,d.y||0,d.z,d.h||0);if(d.p&&o.H)o.H.punchT=.32;}
function mpStart(){if(!MP.on)return;try{MP.ref=MP.db.ref('mp/players/'+MP.uid);MP.ref.onDisconnect().remove();MP.list=MP.db.ref('mp/players');
    MP.db.ref('.info/serverTimeOffset').on('value',s=>{MP.off=MPOFF=s.val()||0;});MP.list.on('child_added',s=>mpSet(s.key,s.val()));MP.list.on('child_changed',s=>mpSet(s.key,s.val()));MP.list.on('child_removed',s=>mpDrop(s.key));}catch(e){console.warn('mp',e);MP.on=false;return;}
  MP.el=document.createElement('div');MP.el.className='nc-mp';MP.el.style.cssText='position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:30;background:rgba(10,12,20,.72);color:#c1f354;font:800 13px Inter,system-ui,sans-serif;padding:6px 14px;border-radius:999px;border:1px solid rgba(193,243,84,.4);pointer-events:none';
  root.appendChild(MP.el);window.addEventListener('beforeunload',mpStop);}
function mpStop(){if(!MP.ref)return;try{MP.ref.remove();}catch(_){}}
let mpPunch=0;
/* the shared world: every player simulates the traffic and people around them and sends them along with their own state;
   everyone else draws those cars and people as ghosts, so two players standing together see the same street */
function mpWorld(){const cs=[],ps=[];if(MPGUEST.on)return{c:cs,p:ps,q:MP.wq=(MP.wq||0)+1};
  /* nearest first, so the cars right next to you always make it into the list even when the expressway is busy */
  const cc=[],pc=[];for(const c of cars){if(c.kind!=='traffic'&&c.kind!=='police'&&c.kind!=='acc'||c===P.car)continue;const d=hyp(c.x-P.x,c.z-P.z);if(d>Q.cull)continue;if(!c.mpid)c.mpid=MPID++;cc.push([d,c]);}
  cc.sort((a,b)=>a[0]-b[0]);for(let i=0;i<cc.length&&i<56;i++){const c=cc[i][1];cs.push([c.mpid,c.type,c.color||'#888888',Math.round(c.x*10)/10,Math.round(c.z*10)/10,Math.round(c.h*100)/100,Math.round(Math.abs(c.vf||0)*10)/10,c.kind==='police'?1:0,Math.round((c.y||0)*10)/10]);}
  for(const n of npcs){if(n.kind!=='ped'||!n.ls||n.mission)continue;const d=hyp(n.x-P.x,n.z-P.z);if(d>Q.cull)continue;pc.push([d,n]);}
  pc.sort((a,b)=>a[0]-b[0]);for(let i=0;i<pc.length&&i<40;i++){const n=pc[i][1];ps.push([n.mpid,n.ls,Math.round(n.x*10)/10,Math.round(n.z*10)/10,Math.round(n.h*100)/100,Math.round((n.spd||0)*10)/10,n.state==='down'?1:0]);}
  return{c:cs,p:ps,q:MP.wq=(MP.wq||0)+1};}
function mpGhostDel(H){scene.remove(H.root);H.root.traverse(q=>{if(q.geometry&&q.material===HUMAT)q.geometry.dispose();});}
function mpEntsClear(o){if(!o.ents)return;for(const k in o.ents){const e=o.ents[k];if(e.car){e.car.g.visible=false;(carPool[e.ct]=carPool[e.ct]||[]).push(e.car);}if(e.H)mpGhostDel(e.H);}o.ents={};}
function mpEnts(o,dt){const w=o.d.w;if(!o.ents)o.ents={};const seen={};if(!w)return;const k=1-Math.exp(-8*dt);const inside=!!P.inside;const fresh=w.q!==o.wq;o.wq=w.q;
  for(const a of w.c||[]){const key='c'+a[0];seen[key]=1;let e=o.ents[key];if(!e){e=o.ents[key]={car:makeCar(a[1],a[2]),ct:a[1],x:a[3],z:a[4],h:a[5]};}
    if(fresh)snapPush(e,a[3],a[8]||0,a[4],a[5]);{const sn=snapAt(e,90);if(sn){e.x=sn[1];e.y=sn[2];e.z=sn[3];e.h=sn[4];}}const far=hyp(e.x-P.x,e.z-P.z);e.car.g.visible=!inside&&far<Q.cull+20;if(e.car.g.visible)syncCar({x:e.x,z:e.z,h:e.h,y:e.y,mesh:e.car.g});
    // a ghost car still pushes you out of the way
    if(!P.car&&!P.ride&&!inside&&far<3){const dx=P.x-e.x,dz=P.z-e.z,l=Math.max(.01,Math.hypot(dx,dz));P.x+=dx/l*(3-far)*.5;P.z+=dz/l*(3-far)*.5;}}
  for(const a of w.p||[]){const key='p'+a[0];seen[key]=1;let e=o.ents[key];if(!e){e=o.ents[key]={H:makeHuman(seedLook(a[1])),x:a[2],z:a[3],h:a[4],spd:0};resetHuman(e.H);}
    if(fresh)snapPush(e,a[2],0,a[3],a[4]);{const sn=snapAt(e,90);if(sn){e.x=sn[1];e.z=sn[3];e.h=sn[4];}}e.spd+=(a[5]-e.spd)*k;const vis=!inside&&hyp(e.x-P.x,e.z-P.z)<Q.cull;e.H.root.visible=vis;
    if(vis){e.H.root.position.set(e.x,groundY(e.x,e.z)+(a[6]?.15:0),e.z);e.H.root.rotation.y=e.h;e.H.root.rotation.x=a[6]?-Math.PI/2:0;if(!a[6])animHuman(e.H,dt,e.spd,time);}}
  for(const key in o.ents)if(!seen[key]){const e=o.ents[key];if(e.car){e.car.g.visible=false;(carPool[e.ct]=carPool[e.ct]||[]).push(e.car);}if(e.H)mpGhostDel(e.H);delete o.ents[key];}}
/* ride along: walk up to a friend who is driving and press F (or E) to sit in their car; the car stays theirs */
function mpRideNear(){if(!MP.on||P.car||P.inside||P.ride)return null;let b=null,bd=4.5;for(const id in MP.others){const o=MP.others[id];if(!o.d.c||o.d.i||o.d.r)continue;const d=hyp(o.x-P.x,o.z-P.z);if(d<bd){bd=d;b=id;}}return b;}
function mpRideOpt(){if(P.ride){const o=MP.others[P.ride];return{k:'F',txt:L('Xuống xe của ','Get out of ')+(o?o.d.n:'')+L('',"'s car"),fn:mpRideOff};}
  const id=mpRideNear();if(!id)return null;const o=MP.others[id];return{k:'F',txt:L('Đi nhờ xe của ','Ride with ')+o.d.n+(Math.abs(o.d.s||0)>3?L(' (bảo bạn dừng lại)',' (ask them to stop)'):''),fn:()=>mpRideOn(id)};}
function mpRideOn(id){const o=MP.others[id];if(!o||!o.d.c)return;if(Math.abs(o.d.s||0)>6){showPrompt(L('Xe đang chạy nhanh quá, bảo bạn dừng lại đã','The car is moving too fast, ask them to stop first'),2);return;}
  P.ride=id;P.H.root.visible=false;if(typeof aimOff==='function')aimOff();showPrompt(L('Bạn đang đi nhờ xe của ','You are riding with ')+o.d.n+L(' · F để xuống',' · F to get out'),2.4);}
function mpRideOff(){const o=MP.others[P.ride];P.ride=null;P.H.root.visible=true;if(o){const s=Math.sin(o.h),c=Math.cos(o.h);P.x=o.x+c*2.3;P.z=o.z-s*2.3;const r=resolve(P.x,P.z,.4);if(r){P.x+=r[0];P.z+=r[1];}P.H.root.position.set(P.x,groundY(P.x,P.z),P.z);}P.y=0;}
function mpTick(dt){if(!MP.on||!MP.ref)return;MP.t-=dt;const now=Date.now()+MP.off;
  /* when two players are close, only one of them runs the street (the one whose id sorts first); the other hides its own
     traffic and people and shows the host's instead, so both see one city rather than two overlapping ones */
  let host=null;if(!P.inside)for(const id in MP.others){const o=MP.others[id];if(id<MP.uid&&!o.d.i&&!o.d.g&&hyp(o.x-P.x,o.z-P.z)<Q.cull*.8&&!(o.d.t&&now-o.d.t>45000)){host=o;break;}}
  const was=MPGUEST.on;MPGUEST.on=!!host;
  if(MPGUEST.on){if(!was&&ACC.on)accClear();for(const c of cars.slice())if(c.kind==='traffic'&&c!==P.car&&!c.mission)removeCar(c);for(const n of npcs.slice())if(n.kind==='ped'&&!n.mission&&n.state!=='fight')removeNPC(n);}
  else if(was){for(let k=0;k<Math.min(8,Q.traffic);k++)spawnTraffic(true);for(let k=0;k<Math.min(10,Q.peds);k++)spawnPed();}
  if(MP.t<=0){MP.t=Math.max(-.02,MP.t)+1/45;const c=P.car,src=c||P,tn=performance.now(),el=Math.max(.004,(tn-(MP.lt||tn-40))/1000);MP.lt=tn;MP.wt=(MP.wt||0)-el;MP.st=(MP.st||0)-el;const d={x:Math.round(src.x*100)/100,z:Math.round(src.z*100)/100,y:Math.round((c?(c.y||0):P.y)*100)/100,h:Math.round((c?c.h:P.h)*100)/100,
      s:Math.round((c?Math.abs(c.vf||0):Math.min(9,hyp(P.x-(MP.lx??P.x),P.z-(MP.lz??P.z))/el))*10)/10,c:c?c.type:0,cc:c?(c.color||'#888888'):0,i:P.inside||0,r:P.ride||0,g:MPGUEST.on?1:0,p:mpPunch>0?1:0,t:firebase.database.ServerValue.TIMESTAMP};
    /* pose up to 45 Hz (once per frame); traffic/people ghosts stay 25 Hz, name/look/houses every 0.5 s */
    if(!MP.sent||MP.st<=0){MP.st=.5;d.n=MP.name;d.k=save.char||'joseph';d.o=save.outfit||'base';d.cap=save.cap?1:0;d.hs=save.houses.join(',');}if(!MP.sent||MP.wt<=0){MP.wt=.04;d.w=mpWorld();}
    MP.lx=P.x;MP.lz=P.z;mpPunch=0;(MP.sent?MP.ref.update(d):MP.ref.set(d)).then(()=>{MP.err=0;MP.sent=1;}).catch(e=>{MP.err=1;MP.sent=0;if(!MP.errShown){MP.errShown=1;console.warn('mp write',e);showPrompt(L('Không gửi được vị trí lên máy chủ multiplayer','Could not send your position to the multiplayer server'),3);}});}
  let n=1;for(const id in MP.others){const o=MP.others[id],d=o.d;if(d.t&&now-d.t>45000){mpDrop(id);continue;}n++;
    const k=1-Math.exp(-10*dt),sn=snapAt(o,60);if(sn){o.x=sn[1];o.y=sn[2];o.z=sn[3];o.h=sn[4];}else{o.x+=(d.x-o.x)*k;o.z+=(d.z-o.z)*k;o.y+=((d.y||0)-o.y)*k;o.h=lerpA(o.h,d.h||0,k);}
    const vis=(d.i||null)===(P.inside||null);
    if(d.c){if(!o.car||o.ct!==d.c){if(o.car){o.car.g.visible=false;(carPool[o.ct]=carPool[o.ct]||[]).push(o.car);}o.car=makeCar(d.c,d.cc||'#888888');o.ct=d.c;}
      o.car.g.visible=vis;syncCar({x:o.x,z:o.z,h:o.h,y:o.y,mesh:o.car.g});o.H.root.visible=false;o.tag.position.set(o.x,heightAt(o.x,o.z)+3,o.z);}
    else if(d.r){if(o.car){o.car.g.visible=false;(carPool[o.ct]=carPool[o.ct]||[]).push(o.car);o.car=null;o.ct='';}o.H.root.visible=false;o.tag.position.set(o.x+.6,heightAt(o.x,o.z)+3.4,o.z);}
    else{if(o.car){o.car.g.visible=false;(carPool[o.ct]=carPool[o.ct]||[]).push(o.car);o.car=null;o.ct='';}
      o.H.root.visible=vis;o.H.root.position.set(o.x,(d.i?0:groundY(o.x,o.z))+o.y,o.z);o.H.root.rotation.y=o.h;o.spd+=((d.s||0)-o.spd)*k;animHuman(o.H,dt,o.spd,time);o.tag.position.set(o.x,o.H.root.position.y+2.35,o.z);}
    o.tag.visible=vis&&hyp(o.x-P.x,o.z-P.z)<160;mpEnts(o,dt);}
  // riding in a friend's car: stay in their seat until they stop driving or you press F
  if(P.ride){const o=MP.others[P.ride];if(!o||!o.d.c||o.d.i){mpRideOff();showPrompt(L('Bạn đã xuống xe','You got out of the car'),1.6);}else{P.x=o.x;P.z=o.z;P.y=0;P.h=o.h;P.H.root.visible=false;P.H.root.position.set(o.x,groundY(o.x,o.z),o.z);}}
  {let pax=[];for(const id in MP.others)if(MP.others[id].d.r===MP.uid)pax.push(MP.others[id].d.n);const s=pax.join(', ');if(s!==(MP.pax||'')){if(s&&s.length>(MP.pax||'').length)showPrompt(s+L(' đang đi cùng xe bạn',' is riding with you'),2.2);MP.pax=s;}}
  if(MP.el&&(MP.n!==n||MP.errN!==MP.err)){MP.n=n;MP.errN=MP.err;MP.el.textContent='🌐 '+L('Đang online: ','Online: ')+n+(MP.err?L(' · lỗi kết nối',' · connection error'):'');}}

// free mode: collect the one-time reward of a finished story
/* one-time gift for the site admin's own account only: $10,000,000 plus every car in the game and the Legend */
const isAdminEmail=em=>(window.NEXUS_ADMIN_EMAILS||[]).map(x=>String(x).toLowerCase()).includes(em);
function adminGift(){if(STORY||save.adminGift)return true;const u=window.NexusData&&window.NexusData.user,em=u&&u.email&&String(u.email).toLowerCase();if(!em)return false;if(!isAdminEmail(em))return true;
  save.adminGift=1;save.money+=10000000;for(const k of [...Object.keys(PREM),'legend'])if(!save.garage.some(o=>o.type===k))save.garage.push({type:k,color:PREM[k]?PREM[k].cols[0]:'#d4a017'});writeSave();
  setTimeout(()=>banner(L('Quà Admin','Admin gift'),L('+$10.000.000 và toàn bộ xe (kể cả Siêu xe Huyền Thoại) đã vào garage','+$10,000,000 and every car (Legend included) is now in your garage'),4),1500);return true;}
{let tries=0;const tk=()=>{if(adminGift()||++tries>40)return;setTimeout(tk,3000);};setTimeout(tk,2500);}
if(!STORY){let lg=null;try{lg=JSON.parse(localStorage.getItem('nexus-city2-legend')||'null');}catch(_){}
  if(lg&&lg.done&&!lg.claimed){lg.claimed=true;try{localStorage.setItem('nexus-city2-legend',JSON.stringify(lg));}catch(_){}
    if(!save.garage.some(o=>o.type==='legend')){save.money+=500000;save.garage.push({type:'legend',color:'#d4a017'});save.legend=true;writeSave();setTimeout(()=>banner(L('Phần thưởng phá đảo!','Story reward!'),L('+$500.000 và Siêu xe Huyền Thoại 500 km/h · xe ở garage nhà bạn','+$500,000 and the 500 km/h Legend supercar · it is in your home garage'),5),2500);}}}

function frame(now){raf=requestAnimationFrame(frame);const raw=(now-last)/1000||0;let dt=Math.max(0,Math.min(.05,raw));last=now;if(hitStop>0){hitStop-=dt;dt*=.12;}if(raw>0&&raw<1)adapt(raw);cinTick(dt);if(MOV.on)movTick(dt);else{if(!paused&&!mapOpen&&!shopOpen&&CIN.ts>.003)step(dt*CIN.ts);camUpdate(dt);}hudUpdate(dt);hdrTick(dt);if(MP.on){mpTick(dt);if(mapOpen){mapT-=dt;if(mapT<=0){mapT=.25;drawBigMap();}}}audioUpdate(dt);if(GRASS&&!P.inside)GRASS.update(P.car?P.car.x:P.x,P.car?P.car.z:P.z);PP.render();}
function resize(){const w=view.clientWidth||innerWidth,h=view.clientHeight||innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();const pr=renderer.getPixelRatio();PP.setSize(Math.round(w*pr),Math.round(h*pr));}
window.addEventListener('resize',()=>{if(!view.closest('[hidden]'))resize();});
camera.position.set(P.x,4,P.z+7);
if(STORY)setTimeout(stOpening,1100);
else if(tut.on)banner('Chào mừng tới Nexus City','Làm theo hướng dẫn ở góc trên bên trái, hoặc bấm Bỏ qua');
else banner('Nexus City','Bấm M để mở bản đồ và chọn nơi muốn tới. Cột xanh lá giữa trung tâm là ngân hàng.');
mpStart();

/* ---------- photo PBR surfaces (Poly Haven, CC0): asphalt, pavement, grass, sand, gravel and roof tiles get real colour and normal maps
   (plus roughness maps on Ultra). The textures stream in after the city is built and replace the drawn ones in place. ---------- */
const PBR={on:GFX!=='low'&&!MOBILE,set:{asphalt:'asphalt_02',walk:'concrete_pavement',grass:'leafy_grass',sand:'coast_sand_01',gravel:'gravel_floor_02',shingleRed:'clay_roof_tiles_02',shingleGrey:'grey_roof_tiles'},nor:{},rough:{}};
function pbrImg(u){return new Promise((res,rej)=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>res(im);im.onerror=rej;im.src=u;});}
async function pbrLoad(){if(!PBR.on)return;const base=n=>'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/'+n+'/'+n+'_';
  for(const k in PBR.set){const n=PBR.set[k],t=TX[k];if(!t)continue;
    try{const[d,nm,r]=await Promise.all([pbrImg(base(n)+'diff_1k.jpg'),pbrImg(base(n)+'nor_gl_1k.jpg'),GFX==='ultra'?pbrImg(base(n)+'rough_1k.jpg'):Promise.resolve(null)]);
      if(k!=='grass'){t.image=d;t.needsUpdate=true;}// grass keeps its own green colour and only takes the photo's bumps
      const mk=im=>{const x=new T.Texture(im);x.wrapS=x.wrapT=T.RepeatWrapping;x.repeat.copy(t.repeat);x.anisotropy=GFX==='ultra'?(MAXANISO||16):t.anisotropy;x.needsUpdate=true;return x;};
      PBR.nor[k]=mk(nm);if(r)PBR.rough[k]=mk(r);pbrApply();}catch(e){console.warn('pbr',k,e);}}
  setTimeout(pbrApply,8000);}
function pbrApply(){const by=new Map();for(const k in PBR.nor)by.set(TX[k],k);scene.traverse(o=>{if(!o.material)return;for(const m of(Array.isArray(o.material)?o.material:[o.material])){const k=m.map&&by.get(m.map);if(!k||m.normalMap||!m.isMeshStandardMaterial)continue;
    m.normalMap=PBR.nor[k];m.normalScale=new T.Vector2(k==='grass'||k==='sand'?.6:1,k==='grass'||k==='sand'?.6:1);if(PBR.rough[k]){m.roughnessMap=PBR.rough[k];m.roughness=Math.min(1,m.roughness+.05);}m.needsUpdate=true;}});}
/* ---------- moving water normals (Good and Ultra): small ripples that catch the sun and reflect the sky ---------- */
let WN=null;
if(GFX!=='low'&&!MOBILE){const S=256,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),im=g.createImageData(S,S),hgt=new Float32Array(S*S);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){let h=0;for(let k=1;k<=5;k++){const f=k*2*Math.PI/S;h+=Math.sin(x*f*k*.9+k*1.7)*Math.cos(y*f*(6-k)*.7+k)/k+Math.sin((x+y)*f*1.3*k+k*2.3)*.5/k;}hgt[y*S+x]=h;}
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const hx=hgt[y*S+(x+1)%S]-hgt[y*S+(x-1+S)%S],hy=hgt[((y+1)%S)*S+x]-hgt[((y-1+S)%S)*S+x];let nx=-hx*1.2,ny=-hy*1.2,nz=1;const l=Math.hypot(nx,ny,nz);const i=(y*S+x)*4;im.data[i]=(nx/l*.5+.5)*255;im.data[i+1]=(ny/l*.5+.5)*255;im.data[i+2]=(nz/l*.5+.5)*255;im.data[i+3]=255;}
  g.putImageData(im,0,0);WN=new T.CanvasTexture(c);WN.wrapS=WN.wrapT=T.RepeatWrapping;WN.repeat.set(60,60);
  water.material.normalMap=WN;water.material.normalScale=new T.Vector2(.55,.55);water.material.roughness=.06;water.material.metalness=.1;water.material.needsUpdate=true;}
setTimeout(pbrLoad,1500);
const api={
  setGfx(v){PP.on=v!=='low';PP.ao=PP.gr=v==='ultra'&&GFX==='ultra';resize();},
  start(){paused=false;active=true;keys.clear();try{if(sfxAC&&sfxAC.state==='suspended')sfxAC.resume();}catch(_){}last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);resize();},
  setPaused(p){paused=p;active=!p;if(p)freeMouse();else backMouse();keys.clear();cam.rmb=false;tb.block=false;if(p)radioStop();else{last=performance.now();if(P.car&&radio.idx>=0)radioPlay();}},
  stop(){mpStop();MP.keep=0;cancelAnimationFrame(raf);active=false;paused=true;keys.clear();radioStop();try{if(sfxAC&&sfxAC.state==='running')sfxAC.suspend();}catch(_){}writeSave();},
  resume(){active=true;paused=false;keys.clear();cam.rmb=false;last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);resize();if(P.car&&radio.idx>=0)radioPlay();},
  resize,
  get save(){return save;},
  _dbg:{sky:{skyCollide,bailOut,paraKey,enterPlane,SJ,BOOM,gunKey,get fall(){return P.fall;}},dentCar,dentFix,makeHuman,sea:{SEA,seaFloorAt,YB,YT,MARINA,boatBoard,boatLeave,buyYacht,yachtCabin,swimStep,seaCar,beachH,get boat(){return P.boat;}},HWY,hwySurf,hwyAt,hwyZone,rampY,hwySD,ringS,rw:{RF,ACC,accStart,accTick,accClear,roadOff,susStep,get SPC(){return SP.cafes;},hwyAt,HWY},enterInterior,MP,MPGUEST,mpSet,mpWorld,ROBS,MALLS,robKey,AIM,aimOn,aimOff,BB,HP,hpEnter,hpExit,hpKey,hp1v1,bbShoot,bbNearHoop,COURTS,SP,film:{run(n,d){for(let i=0;i<n;i++){if(MOV.on)movTick(d||1/30);}PP.render();return MOV.si+':'+MOV.t.toFixed(1);},go(i){MOV.si=i-1;movNext();PP.render();},MOV,playFilm,filmOpening,filmEnding,phoneCall,stCall,say},cin:{CIN,cine,stOpening,stArmed,stIntro,stFightTip,stKeyStamp,stTowerIntro,stHeliTip,stFail,stWantedTip},story:{get SS(){return SS;},stSpot,stDoorSpot,get gang(){return stGang;},get tower(){return stTower;},get heli(){return stHeli;},stEnterTower,stStartTower,stVictory,stDied,storyUpdate,wasted,get win(){return stWin;}},heightAt,resolve,TOWNS,DIAS,PADS,inBld,AIR,PP,P,cars,newCar,buyVehicle,interactOption,sitDown,standUp,takeFood,GDOORS,SHOPS,save,bookTour,npcs,get stars(){return stars;},set stars(v){stars=v;},startHeist,startMission,interact,toggleCar,playerPunch,get heist(){return heist;},set heistProg(v){if(heist)heist.prog=v;},SP,tut,toggleMap,bag,time:()=>time,scene,renderer,sun,step,info:()=>renderer.info.render,keys,camUpdate,camera,weather,ROOMS,openShop,closeShop,enterInterior,exitInterior,selectWeapon,fireWeapon,get shopOpen(){return shopOpen;},tod,todApply,gps,setWaypoint,clearWaypoint,planRoute,poiList,radio,radioNext,playerHitBy,get lastFoe(){return lastFoe;},cam,tb,render:()=>renderer.render(scene,camera)}
};
return api;
}
window.NexusCity2={create};
})();
