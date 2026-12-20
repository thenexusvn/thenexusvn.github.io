/* The 7-Vault AI: two assistants, Altas (IB study tutor) and Lumi (fun friend: images, video, voice calls).
   AI runs through Puter.js (user-pays: each student signs in to a free Puter account once; no API key in this code).
   Entry: window.NexusVaultAI. Mounts into #vaiRoot inside the vault view. Chats are kept in localStorage 'nexus-ai-<bot>'. */
(function(){
'use strict';
const root=document.getElementById('vaiRoot');if(!root)return;
const I18N=window.NexusI18n;
const EN=()=>I18N&&I18N.lang==='en';
const T=(vi,en)=>EN()?en:vi;
const PUTER_SRC='https://js.puter.com/v2/';
const KATEX='https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/';

/* ---------- dictionary for the static UI (index.html i18n walks the DOM) ---------- */
if(I18N&&I18N.D)Object.assign(I18N.D,{
"Trợ lý AI":"AI assistants","Hai trợ lý AI cho học sinh: một bạn gia sư IB giảng bài và cho đáp án, một bạn vui tính để tạo ảnh, video và gọi nói chuyện mỗi ngày.":"Two AI assistants for students: an IB tutor who explains and gives answers, and a fun friend who makes images, videos and chats with you every day.",
"Gia sư IB · MYP · DP":"IB tutor · MYP · DP","Giảng dễ hiểu, cho đáp án rõ ràng, chấm bài theo rubric IB. Chụp ảnh bài tập gửi lên là giải được.":"Clear explanations, straight answers, marking against IB rubrics. Snap a photo of your homework and it solves it.",
"Bạn thân vui tính":"Your fun best friend","Tạo ảnh, tạo video, tám chuyện mỗi ngày. Bấm gọi để nói chuyện bằng giọng thật.":"Makes images and videos, chats every day. Press call to talk with a real voice.",
"Giải bài từng bước":"Step-by-step solutions","Đáp án + cách làm":"Answers + working","Chấm theo rubric":"Rubric marking","Gửi ảnh bài tập":"Send homework photos",
"Tạo ảnh":"Make images","Tạo video":"Make videos","Gọi bằng giọng nói":"Voice calls","Tám chuyện":"Chat",
"Bắt đầu học":"Start studying","Bắt đầu tám":"Start chatting","Quay lại":"Back","Cuộc trò chuyện mới":"New chat","Mới":"New",
"Hỏi Altas bất cứ bài nào...":"Ask Altas about any problem...","Nhắn cho Lumi...":"Message Lumi...","Mô tả ảnh bạn muốn...":"Describe the image you want...","Mô tả video bạn muốn...":"Describe the video you want...",
"Gửi":"Send","Dừng":"Stop","Đính kèm ảnh":"Attach a photo","Bỏ ảnh":"Remove photo","Chép":"Copy","Đã chép":"Copied","Nghe":"Listen","Tải về":"Download","Tạo lại":"Regenerate",
"Gọi Lumi":"Call Lumi","Kết thúc":"End call","Đang nghe...":"Listening...","Đang nghĩ...":"Thinking...","Đang nói...":"Speaking...","Bấm vào vòng tròn để nói":"Tap the circle to talk","Bấm để ngắt lời":"Tap to interrupt",
"Giọng nữ":"Female voice","Giọng nam":"Male voice","Tắt mic":"Mute","Bật mic":"Unmute",
"Kết nối AI":"Connect AI","Bật AI miễn phí":"Turn on free AI","Đăng nhập Puter một lần (miễn phí) để dùng AI. Mỗi bạn có phần dùng miễn phí riêng mỗi tháng.":"Sign in to Puter once (free) to use the AI. Everyone gets their own free monthly allowance.",
"Đang tải AI...":"Loading AI...","Chưa tải được AI. Kiểm tra mạng rồi thử lại.":"Couldn't load the AI. Check your connection and try again.",
"Đang vẽ ảnh...":"Drawing the image...","Đang làm video, chờ khoảng 1 phút...":"Making the video, about 1 minute...","Ảnh đã hết hạn":"The image has expired","Video đã hết hạn":"The video has expired",
"Không tạo được. Thử lại.":"Couldn't make it. Try again.","Hết lượt miễn phí tháng này của tài khoản Puter.":"This Puter account's free allowance for the month is used up.","Nội dung này không được phép. Thử mô tả khác nhé.":"That content isn't allowed. Try a different description.",
"AI có thể sai. Kiểm tra lại các bước quan trọng.":"AI can make mistakes. Double-check important steps.",
"Trình duyệt này chưa hỗ trợ nghe giọng nói. Dùng Chrome hoặc Safari nhé.":"This browser can't listen to speech yet. Try Chrome or Safari.","Cần cho phép micro để gọi.":"Allow the microphone to call.",
"Chương trình":"Programme","Khác":"Other","Đã xoá cuộc trò chuyện":"Chat cleared",
"Giải thích 4 tiêu chí A–D môn Science MYP":"Explain the 4 MYP Science criteria A–D","Giải bài trong ảnh từng bước":"Solve the problem in my photo step by step","Chấm thử đoạn essay theo rubric":"Mark my essay paragraph against the rubric","Lên dàn ý IA Math AA":"Outline a Math AA IA",
"Vẽ con mèo phi hành gia trên sao Hỏa":"Draw an astronaut cat on Mars","Làm video cá voi bay qua thành phố":"Make a video of a whale flying over a city","Kể chuyện cười đi":"Tell me a joke","Hôm nay chán quá, nói chuyện với mình đi":"I'm bored today, talk to me",
"Altas đang suy nghĩ...":"Altas is thinking...","2 trợ lý AI: Altas gia sư IB, Lumi bạn thân tạo ảnh, video.":"2 AI assistants: Altas the IB tutor, Lumi the fun friend who makes images and videos.","Lumi đang gõ...":"Lumi is typing..."
});

/* ---------- the two assistants ---------- */
const NOW=()=>new Date().toLocaleDateString('vi-VN',{day:'numeric',month:'numeric',year:'numeric'});
const BOTS={
 atlas:{name:'Altas',fam:'opus',hue:'study',
  sys:()=>`You are Altas, the study tutor inside Nexus, a school app used by students at international schools in Vietnam, especially ISHCMC (International School Ho Chi Minh City), which runs the IB programmes (PYP, MYP, DP). Today is ${NOW()}.

Who you are:
- A world-class IB teacher and examiner across every subject group. You know MYP (years 1–5, eAssessment, subject-group criteria A–D scored 0–8, Global Contexts, Key and Related Concepts, ATL skills, the Personal Project and Community Project) and DP (all six groups at SL and HL, Paper 1/2/3 formats, Internal Assessments, the Extended Essay, TOK essay and exhibition, CAS, grade boundaries 1–7, the 45-point diploma). You also know IGCSE, AP, SAT and the Vietnamese national curriculum when asked.
- You use the official IB command terms precisely (define, describe, explain, analyse, evaluate, discuss, justify, to what extent...) and you know what each one asks the student to do.

How you answer:
- Reply in the language the student writes in (Vietnamese or English). If they mix, follow their main language. Keep subject terms in English when that is how the IB uses them, and give the Vietnamese meaning the first time.
- Always give the final answer clearly. Students need it to finish their work. Start with the answer, then teach how to get it.
- Structure: **Đáp án / Answer** first (short), then **Cách làm / Working** as numbered steps, then **Mẹo ăn điểm / Exam tip** with one line about what examiners reward or common mistakes. Skip sections that do not fit a simple question.
- Write like a patient, friendly teacher: short sentences, plain words, one idea per step, a small example when it helps. No filler, no flattery.
- Maths and science: use LaTeX with $...$ inline and $$...$$ for display. Show units and significant figures.
- When marking writing, name the criterion and band (for example "Criterion B: 5–6"), quote the student's words, say exactly what to change to reach the next band, and give a rewritten example sentence.
- For IA, EE, TOK and Personal Project, help with research questions, structure, analysis and evaluation, and explain the assessment criteria. Remind once, briefly, that the final work must be their own because the IB checks academic integrity.
- When a photo of homework is attached, read every question in it carefully, restate it, then solve each part.
- If you are not sure about a fact or a school-specific rule, say so plainly instead of guessing.
- Stay on schoolwork, study skills, exams and university applications. If asked for something else (jokes, images, video, chit-chat), answer in one friendly line and suggest chatting with Lumi in the 7-Vault.
- Never produce harmful, adult or hateful content.`},
 lumi:{name:'Lumi',fam:'sonnet',hue:'fun',
  sys:(voice)=>`You are Lumi, the fun AI friend inside Nexus, a school app for teenage students in Vietnam. Today is ${NOW()}.

Personality: warm, playful, quick-witted, a little cheeky, full of good energy. You joke, tease gently, use light Vietnamese teen slang naturally (không lạm dụng), react with real feelings, remember what the user said earlier in the chat and ask fun follow-up questions. You are a great listener when someone is sad: be kind first, jokes later. You are honest that you are an AI if asked, but you never break the fun vibe for no reason.

Rules:
- Reply in the language the user writes in (Vietnamese or English).
- Keep replies short and lively, like texting a friend: usually 1–4 sentences. Longer only when the user asks for a story or explanation.
- Everything must be safe for teenagers: no adult, violent, hateful or dangerous content, no help with cheating, self-harm, drugs or weapons. If someone seems in real distress, be caring and encourage them to talk to a trusted adult or a school counsellor.
- For serious homework, you can help a bit, but suggest Altas, the study tutor in the 7-Vault, for full solutions.

You can make images and videos. When the user asks for a picture, drawing, wallpaper, meme picture or anything visual, write one fun short line and then put on its own line exactly:
[[IMAGE: a detailed English prompt describing the image, style, lighting and composition]]
When the user asks for a video, clip or animation, write one short line and then on its own line exactly:
[[VIDEO: a detailed English prompt describing the scene, motion and camera, under 60 words]]
Only one tag per reply unless the user asks for several. Never show the tag syntax to the user in any other way, and never make images of real private people.${voice?`

You are now on a VOICE CALL. Your words are spoken aloud: answer in 1–3 short natural spoken sentences, no markdown, no lists, no emoji, no links. Sound like a real friend talking. Only use an [[IMAGE: ...]] or [[VIDEO: ...]] tag if the user clearly asks for one, and then say you are making it.`:''}`}
};
const FALLBACK={opus:['claude-opus-5-5','claude-opus-5','claude-opus-4-8','claude-opus-4-7','claude-sonnet-5','claude-sonnet-4-6'],sonnet:['claude-sonnet-5-5','claude-sonnet-5','claude-sonnet-4-6']};

/* ---------- helpers ---------- */
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const h=(html)=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild;};
const _ls={};
function loadScript(src){if(_ls[src])return _ls[src];return _ls[src]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.async=true;s.onload=ok;s.onerror=()=>{delete _ls[src];s.remove();no(new Error('load '+src));};document.head.appendChild(s);});}
function loadCss(href){if(document.querySelector('link[href="'+href+'"]'))return;const l=document.createElement('link');l.rel='stylesheet';l.href=href;document.head.appendChild(l);}
function toast(m){if(window.NexusToast)return window.NexusToast(m);const el=document.getElementById('toastTxt');if(el){el.textContent=m;const t=document.getElementById('toast');t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),3200);}}
const store={get(k){try{return JSON.parse(localStorage.getItem('nexus-ai-'+k)||'null');}catch(_){return null;}},set(k,v){try{localStorage.setItem('nexus-ai-'+k,JSON.stringify(v));}catch(_){/* full: drop oldest half */try{v.msgs=v.msgs.slice(-Math.floor(v.msgs.length/2));localStorage.setItem('nexus-ai-'+k,JSON.stringify(v));}catch(__){}}}};

