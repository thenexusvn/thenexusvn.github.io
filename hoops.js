/* Rim Rush: 3D basketball for Nexus.
   Single player 1v1, 2v2, 3v3, 5v5 against AI with 4 difficulty levels.
   Online 1v1, 2v2, 3v3 and a two-player 3-point duel: players walk into the ring at a desk in the lobby.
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
  ab:{k:'tank',n:['Xe tăng','Freight train'],d:['6 giây: cầm bóng lao đi là húc văng người cản đường, không ai cướp được bóng, chạy nhanh hơn.','6 s: run with the ball and bowl over anyone in your way, no steals, faster legs.'],dur:6,cd:24}},
 {id:'shaq',n:'Shaq',full:"Shaquille O'Neal",num:34,pos:'C',h:2.16,skin:'#4a2e20',hair:'#0d0907',hs:'bald',
  tag:['Trung phong khổng lồ, úp rổ rung bảng','Giant center, rim-rattling dunks'],
  s:{spd:62,sh3:20,mid:42,fin:90,dnk:97,hnd:55,stl:50,blk:93,reb:95,pas:60},
  ab:{k:'quake',n:['Động đất','Earthquake'],d:['8 giây: úp rổ chắc chắn vào, không ai chặn được, cả sân rung chuyển và đối thủ đứng gần ngã hết.','8 s: dunks always go in and cannot be blocked, the floor shakes and nearby opponents fall down.'],dur:8,cd:26}},
 {id:'giannis',n:'Giannis',full:'Giannis Antetokounmpo',num:34,pos:'PF',h:2.11,skin:'#6a4532',hair:'#120c09',hs:'short',
  tag:['Sải chân dài, lao rổ cực nhanh','Long strides, unstoppable drives'],
  s:{spd:88,sh3:55,mid:62,fin:93,dnk:96,hnd:78,stl:70,blk:83,reb:87,pas:72},
  ab:{k:'stride',n:['Sải chân','Euro strides'],d:['6 giây: chạy nhanh hơn 30%, úp rổ từ 5 m.','6 s: 30% faster, dunks from 5 m.'],dur:6,cd:24}},
 {id:'kyrie',n:'Kyrie',full:'Kyrie Irving',num:11,pos:'PG',h:1.88,skin:'#8a5a3c',hair:'#120c09',hs:'short',beard:1,
  tag:['Rê bóng ảo diệu','Handles wizard'],
  s:{spd:88,sh3:87,mid:89,fin:93,dnk:48,hnd:99,stl:70,blk:30,reb:40,pas:80},
  ab:{k:'ankle',n:['Bẻ cổ chân','Ankle breaker'],d:['8 giây: mỗi động tác qua người đều làm đối thủ ngã lâu hơn, và nối các động tác liên tục được.','8 s: every dribble move drops your defender for longer, and you can chain moves nonstop.'],dur:8,cd:26}},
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
  ab:{k:'dime',n:['Đường chuyền thần sầu','Magic dimes'],d:['8 giây: đường chuyền không ai cắt được, đồng đội nhận bóng ném chuẩn hơn hẳn. Đấu 1v1 thì chính LaMelo ném chuẩn hơn.','8 s: your passes cannot be picked off and teammates shoot far better off them. In 1v1, LaMelo shoots better himself.'],dur:8,cd:24}},
 {id:'bramah',n:'Bramah',full:'AJ Bramah',num:2,pos:'SG',h:1.91,skin:'#5e3b28',hair:'#120c09',hs:'short',
  tag:['Nghệ sĩ úp rổ đường phố','Streetball dunk artist'],
  s:{spd:91,sh3:70,mid:74,fin:88,dnk:98,hnd:86,stl:72,blk:48,reb:55,pas:70},
  ab:{k:'show',n:['Trình diễn đường phố','Street show'],d:['Cú úp rổ tiếp theo là màn trình diễn: xoay 720, cối xay gió 360 hoặc 360 qua háng. Không ai chặn được, tính 3 điểm.','Your next dunk is a show: 720 spin, 360 windmill or 360 between the legs. Unblockable and worth 3 points.'],dur:10,cd:26}},
 {id:'luka',n:'Luka',full:'Luka Dončić',num:77,pos:'PG',h:2.01,skin:'#e6bf9e',hair:'#5a3d24',hs:'short',beard:1,
  tag:['Lùi bước ném 3, thông minh','Step-back maestro, high IQ'],
  s:{spd:76,sh3:90,mid:92,fin:89,dnk:55,hnd:93,stl:72,blk:40,reb:80,pas:94},
  ab:{k:'step',n:['Phù thủy lùi bước','Step-back wizard'],d:['10 giây: lùi bước (O) xa gấp rưỡi và làm người kèm chới với. Ném ngay sau đó thì vạch xanh rộng gấp đôi, không ai chặn được.','10 s: step-backs (O) go 1.5x farther and freeze your defender. Shoot right after: green window twice as wide, unblockable.'],dur:10,cd:26}},
 {id:'morant',n:'Morant',full:'Ja Morant',num:12,pos:'PG',h:1.88,skin:'#5b3a29',hair:'#120c09',hs:'rows',
  tag:['Bay cao, lao rổ cực nhanh','High flyer, explosive drives'],
  s:{spd:96,sh3:72,mid:78,fin:94,dnk:88,hnd:92,stl:74,blk:38,reb:52,pas:84},
  ab:{k:'lift',n:['Cất cánh','Liftoff'],d:['Cú úp rổ tiếp theo bay vọt lên cao hơn vành rổ, không ai chặn được, và úp thẳng lên đầu người kèm gần đó.','Your next dunk soars high above the rim, cannot be blocked, and lands right on top of a nearby defender.'],dur:10,cd:25}},
 {id:'secret',n:'Bí Mật',full:'Bí Mật',num:0,pos:'SF',h:2.03,skin:'#7a4e34',hair:'#ff4d00',hs:'short',lock:1,
  tag:['Cầu thủ bí ẩn của Gói Siêu Sao','The mystery player from the Superstar Pack'],
  s:{spd:94,sh3:94,mid:94,fin:94,dnk:94,hnd:94,stl:90,blk:88,reb:88,pas:92},
  ab:{k:'meteor',n:['Thiên Thạch Lửa','Fire Meteor'],d:['Đang cầm bóng, đứng đâu cũng được: giữ F, thả đúng vạch xanh nhỏ xíu. Trúng thì bay lên xoay 360 độ, ném bóng lửa bể nát bảng rổ, tính 10 điểm. Hụt thì chờ hồi chiêu.','With the ball, from anywhere: hold F and release on the tiny green line. Hit it to leap, spin 360° and hurl a flaming ball that shatters the backboard for 10 points. Miss and you wait for the cooldown.'],dur:1,cd:60}},
 {id:'wemby',n:'Wembanyama',full:'Victor Wembanyama',num:1,pos:'C',h:2.24,skin:'#3d271b',hair:'#0d0907',hs:'short',
  tag:['Khổng lồ chặn bóng, ném được 3','Giant shot-blocker who shoots threes'],
  s:{spd:78,sh3:80,mid:82,fin:88,dnk:90,hnd:72,stl:70,blk:99,reb:90,pas:66},
  ab:{k:'alien',n:['Người ngoài hành tinh','Alien wingspan'],d:['10 giây: tay dài ra, chặn bóng từ xa hơn 1 m và dễ trúng gấp đôi, chạy lại chặn (J) cũng ăn hơn hẳn.','10 s: your arms grow, blocks reach 1 m farther and land twice as often, run-in blocks (J) work far better.'],dur:10,cd:26}},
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
  s.st=Object.assign({g:0,w:0,pts:0,mvp:0,hi:0},s.st||{});s.day=s.day||{};s.vol=s.vol??1;
  if(!s.r3v){s.r3v=1;if((s.best3|0)>20)s.best3=0;}return s;}   // 3-point records over 20 are from before the harder contest: cleared once per device
function dailyFix(s){const d=today();if(s.day.d!==d){const pool=MISS.slice().sort(()=>Math.random()-.5).slice(0,3);s.day={d,gift:false,ms:pool.map(m=>({k:m.k,p:0,c:false}))};}return s.day;}

/* ---------- sound (synthesised, no files) ---------- */
let AC=null,VOL=1;
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();/* Safari: play one silent sample inside the tap so the sound engine unlocks */const b=AC.createBuffer(1,1,22050),s=AC.createBufferSource();s.buffer=b;s.connect(AC.destination);s.start(0);}catch(_){}}if(AC&&AC.state!=='running'){try{const r=AC.resume();if(r&&r.catch)r.catch(()=>{});}catch(_){}}if(AC)realLoad(AC);return AC;}
function tone(f,d,type,vol,f2,delay){const a=ac();if(!a||!VOL)return;const t=a.currentTime+(delay||0),o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(vol*VOL,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+.02);}
let NB=null;
function noise(d,vol,fq,q,type,delay){const a=ac();if(!a||!VOL)return;if(!NB){NB=a.createBuffer(1,a.sampleRate*2,a.sampleRate);const c=NB.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1;}
  const t=a.currentTime+(delay||0),s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=NB;f.type=type||'bandpass';f.frequency.value=fq;f.Q.value=q||1;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol*VOL,t+Math.min(.08,d*.3));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(a.destination);s.start(t,Math.random());s.stop(t+d+.05);}
const SFX={
 bounce(){tone(150,.13,'sine',.34,62);tone(310,.05,'triangle',.07,180);noise(.05,.1,1100,1.4);},
 swish(){noise(.34,.22,4200,.8,'highpass');noise(.45,.1,2400,1.2,null,.05);noise(.25,.05,7000,.7,'highpass',.12);},
 rim(){if(SB.rimr){sbPlay('rimr',.5,1);return;}tone(520,.45,'triangle',.15,505);tone(1180,.3,'sine',.07,1160);tone(1730,.2,'sine',.04);noise(.07,.12,3200,2);},
 roll(){tone(1180,.05,'sine',.018,1100);noise(.05,.035,3000,2);},
 board(){tone(170,.16,'square',.09,105);noise(.08,.14,900,1);tone(95,.18,'sine',.18,60);},
 release(){noise(.16,.06,1600,.9);},
 catch(){noise(.05,.16,2200,1.1);tone(240,.05,'sine',.1,160);},
 tick(){tone(1250,.09,'square',.05);},
 clap(){noise(.05,.11,1500,1.3);noise(.04,.06,2600,1.2,null,.012);},
 squeak(){tone(1900+Math.random()*500,.07,'sine',.035,2600);},
 whistle(){tone(2300,.32,'sine',.13,2350);tone(2600,.32,'sine',.06,2650);},
 foul(){/* referee: two short blasts and a long one */[[0,.11],[.15,.11],[.31,.75]].forEach(([t,d])=>{tone(3050,d,'sine',.15,2980,t);tone(3420,d,'sine',.05,3360,t);noise(d,.04,3100,4,null,t);});},
 buzzer(){tone(233,1.5,'sawtooth',.13);tone(237,1.5,'sawtooth',.1);tone(117,1.5,'square',.07);tone(466,1.4,'sawtooth',.035);},
 cheer(big){if(grOn()&&!cwOn())return;if(cwOn()){if(!cwHeld())cwPlay(big?'roar':'cheer',big?.85:.6);return;}noise(big?2.4:1.4,big?.22:.13,900,.35);noise(big?2:1.1,big?.12:.07,2200,.5,null,.05);},
 ooh(){if(grOn()&&!cwOn())return;if(cwOn()){if(!cwHeld())cwPlay('ooh',.7);return;}tone(260,.8,'sine',.05,200);noise(.9,.08,700,.6);},
 steal(){tone(420,.08,'square',.08,900);},
 fire(){noise(1.1,.22,700,.5,'lowpass');tone(90,.9,'sawtooth',.05,60);},
 shatter(){noise(1,.4,5200,.6,'highpass');noise(.5,.3,1800,.8);tone(2600,.5,'triangle',.07,1700);tone(3300,.35,'sine',.05,2600,.08);tone(60,.4,'sine',.4,35);},
 slam(){tone(70,.35,'sine',.45,40);noise(.25,.2,300,.5);tone(520,.4,'triangle',.12,480);},
 click(){tone(900,.04,'sine',.06);},
 coin(){tone(1320,.09,'sine',.08);tone(1760,.14,'sine',.08,null,.08);}};

/* ---------- recorded-style sounds: built once as sample buffers, played through a small gym echo ---------- */
const SB={};let GYM=null;
function sbMake(a,dur,fn){const n=Math.max(1,Math.floor(a.sampleRate*dur)),b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);fn(c,a.sampleRate,n);let m=0;for(let i=0;i<n;i++){const v=Math.abs(c[i]);if(v>m)m=v;}if(m>0)for(let i=0;i<n;i++)c[i]/=m;return b;}
/* 2-pole resonator, used to colour noise */
function rsn(f,q,sr){const w=2*Math.PI*f/sr,r=Math.exp(-w/(2*q));return{b1:2*r*Math.cos(w),b2:-r*r,g:1-r,y1:0,y2:0,run(x){const y=this.g*x+this.b1*this.y1+this.b2*this.y2;this.y2=this.y1;this.y1=y;return y;}};}
const SYN={
 /* ball on hardwood: hollow low "dum" that drops in pitch, a crisp floor slap, and the ringing shell */
 dribble(a){const out=[];for(let v=0;v<4;v++){const f0=100+v*7+Math.random()*6,fs=360+Math.random()*60,fr=1050+Math.random()*150;
   out.push(sbMake(a,.32,(c,sr,n)=>{let ph=0,ph2=0,ph3=0;const hp=rsn(2400,1.2,sr),lo=rsn(700,.9,sr);
     for(let i=0;i<n;i++){const t=i/sr,f=f0*(1+.55*Math.exp(-t*55));ph+=2*Math.PI*f/sr;ph2+=2*Math.PI*fs/sr;ph3+=2*Math.PI*fr/sr;const w=Math.random()*2-1;
       c[i]=Math.sin(ph)*Math.exp(-t*24)*1+Math.sin(ph2)*Math.exp(-t*38)*.26+Math.sin(ph3)*Math.exp(-t*60)*.1+hp.run(w)*Math.exp(-t*260)*2.2+lo.run(w)*Math.exp(-t*90)*1.1;}}));}return out;},
 /* palm catching the ball at the top of the dribble */
 pat(a){const out=[];for(let v=0;v<3;v++)out.push(sbMake(a,.07,(c,sr,n)=>{const r=rsn(900+v*150,1,sr),r2=rsn(2600,1.5,sr);for(let i=0;i<n;i++){const t=i/sr,w=Math.random()*2-1;c[i]=(r.run(w)*1.3+r2.run(w)*.5)*Math.exp(-t*110);}}));return out;},
 /* clean swish: the ball brushing through the nylon net, lots of tiny string flicks over a soft "shhh" */
 swish(a){const out=[];for(let v=0;v<3;v++)out.push(sbMake(a,.62,(c,sr,n)=>{const r1=rsn(4200+v*400,.8,sr),r2=rsn(7600,.9,sr),r3=rsn(2300,1.1,sr);
   for(let i=0;i<n;i++){const t=i/sr,w=Math.random()*2-1,env=t<.025?t/.025:Math.exp(-(t-.025)*7.5)*(1+.35*Math.sin(t*90));c[i]=(r1.run(w)*1+r2.run(w)*.55+r3.run(w)*.45*Math.exp(-t*14))*env;}
   const G=200;for(let k=0;k<G;k++){const t0=Math.pow(Math.random(),1.8)*.42,len=Math.floor(sr*(.0015+Math.random()*.004)),f=3000+Math.random()*6500,s=Math.floor(t0*sr),amp=(.35+Math.random()*.65)*Math.exp(-t0*5),ph0=Math.random()*6;
     for(let j=0;j<len&&s+j<n;j++){const u=j/len;c[s+j]+=Math.sin(ph0+2*Math.PI*f*j/sr)*Math.sin(Math.PI*u)*amp*.9;}}}));return out;},
 /* net rattle after a dunk or a ball dropping through hard */
 rattle(a){return[sbMake(a,.5,(c,sr,n)=>{const r=rsn(3200,.7,sr);for(let i=0;i<n;i++){const t=i/sr;c[i]=r.run(Math.random()*2-1)*Math.exp(-t*7)*(.6+.4*Math.abs(Math.sin(t*70)));}})];},
 /* sneaker squeak: rubber stick-slip, a buzzy tone that bends up with a rough wobble */
 squeak(a){const out=[];for(let v=0;v<5;v++){const dur=.12+Math.random()*.2,f0=1500+Math.random()*1300,bend=.15+Math.random()*.35,rough=35+Math.random()*60;
   out.push(sbMake(a,dur,(c,sr,n)=>{let ph=0,jt=0;const bp=rsn(f0*1.6,2.2,sr),bp2=rsn(f0*3.1,3,sr);
     for(let i=0;i<n;i++){const t=i/sr,u=t/dur;jt+=((Math.random()*2-1)*.5-jt)*.02;const f=f0*(1+bend*Math.sin(Math.PI*u*.9))*(1+jt*.06)*(1+.03*Math.sin(2*Math.PI*rough*t));ph+=f/sr;const fr=ph%1,saw=fr<.18?fr/.18:(1-fr)/.82;
       const env=Math.min(1,u/.08)*Math.min(1,(1-u)/.18)*(.75+.25*Math.sin(2*Math.PI*rough*.5*t));const x=(saw*2-1);c[i]=(x*.35+bp.run(x)*1.1+bp2.run(x)*.4)*env;}}));}return out;}};
function gym(a){if(GYM)return GYM;try{const n=Math.floor(a.sampleRate*1.5),ir=a.createBuffer(2,n,a.sampleRate);for(let ch=0;ch<2;ch++){const d=ir.getChannelData(ch);let lp=0;for(let i=0;i<n;i++){const t=i/a.sampleRate;lp+=((Math.random()*2-1)-lp)*.35;d[i]=lp*Math.exp(-t*3.6)*(t<.012?0:1);}}
  const cv=a.createConvolver();cv.buffer=ir;const g=a.createGain();g.gain.value=.32;cv.connect(g);g.connect(a.destination);GYM=cv;}catch(_){GYM=a.destination;}return GYM;}
function sbPlay(k,vol,rate,delay){const a=ac();if(!a||!VOL||!(vol>0))return;try{const L0=SB[k]||(SB[k]=SYN[k](a)),b=L0[Math.floor(Math.random()*L0.length)],s=a.createBufferSource(),g=a.createGain();s.buffer=b;s.playbackRate.value=rate||1;g.gain.value=vol*VOL;s.connect(g);g.connect(a.destination);g.connect(gym(a));s.start(a.currentTime+(delay||0));}catch(_){}}

/* real recorded swish and rim clank (18 Dec 2026): CC0 clips from Freesound in sfx/ (credits in sfx/CREDITS.txt).
   Fetched on the first sound; the synth versions play until they are decoded or if loading fails. */
const SFX_BASE=(function(){try{const c=document.currentScript;return c&&c.src?new URL('sfx/',c.src).href:'sfx/';}catch(_){return'sfx/';}})();
const REAL={swish:['swish'],rimr:['rim']};let realT=0;
function realLoad(a){if(realT||!window.fetch)return;realT=1;for(const k in REAL){const bufs=[];for(const n of REAL[k])fetch(SFX_BASE+n+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(0)).then(ab=>new Promise((ok,no)=>{const q=a.decodeAudioData(ab,ok,no);if(q&&q.catch)q.catch(no);})).then(b=>{bufs.push(b);SB[k]=bufs;}).catch(()=>{});}}

/* ---------- LIVE CROWD (22 Dec 2026): recorded fans that react to the game. sfx/crowd.mp3 is one sprite, index CWI {key:[[start,len],...]}:
   roar, cheer, boo, ooh, aww, bed (seamless murmur loop). cwFx(kind,p) runs at the top of fx() on every device; the building backs the local player's team, contests are neutral.
   cwTick(dt) sets the murmur: loud in close finishes, a hush on big shots and home free throws, boos while the other team shoots free throws.
   Until the file is decoded the synth SFX.cheer / SFX.ooh play instead. ---------- */
const CWI={"roar":[[0.1,5.7],[6.1,5.7],[12.1,6.7],[19.1,6.7]],"cheer":[[26.1,4.1],[30.5,4.1],[34.9,4.1],[39.3,4.3],[43.9,3.9]],"boo":[[48.1,5.5],[53.9,6.3],[60.5,6.577],[67.377,7.267]],"ooh":[[74.944,3.119],[78.363,4.153],[82.816,3.004],[86.12,3.349]],"aww":[[89.769,4.153],[94.222,2.314],[96.836,5.418],[102.554,3.119]],"bed":[[105.973,17.0]]};
const CRD={b:null,want:0,m:null,bed:null,bg:null,v:[],said:{},hold:-99,k:1,hush:0,low:0,G:null,foulT:0,ftOn:0,ftBoo:0,shh:0,idle:0,ann:{}};
const cwNow=()=>performance.now()/1000,cwOn=()=>!!CRD.b&&!!AC&&AC.state==='running'&&VOL>0,cwHeld=()=>cwNow()-CRD.hold<.004;
function cwLoad(){if(CRD.want||!window.fetch)return;const a=ac();if(!a)return;CRD.want=1;
  fetch(SFX_BASE+'crowd.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(0)).then(ab=>new Promise((ok,no)=>{const q=a.decodeAudioData(ab,ok,no);if(q&&q.catch)q.catch(no);})).then(b=>{CRD.b=b;}).catch(()=>{CRD.want=0;});}
function cwOut(){if(!CRD.m){CRD.m=AC.createGain();CRD.m.gain.value=VOL*.85;CRD.m.connect(AC.destination);}return CRD.m;}
function cwPlay(k,vol,delay){if(!cwOn()||!(vol>0))return false;const L0=CWI[k];if(!L0)return false;
  let i=Math.random()*L0.length|0;if(L0.length>1&&i===CRD.said[k])i=(i+1)%L0.length;CRD.said[k]=i;
  if(CRD.v.length>6){const v=CRD.v.shift(),t=AC.currentTime;try{v.g.gain.setTargetAtTime(0,t,.08);v.s.stop(t+.4);}catch(_){}}/* too many at once: the oldest gives way */
  try{const a=AC,s=a.createBufferSource(),g=a.createGain(),r=.95+Math.random()*.1;s.buffer=CRD.b;s.playbackRate.value=r;g.gain.value=vol;s.connect(g);g.connect(cwOut());
    const v={s,g};CRD.v.push(v);s.onended=()=>{CRD.v=CRD.v.filter(q=>q!==v);};s.start(a.currentTime+(delay||0),L0[i][0],L0[i][1]);return true;}catch(_){return false;}}
/* fade out every reaction still sounding */
function cwCut(f){if(!AC)return;const t=AC.currentTime;for(const v of CRD.v)try{v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,f/3);v.s.stop(t+f+.1);}catch(_){}}
function cwStop(){grStop();cwCut(.1);if(CRD.bg)try{CRD.bg.gain.cancelScheduledValues(0);CRD.bg.gain.value=0;}catch(_){}}

/* ---------- GREEN SOUNDS (23 Dec 2026): a random clip from sfx/green/ when the local player releases in the green.
   While it plays the crowd (cwTick, ambTick, clapping, synth cheers) and the commentator (cmSay, cmTick) are silent; both come back when it ends. ---------- */
const GRS=5,GRN={b:[],want:0,src:null,g:null,end:0,said:-1};
const grOn=()=>cwNow()<GRN.end;
function grLoad(){if(GRN.want||!window.fetch)return;const a=ac();if(!a)return;GRN.want=1;
  for(let i=0;i<GRS;i++)fetch(SFX_BASE+'green/'+(i+1)+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(0)).then(ab=>new Promise((ok,no)=>{const q=a.decodeAudioData(ab,ok,no);if(q&&q.catch)q.catch(no);})).then(b=>{GRN.b[i]=b;}).catch(()=>{GRN.want=0;});}
function grStop(){const s=GRN.src,g=GRN.g;GRN.src=GRN.g=null;GRN.end=0;if(s)try{g.gain.setTargetAtTime(0,AC.currentTime,.015);s.stop(AC.currentTime+.08);}catch(_){}}
function grPlay(){const a=AC;if(!a||a.state!=='running'||!VOL)return false;const I=[];for(let i=0;i<GRS;i++)if(GRN.b[i])I.push(i);if(!I.length)return false;
  const J=I.length>1?I.filter(i=>i!==GRN.said):I,i=J[Math.random()*J.length|0];grStop();
  try{const s=a.createBufferSource(),g=a.createGain();s.buffer=GRN.b[i];g.gain.value=.9*VOL;s.connect(g);g.connect(a.destination);s.start();GRN.src=s;GRN.g=g;GRN.said=i;GRN.end=cwNow()+s.buffer.duration;
    s.onended=()=>{if(GRN.src===s){GRN.src=GRN.g=null;GRN.end=0;}};
    if(CRD.m)CRD.m.gain.setTargetAtTime(0,a.currentTime,.015);return true;}catch(_){return false;}}

/* ---------- styles ---------- */
const CSS=`
.sz{position:absolute;inset:0;font-family:Inter,system-ui,sans-serif;color:#fff;pointer-events:none;user-select:none;-webkit-user-select:none}
.sz *{box-sizing:border-box}
.sz [hidden]{display:none!important}
.sz button{font:inherit;cursor:pointer}
.sz-scr{position:absolute;inset:0;pointer-events:auto;display:flex;align-items:flex-start;justify-content:center;background:radial-gradient(ellipse at 50% 30%,rgba(10,14,28,.35),rgba(4,6,12,.82));overflow:auto;padding:70px 16px 24px}
.sz-box{width:min(980px,100%);display:grid;gap:16px;margin:auto 0}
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
.sz-wr{width:min(1060px,100%)}
.sz-wrg{display:grid;grid-template-columns:minmax(260px,380px) 1fr;gap:14px;align-items:start}
.sz-wrl{position:sticky;top:0;display:grid;gap:8px;background:radial-gradient(ellipse at 50% 35%,rgba(255,210,63,.16),rgba(47,123,255,.08) 55%,rgba(10,13,24,.9));border:1px solid rgba(255,255,255,.14);border-radius:18px;padding:10px}
.sz-pv{height:min(56vh,500px);border-radius:12px;overflow:hidden}
.sz-pvn{text-align:center;font-size:13px;line-height:1.35}.sz-pvn span{opacity:.75}.sz-pvh{text-align:center;font-size:11px;opacity:.5}
.sz-wrr{display:grid;gap:10px;min-width:0}
.sz-clbar{display:flex;align-items:center;gap:10px;justify-content:space-between;background:rgba(16,20,34,.9);border:1px solid rgba(255,210,63,.35);border-radius:14px;padding:10px 12px;min-height:58px}
.sz-clbar .sz-b{padding:10px 18px}.sz-cltag{font-weight:800;color:#3dff7a;font-size:13px}
.sz-clg{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px;max-height:min(60vh,560px);overflow:auto;padding:2px}
.sz-cli{background:linear-gradient(180deg,rgba(255,255,255,.09),rgba(255,255,255,.02));border:2px solid transparent;border-radius:14px;padding:6px 6px 8px;color:#fff;display:grid;gap:2px;text-align:center;transition:transform .1s}
.sz-cli:hover{transform:translateY(-2px);border-color:rgba(255,255,255,.25)}
.sz-cli img{width:100%;aspect-ratio:1;border-radius:10px;background:radial-gradient(circle at 50% 40%,rgba(255,255,255,.16),rgba(255,255,255,0) 70%)}
.sz-cli b{font-size:13px;line-height:1.2}.sz-cli i{font-style:normal;font-size:12px}
.sz-cli.tr{border-color:#7df9ff;background:rgba(125,249,255,.1)}.sz-cli.on{border-color:#ffd23f;background:rgba(255,210,63,.12)}
@media (max-width:720px){.sz-wrg{grid-template-columns:1fr}.sz-wrl{position:relative;padding:6px;gap:4px}.sz-pv{height:30vh}.sz-pvh{display:none}.sz-wrl .sz-b{padding:7px 14px;font-size:14px}.sz-clg{max-height:44vh}.sz-wr .sz-seg button{min-width:56px;padding:7px 4px;font-size:13px}}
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
.sz-snd{position:absolute;right:14px;top:14px;z-index:5;pointer-events:auto;background:rgba(10,12,20,.75);border:0;color:#fff;border-radius:10px;padding:6px 10px;font-size:14px;font-weight:800}
.sz-snd.off{background:#ff3d3d}
.sz-cmb{position:absolute;right:14px;top:52px;z-index:5;pointer-events:auto;background:rgba(10,12,20,.75);border:0;color:#fff;border-radius:10px;padding:6px 10px;font-size:14px;font-weight:800}.sz-cmb.off{opacity:.6}.sz-cmb.talk{box-shadow:0 0 0 2px #ffd23f,0 0 14px #ffd23f}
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
.sz-meter.met i{background:#ff2b2b}.sz-meter.met s{z-index:1;opacity:1}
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
.sz-touch{position:absolute;inset:0;pointer-events:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
.sz-joy{position:absolute;left:calc(18px*var(--s,1) + var(--sd,0px));bottom:calc(20px*var(--s,1) + var(--up,0px));width:calc(104px*var(--s,1));height:calc(104px*var(--s,1));border-radius:50%;background:radial-gradient(circle,rgba(20,34,66,.25) 40%,rgba(40,90,170,.35));border:2px solid rgba(150,200,255,.45);pointer-events:auto;touch-action:none}
.sz-joy i{position:absolute;left:30%;top:30%;width:40%;height:40%;border-radius:50%;background:radial-gradient(circle at 40% 30%,#fff,#9cc4ff 60%,#4f83d8);box-shadow:0 2px 8px rgba(0,0,0,.45);opacity:.85}
.sz-tb{position:absolute;right:0;bottom:0;width:0;height:0}
.sz-tb button,.sz-sys button{position:absolute;padding:0;border:0;border-radius:50%;color:#fff;pointer-events:auto;touch-action:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;--a:#7cc0ff;--m:#2465c8;--z:#0b1f4d;background:radial-gradient(circle at 50% 28%,var(--a),var(--m) 48%,var(--z) 100%);box-shadow:0 0 0 2px rgba(214,232,255,.85),0 0 0 4px rgba(24,58,120,.75),0 3px 10px rgba(0,0,0,.45);opacity:.94;transition:opacity .15s,filter .15s,transform .06s}
.sz-tb button:before{content:'';position:absolute;inset:-6px;border-radius:50%}
.sz-tb .c-or{--a:#ffc266;--m:#e0620f;--z:#5a1a00}.sz-tb .c-rd{--a:#ff8f7a;--m:#cf2525;--z:#4d0512}.sz-tb .c-gn{--a:#7df0d8;--m:#0f8f86;--z:#04363f}.sz-tb .c-go{--a:#fff0a0;--m:#dd9a00;--z:#5e3500}
.sz-tb svg{position:absolute;left:14%;top:7%;width:72%;height:72%;pointer-events:none;filter:drop-shadow(0 1px 1px rgba(0,0,0,.55))}
.sz-tb .big svg{left:13%;top:7%;width:74%;height:74%}
.sz-tb b{position:absolute;left:50%;bottom:-3px;transform:translateX(-50%);font:800 calc(9.5px*var(--s,1))/1 Inter,system-ui,sans-serif;white-space:nowrap;text-shadow:0 0 3px #000,0 1px 2px #000,0 0 5px #000;pointer-events:none}
.sz-tb .big b{font-size:calc(13px*var(--s,1));bottom:5px}
.sz-tb u{position:absolute;inset:0;border-radius:50%;background:conic-gradient(rgba(4,8,18,.78) var(--cd,0%),transparent 0);z-index:1;pointer-events:none}
.sz-tb em{position:absolute;inset:0;display:grid;place-items:center;font:900 calc(18px*var(--s,1)) Inter,system-ui,sans-serif;z-index:2;text-shadow:0 1px 4px #000;pointer-events:none}
.sz-tb button.dim{opacity:.42;filter:saturate(.45)}.sz-tb .c-go.dim{opacity:.85;filter:none}
.sz-tb button.used:after,.sz-tb .p.used:after{content:'✓';position:absolute;right:-3px;top:-3px;width:15px;height:15px;border-radius:50%;background:#ffd23f;color:#141414;font:900 10px/15px Inter,sans-serif;text-align:center}
.sz-tb button.off{opacity:0;pointer-events:none}
.sz-tb s{position:absolute;left:50%;top:50%;width:0;height:0;margin:-4px;border:4px solid transparent;border-bottom:6px solid #fff;border-top:0;filter:drop-shadow(0 0 2px #000);pointer-events:none}
.sz-tb s.u{top:-8px}.sz-tb s.l{left:-8px;transform:rotate(-90deg)}.sz-tb s.d{top:calc(100% + 9px);transform:rotate(180deg)}.sz-tb s.r{left:calc(100% + 8px);transform:rotate(90deg)}
.sz-tb .p{position:absolute;left:50%;top:50%;width:calc(38px*var(--s,1));height:calc(38px*var(--s,1));margin:calc(-19px*var(--s,1));border-radius:50%;background:radial-gradient(circle at 50% 28%,var(--a),var(--m) 48%,var(--z) 100%);box-shadow:0 0 0 2px #fff,0 3px 10px rgba(0,0,0,.5);opacity:0;transform:scale(.4);transition:none;pointer-events:none}
.sz-tb .on .p{opacity:1;transform:translate(calc(var(--px)*var(--s,1)),calc(var(--py)*var(--s,1)));transition:opacity .1s .12s,transform .12s .12s}
.sz-tb .p.u{--px:0px;--py:-56px}.sz-tb .p.l{--px:-60px;--py:0px}.sz-tb .p.d{--px:0px;--py:56px}.sz-tb .p.r{--px:58px;--py:0px}
.sz-tb .on .p.go,.sz-tb .p.go{opacity:1;transform:translate(calc(var(--px)*var(--s,1)),calc(var(--py)*var(--s,1))) scale(1.18);box-shadow:0 0 0 3px #ffd23f,0 0 16px 4px rgba(255,210,63,.9);transition:none}
.sz-tb button.on,.sz-tb button.show{z-index:5}.sz-tb.open button:not(.on):not(.show):not(.big):not(.off){opacity:.25}
.sz-tb.open .on s{opacity:0}
.sz-tb button.live{box-shadow:0 0 0 2px #fff,0 0 0 4px #ffb300,0 0 18px 5px #ffc93c}
.sz-tb button.on,.sz-tb button.dim.on{opacity:1;filter:brightness(1.25);box-shadow:0 0 0 3px #fff,0 0 16px 4px rgba(140,200,255,.85)}
.sz-joy.run{border-color:#ffc93c;box-shadow:0 0 14px 2px rgba(255,200,60,.7)}.sz-joy.run i{background:radial-gradient(circle at 40% 30%,#fff,#ffd98a 60%,#e88a00)}
.sz-sys button{width:36px;height:36px;top:12px;right:12px;border-radius:11px;background:rgba(10,14,26,.72);box-shadow:inset 0 0 0 1px rgba(255,255,255,.28);touch-action:manipulation}.sz-sys button:after{content:'';position:absolute;inset:-4px -2px}
.sz-sys button+button{right:54px}.sz-sys svg{width:20px;height:20px;display:block;margin:auto;pointer-events:none}
.sz-touch[data-mode="3pt"] .sz-joy,.sz-touch.lob .sz-tb,.sz-touch.lob .sz-sys,.sz-touch.nolb .sz-tb button>b{display:none}
.sz-touch.lob .sz-joy{display:block}
.sz.mob.cine .sz-touch{visibility:hidden}
.sz.mob .sz-snd,.sz.mob .sz-cmb{top:12px;width:36px;height:36px;padding:0;border-radius:11px;font-size:16px;overflow:hidden}.sz.mob .sz-snd{right:96px}.sz.mob .sz-cmb{right:138px}
.sz.mob .sz-me{bottom:auto;top:58px;left:14px;padding:5px 10px}.sz.mob .sz-ab{display:none}.sz.mob .sz-me b{font-size:13px}
.sz.mob .sz-lobby{bottom:auto;top:108px;width:min(420px,92vw);font-size:13px}
.sz.mob .sz-bug .c b{white-space:nowrap}.sz.mob.pt .sz-bug .c b{font-size:18px}
.sz.ph .sz-bug{top:8px;border-radius:9px}.sz.ph .sz-bug .t{gap:6px;padding:3px 9px;font-size:11.5px}.sz.ph .sz-bug .t em{font-size:19px;min-width:26px}.sz.ph .sz-bug .t i{width:4px;margin:-3px 0}.sz.ph .sz-bug .c{padding:2px 10px;min-width:62px}.sz.ph .sz-bug .c b{font-size:16px;line-height:1.15}.sz.ph .sz-bug .c small{font-size:10px;line-height:1.1}
.sz.ph .sz-pop{font-size:clamp(22px,3.6vw,30px);top:33%}.sz.ph .sz-note{top:56px;font-size:13px}
.sz.mob.pt .sz-sys button,.sz.mob.pt .sz-snd,.sz.mob.pt .sz-cmb{top:62px}.sz.mob.pt .sz-me{top:106px;left:8px}.sz.mob.pt .sz-note{top:158px}
.sz.tut .sz-note{top:176px;font-size:17px}.sz.tut.ph .sz-note{top:118px;font-size:13px}
.sz-lobby{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);background:rgba(8,10,18,.8);padding:10px 16px;border-radius:12px;font-weight:700;font-size:14px;text-align:center;pointer-events:auto}
.sz-x{position:absolute;left:14px;top:60px;pointer-events:auto}
@media (max-width:640px){.sz-help{display:none}.sz-bug .t span{display:none}.sz-me{bottom:auto;top:64px;left:8px;padding:4px}}
`;

function create(opt){
const view=opt.view,root=opt.hudRoot,mobile=!!opt.mobile||/iPad|iPhone|iPod|Android/.test(navigator.userAgent)||(/Mac/.test(navigator.platform||'')&&navigator.maxTouchPoints>1);/* iPad says it is a Mac */
const PHONE=mobile&&Math.min(screen.width||innerWidth,screen.height||innerHeight)<600;/* phone, not a tablet */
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
const renderer=new T.WebGLRenderer({antialias:!mobile||PHONE,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobile&&!PHONE?1.5:2));
renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
view.appendChild(renderer.domElement);renderer.domElement.style.cssText='width:100%;height:100%;display:block;outline:none';renderer.domElement.tabIndex=0;
const scene=new T.Scene();scene.background=new T.Color(lin('#07080d'));scene.fog=new T.Fog(lin('#07080d'),40,90);
const camera=new T.PerspectiveCamera(42,1,.1,200);camera.position.set(0,10,20);
let fitW=0,fitH=0;
function fitView(){const w=view.clientWidth,h=view.clientHeight;if(w&&h&&(w!==fitW||h!==fitH))resize();}/* phones report the new size late after turning: check every frame, or the picture stays stretched */
function resize(){const w=view.clientWidth||innerWidth,h=view.clientHeight||innerHeight;fitW=w;fitH=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
resize();addEventListener('resize',resize);

const mats={};
function mat(c,o){const k=c+JSON.stringify(o||{});if(!mats[k])mats[k]=new T.MeshStandardMaterial(Object.assign({color:lin(c),roughness:.7,metalness:0},o||{}));return mats[k];}
function cvs(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function ctex(c){const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;}

/* ---------- arena ---------- */
const hemi=new T.HemisphereLight(lin('#cfe0ff'),lin('#3a2a1c'),.75);scene.add(hemi);
const sun=new T.DirectionalLight(lin('#fff4e0'),1.1);sun.position.set(6,20,9);scene.add(sun);
const fill=new T.DirectionalLight(lin('#bcd0ff'),.45);fill.position.set(-8,14,-12);scene.add(fill);
const amb=new T.AmbientLight(lin('#ffffff'),.18);scene.add(amb);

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
const crowdC=(()=>{const g=new T.Group(),seats=[];
  const step=mat('#262a3a',{roughness:.9}),step2=mat('#1d2030',{roughness:.9});
  function bank(cx,cz,len,rot,rows){const b=new T.Group();b.position.set(cx,0,cz);b.rotation.y=rot;g.add(b);
    for(let i=0;i<rows;i++){const m=new T.Mesh(new T.BoxGeometry(len,.55,1.05),i%2?step:step2);m.position.set(0,.28+i*.55,i*1.05);b.add(m);
      for(let x=-len/2+.4;x<len/2-.3;x+=.62)if(Math.random()<.88)seats.push({b,x:x+rnd(-.08,.08),y:.55+i*.55,z:i*1.05-.1});}
    return b;}
  bank(0,-10.6,36,Math.PI,9);bank(0,10.6,36,0,9);bank(-18.4,0,19,-Math.PI/2,9);bank(18.4,0,19,Math.PI/2,9);
  /* boards round the court */
  const ad=cvs(1024,64),ag=ad.getContext('2d');const adg=ag.createLinearGradient(0,0,1024,0);adg.addColorStop(0,'#ff7a1a');adg.addColorStop(.5,'#ffd23f');adg.addColorStop(1,'#2f7bff');ag.fillStyle='#0b0d16';ag.fillRect(0,0,1024,64);ag.fillStyle=adg;ag.font='900 40px Inter,Arial';ag.textBaseline='middle';
  {const tx=GAME+'   ·   NEXUS   ·   ',tw=ag.measureText(tx).width;for(let x=0;x<1024;x+=tw)ag.fillText(tx,x,34);}const at=ctex(ad);at.wrapS=T.RepeatWrapping;at.repeat.x=3;
  const am=new T.MeshBasicMaterial({map:at});for(const[x,z,l,r]of[[0,-9.4,34,0],[0,9.4,34,Math.PI],[-16.8,-7.75,2.5,Math.PI/2],[16.8,-7.75,2.5,-Math.PI/2],[-16.8,2.55,12.9,Math.PI/2],[16.8,2.55,12.9,-Math.PI/2]]){const m=new T.Mesh(new T.PlaneGeometry(l,.8),am);m.position.set(x,.4,z);m.rotation.y=r;g.add(m);}
  const geo=new T.BoxGeometry(.42,.62,.3);geo.translate(0,.31,0);
  const im=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),seats.length);const tmp=new T.Object3D(),col=new T.Color();
  const pal=['#ffd23f','#2f7bff','#ff5a5a','#ffffff','#3dff7a','#ff9ad5','#8a5cff','#ff7a1a','#20242f','#d8d8d8'];
  g.updateMatrixWorld(true);const v=new T.Vector3();
  seats.forEach((s,i)=>{v.set(s.x,s.y,s.z);s.b.localToWorld(v);s.w=v.clone();s.ph=Math.random()*6;tmp.position.copy(v);tmp.rotation.y=s.b.rotation.y;tmp.updateMatrix();im.setMatrixAt(i,tmp.matrix);im.setColorAt(i,col.set(lin(pick(pal))));});
  g.add(im);scene.add(g);let hype=0;
  function tick(dt,t){if(hype<=0)return;hype-=dt;const k=Math.min(1,hype);seats.forEach((s,i)=>{tmp.position.set(s.w.x,s.w.y+Math.max(0,Math.sin(t*14+s.ph))*.22*k,s.w.z);tmp.rotation.y=s.b.rotation.y;tmp.updateMatrix();im.setMatrixAt(i,tmp.matrix);});im.instanceMatrix.needsUpdate=true;}
  return{g,tick,cheer(s){hype=Math.max(hype,s||2.5);}};})();

/* ceiling lights and scoreboard */
const CLSL=[];for(let x=-12;x<=12;x+=6)for(const z of[-5,5]){const m=new T.Mesh(new T.BoxGeometry(2.2,.2,.8),new T.MeshBasicMaterial({color:lin('#fffbe8')}));m.position.set(x,15,z);scene.add(m);CLSL.push(m);}
const jumbo=(()=>{const c=cvs(512,256),g=c.getContext('2d'),t=ctex(c);const m=new T.MeshBasicMaterial({map:t});const side=new T.MeshStandardMaterial({color:lin('#111'),roughness:.4,metalness:.6});
  const box=new T.Mesh(new T.BoxGeometry(5.2,2.6,5.2),[m,m,side,side,m,m]);box.position.set(0,11.6,0);scene.add(box);
  let last='';function draw(a,b,clk,na,nb){const k=a+'|'+b+'|'+clk+'|'+na+'|'+nb;if(k===last)return;last=k;
    g.fillStyle='#05060a';g.fillRect(0,0,512,256);g.strokeStyle='#ffd23f';g.lineWidth=6;g.strokeRect(4,4,504,248);
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffd23f';g.font='900 34px Inter,Arial';g.fillText(clk,256,46);
    g.font='800 24px Inter,Arial';g.fillStyle='#fff';g.fillText(String(na).slice(0,12),128,104);g.fillText(String(nb).slice(0,12),384,104);
    g.font='900 96px Inter,Arial';g.fillStyle='#ffd23f';g.fillText(a,128,182);g.fillStyle='#5aa0ff';g.fillText(b,384,182);t.needsUpdate=true;}
  draw(0,0,'6:00',GAME,'');return{draw,box,tex:t};})();

/* hoops */
const hoops=[];
/* real net and shot endings (17 Dec 2026). The net is a tiny cloth: 12 strings x 6 knots, pinned to the rim, kept in shape by soft springs.
   The ball pushes the knots aside, and when it drops out of the bottom the net whips up (higher on a clean swish).
   Shots end in a swish, off the glass, rattling on the rim 1-3 times, rolling round the rim, or an airball (shotPlan). */
const NNS=12,NNR=6;
function netBuild(){const n=NNS*(NNR+1),R=new Float32Array(n*3);
  for(let j=0;j<=NNR;j++)for(let i=0;i<NNS;i++){const o=(j%2)*.5,a=(i+o)/NNS*Math.PI*2,u=j/NNR,r=RIMR-.098*Math.pow(u,.8),k=(j*NNS+i)*3;R[k]=Math.cos(a)*r;R[k+1]=-.46*u;R[k+2]=Math.sin(a)*r;}
  const lk=[];for(let j=0;j<NNR;j++)for(let i=0;i<NNS;i++){const a=j*NNS+i,o=j%2;lk.push(a,(j+1)*NNS+(o?(i+1)%NNS:i),a,(j+1)*NNS+(o?i:(i+NNS-1)%NNS));}
  const ln=new Float32Array(lk.length/2);for(let m=0;m<ln.length;m++){const a=lk[m*2]*3,b=lk[m*2+1]*3;ln[m]=Math.hypot(R[a]-R[b],R[a+1]-R[b+1],R[a+2]-R[b+2]);}
  return{n,R,P:Float32Array.from(R),V:new Float32Array(n*3),O:new Float32Array(n*3),lk,ln};}
function netDraw(h){const t=h.nt,a=h.net.geometry.attributes.position,A=a.array,P=t.P,lk=t.lk;for(let m=0;m<lk.length;m++){const k=lk[m]*3;A[m*3]=P[k];A[m*3+1]=P[k+1];A[m*3+2]=P[k+2];}a.needsUpdate=true;}
function netKick(h,k){if(!h)return;const t=h.nt,V=t.V,tw=(Math.random()-.5)*k*.5;h.wake=3;
  for(let q=NNS;q<t.n;q++){const u=Math.floor(q/NNS)/NNR,i=q*3,x=t.R[i],z=t.R[i+2],r=Math.hypot(x,z)||1;V[i+1]-=k*.45*u;V[i]+=-z/r*tw*u;V[i+2]+=x/r*tw*u;}}
function netFlip(h,F){const t=h.nt,V=t.V,tw=(Math.random()-.5)*F*.35;h.wake=4;
  for(let q=NNS;q<t.n;q++){const u=Math.floor(q/NNS)/NNR,i=q*3,x=t.R[i],z=t.R[i+2],r=Math.hypot(x,z)||1,up=F*Math.pow(u,1.25)*(.85+Math.random()*.3);
    V[i+1]+=up;V[i]+=x/r*F*.28*u-z/r*tw*u;V[i+2]+=z/r*F*.28*u+x/r*tw*u;}}
function netSim(h,dt){const t=h.nt,P=t.P,V=t.V,O=t.O,R=t.R,lk=t.lk,ln=t.ln,n=t.n;
  /* ball in the net's own frame (the rim can bend a little; that tilt is ignored here) */
  const bx=B.x-h.x,by=B.y-(h.net.position.y+h.g.position.y),bz=B.z,bh=Math.hypot(bx,bz);
  if(bh<.7&&by<.45&&by>-1)h.wake=Math.max(h.wake,1.2);
  /* the ball fell out of the bottom: whip the net up, harder when it touched nothing */
  if(bh<RIMR-.02&&by<0&&by>-.38)h.inn=Math.max(h.inn,Math.min(9,-B.vy||2));
  else if(h.inn&&by<=-.38&&bh<RIMR+.08){const clean=performance.now()-h.lastHit>700;netFlip(h,(clean?3.4:2.2)+clamp(h.inn-2.4,0,3)*.45);h.inn=0;}
  else if(by>.05||bh>RIMR+.1)h.inn=0;
  if(h.wake<=0)return;h.wake-=dt;
  const SUB=3,st=Math.min(dt,.05)/SUB,rr=BR+.018,dmp=Math.exp(-st*3.2);
  for(let s=0;s<SUB;s++){
    for(let q=NNS;q<n;q++){const i=q*3;for(let c=0;c<3;c++){O[i+c]=P[i+c];V[i+c]=(V[i+c]+(R[i+c]-P[i+c])*85*st)*dmp;}if(P[i+1]>R[i+1])V[i+1]-=8*st;P[i]+=V[i]*st;P[i+1]+=V[i+1]*st;P[i+2]+=V[i+2]*st;}
    for(let it=0;it<3;it++)for(let m=0;m<ln.length;m++){const a=lk[m*2],b=lk[m*2+1],ia=a*3,ib=b*3,dx=P[ib]-P[ia],dy=P[ib+1]-P[ia+1],dz=P[ib+2]-P[ia+2],d=Math.hypot(dx,dy,dz),L0=ln[m];
      if(d<=L0||d<1e-6)continue;const e=(d-L0)/d,wa=a<NNS?0:.5,wb=a<NNS?1:.5;P[ia]+=dx*e*wa;P[ia+1]+=dy*e*wa;P[ia+2]+=dz*e*wa;P[ib]-=dx*e*wb;P[ib+1]-=dy*e*wb;P[ib+2]-=dz*e*wb;}
    for(let q=NNS;q<n;q++){const i=q*3,dx=P[i]-bx,dy=P[i+1]-by,dz=P[i+2]-bz,d=Math.hypot(dx,dy,dz);if(d<rr&&d>1e-5){const k=rr/d;P[i]=bx+dx*k;P[i+1]=by+dy*k;P[i+2]=bz+dz*k;}}
    for(let q=NNS;q<n;q++){const i=q*3;for(let c=0;c<3;c++)V[i+c]=(P[i+c]-O[i+c])/st;}}
  netDraw(h);}
/* a contact during a scripted shot: sound, rim wobble, glass shake (host and guests) */
function hitFx(ev,x){const h=hoopOf(x);if(!h||!ev)return;h.lastHit=performance.now();h.wake=Math.max(h.wake,2);
  if(ev==='rim'){SFX.rim();h.rbv+=.25+Math.random()*.25;netKick(h,.35);}
  else if(ev==='roll'){SFX.roll();h.rbv+=.04;}
  else if(ev==='board'){SFX.board();h.shake=Math.max(h.shake||0,.22);}}
/* where the ball goes after it reaches the hoop. Returns the first target and the hops after it (each hop starts with a contact) */
function shotPlan(p,type,made,d,q,cont,green,human){const rx=rimX(p.team),sg=Math.sign(rx),a0=Math.atan2(p.z,p.x-rx),TOP=RIMY+BR+.012,seq=[];
  const spot=(a,r)=>[rx+Math.cos(a)*r,TOP,Math.sin(a)*r];
  const hop=(pt,arc,ev,dur)=>{arc=Math.max(.012,arc);return{tx:pt[0],ty:pt[1],tz:pt[2],arc,dur:dur||clamp(Math.sqrt(8*arc/9.8),.09,.6),ev};};
  /* keep a point clear of the glass behind the rim */
  const safe=a=>{let k=0;const sd=Math.sin(a)>=0?1:-1;while(sg*Math.cos(a)>.35&&k++<12)a+=sd*.18;return a;};
  const center=[rx-Math.cos(a0)*.02,RIMY,-Math.sin(a0)*.02];
  const rattle=(nb,last)=>{let a=a0+rnd(-.45,.45),h=rnd(.16,.42),fr=true,first=spot(a,RIMR+.025);
    for(let b=1;b<nb;b++){fr=!fr;a=safe(fr?a0+rnd(-.6,.6):a0+Math.PI+rnd(-.7,.7));seq.push(hop(spot(a,RIMR-.015),h,'rim'));h*=rnd(.38,.6);}
    return{first,a,h};};
  const out=(a,h)=>{a=safe(a+rnd(-.35,.35));const r=RIMR+BR+rnd(.1,.32);seq.push(hop([rx+Math.cos(a)*r,RIMY+rnd(-.08,.06),Math.sin(a)*r],Math.max(.08,h*rnd(.7,1.2)),'rim'));};
  const roll=(a,dir,span)=>{const nst=Math.max(3,Math.ceil(span/.45));for(let k=1;k<=nst;k++)seq.push(hop(spot(safe(a+dir*span*k/nst),RIMR-.008),.012,k===1?'rim':'roll',.075+.09*k/nst));return a+dir*span;};
  if(made){
    const sw=type==='l'?.45:green?.72:.4+.28*(q||0);
    if(Math.random()<sw)return{t:center,seq,k:'swish'};
    if(Math.random()<.3){/* rolls round the rim and drops in */const a=a0+rnd(-.5,.5);roll(a,Math.random()<.5?1:-1,rnd(1.3,3.6));seq.push(hop(center,.03,'roll',.2));return{t:spot(a,RIMR+.01),seq,k:'roll'};}
    const R=rattle(1+(Math.random()*2.6|0));seq.push(hop(center,Math.max(.04,R.h*.8),'rim'));return{t:R.first,seq,k:'rattle'};}
  /* misses */
  const air=type==='j'?clamp(.04+Math.max(0,d-6.4)*.08+(human?(1-(q||0))*.08:.04)+cont*.35,.02,.35):0;
  if(Math.random()<air){const s2=Math.random()<.5,lat=(Math.random()<.5?1:-1);
    if(s2){/* short */const r=RIMR+BR+rnd(.18,.5);return{t:[rx+Math.cos(a0)*r,RIMY-rnd(.12,.35),Math.sin(a0)*r+rnd(-.2,.2)],seq,k:'air'};}
    let ax=a0+lat*Math.PI/2;if(sg*Math.cos(ax)>0)ax=a0-lat*Math.PI/2;return{t:[rx+Math.cos(a0)*.05+Math.cos(ax)*rnd(.5,.75),RIMY-rnd(.1,.3),Math.sin(ax)*rnd(.5,.75)],seq,k:'air'};}
  const r=Math.random();
  if(r<(d<4.5?.32:.2)){/* off the glass, onto the rim, out */const tz=(Math.abs(p.z)>.15?Math.sign(p.z):1)*rnd(0,.4);
    const a=safe(a0+Math.PI+rnd(-.5,.5));seq.push(hop(spot(a,RIMR-.01),rnd(.04,.12),'board'));if(Math.random()<.5){const a2=a0+rnd(-.4,.4);seq.push(hop(spot(a2,RIMR-.01),rnd(.1,.22),'rim'));out(a2,.15);}else out(a,.18);
    return{t:[sg*(BBX-BR-.012),RIMY+rnd(.2,.55),tz],seq,k:'board'};}
  if(r<.32){/* rolls round and falls out */const a=a0+rnd(-.5,.5),e=roll(a,Math.random()<.5?1:-1,rnd(1,3.2));const o=safe(e);const rr2=RIMR+BR+rnd(.06,.16);seq.push(hop([rx+Math.cos(o)*rr2,RIMY-.02,Math.sin(o)*rr2],.03,'roll',.16));return{t:spot(a,RIMR+.01),seq,k:'roll'};}
  /* clank: 1 to 3 bounces on the rim, then out */
  const R=rattle(1+(Math.random()<.45?0:Math.random()*2.4|0));out(R.a,R.h);return{t:R.first,seq,k:'rim'};}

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
  /* net: a small cloth of knots and strings (netBuild/netSim), pushed by the ball and whipped up by a clean make */
  const NT=netBuild(),ng=new T.BufferGeometry(),npa=new T.BufferAttribute(new Float32Array(NT.lk.length*3),3);npa.setUsage(T.DynamicDrawUsage);ng.setAttribute('position',npa);
  const net=new T.LineSegments(ng,new T.LineBasicMaterial({color:lin('#f4f4f4'),transparent:true,opacity:.9}));net.frustumCulled=false;net.position.set(s*RIMX,RIMY-.01,0);g.add(net);
  /* red buzzer lights round the backboard, lit when the game clock runs out */
  const led=new T.Group(),lm=new T.MeshBasicMaterial({color:lin('#ff1a1a')}),lb=(w,h,y,z)=>{const m=new T.Mesh(new T.BoxGeometry(.035,h,w),lm);m.position.set(s*(BBX-.02),y,z);led.add(m);};
  lb(1.86,.08,2.92,0);lb(1.86,.08,3.93,0);lb(.08,1.09,3.425,-.93);lb(.08,1.09,3.425,.93);led.visible=false;g.add(led);
  hoops.push({s,x:s*RIMX,net,g,glass,led,rim,cls:[base,pole,arm],shake:0,broken:0,rb:0,rbv:0,hold:0,nt:NT,wake:1,inn:0,lastHit:0});netDraw(hoops[hoops.length-1]);}
buildHoop(1);buildHoop(-1);
/* ===== PRO ARENA (17 Dec 2026): warm gold lights, seating bowl with fans holding signs, glossy maple floor, padded stanchions,
   shot clocks, centre-hung video board, LED ribbon and courtside boards, player tunnels. SAVE.arena: 0 = classic court, else pro ===== */
let ARENA_PRO=true;const TUNZ=-5.2;
const CLSO=[court,outer,crowdC.g,jumbo.box,...CLSL];
const BOB={uT:{value:0},uH:{value:0}};
function bobify(m,amp,idle){m.onBeforeCompile=s=>{s.uniforms.uT=BOB.uT;s.uniforms.uH=BOB.uH;
  s.vertexShader='attribute float aPh;\nuniform float uT;\nuniform float uH;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=uH*max(0.,sin(uT*13.+aPh))*'+amp.toFixed(3)+'+sin(uT*1.6+aPh)*'+idle.toFixed(3)+';');};
  m.customProgramCacheKey=()=>'bob'+amp+'_'+idle;return m;}
const PRO=(()=>{const g=new T.Group();g.visible=false;scene.add(g);const lowQ=mobile;
  const BX=19.2,BZ=10.2,BR0=2.5,D=.9,RISE=.36,NL=14;
  /* --- geometry helpers: quads with vertex colours, merged into one mesh --- */
  function GBu(){const P=[],N=[],C=[];const c=new T.Color();
    return{quad(a,b,cc,d,col){c.copy(lin(col));const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
        for(const v of[a,b,cc,a,cc,d]){P.push(v[0],v[1],v[2]);N.push(nx,ny,nz);C.push(c.r,c.g,c.b);}},
      mesh(m){const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(P,3));ge.setAttribute('normal',new T.Float32BufferAttribute(N,3));ge.setAttribute('color',new T.Float32BufferAttribute(C,3));const me=new T.Mesh(ge,m);g.add(me);return me;}};}
  /* rounded rectangle loop: pieces (straights and quarter arcs), sampled about every sp metres */
  function loop(o,sp){const ax=BX+o,az=BZ+o,r=BR0+o,sx=ax-r,sz=az-r,pcs=[
      {l:2*sz,f:u=>[ax,-sz+2*sz*u,1,0],end:1},{l:Math.PI*r/2,f:u=>{const a=u*Math.PI/2;return[sx+Math.cos(a)*r,sz+Math.sin(a)*r,Math.cos(a),Math.sin(a)];}},
      {l:2*sx,f:u=>[sx-2*sx*u,az,0,1]},{l:Math.PI*r/2,f:u=>{const a=Math.PI/2+u*Math.PI/2;return[-sx+Math.cos(a)*r,sz+Math.sin(a)*r,Math.cos(a),Math.sin(a)];}},
      {l:2*sz,f:u=>[-ax,sz-2*sz*u,-1,0],end:1},{l:Math.PI*r/2,f:u=>{const a=Math.PI+u*Math.PI/2;return[-sx+Math.cos(a)*r,-sz+Math.sin(a)*r,Math.cos(a),Math.sin(a)];}},
      {l:2*sx,f:u=>[-sx+2*sx*u,-az,0,-1]},{l:Math.PI*r/2,f:u=>{const a=1.5*Math.PI+u*Math.PI/2;return[sx+Math.cos(a)*r,-sz+Math.sin(a)*r,Math.cos(a),Math.sin(a)];}}];
    const segs=[];let s0=0;for(const p of pcs){const n=Math.max(1,Math.round(p.l/sp));for(let i=0;i<n;i++){const a=p.f(i/n),b=p.f((i+1)/n);segs.push({a,b,end:!!p.end,s:s0+p.l*i/n,l:p.l/n});}s0+=p.l;}
    segs.per=s0;return segs;}
  const inTun=(x,z,pad)=>Math.abs(x)>BX-.3&&Math.abs(z-TUNZ)<1.3+(pad||0);
  const AIS=[];for(let k=0;k<16;k++)AIS.push(k/16*Math.PI*2+.2);
  const isAisle=(x,z)=>{const th=Math.atan2(z,x),w=.5/Math.hypot(x,z);if(Math.abs(x)>BX-1&&Math.abs(z-TUNZ)<3)return false;return AIS.some(a=>Math.abs(angD(th,a))<w);};
  const people=[],empty=[];
  /* --- lower bowl --- */
  const bu=GBu();
  for(let i=0;i<NL;i++){const o=i*D,y=.45+i*RISE,y0=i?.45+(i-1)*RISE:0,segs=loop(o,lowQ?.8:.56),gapRow=y<3.05;
    for(const sg of segs){const a=sg.a,b=sg.b;let parts=[[0,1]];
      if(gapRow&&sg.end&&Math.sign(a[0])===Math.sign(b[0])){const z0=a[1],z1=b[1],t0=(TUNZ-1.3-z0)/(z1-z0),t1=(TUNZ+1.3-z0)/(z1-z0),lo=Math.min(t0,t1),hi=Math.max(t0,t1);
        if(hi>0&&lo<1)parts=[[0,clamp(lo,0,1)],[clamp(hi,0,1),1]].filter(p=>p[1]-p[0]>1e-3);}
      for(const[u0,u1]of parts){const pa=[lerp(a[0],b[0],u0),lerp(a[1],b[1],u0),lerp(a[2],b[2],u0),lerp(a[3],b[3],u0)],pb=[lerp(a[0],b[0],u1),lerp(a[1],b[1],u1),lerp(a[2],b[2],u1),lerp(a[3],b[3],u1)];
        const mx=(pa[0]+pb[0])/2,mz=(pa[1]+pb[1])/2,ais=isAisle(mx,mz);
        bu.quad([pa[0],y0,pa[1]],[pb[0],y0,pb[1]],[pb[0],y,pb[1]],[pa[0],y,pa[1]],ais?'#3a3d48':i%2?'#1b1d26':'#20222c');
        bu.quad([pa[0],y,pa[1]],[pb[0],y,pb[1]],[pb[0]+pb[2]*D,y,pb[1]+pb[3]*D],[pa[0]+pa[2]*D,y,pa[1]+pa[3]*D],ais?'#2c2f39':'#14161d');}
      const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2;if(isAisle(mx,mz)||(gapRow&&inTun(mx,mz,.35)))continue;
      const nx=(a[2]+b[2])/2,nz=(a[3]+b[3])/2;people.push({x:mx+nx*.42,y,z:mz+nz*.42,ry:Math.atan2(-nx,-nz),far:false});}}
  /* courtside chairs (near side) and the table crew (far side) */
  for(let x=-13;x<=13;x+=.68){if(Math.abs(x)<.4)continue;people.push({x,y:0,z:9.55,ry:Math.PI,cs:1});}
  for(let x=-3.4;x<=3.4;x+=.85)people.push({x,y:0,z:-9.75,ry:0,cs:1});
  /* --- suites band and LED ribbon on the fascia between the bowls, then the upper bowl --- */
  const OU=NL*D+.6,UY=.45+NL*RISE;
  function wall(o,y0,y1,mt,tile,inward){const segs=loop(o,1.2),P=[],U=[],Nn=[];for(const sg of segs){const a=sg.a,b=sg.b,u0=sg.s/tile,u1=(sg.s+sg.l)/tile;
      const v=[[a[0],y0,a[1],u0,0],[b[0],y0,b[1],u1,0],[b[0],y1,b[1],u1,1],[a[0],y0,a[1],u0,0],[b[0],y1,b[1],u1,1],[a[0],y1,a[1],u0,1]];
      for(const q of v){P.push(q[0],q[1],q[2]);U.push(q[3],q[4]);Nn.push(-a[2],0,-a[3]);}}
    const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(P,3));ge.setAttribute('uv',new T.Float32BufferAttribute(U,2));ge.setAttribute('normal',new T.Float32BufferAttribute(Nn,3));
    const m=new T.Mesh(ge,mt);m.material.side=T.DoubleSide;g.add(m);return m;}
  /* ribbon text texture */
  function ledTex(w,h,draw){const c=cvs(w,h),x=c.getContext('2d');draw(x,w,h);const t=ctex(c);t.wrapS=T.RepeatWrapping;return t;}
  const ribT=ledTex(2048,64,(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#0a2a8a');gr.addColorStop(.5,'#1450ff');gr.addColorStop(1,'#0a2a8a');x.fillStyle=gr;x.fillRect(0,0,w,h);
    x.font='900 40px Inter,Arial';x.textBaseline='middle';const items=[GAME,'NEXUS ARENA',L('CỐ LÊN!','LET\'S GO!'),'NEXUS'];let px=20,i=0;while(px<w){const tx=items[i++%items.length];x.fillStyle='#fff';x.fillText(tx,px,h/2+2);px+=x.measureText(tx).width+30;x.fillStyle='#ffd23f';x.beginPath();x.arc(px-15,h/2,6,0,7);x.fill();px+=20;}});
  const suiteT=ledTex(512,128,(x,w,h)=>{x.fillStyle='#07080c';x.fillRect(0,0,w,h);for(let i=0;i<8;i++){const gr=x.createLinearGradient(0,20,0,108);gr.addColorStop(0,'#5a4126');gr.addColorStop(1,'#1d140b');x.fillStyle=gr;x.fillRect(i*64+4,18,56,86);x.fillStyle='rgba(255,214,150,.55)';x.fillRect(i*64+4,18,56,6);}});
  wall(OU-.6,UY-.05,UY+2.1,new T.MeshBasicMaterial({map:suiteT}),6,1);
  const ribbon=wall(OU-.62,UY+2.1,UY+2.95,new T.MeshBasicMaterial({map:ribT}),32,1);
  wall(OU-.6,UY+2.95,UY+3.15,new T.MeshLambertMaterial({color:lin('#0b0c10')}),8,1);
  const ub=GBu(),NU=lowQ?7:10,UO=OU-.6,URISE=.5;
  for(let i=0;i<NU;i++){const o=UO+i*.85,y=UY+3.15+i*URISE,y0=i?UY+3.15+(i-1)*URISE:UY+3.15;const segs=loop(o,lowQ?1.2:.78);
    for(const sg of segs){const a=sg.a,b=sg.b,ais=isAisle((a[0]+b[0])/2,(a[1]+b[1])/2);
      ub.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y,b[1]],[a[0],y,a[1]],ais?'#2e313a':'#1a1c24');
      ub.quad([a[0],y,a[1]],[b[0],y,b[1]],[b[0]+b[2]*.85,y,b[1]+b[3]*.85],[a[0]+a[2]*.85,y,a[1]+a[3]*.85],ais?'#25272f':'#121319');
      if(!ais&&Math.random()<.9){const nx=(a[2]+b[2])/2,nz=(a[3]+b[3])/2;people.push({x:(a[0]+b[0])/2+nx*.4,y,z:(a[1]+b[1])/2+nz*.4,ry:Math.atan2(-nx,-nz),far:true});}}}
  const bowlM=new T.MeshLambertMaterial({vertexColors:true});bu.mesh(bowlM);ub.mesh(bowlM);
  const topY=UY+3.15+NU*URISE;wall(UO+NU*.85,topY-.2,topY+7,new T.MeshLambertMaterial({color:lin('#090a0f')}),8,1);
  /* --- player tunnels in both end stands (team 0 at -x, team 1 at +x) --- */
  const tunM=new T.MeshLambertMaterial({color:lin('#11131b')}),capM=new T.MeshStandardMaterial({color:lin('#0b0d16'),roughness:.5,metalness:.3});
  for(const X of[-1,1]){const tg=new T.Group();g.add(tg);const x0=BX-.6,x1=BX+8*D+1.6,len=x1-x0,cx=X*(x0+len/2);
    for(const sz of[-1,1]){const w=new T.Mesh(new T.BoxGeometry(len,3.1,.2),tunM);w.position.set(cx,1.55,TUNZ+sz*1.4);tg.add(w);}
    const roof=new T.Mesh(new T.BoxGeometry(len,.45,3.0),capM);roof.position.set(cx,3.08,TUNZ);tg.add(roof);
    const back=new T.Mesh(new T.PlaneGeometry(2.8,3),new T.MeshBasicMaterial({color:lin('#4a3620')}));back.position.set(X*x1,1.5,TUNZ);back.rotation.y=X>0?-Math.PI/2:Math.PI/2;tg.add(back);
    const strip=new T.Mesh(new T.BoxGeometry(len,.04,.25),new T.MeshBasicMaterial({color:lin('#ffe2b0')}));strip.position.set(cx,2.84,TUNZ);tg.add(strip);
    const col=X<0?COLS[0][0]:COLS[1][0];const hc=cvs(512,64),hx=hc.getContext('2d');hx.fillStyle='#05060a';hx.fillRect(0,0,512,64);hx.fillStyle=col;hx.fillRect(0,0,512,6);hx.fillRect(0,58,512,6);hx.font='900 34px Inter,Arial';hx.textAlign='center';hx.textBaseline='middle';hx.fillText('NEXUS · '+GAME,256,34);
    const head=new T.Mesh(new T.PlaneGeometry(3,.42),new T.MeshBasicMaterial({map:ctex(hc)}));head.position.set(X*(x0-.01),3.08,TUNZ);head.rotation.y=X>0?-Math.PI/2:Math.PI/2;tg.add(head);
    const lm2=new T.MeshBasicMaterial({color:lin(col)});for(const sz of[-1,1]){const e=new T.Mesh(new T.BoxGeometry(.08,2.85,.08),lm2);e.position.set(X*(x0-.02),1.42,TUNZ+sz*1.32);tg.add(e);const ws=new T.Mesh(new T.BoxGeometry(len,.05,.04),new T.MeshBasicMaterial({color:lin('#ffcf8a')}));ws.position.set(cx,1.1,TUNZ+sz*1.28);tg.add(ws);}
    const tl=new T.PointLight(lin('#ffcf8a'),.9,9,2);tl.position.set(X*(x0+2.5),2.3,TUNZ);tg.add(tl);
    const fl=new T.Mesh(new T.PlaneGeometry(len,2.8),mat('#0d0e14',{roughness:.6}));fl.rotation.x=-Math.PI/2;fl.position.set(cx,.005,TUNZ);tg.add(fl);}
  /* --- floor: glossy maple, navy apron with an original triangle pattern --- */
  const W=36,H=22;
  function floorTex(){const P=lowQ?40:56,c=cvs(W*P,H*P),x=c.getContext('2d');const X=v=>(v+W/2)*P,Z=v=>(v+H/2)*P;
    x.fillStyle='#0f1a35';x.fillRect(0,0,c.width,c.height);let sd=17;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
    for(let i=0;i<420;i++){const px=r()*W-W/2,pz=r()*H-H/2;if(Math.abs(px)<14.3&&Math.abs(pz)<7.8)continue;const s=.35+r()*1.1,a=r()*7;
      x.fillStyle=r()<.55?`rgba(150,26,44,${.3+r()*.35})`:r()<.6?`rgba(40,80,190,${.25+r()*.3})`:'rgba(255,255,255,.05)';x.beginPath();for(let k=0;k<3;k++){const an=a+k*2.094;x.lineTo(X(px+Math.cos(an)*s),Z(pz+Math.sin(an)*s));}x.fill();}
    /* planks run along X */
    x.fillStyle='rgb(196,136,80)';x.fillRect(X(-14),Z(-7.5),28*P,15*P);
    for(let z=-7.5;z<7.5;z+=.075){let xx=-14;while(xx<14){const len=.8+r()*2.4,l=r();const R=214+l*24|0,Gg=152+l*30|0,Bb=88+l*26|0;x.fillStyle=`rgb(${R},${Gg},${Bb})`;const w=Math.min(len,14-xx);x.fillRect(X(xx),Z(z),w*P-.6,.075*P-.35);
      if(r()<.5){x.fillStyle='rgba(120,70,30,.12)';x.fillRect(X(xx+r()*w*.5),Z(z)+1,w*P*.4,1);}xx+=len;}}
    const sh=x.createRadialGradient(X(0),Z(0),P,X(0),Z(0),16*P);sh.addColorStop(0,'rgba(255,236,200,.10)');sh.addColorStop(1,'rgba(40,20,0,.16)');x.fillStyle=sh;x.fillRect(X(-14),Z(-7.5),28*P,15*P);
    /* painted keys and centre circle */
    for(const s of[1,-1]){x.fillStyle='rgba(18,44,110,.92)';x.fillRect(s>0?X(14-5.8):X(-14),Z(-2.45),5.8*P,4.9*P);}
    x.fillStyle='rgba(18,44,110,.92)';x.beginPath();x.arc(X(0),Z(0),1.8*P,0,7);x.fill();
    x.strokeStyle='#ffffff';x.lineWidth=.05*P;x.strokeRect(X(-14),Z(-7.5),28*P,15*P);x.beginPath();x.moveTo(X(0),Z(-7.5));x.lineTo(X(0),Z(7.5));x.stroke();
    x.beginPath();x.arc(X(0),Z(0),1.8*P,0,7);x.stroke();x.beginPath();x.arc(X(0),Z(0),.6*P,0,7);x.stroke();
    for(const s of[1,-1]){const rx=X(s*RIMX);x.strokeRect(s>0?X(14-5.8):X(-14),Z(-2.45),5.8*P,4.9*P);
      x.beginPath();x.arc(X(s*(14-5.8)),Z(0),1.8*P,s>0?Math.PI/2:-Math.PI/2,s>0?Math.PI*1.5:Math.PI/2);x.stroke();
      x.setLineDash([.3*P,.25*P]);x.beginPath();x.arc(X(s*(14-5.8)),Z(0),1.8*P,s>0?-Math.PI/2:Math.PI/2,s>0?Math.PI/2:Math.PI*1.5);x.stroke();x.setLineDash([]);
      const a=Math.asin(TPZ/TPR),xc=TPR*Math.cos(a);x.beginPath();x.moveTo(X(s*14),Z(-TPZ));x.lineTo(X(s*(RIMX-xc)),Z(-TPZ));
      if(s>0)x.arc(rx,Z(0),TPR*P,Math.PI+a,Math.PI-a,true);else x.arc(rx,Z(0),TPR*P,-a,a,false);x.lineTo(X(s*14),Z(TPZ));x.stroke();
      x.beginPath();x.arc(rx,Z(0),1.25*P,s>0?Math.PI/2:-Math.PI/2,s>0?Math.PI*1.5:Math.PI/2);x.stroke();
      for(const zz of[-1,1])for(const d of[2.1,3.0,3.9]){x.fillStyle='#fff';x.fillRect(s>0?X(14-d):X(-14+d)-.05*P,Z(zz*2.45)+(zz>0?0:-.18*P),.05*P,.18*P);}}
    /* centre logo: ring, ball, NEXUS wordmark */
    x.save();x.translate(X(0),Z(0));x.strokeStyle='#ffd23f';x.lineWidth=.07*P;x.beginPath();x.arc(0,0,1.45*P,0,7);x.stroke();
    x.fillStyle='#ff7a1a';x.beginPath();x.arc(0,-.45*P,.42*P,0,7);x.fill();x.strokeStyle='#1b1b2a';x.lineWidth=.035*P;x.beginPath();x.arc(0,-.45*P,.42*P,0,7);x.moveTo(-.42*P,-.45*P);x.lineTo(.42*P,-.45*P);x.moveTo(0,-.87*P);x.lineTo(0,-.03*P);x.stroke();
    x.fillStyle='#fff';x.font=`900 ${.5*P}px Inter,Arial`;x.textAlign='center';x.textBaseline='middle';x.fillText('NEXUS',0,.42*P);x.font=`800 ${.2*P}px Inter,Arial`;x.fillStyle='#ffd23f';x.fillText(GAME,0,.85*P);x.restore();
    /* apron words */
    x.fillStyle='rgba(255,255,255,.92)';x.textAlign='center';x.textBaseline='middle';x.font=`italic 900 ${.95*P}px Inter,Arial`;
    x.save();x.translate(X(0),Z(9.2));x.fillText('NEXUS ARENA',0,0);x.restore();x.save();x.translate(X(0),Z(-9.2));x.rotate(Math.PI);x.fillText('NEXUS ARENA',0,0);x.restore();
    for(const s of[1,-1]){x.save();x.translate(X(s*15.6),Z(2.6));x.rotate(-s*Math.PI/2);x.font=`900 ${.7*P}px Inter,Arial`;x.fillText(GAME,0,0);x.restore();}
    return ctex(c);}
  const env=(()=>{const pm=new T.PMREMGenerator(renderer),es=new T.Scene();es.background=new T.Color(lin('#05060a'));
    const lm=new T.MeshBasicMaterial({color:new T.Color(7,5.2,3.2)});for(let x=-15;x<=15;x+=3)for(const z of[-8,-4,0,4,8]){const m=new T.Mesh(new T.BoxGeometry(1.2,.3,1.2),lm);m.position.set(x,20,z);es.add(m);}
    const jb=new T.Mesh(new T.BoxGeometry(9,4.5,6),new T.MeshBasicMaterial({color:new T.Color(.5,.8,2)}));jb.position.set(0,12.5,0);es.add(jb);
    const rb=new T.Mesh(new T.CylinderGeometry(34,34,1,40,1,true),new T.MeshBasicMaterial({color:new T.Color(.25,.45,1.6),side:T.BackSide}));rb.position.y=UY+2.5;es.add(rb);
    const st=new T.Mesh(new T.CylinderGeometry(40,24,12,40,1,true),new T.MeshBasicMaterial({color:new T.Color(.06,.05,.05),side:T.BackSide}));st.position.y=4;es.add(st);
    const t=pm.fromScene(es,.02).texture;pm.dispose();return t;})();
  const floor=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshStandardMaterial({map:floorTex(),color:lin('#d6bf9c'),roughness:.17,metalness:0,envMap:env,envMapIntensity:1.15}));floor.rotation.x=-Math.PI/2;floor.position.y=.002;g.add(floor);
  const base=new T.Mesh(new T.PlaneGeometry(140,110),mat('#07080c',{roughness:.95}));base.rotation.x=-Math.PI/2;base.position.y=-.01;g.add(base);
  /* mirror pass for the glossy floor: the scene is drawn from a camera below the floor at half size and blended in (desktop only) */
  const RF=lowQ?null:(()=>{const rt=new T.WebGLRenderTarget(4,4,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false}),cam=new T.PerspectiveCamera(),M4=new T.Matrix4(),BI=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),
      U={rfT:{value:rt.texture},rfM:{value:M4},rfK:{value:.36}},rm=new T.Matrix4(),la=new T.Vector3(),cp=new T.Vector3(),sz=new T.Vector2();
    floor.material.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
      s.vertexShader='uniform mat4 rfM;\nvarying vec4 vRf;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvRf=rfM*modelMatrix*vec4(transformed,1.0);');
      s.fragmentShader='uniform sampler2D rfT;\nuniform float rfK;\nvarying vec4 vRf;\n'+s.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );','vec2 rq=vRf.xy/vRf.w;vec3 rc=texture2D(rfT,rq).rgb*.36+(texture2D(rfT,rq+vec2(.0025,.0)).rgb+texture2D(rfT,rq-vec2(.0025,.0)).rgb+texture2D(rfT,rq+vec2(.0,.004)).rgb+texture2D(rfT,rq-vec2(.0,.004)).rgb)*.16;outgoingLight+=rc*rfK;\ngl_FragColor = vec4( outgoingLight, diffuseColor.a );');};
    floor.material.customProgramCacheKey=()=>'proFloorRF';
    return{render(){renderer.getSize(sz);const w=Math.max(4,sz.x*renderer.getPixelRatio()*.5|0),h=Math.max(4,sz.y*renderer.getPixelRatio()*.5|0);if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
      camera.updateMatrixWorld();cp.setFromMatrixPosition(camera.matrixWorld);rm.extractRotation(camera.matrixWorld);la.set(0,0,-1).applyMatrix4(rm).add(cp);
      cam.copy(camera);cam.position.set(cp.x,-cp.y,cp.z);cam.up.set(0,1,0).applyMatrix4(rm);cam.up.y=-cam.up.y;cam.lookAt(la.x,-la.y,la.z);cam.updateMatrixWorld();cam.projectionMatrix.copy(camera.projectionMatrix);
      M4.copy(BI).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      floor.visible=base.visible=false;const ot=renderer.getRenderTarget();renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,cam);renderer.setRenderTarget(ot);floor.visible=base.visible=true;}};})();
  /* --- LED boards: baselines (with a gap for the tunnel walk) and the scorer's table --- */
  const advT=ledTex(1024,64,(x,w,h)=>{const cols=['#ff7a1a','#1450ff','#ffd23f','#e0263f'];for(let i=0;i<4;i++){x.fillStyle=i%2?'#05060a':'#0a0c14';x.fillRect(i*256,0,256,h);const gr=x.createLinearGradient(i*256,0,i*256+256,0);gr.addColorStop(0,cols[i]);gr.addColorStop(1,cols[(i+1)%4]);x.fillStyle=gr;x.font='900 38px Inter,Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(['NEXUS',GAME,'NEXUS ARENA',L('CỐ LÊN!','LET\'S GO!')][i],i*256+128,h/2+2);}});
  advT.repeat.x=1;const advM=new T.MeshBasicMaterial({map:advT}),frm=mat('#0b0c12',{roughness:.5});
  const board=(x,z,l,ry)=>{const b=new T.Mesh(new T.BoxGeometry(l,.9,.35),frm);b.position.set(x,.45,z);b.rotation.y=ry;g.add(b);const s=new T.Mesh(new T.PlaneGeometry(l-.06,.78),advM);s.position.set(x+Math.sin(ry)*.18,.46,z+Math.cos(ry)*.18);s.rotation.y=ry;g.add(s);};
  for(const s of[-1,1]){const x=s*18.4,ry=-s*Math.PI/2,z0=TUNZ+1.45,z1=9.6,za=-9.6,zb=TUNZ-1.45;board(x,(z0+z1)/2,z1-z0,ry);board(x,(za+zb)/2,zb-za,ry);}
  {const t=new T.Mesh(new T.BoxGeometry(8,.82,.75),frm);t.position.set(0,.41,-9.1);g.add(t);const s=new T.Mesh(new T.PlaneGeometry(7.9,.7),advM);s.position.set(0,.43,-8.72);g.add(s);
    const top=new T.Mesh(new T.BoxGeometry(8.1,.05,.85),mat('#e8e8ea',{roughness:.3}));top.position.set(0,.84,-9.1);g.add(top);}
  /* team benches */
  {const cg=new T.BoxGeometry(.5,.08,.48);cg.translate(0,.46,0);const bk=new T.BoxGeometry(.5,.55,.08);bk.translate(0,.72,-.22);const leg=new T.BoxGeometry(.06,.46,.06);leg.translate(0,.23,0);
    const chair=mergeG([cg,bk,leg]);for(const t of[0,1]){const xs=[];for(let i=0;i<7;i++)xs.push((t?1:-1)*(5.4+i*.75));const im=new T.InstancedMesh(chair,mat(COLS[t][0],{roughness:.6}),xs.length);const o=new T.Object3D();xs.forEach((x,i)=>{o.position.set(x,0,-9.5);o.rotation.y=0;o.updateMatrix();im.setMatrixAt(i,o.matrix);});g.add(im);}}
  /* --- ceiling: dark roof, trusses, a grid of warm lamps, catwalk ring --- */
  const roofY=topY+5;const roof=new T.Mesh(new T.PlaneGeometry(120,90),new T.MeshBasicMaterial({color:lin('#05060a')}));roof.rotation.x=Math.PI/2;roof.position.y=roofY;g.add(roof);
  const trM=mat('#1a1c22',{roughness:.6,metalness:.4});for(let x=-30;x<=30;x+=6){const b=new T.Mesh(new T.BoxGeometry(.35,.6,60),trM);b.position.set(x,roofY-1.2,0);g.add(b);}for(const z of[-12,0,12]){const b=new T.Mesh(new T.BoxGeometry(70,.5,.35),trM);b.position.set(0,roofY-1.6,z);g.add(b);}
  {const lg=new T.CylinderGeometry(.35,.45,.4,10);const lamps=[];for(let x=-16.5;x<=16.5;x+=3)for(let z=-9;z<=9;z+=3)lamps.push([x,z]);const im=new T.InstancedMesh(lg,new T.MeshBasicMaterial({color:lin('#fff1cf')}),lamps.length);const o=new T.Object3D();lamps.forEach(([x,z],i)=>{o.position.set(x,roofY-2.2,z);o.updateMatrix();im.setMatrixAt(i,o.matrix);});im.frustumCulled=false;g.add(im);}
  /* --- centre-hung video board (screens show the live score from the scoreboard canvas) --- */
  const jb=new T.Group();jb.position.set(0,12.8,0);g.add(jb);
  {const fr=mat('#0a0b10',{roughness:.4,metalness:.6}),sm=new T.MeshBasicMaterial({map:jumbo.tex});
    const body=new T.Mesh(new T.BoxGeometry(9.2,4.9,6.4),fr);jb.add(body);
    for(const[w,h,x,z,ry]of[[8.9,4.45,0,3.22,0],[8.9,4.45,0,-3.22,Math.PI],[6.1,3.05,4.62,0,Math.PI/2],[6.1,3.05,-4.62,0,-Math.PI/2]]){const s=new T.Mesh(new T.PlaneGeometry(w,h),sm);s.position.set(x,0,z);s.rotation.y=ry;jb.add(s);}
    const rt=ledTex(1024,64,(x,w,h)=>{x.fillStyle='#061a5a';x.fillRect(0,0,w,h);x.font='900 40px Inter,Arial';x.textBaseline='middle';x.fillStyle='#fff';const tx=GAME+'  ·  NEXUS  ·  ';const tw=x.measureText(tx).width;for(let px=0;px<w;px+=tw)x.fillText(tx,px,h/2+2);});
    jb.userData.rt=rt;const rm=new T.MeshBasicMaterial({map:rt});
    for(const yy of[2.75,-2.75]){const ring=new T.Mesh(new T.BoxGeometry(9.6,.55,6.8),[rm,rm,fr,fr,rm,rm]);ring.position.y=yy;jb.add(ring);}
    const low=new T.Mesh(new T.BoxGeometry(5,1.4,3.4),[sm,sm,fr,fr,sm,sm]);low.position.y=-3.9;jb.add(low);
    const glow=new T.Mesh(new T.PlaneGeometry(4.6,3),new T.MeshBasicMaterial({color:lin('#bcd4ff')}));glow.rotation.x=Math.PI/2;glow.position.y=-4.61;jb.add(glow);
    for(const[x,z]of[[3.5,2.5],[-3.5,2.5],[3.5,-2.5],[-3.5,-2.5]]){const cl=roofY-12.8-2.45,c=new T.Mesh(new T.CylinderGeometry(.03,.03,cl),trM);c.position.set(x,2.45+cl/2,z);jb.add(c);}}
  /* --- crowd: instanced fans (body, head, hair), fans standing with signs, empty seats; bobbing is done in the shader --- */
  const SG=[['CỐ LÊN!','LET\'S GO!','#ffd23f','#111'],['PHÒNG THỦ!','DEFENSE!','#ffffff','#e0263f'],['NÉM 3 ĐIỂM!','SHOOT THE 3!','#1450ff','#fff'],['ÚP RỔ ĐI!','DUNK IT!','#ff7a1a','#111'],
    ['NEXUS SỐ 1','NEXUS #1','#111','#ffd23f'],['MVP! MVP!','MVP! MVP!','#ffffff','#1450ff'],['ĐỘI VÀNG!','GO GOLD!','#ffd23f','#1b1b2a'],['ĐỘI XANH!','GO BLUE!','#2f7bff','#fff'],
    [GAME+' ❤',GAME+' ❤','#ff4fa3','#fff'],['VÀO RỔ!','SWISH!','#3dff7a','#111'],['HAY QUÁ!','WOW!','#ffffff','#111'],['D-FENCE','D-FENCE','#fff','#111']];
  function signTex(s){const c=cvs(256,160),x=c.getContext('2d');x.fillStyle=s[2];x.fillRect(0,0,256,160);x.strokeStyle=s[3];x.lineWidth=8;x.strokeRect(6,6,244,148);x.fillStyle=s[3];x.textAlign='center';x.textBaseline='middle';
    const t=L(s[0],s[1]);if(t==='D-FENCE'){x.font='900 110px Impact,Arial';x.fillText('D',62,84);for(let i=0;i<5;i++){x.fillRect(118+i*24,40,10,92);x.beginPath();x.moveTo(118+i*24,40);x.lineTo(123+i*24,30);x.lineTo(128+i*24,40);x.fill();}x.fillRect(112,62,128,8);x.fillRect(112,104,128,8);}
    else{let fs=72;x.font=`900 ${fs}px Impact,Arial`;while(x.measureText(t).width>224&&fs>30){fs-=4;x.font=`900 ${fs}px Impact,Arial`;}x.fillText(t,128,84);}return ctex(c);}
  const seat=mergeG([(()=>{const a=new T.BoxGeometry(.46,.1,.42);a.translate(0,.38,.02);return a;})(),(()=>{const a=new T.BoxGeometry(.46,.5,.08);a.translate(0,.6,-.2);return a;})()]);
  const torso=(h,y,z)=>{const a=lowQ?new T.BoxGeometry(.4,h,.24):new T.CylinderGeometry(.21,.16,h,7);if(!lowQ)a.scale(1,1,.62);a.translate(0,y,z);return a;},armS=sd=>{const a=new T.BoxGeometry(.08,.46,.09);a.rotateX(-.35);a.translate(sd*.215,.68,.0);return a;};
  const bodyS=mergeG([torso(.56,.74,-.08),armS(-1),armS(1),(()=>{const a=new T.BoxGeometry(.38,.14,.38);a.translate(0,.42,.1);return a;})()]);
  const bodyU=mergeG([torso(.62,1.1,0),(()=>{const a=new T.BoxGeometry(.34,.8,.2);a.translate(0,.4,0);return a;})(),
    (()=>{const a=new T.BoxGeometry(.09,.62,.09);a.rotateZ(.12);a.translate(-.27,1.62,.06);return a;})(),(()=>{const a=new T.BoxGeometry(.09,.62,.09);a.rotateZ(-.12);a.translate(.27,1.62,.06);return a;})()]);
  const headG=(()=>{const h=new T.SphereGeometry(.115,lowQ?5:6,4).toNonIndexed(),r=new T.SphereGeometry(.122,lowQ?5:6,2,0,Math.PI*2,0,1.3).toNonIndexed();r.rotateX(-.25);r.translate(0,.012,-.004);
    const P=[],N=[],C=[];for(const[q,v]of[[h,1],[r,.16]]){P.push(...q.attributes.position.array);N.push(...q.attributes.normal.array);for(let i=0;i<q.attributes.position.count;i++)C.push(v,v,v);}
    const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(P,3));ge.setAttribute('normal',new T.Float32BufferAttribute(N,3));ge.setAttribute('color',new T.Float32BufferAttribute(C,3));return ge;})();
  const SHIRT=['#ffd23f','#1450ff','#c8283c','#e8e8e8','#20242f','#111','#1a1a1a','#2f7bff','#5a5f6d','#2b3a55','#3a2a2a','#7a6a58','#ffd23f','#1450ff','#d8d8d8','#111','#222831','#0e1a3a'],SKIN=['#f1c8a5','#e0ac85','#c68a5e','#8d5a3b','#5a3a26','#f4d2b8'],HAIR=['#111','#2a1a10','#4a2e18','#111','#6b4a2a','#c9a04a','#1b1b1b','#888'];
  for(const p of people){p.up=!p.cs&&!p.far&&Math.random()<.07;if(p.up)p.sign=Math.floor(Math.random()*SG.length);}
  for(const p of people)p.sat=!p.up&&Math.random()<(p.cs?.92:.86);const sat=people.filter(p=>p.sat),ups=people.filter(p=>p.up),emp=people.filter(p=>!p.up&&!p.sat),all=sat.concat(ups);
  const o3=new T.Object3D(),cc=new T.Color();
  function inst(geo,mt,list,fn,amp,idle){if(!list.length)return null;const ge=geo.clone();const ph=new Float32Array(list.length);list.forEach((p,i)=>ph[i]=p.ph);ge.setAttribute('aPh',new T.InstancedBufferAttribute(ph,1));
    const im=new T.InstancedMesh(ge,bobify(mt,amp,idle),list.length);list.forEach((p,i)=>{fn(p,o3);o3.updateMatrix();im.setMatrixAt(i,o3.matrix);});im.frustumCulled=false;g.add(im);return im;}
  people.forEach(p=>{p.ph=Math.random()*6.28;});
  const place=(dy)=>(p,o)=>{o.position.set(p.x,p.y+dy,p.z);o.rotation.set(0,p.ry,0);o.scale.setScalar(1);};
  const sim=inst(bodyS,new T.MeshLambertMaterial(),sat,place(0),.22,.006);sat.forEach((p,i)=>sim.setColorAt(i,cc.set(lin(pick(SHIRT))).multiplyScalar(p.far?.32:p.cs?.75:.5)));
  const uim=inst(bodyU,new T.MeshLambertMaterial(),ups,place(0),.22,.006);if(uim)ups.forEach((p,i)=>uim.setColorAt(i,cc.set(lin(pick(SHIRT))).multiplyScalar(.55)));
  const hy=p=>p.up?1.55:1.15;
  const him=inst(headG,new T.MeshLambertMaterial({vertexColors:true}),all,(p,o)=>{o.position.set(p.x,p.y+hy(p),p.z);o.rotation.set(0,p.ry,0);},.22,.006);all.forEach((p,i)=>him.setColorAt(i,cc.set(lin(pick(SKIN))).multiplyScalar(p.far?.4:p.cs?.85:.6)));
  const seatM=new T.MeshLambertMaterial({color:lin('#5a1824')});{const im=new T.InstancedMesh(seat,seatM,emp.length);emp.forEach((p,i)=>{o3.position.set(p.x,p.y,p.z);o3.rotation.set(0,p.ry,0);o3.updateMatrix();im.setMatrixAt(i,o3.matrix);});im.frustumCulled=false;g.add(im);}
  const sgnGeo=new T.PlaneGeometry(.95,.6);sgnGeo.translate(0,2.0,.12);
  SG.forEach((s,k)=>{const L2=ups.filter(p=>p.sign===k);if(!L2.length)return;const m=new T.MeshLambertMaterial({map:signTex(s),side:T.DoubleSide,color:lin('#b8b8b8')});inst(sgnGeo,m,L2,place(0),.22,.04);});
  /* photographers kneeling on the baselines */
  for(const s of[-1,1])for(const z of[2.6,3.8,5]){const pg=new T.Group();pg.position.set(s*15.25,0,z);pg.rotation.y=-s*Math.PI/2;g.add(pg);
    const bd=new T.Mesh(bodyS,mat(pick(['#111','#20242f','#3a3f4c']),{roughness:.8}));bd.position.y=-.1;pg.add(bd);const hd=new T.Mesh(headG,mat(pick(SKIN),{roughness:.7}));hd.position.y=1.05;pg.add(hd);
    const cam=new T.Mesh(new T.BoxGeometry(.18,.14,.3),mat('#0c0c0c',{roughness:.4}));cam.position.set(0,1.02,.2);pg.add(cam);const lens=new T.Mesh(new T.CylinderGeometry(.05,.05,.28,8),mat('#1a1a1a'));lens.rotation.x=Math.PI/2;lens.position.set(0,1.02,.45);pg.add(lens);}
  /* --- warm lights for this arena (added to the scene, switched with the arena) --- */
  const spots=[];for(const x of[-8,8]){const sp=new T.SpotLight(lin('#ffcf88'),1.25,0,.5,.6);sp.position.set(x,24,3);sp.target.position.set(x*.85,0,0);scene.add(sp);scene.add(sp.target);sp.visible=false;spots.push(sp);}
  /* --- shot clocks on top of the backboards --- */
  const scC=cvs(256,128),scX=scC.getContext('2d'),scT=ctex(scC);let scLast='';
  function scDraw(sh,clk){const k=sh+'|'+clk;if(k===scLast)return;scLast=k;scX.fillStyle='#050505';scX.fillRect(0,0,256,128);scX.textAlign='center';scX.textBaseline='middle';
    scX.fillStyle='#ffd23f';scX.font='800 30px Inter,Arial';scX.fillText(clk,128,24);scX.fillStyle='#ff2a1a';scX.font='900 84px Inter,Arial';scX.fillText(sh,128,84);scT.needsUpdate=true;}
  scDraw('24','4:00');
  for(const h of hoops){const s=h.s,hp=new T.Group();h.g.add(hp);h.pro=hp;hp.visible=false;
    const pad=mat('#141b33',{roughness:.75}),blk=mat('#0d0d10',{roughness:.6}),stl=mat('#2a2d35',{roughness:.35,metalness:.7});
    const pt=cvs(256,128),px=pt.getContext('2d');px.fillStyle='#141b33';px.fillRect(0,0,256,128);px.fillStyle='#ffd23f';px.fillRect(0,0,256,10);px.fillStyle='#fff';px.font='900 40px Inter,Arial';px.textAlign='center';px.textBaseline='middle';px.fillText(GAME,128,70);
    const pm=new T.MeshStandardMaterial({map:ctex(pt),roughness:.75});
    const bs=new T.Mesh(new T.BoxGeometry(1.5,1.15,2.1),[pad,pad,pad,pad,pm,pm]);bs.position.set(s*16.95,.575,0);hp.add(bs);
    const fp=new T.Mesh(new T.BoxGeometry(.3,.85,1.9),blk);fp.position.set(s*16.05,.425,0);hp.add(fp);
    const col=new T.Mesh(new T.BoxGeometry(.55,3.1,.6),pad);col.position.set(s*17.2,2.7,0);hp.add(col);
    for(const zz of[-.28,.28]){const a=new T.Mesh(new T.BoxGeometry(17.2-BBX,.16,.12),stl);a.position.set(s*(BBX+(17.2-BBX)/2),3.95,zz);hp.add(a);
      const br=new T.Mesh(new T.BoxGeometry(3.2,.1,.08),stl);br.position.set(s*15.6,3.2,zz);br.rotation.z=s*.42;hp.add(br);}
    const bp=new T.Mesh(new T.BoxGeometry(.14,.12,1.9),blk);bp.position.set(s*(BBX+.03),2.87,0);hp.add(bp);
    for(const zz of[-.93,.93]){const sp=new T.Mesh(new T.BoxGeometry(.14,.5,.09),blk);sp.position.set(s*(BBX+.03),3.1,zz);hp.add(sp);}
    const scm=new T.MeshBasicMaterial({map:scT}),sc=new T.Mesh(new T.BoxGeometry(.12,.55,1.1),[scm,scm,blk,blk,blk,blk]);sc.position.set(s*(BBX+.06),4.25,0);if(s>0)sc.rotation.y=Math.PI;hp.add(sc);
    const pole=new T.Mesh(new T.BoxGeometry(.06,.3,.06),stl);pole.position.set(s*(BBX+.06),3.98,0);hp.add(pole);}
  let hype=0;
  function tick(dt,t){BOB.uT.value=t;if(RF)RF.render();if(hype>0)hype=Math.max(0,hype-dt);BOB.uH.value=Math.min(1,hype);
    ribT.offset.x=(ribT.offset.x+dt*.012)%1;advT.offset.x=(advT.offset.x+dt*.05)%1;const rt=jb.userData.rt;rt.offset.x=(rt.offset.x+dt*.04)%1;
    if(G&&!G.mode)scDraw(String(Math.max(0,Math.ceil(G.shot))),G.ot?'OT':fmtClock(G.clock));else if(G&&G.duel)scDraw(String(Math.max(0,Math.ceil(G.clock))),'3PT');}
  return{g,spots,tick,cheer(s){hype=Math.max(hype,s||2.5);},env};})();
const crowd={tick(dt,t){if(ARENA_PRO)PRO.tick(dt,t);else crowdC.tick(dt,t);},cheer(s){s=(s||2.5)*(cwHeld()?CRD.k:1);crowdC.cheer(s);PRO.cheer(s);}};
function applyArena(){const pro=SAVE.arena!==0;ARENA_PRO=pro;for(const o of CLSO)o.visible=!pro;PRO.g.visible=pro;for(const h of hoops){h.cls.forEach(m=>m.visible=!pro);if(h.pro)h.pro.visible=pro;}
  for(const sp of PRO.spots)sp.visible=pro;
  if(pro){scene.background.set(lin('#030407'));scene.fog.color.set(lin('#030407'));scene.fog.near=60;scene.fog.far=150;hemi.color.set(lin('#ffe6c4'));hemi.groundColor.set(lin('#2a1a0e'));hemi.intensity=.3;sun.color.set(lin('#ffd49a'));sun.intensity=.75;sun.position.set(4,22,7);fill.intensity=.12;amb.intensity=.04;renderer.toneMappingExposure=1.0;}
  else{scene.background.set(lin('#07080d'));scene.fog.color.set(lin('#07080d'));scene.fog.near=40;scene.fog.far=90;hemi.color.set(lin('#cfe0ff'));hemi.groundColor.set(lin('#3a2a1c'));hemi.intensity=.75;sun.color.set(lin('#fff4e0'));sun.intensity=1.1;sun.position.set(6,20,9);fill.intensity=.45;amb.intensity=.18;renderer.toneMappingExposure=1.05;}}
crowdC.g.traverse(o=>{if(o.isInstancedMesh)o.frustumCulled=false;});
applyArena();
const hoopOf=x=>x>0?hoops[0]:hoops[1];
function hoopTick(dt){for(const h of hoops){netSim(h,dt);
  /* rim bends down under a hanging dunker, then snaps back and rings (rotates about the back bracket) */
  const tg=h.hold>0?.06:0;if(h.hold>0)h.hold-=dt;h.rbv+=((tg-h.rb)*260-h.rbv*6.5)*dt;h.rb=clamp(h.rb+h.rbv*dt,-.05,.12);const th=h.rb,dy=(BBX-RIMX)*Math.sin(th);h.rim.rotation.y=h.s*th;h.rim.position.y=RIMY-dy;h.net.position.y=RIMY-.01-dy;h.net.rotation.z=h.s*th;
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
function makeBody(hero,col,trim,lk){const fit=lk&&lk.pat?lk:lk&&lk.f||null;if(fit){col=fit.c;trim=fit.t;}let hairM=null;const H=HMAP[hero]||HEROES[0],sc=H.h/1.98,R=new T.Group(),skin=mat(H.skin,{roughness:.6}),jm=mat(col,{roughness:.8}),tm=mat(trim,{roughness:.8}),shoe=mat(fit?fit.sh:col==='#ffffff'?'#2f7bff':'#f2f2f2',{roughness:.5});
  const legL=.94*sc,hips=new T.Group();hips.position.y=legL;R.add(hips);
  const torso=new T.Group();hips.add(torso);
  const front=new T.MeshStandardMaterial({map:fit?fitTex(fit,H.num):jerseyTex(H.num,col,trim),roughness:.8}),back=new T.MeshStandardMaterial({map:fit?fitTex(fit,H.num,H.n):jerseyTex(H.num,col,trim,H.n),roughness:.8});
  const chest=new T.Mesh(geo('chest',()=>{const g=new T.BoxGeometry(.44,.58,.25);g.translate(0,.29,0);return g;}),[jm,jm,jm,jm,front,back]);chest.scale.setScalar(sc);chest.position.y=.02;torso.add(chest);
  const shorts=new T.Mesh(geo('shorts',()=>{const g=new T.BoxGeometry(.46,.3,.28);g.translate(0,-.06,0);return g;}),fit?new T.MeshStandardMaterial({map:fitTex(fit),roughness:.8}):jm);shorts.scale.setScalar(sc);hips.add(shorts);
  const head=new T.Group();head.position.y=.68*sc;torso.add(head);
  const neck=new T.Mesh(geo('neck',()=>new T.CylinderGeometry(.06,.07,.12,8)),skin);neck.position.y=-.06;neck.scale.setScalar(sc);head.add(neck);
  const skull=new T.Mesh(geo('skull',()=>new T.SphereGeometry(.13,14,10)),skin);skull.position.y=.1*sc;skull.scale.set(sc*.92,sc*1.05,sc);head.add(skull);
  if(H.hs!=='bald'){const hm=mat(H.hair,{roughness:.9});const hr=new T.Mesh(geo('hair'+H.hs,()=>{const g=new T.SphereGeometry(.137,14,8,0,Math.PI*2,0,H.hs==='buzz'?1.2:H.hs==='rows'?1.5:1.35);return g;}),hm);hr.position.y=.115*sc;hr.scale.set(sc*.95,sc*(H.hs==='short'?1.12:1.04),sc*1.03);head.add(hr);hairM=hr;}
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
    const sh=new T.Mesh(geo('shoe',()=>{const g=new T.BoxGeometry(.11,.08,.26);g.translate(0,-.46,.05);return g;}),shoe);sh.scale.setScalar(sc);kn.add(sh);return{hp,kn,shoe:sh};};
  const aL=arm(-1),aR=arm(1),lL=leg(-1),lR=leg(1);
  const sh=blob(.95*sc);
  const out={R,hips,torso,head,aL,aR,lL,lR,sc,legL,sh,H};if(lk&&!lk.pat)dressBody(Object.assign({chest,shorts,hairM,band},out),lk);return out;}
const _hv=new T.Vector3();
function handPos(M,right,out){(right?M.aR:M.aL).hand.getWorldPosition(out||_hv);return out||_hv;}

/* ---------- match state ---------- */
let G=null;            /* current match */
const B={x:0,y:1,z:0,vx:0,vy:0,vz:0,own:null,st:'loose',fl:null,pa:null,lt:null,reb:false,dph:0,bt:0,net:null};
const ACTDUR={gather:1.15,shoot:.72,drive:1,lay:.72,dnk:.5,hang:.42,drop:.36,spin:.55,cross:.38,stepb:.42,btb:.45,jump:.72,steal:.34,pass:.3,celeb:1.6,reach:.55,upd:1.05,tpat:1.7,tkick:1.5,ttoss:1.5,meteor:1.5,land:.26,jrun:1.3,kfd:1.9};
const ACODES=Object.keys(ACTDUR);
function effStats(hero,up){if(HMAP[hero]&&HMAP[hero].lock)up=[UMAX,UMAX,UMAX,UMAX];const st=Object.assign({},HMAP[hero].s);UPG.forEach((g,i)=>g.st.forEach(k=>st[k]=Math.min(99,st[k]+3*((up&&up[i])|0))));return st;}
function newPlayer(o){const H=HMAP[o.hero];const M=makeBody(o.hero,COLS[o.team][0],COLS[o.team][1],o.fit);scene.add(M.R);scene.add(M.sh);
  const p=Object.assign({H,M,st:effStats(o.hero,o.up),x:0,z:0,y:0,vx:0,vz:0,f:o.team===0?Math.PI/2:-Math.PI/2,act:null,stun:0,cd:{mv:0,stl:0,ab:0,grab:0},buff:null,buffT:0,
    box:{pts:0,reb:0,ast:0,stl:0,blk:0,fgm:0,fga:0,tpm:0,tpa:0,dnk:0,ank:0},ph:0,spd:0,hold:0,ait:0,aiT:null,sbT:0,passFrom:null,passT:-9,jumpAt:0,callT:-9,cut:0,flyArm:false,spinY:0,cross:1,
    nx:0,nz:0,ny:0,nf:0,seen:0},o);
  if(o.ctrl==='net'&&o.fit&&(o.fit.f||o.fit.t)){const tr=new T.Mesh(new T.RingGeometry(.5,.58,32),new T.MeshBasicMaterial({color:lin(COLS[o.team][0]),transparent:true,opacity:.8,depthWrite:false}));tr.rotation.x=-Math.PI/2;tr.position.y=.006;M.sh.add(tr);}
  if(o.ctrl==='me'){const ring=new T.Mesh(new T.RingGeometry(.48,.6,32),new T.MeshBasicMaterial({color:lin('#ffd23f'),transparent:true,opacity:.9,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.02;M.ring=ring;scene.add(ring);
    const ar=new T.Mesh(new T.ConeGeometry(.13,.26,4),new T.MeshBasicMaterial({color:lin('#ffd23f')}));ar.rotation.x=Math.PI;M.arrow=ar;scene.add(ar);}
  return p;}
function removePlayer(p){if(p.aur){scene.remove(p.aur);p.aur.traverse(o=>{if(o.isMesh)o.material.dispose();});p.aur=null;}scene.remove(p.M.R);scene.remove(p.M.sh);if(p.M.ring){scene.remove(p.M.ring);scene.remove(p.M.arrow);}}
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
/* dunks: critically damped springs (no snapping between key poses) */
function JS(o,ax,tg,dt,st,pos){const r=pos?o.position:o.rotation,key=pos?'_p'+ax:'_v'+ax,v=o.userData[key]||0,w=2/st,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x),c=r[ax]-tg,t=(v+w*c)*dt;o.userData[key]=(v-w*t)*e;r[ax]=tg+(c+t)*e;}
const DNKA={dnk:1,hang:1,drop:1,land:1};
function pose(p,dt){const M=p.M,a=p.act,u=a?clamp(a.t/a.dur,0,1):0,k=1-Math.exp(-dt*(a&&a.cine?24:16)),DK=!!(a&&DNKA[a.k]),run=DK?0:Math.min(1,p.spd/5.5);
  if(DK)p.dsm=.35;else if(p.dsm>0)p.dsm-=dt;const spr=p.dsm>0;if(spr&&!p.sprOn)for(const o of[M.hips,M.torso,M.aL.sh,M.aL.el,M.aR.sh,M.aR.el,M.lL.hp,M.lL.kn,M.lR.hp,M.lR.kn])o.userData={};p.sprOn=spr;
  if(!(a&&a.k==='dnk')&&M.aR.sh.rotation.x<-4.5)M.aR.sh.rotation.x+=Math.PI*2;/* windmill arm: drop the full turn instead of unwinding it */
  const st=G&&G.mode==='dunk'?.075:.06,JJ=spr?(o,ax,v)=>JS(o,ax,v,dt,st):(o,ax,v)=>J(o,ax,v,k);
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
    case'hang':{const h=hoopOf(rimX(p.team));if(h){if(!a.rk){a.rk=1;h.rbv+=a.cine?1.3:.9;}h.hold=.06;}/* legs swing forward from the run-up, then settle like a pendulum */const sw=Math.exp(-2.4*a.t)*Math.cos(5.2*a.t);sLx=sRx=-2.8;eL=eR=-.12;hL=-.15-.55*sw;hR=-.05-.45*sw;kL=.35+.35*sw;kR=.5+.2*sw;lean=-.04-.16*sw;}if(p.dsty==='elbow'){sRx=-3.2;eR=-1.7;sLx=-.4;eL=-.3;hL=hR=-.1;kL=kR=.3;lean=.15;}break;
    case'drop':sLx=sRx=-2.2+u*2;hL=hR=-.35-.2*u;kL=kR=.5+.4*u;break;
    case'land':{const w=u<.16?ease(u/.16):1-ease((u-.16)/.84);hipY-=.27*w;hL=-.8*w;hR=-.65*w;kL=1.6*w;kR=1.35*w;lean=.32*w;sLx=sRx=-.55*w;sLz=-.35*w;sRz=.35*w;eL=eR=-.5;break;}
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
    case'kfd':{const e1=ease(clamp(u/.2,0,1)),e2=ease(clamp((u-.3)/.28,0,1)),v=clamp((u-.6)/.4,0,1);sLz=-.2;sRz=.2;
      if(u<.2){spinY=a.sd*Math.PI*e1||0;const w=Math.sin(Math.PI*u/.2);hipY-=.1+.08*w;hL=-.7*w;kL=.5+.5*w;hR=.35*w;kR=.5;sLx=sRx=-1.1;eL=eR=-1.55;lean=.12;}
      else if(u<.3){spinY=(a.sd||1)*Math.PI;hipY-=.2;hL=hR=-.6;kL=kR=1.15;sLx=sRx=-1;eL=eR=-1.6;lean=.2;tRy=(a.sd||1)*.3*Math.sin(Math.PI*(u-.2)/.1);}
      else if(u<.6){spinY=(a.sd||1)*Math.PI*(1+2*e2);hipY-=.12;hL=-.75;kL=1.25;hR=.05;kR=.35;sLx=sRx=-1.15;eL=eR=-1.55;lean=.08;}
      else{spinY=(a.sd||1)*Math.PI*(3+ease(Math.min(1,v/.34)));const w=Math.min(1,v*3),o=v>.86?(1-v)/.14:1;lean=-.46*w*o;const up=v<.46;sLx=up?-1.15-1.6*w:-2.7;sRx=up?-1.15-1.6*w:-2.95;eL=up?-1.5+.7*w:-.35;eR=up?-1.5+.6*w:-.05;hR=-.75*w*o;kR=.35+.35*w;hL=.05;kL=.2;}break;}
    case'tpat':{const w=Math.min(1,u*5)*Math.min(1,(1-u)*6);lean=.9*w;hipY-=.25*w;hL=hR=-.6*w;kL=kR=1.1*w;sRx=-1.25*w;eR=-.2;sRz=.15+Math.sin(a.t*14)*.35*w;sLx=-.3;sLz=-.4;break;}
    case'tkick':{const v=Math.max(0,Math.sin(u*Math.PI*3));hR=-1.1*v;kR=.25+1.2*v;sLx=sRx=-.6;sLz=-.6;sRz=.6;lean=-.12;break;}
    case'ttoss':{if(u<.45){sLx=sRx=-1.3;eL=eR=-.5;lean=.1;}else{const v=Math.min(1,(u-.45)*5);sRx=-1.3-1.7*v;eR=-.1;sLx=-.4;lean=-.2*v;tRy=.5*v;}break;}}
  if(p.icp){const o=p.icp;hipY=M.legL+(o.hy||0);lean=o.ln||0;tRy=o.ty||0;sLx=o.sLx||0;sLz=o.sLz!=null?o.sLz:-.08;eL=o.eL!=null?o.eL:-.15;sRx=o.sRx||0;sRz=o.sRz!=null?o.sRz:.08;eR=o.eR!=null?o.eR:-.15;hL=o.hL||0;hR=o.hR||0;kL=o.kL!=null?o.kL:.08;kR=o.kR!=null?o.kR:.08;pitch=0;spinY=o.sp||0;}
  if(p.stun>0&&p.poster){const s=p.stunMax||3,e=p.stun/s,w=Math.min(1,(1-e)*9)*Math.min(1,e*4);pitch=-1.5*w;hipY=lerp(M.legL,.16,w);hL=hR=-.15*w;kL=kR=.15;sLx=sRx=-2.6*w;sLz=-.5;sRz=.5;eL=eR=-.3;lean=0;}
  else if(p.stun>0){const s=p.stunMax||1.2,e=p.stun/s;pitch=-1.25*Math.min(1,(1-e)*6)*Math.min(1,e*3);hipY=lerp(M.legL,.38,Math.min(1,(1-e)*6)*Math.min(1,e*3));hL=hR=-1.4*Math.min(1,(1-e)*6)*Math.min(1,e*3);kL=kR=.3;sLx=sRx=.5;eL=eR=-.2;lean=0;}
  if(p.stun<=0)p.poster=false;
  if(spr)JS(M.hips,'y',hipY,dt,st*.8,1);else M.hips.position.y+=(hipY-M.hips.position.y)*k;JJ(M.hips,'x',pitch);
  JJ(M.torso,'x',lean);JJ(M.torso,'y',tRy);
  JJ(M.aL.sh,'x',sLx);JJ(M.aL.sh,'z',sLz);JJ(M.aL.el,'x',eL);JJ(M.aR.sh,'x',sRx);JJ(M.aR.sh,'z',sRz);JJ(M.aR.el,'x',eR);
  JJ(M.lL.hp,'x',hL);JJ(M.lL.kn,'x',kL);JJ(M.lR.hp,'x',hR);JJ(M.lR.kn,'x',kR);
  M.R.position.set(p.x,p.y,p.z);p.spinY=spinY;M.R.rotation.y=p.f+spinY;
  M.sh.position.set(p.x,.012,p.z);const ss=Math.max(.4,1-p.y*.35);M.sh.scale.setScalar(.95*M.sc*ss);
  if(M.ring){M.ring.position.set(p.x,.02,p.z);M.arrow.position.set(p.x,p.y+p.H.h+.45+Math.sin(performance.now()/250)*.05,p.z);M.arrow.rotation.y+=dt*3;}}

/* ---------- ball helpers ---------- */
function vAt(x,z){return clamp(1.25-hyp(camera.position.x-x,camera.position.z-z)/30,.25,1);}
function squeakP(p,k){if(!G||(p.sqT||0)>G.time)return;p.sqT=G.time+.3;sbPlay('squeak',.2*k*vAt(p.x,p.z),.9+Math.random()*.25);}
/* match dunks: the ball glides from the dribble into the hands, and between the hands and the pass under the leg, instead of jumping */
function ballFollow(p,dt){const A=p.act;if(!A||A.k!=='dnk'||!p.dsty||A.cine||!A.ld){ballFollow0(p,dt);return;}
  const uu=clamp(A.t/A.dur,0,1),v=dnkV(A);if(uu<A.ld&&!A.b0)A.b0=[B.x-p.x,B.y-p.y,B.z-p.z];ballFollow0(p,dt);
  const mix=(x,y,z,k)=>{B.x=lerp(x,B.x,k);B.y=lerp(y,B.y,k);B.z=lerp(z,B.z,k);};
  if(p.dsty==='btl'&&uu>=A.ld&&v<.8){const h=handPos(p.M,true,new T.Vector3());if(v<.15)mix(h.x,h.y+.08,h.z,ease(v/.15));else if(v>=.6){const f=p.f+(p.spinY||0);mix(p.x+Math.sin(f)*.12-Math.cos(f)*.28,p.y+p.M.legL*.6,p.z+Math.cos(f)*.12+Math.sin(f)*.28,ease((v-.6)/.2));}}
  if(A.b0&&uu<A.ld)mix(p.x+A.b0[0],p.y+A.b0[1],p.z+A.b0[2],ease(uu/A.ld));}
function ballFollow0(p,dt){const M=p.M;M.R.updateMatrixWorld(true);const a=p.act&&p.act.k;
  if(a==='dnk'&&p.dsty){const A=p.act,uu=A.t/A.dur,u=dnkV(A),s=p.dsty,ang=p.f+(p.spinY||0);
    const t0=A.cine?0:A.ld||0,t1=A.cine?.55:.6;/* match: the toss starts after the crouch */if(s==='self'&&uu>=t0&&uu<t1){const r=handPos(M,true,new T.Vector3()),tu=(uu-t0)/(t1-t0),w=Math.sin(Math.PI*tu),sg=Math.sign(rimX(p.team));if(!A.cine&&tu<.25)r.lerp(handPos(M,false,new T.Vector3()),.5*(1-tu*4));if(tu>.49&&!A.bh){A.bh=1;SFX.bounce();}B.x=lerp(r.x,sg*(BBX-BR-.05),w);B.y=lerp(r.y,RIMY+.75,w)+Math.sin(Math.PI*w)*.25;B.z=lerp(r.z,0,w);return;}
    if(!(A.ld&&uu<A.ld)){if((s==='btl'||s==='g360')&&u<.6){const v=u/.6,sd=.28-.56*v;B.x=p.x+Math.sin(ang)*.12+Math.cos(ang)*sd;B.z=p.z+Math.cos(ang)*.12-Math.sin(ang)*sd;B.y=p.y+M.legL*.6-Math.sin(v*Math.PI)*.12;return;}
    if(s==='back'&&u<.6){const sd=.3-.6*(u/.6);B.x=p.x-Math.sin(ang)*.22+Math.cos(ang)*sd;B.z=p.z-Math.cos(ang)*.22-Math.sin(ang)*sd;B.y=p.y+M.legL+.3;return;}
    if(s==='back'){const l=handPos(M,false,new T.Vector3());B.x=l.x;B.y=l.y+.08;B.z=l.z;return;}}
    if(s==='one'||s==='wind'||s==='w360'||s==='cradle'||s==='btl'||s==='g360'||s==='elbow'){const r=handPos(M,true,new T.Vector3());B.x=r.x;B.y=r.y+.08;B.z=r.z;return;}}
  if(a==='gather'||a==='shoot'||a==='pass'||a==='dnk'||a==='hang'||a==='lay'||a==='upd'||a==='ttoss'||a==='meteor'||a==='kfd'){const ly=a==='lay'||(a==='upd'&&p.act.t/p.act.dur>=.38)||a==='ttoss';const r=handPos(M,!ly||a!=='upd',new T.Vector3());const l=ly?r:handPos(M,false,new T.Vector3());
    B.x=(r.x+l.x)/2;B.y=(r.y+l.y)/2+(ly?.1:.05);B.z=(r.z+l.z)/2;if(a==='gather'||a==='pass'){B.x+=Math.sin(p.f)*.12;B.z+=Math.cos(p.f)*.12;}if(a==='shoot'||a==='dnk'||a==='hang'){B.y+=.08;}if(a==='kfd'){const g=p.f+(p.spinY||0),w=p.y>.02?.04:.12;B.x+=Math.sin(g)*w;B.z+=Math.cos(g)*w;}return;}
  if(p.stun>0){B.x=p.x+Math.sin(p.f)*.3;B.z=p.z+Math.cos(p.f)*.3;B.y=.9;return;}
  const right=p.cross>0,h=handPos(M,right,new T.Vector3()),fw=.22+p.spd*.03;
  const prev=Math.cos(B.dph),ps=Math.sin(B.dph);B.dph+=dt*(7.2+p.spd*.75);const c=Math.cos(B.dph);if((prev<0)!==(c<0))sbPlay('dribble',.5*vAt(B.x,B.z),.95+Math.random()*.1);else if((ps<0)!==(Math.sin(B.dph)<0))sbPlay('pat',.16*vAt(B.x,B.z),.9+Math.random()*.2);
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
const SHOTK={kfd:1,gather:1,shoot:1,lay:1,dnk:1,hang:1,upd:1,meteor:1,drive:1};
function shotLive(dt){const o=B.own,k=o&&o.act&&o.act.k;if(!k||!SHOTK[k])return false;G.bzW=(G.bzW||0)+dt;return G.bzW<3;}
function setAct(p,k,extra){p.act=Object.assign({k,t:0,dur:ACTDUR[k]},extra||{});}
function startGather(p){if(!canAct(p)||!has(p))return false;p.sure=false;
  /* mobile-style meter: fills once, green zone fixed near the top */
  const c3=G.mode==='3pt'?G.C.rack:-1,spd=c3>=0?rnd(1.02,1.25)+c3*.06:rnd(.88,1.15);setAct(p,'gather',{spd,gz:c3>=0?rnd(.62,.9):rnd(GZ-.1,GZ+.08)});p.act.dur=ACTDUR.gather/spd;/* a little different every shot */p.vx*=.3;p.vz*=.3;contestCue(p,.35);return true;}
function shotWindow(p){const t3=isThree(p.x,p.z,p.team),s=t3?p.st.sh3:p.st.mid;let w=.03+s/1800;if(buffOn(p,'rain'))w*=2;if(buffOn(p,'fade')||buffOn(p,'snipe'))w*=1.3;if(stepOn(p))w*=2;if(buffOn(p,'dime')&&!mates(p).length)w*=1.5;return w;}
const stepOn=p=>buffOn(p,'step')&&p.sbT>0;
const IDEAL=.62;
const GZ=.8;/* green width: smaller from deep range and when a defender is close */
function greenW(p){if(p.act&&p.act.met)return METW;if(G.tut)return Math.min(.3,.075+(G.tutMiss||0)*.05)*(buffOn(p,'rain')?1.8:1);/* tutorial: a wide green that grows after each miss */if(G.phase==='ft')return (.03+p.st.sh3/1800)/ACTDUR.gather*.6;let wf=shotWindow(p)/ACTDUR.gather*(hum(p)?.65:1);const d=hyp(p.x-rimX(p.team),p.z);if(d>7.2)wf*=clamp(1-(d-7.2)*.12,.45,1);let c=0;for(const o of opp(p)){if(o.stun>0)continue;const od=d2(o,p);if(od<2.3)c=Math.max(c,1-od/2.3);}if(stepOn(p))c=0;if(G.mode==='3pt')wf*=.62*(1-.05*G.C.rack)*Math.max(.55,Math.pow(.88,p.g3||0));/* contest: narrower, shrinks each rack and with streaks */if(isThree(p.x,p.z,p.team)&&!G.mode)wf*=Math.max(.35,Math.pow(.72,p.g3||0));/* green 3s in a row shrink it */return wf*(1-.6*c);}
function gatherFill(a){return clamp(a.t/a.dur,0,1);}
function releaseGather(p){const a=p.act;if(!a||a.k!=='gather')return;if(a.met){releaseMeteor(p,a);return;}const off=Math.abs(gatherFill(a)-a.gz),wf=greenW(p),q=1-clamp(off*ACTDUR.gather/.42,0,1),green=off<wf;
  const fade=p.H.id==='kobe'||p.H.id==='durant'||p.sbT>0;p.g3=green&&isThree(p.x,p.z,p.team)?(p.g3||0)+1:0;setAct(p,'shoot',{q,green,fade,rel:false});if(p===G.me){if(G.tut){G.tutMiss=green?0:(G.tutMiss||0)+1;tutHit(green?'green':'late');}meterFlash(green,gatherFill(a)-a.gz,wf,p.g3);if(green&&grPlay()){cmStop(.04);CM.q=null;}}}
function startDrive(p,type){if(!canAct(p)||!has(p))return false;p.sure=false;const d=rimD(p);
  let max=type==='dnk'?(3.6+p.st.dnk/45):7.8;if(type==='dnk'&&buffOn(p,'fly'))max=8.2;if(type==='dnk'&&(buffOn(p,'stride')||p.flyArm&&(buffOn(p,'lift')||buffOn(p,'show'))))max=Math.max(max,7);if(type==='dnk'&&p.st.dnk<50)max=2.6;
  if(G.mode==='dunk')max=13;if(d>max){if(p===G.me)note(type==='dnk'?L('Xa quá, lại gần rổ hơn để úp','Too far, get closer to dunk'):L('Xa quá để lên rổ','Too far for a layup'));return false;}
  if(G.mode!=='dunk'){p.dsty=type!=='dnk'?null:p.flyArm&&buffOn(p,'show')?pick(Object.keys(SHOWD)):p.ctrl==='me'?gdPick(p):null;if(p.dsty&&p===G.me)note(LL(DST[p.dsty].n)+'!');}
  setAct(p,'drive',{type,dur:3});contestCue(p,.6);if(!G.online||G.host)fx('drv',p);else cmFx('drv',p);return true;}
/* Kobe only: K is his footwork fadeaway, all match long, near the rim: gather, half-turn step, stop, full spin on the floor, lean back and shoot.
   It can miss like the others' up-and-under; a make plays the slow-motion film (fx 'kfd') */
const KFMAX=5.6;
function startFade(p){if(!canAct(p)||!has(p))return false;const rx=rimX(p.team),d=rimD(p);
  if(d>KFMAX||isThree(p.x,p.z,p.team)){if(p===G.me)note(L('Xa quá, lại gần rổ hơn để fadeaway','Too far, get closer for the fadeaway'));return false;}
  const ux=(rx-p.x)/(d||1),uz=-p.z/(d||1),sd=p.cross>0?1:-1,fw=d>2.6?.45:-.1;/* half-turn step to the side */
  const ex=clamp(p.x+ux*fw-uz*sd*.6,-CL+.4,CL-.4),ez=clamp(p.z+uz*fw+ux*sd*.6,-CW+.4,CW-.4);
  p.sure=false;p.vx=p.vz=0;p.f=Math.atan2(rx-ex,-ez);setAct(p,'kfd',{sx:p.x,sz:p.z,ex,ez,sd,rel:false});squeakP(p,1.1);return true;}
function startMove(p,kind,ix,iz){if(!canAct(p)||!has(p)||p.cd.mv>0)return false;
  const rx=rimX(p.team);let fx=ix,fz=iz;if(!fx&&!fz){fx=rx-p.x;fz=-p.z;}const fl=hyp(fx,fz)||1;fx/=fl;fz/=fl;const px=-fz,pz=fx;
  let dx=0,dz=0,ex={};const side=p.cross>0?-1:1;
  if(kind==='spin'){dx=fx*1.7;dz=fz*1.7;ex.dir=angD(Math.atan2(fx,fz),p.f)>0?1:-1;p.f=Math.atan2(fx,fz);}
  else if(kind==='cross'){dx=px*side*1.25+fx*.45;dz=pz*side*1.25+fz*.45;ex.side=side;p.cross=-p.cross;}
  else if(kind==='btb'){dx=px*side*1.1+fx*.6;dz=pz*side*1.1+fz*.6;ex.side=side;p.cross=-p.cross;}
  else if(kind==='stepb'){const bx=p.x-rx,bz=p.z,bl=hyp(bx,bz)||1;const sl=buffOn(p,'step')?2.05:1.35;dx=bx/bl*sl;dz=bz/bl*sl;p.f=Math.atan2(-bx,-bz);p.sbT=buffOn(p,'step')?2.4:1.4;}
  setAct(p,kind,Object.assign({dx,dz,done:0,ank:false},ex));p.cd.mv=buffOn(p,'ankle')?.3:.75;squeakP(p,1.1);return true;}
function startJump(p){if(p.act||p.stun>0||p.y>0)return false;if(has(p))return false;setAct(p,'jump');return true;}
function startSteal(p){if(!canAct(p)||has(p)||p.cd.stl>0)return false;setAct(p,'steal');p.cd.stl=hum(p)?.75:1;
  if(G.host)doSteal(p);else netSend({k:'stl'});return true;}
function startPass(p,to){if(!canAct(p)||!has(p))return false;if(!to)to=bestPass(p,0,0);if(!to)return false;setAct(p,'pass',{to});if(G.host)doPass(p,to);else netSend({k:'pas',to:to.sid});return true;}
const ARMK={fly:1,lift:1,show:1};/* skills that load the next dunk */
function buffSet(p){const ab=p.H.ab;p.buff=ab.k;p.buffT=ab.dur+(p.ctrl==='net'?.3:0);p.flyArm=!!ARMK[ab.k];}
function useAbility(p){if(p.H.ab.k==='meteor')return startMeteor(p);if(p.cd.ab>0||p.stun>0)return false;const ab=p.H.ab;buffSet(p);if(G.tut){G.tutAb=1;tutHit('skill');}p.cd.ab=ab.cd;
  if(p===G.me){pop(LL(ab.n)+'!','#7df9ff');SFX.coin();if(G.online)netSend({k:'ab'});}return true;}
/* Secret player's F (25 Dec 2026): hold F for a red meter with a tiny green line, the same size from anywhere on the court.
   Green = the old Fire Meteor (leap, spin 360, flaming ball, shattered backboard, 10 points). Anything else is a miss. 1 minute cooldown either way.
   METW = half the green width (free throw is about .044 on a faster bar, a max-level three about .048), METD = seconds to fill the bar */
const METW=.016,METD=.8;
function startMeteor(p){if(p.ctrl==='ai'||p.stun>0||G.phase!=='live'||buzzed())return false;const me=p===G.me;
  if(p.cd.ab>0){if(me&&!(p.act&&(p.act.met||p.act.k==='meteor')))note(L('Thiên Thạch Lửa hồi chiêu: còn ','Fire Meteor ready in ')+Math.ceil(p.cd.ab)+L(' giây',' s'));return false;}
  if(!has(p)||p.y>.05||(p.act&&p.act.k!=='drive')){if(me)note(L('Cầm bóng rồi giữ F','Hold the ball, then hold F'));return false;}
  p.cd.ab=p.H.ab.cd;p.sure=false;setAct(p,'gather',{met:1,spd:ACTDUR.gather/METD,gz:rnd(.72,.9),dur:METD});p.vx*=.3;p.vz*=.3;contestCue(p,.35);return true;}
function releaseMeteor(p,a){const me=p===G.me,fr=running&&last&&!paused?clamp((performance.now()-last)/1000,0,.034)*TS:0,/* time since the last frame: the window is about one frame wide, so judge the real moment of release */off=clamp((a.t+(a.t<a.dur?fr:0))/a.dur,0,1)-a.gz;if(!has(p)||G.phase!=='live'){p.act=null;return;}
  if(Math.abs(off)<METW){p.act=null;setAct(p,'meteor',{rel:false});p.f=Math.atan2(rimX(p.team)-p.x,-p.z);fireT=Math.max(fireT,1.6);if(me){pop(L('THIÊN THẠCH LỬA!','FIRE METEOR!'),'#ff6a00');SFX.fire();}return;}
  p.f=Math.atan2(rimX(p.team)-p.x,-p.z);setAct(p,'shoot',{q:clamp(1-Math.abs(off)*1.6,.1,.9),green:false,fade:false,rel:false,mm:1});
  if(me)note((off<0?L('Thả hơi sớm! ','Too early! '):L('Thả hơi trễ! ','Too late! '))+L('Chờ 1 phút để thử lại','Try again in 1 minute'));}
function meteorRel(p){const rx=rimX(p.team),sg=Math.sign(rx),sx=B.x,sy=B.y,sz=B.z,d=hyp(p.x-rx,p.z),dur=clamp(.42+d*.04,.45,1),arc=.35+d*.035,tx=sg*(BBX-BR-.03),ty=RIMY+.55,tz=clamp(p.z*.04,-.2,.2);
  B.own=null;B.st='fly';B.lt=p;B.fl={sx,sy,sz,tx,ty,tz,dur,arc,t:0,made:true,p,pts:10,type:'m',three:false,bank:true,hit:null,clockLeft:G.clock};G.shot=24;
  fx('fireball',p);netSend({k:'fly',m:'sh',a:[sx,sy,sz,tx,ty,tz,dur,arc],t0:netNow()});}
/* AI defenders see a shot or drive coming and decide whether to jump */
/* dunk timing: a short crouch (ld) then the flight; contest dunks fly longer and get the slow-mo camera (cine) */
function dnkPlan(p,d){if(G.mode==='dunk'&&p.dsty)return{dur:(.8+d*.1)*(DST[p.dsty].air||1),ld:.2,cine:1};const base=Math.max(.5,.32+d*.09);return{dur:Math.max(base,GDK[p.dsty]||SHOWD[p.dsty]||0,p.flyArm&&buffOn(p,'lift')?.95:0),ld:.12,base,lift:p.flyArm&&buffOn(p,'lift')?.75:0};}
/* match dunks: the dunk button plays one of these at random, never the same one twice in a row (style: shortest flight in s) */
const SHOWD={s720:1.15,w360:1.05,g360:1.05};/* Bramah's F: show dunks, worth 3 */
const GDK={self:1,s360:.85,btl:.92,wind:.85,tom:.74};
function gdPick(p){const l=Object.keys(GDK).filter(s=>s!==p.gdLast);return p.gdLast=pick(l);}
function dnkV(a){const u=clamp(a.t/a.dur,0,1);return a.ld?clamp((u-a.ld)/(1-a.ld),0,1):u;}
function contestCue(p,delay){for(const o of opp(p)){if(o.ctrl!=='ai')continue;const D=diffOf(o);if(d2(o,p)<2.6&&Math.random()<D.cont)o.jumpAt=G.time+delay+D.react*(.6+Math.random()*.6);}}

function actStep(p,dt){const a=p.act;if(!a)return;if(a.remote){a.t=Math.min(a.dur,a.t+dt);return;}a.t+=dt;const u=clamp(a.t/a.dur,0,1),rx=rimX(p.team);
  switch(a.k){
  case'gather':if((p.ctrl==='ai'&&a.rel!=null&&a.t>=a.rel)||a.t>=a.dur)releaseGather(p);if(!has(p)&&p.act===a)p.act=null;return;
  case'shoot':{const jh=jumpH(p)*.85;p.y=jh*Math.sin(Math.PI*u);if(a.fade){const bx=p.x-rx,bz=p.z,bl=hyp(bx,bz)||1;p.x+=bx/bl*dt*.9;p.z+=bz/bl*dt*.9;}
    if(u>=.42&&!a.rel){a.rel=true;p.mm=!!a.mm;release(p,'j',a.q,a.green);}break;}
  case'kfd':{p.vx=p.vz=0;if(!has(p)&&!a.rel){p.act=null;p.y=0;return;}if(u<.2){const e=ease(u/.2);p.x=lerp(a.sx,a.ex,e);p.z=lerp(a.sz,a.ez,e);}if(u>=.3&&!a.sq){a.sq=1;squeakP(p,1.2);}if(u<.6){p.y=0;break;}
    const v=(u-.6)/.4,bx=p.x-rx,bz=p.z,bl=hyp(bx,bz)||1;if(!a.cue){a.cue=1;contestCue(p,.1);}p.y=jumpH(p)*.95*Math.sin(Math.PI*v);p.x=clamp(p.x+bx/bl*dt*1.35,-CL,CL);p.z=clamp(p.z+bz/bl*dt*1.35,-CW,CW);
    if(v>=.46&&!a.rel){a.rel=true;p.kf=true;release(p,'j',1,false);}break;}
  case'drive':{if(!has(p)){p.act=null;return;}const tx=rx-Math.sign(rx)*.1,dx=tx-p.x,dz=-p.z,d=hyp(dx,dz);
    const sp0=hyp(p.vx,p.vz);let take=a.type==='dnk'?2.3:a.type==='upd'?1.6:1.75;if(a.type==='dnk'&&p.flyArm&&buffOn(p,'fly'))take=Math.min(5.2,Math.max(2.3,d));if(a.type==='dnk'&&p.flyArm&&(buffOn(p,'lift')||buffOn(p,'show')))take=Math.max(take,Math.min(3.8,d));if(a.type==='dnk'&&buffOn(p,'stride'))take=Math.max(take,Math.min(4.2,d));if(a.type==='dnk'&&p.dsty==='ft')take=4.6;else if(a.type==='dnk'&&p.dsty&&G.mode!=='dunk')take=Math.max(take,2.9);
    if(d<=take+.05){const lx=rx-Math.sign(rx)*(a.type==='dnk'?.42:.55),lz=-p.z/(d||1)*.0+p.z*.12;
      if(a.type==='upd'){const sd=Math.abs(p.z)>.2?-Math.sign(p.z):(Math.random()<.5?1:-1);setAct(p,'upd',{sx:p.x,sz:p.z,ex:rx-Math.sign(rx)*.5,ez:sd*.75,rel:false});p.f=Math.atan2(dx,dz);return;}
      setAct(p,a.type,Object.assign({sx:p.x,sz:p.z,ex:lx,ez:lz,rel:false,dur:ACTDUR.lay},a.type==='dnk'?dnkPlan(p,d):{}));p.f=Math.atan2(dx,dz);if(a.type==='dnk'){const A=p.act;A.m0=clamp(sp0*A.dur/Math.max(.3,hyp(A.ex-A.sx,A.ez-A.sz)),.6,2.9);contestCue(p,.05+(A.base?A.dur-A.base:0));/* a longer flight must not make defenders jump early */actStep(p,dt);/* no frozen frame at take-off */}return;}
    const sp=Math.max(6.6,spdOf(p)*1.12);p.vx=dx/d*sp;p.vz=dz/d*sp;p.f=lerpA(p.f,Math.atan2(dx,dz),1-Math.exp(-dt*12));if(a.t>2.6)p.act=null;break;}
  case'lay':p.x=lerp(a.sx,a.ex,ease(u));p.z=lerp(a.sz,a.ez,ease(u));p.vx=p.vz=0;p.y=(jumpH(p)+.25)*Math.sin(Math.PI*u);if(u>=.5&&!a.rel){a.rel=true;release(p,'l');}break;
  case'dnk':{const ld=a.ld||0,v=dnkV(a),top=Math.max(.7,RIMY+.12-p.H.h*1.27);a.top=top;
    /* keep the run-up speed through the plant and take-off, slowing to the rim (hermite, end speed 0) */const m0=a.m0==null?1.1:a.m0,hz=(u*u*u-2*u*u+u)*m0+3*u*u-2*u*u*u;p.x=lerp(a.sx,a.ex,hz);p.z=lerp(a.sz,a.ez,hz);p.vx=p.vz=0;
    /* one gravity arc: rises above the rim (contest) and comes down onto it */const Hp=top+(a.cine?.32:a.lift||(a.dur>.7?.2:0)),q=Math.sqrt(Math.max(0,1-top/Hp)),pk=1/(1+q),fl=Math.max(.05,(1-ld)*a.dur);a.vy=-Hp*2*(1-pk)/(pk*pk)/fl;
    p.y=u<ld?0:Hp*(1-((v-pk)/pk)*((v-pk)/pk));
    if(u>=1){if(p.dsty){p.f+=DST[p.dsty].turn||0;if(p.dsty==='wind'||p.dsty==='w360')p.M.aR.sh.rotation.x+=Math.PI*2;}if(!has(p)){setAct(p,'drop',{top:p.y});break;}const el=a.cine&&p.dsty==='elbow';setAct(p,'hang',{top:p.y,vy:a.vy||0,dur:a.cine?(el?1.15:.75):ACTDUR.hang,dip:el?.32:0,cine:a.cine});release(p,'d');}break;}
  case'hang':{const h=hoopOf(rx);/* the rim catches the fall: body sinks a little, bounces back */p.y=a.top+(a.vy||0)*.5*a.t*Math.exp(-7*a.t)-(a.dip||0)*ease(Math.min(1,u*3))-(h?Math.max(0,h.rb)*.45:0);if(u>=1)setAct(p,'drop',{top:p.y,dur:clamp(Math.sqrt(2*Math.max(.1,p.y)/9.8),.26,.5)});break;}
  case'land':p.vx*=.5;p.vz*=.5;break;
  case'drop':{p.y=a.top*(1-u*u);const v=p.tauntK&&posterTarget(p);if(v){const tx=v.x-Math.sin(v.f)*.55,tz=v.z-Math.cos(v.f)*.55,kk=Math.min(1,dt*9);p.x+=(tx-p.x)*kk;p.z+=(tz-p.z)*kk;}else{const bx=p.x-rx;p.x+=Math.sign(bx)*dt*.8;}
    if(u>=1){p.y=0;if(p.tauntK){const k=p.tauntK;p.tauntK=null;if(v){p.f=v.f+Math.PI;if(k==='tpat'){p.x=v.x-Math.sin(v.f)*1.2+Math.cos(v.f)*.55;p.z=v.z-Math.cos(v.f)*1.2-Math.sin(v.f)*.55;p.f=Math.atan2(-Math.cos(v.f),Math.sin(v.f));}}setAct(p,k);return;}setAct(p,'land',G.mode==='dunk'?{dur:.5}:null);return;}break;}
  case'tpat':case'tkick':case'ttoss':p.vx=p.vz=0;break;
  case'upd':{p.vx=p.vz=0;if(u<.38){p.y=0;if(!a.cue){a.cue=1;contestCue(p,.02);}}else{const v=(u-.38)/.62;p.x=lerp(a.sx,a.ex,ease(v));p.z=lerp(a.sz,a.ez,ease(v));p.y=(jumpH(p)+.2)*Math.sin(Math.PI*v);if(v>=.5&&!a.rel){a.rel=true;p.uad=true;release(p,'l');}}break;}
  case'spin':case'cross':case'btb':case'stepb':{const e=ease(u),de=e-a.done;a.done=e;p.x+=a.dx*de;p.z+=a.dz*de;p.vx=p.vz=0;
    if(a.k==='stepb')p.y=.18*Math.sin(Math.PI*u);if(u>=.45&&!a.ank){a.ank=true;if(G.host)ankleCheck(p,a.k);else netSend({k:'mv',m:a.k});}break;}
  case'jump':p.y=jumpH(p)*Math.sin(Math.PI*u);if(a.jb&&a.tgt&&!a.hit&&u<.4){const t=a.tgt,dx=t.x-p.x,dz=t.z-p.z,d=hyp(dx,dz);if(d>.7){const m=Math.min(d-.7,3.2*dt);p.x+=dx/d*m;p.z+=dz/d*m;}}if(a.jb&&u>=.4&&!a.hit){a.hit=1;jbHit(p,a.tgt,a.jb);}break;
  case'jrun':{const h=a.tgt;if(!h||B.own!==h||h.gone||G.phase!=='live'){p.act=null;return;}const dx=h.x-p.x,dz=h.z-p.z,d=hyp(dx,dz)||1;p.f=Math.atan2(dx,dz);
    if(d<1.05||a.t>1.2){p.vx*=.3;p.vz*=.3;p.act=null;jbArrive(p,h);return;}const sp=Math.max(6.4,spdOf(p)*1.25);p.vx=dx/d*sp;p.vz=dz/d*sp;break;}
  case'meteor':{p.vx=p.vz=0;p.y=u<.18?0:2.3*Math.sin(Math.PI*(u-.18)/.82);if(u>=.6&&!a.rel){a.rel=true;release(p,'m');}break;}
  case'steal':case'reach':p.vx*=.8;p.vz*=.8;break;}
  if(p.act===a&&a.t>=a.dur){p.act=null;if(p.y<.3)p.y=0;}}

function ankleCheck(p,kind){if(!has(p))return;const rx=rimX(p.team);let best=null,bd=2.5;for(const o of opp(p)){const d=d2(p,o);if(d<bd&&o.stun<=0&&front(p,o,rx,0)>-.2){bd=d;best=o;}}if(!best)return;
  let ch=.04+(p.st.hnd-75)/170-(best.st.stl-60)/300+({spin:.05,cross:.1,btb:.07,stepb:0}[kind]||0);if(best.act&&best.act.k==='steal')ch+=.3;if(best.ctrl==='ai'&&!G.online&&best.team!==G.me.team)ch*=1.25-DIFF[G.diff].cont*.35;
  if(buffOn(p,'ankle'))ch=.97;if(kind==='stepb'&&buffOn(p,'step'))ch=.75;if(Math.random()<ch){stunP(best,buffOn(p,'ankle')?1.8:1.25);p.box.ank++;fx('ankle',p);}}
function stunP(o,d){if(o.ctrl==='net'){netSend({k:'stun',w:o.sid,d});o.stun=d;o.stunMax=d;return;}o.stun=d;o.stunMax=d;o.act=null;o.vx=o.vz=0;}
function doSteal(o){const h=B.own;if(!h||h.team===o.team)return;const d=d2(o,h),H=hum(o);if(d>(H?2.1:1.7)||front(o,h,h.x,h.z)<(H?-.35:0))return;
  let ch=(H?.3:.18)+(o.st.stl-h.st.hnd)/200;if(h.act){if(h.act.k==='gather')ch+=.15;else if(['spin','cross','btb','stepb'].includes(h.act.k))ch*=H?.8:.5;else ch*=H?.55:.3;}
  if(o.ctrl==='ai'&&!G.online&&o.team!==G.me.team)ch*=[.6,.85,1,1.55][G.diff];if(h.ctrl==='ai'&&!G.online&&h.team!==G.me.team&&G.diff===3)ch*=.65;
  if(buffOn(o,'flash'))ch=Math.max(ch,.75);if(buffOn(o,'glass'))ch+=.12;if(buffOn(h,'tank'))ch=0;ch=G.tut?1:clamp(ch,0,H?.88:.8);
  if(Math.random()<ch){o.box.stl++;if(Math.random()<.7){setOwner(o);}else{setOwner(null);B.vx=(o.x-h.x)*2+rnd(-1,1);B.vz=(o.z-h.z)*2+rnd(-1,1);B.vy=2.2;B.lt=o;}h.act=null;G.shot=24;fx('steal',o);}
  else if(o.ctrl!=='net'){o.act=null;setAct(o,'reach');}}
function bestPass(p,ix,iz){let best=null,bs=-1e9;for(const m of mates(p)){const dx=m.x-p.x,dz=m.z-p.z,d=hyp(dx,dz);if(d<1)continue;const[o,od]=nearestOpp(m);let s=-d*.25+Math.min(od,4)*1.2+(9-hyp(m.x-rimX(p.team),m.z))*.3;
  if(ix||iz){s+=((dx*ix+dz*iz)/(d*(hyp(ix,iz)||1)))*6;}if(m.ctrl==='me')s+=1.5;for(const q of opp(p)){const t=clamp(((q.x-p.x)*dx+(q.z-p.z)*dz)/(d*d),0,1);if(hyp(p.x+dx*t-q.x,p.z+dz*t-q.z)<.8)s-=4;}if(s>bs){bs=s;best=m;}}return best;}
function doPass(p,to){if(!has(p)||!to)return;const d=d2(p,to),dur=clamp(d/15+.1,.18,.9);
  const tx=to.x+to.vx*dur,tz=to.z+to.vz*dur;let lob=false;for(const q of opp(p)){const dx=tx-p.x,dz=tz-p.z,dd=hyp(dx,dz)||1,t=clamp(((q.x-p.x)*dx+(q.z-p.z)*dz)/(dd*dd),0,1);if(hyp(p.x+dx*t-q.x,p.z+dz*t-q.z)<.7)lob=true;}
  B.own=null;B.st='pass';B.pa={sx:B.x,sy:B.y,sz:B.z,tx,tz,ty:1.25,dur:lob?dur*1.25:dur,arc:lob?1.6:.25+d*.02,t:0,from:p,to,chk:new Set()};B.lt=p;p.hold=0;
  netSend({k:'fly',m:'pa',a:[B.pa.sx,B.pa.sy,B.pa.sz,tx,1.25,tz,B.pa.dur,B.pa.arc],t0:netNow()});SFX.click();}

/* release: shot, layup or dunk. Host decides if it goes in */
function release(p,type,q,green){if(type!=='d')SFX.release();if(!G.host){if(p.ctrl==='me'){netSend({k:'rel',ty:type,q:q||0,g:green?1:0,x:p.x,z:p.z,u:p.uad?1:0,su:p.sure?1:0,kf:p.kf?1:0,mm:p.mm?1:0});p.uad=p.sure=p.kf=p.mm=false;if(type==='d'&&p.flyArm){p.flyArm=false;p.buffT=0;}}return;}doRel(p,type,q,green);}
function doRel(p,type,q,green){const kf=p.kf&&type==='j',mm=p.mm&&type==='j';p.kf=p.mm=false;if(!has(p))return;if(G.phase==='ft'&&G.FT&&G.FT.p===p){ftRel(p,type,q,green);return;}const rx=rimX(p.team),d=hyp(p.x-rx,p.z),three=type==='j'&&isThree(p.x,p.z,p.team),st=p.st;
  p.box.fga++;if(three)p.box.tpa++;
  if(type==='m'){meteorRel(p);return;}
  /* block */
  let blocker=null;if(type==='j'&&green&&hum(p)&&G.mode!=='3pt'&&(stepOn(p)||!opp(p).some(o=>o.stun<=0&&d2(o,p)<1.1)))p.sure=true;/* human green release = sure basket, unless smothered */
  const range=p.sure?-1:type==='d'?1.25:type==='l'?1.55:1.35;
  for(const o of opp(p)){const H=hum(o),al=!p.sure&&buffOn(o,'alien'),rg=range+(H?.45:0)+(al?1:0),jumping=(o.act&&o.act.k==='jump')||o.y>(H?.12:.25);if(!jumping||o.stun>0)continue;const od=d2(o,p);if(od>rg)continue;
    let ch=o.st.blk/100*(type==='d'?.32:type==='l'?.55:.5)*(1-od/rg*.6)*1.7*(H?1.35:1);if(front(p,o,rx,0)<-.3)ch*=H?.6:.4;if(p.uad||kf)ch*=.3;if(o.ctrl==='ai'&&!G.online&&o.team!==G.me.team)ch*=DIFF[G.diff].blk;if(p.ctrl==='ai'&&!G.online&&p.team!==G.me.team&&G.diff===3)ch*=.7;
    if(al)ch*=2;if(buffOn(p,'snipe')||type==='j'&&stepOn(p))ch=0;if(type==='d'&&p.flyArm)ch*=buffOn(p,'lift')||buffOn(p,'show')?0:.2;if(type==='d'&&buffOn(p,'quake'))ch=0;if(p.H.h-o.H.h>.15)ch*=.8;
    if(Math.random()<clamp(ch,0,H?.9:.85)){blocker=o;break;}}
  const arm=type==='d'&&p.flyArm&&p.buffT>0?p.buff:'';if(type==='d'&&p.flyArm){p.flyArm=false;p.buffT=0;}const uad=p.uad;p.uad=false;const sure=p.sure;p.sure=false;
  if(blocker){blocker.box.blk++;B.own=null;B.st='loose';B.lt=blocker;B.reb=true;const bx=p.x-rx,bz=p.z,bl=hyp(bx,bz)||1;B.vx=bx/bl*rnd(4,7)+rnd(-1.5,1.5);B.vz=bz/bl*rnd(4,7)+rnd(-2,2);B.vy=rnd(1,3.5);fx('block',blocker);G.shot=24;return;}
  /* make chance */
  let pr;if(type==='d')pr=.8+st.dnk/600;else if(type==='l')pr=.52+st.fin/260-Math.max(0,d-1.6)*.04+(uad?.06:0);
  else if(kf)pr=.6+st.mid/300-Math.max(0,d-2)*.025;/* Kobe's K: about as good as an up-and-under */
  else{if(d<2.3)pr=.42+st.fin/320;else if(three)pr=.1+st.sh3/215-Math.max(0,d-7.7)*.09;else pr=.2+st.mid/230-(d-2.3)*.012;pr*=hum(p)?.1+.8*(q||0):.25+.85*(q||0);if(green)pr+=.24;if(p.sbT>0)pr+=.06;}
  let cont=0;for(const o of opp(p)){const od=d2(o,p);if(od>2.3||o.stun>0)continue;let c=(1-od/2.3)*(type==='j'?.5:type==='l'?.38:.2);if(front(p,o,rx,0)<0)c*=.35;if(o.y>.2)c*=1.4;c*=.7+o.st.blk/330;cont=Math.max(cont,c);}
  if(uad||kf)cont*=.45;if(stepOn(p)&&type==='j')cont*=.15;if(buffOn(p,'fade'))cont*=.12;if(buffOn(p,'snipe'))cont*=.3;if(buffOn(p,'tank')&&type!=='j')cont*=.4;pr*=1-cont;
  if(buffOn(p,'rain')&&three)pr+=.18;if(buffOn(p,'snipe')&&!three&&type==='j')pr+=.25;if(buffOn(p,'quake')&&type==='d'||arm==='lift')pr=1;if(buffOn(p,'dime')&&type==='j'&&!mates(p).length)pr+=.12;
  if(p.ctrl==='ai'&&!G.online)pr*=diffOf(p).acc;if(p.passFrom&&p.passFrom!==p&&buffOn(p.passFrom,'dime')&&G.time-p.passT<6)pr+=.18;
  if(G.mode==='3pt'&&type==='j')pr=green?.78+st.sh3/600:Math.min(pr,.3);/* contest green can still rim out */pr=clamp(pr,.03,type==='j'&&green&&cont<.1?.98:.95);if(sure||G.tut&&type!=='j')pr=1;if(arm==='lift'||type==='d'&&buffOn(p,'quake'))pr=1;if(mm)pr=0;if(G.mode==='dunk'&&type==='d')pr=G.C.make?1:0;const made=Math.random()<pr;
  const pts=type==='j'&&three||arm==='show'?3:2;
  if(type==='d'){B.own=null;B.lt=p;p.box.dnk+=made?1:0;if(made){goNet(p,pts,'d');if(hum(p))posterize(p,rx,arm==='lift'?2.8:0);if(arm==='show')fx('show',p);if(buffOn(p,'quake')){for(const o of opp(p))if(o.stun<=0&&d2(o,p)<5)stunP(o,1.6);fx('quake',p);}}else{B.st='loose';B.reb=true;B.x=rx-Math.sign(rx)*.3;B.y=RIMY+.1;B.vx=-Math.sign(rx)*rnd(2,4);B.vz=rnd(-2,2);B.vy=rnd(2,3.5);SFX.rim();fx('rimout',p);}return;}
  /* flight */
  const sx=B.x,sy=B.y,sz=B.z;let tx=rx,ty=RIMY+.05,tz=0;
  const sgn=Math.sign(rx),side=Math.abs(p.z)>.15?Math.sign(p.z):(Math.random()<.5?1:-1);let bank=false,hit=null,seq=null;
  const wing=Math.abs(p.z)>(type==='l'?.35:1.1),bk=!uad&&!kf&&d>1&&Math.random()<(type==='l'?(wing?.6:0):three?(wing?.12:.05):wing&&d<6.8?.35:.15);/* bank shot: one of the normal outcomes of a shot */
  if(made&&bk){bank=true;tx=sgn*(BBX-BR-.03);ty=RIMY+rnd(.38,.55);tz=side*rnd(.18,.3);}
  else{const pl=shotPlan(p,type,made,d,q,cont,green,hum(p));tx=pl.t[0];ty=pl.t[1];tz=pl.t[2];seq=pl.seq;hit=pl.k;}
  const hook=uad&&made&&type==='l',dur=hook?.5:(type==='l'?.42:.62+d*.055)*(bank?.92:1),arc=hook?.8:type==='l'?.55:1.05+d*.08;
  B.own=null;B.st='fly';B.lt=p;B.fl={sx,sy,sz,tx,ty,tz,dur,arc,t:0,made,p,pts,type,three,bank,hit,seq,clockLeft:G.clock};
  netSend({k:'fly',m:'sh',a:[sx,sy,sz,tx,ty,tz,dur,arc],t0:netNow()});if(hook&&!G.mode)fx('uau',p);if(kf&&made&&!G.mode)fx('kfd',p);if(type==='j'&&!kf&&!G.mode)fx('rel',p);}
/* dunk ON someone: the defender is knocked flat, the dunker lands over them and taunts (humans only) */
function posterize(p,rx,far){let v=null,vd=far||1.55;for(const o of opp(p)){const od=d2(o,p);if(od<vd&&o.stun<=0){vd=od;v=o;}}if(!v)return;
  v.f=Math.atan2(rx-v.x,-v.z);const k=['tpat','tkick','ttoss'][Math.random()*3|0];
  if(v.ctrl==='net')netSend({k:'stun',w:v.sid,d:3.2,pz:1,f:+v.f.toFixed(2)});else{v.act=null;v.vx=v.vz=0;}v.stun=3.2;v.stunMax=3.2;v.poster=true;
  G.deadT=3.6;if(k==='ttoss')G.toss={p,t:0};fx('pz_'+k,p);}
function posterTarget(p){let v=null,vd=3;for(const o of opp(p)){const od=d2(o,p);if(o.poster&&od<vd){vd=od;v=o;}}return v;}
function tossStep(dt){const T0=G.toss;if(!T0)return;T0.t+=dt;const p=T0.p;
  if(T0.t>1.05&&T0.t<1.55){if(B.st!=='hold'||B.own!==p){B.own=p;B.st='hold';}}
  else if(T0.t>=1.55){G.toss=null;B.own=null;B.st='loose';B.reb=false;const a=p.f+(Math.random()<.5?1:-1)*rnd(.4,1);B.vx=Math.sin(a)*9;B.vz=Math.cos(a)*9;B.vy=6.5;SFX.bounce();}}
function goNet(p,pts,type){if(G&&!G.mode&&!G.ot&&B.fl&&B.fl.clockLeft!=null&&B.fl.clockLeft<1)setTimeout(()=>{if(G&&!G.done)fx('bzb',p);},450);if(type==='d')B.vy=-4;else if(!(B.vy<0))B.vy=-3;B.st='net';B.fl={t:0,dur:.32,x:rimX(p.team),p,pts,type};B.own=null;score(p,pts,type);}
function score(p,pts,type){if(G&&G.mode){const h=hoopOf(rimX(p.team));netKick(h,type==='d'?2.6:1.6);if(type==='d')h.shake=.6;contestScore(p,pts,type);return;}if(type==='ft'&&p){ftScore(p);return;}const team=p?p.team:0;G.score[team]+=pts;if(p){p.box.pts+=pts;p.box.fgm++;if(pts===3&&type!=='d')p.box.tpm++;if(p.passFrom&&G.time-p.passT<6&&p.passFrom.team===p.team&&p.passFrom!==p){p.passFrom.box.ast++;try{cmFx('ast',p.passFrom);}catch(_){}}p.passFrom=null;}
  const h=hoopOf(rimX(team));netKick(h,type==='d'||type==='m'?2.6:1.6);if(type==='d')h.shake=.6;
  fx(type==='m'?'meteor':type==='d'?'dunk':pts===3?'three':'make',p);if(G.ot){G.phase='over';G.overT=0;return;}G.phase='dead';G.deadT=1.7;G.nextTeam=1-team;}

/* ---------- movement ---------- */
function spdOf(p){let s=5.1*(.78+p.st.spd/350);if(buffOn(p,'stride'))s*=1.3;if(buffOn(p,'flash'))s*=1.4;if(buffOn(p,'tank'))s*=1.15;if(has(p))s*=.93;if(p.ctrl==='ai'&&G&&!G.online)s*=diffOf(p).spd;return s;}
const POSACT={kfd:1,meteor:1,upd:1,tpat:1,tkick:1,ttoss:1,lay:1,dnk:1,hang:1,drop:1,spin:1,cross:1,btb:1,stepb:1};
function moveStep(p,dt){if(p.ctrl==='net'){const k=1-Math.exp(-dt*14),sn=snapAt(p,35);if(sn){/* after a network hiccup the newest spot can be far away: glide there instead of teleporting */if(hyp(sn[1]-p.x,sn[3]-p.z)>.6){const k2=1-Math.exp(-dt*12);p.x+=(sn[1]-p.x)*k2;p.z+=(sn[3]-p.z)*k2;p.y+=(sn[2]-p.y)*k2;p.f=lerpA(p.f,sn[4],k2);}else{p.x=sn[1];p.y=sn[2];p.z=sn[3];p.f=sn[4];}netAct(p);}else{p.x+=(p.nx-p.x)*k;p.z+=(p.nz-p.z)*k;p.y+=(p.ny-p.y)*k;p.f=lerpA(p.f,p.nf,k);}{const cut=p.spd>3.4&&(p.nspd||0)<1.2;if(cut&&!p.cutOn&&p.y<=.05)squeakP(p,.85);p.cutOn=cut;}p.spd=lerp(p.spd,p.nspd||0,k);p.ph+=p.spd*dt*2.3;if(p.stun>0)p.stun-=dt;if(p.buffT>0)p.buffT-=dt;if(p.sbT>0)p.sbT-=dt;return;}
  for(const k in p.cd)if(p.cd[k]>0)p.cd[k]-=dt;if(p.buffT>0)p.buffT-=dt;if(p.sbT>0)p.sbT-=dt;
  if(p.stun>0){p.stun-=dt;p.vx=p.vz=0;p.spd=0;if(p.y>0)p.y=Math.max(0,p.y-dt*4);return;}
  const a=p.act&&p.act.k;
  if(!POSACT[a]){let wx=p.wx||0,wz=p.wz||0;{/* hard stop or sharp cut at speed: sneaker squeak */const sp=hyp(p.vx,p.vz),cut=sp>3.3&&p.y<=.05&&(hyp(wx,wz)<.5||wx*p.vx+wz*p.vz<-.2*sp*hyp(wx,wz));if(cut&&!p.cutOn)squeakP(p,p.ctrl==='ai'?.6:1);p.cutOn=cut;}if(a==='gather'||a==='shoot'||a==='pass'){wx*=.12;wz*=.12;}if(a==='steal'||a==='reach'){wx*=.3;wz*=.3;}
    if(a!=='drive'&&a!=='jrun'){const k=Math.min(1,dt*(p.y>0?2:9));p.vx+=(wx-p.vx)*k;p.vz+=(wz-p.vz)*k;}
    p.x+=p.vx*dt;p.z+=p.vz*dt;}
  p.x=clamp(p.x,-14.8,14.8);p.z=clamp(p.z,-8.2,8.2);
  p.spd=POSACT[a]?3:hyp(p.vx,p.vz);p.ph+=p.spd*dt*2.3;if(p.spd>4.5&&Math.random()<dt*.25)squeakP(p,.4);
  if(!a||a==='drive'){if(p.spd>.6&&!(p.guard&&p.spd<3))p.f=lerpA(p.f,Math.atan2(p.vx,p.vz),1-Math.exp(-dt*10));
    else if(p.face!=null)p.f=lerpA(p.f,p.face,1-Math.exp(-dt*8));}}
/* LeBron's F: whoever stands in the way of the running ball handler goes down (each opponent once per 6 s) */
function tankHit(a,b){if(!G.host||G.phase!=='live'||a.team===b.team||!has(a)||!buffOn(a,'tank')||a.spd<3||b.stun>0||G.time<(b.bowlT||0))return;b.bowlT=G.time+6;stunP(b,1.2);fx('bowl',a);}
function separate(){const ps=G.ps;for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){const a=ps[i],b=ps[j];if(a.gone||b.gone||a.poster||b.poster)continue;const dx=b.x-a.x,dz=b.z-a.z,d=hyp(dx,dz),r=.36*(a.M.sc+b.M.sc);
  if(d<r&&d>1e-4&&Math.abs(a.y-b.y)<1){const push=(r-d)/2,nx=dx/d,nz=dz/d;const am=a.ctrl==='net'||POSACT[a.act&&a.act.k]?0:1,bm=b.ctrl==='net'||POSACT[b.act&&b.act.k]?0:1;
    tankHit(a,b);tankHit(b,a);if(buffOn(a,'tank')&&has(a)){b.x+=nx*push*2;b.z+=nz*push*2;continue;}if(buffOn(b,'tank')&&has(b)){a.x-=nx*push*2;a.z-=nz*push*2;continue;}
    const s=am+bm||1;a.x-=nx*push*2*am/s;a.z-=nz*push*2*am/s;b.x+=nx*push*2*bm/s;b.z+=nz*push*2*bm/s;}}}

/* ---------- ball (host) ---------- */
let rimSndT=0;
function ballStep(dt){rimSndT-=dt;
  if(B.st==='hold'&&B.own){ballFollow(B.own,dt);return;}
  if(B.st==='fly'){const f=B.fl;f.t+=dt;const u=Math.min(1,f.t/f.dur);B.x=lerp(f.sx,f.tx,u);B.z=lerp(f.sz,f.tz,u);B.y=lerp(f.sy,f.ty,u)+4*f.arc*u*(1-u);
    B.vx=(f.tx-f.sx)/f.dur;B.vz=(f.tz-f.sz)/f.dur;B.vy=(f.ty-f.sy)/f.dur+4*f.arc*(1-2*u)/f.dur;
    if(u>=1){const rx=rimX(f.p.team);
      if(f.bank){/* off the glass and down into the rim */f.bank=false;SFX.board();if(f.made&&f.type!=='m'&&f.p===G.me)pop(L('ĐẬP BẢNG VÀO!','OFF THE GLASS!'),'#8fe3ff');if(f.type==='m')fx('shatter',f.p);const h=hoopOf(rx);if(h)h.shake=Math.max(h.shake||0,.25);
        Object.assign(f,{sx:B.x,sy:B.y,sz:B.z,tx:rx-Math.sign(rx)*.03,ty:RIMY+.02,tz:B.z*.15,t:0,dur:.24,arc:.04});netSend({k:'fly',m:'sh',a:[f.sx,f.sy,f.sz,f.tx,f.ty,f.tz,f.dur,f.arc],t0:netNow()});return;}
      if(f.seq&&f.seq.length){/* next hop of a rattle, roll or glass bounce */const n=f.seq.shift();hitFx(n.ev,rx);
        Object.assign(f,{sx:B.x,sy:B.y,sz:B.z,tx:n.tx,ty:n.ty,tz:n.tz,t:0,dur:n.dur,arc:n.arc});netSend({k:'fly',m:'sh',a:[f.sx,f.sy,f.sz,f.tx,f.ty,f.tz,f.dur,f.arc],t0:netNow(),s:n.ev});return;}
      if(f.made){goNet(f.p,f.pts,f.type);}
      else if(f.hit==='air'){B.st='loose';B.reb=true;B.noIn=.9;G.shot=24;fx('airball',f.p);}
      else{/* hand the ball to real physics right at the rim or glass so it bounces off naturally */B.st='loose';B.reb=true;B.noIn=.9;G.shot=24;netKick(hoopOf(rx),.4);fx('miss',f.p);
        const sp=hyp(B.vx,B.vz);if(sp>9){B.vx*=9/sp;B.vz*=9/sp;}B.vz+=rnd(-.4,.4);}}return;}
  if(B.st==='net'){const f=B.fl;f.t+=dt;const k=1-Math.exp(-dt*16);B.x+=(f.x-B.x)*k;B.z+=(0-B.z)*k;if(!(B.vy<0))B.vy=-2.4;B.vy+=(-2.9-B.vy)*Math.min(1,dt*7);B.y=Math.min(B.y,RIMY)+B.vy*dt;
    if(B.y<=RIMY-.62||f.t>.6){B.st='loose';B.vx=-Math.sign(f.x)*.6;B.vz=rnd(-.3,.3);B.reb=false;}return;}
  if(B.st==='pass'){const a=B.pa;a.t+=dt;const u=Math.min(1,a.t/a.dur);B.x=lerp(a.sx,a.tx,u);B.z=lerp(a.sz,a.tz,u);B.y=lerp(a.sy,a.ty,u)+4*a.arc*u*(1-u);
    for(const o of opp(a.from)){if(o.stun>0||a.chk.has(o)||buffOn(a.from,'dime'))continue;if(hyp(o.x-B.x,o.z-B.z)<(hum(o)?.95:.7)&&B.y<o.y+o.H.h+.45){a.chk.add(o);let ch=o.st.stl/(hum(o)?230:320);if(o.ctrl==='ai'&&!G.online&&o.team!==G.me.team)ch*=[.4,.75,1,1.75][G.diff];if(buffOn(o,'flash'))ch=Math.max(ch,.6);
      if(Math.random()<ch){o.box.stl++;setOwner(o);G.shot=24;fx('steal',o);return;}}}
    if(u>=1){const to=a.to;if(!(to.gone||to.stun>0))SFX.catch();if(to.gone||to.stun>0){B.st='loose';B.vx=(a.tx-a.sx)/a.dur*.5;B.vz=(a.tz-a.sz)/a.dur*.5;B.vy=0;}else{setOwner(to);to.passFrom=a.from;to.passT=G.time;}}return;}
  /* loose ball */
  if(B.noIn>0)B.noIn-=dt;const py=B.y;B.vy-=9.8*dt;B.x+=B.vx*dt;B.y+=B.vy*dt;B.z+=B.vz*dt;
  if(B.y<BR){B.y=BR;if(B.vy<-1.2){B.vy=-B.vy*.68;if(B.vy>1.2)sbPlay('dribble',Math.min(.7,B.vy*.13)*vAt(B.x,B.z),1);}else B.vy=0;B.vx*=.88;B.vz*=.88;
    if(G.phase==='live'&&(Math.abs(B.x)>CL+.05||Math.abs(B.z)>CW+.05))outOfBounds();}
  if(B.vy===0&&B.y<=BR){B.vx*=1-Math.min(1,dt*1.4);B.vz*=1-Math.min(1,dt*1.4);}
  for(const s of[1,-1]){const bx=s*BBX;if(Math.abs(B.z)<.9+BR&&B.y>2.9-BR&&B.y<3.95+BR&&Math.abs(B.x-bx)<BR+.03&&s*B.vx>0){B.x=bx-s*(BR+.03);B.vx=-B.vx*.55;SFX.board();hoopOf(bx).lastHit=performance.now();}
    const cx=s*RIMX,hx=B.x-cx,hz=B.z,hl=hyp(hx,hz)||1e-4,qx=cx+hx/hl*RIMR,qz=hz/hl*RIMR,dx=B.x-qx,dy=B.y-RIMY,dz=B.z-qz,dl=hyp(dx,dy,dz);
    if(dl<BR+.02&&dl>1e-4){const nx=dx/dl,ny=dy/dl,nz=dz/dl;B.x=qx+nx*(BR+.021);B.y=RIMY+ny*(BR+.021);B.z=qz+nz*(BR+.021);const vn=B.vx*nx+B.vy*ny+B.vz*nz;if(vn<0){B.vx-=1.55*vn*nx;B.vy-=1.55*vn*ny;B.vz-=1.55*vn*nz;if(rimSndT<=0){SFX.rim();rimSndT=.15;const h=hoopOf(cx);h.lastHit=performance.now();h.rbv+=Math.min(.5,-vn*.12);}}}
    if(py>=RIMY&&B.y<RIMY&&hl<RIMR-.06&&B.vy<0&&G.phase==='live'&&!(B.noIn>0)){const team=s>0?0:1;const lt=B.lt&&B.lt.team===team?B.lt:G.ps.find(q=>q.team===team);if(lt){B.vx*=.2;B.vz*=.2;goNet(lt,2,'t');return;}}}
  if(G.phase!=='live'||G.duel)return;
  let best=null,bd=.8;for(const p of G.ps){if(p.gone||p.stun>0||p.cd.grab>0)continue;const a=p.act&&p.act.k;if(a==='dnk'||a==='hang'||a==='lay'||a==='upd'||a==='shoot'||a==='drop'||a==='meteor'||a==='kfd')continue;
    const d=hyp(p.x-B.x,p.z-B.z);if(buffOn(p,'glass')&&B.reb&&d<4&&B.y<4.2){B.vx+=(p.x-B.x)*dt*6;B.vz+=(p.z-B.z)*dt*6;}
    if(d<bd&&B.y<p.y+p.H.h*1.24&&B.y>p.y-.3){bd=d;best=p;}}
  if(best){SFX.catch();if(B.reb){best.box.reb++;B.reb=false;}if(G.poss!==best.team)G.shot=24;G.poss=best.team;setOwner(best);best.act=best.act&&best.act.k==='jump'?best.act:null;}}
function outOfBounds(){if(G.mode)return;const lt=B.lt;const team=lt?1-lt.team:1-G.poss;fx('out',null);G.phase='dead';G.deadT=1.1;G.nextTeam=team;G.nextX=B.x;G.nextZ=B.z;B.vx=B.vz=0;}
function teleport(p,x,z){p.sb=null;p.ab=null;p.tpT=fNow();p.tpX=x;p.tpZ=z;p.x=p.nx=x;p.z=p.nz=z;p.vx=p.vz=0;p.act=null;if(p.ctrl==='net')netSend({k:'tp',w:p.sid,x,z});}
function inbound(team,x,z){const tm=G.ps.filter(p=>p.team===team&&!p.gone);if(!tm.length){G.phase='live';return;}
  let rec=tm[0];const me=tm.find(p=>p.ctrl==='me');if(G.online)rec=pick(tm);else if(me&&Math.random()<.7)rec=me;else rec=pick(tm);
  const hx=rimX(1-team);if(x==null){x=hx-Math.sign(hx)*1.4;z=rnd(-1.6,1.6);}else{x=clamp(x,-13.5,13.5);z=clamp(z,-7,7);}
  teleport(rec,x,z);rec.f=Math.atan2(rimX(team)-x,-z);setOwner(rec);G.shot=24;G.poss=team;G.phase='live';B.reb=false;G.nextX=G.nextZ=null;}

/* ---------- rules ---------- */
function rules(dt){
  if(G.tut){tutRules(dt);return;}
  if(G.phase==='intro'){G.introT-=dt;if(G.introT<=0){G.phase='live';SFX.whistle();}return;}
  if(G.phase==='dead'){G.deadT-=dt;if(G.deadT<=0)inbound(G.nextTeam,G.nextX,G.nextZ);return;}
  if(G.phase==='ft'){ftTick(dt);return;}
  if(G.phase==='over'){G.overT+=dt;if(G.overT>(G.hsEnd||2.4)&&!G.done)finish();return;}
  if(G.phase!=='live')return;
  if(!G.ot)G.clock=Math.max(0,G.clock-dt);
  if(B.own&&!G.ot||B.own&&G.ot){G.poss=B.own.team;G.shot-=dt;if(G.shot<=0){const o=B.own;fx('clock',o);G.phase='dead';G.deadT=1.2;G.nextTeam=1-o.team;G.nextX=o.x;G.nextZ=o.z;setOwner(null);B.vx=B.vz=0;B.vy=1;}}
  if(G.clock<=0&&!G.ot&&B.st!=='fly'&&B.st!=='net'&&!shotLive(dt)){if(G.score[0]!==G.score[1]){G.phase='over';G.overT=0;fx('final',null);}else{G.ot=true;G.bzW=0;fx('ot',null);}}}

/* ---------- effects and pop-ups (host sends them to everyone) ---------- */
function fx(kind,p,remote){if(!remote&&G&&G.online&&G.host)netSend({k:'fx',m:kind,w:p?p.sid:''});const nm=p?p.H.n:'';const mine=p&&G&&p.team===G.me.team;try{cmFx(kind,p);}catch(_){}try{cwFx(kind,p);}catch(_){}if(G&&G.tut&&p===G.me){tutHit('fx:'+kind);if(kind==='dunk'&&G.tutAb)tutHit('fdunk');}
  switch(kind){
  case'make':sbPlay('swish',.6,1);crowd.cheer(1.2);SFX.cheer();note((mine?'+2 ':'')+nm);break;
  case'three':sbPlay('swish',.65,1);crowd.cheer(3);SFX.cheer(true);pop(L('3 ĐIỂM!','THREE!'),'#ffd23f');note('+3 '+nm);break;
  case'dunk':SFX.slam();sbPlay('rattle',.4,1);crowd.cheer(3.5);SFX.cheer(true);pop(L('ÚP RỔ!','SLAM DUNK!'),'#ff7a1a');note(nm);shake=.5;break;
  case'block':SFX.slam();SFX.ooh();crowd.cheer(2);pop(L('CHẶN BÓNG!','BLOCKED!'),'#5aa0ff');note(nm);break;
  case'steal':SFX.steal();crowd.cheer(1.5);pop(L('CƯỚP BÓNG!','STOLEN!'),'#3dff7a');note(nm);break;
  case'hezi':SFX.ooh();crowd.cheer(3);SFX.cheer(true);pop(L('HEZI! NGÃ LĂN RA SÀN!','HEZI! ON THE FLOOR!'),'#ff5ad5');note(nm);try{cmFx('ankle',p);}catch(_){}break;
  case'jbmiss':if(p&&G&&p===G.me)note(L('Nhảy lên nhưng không chặn được!','Jumped, but no block!'));else if(p&&G&&G.me&&p.team!==G.me.team)note(nm+L(' nhảy chặn hụt!',' jumped and missed!'));break;
  case'foul':SFX.foul();SFX.ooh();crowd.cheer(1);pop(L('PHẠM LỖI!','FOUL!'),'#ffef5a');note(nm+L(' được ném phạt 2 quả',' gets 2 free throws'));if(p&&G){G.ftP=p;refShow(rimX(p.team),p.x);}break;
  case'ft1':sbPlay('swish',.6,1);crowd.cheer(1.2);SFX.cheer();note('+1 '+nm);break;
  case'ankle':SFX.ooh();crowd.cheer(3);SFX.cheer(true);pop(L('BẺ CỔ CHÂN!','ANKLES BROKEN!'),'#ff5ad5');note(nm);break;
  case'rimout':SFX.rim();note(L('Úp trượt!','Missed dunk!'));break;
  case'pz_tpat':case'pz_tkick':case'pz_ttoss':shake=.8;SFX.ooh();crowd.cheer(4);setTimeout(()=>{if(G)pop(L('ÚP LÊN ĐẦU!','POSTERIZED!'),'#ff3d6e');},650);if(p&&p.ctrl!=='net'){p.tauntK=kind.slice(3);}
    if(p)note(nm+' · '+({pz_tpat:L('xoa đầu đối thủ','pats their head'),pz_tkick:L('đạp nhẹ đối thủ','gives them a nudge'),pz_ttoss:L('ném bóng đi chỗ khác','tosses the ball away')})[kind]);break;
  case'fireball':fireT=Math.max(fireT,2.2);SFX.fire();break;
  case'shatter':shatterBoard(p?rimX(p.team):RIMX);SFX.shatter();shake=1.1;crowd.cheer(5);break;
  case'meteor':SFX.cheer(true);crowd.cheer(6);pop(L('BỂ BẢNG! +10 ĐIỂM','BACKBOARD SMASHED! +10'),'#ff6a00');note('+10 '+nm);break;
  case'c3make':case'c3money':{const m2=kind==='c3money';sbPlay('swish',.6,1);if(remote&&p)netKick(hoopOf(rimX(p.team)),1.6);crowd.cheer(m2?2:1);SFX.cheer();SFX.coin();pop(m2?L('BÓNG VÀNG ','MONEY BALL ')+'+2':'+1',m2?'#8fb8ff':'#3dff7a');break;}
  case'dlead':case'dtie':crowd.cheer(3);SFX.cheer(true);if(p)note(kind==='dtie'?L('Đang hòa điểm!','Scores are level!'):duelNm(p)+L(' vượt lên dẫn trước!',' takes the lead!'));break;
  case'miss':break;
  case'airball':SFX.ooh();crowd.cheer(.6);pop(L('BÓNG BAY!','AIRBALL!'),'#c9ced8');note(L('Ném hụt cả vành','Missed everything'));break;
  case'out':SFX.whistle();note(L('Bóng ra ngoài','Out of bounds'));break;
  case'clock':SFX.buzzer();note(L('Hết 24 giây!','Shot clock violation!'));break;
  case'final':if(!(bzT>0))SFX.buzzer();crowd.cheer(3);SFX.cheer(true);pop(L('HẾT GIỜ!','FINAL!'),'#fff');break;
  case'uau':if(p){const rx=rimX(p.team);const ez=p.act&&p.act.k==='upd'?p.act.ez:null;UAU={g:G,p,t:0,sd:ez?Math.sign(ez):Math.abs(p.z)>.2?Math.sign(p.z):1,rx};}SFX.ooh();crowd.cheer(4);SFX.cheer(true);pop(L('MÓC RỔ UP AND UNDER!','UP AND UNDER!'),'#3de0ff');note(nm);break;
  case'kfd':if(p)UAU={g:G,p,t:0,k:'f',x:.6,sd:Math.abs(p.z)>.2?Math.sign(p.z):1,rx:rimX(p.team)};SFX.ooh();crowd.cheer(4);SFX.cheer(true);pop('KOBE! FADEAWAY!','#c9a6ff');note(nm);break;
  case'bowl':SFX.slam();SFX.ooh();crowd.cheer(2.5);shake=Math.max(shake,.35);pop(L('HÚC VĂNG!','RUN OVER!'),'#ff5a3d');note(nm);break;
  case'quake':SFX.slam();shake=1.1;crowd.cheer(4);if(p)quakeFx(p.x,p.z);pop(L('ĐỘNG ĐẤT!','EARTHQUAKE!'),'#ffb13d');note(nm);break;
  case'show':crowd.cheer(5);SFX.cheer(true);pop(L('MÀN TRÌNH DIỄN! +3','WHAT A SHOW! +3'),'#ff5ad5');note('+3 '+nm);break;
  case'bzb':crowd.cheer(6);SFX.cheer(true);pop(L('NÉM KỊP GIỜ!','BUZZER BEATER!'),'#ff3d3d');break;
  case'ot':SFX.whistle();pop(L('HÒA! Ai ghi trước sẽ thắng','TIED! Next basket wins'),'#ffd23f');break;}}
let shake=0;

/* ---------- AI ---------- */
const SPOTS={1:[[7.2,0]],2:[[7,1.2],[5.4,-4.7]],3:[[7.2,0],[5.6,4.8],[5.6,-4.8]],5:[[7.4,0],[5.8,4.9],[5.8,-4.9],[1.3,6.4],[2.3,-2.4]]};
function steer(p,tx,tz,fast){const dx=tx-p.x,dz=tz-p.z,d=hyp(dx,dz);if(d<.25){p.wx=p.wz=0;return d;}const s=spdOf(p)*(fast&&d>4?1.22:1)*Math.min(1,d/1.2);p.wx=dx/d*s;p.wz=dz/d*s;return d;}
function aiTick(p,dt){p.wx=p.wz=0;p.guard=false;p.face=null;if(p.stun>0||!G||G.phase==='over'||G.phase==='ft')return;const D=diffOf(p);
  if(p.jumpAt&&G.time>=p.jumpAt){p.jumpAt=0;const s=B.own||(B.fl&&B.fl.p);if(s&&s.team!==p.team&&d2(p,s)<2.9)startJump(p);}
  /* offline bots also use the J block run-in on a human ball handler (one bot at a time, every 4 s at most) */
  if(!G.online&&!G.mode&&G.phase==='live'&&!p.act&&B.own&&B.own.team!==p.team&&hum(B.own)&&G.time>(G.jbAiT||0)&&d2(p,B.own)<3.2){const r=([.05,.09,.13,.18][G.diff]||.09)*(B.own.act&&B.own.act.k==='gather'?6:1);if(Math.random()<dt*r&&startJBlock(p))G.jbAiT=G.time+4;}
  if(p.act&&p.act.k!=='drive')return;if(G.phase!=='live'){const rx=rimX(p.team),sp=SPOTS[G.fmt][p.idx%SPOTS[G.fmt].length];steer(p,rx-Math.sign(rx)*sp[0]*1.3,sp[1]*.8);return;}
  if(has(p)){aiHandler(p,dt,D);return;}
  const rx=rimX(p.team),sg=Math.sign(rx);
  /* loose ball: two closest players of each team go for it */
  if(B.st==='loose'||(B.st==='fly'&&B.fl&&!B.fl.made&&B.fl.t>B.fl.dur*.5)){const tm=G.ps.filter(q=>q.team===p.team&&!q.gone).sort((a,b)=>d2(a,B)-d2(b,B));
    if(tm.indexOf(p)<2){const tx=B.st==='fly'?B.fl.tx-Math.sign(B.fl.tx)*.9:B.x+B.vx*.3,tz=B.st==='fly'?B.fl.tz:B.z+B.vz*.3;steer(p,tx,tz,true);
      if(B.st==='loose'&&B.y>1.7&&B.y<p.H.h+jumpH(p)+1&&B.vy<1&&d2(p,B)<1.3&&Math.random()<dt*8)startJump(p);return;}}
  const offense=(B.own&&B.own.team===p.team)||(B.st==='pass'&&B.pa.from.team===p.team)||(B.st!=='hold'&&B.st!=='pass'&&G.poss===p.team);
  /* skills made for defence */if(!offense&&(p.H.ab.k==='alien'||p.H.ab.k==='glass')&&p.buff==null&&p.cd.ab<=0&&B.own&&rimD(B.own)<9&&Math.random()<dt*.3)useAbility(p);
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
  if(p.buff==null&&p.cd.ab<=0&&p.H.ab.k!=='alien'&&p.H.ab.k!=='glass'&&Math.random()<.08)useAbility(p);
  const lane=!opp(p).some(o=>{const t=clamp(((o.x-p.x)*(rx-p.x)+(o.z-p.z)*(-p.z))/(dr*dr||1),0,1);return t>0&&t<1&&hyp(p.x+(rx-p.x)*t-o.x,p.z-p.z*t-o.z)<.9;});
  if(dr<2.8){if(st.dnk>68&&startDrive(p,'dnk'))return;if(startDrive(p,'lay'))return;}
  if(dr<5.2&&(lane||st.fin>90)&&Math.random()<.55){if(startDrive(p,st.dnk>78&&Math.random()<.7?'dnk':'lay'))return;}
  let want=three?(st.sh3-58)/32:(dr>2.5&&dr<TPR?(st.mid-55)/45:-1);if(open)want+=.4;else want-=.6;if(dr>8.3)want-=1.2;if(G.shot<4)want+=1.5;if(buffOn(p,'rain')&&three)want+=.8;if(stepOn(p))want+=1.3;else if(buffOn(p,'step')&&def&&dd<2&&p.cd.mv<=0){startMove(p,'stepb',0,0);return;}
  if(want>.25&&Math.random()<.3+want*.25&&p.hold>.7){if(startGather(p)){p.act.rel=p.act.gz*p.act.dur+gauss()*D.sig/p.act.spd;}return;}
  if(def&&inFront&&dd<1.7&&p.cd.mv<=0&&Math.random()<D.move){startMove(p,pick(['spin','cross','btb','cross','stepb']),rx-p.x,-p.z);return;}
  if(G.fmt>1&&((p.hold>2.6&&Math.random()<.5)||(!open&&Math.random()<.3))){if(startPass(p,bestPass(p,0,0)))return;}
  if(G.shot<2.5&&startGather(p)){p.act.rel=p.act.gz*p.act.dur+gauss()*D.sig*1.5/p.act.spd;}}

/* ---------- J BLOCK + FREE THROWS (20 Dec 2026): J without the ball near the ball handler = run in and jump to block.
   Outcomes (host decides): block, whiff, foul (whistle, referee, 2 free throws with a camera behind the shooter), or the handler's hezi drops you.
   Block chance starts a little lower than the other three and rises with the Defense upgrade. ---------- */
function jbLvl(o){return o.H.lock?UMAX:((o.up&&o.up[3])|0);}
function jbOdds(o){const lv=Math.min(UMAX,jbLvl(o))/UMAX,al=buffOn(o,'alien'),b=.15+.2*lv+(al?.3:0),fl=(.22-.07*lv)*(al?.5:1),s=(1-b-fl)/2;return{blk:b,miss:s,foul:fl,hezi:s};}
function jbRoll(o){const w=jbOdds(o),r=Math.random();return r<w.blk?'blk':r<w.blk+w.miss?'miss':r<w.blk+w.miss+w.foul?'foul':'hezi';}
function startJBlock(p){if(G.mode||!canAct(p)||has(p))return false;const h=B.own;if(!h||h.team===p.team||h.gone||d2(p,h)>4.8)return false;setAct(p,'jrun',{tgt:h});return true;}
function jbArrive(o,h){if(d2(o,h)>1.6){setAct(o,'jump');if(o===G.me)note(L('Xa quá, không với tới','Too far to reach'));return;}if(G.host){const out=G.jbForce||jbRoll(o);if(out==='hezi'){jbHezi(o,h);return;}setAct(o,'jump',{jb:out,tgt:h});}
  else{setAct(o,'jump');netSend({k:'jb',w:h.sid,x:+o.x.toFixed(2),z:+o.z.toFixed(2)});}}
function jbNet(o,e){const h=G.ps.find(q=>q.sid===e.w);if(!h||B.own!==h||G.phase!=='live'||o.stun>0)return;const out=G.jbForce||jbRoll(o);if(out==='hezi')jbHezi(o,h);else jbHit(o,h,out,e.x==null?null:hyp(e.x-h.x,e.z-h.z)-.25);}/* online: judge contact from where the guest saw itself land (their screen runs ahead of ours) */
function jbHezi(o,h){if(h.ctrl!=='net'&&canAct(h))startMove(h,'cross',0,0);stunP(o,1.9);h.box.ank++;fx('hezi',h);}
function jbHit(o,h,out,dn){if(B.own!==h||G.phase!=='live'||o.stun>0)return;const dd=dn!=null?Math.min(dn,d2(o,h)):d2(o,h);if((out==='foul'&&dd>1.05)||(out==='blk'&&dd>1.6))out='miss';
  if(out==='foul'){const dx=o.x-h.x,dz=o.z-h.z,l=hyp(dx,dz)||1;o.x=h.x+dx/l*.62;o.z=h.z+dz/l*.62;noise(.12,.18,400,1);}
  if(out==='blk'){o.box.blk++;const rx=rimX(h.team);if(h.act&&(h.act.k==='gather'||h.act.k==='drive'))h.act=null;setOwner(null);h.cd.grab=.7;B.lt=o;B.reb=true;
    const bx=h.x-rx,bz=h.z,bl=hyp(bx,bz)||1;B.vx=bx/bl*rnd(3.5,6)+rnd(-1.5,1.5);B.vz=bz/bl*rnd(3.5,6)+rnd(-2,2);B.vy=rnd(1.5,3.2);B.y=Math.max(B.y,1.5);G.shot=24;fx('block',o);}
  else if(out==='foul')startFT(h,o);else fx('jbmiss',o);}
/* free throws: phase 'ft', clock stopped, everyone lined up, shooter holds J on the meter (AI shoots by itself) */
function startFT(h,o){if(G.mode||G.phase!=='live')return;G.phase='ft';G.FT={p:h,n:2,st:'call',t:0};for(const q of[h,o])if(q.act&&q.y<.05)q.act=null;fx('foul',h);}
function ftLine(F){const p=F.p,rx=rimX(p.team),sg=Math.sign(rx)||1,fx0=sg*(CL-5.8),face=q=>{q.f=Math.atan2(rx-q.x,-q.z);};
  teleport(p,fx0,0);p.y=0;face(p);setOwner(p);B.vx=B.vy=B.vz=0;
  const lane=[[2.1,2.8],[2.1,-2.8],[3,2.8],[3,-2.8],[3.9,2.8],[3.9,-2.8]],rest=G.ps.filter(q=>q!==p&&!q.gone).sort((a,b)=>(a.team===p.team)-(b.team===p.team));let i=0,j=0;
  for(const q of rest){let x,z;if(i<lane.length&&(q.team!==p.team||i<4)){x=sg*(CL-lane[i][0]);z=lane[i][1];i++;}else{x=fx0-sg*2.6;z=(j%2?-1:1)*(2.4+(j>>1)*1.6);j++;}teleport(q,x,z);q.y=0;q.stun=0;face(q);}}
function ftKey(p){const s=G.FT?G.FT.p:G.ftP;if(s!==p||p.act||!has(p))return;if(G.host&&(!G.FT||!(G.FT.st==='aim'||(G.FT.st==='set'&&G.FT.t>=.5))))return;
  setAct(p,'gather',{spd:FTSPD,gz:rnd(GZ-.08,GZ+.06),ft:1});p.act.dur=ACTDUR.gather/FTSPD;}
/* free throws are as hard as a three: faster meter, three-point green (in-game shots near the line stay as they were) */
const FTSPD=1.3;
function ftTick(dt){const F=G.FT;if(!F){G.phase='live';return;}F.t+=dt;const p=F.p;
  if(p.gone){G.FT=null;G.phase='dead';G.deadT=.5;G.nextTeam=p.team;return;}
  if(F.st==='call'){if(B.own!==p&&B.st!=='fly')setOwner(p);if(F.t>1.6){F.st='set';F.t=0;ftLine(F);}return;}
  if(F.st==='fly'){if(F.t>2&&B.st!=='fly'&&B.st!=='net'){F.st='set';F.t=0;ftLine(F);}return;}
  if(F.st==='set'){if(B.own!==p&&!(p.act&&p.act.k==='shoot'))setOwner(p);if(F.t>1.3){F.st='aim';F.t=0;
      if(p.ctrl==='ai'){setAct(p,'gather',{spd:FTSPD,gz:GZ});p.act.dur=ACTDUR.gather/FTSPD;p.act.rel=p.act.dur*clamp(GZ+gauss()*.05,.3,.99);}
      else if(p===G.me)note(L('Giữ J rồi thả ở ô xanh để ném phạt ('+(3-F.n)+'/2)','Hold J, release on green: free throw '+(3-F.n)+'/2'));}return;}
  if(F.st==='aim'&&!p.act&&F.t>(p.ctrl==='net'?8:10))ftRel(p,'j',.5,false);}
function ftRel(p,type,q,green){const F=G.FT;if(!F||(F.st!=='set'&&F.st!=='aim')||F.p!==p)return;
  const human=p.ctrl!=='ai';const t3=.1+p.st.sh3/215;let pr=human?(green?.96:clamp(t3*(.25+.85*(q||0)),.05,.7)):clamp(t3,.25,.62);if(!human&&!G.online)pr*=diffOf(p).acc||1;
  const made=Math.random()<pr,rx=rimX(p.team),d=hyp(p.x-rx,p.z),pl=shotPlan(p,'j',made,d,q==null?.7:q,0,green,human);
  const sx=B.x,sy=B.y,sz=B.z,dur=.62+d*.055,arc=1.05+d*.08;
  B.own=null;B.st='fly';B.lt=p;B.fl={sx,sy,sz,tx:pl.t[0],ty:pl.t[1],tz:pl.t[2],dur,arc,t:0,made,p,pts:1,type:'ft',three:false,bank:false,hit:pl.k,seq:pl.seq,clockLeft:null};
  netSend({k:'fly',m:'sh',a:[sx,sy,sz,pl.t[0],pl.t[1],pl.t[2],dur,arc],t0:netNow()});
  F.n--;F.st='fly';F.t=0;if(F.n<=0){G.FT=null;G.phase='live';G.shot=24;}}
function ftScore(p){const team=p.team;G.score[team]+=1;p.box.pts+=1;netKick(hoopOf(rimX(team)),1.6);fx('ft1',p);
  if(G.ot){G.phase='over';G.overT=0;G.FT=null;return;}if(G.phase==='ft')return;G.phase='dead';G.deadT=1.5;G.nextTeam=1-team;}
/* referee: runs in from the far sideline, whistles, right fist up, points at the foul */
let REF=null;
function refBuild(){const g=new T.Group(),cv=document.createElement('canvas');cv.width=64;cv.height=64;const c=cv.getContext('2d');for(let i=0;i<8;i++){c.fillStyle=i%2?'#151515':'#f2f2f2';c.fillRect(i*8,0,8,64);}
  const tx=new T.CanvasTexture(cv);tx.encoding=T.sRGBEncoding;tx.wrapS=T.RepeatWrapping;tx.repeat.set(2,1);const shirt=new T.MeshLambertMaterial({map:tx}),blk=new T.MeshLambertMaterial({color:lin('#141414')}),skin=new T.MeshLambertMaterial({color:lin('#c48a5a')}),wh=new T.MeshLambertMaterial({color:lin('#d8d8d8')});
  const M=(geo,mat,x,y,z,par)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);(par||g).add(m);return m;};
  for(const s of[-1,1]){M(new T.CylinderGeometry(.08,.065,.88,8),blk,s*.1,.46,0);M(new T.BoxGeometry(.12,.08,.27),blk,s*.1,.04,.04);}
  M(new T.CylinderGeometry(.21,.18,.64,12),shirt,0,1.22,0);M(new T.CylinderGeometry(.06,.06,.1,8),skin,0,1.57,0);M(new T.SphereGeometry(.125,14,10),skin,0,1.72,0);
  M(new T.SphereGeometry(.13,14,8,0,Math.PI*2,0,1.2),blk,0,1.75,-.01);M(new T.SphereGeometry(.028,8,6),wh,0,1.66,.12);
  const arm=s=>{const a=new T.Group();a.position.set(s*.27,1.48,0);g.add(a);M(new T.CylinderGeometry(.065,.06,.2,8),shirt,0,-.1,0,a);M(new T.CylinderGeometry(.05,.045,.42,8),skin,0,-.39,0,a);M(new T.SphereGeometry(.06,8,6),skin,0,-.62,0,a);return a;};
  const aR=arm(1),aL=arm(-1);g.visible=false;scene.add(g);return{g,aR,aL,t:0,sx:0};}
function refShow(rx,x){if(!REF)REF=refBuild();const sg=Math.sign(rx)||1;REF.sx=clamp(x,-11.5,11.5);REF.g.position.set(REF.sx+sg*-3,0,-(CW+.45));REF.g.rotation.y=0;REF.g.visible=true;REF.t=0;}
function refTick(dt){if(!REF||!REF.g.visible)return;REF.t+=dt;const R=REF,t=R.t,run=clamp(t/.45,0,1);R.g.position.x=lerp(R.g.position.x,R.sx,1-Math.exp(-dt*7));
  const up=t<.3?t/.3:t<2.6?1:clamp(1-(t-2.6)/.4,0,1);R.aR.rotation.z=Math.PI*.97*up;R.aL.rotation.z=-Math.PI/2*up;R.g.position.y=run<1?Math.abs(Math.sin(t*22))*.05:0;
  if(!G||(t>3.4&&G.phase!=='ft'))R.g.visible=false;}

/* ---------- human input ---------- */
const KEY={};let joy={x:0,y:0};
function humanTick(p,dt){if(!G||G.phase==='over'||G.phase==='ft'||(G.mode==='3pt')){p.wx=p.wz=0;p.ix=p.iz=0;if(G&&G.mode==='3pt'){const w=G.duel&&(G.phase==='dshow'||G.phase==='over'?CCAM.p:G.duel.sh!==p&&G.duel.sh);p.face=w?Math.atan2(w.x-p.x,w.z-p.z):Math.atan2(rimX(p.team)-p.x,-p.z);}return;}let ix=(KEY.d?1:0)-(KEY.a?1:0)+joy.x,iz=(KEY.s?1:0)-(KEY.w?1:0)+joy.y;const il=hyp(ix,iz);if(il>1){ix/=il;iz/=il;}
  if(camMode===1&&G){const c=Math.cos(camYaw),s=Math.sin(camYaw);const ax=ix*c+iz*s,az=-ix*s+iz*c;ix=ax;iz=az;}
  const sp=spdOf(p)*(KEY.shift?1.22:1);p.wx=ix*sp;p.wz=iz*sp;p.ix=ix;p.iz=iz;p.guard=false;p.face=null;
  if(!has(p)&&B.own&&B.own.team!==p.team){p.face=Math.atan2(B.own.x-p.x,B.own.z-p.z);if(il<.1)p.guard=true;}
  else if(has(p)&&il<.1)p.face=Math.atan2(rimX(p.team)-p.x,-p.z);}
function humanKey(k,down){const p=G&&G.me;if(!p||G.phase==='over')return;if(G.tut){if(down)G.tutK=k;if(NT&&NT.cur.info||NT&&NT.wait&&down)return;}if(G.mode){contestKey(p,k,down);return;}
  if(!down){if(p.act&&p.act.k==='gather'&&k===(p.act.met?'f':'j'))releaseGather(p);return;}
  if(G.phase==='ft'){if(k==='j')ftKey(p);return;}
  if(G.phase!=='live'&&k!=='f')return;
  const hb=has(p),ix=p.ix||0,iz=p.iz||0;
  switch(k){
  case'j':if(hb)startGather(p);else if(!startJBlock(p))startJump(p);break;
  case' ':startJump(p);break;
  case'e':if(hb)startPass(p,bestPass(p,ix,iz));else if(B.own&&B.own.team===p.team){p.callT=G.time;note(L('Chuyền đây!','Pass it here!'));if(!G.host)netSend({k:'call'});}break;
  case'r':if(hb)startDrive(p,'lay');break;
  case'k':if(hb){if(p.H.id==='kobe')startFade(p);else startDrive(p,'upd');}break;
  case't':if(hb)startDrive(p,'dnk');break;
  case'y':if(hb)startMove(p,'spin',ix,iz);break;
  case'u':if(hb)startMove(p,'cross',ix,iz);break;
  case'o':if(hb)startMove(p,'stepb',ix,iz);break;
  case'v':if(hb)startMove(p,'btb',ix,iz);break;
  case'g':startSteal(p);break;
  case'f':if(G.phase==='live')useAbility(p);break;}}

/* ---------- camera ---------- */
let camMode=0,camYaw=0;const camT=new T.Vector3(),camP=new T.Vector3(0,10,20);
function camStep(dt){if(!G)return;const me=G.me,k=1-Math.exp(-dt*3.2);const hp=$('.sz-help');if(hp)hp.style.opacity=(G.mode==='dunk'&&me&&me.act)||(UAU&&UAU.t<1.75+(UAU.x||0))||G.phase==='ft'?'0':'';
  const fx0=lerp(B.x,me?me.x:B.x,.35),fz0=lerp(B.z,me?me.z:B.z,.3);
  const fts=G.phase==='ft'&&!(REF&&REF.g.visible&&REF.t<1.6)?(G.FT?G.FT.p:G.ftP):null;
  if(fts&&!fts.gone){/* free throw: behind the shooter's back, looking at the rim */const rx=rimX(fts.team),bx=fts.x-rx,bz=fts.z,bl=hyp(bx,bz)||1,ux=bx/bl,uz=bz/bl,kc=1-Math.exp(-dt*4);camP.lerp(new T.Vector3(fts.x+ux*5.4-uz*.6,3.5,fts.z+uz*5.4+ux*.6),kc);camT.lerp(new T.Vector3(lerp(fts.x,rx,.45),1.75,fts.z*.5),kc);}
  else if(CCAM.on&&G.phase!=='live'&&G.phase!=='dead'){const kc=CCAM.snap?1:1-Math.exp(-dt*CCAM.k);CCAM.snap=false;camP.lerp(CCAM.p,kc);camT.lerp(CCAM.t,kc);}
  else if(G.phase==='intro'){const a=G.introT*.5;camP.lerp(new T.Vector3(Math.sin(a)*14,6+G.introT,Math.cos(a)*16),k);camT.lerp(new T.Vector3(0,1.5,0),k);}
  else if(G.mode==='dunk'&&me&&me.act&&(['dnk','hang','drop','land'].includes(me.act.k)||me.act.k==='drive'&&rimD(me)<7)){const rx=rimX(0),sg=Math.sign(rx),sd=1,z=clamp((1-TS)/.7,0,1),kc=1-Math.exp(-dt/Math.max(TS,.3)*2.6);camP.lerp(new T.Vector3(rx-sg*lerp(5.2,3.7,z),lerp(1.7,1.95,z),sd*lerp(6.4,4.7,z)),kc);camT.lerp(new T.Vector3(lerp(me.x,rx,.4+.15*z),lerp(1.75,2.45,z),me.z*.4),kc);}
  else if(UAU&&UAU.k==='f'&&UAU.t<2.35&&UAU.p&&!UAU.p.gone){/* Kobe's fadeaway: beside him as he leans back, then over to the rim */const U=UAU,p=U.p,rx=U.rx,sg=Math.sign(rx),z=ease(clamp((U.t-.75)/.75,0,1)),bx=p.x-rx,bl=hyp(bx,p.z)||1,ux=bx/bl,uz=p.z/bl;let qx=-uz,qz=ux;if(qz*U.sd-qx*sg*.5<0){qx=-qx;qz=-qz;}
    const kc=1-Math.exp(-dt*(TS<.9?20:8));camP.lerp(new T.Vector3(lerp(p.x+qx*3.6+ux*2.6,rx-sg*2,z),lerp(1.35,1.7,z),lerp(p.z+qz*3.6+uz*2.6,U.sd*4.4,z)),kc);camT.lerp(new T.Vector3(lerp(p.x,rx,z),lerp(1.95,2.75,z),lerp(p.z,0,z)),kc);}
  else if(UAU&&UAU.t<1.75&&UAU.p&&!UAU.p.gone){const p=UAU.p,rx=UAU.rx,sg=Math.sign(rx),kc=1-Math.exp(-dt*(TS<.9?22:7)),z=Math.min(1,UAU.t*2.2);camP.lerp(new T.Vector3(rx-sg*lerp(4.5,1.6,z),lerp(2.8,1.45,z),UAU.sd*lerp(7.5,4.6,z)),kc);camT.lerp(new T.Vector3(lerp(p.x,rx,.4),lerp(1.8,2.35,z),lerp(p.z,0,.35)),kc);}
  else if(G.duel&&me&&G.duel.sh!==me)duelCam(dt);
  else if(camMode===0){camP.lerp(new T.Vector3(fx0*.8,8,14+fz0*.25),k);camT.lerp(new T.Vector3(fx0*.9,.9,fz0*.35),k);}
  else{const tx=me?me.x:B.x,tz=me?me.z:B.z;camYaw=0;camP.lerp(new T.Vector3(tx*.92,5.4,tz+10),k);camT.lerp(new T.Vector3(tx,1.3,tz*.6),k);}
  camera.position.copy(camP);if(shake>0){shake-=dt;camera.position.x+=Math.sin(shake*90)*shake*.25;camera.position.y+=Math.cos(shake*70)*shake*.2;}camera.lookAt(camT);}

/* ---------- HUD ---------- */
const hud=document.createElement('div');hud.className=PHONE?'sz ph':'sz';root.appendChild(hud);
hud.innerHTML=`<div class="sz-bug" hidden><div class="t"><i style="background:${COLS[0][0]}"></i><span class="na"></span><em class="sa">0</em></div><div class="c"><b class="clk">6:00</b><small class="shc">24</small></div><div class="t"><em class="sb">0</em><span class="nb"></span><i style="background:${COLS[1][0]}"></i></div></div>
<div class="sz-help" hidden></div><div class="sz-me" hidden><div class="sz-ab"></div><div><b class="mn"></b><div class="ml" style="font-size:12px;opacity:.85"></div></div></div>
<div class="sz-meter"><s></s><i></i></div><div class="sz-bzr"></div><button class="sz-snd" data-a="mute" hidden></button><button class="sz-cmb" data-a="cm" hidden></button><div class="sz-cine"></div><div class="sz-pop"></div><div class="sz-note"></div><div class="sz-top"></div><div class="sz-scrw"></div><div class="sz-touch" hidden></div><div class="sz-lob" hidden></div>`;
const $=s=>hud.querySelector(s);
const HELP=[['WASD',['Di chuyển','Move']],['Shift',['Chạy nhanh','Sprint']],['J',['Giữ để ném, thả trúng ô xanh là vào chắc · Không có bóng: gần đối thủ thì chạy lại nhảy chặn','Hold to shoot, green = sure basket · No ball: near the ball handler, run in and jump to block']],['R',['Lên rổ','Layup']],['K',['Up-and-under (Kobe: fadeaway) khi gần rổ','Up-and-under (Kobe: fadeaway) near the rim']],['T',['Úp rổ','Dunk']],['E',['Chuyền · Gọi bóng','Pass · Call for ball']],
  ['Y',['Xoay người','Spin']],['U',['Đảo bóng','Crossover']],['O',['Lùi bước','Step-back']],['V',['Bóng sau lưng','Behind the back']],['G',['Cướp bóng','Steal']],['Space',['Nhảy','Jump']],['F',['Chiêu riêng','Signature']],['C',['Đổi camera','Camera']],['Esc',['Tạm dừng','Pause']]];
function helpHTML(){return HELP.map(([k,t])=>`<span><kbd>${k}</kbd>${LL(t)}</span>`).join('');}
let popT=0,noteT=0;
function pop(t,c){const e=$('.sz-pop');e.textContent=t;e.style.color=c||'#fff';e.classList.add('on');popT=1.3;}
function note(t){const e=$('.sz-note');e.textContent=t;e.classList.add('on');noteT=1.6;}
function meterFlash(g,off,wf,g3){note(g?(g3>1?L('HOÀN HẢO! Lần sau ô xanh 3 điểm nhỏ hơn','PERFECT! Next 3-point green is smaller'):L('HOÀN HẢO! Vào chắc!','PERFECT! Sure basket!')):off<0?(off>-wf*3?L('Hơi sớm','Slightly early'):L('Quá sớm','Early')):(off<wf*3?L('Hơi trễ','Slightly late'):L('Quá trễ','Late')));}
function sndNote(){if(G&&!G.done)note(VOL?L('Đã bật tiếng','Sound on'):L('Đã tắt tiếng · bấm M hoặc nút loa để bật lại','Sound off · press M or the speaker button'));}
function topBar(){$('.sz-top').innerHTML=`<span class="sz-gem">${SAVE.dia}</span><button class="sz-b g" data-a="mute" style="padding:4px 10px;font-size:13px">${VOL?'🔊':'🔇'}</button><button class="sz-b g" data-a="mus" title="${L('Nhạc nền','Music')}" style="padding:4px 10px;font-size:13px">🎵${SAVE.mus===0||!VOL?' '+L('Tắt','Off'):''}</button>`;}
const fmtClock=c=>{c=Math.max(0,c);if(c<60&&c>0)return c.toFixed(1);const m=Math.floor(c/60),s=Math.floor(c%60);return m+':'+String(s).padStart(2,'0');};
const _pv=new T.Vector3();
function hudStep(dt){if(popT>0){popT-=dt;if(popT<=0)$('.sz-pop').classList.remove('on');}if(noteT>0){noteT-=dt;if(noteT<=0)$('.sz-note').classList.remove('on');}
  const inMatch=!!G&&!G.done;if(NT)NT.el.hidden=paused||!G;$('.sz-bug').hidden=!inMatch||!!G.tut;$('.sz-help').hidden=!inMatch||helpOff||mobile||G.tut&&!(NT&&NT.cur.id==='h');$('.sz-me').hidden=!inMatch;if(mobile)tbTick();$('.sz-top').hidden=inMatch;
  {const sb=$('.sz-snd');sb.hidden=!inMatch;if(inMatch){const live=!!AC&&AC.state==='running',t=!VOL?'🔇':live?'🔊':mobile?'🔇':'🔇 '+L('Bấm để bật tiếng','Tap for sound');if(sb.textContent!==t){sb.textContent=t;sb.classList.toggle('off',!VOL||!live);}}}
  duelHud();
  if(!inMatch){$('.sz-meter').style.display='none';return;}
  $('.na').textContent=G.names[0];$('.nb').textContent=G.names[1];$('.sa').textContent=G.score[0];$('.sb').textContent=G.score[1];
  const clkT=G.mode==='dunk'?L('LƯỢT ','DUNK ')+Math.min(5,G.C.n+1)+'/5':G.ot?L('HIỆP PHỤ','OT'):fmtClock(G.clock);$('.clk').textContent=clkT;$('.clk').classList.toggle('red',buzzed()||(G.mode!=='dunk'&&!G.ot&&G.clock<=5&&G.phase==='live'));const sc=$('.shc');sc.textContent=G.phase==='live'&&B.own&&!G.mode?Math.ceil(Math.max(0,G.shot)):'';sc.className='shc'+(G.shot<5?' low':'');
  const me=G.me;if(me){const ab=me.H.ab,p=me.cd.ab>0?(1-me.cd.ab/ab.cd)*100:100,el=$('.sz-ab');el.style.setProperty('--p',p+'%');el.classList.toggle('live',me.buffT>0);
    $('.mn').textContent=me.H.n+' · '+LL(ab.n);$('.ml').textContent=`${me.box.pts} ${L('điểm','pts')} · ${me.box.reb} ${L('bắt bóng','reb')} · ${me.box.ast} ${L('kiến tạo','ast')}`;
    const m=$('.sz-meter');if(me.act&&me.act.k==='gather'){_pv.set(me.x,me.y+me.H.h+.2,me.z).project(camera);const w=renderer.domElement.clientWidth,h=renderer.domElement.clientHeight;
      m.style.display='block';m.style.left=((_pv.x+1)/2*w+38-root.offsetLeft)+'px';m.style.top=((1-_pv.y)/2*h-50)+'px';m.classList.toggle('met',!!me.act.met);const wf=greenW(me);m.querySelector('i').style.height=gatherFill(me.act)*100+'%';
      const s=m.querySelector('s');s.style.bottom=((me.act.gz-wf)*100)+'%';s.style.height=(wf*2*100)+'%';}else m.style.display='none';}
  if(G.mode)$('.ml').textContent=G.C.line;
  jumbo.draw(G.score[0],G.score[1],G.mode==='dunk'?clkT:G.ot?'OT':fmtClock(G.clock),G.names[0],G.names[1]);}
let helpOff=false;

/* ---------- screens ---------- */
function screen(html){$('.sz-scrw').innerHTML=html?`<div class="sz-scr">${html}</div>`:'';topBar();}
function statBars(st){return`<div class="sz-stats">${Object.keys(STATN).map(k=>`<div class="sz-stat"><span>${LL(STATN[k])}</span><s><i style="width:${st[k]}%"></i></s><b>${st[k]}</b></div>`).join('')}</div>`;}
function heroGrid(sel){return`<div class="sz-heroes">${HEROES.map(h=>`<button class="sz-hero${h.id===sel?' on':''}${h.lock?' lk':''}" ${h.lock&&!secretOk()?'data-buy="rr_pack"':`data-hero="${h.id}"`}>${h.lock?`<span class="lkb">${secretOk()?'⭐':'🔒'}</span>`:''}<span class="nm">${h.num}</span><b>${esc(h.n)}</b><i>${h.pos} · ${(h.h).toFixed(2)} m</i><i>${esc(LL(h.tag))}</i></button>`).join('')}</div>`;}
function heroDetail(id){const h=HMAP[id],st=effStats(id,SAVE.up[id]);return`<div class="sz-card" style="display:grid;gap:10px"><div><div class="sz-h">${esc(h.full)} <span style="opacity:.5">#${h.num}</span></div><div style="opacity:.8">${esc(LL(h.tag))}</div></div>
  ${statBars(st)}<div style="background:rgba(125,249,255,.08);border:1px solid rgba(125,249,255,.3);border-radius:10px;padding:8px 12px"><b style="color:#7df9ff">F · ${esc(LL(h.ab.n))}</b> <span style="opacity:.85">${esc(LL(h.ab.d))}</span> <small style="opacity:.6">(${L('hồi','cooldown')+' '+h.ab.cd+'s'})</small>${h.lock&&!secretOk()?`<div style="margin-top:6px"><button class="sz-b" data-buy="rr_pack">🔒 ${L('Mở khoá: Gói Siêu Sao 259.000đ','Unlock: Superstar Pack 259,000đ')}</button></div>`:''}</div></div>`;}
function showMenu(){if(tutNeed()){startTut();return;}if(NT){NT.destroy();NT=null;hud.classList.remove('tut');}leaveLobby();clearMatch();rackClear();const d=dailyFix(SAVE);const ready=(d.gift?0:1)+d.ms.filter(m=>!m.c&&m.p>=MISS.find(x=>x.k===m.k).goal).length;
  screen(`<div class="sz-box"><div class="sz-title">${GAME}</div><div class="sz-sub">${L('Bóng rổ 3D','3D basketball')} · Nexus</div>
  <div class="sz-menu"><button class="sz-b big" data-a="single">${L('Chơi đơn','Single player')} <small>1v1 · 2v2 · 3v3 · 5v5</small></button>
  <button class="sz-b big" data-a="tour">🏆 ${L('Giải đấu','Tournament')} <small>${L('đấu tới chung kết','win the final')}</small></button>
  <button class="sz-b big" data-a="contest">🏅 ${L('Contest · Thi tài','Contest')} <small>${L('úp rổ · ném 3 điểm','dunks · threes')}</small></button>
  <button class="sz-b big" data-a="online">${L('Chơi online','Online')} <small>1v1 · 2v2 · 3v3 · ${L('thi 3 điểm','3-point duel')}</small></button>
  <button class="sz-b g" data-a="arena">🏟️ ${L('Sân đấu','Arena')} <small>${SAVE.arena===0?L('Sân cổ điển','Classic court'):L('Sân chuyên nghiệp','Pro arena')}</small></button>
  <button class="sz-b g" data-a="heroes">${L('Cầu thủ','Player')} <small>${L(HEROES.length+' người · nâng cấp','players: '+HEROES.length+' · upgrades')}${secretOk()?'':' · 🔒 '+L('Bí Mật','Secret')}</small></button>
  <button class="sz-b g" data-a="wardrobe">👕 ${L('Cửa hàng đồ · Tủ đồ','Fashion shop · Wardrobe')} <small>${L('áo · quần · giày · tóc','tops · bottoms · shoes · hair')}</small></button>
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
function showHeroes(){showUpgrade();}
function showUpgrade(){const id=SAVE.hero,u=HMAP[id].lock?[UMAX,UMAX,UMAX,UMAX]:SAVE.up[id]||[0,0,0,0];
  screen(`<div class="sz-box"><div class="sz-h">${L('Cầu thủ','Player')}</div><div style="opacity:.8">${L('Chọn cầu thủ để xem điểm mạnh, chiêu riêng (phím F) và nâng cấp. Mỗi cấp +3 cho các chỉ số trong nhóm. Kim cương kiếm được khi chơi, làm nhiệm vụ và nhận quà mỗi ngày. Cầu thủ Bí Mật có trong Gói Siêu Sao.','Pick a player to see their strengths, signature skill (F key) and upgrades. Each level adds +3 to that group of stats. Earn diamonds by playing, doing missions and the daily gift. The Secret player comes with the Superstar Pack.')}</div>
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
  <button class="sz-b big" data-buy="rr_pack" style="text-align:left;background:linear-gradient(135deg,#ff6a00,#ffd23f)">⭐ ${L('Gói Siêu Sao','Superstar Pack')} · 259.000đ ${own?'✅':''}<small style="display:block;font-size:13px;opacity:.85;text-transform:none">${L('1.700 kim cương + cầu thủ Bí Mật nâng cấp tối đa + chiêu Thiên Thạch Lửa: bóng lửa bể nát bảng rổ, 10 điểm','1,700 diamonds + the fully upgraded Secret player + Fire Meteor: a flaming ball that shatters the backboard, 10 points')}</small></button>
  <button class="sz-b g" data-buy="all" style="text-align:left">♾️ Nexus Infinity · 500.000đ <small style="display:block;font-size:12px;opacity:.8">${L('Gói tổng của Rim Rush, Last Zone và Solaria','The packs for Rim Rush, Last Zone and Solaria')}</small></button>
  ${S?'':`<div style="opacity:.7">${L('Cửa hàng chỉ mở khi chơi trên Nexus.','The shop only opens when playing on Nexus.')}</div>`}
  <div class="sz-row"><button class="sz-b g" data-a="menu">${L('Quay lại','Back')}</button></div></div>`);}
function showPause(){if(!G||NT&&NT.cur&&NT.cur.fin)return;paused=!G.online;screen(`<div class="sz-box" style="width:min(380px,100%)"><div class="sz-h" style="text-align:center">${G.online?L('Menu','Menu'):L('Tạm dừng','Paused')}</div>
  <div class="sz-menu"><button class="sz-b" data-a="resume">${L('Tiếp tục','Resume')}</button><button class="sz-b g" data-a="help">${mobile?(helpOff?L('Hiện chữ trên nút','Show button names'):L('Ẩn chữ trên nút','Hide button names')):helpOff?L('Hiện phím bấm','Show controls'):L('Ẩn phím bấm','Hide controls')}</button>${G.tut?'':`<button class="sz-b g" data-a="quit">${L('Thoát trận','Leave match')}</button>`}</div></div>`);tutHit('pause');}

/* ---------- match lifecycle ---------- */
function clearMatch(){if(QK)QK.visible=false;if(G){if(G.cine)cineHudOff();CCAM.on=false;G.toss=null;G.ps.forEach(removePlayer);}G=null;paused=false;setOwner(null);B.st='loose';B.x=0;B.y=1;B.z=0;B.vx=B.vy=B.vz=0;}
function lineUp(){for(const p of G.ps){const rx=rimX(p.team),sp=SPOTS[G.fmt][p.idx%SPOTS[G.fmt].length];p.sb=null;p.x=p.nx=-Math.sign(rx)*(1.6+sp[0]*.45);p.z=p.nz=sp[1]*.8;p.tpT=fNow();p.tpX=p.x;p.tpZ=p.z;p.f=p.nf=Math.atan2(Math.sign(rx),0);p.y=p.ny=0;p.act=null;}}
function beginMatch(cfg){clearMatch();screen('');
  G=Object.assign({ps:[],score:[0,0],clock:240,shot:24,phase:'intro',introT:3.2,time:0,poss:0,ot:false,done:false,deadT:0,nextTeam:0,host:true,online:false},cfg);
  G.me=G.ps.find(p=>p.ctrl==='me');lineUp();const first=cfg.first!=null?cfg.first:(Math.random()<.5?0:1);
  const tm=G.ps.filter(p=>p.team===first);const rec=tm.find(p=>p.ctrl==='me')||tm[0];rec.x=-Math.sign(rimX(first))*.8;rec.z=0;setOwner(rec);G.poss=first;
  helpT=8;G.firstMsg=L('Đội ','Team ')+G.names[first]+L(' có bóng trước',' gets the ball');cineInit();if(!G.cine){pop(G.firstMsg,'#ffd23f');G.firstMsg=null;SFX.whistle();}jumbo.draw(0,0,fmtClock(G.clock),G.names[0],G.names[1]);setControls(G.mode);}
let helpT=0;
/* First-time tutorial (27 Dec 2026): tutorial.js draws the card, this is the practice court. Forced for every account once (SAVE.tutv), no skip.
   G.tut = me, one team-mate and one dummy: no clock, no score saved, no fouls. A lost ball comes back by running the step's put() again */
let NT=null;const tutNeed=()=>!!window.NexusTut&&!(SAVE.tutv>=window.NexusTut.V),tutHit=n=>{if(NT&&G&&G.tut)NT.hit(n);};
function tutAt(p,d,z,face){teleport(p,rimX(0)-d,z);p.stun=0;p.poster=false;p.y=0;p.wx=p.wz=0;p.bowlT=0;p.hx=p.x;p.hz=z;p.f=face!=null?face:p.team?-Math.PI/2:Math.PI/2;}
function tutMe(id){if(G.me&&G.me.H.id===id)return;const o=G.me;if(o){removePlayer(o);if(B.own===o)setOwner(null);}
  const p=newPlayer({hero:id,team:0,ctrl:'me',idx:0,sid:'a0',up:[0,0,0,0]});if(o)G.ps[G.ps.indexOf(o)]=p;else G.ps.unshift(p);G.me=p;}
/* put everybody in place: s = {h hero, me:[distance to the rim, z], mate:[..], opp:[..], own:'me'|'mate'|'opp', buff:1 keep the skill on} */
function tutPut(s){tutMe(s.h||'jordan');const me=G.me,m=G.tutM,o=G.tutO;UAU=null;G.toss=null;G.phase='live';G.deadT=0;G.need=s.own||'me';G.lost=0;G.tutS=s;G.tutAb=0;me.cd.ab=me.cd.mv=me.cd.stl=0;me.buffT=0;me.flyArm=false;me.sbT=0;me.tauntK=null;me.g3=0;me.callT=-9;
  tutAt(me,...(s.me||[9,0]));tutAt(m,...(s.mate||[9,-6]));tutAt(o,...(s.opp||[3,-6]));B.vx=B.vy=B.vz=0;B.reb=false;setOwner(G.need==='me'?me:G.need==='mate'?m:o);if(G.need!=='me')me.f=Math.atan2(B.own.x-me.x,B.own.z-me.z);if(s.buff)buffSet(me);}
function tutAI(p){p.wx=p.wz=0;p.guard=p.team===1&&has(G.me);const q=p.team===1||has(G.me)?G.me:B.own||G.me;p.face=Math.atan2(q.x-p.x,q.z-p.z);if(p.stun>0||p.act)return;
  if(d2(p,{x:p.hx,z:p.hz})>.35)steer(p,p.hx,p.hz);if(has(p)&&p.team===0&&G.me.callT>0&&G.time-G.me.callT<1.5){G.me.callT=-9;startPass(p,G.me);}}
function tutRules(dt){G.clock=240;G.shot=24;const me=G.me;if(G.tutS&&G.tutS.buff)me.buffT=Math.max(me.buffT,2);else if(me.buffT<=0&&me.cd.ab>0){me.cd.ab=0;G.tutAb=0;}if(NT&&NT.wait)return;
  if(G.phase==='dead'){G.deadT-=dt;if(G.deadT<=0)tutPut(G.tutS);return;}
  const w=G.need==='me'?me:G.need==='mate'?G.tutM:G.tutO;if(B.st==='hold'?B.own!==w&&B.own!==(G.need==='mate'?me:w):B.st==='loose'){G.lost+=dt;if(G.lost>1.1)tutPut(G.tutS);}else G.lost=0;}
function tutSkills(){const l=HEROES.filter(h=>h.id!==SAVE.hero);l.unshift(HMAP[SAVE.hero]);return l.map((h,i)=>`<div${i?'':' style="outline:2px solid #ffd23f"'}><b>${esc(h.n)}${i?'':' · '+L('cầu thủ của bạn','your player')}${h.lock?' 🔒':''}</b><b><i>${mobile?'':'<kbd>F</kbd>'}${esc(LL(h.ab.n))}</i></b>${esc(LL(h.ab.d))}</div>`).join('');}
function tutSteps(){const b=x=>`.sz-tb button[data-b=${x}]`,me=()=>G.me,act=()=>me().act&&me().act.k;let d=0,run=0,la=null;const go=s=>()=>{d=run=0;la=null;tutPut(s);};
  /* a move counts once, when its animation starts */const edge=()=>{const a=me().act;if(a&&a!==la)tutHit('act:'+a.k+(a.k==='jump'?a.jb?':jb':':'+G.tutK:''));la=a;};const drib={me:[8.5,0],opp:[6.9,0],mate:[8,-6]};
  const S=[
  {info:1,cp:1,put:go({}),t:['Chào mừng đến Rim Rush!','Welcome to Rim Rush!'],d:['Bạn sẽ tập từng phím một. Làm đúng phím đang hiện là qua bước tiếp theo. Tập xong là vào chơi luôn.','You will try every key, one at a time. Do what the card says to move on. Finish it and you can play.'],m:['Bạn sẽ tập từng nút một. Bấm đúng nút đang sáng là qua bước tiếp theo. Tập xong là vào chơi luôn.','You will try every button, one at a time. Press the glowing button to move on. Finish it and you can play.']},
  {cp:1,k:['w','a','s','d'],all:1,tg:'.sz-joy',put:go({}),tick:dt=>{d+=me().spd*dt;},ok:()=>d>4,t:['Di chuyển','Move'],d:['Bấm thử cả 4 phím <em>W A S D</em> để chạy lên, trái, xuống, phải.','Press all four keys, <em>W A S D</em>, to run up, left, down and right.'],m:['Kéo <em>cần tròn bên trái</em> để chạy quanh sân.','Drag the <em>stick on the left</em> to run around.']},
  {k:['shift','d'],tg:'.sz-joy',sw:'r',put:go({me:[16,0]}),tick:dt=>{if(KEY.shift&&me().spd>3)run+=dt;},ok:()=>run>1,t:['Chạy nhanh','Sprint'],d:['Giữ <em>Shift</em> trong lúc đang chạy để tăng tốc.','Hold <em>Shift</em> while you run to go faster.'],m:['Kéo cần <em>ra sát mép vòng tròn</em> và giữ để chạy nhanh.','Push the stick <em>all the way to the edge</em> and hold it to sprint.']},
  {cp:1,k:['j'],tg:b('shot'),hold:1,n:2,hit:'green',put:go({me:[5,0]}),t:['Ném bóng','Shoot'],d:['<em>Giữ J</em>, thanh bên cạnh cầu thủ sẽ đầy dần. <em>Thả ra khi thanh tới ô xanh</em> là chắc vào.','<em>Hold J</em> and the bar beside your player fills up. <em>Let go on the green part</em> and it always goes in.'],m:['<em>Giữ nút Ném</em>, thanh bên cạnh cầu thủ sẽ đầy dần. <em>Thả ra khi thanh tới ô xanh</em> là chắc vào.','<em>Hold the Shoot button</em> and the bar beside your player fills up. <em>Let go on the green part</em> and it always goes in.']},
  {cp:1,k:['r'],tg:b('lay'),hit:'act:lay',tick:edge,put:go({me:[6,2]}),t:['Lên rổ','Layup'],d:['Gần rổ thì bấm <em>R</em> để chạy vào đặt bóng lên rổ.','Near the rim, press <em>R</em> to drive in and lay the ball up.'],m:['Gần rổ thì <em>chạm nút này</em> để chạy vào đặt bóng lên rổ.','Near the rim, <em>tap this button</em> to drive in and lay the ball up.']},
  {cp:1,k:['t'],tg:b('lay'),sw:'u',hit:'fx:dunk',put:go({me:[5,1]}),t:['Úp rổ','Dunk'],d:['Đứng gần rổ rồi bấm <em>T</em>. Cầu thủ nào úp rổ giỏi thì úp được từ xa hơn.','Get close to the rim and press <em>T</em>. Good dunkers can take off from farther out.'],m:['Gần rổ, <em>đặt ngón tay lên nút này rồi kéo lên</em>. Cầu thủ nào úp rổ giỏi thì úp được từ xa hơn.','Near the rim, <em>put your finger on this button and drag up</em>. Good dunkers can take off from farther out.']},
  {cp:1,k:['k'],tg:b('lay'),sw:'l',hit:'act:upd',tick:edge,put:go({me:[5,1.5],opp:[2.6,.4]}),t:['Up and under','Up and under'],d:['Gần rổ, bấm <em>K</em> để lừa người chặn rồi móc bóng từ phía bên kia. Riêng <em>Kobe</em> thì K là cú ngả người ném.','Near the rim, press <em>K</em> to fake the blocker and hook it in from the other side. For <em>Kobe</em>, K is his fadeaway.'],m:['Gần rổ, <em>đặt tay lên nút này rồi kéo sang trái</em> để lừa người chặn. Riêng <em>Kobe</em> thì đây là cú ngả người ném.','Near the rim, <em>put your finger here and drag left</em> to fake the blocker. For <em>Kobe</em> this is his fadeaway.']},
  {cp:1,k:['e'],tg:b('pass'),hit:'act:pass',tick:edge,put:go({me:[8.5,2],mate:[7,-3]}),t:['Chuyền bóng','Pass'],d:['Đang cầm bóng, bấm <em>E</em> để chuyền cho đồng đội. Vừa chạy vừa bấm thì chuyền về hướng đang chạy.','With the ball, press <em>E</em> to pass to a team-mate. Pass while running and it goes the way you run.'],m:['Đang cầm bóng, <em>chạm nút Chuyền</em> để chuyền cho đồng đội.','With the ball, <em>tap the Pass button</em> to pass to a team-mate.']},
  {cp:1,k:['e'],tg:b('pass'),ok:()=>has(me())&&me().passFrom===G.tutM&&G.time-me().passT<1,put:()=>{go({me:[8.5,2],mate:[7,-3],own:'mate'})();me().passFrom=null;},t:['Gọi bóng','Call for the ball'],d:['Đồng đội đang cầm bóng. Bấm <em>E</em> để xin bóng.','Your team-mate has the ball. Press <em>E</em> to ask for it.'],m:['Đồng đội đang cầm bóng. <em>Chạm nút này</em> để xin bóng.','Your team-mate has the ball. <em>Tap this button</em> to ask for it.']},
  {cp:1,k:['u'],tg:b('drib'),hit:'act:cross',tick:edge,put:go(drib),t:['Đảo bóng','Crossover'],d:['Có người chặn trước mặt! Bấm <em>U</em> để đảo bóng sang tay kia. Đối thủ có thể ngã.','Someone is in your way! Press <em>U</em> to switch hands. Your defender may fall.'],m:['Có người chặn trước mặt! <em>Chạm nút Đảo</em> để đảo bóng sang tay kia. Đối thủ có thể ngã.','Someone is in your way! <em>Tap the Cross button</em> to switch hands. Your defender may fall.']},
  {k:['y'],tg:b('drib'),sw:'u',hit:'act:spin',tick:edge,put:go(drib),t:['Xoay người','Spin'],d:['Bấm <em>Y</em> để xoay người lách qua.','Press <em>Y</em> to spin past.'],m:['<em>Kéo nút Đảo lên</em> để xoay người lách qua.','<em>Drag the Cross button up</em> to spin past.']},
  {k:['v'],tg:b('drib'),sw:'l',hit:'act:btb',tick:edge,put:go(drib),t:['Bóng sau lưng','Behind the back'],d:['Bấm <em>V</em> để đưa bóng vòng sau lưng.','Press <em>V</em> to take the ball behind your back.'],m:['<em>Kéo nút Đảo sang trái</em> để đưa bóng vòng sau lưng.','<em>Drag the Cross button left</em> to take the ball behind your back.']},
  {k:['o'],tg:b('drib'),sw:'d',hit:'act:stepb',tick:edge,put:go(drib),t:['Lùi bước','Step-back'],d:['Bấm <em>O</em> để bật lùi ra xa người kèm, rồi ném cho dễ.','Press <em>O</em> to hop away from your defender and get an easy shot.'],m:['<em>Kéo nút Đảo xuống</em> để bật lùi ra xa người kèm, rồi ném cho dễ.','<em>Drag the Cross button down</em> to hop away from your defender and get an easy shot.']},
  {cp:1,k:['g'],tg:b('pass'),hit:'fx:steal',put:go({me:[8,1.5],opp:[9.4,1.5],own:'opp'}),t:['Cướp bóng','Steal'],d:['Đối thủ đang cầm bóng. Lại sát người đó rồi bấm <em>G</em> để cướp.','The other team has the ball. Get right next to them and press <em>G</em> to steal.'],m:['Đối thủ đang cầm bóng. Lại sát người đó rồi <em>chạm nút Cướp</em>.','The other team has the ball. Get right next to them and <em>tap the Steal button</em>.']},
  {cp:1,k:['j'],tg:b('shot'),hit:'fx:block',put:go({me:[7,0],opp:[10,0],own:'opp'}),t:['Chặn bóng','Block'],d:['Lúc phòng thủ, đứng gần người cầm bóng rồi bấm <em>J</em>: cầu thủ sẽ chạy lại và nhảy chặn.','On defense, near the ball handler, press <em>J</em>: your player runs in and jumps to block.'],m:['Lúc phòng thủ, đứng gần người cầm bóng rồi <em>chạm nút Chặn</em>: cầu thủ sẽ chạy lại và nhảy chặn.','On defense, near the ball handler, <em>tap the Block button</em>: your player runs in and jumps to block.']},
  {k:['space'],tg:b('pass'),sw:'u',hit:'act:jump: ',tick:edge,put:go({me:[4,0],opp:[12,3],own:'opp'}),t:['Nhảy lên','Jump'],d:['Bấm <em>phím cách</em> để nhảy: dùng để chặn cú ném và bắt bóng bật bảng.','Press <em>Space</em> to jump: use it to block shots and grab rebounds.'],m:['<em>Đặt tay lên nút này rồi kéo lên</em> để nhảy: dùng để chặn cú ném và bắt bóng bật bảng.','<em>Put your finger here and drag up</em> to jump: use it to block shots and grab rebounds.']},
  {info:1,cp:1,k:['f'],put:go({h:'curry',me:[8.3,0]}),t:['Nút chiêu: quan trọng nhất!','The skill button: the big one!'],d:['Mỗi cầu thủ có <em>một chiêu riêng</em>, bấm <em>F</em> để dùng. Dùng xong phải chờ hồi chiêu, vòng tròn góc trái đầy lại là dùng tiếp được. Giờ thử chiêu của 3 người nhé.','Every player has <em>their own skill</em>. Press <em>F</em> to use it, then wait for the circle in the corner to fill up again. Let\'s try three of them.'],m:['Mỗi cầu thủ có <em>một chiêu riêng</em>, bấm <em>nút Chiêu</em> để dùng. Dùng xong phải chờ hồi chiêu mới dùng tiếp được. Giờ thử chiêu của 3 người nhé.','Every player has <em>their own skill</em>. Tap the <em>Skill button</em> to use it, then wait for it to recharge. Let\'s try three of them.']},
  {cp:1,k:['f'],tg:b('skill'),hit:'skill',put:go({h:'curry',me:[8.3,0]}),t:['Curry: Mưa 3 điểm','Curry: Three rain'],d:['Bạn đang là <em>Curry</em>. Bấm <em>F</em>: trong 8 giây Curry ném xa chuẩn hơn hẳn.','You are <em>Curry</em>. Press <em>F</em>: for 8 seconds his deep shots are far more accurate.'],m:['Bạn đang là <em>Curry</em>. Chạm <em>nút Chiêu</em>: trong 8 giây Curry ném xa chuẩn hơn hẳn.','You are <em>Curry</em>. Tap the <em>Skill button</em>: for 8 seconds his deep shots are far more accurate.']},
  {k:['j'],tg:b('shot'),hold:1,hit:'green',put:go({h:'curry',me:[8.3,0],buff:1}),t:['Ném 3 điểm ngay!','Now shoot a three!'],d:['Chiêu đang bật, <em>ô xanh rộng gấp đôi</em>. <em>Giữ J</em> rồi thả đúng ô xanh.','The skill is on and the <em>green part is twice as wide</em>. <em>Hold J</em> and let go on green.'],m:['Chiêu đang bật, <em>ô xanh rộng gấp đôi</em>. <em>Giữ nút Ném</em> rồi thả đúng ô xanh.','The skill is on and the <em>green part is twice as wide</em>. <em>Hold Shoot</em> and let go on green.']},
  {cp:1,k:['f','d'],tg:()=>buffOn(me(),'tank')?'.sz-joy':b('skill'),hit:'fx:bowl',put:go({h:'lebron',me:[9,0],opp:[5.5,0]}),t:['LeBron: Xe tăng','LeBron: Freight train'],d:['Bạn đang là <em>LeBron</em>. Bấm <em>F</em> rồi <em>chạy thẳng vào người phía trước</em> (giữ D) để húc văng.','You are <em>LeBron</em>. Press <em>F</em>, then <em>run straight into the player ahead</em> (hold D) to bowl them over.'],m:['Bạn đang là <em>LeBron</em>. Chạm <em>nút Chiêu</em> rồi <em>kéo cần sang phải, chạy thẳng vào người phía trước</em> để húc văng.','You are <em>LeBron</em>. Tap the <em>Skill button</em>, then <em>push the stick right and run into the player ahead</em> to bowl them over.']},
  {cp:1,k:['f','t'],tg:()=>buffOn(me(),'fly')?b('lay'):b('skill'),sw:()=>buffOn(me(),'fly')?'u':'',hit:'fdunk',put:go({h:'jordan',me:[7.2,0]}),t:['Jordan: Bay lượn','Jordan: Air time'],d:['Bạn đang là <em>Jordan</em>. Bấm <em>F</em> rồi bấm <em>T</em>: bay từ tận vạch ném phạt vào úp rổ.','You are <em>Jordan</em>. Press <em>F</em>, then <em>T</em>: fly in from the free-throw line and dunk.'],m:['Bạn đang là <em>Jordan</em>. Chạm <em>nút Chiêu</em>, rồi <em>kéo nút Lên rổ lên trên</em>: bay từ tận vạch ném phạt vào úp rổ.','You are <em>Jordan</em>. Tap the <em>Skill button</em>, then <em>drag the Layup button up</em>: fly in from the free-throw line and dunk.']},
  {info:1,cp:1,list:tutSkills,put:go({me:[9,0]}),t:['Chiêu của từng cầu thủ','Every player\'s skill'],d:['Đây là chiêu của tất cả cầu thủ. Kéo xuống để xem hết. Muốn xem lại thì vào mục Cầu thủ ở menu.','These are all the skills. Scroll down to see them all. You can read them again under Player in the menu.']},
  {cp:1,k:['c'],tg:'.sz-sys [data-a=cam]',hit:'cam',put:go({}),t:['Đổi góc nhìn','Change the camera'],d:['Bấm <em>C</em> để đổi góc nhìn. Bấm lần nữa để đổi lại.','Press <em>C</em> to change the camera. Press again to switch back.'],m:['Chạm <em>nút máy ảnh</em> để đổi góc nhìn. Chạm lần nữa để đổi lại.','Tap the <em>camera button</em> to change the view. Tap again to switch back.']},
  {id:'h',pc:1,k:['h'],n:2,hit:'help',put:go({}),t:['Bảng nhắc phím','Key list'],d:['Dưới màn hình có bảng nhắc phím. Bấm <em>H</em> để ẩn, bấm lần nữa để hiện lại.','The bottom of the screen lists every key. Press <em>H</em> to hide it, again to bring it back.']},
  {k:['m'],tg:'.sz-snd',n:2,hit:'snd',put:go({}),t:['Bật tắt tiếng','Sound on and off'],d:['Bấm <em>M</em> để tắt tiếng, bấm lần nữa để bật lại.','Press <em>M</em> to mute, again to unmute.'],m:['Chạm <em>nút loa</em> để tắt tiếng, chạm lần nữa để bật lại.','Tap the <em>speaker button</em> to mute, again to unmute.']},
  {k:['escape'],tg:'.sz-sys [data-a=pause]',hit:'pause',put:go({}),t:['Tạm dừng','Pause'],d:['Bấm <em>Esc</em> để tạm dừng, rồi bấm <em>Tiếp tục</em>.','Press <em>Esc</em> to pause, then <em>Resume</em>.'],m:['Chạm <em>nút tạm dừng</em>, rồi chạm <em>Tiếp tục</em>.','Tap the <em>pause button</em>, then <em>Resume</em>.']},
  {fin:1,cp:1,put:go({me:[8,0]}),t:['Bạn đã biết chơi Rim Rush!','You know how to play Rim Rush!'],d:['Bạn đã dùng hết các phím. Chọn cầu thủ mình thích rồi vào trận thôi!','You have used every key. Pick a player you like and start a match!'],m:['Bạn đã dùng hết các nút. Chọn cầu thủ mình thích rồi vào trận thôi!','You have used every button. Pick a player you like and start a match!']}];return S;}
function startTut(){leaveLobby();clearMatch();rackClear();screen('');G={ps:[],score:[0,0],clock:240,shot:24,phase:'live',introT:0,time:0,poss:0,ot:false,done:false,deadT:0,nextTeam:0,host:true,online:false,fmt:2,diff:0,names:['NEXUS',L('TẬP','PRACTICE')],tut:1,jbForce:'blk',need:'me',lost:0};
  G.tutM=newPlayer({hero:'lamelo',team:0,ctrl:'ai',idx:1,sid:'a1',up:[0,0,0,0]});G.tutO=newPlayer({hero:'luka',team:1,ctrl:'ai',idx:0,sid:'b0',up:[0,0,0,0]});G.ps=[G.tutM,G.tutO];tutMe('jordan');lineUp();setOwner(G.me);setControls(null);helpOff=false;hud.classList.add('tut');
  if(NT)NT.destroy();NT=window.NexusTut.make({id:'sz',root:hud,mobile,steps:tutSteps(),active:()=>running&&!paused&&!!G&&!!G.tut,sfx:()=>SFX.coin(),busy:()=>!!UAU||['fly','net','pass'].includes(B.st)||!!G.me.act&&['dnk','hang','drop','lay','upd','jump','drive','shoot','stepb','spin','cross','btb'].includes(G.me.act.k),
    done:()=>{NT=null;hud.classList.remove('tut');SAVE.tutv=window.NexusTut.V;saveNow();showMenu();}});NT.start();}
function startSingle(){if(HMAP[SAVE.hero].lock&&!secretOk())SAVE.hero='curry';const fmt=SAVE.fmt,diff=SAVE.diff,pool=HEROES.filter(h=>!h.lock).map(h=>h.id).filter(i=>i!==SAVE.hero).sort(()=>Math.random()-.5);
  const A=[SAVE.hero,...pool.splice(0,fmt-1)],Bt=pool.splice(0,fmt),lv=[0,0,1,3][diff],ps=[];
  A.forEach((h,i)=>ps.push(newPlayer({hero:h,team:0,ctrl:i===0?'me':'ai',idx:i,sid:'a'+i,up:i===0?SAVE.up[h]:[1,1,1,1],fit:i===0?myLook():null})));
  Bt.forEach((h,i)=>ps.push(newPlayer({hero:h,team:1,ctrl:'ai',idx:i,sid:'b'+i,up:[lv,lv,lv,lv]})));
  beginMatch({ps,fmt,diff,names:['NEXUS',LL(pick(OPPN)).toUpperCase()]});}
function mvpOf(){let best=null,bs=-1e9;const win=G.score[0]>G.score[1]?0:1;for(const p of G.ps){const b=p.box,s=b.pts+b.reb*1.2+b.ast*1.5+b.stl*2+b.blk*2+b.ank+(p.team===win?4:0);if(s>bs){bs=s;best=p;}}return best;}
function finish(netData){if(!G||G.done)return;G.done=true;popT=.01;noteT=.01;
  if(netData){for(const p of G.ps){const b=netData.bx&&netData.bx[p.sid];if(b)p.box=netBox(b);}if(netData.sc)G.score=[netData.sc[0]|0,netData.sc[1]|0];}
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
function fitClick(id){SAVE.fits=SAVE.fits||[];if(!id){SAVE.fit='';saveNow();}else{const f=FMAP[id];if(!f)return;
    if(!SAVE.fits.includes(id)){if(SAVE.dia<f.p){note(L('Chưa đủ kim cương','Not enough diamonds'));return;}SAVE.dia-=f.p;SAVE.fits.push(id);SFX.coin();}SAVE.fit=id;saveNow();}
  const sc=$('.sz-scr'),y=sc?sc.scrollTop:0;showWardrobe();const s2=$('.sz-scr');if(s2)s2.scrollTop=y;}

/* ===== FASHION SHOP: tops, bottoms, shoes, hair (17 Dec 2026) =====
   10 items per part, 190-450 diamonds. SAVE.cl={own:[ids],w:{t,b,s,h}} (worn pieces).
   A worn piece replaces that part of a worn outfit set (SAVE.fit). myLook() is what your player wears everywhere,
   lookCode()/lookParse() send it online so other players see it. 3D try-on preview (PV) + 3D thumbnails (TH). */
const CLT=[
 {id:'t_sun',n:['Áo Đấu Hoàng Hôn','Sunset Jersey'],p:190,st:'jersey',c:'#ff7a1a',c2:'#7b2ff7',tr:'#ffe14d',nc:'#ffffff',pat:'sunset'},
 {id:'t_graf',n:['Áo Thun Graffiti','Graffiti Tee'],p:220,st:'tee',c:'#f4f4f4',c2:'#ff2bd6',tr:'#141414',nc:'#141414',pat:'graffiti'},
 {id:'t_retro',n:['Áo Đấu Cổ Điển 90','Retro 90s Jersey'],p:240,st:'jersey',c:'#10a5a5',c2:'#5b2a86',tr:'#5b2a86',nc:'#ffffff',pat:'pinstripe'},
 {id:'t_ice',n:['Áo Đấu Băng Tuyết','Glacier Jersey'],p:260,st:'comp',c:'#cdeeff',c2:'#2f7bff',tr:'#2f7bff',nc:'#0d3b8a',pat:'crystal'},
 {id:'t_plaid',n:['Áo Thun Ca Rô Đỏ','Red Plaid Tee'],p:280,st:'tee',c:'#b3202a',c2:'#1a1a1a',tr:'#1a1a1a',nc:'#ffffff',pat:'plaid'},
 {id:'t_jacket',n:['Áo Khoác Khởi Động','Warm-up Jacket'],p:320,st:'jacket',c:'#14213d',c2:'#fca311',tr:'#fca311',nc:'#fca311',pat:'warmup'},
 {id:'t_neb',n:['Áo Đấu Thiên Hà','Nebula Jersey'],p:350,st:'jersey',c:'#1a0f3a',c2:'#ff4fd8',tr:'#b38cff',nc:'#ffffff',pat:'nebula'},
 {id:'t_hood',n:['Áo Hoodie Neon Đêm','Neon Night Hoodie'],p:380,st:'hood',c:'#15151d',c2:'#00f0ff',tr:'#ff2bd6',nc:'#00f0ff',pat:'neonhood',glow:1},
 {id:'t_chrome',n:['Áo Đấu Kim Loại','Chrome Jersey'],p:410,st:'jersey',c:'#c9ced6',c2:'#6b7380',tr:'#23272e',nc:'#1b1e24',pat:'chrome',metal:.55},
 {id:'t_dragon',n:['Áo Đấu Rồng Vàng','Golden Dragon Jersey'],p:450,st:'jersey',c:'#a3121b',c2:'#ffcc33',tr:'#ffcc33',nc:'#ffcc33',pat:'dragon'}];
const CLB=[
 {id:'b_sun',n:['Quần Đùi Hoàng Hôn','Sunset Shorts'],p:190,st:'shorts',c:'#ff7a1a',c2:'#7b2ff7',tr:'#ffe14d',pat:'sunset'},
 {id:'b_camo',n:['Quần Lửng Rằn Ri','Camo Long Shorts'],p:210,st:'long',c:'#556b2f',c2:'#2e3b1a',tr:'#2e3b1a',pat:'camo'},
 {id:'b_graf',n:['Quần Lửng Graffiti','Graffiti Long Shorts'],p:230,st:'long',c:'#f4f4f4',c2:'#ff2bd6',tr:'#141414',pat:'graffiti'},
 {id:'b_retro',n:['Quần Cổ Điển 90','Retro 90s Shorts'],p:240,st:'shorts',c:'#10a5a5',c2:'#5b2a86',tr:'#5b2a86',pat:'pinstripe'},
 {id:'b_ice',n:['Quần Băng Tuyết + Quần Bó','Glacier Shorts + Tights'],p:270,st:'tights',c:'#cdeeff',c2:'#2f7bff',tr:'#2f7bff',tc:'#14233f',pat:'crystal'},
 {id:'b_jog',n:['Quần Jogger Đen','Black Joggers'],p:300,st:'pants',c:'#1d1d24',c2:'#3a3a46',tr:'#ffffff',pat:'jogger'},
 {id:'b_track',n:['Quần Gió Khởi Động','Warm-up Track Pants'],p:320,st:'pants',c:'#14213d',c2:'#fca311',tr:'#fca311',pat:'warmup'},
 {id:'b_neb',n:['Quần Thiên Hà','Nebula Shorts'],p:350,st:'shorts',c:'#1a0f3a',c2:'#ff4fd8',tr:'#b38cff',pat:'nebula'},
 {id:'b_chrome',n:['Quần Lửng Kim Loại','Chrome Long Shorts'],p:400,st:'long',c:'#c9ced6',c2:'#6b7380',tr:'#23272e',pat:'chrome',metal:.55},
 {id:'b_dragon',n:['Quần Rồng Vàng','Golden Dragon Shorts'],p:440,st:'shorts',c:'#a3121b',c2:'#ffcc33',tr:'#ffcc33',pat:'dragon'}];
const CLS=[
 {id:'s_bolt',n:['Giày Tia Chớp','Lightning'],p:190,c:'#ffffff',c2:'#ffd23f',so:'#ffffff',lc:'#ffd23f',pat:'bolt'},
 {id:'s_straw',n:['Giày Kem Dâu','Strawberry Cream'],p:200,c:'#fff1e6',c2:'#ff7fa8',so:'#ff7fa8',lc:'#ffffff',pat:'swirl'},
 {id:'s_camo',n:['Giày Cổ Cao Rằn Ri','Camo High'],p:210,hi:1,c:'#556b2f',c2:'#2e3b1a',so:'#d8c99a',lc:'#2e3b1a',pat:'camo'},
 {id:'s_retro',n:['Giày Cổ Điển','Retro High'],p:230,hi:1,c:'#ffffff',c2:'#c0262d',so:'#f4ead2',lc:'#ffffff',pat:'panel'},
 {id:'s_red',n:['Giày Lửa Đỏ','Red Blaze'],p:260,hi:1,c:'#d7141a',c2:'#111111',so:'#111111',lc:'#111111',pat:'flame'},
 {id:'s_ice',n:['Giày Băng','Ice'],p:280,c:'#e8f8ff',c2:'#2f7bff',so:'#8fd3ff',lc:'#2f7bff',pat:'crystal',clear:1},
 {id:'s_shadow',n:['Giày Bóng Tối','Shadow'],p:300,hi:1,c:'#141414',c2:'#c0c0c0',so:'#c0c0c0',lc:'#2a2a2a',pat:'panel',msole:1},
 {id:'s_neon',n:['Giày Neon Đêm','Neon Night'],p:340,c:'#101018',c2:'#ff2bd6',so:'#00f0ff',lc:'#00f0ff',pat:'neon',glow:1},
 {id:'s_galaxy',n:['Giày Thiên Hà','Galaxy'],p:390,hi:1,c:'#1a0f3a',c2:'#b38cff',so:'#ffffff',lc:'#ffffff',pat:'nebula'},
 {id:'s_gold',n:['Giày Vàng Kim','Royal Gold'],p:450,hi:1,c:'#d4a017',c2:'#fff1a8',so:'#ffffff',lc:'#3a2a00',pat:'gold',metal:.7}];
const CLH=[
 {id:'h_plat',n:['Đầu Đinh Bạch Kim','Platinum Buzz'],p:190,st:'buzz',c:'#efe9da'},
 {id:'h_afro',n:['Tóc Afro','Afro'],p:210,st:'afro',c:'#1f1510'},
 {id:'h_bun',n:['Tóc Búi Samurai','Top Knot'],p:230,st:'bun',c:'#2a1c14',c2:'#c0262d'},
 {id:'h_rows',n:['Tóc Tết Xanh','Blue Cornrows'],p:250,st:'rows',c:'#141018',c2:'#2fb8ff'},
 {id:'h_mohawk',n:['Mohawk Đỏ','Red Mohawk'],p:270,st:'mohawk',c:'#e0262b',c2:'#1a1310'},
 {id:'h_flat',n:['Tóc Đầu Vuông','High-Top Fade'],p:290,st:'hightop',c:'#120c09',c2:'#2a1c14'},
 {id:'h_spike',n:['Tóc Dựng Vàng','Golden Spikes'],p:320,st:'spike',c:'#ffd23f',c2:'#8a5a00'},
 {id:'h_curl',n:['Tóc Xoăn Hồng','Pink Curls'],p:350,st:'curls',c:'#ff6fb5'},
 {id:'h_dread',n:['Tóc Dreadlock','Dreadlocks'],p:400,st:'dread',c:'#2a1a10',c2:'#d4a017'},
 {id:'h_fire',n:['Tóc Lửa','Fire Hair'],p:450,st:'fire',c:'#ff3d00',c2:'#ffd23f',glow:1}];
const CLCAT={t:CLT,b:CLB,s:CLS,h:CLH};const CLMAP={};for(const k in CLCAT)CLCAT[k].forEach(it=>{it.k=k;CLMAP[it.id]=it;});
function clSave(){const c=SAVE.cl=SAVE.cl&&typeof SAVE.cl==='object'?SAVE.cl:{};c.own=Array.isArray(c.own)?c.own:[];c.w=c.w&&typeof c.w==='object'?c.w:{};return c;}
function clWorn(k){const c=clSave(),id=c.w[k],it=CLMAP[id];return it&&it.k===k&&c.own.includes(id)?it:null;}
/* what your player wears: {f: outfit set, t,b,s,h: pieces} or null for the team kit */
function myLook(){const f=myFit(),l={f,t:clWorn('t'),b:clWorn('b'),s:clWorn('s'),h:clWorn('h')};return f||l.t||l.b||l.s||l.h?l:null;}
function lookCode(l){l=l===undefined?myLook():l;if(!l)return'';return[l.f?l.f.id:'','t','b','s','h'].map((k,i)=>i?(l[k]?l[k].id:''):k).join('.');}
function lookParse(s){if(typeof s!=='string'||!s||s.length>80)return null;const a=s.split('.'),l={f:FMAP[a[0]]||null};['t','b','s','h'].forEach((k,i)=>{const it=CLMAP[a[i+1]];l[k]=it&&it.k===k?it:null;});return l.f||l.t||l.b||l.s||l.h?l:null;}

/* ---------- painted textures (seeded, so a piece always looks the same) ---------- */
function clRng(id){let h=2166136261;for(const ch of id)h=Math.imul(h^ch.charCodeAt(0),16777619);return()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function clPaint(g,it,w,h,seed){const R=clRng(it.id+(seed||'')),pr=(a,b)=>a+R()*(b-a),pk=a=>a[Math.floor(R()*a.length)];g.save();
  const lg=(stops,x0,y0,x1,y1)=>{const q=g.createLinearGradient(x0,y0,x1,y1);stops.forEach((c,i)=>q.addColorStop(i/(stops.length-1),c));g.fillStyle=q;g.fillRect(0,0,w,h);};
  g.fillStyle=it.c;g.fillRect(0,0,w,h);
  switch(it.pat){
  case'sunset':lg(['#ffd23f','#ff7a1a','#e8345a','#7b2ff7'],0,0,0,h);g.fillStyle='rgba(255,236,150,.9)';g.beginPath();g.arc(w/2,h*.62,w*.26,Math.PI,0);g.fill();
    g.fillStyle='rgba(123,47,247,.85)';for(let i=0;i<6;i++)g.fillRect(0,h*.5+i*h*.035+i*i*.6,w,2+i*.8);
    g.fillStyle='rgba(40,10,60,.75)';for(const x of[w*.12,w*.88]){g.fillRect(x-1.5,h*.55,3,h*.45);for(let a=0;a<6;a++){g.beginPath();g.ellipse(x+Math.cos(a*1.05)*9,h*.55+Math.sin(a*1.05)*3,11,2.6,a*1.05,0,7);g.fill();}}break;
  case'graffiti':{g.fillStyle='#f4f4f4';g.fillRect(0,0,w,h);const cs=['#ff2bd6','#00c2ff','#ffe14d','#39ff88','#ff6a00','#7b2ff7'];
    for(let i=0;i<16;i++){const x=pr(0,w),y=pr(0,h),r=pr(8,26),c=pk(cs),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(.6,c+'aa');q.addColorStop(1,c+'00');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);
      if(R()<.5){g.fillStyle=c;g.fillRect(x-1,y,2.5,pr(8,30));g.beginPath();g.arc(x+.2,y+pr(10,30),2.2,0,7);g.fill();}}
    g.lineCap='round';for(let i=0;i<7;i++){g.strokeStyle=pk(['#141414','#141414',...cs]);g.lineWidth=pr(1.5,4);g.beginPath();let x=pr(0,w),y=pr(0,h);g.moveTo(x,y);for(let s=0;s<4;s++){g.bezierCurveTo(x+pr(-25,25),y+pr(-25,25),x+pr(-25,25),y+pr(-25,25),x=x+pr(-20,20),y=y+pr(-14,14));}g.stroke();}
    g.fillStyle='#141414';for(let i=0;i<5;i++){const x=pr(0,w),y=pr(0,h),r=pr(4,7);g.beginPath();for(let a=0;a<10;a++){const rr=a%2?r*.45:r;g.lineTo(x+Math.cos(a*.628)*rr,y+Math.sin(a*.628)*rr);}g.fill();}break;}
  case'pinstripe':lg([it.c,'#0b8c8c'],0,0,0,h);g.fillStyle=it.c2;for(let x=4;x<w;x+=11)g.fillRect(x,0,1.6,h);g.fillStyle='rgba(255,255,255,.25)';for(let x=9;x<w;x+=11)g.fillRect(x,0,.8,h);
    g.fillStyle=it.c2;g.fillRect(0,0,w*.1,h);g.fillRect(w*.9,0,w*.1,h);g.fillStyle='#ffffff';g.fillRect(w*.1,0,2,h);g.fillRect(w*.9-2,0,2,h);break;
  case'crystal':lg(['#ffffff','#cdeeff','#7cc4ff'],0,0,w*.3,h);for(let i=0;i<26;i++){const x=pr(-10,w),y=pr(-10,h),s=pr(10,30);g.fillStyle=pk(['rgba(255,255,255,.55)','rgba(47,123,255,.22)','rgba(160,220,255,.5)','rgba(13,59,138,.18)']);
    g.beginPath();g.moveTo(x,y);g.lineTo(x+s,y+pr(-6,6));g.lineTo(x+pr(0,s),y+s);g.closePath();g.fill();}g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=1;
    for(let i=0;i<10;i++){const x=pr(0,w),y=pr(0,h),r=pr(3,7);for(let a=0;a<3;a++){g.beginPath();g.moveTo(x-Math.cos(a*1.047)*r,y-Math.sin(a*1.047)*r);g.lineTo(x+Math.cos(a*1.047)*r,y+Math.sin(a*1.047)*r);g.stroke();}}break;
  case'plaid':g.fillStyle=it.c;g.fillRect(0,0,w,h);for(let i=0;i<w;i+=24){g.fillStyle='rgba(20,20,20,.45)';g.fillRect(i,0,12,h);g.fillRect(0,i,w,12);g.fillStyle='rgba(20,20,20,.35)';g.fillRect(i+15,0,3,h);g.fillRect(0,i+15,w,3);
    g.fillStyle='rgba(255,230,180,.55)';g.fillRect(i+20,0,1,h);g.fillRect(0,i+20,w,1);}for(let y=0;y<h;y+=2){g.fillStyle='rgba(0,0,0,.06)';g.fillRect(0,y,w,1);}break;
  case'warmup':lg(['#1d2f57',it.c],0,0,0,h);g.fillStyle=it.c2;g.fillRect(w*.04,0,w*.06,h);g.fillRect(w*.9,0,w*.06,h);g.fillStyle='#ffffff';g.fillRect(w*.12,0,w*.025,h);g.fillRect(w*.855,0,w*.025,h);
    g.fillStyle='rgba(255,255,255,.04)';for(let y=0;y<h;y+=3)g.fillRect(0,y,w,1);break;
  case'nebula':{g.fillStyle='#07051a';g.fillRect(0,0,w,h);for(const[c,a]of[['#7b2ff7',.9],['#ff4fd8',.7],['#2f7bff',.7],['#ff9f1a',.35]])for(let i=0;i<3;i++){const x=pr(0,w),y=pr(0,h),r=pr(w*.25,w*.6),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,c+'00');g.globalAlpha=a*pr(.4,.8);g.fillStyle=q;g.fillRect(0,0,w,h);}
    g.globalAlpha=1;g.fillStyle='#ffffff';for(let i=0;i<90;i++){g.globalAlpha=pr(.3,1);const s=pr(.6,2);g.fillRect(pr(0,w),pr(0,h),s,s);}g.globalAlpha=1;
    for(let i=0;i<4;i++){const x=pr(0,w),y=pr(0,h);g.fillRect(x-4,y-.5,8,1);g.fillRect(x-.5,y-4,1,8);}break;}
  case'neonhood':g.fillStyle=it.c;g.fillRect(0,0,w,h);g.strokeStyle='rgba(0,240,255,.12)';g.lineWidth=1;for(let x=0;x<w;x+=10){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}for(let y=0;y<h;y+=10){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
    g.shadowBlur=8;for(const[c,y]of[['#ff2bd6',h*.72],['#00f0ff',h*.78]]){g.strokeStyle=c;g.shadowColor=c;g.lineWidth=3;g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}g.shadowBlur=0;break;
  case'chrome':lg(['#f4f6f8','#9aa2ad','#e6e9ee','#6b7380','#d8dce2','#a7aeb8'],0,0,w,h*.6);g.globalAlpha=.25;for(let i=0;i<30;i++){g.fillStyle=R()<.5?'#ffffff':'#4a515c';g.fillRect(0,pr(0,h),w,pr(.5,2));}g.globalAlpha=1;
    g.strokeStyle='#23272e';g.lineWidth=2;g.beginPath();g.moveTo(w*.15,0);g.lineTo(w*.15,h);g.moveTo(w*.85,0);g.lineTo(w*.85,h);g.stroke();break;
  case'dragon':{lg(['#c4161f','#7d0b12'],0,0,0,h);g.strokeStyle='rgba(255,204,51,.35)';g.lineWidth=1.2;for(let y=0,r=0;y<h+10;y+=7,r++)for(let x=(r%2)*7;x<w+10;x+=14){g.beginPath();g.arc(x,y,7,0,Math.PI);g.stroke();}
    g.strokeStyle='#ffcc33';g.lineWidth=5;g.shadowColor='#ffcc33';g.shadowBlur=6;g.beginPath();g.moveTo(w*.05,h*.95);g.bezierCurveTo(w*.9,h*.85,w*.05,h*.45,w*.7,h*.35);g.bezierCurveTo(w*1.1,h*.25,w*.4,h*.05,w*.85,h*.02);g.stroke();g.shadowBlur=0;
    g.fillStyle='#ffcc33';for(let i=0;i<12;i++){const t=i/12,x=w*(.1+.75*Math.abs(Math.sin(t*5))),y=h*(.95-t*.9);g.beginPath();g.moveTo(x,y);g.lineTo(x+6,y-9);g.lineTo(x+9,y+1);g.fill();}
    g.fillStyle='#ffcc33';g.fillRect(0,0,w*.05,h);g.fillRect(w*.95,0,w*.05,h);break;}
  case'camo':for(let i=0;i<60;i++){g.fillStyle=pk(['#2e3b1a','#8a7a4a','#3a2f1f','#6b8e23','#4a5a2a']);g.beginPath();const x=pr(0,w),y=pr(0,h);g.moveTo(x,y);for(let a=0;a<7;a++)g.lineTo(x+Math.cos(a*.9)*pr(5,16),y+Math.sin(a*.9)*pr(4,12));g.fill();}break;
  case'jogger':for(let y=0;y<h;y++)for(let x=0;x<w;x+=2){if(R()<.18){g.fillStyle=R()<.5?'rgba(255,255,255,.06)':'rgba(0,0,0,.18)';g.fillRect(x,y,2,1);}}g.fillStyle=it.tr;g.fillRect(w*.47,0,w*.06,h);break;
  case'bolt':g.fillStyle=it.c;g.fillRect(0,0,w,h);g.fillStyle=it.c2;g.beginPath();g.moveTo(w*.38,h*.15);g.lineTo(w*.62,h*.15);g.lineTo(w*.5,h*.45);g.lineTo(w*.68,h*.45);g.lineTo(w*.34,h*.92);g.lineTo(w*.45,h*.55);g.lineTo(w*.3,h*.55);g.closePath();g.fill();break;
  case'swirl':g.strokeStyle=it.c2;g.lineWidth=3;for(let i=0;i<6;i++){const x=pr(0,w),y=pr(0,h);g.beginPath();for(let a=0;a<12;a+=.3)g.lineTo(x+Math.cos(a)*a*1.6,y+Math.sin(a)*a*1.1);g.stroke();}break;
  case'panel':g.fillStyle=it.c2;g.fillRect(0,0,w*.22,h);g.fillRect(w*.78,0,w*.22,h);g.fillRect(0,h*.82,w,h*.18);g.strokeStyle='rgba(0,0,0,.25)';g.setLineDash([2,2]);g.strokeRect(w*.24,h*.06,w*.52,h*.72);g.setLineDash([]);break;
  case'flame':g.fillStyle='#d7141a';g.fillRect(0,0,w,h);for(let i=0;i<10;i++){const x=i*w/9;g.fillStyle=i%2?'#ff6a00':'#ffd23f';g.beginPath();g.moveTo(x-10,h);g.quadraticCurveTo(x-8,h*.55,x+pr(-5,5),h*pr(.15,.4));g.quadraticCurveTo(x+9,h*.6,x+10,h);g.fill();}break;
  case'neon':g.fillStyle=it.c;g.fillRect(0,0,w,h);g.shadowBlur=6;for(let i=0;i<4;i++){g.strokeStyle=i%2?'#ff2bd6':'#00f0ff';g.shadowColor=g.strokeStyle;g.lineWidth=2.5;g.beginPath();g.moveTo(0,h*(.2+i*.2));g.lineTo(w,h*(.1+i*.2)+8);g.stroke();}g.shadowBlur=0;break;
  case'gold':lg(['#8a6a00','#ffe680','#c99a10','#fff1a8','#a77d00'],0,0,w,h);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(0,h*.3,w,3);break;}
  g.restore();}
const CLTX={};function clTex(key,w,h,draw){if(!CLTX[key]){const c=cvs(w,h);draw(c.getContext('2d'),w,h);CLTX[key]=ctex(c);}return CLTX[key];}
function clMat(key,w,h,draw,o){const k='m:'+key;if(!CLTX[k])CLTX[k]=new T.MeshStandardMaterial(Object.assign({map:clTex(key,w,h,draw),roughness:.75},o||{}));return CLTX[k];}
function clNum(g,num,name,it,w,top){g.textAlign='center';g.textBaseline='middle';g.fillStyle=it.nc;if(name){g.font='800 17px Inter,Arial';g.lineWidth=3;g.strokeStyle=it.tr;g.strokeText(name.toUpperCase().slice(0,10),w/2,top+20);g.fillText(name.toUpperCase().slice(0,10),w/2,top+20);}
  g.font='900 70px Inter,Arial';g.lineWidth=7;g.strokeStyle=it.tr;const y=top+(name?84:76);g.strokeText(num,w/2,y);g.fillText(num,w/2,y);g.lineWidth=2;g.strokeStyle='rgba(255,255,255,.55)';g.strokeText(num,w/2,y);}
/* top: front / back / side materials */
function topMats(it,H){const o={roughness:it.metal?.32:.78,metalness:it.metal||0};
  const face=(back)=>(g,w,h)=>{clPaint(g,it,w,h,back?'b':'f');const st=it.st;
    if(st==='jersey'||st==='comp'){g.fillStyle=it.tr;if(!back){g.beginPath();g.moveTo(w*.3,0);g.lineTo(w/2,h*.2);g.lineTo(w*.7,0);g.lineTo(w*.62,0);g.lineTo(w/2,h*.13);g.lineTo(w*.38,0);g.fill();}else g.fillRect(w*.3,0,w*.4,5);
      g.fillRect(0,0,w*.08,h*.32);g.fillRect(w*.92,0,w*.08,h*.32);g.fillRect(0,h-6,w,6);g.fillStyle='rgba(255,255,255,.7)';g.fillRect(0,h-8,w,1.5);
      clNum(g,H.num,back?H.n:null,it,w,back?6:18);if(!back){g.fillStyle=it.tr;g.font='900 11px Inter,Arial';g.textAlign='center';g.fillText('NEXUS',w/2,h*.93);}}
    else if(st==='tee'){g.fillStyle=it.tr;g.beginPath();g.ellipse(w/2,0,w*.2,back?6:h*.1,0,0,Math.PI);g.fill();g.fillStyle=it.c;g.beginPath();g.ellipse(w/2,0,w*.16,back?3:h*.075,0,0,Math.PI);g.fill();
      g.fillStyle='rgba(0,0,0,.12)';g.fillRect(0,h-5,w,5);
      if(!back){if(it.pat==='graffiti'){g.save();g.translate(w/2,h*.48);g.rotate(-.12);g.font='900 30px Inter,Arial';g.textAlign='center';g.lineWidth=7;g.strokeStyle='#141414';g.strokeText('NEXUS',0,0);const q=g.createLinearGradient(-50,0,50,0);q.addColorStop(0,'#ff2bd6');q.addColorStop(.5,'#ffe14d');q.addColorStop(1,'#00c2ff');g.fillStyle=q;g.fillText('NEXUS',0,0);g.restore();}
        else{g.fillStyle='rgba(0,0,0,.22)';g.fillRect(w*.6,h*.26,w*.2,h*.2);g.strokeStyle='rgba(255,230,180,.7)';g.setLineDash([2,2]);g.strokeRect(w*.6,h*.26,w*.2,h*.2);g.setLineDash([]);}}
      else clNum(g,H.num,H.n,Object.assign({},it,{nc:'#ffffff',tr:'#1a1a1a'}),w,10);}
    else if(st==='hood'){g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,h-10,w,10);
      if(!back){g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.moveTo(w*.22,h*.86);g.lineTo(w*.3,h*.58);g.lineTo(w*.7,h*.58);g.lineTo(w*.78,h*.86);g.fill();g.strokeStyle=it.c2;g.lineWidth=1.5;g.shadowColor=it.c2;g.shadowBlur=5;g.stroke();
        g.font='900 26px Inter,Arial';g.textAlign='center';g.fillStyle=it.tr;g.shadowColor=it.tr;g.shadowBlur=10;g.fillText('NX',w/2,h*.38);g.shadowBlur=0;}
      else{g.font='900 46px Inter,Arial';g.textAlign='center';g.textBaseline='middle';g.lineWidth=3;g.strokeStyle=it.c2;g.shadowColor=it.c2;g.shadowBlur=12;g.strokeText(String(H.num),w/2,h*.45);g.shadowBlur=0;g.font='800 13px Inter,Arial';g.fillStyle=it.tr;g.fillText(H.n.toUpperCase().slice(0,10),w/2,h*.15);}}
    else if(st==='jacket'){g.fillStyle=it.c2;g.fillRect(0,0,w,8);g.fillRect(0,h-9,w,9);
      if(!back){g.fillStyle='#b8bec8';g.fillRect(w/2-2,0,4,h);g.fillStyle='#e8ecf2';for(let y=4;y<h;y+=5)g.fillRect(w/2-3,y,6,1.5);g.fillStyle='#d8dce2';g.fillRect(w/2-3,h*.18,6,10);
        g.fillStyle=it.c2;g.font='900 18px Inter,Arial';g.textAlign='center';g.fillText(String(H.num),w*.27,h*.3);}
      else clNum(g,H.num,H.n,it,w,10);}};
  const side=(g,w,h)=>{clPaint(g,it,w,h,'s');g.fillStyle=it.tr;g.fillRect(w*.42,0,w*.16,h);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(w*.42,0,1.5,h);g.fillRect(w*.58-1.5,0,1.5,h);};
  const sm=clMat(it.id+':s',64,160,side,o);
  return[sm,sm,mat(it.st==='hood'||it.st==='jacket'?it.c:it.tr,{roughness:.8}),sm,clMat(it.id+':f:'+H.id,128,160,face(0),o),clMat(it.id+':b:'+H.id,128,160,face(1),o)];}
/* bottoms: front / back / side materials */
function botMats(it){const o={roughness:it.metal?.32:.8,metalness:it.metal||0};
  const face=(g,w,h)=>{clPaint(g,it,w,h,'p');g.fillStyle=it.tr;g.fillRect(0,0,w,9);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,9,w,2);if(it.st==='shorts'||it.st==='tights'||it.st==='long'){g.fillRect(w/2-1,h*.4,2,h*.6);g.fillStyle=it.tr;g.fillRect(0,h-6,w,6);}
    g.fillStyle='rgba(255,255,255,.85)';g.fillRect(w*.47,11,1.4,12);g.fillRect(w*.53,11,1.4,14);};
  const side=(g,w,h)=>{clPaint(g,it,w,h,'q');g.fillStyle=it.tr;g.fillRect(0,0,w,9);g.fillStyle=it.c2;g.fillRect(w*.36,9,w*.28,h);g.fillStyle=it.tr;g.fillRect(w*.36,9,2,h);g.fillRect(w*.64-2,9,2,h);};
  const fm=clMat(it.id+':f',128,96,face,o),sm=clMat(it.id+':s',64,96,side,o);return[sm,sm,mat(it.tr),fm,fm,fm];}
function legMat(it){return clMat(it.id+':l',96,128,(g,w,h)=>{clPaint(g,it,w,h,'l');g.fillStyle=it.c2;g.fillRect(w*.7,0,w*.12,h);g.fillStyle=it.tr;g.fillRect(w*.7,0,2,h);g.fillRect(w*.82-2,0,2,h);if(it.st==='long'){g.fillStyle=it.tr;g.fillRect(0,h-7,w,7);}},{roughness:it.metal?.32:.8,metalness:it.metal||0});}
/* shoe: upper side / laces / toe / heel */
function shoeMats(it){const o={roughness:it.metal?.28:.55,metalness:it.metal||0};
  const up=clMat(it.id+':u',128,64,(g,w,h)=>{clPaint(g,it,w,h,'u');g.fillStyle=it.c2;g.fillRect(0,0,w*.18,h);g.fillRect(w*.82,0,w*.18,h);
      g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=1;g.setLineDash([2,2]);g.beginPath();g.moveTo(w*.2,h*.1);g.quadraticCurveTo(w*.5,h*.35,w*.8,h*.1);g.stroke();g.setLineDash([]);
      /* side logo: a star in a ring (our own mark) */
      g.save();g.translate(w/2,h*.58);g.fillStyle=it.c2;g.strokeStyle=it.c===it.c2?'#ffffff':it.c2;g.lineWidth=3;g.beginPath();g.arc(0,0,h*.26,0,7);g.stroke();g.beginPath();for(let a=0;a<10;a++){const r=a%2?h*.08:h*.19;g.lineTo(Math.cos(a*.628-1.571)*r,Math.sin(a*.628-1.571)*r);}g.fill();g.restore();
      g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,0,w,3);},o);
  const lace=clMat(it.id+':lc',64,128,(g,w,h)=>{g.fillStyle=it.c;g.fillRect(0,0,w,h);g.fillStyle=it.c2;g.fillRect(0,0,w*.18,h);g.fillRect(w*.82,0,w*.18,h);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(w*.3,h*.08,w*.4,h*.6);
      g.fillStyle=it.lc;for(let y=h*.1;y<h*.66;y+=h*.075){g.save();g.translate(w/2,y);g.rotate(.35);g.fillRect(-w*.24,-2.5,w*.48,5);g.restore();g.save();g.translate(w/2,y+h*.035);g.rotate(-.35);g.fillRect(-w*.24,-2,w*.48,4);g.restore();}
      g.fillStyle='rgba(255,255,255,.75)';for(let y=h*.1;y<h*.66;y+=h*.075){g.beginPath();g.arc(w*.27,y,2,0,7);g.arc(w*.73,y,2,0,7);g.fill();}},o);
  return{up,lace,toe:mat(it.c,o),c2:mat(it.c2,o),
    sole:it.clear?mat(it.so,{roughness:.15,transparent:true,opacity:.78}):it.glow?mat(it.so,{roughness:.4,emissive:lin(it.so),emissiveIntensity:1.4}):it.msole?mat(it.so,{roughness:.25,metalness:.8}):mat(it.so,{roughness:.6}),
    tread:mat('#2a2a2a',{roughness:.9})};}

/* ---------- geometry helpers ---------- */
function mergeG(list){let n=0;const nl=list.map(g=>{const q=g.index?g.toNonIndexed():g;n+=q.attributes.position.count;return q;});
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3);let o=0;for(const q of nl){pos.set(q.attributes.position.array,o*3);nor.set(q.attributes.normal.array,o*3);o+=q.attributes.position.count;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));return g;}
const _hm4=new T.Matrix4(),_hq=new T.Quaternion(),_hu=new T.Vector3(0,1,0),_hd=new T.Vector3();
/* a geometry whose +y axis points along dir, base at p */
function alongG(g,dir,p){_hd.copy(dir).normalize();_hq.setFromUnitVectors(_hu,_hd);g.applyMatrix4(_hm4.makeRotationFromQuaternion(_hq));g.translate(p.x,p.y,p.z);return g;}
/* point on the unit skull (radius .13, front = +z); th from top, ph around (0 = front) */
function skullPt(th,ph,r){r=r||.13;return new T.Vector3(Math.sin(th)*Math.sin(ph)*r,Math.cos(th)*r,Math.sin(th)*Math.cos(ph)*r);}
const capG=(r,th)=>new T.SphereGeometry(r,18,10,0,Math.PI*2,0,th);
/* skull cap that stays above the brow in front and comes lower at the back */
function capBack(r,thF,thB){const g=new T.SphereGeometry(r,20,12,0,Math.PI*2,0,thB),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),th=Math.acos(clamp(y/r,-1,1)),ph=Math.atan2(x,z),f=(1+Math.cos(ph))/2,lim=thB+(thF-thB)*f*f;if(th>lim){const s=Math.sin(lim),k=Math.sin(th)>1e-4?s/Math.sin(th):0;p.setXYZ(i,x*k,Math.cos(lim)*r,z*k);}}
  g.computeVertexNormals();return g;}
/* hair: returns a Group in skull units (sphere r .13 at the skull centre) */
function hairBuild(it){const G2=new T.Group(),hm=mat(it.c,{roughness:.85}),h2=mat(it.c2||it.c,{roughness:.8});const add=(g,m)=>{const x=new T.Mesh(g,m);G2.add(x);return x;};
  const R=clRng(it.id+'h'),pr=(a,b)=>a+R()*(b-a);
  switch(it.st){
  case'buzz':add(geo('hb_buzz',()=>capBack(.1365,1.05,1.75)),mat(it.c,{roughness:.95}));break;
  case'afro':add(geo('hb_afro',()=>{const L2=[capBack(.14,1.0,1.85)];const big=new T.SphereGeometry(.2,20,14);big.scale(1,.9,.95);big.translate(0,.085,-.035);L2.push(big);
      for(let i=0;i<46;i++){const th=pr(0,1.75),ph=pr(-Math.PI,Math.PI);if(Math.cos(ph)>.3&&th>1.0)continue;const d=skullPt(th,ph,1).multiplyScalar(.19);d.y=d.y*.9+.085;d.z=d.z*.95-.035;const s=new T.SphereGeometry(pr(.035,.055),8,6);s.translate(d.x,d.y,d.z);L2.push(s);}
      const g=mergeG(L2);/* keep the face clear */const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),z=p.getZ(i);if(z>.06&&y<.07){p.setY(i,.07+(.07-y)*.05);}}g.computeVertexNormals();return g;}),hm);break;
  case'bun':add(geo('hb_short',()=>capBack(.139,1.12,1.7)),hm);add(geo('hb_bun',()=>{const s=new T.SphereGeometry(.058,12,8);s.scale(1,.85,1);s.translate(0,.16,-.07);const s2=new T.SphereGeometry(.03,8,6);s2.translate(0,.2,-.08);return mergeG([s,s2]);}),hm);
    add(geo('hb_bunband',()=>{const t=new T.TorusGeometry(.04,.011,6,14);t.rotateX(Math.PI/2+.5);t.translate(0,.123,-.055);return t;}),h2);break;
  case'rows':{const tx=clTex('hair:'+it.id,128,64,(g,w,h)=>{g.fillStyle=it.c;g.fillRect(0,0,w,h);for(let x=0;x<w;x+=8){g.fillStyle=(x/8)%3===0?it.c2:'#2a2230';g.fillRect(x+1,0,5,h);g.fillStyle='rgba(0,0,0,.45)';for(let y=0;y<h;y+=4){g.fillRect(x+1,y,5,1);}g.fillStyle='rgba(255,255,255,.18)';for(let y=2;y<h;y+=4)g.fillRect(x+2,y,2,1);}});
    add(geo('hb_rows',()=>capBack(.1375,1.08,1.72)),new T.MeshStandardMaterial({map:tx,roughness:.8}));break;}
  case'mohawk':add(geo('hb_fade',()=>capBack(.1345,1.1,1.7)),mat(it.c2,{roughness:.95}));
    add(geo('hb_mohawk',()=>{const L2=[];for(let i=0;i<13;i++){const a=-.95+i*.19;const p=skullPt(Math.abs(a),a<0?0:Math.PI,.12);const n=p.clone().normalize();const l=.13+.05*Math.sin(i/12*Math.PI);const c=new T.ConeGeometry(.045,l,4);c.scale(.42,1,1);c.translate(0,l/2,0);L2.push(alongG(c,n.add(new T.Vector3(0,.25,-.35)),p));}
      const base=new T.BoxGeometry(.055,.05,.24);base.translate(0,.12,-.02);L2.push(base);return mergeG(L2);}),hm);break;
  case'hightop':add(geo('hb_fade2',()=>capBack(.1345,1.15,1.7)),mat(it.c2,{roughness:.95}));add(geo('hb_hightop',()=>{const c=new T.CylinderGeometry(.113,.133,.08,20);c.translate(0,.118,-.014);const t=new T.CylinderGeometry(.1,.113,.016,20);t.translate(0,.166,-.014);return mergeG([c,t]);}),hm);break;
  case'spike':add(geo('hb_short2',()=>capBack(.138,1.1,1.7)),mat(it.c2,{roughness:.9}));add(geo('hb_spike',()=>{const L2=[];for(let i=0;i<24;i++){const th=pr(.05,1.15),ph=pr(-Math.PI,Math.PI);const p=skullPt(th,ph,.125);const n=p.clone().normalize();n.y+=.6;n.z-=.15;const l=pr(.08,.13);const c=new T.ConeGeometry(pr(.026,.036),l,5);c.translate(0,l/2,0);L2.push(alongG(c,n,p));}return mergeG(L2);}),hm);break;
  case'curls':add(geo('hb_curl',()=>{const L2=[capBack(.141,1.05,1.85)];for(let i=0;i<70;i++){const th=pr(0,1.95),ph=pr(-Math.PI,Math.PI);if(Math.cos(ph)>.2&&th>1.0)continue;const p=skullPt(th,ph,.145);const s=new T.SphereGeometry(pr(.026,.038),7,5);s.translate(p.x,p.y,p.z);L2.push(s);}return mergeG(L2);}),hm);break;
  case'dread':add(geo('hb_dcap',()=>capBack(.14,1.08,1.7)),hm);{const ends=[];add(geo('hb_dread',()=>{const L2=[];for(let i=0;i<30;i++){const ph=-Math.PI+(i+.5)/30*Math.PI*2;if(Math.cos(ph)>.45)continue;const th=Math.cos(ph)>0?1.05:pr(1.1,1.5);const p=skullPt(th,ph,.135);const l=Math.cos(ph)>0?pr(.12,.16):pr(.2,.3);
        const out=new T.Vector3(p.x,0,p.z).normalize().multiplyScalar(.25);const dir=new T.Vector3(out.x,-1,out.z);const c=new T.CylinderGeometry(.017,.014,l,6);c.translate(0,-l/2,0);c.scale(1,1,1);
        _hd.copy(dir).normalize();_hq.setFromUnitVectors(new T.Vector3(0,-1,0),_hd);c.applyMatrix4(_hm4.makeRotationFromQuaternion(_hq));c.translate(p.x,p.y,p.z);L2.push(c);ends.push(p.clone().add(_hd.clone().multiplyScalar(l*.92)));}return mergeG(L2);}),hm);
      add(geo('hb_beads',()=>{const L2=[];(ends.length?ends:[]).forEach(e=>{const s=new T.CylinderGeometry(.021,.021,.03,8);s.translate(e.x,e.y,e.z);L2.push(s);});return L2.length?mergeG(L2):new T.BufferGeometry();}),mat(it.c2,{roughness:.3,metalness:.8}));}break;
  case'fire':{add(geo('hb_fcap',()=>capBack(.138,1.1,1.7)),mat('#2a0d05',{roughness:.9}));
    const fl=(k,col,ei,sc)=>add(geo('hb_fire'+k,()=>{const L2=[];for(let i=0;i<16;i++){const th=pr(.05,1.1),ph=pr(-Math.PI,Math.PI);const p=skullPt(th,ph,.12);const n=p.clone().normalize();n.y+=1.3;n.z-=.4;const l=pr(.13,.24)*sc;const c=new T.ConeGeometry(.045*sc,l,6);c.translate(0,l/2,0);L2.push(alongG(c,n,p));}return mergeG(L2);}),mat(col,{roughness:.5,emissive:lin(col),emissiveIntensity:ei}));
    fl('a',it.c,1.2,1);const inner=fl('b',it.c2,1.6,.72);inner.scale.setScalar(.98);break;}}
  return G2;}
/* the detailed shoe, in the knee group's space (old box shoe sat at y -.46, z +.05) */
function shoeBuild(it){const m=shoeMats(it),S=new T.Group(),add=(k,f,mm)=>{const x=new T.Mesh(geo('sh_'+k,f),mm);S.add(x);return x;};
  add('sole',()=>{const g=new T.BoxGeometry(.122,.026,.28);g.translate(0,-.487,.055);return g;},m.sole);
  add('tread',()=>{const g=new T.BoxGeometry(.116,.006,.27);g.translate(0,-.502,.055);return g;},m.tread);
  add('mid',()=>{const g=new T.BoxGeometry(.126,.009,.284);g.translate(0,-.47,.055);return g;},m.c2);
  add('upper',()=>{const g=new T.BoxGeometry(.106,.062,.2);g.translate(0,-.435,.03);return g;},[m.up,m.up,m.lace,m.toe,m.toe,m.c2]);
  add('toe',()=>{const g=new T.SphereGeometry(.056,14,8,0,Math.PI*2,0,Math.PI/2);g.scale(.95,.95,1.25);g.translate(0,-.466,.13);return g;},m.toe);
  add('heel',()=>{const g=new T.BoxGeometry(.112,.054,.055);g.translate(0,-.44,-.06);return g;},m.c2);
  add('tongue',()=>{const g=new T.BoxGeometry(.052,.016,.07);g.rotateX(-.5);g.translate(0,-.395,.02);return g;},m.toe);
  if(it.hi){add('hi',()=>{const g=new T.CylinderGeometry(.064,.068,.11,12,1,true);g.translate(0,-.375,-.01);return g;},new T.MeshStandardMaterial({map:m.up.map,side:T.DoubleSide,roughness:m.up.roughness,metalness:m.up.metalness}));
    add('strap',()=>{const g=new T.BoxGeometry(.136,.022,.1);g.translate(0,-.355,0);return g;},m.c2);}
  else add('collar',()=>{const g=new T.TorusGeometry(.055,.012,6,14);g.rotateX(Math.PI/2);g.translate(0,-.405,-.02);return g;},m.c2);
  return S;}
/* dress a body built by makeBody: M has chest, shorts, hair, band, shoes, arms, legs */
function dressBody(B2,l){const sc=B2.sc,H=B2.H;
  if(l.t){const it=l.t;B2.chest.material=topMats(it,H);const o={roughness:it.metal?.32:.78,metalness:it.metal||0};const cm=mat(it.c,o),c2=mat(it.c2,o),trm=mat(it.tr,o);
    const sleeve=(arm,len,fo)=>{const s=new T.Mesh(geo('slv'+len,()=>{const g=new T.CylinderGeometry(.071,.064,len,10);g.translate(0,-len/2+.015,0);return g;}),it.st==='tee'?legMat(Object.assign({},it,{st:'tee'})):cm);s.scale.setScalar(sc);arm.sh.add(s);
      const cf=new T.Mesh(geo('cuff'+len,()=>{const g=new T.CylinderGeometry(.067,.067,.018,10);g.translate(0,-len+.02,0);return g;}),it.st==='tee'?trm:c2);cf.scale.setScalar(sc);arm.sh.add(cf);
      if(fo){const f=new T.Mesh(geo('fslv',()=>{const g=new T.CylinderGeometry(.06,.052,.25,10);g.translate(0,-.125,0);return g;}),cm);f.scale.setScalar(sc);arm.el.add(f);
        const c=new T.Mesh(geo('fcuff',()=>{const g=new T.CylinderGeometry(.055,.055,.03,10);g.translate(0,-.255,0);return g;}),c2);c.scale.setScalar(sc);arm.el.add(c);}};
    if(it.st==='tee'){sleeve(B2.aL,.17);sleeve(B2.aR,.17);}
    if(it.st==='hood'||it.st==='jacket'){sleeve(B2.aL,.31,1);sleeve(B2.aR,.31,1);}
    if(it.st==='comp'){const s=new T.Mesh(geo('comp',()=>{const g=new T.CylinderGeometry(.058,.05,.3,10);g.translate(0,-.15,0);return g;}),c2);s.scale.setScalar(sc);B2.aR.sh.add(s);
      const f=new T.Mesh(geo('compf',()=>{const g=new T.CylinderGeometry(.049,.041,.27,10);g.translate(0,-.135,0);return g;}),c2);f.scale.setScalar(sc);B2.aR.el.add(f);}
    if(it.st==='hood'){const hd=new T.Mesh(geo('hood',()=>{const g=new T.SphereGeometry(.17,14,8,Math.PI*.15,Math.PI*1.7,.35,1.4);g.rotateY(Math.PI);g.scale(1,.75,.75);g.translate(0,.62,-.06);return g;}),new T.MeshStandardMaterial({color:lin(it.c),roughness:.8,side:T.DoubleSide}));hd.scale.setScalar(sc);B2.torso.add(hd);
      const dm=mat(it.c2,{emissive:lin(it.c2),emissiveIntensity:1.2});for(const x of[-.05,.05]){const d=new T.Mesh(geo('draw',()=>{const g=new T.CylinderGeometry(.006,.006,.14,5);g.translate(0,-.07,0);return g;}),dm);d.position.set(x*sc,.6*sc,.128*sc);d.scale.setScalar(sc);B2.torso.add(d);}}
    if(it.st==='jacket'){const cl=new T.Mesh(geo('jcol',()=>{const g=new T.CylinderGeometry(.088,.1,.07,14,1,true);g.translate(0,.62,0);return g;}),new T.MeshStandardMaterial({color:lin(it.c2),roughness:.7,side:T.DoubleSide}));cl.scale.setScalar(sc);B2.torso.add(cl);}}
  if(l.b){const it=l.b;B2.shorts.material=botMats(it);const lm=legMat(it),trm=mat(it.tr,{roughness:.7});
    const wb=new T.Mesh(geo('waist',()=>{const g=new T.BoxGeometry(.47,.04,.29);g.translate(0,.075,0);return g;}),trm);wb.scale.setScalar(sc);B2.shorts.parent.add(wb);
    for(const lg of[B2.lL,B2.lR]){
      if(it.st==='long'){const t=new T.Mesh(geo('lthigh',()=>{const g=new T.CylinderGeometry(.112,.1,.36,10);g.translate(0,-.17,0);return g;}),lm);t.scale.setScalar(sc);lg.hp.add(t);}
      if(it.st==='tights'){const tm2=mat(it.tc,{roughness:.45});const t=new T.Mesh(geo('tthigh',()=>{const g=new T.CylinderGeometry(.085,.069,.46,10);g.translate(0,-.23,0);return g;}),tm2);t.scale.setScalar(sc);lg.hp.add(t);
        const s=new T.Mesh(geo('tshin',()=>{const g=new T.CylinderGeometry(.065,.055,.34,10);g.translate(0,-.17,0);return g;}),tm2);s.scale.setScalar(sc);lg.kn.add(s);
        const k=new T.Mesh(geo('tknee',()=>new T.SphereGeometry(.07,10,6)),mat(it.c2,{roughness:.6}));k.position.z=.02*sc;k.scale.set(sc,sc*.8,sc*.6);lg.kn.add(k);}
      if(it.st==='pants'){const t=new T.Mesh(geo('pthigh',()=>{const g=new T.CylinderGeometry(.1,.08,.48,10);g.translate(0,-.23,0);return g;}),lm);t.scale.setScalar(sc);lg.hp.add(t);
        const s=new T.Mesh(geo('pshin',()=>{const g=new T.CylinderGeometry(.079,.066,.38,10);g.translate(0,-.18,0);return g;}),lm);s.scale.setScalar(sc);lg.kn.add(s);
        const cf=new T.Mesh(geo('pcuff',()=>{const g=new T.CylinderGeometry(.064,.064,.04,10);g.translate(0,-.38,0);return g;}),mat(it.pat==='jogger'?it.c2:it.c,{roughness:.9}));cf.scale.setScalar(sc);lg.kn.add(cf);}}}
  if(l.s){for(const lg of[B2.lL,B2.lR]){if(lg.shoe)lg.shoe.visible=false;const s=shoeBuild(l.s);s.scale.setScalar(sc);lg.kn.add(s);}}
  if(l.h){if(B2.hairM)B2.hairM.visible=false;if(B2.band)B2.band.visible=false;const h=hairBuild(l.h);h.position.y=.1*sc;h.scale.set(sc*.92,sc*1.05,sc);B2.head.add(h);}}

/* ---------- 3D try-on preview + 3D thumbnails ---------- */
const PV={on:false,r:null,scene:null,cam:null,body:null,key:'',yaw:-.35,drag:null,focus:'all',fy:1,fd:4.6,ty:0,tryId:'',tab:'t',idle:0};
function pvLights(S){S.add(new T.HemisphereLight(lin('#dfe8ff'),lin('#3a2a20'),.75));const k=new T.DirectionalLight(lin('#fff4e0'),1.15);k.position.set(2.5,4,4);S.add(k);
  const r1=new T.DirectionalLight(lin('#6fb8ff'),.7);r1.position.set(-4,2.5,-3);S.add(r1);const r2=new T.DirectionalLight(lin('#ff9a4a'),.45);r2.position.set(4,1.5,-3);S.add(r2);}
function pvEnsure(){if(PV.r)return;const r=PV.r=new T.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));r.outputEncoding=T.sRGBEncoding;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.1;r.setClearColor(0,0);
  r.domElement.style.cssText='width:100%;height:100%;display:block;touch-action:none;cursor:grab';
  const S=PV.scene=new T.Scene();pvLights(S);PV.cam=new T.PerspectiveCamera(30,.75,.05,50);
  const pod=new T.Mesh(new T.CylinderGeometry(.75,.82,.14,48),new T.MeshStandardMaterial({color:lin('#1b2033'),roughness:.35,metalness:.4}));pod.position.y=-.07;S.add(pod);
  const rg=new T.Mesh(new T.TorusGeometry(.76,.012,6,64),new T.MeshBasicMaterial({color:lin('#ffd23f')}));rg.rotation.x=Math.PI/2;rg.position.y=.001;S.add(rg);PV.ring=rg;
  const top=new T.Mesh(new T.RingGeometry(.2,.7,48),new T.MeshBasicMaterial({color:lin('#ffd23f'),transparent:true,opacity:.07}));top.rotation.x=-Math.PI/2;top.position.y=.002;S.add(top);
  const el=r.domElement;el.addEventListener('pointerdown',e=>{PV.drag={x:e.clientX,y:PV.yaw};el.setPointerCapture(e.pointerId);el.style.cursor='grabbing';});
  el.addEventListener('pointermove',e=>{if(PV.drag){PV.yaw=PV.drag.y+(e.clientX-PV.drag.x)*.012;PV.idle=0;}});
  const up=()=>{PV.drag=null;el.style.cursor='grab';};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('wheel',e=>{e.preventDefault();PV.zoom=clamp((PV.zoom||1)*(e.deltaY>0?1.1:.9),.45,1.4);},{passive:false});}
/* the look shown on the preview: what you wear, with the item you tapped tried on */
function pvLook(){const w=myLook()||{f:null,t:null,b:null,s:null,h:null},l=Object.assign({},w),id=PV.tryId;
  if(id&&CLMAP[id])l[CLMAP[id].k]=CLMAP[id];else if(id&&FMAP[id]){l.f=FMAP[id];l.t=l.b=null;}else if(id==='def')return null;return l;}
function bodyFor(hero,l){const M=makeBody(hero,COLS[0][0],COLS[0][1],l);const p={M,H:M.H,x:0,z:0,y:0,f:0,spd:0,ph:0,act:null,stun:0,st:HMAP[hero].s,cd:{},cross:1};pose(p,1);pose(p,1);return p;}
function pvBuild(){const l=pvLook(),key=SAVE.hero+'|'+lookCode(l);if(key===PV.key&&PV.body)return;PV.key=key;if(PV.body){PV.scene.remove(PV.body.M.R);PV.scene.remove(PV.body.M.sh);}
  PV.body=bodyFor(SAVE.hero,l);PV.scene.add(PV.body.M.R);PV.scene.add(PV.body.M.sh);PV.body.M.sh.position.y=.004;}
const PVF={all:[.5,4.6],t:[.7,2.3],b:[.45,2.3],s:[.08,1.35],h:[.9,1.5],f:[.6,3]};
function pvTick(dt){if(!PV.on)return;const host=$('.sz-pv');if(!host||!PV.r){PV.on=false;return;}if(PV.r.domElement.parentNode!==host)host.appendChild(PV.r.domElement);
  const w=host.clientWidth|0,h=host.clientHeight|0;if(!w||!h)return;if(PV.w!==w||PV.h!==h){PV.w=w;PV.h=h;PV.r.setSize(w,h,false);PV.cam.aspect=w/h;PV.cam.updateProjectionMatrix();}
  pvBuild();const b=PV.body,s=b.H.h/1.98;PV.idle+=dt;if(!PV.drag&&PV.idle>2.5)PV.yaw+=dt*.35;b.M.R.rotation.y=PV.yaw;b.ph+=dt*.8;
  b.M.torso.rotation.x=Math.sin(PV.idle*1.6)*.015;b.M.aL.sh.rotation.z=-.12-Math.sin(PV.idle*1.6)*.02;b.M.aR.sh.rotation.z=.12+Math.sin(PV.idle*1.6)*.02;
  const f=PVF[PV.focus]||PVF.all,ty=(PV.focus==='h'?b.H.h-.1:PV.focus==='s'?.08:f[0]*b.H.h),fd=f[1]*(PV.focus==='s'||PV.focus==='h'?1:s)*(PV.zoom||1),k=1-Math.exp(-dt*5);
  PV.ty+=(ty-PV.ty)*k;PV.fd+=(fd-PV.fd)*k;PV.cam.position.set(0,PV.ty+.15+PV.fd*.08,PV.fd);PV.cam.lookAt(0,PV.ty,0);PV.ring.material.color.setHSL(.13,1,.55+Math.sin(PV.idle*3)*.08);PV.r.render(PV.scene,PV.cam);}
/* 3D thumbnails, rendered once per item and hero */
const TH={r:null,scene:null,cam:null,img:{}};
function thumb(id){const key=id+'|'+SAVE.hero;if(TH.img[key])return TH.img[key];
  if(!TH.r){TH.r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});TH.r.setSize(168,168,false);TH.r.outputEncoding=T.sRGBEncoding;TH.r.toneMapping=T.ACESFilmicToneMapping;TH.r.toneMappingExposure=1.1;TH.r.setClearColor(0,0);
    TH.scene=new T.Scene();pvLights(TH.scene);TH.cam=new T.PerspectiveCamera(30,1,.03,20);}
  const it=CLMAP[id],f=FMAP[id],l={f:f||null,t:null,b:null,s:null,h:null};if(it)l[it.k]=it;const b=bodyFor(SAVE.hero,l),M=b.M,H=b.H,s=H.h/1.98;TH.scene.add(M.R);
  const k=it?it.k:'f',C=TH.cam;
  if(k==='t'){M.R.rotation.y=-.35;C.position.set(0,1.42*s,1.8*s);C.lookAt(0,1.3*s,0);}
  else if(k==='f'){M.R.rotation.y=-.35;C.position.set(0,1.15*s,2.6*s);C.lookAt(0,1.05*s,0);}
  else if(k==='b'){M.R.rotation.y=-.4;C.position.set(0,.88*s,2.05*s);C.lookAt(0,.74*s,0);}
  else if(k==='s'){M.R.rotation.y=-1.1;M.aL.sh.visible=M.aR.sh.visible=true;C.position.set(.05,.4*s,.86*s);C.lookAt(0,.09*s,.04);}
  else{M.R.rotation.y=-.5;C.position.set(0,H.h-.04*s,.82*s);C.lookAt(0,H.h-.15*s,0);}
  C.updateProjectionMatrix();TH.r.render(TH.scene,C);TH.scene.remove(M.R);try{TH.img[key]=TH.r.domElement.toDataURL('image/png');}catch(_){TH.img[key]='';}return TH.img[key];}

/* ---------- the shop screen ---------- */
const CLTABS=[['t','👕',['Áo','Tops']],['b','🩳',['Quần','Bottoms']],['s','👟',['Giày','Shoes']],['h','💇',['Tóc','Hair']],['f','🎽',['Bộ đồ','Outfits']]];
function clOwned(id){return FMAP[id]?(SAVE.fits||[]).includes(id):clSave().own.includes(id);}
function clIsWorn(id){if(FMAP[id]){const f=myFit();return!!f&&f.id===id;}const it=CLMAP[id];return!!it&&clSave().w[it.k]===id&&clOwned(id);}
function showWardrobe(tab){if(tab)PV.tab=tab;const tb=PV.tab;pvEnsure();PV.on=true;PV.focus=PV.tryId&&(CLMAP[PV.tryId]||FMAP[PV.tryId])?(CLMAP[PV.tryId]?CLMAP[PV.tryId].k:'f'):'all';
  const list=tb==='f'?FITS:CLCAT[tb],sel=PV.tryId&&(CLMAP[PV.tryId]||FMAP[PV.tryId])||null,lk=myLook();
  const wornNames=lk?['f','t','b','s','h'].filter(k=>lk[k]).map(k=>LL(lk[k].n)).join(' · '):L('Đồng phục đội','Team kit');
  let bar='';if(sel){const own=clOwned(sel.id),on=clIsWorn(sel.id);
    bar=`<div class="sz-clbar"><div><b>${esc(LL(sel.n))}</b><div style="font-size:12px;opacity:.75">${own?L('Đã có trong tủ','In your wardrobe'):L('Đang mặc thử','Trying it on')}</div></div>
    ${on?`<button class="sz-b g" data-clb="off">${L('Cởi ra','Take off')}</button><span class="sz-cltag">✅ ${L('Đang mặc','Wearing')}</span>`:own?`<button class="sz-b" data-clb="wear">${L('Mặc','Wear')}</button>`:`<button class="sz-b" data-clb="buy">${L('Mua','Buy')} · <span class="sz-gem" style="color:#141414">${sel.p}</span></button>`}</div>`;}
  else bar=`<div class="sz-clbar"><div style="opacity:.8">${L('Bấm một món để mặc thử trên người cầu thủ.','Tap an item to try it on your player.')}</div></div>`;
  screen(`<div class="sz-box sz-wr"><div class="sz-h">👕 ${L('Cửa hàng thời trang · Tủ đồ','Fashion shop · Wardrobe')}</div>
  <div class="sz-wrg"><div class="sz-wrl"><div class="sz-pv"></div><div class="sz-pvn"><b>${esc(HMAP[SAVE.hero].full)}</b><br><span>${L('Đang mặc','Wearing')}: ${esc(wornNames)}</span></div>
    <div class="sz-row"><button class="sz-b g" data-clb="def">🔄 ${L('Bộ mặc định','Default kit')}</button></div><div class="sz-pvh">${L('Kéo để xoay · cuộn để phóng to','Drag to turn · scroll to zoom')}</div></div>
  <div class="sz-wrr"><div class="sz-seg">${CLTABS.map(([k,e,n])=>`<button class="${k===tb?'on':''}" data-clt="${k}">${e} ${LL(n)}<small>${k==='f'?FITS.length:10} ${L('món','items')}</small></button>`).join('')}</div>
    ${bar}<div class="sz-clg">${list.map(it=>{const own=clOwned(it.id),on=clIsWorn(it.id),tr=PV.tryId===it.id;return`<button class="sz-cli${on?' on':''}${tr?' tr':''}" data-cli="${it.id}"><img src="${thumb(it.id)}" alt=""><b>${esc(LL(it.n))}</b><i>${on?'✅ '+L('Đang mặc','Wearing'):own?L('Đã có','Owned'):`<span class="sz-gem">${it.p}</span>`}</i></button>`;}).join('')}</div></div></div>
  <div class="sz-row"><button class="sz-b g" data-a="menu">${L('Quay lại','Back')}</button></div></div>`);
  pvTick(0);}
function clRedraw(){const g=$('.sz-clg'),y=g?g.scrollTop:0,sc=$('.sz-scr'),y2=sc?sc.scrollTop:0;showWardrobe();const g2=$('.sz-clg');if(g2)g2.scrollTop=y;const s2=$('.sz-scr');if(s2)s2.scrollTop=y2;}
function clClick(t){const d=t.dataset;
  if(d.clt){PV.tab=d.clt;PV.tryId='';clRedraw();const g=$('.sz-clg');if(g)g.scrollTop=0;return true;}
  if(d.cli){PV.tryId=PV.tryId===d.cli&&!clOwned(d.cli)?'':d.cli;PV.idle=0;PV.yaw=CLMAP[d.cli]&&CLMAP[d.cli].k==='h'?-.5:-.35;clRedraw();return true;}
  if(d.clb){const id=PV.tryId,f=FMAP[id],it=CLMAP[id],c=clSave();SAVE.fits=SAVE.fits||[];
    if(d.clb==='def'){SAVE.fit='';c.w={};PV.tryId='';saveNow();note(L('Đã mặc lại bộ mặc định','Back to the default kit'));clRedraw();return true;}
    if(!f&&!it)return true;
    if(d.clb==='buy'){if(clOwned(id))return true;if(SAVE.dia<(f||it).p){note(L('Chưa đủ kim cương','Not enough diamonds'));return true;}SAVE.dia-=(f||it).p;if(f)SAVE.fits.push(id);else c.own.push(id);SFX.coin();note(L('Đã mua! Cầu thủ của bạn đang mặc nó','Bought! Your player is wearing it'));}
    if(d.clb==='buy'||d.clb==='wear'){if(f){SAVE.fit=id;delete c.w.t;delete c.w.b;}else c.w[it.k]=id;}
    if(d.clb==='off'){if(f)SAVE.fit='';else delete c.w[it.k];}
    saveNow();topBar();clRedraw();return true;}
  return false;}

/* controls shown in the help bar and on touch screens, per mode */
/* ===== TOUCH BUTTONS (22 Dec 2026): one big shoot button in the corner, every other key in arcs around it.
   TIC = own drawn icons (48x48), TB_DEF = match keys, tbLay = sizes and places, tbTick = live state (called from hudStep). */
const TIC=(()=>{const hd=(x,y)=>`<circle cx="${x}" cy="${y}" r="4.4" fill="#fff" stroke="none"/>`,ln=d=>`<path d="${d}"/>`,
  bl=(x,y,r)=>{r=r||5.6;return`<g stroke="#5a2300" stroke-width="1.1"><circle cx="${x}" cy="${y}" r="${r}" fill="#ff9326"/><path d="M${x-r} ${y}H${x+r}M${x} ${y-r}V${y+r}"/></g>`;},
  rim=(x,y)=>`<g stroke-width="2.6"><path stroke="#ff7a2e" d="M${x} ${y}h13"/><path stroke="#dfe9ff" stroke-width="1.5" d="M${x+1.5} ${y+1.5}l2.5 8h5l2.5-8M${x+4} ${y+1.5}l3 8M${x+9} ${y+1.5}l-3 8"/></g>`,
  hi=(d,w)=>`<path stroke="#ffe14d" stroke-width="${w||3}" d="${d}"/>`,
  num=(t,b)=>hi('M9 33A18 18 0 1 1 39 33M39 33l1.5-7.5M39 33l-7-2.5')+`<text x="24" y="28" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="14" fill="#fff" stroke="none">${t}</text>`+(b||bl(24,39,5));
  const S={
  j:hd(20,16)+ln('M20 23L20 32M20 32L14 42M20 32L27 41M20 24L29 21L31 13M20 24L26 15')+bl(34,8),
  jd:hd(22,17)+ln('M22 24L22 33M22 33L16 43M22 33L28 43M22 25L13 18L13 8M22 25L31 18L32 11')+bl(37,7)+hi('M44 14l-3-1M40 17l-2-3',2.4),
  e:hd(12,13)+ln('M12 20L12 30M12 30L6 41M12 30L18 41M12 22L23 21')+bl(30,21,6)+hi('M39 14l6 7l-6 7'),
  ec:hd(15,14)+ln('M15 21L15 31M15 31L9 42M15 31L21 42M15 23L25 18L25 8')+hi('M33 12q5 6 0 13M38 8q9 10 0 21'),
  r:rim(32,15)+hd(16,17)+ln('M16 24L15 32M15 32L23 35L21 43M15 32L7 39M16 24L24 19L26 12M16 25L9 29')+bl(28,7,5),
  k:rim(30,12)+hd(14,17)+ln('M14 24L15 32M15 32L9 42M15 32L23 36L23 43M14 25L22 28')+bl(25,28,4.8)+hi('M30 37Q43 36 42 27M42 25l-4 4M42 25l4 4',2.6),
  t:rim(32,17)+hd(18,15)+ln('M17 22L14 31M14 31L21 35L17 42M14 31L6 36M17 22L25 13L33 10M17 23L10 19')+bl(37,10,5.4),
  y:hd(24,14)+ln('M24 21L24 31M24 31L19 40M24 31L29 40M24 23L31 26')+bl(34,27,4.4)+hi('M12 34Q3 27 11 20M11 20l-5 .5M11 20l.5 5M36 16Q45 21 40 31M40 31l5-2M40 31l-2-5',2.6),
  u:hi('M7 13L21 34M27 34L41 13M41 13l-7 2.5M41 13l.5 7')+bl(24,37,6.4)+ln('M5 7l5 0M38 7l5 0'),
  o:hd(30,12)+ln('M30 19L27 29M27 29L34 41M27 29L21 40M30 21L37 26')+bl(40,28,4.8)+hi('M16 20H4M4 20l5-5M4 20l5 5M15 30h-6'),
  v:hi('M36 21Q46 27 36 33Q24 38 12 33Q2 27 12 21',2.6)+hd(24,10)+ln('M24 17L24 30M24 30L18 43M24 30L30 43M24 19L16 26M24 19L32 26')+bl(38,32,5),
  g:bl(31,18,9.5)+ln('M5 40L14 32Q12 22 18 13M14 32Q19 24 25 21M15 33Q22 31 27 27M14 34Q21 38 29 34')+hi('M43 30l3 4M37 34l1 5',2.4),
  ' ':hd(24,9)+ln('M24 16L24 25M24 25L17 29L18 35M24 25L31 29L30 35M24 18L15 14L12 7M24 18L33 14L36 7')+hi('M16 44l8-5l8 5'),
  f:`<path d="M27 3L9 27H21L17 45L39 19H26L31 3Z" fill="#fff" stroke="#ffb300" stroke-width="2"/>`,
  shift:hd(30,10)+ln('M27 17L22 27M22 27L30 32L28 42M22 27L17 35L8 35M27 18L35 23L41 19M27 18L18 18L14 24')+hi('M4 14h9M2 27h8',2.4),
  one:rim(31,18)+hd(17,16)+ln('M16 23L13 32M13 32L20 36L16 43M13 32L5 37M16 23L24 14L32 11')+bl(36,10),
  two:rim(31,18)+hd(17,17)+ln('M16 24L13 33M13 33L20 37L16 44M13 33L5 38M16 23L22 12L31 8M16 24L26 18L33 13')+bl(36,9),
  tom:rim(33,20)+hd(23,16)+ln('M22 23L19 32M19 32L26 36L23 43M19 32L11 37M22 23L18 13L11 12M22 24L30 21')+bl(8,9)+hi('M14 5Q25 0 34 10M34 10v-5M34 10h-5',2.4),
  rev:rim(4,18)+hd(30,17)+ln('M31 24L32 33M32 33L26 38L30 44M32 33L40 38M30 24L24 14L15 11')+bl(11,10)+hi('M38 22Q46 14 38 7M38 7l5 0M38 7l1 5',2.4),
  cradle:hd(16,12)+ln('M16 19L16 30M16 30L10 42M16 30L22 42M16 21L27 31Q38 30 36 19')+bl(30,22,6.4)+hi('M41 11Q35 5 28 9M28 9l5 2M28 9l1.5-5',2.4),
  s360:num('360'),s540:num('540'),s720:num('720'),
  wind:hi('M24 6A18 18 0 1 1 6 24M6 24l-4 5M6 24l5 4.5')+ln('M24 24L24 9M24 24L37 32M24 24L11 32')+bl(24,8,5.4),
  btl:hd(24,8)+ln('M24 15L24 24M24 24L12 27L9 38M24 24L36 27L39 38M24 17L16 22L20 30M24 17L32 21')+bl(24,33,5.4)+hi('M14 43Q24 47 34 43',2.4),
  ft:rim(33,17)+`<path stroke="#fff" stroke-width="3" d="M5 43H20"/>`+hi('M9 37Q14 8 34 10M34 10l-5-4M34 10l-4 5')+bl(15,20,5)+ln('M28 43h3M37 43h3'),
  pump:bl(24,24,8)+hi('M9 30V10M9 10l-5 6M9 10l5 6M39 18V38M39 38l-5-6M39 38l5-6'),
  back:hi('M35 18Q45 23 36 29Q24 34 12 29Q3 23 13 18',2.6)+hd(24,8)+ln('M24 15L24 27M24 27L15 32L18 42M24 27L32 33L29 42M24 16L15 13')+bl(38,27),
  elbow:`<path stroke="#ff7a2e" d="M5 13H31"/>`+ln('M20 13L20 6L27 9M20 13L25 23M25 27L25 34M25 34L20 44M25 34L31 43')+hd(33,20)+bl(11,24,5),
  self:`<rect x="31" y="4" width="12" height="22" rx="1.5" fill="rgba(255,255,255,.25)" stroke-width="2.6"/>`+hi('M9 38Q14 16 29 14M29 14Q21 24 23 33M23 33l-4-4M23 33l3.5-4.5')+bl(9,38),
  scorp:rim(4,21)+hd(31,24)+ln('M30 30L36 39M36 39L30 44M36 39L43 43M31 30Q43 25 38 12Q30 3 20 8')+bl(14,11)+hi('M25 15l-4 5',2.4),
  w360:hi('M24 4A15 15 0 1 1 9 19M9 19l-4 4.5M9 19l4.5 4')+ln('M24 19L24 8M24 19L33 25M24 19L15 25')+bl(24,7,4.6)+`<text x="24" y="46" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="12" fill="#fff" stroke="none">360</text>`,
  g360:num('360',ln('M24 32L14 36L13 45M24 32L34 36L35 45')+bl(24,41,4.6))};
  return k=>`<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${S[k]||''}</svg>`;})();
/* touch buttons, second version (23 Dec 2026): few small buttons, each holds up to 5 moves: tap, or press and drag up / left / down / right.
   {id, colour, x, y (centre from the right / bottom edge), z size, a: {t,u,l,d,r: [key, label, icon]}, hold: the key acts while pressed} */
const TA=()=>({j:['j',L('Ném','Shoot'),'j'],jd:['j',L('Chặn','Block'),'jd'],g:['g',L('Cướp','Steal'),'g'],e:['e',L('Chuyền','Pass'),'e'],ec:['e',L('Gọi bóng','Call'),'ec'],r:['r',L('Lên rổ','Layup'),'r'],t:['t',L('Úp rổ','Dunk'),'t'],k:['k',L('Luồn','Up-under'),'k'],kf:['k',L('Ngả ném','Fade'),'o'],
  s:[' ',L('Nhảy','Jump'),' '],y:['y',L('Xoay','Spin'),'y'],u:['u',L('Đảo','Cross'),'u'],o:['o',L('Lùi','Step'),'o'],v:['v',L('Sau lưng','Behind'),'v'],f:['f',L('Chiêu','Skill'),'f']});
const TB_DEF=()=>{const A=TA();return[{id:'shot',c:'or',x:50,y:50,z:66,hold:1,a:{t:A.j}},{id:'pass',c:'gn',x:130,y:46,z:46,a:{t:A.e}},{id:'lay',c:'rd',x:110,y:107,z:48,a:{t:A.r,u:A.t,l:A.k}},{id:'drib',c:'bu',x:50,y:131,z:48,a:{t:A.u,u:A.y,l:A.v,d:A.o}},{id:'skill',c:'go',x:171,y:98,z:40,a:{t:A.f}}];};
const TB_DK=()=>{const N={one:['Một tay','One'],two:['Hai tay','Two'],tom:['Tomahawk','Tomahawk'],rev:['Úp ngược','Reverse'],cradle:['Ôm bóng','Cradle'],s360:['Xoay 360','360'],wind:['Cối xay','Windmill'],btl:['Qua háng','Legs'],s540:['Xoay 540','540'],ft:['Bay xa','FT line'],pump:['Bơm bóng','Pump'],back:['Sau lưng','Behind'],elbow:['Khuỷu tay','Elbow'],self:['Tự tung','Off glass'],scorp:['Bọ cạp','Scorpion'],w360:['360 cối xay','360 mill'],g360:['360 háng','360 legs'],s720:['Xoay 720','720']};
  const g=(id,c,x,y,o)=>{const a={};for(const d in o)a[d]=[DST[o[d]].k,LL(N[o[d]]),o[d]];return{id,c,x,y,z:52,a};};
  return[g('d1','or',72,66,{t:'one',u:'two',l:'tom',d:'rev',r:'cradle'}),g('d2','bu',146,66,{t:'wind',u:'btl',l:'back',d:'pump'}),g('d3','gn',72,140,{t:'ft',u:'self',l:'scorp',d:'elbow'}),g('d4','rd',146,140,{t:'s360',u:'s540',l:'s720',d:'w360',r:'g360'})];};
const TDIR={u:[0,-1],l:[-1,0],d:[0,1],r:[1,0]};
let TBL=[],tbKey='',tbW=0,tbH=0,tbTip=0;
function tbDraw(el,a){const s=Object.keys(a).map(d=>d+a[d][2]).join();if(el.dataset.s===s)return;el.dataset.s=s;const D=Object.keys(TDIR).filter(d=>a[d]);el.setAttribute('aria-label',Object.values(a).map(v=>v[1]).join(', '));
  el.innerHTML=`<u></u>${TIC(a.t[2])}<em></em><b>${a.t[1]}</b>`+D.map(d=>`<s class="${d}"></s>`).join('')+D.map(d=>`<span class="p ${d}" data-i="${a[d][2]}">${TIC(a[d][2])}<b>${a[d][1]}</b></span>`).join('');}
function tbSet(mode){const tb=$('.sz-tb');if(!tb)return;TBL=mode==='dunk'?TB_DK():mode==='3pt'?TB_DEF().slice(0,1):TB_DEF();
  tb.innerHTML=TBL.map(b=>`<button type="button" data-b="${b.id}" class="c-${b.c}${b.id==='shot'?' big':''}"></button>`).join('');tb.querySelectorAll('button').forEach((el,q)=>tbDraw(el,TBL[q].a));tb.classList.remove('open');
  $('.sz-touch').dataset.mode=mode||'';tbKey='';tbW=0;}
/* tablets (short side 600 px or more) get bigger controls, lifted off the bottom edge to where the thumbs are; phones keep their size */
const tbTab=()=>Math.min(tbW,tbH)>=600,tbS=()=>tbTab()?clamp(Math.min(tbW,tbH)/470,1.5,1.8):clamp(Math.min(tbW,tbH)/390,.88,1.15);
function tbLay(){const w=tbW=view.clientWidth||innerWidth;tbH=view.clientHeight||innerHeight;const s=tbS();
  hud.classList.toggle('mob',mobile);hud.classList.toggle('pt',w<620);const up=tbTab()?clamp(tbH*.15,90,170):0,sd=tbTab()?12:0;hud.style.setProperty('--s',s);hud.style.setProperty('--up',up+'px');hud.style.setProperty('--sd',sd+'px');
  $('.sz-tb').querySelectorAll('button').forEach((el,q)=>{const b=TBL[q],z=b.z*s;el.style.cssText=`width:${z}px;height:${z}px;right:${b.x*s-z/2+sd}px;bottom:${b.y*s-z/2+up}px`;});}
function tbTick(){const tc=$('.sz-touch'),lob=LOB.on,on=lob||!!G&&!G.done&&!$('.sz-scr');tc.hidden=!on;tc.classList.toggle('lob',lob);if(!on){if(joy.x||joy.y)joy.x=joy.y=0;return;}
  if((view.clientWidth||innerWidth)!==tbW||(view.clientHeight||innerHeight)!==tbH)tbLay();
  if(!lob&&!tbTip&&G.phase==='live'&&G.mode!=='3pt'&&popT<=0&&noteT<=0){tbTip=1;note(L('Giữ nút để xem chiêu, kéo 4 hướng để ra chiêu','Hold a button to see its moves, drag to use one'));noteT=5;}
  const me=lob?null:G.me,hb=!!me&&has(me),ft=!!G&&G.phase==='ft',mate=!!me&&G.ps.length>2,cd=me?Math.ceil(me.cd.ab||0):0,mt=!!me&&!!B.own&&B.own!==me&&B.own.team===me.team,df=!!me&&!hb&&!ft&&!G.mode;
  const key=[lob,hb,ft,mate,cd,mt,df,!!KEY.shift,me&&me.buffT>0,G&&G.C&&G.C.used?Object.keys(G.C.used).length:0].join();if(key===tbKey)return;tbKey=key;
  tc.querySelector('.sz-joy').classList.toggle('run',!!KEY.shift);if(!me)return;const A=TA();
  tc.querySelectorAll('.sz-tb button').forEach((el,q)=>{const b=TBL[q];
    if(G.mode==='dunk'){el.classList.toggle('used',!!G.C.used[b.a.t[2]]);el.querySelectorAll('.p').forEach(p=>p.classList.toggle('used',!!G.C.used[p.dataset.i]));return;}
    if(G.mode)return;let off=false;
    if(b.id==='shot')b.a={t:df?A.jd:A.j};
    else if(b.id==='pass'){b.a=hb?{t:A.e}:mt?{t:A.ec,u:A.s}:{t:A.g,u:A.s};off=ft||hb&&!mate;}
    else if(b.id==='skill'){off=ft;b.hold=me.H.ab.k==='meteor'?1:0;/* the Secret player's meter: press and hold */el.style.setProperty('--cd',cd>0?Math.min(100,me.cd.ab/me.H.ab.cd*100)+'%':'0%');el.classList.toggle('live',me.buffT>0);el.classList.toggle('dim',cd>0);}
    else{off=ft||!hb;if(b.id==='lay')b.a={t:A.r,u:A.t,l:me.H.id==='kobe'?A.kf:A.k};}
    tbDraw(el,b.a);if(b.id==='skill')el.querySelector('em').textContent=cd>0?(cd>99?'✕':cd):'';
    el.classList.toggle('off',off);});}
function setControls(mode){let help;
  if(mode==='dunk'){help=[['WASD',['Chạy','Run']],['Shift',['Chạy nhanh','Sprint']]].concat(Object.keys(DST).map(s=>[DST[s].k.toUpperCase(),DST[s].n]));}
  else if(mode==='3pt'){help=[['J',['Giữ rồi thả trúng ô xanh. Quả cuối mỗi giá được 2 điểm','Hold, release on green. Last ball of each rack is worth 2']],['Esc',['Tạm dừng','Pause']]];}
  else help=null;
  tbSet(mode);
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
function rackBuild(sd){sd=sd||1;rackClear();rackG=new T.Group();scene.add(rackG);const mm=ballMesh.material.clone();mm.color=lin('#8fb8ff');
  RACKS.forEach(([x,z],i)=>{const g=new T.Group();g.position.set(sd*(x-.7),0,z*1.0+(z===0?.9:-Math.sign(z)*.0)+(Math.abs(z)>6?-Math.sign(z)*.0:0));
    const st=new T.Mesh(new T.BoxGeometry(.9,.5,.3),mat('#333a4a'));st.position.y=.25;g.add(st);
    for(let b=0;b<5;b++){const m=new T.Mesh(ballMesh.geometry,b===4?mm:ballMesh.material);m.position.set(-.34+b*.17,.62,0);m.scale.setScalar(.9);g.add(m);}
    rackG.add(g);});}
function rackClear(){if(rackG){scene.remove(rackG);rackG=null;}}
function rackShow(){if(!rackG||!G||!G.C)return;const C=G.C;rackG.children.forEach((g,i)=>{const left=i<C.rack?0:i>C.rack?5:4-C.ball;g.children.forEach((m,j)=>{if(j>0)m.visible=(j-1)>=5-left;});});}
function rivalsPick(n){return HEROES.filter(h=>!h.lock&&h.id!==SAVE.hero).sort(()=>Math.random()-.5).slice(0,n);}
function startContest(kind){if(HMAP[SAVE.hero].lock&&!secretOk())SAVE.hero='curry';
  const me=newPlayer({hero:SAVE.hero,team:0,ctrl:'me',idx:0,sid:'a0',up:SAVE.up[SAVE.hero],fit:myLook()});
  beginMatch({ps:[me],fmt:1,diff:1,first:0,mode:kind,clock:kind==='3pt'?60:0,names:[L('BẠN','YOU'),L('KỶ LỤC','BEST')]});
  G.C={k:kind,rack:0,ball:0,wait:.6,n:0,st:'ready',used:{},line:''};G.introT=2;
  if(kind==='3pt'){G.score[1]=SAVE.best3|0;rackBuild();cTeleport(0);pop(L('THI NÉM 3 ĐIỂM','3-POINT CONTEST'),'#ffd23f');}
  else{G.score[1]=SAVE.bestDk|0;dReset();pop(L('THI ÚP RỔ','DUNK CONTEST'),'#ff6a00');}
  setOwner(me);}
function cTeleport(r){const me=G.me,[x,z]=RACKS[r];me.x=me.nx=x;me.z=me.nz=z;me.vx=me.vz=0;me.act=null;me.y=0;me.f=Math.atan2(rimX(0)-x,-z);rackShow();}
function dReset(){const me=G.me;me.x=me.nx=1.5;me.z=me.nz=rnd(-3,3);me.vx=me.vz=0;me.act=null;me.y=0;me.dsty=null;me.f=Math.PI/2;setOwner(me);G.C.st='ready';
  G.C.line=L('Lượt ','Dunk ')+(G.C.n+1)+'/5 · '+(mobile?L('chạy vào, bấm hoặc kéo nút để úp','run in, tap or drag a button'):L('chạy vào rồi bấm phím kiểu úp rổ','run in, press a dunk key'));}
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
function contestScore(p,pts,type){const C=G.C;if(G.duel){duelScore(p);return;}if(C.k==='3pt'){sbPlay('swish',.6,1);const v=C.ball===4?2:1;G.score[0]+=v;p.box.pts+=v;pop((v===2?L('BÓNG VÀNG ','MONEY BALL ')+'+2':'+1'),v===2?'#8fb8ff':'#3dff7a');SFX.coin();cmFx(v===2?'c3money':'c3make',p);}
  else{fx('dunk',p);}}
function contestTick(dt){if(G.duel){duelTick(dt);return;}const C=G.C,me=G.me;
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
    G.score[0]+=sum;me.box.pts+=sum;C.n++;
    pop(sum+L(' ĐIỂM',' POINTS'),C.make?(sum>=47?'#ff6a00':'#ffd23f'):'#ff7a7a');note(L('Giám khảo','Judges')+': '+j.join(' · ')+(C.make?'':' · '+L('Trượt rồi!','Missed!')));SFX[sum>=45?'coin':'click']();
    C.st='score';C.wait=2.2;me.dsty=null;cmJudge(sum,C.make);return;}
  if(C.st==='score'){C.wait-=dt;if(C.wait>0)return;if(C.n>=5){contestEnd();return;}dReset();}}
/* ---------- REAL LEADERBOARD (18 Dec 2026): contest high scores of real Nexus accounts, Firestore rrlb/{uid} {name,dk,k3,at}. Guests must sign in to post. ---------- */
const LB={top:{},err:{},busy:0};
// 3-point scores over 20 posted before R3CUT came from the easier contest. They count as R3OLD (the owner's latest round; theirs was the only such row on 22 Dec 2026).
const R3CUT=Date.UTC(2026,11,22,15,0),R3OLD=15,lbOld=d=>(d.k3|0)>20&&!!(d.at&&d.at.toMillis&&d.at.toMillis()<R3CUT),lbVal=(d,f)=>f==='k3'&&lbOld(d)?R3OLD:d[f]|0;
const lbF=k=>k==='3pt'?'k3':'dk',lbBest=k=>SAVE[k==='3pt'?'best3':'bestDk']|0;
function lbDb(){const ND=window.NexusData,fb=window.firebase;if(!fb||!fb.firestore||!ND||ND.mode!=='cloud')return null;try{return fb.firestore();}catch(_){return null;}}
function lbMember(){const u=window.NexusData&&window.NexusData.user;return !!(lbDb()&&u&&u.uid&&!u.anon&&!u.local);}
async function lbLoad(k){const db=lbDb();if(!db)throw new Error('off');const f=lbF(k),s=await db.collection('rrlb').orderBy(f,'desc').limit(20).get();
  LB.top[k]=s.docs.map(d=>({uid:d.id,n:String(d.data().name||'?'),t:lbVal(d.data(),f)})).filter(r=>r.t>0).sort((a,b)=>b.t-a.t);
  if(lbMember()){try{const u=window.NexusData.user,me=await db.collection('rrlb').doc(u.uid).get(),bk=k==='3pt'?'best3':'bestDk';LB.mine=LB.mine||{};LB.mine[k]=me.exists?lbVal(me.data(),f):0;
    if(me.exists&&lbOld(me.data()))me.ref.set({k3:R3OLD,at:firebase.firestore.FieldValue.serverTimestamp()},{merge:true}).catch(e=>console.warn(e));
    if(LB.mine[k]>(SAVE[bk]|0)){SAVE[bk]=LB.mine[k];saveNow();}}catch(_){}}
  return LB.top[k];}
async function lbSubmit(k){const db=lbDb(),u=window.NexusData.user;if(!db||!lbMember())throw new Error('signin');const f=lbF(k),best=lbBest(k);if(best<=0)throw new Error('zero');
  const ref=db.collection('rrlb').doc(u.uid),name=String(u.name||L('Người chơi','Player')).slice(0,24);
  await db.runTransaction(async tx=>{const s=await tx.get(ref),d={name,at:firebase.firestore.FieldValue.serverTimestamp()};if(s.exists&&lbOld(s.data()))d.k3=R3OLD;d[f]=Math.max(s.exists?lbVal(s.data(),f):0,best);tx.set(ref,d,{merge:true});});}
function lbHTML(k){const rows=LB.top[k],u=window.NexusData&&window.NexusData.user,uid=u&&u.uid,best=lbBest(k),mine=rows&&(rows.find(r=>r.uid===uid)||(LB.mine&&LB.mine[k]?{t:LB.mine[k]}:null));
  let list;if(!lbDb())list=`<div style="opacity:.8">${L('Bảng xếp hạng cần mạng và chỉ có khi chơi trên web Nexus.','The leaderboard needs a connection and works only on the Nexus site.')}</div>`;
  else if(LB.err[k])list=`<div style="opacity:.8">${L('Chưa tải được bảng xếp hạng. Thử lại sau nhé.','Could not load the leaderboard. Try again later.')}</div>`;
  else if(!rows)list=`<div style="opacity:.7">${L('Đang tải…','Loading…')}</div>`;
  else if(!rows.length)list=`<div style="opacity:.8">${L('Chưa có ai trên bảng. Hãy là người đầu tiên!','No one on the board yet. Be the first!')}</div>`;
  else list=`<table class="sz-tbl"><tr><th>#</th><th>${L('Người chơi','Player')}</th><th>${L('Điểm','Score')}</th></tr>${rows.slice(0,10).map((r,i)=>`<tr class="${r.uid===uid?'me':''}"><td>${i+1}</td><td>${esc(r.n)}${r.uid===uid?' ('+L('bạn','you')+')':''}</td><td><b>${r.t}</b></td></tr>`).join('')}${mine&&rows.indexOf(mine)>=10?`<tr class="me"><td>${rows.indexOf(mine)+1}</td><td>${esc(mine.n)} (${L('bạn','you')})</td><td><b>${mine.t}</b></td></tr>`:''}</table>`;
  let act='';if(lbDb()){if(!lbMember())act=`<div style="font-size:13px;opacity:.85;margin-top:8px">${L('Khách cần đăng nhập tài khoản Nexus để đưa điểm cao lên bảng.','Guests need to sign in to a Nexus account to post a high score.')}</div><div class="sz-row" style="margin-top:6px"><button class="sz-b big" data-a="lbgoogle" data-k="${k}">${L('Đăng nhập Google','Sign in with Google')}</button><button class="sz-b g" data-a="lbsignin">${L('Đăng nhập bằng email','Sign in with email')}</button></div>`;
    else if(best<=0)act=`<div style="font-size:13px;opacity:.8;margin-top:8px">${L('Chơi một lượt để có điểm cao rồi đưa lên bảng.','Play a round to set a high score, then post it.')}</div>`;
    else if(mine&&mine.t>=best)act=`<div style="font-size:13px;opacity:.85;margin-top:8px">✓ ${L('Điểm cao nhất của bạn ('+best+') đã có trên bảng.','Your high score ('+best+') is on the board.')}</div>`;
    else if(rows)act=`<div class="sz-row" style="margin-top:8px"><button class="sz-b big" data-a="lbsend" data-k="${k}"${LB.busy?' disabled':''}>📤 ${L('Đưa điểm cao '+best+' lên bảng xếp hạng','Post high score '+best+' to the leaderboard')}</button></div>`;}
  return`<div class="sz-card sz-lb" data-k="${k}"><b>🌐 ${L('Bảng xếp hạng · người chơi thật','Leaderboard · real players')}</b><div style="margin-top:6px">${list}</div>${act}</div>`;}
function lbPaint(k){const el=$('.sz-lb[data-k="'+k+'"]');if(!el)return;const d=document.createElement('div');d.innerHTML=lbHTML(k);el.replaceWith(d.firstChild);}
function lbRefresh(k){if(!lbDb()){lbPaint(k);return;}LB.err[k]=0;lbLoad(k).catch(e=>{console.warn(e);LB.err[k]=1;}).then(()=>lbPaint(k));}
function showBoard(k){k=k==='3pt'?'3pt':'dunk';const tab=(v,t)=>`<button class="${v===k?'on':''}" data-a="board" data-k="${v}">${t}</button>`;
  screen(`<div class="sz-box" style="width:min(560px,100%)"><div class="sz-h">🏆 ${L('Bảng xếp hạng','Leaderboard')}</div><div class="sz-seg">${tab('dunk',L('Thi úp rổ','Dunk contest'))}${tab('3pt',L('Thi ném 3 điểm','3-point contest'))}</div>
  <div style="font-size:13px;opacity:.85;margin:6px 0">${L('Kỷ lục của bạn: ','Your best: ')}<b>${lbBest(k)}</b></div>${lbHTML(k)}
  <div class="sz-row"><button class="sz-b g" data-a="contest">${L('Về Contest','Back to Contest')}</button><button class="sz-b big" data-a="${k==='3pt'?'c3pt':'cdunk'}">${L('Chơi','Play')}</button></div></div>`);lbRefresh(k);}
async function lbAct(a,k){const ND=window.NexusData;
  if(a==='lbsignin'){location.hash='#sign-in';return;}
  if(a==='lbgoogle'){try{await ND.signInGoogle();}catch(e){console.warn(e);note(L('Chưa đăng nhập được. Thử lại nhé.','Sign-in did not finish. Try again.'));return;}
    for(let i=0;i<40&&!lbMember();i++)await new Promise(r=>setTimeout(r,100));if(!lbMember())return;if(lbBest(k)>0){LB.top[k]=null;lbPaint(k);a='lbsend';}else{lbRefresh(k);return;}}
  if(a==='lbsend'){if(LB.busy)return;LB.busy=1;lbPaint(k);try{await lbSubmit(k);note(L('Đã đưa điểm lên bảng xếp hạng!','Score posted to the leaderboard!'));SFX.coin();}catch(e){console.warn(e);note(L('Chưa gửi được điểm. Thử lại sau nhé.','Could not post the score. Try again later.'));}LB.busy=0;lbRefresh(k);}}
const lbSync=()=>{if(lbMember())lbLoad('3pt').catch(()=>{});};lbSync();   // bring the account's record to this device before the first round
const lbOff=window.NexusData&&window.NexusData.on?window.NexusData.on('user',()=>{lbSync();const el=$('.sz-lb');if(el)setTimeout(()=>lbRefresh(el.dataset.k),300);}):null;
function contestEnd(){if(G.done)return;G.done=true;popT=.01;noteT=.01;rackClear();const C=G.C,mine=G.score[0];
  const bk=C.k==='3pt'?'best3':'bestDk',rec=mine>(SAVE[bk]|0);if(rec)SAVE[bk]=mine;
  const gems=20+(rec?60:0)+(C.k==='3pt'?mine*2:Math.round(mine/10));SAVE.dia+=gems;saveNow();
  screen(`<div class="sz-box" style="width:min(560px,100%)"><div class="sz-title" style="font-size:clamp(34px,6vw,58px)">${rec?L('KỶ LỤC MỚI!','NEW RECORD!'):mine+L(' ĐIỂM',' POINTS')}</div>
  <div class="sz-sub" style="text-align:center">${C.k==='3pt'?L('Thi ném 3 điểm','3-point contest'):L('Thi úp rổ','Dunk contest')}</div>
  <div class="sz-card" style="text-align:center">${L('Lượt này','This round')}: <b>${mine}</b> · ${L('Kỷ lục của bạn','Your best')}: <b>${SAVE[bk]|0}</b> · ${L('Nhận được','Earned')} <span class="sz-gem">+${gems}</span></div>
  ${lbHTML(C.k)}
  <div class="sz-row"><button class="sz-b g" data-a="contest">${L('Về Contest','Back to Contest')}</button><button class="sz-b big" data-a="${C.k==='3pt'?'c3pt':'cdunk'}">${L('Chơi lại','Play again')}</button></div></div>`);SFX.coin();if(rec&&lbMember())lbAct('lbsend',C.k);else lbRefresh(C.k);}
function showContest(){screen(`<div class="sz-box" style="width:min(520px,100%)"><div class="sz-h">🏅 ${L('Contest · Thi tài','Contest')}</div>
  <div class="sz-menu"><button class="sz-b big" data-a="cdunk">${L('Thi úp rổ','Dunk contest')} <small>${L(Object.keys(DST).length+' kiểu úp · kỷ lục ',Object.keys(DST).length+' dunks · best ')}${SAVE.bestDk|0}</small></button>
  <button class="sz-b big" data-a="c3pt">${L('Thi ném 3 điểm','3-point contest')} <small>${L('5 giá · 60 giây · kỷ lục ','5 racks · 60 s · best ')}${SAVE.best3|0}</small></button>
  <button class="sz-b big" data-a="board" data-k="dunk">🏆 ${L('Bảng xếp hạng','Leaderboard')} <small>${L('người chơi thật','real players')}</small></button></div>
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
  A.forEach((h,i)=>ps.push(newPlayer({hero:h,team:0,ctrl:i===0?'me':'ai',idx:i,sid:'a'+i,up:i===0?SAVE.up[h]:[1,1,1,1],fit:i===0?myLook():null})));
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
/* the clock of the frame being drawn: positions are simulated for this moment, so stamp and sample with it (not the jittery time inside the frame) */
function fNow(){return last||performance.now();}
function snapTime(o,pt){const now=performance.now();if(!(pt>0))return now;const off=now-pt;
  if(o.off==null||off<o.off||off-o.off>2500)o.off=off;else o.off+=(off-o.off)*.002;
  const late=now-(pt+o.off);o.jit=o.jit==null?late:o.jit+(late-o.jit)*(late>o.jit?.15:.015);return pt+o.off;}
function snapPush(o,x,y,z,h,t){if(t==null)t=fNow();const b=o.sb||(o.sb=[]);const l=b[b.length-1];
  if(l){if(t<=l[0]+3){if(t>=l[0]-3){l[1]=x;l[2]=y;l[3]=z;l[4]=h;}return;}const g=t-l[0];if(g<500)o.gap=o.gap==null?g:o.gap+(g-o.gap)*.08;}
  b.push([t,x,y,z,h]);if(b.length>40)b.shift();}
function snapAt(o,min){const b=o.sb;if(!b||!b.length)return null;const now=fNow();
  const tg=Math.min(320,Math.max(min,(o.gap||25)*1.3+(o.jit||0)*1.6+10));o.dl=o.dl==null?tg:o.dl+(tg-o.dl)*(tg>o.dl?.08:.01);
  const rt=now-o.dl;if(rt<=b[0][0])return b[0];
  for(let i=b.length-1;i>0;i--){const a=b[i-1],c=b[i];if(rt>=a[0]){if(rt<=c[0]){if(o.tp&&Math.hypot(c[1]-a[1],c[2]-a[2],c[3]-a[3])>o.tp)return a;/* a teleport (ball reset): jump, don't streak */const k=(rt-a[0])/Math.max(1,c[0]-a[0]);return[rt,a[1]+(c[1]-a[1])*k,a[2]+(c[2]-a[2])*k,a[3]+(c[3]-a[3])*k,lerpA(a[4],c[4],k)];}break;}}
  /* late: keep going the same way for a short while (less and less), then hold */
  const c=b[b.length-1],a=b.length>1?b[b.length-2]:c,gap=Math.max(1,c[0]-a[0]);if(gap>600||a===c||(o.tp&&Math.hypot(c[1]-a[1],c[2]-a[2],c[3]-a[3])>o.tp))return c;
  const e=Math.min(rt-c[0],200),k=(e-e*e/400)/gap;return[rt,c[1]+(c[1]-a[1])*k,c[2]+(c[2]-a[2])*k,c[3]+(c[3]-a[3])*k,lerpA(c[4],c[4]+angD(c[4],a[4]),k)];}
const NET={db:null,off:0,uid:null,sid:null,name:'',offs:[],mid:null,sendT:0,g:null,lastG:0,flight:null,gn:0};
const netNow=()=>Date.now()+NET.off;
const toArr=(v,n)=>{const o=[];for(let i=0;i<n;i++)o.push(v&&v[i]!=null?+v[i]:0);return o;};
function netSend(ev){if(!G||!G.online||!NET.mid||!NET.db)return;ev.s=NET.sid;ev.t=netNow();ev.pt=Math.round(fNow());NET.db.ref('lz/m/'+NET.mid+'/e').push(ev).catch(()=>{});}
function loadJS(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s);});}
async function netConnect(){const ND=window.NexusData,fb=window.firebase;if(!fb||!ND||ND.mode!=='cloud'||!ND.user)throw new Error('signin');
  if(!fb.database)await loadJS('https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js');
  if(!NET.db){NET.db=fb.database();NET.db.ref('.info/serverTimeOffset').on('value',s=>{NET.off=s.val()||0;});}
  NET.uid=ND.user.uid;NET.name=(opt.playerName||ND.user.name||L('Người chơi','Player')).slice(0,16);if(!NET.sid)NET.sid=NET.uid.slice(0,10)+'_'+Math.random().toString(36).slice(2,7);}
function netOn(ref,ev,fn){ref.on(ev,fn);NET.offs.push(()=>ref.off(ev,fn));}
function netLeave(){NET.offs.forEach(f=>{try{f();}catch(_){}});NET.offs=[];NET.mid=null;NET.g=null;NET.flight=null;NET.bs={};}

/* lobby: a hall with three desks; stand in the ring in front of a desk to queue */
const lobbyScene=new T.Scene();lobbyScene.background=new T.Color(lin('#0a0d18'));lobbyScene.fog=new T.Fog(lin('#0a0d18'),22,45);
const RINGS=[{n:1,x:-10.5,z:-2.2,c:'#ffd23f'},{n:2,x:-3.5,z:-2.2,c:'#3dff7a'},{n:3,x:3.5,z:-2.2,c:'#5aa0ff'},{n:4,x:10.5,z:-2.2,c:'#ff7ad9'}];/* 4 = online 3-point duel, always 2 players */
const ringNeed=n=>n===4?2:n*2,ringName=n=>n===4?L('thi ném 3 điểm','3-point duel'):n+'v'+n;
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
    const sg=spriteText(r.n===4?L('THI 3 ĐIỂM 1v1','3PT DUEL 1v1'):L('QUẦY ','DESK ')+r.n+'v'+r.n,r.c,4);sg.position.set(r.x,3.2,-6.6);S.add(sg);
    const ring=new T.Mesh(new T.RingGeometry(1.15,1.4,48),new T.MeshBasicMaterial({color:lin(r.c),transparent:true,opacity:.9,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(r.x,.03,r.z);S.add(ring);
    const disc=new T.Mesh(new T.CircleGeometry(1.15,40),new T.MeshBasicMaterial({color:lin(r.c),transparent:true,opacity:.12}));disc.rotation.x=-Math.PI/2;disc.position.set(r.x,.025,r.z);S.add(disc);
    r.ring=ring;r.lbl=spriteText('0/'+ringNeed(r.n),'#fff',2.2);r.lbl.position.set(r.x,2.2,r.z);S.add(r.lbl);}})();
const LOB={on:false,me:null,ring:0,j:0,q:{},others:{},wT:0,mT:0,creating:false,status:''};
function lobbyBody(hero,team,lk){const M=makeBody(hero,COLS[team][0],COLS[team][1],lk||null);lobbyScene.add(M.R);lobbyScene.add(M.sh);return{M,H:M.H,x:0,z:4,y:0,f:Math.PI,spd:0,ph:0,act:null,stun:0,st:HMAP[hero].s,cd:{},cross:1};}
function lobbyFree(b){lobbyScene.remove(b.M.R);lobbyScene.remove(b.M.sh);if(b.lbl)lobbyScene.remove(b.lbl);}
async function enterLobby(){clearMatch();screen(`<div class="sz-box" style="text-align:center">${L('Đang kết nối máy chủ...','Connecting...')}</div>`);
  try{await netConnect();}catch(e){screen(`<div class="sz-box" style="width:min(460px,100%);text-align:center"><div class="sz-h">${L('Chưa vào online được','Online is not available')}</div><p>${L('Chơi online cần đăng nhập tài khoản Nexus. Đăng nhập rồi thử lại nhé.','Online play needs a Nexus sign-in. Sign in and try again.')}</p><div class="sz-row"><button class="sz-b" data-a="menu">${L('Về menu','Menu')}</button></div></div>`);return;}
  if(HMAP[SAVE.hero].lock&&!secretOk())SAVE.hero='curry';screen('');LOB.on=true;LOB.ring=0;LOB.creating=false;LOB.me=lobbyBody(SAVE.hero,0,myLook());LOB.me.x=0;LOB.me.z=5;
  const lb=$('.sz-lob');lb.hidden=false;lb.innerHTML=`<button class="sz-b g sz-x" data-a="menu">${L('Rời sảnh','Leave lobby')}</button><div class="sz-lobby"></div>`;
  const q=NET.db.ref('lz/q/'+NET.sid);q.onDisconnect().remove();
  netOn(NET.db.ref('lz/q'),'value',s=>{LOB.q=s.val()||{};});
  const inv=NET.db.ref('lz/inv/'+NET.sid);netOn(inv,'value',s=>{const mid=s.val();if(!mid)return;inv.remove().catch(()=>{});joinMatch(mid);});}
function leaveLobby(){if(!LOB.on)return;LOB.on=false;$('.sz-lob').hidden=true;try{NET.db.ref('lz/q/'+NET.sid).remove();}catch(_){}netLeave();if(LOB.me)lobbyFree(LOB.me);LOB.me=null;for(const k in LOB.others)lobbyFree(LOB.others[k]);LOB.others={};}
function lobbyStep(dt){const me=LOB.me;if(!me)return;let ix=(KEY.d?1:0)-(KEY.a?1:0)+joy.x,iz=(KEY.s?1:0)-(KEY.w?1:0)+joy.y;const il=hyp(ix,iz);if(il>1){ix/=il;iz/=il;}
  const sp=5*(KEY.shift?1.3:1);me.x=clamp(me.x+ix*sp*dt,-15,15);me.z=clamp(me.z+iz*sp*dt,-4.8,9.5);if(Math.abs(me.x)<16&&me.z<-4.6)me.z=-4.6;me.spd=il*sp;me.ph+=me.spd*dt*2.3;if(il>.1)me.f=lerpA(me.f,Math.atan2(ix,iz),1-Math.exp(-dt*10));pose(me,dt);
  const now=netNow();let r=0;for(const R of RINGS)if(hyp(me.x-R.x,me.z-R.z)<1.3)r=R.n;if(r!==LOB.ring){LOB.ring=r;LOB.j=now;if(r)SFX.click();}
  LOB.wT-=dt;if(LOB.wT<=0&&!LOB.joining){LOB.wT=.25;NET.db.ref('lz/q/'+NET.sid).set({u:NET.uid,n:NET.name,t:firebase.database.ServerValue.TIMESTAMP,g:'bb',x:Math.round(me.x*10)/10,z:Math.round(me.z*10)/10,f:Math.round(me.f*10)/10,h:SAVE.hero,r:LOB.ring,j:LOB.j,up:SAVE.up[SAVE.hero]||[0,0,0,0],lk:lookCode()}).catch(()=>{});}
  const live=Object.entries(LOB.q).filter(([k,e])=>e&&e.g==='bb'&&now-(e.t||0)<6000);const seen={};
  for(const[k,e]of live){if(k===NET.sid)continue;seen[k]=1;let o=LOB.others[k];if(!o||o.hero!==e.h||o.lk!==(e.lk||'')){if(o)lobbyFree(o);o=LOB.others[k]=lobbyBody(HMAP[e.h]?e.h:'curry',1,lookParse(e.lk));o.hero=e.h;o.lk=e.lk||'';o.x=e.x;o.z=e.z;o.lbl=spriteText(String(e.n||'').slice(0,16),'#fff',1.8);lobbyScene.add(o.lbl);}
    const k2=1-Math.exp(-dt*8),ox=o.x,oz=o.z;o.x+=(e.x-o.x)*k2;o.z+=(e.z-o.z)*k2;o.spd=hyp(o.x-ox,o.z-oz)/dt;o.ph+=o.spd*dt*2.3;if(o.spd>.3)o.f=lerpA(o.f,Math.atan2(o.x-ox,o.z-oz),k2);pose(o,dt);o.lbl.position.set(o.x,o.H.h+.6,o.z);}
  for(const k in LOB.others)if(!seen[k]){lobbyFree(LOB.others[k]);delete LOB.others[k];}
  const counts={1:0,2:0,3:0,4:0};for(const[,e]of live)if(e.r)counts[e.r]=(counts[e.r]||0)+1;
  for(const R of RINGS){R.lbl.userData.set(Math.min(counts[R.n],R.n===4?2:99)+'/'+ringNeed(R.n),counts[R.n]?'#3dff7a':'#fff');R.ring.material.opacity=.6+Math.sin(performance.now()/300)*.3*(LOB.ring===R.n?1:.3);}
  const st=$('.sz-lobby');if(st){const rn=LOB.ring,nd=ringNeed(rn),txt=rn?L(`Đang chờ ở vòng ${ringName(rn)}: ${Math.min(counts[rn],rn===4?2:99)}/${nd} người. Đủ người là vào trận.`,`Waiting in the ${ringName(rn)} ring: ${Math.min(counts[rn],rn===4?2:99)}/${nd}. The match starts when it is full.`):L(`Đứng vào vòng tròn 1v1, 2v2, 3v3 hoặc thi ném 3 điểm (vòng hồng) · ${live.length} người trong sảnh`,`Stand in the 1v1, 2v2, 3v3 or 3-point duel ring (pink) · ${live.length} in the lobby`);if(st.textContent!==txt)st.textContent=txt;}
  LOB.mT-=dt;if(LOB.ring&&LOB.mT<=0&&!LOB.creating){LOB.mT=.5;const need=ringNeed(LOB.ring),list=live.filter(([k,e])=>e.r===LOB.ring).sort((a,b)=>(a[1].j||0)-(b[1].j||0)||(a[0]<b[0]?-1:1));
    if(list.length>=need&&list[0][0]===NET.sid)createMatch(list.slice(0,need));}
  camera.position.lerp(new T.Vector3(me.x*.85,7.5,me.z+10),1-Math.exp(-dt*4));camera.lookAt(me.x*.9,1,me.z-2);}
async function createMatch(sel){LOB.creating=true;try{const ref=NET.db.ref('lz/m').push(),mid=ref.key,p={};
  sel.forEach(([k,e],i)=>p[k]={n:String(e.n||'').slice(0,16),h:HMAP[e.h]?e.h:'curry',tm:i%2,i:Math.floor(i/2),u:toArr(e.up,4).map(v=>clamp(v|0,0,5)),lk:typeof e.lk==='string'?e.lk.slice(0,80):''});
  await ref.set({g:'bb',mode:LOB.ring===4?1:LOB.ring,duel:LOB.ring===4?1:null,host:NET.sid,t0:netNow()+3500+Math.round(introLen(LOB.ring===4?1:LOB.ring)*1000),p,first:Math.random()<.5?0:1,at:firebase.database.ServerValue.TIMESTAMP});
  const up={};for(const[k]of sel)up['lz/inv/'+k]=mid;await NET.db.ref().update(up);}catch(e){console.warn('slam create',e);}setTimeout(()=>LOB.creating=false,4000);}
/* host game state lives at /gs: it used to be /g, which overwrote the g:'bb' marker, so a slow joiner saw no match and stayed in the lobby */
async function joinMatch(mid){LOB.joining=true;try{NET.db.ref('lz/q/'+NET.sid).remove();}catch(_){}let m=null;try{m=(await NET.db.ref('lz/m/'+mid).get()).val();}catch(_){}LOB.joining=false;if(!m||(m.g!=='bb'&&!(m.g&&typeof m.g==='object'))||!m.p||!m.p[NET.sid])return;
  leaveLobby();NET.mid=mid;const ps=[];const ent=Object.entries(m.p).sort((a,b)=>a[1].tm-b[1].tm||a[1].i-b[1].i);
  for(const[sid,e]of ent)ps.push(newPlayer({hero:HMAP[e.h]?e.h:'curry',team:e.tm?1:0,ctrl:sid===NET.sid?'me':'net',idx:e.i|0,sid,name:String(e.n||'').slice(0,16),up:toArr(e.u,4),fit:sid===NET.sid?myLook():lookParse(e.lk)}));
  const du=!!m.duel;if(du&&ps.length!==2)return;beginMatch(Object.assign({ps,fmt:m.mode,online:true,host:m.host===NET.sid,first:m.first||0,names:[L('ĐỘI VÀNG','GOLD'),L('ĐỘI XANH','BLUE')]},du?{mode:'3pt',duel:{},clock:60,C:{k:'3pt',rack:0,ball:0,line:'',hits:''},host:ps[m.first?1:0].ctrl==='me',names:[0,1].map(t=>duelNm(ps.find(p=>p.team===t)).toUpperCase())}:{}));
  G.introT=clamp((m.t0-netNow())/1000,1.5,introLen(m.mode||1)+4);NET.lastG=netNow();const base='lz/m/'+mid;const joinT=netNow()-3000;
  const onS=s=>{const p=G&&G.ps.find(q=>q.sid===s.key);const v=s.val();if(!p||p.ctrl==='me'||!v)return;p.tp=2;
    /* just moved them (inbound, free throw): their screen has not caught up yet, so ignore the old spot for a moment */if(p.tpT&&fNow()-p.tpT<1500&&hyp(v.x-p.tpX,v.z-p.tpZ)>1.5){p.seen=netNow();return;}p.tpT=0;p.nx=v.x;p.nz=v.z;p.ny=v.y||0;p.nf=v.f||0;p.nspd=v.v||0;if(!(v.pt>0)||v.pt!==p.lpt){p.lpt=v.pt;const lt=snapTime(p,v.pt);snapPush(p,v.x,v.y||0,v.z,v.f||0,lt);if(v.pt>0){const ab=p.ab||(p.ab=[]);ab.push([lt,v.a,v.u||0,GDK[v.d]||SHOWD[v.d]?v.d:null,clamp(+v.du||0,.3,2)]);if(ab.length>40)ab.shift();}}p.seen=netNow();p.gone=false;
    if(!(v.pt>0))p.act=v.a>=0&&ACODES[v.a]?{k:ACODES[v.a],t:(v.u||0)*ACTDUR[ACODES[v.a]],dur:ACTDUR[ACODES[v.a]],remote:true}:null;if(!G.host)p.stun=v.st||0;p.poster=!!v.pz;if(p.poster&&G.host){p.stun=Math.max(p.stun,v.st||0);}};
  netOn(NET.db.ref(base+'/s'),'child_added',onS);netOn(NET.db.ref(base+'/s'),'child_changed',onS);
  if(du)duelInit(m,base);
  else if(!G.host)netOn(NET.db.ref(base+'/gs'),'value',s=>{const g=s.val();if(!g||!G)return;NET.g=g;NET.lastG=netNow();NET.gT=netNow();{const bs=NET.bs||(NET.bs={});bs.tp=1.5;if(g.pt>0&&g.pt!==bs.lpt){bs.lpt=g.pt;const lt=snapTime(bs,g.pt);snapPush(bs,g.x,g.y,g.z,0,lt);const ob=bs.ob||(bs.ob=[]);ob.push([lt,g.o||'']);if(ob.length>40)ob.shift();}}G.score=[g.a|0,g.b|0];G.clock=g.c;G.shot=g.k;G.ot=!!g.ot;if(G.phase!=='over'||g.p==='over')G.phase=g.p;
    if(g.bx)for(const p of G.ps)if(g.bx[p.sid])p.box=netBox(g.bx[p.sid]);});
  netOn(NET.db.ref(base+'/e'),'child_added',s=>{const e=s.val();if(!e||!G||e.s===NET.sid||(e.t||0)<joinT)return;netEvent(e);});}
/* box scores and names come from another device: numbers and plain text only */
function netBox(b){const o={};for(const k in b)o[k]=+b[k]||0;for(const k of['pts','reb','ast','stl','blk','fgm','fga','tpm','tpa','dnk','ank'])o[k]=o[k]||0;return o;}
function netEvent(e){const p=G.ps.find(q=>q.sid===e.s);
  if(G.host&&p){switch(e.k){
    case'rel':p.x=p.nx=e.x;p.z=p.nz=e.z;p.uad=!!e.u;p.sure=false;p.kf=!!e.kf&&p.H.id==='kobe';p.mm=!!e.mm;doRel(p,e.ty,e.q,!!e.g);return;
    case'stl':doSteal(p);return;
    case'jb':jbNet(p,e);return;
    case'pas':doPass(p,G.ps.find(q=>q.sid===e.to));return;
    case'mv':if(e.m==='stepb')p.sbT=buffOn(p,'step')?2.2:1.2;ankleCheck(p,e.m);return;
    case'call':p.callT=G.time;return;}}
  if(e.k==='ab'){if(p&&p.H.ab.k!=='meteor')buffSet(p);return;}/* everyone gets it, so everyone sees the glow */
  switch(e.k){
  case'fly':NET.flight={a:toArr(e.a,8),t0:e.t0||e.t,pass:e.m==='pa',pt:e.pt||0};if(e.s)hitFx(e.s,NET.flight.a[0]);return;
  case'fx':{const w=G.ps.find(q=>q.sid===e.w);fx(e.m,w,true);if(e.m==='dunk'||e.m==='make'||e.m==='three'){const t=w?w.team:0;const h=hoopOf(rimX(t));netKick(h,e.m==='dunk'?2.6:1.6);if(e.m==='dunk')h.shake=.6;}return;}
  case'tp':if(e.w===NET.sid){teleport(G.me,e.x,e.z);}return;
  case'stun':if(e.w===NET.sid){G.me.stun=e.d;G.me.stunMax=e.d;G.me.act=null;if(e.pz){G.me.poster=true;if(e.f!=null)G.me.f=e.f;}}return;
  case'end':finish(e);return;}}
function netTick(dt){if(!NET.mid||!G)return;NET.sendT-=dt;const now=netNow();
  if(NET.sendT<=0&&(NET.pend|0)>=3&&fNow()-(NET.pendT||0)>1500)NET.pend=0;/* lost acks: start over */
  if(NET.sendT<=0&&(NET.pend|0)<3){NET.sendT=Math.max(-.02,NET.sendT)+1/50;const pt=Math.round(fNow());const me=G.me,a=me.act;const up={};up['s/'+NET.sid]=({x:+me.x.toFixed(2),z:+me.z.toFixed(2),y:+me.y.toFixed(2),f:+me.f.toFixed(2),v:+me.spd.toFixed(1),a:a?ACODES.indexOf(a.k):-1,u:a?+(a.t/a.dur).toFixed(2):0,st:+(me.stun>0?me.stun:0).toFixed(2),pz:me.poster?1:0,pt});if(a&&a.k==='dnk'&&(GDK[me.dsty]||SHOWD[me.dsty])){const o=up['s/'+NET.sid];o.d=me.dsty;o.du=+a.dur.toFixed(2);}
    if(G.host){NET.gn++;const g={vx:+B.vx.toFixed(2),vy:+B.vy.toFixed(2),vz:+B.vz.toFixed(2),x:+B.x.toFixed(2),y:+B.y.toFixed(2),z:+B.z.toFixed(2),o:B.own?B.own.sid:'',p:G.phase,c:+G.clock.toFixed(1),k:+G.shot.toFixed(1),a:G.score[0],b:G.score[1],ot:G.ot?1:0,pt};
      if(G.duel){g.dn=G.duel.n;g.dr=G.C.rack;g.db=G.C.ball;g.dh=G.C.hits;}if(NET.gn%25===0){g.bx={};G.ps.forEach(p=>g.bx[p.sid]=p.box);}up.gs=g;}
    NET.pend=(NET.pend|0)+1;NET.pendT=fNow();const done=()=>{NET.pend=Math.max(0,(NET.pend|0)-1);};NET.db.ref('lz/m/'+NET.mid).update(up).then(done,done);}
  if(G.duel)return;/* duelTick watches for a missing player */
  if(G.host){for(const p of G.ps)if(p.ctrl==='net'){if(!p.seen)p.seen=now;if(now-p.seen>10000&&!p.gone){p.gone=true;p.M.R.visible=false;p.M.sh.visible=false;if(B.own===p)setOwner(null);note(p.name+L(' đã rời trận',' left the match'));}}}
  else if(G.phase!=='over'&&now-NET.lastG>9000&&!G.done){netLeave();G.done=true;screen(`<div class="sz-box" style="width:min(460px,100%);text-align:center"><div class="sz-h">${L('Mất kết nối với trận đấu','Lost connection to the match')}</div><div class="sz-row"><button class="sz-b" data-a="online">${L('Về sảnh','Lobby')}</button><button class="sz-b g" data-a="menu">Menu</button></div></div>`);}}
/* a remote player's move (shot, dunk, crossover...) plays on the same delayed timeline as their position, advancing smoothly between updates */
function netAct(p){const ab=p.ab;if(!ab||!ab.length)return;const rt=fNow()-(p.dl||0);let e=ab[0];for(let i=ab.length-1;i>=0;i--)if(ab[i][0]<=rt){e=ab[i];break;}
  const k=e[1]>=0?ACODES[e[1]]:null;if(!k){if(p.act&&p.act.remote)p.act=null;return;}const ds=k==='dnk'?e[3]:null,dur=ds?e[4]:ACTDUR[k],t=Math.min(dur,e[2]*dur+Math.max(0,rt-e[0])/1000);
  if(p.act&&p.act.remote&&p.act.k===k&&Math.abs(p.act.t-t)<.15)p.act.t=Math.max(p.act.t,t);else{p.act={k,t,dur,remote:true};if(k==='dnk'){p.dsty=ds||null;if(ds)p.act.ld=.12;}}}
/* clients that are not the host: ball comes from the host */
function ballClient(dt){const g=NET.g,fl=NET.flight,bs=NET.bs;
  /* the host's ball arrives 50 times a second: draw it on the same delayed timeline as the players (flights, rim rattles and bounces
     included), so it never jumps between a predicted path and the real one. Only a ball in my own hands is drawn at once. */
  if(g&&bs&&bs.lpt&&bs.ob&&bs.ob.length){const me=G.me,sn=snapAt(bs,35),rt=fNow()-(bs.dl||0);let od=bs.ob[0][1];for(let i=bs.ob.length-1;i>=0;i--)if(bs.ob[i][0]<=rt){od=bs.ob[i][1];break;}
    const oid=g.o===me.sid?me.sid:(od===me.sid?'':od),o=oid?G.ps.find(p=>p.sid===oid):null;
    if(o){B.own=o;B.st='hold';ballFollow(o,dt);return;}
    const sb=bs.sb,lastS=sb[sb.length-1],late=rt-lastS[0],fl=NET.flight;let px,py,pz;
    const flu=fl&&fl.pt>0&&bs.off!=null?(rt-(fl.pt+bs.off))/1000/fl.a[6]:-1;
    if(late>30&&flu>=0&&flu<1){/* updates are late: the flight is known, keep drawing it */const a=fl.a;px=lerp(a[0],a[3],flu);pz=lerp(a[2],a[5],flu);py=lerp(a[1],a[4],flu)+4*a[7]*flu*(1-flu);}
    else if(late>30&&sb.length>1){/* updates are late: keep the ball moving under gravity instead of freezing it in the air */const p2=sb[sb.length-2],gd=Math.max(.005,(lastS[0]-p2[0])/1000),e=Math.min(.8,late/1000);let vx=(lastS[1]-p2[1])/gd,vy=(lastS[2]-p2[2])/gd,vz=(lastS[3]-p2[3])/gd;if(hyp(vx,vy,vz)>25)vx=vy=vz=0;
      px=clamp(lastS[1]+vx*e,-CL,CL);pz=clamp(lastS[3]+vz*e,-CW-1,CW+1);py=Math.max(BR,lastS[2]+vy*e-4.9*e*e);}
    else if(sn){px=sn[1];py=sn[2];pz=sn[3];}else return;
    const was=B.st;B.own=null;B.st='loose';py=Math.max(BR,py);
    if(was==='loose'&&hyp(px-B.x,py-B.y,pz-B.z)>.8){const k2=1-Math.exp(-dt*16);B.x+=(px-B.x)*k2;B.y+=(py-B.y)*k2;B.z+=(pz-B.z)*k2;}else{B.x=px;B.y=py;B.z=pz;}return;}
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
  ambTick(dt);cwTick(dt);musTick();}
/* menu music: plays on every screen outside a match, fades out when a match starts. Christmas track while the Christmas theme is on, a Nexus Original the rest of the year. SAVE.mus=0 turns it off. */
const MUS={el:null,g:null,off:0,wait:0};
const musWant=()=>running&&!G&&VOL>0&&SAVE.mus!==0&&!document.hidden;
function musPlay(){const a=AC;if(!a||!musWant())return;
  if(!MUS.el){try{const el=new Audio('/music/'+(window.NexusXmas&&window.NexusXmas.on?'rimrush-giang-sinh':'buzzer-beater')+'.mp3');el.loop=true;el.preload='auto';const g=a.createGain();g.gain.value=0;a.createMediaElementSource(el).connect(g);g.connect(a.destination);MUS.el=el;MUS.g=g;}catch(_){return;}}
  if(MUS.el.paused){MUS.wait=performance.now()+1500;const p=MUS.el.play();if(p&&p.catch)p.catch(()=>{});}}
function musStop(){if(MUS.el){MUS.el.pause();MUS.wait=0;MUS.g.gain.value=0;}}
function musTick(){const w=musWant();if(w&&!AC&&navigator.userActivation&&navigator.userActivation.hasBeenActive)ac();
  if(w&&AC&&AC.state==='running'&&performance.now()>MUS.wait)musPlay();
  if(!MUS.el||!AC)return;MUS.g.gain.setTargetAtTime(w?.42:0,AC.currentTime,w?.7:.35);
  const now=performance.now();if(w)MUS.off=now;else if(now-MUS.off>2500&&!MUS.el.paused){MUS.el.pause();MUS.wait=0;}}
/* low crowd murmur in matches, and rhythmic clapping when the other team has the ball */
function ambTick(dt){const a=AC;if(!a||!VOL){if(ambG)ambG.gain.value=0;return;}
  if(!ambN&&NB){try{ambN=a.createBufferSource();ambN.buffer=NB;ambN.loop=true;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=700;ambG=a.createGain();ambG.gain.value=0;ambN.connect(f);f.connect(ambG);ambG.connect(a.destination);ambN.start();}catch(_){ambN=null;}}
  const live=!!G&&!G.done&&!paused&&!LOB.on;if(ambG)ambG.gain.setTargetAtTime(live&&!CRD.b&&!grOn()?.028*VOL:0,a.currentTime,grOn()?.03:.4);
  if(!live||G.mode||G.phase!=='live'||!B.own||!G.me||B.own.team===G.me.team){clapN=0;return;}
  clapT-=dt;if(clapT>0)return;if(clapN<=0){clapN=Math.random()<.5?8:0;clapT=clapN?.1:3;return;}
  if(!grOn())SFX.clap();clapN--;clapT=clapN%2?.32:.62;}

/* ---------- main loop ---------- */
/* ===== MATCH CINEMATICS (17 Dec 2026): before tip-off each team walks out of its tunnel and celebrates (team 1, then team 2);
   after the final buzzer the players meet at half court and shake hands. Positions are a pure function of the intro clock,
   so every online player sees the same show without extra network data. Not in contests. ===== */
const CCAM={on:false,p:new T.Vector3(),t:new T.Vector3(),k:3};
const IW=2.3,ICEL=1.6,IJOG=1.2,CSTY=['arms','pound','point','jump','spin','roar','dance','salute'];
function introGap(n){return n>1?Math.min(.45,1.4/(n-1)):0;}
function introLen(n){const d=introGap(n);return 2*d*(n-1)+3+IW+ICEL+IJOG+.5;}
function cineInit(){G.cine=null;G.hs=null;CCAM.on=false;if(G.mode&&!G.duel)return;
  const n=Math.max(1,...[0,1].map(t=>G.ps.filter(p=>p.team===t).length)),d=introGap(n);
  G.cine={len:introLen(n),n,d,tb:d*(n-1)+3,done:false};CCAM.snap=true;G.introT=G.cine.len;
  for(const t of[0,1])G.ps.filter(p=>p.team===t).sort((a,b)=>a.idx-b.idx).forEach((p,i)=>{p.ci=i;let h=7;for(const ch of p.H.id+i)h=(h*31+ch.charCodeAt(0))%997;p.csty=CSTY[(h+t*3)%CSTY.length];p.L0={x:p.x,z:p.z,f:p.f};});}
function celebPose(k,t,p){const w=Math.min(1,t*5)*Math.min(1,(ICEL-t)*5),o={};
  switch(k){
    case'arms':o.sLx=o.sRx=-2.9+Math.sin(t*9)*.25*w;o.sLz=-.45;o.sRz=.45;o.eL=o.eR=-.1;o.ln=-.1;break;
    case'pound':{const b=Math.abs(Math.sin(t*9));o.sRx=-1.1;o.sRz=-.2;o.eR=-2.1-.3*b;o.sLx=-2.95;o.sLz=-.3;o.eL=-.1;o.ln=-.18;o.hy=-.04*b;break;}
    case'point':if(t<.8){o.sRx=-3.05;o.eR=0;o.sLx=-.2;o.sLz=-.3;}else{o.sRx=-1.55;o.sRz=.35;o.eR=0;o.sLx=-1.55;o.sLz=-.35;o.eL=0;o.ty=Math.sin((t-.8)*5)*.5;}break;
    case'jump':{const j=Math.max(0,Math.sin(t*Math.PI*2/.8));p.y=j*.55*w;o.sLx=o.sRx=-2.9;o.sLz=-.5;o.sRz=.5;o.eL=o.eR=-.15;o.hL=o.hR=-.3*j;o.kL=o.kR=.5*j+.08;break;}
    case'spin':o.sp=Math.PI*2*sm(t/1.1);o.sLz=-1.45;o.sRz=1.45;o.eL=o.eR=-.1;if(t>1.1){o.sLx=o.sRx=-2.8;o.sLz=-.4;o.sRz=.4;}break;
    case'roar':{const s=Math.sin(t*30)*.03;o.sLz=-.95;o.sRz=.95;o.sLx=o.sRx=-.5;o.eL=o.eR=-1.3;o.ln=-.25+s;o.hy=-.12*w;o.hL=o.hR=-.35*w;o.kL=o.kR=.7*w;break;}
    case'dance':o.ty=Math.sin(t*8)*.45;o.hy=-.06*Math.abs(Math.sin(t*8));o.sLx=-.7+Math.sin(t*8)*.4;o.sRx=-.7-Math.sin(t*8)*.4;o.eL=o.eR=-1.6;o.kL=.25+.2*Math.sin(t*8);o.kR=.25-.2*Math.sin(t*8);break;
    case'salute':if(t<.9){o.sRx=-2.25;o.sRz=.75;o.eR=-2.35;}else{o.sRx=-2.9;o.sRz=.3+Math.sin(t*10)*.3;o.eR=-.3;}o.sLx=-.1;o.sLz=-.15;break;}
  return o;}
function cineSet(p,x,z,f,spd,dt,face){p.x=p.nx=x;p.z=p.nz=z;p.vx=p.vz=0;p.wx=p.wz=0;p.act=null;p.stun=0;p.poster=false;p.sb=null;
  p.f=face?lerpA(p.f,f,1-Math.exp(-dt*9)):f;p.spd=spd;p.iph=(p.iph||0)+spd*dt*2.3;p.ph=p.iph;}
function cineVis(p,v){p.M.R.visible=v&&!p.gone;p.M.sh.visible=v&&!p.gone;if(p.M.ring){p.M.ring.visible=v;p.M.arrow.visible=v;}}
function pathAt(pts,u){let L=0;const ls=[];for(let i=1;i<pts.length;i++){const l=hyp(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);ls.push(l);L+=l;}
  let s=u*L;for(let i=0;i<ls.length;i++){if(s<=ls[i]||i===ls.length-1){const k=ls[i]?clamp(s/ls[i],0,1):1;const a=pts[i],b=pts[i+1];return{x:lerp(a.x,b.x,k),z:lerp(a.z,b.z,k),f:Math.atan2(b.x-a.x,b.z-a.z),L};}s-=ls[i];}}
function cineIntro(dt){const C=G.cine;if(G.online&&!G.host&&G.phase==='intro')G.introT-=dt;
  const e=C.len-Math.max(0,G.introT);const focus=e<C.tb+C.d*.5?0:1,X0=-Math.sign(rimX(focus));
  const cd=new T.Vector3(-X0*.4,0,.92).normalize(),camF=Math.atan2(cd.x,cd.z);let cx=0,cz=0,cn=0;
  for(const p of G.ps){if(!p.L0)continue;const sx=Math.sign(rimX(p.team)),X=-sx,ts=(p.team?C.tb:0)+p.ci*C.d,t=e-ts;
    const T0={x:X*(ARENA_PRO?24:17.85),z:TUNZ},E={x:X*15.6,z:TUNZ},Cp={x:X*(12.3-.9*(p.ci%2)),z:-4.2+p.ci*1.45},Lp=p.L0;p.icp=null;p.y=0;
    if(t<0){cineSet(p,T0.x,T0.z,X>0?-Math.PI/2:Math.PI/2,0,dt);cineVis(p,false);continue;}
    cineVis(p,true);
    if(t<IW){const pa=pathAt([T0,E,Cp],ease(t/IW)*.5+t/IW*.5);cineSet(p,pa.x,pa.z,pa.f,Math.min(5,pa.L/IW*1.15),dt,true);}
    else if(t<IW+ICEL){cineSet(p,Cp.x,Cp.z,camF,0,dt,true);p.icp=celebPose(p.csty,t-IW,p);if(t-IW<dt*1.5&&p.team===focus)crowd.cheer(1.4);}
    else if(t<IW+ICEL+IJOG){const u=(t-IW-ICEL)/IJOG,k=ease(u);cineSet(p,lerp(Cp.x,Lp.x,k),lerp(Cp.z,Lp.z,k),Math.atan2(Lp.x-Cp.x,Lp.z-Cp.z),hyp(Lp.x-Cp.x,Lp.z-Cp.z)/IJOG*1.3,dt,true);}
    else cineSet(p,Lp.x,Lp.z,Lp.f,0,dt,true);
    if(p.team===focus&&t>=0&&t<IW+ICEL+.3){cx+=p.x;cz+=p.z;cn++;}}
  const left=G.introT;
  if(left<1.3){CCAM.on=true;CCAM.k=2.2;CCAM.p.set(0,8,14);CCAM.t.set(0,.9,0);}
  else{CCAM.on=true;CCAM.k=2.4;const tx=X0*Math.min(16.2,Math.abs(cn?cx/cn:17)),tz=cn?cz/cn:TUNZ,dist=5.6+C.n*.6;CCAM.t.set(tx,1.15,tz);CCAM.p.set(tx+cd.x*dist,2.0,tz+cd.z*dist);}
  introHud(e,focus);hud.classList.add('cine');
  if(G.phase!=='intro'||G.introT<=0){C.done=true;CCAM.on=false;cineHudOff();for(const p of G.ps){cineVis(p,true);p.icp=null;}if(G.firstMsg){pop(G.firstMsg,'#ffd23f');G.firstMsg=null;}}}
let cineEl=null;
function introHud(e,focus){if(!cineEl){cineEl=document.createElement('div');cineEl.className='sz-intro';hud.appendChild(cineEl);}
  const C=G.cine,ts=focus?C.tb:0,on=e>ts+.6&&e<ts+IW+ICEL+C.d*(C.n-1);const key=focus+'|'+on;
  if(cineEl.dataset.k!==key){cineEl.dataset.k=key;if(on){const ps=G.ps.filter(p=>p.team===focus);cineEl.innerHTML=`<div class="t" style="border-color:${COLS[focus][0]}"><small>${L('Ra sân','Taking the court')}</small><b style="color:${COLS[focus][0]}">${esc(G.names[focus])}</b><span>${ps.map(p=>esc(p.H.n)+(G.online&&p.name?' <i>'+esc(p.name)+'</i>':'')).join(' · ')}</span></div>`;}
    cineEl.classList.toggle('on',on);}
  let sk=hud.querySelector('.sz-skip');if(!sk){sk=document.createElement('button');sk.className='sz-skip';sk.dataset.a='skipintro';sk.textContent=L('Bỏ qua ⏭','Skip ⏭');hud.appendChild(sk);}
  sk.hidden=!!G.online||G.introT<1.4;}
function cineHudOff(){hud.classList.remove('cine');helpT=8;if(cineEl)cineEl.classList.remove('on');const sk=hud.querySelector('.sz-skip');if(sk)sk.hidden=true;}
function skipIntro(){if(G&&G.cine&&!G.cine.done&&!G.online&&G.phase==='intro'&&G.introT>1.3)G.introT=1.25;}
function cineOutro(dt){if(!G.hs){G.hs={t:0,go:false};if(G.host)G.hsEnd=7.5;}const H=G.hs;H.t+=dt;const t=H.t;
  if(t<1.7)return;
  if(!H.go){H.go=true;if(G.host&&B.own)setOwner(null);const A=G.ps.filter(p=>p.team===0&&!p.gone).sort((a,b)=>a.idx-b.idx),Bt=G.ps.filter(p=>p.team===1&&!p.gone).sort((a,b)=>a.idx-b.idx),n=Math.min(A.length,Bt.length);
    H.pairs=[];let mx=0;for(let i=0;i<n;i++){const zc=(i-(n-1)/2)*1.9;for(const[p,x,z,f]of[[A[i],-.56,zc+.27,Math.PI/2],[Bt[i],.56,zc-.27,-Math.PI/2]]){p.hs={x0:p.x,z0:p.z,x,z,f,dur:clamp(hyp(x-p.x,z-p.z)/2.6,.7,3)};mx=Math.max(mx,p.hs.dur);}H.pairs.push([A[i],Bt[i],zc]);}
    H.ts=1.7+mx+.2;H.n=n;if(n)hud.classList.add('cine');if(G.host)G.hsEnd=H.ts+2.4;}
  for(const p of G.ps){const h=p.hs;if(!h)continue;p.icp=null;p.y=0;const u=(t-1.7)/h.dur;
    if(u<1){const k=ease(u);cineSet(p,lerp(h.x0,h.x,k),lerp(h.z0,h.z,k),Math.atan2(h.x-h.x0,h.z-h.z0),hyp(h.x-h.x0,h.z-h.z0)/h.dur*1.2,dt,true);}
    else{cineSet(p,h.x,h.z,h.f,0,dt,true);if(t>=H.ts){const s=t-H.ts,pm=s<1.3?Math.sin(s*14)*.09:0;p.icp={sRx:-1.32+pm,sRz:-.12,eR:-.28,sLx:s>1.1?-1.25:-.15,sLz:s>1.1?.32:-.12,eL:s>1.1?-.5:-.15,ln:.1};}
      else p.icp={sRx:-.4,eR:-.4,ln:.05};}}
  if(H.n){const zm=H.pairs.length>1?0:H.pairs[0][2];CCAM.on=true;CCAM.k=1.8;CCAM.t.set(0,1.2,zm);CCAM.p.set(2.6+H.n*.6,1.9+H.n*.15,zm+3.6+H.n*1.1);}}
function cineTick(dt){if(!G||G.mode&&!G.duel)return;
  if(G.cine&&!G.cine.done)cineIntro(dt);
  if(G.phase==='over'&&!(G.duel&&(G.duel.solo||G.done)))cineOutro(dt);}
{const st=document.createElement('style');st.textContent=`.sz-intro{position:absolute;left:4%;bottom:12%;pointer-events:none;opacity:0;transform:translateX(-30px);transition:all .45s ease;font-family:Inter,system-ui,sans-serif;z-index:6}
.sz-intro.on{opacity:1;transform:none}.sz-intro .t{background:linear-gradient(90deg,rgba(6,8,16,.92),rgba(6,8,16,.55));border-left:6px solid;border-radius:6px;padding:10px 18px;color:#fff;display:grid;gap:2px;max-width:80vw}
.sz-intro small{font:700 12px Inter;letter-spacing:.2em;text-transform:uppercase;opacity:.75}.sz-intro b{font:900 clamp(26px,4.5vw,44px) Inter;letter-spacing:.02em}.sz-intro span{font:600 14px Inter;opacity:.9}.sz-intro i{opacity:.6;font-style:normal}
.sz.cine .sz-help,.sz.cine .sz-me,.sz.cine .sz-touch,.sz.cine .sz-meter{opacity:0!important;pointer-events:none}
.sz-skip{position:absolute;right:16px;bottom:18px;z-index:7;background:rgba(10,12,20,.75);color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:20px;padding:8px 16px;font:700 14px Inter,system-ui;cursor:pointer}`;document.head.appendChild(st);}

/* ===== ONLINE 3-POINT DUEL (22 Dec 2026): 4th ring in the online lobby, exactly two players.
   One shoots a full 3-point round while the other watches from a wide camera, then they swap, shake hands and get diamonds.
   The current shooter runs the ball, clock and score on their own device (G.host moves with the turn), so shooting has no lag.
   Every step hangs on shared server time: match t0 (end of the walk-out), and lz/m/{mid}/d/{turn} = {s:score, t:time, ff?:sid of the player left behind}.
   Phases: intro → dready (walk to the rack, 3-2-1) → live → dshow (score card) → dready → live → dshow → over (handshake) → duelEnd.
   lz/m/{mid}/x/{sid} = 1 means that player quit or lost the connection. ===== */
const DSHOW=2800,DREADY=5600,DNB=25;
const duelSg=p=>Math.sign(rimX(p.team));
const duelNm=p=>String(p&&p.name||L('Người chơi','Player')).slice(0,14);
function duelInit(m,base){const D=G.duel;D.base=base;D.n=-1;D.res=[null,null];D.x={};D.t0=m.t0;D.order=[G.ps.find(p=>p.team===(m.first||0)),G.ps.find(p=>p.team!==(m.first||0))];D.sh=D.order[0];D.ot=G.ps.find(p=>p!==G.me);D.ot.seen=netNow();D.uid=0;
  G.C={k:'3pt',rack:0,ball:0,wait:.6,n:0,st:'ready',used:{},line:'',hits:''};G.firstMsg=null;G.clock=60;
  const db=NET.db,xr=db.ref(base+'/x/'+NET.sid);D.bye=q=>{try{xr.onDisconnect().cancel();}catch(_){}if(q)xr.set(1).catch(()=>{});clearInterval(D.hb);};
  try{xr.onDisconnect().set(1);}catch(_){}
  NET.offs.push(()=>D.bye(!D.fin));
  netOn(db.ref(base+'/x'),'value',s=>{D.x=s.val()||{};});
  for(const n of[0,1])netOn(db.ref(base+'/d/'+n),'value',s=>{const v=s.val();if(v&&G&&G.duel===D)duelResult(n,v);});
  netOn(db.ref(base+'/gs'),'value',s=>{const g=s.val();if(!g||!G||G.duel!==D||G.host||G.phase!=='live'||g.dn!==D.n)return;
    NET.g=g;NET.gT=NET.lastG=netNow();if(!NET.bs||NET.bs.dn!==g.dn)NET.bs={dn:g.dn};const bs=NET.bs;bs.tp=1.5;if(g.pt>0&&g.pt!==bs.lpt){bs.lpt=g.pt;const lt=snapTime(bs,g.pt);snapPush(bs,g.x,g.y,g.z,0,lt);const ob=bs.ob||(bs.ob=[]);ob.push([lt,g.o||'']);if(ob.length>40)ob.shift();}
    const t=D.sh.team;G.score[t]=(t?g.b:g.a)|0;G.clock=+g.c||0;const C=G.C;C.hits=String(g.dh||'').slice(0,DNB);if(C.rack!==(g.dr|0)||C.ball!==(g.db|0)){C.rack=clamp(g.dr|0,0,4);C.ball=clamp(g.db|0,0,4);rackShow();}});
  /* the browser stops drawing a hidden tab: keep telling the shooter that the watcher is still there */
  D.hb=setInterval(()=>{if(document.hidden&&G&&G.duel===D&&!D.fin&&D.sh!==G.me&&G.phase==='live')db.ref(base+'/s/'+NET.sid+'/hb').set(netNow()).catch(()=>{});},2000);}
/* turn n: the shooter walks to rack 1, the other player to the watching spot near half court */
function duelTurn(n,at){const D=G.duel,sh=D.order[n],wt=D.order[1-n],sg=duelSg(sh);D.n=n;D.sh=sh;D.at=at;D.cnt=9;G.host=sh===G.me;G.phase='dready';G.clock=60;G.bzW=0;bzSec=99;bzPrev=60;
  Object.assign(G.C,{rack:0,ball:0,wait:.35,hits:'',hit:0});NET.g=null;NET.flight=null;NET.bs={};sh.g3=0;D.lead=null;D.slide=null;
  rackBuild(sg);rackShow();const[rx,rz]=RACKS[0],spot=[[sh,sg*rx,rz],[wt,sg*(RIMX-10.6),-6.1]];
  D.walk=spot.map(([p,x,z])=>({p,x0:p.x,z0:p.z,x,z,d:hyp(x-p.x,z-p.z)}));setOwner(sh);}
function duelWalk(dt){const D=G.duel,e=(DREADY-(D.at-netNow()))/1000;for(const w of D.walk){const p=w.p,u=clamp(e/2.9,0,1),k=ease(u);p.y=0;p.icp=null;
    if(u<1&&w.d>.3)cineSet(p,lerp(w.x0,w.x,k),lerp(w.z0,w.z,k),Math.atan2(w.x-w.x0,w.z-w.z0),Math.min(5.2,w.d/2.9*1.4),dt,true);
    else{const tx=p===D.sh?rimX(p.team):D.walk[0].x,tz=p===D.sh?0:D.walk[0].z;cineSet(p,w.x,w.z,Math.atan2(tx-w.x,tz-w.z),0,dt,true);}}}
function duelResult(n,v){const D=G.duel;if(D.res[n]!=null||G.phase==='over'||G.done)return;if(D.n<n)duelTurn(n,netNow());
  const p=D.order[n];D.res[n]=clamp(v.s|0,0,30);G.score[p.team]=D.res[n];if(v.ff)D.ff=v.ff;D.showT=+v.t||netNow();G.phase='dshow';
  if(p===G.me){G.me.act=null;if(!v.ff||v.ff===NET.sid)duelRecord(D.res[n]);}
  NET.g=null;NET.flight=null;setOwner(null);B.reb=false;rackShow();
  pop(duelNm(p)+': '+D.res[n]+L(' ĐIỂM',' POINTS'),COLS[p.team][0]);popT=2.4;crowd.cheer(3);SFX.cheer(D.res[n]>=15);
  if(!D.ff)cmSay('gen',D.res[n]>=18?'cgreat':'ctime',2.5,{chain:1,age:2});}
/* my own round counts for my record and the real leaderboard as soon as it ends */
function duelRecord(s){const D=G.duel;D.mine=s;D.rec=s>(SAVE.best3|0);if(D.rec){SAVE.best3=s;saveNow();if(lbMember())lbAct('lbsend','3pt');}}
function duelClose(ff){const D=G.duel,n=D.n,o={s:G.score[D.sh.team]|0,t:Math.round(netNow())};if(ff)o.ff=NET.sid;NET.db.ref(D.base+'/d/'+n).set(o).catch(()=>{});if(D.res[n]==null)duelResult(n,o);}
function duelTick(dt){const D=G.duel,C=G.C,me=G.me,now=netNow(),sh=D.sh,sg=duelSg(sh);if(G.done)return;
  if(G.phase==='intro'){G.introT=(D.t0-now)/1000;if(G.introT<=0)duelTurn(0,D.t0+DREADY);return;}
  if(G.phase==='over'){D.ov=(D.ov||0)+dt;if(D.ov<1.7||D.solo){const w=D.win||sh;CCAM.on=true;CCAM.k=3;duelClose3(w);}
    if(D.solo?D.ov>2.6:(G.hs&&G.hs.ts&&G.hs.t>G.hs.ts+2.5)||D.ov>9)duelEnd();return;}
  /* the other player quit (x) or went silent */
  if(!D.left&&now-(D.ot.seen||now)>(D.x[D.ot.sid]?3000:20000)){D.left=true;D.ot.gone=true;cineVis(D.ot,false);note(duelNm(D.ot)+L(' đã rời trận',' left the match'));}
  if(D.left&&!D.ot.gone){D.ot.gone=true;cineVis(D.ot,false);}
  if(D.left&&sh===D.ot&&D.n>=0&&D.res[D.n]==null){duelClose(true);return;}
  if(G.phase==='dready'){duelWalk(dt);const left=(D.at-now)/1000;if(left>2.4){CCAM.on=true;CCAM.k=2;CCAM.p.set(sg*1.5,6.2,12.5);CCAM.t.set(sg*7.5,1.6,-1);}else CCAM.on=false;
    const c=Math.ceil(left);if(c<D.cnt&&c>=1&&c<=3){D.cnt=c;pop(String(c),'#ffd23f');popT=.8;SFX.tick();}
    else if(D.cnt===9&&c<=5){D.cnt=5;pop(sh===me?L('LƯỢT CỦA BẠN!','YOUR TURN!'):L('LƯỢT CỦA ','NOW SHOOTING: ')+duelNm(sh),COLS[sh.team][0]);popT=1.6;}
    if(left<=0){G.phase='live';CCAM.on=false;SFX.whistle();if(G.host){cineSet(me,D.walk.find(w=>w.p===me).x,D.walk.find(w=>w.p===me).z,Math.atan2(rimX(me.team)-me.x,-me.z),0,dt);setOwner(me);}}
    return;}
  if(G.phase==='dshow'){CCAM.on=true;CCAM.k=2.6;duelClose3(sh);if(now>=D.showT+DSHOW){CCAM.on=false;if(D.n===0)duelTurn(1,D.showT+DSHOW+DREADY);else duelOver();}return;}
  if(G.phase!=='live')return;
  C.line=L('Giá ','Rack ')+(C.rack+1)+'/5 · '+L('bóng ','ball ')+(C.ball+1)+'/5'+(C.ball===4?' · '+L('bóng vàng 2 điểm','money ball'):'');
  if(!G.host){/* watcher: the shooter jumps from rack to rack on their own screen, show it as a quick run */const p=sh,l=D.lp||(D.lp={x:p.x,z:p.z});if(!D.slide&&hyp(p.x-l.x,p.z-l.z)>1.5)D.slide={x:l.x,z:l.z,t:0};
    if(D.slide){const s=D.slide;s.t+=dt;const k=ease(s.t/.5),tx=p.x,tz=p.z;p.x=lerp(s.x,tx,k);p.z=lerp(s.z,tz,k);if(s.t<.42){p.f=Math.atan2(tx-s.x,tz-s.z);p.spd=5;p.ph+=5*dt*2.3;}if(s.t>=.5)D.slide=null;}
    l.x=p.x;l.z=p.z;return;}
  G.clock=Math.max(0,G.clock-dt);
  const busy=has(me)||B.st==='fly'||B.st==='net'||(me.act&&me.act.k!=='drop');
  if(G.clock<=0&&B.st!=='fly'&&B.st!=='net'&&!shotLive(dt)){duelClose();return;}
  if(busy){C.wait=.35;return;}C.wait-=dt;if(C.wait>0)return;
  C.hits+=C.hit?'1':'0';C.hit=0;C.ball++;if(C.ball>=5){C.ball=0;C.rack++;if(C.rack>=5){C.rack=4;C.ball=4;duelClose();return;}}
  const[x,z]=RACKS[C.rack];me.x=me.nx=sg*x;me.z=me.nz=z;me.vx=me.vz=0;me.act=null;me.y=0;me.f=Math.atan2(rimX(me.team)-me.x,-z);rackShow();setOwner(me);}
/* a make: only the shooter's device counts it, fx tells the watcher */
function duelScore(p){const C=G.C;if(!G.host||p!==G.me||C.hit||G.phase!=='live')return;C.hit=1;const v=C.ball===4?2:1;G.score[p.team]+=v;p.box.pts+=v;fx(v===2?'c3money':'c3make',p);
  const o=G.duel.res[0];if(G.duel.n===1&&o!=null){const s=G.score[p.team],ld=s>o?1:s===o?0:-1;if(ld>=0&&ld!==G.duel.lead){G.duel.lead=ld;fx(ld?'dlead':'dtie',p);}}}
function duelClose3(p){const l=hyp(p.x,p.z)||1,sg=duelSg(p),dx=-p.x/l,dz=(p.z>0?-1:1)*Math.max(.25,Math.abs(p.z/l)),m=hyp(dx,dz);CCAM.t.set(p.x,1.35,p.z);CCAM.p.set(p.x+dx/m*3.9-sg*.3,1.95,p.z+dz/m*3.9);}
/* watcher camera: wide, from half court, whole arc + rim + crowd in the picture, drifting slowly. C = high side view */
function duelCam(dt){const D=G.duel,p=D.sh,sg=duelSg(p),rx=rimX(p.team);D.ca=(D.ca||0)+dt;const k=1-Math.exp(-dt*1.7),by=B.st==='fly'?clamp(B.y,1.5,5):2;
  const pt=clamp(1.25-camera.aspect,0,.8);/* upright phone: step further back */if(camMode===0){camP.lerp(new T.Vector3(rx-sg*(16.4+pt*9+Math.sin(D.ca*.21)*.8),5.6+pt*4+Math.sin(D.ca*.17)*.5,-p.z*.42+Math.sin(D.ca*.13)*1.6),k);camT.lerp(new T.Vector3(rx-sg*3.4,1.5+by*.32,p.z*.24),k);}
  else{camP.lerp(new T.Vector3(rx-sg*(8.5+Math.sin(D.ca*.15)*1.5),7.4,12.2),k);camT.lerp(new T.Vector3(rx-sg*4,1.6,p.z*.2-.6),k);}}
function duelOver(){const D=G.duel,a=D.order[0],b=D.order[1],me=G.me;G.phase='over';G.celeb=true;D.solo=!!(D.left||D.ff);rackClear();setOwner(null);
  D.win=D.left?me:D.ff?G.ps.find(p=>p.sid===D.ff):D.res[0]===D.res[1]?null:D.res[0]>D.res[1]?a:b;
  if(D.win===me){me.act=null;setAct(me,'celeb',{dur:1.6});}
  pop(D.win?duelNm(D.win)+L(' THẮNG!',' WINS!'):L('HÒA!','IT\'S A TIE!'),D.win?COLS[D.win.team][0]:'#ffd23f');popT=2.2;crowd.cheer(5);SFX.cheer(true);
  if(D.win){cmSay('gen','final',4);if(cmHero(D.win))CM.q2={sp:cmHero(D.win),k:'mvp',at:performance.now()/1000+1.9};}else cmSay('gen','tie',4);}
/* diamonds: win 100 + 2 per point, tie or the other player left 60 + 2 per point, loss 30 + 1 per point; +60 for a new personal record. A winner always gets more than the loser. */
function duelGems(w,s,rec){return(w>0?100+s*2:w===0?60+s*2:30+s)+(rec?60:0);}
function duelEnd(){if(G.done)return;const D=G.duel,me=G.me,ot=D.ot,s=D.mine|0,w=D.win===me?1:D.win?-1:0,quit=D.solo&&w<0,gems=quit?0:duelGems(D.solo?0:w,s,D.rec);
  G.done=true;D.fin=true;popT=.01;noteT=.01;rackClear();hud.classList.remove('cine');CCAM.on=false;SAVE.dia+=gems;saveNow();
  const mid=NET.mid,db=NET.db;if(D.solo||D.order[1]===me)setTimeout(()=>{try{db.ref('lz/m/'+mid).remove().catch(()=>{});}catch(_){}},20000);netLeave();
  const card=p=>`<div style="flex:1;min-width:0;text-align:center;padding:10px;border-radius:12px;background:rgba(255,255,255,.06);border-top:4px solid ${COLS[p.team][0]}"><div style="font:800 15px Inter;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${D.win===p?'👑 ':''}${esc(duelNm(p))}${p===me?' ('+L('bạn','you')+')':''}</div><div style="opacity:.7;font-size:12px">${esc(p.H.n)}</div><div style="font:900 44px Inter;color:${COLS[p.team][0]}">${G.score[p.team]}</div></div>`;
  screen(`<div class="sz-box" style="width:min(560px,100%)"><div class="sz-title" style="font-size:clamp(34px,6vw,58px)">${w>0?L('BẠN THẮNG!','YOU WIN!'):w<0?L('THUA RỒI','DEFEAT'):L('HÒA!','TIE!')}</div>
  <div class="sz-sub" style="text-align:center">${L('Thi ném 3 điểm online 1v1','Online 3-point duel')}</div><div style="display:flex;gap:10px;margin:8px 0">${card(G.ps[0])}${card(G.ps[1])}</div>
  <div class="sz-card" style="text-align:center">${D.left?L('Đối thủ đã rời trận. ','The other player left. '):quit?L('Bạn rời trận quá lâu nên bị tính thua. ','You were away too long, so this counts as a loss. '):''}${D.rec?'<b>'+L('KỶ LỤC MỚI!','NEW RECORD!')+'</b> · ':''}${L('Kỷ lục của bạn','Your best')}: <b>${SAVE.best3|0}</b> · ${L('Nhận được','Earned')} <span class="sz-gem">+${gems}</span></div>
  ${lbHTML('3pt')}
  <div class="sz-row"><button class="sz-b g" data-a="menu">${L('Về menu','Menu')}</button><button class="sz-b big" data-a="online">${L('Về sảnh online','Back to lobby')}</button></div></div>`);SFX.coin();if(!LB.busy)lbRefresh('3pt');}
/* card at the bottom: who is shooting, rack, 25 balls, score to beat */
let duelEl=null;
function duelHud(){const D=G&&!G.done&&G.duel,on=!!D&&D.n>=0&&(G.phase==='live'||G.phase==='dready')&&!hud.classList.contains('cine');if(!duelEl){if(!on)return;duelEl=document.createElement('div');duelEl.className='sz-duel';hud.appendChild(duelEl);}
  duelEl.hidden=!on;if(!D)return;const watch=D.sh!==G.me;$('.sz-me').hidden=true;if(watch||G.phase!=='live'){$('.sz-help').hidden=true;$('.sz-touch').hidden=true;}if(!on)return;
  const C=G.C,o=D.res[0],key=[D.n,C.rack,C.ball,C.hits,watch,G.score[0],G.score[1],G.phase].join('|');if(duelEl.dataset.k===key)return;duelEl.dataset.k=key;duelEl.classList.toggle('me',!watch);
  let b='';for(let i=0;i<DNB;i++){const h=C.hits[i];b+=`<i class="${i%5===4?'m ':''}${h==='1'?'y':h==='0'?'n':i===C.rack*5+C.ball&&G.phase==='live'?'c':''}"></i>`+(i%5===4&&i<24?'<s></s>':'');}
  duelEl.innerHTML=`<div><b style="color:${COLS[D.sh.team][0]}">${watch?'👀 '+L('Đang xem ','Watching ')+esc(duelNm(D.sh)):'🏀 '+L('Lượt của bạn','Your turn')}</b><span>${D.n===1&&o!=null?L('Cần vượt ','To beat: ')+'<b>'+o+'</b>'+L(' điểm',''):watch?L('Xong lượt này tới bạn ném','You shoot next'):L('Đối thủ đang xem bạn','Your opponent is watching')}</span></div><p>${b}</p>`;}
function duelCm(now){const D=G.duel;if(D.n===1&&G.phase==='dready'&&!CM.ann.d1&&D.at-netNow()<4600){CM.ann.d1=1;if(cmHero(D.sh))cmSay(cmHero(D.sh),'ann',3,{chain:1,age:2});}
  if(G.phase!=='live')return;const tk='t'+D.n;if(G.clock<10.5&&G.clock>8&&!CM.ann[tk]){CM.ann[tk]=1;cmSay('gen','ten',2.4,{age:1.5});}
  const idle=now-Math.max(CM.last,CM.cur?CM.cur.end:0);if(idle>6+Math.random()*4&&!CM.q){CM.last=now;cmSay('gen','hype',.4,{age:.4});}}
{const st=document.createElement('style');st.textContent=`.sz-duel{position:absolute;left:50%;bottom:52px;transform:translateX(-50%);background:linear-gradient(180deg,rgba(14,18,32,.88),rgba(8,10,18,.88));border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:9px 16px 10px;color:#fff;font:600 13px Inter,system-ui,sans-serif;pointer-events:none;max-width:94vw;box-sizing:border-box}
.sz-duel[hidden]{display:none}.sz-duel div{display:flex;gap:18px;justify-content:space-between;align-items:baseline;white-space:nowrap}.sz-duel div>b{font-weight:800;font-size:15px;overflow:hidden;text-overflow:ellipsis}.sz-duel span{opacity:.85}
.sz-duel p{display:flex;gap:4px;margin:8px 0 0;justify-content:center}.sz-duel i{width:11px;height:11px;border-radius:50%;background:rgba(255,255,255,.14);box-sizing:border-box}.sz-duel s{width:6px}.sz-duel i.m{outline:1.5px solid #8fb8ff;outline-offset:1px}
.sz-duel i.y{background:#3dff7a}.sz-duel i.n{background:#ff4d5e}.sz-duel i.c{background:#ffd23f}
@media (max-width:640px){.sz-duel{bottom:18px;padding:7px 10px}.sz-duel.me{bottom:auto;top:112px}.sz-duel i{width:8px;height:8px}.sz-duel p{gap:3px}.sz-duel s{width:3px}.sz-duel div{gap:10px;font-size:12px}}`;document.head.appendChild(st);}

let raf=0,last=0,running=false,paused=false,menuT=0;
function matchStep(dt){G.time+=dt;if(helpT>0)helpT-=dt;
  if(G.online&&!G.host){const me=G.me;if(G.phase==='live'||G.phase==='dead')humanTick(me,dt);else me.wx=me.wz=0;actStep(me,dt);for(const p of G.ps)moveStep(p,dt);if(G.duel){duelTick(dt);if(G.phase==='live'&&!G.host)ballClient(dt);else ballStep(dt);}else ballClient(dt);cineTick(dt);for(const p of G.ps){pose(p,dt);auraTick(p,dt);}quakeTick(dt);camStep(dt);netTick(dt);return;}
  for(const p of G.ps){if(p.gone)continue;if(p.ctrl==='me')humanTick(p,dt);else if(p.ctrl==='ai')(G.tut?tutAI:aiTick)(p,dt);}
  for(const p of G.ps){if(p.gone)continue;if(p.ctrl!=='net')actStep(p,dt);moveStep(p,dt);}
  separate();ballStep(dt);if(G.toss)tossStep(dt);if(G.mode)contestTick(dt);else rules(dt);cineTick(dt);for(const p of G.ps){pose(p,dt);auraTick(p,dt);}quakeTick(dt);camStep(dt);if(G.online)netTick(dt);
  if(G.phase==='over'&&!G.celeb){G.celeb=true;const w=G.score[0]>G.score[1]?0:1;for(const p of G.ps)if(p.team===w&&p.ctrl!=='net'){p.act=null;setAct(p,'celeb',{dur:4});}}}
/* signature skill glow: a ring of light and rising sparks in the player's own colour while the skill is on (Kobe's stays as it was) */
const AURC={rain:'#3da5ff',fly:'#ff3b3b',tank:'#ff6a2a',quake:'#ffb13d',stride:'#4dff88',ankle:'#c05aff',snipe:'#9fd0ff',flash:'#ffe93d',glass:'#ff4fd0',dime:'#31f0d0',show:'#ff5ad5',step:'#5a7bff',lift:'#8ff6ff',alien:'#a6ff3d'};
function auraTick(p,dt){const on=p.buffT>0&&!p.gone&&AURC[p.buff];if(p.buff==='alien'){const k=on?1.32:1,q=1-Math.exp(-dt*8);for(const a of[p.M.aL,p.M.aR])a.sh.scale.y+=(k-a.sh.scale.y)*q;}
  if(!on){if(p.aur)p.aur.visible=false;return;}
  if(!p.aur){const g=p.aur=new T.Group(),m=o=>new T.MeshBasicMaterial({color:lin(AURC[p.buff]),transparent:true,opacity:o,depthWrite:false,side:T.DoubleSide});
    const r0=new T.Mesh(geo('aur0',()=>{const x=new T.RingGeometry(.5,.72,40);x.rotateX(-Math.PI/2);return x;}),m(.8));r0.position.y=.025;g.add(r0);
    const r1=new T.Mesh(geo('aur1',()=>new T.CylinderGeometry(.62,.56,.5,28,1,true)),m(.16));r1.position.y=.27;g.add(r1);
    for(let i=0;i<9;i++){const b=new T.Mesh(geo('aur2',()=>new T.BoxGeometry(.03,.16,.03)),m(.9));b.userData.o=i/9;g.add(b);}scene.add(g);}
  const g=p.aur,t=G.time,f=Math.min(1,p.buffT*1.5);g.visible=true;g.position.set(p.x,0,p.z);
  g.children.forEach((c,i)=>{if(i===0){c.scale.setScalar(1+.08*Math.sin(t*7));c.material.opacity=.8*f;}else if(i===1){c.material.opacity=(.14+.05*Math.sin(t*9))*f;}
    else{const o=(t*.9+c.userData.o*3.7)%1,a=c.userData.o*Math.PI*2+t*1.6;c.position.set(Math.cos(a)*.62,p.y+.1+o*1.9,Math.sin(a)*.62);c.material.opacity=.9*(1-o)*f;}});}
/* Shaq's earthquake: a shock ring runs over the floor */
let QK=null;function quakeFx(x,z){if(!QK){QK=new T.Mesh(new T.RingGeometry(.86,1,56).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:lin('#ff8a1a'),transparent:true,depthWrite:false,side:T.DoubleSide}));scene.add(QK);}QK.t=0;QK.visible=true;QK.position.set(x,.03,z);}
function quakeTick(dt){if(!QK||!QK.visible)return;QK.t+=dt;const u=QK.t/.9;if(u>=1){QK.visible=false;return;}QK.scale.setScalar(.5+u*5.5);QK.material.opacity=.9*(1-u);}
/* contest dunks: slow motion around the slam */
let TS=1,UAU=null,SLOWLOST=0;/* up-and-under finish: slow motion + close camera (both players online see it via fx 'uau') */
function uauTick(dt){const c=$('.sz-cine');if(UAU&&(!G||G!==UAU.g||G.done||UAU.t>2.1+(UAU.x||0)))UAU=null;if(UAU)UAU.t+=dt;if(c)c.classList.toggle('on',!!UAU&&UAU.t<1.75+(UAU.x||0));}
function slowMo(dt){let w=1;const a=G.me&&G.me.act;if(UAU&&UAU.t<1.45+(UAU.x||0))w=UAU.t<.08?.6:UAU.k==='f'?.36:.28;if(G.mode==='dunk'&&a&&a.cine){if(a.k==='dnk'&&dnkV(a)>.5)w=.3;else if(a.k==='hang'&&a.t<.42)w=.4;}TS+=(w-TS)*Math.min(1,dt*(w<TS?4.5:2.6));return TS;}
/* ---------- LIVE CROWD, match side (22 Dec 2026): sounds and sprite are in the LIVE CROWD block near the top ---------- */
const cwHome=p=>!p||!G||!!G.mode||!G.me||p.team===G.me.team;
const cwDiff=()=>!G||G.mode||!G.me?0:G.score[G.me.team]-G.score[1-G.me.team];
const cwCrunch=()=>!!G&&!G.mode&&(G.ot||G.clock<30)&&Math.abs(cwDiff())<=6;
function cwFx(kind,p){if(!G)return;const now=cwNow(),H=cwHome(p),X=cwCrunch(),v=X?1.2:1,ft=!G.mode&&p&&p===G.ftP&&now-CRD.ftOn<3,P=cwPlay;CRD.hold=now;CRD.k=1;
  if(kind!=='rel'&&kind!=='jbmiss'&&kind!=='drv')CRD.hush=0;
  if(H&&p&&/^(make|three|dunk|bzb|block|steal|ankle|hezi|uau|kfd|bowl|quake|show|meteor)$/.test(kind))CRD.low=0;
  switch(kind){
  case'rel':if(p&&(X||H&&isThree(p.x,p.z,p.team)))CRD.hush=now+2.4;return;
  case'make':if(H)P('cheer',.75*v);else{CRD.k=.3;P('cheer',.2);if(X||Math.random()<.5)P('aww',.45*v,.1);}return;
  case'three':if(H){P('roar',.85*v);P('cheer',.5,.3);}else{CRD.k=.3;CRD.low=now+4;P('ooh',.5);P('cheer',.3,.1);if(X)P('aww',.7,.5);}return;
  case'dunk':if(H){P('roar',1*v);P('ooh',.5);}else{CRD.k=.4;CRD.low=now+4;P('ooh',.75);P('cheer',.35,.2);}return;
  case'bzb':case'meteor':if(H){P('roar',1.15);P('roar',.8,1.4);}else{CRD.low=now+6;P('ooh',.8);P('aww',.9,.6);}return;
  case'shatter':P('ooh',1);return;
  case'pz_tpat':case'pz_tkick':case'pz_ttoss':case'ankle':case'hezi':case'uau':case'kfd':case'bowl':case'quake':case'show':P('ooh',.9);if(H)P('roar',.9*v,.35);else{CRD.k=.5;P('cheer',.35,.4);}return;
  case'block':P('ooh',.6);if(H)P(X?'roar':'cheer',.8*v,.12);else{CRD.k=.4;P('aww',.45,.25);}return;
  case'steal':if(H)P('cheer',.75*v);else{CRD.k=.3;P('aww',.5*v);}return;
  /* p is the player who was fouled. Either way the fans hate the whistle: louder when their own player was hit */
  case'foul':CRD.foulT=now;CRD.k=1.6;if(H)P('ooh',.75);P('boo',H?1:.75,H?.45:.25);if(H)P('boo',.6,1.1);return;
  case'ft1':if(H)P('cheer',.8*v);else{CRD.k=.2;P('aww',.35*v);}return;
  case'miss':if(H){if(ft||X)P('aww',.85);else if(Math.random()<(G.mode?.25:.65))P('aww',G.mode?.35:.5);}else if(ft||X)P('cheer',.8);else if(Math.random()<.3)P('cheer',.25);return;
  case'airball':P('ooh',.5);if(H)P('aww',.7,.2);else{CRD.k=2;P('cheer',.5,.3);}return;
  case'rimout':if(H)P('aww',.9);else P('cheer',.6);return;
  case'clock':if(H){CRD.k=1;P('boo',.6,.4);}else P('cheer',.7,.3);return;
  case'dlead':case'dtie':case'ot':P('roar',.8);return;
  case'c3make':P('cheer',.35);return;case'c3money':P('cheer',.65);return;
  case'final':if(cwDiff()>=0){P('roar',1.1,.3);P('cheer',.8,1.8);P('roar',.8,3);}else{CRD.k=.3;CRD.low=now+30;P('aww',.95,.3);P('cheer',.25,1);}return;}}
function cwTick(dt){const now=cwNow();if(!AC)return;
  if(CRD.G!==G){CRD.G=G;CRD.hush=CRD.low=CRD.foulT=CRD.ftOn=0;CRD.ann={};CRD.idle=now+8;cwCut(G?.2:1.5);if(G){cwLoad();grLoad();}else grStop();}
  const gr=grOn();if(gr&&!VOL)grStop();
  if(!CRD.b)return;const live=!!G&&!G.done&&!paused&&!LOB.on;
  cwOut().gain.setTargetAtTime(paused||LOB.on||gr?0:VOL*(CM.cur&&now<CM.cur.end?.55:.85),AC.currentTime,gr?.015:.12);
  if(!CRD.bed){try{const s=AC.createBufferSource(),b=CWI.bed[0];s.buffer=CRD.b;s.loop=true;s.loopStart=b[0]+.5;s.loopEnd=b[0]+b[1]-.5;CRD.bg=AC.createGain();CRD.bg.gain.value=0;s.connect(CRD.bg);CRD.bg.connect(cwOut());s.start(0,s.loopStart);CRD.bed=s;}catch(_){return;}}
  if(!live){CRD.bg.gain.setTargetAtTime(0,AC.currentTime,.4);return;}
  const X=cwCrunch();let lv=X?1:.6,tc=.6;if(cwDiff()<=-10)lv*=.6;
  /* free throws: silence for our shooter, noise at theirs */
  if(G.phase==='ft'&&!G.mode){const s=G.FT?G.FT.p:G.ftP;CRD.ftOn=now;
    if(now-CRD.foulT>2.6){if(cwHome(s)){lv=.07;tc=.35;if(!CRD.shh){CRD.shh=1;cwCut(1.1);}}
      else{lv=1.1;if(now>CRD.ftBoo&&!(B.st==='fly'||B.st==='net')){CRD.ftBoo=now+2.6+Math.random();cwPlay('boo',.5);}}}}
  else CRD.shh=0;
  if(now<CRD.hush){lv*=.2;tc=.12;}if(now<CRD.low){lv*=.3;tc=.3;}
  CRD.bg.gain.setTargetAtTime(lv,AC.currentTime,tc);
  /* walk-out: a roar for our team, boos for the visitors */
  if(G.phase==='intro'&&G.cine&&!G.cine.done){const C=G.cine,e=C.len-Math.max(0,G.introT);
    for(const t of[0,1])if(!CRD.ann[t]&&e>=(t?C.tb:0)+.2){CRD.ann[t]=1;if(G.mode||!G.me)cwPlay('cheer',.8);else if(t===G.me.team){cwPlay('roar',.8);cwPlay('cheer',.6,.9);}else{cwPlay('boo',.55);cwPlay('cheer',.3,.6);}}return;}
  /* a few shouts when we bring the ball up, more often in a close finish */
  if(G.phase==='live'&&now>CRD.idle){CRD.idle=now+(X?4:9)+Math.random()*(X?3:8);if(now>CRD.hush&&(!B.own||cwHome(B.own)))cwPlay('cheer',X?.4:.2);}}
/* ---------- COMMENTATOR (19 Dec 2026): a live play-by-play voice in every mode. Recorded lines in sfx/cm/ (gen.mp3 + one sprite per player),
   index CMI {sprite:{key:[[start,len],...]}}. cmFx(kind,p) is fed from fx() (host and online guests), cmTick(dt) from step(). SAVE.cm=0 turns it off. ---------- */
const CMI={"gen2":{"foul":[[0.1,2.309],[2.759,2.559],[5.668,1.559],[7.577,2.399],[10.327,2.469],[13.146,2.6],[16.096,1.939]],"ftset":[[18.385,3.369],[22.104,1.849],[24.303,2.339],[26.992,1.769]],"ftin":[[29.112,1.959],[31.421,1.019],[32.79,1.299]],"ftno":[[34.439,1.269],[36.058,4.199],[40.607,2.099]],"r3":[[43.057,2.849],[46.256,1.589],[48.195,1.869],[50.414,1.549],[52.313,1.939]],"rj":[[54.602,1.409],[56.362,1.579],[58.291,1.739]],"dnk":[[60.38,2.389],[63.119,1.959],[65.428,2.829],[68.607,2.359]],"blk":[[71.317,1.769],[73.436,2.059],[75.845,1.709]],"stl":[[77.904,2.259],[80.513,2.279]],"rmiss":[[83.142,2.419],[85.912,3.169],[89.431,1.799]],"hush":[[91.58,3.299],[95.229,2.769],[98.348,2.199]],"hype":[[100.897,2.839],[104.087,1.879],[106.316,2.329],[108.995,1.629],[110.974,2.249]],"run":[[113.573,2.489]],"lead":[[116.412,3.189]],"tie":[[119.952,2.979]],"late":[[123.281,4.329]],"fire":[[127.96,3.759]]},"gen":{"open":[[0.1,2.592],[3.042,3.066]],"tip":[[6.459,1.806],[8.614,1.896],[10.861,1.687],[12.898,2.899]],"r3":[[16.147,0.892],[17.389,0.593],[18.332,0.634],[19.316,0.616],[20.283,1.048],[21.681,1.061],[23.092,0.644]],"rj":[[24.086,0.912],[25.347,0.852],[26.549,0.677],[27.577,0.704],[28.63,0.816],[29.797,0.943],[31.089,2.727]],"rnet":[[34.166,1.47],[35.986,2.88]],"rmiss":[[39.217,0.6],[40.167,0.738],[41.255,0.741],[42.346,0.627],[43.323,0.912],[44.585,1.972],[46.908,1.587],[48.844,2.28]],"air":[[51.474,1.32],[53.144,1.903],[55.397,1.746]],"blk":[[57.493,0.984],[58.827,1.521],[60.698,1.925],[62.973,2.482],[65.805,1.288]],"stl":[[67.443,0.969],[68.762,1.09],[70.202,0.934],[71.487,1.685]],"ank":[[73.521,2.162],[76.034,2.204]],"dnk":[[78.588,1.6],[80.537,2.592],[83.479,1.588],[85.418,1.101],[86.869,1.915]],"cwow":[[89.133,0.976],[90.46,1.181],[91.991,1.623]],"poster":[[93.964,1.819],[96.133,1.292],[97.775,1.51]],"bzb":[[99.635,2.058],[102.043,2.122]],"meteor":[[104.515,2.686],[107.551,2.667]],"rimout":[[110.568,2.159],[113.077,3.006]],"uau":[[116.433,1.92]],"tie":[[118.703,1.206],[120.259,1.031],[121.64,1.956]],"lead":[[123.947,1.72],[126.017,0.808],[127.175,2.825]],"run":[[130.35,2.935],[133.635,1.789],[135.774,1.567]],"blow":[[137.692,1.752],[139.794,1.44]],"fire":[[141.583,1.278],[143.211,1.581],[145.142,1.786]],"late":[[147.278,3.953],[151.581,2.795]],"ten":[[154.726,1.255],[156.331,1.917]],"sclk":[[158.598,1.508],[160.456,1.98]],"out":[[162.786,0.881],[164.017,0.636],[165.003,1.785]],"final":[[167.137,1.245],[168.732,2.008],[171.091,1.772]],"ot":[[173.213,2.925]],"hype":[[176.488,1.528],[178.366,1.563],[180.279,1.424],[182.054,1.294],[183.697,1.634],[185.681,1.696],[187.728,2.158],[190.235,1.633],[192.218,2.064],[194.632,2.138],[197.12,1.222],[198.692,2.446],[201.488,2.487],[204.325,1.223],[205.898,2.065],[208.314,1.441],[210.105,1.558],[212.013,1.766]],"pass":[[214.129,1.255],[215.734,1.304],[217.388,1.432]],"c3open":[[219.17,3.528]],"cmoney":[[223.048,0.829],[224.226,0.593],[225.169,1.049]],"chot":[[226.569,1.501],[228.42,0.967],[229.738,1.133]],"ctime":[[231.221,0.969]],"cgreat":[[232.54,1.037],[233.927,1.443]],"cdopen":[[235.72,3.55]],"c50":[[239.62,2.129],[242.099,1.723]],"cbig":[[244.172,3.09],[247.612,1.705]],"cok":[[249.667,1.121],[251.137,1.498]],"cmiss":[[252.986,1.756],[255.091,1.214]]},"curry":{"ann":[[0.1,2.114]],"rel3":[[2.563,1.702],[4.615,2.409]],"relj":[[7.374,1.227],[8.951,1.376]],"drive":[[10.677,1.856],[12.883,1.143]],"make":[[14.376,1.384],[16.11,1.112]],"three":[[17.572,2.01],[19.932,2.168]],"lay":[[22.45,1.916]],"dunk":[[24.717,1.985],[27.051,1.781]],"block":[[29.183,1.785]],"steal":[[31.318,1.405]],"fire":[[33.073,1.584]],"poster":[[35.007,2.817]],"bzb":[[38.174,1.923]],"mvp":[[40.447,2.167]]},"jordan":{"ann":[[0.1,2.312]],"rel3":[[2.762,1.648],[4.76,2.898]],"relj":[[8.009,1.335],[9.694,1.675]],"drive":[[11.719,1.632],[13.701,1.424]],"make":[[15.475,1.915],[17.74,1.207]],"three":[[19.296,2.348],[21.994,2.329]],"lay":[[24.673,1.69]],"dunk":[[26.713,2.019],[29.082,2.501]],"block":[[31.933,2.029]],"steal":[[34.312,1.788]],"fire":[[36.449,1.569]],"poster":[[38.368,2.552]],"bzb":[[41.271,2.135]],"mvp":[[43.756,2.432]]},"kobe":{"ann":[[0.1,2.67]],"rel3":[[3.12,1.349],[4.819,2.247]],"relj":[[7.416,1.119],[8.885,1.62]],"drive":[[10.855,1.741],[12.946,1.116]],"make":[[14.412,1.501],[16.262,1.233]],"three":[[17.845,2.253],[20.448,2.465]],"lay":[[23.263,1.949]],"dunk":[[25.562,1.69],[27.602,2.199]],"block":[[30.151,1.73]],"steal":[[32.231,1.687]],"fire":[[34.268,1.303]],"poster":[[35.921,2.786]],"bzb":[[39.057,2.523]],"mvp":[[41.93,2.025]]},"lebron":{"ann":[[0.1,2.531]],"rel3":[[2.981,1.512],[4.843,2.468]],"relj":[[7.661,1.262],[9.273,1.62]],"drive":[[11.243,1.961],[13.554,1.685]],"make":[[15.59,1.612],[17.552,1.197]],"three":[[19.099,2.527],[21.976,2.054]],"lay":[[24.381,1.98]],"dunk":[[26.711,2.279],[29.34,1.983]],"block":[[31.672,1.907]],"steal":[[33.93,1.943]],"fire":[[36.222,1.907]],"poster":[[38.48,3.054]],"bzb":[[41.884,2.216]],"mvp":[[44.45,2.281]]},"shaq":{"ann":[[0.1,2.505]],"rel3":[[2.955,1.157],[4.462,2.213]],"relj":[[7.025,1.174],[8.549,1.429]],"drive":[[10.328,1.63],[12.309,0.961]],"make":[[13.62,1.278],[15.248,1.001]],"three":[[16.598,2.163],[19.111,2.091]],"lay":[[21.552,1.804]],"dunk":[[23.706,1.897],[25.952,2.006]],"block":[[28.308,2.01]],"steal":[[30.668,1.73]],"fire":[[32.748,1.536]],"poster":[[34.634,3.075]],"bzb":[[38.059,2.51]],"mvp":[[40.919,2.178]]},"giannis":{"ann":[[0.1,2.617]],"rel3":[[3.067,1.565],[4.982,2.389]],"relj":[[7.721,1.241],[9.312,1.318]],"drive":[[10.981,1.549],[12.88,1.129]],"make":[[14.359,1.556],[16.265,1.21]],"three":[[17.825,2.28],[20.455,2.925]],"lay":[[23.73,2.011]],"dunk":[[26.091,2.454],[28.895,2.71]],"block":[[31.955,2.186]],"steal":[[34.491,1.453]],"fire":[[36.294,1.765]],"poster":[[38.409,2.695]],"bzb":[[41.454,1.849]],"mvp":[[43.653,2.288]]},"kyrie":{"ann":[[0.1,2.203]],"rel3":[[2.653,1.361],[4.364,2.089]],"relj":[[6.803,1.486],[8.639,1.695]],"drive":[[10.684,1.76],[12.794,1.739]],"make":[[14.883,1.704],[16.937,1.233]],"three":[[18.52,2.412],[21.282,2.132]],"lay":[[23.764,2.259]],"dunk":[[26.374,1.888],[28.612,2.599]],"block":[[31.561,1.724]],"steal":[[33.635,1.983]],"fire":[[35.968,1.766]],"poster":[[38.084,2.763]],"bzb":[[41.197,2.31]],"mvp":[[43.857,2.169]]},"durant":{"ann":[[0.1,2.475]],"rel3":[[2.925,1.438],[4.713,2.475]],"relj":[[7.538,1.302],[9.19,1.367]],"drive":[[10.907,1.791],[13.049,1.403]],"make":[[14.802,1.583],[16.735,1.409]],"three":[[18.494,2.4],[21.243,1.895]],"lay":[[23.488,2.471]],"dunk":[[26.309,2.447],[29.106,2.262]],"block":[[31.718,2.117]],"steal":[[34.185,1.725]],"fire":[[36.26,1.717]],"poster":[[38.327,3.147]],"bzb":[[41.824,2.313]],"mvp":[[44.486,2.049]]},"iverson":{"ann":[[0.1,2.026]],"rel3":[[2.476,1.522],[4.348,2.452]],"relj":[[7.15,1.08],[8.579,1.583]],"drive":[[10.512,1.959],[12.821,1.375]],"make":[[14.546,1.564],[16.46,1.291]],"three":[[18.101,2.699],[21.149,2.577]],"lay":[[24.077,1.965]],"dunk":[[26.392,2.407],[29.148,2.64]],"block":[[32.138,2.204]],"steal":[[34.692,2.055]],"fire":[[37.097,2.0]],"poster":[[39.447,3.119]],"bzb":[[42.915,2.47]],"mvp":[[45.736,2.106]]},"rodman":{"ann":[[0.1,2.677]],"rel3":[[3.127,1.389],[4.865,2.208]],"relj":[[7.424,1.198],[8.971,1.313]],"drive":[[10.634,1.745],[12.729,1.196]],"make":[[14.275,1.517],[16.142,1.407]],"three":[[17.899,2.139],[20.389,2.053]],"lay":[[22.792,1.881]],"dunk":[[25.023,2.182],[27.555,2.509]],"block":[[30.414,2.012]],"steal":[[32.776,1.74]],"fire":[[34.866,1.408]],"poster":[[36.624,3.262]],"bzb":[[40.236,2.248]],"mvp":[[42.834,2.329]]},"lamelo":{"ann":[[0.1,2.576]],"rel3":[[3.026,1.675],[5.052,2.792]],"relj":[[8.194,1.605],[10.149,1.721]],"drive":[[12.22,2.194],[14.764,1.357]],"make":[[16.471,1.631],[18.452,1.144]],"three":[[19.945,2.647],[22.943,2.347]],"lay":[[25.64,2.046]],"dunk":[[28.036,2.753],[31.139,2.767]],"block":[[34.256,1.947]],"steal":[[36.553,2.026]],"fire":[[38.93,1.814]],"poster":[[41.094,3.284]],"bzb":[[44.728,2.922]],"mvp":[[48.001,2.216]]},"bramah":{"ann":[[0.1,2.066]],"rel3":[[2.516,1.411],[4.277,2.324]],"relj":[[6.951,1.355],[8.656,1.688]],"drive":[[10.695,1.676],[12.721,1.557]],"make":[[14.628,1.467],[16.445,1.177]],"three":[[17.972,2.415],[20.737,2.304]],"lay":[[23.39,2.035]],"dunk":[[25.775,2.056],[28.181,2.329]],"block":[[30.86,2.103]],"steal":[[33.313,1.654]],"fire":[[35.317,1.726]],"poster":[[37.394,3.184]],"bzb":[[40.928,2.026]],"mvp":[[43.304,2.196]]},"luka":{"ann":[[0.1,2.743]],"rel3":[[3.193,1.403],[4.946,2.433]],"relj":[[7.728,1.218],[9.296,1.3]],"drive":[[10.946,2.053],[13.349,1.124]],"make":[[14.823,1.757],[16.931,1.167]],"three":[[18.448,2.071],[20.869,1.943]],"lay":[[23.162,2.352]],"dunk":[[25.863,2.622],[28.836,2.328]],"block":[[31.513,1.822]],"steal":[[33.686,1.658]],"fire":[[35.694,1.598]],"poster":[[37.642,3.354]],"bzb":[[41.346,2.146]],"mvp":[[43.842,2.198]]},"morant":{"ann":[[0.1,2.229]],"rel3":[[2.679,1.596],[4.625,2.719]],"relj":[[7.695,1.874],[9.919,1.818]],"drive":[[12.087,1.91],[14.347,1.8]],"make":[[16.497,1.51],[18.356,1.584]],"three":[[20.291,2.409]],"lay":[[23.049,2.125]],"dunk":[[25.524,2.408],[28.282,2.587]],"block":[[31.219,2.154]],"steal":[[33.723,2.331]],"fire":[[36.404,1.547]],"poster":[[38.301,3.173]],"bzb":[[41.824,2.397]],"mvp":[[44.571,2.6]]},"secret":{"ann":[[0.1,2.393]],"rel3":[[2.843,4.108],[7.3,3.169]],"relj":[[10.819,1.442],[12.611,2.259]],"drive":[[15.22,2.521],[18.091,1.683]],"make":[[20.123,2.069],[22.543,1.69]],"three":[[24.582,3.394],[28.326,2.361]],"lay":[[31.037,2.471]],"dunk":[[33.858,2.904],[37.112,3.371]],"block":[[40.833,2.424]],"steal":[[43.606,2.32]],"fire":[[46.276,2.318]],"poster":[[48.945,3.373]],"bzb":[[52.668,2.782]],"mvp":[[55.801,2.743]]},"wemby":{"ann":[[0.1,2.612]],"rel3":[[3.062,1.255],[4.667,2.356]],"relj":[[7.373,1.232],[8.954,1.387]],"drive":[[10.691,1.87],[12.912,1.504]],"make":[[14.766,1.384],[16.5,1.335]],"three":[[18.184,2.287],[20.822,2.334]],"lay":[[23.505,2.047]],"dunk":[[25.903,1.899],[28.151,2.268]],"block":[[30.769,1.843]],"steal":[[32.962,1.737]],"fire":[[35.049,1.526]],"poster":[[36.925,2.9]],"bzb":[[40.175,2.022]],"mvp":[[42.547,2.26]]}};
const CM={buf:{},want:{},src:null,g:null,cur:null,q:null,quiet:0,last:0,G:null,rel:{},streak:{},sc:[0,0],lead:-1,run:[0,0],said:{},hold:0,possT:0,possP:null,talk:0};
const cmOn=()=>SAVE.cm!==0&&VOL>0&&!(G&&G.tut);
function cmLoad(name){if(!CMI[name]||CM.want[name]||!window.fetch)return;const a=ac();if(!a)return;CM.want[name]=1;
  fetch(SFX_BASE+'cm/'+name+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject(0)).then(ab=>new Promise((ok,no)=>{const q=a.decodeAudioData(ab,ok,no);if(q&&q.catch)q.catch(no);})).then(b=>{CM.buf[name]=b;}).catch(()=>{CM.want[name]=0;});}
/* pick a clip: per-player line if that player has a sprite, else a general one; avoid repeating the last pick of a key */
function cmClip(sp,key){if(sp==='gen'){/* gen.mp3 and gen2.mp3 (50 lines added 22 Dec 2026) are one pool */const A=[];for(const f of['gen','gen2'])if(CM.buf[f])for(const c of CMI[f][key]||[])A.push([f,c]);if(!A.length)return null;let i=Math.random()*A.length|0;if(A.length>1&&i===CM.said['gen'+key])i=(i+1)%A.length;CM.said['gen'+key]=i;return{b:CM.buf[A[i][0]],o:A[i][1][0],d:A[i][1][1],k:key};}
  const L0=CMI[sp]&&CMI[sp][key];if(!L0||!CM.buf[sp])return null;const lk=sp+key;let i=Math.random()*L0.length|0;if(L0.length>1&&i===CM.said[lk])i=(i+1)%L0.length;CM.said[lk]=i;return{b:CM.buf[sp],o:L0[i][0],d:L0[i][1],k:key};}
const cmHero=p=>p&&p.H&&CMI[p.H.id]?p.H.id:null;
function cmStop(f){const s=CM.src,g=CM.g;CM.src=null;CM.cur=null;if(!s)return;try{const a=AC,t=a.currentTime;g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+(f||.06));s.stop(t+(f||.06)+.02);}catch(_){}}
function cmPlay(c,pr){const a=AC;if(!a||a.state!=='running'||!c)return false;try{const s=a.createBufferSource(),g=a.createGain(),t=a.currentTime+.01,v=(SAVE.cmv||1)*VOL*1.15;s.buffer=c.b;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.025);g.gain.setValueAtTime(v,t+Math.max(.03,c.d-.02));g.gain.linearRampToValueAtTime(0,t+c.d+.06);
  s.connect(g);g.connect(a.destination);s.start(t,Math.max(0,c.o-.02),c.d+.08);CM.src=s;CM.g=g;CM.cur={pr,end:performance.now()/1000+c.d+.12,k:c.k};
  s.onended=()=>{if(CM.src===s){CM.src=null;CM.cur=null;}};CM.last=performance.now()/1000;CM.talk=c.d;return true;}catch(_){return false;}}
/* say(): pr 0 filler … 3 huge play. A bigger play cuts in; a same-size one waits up to `age` s; `chain` waits for the current line to end (result after "for three…") */
function cmSay(sp,key,pr,o){if(!cmOn()||!G)return;o=o||{};const c=cmClip(sp,key)||(o.alt?cmClip('gen',o.alt):null);if(!c)return;const now=performance.now()/1000;
  if(grOn()){/* green sound playing: results wait for it to end, small talk is dropped */if(pr>=1.6&&(!CM.q||pr>=CM.q.pr))CM.q={c,pr,at:Math.max(GRN.end,now+(o.delay||0)),until:Math.max(GRN.end,now+(o.delay||0))+1.4};return;}
  if(CM.cur&&now<CM.cur.end){if(pr>=CM.cur.pr+2||pr>=3&&CM.cur.pr<3&&!o.chain){cmStop();cmPlay(c,pr);return;}if(!CM.q||pr>=CM.q.pr)CM.q={c,pr,until:now+(o.age||1.4)+(CM.cur.end-now)};return;}
  if(o.delay){CM.q={c,pr,at:now+o.delay,until:now+o.delay+1};return;}return cmPlay(c,pr);}
function cmFx(kind,p){if(!G||!cmOn())return;const h=cmHero(p),now=performance.now()/1000,C3=G.mode==='3pt',DK=G.mode==='dunk';
  const rel=p&&CM.rel[p.sid||p.H.id+p.team]||0,relRecent=now-rel<3.2;if(p&&kind!=='rel')CM.rel[p.sid||p.H.id+p.team]=0;
  const sk=p?(p.sid||p.H.id+p.team):'';
  const hit=()=>{CM.streak[sk]=(CM.streak[sk]||0)+1;return CM.streak[sk];};
  /* free throws, and the crowd going quiet after a big shot by the visitors */
  const ftp=!G.mode&&p&&p===G.ftP&&cwNow()-CRD.ftOn<3;
  if((kind==='three'||kind==='dunk'||kind==='bzb')&&p&&!cwHome(p)&&Math.random()<.3)CM.q2={sp:'gen',k:'hush',at:now+2};
  switch(kind){
  case'foul':cmSay('gen','foul',2.6,{delay:.9});if(Math.random()<.6)CM.q2={sp:'gen',k:'ftset',at:now+3.6};return;
  case'ft1':if(Math.random()<.65)cmSay('gen','ftin',1.8,{age:.8});return;
  case'rel':{if(C3||DK||!h)return;const three=isThree(p.x,p.z,p.team);if(cmSay(h,three?'rel3':'relj',1.5,{age:.25})===true)CM.rel[sk]=now;return;}
  case'drv':if(C3||!h||now-(CM.said['d'+sk]||0)<2)return;CM.said['d'+sk]=now;if(DK||Math.random()<.55)cmSay(h,'drive',1.2,{age:.6});return;
  case'make':{const n=hit(),lay=p&&hyp(p.x-rimX(p.team),p.z)<2.2;
    if(n>=3&&n%2===1){h&&Math.random()<.5?cmSay(h,'fire',2.5,{alt:'fire'}):cmSay('gen','fire',2.5);return;}
    if(relRecent&&!lay){cmSay('gen',Math.random()<.25?'rnet':'rj',2,{chain:1,age:1.6});return;}
    if(h)cmSay(h,lay?'lay':'make',1.8,{alt:'rj'});else cmSay('gen','rj',1.5);return;}
  case'three':{if(C3)return;const n=hit();if(n>=3&&Math.random()<.7){h&&Math.random()<.5?cmSay(h,'fire',3,{alt:'fire'}):cmSay('gen','fire',3);return;}
    if(relRecent){cmSay('gen',Math.random()<.2?'rnet':'r3',2.6,{chain:1,age:1.6});return;}h?cmSay(h,'three',2.6):cmSay('gen','r3',2.4);return;}
  case'dunk':hit();if(h&&Math.random()<.6)cmSay(h,'dunk',3,{alt:'dnk'});else cmSay('gen','dnk',3);return;
  case'miss':if(ftp){cmSay('gen','ftno',2,{age:.8});return;}if(p)CM.streak[sk]=0;if(DK)return;if(C3){if(Math.random()<.18)cmSay('gen','rmiss',.5,{age:.5});return;}
    if(relRecent)cmSay('gen','rmiss',1.6,{chain:1,age:1.6});else if(Math.random()<.3)cmSay('gen','rmiss',.8,{age:.6});return;
  case'airball':if(p)CM.streak[sk]=0;cmSay('gen','air',2.2,{chain:relRecent?1:0,age:1.6});return;
  case'block':if(h&&Math.random()<.4)cmSay(h,'block',3,{alt:'blk'});else cmSay('gen','blk',3);return;
  case'steal':if(h&&Math.random()<.45)cmSay(h,'steal',2.4,{alt:'stl'});else cmSay('gen','stl',2.4);return;
  case'ankle':cmSay('gen','ank',3,{alt:'cwow'});return;
  case'rimout':cmSay('gen','rimout',2,{chain:1});return;
  case'pz_tpat':case'pz_tkick':case'pz_ttoss':h&&Math.random()<.7?cmSay(h,'poster',3.5,{delay:.9}):cmSay('gen','poster',3.5,{delay:.9});return;
  case'meteor':cmSay('gen','meteor',4);return;
  case'out':cmSay('gen','out',.6,{age:.5});return;
  case'clock':cmSay('gen','sclk',1.5);return;
  case'final':cmSay('gen','final',4);{let m=null;for(const q of G.ps)if(!m||q.box.pts>m.box.pts)m=q;if(m&&m.box.pts>0&&cmHero(m)&&!G.mode)CM.q2={sp:cmHero(m),k:'mvp',at:now+1.9};}return;
  case'ot':cmSay('gen','ot',4);return;
  case'kfd':cmSay('gen','cwow',3.5);return;
  case'uau':cmSay('gen',Math.random()<.6?'uau':'cwow',3.5);return;
  case'bzb':h&&Math.random()<.6?cmSay(h,'bzb',4):cmSay('gen','bzb',4);return;
  case'ast':if(p&&Math.random()<.45&&!CM.q2)CM.q2={sp:'gen',k:'pass',at:now+1.5};return;
  case'dlead':cmSay('gen','lead',2.8,{age:1.6});return;case'dtie':cmSay('gen','tie',2.6,{age:1.6});return;
  case'c3money':hit();if(Math.random()<.6)cmSay('gen','cmoney',1.5,{age:.6});return;
  case'c3make':{const n=hit();if(n===4||n===7||n===10)cmSay('gen','chot',2);else if(n>=5&&n%5===0)cmSay('gen','fire',2.5);return;}}}
/* dunk contest judges */
function cmJudge(sum,made){if(!made)cmSay('gen','cmiss',2);else if(sum>=48)cmSay('gen','c50',3);else if(sum>=42)cmSay('gen','cbig',2.5);else cmSay('gen','cok',1.5);}
function cmTick(dt){{const hb=$('.sz-cmb'),sb=$('.sz-snd');if(hb&&sb){hb.hidden=sb.hidden;const t='🎙️'+(SAVE.cm===0&&!mobile?' '+L('Tắt','Off'):'');if(hb.textContent!==t)hb.textContent=t;hb.classList.toggle('off',SAVE.cm===0);hb.classList.toggle('talk',!!CM.cur&&performance.now()/1000<CM.cur.end);}}
  if(!G){CM.G=null;if(CM.src)cmStop(.2);return;}const now=performance.now()/1000;
  if(CM.G!==G){CM.G=G;cmStop(.1);CM.q=CM.q2=null;CM.rel={};CM.streak={};CM.sc=[G.score[0],G.score[1]];CM.lead=-1;CM.run=[0,0];CM.ann={};CM.tip=0;CM.late=0;CM.ten=0;CM.blow=0;CM.quiet=now;CM.possP=null;CM.cend=0;
    if(SAVE.cm!==0){cmLoad('gen');cmLoad('gen2');for(const p of G.ps)if(cmHero(p))cmLoad(cmHero(p));}}
  if(!cmOn()){if(CM.src)cmStop(.15);CM.q=null;return;}
  
  /* queued lines */
  if(grOn())return;
  if(CM.q&&(!CM.cur||now>=CM.cur.end)){const q=CM.q;if(q.at&&now<q.at){}else{CM.q=null;if(now<=q.until)cmPlay(q.c,q.pr);}}
  if(CM.q2&&now>=CM.q2.at&&(!CM.cur||now>=CM.cur.end)){const q=CM.q2;CM.q2=null;cmSay(q.sp,q.k,2);}
  if(G.done&&G.mode)return;
  /* walk-out intro: announce each team's lead player as they come out of the tunnel */
  if(G.phase==='intro'&&G.cine&&!G.cine.done){const C=G.cine,e=C.len-Math.max(0,G.introT);
    for(const tm of[0,1]){const ts=(tm?C.tb:0)+.15;if(!CM.ann[tm]&&e>=ts){CM.ann[tm]=1;const ps=G.ps.filter(p=>p.team===tm);const p=ps.find(p=>p.ctrl==='me')||ps.find(p=>p.ctrl==='net')||ps[0];if(cmHero(p))cmSay(cmHero(p),'ann',3);}}
    if(!CM.tip&&G.introT<1.6){CM.tip=1;cmSay('gen',G.duel?'c3open':'tip',3,{age:2});}return;}
  if(G.phase==='intro'&&!CM.tip&&!G.cine){CM.tip=1;cmSay('gen',G.mode==='3pt'?'c3open':G.mode==='dunk'?'cdopen':'tip',2);return;}
  if(!CM.tip&&G.phase==='live'){CM.tip=1;if(!G.mode&&now-CM.last>4)cmSay('gen','tip',2);}
  if(G.duel){duelCm(now);return;}
  if(G.mode==='3pt'){if(G.clock<=0&&!CM.cend){CM.cend=1;cmSay('gen',G.score[0]>=18?'cgreat':'ctime',2.5);}return;}
  if(G.mode)return;
  /* score story: ties, lead changes, runs */
  const s0=G.score[0],s1=G.score[1];if(s0!==CM.sc[0]||s1!==CM.sc[1]){const t=s0>CM.sc[0]?0:1,d=(t?s1-CM.sc[1]:s0-CM.sc[0]);CM.sc=[s0,s1];
    CM.run[t]+=d;CM.run[1-t]=0;const ld=s0===s1?2:s0>s1?0:1,prev=CM.lead;CM.lead=ld;
    if(ld===2&&s0>0&&Math.random()<.7)CM.q2={sp:'gen',k:'tie',at:now+1.4};
    else if(prev!==-1&&prev!==2&&ld!==2&&ld!==prev&&Math.random()<.8)CM.q2={sp:'gen',k:'lead',at:now+1.4};
    else if(CM.run[t]>=8&&!CM.said['run'+t]){CM.said['run'+t]=1;CM.q2={sp:'gen',k:'run',at:now+1.4};}
    if(CM.run[t]<4)CM.said['run'+t]=0;
    if(!CM.blow&&Math.abs(s0-s1)>=15){CM.blow=1;CM.q2={sp:'gen',k:'blow',at:now+1.6};}}
  /* clock */
  if(!G.ot&&G.phase==='live'){const close=Math.abs(s0-s1)<=6;
    if(!CM.late&&G.clock<30&&G.clock>20){CM.late=1;if(close)cmSay('gen','late',2.5,{age:3});}
    if(!CM.ten&&G.clock<10.5&&G.clock>8){CM.ten=1;if(close)cmSay('gen','ten',2.8,{age:1.5});}}
  /* fill the quiet: call the ball handler, or the crowd */
  if(G.phase==='live'&&B.own){if(CM.possP!==B.own){CM.possP=B.own;CM.possT=now;}}else CM.possP=null;
  const idle=now-Math.max(CM.last,CM.cur?CM.cur.end:0);
  if(G.phase==='live'&&idle>6.5+Math.random()*4&&!CM.q){const o=B.own;CM.last=now;
    cmSay('gen','hype',.4,{age:.4});}}
function step(dt){
  if(PV.on)pvTick(dt);
  if(LOB.on){lobbyStep(dt);renderer.render(lobbyScene,camera);hudStep(dt);return;}
  if(G&&!paused){uauTick(dt);const sm=slowMo(dt);SLOWLOST+=dt*(1-sm);matchStep(dt*sm);}
  else if(!G){menuT+=dt;const a=menuT*.08;camera.position.set(Math.sin(a)*19,7+Math.sin(menuT*.2)*1.5,Math.cos(a)*15);camera.lookAt(0,ARENA_PRO?3.4:1.5,0);
    B.vy-=9.8*dt;B.y+=B.vy*dt;if(B.y<BR){B.y=BR;B.vy=6.5;}B.x=0;B.z=0;}
  if(NT&&!paused)NT.tick(dt);bzTick(dt);cmTick(dt);hoopTick(G&&!paused?dt*TS:dt);fxTick(dt);refTick(dt);crowd.tick(dt,performance.now()/1000);ballRender();renderer.render(scene,camera);hudStep(dt);}
function frame(t){raf=requestAnimationFrame(frame);const dt=Math.min(.05,(t-(last||t))/1000);last=t;fitView();if(dt>0)step(dt);}

/* ---------- input ---------- */
const KMAP={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'};
function onKey(e,down){if(!running)return;const tg=e.target;if(tg&&(tg.tagName==='INPUT'||tg.tagName==='TEXTAREA'||tg.isContentEditable))return;
  let k=e.key.toLowerCase();k=KMAP[k]||k;if(k==='shift'){KEY.shift=down;return;}if(e.code==='Space')k=' ';
  if(['w','a','s','d',' ','j','e','r','t','y','u','o','v','g','f','c','k','i','l','escape','h','m','b','n','x','z','q'].includes(k)||k.startsWith('arrow'))e.preventDefault();
  const was=KEY[k];KEY[k]=down;ac();
  if(down&&was)return; /* key repeat */
  if(down&&k==='escape'){if(G&&!G.done){if($('.sz-scr'))resume();else showPause();}return;}
  if(down&&k==='c'){camMode=1-camMode;tutHit('cam');return;}
  if(down&&k==='h'){helpOff=!helpOff;tutHit('help');return;}
  if(down&&k==='m'){VOL=VOL?0:1;SAVE.vol=VOL;saveNow();topBar();sndNote();tutHit('snd');return;}
  if(down&&G&&G.cine&&!G.cine.done&&G.phase==='intro'){if(k===' '||k==='enter')skipIntro();return;}
  if(G&&!G.done&&!paused)humanKey(k,down);}
const kd=e=>onKey(e,true),ku=e=>onKey(e,false);{const un=()=>{if(running){ac();musPlay();}};document.addEventListener('pointerdown',un,true);document.addEventListener('touchend',un,true);}addEventListener('keydown',kd);addEventListener('keyup',ku);
const blurFn=()=>{for(const k in KEY)KEY[k]=false;};addEventListener('blur',blurFn);const visFn=()=>{if(document.hidden){musStop();cwStop();}};document.addEventListener('visibilitychange',visFn);
function resume(){screen('');paused=false;}
hud.addEventListener('click',e=>{const t=e.target.closest('button');if(!t||t.closest('.sz-tb'))return;ac();SFX.click();
  if(t.dataset.a==='skipintro'){skipIntro();return;}if(t.dataset.a==='arena'){SAVE.arena=SAVE.arena===0?1:0;saveNow();applyArena();showMenu();return;}
  if(t.dataset.buy){if(window.NexusShop)window.NexusShop.open(t.dataset.buy);else note(L('Cửa hàng chỉ mở khi chơi trên Nexus','The shop only opens on Nexus'));return;}
  if(t.dataset.hero){SAVE.hero=t.dataset.hero;saveNow();const sc=$('.sz-scr'),y=sc?sc.scrollTop:0;const a=$('[data-a="play"]')?'single':$('[data-up]')||$('.sz-up')?'upgrade':'heroes';({single:showSingle,upgrade:showUpgrade,heroes:showHeroes})[a]();const s2=$('.sz-scr');if(s2)s2.scrollTop=y;return;}
  if(clClick(t))return;
  if(t.dataset.fit!=null){fitClick(t.dataset.fit);return;}
  if(t.dataset.set){SAVE[t.dataset.set]=+t.dataset.v;saveNow();if(t.dataset.set==='arena')applyArena();const y=$('.sz-scr').scrollTop;if(t.dataset.set==='tfmt'){showTour();$('.sz-scr').scrollTop=y;return;}showSingle();$('.sz-scr').scrollTop=y;return;}
  if(t.dataset.up!=null){const i=+t.dataset.up,u=SAVE.up[SAVE.hero]=SAVE.up[SAVE.hero]||[0,0,0,0],c=UCOST[u[i]|0];if(c&&SAVE.dia>=c&&(u[i]|0)<UMAX){SAVE.dia-=c;u[i]=(u[i]|0)+1;saveNow();SFX.coin();}const y=$('.sz-scr').scrollTop;showUpgrade();$('.sz-scr').scrollTop=y;return;}
  if(t.dataset.claim!=null){const d=dailyFix(SAVE),m=d.ms[+t.dataset.claim],M=MISS.find(x=>x.k===m.k);if(!m.c&&m.p>=M.goal){m.c=true;SAVE.dia+=M.gem;saveNow();SFX.coin();}showDaily();return;}
  switch(t.dataset.a){
  case'menu':showMenu();break;case'single':showSingle();break;case'heroes':showHeroes();break;case'upgrade':showUpgrade();break;case'daily':showDaily();break;case'shop':showShop();break;
  case'play':startSingle();break;case'wardrobe':showWardrobe();break;case'contest':clearMatch();rackClear();showContest();break;case'cdunk':startContest('dunk');break;case'board':clearMatch();rackClear();showBoard(t.dataset.k);break;case'lbsend':case'lbgoogle':case'lbsignin':lbAct(t.dataset.a,t.dataset.k);break;case'c3pt':startContest('3pt');break;
  case'tour':clearMatch();showTour();break;case'tstart':tourStart();break;case'tplay':tourPlay();break;case'tquit':SAVE.tour=null;saveNow();showTour();break;case'online':netLeave();clearMatch();enterLobby();break;
  case'ref':{if(window.NexusRef)window.NexusRef.open();break;}
  case'gift':{const d=dailyFix(SAVE);if(!d.gift){d.gift=true;SAVE.dia+=30;saveNow();SFX.coin();}showDaily();break;}
  case'mute':if(G&&G.tut)tutHit('snd');if(VOL&&(!AC||AC.state!=='running')){ac();break;}VOL=VOL?0:1;SAVE.vol=VOL;saveNow();topBar();sndNote();break;
  case'mus':if(!VOL){VOL=SAVE.vol=1;SAVE.mus=1;}else SAVE.mus=SAVE.mus===0?1:0;MUS.wait=0;saveNow();topBar();musPlay();break;
  case'cm':SAVE.cm=SAVE.cm===0?1:0;saveNow();if(SAVE.cm===0)cmStop(.1);else{cmLoad('gen');if(G)for(const p of G.ps)if(cmHero(p))cmLoad(cmHero(p));}note(SAVE.cm===0?L('Đã tắt bình luận viên','Commentator off'):L('Đã bật bình luận viên','Commentator on'));break;
  case'resume':resume();break;case'pause':if(G&&!G.done)showPause();break;case'cam':camMode=1-camMode;tutHit('cam');break;case'help':helpOff=!helpOff;$('.sz-touch').classList.toggle('nolb',helpOff);showPause();break;
  case'quit':if(G&&G.online){netLeave();}showMenu();break;}});
/* touch controls */
(function(){const tc=$('.sz-touch');tc.innerHTML=`<div class="sz-joy"><i></i></div><div class="sz-tb"></div><div class="sz-sys"><button type="button" data-a="pause" aria-label="${L('Tạm dừng','Pause')}"><svg viewBox="0 0 24 24" fill="#fff"><rect x="5" y="4" width="5" height="16" rx="1.5"/><rect x="14" y="4" width="5" height="16" rx="1.5"/></svg></button><button type="button" data-a="cam" aria-label="${L('Đổi góc nhìn','Change camera')}"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.6"/></svg></button></div>`;tbSet(null);tc.addEventListener('contextmenu',e=>e.preventDefault());
  const jz=tc.querySelector('.sz-joy'),kn=jz.querySelector('i');let jid=null;
  const jm=e=>{const r=jz.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);const l=hyp(x,y);KEY.shift=l>(tbTab()?.8:1.02);if(l>1){x/=l;y/=l;}joy.x=x;joy.y=y;kn.style.transform=`translate(${x*r.width*.3}px,${y*r.width*.3}px)`;};
  jz.addEventListener('pointerdown',e=>{e.preventDefault();ac();jid=e.pointerId;jz.setPointerCapture(jid);jm(e);});jz.addEventListener('pointermove',e=>{if(e.pointerId===jid)jm(e);});
  const je=e=>{if(e.pointerId!==jid)return;jid=null;KEY.shift=false;joy.x=joy.y=0;kn.style.transform='';};jz.addEventListener('pointerup',je);jz.addEventListener('pointercancel',je);jz.addEventListener('lostpointercapture',je);
  /* sprint = stick pushed to the edge. Buttons: tap acts on release, a drag acts as soon as it is long enough, the shot button acts while held */
  const tbx=tc.querySelector('.sz-tb'),HB=new Map(),hit=k=>{if(G&&!G.done&&!paused){humanKey(k,true);humanKey(k,false);}};
  tbx.addEventListener('pointerdown',e=>{const b=e.target.closest('button[data-b]');if(!b)return;const T=TBL.find(t=>t.id===b.dataset.b);if(!T)return;e.preventDefault();ac();try{b.setPointerCapture(e.pointerId);}catch(_){}
    const h={b,a:T.a,hold:T.hold,x:e.clientX,y:e.clientY,t:e.timeStamp};HB.set(e.pointerId,h);b.classList.add('on');
    if(h.hold){if(G&&!G.done&&!paused)humanKey(h.a.t[0],true);}else if(Object.keys(h.a).length>1)tbx.classList.add('open');});
  tbx.addEventListener('pointermove',e=>{const h=HB.get(e.pointerId);if(!h||h.hold||h.done)return;const x=e.clientX-h.x,y=e.clientY-h.y;if(hyp(x,y)<Math.min(26,20*tbS()))return;
    const d=Math.abs(x)>Math.abs(y)?(x>0?'r':'l'):(y>0?'d':'u');if(!h.a[d])return;h.done=1;const p=h.b.querySelector('.p.'+d);if(p){p.classList.add('go');h.b.classList.add('show');setTimeout(()=>{p.classList.remove('go');h.b.classList.remove('show');},320);}hit(h.a[d][0]);});
  /* a short press without a drag is a tap; a long press only shows the moves */
  const up=e=>{const h=HB.get(e.pointerId);if(!h)return;HB.delete(e.pointerId);h.b.classList.remove('on');if(!HB.size||![...HB.values()].some(o=>!o.hold))tbx.classList.remove('open');
    if(h.hold){if(G&&!G.done)humanKey(h.a.t[0],false);}else if(!h.done&&e.type==='pointerup'&&hyp(e.clientX-h.x,e.clientY-h.y)<Math.min(26,20*tbS())&&(e.timeStamp-h.t<500||Object.keys(h.a).length<2))hit(h.a.t[0]);};
  for(const v of['pointerup','pointercancel','lostpointercapture'])tbx.addEventListener(v,up);})();
$('.sz-help').innerHTML=helpHTML();
showMenu();

return{
  start(){if(running)return;running=true;last=0;raf=requestAnimationFrame(frame);resize();},
  stop(){running=false;musStop();cwStop();cancelAnimationFrame(raf);for(const k in KEY)KEY[k]=false;if(G&&!G.online&&!G.done)showPause();},
  setPaused(b){if(b&&G&&!G.online&&!G.done)showPause();},
  /* another device saved newer progress: take it from localStorage (safe during a match, rewards are added to the new copy) */
  reload(){const cup=SAVE.tour;SAVE=loadSave();if(G&&cup)SAVE.tour=cup;VOL=SAVE.vol;dailyFix(SAVE);applyArena();if(G&&G.tut&&!tutNeed())showMenu();else if(!G&&$('.sz-menu'))showMenu();},
  destroy(){this.stop();if(NT)NT.destroy();if(paidOff)paidOff();if(lbOff)lbOff();leaveLobby();netLeave();removeEventListener('keydown',kd);removeEventListener('keyup',ku);removeEventListener('blur',blurFn);document.removeEventListener('visibilitychange',visFn);removeEventListener('resize',resize);renderer.dispose();hud.remove();renderer.domElement.remove();},
  _dbg:{get NT(){return NT;},startTut,netEvent,useAbility,startFade,gatherFill,greenW,auraTick,HMAP,fx,GRN,grPlay,grOn,releaseGather,CRD,cwFx,cwPlay,cwTick,CWI,MUS,musWant,get AC(){return AC;},get G(){return G;},CM,jbOdds,jbRoll,startJBlock,ftLine,startFT,get REF(){return REF;},cmFx,cmSay,renderer,B,KEY,step,doRel,shotPlan,setOwner,sim(dt){if(G)matchStep(dt);},startSingle,humanKey,SAVE:()=>SAVE,camera,render:()=>renderer.render(scene,camera),showMenu,enterLobby,LOB,NET,get UAU(){return UAU;},get TS(){return TS;},startContest,contestKey,duelGems,hoops,PRO,applyArena,skipIntro,CCAM}};
}
window.SlamZone={create,HEROES};
})();
