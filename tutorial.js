/* First-time tutorial shared by Rim Rush, Last Zone and Solaria (27 Dec 2026). Forced: there is no skip button anywhere.
   Each game makes its own list of steps and calls tick(dt) from its loop; this file only draws the card, the ring around the button to press and counts.
   Finished = save.tutv >= V in that game's own save, so it follows the account to other devices. Raise V to make everybody do it again.
   A step: {t:[vi,en] title, d:[vi,en] text, m:[vi,en] text on touch screens, k:[keys shown], all:1 every key in k must be pressed once,
     tg: selector (or function) of the touch button, sw:'u|d|l|r' drag direction, n: how many times, ok(): true when done (else hit() counts),
     put(): prepare the game, info:1 = read it, then press the button, list(): html under the text, cp:1 = a good place to start again, pc:1 / tc:1 = keyboard / touch only, fin:1 = last card} */
(function(){
'use strict';
const V=1,SAVES={sz:'slamzone-save',lz:'lastzone-save',city:'nexus-city2-save'};
const L=(vi,en)=>window.NexusI18n&&window.NexusI18n.lang==='en'?en:vi,LL=a=>a?L(a[0],a[1]):'';
const uid=()=>{const u=window.NexusData&&window.NexusData.user;return u&&u.uid||'x';};
const sk=id=>'nexus-tut-step:'+id+':'+uid();
const CSS=`
.ntut{position:absolute;inset:0;pointer-events:none;z-index:40;font-family:Inter,system-ui,sans-serif;color:#fff;-webkit-user-select:none;user-select:none;overflow:hidden}
/* touch screens: everything goes dark except the button to press (a hole with a huge shadow); a finger held down lightens it, so people see the game while they drive, aim or walk */
.ntut-dim{position:absolute;border-radius:50%;opacity:0;transition:opacity .25s;background:radial-gradient(closest-side,rgba(255,255,255,.26),rgba(255,255,255,.08));box-shadow:0 0 0 4000px rgba(4,6,14,.66)}.ntut-dim.sq{border-radius:16px}.ntut-dim.on{opacity:1}.ntut-dim.on.lite{opacity:.3}
.ntut *{box-sizing:border-box}.ntut [hidden]{display:none!important}
.ntut-card{position:absolute;left:50%;top:14px;transform:translateX(-50%);width:min(520px,72%);background:rgba(9,12,22,.93);border:2px solid #ffd23f;border-radius:18px;padding:12px 16px 14px;box-shadow:0 12px 40px rgba(0,0,0,.5);transition:border-color .2s,background .2s}
.ntut-card.new{animation:ntin .28s ease-out}@keyframes ntin{from{opacity:0;transform:translate(-50%,-14px)}}
.ntut-card.good{border-color:#3dff7a;background:rgba(10,46,26,.95)}
.ntut-h{display:flex;justify-content:space-between;font:800 11px Inter,sans-serif;letter-spacing:.1em;color:#ffd23f;text-transform:uppercase}
.ntut-bar{height:5px;border-radius:3px;background:rgba(255,255,255,.14);margin:6px 0 10px;overflow:hidden}.ntut-bar i{display:block;height:100%;background:linear-gradient(90deg,#ff7a1a,#ffd23f);transition:width .4s}
.ntut-r{display:flex;gap:14px;align-items:center}.ntut-r>div:last-child{min-width:0;flex:1}
.ntut-k{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;max-width:132px;flex:none}.ntut-k:empty{display:none}
.ntut-k kbd{min-width:38px;height:38px;padding:0 9px;display:grid;place-items:center;border-radius:9px;background:#fff;color:#12151f;font:900 17px Inter,sans-serif;box-shadow:0 4px 0 #aab3c8;transition:transform .06s,background .1s}
.ntut-k kbd.on{transform:translateY(3px);box-shadow:0 1px 0 #aab3c8;background:#ffd23f}.ntut-k kbd.ok{background:#3dff7a}
.ntut-k.x:not(:empty){display:grid;grid-template-columns:repeat(3,38px);max-width:none}.ntut-k.x kbd:first-child{grid-column:2}.ntut-k.x kbd:nth-child(2){grid-column:1}
.ntut-k svg{width:30px;height:38px;display:block}
.ntut b.t{display:block;font:900 19px/1.2 Inter,sans-serif}.ntut p{margin:4px 0 0;font:500 14.5px/1.42 Inter,sans-serif;color:#dbe2f2}.ntut p em{font-style:normal;font-weight:800;color:#ffd23f}
.ntut-n{display:flex;gap:5px;margin-top:8px}.ntut-n i{width:22px;height:7px;border-radius:4px;background:rgba(255,255,255,.18)}.ntut-n i.on{background:#3dff7a}
.ntut-go{display:block;width:100%;margin-top:12px;border:0;border-radius:12px;padding:12px;background:#ffd23f;color:#141414;font:900 16px Inter,sans-serif;cursor:pointer;pointer-events:auto;touch-action:manipulation}.ntut-go:disabled{opacity:.4;cursor:default}
.ntut-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:7px;margin-top:10px;max-height:46vh;overflow:auto;pointer-events:auto;touch-action:pan-y;-webkit-overflow-scrolling:touch}
.ntut-l div{background:rgba(255,255,255,.07);border-radius:10px;padding:8px 10px;font:500 12.5px/1.38 Inter,sans-serif;color:#d3dbec}.ntut-l b{display:block;color:#fff;font-size:14px}.ntut-l b i{font-style:normal;color:#7df9ff}
.ntut-l kbd{display:inline-block;background:#fff;color:#12151f;border-radius:5px;padding:1px 6px;font:800 12px Inter,sans-serif;margin-right:4px}
.ntut.mid .ntut-card{top:50%;transform:translate(-50%,-50%);animation:none}.ntut.wide .ntut-card{width:min(860px,94%)}.ntut.mid{background:rgba(4,6,14,.55)}
.ntut.low .ntut-card{top:auto;bottom:12px}
.ntut-ring{position:absolute;border-radius:50%;border:4px solid #ffd23f;box-shadow:0 0 0 3px rgba(0,0,0,.5),0 0 22px 6px rgba(255,210,63,.75);animation:ntp 1s infinite alternate ease-in-out}.ntut-ring.sq{border-radius:16px}
@keyframes ntp{to{transform:scale(1.13);opacity:.75}}
.ntut-fin{position:absolute;width:44px;height:44px;margin:-6px 0 0 -14px;font-size:36px;line-height:1;filter:drop-shadow(0 2px 5px #000);animation:ntt 1s infinite}
@keyframes ntt{0%,100%{transform:translateY(12px)}50%{transform:none}}
.ntut-fin.u{animation-name:ntu}.ntut-fin.d{animation-name:ntd}.ntut-fin.l{animation-name:ntl}.ntut-fin.r{animation-name:ntr}.ntut-fin.h{animation-name:nth}
.ntut-fin.u,.ntut-fin.d,.ntut-fin.l,.ntut-fin.r{animation-duration:1.3s}
@keyframes ntu{0%,20%{transform:none;opacity:1}75%{transform:translateY(-66px);opacity:1}100%{transform:translateY(-66px);opacity:0}}
@keyframes ntd{0%,20%{transform:none;opacity:1}75%{transform:translateY(66px);opacity:1}100%{transform:translateY(66px);opacity:0}}
@keyframes ntl{0%,20%{transform:none;opacity:1}75%{transform:translateX(-70px);opacity:1}100%{transform:translateX(-70px);opacity:0}}
@keyframes ntr{0%,20%{transform:none;opacity:1}75%{transform:translateX(70px);opacity:1}100%{transform:translateX(70px);opacity:0}}
@keyframes nth{0%{transform:translateY(12px)}25%,85%{transform:none}100%{transform:translateY(12px)}}
.ntut.sm .ntut-card{top:8px;width:min(400px,47%);padding:7px 11px 9px;border-radius:13px;border-width:1.5px}.ntut.sm .ntut-h{font-size:9.5px}.ntut.sm .ntut-bar{margin:4px 0 6px;height:4px}
.ntut.sm b.t{font-size:15px}.ntut.sm p{font-size:12px;line-height:1.35;margin-top:2px}.ntut.sm .ntut-go{margin-top:7px;padding:9px;font-size:14px}.ntut.sm .ntut-n{margin-top:5px}
.ntut.sm.mid .ntut-card{top:50%;width:min(520px,80%)}.ntut.sm.wide .ntut-card{width:94%}.ntut.sm.low .ntut-card{top:auto;bottom:8px}.ntut.sm .ntut-l{max-height:48vh;margin-top:7px}
.ntut.nar .ntut-card{width:calc(100% - 20px)}
@media (prefers-reduced-motion:reduce){.ntut-card.new{animation:none}}`;
const MOUSE=b=>`<svg viewBox="0 0 30 38" fill="none" stroke="#fff" stroke-width="2.4"><rect x="3" y="2" width="24" height="34" rx="12" fill="rgba(255,255,255,.08)"/>${b==='l'?'<path d="M15 2A12 12 0 0 0 3 14v3h12z" fill="#ffd23f"/>':b==='r'?'<path d="M15 2a12 12 0 0 1 12 12v3H15z" fill="#ffd23f"/>':''}<path d="M3 17h24M15 2v15"/>${b==='m'?'<path stroke="#ffd23f" d="M8 27h14M8 27l3-3M8 27l3 3M22 27l-3-3M22 27l-3 3"/>':''}</svg>`;
const KN={space:'SPACE',shift:'SHIFT',escape:'ESC',mouse:MOUSE('m'),lmb:MOUSE('l'),rmb:MOUSE('r')};
function make(o){
  if(!document.getElementById('ntut-css')){const s=document.createElement('style');s.id='ntut-css';s.textContent=CSS;document.head.appendChild(s);}
  const S=o.steps.filter(s=>o.mobile?!s.pc:!s.tc),el=document.createElement('div');el.className='ntut';
  el.innerHTML='<div class="ntut-dim"></div><div class="ntut-ring" hidden></div><div class="ntut-fin" hidden>👆</div><div class="ntut-card" role="status" aria-live="polite"></div>';o.root.appendChild(el);
  const card=el.querySelector('.ntut-card'),ring=el.querySelector('.ntut-ring'),dim=el.querySelector('.ntut-dim'),fin=el.querySelector('.ntut-fin');
  let i=0,c=0,t=0,good=0,held=0,poll=0,dead=false;const down=new Set();
  try{i=Math.min(S.length-1,Math.max(0,+localStorage.getItem(sk(o.id))||0));}catch(_){}while(i>0&&!S[i].cp)i--;
  const A={get i(){return i;},get cur(){return S[i];},get wait(){return good>0;},get t(){return t;},steps:S,el};
  function draw(){const s=S[i],mid=!!(s.info&&!s.top||s.fin);el.classList.toggle('mid',mid);el.classList.toggle('wide',!!s.list);card.classList.remove('good','new');void card.offsetWidth;card.classList.add('new');
    const keys=!o.mobile&&s.k?s.k.map(k=>KN[k]&&KN[k][0]==='<'?KN[k]:`<kbd data-k="${k}">${KN[k]||k.toUpperCase()}</kbd>`).join(''):'';
    card.innerHTML=`<div class="ntut-h"><span>${L('Hướng dẫn','Tutorial')}</span><span>${i+1}/${S.length}</span></div><div class="ntut-bar"><i style="width:${(i+1)/S.length*100}%"></i></div>
      <div class="ntut-r"><div class="ntut-k${s.k&&s.k.length>3?' x':''}">${keys}</div><div><b class="t">${LL(s.t)}</b><p>${LL(o.mobile&&s.m||s.d)}</p>${s.n>1?`<div class="ntut-n">${'<i></i>'.repeat(s.n)}</div>`:''}</div></div>
      ${s.list?`<div class="ntut-l">${s.list()}</div>`:''}${s.info||s.fin?`<button type="button" class="ntut-go" disabled>${s.fin?L('VÀO CHƠI','PLAY'):L('Đã hiểu','Got it')}${o.mobile?'':' · Enter'}</button>`:''}`;
    const b=card.querySelector('.ntut-go');if(b)b.addEventListener('click',next);}
  function show(){c=0;t=0;good=0;down.clear();const s=S[i];try{if(!s.fin)localStorage.setItem(sk(o.id),String(i));}catch(_){}if(s.put)s.put();draw();place();}
  function next(){const s=S[i];if(dead||t<(s.info?1.2:.6))return;if(s.fin){try{localStorage.removeItem(sk(o.id));}catch(_){}A.destroy();o.done();return;}i++;show();}
  function pass(){if(good>0||dead)return;good=.9;held=0;card.classList.add('good');const h=card.querySelector('.ntut-h span');if(h)h.textContent='✓ '+L('Làm tốt lắm!','Well done!');ring.hidden=fin.hidden=true;dim.classList.remove('on');if(o.sfx)o.sfx();}
  A.hit=n=>{const s=S[i];if(dead||good>0||s.info||s.fin||s.hit!==n)return;c++;const d=card.querySelectorAll('.ntut-n i')[c-1];if(d)d.classList.add('on');if(c>=(s.n||1))pass();};
  /* the ring sits on the button to press; offsets, not screen rects: gamefit.js turns the picture on a phone held upright */
  function box(e){let x=0,y=0,n=e;while(n&&n!==o.root){x+=n.offsetLeft;y+=n.offsetTop;const m=getComputedStyle(n).transform;if(m&&m!=='none'){const q=m.match(/-?[\d.e-]+/g).map(Number);if(q.length===6){x+=q[4];y+=q[5];}}n=n.offsetParent;if(n&&!o.root.contains(n))break;}return{x,y,w:e.offsetWidth,h:e.offsetHeight};}
  function place(){const s=S[i];let e=null;if(o.mobile&&s.tg&&!good){const q=typeof s.tg==='function'?s.tg():s.tg;e=q?o.root.querySelector(q):null;}
    const w=o.root.clientWidth||innerWidth,h=o.root.clientHeight||innerHeight;el.classList.toggle('sm',h<560);el.classList.toggle('nar',w<620);el.classList.toggle('low',!!(o.low&&o.low()));
    const r=e&&e.offsetWidth?box(e):null;dim.classList.toggle('on',!!r&&!e.matches('.nc-tutl,.lz-tut-look'));dim.classList.toggle('lite',touchAt>0&&Date.now()-touchAt>350);if(!r){ring.hidden=fin.hidden=true;return;}
    const p=7,x=r.x-p,y=r.y-p;ring.hidden=fin.hidden=false;ring.classList.toggle('sq',Math.abs(r.w-r.h)>r.w*.3);ring.style.cssText=`left:${x}px;top:${y}px;width:${r.w+p*2}px;height:${r.h+p*2}px`;dim.classList.toggle('sq',ring.classList.contains('sq'));dim.style.cssText=ring.style.cssText;
    fin.className='ntut-fin '+((typeof s.sw==='function'?s.sw():s.sw)||(s.hold?'h':''));fin.style.left=(x+p+r.w/2)+'px';fin.style.top=(y+p+r.h/2)+'px';}
  A.tick=dt=>{if(dead)return;const s=S[i];t+=dt;poll-=dt;if(poll<=0){poll=.12;place();}
    if(good>0){good-=dt;held+=dt;if(good<=0){if(o.busy&&held<5&&o.busy()){good=.12;return;}good=0;i++;show();}return;}
    const b=card.querySelector('.ntut-go');if(b&&b.disabled&&t>=(s.info?1.2:.6))b.disabled=false;
    if(s.info||s.fin)return;if(s.tick)s.tick(dt);if(good>0)return;
    if(s.ok&&s.ok()&&(o.mobile||!s.all||s.k.every(k=>down.has(k))))pass();};
  const AR={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d',' ':'space'};
  const key=e=>{if(dead||!o.active())return;let k=(e.key||'').toLowerCase();const q=AR[k]||k,on=e.type==='keydown',s=S[i];
    if(on&&!e.repeat&&k==='enter'&&(s.info||s.fin)){e.preventDefault();e.stopPropagation();next();return;}
    if(on)down.add(q);const d=[...card.querySelectorAll('kbd[data-k]')].find(x=>x.dataset.k===q);if(d){d.classList.toggle('on',on);if(on&&s.all)d.classList.add('ok');}
    if(on&&!e.repeat)A.hit('key:'+q);};
  const clk=e=>{if(dead||e.button||!document.pointerLockElement||!o.active())return;const s=S[i];if(s.info||s.fin)next();};/* the mouse is held by the game: a click anywhere is the button */
  let touchAt=0;const tch=e=>{touchAt=e.touches.length?touchAt||Date.now():0;},TE=['touchstart','touchend','touchcancel'];if(o.mobile)TE.forEach(n=>addEventListener(n,tch,{capture:true,passive:true}));
  addEventListener('mousedown',clk,true);addEventListener('keydown',key,true);addEventListener('keyup',key,true);
  A.destroy=()=>{if(dead)return;dead=true;TE.forEach(n=>removeEventListener(n,tch,true));removeEventListener('mousedown',clk,true);removeEventListener('keydown',key,true);removeEventListener('keyup',key,true);el.remove();};
  A.start=()=>{show();return A;};
  return A;}
function done(id){try{const s=JSON.parse(localStorage.getItem(SAVES[id])||'null');return !!s&&s.tutv>=V;}catch(_){return false;}}
/* before a first game on this device: give the account a moment to bring its save, so nobody repeats a tutorial they finished elsewhere */
async function ready(id){if(done(id))return;const D=window.NexusData;if(!D||D.mode!=='cloud')return;const end=Date.now()+3500,z=ms=>new Promise(r=>setTimeout(r,ms));
  while(Date.now()<end&&(!D.user||!D.user.anon&&!D.user.guest&&!D.synced))await z(100);
  if(D.synced&&D.syncNow)await Promise.race([D.syncNow(),z(Math.max(200,end-Date.now()))]);}
window.NexusTut={V,make,done,ready};
})();