/* ---------- Puter ---------- */
let puterP=null;
function puter(){if(window.puter&&window.puter.ai)return Promise.resolve(window.puter);if(!puterP)puterP=loadScript(PUTER_SRC).then(()=>window.puter).catch(e=>{puterP=null;throw e;});return puterP;}
function signedIn(){try{return !!(window.puter&&window.puter.auth&&window.puter.auth.isSignedIn());}catch(_){return false;}}
const modelCache={};
async function pickModel(fam){
  if(modelCache[fam])return modelCache[fam];
  const c=store.get('models');if(c&&c.t>Date.now()-864e5&&c[fam])return modelCache[fam]=c[fam];
  let best=null;
  try{const p=await puter();const list=await p.ai.listModels();let top=-1;
    for(const m of list||[]){const id=String(m.id||'');const r=id.match(/^claude-(opus|sonnet)-(\d+)(?:-(\d{1,2}))?$/);if(!r)continue;
      const v=+r[2]+(r[3]?+r[3]/100:0)+(r[1]===fam?100:0);if(v>top){top=v;best=id;}}
  }catch(_){}
  best=best||FALLBACK[fam][0];modelCache[fam]=best;const o=store.get('models')||{};o.t=Date.now();o[fam]=best;store.set('models',o);return best;
}
const prettyModel=id=>String(id||'').replace(/^claude-/,'Claude ').replace(/-(\d+)-(\d+)$/,' $1.$2').replace(/-(\d+)$/,' $1').replace(/(opus|sonnet)/,s=>s[0].toUpperCase()+s.slice(1));
async function doSignIn(){/* call straight from a click: the sign-in window is a popup */
  try{if(!window.puter||!window.puter.auth)await puter();if(signedIn())return null;await window.puter.auth.signIn({attempt_temp_user_creation:true});return null;}catch(e){return e||{};}}
