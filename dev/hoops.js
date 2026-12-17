/* Rim Rush: 3D basketball for Nexus.
   Single player 1v1, 2v2, 3v3, 5v5 against AI with 4 difficulty levels.
   Online 1v1, 2v2, 3v3: players walk into the ring at a desk in the lobby.
   4-minute matches, MVP and box score after each match, diamonds buy player upgrades.
   Needs THREE r128 as a global. Exposes window.SlamZone.create(opt). */
(function(){
'use strict';
const T=window.THREE;
const GAME='RIM RUSH';
const L=(vi,en)=>window.NexusI18n&&window.NexusI18n.lang==='en'?en:vi;
const LL=a=>L(a[0],a[1]);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],hyp=Math.hypot;
const angD=(a,b)=>{let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;};
const lerpA=(a,b,k)=>a+angD(b,a)*k;
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const sm=t=>{t=clamp(t,0,1);return t*t*t*(t*(t*6-15)+10);};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lin=c=>new T.Color(c).convertSRGBToLinear();
const gauss=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};

/* court in metres: length along X (-14..14), width along Z (-7.5..7.5). Team 0 attacks +X, team 1 attacks -X */
const CL=14,CW=7.5,RIMX=12.425,RIMY=3.05,RIMR=.225,BBX=12.8,TPR=6.75,TPZ=6.6,BR=.12;
const rimX=team=>team===0?RIMX:-RIMX;

/* ---------- players: real names, original 3D models ---------- */
const HEROES=[
 {id:'curry',n:'Curry',full:'Stephen Curry',num:30,pos:'PG',h:1.88,skin:'#c08a63',hair:'#1a1310',hs:'short',
  tag:['Xạ thủ 3 điểm số 1','The best 3-point shooter'],
  s:{spd:84,sh3:97,mid:90,fin:80,dnk:42,hnd:93,stl:72,blk:28,reb:45,pas:88},
  ab:{k:'rain',n:['Mưa 3 điểm','Three rain'],d:['8 giây: ném xa chuẩn hơn hẳn, vạch xanh rộng gấp đôi.','8 s: deep shots far more accurate, green window twice as wide.'],dur:8,cd:28}},
 {id:'jordan',n:'Jordan',full:'Michael Jordan',num:23,pos:'SG',h:1.98,skin:'#5b3a29',hair:'#0d0907',hs:'bald',
  tag:['Bay người úp rổ, toàn diện','Flying dunker, does it all'],
  s:{spd:90,sh3:72,mid:93,fin:94,dnk:97,hnd:88,stl:86,blk:55,reb:58,pas:78},
  ab:{k:'fly',n:['Bay lượn','Air time'],d:['Cú úp rổ tiếp theo bay từ tận vạch ném phạt và gần như không thể chặn.','Your next dunk takes off from the free-throw line and is almost unblockable.'],dur:10,cd:26}},
 {id:'kobe',n:'Kobe',full:'Kobe Bryant',num:24,pos:'SG',h:1.98,skin:'#6b4630',hair:'#120c09',hs:'buzz',
  tag:['Ngả người ném, sát thủ cuối trận','Fadeaway killer, clutch'],
  s:{spd:86,sh3:84,mid:96,fin:88,dnk:86,hnd:90,stl:80,blk:45,reb:52,pas:76},
  ab:{k:'fade',n:['Sát thủ','Mamba mode'],d:['8 giây: bị kèm sát vẫn ném chuẩn như không ai kèm.','8 s: contested shots go in like open ones.'],dur:8,cd:26}},
 {id:'lebron',n:'LeBron',full:'LeBron James',num:6,pos:'SF',h:2.06,skin:'#5a3826',hair:'#140d09',hs:'buzz',beard:1,
  tag:['Xe tăng toàn năng','All-round freight train'],
  s:{spd:85,sh3:76,mid:80,fin:95,dnk:92,hnd:85,stl:72,blk:68,reb:78,pas:95},
  ab:{k:'tank',n:['Xe tăng','Freight train'],d:['6 giây: lao vào rổ không ai cướp được bóng, chạy nhanh hơn.','6 s: nobody can steal from you and you run faster.'],dur:6,cd:24}},
 {id:'shaq',n:'Shaq',full:"Shaquille O'Neal",num:34,pos:'C',h:2.16,skin:'#4a2e20',hair:'#0d0907',hs:'bald',
  tag:['Trung phong khổng lồ, úp rổ rung bảng','Giant center, rim-rattling dunks'],
  s:{spd:62,sh3:20,mid:42,fin:90,dnk:97,hnd:55,stl:50,blk:93,reb:95,pas:60},
  ab:{k:'quake',n:['Rung bảng','Backboard quake'],d:['8 giây: úp rổ chắc chắn vào, chặn bóng mạnh gấp rưỡi.','8 s: dunks always go in, blocks are 50% stronger.'],dur:8,cd:26}},
 {id:'giannis',n:'Giannis',full:'Giannis Antetokounmpo',num:34,pos:'PF',h:2.11,skin:'#6a4532',hair:'#120c09',hs:'short',
  tag:['Sải chân dài, lao rổ cực nhanh','Long strides, unstoppable drives'],
  s:{spd:88,sh3:55,mid:62,fin:93,dnk:96,hnd:78,stl:70,blk:83,reb:87,pas:72},
  ab:{k:'stride',n:['Sải chân','Euro strides'],d:['6 giây: chạy nhanh hơn 30%, úp rổ từ 5 m.','6 s: 30% faster, dunks from 5 m.'],dur:6,cd:24}},
 {id:'kyrie',n:'Kyrie',full:'Kyrie Irving',num:11,pos:'PG',h:1.88,skin:'#8a5a3c',hair:'#120c09',hs:'short',beard:1,
  tag:['Rê bóng ảo diệu','Handles wizard'],
  s:{spd:88,sh3:87,mid:89,fin:93,dnk:48,hnd:99,stl:70,blk:30,reb:40,pas:80},
  ab:{k:'ankle',n:['Bẻ cổ chân','Ankle breaker'],d:['8 giây: mỗi động tác qua người đều làm đối thủ ngã.','8 s: every dribble move drops your defender.'],dur:8,cd:26}},
 {id:'durant',n:'Durant',full:'Kevin Durant',num:35,pos:'SF',h:2.08,skin:'#5e3b28',hair:'#120c09',hs:'buzz',
  tag:['Cao, ném đâu vào đó','Tall, scores from anywhere'],
  s:{spd:80,sh3:91,mid:96,fin:86,dnk:80,hnd:83,stl:62,blk:70,reb:68,pas:72},
  ab:{k:'snipe',n:['Không thể chặn','Unblockable'],d:['8 giây: cú ném không bị chặn, ném tầm trung gần như chắc vào.','8 s: your shots cannot be blocked, mid-range is near automatic.'],dur:8,cd:26}},
 {id:'iverson',n:'Iverson',full:'Allen Iverson',num:3,pos:'PG',h:1.83,skin:'#5b3a29',hair:'#0d0907',hs:'rows',
  tag:['Nhanh như chớp, cướp bóng giỏi','Lightning quick thief'],
  s:{spd:97,sh3:78,mid:85,fin:87,dnk:38,hnd:96,stl:94,blk:20,reb:35,pas:74},
  ab:{k:'flash',n:['Tia chớp','Lightning'],d:['6 giây: nhanh hơn 40%, cướp bóng gần như chắc ăn.','6 s: 40% faster, steals almost always work.'],dur:6,cd:24}},
 {id:'rodman',n:'Rodman',full:'Dennis Rodman',num:91,pos:'PF',h:2.01,skin:'#5b3a29',hair:'#38d5ff',hs:'short',
  tag:['Vua bóng bật bảng, phòng ngự lì','Rebound king, pest defender'],
  s:{spd:80,sh3:28,mid:42,fin:70,dnk:72,hnd:55,stl:88,blk:76,reb:99,pas:65},
  ab:{k:'glass',n:['Bá chủ bảng','Glass cleaner'],d:['10 giây: tự hút bóng bật bảng trong 4 m, cướp bóng tốt hơn.','10 s: pulls in every rebound within 4 m, better steals.'],dur:10,cd:26}},
 {id:'lamelo',n:'LaMelo',full:'LaMelo Ball',num:1,pos:'PG',h:2.01,skin:'#7a4e34',hair:'#d8b46a',hs:'short',
  tag:['Chuyền bóng ảo diệu, ném xa','Flashy passer, deep range'],
  s:{spd:87,sh3:86,mid:80,fin:84,dnk:62,hnd:94,stl:74,blk:35,reb:62,pas:98},
  ab:{k:'dime',n:['Đường chuyền thần sầu','Magic dimes'],d:['8 giây: đường chuyền không ai cắt được, đồng đội nhận bóng ném chuẩn hơn hẳn.','8 s: your passes cannot be picked off and teammates shoot far better off them.'],dur:8,cd:24}},
 {id:'bramah',n:'Bramah',full:'AJ Bramah',num:2,pos:'SG',h:1.91,skin:'#5e3b28',hair:'#120c09',hs:'short',
  tag:['Nghệ sĩ úp rổ đường phố','Streetball dunk artist'],
  s:{spd:91,sh3:70,mid:74,fin:88,dnk:98,hnd:86,stl:72,blk:48,reb:55,pas:70},
  ab:{k:'fly',n:['Úp rổ đường phố','Street flight'],d:['Cú úp rổ tiếp theo bay từ tận vạch ném phạt và gần như không thể chặn.','Your next dunk takes off from the free-throw line and is almost unblockable.'],dur:10,cd:24}},
 {id:'luka',n:'Luka',full:'Luka Dončić',num:77,pos:'PG',h:2.01,skin:'#e6bf9e',hair:'#5a3d24',hs:'short',beard:1,
  tag:['Lùi bước ném 3, thông minh','Step-back maestro, high IQ'],
  s:{spd:76,sh3:90,mid:92,fin:89,dnk:55,hnd:93,stl:72,blk:40,reb:80,pas:94},
  ab:{k:'fade',n:['Phù thủy lùi bước','Step-back wizard'],d:['8 giây: bị kèm sát vẫn ném chuẩn như không ai kèm.','8 s: contested shots go in like open ones.'],dur:8,cd:26}},
 {id:'morant',n:'Morant',full:'Ja Morant',num:12,pos:'PG',h:1.88,skin:'#5b3a29',hair:'#120c09',hs:'rows',
  tag:['Bay cao, lao rổ cực nhanh','High flyer, explosive drives'],
  s:{spd:96,sh3:72,mid:78,fin:94,dnk:88,hnd:92,stl:74,blk:38,reb:52,pas:84},
  ab:{k:'stride',n:['Cất cánh','Liftoff'],d:['6 giây: chạy nhanh hơn 30%, úp rổ từ 5 m.','6 s: 30% faster, dunks from 5 m.'],dur:6,cd:24}},
 {id:'secret',n:'Bí Mật',full:'Bí Mật',num:0,pos:'SF',h:2.03,skin:'#7a4e34',hair:'#ff4d00',hs:'short',lock:1,
  tag:['Cầu thủ bí ẩn của Gói Siêu Sao','The mystery player from the Superstar Pack'],
  s:{spd:94,sh3:94,mid:94,fin:94,dnk:94,hnd:94,stl:90,blk:88,reb:88,pas:92},
  ab:{k:'meteor',n:['Thiên Thạch Lửa','Fire Meteor'],d:['Đang cầm bóng: bay lên xoay 360 độ, ném quả bóng lửa bể nát bảng rổ, tính 10 điểm. Chỉ dùng được 1 lần mỗi trận.','With the ball: leap, spin 360°, hurl a flaming ball that shatters the backboard for 10 points. Once per match.'],dur:1,cd:999}},
 {id:'wemby',n:'Wembanyama',full:'Victor Wembanyama',num:1,pos:'C',h:2.24,skin:'#3d271b',hair:'#0d0907',hs:'short',
  tag:['Khổng lồ chặn bóng, ném được 3','Giant shot-blocker who shoots threes'],
  s:{spd:78,sh3:80,mid:82,fin:88,dnk:90,hnd:72,stl:70,blk:99,reb:90,pas:66},
  ab:{k:'quake',n:['Người ngoài hành tinh','Alien wingspan'],d:['8 giây: úp rổ chắc chắn vào, chặn bóng mạnh gấp rưỡi.','8 s: dunks always go in, blocks are 50% stronger.'],dur:8,cd:26}},
];
const HMAP={};HEROES.forEach(h=>HMAP[h.id]=h);
const UPG=[
 {k:'sh',n:['Ném rổ','Shooting'],st:['sh3','mid']},
 {k:'sp',n:['Tốc độ, rê bóng','Speed, handles'],st:['spd','hnd']},
 {k:'at',n:['Lên rổ, úp rổ','Finishing'],st:['fin','dnk']},
 {k:'df',n:['Phòng thủ','Defense'],st:['stl','blk','reb']}];
const UCOST=[80,150,250,400,600,850,1150];const UMAX=UCOST.length;
const STATN={spd:['Tốc độ','Speed'],sh3:['3 điểm','3-pt'],mid:['Tầm trung','Mid'],fin:['Lên rổ','Layup'],dnk:['Úp rổ','Dunk'],hnd:['Rê bóng','Handles'],stl:['Cướp bóng','Steal'],blk:['Chặn','Block'],reb:['Bắt bóng bật','Rebound'],pas:['Chuyền','Pass']};
const DIFF=[
 {n:['Dễ','Easy'],d:['Máy chơi chậm, ném hay trượt.','Slow AI that misses a lot.'],acc:.74,react:.55,stl:.05,spd:.86,cont:.4,move:.12,blk:.4,sig:.17,gem:1},
 {n:['Vừa','Medium'],d:['Cân bằng.','Balanced.'],acc:.9,react:.36,stl:.12,spd:.95,cont:.68,move:.28,blk:.7,sig:.12,gem:1.4},
 {n:['Khó','Hard'],d:['Máy kèm sát, ném chuẩn.','Tight defense, accurate shots.'],acc:1.02,react:.22,stl:.22,spd:1.01,cont:.9,move:.45,blk:.92,sig:.08,gem:2},
 {n:['Huyền thoại','Legend'],d:['Siêu khó: máy nhanh hơn bạn, kèm cực sát, cướp bóng liên tục, gần như không ném trượt.','Brutal: faster than you, smothering defense, constant steals, almost never misses.'],acc:1.3,react:.03,stl:.62,spd:1.16,cont:1.3,move:.92,blk:1.45,sig:.02,gem:3,legend:1}];
const MATE={acc:.97,react:.25,stl:.16,spd:1,cont:.85,move:.35,blk:.85,sig:.09};
const OPPN=[['Sấm Sét','Thunder'],['Rồng Xanh','Blue Dragons'],['Báo Đêm','Night Panthers'],['Bão Lửa','Firestorm'],['Đại Bàng','Eagles'],['Cá Mập','Sharks']];
const COLS=[['#ffd23f','#1b1b2a'],['#2f7bff','#ffffff']];

/* ---------- save (this device) ---------- */
const SK='slamzone-save';
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
const MISS=[
 {k:'pts',goal:20,gem:40,n:['Ghi 20 điểm trong một trận','Score 20 points in one match']},
 {k:'three',goal:3,gem:30,n:['Ném vào 3 quả 3 điểm','Make 3 three-pointers']},
 {k:'dunk',goal:3,gem:30,n:['Úp rổ 3 lần','Dunk 3 times']},
 {k:'win',goal:1,gem:50,n:['Thắng 1 trận','Win 1 match']},
 {k:'stl',goal:3,gem:30,n:['Cướp bóng 3 lần','Get 3 steals']},
 {k:'ankle',goal:2,gem:40,n:['Làm đối thủ ngã 2 lần','Break 2 ankles']},
 {k:'hard',goal:1,gem:80,n:['Thắng ở mức Khó trở lên','Win on Hard or Legend']},
 {k:'blk',goal:2,gem:30,n:['Chặn bóng 2 lần','Block 2 shots']},
 {k:'ast',goal:4,gem:30,n:['Kiến tạo 4 lần','Get 4 assists']}];
function loadSave(){let s=null;try{s=JSON.parse(localStorage.getItem(SK)||'null');}catch(_){}s=s&&typeof s==='object'?s:{};
  s.dia=Math.max(0,s.dia|0);s.up=s.up||{};if(!HMAP[s.hero])s.hero='curry';s.diff=clamp(s.diff??1,0,3);s.fmt=[1,2,3,5].includes(s.fmt)?s.fmt:3;
  s.st=Object.assign({g:0,w:0,pts:0,mvp:0,hi:0},s.st||{});s.day=s.day||{};s.vol=s.vol??1;return s;}
function dailyFix(s){const d=today();if(s.day.d!==d){const pool=MISS.slice().sort(()=>Math.random()-.5).slice(0,3);s.day={d,gift:false,ms:pool.map(m=>({k:m.k,p:0,c:false}))};}return s.day;}

/* ---------- sound (synthesised, no files) ---------- */
let AC=null,VOL=1;
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();}catch(_){}}if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});return AC;}
function tone(f,d,type,vol,f2,delay){const a=ac();if(!a||!VOL)return;const t=a.currentTime+(delay||0),o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(vol*VOL,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+.02);}
let NB=null;
function noise(d,vol,fq,q,type,delay){const a=ac();if(!a||!VOL)return;if(!NB){NB=a.createBuffer(1,a.sampleRate*2,a.sampleRate);const c=NB.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1;}
  const t=a.currentTime+(delay||0),s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=NB;f.type=type||'bandpass';f.frequency.value=fq;f.Q.value=q||1;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol*VOL,t+Math.min(.08,d*.3));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(a.destination);s.start(t,Math.random());s.stop(t+d+.05);}
const SFX={
 bounce(){tone(150,.13,'sine',.34,62);tone(310,.05,'triangle',.07,180);noise(.05,.1,1100,1.4);},
 swish(){noise(.34,.22,4200,.8,'highpass');noise(.45,.1,2400,1.2,null,.05);noise(.25,.05,7000,.7,'highpass',.12);},
 rim(){tone(520,.45,'triangle',.15,505);tone(1180,.3,'sine',.07,1160);tone(1730,.2,'sine',.04);noise(.07,.12,3200,2);},
 board(){tone(170,.16,'square',.09,105);noise(.08,.14,900,1);tone(95,.18,'sine',.18,60);},
 release(){noise(.16,.06,1600,.9);},
 catch(){noise(.05,.16,2200,1.1);tone(240,.05,'sine',.1,160);},
 tick(){tone(1250,.09,'square',.05);},
 clap(){noise(.05,.11,1500,1.3);noise(.04,.06,2600,1.2,null,.012);},
 squeak(){tone(1900+Math.random()*500,.07,'sine',.035,2600);},
 whistle(){tone(2300,.32,'sine',.13,2350);tone(2600,.32,'sine',.06,2650);},
 buzzer(){tone(233,1.5,'sawtooth',.13);tone(237,1.5,'sawtooth',.1);tone(117,1.5,'square',.07);tone(466,1.4,'sawtooth',.035);},
 cheer(big){noise(big?2.4:1.4,big?.22:.13,900,.35);noise(big?2:1.1,big?.12:.07,2200,.5,null,.05);},
 ooh(){tone(260,.8,'sine',.05,200);noise(.9,.08,700,.6);},
 steal(){tone(420,.08,'square',.08,900);},
 fire(){noise(1.1,.22,700,.5,'lowpass');tone(90,.9,'sawtooth',.05,60);},
 shatter(){noise(1,.4,5200,.6,'highpass');noise(.5,.3,1800,.8);tone(2600,.5,'triangle',.07,1700);tone(3300,.35,'sine',.05,2600,.08);tone(60,.4,'sine',.4,35);},
 slam(){tone(70,.35,'sine',.45,40);noise(.25,.2,300,.5);tone(520,.4,'triangle',.12,480);},
 click(){tone(900,.04,'sine',.06);},
 coin(){tone(1320,.09,'sine',.08);tone(1760,.14,'sine',.08,null,.08);}};

/* ---------- styles ---------- */
const CSS=`
.sz{position:absolute;inset:0;font-family:Inter,system-ui,sans-serif;color:#fff;pointer-events:none;user-select:none;-webkit-user-select:none}
.sz *{box-sizing:border-box}
.sz [hidden]{display:none!important}
.sz button{font:inherit;cursor:pointer}
.sz-scr{position:absolute;inset:0;pointer-events:auto;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 30%,rgba(10,14,28,.35),rgba(4,6,12,.82));overflow:auto;padding:70px 16px 24px}
.sz-box{width:min(980px,100%);display:grid;gap:16px}
.sz-title{font:900 clamp(40px,8vw,84px)/.9 Inter,sans-serif;letter-spacing:-2px;text-align:center;background:linear-gradient(180deg,#fff 10%,#ffd23f 60%,#ff7a1a);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 6px 18px rgba(255,140,30,.35))}
.sz-sub{text-align:center;opacity:.8;font-size:14px;letter-spacing:3px;text-transform:uppercase}
.sz-row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.sz-b{background:#ffd23f;color:#141414;border:0;border-radius:12px;padding:13px 22px;font-weight:800;font-size:16px;box-shadow:0 4px 0 #b8860b;transition:transform .08s}
.sz-b:active{transform:translateY(2px);box-shadow:0 2px 0 #b8860b}
.sz-b.g{background:rgba(255,255,255,.1);color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)}
.sz-b.big{font-size:20px;padding:16px 30px}
.sz-b[disabled]{opacity:.45;cursor:default}
.sz-menu{display:grid;gap:10px;width:min(360px,100%);margin:6px auto}
.sz-menu .sz-b{width:100%;text-align:left;display:flex;justify-content:space-between;align-items:center}
.sz-menu small{font-weight:600;opacity:.7;font-size:12px}
.sz-card{background:rgba(16,20,34,.88);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:16px}
.sz-h{font-weight:900;font-size:22px;margin:0 0 4px}
.sz-seg{display:flex;gap:6px;flex-wrap:wrap}
.sz-seg button{flex:1;min-width:70px;background:rgba(255,255,255,.07);color:#fff;border:1px solid rgba(255,255,255,.15);border-radius:10px;padding:10px 8px;font-weight:800}
.sz-seg button.on{background:#ffd23f;color:#141414;border-color:#ffd23f}
.sz-seg button small{display:block;font-weight:600;font-size:11px;opacity:.75;margin-top:2px}
.sz-heroes{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.sz-hero{background:rgba(255,255,255,.05);border:2px solid transparent;border-radius:12px;padding:10px;text-align:left;color:#fff;display:grid;gap:3px}
.sz-hero.on{border-color:#ffd23f;background:rgba(255,210,63,.12)}
.sz-hero{position:relative}.sz-hero.lk{background:linear-gradient(135deg,rgba(255,106,0,.25),rgba(255,210,63,.08));border-color:rgba(255,106,0,.6)}.sz-hero .lkb{position:absolute;top:6px;right:8px;font-size:16px}
.sz-hero b{font-size:17px}.sz-hero i{font-style:normal;font-size:11px;opacity:.7}
.sz-hero .nm{font:900 26px Inter;opacity:.25;float:right;line-height:1}
.sz-stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:4px 14px;font-size:12px}
.sz-stat{display:grid;grid-template-columns:72px 1fr 26px;gap:6px;align-items:center}
.sz-stat s{display:block;height:6px;border-radius:3px;background:rgba(255,255,255,.12);overflow:hidden;text-decoration:none}
.sz-stat s i{display:block;height:100%;background:linear-gradient(90deg,#ff7a1a,#ffd23f)}
.sz-gem{display:inline-flex;align-items:center;gap:5px;font-weight:900;color:#7df9ff}
.sz-gem:before{content:'';width:12px;height:12px;background:linear-gradient(135deg,#bff,#38d5ff 50%,#1a7cff);transform:rotate(45deg);border-radius:2px;display:inline-block}
.sz-top{position:absolute;right:14px;top:14px;z-index:5;display:flex;gap:8px;align-items:center;pointer-events:auto;background:rgba(10,12,20,.7);padding:8px 12px;border-radius:12px}
.sz-bug{position:absolute;left:50%;top:10px;transform:translateX(-50%);display:flex;align-items:stretch;background:rgba(8,10,18,.88);border-radius:12px;overflow:hidden;box-shadow:0 6px 24px rgba(0,0,0,.4);font-weight:900}
.sz-bug .t{display:flex;align-items:center;gap:8px;padding:6px 12px;font-size:14px}
.sz-bug .t em{font-style:normal;font-size:26px;min-width:36px;text-align:center}
.sz-bug .t i{width:6px;align-self:stretch;margin:-6px 0}
.sz-bug .c{display:grid;justify-items:center;padding:4px 14px;background:rgba(255,255,255,.06);min-width:84px}
.sz-bug .c b{font-size:22px;font-variant-numeric:tabular-nums}.sz-bug .c small{font-size:11px;color:#ffd23f}
.sz-bug .c small.low{color:#ff5a5a}
.sz-bug .c b.red{color:#ff3d3d;text-shadow:0 0 12px #ff1a1a}
.sz-bzr{position:absolute;inset:0;box-shadow:inset 0 0 0 6px #ff1a1a,inset 0 0 120px rgba(255,20,20,.55);opacity:0;transition:opacity .08s}
.sz-bzr.on{opacity:1}
.sz-cine{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .25s;background:linear-gradient(#000 0 9%,transparent 9% 91%,#000 91%),radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.45))}
.sz-cine.on{opacity:1}
.sz-help{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);display:flex;flex-wrap:wrap;gap:4px 10px;justify-content:center;font-size:12px;background:rgba(8,10,18,.6);padding:6px 12px;border-radius:10px;max-width:96vw}
.sz-help span{white-space:nowrap;opacity:.9}.sz-help kbd{font:800 11px Inter;background:#fff;color:#111;border-radius:4px;padding:1px 5px;margin-right:3px}
.sz-me{position:absolute;left:14px;bottom:56px;display:flex;gap:10px;align-items:center;background:rgba(8,10,18,.75);padding:8px 12px 8px 8px;border-radius:14px}
.sz-ab{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font:900 16px Inter;color:#141414;background:conic-gradient(#ffd23f var(--p,100%),rgba(255,255,255,.15) 0);position:relative}
.sz-ab:after{content:'F';position:absolute;inset:5px;border-radius:50%;display:grid;place-items:center;background:#1a1d2b;color:#ffd23f}
.sz-ab.live:after{background:#ffd23f;color:#141414}
.sz-meter{position:absolute;width:12px;height:70px;border-radius:6px;background:rgba(0,0,0,.6);border:2px solid #fff;overflow:hidden;display:none}
.sz-meter i{position:absolute;left:0;right:0;bottom:0;background:#fff}
.sz-meter s{position:absolute;left:0;right:0;background:#3dff7a;opacity:.85}
.sz-pop{position:absolute;left:50%;top:26%;transform:translate(-50%,-50%);font:900 clamp(28px,5vw,54px) Inter;letter-spacing:-1px;text-shadow:0 4px 20px rgba(0,0,0,.6);opacity:0;transition:opacity .2s,transform .2s;white-space:nowrap}
.sz-pop.on{opacity:1;transform:translate(-50%,-50%) scale(1.06)}
.sz-note{position:absolute;left:50%;top:72px;transform:translateX(-50%);font-weight:800;font-size:14px;background:rgba(8,10,18,.75);padding:6px 14px;border-radius:999px;opacity:0;transition:opacity .25s;white-space:nowrap}
.sz-note.on{opacity:1}
.sz-tbl{width:100%;border-collapse:collapse;font-size:13px}
.sz-tbl th,.sz-tbl td{padding:5px 6px;text-align:center;border-bottom:1px solid rgba(255,255,255,.08)}
.sz-tbl th:first-child,.sz-tbl td:first-child{text-align:left}
.sz-tbl tr.me td{color:#ffd23f;font-weight:800}
.sz-mvp{display:flex;gap:14px;align-items:center;background:linear-gradient(90deg,rgba(255,210,63,.25),rgba(255,122,26,.08));border:1px solid rgba(255,210,63,.5);border-radius:14px;padding:12px 16px}
.sz-mvp .k{font:900 34px Inter;color:#ffd23f}
.sz-up{display:grid;grid-template-columns:1fr auto;gap:8px 12px;align-items:center}
.sz-pips{display:flex;gap:4px}.sz-pips i{width:22px;height:8px;border-radius:3px;background:rgba(255,255,255,.15)}.sz-pips i.on{background:#ffd23f}
.sz-touch{position:absolute;inset:0;pointer-events:none}
.sz-joy{position:absolute;left:24px;bottom:24px;width:130px;height:130px;border-radius:50%;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.2);pointer-events:auto;touch-action:none}
.sz-joy i{position:absolute;left:40px;top:40px;width:50px;height:50px;border-radius:50%;background:rgba(255,255,255,.35)}
.sz-tb{position:absolute;right:14px;bottom:18px;display:grid;grid-template-columns:repeat(4,58px);gap:8px;pointer-events:auto}
.sz-tb button{height:58px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(10,12,20,.55);color:#fff;font:800 11px Inter;touch-action:none}
.sz-tb.dk{grid-template-columns:repeat(5,50px);gap:6px}.sz-tb.dk button{height:50px;font-size:9px;line-height:1.05;padding:0 2px}
.sz-tb button.k{background:rgba(255,210,63,.85);color:#141414}
.sz-lobby{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);background:rgba(8,10,18,.8);padding:10px 16px;border-radius:12px;font-weight:700;font-size:14px;text-align:center;pointer-events:auto}
.sz-x{position:absolute;left:14px;top:60px;pointer-events:auto}
@media (max-width:640px){.sz-help{display:none}.sz-bug .t span{display:none}.sz-me{bottom:auto;top:64px;left:8px;padding:4px}}
`;

