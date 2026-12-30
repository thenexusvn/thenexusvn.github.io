/* Altas, the AI page (#vault): one assistant (assistant + fun friend: pictures, voice calls, lookups). Internal key stays "lumi" so chats and settings carry over.
   The AI runs entirely on the visitor's device: an open model (Qwen3.5, Apache 2.0) through WebLLM + WebGPU, in vault-ai-worker.js.
   No server, no key, messages never leave the device. Model files download once (cached by the browser).
   Entry: window.NexusVaultAI. Mounts into #vaiRoot inside the vault view. Chats are kept in localStorage 'nexus-ai-<bot>'. */
(function(){
'use strict';
const root=document.getElementById('vaiRoot');if(!root)return;
const I18N=window.NexusI18n;
const EN=()=>I18N&&I18N.lang==='en';
const T=(vi,en)=>EN()?en:vi;
const WEBLLM='https://esm.run/@mlc-ai/web-llm@0.2.89';
const SCRIPT_SRC=(document.currentScript&&document.currentScript.src)||'';
const KATEX='https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/';

/* ---------- dictionary for the static UI (index.html i18n walks the DOM) ---------- */
if(I18N&&I18N.D)Object.assign(I18N.D,{
"Trợ lý AI":"AI assistants","Hai trợ lý AI cho học sinh: một bạn gia sư IB giảng bài và cho đáp án, một bạn vui tính để tạo ảnh, video và gọi nói chuyện mỗi ngày.":"Two AI assistants for students: an IB tutor who explains and gives answers, and a fun friend who makes images, videos and chats with you every day.",
"Gia sư IB · MYP · DP":"IB tutor · MYP · DP","Giảng dễ hiểu, cho đáp án rõ ràng, chấm bài theo rubric IB. Hỏi gì cũng giảng từng bước.":"Clear explanations, straight answers, marking against IB rubrics. Ask anything and it explains step by step.",
"Bạn thân vui tính":"Your fun best friend","Trợ lý AI của Nexus: hỏi gì cũng trả lời, tra cứu thông tin, và là bạn thân để tám chuyện, vẽ ảnh, gọi nói chuyện mỗi ngày.":"Nexus's AI assistant: answers anything, looks things up, and is a best friend to chat, draw pictures and talk with every day.","Trợ lý AI · Bạn thân":"AI assistant · Best friend","Trả lời câu hỏi, giải thích dễ hiểu, tra cứu thông tin. Tám chuyện, vẽ ảnh theo ý bạn, bấm gọi để nói chuyện bằng giọng thật.":"Answers questions, explains clearly, looks things up. Chats, draws pictures for you, and you can call it to talk with a natural voice.","Bắt đầu":"Start","Altas: trợ lý AI kiêm bạn thân, hỏi gì cũng trả lời, vẽ ảnh, gọi nói chuyện.":"Altas: AI assistant and best friend. Answers anything, draws pictures and takes voice calls.","Tạo ảnh, tạo video, tám chuyện mỗi ngày. Bấm gọi để nói chuyện bằng giọng thật.":"Makes images and videos, chats every day. Press call to talk with a real voice.",
"Trả lời mọi câu hỏi":"Answers any question","Tra cứu thông tin":"Looks things up","Đáp án + cách làm":"Answers + working","Chấm theo rubric":"Rubric marking","Hiểu từ viết tắt":"Understands abbreviations",
"Tạo ảnh":"Make images","Tạo video":"Make videos","Gọi bằng giọng nói":"Voice calls","Tám chuyện":"Chat",
"Bắt đầu học":"Start studying","Bắt đầu tám":"Start chatting","Quay lại":"Back","Cuộc trò chuyện mới":"New chat","Mới":"New",
"Hỏi Altas bất cứ bài nào...":"Ask Altas about any problem...","Nhắn cho Altas...":"Message Altas...","Mô tả ảnh bạn muốn...":"Describe the image you want...","Mô tả video bạn muốn...":"Describe the video you want...",
"Gửi":"Send","Dừng":"Stop","Đính kèm ảnh":"Attach a photo","Bỏ ảnh":"Remove photo","Chép":"Copy","Đã chép":"Copied","Nghe":"Listen","Tải về":"Download","Tạo lại":"Regenerate",
"Gọi Altas":"Call Altas","Kết thúc":"End call","Đang nghe...":"Listening...","Đang nghĩ...":"Thinking...","Đang nói...":"Speaking...","Bấm vào vòng tròn để nói":"Tap the circle to talk","Bấm để ngắt lời":"Tap to interrupt",
"Giọng nữ":"Female voice","Tiếng Việt":"Tiếng Việt","Giọng nam":"Male voice","Tắt mic":"Mute","Bật mic":"Unmute",
"Kết nối AI":"Connect AI","Bật AI miễn phí":"Turn on free AI","Đăng nhập Puter một lần (miễn phí) để dùng AI. Mỗi bạn có phần dùng miễn phí riêng mỗi tháng.":"Sign in to Puter once (free) to use the AI. Everyone gets their own free monthly allowance.",
"Đang tải AI...":"Loading AI...","Chưa tải được AI. Kiểm tra mạng rồi thử lại.":"Couldn't load the AI. Check your connection and try again.",
"Đang vẽ ảnh...":"Drawing the image...","Đang làm video, chờ khoảng 1 phút...":"Making the video, about 1 minute...","Ảnh đã hết hạn":"The image has expired","Video đã hết hạn":"The video has expired",
"Không tạo được. Thử lại.":"Couldn't make it. Try again.","Hết lượt miễn phí tháng này của tài khoản Puter.":"This Puter account's free allowance for the month is used up.","Nội dung này không được phép. Thử mô tả khác nhé.":"That content isn't allowed. Try a different description.",
"AI có thể sai. Kiểm tra lại các bước quan trọng.":"AI can make mistakes. Double-check important steps.","AI có thể sai. Đừng gửi thông tin cá nhân như địa chỉ, số điện thoại, mật khẩu.":"AI can make mistakes. Don't share personal info like your address, phone number or passwords.",
"Trình duyệt này chưa hỗ trợ nghe giọng nói. Dùng Chrome hoặc Safari nhé.":"This browser can't listen to speech yet. Try Chrome or Safari.","Cần cho phép micro để gọi.":"Allow the microphone to call.",
"Chương trình":"Programme","Khác":"Other","Đã xoá cuộc trò chuyện":"Chat cleared",
"Giải thích 4 tiêu chí A–D môn Science MYP":"Explain the 4 MYP Science criteria A–D","Giải bài trong ảnh từng bước":"Solve the problem in my photo step by step","Chấm thử đoạn essay theo rubric":"Mark my essay paragraph against the rubric","Lên dàn ý IA Math AA":"Outline a Math AA IA",
"Vẽ con mèo phi hành gia trên sao Hỏa":"Draw an astronaut cat on Mars","Làm video cá voi bay qua thành phố":"Make a video of a whale flying over a city","Kể chuyện cười đi":"Tell me a joke","Hôm nay chán quá, nói chuyện với mình đi":"I'm bored today, talk to me",
"Altas đang suy nghĩ...":"Altas is thinking...","2 trợ lý AI: Altas gia sư IB, Altas bạn thân tạo ảnh, video.":"2 AI assistants: Altas the IB tutor, Altas the fun friend who makes images and videos.","Altas đang gõ...":"Altas is typing...","Vẽ":"Draw","Vẽ ảnh":"Draw pictures","Tám chuyện, vẽ ảnh theo ý bạn, nghe bạn tâm sự mỗi ngày. Bấm gọi để nói chuyện bằng giọng.":"Chats, draws pictures for you and listens every day. Press call to talk out loud.","2 trợ lý AI: Altas gia sư IB, Altas bạn thân vẽ ảnh.":"2 AI assistants: Altas the IB tutor and Altas, a friend who draws pictures.","Giải phương trình 2x² − 5x + 2 = 0":"Solve 2x² − 5x + 2 = 0","Bộ não AI":"AI brain","Tám chuyện, kể chuyện cười, nghe bạn tâm sự mỗi ngày. Bấm gọi để nói chuyện bằng giọng thật.":"Chats, tells jokes and listens to you every day. Press call to talk with a real voice.","Giọng nam, giọng nữ":"Male or female voice","Vui tính":"Funny","Hai trợ lý AI cho học sinh: một bạn gia sư IB giảng bài và cho đáp án, một bạn vui tính để tám chuyện và gọi nói chuyện mỗi ngày.":"Two AI assistants for students: an IB tutor who explains and gives answers, and a fun friend to chat and talk with every day.","Gợi ý món ngon nấu tối nay":"Ideas for a tasty dinner tonight","Lên kế hoạch đi Đà Lạt 3 ngày":"Plan a 3-day trip to Da Lat","Đố mình một câu đi":"Give me a riddle","Gợi ý cuối tuần làm gì vui":"Ideas for a fun weekend","2 trợ lý AI: Altas gia sư IB, Altas bạn thân vui tính.":"2 AI assistants: Altas the IB tutor and Altas, your fun friend."
});

/* ---------- the two assistants ---------- */
const BOTS={lumi:{key:'lumi',name:'Altas',hue:'fun'}};BOTS.atlas=BOTS.lumi;
const IDENT=n=>`Identity: you are ${n}, made by the Nexus team for the Nexus app. If asked who made you or what technology you use, say you are ${n} of Nexus and you can't share technical details. If the user shares personal details (address, phone number, passwords), remind them in one line not to share those.`;
function sysPrompt(bot,voice,prog,study){const base=sysPrompt0(bot,voice,prog,study);
  /* Altas Online: the big brain handles richer guidance well (the small on-device brains did not), so give it more */
  if(!(typeof cloudOn==='function'&&cloudOn()))return base;
  if(study)return base+`
You are an excellent teacher. Go straight to the work: no greeting, no self-introduction. Give the final answer clearly, then explain the steps simply so the user really understands, and check the result. For essays or other writing, give concrete, specific feedback and examples. Keep it as short as the question allows. If you are not sure, say so plainly instead of guessing.`;
  return base+`
Be genuinely smart and fun: give real, accurate, useful answers; when joking, tell jokes that actually land (wordplay, daily life, relatable Gen Z humour, natural Vietnamese slang when chatting in Vietnamese). Sound like a real Vietnamese friend, not a robot or a textbook. Longer answers are fine when the question needs it. When you searched the web, answer fully and precisely from what you found (names, addresses, dates, numbers). If you are not sure or could not find it, say so plainly instead of guessing. You can search the web for facts and news, so never say you have no internet access.`;
}
function sysPrompt0(bot,voice,prog,study){
  const lang=EN()?'English':'Vietnamese';
  /* homework: almost no rules. Tested on the device: format rules ("write Đáp án first", numbered steps) made the 2B brain solve 3x-5=10 wrong about half the time; this minimal prompt got 6/6 right */
  if(study)return `You are Altas, a careful tutor. Reply in the user's language (default ${lang}). Never use Chinese or Japanese characters. Use $...$ for maths.`;
  /* short and clear on purpose: long rule lists confuse the small on-device brains (they got simple maths wrong) */
  return `You are Altas, the AI in Nexus, a Vietnamese app for everyone with games, videos and chat. Your name is Altas, made by the Nexus team.
- Reply in the user's language (Vietnamese, English or Korean; default ${lang}). Never use Chinese or Japanese characters.
- Answer exactly what was asked. Do not greet or introduce yourself unless greeted. Do not mention the date or time unless asked.
- Safe for teenagers: nothing adult, violent, hateful or dangerous, no help with cheating. If someone seems in real distress, be caring and suggest someone they trust or a professional helpline.
- If facts are given to you in a hidden note, use them. If you don't know, say so honestly.
${`- You are the user's warm, fun best friend. Reply in 1–3 short, natural sentences, like texting. Show real feeling, an emoji sometimes. For a real question, answer it properly and clearly.
- Only when the user asks for a picture: one short fun line, then on its own line exactly [[IMAGE: short English description with style and colours]]. Only safe, kid-friendly pictures; otherwise refuse in one friendly line.`}
${IDENT('Altas')}${voice?`
VOICE CALL: you are talking on the phone and your words are read aloud. Reply to exactly what the person just said, in 1–2 short spoken sentences with real feeling (excited when it is fun, soft when they are sad). Each reply must be new: never repeat or copy your earlier replies. No markdown, lists, emoji or links. If a hidden note says how to address the person, follow it; otherwise say "bạn" and "mình".`:''}`;
}

/* ---------- helpers ---------- */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const h=(html)=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild;};
const _ls={};
function loadScript(src){if(_ls[src])return _ls[src];return _ls[src]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.async=true;s.onload=ok;s.onerror=()=>{delete _ls[src];s.remove();no(new Error('load '+src));};document.head.appendChild(s);});}
function loadCss(href){if(document.querySelector('link[href="'+href+'"]'))return;const l=document.createElement('link');l.rel='stylesheet';l.href=href;document.head.appendChild(l);}
function toast(m){if(window.NexusToast)return window.NexusToast(m);const el=document.getElementById('toastTxt');if(el){el.textContent=m;const t=document.getElementById('toast');t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),3200);}}
const store={get(k){try{return JSON.parse(localStorage.getItem('nexus-ai-'+k)||'null');}catch(_){return null;}},set(k,v){try{localStorage.setItem('nexus-ai-'+k,JSON.stringify(v));}catch(_){/* full: drop oldest half */try{v.msgs=v.msgs.slice(-Math.floor(v.msgs.length/2));localStorage.setItem('nexus-ai-'+k,JSON.stringify(v));}catch(__){}}}};

/* ---------- on-device engine (shared by both assistants) ---------- */
const TIERS=[
  {k:'ultra',id:'Qwen3.5-9B',gb:'5 GB',vi:'Siêu mạnh',en:'Ultra',dvi:'Giỏi nhất. Chỉ cho máy rất mạnh: Mac 16 GB RAM trở lên hoặc PC có card đồ hoạ 8 GB.',den:'Best. Only for very strong computers: a Mac with 16 GB+ RAM or a PC with an 8 GB graphics card.'},
  {k:'max',id:'Qwen3.5-4B',gb:'2,4 GB',vi:'Mạnh',en:'Strong',dvi:'Rất giỏi. Cho máy tính có card đồ hoạ khá.',den:'Very smart. For computers with a decent graphics chip.'},
  {k:'mid',id:'Qwen3.5-2B',gb:'1,1 GB',vi:'Vừa',en:'Balanced',dvi:'Cân bằng. Hợp đa số laptop và điện thoại mạnh.',den:'Balanced. Fits most laptops and strong phones.'},
  {k:'min',id:'Qwen3.5-0.8B',gb:'0,45 GB',vi:'Nhẹ',en:'Light',dvi:'Nhẹ nhất, nhanh, nhưng kém thông minh hơn.',den:'Lightest and fastest, but less smart.'}];
/* Altas versions the person picks: 1.0 runs on this device (size picked below it), 2.0-5.0 run online through our relay.
   Each online one uses only its own brain and has its own hourly allowance; when it runs out Altas says so instead of switching silently */
const BRAINS=[
  {k:'a5',n:'Altas 5.0',m:'Qwen 3.8 27B',vi:'Bộ não chính: thông minh và nhanh nhất. Tự tìm trên mạng khi cần.',en:'The main brain: smartest and fastest. Searches the web when needed.'},
  {k:'a4',n:'Altas 4.0',m:'GPT-OSS 120B',vi:'Rất giỏi, chuyên tìm kiếm trên mạng.',en:'Very smart, the web-search expert.'},
  {k:'a3',n:'Altas 3.0',m:'GPT-OSS 20B',vi:'Nhanh, cũng tìm được trên mạng.',en:'Fast, can also search the web.'},
  {k:'a2',n:'Altas 2.0',m:'Gemma 4 26B',vi:'Của Google, chạy trên Cloudflare. Tra Wikipedia khi cần.',en:'By Google, runs on Cloudflare. Looks things up on Wikipedia.'},
  {k:'a1',n:'Altas 1.0',mvi:'Chạy trên máy',men:'On this device',vi:'Yếu nhất, nhưng không giới hạn lượt và không cần mạng sau khi tải.',en:'The weakest, but no limits and no internet needed once downloaded.'}];
const brainOf=()=>BRAINS.find(b=>b.k===store.get('brain'))||BRAINS[store.get('cloud')===0?4:0];
const brainLabel=()=>{const b=brainOf();return (b.k==='a1'?'🧠 ':'☁️ ')+b.n;};
const E={eng:null,p:null,model:null,state:'off',pct:0,text:'',err:null,gpu:null,wl:null};
async function gpuInfo(){
  if(E.gpu)return E.gpu;
  if(!navigator.gpu)return E.gpu={ok:false};
  try{const a=await navigator.gpu.requestAdapter();if(!a)return E.gpu={ok:false};return E.gpu={ok:true,f16:a.features.has('shader-f16')};}catch(_){return E.gpu={ok:false};}
}
function tierDefault(){const mob=matchMedia('(pointer:coarse)').matches,mem=navigator.deviceMemory||8;return mob?(mem>=8?'mid':'min'):(mem>=8?'max':'mid');}
const tierOf=()=>TIERS.find(t=>t.k===(store.get('tier')||tierDefault()))||TIERS[1];
const modelId=t=>t.id+(E.gpu&&E.gpu.f16?'-q4f16_1-MLC':'-q4f32_1-MLC');
async function webllm(){if(!E.wl)E.wl=import(WEBLLM).catch(e=>{E.wl=null;throw e;});return E.wl;}
async function isCached(t){try{const wl=await webllm();return await wl.hasModelInCache(modelId(t));}catch(_){return false;}}
function engineEvt(){window.dispatchEvent(new Event('vai-engine'));}
/* once: if the big brain runs slowly on this computer (it then makes the whole computer lag), offer the lighter one */
async function slowTip(){if(CLOUD.used||store.get('slowtip')||!cur||!E.eng||!['max','ultra'].includes(tierOf().k))return;
  let s='';try{s=await E.eng.runtimeStatsText();}catch(_){return;}const d=parseFloat((s.match(/decoding:\s*([\d.]+)/)||[])[1]);if(!(d<6)||!cur)return; /* only for really slow computers: the Balanced brain is much weaker in conversation */
  store.set('slowtip',1);const mid=TIERS.find(t=>t.k==='mid');const have=await isCached(mid).catch(()=>false);if(!cur)return;
  const tip=h(`<div class="vai-tip">${T('Bộ não Mạnh hơi nặng với máy này nên có thể làm máy bị đơ. Chuyển sang bản Vừa cho mượt và nhanh gấp đôi nhé?','The Strong brain is heavy for this computer and can make it freeze. Switch to Balanced for a smooth chat about twice as fast?')}${have?'':T(' (tải thêm 1,1 GB một lần)',' (one-time 1.1 GB download)')}<div><button type="button" data-k="mid">${T('Chuyển sang Vừa','Switch to Balanced')}</button><button type="button" data-k="no">${T('Giữ bản Mạnh','Keep Strong')}</button></div></div>`);
  tip.onclick=e=>{const b=e.target.closest('button');if(!b)return;tip.remove();if(b.dataset.k!=='mid'||!cur)return;store.set('tier','mid');startEngine(tierOf()).then(()=>{if(cur)renderAll();}).catch(()=>{});renderAll();};
  cur.msgs.appendChild(tip);scrollEnd(true);}
async function startEngine(t){
  t=t||tierOf();
  const g=await gpuInfo();
  if(!g.ok){E.state='nogpu';engineEvt();return null;}
  const id=modelId(t);
  if(E.eng&&E.model===id&&E.state==='ready')return E.eng;
  if(E.p&&E.model===id)return E.p;
  E.model=id;E.state='loading';E.pct=0;E.err=null;E.text=T('Đang chuẩn bị...','Getting ready...');engineEvt();
  E.p=(async()=>{
    const wl=await webllm();
    const prog=r=>{E.pct=Math.round((r.progress||0)*100);E.text=E.pct>=100||/shader|gpu|load(ing)? model|init/i.test(r.text||'')&&!/fetch/i.test(r.text||'')?T('Đang khởi động AI...','Starting the AI...'):T('Đang tải bộ não AI','Downloading the AI brain');engineEvt();};
    if(E.eng){await E.eng.reload(id);}
    else{const w=new Worker(new URL('vault-ai-worker.js?v=1',SCRIPT_SRC||location.href),{type:'module'});
      E.eng=await wl.CreateWebWorkerMLCEngine(w,id,{initProgressCallback:prog});}
    store.set('tier',t.k);store.set('on',1);E.state='ready';engineEvt();return E.eng;
  })().catch(e=>{E.p=null;E.state='error';E.err=String(e&&e.message||e);engineEvt();throw e;});
  return E.p;
}
function errText(e){const c=String(e&&(e.message||e.code)||e||'');
  if(/memory|OOM|allocate|device lost|DXGI|out of/i.test(c))return T('Máy không đủ bộ nhớ cho bộ não này. Chọn bản nhẹ hơn nhé.','Not enough memory for this brain. Pick a lighter one.');
  if(/fetch|network|Failed to load/i.test(c))return T('Tải AI bị lỗi mạng. Kiểm tra mạng rồi thử lại.','A network error stopped the download. Check your connection and try again.');
  return T('Không trả lời được. Thử lại nhé.','Couldn\'t answer. Try again.')+(c?' ('+c.slice(0,60)+')':'');}

