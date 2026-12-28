/* Ourbi, 3D part (26 Dec 2026): the pet, its house, the egg, the street. three.js r128.
   window.Ourbi3D = {Stage, makePet, scenes:{room, egg, walk}, heightOf, levelOf, ...}. Logic and data: ourbi.js, mini games: ourbi-games.js. */
window.Ourbi3D=(function(){
const T=window.THREE,PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const C=h=>new T.Color(h).convertSRGBToLinear(),V=(x,y,z)=>new T.Vector3(x,y,z);
/* ---------- growing: age 0..200 ---------- */
const LV=[0,10,25,50,80,150];/* first age of each of the 6 looks */
const levelOf=a=>{let l=0;LV.forEach((v,i)=>{if(a>=v)l=i;});return l;};
const heightOf=a=>.46+1.36*Math.pow(clamp(a,0,200)/200,.56);/* metres in the scene */
const cmOf=a=>Math.round(heightOf(a)*90);

/* ---------- geometry helpers: static things are merged into one mesh with vertex colours ---------- */
function rboxGeo(w,h,d,r){r=Math.min(r==null?.05:r,w/2-.001,h/2-.001,d/2-.001);const s=new T.Shape(),x=w/2-r,y=h/2-r;
  s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:r>.03?3:1,curveSegments:1});g.translate(0,0,-(d-2*r)/2);return g;}
const M4=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler();
class Bld{constructor(){this.p=[];this.n=[];this.c=[];}
  add(g,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){const q=g.index?g.toNonIndexed():g.clone();Q.setFromEuler(E.set(rx,ry,rz));M4.compose(V(x,y,z),Q,V(sx,sy,sz));q.applyMatrix4(M4);
    const c=C(col),p=q.attributes.position.array,n=q.attributes.normal.array;for(let i=0;i<p.length;i++){this.p.push(p[i]);this.n.push(n[i]);}for(let i=0;i<p.length/3;i++)this.c.push(c.r,c.g,c.b);q.dispose();return this;}
  box(w,h,d,c,x,y,z,r,ry=0,rz=0,rx=0){return this.add(rboxGeo(w,h,d,r),c,x,y,z,rx,ry,rz);}
  cyl(r1,r2,h,c,x,y,z,rx=0,rz=0,seg=24){return this.add(new T.CylinderGeometry(r1,r2,h,seg),c,x,y,z,rx,0,rz);}
  sph(r,c,x,y,z,sx=1,sy=sx,sz=sx,rz=0){return this.add(new T.SphereGeometry(r,20,14),c,x,y,z,0,0,rz,sx,sy,sz);}
  cone(r,h,c,x,y,z,rx=0,rz=0,seg=24){return this.add(new T.ConeGeometry(r,h,seg),c,x,y,z,rx,0,rz);}
  tor(r,t,c,x,y,z,rx=0,ry=0,rz=0,arc=PI*2){return this.add(new T.TorusGeometry(r,t,10,32,arc),c,x,y,z,rx,ry,rz);}
  mesh(o={}){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    const m=new T.Mesh(g,new T.MeshStandardMaterial(Object.assign({vertexColors:true,roughness:.78,metalness:0},o)));m.castShadow=o.cast!==false;m.receiveShadow=true;delete m.material.cast;return m;}}
function bmesh(fn,o){const b=new Bld();fn(b);const cast=!(o&&o.cast===false);const oo=Object.assign({},o);delete oo.cast;const m=b.mesh(oo);m.castShadow=cast;return m;}
const glow=(c,k=1)=>{const m=new T.MeshBasicMaterial({color:C(c)});m.color.multiplyScalar(k);return m;};
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t;}
const dotTex=(()=>{let t;return()=>t||(t=canvasTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.75)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);}));})();
function sprite(col,size,op=1){const s=new T.Sprite(new T.SpriteMaterial({map:dotTex(),color:C(col),transparent:true,opacity:op,depthWrite:false,blending:T.AdditiveBlending}));s.scale.set(size,size,1);return s;}
/* soft dark circle under things that stand in a bright room */
function blobShadow(r){const m=new T.Mesh(new T.CircleGeometry(r,32),new T.MeshBasicMaterial({map:dotTex(),color:0x000000,transparent:true,opacity:.34,depthWrite:false}));m.rotation.x=-PI/2;m.position.y=.012;return m;}
function sky(top,mid,bot,R=60){const g=new T.SphereGeometry(R,32,20),p=g.attributes.position,c=[],a=C(top),b=C(mid),d=C(bot),o=new T.Color();for(let i=0;i<p.count;i++){const y=p.getY(i)/R;if(y>.0)o.copy(b).lerp(a,smooth(y/.6));else o.copy(b).lerp(d,smooth(-y/.25));c.push(o.r,o.g,o.b);}
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));m.renderOrder=-5;return m;}
function lights(s,o={}){const h=new T.HemisphereLight(o.sky||0xffffff,o.ground||0xc9b6d8,o.hemi==null?.72:o.hemi);s.add(h);const d=new T.DirectionalLight(o.sun||0xfff1dc,o.dir==null?.85:o.dir);d.position.set(...(o.pos||[3.2,6,5]));d.castShadow=true;d.shadow.mapSize.set(1024,1024);const r=o.range||4.5,c=d.shadow.camera;c.left=-r;c.right=r;c.top=r;c.bottom=-r;c.near=.5;c.far=o.far||22;d.shadow.bias=-.0006;d.shadow.normalBias=.03;s.add(d);s.add(d.target);return{h,d};}
function free(o){o.traverse(m=>{if(m.geometry)m.geometry.dispose();if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(x=>{if(x.map&&x.map!==dotTex())x.map.dispose();x.dispose();});});}

/* ---------- particles ---------- */
class Fx{constructor(scene){this.g=new T.Group();scene.add(this.g);this.a=[];}
  burst(p,cols,n=14,o={}){for(let i=0;i<n;i++){const m=o.solid?new T.Mesh(new T.SphereGeometry(1,10,8),new T.MeshStandardMaterial({color:C(cols[i%cols.length]),roughness:.35,transparent:true})):sprite(cols[i%cols.length],1);
      const a=Math.random()*PI*2,e=Math.random()*PI-.4,v=(o.v||1.6)*(.5+Math.random()*.7),s=(o.s||.16)*(.6+Math.random()*.7);m.position.copy(p);m.scale.set(s,s,s);this.g.add(m);
      this.a.push({m,s,v:V(Math.cos(a)*Math.cos(e)*v,Math.sin(e)*v+(o.up||.8),Math.sin(a)*Math.cos(e)*v*.7),t:0,d:(o.d||1)*(.7+Math.random()*.5),gy:o.gy==null?-2.4:o.gy});}}
  update(dt){for(let i=this.a.length-1;i>=0;i--){const q=this.a[i];q.t+=dt;const k=q.t/q.d;if(k>=1){this.g.remove(q.m);if(q.m.geometry&&q.m.isMesh)q.m.geometry.dispose();q.m.material.dispose();this.a.splice(i,1);continue;}q.v.y+=q.gy*dt;q.m.position.addScaledVector(q.v,dt);const s=q.s*(1-k*k);q.m.scale.set(s,s,s);q.m.material.opacity=1-k*k;}}}

