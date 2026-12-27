/* ===== Settings page + "time used" + light look (25 Dec 2026) =====
   Views #settings (#setRoot) and #time (#timeRoot), on phones and computers. The early part of the look (no flash) is in index.html's head.
   localStorage: nexus-theme dark|light|auto, nexus-size s|m|l, nexus-snow off, nexus-rest 0|30|60,
   nexus-time:<uid|guest> {since,tot:{area:sec},days:{YYYY-MM-DD:{area:sec}}}, nexus-time-dev (this browser's id), nexus-time-at.
   Account sync: Firestore usage/{uid}/d/{device} {d:JSON,at}. Every browser writes only its own document; the page adds them up. */
(function(){
const H=document.documentElement,$=(s,r)=>(r||document).querySelector(s),L=(v,e)=>window.NexusI18n&&window.NexusI18n.lang==='en'?e:v;
const get=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:v;}catch(_){return d;}},put=(k,v)=>{try{localStorage.setItem(k,v);}catch(_){}};
const ND=window.NexusData,esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

/* ---- look ---- */
const DARK=`--bg:#08090c;--side:#0c0d11;--card:#101116;--raise:#16171d;--muted:#191a1f;--hover:#1f2129;--fg:#f4f5f9;--mfg:#9b9ea6;--dim:#616369;--text:#f4f5f7;
--lime:#c1f354;--lime-ink:#0f1405;--lime-soft:rgba(193,243,84,.12);--pro:#ad8dff;--pro-soft:rgba(173,141,255,.14);--hot:#fb575d;--hot-soft:rgba(251,87,93,.14);--line:rgba(255,255,255,.09);--input:rgba(255,255,255,.13);color-scheme:dark;`;
/* games, video players, calls and the welcome screens always stay dark */
const ISLE='.city,.lt-shorts,.lt-watch,.lt-sheet,.lt-studio,.call,.onb,.onb-terms,.vai-voice,.upd,.xm-hi,.nref-box,.nshop-box,.nxp-c,.sd-screen';
const css=`
html.light{background:#f3f4f7;color-scheme:light}
html.light body{--bg:#f3f4f7;--side:#fff;--card:#fff;--raise:#f1f2f6;--muted:#eceef3;--hover:#e2e5ec;--fg:#14161c;--mfg:#555a66;--dim:#737985;--text:#14161c;
--lime:#3d7a0c;--lime-ink:#fff;--lime-soft:rgba(61,122,12,.11);--pro:#6a3fdb;--pro-soft:rgba(106,63,219,.11);--hot:#cf2631;--hot-soft:rgba(207,38,49,.1);--line:rgba(16,20,32,.13);--input:rgba(16,20,32,.24);color-scheme:light}
html.light body.is-admin{--lime:#8f5f00;--lime-ink:#fff;--lime-soft:rgba(200,140,0,.15)}
html.light body.xmas:not(.is-admin){--lime:#c8283a;--lime-ink:#fff;--lime-soft:rgba(200,40,58,.1)}
html.light :is(${ISLE}){${DARK}color:#f4f5f9}
html.light body.is-admin :is(${ISLE}){--lime:#ffc83d;--lime-ink:#1d1400;--lime-soft:rgba(255,200,61,.13)}
html.light body.xmas:not(.is-admin) :is(${ISLE}){--lime:#ff5d6c;--lime-ink:#fff;--lime-soft:rgba(255,93,108,.13)}
html.light .btn-pro{color:#fff}
html.light .wm-x::before{background:#6fae16}html.light .wm-x::after{background:#8a63f0;mix-blend-mode:multiply}
html.light .zone:hover{border-color:rgba(16,20,32,.3)}
html.light .announce b{color:#8f5f00}
html.light .langsw,html.light .userbox{border-color:var(--line)}html.light .userbox .note{color:#8f5f00}
html.light .langsw button[aria-pressed=true],html.light body.is-admin .langsw button[aria-pressed=true]{background:var(--lime-soft);color:var(--lime)}
html.light .ord .st.new{color:#a55a00}html.light .ord .st.done{color:#15803d}html.light :is(.ord .st.cancel,.ord-x){color:#c22f2f}
html.light .guest-badge{color:#6a3fdb}html.light .mod-card b{color:#c22f2f}html.light .adst{color:#a56a00}html.light .sol-slogan{color:var(--mfg)}
html.light .pt-n small.on{color:#15803d}
html.light .lt-empty,html.light .pf-bio{color:var(--mfg)}html.light .pf-stats span{color:var(--mfg)}html.light .pf-head{border-color:var(--line)}
html.light .lt-pane .lt-pill{background:var(--muted);border-color:var(--line);color:var(--fg)}html.light .lt-pane .lt-pill[aria-pressed=true]{color:#c2264a}
html.light .chans .hub-new .btn-lime{color:var(--lime-ink)}
html.light.touch.v-loopy.lt-s .topbar :is(button,a){color:#fff}
html.light .feature .sol-wm2 text{fill:#14161c}
html.light .t-al b{background:linear-gradient(90deg,#b8307f,#6a3fdb);-webkit-background-clip:text;background-clip:text}html.light .th-hi b{background:linear-gradient(90deg,var(--lime),#b8307f 55%,#6a3fdb);-webkit-background-clip:text;background-clip:text}
html.light .mdbody{background:var(--raise)}
html.light .sd-cover{color:#c1f354}
html.light .vai-seg button[aria-pressed=true]{color:#0b5f85}html.light .vai-mode[aria-pressed=true]{color:#a3246f}html.light .vai-tiers em{color:#a55a00}
html.light :is(.vai-m.a .b code,.vai-fchip,.vai-tw th){background:rgba(16,20,32,.07)}html.light .vai-m.a .b pre{background:#f1f2f6}html.light .vai-m.a .b pre code{background:none}
html.light .vai-comp:focus-within{border-color:rgba(16,20,32,.4)}html.light .vai-tip button:not([data-k=mid]){background:#fff;border-color:var(--line)}html.light .vai-side-new{color:#fff}
html.light .xm-card{background:linear-gradient(120deg,#b32436,#1f7a48)}html.light .xm-card span{color:#fff}
html.light .xm-snow{filter:brightness(.72) sepia(.2) hue-rotate(170deg)}
html.light #toast{box-shadow:0 12px 40px rgba(16,20,32,.22)}
html.light .deck>.player{background:var(--card)!important}html.light .np-x{background:var(--muted)!important}
html.no-snow :is(.xm-snow,.xm-lights){display:none!important}
html.size-s .view>.wrap:not(#vaiRoot),html.size-s :is(.msgs,.vai-msgs){zoom:.9}
html.size-l .view>.wrap:not(#vaiRoot),html.size-l :is(.msgs,.vai-msgs){zoom:1.14}
/* settings and time pages */
.set{max-width:760px;width:100%;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr);gap:18px}
.set-h{font-size:32px}html.touch :is(.set-h,.set-b){display:none!important}
.set-c h2{font:700 13px var(--body);color:var(--mfg);letter-spacing:0;margin:0 4px 8px}
.set-c .card{padding:6px}
.set-r{display:flex;align-items:center;gap:14px;width:100%;min-height:60px;padding:9px 12px;border-radius:14px;text-align:left;font-size:15.5px;font-weight:600;color:var(--fg)}
a.set-r:hover,button.set-r:hover{background:var(--raise)}
.set-r .ic{width:40px;height:40px;border-radius:50%;flex:none;display:grid;place-items:center;background:var(--muted);color:var(--lime)}.set-r .ic svg{width:20px;height:20px}
.set-r .x{flex:1;min-width:0}.set-r small{display:block;font-weight:400;font-size:13px;line-height:1.4;color:var(--mfg)}
.set-r .v{color:var(--mfg);font-weight:600;white-space:nowrap}.set-r .go{width:18px;height:18px;color:var(--dim);flex:none}
.set-r .seg{flex:none}.set-r .seg button{height:36px;padding:0 13px}
.sw-t{flex:none;width:50px;height:30px;border-radius:99px;background:var(--input);position:relative;transition:background .15s}.sw-t::after{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.35);transition:transform .15s}
[aria-checked=true]>.sw-t{background:var(--lime)}[aria-checked=true]>.sw-t::after{transform:translateX(20px)}
@media(max-width:560px){.set-r{font-size:15px;gap:11px;padding:9px 10px}.set-r.wide{flex-wrap:wrap}.set-r.wide .seg{width:100%}.set-r.wide .seg button{flex:1;padding:0 6px}}
.tu-big{padding:22px!important;display:grid;gap:4px}.tu-big b{font:700 clamp(34px,9vw,52px)/1.1 var(--display);letter-spacing:-.02em}.tu-big span{color:var(--mfg);font-size:14px}
.tu-two{display:grid;grid-template-columns:1fr 1fr;gap:12px}.tu-two .card{padding:16px;display:grid;gap:2px}.tu-two b{font:700 22px var(--display)}.tu-two span{color:var(--mfg);font-size:13px}
.tu-w{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;padding:16px 10px 10px!important}.tu-w>div{display:grid;grid-template-rows:18px 120px auto;gap:6px;justify-items:center;text-align:center;min-width:0}
.tu-w small{font-size:11.5px;color:var(--mfg);white-space:nowrap}.tu-w .bar{align-self:end;width:min(34px,72%);min-height:3px;border-radius:7px 7px 3px 3px;background:var(--lime)}.tu-w .bar.z{background:var(--hover)}.tu-w .now{color:var(--fg);font-weight:700}
.tu-a{padding:10px 12px}.tu-a .t{display:flex;justify-content:space-between;gap:12px;font-size:15px;font-weight:600}.tu-a .t span{color:var(--mfg);font-weight:500;white-space:nowrap}
.tu-a .p{height:7px;margin-top:7px;border-radius:9px;background:var(--muted);overflow:hidden}.tu-a .p i{display:block;height:100%;min-width:3px;border-radius:9px;background:var(--lime)}
.rest{position:fixed;left:50%;top:calc(16px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:9990;width:max-content;max-width:calc(100vw - 28px);display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:16px;background:#16171d;color:#f4f5f9;border:1px solid rgba(255,255,255,.16);box-shadow:0 14px 44px rgba(0,0,0,.45);font-size:14.5px;pointer-events:none}.rest i{font-style:normal;font-size:24px}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const mq=matchMedia('(prefers-color-scheme:light)');
function look(){const t=get('nexus-theme','dark'),li=t==='light'||(t==='auto'&&mq.matches);H.classList.toggle('light',li);
  document.querySelectorAll('meta[name="theme-color"]').forEach(m=>m.content=li?'#ffffff':'#08090c');
  const z=get('nexus-size','m');H.classList.toggle('size-s',z==='s');H.classList.toggle('size-l',z==='l');H.classList.toggle('no-snow',get('nexus-snow','')==='off');}
look();if(mq.addEventListener)mq.addEventListener('change',look);

/* ---- time used: counts only while Nexus is on screen and someone is there ---- */
const TICK=5000,IDLE=3e5,KEEP=35;
const GAMES=[['city','city'],['sz','hoops'],['lz','lastzone'],['t13','table13'],['nlw','moba'],['dk','desky']];
const AREA={city:['🌇','Solaria'],hoops:['🏀','Rim Rush'],lastzone:['🪂','Last Zone'],table13:['🔪',()=>L('Bàn Số 13','Table 13')],moba:['⚔️','Nexus Legends'],desky:['🕹️','Desky'],vault:['✨','Altas'],loopy:['🎬','Loopy'],commshub:['💬','CommsHub'],ourbi:['🐣','Ourbi'],home:['🏠',()=>L('Trang chủ và mục khác','Home and other pages')]};
const vis=id=>{const e=document.getElementById(id);return !!e&&!e.hidden;};
function area(){for(const[id,k]of GAMES)if(vis(id))return k;if($('.call:not([hidden])'))return'commshub';const v=$('.view:not([hidden])'),k=v&&v.dataset.view;return AREA[k]?k:'home';}
const watching=()=>!!$('.call:not([hidden])')||[...document.querySelectorAll('video')].some(v=>!v.paused&&!v.ended&&v.readyState>2);
const real=()=>{const u=ND&&ND.user;return u&&u.uid&&!u.anon&&!u.guest&&!u.local&&ND.mode==='cloud'?u:null;};
const day=(o)=>{const d=new Date();d.setDate(d.getDate()-(o||0));return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const KEY=u=>'nexus-time:'+(u?u.uid:'guest');
/* minutes from an area that no longer exists stay in the total, under home */
const num=o=>{const r={};for(const k in(o&&typeof o==='object'?o:{}))if(+o[k]>0){const a=AREA[k]?k:'home';r[a]=(r[a]||0)+ +o[k];}return r;};
function clean(o){const r={since:+(o&&o.since)||0,tot:num(o&&o.tot),days:{}};for(const d in(o&&o.days||{}))if(/^\d{4}-\d\d-\d\d$/.test(d))r.days[d]=num(o.days[d]);return r;}
function load(k){try{return clean(JSON.parse(get(k,'null')));}catch(_){return clean(null);}}
const plus=(a,b)=>{for(const k in b)a[k]=(a[k]||0)+b[k];return a;};
function join(a,b){if(b.since)a.since=a.since?Math.min(a.since,b.since):b.since;plus(a.tot,b.tot);for(const d in b.days)a.days[d]=plus(a.days[d]||{},b.days[d]);return a;}
const sum=o=>Object.values(o||{}).reduce((a,b)=>a+b,0);
let acted=Date.now(),prev=Date.now(),run=0,away=0;
for(const e of['pointerdown','pointermove','mousemove','keydown','wheel','touchstart','touchmove'])addEventListener(e,()=>{acted=Date.now();},{capture:true,passive:true});
function tick(){const now=Date.now(),from=Math.max(prev,Math.min(now,+get('nexus-time-at',0)||0)),dt=Math.min(now-from,TICK*2)/1000;prev=now;
  if(document.hidden||(now-acted>IDLE&&!watching())){away+=TICK/1000;if(away>=300)run=0;return;}
  if(dt<=0)return;away=0;put('nexus-time-at',String(now));
  const u=real(),k=KEY(u),o=load(k),a=area(),d=day();
  if(u){const g=load('nexus-time:guest');if(sum(g.tot)){join(o,g);try{localStorage.removeItem('nexus-time:guest');}catch(_){}}}
  if(!o.since)o.since=now;o.tot[a]=(o.tot[a]||0)+dt;const t=o.days[d]||(o.days[d]={});t[a]=(t[a]||0)+dt;
  for(const x of Object.keys(o.days).sort().slice(0,-KEEP))delete o.days[x];
  put(k,JSON.stringify(o));run+=dt;rest();if(now-sent>3e5)push();if(vis2('time')&&now-drawn>3e4)time();}
const vis2=v=>{const e=$(`[data-view="${v}"]`);return !!e&&!e.hidden;};
setInterval(tick,TICK);document.addEventListener('visibilitychange',()=>{if(document.hidden){if(Date.now()-sent>6e4)push();}else{prev=acted=Date.now();}});
let restAt=0;
function rest(){const m=+get('nexus-rest','0');if(!m){restAt=run;return;}if(run<restAt)restAt=0;if(run-restAt<m*60)return;restAt=run;
  const b=document.createElement('div');b.className='rest';b.setAttribute('role','status');b.setAttribute('data-noi18n','');b.innerHTML=`<i>👀</i><span>${L(`Bạn dùng Nexus ${m} phút rồi, nghỉ mắt một chút nhé.`,`You have been on Nexus for ${m} minutes. Give your eyes a short break.`)}</span>`;document.body.appendChild(b);setTimeout(()=>b.remove(),9000);}

/* account copy, one document per browser */
let sent=Date.now(),others=null,oUid='',oAt=0,cloud='',busy=false;
function dev(){let d=get('nexus-time-dev','');if(!/^[a-z0-9]{8,20}$/.test(d)){d=(Date.now().toString(36)+Math.random().toString(36).slice(2,10)).slice(0,16);put('nexus-time-dev',d);}return d;}
const col=u=>{try{return firebase.firestore().collection('usage').doc(u.uid).collection('d');}catch(_){return null;}};
const pack=o=>{const f=x=>{const r={};for(const k in x)r[k]=Math.round(x[k]);return r;},days={};for(const d in o.days)days[d]=f(o.days[d]);return JSON.stringify({since:o.since,tot:f(o.tot),days});};
async function push(){const u=real();sent=Date.now();if(!u||cloud==='no')return;const c=col(u),o=load(KEY(u));if(!c||!sum(o.tot))return;
  try{await c.doc(dev()).set({d:pack(o),at:firebase.firestore.FieldValue.serverTimestamp()});cloud='ok';}catch(e){if(e&&e.code==='permission-denied')cloud='no';}}
async function pull(){const u=real();if(!u||cloud==='no'||busy||(oUid===u.uid&&Date.now()-oAt<6e4))return;const c=col(u);if(!c)return;busy=true;
  try{const s=await c.get(),me=dev(),r=clean(null);s.docs.forEach(x=>{if(x.id!==me)try{join(r,clean(JSON.parse(x.data().d)));}catch(_){}});others=r;oUid=u.uid;oAt=Date.now();cloud='ok';}
  catch(e){if(e&&e.code==='permission-denied')cloud='no';}busy=false;if(vis2('time'))time(true);if(vis2('settings'))settings();}
function all(){const u=real(),o=load(KEY(u));if(u)join(o,load('nexus-time:guest'));if(u&&others&&oUid===u.uid)join(o,others);return o;}
function dur(s){const m=Math.floor(s/60),h=Math.floor(m/60);return h?L(`${h} giờ${m%60?` ${m%60} phút`:''}`,`${h} h${m%60?` ${m%60} min`:''}`):m?L(m+' phút',m+' min'):L('Dưới 1 phút','Under 1 min');}
const mini=s=>{const m=Math.round(s/60);return s<30?'':m<60?m+L('p','m'):(s/3600).toFixed(1).replace('.0','').replace('.',L(',','.'))+L('g','h');};

/* ---- pages ---- */
const ui=(n,c)=>`<svg class="i ${c||''}" aria-hidden="true"><use href="#i-${n}"/></svg>`,GO='<svg class="i go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const seg=(k,cur,o)=>`<span class="seg lime" role="group">${o.map(x=>`<button type="button" data-set="${k}" data-v="${x[0]}" aria-pressed="${x[0]===cur}">${x[1]}</button>`).join('')}</span>`;
const line=(ic,t,s,r,c)=>`<div class="set-r ${c||''}"><span class="ic">${ui(ic)}</span><span class="x">${t}${s?`<small>${s}</small>`:''}</span>${r}</div>`;
const link=(at,ic,t,s,v)=>`<${at[0]==='#'?`a href="${at}"`:`button type="button" ${at}`} class="set-r"><span class="ic">${ui(ic)}</span><span class="x">${t}${s?`<small>${s}</small>`:''}</span>${v?`<span class="v">${v}</span>`:''}${GO}</${at[0]==='#'?'a':'button'}>`;
const box=(t,h)=>`<section class="set-c"><h2>${t}</h2><div class="card">${h}</div></section>`;
function settings(){const r=$('#setRoot');if(!r)return;const u=ND&&ND.user,named=u&&(!u.anon||u.guest),snow=window.NexusXmas&&window.NexusXmas.on,on=get('nexus-snow','')!=='off',en=L(0,1);
  r.innerHTML=`<div class="set" data-noi18n><h1 class="set-h">${L('Cài đặt','Settings')}</h1>
  ${box(L('Thời gian','Time'),link('#time','clock',L('Thời gian sử dụng','Time used'),L('Mọi mục và mọi game','Every area and game'),dur(sum(all().tot)))
    +line('eye',L('Nhắc nghỉ mắt','Break reminder'),L('Nhắc nhẹ khi bạn dùng liên tục','A gentle note when you have been on for a while'),seg('rest',get('nexus-rest','0'),[['0',L('Tắt','Off')],['30',L('30 phút','30 min')],['60',L('1 giờ','1 hour')]]),'wide'))}
  ${box(L('Giao diện','Look'),line('sun',L('Màu nền','Background'),L('Game vẫn giữ màu riêng','Games keep their own colours'),seg('theme',get('nexus-theme','dark'),[['light',L('Trắng','Light')],['dark',L('Đen','Dark')],['auto',L('Theo máy','Auto')]]),'wide')
    +line('text',L('Cỡ chữ','Text size'),'',seg('size',get('nexus-size','m'),[['s',L('Nhỏ','Small')],['m',L('Vừa','Medium')],['l',L('Lớn','Large')]]),'wide')
    +line('globe',L('Ngôn ngữ','Language'),'',`<span class="seg lime" role="group"><button type="button" data-lang="vi" aria-pressed="${!en}">Tiếng Việt</button><button type="button" data-lang="en" aria-pressed="${!!en}">English</button></span>`,'wide')
    +(snow?`<button type="button" class="set-r" role="switch" aria-checked="${on}" data-set="snow"><span class="ic">${ui('spark')}</span><span class="x">${L('Tuyết rơi và đèn nháy','Falling snow and lights')}<small>${L('Trang trí Giáng sinh trên web','Christmas decorations on the site')}</small></span><span class="sw-t"></span></button>`:''))}
  ${box(L('Tài khoản và ứng dụng','Account and app'),link('#sign-in','login',named?esc(u.name||L('Bạn','You')):L('Đăng nhập','Sign in'),named&&!u.guest?L('Đổi tên, ảnh hoặc đăng xuất','Change name, picture or sign out'):L('Giữ tiến trình trên mọi máy','Keep your progress on every device'))
    +link('data-pwa-open data-pwa-install','dl',L('Cài app Nexus','Install the Nexus app'),'')
    +link('data-set="update"','next',L('Kiểm tra bản mới','Check for updates'),`<span id="setUpd">${L('Bản đang dùng','Your version')}: ${ver()}</span>`))}
  ${box(L('Hỗ trợ','Help'),link('data-set="fb"','star',L('Góp ý','Feedback'),'')+link('#terms','check',L('Điều khoản','Terms'),''))}</div>`;}
const ver=()=>{const b=(window.NexusUpdate&&window.NexusUpdate.build)||($('meta[name="nexus-build"]')||{}).content||'';return b.length>11?`${b.slice(6,8)}/${b.slice(4,6)}/${b.slice(0,4)}`:'–';};
let drawn=0;
function time(keep){const r=$('#timeRoot');if(!r)return;drawn=Date.now();if(!keep)pull();const o=all(),tot=sum(o.tot),u=real(),D=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return{s:sum(o.days[day(6-i)]),n:i===6?L('Nay','Today'):d.toLocaleDateString(L('vi','en'),{weekday:'short'}).replace('Th ','T')};}),mx=Math.max(60,...D.map(x=>x.s)),wk=D.reduce((a,x)=>a+x.s,0);
  const rows=Object.entries(o.tot).filter(x=>x[1]>=1).sort((a,b)=>b[1]-a[1]),top=rows.length?rows[0][1]:1,sd=o.since?new Date(o.since).toLocaleDateString(L('vi','en-GB')):'';
  const note=!u?L('Đăng nhập để cộng chung thời gian trên mọi máy của bạn.','Sign in to add up the time from all your devices.'):cloud==='no'?L('Hiện chỉ tính trên máy này.','Only this device is counted for now.'):L('Cộng chung mọi máy dùng tài khoản này.','All devices using this account, added up.');
  r.innerHTML=`<div class="set" data-noi18n><a class="btn btn-ghost btn-sm set-b" href="#settings" style="justify-self:start">‹ ${L('Cài đặt','Settings')}</a><h1 class="set-h">${L('Thời gian sử dụng','Time used')}</h1>
  <div class="card tu-big"><span>${L('Bạn đã dùng Nexus','You have used Nexus for')}</span><b>${dur(tot)}</b><span>${sd?L(`Tính từ ${sd}. `,`Counted since ${sd}. `):''}${note}</span></div>
  <div class="tu-two"><div class="card"><span>${L('Hôm nay','Today')}</span><b>${dur(D[6].s)}</b></div><div class="card"><span>${L('7 ngày qua','Last 7 days')}</span><b>${dur(wk)}</b></div></div>
  <section class="set-c"><h2>${L('Từng ngày','Day by day')}</h2><div class="card tu-w">${D.map((x,i)=>`<div title="${dur(x.s)}"><small>${mini(x.s)}</small><i class="bar${x.s<30?' z':''}" style="height:${Math.max(2,Math.round(x.s/mx*100))}%"></i><small class="${i===6?'now':''}">${x.n}</small></div>`).join('')}</div></section>
  <section class="set-c"><h2>${L('Từng mục','By area')}</h2><div class="card">${rows.map(([k,s])=>{const a=AREA[k];return`<div class="tu-a"><div class="t"><b>${a[0]} ${typeof a[1]==='function'?a[1]():a[1]}</b><span>${dur(s)}</span></div><div class="p"><i style="width:${Math.round(s/top*100)}%"></i></div></div>`;}).join('')||`<div class="tu-a">${L('Vừa bắt đầu tính, quay lại sau vài phút nhé.','Counting has just started. Come back in a few minutes.')}</div>`}</div></section>
  <p class="muted small">${L('Chỉ tính khi Nexus đang mở trên màn hình. Để yên 5 phút thì ngừng tính, trừ khi đang xem video hoặc gọi điện. Chỉ mình bạn thấy mục này.','Counted only while Nexus is on your screen. It stops after 5 minutes without activity, unless a video is playing or you are on a call. Only you can see this page.')}</p></div>`;}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-set]');if(!b)return;const k=b.dataset.set,v=b.dataset.v;
  if(k==='fb'){const f=$('#fbOpen');if(f)f.click();return;}
  if(k==='update'){const s=$('#setUpd');s.textContent=L('Đang kiểm tra...','Checking...');let ok=true;try{const j=await(await fetch('/version.json?t='+Date.now(),{cache:'no-store'})).json();ok=!j.build||j.build===window.NexusUpdate.build;if(!ok)window.NexusUpdate.check();}catch(_){s.textContent=L('Không kiểm tra được, xem lại mạng nhé.','Could not check. Please check your connection.');return;}
    s.textContent=ok?L('Bạn đang dùng bản mới nhất.','You have the latest version.'):L('Có bản mới.','There is a new version.');return;}
  if(k==='snow')put('nexus-snow',get('nexus-snow','')==='off'?'on':'off');else put('nexus-'+k,v);
  if(k==='rest')restAt=run;look();settings();const f=$(`#setRoot [data-set="${k}"]${v!=null?`[data-v="${v}"]`:''}`);if(f)f.focus({preventScroll:true});});
function show(){if(vis2('settings')){settings();pull();}if(vis2('time'))time();}
addEventListener('hashchange',()=>setTimeout(show,0));addEventListener('nexus-lang',()=>setTimeout(show,0));if(ND&&ND.on){ND.on('user',show);ND.on('mode',show);}show();
window.NexusSettings={look,tick,push,pull,all,area,get cloud(){return cloud;}};
})();
