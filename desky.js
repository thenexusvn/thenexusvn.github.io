/* DESKY: 10 small 2D games in one window (canvas 2D, no libraries, works offline once loaded).
   window.Desky.create({root,onExit,onSave}) -> {open,close,setPaused,_dbg}. Save: localStorage 'desky-save' {best:{id:n},plays:{id:n},mute,skin:{id:{a,b}},lb:{uid:{id:n}},sent:{uid:{id:n}},
   gem,own:{'id.a':[n]},day (missions), uid + base + pend (account sync, see GEMS)}.
   Every game is an entry in GAMES: {id,n,s,how,wide,icon(c),make(E)}; make returns {update(dt),draw(c),down,move,up,swipe,key}.
   Coordinates are logical: 400 wide and 560-820 tall (or 720x400 for `wide` games on a landscape screen). */
(function(){
'use strict';
const KEY='desky-save',EN=()=>!!(window.NexusI18n&&window.NexusI18n.lang==='en'),L=(v,e)=>EN()?e:v;
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a),ri=n=>Math.floor(Math.random()*n),pick=a=>a[ri(a.length)];
const font=(s,w)=>`${w||700} ${s}px "Space Grotesk",Inter,system-ui,sans-serif`;
const COL=['#ff5d6c','#ffc53d','#3ddc84','#3fa9ff','#b57bff','#ff8f3d'];

/* drawing helpers and all skin art: desky-art.js */
const A=window.DeskyArt,{rr,box,dot,oval,poly,vgrad,drawBee,drawDino,drawRacer,drawSnake,drawSlab,drawShip}=A;
function text(c,s,x,y,size,f,al,w){c.font=font(size,w);c.textAlign=al||'center';c.textBaseline='middle';c.fillStyle=f;c.fillText(s,x,y);}

/* ---- art shared by the menu pictures and the games (all centred on 0,0) ---- */
function drawCar(c,col,h){const w=38,y=-h/2;box(c,-w/2+3,y+5,w,h,9,'rgba(0,0,0,.25)');
  for(const s of[-1,1]){box(c,s*(w/2-1)-3,y+10,6,14,2,'#15161c');box(c,s*(w/2-1)-3,y+h-24,6,14,2,'#15161c');}
  box(c,-w/2,y,w,h,10,col);box(c,-w/2+4,y+4,w-8,h-8,8,'rgba(255,255,255,.14)');
  if(h>90){box(c,-w/2+3,y+28,w-6,h-34,4,'#eef1f6');c.fillStyle='rgba(0,0,0,.08)';for(let i=y+40;i<y+h-12;i+=14)c.fillRect(-w/2+3,i,w-6,2);box(c,-w/2+6,y+9,w-12,12,4,'#26303f');}
  else{box(c,-w/2+6,y+18,w-12,14,5,'#26303f');box(c,-w/2+7,y+h-20,w-14,9,4,'#26303f');}
  dot(c,-w/2+7,y+4,3,'#fff6c2');dot(c,w/2-7,y+4,3,'#fff6c2');box(c,-w/2+4,y+h-4,8,3,1,'#ff3048');box(c,w/2-12,y+h-4,8,3,1,'#ff3048');}
function drawMarble(c,k,r){const col=COL[k];dot(c,0,0,r,col);c.save();c.beginPath();c.arc(0,0,r,0,TAU);c.clip();oval(c,0,r*.75,r*1.05,r*.7,'rgba(0,0,0,.18)');
  c.fillStyle='rgba(255,255,255,.4)';/* a different mark per colour, so colour is never the only clue */
  if(k===0)dot(c,0,0,r*.34,c.fillStyle);else if(k===1)poly(c,[0,-r*.45,r*.42,r*.32,-r*.42,r*.32],c.fillStyle);else if(k===2)c.fillRect(-r*.33,-r*.33,r*.66,r*.66);
  else if(k===3)poly(c,[0,-r*.48,r*.4,0,0,r*.48,-r*.4,0],c.fillStyle);else if(k===4){c.fillRect(-r*.12,-r*.45,r*.24,r*.9);c.fillRect(-r*.45,-r*.12,r*.9,r*.24);}else{c.fillRect(-r*.45,-r*.32,r*.9,r*.2);c.fillRect(-r*.45,r*.12,r*.9,r*.2);}
  c.restore();oval(c,-r*.36,-r*.46,r*.3,r*.18,'rgba(255,255,255,.75)',-.6);}
const BUB=[['#ff6b81',18],['#ff9f43',23],['#ffd43b',29],['#8ce052',36],['#2ed3a4',44],['#3cb9ff',53],['#5b7cff',62],['#a06bff',72],['#e85cc7',83],['#ff5d5d',94],['#ffcf33',106]];
function drawBubble(c,k,r,face){const b=BUB[k];dot(c,0,0,r,b[0]);c.save();c.beginPath();c.arc(0,0,r,0,TAU);c.clip();oval(c,0,r*.95,r*1.1,r*.6,'rgba(0,0,0,.13)');c.restore();
  c.lineWidth=Math.max(1.5,r*.05);c.strokeStyle='rgba(255,255,255,.45)';c.beginPath();c.arc(0,0,r-c.lineWidth,0,TAU);c.stroke();
  oval(c,-r*.42,-r*.55,r*.22,r*.12,'rgba(255,255,255,.85)',-.7);const n=String(2<<k);
  text(c,n,0,face?-r*.12:r*.04,r*(n.length>3?.62:n.length>2?.74:n.length>1?.88:1.05),'#fff');
  if(face){dot(c,-r*.24,r*.36,r*.07,'rgba(0,0,0,.6)');dot(c,r*.24,r*.36,r*.07,'rgba(0,0,0,.6)');c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=r*.05;c.beginPath();c.arc(0,r*.4,r*.13,.3,Math.PI-.3);c.stroke();}}
function drawFruit(c,k,r){if(k===1){for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.5:r*1.15;c[i?'lineTo':(c.beginPath(),'moveTo')](Math.cos(a)*q,Math.sin(a)*q);}c.closePath();c.fillStyle='#ffd43b';c.fill();return;}
  dot(c,0,1,r,'#ff4d5e');oval(c,-r*.35,-r*.3,r*.25,r*.15,'rgba(255,255,255,.7)',-.6);c.strokeStyle='#6b4423';c.lineWidth=2;c.beginPath();c.moveTo(0,-r+2);c.lineTo(2,-r-4);c.stroke();oval(c,6,-r-2,5,2.6,'#4cd97b',-.4);}
function drawRock(c,r,seed){c.beginPath();for(let i=0;i<9;i++){const a=i/9*TAU,q=r*(.82+.2*Math.abs(Math.sin(seed*7+i*2.3)));c.lineTo(Math.cos(a)*q,Math.sin(a)*q);}c.closePath();c.fillStyle='#8d8aa8';c.fill();
  dot(c,-r*.25,-r*.2,r*.22,'#6f6c8b');dot(c,r*.3,r*.2,r*.16,'#6f6c8b');dot(c,-r*.05,r*.42,r*.11,'#6f6c8b');}
function drawUfo(c){oval(c,0,-6,11,11,'#a8f0ff');oval(c,0,2,24,9,'#ff5d9e');for(const x of[-14,0,14])dot(c,x,3,2.6,'#ffe27a');}
const TILE={2:['#e8e4ff','#4a4468'],4:['#cfc6ff','#4a4468'],8:['#9ad7ff','#17405c'],16:['#56b8ff','#fff'],32:['#3ddcb0','#0c3d30'],64:['#35c46b','#fff'],128:['#ffd43b','#5a4300'],256:['#ffab2e','#fff'],512:['#ff7a3d','#fff'],1024:['#ff4d6d','#fff'],2048:['#c13dff','#fff']};
function drawTile(c,v,s){const t=TILE[v]||['#1f1a33','#ffd43b'];box(c,-s/2,-s/2+s*.04,s,s,s*.16,'rgba(0,0,0,.2)');box(c,-s/2,-s/2,s,s,s*.16,t[0]);const n=String(v);text(c,n,0,s*.02,s*(n.length>4?.28:n.length>3?.34:n.length>2?.41:.5),t[1]);}

/* ---- save and sound ---- */
const fresh=()=>({best:{},plays:{},mute:false,skin:{},lb:{},sent:{},gem:0,own:{},day:{d:0}});let save=fresh();
function loadSave(){try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s)save=Object.assign(fresh(),s);}catch(_){}}
function putSave(){try{localStorage.setItem(KEY,JSON.stringify(save));}catch(_){}}
loadSave();
let AC=null;
function unlock(){if(save.mute)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state!=='running')AC.resume();}catch(_){}}
function tone(f,d,type,v,to,at){if(!AC||save.mute||AC.state!=='running')return;const t=AC.currentTime+(at||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);
  g.gain.setValueAtTime(v||.08,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+.02);}
const SFX={tap:()=>tone(520,.07,'sine',.07,680),jump:()=>tone(330,.13,'triangle',.1,640),point:()=>{tone(784,.08,'sine',.07);tone(1046,.12,'sine',.07,0,.07);},pop:n=>tone(420+Math.min(n||0,10)*70,.09,'triangle',.1,880+Math.min(n||0,10)*70),
  merge:n=>{const f=300+(n||0)*55;tone(f,.12,'sine',.12,f*1.6);},drop:()=>tone(240,.09,'sine',.09,150),hit:()=>tone(190,.12,'square',.05,90),shot:()=>tone(900,.05,'square',.012,500),boom:()=>tone(140,.2,'sawtooth',.06,50),
  coin:()=>{tone(988,.06,'square',.03);tone(1319,.12,'square',.03,0,.06);},slide:()=>tone(300,.05,'sine',.05,380),win:()=>[523,659,784,1046].forEach((f,i)=>tone(f,.16,'triangle',.09,0,i*.09)),over:()=>[392,330,262].forEach((f,i)=>tone(f,.2,'triangle',.09,0,i*.13))};

/* ================= THE 10 GAMES ================= */
const GAMES=[];

/* 1. Bee: tap to fly through honeycomb gaps */
GAMES.push({id:'bee',n:['Ong Bay','Buzzy Bee'],s:['Bay qua khe','Fly the gaps'],how:['Chạm để ong bay lên. Lách qua khe giữa các tổ ong.','Tap to fly up. Slip through the gaps in the honeycomb.'],wide:true,
icon(c){c.fillStyle=vgrad(c,0,200,'#5cc8ff','#c9f1ff');c.fillRect(0,0,200,200);dot(c,40,46,16,'#fff');dot(c,60,42,20,'#fff');dot(c,80,48,14,'#fff');A.PIPE.honey(c,128,-12,50,82);A.PIPE.honey(c,128,150,50,70);c.save();c.translate(70,112);c.rotate(-.2);c.scale(2.3,2.3);drawBee(c,.02);c.restore();},
make(E){const W=E.W,H=E.H,G=44,PW=58,bx=W*(W>H?.22:.28);let y=H*.42,v=-300,t=0,T=0,x0=W+60,pipes=[],n=0,lastG=H*.42;
  const w=A.BMAP[E.skin.b],bg=E.layer(W,H,c=>A.wSky(c,w,W,H)),cloud=E.layer(W+200,150,c=>A.wMid(c,w,W+200)),hill=E.layer(W+240,180,c=>A.wFar(c,w,W+240,180)),grass=E.layer(W+40,G,c=>A.bGround(c,w,W+40,G)),comb=E.layer(PW,H,c=>A.PIPE[w.pipe](c,0,0,PW,H));
  const flap=()=>{v=-395;SFX.tap();};
  return{down:flap,key(k,d){if(d&&(k==='up'||k==='a'))flap();},
    update(dt){t+=dt;const sp=Math.min(215,148+n*1.7);T+=sp*dt;v=Math.min(560,v+1300*dt);y+=v*dt;x0-=sp*dt;
      if(x0<W+PW){const gap=Math.max(138,184-n*1.4),m=gap/2+46,c0=clamp(lastG+rand(-165,165),m,H-G-m);lastG=c0;pipes.push({x:x0,a:c0-gap/2,b:c0+gap/2,s:0});x0+=214;}
      for(const p of pipes){p.x-=sp*dt;if(!p.s&&p.x+PW<bx-10){p.s=1;n++;E.add(1);SFX.point();}
        if(bx+12>p.x&&bx-12<p.x+PW&&(y-10<p.a||y+10>p.b))return E.over();}
      while(pipes.length&&pipes[0].x<-PW)pipes.shift();
      if(y<8){y=8;v=0;}if(y>H-G-10)E.over();},
    draw(c){E.put(c,bg,0,0);E.put(c,cloud,-(T*.15%200),H*.12);E.put(c,hill,-(T*.35%240),H-G-180);
      for(const p of pipes){const s=E.S(comb);c.drawImage(comb,0,(H-p.a-6)*s,PW*s,(p.a+6)*s,p.x,-6,PW,p.a+6);const h=H-G-p.b;c.drawImage(comb,0,0,PW*s,h*s,p.x,p.b,PW,h);}
      E.put(c,grass,-(T%20),H-G);c.save();c.translate(bx,y);c.rotate(clamp(v/900,-.45,.9));c.scale(1.05,1.05);drawBee(c,E.state==='over'?0:t,E.skin.a);c.restore();},dbg:{get s(){return{y,v,bx,pipes};}}};}});