/* ---------- the pet ---------- */
const FUR=[['#8fe3c4','#eafff5','#4fb394'],['#ffb59a','#fff1e6','#e8805f'],['#9cc9ff','#eef7ff','#5f94dd'],['#c9b0ff','#f6f0ff','#8f6fdc'],['#ffe07a','#fffbe6','#e0ad2f'],['#ff9fc0','#fff0f6','#df6592'],['#5b6ad6','#c8d2ff','#3a46a3'],/* 7 and 8: only for older pets */['#7fe0d2','#f3e6ff','#b07af0'],['#e9ecf7','#ffffff','#a9b4d6']];
/* A = body radius, H = half height, pear = wide bottom, eye size, eye height, arm, foot, ear */
const SHAPE=[{A:1,H:.86,pear:.34,eye:1.24,ey:-.02,arm:.55,foot:.6,ear:0},{A:.96,H:1,pear:.3,eye:1.14,ey:.12,arm:.8,foot:.82,ear:.62},{A:.9,H:1.16,pear:.26,eye:1.02,ey:.3,arm:1,foot:1,ear:.95},{A:.88,H:1.3,pear:.24,eye:1.08,ey:.44,arm:1.15,foot:1.12,ear:1.15},{A:.88,H:1.38,pear:.24,eye:1.12,ey:.5,arm:1.2,foot:1.18,ear:1.3},{A:.93,H:1.32,pear:.3,eye:1.04,ey:.46,arm:1.15,foot:1.2,ear:1.2}];
function furMat(c){const m=new T.MeshStandardMaterial({color:c?C(c):0xffffff,vertexColors:!c,roughness:.82});
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>','float rimF=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),2.6);gl_FragColor.rgb+=rimF*(diffuseColor.rgb*.55+.12);\n#include <tonemapping_fragment>');};return m;}
function makePet(o={}){
  const root=new T.Group(),bodyG=new T.Group();root.add(bodyG);
  let st={age:0,col:0,wear:{}},lv=-1,S=null,parts={},built='',mats=[],scl=.3,grow=null;
  const pose={t:Math.random()*9,blink:2,bl:0,open:0,openT:0,squash:0,sv:0,act:null,actT:0,actD:0,mood:1,sleep:0,sleeping:false,walk:0,lookX:0,lookY:0,lx:0,ly:0,talk:0,dance:0,wet:0,dirt:0,arm:0,hands:0,lean:0};
  const zAt=(X,Y)=>{const y=Y/S.H,w=1-y*S.pear*.5,x=X/(w*S.A);return Math.sqrt(Math.max(.02,1-x*x-y*y))*w*S.A*.93;};
  function build(){
    lv=levelOf(st.age);S=SHAPE[lv];while(bodyG.children.length){const c=bodyG.children[0];bodyG.remove(c);free(c);}mats=[];parts={};
    const [c0,c1,c2]=st.sick?['#a9cf3f','#e9f2b0','#6f9427']/* ill: green all over, whatever its fur */:FUR[st.col%FUR.length],mFur=furMat(),mSolid=furMat(c0),mDark=furMat(c2),mLight=furMat(c1);mats=[mFur,mSolid,mDark,mLight];
    const torso=new T.Group();torso.position.y=S.H+.1*S.foot;bodyG.add(torso);parts.torso=torso;
    /* body: one soft pear, belly and head tint painted on the vertices */
    const g=new T.SphereGeometry(1,56,42),p=g.attributes.position,col=[],a=C(c0),b=C(c1),d=C(c2),k=new T.Color();
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=1-y*S.pear*.5,X=x*w*S.A,Y=y*S.H,Z=z*w*S.A*.93;p.setXYZ(i,X,Y,Z);
      const by=(Y+S.H*.42)/(S.H*.56),bx=X/(S.A*.66),q=bx*bx+by*by,bel=z>0?1-smooth((q-.72)/.4):0;k.copy(a).lerp(d,smooth((y-.35)/.9)*.45+smooth((-y-.6)/.5)*.25);k.lerp(b,bel*.95);
      if(lv>=2){const sp=Math.sin(x*9+2)*Math.sin(y*8)*Math.sin(z*9+1);if(z<.35&&sp>.42)k.lerp(d,.55*smooth((sp-.42)/.12));}
      col.push(k.r,k.g,k.b);}
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();const body=new T.Mesh(g,mFur);body.castShadow=body.receiveShadow=true;body.name='body';torso.add(body);parts.body=body;
    const add=(geo,mat,x,y,z,sx,sy,sz,par=torso)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;par.add(m);return m;},ball=new T.SphereGeometry(1,24,18);
    /* eyes */
    const white=new T.MeshStandardMaterial({color:0xffffff,roughness:.18}),dark=new T.MeshStandardMaterial({color:C('#1c1430'),roughness:.12}),iris=new T.MeshStandardMaterial({color:C(c2),roughness:.2}),shine=glow('#ffffff');
    parts.eyes=[-1,1].map(s=>{const e=new T.Group(),k=S.eye*S.A,X=s*.36*S.A,Y=S.ey*S.H+.06;e.position.set(X,Y,zAt(X,Y)-.05*k);e.rotation.y=s*.3;torso.add(e);
      add(ball,white,0,0,0,.215*k,.262*k,.11*k,e).castShadow=false;const pu=new T.Group();e.add(pu);add(ball,iris,0,-.01*k,.055*k,.165*k,.205*k,.075*k,pu).castShadow=false;add(ball,dark,0,-.005*k,.078*k,.126*k,.162*k,.065*k,pu).castShadow=false;
      add(ball,shine,-.045*k,.075*k,.135*k,.044*k,.05*k,.018*k,pu).castShadow=false;add(ball,shine,.05*k,-.065*k,.135*k,.021*k,.022*k,.012*k,pu).castShadow=false;
      const lash=new T.Mesh(new T.TorusGeometry(.17*k,.018*k,8,20,PI),dark);lash.rotation.z=PI;lash.position.z=.09*k;lash.visible=false;torso.add(lash);lash.position.set(X,Y,zAt(X,Y)+.02);lash.rotation.y=s*.3;return{e,pu,lash,k};});
    const by=S.ey*S.H+.06+.36*S.eye*S.A;parts.brows=[-1,1].map(s=>{const X=s*.36*S.A,m=add(new T.SphereGeometry(1,12,8),mDark,X,by,zAt(X,by)+.0,.1*S.A,.022,.03);m.userData={s,y:by};return m;});
    /* cheeks, mouth */
    const pink=new T.MeshStandardMaterial({color:C(st.sick?'#5f8a1e':'#ff7f9f'),transparent:true,opacity:.5,roughness:.9,depthWrite:false});for(const s of[-1,1]){const X=s*.6*S.A,Y=S.ey*S.H-.2*S.eye*S.A;const m=add(ball,pink,X,Y,zAt(X,Y)-.012,.125*S.A,.08*S.A,.03);m.rotation.y=s*.62;m.castShadow=false;}
    const mg=new T.Group(),mY=S.ey*S.H-.24*S.eye*S.A;mg.position.set(0,mY,zAt(0,mY)+.004);torso.add(mg);parts.mouth=mg;
    const smile=new T.Mesh(new T.TorusGeometry(.085*S.A,.017,8,20,PI),dark);smile.rotation.z=PI;smile.position.y=.03;mg.add(smile);parts.smile=smile;
    const op=new T.Group();mg.add(op);add(ball,new T.MeshStandardMaterial({color:C('#6b1230'),roughness:.6}),0,0,0,.13*S.A,.13*S.A,.04,op);add(ball,new T.MeshStandardMaterial({color:C('#ff6f8d'),roughness:.5}),0,-.06*S.A,.02,.085*S.A,.055*S.A,.03,op);parts.open=op;
    if(lv>=2){const f=add(new T.ConeGeometry(.028,.06,8),white,.045*S.A,.0,.012,1,-1,1,mg);f.castShadow=false;parts.fang=f;}
    /* arms and feet */
    parts.arms=[-1,1].map(s=>{const pv=new T.Group(),X=s*S.A*.93,Y=-.12*S.H;pv.position.set(X*.96,Y+.05,.1);torso.add(pv);const l=.34*S.arm;add(ball,mSolid,s*l*.3,-l*.62,.02,.125*S.arm*.9+.03,l*.8,.13*S.arm*.9+.03,pv);add(ball,mLight,s*l*.36,-l*1.2,.05,.09*S.arm,.08*S.arm,.09*S.arm,pv);pv.rotation.z=s*.35;return pv;});
    parts.feet=[-1,1].map(s=>{const f=new T.Group();f.position.set(s*.4*S.A,.12*S.foot,.12);bodyG.add(f);add(ball,mSolid,0,0,.06,.24*S.foot,.14*S.foot,.32*S.foot,f);add(ball,mLight,0,.0,.3*S.foot,.1*S.foot,.07*S.foot,.07*S.foot,f);return f;});
    /* ears */
    parts.ears=S.ear?[-1,1].map(s=>{const pv=new T.Group(),y=S.H*.74,w=1-.74*S.pear*.5;pv.position.set(s*.52*S.A*w,y,0);torso.add(pv);const h=.42*S.ear;add(ball,mSolid,0,h*.72,0,.17+.05*S.ear,h,.1,pv);add(ball,new T.MeshStandardMaterial({color:C('#ff9fb4'),roughness:.9}),0,h*.72,.062,.09+.03*S.ear,h*.68,.06,pv);pv.rotation.z=-s*.5;return pv;}):[];
    /* tail with a small light at the end */
    const tail=new T.Group();tail.position.set(0,-S.H*.62,-S.A*.78);torso.add(tail);const tl=.16+.16*lv;const curve=new T.CatmullRomCurve3([V(0,0,0),V(0,.02,-tl*.7),V(0,tl*.7,-tl*1.15),V(.06,tl*1.35,-tl*.9)]);add(new T.TubeGeometry(curve,16,.05+.018*lv,8),mSolid,0,0,0,1,1,1,tail);
    const orbM=glow(lv>=4?'#ffe58a':'#fff3b8',1.1);if(lv>=1)add(ball,orbM,.06,tl*1.4,-tl*.88,.075+.015*lv,.075+.015*lv,.075+.015*lv,tail).castShadow=false;parts.tail=tail;
    /* sprout: a bud, then leaves, then a flower, then a star flower */
    const sp=new T.Group();sp.position.set(0,S.H*.97,0);torso.add(sp);parts.sprout=sp;const green=new T.MeshStandardMaterial({color:C('#58c26b'),roughness:.6}),sh=.2+.07*lv;
    add(new T.TubeGeometry(new T.CatmullRomCurve3([V(0,-.05,0),V(.02,sh*.5,.01),V(-.03,sh,.03)]),10,.024,7),green,0,0,0,1,1,1,sp);const tip=new T.Group();tip.position.set(-.03,sh,.03);sp.add(tip);
    const leaf=(x,y,r,s)=>{const m=add(ball,green,x,y,0,.14*s,.035*s,.075*s,sp);m.rotation.z=r;return m;};if(lv===0)add(ball,orbM,0,.02,0,.07,.07,.07,tip);if(lv>=1){leaf(.12,sh*.45,.5,1);}if(lv>=2)leaf(-.13,sh*.55,-.5,1.1);
    if(lv===1||lv===2)add(ball,orbM,0,.03,0,.085,.085,.085,tip);if(lv>=3){const n=lv>=4?7:5,pm=new T.MeshStandardMaterial({color:C(lv>=4?'#ffd75e':'#ff9ad0'),roughness:.5,emissive:C(lv>=4?'#c77a00':'#000000'),emissiveIntensity:.5});for(let i=0;i<n;i++){const q=i/n*PI*2,m=add(ball,pm,Math.cos(q)*.12,.03+Math.sin(q)*.12,0,.075,.075,.035,tip);m.castShadow=false;}add(ball,orbM,0,.03,.03,.07,.07,.05,tip);}
    const h=sprite(lv>=4?'#ffd75e':'#fff0a8',.42+.1*lv,.5);h.position.y=.03;tip.add(h);parts.halo=h;
    if(lv>=4){const ring=new T.Group();for(let i=0;i<9;i++){const s=sprite(['#ffe58a','#9be8ff','#ffb0e0'][i%3],.17,.95);ring.add(s);}torso.add(ring);parts.ring=ring;const aura=sprite('#ffd97a',4.6,.2);aura.position.z=-.9;torso.add(aura);}
    if(lv>=5){/* the wise elder: white brows, moustache and beard */const hair=new T.MeshStandardMaterial({color:C('#ffffff'),roughness:.95});for(const b of parts.brows){b.material=hair;b.scale.set(.15*S.A,.045,.05);}
      for(const s of[-1,1]){const m=add(ball,hair,s*.1*S.A,mY+.055,zAt(.1,mY)+.03,.12*S.A,.045,.05);m.rotation.z=s*-.35;}
      [[0,-.2,.13,.17],[-.12,-.16,.1,.12],[.12,-.16,.1,.12],[0,-.36,.08,.12]].forEach(q=>{const y=mY+q[1];add(ball,hair,q[0]*S.A,y,zAt(q[0]*S.A,y)-.01,q[2]*S.A,q[3],.07);});}
    if(st.mark!=null&&st.mark>=0){/* a star birthmark in the colour of the pet that came before */const h=new T.Shape();for(let i=0;i<10;i++){const a=i/10*PI*2+PI/2,q=i%2?.055:.125;i?h.lineTo(Math.cos(a)*q,Math.sin(a)*q):h.moveTo(Math.cos(a)*q,Math.sin(a)*q);}const X=(lv?.36:.5)*S.A,Y=(lv?-.34:-.52)*S.H,m=new T.Mesh(new T.ShapeGeometry(h),new T.MeshStandardMaterial({color:C(FUR[st.mark%FUR.length][2]),roughness:.7,side:T.DoubleSide}));m.position.set(X,Y,zAt(X,Y)+.045);m.rotation.set(.28,.42,-.2);torso.add(m);}
    if(st.sick){/* thermometer in the mouth, ice bag on the head, drops of sweat */const tm=bmesh(b=>{b.cyl(.026,.026,.34,'#ffffff',0,.17,0);b.cyl(.012,.012,.26,'#ff5a6b',0,.15,.018);b.sph(.04,'#ff5a6b',0,.35,0);},{roughness:.3});tm.position.set(.05*S.A,mY-.01,zAt(0,mY)+.02);tm.rotation.set(1.05,0,-.75);torso.add(tm);parts.tm=tm;
      if(!(st.wear&&st.wear.hat)){const ib=bmesh(b=>{b.sph(.34,'#6fb8f2',0,.06,0,1.15,.55,1);b.cyl(.11,.13,.12,'#ffffff',0,.27,0);b.tor(.12,.025,'#3f86c9',0,.22,0,PI/2);},{roughness:.4});ib.position.set(.03,S.H*.98,.06);ib.rotation.z=-.14;torso.add(ib);}
      parts.sweat=[-1,1].map(s=>{const X=s*.62*S.A,Y=S.ey*S.H+.36,m=add(ball,new T.MeshStandardMaterial({color:C('#8fd8ff'),roughness:.1,transparent:true,opacity:.9}),X,Y,zAt(X,Y)+.03,.04,.062,.03);m.userData={y:Y,o:s};m.castShadow=false;return m;});}
    dress(torso,sp);if(st.sick&&!(st.wear&&st.wear.hat))sp.visible=false;}
  /* ---------- clothes ---------- */
  function dress(torso,sp){const w=st.wear||{},topY=S.H,A=S.A;const hatOn=!!w.hat;sp.visible=!hatOn||w.hat==='flower';
    const g=new T.Group();torso.add(g);parts.wear=g;const put=(m,x,y,z,s=1)=>{m.position.set(x,y,z);m.scale.setScalar(s);g.add(m);return m;};
    if(hatOn){const f=HATS[w.hat];if(f){const m=f();const wd=(1-.8*S.pear*.5)*A;put(m,0,topY*.79,0,wd);m.rotation.x=-.06;parts.hat=m;}}
    if(w.eye){const f=EYEW[w.eye];if(f){const y=S.ey*S.H+.06;const m=f(S.eye);put(m,0,y,zAt(.2*A,y)+.045*A,A);}}
    if(w.neck){const f=NECK[w.neck];if(f){const y=S.ey*S.H-.5*S.eye*A,ww=(1-(y/S.H)*S.pear*.5)*Math.sqrt(Math.max(.1,1-(y/S.H)*(y/S.H)))*A;const m=f(ww,S);put(m,0,y,0);}}
    if(w.back){const f=BACK[w.back];if(f){const m=f(S);put(m,0,0,-A*.72);parts.back=m;}}}
  const sig=()=>[levelOf(st.age),st.col,st.mark,!!st.sick,JSON.stringify(st.wear)].join('|');
  const pet={root,pose,parts,get level(){return lv;},get shape(){return S;},get scale(){return scl;},get height(){return heightOf(st.age);},get body(){return parts.body;},
    set(n){st=Object.assign({},st,n,{wear:Object.assign({},n.wear||st.wear)});const s=sig();if(s!==built){built=s;build();pet.parts=parts;}const h=heightOf(st.age)/(2*S.H+.1*S.foot);if(!grow&&scl===.3)scl=h;grow=h;return pet;},
    snap(){scl=grow;},
    act(n,d){pose.act=n;pose.actT=0;pose.actD=d||({hop:.55,happy:1.1,spin:.8,wave:1.3,eat:1.7,shake:.9,tickle:.9,sad:1.4,cheer:1.6}[n]||1);return pet;},
    head(){return V(0,(S.H*1.5+.1)*scl,0).add(root.position);},mouthW(){const v=V(0,0,0);parts.mouth.getWorldPosition(v);return v;},
    update(dt){dt=Math.max(0,Math.min(dt,.05));const p=pose;p.t+=dt;const t=p.t;scl=lerp(scl,grow,1-Math.exp(-dt*2.2));
      p.sleep=lerp(p.sleep,p.sleeping?1:0,1-Math.exp(-dt*4));
      let y=0,sq=Math.sin(t*(p.sleeping?1.3:2.3))*(p.sleeping?.028:.014),rz=0,ry=0,rx=0,armL=0,armR=0,mouth=0,sad=p.mood<.35?1:0,happy=p.mood>.62?1:0;
      if(p.act){p.actT+=dt;const k=clamp(p.actT/p.actD,0,1),s=Math.sin(k*PI);
        if(p.act==='hop'){y=s*.55;sq+=k<.15||k>.9?-.12:.08*s;armL=armR=s*1.6;happy=1;}
        else if(p.act==='happy'){y=Math.abs(Math.sin(k*PI*2))*.38;sq+=Math.cos(k*PI*4)*-.06;armL=armR=1.9;mouth=.9;happy=1;}
        else if(p.act==='cheer'){y=Math.abs(Math.sin(k*PI*3))*.45;ry=k*PI*2;armL=armR=2.3;mouth=1;happy=1;}
        else if(p.act==='spin'){ry=smooth(k)*PI*2;y=s*.2;armL=armR=1.4;mouth=.6;}
        else if(p.act==='wave'){armR=2.4+Math.sin(p.actT*14)*.35;rz=.06;mouth=.5;happy=1;}
        else if(p.act==='eat'){mouth=k<.25?1:Math.abs(Math.sin(p.actT*13))*.55;sq+=Math.sin(p.actT*13)*.02;armL=armR=.9;happy=1;}
        else if(p.act==='shake'){ry=Math.sin(p.actT*34)*.32*(1-k);sq+=.03;}
        else if(p.act==='tickle'){rz=Math.sin(p.actT*26)*.1;sq+=Math.sin(p.actT*30)*.04;armL=armR=1.1+Math.sin(p.actT*28)*.4;mouth=1;happy=1;}
        else if(p.act==='sad'){sq-=.06*s;rx=.12*s;sad=1;}
        if(k>=1)p.act=null;}
      if(p.dance){const b=t*p.dance*PI;y+=Math.abs(Math.sin(b))*.2;sq+=Math.cos(b*2)*.05;rz+=Math.sin(b)*.14;ry+=Math.sin(b*.5)*.55;armL=1.4+Math.sin(b)*1;armR=1.4-Math.sin(b)*1;mouth=Math.max(mouth,.45);happy=1;}
      if(p.walk){const b=t*11;y+=Math.abs(Math.sin(b))*.1*p.walk;rz+=Math.sin(b)*.07*p.walk;parts.feet.forEach((f,i)=>{const a=Math.sin(b+i*PI);f.position.z=.12+a*.24*p.walk;f.position.y=.12*S.foot+Math.max(0,Math.cos(b+i*PI))*.16*p.walk;});armL+=Math.sin(b)*.5*p.walk;armR-=Math.sin(b)*.5*p.walk;}
      else parts.feet.forEach(f=>{f.position.z=lerp(f.position.z,.12,.2);f.position.y=lerp(f.position.y,.12*S.foot,.2);});
      if(p.arm)armL=armR=Math.max(armL,p.arm);
      mouth=Math.max(mouth,p.talk,p.openT);
      if(st.sick&&!p.sleeping){/* it sways, shivers and coughs now and then */rz+=Math.sin(t*1.1)*.055;rx+=.05;sad=1;happy=0;const q=t%6.5;if(q<.9&&!p.act){sq-=Math.abs(Math.sin(q*10.5))*.07;mouth=Math.max(mouth,Math.abs(Math.sin(q*10.5))*.6);}rz+=Math.sin(t*47)*.006;for(const m of parts.sweat){const k=(t*.35+(m.userData.o>0?.5:0))%1;m.position.y=m.userData.y-k*.34;m.material.opacity=k<.12?k*7:(1-k)*.95;}}
      p.sv+=(-p.squash*160-p.sv*13)*dt;p.squash+=p.sv*dt;sq+=p.squash;
      bodyG.scale.set(scl*(1-sq*.6),scl*(1+sq),scl*(1-sq*.6));bodyG.position.y=y*scl;bodyG.rotation.set(rx,ry,rz+p.lean);
      p.lx=lerp(p.lx,p.lookX,1-Math.exp(-dt*7));p.ly=lerp(p.ly,p.lookY,1-Math.exp(-dt*7));parts.torso.rotation.y=p.lx*.22;parts.torso.rotation.x=-p.ly*.1+p.sleep*.1;
      p.blink-=dt;if(p.blink<0){p.bl=.15;p.blink=1.8+Math.random()*3.6;}p.bl=Math.max(0,p.bl-dt);const closed=p.sleep>.6||(p.act==='tickle')||(p.act==='happy');const lid=closed?.03:p.bl>0?.08+Math.abs(p.bl-.075)*8:st.sick?.52:sad?.78:1;
      for(const q of parts.eyes){q.e.visible=!closed;q.lash.visible=closed;q.lash.rotation.z=p.sleep>.6?PI:0;q.e.scale.y=lerp(q.e.scale.y,lid,.6);q.pu.position.set(p.lx*.05*q.k,p.ly*.05*q.k,0);}
      for(const b of parts.brows){b.rotation.z=b.userData.s*(sad?-.42:.12);b.position.y=b.userData.y+(happy?.03:0)-(sad?.02:0);b.visible=p.sleep<.5;}
      p.open=lerp(p.open,mouth,1-Math.exp(-dt*22));parts.open.visible=p.open>.08;parts.open.scale.set(.6+p.open*.4,Math.max(.05,p.open),1);parts.smile.visible=p.open<=.08;parts.smile.rotation.z=sad?0:PI;parts.smile.position.y=sad?-.04:.03;
      parts.arms.forEach((a,i)=>{const s=i?1:-1,v=i?armR:armL;a.rotation.z=lerp(a.rotation.z,s*(.35+v+Math.sin(t*2.3+i)*.05),.35);a.rotation.x=lerp(a.rotation.x,p.act==='eat'?-.9:0,.2);});
      parts.ears.forEach((e,i)=>{const s=i?1:-1;e.rotation.z=-s*(.5+(sad?.7:0)+p.sleep*.5)+Math.sin(t*2+i)*.05-p.squash*s;});
      parts.sprout.rotation.z=Math.sin(t*1.8)*.12-rz*.8;parts.sprout.rotation.x=Math.cos(t*1.4)*.06-p.sv*.05;parts.tail.rotation.y=Math.sin(t*(happy?9:3))*(happy?.5:.18);parts.halo.material.opacity=.35+Math.sin(t*3)*.15;
      if(parts.ring)parts.ring.children.forEach((s,i)=>{const a=t*.7+i/9*PI*2;s.position.set(Math.cos(a)*S.A*1.35,Math.sin(t*1.3+i*1.7)*S.H*.7,Math.sin(a)*S.A*1.35);});
      if(parts.back&&parts.back.userData.flap)parts.back.userData.flap(t,p);},
    dispose(){free(root);}};
  pet.set(Object.assign({age:0,col:0,wear:{}},o));return pet;}

