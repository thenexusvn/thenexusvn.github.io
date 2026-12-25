/* Phone and iPad interface (23 Dec 2026). Runs only when index.html put class "touch" on <html>.
   Bottom tabs, top bar per area, search, "+" sheet, Me page, small music player, chat list -> conversation. Styles: touch.css. */
(function(){
const H=document.documentElement;if(!H.classList.contains('touch'))return;
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const ND=window.NexusData,EN=()=>!!(window.NexusI18n&&window.NexusI18n.lang==='en'),L=(v,e)=>EN()?e:v;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const P={user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c.6-4.4 3.8-6.5 8-6.5s7.4 2.1 8 6.5"/>',back:'<path d="M15 5l-7 7 7 7"/>',down:'<path d="M5 9l7 7 7-7"/>',right:'<path d="M9 5l7 7-7 7"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',find:'<circle cx="11" cy="11" r="7"/><path d="M20.5 20.500L16 16"/>',plus:'<path d="M12 5v14M5 12h14"/>',
  bag:'<path d="M5 8h14l1 13H4zM8.5 8V7a3.5 3.5 0 0 1 7 0v1"/>',globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'};
const pi=(n,c)=>`<svg viewBox="0 0 24 24" class="${c||''}" aria-hidden="true">${P[n]}</svg>`,ui=n=>`<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`,ALTAS=`<span class="altas-ic">${ui('spark')}</span>`;
const IOS=/iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent);
if(IOS&&navigator.standalone===true)H.classList.add('ios-app');
const phone=()=>innerWidth<700,view=()=>{const v=$('.view:not([hidden])');return v?v.dataset.view:'home';};

/* ---- layers: anything that opens on top closes with the phone's back button or back swipe ---- */
const layers=[];
function open(name,close){if(layers.some(l=>l.name===name))return;layers.push({name,close});history.pushState({tl:layers.length},'');}
function closeTo(n){while(layers.length>n)layers.pop().close();}
function back(){if(layers.length)history.back();}
addEventListener('popstate',e=>closeTo(e.state&&e.state.tl||0));
/* go to an area; an open layer's history entry is replaced so Back never lands on a closed sheet */
function go(hash,then){const same=location.hash===hash||(hash==='#home'&&!location.hash);
  if(layers.length){if(same)back();else{const n=layers.length;closeTo(0);if(n>1)history.go(1-n);setTimeout(()=>location.replace(hash),n>1?60:0);}}else if(!same)location.hash=hash;
  if(then)setTimeout(then,240);}
/* the Loopy studio is a layer too, so the phone's back button closes it */
const stu=$('#ltStudio');new MutationObserver(()=>{const i=layers.findIndex(l=>l.name==='studio');if(!stu.hidden)open('studio',()=>{if(!stu.hidden)press('#stClose');});
  else if(i>=0){layers.splice(i,1);if(history.state&&history.state.tl)history.back();}}).observe(stu,{attributes:true,attributeFilter:['hidden']});
const press=s=>{const b=$(s);if(b)b.click();};
const play=k=>press(`[data-view="arena"] [data-${k}]`);

/* ---- tab bar ---- */
const TABS=[['home','home','Nexus','Nexus'],['loopy','reel','Loopy','Loopy'],['arena','game','TheArena','TheArena'],['sonicdeck','head','SonicDeck','SonicDeck'],['commshub','chat','CommsHub','CommsHub'],['me','','Tôi','Me']];
const app=$('.app'),main=$('#main'),tabs=document.createElement('nav');tabs.className='tabs';
tabs.innerHTML='<i class="ln"></i>'+TABS.map(t=>`<a href="#${t[0]}" data-nav="${t[0]}">${t[1]?ui(t[1]):'<span class="t-av"></span>'}<span></span></a>`).join('');app.appendChild(tabs);
const pos={};let cur='';main.addEventListener('scroll',()=>{if(cur)pos[cur]=main.scrollTop;},{passive:true});
tabs.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;const v=a.dataset.nav;
  if(view()===v){e.preventDefault();(v==='loopy'?$('#ltShorts'):main).scrollTo({top:0,behavior:'smooth'});}});

