/* Nexus 7-Vault: on-device natural voice (open model Supertonic 3, OpenRAIL-M).
   Runs in a worker. Messages in: {type:'load', ep}, {type:'say', id, text, lang, voice, speed}.
   Messages out: progress / ready / audio (Float32Array, sampleRate) / error. */
const ORT='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.webgpu.bundle.min.mjs';
const BASE='https://huggingface.co/Supertone/supertonic-3/resolve/main/';
const FILES=[['onnx/duration_predictor.onnx',3700147],['onnx/text_encoder.onnx',36416150],['onnx/vector_estimator.onnx',256534781],['onnx/vocoder.onnx',101424195]];
const CACHE='nexus-voice-v1';
let ort=null,S=null,cfg=null,IX=null,styles={},loading=null,ep='wasm';
const post=(m,t)=>self.postMessage(m,t||[]);

let fromNet=false;
async function getBuf(path,onBytes){
  const url=BASE+path;let c=null;
  try{c=await caches.open(CACHE);const hit=await c.match(url);if(hit){const b=await hit.arrayBuffer();onBytes(b.byteLength,true);return b;}}catch(_){}
  fromNet=true;
  const r=await fetch(url);if(!r.ok)throw new Error('download '+r.status);
  const rd=r.body.getReader();const parts=[];let n=0;
  for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;onBytes(value.length,false);}
  const out=new Uint8Array(n);let o=0;for(const p of parts){out.set(p,o);o+=p.length;}
  try{if(c)await c.put(url,new Response(out.buffer.slice(0),{headers:{'content-type':'application/octet-stream'}}));}catch(_){}
  return out.buffer;
}
async function getJSON(path){
  const url=BASE+path;try{const c=await caches.open(CACHE);const hit=await c.match(url);if(hit)return hit.json();
    const r=await fetch(url);if(!r.ok)throw new Error('download '+r.status);const t=await r.text();await c.put(url,new Response(t,{headers:{'content-type':'application/json'}}));return JSON.parse(t);}
  catch(e){const r=await fetch(url);return r.json();}
}
async function load(want){
  if(S)return;if(loading)return loading;
  loading=(async()=>{
    ort=await import(ORT);
    ort.env.wasm.numThreads=self.crossOriginIsolated?Math.min(4,navigator.hardwareConcurrency||2):1;
    ort.env.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
    const total=FILES.reduce((a,f)=>a+f[1],0);let got=0,last=0;
    const tick=(n,cached)=>{got+=n;const p=Math.min(99,Math.round(got/total*100));if(p!==last){last=p;post({type:'progress',pct:p,net:fromNet});}};
    const t0=Date.now();
    try{const c=await caches.open(CACHE);const ks=await c.keys();fromNet=ks.length<FILES.length+2;post({type:'progress',pct:0,net:fromNet});}catch(_){}
    [cfg,IX]=await Promise.all([getJSON('onnx/tts.json'),getJSON('onnx/unicode_indexer.json')]);
    const tryEP=async list=>{const o={executionProviders:list,graphOptimizationLevel:'basic'};
      return Promise.all(FILES.map(async([f])=>ort.InferenceSession.create(new Uint8Array(await getBuf(f,tick)),o)));};
    const done=()=>post({type:'timing',ms:Date.now()-t0,net:fromNet});
    let ss=null;
    if(want==='webgpu'&&self.navigator&&navigator.gpu){try{ss=await tryEP(['webgpu']);ep='webgpu';}catch(e){ss=null;}}
    if(!ss){ss=await tryEP(['wasm']);ep='wasm';}
    S={dp:ss[0],te:ss[1],ve:ss[2],vo:ss[3]};done();
    post({type:'ready',ep});
  })();
  try{await loading;}catch(e){loading=null;throw e;}
}
async function style(name){
  if(styles[name])return styles[name];
  const j=await getJSON('voice_styles/'+name+'.json');
  const t=x=>new ort.Tensor('float32',Float32Array.from(x.data.flat(Infinity)),x.dims);
  return styles[name]={ttl:t(j.style_ttl),dp:t(j.style_dp)};
}
const EMOJI=/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F1E6}-\u{1F1FF}\uFE0F\u200D]/gu;
const REPL={'\u2013':'-','\u2011':'-','\u2014':'-','\u00af':' ','_':' ','\u201c':'"','\u201d':'"','\u2018':"'",'\u2019':"'",'\u00b4':"'",'`':"'",'[':' ',']':' ','|':' ','/':' ','#':' ','→':' ','←':' '};
function prep(text,lang){
  let t=text.normalize('NFKD').replace(EMOJI,'');
  for(const k in REPL)t=t.split(k).join(REPL[k]);
  t=t.replace(/[♥☆♡©\\]/g,'').replace(/@/g,' at ');
  t=t.replace(/ ([,.!?;:'])/g,'$1').replace(/(["'`])\1+/g,'$1').replace(/\s+/g,' ').trim();
  if(!/[.!?;:,'"')\]}…。」』】〉》›»]$/.test(t))t+='.';
  return '<'+lang+'>'+t+'</'+lang+'>';
}
function randn(n){const a=new Float32Array(n);for(let i=0;i<n;i+=2){const u=Math.random()||1e-9,v=Math.random();const r=Math.sqrt(-2*Math.log(u));a[i]=r*Math.cos(2*Math.PI*v);if(i+1<n)a[i+1]=r*Math.sin(2*Math.PI*v);}return a;}
async function say(text,lang,voice,speed,steps){
  const T=ort.Tensor;const sr=cfg.ae.sample_rate,bcs=cfg.ae.base_chunk_size,ccf=cfg.ttl.chunk_compress_factor,ld=cfg.ttl.latent_dim;
  const st=await style(voice);
  const s=prep(text,lang);const ids=new BigInt64Array(s.length);
  for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);const v=IX[c];ids[i]=BigInt(v==null||v<0?0:v);}
  const L=s.length;const tid=new T('int64',ids,[1,L]);const tm=new T('float32',new Float32Array(L).fill(1),[1,1,L]);
  const dpo=await S.dp.run({text_ids:tid,style_dp:st.dp,text_mask:tm});
  let dur=dpo[Object.keys(dpo)[0]].data[0]/speed;
  const teo=await S.te.run({text_ids:tid,style_ttl:st.ttl,text_mask:tm});const emb=teo[Object.keys(teo)[0]];
  const wavLen=Math.floor(dur*sr);const chunk=bcs*ccf;const lat=Math.max(1,Math.ceil(dur*sr/chunk));const dim=ld*ccf;
  let x=new T('float32',randn(dim*lat),[1,dim,lat]);const lm=new T('float32',new Float32Array(lat).fill(1),[1,1,lat]);
  const tot=new T('float32',new Float32Array([steps]),[1]);
  for(let k=0;k<steps;k++){const o=await S.ve.run({noisy_latent:x,text_emb:emb,style_ttl:st.ttl,text_mask:tm,latent_mask:lm,current_step:new T('float32',new Float32Array([k]),[1]),total_step:tot});x=o[Object.keys(o)[0]];}
  const vo=await S.vo.run({latent:x});const w=vo[Object.keys(vo)[0]].data;
  return {pcm:Float32Array.from(w.subarray(0,Math.min(w.length,wavLen))),sr};
}
let chain=Promise.resolve();
self.onmessage=e=>{const m=e.data||{};
  if(m.type==='load'){load(m.ep).catch(err=>post({type:'error',msg:String(err&&err.message||err)}));return;}
  if(m.type==='say'){(m.lo?Q.lo:Q.hi).push(m);pump();}
};
/* real replies go before background work (filler sounds), so Altas never waits behind them */
const Q={hi:[],lo:[],busy:false};
async function pump(){if(Q.busy)return;Q.busy=true;
  /* the model runs without giving new messages a chance to arrive, so let them in before picking the next job */
  while(await new Promise(r=>setTimeout(r,0)),Q.hi.length||Q.lo.length){const m=Q.hi.length?Q.hi.shift():Q.lo.shift();
    try{await load(m.ep);const t0=Date.now();const r=await say(m.text,m.lang||'vi',m.voice||'F1',Math.max(.7,Math.min(2,m.speed||1.05)),m.steps||5);post({type:'audio',id:m.id,pcm:r.pcm,sr:r.sr,ms:Date.now()-t0},[r.pcm.buffer]);}catch(err){post({type:'error',id:m.id,msg:String(err&&err.message||err)});}}
  Q.busy=false;}