/* 2. Dino: jump over things */
GAMES.push({id:'dino',n:['Khủng Long Con','Baby Dino'],s:['Chạy và nhảy','Run and jump'],how:['Chạm để nhảy, giữ lâu để nhảy cao hơn. Chim bay cao thì cứ chạy bên dưới.','Tap to jump, hold to jump higher. Just run under birds that fly high.'],wide:true,
icon(c){c.fillStyle=vgrad(c,0,200,'#ffd6a0','#fff3da');c.fillRect(0,0,200,200);dot(c,152,48,22,'#ff9d5c');c.fillStyle='#e8b777';c.fillRect(0,150,200,50);c.fillStyle='#d39c58';c.fillRect(0,150,200,6);c.save();c.translate(76,126);c.scale(1.9,1.9);drawDino(c,1,true);c.restore();c.save();c.translate(160,152);mush(c,38);c.restore();},
make(E){const W=E.W,H=E.H,gy=Math.round(H*(W>H?.78:.68)),dx=W>H?90:62;let y=0,v=0,air=false,hold=false,buf=0,t=0,T=0,sp=265,obs=[],next=W+120,sc=0,mile=100;
  const w=A.DMAP[E.skin.b],bg=E.layer(W,H,c=>{A.wSky(c,w,W,H,gy);c.fillStyle=w.g[0];c.fillRect(0,gy,W,H-gy);c.fillStyle=w.g[1];c.fillRect(0,gy,W,5);}),mid=w.mid?E.layer(W+200,150,c=>A.wMid(c,w,W+200)):null,far=E.layer(W+240,170,c=>A.wFar(c,w,W+240,170)),gr=E.layer(W+120,H-gy,c=>A.dGround(c,w,W+120,H-gy));
  const jump=()=>{if(!air){v=-830;air=true;SFX.jump();buf=0;}else buf=.12;hold=true;};
  return{down:jump,up(){hold=false;},key(k,d){if(k==='up'||k==='a'){if(d)jump();else hold=false;}},
    update(dt){t+=dt;sp=Math.min(W>H?600:455,sp+dt*5.5);T+=sp*dt;buf-=dt;
      if(air){v+=(v<0&&!hold?4600:2500)*dt;y+=v*dt;if(y>=0){y=0;v=0;air=false;E.puff(dx,gy,'#d8a565',4);if(buf>0)jump(),hold=false;}}
      next-=sp*dt;if(next<W+40){const hard=clamp((sp-265)/190,0,1),r=Math.random();let o;
        if(r<.22&&sc>120)o={k:'bird',x:W+40,w:34,h:22,y:Math.random()<.5?78:26};else if(r<.6)o={k:'mush',x:W+40,h:rand(28,30+16*hard),n:1+ri(hard>.35?3:2)};else o={k:'rock',x:W+40,h:rand(24,30),w:rand(34,44)};
        if(o.k==='mush')o.w=o.n*24;obs.push(o);next=W+40+sp*.62+rand(95,150+120*Math.random());}
      for(const o of obs){o.x-=(o.k==='bird'?sp*1.08:sp)*dt;const b=o.y||0;if(dx+15>o.x+4&&dx-11<o.x+o.w-4&&-y<b+o.h-5&&-y+42>b+3){E.puff(dx+14,gy+y-24,'#fff',10);return E.over();}}
      while(obs.length&&obs[0].x<-90)obs.shift();
      const d=Math.floor(T/14);if(d>sc){sc=d;E.set(d);if(d>=mile){mile+=100;SFX.point();}}},
    draw(c){E.put(c,bg,0,0);if(mid)E.put(c,mid,-(T*.06%200),H*.08);E.put(c,far,-(T*.12%240),gy-170);E.put(c,gr,-(T%120),gy);
      for(const o of obs){c.save();if(o.k==='bird'){c.translate(o.x+o.w/2,gy-o.y-o.h/2);const f=Math.sin(t*14)*11;poly(c,[-5,0,8,0,2,-f*1.4],'#b0487a');oval(c,0,2,15,6,'#e0639b');poly(c,[13,-2,24,2,13,5],'#ffb938');dot(c,9,0,1.8,'#301');}
        else if(o.k==='mush'){for(let i=0;i<o.n;i++){c.save();c.translate(o.x+12+i*24,gy+2);mush(c,o.h-(i%2)*5);c.restore();}}
        else{c.translate(o.x+o.w/2,gy+3);poly(c,[-o.w/2,0,-o.w*.36,-o.h*.75,-o.w*.05,-o.h,o.w*.34,-o.h*.7,o.w/2,0],'#8b7d8f');poly(c,[-o.w*.36,-o.h*.75,-o.w*.05,-o.h,0,-o.h*.45,-o.w*.2,-o.h*.3],'#ab9daf');}c.restore();}
      oval(c,dx,gy+3,20*(1+y/300),4,'rgba(90,50,10,.22)');c.save();c.translate(dx,gy+y+2);drawDino(c,t*19,air,E.state==='over',E.skin.a);c.restore();},dbg:{get s(){return{y,air,sp,obs,dx};}}};}});
function mush(c,h){box(c,-5,-h*.62,10,h*.62,4,'#fff1dc');c.beginPath();c.ellipse(0,-h*.52,13,h*.48,0,Math.PI,TAU);c.closePath();c.fillStyle='#f0485b';c.fill();dot(c,-5,-h*.68,2.6,'#fff');dot(c,4,-h*.8,2.2,'#fff');dot(c,7,-h*.62,1.8,'#fff');}

/* 3. Racer: top-down road */
GAMES.push({id:'race',n:['Đua Xe 2D','Lane Racer'],s:['Lách qua xe','Dodge the traffic'],how:['Kéo ngón tay sang trái, phải để lái. Tránh xe khác, ăn đồng xu.','Drag left and right to steer (or arrow keys). Dodge cars, grab coins.'],
icon(c){c.fillStyle='#4fbf6b';c.fillRect(0,0,200,200);c.fillStyle='#4a4f5e';c.fillRect(34,0,132,200);c.fillStyle='#fff';c.fillRect(38,0,4,200);c.fillRect(158,0,4,200);for(let y=-10;y<200;y+=46)c.fillRect(98,y,5,26);c.save();c.translate(68,130);c.scale(1.35,1.35);drawRacer(c,0);c.restore();c.save();c.translate(132,56);c.scale(1.3,1.3);drawCar(c,'#3fa9ff',68);c.restore();},
make(E){const W=E.W,H=E.H,RX=40,RW=W-80,LW=RW/4,py=H-105;let x=W/2,tx=x,sp=270,T=0,rows=[],coins=[],next=-120,free=1,sc=0,left=0,right=0,tilt=0,bonus=0;
  const bg=E.layer(W,H,c=>A.roadBase(c,E.skin.b,H)),side=E.layer(W,Math.ceil(H/200+1)*200,c=>A.roadTile(c,E.skin.b,Math.ceil(H/200+1)));
  const cols=['#3fa9ff','#ffc53d','#b57bff','#ff8f3d','#e9edf5'],spr=cols.map(k=>E.sprite(50,84,c=>drawCar(c,k,70))),truck=[E.sprite(50,124,c=>drawCar(c,'#2ec7a0',110)),E.sprite(50,124,c=>drawCar(c,'#ff7a59',110))];let t=0;
  return{move(px,py2,m){if(m.touch){if(m.down)tx=clamp(tx+m.dx*1.35,RX+22,RX+RW-22);}else tx=clamp(px,RX+22,RX+RW-22);},key(k,d){if(k==='left')left=d?1:0;if(k==='right')right=d?1:0;},
    update(dt){t+=dt;sp=Math.min(640,sp+dt*6);T+=sp*dt;if(left||right)tx=clamp(tx+(right-left)*430*dt,RX+22,RX+RW-22);const ox=x;x+=clamp((tx-x)*Math.min(1,dt*16),-950*dt,950*dt);tilt=lerp(tilt,clamp((x-ox)/dt/1400,-.28,.28),Math.min(1,dt*12));
      next+=sp*dt;if(next>0){const hard=clamp((sp-270)/300,0,1);free=clamp(free+ri(3)-1,0,3);const block=[0,1,2,3].filter(l=>l!==free).sort(()=>Math.random()-.5).slice(0,1+(Math.random()<.35+hard*.4?1:0)+(Math.random()<hard*.4?1:0));
        rows.push(...block.map(l=>{const tr=Math.random()<.2;return{x:RX+(l+.5)*LW+rand(-6,6),y:-90-(tr?20:0)-rand(0,24),h:tr?110:70,s:tr?pick(truck):pick(spr),p:0,f:free};}));if(Math.random()<.6)for(let i=0;i<3;i++)coins.push({x:RX+(free+.5)*LW,y:-70-i*34});next=-(225+sp*.3);}
      for(const r of rows){r.y+=sp*.82*dt;if(Math.abs(r.x-x)<35&&Math.abs(r.y-py)<(r.h+70)/2-5){E.puff(x,py-20,'#ffc53d',14);E.puff(x,py-10,'#ff5d6c',10);SFX.boom();return E.over();}
        if(!r.p&&r.y>py+20){r.p=1;if(Math.abs(r.x-x)<58){bonus+=5;E.float('+5',(r.x+x)/2,py-10,'#fff');SFX.tap();}}}
      rows=rows.filter(r=>r.y<H+90);
      for(const o of coins){o.y+=sp*.82*dt;if(Math.abs(o.x-x)<30&&Math.abs(o.y-py)<44){o.y=H+99;bonus+=10;E.float('+10',x,py-50,'#ffd43b');SFX.coin();}}coins=coins.filter(o=>o.y<H+20);
      const s=Math.floor(T/40)+bonus;if(s!==sc)E.set(sc=s);},
    draw(c){E.put(c,bg,0,0);E.put(c,side,0,T%200-200);for(const o of coins){dot(c,o.x,o.y,10,'#d99a10');dot(c,o.x,o.y-1,8.5,'#ffd43b');box(c,o.x-2,o.y-6,4,10,1,'#d99a10');}for(const r of rows)E.spr(c,r.s,r.x,r.y);
      c.save();c.translate(x,py);c.rotate(tilt);drawRacer(c,E.skin.a,t);c.restore();text(c,Math.round(sp*.45)+' km/h',W-52,H-20,14,E.skin.b===5?'#4a1f6b':'#fff','right');},dbg:{get s(){return{x,sp,rows,py,LW,RX};},set x(v){tx=v;}}};}});

/* 4. Marble shooter */
GAMES.push({id:'marble',n:['Bắn Bi','Marble Pop'],s:['3 viên cùng màu','Match 3 colours'],how:['Kéo để ngắm, thả tay để bắn. Nối 3 viên cùng màu là nổ. Chạm viên nhỏ bên cạnh để đổi bi.','Drag to aim, release to shoot. Join 3 of a colour to pop them. Tap the small marble to swap.'],
icon(c){c.fillStyle=vgrad(c,0,200,'#2b2257','#51339c');c.fillRect(0,0,200,200);const g=[[0,0,3,3,1],[2,0,3,1],[2,2,4]];g.forEach((r,j)=>r.forEach((k,i)=>{c.save();c.translate(20+i*40+(j%2)*20,20+j*35);drawMarble(c,k,19.5);c.restore();}));c.fillStyle='rgba(255,255,255,.6)';for(let i=0;i<4;i++)dot(c,104+i*9,150-i*16,3.5,c.fillStyle);c.save();c.translate(96,172);drawMarble(c,4,23);c.restore();},
make(E){const W=E.W,H=E.H,R=20,RH=34.6,top=R+6,sx=W/2,sy=H-46,dead=sy-46;let g=[],par=0,kinds=4,cur,nxt,aim=-Math.PI/2,aiming=false,b=null,miss=0,falls=[],push=0,wave=1;
  const bg=E.layer(W,H,c=>{c.fillStyle=vgrad(c,0,H,'#221b47','#4b3192');c.fillRect(0,0,W,H);for(let i=0;i<40;i++)dot(c,(i*97)%W,(i*61)%H,1+(i%3)*.6,'rgba(255,255,255,.14)');c.fillStyle='rgba(0,0,0,.18)';c.fillRect(0,dead+2,W,H-dead);c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=2;c.setLineDash([7,8]);c.beginPath();c.moveTo(0,dead);c.lineTo(W,dead);c.stroke();});
  const spr=COL.map((_,k)=>E.sprite(42,42,c=>drawMarble(c,k,19.5)));
  const odd=r=>(r+par)%2,cols=r=>odd(r)?9:10,cx=(r,k)=>R+k*40+(odd(r)?R:0),cy=r=>top+r*RH,at=(r,k)=>g[r]&&k>=0&&k<cols(r)?g[r][k]:undefined;
  const nb=(r,k)=>{const o=odd(r)?1:0;return[[r,k-1],[r,k+1],[r-1,k-1+o],[r-1,k+o],[r+1,k-1+o],[r+1,k+o]];};
  const newRow=r=>{const a=[];for(let k=0;k<cols(r);k++)a.push(k&&Math.random()<.42?a[k-1]:ri(kinds));return a;};
  const fill=n=>{par=0;g=[];for(let r=0;r<n;r++)g.push(newRow(r));};
  const onBoard=()=>{const s=new Set();g.forEach(r=>r.forEach(v=>{if(v!=null)s.add(v);}));return s.size?[...s]:[0,1,2];};
  fill(H<640?5:6);cur=pick(onBoard());nxt=pick(onBoard());
  const flood=(r,k,same)=>{const q=[[r,k]],seen=new Set([r+'_'+k]),v=at(r,k);for(let i=0;i<q.length;i++)for(const[a,d]of nb(...q[i])){const w=at(a,d),id=a+'_'+d;if(w==null||seen.has(id)||(same&&w!==v))continue;seen.add(id);q.push([a,d]);}return q;};
  const setAim=(x,y)=>{aim=clamp(Math.atan2(Math.min(y,sy-12)-sy,x-sx),-Math.PI+.16,-.16);};
  const shoot=()=>{if(b)return;b={x:sx,y:sy,vx:Math.cos(aim)*960,vy:Math.sin(aim)*960,k:cur};cur=nxt;const p=onBoard();nxt=pick(p);SFX.tap();};
  const swap=()=>{if(b)return;[cur,nxt]=[nxt,cur];SFX.slide();};
  const addRow=()=>{g.unshift(null);par^=1;g[0]=newRow(0);push=RH;};
  function land(){let best=1e9,br=0,bk=0;const r0=Math.round((b.y-top)/RH);for(let r=Math.max(0,r0-1);r<=r0+1;r++)for(let k=0;k<cols(r);k++){if(at(r,k)!=null)continue;if(r&&!nb(r,k).some(([a,d])=>at(a,d)!=null))continue;const d=Math.hypot(cx(r,k)-b.x,cy(r)-b.y);if(d<best){best=d;br=r;bk=k;}}
    while(g.length<=br)g.push([]);g[br][bk]=b.k;b=null;const m=flood(br,bk,true);let gone=0;
    if(m.length>2){m.forEach(([r,k],i)=>{E.puff(cx(r,k),cy(r),COL[g[r][k]],5);g[r][k]=null;});gone=m.length;const ok=new Set();for(let k=0;k<cols(0);k++)if(at(0,k)!=null&&!ok.has('0_'+k))flood(0,k).forEach(([a,d])=>ok.add(a+'_'+d));let f=0;
      g.forEach((row,r)=>row.forEach((v,k)=>{if(v!=null&&!ok.has(r+'_'+k)){falls.push({x:cx(r,k),y:cy(r),vx:rand(-60,60),vy:rand(-120,0),k:v});row[k]=null;f++;}}));
      const pts=gone*10+f*20;E.add(pts);E.float('+'+pts,cx(br,bk),cy(br),'#fff');SFX.pop(gone+f);}
    else{SFX.drop();if(++miss>=Math.max(4,6-Math.floor(wave/2))){miss=0;addRow();}}
    while(g.length&&!g[g.length-1].some(v=>v!=null))g.pop();
    if(!g.length){wave++;kinds=Math.min(6,kinds+1);E.add(200);E.float(L('Sạch bàn! +200','All clear! +200'),W/2,H*.4,'#ffd43b');SFX.win();fill(Math.min(H<640?6:8,5+wave));miss=0;const p=onBoard();cur=pick(p);nxt=pick(p);}
    else{const p=onBoard();if(!p.includes(cur))cur=pick(p);if(!p.includes(nxt))nxt=pick(p);}
    if(cy(g.length-1)+R>dead)E.over();}
  return{down(x,y){if(Math.hypot(x-(sx-70),y-(sy+8))<30){swap();aiming=false;return;}aiming=true;setAim(x,y);},move(x,y,m){if(m.down?aiming:!m.touch)setAim(x,y);},up(x,y){if(aiming&&y<sy+34)shoot();aiming=false;},
    key(k,d){if(!d)return;if(k==='left')aim=clamp(aim-.07,-Math.PI+.16,-.16);if(k==='right')aim=clamp(aim+.07,-Math.PI+.16,-.16);if(k==='up'||k==='a')shoot();if(k==='down')swap();},
    update(dt){push=Math.max(0,push-dt*220);for(const f of falls){f.vy+=1300*dt;f.x+=f.vx*dt;f.y+=f.vy*dt;}falls=falls.filter(f=>f.y<H+30);
      if(b){const n=Math.ceil(960*dt/7);for(let i=0;i<n&&b;i++){b.x+=b.vx*dt/n;b.y+=b.vy*dt/n;if(b.x<R){b.x=2*R-b.x;b.vx*=-1;}if(b.x>W-R){b.x=2*(W-R)-b.x;b.vx*=-1;}if(b.y<=top){land();break;}
        hit:for(let r=0;r<g.length;r++){if(Math.abs(cy(r)-b.y)>38)continue;for(let k=0;k<cols(r);k++)if(at(r,k)!=null&&Math.hypot(cx(r,k)-b.x,cy(r)-b.y)<R*1.72){land();break hit;}}}}},
    draw(c){E.put(c,bg,0,0);
      for(let r=0;r<g.length;r++)for(let k=0;k<cols(r);k++){const v=g[r][k];if(v!=null)E.spr(c,spr[v],cx(r,k),cy(r)-push);}
      if(!b){let x=sx,y=sy,vx=Math.cos(aim)*17,vy=Math.sin(aim)*17;c.fillStyle='rgba(255,255,255,.7)';sight:for(let i=0;i<46;i++){x+=vx;y+=vy;if(x<R){x=2*R-x;vx*=-1;}if(x>W-R){x=2*(W-R)-x;vx*=-1;}if(y<top)break;for(let r=0;r<g.length;r++)if(Math.abs(cy(r)-y)<34)for(let k=0;k<cols(r);k++)if(at(r,k)!=null&&Math.hypot(cx(r,k)-x,cy(r)-y)<33)break sight;if(i>1){c.beginPath();c.arc(x,y,Math.max(1.6,3.6-i*.05),0,TAU);c.fill();}}}
      for(const f of falls)E.spr(c,spr[f.k],f.x,f.y);if(b)E.spr(c,spr[b.k],b.x,b.y);
      dot(c,sx,sy,27,'rgba(255,255,255,.14)');E.spr(c,spr[cur],sx,sy);dot(c,sx-70,sy+8,19,'rgba(255,255,255,.1)');E.spr(c,spr[nxt],sx-70,sy+8,.68);
      const left=Math.max(4,6-Math.floor(wave/2))-miss;for(let i=0;i<left;i++)dot(c,W-20-i*14,sy+8,4,'rgba(255,255,255,.65)');}};}});

