/* Phones: Solaria, Last Zone and Rim Rush always play sideways and fill the whole screen (24 Dec 2026).
   - Android: full screen + orientation lock. iPhone has no lock for web pages, so while the phone is upright the game layer is turned 90 degrees
     with CSS; when the browser itself turns, the CSS turn goes away. Closing the game puts everything back.
   - While turned: pointer positions and getBoundingClientRect inside the game are given in the game's own axes, so the games need no changes,
     and vw/vh, orientation and width rules of the game styles are swapped (they would read the upright screen).
   - viewport-fit=cover (picture under the notch) only while one of these games is open. --gf = space the buttons keep from the notch, same on both sides. */
(function(){
const IDS=['city','lz','sz','t13'],D=document,H=D.documentElement;
const phone=()=>H.classList.contains('touch')&&Math.min(screen.width||innerWidth,screen.height||innerHeight)<600;
if(!phone())return;
const els=IDS.map(i=>D.getElementById(i)).filter(Boolean),vp=D.querySelector('meta[name=viewport]'),VP0=vp?vp.content:'';
let on=null,rot=false,W=0,HH=0,full=false,wait=0,seq=0;
const css=D.createElement('style');css.dataset.gf='1';css.textContent=`
html.gf-on{--gf:max(0px,calc(max(env(safe-area-inset-left,0px),env(safe-area-inset-right,0px)) - 14px))}
html.gf-on.gf-rot{--gf:max(0px,calc(max(env(safe-area-inset-top,0px),env(safe-area-inset-bottom,0px)) - 14px))}
html.gf-rot .gf-cur,html.gf-rot .xm-hi.game{left:0!important;top:0!important;right:auto!important;bottom:auto!important;width:var(--gfw)!important;height:var(--gfh)!important;transform-origin:0 0;transform:translateX(var(--gfh)) rotate(90deg)}
html.gf-rot,html.gf-rot body{overflow:hidden}
html.gf-rot .xm-lights{display:none!important}
html.gf-on #szHud,html.gf-on #lzHud,html.gf-on #t13Hud,html.gf-on #cityHud{left:var(--gf)!important;right:var(--gf)!important}
html.gf-on #szClose,html.gf-on #lzClose,html.gf-on #t13Close{margin-left:var(--gf)}
html.gf-on .c-top{margin-right:var(--gf)}
html.gf-on .c-start{padding-left:calc(20px + var(--gf));padding-right:calc(20px + var(--gf))}
html.gf-on :is(.sz-scr,.sz-bzr,.sz-cine,.nc-flash,.nc-map,.nc-win,.nc-fade,.nc-shop,.nc-tn,.nc-inv,.t13-scr,.t13-big,.cn,.mv,.lz-vig,.lz-scope,.lz-big,.lz-res,.lzl,.lzl-panel,.lzl-load,.nc>div[style*="inset: 0"],.nc>div[style*="inset:0"]){left:calc(-1*var(--gf));right:calc(-1*var(--gf))}
html.gf-on .c-start:not([hidden]){display:flex;flex-direction:column;align-items:center;justify-content:flex-start}html.gf-on .c-start>*{flex:none}html.gf-on .c-start>:first-child{margin-top:auto}html.gf-on .c-start>:last-child{margin-bottom:auto}
html.gf-on :is(.sz-scr,.nc-map,.lzl-panel){padding-left:calc(16px + var(--gf));padding-right:calc(16px + var(--gf))}
html.gf-on .lzl{padding-left:calc(18px + var(--gf));padding-right:calc(18px + var(--gf))}`;
D.head.appendChild(css);

/* ---- game axes while turned: x runs down the phone, y runs from its right edge ---- */
const inGame=n=>rot&&on&&n&&n.nodeType===1&&on.contains(n);
const gbr=Element.prototype.getBoundingClientRect;
Element.prototype.getBoundingClientRect=function(){const r=gbr.call(this);return inGame(this)?new DOMRect(r.top,W-r.right,r.height,r.width):r;};
for(const t of['pointerdown','pointermove','pointerup','pointercancel','mousedown','mousemove','mouseup','click'])addEventListener(t,e=>{if(!inGame(e.target))return;
  const x=e.clientY,y=W-e.clientX;Object.defineProperty(e,'clientX',{value:x});Object.defineProperty(e,'clientY',{value:y});},true);

/* ---- styles that ask for the screen's shape ---- */
const GAME=/(^|[\s,.#(])(nc|lz|lzl|sz|t13|city|cn|mv|c)(-[\w]+)?\b/,UNIT=/(-?[\d.]+)(vw|vh)\b/g,swap=v=>v.replace(UNIT,(m,n,u)=>n+(u==='vw'?'vh':'vw'));
let undo=[],seen=new WeakSet();
function media(txt){return txt.split(',').some(q=>q.split(/\band\b/).every(p=>{p=p.trim();const m=/^\(\s*(min|max)-(width|height)\s*:\s*([\d.]+)px\s*\)$/.exec(p),o=/^\(\s*orientation\s*:\s*(\w+)\s*\)$/.exec(p);
  if(o)return o[1]==='landscape';if(m){const v=m[2]==='width'?HH:W;return m[1]==='min'?v>=+m[3]:v<=+m[3];}return matchMedia(p).matches;}));}
function fixStyle(st){for(const p of[...st]){const v=st.getPropertyValue(p),pr=st.getPropertyPriority(p);let n=v;if(/\dv[wh]\b/.test(v))n=swap(v);else if(p==='touch-action'&&/^pan-[xy]$/.test(v))n='manipulation';
  if(n!==v){st.setProperty(p,n,pr);undo.push(()=>st.setProperty(p,v,pr));}}}
function fixRules(list){for(const r of list){if(r.media&&r.cssRules){const t=r.media.mediaText;if(/width|height|orientation/.test(t)&&[...r.cssRules].some(x=>GAME.test(x.selectorText||''))){r.media.mediaText=media(t)?'all':'not all';undo.push(()=>{r.media.mediaText=t;});}fixRules(r.cssRules);}
  else if(r.style&&r.selectorText&&GAME.test(r.selectorText))fixStyle(r.style);}}
function fixSheets(){for(const s of D.styleSheets){const n=s.ownerNode;if(seen.has(s)||n&&n.dataset&&n.dataset.gf)continue;let l;try{l=s.cssRules;}catch(_){continue;}seen.add(s);fixRules(l);}}
const inl=n=>{if(n.nodeType!==1)return;if(n.style&&/\dv[wh]\b/.test(n.getAttribute('style')||''))fixStyle(n.style);n.querySelectorAll('[style*="vw"],[style*="vh"]').forEach(e=>fixStyle(e.style));};
const mo=new MutationObserver(ms=>{fixSheets();for(const m of ms)m.addedNodes.forEach(inl);});
function turn(){W=H.clientWidth;HH=innerHeight;H.style.setProperty('--gfw',HH+'px');H.style.setProperty('--gfh',W+'px');}
function setRot(b){if(b===rot)return;if(b){turn();rot=true;H.classList.add('gf-rot');seen=new WeakSet();fixSheets();inl(on);mo.observe(on,{childList:true,subtree:true});}
  else{rot=false;H.classList.remove('gf-rot');mo.disconnect();while(undo.length)undo.pop()();}}

/* ---- follow the screen ---- */
const typing=()=>{const a=D.activeElement;return a&&/^(INPUT|TEXTAREA)$/.test(a.tagName)&&on.contains(a);};/* the keyboard also changes the height */
function look(){if(!on||typing())return;const up=innerHeight>innerWidth;setRot(up&&!wait);if(rot){if(H.clientWidth!==W||innerHeight!==HH)turn();fixSheets();}}
const so=screen.orientation,canLock=!!(so&&so.lock&&H.requestFullscreen);
async function lock(){const me=++seq;wait=1;const t=setTimeout(()=>{if(me===seq){wait=0;look();}},1500);
  try{if(!D.fullscreenElement){await H.requestFullscreen({navigationUI:'hide'});full=true;}if(me!==seq){if(!on)leave();return;}await so.lock('landscape');}catch(_){}
  if(me!==seq)return;setTimeout(()=>{if(me===seq){clearTimeout(t);wait=0;look();}},350);}
function leave(){try{so&&so.unlock&&so.unlock();}catch(_){}if(full&&D.fullscreenElement)D.exitFullscreen().catch(()=>{});full=false;}
let timer=0;
function sync(){const n=els.find(e=>!e.hidden)||null;if(n===on)return;const was=on;if(was){setRot(false);was.classList.remove('gf-cur');}
  on=n;if(n){n.classList.add('gf-cur');H.classList.add('gf-on');if(vp)vp.content=VP0+', viewport-fit=cover';if(!was&&canLock)lock();look();clearInterval(timer);timer=setInterval(look,400);}
  else{seq++;wait=0;clearInterval(timer);H.classList.remove('gf-on');if(vp)vp.content=VP0;leave();}}
const ob=new MutationObserver(sync);els.forEach(e=>ob.observe(e,{attributes:true,attributeFilter:['hidden']}));
addEventListener('resize',look);addEventListener('orientationchange',()=>setTimeout(look,60));D.addEventListener('fullscreenchange',()=>{if(!D.fullscreenElement)full=false;look();});
sync();
window.NexusFit={get rot(){return rot;},look};
})();
