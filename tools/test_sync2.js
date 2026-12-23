/* Two-device test for account sync of Rim Rush, Nexus Legends, Story mode and Solaria, with the fake Firebase.
   Usage: node tools/test_sync2.js <site folder>  (sync logic)
   or: node tools/test_sync2.js <site folder> <path to three.min.js r128>  (the real Rim Rush, Legends and Solaria picking up a newer save) */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'dev'),three=process.argv[3],fake=fs.readFileSync(path.join(__dirname,'fakefb.js'),'utf8');
const cfg='window.NEXUS_FIREBASE_CONFIG={apiKey:"x",authDomain:"x",projectId:"x",appId:"x"};window.NEXUS_VIDEO_UPLOAD=null;window.NEXUS_SCHOOL_EMAIL_DOMAIN="";';
let ok=true;const check=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n,c?'':JSON.stringify(x));ok=ok&&!!c;};
const rr=(dia,g,o)=>Object.assign({dia,up:{},hero:'curry',st:{g,w:g,pts:g*10,mvp:0,hi:g},day:{},r3v:1},o);
(async()=>{const br=await chromium.launch();
async function device(store,local){const ctx=await br.newContext();
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());
    if(u.pathname.includes('/firebasejs/'))return r.fulfill({body:u.pathname.includes('app-compat')?fake:'',contentType:'text/javascript'});
    if(three&&u.pathname.endsWith('three.min.js'))return r.fulfill({path:three});
    if(u.host!=='nexus.test')return r.abort();
    const f=u.pathname.slice(1)||'index.html';if(f==='firebase-config.js')return r.fulfill({body:cfg,contentType:'text/javascript'});
    const p=path.join(dir,f);return fs.existsSync(p)?r.fulfill({path:p}):r.fulfill({status:404,body:''});});
  const pg=await ctx.newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(String(e)));
  await pg.addInitScript(([s,l])=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded',1);sessionStorage.setItem('fbstore',JSON.stringify(s));for(const k in l)localStorage.setItem(k,JSON.stringify(l[k]));},[store,local]);
  await pg.goto('http://nexus.test/index.html#sign-in');await pg.waitForTimeout(700);return pg;}
const login=async p=>{await p.evaluate(()=>NexusData.signInGoogle());await p.waitForTimeout(500);};
const ls=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),k);
const put=(p,k,g,v)=>p.evaluate(async([k,g,v])=>{localStorage.setItem(k,JSON.stringify(v));NexusData.saveGame(g,v);await new Promise(r=>setTimeout(r,1100));},[k,g,v]);
const saves=p=>p.evaluate(()=>window.__FB['saves/G1']);
const carry=async(a,b)=>{const s=await saves(a);await b.evaluate(async s=>{window.__FB['saves/G1']=s;const n=Date.now;window._o=(window._o||0)+20000;Date.now=()=>n()+window._o;await NexusData.pull();Date.now=n;},s);};
const H='slamzone-save',old={'nexus-sync-meta':{uid:'G1',t:{city:5}}};

if(!three){
// the reported bug: full save on the MacBook, phone started over and uploads FIRST
let phone=await device({},Object.assign({[H]:rr(100,3,{hero:'jordan',up:{curry:[1,0,0,0]}})},old));await login(phone);
check('phone save uploaded',JSON.parse((await saves(phone)).hoops).d.dia===100);
let mac=await device({'saves/G1':await saves(phone)},Object.assign({[H]:rr(5000,50,{hero:'lebron',best3:25,r3v:undefined,up:{curry:[7,2,0,0]},fits:['a'],cups:{3:{g:2}}}),'nexus-moba-save':{lv:9,xp:5,gold:900,matches:20,wins:9,k:1,d:1,a:1,mvp:3,last:'kael'},'nexus-city2-story':{money:9,story:{ch:3,keys:[1,1,0,0,0]}}},old));await login(mac);
let m=await ls(mac,H);
check('nearly empty phone save does not wipe the full one',m.dia===5100&&m.st.g===53&&m.up.curry[0]===7&&m.fits[0]==='a'&&m.cups[3].g===2&&m.hero==='lebron',m);
check('old record 25 does not come back',(m.best3|0)===0,m.best3);
await carry(mac,phone);
check('phone has it all',JSON.stringify(await ls(phone,H))===JSON.stringify(m));
check('phone has Legends and Story',(await ls(phone,'nexus-moba-save')).lv===9&&(await ls(phone,'nexus-city2-story')).story.ch===3);
// spend on the phone, earn nothing on the Mac
await put(phone,H,'hoops',Object.assign({},m,{dia:4100,fits:['a','b']}));await carry(phone,mac);m=await ls(mac,H);
check('spent diamonds stay spent',m.dia===4100&&m.fits.length===2,m);
// both change apart
await put(phone,H,'hoops',Object.assign({},m,{dia:4200,st:Object.assign({},m.st,{g:54})}));
await mac.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[H,Object.assign({},m,{dia:3600,st:Object.assign({},m.st,{g:55})})]);/* offline */await carry(phone,mac);m=await ls(mac,H);
check('both sides played: counted once each',m.dia===3700&&m.st.g===56,m);await carry(mac,phone);
await carry(mac,mac);await carry(phone,phone);check('stable after repeats',(await ls(phone,H)).dia===3700&&(await ls(mac,H)).dia===3700);
// lost answer: account has my own write but the base is older
await mac.evaluate(()=>{window._b=localStorage.getItem('nexus-sync-base');});await put(mac,H,'hoops',Object.assign({},m,{dia:3800}));
await mac.evaluate(()=>localStorage.setItem('nexus-sync-base',window._b));await put(mac,H,'hoops',Object.assign({},m,{dia:3850}));check('own write not counted twice',(await ls(mac,H)).dia===3850);
await carry(mac,phone);
// story restart
await mac.evaluate(()=>localStorage.removeItem('nexus-city2-story'));await mac.evaluate(()=>NexusData.syncNow());await carry(mac,phone);
check('story restart reaches the other device',(await ls(phone,'nexus-city2-story'))===null&&(await ls(mac,'nexus-city2-story'))===null);
// Solaria pulled when coming back
await phone.evaluate(async()=>{NexusData.saveGame('city',{money:777});await NexusData.flushSaves();});await carry(phone,mac);check('Solaria money arrives without reloading',((await ls(mac,'nexus-city2-save'))||{}).money===777);
// sign out and in
await mac.evaluate(()=>NexusData.signOut());await mac.waitForTimeout(300);check('signed out: removed from device',(await ls(mac,H))===null);await login(mac);check('signed in again: same save',(await ls(mac,H)).dia===3850,await ls(mac,H));
check('no page errors',!mac.errs.length&&!phone.errs.length,mac.errs.concat(phone.errs));