/* 5. Drop and merge bubbles: 2+2=4 ... 2048 */
GAMES.push({id:'drop',n:['Thả Bóng','Bubble Drop'],s:['Ghép tới 2048','Merge to 2048'],how:['Kéo để chọn chỗ, thả tay để bóng rơi. Hai bóng cùng số chạm nhau sẽ nhập thành bóng to hơn.','Drag to choose a spot, let go to drop. Two bubbles with the same number merge into a bigger one.'],
icon(c){c.fillStyle=vgrad(c,0,200,'#ffe3f1','#ffd0a8');c.fillRect(0,0,200,200);for(const[x,y,k,r]of[[62,142,6,56],[150,158,4,40],[142,92,2,27],[102,46,0,19]]){c.save();c.translate(x,y);drawBubble(c,k,r,r>25);c.restore();}},
make(E){const W=E.W,H=E.H,X0=16,X1=W-16,Y1=H-26,line=118;let bs=[],acc=0,cur=0,nxt=0,x=W/2,cool=0,warn=0,t=0,left=0,right=0,big=0;const roll=()=>pick([0,0,0,1,1,1,2,2,3]);cur=roll();nxt=roll();
  const bg=E.layer(W,H,c=>{c.fillStyle=vgrad(c,0,H,'#ffe9f4','#ffdcbc');c.fillRect(0,0,W,H);box(c,X0-10,line-8,X1-X0+20,H-line+30,16,'#c98a5a');box(c,X0,line-8,X1-X0,Y1-line+8,6,'#fff7ec');c.strokeStyle='rgba(255,93,108,.5)';c.lineWidth=2;c.setLineDash([8,8]);c.beginPath();c.moveTo(X0,line);c.lineTo(X1,line);c.stroke();});
  const spr=BUB.map((b,k)=>E.sprite(b[1]*2+4,b[1]*2+4,c=>drawBubble(c,k,b[1],k>1)));
  const lim=()=>x=clamp(x,X0+BUB[cur][1]+1,X1-BUB[cur][1]-1);
  const rel=()=>{if(cool>0)return;lim();bs.push({x:x+rand(-.5,.5),y:64,vx:0,vy:60,k:cur,r:BUB[cur][1],a:0,g:1,px:0,py:0,n:0});cur=nxt;nxt=roll();cool=.5;SFX.drop();};
  function step(h){for(const b of bs){b.px=b.x;b.py=b.y;b.vy+=1500*h;b.x+=b.vx*h;b.y+=b.vy*h;b.a+=h;b.n=0;if(b.g<1)b.g=Math.min(1,b.g+h*6);b.r=BUB[b.k][1]*b.g;}
    for(let it=0;it<5;it++){for(let i=0;i<bs.length;i++){const p=bs[i];if(p.dead)continue;for(let j=i+1;j<bs.length;j++){const q=bs[j];if(q.dead)continue;const s=p.r+q.r,dx=q.x-p.x,dy=q.y-p.y;if(dx>s||dx<-s||dy>s||dy<-s)continue;let d2=dx*dx+dy*dy;if(d2>=s*s)continue;const d=Math.sqrt(d2)||.01;
          if(p.k===q.k&&p.g>=1&&q.g>=1){join(p,q);if(p.dead)break;continue;}
          const m=p.r*p.r/(p.r*p.r+q.r*q.r),o=(s-d)/d*.9;p.x-=dx*o*(1-m);p.y-=dy*o*(1-m);q.x+=dx*o*m;q.y+=dy*o*m;p.n=q.n=1;}}
      for(const b of bs){if(b.x<X0+b.r)b.x=X0+b.r;if(b.x>X1-b.r)b.x=X1-b.r;if(b.y>Y1-b.r){b.y=Y1-b.r;b.n=1;}}}
    for(const b of bs){if(b.dead)continue;b.vx=clamp((b.x-b.px)/h,-700,700);b.vy=clamp((b.y-b.py)/h,-150,1100);if(b.n){b.vx*=.985;b.vy*=.985;if(Math.abs(b.vx)<5&&Math.abs(b.vy)<5&&b.g>=1){b.x=lerp(b.x,b.px,.6);b.vx*=.5;}}}
    if(bs.some(b=>b.dead))bs=bs.filter(b=>!b.dead);}
  function join(p,q){const a=p.y>q.y?p:q,o=a===p?q:p;o.dead=true;const mx=(p.x+q.x)/2,my=(p.y+q.y)/2,v=4<<a.k;E.puff(mx,my,BUB[a.k][0],8);E.add(v);E.float('+'+v,mx,my-10,'#7a4a2a');SFX.merge(a.k);
    if(a.k>=BUB.length-1){a.dead=true;E.add(2048);E.float('+2048!',mx,my-40,'#ff5d6c');SFX.win();return;}a.k++;a.g=Math.max(.7,BUB[a.k-1][1]/BUB[a.k][1]);a.r=BUB[a.k][1]*a.g;a.x=mx;a.y=my;a.px=mx-a.vx*.5/120;a.py=my;a.a=.3;if(a.k>big&&a.k>=8){big=a.k;SFX.win();}}
  let touched=false;
  return{down(px){x=px;touched=true;lim();},move(px,y,m){if(m.down?touched:!m.touch){x=px;lim();}},up(){if(touched)rel();touched=false;},key(k,d){if(k==='left')left=d?1:0;if(k==='right')right=d?1:0;if(d&&(k==='a'||k==='down'))rel();},
    update(dt){t+=dt;cool-=dt;if(left||right){x+=(right-left)*300*dt;lim();}acc+=dt;let n=0;while(acc>=1/120&&n++<8){step(1/120);acc-=1/120;}if(n>8)acc=0;
      let hi=false;for(const b of bs)if(b.a>1.1&&b.y-b.r<line-2&&Math.abs(b.vy)<120)hi=true;warn=hi?warn+dt:Math.max(0,warn-dt*2);if(warn>1.6)E.over();},
    draw(c){E.put(c,bg,0,0);if(warn>0){c.globalAlpha=.25+.25*Math.sin(t*14);c.fillStyle='#ff5d6c';c.fillRect(X0,line-3,X1-X0,6);c.globalAlpha=1;}
      if(E.state!=='over'){c.fillStyle='rgba(122,74,42,.18)';c.fillRect(x-1,70,2,Y1-70);c.globalAlpha=cool>0?.45:1;E.spr(c,spr[cur],x,64);c.globalAlpha=1;}
      for(const b of bs)E.spr(c,spr[b.k],b.x,b.y,b.g);
      text(c,L('Tiếp','Next'),W-20,20,13,'#a8683d','right');E.spr(c,spr[nxt],W-32,46,Math.min(1,17/BUB[nxt][1]));},dbg:{get bs(){return bs;}}};}});

/* 6. Snake */
GAMES.push({id:'snake',n:['Rắn Săn Mồi','Snack Snake'],s:['Ăn cho dài','Eat and grow'],how:['Vuốt để đổi hướng. Ăn táo để dài ra, đừng đâm tường hay cắn đuôi.','Swipe to turn (or arrow keys). Eat apples, avoid walls and your tail.'],many:true,
icon(c){c.fillStyle='#a8e06a';c.fillRect(0,0,200,200);c.fillStyle='#9bd45c';for(let i=0;i<5;i++)for(let j=0;j<5;j++)if((i+j)%2)c.fillRect(i*40,j*40,40,40);c.lineCap=c.lineJoin='round';c.strokeStyle='#4c6fff';c.lineWidth=29;c.beginPath();c.moveTo(20,180);c.lineTo(20,100);c.lineTo(100,100);c.lineTo(100,60);c.lineTo(140,60);c.stroke();dot(c,142,53,6,'#fff');dot(c,142,68,6,'#fff');dot(c,144,53,3,'#123');dot(c,144,68,3,'#123');c.save();c.translate(100,152);drawFruit(c,0,16);c.restore();},
make(E){const W=E.W,H=E.H,C=25,NX=15,X0=(W-C*NX)/2,NY=Math.floor((H-24)/C),Y0=(H-NY*C)/2;const my=NY>>1;let s=[[4,my],[3,my],[2,my]],tail=[1,my],dir=[1,0],q=[],p=0,food,star=null,n=0,t=0,grow=0;
  const D={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};const free=()=>{const o=new Set(s.map(a=>a[0]+a[1]*99));if(food)o.add(food[0]+food[1]*99);if(star)o.add(star.x+star.y*99);const f=[];for(let i=0;i<NX;i++)for(let j=0;j<NY;j++)if(!o.has(i+j*99))f.push([i,j]);return f.length?pick(f):null;};food=free();
  const bg=E.layer(W,H,c=>A.fieldBg(c,E.skin.b,X0,Y0,NX,NY,C,W,H));
  const fr=[E.sprite(34,40,c=>drawFruit(c,0,10)),E.sprite(34,34,c=>drawFruit(c,1,12))];
  const turn=k=>{const d=D[k];if(!d)return;const l=q.length?q[q.length-1]:dir;if(l[0]===d[0]||l[0]===-d[0])return;if(q.length<2)q.push(d);};
  return{swipe:turn,key(k,d){if(d)turn(k);},
    update(dt){t+=dt;p+=dt*Math.min(12.5,6.6+n*.13);if(star&&(star.t-=dt)<0)star=null;
      while(p>=1){p-=1;if(q.length)dir=q.shift();const h=[s[0][0]+dir[0],s[0][1]+dir[1]],end=grow?s.length:s.length-1;
        if(h[0]<0||h[1]<0||h[0]>=NX||h[1]>=NY||s.some((a,i)=>i<end&&a[0]===h[0]&&a[1]===h[1])){p=1;return E.over();}
        s.unshift(h);if(grow)grow--;else tail=s.pop();
        const hx=X0+(h[0]+.5)*C,hy=Y0+(h[1]+.5)*C;
        if(food&&h[0]===food[0]&&h[1]===food[1]){n++;grow++;E.add(10);E.puff(hx,hy,'#ff5d6c',7);SFX.pop(n%8);food=null;food=free();if(!food){E.add(500);return E.over();}if(n%5===0){const f=free();if(f)star={x:f[0],y:f[1],t:7};}}
        else if(star&&h[0]===star.x&&h[1]===star.y){const v=20+Math.ceil(star.t)*5;E.add(v);E.float('+'+v,hx,hy-14,'#fff');E.puff(hx,hy,'#ffd43b',10);SFX.coin();star=null;}}},
    draw(c){E.put(c,bg,0,0);const X=a=>X0+(a+.5)*C,Y=a=>Y0+(a+.5)*C;if(food)E.spr(c,fr[0],X(food[0]),Y(food[1]),1+Math.sin(t*5)*.07);if(star&&(star.t>2||t%.3<.2))E.spr(c,fr[1],X(star.x),Y(star.y),1+Math.sin(t*9)*.1);
      const k=Math.min(1,p),n1=s[1],hx=lerp(X(n1[0]),X(s[0][0]),k),hy=lerp(Y(n1[1]),Y(s[0][1]),k),e=s[s.length-1],ex=lerp(X(tail[0]),X(e[0]),k),ey=lerp(Y(tail[1]),Y(e[1]),k);
      const path=[[hx,hy]],segs=[];for(let i=1;i<s.length;i++)path.push([X(s[i][0]),Y(s[i][1])]);path.push([ex,ey]);
      for(let i=1;i<s.length;i++){const u=s[i],v=s[i+1]||tail;segs.push([lerp(X(v[0]),X(u[0]),k),lerp(Y(v[1]),Y(u[1]),k),Math.atan2(u[1]-v[1],u[0]-v[0])]);}
      drawSnake(c,E.skin.a,path,segs,[hx,hy,Math.atan2(s[0][1]-n1[1],s[0][0]-n1[0])],t);},dbg:{get s(){return s;},get food(){return food;},get dir(){return dir;}}};}});

