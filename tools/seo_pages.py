"""Writes the pages Google can find: /solaria/, /rim-rush/, /last-zone/, /desky/ and sitemap.xml.
The app itself is one page (#hash views), which Google sees as a single address, so each game has its own small page here.
Edit PAGES, then run: python3 tools/seo_pages.py"""
import os,json,html,datetime
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S='https://thenexusvn.github.io/'
PAGES=[
 dict(slug='solaria',name='Solaria',color='#ff9d3c',alt='Thành phố biển trong game Solaria: vòng quay, khách sạn và đường phố',
  title='Nexus Solaria - Game thế giới mở 3D chơi miễn phí trên web',
  desc='Solaria là game thế giới mở 3D của Nexus, chơi ngay trên trình duyệt: lái xe, khám phá thành phố biển, chơi cốt truyện hoặc chơi chung online. Không cần tải.',
  lede='Thành phố biển có ngày và đêm, để bạn tự do lái xe, khám phá và sống theo cách của mình.',
  li=['Lái xe quanh thành phố, nghe radio, ra bãi biển và đi vào bên trong các toà nhà.','Chế độ cốt truyện: Joseph trở về Solaria và đi tìm sự thật về garage của bố.','Chơi chung online: mọi người trên web vào cùng một thành phố.','Có đảo nghỉ dưỡng, sân bay, khách sạn, nhà và xe để mua trong game.','Chọn mức đồ hoạ hợp với máy của bạn.'],
  en='Solaria is a free 3D open-world browser game by Nexus. Drive around a seaside city, follow the story mode or join other players online. No download needed.'),
 dict(slug='rim-rush',name='Rim Rush',color='#ff8a3c',alt='Trận bóng rổ 3D trong game Rim Rush',
  title='Nexus Rim Rush - Game bóng rổ 3D chơi miễn phí trên web',
  desc='Rim Rush là game bóng rổ 3D của Nexus: đấu 1v1, 2v2, 3v3, 5v5 với máy hoặc chơi online cùng bạn bè. Chơi ngay trên trình duyệt, không cần tải.',
  lede='Bóng rổ 3D, mỗi trận 6 phút, vào sân chỉ với một lần bấm.',
  li=['Chơi đơn 1v1, 2v2, 3v3 và 5v5 với 4 mức độ khó.','Chơi online 1v1, 2v2, 3v3 với bạn bè.','10 cầu thủ miễn phí, có úp rổ, lên rổ, xoay người và nhiều động tác khác.','Có MVP sau mỗi trận.','Nút bấm riêng cho điện thoại và iPad.'],
  en='Rim Rush is a free 3D basketball browser game by Nexus. Play 1v1, 2v2, 3v3 or 5v5 against bots, or 1v1 to 3v3 online with friends. No download needed.'),
 dict(slug='last-zone',name='Last Zone',color='#7fd0ff',alt='Máy bay bay qua đảo trong game Last Zone',
  title='Nexus Last Zone - Game sinh tồn 3D chơi miễn phí trên web',
  desc='Last Zone là game sinh tồn 3D của Nexus: nhảy dù xuống đảo, nhặt đồ, lái xe, chạy bo và giành Top 1. Chơi ngay trên trình duyệt, không cần tải.',
  lede='Nhảy dù xuống đảo, nhặt đồ, chạy bo và là người trụ lại cuối cùng.',
  li=['4 chế độ từ Dễ tới Ác mộng.','Nhặt trang bị và giáp, lái xe quanh đảo.','Trúng đạn chỉ bị ngất, không có máu.','Có sảnh chờ và skin súng.','Chơi đơn với bot, vào trận được ngay.'],
  en='Last Zone is a free 3D battle royale browser game by Nexus. Parachute onto the island, gear up, stay in the zone and be the last one standing. No blood, no download.'),
 dict(slug='desky',name='Desky',color='#8f7bff',alt='Danh sách 10 game nhỏ trong Desky',
  title='Nexus Desky - 10 game nhỏ chơi miễn phí trên web',
  desc='Desky là bộ 10 game 2D nhẹ của Nexus: ong bay, khủng long, đua xe, bắn bi, rắn săn mồi, phá gạch, xếp tháp, ghép số... Máy yếu vẫn chơi được, không cần tải.',
  lede='10 game 2D nhẹ và mượt để giải trí vài phút. Máy yếu vẫn chơi được.',
  li=['Ong Bay, Khủng Long Con, Đua Xe 2D, Bắn Bi và Thả Bóng.','Rắn Săn Mồi, Phá Gạch, Xếp Tháp, Ghép Số và Bắn Thiên Thạch.','Bảng xếp hạng người chơi thật cho từng game.','Có nhiệm vụ mỗi ngày và nhiều skin.'],
  en='Desky is a set of 10 free 2D mini games by Nexus: flying, running, racing, bubble shooter, snake, brick breaker, tower stacking, number puzzles and more. Light enough for older computers.'),
]
e=html.escape
CSS='''*{box-sizing:border-box}body{margin:0;background:#08090c;color:#f4f5f9;font:17px/1.65 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
.w{max-width:860px;margin:0 auto;padding:22px 20px 48px}a{color:#c1f354}header img{border-radius:9px}header a{display:inline-flex;align-items:center;gap:10px;color:#f4f5f9;font-weight:700;font-size:20px;text-decoration:none}
h1{font-size:clamp(30px,6vw,46px);line-height:1.15;margin:26px 0 10px;text-wrap:balance}h2{font-size:22px;margin:34px 0 8px}.lede{color:#b9bcc6;font-size:19px;margin:0 0 22px}
.pic{display:block;width:100%;height:auto;border-radius:18px}.go{display:inline-block;margin:22px 0 0;padding:14px 30px;border-radius:12px;background:#c1f354;color:#0f1405;font-weight:700;text-decoration:none}
a:focus-visible{outline:3px solid #ad8dff;outline-offset:3px}li{margin:6px 0}ul{padding-left:22px}.more{display:flex;flex-wrap:wrap;gap:8px 20px}.more a{padding:6px 0}.en{color:#b9bcc6}'''
def page(p):
    u=S+p['slug']+'/';img=S+'seo/'+p['slug']+'.jpg'
    ld={'@context':'https://schema.org','@type':'VideoGame','name':p['name'],'alternateName':'Nexus '+p['name'],'url':u,'image':img,'description':p['desc'],
        'inLanguage':['vi','en'],'gamePlatform':'Web browser','applicationCategory':'Game','operatingSystem':'Any','isAccessibleForFree':True,'publisher':{'@type':'Organization','name':'Nexus','url':S}}
    more=''.join('<a href="/%s/">%s</a>'%(q['slug'],q['name']) for q in PAGES if q is not p)
    return f'''<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(p['title'])}</title>
<meta name="description" content="{e(p['desc'])}">
<link rel="canonical" href="{u}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Nexus">
<meta property="og:title" content="{e(p['title'])}">
<meta property="og:description" content="{e(p['desc'])}">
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
<header><a href="/"><img src="/icons/nexus-192.png" width="36" height="36" alt="">Nexus</a></header>
<main>
<h1>Nexus <span>{p['name']}</span></h1>
<p class="lede">{e(p['lede'])}</p>
<img class="pic" src="/seo/{p['slug']}.jpg" width="1200" height="630" alt="{e(p['alt'])}">
<a class="go" href="/#arena">Chơi {p['name']} miễn phí</a>
<h2>Trong game có gì?</h2>
<ul>{''.join('<li>'+e(x)+'</li>' for x in p['li'])}</ul>
<h2>Chơi ở đâu?</h2>
<p>Mở <a href="/">thenexusvn.github.io</a> trên máy tính, điện thoại hoặc iPad, vào mục TheArena rồi chọn {p['name']}. Không cần tải hay cài đặt.</p>
<h2>In English</h2>
<p class="en" lang="en">{e(p['en'])}</p>
<h2>Game khác của Nexus</h2>
<nav class="more">{more}<a href="/">Trang chủ Nexus</a></nav>
</main>
</div></body>
</html>
'''
for p in PAGES:
    os.makedirs(os.path.join(root,p['slug']),exist_ok=True)
    open(os.path.join(root,p['slug'],'index.html'),'w').write(page(p))
d=datetime.date.today().isoformat()
open(os.path.join(root,'sitemap.xml'),'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{S}{x}</loc><lastmod>{d}</lastmod></url>\n' for x in ['']+[p['slug']+'/' for p in PAGES])+'</urlset>\n')