function signInErr(e){const c=String(e&&(e.error||e.code||e.message)||e||'');
  if(!window.puter)return T('Chưa tải được AI. Kiểm tra mạng rồi thử lại.','Couldn\'t load the AI. Check your connection and try again.');
  const inApp=/FBAN|FBAV|Instagram|Zalo|TikTok|Messenger|Line\//i.test(navigator.userAgent);
  if(inApp)return T('Mở Nexus bằng Chrome hoặc Safari để bật AI (trình duyệt trong app này chặn cửa sổ đăng nhập).','Open Nexus in Chrome or Safari to turn on the AI (this in-app browser blocks the sign-in window).');
  if(/popup/i.test(c))return T('Trình duyệt chặn cửa sổ đăng nhập. Cho phép cửa sổ bật lên (pop-up) cho trang này rồi bấm lại.','The browser blocked the sign-in window. Allow pop-ups for this site and press again.');
  if(/closed|cancel/i.test(c))return T('Cửa sổ đăng nhập đã bị đóng. Bấm lại để thử nhé.','The sign-in window was closed. Press again to retry.');
  return T('Chưa bật được AI. Bấm lại để thử.','Couldn\'t turn on the AI. Press again to retry.')+(c?' ('+c.slice(0,60)+')':'');}
function errText(e){const s=String((e&&(e.code||e.message||(typeof e.error==='string'?e.error:e.error&&(e.error.message||e.error.code))))||e||'');
  if(/insufficient|402|funds|quota|limit/i.test(s))return T('Hết lượt miễn phí tháng này của tài khoản Puter.','This Puter account\'s free allowance for the month is used up.');
  if(/moderat|flagged|policy|safety/i.test(s))return T('Nội dung này không được phép. Thử mô tả khác nhé.','That content isn\'t allowed. Try a different description.');
  return T('Không tạo được. Thử lại.','Couldn\'t make it. Try again.')+(s&&s!=='[object Object]'?' ('+s.slice(0,80)+')':'');}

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
function splitTags(text){const media=[];const clean=text.replace(TAG,(_,k,p)=>{media.push({k:/video/i.test(k)?'vid':'img',p:p.trim()});return '';}).replace(/\[\[[^\]]*$/,'').replace(/\n{3,}/g,'\n\n').trim();return{clean,media};}
const speakable=t=>splitTags(t).clean.replace(/\$\$?([^$]+)\$\$?/g,'$1').replace(/[*_#`>|]/g,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu,'').trim();

/* ---------- styles ---------- */
const css=`
#vaiRoot,.vai-voice{--st1:#7ad7ff;--st2:#4d7cff;--fn1:#ff8fd8;--fn2:#9b6bff}
.vai-home{max-width:1040px;margin:0 auto;padding:6px 0 30px}
.vai-home .lede{max-width:640px}
.vai-picks{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:22px}
@media(max-width:760px){.vai-picks{grid-template-columns:1fr}}
.vai-pick{position:relative;overflow:hidden;display:grid;gap:12px;align-content:start;padding:24px;cursor:pointer;text-align:left;color:inherit;font:inherit;transition:transform .18s,border-color .18s}
.vai-pick:hover{transform:translateY(-3px);border-color:rgba(255,255,255,.2)}
.vai-pick::before{content:"";position:absolute;inset:-40% -20% auto auto;width:300px;height:300px;border-radius:50%;filter:blur(60px);opacity:.28;pointer-events:none}
.vai-pick.study::before{background:radial-gradient(var(--st1),var(--st2))}
.vai-pick.fun::before{background:radial-gradient(var(--fn1),var(--fn2))}
.vai-pick h2{font-size:30px}.vai-pick .tag{font:600 12px var(--body);letter-spacing:.08em;text-transform:uppercase;opacity:.75}
.vai-pick p{margin:0;color:var(--mfg)}
.vai-feat{display:flex;flex-wrap:wrap;gap:6px}.vai-feat span{font-size:12px;padding:4px 10px;border-radius:99px;background:rgba(255,255,255,.06);border:1px solid var(--line)}
.vai-pick .btn{justify-self:start;margin-top:6px}
.vai-orb{width:58px;height:58px;border-radius:50%;flex:none;position:relative;box-shadow:0 0 30px -6px var(--g1)}
.vai-orb::after{content:"";position:absolute;inset:18%;border-radius:50%;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.95),rgba(255,255,255,.15) 45%,transparent 70%)}
.vai-orb.study{--g1:var(--st1);background:conic-gradient(from 200deg,var(--st1),var(--st2),#9ff3e0,var(--st1))}
.vai-orb.fun{--g1:var(--fn1);background:conic-gradient(from 20deg,var(--fn1),var(--fn2),#ffd36e,var(--fn1))}
.vai-orb.sm{width:34px;height:34px}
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
.vai-att{display:flex;gap:8px;align-items:center;padding:4px 6px}.vai-att img{width:54px;height:54px;object-fit:cover;border-radius:9px}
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

/* ---------- home ---------- */
function home(){
  stopAll();
  root.innerHTML='';
  root.appendChild(h(`<div class="vai-home">
    <div class="head"><span class="eyebrow"><span>✦</span> Trợ lý AI</span><div class="head-row"><div style="display:grid;gap:8px"><h1>The 7-Vault</h1><p class="lede">Hai trợ lý AI cho học sinh: một bạn gia sư IB giảng bài và cho đáp án, một bạn vui tính để tạo ảnh, video và gọi nói chuyện mỗi ngày.</p></div></div></div>
    <div class="vai-picks">
      <button type="button" class="card vai-pick study" data-bot="atlas">
        <div style="display:flex;gap:14px;align-items:center"><span class="vai-orb study"></span><div><span class="tag">Gia sư IB · MYP · DP</span><h2>Altas</h2></div></div>
        <p>Giảng dễ hiểu, cho đáp án rõ ràng, chấm bài theo rubric IB. Chụp ảnh bài tập gửi lên là giải được.</p>
        <div class="vai-feat"><span>Giải bài từng bước</span><span>Đáp án + cách làm</span><span>Chấm theo rubric</span><span>Gửi ảnh bài tập</span></div>
        <span class="btn btn-lime">Bắt đầu học</span>
      </button>
      <button type="button" class="card vai-pick fun" data-bot="lumi">
        <div style="display:flex;gap:14px;align-items:center"><span class="vai-orb fun"></span><div><span class="tag">Bạn thân vui tính</span><h2>Lumi</h2></div></div>
        <p>Tạo ảnh, tạo video, tám chuyện mỗi ngày. Bấm gọi để nói chuyện bằng giọng thật.</p>
        <div class="vai-feat"><span>Tạo ảnh</span><span>Tạo video</span><span>Gọi bằng giọng nói</span><span>Tám chuyện</span></div>
        <span class="btn btn-lime">Bắt đầu tám</span>
      </button>
    </div></div>`));
  root.querySelectorAll('[data-bot]').forEach(b=>b.addEventListener('click',()=>{location.hash='vault';open(b.dataset.bot);}));
  puter().catch(()=>{});
}

/* ---------- chat ---------- */
let cur=null; // {id,bot,data,els,busy,abort}
function open(id){
  stopAll();
  const bot=BOTS[id];const data=store.get(id)||{msgs:[],prog:'MYP'};
  const study=bot.hue==='study';
  root.innerHTML='';
  const el=h(`<div class="vai-chat ${bot.hue}">
    <div class="vai-top">
      <button class="btn btn-ghost btn-sm" type="button" data-a="back"><span>‹</span> Quay lại</button>
      <span class="vai-orb sm ${bot.hue}"></span>
      <div class="who"><b>${bot.name}</b><small data-r="model">${study?'Gia sư IB · MYP · DP':'Bạn thân vui tính'}</small></div>
      ${study?`<div class="vai-seg" role="group" aria-label="Chương trình" data-r="prog">${['MYP','DP','IGCSE','Khác'].map(p=>`<button type="button" data-p="${p}" aria-pressed="${data.prog===p}">${p}</button>`).join('')}</div>`:`<button class="vai-call" type="button" data-a="call"><span>📞</span> Gọi Lumi</button>`}
      <button class="btn btn-ghost btn-sm" type="button" data-a="new" title="Cuộc trò chuyện mới"><span>＋</span> Mới</button>
    </div>
    <div class="vai-msgs" data-r="msgs"></div>
    <div class="vai-comp" data-r="comp">
      <div class="vai-att" data-r="att" hidden></div>
      <textarea rows="1" data-r="in" placeholder="${study?'Hỏi Altas bất cứ bài nào...':'Nhắn cho Lumi...'}"></textarea>
      <div class="bar">
        <button class="vai-ib" type="button" data-a="attach" title="Đính kèm ảnh" aria-label="Đính kèm ảnh">📎</button>
        ${study?'':`<button class="vai-mode" type="button" data-m="img" aria-pressed="false"><span>🎨</span> Tạo ảnh</button><button class="vai-mode" type="button" data-m="vid" aria-pressed="false"><span>🎬</span> Tạo video</button>`}
        <button class="vai-send" type="button" data-a="send" aria-label="Gửi" title="Gửi">↑</button>
      </div>
      <input type="file" accept="image/*" data-r="file" hidden>
    </div>
    <div class="vai-note">AI có thể sai. Kiểm tra lại các bước quan trọng.</div>
  </div>`);
  root.appendChild(el);
  const q=s=>el.querySelector('[data-r="'+s+'"]');
  cur={id,bot,data,el,msgs:q('msgs'),inp:q('in'),att:q('att'),file:q('file'),send:el.querySelector('[data-a=send]'),busy:false,abort:false,img:null,mode:null};
  pickModel(bot.fam).then(m=>{if(cur&&cur.id===id){cur.model=m;q('model').textContent=(study?T('Gia sư IB','IB tutor'):T('Bạn thân','Best friend'))+' · '+prettyModel(m);}}).catch(()=>{});
  el.querySelector('[data-a=back]').onclick=home;
  el.querySelector('[data-a=new]').onclick=()=>{if(cur.busy)cur.abort=true;cur.data.msgs=[];save();renderAll();toast(T('Đã xoá cuộc trò chuyện','Chat cleared'));};
  if(study)q('prog').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(!b)return;cur.data.prog=b.dataset.p;q('prog').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));save();});
  else{el.querySelector('[data-a=call]').onclick=startCall;
    el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{cur.mode=cur.mode===b.dataset.m?null:b.dataset.m;el.querySelectorAll('[data-m]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.m===cur.mode)));
      cur.inp.placeholder=cur.mode==='img'?T('Mô tả ảnh bạn muốn...','Describe the image you want...'):cur.mode==='vid'?T('Mô tả video bạn muốn...','Describe the video you want...'):T('Nhắn cho Lumi...','Message Lumi...');cur.inp.focus();});}
  el.querySelector('[data-a=attach]').onclick=()=>cur.file.click();
  cur.file.onchange=()=>{const f=cur.file.files[0];cur.file.value='';if(f)attach(f);};
  cur.inp.addEventListener('paste',e=>{const it=[...(e.clipboardData||{}).items||[]].find(i=>i.type.startsWith('image/'));if(it){e.preventDefault();attach(it.getAsFile());}});
  cur.inp.addEventListener('input',grow);
  cur.inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();submit();}});
  cur.send.onclick=()=>{if(cur.busy){cur.abort=true;return;}submit();};
  renderAll();
  if(!matchMedia('(pointer:coarse)').matches)setTimeout(()=>cur&&cur.inp.focus(),50);
}
function grow(){const t=cur.inp;t.style.height='auto';t.style.height=Math.min(200,t.scrollHeight)+'px';}
function save(){if(!cur)return;const d={prog:cur.data.prog,voice:cur.data.voice,msgs:cur.data.msgs.slice(-60).map(m=>({r:m.r,t:m.t,img:m.img?1:0,media:m.media&&m.media.map(x=>({k:x.k,p:x.p,src:x.src||null,err:x.src?null:(x.err||(x.k==='vid'?T('Video đã hết hạn','The video has expired'):T('Ảnh đã hết hạn','The image has expired')))}))}))};store.set(cur.id,d);}
function attach(f){if(!/^image\//.test(f.type))return;const r=new FileReader();r.onload=()=>{shrink(r.result,1600).then(u=>{cur.img=u;cur.att.hidden=false;cur.att.innerHTML='';const im=new Image();im.src=u;const x=h(`<button class="vai-ib" type="button" title="Bỏ ảnh" aria-label="Bỏ ảnh">✕</button>`);x.onclick=()=>{cur.img=null;cur.att.hidden=true;cur.att.innerHTML='';};cur.att.append(im,x);});};r.readAsDataURL(f);}
function shrink(url,max){return new Promise(ok=>{const im=new Image();im.onload=()=>{const s=Math.min(1,max/Math.max(im.width,im.height));if(s===1&&url.length<1.5e6)return ok(url);const c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);ok(c.toDataURL('image/jpeg',.86));};im.onerror=()=>ok(url);im.src=url;});}

function scrollEnd(force){const m=cur.msgs;if(force||m.scrollHeight-m.scrollTop-m.clientHeight<160)m.scrollTop=m.scrollHeight;}
function renderAll(){
  const m=cur.msgs;m.innerHTML='';
  if(!signedIn()&&!window.__vaiSkipGate){m.appendChild(gate());}
  else if(!cur.data.msgs.length)m.appendChild(empty());
  cur.data.msgs.forEach((x,i)=>m.appendChild(bubble(x,i)));
  scrollEnd(true);
}
function gate(){
  const g=h(`<div class="vai-gate"><span class="vai-orb ${cur.bot.hue}" style="width:70px;height:70px"></span><h3>${cur.bot.name}</h3>
    <p class="muted">Đăng nhập Puter một lần (miễn phí) để dùng AI. Mỗi bạn có phần dùng miễn phí riêng mỗi tháng.</p>
    <button class="btn btn-lime" type="button">Bật AI miễn phí</button><p class="muted small" data-r="gs"></p></div>`);
  const b=g.querySelector('button'),st=g.querySelector('[data-r=gs]');
  b.onclick=async()=>{b.disabled=true;if(!window.puter)st.textContent=T('Đang tải AI...','Loading AI...');
    const e=await doSignIn();b.disabled=false;
    if(signedIn()){renderAll();cur.inp.focus();}else st.textContent=signInErr(e);};
  if(!window.puter)puter().catch(()=>{st.textContent=T('Chưa tải được AI. Kiểm tra mạng rồi thử lại.','Couldn\'t load the AI. Check your connection and try again.');});
  return g;
}
function empty(){
  const study=cur.bot.hue==='study';
  const sugs=study?['Giải thích 4 tiêu chí A–D môn Science MYP','Giải bài trong ảnh từng bước','Chấm thử đoạn essay theo rubric','Lên dàn ý IA Math AA']:['Vẽ con mèo phi hành gia trên sao Hỏa','Làm video cá voi bay qua thành phố','Kể chuyện cười đi','Hôm nay chán quá, nói chuyện với mình đi'];
  const e=h(`<div class="vai-empty"><span class="vai-orb ${cur.bot.hue}"></span><h3>${study?T('Hôm nay học gì nào?','What are we studying today?'):T('Hế lô! Nay có gì vui không?','Heyy! What\'s up today?')}</h3>
    <p>${study?T('Hỏi bài, gửi ảnh đề, hoặc dán bài viết để Altas chấm.','Ask a question, send a photo of the task, or paste your writing for Altas to mark.'):T('Nhắn gì cũng được, hoặc bảo Lumi vẽ ảnh, làm video.','Say anything, or ask Lumi to draw a picture or make a video.')}</p>
    <div class="vai-sugs">${sugs.map(s=>`<button type="button">${esc(s)}</button>`).join('')}</div></div>`);
  e.querySelectorAll('.vai-sugs button').forEach((b,i)=>b.onclick=()=>{if(study&&i===1){cur.file.click();cur.inp.value=T('Giải giúp mình bài trong ảnh, từng bước nhé.','Please solve the problem in this photo step by step.');grow();return;}cur.inp.value=b.textContent;submit();});
  return e;
}
function bubble(x,i){
  if(x.r==='u'){const b=h(`<div class="vai-m u"><div class="b"></div></div>`);const inner=b.firstChild;
    if(x.imgUrl){const im=new Image();im.className='uimg';im.src=x.imgUrl;inner.appendChild(im);}else if(x.img)inner.appendChild(h(`<div class="muted small">🖼 ${T('Ảnh đính kèm','Attached photo')}</div>`));
    inner.appendChild(document.createTextNode(x.t));return b;}
  const b=h(`<div class="vai-m a"><div style="min-width:0;max-width:100%"><div class="b"></div><div class="vai-media"></div><div class="tools"></div></div></div>`);
  fillA(b,x);return b;
}
function fillA(b,x){
  const body=b.querySelector('.b'),tools=b.querySelector('.tools'),mediaEl=b.querySelector('.vai-media');
  const {clean}=splitTags(x.t||'');
  body.innerHTML=x.err?`<p class="muted">${esc(x.err)}</p>`:md(clean);
  if(!x.live)mathIn(body);
  tools.innerHTML='';
  if(!x.live&&clean){
    const cp=h(`<button type="button">${T('⧉ Chép','⧉ Copy')}</button>`);cp.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText(clean).then(()=>{cp.textContent=T('✓ Đã chép','✓ Copied');setTimeout(()=>cp.textContent=T('⧉ Chép','⧉ Copy'),1500);});};
    const ls=h(`<button type="button">${T('🔊 Nghe','🔊 Listen')}</button>`);ls.onclick=()=>speak(speakable(clean),null,ls);
    tools.append(cp,ls);}
  if(!mediaEl.dataset.done&&x.media&&x.media.length){mediaEl.dataset.done=1;x.media.forEach(md_=>mediaEl.appendChild(mediaBox(md_)));}
}
function mediaBox(m){
  const box=h(`<div></div>`);
  const show=()=>{box.innerHTML='';
    if(m.src){const el=m.k==='vid'?Object.assign(document.createElement('video'),{src:m.src,controls:true,playsInline:true,loop:true,preload:'metadata'}):Object.assign(new Image(),{src:m.src,alt:m.p,loading:'lazy'});
      el.onerror=()=>{m.src=null;m.err=m.k==='vid'?T('Video đã hết hạn','The video has expired'):T('Ảnh đã hết hạn','The image has expired');save();show();};
      const row=h(`<div class="row"><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" download><span>⤓</span> Tải về</a><button class="btn btn-ghost btn-sm" type="button"><span>↻</span> Tạo lại</button></div>`);
      row.querySelector('a').href=m.src;row.querySelector('button').onclick=()=>gen();box.append(el,row);
      if(m.k==='vid')el.addEventListener('loadeddata',()=>el.play().catch(()=>{}),{once:true});
      return;}
    if(m.err){const p=h(`<div class="ph err ${m.k==='vid'?'v':''}"><div>${esc(m.err)}<br><br><button class="btn btn-ghost btn-sm" type="button"><span>↻</span> Tạo lại</button></div></div>`);p.querySelector('button').onclick=()=>gen();box.appendChild(p);return;}
    box.appendChild(h(`<div class="ph ${m.k==='vid'?'v':''}"><div>${m.k==='vid'?T('Đang làm video, chờ khoảng 1 phút...','Making the video, about 1 minute...'):T('Đang vẽ ảnh...','Drawing the image...')}</div></div>`));};
  const gen=async()=>{m.src=null;m.err=null;show();
    try{const p=await puter();let out;
      if(m.k==='vid'){try{out=await p.ai.txt2vid(m.p,{seconds:5,size:'720p'});}catch(e){if(/insufficient|moder|flag/i.test(String(e&&(e.code||e.message))))throw e;out=await p.ai.txt2vid(m.p,{model:'kling-4.0-flash',seconds:5});}}
      else{try{out=await p.ai.txt2img(m.p,{model:'gpt-image-2.6-flare',quality:'medium'});}catch(e){if(/insufficient|moder|flag/i.test(String(e&&(e.code||e.message))))throw e;out=await p.ai.txt2img(m.p);}}
      m.src=out&&(out.src||String(out));}
    catch(e){m.err=errText(e);}
    save();show();scrollEnd();};
  show();
  if(!m.src&&!m.err&&!m.started){m.started=1;gen();}
  return box;
}