/* ---- top bar ---- */
const top=$('.topbar'),mk=(c,h)=>{const d=document.createElement('div');d.className='tt '+c;d.innerHTML=h;return d;};
const tl=mk('tt-l',`<button type="button" data-t="back">${pi('back')}</button>`),ttl=document.createElement('div');ttl.className='tt-t';
const tr=mk('tt-r',`<button type="button" data-t="mine">${pi('user')}</button><button type="button" data-t="add">${pi('plus')}</button><button type="button" data-t="find">${pi('find')}</button><a class="t-al" href="#vault" aria-label="Altas">${ALTAS}<b>Altas</b></a>`);
top.prepend(tl);top.append(ttl,$('#ltTabs'),tr);
const TT={arena:['TheArena','TheArena'],sonicdeck:['SonicDeck','SonicDeck'],commshub:['CommsHub','CommsHub'],me:['Tôi','Me'],pro:['Cửa hàng','Shop'],orders:['Đơn hàng','Orders'],'sign-in':['Tài khoản','Account'],admin:['Quản trị','Admin'],terms:['Điều khoản','Terms'],settings:['Cài đặt','Settings'],time:['Thời gian sử dụng','Time used']};
top.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;const k=b.dataset.t;
  if(k==='back'){if(cur0)history.back();else go('#me');}
  else if(k==='find')search();else if(k==='mine')press('#ltTabs [data-lt="me"]');
  else if(k==='add'){if(view()==='loopy')press('#ltPost');else create();}});