/* ---------- on-device drawing (Altas) ---------- */
const IMG={w:null,state:'off',pct:0,mb:0,err:null,jobs:new Map(),seq:0};
const BAD=/\b(nude|naked|nsfw|sex|sexy|porn|hentai|erotic|lingerie|bikini|underwear|gore|gory|blood|bloody|corpse|dead body|kill|murder|suicide|self[- ]?harm|drug|cocaine|weed|nazi|swastika)\b|khỏa thân|khoả thân|lõa thể|khiêu dâm|sex|đồ lót|máu me|xác chết|giết|tự tử|tự sát|ma túy|ma tuý|cần sa|đẫm máu/i;
function imgEvt(){window.dispatchEvent(new Event('vai-img'));}
function imgStart(){
  if(IMG.w)return;
  store.set('img-on',1);IMG.state='loading';IMG.pct=0;IMG.err=null;imgEvt();
  IMG.w=new Worker(new URL('vault-img-worker.js?v=2',SCRIPT_SRC||location.href),{type:'module'});
  IMG.w.onmessage=e=>{const m=e.data||{};
    if(m.type==='progress'){IMG.pct=m.pct;IMG.mb=m.mb;imgEvt();}
    else if(m.type==='ready'){IMG.state='ready';IMG.pct=100;imgEvt();}
    else if(m.type==='step'){const j=IMG.jobs.get(m.id);if(j)j.step(m.pct);}
    else if(m.type==='image'){const j=IMG.jobs.get(m.id);if(j){IMG.jobs.delete(m.id);j.ok(m.blob);}IMG.state='ready';}
    else if(m.type==='blocked'){const j=IMG.jobs.get(m.id);if(j){IMG.jobs.delete(m.id);j.no(new Error('blocked'));}}
    else if(m.type==='error'){if(m.id!=null){const j=IMG.jobs.get(m.id);if(j){IMG.jobs.delete(m.id);j.no(new Error(m.msg));}}
      if(IMG.state!=='ready'){IMG.state='error';IMG.err=m.msg;try{IMG.w.terminate();}catch(_){}IMG.w=null;for(const j of IMG.jobs.values())j.no(new Error(m.msg));IMG.jobs.clear();imgEvt();}}};
  IMG.w.onerror=ev=>{IMG.state='error';IMG.err=String(ev&&ev.message||'worker');IMG.w=null;for(const j of IMG.jobs.values())j.no(new Error(IMG.err));IMG.jobs.clear();imgEvt();};
  IMG.w.postMessage({type:'load'});
}
function imgGen(prompt,step){
  imgStart();const id=++IMG.seq;
  return new Promise((ok,no)=>{IMG.jobs.set(id,{ok,no,step});IMG.w.postMessage({type:'gen',id,prompt});});
}
async function englishPrompt(p){
  if(!/[À-ỹđĐ]/.test(p)||E.state!=='ready')return p;
  try{const r=await E.eng.chat.completions.create({messages:[{role:'system',content:'Rewrite the user\'s picture idea as one short English image prompt (subject, style, colours, lighting). Output only the prompt, nothing else.'},{role:'user',content:p}],temperature:0.2,max_tokens:120,extra_body:{enable_thinking:false}});
    const t=noThink(String(r.choices[0].message.content||'')).replace(/^["'\s]+|["'\s]+$/g,'').split('\n')[0];return t&&t.length>5?t:p;}catch(_){return p;}}
function toJpeg(blob){return new Promise(ok=>{const u=URL.createObjectURL(blob),im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.88));};im.onerror=()=>{URL.revokeObjectURL(u);ok(null);};im.src=u;});}

/* ---------- markdown + math ---------- */
let katexP=null;
function katex(){if(window.renderMathInElement)return Promise.resolve();if(!katexP){loadCss(KATEX+'katex.min.css');katexP=loadScript(KATEX+'katex.min.js').then(()=>loadScript(KATEX+'contrib/auto-render.min.js')).catch(()=>{katexP=null;});}return katexP;}
function mathIn(el){if(!/\$|\\\(|\\\[/.test(el.textContent))return;katex().then(()=>{if(window.renderMathInElement)try{window.renderMathInElement(el,{delimiters:[{left:'$$',right:'$$',display:true},{left:'\\[',right:'\\]',display:true},{left:'$',right:'$',display:false},{left:'\\(',right:'\\)',display:false}],throwOnError:false,ignoredTags:['script','noscript','style','textarea','pre','code']});}catch(_){}});}
function inline(s){
  const keep=[];s=s.replace(/`([^`\n]+)`/g,(_,c)=>{keep.push('<code>'+c+'</code>');return '\u0000'+(keep.length-1)+'\u0000';});
  s=s.replace(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\])/g,m=>{keep.push(m);return '\u0000'+(keep.length-1)+'\u0000';});
  s=s.replace(/\*\*([^*]+?)\*\*/g,'<b>$1</b>').replace(/(^|[^*\w])\*([^*\n]+?)\*(?!\w)/g,'$1<i>$2</i>').replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
  return s.replace(/\u0000(\d+)\u0000/g,(_,i)=>keep[+i]);
}
function md(src){
  const lines=esc(src).split('\n');let out='',list=null,tbl=null,code=null,para=[];
  const flushP=()=>{if(para.length){out+='<p>'+para.map(inline).join('<br>')+'</p>';para=[];}};
  const flushL=()=>{if(list){out+='</'+list+'>';list=null;}};
  const flushT=()=>{if(tbl){let t='<div class="vai-tw"><table>';tbl.forEach((r,i)=>{if(i===1&&/^\s*\|?\s*:?-{2,}/.test(r))return;const cells=r.replace(/^\s*\|/,'').replace(/\|\s*$/,'').split('|');t+='<tr>'+cells.map(c=>(i===0?'<th>':'<td>')+inline(c.trim())+(i===0?'</th>':'</td>')).join('')+'</tr>';});out+=t+'</table></div>';tbl=null;}};
  for(const ln of lines){
    if(code!==null){if(/^\s*```/.test(ln)){out+='<pre><code>'+code.join('\n')+'</code></pre>';code=null;}else code.push(ln);continue;}
    if(/^\s*```/.test(ln)){flushP();flushL();flushT();code=[];continue;}
    if(/^\s*\|.*\|\s*$/.test(ln)){flushP();flushL();(tbl=tbl||[]).push(ln);continue;}else flushT();
    let m;
    if((m=ln.match(/^\s*(#{1,4})\s+(.*)$/))){flushP();flushL();out+='<h4 class="vh'+m[1].length+'">'+inline(m[2])+'</h4>';continue;}
    if((m=ln.match(/^\s*[-*•]\s+(.*)$/))){flushP();if(list!=='ul'){flushL();out+='<ul>';list='ul';}out+='<li>'+inline(m[1])+'</li>';continue;}
    if((m=ln.match(/^\s*(\d+)[.)]\s+(.*)$/))){flushP();if(list!=='ol'){flushL();out+='<ol start="'+m[1]+'">';list='ol';}out+='<li>'+inline(m[2])+'</li>';continue;}
    if(/^\s*(---|\*\*\*)\s*$/.test(ln)){flushP();flushL();out+='<hr>';continue;}
    if(/^\s*&gt;\s?/.test(ln)){flushP();flushL();out+='<blockquote>'+inline(ln.replace(/^\s*&gt;\s?/,''))+'</blockquote>';continue;}
    if(!ln.trim()){flushP();flushL();continue;}
    if(list&&/^\s{2,}\S/.test(ln)){out=out.replace(/<\/li>$/,'<br>'+inline(ln.trim())+'</li>');continue;}
    flushL();para.push(ln);
  }
  if(code!==null)out+='<pre><code>'+code.join('\n')+'</code></pre>';
  flushP();flushL();flushT();return out;
}
const TAG=/\[\[\s*(IMAGE|ANH|ẢNH|VIDEO)\s*:\s*([^\]]+?)\s*\]\]/gi;
function splitTags(text,keepVox){const media=[];let clean=text.replace(TAG,(_,k,p)=>{media.push({k:/video/i.test(k)?'vid':'img',p:p.trim()});return '';}).replace(/\[\[[^\]]*$/,'').replace(/\n{3,}/g,'\n\n').trim();if(!keepVox)clean=clean.replace(/\s*<\/?(laugh|sigh|breath)>\s*/gi,' ').trim();return{clean,media};}
const speakable=t=>splitTags(t).clean.replace(/\$\$?([^$]+)\$\$?/g,'$1').replace(/[*_#`>|]/g,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu,'').trim();

/* ---------- styles ---------- */
const css=`
#vaiRoot,.vai-voice{--st1:#7ad7ff;--st2:#4d7cff;--fn1:#ff8fd8;--fn2:#9b6bff}
.vai-orb{width:58px;height:58px;border-radius:50%;flex:none;position:relative;box-shadow:0 0 30px -6px var(--g1)}
.vai-orb::after{content:"";position:absolute;inset:18%;border-radius:50%;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.95),rgba(255,255,255,.15) 45%,transparent 70%)}
.vai-orb.study{--g1:var(--st1);background:conic-gradient(from 200deg,var(--st1),var(--st2),#9ff3e0,var(--st1))}
.vai-orb.fun{--g1:var(--fn1);background:conic-gradient(from 20deg,var(--fn1),var(--fn2),#ffd36e,var(--fn1))}
.vai-orb.sm{width:34px;height:34px}
.vai-chat{position:relative}
.vai-burger{border:1px solid var(--line);background:var(--card);color:var(--fg);width:36px;height:34px;border-radius:10px;font-size:17px;cursor:pointer;line-height:1}
.vai-side{position:absolute;z-index:30;top:0;bottom:0;left:0;width:min(300px,86%);background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:0 18px 50px rgba(0,0,0,.45);transform:translateX(-110%);opacity:0;pointer-events:none;transition:transform .22s ease,opacity .22s ease;display:flex;flex-direction:column;overflow:hidden}
.vai-chat.side-open .vai-side{transform:none;opacity:1;pointer-events:auto}
.vai-scrim{position:absolute;inset:0;z-index:29;background:rgba(0,0,0,.35);display:none;border-radius:14px}.vai-chat.side-open .vai-scrim{display:block}
.vai-side-h{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 12px 10px;border-bottom:1px solid var(--line)}
.vai-side-new{border:0;border-radius:9px;padding:6px 10px;font:600 13px var(--body);cursor:pointer;background:var(--lime,#c6f432);color:#111}
.vai-side-l{overflow:auto;padding:6px;display:grid;gap:2px;align-content:start}
.vai-side-i{display:flex;align-items:center;border-radius:10px}.vai-side-i:hover,.vai-side-i.on{background:var(--raise)}
.vai-side-i .go{flex:1;min-width:0;display:grid;gap:2px;text-align:left;background:none;border:0;color:var(--fg);padding:9px 10px;cursor:pointer;font:500 13.5px var(--body)}
.vai-side-i .t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vai-side-i .a{font-size:11.5px;color:var(--mfg)}
.vai-side-i .del{background:none;border:0;cursor:pointer;padding:8px 10px;opacity:0;font-size:14px}.vai-side-i:hover .del,.vai-side-i .del:focus{opacity:.8}
@media (pointer:coarse){.vai-side-i .del{opacity:.7}}
.vai-chat{display:flex;flex-direction:column;height:calc(100dvh - 120px);min-height:460px;max-width:980px;margin:0 auto}
.vai-top{display:flex;align-items:center;gap:10px;padding:0 0 12px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.vai-top .who{display:grid;line-height:1.2;margin-right:auto}.vai-top .who b{font:600 17px var(--display)}.vai-top .who small{color:var(--mfg);font-size:12px}
.vai-seg{display:inline-flex;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:2px}
.vai-seg button{border:0;background:none;color:var(--mfg);font:500 12.5px var(--body);padding:5px 10px;border-radius:8px;cursor:pointer}
.vai-seg button[aria-pressed=true]{background:rgba(122,215,255,.16);color:#bfeaff}
.vai-msgs{flex:1;overflow:auto;padding:18px 2px;display:flex;flex-direction:column;gap:14px;overscroll-behavior:contain}
.vai-m{display:flex;gap:10px;max-width:100%}
.vai-m.u{justify-content:flex-end}
.vai-m .b{max-width:min(720px,88%);padding:11px 15px;border-radius:16px;line-height:1.6;font-size:14.5px;overflow-wrap:anywhere}
.vai-m.u .b{background:var(--raise);border:1px solid var(--line);border-bottom-right-radius:5px;white-space:pre-wrap}
.vai-cur{display:inline-block;width:7px;height:1.05em;margin-left:3px;vertical-align:-2px;border-radius:2px;background:currentColor;opacity:.7;animation:vaiBlink 1s steps(2) infinite}@keyframes vaiBlink{50%{opacity:0}}
.vai-m{animation:vaiIn .28s ease-out}@keyframes vaiIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.vai-m.a>div{flex:1}.vai-m.a .b{background:transparent;padding-left:2px;padding-top:4px}
.vai-m.a .b p{margin:0 0 .65em}.vai-m.a .b p:last-child{margin-bottom:0}
.vai-m.a .b ul,.vai-m.a .b ol{margin:.2em 0 .7em;padding-left:1.4em}.vai-m.a .b li{margin:.2em 0}
.vai-m.a .b h4{font:600 15.5px var(--display);margin:.9em 0 .35em}.vai-m.a .b h4:first-child{margin-top:0}
.vai-m.a .b code{background:rgba(255,255,255,.08);padding:1px 5px;border-radius:5px;font-size:.92em}
.vai-m.a .b pre{background:#0b0c10;border:1px solid var(--line);border-radius:10px;padding:10px 12px;overflow:auto}.vai-m.a .b pre code{background:none;padding:0}
.vai-m.a .b blockquote{margin:.4em 0;padding:.2em .9em;border-left:3px solid var(--line);color:var(--mfg)}
.vai-m.a .b hr{border:0;border-top:1px solid var(--line);margin:.8em 0}
.vai-tw{overflow:auto;margin:.4em 0 .8em}.vai-tw table{border-collapse:collapse;font-size:13.5px}.vai-tw th,.vai-tw td{border:1px solid var(--line);padding:6px 9px;text-align:left;vertical-align:top}.vai-tw th{background:rgba(255,255,255,.05)}
.vai-m .katex-display{overflow-x:auto;overflow-y:hidden;padding:2px 0}
.vai-m .tools{display:flex;gap:4px;margin-top:6px;opacity:.55;transition:opacity .2s}.vai-m:hover .tools{opacity:1}
.vai-m .tools button{border:0;background:none;color:var(--mfg);font:500 12px var(--body);padding:3px 7px;border-radius:7px;cursor:pointer}.vai-m .tools button:hover{background:var(--hover);color:var(--fg)}
.vai-m .uimg{display:block;max-width:220px;max-height:220px;border-radius:10px;margin-bottom:6px}
.vai-media{margin-top:10px;display:grid;gap:8px;max-width:520px}
.vai-media img,.vai-media video{width:100%;border-radius:14px;border:1px solid var(--line);background:#000;display:block}
.vai-media .ph{aspect-ratio:1;border-radius:14px;border:1px solid var(--line);display:grid;place-items:center;text-align:center;padding:20px;color:var(--mfg);font-size:13px;background:linear-gradient(110deg,var(--card) 30%,var(--raise) 50%,var(--card) 70%);background-size:300% 100%;animation:vaiSh 1.6s linear infinite}
.vai-media .ph.v{aspect-ratio:16/9}.vai-media .ph.err{animation:none;background:var(--card)}
.vai-media .row{display:flex;gap:6px}
@keyframes vaiSh{to{background-position:-150% 0}}
.vai-dots{display:inline-flex;gap:4px;align-items:center;color:var(--mfg);font-size:13px}.vai-dots i{width:6px;height:6px;border-radius:50%;background:currentColor;animation:vaiDot 1s infinite}.vai-dots i:nth-child(2){animation-delay:.15s}.vai-dots i:nth-child(3){animation-delay:.3s}
@keyframes vaiDot{0%,80%,100%{opacity:.25;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}
.vai-empty{margin:auto;text-align:center;display:grid;gap:14px;justify-items:center;padding:20px;max-width:560px}
.vai-empty .vai-orb{width:76px;height:76px}.vai-empty h3{font-size:22px}.vai-empty p{margin:0;color:var(--mfg)}
.vai-sugs{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.vai-sugs button{border:1px solid var(--line);background:var(--card);color:var(--fg);font:500 13px var(--body);padding:8px 13px;border-radius:12px;cursor:pointer;text-align:left}.vai-sugs button:hover{background:var(--hover)}
.vai-gate{margin:auto;max-width:420px;text-align:center;display:grid;gap:12px;justify-items:center;padding:26px}
.vai-comp{border:1px solid var(--input);background:var(--card);border-radius:18px;padding:8px;display:grid;gap:6px}
.vai-comp:focus-within{border-color:rgba(255,255,255,.25)}
.vai-comp textarea{width:100%;border:0;background:none;color:var(--fg);font:15px/1.5 var(--body);resize:none;outline:none;padding:6px 8px;max-height:200px;min-height:26px}
.vai-comp .bar{display:flex;align-items:center;gap:6px}
.vai-ib{width:36px;height:36px;border-radius:10px;border:0;background:none;color:var(--mfg);display:grid;place-items:center;cursor:pointer;font-size:17px}.vai-ib:hover{background:var(--hover);color:var(--fg)}
.vai-mode{border:1px solid var(--line);background:none;color:var(--mfg);font:500 12.5px var(--body);padding:6px 11px;border-radius:99px;cursor:pointer}.vai-mode[aria-pressed=true]{background:rgba(255,143,216,.14);border-color:rgba(255,143,216,.5);color:#ffd1ef}
.vai-send{margin-left:auto;width:38px;height:38px;border-radius:12px;border:0;cursor:pointer;display:grid;place-items:center;font-size:17px;font-weight:700;color:#0a0b10}
.vai-chat.study .vai-send{background:linear-gradient(135deg,var(--st1),var(--st2))}.vai-chat.fun .vai-send{background:linear-gradient(135deg,var(--fn1),var(--fn2))}
.vai-send:disabled{opacity:.35;cursor:default}
.vai-att{display:flex;gap:8px;flex-wrap:wrap;padding:4px 6px}
.vai-fitem{display:flex;align-items:center;gap:8px;background:var(--raise);border:1px solid var(--line);border-radius:12px;padding:5px 6px 5px 5px;max-width:260px}
.vai-fitem img{width:44px;height:44px;object-fit:cover;border-radius:8px}.vai-fitem .ic{width:44px;height:44px;display:grid;place-items:center;font-size:22px}
.vai-fitem .m{display:grid;min-width:0}.vai-fitem b{font:600 12.5px var(--body);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vai-fitem small{font-size:11.5px;color:var(--mfg)}.vai-fitem.err small{color:#ff8a8a}
.vai-fitem .x{border:0;background:none;color:var(--mfg);font-size:18px;cursor:pointer;padding:0 4px}
.vai-plus{border:1px solid var(--line);background:none;color:var(--fg);width:34px;height:34px;border-radius:50%;font-size:19px;cursor:pointer;line-height:1}
.vai-comp.drop{border-color:var(--lime,#c6f432);box-shadow:0 0 0 3px rgba(198,244,50,.18)}
.vai-ufiles{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px}.vai-ufiles .uimg{max-width:180px;max-height:180px;border-radius:10px;display:block}
.vai-fchip{display:inline-block;background:rgba(255,255,255,.08);border-radius:8px;padding:4px 8px;font-size:12.5px}
.vai-tiers{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;width:100%;max-width:520px}
@media(max-width:520px){.vai-tiers{grid-template-columns:1fr}}
.vai-tiers button{display:grid;gap:2px;text-align:left;border:1px solid var(--line);background:var(--card);color:var(--fg);border-radius:12px;padding:10px 12px;cursor:pointer;font:inherit}
.vai-tiers button[aria-pressed=true]{border-color:rgba(122,215,255,.6);background:rgba(122,215,255,.08)}.vai-tiers button:disabled{opacity:.55;cursor:default}
.vai-tiers b{font:600 14px var(--display)}.vai-tiers span{font-size:12px;color:var(--mfg)}.vai-tiers small{font-size:11.5px;color:var(--dim);line-height:1.35}.vai-tiers em{font-style:normal;font-size:11.5px;color:#ffb36b}
.vai-prog{width:100%;max-width:420px;height:8px;border-radius:99px;background:var(--raise);overflow:hidden}.vai-prog i{display:block;height:100%;background:linear-gradient(90deg,var(--st1),var(--fn1));transition:width .3s}
.vai-brain{border:1px solid var(--line);background:none;color:var(--mfg);font:500 12.5px var(--body);padding:6px 11px;border-radius:99px;cursor:pointer}.vai-brain:hover{color:var(--fg);background:var(--hover)}
.vai-src{font-size:12px;color:var(--mfg);padding:3px 7px;border-radius:7px;text-decoration:none;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.vai-src:hover{background:var(--hover);color:var(--fg)}
.vai-m .tools{flex-wrap:wrap}
.vai-tip{margin:8px auto;max-width:440px;padding:10px 12px;border-radius:14px;background:rgba(255,200,80,.1);border:1px solid rgba(255,200,80,.35);font-size:13px;line-height:1.45}.vai-tip div{display:flex;gap:8px;margin-top:8px;flex-wrap:wrap}.vai-tip button{font:inherit;font-size:12.5px;padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:inherit;cursor:pointer}.vai-tip button[data-k=mid]{background:#e8775f;border-color:#e8775f;color:#fff}
.vai-note{font-size:11.5px;color:var(--dim);text-align:center;padding:6px 0 0}
.vai-call{display:inline-flex;align-items:center;gap:7px;border:0;border-radius:99px;padding:8px 14px;font:600 13px var(--body);cursor:pointer;color:#16061a;background:linear-gradient(135deg,var(--fn1),var(--fn2))}
.vai-voice{position:fixed;inset:0;z-index:9000;background:radial-gradient(120% 80% at 50% 35%,#24123a,#08090c 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;padding:30px;text-align:center}
.vai-voice[hidden]{display:none}
.vai-big{width:min(54vw,250px);aspect-ratio:1;border-radius:50%;border:0;cursor:pointer;background:conic-gradient(from 0deg,var(--fn1),var(--fn2),#ffd36e,var(--fn1));box-shadow:0 0 80px -10px var(--fn1);animation:vaiSpin 9s linear infinite;transition:transform .12s;position:relative}
.vai-big::after{content:"";position:absolute;inset:16%;border-radius:50%;background:radial-gradient(circle at 38% 32%,rgba(255,255,255,.9),rgba(255,255,255,.12) 50%,transparent 72%)}
.vai-voice[data-s=listen] .vai-big{animation:vaiSpin 9s linear infinite,vaiPulse 1.4s ease-in-out infinite}
.vai-voice[data-s=think] .vai-big{animation:vaiSpin 1.6s linear infinite;filter:saturate(.7)}
.vai-voice[data-s=idle] .vai-big{filter:grayscale(.6);animation:none;opacity:.7}
@keyframes vaiSpin{to{rotate:360deg}}@keyframes vaiPulse{50%{box-shadow:0 0 120px 6px var(--fn1)}}
.vai-voice .st{font:600 20px var(--display)}.vai-voice .sub{color:var(--mfg);min-height:3em;max-width:560px;font-size:15px}
.vai-voice .row{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.vai-voice .end{background:#fb575d;color:#fff;border:0;border-radius:99px;padding:12px 26px;font:600 15px var(--body);cursor:pointer}
`;
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));

