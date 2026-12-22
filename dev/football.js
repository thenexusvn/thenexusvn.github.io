/* Golazo (code name Nexus Striker): original 3D football for Nexus (21 Dec 2026).
   Made-up clubs and players only. Collect player cards, build an XI, play 11v11 matches,
   open packs, train cards, play the Winter Cup event.
   Needs THREE r128 as a global. Exposes window.NexusStriker.create(opt). Save key: nexus-striker-save. */
(function(){
'use strict';
const T=window.THREE;
const GAME='GOLAZO';
const L=(vi,en)=>window.NexusI18n&&window.NexusI18n.lang==='en'?en:vi;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],hyp=Math.hypot;
const angD=(a,b)=>{let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const gauss=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

/* pitch in metres: length along X (-52..52), width along Z (-34..34). Team 0 (you) attacks +X */
const PL=52,PW=34,GW=3.66,GH=2.44,BR=.11,G=9.8,BOXD=16.5,BOXW=20.16;
const SAVE_KEY='nexus-striker-save';

/* ---------- cards ---------- */
const POSS=['GK','CB','LB','RB','CDM','CM','CAM','LW','RW','ST'];
const POSN={GK:['TM','GK'],CB:['TV','CB'],LB:['HVT','LB'],RB:['HVP','RB'],CDM:['TVP','DM'],CM:['TVG','CM'],CAM:['TVC','AM'],LW:['TĐT','LW'],RW:['TĐP','RW'],ST:['TĐ','ST']};
const posLabel=p=>L(POSN[p][0],POSN[p][1]);
const GRP={GK:'G',CB:'D',LB:'D',RB:'D',CDM:'M',CM:'M',CAM:'M',LW:'A',RW:'A',ST:'A'};
/* weights for pac, sho, pas, dri, def, phy */
const POSW={ST:[1.03,1.12,.84,1,.4,1],LW:[1.13,.98,.94,1.1,.42,.84],RW:[1.13,.98,.94,1.1,.42,.84],CAM:[.94,1,1.1,1.1,.52,.8],CM:[.88,.88,1.1,1,.84,.94],CDM:[.84,.7,1,.88,1.1,1.05],LB:[1.05,.6,.94,.94,1.04,.94],RB:[1.05,.6,.94,.94,1.04,.94],CB:[.78,.48,.8,.7,1.14,1.14],GK:[.55,.3,.75,.45,1.06,.9]};
const STK=['pac','sho','pas','dri','def','phy'];
const STN={pac:['TĐ','PAC'],sho:['SÚT','SHO'],pas:['CHU','PAS'],dri:['RÊ','DRI'],def:['THỦ','DEF'],phy:['SỨC','PHY']};
const STN_GK={pac:['TỐC','SPD'],sho:['PHÁT','KIC'],pas:['CHU','PAS'],dri:['BẮT','HAN'],def:['PXẠ','REF'],phy:['VỊ','POS']};
const VN_LAST=['Nguyễn','Trần','Lê','Phạm','Hoàng','Vũ','Đặng','Bùi','Đỗ','Hồ','Ngô','Dương','Lý','Phan','Trịnh','Mai','Đinh','Lâm'];
const VN_FIRST=['Minh','Tuấn','Huy','Khoa','Phúc','Long','Bảo','Đạt','Nam','Quân','Vinh','Trí','Hải','Sơn','Kiên','Duy','Thành','Lộc','Tài','Khánh','Hiếu','Nhật','Phong','Toàn','Thắng'];
const IN_FIRST=['Aron','Teo','Malik','Rafe','Ilyas','Dario','Nils','Kofi','Mateo','Jonas','Yusuf','Ezra','Luka','Omar','Felix','Sami','Hugo','Ivo','Kai','Remy','Tavi','Ansel','Bram','Caio'];
const SYL1=['Vel','Dar','Kor','Mon','Bra','Sil','Ten','Lor','Ruv','Ost','Ka','Fen','Mar','Tur','Bel','Zan','Orl','Ves','Har','Quel','Dov','Pell','Sar','Nor'];
const SYL2=['ano','ek','strand','ard','elli','ov','iko','sen','ez','ade','ton','ic','ura','mont','vik','aro','enko','oux','berg','inho','assi','ley','dor','uba'];
function mkName(r){if(r()<.42)return VN_LAST[Math.floor(r()*VN_LAST.length)]+' '+VN_FIRST[Math.floor(r()*VN_FIRST.length)];
  return IN_FIRST[Math.floor(r()*IN_FIRST.length)]+' '+SYL1[Math.floor(r()*SYL1.length)]+SYL2[Math.floor(r()*SYL2.length)];}
const SKINS=['#f1c9a5','#d9a47a','#b97c52','#8a5a3a','#5e3c27'],HAIRS=['#16110d','#3a2614','#6b4421','#b88a4a','#d9c08a','#7a2a14'];
let UID=Date.now()%100000;
function mkCard(ovr,pos,r,sp){r=r||Math.random;ovr=clamp(Math.round(ovr),40,99);const w=POSW[pos],c={id:'c'+(UID++).toString(36)+Math.floor(r()*1e4).toString(36),n:mkName(r),pos,ovr,lv:0,
  sk:Math.floor(r()*SKINS.length),hr:Math.floor(r()*HAIRS.length)};if(sp)c.sp=sp;
  STK.forEach((k,i)=>{c[k]=clamp(Math.round(ovr*w[i]+(r()*8-4)),22,99);});return c;}
const tierOf=c=>c.sp||(cOvr(c)>=85?'elite':cOvr(c)>=75?'gold':cOvr(c)>=65?'silver':'bronze');
const cOvr=c=>c.ovr+(c.lv||0);
const cSt=(c,k)=>clamp(c[k]+(c.lv||0),1,99);
const TIERN={bronze:['Đồng','Bronze'],silver:['Bạc','Silver'],gold:['Vàng','Gold'],elite:['Tinh Anh','Elite'],winter:['Mùa Đông','Winter'],star:['Ngôi Sao Tuần','Star of the Week'],rising:['Sao Trẻ','Rising Star'],hero:['Người Hùng','Hero'],legend:['Huyền Thoại','Legend']};
const SPECIAL={winter:1,star:1,rising:1,hero:1,legend:1};
/* fixed catalogue of made-up players: every pack draws from it, the album shows what you own */
const CAT=(function(){const r=mulberry(20261222),out=[],pool=['GK','CB','CB','LB','RB','CDM','CM','CM','CAM','LW','RW','ST','ST'];
  [['bronze',70,50,64],['silver',80,65,74],['gold',90,75,84],['elite',26,85,89],['rising',18,76,86],['star',22,82,90],['hero',14,86,91],['legend',12,89,95],['winter',12,84,90]].forEach(([sp,cnt,lo,hi])=>{
    for(let i=0;i<cnt;i++){const pos=pool[Math.floor(r()*pool.length)],o=lo+Math.floor(r()*(hi-lo+1));const c=mkCard(o,pos,r,SPECIAL[sp]?sp:null);
      if(SPECIAL[sp])STK.forEach(k=>c[k]=clamp(c[k]+2,1,99));c.id=c.cid='k'+out.length;c.prog=sp;out.push(c);}});return out;})();
const progOf=c=>c.prog||tierOf(c);
function own(t){const c=Object.assign({},t);c.id='c'+(UID++).toString(36)+Math.floor(Math.random()*1e4).toString(36);c.lv=0;return c;}
function drawCat(progs){const l=CAT.filter(c=>progs.includes(c.prog));return own(l[Math.floor(Math.random()*l.length)]);}
function fitPen(cp,sp){if(cp===sp)return 0;if(cp==='GK'||sp==='GK')return 30;if(GRP[cp]===GRP[sp])return 3;
  if((cp==='LB'&&sp==='LW')||(cp==='RB'&&sp==='RW')||(cp==='LW'&&sp==='LB')||(cp==='RW'&&sp==='RB'))return 5;return 9;}

/* formation 4-3-3 in team frame: fx -1 own goal line .. +1 opponent goal line, fz -1 left .. +1 right */
const F433=[['GK',-.95,0],['LB',-.58,-.62],['CB',-.66,-.2],['CB',-.66,.2],['RB',-.58,.62],['CM',-.3,-.33],['CDM',-.42,0],['CM',-.3,.33],['LW',.04,-.64],['ST',.1,0],['RW',.04,.64]];

/* made-up clubs: league ladder and Winter Cup */
const CLUBS=[
 {n:['Phố Cổ FC','Old Quarter FC'],ab:'PCO',st:3,ovr:55,c:'#d23b2a',c2:'#ffd23f'},
 {n:['Thuỷ Thủ Cảng Bắc','Harbour Mariners'],ab:'CBC',st:4,ovr:60,c:'#1b4f8f',c2:'#ffffff'},
 {n:['Mỏ Bạc FC','Silver Mine FC'],ab:'MBC',st:6,ovr:64,c:'#6d6f78',c2:'#111111'},
 {n:['Đồi Mây Rangers','Cloud Hill Rangers'],ab:'DMR',st:5,ovr:68,c:'#2e9e5b',c2:'#f4f4f4'},
 {n:['Sóng Biển Xanh','Blue Sea Waves'],ab:'BXW',st:1,ovr:72,c:'#14a6c9',c2:'#0a2240'},
 {n:['Nexus Tây Rovers','West Nexus Rovers'],ab:'NTR',st:0,ovr:76,c:'#7b2fd1',c2:'#ffcc00'},
 {n:['Ngôi Sao Novaterra','Novaterra Stars'],ab:'NOV',st:2,ovr:80,c:'#f28c18',c2:'#1a1a1a'},
 {n:['Solaria FC','Solaria FC'],ab:'SOL',st:1,ovr:84,c:'#ffd400',c2:'#c4141c'}];
const WCUP=[
 {n:['Cáo Tuyết','Snow Foxes'],ab:'CTU',st:7,ovr:66,c:'#e9f2ff',c2:'#c0392b'},
 {n:['Cú Băng','Ice Owls'],ab:'CUB',st:7,ovr:74,c:'#7fc7ff',c2:'#123a5c'},
 {n:['Vua Bắc Cực','Polar Kings'],ab:'VBC',st:7,ovr:82,c:'#ffffff',c2:'#1d6fe0'}];
const DIFF=[{n:['Dễ','Easy'],f:.72,o:-4},{n:['Thường','Normal'],f:1,o:0},{n:['Khó','Hard'],f:1.2,o:3},{n:['Huyền thoại','Legend'],f:1.42,o:6}];
const KITS=[{c:'#1f6bff',c2:'#ffffff'},{c:'#e8e8e8',c2:'#1a1a2e'},{c:'#c2185b',c2:'#ffffff'},{c:'#1a1a1a',c2:'#d4ff3a'},{c:'#0f9d58',c2:'#ffffff'}];
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
const PACKS=[
 {id:'free',n:['Gói Miễn Phí Mỗi Ngày','Daily Free Pack'],d:['2 cầu thủ, nhận 1 lần mỗi ngày','2 players, once a day'],cost:0,daily:true,draw:()=>[drawCat(['bronze','silver']),drawCat(Math.random()<.15?['gold']:['silver'])]},
 {id:'basic',n:['Gói Thường','Basic Pack'],d:['3 cầu thủ, chủ yếu Đồng và Bạc','3 players, mostly Bronze and Silver'],cost:1500,draw:()=>[0,0,0].map(()=>{const x=Math.random();return drawCat(x<.5?['bronze']:x<.88?['silver']:['gold']);})},
 {id:'prem',n:['Gói Vàng','Gold Pack'],d:['3 cầu thủ, chắc chắn có 1 Vàng','3 players, one Gold guaranteed'],cost:6000,draw:()=>[drawCat(['gold']),drawCat(Math.random()<.4?['gold']:['silver']),drawCat(['silver'])]},
 {id:'rising',n:['Gói Sao Trẻ','Rising Star Pack'],d:['1 Sao Trẻ và 1 Vàng','1 Rising Star and 1 Gold'],cost:9000,draw:()=>[drawCat(['rising']),drawCat(['gold'])]},
 {id:'star',n:['Gói Ngôi Sao Tuần','Star of the Week Pack'],d:['1 Ngôi Sao Tuần và 2 Vàng','1 Star of the Week and 2 Gold'],cost:14000,draw:()=>[drawCat(['star']),drawCat(['gold']),drawCat(['gold'])]},
 {id:'elite',n:['Gói Tinh Anh','Elite Pack'],d:['1 Tinh Anh, có cơ hội ra Người Hùng','1 Elite, chance of a Hero'],cost:20000,draw:()=>[drawCat(Math.random()<.25?['hero']:['elite'])]},
 {id:'legend',n:['Gói Huyền Thoại','Legend Pack'],d:['1 cầu thủ 86+, 35% ra Huyền Thoại','1 player 86+, 35% Legend'],cost:60000,draw:()=>{const x=Math.random();return [drawCat(x<.35?['legend']:x<.65?['hero']:['elite'])];}}];

function teamFor(club,seed,ofs){const r=mulberry(seed);const o=club.ovr+(ofs||0);return F433.map(([p])=>mkCard(o+(r()*6-3),p,r));}

/* ---------- save ---------- */
function newSave(){const r=Math.random,xi=F433.map(([p])=>mkCard(56+r()*7,p,r));
  const bench=['GK','CB','CM','LW','ST','RB'].map(p=>mkCard(52+r()*8,p,r));
  return {v:1,coins:3000,cards:xi.concat(bench),xi:xi.map(c=>c.id),lg:0,season:1,kit:0,diff:1,dur:4,ev:{stage:0,done:false},
    st:{g:0,w:0,d:0,l:0,gf:0,ga:0},first:true};}
function loadSave(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s&&s.v===1&&Array.isArray(s.cards)&&s.xi&&s.xi.length===11)return s;}catch(_){}return newSave();}

/* ---------- create ---------- */
function create(opt){
const view=opt.view,hudRoot=opt.hudRoot;
const mobile=!!opt.mobile||('ontouchstart' in window&&matchMedia('(pointer:coarse)').matches);
let save=loadSave();
function persist(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch(_){}if(opt.onSave)try{opt.onSave(save);}catch(_){}}
const byId=id=>save.cards.find(c=>c.id===id);

/* renderer */
const renderer=new T.WebGLRenderer({antialias:!mobile,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobile?1.5:2));
renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
const HQ=!mobile;if(HQ){renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;}
view.appendChild(renderer.domElement);renderer.domElement.style.cssText='width:100%;height:100%;display:block;touch-action:none';
const scene=new T.Scene();scene.background=new T.Color('#0a0f1f');scene.fog=new T.Fog('#0a0f1f',150,320);
const camera=new T.PerspectiveCamera(42,1,.5,600);camera.position.set(0,22,40);
scene.add(new T.HemisphereLight('#e4ecff','#2a3a1a',.62));
const sun=new T.DirectionalLight('#fffaf0',1.05);sun.position.set(-20,55,22);scene.add(sun);scene.add(sun.target);
if(HQ){sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const sc=sun.shadow.camera;sc.left=-34;sc.right=34;sc.top=34;sc.bottom=-34;sc.near=10;sc.far=130;sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;}
const fill=new T.DirectionalLight('#cfe0ff',.38);fill.position.set(30,40,-30);scene.add(fill);
function resize(){const w=view.clientWidth||innerWidth,h=view.clientHeight||innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w/h<1.2?58:42;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();

/* ---------- stadium ---------- */
function canvasTex(w,h,draw,rep){const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');draw(c,w,h);const t=new T.CanvasTexture(cv);
  t.encoding=T.sRGBEncoding;t.anisotropy=renderer.capabilities.getMaxAnisotropy();if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep[0],rep[1]);}return t;}
const PX=14,EXT=8;
/* ---------- 8 original stadiums: each has its own sky, light, stands, roof, crowd colours, mowing and extras ---------- */
const STADIUMS=[
 {id:'arena',n:['Nexus Arena','Nexus Arena'],cap:62000,sky:['#03050d','#0d1733','#26385f'],sun:1.05,hemi:.62,sunC:'#fffaf0',fog:'#0a0f1f',tiers:2,roof:'strip',stand:'#262b38',seat:null,mow:'stripes',grass:'#2f8c37',towers:1,led:0},
 {id:'sun',n:['Chảo Lửa Solaria','Solaria Sun Bowl'],cap:78000,sky:['#3f7fcf','#86bfee','#eaf4ff'],sun:1.5,hemi:.85,sunC:'#fff3d6',fog:'#bcd8f2',tiers:3,roof:'none',stand:'#cfc6b4',seat:['#ffd400','#c4141c','#ffffff'],mow:'checker',grass:'#3c9b38',towers:0,led:1,band:1},
 {id:'dome',n:['Vòm Novaterra','Novaterra Dome'],cap:55000,sky:['#020308','#05070f','#0a0e1c'],sun:.95,hemi:.55,sunC:'#e8f0ff',fog:'#05070f',tiers:2,roof:'dome',stand:'#1b2133',seat:['#1fb3ff','#ffffff','#7b2fd1'],mow:'circles',grass:'#2e8a3c',towers:0,led:2},
 {id:'lantern',n:['Sân Đèn Lồng Phố Cổ','Old Quarter Lantern Ground'],cap:28000,sky:['#1a0b1e','#5a2340','#e0844a'],sun:.9,hemi:.6,sunC:'#ffd2a0',fog:'#3a1a2a',tiers:1,roof:'tile',stand:'#5a3a2a',seat:['#d23b2a','#ffd23f','#ffffff'],mow:'stripes',grass:'#34883a',towers:1,led:3,lanterns:1},
 {id:'harbour',n:['Sân Cảng Bắc','North Harbour Park'],cap:34000,sky:['#5b8fc0','#a9cbe6','#f1f6fb'],sun:1.35,hemi:.8,sunC:'#ffffff',fog:'#c8dcec',tiers:1,roof:'cantilever',stand:'#8a96a8',seat:['#1b4f8f','#ffffff'],mow:'diag',grass:'#3a9640',towers:0,led:1,cranes:1,band:1},
 {id:'cloud',n:['Sân Đồi Mây','Cloud Hill Ground'],cap:30000,sky:['#2b3f7a','#c77a7a','#ffcf8a'],sun:1.15,hemi:.7,sunC:'#ffc890',fog:'#d79a86',tiers:1,roof:'cantilever',stand:'#6d7a6a',seat:['#2e9e5b','#f4f4f4'],mow:'stripes',grass:'#3a943a',towers:1,led:0,hills:1},
 {id:'steel',n:['Lò Thép Mỏ Bạc','Silver Mine Steelworks'],cap:47000,sky:['#050403','#1a120c','#3a2416'],sun:1,hemi:.55,sunC:'#ffd9b0',fog:'#140d08',tiers:2,roof:'truss',stand:'#2c2a28',seat:['#6d6f78','#111111','#ff8a1c'],mow:'stripes',grass:'#2f8636',towers:1,led:4},
 {id:'snow',n:['Cung Băng Bắc Cực','Polar Ice Palace'],cap:51000,sky:['#0a1630','#2a4a7a','#9cc4ee'],sun:1.1,hemi:.8,sunC:'#eef6ff',fog:'#a8c4e0',tiers:2,roof:'strip',stand:'#3a4a60',seat:['#7fc7ff','#ffffff','#1d6fe0'],mow:'checker',grass:'#2f8a44',towers:1,led:2,snow:1}];
