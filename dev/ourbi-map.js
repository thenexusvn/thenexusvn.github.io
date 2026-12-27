/* Ourbi milestones (27 Dec 2026): one long road drawn as a picture. The pet walks up it from the egg (bottom) to Star hill at 200 (top) and every stop has its text.
   window.OurbiMap.open(o) puts the map over the house. o: {box, L, esc, sfx, name, miles, a: age with a fraction, from: age the pet stood at last time, pet: options for Ourbi3D.portrait, left: points to the next age, onSeen(age), onGrow(), onClose()}
   returns {close}. The picture is one SVG made for the width of the screen; labels are HTML on top. */
window.OurbiMap=(function(){
/* locked stops are dark shapes; pictures that fill their whole square need another icon for that */
const DARK={'🏙️':'🏢','🎆':'🧨','🌠':'⭐','🏖️':'⛱️'};
/* big faint shapes of the looks still to come: [age, stop it stands beside] */
const LOOKS=[[10,1],[25,3],[50,7],[80,9],[150,15]];
const GAP=172,PADB=330,PADT=250,lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v;
function open(o){
  const {box,L,esc,sfx,miles}=o,n=miles.length-1,W=Math.max(320,box.clientWidth),H=PADB+PADT+GAP*n,cx=W/2,off=Math.min(W*.27,210);
  const P=miles.map((m,i)=>({x:cx+(i%2?1:-1)*off*(i===0||i===n?.35:1),y:H-PADB-i*GAP}));
  /* a point on the road: s = stop number with a fraction */
  const at=s=>{s=clamp(s,0,n);const i=Math.min(n-1,Math.floor(s)),t=s-i,a=P[i],b=P[i+1],k=GAP*.62,q=1-t,c=[q*q*q,3*q*q*t,3*q*t*t,t*t*t];return{x:c[0]*a.x+c[1]*a.x+c[2]*b.x+c[3]*b.x,y:c[0]*a.y+c[1]*(a.y-k)+c[2]*(b.y+k)+c[3]*b.y,dx:b.x-a.x};};
  const road='M'+cx+' '+H+' C'+cx+' '+(H-120)+' '+P[0].x+' '+(P[0].y+140)+' '+P[0].x+' '+P[0].y+P.slice(1).map((p,i)=>` C${P[i].x} ${P[i].y-GAP*.62} ${p.x} ${p.y+GAP*.62} ${p.x} ${p.y}`).join('');
  let sd=7;const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;},Y=s=>H-PADB-s*GAP;
  /* ---- pieces ---- */
  const hill=(s,c1,c2,am=34,id,ext=2.6)=>{const y=Y(s),ph=R()*6,pts=[];for(let x=-20;x<=W+40;x+=40)pts.push(x+' '+(y+Math.sin(x/W*4.2+ph)*am+Math.sin(x/W*9+ph*2)*am*.25).toFixed(1));defs.push(`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".55" stop-color="${c2}"/></linearGradient>`);return`<path d="M${pts.join(' L')} L${W+40} ${y+GAP*ext} L-20 ${y+GAP*ext}Z" fill="url(#${id})"/><path d="M${pts.join(' L')}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="4"/>`;};
  const tree=(x,y,k,c1='#2f9a63',c2='#1f7a55',tr='#c56a34')=>`<g transform="translate(${x} ${y}) scale(${k})"><path d="M-5 0Q-2 -30 -26 -52M4 0Q0 -30 26 -56M0 -20Q2 -40 2 -60" stroke="${tr}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-58 -52Q-56 -76 -30 -76Q-18 -98 8 -92Q34 -96 42 -76Q66 -72 62 -52Q30 -44 0 -48Q-32 -44 -58 -52Z" fill="${c2}"/><path d="M-50 -58Q-46 -76 -26 -76Q-14 -94 8 -88Q30 -92 38 -76Q56 -72 54 -60Q28 -66 0 -62Q-28 -58 -50 -58Z" fill="${c1}"/></g>`;
  const pine=(x,y,k,c)=>`<g transform="translate(${x} ${y}) scale(${k})"><rect x="-4" y="-10" width="8" height="14" fill="#4a3560"/><path d="M0 -86L26 -44H14L34 -8H-34L-14 -44H-26Z" fill="${c}"/><path d="M0 -86L26 -44H14L34 -8H8Z" fill="#000" opacity=".14"/></g>`;
  const cloud=(x,y,k,op=1,c='#fff')=>`<path transform="translate(${x} ${y}) scale(${k})" d="M-70 20Q-92 20 -88 0Q-84 -18 -62 -16Q-58 -44 -26 -42Q-6 -66 22 -48Q48 -54 54 -26Q84 -28 86 0Q86 20 64 20Z" fill="${c}" opacity="${op}"/>`;
  const flower=(x,y,c)=>`<g transform="translate(${x} ${y})"><path d="M0 0V12" stroke="#3f8f4a" stroke-width="2.5"/>${[0,1,2,3,4].map(i=>`<circle cx="${(Math.cos(i*1.257)*4.6).toFixed(1)}" cy="${(Math.sin(i*1.257)*4.6).toFixed(1)}" r="3.6" fill="${c}"/>`).join('')}<circle r="3" fill="#ffd84d"/></g>`;
  const grass=(x,y,c)=>`<path d="M${x-7} ${y}q-1 -8 -5 -12M${x} ${y}q0 -10 1 -15M${x+7} ${y}q1 -8 5 -11" stroke="${c}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  /* keep things off the road and the labels: only near the edges, or beside the far side of a stop */
  const edge=()=>R()<.5?R()*W*.13:W-R()*W*.13;
  const defs=[],G=[];
  /* ---- sky from top to bottom ---- */
  const S=s=>((Y(s)/H)*100).toFixed(2)+'%';
  defs.push(`<linearGradient id="omS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070a2c"/><stop offset="${S(15.5)}" stop-color="#1e2468"/><stop offset="${S(12.4)}" stop-color="#6a4aa0"/><stop offset="${S(11)}" stop-color="#ff9f8a"/><stop offset="${S(9.8)}" stop-color="#ffd9a0"/><stop offset="${S(8.4)}" stop-color="#bfeaff"/><stop offset="${S(5.4)}" stop-color="#58bff2"/><stop offset="1" stop-color="#8ee0ff"/></linearGradient><linearGradient id="omR" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e8a25a"/><stop offset=".5" stop-color="#f3bd78"/><stop offset="1" stop-color="#e39a52"/></linearGradient><radialGradient id="omG"><stop offset="0" stop-color="#fff6cf"/><stop offset=".25" stop-color="#ffe9a0" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9a0" stop-opacity="0"/></radialGradient>`);
  G.push(`<rect width="${W}" height="${H}" fill="url(#omS)"/>`);
  for(let i=0;i<150;i++){const y=R()*(Y(12)),r=.8+R()*1.9;G.push(`<circle cx="${(R()*W).toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#fff" opacity="${(.35+R()*.6).toFixed(2)}"${i%5===0?' class="tw"':''}/>`);}
  G.push(`<circle cx="${cx}" cy="${Y(n)-118}" r="120" fill="url(#omG)"/><path class="tw" transform="translate(${cx} ${Y(n)-118})" d="M0 -34L9 -10L34 -8L14 7L21 32L0 18L-21 32L-14 7L-34 -8L-9 -10Z" fill="#fff3c0"/>`);
  /* night hills 12 to 20 */
  const NC=[['#4a5fc0','#2f3f94'],['#3f8f8a','#256a72'],['#5b55b8','#3b3a90'],['#378a78','#1f6468']];
  for(let s=19.7,i=0;s>12.6;s-=1.12,i++){G.push(hill(s,NC[i%4][0],NC[i%4][1],26,'omN'+i,Math.min(2.6,s-12.1)));for(let k=0;k<3;k++)G.push(pine(edge(),Y(s)+44+R()*50,.5+R()*.45,['#2b4f8a','#1f6a68','#4a3f98'][k]));for(let k=0;k<5;k++)G.push(`<circle class="ff" cx="${(R()*W).toFixed(0)}" cy="${(Y(s)+30+R()*110).toFixed(0)}" r="2.6" fill="#ffe58a"/>`);}
  /* the hills float on a bank of clouds, below it the evening sky and the cloud land */
  const bank=(y,c,op,h)=>{let d='';for(let x=-50;x<W+80;x+=92+R()*22)d+=`<ellipse cx="${x.toFixed(0)}" cy="${(y+R()*14).toFixed(0)}" rx="${(76+R()*24).toFixed(0)}" ry="${(36+R()*16).toFixed(0)}"/><ellipse cx="${(x+40).toFixed(0)}" cy="${(y+h+R()*12).toFixed(0)}" rx="${(70+R()*24).toFixed(0)}" ry="${(24+R()*14).toFixed(0)}"/>`;return`<g fill="${c}" opacity="${op}">${d}<rect y="${y}" width="${W}" height="${h}"/></g>`;};
  G.push(bank(Y(12.45),'#8f6fc0',1,GAP*.5),bank(Y(12.2),'#d793b4',1,GAP*.24));
  G.push(`<circle cx="${W*.8}" cy="${Y(10.7)}" r="150" fill="url(#omG)"/><circle cx="${W*.8}" cy="${Y(10.7)}" r="46" fill="#fff0c0"/>`);
  for(let i=0;i<12;i++)G.push(cloud(R()*W,Y(11.6-i*.5)+R()*20,.45+R()*.5,.55+R()*.3,i<5?'#ffe3d6':'#ffffff'));
  for(let s=10.7,i=0;s>5.8;s-=.62,i++){const c=i<2?['#ffd3c4','#ffe9dc']:['#e3f3ff','#ffffff'];let d='';const y=Y(s)+66;for(let x=-60;x<W+80;x+=104+R()*24)d+=`<ellipse cx="${x.toFixed(0)}" cy="${(y+R()*16).toFixed(0)}" rx="${(80+R()*26).toFixed(0)}" ry="${(38+R()*18).toFixed(0)}"/>`;G.push(`<g fill="${c[i%2]}" opacity=".94">${d}<rect y="${y+8}" width="${W}" height="${GAP*.9}" opacity="${i%2?.9:.8}"/></g>`);}
  G.push(`<g fill="none" stroke-width="10" opacity=".75">${['#ff7f7f','#ffb35c','#ffe07a','#8fdc8f','#7fc4ff','#b79bff'].map((c,i)=>`<path stroke="${c}" d="M${W*.04} ${Y(6.9)}A${W*.46-i*10} ${190-i*10} 0 0 1 ${W*.96} ${Y(6.9)}"/>`).join('')}</g>`);
  /* far blue hills, the beach at 5, green hills below */
  for(let i=0;i<6;i++)G.push(cloud((i+.4)*W/6,Y(6.05)+(i%2)*26,.95+R()*.5));
  G.push(hill(5.75,'#a9cbea','#8db7dd',22,'omF0'),hill(5.5,'#7fc3a6','#5fae93',26,'omF1'));
  const GC=[['#a7dc4e','#6fbf45'],['#5cc06a','#36975a'],['#c0e354','#84c948'],['#6fcb6a','#3f9f5c']];
  for(let s=5.2,i=0;s>-2.2;s-=.86,i++){G.push(hill(s,GC[i%4][0],GC[i%4][1],30,'omM'+i));
    if(i===0)G.push(`<path d="M0 ${Y(4.9)}Q${W*.3} ${Y(4.95)} ${W*.36} ${Y(4.62)}Q${W*.3} ${Y(4.3)} 0 ${Y(4.36)}Z" fill="#fff" opacity=".8"/><path d="M0 ${Y(4.85)}Q${W*.27} ${Y(4.9)} ${W*.325} ${Y(4.62)}Q${W*.27} ${Y(4.36)} 0 ${Y(4.42)}Z" fill="#49bdea"/><path d="M${W*.05} ${Y(4.68)}h${W*.12}M${W*.1} ${Y(4.56)}h${W*.1}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`);
    for(let k=0;k<2;k++)G.push(tree(edge(),Y(s)+60+R()*60,.62+R()*.42,k?'#8fc63f':'#35a06b',k?'#5d9e35':'#227e58'));for(let k=0;k<5;k++)G.push(grass((R()*W).toFixed(0)*1,Y(s)+50+R()*100,'#2f8a4a'));for(let k=0;k<5;k++)G.push(flower((R()*W).toFixed(0),(Y(s)+45+R()*100).toFixed(0),['#ff8fb5','#ffffff','#c99bff'][k%3]));}
  /* the road, its foot marks and the nest it starts from */
  G.push(`<path d="${road}" fill="none" stroke="#7a4526" stroke-opacity=".45" stroke-width="50" stroke-linecap="round" transform="translate(0 7)"/><path d="${road}" fill="none" stroke="#c47a3c" stroke-width="46" stroke-linecap="round"/><path d="${road}" fill="none" stroke="url(#omR)" stroke-width="37" stroke-linecap="round"/>`);
  const dots=[];for(let i=0;i<n*8;i++){const s=(i+.5)/8,p=at(s);dots.push(s);G.push(`<ellipse class="dt" cx="${(p.x+(i%2?5:-5)).toFixed(1)}" cy="${p.y.toFixed(1)}" rx="4.6" ry="3.4"/>`);}
  {const p=P[0];G.push(`<g transform="translate(${p.x} ${p.y+14})"><path d="M-74 10Q-60 -22 -36 -14L-20 -26L0 -12L18 -28L38 -13Q62 -20 74 10Q40 26 0 26Q-40 26 -74 10Z" fill="#b8683a"/><path d="M-74 10Q-40 26 0 26Q40 26 74 10Q40 14 0 14Q-40 14 -74 10Z" fill="#7a4022"/><path d="M-34 -8Q-36 -34 -24 -44L-14 -34L-4 -48L8 -35L20 -46Q35 -34 33 -8Q0 4 -34 -8Z" fill="#fffdf4"/><circle cx="-18" cy="-18" r="7" fill="#8fe3c4"/><circle cx="8" cy="-14" r="9" fill="#8fe3c4"/><circle cx="22" cy="-29" r="5" fill="#8fe3c4"/></g>`);}
  /* ---- page ---- */
  const e=document.createElement('div');e.className='ob-mp';e.setAttribute('role','dialog');e.setAttribute('aria-label',L('Cột mốc','Milestones'));
  const a=clamp(o.a,0,miles[n][0]),ai=Math.floor(a+1e-6),lw=Math.min(230,W-off-cx+(W<560?28:-10)+(W<560?off:0));let cur=clamp(o.from,0,a),busy=false,raf=0,dead=false;
  e.innerHTML=`<div class="ob-mw"><div class="ob-mi" style="height:${H}px"><svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>${defs.join('')}</defs>${G.join('')}</svg>${LOOKS.map((l,i)=>{const p=P[l[1]],r=p.x>cx,w=[120,140,160,180,190][i];return`<img class="ob-mh" alt="" draggable="false" style="width:${w}px;top:${p.y-w*.75}px;${r?'left':'right'}:${W<560?-16:Math.max(0,cx-off-190)}px">`;}).join('')}${miles.map((m,i)=>{const p=P[i],r=p.x>cx,w=W<560?Math.min(196,W-(r?W-p.x:p.x)-64):lw,t=L(m[2],m[3]);return`<div class="ob-ms1" data-i="${i}" style="left:${p.x}px;top:${p.y}px"><i>${m[1]}</i><u></u></div><div class="ob-ml ${r?'l':''}" data-i="${i}" style="top:${p.y}px;width:${w}px;${r?`right:${W-p.x+50}px`:`left:${p.x+50}px`}"><b>${m[0]?L(m[0]+' tuổi','Age '+m[0]):L('Quả trứng','The egg')}</b><span>${esc(t)}</span></div>`;}).join('')}<div class="ob-mc1"><img alt="" draggable="false"></div></div></div>
  <div class="ob-mt"><button type="button" class="ob-ib" data-m="x" aria-label="${L('Đóng','Close')}">✕</button><div><b>${L('Con đường của ','The road of ')}${esc(o.name)}</b><small>${L(ai+' tuổi','Age '+ai)}</small></div></div><div class="ob-mj" hidden></div><div class="ob-mf1"><button type="button" class="ob-go" data-m="go"></button><div class="ob-mg"><i></i><div><b></b><span class="num"></span></div><i></i></div></div>`;
  box.appendChild(e);const q=s=>e.querySelector(s),sc=q('.ob-mw'),ch=q('.ob-mc1'),im=q('.ob-mc1 img'),de=[...e.querySelectorAll('.dt')],stops=[...e.querySelectorAll('.ob-ms1')],labs=[...e.querySelectorAll('.ob-ml')];
  let pics=[];try{pics=window.Ourbi3D.portrait(o.pet,[.0,.62,-.62],LOOKS.map(l=>l[0]));}catch(x){console.warn('ourbi portrait',x);}if(pics[0])im.src=pics[0];else im.remove();e.querySelectorAll('.ob-mh').forEach((g,i)=>{if(pics[3+i]&&LOOKS[i][0]>a)g.src=pics[3+i];else g.remove();});
  const k0=clamp(.62+a/200*.5,.62,1.1);ch.style.setProperty('--k',k0);
  let side=0;const face=d=>{if(d!==side&&pics.length){side=d;im.src=pics[d];}};
  const see=(y,sm)=>sc.scrollTo({top:y-sc.clientHeight*.52,behavior:sm?'smooth':'auto'});
  function draw(){const p=at(cur/10);ch.style.transform=`translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;de.forEach((d,i)=>d.classList.toggle('on',dots[i]<cur/10));stops.forEach((s,i)=>{const ok=cur+1e-6>=miles[i][0];if(s.classList.contains('ok')!==ok){s.classList.toggle('ok',ok);labs[i].classList.toggle('ok',ok);}});
    stops.forEach((s,i)=>{const t=cur+1e-6>=miles[i][0]?miles[i][1]:DARK[miles[i][1]]||miles[i][1],k=s.firstChild;if(k.textContent!==t)k.textContent=t;});
    const near=miles.findIndex(m=>m[0]>cur),d=near<0?n:near,lo=near<0?miles[n][0]-10:miles[d-1][0],v=clamp((cur-lo)/10,0,1);q('.ob-mg i').textContent=miles[near<0?n:d-1][1];q('.ob-mg i:last-child').textContent=near<0?'⭐':miles[d][1];q('.ob-mg b').style.width=v*100+'%';q('.ob-mg span').textContent=near<0?L('Đã tới nơi!','You made it!'):Math.floor(cur-lo+1e-6)+'/10 '+L('tuổi','years');}
  function btn(){const b=q('.ob-go'),w=a-cur>.05;b.disabled=busy;b.dataset.m=w?'go':'grow';b.textContent=busy?L('Đang đi...','Walking...'):w?L('ĐI TIẾP','KEEP GOING'):a>=miles[n][0]?L('ĐÃ TỚI ĐỒI SAO','STAR HILL REACHED'):L('CHO BÉ LỚN THÊM','HELP IT GROW');}
  let jt=0;function sign(m,ms){const j=q('.ob-mj');j.innerHTML=`<i>${m[1]}</i><b>${m[0]?L(m[0]+' tuổi','Age '+m[0]):''}</b><span>${esc(L(m[2],m[3]))}</span>`;j.hidden=false;j.style.animation='none';void j.offsetWidth;j.style.animation='';clearTimeout(jt);jt=setTimeout(()=>{j.hidden=true;},ms);}
  function pop(i){const s=stops[i];s.classList.remove('pop');void s.offsetWidth;s.classList.add('pop');sfx('win');}
  /* walk to today's age: about a second per stop, a short rest with the text at each new one */
  function walk(){if(busy||a-cur<=.05)return;busy=true;btn();const st=cur,v=Math.max(9,(a-st)/12);let last=performance.now(),hold=0,step=0;ch.classList.add('go');see(at(cur/10).y,false);
    const f=t=>{if(dead)return;raf=requestAnimationFrame(f);const dt=clamp((t-last)/1000,0,.05);last=t;if(hold>0){hold-=dt;ch.classList.toggle('go',hold<=0);return;}
      const nx=miles.findIndex(m=>m[0]>cur+1e-6),lim=nx<0?a:Math.min(a,miles[nx][0]);cur=Math.min(lim,cur+v*dt);const p=at(cur/10);face(Math.abs(p.dx)<20?0:p.dx>0?1:2);draw();sc.scrollTop+=(p.y-sc.clientHeight*.52-sc.scrollTop)*Math.min(1,dt*6);
      step+=dt;if(step>.24){step=0;sfx('step');}
      if(nx>=0&&cur>=miles[nx][0]-1e-6){pop(nx);sign(miles[nx],v>14?900:1900);hold=v>14?.25:1.3;ch.classList.remove('go');face(0);}
      if(cur>=a-1e-6&&hold<=0||a-cur<1e-6){cancelAnimationFrame(raf);cur=a;busy=false;face(0);ch.classList.remove('go');draw();btn();if(o.onSeen)o.onSeen(ai);}};raf=requestAnimationFrame(f);}
  function close(){if(dead)return;dead=true;cancelAnimationFrame(raf);clearTimeout(jt);clearTimeout(st0);e.remove();if(o.onClose)o.onClose();}
  e.addEventListener('click',x=>{x.stopPropagation();const b=x.target.closest('[data-m]');if(b){const m=b.dataset.m;if(m==='x'){sfx('tap');close();}else if(m==='go')walk();else{close();if(o.onGrow)o.onGrow();}return;}const s=x.target.closest('.ob-ms1,.ob-ml');if(s&&!busy){const i=+s.dataset.i;sfx('pop');stops[i].classList.remove('pop');void stops[i].offsetWidth;stops[i].classList.add('pop');sign(miles[i],2600);}});
  draw();btn();see(at(cur/10).y,false);const st0=setTimeout(walk,700);
  return{close,get el(){return e;},get cur(){return cur;},get busy(){return busy;}};}
return{open};})();