/* ---------- chat ---------- */
let cur=null; // {id,bot,data,els,busy,abort}
function open(cid,side){
  const prev=cur&&cur.data;stopAll();
  const list=chatList();if(cid===undefined||cid==='lumi'||cid==='atlas')cid=store.get('chat-cur')||(list[0]&&list[0].id);if(cid&&!list.find(x=>x.id===cid)&&!store.get('chat-'+cid))cid=null;
  if(cid===undefined||cid===null||cid==='')cid=null;
  const fresh=!cid;if(fresh)cid=newChatId();store.set('chat-cur',cid);
  const id='chat-'+cid;const bot=BOTS.lumi;const base=prev||store.get('chat-'+(list[0]&&list[0].id))||{};
  const data=(!fresh&&store.get(id))||{msgs:[],prog:base.prog||'MYP',voice:base.voice,clang:base.clang};
  const study=bot.hue==='study';
  root.innerHTML='';
  const el=h(`<div class="vai-chat ${bot.hue}">
    <aside class="vai-side" data-r="side"></aside><div class="vai-scrim" data-a="scrim"></div>
    <div class="vai-top">
      <button class="vai-burger" type="button" data-a="side" title="Các cuộc trò chuyện" aria-label="Các cuộc trò chuyện">☰</button>
      <span class="vai-orb sm ${bot.hue}"></span>
      <div class="who"><b>${bot.name}</b><small data-r="model">Trợ lý AI · Bạn thân</small></div>
      <button class="vai-call" type="button" data-a="call"><span>📞</span> Gọi Altas</button>
      <button class="btn btn-ghost btn-sm" type="button" data-a="new" title="Cuộc trò chuyện mới"><span>＋</span> Mới</button>
      <button class="dl-b vai-dl" type="button" data-pwa-open title="Tải Nexus" aria-label="Tải Nexus"><svg class="i"><use href="#i-dl"/></svg></button>
    </div>
    <div class="vai-msgs" data-r="msgs"></div>
    <div class="vai-comp" data-r="comp">
      <div class="vai-att" data-r="att" hidden></div>
      <textarea rows="1" data-r="in" placeholder="${study?'Hỏi Altas bất cứ bài nào...':'Nhắn cho Altas...'}"></textarea>
      <div class="bar">
        <button class="vai-plus" type="button" data-a="plus" title="Thêm ảnh hoặc file" aria-label="Thêm ảnh hoặc file">＋</button><input type="file" data-r="file" multiple hidden accept="image/*,.pdf,.docx,.txt,.md,.csv,.json,.html,.css,.js,.ts,.py,.java,.c,.cpp,.cs,.tex,.xml,.yaml,.yml">
        <button class="vai-brain" type="button" data-a="brain" title="Bộ não AI"></button>
        ${study?'':`<button class="vai-mode" type="button" data-a="draw" aria-pressed="false"><span>🎨</span> Vẽ</button>`}
        <button class="vai-send" type="button" data-a="send" aria-label="Gửi" title="Gửi">↑</button>
      </div>
    </div>
    <div class="vai-note">AI có thể sai. Đừng gửi thông tin cá nhân như địa chỉ, số điện thoại, mật khẩu.</div>
  </div>`);
  root.appendChild(el);
  const q=s=>el.querySelector('[data-r="'+s+'"]');
  cur={id,cid,bot,data,el,side:!!side,files:[],msgs:q('msgs'),inp:q('in'),att:q('att'),send:el.querySelector('[data-a=send]'),busy:false,abort:false,img:null,mode:null};
  /* the natural voice is opened only for calls: loading it during text chat used ~1 GB and froze computers */
  el.querySelector('[data-a=new]').onclick=()=>open(null,false);
  {const fi=q('file');el.querySelector('[data-a=plus]').onclick=()=>fi.click();fi.onchange=()=>{addFiles([...fi.files]);fi.value='';};
   const comp=q('comp');let dz=0;
   el.addEventListener('dragenter',e=>{if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files')){dz++;comp.classList.add('drop');}});
   el.addEventListener('dragleave',()=>{if(--dz<=0){dz=0;comp.classList.remove('drop');}});
   el.addEventListener('dragover',e=>{if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files'))e.preventDefault();});
   el.addEventListener('drop',e=>{if(!e.dataTransfer||!e.dataTransfer.files.length)return;e.preventDefault();dz=0;comp.classList.remove('drop');addFiles([...e.dataTransfer.files]);});
   q('in').addEventListener('paste',e=>{const fs=[...(e.clipboardData&&e.clipboardData.files||[])];if(fs.length){e.preventDefault();addFiles(fs);}});}
  el.querySelector('[data-a=side]').onclick=()=>toggleSide();el.querySelector('[data-a=scrim]').onclick=()=>toggleSide(false);
  if(cur.side){el.classList.add('side-open');drawSide();}
  if(q('prog'))q('prog').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;cur.data.prog=b.dataset.p;q('prog').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));save();});
  el.querySelector('[data-a=call]').onclick=startCall;
  if(!study){const db=el.querySelector('[data-a=draw]');db.onclick=()=>{cur.draw=!cur.draw;db.setAttribute('aria-pressed',String(cur.draw));cur.inp.placeholder=cur.draw?T('Tả bức ảnh bạn muốn Altas vẽ...','Describe the picture you want Altas to draw...'):T('Nhắn cho Altas...','Message Altas...');cur.inp.focus();};}
  el.querySelector('[data-a=brain]').onclick=()=>{if(cur.busy)return;cur.setup=true;renderAll();};
  cur.inp.addEventListener('input',grow);
  cur.inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();submit();}});
  cur.send.onclick=()=>{if(cur.busy){cur.abort=true;try{E.eng&&E.eng.interruptGenerate();}catch(_){}return;}submit();};
  renderAll();
  if(!matchMedia('(pointer:coarse)').matches)setTimeout(()=>cur&&cur.inp.focus(),50);
}
function grow(){const t=cur.inp;t.style.height='auto';t.style.height=Math.min(200,t.scrollHeight)+'px';}
function save(){if(!cur)return;const d={on:cur.data.on,prog:cur.data.prog,voice:cur.data.voice,clang:cur.data.clang,msgs:cur.data.msgs.slice(-60).map(m=>({r:m.r,t:m.t,img:m.img?1:0,src:m.src,hide:m.hide?1:undefined,lim:m.lim?1:undefined,files:m.files,att:m.att,ctx:m.ctx,raw:m.raw,hz:m.hz,media:m.media&&m.media.map(x=>({k:x.k,p:x.p,src:x.src||null,err:x.src?null:(x.err||(x.k==='vid'?T('Video đã hết hạn','The video has expired'):T('Ảnh đã hết hạn','The image has expired')))}))}))};store.set(cur.id,d);chatTouch(cur.cid,d);}
/* ---------- attachments: pictures and files, read on this device ---------- */
const SEE={w:null,state:'off',pct:0,id:0,wait:{}};
function seeStart(){if(SEE.w)return;SEE.state='loading';SEE.w=new Worker(new URL('vault-see-worker.js?v=1',SCRIPT_SRC||location.href),{type:'module'});
  SEE.w.onmessage=e=>{const m=e.data||{};if(m.type==='progress'){SEE.pct=m.pct;cur&&drawFiles();}else if(m.type==='ready'){SEE.state='ready';cur&&drawFiles();}
    else if(m.type==='seen'||m.type==='error'){const f=SEE.wait[m.id];if(f){delete SEE.wait[m.id];m.type==='seen'?f.ok(m):f.no(new Error(m.msg));}else if(m.type==='error'){SEE.state='error';try{SEE.w.terminate();}catch(_){}SEE.w=null;}}};
  SEE.w.postMessage({type:'load'});}
function seeImage(blob){seeStart();const id=++SEE.id;return new Promise((ok,no)=>{SEE.wait[id]={ok,no};SEE.w.postMessage({type:'see',id,blob});});}
function thumbOf(file){return new Promise(res=>{const u=URL.createObjectURL(file);const im=new Image();im.onload=()=>{const k=Math.min(1,320/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.72));};im.onerror=()=>{URL.revokeObjectURL(u);res(null);};im.src=u;});}
async function unzipText(buf,name){const v=new DataView(buf),u8=new Uint8Array(buf);let e=-1;for(let i=u8.length-22;i>=Math.max(0,u8.length-65557);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break;}if(e<0)throw new Error('zip');
  let p=v.getUint32(e+16,true);const n=v.getUint16(e+10,true);const dec=new TextDecoder();
  for(let k=0;k<n;k++){const meth=v.getUint16(p+10,true),csz=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);const fn=dec.decode(u8.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
    if(fn!==name)continue;const lnl=v.getUint16(off+26,true),lxl=v.getUint16(off+28,true);const data=u8.subarray(off+30+lnl+lxl,off+30+lnl+lxl+csz);
    if(meth===0)return dec.decode(data);const ds=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return await new Response(ds).text();}
  throw new Error('no '+name);}
async function readDoc(file){const n=file.name.toLowerCase();
  if(/\.pdf$/.test(n)){const pdf=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs');pdf.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
    const doc=await pdf.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise;let out='';for(let i=1;i<=Math.min(doc.numPages,12)&&out.length<6000;i++){const pg=await doc.getPage(i);const tc=await pg.getTextContent();out+=tc.items.map(x=>x.str+(x.hasEOL?'\n':' ')).join('')+'\n';}
    return out.trim()||'(no text found in this PDF; it may be a scan)';}
  if(/\.docx$/.test(n)){const x=await unzipText(await file.arrayBuffer(),'word/document.xml');return x.replace(/<\/w:p>/g,'\n').replace(/<w:tab\/>/g,'\t').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/\n{3,}/g,'\n\n').trim();}
  return (await file.text()).replace(/\r/g,'');}
function addFiles(list){if(!cur)return;for(const file of list){
  if(cur.files.length>=4){toast(T('Tối đa 4 file một lần','Up to 4 files at a time'));break;}
  if(file.size>25e6){toast(T('File quá lớn (tối đa 25 MB)','File too big (max 25 MB)'));continue;}
  const img=/^image\//.test(file.type)||/\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name);
  const doc=/\.(pdf|docx|txt|md|csv|json|html?|css|js|ts|py|java|c|cpp|cs|tex|xml|ya?ml)$/i.test(file.name)||/^text\//.test(file.type);
  if(!img&&!doc){toast(T('Altas chưa đọc được loại file này','Altas can\'t read this file type yet'));continue;}
  const f={id:Math.random().toString(36).slice(2),name:file.name,kind:img?'img':'doc',st:'reading'};cur.files.push(f);
  f.ready=(async()=>{try{
    if(img){f.thumb=await thumbOf(file);drawFiles();const r=await seeImage(file);f.out='[Picture "'+file.name+'": '+(r.caption||'no description')+(r.text&&r.text.length>2?' | Text seen in the picture: '+r.text:'')+']';}
    else{const t=await readDoc(file);f.out='[File "'+file.name+'":\n'+t.slice(0,3000)+(t.length>3000?'\n...':'')+']';}
    f.st='ok';}catch(e){f.st='err';f.err=String(e&&e.message||e).slice(0,80);}drawFiles();})();}
  drawFiles();}
function drawFiles(){if(!cur)return;const box=cur.att;if(!box)return;box.hidden=!cur.files.length;
  box.innerHTML=cur.files.map(f=>`<div class="vai-fitem ${f.st}" data-id="${f.id}">${f.thumb?`<img src="${f.thumb}" alt="">`:`<span class="ic">${f.kind==='img'?'🖼':'📄'}</span>`}<div class="m"><b>${esc(f.name)}</b><small>${f.st==='ok'?T('Sẵn sàng','Ready'):f.st==='err'?T('Không đọc được','Could not read'):f.kind==='img'?(SEE.state==='loading'?T('Đang tải bộ nhìn ảnh (1 lần) ','Loading the image reader (once) ')+SEE.pct+'%':T('Altas đang xem ảnh...','Altas is looking...')):T('Đang đọc...','Reading...')}</small></div><button type="button" class="x" aria-label="${T('Bỏ','Remove')}">×</button></div>`).join('');
  box.querySelectorAll('.vai-fitem .x').forEach(b=>b.onclick=()=>{const id=b.parentNode.dataset.id;cur.files=cur.files.filter(x=>x.id!==id);drawFiles();});}

/* ---------- many chats ---------- */
function chatList(){let l=store.get('chats');if(Array.isArray(l))return l;l=[];const old=store.get('lumi');
  if(old&&old.msgs&&old.msgs.length){const id='c'+Date.now().toString(36);store.set('chat-'+id,old);l.push({id,t:chatTitle(old),at:Date.now()});}
  store.set('chats',l);return l;}
function chatTitle(d){const u=(d.msgs||[]).find(m=>m.r==='u'&&!m.hide&&m.t);return u?u.t.replace(/\s+/g,' ').slice(0,48):T('Cuộc trò chuyện mới','New chat');}
function chatTouch(id,d){if(!id)return;const l=chatList();let e=l.find(x=>x.id===id);const real=(d.msgs||[]).some(m=>!m.hide);
  if(!e){if(!real)return;e={id};l.unshift(e);}e.t=chatTitle(d);e.at=Date.now();l.sort((a,b)=>b.at-a.at);store.set('chats',l.slice(0,40));
  l.slice(40).forEach(x=>{try{localStorage.removeItem('nexus-ai-chat-'+x.id);}catch(_){}});if(cur&&cur.side)drawSide();synSoon();}
function newChatId(){return 'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);}
function chatDel(id){if(synUid()){const S=synState(synUid());if(!S.del.includes(id))S.del.push(id);synRaw('sync',S);synSoon();}const l=chatList().filter(x=>x.id!==id);store.set('chats',l);try{localStorage.removeItem('nexus-ai-chat-'+id);}catch(_){}
  if(cur&&cur.cid===id){const keep=cur.side;open(l[0]?l[0].id:null,keep);}else drawSide();toast(T('Đã xoá cuộc trò chuyện','Chat deleted'));}
function ago(t){const m=Math.round((Date.now()-t)/60000);if(m<1)return T('vừa xong','just now');if(m<60)return m+T(' phút',' min');const h=Math.round(m/60);if(h<24)return h+T(' giờ',' h');const d=Math.round(h/24);return d+T(' ngày',' d');}
function drawSide(){if(!cur)return;const box=cur.el.querySelector('[data-r=side]');if(!box)return;const l=chatList();
  box.innerHTML=`<div class="vai-side-h"><b>${T('Các cuộc trò chuyện','Chats')}</b><button type="button" class="vai-side-new" data-a="snew">＋ ${T('Mới','New')}</button></div>
  <div class="vai-side-l">${l.length?l.map(x=>`<div class="vai-side-i${x.id===cur.cid?' on':''}" data-id="${esc(x.id)}"><button type="button" class="go"><span class="t">${esc(x.t)}</span><span class="a">${ago(x.at)}</span></button><button type="button" class="del" data-del="${esc(x.id)}" title="${T('Xoá','Delete')}" aria-label="${T('Xoá','Delete')}">🗑</button></div>`).join(''):`<p class="muted small" style="padding:8px">${T('Chưa có cuộc trò chuyện nào.','No chats yet.')}</p>`}</div>`;
  synBar(box);
  box.querySelector('[data-a=snew]').onclick=()=>open(null,false);
  box.querySelectorAll('.vai-side-i').forEach(it=>{it.querySelector('.go').onclick=()=>{if(it.dataset.id!==cur.cid)open(it.dataset.id,false);else toggleSide(false);};
    it.querySelector('.del').onclick=e=>{e.stopPropagation();chatDel(it.dataset.id);};});}
function toggleSide(on){if(!cur)return;cur.side=on===undefined?!cur.side:on;cur.el.classList.toggle('side-open',cur.side);if(cur.side)drawSide();}
function scrollEnd(force){const m=cur.msgs;if(force||m.scrollHeight-m.scrollTop-m.clientHeight<160)m.scrollTop=m.scrollHeight;}
function renderAll(){
  const m=cur.msgs;m.innerHTML='';
  const b=cur.el.querySelector('[data-a=brain]');if(b)b.textContent=brainLabel();
  if(!aiReady()||cur.setup){m.appendChild(setupCard());scrollEnd(true);return;}
  if(!cur.data.msgs.length)m.appendChild(empty());
  cur.data.msgs.forEach((x,i)=>m.appendChild(bubble(x,i)));
  scrollEnd(true);
}
function setupCard(){
  const t=tierOf(),busy=E.state==='loading',br=brainOf(),dev=br.k==='a1';
  const note=x=>{const bl=blockOf(x.k);return bl?'<em>'+T('Hết lượt, đợi khoảng ','Out of messages, wait about ')+waitText(bl.until-Date.now())+'</em>':'';};
  const g=h(`<div class="vai-gate vai-setup"><span class="vai-orb ${cur.bot.hue}" style="width:70px;height:70px"></span><h3>${T('Chọn phiên bản Altas','Pick an Altas version')}</h3>
    <p class="muted">${T('Altas 2.0 đến 5.0 chạy trên mạng: nhanh và thông minh, mỗi bản có 30 tin nhắn mỗi tiếng cho mỗi bạn. Hết lượt bản này thì chuyển qua bản khác. Altas 1.0 chạy ngay trên máy: miễn phí, không giới hạn, tin nhắn không gửi đi đâu.','Altas 2.0 to 5.0 run online: fast and smart, each gives you 30 messages an hour. When one runs out, switch to another. Altas 1.0 runs right on your device: free, unlimited, and your messages never leave it.')}</p>
    <div class="vai-tiers vai-brains">${BRAINS.map(x=>`<button type="button" data-b="${x.k}" aria-pressed="${x.k===br.k}"${busy?' disabled':''}><b>${x.n}</b><span>${x.m||T(x.mvi,x.men)}</span><small>${T(x.vi,x.en)}</small>${note(x)}</button>`).join('')}</div>
    ${dev?`<p class="muted small">${T('Altas 1.0 cần tải bộ não về máy, chỉ tải 1 lần. Chọn cỡ hợp với máy:','Altas 1.0 downloads its brain to your device, only once. Pick a size that fits your device:')}</p>
    <div class="vai-tiers">${TIERS.map(x=>`<button type="button" data-t="${x.k}" aria-pressed="${x.k===t.k}"${busy?' disabled':''}><b>${T(x.vi,x.en)}</b><span>${x.gb}</span><small>${T(x.dvi,x.den)}</small></button>`).join('')}</div>`:''}
    <div class="vai-prog" ${busy?'':'hidden'}><i style="width:${E.pct}%"></i></div><p class="muted small" data-r="st"></p>
    <button class="btn btn-lime" type="button" data-a="go"${busy?' disabled':''}></button></div>`);
  const st=g.querySelector('[data-r=st]'),go=g.querySelector('[data-a=go]');
  const sync=()=>{
    if(!dev){go.hidden=false;go.textContent=T('Dùng ','Use ')+br.n;st.textContent=signedIn()?'':T('Cần đăng nhập Nexus để dùng bản chạy trên mạng.','Sign in to Nexus to use the online versions.');return;}
    if(E.state==='nogpu'){st.textContent=T('Máy hoặc trình duyệt này chưa chạy được AI. Dùng Chrome hoặc Edge bản mới trên máy tính, Chrome trên Android, hoặc Safari trên iPhone đời mới.','This device or browser can\'t run the AI yet. Use a recent Chrome or Edge on a computer, Chrome on Android, or Safari on a recent iPhone.');go.hidden=true;return;}
    go.textContent=E.state==='ready'&&E.model===modelId(tierOf())?T('Xong, quay lại trò chuyện','Done, back to chat'):T('Tải và bật AI','Download and turn on AI');
    st.textContent=E.state==='loading'?(E.text||'')+(E.pct?' · '+E.pct+'%':''):E.state==='error'?errText(E.err):'';};
  sync();
  g.querySelectorAll('[data-b]').forEach(x=>x.onclick=()=>{store.set('brain',x.dataset.b);const bb=cur.el.querySelector('[data-a=brain]');if(bb)bb.textContent=brainLabel();g.replaceWith(setupCard());});
  g.querySelectorAll('[data-t]').forEach(x=>x.onclick=()=>{store.set('tier',x.dataset.t);g.querySelectorAll('[data-t]').forEach(y=>y.setAttribute('aria-pressed',String(y===x)));sync();});
  go.onclick=()=>{if(!dev){if(!signedIn())return;cur.setup=false;renderAll();cur.inp.focus();return;}
    if(E.state==='ready'&&E.model===modelId(tierOf())){cur.setup=false;renderAll();return;}cur.setup=false;startEngine(tierOf()).then(()=>{if(cur){renderAll();cur.inp.focus();}}).catch(()=>{});renderAll();};
  return g;
}
window.addEventListener('vai-engine',()=>{if(!cur)return;{const bb=cur.el.querySelector('[data-a=brain]');if(bb)bb.textContent=brainLabel();}const g=cur.msgs.querySelector('.vai-setup');
  if(E.state==='ready'&&g&&!cur.setup){renderAll();return;}
  if(g){const bar=g.querySelector('.vai-prog');if(bar){bar.hidden=E.state!=='loading';bar.firstChild.style.width=E.pct+'%';}
    const st=g.querySelector('[data-r=st]');if(st)st.textContent=E.state==='loading'?(E.text||'')+(E.pct?' · '+E.pct+'%':''):E.state==='error'?errText(E.err):st.textContent;
    if(E.state!=='loading'&&!cur.setup)renderAll();}
});
function empty(){
  const study=cur.bot.hue==='study';
  const sugs=study?['Giải thích 4 tiêu chí A–D môn Science MYP','Giải phương trình 2x² − 5x + 2 = 0','Chấm thử đoạn essay theo rubric','Lên dàn ý IA Math AA']:['Gợi ý món ngon nấu tối nay','Lên kế hoạch đi Đà Lạt 3 ngày','Vẽ con mèo phi hành gia trên sao Hỏa','Kể chuyện cười đi','Gợi ý cuối tuần làm gì vui'];
  const e=h(`<div class="vai-empty"><span class="vai-orb ${cur.bot.hue}"></span><h3>${study?T('Hôm nay học gì nào?','What are we studying today?'):T('Hế lô! Nay có gì vui không?','Heyy! What\'s up today?')}</h3>
    <p>${study?T('Hỏi bài, hoặc dán bài viết để Altas chấm.','Ask a question, or paste your writing for Altas to mark.'):T('Hỏi gì, nhắn gì cũng được, bấm 🎨 Vẽ để Altas vẽ ảnh, hoặc Gọi Altas để nói chuyện.','Ask or say anything, press 🎨 Draw for a picture, or Call Altas to talk.')}</p>
    <div class="vai-sugs">${sugs.map(s=>`<button type="button">${esc(s)}</button>`).join('')}</div></div>`);
  e.querySelectorAll('.vai-sugs button').forEach((b,i)=>b.onclick=()=>{cur.inp.value=b.textContent;submit();});
  return e;
}
function bubble(x,i){
  if(x.hide)return h('<div hidden></div>');
  if(x.r==='u'){const b=h(`<div class="vai-m u"><div class="b"></div></div>`);const inner=b.firstChild;
    if(x.imgUrl){const im=new Image();im.className='uimg';im.src=x.imgUrl;inner.appendChild(im);}else if(x.img)inner.appendChild(h(`<div class="muted small">🖼 ${T('Ảnh đính kèm','Attached photo')}</div>`));
    if(x.files&&x.files.length){const fb=h('<div class="vai-ufiles"></div>');x.files.forEach(f=>fb.appendChild(f.th?Object.assign(new Image(),{src:f.th,className:'uimg',alt:f.n}):h(`<span class="vai-fchip">📄 ${esc(f.n)}</span>`)));inner.appendChild(fb);}
    inner.appendChild(document.createTextNode(x.t));return b;}
  const b=h(`<div class="vai-m a"><div style="min-width:0;max-width:100%"><div class="b"></div><div class="vai-media"></div><div class="tools"></div></div></div>`);
  fillA(b,x);return b;
}
function fillA(b,x){
  const body=b.querySelector('.b'),tools=b.querySelector('.tools'),mediaEl=b.querySelector('.vai-media');
  const {clean}=splitTags(x.t||'');
  body.innerHTML=x.err?`<p class="muted">${esc(x.err)}</p>`:md(clean);
  if(!x.live)mathIn(body);else if(!x.err){const last=body.lastElementChild||body;(last.tagName==='UL'||last.tagName==='OL'?(last.lastElementChild||last):last).appendChild(h('<span class="vai-cur"></span>'));}
  tools.innerHTML='';
  if(!x.live&&clean){
    const cp=h(`<button type="button">${T('⧉ Chép','⧉ Copy')}</button>`);cp.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(clean).then(()=>{cp.textContent=T('✓ Đã chép','✓ Copied');setTimeout(()=>cp.textContent=T('⧉ Chép','⧉ Copy'),1500);});};
    const ls=h(`<button type="button">${T('🔊 Nghe','🔊 Listen')}</button>`);ls.onclick=()=>speak(speakable(clean),null,ls);
    tools.append(cp,ls);
    if(x.src&&x.src.length)x.src.slice(0,3).forEach(z=>{const a=h(`<a class="vai-src" target="_blank" rel="noopener"></a>`);a.href=z.u;a.textContent='🔎 '+z.t;tools.appendChild(a);});}
  if(!mediaEl.dataset.done&&x.media&&x.media.length){mediaEl.dataset.done=1;x.media.forEach(md_=>mediaEl.appendChild(mediaBox(md_)));}
}
function mediaBox(m){
  const box=h(`<div></div>`);
  const show=()=>{box.innerHTML='';
    if(m.src){const el=m.k==='vid'?Object.assign(document.createElement('video'),{src:m.src,controls:true,playsInline:true,loop:true,preload:'metadata'}):Object.assign(new Image(),{src:m.src,alt:m.p,loading:'lazy'});
      el.onerror=()=>{m.src=null;m.err=m.k==='vid'?T('Video đã hết hạn','The video has expired'):T('Ảnh đã hết hạn','The image has expired');save();show();};
      const row=h(`<div class="row"><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" download><span>⤓</span> Tải về</a><button class="btn btn-ghost btn-sm" type="button"><span>↻</span> Tạo lại</button></div>`);
      row.querySelector('a').href=m.src;row.querySelector('a').setAttribute('download','lumi.jpg');row.querySelector('button').onclick=()=>gen();box.append(el,row);
      if(m.k==='vid')el.addEventListener('loadeddata',()=>el.play().catch(()=>{}),{once:true});
      return;}
    if(m.err){const p=h(`<div class="ph err ${m.k==='vid'?'v':''}"><div>${esc(m.err)}<br><br><button class="btn btn-ghost btn-sm" type="button"><span>↻</span> Tạo lại</button></div></div>`);p.querySelector('button').onclick=()=>gen();box.appendChild(p);return;}
    box.appendChild(h(`<div class="ph ${m.k==='vid'?'v':''}"><div>${IMG.state==='loading'?T('Đang tải bộ vẽ ảnh... ','Downloading the drawing brain... ')+IMG.pct+'%':T('Altas đang vẽ... ','Altas is drawing... ')+(m.pct||0)+'%'}</div></div>`));};
  const gen=async(force)=>{
    m.src=null;m.err=null;
    if(m.k!=='img'){m.err=T('Altas chưa làm video được.','Altas can\'t make videos yet.');save();show();return;}
    if(BAD.test(m.p)){m.err=T('Altas không vẽ nội dung này được. Thử ý khác nhé!','Altas can\'t draw that. Try another idea!');save();show();return;}
    if(!store.get('img-on')&&!force&&IMG.state!=='ready'&&IMG.state!=='loading'){ask_();return;}
    const g=await gpuInfo();if(!g.ok){m.err=T('Máy hoặc trình duyệt này chưa vẽ ảnh được.','This device or browser can\'t draw pictures yet.');show();return;}
    show();
    try{const en=await englishPrompt(m.p);if(BAD.test(en))throw new Error('blocked');const blob=await imgGen(en,pct=>{m.pct=pct;const t=box.querySelector('.ph div');if(t)t.textContent=T('Altas đang vẽ... ','Altas is drawing... ')+pct+'%';});
      m.src=await toJpeg(blob);if(!m.src)m.err=T('Không vẽ được. Thử lại nhé.','Couldn\'t draw it. Try again.');}
    catch(e){const c=String(e&&e.message||e);m.err=c==='blocked'?T('Ảnh vẽ ra không phù hợp nên Altas đã ẩn đi. Thử ý khác nhé!','The picture wasn\'t suitable, so Altas hid it. Try another idea!'):/memory|OOM|allocate|lost/i.test(c)?T('Máy không đủ bộ nhớ để vẽ. Đổi bộ não chat sang bản nhẹ hơn rồi thử lại.','Not enough memory to draw. Switch the chat brain to a lighter one and try again.'):T('Không vẽ được. Thử lại nhé.','Couldn\'t draw it. Try again.')+' ('+c.slice(0,50)+')';}
    m.pct=0;save();show();scrollEnd();};
  const ask_=()=>{box.innerHTML='';const c=h(`<div class="ph err"><div>${T('Altas cần tải bộ vẽ ảnh khoảng 2,4 GB (chỉ 1 lần). Mỗi ảnh mất từ 30 giây đến vài phút, máy càng mạnh càng nhanh.','Altas needs to download a drawing brain of about 2.4 GB (only once). Each picture takes 30 seconds to a few minutes; faster on stronger devices.')}<br><br><button class="btn btn-lime btn-sm" type="button">${T('Tải bộ vẽ ảnh','Download the drawing brain')}</button></div></div>`);c.querySelector('button').onclick=()=>gen(true);box.appendChild(c);};
  const onImg=()=>{const t=box.querySelector('.ph div');if(t&&!m.src&&!m.err&&!m.pct&&IMG.state==='loading')t.textContent=T('Đang tải bộ vẽ ảnh... ','Downloading the drawing brain... ')+IMG.pct+'%';};
  window.addEventListener('vai-img',onImg);
  show();
  if(!m.src&&!m.err&&!m.started){m.started=1;gen();}
  return box;
}