/* hats: unit = head radius near the top, y 0 = brim line */
const HATS={
  beanie:()=>bmesh(b=>{b.add(new T.SphereGeometry(.74,28,16,0,PI*2,0,PI/2),'#ff6b6b',0,.0,0,0,0,0,1,.95,1);b.tor(.71,.1,'#fff3e0',0,.03,0,PI/2);b.sph(.16,'#fff3e0',0,.76,0);}),
  cap:()=>bmesh(b=>{b.add(new T.SphereGeometry(.73,28,16,0,PI*2,0,PI/2),'#3d7bff',0,0,0,0,0,0,1,.82,1);b.add(new T.CylinderGeometry(.5,.5,.05,28),'#2456c9',0,.05,.62,.12,0,0,1.05,1,1);b.sph(.06,'#ffd84d',0,.6,0);b.box(.26,.2,.04,'#fff',0,.3,.66,.02,0,0,-.35);}),
  halo:()=>{const g=new T.Group();const m=new T.Mesh(new T.TorusGeometry(.5,.055,12,40),glow('#ffe07a',1.1));m.rotation.x=PI/2;m.position.y=.62;g.add(m);const s=sprite('#ffe58a',1.9,.45);s.position.y=.62;g.add(s);return g;},
  feather:()=>bmesh(b=>{b.tor(.68,.045,'#c9a25a',0,.06,0,PI/2);b.sph(.3,'#ffffff',.42,.62,.2,.42,1.5,.14,-.35);b.sph(.2,'#bcd4ff',.5,.86,.22,.4,1.3,.16,-.35);b.cyl(.014,.014,.75,'#c9a25a',.34,.4,.2,0,-.35);b.sph(.07,'#ffd84d',.24,.1,.62);}),
  party:()=>bmesh(b=>{b.cone(.44,1,'#a55bff',0,.6,0);b.tor(.42,.06,'#ffd84d',0,.13,0,PI/2);b.tor(.27,.03,'#7af0d0',0,.5,0,PI/2);b.sph(.13,'#ffd84d',0,1.13,0);}),
  flower:()=>bmesh(b=>{for(let i=0;i<9;i++){const a=i/9*PI*2,x=Math.cos(a)*.66,z=Math.sin(a)*.66,c=['#ff9ad0','#ffd84d','#fff','#9be8ff'][i%4];for(let k=0;k<5;k++){const q=k/5*PI*2;b.sph(.075,c,x+Math.cos(q)*.1,.12+Math.sin(q)*.1,z);}b.sph(.06,'#ffb02e',x*1.06,.12,z*1.06);}b.tor(.66,.045,'#58c26b',0,.08,0,PI/2);}),
  cowboy:()=>bmesh(b=>{b.cyl(1.1,1.02,.06,'#8a5a34',0,.05,0);b.cyl(.5,.66,.58,'#9c6a40',0,.34,0);b.cyl(.665,.67,.1,'#4a2c18',0,.12,0);b.sph(.08,'#ffd84d',0,.14,.66);}),
  chef:()=>bmesh(b=>{b.cyl(.62,.6,.36,'#ffffff',0,.18,0);for(let i=0;i<7;i++){const a=i/7*PI*2;b.sph(.3,'#ffffff',Math.cos(a)*.42,.52,Math.sin(a)*.42);}b.sph(.4,'#ffffff',0,.62,0);}),
  nonla:()=>bmesh(b=>{b.cone(1.12,.72,'#ecd9a0',0,.4,0);for(let i=1;i<6;i++)b.tor(1.12*i/6,.012,'#c9ab63',0,.77-.72*i/6,0,PI/2);b.cyl(1.12,1.12,.03,'#c9ab63',0,.04,0);}),
  grad:()=>bmesh(b=>{b.cyl(.62,.66,.3,'#27304f',0,.14,0);b.box(1.5,.06,1.5,'#27304f',0,.32,0,.02,.5);b.cyl(.02,.02,.4,'#ffd84d',.62,.16,.38);b.sph(.06,'#ffd84d',.62,-.05,.38);}),
  crown:()=>bmesh(b=>{b.cyl(.66,.6,.24,'#ffc933',0,.14,0);for(let i=0;i<8;i++){const a=i/8*PI*2;b.cone(.13,.34,'#ffc933',Math.cos(a)*.62,.4,Math.sin(a)*.62);b.sph(.055,['#ff4d6d','#4dd2ff','#7cf29a'][i%3],Math.cos(a)*.65,.16,Math.sin(a)*.65);b.sph(.05,'#fff2b0',Math.cos(a)*.62,.59,Math.sin(a)*.62);}},{metalness:.35,roughness:.3})};
const EYEW={
  round:k=>bmesh(b=>{for(const s of[-1,1])b.tor(.27*k,.03,'#4a2f1d',s*.36,0,.05,0,s*.25);b.box(.16,.035,.035,'#4a2f1d',0,.03,.12,.01);}),
  sun:k=>bmesh(b=>{for(const s of[-1,1])b.box(.5*k,.34*k,.05,'#15161f',s*.34,0,.08,.024,s*.22);b.box(.2,.05,.05,'#15161f',0,.08,.13,.01);for(const s of[-1,1])b.box(.14,.03,.01,'#8fb4ff',s*.34-.06,.07,.125,.004,s*.22,.4);},{roughness:.15}),
  star:k=>bmesh(b=>{const s=new T.Shape();for(let i=0;i<10;i++){const r=i%2?.17*k:.33*k,a=i/10*PI*2+PI/2;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}s.closePath();const h=new T.Path();h.absarc(0,0,.13*k,0,PI*2,true);s.holes.push(h);const g=new T.ExtrudeGeometry(s,{depth:.04,bevelEnabled:false});for(const q of[-1,1])b.add(g,'#ffcf3d',q*.36,0,.06,0,q*.25,0);b.box(.14,.035,.035,'#ffcf3d',0,0,.13,.01);},{roughness:.3})};
const NECK={
  scarf:(w)=>bmesh(b=>{b.tor(w*1.0,.1,'#ff5964',0,0,0,PI/2);b.box(.2,.46,.08,'#ff5964',.24,-.24,w*.98,.03,.2,-.1);b.box(.2,.07,.085,'#fff3e0',.255,-.38,w*1.0,.02,.2,-.1);}),
  bow:(w)=>bmesh(b=>{b.sph(.07,'#d72e5c',0,-.02,w+.05);for(const s of[-1,1])b.add(new T.ConeGeometry(.14,.26,18),'#ff4f7d',s*.16,-.02,w+.03,0,0,s*PI/2,1,1,.5);}),
  gold:(w)=>bmesh(b=>{b.tor(w*1.02,.035,'#ffc933',0,-.02,0,PI/2+.08);b.sph(.11,'#ffe07a',0,-.14,w*1.02+.03,1,1,.4);},{metalness:.5,roughness:.25}),
  cape:(w,S)=>bmesh(b=>{b.tor(w*1.0,.06,'#ffd84d',0,0,0,PI/2);const g=new T.CylinderGeometry(w*.98,w*1.5,S.H*1.15,24,1,true,PI*.62,PI*.76);b.add(g,'#c4314b',0,-S.H*.56,-.04);},{side:T.DoubleSide})};
const BACK={
  bag:(S)=>bmesh(b=>{b.box(.78*S.A,.8*S.A,.36,'#ff9d3d',0,-.05,-.18,.12);b.box(.5*S.A,.32*S.A,.14,'#e07b1c',0,-.2,-.4,.06);b.box(.5*S.A,.12,.1,'#e07b1c',0,.22*S.A,-.36,.04);}),
  balloon:(S)=>{const g=new T.Group();const cs=['#ff5d73','#ffd84d','#5db8ff'];cs.forEach((c,i)=>{const m=bmesh(b=>{b.sph(.3,c,0,0,0,1,1.18,1);b.cone(.06,.08,c,0,-.38,0);},{roughness:.25});const x=(i-1)*.42,y=S.H*1.35+(i%2)*.3;m.position.set(x,y,-.1);g.add(m);g.add(bmesh(b=>b.cyl(.008,.008,y,'#fff',x*.5,y*.45,-.05,0,-Math.atan2(x,y)*1),{cast:false}));});g.userData.flap=t=>{g.rotation.z=Math.sin(t*1.1)*.05;};return g;},
  wings:(S)=>{const g=new T.Group();const w=[-1,1].map(s=>{const pv=new T.Group();pv.add(bmesh(b=>{for(let i=0;i<5;i++)b.sph(.3-.03*i,'#ffffff',s*(.24+i*.2),.24-.06*i*i*.6+.1,0,1.15,.62,.16,s*(.5-i*.22));for(let i=0;i<3;i++)b.sph(.2,'#dff1ff',s*(.22+i*.16),.02-.05*i,.03,1,.55,.16,s*.3);},{roughness:.6}));g.add(pv);return pv;});g.position.y=.2;g.scale.setScalar(1.15);g.userData.flap=(t,p)=>{const f=p.fly?14:2.6,a=p.fly?.6:.22;w[0].rotation.y=Math.sin(t*f)*a+.35;w[1].rotation.y=-w[0].rotation.y;};return g;}};

/* ---------- stage: one renderer shared by the house, the street and the mini games ---------- */
class Stage{constructor(box){this.box=box;const r=this.r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});r.outputEncoding=T.sRGBEncoding;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;this.touch=matchMedia('(pointer:coarse)').matches;r.setPixelRatio(Math.min(devicePixelRatio||1,this.touch?1.75:2));box.appendChild(r.domElement);r.domElement.className='ob-cv';this.cur=null;this.on=false;this.last=0;this.loop=this.loop.bind(this);
    this.ro=new ResizeObserver(()=>this.size());this.ro.observe(box);this.size();const el=r.domElement,at=e=>{const q=el.getBoundingClientRect();return{x:(e.clientX-q.left)/q.width*2-1,y:-((e.clientY-q.top)/q.height*2-1),px:e.clientX-q.left,py:e.clientY-q.top,id:e.pointerId};};
    el.addEventListener('pointerdown',e=>{try{el.setPointerCapture(e.pointerId);}catch(_){}this.down=true;if(this.cur&&this.cur.down)this.cur.down(at(e));});el.addEventListener('pointermove',e=>{if(this.cur&&this.cur.move)this.cur.move(at(e),this.down);});
    const up=e=>{if(!this.down)return;this.down=false;if(this.cur&&this.cur.up)this.cur.up(at(e));};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);}
  size(){const w=Math.max(2,this.box.clientWidth),h=Math.max(2,this.box.clientHeight);this.w=w;this.h=h;this.r.setSize(w,h,false);if(this.cur)this.fit(this.cur);}
  fit(s){const c=s.cam;c.aspect=this.w/this.h;const base=s.fov||40,need=s.wide||3.4;/* tall phones: open the view until 'wide' metres fit at the subject */
    const d=s.dist||6,f=2*Math.atan(need/2/d/c.aspect)*180/PI;c.fov=clamp(Math.max(base,f),20,78);/* pad = part of the height covered by buttons at the bottom: the picture moves up by half of it */if(s.pad)c.setViewOffset(this.w,this.h,0,Math.round(Math.min(s.pad*this.h,240)*.5),this.w,this.h);else if(c.view)c.clearViewOffset();c.updateProjectionMatrix();if(s.resize)s.resize(this.w,this.h);}
  show(s){const o=this.cur;this.cur=s;s.stage=this;this.fit(s);if(o&&o!==s&&!o.keep&&o.dispose)o.dispose();if(!this.on)this.draw(0);}
  start(){if(this.on)return;this.on=true;this.last=performance.now();requestAnimationFrame(this.loop);}
  stop(){this.on=false;}
  loop(t){if(!this.on)return;requestAnimationFrame(this.loop);const dt=Math.max(0,Math.min(.05,(t-this.last)/1000));/* the first frame's clock can be earlier than start() */this.last=t;this.draw(dt);}
  draw(dt){const s=this.cur;if(!s)return;if(s.update)s.update(dt);if(this.cur)this.r.render(this.cur.scene,this.cur.cam);}
  photo(){this.draw(0);return this.r.domElement.toDataURL('image/jpeg',.92);}}

/* ---------- the house ---------- */
/* four looks per room (level 0..3): wall, lower wall, floor, accent */
const LOOK={play:[['#ffe3c2','#f6c99a','#d9a36c','#ff8f6b'],['#c8ecff','#8fcdf2','#e3b98a','#ffb545'],['#d9ccff','#a991ee','#caa37c','#ff7fb0'],['#bfe2ff','#eef7ff','#e9f0fb','#ffd75e']],
  kitchen:[['#fff0cf','#ffd98a','#d8b48c','#ff7a59'],['#d3f5e0','#8fdcb2','#e6d3b8','#ff9c45'],['#ffd8dc','#f59aa8','#efe3d6','#5cc0a8'],['#cfe6ff','#f3f9ff','#e9f0fb','#ffd75e']],
  closet:[['#ffdbe6','#f7adc6','#cf9f7e','#c86bff'],['#e7dcff','#bfa4f5','#d9b48f','#ff8ac0'],['#ffe9c9','#f2c078','#8f5f45','#e24a6b'],['#d4e4ff','#f5faff','#e9f0fb','#ffd75e']],
  bed:[['#c9d0ff','#99a5ee','#b98f76','#ffd166'],['#bfe0f5','#7db4dd','#c79c78','#ffb3c7'],['#4b4f8f','#363a70','#7a5a58','#ffe08a'],['#8fb0ff','#e6eeff','#e9f0fb','#ffd75e']],
  bath:[['#d6f4f7','#8fd9e3','#bfe3ea','#ff9f7a'],['#d9f7dc','#93dba0','#d6ead6','#ffcf4d'],['#ffe0ea','#f7a8c4','#f3dbe5','#6fc7ff'],['#cfe6ff','#f3f9ff','#e9f0fb','#ffd75e']]};
