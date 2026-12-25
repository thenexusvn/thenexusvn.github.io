/* Nexus as an app on the phone: service worker, "Install Nexus" button + step-by-step guide (iPhone / Android / computer),
   a small banner on phones, and the start-up splash shown when opened from the home-screen icon. */
(function(){
const EN=()=>{try{return (window.NexusI18n&&window.NexusI18n.lang==='en')||localStorage.getItem('nexus-lang')==='en';}catch(_){return false;}};
const L=(v,e)=>EN()?e:v;
const ua=navigator.userAgent||'';
const STANDALONE=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
const IOS=/iPad|iPhone|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
const ANDROID=/Android/i.test(ua);
const INAPP=/FBAN|FBAV|FB_IAB|FBIOS|Instagram|Zalo|TikTok|musical_ly|BytedanceWebview|Line\/|Messenger|Snapchat/i.test(ua);
const IOS_NOT_SAFARI=IOS&&/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(ua);
const PHONE=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<820;
let bip=window.__nexusBIP||null;
const HIDE_KEY='nexus-pwa-hide';

/* ---- service worker (makes it installable and faster the second time) ---- */
if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).catch(()=>{});if(window.caches)caches.keys().then(ks=>ks.forEach(k=>k.startsWith('nexus-')&&caches.delete(k))).catch(()=>{});}

/* ---- splash (only drawn when opened as the app) ---- */
(function(){const s=document.getElementById('appSplash');if(!s)return;const t0=window.__nexusT0||Date.now();
  const go=()=>{const wait=Math.max(0,700-(Date.now()-t0));setTimeout(()=>{s.classList.add('out');setTimeout(()=>s.remove(),500);},wait);};
  if(document.readyState==='complete')go();else addEventListener('load',go);setTimeout(()=>{if(s.isConnected){s.classList.add('out');setTimeout(()=>s.remove(),500);}},5000);})();