// rules not published yet
let d=await device({},Object.assign({[H]:rr(5000,50)},old));await d.evaluate(()=>{window.__FBdeny=(p,x)=>p.startsWith('saves/')&&Object.keys(x).some(k=>!['city','lastzone','at'].includes(k));});await login(d);
await d.evaluate(async()=>{NexusData.saveGame('city',{money:42});NexusData.saveGame('hoops');await new Promise(r=>setTimeout(r,1000));await NexusData.flushSaves();});
check('old rules: Solaria still saved',JSON.parse((await saves(d)).city).d.money===42);
await d.evaluate(()=>NexusData.signOut());await d.waitForTimeout(300);check('old rules: sign-out keeps Rim Rush on the device',((await ls(d,H))||{}).dia===5000);
}else{const g=await device({},Object.assign({[H]:rr(500,5)},old));await login(g);
  await g.evaluate(()=>{location.hash='#thearena';});await g.waitForTimeout(300);await g.evaluate(()=>NexusSlam.open());await g.waitForFunction(()=>NexusSlam.game,null,{timeout:60000});
  const st=await saves(g),h=JSON.parse(st.hoops);h.t+=99999;h.v='other';h.d=Object.assign(await ls(g,H),{dia:900});
  await g.evaluate(async s=>{window.__FB['saves/G1']=s;const n=Date.now;window._o=(window._o||0)+20000;Date.now=()=>n()+window._o;await NexusData.pull();Date.now=n;},Object.assign(st,{hoops:JSON.stringify(h)}));
  check('open Rim Rush shows the new diamonds',await g.evaluate(()=>NexusSlam.game._dbg.SAVE().dia===900&&document.querySelector('.sz-gem').textContent==='900'));
  await g.evaluate(()=>{NexusSlam.close();NexusMobaUI.open();});await g.waitForFunction(()=>NexusMobaUI.game,null,{timeout:60000});
  await g.evaluate(()=>{localStorage.setItem('nexus-moba-save',JSON.stringify({lv:7}));NexusMobaUI.game.reload();});check('Legends reloads',await g.evaluate(()=>NexusMobaUI.game._dbg.save.lv===7));
  await g.evaluate(()=>{NexusMobaUI.close();localStorage.setItem('nexus-city2-save',JSON.stringify({money:100,tutDone:true}));NexusCity.open();document.querySelector('#cGo').click();});await g.waitForFunction(()=>NexusCity.game,null,{timeout:180000});
  await g.evaluate(()=>{document.querySelector('#cPause').click();});
  const c={t:Date.now()+99999,d:{money:654321,tutDone:true}};
  await g.evaluate(async c=>{window.__FB['saves/G1'].city=JSON.stringify(c);const n=Date.now;window._o=(window._o||0)+20000;Date.now=()=>n()+window._o;await NexusData.pull();Date.now=n;},c);
  check('paused Solaria got the newer save',(await ls(g,'nexus-city2-save')).money===654321,await ls(g,'nexus-city2-save'));
  await g.evaluate(()=>NexusCity.close());check('closing the old city does not write over it',(await ls(g,'nexus-city2-save')).money===654321);
  check('no errors in the games',!g.errs.length,g.errs);}
console.log(ok?'ALL PASS':'SOME FAILED');await br.close();process.exit(ok?0:1);})();