const isNight=()=>{const h=new Date().getHours();return h<6||h>=18;};
function windowMesh(w,h,frame='#ffffff'){const g=new T.Group(),nt=isNight();const tx=canvasTex(256,256,(x,W,H)=>{const q=x.createLinearGradient(0,0,0,H);(nt?['#141a4d','#3b3f8f','#8a6bb0']:['#58b6ff','#a9dcff','#fff2cf']).forEach((c,i)=>q.addColorStop(i/2,c));x.fillStyle=q;x.fillRect(0,0,W,H);
    if(nt){x.fillStyle='#fff';for(let i=0;i<40;i++){x.globalAlpha=.3+.7*((i*37)%10)/10;x.beginPath();x.arc((i*83)%W,(i*47)%170,1+(i%3)*.7,0,7);x.fill();}x.globalAlpha=1;x.fillStyle='#fff3c4';x.beginPath();x.arc(186,62,24,0,7);x.fill();x.fillStyle='#262b6b';x.beginPath();x.arc(176,56,20,0,7);x.fill();}
    else{x.fillStyle='rgba(255,255,255,.92)';for(const[a,b,s]of[[60,70,1],[170,110,.8]])for(const[c,d,r]of[[0,0,20],[22,-8,24],[46,2,18],[22,8,22]]){x.beginPath();x.arc(a+c*s,b+d*s,r*s,0,7);x.fill();}}
    x.fillStyle=nt?'#1d2a52':'#6fca72';x.beginPath();x.moveTo(0,H);x.lineTo(0,205);x.quadraticCurveTo(70,165,140,205);x.quadraticCurveTo(200,175,W,200);x.lineTo(W,H);x.fill();});
  const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tx}));g.add(p);g.add(bmesh(b=>{const k=.09;b.box(w+k*2,k,.12,frame,0,h/2+k/2,.03,.03);b.box(w+k*2.8,k*1.2,.24,frame,0,-h/2-k/2,.08,.03);for(const s of[-1,1])b.box(k,h+k,.12,frame,s*(w/2+k/2),0,.03,.03);b.box(.045,h,.05,frame,0,0,.02,.01);b.box(w,.045,.05,frame,0,.05,.02,.01);}));return g;}
function curtain(b,x,y,z,h,c){for(let i=0;i<5;i++)b.cyl(.055,.075,h,c,x+(i-2)*.075,y,z+(i%2)*.03,0,0,12);}
function plant(b,x,z,s=1,pot='#e07b53'){b.cyl(.17*s,.12*s,.28*s,pot,x,.14*s,z);b.cyl(.18*s,.18*s,.04*s,pot,x,.28*s,z);for(let i=0;i<9;i++){const a=i*2.4,r=.1+.018*i;b.add(new T.SphereGeometry(.2*s,12,8),i%2?'#3fa45b':'#5cc27a',x+Math.cos(a)*r*s,(.44+.055*i)*s,z+Math.sin(a)*r*s,Math.sin(a)*.6,0,-Math.cos(a)*.7,.42,1.05,.2);}}
function room(name,lvl,age){
  const R=lvl>3&&window.OurbiRooms,th=R&&R.TH[lvl],scene=new T.Scene(),L=th?[th.bg,th.bg,th.bg,th.bg]:LOOK[name][clamp(lvl|0,0,3)],[wall,low,floor,acc]=L,cloud=lvl>=3;/* styles 4 to 9 are drawn by ourbi-rooms.js */scene.background=C(wall);const cam=new T.PerspectiveCamera(36,1,.1,60);
  const li=lights(scene,th?{hemi:th.h,dir:th.d,sun:th.sun,sky:th.sky,ground:th.ground}:{hemi:.6,dir:.7}),h0=th?th.h:.6,d0=th?th.d:.7;const g=new T.Group();scene.add(g);const W=7.6,H=3.7,D=2.1;let deco=null;
  if(th)deco=R.build(name,lvl,{scene,g});else{
  const shell=bmesh(b=>{b.box(W+6,.2,8,floor,0,-.1,1.6,.01);
    if(!cloud&&name!=='bath'&&name!=='kitchen')for(let i=-9;i<=9;i++)b.box(.018,.004,8,'#8a5d3b',i*.62,.001,1.6,.001);
    if(name==='bath'||name==='kitchen')for(let i=-9;i<=9;i++)for(let k=-3;k<8;k++)if((i+k)&1)b.box(.6,.006,.6,'#ffffff',i*.6,.001,k*.6-.3,.002);
    b.box(W+6,H,.2,wall,0,H/2,-D-.1,.01);b.box(W+6,.95,.06,low,0,.47,-D+.02,.01);b.box(W+6,.07,.1,'#ffffff',0,.97,-D+.04,.02);b.box(W+6,.14,.1,'#ffffff',0,.07,-D+.05,.02);
    if(name==='bath')for(let i=-12;i<=12;i++)b.box(.012,1.9,.02,'#ffffff',i*.42,1.95,-D+.005,.002);
    if(cloud)for(let i=0;i<26;i++){const x=(i%13-6)*.85+(i>12?.4:0);b.sph(.42,'#ffffff',x,-.12+(i%3)*.05,-D+.25+(i>12?.35:0),1,.62,.8);}
  },{cast:false});g.add(shell);
  const things=bmesh(b=>{
    if(name==='play'){/* sofa, shelf, arcade, rug, toys */
      b.box(1.75,.42,.8,acc,-2.35,.32,-1.45,.12);b.box(1.75,.75,.26,acc,-2.35,.72,-1.8,.12);for(const s of[-1,1])b.box(.28,.62,.84,acc,-2.35+s*.92,.42,-1.45,.12);b.box(.5,.42,.16,'#fff3d6',-2.75,.72,-1.58,.07,.1,.2);b.box(.46,.4,.16,'#7fd6c2',-1.95,.72,-1.58,.07,-.1,-.15);
      b.box(.95,1.75,.7,'#5b46d6',2.45,.88,-1.62,.07);b.box(.74,.6,.06,'#141233',2.45,1.3,-1.25,.03,0,0,-.12);b.box(.95,.1,.42,'#3d2fa3',2.45,.9,-1.16,.04,0,0,.25);b.sph(.06,'#ff4d6d',2.25,1.04,-1.1);b.cyl(.015,.015,.12,'#ddd',2.25,.97,-1.12);for(let i=0;i<3;i++)b.cyl(.045,.045,.05,['#ffd84d','#5df2a0','#5db8ff'][i],2.45+i*.13,.97,-1.12+0,.25);b.box(.95,.26,.5,'#ffcf3d',2.45,1.82,-1.55,.06);
      b.cyl(1.55,1.55,.035,lvl>=2?'#fff0f7':'#fff6e4',0,.018,.15,0,0,56);b.tor(1.42,.03,acc,0,.036,.15,PI/2);b.tor(1.05,.02,'#7fd6c2',0,.036,.15,PI/2);
      b.box(1.2,.07,.3,'#b5835a',.95,2.02,-1.93,.02);for(let i=0;i<4;i++)b.box(.13,.3+.06*(i%2),.2,['#ff7a7a','#5db8ff','#ffd84d','#7ad67f'][i],.5+i*.145,2.22,-1.93,.02);b.sph(.13,'#c99bff',1.2,2.18,-1.93);b.sph(.08,'#c99bff',1.2,2.35,-1.93);for(const s of[-1,1])b.sph(.035,'#c99bff',1.2+s*.06,2.42,-1.93);
      b.box(.28,.28,.28,'#ff7a7a',1.55,.14,.75,.04,.4);b.box(.28,.28,.28,'#5db8ff',1.92,.14,.62,.04,-.2);b.box(.28,.28,.28,'#ffd84d',1.72,.42,.7,.04,.15);
      if(lvl>=1)plant(b,-3.5,-1.3,1.25);if(lvl>=2){for(let i=0;i<15;i++){const x=-3.4+i*.49;b.sph(.055,['#ffd84d','#ff8ac0','#7ae0ff'][i%3],x,3.05-Math.sin(i/14*PI*3)*.0-Math.abs(Math.sin(i*.63))*.18,-1.95);}}}
    else if(name==='kitchen'){b.box(3.1,.9,.7,'#ffffff',-1.75,.45,-1.68,.04);b.box(3.2,.08,.78,'#8b6748',-1.75,.93,-1.66,.03);for(let i=0;i<4;i++){b.box(.68,.7,.03,acc,-2.9+i*.76,.46,-1.32,.02);b.sph(.03,'#fff',-2.66+i*.76,.62,-1.29);}
      b.box(3.1,.72,.36,acc,-1.75,2.5,-1.9,.04);for(let i=0;i<4;i++)b.box(.7,.62,.03,'#ffffff',-2.9+i*.76,2.5,-1.71,.02);
      b.box(1,.05,.5,'#23242f',-2.5,.99,-1.62,.02);for(const x of[-2.72,-2.3])b.tor(.12,.02,'#ff6b4a',x,1.02,-1.62,PI/2);b.cyl(.17,.15,.2,'#d94b4b',-2.3,1.13,-1.62);b.cyl(.18,.18,.03,'#a33',-2.3,1.24,-1.62);b.sph(.03,'#fff',-2.3,1.28,-1.62);b.box(.34,.02,.05,'#23242f',-2.0,1.16,-1.62,.008);
      b.box(1.1,2.15,.8,lvl>=2?'#ffb3bd':'#e8f1f5',2.35,1.08,-1.62,.1);b.box(1.02,.03,.02,'#9fb2bd',2.35,1.45,-1.215,.005);b.box(.05,.4,.06,'#8d9aa5',1.98,1.75,-1.19,.02);b.box(.05,.5,.06,'#8d9aa5',1.98,1.05,-1.19,.02);b.sph(.06,'#ff7a7a',2.55,1.75,-1.21,1,1,.3);b.sph(.06,'#ffd84d',2.7,1.6,-1.21,1,1,.3);
      b.cyl(.55,.55,.06,'#b5835a',2.15,.62,.1);b.cyl(.07,.09,.6,'#8b6748',2.15,.3,.1);b.cyl(.3,.3,.03,'#8b6748',2.15,.02,.1);b.cyl(.2,.12,.12,'#fff',2.15,.71,.1);b.sph(.08,'#ff5a5a',2.1,.8,.1);b.sph(.08,'#ffd84d',2.22,.8,.06);b.sph(.075,'#7ad67f',2.17,.8,.18);
      if(lvl>=1)plant(b,-.55,-1.6,.55,'#fff');if(lvl>=1){b.cyl(.012,.012,.7,'#555',0,3.3,-.6);b.add(new T.ConeGeometry(.32,.3,28,1,true),acc,0,2.86,-.6);}if(lvl>=2)for(let i=0;i<5;i++)b.cyl(.06,.06,.14,['#ff7a7a','#ffd84d','#7ad67f','#5db8ff','#c99bff'][i],-1.4+i*.17,1.04,-1.75);}
    else if(name==='closet'){b.box(2.2,2.5,.62,'#a8704b',-2.15,1.25,-1.72,.05);b.box(2.0,2.28,.04,'#5e3a27',-2.15,1.27,-1.42,.02);b.cyl(.025,.025,2,'#e8d3a8',-2.15,2.12,-1.34,0,PI/2);
      ['#ff7a7a','#5db8ff','#ffd84d','#7ad67f','#c99bff','#ff9ad0'].forEach((c,i)=>{const x=-2.95+i*.32;b.box(.24,.62,.1,c,x,1.72,-1.33,.05,.5);b.tor(.05,.01,'#eee',x,2.1,-1.33);});b.box(.55,.22,.3,'#fff',-2.65,.3,-1.3,.03);b.box(.5,.2,.3,acc,-1.7,.3,-1.3,.03);b.box(.4,.18,.26,'#7fd6c2',-1.72,.49,-1.3,.03);
      b.add(new T.CylinderGeometry(.62,.62,.07,40),'#ffcf3d',2.2,1.45,-1.86,PI/2,0,0,1,1,1.55);b.add(new T.CylinderGeometry(.55,.55,.08,40),'#cfeaff',2.2,1.45,-1.85,PI/2,0,0,1,1,1.6);b.box(.7,.1,.4,'#ffcf3d',2.2,.42,-1.8,.04);b.box(.1,.42,.1,'#ffcf3d',2.2,.2,-1.8,.03);
      b.cyl(1.05,1.12,.1,'#ffffff',0,.05,0,0,0,56);b.tor(1.07,.03,acc,0,.09,0,PI/2);
      b.box(1,.5,.5,acc,3.1,.28,-.7,.1);if(lvl>=1)plant(b,-3.6,-1,1.1,'#fff');if(lvl>=2)for(let i=0;i<8;i++){const a=i/8*PI*2;b.sph(.055,'#fff4c2',2.2+Math.cos(a)*.7,1.45+Math.sin(a)*1.02,-1.8);}}
    else if(name==='bed'){b.box(2.2,.3,1.5,'#a8704b',1.75,.2,-1.15,.06);b.box(2.1,.26,1.42,'#ffffff',1.75,.44,-1.15,.1);b.box(.16,1.15,1.6,'#a8704b',2.86,.6,-1.15,.07);b.box(.16,.62,1.6,'#a8704b',.65,.32,-1.15,.07);b.box(.55,.2,.95,'#fff8e8',2.42,.62,-1.15,.09);
      b.box(.5,.5,.46,'#c58d62',3.35,.25,-.4,.05);b.sph(.03,'#ffd84d',3.35,.3,-.16);b.cyl(.09,.12,.05,'#fff',3.35,.53,-.4);b.cyl(.02,.02,.26,'#fff',3.35,.68,-.4);
      b.cyl(1.05,1.05,.03,'#fff0f7',-.35,.016,.35,0,0,48);b.tor(.94,.025,acc,-.35,.032,.35,PI/2);
      if(lvl>=1){b.sph(.2,'#d99a6b',-3.05,.2,-1.3);b.sph(.15,'#d99a6b',-3.05,.48,-1.28);for(const s of[-1,1]){b.sph(.055,'#d99a6b',-3.05+s*.12,.6,-1.28);b.sph(.07,'#d99a6b',-3.05+s*.18,.22,-1.12);}b.sph(.055,'#fff0dc',-3.05,.45,-1.15);}
      if(lvl>=2)for(let i=0;i<13;i++)b.sph(.04,'#fff0a8',-3.2+i*.54,3.0-Math.abs(Math.sin(i*.9))*.25,-1.98);}
    else if(name==='bath'){b.box(2.5,.62,1.05,'#ffffff',1.75,.36,-1.42,.22);b.box(2.2,.04,.76,'#9fe3f2',1.75,.62,-1.42,.02);for(const x of[.85,2.65])for(const z of[-1.75,-1.1])b.sph(.07,'#ffcf3d',x,.05,z);b.cyl(.035,.035,1.7,'#c9d4da',2.95,1.45,-1.8);b.cyl(.03,.03,.5,'#c9d4da',2.72,2.28,-1.8,0,PI/2);b.cyl(.06,.18,.1,'#c9d4da',2.48,2.2,-1.8);
      b.sph(.12,'#ffd84d',1.4,.72,-1.35,1.2,.9,1);b.sph(.08,'#ffd84d',1.3,.86,-1.35);b.cone(.03,.06,'#ff8a3d',1.2,.86,-1.35,0,PI/2);
      b.box(.52,.42,.62,'#ffffff',-2.85,.22,-1.4,.14);b.cyl(.3,.24,.12,'#ffffff',-2.85,.46,-1.28);b.tor(.23,.05,acc,-2.85,.54,-1.26,PI/2);b.box(.56,.6,.22,'#ffffff',-2.85,.72,-1.86,.06);b.box(.12,.04,.04,'#c9d4da',-2.68,.9,-1.73,.01);
      b.box(1,.1,.5,'#ffffff',-1.35,.88,-1.78,.04);b.cyl(.08,.13,.85,'#ffffff',-1.35,.42,-1.82);b.cyl(.3,.2,.14,'#eafcff',-1.35,.92,-1.74);b.cyl(.02,.02,.2,'#c9d4da',-1.35,1.04,-1.95);b.box(1,.05,.08,'#ffcf3d',-1.35,2.42,-2.03,.02);b.box(.92,1.1,.04,'#cdefff',-1.35,1.83,-2.05,.02);b.box(1.04,1.22,.03,'#ffffff',-1.35,1.83,-2.07,.02);
      b.cyl(1.0,1.0,.03,'#ffffff',0,.016,.2,0,0,48);b.tor(.86,.03,acc,0,.03,.2,PI/2);if(lvl>=1){b.box(.5,.05,.3,'#b5835a',-3.6,1.5,-1.9,.02);b.cyl(.06,.06,.2,'#ff9ad0',-3.72,1.62,-1.9);b.cyl(.05,.05,.24,'#7ad67f',-3.55,1.64,-1.9);}if(lvl>=2)plant(b,-3.7,-1.1,1.1,'#fff');}
  });g.add(things);
  if(name==='play'||name==='bed'){const w=windowMesh(name==='play'?1.35:1.25,1.25);w.position.set(name==='play'?-1.15:1.6,name==='play'?2.05:2.15,-D+.06);if(name==='play')w.position.x=-2.35;w.position.y=name==='play'?2.15:2.2;g.add(w);g.add(bmesh(b=>{const x=w.position.x;for(const s of[-1,1])curtain(b,x+s*.9,2.12,-D+.18,1.6,acc);b.cyl(.025,.025,2.3,'#c99a5b',x,2.95,-D+.2,0,PI/2);}));}
  if(name==='kitchen'){const w=windowMesh(.95,.85);w.position.set(.55,2.1,-D+.06);g.add(w);}
  }
  const S={scene,cam,fov:33,dist:6.1,wide:3.3,name,g,li,fx:new Fx(scene),t:0};
  if(name==='bed'){/* height chart on the wall and the lamp */
    const top=1.95,cw=.62;const tex=canvasTex(256,820,(x,W2,H2)=>{x.fillStyle='#fff8e6';x.fillRect(0,0,W2,H2);x.fillStyle='#8fe3c4';x.fillRect(0,0,26,H2);const y=cm=>H2-cm/90/top*H2;x.font='700 30px "Space Grotesk",sans-serif';x.textAlign='left';
        for(let cm=0;cm<=170;cm+=5){const big=cm%20===0;x.fillStyle='#6b5a4a';x.fillRect(26,y(cm)-2,big?70:36,big?5:3);if(big&&cm)x.fillText(cm,104,y(cm)+11);}
        for(let a=0;a<=age;a+=10){const yy=y(cmOf(a));x.fillStyle='#ff6b8a';x.beginPath();x.arc(206,yy,9,0,7);x.fill();}});
    const ch=new T.Mesh(new T.PlaneGeometry(cw,top),new T.MeshStandardMaterial({map:tex,roughness:.9}));ch.position.set(-1.75,top/2+.02,-D+(th?.17:.09));ch.receiveShadow=true;g.add(ch);
    const ar=bmesh(b=>{b.box(.78,.05,.12,'#ff4d7a',0,0,0,.02);b.cone(.07,.14,'#ff4d7a',.44,0,0,0,PI/2);});ar.position.set(-1.7,heightOf(age),-D+(th?.24:.16));g.add(ar);S.mark=ar;S.resize=(w,h)=>{const nx=w<h*.75?.5:0;ch.position.x=-1.75+nx;ar.position.x=-1.7+nx;};
    const sh=new T.Mesh(new T.ConeGeometry(.24,.26,28,1,true),new T.MeshStandardMaterial({color:C('#ffd98a'),emissive:C('#ffb84d'),emissiveIntensity:.9,side:T.DoubleSide}));sh.position.set(3.35,.9,-.4);g.add(sh);const pl=new T.PointLight(0xffc67a,.5,5,2);pl.position.set(3.1,1,-.1);scene.add(pl);S.lamp={sh,pl};
    const bl=bmesh(b=>{b.box(1.3,.24,1.5,'#7f8cf0',0,0,0,.11);for(let i=0;i<7;i++)b.sph(.06,'#fff3b0',-.5+(i%4)*.3,.115,-.45+(i>3?.55:0)+(i%2)*.2,1,.2,1);});bl.position.set(1.35,.66,-1.15);bl.visible=false;g.add(bl);S.blanket=bl;S.bedPos=V(1.95,.6,-1.15);
    S.night=on=>{S.dark=on;};S.dk=0;S.dark=false;}
  if(name==='bath'){S.foam=new T.Group();scene.add(S.foam);S.foamN=0;const fm=new T.MeshStandardMaterial({color:0xffffff,roughness:.25,transparent:true,opacity:.93});S.addFoam=p=>{if(S.foam.children.length>70)return false;const m=new T.Mesh(new T.SphereGeometry(1,12,9),fm),r=.045+Math.random()*.07;m.scale.setScalar(r);m.position.copy(p);m.userData={r,v:0};S.foam.add(m);return true;};
    const dg=new T.BufferGeometry(),n=130,ps=new Float32Array(n*3);for(let i=0;i<n;i++){const a=Math.random()*7,r=Math.random()*.55;ps[i*3]=Math.cos(a)*r;ps[i*3+1]=Math.random()*2.7;ps[i*3+2]=Math.sin(a)*r;}dg.setAttribute('position',new T.BufferAttribute(ps,3));const rain=new T.Points(dg,new T.PointsMaterial({color:C('#8fdcff'),size:.055,transparent:true,opacity:.85,map:dotTex(),depthWrite:false}));rain.visible=false;scene.add(rain);const hd=bmesh(b=>{b.cyl(.1,.34,.16,'#dfe8ec',0,0,0);b.cyl(.035,.035,1.4,'#c9d4da',0,.75,0);});hd.position.set(0,2.75,.05);hd.visible=false;scene.add(hd);S.rain=rain;S.shower=on=>{rain.visible=hd.visible=on;S.raining=on;};}
  S.attach=pet=>{S.pet=pet;scene.add(pet.root);pet.root.position.set(0,name==='closet'?.1:0,name==='play'?.2:.1);pet.root.rotation.set(0,0,0);S.sh=blobShadow(.9);scene.add(S.sh);S.home=pet.root.position.clone();S.goal=S.home.clone();S.rot=0;S.tilt=0;};
  const look=V(0,1,0),aim=V(0,0,0);S.zoom=0;
  S.update=dt=>{S.t+=dt;const p=S.pet;if(p){const h=p.height;/* the camera stays almost still, so growing is visible */const zf=S.zoom,ph=S.stage&&S.stage.h>S.stage.w*1.15;aim.set(p.root.position.x*(S.focus?.92:.12),lerp(ph?.95:1.02,h*.55,.3+zf*.4)-(ph?.12:.1),0);if(S.first!==1){look.copy(aim);S.first=1;}look.lerp(aim,1-Math.exp(-dt*4));
      cam.position.set(look.x*.9+Math.sin(S.t*.25)*.05,look.y+.62,6.05-(1-h/1.9)*1.35-zf*1.2);cam.lookAt(look.x,look.y+.02,0);
      const r=p.root,d=S.goal.clone().sub(r.position),m=d.length();if(m>.03){const st=Math.min(m,dt*1.9);r.position.addScaledVector(d.normalize(),st);p.pose.walk=lerp(p.pose.walk,1,.2);const fa=Math.atan2(S.goal.x-r.position.x,S.goal.z-r.position.z);r.rotation.y=lerp(r.rotation.y,m>.12?fa*.8:S.rot,.15);}else{p.pose.walk=lerp(p.pose.walk,0,.25);if(p.pose.walk<.02)p.pose.walk=0;r.rotation.y=lerp(r.rotation.y,S.rot,.1);}
      r.rotation.z=lerp(r.rotation.z,S.tilt,.08);S.sh.position.set(r.position.x,r.position.y+.014,r.position.z);const k=h*.62;S.sh.scale.setScalar(k*1.0);S.sh.visible=!S.tilt;p.update(dt);}
    S.fx.update(dt);if(deco)deco.on(S.t);
    if(name==='bed'){S.dk=lerp(S.dk,S.dark?1:0,1-Math.exp(-dt*3));li.h.intensity=lerp(h0,.13,S.dk);li.d.intensity=lerp(d0,.08,S.dk);if(deco)deco.dim(S.dk);li.h.color.copy(C('#ffffff')).lerp(C('#6f86ff'),S.dk);S.lamp.pl.intensity=lerp(.5,0,S.dk);S.lamp.sh.material.emissiveIntensity=lerp(.9,.02,S.dk);scene.background=C(wall).multiplyScalar(lerp(1,.16,S.dk));S.blanket.visible=S.dark&&p&&p.height<.75&&S.goal.y>.3&&p.root.position.distanceTo(S.goal)<.12;/* bigger pets are thicker than the blanket */}
    if(name==='bath'){if(S.raining){const a=S.rain.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-dt*4.6;if(y<0)y+=2.7;a.setY(i,y);}a.needsUpdate=true;}
      for(let i=S.foam.children.length-1;i>=0;i--){const m=S.foam.children[i];if(S.raining){m.userData.v+=dt*(1.5+m.userData.r*20);m.position.y-=m.userData.v*dt;m.scale.multiplyScalar(1-dt*.9);if(m.position.y<.02||m.scale.x<.012){S.foam.remove(m);m.geometry.dispose();}}else m.scale.setScalar(m.userData.r*(1+Math.sin(S.t*3+i)*.05));}}};
  const ray=new T.Raycaster();S.hit=q=>{if(!S.pet)return null;ray.setFromCamera(q,cam);const h=ray.intersectObject(S.pet.root,true).filter(x=>x.object.isMesh)[0];if(!h)return null;const v=h.point.clone();S.pet.root.worldToLocal(v);return{p:h.point,y:v.y/S.pet.height};};
  S.keep=false;S.dispose=()=>{if(S.pet)scene.remove(S.pet.root);free(scene);};return S;}

