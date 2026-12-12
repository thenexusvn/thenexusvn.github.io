/* ===== Nexus Christmas theme =====
   On from 1 Dec to 6 Jan (device date). localStorage 'nexus-xmas' = 'on' | 'off' forces it (for testing).
   window.NexusXmas = {on, L, snow(T,scene,opts)}: the 3D games call snow() for falling snow in their world.
   Site: red/green/gold colours, string lights, falling snow, a Christmas card on the home page,
   a welcome card once a day, and a welcome card the first time each game is opened in a session. */
(function(){
const now=new Date(),mo=now.getMonth(),dd=now.getDate();
let on=mo===11||(mo===0&&dd<=6);
try{const o=localStorage.getItem('nexus-xmas');if(o==='on')on=true;else if(o==='off')on=false;}catch(_){}
const L=(v,e)=>(window.NexusI18n&&window.NexusI18n.lang==='en')?e:v;

/* falling snow for a three.js (r128) scene. The flakes live in a box that wraps round the camera, all in the shader.
   tick(dt,camera,hide,bright): call once per frame. hide=true when indoors. bright 0..1 dims the flakes at night. */
function snow(T,scene,o){o=o||{};const n=o.n||2600,S=o.S||70,H=o.H||34;
  const pos=new Float32Array(n*3),rr=new Float32Array(n);
  for(let i=0;i<n;i++){pos[i*3]=Math.random()*S;pos[i*3+1]=Math.random()*H;pos[i*3+2]=Math.random()*S;rr[i]=Math.random();}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('r',new T.BufferAttribute(rr,1));
  const U={t:{value:0},c:{value:new T.Vector3()},S:{value:S},H:{value:H},sz:{value:o.size||.11},ph:{value:800},br:{value:1}};
  const m=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,
    vertexShader:'uniform float t,S,H,sz,ph;uniform vec3 c;attribute float r;varying float vA;\n'+
      'void main(){vec3 p=position;float sp=.9+r*1.1;p.y=mod(p.y-t*sp,H);p.x+=sin(t*.6+r*31.)*1.1+t*.35;p.z+=cos(t*.45+r*17.)*.9;\n'+
      'vec3 w=vec3(c.x+mod(p.x-c.x,S)-S*.5,c.y+p.y-H*.35,c.z+mod(p.z-c.z,S)-S*.5);\n'+
      'vec4 mv=modelViewMatrix*vec4(w,1.);gl_Position=projectionMatrix*mv;float d=max(.5,-mv.z);\n'+
      'gl_PointSize=clamp(sz*(.6+r*.8)*ph/d,1.5,30.);vA=clamp(1.15-d/(S*.6),0.,1.)*clamp(d/1.2,0.,1.);}',
    fragmentShader:'uniform float br;varying float vA;void main(){vec2 q=gl_PointCoord-.5;float a=smoothstep(.5,.15,length(q))*vA*.9;if(a<.01)discard;gl_FragColor=vec4(vec3(.82+.18*br)*(.35+.65*br),a);}'});
  const pts=new T.Points(g,m);pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);
  const v2=new T.Vector2();
  return{pts,tick(dt,cam,hide,bright,renderer,center){pts.visible=!hide;if(hide)return;U.t.value+=dt;U.c.value.copy(center||cam.position);
    if(bright!=null)U.br.value=bright;if(renderer){renderer.getDrawingBufferSize(v2);U.ph.value=v2.y/2/Math.tan((cam.fov||60)*Math.PI/360);}}};}

window.NexusXmas={on,L,snow};
if(!on)return;