function sync(){const v=view(),sub=['pro','orders','sign-in','admin','terms','settings','time'].includes(v);[...H.classList].forEach(c=>{if(c.startsWith('v-'))H.classList.remove(c);});H.classList.add('v-'+v);
  const on=sub?'me':v;let i=-1;$$('a',tabs).forEach((a,n)=>{const c=a.dataset.nav===on;if(c)i=n;c?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');});
  const ln=$('.ln',tabs);ln.hidden=i<0;if(i>=0)ln.style.transform=`translateX(${i*100}%)`;
  tl.hidden=!sub;$('[data-t=back]').hidden=!sub;$('[data-t=mine]').hidden=v!=='loopy';
  $('[data-t=find]').hidden=v==='loopy'||sub;$('[data-t=add]').hidden=sub||v==='me'||v==='arena';tr.lastElementChild.hidden=v==='loopy'||sub;
  if(TT[v])ttl.textContent=L(...TT[v]);if(v==='home')paint();if(v==='me')me();}
let cur0='';
function onRoute(){closeTo(0);const v=view();if(v!==cur){cur0=cur;const y=pos[v]||0;cur=v;sync();if(TABS.some(t=>t[0]===v)&&v!=='commshub'&&v!=='loopy')main.scrollTop=y;}}
addEventListener('hashchange',onRoute);
const lts=()=>H.classList.toggle('lt-s',!!$('#ltTabs [data-lt="shorts"][aria-pressed="true"]'));lts();
new MutationObserver(lts).observe($('#ltTabs'),{subtree:true,attributes:true,attributeFilter:['aria-pressed']});

/* ---- sheets ---- */
const row=(k,ic,t,s)=>`<button type="button" class="tr" data-k="${k}"><span class="ic">${ic}</span><span class="x">${esc(t)}${s?`<small>${esc(s)}</small>`:''}</span>${pi('right','go')}</button>`;
function sheet(title,html,on){const d=document.createElement('div');d.className='ts';d.innerHTML=`<div class="ts-b" role="dialog" aria-modal="true"><h3>${esc(title)}</h3>${html}</div>`;document.body.appendChild(d);
  open('sheet',()=>d.remove());d.addEventListener('click',e=>{if(e.target===d){back();return;}const b=e.target.closest('[data-k]');if(b)on(b.dataset.k);});}
function create(){sheet(L('Tạo mới','Create'),
  row('video',ui('cam'),L('Đăng video','Post a video'),L('Lên Loopy cho mọi người xem','On Loopy, for everyone'))
  +row('dm',ui('send'),L('Nhắn riêng','New message'),L('Chọn một người để nhắn','Pick someone to message'))
  +row('group',ui('chat'),L('Tạo nhóm chat','New group chat'))
  +row('song',ui('head'),L('Đăng nhạc','Post a song'),L('Nhạc bạn tự làm, lên SonicDeck','Your own music, on SonicDeck'))
  +row('match',ui('trophy'),L('Đăng trận bóng rổ','Post a basketball match'),L('Rủ mọi người ra sân','Invite people to play')),act);}
function act(k){
  if(k==='video')go('#loopy',()=>press('#ltPost'));
  else if(k==='dm'||k==='group'||k==='people')go('#commshub',()=>press(`#chans [data-hubnew="${k}"]`));
  else if(k==='song')go('#sonicdeck',()=>{press('#deckTabs [data-tab="up"]');$('#upBox').open=true;$('#upBox').scrollIntoView({block:'start',behavior:'smooth'});});
  else if(k==='match')go('#commshub',()=>{press('#chans [data-ch="courtdraft"]');press('#cdTabs [data-cd="match"]');setTimeout(()=>$('#newMatch').scrollIntoView({block:'start'}),60);});
  else if(k==='mine')go('#loopy',()=>press('#ltTabs [data-lt="me"]'));
  else if(k==='fb')press('#fbOpen');
  else if(k[0]==='#')go(k);
  else if(k.startsWith('g-')){back();setTimeout(()=>play(k.slice(2)),layers.length?120:0);}}

/* ---- search: areas, games, songs, people, Altas ---- */
const flat=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
const PLACES=()=>[['g-hoops','🏀','Rim Rush',L('Game bóng rổ','Basketball game')],['g-lastzone','🪂','Last Zone',L('Game sinh tồn','Survival game')],['g-city','🌇','Solaria',L('Game thế giới mở','Open world game')],['g-desky','🕹️','Desky',L('10 game nhỏ: rắn, bắn bi, đua xe','10 mini games: snake, marbles, racing')],
  ['#vault',ALTAS,'Altas',L('Trợ lý AI','AI assistant')],['#loopy',ui('reel'),'Loopy',L('Video ngắn và dài','Short and long videos')],['#sonicdeck',ui('head'),'SonicDeck',L('Nghe nhạc','Music')],['#commshub',ui('chat'),'CommsHub',L('Nhắn tin, nhóm chat','Messages, group chats')],
  ['people',pi('user'),L('Bạn bè và mọi người','Friends and people'),''],['match',ui('trophy'),L('Trận bóng rổ','Basketball matches'),'courtdraft'],['#pro',pi('bag'),L('Cửa hàng','Shop'),L('Gói và kim cương trong game','Game packs and diamonds')],['#sign-in',pi('user'),L('Tài khoản','Account'),L('Đăng nhập, đổi tên, ảnh','Sign in, name, picture')],['#settings',ui('gear'),L('Cài đặt','Settings'),L('Màu nền, cỡ chữ, ngôn ngữ','Background, text size, language')],['#time',ui('clock'),L('Thời gian sử dụng','Time used'),'']];
function search(){const d=document.createElement('div');d.className='tq';d.innerHTML=`<div class="tq-h"><span class="tt"><button type="button" data-x aria-label="${L('Quay lại','Back')}">${pi('back')}</button></span><input class="input" type="search" enterkeyhint="search" placeholder="${L('Tìm trong Nexus','Search Nexus')}"></div><div class="tq-l"></div>`;
  const inp=$('input',d),list=$('.tq-l',d);
  const draw=()=>{const q=inp.value.trim(),f=flat(q),hit=PLACES().filter(p=>!f||flat(p[2]+' '+p[3]).includes(f));
    list.innerHTML=hit.map(p=>row(...p)).join('')+(q?row('q-song',ui('head'),L('Tìm bài hát “','Find songs “')+q+'”')+row('q-ppl',pi('user'),L('Tìm người tên “','Find people named “')+q+'”')+row('q-ai',ALTAS,L('Hỏi Altas “','Ask Altas “')+q+'”'):'');};
  inp.addEventListener('input',draw);draw();document.body.appendChild(d);open('find',()=>d.remove());inp.focus();
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){const b=$('[data-k]',list);if(b)b.click();}});
  const put=(el,q)=>{el.value=q;el.dispatchEvent(new Event('input',{bubbles:true}));};
  d.addEventListener('click',e=>{if(e.target.closest('[data-x]')){back();return;}const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k,q=inp.value.trim();
    if(k==='q-song')go('#sonicdeck',()=>{press('#deckTabs [data-tab="vn"]');put($('#sdQ'),q);if(!$('#sdList .wrow')){press('#deckTabs [data-tab="world"]');put($('#sdQ'),q);}main.scrollTop=0;});
    else if(k==='q-ppl')go('#commshub',()=>{press('#chans [data-hubnew="people"]');if(!$('#pplModal').hidden)put($('#pplQ'),q);});
    else if(k==='q-ai')go('#vault',()=>{const t=$('#vaiRoot textarea');if(t){put(t,q);t.focus();}});
    else act(k);});}