/* food pieces that fly to the mouth */
const FOOD={apple:b=>{b.sph(.5,'#ff4d4d',0,0,0,1,.92,1);b.cyl(.03,.03,.25,'#6b4326',0,.52,0);b.sph(.16,'#58c26b',.15,.58,0,1.2,.35,.7,.4);},banhmi:b=>{b.sph(.5,'#e0a04e',0,0,0,1.25,.5,.5);b.box(.95,.12,.42,'#7ad67f',0,.1,.08,.04);b.box(.9,.1,.4,'#ff8a7a',0,.17,.1,.04);b.sph(.42,'#edb463',0,.22,-.04,1.3,.36,.55);},milk:b=>{b.box(.55,.75,.55,'#ffffff',0,-.05,0,.04);b.box(.56,.3,.56,'#5db8ff',0,-.1,0,.02);b.add(new T.CylinderGeometry(.02,.4,.3,4),'#eef6ff',0,.46,0,0,PI/4,0);},melon:b=>{b.add(new T.CylinderGeometry(.62,.62,.2,28,1,false,0,PI),'#3fa45b',0,.2,0,PI/2,0,PI/2);b.add(new T.CylinderGeometry(.54,.54,.22,28,1,false,0,PI),'#ff5a6b',0,.2,0,PI/2,0,PI/2);},ice:b=>{b.cone(.26,.7,'#e0a860',0,-.25,0,PI);b.sph(.32,'#ff9ad0',0,.22,0);b.sph(.26,'#fff3c4',0,.52,0);b.sph(.07,'#ff3b5c',0,.8,0);},sushi:b=>{b.box(.8,.34,.45,'#ffffff',0,-.05,0,.14);b.box(.86,.16,.47,'#ff8a5c',0,.18,0,.07);b.box(.16,.55,.5,'#20352b',0,.02,0,.03);},pho:b=>{b.cyl(.58,.32,.42,'#ffffff',0,0,0);b.cyl(.53,.53,.03,'#e9b872',0,.2,0);for(let i=0;i<5;i++)b.tor(.12+.06*i,.022,'#fff6e0',0,.22,0,PI/2);b.box(.22,.03,.14,'#a8564a',.15,.25,.12,.01,.4);b.sph(.05,'#58c26b',-.15,.25,.1);b.sph(.05,'#58c26b',-.05,.25,-.18);b.sph(.05,'#ff4d4d',.2,.25,-.12);},cake:b=>{b.cyl(.52,.52,.36,'#ffe3c2',0,-.1,0);b.cyl(.54,.54,.16,'#ff9ad0',0,.13,0);for(let i=0;i<7;i++){const a=i/7*PI*2;b.sph(.09,'#ffffff',Math.cos(a)*.4,.24,Math.sin(a)*.4);}b.sph(.1,'#ff3b5c',0,.28,0);b.cyl(.025,.025,.3,'#5db8ff',.12,.42,.1);}};
const foodMesh=k=>bmesh(FOOD[k]||FOOD.apple,{roughness:.55});

