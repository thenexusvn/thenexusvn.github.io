/* Nexus app shell service worker.
   - Pages (HTML): always from the network first, so updates show at once; the saved copy is used only offline.
   - Files with ?v= in the name (city.js?v=…, hoops.js?v=…), three.js r128 and fonts never change, so they come
     from the phone's cache first: the app opens faster the second time.
   - version.json, Firebase, YouTube, music and anything else go straight to the network (not touched). */
const CACHE='nexus-v1';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['/','/manifest.webmanifest','/icons/icon-192.png','/icons/logo-256.png']).catch(()=>{})));});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==CACHE)await caches.delete(k);await self.clients.claim();})());});
function immutable(u){
  if(u.origin===self.location.origin)return u.searchParams.has('v')&&/\.(js|css)$/.test(u.pathname);
  return (u.hostname==='cdnjs.cloudflare.com'&&u.pathname.includes('/three.js/r128/'))||u.hostname==='fonts.gstatic.com';
}
async function cacheFirst(req,u){
  const c=await caches.open(CACHE),hit=await c.match(req);if(hit)return hit;
  const r=await fetch(req);
  if(r.ok||r.type==='opaque'){
    if(u.origin===self.location.origin){for(const k of await c.keys()){const ku=new URL(k.url);if(ku.pathname===u.pathname&&ku.search!==u.search)c.delete(k);}}
    c.put(req,r.clone()).catch(()=>{});
  }
  return r;
}
async function networkFirst(req){
  const c=await caches.open(CACHE);
  try{const r=await fetch(req);if(r.ok)c.put(req,r.clone()).catch(()=>{});return r;}
  catch(err){const hit=await c.match(req,{ignoreSearch:true})||await c.match('/');if(hit)return hit;throw err;}
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(req.headers.has('range'))return;
  if(immutable(u)){e.respondWith(cacheFirst(req,u));return;}
  if(req.mode==='navigate'&&u.origin===self.location.origin){e.respondWith(networkFirst(req));return;}
});
