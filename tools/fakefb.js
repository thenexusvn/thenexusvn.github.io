/* Minimal in-memory stand-in for the Firebase compat SDK, for tests only. Store is window.__FB (seeded from sessionStorage 'fbstore'). */
(function(){
if(window.firebase)return;
const store=JSON.parse(sessionStorage.getItem('fbstore')||'{}');window.__FB=store;
const persist=()=>sessionStorage.setItem('fbstore',JSON.stringify(store));
const subs=[],pend={},held=[];window.__FBflush=()=>held.splice(0).forEach(f=>f());const notify=()=>subs.forEach(f=>f());
const TS=ms=>({toMillis:()=>ms,_ts:ms});
const clean=v=>{if(v&&v.__st)return Date.now();if(v&&v.toMillis)return v.toMillis();return v;};
function docRef(path){return{id:path.split('/').pop(),path,
  async get(){const d=store[path];return{exists:!!d,id:this.id,data:()=>revive(d)};},
  async set(data,opt){if(window.__FBreject||(window.__FBdeny&&window.__FBdeny(path,data)))throw Object.assign(new Error('denied'),{code:'permission-denied'});const o=opt&&opt.merge?Object.assign({},store[path]||{}):{};for(const k in data){const v=data[k];o[k]=v&&v.__inc!=null?((o[k]||0)+v.__inc):clean(v);}store[path]=o;if(window.__FBhold){pend[path]=1;notify();return new Promise(r=>held.push(()=>{delete pend[path];persist();notify();r();}));}persist();notify();},
  async update(data){return this.set(data,{merge:true});},async delete(){delete store[path];persist();notify();},
  collection(c){return coll(path+'/'+c);},
  onSnapshot(cb,eb){const f=()=>{const d=store[path];cb({exists:!!d,data:()=>revive(d)});};subs.push(f);f();return()=>subs.splice(subs.indexOf(f),1);}};}
function revive(d){if(!d)return d;const o={};for(const k in d)o[k]=(k==='pro'||k==='vaultPlus'||k==='premium')?TS(d[k]):d[k];return o;}
function coll(path){let ob=null;const q={orderBy(f,dir){ob=[f,dir];return q;},limit(){return q;},where(){return q;},doc(id){return docRef(path+'/'+(id||Math.random().toString(36).slice(2)));},
  async add(d){return this.doc().set(d);},async get(){const docs=Object.keys(store).filter(k=>k.startsWith(path+'/')&&k.split('/').length===path.split('/').length+1).map(k=>({id:k.split('/').pop(),data:()=>store[k],metadata:{hasPendingWrites:!!pend[k]}}));if(ob){const[f,dir]=ob,v=x=>{const y=x.data()[f];return y&&y.toMillis?y.toMillis():+y||0;};docs.sort((a,b)=>(v(a)-v(b))*(dir==='desc'?-1:1));}return{docs,size:docs.length};},
  onSnapshot(cb,eb){if(typeof cb!=='function')cb=eb;const f=async()=>cb(await q.get());subs.push(f);f();return()=>{};}};return q;}
let cur=null;const al=[];const fire=()=>al.forEach(f=>f(cur));
const auth={get currentUser(){return cur;},onAuthStateChanged(f){al.push(f);setTimeout(()=>f(cur),0);},
  async signInAnonymously(){cur={uid:'anon'+Math.random().toString(36).slice(2,6),isAnonymous:true,async linkWithPopup(p){return auth.signInWithPopup(p);},async getIdToken(){return 't';}};fire();},
  async signInWithPopup(p){window.__lastProvider=p;{const id=window.__FBuid||'G1';cur={uid:id,isAnonymous:false,displayName:'Minh Khoa',email:id+'@gmail.com'};};fire();return{user:cur};},
  async signInWithRedirect(){},async signOut(){cur=null;fire();},
  async signInWithEmailAndPassword(){},async createUserWithEmailAndPassword(){}};
function GoogleAuthProvider(){this.params=null;}GoogleAuthProvider.prototype.setCustomParameters=function(p){this.params=p;};
const fs={collection:coll,batch(){const ops=[];return{set(r,d,o){ops.push(()=>r.set(d,o));},update(r,d){ops.push(()=>r.update(d));},delete(r){ops.push(()=>r.delete());},async commit(){for(const f of ops)await f();}};},async runTransaction(fn){return (async()=>{const ops=[],r=await fn({get:x=>x.get(),update:(x,d)=>{ops.push(()=>x.update(d));},set:(x,d,o)=>{ops.push(()=>x.set(d,o));},delete:x=>{ops.push(()=>x.delete());}});for(const f of ops)await f();return r;})();}};
const rt={},rtl=[];const rtRef=path=>({child:c=>rtRef(path+'/'+c),async set(v){rt[path]=v&&v['.sv']?Date.now():v;rtl.forEach(f=>f());},async remove(){delete rt[path];rtl.forEach(f=>f());},
  on(ev,cb){const f=()=>{const o={};let any=false;for(const k in rt)if(k.startsWith(path+'/')){o[k.slice(path.length+1)]=rt[k];any=true;}cb({val:()=>rt[path]!==undefined?rt[path]:any?o:null});};rtl.push(f);f();return f;},off(ev,f){const i=rtl.indexOf(f);if(i>=0)rtl.splice(i,1);},onDisconnect:()=>({set(){return Promise.resolve();},remove(){return Promise.resolve();},cancel(){}})});
window.__RT=rt;
window.firebase={initializeApp(){},database:Object.assign(()=>({ref:rtRef}),{ServerValue:{TIMESTAMP:{'.sv':'timestamp'}}}),auth:Object.assign(()=>auth,{GoogleAuthProvider}),firestore:Object.assign(()=>fs,{FieldValue:{serverTimestamp:()=>({__st:1}),increment:n=>({__inc:n})}})};
})();