/* ---------- the egg: a mother bird drops it, a leaf slows the fall, it lands in a nest ---------- */
function eggGeo(){const g=new T.SphereGeometry(1,40,30),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),k=1-y*.16;p.setXYZ(i,p.getX(i)*k*.78,y,p.getZ(i)*k*.78);}g.computeVertexNormals();return g;}
function eggTex(prog,col){const[c0,c1,c2]=FUR[col%FUR.length];return canvasTex(512,512,(x,W,H)=>{const q=x.createLinearGradient(0,0,0,H);q.addColorStop(0,'#fffdf4');q.addColorStop(1,c1);x.fillStyle=q;x.fillRect(0,0,W,H);
  for(let i=0;i<26;i++){x.fillStyle=i%2?c0:c2;x.globalAlpha=.75;x.beginPath();x.ellipse((i*97)%W,60+(i*61)%(H-120),9+(i%4)*6,8+(i%3)*5,i,0,7);x.fill();}x.globalAlpha=1;
  if(prog>.2){x.strokeStyle='#4a3a58';x.lineWidth=5;x.lineJoin='round';const n=Math.floor((prog-.1)*6);for(let k=0;k<n;k++){let px=128+((k%2)?1:-1)*k*26,py=215+((k*53)%80);x.beginPath();x.moveTo(px,py);for(let i=0;i<4+k;i++){px+=(i%2?1:-1)*(16+((k*7+i*11)%14));py+=((k%2)?-1:1)*(16+((i*13)%10));x.lineTo(px,py);}x.stroke();}}});}
function birdMesh(c1='#f4f7ff',c2='#bcd4ff',c3='#dbe7ff'){const g=new T.Group();g.add(bmesh(b=>{b.sph(.5,c1,0,0,0,1.5,.85,.8);b.sph(.33,c1,.72,.3,0);b.cone(.09,.34,'#ffb02e',1.12,.28,0,0,-PI/2);b.sph(.055,'#20203a',.92,.4,.24);b.sph(.055,'#20203a',.92,.4,-.24);b.sph(.09,'#ffb3c4',.84,.24,.27,1,.7,.4);for(let i=-1;i<2;i++)b.sph(.28,c2,-.95,.02,i*.16,1.5,.2,.4);b.cone(.1,.26,'#ffd84d',.64,.66,0,0,.4);}));
  const w=[-1,1].map(s=>{const pv=new T.Group();pv.position.set(.05,.2,s*.3);pv.add(bmesh(b=>{for(let i=0;i<4;i++)b.sph(.42-.05*i,i%2?c3:c2,-.1*i,0,s*(.28+.34*i),1,.14,.8);}));g.add(pv);return pv;});g.userData.flap=(t,k=1)=>{w[0].rotation.x=Math.sin(t*8)*.7*k;w[1].rotation.x=-w[0].rotation.x;};return g;}
function egg(o){/* o: {prog, col, intro, onLand, onHatched, pet} */
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.1,140);scene.add(sky('#1b1f5e','#ff9f8a','#ffd9a0'));scene.fog=new T.Fog(C('#e69aa0'),16,60);
  lights(scene,{sky:0xffd9e6,ground:0x5a4a80,hemi:.62,sun:0xffc890,dir:.85,pos:[-4,5,5],range:4});const g=new T.Group();scene.add(g);
  g.add(bmesh(b=>{b.sph(9,'#5fb06a',0,-8.62,-1,1.5,1,1);b.sph(14,'#4a8f6a',-14,-13,-18);b.sph(16,'#3f7d6b',14,-14.5,-22);b.sph(12,'#578f8a',0,-11,-30,2,1,1);
    for(let i=0;i<70;i++){const a=i*2.4,r=1.4+(i%17)*.27,x=Math.cos(a)*r*1.35,z=Math.sin(a)*r*.7-.4,y=-8.62+Math.sqrt(Math.max(0,81-(x/1.5)*(x/1.5)-(z+1)*(z+1)));b.cone(.045,.24+(i%4)*.05,i%3?'#7fd07f':'#4e9e5c',x,y+.08,z,0,(i%5-2)*.12,5);if(i%6===0){b.sph(.07,['#ffd84d','#ff9ad0','#fff'][i%3],x+.1,y+.2,z);}}
    b.cyl(.28,.42,3.6,'#7b5240',-3.6,1,-2.2);for(let i=0;i<9;i++){const a=i*2.4;b.sph(.9,i%2?'#ff9fc0':'#ffb9cf',-3.6+Math.cos(a)*.9,3.2+(i%3)*.5,-2.2+Math.sin(a)*.7);}}));
  const nest=bmesh(b=>{for(let i=0;i<34;i++){const a=i/34*PI*2*2,r=.5+(i%3)*.05;b.cyl(.026,.022,.6,['#a3703f','#8a5a30','#c08f56'][i%3],Math.cos(a)*r,.1+(i%4)*.05,Math.sin(a)*r,Math.sin(a*3)*.3+PI/2*.94,a+.3,6);}b.tor(.5,.12,'#a3703f',0,.13,0,PI/2);b.cyl(.44,.4,.1,'#e8d3a0',0,.08,0);});nest.position.y=.33;scene.add(nest);
  const em=new T.MeshStandardMaterial({map:eggTex(o.prog,o.col),roughness:.4,emissive:C('#ffcf7a'),emissiveIntensity:.08}),eg=new T.Mesh(eggGeo(),em);eg.castShadow=true;const E0=.26;scene.add(eg);
  const halo=sprite('#ffe9a8',1.7,.5);scene.add(halo);const fl=[];for(let i=0;i<22;i++){const s=sprite(i%3?'#ffe58a':'#b8ffd6',.09,.9);s.userData=[Math.random()*9,1+Math.random()*2.6,Math.random()*2-1.2,Math.random()*9];scene.add(s);fl.push(s);}
  const fx=new Fx(scene),bird=o.bird!=null?birdMesh(FUR[o.bird%FUR.length][1],FUR[o.bird%FUR.length][0],FUR[o.bird%FUR.length][2]):birdMesh();bird.visible=false;if(o.bird!=null)bird.add(sprite('#ffe9a8',4.4,.45));scene.add(bird);const leaf=bmesh(b=>{b.sph(.5,'#7ed67f',0,0,0,1.3,.12,.8);b.cyl(.015,.015,1.25,'#4e9e5c',0,.03,0,0,PI/2);b.cyl(.006,.006,.6,'#fff',-.2,-.3,0,0,.5);b.cyl(.006,.006,.6,'#fff',.2,-.3,0,0,-.5);});leaf.visible=false;scene.add(leaf);
  const rest=V(0,.72,0);let prog=o.prog,shown=o.prog,wob=0,t=0,phase=o.intro?'intro':'rest',pt=0,landed=false;const S={scene,cam,fov:34,dist:5,wide:2.6,fx};
  S.setProg=p=>{if(p!==prog){prog=p;if(em.map)em.map.dispose();em.map=eggTex(p,o.col);em.needsUpdate=true;}};S.wobble=()=>{wob=1;fx.burst(V(0,.95,.2),['#ffe9a8','#ffb0d0'],8,{s:.1,v:1});};S.skip=()=>{if(phase==='intro')pt=Math.max(pt,8.4);};
  S.hatch=()=>{phase='hatch';pt=0;};S.down=()=>{if(phase==='rest'){wob=1;if(o.onTap)o.onTap();}};
  const cp=V(0,1.5,5),cl=V(0,1,0);
  S.update=dt=>{t+=dt;pt+=dt;shown=lerp(shown,prog,.05);const k=E0*(1+shown*.35);let e=V(0,.33+.08+k,0),rot=0;halo.visible=true;
    if(phase==='intro'){const f=pt;/* 0-3.4 the bird flies in, 3.4 it sneezes and the egg slips, 3.4-7.8 the egg floats down under a leaf */
      bird.visible=f<7;const bx=lerp(-9,0,smooth(f/3.4))+(f>4.4?smooth((f-4.4)/2.4)*10:0),byy=4.3+Math.sin(f*2)*.12+(f>4.4?(f-4.4)*.9:0);bird.position.set(bx,byy,-.6);bird.rotation.z=f>3.2&&f<4.2?Math.sin((f-3.2)*24)*.14:Math.sin(f*2)*.06;bird.userData.flap(f,f>3.1&&f<4.3?1.3:1);
      if(f<3.6){e.set(bx-.05,byy-.62,-.45);leaf.visible=false;}else{const q=clamp((f-3.6)/4.4,0,1),sw=Math.sin(q*PI*4)*(1-q)*.75;e.set(sw,lerp(3.7,rest.y-.05,smooth(q)*.35+q*.65),lerp(-.45,0,q));rot=sw*.45;leaf.visible=q>.05;leaf.position.set(e.x,e.y+.62+k*.5,e.z);leaf.rotation.z=-sw*.5;leaf.scale.setScalar(smooth(q*8));if(Math.random()<dt*16)fx.burst(e,['#fff0b0','#ffc0de'],1,{s:.09,v:.3,up:0,gy:-.3,d:1.4});}
      if(f>=8&&!landed){landed=true;fx.burst(V(0,.8,.1),['#ffe58a','#ff9ad0','#9be8ff','#ffffff'],46,{s:.2,v:2.6,up:1.4,d:1.5});wob=1.2;phase='land';pt=0;if(o.onLand)o.onLand();}
      const q=smooth((f-3.4)/3.8);cp.set(0,lerp(3.5,1.45,q),lerp(8.6,4.3,q));cl.set(lerp(bx*.4,0,q),lerp(3.9,.95,q),0);}
    else{if(phase==='land'){leaf.position.lerp(V(1.25,.36,.5),.05);leaf.rotation.z=lerp(leaf.rotation.z,.2,.05);bird.visible=false;if(pt>1.6)phase='rest';}
      const z=lerp(4.3,3.7,shown);cp.lerp(V(Math.sin(t*.2)*.12,1.42,z),1-Math.exp(-dt*3));cl.lerp(V(0,.86,0),1-Math.exp(-dt*3));}
    if(phase==='hatch'){const sh=clamp(pt/2.2,0,1);rot=Math.sin(pt*40)*.14*sh;halo.scale.setScalar(1.7+sh*4);halo.material.opacity=.5+.5*sh;em.emissiveIntensity=.08+sh*1.2;if(Math.random()<dt*20)fx.burst(e,['#fff0b0'],2,{s:.12,v:1.2});
      if(pt>2.3){phase='born';pt=0;eg.visible=false;leaf.visible=false;const cols=['#ffffff',...FUR[o.col%FUR.length]];fx.burst(e,cols,30,{solid:true,s:.09,v:3,up:1.8,gy:-6,d:1.3});fx.burst(e,['#ffe58a','#ff9ad0','#9be8ff'],60,{s:.26,v:3.4,up:1.6,d:1.8});
        if(o.pet){scene.add(o.pet.root);o.pet.root.position.set(0,.43,0);o.pet.pose.sleeping=false;o.pet.act('cheer',2.2);}if(o.onHatched)o.onHatched();}}
    if(phase==='born'){halo.material.opacity=Math.max(0,1-pt)*.8;halo.scale.setScalar(5);if(o.pet)o.pet.update(dt);cl.lerp(V(0,.8,0),.05);cp.lerp(V(0,1.3,3),.03);}
    wob=Math.max(0,wob-dt*.9);const idle=phase==='rest'?Math.max(0,Math.sin(t*1.1)-.86)*2*Math.sin(t*22)*shown:0;eg.position.copy(e);eg.rotation.set(0,-PI/2+.35,rot+Math.sin(t*20)*wob*.22+idle*.35);eg.scale.setScalar(k*(1+Math.sin(t*2)*.012));if(phase!=='hatch'&&phase!=='born'){halo.position.copy(e);halo.scale.setScalar(1.3+shown*1.1+Math.sin(t*2)*.1);halo.material.opacity=.28+shown*.35;em.emissiveIntensity=.06+shown*.3+wob*.3;}else halo.position.copy(e);
    for(const s of fl){const u=s.userData;s.position.set(Math.sin(t*.3+u[0])*3.2,u[1]+Math.sin(t*.7+u[3])*.3-.2,u[2]+Math.cos(t*.25+u[0]));s.material.opacity=.35+.6*Math.abs(Math.sin(t*1.6+u[3]));}
    fx.update(dt);cam.position.copy(cp);cam.lookAt(cl);};
  S.dispose=()=>{if(o.pet)scene.remove(o.pet.root);free(scene);};return S;}

