/* Home page, the same on computers, iPads and phones (26 Dec 2026; it was touch only before).
   Greeting, "Play now" game cards, numbers, and What's New as one button. Styles: "home" in touch.css. Loaded before touch.js. */
(function(){
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const ND=window.NexusData,EN=()=>!!(window.NexusI18n&&window.NexusI18n.lang==='en'),L=(v,e)=>EN()?e:v;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const hw=$('[data-view="home"] .wrap'),th=document.createElement('div');th.className='th';hw.insertBefore(th,$('.hero',hw));
/* What's New is one button; the list opens under it */
const wl=$('#wnList'),wb=document.createElement('button');wb.type='button';wb.className='card wn-b';wl.before(wb);
function news(){const n=$$('.wn-it',wl).length,o=wl.classList.contains('open');wb.setAttribute('aria-expanded',String(o));wb.innerHTML=`<i>✨</i><b>What's New</b>${n?`<span class="num">${n}</span>`:''}<svg viewBox="0 0 24 24" class="go" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg>`;}
wb.addEventListener('click',()=>{wl.classList.toggle('open');news();});new MutationObserver(news).observe(wl,{childList:true});
const stats=$('.hero .stats',hw);
/* one slim greeting line; the second line changes every day */
const SAY=[['Mỗi ngày là một trận mới.','Every day is a new match.'],['Rủ thêm một người, vui gấp đôi.','Bring a friend, double the fun.'],['Bật nhạc lên rồi vào sân thôi.','Turn the music on and hit the court.'],['Hôm nay thử một thứ chưa từng thử nhé.','Try something new today.'],['Thắng thì vui, thua thì chơi lại.','Win and smile, lose and replay.'],['Chơi hết mình, nghỉ đúng lúc.','Play hard, rest well.'],['Lâu rồi chưa nhắn ai? Hỏi thăm một câu đi.','Say hi to a friend you have not talked to lately.']];
function hello(){const h=new Date().getHours(),u=ND&&ND.user,n=u&&(!u.anon||u.guest)&&u.name||'',g=h>=5&&h<11?['☀️','Chào buổi sáng','Good morning']:h>=11&&h<14?['🌤️','Chào buổi trưa','Hello']:h>=14&&h<18?['🌇','Chào buổi chiều','Good afternoon']:['🌙','Chào buổi tối','Good evening'],d=SAY[Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5)%SAY.length];
  return `<i>${g[0]}</i><span><b>${L(g[1],g[2])}${n?', '+esc(n):''}</b><small>${L(...d)}</small></span>`;}
const GM=[['hoops','Rim Rush','Bóng rổ 3D','3D basketball'],['lastzone','Last Zone','Sinh tồn 3D','3D survival'],['city','Solaria','Thế giới mở','Open world'],['desky','Desky','10 game nhỏ','10 mini games']];
function draw(){th.innerHTML=`<div class="th-hi" data-noi18n>${hello()}</div>
  <h2>${L('Chơi ngay','Play now')}</h2><div class="th-g">${GM.map(g=>`<button type="button" data-g="${g[0]}"><canvas width="760" height="428" data-c="${g[0]}"></canvas><span class="b"><span><b>${g[1]}</b><small>${L(g[2],g[3])}</small></span><span class="pl">${L('Chơi','Play')}</span></span></button>`).join('')}</div>
  <a class="ob-hc" href="#ourbi"><span class="eg"></span><span class="t"><b>Ourbi</b><small>${L('Nuôi chung một bé pet với bạn bè','Raise one pet together with friends')}</small></span><span class="pl">${L('Nuôi','Open')}</span></a>`;
  th.appendChild(stats);news();paint();}
function paint(){$$('canvas[data-c]',th).forEach(c=>{const s=$(`canvas[data-art="${c.dataset.c}"]`);if(s)try{c.width=s.width;c.height=s.height;c.getContext('2d').drawImage(s,0,0);}catch(_){}});}
th.addEventListener('click',e=>{const b=e.target.closest('[data-g]'),p=b&&$(`[data-view="arena"] [data-${b.dataset.g}]`);if(p)p.click();});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>setTimeout(paint,200));setTimeout(paint,1500);
draw();
addEventListener('nexus-lang',draw);
addEventListener('hashchange',()=>{if(!location.hash||location.hash==='#home')paint();});
const hi=()=>{const x=$('.th-hi',th);if(x)x.innerHTML=hello();};
if(ND&&ND.on)ND.on('user',hi);
setInterval(hi,6e5);/* a tab left open moves on to the right greeting */
window.nexusHome={paint};
})();