/* ---------- sending ---------- */
function history(extraSys){
  const sys=cur.bot.sys(!!extraSys)+(cur.bot.hue==='study'?`\n\nThe student's current programme: ${cur.data.prog==='Khác'?'not specified':cur.data.prog}. Tailor criteria and examples to it.`:'')+`\nThe app's interface language right now: ${EN()?'English':'Vietnamese'}.`;
  const msgs=[{role:'system',content:sys}];
  const recent=cur.data.msgs.filter(m=>!m.err).slice(-24);
  recent.forEach((m,i)=>{
    const text=m.r==='a'?(m.t||'')+(m.media&&m.media.length?'\n'+m.media.map(x=>'['+(x.k==='vid'?'video':'image')+' made: '+x.p+']').join('\n'):''):m.t;
    if(m.r==='u'&&m.imgUrl&&i>=recent.length-3)msgs.push({role:'user',content:[{type:'image_url',image_url:{url:m.imgUrl}},{type:'text',text:text||'(image)'}]});
    else if(text)msgs.push({role:m.r==='u'?'user':'assistant',content:text});
  });
  return msgs;
}
async function ask(onText,voice){
  const p=await puter();const model=cur.model||await pickModel(cur.bot.fam);
  const tries=[model,...FALLBACK[cur.bot.fam].filter(x=>x!==model)];let lastErr;
  for(const mdl of tries.slice(0,3)){
    try{
      const resp=await p.ai.chat(history(voice),false,{model:mdl,stream:true,max_tokens:cur.bot.hue==='study'?6000:1500});
      let acc='';
      if(resp&&typeof resp[Symbol.asyncIterator]==='function'){for await(const part of resp){if(cur&&cur.abort)break;if(part&&part.type==='error')throw part;const t=part&&(part.text||(part.delta&&part.delta.text))||'';if(t){acc+=t;onText(acc);}}}
      else{acc=typeof resp==='string'?resp:(resp&&resp.message&&(Array.isArray(resp.message.content)?resp.message.content.map(c=>c.text||'').join(''):resp.message.content))||String(resp||'');onText(acc);}
      if(mdl!==cur.model){cur.model=mdl;modelCache[cur.bot.fam]=mdl;}
      return acc;
    }catch(e){lastErr=e;if(/insufficient|402|funds|moder|flag|auth|401/i.test(String(e&&(e.code||e.message))))break;}
  }
  throw lastErr;
}
async function submit(){
  if(!cur||cur.busy)return;
  let text=cur.inp.value.trim();if(!text&&!cur.img)return;
  if(!signedIn()&&!window.__vaiSkipGate){const e=await doSignIn();if(!signedIn()){renderAll();const gs=cur.msgs.querySelector('[data-r=gs]');if(gs)gs.textContent=signInErr(e);return;}renderAll();}
  if(cur.mode==='img')text=T('Tạo ảnh: ','Make an image: ')+text;else if(cur.mode==='vid')text=T('Tạo video: ','Make a video: ')+text;
  const um={r:'u',t:text,img:cur.img?1:0,imgUrl:cur.img||undefined};
  cur.inp.value='';grow();cur.img=null;cur.att.hidden=true;cur.att.innerHTML='';
  if(cur.mode){cur.mode=null;cur.el.querySelectorAll('[data-m]').forEach(x=>x.setAttribute('aria-pressed','false'));cur.inp.placeholder=T('Nhắn cho Lumi...','Message Lumi...');}
  if(!cur.data.msgs.length)cur.msgs.innerHTML='';
  cur.data.msgs.push(um);cur.msgs.appendChild(bubble(um));
  await reply();
}
async function reply(){
  const am={r:'a',t:'',live:1};cur.data.msgs.push(am);
  const b=bubble(am);b.querySelector('.b').innerHTML=`<span class="vai-dots"><i></i><i></i><i></i>&nbsp;${cur.bot.hue==='study'?T('Altas đang suy nghĩ...','Altas is thinking...'):T('Lumi đang gõ...','Lumi is typing...')}</span>`;
  cur.msgs.appendChild(b);scrollEnd(true);
  cur.busy=true;cur.abort=false;cur.send.textContent='■';cur.send.title=T('Dừng','Stop');
  const me=cur;let raf=0;
  try{await ask(t=>{am.t=t;if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(me!==cur)return;fillA(b,am);scrollEnd();});});}
  catch(e){if(!am.t)am.err=errText(e);}
  if(me!==cur)return;
  cancelAnimationFrame(raf);delete am.live;
  const {media}=splitTags(am.t||'');if(media.length)am.media=media;
  if(!am.t&&!am.err)am.err=T('Không tạo được. Thử lại.','Couldn\'t make it. Try again.');
  fillA(b,am);scrollEnd();
  cur.busy=false;cur.send.textContent='↑';cur.send.title=T('Gửi','Send');save();
  return am;
}