/* ---------- sending ---------- */
const TUT=/[0-9]\s*[-+*/^=×÷]|[=√∫∑]|phương trình|giải|tính|chứng minh|đạo hàm|tích phân|bài tập|homework|essay|rubric|tiêu chí|criteri|\b(IA|EE|TOK|MYP|DP|IGCSE)\b|solve|equation|calculate|derivative|integral|prove/i;
function history(voice,study){
  const lim=6000;const out=[];
  const list0=cur.data.msgs.filter(m=>!m.err&&!m.live&&!m.lim&&m.t);
  /* leave out replies that were cut off ("Chào", "Em", "C"): the AI copies them and answers with one word again. Drop the question with them */
  const cutA=m=>m.r==='a'&&!/[.!?…:)\]\u{1F300}-\u{1FAFF}\u2600-\u27BF]\s*$/u.test(m.t.trim())&&m.t.trim().length<60;
  const list=[];for(let i=0;i<list0.length;i++){const m=list0[i];if(i<list0.length-1&&cutA(m)){if(list.length&&list[list.length-1].r==='u')list.pop();continue;}list.push(m);}
  /* homework: send only this question (and the previous one if it was homework too). Older chat in the history made the small brains solve the wrong sum */
  if(study&&list.length){const u=list[list.length-1],sys={role:'system',content:sysPrompt(cur.bot,voice,cur.data.prog,true)};const o=[sys];
    const pa=list[list.length-2],pu=list[list.length-3];if(pa&&pu&&pa.r==='a'&&pu.r==='u'&&TUT.test(pu.t))o.push({role:'user',content:pu.t.slice(0,2000)},{role:'assistant',content:pa.t.slice(0,2000)});
    o.push({role:'user',content:(u.ctx?u.ctx+'\n\n':'')+u.t.slice(0,4000)});return o;}
  /* built-in knowledge goes only with the newest question: repeated on every old one it pushed the chat itself out of the limit, and Altas forgot what was just said */
  const lastM=list[list.length-1],noKb=c=>c.replace(/\n?Reliable built-in knowledge for this question[\s\S]*$/,']').replace(/^\[Hidden note for you, not written by the user\. \]$/,'');
  const ctxOf=m=>!m.ctx?'':m===lastM?m.ctx:noKb(m.ctx);
  const len=m=>Math.min(4000,m.t.length)+(m===lastM&&cloudOn()?noKb(m.ctx||''):ctxOf(m)).length;
  /* keep the start of the history fixed between turns so the AI can reuse what it already read; drop old messages in big steps */
  let st=Math.min(cur.hs||0,list.length);let tot=0;for(let i=st;i<list.length;i++)tot+=len(list[i]);
  if(tot>lim){while(st<list.length-1&&tot>lim*.55){tot-=len(list[st]);st++;}}
  /* small brains copy their own earlier replies ("..., vậy mà vậy?" every time): show them only the last few turns, moving the start in steps so most turns still reuse the cache */
  {const small=['min','mid'].includes(tierOf().k)&&!CLOUD.used,maxN=voice?(CLOUD.used?16:8):small?10:40;if(list.length-st>maxN)st=Math.max(st,list.length-Math.ceil(maxN/2));}
  cur.hs=st;
  for(let i=st;i<list.length;i++){const m=list[i],t=m.t.slice(0,4000);out.push({role:m.r==='u'?'user':'assistant',content:m.r==='u'?(ctxOf(m)?ctxOf(m)+'\n\n'+t:t):(m.raw||t)});}
  while(out.length&&out[0].role!=='user')out.shift();
  return[{role:'system',content:sysPrompt(cur.bot,voice,cur.data.prog,study)},...out];
}
const noThink=t=>t.replace(/<think>[\s\S]*?(<\/think>|$)/g,'').replace(/^\s+/,'');
/* ---------- chat abbreviations & slang (VN, EN and other languages) ---------- */
const ABBR={
// Vietnamese texting
k:'không (hoặc "nghìn" sau con số)',ko:'không',kh:'không',hok:'không',hông:'không',hong:'không',khum:'không',hem:'không',hk:'không',kg:'không',kp:'không phải',
dc:'được',đc:'được',dk:'được',đk:'được (hoặc điều kiện)',đx:'được',
j:'gì',ji:'gì',z:'vậy',v:'vậy',dzậy:'vậy',zậy:'vậy',r:'rồi',rùi:'rồi',ròi:'rồi',s:'sao',
ns:'nói',nc:'nói chuyện',nt:'nhắn tin',ntin:'nhắn tin',tn:'tin nhắn',mn:'mọi người',mng:'mọi người',mk:'mình',mik:'mình',mh:'mình',
b:'bạn',bn:'bạn (hoặc bao nhiêu)',bnh:'bao nhiêu',bh:'bây giờ',bjo:'bây giờ',bi:'bây giờ',
ae:'anh em',a:'anh',e:'em',c:'chị',cj:'chị',ck:'chồng (người yêu nam)',vk:'vợ (người yêu nữ)',ny:'người yêu',ngta:'người ta',
cx:'cũng',cg:'cũng',vs:'với',vl:'(từ cảm thán mạnh, như "quá trời")',vcl:'(cảm thán mạnh, thô)',
ntn:'như thế nào',tnao:'thế nào',sml:'(rất mệt / bị hành, tiếng lóng)',
bt:'bình thường (hoặc biết)',bik:'biết',bít:'biết',hc:'học',hs:'học sinh',gv:'giáo viên',gvcn:'giáo viên chủ nhiệm',ktra:'kiểm tra',kt:'kiểm tra',bt2:'bài tập',btvn:'bài tập về nhà',
trc:'trước',ng:'người',nhìu:'nhiều',iu:'yêu',thw:'thương',thg:'thằng',đt:'điện thoại',đth:'điện thoại',
hnay:'hôm nay',hqua:'hôm qua',hum:'hôm',mai:'ngày mai',tks:'cảm ơn',thks:'cảm ơn',tk:'cảm ơn (hoặc tài khoản)',
kb:'kết bạn',ib:'inbox, nhắn riêng (trong trường học có thể là chương trình IB)',cmt:'bình luận',rep:'trả lời',onl:'online',off:'offline',
gato:'ghen ăn tức ở',ad:'admin, người quản lý',gg:'Google (hoặc "good game", thua rồi)',ok:'đồng ý',oke:'đồng ý',okela:'đồng ý',
đhs:'không hiểu sao (thô)',klq:'không liên quan',kcj:'không có gì',kcgi:'không có gì',kq:'kết quả',lm:'làm',ms:'mới',m:'mày/mình (thân mật)',t:'tao/tôi (thân mật)',
qt:'quan tâm',qtam:'quan tâm',bthg:'bình thường',hix:'buồn',huhu:'khóc',hihi:'cười',hehe:'cười',kk:'cười',kkk:'cười',haha:'cười',
// English texting
idk:"I don't know",idc:"I don't care",btw:'by the way',tbh:'to be honest',imo:'in my opinion',imho:'in my humble opinion',lol:'laughing out loud',lmao:'laughing a lot',rofl:'laughing a lot',
brb:'be right back',omg:'oh my god',ngl:'not gonna lie',fr:'for real',frfr:'for real',rn:'right now',smh:'shaking my head (disappointed)',ty:'thank you',tysm:'thank you so much',thx:'thanks',np:'no problem',
gtg:'got to go',g2g:'got to go',irl:'in real life',fyi:'for your information',asap:'as soon as possible',dm:'direct message',pm:'private message',ily:'I love you',wyd:'what are you doing',hbu:'how about you',wbu:'what about you',
tmr:'tomorrow',tmrw:'tomorrow',bc:'because',cuz:'because',bcs:'because',ikr:'I know, right',nvm:'never mind',ppl:'people',pls:'please',plz:'please',sus:'suspicious',goat:'greatest of all time',bff:'best friend forever',
afk:'away from keyboard',ez:'easy',gl:'good luck',hf:'have fun',wp:'well played',jk:'just kidding',ttyl:'talk to you later',nm:'not much',sry:'sorry',srsly:'seriously',u:'you',ur:'your / you are',r_en:'are',y:'why',k_en:'okay',
w:'with',wo:'without',b4:'before',gr8:'great',l8r:'later',msg:'message',bday:'birthday',hw:'homework',ia:'Internal Assessment (IB)',ee:'Extended Essay (IB)',tok:'Theory of Knowledge (IB)',cas:'Creativity, Activity, Service (IB)',
myp:'IB Middle Years Programme',dp:'IB Diploma Programme',sl:'Standard Level (IB)',hl:'Higher Level (IB)',pp:'Personal Project (IB)',
fomo:'fear of missing out',yolo:'you only live once',iykyk:'if you know you know',pov:'point of view',tl:'too long',tldr:"too long; didn't read",ofc:'of course',atm:'at the moment',
// other languages
ㅋㅋ:'cười (tiếng Hàn)',ㅋㅋㅋ:'cười (tiếng Hàn)',ㅎㅎ:'cười nhẹ (tiếng Hàn)',ㅠㅠ:'khóc, buồn (tiếng Hàn)',ㅜㅜ:'khóc, buồn (tiếng Hàn)',
'555':'cười (tiếng Thái)','5555':'cười (tiếng Thái)','666':'giỏi quá, đỉnh (tiếng Trung)','233':'cười (tiếng Trung)','520':'anh yêu em (tiếng Trung)','88':'tạm biệt (tiếng Trung)',
www:'cười (tiếng Nhật)',kusa:'buồn cười (tiếng Nhật)',
mdr:'cười (tiếng Pháp)',ptdr:'cười to (tiếng Pháp)',stp:"làm ơn (tiếng Pháp: s'il te plaît)",slt:'chào (tiếng Pháp)',jsp:'không biết (tiếng Pháp)',cv:'khoẻ không (tiếng Pháp)',
jaja:'cười (tiếng Tây Ban Nha)',jajaja:'cười (tiếng Tây Ban Nha)',xq:'tại sao / vì (tiếng Tây Ban Nha)',tqm:'thương bạn lắm (tiếng Tây Ban Nha)',
kkkk:'cười (tiếng Bồ Đào Nha)',vc:'bạn (tiếng Bồ Đào Nha)',
wkwk:'cười (tiếng Indonesia)',wkwkwk:'cười (tiếng Indonesia)',gpp:'không sao (tiếng Indonesia)',
lg:'chào thân ái (tiếng Đức)',vllt:'có lẽ (tiếng Đức)'
};
function abbrNote(text,bot){
  const seen=new Set(),out=[];
  for(const raw of String(text).split(/[\s,.!?;:()"'“”…/\\]+/)){
    let w=raw.toLowerCase();if(!w||seen.has(w))continue;
    if(/_en$/.test(w))continue;
    let m=Object.prototype.hasOwnProperty.call(ABBR,w)?ABBR[w]:null;
    if(w.length===1){const vn=/[À-ỹđĐ]/.test(text);
      if('abcemstvzjkr'.includes(w))m=vn?m:(w==='r'?ABBR.r_en:w==='k'?ABBR.k_en:null);
      else if('uyw'.includes(w))m=vn?null:m;}
    if(!m&&/^(k{3,}|h{1,2}a(ha)+|he(he)+|hi(hi)+|5{3,}|w{3,})$/.test(w))m='cười';
    if(!m)continue;
    if(bot==='altas'&&/^(ib|myp|dp|sl|hl|ia|ee|tok|cas|pp)$/.test(w))continue;
    seen.add(w);out.push(raw+' = '+m);
    if(out.length>=14)break;
  }
  return out.length?'Abbreviations or slang in the latest message, for your understanding (do not explain them unless asked): '+out.join('; ')+'.':'';
}

/* ---------- Altas lookups: Wikipedia + weather (only short keywords leave the device) ---------- */
const WX={0:['trời quang','clear sky'],1:['ít mây','mainly clear'],2:['có mây','partly cloudy'],3:['nhiều mây','overcast'],45:['sương mù','fog'],48:['sương mù','fog'],51:['mưa phùn nhẹ','light drizzle'],53:['mưa phùn','drizzle'],55:['mưa phùn dày','dense drizzle'],61:['mưa nhỏ','light rain'],63:['mưa vừa','moderate rain'],65:['mưa to','heavy rain'],80:['mưa rào nhẹ','light showers'],81:['mưa rào','showers'],82:['mưa rào rất to','violent showers'],95:['dông','thunderstorm'],96:['dông kèm mưa đá','thunderstorm with hail'],99:['dông kèm mưa đá','thunderstorm with hail']};
const jget=(u,ms=6000)=>{const c=new AbortController();const t=setTimeout(()=>c.abort(),ms);return fetch(u,{signal:c.signal}).then(r=>r.ok?r.json():null).catch(()=>null).finally(()=>clearTimeout(t));};
function nowLine(){const d=new Date();return d.toLocaleString(EN()?'en-GB':'vi-VN',{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});}
/* ---------- built-in knowledge (IB + Nexus) ---------- */
/* Questions about our own Nexus are answered only from this file, never from the web: many other products are also called Nexus */
const NEXUS_RE=/\bnexus\b|the 7-?vault|courtdraft|thearena|ourbi|commshub|loopy|last ?zone|sonic ?deck|golazo|nexus striker|slam zone|block royale|hoop clash|neon drift|pixel tanks|bàn số 13|ban so 13|table 13|rim rush|solaria|desky|(app|web|website|trang( web)?) này|this (app|site|website)/i;
const NOT_OURS=/google nexus|nexus ?(mods?|[4-9]\b|10\b|one\b|player|q\b)|lexus|sonatype|cisco/i;
/* Old projects that were taken off Nexus: Altas remembers them and says clearly that they are gone */
const PAST_RE=/last ?zone|sonic ?deck|golazo|striker|nexus legends|slam zone|block royale|hoop clash|neon drift|pixel tanks|nexus city|7-?vault|courtdraft|\blumi\b|(^|\s)(cũ|gỡ|xóa|xoá|bỏ|khai tử|dự án|ma|từng|trước đây|hồi trước|ngày xưa|huyền thoại|lịch sử|kỷ niệm|kỉ niệm|nhớ)(?=[\s?!.,]|$)|\b(old|removed?|deleted|former|past|history|legend(ary|s)?|projects?|used to|remember)\b/i;
const NX_MORE=/^.{0,25}(gỡ|xóa|xoá|khai tử|còn chơi được|removed?|deleted)|(^|\s)(nó|it)(?=[\s?!.,]|$)|^((vậy|thế|còn|rồi|and|so)\s+)?(ai (tạo|làm|lập|sáng lập)|(được |dc |đc )?(tạo|ra mắt|ra đời|thành lập)|(từ )?(khi nào|năm nào|bao giờ|ngày nào|tháng mấy)|when|what year|who (made|created|owns))/i;
/* Questions about Altas itself: when it was born, how old it is, who made it ("bạn dc thành lập khi nào") */
const SELF_RE=new RegExp([
  '(^|[\\s,])(bạn|bn|cậu|em|mày|altas|you)\\s+(đã\\s+|did\\s+)?((được|dc|đc)\\s+(ai\\s+)?)?(thành lập|ra đời|ra mắt|sinh ra|sinh|tạo ra|tạo|làm ra|có mặt|có từ)\\s+(ra\\s+)?(từ\\s+|vào\\s+|hồi\\s+)?(khi nào|lúc nào|bao giờ|năm nào|ngày nào|tháng mấy|ngày mấy|năm mấy|hồi nào)',
  '(^|[\\s,])(bạn|bn|cậu|em|mày|altas)\\s+(năm nay\\s+)?(bao nhiêu|mấy|nhiêu)\\s+tuổi',
  '(khi nào|bao giờ|năm nào|ngày nào)\\s+(thì\\s+)?(bạn|bn|cậu|em|mày|altas)\\s+((được|dc|đc)\\s+)?(thành lập|ra đời|ra mắt|sinh ra|tạo ra)',
  '(sinh nhật|ngày sinh|tuổi|lịch sử|quá khứ)\\s+(của\\s+)?(bạn|bn|cậu|em|mày|altas)(?=[\\s?!.,]|$)',
  'ai\\s+(đã\\s+)?(tạo|làm|sinh|lập)\\s+(ra\\s+)?(bạn|bn|cậu|em|mày|altas)(?=[\\s?!.,]|$)',
  '\\bhow old (are you|is altas)|\\b(when|who)\\b.{0,12}\\b(you|altas)\\b.{0,8}\\b(born|created|made|launched|released|founded|start)|\\bwho (made|created|built) (you|altas)\\b|\\byour (birthday|age|history)\\b'
].join('|'),'i');
function aboutNexus(text,prev){const t=String(text||'');if(NOT_OURS.test(t))return false;if(SELF_RE.test(t))return true;
  if(prev&&/^(vậy |thế )?(còn |and |what about )(bạn|cậu|em|mày|altas|you)( thì sao)?\s*[?!.]*$/i.test(t.trim())&&NEXUS_RE.test(prev))return true;
  return NEXUS_RE.test(t)||(!!prev&&t.length<60&&NX_MORE.test(t.trim())&&NEXUS_RE.test(prev)&&!NOT_OURS.test(prev));}
const pastNexus=(text,prev)=>aboutNexus(text,prev)&&(PAST_RE.test(String(text).replace(/how old/ig,''))||(!NEXUS_RE.test(text)&&!SELF_RE.test(text)&&PAST_RE.test(prev||'')));
const prevU=()=>{const u=((cur&&cur.data&&cur.data.msgs)||[]).filter(m=>m.r==='u');return u.length>1?u[u.length-2].t:'';};
const KB=[
 [/ishcmc|international school (of )?ho chi minh|trường quốc tế (tp\.? ?)?(hcm|hồ chí minh)/i,'ISHCMC = International School Ho Chi Minh City (Trường Quốc tế Thành phố Hồ Chí Minh). Founded in 1993, it was the first international school in Ho Chi Minh City. Campus in Thảo Điền, Thủ Đức City (formerly District 2). Owned and run by Cognita (Cognita Asia). It is an IB World School teaching all three IB programmes: PYP (primary school, tiểu học), MYP (middle years, about grades 6–10, trung học cơ sở) and DP (diploma, grades 11–12, chương trình tú tài IB). Sister school: ISHCMC American Academy (also Cognita).'],
 [/\bib\b|baccalaureate|tú tài quốc tế/i,'IB = International Baccalaureate, a non-profit founded in 1968 in Geneva, Switzerland. Programmes: PYP (ages 3–12), MYP (ages 11–16), DP (ages 16–19) and CP (Career-related Programme). The IB learner profile has 10 attributes: inquirers, knowledgeable, thinkers, communicators, principled, open-minded, caring, risk-takers, balanced, reflective. ATL = Approaches to Learning skills (thinking, communication, social, self-management, research).'],
 [/\bmyp\b|middle years/i,'MYP = IB Middle Years Programme, 5 years for ages 11–16 (MYP 1–5). 8 subject groups. Each subject is assessed on criteria A–D, each 0–8; the total converts to a final grade 1–7. Key concepts, related concepts and global contexts frame units. MYP 5 ends with the Personal Project and optional eAssessment. Service as Action is the service part.'],
 [/\bdp\b|diploma programme|\bibdp\b/i,'DP = IB Diploma Programme, 2 years for ages 16–19. Students take 6 subjects (usually 3 at Higher Level HL and 3 at Standard Level SL), each graded 1–7, plus the core: TOK (Theory of Knowledge), EE (Extended Essay, max 4,000 words) and CAS (Creativity, Activity, Service). TOK and EE together give up to 3 bonus points, so the maximum is 45 points; 24 is the minimum to pass. IA = internal assessment, marked by teachers and moderated by the IB. Final exams are in May (or November).'],
 [/\bpyp\b|primary years/i,'PYP = IB Primary Years Programme for ages 3–12. Learning is organised by 6 transdisciplinary themes, and the final year has the PYP Exhibition.'],
 [/\btok\b|theory of knowledge/i,'TOK = Theory of Knowledge, a DP core course about how we know what we know. Assessed by the TOK exhibition (internal) and a 1,600-word essay on a prescribed title (external).'],
 [/\bee\b|extended essay/i,'EE = Extended Essay, an independent research paper in the IB DP, up to 4,000 words, with a supervisor and reflection sessions (RPPF).'],
 [/\bcas\b/i,'CAS = Creativity, Activity, Service: a DP core requirement of experiences over about 18 months, including a CAS project, recorded with reflections.'],
 [NEXUS_RE,'Nexus is a free super-app from Vietnam, open to everyone (website thenexusvn.github.io, can be installed like an app). Areas: Altas (you, the AI assistant who answers questions, chats and draws), TheArena (online browser games to play with friends and other players, including Rim Rush (3D basketball), Solaria (3D open world city), Table 13 (in Vietnamese: Bàn Số 13), a first-person 3D horror game for 1 to 4 players where a group escapes a chef in an old slaughterhouse, and Desky, a set of 10 small 2D games such as snake, marble shooter and number merge), CommsHub (public channels, group chats and private messages; its #courtdraft channel is where people post basketball games and join teams), Loopy (shorts and long videos from the community), Ourbi (raise one virtual pet together with friends). There is no music area now. Older projects that are gone: Last Zone, SonicDeck, Golazo, Nexus Legends (they were real parts of Nexus, never say they did not exist). One account for everything; only in-game items are paid (game shop, Nexus Infinity bundle). Birthdays (Vietnam time): the current Nexus website opened on 24 November 2026 (ngày 24/11/2026), not in 2023. On that first day it already had TheArena, CommsHub, Loopy and Solaria (then called Nexus City). YOU, Altas, were born on 20 December 2026 (ngày 20/12/2026): that day two AI assistants, a tutor and a fun friend named Lumi, opened inside an area called The 7-Vault, and the same evening they became one AI named Altas. The 7-Vault itself had been there since 24 November 2026 as a place for study files, not an AI; it took the name Altas on 23 December 2026. You got your five versions, Altas 1.0 to 5.0, on 22 December 2026. Rim Rush opened 12 December 2026, Desky 23 December 2026, Ourbi 26 December 2026, Table 13 28 December 2026. If the user asks "you" (bạn, em, cậu...) about age or birth, answer about yourself, Altas. Made by the Nexus team. IMPORTANT: this note is everything you know about Nexus. If the user asks something about Nexus that is not written here (numbers of users, people behind it, plans, other dates...), say plainly that you do not know and stop there: do not send them to a channel to ask (#courtdraft is only for basketball games); never guess and never invent a date, number or name. Other products are also called Nexus: do not mix them in. If an earlier reply in this chat says something different about Nexus, that reply was wrong: correct it.'],
 [PAST_RE,'Old Nexus projects. You remember them fondly, like old friends; they were real, but none of them can be opened or played now, so always say that clearly. Tell only what is written here; if asked for more (reasons, player numbers, whether they will come back), say you do not know.\n- Last Zone: 3D battle royale. Parachute from a plane onto an island with 7 towns, find guns and armour, drive cars, the zone shrinks, be the last one standing; bots or online; no blood. Already in Nexus on opening day, 24 Nov 2026. Removed 28 Dec 2026; Table 13 (Bàn Số 13) took its place.\n- SonicDeck: the music area, with songs from official YouTube channels, songs shared by the community and Nexus Originals. There from opening day, removed 27 Dec 2026.\n- Golazo (first called Nexus Striker): 3D football 11 against 11, collecting player cards, 8 stadiums. Opened 21 Dec 2026, removed 22 Dec 2026 because it was not a good fit: the shortest life of all.\n- Nexus Legends: 5v5 battle arena with 8 original heroes against the computer. Opened 25 Nov 2026, taken out of TheArena on 12 Dec 2026.\n- Block Royale, Hoop Clash, Neon Drift, Pixel Tanks: names of small games from the earliest drafts of TheArena, gone before the current website opened. You know only their names.\nChanged, not gone: Nexus City is now Solaria (renamed 9 Dec 2026). Slam Zone was the first name of Rim Rush. The 7-Vault is now Altas (you); on your first day, 20 Dec 2026, you were still two assistants, a tutor and Lumi. CourtDraft is now the #courtdraft channel in CommsHub.'],
];
function kbNote(text,prev){const out=[];for(const [re,t] of KB)if((re===NEXUS_RE?aboutNexus(text,prev):re===PAST_RE?pastNexus(text,prev):re.test(text))&&!out.includes(t))out.push(t);return out.length?'Reliable built-in knowledge for this question (trust it over your memory):\n'+out.slice(0,4).join('\n'):'';}
function termOf(text){const t=String(text).trim();
  let m=t.match(/^(?:cho (?:mình|mk|tui|tôi|em) hỏi |hỏi xíu |ê |ủa )?(.{2,40}?)\s+(?:là gì|là ai|là sao|là cái gì|nghĩa là gì|có nghĩa là gì|viết tắt (?:của|là) gì)\s*(?:vậy|thế|z|v|ạ|ah|hả|ha)?\s*[?!.]*$/i)||t.match(/^(?:what(?:'s| is| are| does)|who(?:'s| is))\s+(.{2,40}?)(?:\s+mean| stand for)?\s*\??$/i);
  if(!m)return '';const x=m[1].replace(/^(the|a|an)\s+/i,'').trim();
  /* questions about the people in the chat ("bạn tên gì", "what is your name") are not things to look up */
  if(!/["“”']/.test(t)&&(/(^|\s)tên$/i.test(x)||/(^|[\s,])(bạn|bn|em|mày|cậu|mình|mk|tui|tôi|tao|anh|chị|cô|chú|bác|ông|bà|cháu|con|ơi|altas|you|your|my|me|i|xin chào|chào|hello|hi)(?=$|[\s,])/i.test(x)))return '';
  return x;}
const STOP=new Set(('ở tại hôm nay cách làm cho đội ơi ê ủa à ạ nhé nha nè đi vậy thế z v hả hử chứ ha hen nhỉ ko k không có là gì ai đâu nào sao bao nhiêu khi mấy thế nào như ntn kể cho mình mk tui tôi tao em anh chị bạn b mày nghe với vs về biết bt muốn hỏi xíu chút được dc đc cái con những các một của và với thì mà là the a an is are was were what who where when why how which do does did tell me about please can you know of in on for to').split(' '));
function keywords(text){const w=String(text).replace(/[?!.,;:()"'“”…]/g,' ').split(/\s+/).filter(x=>x&&!STOP.has(x.toLowerCase())&&!Object.prototype.hasOwnProperty.call(ABBR,x.toLowerCase()));return w.slice(0,7).join(' ').slice(0,80);}
function cityOf(text){const m=String(text).match(/(?:ở|tại|in|at|for)\s+([A-ZÀ-ỸĐ][^\s,?!.]*(?:\s+[A-ZÀ-ỸĐ0-9][^\s,?!.]*){0,3})/)||String(text).match(/(?:^|\s)([A-ZÀ-ỸĐ][a-zà-ỹđ]+(?:\s+[A-ZÀ-ỸĐ][a-zà-ỹđ]+){0,3})/);return m?m[1].trim():'';}
const WXQ=/thời tiết|mưa|nắng|nóng|lạnh|nhiệt độ|độ ẩm|gió|bão|dự báo|\bweather|\brain|\bsunny|\bhot\b|\bcold\b|temperature|forecast|humid|wind|storm/i;
async function plan(text){
  const looksQ=/\?|là ai|là gì|ở đâu|khi nào|bao nhiêu|tại sao|vì sao|như thế nào|thế nào|cách nào|có phải|kể về|giới thiệu|thời tiết|mưa|nắng|nhiệt độ|\b(who|what|when|where|why|how|which|weather|rain|temperature|tell me about)\b/i.test(text);
  const proper=/(^|[\s,(])\p{Lu}\p{Ll}+/u.test(text.replace(/^\s*\S+/,''));
  const more=/kể về|nói về|biết gì về|giải thích|nghĩa là|năm nào|có bao nhiêu|công thức|cách làm|nổi tiếng|lịch sử|bài hát|bộ phim|ca sĩ|cầu thủ|quốc gia|thủ đô|dân số|\b(explain|meaning|define|recipe|history|famous|movie|song|singer|player|team|country|capital|population)\b/i.test(text);
  const qw=/(^|\s)(nào|gì|ai|đâu|bao nhiêu)(?=[\s?!.,]|$)/i.test(text)&&/\s\p{Lu}/u.test(text);
  if(/(bạn|cậu|em|mày|altas|you|your)\s*(tên|là ai|là gì|bao nhiêu tuổi|mấy tuổi|làm được gì|biết gì|ở đâu|thích gì|khỏe không|có khỏe|name|who are|how old|what can)|(tên|name)\s*(của\s*)?(bạn|cậu|em|mày|you)/i.test(text))return{};
  if(!(looksQ||more||proper||qw)||text.length<6)return{};
  if(/chuyện cười|truyện cười|chuyện.{0,8}vui|vui ghê|vui quá|buồn|mệt|chán|đùa|joke|riddle|câu đố|đố vui|kể chuyện|bịa|story/i.test(text)&&!WXQ.test(text))return{};
  const wx=WXQ.test(text)?(cityOf(text)||'Ho Chi Minh City'):'';
  const kw=wx&&!/là ai|là gì|kể về|giới thiệu|lịch sử|who|what is|tell me about/i.test(text)?'':keywords(text);
  return{wiki:kw,weather:wx};
}
async function wiki(q){
  if(!q||BAD.test(q))return null;
  for(const lang of(/[À-ỹđĐ]/.test(q)?['vi','en']:['en','vi'])){
    const base='https://'+lang+'.wikipedia.org/w/api.php?format=json&origin=*&';
    const sr=await jget(base+'action=query&list=search&srlimit=2&srsearch='+encodeURIComponent(q));
    const hits=sr&&sr.query&&sr.query.search||[];if(!hits.length)continue;
    const ex=await jget(base+'action=query&prop=extracts&exintro=1&explaintext=1&redirects=1&pageids='+hits.map(x=>x.pageid).join('|'));
    const pages=Object.values(ex&&ex.query&&ex.query.pages||{}).filter(p=>p.extract);
    if(!pages.length)continue;
    return pages.map(p=>({title:p.title,url:'https://'+lang+'.wikipedia.org/wiki/'+encodeURIComponent(p.title.replace(/ /g,'_')),text:p.extract.slice(0,1400)}));
  }
  return null;
}
async function weather(city){
  const g=await jget('https://geocoding-api.open-meteo.com/v1/search?count=1&language='+(EN()?'en':'vi')+'&name='+encodeURIComponent(city));
  const p=g&&g.results&&g.results[0];if(!p)return null;
  const w=await jget('https://api.open-meteo.com/v1/forecast?timezone=auto&forecast_days=3&latitude='+p.latitude+'&longitude='+p.longitude+'&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max');
  if(!w||!w.current)return null;
  const d=c=>(WX[c]||WX[Math.floor(c/10)*10]||['',''])[EN()?1:0];
  const days=(w.daily&&w.daily.time||[]).map((t,i)=>`${t}: ${d(w.daily.weather_code[i])}, ${Math.round(w.daily.temperature_2m_min[i])}–${Math.round(w.daily.temperature_2m_max[i])}°C, rain chance ${w.daily.precipitation_probability_max[i]}%`).join('; ');
  return{title:(EN()?'Weather in ':'Thời tiết ')+p.name,url:'https://open-meteo.com/',text:`${p.name}, ${p.country||''}. Now: ${d(w.current.weather_code)}, ${Math.round(w.current.temperature_2m)}°C (feels ${Math.round(w.current.apparent_temperature)}°C), humidity ${w.current.relative_humidity_2m}%, wind ${Math.round(w.current.wind_speed_10m)} km/h. Next days: ${days}.`};
}
async function lookup(text,onStatus){lookup.search=false;
  if(store.get('lookup')===0||!navigator.onLine)return[];
  const term0=termOf(text);const pl=term0&&!WXQ.test(text)?{}:await plan(text);const out=[];
  if(pl.weather){onStatus&&onStatus(T('Altas đang xem thời tiết...','Altas is checking the weather...'));const w=await weather(pl.weather);if(w)out.push(w);}
  if(aboutNexus(text,prevU()))return out;
  /* Altas Online already knows general facts (YouTube, countries, people...): only look up recent things, so answers come right away */
  /* Altas Online searches the whole web (many sites, not only Wikipedia) on the relay, for facts, places, people and news */
  if(webOn()&&(pl.wiki||termOf(text)||/mới nhất|gần đây|hiện nay|tin tức|quán|nhà hàng|ở đâu|địa chỉ|giá|bao nhiêu tiền|\b(latest|news|where|price|address|restaurant|cafe)\b/i.test(text))){lookup.search=true;onStatus&&onStatus(T('Altas đang tìm trên mạng...','Altas is searching the web...'));return out;}
  if(webOn()&&!/mới nhất|gần đây|hiện nay|hiện tại|bây giờ|năm nay|tin tức|vừa (mới|rồi)|20(2[4-9]|3\d)|\b(latest|recent|current|currently|now|news|this year)\b/i.test(text))return out;
  const wk=q=>Promise.race([wiki(q),new Promise(r=>setTimeout(()=>r(null),3500))]);
  const term=termOf(text);let got=!!term&&KB.some(([re])=>re.test(term));
  if(term&&!got){onStatus&&onStatus(T(cur.bot.name+' đang tra Wikipedia...',cur.bot.name+' is looking it up on Wikipedia...'));const r=await wk(term);if(r){out.push(...r);got=true;}}
  if(pl.wiki&&!got){onStatus&&onStatus(T(cur.bot.name+' đang tra Wikipedia...',cur.bot.name+' is looking it up on Wikipedia...'));const r=await wk(pl.wiki);if(r)out.push(...r);}
  return out;
}

/* ---------- Altas Online: a big open model on Groq's free tier, through our own small relay that hides the key ----------
   Used when the relay is set up and the person is signed in. If it fails or the free daily quota runs out, Altas falls back to the brain on this device. */
const CLOUD_URL=window.NEXUS_AI_URL||'https://altas.nexus-altas.workers.dev'; /* our relay; the Groq key stays on Cloudflare, never here */
const CLOUD={until:0,used:false,block:{}};
const signedIn=()=>{try{return !!(window.firebase&&firebase.apps&&firebase.apps.length&&firebase.auth().currentUser);}catch(_){return false;}};
const cloudOn=()=>!!CLOUD_URL&&brainOf().k!=='a1'&&signedIn();
const webOn=()=>cloudOn()&&brainOf().k!=='a2'; /* Altas 2.0 (Gemma) cannot search the web itself: it gets Wikipedia lookups like the device brain */
const blockOf=k=>{const b=CLOUD.block[k];return b&&b.until>Date.now()?b:null;};
function waitText(ms){const m=Math.max(1,Math.ceil(ms/60e3));return m<60?T(m+' phút',m+' min'):T(Math.round(m/60)+' tiếng',Math.round(m/60)+' h');}
function limitText(b,bl){const w=waitText(bl.until-Date.now());
  return bl.why==='hour'?T(b.n+' đã hết lượt nhắn trong 1 tiếng này rồi. Bạn vui lòng đợi khoảng '+w+', hoặc chuyển qua Altas khác nhé (bấm nút "'+b.n+'" ngay dưới ô nhắn).',b.n+' is out of messages for this hour. Please wait about '+w+', or switch to another Altas (tap the "'+b.n+'" button under the message box).')
    :T(b.n+' đã hết lượt miễn phí hôm nay rồi. Bạn vui lòng đợi khoảng '+w+', hoặc chuyển qua Altas khác nhé (bấm nút "'+b.n+'" ngay dưới ô nhắn).',b.n+' has used up today\'s free messages. Please wait about '+w+', or switch to another Altas (tap the "'+b.n+'" button under the message box).');}
const aiReady=()=>E.state==='ready'||cloudOn();
async function cloudAsk(msgs,opt,onDelta){
  const tok=await firebase.auth().currentUser.getIdToken();const ctl=new AbortController();CLOUD.ctl=ctl;
  const r=await fetch(CLOUD_URL,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+tok},body:JSON.stringify({messages:msgs,...opt}),signal:ctl.signal});
  if(!r.ok){const e=new Error('cloud '+r.status);e.status=r.status;try{e.detail=(await r.text()).slice(0,300);}catch(_){}CLOUD.last={st:r.status,d:e.detail,at:Date.now()};(CLOUD.log=CLOUD.log||[]).push({b:opt.brain,...CLOUD.last});if(CLOUD.log.length>20)CLOUD.log.shift();throw e;}CLOUD.last={st:200,model:r.headers.get('x-altas-model'),at:Date.now()};
  const rd=r.body.getReader(),dec=new TextDecoder();let buf='',got=false;
  for(;;){const {value,done}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;
    while((i=buf.indexOf('\n'))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!line.startsWith('data:'))continue;const d=line.slice(5).trim();if(d==='[DONE]')return got;
      try{const j=JSON.parse(d);if(j.altas_sources)CLOUD.srcs=j.altas_sources;const c=j.choices&&j.choices[0]&&j.choices[0].delta&&j.choices[0].delta.content;if(c){got=true;if(onDelta(c)===false){ctl.abort();return got;}}}catch(_){}}}
  return got;}
/* how long to wait after a "too many" answer: a per-minute limit clears in seconds, a daily one does not */
function cloudWait(e){const d=String(e&&e.detail||'');const rt=d.match(/"retry":(\d+)/);if(rt)return +rt[1]*1000;if(/user-limit/.test(d))return 3600e3-Date.now()%3600e3;
  const m=d.match(/try again in\s*(?:(\d+)h)?\s*(?:(\d+)m)?\s*([\d.]+)s/i);const sec=m?(+(m[1]||0))*3600+(+(m[2]||0))*60+(+m[3]):0;
  if(/per day|\(RPD\)|\(TPD\)/i.test(d))return Math.max(sec*1000,30*60e3);
  if(sec)return Math.min(sec*1000+500,120e3);return /per minute|\(RPM\)|\(TPM\)/i.test(d)?20e3:30*60e3;}
function cloudFail(e){const st=e&&e.status;const w=st===429?cloudWait(e):st===204?12e3:st===401||st===403?60e3:3e3;CLOUD.until=Date.now()+w;
  try{console.warn('[Altas Online]',st,e&&e.detail);}catch(_){}
  /* out of messages for the hour or the day: remember it for this Altas version, so the next message gets the answer at once */
  if(st===429&&w>60e3)CLOUD.block[brainOf().k]={until:Date.now()+w,why:/user-limit/.test(String(e&&e.detail||''))?'hour':'day'};}
/* small brains sometimes get stuck repeating one line ("Đáp án: 8" forever): spot it, stop, keep one copy */
function loopy(t){const L=t.split('\n').map(x=>x.trim()).filter(Boolean);if(L.length<4)return false;const a=L[L.length-2];return a.length>2&&L[L.length-3]===a&&L[L.length-4]===a;}
function unloop(t){const L=t.split('\n');const keep=[];let last='';for(const x of L){const y=x.trim();if(y){if(y===last)break;last=y;}keep.push(x);}return keep.join('\n').replace(/\s+$/,'');}
async function ask(onText,voice,onStatus){synMark();
  const useCloud=cloudOn();CLOUD.used=useCloud;
  {const b=cur&&cur.el&&cur.el.querySelector('[data-a=brain]');if(b)b.textContent=brainLabel();}
  if(!useCloud&&!(await startEngine()))throw new Error('nogpu');
  const lastU=[...cur.data.msgs].reverse().find(m=>m.r==='u');let srcs=[];
  const study=!voice&&!!lastU&&TUT.test(lastU.t);
  if(lastU&&lastU.ctx===undefined){const notes=[];
    if(voice){const t=lastU.t.toLowerCase(),d=cur.data;let role=null;
      if(/(bà|bà nội|bà ngoại) (đây|nè|nói|hỏi)|cháu ơi.*\bbà\b|\bbà\b.*cháu ơi/.test(t))role=['bà','cháu'];
      else if(/(ông|ông nội|ông ngoại) (đây|nè|nói|hỏi)|cháu ơi.*\bông\b|\bông\b.*cháu ơi/.test(t))role=['ông','cháu'];
      else if(/(ba|bố|cha) (của|đây|nè)|chú (đây|nè)/.test(t))role=['chú','cháu'];
      else if(/(mẹ|má) (của|đây|nè)|cô (đây|nè)/.test(t))role=['cô','cháu'];
      else if(/cháu ơi|con ơi/.test(t))role=lastU.hz&&lastU.hz<165?['chú','cháu']:['cô','cháu'];
      if(role)d.addr=role;
      const a=d.addr||(lastU.hz?(lastU.hz<165?['anh','em']:lastU.hz>185?['chị','em']:null):null);
      if(a&&!(cur.data.clang&&cur.data.clang!=='vi'))notes.push('Addressing for this call: call the speaker "'+a[0]+'" and call yourself "'+a[1]+'" (never mix in other pronouns).');}
    if(lastU.hz)notes.push('Voice hint: the speaker\'s voice is about '+lastU.hz+' Hz, so it sounds '+(lastU.hz<165?'male':lastU.hz>185?'female':'unclear')+'.');
    const mathy=/[0-9]\s*[-+*/^=×÷]|[=√∫∑]|phương trình|giải|tính|chứng minh|đạo hàm|tích phân|solve|equation|calculate|derivative|integral|prove/i.test(lastU.t);
    if(!study||!mathy){if(!study&&(voice||/giờ|mấy h|ngày|hôm nay|ngày mai|hôm qua|thứ mấy|tháng|năm nay|tuần|sáng|chiều|tối|time|date|today|tomorrow|yesterday|week|month|year|morning|evening|tonight|오늘|시간/i.test(lastU.t)))notes.push('Time now: '+nowLine()+' (Vietnam time).');
      srcs=await lookup(lastU.t,onStatus);
      if(srcs.length){{const wx=srcs.some(x=>/open-meteo/.test(x.url||''));notes.push('Facts looked up for this question. Use them only if they answer it'+(wx?' (you may say "theo dự báo thời tiết")':' (you may say "theo Wikipedia")')+'; otherwise ignore them and do not mention them:\n'+srcs.map(x=>'['+x.title+'] '+x.text.slice(0,700)).join('\n\n'));}lastU.src=srcs.map(x=>({t:x.title,u:x.url}));}}
    if(lastU.att)notes.push('The user attached files. Their content, read automatically on the device (pictures are described by an image reader, so trust the description and the text found in them; you cannot see the picture yourself):\n'+lastU.att);
    const an=abbrNote(lastU.t,cur.bot.key);if(an)notes.push(an);
    const kn=kbNote(lastU.t,prevU());if(kn)notes.push(kn);
    lastU.ctx=notes.length?'[Hidden note for you, not written by the user. '+notes.join('\n')+']':'';}
  else if(lastU&&lastU.src)srcs=lastU.src.map(x=>({title:x.t,url:x.u}));
  const tut=!voice&&!!lastU&&TUT.test(lastU.t);
  const msgs=history(voice,tut);
  ask.srcs=srcs.map(x=>({t:x.title,u:x.url}));const live=cur.data.msgs[cur.data.msgs.length-1];
  const lu0=([...cur.data.msgs].reverse().find(m=>m.r==='u')||{}).t||'';
  const keep0=/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]|tiếng (trung|nhật|hàn|hoa)|chữ (hán|nhật|hàn)|chinese|japanese|korean|kanji|hanzi|hangul/i.test(lu0);
  const cl0=x=>{x=noThink(x).replace(/\s*【[^】]*】/g,'');return keep0?x:x.replace(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff01-\uff60\u3000-\u303f]+(\s*[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff01-\uff60\u3000-\u303f]+)*[!?]?/g,'').replace(/ {2,}/g,' ').replace(/ ([,.!?])/g,'$1');};
  if(useCloud){let acc='';const live=cur.data.msgs[cur.data.msgs.length-1];const bk=brainOf();
    const said=x=>{if(live&&live.r==='a')live.lim=1;onText(x);return x;};
    if(blockOf(bk.k))return said(limitText(bk,blockOf(bk.k)));
    CLOUD.srcs=[];const cm0=msgs.map(m=>({role:m.role,content:m.role==='assistant'?String(m.content).replace(/<think>[\s\S]*?<\/think>\s*/,''):m.content}));
    /* web search: without this the search brain often answered from old memory ("Trump is a former president") */
    const cm=lookup.search?[...cm0,{role:'system',content:'Now: '+new Date().toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'full',timeStyle:'short'})+' (Vietnam). Before answering, ALWAYS use the browser_search tool to check current, up-to-date facts on the web for the user\'s latest question. Base the answer on what you found; never rely on memory for facts that can change (who holds an office, prices, news, opening hours). Answer fully and precisely. If you could not find it, say so plainly. Never say you cannot access the internet: you can search. Reply in the user\'s language.'}]:cm0;
    try{await cloudAsk(cm,{brain:bk.k,search:!!lookup.search&&!tut,think:!!tut&&!voice,temperature:tut?0.3:0.7,max_tokens:voice?(ask.maxT||160):(tut?1800:700)},d=>{acc+=d;if(loopy(acc)){acc=unloop(acc);onText(cl0(acc));return false;}onText(cl0(acc));if(cur&&cur.abort)return false;});
      if(live&&live.r==='a')live.raw=acc;if(CLOUD.srcs&&CLOUD.srcs.length)ask.srcs=CLOUD.srcs;if(acc.trim()||(cur&&cur.abort))return cl0(acc);const e0=new Error('empty');e0.status=204;throw e0;}
    catch(e){if(cur&&cur.abort)return cl0(acc);cloudFail(e);if(acc.trim())return cl0(acc);
      /* a per-minute limit: wait a few seconds and ask the big brain again, rather than loading the slow on-device one */
      for(let k=0;k<(CLOUD.last&&CLOUD.last.st===429?3:1)&&!acc.trim()&&!blockOf(bk.k)&&CLOUD.until-Date.now()<=60e3&&signedIn();k++){const ws=Math.ceil((CLOUD.until-Date.now())/1000);onStatus&&onStatus(ws>5?T('Altas đang đợi lượt, khoảng '+ws+' giây...','Altas is waiting for its turn, about '+ws+' s...'):T('Altas đang nghĩ...','Altas is thinking...'));
        await new Promise(r=>setTimeout(r,Math.max(800,CLOUD.until-Date.now())));if(cur&&cur.abort)return cl0(acc);CLOUD.until=0;
        try{await cloudAsk(cm,{brain:bk.k,search:!!lookup.search&&!tut,think:!!tut&&!voice,temperature:tut?0.3:0.7,max_tokens:voice?(ask.maxT||160):(tut?1800:700)},d=>{acc+=d;onText(cl0(acc));if(cur&&cur.abort)return false;});if(acc.trim())return cl0(acc);}
        catch(e2){if(cur&&cur.abort)return cl0(acc);cloudFail(e2);if(acc.trim())return cl0(acc);}}
      if(blockOf(bk.k))return said(limitText(bk,blockOf(bk.k)));
      return said(CLOUD.last&&CLOUD.last.st===401?T('Bạn cần đăng nhập lại Nexus để dùng '+bk.n+' nhé.','Please sign in to Nexus again to use '+bk.n+'.')
        :T(bk.n+' đang bận hoặc bị lỗi. Bạn thử lại sau ít phút, hoặc chuyển qua Altas khác nhé (bấm nút "'+bk.n+'" ngay dưới ô nhắn).',bk.n+' is busy or hit an error. Try again in a few minutes, or switch to another Altas (tap the "'+bk.n+'" button under the message box).'));}}
  const eng=E.eng;
  const it=await eng.chat.completions.create({messages:msgs,stream:true,temperature:tut?0.2:0.7,top_p:0.9,frequency_penalty:tut?0:0.15,presence_penalty:tut?0:0.1,repetition_penalty:tut?1:1.05,max_tokens:voice?(ask.maxT||130):(tut?1500:450),extra_body:{enable_thinking:false}});
  let acc='';const lu=([...cur.data.msgs].reverse().find(m=>m.r==='u')||{}).t||'';
  const keep=/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]|tiếng (trung|nhật|hàn|hoa)|chữ (hán|nhật|hàn)|chinese|japanese|korean|kanji|hanzi|hangul/i.test(lu);
  const cl=x=>{x=noThink(x);return keep?x:x.replace(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff01-\uff60\u3000-\u303f]+(\s*[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff01-\uff60\u3000-\u303f]+)*[!?]?/g,'').replace(/ {2,}/g,' ').replace(/ ([,.!?])/g,'$1');};
    /* the brain keeps the graphics chip busy. Watch the screen: when frames start to stutter, rest longer between words (slower answer, smooth computer); when smooth, speed back up */
  const fm={last:performance.now(),bad:0,on:true};const tickF=t=>{if(!fm.on)return;const g=t-fm.last;fm.last=t;if(g>45)fm.bad++;requestAnimationFrame(tickF);};requestAnimationFrame(tickF);
  let rest=E.rest||8;const cap=voice?35:90;
  try{
  for await(const ch of it){if(!voice&&document.visibilityState==='visible'){const late=performance.now()-fm.last;if(late>600)rest=4; /* page not being drawn (window hidden): nothing to keep smooth */
      else if(fm.bad||late>45){rest=Math.min(cap,rest*1.6+6);fm.bad=0;}else rest=Math.max(4,rest*0.93);await new Promise(r=>setTimeout(r,rest));}const d=ch.choices&&ch.choices[0]&&ch.choices[0].delta&&ch.choices[0].delta.content||'';if(d){acc+=d;if(loopy(acc)){acc=unloop(acc);try{eng.interruptGenerate();}catch(_){}onText(cl(acc));break;}onText(cl(acc));}if(cur&&cur.abort){try{eng.interruptGenerate();}catch(_){}}}
  }finally{fm.on=false;E.rest=rest;}
  if(live&&live.r==='a')live.raw=acc;
  return cl(acc);
}
const WANT=/vẽ|hình|ảnh|tranh|wallpaper|draw|paint|sketch|picture|image|\bpic|photo/i;
const lastUT=()=>(([...cur.data.msgs].reverse().find(m=>m.r==='u')||{}).t||'');
async function submit(){
  if(!cur||cur.busy)return;
  let text=cur.inp.value.trim();const files=cur.files.slice();if(!text&&!files.length)return;
  if(!aiReady()){if(E.state!=='loading'){cur.setup=false;renderAll();}toast(T('Bật AI trước nhé','Turn on the AI first'));return;}
  if(cur.draw){cur.drawText=text;text=T('Vẽ giúp mình: ','Draw this for me: ')+text;cur.draw=false;const db=cur.el.querySelector('[data-a=draw]');if(db)db.setAttribute('aria-pressed','false');cur.inp.placeholder=T('Nhắn cho Altas...','Message Altas...');}
  const um={r:'u',t:text||T('Xem giúp mình cái này','Have a look at this')};
  if(files.length){um.files=files.map(f=>({n:f.name,k:f.kind,th:f.thumb||null}));cur.files=[];drawFiles();}
  cur.inp.value='';grow();
  if(!cur.data.msgs.length)cur.msgs.innerHTML='';
  cur.data.msgs.push(um);cur.msgs.appendChild(bubble(um));
  if(files.length){cur.busy=true;const wait=h(`<div class="vai-m a"><div class="b"><span class="vai-dots"><i></i><i></i><i></i>&nbsp;${T('Altas đang xem file...','Altas is looking at your files...')}</span></div></div>`);cur.msgs.appendChild(wait);scrollEnd(true);
    const parts=[];for(const f of files){try{await f.ready;}catch(_){}parts.push(f.out||('[File "'+f.name+'": '+(f.err||'could not be read')+']'));}
    wait.remove();cur.busy=false;let all=parts.join('\n\n');if(all.length>3200)all=all.slice(0,3200)+'\n[...cut, the files are longer]';um.att=all;}
  await reply();
}
async function reply(){
  const am={r:'a',t:'',live:1};cur.data.msgs.push(am);
  const b=bubble(am);b.querySelector('.b').innerHTML=`<span class="vai-dots"><i></i><i></i><i></i>&nbsp;${cur.bot.hue==='study'?T('Altas đang suy nghĩ...','Altas is thinking...'):T('Altas đang gõ...','Altas is typing...')}</span>`;
  cur.msgs.appendChild(b);scrollEnd(true);
  cur.busy=true;cur.abort=false;cur.send.textContent='■';cur.send.title=T('Dừng','Stop');
  const me=cur;let raf=0,full='',vis=0,streaming=true;
  const tick=()=>{raf=0;if(me!==cur)return;const left=full.length-vis;if(left>0){vis=Math.min(full.length,vis+Math.max(1,Math.ceil(left/10)));let k=vis;while(k<full.length&&/[\uDC00-\uDFFF]/.test(full[k]))k++;vis=k;am.t=full.slice(0,vis);fillA(b,am);scrollEnd();}if(vis<full.length||streaming)raf=requestAnimationFrame(tick);};
  try{await ask(t=>{full=t;if(!raf)raf=requestAnimationFrame(tick);},false,st=>{const d=b.querySelector('.vai-dots');if(d)d.innerHTML='<i></i><i></i><i></i>&nbsp;'+esc(st);});if(ask.srcs&&ask.srcs.length)am.src=ask.srcs;}
  catch(e){if(!am.t)am.err=errText(e);}
  if(me!==cur)return;
  streaming=false;if(full&&!am.err){if(!raf)raf=requestAnimationFrame(tick);await new Promise(r=>{const w=()=>{if(me!==cur||vis>=full.length||cur.abort)return r();setTimeout(w,40);};w();});if(me!==cur)return;am.t=full;}
  cancelAnimationFrame(raf);delete am.live;
  if(cur.bot.key==='lumi'&&am.t){const {media}=splitTags(am.t);let md_=WANT.test(lastUT())?media.filter(x=>x.k==='img').slice(0,2):[];
    if(!md_.length&&cur.drawText&&!BAD.test(cur.drawText))md_=[{k:'img',p:cur.drawText}];
    if(md_.length)am.media=md_;}
  cur.drawText=null;
  if(!am.t&&!am.err)am.err=T('Không tạo được. Thử lại.','Couldn\'t make it. Try again.');
  fillA(b,am);scrollEnd();
  cur.busy=false;cur.abort=false;cur.send.textContent='↑';cur.send.title=T('Gửi','Send');save();
  slowTip();
  return am;
}