/* ---------- site look ---------- */
const css=`
body.xmas:not(.is-admin){--lime:#ff5d6c;--lime-ink:#fff;--lime-soft:rgba(255,93,108,.13)}
body.xmas{background:radial-gradient(900px 500px at 85% -10%,rgba(214,40,57,.16),transparent 70%),radial-gradient(800px 500px at 0% 110%,rgba(30,140,80,.14),transparent 70%),var(--bg);background-attachment:fixed}
body.xmas:not(.is-admin) .logo-ic rect{fill:#e63946}
body.xmas:not(.is-admin) .logo-ic path{stroke:#fff}
body.xmas .onb-logo rect{fill:#e63946}body.xmas .onb-logo path{stroke:#fff}body.xmas .onb-word b{color:#ff5d6c}
body.xmas .logo{position:relative}
body.xmas .logo-ic{overflow:visible}
.xm-hat{position:absolute;left:-7px;top:-13px;width:30px;height:24px;pointer-events:none;transform:rotate(-18deg);z-index:2}
.xm-lights{position:fixed;left:0;right:0;top:0;height:22px;z-index:9060;pointer-events:none;overflow:hidden}
.xm-lights:before{content:"";position:absolute;left:-10px;right:-10px;top:-14px;height:20px;border-bottom:2px solid rgba(40,70,45,.9);border-radius:0 0 50% 50%/0 0 100% 100%}
.xm-lights i{position:absolute;top:6px;width:8px;height:12px;border-radius:50% 50% 50% 50%/40% 40% 60% 60%;animation:xmTw 1.6s infinite ease-in-out}
.xm-lights i:after{content:"";position:absolute;left:2px;top:-3px;width:4px;height:4px;background:#2b3a2e;border-radius:1px}
@keyframes xmTw{0%,100%{opacity:1;filter:brightness(1.15)}50%{opacity:.45;filter:brightness(.7)}}
.xm-snow{position:fixed;inset:0;z-index:9050;pointer-events:none}
.xm-card{display:flex;align-items:center;gap:16px;margin:0 0 16px;padding:16px 18px;border-radius:var(--r-lg,20px);border:1px solid rgba(255,93,108,.35);
  background:linear-gradient(120deg,rgba(214,40,57,.22),rgba(30,120,70,.2));position:relative;overflow:hidden}
.xm-card .xm-big{font-size:40px;line-height:1}
.xm-card b{display:block;font:700 18px var(--display,sans-serif);color:#fff}
.xm-card span{color:#e9dfe0;font-size:14px}
.xm-card .xm-x{position:absolute;right:10px;top:8px;color:#fff;opacity:.6;font-size:18px}
.xm-hi{position:fixed;inset:0;z-index:9500;display:grid;place-items:center;padding:20px;background:rgba(5,6,8,.66);animation:xmIn .35s ease}
.xm-hi .bx{max-width:420px;width:100%;text-align:center;padding:30px 24px 22px;border-radius:24px;color:#fff;position:relative;overflow:hidden;
  background:radial-gradient(400px 220px at 50% 0%,rgba(255,215,110,.28),transparent 70%),linear-gradient(160deg,#9e1b2b,#5c0f1c 55%,#123d27);
  border:1px solid rgba(255,215,110,.45);box-shadow:0 30px 80px rgba(0,0,0,.55)}
.xm-hi .ic{font-size:58px;line-height:1;margin-bottom:10px;animation:xmBob 2.4s infinite ease-in-out}
.xm-hi h2{font:800 25px/1.2 var(--display,sans-serif);margin:0 0 8px;color:#ffe9a8}
.xm-hi p{margin:0 0 18px;color:#f6e7e7;font-size:15px;line-height:1.5}
.xm-hi button{padding:11px 26px;border-radius:999px;background:#ffd56e;color:#3a1408;font-weight:800;font-size:15px}
.xm-hi.game{background:rgba(5,6,8,.35)}
@keyframes xmIn{from{opacity:0}to{opacity:1}}
@keyframes xmBob{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-6px) rotate(4deg)}}
@media (prefers-reduced-motion:reduce){.xm-lights i,.xm-hi .ic{animation:none}}
`;
function boot(){
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  document.body.classList.add('xmas');
  /* santa hat on every Nexus logo */
  const hat='<svg class="xm-hat" viewBox="0 0 30 24" aria-hidden="true"><path d="M3 19 C6 8 14 2 24 4 C20 7 19 12 20 18Z" fill="#e63946"/><circle cx="25" cy="4.5" r="3.4" fill="#fff"/><rect x="1" y="17" width="22" height="6" rx="3" fill="#fff"/></svg>';
  document.querySelectorAll('.logo').forEach(a=>{if(!a.querySelector('.xm-hat'))a.insertAdjacentHTML('afterbegin',hat);});
  /* string lights along the top */
  const li=document.createElement('div');li.className='xm-lights';li.setAttribute('aria-hidden','true');
  const C=['#ff3b4f','#ffd166','#3ddc84','#4cc9f0','#ff8fab'];let h='';for(let i=0;i<60;i++){const x=i*34+10;h+=`<i style="left:${x}px;top:${6+Math.sin(i*.9)*2}px;background:${C[i%5]};box-shadow:0 0 8px ${C[i%5]};animation-delay:${(i%7)*.23}s"></i>`;}
  li.innerHTML=h;document.body.appendChild(li);
  homeCard();snowCanvas();setTimeout(welcome,900);watchGames();
  window.addEventListener('nexus-lang',()=>{const c=document.querySelector('.xm-card');if(c){c.remove();homeCard();}});}