/* ---- home ---- */
const hw=$('[data-view="home"] .wrap'),th=document.createElement('div');th.className='th';hw.insertBefore(th,$('.hero',hw));
$$('.section-title',hw).forEach(x=>x.classList.add('t-hide'));
/* What's New is one button; the list opens under it */
const wl=$('#wnList'),wb=document.createElement('button');wb.type='button';wb.className='card wn-b';wl.before(wb);
function news(){const n=$$('.wn-it',wl).length,o=wl.classList.contains('open');wb.setAttribute('aria-expanded',String(o));wb.innerHTML=`<i>✨</i><b>What's New</b>${n?`<span class="num">${n}</span>`:''}${pi('down','go')}`;}
wb.addEventListener('click',()=>{wl.classList.toggle('open');news();});new MutationObserver(news).observe(wl,{childList:true});
const stats=$('.hero .stats',hw);
/* one slim greeting line; the second line changes every day */
const SAY=[['Mỗi ngày là một trận mới.','Every day is a new match.'],['Rủ thêm một người, vui gấp đôi.','Bring a friend, double the fun.'],['Bật nhạc lên rồi vào sân thôi.','Turn the music on and hit the court.'],['Hôm nay thử một thứ chưa từng thử nhé.','Try something new today.'],['Thắng thì vui, thua thì chơi lại.','Win and smile, lose and replay.'],['Chơi hết mình, nghỉ đúng lúc.','Play hard, rest well.'],['Lâu rồi chưa nhắn ai? Hỏi thăm một câu đi.','Say hi to a friend you have not talked to lately.']];
function hello(){const h=new Date().getHours(),u=ND&&ND.user,n=u&&(!u.anon||u.guest)&&u.name||'',g=h>=5&&h<11?['☀️','Chào buổi sáng','Good morning']:h>=11&&h<14?['🌤️','Chào buổi trưa','Hello']:h>=14&&h<18?['🌇','Chào buổi chiều','Good afternoon']:['🌙','Chào buổi tối','Good evening'],d=SAY[Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5)%SAY.length];
  return `<i>${g[0]}</i><span><b>${L(g[1],g[2])}${n?', '+esc(n):''}</b><small>${L(...d)}</small></span>`;}
const GM=[['hoops','Rim Rush','Bóng rổ 3D','3D basketball'],['lastzone','Last Zone','Sinh tồn 3D','3D survival'],['city','Solaria','Thế giới mở','Open world'],['desky','Desky','10 game nhỏ','10 mini games']];
function home(){th.innerHTML=`<div class="th-hi" data-noi18n>${hello()}</div>
  <h2>${L('Chơi ngay','Play now')}</h2><div class="th-g">${GM.map(g=>`<button type="button" data-k="g-${g[0]}"><canvas width="760" height="428" data-c="${g[0]}"></canvas><span class="b"><span><b>${g[1]}</b><small>${L(g[2],g[3])}</small></span><span class="pl">${L('Chơi','Play')}</span></span></button>`).join('')}</div>`;
  th.appendChild(stats);news();paint();}
function paint(){$$('canvas[data-c]',th).forEach(c=>{const s=$(`canvas[data-art="${c.dataset.c}"]`);if(s)try{c.width=s.width;c.height=s.height;c.getContext('2d').drawImage(s,0,0);}catch(_){}});}
th.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)act(b.dataset.k);});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>setTimeout(paint,200));setTimeout(paint,1500);

/* ---- games: tap the picture to play, tap the text to read all of it ---- */
$('[data-view="arena"]').addEventListener('click',e=>{const f=e.target.closest('.feature');if(!f)return;if(e.target.closest('canvas'))$('.info .btn',f).click();else{const p=e.target.closest('.info>p.muted');if(p)p.classList.toggle('more');}});