const LEDS=[['#0c1a3a','#1a0c2e','#06281c'],['#0a2a5a','#5a0a0a','#0a3a1a'],['#001a3a','#00223a','#12002a'],['#3a0a0a','#3a2a00','#2a0a1a'],['#1a1a1a','#2a1a08','#3a1404']];
const stadium=new T.Group();scene.add(stadium);const crowdTexs=[];let curStad=null;
const glowTex=canvasTex(64,64,(c)=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,240,1)');g.addColorStop(.3,'rgba(255,250,220,.6)');g.addColorStop(1,'rgba(255,250,220,0)');c.fillStyle=g;c.fillRect(0,0,64,64);});
const pitchCache={};
function pitchTexFor(S){const key=S.mow+S.grass+(S.band?1:0);if(pitchCache[key])return pitchCache[key];
 return pitchCache[key]=canvasTex((PL*2+EXT*2)*PX,(PW*2+EXT*2)*PX,(c,w,h)=>{
  const X=x=>(x+PL+EXT)*PX,Z=z=>(z+PW+EXT)*PX;
  c.fillStyle=S.grass;c.fillRect(0,0,w,h);
  const nS=24,sw=PL*2/nS;
  if(S.mow==='stripes'||S.mow==='checker'){for(let i=-3;i<nS+3;i++){c.fillStyle=i%2?'rgba(255,255,255,.06)':'rgba(0,0,0,.07)';c.fillRect(X(-PL+i*sw),0,sw*PX+1,h);}}
  if(S.mow==='checker'){for(let j=0;j<12;j++){c.fillStyle=j%2?'rgba(255,255,255,.05)':'rgba(0,0,0,.05)';c.fillRect(0,Z(-PW+j*PW/6),w,PW/6*PX+1);}}
  else if(S.mow==='stripes'){for(let j=0;j<12;j++){c.fillStyle=j%2?'rgba(255,255,255,.028)':'rgba(0,0,0,.03)';c.fillRect(0,Z(-PW+j*PW/6),w,PW/6*PX+1);}}
  if(S.mow==='circles'){for(let r=60;r>0;r-=4.5){c.fillStyle=(r/4.5|0)%2?'rgba(255,255,255,.06)':'rgba(0,0,0,.06)';c.beginPath();c.arc(X(0),Z(0),r*PX,0,7);c.fill();}}
  if(S.mow==='diag'){c.save();c.beginPath();c.rect(0,0,w,h);c.clip();for(let i=-40;i<40;i++){c.fillStyle=i%2?'rgba(255,255,255,.06)':'rgba(0,0,0,.065)';c.beginPath();const x0=X(i*6);c.moveTo(x0,0);c.lineTo(x0+6*PX,0);c.lineTo(x0+6*PX-h,h);c.lineTo(x0-h,h);c.fill();}c.restore();}
  const img=c.getImageData(0,0,w,h),d=img.data;for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*20;d[i]+=n*.55;d[i+1]+=n;d[i+2]+=n*.35;}c.putImageData(img,0,0);
  c.lineWidth=1;for(let i=0;i<60000;i++){const x=Math.random()*w,y=Math.random()*h,l=2+Math.random()*4;c.strokeStyle=Math.random()<.5?'rgba(170,230,120,.10)':'rgba(10,50,15,.12)';c.beginPath();c.moveTo(x,y);c.lineTo(x+(Math.random()-.5)*2,y-l);c.stroke();}
  [[-PL+5.5,0,6],[PL-5.5,0,6],[-PL+11,0,4],[PL-11,0,4],[0,0,5]].forEach(([x,z,r])=>{const g=c.createRadialGradient(X(x),Z(z),0,X(x),Z(z),r*PX);g.addColorStop(0,'rgba(140,120,70,.16)');g.addColorStop(1,'rgba(140,120,70,0)');c.fillStyle=g;c.fillRect(X(x)-r*PX,Z(z)-r*PX,r*2*PX,r*2*PX);});
  if(S.band){const g=c.createLinearGradient(0,Z(-PW-EXT),0,Z(-PW*.15));g.addColorStop(0,'rgba(0,20,30,.42)');g.addColorStop(.85,'rgba(0,20,30,.30)');g.addColorStop(1,'rgba(0,20,30,0)');c.fillStyle=g;c.fillRect(0,0,w,Z(-PW*.15));}
  c.fillStyle='rgba(10,40,16,.35)';c.fillRect(0,0,w,Z(-PW)-PX*.6);c.fillRect(0,Z(PW)+PX*.6,w,h);c.fillRect(0,0,X(-PL)-PX*.6,h);c.fillRect(X(PL)+PX*.6,0,w,h);
  c.strokeStyle='rgba(255,255,255,.95)';c.lineWidth=.12*PX;c.shadowColor='rgba(255,255,255,.5)';c.shadowBlur=3;
  c.strokeRect(X(-PL),Z(-PW),PL*2*PX,PW*2*PX);
  c.beginPath();c.moveTo(X(0),Z(-PW));c.lineTo(X(0),Z(PW));c.stroke();
  c.beginPath();c.arc(X(0),Z(0),9.15*PX,0,7);c.stroke();
  [-1,1].forEach(s=>{const gx=s*PL;
    c.strokeRect(Math.min(X(gx),X(gx-s*BOXD)),Z(-BOXW),BOXD*PX,BOXW*2*PX);
    c.strokeRect(Math.min(X(gx),X(gx-s*5.5)),Z(-9.16),5.5*PX,18.32*PX);
    c.fillStyle='#fff';c.beginPath();c.arc(X(gx-s*11),Z(0),.25*PX,0,7);c.fill();
    c.beginPath();c.arc(X(gx-s*11),Z(0),9.15*PX,s>0?Math.PI-.93:-.93,s>0?Math.PI+.93:.93);c.stroke();
    [-1,1].forEach(t=>{c.beginPath();c.arc(X(gx),Z(t*PW),1*PX,s>0?(t>0?Math.PI:Math.PI/2):(t>0?-Math.PI/2:0),s>0?(t>0?Math.PI*1.5:Math.PI):(t>0?0:Math.PI/2));c.stroke();});});
  c.fillStyle='#fff';c.beginPath();c.arc(X(0),Z(0),.25*PX,0,7);c.fill();c.shadowBlur=0;});}
const pitch=new T.Mesh(new T.PlaneGeometry(PL*2+EXT*2,PW*2+EXT*2),HQ?new T.MeshStandardMaterial({roughness:.92,metalness:0}):new T.MeshLambertMaterial());pitch.rotation.x=-Math.PI/2;pitch.receiveShadow=HQ;scene.add(pitch);
const apron=new T.Mesh(new T.PlaneGeometry(320,260),new T.MeshLambertMaterial({color:'#173b22'}));apron.rotation.x=-Math.PI/2;apron.position.y=-.02;scene.add(apron);
const hemi=scene.children.find(o=>o.isHemisphereLight);
function crowdTexFor(S){const pal=S.seat?S.seat.concat(S.seat,['#e8e8e8','#222','#ff9f1c','#2f7bff']):['#ffd23f','#2f7bff','#ff5a5a','#e8e8e8','#3dff7a','#8a5cff','#ff9f1c','#ffffff','#1fb3ff','#d4ff3a','#222'];
  return canvasTex(1024,512,(c,w,h)=>{c.fillStyle=S.roof==='none'||S.band?'#3a3e48':'#10131c';c.fillRect(0,0,w,h);
  for(let y=4;y<h;y+=16){c.fillStyle='rgba(255,255,255,.05)';c.fillRect(0,y+12,w,3);
    for(let x=3;x<w;x+=11){if(Math.random()<.07)continue;const sx=x+Math.random()*3,sy=y+Math.random()*2;c.fillStyle=pal[Math.floor(Math.random()*pal.length)];c.fillRect(sx-4,sy+4,9,9);
      c.fillStyle=SKINS[Math.floor(Math.random()*SKINS.length)];c.beginPath();c.arc(sx+.5,sy+1.5,3.3,0,7);c.fill();
      if(Math.random()<.12){c.fillStyle=pal[Math.floor(Math.random()*pal.length)];c.fillRect(sx-6,sy-7,3,9);}}}});}
function adTexFor(S){const col=LEDS[S.led];return canvasTex(1024,64,(c,w,h)=>{const ads=['GOLAZO','THENEXUSVN','NEXUS CITY','LAST ZONE','RIM RUSH','SONICDECK'];for(let i=0;i<6;i++){c.fillStyle=col[i%3];c.fillRect(i*w/6,0,w/6,h);
  c.fillStyle=['#d4ff3a','#ffffff','#5cc8ff'][i%3];c.font='bold 26px Inter,Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(ads[i],i*w/6+w/12,h/2);}},[3,1]);}
function buildStadium(idx){const S=STADIUMS[idx]||STADIUMS[0];if(curStad===S)return;curStad=S;
  while(stadium.children.length){const o=stadium.children.pop();o.traverse(q=>{if(q.geometry)q.geometry.dispose();});}crowdTexs.length=0;
  pitch.material.map=pitchTexFor(S);pitch.material.needsUpdate=true;
  scene.background=canvasTex(4,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,S.sky[0]);g.addColorStop(.55,S.sky[1]);g.addColorStop(1,S.sky[2]);c.fillStyle=g;c.fillRect(0,0,w,h);});
  scene.fog.color.set(S.fog);sun.intensity=S.sun;sun.color.set(S.sunC);if(hemi)hemi.intensity=S.hemi;apron.material.color.set(S.snow?'#dfe8f2':S.band?'#2b5e2e':'#173b22');
  const day=S.roof==='none'||S.band;const sunDir=day?[-40,38,-30]:[-20,55,22];sun.userData.dir=sunDir;
  const crowd=crowdTexFor(S),adMat=new T.MeshBasicMaterial({map:adTexFor(S)});
  const standMat=new T.MeshLambertMaterial({color:S.stand}),roofMat=new T.MeshLambertMaterial({color:S.roof==='tile'?'#8a2a1c':S.roof==='cantilever'?'#e8ecf2':'#1a1e29'}),stripMat=new T.MeshBasicMaterial({color:S.id==='steel'?'#ffb070':S.id==='dome'?'#cfe6ff':'#fff6dc'}),snowMat=new T.MeshLambertMaterial({color:'#f4f8ff'});
  const add=(o,par)=>{(par||stadium).add(o);return o;};
  const box=(w,h,d,m,x,y,z,par)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);return add(o,par);};
  const glow=(x,y,z,sz,col,par)=>{const sp=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:col||'#fffbe8',depthWrite:false,transparent:true}));sp.scale.set(sz,sz,1);sp.position.set(x,y,z);return add(sp,par);};
  function tier(len,y0,z0,H,D,par){const L2=hyp(H,D);const t=crowd.clone();t.needsUpdate=true;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(len/16,L2/7);crowdTexs.push(t);
    const m=new T.Mesh(new T.PlaneGeometry(len,L2),new T.MeshLambertMaterial({map:t,side:T.DoubleSide}));m.position.set(0,y0+H/2,z0+D/2);m.rotation.x=Math.atan2(D,H);return add(m,par);}
  function side(len,dist,rotY,main){const g=new T.Group();add(g);
    let top=0;tier(len,.9,dist,10,17,g);top=11;let back=dist+17;
    if(S.tiers>=2){box(len,1.6,.4,adMat,0,11.6,dist+17.6,g);box(len,.8,2,standMat,0,12.6,dist+18,g);tier(len,13,dist+18.5,12,14,g);top=25;back=dist+32.5;}
    if(S.tiers>=3){box(len,1.4,.4,adMat,0,25.6,dist+32.8,g);tier(len,26.5,dist+33,10,11,g);top=36.5;back=dist+44;}
    box(len,top+2,1,standMat,0,(top+2)/2,back+.5,g);box(len,1.2,.4,standMat,0,.6,dist-.2,g);
    const ry=top+3.5,rd=back-dist+(S.roof==='dome'?30:8);
    if(S.roof==='strip'||S.roof==='dome'||S.roof==='truss'){const r=box(len+6,.7,rd,new T.MeshLambertMaterial({color:'#1a1e29'}),0,ry,dist+(back-dist)/2+(S.roof==='dome'?-11:2),g);
      if(S.snow)box(len+6,.25,rd,snowMat,0,ry+.45,r.position.z,g);
      const fz=r.position.z-rd/2+.5;box(len+6,.35,.6,stripMat,0,ry-.5,fz,g);for(let x=-len/2+8;x<len/2;x+=13)glow(x,ry-.9,fz,9,S.id==='steel'?'#ffb070':null,g);
      if(S.roof==='truss')for(let x=-len/2;x<=len/2;x+=7){const t=box(.35,.35,hyp(rd,7),new T.MeshLambertMaterial({color:'#4a4440'}),x,ry+3.4,r.position.z,g);t.rotation.x=Math.atan2(7,rd);box(.4,7,.4,new T.MeshLambertMaterial({color:'#4a4440'}),x,ry+3.5,back,g);}}
    else if(S.roof==='tile'){const r=box(len+4,.5,back-dist+8,roofMat,0,ry+2,dist+(back-dist)/2+1,g);r.rotation.x=-.28;for(let x=-len/2+5;x<len/2;x+=7)box(1.2,1.6,1.2,new T.MeshBasicMaterial({color:'#ff5a2a'}),x,ry-.6,dist-2,g);}
    else if(S.roof==='cantilever'){const r=box(len+4,.35,back-dist+10,roofMat,0,ry+1.5,dist+(back-dist)/2-1,g);r.rotation.x=-.12;for(let x=-len/2;x<=len/2;x+=12)box(.4,ry+2,.4,roofMat,x,(ry+2)/2,back,g);}
    if(main){/* players' tunnel under the main stand */
      const tm=new T.MeshLambertMaterial({color:'#20242e'}),fl=new T.MeshLambertMaterial({color:'#3a3f4a'}),lt=new T.MeshBasicMaterial({color:'#e9f2ff'});
      box(.4,3.4,20,tm,-2.6,1.7,dist+6,g);box(.4,3.4,20,tm,2.6,1.7,dist+6,g);box(5.6,.3,20,tm,0,3.45,dist+6,g);box(5.2,.05,20,fl,0,.03,dist+6,g);
      for(let z=dist-3;z<dist+16;z+=3)box(3.2,.08,.6,lt,0,3.28,z,g);
      const a=new T.Mesh(new T.CylinderGeometry(2.9,2.9,6,20,1,true,0,Math.PI),new T.MeshLambertMaterial({color:'#2a2f3c',side:T.DoubleSide}));a.rotation.set(Math.PI/2,0,Math.PI/2);a.position.set(0,0,dist-3.5);g.add(a);
      box(5.4,.9,.2,adMat,0,3.2,dist-6.4,g);}
    g.rotation.y=rotY;return g;}
  side(PL*2+44,PW+9,0,false);side(PL*2+44,PW+9,Math.PI,true);side(PW*2+40,PL+10,Math.PI/2,false);side(PW*2+40,PL+10,-Math.PI/2,false);
  /* LED boards (gap on the far side for the tunnel) */
  [[0,PW+3.5,PL*2+6,0],[-(PL+3)/2-3.6,-PW-3.5,PL+3-7,0],[(PL+3)/2+3.6,-PW-3.5,PL+3-7,0],[PL+4,0,PW*2,Math.PI/2],[-PL-4,0,PW*2,Math.PI/2]].forEach(([x,z,l,r])=>{const m=box(l,.9,.15,adMat,x,.45,z);m.rotation.y=r;});
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>{const pole=new T.Mesh(new T.CylinderGeometry(.025,.025,1.5,6),new T.MeshLambertMaterial({color:'#f4f4f4'}));pole.position.set(sx*PL,.75,sz*PW);add(pole);
    const f=new T.Mesh(new T.PlaneGeometry(.4,.28),new T.MeshLambertMaterial({color:S.seat?S.seat[0]:'#ffd400',side:T.DoubleSide}));f.position.set(sx*PL+.2,1.35,sz*PW);add(f);});
  if(S.towers)[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>{const x=sx*(PL+24),z=sz*(PW+26),h=S.tiers>=2?44:30;const pole=new T.Mesh(new T.CylinderGeometry(.6,.9,h,10),standMat);pole.position.set(x,h/2,z);add(pole);
    const bank=box(9,4.5,.8,stripMat,x,h+1,z);bank.lookAt(0,0,0);glow(x*.98,h+1,z*.98,38,S.id==='steel'?'#ffc890':null);});
  if(S.roof==='dome'){for(let i=0;i<28;i++){const a=i/28*Math.PI*2;glow(Math.cos(a)*(PL+6),33,Math.sin(a)*(PW+8),12,'#cfe6ff');}const ring=new T.Mesh(new T.TorusGeometry(1,.012,6,64),stripMat);ring.scale.set(PL+6,PW+8,1);ring.rotation.x=Math.PI/2;ring.position.y=33.5;add(ring);}
  if(S.lanterns){const lm=[new T.MeshBasicMaterial({color:'#ff3b2a'}),new T.MeshBasicMaterial({color:'#ffcc33'})];for(const z of [-1,1])for(let x=-PL;x<=PL;x+=3.2){const y=12+Math.cos((x/PL)*Math.PI*3)*1.2;const l=new T.Mesh(new T.SphereGeometry(.45,8,6),lm[(x/3.2|0)&1]);l.scale.y=1.3;l.position.set(x,y,z*(PW+16));add(l);glow(x,y,z*(PW+16),3,'#ff9a5a');}}
  if(S.cranes){const cm=new T.MeshLambertMaterial({color:'#d8572a'});for(let i=0;i<3;i++){const x=-40+i*40,z=-(PW+75);box(2,38,2,cm,x,19,z);box(30,1.6,1.6,cm,x+8,38,z);box(1,1,8,cm,x-6,36,z);}
    const sea=new T.Mesh(new T.PlaneGeometry(400,120),new T.MeshLambertMaterial({color:'#2a6f9a'}));sea.rotation.x=-Math.PI/2;sea.position.set(0,-.5,-(PW+110));add(sea);}
  if(S.hills){const hm=new T.MeshLambertMaterial({color:'#3f6b3a'});[[-170,-30,70],[-160,60,55],[170,-50,65],[175,40,60],[0,-190,90]].forEach(([x,z,r])=>{const h=new T.Mesh(new T.SphereGeometry(r,20,12,0,Math.PI*2,0,Math.PI/2),hm);h.scale.y=.45;h.position.set(x,-2,z);add(h);});}
  snowFx.visible=!!S.snow;}