/* 7. Brick breaker */
GAMES.push({id:'brick',n:['Phá Gạch','Brick Smash'],s:['Đỡ bóng, vỡ gạch','Bounce and break'],how:['Kéo để di chuyển thanh đỡ. Hứng quà rơi xuống: thanh dài, thêm bóng, thêm mạng.','Drag to move the paddle. Catch gifts: long paddle, more balls, extra life.'],
icon(c){c.fillStyle=vgrad(c,0,200,'#0f1b3d','#1f3a78');c.fillRect(0,0,200,200);for(let j=0;j<4;j++)for(let i=0;i<4;i++)if(!(j===3&&(i===1||i===2)))brick(c,10+i*46,16+j*24,42,20,(i+j)%6,1);box(c,58,172,84,13,6,'#f4f5f9');dot(c,112,132,10,'#fff');c.fillStyle='rgba(255,255,255,.25)';dot(c,104,142,7,c.fillStyle);dot(c,97,151,4,c.fillStyle);},
make(E){const W=E.W,H=E.H,N=8,BW=(W-24)/N,BH=24,py=H-58,R=7;let x=W/2,tx=x,pw=86,wide=0,lv=1,lives=3,br=[],balls=[],gifts=[],stuck=true,left=0,right=0,t=0;
  const bg=E.layer(W,H,c=>{c.fillStyle=vgrad(c,0,H,'#0d1836','#223f82');c.fillRect(0,0,W,H);c.strokeStyle='rgba(255,255,255,.05)';c.lineWidth=1;for(let i=0;i<W;i+=40){c.beginPath();c.moveTo(i,0);c.lineTo(i,H);c.stroke();}for(let i=0;i<H;i+=40){c.beginPath();c.moveTo(0,i);c.lineTo(W,i);c.stroke();}});
  const spr=[0,1].map(h=>COL.map((_,k)=>E.sprite(BW,BH,c=>brick(c,-BW/2+1.5,-BH/2+1.5,BW-3,BH-3,k,h+1))));
  const PAT=[(i,j)=>true,(i,j)=>(i+j)%2===0||j<2,(i,j)=>i>=j-1&&i<=8-j,(i,j)=>i%3!==2,(i,j)=>Math.abs(i-3.5)+Math.abs(j-3)<4.6,(i,j)=>j%2===0||i===0||i===7];
  const speed=()=>Math.min(560,355+lv*16);
  const build=()=>{br=[];const f=PAT[(lv-1)%PAT.length],rows=Math.min(8,4+lv);for(let j=0;j<rows;j++)for(let i=0;i<N;i++)if(f(i,j))br.push({x:12+i*BW,y:46+j*BH,k:j%6,h:Math.random()<Math.min(.5,(lv-1)*.1)?2:1});};
  const serve=()=>{stuck=true;gifts=[];balls=[{x,y:py-R-1,vx:0,vy:0}];};const launch=()=>{if(!stuck)return;stuck=false;const a=-Math.PI/2+rand(-.45,.45);balls[0].vx=Math.cos(a)*speed();balls[0].vy=Math.sin(a)*speed();SFX.tap();};
  build();serve();
  return{move(px,y,m){if(m.touch){if(m.down)tx=clamp(tx+m.dx*1.3,pw/2,W-pw/2);}else tx=clamp(px,pw/2,W-pw/2);},up:launch,key(k,d){if(k==='left')left=d?1:0;if(k==='right')right=d?1:0;if(d&&(k==='up'||k==='a'))launch();},
    update(dt){t+=dt;wide-=dt;pw=lerp(pw,wide>0?132:86,Math.min(1,dt*8));if(left||right)tx+=(right-left)*560*dt;tx=clamp(tx,pw/2,W-pw/2);x=lerp(x,tx,Math.min(1,dt*28));
      if(stuck){balls[0].x=x;balls[0].y=py-R-1;return;}
      for(const b of balls){const n=Math.ceil(speed()*dt/5);for(let i=0;i<n;i++){b.x+=b.vx*dt/n;b.y+=b.vy*dt/n;if(b.x<R){b.x=R;b.vx=Math.abs(b.vx);}if(b.x>W-R){b.x=W-R;b.vx=-Math.abs(b.vx);}if(b.y<R){b.y=R;b.vy=Math.abs(b.vy);}
        if(b.vy>0&&b.y+R>py&&b.y<py+12&&Math.abs(b.x-x)<pw/2+R){const a=-Math.PI/2+clamp((b.x-x)/(pw/2),-1,1)*1.08,s=speed();b.vx=Math.cos(a)*s;b.vy=Math.sin(a)*s;b.y=py-R;SFX.drop();}
        for(const k of br){if(k.h<=0)continue;const nx=clamp(b.x,k.x,k.x+BW),ny=clamp(b.y,k.y,k.y+BH),dx=b.x-nx,dy=b.y-ny;if(dx*dx+dy*dy>R*R)continue;
          const ox=BW/2+R-Math.abs(b.x-k.x-BW/2),oy=BH/2+R-Math.abs(b.y-k.y-BH/2);if(ox<oy){const s=b.x<k.x+BW/2?-1:1;b.vx=s*Math.abs(b.vx);b.x+=s*ox;}else{const s=b.y<k.y+BH/2?-1:1;b.vy=s*Math.abs(b.vy);b.y+=s*oy;}
          if(--k.h<=0){const cx=k.x+BW/2,cy=k.y+BH/2;E.add(10);E.puff(cx,cy,COL[k.k],6);SFX.pop(6-k.k);if(Math.random()<.13)gifts.push({x:cx,y:cy,k:pick(lives<4?[0,1,1,2]:[0,1])});}else SFX.hit();break;}}}
      balls=balls.filter(b=>b.y<H+20);br=br.filter(k=>k.h>0);
      for(const g of gifts){g.y+=165*dt;if(g.y>py-12&&g.y<py+20&&Math.abs(g.x-x)<pw/2+14){g.y=H+99;SFX.coin();if(g.k===0){wide=12;E.float(L('Thanh dài!','Long paddle!'),x,py-30,'#fff');}else if(g.k===2){lives++;E.float(L('+1 mạng','+1 life'),x,py-30,'#ff8fa0');}
          else{E.float(L('Thêm bóng!','More balls!'),x,py-30,'#fff');for(const b of balls.slice(0,4))for(const a of[-.4,.4]){const c0=Math.cos(a),s0=Math.sin(a);if(balls.length<9)balls.push({x:b.x,y:b.y,vx:b.vx*c0-b.vy*s0,vy:b.vx*s0+b.vy*c0});}}}}
      gifts=gifts.filter(g=>g.y<H+20);for(const b of balls){const s=speed();if(Math.abs(b.vy)<s*.25){b.vy=(b.vy<0?-1:1)*s*.25;b.vx=(b.vx<0?-1:1)*s*.968;}}
      if(!br.length){lv++;E.add(100);E.float(L('Màn ','Level ')+lv,W/2,H*.45,'#ffd43b');SFX.win();build();serve();}
      else if(!balls.length){if(--lives<=0)return E.over();SFX.hit();serve();}},
    draw(c){E.put(c,bg,0,0);for(let i=0;i<lives;i++)heart(c,20+i*22,22,8);text(c,L('Màn ','Level ')+lv,W-14,22,15,'rgba(255,255,255,.8)','right');
      for(const k of br)E.spr(c,spr[k.h>1?1:0][k.k],k.x+BW/2,k.y+BH/2);
      for(const g of gifts){box(c,g.x-14,g.y-11,28,22,11,['#3fa9ff','#3ddc84','#ff5d6c'][g.k]);if(g.k===2)heart(c,g.x,g.y,6,'#fff');else if(g.k===0)box(c,g.x-9,g.y-2.5,18,5,2,'#fff');else{dot(c,g.x-5,g.y+2,3,'#fff');dot(c,g.x+5,g.y+2,3,'#fff');dot(c,g.x,g.y-4,3,'#fff');}}
      box(c,x-pw/2,py,pw,13,6,'#f4f5f9');box(c,x-pw/2,py,12,13,6,'#ff5d6c');box(c,x+pw/2-12,py,12,13,6,'#ff5d6c');for(const b of balls)dot(c,b.x,b.y,R,'#fff');if(stuck&&E.state==='play')text(c,L('Chạm rồi thả để bắn bóng','Tap to launch the ball'),W/2,py-54,15,'rgba(255,255,255,.8)');},dbg:{get balls(){return balls;},set x(v){tx=v;}}};}});
function brick(c,x,y,w,h,k,hp){box(c,x,y,w,h,5,COL[k]);c.fillStyle='rgba(255,255,255,.3)';c.fillRect(x+4,y+3,w-8,3);c.fillStyle='rgba(0,0,0,.16)';c.fillRect(x+3,y+h-5,w-6,3);if(hp>1){c.strokeStyle='#fff';c.lineWidth=2;rr(c,x+1.5,y+1.5,w-3,h-3,4);c.stroke();}}
function heart(c,x,y,r,f){c.fillStyle=f||'#ff5d6c';c.beginPath();c.moveTo(x,y+r);c.bezierCurveTo(x-r*1.9,y-r*.2,x-r*.9,y-r*1.5,x,y-r*.45);c.bezierCurveTo(x+r*.9,y-r*1.5,x+r*1.9,y-r*.2,x,y+r);c.fill();}

/* 8. Stack a tower */
GAMES.push({id:'tower',n:['Xếp Tháp','Tower Stack'],s:['Xếp cho thật cao','Build it high'],how:['Chạm đúng lúc để đặt khối lên tháp. Phần thừa sẽ bị cắt đi, đặt khớp thì được thưởng.','Tap at the right time to place the block. Overhang gets cut off, perfect drops are rewarded.'],
icon(c){c.fillStyle=vgrad(c,0,200,'#1d2a6b','#ff9a8b');c.fillRect(0,0,200,200);for(let i=0;i<5;i++)drawSlab(c,0,48+i*4,172-i*26,104-i*9,26,i*2);drawSlab(c,0,92,28,68,26,14);},
make(E){const W=E.W,H=E.H,BH=30;let st=[{x:W/2-95,w:190}],cam=0,m,side=1,n=0,combo=0,cuts=[],t=0,ring=null;const slab=(c,x,y,w,h,i)=>drawSlab(c,E.skin.a,x,y,w,h,i);
  const sky=(k)=>E.layer(W,H,c=>{const s=[['#5aa9ff','#ffd9b0'],['#ff8f70','#5b3b8c'],['#232a6b','#7a4bb0'],['#070b24','#232a6b']][k];c.fillStyle=vgrad(c,0,H,s[k?1:0],s[k?0:1]);c.fillRect(0,0,W,H);for(let i=0;i<(k>1?70:0);i++)dot(c,(i*131)%W,(i*83)%H,.8+(i%3)*.5,'rgba(255,255,255,.7)');if(!k)for(const[a,b]of[[70,.2],[300,.33],[140,.52]]){dot(c,a,H*b,20,'rgba(255,255,255,.8)');dot(c,a+24,H*b-8,26,'rgba(255,255,255,.8)');dot(c,a+50,H*b,18,'rgba(255,255,255,.8)');}});
  const skies=[0,1,2,3].map(sky);const spawn=()=>{const w=st[st.length-1].w;side*=-1;m={x:side>0?-w*.7:W-w*.3,w,v:side*Math.min(430,165+n*5.5)};};spawn();
  const place=()=>{const b=st[st.length-1],y=st.length;let d=m.x-b.x;if(Math.abs(d)<5){d=0;m.x=b.x;combo++;E.add(1+Math.min(combo,5));SFX.merge(Math.min(12,combo+2));ring={x:b.x,w:b.w,t:0,y};E.float(combo>1?L('Chuẩn x','Perfect x')+combo:L('Chuẩn!','Perfect!'),W/2,sy(y)-46,'#fff');if(combo>=3&&m.w<190){m.w=Math.min(190,m.w+12);m.x=clamp(m.x-6,0,W-m.w);}}
    else{combo=0;const w=b.w-Math.abs(d);if(w<=2){cuts.push({x:m.x,w:m.w,y:sy(y),v:0,i:y});SFX.boom();m=null;return E.over();}
      if(d>0)cuts.push({x:b.x+b.w,w:d,y:sy(y),v:0,i:y});else{cuts.push({x:m.x,w:-d,y:sy(y),v:0,i:y});m.x=b.x;}m.w=w;E.add(1);SFX.drop();}
    st.push({x:m.x,w:m.w});n++;spawn();};
  const sy=i=>H-90-(i+1)*BH+cam;
  return{down:place,key(k,d){if(d&&(k==='up'||k==='down'||k==='a'))place();},
    update(dt){if(!m)return;t+=dt;m.x+=m.v*dt;if(m.x<-m.w*.75){m.x=-m.w*.75;m.v=Math.abs(m.v);}if(m.x>W-m.w*.25){m.x=W-m.w*.25;m.v=-Math.abs(m.v);}cam=lerp(cam,Math.max(0,(st.length+1)*BH-H*.42),Math.min(1,dt*6));if(ring&&(ring.t+=dt*2.6)>1)ring=null;},
    anim(dt){for(const c of cuts){c.v+=1200*dt;c.y+=c.v*dt;}cuts=cuts.filter(c=>c.y<H+40);},
    draw(c){const f=clamp(st.length/18,0,2.999),k=Math.floor(f);E.put(c,skies[k],0,0);if(f-k>.02){c.globalAlpha=f-k;E.put(c,skies[k+1],0,0);c.globalAlpha=1;}
      const g=H-90+cam;if(g<H+20){c.fillStyle='#4f9f58';c.fillRect(0,g,W,H-g+20);c.fillStyle='#6cc274';c.fillRect(0,g,W,8);}
      for(let i=Math.max(0,Math.floor((cam-90)/BH)-1);i<st.length;i++)slab(c,st[i].x,sy(i),st[i].w,BH,i);if(m)slab(c,m.x,sy(st.length),m.w,BH,st.length);for(const q of cuts)slab(c,q.x,q.y,q.w,BH,q.i);
      if(ring){c.globalAlpha=1-ring.t;c.strokeStyle='#fff';c.lineWidth=3;const e=ring.t*16;rr(c,ring.x-e,sy(ring.y)-e*.5,ring.w+e*2,BH+e,6);c.stroke();c.globalAlpha=1;}},dbg:{get m(){return m;},get top(){return st[st.length-1];}}};}});

