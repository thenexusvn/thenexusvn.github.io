/* SOLARIA REAL PEOPLE (Ultra and Meltdown only; Smooth and Good never load this file).
   Bodies, skins, hair and clothes come from MakeHuman (CC0), baked into models/people/: one body per sex plus about 70 face and
   body shapes that are mixed per person, so everybody gets a face of their own. Parts share index buffers and textures. */
window.NXPeople=function(E){
'use strict';
const T=E.T,BASE=E.base||'/models/people/',S={ready:false,D:null,err:null,all:[],queue:[],sleep:[],built:0};
const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,k)=>a+(b-a)*k;
const lin=h=>{const c=new T.Color(h);c.convertSRGBToLinear();return[c.r,c.g,c.b];};
const TY={i2:Int16Array,u2:Uint16Array,i1:Int8Array,u1:Uint8Array,f4:Float32Array};
/* ---------- data ---------- */
async function unzip(r){if(!r.ok)throw new Error('people '+r.status);const b=await r.arrayBuffer(),u=new Uint8Array(b);if(u[0]!==0x1f||u[1]!==0x8b)return b;return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();}
function parse(buf){const dv=new DataView(buf),hl=dv.getUint32(4,true),M=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,hl))),O=8+hl,A=p=>new TY[p[2]](buf,O+p[0],p[1]);
  const D={morph:M.morph,skin:M.skin,atlas:M.atlas};
  for(const g of['m','f']){const o=M[g],d={g,n:o.n,L:o.L,yW:o.yW,yN:o.yN,eye:o.eye,htop:o.htop,tips:o.tips,hidN:o.hidN,ic:{}};const q=A(o.pos);d.P=new Float32Array(q.length);for(let i=0;i<q.length;i++)d.P[i]=q[i]*1e-4;
    d.si=A(o.si);d.sw=A(o.sw);d.bq=A(o.bq);d.hid=A(o.hid);d.dense={};for(const k in o.dense)d.dense[k]=A(o.dense[k]);d.sparse={};for(const k in o.sparse){const s=o.sparse[k];d.sparse[k]={k:s[0],i:A(s[1]),d:A(s[2])};}
    d.C={};for(const k in o.comp){const c=o.comp[k],e={n:c.n,lo:c.lo,card:c.card,ix:c.ix.map(A),uv:A(c.uv)};if(c.bv)e.bv=A(c.bv);else{e.bi=A(c.bi);e.bw=A(c.bw);e.off=A(c.off);}if(c.uv2)e.uv2=A(c.uv2);if(c.nrm)e.nrm=A(c.nrm);d.C[k]=e;if(k==='skirt')e.skirt=1;}
    D[g]=d;}
  return D;}
/* skin weights of a part = blend of the three body points each vertex hangs on */
function weights(d,e){if(e.si)return;const n=e.n,si=new Uint8Array(n*4),sw=new Uint8Array(n*4);
  if(e.bv){for(let i=0;i<n;i++){const b=e.bv[i]*4;for(let k=0;k<4;k++){si[i*4+k]=d.si[b+k];sw[i*4+k]=d.sw[b+k];}}}
  else{const a=new Float32Array(15);for(let i=0;i<n;i++){a.fill(0);for(let j=0;j<3;j++){const b=e.bi[i*3+j]*4,w=Math.max(0,e.bw[i*3+j]);for(let k=0;k<4;k++)a[d.si[b+k]]+=d.sw[b+k]*w;}
    let s=0;const id=[0,0,0,0],v=[0,0,0,0];for(let k=0;k<4;k++){let m=-1,mi=0;for(let q=0;q<15;q++)if(a[q]>m){m=a[q];mi=q;}id[k]=mi;v[k]=Math.max(0,m);a[mi]=-1;s+=v[k];}let left=255;for(let k=3;k>0;k--){si[i*4+k]=id[k];left-=sw[i*4+k]=Math.round(v[k]/s*255);}si[i*4]=id[0];sw[i*4]=left;}}
  if(e.skirt){const P=d.P,ly=d.L.legR[1],q=new Float32Array(n*3);place(d,e,P,q,0);for(let i=0;i<n;i++){const k=clamp((ly+.03-q[i*3+1])/.1,0,1),r=clamp(.5+q[i*3]/.11,0,1),a=Math.round(k*r*255),b=Math.round(k*(1-r)*255);si.set([9,12,0,0],i*4);sw.set([a,b,255-a-b,0],i*4);}}
  e.si=si;e.sw=sw;}