/* falling snow for the ice stadium */
const SN=900,snowGeo=new T.BufferGeometry(),snowPos=new Float32Array(SN*3);for(let i=0;i<SN;i++){snowPos[i*3]=rnd(-70,70);snowPos[i*3+1]=rnd(0,40);snowPos[i*3+2]=rnd(-50,50);}
snowGeo.setAttribute('position',new T.BufferAttribute(snowPos,3));const snowFx=new T.Points(snowGeo,new T.PointsMaterial({color:'#ffffff',size:.18,transparent:true,opacity:.85,depthWrite:false}));snowFx.frustumCulled=false;snowFx.visible=false;scene.add(snowFx);
function snowTick(dt,cx){if(!snowFx.visible)return;for(let i=0;i<SN;i++){const k=i*3;snowPos[k+1]-=dt*(1.2+(i%7)*.15);snowPos[k]+=Math.sin(clock+i)*dt*.3;if(snowPos[k+1]<0){snowPos[k+1]=40;snowPos[k]=cx+rnd(-70,70);}}snowGeo.attributes.position.needsUpdate=true;}
const stripMat=new T.MeshBasicMaterial({color:'#fff6dc'}),standMat=new T.MeshLambertMaterial({color:'#262b38'});
/* goals: posts, stanchions and a real net: a cloth of knots on soft springs that the ball pushes and stretches (like the Rim Rush net) */
const postMat=new T.MeshLambertMaterial({color:'#ffffff'}),stanMat=new T.MeshLambertMaterial({color:'#d9dde6'});
const ND1=1.0,ND2=2.1,NSP=.2;const NETS=[];
const netMat=new T.LineBasicMaterial({color:'#f1f4f9',transparent:true,opacity:.82});
function tube(a,b,r,m){const d=new T.Vector3().subVectors(b,a),l=d.length();const t=new T.Mesh(new T.CylinderGeometry(r,r,l,12),m);t.position.copy(a).addScaledVector(d,.5);t.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());t.castShadow=HQ;return t;}
function buildGoal(s){const g=new T.Group();const V=(x,y,z)=>new T.Vector3(s*(PL+x),y,z);
  [-1,1].forEach(t=>{g.add(tube(V(0,0,t*GW),V(0,GH,t*GW),.065,postMat));g.add(tube(V(ND1,GH-.05,t*GW),V(ND2,0,t*GW),.03,stanMat));g.add(tube(V(0,GH,t*GW),V(ND1,GH-.05,t*GW),.03,stanMat));g.add(tube(V(0,.02,t*GW),V(ND2,.02,t*GW),.025,stanMat));});
  g.add(tube(V(0,GH,-GW-.06),V(0,GH,GW+.06),.065,postMat));g.add(tube(V(ND2,.02,-GW),V(ND2,.02,GW),.025,stanMat));g.add(tube(V(ND1,GH-.05,-GW),V(ND1,GH-.05,GW),.03,stanMat));
  scene.add(g);
  /* net knots */
  const Rr=[],pin=[],lk=[];const node=(dx,y,z,pn)=>{Rr.push(s*(PL+dx),y,z);pin.push(pn?1:0);return pin.length-1;};
  const grid=(nu,nv,f,pf)=>{const id=[];for(let v=0;v<nv;v++){id[v]=[];for(let u=0;u<nu;u++){const q=f(u/(nu-1),v/(nv-1));id[v][u]=node(q[0],q[1],q[2],pf(u,v,nu,nv));}}
    for(let v=0;v<nv;v++)for(let u=0;u<nu;u++){if(u<nu-1)lk.push(id[v][u],id[v][u+1]);if(v<nv-1)lk.push(id[v][u],id[v+1][u]);}};
  const Lt=ND1,Lb=hyp(ND2-ND1,GH-.05),Lall=Lt+Lb,nu=Math.round(GW*2/NSP)+1,nv=Math.round(Lall/NSP)+1;
  grid(nu,nv,(u,v)=>{const z=-GW+u*GW*2,l=v*Lall,sag=.06*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);if(l<=Lt)return [l,GH-l*.05-sag,z];const k=(l-Lt)/Lb;return [ND1+(ND2-ND1)*k+sag,(GH-.05)*(1-k),z];},(u,v,a,b)=>u===0||u===a-1||v===0||v===b-1);
  [-1,1].forEach(t=>{const su=Math.round(ND2/NSP)+1,sv=Math.round(GH/NSP)+1;grid(su,sv,(u,v)=>[u*lerp(ND2,ND1,v),v*(GH-.03),t*GW+t*.04*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)],(u,v,a,b)=>u===0||u===a-1||v===0||v===b-1);});
  const n=pin.length,R=new Float32Array(Rr),P=new Float32Array(Rr),Vv=new Float32Array(n*3),rl=new Float32Array(lk.length/2);
  for(let m=0;m<rl.length;m++){const i=lk[m*2]*3,j=lk[m*2+1]*3;rl[m]=Math.hypot(R[j]-R[i],R[j+1]-R[i+1],R[j+2]-R[i+2]);}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(lk.length*3),3));const line=new T.LineSegments(geo,netMat);line.frustumCulled=false;scene.add(line);
  const N={s,n,R,P,V:Vv,pin:new Uint8Array(pin),lk:new Uint16Array(lk),rl,line,wake:1,snd:0};NETS.push(N);netDraw(N);return g;}
function netDraw(N){const A=N.line.geometry.attributes.position.array,P=N.P,lk=N.lk;for(let m=0;m<lk.length;m++){const k=lk[m]*3;A[m*3]=P[k];A[m*3+1]=P[k+1];A[m*3+2]=P[k+2];}N.line.geometry.attributes.position.needsUpdate=true;}
const nearNet=(N,b)=>Math.abs(b.x-N.s*PL)<ND2+1.2&&Math.abs(b.z)<GW+1.4&&b.y<GH+1.2;
/* the ball against the net: knots in the ball's way are pushed onto its surface and carried along; their springs pull the ball back */
function netHit(N,dt){const P=N.P,V=N.V,R=N.R,pin=N.pin,b=ball.p,rr=.2,r2=rr*rr;let ax=0,ay=0,az=0,c=0;
  for(let i=0;i<N.n;i++){if(pin[i])continue;const k=i*3;const dx=P[k]-b.x;if(dx>rr||dx<-rr)continue;const dy=P[k+1]-b.y;if(dy>rr||dy<-rr)continue;const dz=P[k+2]-b.z;if(dz>rr||dz<-rr)continue;const d2=dx*dx+dy*dy+dz*dz;if(d2>=r2)continue;
    const d=Math.sqrt(d2)||1e-4;P[k]=b.x+dx/d*rr;P[k+1]=b.y+dy/d*rr;P[k+2]=b.z+dz/d*rr;V[k]=ball.v.x;V[k+1]=ball.v.y;V[k+2]=ball.v.z;ax+=R[k]-P[k];ay+=R[k+1]-P[k+1];az+=R[k+2]-P[k+2];c++;}
  if(c){N.wake=3.5;const kb=150;ball.v.x+=ax*kb*dt;ball.v.y+=ay*kb*dt;ball.v.z+=az*kb*dt;ball.v.multiplyScalar(Math.exp(-1.6*c*dt));
    if(N.snd<=0&&ball.v.length()>4){N.snd=.6;netSnd(Math.min(1,ball.v.length()/20));}}}
function netSim(N,dt){if(N.snd>0)N.snd-=dt;if(nearNet(N,ball.p))N.wake=Math.max(N.wake,1);if(N.wake<=0)return;N.wake-=dt;
  const P=N.P,V=N.V,R=N.R,pin=N.pin,lk=N.lk,rl=N.rl,K=55,C=Math.exp(-3.2*dt);
  for(let i=0;i<N.n;i++){if(pin[i])continue;const k=i*3;for(let a=0;a<3;a++){V[k+a]=(V[k+a]+(R[k+a]-P[k+a])*K*dt)*C;P[k+a]+=V[k+a]*dt;}V[k+1]-=1.5*dt;}
  for(let it=0;it<3;it++)for(let m=0;m<rl.length;m++){const a=lk[m*2],b=lk[m*2+1],i=a*3,j=b*3;const dx=P[j]-P[i],dy=P[j+1]-P[i+1],dz=P[j+2]-P[i+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz),mx=rl[m]*1.22;
    if(d>mx){const f=(d-mx)/d,wi=pin[a]?0:pin[b]?1:.5,wj=pin[b]?0:pin[a]?1:.5;P[i]+=dx*f*wi;P[i+1]+=dy*f*wi;P[i+2]+=dz*f*wi;P[j]-=dx*f*wj;P[j+1]-=dy*f*wj;P[j+2]-=dz*f*wj;}}
  netDraw(N);}
buildGoal(1);buildGoal(-1);
let clock=0;buildStadium(0);

/* ball */
const ballTex=canvasTex(256,128,(c,w,h)=>{c.fillStyle='#f6f6f6';c.fillRect(0,0,w,h);c.fillStyle='#1b2a6b';for(let i=0;i<10;i++){const x=(i%5)*w/5+(i>4?w/10:0),y=i>4?h*.72:h*.28;c.beginPath();for(let k=0;k<6;k++){const a=k/6*Math.PI*2;c.lineTo(x+Math.cos(a)*16,y+Math.sin(a)*12);}c.fill();}
  c.fillStyle='#d4ff3a';c.fillRect(0,h*.48,w,h*.04);});
const ballMesh=new T.Mesh(new T.SphereGeometry(BR,18,14),new T.MeshLambertMaterial({map:ballTex}));scene.add(ballMesh);
const shadowGeo=new T.CircleGeometry(.42,16);shadowGeo.rotateX(-Math.PI/2);
const shadowMat=new T.MeshBasicMaterial({color:'#000',transparent:true,opacity:.35,depthWrite:false});
const ballShadow=new T.Mesh(shadowGeo,shadowMat);ballShadow.scale.set(.35,1,.35);scene.add(ballShadow);

/* ---------- player models: rounded limbs with knees and elbows, shirt numbers ---------- */
const GEO={torso:new T.CylinderGeometry(.23,.18,.6,14),chest:new T.SphereGeometry(.235,14,10,0,Math.PI*2,0,Math.PI*.5),hips:new T.CylinderGeometry(.2,.215,.26,14),
  thigh:new T.CylinderGeometry(.095,.072,.44,10),shin:new T.CylinderGeometry(.07,.05,.44,10),boot:new T.BoxGeometry(.11,.08,.27),
  uarm:new T.CylinderGeometry(.07,.058,.3,10),farm:new T.CylinderGeometry(.052,.042,.28,10),hand:new T.SphereGeometry(.047,8,6),
  neck:new T.CylinderGeometry(.055,.062,.12,10),head:new T.SphereGeometry(.128,16,12),hair:new T.SphereGeometry(.136,16,10,0,Math.PI*2,0,Math.PI*.52),
  num:new T.PlaneGeometry(.24,.24),ring:new T.RingGeometry(.55,.72,28)};
GEO.thigh.translate(0,-.22,0);GEO.shin.translate(0,-.22,0);GEO.boot.translate(0,-.46,.05);GEO.uarm.translate(0,-.15,0);GEO.farm.translate(0,-.14,0);GEO.ring.rotateX(-Math.PI/2);
const matCache={};const mat=c=>matCache[c]||(matCache[c]=HQ?new T.MeshStandardMaterial({color:c,roughness:.75,metalness:0}):new T.MeshLambertMaterial({color:c}));
const BOOTS=['#111111','#f4f4f4','#ff3d6e','#18d0ff','#d4ff3a','#ff8a1c'];
const texMat=t=>HQ?new T.MeshStandardMaterial({map:t,roughness:.72,metalness:0}):new T.MeshLambertMaterial({map:t});
/* a face drawn on the head: the front of a three.js sphere is at u=.25 */
const faceCache={};function faceMat(sk,hr){const k=sk+'_'+hr;if(faceCache[k])return faceCache[k];const skin=SKINS[sk],hair=HAIRS[hr];
  const t=canvasTex(256,128,(c,w,h)=>{c.fillStyle=skin;c.fillRect(0,0,w,h);const cx=64;
    const sh=c.createRadialGradient(cx,70,4,cx,70,60);sh.addColorStop(0,'rgba(255,255,255,.08)');sh.addColorStop(1,'rgba(0,0,0,.18)');c.fillStyle=sh;c.fillRect(0,0,w,h);
    c.fillStyle=hair;c.fillRect(cx-22,44,16,3.5);c.fillRect(cx+6,44,16,3.5);
    [-1,1].forEach(s=>{c.fillStyle='#f4f1ea';c.beginPath();c.ellipse(cx+s*13,54,5.5,3.4,0,0,7);c.fill();c.fillStyle='#3a2414';c.beginPath();c.arc(cx+s*13,54,2.6,0,7);c.fill();c.fillStyle='#000';c.beginPath();c.arc(cx+s*13,54,1.2,0,7);c.fill();});
    c.fillStyle='rgba(0,0,0,.16)';c.beginPath();c.moveTo(cx,56);c.lineTo(cx-4,72);c.lineTo(cx+4,72);c.fill();
    c.strokeStyle='rgba(90,30,30,.75)';c.lineWidth=2.4;c.beginPath();c.moveTo(cx-8,82);c.quadraticCurveTo(cx,85,cx+8,82);c.stroke();
    if(hr%2===0){c.fillStyle=hair;c.globalAlpha=.25;c.beginPath();c.ellipse(cx,92,18,9,0,0,Math.PI);c.fill();c.globalAlpha=1;}});
  return faceCache[k]=texMat(t);}
/* printed shirt: the front of a cylinder is at u=0, the back at u=.5 */
const shirtCache={};function shirtMat(kit,num,nm){const k=kit.shirt+kit.shorts+num+(nm||'');if(shirtCache[k])return shirtCache[k];
  const t=canvasTex(512,256,(c,w,h)=>{c.fillStyle=kit.shirt;c.fillRect(0,0,w,h);
    const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(255,255,255,.10)');g.addColorStop(1,'rgba(0,0,0,.14)');c.fillStyle=g;c.fillRect(0,0,w,h);
    c.fillStyle=kit.shorts;[w*.25,w*.75].forEach(x=>c.fillRect(x-10,0,20,h));
    c.fillStyle=kit.shorts;c.beginPath();c.moveTo(0,0);c.lineTo(26,0);c.lineTo(0,40);c.fill();c.beginPath();c.moveTo(w,0);c.lineTo(w-26,0);c.lineTo(w,40);c.fill();c.fillRect(0,0,w,7);
    c.fillStyle=kit.shorts;c.textAlign='center';c.textBaseline='middle';if(nm){c.font='900 30px Inter,Arial,sans-serif';c.fillText(nm,w*.5,h*.2);}c.font='900 110px Inter,Arial,sans-serif';c.fillText(String(num),w*.5,h*.58);
    c.font='900 44px Inter,Arial,sans-serif';c.fillText(String(num),w*.93,h*.32);
    c.beginPath();c.arc(w*.06,h*.3,12,0,7);c.fill();c.fillStyle=kit.shirt;c.beginPath();c.arc(w*.06,h*.3,6,0,7);c.fill();});
  return shirtCache[k]=texMat(t);}
const numTex={};function numMat(n,col){const k=n+col;if(numTex[k])return numTex[k];const t=canvasTex(64,64,(c)=>{c.fillStyle=col;c.font='900 46px Inter,Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(n),32,35);});
  return numTex[k]=new T.MeshLambertMaterial({map:t,transparent:true,depthWrite:false});}
function buildPlayer(card,kit,num){const g=new T.Group();const skin=mat(SKINS[card.sk||0]),shirt=mat(kit.shirt),body=new T.Group();g.add(body);
  const add=(geo,m,par,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x||0,y||0,z||0);o.castShadow=HQ;(par||body).add(o);return o;};
  const torso=add(GEO.torso,shirtMat(kit,num||10,String(card.n).split(' ').pop().toUpperCase().slice(0,12)),null,0,1.33,0);torso.scale.z=.62;const chest=add(GEO.chest,shirt,null,0,1.6,0);chest.scale.set(1.04,.45,.64);
  const hips=add(GEO.hips,mat(kit.shorts),null,0,.97,0);hips.scale.z=.68;
  add(GEO.neck,skin,null,0,1.69,0);const head=add(GEO.head,faceMat(card.sk||0,card.hr||0),null,0,1.84,.01);head.scale.set(.93,1.08,.98);
  [-1,1].forEach(s=>{const e=add(GEO.hand,skin,null,s*.122,1.84,0);e.scale.set(.45,.8,.6);});
  const hs=(card.hr||0)%3;const hair=add(GEO.hair,mat(HAIRS[card.hr||0]),null,0,1.87,-.005);hair.rotation.x=-.28;if(hs===1)hair.scale.set(.98,.75,.98);if(hs===2)hair.scale.set(1.04,1.3,1.05);
  const legs=[],knees=[],arms=[],elbows=[];const boot=mat(BOOTS[(card.hr+card.sk)%BOOTS.length]);
  [-1,1].forEach(s=>{const hip=new T.Group();hip.position.set(s*.11,.92,0);body.add(hip);add(GEO.thigh,mat(kit.shorts===kit.shirt?kit.shirt:kit.shorts),hip).scale.set(1.05,.35,1.05);add(GEO.thigh,skin,hip);
    const kn=new T.Group();kn.position.y=-.44;hip.add(kn);add(GEO.shin,mat(kit.socks),kn);add(GEO.boot,boot,kn);legs.push(hip);knees.push(kn);
    const sh=new T.Group();sh.position.set(s*.29,1.58,0);body.add(sh);add(GEO.uarm,shirt,sh);const el=new T.Group();el.position.y=-.3;sh.add(el);add(GEO.farm,skin,el);add(GEO.hand,skin,el,0,-.3,0);
    sh.rotation.z=s*.1;el.rotation.x=-.35;arms.push(sh);elbows.push(el);});
  if(!HQ){const sh=new T.Mesh(shadowGeo,shadowMat);sh.position.y=.01;g.add(sh);}
  g.userData={legs,knees,arms,elbows,torso,body};return g;}
const meRing=new T.Mesh(GEO.ring,new T.MeshBasicMaterial({color:'#d4ff3a',transparent:true,opacity:.9,depthWrite:false}));meRing.position.y=.02;scene.add(meRing);meRing.visible=false;
const tgtRing=new T.Mesh(GEO.ring,new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.5,depthWrite:false}));tgtRing.scale.set(.7,1,.7);scene.add(tgtRing);tgtRing.visible=false;

/* ---------- audio ---------- */
let AC=null,crowdG=null;
function audio(){if(AC)return;try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(_){return;}
  const len=AC.sampleRate*2,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);let b=0;for(let i=0;i<len;i++){b=b*.97+(Math.random()*2-1)*.03;d[i]=b*3;}
  const src=AC.createBufferSource();src.buffer=buf;src.loop=true;const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=700;f.Q.value=.6;crowdG=AC.createGain();crowdG.gain.value=0;
  src.connect(f);f.connect(crowdG);crowdG.connect(AC.destination);src.start();}
function noise(dur,freq,vol,type){if(!AC)return;const n=AC.sampleRate*dur,buf=AC.createBuffer(1,n,AC.sampleRate),d=buf.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);
  const s=AC.createBufferSource();s.buffer=buf;const f=AC.createBiquadFilter();f.type=type||'lowpass';f.frequency.value=freq;const g=AC.createGain();g.gain.value=vol;s.connect(f);f.connect(g);g.connect(AC.destination);s.start();}
function kickSnd(p){noise(.09,420+p*500,.5+p*.4);}
function netSnd(p){noise(.35,2600,.18+p*.25,'highpass');noise(.25,500,.12*p);}
function whistle(n){if(!AC)return;for(let k=0;k<(n||1);k++){const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime+k*.42;o.frequency.value=2900;const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=28;lg.gain.value=180;lfo.connect(lg);lg.connect(o.frequency);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.02);g.gain.setValueAtTime(.12,t+(k===(n||1)-1?.55:.28));g.gain.linearRampToValueAtTime(0,t+(k===(n||1)-1?.62:.33));o.connect(g);g.connect(AC.destination);o.start(t);lfo.start(t);o.stop(t+.7);lfo.stop(t+.7);}}
function cheer(v){if(!crowdG||!AC)return;const t=AC.currentTime;crowdG.gain.cancelScheduledValues(t);crowdG.gain.setValueAtTime(crowdG.gain.value,t);crowdG.gain.linearRampToValueAtTime(v,t+.3);crowdG.gain.linearRampToValueAtTime(.06,t+3.5);}