function homeCard(){const v=document.querySelector('[data-view="home"] .wrap');if(!v)return;
  try{if(sessionStorage.getItem('nexus-xmas-card')==='x')return;}catch(_){}
  const c=document.createElement('div');c.className='xm-card';
  c.innerHTML=`<div class="xm-big" aria-hidden="true">🎄</div><div><b>${L('Giáng sinh an lành từ Nexus!','Merry Christmas from Nexus!')}</b><span>${L('Solaria và Nexus Legends đang phủ tuyết, Slam Zone vừa mở sân bóng rổ mới. Ghé Solaria ngắm cây thông lớn và phố xá lên đèn nhé.','Solaria and Nexus Legends are covered in snow, and Slam Zone just opened a new basketball court. Visit Solaria to see the big tree and the lit-up streets.')}</span></div><button class="xm-x" type="button" aria-label="${L('Đóng','Close')}">×</button>`;
  c.querySelector('.xm-x').onclick=()=>{c.remove();try{sessionStorage.setItem('nexus-xmas-card','x');}catch(_){}};
  v.insertBefore(c,v.firstChild);}

/* snow over the site (hidden while a 3D game is open: the games have their own snow) */
function snowCanvas(){const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const cv=document.createElement('canvas');cv.className='xm-snow';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv);
  const g=cv.getContext('2d');let W=0,H=0,dpr=1;const F=[];
  function size(){dpr=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0);
    const want=Math.round(Math.min(140,W*H/9000)*(rm?.4:1));while(F.length<want)F.push(mk(true));F.length=want;}
  function mk(any){return{x:Math.random()*W,y:any?Math.random()*H:-8,r:.8+Math.random()*2.4,s:18+Math.random()*40,p:Math.random()*6.28,a:.35+Math.random()*.55};}
  size();addEventListener('resize',size);
  const games=['city','lz','nlw'].map(id=>document.getElementById(id)).filter(Boolean);
  let last=performance.now();
  function fr(t){requestAnimationFrame(fr);const dt=Math.min(.05,(t-last)/1000);last=t;
    const hide=document.hidden||games.some(e=>!e.hidden);cv.style.display=hide?'none':'';const lt=document.querySelector('.xm-lights');if(lt)lt.style.display=hide?'none':'';if(hide)return;
    g.clearRect(0,0,W,H);g.fillStyle='#fff';
    for(const f of F){if(!rm){f.y+=f.s*dt;f.p+=dt*.8;f.x+=Math.sin(f.p)*12*dt+6*dt;}if(f.y>H+6||f.x>W+6){Object.assign(f,mk(false));if(Math.random()<.3){f.x=-6;f.y=Math.random()*H;}}
      g.globalAlpha=f.a;g.beginPath();g.arc(f.x,f.y,f.r,0,6.283);g.fill();}
    g.globalAlpha=1;}
  requestAnimationFrame(fr);}

