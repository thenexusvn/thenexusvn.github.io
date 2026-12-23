/* Altas chats and game progress for several ordinary accounts, two devices each, with the fake Firebase.
   Usage: node tools/test_accounts.js <site folder> [screenshot.png] */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'dev'),fake=fs.readFileSync(path.join(__dirname,'fakefb.js'),'utf8');
const cfg='window.NEXUS_FIREBASE_CONFIG={apiKey:"x",authDomain:"x",projectId:"x",appId:"x"};window.NEXUS_VIDEO_UPLOAD=null;window.NEXUS_SCHOOL_EMAIL_DOMAIN="";window.NEXUS_ADMIN_EMAILS=["admin@gmail.com"];';
let ok=true;const check=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n,c?'':JSON.stringify(x));ok=ok&&!!c;};
(async()=>{const br=await chromium.launch();
async function device(store,local,size){const ctx=await br.newContext(size?{viewport:size,deviceScaleFactor:2}:{});
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.pathname.includes('/firebasejs/'))return r.fulfill({body:u.pathname.includes('app-compat')?fake:'',contentType:'text/javascript'});
    if(u.host!=='nexus.test')return r.abort();const f=u.pathname.slice(1)||'index.html';if(f==='firebase-config.js')return r.fulfill({body:cfg,contentType:'text/javascript'});const p=path.join(dir,f);return fs.existsSync(p)?r.fulfill({path:p}):r.fulfill({status:404,body:''});});
  const pg=await ctx.newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(String(e)));
  await pg.addInitScript(([s,l])=>{if(sessionStorage.getItem('seeded'))return;sessionStorage.setItem('seeded',1);sessionStorage.setItem('fbstore',JSON.stringify(s));localStorage.setItem('nexus-onboarded','1');for(const k in l)localStorage.setItem(k,JSON.stringify(l[k]));},[store,local||{}]);
  await pg.goto('http://nexus.test/index.html#sign-in');await pg.waitForTimeout(600);await pg.addStyleTag({content:'.onb,.xm-hi{display:none!important}'});pg.setDefaultTimeout(5000);return pg;}