/* ---------- UI ---------- */
const st=document.createElement('style');st.textContent=`
.nsx{position:absolute;inset:0;font-family:Inter,system-ui,sans-serif;color:#fff;pointer-events:none}
.nsx *{box-sizing:border-box}
.nsx .scr{position:absolute;inset:0;pointer-events:auto;overflow:auto;background:linear-gradient(180deg,rgba(6,10,24,.55),rgba(6,10,24,.92));padding:64px 18px 24px}
.nsx .wrap{max-width:1060px;margin:0 auto}
.nsx h1{font:italic 900 clamp(30px,6vw,58px)/1 "Space Grotesk",Inter,sans-serif;margin:0;letter-spacing:-.02em}
.nsx h1 b{color:#d4ff3a}
.nsx h2{font:800 22px/1.2 Inter,sans-serif;margin:0 0 10px}
.nsx .sub{opacity:.75;margin:6px 0 18px;font-size:14px}
.nsx .bar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:16px}
.nsx .pill{background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:6px 12px;font-size:13px;font-weight:700}
.nsx .pill.c{color:#ffd84a}
.nsx .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}
.nsx .tile{background:linear-gradient(160deg,rgba(255,255,255,.1),rgba(255,255,255,.03));border:1px solid rgba(255,255,255,.14);border-radius:16px;padding:16px;cursor:pointer;text-align:left;color:#fff;font:inherit;transition:transform .12s,border-color .12s}
.nsx .tile:hover{transform:translateY(-2px);border-color:#d4ff3a}
.nsx .tile .t{font-weight:800;font-size:18px;margin-bottom:4px}.nsx .tile .d{font-size:13px;opacity:.75}
.nsx .tile.big{grid-column:1/-1;background:linear-gradient(120deg,#1f6bff,#7b2fd1);border:0}
.nsx .btn{background:#d4ff3a;color:#101400;border:0;border-radius:12px;padding:11px 18px;font:800 14px Inter,sans-serif;cursor:pointer}
.nsx .btn.g{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.18)}
.nsx .btn:disabled{opacity:.4;cursor:default}
.nsx .back{margin-bottom:14px}
.nsx .row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.nsx .seg{display:flex;gap:6px;flex-wrap:wrap}.nsx .seg button{background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.16);border-radius:10px;padding:7px 12px;font:700 13px Inter,sans-serif;cursor:pointer}
.nsx .seg button.on{background:#d4ff3a;color:#101400;border-color:#d4ff3a}
.nsx .club{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);margin-bottom:8px}
.nsx .club.next{border-color:#d4ff3a;background:rgba(212,255,58,.1)}
.nsx .club.lock{opacity:.45}
.nsx .crest{width:38px;height:38px;border-radius:10px 10px 50% 50%;display:grid;place-items:center;font:900 11px Inter,sans-serif;flex:none;border:2px solid rgba(255,255,255,.6)}
.nsx .club .nm{flex:1;font-weight:800}.nsx .club .ov{font:900 18px Inter,sans-serif;color:#ffd84a;min-width:40px;text-align:right}
/* cards: own angled shape */
.nsx .card{position:relative;width:104px;height:142px;clip-path:polygon(14% 0,86% 0,100% 10%,100% 88%,50% 100%,0 88%,0 10%);padding:7px 8px;color:#111;cursor:pointer;flex:none;user-select:none}
.nsx .card.bronze{background:linear-gradient(155deg,#e2a36d,#8d5a33 70%,#5f3a1e)}
.nsx .card.silver{background:linear-gradient(155deg,#f4f7fb,#a9b5c1 70%,#6f7c89)}
.nsx .card.gold{background:linear-gradient(155deg,#fff0a6,#e0b43a 60%,#9b7414)}
.nsx .card.elite{background:linear-gradient(155deg,#38f5d6,#5b2bd6 60%,#1d0f52);color:#fff}
.nsx .card.winter{background:linear-gradient(155deg,#ffffff,#8fd3ff 55%,#2a6fd6);color:#0b2140}
.nsx .card .o{font:900 24px/1 Inter,sans-serif}.nsx .card .p{font:800 10px Inter,sans-serif;opacity:.85}
.nsx .card svg{position:absolute;right:6px;top:8px;width:50px;height:54px}
.nsx .card .n{position:absolute;left:6px;right:6px;top:68px;text-align:center;font:800 10.5px/1.15 Inter,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nsx .card .s{position:absolute;left:9px;right:7px;top:84px;display:grid;grid-template-columns:1fr 1fr;gap:0 4px;font:700 8.5px/1.4 Inter,sans-serif;white-space:nowrap}
.nsx .card .s b{font-weight:900}
.nsx .card .lv{position:absolute;left:8px;top:48px;font:900 9px Inter,sans-serif;background:rgba(0,0,0,.65);color:#d4ff3a;padding:1px 4px;border-radius:5px}
.nsx .card.sel{outline:0;filter:drop-shadow(0 0 0 #d4ff3a) brightness(1.15)}
.nsx .slot{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:2px}
.nsx .slot .card{transform:scale(.66);transform-origin:center;margin:-24px -18px}
.nsx .slot.sel .card{animation:nsxp .9s infinite}
@keyframes nsxp{50%{filter:brightness(1.35) drop-shadow(0 0 8px #d4ff3a)}}
.nsx .slot .pen{font:800 10px Inter,sans-serif;background:#ff4d4d;color:#fff;border-radius:6px;padding:0 4px}
.nsx .field{position:relative;width:100%;max-width:560px;aspect-ratio:.86;margin:0 auto;border-radius:16px;background:repeating-linear-gradient(0deg,#2f8a3a 0 9%,#38993f 9% 18%);border:2px solid rgba(255,255,255,.5);overflow:hidden}
.nsx .field:before{content:"";position:absolute;left:25%;right:25%;bottom:-1px;height:16%;border:2px solid rgba(255,255,255,.5);border-bottom:0}
.nsx .field:after{content:"";position:absolute;left:30%;right:30%;top:-12%;height:24%;border:2px solid rgba(255,255,255,.5);border-radius:50%}
.nsx .sq{display:grid;grid-template-columns:minmax(300px,560px) 1fr;gap:18px}
@media(max-width:820px){.nsx .sq{grid-template-columns:1fr}}
.nsx .list{display:flex;flex-wrap:wrap;gap:8px;align-content:flex-start}
.nsx .hud{position:absolute;inset:0;pointer-events:none}
.nsx .sb{position:absolute;top:12px;left:50%;transform:translateX(-50%);display:flex;align-items:stretch;border-radius:12px;overflow:hidden;font:800 15px Inter,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.4)}
.nsx .sb>div{padding:7px 12px;display:flex;align-items:center;gap:8px}
.nsx .sb .tm{background:rgba(10,14,30,.88)}.nsx .sb .sc{background:#fff;color:#101010;font-size:18px;min-width:64px;justify-content:center}.nsx .sb .clk{background:#d4ff3a;color:#101400;min-width:52px;justify-content:center}
.nsx .sb i{width:10px;height:10px;border-radius:3px;display:inline-block}
.nsx .mini{position:absolute;bottom:12px;left:50%;transform:translateX(-50%);width:190px;height:124px;border-radius:10px;background:rgba(10,30,14,.62);border:1px solid rgba(255,255,255,.3)}
.nsx .banner{position:absolute;top:24%;left:50%;transform:translate(-50%,-50%);font:italic 900 clamp(34px,8vw,84px)/1 "Space Grotesk",Inter,sans-serif;text-shadow:0 6px 30px rgba(0,0,0,.6);text-align:center;opacity:0;transition:opacity .25s}
.nsx .banner small{display:block;font:800 16px Inter,sans-serif;font-style:normal;margin-top:8px;color:#d4ff3a}
.nsx .hint{position:absolute;bottom:146px;left:50%;transform:translateX(-50%);background:rgba(0,0,0,.55);padding:6px 12px;border-radius:10px;font:600 13px Inter,sans-serif;white-space:nowrap}
.nsx .pw{position:absolute;bottom:150px;left:50%;transform:translateX(-50%);width:180px;height:12px;border-radius:6px;background:rgba(0,0,0,.5);overflow:hidden;display:none;border:1px solid rgba(255,255,255,.4)}
.nsx .pw i{display:block;height:100%;width:0;background:linear-gradient(90deg,#d4ff3a,#ffb020 70%,#ff3b3b)}
.nsx .tag{position:absolute;transform:translate(-50%,-100%);font:800 12px Inter,sans-serif;background:rgba(10,14,30,.8);padding:2px 7px;border-radius:7px;white-space:nowrap;border-bottom:2px solid #d4ff3a}
.nsx .keys{position:absolute;right:12px;bottom:12px;font:600 12px/1.6 Inter,sans-serif;background:rgba(0,0,0,.45);padding:8px 12px;border-radius:10px;opacity:.85}
.nsx .pauseb{position:absolute;right:12px;top:12px;pointer-events:auto}
.nsx .joy{position:absolute;left:0;bottom:0;width:50%;height:70%;pointer-events:auto;touch-action:none}
.nsx .joy .base{position:absolute;width:130px;height:130px;border-radius:50%;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.25);transform:translate(-50%,-50%);display:none}
.nsx .joy .knob{position:absolute;width:56px;height:56px;border-radius:50%;background:rgba(255,255,255,.4);transform:translate(-50%,-50%);display:none}
.nsx .tb{position:absolute;right:16px;bottom:18px;width:230px;height:200px;pointer-events:none}
.nsx .tb button{position:absolute;pointer-events:auto;border-radius:50%;border:2px solid rgba(255,255,255,.5);background:rgba(10,14,30,.6);color:#fff;font:800 12px Inter,sans-serif;touch-action:none}
.nsx .pad{position:absolute;right:14px;bottom:14px;width:300px;height:230px;pointer-events:none}
.nsx .pad button{position:absolute;pointer-events:auto;border-radius:50%;border:2px solid rgba(255,255,255,.55);background:radial-gradient(circle at 35% 30%,rgba(60,80,140,.85),rgba(10,14,30,.85));color:#fff;font:800 12px/1.1 Inter,sans-serif;touch-action:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;box-shadow:0 4px 14px rgba(0,0,0,.45);transition:transform .06s}
.nsx .pad button.on{transform:scale(.92);border-color:#d4ff3a}
.nsx .pad button kbd{font:800 10px Inter,sans-serif;background:rgba(255,255,255,.18);border-radius:4px;padding:0 4px}
.nsx .pad.mob kbd{display:none}
.nsx .pad .b2{right:0;bottom:38px;width:96px;height:96px;background:radial-gradient(circle at 35% 30%,#e6ff7a,#8fb51a);color:#111;font-size:15px}
.nsx .pad .b1{right:108px;bottom:0;width:76px;height:76px}
.nsx .pad .b3{right:118px;bottom:88px;width:66px;height:66px}
.nsx .pad .b4{right:62px;bottom:146px;width:66px;height:66px}
.nsx .pad .b5{right:0;bottom:146px;width:56px;height:56px;font-size:10.5px}
.nsx .pad .b0{right:196px;bottom:0;width:62px;height:62px;font-size:11px}
.nsx .pad button.dfn{background:radial-gradient(circle at 35% 30%,rgba(150,50,60,.9),rgba(40,10,16,.9))}
.nsx .pad .b2.dfn{background:radial-gradient(circle at 35% 30%,#7ad0ff,#1d5fa8);color:#fff}
.nsx .keys{position:absolute;left:12px;bottom:12px;font:600 12px Inter,sans-serif;background:rgba(0,0,0,.45);padding:6px 10px;border-radius:9px;opacity:.85;right:auto}
.nsx .card.star{background:linear-gradient(155deg,#2b2b2b,#4a3c18 50%,#0d0d0d);color:#ffd84a}
.nsx .card.rising{background:linear-gradient(155deg,#c8ff4a,#13905a 55%,#063a24);color:#fff}
.nsx .card.hero{background:linear-gradient(155deg,#ff8a4a,#c0143a 55%,#3a0612);color:#fff}
.nsx .card.legend{background:linear-gradient(155deg,#ffffff,#efe2c2 45%,#b8924a);color:#2a1d05}
.nsx .card.star:after,.nsx .card.rising:after,.nsx .card.hero:after,.nsx .card.legend:after,.nsx .card.elite:after,.nsx .card.winter:after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.4) 50%,transparent 60%);background-size:260% 100%;animation:nsxs 3.2s infinite;pointer-events:none}
@keyframes nsxs{from{background-position:160% 0}to{background-position:-60% 0}}
.nsx .card .pg{position:absolute;left:0;right:0;bottom:15px;text-align:center;font:900 7px Inter,sans-serif;letter-spacing:.05em;text-transform:uppercase;opacity:.9}
.nsx .card.miss{filter:grayscale(1) brightness(.35);cursor:default}
.nsx .walk{position:absolute;inset:0;display:grid;place-items:center;background:radial-gradient(circle at 50% 60%,rgba(255,216,74,.25),rgba(0,0,0,.92) 60%);pointer-events:auto;text-align:center}
.nsx .walk .big{font:italic 900 clamp(60px,14vw,150px)/1 "Space Grotesk",Inter,sans-serif;animation:nsxr .5s}
.nsx .walk .rays{position:absolute;inset:-50%;background:repeating-conic-gradient(rgba(255,230,150,.12) 0 8deg,transparent 8deg 20deg);animation:nsxrot 12s linear infinite;pointer-events:none}
@keyframes nsxrot{to{transform:rotate(360deg)}}
.nsx .hud.introOn .pad,.nsx .hud.introOn .mini,.nsx .hud.introOn .sb,.nsx .hud.introOn .keys,.nsx .hud.introOn .tag,.nsx .hud.introOn .hint,.nsx .hud.introOn .pauseb{display:none}
.nsx .intro{position:absolute;inset:0;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:56px 16px 28px}
.nsx .intro:empty{display:none}
.nsx .intro .ib{display:flex;align-items:center;gap:14px;background:rgba(8,12,26,.78);border-radius:14px;padding:10px 18px;font:900 clamp(16px,2.6vw,26px) Inter,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.4)}
.nsx .intro .it{display:flex;align-items:center;gap:8px}.nsx .intro .it i{width:14px;height:14px;border-radius:4px;display:inline-block}
.nsx .intro .vs{color:#d4ff3a;font-style:italic}
.nsx .intro .is{margin-top:8px;font:700 13px Inter,sans-serif;background:rgba(0,0,0,.5);padding:4px 10px;border-radius:8px;margin-bottom:auto}
.nsx .intro .btn{pointer-events:auto;font-size:16px;padding:13px 34px}
.nsx .modal{position:absolute;inset:0;background:rgba(0,0,0,.6);display:grid;place-items:center;pointer-events:auto}
.nsx .modal .box{background:#121a33;border:1px solid rgba(255,255,255,.15);border-radius:18px;padding:22px;min-width:280px;max-width:92vw;text-align:center}
.nsx .reveal{display:flex;gap:16px;justify-content:center;flex-wrap:wrap;margin:18px 0}
.nsx .reveal .card{transform:scale(1.2);margin:14px 10px;animation:nsxr .6s backwards}
@keyframes nsxr{from{transform:scale(.2) rotateY(90deg);opacity:0}}
.nsx .res{font:900 54px/1 Inter,sans-serif;margin:8px 0}
.nsx .small{font-size:12px;opacity:.7}
`;document.head.appendChild(st);
const root=document.createElement('div');root.className='nsx';hudRoot.appendChild(root);
const scr=document.createElement('div');scr.className='scr';root.appendChild(scr);
const hud=document.createElement('div');hud.className='hud';hud.hidden=true;root.appendChild(hud);

function avatar(c){const skin=SKINS[c.sk||0],hair=HAIRS[c.hr||0];
  return `<svg viewBox="0 0 50 54"><path d="M4 54c2-12 10-16 21-16s19 4 21 16z" fill="rgba(0,0,0,.35)"/><circle cx="25" cy="22" r="12" fill="${skin}"/><path d="M13 20c0-9 6-13 12-13s12 4 12 13c-3-5-7-6-12-6s-9 1-12 6z" fill="${hair}"/></svg>`;}
function cardHTML(c,extra){const t=tierOf(c),gk=c.pos==='GK',N=gk?STN_GK:STN;
  return `<div class="card ${t}" data-id="${c.id}" ${extra||''}><div class="o">${cOvr(c)}</div><div class="p">${posLabel(c.pos)}</div>${c.lv?`<div class="lv">+${c.lv}</div>`:''}${avatar(c)}
  <div class="n">${esc(c.n)}</div>${SPECIAL[t]?`<div class="pg">${L(TIERN[t][0],TIERN[t][1])}</div>`:''}<div class="s">${STK.map(k=>`<span><b>${cSt(c,k)}</b> ${L(N[k][0],N[k][1])}</span>`).join('')}</div></div>`;}
function teamOvr(){let s=0;save.xi.forEach((id,i)=>{const c=byId(id);s+=c?cOvr(c)-fitPen(c.pos,F433[i][0]):40;});return Math.round(s/11);}
const coinsTxt=()=>`<span class="pill c">🪙 ${save.coins.toLocaleString()}</span>`;
const clubName=c=>L(c.n[0],c.n[1]);
const crest=(c,ab)=>`<div class="crest" style="background:${c.c};color:${c.c2}">${ab}</div>`;
function show(html){scr.innerHTML=`<div class="wrap">${html}</div>`;scr.hidden=false;hud.hidden=true;scr.scrollTop=0;}
let screen='home',sel=null;

function home(){screen='home';const nx=CLUBS[save.lg%CLUBS.length];
  show(`<h1>GOL<b>AZO</b></h1><p class="sub">${L('Bóng đá 3D 11 đấu 11. Sưu tầm thẻ cầu thủ, xếp đội hình, đá giải và mở gói.','3D 11-a-side football. Collect player cards, build your XI, play the league and open packs.')}</p>
  <div class="bar">${coinsTxt()}<span class="pill">${L('Sức mạnh đội','Team rating')} ${teamOvr()}</span><span class="pill">${L('Mùa','Season')} ${save.season} · ${save.st.w}${L('T','W')} ${save.st.d}${L('H','D')} ${save.st.l}${L('B','L')}</span></div>
  <div class="grid">
   <button class="tile big" data-a="league"><div class="t">⚽ ${L('Giải Nexus · Trận tiếp theo','Nexus League · Next match')}</div><div class="d">${L('Gặp','Versus')} ${esc(clubName(nx))} (${nx.ovr})</div></button>
   <button class="tile" data-a="squad"><div class="t">🧩 ${L('Đội hình','Squad')}</div><div class="d">${L('Xếp 11 người ra sân, đội hình 4-3-3','Pick your starting 11, 4-3-3')}</div></button>
   <button class="tile" data-a="packs"><div class="t">🎁 ${L('Cửa hàng gói','Pack store')}</div><div class="d">${L('Mở gói để có cầu thủ mới','Open packs for new players')}</div></button>
   <button class="tile" data-a="album"><div class="t">📚 ${L('Bộ sưu tập thẻ','Card album')}</div><div class="d">${L(`${CAT.length} cầu thủ, 9 loại thẻ`,`${CAT.length} players, 9 card types`)}</div></button>
   <button class="tile" data-a="packs"${save.freeDay!==today()?' style="border-color:#d4ff3a"':''}><div class="t">🎁 ${L('Gói miễn phí hôm nay','Today\'s free pack')}</div><div class="d">${save.freeDay!==today()?L('Đã sẵn sàng, bấm để nhận','Ready, tap to claim'):L('Đã nhận, mai quay lại','Claimed, come back tomorrow')}</div></button>
   <button class="tile" data-a="train"><div class="t">📈 ${L('Huấn luyện','Training')}</div><div class="d">${L('Nâng chỉ số cầu thủ, bán bớt thẻ thừa','Level up players, sell spare cards')}</div></button>
   <button class="tile" data-a="event"><div class="t">❄️ ${L('Sự kiện · Cúp Mùa Đông','Event · Winter Cup')}</div><div class="d">${save.ev.done?L('Đã vô địch. Đá lại để nhận xu','Champions. Replay for coins'):L(`Thắng 3 trận để nhận cầu thủ Mùa Đông (${save.ev.stage}/3)`,`Win 3 matches for a Winter player (${save.ev.stage}/3)`)}</div></button>
   <button class="tile" data-a="friendly"><div class="t">🤝 ${L('Giao hữu','Friendly')}</div><div class="d">${L('Chọn đội bất kỳ để đá thử','Play any club')}</div></button>
   <button class="tile" data-a="opts"><div class="t">⚙️ ${L('Cài đặt trận','Match settings')}</div><div class="d">${L('Độ khó','Difficulty')}: ${L(DIFF[save.diff].n[0],DIFF[save.diff].n[1])} · ${save.dur} ${L('phút','min')}</div></button>
  </div>`);
  scr.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{audio();const a=b.dataset.a;
    if(a==='league')startMatch(CLUBS[save.lg%CLUBS.length],'league');else if(a==='squad')squad();else if(a==='packs')packs();else if(a==='train')train();else if(a==='album')album();else if(a==='event')eventScr();else if(a==='friendly')friendly();else if(a==='opts')opts();});
  if(save.first){save.first=false;persist();modal(`<h2>${L('Chào mừng tới Golazo!','Welcome to Golazo!')}</h2><p class="sub">${L('Bạn có 17 cầu thủ khởi đầu và 3.000 xu. Thắng trận để kiếm xu, mở gói để có người giỏi hơn.','You start with 17 players and 3,000 coins. Win matches to earn coins, open packs for better players.')}</p><button class="btn" data-x>OK</button>`);}}