function card(icon,title,text,btn,game){const w=document.createElement('div');w.className='xm-hi'+(game?' game':'');w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');
  w.innerHTML=`<div class="bx"><div class="ic" aria-hidden="true">${icon}</div><h2></h2><p></p><button type="button"></button></div>`;
  w.querySelector('h2').textContent=title;w.querySelector('p').textContent=text;const b=w.querySelector('button');b.textContent=btn;
  const close=()=>{w.remove();removeEventListener('keydown',k,true);};const k=e=>{if(e.key==='Escape'||e.key==='Enter'){e.stopPropagation();close();}};
  b.onclick=close;w.addEventListener('click',e=>{if(e.target===w)close();});addEventListener('keydown',k,true);
  document.body.appendChild(w);setTimeout(()=>b.focus(),50);if(game)setTimeout(close,9000);return w;}

/* welcome card once per day, after the sign-up screen is gone */
function welcome(tries){tries=tries||0;let k='';try{k=new Date().toDateString();if(localStorage.getItem('nexus-xmas-hi')===k)return;}catch(_){}
  const onb=document.querySelector('.onb,.onb-terms');const busy=(onb&&onb.isConnected&&!onb.hidden&&getComputedStyle(onb).display!=='none')||document.querySelector('.upd');
  if(busy){if(tries<200)setTimeout(()=>welcome(tries+1),1500);return;}
  try{localStorage.setItem('nexus-xmas-hi',k);}catch(_){}
  const u=window.NexusData&&window.NexusData.user;const nm=u&&!u.anon&&u.name?u.name.split(' ').slice(-1)[0]:'';
  card('🎅🎄🎁',L('Chào mừng'+(nm?' '+nm:'')+' đến Nexus mùa Giáng sinh!','Welcome'+(nm?' '+nm:'')+' to Nexus at Christmas!'),
    L('Cả Nexus đã khoác áo Giáng sinh: tuyết rơi, đèn nháy và quà ở khắp nơi. Chúc bạn một mùa Noel thật vui!','All of Nexus is dressed up for Christmas: falling snow, twinkling lights and presents everywhere. Have a very merry Christmas!'),
    L('Vào thôi! 🎄',"Let's go! 🎄"));}

/* a welcome card the first time each game opens in this visit */
function watchGames(){const G={city:['🎄❄️',()=>L('Giáng sinh ở Solaria!','Christmas in Solaria!'),()=>L('Thành phố đang có tuyết rơi, đường phố treo đèn và vòng hoa, cây thông khổng lồ đang chờ bạn ở Công viên trung tâm. Chúc bạn chơi vui!','Snow is falling, the streets are hung with lights and wreaths, and a giant Christmas tree is waiting in the Central Park. Have fun!')],
    lz:['❄️🎯',()=>L('Last Zone mùa tuyết!','Last Zone in the snow!'),()=>L('Hòn đảo đang có tuyết rơi. Giữ ấm và trụ lại tới cuối nhé!','Snow is falling on the island. Stay warm and be the last one standing!')],
    nlw:['❄️⚔️',()=>L('Nexus Legends mùa Giáng sinh!','Nexus Legends at Christmas!'),()=>L('Đấu trường đang có tuyết rơi. Chúc đội bạn chiến thắng!','Snow is falling on the arena. Good luck to your team!')]};
  const seen={};for(const id in G){const el=document.getElementById(id);if(!el)continue;
    new MutationObserver(()=>{if(el.hidden||seen[id])return;seen[id]=1;const c=card(G[id][0],G[id][1](),G[id][2](),L('Chơi thôi!',"Let's play!"),true);c.style.zIndex=9600;}).observe(el,{attributes:true,attributeFilter:['hidden']});}}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