/* ---- Me ---- */
const mw=$('#meRoot');
function avatar(){const u=ND&&ND.user,m=/av=(a\d+)/.exec(u&&u.photo||'');return m&&window.nexusAvatarHTML?window.nexusAvatarHTML(m[1],'t-av'):`<span class="t-av n">${pi('user')}</span>`;}
function me(){const u=ND&&ND.user,named=u&&(!u.anon||u.guest),tile=(k,e,t)=>`<button type="button" data-k="${k}"><span class="e">${e}</span>${t}</button>`;
  mw.innerHTML=`<div class="tm"><button type="button" class="card tm-h" data-k="#sign-in"><span class="a">${avatar()}</span><span class="x"><b>${named?esc(u.name||L('Bạn','You')):L('Chưa đăng nhập','Not signed in')}</b><small>${named?(u.guest?L('Khách · bấm để tạo tài khoản','Guest · tap to create an account'):L('Bấm để đổi tên, ảnh hoặc đăng xuất','Tap to change name, picture or sign out')):L('Bấm để đăng nhập, giữ tiến trình trên mọi máy','Tap to sign in and keep progress on every device')}</small></span>${pi('right','go')}</button>
  <div class="tm-g">${tile('people','👋',L('Bạn bè','Friends'))}${tile('mine','🎬',L('Video của tôi','My videos'))}${tile('#pro','🛍️',L('Cửa hàng','Shop'))}${tile('#settings','⚙️',L('Cài đặt','Settings'))}<button type="button" data-pwa-open data-pwa-install><span class="e">📲</span>${L('Cài app','Install app')}</button></div>
  <div class="card tm-l"><div class="tr"><span class="ic">${pi('globe')}</span><span class="x">${L('Ngôn ngữ','Language')}</span><span class="seg lime"><button type="button" data-lang="vi" aria-pressed="${!EN()}">VI</button><button type="button" data-lang="en" aria-pressed="${EN()}">EN</button></span></div>
  ${row('fb',ui('star'),L('Góp ý','Feedback'))}${row('#terms',ui('check'),L('Điều khoản','Terms'))}${ND&&ND.admin?'':row('#orders',ui('file'),L('Đơn hàng','Orders'))}${ND&&ND.admin?row('#admin',ui('spark'),L('Quản trị','Admin')):''}</div></div>`;}
mw.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)act(b.dataset.k);});

/* ---- music: small player + full-screen player ---- */
const mini=document.createElement('div');mini.className='mini';mini.innerHTML=`<span class="c">${ui('head')}</span><button type="button" class="x"><b></b><small></small></button><button type="button" class="k" data-m="play"></button><button type="button" class="k" data-m="next">${ui('next')}</button>`;app.insertBefore(mini,tabs);
const np=$('.deck>.player'),nx=document.createElement('button');nx.type='button';nx.className='np-x';nx.innerHTML=pi('down');np.prepend(nx);nx.addEventListener('click',back);
let picked=0;const small=()=>innerWidth<1000;
function full(){if(!small()||layers.some(l=>l.name==='np'))return;H.classList.add('np-open');open('np',()=>H.classList.remove('np-open'));}
function song(){const t=$('#npTitle').textContent,has=$('#npSrc').textContent&&!!$('#sdList .now,#upList .now')||H.classList.contains('has-song');if(has)H.classList.add('has-song');
  const b=$('.x b',mini),s=$('.x small',mini),a=$('#npArtist').textContent;if(b.textContent!==t)b.textContent=t;if(s.textContent!==a)s.textContent=a;
  const h=$('#playBtn').innerHTML,k=$('[data-m=play]',mini);if(k.innerHTML!==h)k.innerHTML=h;k.setAttribute('aria-label',$('#playBtn').getAttribute('aria-label'));
  if(Date.now()-picked<1200&&has){picked=0;full();}}
$('.plist').addEventListener('click',e=>{if(e.target.closest('[data-del]'))return;if(e.target.closest('.wrow,#playAllBtn,#playUpBtn')){picked=Date.now();setTimeout(song,30);}},true);
new MutationObserver(()=>setTimeout(song,0)).observe($('#npTitle'),{childList:true,characterData:true,subtree:true});
new MutationObserver(()=>setTimeout(song,0)).observe($('#playBtn'),{childList:true});
mini.addEventListener('click',e=>{const k=e.target.closest('[data-m]');if(k){press(k.dataset.m==='play'?'#playBtn':'#nextBtn');return;}if(view()==='sonicdeck')full();else go('#sonicdeck',full);});

/* ---- chat: list first, tap opens the conversation ---- */
const cb=document.createElement('button');cb.type='button';cb.className='ch-back';cb.innerHTML=pi('back');$('.chat-h>div').prepend(cb);cb.addEventListener('click',back);
const chat=window.nexusTouch={chatOpen(){if(!phone()||H.classList.contains('chat-open'))return;H.classList.add('chat-open');
    open('chat',()=>{H.classList.remove('chat-open');if(window.NexusHub&&window.NexusHub.leaveRoom)window.NexusHub.leaveRoom();});const m=$('#msgs');m.scrollTop=m.scrollHeight;},
  chatClose(){if(layers.some(l=>l.name==='chat'))back();}};