function back(){return `<button class="btn g back" data-back>← ${L('Quay lại','Back')}</button>`;}
function wireBack(){const b=scr.querySelector('[data-back]');if(b)b.onclick=home;}
function modal(html,onClose){const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="box">${html}</div>`;root.appendChild(m);
  m.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{m.remove();if(onClose)onClose(b.dataset.x);});return m;}

function opts(){screen='opts';show(`${back()}<h2>${L('Cài đặt trận','Match settings')}</h2>
  <p class="sub">${L('Độ khó','Difficulty')}</p><div class="seg" id="df">${DIFF.map((d,i)=>`<button data-i="${i}" class="${i===save.diff?'on':''}">${L(d.n[0],d.n[1])}</button>`).join('')}</div>
  <p class="sub">${L('Thời lượng một trận (phút thật)','Match length (real minutes)')}</p><div class="seg" id="du">${[3,4,6,8].map(m=>`<button data-m="${m}" class="${m===save.dur?'on':''}">${m}</button>`).join('')}</div>
  <p class="sub">${L('Tên đội của bạn (chỉ lưu trên máy này)','Your club name (saved on this device only)')}</p><div class="row"><input id="cn" maxlength="22" value="${esc(save.club||'Nexus FC')}" style="background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);border-radius:10px;color:#fff;padding:9px 12px;font:700 14px Inter,sans-serif"><button class="btn g" id="cnb">${L('Lưu','Save')}</button></div>
  <p class="sub">${L('Sân nhà','Home stadium')}</p><div class="seg" id="sd">${STADIUMS.map((t,i)=>`<button data-s="${i}" class="${(save.stad||0)===i?'on':''}">${esc(L(t.n[0],t.n[1]))}</button>`).join('')}</div>
  <p class="sub">${L('Cảnh ra sân và bắt tay trước trận','Tunnel walk-out and handshake')}</p><div class="seg" id="wo">${[[1,L('Bật','On')],[0,L('Tắt','Off')]].map(([v,n])=>`<button data-w="${v}" class="${(save.intro!==false)===!!v?'on':''}">${n}</button>`).join('')}</div>
  <p class="sub">${L('Góc camera','Camera')}</p><div class="seg" id="cm">${[['tv',L('Gần (truyền hình)','Close (TV)')],['wide',L('Xa (thấy nhiều sân)','Wide (more pitch)')]].map(([k,n])=>`<button data-c="${k}" class="${(save.cam||'tv')===k?'on':''}">${n}</button>`).join('')}</div>
  <p class="sub">${L('Màu áo','Kit')}</p><div class="seg" id="kt">${KITS.map((k,i)=>`<button data-k="${i}" class="${i===save.kit?'on':''}" style="background:${k.c};color:${k.c2};border-color:${i===save.kit?'#d4ff3a':'transparent'}">${i+1}</button>`).join('')}</div>`);
  wireBack();scr.querySelectorAll('#df button').forEach(b=>b.onclick=()=>{save.diff=+b.dataset.i;persist();opts();});
  scr.querySelectorAll('#du button').forEach(b=>b.onclick=()=>{save.dur=+b.dataset.m;persist();opts();});
  scr.querySelectorAll('#kt button').forEach(b=>b.onclick=()=>{save.kit=+b.dataset.k;persist();opts();});
  scr.querySelectorAll('#cm button').forEach(b=>b.onclick=()=>{save.cam=b.dataset.c;persist();opts();});
  scr.querySelectorAll('#sd button').forEach(b=>b.onclick=()=>{save.stad=+b.dataset.s;persist();buildStadium(save.stad);opts();});
  scr.querySelectorAll('#wo button').forEach(b=>b.onclick=()=>{save.intro=b.dataset.w==='1';persist();opts();});
  scr.querySelector('#cnb').onclick=()=>{const v=scr.querySelector('#cn').value.trim().slice(0,22);save.club=v||'Nexus FC';persist();opts();};}

function friendly(){screen='friendly';show(`${back()}<h2>${L('Giao hữu','Friendly')}</h2><p class="sub">${L('Thưởng bằng một nửa trận giải.','Half the league rewards.')}</p>
  ${CLUBS.map((c,i)=>`<div class="club" data-i="${i}" style="cursor:pointer">${crest(c,c.ab)}<div class="nm">${esc(clubName(c))}</div><div class="ov">${c.ovr}</div></div>`).join('')}`);
  wireBack();scr.querySelectorAll('.club').forEach(e=>e.onclick=()=>startMatch(CLUBS[+e.dataset.i],'friendly'));}

function eventScr(){screen='event';const s=save.ev.stage;
  show(`${back()}<h2>❄️ ${L('Cúp Mùa Đông','Winter Cup')}</h2><p class="sub">${L('Thắng lần lượt 3 đội. Vô địch lần đầu nhận 1 cầu thủ Mùa Đông 86 điểm. Thua thì đá lại trận đó.','Beat 3 clubs in a row. First title gives a Winter player rated 86. Lose and you replay that match.')}</p>
  ${WCUP.map((c,i)=>`<div class="club ${i===s&&!save.ev.done?'next':i>s&&!save.ev.done?'lock':''}">${crest(c,c.ab)}<div class="nm">${esc(clubName(c))}<div class="small">${i<s||save.ev.done?'✓ '+L('Đã thắng','Won'):i===s?L('Trận tiếp theo','Next match'):''}</div></div><div class="ov">${c.ovr}</div></div>`).join('')}
  <button class="btn" id="evgo">${save.ev.done?L('Đá lại Cúp (thưởng xu)','Replay the Cup (coins)'):L('Vào trận','Play')}</button>`);
  wireBack();scr.querySelector('#evgo').onclick=()=>startMatch(WCUP[save.ev.done?Math.floor(Math.random()*3):s],'event');}

/* squad */
function squad(){screen='squad';const xiSet=new Set(save.xi);const res=save.cards.filter(c=>!xiSet.has(c.id)).sort((a,b)=>cOvr(b)-cOvr(a));
  const slots=F433.map(([p,fx,fz],i)=>{const c=byId(save.xi[i]);const pen=c?fitPen(c.pos,p):0;const left=50+fz*40,top=90-(fx+.95)/1.05*76;
    return `<div class="slot ${sel&&sel.k==='xi'&&sel.i===i?'sel':''}" data-si="${i}" style="left:${left}%;top:${top}%">${c?cardHTML(c):''}<div class="pen" style="${pen?'':'background:rgba(0,0,0,.5)'}">${posLabel(p)}${pen?' −'+pen:''}</div></div>`;}).join('');
  show(`${back()}<div class="row" style="justify-content:space-between"><h2>${L('Đội hình','Squad')} · 4-3-3</h2><div class="row">${coinsTxt()}<span class="pill">${L('Sức mạnh','Rating')} ${teamOvr()}</span><button class="btn g" id="auto">${L('Tự xếp mạnh nhất','Auto best XI')}</button></div></div>
  <p class="sub">${L('Bấm một cầu thủ trên sân, rồi bấm người thay ở bên phải (hoặc một cầu thủ khác trên sân để đổi chỗ). Đá sai vị trí bị trừ điểm (số đỏ).','Tap a player on the pitch, then tap a replacement on the right (or another pitch player to swap). Out-of-position players lose points (red number).')}</p>
  <div class="sq"><div class="field">${slots}</div><div><h2 style="font-size:16px">${L('Dự bị và kho','Bench and reserves')} (${res.length})</h2><div class="list">${res.map(c=>cardHTML(c,'data-ri="'+c.id+'"')).join('')}</div></div></div>`);
  wireBack();
  scr.querySelector('#auto').onclick=()=>{autoXI();sel=null;squad();};
  scr.querySelectorAll('[data-si]').forEach(e=>e.onclick=()=>{const i=+e.dataset.si;
    if(sel&&sel.k==='xi'&&sel.i!==i){const t=save.xi[i];save.xi[i]=save.xi[sel.i];save.xi[sel.i]=t;sel=null;persist();}
    else if(sel&&sel.k==='res'){save.xi[i]=sel.id;sel=null;persist();}
    else sel=sel&&sel.k==='xi'&&sel.i===i?null:{k:'xi',i};squad();});
  scr.querySelectorAll('[data-ri]').forEach(e=>e.onclick=()=>{const id=e.dataset.ri;
    if(sel&&sel.k==='xi'){save.xi[sel.i]=id;sel=null;persist();squad();}
    else{sel={k:'res',id};scr.querySelectorAll('.list .card').forEach(x=>x.classList.toggle('sel',x.dataset.id===id));
      scr.querySelectorAll('.slot').forEach(x=>x.classList.add('sel'));}});}
function autoXI(){const used=new Set(),xi=[];
  const order=F433.map((f,i)=>i).sort((a,b)=>(F433[a][0]==='GK'?-1:0)-(F433[b][0]==='GK'?-1:0));
  order.forEach(i=>{let best=null,bv=-1e9;save.cards.forEach(c=>{if(used.has(c.id))return;const v=cOvr(c)-fitPen(c.pos,F433[i][0]);if(v>bv){bv=v;best=c;}});used.add(best.id);xi[i]=best.id;});
  save.xi=xi;persist();}

/* packs */
function packs(){screen='packs';const freeOk=save.freeDay!==today();
  show(`${back()}<div class="row" style="justify-content:space-between"><h2>${L('Cửa hàng gói','Pack store')}</h2>${coinsTxt()}</div>
  <p class="sub">${L('Xu kiếm được khi đá trận và bán thẻ. Không dùng tiền thật.','Coins come from matches and selling cards. No real money.')}</p>
  <div class="grid">${PACKS.map(p=>{const dis=p.daily?!freeOk:save.coins<p.cost;return `<div class="tile" style="cursor:default"><div class="t">${L(p.n[0],p.n[1])}</div><div class="d">${L(p.d[0],p.d[1])}</div><div class="row" style="margin-top:12px"><button class="btn" data-p="${p.id}" ${dis?'disabled':''}>${p.daily?(freeOk?L('Nhận miễn phí','Claim free'):L('Mai quay lại','Come back tomorrow')):'🪙 '+p.cost.toLocaleString()}</button></div></div>`;}).join('')}</div>`);
  wireBack();scr.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>openPack(PACKS.find(p=>p.id===b.dataset.p)));}
function openPack(p){if(p.daily){if(save.freeDay===today())return;save.freeDay=today();}else{if(save.coins<p.cost)return;save.coins-=p.cost;}
  const got=p.draw();save.cards.push(...got);persist();got.sort((a,b)=>cOvr(b)-cOvr(a));const best=got[0];
  const done=()=>{modal(`<h2>${L(p.n[0],p.n[1])}</h2><div class="reveal">${got.map((c,i)=>cardHTML(c,`style="animation-delay:${i*.35}s"`)).join('')}</div><button class="btn" data-x>${L('Nhận','Collect')}</button>`,()=>packs());};
  kickSnd(.8);if(cOvr(best)<82&&!SPECIAL[tierOf(best)]){done();return;}
  /* walk-out for a big card: position, then rating, then the card */
  const w=document.createElement('div');w.className='walk';root.appendChild(w);cheer(.3);
  const stage=(html,ms)=>new Promise(r=>{w.innerHTML=`<div class="rays"></div><div>${html}</div>`;setTimeout(r,ms);});
  (async()=>{await stage(`<div class="big" style="color:#fff">${posLabel(best.pos)}</div>`,900);await stage(`<div class="big" style="color:#ffd84a">${cOvr(best)}</div><div class="sub">${L(TIERN[tierOf(best)][0],TIERN[tierOf(best)][1])}</div>`,1000);
    cheer(.6);await stage(`<div class="reveal">${cardHTML(best,'style="transform:scale(1.7);margin:60px"')}</div><div style="font:900 22px Inter,sans-serif;margin-top:20px">${esc(best.n)}</div>`,1700);w.remove();done();})();}
/* album: every card in the game, owned ones lit */
function album(f){screen='album';f=f||'all';const have=new Set(save.cards.map(c=>c.cid).filter(Boolean));const progs=['bronze','silver','gold','elite','rising','star','hero','legend','winter'];
  const list=CAT.filter(c=>f==='all'||c.prog===f);
  show(`${back()}<div class="row" style="justify-content:space-between"><h2>${L('Bộ sưu tập thẻ','Card album')}</h2><span class="pill">${L('Đã có','Owned')} ${CAT.filter(c=>have.has(c.cid)).length}/${CAT.length}</span></div>
  <p class="sub">${L('Mọi cầu thủ trong Golazo. Thẻ sáng là thẻ bạn đã có, thẻ tối là thẻ còn thiếu: mở gói hoặc đá sự kiện để có.','Every player in Golazo. Lit cards are yours, dark ones are still missing: open packs or play events to get them.')}</p>
  <div class="seg" style="margin-bottom:14px">${['all'].concat(progs).map(k=>`<button data-f="${k}" class="${k===f?'on':''}">${k==='all'?L('Tất cả','All'):L(TIERN[k][0],TIERN[k][1])} ${k==='all'?'':'('+CAT.filter(c=>c.prog===k&&have.has(c.cid)).length+'/'+CAT.filter(c=>c.prog===k).length+')'}</button>`).join('')}</div>
  <div class="list">${list.map(c=>cardHTML(c,have.has(c.cid)?'':'class-miss')).join('').replace(/class="card ([a-z]+)" data-id="([^"]+)" class-miss/g,'class="card $1 miss" data-id="$2"')}</div>`);
  wireBack();scr.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>album(b.dataset.f));}

/* training */
const trainCost=c=>Math.round((cOvr(c)-38)*35*((c.lv||0)+1));
const sellVal=c=>Math.max(120,Math.round(Math.pow(Math.max(0,cOvr(c)-45),2)*3.2));
function train(id){screen='train';const xiSet=new Set(save.xi);const list=save.cards.slice().sort((a,b)=>cOvr(b)-cOvr(a));const c=id&&byId(id);
  show(`${back()}<div class="row" style="justify-content:space-between"><h2>${L('Huấn luyện','Training')}</h2>${coinsTxt()}</div>
  <p class="sub">${L('Chọn một cầu thủ. Mỗi lần huấn luyện +1 tất cả chỉ số, tối đa +5. Bán thẻ thừa để lấy xu (cầu thủ đang đá chính không bán được).','Pick a player. Each training adds +1 to all stats, up to +5. Sell spare cards for coins (starters cannot be sold).')}</p>
  ${c?`<div class="tile" style="cursor:default;display:flex;gap:18px;align-items:center;margin-bottom:16px">${cardHTML(c)}<div><div class="t">${esc(c.n)} · ${posLabel(c.pos)} · ${L(TIERN[tierOf(c)][0],TIERN[tierOf(c)][1])}</div>
    <div class="d">${L('Cấp','Level')} +${c.lv||0}/5</div><div class="row" style="margin-top:10px">
    <button class="btn" id="tr" ${(c.lv||0)>=5||save.coins<trainCost(c)?'disabled':''}>📈 ${(c.lv||0)>=5?L('Tối đa','Max'):'🪙 '+trainCost(c).toLocaleString()}</button>
    <button class="btn g" id="sl" ${xiSet.has(c.id)?'disabled':''}>${L('Bán','Sell')} 🪙 ${sellVal(c).toLocaleString()}</button></div>
    <div class="row" style="margin-top:10px"><input id="rn" maxlength="22" value="${esc(c.n)}" style="background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.2);border-radius:10px;color:#fff;padding:8px 10px;font:700 13px Inter,sans-serif"><button class="btn g" id="rnb">${L('Đổi tên','Rename')}</button></div><div class="small">${L('Tên mới chỉ lưu trên máy này.','The new name is saved on this device only.')}</div></div></div>`:''}
  <div class="list">${list.map(x=>cardHTML(x,'data-ti="'+x.id+'"'+(x.id===id?' style="filter:brightness(1.3)"':''))).join('')}</div>`);
  wireBack();scr.querySelectorAll('[data-ti]').forEach(e=>e.onclick=()=>train(e.dataset.ti));
  if(c){const tr=scr.querySelector('#tr'),sl=scr.querySelector('#sl');
    scr.querySelector('#rnb').onclick=()=>{const v=scr.querySelector('#rn').value.trim().slice(0,22);if(v){c.n=v;persist();train(c.id);}};
    tr.onclick=()=>{const k=trainCost(c);if(save.coins<k||(c.lv||0)>=5)return;save.coins-=k;c.lv=(c.lv||0)+1;persist();kickSnd(.5);train(c.id);};
    sl.onclick=()=>{if(xiSet.has(c.id))return;if(sl.dataset.ok!=='1'){sl.dataset.ok='1';sl.textContent=L('Bấm lần nữa để bán','Tap again to sell');return;}
      save.coins+=sellVal(c);save.cards=save.cards.filter(x=>x.id!==c.id);persist();train();};}}

/* ---------- match ---------- */
let M=null;
const ball={p:new T.Vector3(0,BR,0),v:new T.Vector3(),owner:null,last:0,kicker:null,kickT:0,target:null,shot:null,spin:0};
const keys={};let inp={x:0,z:0},sprint=false,charge=-1,touchDir={x:0,z:0};
function tdir(team){return team===0?1:-1;}
function oppGoalX(team){return tdir(team)*PL;}
function startMatch(club,mode){audio();sel=null;
  if(M)endMatchCleanup();
  const df=DIFF[save.diff];const kit=KITS[save.kit];
  let oc=club.c,oc2=club.c2;
  const cd=(a,b)=>{const A=new T.Color(a),B=new T.Color(b);return Math.abs(A.r-B.r)+Math.abs(A.g-B.g)+Math.abs(A.b-B.b);};
  if(cd(oc,kit.c)<.6){const t=oc;oc=oc2;oc2=t;}
  const kits=[{shirt:kit.c,shorts:kit.c2,socks:kit.c,gk:'#1fd17a'},{shirt:oc,shorts:oc2,socks:oc,gk:'#ff8a1c'}];
  const myCards=save.xi.map(id=>byId(id));
  const oppCards=teamFor(club,(club.ovr*977+save.season*31+(mode==='event'?7:0))|0,df.o);
  buildStadium(mode==='event'?7:(mode==='league'&&save.lg%2===1&&club.st!=null)?club.st:mode==='friendly'&&club.st!=null?club.st:(save.stad||0));
  M={kits,club,mode,df:df.f,dur:save.dur*60,t:0,score:[0,0],state:'kickoff',stT:0,half:1,scorers:[],kick:0,players:[],teams:[[],[]],me:null,switchCD:0,stats:{sh:[0,0],ps:[0,0],pos:[0,0]},banner:null};
  [myCards,oppCards].forEach((cards,tm)=>{cards.forEach((c,i)=>{const role=F433[i][0];const pen=tm===0?fitPen(c.pos,role):0;
    const k=kits[tm];const mesh=buildPlayer(c,{shirt:role==='GK'?k.gk:k.shirt,shorts:role==='GK'?'#111':k.shorts,socks:role==='GK'?k.gk:k.socks},[1,3,4,5,2,8,6,10,11,9,7][i]);scene.add(mesh);
    const s=k2=>clamp(cSt(c,k2)-pen,20,99);
    const p={team:tm,i,role,card:c,mesh,pos:new T.Vector3(),vel:new T.Vector3(),face:tm===0?0:Math.PI,phase:Math.random()*6,stun:0,tkCD:0,decT:0,lock:false,waitT:0,dive:0,ignT:0,
      pac:s('pac'),sho:s('sho'),pas:s('pas'),dri:s('dri'),def:s('def'),phy:s('phy'),fx:F433[i][1],fz:F433[i][2]};
    if(role==='GK'){p.gk=clamp(Math.round((cSt(c,'def')+cSt(c,'dri')+cSt(c,'phy'))/3)-pen,20,99);}
    M.players.push(p);M.teams[tm].push(p);});});
  scr.hidden=true;hud.hidden=false;buildHud();kickoff(0);cheer(.2);if(save.intro===false)whistle(1);else startIntro();
  if(!save.seenKeys){save.seenKeys=true;persist();}
}
function homePos(p,att){const d=tdir(p.team);let fx=p.fx,fz=p.fz;
  if(M.state==='kickoff'){fx=Math.min(fx*.92,-.03);if(p.role==='ST'&&p.team===M.kick)fx=-.005;return new T.Vector3(d*fx*PL,0,d*fz*PW*.9);}
  const bx=ball.p.x*d/PL,bz=ball.p.z*d/PW;
  if(p.role==='GK'){return new T.Vector3(d*(-PL+1.2+Math.max(0,bx+.5)*4),0,d*clamp(bz*PW*.18,-2.6,2.6));}
  fx=fx+(att?.24:-.04)+bx*.42;fz=fz*(att?1:.78)+bz*.28;
  const g=GRP[p.role];if(g==='D')fx=Math.min(fx,att?.3:.05);if(g==='A'&&!att)fx=Math.max(fx,-.35);
  fx=clamp(fx,-.9,.86);fz=clamp(fz,-.95,.95);return new T.Vector3(d*fx*PL,0,d*fz*PW);}