/* ---------- going out: a small street (age 10), a night beach (age 50), flying (age 90) ---------- */
/* the hospital at the right end of the street */
const HX=21.6;
function walk(place,pet,o){
  const beach=place==='beach',hill=place==='hill',night=beach||hill,scene=new T.Scene(),cam=new T.PerspectiveCamera(46,1,.1,160);
  scene.add(hill?sky('#080c30','#2b2f78','#8a63b8',120):beach?sky('#0f1440','#5d4a9c','#ff9f7a',120):sky('#4fb0ff','#cdeeff','#e6f7d8',120));scene.fog=new T.Fog(hill?C('#34347c'):beach?C('#5d4a9c'):C('#cdeeff'),26,85);
  const li=lights(scene,night?{sky:0xa9b4ff,ground:0x3a3560,hemi:.75,sun:0xffd0a8,dir:.6,pos:[-6,9,6],range:9,far:40}:{hemi:.6,dir:.74,pos:[6,11,7],range:9,far:40});
  const LX=26,LZ=9,cols=[],col=(x,z,r)=>cols.push([x,z,r]);
  const tree=(b,x,z,s=1,p)=>{b.cyl(.13*s,.18*s,1.5*s,'#8a5a3a',x,.75*s,z);const c=p?['#ff9fc0','#ffc0d6']:['#4fae5c','#6cc774'];for(let i=0;i<6;i++){const a=i*2.4;b.sph(.62*s,c[i%2],x+Math.cos(a)*.42*s,(1.85+(i%3)*.32)*s,z+Math.sin(a)*.42*s);}col(x,z,.35*s);};
  scene.add(bmesh(b=>{
    if(hill){b.box(90,.2,60,'#3f8f6a',0,-.12,0,.01);for(let i=0;i<14;i++)b.sph(5+(i%4)*1.6,i%2?'#2f7560':'#276352',(i-6.5)*6.4,-5.4-(i%4)*.9,-15-(i%3)*3,1.5,1,1);
      for(let i=0;i<150;i++){const x=((i*37)%104)/2-26,z=((i*53)%27)/2-5.4;b.cone(.05,.26+(i%4)*.06,i%3?'#5fb57f':'#4aa06e',x,.1,z,0,(i%5-2)*.12,5);if(i%4===0)b.sph(.075,['#fff3b0','#ffb0e0','#9be8ff'][i%3],x+.12,.24,z);}
      for(let i=-4;i<=4;i++)tree(b,i*6+1.4,i%2?-4.7:7.6,1.15,i%2===0);b.cyl(.6,.75,.25,'#9b8fb8',-7,.1,-1.5);b.cyl(.09,.12,1.3,'#d9d2ea',-7,.8,-1.5);b.cyl(.15,.22,1.5,'#6f7bd0',-7,1.65,-1.5,-.9,0);b.tor(.22,.04,'#ffd84d',-7,2.12,-2.08,-.9+PI/2);col(-7,-1.5,.9);
      for(let i=0;i<9;i++)b.sph(.16+(i%3)*.05,'#8d86a8',4+Math.cos(i*.7)*1.5,.08,1+Math.sin(i*.7)*1.5,1.2,.8,1);b.cyl(.1,.1,.8,'#7b5240',4,.12,1,PI/2,.5);b.cyl(.1,.1,.8,'#8a5a30',4,.18,1,PI/2,-.7);col(4,1,.8);}
    else if(!beach){b.box(90,.2,60,'#8ed07c',0,-.13,0,.01);b.box(70,.06,5.4,'#5d6472',0,.0,2.2,.01);b.box(70,.14,2.8,'#e9dcc6',0,.02,-2.1,.02);b.box(70,.14,1.8,'#e9dcc6',0,.02,5.9,.02);for(let i=-16;i<=16;i++)b.box(1.2,.01,.12,'#fff6d8',i*2.1,.036,2.2,.002);for(let i=0;i<7;i++)b.box(.5,.012,5,'#ffffff',-1.8+i*.8,.037,2.2,.002);
      const sh=['#ff8f6b','#6fc7ff','#ffd166','#b79bff','#7fd6a8','#ff9fc0','#ffb35c'];{const x=HX;b.box(6.2,4.3,3,'#f7fbfd',x,2.15,-5.4,.12);b.box(6.5,.3,3.3,'#8fd3c1',x,4.4,-5.4,.08);b.box(6.22,.5,3.02,'#8fd3c1',x,.3,-5.4,.02);b.box(1.7,2,.12,'#a9defa',x,1.05,-3.86,.04);b.box(.06,2,.14,'#fff',x,1.05,-3.84,.01);b.box(2.3,.16,1.1,'#33b38a',x,2.3,-3.4,.05);b.box(1.5,1.5,.12,'#ffffff',x,3.35,-3.84,.12);b.box(1.05,.34,.14,'#33b38a',x,3.35,-3.8,.03);b.box(.34,1.05,.14,'#33b38a',x,3.35,-3.8,.03);for(const s of[-1,1])for(const y of[1.3,3.1])b.box(.95,.85,.08,'#bfe9ff',x+s*2.15,y,-3.88,.03);}
      for(let i=0;i<8;i++){const x=(i-4)*5.4,c=sh[i%7],h=3.1+(i%3)*.7;b.box(4.7,h,3,c,x,h/2,-5.4,.12);b.box(5,.28,3.3,'#ffffff',x,h+.1,-5.4,.08);b.box(1,1.7,.1,'#7a4a34',x-1.2,.92,-3.88,.04);b.sph(.05,'#ffd84d',x-.85,.95,-3.8);b.box(2.1,1.3,.08,'#bfe9ff',x+.75,1.2,-3.88,.03);b.box(2.3,.1,.12,'#fff',x+.75,.5,-3.86,.02);
        for(let k=0;k<8;k++)b.box(.56,.08,1,k%2?'#ffffff':c,x-2+k*.57,2.2,-3.5,.02,0,0,.38);if(h>3.5)for(const s of[-1,1])b.box(.8,.75,.08,'#fff3c4',x+s*1.1,h-.72,-3.88,.03);const j=i%4;if(j===0){b.sph(.42,'#ff9ad0',x,h+.95,-4.6);b.cone(.3,.7,'#e0a860',x,h+.45,-4.6,PI);}else if(j===1){b.tor(.34,.15,'#ff9ad0',x,h+.75,-4.5);}else if(j===2){b.box(.75,.55,.12,'#fff',x,h+.62,-4.5,.03,0,.05);b.box(.05,.55,.14,'#ff6b6b',x,h+.62,-4.48,.01);}else{b.sph(.4,'#ff5a5a',x,h+.72,-4.5);b.cyl(.03,.03,.25,'#6b4326',x,h+1.15,-4.5);}}
      for(let i=-5;i<=5;i++){tree(b,i*4.8+1.9,7.4,1+((i+9)%3)*.14,i%3===0);if(i%2===0){const x=i*4.8-1;b.cyl(.05,.07,2.7,'#3d4660',x,1.35,-.95);b.sph(.2,'#fff3c4',x,2.8,-.95);col(x,-.95,.2);}}
      for(const x of[-11,2.6,13]){b.box(1.7,.1,.5,'#b5835a',x,.52,-2.9,.03);b.box(1.7,.5,.08,'#b5835a',x,.88,-3.12,.03);for(const s of[-1,1])b.box(.08,.5,.4,'#3d4660',x+s*.7,.26,-2.9,.02);col(x,-2.9,.9);}
      const f=[-18,5.9];b.cyl(1.1,1.2,.4,'#dfe6ef',f[0],.2,f[1],0,0,36);b.cyl(1,1,.05,'#7fd4f5',f[0],.4,f[1],0,0,36);b.cyl(.14,.2,1.1,'#dfe6ef',f[0],.75,f[1]);b.cyl(.5,.2,.16,'#dfe6ef',f[0],1.3,f[1]);col(f[0],f[1],1.4);
      for(let i=0;i<12;i++){const a=i*2.4;b.sph(3.2+(i%4),i%2?'#7fc47a':'#69b06c',(i-6)*8,-1.2,18+(i%3)*4,1.6,1,1);}}
    else{b.box(90,.2,24,'#f0d9a8',0,-.12,-3,.01);b.box(90,.1,4,'#ddbf87',0,-.1,9.3,.01);for(let i=0;i<9;i++){const x=(i-4)*6+(i%2)*1.3,z=-6.4+(i%3)*.7;for(let k=0;k<7;k++)b.cyl(.11,.13,.5,k%2?'#a3703f':'#8a5a30',x+k*k*.028,.25+k*.46,z,0,-.05*k);for(let k=0;k<7;k++){const a=k/7*PI*2;b.add(new T.SphereGeometry(.9,12,8),k%2?'#3f9e63':'#2f8655',x+1.25+Math.cos(a)*.75,3.3,z+Math.sin(a)*.75,Math.sin(a)*.4,-a,-.35,1,.08,.3);}col(x,z,.35);}
      for(let i=0;i<5;i++){const x=-13+i*6.5,c=['#ff6b6b','#5db8ff','#ffd84d','#c99bff','#7ad67f'][i];b.cyl(.04,.04,2,'#fff',x,1,-1.6);b.cone(1.15,.45,c,x,2.05,-1.6,0,0,10);b.box(.8,.12,1.7,'#fff',x+1.1,.28,-1.4,.05);col(x,-1.6,.25);col(x+1.1,-1.4,.7);}
      for(let i=0;i<22;i++){const x=-24+i*2.3;b.sph(.05,'#fff0a8',x,2.7-Math.abs(Math.sin(i*.8))*.35,-4.3);}
      b.cyl(.09,.09,.7,'#7b5240',7,.12,3.4,PI/2,.5);b.cyl(.09,.09,.7,'#8a5a30',7,.18,3.4,PI/2,-.7);col(7,3.4,.6);b.sph(1.4,'#8d7f9c',-20,.1,5,1.4,.7,1);col(-20,5,1.7);}
  }));
  const anim=[];if(beach){const w=new T.Mesh(new T.PlaneGeometry(160,70,40,16),new T.MeshStandardMaterial({color:C('#2f5fb8'),roughness:.22,metalness:.25,flatShading:true}));w.rotation.x=-PI/2;w.position.set(0,-.12,44);scene.add(w);anim.push(t=>{const p=w.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*.5+t)*.12+Math.cos(p.getY(i)*.6+t*1.3)*.1);p.needsUpdate=true;});const m=sprite('#fff2c4',26,.6);m.position.set(16,20,95);m.material.fog=false;scene.add(m);const mo=new T.Mesh(new T.SphereGeometry(4.5,28,20),new T.MeshBasicMaterial({color:C('#fff4cf'),fog:false}));mo.position.set(16,20,96);scene.add(mo);for(let i=0;i<70;i++){const s=sprite('#ffffff',.5+Math.random()*.5,.8);const a=Math.random()*PI*2,e=.25+Math.random()*1.1;s.position.set(Math.cos(a)*Math.cos(e)*100,Math.sin(e)*100,Math.sin(a)*Math.cos(e)*100);s.material.fog=false;scene.add(s);}
    const fi=sprite('#ff9a3d',1.4,.7);fi.position.set(7,.6,3.4);scene.add(fi);const pl=new T.PointLight(0xff9a4d,1.3,9,2);pl.position.set(7,1,3.4);scene.add(pl);anim.push(t=>{const k=1+Math.sin(t*13)*.1+Math.sin(t*7.3)*.1;fi.scale.setScalar(1.3*k);pl.intensity=.8*k;});}
  else if(hill){for(let i=0;i<170;i++){const s=sprite(['#ffffff','#cfe0ff','#ffe9c0'][i%3],.35+Math.random()*.6,.9),a=Math.random()*PI*2,e=.12+Math.random()*1.2;s.position.set(Math.cos(a)*Math.cos(e)*100,Math.sin(e)*100,Math.sin(a)*Math.cos(e)*100);s.material.fog=false;scene.add(s);}
    const fi=sprite('#ff9a3d',1.4,.7);fi.position.set(4,.6,1);scene.add(fi);const pl=new T.PointLight(0xff9a4d,1,9,2);pl.position.set(4,1,1);scene.add(pl);const ff=[];for(let i=0;i<26;i++){const s=sprite('#ffe58a',.13,.9);s.userData=[Math.random()*52-26,.5+Math.random()*1.6,Math.random()*12-5,Math.random()*9];scene.add(s);ff.push(s);}const sh=sprite('#ffffff',1.6,.9);sh.material.fog=false;scene.add(sh);
    anim.push(t=>{const k=1+Math.sin(t*13)*.1+Math.sin(t*7.3)*.1;fi.scale.setScalar(1.3*k);pl.intensity=.8*k;for(const s of ff){const u=s.userData;s.position.set(u[0]+Math.sin(t*.4+u[3])*1.2,u[1]+Math.sin(t*.9+u[3])*.3,u[2]+Math.cos(t*.3+u[3]));s.material.opacity=.3+.6*Math.abs(Math.sin(t*1.5+u[3]));}const q=(t%6)/1.1;sh.visible=q<1;sh.position.set(-45+q*70,52-q*16,-75);});}
  else for(let i=0;i<7;i++){const cl=new T.Group();cl.add(bmesh(b=>{for(const[x,y,r]of[[0,0,1.6],[1.7,-.2,1.3],[-1.7,-.2,1.2],[.7,.7,1.2]])b.sph(r,'#ffffff',x,y,0);},{cast:false,emissive:C('#9fb8d0'),emissiveIntensity:.35}));cl.position.set((i-3)*13,13+(i%3)*2,-22-(i%2)*8);scene.add(cl);anim.push(t=>{cl.position.x=((i-3)*13+t*.35+50)%100-50;});}
  /* neighbours: other little Ourbis strolling around (computer characters) */
  const pals=[];for(let i=0;i<4;i++){const q=makePet({age:[8,18,34,60][i],col:(pet.col0||0)+i+1,wear:[{hat:'beanie'},{hat:'cap',back:'bag'},{neck:'scarf'},{hat:'nonla',eye:'round'}][i]});q.snap();q.root.position.set(-14+i*8.5,0,i%2?5.6:-1.9);if(beach)q.root.position.z=i%2?4:.6;scene.add(q.root);pals.push({q,to:null,w:Math.random()*3});}
  /* coins to pick up */
  const coins=[],cg=new T.CylinderGeometry(.26,.26,.07,24),cm=new T.MeshStandardMaterial({color:C('#ffc933'),metalness:.4,roughness:.3,emissive:C('#a86a00'),emissiveIntensity:.35});for(let i=0;i<(o.coins||0);i++){const m=new T.Mesh(cg,cm);m.rotation.x=PI/2;m.castShadow=true;const x=(i-(o.coins-1)/2)*(LX*1.8/o.coins)+Math.sin(i*5)*1.2;m.position.set(x,.55,beach?[4.4,.8,2.4][i%3]:[-2,2.4,5.8,.6][i%4]);if(cols.some(c=>Math.hypot(c[0]-m.position.x,c[1]-m.position.z)<c[2]+.4))m.position.x+=1.4;scene.add(m);coins.push(m);}
  scene.add(pet.root);pet.root.position.set(0,0,beach?1.6:.2);pet.root.rotation.set(0,0,0);const fx=new Fx(scene),sh=blobShadow(1);scene.add(sh);
  const S={scene,cam,fov:44,dist:7,wide:4.6,fx,keys:{},got:0,fly:false,HX};
  /* on the way to the hospital: an arrow over the door and arrows on the pavement */
  const arw=[];if(o.hospital){const mk=(x,y,z,r,s)=>{const m=bmesh(b=>{b.cone(.34,.5,'#ff4d6d',0,-.25,0,PI);b.box(.24,.45,.2,'#ff4d6d',0,.2,0,.04);},{cast:false,emissive:C('#ff2d55'),emissiveIntensity:.45});m.position.set(x,y,z);m.rotation.z=r;m.scale.setScalar(s);m.userData=[x,y];scene.add(m);arw.push(m);};mk(HX,3.1,-2.7,0,1.15);for(let i=0;i<5;i++)mk(2.5+i*3.7,1.5,-1.4,PI/2,.6);}let jx=0,jy=0,org=null,yv=0,t=0,face=0;
  S.down=q=>{org=[q.px,q.py];S.joy&&S.joy(q.px,q.py,0,0);};S.move=(q,d)=>{if(!d||!org)return;const dx=q.px-org[0],dy=q.py-org[1],m=Math.hypot(dx,dy)||1,k=Math.min(1,m/46);jx=dx/m*k;jy=dy/m*k;S.joy&&S.joy(org[0],org[1],dx/m*Math.min(46,m),dy/m*Math.min(46,m));};S.up=()=>{org=null;jx=jy=0;S.joy&&S.joy(null);};
  S.jump=()=>{if(S.fly)return;if(pet.root.position.y<.02){yv=4.4;pet.pose.squash=-.1;return true;}};S.firework=()=>{const p=pet.root.position.clone().add(V((Math.random()-.5)*4,3.1+Math.random()*1.1,-2.2)),c=[['#ffd84d','#ff5d8f'],['#5db8ff','#ffffff'],['#7ad67f','#ffe58a'],['#c99bff','#ff9ad0']][Math.floor(Math.random()*4)];fx.burst(p,c,54,{s:.24,v:3.4,up:.3,gy:-1.4,d:1.7});fx.burst(p,['#ffffff'],10,{s:.4,v:.6,d:.5});};
  const lans=[];S.lantern=()=>{const g=new T.Group();g.add(bmesh(b=>{b.cyl(.2,.14,.4,'#ffb45c',0,0,0);b.cyl(.21,.21,.03,'#a8502c',0,.2,0);b.cyl(.15,.15,.03,'#a8502c',0,-.2,0);},{cast:false,emissive:C('#ff8a3d'),emissiveIntensity:.75}));g.add(sprite('#ffb45c',1.5,.6));g.position.copy(pet.root.position).add(V((Math.random()-.5)*1.4,pet.height+.3,-.5));g.userData=[Math.random()*9,g.position.x];scene.add(g);lans.push(g);if(lans.length>14)scene.remove(lans.shift());};
  S.setFly=v=>{S.fly=v;pet.pose.fly=v;};
  const cp=V(0,4,9),cl=V(0,1,0);let first=true;
  S.update=dt=>{t+=dt;const k=S.keys;let x=jx+((k.d||k.arrowright?1:0)-(k.a||k.arrowleft?1:0)),z=jy+((k.s||k.arrowdown?1:0)-(k.w||k.arrowup?1:0));const m=Math.hypot(x,z);if(m>1){x/=m;z/=m;}const r=pet.root,sp=S.fly?5.6:o.hospital?3.1:3.5,mv=Math.min(1,m);
    r.position.x=clamp(r.position.x+x*sp*dt,-LX,LX);r.position.z=clamp(r.position.z+z*sp*dt,beach?-5:-3.2,beach?7:LZ-2.4);if(!S.fly||r.position.y<2)for(const c of cols){const dx=r.position.x-c[0],dz=r.position.z-c[1],d=Math.hypot(dx,dz),R=c[2]+.3*pet.height;if(d<R&&d>.001){r.position.x=c[0]+dx/d*R;r.position.z=c[1]+dz/d*R;}}
    if(mv>.1){const a=Math.atan2(x,z);let d=a-face;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;face+=d*Math.min(1,dt*9);}else{let d=0-face;while(d>PI)d-=2*PI;while(d<-PI)d+=2*PI;face+=d*Math.min(1,dt*1.2);}r.rotation.y=face;
    if(S.fly){r.position.y=lerp(r.position.y,2.6+Math.sin(t*1.6)*.25,dt*1.8);pet.pose.walk=0;pet.pose.arm=1.5;if(Math.random()<dt*10)fx.burst(r.position.clone(),['#ffe58a','#9be8ff'],1,{s:.12,v:.4,up:0,gy:-.6,d:1});}else{pet.pose.arm=0;yv-=11*dt;r.position.y=Math.max(0,r.position.y+yv*dt);if(r.position.y<=0){if(yv<-2)pet.pose.squash=-.12;yv=0;}pet.pose.walk=lerp(pet.pose.walk,r.position.y>.05?0:mv,.2);}
    arw.forEach((m,i)=>{const w=Math.sin(t*4-i*.7)*.14;if(i)m.position.x=m.userData[0]+w;else m.position.y=m.userData[1]+w;});if(o.hospital&&!S.in&&Math.abs(r.position.x-HX)<1.5&&r.position.z<-1.7){S.in=true;if(S.onDoor)S.onDoor();}
    pet.update(dt);sh.position.set(r.position.x,.095,r.position.z);sh.scale.setScalar(pet.height*.62/(1+r.position.y*.3));
    for(let i=coins.length-1;i>=0;i--){const c=coins[i];c.rotation.z=t*2.4+i;c.position.y=(S.fly?r.position.y+.5:.55)+Math.sin(t*3+i)*.08;if(Math.hypot(c.position.x-r.position.x,c.position.z-r.position.z)<.55+pet.height*.3){fx.burst(c.position,['#ffe07a','#fff6cf'],14,{s:.13});scene.remove(c);coins.splice(i,1);S.got++;if(S.onCoin)S.onCoin(S.got,coins.length);}}
    for(const p of pals){const a=p.q.root;p.w-=dt;const dx=a.position.x-r.position.x,dz=a.position.z-r.position.z,near=Math.hypot(dx,dz);if(near<1.7){a.rotation.y=lerp(a.rotation.y,Math.atan2(-dx,-dz),.12);p.q.pose.walk=0;if(!p.hi){p.hi=1;p.q.act('wave',1.6);fx.burst(p.q.head(),['#ff9ad0','#ffe07a'],8,{s:.14,v:.8});if(S.onPal)S.onPal();}}else{if(near>4)p.hi=0;if(!p.to&&p.w<0)p.to=clamp(a.position.x+(Math.random()-.5)*12,-LX+2,LX-2);if(p.to!=null){const d=p.to-a.position.x;a.position.x+=Math.sign(d)*Math.min(Math.abs(d),dt*1.2);a.rotation.y=lerp(a.rotation.y,Math.sign(d)*PI/2*.85,.1);p.q.pose.walk=.7;if(Math.abs(d)<.05){p.to=null;p.w=1+Math.random()*4;p.q.pose.walk=0;}}else a.rotation.y=lerp(a.rotation.y,0,.05);}p.q.update(dt);}
    for(const l of lans){l.position.y+=dt*.55;l.position.z-=dt*.35;l.position.x=l.userData[1]+Math.sin(t*.7+l.userData[0])*.3;}
    for(const f of anim)f(t);fx.update(dt);const ty=S.fly?r.position.y:0;const wantP=V(r.position.x*.96,3.0+ty*.9+pet.height*.4,r.position.z+7.2),wantL=V(r.position.x,.75+pet.height*.4+ty*.85,r.position.z-.6);if(first){cp.copy(wantP);cl.copy(wantL);first=false;}cp.lerp(wantP,1-Math.exp(-dt*4));cl.lerp(wantL,1-Math.exp(-dt*5));cam.position.copy(cp);cam.lookAt(cl);
    li.d.position.set(r.position.x+(night?-6:6),11,r.position.z+7);li.d.target.position.set(r.position.x,0,r.position.z);};
  S.dispose=()=>{pet.pose.arm=0;pet.pose.fly=false;pet.pose.walk=0;scene.remove(pet.root);pals.forEach(p=>{scene.remove(p.q.root);p.q.dispose();});free(scene);};return S;}