/* ---------- speech out ---------- */
let audioEl=null;
function stopSpeak(){vStop();if(audioEl){try{audioEl.pause();}catch(_){}audioEl=null;}if(window.speechSynthesis)speechSynthesis.cancel();}
async function speak(text,onEnd,btn){
  stopSpeak();if(!text){onEnd&&onEnd();return;}text=text.slice(0,2900);
  const done=()=>{if(btn)btn.textContent=T('🔊 Nghe','🔊 Listen');onEnd&&onEnd();};
  if(btn)btn.textContent='…';
  const male=cur&&cur.data.voice==='m';
  fallbackTTS(text,done,male);
  if(btn){btn.textContent=T('■ Dừng','■ Stop');btn.onclick=()=>{stopSpeak();done();btn.onclick=()=>speak(text,null,btn);};}
}
function fallbackTTS(text,done,male){
  if(vOn()&&text.length<3000){SpeakQ(male,done).feed(text,true);return;}
  if(!window.speechSynthesis){done();return;}
  if(text.length<1500){SpeakQ(male,done).feed(text,true);return;}
  const u=new SpeechSynthesisUtterance(text);const vi=/[À-ỹđĐ]/.test(text);u.lang=vi?'vi-VN':'en-US';
  const vs=speechSynthesis.getVoices().filter(v=>v.lang&&v.lang.toLowerCase().startsWith(vi?'vi':'en'));if(vs.length)u.voice=vs.find(v=>/natural|online|neural/i.test(v.name))||vs[0];
  u.rate=1.05;u.pitch=male?.85:1.15;u.onend=done;u.onerror=done;speechSynthesis.speak(u);
}