function placeAll(){M.players.forEach(p=>{const h=homePos(p,false);p.pos.copy(h);p.vel.set(0,0,0);p.face=p.team===0?0:Math.PI;p.stun=0;p.lock=false;p.dive=0;});}
function kickoff(team){M.state='kickoff';M.kick=team;M.stT=0;ball.owner=null;ball.shot=null;ball.target=null;ball.p.set(0,BR,0);ball.v.set(0,0,0);placeAll();
  const st=M.teams[team].find(p=>p.role==='ST');st.pos.set(-tdir(team)*.6,0,0);give(st,true);st.waitT=1.1;
  if(team===0)setMe(st);else setMe(M.teams[0].find(p=>p.role==='ST'));}
function give(p,lock){ball.owner=p;ball.target=null;ball.shot=null;ball.last=p.team;ball.v.set(0,0,0);p.lock=!!lock;if(lock)p.waitT=.9;if(p.team===0&&p.role!=='GK')setMe(p);}
function setMe(p){if(!p)return;M.me=p;if(tagEl)tagEl.textContent=p.card.n;}
function restart(team,pos,kind){M.state='restart';M.stT=0;M.rk=kind;ball.shot=null;ball.target=null;ball.v.set(0,0,0);
  let taker;if(kind==='gk')taker=M.teams[team].find(p=>p.role==='GK');
  else{taker=null;let bd=1e9;M.teams[team].forEach(p=>{if(p.role==='GK')return;const d=hyp(p.pos.x-pos.x,p.pos.z-pos.z);if(d<bd){bd=d;taker=p;}});}
  taker.pos.set(pos.x,0,pos.z);ball.p.set(pos.x,BR,pos.z);
  M.players.forEach(p=>{if(p.team!==team){const dx=p.pos.x-pos.x,dz=p.pos.z-pos.z,d=hyp(dx,dz);if(d<8&&d>0.01){p.pos.x=pos.x+dx/d*8;p.pos.z=pos.z+dz/d*8;}}});
  give(taker,true);taker.waitT=1;taker.face=Math.atan2(-pos.z,oppGoalX(team)*.6-pos.x);
  showBanner(kind==='corner'?L('Phạt góc','Corner'):kind==='gk'?L('Phát bóng','Goal kick'):L('Ném biên','Throw-in'),'',1.1,true);}

/* kicking */
function releaseBall(p){ball.blk=null;p.kickA=.32;ball.owner=null;ball.kicker=p;ball.kickT=.28;ball.last=p.team;if(p.lock){p.lock=false;}if(M.state==='kickoff'||M.state==='restart'){M.state='play';}}
function passTo(p,mate,through,lob){const d=tdir(p.team);let dest=mate.pos.clone().addScaledVector(mate.vel,.45);if(through){dest.x+=d*7;dest.z+=(Math.random()-.5)*2;}
  dest.x=clamp(dest.x,-PL+1,PL-1);dest.z=clamp(dest.z,-PW+1,PW-1);
  const dx=dest.x-ball.p.x,dz=dest.z-ball.p.z,dist=hyp(dx,dz);let a=Math.atan2(dz,dx);
  const err=(100-p.pas)*.0016+(p.stun?0.05:0);a+=gauss()*err;
  const lofted=lob||dist>27||(M.rk==='corner'&&M.state==='restart');
  releaseBall(p);
  if(lofted){const vy=clamp(dist*.24,lob?6:5,12),t=2*vy/G,vh=dist/t*.92;ball.v.set(Math.cos(a)*vh,vy,Math.sin(a)*vh);}
  else{const sp=clamp(dist*.62+6.5,8,26);ball.v.set(Math.cos(a)*sp,0,Math.sin(a)*sp);}
  ball.target=mate;p.face=a;M.stats.ps[p.team]++;kickSnd(.35);
  if(p.team===0&&mate.role!=='GK')setMe(mate);}
function shoot(p,power,aimZ){const d=tdir(p.team),gx=oppGoalX(p.team);
  const dist=hyp(gx-ball.p.x,ball.p.z);let tz=aimZ;let ty=.35+power*1.5;
  const opp=M.teams[1-p.team],pres=Math.min(...opp.map(o=>hyp(o.pos.x-p.pos.x,o.pos.z-p.pos.z)));
  const err=(100-p.sho)*.0028+dist*.0028+(pres<1.6?.05:0)+(p.team===1?(.06/M.df-.06):0);
  tz+=gauss()*err*dist*.55;ty+=Math.abs(gauss())*err*dist*.22;if(power>.88)ty+=(power-.88)*9;
  const sp=15+power*17+p.sho*.04;const tx=gx+d*.3,dx=tx-ball.p.x,dz=tz-ball.p.z,dh=hyp(dx,dz),t=dh/sp;
  const vy=(ty-ball.p.y+.5*G*t*t)/t;releaseBall(p);ball.v.set(dx/dh*sp,vy,dz/dh*sp);p.face=Math.atan2(dz,dx);
  ball.target=null;M.stats.sh[p.team]++;kickSnd(.6+power*.4);
  /* keeper save roll, decided at the kick */
  const gk=M.teams[1-p.team].find(q=>q.role==='GK');const reach=Math.abs(tz-gk.pos.z);const onT=Math.abs(tz)<GW&&ty<GH;
  let ps=.92-reach*.15-(sp-20)*.012+(gk.gk-70)*.011-(p.sho-70)*.007-Math.max(0,16-dist)*.012;
  if(gk.team===1)ps*=Math.pow(M.df,.5);else ps/=Math.pow(M.df,.35);
  ball.shot={team:p.team,by:p,save:onT&&Math.random()<clamp(ps,.04,.9),tz,ty,onT};
  const ux=dx/dh,uz=dz/dh;let bb=null,bt=99;M.teams[1-p.team].forEach(q=>{if(q.role==='GK'||q.stun>0)return;const rx=q.pos.x-ball.p.x,rz=q.pos.z-ball.p.z,t=rx*ux+rz*uz;if(t<1||t>11)return;const lat=Math.abs(rx*uz-rz*ux);
    if(lat<(q.block?1.15:.6)&&t<bt&&Math.random()<(q.block?.62:.24)*(q.def/80)*(q.team===1?Math.sqrt(M.df):1)){bt=t;bb=q;}});if(bb)ball.blk={p:bb};
  cheer(.18);}
function tryTackle(p,slide){const o=ball.owner;if(!o||o.team===p.team)return false;const dd=hyp(o.pos.x-p.pos.x,o.pos.z-p.pos.z);const rng=slide?3.2:1.8;
  p.tkCD=slide?1.4:.7;if(dd>rng){if(slide){p.stun=.9;p.vel.multiplyScalar(1.6);}return false;}
  let pr=clamp((slide?.55:.46)+(p.def-o.dri)*.012,.12,.88);if(o.skillT>0)pr*=.3;if(p.block)pr*=1.15;
  if(p.team===1)pr*=M.df;else pr/=Math.pow(M.df,.6);
  if(Math.random()<pr){if(slide){ball.owner=null;ball.last=p.team;ball.kicker=o;ball.kickT=.6;const a=Math.atan2(o.pos.z-p.pos.z,o.pos.x-p.pos.x);ball.v.set(Math.cos(a)*6+p.vel.x*.5,0,Math.sin(a)*6+p.vel.z*.5);p.stun=.5;}
    else give(p);o.stun=.45;kickSnd(.3);return true;}
  p.stun=slide?1.1:.35;return false;}

/* input: five context buttons (attack / defend) plus sprint
   attack: J pass, K shoot (hold), L through ball, I lofted pass or cross, O skill move
   defend: J tackle, K switch player, L slide tackle, I block (hold: stay goal-side and block shots), O call a teammate to press */
const KEYB={KeyJ:1,Space:1,KeyK:2,KeyL:3,KeyI:4,KeyO:5};
function onKey(e,down){if(!M||scr.hidden===false)return;const k=e.code;keys[k]=down;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))e.preventDefault();
  if(e.repeat)return;if(KEYB[k])act(KEYB[k],down);else if(down&&k==='KeyQ')actSwitch();else if(down&&(k==='Escape'||k==='KeyP'))pause();}
const kd=e=>onKey(e,true),ku=e=>onKey(e,false);
window.addEventListener('keydown',kd);window.addEventListener('keyup',ku);
function inputVec(){let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),z=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
  x+=touchDir.x;z+=touchDir.z;const l=hyp(x,z);if(l>1){x/=l;z/=l;}return {x,z};}
const myBall=()=>M&&ball.owner&&ball.owner.team===0;
const attacking=()=>M&&M.me&&ball.owner===M.me;
function act(b,down){if(!M||M.paused||M.state==='end')return;if(M.state==='intro'){if(down)endIntro();return;}
  if(M.state==='goal'){if(down&&M.cel&&M.cel.t>1.5)M.cel.t=99;return;}
  const me=M.me;if(!me)return;
  if(attacking()){if(b===2){if(down)actShootDown();else actShootUp();return;}if(!down)return;
    if(b===1)actPass(false);else if(b===3)actPass(true);else if(b===4)actPass(false,true);else if(b===5)actSkill();return;}
  if(b===4){me.block=down;return;}if(!down)return;
  if(myBall()&&ball.owner.role==='GK'){if(b===1)ball.owner.waitT=0;return;}
  if(b===1){if(me.stun<=0&&me.tkCD<=0)tryTackle(me,false);}else if(b===2)actSwitch();else if(b===3){if(me.stun<=0&&me.tkCD<=0)tryTackle(me,true);}
  else if(b===5){M.pressT=3.5;showBanner(L('Áp sát!','Press!'),'',.8,true);}}
function actPass(through,lob){if(!M||M.state==='goal'||M.state==='end'||M.paused)return;const me=M.me;
  if(myBall()&&ball.owner===me){if(M.state==='kickoff'&&me.waitT>.4)return;const t=bestMate(me,inputVec(),through,lob);if(t)passTo(me,t,through,lob);}}
function actSkill(){const me=M.me;if(!attacking()||me.lock||(me.skillCD||0)>0)return;me.skillT=.6;me.skillCD=1.6;const iv=inputVec();let a=me.face+(Math.random()<.5?1:-1)*.9;if(iv.x||iv.z)a=Math.atan2(iv.z,iv.x);
  me.vel.x+=Math.cos(a)*3.5;me.vel.z+=Math.sin(a)*3.5;me.spinA=.6;kickSnd(.15);}
function actShootDown(){if(!M||M.paused)return;if(attacking()&&M.state!=='kickoff'){charge=0;}}
function actShootUp(){if(charge<0)return;const pw=clamp(charge/.9,.15,1);charge=-1;pwEl.style.display='none';if(!attacking())return;
  const iv=inputVec();const aim=Math.abs(iv.z)>.25?clamp(iv.z,-1,1)*GW*.82:(Math.random()<.5?-1:1)*GW*.6;shoot(M.me,pw,aim);}
function actSwitch(){if(!M||myBall())return;let best=null,bd=1e9;M.teams[0].forEach(p=>{if(p===M.me||p.role==='GK')return;const d=hyp(p.pos.x-ball.p.x,p.pos.z-ball.p.z);if(d<bd){bd=d;best=p;}});if(best){if(M.me)M.me.block=false;setMe(best);M.switchCD=1.5;}}
function bestMate(p,dir,through,lob){let dx=dir.x,dz=dir.z;if(hyp(dx,dz)<.2){dx=Math.cos(p.face);dz=Math.sin(p.face);}const l=hyp(dx,dz);dx/=l;dz/=l;
  let best=null,bs=-1e9;M.teams[p.team].forEach(m=>{if(m===p)return;const ox=m.pos.x-p.pos.x,oz=m.pos.z-p.pos.z,d=hyp(ox,oz);if(d<3)return;const cos=(ox*dx+oz*dz)/d;
    const s=cos*2.2-d/45-(m.role==='GK'?1.5:0)+(through&&GRP[m.role]==='A'?.4:0)+(lob?Math.min(d,30)/20:0);if(cos>.35&&s>bs){bs=s;best=m;}});
  if(!best)M.teams[p.team].forEach(m=>{if(m===p||m.role==='GK')return;const d=hyp(m.pos.x-p.pos.x,m.pos.z-p.pos.z);const s=-d;if(s>bs){bs=s;best=m;}});return best;}

/* AI */
function nearestOpp(p){let b=null,bd=1e9;M.teams[1-p.team].forEach(o=>{const d=hyp(o.pos.x-p.pos.x,o.pos.z-p.pos.z);if(d<bd){bd=d;b=o;}});return [b,bd];}
function laneOpen(a,b,team){const dx=b.x-a.x,dz=b.z-a.z,L2=dx*dx+dz*dz;let m=99;M.teams[1-team].forEach(o=>{const t=clamp(((o.pos.x-a.x)*dx+(o.pos.z-a.z)*dz)/L2,0,1);const d=hyp(a.x+dx*t-o.pos.x,a.z+dz*t-o.pos.z);if(t>.05&&d<m)m=d;});return m;}
function aiOwner(p,dt){const d=tdir(p.team),gx=oppGoalX(p.team);
  if(p.lock){p.waitT-=dt;p.vel.set(0,0,0);if(p.waitT>0)return;
    let best=null,bs=-1e9;M.teams[p.team].forEach(m=>{if(m===p||m.role==='GK')return;const dd=hyp(m.pos.x-p.pos.x,m.pos.z-p.pos.z);const s=-Math.abs(dd-(M.rk==='corner'?20:14))*.1+laneOpen(p.pos,m.pos,p.team)+(M.rk==='corner'?(GRP[m.role]==='A'?3:0):0)+(m.pos.x*d)*.03;if(s>bs){bs=s;best=m;}});
    if(best)passTo(p,best,false);return;}
  if(p.role==='GK'){p.waitT-=dt;p.vel.multiplyScalar(.8);if(p.waitT>0)return;let best=null,bs=-1e9;M.teams[p.team].forEach(m=>{if(m===p)return;const s=laneOpen(p.pos,m.pos,p.team)*1.4-Math.abs(hyp(m.pos.x-p.pos.x,m.pos.z-p.pos.z)-22)*.12;if(s>bs){bs=s;best=m;}});if(best)passTo(p,best,false);return;}
  p.decT-=dt;const [no,nd]=nearestOpp(p);const dg=hyp(gx-p.pos.x,p.pos.z);
  if(p.decT<=0){p.decT=(.32+Math.random()*.2)/(p.team===1?M.df:1);
    const shootP=dg<11?.9:dg<18?.5:dg<25?.18:dg<30?.05:0;
    if(Math.random()<shootP*(nd<1.5?1.3:1)){const gk=M.teams[1-p.team].find(q=>q.role==='GK');shoot(p,rnd(.45,.8),(gk.pos.z>0?-1:1)*GW*rnd(.35,.85));return;}
    let best=null,bs=-1e9;M.teams[p.team].forEach(m=>{if(m===p||m.role==='GK')return;const dd=hyp(m.pos.x-p.pos.x,m.pos.z-p.pos.z);if(dd<5||dd>38)return;
      const s=(m.pos.x-p.pos.x)*d*.17+Math.min(laneOpen(p.pos,m.pos,p.team),4)*.8+Math.min(nearestOpp(m)[1],6)*.35-dd*.02;if(s>bs){bs=s;best=m;}});
    const pressured=nd<2.6,wantPass=pressured?.6:.16;
    if(best&&bs>(pressured?1:2.2)&&Math.random()<wantPass*(p.team===1?(.8+.2*M.df):1)){passTo(p,best,GRP[best.role]==='A'&&Math.random()<.35);return;}
    let tx=gx-d*7,tz=p.pos.z*.45+(Math.random()-.5)*5;if(no&&nd<6&&(no.pos.x-p.pos.x)*d>-1){const side=no.pos.z>p.pos.z?-1:1;tz=p.pos.z+side*4.5;tx=p.pos.x+d*5;}
    const zl=dg<32?15:PW-5;p.aim={x:tx,z:clamp(tz,-zl,zl)};}
  const a=p.aim||{x:gx,z:0};move(p,a.x-p.pos.x,a.z-p.pos.z,nd>6&&dg>20,dt);}
function aiGK(p,dt){const d=tdir(p.team),gx=-d*PL;const h=homePos(p,false);let tx=h.x,tz=h.z,fast=false;
  const s=ball.shot;if(s&&s.team!==p.team&&!ball.owner){const vx=ball.v.x;if(vx*-d>2){const t=(gx-ball.p.x)/vx;const cz=ball.p.z+ball.v.z*t;tz=clamp(cz,-GW-.6,GW+.6);tx=gx+d*.6;fast=true;
      if(!s.save){tz=lerp(p.pos.z,tz,.45);} p.dive=Math.min(1,p.dive+dt*4)*Math.sign(tz-p.pos.z||1);}}
  else{p.dive*=.85;const inBox=Math.abs(ball.p.x-gx)<BOXD&&Math.abs(ball.p.z)<BOXW;
    if(!ball.owner&&inBox&&ball.v.length()<9){tx=ball.p.x;tz=ball.p.z;fast=true;}}
  move(p,tx-p.pos.x,tz-p.pos.z,fast,dt,fast?1.5:1);}
function move(p,dx,dz,spr,dt,boost){const l=hyp(dx,dz);let sp=(4.2+p.pac*.022)*(spr?1.32:1)*(boost||1);if(ball.owner===p)sp*=.88;if(l<.25){sp=0;}
  const tx=l>0?dx/l*Math.min(sp,l*3):0,tz=l>0?dz/l*Math.min(sp,l*3):0;const acc=16*dt;
  p.vel.x+=clamp(tx-p.vel.x,-acc,acc);p.vel.z+=clamp(tz-p.vel.z,-acc,acc);}
function aiStep(dt){if(M.state==='goal'){celStep(dt);return;}if(M.pressT>0)M.pressT-=dt;const poss=ball.owner?ball.owner.team:-1;
  const role=new Map();
  for(let tm=0;tm<2;tm++){const list=M.teams[tm].filter(p=>p.role!=='GK').map(p=>[p,hyp(p.pos.x-ball.p.x,p.pos.z-ball.p.z)]).sort((a,b)=>a[1]-b[1]);
    if(poss!==tm&&M.state==='play'){let k=0;for(const [p,dd] of list){if(tm===0&&p===M.me)continue;
        if(k===0&&(tm===1||poss===-1||dd<5||M.pressT>0)){if(!(tm===0&&poss===-1&&hyp(M.me.pos.x-ball.p.x,M.me.pos.z-ball.p.z)<dd)){role.set(p,'chase');k++;continue;}}
        if(k<=1){role.set(p,'cover');k=2;break;}}}
    if(ball.target&&ball.target.team===tm&&!ball.owner)role.set(ball.target,'recv');}
  M.players.forEach(p=>{if(p.tkCD>0)p.tkCD-=dt;if(p.ignT>0)p.ignT-=dt;
    if(p.kickA>0)p.kickA-=dt;if(p.spinA>0)p.spinA-=dt;if(p.blockA>0)p.blockA-=dt;
    if(p.stun>0){p.stun-=dt;p.vel.multiplyScalar(Math.pow(.05,dt));return;}
    if(p===M.me&&!M.auto)return;
    if(ball.owner===p){aiOwner(p,dt);return;}
    if(p.role==='GK'){aiGK(p,dt);return;}
    if(M.state==='kickoff'||M.state==='restart'||M.state==='goal'){const h=homePos(p,ball.owner&&ball.owner.team===p.team);if(M.state!=='goal'&&ball.owner){const dx=h.x-ball.p.x,dz=h.z-ball.p.z,dd=hyp(dx,dz);if(p.team!==ball.owner.team&&dd<7){h.x=ball.p.x+dx/dd*7;h.z=ball.p.z+dz/dd*7;}}move(p,h.x-p.pos.x,h.z-p.pos.z,false,dt);return;}
    const r=role.get(p);
    if(r==='chase'||r==='recv'){let t=ball.p.clone();if(!ball.owner){const lead=Math.min(1.2,hyp(t.x-p.pos.x,t.z-p.pos.z)/9);t.addScaledVector(ball.v,lead*.7);}else{t.addScaledVector(ball.owner.vel,.25);}
      move(p,t.x-p.pos.x,t.z-p.pos.z,true,dt,p.team===1?.92+.08*M.df:1);
      if(ball.owner&&ball.owner.team!==p.team&&p.tkCD<=0&&hyp(ball.owner.pos.x-p.pos.x,ball.owner.pos.z-p.pos.z)<1.25){if(Math.random()<(p.team===1?.5*M.df:.3))tryTackle(p,false);else p.tkCD=.5;}return;}
    if(r==='cover'){const d=tdir(p.team),gx=-d*PL;const t=new T.Vector3(lerp(ball.p.x,gx,.18),0,lerp(ball.p.z,0,.2));move(p,t.x-p.pos.x,t.z-p.pos.z,true,dt);return;}
    const h=homePos(p,poss===p.team);if(poss===p.team&&GRP[p.role]!=='D'){const d=tdir(p.team),ox=ball.p.x*d;
      if(GRP[p.role]==='A'&&ox>5){h.x=d*Math.min(Math.max(d*h.x,ox+8),PL-9);if(p.role!=='ST')h.z=h.z*.6;}
      else if(GRP[p.role]==='A')h.x=d*Math.min(d*h.x+((M.t*.7+p.i)%4<1.2?7:0),PL*.86);
      else if(ox>15)h.x=d*Math.max(d*h.x,ox-6);}
    move(p,h.x-p.pos.x,h.z-p.pos.z,hyp(h.x-p.pos.x,h.z-p.pos.z)>9,dt);});}

