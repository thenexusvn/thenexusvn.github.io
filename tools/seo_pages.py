"""Writes the pages Google can find: /solaria/, /rim-rush/, /last-zone/, /desky/ and sitemap.xml.
The app itself is one page (#hash views), which Google sees as a single address, so each game has its own small page here.
Edit PAGES, then run: python3 tools/seo_pages.py"""
import os,json,html,datetime
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S='https://thenexusvn.github.io/'
# every text is (English, Vietnamese): English is what is in the file (Google reads that), Vietnamese sits in data-vi and the button swaps it
PAGES=[
 dict(slug='solaria',name='Solaria',color='#ff9d3c',img='solaria.jpg',alt=('The seaside city in Solaria: Ferris wheel, hotel and streets','Thành phố biển trong game Solaria: vòng quay, khách sạn và đường phố'),
  title=('Nexus Solaria - Free 3D open-world browser game','Nexus Solaria - Game thế giới mở 3D chơi miễn phí trên web'),
  desc=('Solaria is a free 3D open-world game by Nexus that runs in your browser: drive, explore a seaside city, follow the story or play online with others. No download.','Solaria là game thế giới mở 3D của Nexus, chơi ngay trên trình duyệt: lái xe, khám phá thành phố biển, chơi cốt truyện hoặc chơi chung online. Không cần tải.'),
  lede=('A seaside city with day and night, where you drive, explore and live your own way.','Thành phố biển có ngày và đêm, để bạn tự do lái xe, khám phá và sống theo cách của mình.'),
  li=[('Drive around the city, listen to the radio, go to the beach and walk inside buildings.','Lái xe quanh thành phố, nghe radio, ra bãi biển và đi vào bên trong các toà nhà.'),('Story mode: Joseph comes back to Solaria to find out the truth about his father’s garage.','Chế độ cốt truyện: Joseph trở về Solaria và đi tìm sự thật về garage của bố.'),('Online mode: everyone on the site joins the same city.','Chơi chung online: mọi người trên web vào cùng một thành phố.'),('A resort island, an airport, a hotel, and houses and cars to buy in the game.','Có đảo nghỉ dưỡng, sân bay, khách sạn, nhà và xe để mua trong game.'),('Pick the graphics level that suits your device.','Chọn mức đồ hoạ hợp với máy của bạn.')]),
 dict(slug='rim-rush',name='Rim Rush',color='#ff8a3c',img='rim-rush.jpg',alt=('A 3D basketball match in Rim Rush','Trận bóng rổ 3D trong game Rim Rush'),
  title=('Nexus Rim Rush - Free 3D basketball browser game','Nexus Rim Rush - Game bóng rổ 3D chơi miễn phí trên web'),
  desc=('Rim Rush is a free 3D basketball game by Nexus: play 1v1, 2v2, 3v3 or 5v5 against bots, or go online with friends. Runs in your browser, no download.','Rim Rush là game bóng rổ 3D của Nexus: đấu 1v1, 2v2, 3v3, 5v5 với máy hoặc chơi online cùng bạn bè. Chơi ngay trên trình duyệt, không cần tải.'),
  lede=('3D basketball in six-minute matches. One tap and you are on the court.','Bóng rổ 3D, mỗi trận 6 phút, vào sân chỉ với một lần bấm.'),
  li=[('Play solo in 1v1, 2v2, 3v3 and 5v5, with 4 difficulty levels.','Chơi đơn 1v1, 2v2, 3v3 và 5v5 với 4 mức độ khó.'),('Play 1v1, 2v2 and 3v3 online with friends.','Chơi online 1v1, 2v2, 3v3 với bạn bè.'),('10 free players, with dunks, layups, spins and many other moves.','10 cầu thủ miễn phí, có úp rổ, lên rổ, xoay người và nhiều động tác khác.'),('An MVP after every match.','Có MVP sau mỗi trận.'),('Touch controls made for phones and iPads.','Nút bấm riêng cho điện thoại và iPad.')]),
 dict(slug='last-zone',name='Last Zone',color='#7fd0ff',img='last-zone-2.jpg',alt=('Houses and trees on the island in Last Zone','Nhà và cây trên đảo trong game Last Zone'),
  title=('Nexus Last Zone - Free 3D battle royale browser game','Nexus Last Zone - Game sinh tồn 3D chơi miễn phí trên web'),
  desc=('Last Zone is a free 3D battle royale game by Nexus: parachute onto the island, gear up, drive, stay in the zone and take Top 1. Runs in your browser, no download.','Last Zone là game sinh tồn 3D của Nexus: nhảy dù xuống đảo, nhặt đồ, lái xe, chạy bo và giành Top 1. Chơi ngay trên trình duyệt, không cần tải.'),
  lede=('Parachute onto the island, gear up, stay in the zone and be the last one standing.','Nhảy dù xuống đảo, nhặt đồ, chạy bo và là người trụ lại cuối cùng.'),
  li=[('4 modes, from Easy to Nightmare.','4 chế độ từ Dễ tới Ác mộng.'),('Pick up gear and armour, and drive around the island.','Nhặt trang bị và giáp, lái xe quanh đảo.'),('A hit only knocks people out. There is no blood.','Trúng đạn chỉ bị ngất, không có máu.'),('A lobby and gun skins.','Có sảnh chờ và skin súng.'),('Play solo against bots and start right away.','Chơi đơn với bot, vào trận được ngay.')]),
 dict(slug='desky',name='Desky',color='#8f7bff',img='desky-en.jpg',img_vi='desky.jpg',alt=('The 10 mini games in Desky','Danh sách 10 game nhỏ trong Desky'),
  title=('Nexus Desky - 10 free mini games in your browser','Nexus Desky - 10 game nhỏ chơi miễn phí trên web'),
  desc=('Desky is a set of 10 light 2D games by Nexus: flying, running, racing, bubble shooter, snake, brick breaker, tower stacking, number merge and more. Free, no download.','Desky là bộ 10 game 2D nhẹ của Nexus: ong bay, khủng long, đua xe, bắn bi, rắn săn mồi, phá gạch, xếp tháp, ghép số... Máy yếu vẫn chơi được, không cần tải.'),
  lede=('10 light, smooth 2D games for a few spare minutes. Older computers can run them too.','10 game 2D nhẹ và mượt để giải trí vài phút. Máy yếu vẫn chơi được.'),
  li=[('Buzzy Bee, Baby Dino, Lane Racer, Marble Pop and Bubble Drop.','Ong Bay, Khủng Long Con, Đua Xe 2D, Bắn Bi và Thả Bóng.'),('Snack Snake, Brick Smash, Tower Stack, Number Merge and Star Blaster.','Rắn Săn Mồi, Phá Gạch, Xếp Tháp, Ghép Số và Bắn Thiên Thạch.'),('A leaderboard of real players for every game.','Bảng xếp hạng người chơi thật cho từng game.'),('Daily missions and lots of skins.','Có nhiệm vụ mỗi ngày và nhiều skin.')]),
]
e=html.escape
CSS='''*{box-sizing:border-box}body{margin:0;background:#08090c;color:#f4f5f9;font:17px/1.65 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
.w{max-width:860px;margin:0 auto;padding:22px 20px 48px}a{color:#c1f354}header{display:flex;align-items:center;justify-content:space-between;gap:12px}header img{border-radius:9px}header a{display:inline-flex;align-items:center;gap:10px;color:#f4f5f9;font-weight:700;font-size:20px;text-decoration:none}
h1{font-size:clamp(30px,6vw,46px);line-height:1.15;margin:26px 0 10px;text-wrap:balance}h2{font-size:22px;margin:34px 0 8px}.lede{color:#b9bcc6;font-size:19px;margin:0 0 22px}
.pic{display:block;width:100%;height:auto;border-radius:18px}.go{display:inline-block;margin:22px 0 0;padding:14px 30px;border-radius:12px;background:#c1f354;color:#0f1405;font-weight:700;text-decoration:none}
a:focus-visible{outline:3px solid #ad8dff;outline-offset:3px}li{margin:6px 0}ul{padding-left:22px}.more{display:flex;flex-wrap:wrap;gap:8px 20px}.more a{padding:6px 0}.lang{display:flex;border:1px solid #33353f;border-radius:10px;padding:3px}.lang button{border:0;border-radius:7px;background:none;color:#b9bcc6;font:600 14px/1 inherit;font-family:inherit;padding:10px 12px;cursor:pointer}.lang button[aria-pressed=true]{background:#24262f;color:#fff}.lang button:focus-visible{outline:3px solid #ad8dff;outline-offset:2px}'''
# English unless the visitor chose Vietnamese (same localStorage key as the app; people from before the switch keep Vietnamese)
JS='''(function(){var n=document.querySelectorAll('[data-vi]'),en=[],t=document.title,im=document.querySelector('.pic'),ims=im.getAttribute('src'),alt=im.alt,l='en';n.forEach(function(x){en.push(x.textContent)});
function set(v){document.documentElement.lang=v;n.forEach(function(x,i){x.textContent=v==='vi'?x.getAttribute('data-vi'):en[i]});document.title=v==='vi'?im.dataset.title:t;im.alt=v==='vi'?im.dataset.alt:alt;var s=v==='vi'&&im.dataset.src||ims;if(im.getAttribute('src')!==s)im.setAttribute('src',s);
document.querySelectorAll('[data-lang]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.lang===v))})}
try{l=localStorage.getItem('nexus-lang')||(localStorage.getItem('nexus-onb-v1')?'vi':'en')}catch(_){}if(l==='vi')set('vi');
document.querySelector('.lang').onclick=function(e){var b=e.target.closest('[data-lang]');if(!b)return;try{localStorage.setItem('nexus-lang',b.dataset.lang)}catch(_){}set(b.dataset.lang)};})();'''
def tx(tag,p,attr=''):
    return f'<{tag}{attr} data-vi="{e(p[1])}">{e(p[0])}</{tag}>'