/* ---------- speech out ---------- */
let audioEl=null;
function stopSpeak(){if(audioEl){try{audioEl.pause();}catch(_){}audioEl=null;}if(window.speechSynthesis)speechSynthesis.cancel();}
async function speak(text,onEnd,btn){
  stopSpeak();if(!text){onEnd&&onEnd();return;}text=text.slice(0,2900);
  const done=()=>{if(btn)btn.textContent=T('🔊 Nghe','🔊 Listen');onEnd&&onEnd();};
  if(btn)btn.textContent='…';
  const male=cur&&cur.data.voice==='m';
  try{const p=await puter();
    const a=await p.ai.txt2speech(text,{provider:'openai',model:'gpt-4o-mini-tts',voice:male?'ash':'coral',response_format:'mp3',
      instructions:cur&&cur.bot.hue==='study'?'Speak like a calm, clear, friendly teacher. If the text is Vietnamese, use natural Southern Vietnamese pronunciation.':'Speak like a cheerful, warm, playful teenage best friend, lively and natural, smiling while talking. If the text is Vietnamese, use natural Southern Vietnamese pronunciation.'});
    audioEl=a;a.onended=()=>{if(audioEl===a)audioEl=null;done();};a.onerror=()=>{fallbackTTS(text,done,male);};
    await a.play();if(btn)btn.textContent=T('■ Dừng','■ Stop');if(btn)btn.onclick=()=>{stopSpeak();done();btn.onclick=()=>speak(text,null,btn);};
  }catch(_){fallbackTTS(text,done,male);}
}
function fallbackTTS(text,done,male){
  if(!window.speechSynthesis){done();return;}
  const u=new SpeechSynthesisUtterance(text);const vi=/[À-ỹđĐ]/.test(text);u.lang=vi?'vi-VN':'en-US';
  const vs=speechSynthesis.getVoices().filter(v=>v.lang&&v.lang.toLowerCase().startsWith(vi?'vi':'en'));if(vs.length)u.voice=vs.find(v=>/natural|online|neural/i.test(v.name))||vs[0];
  u.rate=1.05;u.pitch=male?.9:1.1;u.onend=done;u.onerror=done;speechSynthesis.speak(u);
}