/* user */
function userStep(dt){const me=M.me;if(!me||M.auto||M.state==='goal')return;if(me.stun>0)return;const iv=inputVec();
  if(me.lock){me.vel.set(0,0,0);if(iv.x||iv.z)me.face=Math.atan2(iv.z,iv.x);if(M.state==='kickoff'){me.waitT-=dt;}return;}
  if(me.role==='GK'&&ball.owner===me)return;
  if(me.skillCD>0)me.skillCD-=dt;if(me.skillT>0)me.skillT-=dt;
  const spr=(sprint||keys.ShiftLeft||keys.ShiftRight)&&!me.block;move(me,iv.x*20,iv.z*20,spr,dt,me.block?.74:1);
  if(me.block&&ball.owner&&ball.owner.team===1){const o=ball.owner;me.face=Math.atan2(o.pos.z-me.pos.z,o.pos.x-me.pos.x);
    if(me.tkCD<=0&&hyp(o.pos.x-me.pos.x,o.pos.z-me.pos.z)<1.05){me.tkCD=.45;if(Math.random()<.35*clamp(me.def/o.dri,.6,1.5))tryTackle(me,false);}}
  if(charge>=0){charge+=dt;pwEl.style.display='block';pwEl.firstChild.style.width=Math.min(100,charge/.9*100)+'%';if(charge>1.25)actShootUp();}
  /* auto switch when defending */
  M.switchCD-=dt;if(!myBall()&&M.switchCD<=0&&M.state==='play'){let best=null,bd=1e9;M.teams[0].forEach(p=>{if(p.role==='GK')return;const d=hyp(p.pos.x-ball.p.x,p.pos.z-ball.p.z);if(d<bd){bd=d;best=p;}});
    const md=hyp(me.pos.x-ball.p.x,me.pos.z-ball.p.z);if(best&&best!==me&&md-bd>6&&!(iv.x||iv.z)){setMe(best);M.switchCD=1.2;}else if(best&&best!==me&&md-bd>14){setMe(best);M.switchCD=1.2;}}}

/* physics */
function ballStep(dt){const b=ball;if(b.kickT>0)b.kickT-=dt;
  if(b.owner){const o=b.owner;const fx=Math.cos(o.face),fz=Math.sin(o.face);const sp=hyp(o.vel.x,o.vel.z);const off=.52+sp*.03;
    const tx=o.pos.x+fx*off,tz=o.pos.z+fz*off;b.p.x=lerp(b.p.x,tx,Math.min(1,dt*18));b.p.z=lerp(b.p.z,tz,Math.min(1,dt*18));b.p.y=o.role==='GK'&&o.waitT>0?1.1:BR;b.v.set(o.vel.x,0,o.vel.z);b.spin+=sp*dt/BR;return;}
  const nn=NETS.filter(N=>nearNet(N,b.p));const nsub=nn.length?Math.min(10,Math.ceil(b.v.length()*dt/.05)):1,sdt=dt/nsub;
  for(let q=0;q<nsub;q++){b.v.y-=G*sdt;b.p.addScaledVector(b.v,sdt);for(const N of nn)netHit(N,sdt);}
  if(Math.abs(b.p.x)>PL&&Math.abs(b.p.z)<GW+.2&&b.p.y<GH){const s=Math.sign(b.p.x),dep=Math.abs(b.p.x)-PL,lim=lerp(ND2,ND1,clamp(b.p.y/GH,0,1))+1.1;
    if(dep>lim){b.p.x=s*(PL+lim);if(b.v.x*s>0)b.v.x*=-.1;}if(Math.abs(b.p.z)>GW-.15&&dep>.2){b.p.z=Math.sign(b.p.z)*(GW-.15);b.v.z*=-.2;}if(b.p.y>GH-.15&&dep>.2){b.p.y=GH-.15;if(b.v.y>0)b.v.y=0;}}
  if(b.blk&&!b.owner){const q=b.blk.p;if(hyp(b.p.x-q.pos.x,b.p.z-q.pos.z)<.9&&b.p.y<1.9){b.v.x*=-.28;b.v.z=b.v.z*.3+rnd(-5,5);b.v.y=Math.abs(b.v.y)*.4+1.8;b.shot=null;b.blk=null;b.last=q.team;b.kicker=q;b.kickT=.3;q.blockA=.5;
      showBanner(L('Chặn bóng!','Blocked!'),'',1,true);cheer(.3);kickSnd(.5);}else if((b.p.x-q.pos.x)*Math.sign(b.v.x)>2)b.blk=null;}
  if(b.p.y<BR){b.p.y=BR;if(b.v.y<-1.6){b.v.y*=-.48;b.v.x*=.86;b.v.z*=.86;}else b.v.y=0;}
  if(b.p.y<=BR+.01){const k=Math.exp(-.62*dt);b.v.x*=k;b.v.z*=k;const s=hyp(b.v.x,b.v.z);if(s>0){const ns=Math.max(0,s-1.1*dt);b.v.x*=ns/s;b.v.z*=ns/s;}}
  else{const k=Math.exp(-.08*dt);b.v.x*=k;b.v.z*=k;}
  b.spin+=hyp(b.v.x,b.v.z)*dt/BR;
  if(hyp(b.v.x,b.v.z)<3)b.shot=null;
  /* pickups */
  if(M.state!=='play')return;let best=null,bd=1e9;const sp=b.v.length();
  M.players.forEach(p=>{if(p.stun>0||(b.kicker===p&&b.kickT>0)||p.ignT>0)return;const dx=p.pos.x-b.p.x,dz=p.pos.z-b.p.z,dh=hyp(dx,dz);
    const isGK=p.role==='GK'&&Math.abs(b.p.x-(-tdir(p.team)*PL))<BOXD&&Math.abs(b.p.z)<BOXW;
    const reachH=isGK?2.5:1.05,reach=isGK?(b.shot&&b.shot.team!==p.team&&b.shot.save?1.9:1.1):.95;
    if(dh<reach&&b.p.y<reachH&&dh<bd){
      if(b.shot&&b.shot.team!==p.team){if(isGK&&!b.shot.save){p.ignT=.6;return;}}
      if(sp>9&&b.target!==p&&!isGK){const pr=p.team===b.last?.9:.3+p.def*.004;if(Math.random()>pr){p.ignT=.35;return;}}
      bd=dh;best=p;}});
  if(best){const wasShot=b.shot;if(best.role==='GK'&&wasShot&&wasShot.team!==best.team){if(sp>23&&Math.random()<.55){b.v.x*=-.3;b.v.z=b.v.z*.4+(Math.random()-.5)*8;b.v.y=Math.abs(b.v.y)*.5+2;b.shot=null;b.kicker=best;b.kickT=.5;b.last=best.team;showBanner(L('Cản phá!','Saved!'),'',1,true);cheer(.3);kickSnd(.4);return;}
      showBanner(L('Bắt gọn!','Great save!'),'',1,true);cheer(.3);}
    give(best);if(best.role==='GK'){best.waitT=1.2;}if(best.team===0&&best.role!=='GK'){M.switchCD=.4;}}}
function players(dt){M.players.forEach(p=>{p.pos.addScaledVector(p.vel,dt);p.pos.x=clamp(p.pos.x,-PL-3,PL+3);p.pos.z=clamp(p.pos.z,-PW-2.5,PW+2.5);
    const sp=hyp(p.vel.x,p.vel.z);if(sp>.4&&!(p.lock&&ball.owner===p)){const tf=Math.atan2(p.vel.z,p.vel.x);p.face+=angD(tf,p.face)*Math.min(1,dt*(ball.owner===p?7:10));}});
  for(let i=0;i<M.players.length;i++)for(let j=i+1;j<M.players.length;j++){const a=M.players[i],b=M.players[j];const dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z,d=hyp(dx,dz);
    if(d<.7&&d>1e-4){const push=(.7-d)/2;a.pos.x-=dx/d*push;a.pos.z-=dz/d*push;b.pos.x+=dx/d*push;b.pos.z+=dz/d*push;}}}
function rules(){const b=ball;if(M.state!=='play')return;
  if(b.owner){const o=b.owner;if(Math.abs(o.pos.x)>PL+.3||Math.abs(o.pos.z)>PW+.3){b.last=o.team;b.owner=null;b.p.set(o.pos.x,BR,o.pos.z);
      if(Math.abs(o.pos.z)>PW+.3)restart(1-o.team,new T.Vector3(clamp(o.pos.x,-PL+1,PL-1),0,Math.sign(o.pos.z)*(PW-.3)),'throw');
      else{const s=Math.sign(o.pos.x),def=s>0?1:0;if(o.team===def)restart(1-def,new T.Vector3(s*(PL-.5),0,Math.sign(o.pos.z||1)*(PW-.5)),'corner');else restart(def,new T.Vector3(s*(PL-5.5),0,0),'gk');}}
    return;}
  /* goal frame: posts and bar */
  for(const s of [1,-1]){const gx=s*PL;if(Math.abs(b.p.x-gx)<.25&&b.v.x*s>0){
      const nearPost=Math.abs(Math.abs(b.p.z)-GW)<.17&&b.p.y<GH+.1,nearBar=Math.abs(b.p.y-GH)<.17&&Math.abs(b.p.z)<GW;
      if(nearPost||nearBar){b.v.x*=-.6;if(nearBar)b.v.y=-Math.abs(b.v.y)*.4;b.p.x=gx-s*.26;b.shot=null;showBanner(L('Trúng cột!','Off the post!'),'',1.1,true);cheer(.35);kickSnd(.7);return;}}}
  if(Math.abs(b.p.x)>PL+BR){const s=Math.sign(b.p.x);
    if(Math.abs(b.p.z)<GW&&b.p.y<GH){goal(s>0?0:1);return;}
    const def=s>0?1:0;if(b.last===def){restart(1-def,new T.Vector3(s*(PL-.5),0,Math.sign(b.p.z||1)*(PW-.5)),'corner');}
    else restart(def,new T.Vector3(s*(PL-5.5),0,0),'gk');return;}
  if(Math.abs(b.p.z)>PW+BR){restart(1-b.last,new T.Vector3(clamp(b.p.x,-PL+1,PL-1),0,Math.sign(b.p.z)*(PW-.3)),'throw');}}
function goal(team){M.score[team]++;const sc=ball.shot&&ball.shot.team===team?ball.shot.by:(ball.kicker&&ball.kicker.team===team?ball.kicker:null);
  const min=Math.min(90,Math.floor(M.t/M.dur*90)+1);M.scorers.push({team,n:sc?sc.card.n:L('Phản lưới','Own goal'),min});
  M.state='goal';M.stT=0;ball.shot=null;ball.blk=null;
  const who=sc||M.teams[team].find(q=>q.role==='ST');const gs=tdir(team);const cz=Math.sign(who.pos.z||1)*PW*.75,cx=gs*(PL-6);const dx=cx-who.pos.x,dz=cz-who.pos.z,dd=hyp(dx,dz)||1,run=Math.min(15,dd);
  M.cel={p:who,team,t:0,kind:pick(['spin','slide','plane','fist']),tx:who.pos.x+dx/dd*run,tz:who.pos.z+dz/dd*run};confettiStart(team);
  showBanner(L('VÀOOO!','GOAL!'),(sc?sc.card.n:'')+' '+min+"'",1.8);cheer(team===0?.9:.35);whistle(1);updHud();}

/* pre-match: both teams line up in the tunnel, walk out, captains shake hands */
function startIntro(){const I=M.intro={t:0,ph:0};M.state='intro';hud.classList.add('introOn');
  const order=[9,8,10,5,6,7,1,2,3,4,0];
  for(let tm=0;tm<2;tm++)order.forEach((i,k)=>{const p=M.teams[tm][i];p.ln=k;p.pos.set(tm===0?-.9:.9,0,-(PW+7)-k*1.15);p.vel.set(0,0,0);p.face=Math.PI/2;p.shake=0;});
  I.capZ=-(PW-9);camP.set(0,1.75,-(PW+21));lookT.set(0,1.4,-(PW+2));
  const st=curStad;introEl.innerHTML=`<div class="ib"><div class="it"><i style="background:${M.kits[0].shirt}"></i>${esc(save.club||'Nexus FC')}</div><div class="vs">VS</div><div class="it">${esc(clubName(M.club))}<i style="background:${M.kits[1].shirt}"></i></div></div>
   <div class="is">${esc(L(st.n[0],st.n[1]))} · ${st.cap.toLocaleString()} ${L('chỗ ngồi','seats')}</div><button class="btn" id="nsGo">${L('Vào trận ▶','Kick off ▶')}</button>`;
  introEl.querySelector('#nsGo').onclick=()=>{audio();endIntro();};cheer(.5);}
function endIntro(){if(!M||M.state!=='intro')return;hud.classList.remove('introOn');introEl.innerHTML='';M.players.forEach(p=>{p.shake=0;});kickoff(0);whistle(1);}
function introStep(dt){const I=M.intro;I.t+=dt;const t=I.t;
  M.players.forEach(p=>{const k=p.ln,tm=p.team;
    if(t<3){p.vel.set(0,0,0);return;}
    const tz=I.capZ-k*1.15;if(t<9.2){const dz=tz-p.pos.z;if(dz>.05){const v=Math.min(2.7,dz*3);p.vel.set(0,0,v);p.pos.z+=v*dt;p.face=Math.PI/2;}else p.vel.set(0,0,0);return;}
    p.vel.set(0,0,0);const want=tm===0?0:Math.PI;p.face+=angD(want,p.face)*Math.min(1,dt*5);
    if(k===0){const tx=tm===0?-.45:.45;p.pos.x+=(tx-p.pos.x)*Math.min(1,dt*3);p.shake=t>9.8?1:0;}});
  if(t<3){camP.lerp(tmpV.set(0,1.75,-(PW+21)),dt*.6);lookT.lerp(tmpV.set(0,1.4,-(PW+2)),dt*2);}
  else if(t<9.2){const c=M.teams[0][9];camP.lerp(tmpV.set(9,3,c.pos.z+9),Math.min(1,dt*1.6));lookT.lerp(tmpV.set(0,1.3,c.pos.z-2),Math.min(1,dt*3));}
  else{camP.lerp(tmpV.set(0,1.7,I.capZ+2.8),Math.min(1,dt*2));lookT.lerp(tmpV.set(0,1.45,I.capZ),Math.min(1,dt*3));}
  if(t>12.5)endIntro();}
/* goal celebrations: the scorer runs off and celebrates, team-mates run to join */
function celStep(dt){const C=M.cel;if(!C)return;C.t+=dt;const p=C.p;
  M.players.forEach(q=>{if(q.kickA>0)q.kickA-=dt;
    if(q===p){if(C.t<1.7){move(q,C.tx-q.pos.x,C.tz-q.pos.z,true,dt,1.1);if(hyp(C.tx-q.pos.x,C.tz-q.pos.z)<1.2&&C.t<1.7)C.t=1.7;}
      else if(C.kind==='slide'&&C.t<2.6){q.vel.multiplyScalar(Math.pow(.25,dt));}
      else if(C.kind==='plane'){const a=q.face+dt*1.6;move(q,Math.cos(a)*10,Math.sin(a)*10,false,dt,.8);}
      else q.vel.multiplyScalar(Math.pow(.001,dt));return;}
    if(q.team===C.team&&q.role!=='GK'&&C.t>1.1&&hyp(q.pos.x-p.pos.x,q.pos.z-p.pos.z)<34){const dx=p.pos.x-q.pos.x,dz=p.pos.z-q.pos.z,d=hyp(dx,dz);if(d>1.6)move(q,dx,dz,true,dt);else q.vel.multiplyScalar(.8);q.face=Math.atan2(dz,dx);return;}
    q.vel.multiplyScalar(Math.pow(.2,dt));});
  if(C.t>1.6&&!C.pose){C.pose=1;q0(p);}}
function q0(p){if(M.cel.kind==='slide'){const a=p.face;p.vel.set(Math.cos(a)*7,0,Math.sin(a)*7);}}
/* the pose of one player during a celebration, applied after the run cycle */
function celPose(p,u,m){const C=M.cel;if(!C||C.p!==p||C.t<1.7)return;const t=C.t-1.7,A=u.arms,Lg=u.legs,K=u.knees,E=u.elbows,B=u.body;
  if(C.kind==='spin'){const up=t>.25&&t<.8?Math.sin((t-.25)/.55*Math.PI):0;m.position.y=up*.7;B.rotation.y=clamp((t-.25)/.55,0,1)*Math.PI;
    if(t<.25){K[0].rotation.x=K[1].rotation.x=.9;Lg[0].rotation.x=Lg[1].rotation.x=-.5;}
    else if(t<.8){A[0].rotation.x=A[1].rotation.x=-2.8;Lg[0].rotation.x=-.3;Lg[1].rotation.x=.2;}
    else{Lg[0].rotation.z=-.32;Lg[1].rotation.z=.32;Lg[0].rotation.x=Lg[1].rotation.x=0;K[0].rotation.x=K[1].rotation.x=.05;A[0].rotation.z=-1.05;A[1].rotation.z=1.05;A[0].rotation.x=A[1].rotation.x=-.35;E[0].rotation.x=E[1].rotation.x=0;u.torso.rotation.x=-.12;}}
  else if(C.kind==='slide'){m.position.y=-.47;Lg[0].rotation.x=Lg[1].rotation.x=-.25;K[0].rotation.x=K[1].rotation.x=1.75;B.rotation.x=-.42;A[0].rotation.z=-2.3;A[1].rotation.z=2.3;A[0].rotation.x=A[1].rotation.x=0;E[0].rotation.x=E[1].rotation.x=0;}
  else if(C.kind==='plane'){A[0].rotation.z=-1.5;A[1].rotation.z=1.5;A[0].rotation.x=A[1].rotation.x=0;E[0].rotation.x=E[1].rotation.x=0;B.rotation.z=Math.sin(t*3)*.35;}
  else{const j=Math.abs(Math.sin(t*5.5));m.position.y=j*.38;A[1].rotation.x=-2.9;E[1].rotation.x=0;A[0].rotation.x=-.4;E[0].rotation.x=-1.6;K[0].rotation.x=K[1].rotation.x=j*.6;}}