/* ---------- textures ---------- */
const TX={};function tex(name,srgb){if(TX[name])return TX[name];const fin=()=>{t.userData={ok:1};},t=TX[name]=new T.TextureLoader().load(BASE+name,()=>{if(E.small){const i=t.image,c=document.createElement('canvas');c.width=i.width>>1;c.height=i.height>>1;c.getContext('2d').drawImage(i,0,0,c.width,c.height);t.image=c;t.needsUpdate=true;}fin();},undefined,fin);t.encoding=srgb?T.sRGBEncoding:T.LinearEncoding;t.anisotropy=E.aniso||4;return t;}
function ready(f){let k=1;for(const[n,s]of[['skin_'+f.g+f.skin+'.webp',1],['mask_'+f.g+'.webp'],['eyes.webp',1],['cloth_d.webp'],['cloth_n.webp'],['hair_'+f.g+'.webp']]){const t=tex(n,!!s);if(!t.userData||!t.userData.ok)k=0;}return k;}
/* ---------- materials ---------- */
const V=s=>new T.Vector3(...s);
function skinMat(g,f){const m=new T.MeshStandardMaterial({map:tex('skin_'+g+f.skin+'.webp',true),bumpMap:tex('mask_'+g+'.webp'),bumpScale:.0011,roughness:.5,skinning:true});
  const u=m.userData.u={mk:{value:tex('mask_'+g+'.webp')},ey:{value:tex('eyes.webp',true)},eO:{value:new T.Vector2(f.eye%2*.5,f.eye>1?0:.5)},uT:{value:V(f.tint)},uH:{value:V(f.paint)},uA:{value:V(f.avg)},uB:{value:new T.Vector4(f.beard,f.scalp,f.lipA,f.mann?2:!f.hair?1:f.hair==='crop'||f.hair==='crew'||f.hair==='afro01'?0:.25)},uL:{value:V(f.lip)},uZ:{value:S.D[g].eye[2]-.05}};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float ek;varying float vE;varying float vZ;').replace('#include <uv_vertex>','#include <uv_vertex>\nvE=ek;vZ=position.z;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uZ;varying float vZ;uniform sampler2D mk,ey;uniform vec2 eO;uniform vec3 uT,uH,uA,uL;uniform vec4 uB;varying float vE;')
      .replace('#include <map_fragment>',`vec4 mq=texture2D(mk,vUv);float mb=uB.w>.5?texture2D(mk,vUv,4.).b:mq.b;if(uB.w>.1&&uB.w<.5)mb*=smoothstep(-.005,.02,uZ-vZ);vec3 sk=mapTexelToLinear(texture2D(map,vUv)).rgb;
  sk=mix(sk,uA*(.86+.28*mq.r),mb*.96);sk*=uT;float st=smoothstep(.30,.72,mq.r);
  sk=mix(sk,uH*(.75+.5*mq.r),min(1.,mb*1.25)*uB.y*(uB.w>.5?.62+.76*mq.r:1.));float bd=mq.g*uB.x;sk=mix(sk,mix(sk*.72,uH,.75),clamp(bd*(.22+1.1*st*bd),0.,.9));
  float lp=clamp((1.-mq.a)*2.1,0.,1.);sk=mix(sk,uL*(.75+.5*mq.r),lp*uB.z);
  vec3 eC=texture2D(ey,vUv*.5+eO).rgb;float eL=dot(eC,vec3(.3,.59,.11)),eS=max(eC.r,max(eC.g,eC.b))-min(eC.r,min(eC.g,eC.b));if(eC.r>eC.b)eC=mix(vec3(eL)*vec3(1.,.97,.94),eL*vec3(.95,.52,.28),smoothstep(.45,.28,eL));if(uB.w>1.5)eC=uA*uT;diffuseColor.rgb*=mix(sk,eC,vE);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness+.12*(mq.r-.5)+.22*mb-.14*lp,.09,vE);')
      .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse*=mix(vec3(1.05,.985,.97),vec3(1.),vE);reflectedLight.indirectDiffuse*=mix(1.22,1.,vE);');};
  m.customProgramCacheKey=()=>'nxp-skin';return m;}
let CM=null;function clothMat(out){if(!out&&CM)return CM;const m=new T.MeshStandardMaterial({map:tex('cloth_d.webp'),normalMap:tex('cloth_n.webp'),normalScale:new T.Vector2(.9,.9),vertexColors:true,roughness:.86,side:T.DoubleSide,skinning:true});
  const u={oT:{value:out||null}};m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u);sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 c2;attribute vec4 c3;attribute vec2 u2;varying vec4 vC2;varying vec4 vC3;varying vec2 vU2;').replace('#include <uv_vertex>','#include <uv_vertex>\nvC2=c2;vC3=c3;vU2=u2;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D oT;varying vec4 vC2;varying vec4 vC3;varying vec2 vU2;')
      .replace('#include <map_fragment>',`vec3 dq=texture2D(map,vUv).rgb;float dt=clamp(dq.r*2.,.12,1.9);dt=mix(dt,.72+.28*min(dt,1.),vC3.x);vec3 cc=vColor;
  ${out?'cc=mix(cc,sRGBToLinear(texture2D(oT,vU2)).rgb,vC3.y);':''}
  float wv=sin(vU2.x*2600.)*sin(vU2.y*1700.),wf=clamp(1.4-length(fwidth(vU2))*900.,0.,1.);cc*=1.+.07*wv*wf;
  cc=mix(cc,vC2.rgb,dq.g);cc=mix(cc,mix(vec3(.16,.012,.02),vec3(.012,.02,.07),vC2.a),dq.b);diffuseColor.rgb*=cc*dt;`)
      .replace('#include <color_fragment>','').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.42,vC3.z);');};
  m.customProgramCacheKey=()=>out?'nxp-cloth-o':'nxp-cloth';if(!out)CM=m;return m;}
function hairMat(g,c,cy){const m=new T.MeshStandardMaterial({map:tex('hair_'+g+'.webp'),color:new T.Color(...c),transparent:true,depthWrite:true,side:T.DoubleSide,roughness:.58,skinning:true});
  m.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float ek;varying float vE;varying float vY;').replace('#include <uv_vertex>','#include <uv_vertex>\nvE=ek;vY=position.y;');sh.uniforms.cY={value:cy};
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vE;varying float vY;uniform float cY;').replace('#include <map_fragment>',`vec4 hq=texture2D(map,vUv);float hv=hq.r*2.;vec2 tz=vUv*2048.;float ml=max(0.,.5*log2(max(dot(dFdx(tz),dFdx(tz)),dot(dFdy(tz),dFdy(tz)))));float ha=clamp(hq.a*(1.+ml*.28*(1.-vE)),0.,1.);if(ha<mix(.38,.04,vE)||vE<.5&&vY<cY+.03*abs(hv-.9))discard;diffuseColor.a*=mix(smoothstep(.2,.75,ha),min(1.,ha*1.5),vE);diffuseColor.rgb=diffuseColor.rgb*(.25+.95*hv*hv)+.012*hv;`)
      .replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;');};
  m.customProgramCacheKey=()=>'nxp-hair';return m;}
/* ---------- who is this? the same look always gives the same face ---------- */
function rng(s){let a=s>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
const SG=['headW','headH','fat','foreH','nubian','temple','browA','browY','browZ','chinW','chinH','jaw','chinP','chinB','mouthW','mouthH','lipL','lipU','mouthY','mouthA','cupid','noseW','noseH','noseD','hump','noseP','tipW','flare','nostr','noseB','greek','noseC','noseV','br1','br2','eyeS','eyeC1','eyeC2','eyeH','eyeX','eyeY','fold','cheekB','cheekI','cheekV','earS','earW','neckW'];
const SHP=['oval','round','square','rect','tri','itri','diam'];
const BIG={headW:.5,headH:.4,noseW:1.1,noseH:.9,noseD:.9,chinW:.9,chinH:.8,mouthW:.9,eyeS:.7,eyeX:.55,eyeY:.35,browY:.8,prog:.4,earS:.8,earW:.7,neckW:.35,mouthY:.5,foreH:.6,greek:.5,eyeH:.5,noseB:.7};
/* jobs: what the face, build, age and hair of each kind of worker look like */
const ROLE={
  cop:{age:[.1,.45],muscle:[.35,.9],add:{chinW:.35,jaw:.3,chinP:.25,browD:.22,press:.15,neckW:.35},hair:['crew','crew','short01','buzz'],fh:['bun','bun','ponytail01'],shp:['square','rect'],stash:.3},
  guard:{age:[.15,.5],muscle:[.6,1],heavy:[0,.35],add:{chinW:.45,jaw:.35,browD:.3,neckW:.6,press:.2},hair:['crew','buzz','buzz'],shp:['square']},
  monk:{age:[.35,.95],thin:[.1,.5],asian:.85,add:{smile:.26,slit:.2,laugh:.45,earS:.75,earW:.1,browU:.12,browY:.2,lipL:.15,mouthA:.2},shp:['oval','round']},
  butler:{age:[.45,.8],thin:[.1,.4],add:{browY:.35,noseH:.35,noseD:.2,chinH:.2,press:.18,browA:.25},hair:['short04','short04','short01'],shp:['rect','oval']},
  concierge:{age:[0,.3],add:{smile:.34},hair:['short01','short04'],fh:['bun','bun'],shp:['oval','rect']},
  chef:{age:[.2,.65],heavy:[.45,1],add:{cheekV:.45,smile:.3,dbl:.35,noseV:.3},hair:['crew','short02'],shp:['round'],stash:.45},
  cook:{age:[.3,.75],heavy:[.2,.7],asian:.85,add:{smile:.35,cheekV:.3,laugh:.3},fh:['bun','ponytail01'],shp:['round','oval']},
  barista:{age:[0,.12],thin:[0,.4],add:{smile:.32},hair:['short01','crop','short01'],fh:['ponytail01','bun','bob'],shp:['oval','itri']},
  clerk:{age:[0,.35],add:{smile:.26},hair:['short01','crop','short02'],shp:SHP},
  fighter:{age:[.05,.3],muscle:[.85,1.1],add:{hump:.55,noseW:.35,chinW:.45,jaw:.3,browD:.4,neckW:.8,cheekB:.3,earS:-.2},hair:['buzz','crew'],shp:['square']},
  athlete:{age:[0,.12],muscle:[.6,.95],thin:[.1,.3],add:{cheekB:.3,smile:.15,neckW:.35},hair:['crew','crop','buzz','afro01'],fh:['ponytail01'],shp:['rect','oval']},
  doctor:{age:[.25,.6],add:{smile:.2,browU:.14},hair:['short01','short02'],fh:['bun','mid'],shp:['oval','rect']},
  medic:{age:[.05,.35],muscle:[.2,.5],add:{browU:.22},hair:['crew','short01'],fh:['ponytail01','bun'],shp:['oval','square']},
  nurse:{age:[0,.25],add:{smile:.34,eyeS:.15},fh:['bun'],hair:['short01'],shp:['oval','round']},
  teacher:{age:[.35,.75],add:{laugh:.3,smile:.18,browY:.15},hair:['short01','short02'],fh:['mid','bun','bob'],shp:['oval','rect']},
  student:{age:[-.1,0],thin:[.2,.6],asian:.9,add:{fat:.2,cheekV:.35,eyeS:.35,chinH:-.3,noseH:-.25,jaw:-.2,smile:.25},hair:['crop','short01','short02'],fh:['long01','ponytail01','bob','braid01'],shp:['round','oval']},
  pilot:{age:[.25,.55],add:{chinP:.25,smile:.2,chinW:.15},hair:['short01','crew'],fh:['bun'],shp:['square','rect']},
  worshipper:{age:[.15,.95],asian:.9,add:{laugh:.2,slit:.12},hair:['short02','short01','crew'],fh:['bun','bun','long01'],shp:SHP},
  driver:{age:[.1,.7],add:{},hair:['short02','crew','short01','crop'],shp:SHP},
  gang:{age:[.05,.4],muscle:[.4,.9],add:{browD:.55,press:.3,hump:.35,cheekI:-.35,chinW:.2,jaw:.2},hair:['buzz','crew','short04'],shp:['square','diam']}};
Object.assign(ROLE,{waiter:ROLE.clerk,boxer:ROLE.fighter});
/* people of the story: fixed faces. Joseph and Oscar are the two portraits on the start screen; their father carries the family face */
const WHO={
  joseph:{race:[.12,.28],skin:1,brow:1,lash:0,hair:'crop',eye:0,f:{chinW:.25,jaw:.15,noseW:-.3,cheekB:.35,cheekI:-.2,smile:.42,slit:.18,browD:.15},beard:.78,age:0,muscle:.35},
  oscar:{race:[.25,.15],skin:1,brow:0,lash:1,hair:'ponytail01',eye:0,f:{noseW:-.35,noseP:.15,chinW:-.25,mouthW:.15,browY:.1,eyeS:.3,cheekB:.3,smile:.5,slit:.1},age:0,thin:.2},
  jonathan:{race:[.12,.28],skin:5,brow:4,lash:0,hair:'short01',eye:0,f:{chinW:.3,jaw:.3,noseW:-.15,noseV:.25,cheekB:.3,cheekI:-.35,laugh:.6,browU:.3,bag:.5,earS:.4},beard:.95,age:.85,thin:.3},
  philip:{race:[.3,.15],skin:3,brow:3,lash:0,eye:1,f:{itri:.5,noseH:.55,noseD:.45,hump:.5,cheekI:-.5,chinP:.4,lipU:-.4,browA:-.35,smile:.25,slit:.3,mouthW:.3},beard:.9,age:.5,thin:.35},
  mike:{race:[.55,.1],skin:6,brow:2,lash:0,eye:0,f:{square:.9,chinW:.6,jaw:.5,noseW:.6,flare:.5,browD:.75,press:.4,neckW:1,hump:.3,dbl:.4},beard:1,age:.75,heavy:.7,muscle:.7},
  henry:{race:[.2,.5],skin:3,brow:2,lash:0,hair:'crew',eye:2,f:{itri:.8,cheekB:.6,cheekI:-.5,noseD:.5,noseP:-.4,browD:.6,mouthW:.6,slit:.35,smile:.35},age:.25,muscle:.9},
  rio:{race:[.8,0],skin:2,brow:0,lash:1,hair:'long01',eye:0,f:{oval:.7,epi:.7,cheekB:.5,chinH:.35,noseW:-.4,lipL:.25,browY:.35,smile:.2},age:0,thin:.6},
  michael:{race:[.1,.45],skin:4,brow:3,lash:0,eye:3,f:{rect:.9,chinH:.5,chinP:.4,noseH:.6,cheekI:-.6,browD:.5,laugh:.6,press:.4,temple:-.4},beard:.95,age:.7,muscle:.6},
  han:{race:[.95,0],skin:1,brow:1,lash:0,hair:'buzz',eye:0,f:{diam:.8,epi:1,cheekB:.8,noseW:.3,noseH:-.3,chinH:-.15,browA:.5,browD:.4,slit:.35},age:.15,muscle:1},
  vuong:{race:[.6,.05],skin:5,brow:4,lash:0,hair:'short04',eye:0,f:{square:.6,fat:.3,chinW:.5,dbl:.45,noseV:.5,noseW:.35,browD:.45,press:.35,laugh:.55,cheekV:.25,mouthA:-.35},beard:.9,age:.55,heavy:.55}};
function face(o){const F=!!o.female,g=F?'f':'m';let seed=o.fs;if(WHO[o.who])seed=hash(o.who);else if(seed===undefined){seed=o.who||o.noid?hash(JSON.stringify(o)):hash(JSON.stringify(o))^(++S.cnt*2654435761>>>0);try{Object.defineProperty(o,'fs',{value:seed,enumerable:false,configurable:true});}catch(_){}}
  const R=rng(seed),r=(a,b)=>a+(b-a)*R(),pick=a=>a[Math.floor(R()*a.length)%a.length],nz=()=>(R()+R()+R()-1.5)/1.5;
  const w=WHO[o.who],ro=ROLE[o.job]||null,sk0=lin(o.skin||'#d39b72'),sk=ro&&ro.asian&&sk0[1]<.17?lin('#b98058'):sk0,L=sk[0]*.3+sk[1]*.59+sk[2]*.11,f={g,m:{},dn:{}};
  const add=(k,v)=>{f.m[k]=(f.m[k]||0)+v;};
  if(w){f.dn.asian=w.race[0];f.dn.african=w.race[1];for(const k in w.f)f.m[k]=w.f[k];f.age=w.age;f.dn.heavy=w.heavy||0;f.dn.thin=w.thin||0;f.dn.muscle=w.muscle||0;}
  else{
    // ancestry follows the skin tone of the look; the city is a South-East Asian port, so many faces are Asian or mixed
    const k=R();if(L>.55){f.dn.asian=k<.4?r(.55,.95):r(0,.25);f.dn.african=0;}else if(L>.3){f.dn.asian=k<.62?r(.6,1):r(.1,.4);f.dn.african=k<.62?r(0,.1):r(.05,.3);}else if(L>.16){f.dn.asian=k<.55?r(.5,.85):r(0,.3);f.dn.african=k<.55?r(.1,.25):r(.35,.7);}else{f.dn.asian=r(0,.15);f.dn.african=r(.75,1);}
    if(ro&&ro.asian&&L>.16){f.dn.asian=r(ro.asian-.1,1);f.dn.african=r(0,.08);}
    for(const q of SG)add(q,nz()*(BIG[q]||.75)*(F?.68:1));const s1=pick(ro?ro.shp:SHP);add(s1,r(.35,.95));if(R()<.4)add(pick(SHP),r(.1,.4));if(f.dn.asian>.5)add('epi',r(0,.8));if(R()<.15)add('cleft',r(.3,1));add('prog',nz()*.3);
    add('smile',R()<.55?r(.02,.3):0);add('slit',r(0,.18));
    let age=R()<.2?r(.55,1):R()<.4?r(.15,.5):r(-.05,.12);if(ro)age=r(...ro.age);f.age=age;const b=R();
    f.dn.heavy=ro&&ro.heavy?r(...ro.heavy):ro?r(0,.2):b<.2?r(.35,.95):b<.45?r(.05,.35):0;f.dn.thin=ro&&ro.thin?r(...ro.thin):!f.dn.heavy?r(0,.65):0;f.dn.muscle=ro&&ro.muscle?r(...ro.muscle):F?r(-.1,.25):r(-.15,.5);
    if(ro)for(const q in ro.add)add(q,ro.add[q]*r(.7,1.25));if(F){add('lipL',.2);add('lipU',.2);add('chinW',-.12);f.dn.muscle*=.45;}if(age>.5){add('bag',r(.1,.6));add('laugh',r(.1,.6));add('earS',.25);}}
  f.dn.old=clamp(f.age,-.12,1)*.92;
  // skin picture: by tone and age, then tinted to the exact skin colour of the look
  const dark=L<.13;f.skin=w?w.skin:dark?(f.age>.6?9:f.age>.3?8:7):f.age>.62?(R()<.65?5:6):f.age>.25?(R()<.5?3:4):pick([0,1,1,2,2]);const av=S.D.skin[g+f.skin];f.avg=av;
  const warm=w?0:nz()*.05;const dim=1-.26*clamp((L-.3)/.3,0,1)*1;f.tint=sk.map((c,i)=>clamp(dim*[1.04,1,.94][i]*lerp(c/av[i],L/(av[0]*.3+av[1]*.59+av[2]*.11),.08)*(.97+(i===0?warm:i===2?-warm:0)),.05,2.4));
  const red=.012;f.avg=av;
  // hair
  let hc=o.hair||'#1a1410';if(!w&&f.age>.68&&!o.keepHair&&R()<.8)hc=pick(['#8d8a86','#6d6a66','#b9b5ae','#55524e']);
  // natural hair colours: bright dye only suits some people
  if(!w&&!o.keepHair&&o.skin!=='#e8e4de'){const q=lin(hc),mx=Math.max(...q),mn=Math.min(...q);if(mx>.045&&mx-mn>mx*.35&&(L<.42||q[0]>q[1]*3.2))hc=pick(L<.2?['#14100d','#1a1310','#0f0c0a']:['#1d1410','#2a1b12','#3a2416','#4a2a18']);f.hairL=lin(hc);}
  f.hairL=lin(hc);{const q=f.hairL,l=q[0]*.3+q[1]*.59+q[2]*.11;f.paint=l>.12?q.map((c,i)=>lerp(c*.5,sk[i]*.55,.35)):q;if(l>.2)f.hairL=[q[0]*.86,q[1]*.82,q[2]*.76];}
  const st=o.hairStyle||(o.longHair?'long':F?'pony':'short');let h=null;
  if(w&&w.hair&&!o.hairSet)h=w.hair;
  else if(st==='bald'||st==='buzz')h=st;
  else if(F){const mp={long:['long01','mid','bob','braid01'],pony:['ponytail01'],bun:['bun'],short:['bob'],spiky:['bob'],afro:['bob']};h=pick(mp[st]||mp.long);if(ro&&ro.fh&&!o.keepStyle)h=pick(ro.fh);}
  else{const mp={short:['crop','short01','short02','short04','crew','short01','short04'],spiky:['crop'],long:['mid'],pony:['short04'],bun:['short04']};h=pick(mp[st]||mp.short);if(f.dn.african>.6&&R()<.6)h=pick(['afro01','buzz','crew']);else if(ro&&ro.hair&&st!=='long'&&!o.keepStyle)h=pick(ro.hair);if(!w&&!ro&&f.age>.7&&R()<.25)h='bald';}
  if(o.hs)h=o.hs;f.hair=h==='bald'||h==='buzz'?null:h;f.scalp=h==='bald'?.05:h==='buzz'?.8:h==='crop'||h==='crew'||h==='afro01'?.992:.97;
  const bd=o.beard?(w&&w.beard)||r(.55,1):0;f.beard=F?0:bd||(w?.1:R()<.35?r(.18,.42):r(.04,.14));
  f.brow=w?w.brow:Math.floor(R()*6)%6;f.lash=w?w.lash:F?1:0;f.eye=w?w.eye:L>.5&&f.dn.asian<.3?pick([0,1,2,3,0]):0;
  f.lip=lin(o.lip||(F?pick(['#a8454f','#b5535a','#9c3f45','#b8625f','#8f3b3f']):'#7d4a42'));f.lipA=o.lip?.85:F?(dark?.45:.5*r(.5,1.2)):0;if(w&&F&&!o.lip)f.lipA=.35;f.flush=0;
  if(o.skin==='#e8e4de'){f.mann=1;f.hair=null;f.scalp=0;f.beard=0;f.lipA=0;}f.h=w?1:F?r(.955,1.035):r(.96,1.05);return f;}
S.cnt=0;
/* ---------- what are they wearing? look -> clothing parts and colours ---------- */
function wear(o,f){const F=f.g==='f',it=E.item||(()=>null),tp=o.tp&&it('T',o.tp),bt=o.bt&&it('B',o.bt);let top,bot,shoe;const W={c:{},inner:null,tie:0,plain:0};
  const tee=F?'teeF':'teeM',formal=o.jacket&&(/^#(f|e)/i.test(o.shirt||'')||o.suit),hx=c=>{const q=lin(c||'#888');return q[0]*.3+q[1]*.59+q[2]*.11;};
  if(tp)top=tp.sl==='s'||tp.sl==='n'?tee:tp.d&&tp.d.lapel?'jacket':tp.d&&tp.d.neck==='collar'?'shirt':'longtee';
  else if(o.job==='cop'||o.job==='chef'||o.job==='cook'||o.job==='pilot'&&!o.jacket)top='shirt';
  else if(o.job==='monk'||o.job==='worshipper')top='longtee';
  else if(o.jacket)top=formal&&o.who!=='joseph'&&o.job!=='clerk0'?'suit':'jacket';
  else if(o.collar)top='shirt';
  else if(o.longSleeve)top=o.robe?'longtee':(o.fs>>>3)%3?'longtee':'shirt';
  else top=tee;
  const sk=F&&o.skirt||bt&&bt.len==='k',sh=bt&&bt.len==='s'||o.shorts;bot=sk&&F?'skirt':sh?'shorts':top==='suit'?'trousers':'jeans';
  const dn=lin(o.pants||'#2b2f3a'),blue=dn[2]>dn[0]*1.35&&dn[2]<.25;W.plain=bot==='jeans'?(bt||!blue||o.uniform?1:0):bot==='shorts'?(blue?0:1):0;
  shoe=o.job==='cop'||o.job==='guard'||top==='suit'&&!sk||!sk&&hx(o.shoes)<.06?'leather':'sneaker';
  W.top=top;W.bot=bot;W.shoe=shoe;W.sl=o.sleeve===false&&!tp&&(!o.job||/fighter|athlete|gang/.test(o.job))||tp&&tp.sl==='n';W.main=lin(o.jacket||o.shirt||'#888');W.inner=lin(o.jacket?o.shirt||'#eee':mixW(o.shirt||'#888'));W.tie=(o.fs>>>5)%2;W.pants=dn;W.shoes=lin(/chef|cook|butler|concierge|pilot|teacher|cop|guard/.test(o.job||'')||top==='suit'&&hx(o.shoes)>.3?'#15161a':o.shoes||'#1d1d1d');W.tp=tp;W.bt=bt;return W;}
function mixW(c){const q=new T.Color(c);q.lerp(new T.Color('#ffffff'),.12);return'#'+q.getHexString();}
/* ---------- shared buffers ---------- */
const AC={};
function concat(key,d,names,extra){const k=d.g+key;if(AC[k])return AC[k];let n=0;const L=names.map(q=>{const e=d.C[q];weights(d,e);const r={q,e,o:n};n+=e.n;return r;}),uv=new Uint16Array(n*2),si=new Uint8Array(n*4),sw=new Uint8Array(n*4);
  for(const r of L){uv.set(r.e.uv,r.o*2);si.set(r.e.si,r.o*4);sw.set(r.e.sw,r.o*4);}
  const A={n,L,uv:new T.BufferAttribute(uv,2,true),si:new T.BufferAttribute(new Uint16Array(si),4),sw:new T.BufferAttribute(sw,4,true),ix:{}};if(extra)extra(A);return AC[k]=A;}
function index(A,d,lod,hk,test){const k=lod+'|'+hk;if(A.ix[k])return A.ix[k];const o=[];for(const r of A.L){const s=r.e.ix[lod],f=test&&test(r);for(let t=0;t<s.length;t+=3){const a=s[t],b=s[t+1],c=s[t+2];if(f&&!f(a,b,c))continue;o.push(a+r.o,b+r.o,c+r.o);}}return A.ix[k]=new T.BufferAttribute(new Uint16Array(o),1);}
const SPH=new T.Sphere(new T.Vector3(0,.95,0),1.35);
function place(d,e,P,out,o){const n=e.n;if(e.bv){for(let i=0;i<n;i++){const b=e.bv[i]*3,j=(o+i)*3;out[j]=P[b];out[j+1]=P[b+1];out[j+2]=P[b+2];}return;}
  const bi=e.bi,bw=e.bw,of=e.off,k=1/8192,q=5e-5;for(let i=0;i<n;i++){const a=i*3,A=bi[a]*3,B=bi[a+1]*3,C=bi[a+2]*3,u=bw[a]*k,v=bw[a+1]*k,w=bw[a+2]*k,j=(o+i)*3;out[j]=P[A]*u+P[B]*v+P[C]*w+of[a]*q;out[j+1]=P[A+1]*u+P[B+1]*v+P[C+1]*w+of[a+1]*q;out[j+2]=P[A+2]*u+P[B+2]*v+P[C+2]*w+of[a+2]*q;}}
/* smooth normals, welded across texture seams */
function weld(e,P0){if(e.wd)return e.wd;const m=new Map(),w=new Uint16Array(e.n);for(let i=0;i<e.n;i++){const k=Math.round(P0[i*3]*2e4)+','+Math.round(P0[i*3+1]*2e4)+','+Math.round(P0[i*3+2]*2e4);if(m.has(k))w[i]=m.get(k);else{m.set(k,i);w[i]=i;}}return e.wd=w;}
function normals(ix,w,P,o,N){const t=new Float32Array(w.length*3);for(let q=0;q<ix.length;q+=3){const a=w[ix[q]],b=w[ix[q+1]],c=w[ix[q+2]],A=(a+o)*3,B=(b+o)*3,C=(c+o)*3,x1=P[B]-P[A],y1=P[B+1]-P[A+1],z1=P[B+2]-P[A+2],x2=P[C]-P[A],y2=P[C+1]-P[A+1],z2=P[C+2]-P[A+2],x=y1*z2-z1*y2,y=z1*x2-x1*z2,z=x1*y2-y1*x2;for(const v of[a*3,b*3,c*3]){t[v]+=x;t[v+1]+=y;t[v+2]+=z;}}
  for(let i=0;i<w.length;i++){const v=w[i]*3,l=Math.hypot(t[v],t[v+1],t[v+2])||1,j=(i+o)*3;N[j]=t[v]/l*32767;N[j+1]=t[v+1]/l*32767;N[j+2]=t[v+2]/l*32767;}}
/* body points of one person: base + ancestry, age, weight + face */
const TMP={};
function shape(d,f){const n=d.n*3,P=TMP[d.g]||(TMP[d.g]=new Float32Array(n));P.set(d.P);for(const k in d.dense){const w=f.dn[k];if(!w)continue;const q=d.dense[k],s=w*1e-4;for(let i=0;i<n;i++)P[i]+=q[i]*s;}
  for(const k in f.m){const w=f.m[k],s=d.sparse[k];if(!s||!w)continue;const c=w*s.k,I=s.i,D=s.d;for(let i=0;i<I.length;i++){const j=I[i]*3;P[j]+=D[i*3]*c;P[j+1]+=D[i*3+1]*c;P[j+2]+=D[i*3+2]*c;}}return P;}
function geo(A,pos,nor,ix){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3,true));g.setAttribute('uv',A.uv);g.setAttribute('skinIndex',A.si);g.setAttribute('skinWeight',A.sw);g.setIndex(ix);g.boundingSphere=SPH;return g;}
const SLV={};/* sleeve pieces of the tees are separate texture islands: a sleeveless top just leaves them out */
function build(H){for(const _ of steps(H));}
/* one person in small steps, so a busy street never stutters */
function* steps(H){const o=H.o,f=H.f,d=S.D[f.g],W=H.W,P=shape(d,f),out=[];yield;
  // skin + eyes
  const A=concat('skin',d,['skin','eye'],A=>{const ek=new Uint8Array(A.n);ek.fill(255,A.L[1].o);A.ek=new T.BufferAttribute(ek,1,true);});
  let pos=new Float32Array(A.n*3),nor=new Int16Array(A.n*3);for(const r of A.L)place(d,r.e,P,pos,r.o);for(const r of A.L){if(!r.e.wd){const p0=new Float32Array(r.e.n*3);place(d,r.e,d.P,p0,0);weld(r.e,p0);}normals(r.e.ix[0],r.e.wd,pos,r.o,nor);}
  const hk=[W.top,W.bot,W.shoe].map(k=>d.hidN.indexOf(k)),mask=hk.reduce((a,b)=>b<0?a:a|1<<b,0),hm=W.sl?'n':'';
  H.ixS=l=>index(A,d,l,mask+hm,r=>r.q==='eye'?(a,b,c)=>1:(()=>{const bv=r.e.bv,h=d.hid;const hide=v=>{const q=bv[v];if(!(h[q]&mask))return 0;if(W.sl&&armV(d,q))return 0;return 1;};return(a,b,c)=>!(hide(a)&&hide(b)&&hide(c));})());
  let g=geo(A,pos,nor,H.ixS(H.lod));g.setAttribute('ek',A.ek);out.push(new T.SkinnedMesh(g,skinMat(f.g,f)));
  yield;
  // clothes
  const B=concat('c'+W.top+W.bot+W.shoe,d,[W.top,W.bot,W.shoe],A=>{const u=new Uint16Array(A.n*2);for(const r of A.L)u.set(r.e.uv2,r.o*2);A.u2=new T.BufferAttribute(u,2,true);});
  pos=new Float32Array(B.n*3);nor=new Int16Array(B.n*3);const c1=new Float32Array(B.n*3),c2=new Uint8Array(B.n*4),c3=new Uint8Array(B.n*4),S8=x=>Math.round(clamp(x,0,1)*255);
  B.L.forEach((r,i)=>{place(d,r.e,P,pos,r.o);if(!r.e.wd){const p0=new Float32Array(r.e.n*3);place(d,r.e,d.P,p0,0);weld(r.e,p0);}normals(r.e.ix[0],r.e.wd,pos,r.o,nor);if(i<2)for(let v=r.o*3;v<(r.o+r.e.n)*3;v++)pos[v]+=nor[v]*(i?.0012:.003)/32767;
    const c=i===0?W.main:i===1?W.pants:W.shoes,k3=[i===1?W.plain*255:0,i===0?(W.tp?255:0):i===1?(W.bt?255:0):0,i===2&&W.shoe==='leather'?200:W.leather&&i===0?150:0,0];for(let v=r.o;v<r.o+r.e.n;v++){c1[v*3]=c[0];c1[v*3+1]=c[1];c1[v*3+2]=c[2];c2[v*4]=S8(W.inner[0]);c2[v*4+1]=S8(W.inner[1]);c2[v*4+2]=S8(W.inner[2]);c2[v*4+3]=W.tie?255:0;c3[v*4]=k3[0];c3[v*4+1]=k3[1];c3[v*4+2]=k3[2];}
    if(i===2&&(W.bot==='skirt'||W.bot==='shorts')){const q=W.bot==='skirt'?f.tint.map((t,j)=>t*f.avg[j]*.9):[.72,.72,.72];for(let v=r.o;v<r.o+r.e.n;v++)if(pos[v*3+1]>.112){c1[v*3]=q[0];c1[v*3+1]=q[1];c1[v*3+2]=q[2];c3[v*4+2]=0;}}});
  H.ixC=l=>index(B,d,l,'t'+hm+(o.robe?'r':''),r=>{if(W.sl&&r.q===W.top&&r.q.slice(0,3)==='tee')return(a)=>!sleeveIsl(r.e)[a];return null;});
  g=geo(B,pos,nor,H.ixC(H.lod));g.setAttribute('color',new T.BufferAttribute(c1,3));g.setAttribute('c2',new T.BufferAttribute(c2,4,true));g.setAttribute('c3',new T.BufferAttribute(c3,4,true));g.setAttribute('u2',B.u2);
  let ot=null;if((W.tp||W.bt)&&E.outfit)ot=E.outfit(W.tp,W.bt,o);out.push(new T.SkinnedMesh(g,clothMat(ot)));H.ot=ot;
  yield;
  // hair, brows, lashes
  const cut=f.hair==='bob'?.085:f.hair==='mid'?.24:0,hn=(f.hair?f.hair==='bun'?['h_bun','x_bun']:['h_'+(cut?'long01':f.hair)]:[]).concat(f.mann?['l_0']:['b_'+f.brow,'l_'+f.lash]),Z=concat('h'+hn.join(),d,hn,A=>{const q=new Int8Array(A.n*3);for(const r of A.L)q.set(r.e.nrm,r.o*3);A.nr=new T.BufferAttribute(q,3,true);const k=new Uint8Array(A.n);for(const r of A.L)if(r.q[0]!=='h')k.fill(255,r.o,r.o+r.e.n);A.ek=new T.BufferAttribute(k,1,true);});
  pos=new Float32Array(Z.n*3);for(const r of Z.L)place(d,r.e,P,pos,r.o);const cap=!!o.cap,cy=d.eye[1]+.05;
  H.ixH=l=>index(Z,d,l,cap?'cap':'',r=>{if(!cap||r.q[0]!=='h')return null;const p0=new Float32Array(r.e.n*3);place(d,r.e,d.P,p0,0);return(a,b,c)=>Math.max(p0[a*3+1],p0[b*3+1],p0[c*3+1])<cy;});
  g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',Z.nr);g.setAttribute('ek',Z.ek);g.setAttribute('uv',Z.uv);g.setAttribute('skinIndex',Z.si);g.setAttribute('skinWeight',Z.sw);g.setIndex(H.ixH(H.lod));g.boundingSphere=SPH;
  out.push(new T.SkinnedMesh(g,hairMat(f.g,f.hairL,cut?d.yN+.1-cut:-9)));
  for(const m of out){m.userData.cl=1;m.castShadow=!!E.shadows&&m!==out[2];H.root.add(m);}
  for(const m of out){m.bindMatrix.identity();m.skeleton=H.sk;}
  H.m=out;S.built++;if(H.pre){for(const m of H.pre){if(m.parent)m.parent.remove(m);if(m.geometry)m.geometry.dispose();}H.pre=null;fitRig(H);}
  if(E.dress&&!H.dr){H.dr=1;E.dress(H,measure(H,d,out));}}
/* sizes of this very person, so caps, glasses, watches, badges and robes sit on the real body */
function measure(H,d,out){const A=out[0].geometry.attributes.position.array,B=out[1].geometry.attributes.position.array,si=out[1].geometry.attributes.skinIndex.array,n0=S.D[d.g].C.skin.n,nt=S.D[d.g].C[H.W.top].n,ey=d.eye[1];
  const M={eye:[0,0,0],hw:0,zb:9,zf:-9,top:0};let e=0;for(let i=n0;i<A.length/3;i++){M.eye[1]+=A[i*3+1];M.eye[2]=Math.max(M.eye[2],A[i*3+2]);e++;}M.eye[1]/=e;
  for(let i=0;i<n0;i++){const y=A[i*3+1];if(y<ey+.05)continue;M.hw=Math.max(M.hw,Math.abs(A[i*3]));M.zb=Math.min(M.zb,A[i*3+2]);M.zf=Math.max(M.zf,A[i*3+2]);M.top=Math.max(M.top,y);}
  const ring=(y0,y1,a,b,F)=>{let rx=.02,zf=-9,zb=9;for(let i=a;i<b;i++){const y=B[i*3+1];if(y<y0||y>y1)continue;const k=si[i*4];if(k>2&&k<9)continue;rx=Math.max(rx,Math.abs(B[i*3]));zf=Math.max(zf,B[i*3+2]);zb=Math.min(zb,B[i*3+2]);}if(zf<-1){zf=.12;zb=-.12;rx=.16;}return{rx,zf,zb};};
  M.chest=ring(d.yN-.2,d.yN-.13,0,nt);M.waist=ring(d.yW-.03,d.yW+.02,0,B.length/3);M.belt=ring(d.yW-.085,d.yW-.03,0,B.length/3);M.hip=ring(d.yW-.12,d.yW-.06,0,B.length/3);let w=.02;const wy=d.L.wrR[1],wx=d.L.wrR[0];for(let i=0;i<n0;i++){const y=A[i*3+1];if(y>wy+.01&&y<wy+.045&&A[i*3]>wx-.06)w=Math.max(w,Math.hypot(A[i*3]-wx,A[i*3+2]-d.L.wrR[2]));}M.wrist=Math.min(w,.045);return M;}
function armV(d,q){if(!d.arm){d.arm=new Uint8Array(d.n);for(let i=0;i<d.n;i++){let w=0;for(let k=0;k<4;k++){const b=d.si[i*4+k];if(b===3||b===4||b===6||b===7)w+=d.sw[i*4+k];}d.arm[i]=w>70?1:0;}}return d.arm[q];}
function sleeveIsl(e){if(e.sv)return e.sv;const n=e.n,p=new Int32Array(n).map((_,i)=>i),fd=x=>{while(p[x]!==x)x=p[x]=p[p[x]];return x;},ix=e.ix[0];/* islands by texture, ignoring the outfit-texture cut */const uv=new Map();for(let i=0;i<n;i++){const k=e.uv[i*2]*65536+e.uv[i*2+1];if(uv.has(k))p[fd(i)]=fd(uv.get(k));else uv.set(k,i);}for(let t=0;t<ix.length;t+=3){const a=fd(ix[t]);p[fd(ix[t+1])]=a;p[fd(ix[t+2])]=a;}
  const arm=new Map();for(let i=0;i<n;i++){const r=fd(i),q=arm.get(r)||[0,0];let w=0;for(let k=0;k<4;k++){const b=e.si[i*4+k];if(b===3||b===6)w+=e.sw[i*4+k];}q[0]+=w/255;q[1]++;arm.set(r,q);}const o=new Uint8Array(n);for(let i=0;i<n;i++){const q=arm.get(fd(i));o[i]=q[0]/q[1]>.55?1:0;}return e.sv=o;}
const JN=['hips','spine','head','shR','elR','wrR','shL','elL','wrL','legR','knR','anR','legL','knL','anL'];
function rig(d){const L=d.L,v=(a,b)=>new T.Vector3(L[a][0]-(b?L[b][0]:0),L[a][1]-(b?L[b][1]:0),L[a][2]-(b?L[b][2]:0)),mk=(p,a,b)=>{const g=new T.Group();g.position.copy(v(a,b));p.add(g);return g;};
  const root=new T.Group();root.rotation.order='YXZ';const hips=mk(root,'hips'),spine=mk(hips,'spine','hips'),head=mk(spine,'head','spine'),G={hips,spine,head};
  for(const s of['R','L']){G['sh'+s]=mk(spine,'sh'+s,'spine');G['el'+s]=mk(G['sh'+s],'el'+s,'sh'+s);G['wr'+s]=mk(G['el'+s],'wr'+s,'el'+s);G['leg'+s]=mk(hips,'leg'+s,'hips');G['kn'+s]=mk(G['leg'+s],'kn'+s,'leg'+s);G['an'+s]=mk(G['kn'+s],'an'+s,'kn'+s);}
  const inv=JN.map(k=>new T.Matrix4().makeTranslation(-L[k][0],-L[k][1],-L[k][2])),sk=new T.Skeleton(JN.map(k=>G[k]),inv);return{root,G,sk};}
/* ---------- one person ---------- */
function adopt(HH){const G={hips:HH.hips,spine:HH.spine,head:HH.head};for(const[s,k]of[['R','R'],['L','L']]){G['sh'+s]=HH['arm'+k];G['el'+s]=HH['el'+k];G['wr'+s]=HH['wr'+k];G['leg'+s]=HH['leg'+k];G['kn'+s]=HH['kn'+k];G['an'+s]=HH['an'+k];}return G;}
const PA={spine:'hips',head:'spine',shR:'spine',elR:'shR',wrR:'elR',shL:'spine',elL:'shL',wrL:'elL',legR:'hips',knR:'legR',anR:'knR',legL:'hips',knL:'legL',anL:'knL'};
function fitRig(H){const L=H.d.L;for(const[k,s]of[['shR',1],['shL',-1]])if(Math.abs(H.G[k].rotation.z-s*.07)<.001)H.G[k].rotation.z=-s*.045;for(const k in PA)H.G[k].position.set(L[k][0]-L[PA[k]][0],L[k][1]-L[PA[k]][1],L[k][2]-L[PA[k]][2]);H.root.scale.multiplyScalar(H.f.h/(H.f.g==='f'?.95:1));}
function make(o,full,HH){const f=face(o),d=S.D[f.g],R=HH?{root:HH.root,G:adopt(HH)}:rig(d);if(HH)R.sk=new T.Skeleton(JN.map(k=>R.G[k]),JN.map(k=>new T.Matrix4().makeTranslation(-d.L[k][0],-d.L[k][1],-d.L[k][2])));const H={o,f,root:R.root,G:R.G,sk:R.sk,bind:[],W:null,m:null,lod:full?0:1,full:!!full,d};H.W=wear(o,f);if(!HH)R.root.scale.setScalar(f.h);R.root.userData.nxp=H;H.HH=HH;H.st=HH;if(full&&!HH&&ready(f)&&!S.job)build(H);S.all.push(H);return H;}
function drop(H){if(!H.m)return;for(const m of H.m){H.root.remove(m);m.geometry.dispose();if(m.material!==CM)m.material.dispose();}if(H.ot)H.ot.dispose();if(H.sk.boneTexture){H.sk.boneTexture.dispose();H.sk.boneTexture=null;}H.m=null;H.fs=false;}
/* open hand or fist (guns, punches, steering wheels) */
function fist(H,on){if(!H.m||!!H.fs===on)return;H.fs=on;const d=H.d,s=d.sparse.fist,e=d.C.skin;if(!s)return;if(!e.fx){const D=new Map();for(let i=0;i<s.i.length;i++)D.set(s.i[i],i);e.fx=[];for(let i=0;i<e.n;i++){const q=D.get(e.bv[i]);if(q!==undefined)e.fx.push(i,q);}}
  const g=H.m[0].geometry,p=g.attributes.position,N=g.attributes.normal,X=e.fx,k=on?s.k:-s.k;for(let i=0;i<X.length;i+=2){const a=X[i]*3,b=X[i+1]*3;p.array[a]+=s.d[b]*k;p.array[a+1]+=s.d[b+1]*k;p.array[a+2]+=s.d[b+2]*k;}p.needsUpdate=true;normals(e.ix[0],e.wd,p.array,0,N.array);N.needsUpdate=true;if(H.nails)H.nails.forEach(m=>m.visible=!on);}
function setLod(H,l){if(H.lod===l)return;H.lod=l;if(!H.m)return;H.m[0].geometry.setIndex(H.ixS(l));H.m[1].geometry.setIndex(H.ixC(l));H.m[2].geometry.setIndex(H.ixH(l));}
const PV=new T.Vector3();let tt=0;
function shown(r,scene){while(r){if(!r.visible)return 0;if(r===scene)return 2;r=r.parent;}return 1;}
function tick(cam,scene,dt,force){if(!S.ready)return;tt-=dt;if(tt<=0||force){tt=.2;S.queue.length=0;if((S.sc=(S.sc||0)+1)%5===0)for(let i=S.sleep.length-1;i>=0;i--){let r=S.sleep[i].root;while(r.parent)r=r.parent;if(r===scene){const H=S.sleep[i];S.sleep.splice(i,1);H.out=0;H.gone=0;S.all.push(H);}}const k=E.near||1;S.jump=S.lc&&S.lc.distanceTo(cam.position)>15?6:S.jump>0?S.jump-1:0;(S.lc||(S.lc=new T.Vector3())).copy(cam.position);
    for(let i=S.all.length-1;i>=0;i--){const H=S.all[i];let r=H.root;while(r.parent)r=r.parent;if(r!==scene){H.gone=(H.gone||0)+1;if(H.gone>(H.full?3:25)){drop(H);S.all.splice(i,1);H.out=1;S.sleep.push(H);if(S.sleep.length>160)S.sleep.shift();}continue;}H.gone=0;
      PV.setFromMatrixPosition(H.root.matrixWorld);const e=H.root.matrixWorld.elements[12]===0&&H.root.matrixWorld.elements[14]===0;if(e)H.root.updateWorldMatrix(true,false),PV.setFromMatrixPosition(H.root.matrixWorld);
      const q=PV.distanceTo(cam.position);H.q=q;if(!H.m){if(q<(E.far||150)&&shown(H.root,scene)===2&&ready(H.f))S.queue.push(H);continue;}if(q>(E.far||150)*1.35&&!H.full){drop(H);continue;}if(!shown(H.root,scene))continue;
      setLod(H,H.full&&q<16||q<7.5*k?0:q<24*k?1:2);if(q<14&&H.st){const s=H.st;fist(H,s.guard>0||s.aim>0||s.hold>0||s.punchT>0||s.block>0||!!s.grip);}const sh=!!E.shadows&&q<32*k;H.m[0].castShadow=H.m[1].castShadow=sh;}
    S.queue.sort((a,b)=>b.q-a.q);}
  const t0=performance.now();const lim=force?1e9:S.jump>0?14:4;while(performance.now()-t0<lim){if(!S.job){if(!S.queue.length)break;const H=S.queue.pop();if(H.m||H.out)continue;H.lod=H.q<7.5?0:H.q<24?1:2;S.job=steps(H);S.jobH=H;}if(S.job.next().done)S.job=null;else if(!force&&S.jump<=0)break;}}
S.load=()=>S.p||(S.p=fetch(BASE+'people.bin.gz?v='+(E.v||1)).then(unzip).then(b=>{S.D=parse(b);S.ready=true;for(const g of['m','f'])ready({g,skin:1});return S;}));
return Object.assign(S,{make,fist,tick,build,drop,face,parse,JN,ROLE,WHO});};