/* ---- styles ---- */
const css=`
.pwa-m{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.66);display:grid;place-items:center;padding:16px;animation:pwaIn .2s ease-out}
.pwa-m .box{width:min(460px,100%);max-height:92vh;overflow:auto;background:var(--raise,#16171d);border:1px solid var(--line,rgba(255,255,255,.09));border-radius:20px;padding:22px;display:grid;gap:14px;box-shadow:0 24px 70px rgba(0,0,0,.6)}
.pwa-hd{display:flex;gap:14px;align-items:center}.pwa-hd img{width:56px;height:56px;border-radius:14px;flex:none}
.pwa-hd h3{font:700 20px/1.2 var(--display,system-ui);margin:0}.pwa-hd p{margin:3px 0 0;color:var(--mfg,#9b9ea6);font-size:13px;line-height:1.45}
.pwa-x{margin-left:auto;align-self:flex-start;background:none;border:0;color:var(--mfg,#9b9ea6);font-size:24px;line-height:1;cursor:pointer;padding:2px 6px}
.pwa-go{width:100%;height:46px;font-size:15px}
.pwa-tabs{display:flex;gap:6px;background:var(--muted,#191a1f);padding:4px;border-radius:12px}
.pwa-tabs button{flex:1;height:34px;border:0;border-radius:9px;background:none;color:var(--mfg,#9b9ea6);font:600 13px var(--body,system-ui);cursor:pointer}
.pwa-tabs button.on{background:var(--hover,#1f2129);color:var(--fg,#f4f5f9)}
.pwa-steps{list-style:none;margin:0;padding:0;display:grid;gap:10px;counter-reset:s}
.pwa-steps li{display:flex;gap:12px;align-items:flex-start;font-size:14px;line-height:1.5;counter-increment:s}
.pwa-steps li:before{content:counter(s);flex:none;width:26px;height:26px;border-radius:50%;background:var(--lime-soft,rgba(193,243,84,.12));color:var(--lime,#c1f354);display:grid;place-items:center;font:700 13px var(--body,system-ui);margin-top:-1px}
.pwa-steps b{color:var(--fg,#f4f5f9)}
.pwa-k{display:inline-flex;align-items:center;gap:4px;padding:1px 7px;border-radius:7px;background:var(--muted,#191a1f);border:1px solid var(--line,rgba(255,255,255,.09));font-weight:600;white-space:nowrap;vertical-align:middle}
.pwa-k svg{width:15px;height:15px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.pwa-warn{background:var(--hot-soft,rgba(251,87,93,.14));border:1px solid rgba(251,87,93,.35);border-radius:12px;padding:12px;font-size:13px;line-height:1.5;display:grid;gap:8px}
.pwa-note{color:var(--dim,#616369);font-size:12px;line-height:1.5;margin:0}
.pwa-ban{position:fixed;left:12px;right:12px;bottom:12px;z-index:44;display:flex;align-items:center;gap:10px;padding:10px 10px 10px 12px;background:var(--raise,#16171d);border:1px solid var(--line,rgba(255,255,255,.09));border-radius:16px;box-shadow:0 14px 40px rgba(0,0,0,.55);animation:pwaUp .3s ease-out;max-width:520px;margin:0 auto}
.pwa-ban img{width:40px;height:40px;border-radius:10px;flex:none}.pwa-ban div{flex:1;min-width:0;font-size:13px;line-height:1.35}.pwa-ban b{display:block;font-size:14px}
.pwa-ban .x{background:none;border:0;color:var(--mfg,#9b9ea6);font-size:22px;padding:4px 6px;cursor:pointer}
@keyframes pwaIn{from{opacity:0}}@keyframes pwaUp{from{transform:translateY(30px);opacity:0}}
@media (prefers-reduced-motion:reduce){.pwa-m,.pwa-ban{animation:none}}
.pwa-standalone [data-pwa-install]{display:none!important}
@media (max-width:420px){.topbar [data-pwa-open] .pwa-t{display:none}.topbar [data-pwa-open]{padding:0 9px}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
if(STANDALONE())document.documentElement.classList.add('pwa-standalone');

const IC={
  share:'<svg viewBox="0 0 24 24"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>',
  plus:'<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
  dots:'<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/></svg>',
  hdots:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>',
  inst:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 8v6M9 11l3 3 3-3M8 21h8"/></svg>'
};
const K=(t,ic)=>'<span class="pwa-k">'+(ic?IC[ic]:'')+t+'</span>';

function steps(os){
  if(os==='ios')return IOS_NOT_SAFARI?[
    L('Bấm nút '+K('Chia sẻ','share')+' trên thanh địa chỉ (hoặc mở trang bằng <b>Safari</b> cho chắc).','Tap '+K('Share','share')+' in the address bar (or open the page in <b>Safari</b> to be safe).'),
    L('Kéo xuống, chọn '+K('Thêm vào MH chính','plus')+'.','Scroll down and pick '+K('Add to Home Screen','plus')+'.'),
    L('Bấm <b>Thêm</b>. Icon Nexus hiện ngoài màn hình chính.','Tap <b>Add</b>. The Nexus icon appears on your home screen.')
  ]:[
    L('Mở <b>thenexusvn.github.io</b> bằng <b>Safari</b>.','Open <b>thenexusvn.github.io</b> in <b>Safari</b>.'),
    L('Bấm nút '+K('Chia sẻ','share')+' ở thanh dưới cùng. Nếu không thấy, bấm '+K('','hdots')+' trước rồi chọn <b>Chia sẻ</b>.','Tap '+K('Share','share')+' in the bottom bar. If you don\'t see it, tap '+K('','hdots')+' first, then <b>Share</b>.'),
    L('Kéo xuống, chọn '+K('Thêm vào MH chính','plus')+'.','Scroll down and pick '+K('Add to Home Screen','plus')+'.'),
    L('Bấm <b>Thêm</b>. Icon Nexus hiện ngoài màn hình chính, bấm vào là mở như app.','Tap <b>Add</b>. The Nexus icon appears on your home screen; tap it to open like an app.')
  ];
  if(os==='android')return[
    L('Mở <b>thenexusvn.github.io</b> bằng <b>Chrome</b>.','Open <b>thenexusvn.github.io</b> in <b>Chrome</b>.'),
    L('Bấm nút '+K('','dots')+' ở góc trên bên phải.','Tap '+K('','dots')+' in the top-right corner.'),
    L('Chọn <b>Thêm vào màn hình chính</b> (hoặc <b>Cài đặt ứng dụng</b>), rồi chọn <b>Cài đặt</b>.','Pick <b>Add to Home screen</b> (or <b>Install app</b>), then <b>Install</b>.'),
    L('Icon Nexus hiện ngoài màn hình chính và trong danh sách ứng dụng.','The Nexus icon appears on your home screen and in your app list.')
  ];
  return[
    L('Mở Nexus bằng <b>Chrome</b> hoặc <b>Edge</b>.','Open Nexus in <b>Chrome</b> or <b>Edge</b>.'),
    L('Bấm biểu tượng '+K('Cài đặt','inst')+' ở cuối thanh địa chỉ (hoặc menu '+K('','dots')+' → <b>Cài đặt Nexus</b>).','Click the '+K('Install','inst')+' icon at the end of the address bar (or menu '+K('','dots')+' → <b>Install Nexus</b>).'),
    L('Bấm <b>Cài đặt</b>. Nexus mở trong cửa sổ riêng như một ứng dụng.','Click <b>Install</b>. Nexus opens in its own window like an app.')
  ];
}

function open(){
  if(document.querySelector('.pwa-m'))return;hideBanner();
  const m=document.createElement('div');m.className='pwa-m';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('data-noi18n','');
  let os=IOS?'ios':ANDROID?'android':'pc';
  const inapp=INAPP?`<div class="pwa-warn"><span>${L('Bạn đang mở Nexus trong Facebook, Zalo hoặc TikTok nên chưa cài được. Bấm '+K('','hdots')+' hoặc '+K('','dots')+' rồi chọn <b>Mở bằng trình duyệt</b> ('+(IOS?'Safari':'Chrome')+'), sau đó làm theo các bước dưới.','You opened Nexus inside Facebook, Zalo or TikTok, which can\'t install apps. Tap '+K('','hdots')+' or '+K('','dots')+' and pick <b>Open in browser</b> ('+(IOS?'Safari':'Chrome')+'), then follow the steps below.')}</span><button type="button" class="btn btn-ghost btn-sm" data-copy>${L('Sao chép link','Copy link')}</button></div>`:'';
  m.innerHTML=`<div class="box">
    <div class="pwa-hd"><img src="/icons/nexus-192.png?v=20261223logo" alt=""><div><h3>${L('Cài Nexus lên điện thoại','Install Nexus on your phone')}</h3><p>${L('Có icon ngoài màn hình chính, mở toàn màn hình như app thật. Không cần App Store hay CH Play, không tốn dung lượng.','Get an icon on your home screen and open full screen like a real app. No App Store or Play Store needed, barely any storage.')}</p></div><button type="button" class="pwa-x" data-x aria-label="${L('Đóng','Close')}">×</button></div>
    ${bip&&!INAPP?`<button type="button" class="btn btn-lime pwa-go" data-go>${L('Cài ngay','Install now')}</button><p class="pwa-note" style="text-align:center">${L('Hoặc làm theo các bước dưới đây','Or follow the steps below')}</p>`:''}
    ${inapp}
    <div class="pwa-tabs" role="tablist"><button type="button" data-os="ios">iPhone · iPad</button><button type="button" data-os="android">Android</button><button type="button" data-os="pc">${L('Máy tính','Computer')}</button></div>
    <ol class="pwa-steps"></ol>
    <p class="pwa-note">${L('Game, tài khoản và dữ liệu vẫn giữ nguyên. Khi Nexus có bản mới, app tự cập nhật.','Your games, account and data stay the same. When Nexus updates, the app updates too.')}</p>
  </div>`;
  const ol=m.querySelector('.pwa-steps');
  const show=o=>{os=o;m.querySelectorAll('[data-os]').forEach(b=>{b.classList.toggle('on',b.dataset.os===o);b.setAttribute('aria-selected',b.dataset.os===o);});ol.innerHTML=steps(o).map(s=>'<li><span>'+s+'</span></li>').join('');};
  show(os);document.body.appendChild(m);
  const close=()=>{m.remove();document.removeEventListener('keydown',esc);};const esc=e=>{if(e.key==='Escape')close();};document.addEventListener('keydown',esc);
  m.addEventListener('click',async e=>{
    if(e.target===m||e.target.closest('[data-x]'))return close();
    const t=e.target.closest('[data-os]');if(t)return show(t.dataset.os);
    if(e.target.closest('[data-copy]')){const u='https://thenexusvn.github.io/';try{await navigator.clipboard.writeText(u);}catch(_){}toast(L('Đã sao chép link · dán vào Safari hoặc Chrome','Link copied · paste it into Safari or Chrome'));return;}
    if(e.target.closest('[data-go]')&&bip){const p=bip;bip=null;try{p.prompt();const r=await p.userChoice;if(r&&r.outcome==='accepted')close();}catch(_){}}
  });
  m.querySelector('[data-x]').focus();
}
function toast(msg){if(window.NexusToast)window.NexusToast(msg);}

/* ---- small banner on phones (once; again after 14 days if closed) ---- */
let banner=null;
function hideBanner(){if(banner){banner.remove();banner=null;}}
function busy(){const h=location.hash.slice(1);return h==='arena'||h==='sign-in'||h==='admin'||document.fullscreenElement||document.documentElement.classList.contains('intro')||document.querySelector('.onb,.upd,.xm-hi,.modal:not([hidden]),.pwa-m')||(document.getElementById("fbPop")&&!document.getElementById("fbPop").hidden);}
function maybeBanner(){
  if(!PHONE||STANDALONE()||banner)return;
  try{const v=+localStorage.getItem(HIDE_KEY)||0;if(Date.now()-v<14*864e5)return;}catch(_){}
  if(busy()){setTimeout(maybeBanner,20000);return;}
  banner=document.createElement('div');banner.className='pwa-ban';banner.setAttribute('data-noi18n','');banner.setAttribute('data-pwa-install','');
  banner.innerHTML=`<img src="/icons/nexus-192.png?v=20261223logo" alt=""><div><b>${L('Cài Nexus lên điện thoại','Install Nexus on your phone')}</b>${L('Mở nhanh từ màn hình chính như app','Open it from your home screen like an app')}</div><button type="button" class="btn btn-lime btn-sm" data-go>${L('Cài','Install')}</button><button type="button" class="x" aria-label="${L('Đóng','Close')}">×</button>`;
  banner.querySelector('[data-go]').onclick=()=>{open();};
  banner.querySelector('.x').onclick=()=>{try{localStorage.setItem(HIDE_KEY,String(Date.now()));}catch(_){}hideBanner();};
  document.body.appendChild(banner);
}
setTimeout(maybeBanner,15000);
addEventListener('hashchange',()=>{if(banner&&busy())hideBanner();});

/* ---- browser install events ---- */
addEventListener('beforeinstallprompt',e=>{e.preventDefault();bip=e;});
addEventListener('appinstalled',()=>{bip=null;hideBanner();document.querySelector('.pwa-m')?.remove();try{localStorage.setItem(HIDE_KEY,String(Date.now()+3650*864e5));}catch(_){}toast(L('Đã cài Nexus. Mở từ màn hình chính nhé!','Nexus is installed. Open it from your home screen!'));});

document.addEventListener('click',e=>{const b=e.target.closest('[data-pwa-open]');if(b){e.preventDefault();open();}});
window.NexusPWA={open,get standalone(){return STANDALONE();},get canPrompt(){return !!bip;},banner:maybeBanner};
})();