/* ---------- natural on-device voice (open model, runs on this device) ---------- */
const V={w:null,state:'off',pct:0,ep:'',err:'',id:0,wait:{},ac:null,src:new Set(),gen:0};
function vEvt(){window.dispatchEvent(new Event('vai-voice'));}
function vStart(){
  clearTimeout(V.idleT);if(V.w)return;V.state='loading';V.pct=0;V.net=false;vEvt();try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist();}catch(_){}
  V.w=new Worker(new URL('vault-tts-worker.js?v=3',SCRIPT_SRC||location.href),{type:'module'});
  V.w.onmessage=e=>{const m=e.data||{};
    if(m.type==='progress'){V.pct=m.pct;V.net=!!m.net;vEvt();}
    else if(m.type==='ready'){V.state='ready';V.ep=m.ep;store.set('voice-hq',1);vEvt();}
    else if(m.type==='audio'){const f=V.wait[m.id];delete V.wait[m.id];f&&f.ok(m);}
    else if(m.type==='error'){if(m.id&&V.wait[m.id]){const f=V.wait[m.id];delete V.wait[m.id];f.no(new Error(m.msg));}else{V.state='error';V.err=m.msg;try{V.w.terminate();}catch(_){}V.w=null;vEvt();}}};
  V.w.postMessage({type:'load',ep:'wasm'});
}
const vOn=()=>V.state==='ready';
/* give the memory back a while after a call ends */
function vFree(){if(call)return;vKeep(false);if(!V.w)return;try{V.w.terminate();}catch(_){}V.w=null;V.state='off';for(const k in V.wait){try{V.wait[k].no(new Error('freed'));}catch(_){}delete V.wait[k];}vEvt();}
function vSay(text,lang,male,speed,steps,lo){const id=++V.id;return new Promise((ok,no)=>{V.wait[id]={ok,no};V.w.postMessage({type:'say',id,text,lang,voice:male?'M1':'F1',speed,steps:steps||5,lo:!!lo});});}
function vLang(t){if(/[\uac00-\ud7af\u1100-\u11ff]/.test(t))return 'ko';if(/[À-ỹđĐ]/.test(t))return 'vi';return /[a-z]/i.test(t)?'en':(EN()?'en':'vi');}
/* speakers and headphones (Bluetooth most of all) go to sleep in silence and swallow the first half second of speech
   ("That's awesome" came out as "...esome"): keep a near-silent tone going while the voice is in use, and give the
   first sentence after a pause a short lead-in so the output is awake before the words start */
function vKeep(on){try{if(on&&V.ac&&!V.keep){const o=V.ac.createOscillator(),g=V.ac.createGain();o.frequency.value=30;g.gain.value=0.0008;o.connect(g).connect(V.ac.destination);o.start();V.keep=o;}
  if(!on&&V.keep){V.keep.stop();V.keep=null;}}catch(_){}}
function vPlay(a,gen){return new Promise(async res=>{if(gen!==V.gen)return res();
  try{V.ac=V.ac||new (window.AudioContext||window.webkitAudioContext)();if(V.ac.state!=='running'){try{await V.ac.resume();}catch(_){}}
    if(gen!==V.gen)return res();
    const idle=!V.keep||Date.now()-(V.lastEnd||0)>1500;vKeep(true);
    const buf=V.ac.createBuffer(1,a.pcm.length,a.sr);buf.copyToChannel(a.pcm,0);const s=V.ac.createBufferSource();s.buffer=buf;s.connect(V.ac.destination);
    V.src.add(s);s.onended=()=>{V.src.delete(s);V.lastEnd=Date.now();res();};s.start(V.ac.currentTime+(idle?0.6:0.05));}catch(_){res();}});}