/* 9. Number merge on a 4x4 board */
GAMES.push({id:'num',n:['Ghép Số','Number Merge'],s:['Vuốt để cộng','Swipe to add'],how:['Vuốt 4 hướng để dồn các ô. Hai ô cùng số chạm nhau thì cộng lại. Cố tới 2048 nhé!','Swipe in 4 directions. Equal tiles join and add up. Try to reach 2048!'],
icon(c){c.fillStyle='#3a3260';c.fillRect(0,0,200,200);[[2,8,16],[64,128,32],[512,2048,4]].forEach((r,j)=>r.forEach((v,i)=>{c.save();c.translate(39+i*61,39+j*61);drawTile(c,v,54);c.restore();}));},
make(E){const W=E.W,H=E.H,P=12,GAP=9,S=(W-P*2-GAP*5)/4,BY=(H-(W-P*2))/2+6;let g=[...Array(4)].map(()=>Array(4).fill(null)),ghost=[],lock=0,big=2,end=0;const X=i=>P+GAP+i*(S+GAP)+S/2,Y=j=>BY+GAP+j*(S+GAP)+S/2;
  const bg=E.layer(W,H,c=>{c.fillStyle=vgrad(c,0,H,'#2a2348','#4b3f7d');c.fillRect(0,0,W,H);box(c,P,BY,W-P*2,W-P*2,16,'#1f1938');for(let i=0;i<4;i++)for(let j=0;j<4;j++)box(c,X(i)-S/2,Y(j)-S/2,S,S,S*.16,'rgba(255,255,255,.07)');});
  const spr={},tile=v=>spr[v]||(spr[v]=E.sprite(S+4,S*1.1,c=>drawTile(c,v,S)));
  const add=()=>{const f=[];for(let i=0;i<4;i++)for(let j=0;j<4;j++)if(!g[j][i])f.push([i,j]);if(!f.length)return;const[i,j]=pick(f);g[j][i]={v:Math.random()<.9?2:4,x:i,y:j,fx:i,fy:j,t:0,z:0};};add();add();
  const stuckNow=()=>{for(let j=0;j<4;j++)for(let i=0;i<4;i++){if(!g[j][i])return false;if(i<3&&g[j][i+1]&&g[j][i].v===g[j][i+1].v)return false;if(j<3&&g[j+1][i]&&g[j][i].v===g[j+1][i].v)return false;}return true;};
  const go=d=>{const V={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[d];if(!V||lock>0||end)return;let moved=false,sum=0;ghost=[];
    for(let a=0;a<4;a++){const line=[];for(let b=0;b<4;b++){const i=V[0]?(V[0]<0?b:3-b):a,j=V[1]?(V[1]<0?b:3-b):a;line.push([i,j]);}const ts=line.map(([i,j])=>g[j][i]).filter(Boolean),out=[];line.forEach(([i,j])=>g[j][i]=null);
      for(let k=0;k<ts.length;k++){const[i,j]=line[out.length],q=ts[k],w=ts[k+1];if(q.x!==i||q.y!==j)moved=true;
        if(w&&w.v===q.v){moved=true;for(const o of[q,w])ghost.push({v:o.v,fx:o.x,fy:o.y,x:i,y:j,t:0});const n={v:q.v*2,x:i,y:j,fx:i,fy:j,t:-.09,z:1};out.push(n);g[j][i]=n;sum+=n.v;if(n.v>big){big=n.v;if(big>=128)SFX.win();if(big===2048)E.float(L('Đạt 2048!','You made 2048!'),W/2,BY-22,'#ffd43b');}k++;}
        else{const n={v:q.v,x:i,y:j,fx:q.x,fy:q.y,t:0,z:2};out.push(n);g[j][i]=n;}}}
    if(!moved)return;if(sum){E.add(sum);E.float('+'+sum,W/2,BY-22,'#fff');SFX.merge(Math.log2(sum));}else SFX.slide();add();lock=.07;if(stuckNow())end=.4;};
  return{swipe:go,key(k,d){if(d)go(k);},update(dt){lock-=dt;if(end&&(end-=dt)<=0)return E.over();for(const q of ghost)q.t+=dt;ghost=ghost.filter(q=>q.t<.09);for(const r of g)for(const q of r)if(q)q.t+=dt;},
    draw(c){E.put(c,bg,0,0);for(const q of ghost){const k=clamp(q.t/.09,0,1);E.spr(c,tile(q.v),lerp(X(q.fx),X(q.x),k),lerp(Y(q.fy),Y(q.y),k));}
      for(const r of g)for(const q of r)if(q){if(q.z===2){const k=clamp(q.t/.09,0,1);E.spr(c,tile(q.v),lerp(X(q.fx),X(q.x),k),lerp(Y(q.fy),Y(q.y),k));}else if(q.t>=0){const k=clamp(q.t/.13,0,1);E.spr(c,tile(q.v),X(q.x),Y(q.y),q.z===1?1+Math.sin(k*Math.PI)*.13:.3+.7*k);}}},dbg:{get g(){return g;}}};}});

/* 10. Space shooter */
GAMES.push({id:'space',n:['Bắn Thiên Thạch','Star Blaster'],s:['Bảo vệ phi thuyền','Save the ship'],how:['Kéo để lái phi thuyền, súng tự bắn. Nhặt quà để bắn mạnh hơn hoặc có khiên.','Drag to fly, the guns fire by themselves. Grab gifts for more guns or a shield.'],
icon(c){c.fillStyle=vgrad(c,0,200,'#0a0b2a','#3a1d6e');c.fillRect(0,0,200,200);for(let i=0;i<30;i++)dot(c,(i*67)%200,(i*43)%200,1+(i%3)*.5,'rgba(255,255,255,.7)');c.save();c.translate(62,54);drawRock(c,34,3);c.restore();c.save();c.translate(150,44);c.scale(1.3,1.3);drawUfo(c);c.restore();box(c,92,92,5,18,2,'#ffe27a');box(c,103,92,5,18,2,'#ffe27a');c.save();c.translate(100,150);c.scale(1.5,1.5);drawShip(c,.03);c.restore();},
make(E){const W=E.W,H=E.H;let x=W/2,y=H-90,tx=x,ty=y,t=0,fire=0,sh=[],en=[],gf=[],bul=[],lives=3,inv=0,gun=1,gunT=0,shield=0,sp=0;const K={left:0,right:0,up:0,down:0};
  const bg=E.layer(W,H,c=>A.spaceBg(c,E.skin.b,W,H));
  const stars=[.35,1].map((q,k)=>E.layer(W,H,c=>{for(let i=0;i<(k?26:44);i++)dot(c,rand(0,W),rand(0,H),k?1.5:.9,'rgba(255,255,255,.75)');}));
  const rocks=[16,25,36].map(r=>[1,2,3].map(s=>E.sprite(r*2.2,r*2.2,c=>drawRock(c,r,s)))),ufo=E.sprite(54,42,drawUfo);
  const hurt=()=>{if(inv>0)return;if(shield>0){shield=0;inv=1;SFX.hit();return;}lives--;inv=2;gun=1;E.puff(x,y,'#ff8f3d',16);SFX.boom();if(lives<=0)E.over();};
  const kill=e=>{e.dead=1;const v=e.k==='ufo'?50:[10,20,30][e.z];E.add(v);E.puff(e.x,e.y,e.k==='ufo'?'#ff5d9e':'#b9b5d6',8+e.r/4);SFX.pop(e.k==='ufo'?8:3-e.z);if(e.k==='rock'&&e.z)for(const s of[-1,1])en.push(rock(e.z-1,e.x+s*e.r*.4,e.y,s*rand(30,80),e.vy*1.05));if(Math.random()<(e.k==='ufo'?.4:.05))gf.push({x:e.x,y:e.y,k:Math.random()<.6?0:1});};
  const rock=(z,X,Y,vx,vy)=>({k:'rock',z,r:[16,25,36][z],hp:[1,2,4][z],x:X,y:Y,vx,vy,a:rand(0,6),w:rand(-2,2),s:ri(3)});
  return{move(px,py,m){if(m.touch){if(m.down){tx=clamp(tx+m.dx*1.35,20,W-20);ty=clamp(ty+m.dy*1.35,H*.3,H-34);}}else{tx=clamp(px,20,W-20);ty=clamp(py,H*.3,H-34);}},key(k,d){if(k in K)K[k]=d?1:0;},
    update(dt){t+=dt;inv-=dt;shield-=dt;gunT-=dt;if(gunT<0)gun=1;tx=clamp(tx+(K.right-K.left)*420*dt,20,W-20);ty=clamp(ty+(K.down-K.up)*420*dt,H*.3,H-34);const k=Math.min(1,dt*22);x=lerp(x,tx,k);y=lerp(y,ty,k);
      if((fire-=dt)<0){fire=.17;SFX.shot();for(const o of gun>2?[-14,0,14]:gun>1?[-9,9]:[0])sh.push({x:x+o,y:y-22,vx:gun>2?o*4:0});}
      const hard=Math.min(1,t/110);if((sp-=dt)<0){sp=lerp(1.05,.42,hard)*rand(.7,1.3);if(t>14&&Math.random()<.16+.1*hard)en.push({k:'ufo',x:rand(50,W-50),y:-24,r:20,hp:3,vx:pick([-1,1])*rand(50,100),vy:52+40*hard,f:rand(.6,1.4)});else{const z=Math.random()<.25+.2*hard?2:Math.random()<.5?1:0;en.push(rock(z,rand(30,W-30),-40,rand(-30,30),rand(90,130)+110*hard-(z*14)));}}
      for(const s of sh){s.y-=640*dt;s.x+=s.vx*dt;}
      for(const e of en){e.x+=e.vx*dt;e.y+=e.vy*dt;if(e.x<e.r&&e.vx<0||e.x>W-e.r&&e.vx>0)e.vx*=-1;if(e.k==='rock')e.a+=e.w*dt;else if((e.f-=dt)<0&&e.y<H*.6){e.f=rand(1.3,2.2);const d=Math.hypot(x-e.x,y-e.y)||1;bul.push({x:e.x,y:e.y+8,vx:(x-e.x)/d*190,vy:(y-e.y)/d*190});}
        for(const s of sh)if(!e.dead&&!s.dead&&Math.abs(s.x-e.x)<e.r+3&&Math.abs(s.y-e.y)<e.r+6){s.dead=1;e.hit=.06;if(--e.hp<=0)kill(e);}if(e.hit>0)e.hit-=dt;
        if(!e.dead&&Math.hypot(e.x-x,e.y-y)<e.r+13){if(inv<=0){kill(e);hurt();}}}
      for(const b of bul){b.x+=b.vx*dt;b.y+=b.vy*dt;if(Math.hypot(b.x-x,b.y-y)<16&&!b.dead){b.dead=1;hurt();}}
      for(const g of gf){g.y+=120*dt;if(Math.hypot(g.x-x,g.y-y)<34){g.dead=1;SFX.coin();if(g.k){shield=10;E.float(L('Khiên!','Shield!'),x,y-40,'#7fe9ff');}else{gun=Math.min(3,gun+1);gunT=14;E.float(L('Thêm súng!','More guns!'),x,y-40,'#ffe27a');}}}
      sh=sh.filter(s=>!s.dead&&s.y>-20);en=en.filter(e=>!e.dead&&e.y<H+50);bul=bul.filter(b=>!b.dead&&b.y<H+20&&b.y>-20&&b.x>-20&&b.x<W+20);gf=gf.filter(g=>!g.dead&&g.y<H+20);},
    draw(c){E.put(c,bg,0,0);stars.forEach((s,k)=>{const o=t*(k?110:45)%H;E.put(c,s,0,o);E.put(c,s,0,o-H);});c.fillStyle=['#ffe27a','#ffb938','#7dffb0','#ff9f43','#a5f05a','#ff9ccb','#ffd43b','#7fe9ff','#fff3a0','#ff8ae0'][E.skin.a];for(const s of sh)c.fillRect(s.x-2,s.y-8,4,15);
      for(const e of en){if(e.k==='ufo')E.spr(c,ufo,e.x,e.y,e.hit>0?1.15:1);else{c.save();c.translate(e.x,e.y);c.rotate(e.a);E.spr(c,rocks[e.z][e.s],0,0,e.hit>0?1.1:1);c.restore();}}for(const b of bul){dot(c,b.x,b.y,6,'rgba(255,93,158,.4)');dot(c,b.x,b.y,3.6,'#ffd0e4');}
      for(const g of gf){dot(c,g.x,g.y,14,g.k?'#2ab7e0':'#ffb938');if(g.k)poly(c,[g.x-6,g.y-6,g.x+6,g.y-6,g.x+5,g.y+2,g.x,g.y+7,g.x-5,g.y+2],'#fff');else{c.fillStyle='#fff';c.fillRect(g.x-6,g.y-5,3,10);c.fillRect(g.x+3,g.y-5,3,10);c.fillRect(g.x-1.5,g.y-7,3,12);}}
      if(lives>0&&!(inv>0&&t%.2<.09)){c.save();c.translate(x,y);drawShip(c,t,shield>0&&(shield>2||t%.3<.2),E.skin.a);c.restore();}for(let i=0;i<lives;i++)heart(c,20+i*22,22,8);}};}});

/* ================= LEADERBOARD: real Nexus accounts only =================
   Firestore dklb/{uid} = {name,at,<game id>:best}. Only a round that ends while a real account (not a guest) is signed in counts:
   it goes to save.lb[uid] and is sent by lbPush, now or the next time Desky can reach the server. save.sent = what the server already has. */
const LB={top:{},at:{}};
const lbDb=()=>{const N=window.NexusData,f=window.firebase;if(!f||!f.firestore||!N||N.mode!=='cloud')return null;try{return f.firestore();}catch(_){return null;}};
const lbUser=()=>{const u=window.NexusData&&window.NexusData.user;return lbDb()&&u&&u.uid&&!u.anon&&!u.guest&&!u.local?u:null;};
function lbNote(id,n){const u=lbUser();if(!u||!(n>0))return;const m=save.lb[u.uid]||(save.lb[u.uid]={});if(n>(m[id]||0)){m[id]=n;putSave();lbPush().catch(()=>{});}}
let lbBusy=null;
function lbPush(){if(lbBusy)return lbBusy.then(lbPush,lbPush);const u=lbUser();if(!u)return Promise.resolve();const m=save.lb[u.uid]||{},s=save.sent[u.uid]||{},k=Object.keys(m).filter(i=>m[i]>(s[i]||0));if(!k.length)return Promise.resolve();
  const db=lbDb(),ref=db.collection('dklb').doc(u.uid),out={};
  lbBusy=db.runTransaction(async tx=>{const x=await tx.get(ref),o=x.exists?x.data():{},d={name:String(u.name||L('Người chơi','Player')).slice(0,24),at:window.firebase.firestore.FieldValue.serverTimestamp()};for(const i of k)d[i]=out[i]=Math.max(o[i]|0,m[i]);tx.set(ref,d,{merge:true});})
    .then(()=>{lbBusy=null;save.sent[u.uid]=Object.assign(save.sent[u.uid]||{},out);for(const i of k)LB.at[i]=0;putSave();},e=>{lbBusy=null;console.warn('desky board',e);throw e;});return lbBusy;}
async function lbLoad(id){if(LB.top[id]&&Date.now()-(LB.at[id]||0)<20000)return LB.top[id];const s=await lbDb().collection('dklb').orderBy(id,'desc').limit(10).get();LB.at[id]=Date.now();return LB.top[id]=s.docs.map(d=>({uid:d.id,n:String(d.data().name||'?'),v:d.data()[id]|0})).filter(r=>r.v>0);}
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

/* ================= GEMS, PRICES AND DAILY MISSIONS (24 Dec 2026) =================
   Gems ("ngọc") exist only inside Desky and come only from playing and missions. Item 0 of every list is free. */
const PRICE={a:[0,50,100,180,280,400,550,750,1000,1500],b:[0,40,80,150,240,350,480,650,850,1200]};
const owns=(id,k,i)=>i===0||(save.own[id+'.'+k]||[]).includes(i);
function buy(id,k,i){const p=PRICE[k][i];if(owns(id,k,i)||save.gem<p)return false;save.gem-=p;const q=id+'.'+k;save.own[q]=[...(save.own[q]||[]),i];return true;}
const GOOD={bee:20,dino:800,race:800,marble:1500,drop:3000,snake:200,brick:800,tower:30,num:3000,space:1500};/* a good score in each game: worth 15 gems */
/* seconds only count while the player is touching the game, so leaving it open earns nothing */
function reward(id,score,sec,prev){const t=Math.min(60,Math.floor(sec/10)),p=score>0?Math.min(60,Math.floor(15*Math.sqrt(score/GOOD[id]))):0,k=score>prev&&sec>=5?(prev>0?25:10):0;return{t,p,k,n:t+p+k};}
const dayNo=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5);};
function today(){const d=dayNo();if(save.day.d!==d)save.day={d,t:0,r:0,g:{},rec:{},hi:{},c:[]};return save.day;}
const gName=id=>{const g=GAMES.find(x=>x.id===id);return L(...g.n);};
/* the 5 missions of a day: one visit gift and four that change every day. They depend only on the date, so everybody gets the same ones. */
const ANY=[['t',10],['r',5],['v',4],['t',20],['r',8],['v',6],['t',30],['r',10],['v',3],['t',15]];
function missions(d){const id=k=>GAMES[(d+k)%10].id,[q,n]=ANY[d%10],a=id(0),b=id(5),c=id(2),lv=Math.floor(d/10)%3,goal=Math.round(GOOD[b]*[.5,.75,1][lv]/5)*5||5;
  return[{ic:'📅',n:L('Vào Desky hôm nay','Visit Desky today'),max:1,at:()=>1,gem:20+d%7*5},
    q==='t'?{ic:'⏱️',n:L(`Chơi đủ ${n} phút`,`Play for ${n} minutes`),max:n,at:s=>Math.floor(s.t/60),gem:20+n*2}:q==='r'?{ic:'🎮',n:L(`Chơi ${n} lượt, game nào cũng được`,`Play ${n} rounds of any game`),max:n,at:s=>s.r,gem:15+n*4}:{ic:'🎲',n:L(`Chơi ${n} game khác nhau`,`Play ${n} different games`),max:n,at:s=>Object.keys(s.g).length,gem:15+n*6},
    {ic:'🏆',n:L('Phá kỷ lục ','Beat your record in ')+gName(a),max:1,at:s=>s.rec[a]?1:0,gem:60,g:a},
    {ic:'🎯',n:L(`Đạt ${goal} điểm trong `,`Score ${goal} in `)+gName(b),max:goal,at:s=>s.hi[b]||0,gem:[30,40,50][lv],g:b},
    {ic:'🔥',n:L('Chơi 3 lượt ','Play 3 rounds of ')+gName(c),max:3,at:s=>s.g[c]||0,gem:30,g:c}];}