def page(p):
    u=S+p['slug']+'/';img=S+'seo/'+p['img'];n=p['name'];T=p['title'][0];D=p['desc'][0]
    ld={'@context':'https://schema.org','@type':'VideoGame','name':p['name'],'alternateName':'Nexus '+p['name'],'url':u,'image':img,'description':D,
        'inLanguage':['en','vi'],'gamePlatform':'Web browser','applicationCategory':'Game','operatingSystem':'Any','isAccessibleForFree':True,'publisher':{'@type':'Organization','name':'Nexus','url':S}}
    more=''.join('<a href="/%s/">%s</a>'%(q['slug'],q['name']) for q in PAGES if q is not p)
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(T)}</title>
<meta name="description" content="{e(D)}">
<link rel="canonical" href="{u}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Nexus">
<meta property="og:title" content="{e(T)}">
<meta property="og:description" content="{e(D)}">
<meta property="og:url" content="{u}">
<meta property="og:image" content="{img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#08090c">
<link rel="icon" type="image/svg+xml" href="/icons/nexus.svg"><link rel="alternate icon" type="image/png" href="/icons/nexus-192.png">
<script type="application/ld+json">{json.dumps(ld,ensure_ascii=False)}</script>
<style>{CSS}h1 span{{color:{p['color']}}}</style>
</head>
<body><div class="w">
<header><a href="/"><img src="/icons/nexus-192.png" width="36" height="36" alt="">Nexus</a><div class="lang" role="group" aria-label="Language"><button type="button" data-lang="en" aria-pressed="true">English</button><button type="button" data-lang="vi" aria-pressed="false">Tiếng Việt</button></div></header>
<main>
<h1>Nexus <span>{p['name']}</span></h1>
{tx('p',p['lede'],' class="lede"')}
<img class="pic" src="/seo/{p['img']}" width="1200" height="630" alt="{e(p['alt'][0])}" data-alt="{e(p['alt'][1])}" data-title="{e(p['title'][1])}"{' data-src="/seo/'+p['img_vi']+'"' if 'img_vi' in p else ''}>
{tx('a',('Play '+n+' for free','Chơi '+n+' miễn phí'),' class="go" href="/#arena"')}
{tx('h2',('What’s in the game?','Trong game có gì?'))}
<ul>{''.join(tx('li',x) for x in p['li'])}</ul>
{tx('h2',('Where can I play?','Chơi ở đâu?'))}
{tx('p',('Open Nexus on a computer, phone or iPad, go to TheArena and choose '+n+'. There is nothing to download or install.','Mở Nexus trên máy tính, điện thoại hoặc iPad, vào mục TheArena rồi chọn '+n+'. Không cần tải hay cài đặt.'))}
{tx('h2',('More from Nexus','Game khác của Nexus'))}
<nav class="more">{more}{tx('a',('Nexus home','Trang chủ Nexus'),' href="/"')}</nav>
</main>
</div><script>{JS}</script></body>
</html>
'''
for p in PAGES:
    os.makedirs(os.path.join(root,p['slug']),exist_ok=True)
    open(os.path.join(root,p['slug'],'index.html'),'w').write(page(p))
d=datetime.date.today().isoformat()
open(os.path.join(root,'sitemap.xml'),'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{S}{x}</loc><lastmod>{d}</lastmod></url>\n' for x in ['']+[p['slug']+'/' for p in PAGES])+'</urlset>\n')