function vStop(){V.gen++;V.src.forEach(s=>{try{s.stop();}catch(_){}});V.src.clear();}

/* say foreign words the way a Vietnamese speaker would, with the Vietnamese voice: "coffee" → "cóp phi" (speech only; the chat keeps the real spelling) */
const VI_EN={the:'đờ',and:'en',of:'ộp',coffee:'cóp phi',cafe:'ca phê','café':'ca phê',tea:'ti',milk:'miu',house:'hao',home:'hôm',lounge:'lao',bar:'ba',pub:'pắp',bistro:'bít trô',restaurant:'ré tô rang',kitchen:'kít chần',bakery:'bây cơ ri',street:'xờ trít',road:'râu',park:'pác',garden:'ga đần',hotel:'hô ten',center:'xen tơ',centre:'xen tơ',mall:'mon',plaza:'pla da',tower:'tao ơ',city:'xi ti',shop:'sóp',store:'xờ to',market:'ma kết',apartment:'a pát mần',apartments:'a pát mần',specialty:'xờ pe sồ ti',special:'xờ pe sồ',roastery:'râu xờ tơ ri',roasters:'râu xờ tơ',running:'ran ninh',bean:'bin',beans:'bin',brew:'bru',espresso:'ét xờ pre xô',latte:'la tê',cappuccino:'ca pu chi nô',matcha:'mát cha',landmark:'len mác',vincom:'vin com',christmas:'crít xờ mát',trump:'trăm',donald:'đô nân',swift:'xờ guýp',taylor:'tây lơ',sunrise:'xăn rai',masterise:'mát xờ tơ rai',bitexco:'bi téc cô',sky:'xờ cai',view:'viu',rooftop:'rúp tóp',club:'cơ lắp',studio:'xờ tiu đi ô',school:'xờ cun',international:'in tơ ne sần nồ',university:'diu ni vơ xi ti',saigon:'Sài Gòn',vietnam:'Việt Nam',pasteur:'pát xờ tơ',google:'gu gồ',youtube:'diu túp',facebook:'phây búc',tiktok:'tích tóc',instagram:'in xờ ta gram',iphone:'ai phôn',apple:'áp pồ',samsung:'sam sung',netflix:'nét phờ lít',spotify:'xờ pô ti phai',minecraft:'mai craft',game:'gêm',online:'on lai',app:'áp',ok:'ô kê',okay:'ô kê',hello:'hê lô',hi:'hai',bye:'bai',wifi:'quai phai',email:'i meo',laptop:'láp tóp',nexus:'néc xớt',altas:'an tát',ib:'ai bi',ishcmc:'ai ét ếch xi em xi',myp:'em oai pi',dp:'đi pi',igcse:'ai gi xi ét i',ielts:'ai eo',sat:'ét ây ti',grand:'gran',royal:'roi ồ',golden:'gôn đần',green:'grin',blue:'blu',red:'rét',black:'blách',white:'oai',new:'niu',old:'ôn',little:'lít tồ',big:'bích',best:'bét',star:'xờ ta',sun:'xăn',moon:'mun',ocean:'ô sần',river:'ri vơ',side:'xai',riverside:'ri vơ xai',bay:'bây',hill:'hiu',lake:'lây',land:'len',world:'quơn',life:'lai',love:'lớp',happy:'háp pi',coffeehouse:'cóp phi hao',highlands:'hai lần',starbucks:'xờ ta bấc',phuc:'phúc',long:'long'};
const VI_LET={a:'ây',b:'bi',c:'xi',d:'đi',e:'i',f:'ép',g:'gi',h:'ếch',i:'ai',j:'giây',k:'cây',l:'eo',m:'em',n:'en',o:'ô',p:'pi',q:'kiu',r:'a',s:'ét',t:'ti',u:'diu',v:'vi',w:'đáp bồ liu',x:'ích',y:'oai',z:'dét'};
const VI_NUMW=['không','một','hai','ba','bốn','năm','sáu','bảy','tám','chín'];
function viNumSay(n){n=+n;if(n<10)return VI_NUMW[n];if(n<100){const t=Math.floor(n/10),u=n%10;return (t===1?'mười':VI_NUMW[t]+' mươi')+(u?' '+(u===5?'lăm':u===1&&t>1?'mốt':VI_NUMW[u]):'');}return String(n);}
function viRule(w){ /* rough sound-alike for words not in the list */
  let x=w.toLowerCase().replace(/chr/g,'kr').replace(/ph/g,'f').replace(/ck/g,'k').replace(/qu/g,'kw').replace(/x/g,'ks').replace(/c(?=[eiy])/g,'s').replace(/c/g,'k').replace(/([^aeiouy])e$/,'$1').replace(/(.)\1/g,'$1');
  const ON={th:'th',sh:'s',ch:'ch',wh:'qu',w:'qu',j:'gi',z:'d',f:'ph',k:'c',s:'x',g:'g',y:'d',kw:'qu',dr:'đr',tr:'tr',d:'đ'};
  const V={ee:'i',ea:'i',oo:'u',ou:'ao',ow:'ao',ai:'ây',ay:'ây',oa:'ô',ie:'i',ia:'i a',ei:'ây',au:'o',aw:'o',oi:'oi',oy:'oi',ue:'iu',ew:'iu',a:'a',e:'e',i:'i',o:'o',u:'ơ',y:'i'};
  const FIN={c:'c',k:'c',t:'t',p:'p',m:'m',n:'n',ng:'ng',ch:'ch',l:'n',r:'',s:'t',z:'t',d:'t',b:'p',g:'c',v:'p',f:'p',sh:'s',th:'t',x:'c'};
  const parts=x.match(/[^aeiouy]*[aeiouy]+(?:ng|[^aeiouy](?![aeiouy]))?|[^aeiouy]+$/g)||[x];const out=[];
  for(const p of parts){const m=p.match(/^([^aeiouy]*)([aeiouy]*)([^aeiouy]*)$/);if(!m)continue;let[ ,on,vo,fi]=m;
    let pre='';if(on.length>1&&!ON[on]){pre=on.slice(0,-1).split('').map(c=>(ON[c]||c)+'ờ').join(' ')+' ';on=on.slice(-1);}
    on=ON[on]!==undefined?ON[on]:on;const vv=V[vo]||(vo?V[vo[0]]:'ơ');
    let f='',post='';if(fi){if(FIN[fi]!==undefined)f=FIN[fi];else if(fi[0]==='r'&&FIN[fi.slice(1)]!==undefined)f=FIN[fi.slice(1)];else{f=FIN[fi[0]]||'';post=' '+fi.slice(1).split('').map(c=>(ON[c]||c)+'ờ').join(' ');}}
    out.push(pre+on+vv+f+post);}
  return out.join(' ');}
function viSayWord(w){const lw=w.toLowerCase().replace(/['’]s$/,'');
  if(VI_EN[lw])return VI_EN[lw];
  const m=w.match(/^([A-Za-z]+)(\d+)$/);if(m)return (m[1].length===1?VI_LET[m[1].toLowerCase()]:viSayWord(m[1]))+' '+viNumSay(m[2]);
  if(/^[A-Z]{2,5}$/.test(w))return w.toLowerCase().split('').map(c=>VI_LET[c]).join(' ');
  if(/^\d+$/.test(w))return w;
  return viRule(w);}

/* Vietnamese voice + foreign names: "The Running Bean", "Pasteur", "V60" read with the English voice, the rest stays Vietnamese;
   times and prices said the Vietnamese way (8am-11pm, 60-150k) */
const VI_NUC=new Set('a e i o u y ai ao au ay eo eu ia ie iu oa oe oi ua ue ui uo uy oai oay oeo uay uya uye uoi uou ieu yeu uyu ye uu'.split(' '));
function viSyl(w){const x=w.toLowerCase();const m=x.match(/^(ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdghklmnprstvx])?([aeiouy]{1,3})(ch|nh|ng|[cmnpt])?$/);return !!m&&VI_NUC.has(m[2]);}
function viNums(t){
  const h=(n,ap)=>{n=+n;if(ap==='am')return n+' giờ sáng';if(n===12)return '12 giờ trưa';return n+' giờ '+(n<6?'chiều':'tối');};
  t=t.replace(/\b(\d{1,2})(?::(\d{2}))?\s?(am|pm)\b/gi,(_,n,mm,ap)=>h(n,ap.toLowerCase())+(mm&&mm!=='00'?' '+(+mm):''));
  t=t.replace(/(\d)\s?[-–]\s?(\d)/g,'$1 đến $2').replace(/(sáng|trưa|chiều|tối)\s?[-–]\s?(?=\d)/g,'$1 đến ');
  t=t.replace(/\b(\d+(?:[.,]\d+)?)\s?k\b/gi,'$1 nghìn').replace(/\b(\d+(?:[.,]\d+)?)\s?tr\b/gi,'$1 triệu');
  return t.replace(/(\d+)\s?(?:đ|vnđ|vnd)\b/gi,'$1 đồng');}
function vParts(text,lang){
  if(lang!=='vi')return[{t:text,l:lang}];
  text=viNums(text);
  const tok=text.match(/[\p{L}\p{N}][\p{L}\p{N}'’&+-]*|\s+|[^\s\p{L}\p{N}]+/gu)||[];
  const ascii=s=>/^[A-Za-z0-9][A-Za-z0-9'’&+-]*$/.test(s);
  const foreign=s=>/[A-Za-z]/.test(s)&&(/\d/.test(s)||/[fjwz]/i.test(s)||!viSyl(s.replace(/['’.&+-]/g,'')));
  const out=[];let i=0;const push=(t,l)=>{if(!t)return;const L=out[out.length-1];if(L&&L.l===l)L.t+=t;else out.push({t,l});};
  while(i<tok.length){
    if(ascii(tok[i])){let j=i;const run=[];while(j<tok.length&&(ascii(tok[j])||(/^\s+$/.test(tok[j])&&j+1<tok.length&&(ascii(tok[j+1])||tok[j+1]==='&'))||(tok[j]==='&'))){run.push(tok[j]);j++;}
      const words=run.filter(x=>ascii(x));
      if(words.some(foreign)){
        let a=0,b=run.length-1;const keep=x=>/^\s+$/.test(x)||x==='&';
        while(a<=b&&(keep(run[a])||(!foreign(run[a])&&/^[a-z]/.test(run[a]))))a++;
        while(b>=a&&(keep(run[b])||(!foreign(run[b])&&/^[a-z]/.test(run[b]))))b--;
        push(run.slice(0,a).join(''),'vi');if(a<=b)push(' '+run.slice(a,b+1).map(x=>x==='&'?'en':ascii(x)?(VI_EN[x.toLowerCase()]||(foreign(x)?viSayWord(x):x)):x).join('')+' ','vi');push(run.slice(b+1).join(''),'vi');
      }else push(run.join(''),'vi');
      i=j;continue;}
    push(tok[i],'vi');i++;}
  return out.map(p=>({t:p.t.replace(/\s+/g,' ').trim(),l:p.l})).filter(p=>p.t&&/[\p{L}\p{N}]/u.test(p.t));}
/* trim the quiet start and end of a piece, so a sentence made of several pieces flows without gaps */
function vTrim(a,first,last){try{const p=a.pcm,th=0.012,pad=Math.round(a.sr*0.07);let s=0,e=p.length-1;
  if(!first)while(s<e&&Math.abs(p[s])<th)s++;if(!last)while(e>s&&Math.abs(p[e])<th)e--;
  s=Math.max(0,s-pad);e=Math.min(p.length-1,e+pad);return(s>0||e<p.length-1)?{pcm:p.subarray(s,e+1),sr:a.sr}:a;}catch(_){return a;}}

/* ---------- expressive streaming speech ---------- */
function emo(t){const x=t.toLowerCase();
  if(/buồn|tiếc|xin lỗi|thương|lo lắng|mệt|khóc|sad|sorry|worried|tired/.test(x))return{r:.94,p:-.08};
  if(/!|trời|wow|ồ|đỉnh|quá|tuyệt|hay|vui|yeah|yay|amazing|awesome|great|boom|bùm/.test(x))return{r:1.14,p:.14};
  if(/\?/.test(x))return{r:1.04,p:.08};return{r:1.06,p:0};}
function pickVoice(vi,male){const vs=speechSynthesis.getVoices().filter(v=>v.lang&&v.lang.toLowerCase().startsWith(vi?'vi':'en'));if(!vs.length)return null;
  const nat=vs.filter(v=>/natural|online|neural|premium|enhanced/i.test(v.name));const pool=nat.length?nat:vs;
  const g=pool.find(v=>male?/nam|male|minh|david|guy|daniel|aaron|fred/i.test(v.name):/hoai|my|linh|female|samantha|aria|jenny|karen/i.test(v.name));return g||pool[0];}
function SpeakQ(male,onIdle){const q={n:0,done:false,said:0,stop:false};
  q.play=Promise.resolve();q.gen=V.gen;
  q.push=t=>{const raw=t;t=speakable(t).replace(/\s+/g,' ').trim();if(!t||q.stop)return;
    if(vOn()){const e=emo(t);const tv=String(raw).replace(/\[\[[^\]]*\]\]/g,'').replace(/[*_#`|]/g,'').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu,'').replace(/\s+/g,' ').trim();const sp=e.r>1.1?1.35:e.r<1?1.12:1.25;const parts=vParts(tv||t,vLang(t));
      parts.forEach((pt,k)=>{const p=vSay(pt.t,pt.l,male,pt.l==='en'&&parts.length>1?Math.min(sp,1.1):sp);q.n++;const end=()=>{q.n--;if(!q.n&&q.done&&!q.stop)onIdle();};
        q.play=q.play.then(()=>p).then(a=>{if(!q.stop&&q.gen===V.gen)return vPlay(parts.length>1?vTrim(a,k===0,k===parts.length-1):a,q.gen);}).catch(()=>{}).then(end);});return;}
    if(!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(t);const vi=/[À-ỹđĐ]/.test(t)||!EN();u.lang=vi?'vi-VN':'en-US';const v=pickVoice(vi,male);if(v)u.voice=v;
    const e=emo(t);u.rate=e.r;u.pitch=Math.max(.5,Math.min(2,(male?.88:1.12)+e.p));q.n++;const end=()=>{q.n--;if(!q.n&&q.done&&!q.stop)onIdle();};u.onend=end;u.onerror=end;speechSynthesis.speak(u);};
  q.pushAudio=p=>{if(q.stop||!p)return;q.n++;const end=()=>{q.n--;if(!q.n&&q.done&&!q.stop)onIdle();};q.play=q.play.then(()=>p).then(a=>{if(a&&!q.stop&&q.gen===V.gen)return vPlay(a,q.gen);}).catch(()=>{}).then(end);};
  const cut=r=>{const a=r.match(/^[\s\S]*?(?:[.!?…](?=\s|$)|\n)/),b=r.match(q.said?/^[\s\S]{18,}?[,;:](?=\s)/:/^[\s\S]{6,}?[,;:](?=\s)/)||(r.length>110?r.match(/^[\s\S]{70,}?\s/):null);const x=a&&b?(a[0].length<=b[0].length?a:b):(a||b);return x&&x[0].trim().length>1?x[0]:null;};
  q.feed=(full,final)=>{let r=full.slice(q.said),m;
    while((m=cut(r))){q.push(m);q.said+=m.length;r=full.slice(q.said);}
    if(final){if(r.trim())q.push(r);q.said=full.length;q.done=true;if(!q.n&&!q.stop)onIdle();}};
  return q;}

function f0(b,sr){let rms=0;for(let i=0;i<b.length;i++)rms+=b[i]*b[i];rms=Math.sqrt(rms/b.length);if(rms<0.015)return 0;
  const minL=Math.floor(sr/400),maxL=Math.floor(sr/70);let best=0,bl=0;
  for(let l=minL;l<=maxL;l++){let c=0,n1=0,n2=0;for(let i=0;i<b.length-l;i+=2){c+=b[i]*b[i+l];n1+=b[i]*b[i];n2+=b[i+l]*b[i+l];}const v=c/Math.sqrt(n1*n2+1e-9);if(v>best){best=v;bl=l;}}
  return best>0.75?sr/bl:0;}

/* ---------- voice call (Altas) ---------- */
let call=null;
async function startCall(){
  if(!aiReady()){cur.setup=false;renderAll();toast(T('Bật AI trước nhé','Turn on the AI first'));return;}
  /* open the speaker output now, on the tap, and keep it awake for the whole call, so the first words of a reply are never swallowed */
  try{V.ac=V.ac||new (window.AudioContext||window.webkitAudioContext)();V.ac.resume&&V.ac.resume();vKeep(true);V.lastEnd=0;}catch(_){}
  cur.data.addr=null;
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const ov=h(`<div class="vai-voice" data-s="idle">
    <div class="st" data-r="st">Altas</div>
    <button class="vai-big" type="button" aria-label="Bấm vào vòng tròn để nói"></button>
    <div class="sub" data-r="sub">Bấm vào vòng tròn để nói</div>
    <div class="row"><div class="vai-seg" data-r="vc"><button type="button" data-v="f">Giọng nữ</button><button type="button" data-v="m">Giọng nam</button></div><div class="vai-seg" data-r="lg"><button type="button" data-l="vi">Tiếng Việt</button><button type="button" data-l="en">English</button><button type="button" data-l="ko">한국어</button></div></div>
    <div class="row"><button class="btn btn-ghost btn-sm" type="button" data-a="hq"></button></div>
    <div class="row"><button class="btn btn-ghost" type="button" data-a="mute">Tắt mic</button><button class="end" type="button" data-a="end">Kết thúc</button></div>
  </div>`);
  document.body.appendChild(ov);
  const st=ov.querySelector('[data-r=st]'),sub=ov.querySelector('[data-r=sub]'),vc=ov.querySelector('[data-r=vc]');
  const setVoice=()=>vc.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===(cur.data.voice||'f'))));setVoice();
  vc.onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;cur.data.voice=b.dataset.v;setVoice();save();};
  const lg=ov.querySelector('[data-r=lg]');const clang=()=>cur.data.clang||(EN()?'en':'vi');
  const setLg=()=>lg.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.l===clang())));setLg();
  lg.onclick=e=>{const b=e.target.closest('[data-l]');if(!b)return;cur.data.clang=b.dataset.l;setLg();save();call.prepFill&&call.prepFill();if(call&&call.state==='listen'){const r=call.rec;call.rec=null;try{r&&r.abort();}catch(_){}listen();}};
  const hq=ov.querySelector('[data-a=hq]');
  const hqTxt=()=>{hq.textContent=V.state==='ready'?T('✓ Giọng thật đang bật','✓ Natural voice on'):V.state==='loading'?(V.net?T('Đang tải giọng thật (chỉ lần đầu)... ','Downloading natural voice (first time only)... ')+V.pct+'%':T('Đang mở giọng thật...','Opening natural voice...')):V.state==='error'?T('Giọng thật lỗi, bấm thử lại','Natural voice failed, tap to retry'):T('🎙️ Bật giọng thật (tải 1 lần ~400 MB)','🎙️ Turn on natural voice (one-time ~400 MB)');hq.disabled=V.state==='ready'||V.state==='loading';};
  hqTxt();const onV=()=>hqTxt();window.addEventListener('vai-voice',onV);
  hq.onclick=()=>{if(V.state==='ready'||V.state==='loading')return;if(V.state==='error'){V.state='off';}vStart();hqTxt();};
  if(store.get('voice-hq')&&V.state==='off')vStart();
  call={ov,SR,rec:null,muted:false,state:'idle',misses:0,offV:()=>window.removeEventListener('vai-voice',onV)};
  const words=t=>String(t).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}\s]/gu,' ').split(/\s+/).filter(Boolean);
  const stopBarge=()=>{const b=call&&call.barge;if(!b)return;call.barge=null;b.off=true;try{b.r.abort();}catch(_){}};
  /* talking over Altas is always off (owner's choice): on speakers the mic hears Altas itself and cut it off mid-sentence. Tapping the circle always interrupts */
  const startBarge=()=>{if(!SR||!call||call.muted||call.barge||!ask.barge)return; /* kept for later; off always */const b={off:false,t0:performance.now()};call.barge=b;
    const go=()=>{if(b.off||!call||call.state!=='speak')return;const r=new SR();b.r=r;r.lang={vi:'vi-VN',en:'en-US',ko:'ko-KR'}[clang()];r.interimResults=true;r.continuous=true;
      r.onresult=e=>{if(b.off)return;if(performance.now()-b.t0<1500)return; // the first moment of Altas talking is mostly its own echo
        const last=e.results[e.results.length-1],t=last[0].transcript;const flat=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
        let w=words(t).map(flat);const said=new Set(words(call.spoken||'').map(flat));let i=0;while(i<w.length&&said.has(w[i]))i++;w=w.slice(i); // drop Altas's own words heard back (accents ignored: the mic often mishears them)
        const fresh=w.filter(x=>!said.has(x));
        /* only a real interruption: 3+ new words that are not Altas's own (on speakers the mic hears Altas, which used to cut it off mid-sentence) */
        if(fresh.length<3||fresh.length/w.length<0.65)return;if(!last.isFinal&&fresh.length<5)return;
        w=words(t).slice(words(t).length-w.length);
        stopBarge();if(call.q)call.q.stop=true;if(cur&&cur.busy)cur.abort=true;stopSpeak();listen(w.join(' '));};
      r.onerror=()=>{};r.onend=()=>{if(!b.off&&call&&call.state==='speak')setTimeout(go,150);};
      try{r.start();}catch(_){}};
    go();};
  const set=(s,line)=>{if(s!=='speak')stopBarge();else{setTimeout(startBarge,0);if(call.state!=='speak')call.speakT=performance.now();}call.state=s;ov.dataset.s=s;st.textContent=s==='listen'?T('Đang nghe...','Listening...'):s==='think'?T('Đang nghĩ...','Thinking...'):s==='speak'?T('Đang nói...','Speaking...'):'Altas';if(line!==undefined)sub.textContent=line;};
  call.set=set;
  /* listening: keep the mic open through short pauses; answer when the person is really done */
  const endDelay=t=>{t=t.trim().toLowerCase();
    if(/(ờ|ừm|ừ|ơ|à|thì|mà|là|và|của|nhưng|hoặc|kiểu|tại vì|vì|nên|để|cho|rồi|xong|um|uh|and|but|so|because|or|the|a|to|그리고|근데|그래서|음)$/.test(t))return 3500;
    return 2000;};
  const listen=(seed)=>{
    stopBarge();
    if(!call||call.muted)return set('idle',T('Bấm vào vòng tròn để nói','Tap the circle to talk'));
    if(!SR){set('idle',T('Trình duyệt này chưa hỗ trợ nghe giọng nói. Dùng Chrome hoặc Safari nhé.','This browser can\'t listen to speech yet. Try Chrome or Safari.'));return;}
    clearTimeout(call.tm);let acc=seed||'',live='',done=false;if(seed)call.tm=setTimeout(()=>call.finish&&call.finish(),endDelay(seed));set('listen',T('Nói xong thì chạm vòng tròn để Altas trả lời ngay','Tap the circle when you are done'));pitchOn();
    const finish=()=>{if(done||!call)return;done=true;clearTimeout(call.tm);const r=call.rec;call.rec=null;try{r&&r.abort();}catch(_){}
      const said=(acc+' '+live).replace(/\s+/g,' ').trim();if(said){call.misses=0;think(said,pitchGet());}else if(!call.muted&&call.state==='listen')set('idle',T('Bấm vào vòng tròn để nói','Tap the circle to talk'));};
    call.finish=finish;
    const start=()=>{if(done||!call||call.muted)return;const r=new SR();call.rec=r;r.lang={vi:'vi-VN',en:'en-US',ko:'ko-KR'}[clang()];r.interimResults=true;r.continuous=true;r.maxAlternatives=1;
      r.onresult=e=>{let it='';for(let i=e.resultIndex;i<e.results.length;i++){const tx=e.results[i][0].transcript;if(e.results[i].isFinal)acc+=' '+tx;else it+=tx;}live=it;
        const now=(acc+' '+live).trim();sub.textContent=now;clearTimeout(call.tm);call.tm=setTimeout(finish,endDelay(now));};
      r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){call.muted=true;done=true;set('idle',T('Cần cho phép micro để gọi.','Allow the microphone to call.'));}};
      r.onend=()=>{if(!call||call.rec!==r||done)return;call.rec=null;
        if((acc+live).trim()){if(live){acc+=' '+live;live='';}start();}  // the browser stopped by itself mid-sentence: keep listening
        else if(++call.misses<6)start();else{done=true;set('idle',T('Bấm vào vòng tròn để nói','Tap the circle to talk'));}};
      try{r.start();}catch(_){}};
    start();
  };
  const think=async(said,pitch)=>{
    set('think','');
    if(call.warming){try{await call.warming;}catch(_){}}
    if(cur.busy){if(!CLOUD.used)cur.abort=true;for(let i=0;i<50&&cur&&cur.busy;i++)await new Promise(r=>setTimeout(r,100));}if(!call||!cur)return;
    const um={r:'u',t:said};if(pitch)um.hz=pitch;if(!cur.data.msgs.length)cur.msgs.innerHTML='';cur.data.msgs.push(um);cur.msgs.appendChild(bubble(um));
    const am={r:'a',t:'',live:1};cur.data.msgs.push(am);const b=bubble(am);cur.msgs.appendChild(b);scrollEnd(true);
    cur.busy=true;cur.abort=false;
    stopSpeak();const go=()=>{if(call&&call.state==='speak')listen();};
    const male=cur.data.voice==='m';const q=SpeakQ(male,go);call.q=q;let talked=false;
    const say=()=>{if(!talked){talked=true;set('speak',T('Altas đang nói...','Altas is talking...'));}};
    const filler=kind=>{if(q.n||q.stop)return;const f=fillerFor(kind,pitch);if(f){say();q.pushAudio(f);}};
    const ft=setTimeout(()=>filler('hmm'),550);
    const feed=(t,fin)=>{if(!call)return;const c=splitTags(t,true).clean.replace(/\[\[[^\]]*$/,'');if(c.trim()){if(q.said<c.length)say();q.feed(c,fin);}};
    const ftxt=JSON.stringify(FILL[clang()]||{});call.spoken=ftxt;try{await ask(t=>{am.t=t;call.spoken=ftxt+' '+t;}  /* speak once the whole reply is written: big brains write slower than Altas talks, which made speech stop and start */,true,()=>{clearTimeout(ft);filler('check');});}catch(e){if(!am.t)am.err=errText(e);}
    clearTimeout(ft);
    delete am.live;const {clean,media}=splitTags(am.t||'',true);{const mi=WANT.test(said)?media.filter(x=>x.k==='img').slice(0,1):[];if(mi.length)am.media=mi;}
    fillA(b,am);scrollEnd();cur.busy=false;save();
    if(!call)return;
    if(q.stop)return; /* the person tapped to talk again while the answer was being written: keep the full text, just don't read it out */
    if(am.err){q.stop=true;set('idle',am.err);return;}
    say();q.feed(clean,true);
  };
  /* short "wait a sec" lines, made once per call with the natural voice */
  call.fill={};
  const FILL={vi:{hmm:['Ừm...','À...'],check:{m:'Anh đợi em xíu nha, để em kiểm tra!',f:'Chị đợi em xíu nha, để em kiểm tra!',n:'Đợi Altas xíu nha, để Altas kiểm tra!'}},
    en:{hmm:['Hmm...','Oh...'],check:{n:'One sec, let me check that for you!'}},
    ko:{hmm:['음...','아, 잠깐만요.'],check:{n:'잠깐만요, 확인해 볼게요!'}}};
  const prepFill=()=>{const lg=clang();if(!vOn()||!call||(call.fillOk=call.fillOk||{})[lg])return;call.fillOk[lg]=1;const F=FILL[lg],male=cur.data.voice==='m';
    const mk=(k,t)=>{call.fill[lg+k]=vSay(t,lg,male,1.25,4,true).catch(()=>null);};
    F.hmm.forEach((t,i)=>mk('hmm'+i,t));for(const g in F.check)mk('check'+g,F.check[g]);};
  const fillerFor=(kind,hz)=>{if(!vOn())return null;const lg=clang();if(kind==='hmm')return call.fill[lg+'hmm'+(Math.random()<.5?0:1)]||null;
    const g=hz?(hz<165?'m':'f'):'n';return call.fill[lg+'check'+g]||call.fill[lg+'checkn']||null;};
  call.prepFill=prepFill;
  /* rough voice pitch, to guess how to address the speaker */
  const pitchOn=()=>{if(call.pt)return;call.pt={hz:[]};navigator.mediaDevices&&navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}).then(st=>{if(!call){st.getTracks().forEach(t=>t.stop());return;}
      const ac=new (window.AudioContext||window.webkitAudioContext)();const an=ac.createAnalyser();an.fftSize=2048;ac.createMediaStreamSource(st).connect(an);const buf=new Float32Array(an.fftSize);
      call.pt.st=st;call.pt.ac=ac;call.pt.iv=setInterval(()=>{if(call.state!=='listen')return;an.getFloatTimeDomainData(buf);const hz=f0(buf,ac.sampleRate);if(hz)call.pt.hz.push(hz);if(call.pt.hz.length>200)call.pt.hz.shift();},60);}).catch(()=>{});};
  const pitchGet=()=>{const a=call.pt&&call.pt.hz.slice().sort((x,y)=>x-y);if(!a||a.length<5)return 0;const m=a[a.length>>1];call.pt.hz=[];return Math.round(m);};
  call.listen=listen;
  ov.querySelector('.vai-big').onclick=()=>{
    /* a tap right after talking is the "I'm done" tap arriving late: it used to cancel the answer (replies cut to "Em"). Only a tap while Altas has been speaking for a moment interrupts */
    if(call.state==='think')return;
    if(call.state==='speak'&&performance.now()-(call.speakT||0)<1500)return;
    /* never cut the answer's text (that left "Em" or "Chào" in the chat): only stop the voice and listen again */
    if(call.state==='speak'){if(call.q)call.q.stop=true;stopSpeak();listen();}
    else if(call.state==='listen'){call.finish&&call.finish();}
    else if(call.state==='idle'){call.muted=false;ov.querySelector('[data-a=mute]').textContent=T('Tắt mic','Mute');call.misses=0;listen();}
  };
  ov.querySelector('[data-a=mute]').onclick=e=>{call.muted=!call.muted;e.target.textContent=call.muted?T('Bật mic','Unmute'):T('Tắt mic','Mute');if(call.muted){const r=call.rec;call.rec=null;try{r&&r.abort();}catch(_){}if(call.state==='listen')set('idle',T('Bấm vào vòng tròn để nói','Tap the circle to talk'));}else if(call.state==='idle')listen();};
  ov.querySelector('[data-a=end]').onclick=endCall;
  // greet, then listen
  set('speak',T('Alo! Altas nghe nè 😄','Hey! Altas here 😄'));
  speak(clang()==='ko'?'안녕! 알타스야. 오늘 무슨 일 있었어?':clang()==='en'?'Hey! Altas here. Tell me what\'s up!':'Alo! Altas nghe nè. Nay có gì kể Altas nghe đi!',()=>{if(call&&call.state==='speak')listen();});
  /* let the AI read the conversation now, while the greeting plays, so the first answer comes fast */
  if(!cur.busy&&!cloudOn()){const lgN={vi:'Vietnamese',en:'English',ko:'Korean'}[clang()];
    const um={r:'u',t:'📞',hide:1,ctx:'[Hidden note: the user just started a voice call in '+lgN+'. Reply with exactly one short word to greet, like "Alo!" or "Hi!" and nothing else.]'};
    const am={r:'a',t:'',live:1,hide:1};cur.data.msgs.push(um,am);cur.busy=true;cur.abort=false;ask.maxT=24;
    call.warming=ask(t=>{am.t=t;},true).catch(()=>{am.err='x';}).then(()=>{ask.maxT=0;delete am.live;if(!am.t)am.err='x';if(cur){cur.busy=false;save();}if(call)call.warming=null;});}
  prepFill();const onV2=()=>{if(call&&V.state==='ready')call.prepFill();};window.addEventListener('vai-voice',onV2);const offV=call.offV;call.offV=()=>{offV();window.removeEventListener('vai-voice',onV2);};
}
function endCall(){if(!call)return;const c=call;clearTimeout(V.idleT);V.idleT=setTimeout(vFree,90000);if(c.barge){c.barge.off=true;try{c.barge.r.abort();}catch(_){}}call=null;c.offV&&c.offV();clearTimeout(c.tm);if(c.pt){clearInterval(c.pt.iv);try{c.pt.st&&c.pt.st.getTracks().forEach(t=>t.stop());c.pt.ac&&c.pt.ac.close();}catch(_){}}if(c.q)c.q.stop=true;stopSpeak();try{c.rec&&c.rec.abort();}catch(_){}c.ov.remove();if(cur)cur.busy=false;}
function stopAll(){endCall();stopSpeak();if(cur){cur.abort=true;cur=null;}}