/* ---------- age 200: the mother bird comes back, the pet turns into a bird of light and becomes a star ---------- */
function farewell(o){/* o: {pet, col, onCap(i), onFx(name), onDone} */
  const pet=o.pet,F=FUR[o.col%FUR.length],scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.1,170);scene.add(sky('#070b2e','#2b2c74','#a86bb0'));scene.fog=new T.Fog(C('#3a357e'),18,70);
  lights(scene,{sky:0xb4bcff,ground:0x3a3560,hemi:.75,sun:0xdfe4ff,dir:.6,pos:[-4,6,5],range:4});
  scene.add(bmesh(b=>{b.sph(9,'#3f8f6a',0,-8.62,-1,1.5,1,1);b.sph(14,'#2f7560',-14,-13,-18);b.sph(16,'#276352',14,-14.5,-22);b.sph(12,'#2f6a70',0,-11,-30,2,1,1);
    for(let i=0;i<90;i++){const a=i*2.4,r=1.3+(i%19)*.25,x=Math.cos(a)*r*1.35,z=Math.sin(a)*r*.7-.4,y=-8.62+Math.sqrt(Math.max(0,81-(x/1.5)*(x/1.5)-(z+1)*(z+1)));b.cone(.045,.24+(i%4)*.05,i%3?'#5fb57f':'#4aa06e',x,y+.08,z,0,(i%5-2)*.12,5);if(i%4===0)b.sph(.07,['#fff3b0','#ffb0e0','#9be8ff'][i%3],x+.1,y+.2,z);}
    b.cyl(.28,.42,3.6,'#5f4038',-3.6,1,-2.2);for(let i=0;i<9;i++){const a=i*2.4;b.sph(.9,i%2?'#c77fb0':'#dd9cc4',-3.6+Math.cos(a)*.9,3.2+(i%3)*.5,-2.2+Math.sin(a)*.7);}}));
  const stars=[];for(let i=0;i<190;i++){const s=sprite(['#ffffff','#cfe0ff','#ffe9c0'][i%3],.35+Math.random()*.6,.9),a=PI+Math.random()*PI,e=.03+Math.random()*1.25;s.position.set(Math.cos(a)*Math.cos(e)*90,Math.sin(e)*90,Math.sin(a)*Math.cos(e)*90);s.material.fog=false;s.userData=Math.random()*9;scene.add(s);stars.push(s);}
  const fx=new Fx(scene),mom=birdMesh();mom.add(sprite('#dfe8ff',3.6,.28));scene.add(mom);const kid=birdMesh(F[1],F[0],F[2]);kid.add(sprite('#ffe9a8',4.2,.6));kid.visible=false;scene.add(kid);
  const aura=sprite('#ffe9a8',.1,0),star=sprite('#fff3c4',.1,0),star2=sprite(F[0],.1,0);for(const s of[star,star2]){s.material.fog=false;s.position.set(0,46,-72);scene.add(s);}scene.add(aura);
  scene.add(pet.root);pet.root.visible=true;pet.root.rotation.set(0,0,0);pet.root.position.set(0,.37,0);pet.pose.sleeping=false;pet.pose.dance=0;pet.pose.walk=0;pet.pose.mood=.7;pet.pose.lookX=0;pet.pose.lookY=.2;
  const S={scene,cam,fov:38,dist:6,wide:3.2,fx},CAP=[0,6.5,13,20,27.5,35];let t=0,cap=-1,born=false,done=false,shone=false;const cp=V(0,1.5,6.2),cl=V(0,1.15,0),st0=V(-9,6.5,-5),land=V(1.65,.98,.1);
  S.down=()=>{};S.skip=()=>{t=Math.max(t,41.5);};
  S.update=dt=>{t+=dt;while(cap<CAP.length-1&&t>=CAP[cap+1]){cap++;if(o.onCap)o.onCap(cap);}
    const h=pet.height,p=pet.root;for(const s of stars)s.material.opacity=.45+.5*Math.abs(Math.sin(t*.7+s.userData));
    /* the mother bird: in at 6.5, on the grass at 11, up again at 27.5 */
    mom.visible=t>6;const q=smooth((t-6.5)/4.5),up=clamp((t-27.5)/9,0,1),A1=up*PI*2.6;
    if(up<=0){mom.position.lerpVectors(st0,land,q);mom.position.y+=Math.sin(q*PI)*1.2+(q>=1?Math.abs(Math.sin(t*2))*.03:0);mom.rotation.set(0,q>.85?lerp(0,PI,smooth((q-.85)/.15)):0,0);mom.scale.setScalar(.62);mom.userData.flap(t,q>=1?.08:1);}
    else{const R=1.7*(1-up*.75);mom.position.set(Math.cos(A1)*R+.0,.98+up*up*38,Math.sin(A1)*R-up*up*62);mom.rotation.y=-A1-PI/2;mom.userData.flap(t,1);}
    if(t>8&&t<20){pet.pose.lookX=lerp(pet.pose.lookX,.8,.04);if(t>11&&t<11.1&&!pet.pose.act)pet.act('happy',1.6);pet.pose.talk=t>13.2&&t<17.5?Math.abs(Math.sin(t*9))*.5:0;}
    if(t>20&&!born){pet.pose.lookX=lerp(pet.pose.lookX,0,.06);const g=smooth((t-20)/7);pet.pose.talk=t<24?Math.abs(Math.sin(t*8))*.45:0;pet.pose.arm=g*1.7;p.position.y=.37+g*.85+Math.sin(t*2)*.03;aura.position.set(0,p.position.y+h*.5,-.1);aura.scale.setScalar(1.5+g*5);aura.material.opacity=g*.85;if(Math.random()<dt*(6+g*46))fx.burst(V((Math.random()-.5)*h*.8,p.position.y+Math.random()*h,.3),['#fff3b0',F[0],'#ffffff'],1,{s:.14,v:.4,up:1.5,gy:.7,d:1.9});
      if(t>=26.6){const k=clamp((27.5-t)/.9,0.001,1);p.scale.setScalar(k);aura.scale.setScalar(6.5+(1-k)*4);aura.material.opacity=1;}
      if(t>=27.5){born=true;p.visible=false;p.scale.setScalar(1);kid.visible=true;const c=V(0,1.8,0);fx.burst(c,['#ffffff','#ffe9a8',F[0],F[1]],90,{s:.26,v:3.6,up:1,gy:-.7,d:2.2});if(o.onFx)o.onFx('born');}}
    if(born){const u=up,R=1.5*(1-u*.7),a=A1+PI;kid.position.set(Math.cos(a)*R,1.7+u*u*38,Math.sin(a)*R-u*u*62);kid.rotation.y=-a-PI/2;kid.scale.setScalar(.5+.2*u);kid.userData.flap(t+.4,1.1);aura.material.opacity=Math.max(0,aura.material.opacity-dt*.8);if(u<1&&Math.random()<dt*34)fx.burst(kid.position,['#ffe9a8',F[0]],1,{s:.16+u*.5,v:.3,up:0,gy:-.25,d:2});if(u>=1)kid.visible=mom.visible=false;}
    if(t>36.3){if(!shone){shone=true;if(o.onFx)o.onFx('star');}const g=smooth((t-36.3)/1.2),k=1+Math.sin(t*2.2)*.08+Math.max(0,1-(t-36.3))*.9;star.material.opacity=g;star.scale.setScalar(g*9*k);star2.material.opacity=g*.6;star2.scale.setScalar(g*19*k);}
    const lift=smooth((t-28.5)/7.5),near=smooth(t/9);cp.set(Math.sin(t*.12)*.25,lerp(1.75,1.45,near)+lift*.5,lerp(7.4,5.3,near)+lift*1.6);cl.set(0,lerp(1.2,1.25,near),0);if(born){const w=smooth((t-27.8)/2.4)*.86;cl.lerp(V(kid.position.x*.5,kid.position.y,kid.position.z),w);}cam.position.copy(cp);cam.lookAt(cl);
    if(p.visible)pet.update(dt);fx.update(dt);if(t>42&&!done){done=true;if(o.onDone)o.onDone();}};
  S.dispose=()=>{pet.pose.arm=pet.pose.talk=pet.pose.lookX=pet.pose.lookY=0;pet.root.visible=true;pet.root.scale.setScalar(1);scene.remove(pet.root);free(scene);};return S;}

/* still pictures of a pet on a clear background, one for each turn (radians). Used by the milestones map */
function portrait(o,turns,ages=[]){const c=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}),out=[];try{c.setPixelRatio(1);c.setSize(360,420,false);c.outputEncoding=T.sRGBEncoding;c.setClearColor(0,0);const s=new T.Scene();lights(s,{hemi:.8,dir:.8});const p=makePet(o);p.snap();s.add(p.root);p.pose.mood=.8;p.update(.016);const h=p.height,k=1/h,cam=new T.PerspectiveCamera(24,360/420,.1,50);p.root.scale.setScalar(k);cam.position.set(0,.95,4.1);cam.lookAt(0,.66,0);
  const shot=()=>{p.root.traverse(q=>{if(q.isSprite)q.visible=false;});c.render(s,cam);out.push(c.domElement.toDataURL('image/png'));};for(const r of turns){p.root.rotation.y=r;shot();}
  /* later looks, only for their shape */p.root.rotation.y=.5;for(const a of ages){p.set({age:a,wear:{}});p.snap();p.root.scale.setScalar(1/p.height);p.update(.016);shot();}p.dispose();free(s);}finally{c.dispose();c.forceContextLoss();}return out;}

return{portrait,Stage,makePet,room,egg,walk,farewell,foodMesh,Fx,Bld,bmesh,sprite,glow,sky,lights,free,blobShadow,canvasTex,C,V,lerp,clamp,smooth,FUR,LV,levelOf,heightOf,cmOf,LOOK};
})();