const login=async(p,uid)=>{await p.evaluate(async u=>{window.__FBuid=u;await NexusData.signInGoogle();},uid);await p.waitForTimeout(1500);await p.evaluate(()=>NexusVaultAI.syncNow());};
const chat=(t,on)=>({on,prog:'MYP',msgs:[{r:'u',t},{r:'a',t:'ok'}]});
const seed=L=>{const o={'nexus-ai-chats':L.map(([id,t,at])=>({id,t,at}))};for(const[id,t,,on]of L)o['nexus-ai-chat-'+id]=chat(t,on);return o;};
const chats=p=>p.evaluate(()=>(JSON.parse(localStorage.getItem('nexus-ai-chats'))||[]).map(c=>c.id).sort().join());
const db=p=>p.evaluate(()=>window.__FB),setdb=(p,s)=>p.evaluate(s=>{for(const k in window.__FB)delete window.__FB[k];Object.assign(window.__FB,s);},s);
const sync=p=>p.evaluate(()=>NexusVaultAI.syncNow());
let store={};
for(const uid of['admin','U2','U3']){
  const mac=await device(store,Object.assign(seed([[uid+'new','Toan',5000,1],[uid+'old','Cu',4000,undefined],[uid+'loc','Rieng',3000,0]]),{'slamzone-save':{dia:900,st:{g:9},r3v:1},'nexus-moba-save':{lv:4,matches:3}}));
  await login(mac,uid);let s=await db(mac);
  check(uid+': online chat saved, older and Altas 1.0 chats stay',Object.keys(s).filter(k=>k.startsWith('aichats/'+uid)).join()==='aichats/'+uid+'/c/'+uid+'new',Object.keys(s));
  check(uid+': games saved',JSON.parse(s['saves/'+uid].hoops).d.dia===900&&JSON.parse(s['saves/'+uid].moba).d.lv===4);
  await mac.evaluate(()=>{location.hash='#vault';NexusVaultAI.open(undefined,true);});await mac.waitForTimeout(200);
  if(process.argv[3]&&uid==='admin')await mac.screenshot({path:process.argv[3]});
  await mac.click('.vai-side button:has-text("☁")');await mac.waitForTimeout(400);s=await db(mac);
  check(uid+': button saves the rest',Object.keys(s).filter(k=>k.startsWith('aichats/'+uid)).length===3&&(await mac.innerText('.vai-syn')).startsWith('✓'),await mac.innerText('.vai-syn'));
  const ph=await device(s,{});await login(ph,uid);
  check(uid+': phone gets every chat and game',await chats(ph)===[uid+'loc',uid+'new',uid+'old'].sort().join()&&await ph.evaluate(()=>JSON.parse(localStorage.getItem('slamzone-save')).dia===900),await chats(ph));
  // go on with a chat on the phone, delete another
  await ph.evaluate(u=>{const k='nexus-ai-chat-'+u+'new',d=JSON.parse(localStorage.getItem(k));d.msgs.push({r:'u',t:'tiep'});localStorage.setItem(k,JSON.stringify(d));const l=JSON.parse(localStorage.getItem('nexus-ai-chats'));l.find(x=>x.id===u+'new').at=Date.now();localStorage.setItem('nexus-ai-chats',JSON.stringify(l));location.hash='#vault';NexusVaultAI.open(undefined,true);},uid);
  await ph.waitForTimeout(150);await ph.click(`.vai-side [data-del="${uid}old"]`);await sync(ph);
  await setdb(mac,await db(ph));await sync(mac);
  check(uid+': MacBook follows',await chats(mac)===[uid+'loc',uid+'new'].sort().join()&&await mac.evaluate(u=>JSON.parse(localStorage.getItem('nexus-ai-chat-'+u+'new')).msgs.length===3,uid),await chats(mac));
  await mac.evaluate(()=>NexusData.signOut());await mac.waitForTimeout(300);
  check(uid+': signed out, nothing left behind',await chats(mac)===''&&await mac.evaluate(()=>!localStorage.getItem('slamzone-save')),await chats(mac));
  await login(mac,'other'+uid);check(uid+': the next person sees none of it',await chats(mac)===''&&await mac.evaluate(()=>!localStorage.getItem('slamzone-save')));
  check(uid+': no page errors',!mac.errs.length&&!ph.errs.length,mac.errs.concat(ph.errs));store=await db(ph);await mac.context().close();await ph.context().close();}
// rules not published
const d=await device({},Object.assign(seed([['a','x',5,1]])));await d.evaluate(()=>{window.__FBdeny=p=>p.startsWith('aichats/');});await login(d,'U9');await d.evaluate(()=>{location.hash='#vault';NexusVaultAI.open(undefined,true);});await d.waitForTimeout(200);check('rules not published: the list says so',(await d.innerText('.vai-syn')).includes('Máy chủ chưa cho lưu'));
await d.evaluate(()=>{window.__FBdeny=null;});await d.click('.vai-syn button');await d.waitForTimeout(300);check('try again works once published',(await d.innerText('.vai-syn')).startsWith('✓'),await d.innerText('.vai-syn'));await d.evaluate(()=>{window.__FBdeny=p=>p.startsWith('aichats/');const l=JSON.parse(localStorage.getItem('nexus-ai-chats'));l[0].at++;localStorage.setItem('nexus-ai-chats',JSON.stringify(l));});await d.evaluate(()=>NexusData.signOut());await d.waitForTimeout(200);
check('rules not published: chats stay on the device',await chats(d)==='a',await chats(d));
console.log(ok?'ALL PASS':'SOME FAILED');await br.close();process.exit(ok?0:1);})();