/* the wide "delete conversation" button becomes a small "..." menu that asks twice */
const cl=$('#chLeave'),cm=document.createElement('button');cm.type='button';cm.className='btn btn-ghost btn-sm ch-more';cm.innerHTML='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></svg>';cl.after(cm);
const more=()=>{cm.hidden=cl.hidden;};more();new MutationObserver(more).observe(cl,{attributes:true,attributeFilter:['hidden']});
cm.addEventListener('click',()=>{let sure=false;sheet($('#chName').textContent,row('del',ui('x'),cl.textContent),()=>{const x=$('.ts .tr .x');if(!sure){sure=true;x.textContent=L('Bấm lần nữa để xác nhận','Tap again to confirm');return;}back();setTimeout(()=>{cl.dataset.sure='1';cl.click();},150);});});
/* a friend's "..." in the people list */
$('#pplList').addEventListener('click',e=>{const b=e.target.closest('[data-pmore]');if(!b)return;const u=b.dataset.pmore;let sure=false;
  sheet(b.dataset.n,row('card',pi('user'),L('Xem trang cá nhân','View profile'))+row('un',ui('x'),L('Huỷ kết bạn','Remove friend')),k=>{
    if(k==='card'){back();window.NexusHub.card(u);return;}if(!sure){sure=true;$('.ts [data-k=un] .x').textContent=L('Bấm lần nữa để huỷ kết bạn','Tap again to remove');return;}back();window.NexusHub.unfriend(u);});});
$('#chans').addEventListener('click',e=>{if(e.target.closest('[data-ch]'))setTimeout(chat.chatOpen,0);});
if(location.hash==='#commshub'&&$('#chName').textContent==='#courtdraft')chat.chatOpen();

/* ---- keyboard: hide the tabs while typing and keep the text box above the keyboard ---- */
const typing=el=>el&&el.matches&&el.matches('textarea,input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=color]):not([type=button])');
let kt=0;const vv=window.visualViewport;
function fit(){const chatty=H.classList.contains('kb')&&(view()==='vault'||view()==='commshub')&&main.contains(document.activeElement);
  if(chatty&&vv&&vv.scale<1.05){H.style.setProperty('--apph',Math.round(vv.height)+'px');scrollTo(0,0);const m=view()==='vault'?$('#vaiRoot .vai-msgs'):$('#msgs');if(m)m.scrollTop=m.scrollHeight;}else H.style.removeProperty('--apph');}
document.addEventListener('focusin',e=>{if(typing(e.target)){clearTimeout(kt);H.classList.add('kb');setTimeout(fit,60);}});
document.addEventListener('focusout',()=>{clearTimeout(kt);kt=setTimeout(()=>{if(!typing(document.activeElement)){H.classList.remove('kb');fit();}},250);});
if(vv)vv.addEventListener('resize',fit);

/* ---- language and account changes ---- */
function labels(){tabs.setAttribute('aria-label',L('Khu vực','Areas'));$$('a',tabs).forEach((a,i)=>{const s=[...a.children].filter(x=>x.tagName==='SPAN'&&!/t-av|nav-count/.test(x.className))[0];s.textContent=L(TABS[i][2],TABS[i][3]);});
  for(const[k,v,e]of[['back','Quay lại','Back'],['mine','Hồ sơ Loopy của tôi','My Loopy profile'],['add','Tạo mới','Create'],['find','Tìm kiếm','Search']])$(`[data-t=${k}]`).setAttribute('aria-label',L(v,e));
  nx.setAttribute('aria-label',L('Thu nhỏ','Minimise'));cb.setAttribute('aria-label',L('Quay lại','Back'));cm.setAttribute('aria-label',L('Tuỳ chọn','Options'));$('[data-m=next]',mini).setAttribute('aria-label',L('Bài tiếp','Next song'));}
function face(){const o=$('.t-av',tabs),d=document.createElement('div');d.innerHTML=avatar();o.replaceWith(d.firstChild);}
function all(){labels();home();face();me();sync();}
all();cur=view();
addEventListener('nexus-lang',all);
if(ND&&ND.on){const hi=()=>{const x=$('.th-hi',th);if(x)x.innerHTML=hello();};ND.on('user',()=>{face();me();hi();});ND.on('mode',()=>{face();me();});}
})();