const canClaim=()=>{const s=today();return missions(s.d).filter((m,i)=>m.at(s)>=m.max&&!s.c.includes(i)).length;};
function claim(i){const s=today(),m=missions(s.d)[i];if(!m||s.c.includes(i)||m.at(s)<m.max)return 0;s.c.push(i);save.gem+=m.gem;return m.gem;}

/* ---- the same gems, skins, records and missions on every device of an account: Firestore dksave/{uid} {d:JSON,w,at} ----
   base = what this device and the account last agreed on. Merging counts what each side earned or spent since then, so nothing is lost or doubled.
   pend = the write being sent; if the answer gets lost, its id `w` on the server tells that it arrived. Its own collection, so a refused write cannot disturb the other games' saves. */
const PK=['gem','own','skin','best','plays','day'],pickSave=()=>JSON.parse(JSON.stringify(PK.reduce((o,k)=>(o[k]=save[k],o),{})));
const add3=(a,b,o)=>Math.max(0,(+a||0)+(+b||0)-(+o||0)),keysOf=(a,b)=>[...new Set([...Object.keys(a||{}),...Object.keys(b||{})])].sort(),mapM=(a,b,f)=>{const r={};a=a||{};b=b||{};for(const k of keysOf(a,b))r[k]=f(a[k],b[k],k);return r;},uni=(a,b)=>[...new Set([...(a||[]),...(b||[])])].sort((x,y)=>x-y);
function mergeSave(a,b,o){o=o||{};const mx=(x,y)=>Math.max(x||0,y||0),r={gem:add3(a.gem,b.gem,o.gem),own:mapM(a.own,b.own,uni),best:mapM(a.best,b.best,mx),plays:mapM(a.plays,b.plays,(x,y,k)=>add3(x,y,(o.plays||{})[k]))};
  r.skin=mapM(a.skin,b.skin,(x,y,k)=>!x?y:!y?x:JSON.stringify(x)===JSON.stringify((o.skin||{})[k])?y:x);const p=a.day||{d:0},q=b.day||{d:0};
  if(p.d!==q.d)r.day=p.d>q.d?p:q;else if(!p.d)r.day=p;else{const z=(o.day||{}).d===p.d?o.day:{};r.day={d:p.d,t:add3(p.t,q.t,z.t),r:add3(p.r,q.r,z.r),g:mapM(p.g,q.g,(x,y,k)=>add3(x,y,(z.g||{})[k])),rec:mapM(p.rec,q.rec,()=>1),hi:mapM(p.hi,q.hi,mx),c:uni(p.c,q.c)};}return r;}
/* another account on this device gets its own save; what a guest earned goes to the first account that signs in */
function account(){const u=lbUser();if(!u||save.uid===u.uid)return false;if(save.uid){const old=save;try{localStorage.setItem(KEY+':'+old.uid,JSON.stringify(old));}catch(_){}let n=null;try{n=JSON.parse(localStorage.getItem(KEY+':'+u.uid)||'null');}catch(_){}
    save=Object.assign(fresh(),n||{},{mute:old.mute,lb:old.lb,sent:old.sent});}
  save.uid=u.uid;putSave();return true;}
let syBusy=false,syAgain=false,syT=0;
async function sync(){const u=lbUser();if(!u||save.uid!==u.uid)return false;if(syBusy){syAgain=true;return false;}syBusy=true;clearTimeout(syT);const snap=pickSave(),w=Date.now().toString(36)+Math.random().toString(36).slice(2,8),pend=save.pend;let res=null,ok=false;
  try{const ref=lbDb().collection('dksave').doc(u.uid);await lbDb().runTransaction(async tx=>{const x=await tx.get(ref),q=x.exists?x.data():null;let sv=null;try{sv=q&&JSON.parse(q.d);}catch(_){}
      res=sv?mergeSave(snap,sv,pend&&q.w===pend.w?pend.d:save.base):snap;const t=JSON.stringify(res);if(q&&q.d===t)return;save.pend={w,d:snap};putSave();tx.set(ref,{d:t,w,at:window.firebase.firestore.FieldValue.serverTimestamp()});});ok=true;}
  catch(e){console.warn('desky save',e);}
  if(ok&&save.uid===u.uid){Object.assign(save,mergeSave(pickSave(),res,snap));save.base=JSON.parse(JSON.stringify(res));delete save.pend;putSave();}
  syBusy=false;if(syAgain){syAgain=false;syncSoon();}return ok;}
const syncSoon=()=>{clearTimeout(syT);syT=setTimeout(sync,4000);};
const GEM='<svg class="gm" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l5 6.500L12 22 1 9.500z" fill="#22c7e8"/><path d="M6 3h12l5 6.500H1z" fill="#8df0ff"/><path d="M8 9.500h8L12 22z" fill="#5fe0f7"/><path d="M12 3l4 6.500H8z" fill="#d9fbff"/></svg>';

