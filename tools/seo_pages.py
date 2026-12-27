"""Writes the pages Google can find: /solaria/, /rim-rush/, /last-zone/, /desky/, /altas/, /sonicdeck/, /commshub/, /ourbi/ and sitemap.xml (with every picture, for Google Images).
Pictures: SHOTS, one line each = file seo/nexus-<name>.jpg, English caption, Vietnamese caption. Real screenshots only, no real players' data.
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

 # the parts of Nexus that are not games: go = where the button leads
 dict(slug='altas',name='Altas',color='#d79bff',app=1,go='/#vault',img='nexus-altas-ai-assistant.jpg',size=(1280,720),alt=('The Altas AI assistant in Nexus','Trợ lý AI Altas trong Nexus'),
  title=('Nexus Altas - Free AI assistant in your browser','Nexus Altas - Trợ lý AI miễn phí trên web'),
  desc=('Altas is the free AI assistant of Nexus: ask questions, search the web, have it draw a picture, or call it and talk out loud.','Altas là trợ lý AI miễn phí của Nexus: hỏi bài, tìm trên mạng, nhờ vẽ ảnh hoặc gọi để nói chuyện bằng giọng nói.'),
  lede=('The AI assistant of Nexus, for questions, pictures and a good chat.','Trợ lý AI của Nexus: hỏi bài, vẽ ảnh và trò chuyện.'),
  li=[('Ask about homework or anything else.','Hỏi bài hoặc bất cứ điều gì khác.'),('It can search the web when a question needs it.','Tự tìm trên mạng khi câu hỏi cần.'),('Ask it to draw a picture.','Nhờ vẽ ảnh.'),('Press Call Altas to talk out loud.','Bấm Gọi Altas để nói chuyện bằng giọng nói.'),('Pick from several versions, including one that runs on your own device.','Chọn giữa nhiều phiên bản, có bản chạy ngay trên máy của bạn.')]),
 dict(slug='sonicdeck',name='SonicDeck',color='#c1f354',app=1,go='/#sonicdeck',img='nexus-sonicdeck-music-player.jpg',size=(1280,720),alt=('The SonicDeck music player in Nexus','Trình phát nhạc SonicDeck trong Nexus'),
  title=('Nexus SonicDeck - Free music in your browser','Nexus SonicDeck - Nghe nhạc miễn phí trên web'),
  desc=('SonicDeck is the music area of Nexus: cai luong opera, bolero, V-Pop, rap and international hits. Listen free and post songs of your own.','SonicDeck là khu nghe nhạc của Nexus: cải lương, bolero, V-Pop, rap và nhạc quốc tế. Nghe miễn phí và đăng nhạc tự làm.'),
  lede=('Vietnamese music, world hits and songs made by the Nexus community.','Nhạc Việt, hit quốc tế và nhạc do cộng đồng Nexus tự làm.'),
  li=[('Cai luong opera, bolero, ballads, V-Pop, Vietnamese rap and phonk.','Cải lương, bolero, trữ tình, V-Pop, rap Việt và phonk.'),('International hits.','Các hit quốc tế.'),('Nexus Originals, music made for Nexus.','Nexus Originals, nhạc làm riêng cho Nexus.'),('Post up to 100 songs of your own for free.','Đăng miễn phí tới 100 bài nhạc tự làm.')]),
 dict(slug='commshub',name='CommsHub',color='#7fd0ff',app=1,go='/#commshub',img='nexus-commshub-chat.jpg',size=(1280,720),alt=('Chat channels in CommsHub','Các kênh chat trong CommsHub'),
  title=('Nexus CommsHub - Free chat, groups and video calls','Nexus CommsHub - Chat, nhóm và gọi video miễn phí'),
  desc=('CommsHub is the free chat area of Nexus: public channels, private groups, direct messages, voice and video calls with friends.','CommsHub là khu trò chuyện miễn phí của Nexus: kênh chung, nhóm riêng, nhắn tin, gọi thoại và gọi video với bạn bè.'),
  lede=('Talk with friends while you play.','Trò chuyện cùng bạn bè trong lúc chơi.'),
  li=[('Public channels for the community and for games.','Kênh chung cho cộng đồng và cho game.'),('Private groups and direct messages.','Nhóm riêng và nhắn tin trực tiếp.'),('Voice and video calls.','Gọi thoại và gọi video.'),('The #courtdraft channel for setting up real basketball games.','Kênh #courtdraft để hẹn kèo bóng rổ ngoài đời.')]),
 dict(slug='ourbi',name='Ourbi',color='#ff9ec4',go='/#ourbi',img='ourbi.jpg',alt=('Ourbi pets from baby to elder in the playroom','Các bé pet Ourbi từ lúc mới nở tới khi già trong phòng chơi'),
  where=('Open Nexus on a computer, phone or iPad and choose Ourbi. There is nothing to download or install.','Mở Nexus trên máy tính, điện thoại hoặc iPad rồi chọn Ourbi. Không cần tải hay cài đặt.'),
  title=('Nexus Ourbi - Free virtual pet game to raise with friends','Nexus Ourbi - Nuôi pet ảo cùng bạn bè miễn phí trên web'),
  desc=('Ourbi is a free 3D virtual pet game by Nexus: hatch an egg with your friends and raise one pet together, from a baby to age 200. Runs in your browser, no download.','Ourbi là game nuôi pet ảo 3D miễn phí của Nexus: cùng bạn bè ấp một quả trứng rồi nuôi chung một bé pet tới 200 tuổi. Chơi ngay trên trình duyệt, không cần tải.'),
  lede=('One pet, raised together. It only grows when at least two of you look after it.','Một bé pet, cả nhóm cùng nuôi. Phải có ít nhất hai người chăm thì bé mới lớn.'),
  li=[('Start a group chat with friends and warm the egg until it hatches.','Tạo nhóm chat với bạn bè và ấp trứng cho tới khi bé nở.'),('Feed it, bathe it, dress it up and put it to bed in its own 3D house.','Cho bé ăn, tắm, thay đồ và ru ngủ trong ngôi nhà 3D riêng.'),('5 mini games, plus 2 games to play together online.','5 game nhỏ, thêm 2 trò chơi chung online.'),('It grows from a baby to an elder and unlocks something new along the way: walks, photos, dancing, lanterns.','Bé lớn từ sơ sinh tới già, mỗi chặng mở thêm điều mới: đi dạo, chụp ảnh, nhảy múa, thả đèn trời.'),('From age 10, if only one person looks after it all day, it falls ill and needs a trip to the hospital.','Từ 10 tuổi, ngày nào chỉ có một người chăm thì bé bị bệnh và phải đi bệnh viện.')]),
]
SHOTS={
 'solaria':[('solaria-night-skyline','Solaria at night: the Ferris wheel and the Skyship Hotel','Solaria về đêm: vòng quay và khách sạn Skyship'),('solaria-lunara-island','Lunara Island, the resort island in Solaria','Đảo Lam Nguyệt, đảo nghỉ dưỡng trong Solaria'),('solaria-water-park','The water park on Lunara Island','Công viên nước trên đảo Lam Nguyệt'),('solaria-undersea-tunnel','Driving through the tunnel to the island','Lái xe qua hầm ra đảo'),('solaria-rooftop-pool','Swimming in the rooftop pool of the Skyship Hotel','Bơi ở hồ bơi trên nóc khách sạn Skyship'),('solaria-skyship-hotel-lobby','The lobby of the Skyship Hotel','Sảnh khách sạn Skyship'),('solaria-seraphine-hotel','The Séraphine hotel in the evening','Khách sạn The Séraphine buổi tối'),('solaria-beach-villas','Villas by the beach','Biệt thự bên bãi biển'),('solaria-apartment-view','An apartment with a view of the whole city','Căn hộ nhìn ra cả thành phố'),('solaria-dragon-bridge','The golden dragon bridge','Cầu rồng vàng')],
 'rim-rush':[('rim-rush-layup','Going up for a basket in the Nexus Arena','Bật lên ghi điểm ở Nexus Arena'),('rim-rush-shot-at-the-rim','A shot over two defenders','Ném bóng trước hai người phòng thủ'),('rim-rush-jump-shot','A jump shot in a 3v3 match','Nhảy ném trong trận 3v3'),('rim-rush-under-the-basket','Waiting for the rebound under the basket','Chờ bắt bóng bật bảng dưới rổ'),('rim-rush-menu','Rim Rush menu: single player, tournament, contests and online','Menu Rim Rush: chơi đơn, giải đấu, thi tài và chơi online')],
 'last-zone':[('last-zone-parachute','Parachuting down to Jade Island','Nhảy dù xuống đảo'),('last-zone-plane','The plane flies over the island at the start of a match','Máy bay bay qua đảo lúc đầu trận'),('last-zone-fishing-village','A village at the edge of the forest','Ngôi làng bên bìa rừng'),('last-zone-pine-hill','Warehouses and houses to search for gear','Nhà kho và nhà dân để tìm đồ'),('last-zone-lobby','The Last Zone lobby, where you choose the mode','Sảnh chờ Last Zone, nơi chọn chế độ')],
 'desky':[('desky-buzzy-bee','Buzzy Bee: fly through the gaps','Ong Bay: bay qua khe'),('desky-baby-dino','Baby Dino: run and jump','Khủng Long Con: chạy và nhảy'),('desky-lane-racer','Lane Racer: dodge the traffic','Đua Xe 2D: lách qua xe'),('desky-marble-pop','Marble Pop: match 3 colours','Bắn Bi: 3 viên cùng màu'),('desky-bubble-drop','Bubble Drop: merge up to 2048','Thả Bóng: ghép tới 2048'),('desky-brick-smash','Brick Smash: bounce the ball and break bricks','Phá Gạch: đỡ bóng, vỡ gạch'),('desky-number-merge','Number Merge: swipe to add numbers','Ghép Số: vuốt để cộng'),('desky-star-blaster','Star Blaster: protect the ship','Bắn Thiên Thạch: bảo vệ phi thuyền'),('desky-bee-dino-car-skins','Bee, dino and car skins','Skin ong, khủng long và xe'),('desky-snake-tower-rocket-skins','Snake, tower and rocket skins','Skin rắn, tháp và phi thuyền')],
 'ourbi':[('ourbi-egg-nest','The egg in its nest, almost ready to hatch','Quả trứng trong tổ, sắp nở'),('ourbi-kitchen','Dinner time in the kitchen','Giờ ăn trong bếp'),('ourbi-candy-rain','Candy rain, one of the 5 mini games','Mưa kẹo, một trong 5 game nhỏ'),('ourbi-street-surf','Street surf: change lanes and jump','Lướt phố: đổi làn và nhảy'),('ourbi-candy-street','A walk on Candy Street','Đi dạo ở Phố Kẹo'),('ourbi-hospital','Catching germs at the hospital','Bắt vi trùng ở bệnh viện'),('ourbi-star-hill-lanterns','Sky lanterns on Star hill','Thả đèn trời trên Đồi sao'),('ourbi-milestone-road','The milestone road the pet walks as it grows','Con đường cột mốc bé đi qua khi lớn lên')],
 'altas':[],'sonicdeck':[],'commshub':[],
}
PHONE={'altas':('app-altas.jpg','Altas on a phone','Altas trên điện thoại'),'sonicdeck':('app-sonicdeck.jpg','SonicDeck on a phone','SonicDeck trên điện thoại'),'commshub':('app-commshub.jpg','CommsHub on a phone','CommsHub trên điện thoại'),'ourbi':('app-ourbi.jpg','Ourbi on a phone','Ourbi trên điện thoại')}
def pics(p):
    "every picture of a page after the first: (file, English, Vietnamese, width, height)"
    from PIL import Image
    L=[('nexus-'+n+'.jpg',a,b) for n,a,b in SHOTS[p['slug']]]+([PHONE[p['slug']]] if p['slug'] in PHONE else [])
    return [(f,a,b)+Image.open(os.path.join(root,'seo',f)).size for f,a,b in L]
e=html.escape
CSS='''*{box-sizing:border-box}body{margin:0;background:#08090c;color:#f4f5f9;font:17px/1.65 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
.w{max-width:860px;margin:0 auto;padding:22px 20px 48px}a{color:#c1f354}header{display:flex;align-items:center;justify-content:space-between;gap:12px}header img{border-radius:9px}header a{display:inline-flex;align-items:center;gap:10px;color:#f4f5f9;font-weight:700;font-size:20px;text-decoration:none}
h1{font-size:clamp(30px,6vw,46px);line-height:1.15;margin:26px 0 10px;text-wrap:balance}h2{font-size:22px;margin:34px 0 8px}.lede{color:#b9bcc6;font-size:19px;margin:0 0 22px}
.pic,figure img{outline:1px solid #24262f;outline-offset:-1px}.pic{display:block;width:100%;height:auto;border-radius:18px}.go{display:inline-block;margin:22px 0 0;padding:14px 30px;border-radius:12px;background:#c1f354;color:#0f1405;font-weight:700;text-decoration:none}
a:focus-visible{outline:3px solid #ad8dff;outline-offset:3px}li{margin:6px 0}ul{padding-left:22px}.shots{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:22px 18px;margin-top:14px}figure{margin:0}figure img{display:block;width:100%;height:auto;border-radius:14px}figure.ph{max-width:340px}figcaption{color:#b9bcc6;font-size:15px;margin-top:8px}.more{display:flex;flex-wrap:wrap;gap:8px 20px}.more a{padding:6px 0}.lang{display:flex;border:1px solid #33353f;border-radius:10px;padding:3px}.lang button{border:0;border-radius:7px;background:none;color:#b9bcc6;font:600 14px/1 inherit;font-family:inherit;padding:10px 12px;cursor:pointer}.lang button[aria-pressed=true]{background:#24262f;color:#fff}.lang button:focus-visible{outline:3px solid #ad8dff;outline-offset:2px}'''
# English unless the visitor chose Vietnamese (same localStorage key as the app; people from before the switch keep Vietnamese)
JS='''(function(){var n=document.querySelectorAll('[data-vi]'),en=[],t=document.title,im=document.querySelector('.pic'),ims=im.getAttribute('src'),alt=im.alt,l='en';n.forEach(function(x){en.push(x.textContent)});
function set(v){document.documentElement.lang=v;n.forEach(function(x,i){x.textContent=v==='vi'?x.getAttribute('data-vi'):en[i]});document.title=v==='vi'?im.dataset.title:t;im.alt=v==='vi'?im.dataset.alt:alt;var s=v==='vi'&&im.dataset.src||ims;if(im.getAttribute('src')!==s)im.setAttribute('src',s);
document.querySelectorAll('figure img').forEach(function(x){if(!x.dataset.en)x.dataset.en=x.alt;x.alt=v==='vi'?x.dataset.alt:x.dataset.en});
document.querySelectorAll('[data-lang]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.lang===v))})}
try{l=localStorage.getItem('nexus-lang')||(localStorage.getItem('nexus-onb-v1')?'vi':'en')}catch(_){}if(l==='vi')set('vi');
document.querySelector('.lang').onclick=function(e){var b=e.target.closest('[data-lang]');if(!b)return;try{localStorage.setItem('nexus-lang',b.dataset.lang)}catch(_){}set(b.dataset.lang)};})();'''
def tx(tag,p,attr=''):
    return f'<{tag}{attr} data-vi="{e(p[1])}">{e(p[0])}</{tag}>'
def page(p):
    u=S+p['slug']+'/';img=S+'seo/'+p['img'];n=p['name'];T=p['title'][0];D=p['desc'][0];A=p.get('app');W,H=p.get('size',(1200,630));P=pics(p)
    ld={'@context':'https://schema.org','@type':'WebApplication' if A else 'VideoGame','name':p['name'],'alternateName':'Nexus '+p['name'],'url':u,'image':[img]+[S+'seo/'+x[0] for x in P],'description':D,
        'inLanguage':['en','vi'],**({'applicationCategory':'MultimediaApplication'} if A else {'gamePlatform':'Web browser','applicationCategory':'Game'}),'operatingSystem':'Any','isAccessibleForFree':True,'publisher':{'@type':'Organization','name':'Nexus','url':S}}
    more=''.join('<a href="/%s/">%s</a>'%(q['slug'],q['name']) for q in PAGES if q is not p)
    shots=''.join(f'<figure{" class=ph" if h>w else ""}><img src="/seo/{f}" width="{w}" height="{h}" loading="lazy" alt="{e(n+": "+a if n not in a else a)}" data-alt="{e(n+": "+b if n not in b else b)}">'+tx('figcaption',(a,b))+'</figure>' for f,a,b,w,h in P)
    where=p['where'] if 'where' in p else ('Open Nexus on a computer, phone or iPad and choose '+n+'. There is nothing to download or install.','Mở Nexus trên máy tính, điện thoại hoặc iPad rồi chọn '+n+'. Không cần tải hay cài đặt.') if A else ('Open Nexus on a computer, phone or iPad, go to TheArena and choose '+n+'. There is nothing to download or install.','Mở Nexus trên máy tính, điện thoại hoặc iPad, vào mục TheArena rồi chọn '+n+'. Không cần tải hay cài đặt.')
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
<meta property="og:image:width" content="{W}">
<meta property="og:image:height" content="{H}">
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
<img class="pic" src="/seo/{p['img']}" width="{W}" height="{H}" alt="{e(p['alt'][0])}" data-alt="{e(p['alt'][1])}" data-title="{e(p['title'][1])}"{' data-src="/seo/'+p['img_vi']+'"' if 'img_vi' in p else ''}>
{tx('a',('Open '+n,'Mở '+n) if A else ('Play '+n+' for free','Chơi '+n+' miễn phí'),' class="go" href="'+p.get('go','/#arena')+'"')}
{tx('h2',('What can it do?','Có gì ở đây?') if A else ('What’s in the game?','Trong game có gì?'))}
<ul>{''.join(tx('li',x) for x in p['li'])}</ul>
{tx('h2',('Where do I find it?','Tìm ở đâu?') if A else ('Where can I play?','Chơi ở đâu?'))}
{tx('p',where)}
{tx('h2',('Pictures of '+n,'Hình ảnh '+n))}
<div class="shots">{shots}</div>
{tx('h2',('More from Nexus','Thêm về Nexus'))}
<nav class="more">{more}{tx('a',('Nexus home','Trang chủ Nexus'),' href="/"')}</nav>
</main>
</div><script>{JS}</script></body>
</html>
'''
for p in PAGES:
    os.makedirs(os.path.join(root,p['slug']),exist_ok=True)
    open(os.path.join(root,p['slug'],'index.html'),'w').write(page(p))
d=datetime.date.today().isoformat()
def url(x,im):return f'<url><loc>{S}{x}</loc><lastmod>{d}</lastmod>'+''.join(f'<image:image><image:loc>{S}seo/{f}</image:loc></image:image>' for f in im)+'</url>\n'
HOME=['nexus.jpg']+[p['img'] for p in PAGES if not p.get('app')]+[x[0] for k,x in PHONE.items() if k!='ourbi']
open(os.path.join(root,'sitemap.xml'),'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'+url('',HOME)+''.join(url(p['slug']+'/',[p['img']]+[x[0] for x in pics(p)]) for p in PAGES)+'</urlset>\n')