function create(opt){
const view=opt.view,root=opt.hudRoot,mobile=!!opt.mobile;
let SAVE=loadSave();VOL=SAVE.vol;dailyFix(SAVE);
function saveNow(){try{localStorage.setItem(SK,JSON.stringify(SAVE));}catch(_){}try{opt.onSave&&opt.onSave(SAVE);}catch(_){}}
/* game shop (14 Dec 2026): Superstar Pack unlocks the Secret player while the account owns it; diamonds bought are taken once per account */
const secretOk=()=>{const ND=window.NexusData;return !!(ND&&ND.packs&&ND.packs().rr);};
function paidGift(){const ND=window.NexusData;if(paidGift.busy||!ND||!ND.buyClaim)return;paidGift.busy=1;
  ND.buyClaim('hoops').then(r=>{paidGift.busy=0;if(!r||!r.amt)return;SAVE.dia+=r.amt;if(r.pack&&!G)SAVE.hero='secret';saveNow();SFX.coin();
    const e=document.createElement('div');e.style.cssText='position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:2147483000;background:#121826;color:#fff;border:2px solid #ff6a00;border-radius:16px;padding:16px 22px;font:600 16px Inter,system-ui,sans-serif;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.5);max-width:90vw;cursor:pointer';
    e.innerHTML=`<div style="font-size:34px">${r.pack?'⭐':'💎'}</div><div style="font-size:19px;color:#ffd23f">${r.pack?L('Gói Siêu Sao đã về!','Superstar Pack arrived!'):L('Kim cương đã về!','Diamonds arrived!')}</div><div style="margin-top:6px">+${r.amt.toLocaleString(L('vi-VN','en-US'))} ${L('kim cương','diamonds')} 💎${r.pack?'<br>'+L('Cầu thủ Bí Mật đã mở khoá','The Secret player is unlocked'):''}</div>`;
    document.body.appendChild(e);e.onclick=()=>e.remove();setTimeout(()=>e.remove(),9000);try{if(document.querySelector('.sz-menu'))showMenu();}catch(_){}}).catch(()=>{paidGift.busy=0;});}
const paidOff=window.NexusData&&window.NexusData.on?window.NexusData.on('ent',()=>{paidGift();if(!G&&$('.sz-scr'))try{const sc=$('.sz-scr'),y=sc.scrollTop;if($('.sz-menu'))showMenu();else if($('[data-buy="rr_d200"]'))showShop();sc&&($('.sz-scr').scrollTop=y);}catch(_){}}):null;setTimeout(paidGift,3000);
/* invite code gift (12 Dec 2026): whoever entered a friend's code gets diamonds once per account (NexusRef.claim('hoops')) */
function refGift(){if(refGift.busy||!window.NexusRef)return;refGift.busy=1;
  window.NexusRef.claim('hoops').then(ok=>{refGift.busy=0;if(!ok)return;const n=window.NexusRef.REW.gems||1000;SAVE.dia+=n;saveNow();SFX.coin();
    const e=document.createElement('div');e.style.cssText='position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:2147483000;background:#121826;color:#fff;border:2px solid #ffd23f;border-radius:16px;padding:16px 22px;font:600 16px Inter,system-ui,sans-serif;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.5);max-width:90vw;cursor:pointer';
    e.innerHTML=`<div style="font-size:34px">🎁</div><div style="font-size:19px;color:#ffd23f">${L('Quà mã mời bạn bè','Invite code gift')}</div><div style="margin-top:6px">${L('Bạn nhận','You got')} ${n.toLocaleString(L('vi-VN','en-US'))} ${L('kim cương','diamonds')} 💎</div>`;
    document.body.appendChild(e);e.onclick=()=>e.remove();setTimeout(()=>e.remove(),8000);try{if(document.querySelector('.sz-menu'))showMenu();}catch(_){}}).catch(()=>{refGift.busy=0;});}
addEventListener('nexus-ref',refGift);setTimeout(refGift,3000);
if(!document.getElementById('sz-css')){const st=document.createElement('style');st.id='sz-css';st.textContent=CSS;document.head.appendChild(st);}

/* ---------- renderer ---------- */
const renderer=new T.WebGLRenderer({antialias:!mobile,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobile?1.5:2));
renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
view.appendChild(renderer.domElement);renderer.domElement.style.cssText='width:100%;height:100%;display:block;outline:none';renderer.domElement.tabIndex=0;
const scene=new T.Scene();scene.background=new T.Color(lin('#07080d'));scene.fog=new T.Fog(lin('#07080d'),40,90);
const camera=new T.PerspectiveCamera(42,1,.1,200);camera.position.set(0,10,20);
function resize(){const w=view.clientWidth||innerWidth,h=view.clientHeight||innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
resize();addEventListener('resize',resize);

const mats={};
function mat(c,o){const k=c+JSON.stringify(o||{});if(!mats[k])mats[k]=new T.MeshStandardMaterial(Object.assign({color:lin(c),roughness:.7,metalness:0},o||{}));return mats[k];}
function cvs(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function ctex(c){const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;}

/* ---------- arena ---------- */
scene.add(new T.HemisphereLight(lin('#cfe0ff'),lin('#3a2a1c'),.75));
const sun=new T.DirectionalLight(lin('#fff4e0'),1.1);sun.position.set(6,20,9);scene.add(sun);
const fill=new T.DirectionalLight(lin('#bcd0ff'),.45);fill.position.set(-8,14,-12);scene.add(fill);
scene.add(new T.AmbientLight(lin('#ffffff'),.18));

const PX=64;
function courtTexture(){
  const c=cvs(32*PX,18*PX),g=c.getContext('2d');const X=x=>(x+16)*PX,Z=z=>(z+9)*PX;
  g.fillStyle='#22283a';g.fillRect(0,0,c.width,c.height);
  /* wood planks run along X */
  let seed=5;const r=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let z=-7.5;z<7.5;z+=.12){let x=-14;while(x<14){const len=1.5+r()*3,l=148+r()*24|0;g.fillStyle=`rgb(${l+70},${l+20},${l-55})`;g.fillRect(X(x),Z(z),Math.min(len,14-x)*PX,.12*PX-1);x+=len;}}
  const grd=g.createRadialGradient(X(0),Z(0),50,X(0),Z(0),15*PX);grd.addColorStop(0,'rgba(255,255,255,.06)');grd.addColorStop(1,'rgba(0,0,0,.12)');g.fillStyle=grd;g.fillRect(X(-14),Z(-7.5),28*PX,15*PX);
  /* paint and centre */
  for(const s of[1,-1]){g.fillStyle=s>0?'rgba(47,123,255,.75)':'rgba(255,170,40,.75)';const x0=s>0?X(14-5.8):X(-14);g.fillRect(x0,Z(-2.45),5.8*PX,4.9*PX);}
  g.fillStyle='rgba(20,20,40,.55)';g.beginPath();g.arc(X(0),Z(0),1.8*PX,0,7);g.fill();
  g.strokeStyle='#fff';g.lineWidth=.05*PX;
  g.strokeRect(X(-14),Z(-7.5),28*PX,15*PX);g.beginPath();g.moveTo(X(0),Z(-7.5));g.lineTo(X(0),Z(7.5));g.stroke();
  g.beginPath();g.arc(X(0),Z(0),1.8*PX,0,7);g.stroke();
  for(const s of[1,-1]){const rx=X(s*RIMX);
    g.strokeRect(s>0?X(14-5.8):X(-14),Z(-2.45),5.8*PX,4.9*PX);
    g.beginPath();g.arc(X(s*(14-5.8)),Z(0),1.8*PX,0,7);g.stroke();
    /* three-point line */
    const a=Math.asin(TPZ/TPR),xc=TPR*Math.cos(a);g.beginPath();
    g.moveTo(X(s*14),Z(-TPZ));g.lineTo(X(s*(RIMX-xc)),Z(-TPZ));
    if(s>0)g.arc(rx,Z(0),TPR*PX,Math.PI+a,Math.PI-a,true);else g.arc(rx,Z(0),TPR*PX,-a,a,false);
    g.lineTo(X(s*14),Z(TPZ));g.stroke();
    g.beginPath();g.arc(rx,Z(0),1.25*PX,s>0?Math.PI/2:-Math.PI/2,s>0?Math.PI*1.5:Math.PI/2);g.stroke();}
  g.save();g.translate(X(0),Z(0));g.fillStyle='rgba(255,255,255,.9)';g.font=`900 ${.62*PX}px Inter,Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText(GAME,0,0);g.restore();
  g.save();g.fillStyle='rgba(255,255,255,.55)';g.font=`900 ${.9*PX}px Inter,Arial`;g.textAlign='center';g.textBaseline='middle';
  g.translate(X(0),Z(8.3));g.fillText('NEXUS',0,0);g.restore();g.save();g.translate(X(0),Z(-8.3));g.rotate(Math.PI);g.fillStyle='rgba(255,255,255,.55)';g.font=`900 ${.9*PX}px Inter,Arial`;g.textAlign='center';g.textBaseline='middle';g.fillText('NEXUS',0,0);g.restore();
  return ctex(c);}
const court=new T.Mesh(new T.PlaneGeometry(32,18),new T.MeshStandardMaterial({map:courtTexture(),roughness:.38,metalness:.05}));court.rotation.x=-Math.PI/2;scene.add(court);
const outer=new T.Mesh(new T.PlaneGeometry(90,70),mat('#12141c',{roughness:.9}));outer.rotation.x=-Math.PI/2;outer.position.y=-.01;scene.add(outer);

/* stands and crowd */
const crowd=(()=>{const g=new T.Group(),seats=[];
  const step=mat('#262a3a',{roughness:.9}),step2=mat('#1d2030',{roughness:.9});
  function bank(cx,cz,len,rot,rows){const b=new T.Group();b.position.set(cx,0,cz);b.rotation.y=rot;g.add(b);
    for(let i=0;i<rows;i++){const m=new T.Mesh(new T.BoxGeometry(len,.55,1.05),i%2?step:step2);m.position.set(0,.28+i*.55,i*1.05);b.add(m);
      for(let x=-len/2+.4;x<len/2-.3;x+=.62)if(Math.random()<.88)seats.push({b,x:x+rnd(-.08,.08),y:.55+i*.55,z:i*1.05-.1});}
    return b;}
  bank(0,-10.6,36,Math.PI,9);bank(0,10.6,36,0,9);bank(-18.4,0,19,-Math.PI/2,9);bank(18.4,0,19,Math.PI/2,9);
  /* boards round the court */
  const ad=cvs(1024,64),ag=ad.getContext('2d');const adg=ag.createLinearGradient(0,0,1024,0);adg.addColorStop(0,'#ff7a1a');adg.addColorStop(.5,'#ffd23f');adg.addColorStop(1,'#2f7bff');ag.fillStyle='#0b0d16';ag.fillRect(0,0,1024,64);ag.fillStyle=adg;ag.font='900 40px Inter,Arial';ag.textBaseline='middle';
  {const tx=GAME+'   ·   NEXUS   ·   ',tw=ag.measureText(tx).width;for(let x=0;x<1024;x+=tw)ag.fillText(tx,x,34);}const at=ctex(ad);at.wrapS=T.RepeatWrapping;at.repeat.x=3;
  const am=new T.MeshBasicMaterial({map:at});for(const[x,z,l,r]of[[0,-9.4,34,0],[0,9.4,34,Math.PI],[-16.8,0,18,Math.PI/2],[16.8,0,18,-Math.PI/2]]){const m=new T.Mesh(new T.PlaneGeometry(l,.8),am);m.position.set(x,.4,z);m.rotation.y=r;g.add(m);}
  const geo=new T.BoxGeometry(.42,.62,.3);geo.translate(0,.31,0);
  const im=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),seats.length);const tmp=new T.Object3D(),col=new T.Color();
  const pal=['#ffd23f','#2f7bff','#ff5a5a','#ffffff','#3dff7a','#ff9ad5','#8a5cff','#ff7a1a','#20242f','#d8d8d8'];
  g.updateMatrixWorld(true);const v=new T.Vector3();
  seats.forEach((s,i)=>{v.set(s.x,s.y,s.z);s.b.localToWorld(v);s.w=v.clone();s.ph=Math.random()*6;tmp.position.copy(v);tmp.rotation.y=s.b.rotation.y;tmp.updateMatrix();im.setMatrixAt(i,tmp.matrix);im.setColorAt(i,col.set(lin(pick(pal))));});
  g.add(im);scene.add(g);let hype=0;
  function tick(dt,t){if(hype<=0)return;hype-=dt;const k=Math.min(1,hype);seats.forEach((s,i)=>{tmp.position.set(s.w.x,s.w.y+Math.max(0,Math.sin(t*14+s.ph))*.22*k,s.w.z);tmp.rotation.y=s.b.rotation.y;tmp.updateMatrix();im.setMatrixAt(i,tmp.matrix);});im.instanceMatrix.needsUpdate=true;}
  return{tick,cheer(s){hype=Math.max(hype,s||2.5);}};})();

/* ceiling lights and scoreboard */
for(let x=-12;x<=12;x+=6)for(const z of[-5,5]){const m=new T.Mesh(new T.BoxGeometry(2.2,.2,.8),new T.MeshBasicMaterial({color:lin('#fffbe8')}));m.position.set(x,15,z);scene.add(m);}
const jumbo=(()=>{const c=cvs(512,256),g=c.getContext('2d'),t=ctex(c);const m=new T.MeshBasicMaterial({map:t});const side=new T.MeshStandardMaterial({color:lin('#111'),roughness:.4,metalness:.6});
  const box=new T.Mesh(new T.BoxGeometry(5.2,2.6,5.2),[m,m,side,side,m,m]);box.position.set(0,11.6,0);scene.add(box);
  let last='';function draw(a,b,clk,na,nb){const k=a+'|'+b+'|'+clk+'|'+na+'|'+nb;if(k===last)return;last=k;
    g.fillStyle='#05060a';g.fillRect(0,0,512,256);g.strokeStyle='#ffd23f';g.lineWidth=6;g.strokeRect(4,4,504,248);
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffd23f';g.font='900 34px Inter,Arial';g.fillText(clk,256,46);
    g.font='800 24px Inter,Arial';g.fillStyle='#fff';g.fillText(String(na).slice(0,12),128,104);g.fillText(String(nb).slice(0,12),384,104);
    g.font='900 96px Inter,Arial';g.fillStyle='#ffd23f';g.fillText(a,128,182);g.fillStyle='#5aa0ff';g.fillText(b,384,182);t.needsUpdate=true;}
  draw(0,0,'6:00',GAME,'');return{draw,box};})();

/* hoops */
const hoops=[];
function buildHoop(s){const g=new T.Group();scene.add(g);
  const pad=mat('#1b1e2c',{roughness:.6}),steel=mat('#c9ced8',{roughness:.35,metalness:.7}),orange=mat('#ff5a14',{roughness:.4,metalness:.4,emissive:lin('#3a0d00')});
  const base=new T.Mesh(new T.BoxGeometry(1.4,1.1,1.8),pad);base.position.set(s*16.1,.55,0);g.add(base);
  const pole=new T.Mesh(new T.BoxGeometry(.28,3.2,.28),steel);pole.position.set(s*16,2.6,0);g.add(pole);
  const arm=new T.Mesh(new T.BoxGeometry(3.2,.22,.22),steel);arm.position.set(s*14.5,3.9,0);arm.rotation.z=s*-.12;g.add(arm);
  const glass=new T.Mesh(new T.BoxGeometry(.05,1.05,1.8),new T.MeshStandardMaterial({color:lin('#d8ecff'),transparent:true,opacity:.28,roughness:.05,metalness:.2}));glass.position.set(s*(BBX+.025),3.425,0);g.add(glass);
  const fr=mat('#ffffff',{roughness:.5});const edge=(w,h,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(.06,h,w),fr);m.position.set(s*(BBX+.01),y,z);g.add(m);};
  edge(1.8,.05,2.925,0);edge(1.8,.05,3.925,0);edge(.05,1.05,3.425,-.9);edge(.05,1.05,3.425,.9);
  edge(.59,.04,3.07,0);edge(.59,.04,3.5,0);edge(.04,.45,3.285,-.295);edge(.04,.45,3.285,.295);
  const rim=new T.Mesh(new T.TorusGeometry(RIMR,.018,8,28),orange);rim.rotation.x=Math.PI/2;rim.position.set(s*RIMX,RIMY,0);g.add(rim);
  const br=new T.Mesh(new T.BoxGeometry(.18,.05,.1),orange);br.position.set(s*(BBX-.09),RIMY,0);g.add(br);
  /* net: strands drawn as lines, swung by a little spring */
  const pts=[],N=12,R=5;for(let i=0;i<N;i++)for(let j=0;j<R;j++){const o=(j%2)*.5,r1=RIMR-j*.018,r2=RIMR-(j+1)*.018,y1=-j*.09,y2=-(j+1)*.09,a=(i+o)/N*Math.PI*2;
    for(const d of[.5,-.5]){const b=(i+o+d)/N*Math.PI*2;pts.push(Math.cos(a)*r1,y1,Math.sin(a)*r1,Math.cos(b)*r2,y2,Math.sin(b)*r2);}}
  const ng=new T.BufferGeometry();ng.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  const net=new T.LineSegments(ng,new T.LineBasicMaterial({color:lin('#f4f4f4'),transparent:true,opacity:.85}));net.position.set(s*RIMX,RIMY-.01,0);g.add(net);
  /* red buzzer lights round the backboard, lit when the game clock runs out */
  const led=new T.Group(),lm=new T.MeshBasicMaterial({color:lin('#ff1a1a')}),lb=(w,h,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(.035,h,w),lm);m.position.set(s*(BBX-.02),y,z);led.add(m);};
  lb(1.86,.08,2.92,0);lb(1.86,.08,3.93,0);lb(.08,1.09,3.425,-.93);lb(.08,1.09,3.425,.93);led.visible=false;g.add(led);
  hoops.push({s,x:s*RIMX,net,g,glass,led,sw:0,swv:0,shake:0,broken:0});}
buildHoop(1);buildHoop(-1);
const hoopOf=x=>x>0?hoops[0]:hoops[1];
function netKick(h,k){h.swv+=k;}
function hoopTick(dt){for(const h of hoops){h.swv+=(-h.sw*120-h.swv*9)*dt;h.sw+=h.swv*dt;h.net.scale.set(1-h.sw*.25,1+h.sw,1-h.sw*.25);
  if(h.shake>0){h.shake-=dt;h.g.position.y=Math.sin(h.shake*80)*.03*h.shake;}else h.g.position.y=0;}}

/* blob shadows */
const shTex=(()=>{const c=cvs(64,64),g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(0,0,0,.55)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
const shMat=new T.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false});const shGeo=new T.PlaneGeometry(1,1);shGeo.rotateX(-Math.PI/2);
function blob(sc){const m=new T.Mesh(shGeo,shMat);m.scale.setScalar(sc);m.position.y=.012;m.renderOrder=1;return m;}

/* ball */
const ballMesh=(()=>{const c=cvs(256,128),g=c.getContext('2d');g.fillStyle='#e0661c';g.fillRect(0,0,256,128);for(let i=0;i<900;i++){g.fillStyle=`rgba(0,0,0,${Math.random()*.12})`;g.fillRect(Math.random()*256,Math.random()*128,2,2);}
  g.strokeStyle='#1a0d05';g.lineWidth=4;g.beginPath();g.moveTo(0,64);g.lineTo(256,64);g.stroke();for(const x of[64,192]){g.beginPath();g.moveTo(x,0);g.lineTo(x,128);g.stroke();}
  g.beginPath();for(let x=0;x<=256;x+=4)g.lineTo(x,64+Math.sin(x/256*Math.PI*2)*44);g.stroke();
  const m=new T.Mesh(new T.SphereGeometry(BR,20,14),new T.MeshStandardMaterial({map:ctex(c),roughness:.75}));scene.add(m);return m;})();
const ballShadow=blob(.45);scene.add(ballShadow);
/* fire ball + shattered glass (Fire Meteor) */
let fireT=0;const fireLight=new T.PointLight(lin('#ff6a00'),0,7);scene.add(fireLight);
const flameTex=(()=>{const c=cvs(64,64),g=c.getContext('2d'),r=g.createRadialGradient(32,32,1,32,32,31);r.addColorStop(0,'rgba(255,250,200,1)');r.addColorStop(.35,'rgba(255,150,30,.85)');r.addColorStop(1,'rgba(255,40,0,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
const FL=[];for(let i=0;i<36;i++){const m=new T.Sprite(new T.SpriteMaterial({map:flameTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));m.visible=false;scene.add(m);FL.push({m,life:0,max:.5,vx:0,vy:0,vz:0});}
let flI=0,flAcc=0;const SH=[];
const shGeoG=new T.BoxGeometry(.015,.16,.12),shMatG=new T.MeshStandardMaterial({color:lin('#cfe8ff'),transparent:true,opacity:.6,roughness:.05,metalness:.3});
function shatterBoard(x){const h=hoopOf(x);if(!h)return;h.glass.visible=false;h.broken=7;h.shake=1.2;const s=Math.sign(x);
  for(let i=0;i<44;i++){const m=new T.Mesh(shGeoG,shMatG);const k=.4+Math.random()*1.3;m.scale.set(1,k,k);m.position.set(s*(BBX+.02),2.95+Math.random()*.95,rnd(-.88,.88));m.rotation.set(rnd(0,6),rnd(0,6),rnd(0,6));scene.add(m);
    SH.push({m,vx:-s*rnd(1,5),vy:rnd(-.5,3.5),vz:rnd(-3,3),rx:rnd(-9,9),ry:rnd(-9,9),t:0});}}
function fxTick(dt){const fire=fireT>0;if(fire)fireT-=dt;const bm=ballMesh.material;
  if(fire){const f=.75+Math.random()*.5;bm.emissive.setRGB(1*f,.32*f,0);bm.emissiveIntensity=1;fireLight.intensity=2.2*f;fireLight.position.set(B.x,B.y+.2,B.z);
    flAcc+=dt*70;while(flAcc>1){flAcc--;const q=FL[flI++%FL.length];q.life=q.max=rnd(.25,.5);q.m.visible=true;q.m.position.set(B.x+rnd(-.08,.08),B.y+rnd(-.05,.1),B.z+rnd(-.08,.08));q.vx=-B.vx*.15+rnd(-.3,.3);q.vy=rnd(.6,1.6);q.vz=-B.vz*.15+rnd(-.3,.3);}}
  else if(bm.emissiveIntensity){bm.emissive.setRGB(0,0,0);bm.emissiveIntensity=0;fireLight.intensity=0;}
  for(const q of FL){if(q.life<=0)continue;q.life-=dt;if(q.life<=0){q.m.visible=false;continue;}const k=q.life/q.max;q.m.position.x+=q.vx*dt;q.m.position.y+=q.vy*dt;q.m.position.z+=q.vz*dt;q.m.scale.setScalar(.12+.38*(1-k));q.m.material.opacity=k;}
  for(let i=SH.length-1;i>=0;i--){const q=SH[i];q.t+=dt;const m=q.m;if(m.position.y>.02){q.vy-=9.8*dt;m.position.x+=q.vx*dt;m.position.y+=q.vy*dt;m.position.z+=q.vz*dt;m.rotation.x+=q.rx*dt;m.rotation.y+=q.ry*dt;if(m.position.y<=.02){m.position.y=.02;m.rotation.set(Math.PI/2,0,rnd(0,6));q.vx=q.vz=0;}}
    if(q.t>6.5){scene.remove(m);SH.splice(i,1);}}
  for(const h of hoops)if(h.broken>0){h.broken-=dt;if(h.broken<=0)h.glass.visible=true;}}

/* ---------- player bodies ---------- */
const GEO={};const geo=(k,f)=>GEO[k]||(GEO[k]=f());
function jerseyTex(num,col,trim,name){const c=cvs(128,160),g=c.getContext('2d');g.fillStyle=col;g.fillRect(0,0,128,160);g.fillStyle=trim;g.fillRect(0,0,128,10);
  g.textAlign='center';g.textBaseline='middle';if(name){g.font='800 17px Inter,Arial';g.fillText(name.toUpperCase().slice(0,10),64,30);}
  g.font='900 76px Inter,Arial';g.lineWidth=6;g.strokeStyle=trim;g.strokeText(num,64,name?96:86);g.fillStyle=col==='#ffffff'?'#2f7bff':'#ffffff';if(col==='#ffd23f')g.fillStyle='#1b1b2a';g.fillText(num,64,name?96:86);return ctex(c);}
function makeBody(hero,col,trim,fit){if(fit){col=fit.c;trim=fit.t;}const H=HMAP[hero]||HEROES[0],sc=H.h/1.98,R=new T.Group(),skin=mat(H.skin,{roughness:.6}),jm=mat(col,{roughness:.8}),tm=mat(trim,{roughness:.8}),shoe=mat(fit?fit.sh:col==='#ffffff'?'#2f7bff':'#f2f2f2',{roughness:.5});
  const legL=.94*sc,hips=new T.Group();hips.position.y=legL;R.add(hips);
  const torso=new T.Group();hips.add(torso);
  const front=new T.MeshStandardMaterial({map:fit?fitTex(fit,H.num):jerseyTex(H.num,col,trim),roughness:.8}),back=new T.MeshStandardMaterial({map:fit?fitTex(fit,H.num,H.n):jerseyTex(H.num,col,trim,H.n),roughness:.8});
  const chest=new T.Mesh(geo('chest',()=>{const g=new T.BoxGeometry(.44,.58,.25);g.translate(0,.29,0);return g;}),[jm,jm,jm,jm,front,back]);chest.scale.setScalar(sc);chest.position.y=.02;torso.add(chest);
  const shorts=new T.Mesh(geo('shorts',()=>{const g=new T.BoxGeometry(.46,.3,.28);g.translate(0,-.06,0);return g;}),fit?new T.MeshStandardMaterial({map:fitTex(fit),roughness:.8}):jm);shorts.scale.setScalar(sc);hips.add(shorts);
  const head=new T.Group();head.position.y=.68*sc;torso.add(head);
  const neck=new T.Mesh(geo('neck',()=>new T.CylinderGeometry(.06,.07,.12,8)),skin);neck.position.y=-.06;neck.scale.setScalar(sc);head.add(neck);
  const skull=new T.Mesh(geo('skull',()=>new T.SphereGeometry(.13,14,10)),skin);skull.position.y=.1*sc;skull.scale.set(sc*.92,sc*1.05,sc);head.add(skull);
  if(H.hs!=='bald'){const hm=mat(H.hair,{roughness:.9});const hr=new T.Mesh(geo('hair'+H.hs,()=>{const g=new T.SphereGeometry(.137,14,8,0,Math.PI*2,0,H.hs==='buzz'?1.2:H.hs==='rows'?1.5:1.35);return g;}),hm);hr.position.y=.115*sc;hr.scale.set(sc*.95,sc*(H.hs==='short'?1.12:1.04),sc*1.03);head.add(hr);}
  if(H.beard){const b=new T.Mesh(geo('beard',()=>new T.SphereGeometry(.125,12,8,0,Math.PI*2,1.75,1.2)),mat(H.hair,{roughness:.9}));b.position.y=.1*sc;b.scale.set(sc*.93,sc*1.05,sc*1.02);head.add(b);}
  const band=new T.Mesh(geo('band',()=>new T.CylinderGeometry(.135,.135,.035,14,1,true)),mat(trim==='#1b1b2a'?'#ffffff':trim,{side:T.DoubleSide}));band.position.y=.15*sc;band.scale.setScalar(sc);if(H.id==='kobe'||H.id==='iverson'||H.id==='lebron')head.add(band);
  const eye=geo('eye',()=>new T.SphereGeometry(.018,6,4)),em=mat('#101010');for(const x of[-.045,.045]){const e=new T.Mesh(eye,em);e.position.set(x*sc,.12*sc,.115*sc);head.add(e);}
  const arm=side=>{const sh=new T.Group();sh.position.set(side*.27*sc,.52*sc,0);torso.add(sh);
    const up=new T.Mesh(geo('uarm',()=>{const g=new T.CylinderGeometry(.055,.048,.3,8);g.translate(0,-.15,0);return g;}),skin);up.scale.setScalar(sc);sh.add(up);
    const el=new T.Group();el.position.y=-.3*sc;sh.add(el);const fo=new T.Mesh(geo('farm',()=>{const g=new T.CylinderGeometry(.046,.038,.28,8);g.translate(0,-.14,0);return g;}),skin);fo.scale.setScalar(sc);el.add(fo);
    const hand=new T.Mesh(geo('hand',()=>new T.SphereGeometry(.055,8,6)),skin);hand.position.y=-.32*sc;el.add(hand);return{sh,el,hand};};
  const leg=side=>{const hp=new T.Group();hp.position.set(side*.11*sc,-.02,0);hips.add(hp);
    const th=new T.Mesh(geo('thigh',()=>{const g=new T.CylinderGeometry(.08,.065,.46,8);g.translate(0,-.23,0);return g;}),skin);th.scale.setScalar(sc);hp.add(th);
    const kn=new T.Group();kn.position.y=-.46*sc;hp.add(kn);const sn=new T.Mesh(geo('shin',()=>{const g=new T.CylinderGeometry(.06,.05,.44,8);g.translate(0,-.22,0);return g;}),skin);sn.scale.setScalar(sc);kn.add(sn);
    const sock=new T.Mesh(geo('sock',()=>{const g=new T.CylinderGeometry(.053,.053,.1,8);g.translate(0,-.38,0);return g;}),mat('#ffffff'));sock.scale.setScalar(sc);kn.add(sock);
    const sh=new T.Mesh(geo('shoe',()=>{const g=new T.BoxGeometry(.11,.08,.26);g.translate(0,-.46,.05);return g;}),shoe);sh.scale.setScalar(sc);kn.add(sh);return{hp,kn};};
  const aL=arm(-1),aR=arm(1),lL=leg(-1),lR=leg(1);
  const sh=blob(.95*sc);
  return{R,hips,torso,head,aL,aR,lL,lR,sc,legL,sh,H};}
const _hv=new T.Vector3();
function handPos(M,right,out){(right?M.aR:M.aL).hand.getWorldPosition(out||_hv);return out||_hv;}

/* ---------- match state ---------- */
let G=null;            /* current match */
const B={x:0,y:1,z:0,vx:0,vy:0,vz:0,own:null,st:'loose',fl:null,pa:null,lt:null,reb:false,dph:0,bt:0,net:null};
const ACTDUR={gather:1.15,shoot:.72,drive:1,lay:.72,dnk:.5,hang:.42,drop:.36,spin:.55,cross:.38,stepb:.42,btb:.45,jump:.72,steal:.34,pass:.3,celeb:1.6,reach:.55,upd:1.05,tpat:1.7,tkick:1.5,ttoss:1.5,meteor:1.5,land:.26};
const ACODES=Object.keys(ACTDUR);
function effStats(hero,up){if(HMAP[hero]&&HMAP[hero].lock)up=[UMAX,UMAX,UMAX,UMAX];const st=Object.assign({},HMAP[hero].s);UPG.forEach((g,i)=>g.st.forEach(k=>st[k]=Math.min(99,st[k]+3*((up&&up[i])|0))));return st;}
function newPlayer(o){const H=HMAP[o.hero];const M=makeBody(o.hero,COLS[o.team][0],COLS[o.team][1],o.fit);scene.add(M.R);scene.add(M.sh);
  const p=Object.assign({H,M,st:effStats(o.hero,o.up),x:0,z:0,y:0,vx:0,vz:0,f:o.team===0?Math.PI/2:-Math.PI/2,act:null,stun:0,cd:{mv:0,stl:0,ab:0,grab:0},buff:null,buffT:0,
    box:{pts:0,reb:0,ast:0,stl:0,blk:0,fgm:0,fga:0,tpm:0,tpa:0,dnk:0,ank:0},ph:0,spd:0,hold:0,ait:0,aiT:null,sbT:0,passFrom:null,passT:-9,jumpAt:0,callT:-9,cut:0,flyArm:false,spinY:0,cross:1,
    nx:0,nz:0,ny:0,nf:0,seen:0},o);
  if(o.ctrl==='me'){const ring=new T.Mesh(new T.RingGeometry(.48,.6,32),new T.MeshBasicMaterial({color:lin('#ffd23f'),transparent:true,opacity:.9,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.02;M.ring=ring;scene.add(ring);
    const ar=new T.Mesh(new T.ConeGeometry(.13,.26,4),new T.MeshBasicMaterial({color:lin('#ffd23f')}));ar.rotation.x=Math.PI;M.arrow=ar;scene.add(ar);}
  return p;}
function removePlayer(p){scene.remove(p.M.R);scene.remove(p.M.sh);if(p.M.ring){scene.remove(p.M.ring);scene.remove(p.M.arrow);}}
const has=p=>B.own===p;
const hum=p=>p&&p.ctrl!=='ai'; /* human defenders get easier steals and blocks */
const opp=p=>G.ps.filter(q=>q.team!==p.team&&!q.gone);
const mates=p=>G.ps.filter(q=>q.team===p.team&&q!==p&&!q.gone);
const d2=(a,b)=>hyp(a.x-b.x,a.z-b.z);
const rimD=p=>hyp(p.x-rimX(p.team),p.z);
function isThree(x,z,team){const hx=rimX(team),dx=Math.abs(x-hx);if(Math.abs(z)>=TPZ&&Math.abs(x)>CL-2.99)return true;return hyp(x-hx,z)>TPR;}
const buffOn=(p,k)=>p.buff===k&&p.buffT>0;
function front(p,q,tx,tz){/* is q between p and point t? */const ax=tx-p.x,az=tz-p.z,al=hyp(ax,az)||1,bx=q.x-p.x,bz=q.z-p.z;return(ax*bx+az*bz)/al/(hyp(bx,bz)||1);}
function diffOf(p){if(!G||G.online)return MATE;return p.team===G.me.team?MATE:DIFF[G.diff];}
function nearestOpp(p){let best=null,bd=99;for(const q of opp(p)){const d=d2(p,q);if(d<bd){bd=d;best=q;}}return[best,bd];}
function jumpH(p){return .48+p.st.blk/420+(p.st.dnk>85?.08:0);}

/* ---------- pose ---------- */
function J(o,ax,v,k){o.rotation[ax]+=(v-o.rotation[ax])*k;}
function pose(p,dt){const M=p.M,a=p.act,u=a?clamp(a.t/a.dur,0,1):0,k=1-Math.exp(-dt*(a&&a.cine?24:16)),run=Math.min(1,p.spd/5.5);
  let hipY=M.legL,lean=.08*run,tRy=0,sLx=0,sLz=-.08,eL=-.15,sRx=0,sRz=.08,eR=-.15,hL=0,hR=0,kL=.08,kR=.08,pitch=0,spinY=0;
  const ph=p.ph;
  if(run>.05){hL=-Math.sin(ph)*.85*run;hR=Math.sin(ph)*.85*run;kL=(.15+Math.max(0,Math.sin(ph+1.4))*1.3)*run;kR=(.15+Math.max(0,-Math.sin(ph+1.4))*1.3)*run;
    sLx=Math.sin(ph)*.75*run;sRx=-Math.sin(ph)*.75*run;eL=eR=-.25-.6*run;hipY-=.03*run-Math.abs(Math.cos(ph))*.035*run;lean=.12+.12*run;}
  const holding=has(p);
  if(!a&&!p.stun){
    if(holding){const sd=p.cross>0;const bx=-.55-Math.max(0,Math.cos(B.dph))*.25;if(sd){sRx=bx;eR=-.35;sRz=.25;}else{sLx=bx;eL=-.35;sLz=-.25;}lean+=.12;hipY-=.05;}
    else if(G&&G.phase==='live'&&B.own&&B.own.team!==p.team&&d2(p,B.own)<4&&run<.6){hipY-=.13;hL+=-.45;hR+=-.45;kL+=.85;kR+=.85;lean+=.2;sLz=-1.05;sRz=1.05;sLx=-.3;sRx=-.3;eL=eR=-.5;}}
  if(a)switch(a.k){
    case'gather':hipY-=.14*Math.min(1,u*4);hL=hR=-.5;kL=kR=1;lean=.1;sLx=sRx=-1.5;eL=eR=-1.5;sLz=-.25;sRz=.25;break;
    case'shoot':{const up=u<.45;sLx=sRx=up?-2.7:-2.95;eL=eR=up?-1.3+u*1.5:-.05;sLz=-.15;sRz=.1;hL=hR=-.1;kL=kR=.15;lean=a.fade?-.25:0;if(u>.55){eR=-.05;sRx=-2.8;}break;}
    case'drive':lean=.3;if(holding){sRx=-.6;eR=-.3;}break;
    case'lay':sRx=-3;eR=-.15;sLx=-1.4;eL=-.6;hL=-1.3;kL=1.5;hR=.2;kR=.25;lean=.05;break;
    case'dnk':{const ld=a.ld||0,v=dnkV(a);
      if(u<ld){const w=Math.sin(Math.PI/2*u/ld);hipY-=.24*w;hL=hR=-.75*w;kL=kR=1.55*w;lean=.32*w;sLx=sRx=-.9;eL=eR=-1.1;sLz=-.2;sRz=.2;break;}
      sLx=sRx=-2.9-v*.2;eL=eR=-.2;lean=-.05;const tk=Math.max(0,1-v*2.2);hL=-.3-1.1*tk;kL=1.2+.4*tk;hR=-.3+.65*tk;kR=1.2-1*tk;/* takeoff: knee drives up, trail leg long */
      switch(p.dsty){case'one':sLx=-.6;eL=-.4;sLz=-.5;break;case'two':kL=kR=1.6;hL=hR=-.6;break;case'tom':if(v<.75){const w=Math.min(1,v*3);sLx=sRx=-2.9-.6*w;eL=eR=-1.9*w;lean=-.3*w;}break;
      case's360':spinY=Math.PI*2*sm(v);break;case's540':spinY=Math.PI*3*sm(v);hL=-1;kL=1.6;break;case'rev':spinY=Math.PI*sm(v);lean=.1;break;
      case'wind':sRx=-.4-v*(Math.PI*2+2.5);eR=-.05;sLx=-.5;sLz=-.5;break;case'btl':case'g360':if(p.dsty==='g360')spinY=Math.PI*2*sm(v);if(v<.6){sLx=sRx=-.2;eL=eR=-.6;hL=-1.5;kL=.4;hR=.3;kR=1.2;}else{sRx=-3;sLx=-.8;}break;
      case'ft':hL=-1.3;kL=.3;hR=.7;kR=.4;sRx=-2.5-v*.6;sLx=-1.2;eL=-.3;lean=.15;break;case'cradle':if(v<.65){sRx=.5-Math.sin(v*9)*.4;eR=-1.2;sLx=-1.8;eL=-.4;}else{sRx=-3.1;sLx=-.8;}break;
      case'pump':{const pm=v<.82?Math.abs(Math.sin(v/.82*Math.PI*2)):0;sLx=sRx=-2.95+1.9*pm;eL=eR=-.2-1.1*pm;lean=.15*pm-.05;break;}
      case'back':if(v<.6){const w=Math.sin(Math.PI*v/.6);sRx=-.2+.5*w;sRz=.5+.4*w;eR=-1.4*w;sLx=-.3+.4*w;sLz=-.5-.4*w;eL=-1.4*w;tRy=.35*Math.sin(v/.6*Math.PI*2);}else{sLx=-3.1;eL=-.1;sRx=-.7;eR=-.4;}break;
      case'elbow':sRx=-3.1;eR=-.05;sLx=-1.2;eL=-.5;break;
      case'self':if(v<.15){sRx=-2.3;eR=-.2;sLx=-1;}else if(v<.55){sLx=sRx=-2.4-(v-.15)*1.5;eL=eR=-.4;}else{sLx=sRx=-3.1;eL=eR=-.1;}break;
      case'scorp':if(v<.65){const w=Math.min(1,v*4);sLx=sRx=-3.3;eL=eR=-2.2*w;hL=hR=.55*w;kL=kR=2.1*w;lean=-.4*w;}else{sLx=sRx=-3;eL=eR=-.2;}break;
      case'w360':spinY=Math.PI*2*sm(v);sRx=-.4-v*(Math.PI*2+2.5);eR=-.05;sLx=-.5;sLz=-.5;break;
      case's720':spinY=Math.PI*4*sm(v);if(v<.8){hL=hR=-1.15;kL=kR=1.9;sLx=sRx=-1.2;eL=eR=-1.3;}else{sLx=sRx=-3.05;}break;}
      break;}
    case'hang':sLx=sRx=-3.05;eL=eR=-.1;hL=Math.sin(a.t*9)*.3;hR=-hL;kL=kR=.4;lean=-.1;if(p.dsty==='elbow'){sRx=-3.2;eR=-1.7;sLx=-.4;eL=-.3;hL=hR=-.1;kL=kR=.3;lean=.15;}break;
    case'drop':sLx=sRx=-2.2+u*2;hL=hR=-.35-.2*u;kL=kR=.5+.4*u;break;
    case'land':{const w=Math.sin(Math.PI*u);hipY-=.22*w;hL=hR=-.7*w;kL=kR=1.4*w;lean=.25*w;sLx=sRx=-.6*w;eL=eR=-.5;break;}
    case'spin':spinY=(a.dir||1)*Math.PI*2*ease(u);lean=.25;sRx=-.7;eR=-.4;sLz=-.9;hL=-Math.sin(u*9)*.6;hR=Math.sin(u*9)*.6;kL=kR=.6;hipY-=.08;break;
    case'cross':case'btb':lean=.3;hipY-=.12;hL=-.6;hR=.2;kL=1;kR=.6;tRy=(a.side||1)*.45*Math.sin(u*Math.PI);if(a.k==='btb'){sRx=.6;eR=-.4;}else{sRx=-.4;sLx=-.4;sRz=.2+(a.side||1)*.4;sLz=-.2+(a.side||1)*.4;}break;
    case'stepb':lean=-.15;hipY-=.1*Math.sin(u*Math.PI);hL=-.4;hR=.3;kL=kR=.7;sRx=-.8;eR=-.6;break;
    case'meteor':if(u<.18){const v=u/.18;hipY-=.28*v;hL=hR=-.8*v;kL=kR=1.6*v;lean=.25*v;sLx=sRx=-1.2;eL=eR=-1;}else{spinY=Math.PI*2*ease((u-.18)/.42);sLx=sRx=u<.6?-2.95:-2.3;eL=eR=-.1;hL=-.9;kL=1.4;hR=.1;kR=.3;lean=-.1;}break;
    case'jump':sLx=sRx=-3;eL=eR=-.05;sLz=-.1;sRz=.1;hL=hR=-.15;kL=kR=.3+.6*(1-Math.sin(u*Math.PI));break;
    case'steal':lean=.65;hipY-=.15;sRx=-1.3;eR=-.1;sLx=.2;hL=-.7;kL=1;kR=.5;hR=.2;break;
    case'reach':lean=.55;hipY-=.12;sRx=-1.1;eR=-.1;kL=kR=.8;hL=hR=-.4;break;
    case'pass':sLx=sRx=-1.45+u*.3;eL=eR=-.4+u*.35;lean=.15;break;
    case'celeb':sLx=sRx=-2.9+Math.sin(a.t*10)*.25;eL=eR=-.3;hipY+=Math.abs(Math.sin(a.t*7))*.08;break;
    case'upd':if(u<.38){const v=Math.sin(Math.PI*u/.38);sLx=sRx=-1.5-1.3*v;eL=eR=-1.2+v;hL=hR=-.3;kL=kR=.6-.4*v;hipY-=.1*(1-v);lean=.05;}else{const w=ease(clamp((u-.38)/.4,0,1));sLz=-1.35-1.55*w;sLx=-.35-.45*w;eL=-.35+.3*w;sRx=-1.25;eR=-1.1;sRz=.55;hR=-1.35;kR=1.55;hL=.2;kL=.2;lean=.06-.22*w;tRy=-.55*w;}break;
    case'tpat':{const w=Math.min(1,u*5)*Math.min(1,(1-u)*6);lean=.9*w;hipY-=.25*w;hL=hR=-.6*w;kL=kR=1.1*w;sRx=-1.25*w;eR=-.2;sRz=.15+Math.sin(a.t*14)*.35*w;sLx=-.3;sLz=-.4;break;}
    case'tkick':{const v=Math.max(0,Math.sin(u*Math.PI*3));hR=-1.1*v;kR=.25+1.2*v;sLx=sRx=-.6;sLz=-.6;sRz=.6;lean=-.12;break;}
    case'ttoss':{if(u<.45){sLx=sRx=-1.3;eL=eR=-.5;lean=.1;}else{const v=Math.min(1,(u-.45)*5);sRx=-1.3-1.7*v;eR=-.1;sLx=-.4;lean=-.2*v;tRy=.5*v;}break;}}
  if(p.stun>0&&p.poster){const s=p.stunMax||3,e=p.stun/s,w=Math.min(1,(1-e)*9)*Math.min(1,e*4);pitch=-1.5*w;hipY=lerp(M.legL,.16,w);hL=hR=-.15*w;kL=kR=.15;sLx=sRx=-2.6*w;sLz=-.5;sRz=.5;eL=eR=-.3;lean=0;}
  else if(p.stun>0){const s=p.stunMax||1.2,e=p.stun/s;pitch=-1.25*Math.min(1,(1-e)*6)*Math.min(1,e*3);hipY=lerp(M.legL,.38,Math.min(1,(1-e)*6)*Math.min(1,e*3));hL=hR=-1.4*Math.min(1,(1-e)*6)*Math.min(1,e*3);kL=kR=.3;sLx=sRx=.5;eL=eR=-.2;lean=0;}
  if(p.stun<=0)p.poster=false;
  M.hips.position.y+=(hipY+(p.y>0?0:0)-M.hips.position.y)*k;J(M.hips,'x',pitch,k);
  J(M.torso,'x',lean,k);J(M.torso,'y',tRy,k);
  J(M.aL.sh,'x',sLx,k);J(M.aL.sh,'z',sLz,k);J(M.aL.el,'x',eL,k);J(M.aR.sh,'x',sRx,k);J(M.aR.sh,'z',sRz,k);J(M.aR.el,'x',eR,k);
  J(M.lL.hp,'x',hL,k);J(M.lL.kn,'x',kL,k);J(M.lR.hp,'x',hR,k);J(M.lR.kn,'x',kR,k);
  M.R.position.set(p.x,p.y,p.z);p.spinY=spinY;M.R.rotation.y=p.f+spinY;
  M.sh.position.set(p.x,.012,p.z);const ss=Math.max(.4,1-p.y*.35);M.sh.scale.setScalar(.95*M.sc*ss);
  if(M.ring){M.ring.position.set(p.x,.02,p.z);M.arrow.position.set(p.x,p.y+p.H.h+.45+Math.sin(performance.now()/250)*.05,p.z);M.arrow.rotation.y+=dt*3;}}

/* ---------- ball helpers ---------- */
function ballFollow(p,dt){const M=p.M;M.R.updateMatrixWorld(true);const a=p.act&&p.act.k;
  if(a==='dnk'&&p.dsty){const A=p.act,uu=A.t/A.dur,u=dnkV(A),s=p.dsty,ang=p.f+(p.spinY||0);
    if(s==='self'&&uu<.55){const r=handPos(M,true,new T.Vector3()),w=Math.sin(Math.PI*uu/.55),sg=Math.sign(rimX(p.team));if(uu>.27&&!A.bh){A.bh=1;SFX.bounce();}B.x=lerp(r.x,sg*(BBX-BR-.05),w);B.y=lerp(r.y,RIMY+.75,w)+Math.sin(Math.PI*w)*.25;B.z=lerp(r.z,0,w);return;}
    if(!(A.ld&&uu<A.ld)){if((s==='btl'||s==='g360')&&u<.6){const v=u/.6,sd=.28-.56*v;B.x=p.x+Math.sin(ang)*.12+Math.cos(ang)*sd;B.z=p.z+Math.cos(ang)*.12-Math.sin(ang)*sd;B.y=p.y+M.legL*.6-Math.sin(v*Math.PI)*.12;return;}
    if(s==='back'&&u<.6){const sd=.3-.6*(u/.6);B.x=p.x-Math.sin(ang)*.22+Math.cos(ang)*sd;B.z=p.z-Math.cos(ang)*.22-Math.sin(ang)*sd;B.y=p.y+M.legL+.3;return;}
    if(s==='back'){const l=handPos(M,false,new T.Vector3());B.x=l.x;B.y=l.y+.08;B.z=l.z;return;}}
    if(s==='one'||s==='wind'||s==='w360'||s==='cradle'||s==='btl'||s==='g360'||s==='elbow'){const r=handPos(M,true,new T.Vector3());B.x=r.x;B.y=r.y+.08;B.z=r.z;return;}}
  if(a==='gather'||a==='shoot'||a==='pass'||a==='dnk'||a==='hang'||a==='lay'||a==='upd'||a==='ttoss'||a==='meteor'){const ly=a==='lay'||(a==='upd'&&p.act.t/p.act.dur>=.38)||a==='ttoss';const r=handPos(M,!ly||a!=='upd',new T.Vector3());const l=ly?r:handPos(M,false,new T.Vector3());
    B.x=(r.x+l.x)/2;B.y=(r.y+l.y)/2+(ly?.1:.05);B.z=(r.z+l.z)/2;if(a==='gather'||a==='pass'){B.x+=Math.sin(p.f)*.12;B.z+=Math.cos(p.f)*.12;}if(a==='shoot'||a==='dnk'||a==='hang'){B.y+=.08;}return;}
  if(p.stun>0){B.x=p.x+Math.sin(p.f)*.3;B.z=p.z+Math.cos(p.f)*.3;B.y=.9;return;}
  const right=p.cross>0,h=handPos(M,right,new T.Vector3()),fw=.22+p.spd*.03;
  const prev=Math.cos(B.dph);B.dph+=dt*(7.2+p.spd*.75);const c=Math.cos(B.dph);if(prev<0&&c>=0)SFX.bounce();
  const t=Math.abs(c),hx=h.x+Math.sin(p.f)*fw*.5,hz=h.z+Math.cos(p.f)*fw*.5;
  B.x=hx;B.z=hz;B.y=BR+(Math.max(BR,h.y-.08)-BR)*t;}
const _ra=new T.Vector3();let _bpx=0,_bpz=0;
function ballRender(){const dx=B.x-_bpx,dz=B.z-_bpz,dl=hyp(dx,dz);_bpx=B.x;_bpz=B.z;
  if(dl>1e-4&&dl<1.5){const back=B.st==='fly'||B.st==='pass';_ra.set(dz/dl,0,-dx/dl);if(back)_ra.negate();ballMesh.rotateOnWorldAxis(_ra,dl/BR*(back?1.3:1));}else if(B.st==='hold'){ballMesh.rotation.x+=.12;}
  ballMesh.position.set(B.x,B.y,B.z);ballShadow.position.set(B.x,.013,B.z);ballShadow.scale.setScalar(.45*Math.max(.35,1-B.y*.15));}
function setOwner(p){B.own=p;B.st=p?'hold':'loose';B.fl=null;B.pa=null;if(p){B.lt=p;p.hold=0;p.cd.grab=0;}}

/* ---------- actions (host decides results) ---------- */
function canAct(p){return !p.act&&p.stun<=0&&G&&G.phase==='live'&&!buzzed();}
/* buzzer: clock at 0 in a timed game. A shot already started before it still goes up and counts. */
function buzzed(){return !!G&&G.mode!=='dunk'&&!G.ot&&G.clock<=0;}
const SHOTK={gather:1,shoot:1,lay:1,dnk:1,hang:1,upd:1,meteor:1,drive:1};
function shotLive(dt){const o=B.own,k=o&&o.act&&o.act.k;if(!k||!SHOTK[k])return false;G.bzW=(G.bzW||0)+dt;return G.bzW<3;}
function setAct(p,k,extra){p.act=Object.assign({k,t:0,dur:ACTDUR[k]},extra||{});}
function startGather(p){if(!canAct(p)||!has(p))return false;p.sure=false;
  /* mobile-style meter: fills once, green zone fixed near the top */
  const c3=G.mode==='3pt'?G.C.rack:-1,spd=c3>=0?rnd(1.02,1.25)+c3*.06:rnd(.88,1.15);setAct(p,'gather',{spd,gz:c3>=0?rnd(.62,.9):rnd(GZ-.1,GZ+.08)});p.act.dur=ACTDUR.gather/spd;/* a little different every shot */p.vx*=.3;p.vz*=.3;contestCue(p,.35);return true;}
function shotWindow(p){const t3=isThree(p.x,p.z,p.team),s=t3?p.st.sh3:p.st.mid;let w=.03+s/1800;if(buffOn(p,'rain'))w*=2;if(buffOn(p,'fade')||buffOn(p,'snipe'))w*=1.3;return w;}
const IDEAL=.62;
const GZ=.8;/* green width: smaller from deep range and when a defender is close */
function greenW(p){let wf=shotWindow(p)/ACTDUR.gather*(hum(p)?.65:1);const d=hyp(p.x-rimX(p.team),p.z);if(d>7.2)wf*=clamp(1-(d-7.2)*.12,.45,1);let c=0;for(const o of opp(p)){if(o.stun>0)continue;const od=d2(o,p);if(od<2.3)c=Math.max(c,1-od/2.3);}if(G.mode==='3pt')wf*=.62*(1-.05*G.C.rack)*Math.max(.55,Math.pow(.88,p.g3||0));/* contest: narrower, shrinks each rack and with streaks */if(isThree(p.x,p.z,p.team)&&!G.mode)wf*=Math.max(.35,Math.pow(.72,p.g3||0));/* green 3s in a row shrink it */return wf*(1-.6*c);}
function gatherFill(a){return clamp(a.t/a.dur,0,1);}
function releaseGather(p){const a=p.act;if(!a||a.k!=='gather')return;const off=Math.abs(gatherFill(a)-a.gz),wf=greenW(p),q=1-clamp(off*ACTDUR.gather/.42,0,1),green=off<wf;
  const fade=p.H.id==='kobe'||p.H.id==='durant'||p.sbT>0;p.g3=green&&isThree(p.x,p.z,p.team)?(p.g3||0)+1:0;setAct(p,'shoot',{q,green,fade,rel:false});if(p===G.me)meterFlash(green,gatherFill(a)-a.gz,wf,p.g3);}
function startDrive(p,type){if(!canAct(p)||!has(p))return false;p.sure=false;const d=rimD(p);
  let max=type==='dnk'?(3.6+p.st.dnk/45):7.8;if(type==='dnk'&&buffOn(p,'fly'))max=8.2;if(type==='dnk'&&buffOn(p,'stride'))max=Math.max(max,7);if(type==='dnk'&&p.st.dnk<50)max=2.6;
  if(G.mode==='dunk')max=13;if(d>max){if(p===G.me)note(type==='dnk'?L('Xa quá, lại gần rổ hơn để úp','Too far, get closer to dunk'):L('Xa quá để lên rổ','Too far for a layup'));return false;}
  setAct(p,'drive',{type,dur:3});contestCue(p,.6);return true;}
/* Kobe only: signature fadeaway on K, always goes in */
function startFade(p){if(!canAct(p)||!has(p))return false;p.f=Math.atan2(rimX(p.team)-p.x,-p.z);p.vx=p.vz=0;p.sure=true;setAct(p,'shoot',{q:1,green:true,fade:true,rel:false});if(p===G.me)pop(L('FADEAWAY!','FADEAWAY!'),'#c9a6ff');return true;}
function startMove(p,kind,ix,iz){if(!canAct(p)||!has(p)||p.cd.mv>0)return false;
  const rx=rimX(p.team);let fx=ix,fz=iz;if(!fx&&!fz){fx=rx-p.x;fz=-p.z;}const fl=hyp(fx,fz)||1;fx/=fl;fz/=fl;const px=-fz,pz=fx;
  let dx=0,dz=0,ex={};const side=p.cross>0?-1:1;
  if(kind==='spin'){dx=fx*1.7;dz=fz*1.7;ex.dir=angD(Math.atan2(fx,fz),p.f)>0?1:-1;p.f=Math.atan2(fx,fz);}
  else if(kind==='cross'){dx=px*side*1.25+fx*.45;dz=pz*side*1.25+fz*.45;ex.side=side;p.cross=-p.cross;}
  else if(kind==='btb'){dx=px*side*1.1+fx*.6;dz=pz*side*1.1+fz*.6;ex.side=side;p.cross=-p.cross;}
  else if(kind==='stepb'){const bx=p.x-rx,bz=p.z,bl=hyp(bx,bz)||1;dx=bx/bl*1.35;dz=bz/bl*1.35;p.f=Math.atan2(-bx,-bz);p.sbT=1.4;}
  setAct(p,kind,Object.assign({dx,dz,done:0,ank:false},ex));p.cd.mv=.75;SFX.squeak();return true;}
function startJump(p){if(p.act||p.stun>0||p.y>0)return false;if(has(p))return false;setAct(p,'jump');return true;}
function startSteal(p){if(!canAct(p)||has(p)||p.cd.stl>0)return false;setAct(p,'steal');p.cd.stl=hum(p)?.75:1;
  if(G.host)doSteal(p);else netSend({k:'stl'});return true;}
function startPass(p,to){if(!canAct(p)||!has(p))return false;if(!to)to=bestPass(p,0,0);if(!to)return false;setAct(p,'pass',{to});if(G.host)doPass(p,to);else netSend({k:'pas',to:to.sid});return true;}
function useAbility(p){if(p.H.ab.k==='meteor')return startMeteor(p);if(p.cd.ab>0||p.stun>0)return false;const ab=p.H.ab;p.buff=ab.k;p.buffT=ab.dur;p.cd.ab=ab.cd;if(ab.k==='fly')p.flyArm=true;
  if(p===G.me){pop(LL(ab.n)+'!','#7df9ff');SFX.coin();if(!G.host)netSend({k:'ab'});}return true;}
/* Secret player's F (Rim Rush Superstar Pack, 14 Dec 2026): leap, spin 360, flaming ball smashes the backboard, 10 points, once per match */
function startMeteor(p){if(p.ctrl==='ai'||p.stun>0)return false;const me=p===G.me;
  if(p.metUsed){if(me)note(L('Thiên Thạch Lửa chỉ dùng được 1 lần mỗi trận','Fire Meteor works once per match'));return false;}
  if(!has(p)||p.y>.05||(p.act&&!['gather','drive'].includes(p.act.k))){if(me)note(L('Cầm bóng rồi bấm F','Hold the ball, then press F'));return false;}
  p.metUsed=true;p.cd.ab=999;p.act=null;setAct(p,'meteor',{rel:false});p.f=Math.atan2(rimX(p.team)-p.x,-p.z);fireT=Math.max(fireT,1.6);
  if(me){pop(L('THIÊN THẠCH LỬA!','FIRE METEOR!'),'#ff6a00');SFX.fire();}return true;}
function meteorRel(p){const rx=rimX(p.team),sg=Math.sign(rx),sx=B.x,sy=B.y,sz=B.z,d=hyp(p.x-rx,p.z),dur=clamp(.42+d*.04,.45,1),arc=.35+d*.035,tx=sg*(BBX-BR-.03),ty=RIMY+.55,tz=clamp(p.z*.04,-.2,.2);
  B.own=null;B.st='fly';B.lt=p;B.fl={sx,sy,sz,tx,ty,tz,dur,arc,t:0,made:true,p,pts:10,type:'m',three:false,bank:true,hit:null,clockLeft:G.clock};G.shot=24;
  fx('fireball',p);netSend({k:'fly',m:'sh',a:[sx,sy,sz,tx,ty,tz,dur,arc],t0:netNow()});}
/* AI defenders see a shot or drive coming and decide whether to jump */
/* dunk timing: a short crouch (ld) then the flight; contest dunks fly longer and get the slow-mo camera (cine) */
function dnkPlan(p,d){if(G.mode==='dunk'&&p.dsty)return{dur:(.8+d*.1)*(DST[p.dsty].air||1),ld:.2,cine:1};return{dur:Math.max(.5,.32+d*.09),ld:.12};}
function dnkV(a){const u=clamp(a.t/a.dur,0,1);return a.ld?clamp((u-a.ld)/(1-a.ld),0,1):u;}
function contestCue(p,delay){for(const o of opp(p)){if(o.ctrl!=='ai')continue;const D=diffOf(o);if(d2(o,p)<2.6&&Math.random()<D.cont)o.jumpAt=G.time+delay+D.react*(.6+Math.random()*.6);}}

function actStep(p,dt){const a=p.act;if(!a)return;if(a.remote){a.t=Math.min(a.dur,a.t+dt);return;}a.t+=dt;const u=clamp(a.t/a.dur,0,1),rx=rimX(p.team);
  switch(a.k){
  case'gather':if((p.ctrl==='ai'&&a.rel!=null&&a.t>=a.rel)||a.t>=a.dur)releaseGather(p);if(!has(p)&&p.act===a)p.act=null;return;
  case'shoot':{const jh=jumpH(p)*.85;p.y=jh*Math.sin(Math.PI*u);if(a.fade){const bx=p.x-rx,bz=p.z,bl=hyp(bx,bz)||1;p.x+=bx/bl*dt*.9;p.z+=bz/bl*dt*.9;}
    if(u>=.42&&!a.rel){a.rel=true;release(p,'j',a.q,a.green);}break;}
  case'drive':{if(!has(p)){p.act=null;return;}const tx=rx-Math.sign(rx)*.1,dx=tx-p.x,dz=-p.z,d=hyp(dx,dz);
    let take=a.type==='dnk'?2.3:a.type==='upd'?1.6:1.75;if(a.type==='dnk'&&p.flyArm&&buffOn(p,'fly'))take=Math.min(5.2,Math.max(2.3,d));if(a.type==='dnk'&&buffOn(p,'stride'))take=Math.max(take,Math.min(4.2,d));if(a.type==='dnk'&&p.dsty==='ft')take=4.6;
    if(d<=take+.05){const lx=rx-Math.sign(rx)*(a.type==='dnk'?.42:.55),lz=-p.z/(d||1)*.0+p.z*.12;
      if(a.type==='upd'){const sd=Math.abs(p.z)>.2?-Math.sign(p.z):(Math.random()<.5?1:-1);setAct(p,'upd',{sx:p.x,sz:p.z,ex:rx-Math.sign(rx)*.5,ez:sd*.75,rel:false});p.f=Math.atan2(dx,dz);return;}
      setAct(p,a.type,Object.assign({sx:p.x,sz:p.z,ex:lx,ez:lz,rel:false,dur:ACTDUR.lay},a.type==='dnk'?dnkPlan(p,d):{}));p.f=Math.atan2(dx,dz);if(a.type==='dnk')contestCue(p,.05);return;}
    const sp=Math.max(6.6,spdOf(p)*1.12);p.vx=dx/d*sp;p.vz=dz/d*sp;p.f=lerpA(p.f,Math.atan2(dx,dz),1-Math.exp(-dt*12));if(a.t>2.6)p.act=null;break;}
  case'lay':p.x=lerp(a.sx,a.ex,ease(u));p.z=lerp(a.sz,a.ez,ease(u));p.vx=p.vz=0;p.y=(jumpH(p)+.25)*Math.sin(Math.PI*u);if(u>=.5&&!a.rel){a.rel=true;release(p,'l');}break;
  case'dnk':{const ld=a.ld||0,v=dnkV(a),top=Math.max(.7,RIMY+.12-p.H.h*1.27);a.top=top;const hz=u<ld?.1*ease(u/ld):.1+.9*(v*.4+ease(v)*.6);p.x=lerp(a.sx,a.ex,hz);p.z=lerp(a.sz,a.ez,hz);p.vx=p.vz=0;
    p.y=u<ld?0:top*(1-(1-v)*(1-v))+(a.dur>.7?Math.sin(Math.PI*v)*(a.cine?.42:.35):0);
    if(u>=1){if(p.dsty){p.f+=DST[p.dsty].turn||0;if(p.dsty==='wind'||p.dsty==='w360')p.M.aR.sh.rotation.x+=Math.PI*2;}if(!has(p)){setAct(p,'drop',{top:p.y});break;}const el=a.cine&&p.dsty==='elbow';setAct(p,'hang',{top:p.y,dur:a.cine?(el?1.15:.7):ACTDUR.hang,dip:el?.32:0,cine:a.cine});release(p,'d');}break;}
  case'hang':p.y=a.top-(a.dip||0)*ease(Math.min(1,u*3));if(u>=1)setAct(p,'drop',{top:p.y});break;
  case'land':p.vx*=.5;p.vz*=.5;break;
  case'drop':{p.y=a.top*(1-u*u);const v=p.tauntK&&posterTarget(p);if(v){const tx=v.x-Math.sin(v.f)*.55,tz=v.z-Math.cos(v.f)*.55,kk=Math.min(1,dt*9);p.x+=(tx-p.x)*kk;p.z+=(tz-p.z)*kk;}else{const bx=p.x-rx;p.x+=Math.sign(bx)*dt*.8;}
    if(u>=1){p.y=0;if(p.tauntK){const k=p.tauntK;p.tauntK=null;if(v){p.f=v.f+Math.PI;if(k==='tpat'){p.x=v.x-Math.sin(v.f)*1.2+Math.cos(v.f)*.55;p.z=v.z-Math.cos(v.f)*1.2-Math.sin(v.f)*.55;p.f=Math.atan2(-Math.cos(v.f),Math.sin(v.f));}}setAct(p,k);return;}setAct(p,'land');return;}break;}
  case'tpat':case'tkick':case'ttoss':p.vx=p.vz=0;break;
  case'upd':{p.vx=p.vz=0;if(u<.38){p.y=0;if(!a.cue){a.cue=1;contestCue(p,.02);}}else{const v=(u-.38)/.62;p.x=lerp(a.sx,a.ex,ease(v));p.z=lerp(a.sz,a.ez,ease(v));p.y=(jumpH(p)+.2)*Math.sin(Math.PI*v);if(v>=.5&&!a.rel){a.rel=true;p.uad=true;release(p,'l');}}break;}
  case'spin':case'cross':case'btb':case'stepb':{const e=ease(u),de=e-a.done;a.done=e;p.x+=a.dx*de;p.z+=a.dz*de;p.vx=p.vz=0;
    if(a.k==='stepb')p.y=.18*Math.sin(Math.PI*u);if(u>=.45&&!a.ank){a.ank=true;if(G.host)ankleCheck(p,a.k);else netSend({k:'mv',m:a.k});}break;}
  case'jump':p.y=jumpH(p)*Math.sin(Math.PI*u);break;
  case'meteor':{p.vx=p.vz=0;p.y=u<.18?0:2.3*Math.sin(Math.PI*(u-.18)/.82);if(u>=.6&&!a.rel){a.rel=true;release(p,'m');}break;}
  case'steal':case'reach':p.vx*=.8;p.vz*=.8;break;}
  if(p.act===a&&a.t>=a.dur){p.act=null;if(p.y<.3)p.y=0;}}

function ankleCheck(p,kind){if(!has(p))return;const rx=rimX(p.team);let best=null,bd=2.5;for(const o of opp(p)){const d=d2(p,o);if(d<bd&&o.stun<=0&&front(p,o,rx,0)>-.2){bd=d;best=o;}}if(!best)return;
  let ch=.04+(p.st.hnd-75)/170-(best.st.stl-60)/300+({spin:.05,cross:.1,btb:.07,stepb:0}[kind]||0);if(best.act&&best.act.k==='steal')ch+=.3;if(best.ctrl==='ai'&&!G.online&&best.team!==G.me.team)ch*=1.25-DIFF[G.diff].cont*.35;
  if(buffOn(p,'ankle'))ch=.97;if(Math.random()<ch){stunP(best,1.25);p.box.ank++;fx('ankle',p);}}
function stunP(o,d){if(o.ctrl==='net'){netSend({k:'stun',w:o.sid,d});o.stun=d;o.stunMax=d;return;}o.stun=d;o.stunMax=d;o.act=null;o.vx=o.vz=0;}
function doSteal(o){const h=B.own;if(!h||h.team===o.team)return;const d=d2(o,h),H=hum(o);if(d>(H?2.1:1.7)||front(o,h,h.x,h.z)<(H?-.35:0))return;
  let ch=(H?.3:.18)+(o.st.stl-h.st.hnd)/200;if(h.act){if(h.act.k==='gather')ch+=.15;else if(['spin','cross','btb','stepb'].includes(h.act.k))ch*=H?.8:.5;else ch*=H?.55:.3;}
  if(o.ctrl==='ai'&&!G.online&&o.team!==G.me.team)ch*=[.6,.85,1,1.55][G.diff];if(h.ctrl==='ai'&&!G.online&&h.team!==G.me.team&&G.diff===3)ch*=.65;
  if(buffOn(o,'flash'))ch=Math.max(ch,.75);if(buffOn(o,'glass'))ch+=.12;if(buffOn(h,'tank'))ch=0;ch=clamp(ch,0,H?.88:.8);
  if(Math.random()<ch){o.box.stl++;if(Math.random()<.7){setOwner(o);}else{setOwner(null);B.vx=(o.x-h.x)*2+rnd(-1,1);B.vz=(o.z-h.z)*2+rnd(-1,1);B.vy=2.2;B.lt=o;}h.act=null;G.shot=24;fx('steal',o);}
  else if(o.ctrl!=='net'){o.act=null;setAct(o,'reach');}}
function bestPass(p,ix,iz){let best=null,bs=-1e9;for(const m of mates(p)){const dx=m.x-p.x,dz=m.z-p.z,d=hyp(dx,dz);if(d<1)continue;const[o,od]=nearestOpp(m);let s=-d*.25+Math.min(od,4)*1.2+(9-hyp(m.x-rimX(p.team),m.z))*.3;
  if(ix||iz){s+=((dx*ix+dz*iz)/(d*(hyp(ix,iz)||1)))*6;}if(m.ctrl==='me')s+=1.5;for(const q of opp(p)){const t=clamp(((q.x-p.x)*dx+(q.z-p.z)*dz)/(d*d),0,1);if(hyp(p.x+dx*t-q.x,p.z+dz*t-q.z)<.8)s-=4;}if(s>bs){bs=s;best=m;}}return best;}
function doPass(p,to){if(!has(p)||!to)return;const d=d2(p,to),dur=clamp(d/15+.1,.18,.9);
  const tx=to.x+to.vx*dur,tz=to.z+to.vz*dur;let lob=false;for(const q of opp(p)){const dx=tx-p.x,dz=tz-p.z,dd=hyp(dx,dz)||1,t=clamp(((q.x-p.x)*dx+(q.z-p.z)*dz)/(dd*dd),0,1);if(hyp(p.x+dx*t-q.x,p.z+dz*t-q.z)<.7)lob=true;}
  B.own=null;B.st='pass';B.pa={sx:B.x,sy:B.y,sz:B.z,tx,tz,ty:1.25,dur:lob?dur*1.25:dur,arc:lob?1.6:.25+d*.02,t:0,from:p,to,chk:new Set()};B.lt=p;p.hold=0;
  netSend({k:'fly',m:'pa',a:[B.pa.sx,B.pa.sy,B.pa.sz,tx,1.25,tz,B.pa.dur,B.pa.arc],t0:netNow()});SFX.click();}

/* release: shot, layup or dunk. Host decides if it goes in */
function release(p,type,q,green){if(type!=='d')SFX.release();if(!G.host){if(p.ctrl==='me'){netSend({k:'rel',ty:type,q:q||0,g:green?1:0,x:p.x,z:p.z,u:p.uad?1:0,su:p.sure?1:0});p.uad=false;p.sure=false;}return;}doRel(p,type,q,green);}
function doRel(p,type,q,green){if(!has(p))return;const rx=rimX(p.team),d=hyp(p.x-rx,p.z),three=type==='j'&&isThree(p.x,p.z,p.team),st=p.st;
  p.box.fga++;if(three)p.box.tpa++;
  if(type==='m'){meteorRel(p);return;}
  /* block */
  let blocker=null;if(type==='j'&&green&&hum(p)&&G.mode!=='3pt'&&!opp(p).some(o=>o.stun<=0&&d2(o,p)<1.1))p.sure=true;/* human green release = sure basket, unless smothered */
  const range=p.sure?-1:type==='d'?1.25:type==='l'?1.55:1.35;
  for(const o of opp(p)){const H=hum(o),rg=range+(H?.45:0),jumping=(o.act&&o.act.k==='jump')||o.y>(H?.12:.25);if(!jumping||o.stun>0)continue;const od=d2(o,p);if(od>rg)continue;
    let ch=o.st.blk/100*(type==='d'?.32:type==='l'?.55:.5)*(1-od/rg*.6)*1.7*(H?1.35:1);if(front(p,o,rx,0)<-.3)ch*=H?.6:.4;if(p.uad)ch*=.3;if(o.ctrl==='ai'&&!G.online&&o.team!==G.me.team)ch*=DIFF[G.diff].blk;if(p.ctrl==='ai'&&!G.online&&p.team!==G.me.team&&G.diff===3)ch*=.7;
    if(buffOn(o,'quake'))ch*=1.5;if(buffOn(p,'snipe'))ch=0;if(type==='d'&&p.flyArm)ch*=.2;if(type==='d'&&buffOn(p,'quake'))ch*=.3;if(p.H.h-o.H.h>.15)ch*=.8;
    if(Math.random()<clamp(ch,0,H?.9:.85)){blocker=o;break;}}
  if(type==='d')p.flyArm=false;const uad=p.uad;p.uad=false;const sure=p.sure;p.sure=false;
  if(blocker){blocker.box.blk++;B.own=null;B.st='loose';B.lt=blocker;B.reb=true;const bx=p.x-rx,bz=p.z,bl=hyp(bx,bz)||1;B.vx=bx/bl*rnd(4,7)+rnd(-1.5,1.5);B.vz=bz/bl*rnd(4,7)+rnd(-2,2);B.vy=rnd(1,3.5);fx('block',blocker);G.shot=24;return;}
  /* make chance */
  let pr;if(type==='d')pr=.8+st.dnk/600;else if(type==='l')pr=.52+st.fin/260-Math.max(0,d-1.6)*.04+(uad?.06:0);
  else{if(d<2.3)pr=.42+st.fin/320;else if(three)pr=.1+st.sh3/215-Math.max(0,d-7.7)*.09;else pr=.2+st.mid/230-(d-2.3)*.012;pr*=hum(p)?.1+.8*(q||0):.25+.85*(q||0);if(green)pr+=.24;if(p.sbT>0)pr+=.06;}
  let cont=0;for(const o of opp(p)){const od=d2(o,p);if(od>2.3||o.stun>0)continue;let c=(1-od/2.3)*(type==='j'?.5:type==='l'?.38:.2);if(front(p,o,rx,0)<0)c*=.35;if(o.y>.2)c*=1.4;c*=.7+o.st.blk/330;cont=Math.max(cont,c);}
  if(uad)cont*=.5;if(buffOn(p,'fade'))cont*=.12;if(buffOn(p,'snipe'))cont*=.3;if(buffOn(p,'tank')&&type!=='j')cont*=.4;pr*=1-cont;
  if(buffOn(p,'rain')&&three)pr+=.18;if(buffOn(p,'snipe')&&!three&&type==='j')pr+=.25;if(buffOn(p,'quake')&&type==='d')pr=1;
  if(p.ctrl==='ai'&&!G.online)pr*=diffOf(p).acc;if(p.passFrom&&p.passFrom!==p&&buffOn(p.passFrom,'dime')&&G.time-p.passT<6)pr+=.18;
  if(G.mode==='3pt'&&type==='j')pr=green?.78+st.sh3/600:Math.min(pr,.3);/* contest green can still rim out */pr=clamp(pr,.03,type==='j'&&green&&cont<.1?.98:.95);if(sure)pr=1;if(G.mode==='dunk'&&type==='d')pr=G.C.make?1:0;const made=Math.random()<pr;
  const pts=type==='j'&&three?3:2;
  if(type==='d'){B.own=null;B.lt=p;p.box.dnk+=made?1:0;if(made){goNet(p,pts,'d');if(hum(p))posterize(p,rx);}else{B.st='loose';B.reb=true;B.x=rx-Math.sign(rx)*.3;B.y=RIMY+.1;B.vx=-Math.sign(rx)*rnd(2,4);B.vz=rnd(-2,2);B.vy=rnd(2,3.5);SFX.rim();fx('rimout',p);}return;}
  /* flight */
  const sx=B.x,sy=B.y,sz=B.z;let tx=rx,ty=RIMY+.05,tz=0;
  const sgn=Math.sign(rx),side=Math.abs(p.z)>.15?Math.sign(p.z):(Math.random()<.5?1:-1);let bank=false,hit=null;
  if(made&&!uad&&!three&&Math.abs(p.z)>(type==='l'?.35:1.1)&&d>1&&d<6.8&&Math.random()<(type==='l'?.6:.4)){bank=true;tx=sgn*(BBX-BR-.03);ty=RIMY+rnd(.38,.55);tz=side*rnd(.18,.3);}
  else if(!made){if(Math.random()<(d<4?.4:.25)){hit='board';tx=sgn*(BBX-BR+.01);ty=RIMY+rnd(.15,.6);tz=side*rnd(0,.45);}
    else{hit='rim';const toward=Math.atan2(p.z,p.x-rx),ang=toward+rnd(-1.1,1.1)+(Math.random()<.45?Math.PI:0),qx=rx+Math.cos(ang)*RIMR,qz=Math.sin(ang)*RIMR;
      const ox=qx-rx,oz=qz,ol=hyp(ox,oz)||1,nx=ox/ol*.7,nz=oz/ol*.7,ny=.7;tx=qx+nx*(BR-.03);ty=RIMY+ny*(BR-.03);tz=qz+nz*(BR-.03);}}
  const hook=uad&&made&&type==='l',dur=hook?.5:(type==='l'?.42:.62+d*.055)*(bank?.92:1),arc=hook?.8:type==='l'?.55:1.05+d*.08;
  B.own=null;B.st='fly';B.lt=p;B.fl={sx,sy,sz,tx,ty,tz,dur,arc,t:0,made,p,pts,type,three,bank,hit,clockLeft:G.clock};
  netSend({k:'fly',m:'sh',a:[sx,sy,sz,tx,ty,tz,dur,arc],t0:netNow()});if(hook&&!G.mode)fx('uau',p);}
/* dunk ON someone: the defender is knocked flat, the dunker lands over them and taunts (humans only) */
function posterize(p,rx){let v=null,vd=1.55;for(const o of opp(p)){const od=d2(o,p);if(od<vd&&o.stun<=0){vd=od;v=o;}}if(!v)return;
  v.f=Math.atan2(rx-v.x,-v.z);const k=['tpat','tkick','ttoss'][Math.random()*3|0];
  if(v.ctrl==='net')netSend({k:'stun',w:v.sid,d:3.2,pz:1,f:+v.f.toFixed(2)});else{v.act=null;v.vx=v.vz=0;}v.stun=3.2;v.stunMax=3.2;v.poster=true;
  G.deadT=3.6;if(k==='ttoss')G.toss={p,t:0};fx('pz_'+k,p);}
function posterTarget(p){let v=null,vd=3;for(const o of opp(p)){const od=d2(o,p);if(o.poster&&od<vd){vd=od;v=o;}}return v;}
function tossStep(dt){const T0=G.toss;if(!T0)return;T0.t+=dt;const p=T0.p;
  if(T0.t>1.05&&T0.t<1.55){if(B.st!=='hold'||B.own!==p){B.own=p;B.st='hold';}}
  else if(T0.t>=1.55){G.toss=null;B.own=null;B.st='loose';B.reb=false;const a=p.f+(Math.random()<.5?1:-1)*rnd(.4,1);B.vx=Math.sin(a)*9;B.vz=Math.cos(a)*9;B.vy=6.5;SFX.bounce();}}
function goNet(p,pts,type){if(G&&!G.mode&&!G.ot&&B.fl&&B.fl.clockLeft!=null&&B.fl.clockLeft<1)setTimeout(()=>{if(G&&!G.done)fx('bzb',p);},450);if(type==='d')B.vy=-4;else if(!(B.vy<0))B.vy=-3;B.st='net';B.fl={t:0,dur:.32,x:rimX(p.team),p,pts,type};B.own=null;score(p,pts,type);}
function score(p,pts,type){if(G&&G.mode){const h=hoopOf(rimX(p.team));netKick(h,type==='d'?2.6:1.6);if(type==='d')h.shake=.6;contestScore(p,pts,type);return;}const team=p?p.team:0;G.score[team]+=pts;if(p){p.box.pts+=pts;p.box.fgm++;if(pts===3)p.box.tpm++;if(p.passFrom&&G.time-p.passT<6&&p.passFrom.team===p.team&&p.passFrom!==p){p.passFrom.box.ast++;}p.passFrom=null;}
  const h=hoopOf(rimX(team));netKick(h,type==='d'||type==='m'?2.6:1.6);if(type==='d')h.shake=.6;
  fx(type==='m'?'meteor':type==='d'?'dunk':pts===3?'three':'make',p);if(G.ot){G.phase='over';G.overT=0;return;}G.phase='dead';G.deadT=1.7;G.nextTeam=1-team;}

/* ---------- movement ---------- */
function spdOf(p){let s=5.1*(.78+p.st.spd/350);if(buffOn(p,'stride'))s*=1.3;if(buffOn(p,'flash'))s*=1.4;if(buffOn(p,'tank'))s*=1.15;if(has(p))s*=.93;if(p.ctrl==='ai'&&G&&!G.online)s*=diffOf(p).spd;return s;}
const POSACT={meteor:1,upd:1,tpat:1,tkick:1,ttoss:1,lay:1,dnk:1,hang:1,drop:1,spin:1,cross:1,btb:1,stepb:1};
function moveStep(p,dt){if(p.ctrl==='net'){const k=1-Math.exp(-dt*14),sn=snapAt(p,35);if(sn){p.x=sn[1];p.y=sn[2];p.z=sn[3];p.f=sn[4];}else{p.x+=(p.nx-p.x)*k;p.z+=(p.nz-p.z)*k;p.y+=(p.ny-p.y)*k;p.f=lerpA(p.f,p.nf,k);}p.spd=lerp(p.spd,p.nspd||0,k);p.ph+=p.spd*dt*2.3;if(p.stun>0)p.stun-=dt;return;}
  for(const k in p.cd)if(p.cd[k]>0)p.cd[k]-=dt;if(p.buffT>0)p.buffT-=dt;if(p.sbT>0)p.sbT-=dt;
  if(p.stun>0){p.stun-=dt;p.vx=p.vz=0;p.spd=0;if(p.y>0)p.y=Math.max(0,p.y-dt*4);return;}
  const a=p.act&&p.act.k;
  if(!POSACT[a]){let wx=p.wx||0,wz=p.wz||0;if(a==='gather'||a==='shoot'||a==='pass'){wx*=.12;wz*=.12;}if(a==='steal'||a==='reach'){wx*=.3;wz*=.3;}
    if(a!=='drive'){const k=Math.min(1,dt*(p.y>0?2:9));p.vx+=(wx-p.vx)*k;p.vz+=(wz-p.vz)*k;}
    p.x+=p.vx*dt;p.z+=p.vz*dt;}
  p.x=clamp(p.x,-14.8,14.8);p.z=clamp(p.z,-8.2,8.2);
  p.spd=POSACT[a]?3:hyp(p.vx,p.vz);p.ph+=p.spd*dt*2.3;if(p.spd>4&&Math.random()<dt*.6)SFX.squeak();
  if(!a||a==='drive'){if(p.spd>.6&&!(p.guard&&p.spd<3))p.f=lerpA(p.f,Math.atan2(p.vx,p.vz),1-Math.exp(-dt*10));
    else if(p.face!=null)p.f=lerpA(p.f,p.face,1-Math.exp(-dt*8));}}
function separate(){const ps=G.ps;for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){const a=ps[i],b=ps[j];if(a.gone||b.gone||a.poster||b.poster)continue;const dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz),r=.36*(a.M.sc+b.M.sc);
  if(d<r&&d>1e-4&&Math.abs(a.y-b.y)<1){const push=(r-d)/2,nx=dx/d,nz=dz/d;const am=a.ctrl==='net'||POSACT[a.act&&a.act.k]?0:1,bm=b.ctrl==='net'||POSACT[b.act&&b.act.k]?0:1;
    if(buffOn(a,'tank')&&has(a)){b.x+=nx*push*2;b.z+=nz*push*2;continue;}if(buffOn(b,'tank')&&has(b)){a.x-=nx*push*2;a.z-=nz*push*2;continue;}
    const s=am+bm||1;a.x-=nx*push*2*am/s;a.z-=nz*push*2*am/s;b.x+=nx*push*2*bm/s;b.z+=nz*push*2*bm/s;}}}

/* ---------- ball (host) ---------- */
let rimSndT=0;
function ballStep(dt){rimSndT-=dt;
  if(B.st==='hold'&&B.own){ballFollow(B.own,dt);return;}
  if(B.st==='fly'){const f=B.fl;f.t+=dt;const u=Math.min(1,f.t/f.dur);B.x=lerp(f.sx,f.tx,u);B.z=lerp(f.sz,f.tz,u);B.y=lerp(f.sy,f.ty,u)+4*f.arc*u*(1-u);
    B.vx=(f.tx-f.sx)/f.dur;B.vz=(f.tz-f.sz)/f.dur;B.vy=(f.ty-f.sy)/f.dur+4*f.arc*(1-2*u)/f.dur;
    if(u>=1){const rx=rimX(f.p.team);
      if(f.bank){/* off the glass and down into the rim */f.bank=false;SFX.board();if(f.type==='m')fx('shatter',f.p);const h=hoopOf(rx);if(h)h.shake=Math.max(h.shake||0,.25);
        Object.assign(f,{sx:B.x,sy:B.y,sz:B.z,tx:rx-Math.sign(rx)*.03,ty:RIMY+.02,tz:B.z*.15,t:0,dur:.24,arc:.04});netSend({k:'fly',m:'sh',a:[f.sx,f.sy,f.sz,f.tx,f.ty,f.tz,f.dur,f.arc],t0:netNow()});return;}
      if(f.made){goNet(f.p,f.pts,f.type);}
      else{/* hand the ball to real physics right at the rim or glass so it bounces off naturally */B.st='loose';B.reb=true;B.noIn=.9;G.shot=24;netKick(hoopOf(rx),.5);fx('miss',f.p);
        const sp=hyp(B.vx,B.vz);if(sp>9){B.vx*=9/sp;B.vz*=9/sp;}B.vz+=rnd(-.4,.4);}}return;}
  if(B.st==='net'){const f=B.fl;f.t+=dt;const k=1-Math.exp(-dt*16);B.x+=(f.x-B.x)*k;B.z+=(0-B.z)*k;if(!(B.vy<0))B.vy=-2;B.vy+=(-2.1-B.vy)*Math.min(1,dt*10);B.y=Math.min(B.y,RIMY)+B.vy*dt;
    if(B.y<=RIMY-.62||f.t>.6){B.st='loose';B.vx=-Math.sign(f.x)*.6;B.vz=rnd(-.3,.3);B.reb=false;}return;}
  if(B.st==='pass'){const a=B.pa;a.t+=dt;const u=Math.min(1,a.t/a.dur);B.x=lerp(a.sx,a.tx,u);B.z=lerp(a.sz,a.tz,u);B.y=lerp(a.sy,a.ty,u)+4*a.arc*u*(1-u);
    for(const o of opp(a.from)){if(o.stun>0||a.chk.has(o)||buffOn(a.from,'dime'))continue;if(hyp(o.x-B.x,o.z-B.z)<(hum(o)?.95:.7)&&B.y<o.y+o.H.h+.45){a.chk.add(o);let ch=o.st.stl/(hum(o)?230:320);if(o.ctrl==='ai'&&!G.online&&o.team!==G.me.team)ch*=[.4,.75,1,1.75][G.diff];if(buffOn(o,'flash'))ch=Math.max(ch,.6);
      if(Math.random()<ch){o.box.stl++;setOwner(o);G.shot=24;fx('steal',o);return;}}}
    if(u>=1){const to=a.to;if(!(to.gone||to.stun>0))SFX.catch();if(to.gone||to.stun>0){B.st='loose';B.vx=(a.tx-a.sx)/a.dur*.5;B.vz=(a.tz-a.sz)/a.dur*.5;B.vy=0;}else{setOwner(to);to.passFrom=a.from;to.passT=G.time;}}return;}
  /* loose ball */
  if(B.noIn>0)B.noIn-=dt;const py=B.y;B.vy-=9.8*dt;B.x+=B.vx*dt;B.y+=B.vy*dt;B.z+=B.vz*dt;
  if(B.y<BR){B.y=BR;if(B.vy<-1.2){B.vy=-B.vy*.68;if(B.vy>1.5)SFX.bounce();}else B.vy=0;B.vx*=.88;B.vz*=.88;
    if(G.phase==='live'&&(Math.abs(B.x)>CL+.05||Math.abs(B.z)>CW+.05))outOfBounds();}
  if(B.vy===0&&B.y<=BR){B.vx*=1-Math.min(1,dt*1.4);B.vz*=1-Math.min(1,dt*1.4);}
  for(const s of[1,-1]){const bx=s*BBX;if(Math.abs(B.z)<.9+BR&&B.y>2.9-BR&&B.y<3.95+BR&&Math.abs(B.x-bx)<BR+.03&&s*B.vx>0){B.x=bx-s*(BR+.03);B.vx=-B.vx*.55;SFX.board();}
    const cx=s*RIMX,hx=B.x-cx,hz=B.z,hl=hyp(hx,hz)||1e-4,qx=cx+hx/hl*RIMR,qz=hz/hl*RIMR,dx=B.x-qx,dy=B.y-RIMY,dz=B.z-qz,dl=hyp(dx,dy,dz);
    if(dl<BR+.02&&dl>1e-4){const nx=dx/dl,ny=dy/dl,nz=dz/dl;B.x=qx+nx*(BR+.021);B.y=RIMY+ny*(BR+.021);B.z=qz+nz*(BR+.021);const vn=B.vx*nx+B.vy*ny+B.vz*nz;if(vn<0){B.vx-=1.55*vn*nx;B.vy-=1.55*vn*ny;B.vz-=1.55*vn*nz;if(rimSndT<=0){SFX.rim();rimSndT=.15;}}}
    if(py>=RIMY&&B.y<RIMY&&hl<RIMR-.06&&B.vy<0&&G.phase==='live'&&!(B.noIn>0)){const team=s>0?0:1;const lt=B.lt&&B.lt.team===team?B.lt:G.ps.find(q=>q.team===team);if(lt){B.vx*=.2;B.vz*=.2;goNet(lt,2,'t');return;}}}
  if(G.phase!=='live')return;
  let best=null,bd=.8;for(const p of G.ps){if(p.gone||p.stun>0||p.cd.grab>0)continue;const a=p.act&&p.act.k;if(a==='dnk'||a==='hang'||a==='lay'||a==='upd'||a==='shoot'||a==='drop'||a==='meteor')continue;
    const d=hyp(p.x-B.x,p.z-B.z);if(buffOn(p,'glass')&&B.reb&&d<4&&B.y<4.2){B.vx+=(p.x-B.x)*dt*6;B.vz+=(p.z-B.z)*dt*6;}
    if(d<bd&&B.y<p.y+p.H.h*1.24&&B.y>p.y-.3){bd=d;best=p;}}
  if(best){SFX.catch();if(B.reb){best.box.reb++;B.reb=false;}if(G.poss!==best.team)G.shot=24;G.poss=best.team;setOwner(best);best.act=best.act&&best.act.k==='jump'?best.act:null;}}
function outOfBounds(){if(G.mode)return;const lt=B.lt;const team=lt?1-lt.team:1-G.poss;fx('out',null);G.phase='dead';G.deadT=1.1;G.nextTeam=team;G.nextX=B.x;G.nextZ=B.z;B.vx=B.vz=0;}
function teleport(p,x,z){p.sb=null;p.x=p.nx=x;p.z=p.nz=z;p.vx=p.vz=0;p.act=null;if(p.ctrl==='net')netSend({k:'tp',w:p.sid,x,z});}
function inbound(team,x,z){const tm=G.ps.filter(p=>p.team===team&&!p.gone);if(!tm.length){G.phase='live';return;}
  let rec=tm[0];const me=tm.find(p=>p.ctrl==='me');if(G.online)rec=pick(tm);else if(me&&Math.random()<.7)rec=me;else rec=pick(tm);
  const hx=rimX(1-team);if(x==null){x=hx-Math.sign(hx)*1.4;z=rnd(-1.6,1.6);}else{x=clamp(x,-13.5,13.5);z=clamp(z,-7,7);}
  teleport(rec,x,z);rec.f=Math.atan2(rimX(team)-x,-z);setOwner(rec);G.shot=24;G.poss=team;G.phase='live';B.reb=false;G.nextX=G.nextZ=null;}

/* ---------- rules ---------- */
function rules(dt){
  if(G.phase==='intro'){G.introT-=dt;if(G.introT<=0){G.phase='live';SFX.whistle();}return;}
  if(G.phase==='dead'){G.deadT-=dt;if(G.deadT<=0)inbound(G.nextTeam,G.nextX,G.nextZ);return;}
  if(G.phase==='over'){G.overT+=dt;if(G.overT>2.4&&!G.done)finish();return;}
  if(G.phase!=='live')return;
  if(!G.ot)G.clock=Math.max(0,G.clock-dt);
  if(B.own&&!G.ot||B.own&&G.ot){G.poss=B.own.team;G.shot-=dt;if(G.shot<=0){const o=B.own;fx('clock',o);G.phase='dead';G.deadT=1.2;G.nextTeam=1-o.team;G.nextX=o.x;G.nextZ=o.z;setOwner(null);B.vx=B.vz=0;B.vy=1;}}
  if(G.clock<=0&&!G.ot&&B.st!=='fly'&&B.st!=='net'&&!shotLive(dt)){if(G.score[0]!==G.score[1]){G.phase='over';G.overT=0;fx('final',null);}else{G.ot=true;G.bzW=0;fx('ot',null);}}}

/* ---------- effects and pop-ups (host sends them to everyone) ---------- */
function fx(kind,p,remote){if(!remote&&G&&G.online&&G.host)netSend({k:'fx',m:kind,w:p?p.sid:''});const nm=p?p.H.n:'';const mine=p&&G&&p.team===G.me.team;
  switch(kind){
  case'make':SFX.swish();crowd.cheer(1.2);SFX.cheer();note((mine?'+2 ':'')+nm);break;
  case'three':SFX.swish();crowd.cheer(3);SFX.cheer(true);pop(L('3 ĐIỂM!','THREE!'),'#ffd23f');note('+3 '+nm);break;
  case'dunk':SFX.slam();crowd.cheer(3.5);SFX.cheer(true);pop(L('ÚP RỔ!','SLAM DUNK!'),'#ff7a1a');note(nm);shake=.5;break;
  case'block':SFX.slam();SFX.ooh();crowd.cheer(2);pop(L('CHẶN BÓNG!','BLOCKED!'),'#5aa0ff');note(nm);break;
  case'steal':SFX.steal();crowd.cheer(1.5);pop(L('CƯỚP BÓNG!','STOLEN!'),'#3dff7a');note(nm);break;
  case'ankle':SFX.ooh();crowd.cheer(3);SFX.cheer(true);pop(L('BẺ CỔ CHÂN!','ANKLES BROKEN!'),'#ff5ad5');note(nm);break;
  case'rimout':SFX.rim();note(L('Úp trượt!','Missed dunk!'));break;
  case'pz_tpat':case'pz_tkick':case'pz_ttoss':shake=.8;SFX.ooh();crowd.cheer(4);setTimeout(()=>{if(G)pop(L('ÚP LÊN ĐẦU!','POSTERIZED!'),'#ff3d6e');},650);if(p&&p.ctrl!=='net'){p.tauntK=kind.slice(3);}
    if(p)note(nm+' · '+({pz_tpat:L('xoa đầu đối thủ','pats their head'),pz_tkick:L('đạp nhẹ đối thủ','gives them a nudge'),pz_ttoss:L('ném bóng đi chỗ khác','tosses the ball away')})[kind]);break;
  case'fireball':fireT=Math.max(fireT,2.2);SFX.fire();break;
  case'shatter':shatterBoard(p?rimX(p.team):RIMX);SFX.shatter();shake=1.1;crowd.cheer(5);break;
  case'meteor':SFX.cheer(true);crowd.cheer(6);pop(L('BỂ BẢNG! +10 ĐIỂM','BACKBOARD SMASHED! +10'),'#ff6a00');note('+10 '+nm);break;
  case'miss':if(remote)SFX.rim();break;
  case'out':SFX.whistle();note(L('Bóng ra ngoài','Out of bounds'));break;
  case'clock':SFX.buzzer();note(L('Hết 24 giây!','Shot clock violation!'));break;
  case'final':if(!(bzT>0))SFX.buzzer();crowd.cheer(3);SFX.cheer(true);pop(L('HẾT GIỜ!','FINAL!'),'#fff');break;
  case'uau':if(p){const rx=rimX(p.team);const ez=p.act&&p.act.k==='upd'?p.act.ez:null;UAU={g:G,p,t:0,sd:ez?Math.sign(ez):Math.abs(p.z)>.2?Math.sign(p.z):1,rx};}SFX.ooh();crowd.cheer(4);SFX.cheer(true);pop(L('MÓC RỔ UP AND UNDER!','UP AND UNDER!'),'#3de0ff');note(nm);break;
  case'bzb':crowd.cheer(6);SFX.cheer(true);pop(L('NÉM KỊP GIỜ!','BUZZER BEATER!'),'#ff3d3d');break;
  case'ot':SFX.whistle();pop(L('HÒA! Ai ghi trước sẽ thắng','TIED! Next basket wins'),'#ffd23f');break;}}
let shake=0;

/* ---------- AI ---------- */
const SPOTS={1:[[7.2,0]],2:[[7,1.2],[5.4,-4.7]],3:[[7.2,0],[5.6,4.8],[5.6,-4.8]],5:[[7.4,0],[5.8,4.9],[5.8,-4.9],[1.3,6.4],[2.3,-2.4]]};
function steer(p,tx,tz,fast){const dx=tx-p.x,dz=tz-p.z,d=hyp(dx,dz);if(d<.25){p.wx=p.wz=0;return d;}const s=spdOf(p)*(fast&&d>4?1.22:1)*Math.min(1,d/1.2);p.wx=dx/d*s;p.wz=dz/d*s;return d;}
function aiTick(p,dt){p.wx=p.wz=0;p.guard=false;p.face=null;if(p.stun>0||!G||G.phase==='over')return;const D=diffOf(p);
  if(p.jumpAt&&G.time>=p.jumpAt){p.jumpAt=0;const s=B.own||(B.fl&&B.fl.p);if(s&&s.team!==p.team&&d2(p,s)<2.9)startJump(p);}
  if(p.act&&p.act.k!=='drive')return;if(G.phase!=='live'){const rx=rimX(p.team),sp=SPOTS[G.fmt][p.idx%SPOTS[G.fmt].length];steer(p,rx-Math.sign(rx)*sp[0]*1.3,sp[1]*.8);return;}
  if(has(p)){aiHandler(p,dt,D);return;}
  const rx=rimX(p.team),sg=Math.sign(rx);
  /* loose ball: two closest players of each team go for it */
  if(B.st==='loose'||(B.st==='fly'&&B.fl&&!B.fl.made&&B.fl.t>B.fl.dur*.5)){const tm=G.ps.filter(q=>q.team===p.team&&!q.gone).sort((a,b)=>d2(a,B)-d2(b,B));
    if(tm.indexOf(p)<2){const tx=B.st==='fly'?B.fl.tx-Math.sign(B.fl.tx)*.9:B.x+B.vx*.3,tz=B.st==='fly'?B.fl.tz:B.z+B.vz*.3;steer(p,tx,tz,true);
      if(B.st==='loose'&&B.y>1.7&&B.y<p.H.h+jumpH(p)+1&&B.vy<1&&d2(p,B)<1.3&&Math.random()<dt*8)startJump(p);return;}}
  const offense=(B.own&&B.own.team===p.team)||(B.st==='pass'&&B.pa.from.team===p.team)||(B.st!=='hold'&&B.st!=='pass'&&G.poss===p.team);
  if(offense){const sp=SPOTS[G.fmt][p.idx%SPOTS[G.fmt].length];let tx=rx-sg*sp[0],tz=sp[1];
    if(p.cut>0){p.cut-=dt;tx=rx-sg*1.5;tz=Math.sign(p.z||1)*.7;}else if(G.fmt>1&&Math.random()<dt*.09)p.cut=1.6;
    const h=B.own;if(h&&h!==p&&hyp(tx-h.x,tz-h.z)<2.6){tz+=tz>h.z?2.4:-2.4;}
    steer(p,tx,clamp(tz,-7,7),true);p.face=Math.atan2((h||B).x-p.x,(h||B).z-p.z);return;}
  /* defense: man to man */
  const them=G.ps.filter(q=>q.team!==p.team&&!q.gone);if(!them.length)return;const man=them[p.idx%them.length],hx=rimX(man.team);
  const mr=hyp(man.x-hx,man.z);let gap=has(man)?clamp(1.05-D.cont*.22,.7,1.05):1.3+mr*.12;if(mr>9)gap+=1;
  let tx=man.x+(hx-man.x)/(mr||1)*gap,tz=man.z+(-man.z)/(mr||1)*gap;
  const h=B.own;if(h&&h!==man&&h.team!==p.team&&hyp(h.x-hx,h.z)<3.3&&d2(p,h)<4.5){tx=lerp(h.x,hx,.35);tz=lerp(h.z,0,.35);}
  steer(p,tx,tz,true);p.guard=true;p.face=Math.atan2(man.x-p.x,man.z-p.z);
  if(has(man)&&d2(p,man)<1.45&&p.cd.stl<=0&&Math.random()<D.stl*dt*.85)startSteal(p);}
function aiHandler(p,dt,D){p.hold+=dt;const rx=rimX(p.team),dr=rimD(p),st=p.st;const[def,dd]=nearestOpp(p);const inFront=def&&front(p,def,rx,0)>.3;
  const open=!def||dd>2||!inFront;const three=isThree(p.x,p.z,p.team);
  /* default: walk the ball toward a good spot, drive at the rim */
  let tx=rx-Math.sign(rx)*(st.dnk>75||st.fin>88?2.5:5.5),tz=p.z*.6;if(def&&inFront&&dd<1.6){tz=p.z+(p.z>def.z?1.8:-1.8);}
  steer(p,tx,clamp(tz,-6.5,6.5),Math.abs(p.x-rx)>14);p.face=Math.atan2(rx-p.x,-p.z);
  p.ait-=dt;if(p.ait>0)return;p.ait=rnd(.16,.3)+D.react*.4;if(p.hold<.35)return;
  if(Math.abs(p.x)>CL-1.5&&Math.sign(p.x)!==Math.sign(rx))return; /* still bringing it up */
  const me=G.me;if(me&&me.team===p.team&&me!==p&&G.time-me.callT<1.6&&p.hold>.3){if(startPass(p,me))return;}
  if(me&&me.team===p.team&&me!==p&&p.hold>1.4&&Math.random()<.35){const[o2,od2]=nearestOpp(me);if(od2>1.8&&startPass(p,me))return;}
  if(p.buff==null&&p.cd.ab<=0&&Math.random()<.08)useAbility(p);
  const lane=!opp(p).some(o=>{const t=clamp(((o.x-p.x)*(rx-p.x)+(o.z-p.z)*(-p.z))/(dr*dr||1),0,1);return t>0&&t<1&&hyp(p.x+(rx-p.x)*t-o.x,p.z-p.z*t-o.z)<.9;});
  if(dr<2.8){if(st.dnk>68&&startDrive(p,'dnk'))return;if(startDrive(p,'lay'))return;}
  if(dr<5.2&&(lane||st.fin>90)&&Math.random()<.55){if(startDrive(p,st.dnk>78&&Math.random()<.7?'dnk':'lay'))return;}
  let want=three?(st.sh3-58)/32:(dr>2.5&&dr<TPR?(st.mid-55)/45:-1);if(open)want+=.4;else want-=.6;if(dr>8.3)want-=1.2;if(G.shot<4)want+=1.5;if(buffOn(p,'rain')&&three)want+=.8;
  if(want>.25&&Math.random()<.3+want*.25&&p.hold>.7){if(startGather(p)){p.act.rel=p.act.gz*p.act.dur+gauss()*D.sig/p.act.spd;}return;}
  if(def&&inFront&&dd<1.7&&p.cd.mv<=0&&Math.random()<D.move){startMove(p,pick(['spin','cross','btb','cross','stepb']),rx-p.x,-p.z);return;}
  if(G.fmt>1&&((p.hold>2.6&&Math.random()<.5)||(!open&&Math.random()<.3))){if(startPass(p,bestPass(p,0,0)))return;}
  if(G.shot<2.5&&startGather(p)){p.act.rel=p.act.gz*p.act.dur+gauss()*D.sig*1.5/p.act.spd;}}

/* ---------- human input ---------- */
const KEY={};let joy={x:0,y:0};
function humanTick(p,dt){if(!G||G.phase==='over'||(G.mode==='3pt')){p.wx=p.wz=0;p.ix=p.iz=0;if(G&&G.mode==='3pt')p.face=Math.atan2(rimX(p.team)-p.x,-p.z);return;}let ix=(KEY.d?1:0)-(KEY.a?1:0)+joy.x,iz=(KEY.s?1:0)-(KEY.w?1:0)+joy.y;const il=hyp(ix,iz);if(il>1){ix/=il;iz/=il;}
  if(camMode===1&&G){const c=Math.cos(camYaw),s=Math.sin(camYaw);const ax=ix*c+iz*s,az=-ix*s+iz*c;ix=ax;iz=az;}
  const sp=spdOf(p)*(KEY.shift?1.22:1);p.wx=ix*sp;p.wz=iz*sp;p.ix=ix;p.iz=iz;p.guard=false;p.face=null;
  if(!has(p)&&B.own&&B.own.team!==p.team){p.face=Math.atan2(B.own.x-p.x,B.own.z-p.z);if(il<.1)p.guard=true;}
  else if(has(p)&&il<.1)p.face=Math.atan2(rimX(p.team)-p.x,-p.z);}
function humanKey(k,down){const p=G&&G.me;if(!p||G.phase==='over')return;if(G.mode){contestKey(p,k,down);return;}
  if(!down){if(k==='j'&&p.act&&p.act.k==='gather')releaseGather(p);return;}
  if(G.phase!=='live'&&k!=='f')return;
  const hb=has(p),ix=p.ix||0,iz=p.iz||0;
  switch(k){
  case'j':if(hb)startGather(p);else startJump(p);break;
  case' ':startJump(p);break;
  case'e':if(hb)startPass(p,bestPass(p,ix,iz));else if(B.own&&B.own.team===p.team){p.callT=G.time;note(L('Chuyền đây!','Pass it here!'));if(!G.host)netSend({k:'call'});}break;
  case'r':if(hb)startDrive(p,'lay');break;
  case'k':if(hb){if(p.H.id==='kobe'&&(p.fades|0)<4){if(startFade(p)){p.fades=(p.fades|0)+1;note(L('Fadeaway còn ','Fadeaways left: ')+(4-p.fades)+'/4');}}else startDrive(p,'upd');}break;
  case't':if(hb)startDrive(p,'dnk');break;
  case'y':if(hb)startMove(p,'spin',ix,iz);break;
  case'u':if(hb)startMove(p,'cross',ix,iz);break;
  case'o':if(hb)startMove(p,'stepb',ix,iz);break;
  case'v':if(hb)startMove(p,'btb',ix,iz);break;
  case'g':startSteal(p);break;
  case'f':if(G.phase==='live')useAbility(p);break;}}

/* ---------- camera ---------- */
let camMode=0,camYaw=0;const camT=new T.Vector3(),camP=new T.Vector3(0,10,20);
function camStep(dt){if(!G)return;const me=G.me,k=1-Math.exp(-dt*3.2);const hp=$('.sz-help');if(hp)hp.style.opacity=(G.mode==='dunk'&&me&&me.act)||(UAU&&UAU.t<1.75)?'0':'';
  const fx0=lerp(B.x,me?me.x:B.x,.35),fz0=lerp(B.z,me?me.z:B.z,.3);
  if(G.phase==='intro'){const a=G.introT*.5;camP.lerp(new T.Vector3(Math.sin(a)*14,6+G.introT,Math.cos(a)*16),k);camT.lerp(new T.Vector3(0,1.5,0),k);}
  else if(G.mode==='dunk'&&me&&me.act&&(['dnk','hang','drop','land'].includes(me.act.k)||me.act.k==='drive'&&rimD(me)<7)){const rx=rimX(0),sg=Math.sign(rx),sd=1,kc=1-Math.exp(-dt*3);camP.lerp(new T.Vector3(rx-sg*5.2,1.7,sd*6.4),kc);camT.lerp(new T.Vector3(lerp(me.x,rx,.4),1.75,me.z*.4),kc);}
  else if(UAU&&UAU.t<1.75&&UAU.p&&!UAU.p.gone){const p=UAU.p,rx=UAU.rx,sg=Math.sign(rx),kc=1-Math.exp(-dt*(TS<.9?22:7)),z=Math.min(1,UAU.t*2.2);camP.lerp(new T.Vector3(rx-sg*lerp(4.5,1.6,z),lerp(2.8,1.45,z),UAU.sd*lerp(7.5,4.6,z)),kc);camT.lerp(new T.Vector3(lerp(p.x,rx,.4),lerp(1.8,2.35,z),lerp(p.z,0,.35)),kc);}
  else if(camMode===0){camP.lerp(new T.Vector3(fx0*.8,8,14+fz0*.25),k);camT.lerp(new T.Vector3(fx0*.9,.9,fz0*.35),k);}
  else{const tx=me?me.x:B.x,tz=me?me.z:B.z;camYaw=0;camP.lerp(new T.Vector3(tx*.92,5.4,tz+10),k);camT.lerp(new T.Vector3(tx,1.3,tz*.6),k);}
  camera.position.copy(camP);if(shake>0){shake-=dt;camera.position.x+=Math.sin(shake*90)*shake*.25;camera.position.y+=Math.cos(shake*70)*shake*.2;}camera.lookAt(camT);}

/* ---------- HUD ---------- */
const hud=document.createElement('div');hud.className='sz';root.appendChild(hud);
hud.innerHTML=`<div class="sz-bug" hidden><div class="t"><i style="background:${COLS[0][0]}"></i><span class="na"></span><em class="sa">0</em></div><div class="c"><b class="clk">6:00</b><small class="shc">24</small></div><div class="t"><em class="sb">0</em><span class="nb"></span><i style="background:${COLS[1][0]}"></i></div></div>
<div class="sz-help" hidden></div><div class="sz-me" hidden><div class="sz-ab"></div><div><b class="mn"></b><div class="ml" style="font-size:12px;opacity:.85"></div></div></div>
<div class="sz-meter"><s></s><i></i></div><div class="sz-bzr"></div><div class="sz-cine"></div><div class="sz-pop"></div><div class="sz-note"></div><div class="sz-top"></div><div class="sz-scrw"></div><div class="sz-touch" hidden></div><div class="sz-lob" hidden></div>`;
const $=s=>hud.querySelector(s);
const HELP=[['WASD',['Di chuyển','Move']],['Shift',['Chạy nhanh','Sprint']],['J',['Giữ để ném, thả trúng ô xanh là vào chắc · Chặn','Hold to shoot, green = sure basket · Block']],['R',['Lên rổ','Layup']],['K',['Up-and-under (Kobe: 4 cú fadeaway chắc vào mỗi trận)','Up-and-under (Kobe: 4 sure fadeaways per match)']],['T',['Úp rổ','Dunk']],['E',['Chuyền · Gọi bóng','Pass · Call for ball']],
  ['Y',['Xoay người','Spin']],['U',['Đảo bóng','Crossover']],['O',['Lùi bước','Step-back']],['V',['Bóng sau lưng','Behind the back']],['G',['Cướp bóng','Steal']],['Space',['Nhảy','Jump']],['F',['Chiêu riêng','Signature']],['C',['Đổi camera','Camera']],['Esc',['Tạm dừng','Pause']]];
function helpHTML(){return HELP.map(([k,t])=>`<span><kbd>${k}</kbd>${LL(t)}</span>`).join('');}
let popT=0,noteT=0;
function pop(t,c){const e=$('.sz-pop');e.textContent=t;e.style.color=c||'#fff';e.classList.add('on');popT=1.3;}
function note(t){const e=$('.sz-note');e.textContent=t;e.classList.add('on');noteT=1.6;}
function meterFlash(g,off,wf,g3){note(g?(g3>1?L('HOÀN HẢO! Lần sau ô xanh 3 điểm nhỏ hơn','PERFECT! Next 3-point green is smaller'):L('HOÀN HẢO! Vào chắc!','PERFECT! Sure basket!')):off<0?(off>-wf*3?L('Hơi sớm','Slightly early'):L('Quá sớm','Early')):(off<wf*3?L('Hơi trễ','Slightly late'):L('Quá trễ','Late')));}
function topBar(){$('.sz-top').innerHTML=`<span class="sz-gem">${SAVE.dia}</span><button class="sz-b g" data-a="mute" style="padding:4px 10px;font-size:13px">${VOL?'🔊':'🔇'}</button>`;}
const fmtClock=c=>{c=Math.max(0,c);if(c<60&&c>0)return c.toFixed(1);const m=Math.floor(c/60),s=Math.floor(c%60);return m+':'+String(s).padStart(2,'0');};
const _pv=new T.Vector3();
function hudStep(dt){if(popT>0){popT-=dt;if(popT<=0)$('.sz-pop').classList.remove('on');}if(noteT>0){noteT-=dt;if(noteT<=0)$('.sz-note').classList.remove('on');}
  const inMatch=!!G&&!G.done;$('.sz-bug').hidden=!inMatch;$('.sz-help').hidden=!inMatch||helpOff||mobile;$('.sz-me').hidden=!inMatch;$('.sz-touch').hidden=!(inMatch&&mobile);$('.sz-top').hidden=inMatch;
  if(!inMatch){$('.sz-meter').style.display='none';return;}
  $('.na').textContent=G.names[0];$('.nb').textContent=G.names[1];$('.sa').textContent=G.score[0];$('.sb').textContent=G.score[1];
  const clkT=G.mode==='dunk'?L('LƯỢT ','DUNK ')+Math.min(5,G.C.n+1)+'/5':G.ot?L('HIỆP PHỤ','OT'):fmtClock(G.clock);$('.clk').textContent=clkT;$('.clk').classList.toggle('red',buzzed()||(G.mode!=='dunk'&&!G.ot&&G.clock<=5&&G.phase==='live'));const sc=$('.shc');sc.textContent=G.phase==='live'&&B.own&&!G.mode?Math.ceil(Math.max(0,G.shot)):'';sc.className='shc'+(G.shot<5?' low':'');
  const me=G.me;if(me){const ab=me.H.ab,p=me.cd.ab>0?(1-me.cd.ab/ab.cd)*100:100,el=$('.sz-ab');el.style.setProperty('--p',p+'%');el.classList.toggle('live',me.buffT>0);
    $('.mn').textContent=me.H.n+' · '+LL(ab.n);$('.ml').textContent=`${me.box.pts} ${L('điểm','pts')} · ${me.box.reb} ${L('bắt bóng','reb')} · ${me.box.ast} ${L('kiến tạo','ast')}`;
    const m=$('.sz-meter');if(me.act&&me.act.k==='gather'){_pv.set(me.x,me.y+me.H.h+.2,me.z).project(camera);const w=renderer.domElement.clientWidth,h=renderer.domElement.clientHeight;
      m.style.display='block';m.style.left=((_pv.x+1)/2*w+38)+'px';m.style.top=((1-_pv.y)/2*h-50)+'px';const wf=greenW(me);m.querySelector('i').style.height=gatherFill(me.act)*100+'%';
      const s=m.querySelector('s');s.style.bottom=((me.act.gz-wf)*100)+'%';s.style.height=(wf*2*100)+'%';}else m.style.display='none';}
  if(G.mode)$('.ml').textContent=G.C.line;
  jumbo.draw(G.score[0],G.score[1],G.mode==='dunk'?clkT:G.ot?'OT':fmtClock(G.clock),G.names[0],G.names[1]);}
let helpOff=false;

/* ---------- screens ---------- */
function screen(html){$('.sz-scrw').innerHTML=html?`<div class="sz-scr">${html}</div>`:'';topBar();}
function statBars(st){return`<div class="sz-stats">${Object.keys(STATN).map(k=>`<div class="sz-stat"><span>${LL(STATN[k])}</span><s><i style="width:${st[k]}%"></i></s><b>${st[k]}</b></div>`).join('')}</div>`;}
function heroGrid(sel){return`<div class="sz-heroes">${HEROES.map(h=>`<button class="sz-hero${h.id===sel?' on':''}${h.lock?' lk':''}" ${h.lock&&!secretOk()?'data-buy="rr_pack"':`data-hero="${h.id}"`}>${h.lock?`<span class="lkb">${secretOk()?'⭐':'🔒'}</span>`:''}<span class="nm">${h.num}</span><b>${esc(h.n)}</b><i>${h.pos} · ${(h.h).toFixed(2)} m</i><i>${esc(LL(h.tag))}</i></button>`).join('')}</div>`;}
function heroDetail(id){const h=HMAP[id],st=effStats(id,SAVE.up[id]);return`<div class="sz-card" style="display:grid;gap:10px"><div><div class="sz-h">${esc(h.full)} <span style="opacity:.5">#${h.num}</span></div><div style="opacity:.8">${esc(LL(h.tag))}</div></div>
  ${statBars(st)}<div style="background:rgba(125,249,255,.08);border:1px solid rgba(125,249,255,.3);border-radius:10px;padding:8px 12px"><b style="color:#7df9ff">F · ${esc(LL(h.ab.n))}</b> <span style="opacity:.85">${esc(LL(h.ab.d))}</span> <small style="opacity:.6">(${h.lock?L('1 lần mỗi trận','once per match'):L('hồi','cooldown')+' '+h.ab.cd+'s'})</small>${h.lock&&!secretOk()?`<div style="margin-top:6px"><button class="sz-b" data-buy="rr_pack">🔒 ${L('Mở khoá: Gói Siêu Sao 259.000đ','Unlock: Superstar Pack 259,000đ')}</button></div>`:''}</div></div>`;}
function showMenu(){leaveLobby();clearMatch();rackClear();const d=dailyFix(SAVE);const ready=(d.gift?0:1)+d.ms.filter(m=>!m.c&&m.p>=MISS.find(x=>x.k===m.k).goal).length;
  screen(`<div class="sz-box"><div class="sz-title">${GAME}</div><div class="sz-sub">${L('Bóng rổ 3D','3D basketball')} · Nexus</div>
  <div class="sz-menu"><button class="sz-b big" data-a="single">${L('Chơi đơn','Single player')} <small>1v1 · 2v2 · 3v3 · 5v5</small></button>
  <button class="sz-b big" data-a="tour">🏆 ${L('Giải đấu','Tournament')} <small>${L('đấu tới chung kết','win the final')}</small></button>
  <button class="sz-b big" data-a="contest">🏅 ${L('Contest · Thi tài','Contest')} <small>${L('úp rổ · ném 3 điểm','dunks · threes')}</small></button>
  <button class="sz-b big" data-a="online">${L('Chơi online','Online')} <small>1v1 · 2v2 · 3v3</small></button>
  <button class="sz-b g" data-a="heroes">${L('Cầu thủ','Players')} <small>${L(HEROES.length+' người','players: '+HEROES.length)}${secretOk()?'':' · 🔒 '+L('Bí Mật','Secret')}</small></button>
  <button class="sz-b g" data-a="wardrobe">👕 ${L('Tủ đồ','Wardrobe')} <small>${L('20 bộ quần áo','20 outfits')}</small></button>
  <button class="sz-b g" data-a="upgrade">${L('Nâng cấp cầu thủ','Upgrade players')} <small class="sz-gem">${SAVE.dia}</small></button>
  <button class="sz-b g" data-a="shop">💎 ${L('Mua kim cương','Buy diamonds')} <small>${L('gói lẻ và Gói Siêu Sao','top-ups and the Superstar Pack')}</small></button>
  <button class="sz-b g" data-a="daily">${L('Nhiệm vụ và quà','Missions and gifts')} <small>${ready?`<b style="color:#3dff7a">${ready} ${L('quà chờ nhận','to claim')}</b>`:L('mỗi ngày','daily')}</small></button>
  <button class="sz-b g" data-a="ref">🎁 ${L('Mã mời bạn bè','Invite code')} <small>${L('nhập mã nhận quà','enter a code, get a gift')}</small></button></div>
  <div style="text-align:center;opacity:.7;font-size:13px">${SAVE.st.g} ${L('trận','matches')} · ${SAVE.st.w} ${L('thắng','wins')} · ${SAVE.st.mvp} MVP · ${L('nhiều điểm nhất','career high')} ${SAVE.st.hi}</div></div>`);}
function showSingle(){const seg=(a,cur,key)=>`<div class="sz-seg">${a.map((x,i)=>`<button class="${x.v===cur?'on':''}" data-set="${key}" data-v="${x.v}">${x.t}${x.s?`<small>${x.s}</small>`:''}</button>`).join('')}</div>`;
  screen(`<div class="sz-box"><div class="sz-h">${L('Chơi đơn','Single player')}</div>
  <div class="sz-card" style="display:grid;gap:12px"><div><b>${L('Chế độ','Mode')}</b>${seg([1,2,3,5].map(n=>({v:n,t:n+'v'+n})),SAVE.fmt,'fmt')}</div>
  <div><b>${L('Độ khó','Difficulty')}</b>${seg(DIFF.map((d,i)=>({v:i,t:LL(d.n),s:LL(d.d)})),SAVE.diff,'diff')}</div>
  <div style="font-size:13px;opacity:.8">${L('Trận 4 phút, đội nhiều điểm hơn thắng. Hòa thì ai ghi trước sẽ thắng.','4-minute match, most points wins. A tie goes to the next basket.')}</div></div>
  <b>${L('Chọn cầu thủ','Pick your player')}</b>${heroGrid(SAVE.hero)}${heroDetail(SAVE.hero)}
  <div class="sz-row"><button class="sz-b g" data-a="menu">${L('Quay lại','Back')}</button><button class="sz-b big" data-a="play">${L('Vào trận','Play')}</button></div></div>`);}
function showHeroes(){screen(`<div class="sz-box"><div class="sz-h">${L('Cầu thủ','Players')}</div><div style="opacity:.8">${L('Mỗi người có điểm mạnh và chiêu riêng (phím F). Cầu thủ Bí Mật có trong Gói Siêu Sao.','Each has their own strengths and a signature skill (F key). The Secret player comes with the Superstar Pack.')}</div>
  ${heroGrid(SAVE.hero)}${heroDetail(SAVE.hero)}<div class="sz-row"><button class="sz-b g" data-a="menu">${L('Quay lại','Back')}</button><button class="sz-b" data-a="upgrade">${L('Nâng cấp người này','Upgrade this player')}</button></div></div>`);}
function showUpgrade(){const id=SAVE.hero,u=HMAP[id].lock?[UMAX,UMAX,UMAX,UMAX]:SAVE.up[id]||[0,0,0,0];
  screen(`<div class="sz-box"><div class="sz-h">${L('Nâng cấp cầu thủ','Upgrade players')}</div><div style="opacity:.8">${L('Mỗi cấp +3 cho các chỉ số trong nhóm. Kim cương kiếm được khi chơi, làm nhiệm vụ và nhận quà mỗi ngày.','Each level adds +3 to that group of stats. Earn diamonds by playing, doing missions and the daily gift.')}</div>
  ${heroGrid(id)}<div class="sz-card sz-up">${UPG.map((g,i)=>{const lv=u[i]|0,c=UCOST[lv];return`<div><b>${LL(g.n)}</b> <small style="opacity:.6">${g.st.map(k=>LL(STATN[k])).join(', ')}</small><div class="sz-pips">${UCOST.map((_,j)=>`<i class="${j<lv?'on':''}"></i>`).join('')}</div></div>
    ${lv>=UMAX?`<b style="color:#3dff7a">${L('Tối đa','Max')}</b>`:`<button class="sz-b" data-up="${i}" ${SAVE.dia<c?'disabled':''}><span class="sz-gem" style="color:#141414">${c}</span></button>`}`;}).join('')}</div>
  ${heroDetail(id)}<div class="sz-row"><button class="sz-b g" data-a="menu">${L('Quay lại','Back')}</button></div></div>`);}
function showDaily(){const d=dailyFix(SAVE);screen(`<div class="sz-box" style="width:min(560px,100%)"><div class="sz-h">${L('Nhiệm vụ và quà hôm nay','Today\'s missions and gift')}</div>
  <div class="sz-card sz-up"><div><b>${L('Quà mỗi ngày','Daily gift')}</b></div>${d.gift?`<b style="opacity:.6">${L('Đã nhận','Claimed')}</b>`:`<button class="sz-b" data-a="gift"><span class="sz-gem" style="color:#141414">30</span></button>`}
  ${d.ms.map((m,i)=>{const M=MISS.find(x=>x.k===m.k),done=m.p>=M.goal;return`<div><b>${LL(M.n)}</b><div style="font-size:12px;opacity:.7">${Math.min(m.p,M.goal)} / ${M.goal}</div></div>${m.c?`<b style="opacity:.6">${L('Đã nhận','Claimed')}</b>`:`<button class="sz-b" data-claim="${i}" ${done?'':'disabled'}><span class="sz-gem" style="color:#141414">${M.gem}</span></button>`}`;}).join('')}</div>
  <div style="font-size:13px;opacity:.75">${L('Mỗi trận cũng cho kim cương: 10 + số điểm bạn ghi, thắng thêm 25, MVP thêm 15. Độ khó càng cao càng nhân nhiều.','Every match pays too: 10 + your points, +25 for a win, +15 for MVP. Higher difficulty multiplies it.')}</div>
  <div class="sz-row"><button class="sz-b g" data-a="menu">${L('Quay lại','Back')}</button></div></div>`);}
function showShop(){const S=window.NexusShop,own=secretOk();const tiers=[[200,19000],[500,35000],[900,55000],[1000,70000],[2000,109000]],vnd=n=>n.toLocaleString('vi-VN')+'đ';
  screen(`<div class="sz-box" style="width:min(620px,100%)"><div class="sz-h">💎 ${L('Mua kim cương','Buy diamonds')}</div><div style="opacity:.8">${L('Kim cương dùng để nâng cấp cầu thủ. Bấm một gói để mua.','Diamonds upgrade your players. Tap one to buy.')}</div>
  <div class="sz-heroes">${tiers.map(([d,p])=>`<button class="sz-hero" data-buy="rr_d${d}" style="text-align:center"><b class="sz-gem">${d.toLocaleString(L('vi-VN','en-US'))}</b><i style="font-size:14px;color:#3dff7a;opacity:1">${vnd(p)}</i></button>`).join('')}</div>
  <button class="sz-b big" data-buy="rr_pack" style="text-align:left;background:linear-gradient(135deg,#ff6a00,#ffd23f)">⭐ ${L('Gói Siêu Sao','Superstar Pack')} · 259.000đ ${own?'✅':''}<small style="display:block;font-size:13px;opacity:.85;text-transform:none">${L('1.700 kim cương + cầu thủ Bí Mật nâng cấp tối đa + chiêu Thiên Thạch Lửa: bóng lửa bể nát bảng rổ, 10 điểm, 1 lần mỗi trận','1,700 diamonds + the fully upgraded Secret player + Fire Meteor: a flaming ball that shatters the backboard, 10 points, once per match')}</small></button>
  <button class="sz-b g" data-buy="all" style="text-align:left">♾️ Nexus Infinity · 500.000đ <small style="display:block;font-size:12px;opacity:.8">${L('Gói tổng của Rim Rush, Last Zone và Solaria','The packs for Rim Rush, Last Zone and Solaria')}</small></button>
  ${S?'':`<div style="opacity:.7">${L('Cửa hàng chỉ mở khi chơi trên Nexus.','The shop only opens when playing on Nexus.')}</div>`}
  <div class="sz-row"><button class="sz-b g" data-a="menu">${L('Quay lại','Back')}</button></div></div>`);}
function showPause(){if(!G)return;paused=!G.online;screen(`<div class="sz-box" style="width:min(380px,100%)"><div class="sz-h" style="text-align:center">${G.online?L('Menu','Menu'):L('Tạm dừng','Paused')}</div>
  <div class="sz-menu"><button class="sz-b" data-a="resume">${L('Tiếp tục','Resume')}</button><button class="sz-b g" data-a="help">${helpOff?L('Hiện phím bấm','Show controls'):L('Ẩn phím bấm','Hide controls')}</button><button class="sz-b g" data-a="quit">${L('Thoát trận','Leave match')}</button></div></div>`);}

/* ---------- match lifecycle ---------- */
function clearMatch(){if(G){G.toss=null;G.ps.forEach(removePlayer);}G=null;paused=false;setOwner(null);B.st='loose';B.x=0;B.y=1;B.z=0;B.vx=B.vy=B.vz=0;}
function lineUp(){for(const p of G.ps){const rx=rimX(p.team),sp=SPOTS[G.fmt][p.idx%SPOTS[G.fmt].length];p.sb=null;p.x=p.nx=-Math.sign(rx)*(1.6+sp[0]*.45);p.z=p.nz=sp[1]*.8;p.f=Math.atan2(Math.sign(rx),0);p.y=0;p.act=null;}}
function beginMatch(cfg){clearMatch();screen('');
  G=Object.assign({ps:[],score:[0,0],clock:240,shot:24,phase:'intro',introT:3.2,time:0,poss:0,ot:false,done:false,deadT:0,nextTeam:0,host:true,online:false},cfg);
  G.me=G.ps.find(p=>p.ctrl==='me');lineUp();const first=cfg.first!=null?cfg.first:(Math.random()<.5?0:1);
  const tm=G.ps.filter(p=>p.team===first);const rec=tm.find(p=>p.ctrl==='me')||tm[0];rec.x=-Math.sign(rimX(first))*.8;rec.z=0;setOwner(rec);G.poss=first;
  helpT=8;pop(L('Đội ','Team ')+G.names[first]+L(' có bóng trước',' gets the ball'),'#ffd23f');SFX.whistle();jumbo.draw(0,0,fmtClock(G.clock),G.names[0],G.names[1]);setControls(G.mode);}
let helpT=0;
function startSingle(){if(HMAP[SAVE.hero].lock&&!secretOk())SAVE.hero='curry';const fmt=SAVE.fmt,diff=SAVE.diff,pool=HEROES.filter(h=>!h.lock).map(h=>h.id).filter(i=>i!==SAVE.hero).sort(()=>Math.random()-.5);
  const A=[SAVE.hero,...pool.splice(0,fmt-1)],Bt=pool.splice(0,fmt),lv=[0,0,1,3][diff],ps=[];
  A.forEach((h,i)=>ps.push(newPlayer({hero:h,team:0,ctrl:i===0?'me':'ai',idx:i,sid:'a'+i,up:i===0?SAVE.up[h]:[1,1,1,1],fit:i===0?myFit():null})));
  Bt.forEach((h,i)=>ps.push(newPlayer({hero:h,team:1,ctrl:'ai',idx:i,sid:'b'+i,up:[lv,lv,lv,lv]})));
  beginMatch({ps,fmt,diff,names:['NEXUS',LL(pick(OPPN)).toUpperCase()]});}
function mvpOf(){let best=null,bs=-1e9;const win=G.score[0]>G.score[1]?0:1;for(const p of G.ps){const b=p.box,s=b.pts+b.reb*1.2+b.ast*1.5+b.stl*2+b.blk*2+b.ank+(p.team===win?4:0);if(s>bs){bs=s;best=p;}}return best;}
function finish(netData){if(!G||G.done)return;G.done=true;popT=.01;noteT=.01;
  if(netData){for(const p of G.ps){const b=netData.bx&&netData.bx[p.sid];if(b)p.box=b;}G.score=netData.sc||G.score;}
  else if(G.online&&G.host){const bx={};G.ps.forEach(p=>bx[p.sid]=p.box);netSend({k:'end',bx,sc:G.score});setTimeout(()=>{try{NET.db.ref('lz/m/'+NET.mid).remove();}catch(_){}},20000);}
  const me=G.me,mvp=mvpOf(),win=G.score[me.team]>G.score[1-me.team],b=me.box;
  let gems=10+b.pts+(win?25:0)+(mvp===me?15:0);gems=Math.round(gems*(G.online?1.5:DIFF[G.diff].gem))+(G.online&&win?40:0);
  SAVE.dia+=gems;SAVE.st.g++;if(win)SAVE.st.w++;SAVE.st.pts+=b.pts;if(mvp===me)SAVE.st.mvp++;SAVE.st.hi=Math.max(SAVE.st.hi,b.pts);
  const d=dailyFix(SAVE);for(const m of d.ms){if(m.c)continue;const add={pts:0,three:b.tpm,dunk:b.dnk,win:win?1:0,stl:b.stl,ankle:b.ank,hard:win&&!G.online&&G.diff>=2?1:0,blk:b.blk,ast:b.ast}[m.k];if(m.k==='pts')m.p=Math.max(m.p,b.pts);else m.p+=add||0;}
  saveNow();netLeave();
  const row=p=>{const x=p.box;return`<tr class="${p===me?'me':''}"><td>${esc(p.H.n)}${p===mvp?' ⭐':''}${p.name&&G.online?` <small style="opacity:.6">${esc(p.name)}</small>`:''}</td><td><b>${x.pts}</b></td><td>${x.reb}</td><td>${x.ast}</td><td>${x.stl}</td><td>${x.blk}</td><td>${x.fgm}/${x.fga}</td><td>${x.tpm}/${x.tpa}</td></tr>`;};
  const tbl=t=>`<table class="sz-tbl"><tr><th style="color:${COLS[t][0]}">${esc(G.names[t])}</th><th>${L('Điểm','PTS')}</th><th>${L('BB','REB')}</th><th>${L('KT','AST')}</th><th>${L('CB','STL')}</th><th>${L('Chặn','BLK')}</th><th>${L('Vào/Ném','FG')}</th><th>3PT</th></tr>${G.ps.filter(p=>p.team===t).map(row).join('')}</table>`;
  const mb=mvp.box,tb=G.tour?tourAfter(win):null;
  screen(`<div class="sz-box" style="width:min(820px,100%)"><div class="sz-title" style="font-size:clamp(40px,7vw,70px)">${win?L('CHIẾN THẮNG!','VICTORY!'):L('THUA RỒI','DEFEAT')}</div>
  <div style="text-align:center;font:900 34px Inter"><span style="color:${COLS[0][0]}">${G.score[0]}</span> <span style="opacity:.4">-</span> <span style="color:${COLS[1][0]}">${G.score[1]}</span></div>
  <div class="sz-mvp"><div class="k">MVP</div><div><div style="font:900 22px Inter">${esc(mvp.H.full)}${G.online&&mvp.name?' · '+esc(mvp.name):''}${mvp===me?' ('+L('bạn','you')+')':''}</div><div>${mb.pts} ${L('điểm','pts')} · ${mb.reb} ${L('bắt bóng bật bảng','rebounds')} · ${mb.ast} ${L('kiến tạo','assists')} · ${mb.stl} ${L('cướp','steals')} · ${mb.blk} ${L('chặn','blocks')}</div></div></div>
  <div class="sz-card"><b>${L('Bạn','You')}: ${b.pts} ${L('điểm','points')}</b> · ${b.fgm}/${b.fga} ${L('cú ném vào','shots made')} · ${b.tpm} ${L('quả 3 điểm','threes')} · ${b.dnk} ${L('lần úp rổ','dunks')} · ${b.ank} ${L('lần làm đối thủ ngã','ankles broken')}
   <div style="margin-top:6px">${L('Nhận được','Earned')} <span class="sz-gem">+${gems}</span></div></div>
  ${tb?tb.card:''}<div class="sz-card" style="overflow:auto">${tbl(0)}<div style="height:10px"></div>${tbl(1)}</div>
  ${tb?tb.btns:`<div class="sz-row"><button class="sz-b g" data-a="menu">${L('Về menu','Menu')}</button>${G.online?`<button class="sz-b big" data-a="online">${L('Về sảnh online','Back to lobby')}</button>`:`<button class="sz-b big" data-a="play">${L('Chơi lại','Play again')}</button>`}</div>`}</div>`);SFX.coin();}


/* ===== OUTFITS · CONTEST (dunk + 3-point) · TOURNAMENT (14 Dec 2026) ===== */
/* outfits: bought with diamonds, worn by your own player (SAVE.fits owned, SAVE.fit worn) */
const FITS=[
 {id:'flame',n:['Lửa Địa Ngục','Inferno'],p:150,c:'#161616',t:'#ff6a00',sh:'#ff6a00',nc:'#ffd23f',pat:'flame'},
 {id:'ice',n:['Băng Giá','Frost'],p:150,c:'#bfe9ff',t:'#2f7bff',sh:'#ffffff',nc:'#1b4fa8',pat:'ice'},
 {id:'galaxy',n:['Dải Ngân Hà','Galaxy'],p:250,c:'#1a0f3a',t:'#b38cff',sh:'#2a1660',nc:'#ffffff',pat:'galaxy'},
 {id:'camo',n:['Rằn Ri','Camo'],p:120,c:'#556b2f',t:'#2e3b1a',sh:'#3a2f1f',nc:'#f2f2d0',pat:'camo'},
 {id:'neon',n:['Neon Đêm','Neon Night'],p:200,c:'#0b0b14',t:'#ff2bd6',sh:'#00f0ff',nc:'#00f0ff',pat:'neon'},
 {id:'gold',n:['Hoàng Kim','Royal Gold'],p:400,c:'#d4a017',t:'#fff1a8',sh:'#ffd23f',nc:'#3a2a00',pat:'gold'},
 {id:'tiger',n:['Hổ Vằn','Tiger'],p:180,c:'#ff8c1a',t:'#141414',sh:'#141414',nc:'#141414',pat:'tiger'},
 {id:'zebra',n:['Ngựa Vằn','Zebra'],p:120,c:'#ffffff',t:'#111111',sh:'#111111',nc:'#e0262b',pat:'zebra'},
 {id:'rainbow',n:['Cầu Vồng','Rainbow'],p:220,c:'#ff4d4d',t:'#ffffff',sh:'#ffffff',nc:'#ffffff',pat:'rainbow'},
 {id:'lava',n:['Dung Nham','Lava'],p:260,c:'#2a0d05',t:'#ff3d00',sh:'#ff3d00',nc:'#ffb300',pat:'lava'},
 {id:'circuit',n:['Mạch Điện','Circuit'],p:200,c:'#062a1a',t:'#39ff88',sh:'#39ff88',nc:'#39ff88',pat:'circuit'},
 {id:'candy',n:['Kẹo Ngọt','Candy'],p:120,c:'#ffd1e8',t:'#ff4fa3',sh:'#ff4fa3',nc:'#ff4fa3',pat:'candy'},
 {id:'ocean',n:['Đại Dương','Ocean'],p:150,c:'#0a5fa8',t:'#7fe3ff',sh:'#7fe3ff',nc:'#ffffff',pat:'ocean'},
 {id:'check',n:['Ca Rô','Checker'],p:100,c:'#ffffff',t:'#141414',sh:'#141414',nc:'#e0262b',pat:'check'},
 {id:'storm',n:['Sấm Sét','Thunder'],p:220,c:'#101a3d',t:'#ffe14d',sh:'#ffe14d',nc:'#ffe14d',pat:'storm'},
 {id:'sakura',n:['Hoa Anh Đào','Blossom'],p:180,c:'#ffe4ef',t:'#d94c86',sh:'#ffffff',nc:'#d94c86',pat:'sakura'},
 {id:'retro',n:['Cổ Điển','Retro'],p:100,c:'#f4ead2',t:'#c0262d',sh:'#f4ead2',nc:'#c0262d',pat:'retro'},
 {id:'split',n:['Hai Nửa','Split'],p:100,c:'#e0262b',t:'#2f7bff',sh:'#ffffff',nc:'#ffffff',pat:'split'},
 {id:'argyle',n:['Kim Cương','Argyle'],p:200,c:'#4b1d7a',t:'#c9a6ff',sh:'#c9a6ff',nc:'#ffffff',pat:'argyle'},
 {id:'shadow',n:['Bóng Đêm','Shadow'],p:300,c:'#050505',t:'#c0c0c0',sh:'#c0c0c0',nc:'#c0c0c0',pat:'shadow'}];
const FMAP={};FITS.forEach(f=>FMAP[f.id]=f);
function myFit(){return SAVE.fit&&FMAP[SAVE.fit]&&(SAVE.fits||[]).includes(SAVE.fit)?FMAP[SAVE.fit]:null;}
function fitPaint(g,f,w,h){const pr=(a,b)=>a+Math.random()*(b-a);g.save();
  const grad=(c1,c2,vert)=>{const q=vert?g.createLinearGradient(0,0,0,h):g.createLinearGradient(0,0,w,h);q.addColorStop(0,c1);q.addColorStop(1,c2);g.fillStyle=q;g.fillRect(0,0,w,h);};
  g.fillStyle=f.c;g.fillRect(0,0,w,h);
  switch(f.pat){
  case'flame':grad('#161616','#3a0d00',true);for(let i=0;i<9;i++){const x=i*w/8;g.fillStyle=i%2?'#ff6a00':'#ffd23f';g.beginPath();g.moveTo(x-14,h);g.quadraticCurveTo(x-10,h*.55,x+pr(-6,6),h*pr(.25,.45));g.quadraticCurveTo(x+12,h*.6,x+14,h);g.fill();}break;
  case'ice':grad('#e8f8ff','#8fd3ff',true);g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=2;for(let i=0;i<14;i++){const x=pr(0,w),y=pr(0,h),r=pr(6,14);for(let a=0;a<3;a++){const an=a*Math.PI/3;g.beginPath();g.moveTo(x-Math.cos(an)*r,y-Math.sin(an)*r);g.lineTo(x+Math.cos(an)*r,y+Math.sin(an)*r);g.stroke();}}break;
  case'galaxy':{const q=g.createRadialGradient(w*.6,h*.4,4,w*.5,h*.5,w);q.addColorStop(0,'#7b3fe4');q.addColorStop(.45,'#2a1660');q.addColorStop(1,'#07051a');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle='#fff';for(let i=0;i<60;i++){g.globalAlpha=pr(.3,1);g.fillRect(pr(0,w),pr(0,h),pr(1,2.5),pr(1,2.5));}g.globalAlpha=1;break;}
  case'camo':for(let i=0;i<40;i++){g.fillStyle=pick(['#2e3b1a','#8a7a4a','#3a2f1f','#6b8e23']);g.beginPath();g.ellipse(pr(0,w),pr(0,h),pr(8,22),pr(6,14),pr(0,3),0,7);g.fill();}break;
  case'neon':for(let i=0;i<7;i++){g.strokeStyle=i%2?'#ff2bd6':'#00f0ff';g.lineWidth=3;g.shadowColor=g.strokeStyle;g.shadowBlur=8;g.beginPath();g.moveTo(-10,i*h/6);g.lineTo(w+10,i*h/6+30);g.stroke();}g.shadowBlur=0;break;
  case'gold':grad('#8a6a00','#ffe680',false);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(0,h*.3,w,6);g.fillRect(0,h*.62,w,3);break;
  case'tiger':for(let i=0;i<10;i++){g.fillStyle='#141414';const y=i*h/9;g.beginPath();g.moveTo(0,y);g.quadraticCurveTo(w*.3,y+pr(-8,8),w*.45,y+4);g.lineTo(0,y+7);g.fill();g.beginPath();g.moveTo(w,y+6);g.quadraticCurveTo(w*.7,y+pr(-8,8),w*.55,y+10);g.lineTo(w,y+13);g.fill();}break;
  case'zebra':for(let i=0;i<12;i++){g.fillStyle='#111';g.beginPath();g.moveTo(0,i*14);g.bezierCurveTo(w*.3,i*14-10,w*.7,i*14+14,w,i*14);g.lineTo(w,i*14+6);g.bezierCurveTo(w*.7,i*14+20,w*.3,i*14-4,0,i*14+6);g.fill();}break;
  case'rainbow':{const cs=['#ff4d4d','#ff9f1a','#ffe14d','#4dff88','#4db8ff','#9b6bff'];cs.forEach((c,i)=>{g.fillStyle=c;g.fillRect(0,i*h/6,w,h/6+1);});break;}
  case'lava':g.strokeStyle='#ff3d00';g.lineWidth=3;g.shadowColor='#ffb300';g.shadowBlur=10;for(let i=0;i<10;i++){let x=pr(0,w),y=pr(0,h);g.beginPath();g.moveTo(x,y);for(let s=0;s<5;s++){x+=pr(-16,16);y+=pr(-16,16);g.lineTo(x,y);}g.stroke();}g.shadowBlur=0;break;
  case'circuit':g.strokeStyle='#39ff88';g.lineWidth=2;for(let i=0;i<14;i++){let x=pr(0,w),y=pr(0,h);g.beginPath();g.moveTo(x,y);x+=pr(-30,30);g.lineTo(x,y);y+=pr(-30,30);g.lineTo(x,y);g.stroke();g.fillStyle='#39ff88';g.fillRect(x-3,y-3,6,6);}break;
  case'candy':g.fillStyle='#ff4fa3';for(let i=-8;i<12;i++){g.beginPath();g.moveTo(i*18,0);g.lineTo(i*18+9,0);g.lineTo(i*18+9+h,h);g.lineTo(i*18+h,h);g.fill();}break;
  case'ocean':grad('#0a5fa8','#063a68',true);g.strokeStyle='#7fe3ff';g.lineWidth=3;for(let i=0;i<8;i++){g.beginPath();for(let x=0;x<=w;x+=4)g.lineTo(x,i*h/7+Math.sin(x/10+i)*5);g.stroke();}break;
  case'check':for(let i=0;i<w/16;i++)for(let j=0;j<h/16;j++)if((i+j)%2){g.fillStyle='#141414';g.fillRect(i*16,j*16,16,16);}break;
  case'storm':g.fillStyle='#ffe14d';for(let i=0;i<3;i++){const x=pr(10,w-30),y=pr(0,h*.4);g.beginPath();g.moveTo(x,y);g.lineTo(x+18,y);g.lineTo(x+8,y+28);g.lineTo(x+20,y+28);g.lineTo(x-4,y+70);g.lineTo(x+4,y+38);g.lineTo(x-6,y+38);g.fill();}break;
  case'sakura':for(let i=0;i<22;i++){const x=pr(0,w),y=pr(0,h);g.fillStyle=pick(['#ff9ec4','#d94c86','#ffc2da']);for(let a=0;a<5;a++){g.beginPath();g.ellipse(x+Math.cos(a*1.257)*4,y+Math.sin(a*1.257)*4,3.5,2.2,a*1.257,0,7);g.fill();}}break;
  case'retro':g.fillStyle='#c0262d';g.fillRect(0,h*.18,w,10);g.fillRect(0,h*.18+16,w,5);g.fillRect(0,h*.82,w,10);break;
  case'split':g.fillStyle='#2f7bff';g.fillRect(w/2,0,w/2,h);break;
  case'argyle':g.fillStyle='#6d34a8';for(let i=0;i<5;i++)for(let j=0;j<5;j++){const x=i*32+((j%2)*16),y=j*36;g.beginPath();g.moveTo(x,y-18);g.lineTo(x+16,y);g.lineTo(x,y+18);g.lineTo(x-16,y);g.fill();}g.strokeStyle='#c9a6ff';g.lineWidth=1;for(let i=-6;i<12;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32+h*.9,h);g.stroke();g.beginPath();g.moveTo(i*32,h);g.lineTo(i*32+h*.9,0);g.stroke();}break;
  case'shadow':grad('#000','#1e1e24',true);g.fillStyle='#c0c0c0';g.fillRect(0,0,4,h);g.fillRect(w-4,0,4,h);break;}
  g.restore();}
function fitTex(f,num,name){const c=cvs(128,160),g=c.getContext('2d');fitPaint(g,f,128,160);g.fillStyle=f.t;g.fillRect(0,0,128,8);
  if(num!=null){g.textAlign='center';g.textBaseline='middle';g.fillStyle=f.nc;if(name){g.font='800 17px Inter,Arial';g.fillText(name.toUpperCase().slice(0,10),64,30);}
    g.font='900 76px Inter,Arial';g.lineWidth=6;g.strokeStyle=f.t;g.strokeText(num,64,name?96:86);g.fillText(num,64,name?96:86);}
  return ctex(c);}
const fitPrev={};function fitImg(f){if(!fitPrev[f.id]){const c=cvs(96,112),g=c.getContext('2d');
    g.beginPath();g.moveTo(22,6);g.lineTo(36,2);g.quadraticCurveTo(48,14,60,2);g.lineTo(74,6);g.lineTo(76,70);g.lineTo(20,70);g.closePath();g.save();g.clip();fitPaint(g,f,96,72);g.restore();
    g.fillStyle=f.t;g.fillRect(20,70,56,3);g.save();g.beginPath();g.rect(18,73,60,32);g.clip();fitPaint(g,f,96,112);g.restore();g.fillStyle='rgba(0,0,0,.35)';g.fillRect(47,80,2,25);
    g.fillStyle=f.nc;g.font='900 26px Inter,Arial';g.textAlign='center';g.fillText('23',48,48);fitPrev[f.id]=c.toDataURL();}return fitPrev[f.id];}
function showWardrobe(){const own=SAVE.fits||[],cur=myFit();
  screen(`<div class="sz-box" style="width:min(760px,100%)"><div class="sz-h">👕 ${L('Tủ đồ · Quần áo','Wardrobe · Outfits')}</div>
  <div style="opacity:.8">${L('Mua bằng kim cương, cầu thủ của bạn sẽ mặc bộ đó khi chơi đơn, giải đấu và thi tài.','Buy with diamonds. Your player wears it in single player, tournaments and contests.')}</div>
  <div class="sz-heroes"><button class="sz-hero${cur?'':' on'}" data-fit="" style="text-align:center"><b>${L('Đồng phục đội','Team kit')}</b><i>${cur?L('Bấm để mặc','Tap to wear'):L('Đang mặc','Wearing')}</i></button>
  ${FITS.map(f=>{const has=own.includes(f.id),on=cur&&cur.id===f.id;return`<button class="sz-hero${on?' on':''}" data-fit="${f.id}" style="text-align:center"><img src="${fitImg(f)}" alt="" style="width:72px;height:84px;margin:0 auto;display:block"><b style="font-size:15px">${LL(f.n)}</b><i style="opacity:1;font-size:13px">${on?'✅ '+L('Đang mặc','Wearing'):has?L('Bấm để mặc','Tap to wear'):`<span class="sz-gem">${f.p}</span>`}</i></button>`;}).join('')}</div>
  <div class="sz-row"><button class="sz-b g" data-a="menu">${L('Quay lại','Back')}</button></div></div>`);}
function fitClick(id){SAVE.fits=SAVE.fits||[];if(!id){SAVE.fit='';saveNow();}else{const f=FMAP[id];if(!f)return;
    if(!SAVE.fits.includes(id)){if(SAVE.dia<f.p){note(L('Chưa đủ kim cương','Not enough diamonds'));return;}SAVE.dia-=f.p;SAVE.fits.push(id);SFX.coin();}SAVE.fit=id;saveNow();}
  const sc=$('.sz-scr'),y=sc?sc.scrollTop:0;showWardrobe();const s2=$('.sz-scr');if(s2)s2.scrollTop=y;}

/* controls shown in the help bar and on touch screens, per mode */
const TB_DEF=[['j',L('Ném','Shoot'),1],['e',L('Chuyền','Pass')],['r',L('Lên rổ','Layup')],['k',L('Up-under','Up-under')],['t',L('Úp rổ','Dunk')],['y',L('Xoay','Spin')],['u',L('Đảo','Cross')],['o',L('Lùi','Step')],['v',L('Sau lưng','Behind')],['g',L('Cướp','Steal')],[' ',L('Nhảy','Jump')],['f',L('Chiêu','Skill'),1],['shift',L('Chạy','Sprint')]];
function setControls(mode){const tb=$('.sz-tb');let help,list;if(tb)tb.classList.toggle('dk',mode==='dunk');
  if(mode==='dunk'){list=Object.keys(DST).map(s=>[DST[s].k,LL(DST[s].n)]).concat([['shift',L('Chạy','Sprint')]]);help=[['WASD',['Chạy','Run']],['Shift',['Chạy nhanh','Sprint']]].concat(Object.keys(DST).map(s=>[DST[s].k.toUpperCase(),DST[s].n]));}
  else if(mode==='3pt'){list=[['j',L('Ném','Shoot'),1]];help=[['J',['Giữ rồi thả trúng ô xanh. Quả cuối mỗi giá được 2 điểm','Hold, release on green. Last ball of each rack is worth 2']],['Esc',['Tạm dừng','Pause']]];}
  else{list=TB_DEF;help=null;}
  if(tb)tb.innerHTML=list.map(([k,n,b])=>`<button data-k="${k}" class="${b?'k':''}">${n}</button>`).join('');
  $('.sz-help').innerHTML=help?help.map(([k,t])=>`<span><kbd>${k}</kbd>${LL(t)}</span>`).join(''):helpHTML();}

/* ---------- CONTEST ---------- */
const DST={one:{k:'j',n:['Một tay','One-hand'],b:33},two:{k:'k',n:['Hai tay','Two-hand'],b:35},tom:{k:'l',n:['Tomahawk','Tomahawk'],b:38},rev:{k:'o',n:['Úp ngược','Reverse'],b:40,turn:Math.PI},
  cradle:{k:'u',n:['Ôm bóng','Cradle'],b:41},s360:{k:'i',n:['Xoay 360','360 spin'],b:43,air:1.08},wind:{k:'y',n:['Cối xay gió','Windmill'],b:44},btl:{k:'r',n:['Qua háng','Between the legs'],b:46,air:1.08},
  s540:{k:'t',n:['Xoay 540','540 spin'],b:47,turn:Math.PI,air:1.15},ft:{k:'v',n:['Bay từ vạch ném phạt','Free-throw line'],b:48},
  pump:{k:'e',n:['Bơm bóng 2 lần','Double pump'],b:39},back:{k:'b',n:['Vòng sau lưng','Behind the back'],b:42,air:1.1},elbow:{k:'g',n:['Treo khuỷu tay','Elbow hang'],b:44},
  self:{k:'n',n:['Tự tung bảng','Off the backboard'],b:45,air:1.25},scorp:{k:'z',n:['Bọ cạp','Scorpion'],b:46,air:1.1},w360:{k:'x',n:['Xoay 360 cối xay gió','360 windmill'],b:48,air:1.15},
  g360:{k:'q',n:['Xoay 360 qua háng','360 between the legs'],b:50,air:1.2},s720:{k:'f',n:['Xoay 720','720 spin'],b:50,air:1.32}};
const DKEY={};Object.keys(DST).forEach(s=>DKEY[DST[s].k]=s);
const RACKS=[[RIMX-.45,-6.95],[RIMX-5,-5],[RIMX-7.2,0],[RIMX-5,5],[RIMX-.45,6.95]];
let rackG=null;
function rackBuild(){rackClear();rackG=new T.Group();scene.add(rackG);const mm=ballMesh.material.clone();mm.color=lin('#8fb8ff');
  RACKS.forEach(([x,z],i)=>{const g=new T.Group();g.position.set(x-.7,0,z*1.0+(z===0?.9:-Math.sign(z)*.0)+(Math.abs(z)>6?-Math.sign(z)*.0:0));
    const st=new T.Mesh(new T.BoxGeometry(.9,.5,.3),mat('#333a4a'));st.position.y=.25;g.add(st);
    for(let b=0;b<5;b++){const m=new T.Mesh(ballMesh.geometry,b===4?mm:ballMesh.material);m.position.set(-.34+b*.17,.62,0);m.scale.setScalar(.9);g.add(m);}
    rackG.add(g);});}
function rackClear(){if(rackG){scene.remove(rackG);rackG=null;}}
function rackShow(){if(!rackG||!G||!G.C)return;const C=G.C;rackG.children.forEach((g,i)=>{const left=i<C.rack?0:i>C.rack?5:4-C.ball;g.children.forEach((m,j)=>{if(j>0)m.visible=(j-1)>=5-left;});});}
function rivalsPick(n){return HEROES.filter(h=>!h.lock&&h.id!==SAVE.hero).sort(()=>Math.random()-.5).slice(0,n);}
function startContest(kind){if(HMAP[SAVE.hero].lock&&!secretOk())SAVE.hero='curry';
  const me=newPlayer({hero:SAVE.hero,team:0,ctrl:'me',idx:0,sid:'a0',up:SAVE.up[SAVE.hero],fit:myFit()});
  const rv=rivalsPick(3).map(h=>{const st=effStats(h.id,[3,3,3,3]);let s=[];
    if(kind==='3pt'){for(let r=0;r<5;r++)for(let b=0;b<5;b++)s.push(Math.random()<.42+st.sh3/300?(b===4?2:1):0);}
    else{for(let i=0;i<5;i++)s.push(Math.random()<.15?Math.round(rnd(20,28)):Math.round(clamp(34+st.dnk/14+gauss()*4,24,50)));}
    return{h,s};});
  beginMatch({ps:[me],fmt:1,diff:1,first:0,mode:kind,clock:kind==='3pt'?60:0,names:[L('BẠN','YOU'),kind==='3pt'?L('KỶ LỤC','BEST'):rv[0].h.n.toUpperCase()]});
  G.C={k:kind,rack:0,ball:0,wait:.6,n:0,st:'ready',used:{},rv,line:''};G.introT=2;
  if(kind==='3pt'){G.score[1]=SAVE.best3|0;rackBuild();cTeleport(0);pop(L('THI NÉM 3 ĐIỂM','3-POINT CONTEST'),'#ffd23f');}
  else{dReset();pop(L('THI ÚP RỔ','DUNK CONTEST'),'#ff6a00');}
  setOwner(me);}
function cTeleport(r){const me=G.me,[x,z]=RACKS[r];me.x=me.nx=x;me.z=me.nz=z;me.vx=me.vz=0;me.act=null;me.y=0;me.f=Math.atan2(rimX(0)-x,-z);rackShow();}
function dReset(){const me=G.me;me.x=me.nx=1.5;me.z=me.nz=rnd(-3,3);me.vx=me.vz=0;me.act=null;me.y=0;me.dsty=null;me.f=Math.PI/2;setOwner(me);G.C.st='ready';
  G.C.line=L('Lượt ','Dunk ')+(G.C.n+1)+'/5 · '+L('chạy vào rồi bấm phím kiểu úp rổ','run in, press a dunk key');}
function contestKey(p,k,down){const C=G.C;
  if(!down){if(k==='j'&&p.act&&p.act.k==='gather')releaseGather(p);return;}
  if(G.phase!=='live')return;
  if(C.k==='3pt'){if(k==='j'&&has(p))startGather(p);return;}
  const s=DKEY[k];if(!s||C.st!=='ready'||!has(p)||p.act)return;
  const b=DST[s].b,ch=clamp(.95-(b-33)*.03+(p.st.dnk-70)/300,.45,.97);
  p.dsty=s;C.make=Math.random()<ch;C.sty=s;if(startDrive(p,'dnk')){C.st='go';note(LL(DST[s].n)+'!');}else p.dsty=null;}
function judges(total,made){const j=[];if(!made){for(let i=0;i<5;i++)j.push(3+Math.floor(Math.random()*3));return j;}
  total=clamp(Math.round(total),30,50);for(let i=0;i<5;i++)j.push(Math.floor(total/5));let r=total-j[0]*5;while(r>0){const i=Math.floor(Math.random()*5);if(j[i]<10){j[i]++;r--;}}
  for(let s=0;s<3;s++){const a=Math.floor(Math.random()*5),b=Math.floor(Math.random()*5);if(a!==b&&j[a]<10&&j[b]>6){j[a]++;j[b]--;}}return j;}
function contestScore(p,pts,type){const C=G.C;if(C.k==='3pt'){const v=C.ball===4?2:1;G.score[0]+=v;p.box.pts+=v;pop((v===2?L('BÓNG VÀNG ','MONEY BALL ')+'+2':'+1'),v===2?'#8fb8ff':'#3dff7a');SFX.coin();}
  else{fx('dunk',p);}}
function contestTick(dt){const C=G.C,me=G.me;
  if(G.phase==='intro'){G.introT-=dt;if(G.introT<=0){G.phase='live';SFX.whistle();}return;}
  if(G.phase!=='live')return;
  if(C.k==='3pt'){G.clock=Math.max(0,G.clock-dt);C.line=L('Giá ','Rack ')+(C.rack+1)+'/5 · '+L('bóng ','ball ')+(C.ball+1)+'/5'+(C.ball===4?' · '+L('bóng vàng 2 điểm','money ball'):'');
    const busy=has(me)||B.st==='fly'||B.st==='net'||(me.act&&me.act.k!=='drop');
    if(G.clock<=0&&B.st!=='fly'&&B.st!=='net'&&!shotLive(dt)){contestEnd();return;}
    if(busy){C.wait=.35;return;}C.wait-=dt;if(C.wait>0)return;
    C.ball++;if(C.ball>=5){C.ball=0;C.rack++;if(C.rack>=5){contestEnd();return;}}
    cTeleport(C.rack);setOwner(me);return;}
  /* dunk */
  if(C.st==='go'){if(me.act&&me.act.k==='drive'||has(me)&&me.act){return;}
    if(has(me)&&!me.act){me.dsty=null;C.st='ready';return;}
    if(!has(me)){C.st='air';C.wait=1.1;}return;}
  if(C.st==='air'){if(me.act)return;C.wait-=dt;if(C.wait>0)return;
    const s=C.sty,b=DST[s].b,tot=b+(C.used[s]?-6:2)+rnd(-2,2.5);const j=judges(tot,C.make),sum=j.reduce((a,c)=>a+c,0);C.used[s]=1;
    G.score[0]+=sum;me.box.pts+=sum;C.n++;const lead=C.rv.map(r=>({r,t:r.s.slice(0,C.n).reduce((a,c)=>a+c,0)})).sort((a,b2)=>b2.t-a.t)[0];G.names[1]=lead.r.h.n.toUpperCase();G.score[1]=lead.t;
    pop(sum+L(' ĐIỂM',' POINTS'),C.make?(sum>=47?'#ff6a00':'#ffd23f'):'#ff7a7a');note(L('Giám khảo','Judges')+': '+j.join(' · ')+(C.make?'':' · '+L('Trượt rồi!','Missed!')));SFX[sum>=45?'coin':'click']();
    C.st='score';C.wait=2.2;me.dsty=null;return;}
  if(C.st==='score'){C.wait-=dt;if(C.wait>0)return;if(C.n>=5){contestEnd();return;}dReset();}}
function contestEnd(){if(G.done)return;G.done=true;popT=.01;noteT=.01;rackClear();const C=G.C,me=G.me,mine=G.score[0];
  const rows=[{n:me.H.n,you:1,t:mine}].concat(C.rv.map(r=>({n:r.h.n,t:r.s.reduce((a,c)=>a+c,0)}))).sort((a,b)=>b.t-a.t),place=rows.findIndex(r=>r.you)+1;
  const gems=[0,C.k==='3pt'?80:80,40,20,10][place]+(C.k==='3pt'?mine*2:Math.round(mine/10));SAVE.dia+=gems;
  const bk=C.k==='3pt'?'best3':'bestDk',rec=mine>(SAVE[bk]|0);if(rec)SAVE[bk]=mine;saveNow();
  screen(`<div class="sz-box" style="width:min(560px,100%)"><div class="sz-title" style="font-size:clamp(34px,6vw,58px)">${place===1?L('VÔ ĐỊCH!','CHAMPION!'):L('Hạng ','Place ')+place}</div>
  <div class="sz-sub" style="text-align:center">${C.k==='3pt'?L('Thi ném 3 điểm','3-point contest'):L('Thi úp rổ','Dunk contest')}</div>
  <div class="sz-card"><table class="sz-tbl"><tr><th>#</th><th>${L('Cầu thủ','Player')}</th><th>${L('Điểm','Score')}</th></tr>${rows.map((r,i)=>`<tr class="${r.you?'me':''}"><td>${i+1}</td><td>${esc(r.n)}${r.you?' ('+L('bạn','you')+')':''}</td><td><b>${r.t}</b></td></tr>`).join('')}</table>
  <div style="margin-top:8px">${rec?'🏅 '+L('Kỷ lục mới!','New record!')+' · ':''}${L('Nhận được','Earned')} <span class="sz-gem">+${gems}</span></div></div>
  <div class="sz-row"><button class="sz-b g" data-a="contest">${L('Về Contest','Back to Contest')}</button><button class="sz-b big" data-a="${C.k==='3pt'?'c3pt':'cdunk'}">${L('Chơi lại','Play again')}</button></div></div>`);SFX.coin();}
function showContest(){screen(`<div class="sz-box" style="width:min(520px,100%)"><div class="sz-h">🏅 ${L('Contest · Thi tài','Contest')}</div>
  <div class="sz-menu"><button class="sz-b big" data-a="cdunk">${L('Thi úp rổ','Dunk contest')} <small>${L(Object.keys(DST).length+' kiểu úp · kỷ lục ',Object.keys(DST).length+' dunks · best ')}${SAVE.bestDk|0}</small></button>
  <button class="sz-b big" data-a="c3pt">${L('Thi ném 3 điểm','3-point contest')} <small>${L('5 giá · 60 giây · kỷ lục ','5 racks · 60 s · best ')}${SAVE.best3|0}</small></button></div>
  <div style="font-size:13px;opacity:.8">${L('Thi úp rổ: 5 lượt, mỗi phím là một kiểu úp, 5 giám khảo chấm tối đa 50 điểm. Kiểu khó điểm cao nhưng dễ trượt, lặp lại kiểu cũ bị trừ điểm.','Dunk contest: 5 dunks, every key is a different dunk, 5 judges score up to 50. Harder dunks score more but miss more often; repeating a dunk loses points.')}<br>${L('Thi ném 3 điểm: 5 giá bóng, quả cuối mỗi giá là bóng vàng 2 điểm. Ô xanh hẹp dần qua từng giá, thả trúng xanh vẫn có thể trượt.','3-point contest: 5 racks, the last ball of each rack is a money ball worth 2. The green zone shrinks every rack, and a green release can still rim out.')}</div>
  <div class="sz-row"><button class="sz-b g" data-a="menu">${L('Quay lại','Back')}</button><button class="sz-b g" data-a="heroes">${L('Đổi cầu thủ','Change player')}</button></div></div>`);}

/* ---------- TOURNAMENT: 8 teams, quarter-final → semi-final → final, harder each round. Cups per format: gold (win), silver (lose final), bronze (lose semi) ---------- */
const TRD=[['Tứ kết','Quarter-final'],['Bán kết','Semi-final'],['Chung kết','Final']],TDIFF=[1,2,3];
const CUPS=[['g',['Cúp vàng','Gold cup'],'',1000],['s',['Cúp bạc','Silver cup'],'grayscale(1) brightness(1.25)',500],['b',['Cúp đồng','Bronze cup'],'sepia(1) saturate(2.2) hue-rotate(-25deg) brightness(.85)',250]];
function cupsHTML(){const C=SAVE.cups||{};return`<div class="sz-card" style="display:grid;gap:8px"><b>🏆 ${L('Kho cúp','Trophy room')} · ${[1,2,3,5].reduce((a,f)=>a+CUPS.filter(c=>(C[f]||{})[c[0]]).length,0)}/12</b>
  ${[1,2,3,5].map(f=>`<div style="display:flex;align-items:center;gap:10px"><b style="width:44px">${f}v${f}</b>${CUPS.map(([k,n,flt])=>{const c=(C[f]||{})[k]|0;return`<div title="${LL(n)}" style="flex:1;text-align:center;background:rgba(255,255,255,.05);border-radius:10px;padding:6px"><div style="font-size:30px;filter:${c?flt:'grayscale(1) brightness(.35)'};opacity:${c?1:.5}">🏆</div><div style="font-size:11px;opacity:.8">${LL(n)}${c?' ×'+c:''}</div></div>`;}).join('')}</div>`).join('')}</div>`;}
function showTour(){const T0=SAVE.tour,seg=(a,cur,key)=>`<div class="sz-seg">${a.map(x=>`<button class="${x.v===cur?'on':''}" data-set="${key}" data-v="${x.v}">${x.t}</button>`).join('')}</div>`;
  if(T0){screen(`<div class="sz-box" style="width:min(560px,100%)"><div class="sz-h">🏆 ${L('Giải đấu','Tournament')} ${T0.fmt}v${T0.fmt}</div>
    <div class="sz-card" style="display:grid;gap:8px">${TRD.map((r,i)=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:10px;background:${i===T0.r?'rgba(255,210,63,.15)':'rgba(255,255,255,.04)'}"><span><b>${LL(r)}</b> · ${L('gặp','vs')} ${esc(LL(T0.opp[i]))}</span><span style="font-size:12px;opacity:.8">${i<T0.r?'✅':LL(DIFF[TDIFF[i]].n)}</span></div>`).join('')}</div>
    <div class="sz-row"><button class="sz-b g" data-a="tquit">${L('Bỏ giải','Quit tournament')}</button><button class="sz-b big" data-a="tplay">${L('Đấu ','Play the ')+LL(TRD[T0.r]).toLowerCase()}</button></div></div>`);return;}
  SAVE.tfmt=[1,2,3,5].includes(SAVE.tfmt)?SAVE.tfmt:3;
  screen(`<div class="sz-box" style="width:min(600px,100%)"><div class="sz-h">🏆 ${L('Giải đấu','Tournament')}</div>
  <div class="sz-card" style="display:grid;gap:10px"><div><b>${L('Chọn thể thức','Format')}</b>${seg([1,2,3,5].map(n=>({v:n,t:n+'v'+n})),SAVE.tfmt,'tfmt')}</div>
  <div style="font-size:13px;opacity:.8">${L('8 đội, đánh loại trực tiếp: tứ kết (Vừa), bán kết (Khó), chung kết (Huyền thoại). Vô địch được cúp vàng (+1.000 💎), thua chung kết được cúp bạc (+500 💎), thua bán kết được cúp đồng (+250 💎).','8 teams, knockout: quarter-final (Medium), semi-final (Hard), final (Legend). Win it for gold (+1,000 💎), lose the final for silver (+500 💎), lose the semi-final for bronze (+250 💎).')}</div></div>
  ${cupsHTML()}
  <div class="sz-row"><button class="sz-b g" data-a="menu">${L('Quay lại','Back')}</button><button class="sz-b big" data-a="tstart">${L('Bắt đầu giải','Start')}</button></div></div>`);}
function tourStart(){SAVE.tour={fmt:SAVE.tfmt||3,r:0,opp:OPPN.slice().sort(()=>Math.random()-.5).slice(0,3)};saveNow();showTour();}
function tourPlay(){const T0=SAVE.tour;if(!T0)return showTour();if(HMAP[SAVE.hero].lock&&!secretOk())SAVE.hero='curry';
  const fmt=T0.fmt,diff=TDIFF[T0.r],pool=HEROES.filter(h=>!h.lock).map(h=>h.id).filter(i=>i!==SAVE.hero).sort(()=>Math.random()-.5);
  const A=[SAVE.hero,...pool.splice(0,fmt-1)],Bt=pool.splice(0,fmt),lv=[0,1,3,5][diff],ps=[];
  A.forEach((h,i)=>ps.push(newPlayer({hero:h,team:0,ctrl:i===0?'me':'ai',idx:i,sid:'a'+i,up:i===0?SAVE.up[h]:[1,1,1,1],fit:i===0?myFit():null})));
  Bt.forEach((h,i)=>ps.push(newPlayer({hero:h,team:1,ctrl:'ai',idx:i,sid:'b'+i,up:[lv,lv,lv,lv]})));
  beginMatch({ps,fmt,diff,tour:true,names:['NEXUS',LL(T0.opp[T0.r]).toUpperCase()]});pop(LL(TRD[T0.r]).toUpperCase(),'#ffd23f');}
/* after a tournament match: returns {card, btns} for the result screen */
function tourAfter(win){const T0=SAVE.tour;if(!T0)return null;const C=SAVE.cups=SAVE.cups||{},f=T0.fmt,c=C[f]=C[f]||{};let cup=null,msg;
  if(win&&T0.r<2){T0.r++;msg=L('Thắng rồi! Vào ','You won! On to the ')+LL(TRD[T0.r]).toLowerCase()+'.';}
  else{cup=win?'g':T0.r===2?'s':T0.r===1?'b':null;SAVE.tour=null;msg=cup?'':L('Bị loại ở tứ kết. Thử lại nhé!','Out in the quarter-final. Try again!');}
  let gem=0;if(cup){c[cup]=(c[cup]|0)+1;const cu=CUPS.find(x=>x[0]===cup);gem=cu[3];SAVE.dia+=gem;msg=`<span style="font-size:34px;filter:${cu[2]}">🏆</span> ${LL(cu[1])} ${f}v${f}! <span class="sz-gem">+${gem}</span>`;}
  saveNow();return{card:`<div class="sz-card" style="text-align:center;font-weight:800">${msg}</div>`,
    btns:`<div class="sz-row"><button class="sz-b g" data-a="menu">${L('Về menu','Menu')}</button>${SAVE.tour?`<button class="sz-b big" data-a="tplay">${L('Đấu ','Play the ')+LL(TRD[SAVE.tour.r]).toLowerCase()}</button>`:`<button class="sz-b big" data-a="tour">${L('Kho cúp','Trophy room')}</button>`}</div>`};}

/* ---------- online ----------
   Realtime Database, same tree as the old Last Zone queue (rules already allow it):
   lz/q/{sid}   lobby presence {u,n,t,g:'bb',x,z,h,r,j,up}   r = ring (1,2,3), j = time the player stepped in
   lz/inv/{sid} match id for that player
   lz/m/{mid}   {g:'bb',mode,host,t0,p:{sid:{n,h,tm,i,u}}} · s/{sid} player state 12/s · g host state 12/s · e/ events */
/* smooth online motion (same jitter buffer as Nexus City / Last Zone) */
/* jitter buffer: each update carries the sender's own clock (pt, ms). We map it onto our clock with the smallest offset seen
   (the fastest delivery), so a late or bunched network delivery no longer bunches the motion. The render delay adapts per
   remote: about one send interval plus the measured network jitter, eased so it never jumps. */
function snapTime(o,pt){const now=performance.now();if(!(pt>0))return now;const off=now-pt;
  if(o.off==null||off<o.off||off-o.off>2500)o.off=off;else o.off+=(off-o.off)*.002;
  const late=now-(pt+o.off);o.jit=o.jit==null?late:o.jit+(late-o.jit)*(late>o.jit?.06:.015);return pt+o.off;}
function snapPush(o,x,y,z,h,t){if(t==null)t=performance.now();const b=o.sb||(o.sb=[]);const l=b[b.length-1];
  if(l){if(t<=l[0]+3){if(t>=l[0]-3){l[1]=x;l[2]=y;l[3]=z;l[4]=h;}return;}const g=t-l[0];if(g<500)o.gap=o.gap==null?g:o.gap+(g-o.gap)*.08;}
  b.push([t,x,y,z,h]);if(b.length>40)b.shift();}
function snapAt(o,min){const b=o.sb;if(!b||!b.length)return null;const now=performance.now();
  const tg=Math.min(320,Math.max(min,(o.gap||25)*1.3+(o.jit||0)*1.2+10));o.dl=o.dl==null?tg:o.dl+(tg-o.dl)*(tg>o.dl?.08:.01);
  const rt=now-o.dl;if(rt<=b[0][0])return b[0];
  for(let i=b.length-1;i>0;i--){const a=b[i-1],c=b[i];if(rt>=a[0]){if(rt<=c[0]){const k=(rt-a[0])/Math.max(1,c[0]-a[0]);return[rt,a[1]+(c[1]-a[1])*k,a[2]+(c[2]-a[2])*k,a[3]+(c[3]-a[3])*k,lerpA(a[4],c[4],k)];}break;}}
  /* late: keep going the same way for a short while (less and less), then hold */
  const c=b[b.length-1],a=b.length>1?b[b.length-2]:c,gap=Math.max(1,c[0]-a[0]);if(gap>600||a===c)return c;
  const e=Math.min(rt-c[0],200),k=(e-e*e/400)/gap;return[rt,c[1]+(c[1]-a[1])*k,c[2]+(c[2]-a[2])*k,c[3]+(c[3]-a[3])*k,lerpA(c[4],c[4]+angD(c[4],a[4]),k)];}
const NET={db:null,off:0,uid:null,sid:null,name:'',offs:[],mid:null,sendT:0,g:null,lastG:0,flight:null,gn:0};
const netNow=()=>Date.now()+NET.off;
const toArr=(v,n)=>{const o=[];for(let i=0;i<n;i++)o.push(v&&v[i]!=null?+v[i]:0);return o;};
function netSend(ev){if(!G||!G.online||!NET.mid||!NET.db)return;ev.s=NET.sid;ev.t=netNow();NET.db.ref('lz/m/'+NET.mid+'/e').push(ev).catch(()=>{});}
function loadJS(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s);});}
async function netConnect(){const ND=window.NexusData,fb=window.firebase;if(!fb||!ND||ND.mode!=='cloud'||!ND.user)throw new Error('signin');
  if(!fb.database)await loadJS('https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js');
  if(!NET.db){NET.db=fb.database();NET.db.ref('.info/serverTimeOffset').on('value',s=>{NET.off=s.val()||0;});}
  NET.uid=ND.user.uid;NET.name=(opt.playerName||ND.user.name||L('Người chơi','Player')).slice(0,16);if(!NET.sid)NET.sid=NET.uid.slice(0,10)+'_'+Math.random().toString(36).slice(2,7);}
function netOn(ref,ev,fn){ref.on(ev,fn);NET.offs.push(()=>ref.off(ev,fn));}
function netLeave(){NET.offs.forEach(f=>{try{f();}catch(_){}});NET.offs=[];NET.mid=null;NET.g=null;NET.flight=null;NET.bs={};}

/* lobby: a hall with three desks; stand in the ring in front of a desk to queue */
const lobbyScene=new T.Scene();lobbyScene.background=new T.Color(lin('#0a0d18'));lobbyScene.fog=new T.Fog(lin('#0a0d18'),22,45);
const RINGS=[{n:1,x:-7,z:-2.2,c:'#ffd23f'},{n:2,x:0,z:-2.2,c:'#3dff7a'},{n:3,x:7,z:-2.2,c:'#5aa0ff'}];
function spriteText(txt,col,w){const c=cvs(512,128),g=c.getContext('2d');const draw=(t,cl)=>{g.clearRect(0,0,512,128);g.fillStyle='rgba(8,10,18,.75)';g.beginPath();g.roundRect?g.roundRect(8,24,496,80,24):g.rect(8,24,496,80);g.fill();g.fillStyle=cl||'#fff';g.font='800 46px Inter,Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(t,256,66);};
  draw(txt,col);const t=ctex(c);const s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true}));s.scale.set(w||2.4,(w||2.4)/4,1);s.renderOrder=5;s.userData.set=(a,b)=>{draw(a,b);t.needsUpdate=true;};return s;}
(function buildLobby(){const S=lobbyScene;S.add(new T.HemisphereLight(lin('#d0dcff'),lin('#302018'),.9));const dl=new T.DirectionalLight(lin('#fff'),.8);dl.position.set(4,12,8);S.add(dl);
  const c=cvs(1024,640),g=c.getContext('2d');g.fillStyle='#1a2038';g.fillRect(0,0,1024,640);for(let x=0;x<1024;x+=64)for(let y=0;y<640;y+=64){g.fillStyle=(x+y)/64%2?'#1d2440':'#192037';g.fillRect(x,y,64,64);}
  g.strokeStyle='rgba(255,210,63,.5)';g.lineWidth=6;g.beginPath();g.arc(512,420,140,0,7);g.stroke();g.font='900 64px Inter,Arial';g.fillStyle='rgba(255,255,255,.12)';g.textAlign='center';g.fillText(GAME,512,440);
  const fl=new T.Mesh(new T.PlaneGeometry(32,20),new T.MeshStandardMaterial({map:ctex(c),roughness:.5}));fl.rotation.x=-Math.PI/2;S.add(fl);
  const wall=new T.Mesh(new T.BoxGeometry(32,7,.4),mat('#141a2e',{roughness:.8}));wall.position.set(0,3.5,-8);S.add(wall);
  const ban=spriteText(L('SẢNH ONLINE','ONLINE LOBBY'),'#ffd23f',9);ban.position.set(0,5.6,-7.6);S.add(ban);
  for(const r of RINGS){const desk=new T.Mesh(new T.BoxGeometry(3,1.1,1),mat('#232b48',{roughness:.5}));desk.position.set(r.x,.55,-5.6);S.add(desk);
    const top=new T.Mesh(new T.BoxGeometry(3.1,.08,1.1),mat(r.c,{roughness:.4,emissive:lin(r.c),emissiveIntensity:.25}));top.position.set(r.x,1.14,-5.6);S.add(top);
    const sg=spriteText(L('QUẦY ','DESK ')+r.n+'v'+r.n,r.c,4);sg.position.set(r.x,3.2,-6.6);S.add(sg);
    const ring=new T.Mesh(new T.RingGeometry(1.15,1.4,48),new T.MeshBasicMaterial({color:lin(r.c),transparent:true,opacity:.9,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(r.x,.03,r.z);S.add(ring);
    const disc=new T.Mesh(new T.CircleGeometry(1.15,40),new T.MeshBasicMaterial({color:lin(r.c),transparent:true,opacity:.12}));disc.rotation.x=-Math.PI/2;disc.position.set(r.x,.025,r.z);S.add(disc);
    r.ring=ring;r.lbl=spriteText('0/'+r.n*2,'#fff',2.2);r.lbl.position.set(r.x,2.2,r.z);S.add(r.lbl);}})();
const LOB={on:false,me:null,ring:0,j:0,q:{},others:{},wT:0,mT:0,creating:false,status:''};
function lobbyBody(hero,team){const M=makeBody(hero,COLS[team][0],COLS[team][1]);lobbyScene.add(M.R);lobbyScene.add(M.sh);return{M,H:M.H,x:0,z:4,y:0,f:Math.PI,spd:0,ph:0,act:null,stun:0,st:HMAP[hero].s,cd:{},cross:1};}
function lobbyFree(b){lobbyScene.remove(b.M.R);lobbyScene.remove(b.M.sh);if(b.lbl)lobbyScene.remove(b.lbl);}
async function enterLobby(){clearMatch();screen(`<div class="sz-box" style="text-align:center">${L('Đang kết nối máy chủ...','Connecting...')}</div>`);
  try{await netConnect();}catch(e){screen(`<div class="sz-box" style="width:min(460px,100%);text-align:center"><div class="sz-h">${L('Chưa vào online được','Online is not available')}</div><p>${L('Chơi online cần đăng nhập tài khoản Nexus. Đăng nhập rồi thử lại nhé.','Online play needs a Nexus sign-in. Sign in and try again.')}</p><div class="sz-row"><button class="sz-b" data-a="menu">${L('Về menu','Menu')}</button></div></div>`);return;}
  if(HMAP[SAVE.hero].lock&&!secretOk())SAVE.hero='curry';screen('');LOB.on=true;LOB.ring=0;LOB.creating=false;LOB.me=lobbyBody(SAVE.hero,0);LOB.me.x=0;LOB.me.z=5;
  const lb=$('.sz-lob');lb.hidden=false;lb.innerHTML=`<button class="sz-b g sz-x" data-a="menu">${L('Rời sảnh','Leave lobby')}</button><div class="sz-lobby"></div>`;
  const q=NET.db.ref('lz/q/'+NET.sid);q.onDisconnect().remove();
  netOn(NET.db.ref('lz/q'),'value',s=>{LOB.q=s.val()||{};});
  const inv=NET.db.ref('lz/inv/'+NET.sid);netOn(inv,'value',s=>{const mid=s.val();if(!mid)return;inv.remove().catch(()=>{});joinMatch(mid);});}
function leaveLobby(){if(!LOB.on)return;LOB.on=false;$('.sz-lob').hidden=true;try{NET.db.ref('lz/q/'+NET.sid).remove();}catch(_){}netLeave();if(LOB.me)lobbyFree(LOB.me);LOB.me=null;for(const k in LOB.others)lobbyFree(LOB.others[k]);LOB.others={};}
function lobbyStep(dt){const me=LOB.me;if(!me)return;let ix=(KEY.d?1:0)-(KEY.a?1:0)+joy.x,iz=(KEY.s?1:0)-(KEY.w?1:0)+joy.y;const il=hyp(ix,iz);if(il>1){ix/=il;iz/=il;}
  const sp=5*(KEY.shift?1.3:1);me.x=clamp(me.x+ix*sp*dt,-15,15);me.z=clamp(me.z+iz*sp*dt,-4.8,9.5);if(Math.abs(me.x)<16&&me.z<-4.6)me.z=-4.6;me.spd=il*sp;me.ph+=me.spd*dt*2.3;if(il>.1)me.f=lerpA(me.f,Math.atan2(ix,iz),1-Math.exp(-dt*10));pose(me,dt);
  const now=netNow();let r=0;for(const R of RINGS)if(hyp(me.x-R.x,me.z-R.z)<1.3)r=R.n;if(r!==LOB.ring){LOB.ring=r;LOB.j=now;if(r)SFX.click();}
  LOB.wT-=dt;if(LOB.wT<=0&&!LOB.joining){LOB.wT=.25;NET.db.ref('lz/q/'+NET.sid).set({u:NET.uid,n:NET.name,t:firebase.database.ServerValue.TIMESTAMP,g:'bb',x:Math.round(me.x*10)/10,z:Math.round(me.z*10)/10,f:Math.round(me.f*10)/10,h:SAVE.hero,r:LOB.ring,j:LOB.j,up:SAVE.up[SAVE.hero]||[0,0,0,0]}).catch(()=>{});}
  const live=Object.entries(LOB.q).filter(([k,e])=>e&&e.g==='bb'&&now-(e.t||0)<6000);const seen={};
  for(const[k,e]of live){if(k===NET.sid)continue;seen[k]=1;let o=LOB.others[k];if(!o||o.hero!==e.h){if(o)lobbyFree(o);o=LOB.others[k]=lobbyBody(HMAP[e.h]?e.h:'curry',1);o.hero=e.h;o.x=e.x;o.z=e.z;o.lbl=spriteText(String(e.n||'').slice(0,16),'#fff',1.8);lobbyScene.add(o.lbl);}
    const k2=1-Math.exp(-dt*8),ox=o.x,oz=o.z;o.x+=(e.x-o.x)*k2;o.z+=(e.z-o.z)*k2;o.spd=hyp(o.x-ox,o.z-oz)/dt;o.ph+=o.spd*dt*2.3;if(o.spd>.3)o.f=lerpA(o.f,Math.atan2(o.x-ox,o.z-oz),k2);pose(o,dt);o.lbl.position.set(o.x,o.H.h+.6,o.z);}
  for(const k in LOB.others)if(!seen[k]){lobbyFree(LOB.others[k]);delete LOB.others[k];}
  const counts={1:0,2:0,3:0};for(const[,e]of live)if(e.r)counts[e.r]=(counts[e.r]||0)+1;
  for(const R of RINGS){R.lbl.userData.set(counts[R.n]+'/'+R.n*2,counts[R.n]?'#3dff7a':'#fff');R.ring.material.opacity=.6+Math.sin(performance.now()/300)*.3*(LOB.ring===R.n?1:.3);}
  const st=$('.sz-lobby');if(st){const txt=LOB.ring?L(`Đang chờ ở vòng ${LOB.ring}v${LOB.ring}: ${counts[LOB.ring]}/${LOB.ring*2} người. Đủ người là vào trận.`,`Waiting in the ${LOB.ring}v${LOB.ring} ring: ${counts[LOB.ring]}/${LOB.ring*2}. The match starts when it is full.`):L(`Đi tới quầy và đứng vào vòng tròn 1v1, 2v2 hoặc 3v3 · ${live.length} người trong sảnh`,`Walk to a desk and stand in the 1v1, 2v2 or 3v3 ring · ${live.length} in the lobby`);if(st.textContent!==txt)st.textContent=txt;}
  LOB.mT-=dt;if(LOB.ring&&LOB.mT<=0&&!LOB.creating){LOB.mT=.5;const need=LOB.ring*2,list=live.filter(([k,e])=>e.r===LOB.ring).sort((a,b)=>(a[1].j||0)-(b[1].j||0)||(a[0]<b[0]?-1:1));
    if(list.length>=need&&list[0][0]===NET.sid)createMatch(list.slice(0,need));}
  camera.position.lerp(new T.Vector3(me.x*.85,7.5,me.z+10),1-Math.exp(-dt*4));camera.lookAt(me.x*.9,1,me.z-2);}
async function createMatch(sel){LOB.creating=true;try{const ref=NET.db.ref('lz/m').push(),mid=ref.key,p={};
  sel.forEach(([k,e],i)=>p[k]={n:String(e.n||'').slice(0,16),h:HMAP[e.h]?e.h:'curry',tm:i%2,i:Math.floor(i/2),u:toArr(e.up,4).map(v=>clamp(v|0,0,5))});
  await ref.set({g:'bb',mode:LOB.ring,host:NET.sid,t0:netNow()+3500,p,first:Math.random()<.5?0:1,at:firebase.database.ServerValue.TIMESTAMP});
  const up={};for(const[k]of sel)up['lz/inv/'+k]=mid;await NET.db.ref().update(up);}catch(e){console.warn('slam create',e);}setTimeout(()=>LOB.creating=false,4000);}
async function joinMatch(mid){LOB.joining=true;let m=null;try{m=(await NET.db.ref('lz/m/'+mid).get()).val();}catch(_){}LOB.joining=false;if(!m||m.g!=='bb'||!m.p||!m.p[NET.sid])return;
  leaveLobby();NET.mid=mid;const ps=[];const ent=Object.entries(m.p).sort((a,b)=>a[1].tm-b[1].tm||a[1].i-b[1].i);
  for(const[sid,e]of ent)ps.push(newPlayer({hero:HMAP[e.h]?e.h:'curry',team:e.tm,ctrl:sid===NET.sid?'me':'net',idx:e.i,sid,name:e.n,up:toArr(e.u,4)}));
  beginMatch({ps,fmt:m.mode,online:true,host:m.host===NET.sid,first:m.first||0,names:[L('ĐỘI VÀNG','GOLD'),L('ĐỘI XANH','BLUE')]});
  G.introT=Math.max(1.5,(m.t0-netNow())/1000);NET.lastG=netNow();const base='lz/m/'+mid;const joinT=netNow()-3000;
  const onS=s=>{const p=G&&G.ps.find(q=>q.sid===s.key);const v=s.val();if(!p||p.ctrl==='me'||!v)return;p.nx=v.x;p.nz=v.z;p.ny=v.y||0;p.nf=v.f||0;p.nspd=v.v||0;if(!(v.pt>0)||v.pt!==p.lpt){p.lpt=v.pt;snapPush(p,v.x,v.y||0,v.z,v.f||0,snapTime(p,v.pt));}p.seen=netNow();p.gone=false;
    p.act=v.a>=0&&ACODES[v.a]?{k:ACODES[v.a],t:(v.u||0)*ACTDUR[ACODES[v.a]],dur:ACTDUR[ACODES[v.a]],remote:true}:null;if(!G.host)p.stun=v.st||0;p.poster=!!v.pz;if(p.poster&&G.host){p.stun=Math.max(p.stun,v.st||0);}};
  netOn(NET.db.ref(base+'/s'),'child_added',onS);netOn(NET.db.ref(base+'/s'),'child_changed',onS);
  if(!G.host)netOn(NET.db.ref(base+'/g'),'value',s=>{const g=s.val();if(!g||!G)return;NET.g=g;NET.lastG=netNow();NET.gT=netNow();{const bs=NET.bs||(NET.bs={});if(g.pt>0&&g.pt!==bs.lpt){bs.lpt=g.pt;snapPush(bs,g.x,g.y,g.z,0,snapTime(bs,g.pt));}}G.score=[g.a|0,g.b|0];G.clock=g.c;G.shot=g.k;G.ot=!!g.ot;if(G.phase!=='over'||g.p==='over')G.phase=g.p;
    if(g.bx)for(const p of G.ps)if(g.bx[p.sid])p.box=g.bx[p.sid];});
  netOn(NET.db.ref(base+'/e'),'child_added',s=>{const e=s.val();if(!e||!G||e.s===NET.sid||(e.t||0)<joinT)return;netEvent(e);});}
function netEvent(e){const p=G.ps.find(q=>q.sid===e.s);
  if(G.host&&p){switch(e.k){
    case'rel':p.x=p.nx=e.x;p.z=p.nz=e.z;p.uad=!!e.u;p.sure=!!e.su&&p.H.id==='kobe';doRel(p,e.ty,e.q,!!e.g);return;
    case'stl':doSteal(p);return;
    case'pas':doPass(p,G.ps.find(q=>q.sid===e.to));return;
    case'mv':ankleCheck(p,e.m);return;
    case'ab':p.buff=p.H.ab.k;p.buffT=p.H.ab.dur;if(p.buff==='fly')p.flyArm=true;return;
    case'call':p.callT=G.time;return;}}
  switch(e.k){
  case'fly':NET.flight={a:toArr(e.a,8),t0:e.t0||e.t,pass:e.m==='pa'};return;
  case'fx':{const w=G.ps.find(q=>q.sid===e.w);fx(e.m,w,true);if(e.m==='dunk'||e.m==='make'||e.m==='three'){const t=w?w.team:0;const h=hoopOf(rimX(t));netKick(h,e.m==='dunk'?2.6:1.6);if(e.m==='dunk')h.shake=.6;}return;}
  case'tp':if(e.w===NET.sid){teleport(G.me,e.x,e.z);}return;
  case'stun':if(e.w===NET.sid){G.me.stun=e.d;G.me.stunMax=e.d;G.me.act=null;if(e.pz){G.me.poster=true;if(e.f!=null)G.me.f=e.f;}}return;
  case'end':finish(e);return;}}
function netTick(dt){if(!NET.mid||!G)return;NET.sendT-=dt;const now=netNow();
  if(NET.sendT<=0){NET.sendT=Math.max(-.02,NET.sendT)+1/50;const pt=Math.round(performance.now());const me=G.me,a=me.act;NET.db.ref('lz/m/'+NET.mid+'/s/'+NET.sid).set({x:+me.x.toFixed(2),z:+me.z.toFixed(2),y:+me.y.toFixed(2),f:+me.f.toFixed(2),v:+me.spd.toFixed(1),a:a?ACODES.indexOf(a.k):-1,u:a?+(a.t/a.dur).toFixed(2):0,st:+(me.stun>0?me.stun:0).toFixed(2),pz:me.poster?1:0,pt}).catch(()=>{});
    if(G.host){NET.gn++;const g={vx:+B.vx.toFixed(2),vy:+B.vy.toFixed(2),vz:+B.vz.toFixed(2),x:+B.x.toFixed(2),y:+B.y.toFixed(2),z:+B.z.toFixed(2),o:B.own?B.own.sid:'',p:G.phase,c:+G.clock.toFixed(1),k:+G.shot.toFixed(1),a:G.score[0],b:G.score[1],ot:G.ot?1:0,pt};
      if(NET.gn%25===0){g.bx={};G.ps.forEach(p=>g.bx[p.sid]=p.box);}NET.db.ref('lz/m/'+NET.mid+'/g').set(g).catch(()=>{});}}
  if(G.host){for(const p of G.ps)if(p.ctrl==='net'){if(!p.seen)p.seen=now;if(now-p.seen>10000&&!p.gone){p.gone=true;p.M.R.visible=false;p.M.sh.visible=false;if(B.own===p)setOwner(null);note(p.name+L(' đã rời trận',' left the match'));}}}
  else if(G.phase!=='over'&&now-NET.lastG>9000&&!G.done){netLeave();G.done=true;screen(`<div class="sz-box" style="width:min(460px,100%);text-align:center"><div class="sz-h">${L('Mất kết nối với trận đấu','Lost connection to the match')}</div><div class="sz-row"><button class="sz-b" data-a="online">${L('Về sảnh','Lobby')}</button><button class="sz-b g" data-a="menu">Menu</button></div></div>`);}}
/* clients that are not the host: ball comes from the host */
function ballClient(dt){const g=NET.g,fl=NET.flight;
  if(fl){if(fl.l0==null)fl.l0=SLOWLOST;fl.el=(netNow()-fl.t0)/1000-(SLOWLOST-fl.l0);const a=fl.a,u=fl.el/a[6];if(u<1){B.own=null;B.x=lerp(a[0],a[3],u);B.z=lerp(a[2],a[5],u);B.y=lerp(a[1],a[4],u)+4*a[7]*u*(1-u);return;}if(!g||!g.o||u>2.5)NET.flight=null;}
  if(!g)return;const o=g.o?G.ps.find(p=>p.sid===g.o):null;if(o&&!(fl&&fl.el<fl.a[6]+.3&&!fl.pass)){B.own=o;B.st='hold';ballFollow(o,dt);return;}
  if(o&&fl&&fl.pass){B.own=o;B.st='hold';ballFollow(o,dt);NET.flight=null;return;}
  B.own=null;B.st='loose';{const sn=NET.bs&&NET.bs.lpt&&snapAt(NET.bs,35);if(sn){B.x=sn[1];B.y=Math.max(BR,sn[2]);B.z=sn[3];return;}}const age=Math.min(.25,(netNow()-(NET.gT||netNow()))/1000),vx=g.vx||0,vy=g.vy||0,vz=g.vz||0;
  const px=g.x+vx*age,pz=g.z+vz*age,py=Math.max(BR,g.y+vy*age-4.9*age*age),k=1-Math.exp(-dt*(vx||vy||vz?20:14));B.x+=(px-B.x)*k;B.y+=(py-B.y)*k;B.z+=(pz-B.z)*k;}

/* ---------- buzzer, countdown and crowd sounds ---------- */
let bzT=0,bzG=null,bzPrev=0,bzSec=99,ambN=null,ambG=null,clapT=0,clapN=0;
function bzTick(dt){
  if(G!==bzG){bzG=G;bzPrev=G?G.clock:0;bzSec=99;bzT=0;}
  if(G&&G.mode!=='dunk'&&!G.ot&&G.phase==='live'){const c=G.clock;
    if(bzPrev>0&&c<=0){bzT=2.6;SFX.buzzer();crowd.cheer(2.5);}
    else if(c>0&&c<=5){const sec=Math.ceil(c);if(sec<bzSec){bzSec=sec;SFX.tick();}}
    bzPrev=c;}
  const on=bzT>0;if(on)bzT-=dt;const blink=on&&Math.floor(bzT*6)%2===0;
  for(const h of hoops)h.led.visible=blink||(on&&bzT>1.9);
  const e=$('.sz-bzr');if(e)e.classList.toggle('on',on&&(blink||bzT>1.9));
  ambTick(dt);}
/* low crowd murmur in matches, and rhythmic clapping when the other team has the ball */
function ambTick(dt){const a=AC;if(!a||!VOL){if(ambG)ambG.gain.value=0;return;}
  if(!ambN&&NB){try{ambN=a.createBufferSource();ambN.buffer=NB;ambN.loop=true;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=700;ambG=a.createGain();ambG.gain.value=0;ambN.connect(f);f.connect(ambG);ambG.connect(a.destination);ambN.start();}catch(_){ambN=null;}}
  const live=!!G&&!G.done&&!paused&&!LOB.on;if(ambG)ambG.gain.setTargetAtTime(live?.028*VOL:0,a.currentTime,.4);
  if(!live||G.mode||G.phase!=='live'||!B.own||!G.me||B.own.team===G.me.team){clapN=0;return;}
  clapT-=dt;if(clapT>0)return;if(clapN<=0){clapN=Math.random()<.5?8:0;clapT=clapN?.1:3;return;}
  SFX.clap();clapN--;clapT=clapN%2?.32:.62;}

/* ---------- main loop ---------- */
let raf=0,last=0,running=false,paused=false,menuT=0;
function matchStep(dt){G.time+=dt;if(helpT>0)helpT-=dt;
  if(G.online&&!G.host){const me=G.me;if(G.phase==='live'||G.phase==='dead')humanTick(me,dt);else me.wx=me.wz=0;actStep(me,dt);for(const p of G.ps)moveStep(p,dt);ballClient(dt);for(const p of G.ps)pose(p,dt);camStep(dt);netTick(dt);return;}
  for(const p of G.ps){if(p.gone)continue;if(p.ctrl==='me')humanTick(p,dt);else if(p.ctrl==='ai')aiTick(p,dt);}
  for(const p of G.ps){if(p.gone)continue;if(p.ctrl!=='net')actStep(p,dt);moveStep(p,dt);}
  separate();ballStep(dt);if(G.toss)tossStep(dt);if(G.mode)contestTick(dt);else rules(dt);for(const p of G.ps)pose(p,dt);camStep(dt);if(G.online)netTick(dt);
  if(G.phase==='over'&&!G.celeb){G.celeb=true;const w=G.score[0]>G.score[1]?0:1;for(const p of G.ps)if(p.team===w&&p.ctrl!=='net'){p.act=null;setAct(p,'celeb',{dur:4});}}}
/* contest dunks: slow motion around the slam */
let TS=1,UAU=null,SLOWLOST=0;/* up-and-under finish: slow motion + close camera (both players online see it via fx 'uau') */
function uauTick(dt){const c=$('.sz-cine');if(UAU&&(!G||G!==UAU.g||G.done||UAU.t>2.1))UAU=null;if(UAU)UAU.t+=dt;if(c)c.classList.toggle('on',!!UAU&&UAU.t<1.75);}
function slowMo(dt){let w=1;const a=G.me&&G.me.act;if(UAU&&UAU.t<1.45)w=UAU.t<.08?.6:.28;if(G.mode==='dunk'&&a&&a.cine){if(a.k==='dnk'&&dnkV(a)>.62)w=.38;else if(a.k==='hang'&&a.t<.3)w=.5;}TS+=(w-TS)*Math.min(1,dt*(w<TS?10:5));return TS;}
function step(dt){
  if(LOB.on){lobbyStep(dt);renderer.render(lobbyScene,camera);hudStep(dt);return;}
  if(G&&!paused){uauTick(dt);const sm=slowMo(dt);SLOWLOST+=dt*(1-sm);matchStep(dt*sm);}
  else if(!G){menuT+=dt;const a=menuT*.08;camera.position.set(Math.sin(a)*19,7+Math.sin(menuT*.2)*1.5,Math.cos(a)*15);camera.lookAt(0,1.5,0);
    B.vy-=9.8*dt;B.y+=B.vy*dt;if(B.y<BR){B.y=BR;B.vy=6.5;}B.x=0;B.z=0;}
  bzTick(dt);hoopTick(dt);fxTick(dt);crowd.tick(dt,performance.now()/1000);ballRender();renderer.render(scene,camera);hudStep(dt);}
function frame(t){raf=requestAnimationFrame(frame);const dt=Math.min(.05,(t-(last||t))/1000);last=t;if(dt>0)step(dt);}

/* ---------- input ---------- */
const KMAP={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'};
function onKey(e,down){if(!running)return;const tg=e.target;if(tg&&(tg.tagName==='INPUT'||tg.tagName==='TEXTAREA'||tg.isContentEditable))return;
  let k=e.key.toLowerCase();k=KMAP[k]||k;if(k==='shift'){KEY.shift=down;return;}if(e.code==='Space')k=' ';
  if(['w','a','s','d',' ','j','e','r','t','y','u','o','v','g','f','c','k','i','l','escape','h','m','b','n','x','z','q'].includes(k)||k.startsWith('arrow'))e.preventDefault();
  const was=KEY[k];KEY[k]=down;ac();
  if(down&&was)return; /* key repeat */
  if(down&&k==='escape'){if(G&&!G.done){if($('.sz-scr'))resume();else showPause();}return;}
  if(down&&k==='c'){camMode=1-camMode;return;}
  if(down&&k==='h'){helpOff=!helpOff;return;}
  if(down&&k==='m'){VOL=VOL?0:1;SAVE.vol=VOL;saveNow();topBar();return;}
  if(G&&!G.done&&!paused)humanKey(k,down);}
const kd=e=>onKey(e,true),ku=e=>onKey(e,false);addEventListener('keydown',kd);addEventListener('keyup',ku);
const blurFn=()=>{for(const k in KEY)KEY[k]=false;};addEventListener('blur',blurFn);
function resume(){screen('');paused=false;}
hud.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;ac();SFX.click();
  if(t.dataset.buy){if(window.NexusShop)window.NexusShop.open(t.dataset.buy);else note(L('Cửa hàng chỉ mở khi chơi trên Nexus','The shop only opens on Nexus'));return;}
  if(t.dataset.hero){SAVE.hero=t.dataset.hero;saveNow();const sc=$('.sz-scr'),y=sc?sc.scrollTop:0;const a=$('[data-a="play"]')?'single':$('[data-up]')||$('.sz-up')?'upgrade':'heroes';({single:showSingle,upgrade:showUpgrade,heroes:showHeroes})[a]();const s2=$('.sz-scr');if(s2)s2.scrollTop=y;return;}
  if(t.dataset.fit!=null){fitClick(t.dataset.fit);return;}
  if(t.dataset.set){SAVE[t.dataset.set]=+t.dataset.v;saveNow();const y=$('.sz-scr').scrollTop;if(t.dataset.set==='tfmt'){showTour();$('.sz-scr').scrollTop=y;return;}showSingle();$('.sz-scr').scrollTop=y;return;}
  if(t.dataset.up!=null){const i=+t.dataset.up,u=SAVE.up[SAVE.hero]=SAVE.up[SAVE.hero]||[0,0,0,0],c=UCOST[u[i]|0];if(c&&SAVE.dia>=c&&(u[i]|0)<UMAX){SAVE.dia-=c;u[i]=(u[i]|0)+1;saveNow();SFX.coin();}const y=$('.sz-scr').scrollTop;showUpgrade();$('.sz-scr').scrollTop=y;return;}
  if(t.dataset.claim!=null){const d=dailyFix(SAVE),m=d.ms[+t.dataset.claim],M=MISS.find(x=>x.k===m.k);if(!m.c&&m.p>=M.goal){m.c=true;SAVE.dia+=M.gem;saveNow();SFX.coin();}showDaily();return;}
  switch(t.dataset.a){
  case'menu':showMenu();break;case'single':showSingle();break;case'heroes':showHeroes();break;case'upgrade':showUpgrade();break;case'daily':showDaily();break;case'shop':showShop();break;
  case'play':startSingle();break;case'wardrobe':showWardrobe();break;case'contest':clearMatch();rackClear();showContest();break;case'cdunk':startContest('dunk');break;case'c3pt':startContest('3pt');break;
  case'tour':clearMatch();showTour();break;case'tstart':tourStart();break;case'tplay':tourPlay();break;case'tquit':SAVE.tour=null;saveNow();showTour();break;case'online':netLeave();clearMatch();enterLobby();break;
  case'ref':{if(window.NexusRef)window.NexusRef.open();break;}
  case'gift':{const d=dailyFix(SAVE);if(!d.gift){d.gift=true;SAVE.dia+=30;saveNow();SFX.coin();}showDaily();break;}
  case'mute':VOL=VOL?0:1;SAVE.vol=VOL;saveNow();topBar();break;
  case'resume':resume();break;case'help':helpOff=!helpOff;showPause();break;
  case'quit':if(G&&G.online){netLeave();}showMenu();break;}});
/* touch controls */
(function(){const tc=$('.sz-touch');tc.innerHTML=`<div class="sz-joy"><i></i></div><div class="sz-tb">${[['j',L('Ném','Shoot'),1],['e',L('Chuyền','Pass')],['r',L('Lên rổ','Layup')],['k',L('Up-under','Up-under')],['t',L('Úp rổ','Dunk')],['y',L('Xoay','Spin')],['u',L('Đảo','Cross')],['o',L('Lùi','Step')],['v',L('Sau lưng','Behind')],['g',L('Cướp','Steal')],[' ',L('Nhảy','Jump')],['f',L('Chiêu','Skill'),1],['shift',L('Chạy','Sprint')]].map(([k,n,b])=>`<button data-k="${k}" class="${b?'k':''}">${n}</button>`).join('')}</div>`;
  const jz=tc.querySelector('.sz-joy'),kn=jz.querySelector('i');let jid=null;
  const jm=e=>{const r=jz.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);const l=hyp(x,y);if(l>1){x/=l;y/=l;}joy.x=x;joy.y=y;kn.style.transform=`translate(${x*40}px,${y*40}px)`;};
  jz.addEventListener('pointerdown',e=>{jid=e.pointerId;jz.setPointerCapture(jid);jm(e);});jz.addEventListener('pointermove',e=>{if(e.pointerId===jid)jm(e);});
  const je=()=>{jid=null;joy.x=joy.y=0;kn.style.transform='';};jz.addEventListener('pointerup',je);jz.addEventListener('pointercancel',je);
  const tbx=tc.querySelector('.sz-tb');tbx.addEventListener('pointerdown',e=>{const b=e.target.closest('button[data-k]');if(!b)return;const k=b.dataset.k;e.preventDefault();ac();if(k==='shift'){KEY.shift=true;return;}if(G&&!G.done)humanKey(k,true);});
  const up=e=>{const b=e.target.closest('button[data-k]');if(!b)return;const k=b.dataset.k;if(k==='shift'){KEY.shift=false;return;}if(G&&!G.done)humanKey(k,false);};tbx.addEventListener('pointerup',up);tbx.addEventListener('pointercancel',up);})();
$('.sz-help').innerHTML=helpHTML();
showMenu();

return{
  start(){if(running)return;running=true;last=0;raf=requestAnimationFrame(frame);resize();},
  stop(){running=false;cancelAnimationFrame(raf);for(const k in KEY)KEY[k]=false;if(G&&!G.online&&!G.done)showPause();},
  setPaused(b){if(b&&G&&!G.online&&!G.done)showPause();},
  destroy(){this.stop();if(paidOff)paidOff();leaveLobby();netLeave();removeEventListener('keydown',kd);removeEventListener('keyup',ku);removeEventListener('blur',blurFn);removeEventListener('resize',resize);renderer.dispose();hud.remove();renderer.domElement.remove();},
  _dbg:{get G(){return G;},B,KEY,step,sim(dt){if(G)matchStep(dt);},startSingle,humanKey,SAVE:()=>SAVE,camera,render:()=>renderer.render(scene,camera),showMenu,enterLobby,LOB,NET,get UAU(){return UAU;},get TS(){return TS;}}};
}
window.SlamZone={create,HEROES};
})();