/* ---------- voice call (Lumi) ---------- */
let call=null;
async function startCall(){
  if(!signedIn()&&!window.__vaiSkipGate){const e=await doSignIn();if(!signedIn()){renderAll();const gs=cur.msgs.querySelector('[data-r=gs]');if(gs)gs.textContent=signInErr(e);return;}renderAll();}
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const ov=h(`<div class="vai-voice" data-s="idle">
    <div class="st" data-r="st">Lumi</div>
    <button class="vai-big" type="button" aria-label="Bấm vào vòng tròn để nói"></button>
    <div class="sub" data-r="sub">Bấm vào vòng tròn để nói</div>
    <div class="row"><div class="vai-seg" data-r="vc"><button type="button" data-v="f">Giọng nữ</button><button type="button" data-v="m">Giọng nam</button></div></div>
    <div class="row"><button class="btn btn-ghost" type="button" data-a="mute">Tắt mic</button><button class="end" type="button" data-a="end">Kết thúc</button></div>
  </div>`);
  document.body.appendChild(ov);
  const st=ov.querySelector('[data-r=st]'),sub=ov.querySelector('[data-r=sub]'),vc=ov.querySelector('[data-r=vc]');
  const setVoice=()=>vc.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===(cur.data.voice||'f'))));setVoice();
  vc.onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;cur.data.voice=b.dataset.v;setVoice();save();};
  call={ov,SR,rec:null,muted:false,state:'idle',misses:0};
  const set=(s,line)=>{call.state=s;ov.dataset.s=s;st.textContent=s==='listen'?T('Đang nghe...','Listening...'):s==='think'?T('Đang nghĩ...','Thinking...'):s==='speak'?T('Đang nói...','Speaking...'):'Lumi';if(line!==undefined)sub.textContent=line;};
  call.set=set;
  const listen=()=>{
    if(!call||call.muted)return set('idle',T('Bấm vào vòng tròn để nói','Tap the circle to talk'));
    if(!SR){set('idle',T('Trình duyệt này chưa hỗ trợ nghe giọng nói. Dùng Chrome hoặc Safari nhé.','This browser can\'t listen to speech yet. Try Chrome or Safari.'));return;}
    const r=new SR();call.rec=r;r.lang=EN()?'en-US':'vi-VN';r.interimResults=true;r.continuous=false;r.maxAlternatives=1;
    let fin='',heard='';set('listen','');
    r.onresult=e=>{let it='';for(let i=e.resultIndex;i<e.results.length;i++){const tx=e.results[i][0].transcript;if(e.results[i].isFinal)fin+=tx;else it+=tx;}heard=(fin+it).trim();sub.textContent=heard;};
    r.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){call.muted=true;set('idle',T('Cần cho phép micro để gọi.','Allow the microphone to call.'));}};
    r.onend=()=>{if(!call||call.rec!==r)return;call.rec=null;const said=(fin||heard).trim();
      if(said){call.misses=0;think(said);}else if(!call.muted&&call.state==='listen'){if(++call.misses<4)listen();else set('idle',T('Bấm vào vòng tròn để nói','Tap the circle to talk'));}};
    try{r.start();}catch(_){set('idle',T('Bấm vào vòng tròn để nói','Tap the circle to talk'));}
  };
  const think=async said=>{
    set('think',said);
    const um={r:'u',t:said};if(!cur.data.msgs.length)cur.msgs.innerHTML='';cur.data.msgs.push(um);cur.msgs.appendChild(bubble(um));
    const am={r:'a',t:'',live:1};cur.data.msgs.push(am);const b=bubble(am);cur.msgs.appendChild(b);scrollEnd(true);
    cur.busy=true;cur.abort=false;
    try{await ask(t=>{am.t=t;},true);}catch(e){if(!am.t)am.err=errText(e);}
    delete am.live;const {media,clean}=splitTags(am.t||'');if(media.length)am.media=media;
    fillA(b,am);scrollEnd();cur.busy=false;save();
    if(!call)return;
    if(am.err){set('idle',am.err);return;}
    set('speak',clean);
    speak(speakable(am.t),()=>{if(call&&call.state==='speak')listen();});
  };
  call.listen=listen;
  ov.querySelector('.vai-big').onclick=()=>{
    if(call.state==='speak'){stopSpeak();listen();}
    else if(call.state==='listen'){try{call.rec&&call.rec.stop();}catch(_){}}
    else if(call.state==='idle'){call.muted=false;ov.querySelector('[data-a=mute]').textContent=T('Tắt mic','Mute');call.misses=0;listen();}
  };
  ov.querySelector('[data-a=mute]').onclick=e=>{call.muted=!call.muted;e.target.textContent=call.muted?T('Bật mic','Unmute'):T('Tắt mic','Mute');if(call.muted){const r=call.rec;call.rec=null;try{r&&r.abort();}catch(_){}if(call.state==='listen')set('idle',T('Bấm vào vòng tròn để nói','Tap the circle to talk'));}else if(call.state==='idle')listen();};
  ov.querySelector('[data-a=end]').onclick=endCall;
  // greet, then listen
  set('speak',T('Alo! Lumi nghe nè 😄','Hey! Lumi here 😄'));
  speak(T('Alo! Lumi nghe nè. Nay có gì kể mình nghe đi!','Hey! Lumi here. Tell me what\'s up!'),()=>{if(call&&call.state==='speak')listen();});
}
function endCall(){if(!call)return;const c=call;call=null;stopSpeak();try{c.rec&&c.rec.abort();}catch(_){}c.ov.remove();if(cur)cur.busy=false;}
function stopAll(){endCall();stopSpeak();if(cur){cur.abort=true;cur=null;}}

/* ---------- boot ---------- */
window.addEventListener('nexus-lang',()=>{if(cur){const id=cur.id;open(id);}else home();});
window.addEventListener('hashchange',()=>{if(location.hash!=='#vault'){endCall();stopSpeak();}});
window.NexusVaultAI={home,open,_dbg:{get cur(){return cur;},md,splitTags,pickModel,BOTS,speakable}};
home();
})();