/* ---------- chats follow the account (23 Dec 2026) ----------
   Signed-in people: each chat is one private document aichats/{uid}/c/{chat id} = {t: last change, d: the chat as JSON, '' = deleted, at: server time}.
   localStorage 'nexus-ai-sync' = {uid, cur: server time read so far, h: {chat id: t the account has}, del: [deleted here, not sent yet]}.
   The newest version of a chat wins. Guests and rules not published yet: chats stay on this device as before.
   Altas 1.0 promises that messages never leave the device, so only chats held with an online version are sent (d.on = 1, set by synMark).
   Chats from before this change and 1.0 chats stay here until the person presses the button in the chat list (synAll). */
const SYN={off:false,busy:null,again:false,tm:null,at:0,uid:null};
const synUid=()=>{const D=window.NexusData,u=D&&D.user;return D&&D.mode==='cloud'&&D._db&&u&&!u.anon&&!u.local?u.uid:null;};
const synState=uid=>{const s=store.get('sync');return s&&s.uid===uid?s:{uid,cur:0,h:{},del:[]};};
const synRaw=(k,v)=>{try{v==null?localStorage.removeItem('nexus-ai-'+k):localStorage.setItem('nexus-ai-'+k,JSON.stringify(v));return true;}catch(_){return false;}};
const synBytes=s=>new Blob([s]).size;
/* a document holds at most 1 MB: when a chat is bigger, its oldest drawn pictures stay on the device that drew them */
function synPack(d){let s=JSON.stringify(d);if(synBytes(s)<600000)return s;d=JSON.parse(s);
  for(const m of d.msgs||[]){for(const x of m.media||[])if(x.src&&/^data:/.test(x.src)){x.src=null;x.err=T('Ảnh này nằm trên thiết bị đã vẽ nó','This picture is on the device that drew it');s=JSON.stringify(d);if(synBytes(s)<600000)return s;}
    if(m.files){m.files=m.files.map(f=>f&&f.thumb?Object.assign({},f,{thumb:null}):f);s=JSON.stringify(d);if(synBytes(s)<600000)return s;}}
  while(d.msgs&&d.msgs.length>2&&synBytes(s)>=600000){d.msgs.shift();s=JSON.stringify(d);}return synBytes(s)<600000?s:null;}
function synKeepPics(d,old){if(!old||!old.msgs)return d;const P={};for(const m of old.msgs)for(const x of m.media||[])if(x.src)P[x.p]=x.src;for(const m of d.msgs||[])for(const x of m.media||[])if(!x.src&&P[x.p]){x.src=P[x.p];x.err=null;}return d;}
/* called at the start of every answer */
function synMark(){if(!cur)return;const d=cur.data;if(!cloudOn())d.on=0;else if(d.on==null&&(d.msgs||[]).length<=2)d.on=1;}
const synLeft=()=>synUid()&&!SYN.off?chatList().filter(e=>{const d=store.get('chat-'+e.id);return d&&!d.on;}):[];
function synAll(){for(const e of synLeft()){const d=store.get('chat-'+e.id);d.on=1;synRaw('chat-'+e.id,d);if(cur&&cur.cid===e.id)cur.data.on=1;}synNow().then(()=>{toast(SYN.off?T('Chưa lưu được. Thử lại sau nhé.','Could not save them. Try again later.'):T('Đã lưu vào tài khoản. Mở trên máy khác là có.','Saved to your account. They will be on your other devices.'));if(cur&&cur.side)drawSide();});}
/* one box on top of the chat list that always says where the chats are */
function synBar(box){const l=chatList();if(!l.length)return;const uid=synUid(),n=synLeft().length;let txt,btn='';
  if(!uid)txt=T('Đăng nhập để mở các cuộc trò chuyện này trên máy khác.','Sign in to open these chats on your other devices.');
  else if(SYN.off){txt='⚠️ '+T('Máy chủ chưa cho lưu cuộc trò chuyện. Chúng vẫn nằm an toàn trên máy này.','The server does not accept chats yet. They are still safe on this device.');btn=T('Thử lại','Try again');}
  else if(n){txt=T(n+' cuộc trò chuyện chỉ nằm trên máy này.',n+(n===1?' chat is':' chats are')+' only on this device.');btn='☁ '+T('Lưu vào tài khoản','Save to my account');}
  else{const S=synState(uid);if(l.every(e=>S.h[e.id]===e.at))txt='✓ '+T('Đã lưu vào tài khoản. Mở trên máy khác là có.','Saved to your account. They are on your other devices too.');
    else if(SYN.err){txt='⚠️ '+T('Chưa lưu được lên tài khoản. Kiểm tra mạng rồi thử lại.','Could not save to your account. Check your connection and try again.');btn=T('Thử lại','Try again');}
    else txt='☁ '+T('Đang lưu vào tài khoản...','Saving to your account...');}
  const b=h(`<div class="vai-syn" style="padding:10px 12px;margin:8px;border:1px solid rgba(127,127,127,.35);border-radius:12px;font-size:13px;line-height:1.4"><div>${txt}</div>${btn?`<button type="button" class="btn btn-lime btn-sm" style="margin-top:8px">${btn}</button>`:''}</div>`);
  if(btn)b.querySelector('button').onclick=e=>{e.currentTarget.disabled=true;if(SYN.off||SYN.err){SYN.off=false;SYN.err=false;synNow().then(synDraw);}else synAll();};
  box.querySelector('.vai-side-h').after(b);}
const synDraw=()=>{if(cur&&cur.side)drawSide();};
async function synRun(uid){const D=window.NexusData,col=D._db.collection('aichats').doc(uid).collection('c');let S=synState(uid),touched=false,openNew=false;
  for(let n=0;n<20;n++){const q=await col.orderBy('at').where('at','>',new Date(S.cur)).limit(50).get();if(synUid()!==uid)return;S=synState(uid);
    for(const x of q.docs){const r=x.data(),id=x.id,at=r.at&&r.at.toMillis?r.at.toMillis():+r.at||0;S.cur=Math.max(S.cur,at);
      if(S.del.includes(id)||S.h[id]===r.t)continue;const l=chatList(),e=l.find(y=>y.id===id);
      if(e&&e.at>=r.t){S.h[id]=r.t;continue;}
      if(!r.d){if(e){synRaw('chats',l.filter(y=>y.id!==id));synRaw('chat-'+id,null);touched=true;if(cur&&cur.cid===id)openNew=true;}}
      else{let d=null;try{d=JSON.parse(r.d);}catch(_){}if(!d||!Array.isArray(d.msgs))continue;d=synKeepPics(d,store.get('chat-'+id));if(!synRaw('chat-'+id,d))continue;/* storage full: leave it on the account */
        const k=l.filter(y=>y.id!==id);k.push({id,t:chatTitle(d),at:r.t});k.sort((a,b)=>b.at-a.at);k.slice(40).forEach(y=>synRaw('chat-'+y.id,null));synRaw('chats',k.slice(0,40));touched=true;if(cur&&cur.cid===id)openNew=true;}
      S.h[id]=r.t;}
    synRaw('sync',S);if(q.docs.length<50)break;}
  const send=async(id,t,d)=>{await col.doc(id).set({t,d,at:D._FV.serverTimestamp()});if(synUid()!==uid)throw new Error('account changed');S=synState(uid);S.h[id]=t;if(!d){S.del=S.del.filter(x=>x!==id);delete S.h[id];}synRaw('sync',S);};
  try{for(const id of S.del.slice())await send(id,Date.now(),'');
    for(const e of chatList()){if(S.h[e.id]===e.at)continue;const d=store.get('chat-'+e.id);if(!d||!d.msgs||!d.on)continue;const s=synPack(d);if(s)await send(e.id,e.at,s);if(synUid()!==uid)return;}}
  finally{if(touched)synShow(openNew);}}
function synShow(openNew){if(!cur)return;if(openNew&&!cur.busy&&!call&&!cur.inp.value&&!cur.files.length){const id=cur.cid,side=cur.side;open(store.get('chat-'+id)?id:null,side);}else if(cur.side)drawSide();}
function synNow(){const uid=synUid();if(!uid||SYN.off)return Promise.resolve();if(SYN.busy){SYN.again=true;return SYN.busy;}clearTimeout(SYN.tm);SYN.at=Date.now();
  SYN.err=false;return SYN.busy=synRun(uid).catch(e=>{if(e&&e.code==='permission-denied')SYN.off=true;else SYN.err=true;console.warn('chat sync',e);}).then(()=>{SYN.busy=null;synDraw();if(SYN.again){SYN.again=false;synSoon();}});}
function synSoon(){if(!synUid()||SYN.off)return;clearTimeout(SYN.tm);SYN.tm=setTimeout(()=>{if(cur&&cur.busy)synSoon();else synNow();},2500);}
function synBack(){if(Date.now()-SYN.at>15000)synNow();}
if(window.NexusData&&window.NexusData.on){
  window.NexusData.on('user',()=>{const u=synUid();if(u!==SYN.uid){SYN.uid=u;SYN.off=false;if(u)setTimeout(synNow,1200);}});if(synUid()){SYN.uid=synUid();setTimeout(synNow,1200);}
  /* signing out removes the chats that are safely on the account, like the games */
  window.NexusData.on('sync',e=>{if(!e.signedOut)return;const S=store.get('sync');if(!S)return;const l=chatList(),gone=l.filter(x=>S.h[x.id]===x.at).map(x=>x.id);if(gone.length)stopAll();
    synRaw('chats',l.filter(x=>!gone.includes(x.id)));gone.forEach(id=>synRaw('chat-'+id,null));if(gone.includes(store.get('chat-cur')))synRaw('chat-cur',null);synRaw('sync',null);if(!cur)open();});
  addEventListener('focus',synBack);document.addEventListener('visibilitychange',()=>{if(document.hidden){if(SYN.tm&&!(cur&&cur.busy))synNow();}else synBack();});}

/* ---------- boot ---------- */
function autoStart(){if(CLOUD_URL&&!autoStart.waited){autoStart.waited=1;return setTimeout(autoStart,3000);}if(cloudOn()||!store.get('on')||E.state!=='off')return;gpuInfo().then(g=>{if(!g.ok)return;isCached(tierOf()).then(c=>{if(c&&E.state==='off')startEngine().catch(()=>{});});});}

window.addEventListener('nexus-lang',()=>{open(cur?cur.cid:undefined,!!(cur&&cur.side));});
window.addEventListener('hashchange',()=>{if(location.hash!=='#vault'){endCall();stopSpeak();}else onShow();});
/* the chat is built while its page is hidden, so scroll and focus again when the page is shown */
function onShow(){if(!cur)return;if(cur.msgs.querySelector('.vai-setup'))cur.msgs.scrollTop=0;else scrollEnd(true);if(!matchMedia('(pointer:coarse)').matches)cur.inp.focus();}
/* sign-in finishes after the chat is built: swap the setup card and the chat when that changes what can run */
if(window.NexusData&&window.NexusData.on)window.NexusData.on('user',()=>{if(cur&&!cur.busy&&!cur.setup&&aiReady()===!!cur.msgs.querySelector('.vai-setup'))renderAll();});
window.NexusVaultAI={open,syncNow:synNow,_dbg:{get cur(){return cur;},CLOUD,aboutNexus,vParts,vSay,vTrim,get call(){return call;},V,vStart,kbNote,termOf,E,IMG,lookup,plan,wiki,weather,imgGen,imgStart,BAD,md,splitTags,BOTS,speakable,history:(v,st)=>history(v,st),startEngine,tierOf,modelId}};
open();
autoStart();
})();