/* ================= WINDOW, MENU AND ENGINE ================= */
const CSS=`.dk{position:absolute;inset:0;display:flex;flex-direction:column;color:#fff;font-family:Inter,system-ui,sans-serif;background:radial-gradient(120% 80% at 12% 0,#5a48d6 0,transparent 60%),radial-gradient(110% 80% at 100% 100%,#0f8f8a 0,transparent 58%),#1b1b4b;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.dk *{box-sizing:border-box}.dk button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;padding:0}.dk [hidden]{display:none!important}.dk button:focus-visible{outline:3px solid #fff;outline-offset:2px}
.dk-top{flex:none;display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top,0px)) calc(10px + env(safe-area-inset-right,0px)) 8px calc(10px + env(safe-area-inset-left,0px));min-height:56px;background:rgba(10,10,34,.42)}
.dk-ib{flex:none;width:44px;height:44px;border-radius:13px;display:grid;place-items:center;background:rgba(255,255,255,.12)!important}.dk-ib svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round}
.dk-t{flex:1;min-width:0;font:700 19px "Space Grotesk",Inter,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dk-sc{display:flex;gap:14px;align-items:baseline;font:700 22px "Space Grotesk",Inter,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}.dk-sc small{font:600 13px Inter,sans-serif;opacity:.8}
.dk-menu{flex:1;overflow-y:auto;padding:22px 16px calc(28px + env(safe-area-inset-bottom,0px));touch-action:pan-y}
.dk-in{max-width:980px;margin:0 auto}.dk-hi{margin:0 4px 18px;display:grid;gap:4px}.dk-hi h2{margin:0;font:700 clamp(34px,6vw,52px)/1 "Space Grotesk",Inter,sans-serif;letter-spacing:-.02em}.dk-hi p{margin:0;font-size:16px;opacity:.88}
.dk-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:20px 14px}
.dk-a{display:grid;gap:3px;justify-items:center;text-align:center;align-content:start}.dk-a canvas{width:min(100%,150px);aspect-ratio:1;border-radius:26px;box-shadow:0 8px 20px rgba(5,5,30,.35);transition:transform .14s;margin-bottom:6px}
.dk-a:active canvas{transform:scale(.94)}@media(hover:hover){.dk-a:hover canvas{transform:translateY(-4px)}}.dk-a b{font:600 16px/1.2 "Space Grotesk",Inter,sans-serif}.dk-a small{font-size:13px;opacity:.8}.dk-a small.b{opacity:1;color:#ffe27a;font-weight:600}
.dk-play{flex:1;min-height:0;position:relative;overflow:hidden;touch-action:none;background:#0c0c26}.dk-play>canvas{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:block}
.dk-ov{position:absolute;inset:0;display:grid;place-items:center;background:rgba(8,8,30,.5);padding:16px;overflow:auto}.dk-card{width:min(100%,340px);background:#fff;color:#1d1b3a;border-radius:24px;padding:22px 20px;display:grid;gap:12px;text-align:center;justify-items:center}
.dk-card h3{margin:0;font:700 25px/1.15 "Space Grotesk",Inter,sans-serif;color:inherit}.dk-card p{margin:0;font-size:15.5px;line-height:1.45;color:#4b4870}.dk-card .k{font-size:13.5px;color:#76739a}.dk-card .n{font:700 54px/1 "Space Grotesk",Inter,sans-serif;font-variant-numeric:tabular-nums}.dk-card .r{background:#ffe27a;color:#5a4300;font-weight:700;border-radius:99px;padding:5px 14px;font-size:14px}
.dk .dk-b{width:100%;height:52px;border-radius:15px;font:700 17px Inter,sans-serif;background:#5b45e0;color:#fff}.dk .dk-b.g{background:#eceaf8;color:#38346b;height:46px;font-size:15.5px}
.dk-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%}.dk-row>:only-child{grid-column:1/-1}
.dk-card.w{width:min(100%,560px);max-height:100%;overflow-y:auto;touch-action:pan-y;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.gm{width:1.150em;height:1.150em;vertical-align:-.2em;flex:none}.dk-gem{display:inline-flex;align-items:center;gap:6px;height:44px;padding:0 14px;border-radius:13px;background:rgba(255,255,255,.12);font:700 18px "Space Grotesk",Inter,sans-serif;font-variant-numeric:tabular-nums}
.dk-card .bal{display:inline-flex;align-items:center;gap:6px;font:700 17px "Space Grotesk",Inter,sans-serif;color:#1d1b3a}.dk-card .gain{display:grid;gap:3px;justify-items:center;background:#e3f9fd;color:#0b5566;border-radius:16px;padding:9px 18px;font-size:13px;line-height:1.350}.dk-card .gain b{font:700 21px "Space Grotesk",Inter,sans-serif;display:inline-flex;gap:6px;align-items:center}
.dk-foot{position:sticky;bottom:0;width:100%;display:grid;gap:8px;background:#fff;box-shadow:0 16px 0 14px #fff}.dk .dk-b.buy{background:#0c8ba6;display:flex;align-items:center;justify-content:center;gap:7px}.dk .dk-b.buy:disabled{background:#eceaf8;color:#5a567e;cursor:default}
.dk-sk button{position:relative}.dk-sk small{display:inline-flex;align-items:center;gap:3px;font:700 13px "Space Grotesk",Inter,sans-serif;color:#0b6d83}.dk-sk small.ok{color:#767299;font:600 12px Inter,sans-serif}.dk-sk .lock canvas{opacity:.72}.dk-sk .try canvas{opacity:1;box-shadow:0 0 0 3px #fff,0 0 0 6px #0c8ba6}
.dk-mt{grid-column:1/-1;display:flex;align-items:center;gap:16px;text-align:left;padding:14px 18px 14px 14px!important;border-radius:26px;background:rgba(255,255,255,.12)!important}.dk-mt canvas{width:84px;height:84px;border-radius:20px;flex:none}.dk-mt>span{flex:1;display:grid;gap:4px;min-width:0}.dk-mt b{font:700 20px "Space Grotesk",Inter,sans-serif}.dk-mt small{font-size:14.500px;opacity:.9}.dk-mt em{flex:none;font:700 14px Inter,sans-serif;background:#ffe27a;color:#4a3800;border-radius:99px;padding:7px 13px}
.dk-ms{display:grid;gap:10px;max-width:640px;margin:0 auto;padding:0;list-style:none}.dk-ms li{display:grid;grid-template-columns:44px 1fr auto;gap:4px 12px;align-items:center;background:#fff;color:#1d1b3a;border-radius:18px;padding:13px 14px}.dk-ms i{font-style:normal;font-size:27px;text-align:center;grid-row:span 2}.dk-ms b{font:600 16px/1.300 Inter,sans-serif}
.dk-ms .p{grid-column:2;display:flex;align-items:center;gap:9px;font:600 13px Inter,sans-serif;color:#5a567e;font-variant-numeric:tabular-nums}.dk-ms .p u{flex:1;height:7px;border-radius:9px;background:#e8e6f4;overflow:hidden}.dk-ms .p u s{display:block;height:100%;border-radius:9px;background:#22c7e8}
.dk-ms .a{grid-column:3;grid-row:1/span 2;display:grid;gap:5px;justify-items:center}.dk-ms .a span{display:inline-flex;gap:4px;align-items:center;font:700 16px "Space Grotesk",Inter,sans-serif}.dk .dk-ms button{height:40px;min-width:76px;padding:0 14px;border-radius:12px;font:700 14.500px Inter,sans-serif;background:#eceaf8;color:#38346b}.dk .dk-ms button.go{background:#5b45e0;color:#fff}.dk-ms .dn{color:#1c7a45;font:700 13.500px Inter,sans-serif}
.dk-mh{max-width:640px;margin:0 auto 16px;display:grid;gap:4px}.dk-mh h2{margin:0;font:700 34px/1.100 "Space Grotesk",Inter,sans-serif}.dk-mh p{margin:0;opacity:.9;font-size:15px}
.dk-card.w>.dk-b:last-child{position:sticky;bottom:0;box-shadow:0 16px 0 14px #fff}
.dk-seg{display:flex;gap:4px;padding:4px;border-radius:14px;background:#eceaf8}.dk .dk-seg button{height:40px;padding:0 20px;border-radius:11px;font:700 15px Inter,sans-serif;color:#5a567e}.dk .dk-seg button[aria-pressed=true]{background:#fff;color:#1d1b3a;box-shadow:0 1px 4px rgba(29,27,58,.2)}
.dk-sk{display:grid;grid-template-columns:repeat(5,1fr);gap:12px 10px;width:100%}.dk-sk button{display:grid;gap:5px;justify-items:center;align-content:start;min-width:0}.dk-sk canvas{width:100%;aspect-ratio:1;border-radius:16px;box-shadow:0 0 0 1px rgba(29,27,58,.12)}.dk-sk span{font:600 12.5px/1.25 Inter,sans-serif;color:#4b4870}
.dk-sk button[aria-pressed=true] canvas{box-shadow:0 0 0 3px #fff,0 0 0 6px #5b45e0}.dk-sk button[aria-pressed=true] span{color:#5b45e0;font-weight:700}
.dk-lb{width:100%;list-style:none;margin:0;padding:0;display:grid;gap:4px;text-align:left}.dk-lb li{display:flex;align-items:center;gap:10px;min-height:38px;padding:4px 12px 4px 6px;border-radius:12px;background:#f5f4fb;font:600 15px Inter,sans-serif;color:#1d1b3a}.dk-lb li.me{background:#dcd6ff}
.dk-lb i{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font:700 13.5px "Space Grotesk",sans-serif;color:#5a567e}.dk-lb li:nth-child(1) i{background:#ffc93a;color:#5a3a00}.dk-lb li:nth-child(2) i{background:#cfd6e4;color:#38405a}.dk-lb li:nth-child(3) i{background:#e8a878;color:#4f2508}
.dk-lb span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dk-lb b{font:700 17px "Space Grotesk",sans-serif;font-variant-numeric:tabular-nums}
@media(max-width:480px){.dk-mt{gap:12px}.dk-mt canvas{width:70px;height:70px}.dk-sk{grid-template-columns:repeat(3,1fr)}}
@media(max-height:460px){.dk-top{min-height:0;padding-top:4px;padding-bottom:4px}.dk-ib{width:38px;height:38px}.dk-card{padding:14px 18px;gap:8px}.dk-card .n{font-size:36px}.dk .dk-b{height:42px}.dk .dk-b.g{height:38px}}
@media(min-width:900px){.dk-g{grid-template-columns:repeat(5,1fr)}}@media(max-width:480px){.dk-t{font-size:17px}.dk.in [data-d=mute]{display:none}}
@media(prefers-reduced-motion:reduce){.dk-a canvas{transition:none}}`;
const IC={x:'<path d="M6 6l12 12M18 6L6 18"/>',back:'<path d="M15 5l-7 7 7 7"/>',pause:'<path d="M9 5v14M15 5v14"/>',on:'<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',off:'<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500z"/><path d="M16 10l5 5M21 10l-5 5"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;

function create(o){
  if(!document.getElementById('dkCss')){const s=document.createElement('style');s.id='dkCss';s.textContent=CSS;document.head.appendChild(s);}
  const el=document.createElement('div');el.className='dk';el.setAttribute('data-noi18n','');el.innerHTML=`<div class="dk-top"><button type="button" class="dk-ib" data-d="back"></button><span class="dk-t"></span><span class="dk-sc" hidden><span data-s="now">0</span><small data-s="best"></small></span><span class="dk-gem"></span><button type="button" class="dk-ib" data-d="pause" hidden>${svg('pause')}</button><button type="button" class="dk-ib" data-d="mute"></button></div><div class="dk-menu"></div><div class="dk-play" hidden><canvas></canvas><div class="dk-ov" hidden></div></div>`;
  o.root.appendChild(el);const $=s=>el.querySelector(s),menu=$('.dk-menu'),play=$('.dk-play'),cv=$('.dk-play>canvas'),ctx=cv.getContext('2d',{alpha:false}),ov=$('.dk-ov'),sNow=$('[data-s=now]'),sBest=$('[data-s=best]');
  let isOpen=false,def=null,G=null,raf=0,last=0,score=0,scale=1,parts=[],floats=[],overAt=0,cardAt=0,record=false,depth=0,active=0,touched=0,gain=null;
  const E={W:400,H:640,state:'idle',skin:{a:0,b:0},
    layer(w,h,f){const c=document.createElement('canvas'),s=scale;c.width=Math.max(1,Math.ceil(w*s));c.height=Math.max(1,Math.ceil(h*s));c._s=s;c._w=w;c._h=h;const x=c.getContext('2d');x.scale(s,s);f(x);return c;},
    sprite(w,h,f){return E.layer(w,h,c=>{c.translate(w/2,h/2);f(c);});},S:c=>c._s,put(c,l,x,y){c.drawImage(l,x,y,l.width/l._s,l.height/l._s);},spr(c,l,x,y,k){k=k||1;const w=l.width/l._s*k,h=l.height/l._s*k;c.drawImage(l,x-w/2,y-h/2,w,h);},
    set(n){score=n;sNow.textContent=n;},add(n){E.set(score+n);},
    puff(x,y,col,n){for(let i=0;i<n&&parts.length<160;i++){const a=rand(0,TAU),v=rand(40,190);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,t:0,l:rand(.3,.6),r:rand(2,5),col});}},
    float(s,x,y,col){if(floats.length>12)floats.shift();floats.push({s,x:clamp(x,30,E.W-30),y:Math.max(24,y),t:0,col});},
    over(){if(E.state!=='play')return;E.state='over';overAt=performance.now();SFX.over();keep();}};
  /* a round has ended (or was left): record, gems, mission progress, leaderboard */
  function keep(){const prev=save.best[def.id]||0,s=today(),id=def.id;gain=reward(id,score,active,prev);save.gem+=gain.n;s.t+=active;if(active>=3||score>0){s.r++;s.g[id]=(s.g[id]||0)+1;}s.hi[id]=Math.max(s.hi[id]||0,score);if(score>prev)s.rec[id]=1;active=0;syncSoon();
    record=score>0&&score>(save.best[def.id]||0);if(record)save.best[def.id]=score;putSave();lbNote(def.id,score);best();if(o.onSave)o.onSave(save);}
  function best(){const b=save.best[def.id]||0;sBest.textContent=b?L('Kỷ lục ','Best ')+b:'';}
  /* logical size from the screen shape; only taken when a round starts, so turning the phone mid-round just rescales */
  function shape(){const w=play.clientWidth||400,h=play.clientHeight||640;if(def.wide&&w>h){E.H=400;E.W=Math.round(clamp(400*w/h,560,800));}else{E.W=400;E.H=Math.round(clamp(400*h/w,560,820));}}
  function fit(){const w=play.clientWidth,h=play.clientHeight;if(!w||!h)return;const k=Math.min(w/E.W,h/E.H),d=Math.min(2,window.devicePixelRatio||1);scale=k*d;const W=Math.round(E.W*scale),H=Math.round(E.H*scale);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}cv.style.width=E.W*k+'px';cv.style.height=E.H*k+'px';}
  function paint(){if(!G)return;const c=ctx;c.setTransform(scale,0,0,scale,0,0);c.globalAlpha=1;c.setLineDash([]);G.draw(c);
    for(const p of parts){c.globalAlpha=1-p.t/p.l;c.fillStyle=p.col;c.beginPath();c.arc(p.x,p.y,p.r,0,TAU);c.fill();}
    for(const f of floats){c.globalAlpha=Math.min(1,2.4-f.t*2.6);text(c,f.s,f.x,f.y-f.t*46,20,f.col);}c.globalAlpha=1;}
  function tick(dt){/* one frame of game time, cut into steps of at most 1/60 s */let n=Math.max(1,Math.ceil(dt*60-.01));const h=dt/n;
    while(n--){if(E.state==='play')G.update(h);if(G.anim)G.anim(h);for(const p of parts){p.t+=h;p.vy+=420*h;p.x+=p.vx*h;p.y+=p.vy*h;}for(const f of floats)f.t+=h;}
    if(parts.length)parts=parts.filter(p=>p.t<p.l);if(floats.length)floats=floats.filter(f=>f.t<.9);}
  function frame(now){raf=0;if(!isOpen||!G)return;const dt=clamp((now-last)/1000,0,.1);last=now;if(E.state==='play'&&now-touched<15000)active+=dt;tick(dt);paint();
    if(E.state==='over'&&performance.now()-overAt>650){showOver();return;}if(E.state==='play'||E.state==='over')go();}
  function go(){if(!raf)raf=requestAnimationFrame(frame);}
  function card(html,wide){ov.innerHTML=`<div class="dk-card${wide?' w':''}">${html}</div>`;ov.hidden=false;cardAt=performance.now();}
  function build(){shape();fit();parts=[];floats=[];score=0;active=0;record=false;sNow.textContent='0';best();E.state='ready';E.skin=skinOf(def.id);G=def.make(E);paint();}
  function skinOf(id){const s=save.skin[id]||{},f=k=>A.SKINS[id]&&A.SKINS[id][k]&&s[k]>0&&s[k]<A.SKINS[id][k].l.length&&owns(id,k,s[k]|0)?s[k]|0:0;return{a:f('a'),b:f('b')};}
  function openGame(id,quiet){def=GAMES.find(g=>g.id===id);if(!def)return;sub='';menu.hidden=true;play.hidden=false;$('.dk-sc').hidden=false;$('.dk-t').textContent=L(...def.n);bar();gems();if(!quiet)push(2);build();
    ready();}
  const row=()=>`<div class="dk-row"><button type="button" class="dk-b g" data-d="board">🏆 ${L('Bảng xếp hạng','Leaderboard')}</button>${A.SKINS[def.id]?`<button type="button" class="dk-b g" data-d="skin">🎨 Skin</button>`:''}</div>`;
  function ready(){$('[data-d=pause]').hidden=true;card(`<h3>${L(...def.n)}</h3><p>${L(...def.how)}</p>${matchMedia('(pointer:fine)').matches?`<p class="k">${L('Trên máy tính: dùng chuột, phím mũi tên hoặc phím cách.','On a computer: mouse, arrow keys or space bar.')}</p>`:''}<button type="button" class="dk-b" data-d="go">${L('Chơi','Play')}</button>${row()}`);}
  /* back from the leaderboard or the skins: the finished round is still there unless a skin was picked */
  function home(){sub='';if(E.state==='over')showOver();else ready();}
  let sub='';
  let tryOn=-1;
  function skins(k){const S=A.SKINS[def.id];if(!S)return;k=S[k]?k:'a';sub='skin';tryOn=-1;
    card(`<h3>Skin</h3><span class="bal"></span>${S.b?`<div class="dk-seg" role="group">${['a','b'].map(x=>`<button type="button" data-tab="${x}" aria-pressed="${x===k}">${L(...S[x].t)}</button>`).join('')}</div>`:''}<div class="dk-sk" data-k="${k}">${S[k].l.map((s,i)=>`<button type="button" data-sk="${k}${i}"><canvas width="240" height="240"></canvas><span>${L(...s.n)}</span><small></small></button>`).join('')}</div><div class="dk-foot"><button type="button" class="dk-b buy" data-d="buy" hidden></button><button type="button" class="dk-b" data-d="home">${L('Xong','Done')}</button></div>`,true);
    ov.querySelectorAll('.dk-sk canvas').forEach((c,i)=>{const x=c.getContext('2d');x.scale(2,2);S[k].l[i].pv(x);});tags();}
  function tags(){const g=ov.querySelector('.dk-sk');if(!g)return;const k=g.dataset.k,cur=skinOf(def.id)[k];ov.querySelector('.bal').innerHTML=GEM+save.gem;
    g.querySelectorAll('[data-sk]').forEach((b,i)=>{const o=owns(def.id,k,i),t=b.querySelector('small');b.setAttribute('aria-pressed',String(i===cur));b.classList.toggle('lock',!o);b.classList.toggle('try',i===tryOn);t.className=o?'ok':'';t.innerHTML=i===cur?L('Đang dùng','In use'):o?L('Đã có','Owned'):GEM+PRICE[k][i];});
    const b=ov.querySelector('[data-d=buy]'),p=PRICE[k][tryOn];b.hidden=tryOn<0;if(tryOn>=0){b.disabled=save.gem<p;b.innerHTML=save.gem<p?`${L('Còn thiếu','You need')} ${GEM}${p-save.gem}${L('',' more')}`:`${L('Mua','Buy')} ${GEM}${p}`;}}
  function wear(v){const k=v[0],i=+v.slice(1);SFX.tap();if(!owns(def.id,k,i)){tryOn=i;tags();return;}tryOn=-1;save.skin[def.id]=Object.assign(skinOf(def.id),{[k]:i});putSave();syncSoon();build();tags();}
  function purchase(){const g=ov.querySelector('.dk-sk');if(!g||tryOn<0)return;const k=g.dataset.k,i=tryOn;if(!buy(def.id,k,i))return;SFX.win();wear(k+i);}
  async function board(){const id=def.id;sub='board';const show=(html,extra)=>{if(sub==='board'&&def&&def.id===id)card(`<h3>${L('Bảng xếp hạng','Leaderboard')}</h3><p>${L(...def.n)} · Top 10</p>${html}${extra||''}<button type="button" class="dk-b" data-d="home">${L('Quay lại','Back')}</button>`,true);};
    const guest=()=>lbUser()?'':`<p class="k">${L('Đăng nhập rồi chơi để có tên trên bảng. Điểm chơi khi là khách không được tính.','Sign in and play to get on the board. Scores made as a guest do not count.')}</p><button type="button" class="dk-b g" data-d="signin">${L('Đăng nhập','Sign in')}</button>`;
    if(!lbDb()){show(`<p>${L('Bảng xếp hạng cần có mạng. Thử lại sau nhé.','The leaderboard needs a connection. Try again later.')}</p>`);return;}
    show(`<p>${L('Đang tải...','Loading...')}</p>`);try{await lbPush();}catch(_){}
    let rows;try{rows=await lbLoad(id);}catch(e){console.warn('desky board',e);show(`<p>${L('Chưa tải được bảng xếp hạng. Thử lại sau nhé.','Could not load the leaderboard. Try again later.')}</p>`,guest());return;}
    const u=lbUser(),me=u&&(save.lb[u.uid]||{})[id]||0,on=u&&rows.some(r=>r.uid===u.uid);
    show(rows.length?`<ol class="dk-lb">${rows.map((r,i)=>`<li${u&&r.uid===u.uid?' class="me"':''}><i>${i+1}</i><span>${esc(r.n)}${u&&r.uid===u.uid?` (${L('bạn','you')})`:''}</span><b>${r.v}</b></li>`).join('')}</ol>`:`<p>${L('Chưa có ai trên bảng. Hãy là người đầu tiên!','No one is on the board yet. Be the first!')}</p>`,
      guest()+(u&&!on&&rows.length?`<p class="k">${me?L('Điểm cao nhất của bạn: ','Your best: ')+me+L('. Cố thêm để vào top 10 nhé!','. Keep going to reach the top 10!'):L('Chơi một lượt để có tên trên bảng nhé!','Play a round to get on the board!')}</p>`:''));}
  function start(){sub='';ov.hidden=true;if(E.state!=='ready')build();E.state='play';save.plays[def.id]=(save.plays[def.id]||0)+1;touched=performance.now();gain=null;$('[data-d=pause]').hidden=false;last=performance.now();go();}
  function showOver(){$('[data-d=pause]').hidden=true;const b=save.best[def.id]||0;card(`<h3>${record?L('Kỷ lục mới!','New record!'):L('Hết lượt','Game over')}</h3><div class="n">${score}</div>${gain&&gain.n?`<div class="gain"><b>${GEM}+${gain.n}</b><span>${[gain.t&&L('Chơi lâu +','Time +')+gain.t,gain.p&&L('Điểm +','Score +')+gain.p,gain.k&&L('Kỷ lục +','Record +')+gain.k].filter(Boolean).join(' · ')}</span></div>`:''}${record?`<span class="r">${L('Giỏi quá!','Well done!')}</span>`:`<p>${L('Kỷ lục của bạn: ','Your best: ')}${b}</p>`}<button type="button" class="dk-b" data-d="go">${L('Chơi lại','Play again')}</button>${row()}<button type="button" class="dk-b g" data-d="menu">${L('Chọn game khác','Other games')}</button>`);}
  function pause(){if(E.state!=='play')return;E.state='pause';cancelAnimationFrame(raf);raf=0;drop();$('[data-d=pause]').hidden=true;card(`<h3>${L('Tạm dừng','Paused')}</h3><button type="button" class="dk-b" data-d="resume">${L('Chơi tiếp','Resume')}</button><button type="button" class="dk-b g" data-d="again">${L('Chơi lại từ đầu','Restart')}</button><button type="button" class="dk-b g" data-d="menu">${L('Chọn game khác','Other games')}</button>`);}
  function resume(){if(E.state!=='pause')return;ov.hidden=true;$('[data-d=pause]').hidden=false;E.state='play';last=performance.now();go();}
  function leave(){sub='';if(def&&(E.state==='play'||E.state==='pause'))keep();cancelAnimationFrame(raf);raf=0;E.state='idle';G=null;def=null;drop();}
  function gems(){$('.dk-gem').innerHTML=GEM+save.gem;$('.dk-gem').hidden=!!def;}
  function showMenu(){leave();if(account())sync().then(fresher);gems();play.hidden=true;ov.hidden=true;$('.dk-sc').hidden=$('[data-d=pause]').hidden=true;menu.hidden=false;$('.dk-t').textContent='';bar();
    menu.innerHTML=`<div class="dk-in"><div class="dk-hi"><h2>Desky</h2><p>${L('10 game nhỏ, nhẹ máy, chơi lúc nào cũng được.','10 little games, light and quick, any time you like.')}</p></div><div class="dk-g">${GAMES.map(g=>`<button type="button" class="dk-a" data-g="${g.id}"><canvas width="300" height="300"></canvas><b>${L(...g.n)}</b>${save.best[g.id]?`<small class="b">${L('Kỷ lục ','Best ')}${save.best[g.id]}</small>`:`<small>${L(...g.s)}</small>`}</button>`).join('')}${tile()}</div></div>`;
    menu.querySelectorAll('canvas').forEach((c,i)=>{const x=c.getContext('2d');x.scale(1.5,1.5);(GAMES[i]?GAMES[i].icon:misIcon)(x);});}
  /* the 11th tile: daily missions */
  function misIcon(c){c.fillStyle=vgrad(c,0,200,'#ffd76a','#ff8f4d');c.fillRect(0,0,200,200);box(c,38,26,110,150,14,'#fff');box(c,66,16,54,24,9,'#5b45e0');for(let i=0;i<3;i++){const y=62+i*36;dot(c,62,y+8,11,i<2?'#3ddc84':'#e0def0');if(i<2){c.strokeStyle='#fff';c.lineWidth=4;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(57,y+8);c.lineTo(61,y+12);c.lineTo(68,y+4);c.stroke();}box(c,82,y+3,50,10,5,'#d3d0ea');}
    poly(c,[122,118,170,118,188,142,146,190,104,142],'#22c7e8');poly(c,[122,118,170,118,188,142,104,142],'#8df0ff');poly(c,[132,142,160,142,146,190],'#5fe0f7');poly(c,[146,118,160,142,132,142],'#d9fbff');}
  function tile(){const s=today(),n=canClaim();return`<button type="button" class="dk-mt" data-d="mis"><canvas width="300" height="300"></canvas><span><b>${L('Nhiệm vụ','Missions')}</b><small>${L(`Đã nhận ngọc ${s.c.length}/5`,`${s.c.length}/5 claimed`)}</small></span>${n?`<em>${L('Nhận','Claim')} (${n})</em>`:''}</button>`;}
  function missionsView(){if(sub!=='mis')push(2);sub='mis';putSave();bar();gems();const s=today(),m=missions(s.d);menu.innerHTML=`<div class="dk-mh"><h2>${L('Nhiệm vụ hôm nay','Today\'s missions')}</h2><p>${L('Qua 12 giờ đêm sẽ có nhiệm vụ mới. Nhớ bấm Nhận trước khi hết ngày.','New missions arrive at midnight. Claim your gems before the day ends.')}</p></div><ul class="dk-ms">${m.map((q,i)=>{const v=Math.min(q.max,q.at(s)),ok=v>=q.max,c=s.c.includes(i);
      return`<li><i>${q.ic}</i><b>${q.n}</b><div class="p"><u><s style="width:${v/q.max*100}%"></s></u>${v}/${q.max}</div><div class="a"><span>${GEM}${q.gem}</span>${c?`<span class="dn">${L('Đã nhận','Claimed')} ✓</span>`:ok?`<button type="button" class="go" data-cl="${i}">${L('Nhận','Claim')}</button>`:`<button type="button" ${q.g?`data-g="${q.g}"`:'data-d="menu"'}>${L('Chơi','Play')}</button>`}</div></li>`;}).join('')}</ul>`;}
  /* another device's gems or skins arrived */
  function fresher(){if(!isOpen)return;gems();if(sub==='mis')missionsView();else if(!def){const y=menu.scrollTop;showMenu();menu.scrollTop=y;}else if(sub==='skin')tags();}
  function bar(){const b=$('[data-d=back]'),m=$('[data-d=mute]'),i=def||sub==='mis';el.classList.toggle('in',!!def);b.innerHTML=svg(i?'back':'x');b.setAttribute('aria-label',i?L('Quay lại Desky','Back to Desky'):L('Thoát','Exit'));m.innerHTML=svg(save.mute?'off':'on');m.setAttribute('aria-label',save.mute?L('Bật tiếng','Sound on'):L('Tắt tiếng','Sound off'));$('[data-d=pause]').setAttribute('aria-label',L('Tạm dừng','Pause'));}
  /* the phone's Back goes game -> Desky -> TheArena */
  function push(n){if(depth>=n)return;depth=n;try{history.pushState({dk:n},'');}catch(_){}}
  function up(){if(depth)history.back();else if(def)showMenu();else shut();}
  addEventListener('popstate',e=>{if(!isOpen)return;const n=e.state&&e.state.dk||0;if(n>=depth)return;depth=n;if(n===0)shut();else if(def||sub==='mis')showMenu();});
  el.addEventListener('click',e=>{const g=e.target.closest('[data-g]'),b=e.target.closest('[data-d]');unlock();if(g){SFX.tap();openGame(g.dataset.g);return;}const cl=e.target.closest('[data-cl]');if(cl){const n=claim(+cl.dataset.cl);if(n){SFX.coin();putSave();syncSoon();missionsView();}return;}const tb=e.target.closest('[data-tab]'),sk=e.target.closest('[data-sk]');if(tb){skins(tb.dataset.tab);return;}if(sk){wear(sk.dataset.sk);return;}if(!b)return;const k=b.dataset.d;
    if(k==='mis')missionsView();else if(k==='buy')purchase();else if(k==='back'&&sub&&def)home();else if(k==='back'||k==='menu')up();else if(k==='board')board();else if(k==='skin')skins('a');else if(k==='home')home();else if(k==='signin'){location.hash='#sign-in';}else if(k==='go')start();else if(k==='resume')resume();else if(k==='again'){keep();E.state='idle';start();}else if(k==='pause')pause();else if(k==='mute'){save.mute=!save.mute;putSave();unlock();bar();}});

  /* ---- input ---- */
  let ptr=null;
  const xy=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)/r.width*E.W,(e.clientY-r.top)/r.height*E.H];};
  function drop(){ptr=null;}
  play.addEventListener('pointerdown',e=>{if(e.target.closest('.dk-ov')||E.state!=='play'||ptr||e.button>0)return;e.preventDefault();unlock();touched=performance.now();const[x,y]=xy(e);ptr={id:e.pointerId,x,y,ax:x,ay:y,sw:false};try{play.setPointerCapture(e.pointerId);}catch(_){}if(G.down)G.down(x,y);});
  play.addEventListener('pointermove',e=>{if(E.state!=='play'||!G)return;touched=performance.now();const[x,y]=xy(e),touch=e.pointerType!=='mouse';if(ptr&&ptr.id!==e.pointerId)return;
    if(G.move)G.move(x,y,{down:!!ptr,touch,dx:ptr?x-ptr.x:0,dy:ptr?y-ptr.y:0});if(!ptr)return;ptr.x=x;ptr.y=y;
    if(G.swipe&&!(ptr.sw&&!def.many)){const dx=x-ptr.ax,dy=y-ptr.ay,A=Math.abs(dx),B=Math.abs(dy);if(Math.max(A,B)>(def.many?20:26)){G.swipe(A>B?(dx>0?'right':'left'):(dy>0?'down':'up'));ptr.sw=true;ptr.ax=x;ptr.ay=y;}}});
  const end=e=>{if(!ptr||ptr.id!==e.pointerId)return;const p=ptr;ptr=null;if(G&&G.up&&E.state==='play')G.up(p.x,p.y);};
  play.addEventListener('pointerup',end);play.addEventListener('pointercancel',end);play.addEventListener('contextmenu',e=>e.preventDefault());play.addEventListener('touchmove',e=>{if(!e.target.closest('.dk-ov'))e.preventDefault();},{passive:false});
  const KM={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',Space:'a',Enter:'a'};
  addEventListener('keydown',e=>{if(!isOpen||e.ctrlKey||e.metaKey||e.altKey||e.target.closest&&e.target.closest('input,textarea,.upd'))return;
    if(e.code==='Escape'){e.preventDefault();e.stopPropagation();if(E.state==='play')pause();else if(E.state==='pause')resume();else if(sub)home();else up();return;}
    const k=KM[e.code];if(!k||!def)return;e.stopPropagation();if(E.state!=='play'&&e.target.closest&&e.target.closest('.dk button'))return;e.preventDefault();unlock();touched=performance.now();
    if(E.state==='play'){if(G.key&&(!e.repeat||k==='left'||k==='right'))G.key(k,true);}else if(k==='a'&&!e.repeat&&performance.now()-cardAt>350){if(E.state==='pause')resume();else if(!ov.hidden&&!sub)start();}},true);
  addEventListener('keyup',e=>{const k=KM[e.code];if(isOpen&&k&&G&&G.key)G.key(k,false);},true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});addEventListener('blur',()=>{if(isOpen)pause();});
  function re(){if(!isOpen||!def||!G)return;fit();if(E.state==='ready'&&!sub){build();}else paint();}
  if(window.ResizeObserver)new ResizeObserver(re).observe(play);else addEventListener('resize',re);

  if(window.NexusData&&window.NexusData.on)window.NexusData.on('user',()=>{if(isOpen&&!def)fresher();});
  function open(){if(isOpen)return;isOpen=true;loadSave();el.hidden=false;depth=0;push(1);showMenu();menu.scrollTop=0;lbPush().catch(()=>{});sync().then(ok=>ok&&fresher());}
  function shut(){if(!isOpen)return;leave();isOpen=false;sync();depth=0;if(o.onSave)o.onSave(save);if(o.onExit)o.onExit();}
  return{open,close(){shut();},setPaused(v){if(v)pause();},_dbg:{missions,today,mergeSave,reward,sync,get active(){return active;},set active(v){active=v;},E,GAMES,openGame,start,tick,paint,get G(){return G;},get score(){return score;},get save(){return save;}}};
}
window.Desky={create,icons:GAMES.map(g=>g.icon),names:GAMES.map(g=>g.n)};
})();