/* confetti over the scoring end */
const CONF=300;const confGeo=new T.BufferGeometry();const confPos=new Float32Array(CONF*3),confCol=new Float32Array(CONF*3),confVel=new Float32Array(CONF);
confGeo.setAttribute('position',new T.BufferAttribute(confPos,3));confGeo.setAttribute('color',new T.BufferAttribute(confCol,3));
const confetti=new T.Points(confGeo,new T.PointsMaterial({size:.22,vertexColors:true,transparent:true,opacity:.95,depthWrite:false}));confetti.visible=false;confetti.frustumCulled=false;scene.add(confetti);
function confettiStart(team){const cols=[M.kits[team].shirt,M.kits[team].shorts,'#ffffff','#ffd84a'].map(c=>new T.Color(c));const gx=tdir(team)*(PL-14);
  for(let i=0;i<CONF;i++){confPos[i*3]=gx+rnd(-18,18);confPos[i*3+1]=rnd(6,16);confPos[i*3+2]=rnd(-PW,PW);const c=cols[i%cols.length];confCol[i*3]=c.r;confCol[i*3+1]=c.g;confCol[i*3+2]=c.b;confVel[i]=rnd(.8,1.8);}
  confGeo.attributes.color.needsUpdate=true;confetti.visible=true;}
function confettiTick(dt,t){if(!confetti.visible)return;let any=false;for(let i=0;i<CONF;i++){const k=i*3;if(confPos[k+1]>0){confPos[k+1]-=confVel[i]*dt;confPos[k]+=Math.sin(t*2+i)*dt*.6;any=true;}}confGeo.attributes.position.needsUpdate=true;if(!any||!M||M.state!=='goal')confetti.visible=false;}

/* ---------- HUD ---------- */
let introEl,sbEl,mini,mctx,banEl,hintEl,pwEl,tagEl,banT=0,tbEl,joyEl;
function buildHud(){const c0=M.kits[0].shirt,c1=M.kits[1].shirt;
  hud.innerHTML=`<div class="sb"><div class="tm"><i style="background:${c0}"></i>${esc((save.club||'Nexus FC').replace(/[^A-Za-zÀ-ỹ0-9]/g,'').slice(0,3).toUpperCase()||'NEX')}</div><div class="sc" id="nsSc">0 - 0</div><div class="tm">${esc(M.club.ab)}<i style="background:${c1}"></i></div><div class="clk" id="nsCk">0'</div></div>
  <canvas class="mini" width="190" height="124"></canvas><div class="intro"></div><div class="banner"></div><div class="hint"></div><div class="pw"><i></i></div><div class="tag"></div>
  <button class="btn g pauseb" style="padding:8px 12px">⏸</button>
  ${mobile?`<div class="joy"><div class="base"></div><div class="knob"></div></div>`:`<div class="keys">WASD / ${L('mũi tên: di chuyển','arrows: move')} · Esc ${L('tạm dừng','pause')}</div>`}
  <div class="pad ${mobile?'mob':''}">${[[2,'b2'],[1,'b1'],[3,'b3'],[4,'b4'],[5,'b5'],[0,'b0']].map(([b,c])=>`<button class="${c}" data-b="${b}"><span></span><kbd>${['⇧','J','K','L','I','O'][b]}</kbd></button>`).join('')}</div>`;
  introEl=hud.querySelector('.intro');sbEl=hud.querySelector('#nsSc');mini=hud.querySelector('.mini');mctx=mini.getContext('2d');banEl=hud.querySelector('.banner');hintEl=hud.querySelector('.hint');pwEl=hud.querySelector('.pw');tagEl=hud.querySelector('.tag');
  hud.querySelector('.pauseb').onclick=pause;
  wirePad();if(mobile)wireTouch();padCtx='';}
function wireTouch(){joyEl=hud.querySelector('.joy');const base=joyEl.querySelector('.base'),knob=joyEl.querySelector('.knob');let jid=null,ox=0,oy=0;
  joyEl.addEventListener('pointerdown',e=>{jid=e.pointerId;joyEl.setPointerCapture(jid);const r=joyEl.getBoundingClientRect();ox=e.clientX-r.left;oy=e.clientY-r.top;base.style.left=knob.style.left=ox+'px';base.style.top=knob.style.top=oy+'px';base.style.display=knob.style.display='block';});
  joyEl.addEventListener('pointermove',e=>{if(e.pointerId!==jid)return;const r=joyEl.getBoundingClientRect();let dx=e.clientX-r.left-ox,dy=e.clientY-r.top-oy;const l=hyp(dx,dy),m=55;if(l>m){dx*=m/l;dy*=m/l;}
    knob.style.left=ox+dx+'px';knob.style.top=oy+dy+'px';touchDir.x=dx/m;touchDir.z=dy/m;});
  const end=e=>{if(e.pointerId!==jid)return;jid=null;touchDir.x=touchDir.z=0;base.style.display=knob.style.display='none';};
  joyEl.addEventListener('pointerup',end);joyEl.addEventListener('pointercancel',end);
}
function wirePad(){hud.querySelectorAll('.pad button').forEach(el=>{const b=+el.dataset.b;
    el.addEventListener('pointerdown',e=>{e.preventDefault();audio();el.classList.add('on');if(b===0)sprint=true;else act(b,true);});
    const up=e=>{el.classList.remove('on');if(b===0)sprint=false;else act(b,false);};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('pointerleave',e=>{if(el.classList.contains('on'))up(e);});});}
let padCtx='';const PADL={att:[['Tốc','Sprint'],['Chuyền','Pass'],['Sút','Shoot'],['Chọc khe','Through'],['Bổng / Tạt','Lob / Cross'],['Kỹ thuật','Skill']],
  def:[['Tốc','Sprint'],['Cướp bóng','Tackle'],['Đổi người','Switch'],['Xoạc','Slide'],['Chặn','Block'],['Áp sát','Press']]};
function padTick(){const c=attacking()?'att':'def';if(c===padCtx)return;padCtx=c;hud.querySelectorAll('.pad button').forEach(el=>{const b=+el.dataset.b;el.querySelector('span').textContent=L(PADL[c][b][0],PADL[c][b][1]);el.classList.toggle('dfn',c==='def');});}
function showBanner(t,sub,dur,smallTxt){if(!banEl)return;banEl.innerHTML=`<span style="${smallTxt?'font-size:.5em':''}">${esc(t)}</span>${sub?`<small>${esc(sub)}</small>`:''}`;banEl.style.opacity=1;banT=dur||1.5;}
function updHud(){if(!sbEl)return;sbEl.textContent=M.score[0]+' - '+M.score[1];hud.querySelector('#nsCk').textContent=Math.min(90,Math.floor(M.t/M.dur*90))+"'";}
const tmpV=new T.Vector3();
function drawHud(dt){padTick();if(banT>0){banT-=dt;if(banT<=0)banEl.style.opacity=0;}
  updHud();const w=190,h=124;mctx.clearRect(0,0,w,h);mctx.strokeStyle='rgba(255,255,255,.45)';mctx.strokeRect(4,4,w-8,h-8);mctx.beginPath();mctx.moveTo(w/2,4);mctx.lineTo(w/2,h-4);mctx.stroke();
  const X=x=>w/2+x/PL*(w/2-6),Z=z=>h/2+z/PW*(h/2-6);
  M.players.forEach(p=>{mctx.fillStyle=p===M.me?'#d4ff3a':p.team===0?KITS[save.kit].c:'#ff5a5a';if(p.team===1)mctx.fillStyle=M.kits[1].shirt;
    mctx.beginPath();mctx.arc(X(p.pos.x),Z(p.pos.z),p===M.me?4:3,0,7);mctx.fill();if(p.team===1){mctx.strokeStyle='#000';mctx.lineWidth=1;mctx.stroke();}});
  mctx.fillStyle='#fff';mctx.beginPath();mctx.arc(X(ball.p.x),Z(ball.p.z),2.5,0,7);mctx.fill();
  let hint='';if(M.state==='kickoff'&&M.kick===0)hint=L('Bấm Chuyền để giao bóng','Press Pass to kick off');else if(M.state==='restart'&&ball.owner&&ball.owner.team===0&&ball.owner===M.me)hint=L('Bấm Chuyền để đá bóng đi','Press Pass to play the ball');
  hintEl.textContent=hint;hintEl.style.display=hint?'block':'none';
  if(M.state==='intro'||M.state==='goal')tagEl.style.display='none';
  if(M.me&&!M.auto&&M.state!=='goal'&&M.state!=='intro'){tmpV.set(M.me.pos.x,2.25,M.me.pos.z).project(camera);const r=renderer.domElement.getBoundingClientRect();tagEl.style.left=(tmpV.x*.5+.5)*r.width+'px';tagEl.style.top=(-tmpV.y*.5+.5)*r.height+'px';tagEl.style.display=tmpV.z<1?'block':'none';}}

/* pause / end */
function pause(){if(!M||M.paused||M.state==='end')return;M.paused=true;
  modal(`<h2>${L('Tạm dừng','Paused')}</h2><p class="sub">${M.score[0]} - ${M.score[1]} · ${Math.floor(M.t/M.dur*90)}'</p><div class="row" style="justify-content:center"><button class="btn" data-x="go">${L('Đá tiếp','Resume')}</button><button class="btn g" data-x="quit">${L('Bỏ trận (tính thua)','Quit (counts as a loss)')}</button></div>`,
   a=>{M.paused=false;if(a==='quit'){M.score[1]=Math.max(M.score[1],M.score[0]+1);finish(true);}});}
function endMatchCleanup(){if(!M)return;M.players.forEach(p=>scene.remove(p.mesh));M=null;meRing.visible=false;tgtRing.visible=false;hud.innerHTML='';sbEl=null;charge=-1;}
function finish(quit){const s=M.score,w=s[0]>s[1],dr=s[0]===s[1];M.state='end';whistle(3);cheer(w?.6:.2);
  const mode=M.mode;let coins=w?700:dr?320:150;coins+=s[0]*60;if(mode==='friendly')coins=Math.round(coins/2);if(quit)coins=0;
  const diffB=[.8,1,1.3,1.6][save.diff];coins=Math.round(coins*diffB);let extra='';
  save.st.g++;if(w)save.st.w++;else if(dr)save.st.d++;else save.st.l++;save.st.gf+=s[0];save.st.ga+=s[1];
  if(mode==='league'&&w&&!quit){save.lg++;if(save.lg>=CLUBS.length){save.lg=0;save.season++;coins+=5000;extra=L('🏆 Vô địch Giải Nexus! +5.000 xu thưởng. Mùa mới bắt đầu.','🏆 Nexus League champions! +5,000 bonus coins. A new season begins.');}}
  let gift=null;
  if(mode==='event'&&w&&!quit){if(!save.ev.done){save.ev.stage++;if(save.ev.stage>=3){save.ev.done=true;gift=drawCat(['winter']);save.cards.push(gift);extra=L('❄️ Vô địch Cúp Mùa Đông! Bạn nhận cầu thủ Mùa Đông:','❄️ Winter Cup champions! You get a Winter player:');}}else coins+=400;}
  save.coins+=coins;persist();
  const sc=M.scorers.map(x=>`${x.team===0?'⚽':'·'} ${esc(x.n)} ${x.min}'`).join('<br>');
  const pv=M.stats.pos[0]+M.stats.pos[1]||1;
  const html=`<h2>${w?L('Chiến thắng!','You win!'):dr?L('Hoà','Draw'):L('Thua','Defeat')}</h2><div class="res">${s[0]} - ${s[1]}</div><p class="sub">${esc(save.club||'Nexus FC')} vs ${esc(clubName(M.club))}</p>
   <p class="small">${L('Kiểm soát bóng','Possession')} ${Math.round(M.stats.pos[0]/pv*100)}% · ${L('Sút','Shots')} ${M.stats.sh[0]}-${M.stats.sh[1]}</p><p class="small" style="margin:8px 0">${sc||L('Không có bàn thắng','No goals')}</p>
   <p style="font-weight:800;color:#ffd84a">+🪙 ${coins.toLocaleString()}</p>${extra?`<p>${extra}</p>`:''}${gift?`<div class="reveal">${cardHTML(gift)}</div>`:''}<button class="btn" data-x>${L('Tiếp tục','Continue')}</button>`;
  setTimeout(()=>{modal(html,()=>{endMatchCleanup();home();});},quit?0:1400);}

/* ---------- main loop ---------- */
const camT=new T.Vector3(),camP=new T.Vector3(0,22,40);let raf=0,last=0,running=false,orbit=0;
function matchStep(dt){if(M.paused||M.state==='end')return;M.stT+=dt;if(M.state==='intro'){introStep(dt);return;}
  if(M.state==='play'){M.t+=dt;if(ball.owner)M.stats.pos[ball.owner.team]+=dt;
    if(M.half===1&&M.t>=M.dur/2){M.half=2;whistle(2);showBanner(L('Hết hiệp 1','Half time'),M.score[0]+' - '+M.score[1],2.2);kickoff(1);M.stT=-1.5;return;}
    if(M.t>=M.dur){finish(false);return;}}
  if(M.state==='goal'&&M.cel&&M.cel.t>5.6){M.cel=null;kickoff(M.score[0]+M.score[1]>0&&M.scorers[M.scorers.length-1].team===0?1:0);}
  if(M.state==='kickoff'&&M.kick===1&&ball.owner&&M.stT>1.2){ball.owner.waitT=Math.min(ball.owner.waitT,0);}
  userStep(dt);aiStep(dt);
  if(M.auto&&ball.owner&&ball.owner.lock&&ball.owner.team===0&&M.stT>1)ball.owner.waitT=0;
  players(dt);ballStep(dt);rules();for(const N of NETS)netSim(N,dt);}
const lookT=new T.Vector3();const _fc={on:false};
function render(dt){clock+=dt;if(M){const sx=clamp(ball.p.x*.86,-PL*.78,PL*.78);const port=camera.aspect<1.2;const C=M.state==='goal'&&M.cel&&M.cel.t>.9?M.cel:null;
    if(M.state==='intro'){}
    else if(C){const p=C.p,gs=tdir(C.team);const ox=-gs*5.5,oz=(p.pos.z>0?-1:1)*4.5;camT.set(p.pos.x,1.1,p.pos.z);const want=tmpV.set(p.pos.x+ox,2.5,p.pos.z+oz);camP.lerp(want,Math.min(1,dt*2.4));lookT.lerp(camT,Math.min(1,dt*4));}
    else{const wide=save.cam==='wide',lead=clamp(ball.v.x*.35,-5,5);camT.set(clamp(ball.p.x*.92+lead,-PL*.82,PL*.82),0,clamp(ball.p.z*.6,-PW*.55,PW*.55));
      const H=port?(wide?27:21):(wide?18:11.5),D=port?(wide?27:22):(wide?26:19.5);const want=tmpV.set(camT.x,H,camT.z+D);camP.lerp(want,Math.min(1,dt*2.6));lookT.lerp(tmpV.set(camT.x,.6,camT.z-(port?2:1)),Math.min(1,dt*4.5));}
    if(!_fc.on){camera.position.copy(camP);camera.lookAt(lookT);}
    {const sd=sun.userData.dir||[-20,55,22];sun.position.set(lookT.x+sd[0],sd[1],lookT.z+sd[2]);sun.target.position.set(lookT.x,0,lookT.z);}snowTick(dt,lookT.x);confettiTick(dt,clock);
    M.players.forEach(p=>{const m=p.mesh;m.position.set(p.pos.x,0,p.pos.z);m.rotation.y=Math.PI/2-p.face;const sp=hyp(p.vel.x,p.vel.z);p.phase+=sp*dt*1.75;const amp=Math.min(.9,sp*.13),sw=Math.sin(p.phase)*amp;
      const u=m.userData,Lg=u.legs,K=u.knees,A=u.arms,E=u.elbows;u.body.rotation.set(Math.min(.2,sp*.022),0,Math.sin(p.phase)*amp*.05);u.body.position.y=Math.abs(Math.cos(p.phase))*amp*.05-(sp>.5?.02:0)+(sp<.5?Math.sin(clock*2.2+p.i)*.006:0);u.torso.rotation.x=0;
      Lg[0].rotation.set(sw,0,0);Lg[1].rotation.set(-sw,0,0);K[0].rotation.x=Math.max(0,Math.sin(p.phase+1.3))*amp*1.5+.05;K[1].rotation.x=Math.max(0,Math.sin(p.phase+1.3+Math.PI))*amp*1.5+.05;
      A[0].rotation.set(-sw*(.7+amp*.4),0,-.1-amp*.06);A[1].rotation.set(sw*(.7+amp*.4),0,.1+amp*.06);E[0].rotation.x=-.3-amp*.9;E[1].rotation.x=-.3-amp*.9;
      if(p.kickA>0){const k=1-p.kickA/.32;Lg[1].rotation.x=k<.4?k/.4*.9:.9-(k-.4)/.6*2.1;K[1].rotation.x=k<.4?1.1:Math.max(0,1.1-(k-.4)*4);A[0].rotation.x=-.8;A[0].rotation.z=-.6;}
      if(p.block){K[0].rotation.x=K[1].rotation.x=.55;Lg[0].rotation.x=Lg[1].rotation.x=-.3;u.body.position.y=-.08;A[0].rotation.z=-.55;A[1].rotation.z=.55;}
      if(p.spinA>0)u.body.rotation.y=(1-p.spinA/.6)*Math.PI*2;
      if(p.blockA>0){A[0].rotation.z=-1.2;A[1].rotation.z=1.2;}
      m.rotation.z=p.role==='GK'?-p.dive*.9:0;m.position.y=p.role==='GK'?Math.abs(p.dive)*.35:0;if(p.role==='GK'&&Math.abs(p.dive)>.2){A[0].rotation.x=A[1].rotation.x=-2.9;}
      if(p.stun>0&&p.tkCD>.9){m.rotation.x=-.9;}else m.rotation.x=0;
      if(M.state==='goal')celPose(p,u,m);if(p.shake){A[1].rotation.set(-1.15+Math.sin(clock*11)*.12,0,-.15);E[1].rotation.x=-.2;}});
    const me=M.me;meRing.visible=!!me&&!M.auto;if(me){meRing.position.x=me.pos.x;meRing.position.z=me.pos.z;meRing.rotation.y+=dt*2;}
    tgtRing.visible=!!(ball.target&&!ball.owner);if(tgtRing.visible){tgtRing.position.set(ball.target.pos.x,.02,ball.target.pos.z);}
    drawHud(dt);}
  else{orbit+=dt*.06;camera.position.set(Math.cos(orbit)*70,26,Math.sin(orbit)*55);camera.lookAt(0,0,0);}
  if(!M)snowTick(dt,0);const jig=M&&M.state==='goal'?Math.abs(Math.sin(clock*14))*.012:Math.sin(clock*2)*.0015;crowdTexs.forEach(t=>t.offset.y=jig);
  ballMesh.castShadow=HQ;ballMesh.position.copy(ball.p);ballShadow.visible=!HQ;ballMesh.rotation.set(ball.spin,0,ball.spin*.3);ballShadow.position.set(ball.p.x,.015,ball.p.z);
  renderer.render(scene,camera);}
function frame(t){raf=requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||.016);last=t;if(M){const n=dt>.034?2:1;for(let i=0;i<n;i++)matchStep(dt/n);}render(dt);}
function start(){if(running)return;running=true;resize();last=performance.now();raf=requestAnimationFrame(frame);if(!M)home();if(AC&&AC.state==='suspended')AC.resume();}
function stop(){running=false;cancelAnimationFrame(raf);if(M&&!M.paused&&M.state!=='end')pause();if(AC)AC.suspend&&AC.suspend();}

/* test hooks */
const _dbg={NETS,CAT,album,buildStadium,STADIUMS,endIntro,fc:_fc,get M(){return M;},ball,get save(){return save;},set save(v){save=v;},startMatch:(i,mode)=>startMatch(i==null?CLUBS[0]:(typeof i==='number'?CLUBS[i]:i),mode||'friendly'),CLUBS,WCUP,
  step:(dt,n)=>{for(let i=0;i<(n||1);i++)if(M)matchStep(dt||1/60);},render:()=>render(.016),camera,renderer,scene,home,squad,packs,train,eventScr,openPack,autoXI,mkCard,teamOvr,
  sim:(sec)=>{if(!M)return;M.auto=true;const n=Math.round(sec*60);for(let i=0;i<n&&M&&M.state!=='end';i++)matchStep(1/60);return M&&{score:M.score.slice(),t:M.t,sh:M.stats.sh.slice()};},keys,pause};
return {start,stop,_dbg};}
window.NexusStriker={create};
})();
