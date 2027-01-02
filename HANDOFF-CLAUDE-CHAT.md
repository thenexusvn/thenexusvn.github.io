# Nexus: handoff note for Claude chat

Start a Claude chat with the GitHub repo `thenexusvn/thenexusvn.github.io` attached (or upload the project zip) and say: "Read HANDOFF-CLAUDE-CHAT.md first, then continue the project."

The owner writes in Vietnamese and is not technical: explain in plain Vietnamese, one step at a time.

## How to ship a change
Edit the files, commit, and push to `main` of `thenexusvn/thenexusvn.github.io`. GitHub Pages republishes https://thenexusvn.github.io in about a minute. No build step.

## What Nexus is
A school super-app, rebuilt from v0-thenexus.vercel.app. Single-page vanilla JS app with hash routing. Natural Vietnamese copy, with a full English switch.

## Files
- `index.html` (~249 KB): the whole app.
  - Sections: Trang chủ, The 7-Vault, CourtDraft, TheArena, SonicDeck, CommsHub, Loopy, Pro, Đăng nhập.
  - Contains the i18n module (`window.NexusI18n`), the data layer (`NexusData`: Firebase or a localStorage fallback), the Loopy video app and the game launchers.
- `city.js` (~188 KB): the 3D open-world game "Nexus City". Lazily loaded.
- `lastzone.js` (~121 KB): the 3D single-player battle royale "Last Zone". Lazily loaded.
- `firebase-config.js`: `NEXUS_FIREBASE_CONFIG`, `NEXUS_VIDEO_UPLOAD` (Cloudinary) and `NEXUS_SCHOOL_EMAIL_DOMAIN`. All empty, so the app runs in local-only mode.
- `firestore.rules`, `HUONG-DAN-FIREBASE.txt`: setup for a real shared backend.
- `README.txt`: user-facing description and controls.

## Locked decisions (ask before breaking any)
- Fonts: Inter and Space Grotesk.
- Colours: `#08090c` dark background, `#c1f354` lime for free features, `#ad8dff` purple for paid ones.
- three.js **r128 APIs only** (loaded from cdnjs). Keep the PMREM black-probe check. Keep the merged-mesh performance approach (`buildVC`).
- Music (changed Nov 2026 at the owner's request): SonicDeck plays real songs only through the embedded YouTube player (youtube-nocookie), and only uploads from official channels (artist, label, producer, TV station or YouTube "Topic"). Never host or stream copyrighted audio files. Community uploads require the "I made it or may share it" box; YouTube links are the way to share other people's songs. The generated synth tracks remain only as the Nexus City car radio.
- Nexus City: no GTA names, characters or map.
- Guns are allowed, with **no blood**: a hit knocks people out.
- No fake data: online counts, files, messages and views come only from real users.
- Test the games through their `_dbg` objects.
- Export the full project as a zip after each change.

## Current state
- **Pricing:**
  - Nexus Pro 79.000đ.
  - Vault+ 49.000đ/month.
  - SonicDeck Premium 35.000đ/month.
  - No game pass.
  - The payment gateway is not connected.
- **Branding:**
  - The site logo is a square "N" icon next to a "nexus" wordmark with a two-colour x.
  - The favicon is the N icon.
- **The 7-Vault:**
  - Grade 9 only, with these subjects:
    - Math: Standard, Extended, Further.
    - English: Phase 3–6.
    - Science.
    - Physical Health Education.
    - Design: Food, Digital, Product.
    - Arts: Theatre, Music, Art.
    - Vietnamese Geography & History.
    - Individuals and Societies.
    - Languages: Mandarin, Vietnamese, Korean, Japanese.
  - The data structure is the `CURRICULUM` object in index.html.
- **Loopy:**
  - School-only video app with shorts and long videos, filters, comments, follows, likes and share links.
  - Videos go to Cloudinary when configured, otherwise to IndexedDB.
- **TheArena:** only two games, Last Zone and Nexus City. The old 2D games were removed.
- **Last Zone:**
  - Island of 7 towns. Plane drop and loot.
  - 6 guns, armor and helmets, cars.
  - Zone with 7 phases.
  - 4 modes with 19, 29, 39 or 49 bots.
  - 3D lobby, 14 paid gun skins bought with diamonds (top-up not connected; diamonds are earned by playing).
  - Save key `lastzone-save`.
  - API: `window.LastZone` {start, stop, setPaused, resize, _dbg}.
- **Nexus City:**
  - 14x14 map with a river and bridges.
  - Shops, vehicles with suspension, rain and day/night.
  - Enterable house, hospital and bank.
  - Guns without blood, GPS routing, optional tutorial.
- **Language:** the whole app switches between Vietnamese and English. Games use the `L(vi,en)` helper plus the shared dictionary.

- **Accounts (Nov 2026):**
  - Sign-in page leads with "Tiếp tục với Google" (account chooser via `prompt: select_account`, redirect fallback if popups are blocked).
  - `NexusData` syncs game saves to Firestore `saves/{uid}` (keys `lastzone`, `city`; each a JSON string `{t,d}`), debounced 2.5 s, flushed on pagehide and sign-out.
  - First sign-in after guest play merges: Last Zone skins are unioned, numbers take the max; City keeps the richer save.
  - Sign-out removes the game saves from the device. A game already open when the account data arrives is marked stale, and the page reloads on next open.
  - Plans live in `entitlements/{uid}` {pro, vaultPlus, premium} as expiry timestamps, read-only to clients (server or console writes). API: `NexusData.hasPlan(k)`, `planUntil(k)`; Pro implies the other two. Nothing is gated on plans yet.
  - Test: `tools/test_sync.py` with `tools/fakefb.js` (fake Firebase, two devices).
- **Hosting:** GitHub Pages at https://thenexusvn.github.io from repo `thenexusvn/thenexusvn.github.io`; Firebase project `nexus-4012e` (branch main, root). Add `<user>.github.io` to Firebase authorized domains.

- **SonicDeck (Nov 2026):** 177 catalog songs in `CAT` (title, artist, genre, year, YouTube id, seconds, channel), found and embed-checked through YouTube search plus oEmbed. Tabs: Nhạc Việt (cải lương, bolero, trữ tình, V-Pop, rap, remix, phonk), Quốc tế, Cộng đồng. Community songs: Firestore `songs` (file on Cloudinary via `NEXUS_VIDEO_UPLOAD`, or `yt` id), files fall back to IndexedDB on this device when Cloudinary is not set. Free users add 5 songs, `hasPlan('premium')` 100. Plays go to `stats/tracks` keyed `y_<id>` or `u_<docId>`; the home "most played" bar reads `window.NexusSongInfo`. Test: `tools/test_sd.py`.

- **Feedback (Nov 2026):** pop-up rating (1-5 stars, area, comment) opens from "Góp ý" in the sidebar, and by itself once after 3 minutes (not on #arena, #admin, #sign-in; "Để sau" snoozes 7 days, close 14). Saved to Firestore `feedback` (anyone signed in, guests too, may create). Admin page `#admin` (sidebar link only for admins) shows average, distribution, filters, delete. Admins = `window.NEXUS_ADMIN_EMAILS` in firebase-config.js AND `isAdmin()` in firestore.rules: keep both lists the same. Test: `tools/test_fb.py`.
- **CommsHub fix (Nov 2026):** the channel listener restarts on the `mode` event, so it listens to Firestore once Firebase is ready. Test: `tools/test_chat.py`.

- **Nexus City interiors (Nov 2026):** house, hospital and bank rebuilt with canvas-drawn textures (planks, tiles, marble, wallpaper, fabric, stone), detailed furniture, window views, signs, and up to 3 point lights moved into the room the player is in (`interiorLights()`, called after `todApply()`; dims sun and hides rain indoors). Helpers live inside create(): `itb` (textured box), `ceilQ`, `cyl`, `sph`, `glow`, `pframe`, `iwin`, `plant`, `room`. Camera indoors: shorter distance, lower pitch, pulled in along the ray. `/dev/` holds a preview copy of the site for trying changes before they go live.

- **Nexus City streets (Nov 2026):** street lamps can be knocked down by any car faster than 4.5 m/s (`lampHits` in carStep, `knockLamp`, `lampUpdate`; collider gets `off`, which `query()` skips; head swaps to a dark instance, glow and ground pool hidden; respawns after 120 s once the player is 80 m away). Night light pools under lamps (`poolMat`, additive, two quads per lamp: road and pavement). 1024px asphalt with patches, cracks, oil; instanced manholes and drains. Lit windows vary in tint and brightness, with blinds, curtains or a person.

- **Nexus City map (Nov 2026):** the map is no longer a square.
  - **West hills:** zone `HZ` (x -800..-456, z -110..480), height grid `HGRID`, `heightAt(x,z)` (0 outside), `inHills()`. A mountain road is a Catmull-Rom spline from (-452,128) up to a lookout plaza at (-694,184), about 60 m high. It has guard rails, a "NEXUS" hillside sign and pines. Cars tilt in `syncCar` and feel slope gravity in carStep. Player, NPCs and camera follow `heightAt`.
  - **Sea:** wraps east and south. Curved shores come from `shoreE(z)` and `shoreS(x)`, and sand height from `beachH`.
    - The water is one L-shaped grid `waterG` (y .02, small waves). Cells are kept only where sand is under water, so it never shows above dry sand.
    - Foam strip: `foamUpdate`. The pier starts on the sand.
    - Grass `G` no longer extends under the sea, because waves would show it through.
  - **City:** sidewalks are rounded slabs (`rslab`, `CRAD`=3.2) with asphalt filling the corners. `inCut()` keeps the player at road level on a cut corner.
    - Parks have diagonal paths (`dpath`).
    - More street trees, benches and blue mailboxes come from their own random stream `sr2`, so the rest of the layout stays put.
  - **Smashables:** cars knock hydrants, bins and mailboxes flying, and topple traffic lights. A hydrant leaves a water jet for about 22 s.
    - Code: `smashProp`, `smashUpdate`, `SMI` instanced meshes, and `col.smash={k,i}` on colliders.
    - They respawn after 90–120 s once the player is 80 m away.
  - **Night headlights:** the 18 nearest cars (8 on mobile) cast additive beam quads on the road (`BEAM`, `beamUpdate`).

- **Admin powers (Nov 2026):** the admin account is `NEXUS_ADMIN_EMAILS` in firebase-config.js plus `isAdmin()` in firestore.rules (keep both in step). `ND.admin` is true only in cloud mode.
  - **Look:** `body.is-admin` turns lime into gold, adds a ♛ ADMIN badge in the user box and hides the Pro upsell.
  - **CommsHub:** admin messages carry `admin:true` (rules allow it only for admins) and show a crown and badge to everyone. Admins see Xoá on every message and Chặn/Bỏ chặn on other people's messages.
  - **Bans:** stored in `banned/{uid}`. Rules function `poster()` = member and not banned, so banned users can't create messages, papers, matches, songs, videos or comments. A banned user's chat input is disabled.
  - **Deleting content:** admins can delete anyone's Vault paper, match, song, video and comment.
  - **Announcement:** a site-wide bar from `config/announce`. Admins post or remove it on #admin; each viewer can close it, and that hides only the current text.
  - **Plans:** admins get every plan (`planUntil` returns about 10 years from now).
  - **Test:** `tools/test_admin.py`.

- **Getting in and out of cars (Nov 2026):** every car (not bikes) has a driver-side front door on local +x. It is built by `doorGeo(b)`: a panel, window and handle, plus a dark opening `hole`. The door is shown only while open and animated by `c.doorA`/`c.doorT` in `doorsUpdate`.
  - Cars with a driver show a seated driver mesh `m.drv`, built by `bustGeo(body, look)`. `c.look` is reused when that driver is pulled out. The player's look is shown while the player drives.
  - **F to get in:** `startEnter` runs `P.seq`: walk to the door → open → pull the driver out if there is one (`pullDriver`: the NPC falls, gets up, flees or fights; police drivers fight and add 2 stars) → climb in → close.
  - **F to get out** (below about 16 km/h): `startExit` runs open → step out. The door closes on its own with a slam sound.
  - If the door spot is blocked, the old instant enter/exit is used. `seqUpdate` replaces player input during a sequence. A knock-down cancels the sequence (`seqCancel`).

- **The wilds (Nov 2026):** the map now runs north and west of the city.
  - **Area:** `WZ` is the grid (x -1500..545, z -1700..-110). `WA` is where the player may go, and `AREAS=[EXT,HZ,WA]` is the walkable union used by `resolve`.
  - **Height lookup:** `heightAt` checks the west-hills grid `HGRID` first, then the wild grid `WGRID` (built by `wildBuild`, pure math, cell size 6 m, 8 m on mobile). `inHills` now also covers the wilds, so cars tilt and feel slope everywhere.
  - **Roads:** R1 is asphalt, from the city's north gate through the meadow, the village, the mine valley and switchbacks up to Nexus Peak. R2 is gravel, branching to Mirror Lake and the campsite. Both are carved into the terrain.
  - **Places** (each `WILD.places` entry pays money the first time you discover it; saved in `save.disc`):
    - Wildflower Meadow and Old Pine Forest.
    - Mirror Lake, with a dock, a rowboat and an island. The water is solid except on the dock (`onDock`, `WILD.lake`).
    - Silver Falls: an animated sheet on the cliff on the north shore.
    - Pine Village: cabins, a well, and a shop and a café you can use with E (`WILD.shops` → `openShop`).
    - Windy Hill Farm: barn, silo, fields, fences, hay.
    - Whispering Pines campsite: tents, and a campfire where E calls `campRest` to heal, skip the night and save. A parked SUV and dirt bike are there.
    - The Old Mine: portal set into a rock face, rails, a cart.
    - Nexus Peak: plaza, radio mast with a blinking light, a flag, a parked sports car.
    - North Cape Lighthouse on the north beach, with a beam that turns at night.
    - Nexus Pass lookout in the hills.
  - **Gems:** 20 Nexus gems hidden around the wilds and hills (`WILD.gems`, saved in `save.gems`). Each gives $150, and finding all 20 gives $5,000.
  - **River:** keeps flowing west through its own valley, with a bank collider.
  - **Trees:** about 3,600 pines, broadleaf trees and boulders (fewer on mobile), all with colliders.
  - **Map and GPS:** the map covers everything and shows explored and gem counts. `planRoute` routes along the wild roads (`wildPath`) and falls back to `planRouteCity` in town.
  - **Fog:** draws further out while you are in the wilds. The distant mountain ring moved out to 1.75–2.3 km.

- **Share (Nov 2026):** a "Chia sẻ" button sits in the sidebar footer and a "Rủ bạn bè vào Nexus" card on the home page. Any `[data-share]` element copies `SHARE_URL` (https://thenexusvn.github.io/) through `copyText`, with an execCommand fallback.
  - On touch phones that support it, the phone's own share sheet opens instead.
  - The card also has a Facebook share link.

- **English mode (Nov 2026):** `NexusI18n` translates DOM text, attributes and canvas `fillText`/`strokeText` through the dictionary `D` and the regex list `R`.
  - Strings with no Vietnamese accent marks are translated only when they are in `NODIA` (for example the channel `chung`, `Xe`, `Mang`), so English words are never touched.
  - Added the wild place names, signs, interior signs, Nexus Originals titles, Last Zone bot names, prices in đ (shown as VND), and fixed the fine and kill-feed regexes.
  - Audit tools are in /home/claude/i18n:
    - `extract.js` lists literals the dictionary does not translate.
    - `audit.py` walks every page in English with the fake Firebase.
    - In the browser pane, a canvas/DOM recorder checks both games.
  - What stays Vietnamese on purpose: user content, real song titles and artists, the "Tiếng Việt" language button, and food names (bánh mì, phở).

- **Graphics overhaul (Nov 2026):**
  - **Post-processing `PP`** (in city.js, just before `frame`):
    - The scene renders into an MSAA render target (FXAA when MSAA is not available).
    - Bloom: a bright pass, then two blur levels at 1/4 and 1/8 size. The threshold drops at night so lamps glow.
    - Colour grade in the San Andreas style: cool shadows, warm amber highlights, smog lift, gentle S-curve.
    - Vignette and film grain.
    - `adapt()` turns PP off first when frames get slow.
  - **Graphics setting:** "Đồ hoạ: Đẹp nhất / Mượt" on the start and pause panels, saved as `nexus-city-gfx` and passed as `opt.gfx`. The game API has `setGfx`. Default is Best on desktop and Smooth on touch devices.
  - **Look and textures:**
    - Facades are weathered: rain streaks under windows and grime blotches.
    - Building colours moved to a dusty Los Santos palette.
    - Grass and sidewalk textures are 512 px with patches and cracks.
    - Foliage texture on street trees and broadleaf trees, needle texture on pines.
  - **Ground and cars:**
    - A contact-shadow band runs round the foot of every building.
    - Car paint uses MeshPhysical clear coat on desktop.

- **Airport (Nov 2026):** Nexus International Airport sits on reclaimed land `AP` (x -620..660, z 640..1010, ground y .35), joined to the city's south road by a causeway `CW` at x 0. `inAirport()` and `heightAt` return `AP.y` there, and both rects are in `AREAS`.
  - **Runway and taxiways:** runway 09/27 runs along z 950 with edge, threshold, approach and blue taxi lights (`AIR.RZ`). A parallel taxiway at z 880 has link taxiways to the runway.
  - **Terminal you can walk through** (`AIR.term`, x -230..30, z 690..745):
    - glass walls with door gaps, check-in islands, departures board, seats, café and duty free;
    - three gates with jet bridges and parked airliners;
    - gate 3's desk sells the sightseeing flight (`bookTour`, $250).
  - **Other buildings:** control tower with a beacon, three arched hangars, fuel farm, windsock, ground vehicles and a car park.
  - **Flyable planes** (`AIR.planes`): two Cessnas and a private jet in the hangars, plus a Cessna on the apron.
    - Arcade flight model in `planeStep`: W/S throttle, ↑/↓ pitch, A/D bank and turn. On mobile the stick pitches and turns, Run raises throttle, Brake lowers it.
    - Crashes (`crashPlane`) are buildings, trees, a hard landing or water; water sends you back to the airport. Wrecked planes respawn at home after 30 s once you are 60 m away.
    - The airspace is limited to a 2.7 km radius.
  - **Traffic:** `AIR.sky` holds three airliners circling high with fog off and glowing strobes at night. `AIR.traffic` is a widebody that lands from the east, rolls out, pivots and takes off again.
  - **Sightseeing flight:** `TOUR` is a Catmull-Rom path covering take-off, the coast, the lighthouse, camp, lake, peak, village, pass and downtown, then landing. It shows "Below: …" captions and takes about 2 minutes; F ends it. `endTour` brings the player back to the terminal.
  - **Camera, HUD and GPS:** the camera follows the plane. The HUD shows speed, height above ground and throttle. GPS routes to and from the airport through the causeway, and the map draws the airport.
  - **Testing without a browser:** /home/claude/smoke/smoke.js runs city.js with a stand-in THREE/DOM to catch code errors. fly.js and land.js check take-off, landing, crashes, the tour and traffic.

- **New people and characters (Nov 2026):**
  - **Models:** `makeHuman` builds smooth lathe-turned bodies from `HG2`: torso and pelvis profiles per sex, tapered limbs.
    - The head has a jaw, ears, nose, eye whites and irises, brows and a mouth.
    - Hair styles: short, buzz, bald, pony, long, bun. Optional beard, glasses, and a jacket over a tee panel.
    - Hands have thumbs; sneakers have white soles.
    - The group and joint layout is unchanged, so every animation still works.
  - **Player characters:** **Joseph** (male: denim jacket, white tee, stubble) and **Oscar** (female: ponytail, red top, black pants). Old saves `minh`/`vy` map to joseph/oscar (aliases stay in `CHARS`).
  - **NPCs:** `randomLook` gives them random hair styles, beards, glasses and jackets.
  - **HUD in GTA style:** money in green Impact with a black outline, an Impact clock, gold stars, a red health bar.

## Public link
https://thenexusvn.github.io (GitHub Pages). Firebase project `nexus-4012e`: Google, Email/Password and Anonymous sign-in on; Firestore in asia-southeast1 with `firestore.rules` published; authorized domain `thenexusvn.github.io`.

Older claude.ai artifact copies exist but are public and frozen; GitHub Pages is the live site. `tools/build_artifact.py` still makes a single-file build if one is ever needed.

## Not yet verified
- FPS on a real GPU and on phones.
- How the games feel to play.
- Google sign-in end to end with a real account (Firebase is configured; anonymous sign-in, reads and the rules were verified live).
- Cloudinary video upload for Loopy (not configured).

## Open ideas the user has not asked for yet
- Netlify deploy.
- More Vault grades.
- Cheaper single plans.
- Per-game passes.

## tools/ folder
Python helper scripts used during development:
- `build_artifact.py`: makes the single-file web build. Usage: `python build_artifact.py <project_dir> <out.html>`.
- `lzbuild.py` with `lz1.js`–`lz4.js`: the source parts that were assembled into lastzone.js. lastzone.js is now the file to edit directly.
- `lzi18n.py`: added the Last Zone English strings to index.html.

## Xe mới, nội thất, ngồi ăn, hạ cánh dễ (11/2026)
- 10 loại xe mới trong `CAR_T`/`CAR_BODY`: hatch, coupe, muscle, pickup, van, minivan, jeep, limo, hyper, bus. Chi tiết riêng theo loại ở `carExtras()` (cánh gió hyper, cản trước + bánh dự phòng jeep, thùng bán tải, cột cửa sổ + bảng tuyến xe buýt...). `spec.offs` = các vòng va chạm dọc thân (xe dài), `spec.hip`/`seatZ` chỉnh chỗ ngồi tài xế. Có trong giao thông và bán ở Nexus Motors (`VEH`).
- Nội thất mới (`room()` x 3300–4100): diner, police, mart, guns, gym, clothes, cars (showroom), và 4 phòng dùng chung: flat, office, hotel, ware. `R.acts` = điểm bấm E, `R.seats` = ghế ngồi được. Cửa hàng ngoài phố (`XROOM`) giờ E là vào trong, tới quầy mới mở shop. Đồn cảnh sát: `SP.policeDoor`, quầy trực ban nộp phạt xoá truy nã ($250/sao), tủ giáp $350.
- `GDOORS`: cửa của nhà ống, nhà ở, chung cư, toà văn phòng, khách sạn biển, nhà kho → vào phòng dùng chung tương ứng, ra lại đúng cửa đó (`enterInterior(id,out)`). Mesh cửa gộp lại thành 1 mesh.
- Tiệm ăn: mua món → `P.tray` (cầm khay), E ở ghế trống → `sitDown` ngồi ăn 6 giây hồi máu dần (`sitUpdate`, `sitPose`), E/đi để đứng dậy. Ra ngoài khi đang cầm khay thì ăn mang đi.
- Máy bay: dưới 32 m có hỗ trợ hạ cánh (tự cân cánh, tự nâng mũi, giới hạn tốc độ rơi); chạm đất mạnh thì nảy lên và mất ít máu, chỉ rơi thẳng xuống rất mạnh (>30 m/s) hoặc xuống nước mới nổ.

## Bản đồ mở rộng: 5 thị trấn mới, kim cương Nexus (11/2026)
- Code ngoài trời nằm trong khối `TOWNS` (trước phần sân bay); nội thất mới nằm sau `rooms2` (tea, sea, church, saloon, cinema ở x 4180–4500).
- Thị trấn (tâm và mặt bằng ở `PL` của `wildBuild`, được san phẳng qua `flats`):
  - Phố Cổ Đèn Lồng (-375,-612): phố đèn lồng, kênh, cầu mái đỏ, chùa ba tầng, trà quán.
  - Cảng Bắc (385,-655): bến cảng (`PADS` = sàn nâng có độ cao riêng, `AREAS` thêm cầu tàu), thuyền nhấp nhô, cẩu, container, chợ cá, nhà hàng hải sản.
  - Đồi Mây (-540,-1050): biệt thự, nhà thờ có tháp chuông, chợ đêm, khách sạn.
  - Thị trấn Mỏ Bạc (-1030,-800): nhà gỗ kiểu miền Tây, saloon, văn phòng cảnh sát trưởng, tháp nước, cối xay gió.
  - Nexus Tây (vùng `WL`, x -1385..-790, z -112..440): toà kính, quảng trường đài phun nước, rạp phim (màn hình chạy hình), mall, biệt thự có hồ bơi, sân bóng.
- Đường mới: R3 (cảng), R6 (phố cổ) đi thẳng từ thành phố; B4 (Đồi Mây), B7 (Mỏ Bạc) rẽ từ đường chính; đường đô thị ở Nexus Tây (thêm sau `wildBuild`). Mỗi đường có `kind`, `gate` (đường gốc) hoặc `par`/`pj` (rẽ nhánh); GPS `wildPath` đi theo cây đường này.
- `door()` trong thị trấn đẩy vào `GDOORS` với `room` bất kỳ (flat, office, hotel, ware, mart, guns, gym, clothes, cars, diner, police, tea, sea, church, saloon, cinema) và `txt` riêng.
- Kim cương Nexus: `DIAS` (40 viên: 24 ngoài trời, 16 trong nhà), lưu ở `save.dia`, $500/viên, đủ bộ +$50.000; xử lý trong `diaUpdate`. Bản đồ hiện bộ đếm.
- Dân cư đi bộ trong thị trấn: `TPED` trong `wildUpdate`. Ăn uống ngồi bàn chạy ở mọi phòng có `R.seats` (`takeFood`).

## Màn hình chào mừng lần đầu (11/2026)
- Cuối `index.html` (CSS `.onb*` + script): hiện khi trình duyệt chưa có `localStorage['nexus-onb-v1']`, hoặc khi mở link có `?welcome=1` (để thử lại). Link chia sẻ giờ là `?ref=share` → màn hình ghi "Bạn của bạn đã mời bạn".
- Các bước: logo + Loading → Bắt đầu → Điều khoản (tick đồng ý, link đọc đầy đủ; lưu `nexus-terms`) → Đăng nhập/Tạo tài khoản (Google hoặc email, kèm khuyến nghị dùng tài khoản Google cá nhân; bỏ qua nếu đã đăng nhập) → Tên + ảnh đại diện (`ND.setProfile`, avatar lưu ở `photoURL` dạng `https://thenexusvn.github.io/#av=aN`) → chữ "giữ bí mật… / Enjoy!" rồi vào web. Có nút VI/EN.
- Nội dung Điều khoản & Chính sách: `window.NEXUS_TERMS` (vi/en), có trang riêng `#terms` (nút "Điều khoản" ở cột trái). Đây là bản mẫu, chưa qua luật sư xem.
- Ảnh đại diện hiện cạnh tên ở cột trái (`nexusAvatarHTML`).

## CommsHub: nhắn riêng, nhóm chat, kết bạn (11/2026)
- Code ở khối `HUB` trong `index.html` (ngay trước phần FEEDBACK); ghi đè `renderChans`, `renderChat`, `openChannel` để thêm phòng riêng.
- Firestore mới (đã thêm vào `firestore.rules`, phải dán vào Firebase console):
  - `profiles/{uid}` {name, photo, at}: mỗi tài khoản thật tự ghi khi mở web. Danh sách "Mọi người" và tổng số người lấy từ đây. Tài khoản chỉ xuất hiện sau khi đã mở web bản mới ít nhất một lần.
  - `friends/{a_b}` {users, by, status}: lời mời (pending) → chấp nhận (ok).
  - `rooms/{id}` {type dm|group, members, owner, name, names, last, lastBy, lastAt} và `rooms/{id}/messages`. DM có id `dm_a_b`.
- Chấm xanh online lấy từ `presence`. Chưa đọc: so `lastAt` với `localStorage['nexus-read-<id>']`.

## Một tài khoản cho cả Nexus và Loopy, thẻ trang cá nhân (11/2026)
- Loopy lấy tên và ảnh đại diện từ `profiles` (bảng `PROF` trong script Loopy, hàm `pname`, `av`), không còn dùng tên lưu riêng. Trang hồ sơ Loopy có nút Sửa tên & ảnh (→ #sign-in), Kết bạn, Nhắn tin.
- Thẻ trang cá nhân `#pcModal` (`openCard(uid)`, `window.NexusHub.card`): ảnh, tên, trạng thái online/bạn bè, số Video / Người theo dõi / Đang theo dõi (từ `users/{uid}` và video Loopy), nút Theo dõi, Kết bạn, Nhắn tin, Xem video. Mở bằng cách bấm ảnh hoặc tên trong danh sách mọi người, trong tin nhắn, hoặc tên người ở đầu chat riêng.
- Trang Tài khoản (#sign-in) có phần sửa tên + chọn ảnh đại diện (`#siAcct`, `ND.setProfile`).
- API dùng chung giữa hai script: `window.NexusHub` {ready, dm, friendToggle, friendLabel, card} và `window.NexusLoopy` {open, follow, isFollowing, videosOf}.

## Cloudinary cho Loopy (11/2026)
- Tài khoản Cloudinary của chủ web, cloud name `znot6i1w`, upload preset `loopy_unsigned` (Unsigned, thư mục `loopy`, bật Disallow public ID). Đã ghi vào `firebase-config.js` (`NEXUS_VIDEO_UPLOAD`).
- Đã thử tải một video thử 1 giây lên thành công (nằm trong thư mục loopy trên Cloudinary, có thể xoá).

## Nexus Legends (MOBA 5v5) — moba.js
- Game MOBA gốc (lấy cảm hứng thể loại, KHÔNG dùng tướng/tên/UI của Liên Quân). Thẻ "Nexus Legends" trong #arena, launcher `window.NexusMobaUI` trong index.html, nạp `moba.js?v=3`.
- Nguồn tách phần ở /home/claude/moba/p1_core.js … p9_match.js; build: `cat p1..p9 > moba.js`.
- 8 tướng: kael, brakk, nyra, elara, vex, lumi, zoltar, thorn; 15 trang bị; 3 đường, trụ, nhà chính, quái rừng (bùa xanh/đỏ, rồng…).
- Màn: sảnh chờ (showcase 3D), chế độ (Dễ/Thường/Khó), tướng, hướng dẫn, chọn tướng (24s), loading, trận, kết quả. Lưu `nexus-moba-save` (cấp, trận, thắng, MVP).
- Điều khiển PC: WASD/chuột phải di chuyển, Space đánh, Q/E/R chiêu, F tốc biến, B về nhà, Tab bảng điểm. Mobile: joystick + nút, kéo nút chiêu để ngắm.

## Nexus City — nâng cấp đồ hoạ (25/11/2026)
- Xe: thân dựng bằng `carLoft` (mặt cắt superellipse theo profile hông xe, bo góc, kính vát vào), mui sơn tách từ khoang kính, mâm 5 chấu, lốp bo, đèn/xi nhan, viền chrome, tay nắm, khe cửa, hốc bánh tối.
- Toà nhà: `wrapGB` ghi lại mọi khối nhà → `buildDetails()` thêm gờ tầng, phào mái, lan can mái, chân tường, cột góc, vây kính (toà kính), buồng kỹ thuật/thang trên mái.
- Cây: thẻ lá alpha (`broadleafGeo`, `coniferGeo`, `LEAFM`, `NEEDLEM`, `instFol`) cho cây phố, cây thị trấn, rừng thông.
- Cỏ: `GRASS` (instanced quanh người chơi trên đồi/rừng, chỉ máy tính).
- Chất lượng tự hạ từng bước: độ phân giải → bloom → bóng. Texture anisotropy tối đa. Xe/người đi đường nhiều hơn (34 trên máy tính).
- index.html nạp `city.js?v=20261125g`.

## Nexus City — Story mode "Lật đổ Ông Trùm" (26/11/2026)
- Menu: Tutorial · Vào thẳng thành phố · Story mode (panel `#cStoryP` có 4 bước, luật 3 mạng, phần thưởng). Đổi chế độ khi game đang chạy → `sessionStorage['nexus-city-boot']` + reload rồi tự vào.
- city.js `opt.mode==='story'`: save riêng `nexus-city2-story` (không đồng bộ cloud), bắt đầu $1.500. Code ở khối STORY MODE (trước `function frame`).
- Chương: 0 mua súng → 1-5 trùm ở oldq/harbor/highland/minetown/westside (boss + đàn em kiểu guard, mỗi trùm 1 mảnh thẻ, +$2.000) → 6 Tháp Syndicate (cửa ở vỉa hè downtown gần tâm, sân thượng dựng ở x=5600 kiểu "interior" mở, thành phố giả bên dưới) → trùm còn 25% máu thì lên trực thăng, bắn rơi → màn PHÁ ĐẢO + pháo hoa.
- Chết: `wasted()` → `stDied()` trừ mạng, tỉnh ở bệnh viện giữ tiến độ; hết 3 mạng: mất thẻ, quay về trùm 1, hồi 3 mạng.
- Phần thưởng lần đầu: `localStorage['nexus-city2-legend']={done,claimed}`; chế độ thường lúc tải sẽ cộng $100.000 + xe `legend` (CAR_T.legend, VEH.legend unique, không bán ở shop) vào gara. Chơi lại story không nhận thêm.
- _dbg.story để test (SS, stSpot, stEnterTower, heli...).

## Nexus City — Bóng rổ (26/11/2026)
- Khối công viên (12,12) thành công viên thể thao: 2 sân ngoài trời 28x15 (FIBA) có rào lưới, 6 cột đèn, ghế, bảng tên. Giữ nguyên chuỗi random của thành phố (cây/ghế công viên được tạo vào mảng giả).
- Nhà thi đấu trong nhà: room 'court' ở x=4900 (sàn gỗ maple vẽ canvas, bảng rổ kính, giá đỡ bọc đệm, khán đài 2 bên, bảng điểm LED cập nhật theo điểm ném, đèn trần). Cửa ở mặt trước sân vận động (gdoor 'court'), POI trên bản đồ.
- Ném rổ: đứng trước rổ trong 10 m, bấm E (bbOption/bbShoot/bbUpdate). Tỉ lệ vào giảm theo khoảng cách, ngoài 6,75 m = 3 điểm; vào rổ +$10 / +$25.
- Chế độ chơi bóng (HP): E ở sân → cầm bóng. Tấn công: J ném (tư thế gom-bật-ra tay-giữ tay), K layup (2 bước, bật 1 chân), L úp rổ (dưới 3,8 m, treo vành), Space đảo bóng (crossover, có thể "bẻ cổ chân" bot). Phòng thủ: J cướp, K/Space chắn. Nút bấm trên màn hình (.nc-hp) cho cả PC lẫn điện thoại.
- Solo 1v1 với bot (hp1v1): nửa sân, tới 11 điểm (2/3 điểm), đổi bóng sau khi ghi điểm, bắt bóng bật bảng của đối phương phải đưa ra ngoài vạch 3 điểm. Thắng +$500. Bảng điểm trong nhà thi đấu hiện tỉ số.

## Báo cập nhật + chặn từ bậy (26/11/2026)
- MỖI LẦN publish: chạy `python3 tools/bump.py "ghi chú"` trước khi commit. Nó đổi `<meta name="nexus-build">` trong index.html (+dev) và ghi `version.json`. Trang đang mở kiểm tra /version.json mỗi 60 giây (và khi quay lại tab): khác build → màn hình "Có bản cập nhật mới / There's an update" với nút Tải lại (tạm dừng game đang chơi).
- `window.NexusMod` (script trước firebase-config): `guard(...texts)` chặn từ bậy tiếng Việt (có/không dấu, từ mơ hồ khi bỏ dấu chỉ bắt khi có dấu — đánh dấu '!') và tiếng Anh (leetspeak, f.u.c.k, kéo dài chữ). 3 lần → cấm viết 1 tiếng (localStorage 'nexus-mod' theo uid). Gắn vào: setProfile, addDoc, createMatch, sendMessage, addFeedback, addSong, makeGroup, sendRoom, postVideo, addComment.

## Guest mode (Khách)
- Onboarding auth step: link "Tiếp tục với tư cách khách / Continue as guest" (cloud mode only) → ND.continueAsGuest() sets LS 'guest' and keeps the anonymous Firebase user → profile step (name + avatar saved with updateProfile on the anonymous user).
- ND.user.guest = anonymous && LS guest. ND.isGuest. needChat() lets guests sendMessage; other features still need needUser().
- Main app: chatOK() gates CommsHub (channels, DMs, groups, people). Profile docs carry guest:true → "Khách" badge (.guest-badge) in chat, rooms, people list, profile card; sidebar shows "Khách (Guest)"; account page shows a guest note.
- firestore.rules: chatter() = signedIn() && notBanned() for channels/profiles/friends/rooms; profiles allow 'guest' key. User must re-paste rules.
- Signing in with email/Google clears the guest flag.

## Story mode cinematics (city.js, "story cinematics" block before "free mode: collect")
- CIN director: cine({type:'tip'|'intro'|'stamp'|'title'|'fail', wait, hold, slow, at:npc, steps, ...}). wait=true freezes time (CIN.ts eases to 0, frame() runs step(dt*CIN.ts)), letterbox bars, desaturated view, Space/Enter/E/J or click continues. Non-wait cards slow time to `slow` for `hold` seconds.
- Stingers synthesised in cinSfx ('in','out','boss','stamp','fail','win','slow'); game audio ducks while a card is up.
- Script: stOpening (title + mission 1), stArmed, territory title in stSpawnGang, stIntro (boss freeze-frame, camera turns to him, pointer ring), stFightTip (first exchange), stHalf, stKeyStamp (k/5 cards), Syndicate Tower open, stTowerIntro, bodyguards-down, stHeliTip, heli smoking, stHeliDown, stFail, stWantedTip, stLowTip. One-time tips are stored in save.story.tips.
- Boss/town names are bilingual via L() in ST_TOWNS. Debug: game._dbg.cin.

## Story film "Món nợ của Cha" (city.js, block "STORY FILM" before "free mode: collect")
- playFilm(shots,cb): in-engine cutscenes. Each shot: {tod,px,pz,inside,cam:[{p,l},{p,l}],follow,setup(),acts:[[t,fn]],tick(),lines:[[who,vi,en,delay]],card,loc,flash,music,cut,dur,tail}. The world keeps simulating (step) with the player hidden; frame() runs movTick instead of step/camUpdate while MOV.on. Hold Space (or press the skip bar) to skip.
- Voices: Web Speech API (speechSynthesis), vi-VN or en-US by language, pitch/rate per CAST member; falls back to timed subtitles.
- Actors via makeHuman + animHuman with poses (cross, reach, hug, wrench, cry, recline, KO). Fire/smoke sprites + point light for the flashback. Synth score per mood (sad, hope, tense, fire, title).
- filmOpening (homecoming, burned garage, flashback with the Lantern Elder, hospital, Uncle Tư, title), filmEnding (hospital, coast drive in the Legend car, credits). stVictory plays the ending, then the reward card (stVictoryCard).
- phoneCall(who,lines) HUD calls while playing; stCall(k) after each key card (k=4 is the Uncle Tư betrayal). Boss Vương says his line in the tower intro (cine o.say).
- Debug: game._dbg.film.go(i) / run(frames).
- Names (Nov 26): Joseph (hero), Oscar (sister), Jonathan (father, "Father"), Uncle Philip, bosses Lantern Mike / Shark Henry / Cloud Rio / Silver Michael / Desert Han, Boss Vương. Fixed bodies in ST_BODY / VUONG_LOOK used by both films and fights.
- Opening film has a Syndicate scene on the tower roof (filmGang): five henchmen intro cards (movWho), Boss Vương card, orders, "Yes, Boss!" salute. movWho = freeze-frame name card + ring on the actor.

## Loopy game filters
- loopyfx.js (window.LoopyFX): 15 canvas effects. In the studio camera mode the camera is drawn to #stCv (720x1280) with the colour filter and the effect, and the canvas stream (+ mic mixed with effect sounds) is what MediaRecorder records. Pick a filter, then record (recording starts the game); "Chơi thử" previews it.

## Nexus City Multiplayer (mode 'multi')
- Start menu button "🌐 Multiplayer · Chơi chung" → begin(false,'multi'); uses the free-mode save. Needs Firebase Realtime Database: databaseURL in firebase-config.js (asia-southeast1), rules in database.rules.json (paste into RTDB → Rules).
- city.js MP block: each client writes /mp/players/{uid} every 0.2 s when something changed (pos, heading, speed, car type/colour, interior, punch, look) with onDisconnect().remove(); others are rendered as humans (makeHuman + animHuman) or cars (makeCar + syncCar) with name-tag sprites; "Online: N" pill. NPCs/traffic/police stay local.
- Graphics pass (Nov 26): HDRI reflections (HDR block near GLASS; Poly Haven day/gold/night via RGBELoader from jsDelivr, applied as envMap to registered reflective materials only, probe-checked). Cars: LED strips, projector lenses, sporty body kit (splitter, skirts, diffuser, exhaust tips, rear wing, hood vents), 10-spoke rims with brake discs. Humans: wrist and ankle joints (H.wrL/R, H.anL/R), hip sway, shoulder counter-rotation, heel-to-toe feet, running arms, idle breathing/weight shift/head look.

## Graphics tiers (city.js GFX = 'low' | 'mid' | 'ultra'; index.html buttons data-gfx, localStorage 'nexus-city-gfx')
- Smooth(low): no post-processing, 1024 shadows. Good(mid): bloom/grade/FXAA, HDRI reflections + IBL, PBR normal maps, 2048 shadows.
- Ultra: + SAO ambient occlusion, god rays, roughness maps, 4096 shadows, DPR up to 2, cutscene depth of field (PP.dof in movCam).
- HDRIs and PBR textures come from Poly Haven CC0 (dl.polyhaven.org, 1k). Grass keeps its own colour (normal map only).
- Water: procedural normal texture WN, animated in step. Wet roads: ASPH.envMap = HDRI.
- adapt() turns AO/god rays off first when FPS drops.

## Gun aiming (city.js, block "gun aiming" after the input keys)
- Desktop: B (or J) raises the gun → AIM.on, pointer lock, aim-assist snap (aimAssist). While aiming: mouse movementX/Y or WASD/arrows move cam.yaw / AIM.pitch, player stands still; B again (hold for auto guns) fires along the screen centre (fireWeapon raycasts from the camera). Right click / Esc / switching to fists / entering a car lowers the gun. Left click never fires.
- Crosshair .nc-cross: .aim when aiming, .hot (red) when the centre ray hits an NPC or the story helicopter.
- Mobile unchanged (block button aims, punch button fires).

## Shops 2 · robberies · Nexus Mall · doors everywhere (city.js block "SHOPS 2", before buildParkCourts)
- New shop types in SHOPTYPE (+ SHOPS menus): mart24, barber (save.hairStyle/hairCol/beard → playerLook), nails, pharmacy, tech, jewel, watch, optic (save.glasses), bags, toys, books, cosm, fashion units, arcade, food court (pizza, boba, pho, bbq, sushi, kem, coffee).
- Street rooms 'mart24','barber','nails' at x 5100/5180/5260. furnish(F,type,y,lv,roomId,R) builds a shop in a unit frame UF(...): counter, cashier (extra), menu act, safe, robbery registration.
- Robbery: ROBS / robTick. X at a till (or aim a gun at the cashier 0.5 s) → armed: hands up + bag; unarmed: 3 punches, KO, till. Then E at the safe → 5 s crack (dial, clicks) → door swings, cash flies (money credited at spawn). Stars 2 → 3, 150 s cooldown per store. Existing shops got cashier+safe automatically (autoSafe flood fill).
- Mall: ROOMS.mall at x 6300, 64×48, floors y 0/6/12, atrium |x|<12,|z|<8. mallGround() gives floor/ramp height; colliders carry lv (0/1/2 or 'A'/'B' for escalator sides) and y0; lvOK() in resolve/inBld. Escalators A (L0 east → L1 west) and B (L1 west → L2 east) carry 1.3 m/s. Elevator ELEV in the back core (shaft |x|<1.6, -20<z<-16), SHOPS.elev menu, call from landings.
- Entrances: west-town "NEXUS TÂY MALL" door and the biggest downtown building (SP.mall).
- Doors everywhere: every building face without a door gets one (office/hotel/ware/flat, 1 in 6 small ones become mart24/barber/nails with merged signs SIGNGB). ~1500 doors.

## CommsHub unread counts (index.html, after markRead)
- hubCount(): for each room newer than lastRead (localStorage, default last 3 days) counts messages from others since then (limit 99) → HUB.unread; hubBadge() puts a green .nav-count on the CommsHub menu link; roomRow shows the number.

## Last Zone upgrade (lastzone.js)
- Graphics tiers save.quality low/mid/ultra (old 'high' → ultra), QP table; PP module copied from city.js (night/weather removed); HDRI + leafy_grass normal map + procedural water normals on mid/ultra. Lobby "Đồ hoạ" buttons (data-lzgfx) → opt.onRestart (launcher destroys and recreates the game).
- Grass material switched to MeshStandardMaterial (Lambert DoubleSide hack failed to compile: vLightFront redefinition).
- Real item models in itemGeo (plate carrier, helmet, bandage rolls, medkit, ammo cans/shell boxes); guns on the ground use gunMesh; new gunGeos with receiver, rail, mag, stock, optics.
- Multiplayer (save.play 'multi'): RTDB lz/q queue, lz/inv invites, lz/m/{mid} {seed,t0,p}, s/{sid} state 10 Hz, e/ events (f fire, h hit, x out, p pick, d drop). Need 10 (?lzneed=N for tests), 30 s timeout. Seeded RNG (RNG/rr) for loot, cars, plane, zone; zone and plane follow server time. Needs the "lz" section of database.rules.json pasted into Firebase.

## Mouse look + gun mode (city.js)
- One click on the canvas → pointer lock (mouseLock); document pointermove with movementX/Y turns cam.yaw / cam.pitch (AIM.pitch when armed). Lock is released when paused, map or shop open. .nc-lock hint when not locked.
- Desktop: holding a gun (2-4) sets AIM.on automatically (shoulder camera, centre circle), WASD walks at 4.4 (Shift 7.2), B/J fires (hold for auto). 1 puts the gun away.

## Secret jet chain (city.js, block "THE SECRET JET" before buildParkCourts)
- bmarket room (x 7100) on the GDOOR nearest the harbour town, SHOPS.bmarket: key card $2500 (save.towerCard), wipe wanted, armour.
- office lobby lift act → towerLift(true) → penthouse room (x 7200, R.door moved away; lift act goes back to the office). CEO safe (makeSafe ×1.35): 7 s crack, first time $8000 + save.secretKey + waypoint, later $2500 with save.ceoCool 5 min.
- HANG: locked hangar at airport x -400, z 695-752, keypad E (needs secretKey) → doors slide, collider off, save.hangarOpen. SJ = makePlane("sjet") (sjetGeo, SJM clearcoat, PT.sjet max 230). E by the front-right door → sjcabin room (x 7300) with cockpit act → sjFly(). Plane collision now skips colliders with off/lv.
- NOTE: city buildVC ignores rot, pre-rotate geometries.

## Two malls
- buildMall(id,X,Z,title,lineup,tint) builds a mall; MALLS.mall (x 6300) and MALLS.plaza (x 6420). MALL is the current mall (set from P.inside). Each has its own elevator (M.elev). Nexus Plaza shop door (SP.shops clothes) → XROOM clothes:plaza. The downtown mall building converts all its doors to mall and skips buildings with SP.shops.

## 2026-11-28 — Nexus City multiplayer fix
- Stale-player check now uses Firebase `.info/serverTimeOffset` (a device with a wrong clock used to drop everyone → "2 online vs 1", one-way visibility).
- Write errors are no longer swallowed: a toast + "connection error" on the online pill.
- Shared world: each player sends the traffic/peds around them in `mp/players/{uid}.w` (c: cars, p: peds with look seed). Others draw them as ghosts (mpEnts). When two players are close, the one whose uid sorts later becomes guest (MPGUEST): it removes and stops spawning its own traffic/peds and shows only the host's.
- Peds in multi mode get seeded looks (seedLook) so ghosts look identical. No rules change needed.
- Limitation: ghost cars/peds of the host can't be hijacked/hit by the guest (they still push you away).

## 2026-11-30 — Home garage + premium cars
- Lost purchases: index.html skipped cloud saves after a mid-game sync (`stale`), so the older cloud copy won on next load. City saves now always sync.
- 10 premium bodies p_drift…p_aero (CAR_T + PREM: name, price, accent, colours): own silhouettes, premKit (wings/bars/grilles…), light bars, accent rims, underglow, tinted glass. Never in traffic. Nexus Motors sells only these.
- Speeds: spec.top hard cap in carStep (300 km/h premium, 500 km/h legend); steering calmer above 45 m/s; player car sub-steps at speed.
- ownCar(c): hp getter fixed at 100 → owned cars never break.
- Garage: building on the house driveway (SP.myGar), room 'mygarage' at x 7500 with 12 bays (GAR, garShow, garDrive, page panel if >12). Buying sends the car there + waypoint.
- Old saves: street-car types in save.garage are migrated to the premium of the same class.

## 2026-11-30 — MP ride-along
- In multiplayer, walk up to a friend who is in a car (moving < ~22 km/h) and press F/E: P.ride = their uid. Your position follows their car (mpTick), your body hides, you send r:<uid>; their screen hides your avatar and says you're riding. F again, or them leaving the car, drops you beside it (mpRideOff). The car stays theirs (nothing changes in their garage).

## 2026-11-30 — Premium top speeds by price
- PKMH: drift 200, storm 215, shark 230, classic 245, volt 260, royal 275, titan 290, raptor 305, neon 325, aero 350 km/h (legend stays 500). Shop text and drive-out banner show each car's speed. All reach top in ~4–7 s.

## 2026-11-30 — Car photos in Nexus Motors
- carThumb(type,color): renders the car once in a small studio scene with the game renderer (main canvas, then drawImage crop → JPEG data URL, cached in THUMB). Shop items with `img` get .nc-carpic + button.car layout. Buying gives the colour shown (PREM.cols[0]).

## 2026-11-30 — Story: twist, harder finale, rev button, $500k
- Story gunmen (n.story): range 46, fire every .5–.9 s (bosses 3-shot bursts), hit .52, dmg 8+chapter (bosses 16). District bosses 900+220i hp, crews 5+i × (200+30i).
- Finale (stStartTower/stTowerTick): Vương 2600 hp + 8 guards, backup waves at 66%/33%. At 20% → stTwist → filmTwist (Philip shoots Vương, reveals he ran the Syndicate and the ch4 apology call was bait) → SS.twist=1 (checkpoint: retries start at Philip). Philip 3400 hp, shielded (n.inv, hurtNPC ignores) while red-jacket guards live; reshield + 5 guards at 66%/33%. At 12% he flees in the heli: 450 hp, bullet-proof for 3 s, smg + rockets (red ring telegraph, 40 dmg, r 4.6), guard waves every 22 s. Heli down → victory. SS.twist resets with lives.
- Reward $500,000 (+ Legend). Credits list Philip as a villain.
- Rev: revCar (top ≥ 300 km/h: raptor, neon, aero, legend) → Space = rev (engine pitch, exhaust flames, pops) instead of handbrake.
- NOT tested in the browser (browser tools unavailable this turn); node --check only.

## 2026-11-30 — Houses for sale
- HOUSES (hs1..hs6, $25k → $3M) on blocks 12,2 (3 lots), 12,1 (2 villas), 12,0 (mansion) — ESTATE map; those blocks skip the generic houses. Exteriors built in the garage-EXT phase (vertex-coloured boxes, real glass, lit windows, pools/fountain, for-sale board hidden once owned via houseSigns()).
- Interiors: rooms hs1..hs6 at x 8000+130·t, furniture kit HK (bed=sleep to morning+heal+save, fridge, TV, shower/bath, PC=Nexus Motors online, wardrobe, safe=stashAtHome, gym=run boost, piano, bar, pool, cinema, shelves, stairs, garage door).
- Door: not owned → "For sale" → shop buy_<id>; owned → enter; MP: player data `hs` lists owned ids, friends near the door get "Visit X's house". 
- hs4–hs6 have a garage (exterior roll-up door + door inside the house) into the same 'mygarage'; GAR.from decides where the car comes out; deliveries waypoint to the best owned garage house.

## 2026-11-30 — Admin gift
- adminGift(): free mode, once (save.adminGift). If the signed-in email is in window.NEXUS_ADMIN_EMAILS (the site admin list, 1 entry): +$10,000,000 and every premium car + legend added to save.garage. Retries every 3 s for 2 min while sign-in loads. No email is hard-coded in city.js.

## 2026-12-05 — White Mansion rebuilt (hs6)
- Room h 11, floors: ground y0, upper y5.5 over z<-2 (front half is a double-height hall). HGROUND[id] ground fn (mansionGround) + HLV; colliders/acts/seats carry hl / y (globals IY, IHL used by itb/ibox/cyl/sph/glow/chair/sofa/act). resolve/inBld skip colliders of the other floor; sitDown uses seat y.
- Walkable 28-step grand staircase with carpet + gold rails; gallery rail upstairs.
- Ground: luxFloor (marble + gold inlay), 3 rotating crystal chandeliers, turntable with your best car (legend > priciest premium), fountain with particles, aquarium with swimming fish, butler NPC (bows, full heal), fireplace with flickering flames + TV, velvet sofas, grand piano stage, pool with animated water, bar, gym, billiards, chef kitchen, 12-seat dining, garage door.
- Upper (herringbone floor): master suite (velvet bed, wardrobe, safe, bath, bubbling jacuzzi), home cinema with an animated film, library/office (PC).
- houseTick (in shopsTick) runs animations and moves the 3 room lights between floors. New ITX: luxFloor, herring, luxWall, velvetG, velvetR, leather. Windows everywhere now framed city views (pframe(VIEW)).

## 2026-12-05 — Mansion estate + livelier homes
- Mansion interior 60×40. Glass doors on its right wall → roomHop to 'hs6g', an open-air estate (room noCeil, R.open, R.doorTo back into the mansion), 120×90 at x 9200: terrace (fire pit, BBQ with smoke), infinity pool with waterfall particles, loungers/umbrellas, swim-up bar, hot tub, tennis court, helipad + helicopter (spinning rotors), formal garden (hedge rings, grand fountain with particles, statues, roses, topiary), koi pond with swimming koi + bridge, gazebo, putting green, tree avenue, pergola dinner table, palms, lamps, butterflies.
- Shared animation runner runAnim/HANIM[roomId] (spin, spinX, uv, fire, fish, koi, fly, fount, bub, fall). Live TV channel canvas TVTEX used by every TV.
- Other homes: ceiling fans (all), fireplaces + aquariums (townhouse, villas), herringbone / gold-inlay marble floors and panelled walls.
- Mansion exterior: 34 m wide, 3 storeys, iron fence with gold rail + lit gate pillars, hedges, topiary, lamp avenue, flower beds, roof balustrade.

## 2026-12-06 — Smoother multiplayer
- Both games: snapPush/snapAt snapshot buffer per remote (render ~100 ms in the past, interpolate between real snapshots, short extrapolation when late).
- Nexus City: pose sent every 0.05 s (20 Hz) with ref.update(); the world ghosts (w: traffic/peds, now with a sequence q) every 0.15 s, buffered at 340 ms.
- Last Zone: state sent every 0.05 s (was 0.1).

## 2026-12-06 — 25 Hz everywhere
- Nexus City: pose + world ghosts every 0.04 s (world sent with every update); render delay 90 ms. Last Zone: 0.04 s, 90 ms.

## 2026-12-07 — Nexus Expressway
- HWY: rounded-square ring 16.5 m outside the edge road (D=HALF+16.5, corner R 44), 2 lanes each way, jersey median with lamps, guard rails (inner rail has gaps at odd city streets), openings where other roads cross (ROADX hill road, WILD.roads, causeway), green gantries every 210 m, 120 signs. Own traffic (c.hwy: lane, dir, speed 94–122 km/h, brakes for anything ahead) spawned near you by hwyTick; drawn on the map in orange.

## 2026-12-07 — Expressway fixes
- The river-bank walls outside the city were blocking it: split around the highway band. Any other collider on the carriageway is switched off after build (all 4 lane lines sweep clean with resolve()).
- beachH flattens sand under the ring (hwySD rounded-square distance) and the sea mask skips the band, so it is asphalt everywhere (no sand / water over it).
- Inner rail opens at every city street (14 per side). Rails taller, bright with yellow reflector bands; median white with a yellow top.

## 2026-12-07 — Elevated expressway
- Analytic ring (hwyAt/ringS/hwySD). Ground ring stays; above it a 4-lane viaduct at HWY.Y=9.5 on single columns with hammerhead caps (colliders hl 0). 16 ramps (2 zones per side, each carriageway: 1 on + 1 off); in a zone the outer lane of the deck peels down to the ground road. hwySurf(x,z,y) gives deck/ramp/ground height; player car keeps c.y, walker uses it via the ground line; HLV outdoors = height>4.5 (deck rails hl 1, ground rails hl 0, ramp rails/separators always). syncCar draws c.y>.25 cars at height with pitch; camera target uses car y; car-car / car-ped hits ignore other levels. Highway traffic: inner lanes, 60% on the deck. MP sends car y.

## 2026-12-07 — Expressway widened, fewer glitches
- Ring moved to D=HALF+20 (corner R 46), half-width HWY.W=12: 3 lanes each way (centres 2.5 / 6.1 / 9.7), on the deck and on the ground.
- Ramps are 2 lanes wide (band HWY.RB=4.35 → 12), 150 m long with an eased profile (smoothstep blend) so the foot meets the ground road with no step; hwySurf snaps up from 0.12 m.
- Terrain flattened in a ~35 m corridor around the ring (HGRID + wild grid, factor clamp((|hwySD|-17)/18)); hill pines skipped within 18 m; parked cars cleared within 13.5 m; river-bank colliders split at HALF+5.5 / HALF+33; beach/sea thresholds 14 / 15.5.
- Bigger hammerhead caps (18 m), gantries span the 6 lanes, crossing gaps detect at 16 m. Tested: lane + corner sweeps clean, terrain ≤ .04 under the road, a car climbs the ramp to 9.5 and comes down the off-ramp.

## 2026-12-07 — Road wear, suspension, expressway accidents, cafés
- Road features (RF list, 8 m hash RFH, rfH/rfProf height fields, buildRoadWear after buildHighway): potholes (some wet), open holes, patched swells, speed humps (yellow/black, warning signs 14 m before, near schools/hospitals/homes/parks), expansion joints every 32 m on the deck plus a few worn deck spots. lv 0 = ground, lv 1 = deck. roadOff(x,z,lv) adds the .25 kerb of every city block (onWalk).
- susStep(c,dt,vf,yaw) replaces the old suspension: 4 corner springs (K 170, C 6.2) with bump stops and free fall past full extension, sampled along the path (up to 24 substeps for the player). Wheels follow the ground, body heaves/pitches/rolls. Player gets thump/clunk sounds + camera shake; deep holes slow you and jolt the steering. City traffic slows for humps (rfHumpAhead); expressway traffic also uses susStep.
- Accidents (ACC, accTick from hwyTick): every 2.5–4.5 min near the ring, 2 wrecks (kind 'wreck', noEnter, smoking) on a carriageway's edge lanes 230–380 m away, away from ramps. Police car then ambulance (new type 'ambulance' on the van body, CẤP CỨU 115, flashing bar in bg.userData.amb) drive in on the through lane with sirens, park; cones (knock-able), sign, waving officer, paramedics with stretcher. Then they leave and the wrecks vanish when out of view. Expressway traffic slows past it. Kind 'acc' skips parkedPhysics.
- Cafés cafe1..cafe5 (rooms at x 10000+60i): Old Quarter, Nexus Roastery (spinning copper roaster), Cloud Book Café (bookshelves), Sea Salt (swaying hammocks), Little Attic Egg Coffee (fairy lights, fireplace, cats). Each takes over a 'flat' door in the city, with a sign, ☕ plate and plastic stools outside; own menu SHOPS.cafeN; on the map (SP.cafes). runAnim gained 'sway'/'swayY'.
- _dbg.rw exposes RF, ACC, accStart, roadOff, susStep for tests.

## 2026-12-07 — Suspension calmed down
- susStep: K 105, C 11 (~1.6 Hz, ζ≈0.55), accel pitch -acc*.0022 (max ~2°), roll .006 (max .04). No bump-stop spring any more: a corner may not sink more than 7 cm below its wheel — it is lifted kinematically and gets the ground's closing speed ×0.9 (no launch). Velocity and angle clamps (y −.15….4, pitch ±.1, roll ±.08). Offline check: hump at 90 km/h → body +10 cm, pitch .05; kerb .25 → settles at .25.

## 2026-12-07 — Fast-food shops
- Block `FAST FOOD: four fast-food chains` right after the cafés block in city.js. Rooms ff1..ff4 at x 10400+60i (16×16, R.bright): Boom Burger (spinning burger), Nexus Crispy Chicken (spinning bucket), Moon Pizza (pizza oven with fire anim), Lightning Hot Dog (roller grill spinX). Each: counter with registers, light-box menu (menuTex) + promo boards (promoTex), kitchen line, 3 staff in brand caps, 2 order kiosks by the door (act → openShop), booths (sofa) + tables (chair) for eating, menus `SHOPS.ffN` (5 items, last = full heal combo).
- Street side takes over 'flat' doors away from cafés (targets [110,-250],[-300,60],[60,170],[320,30]): glowing sign, striped awning, pole sign with icon, 2 umbrella tables with customers. Listed on the map via `SP.fastfood` in poiList. Invented names only.

## 2026-12-08 — Multiplayer up to 128 Hz
- Nexus City (mpTick): pose sent once per frame, capped at 128 Hz (`MP.t=Math.max(-.02,MP.t)+1/128`, so 144 fps screens still get ~128). Speed `s` uses the real elapsed time. Traffic/people ghosts (`w`, mpWorld) stay 25 Hz (`MP.wt`), name/look/houses (n,k,o,cap,hs) every 0.5 s (`MP.st`), all fields on the first `set`. Receivers keep the full child via child_changed, so nothing is lost.
- Last Zone: `MP.sendT` same 128 Hz cap.
- Both: remote render delay 90 → 60 ms (snapAt), snapshot buffer 24 → 40.
- Real rate = the screen's frame rate (60 on most, 120/144 → 120/128). Firebase RTDB guideline ~1,000 writes/s per database: about 8 players at 128 Hz.

## 2026-12-08 — Multiplayer 45 Hz (for ~20 players)
- Owner asked for room for 20 players: pose cap lowered 128 → 45 Hz in both games (`+1/45` in city.js mpTick and lastzone.js `MP.sendT`). 20 × 45 = 900 writes/s, under the RTDB ~1,000/s guideline. World ghosts still 25 Hz, render delay 60 ms.

## 2026-12-08 — Multiplayer: shared sky, better shared traffic
- Owner: rain/sun differed between players, and a car one player saw was missing for the other.
- Time and weather in mode 'multi' come from the server clock (`MPOFF` = `.info/serverTimeOffset`, `wNow()`): `mpHour()` = (s/30+17)%24 (same 12-min day), `mpWeather()` = 110 s slots, target from `wHash(slot)` (0 / .35 / 1, same odds as before), ramp .04/s from the previous slot's target. Lightning is a hash per half second. `weatherUpdate` and the `tod.hour` line in `step` branch on `MPMODE`. Sleeping does not skip time in multiplayer.
- `mpWorld` sends the nearest cars/people first (was the first 40 in array order, so with expressway traffic the car next to you was often cut). Up to 56 cars, 40 peds; accident cars (kind 'acc') included.
- Guests send `g:1`; a guest is never picked as someone's host (fixes chains A-B-C where C saw no traffic). Becoming a guest clears its own expressway accident (`accClear`).

## 2026-12-08 — Expressway rebuilt with exit / ramp / merge lanes
- Owner's screenshot: old ramps made the deck's outer lanes drop in place, leaving a near-vertical asphalt slab and a 9.5 m cliff. Rebuilt.
- Ring moved out to D=HALF+26 (`HWY_D0`, also used by `hwySD`). Deck and ground each keep 3 through lanes per direction (half-width W 12, lanes 2.5/6.1/9.7).
- Zones (`hwyZones`, placed in buildHighway after crossing gaps are known; a crossing may only pass under a zone where its lane is ≥5.5 m up): 2 per side, 290 m each = 70 m end lane + 150 m ramp + 70 m end lane, as a 4th lane at offset 12.4..`zoneW` (HWY.AW 16.4, 40 m tapers). Per side in travel order: off-ramp (exit lane on deck → ramp → merge lane on ground), then on-ramp (exit lane on ground → ramp → merge lane on deck). Ramp record: {a,b,s0,s1,sd,dir,on,up}; `hwyZone(s,sd)`, `rampAt(s,o)`, `rampY` (whole zone), `hwySurf`.
- Rails: edge rails open where the zone lane is level with them; zone outer rail along the whole zone, inner rail along the ramp; colliders every 2 m (cars burst through 4 m post gaps at speed). Slim columns under the zone lane (colliders only above 5.4 m).
- Paved links from city streets to the ground ring on the inner side. Signs: LỐI RA 300 M, LỐI RA, LÊN CAO TỐC, LÀN NHẬP · NHƯỜNG ĐƯỜNG. Gantries skipped inside zones.
- Highway AI uses all 3 lanes; outer-lane cars take a ramp about half the time (`H.z`), switching deck/ground at the end.
- Other: terrain/beach/pine/parked-car/river-collider bands widened for the wider road; west river collider now ends at -HWY_D0-22. `_dbg` exposes HWY, hwySurf, hwyAt, hwyZone, rampY, hwySD, ringS.
- Tested headless + dev: lane sweeps clean on both levels and along every zone lane; a car drives up an on-ramp and down an off-ramp; AI cars use ramps.

## Open sea, swimming, flooded cars, marina and yachts (9 Dec 2026)
- **Sea floor:** `beachH` now keeps sloping past the old -3 m clamp down to about -46 m (gentle bumps far out). `seaFloorAt(x,z)` gives the floor height or null (land, quay/pier `PADS`, river mouth, airport, hills). `seaZone` marks the sea and beach band the player and wet cars may enter: `resolve` allows it only while the global `SEAOK` is true (set around `playerUpdate` in `step`). Deep floor mesh past the beach strips (vertex colours by depth). Water material is `DoubleSide` so the surface shows from below.
- **Sea life (snippet after `const dummy`):** `SEA` object: 85 reef clusters (instanced brain/branch/fan/tube coral, rocks, starfish), swaying kelp (`seaKelp`), fish schools drawn around the reefs nearest the camera, turtles, rays, a whale (`SEA.big`), a sunken cargo ship (`SEA.wreck`) and 3 treasure chests (`SEA.chests`, $15k/$4k/$8k, once each, `save.chests`). `seaLifeTick` only animates while swimming or under water.
- **Swimming:** `swimStep` (called in `playerUpdate` before walking): deep water (floor < -1.3) starts swimming, body pitched with `P.swP`, Space up, C/Ctrl down (phone: jump/block), Shift fast. Oxygen `P.o2` lasts 40 s under water, then HP drains, then `wasted()`. Shallow water slows walking (`P.wade`). HUD air bar `seaHud`. Under-water view `seaCamFx` (blue fog, sky hidden, tint overlay); camera stays above water unless diving.
- **Cars in the sea:** `seaCar` (after the car substeps): the car sits on the floor (`seaCarPose`), drags, `c.flood` rises, at depth > 1 m it stalls (`c.stall`; stolen cars also get hp 0). Deeper than 1.9 m the driver is pushed out to swim. Wet parked cars use `seaParked`; an owned stalled car is removed (towed) once you are 60 m away, it stays in `save.garage`, so bought cars never break.
- **Marina (North Harbour):** pontoon continues the south finger pier east to x 772 (`PADS`+`AREAS`), sales office on a platform at x 616–630 (`MARINA.desk`, E opens `SHOPS.marina` via `marinaShop`), map point "Bến du thuyền Nexus".
- **Yachts:** `YT` = y1 Silverwave $45k, y2 Seagull $120k, y3 Pearl $260k, y4 Sunset flybridge $550k, y5 Nexus Royale $1M. Models: `yHull` (lofted hull with stripe/boot bands, smooth normals) + `yParts` (buildVC body, glass, chrome, night light strips), `makeYacht`. `YB` holds every yacht (showroom ones until bought). Owned positions in `save.yachts[k]={x,z,h}`. Driving: F boards (`boatToggle`/`boatBoard`), `P.boat`, `boatDrive`→`boatStep` (throttle, steering, drag, `boatClear` keeps them in deep water, off pads and other yachts, falls back to a straight move), `boatPose` bob/pitch/roll, wake `WAKE`, splashes `splash`, engine hum `yAudioOn`. F leaves onto a dock if one is beside the boat, else into the water.
- **Cabins (snippet before `function z1_`):** rooms yt1..yt5 at x 11600+ (`YROOM`), sea-view windows `YVIEW`/`ywin`/`ywinZ`/`yport`. yt5 grand salon + master suite + spa/gym; its door leads to the open-air sun deck `yt5d` at x 13000 (pool, hot tub, loungers, bar, DJ, swim platform, open sea plane). E at the helm when stopped or beside your yacht: `yachtCabin`; showroom yachts can be toured (`P.ytour`). `yachtRoomExit` returns to the helm or the dock. Yacht room animations and TV run from `seaTick`.
- `_dbg.sea` exposes SEA, seaFloorAt, YB, YT, MARINA, boatBoard, boatLeave, buyYacht, yachtCabin, swimStep, seaCar, beachH, boat.
- Tested headless (local server, r128): walking into the sea and swimming, diving to the wreck, drowning, chest, a sedan driving off the beach until it stalls, buying and driving the Nexus Royale, every cabin and the sun deck.

## 2026-12-09 — Look pass for people, crumple damage for cars
- People (`makeHuman`, extra geos added right after `HG2`): sunglasses are now solid black glossy lenses (`G.lensL/lensR`, bridge, hinges, temples, material `SUNM`); the cap is a dome crown + band + button + curved peak (`G.crown/band/button/peak`); hair gets spike tufts built by `tuft()` (`G.spk` short, `G.spkTall` new style `'spiky'`, `G.spkBuzz`, `G.strands` for long/pony/bun, `G.fringe` bangs on women), two-tone for texture, hidden under a cap. Faces: eyelids, two-part lips, lashes and blush on women. Rounded shoulders (`G.delt`). Seated driver bust (`bustGeo`) shows sunglasses and cap.
- Barber sells "Tóc dựng gai / Spiky"; `randomLook` men can get `'spiky'`.
- Cars: `dentCar(c,wx,wz,imp)` caves in the body, glass and trim around the hit point with noisy crumples (cap `DENT.max` .42 m, flat normals on hit triangles). Each car clones its mesh geometry on the first dent; `dentFix(m)` restores the shared geometry when a pooled car is reused (in `makeCar`). Called from wall hits in `carStep` (>6 m/s), `carPairs` (>6 m/s, both cars), `lampHits` (>8 m/s) and expressway accident wrecks (`accStart`). Owned cars (`c.owned`) never dent. Test hooks `_dbg.dentCar/dentFix/makeHuman`.

## 9 Dec 2026: Nexus One cabin wider and taller
- Owner said the jet cabin was too low to see anything. `room('sjcabin',…)` is now 7.2 wide, 20 long, 3.4 high (was 4.4 × 17 × 2.3), so the interior camera (clamped below `R.h`) has room.
- Bulkhead now has a real doorway, club seats moved to cx±2.2 with side tables, a third seat pair at z0+15.2, bigger windows, taller front view, gold ceiling strips at `R.h`, lights follow `R.h`.

## 9 Dec 2026: mid-air collisions, freefall and the parachute
- `SKY CRASH` block (before `crumple damage`): `AIR.bots` = 5 low bot planes (cessna/jet) circling the city at 140–320 m, plus `AIR.sky` and `AIR.traffic` count as bots. `skyCollide(pl)` runs from the plane branch of `playerUpdate` while airborne (radii `SKYR`).
- A hit calls `boom()` (fireball + smoke sprites + `BOOM.dm` instanced debris that bounces and rests 12 s) and `skyDown(p)`: the plane tumbles down trailing smoke and blows up on the ground. Bots respawn after 45–50 s (`p.gone`); free hangar planes get `wreck=30` and go home through the old wreck logic. NEXUS ONE has `SJ.keep` and is put straight back in its hangar (`skyHome`).
- The player is thrown out: `bailOut(pl,auto,hit)` sets `P.fall` and `fallStep` runs it (gravity to 55 m/s, steer with WASD, roofs count as ground). Hitting the ground without a canopy calls `wasted()` (hospital). With the canopy (< 15 m/s) it is a safe landing.
- Parachute: "Dù nhảy / Parachute" $2,500 at Long Range Guns (`save.para`, reusable). Key 3 = `paraKey()`: opens it while falling; inside a flying plane it jumps out and opens it; on the ground it only shows a prompt. F in a flying plane also jumps out when you own one. Mobile: the jump button or the weapon icon opens it.
- Keys changed to the owner's layout: 1 bare hands, 2 = `gunKey()` (hold a gun, press again to cycle owned guns), 3 parachute. Key 4 does nothing now.
- Test hooks `_dbg.sky` {skyCollide, bailOut, paraKey, enterPlane, SJ, BOOM, gunKey, fall}.

## Diving fix (9 Dec 2026)
- Owner could not dive. While swimming, `yachtOption` now shows a permanent hint "Giữ C để lặn · Space để nổi · sâu N m" (phone: hold Block). The camera drops to body level once you are 0.9 m under (`cy=Math.min(cy,t.y+.9)` in camUpdate). Ctrl no longer dives (Ctrl+W closes the browser tab). Map point "Tàu đắm · rương kho báu" at `SEA.wreck`. city.js `?v=20261209dive`.

## 9 Dec 2026 · Price cut on houses and the Nexus Royale
- `const HOUSES` in city.js: hs1 20,000 · hs2 64,000 · hs3 160,000 · hs4 440,000 · hs5 960,000 (all −20%); hs6 The White Mansion 3,000,000 → 1,900,000 (owner said "biệt thự giảm còn 1.9 triệu"; the only house above 1.9M is the mansion).
- `YT` y5 Nexus Royale superyacht 1,000,000 → 950,000. Signs and shop menus read the price from these, so nothing else changed.

## Beach crossings and longer dives (9 Dec 2026)
- Air under water lasts 150 s (`P.o2-=dt/150`), refills in 1.5 s at the surface.
- `buildHighway`: beach crossings on the east and south straights every 140 m away from existing gaps (`HWY.beachS` = ring s, `HWY.beachX` = points). They set `p.gap` (opens both ground rails and the median) before `hwyZones` runs, so zones keep crossings only where the deck lane is high. Zebra stripes and "🏖 LỐI RA BIỂN" signs both sides.
- Ground highway traffic stops for a walker on a crossing: `seaTick` sets `HWY.xing` (crossing s) when the player is on foot within 9 m of one; `hwyAI` brakes to stop 13 m before it.

## Clothing 2.0, real nails, wearable accessories (9 Dec 2026)
- `CLW` (defined right before `function makeHuman`): 20 tops (`CLW.TOPS`) and 20 bottoms (`CLW.BOTS`) with painted canvas fabric (stripes, pinstripe, plaid, floral, denim, argyle, knit, corduroy, heather, mesh...) plus details (collars, buttons, pockets, zips, lapels + tie, jersey numbers, belt loops, back pockets, cargo pockets, rips, cuffs). `CLW.dress(H,o,F)` runs at the end of `makeHuman` and swaps the tagged meshes (`userData.cp` T/U/F/P/K/L/S) to textured materials with cylindrical UVs (`uvs`). NPCs are untouched (no textures, same draw calls).
- Save: `save.top`, `save.bot`, `save.tops[]`, `save.bots[]`, `save.nail`, `save.nailLong`, `save.watch`, `save.chain`, `save.ring`, `save.bag`, `save.lip`, `save.acc{}`. `CLW.pack/unpack/apply` turn these into the look; `playerLook()` and `lookFor(k,o,cap,w2)` use them; online players send `d.w2`.
- Shops: mall unit `clothes` is now "Shop Áo Lụa / Silk Tops" → `SHOPS.tops`; unit `urban` is "Shop Quần Urban / Urban Pants" → `SHOPS.bottoms`. `wearList()` builds the lists with garment pictures (`CLW.thumb`, shown via `it.thumb` in `renderShop`). Wardrobe lists owned tops/bottoms too. Plaza mannequins wear the new clothes.
- `accShop(id)`: nails (9 colours + long acrylic + remove, `CLW.nailThumb` pictures), watch, jewel (ring/chain), bags (tote/backpack/handbag), cosm (lipstick) now show on the character. Old gift items in `save.items` count as owned.
- English: more strings wrapped in `L()` (arena/court signs, radio, GPS prompts, mission objectives, wardrobe). index.html: switching language while the city is open sets `langDirty`; pressing Continue saves and reloads so every 3D sign is rebuilt in the new language.

## 9 Dec 2026 · Nexus City renamed to Solaria
- Game name "Nexus City" is now "Solaria" everywhere it was shown (index.html, city.js banners, story cards, dictionary). Places inside the city (Nexus Tower, Nexus Mall, Nexus Air…) still use Nexus.
- Logo chosen by the owner: round badge, sun rising over three sea waves, orange/yellow wordmark. Inline SVG with classes `sol-brand`, `sol-ic`, `sol-wm`, `sol-slogan` (CSS after `.c-start h2`), on the game card and the city start screen (`#cStart`). Gradient ids are `solSun/solSky/solClip` + suffix A (card) / B (start screen).
- Slogan: "Every day is a new sunrise" / "Mỗi ngày là một bình minh mới" (dictionary entry). The cover art in `drawArtHD` (k==='city') now draws SOLARIA + EVERY DAY IS A NEW SUNRISE.
- Logo drafts: project files `solaria-logo/`.
- Update same day: owner switched to logo option 2 ("the O is a sun"). Inline SVG `sol-wm2` inside `h2.sol-h` (white S·LARIA, O = sunrise half-circle with skyline, gradient underline), slogan in `.sol-slogan` (italic). Gradient ids `solGA/solGB`, clip `solCA/solCB`. The cover art draws the same mark with canvas code in place of `title(...)`; the NEXUS FM billboard moved to W*.62 so it does not overlap.

## Fix: freeze when arriving at a GPS destination (9 Dec 2026)
- Owner: game froze near Nexus Plaza "and other places". Cause: `gpsUpdate` declared a local `let L=0` (route length) further down, so the arrival line `showPrompt(L('Đã tới ',...))` (made bilingual in the Clothing 2.0 commit) hit the TDZ and threw "Cannot access 'L' before initialization" every frame once within 9 m of the waypoint. `step` threw before render, so the screen froze.
- Fix: renamed the local to `rl`. Checked on /dev/ by arriving at 12 map points. Watch out: never name a local `L` in city.js.

## Engine sounds per car, starters, jet turbines (9 Dec 2026)
- `EVO` (next to `engineOn`): one voice profile per car type and per premium car (idle pitch, redline, wave shapes, filter, burble `am`, exhaust noise `nz`, gears `g`, turbo whistle `tb`, electric `ev`, starter kind `st` crank/super/diesel/bike/ev/prop, crank time `cr`). `evo(c)` picks it (type, then CAR_BODY, then sedan).
- Engine loop (`loopsInit`): two oscillators → lowpass → burble gain (`am` + LFO `elfo`) + band-passed exhaust noise; `wo/wg` whine for EV and turbo. `audioUpdate` computes rpm with per-car gear spans, gear-change drop, throttle (`c.tIn`, set in `carStep`), REV and a start blip (`ENG.blip`). Muscle-type cars pop on upshift.
- `engStart(pr)`: starter sound when getting in (called by `engineOn`); the loop stays silent until `ENG.ready`. Supercars pop after catching, the bus hisses its air brakes, the Volt chimes.
- Planes: `planeEngineOn(p)` from `enterPlane`. Cessna uses the `prop` voice through the car chain. Jets (jet, sjet, and the sightseeing airliner `P.tour`, muffled) use `jw/jw2` turbine whine plus `jr` roar and `jh` hiss, following `ENG.spool` (spools up from zero with igniter ticks via `jetStart`, spools down after leaving). Secret jet adds an afterburner rumble above 92 % throttle.
- Test hook: `_dbg.aud` (ENG, LOOPS, ac, evo, engStart).

## Inventory (I key) and calmer mall lighting (9 Dec 2026)
- Owner asked: press I to open an inventory (guns, clothes on the body, cards…), and Nexus Plaza mall was blindingly bright.
- Inventory: snippet before `function onKey`: `invOpen`, `invBuild` (own `.nc-inv` overlay + style), `invItems` (sections: weapons + armour/parachute, worn clothes with `CLW.thumb`/`nailThumb`, cards & keys: bank card, `towerCard`, `secretKey`, story key cards `stKeys()`, house keys, apartment; bag `save.items` + diamonds/gems; garage cars via `carThumb` + yachts), `renderInv`, `openInv`/`closeInv`/`toggleInv`. Tapping a gun calls `selectWeapon`. I / E / Esc / Backspace closes. Mobile button `data-b="inv"` ("Túi đồ", dictionary entry "Inventory" in index.html).
- Mall glare: cause was the sky environment map (photo HDR on high/ultra) lighting the white halls. `interiorLights` now nulls `scene.environment` inside `MALLS` rooms (`mallEnvHold`, restored on exit), mall hemi cap .26, `mallAmb` .12, skylight colour `#7f95a8`, entrance window glow .6. Brightness test: 176 → 129 average.

## 2026-12-10 — Plane passengers, chat, money transfer, toll booths
- Block `MP EXTRAS` in city.js (just before the admin gift / "free mode: collect" code). No database rules change: chat line `m`, money offer `tx` and its confirmation `ack` live in the player's own `mp/players/{uid}` node.
- **Plane passengers (multi):** the pilot sends `pl` (AIR.planes index+1), `pp`/`pr` pitch/roll, `pa` airborne, plane `h`/`s`. Receivers move their own copy of that plane (`mpPlaneSync`, `pl.mpBy`; `nearPlane` skips it; `mpPlaneRel` on leave, sends an airborne plane home). Board with F next to a stopped friend's plane (`mpRideNear`/`mpRideOpt`/`mpRideOn`, seats `SEATS` cessna 3, jet 8, sjet 6). `P.ridePl` = the plane: playerUpdate returns early, camera follows it (FP). `mpPlaneLeave(forced)`: on the ground beside the plane; in the air only with a parachute; pilot gone mid-air → parachute opens by itself, or rescue to the airport without one.
- **Chat (multi):** T or the 💬 button; `chatOpenUI`/`chatSend`/`chatAdd`, word filter `CHAT_BAD`/`chatClean`, lines fade after 14 s. onKey ignores keys typed in inputs.
- **Send money (multi):** stand within 3.6 m of a player on foot → 💸 button or Y → dialog (`txOpen`/`txSend`). Money is held at send, receiver credits once (`save.txIn` ids) and writes `ack`; no ack in 12 s → refund (`txFail`).
- **Toll booths:** `buildToll` puts 4 booths (one per side) on the inner side of the ground ring, away from ramp zones/crossings, with a white line across the road and signs; `SP.toll` on the map. `tollTick` (from step): stand inside (< 1.9 m) → every car (local, ghost or other player's) crossing the line at ground level pays $50; HUD panel shows the shift's total.
- Test hooks `_dbg.mpx`. Tested headless with a fake RTDB: toll ~$2,000 per 90 s, chat filter, receive/send money with ack, boarding a remote plane, riding up to 100 m, pilot leaving mid-air.

## PvP between players (10 Dec 2026)
- Block `PVP:` in city.js (just before `MP EXTRAS`). Multiplayer only. No blood: a player whose health runs out falls down for ~5 s (`pvpDown`), wakes at the hospital with no fine, and the attacker gets a "HẠ GỤC!" banner.
- Attacker decides hits and sends `hit:{id,u,k,d,fx,fz,t}` in its own `mp/players/{uid}` node with the next pose write (k: p punch, k kick, g gunshot, c run over, v car-into-car shove). Target applies it in `pvpRecv` (block, armour, knock-down; distance sanity check, 5 s age limit). KO notice `kb:{id,by}`; down pose flag `dn`; gunshots `sh:[...]` draw tracers for everyone nearby. No database rules change.
- Hooks: `pvpPick`/`pvpFoe` in `playerPunch` and gun auto-aim, `rayHit` kind `'mp'`, `pvpRam` in the mpTick others loop, `wasted()` diverts to `pvpDown` when `PVP.byT>time`. Test hooks `_dbg.pvp`.
- Damage: punches 55% of the NPC combo values, guns 60% of WEAP dmg (35% if the target is in a car), run over = speed×2.4 (cap 60).
- Not yet tested with two real players in the browser.

## 10 Dec 2026: car prices +20%, map place search
- Car prices: one line after `for(const k in PREM)VEH[k]=` multiplies every `VEH` price by 1.2 except `bike`, and copies it back to `PREM[k].p`. Nexus Motors now: Drift RS $18,000 … Aero Hyper One $108,000.
- Map search (`MAP SEARCH` comment above `function renderPOI`): `mapSearchBox()` adds an input above the place list (`.nc-msearch`), `mapNorm` strips accents (so "benh vien" finds "Bệnh viện"), `poiMatch` also checks the English name via `TT()` and keywords in `POIKW` (by icon colour). Enter sets the GPS to the first result; Escape clears. `MAPHIT` = current matches, drawn as yellow rings in `drawBigMap`. Input keys stopPropagation so typing "m" does not close the map.

## 2026-12-10 — House safe robbery (multiplayer)
- Every bought house (hs1..hs6) already had HK.safe; its act now uses safeTxt/safeUse. Own house or single player: shows your cash, stashAtHome as before. Yacht safes unchanged.
- MP visitor in someone's house (P.inside = hs id, not owned): E at safe → hrOwner picks the online owner → 8 s crack (robUI bar, stay within 2.6 m) → sends rb{id,to,h,k:'s'|'t'|'x'} on own node. Owner's hrMsgs: 's' = alarm banner + waypoint home (or rba a:-1 if robbed in last 10 min, save.rbCool); 't' = owner takes 25% of save.money (only if robber still in the house and not KO'd), dedupe save.rbIn, replies rba{id,to,a}; robber credits a. Robber KO'd (PVP.down) or leaves → 'x', owner told it was stopped. Robber cooldown 5 min (HROB.cool). Player data now carries mo (owner's cash) for the prompt.
- hrTick runs in shopsTick after ceoTick (robTick hides the bar each frame). _dbg.hrob for tests.

## 2026-12-10 — White Mansion estate: playable extras (hs6 / hs6g)
- Garden room hs6g is now 60 m deeper (GDN.ext; room centred at z -30, old content keeps z0 = R.z0+ext). New back area built by `gdnExtras` → `gdnPond` + `gdnGolf`.
- Koi pond (`gdnPond`, runtime `GP`, `gdnTick` from houseTick): natural rock rim with colliders, dark-centre bed, translucent water, waterfall + mist, lilies/flowers, reeds, deck + stone lantern, 22 koi with tail wiggle; "feed the fish" (`gpFeed`) makes them swarm + ripples. Old small koi pond and fake putting green removed.
- Mini golf (`GOLF`, `golfStart(i,course)`, `golfPhys`, `golfPlayer`): 3 holes (straight, L-shape, spinning bar), rails/posts/bar collisions, A/D aim, hold Space (or the on-screen button) for power. Hole-in-one +$100, round at or under par +$300.
- Tennis (`TN`, `tenStart`, `tenTick`, `tenPlayer`, `tenPredict`): real ball physics, net, in/out, 2-bounce rule, tennis scoring, first to 3 games (+$300). Auto-swing when the ball is in reach; A/D aim, W deep, S drop shot. Bot predicts the bounce; yellow ring shows where the bot's ball lands.
- `MG.on` ('tennis'|'golf') takes over playerUpdate (`mgPlayer`), keys (`mgKey`, E leaves) and the camera distance/pitch; UI `mgUI` reuses the .nc-hp look.
- Helicopter: plane type 'heli' in AIR.planes (`HELI.p`, `heliPad` from the t===5 exterior), pad behind the mansion; `planeStep` → `heliFly` (Space/Shift up/down, W/S, A/D; mobile Run/Jump buttons + stick), lands on roofs, bumps walls, no water landing, crash > 15 m/s. Locked unless hs6 is owned (`heliLock` in houseSigns). Garden heli act `heliFromGarden` boards it. Wreck/MP reset uses `home.y`.
- Mansion back door in the city (`H.bdoor`, houseOption) leads straight into the garden; the inside glass door got a "VƯỜN ➜" sign.

## 2026-12-10 — Private house copies per owner (multiplayer)
- P.hinst = whose copy of a house room you are in ('@me' or the owner's player id); hiMe() resolves it, sent as d.hi. hsRoom(id) = /^hs\d/ (includes hs6g garden). enterInterior(id,out,inst) sets it; entering a hs room from outside without inst = own copy; moving hs6↔hs6g keeps it.
- sameRoom(d) replaces every "(d.i||null)===(P.inside||null)" check (remote player visibility, minimap, pvpOk/pvpRecv, gunshots, txNear): in house rooms the copy must match too.
- Door: houseChoices(H) = own + online owners (houseOwners); one choice enters directly, more open the HPICK picker (houseEnter). Garden door (bdoor) uses the same.
- Safe robbery now targets the copy's owner (hrOwner via hiMe); owner only pays if the robber's d.hi is the owner's uid.

## Graphics rework + Laptop Destroy tier (10 Dec 2026)
- New 4th graphics tier `insane` ("💻💥 Laptop Destroy") in Nexus City and Last Zone. Buttons: `data-gfx="insane"` (index.html, city panels), `data-lzgfx` / `#lzQ` (lastzone.js).
- city.js: `ULTRA` (ultra or insane) and `INSANE` flags next to `const GFX`; every old `GFX==='ultra'` check now uses `ULTRA`. Insane: 2–2.5x pixel ratio, 8192 shadow map (clamped to maxTextureSize) over ±130 m, 2K Poly Haven PBR (`PBR.res`), AO 28 samples at full res (`AOS`), sun shafts 96 samples at half res (`GRS`), grass radius 50 and denser, cull 320, 64 peds / 58 cars. Never auto-downgraded.
- Smooth (`low`): `Q.cap=60` frame cap in `frame()` (`capNext`), fewer peds/cars (18/18), grass radius 20. Any tier: the pause menu redraws ~12 fps when not in multiplayer.
- lastzone.js: `QP.insane`, same `ULTRA/INSANE/AOS/GRS`, `QP.low.cap=60`.
- Good and Ultra unchanged.

- 10 Dec: Laptop Destroy button is purple (CSS `[data-gfx=insane]` in index.html, `[data-lzgfx=insane]` in lastzone.js).
- 10 Dec: tier renamed to "🔥 Meltdown" (code id stays `insane`).

## 2026-12-10 — Tuning shop (Xưởng độ xe)
- Bay on the Garage Sơn Mới forecourt (block `d==='garage'`, `SP.tune`), map point, E in a car within 4.8 m → `tuneOpenUI` (only cars with a save.garage record: bought cars + story Legend; `tuneRec(c)`).
- `TUNE_CATS`: eng, cyl, tur, muf, exh, gbx × 7 named parts, $2k–$100k, each {hp, kmh, am (gearbox accel mult)}. Saved per garage car: `o.mods` {cat:idx}, `o.mown` {cat:bitmask}, `o.mk` key.
- `tuneCalc(type,o,mods)` rebuilds acc/max/top from CAR_T (+ legacy o.tuned ×1.15); `tuneApply(c,o)` writes c.spec; `tuneTick` (in step) re-applies when P.car's key changes and draws the label sprite above P.car.
- `tuneStats(c)` → {hp,t100,top} for any car (racing can read it; t100 is the shown real-world-style number via `tuneT`, physics stays c.spec). MP: d.ts "hp,t100,top" every 0.5 s, `tuneRemote` label above other players' cars, `tuneDrop` in mpDrop.
- UI overlay `.nc-tn` (`tuneRender`, `tuneBuy`, keys 0–7, ←/→ tabs, E/Esc close → banner with totals). `_dbg.tune`.

## Drag race at the airport (10 Dec 2026)
- Red ring at the west end of the runway (`DRAG` cx -470, cz AIR.RZ, r 11); 402 m strip x -420 → -18, lane lines, checkered finish, START/FINISH banners, map point "Đua drag".
- **Single player:** in a car inside the ring, E → `dragStartSP`: 3 bots `DRAG_BOT` (Sao Băng easy ~9.0 s, Cuồng Phong hard ~7.0 s, Bóng Đêm extreme ~5.9 s; stock Aero Hyper One ~6.2 s, so the last one needs tuning). Bots are kind `'drag'` (noEnter, skipped by parkedPhysics), moved 1D by `dragBotStep`. Prizes $30k / $15k / $8k.
- **Multiplayer:** stopping in the ring in a car queues you (`dq` in your mp node). Leader = lowest uid in the ring; with 2+ racers it waits 12 s (`dl`), or starts at once with 5, and writes `dr:{id,t0,ln}`. Everyone in `ln` joins (`dragJoin`), finishes write `df:{id,t|dnf}`. `dragFinish` ranks: $50k / $30k / $20k / $13k, last −$1k (money may go negative; `fmt$` now shows "-$").
- Countdown 3-2-1 freezes cars on their lanes (`dragPlace`), new sfx `beep`/`go`, airliner landing held during a race, auto brake after the finish (`DRAG.brk`). Speed comes from `c.spec`, so tuning counts. Main loop hook `dragTick` after airUpdate; mp hook `dragMpOut(d)` in mpTick; `_dbg.drag`.
- 10 Dec: label redone as a small chip (512x64 canvas, scale 2.8x0.35, roof +0.75); MP name tag sits just above it.
- 10 Dec: tuning part prices ×3 (price[i]*3 in TUNE_CATS mk): $6k–$300k.

## Daily login reward (10 Dec 2026)
- Free/multi mode only (not story). A card "Quà đăng nhập / Daily reward" opens a few seconds after entering the game (after the tutorial), once per local calendar day.
- Cash by consecutive day: 1k, 2k, 4k, 8k, 16k, 32k, day 7 100k. Missing a day restarts at day 1. After day 7 it cycles to day 1.
- First day 7 ever also adds a mid-speed car to the garage: first not-owned of p_volt, p_classic, p_shark, p_royal, p_storm (else p_volt). Later day 7s give cash only.
- Save field `save.daily={last:dayNumber,n:1..7,car:type|0}`. Code: search `DAILY LOGIN REWARD` in city.js: `DLY_CASH`, `dlyNext`, `dlyClaim`, `dlyOpen`, `dlyClose`. Test hooks `_dbg.dly`.

## 2026-12-10 — Story mode: harder, replayable $500k prize
- Harder/longer: district bosses 1250+300i hp, crews 7+i × (260+40i); story gunmen fire every .42–.75 s, hit .58, dmg 10+chapter (bosses 19). Finale: Vương 3400 hp, 8 guards 320 hp, waves of 5×320; Philip 4400 hp, red-jacket shields 6×340(+60); heli 650 hp, escape waves 4×320.
- Reward: every win pays $500,000. `stVictoryCard` adds 1 to `nexus-city2-legend`.pend (also `wins`, `last`). Free mode load (block `if(!STORY){let lg=…`) pays pend×$500k, sets pend 0; the Legend car only when `claimed` is false (first win). Old saves (done, unclaimed, no pend) still get $500k + car. Money is paid even if the Legend car was already owned (e.g. admin gift).
- Replay = menu "Chơi lại từ đầu". Menu texts in index.html updated (reward line + dictionary, storyLine note).

## Bank heist $50k, clothes/jewellery +25% (10 Dec 2026)
- `heistUpdate`: vault payout is now a flat `P.dirty=50000` (was 18k–32k random).
- Prices +25%, rounded to 10: CLW tops/bottoms (`T2`/`B2` loop after NAILS), `OUTFITS` (loop before the car +20% line), and `accItem` for watch/ring/chain/bag (lipstick unchanged). Nails, hair, glasses unchanged. Owned items stay owned.

## Car paint liveries (11 Dec 2026)
- Garage Sơn Mới: removed the "Độ động cơ" ($2,500, +15%) item — the tuning shop replaces it. Old `o.tuned` saves still count (garageSpawn + `tuneCalc`).
- "Sơn xe · 10 kiểu" opens `SHOPS.paint` (`paintItems`): back, random solid colour ($300, clears livery), and 10 `LIVERY` styles (flame, race, camo, sunset, carbon, tiger, galaxy, bolt, check, sakura; $2.5k–$7.5k). Every paint still clears the wanted level when unseen (`paintFresh`).
- Pattern is drawn on a canvas (`livTex`: top half = side sheet, bottom half = top sheet) and sampled in the paint shader via `onBeforeCompile` from object-space position/normal (`livHook`, cache key 'nexus-livery'), so no UVs needed. `liveryOn(m,id)` / `liveryOff(m,col)` on a makeCar result.
- Saved as `o.liv` (+ `o.color` = style base colour) on the garage record; `liveryTick` (from tuneTick, every 0.5 s) re-applies it on owned cars; garage display, mansion display and shop thumbs (`carThumb(type,color,liv)`) show it; pool reuse clears it. Not sent in multiplayer. `_dbg.liv`.

## 2026-12-11 — Meltdown "real city" look, stage 1 (walls, haze, grade)
- Meltdown only (`INSANE`, not mobile). Other tiers unchanged.
- `MELTDOWN REAL CITY` block right after `const FAC`: `RFAC` maps every non-glass facade to a Poly Haven CC0 wall photo (red/brown/yellow brick, plaster, stucco, sandstone, concrete) and a realistic wall/trim colour (set synchronously so the building ledges built later match).
- `rfLoad` (1.2 s after start) loads the 1k diff + nor_gl photos; `rfDraw(m,R,dif,nor)` repaints the facade canvas in place (same 4x4 window rects and lit pattern, so night lights still line up): photo wall, string courses, lintels, deep reveals with shadow, framed glass with sky reflection, curtains/blinds, sills with rain streaks, air-con boxes, balcony rails. Adds a half-size normal map (recessed windows) and a gloss map (only glass reflects). `facade()` now keeps `userData.lit/win/p`.
- Post (`PP` final pass): uniforms `real`, `hzK`, `hzC` (const `HZB`): depth-based smog haze outdoors, desaturated photo grade with warm highlights, extra S-curve, lifted blacks, stronger vignette, a bit more bloom.
- Stage 2 (same day): Meltdown car paint in `makeCar` (clearcoat 1, roughness .3, metalness .42, env 1.25; premium cars still override). `CARC` is replaced in Meltdown by real-world traffic colours (right after `const CARC`). People: `SHIRT`/`PANTS`/`SHOES` replaced by muted real-world colours and `HUMAT` gets a Poly Haven `cotton_jersey` normal map (next to `const HUMAT`). Meltdown only.
- Stage 4 (same day): `MELTDOWN REAL CARS` block just above `function makeCar`. `RCAR` (Meltdown, not mobile) gives types sports/super/hyper/coupe a real glTF body: `models/concept.glb` (Khronos "Car Concept", CC-BY 4.0, credit in `models/CREDITS.txt`; logos scrubbed, simplified + meshopt, 4.2 MB). `rcarLoad` pulls GLTFLoader + meshopt_decoder (three 0.128 on jsdelivr) on first use; `rcarPrep` turns it to face +z and lifts the 4 wheel nodes into holders; `rcarApply(o)` (called at the end of makeCar via `rcarUse`) scales the body to the car's wheelbase, uses the car's own `paint` material on `Paint*` meshes (colour, liveries still apply), hides the old body meshes (door/hole/driver kept) and puts a model wheel inside each old wheel mesh (old wheel material set invisible) so spin and steering still work. Physics unchanged.
- 11 Dec: tuning prices now round(base*6.76/1000)*1000 → best part in all 6 categories = $2,000,000 (cheapest $14k).
- 11 Dec: prices reverted to price[i]*3 ($6k–$300k, full best set $888k).

## Sell back owned items (11 Dec 2026)
- Inventory (I) has a "💰 Bán lại đồ" toggle: `SELL` {on, arm, rate .75}, `sellItems()` builds sections (homes + apartment, garage cars + yachts, guns + parachute, outfits/tops/bots + accessories), `sellP(p)` = floor(75%). Tap twice to confirm (`SELL.arm`).
- Blocked while inside an interior (homes, cars), while driving that car, or aboard that yacht. Prize cars with price 0 (Legend) are not listed.
- `sellCar(i)` removes the parked world car and shifts `c.owned` indexes, fixes `save.gIdx`, clears `GAR.list`. Selling a house calls `houseSigns()` (sale sign back, heli lock).
- Tuning/paint spending is not refunded (base price only).

## 2026-12-11 — Store robberies pay more, repeatable
- `robReg`: every store pays $2k–$10k per robbery (till 1k–3k + safe 1k–7k; till-only stores 2k–10k). Per-shop `pay`/`spay` values are now overridden.
- Cooldown per store `ROB_CD` = 60 s (was 150 s). `robTick` resets a 'done' store in the current room once its cooldown passes, so the player can rob it again without leaving.
- `_dbg.rob` {ROBS, robStart, robNear, robReset, ROB} for tests. 69 robbable stores.

## 2026-12-11 — Back-to-back robberies, PVP knockout takes 10% cash
- `robStart`: if another store is still in 'regdone' (till robbed, safe skipped) it is closed ('done' + ROB_CD) instead of blocking the new robbery. Fixes robbing mall/plaza units one after another (same room). Wanted stars never blocked store robberies.
- `pvpDown` (victim): loses floor(10% of save.money), cash only; sends it as `kb.a`. `pvpMsgs` (attacker): credits `kb.a` once per kb id (dedupe list `save.kbGot`, last 30), banner "HẠ GỤC! +$…".

## 2026-12-11 — Police raid indoors after a store robbery
- Snippet before `function robTick`: `RAID` {room,t,waves,cops}, `raidArm(r)` (called in `robStart`), `raidBreach`, `raidTick` (in `shopsTick`), `raidSpot`, `raidSee` (rayHit clear shot), `raidClear`.
- 9–13 s after a robbery starts, 3 'cop' NPCs (flag `raid`, fixed `n.y` for mall floors) burst in at the door (crash sound, shake, banner "CẢNH SÁT ẬP VÀO!"), stars ≥3. Another wave of 2 every 22–30 s while the player stays, max 6 alive. Leaving the room or losing stars removes them.
- `npcShoot`: raid cops shoot with <3 stars too, aim at P.y, only with a clear shot. `rayHit` can hit the player indoors when `RAID.room===P.inside` (y relative to P.y). NPC render uses `n.y` when set.

## 11 Dec 2026 · Christmas theme (site + games)
- New `xmas.js` (loaded by index.html). On from 1 Dec to 6 Jan by device date; `localStorage['nexus-xmas']='on'|'off'` forces it.
  - Site: `body.xmas` red accent (admin gold kept), santa hat on logos, string lights, snow canvas (hidden while a 3D game is open), home card `.xm-card`, welcome card `.xm-hi` once a day (`nexus-xmas-hi`, waits for onboarding), and a welcome card the first time Solaria / Last Zone / Nexus Legends opens in a visit (`watchGames`).
  - `window.NexusXmas.snow(T,scene,opts)` = shader snow that wraps round the camera; `tick(dt,cam,hide,bright,renderer,center)`.
- city.js `CHRISTMAS (XMAS)` block before the first `spawnAt`: snowy grass (repaints `TX.grass`, whitens grass materials/vertex colours), lamp decorations `LIM.xd` (candy stripe + wreath) and `LIM.xb` (bulbs) that follow `lampPose`, `xmTree` (giant tree in Central Park, smaller ones in other parks, presents), `xmTick` in `step`. `_dbg.xm`.
- lastzone.js / moba.js: `XMS` snow after the camera is made, ticked in the frame loop.
- To switch off after the season: nothing to do (date check). To remove: drop the xmas.js script tag.

## 11 Dec 2026 · Novaterra City (second city across the sea)
- Owner picked the name "Novaterra City". The old city keeps "NEXUS CITY" on the map.
- **Top of city.js** (before `function heightAt`): `NV` (island bounds, `D` downtown centre, `MC` mountain, `HC` hill, `OR` mud park, `CW` canal half width), `NVBR` (bridge: 130 m east along road j=3 from x 452, 50° arc R 300, then straight to (1334,-985); 1.2 km), `brAt(s)`, `brQ(x,z)` → {s,lat}, `brY(s)` (deck 8 m), `brDeck`, `nvIn`/`nvBand` (deck limits used in `resolve`), `inNVR`, `nvCanX(z)`, `nvH` (grid `NVG` + canal bridge decks `NVBD`), `nvOnLand`, `nvMZ` (mountain pull 83 × slope). Bridge start points are pushed into `ROADX` so `buildHighway` opens the ring rails there.
- Hooks: `heightAt`, `inHills` (NV + bridge count as hills: slope + terrain following), `seaZone`/`seaFloorAt` (island and bridge deck are not sea), `resolve` (new rotated box collider `t:'o'` {x,z,ca,sa,hw,hd,r}; bridge barrier push), `carStep` (on the mountain the slope pull is 83×grade and throttle cannot hold a car that slides back; parked cars do not slide), main loop (`c.nv` → `nvAI`, `nvTick`), maps (`mapCur()`, `nvMap()`, `nvPOI()`, `poiList` returns NV places in NV), `planRoute` (via the bridge), respawn at NV hospital/police when in NV, `tuneOption` (`SP.tune2`), shop loop uses `SP.shops.concat(NVX.shops)`, wild fog when x>520.
- **Build** `NOVATERRA BUILD` block before CHRISTMAS: `NVX` (seeded). Roads (`addRoad`, Catmull-Rom `spl`, 4 m samples): entry, ring R150, plaza R50, 4 radials, east (arch bridge), mtn spiral (1.25 turns r 280→45, grades 10/20/30 %, summit ~250 m; mountain shape `MHT` = height by radius from the road), se, hill spiral, off (to mud park), north, coast, sw, bridge. Terrain grid 4 m (6 m mobile) carved round roads; colours painted per vertex (mud, rock, snow, sand, canal). Buildings via occupancy grid `OCC`, `obox`, `tower`, 8 inner-ring towers, twisted Novaterra Tower. 31 shops (`SHL`): doors to the same rooms (bank, hospital, police, mall, mart24, barber, nails, cafés, fast food, cinema, hotel, tea, sea, saloon, black market) plus `NVX.shops` (garage paint, cars, clothes, mart, guns, food, gym) and `SP.tune2`.
- Per frame `nvTick`: welcome banners when crossing, summit reward $10k–20k (once per 10 min, `save.nvSumT`), mud drag `nvMud` (jeep/pickup/suv/raptor/titan less), NV traffic `nvSpawnCar`/`nvAI` (lanes, chaining at road ends), island group hidden when far.
- `_dbg.nv` for tests. Local tests: sedan stops at the 20 % section, sports at 30 %, untuned super crawls, tuned super / hyper / premium cars reach the top.

## 11 Dec 2026 · Thiên Vân Tower sky deck (Novaterra)
- The twisted tower in Novaterra is now "Tháp Thiên Vân / Thien Van Tower". Ticket booth + gold lift doors + canopy at its south foot (D.z+24). Ticket $1,000 (`SKYT.price`), valid until you go back to the lobby or drive off.
- `SKYT` (declared before `heightAt`) holds state and the floor list `F` (slabs k 9/24/39/59 + rooftop at 323 m). `twrFrame/twrLoc/twrW/twrIn` sit next to it; `heightAt` returns `SKYT.y` inside the tower while `SKYT.on`.
- Snippet before `const NVMB`: `twrBuild` (booth, run lazily from `twrTick`), `twrFloorG(i)` (lazy per-floor group: floor, ceiling, lift core, mullions, glass, benches, telescopes on 60, rooftop kiosk + railing, direction signs to Nexus City / peak / mud park), `twrOption` (in `interactOption`), `twrBuy`, `twrOpen` panel (reuses tuning-shop CSS; keys 1-6 via `onKey`), `twrGo` lift ride overlay with altitude counter, `twrPlace`, `twrClamp` (keeps player inside glass, out of core/crown), `twrCam` (camUpdate hook), `twrOff` (safety: car/death/teleport). Tower collider is `NVX.towerCol` (turned `off` while up). Fog is pushed back while `SKYT.on` so Nexus City shows from the top.
- Note: an older `skyTick` (sky dome) exists, so the new functions use the `twr` prefix.

## 11 Dec 2026 · Fix: bridge invisible from Nexus City
- The long bridge was in `NVX.grp`, which hides while the player/camera is west of x 560, so from the beach you only saw it once on the deck. Its meshes (deck, slabs, markings, cables, signs, and its piers/lamps spliced out of the shared VC/EM lists) now live in their own group `NVX.brg`, visible whenever the player is outdoors (`nvTick`).

## 11 Dec 2026 · Thiên Vân Tower lobby + real lift
- Replaced the outside booth and the fade-to-floor overlay. Outside door (`SKYT.door`) → `twrEnter` puts you in the glass lobby (floor index 0 of `SKYT.F`, f=0). Lobby: ticket desk `TWDESK` with a cashier (`makeHuman`), rope queue `TWQ` (only blocks until the ticket is used), exit mat (`twrLeave`).
- Ticket: `twrBuy` ($1,000) sets `SKYT.ticket`, ticket mesh on the left wrist (`twrTicket`). It is used up (`SKYT.used`) when the lift first leaves the lobby; lift doors in the lobby stay shut without a ticket.
- Lift: `twrCabin` (one group, basic materials, two sliding door panels, canvas screen above the door + side screen + button panel, `twrScreen`). States in `SKYT.cab.st`: idle → closing → moving (SKYT.y/SKYT.f interpolate, player and camera carried) → opening. `twrGo(j)` starts a ride; the panel (`twrOpen`) opens from inside the cabin. `twrClamp` handles the core shell, the open door gap and the cabin; `twrCam` keeps the camera inside the cabin.
- Roof: the lift house is static (built in `twrBuild`), the old cyan crown box is now glow strips round the roof edge, and the mast starts above the lift house.

## 11 Dec 2026 · Big map: dots only, names on hover
- `drawBigMap` no longer draws place names (it covered the map). Icons are smaller (1.15 / .95). Names show only on hover (`MAPHOV`, existing tooltip) or for search matches (`MAPHIT`). A click/tap on a dot also sets `MAPHOV` so phones see the name. Same for both cities' maps.

## 11 Dec 2026 · Tháp Bình Minh / Dawn Tower (Nexus City)
- Second skydeck tower in Nexus City downtown block (10,8), centre (224,96), roof 255 m (80% of Thiên Vân's 323 m). Gold glass (`FAC.nxGold`), four setback tiers (half widths 16/14/12/10), white corner fins, gold bands, rooftop lift house and spire, collider `TWR.bm.col`.
- The block's downtown builder still runs (same random numbers, same door ids) but draws nothing: look for `TB` in the downtown branch; its office door is moved to x=1e6.
- The tower code is now shared: `TWR` (declared before `heightAt`) has `tv` and `bm`, each with floors `F`, `frame(F)`, `D`, `lobW`, `y0`, `signs`, lazily built floor groups `G`. `SKYT.T` is the tower you are in; `twrEnter(tw)`; all `twr*` functions read `SKYT.T`. Groups live in `TWG` (scene). heightAt hook now runs for any x, and the foot ground uses `SKYT.y` inside a tower. Novaterra's group stays visible while on a skydeck.
- Repo build helpers for this feature live outside the repo; the live code is the source of truth.

## 12 Dec 2026: health + hunger bars (Nexus City)
- Bug: the HUD health bar used class `.nc-hp`, which the basketball overlay also styles as `position:absolute;inset:0`, so the bars sat on top of the GPS street text above the minimap. HUD bars are now `.nc-bars` rows with `.nc-hpbar` (green ❤️ health `.nc-hpm`, blue 🍗 hunger `.nc-hu`, silver 🛡️ armour `.nc-ar` only when armour > 0).
- Hunger: `save.hunger` 0–100 (default 100). `hungerTick(dt)` runs in `step()`: empties in ~15 min (x1.3 when running/boosted). Below 25: banner "BẠN ĐANG ĐÓI" + orange bar. At 0: banner "ĐÓI LẢ!", prompt every 6 s, bar pulses red, health −1.2/s, natural regen off, can knock you out (`wasted()`); `wasted()`/`pvpDown()` give back at least 50 hunger.
- `eat(n)` = heal + hunger +n. Food/drink call sites use `eat` (restaurants via `takeFood`/table eating, bar, mart, 24h store, fridges, BBQ, pool bar, cinema popcorn, `ydrink`, vending). Medkits, rest, showers, spa etc. still only `heal`.
- Test hook: `_dbg.hun {HUN,hungerTick,eat}`.
- Food bag (same day): `PACK` (mi, comnam, nuoc, snack, banhmi, comhop: [vi,en,food,price,emoji]), `save.food` counts, max `PACK_MAX`=10 each. `packItem(k)` "🎒 … (mang theo)" items pushed into `SHOPS.mart24`, `SHOPS.mart`, `SHOPS.food`. Inventory (I) shows `packInv()` section first; tap = `packEat(k)` (eat + count−1). Hunger warnings say "bấm I" when the bag has food.

## 12 Dec 2026 · Novaterra International Airport (Sân bay Quốc tế Novaterra)
- Reclaimed platform south of the island: `NAP` (x 1150..2490, z -655..-250, y 3) + causeway `NAP.cw` (x 1547..1573) from the sw road at x 1560. `NAP`/`inNAP` sit at the top of city.js (after `NV`) and both rects are pushed into `AREAS`. Hooks: `heightAt`, `seaZone`, `seaFloorAt`; NV building occupancy grid keeps the causeway corridor free (one seaside building moved).
- Build `napBuild()` (snippet right after the NVX IIFE, own group `NAP.grp`, hidden when camera x<640 and not flying): wave-roof glass terminal `NAP.T` (x 1470..1850, z -602..-540, roof height `NAP.roofY`), tree columns, 6 check-in islands, departures board, café, duty free, 5 gates `NAP.gates0` with jet bridges and parked airliners (gates 2 and 4 widebody ×1.25), runway 09/27 along z -330 (60 m wide, x 1170..2470) with lights and approach lights, taxiway z -405, 70 m tower (beacon), hangars NV-1/NV-2, Nexus One VIP hangar `NAP.vip` (x 2270), fuel farm, windsocks, water patch past the old water grids.
- Flyable: `NAP.planes` (2 Cessnas, 2 jets, 1 Cessna) pushed into `AIR.planes` with `home.y`. Airspace check in `planeStep` also allows a 1650 m circle round Novaterra. `skyHome` uses `home.y`; ditching near Novaterra rescues to `NAP.arrive`.
- Nexus One: `sjBase(nv,go)` sets `SJ.home` (save.sjNV), `sjCall(nv)` = E at the VIP hangar front or at the old Hangar 0 front (owner only, `save.hangarOpen`). VIP doors open when owned (`napTick`).
- Flights: gate 3 desk in the new terminal and gate 1 desk in the old one, $300 (`NAP.fare`) → `napFly('nx'|'nv')` fade-teleports to the other terminal. `napOption` is chained after `secretOption` in `interactOption`.
- `NAP.tr` Novaterra Air airliner lands from the east, rolls, pivots, takes off (`napTick`, called from `nvTick`).
- Map: `NVMB.z1` → -200 and `nvMap` draws the airport; `nvHere` and `planRoute` count the airport as Novaterra (route goes via the causeway). POIs added to `NVX.pois`. Test hook `_dbg.nap`.

## 12 Dec 2026 · Novaterra Airport redesigned as a lotus (owner's reference picture)
- Same `NAP` system, new layout. Platform now z -655..720. `NAP.C` (1820,-200) hub, radius `NAP.RH` 52: round glass hall under a white shell roof (`hubY`, wood underside, oculus), indoor garden, 6 check-in islands, departures board, café, duty free, 10 tree columns.
- `NAP.piers`: 4 curved piers (quadratic curves, angles ±48°→±22° front, ±112°→±140° back, ~200 m). Each has a shell roof (`pierY`), glass walls with rotated colliders (`t:'o'`), seats, columns, and 3 gates (`NAP.pgates`, 12 in all): desk, sign, jet bridge, parked airliner (every third a widebody). Gate 1 desk = flight to Nexus City (`NAP.gates[].fly`).
- Two runways north-south at `NAP.RX` [1240,2400] (z `RZ0`..`RZ1`), parallel taxiways, links to the apron. Landside: ring road from the causeway, boulevard x 1820 with tree median, drop-off canopy, car parks P1/P2.
- Hangars NV-1/NV-2, tower (`NAP.tower`) and Nexus One VIP hangar (`NAP.vip`, doors face north at `zf`) sit at the back (z 425..495); SJ home there faces north (h=π). Fuel farm `NAP.tanks`.
- `NAP.tr` now lands on the east runway from the south. Map (`nvMap`) redrawn; `NVMB.z1` 740; `nvHere`/`planRoute`/heightAt use z<725; airspace check centre (1800,-500) r 2000.

## Novaterra Airport moved east of the island, nicer apron (2026-12-12, v ap4)
- The airport keeps its own local layout (same numbers as before) but `napBuild` turns the group a quarter round: `G.rotation.y=π/2`, `G.position=(NAP.OX=3475,0,NAP.OZ=410)`. World = `NAP.toW(x,z)` = (OX+z, OZ−x); headings +π/2.
- World rects: `NAP.W` (platform x 2820..4195, z −2080..−740) and `NAP.cww` (causeway x 2150..2825, z ≈ −1150, joins the island 'off' road). `inNAP`, AREAS, heightAt, seaZone, seaFloorAt, resolve (`x<4300&&z<-600&&z>-2200`), nvHere, NVMB, planRoute (CWP) and the NVX OCC reserve use them.
- Colliders inside napBuild go through `AC` → `napCol()` (box axes swapped, 'o' colliders ca/sa turned). Gates, arrive, VIP pad/front, POIs, WILD place, flyable planes, `sjBase` home are converted to world; the traffic airliner lives inside G (local coords). Water patch `NAP.wat` is world-space and shown with G.
- nvMap draws the airport with a canvas translate+rotate(−π/2) so the old local drawing code still works.
- Apron: new slab texture `APM` (7.5 m slabs, joints, stains, tyre marks). Terminal apron is local z −400..150, hangar apron 230..425, a garden strip with trees/flower beds between them. Per gate: yellow lead-in + stop bar, red safety box, painted number, belt loader, tractor+carts, catering truck, cones. Taxilanes round the piers, hold lines, service road, zebra crossing, flood-light masts, 6 remote stands R1–R6 with airliners, stairs trucks and buses.

## Novaterra Airport made smaller (2026-12-12, v ap5)
- Owner said the airport was bigger than the city. Platform is now local x 1320..2320, z −555..420 (about 1000 × 975 m, island is 1170 m). OX back to 3275, so world x 2720..3695, z −1910..−910; causeway x 2150..2725.
- Runways RX [1395,2245] (taxiways RX±52), RZ −480..380; links at z −100 and 260. Landside moved 100 m closer (ring road −538..−522, car parks −505..−410). Garden strip is one tree row (z 150..185), hangar apron 185..330, hangars/VIP hz0 330..400, tanks z 355/385, tower z 365. Remote stands at z −50/25/95.

## Longer Novaterra runways (2026-12-12, v ap6)
- Owner asked for longer runways and a slightly bigger airport. Platform local z −585..650 (≈1000 × 1235 m), runways RZ −540..610 (1150 m), causeway cw.z1 −580, socks moved, NVMB x1 3990. World platform x 2690..3925.

## 12 Dec 2026: Slam Zone (basketball) replaces Last Zone on the site
- New file `hoops.js` (`window.SlamZone.create(opt)`), launcher block `SLAM ZONE launcher` in index.html (`#sz` overlay, `[data-hoops]` button, `window.NexusSlam`), cover art `k==='hoops'` in `drawArtHD`. Last Zone card and home live card removed; `lastzone.js` and its launcher are kept (hidden) so it can come back.
- 10 players with real names (owner chose this): Curry, Jordan, Kobe, LeBron, Shaq, Giannis, Kyrie, Durant, Iverson, Rodman (`HEROES`, each has stats + signature skill on F, `ab.k`). Upgrades `UPG`/`UCOST` cost diamonds. Save is local only: localStorage `slamzone-save` (not in cloud SAVEKEYS because firestore.rules `saves` only allows lastzone/city).
- Single: 1v1/2v2/3v3/5v5, `DIFF` 4 levels (Legend very hard). 6-min clock, 24 s shot clock, tie = next basket wins. Keys: WASD, Shift, J shoot (hold, release on green; jump/block without ball), R layup, T dunk, E pass/call, Y spin, U crossover, O step-back, V behind-back, G steal, Space jump, F skill, C camera, Esc pause. Touch controls on phones.
- Core fns: `startGather/releaseGather`, `startDrive` (lay/dnk), `startMove` + `ankleCheck`, `doRel` (block + make chance), `doPass`, `doSteal`, `ballStep` (rim/backboard physics, tip-ins, out of bounds), `rules`, `aiTick/aiHandler`, `finish` (MVP `mvpOf`, diamonds, daily missions `MISS`).
- Online reuses the existing RTDB tree, no rules change: `lz/q/{sid}` presence with `g:'bb'` and ring `r`; leader creates `lz/m/{mid}` with `g:'bb'`, `lz/inv/{sid}`. Host-authoritative ball (`NET`, `netTick`, `netEvent`, `ballClient`); each client owns its own position. Tested with a fake RTDB (two pages) in /tmp only.
- Test hooks: `game._dbg` (`sim(dt)`, `startSingle`, `humanKey`, `G`, `B`, `enterLobby`, `LOB`).

- Same day: owner changed their mind. Last Zone card is back in TheArena; the Nexus Legends card is removed instead (moba.js and its launcher kept, hidden). Basketball rename pending.
- Basketball renamed to **Rim Rush** (owner pick). Only shown text changed: `GAME` in hoops.js, card, cover art, xmas banner. Code names `SlamZone`, `NexusSlam`, save key `slamzone-save` kept so saves stay.

## Novaterra bigger + Novaterra Residences (2026-12-12, v nv1)
- Owner asked: Novaterra bigger than the airport, more places to visit, 2 apartment towers over a mall, ~100 flats to buy (Metropole Thu Thiem style shared vs private lifts).
- `NV` now z −2450..−380 (grid gz −2540..−290). New roads `riv` (riverside blvd), `rivc` loop, `south`, `sgard`; towns nv_riv, nv_south. Reserved areas `nvaRes`; lake carved in `nat()` via `nvaLakeK`.
- Attractions (`NVA` object, build snippet before the trees block, logic `nvaTick/nvaOption/nvaRideEnd` before `const NVMB`): musical fountain lake (night show), Sun Wheel ($50 ride, `NVA.ride` lifts the player via `heightAt`), glass dome garden, flower clock, open-air theatre, lighthouse with beam, pier + beach bar ($15, +30 HP).
- Residences: podium "Aurora Mall" (`buildMall('nvmall',14000,...)`) + towers Aurora (A, 30 fl) and Celeste (B, 24 fl), sky bridge; doors `nvmall`, `nvresA`, `nvresB` (`tw`).
- Flats: `APX` (not `AP`, that is the airport). 99 units in `APX.by` / `APX.list`, types s1..ph = 1–5 BR + penthouse at 100k/170k/230k/390k/480k/650k; owned ids in `save.nvApt`; inventory shows a key card per flat (`apMine`).
- Rooms: `nvlobby` (reception → `openShop('apbuy')`, show-flat tours `SHOPS['ap_'+t]`, common lifts left, private gold lifts right), `nvliftc`/`nvliftp` cabins (`apRide`, `apRideTick`, floor counter + ding), `nvcor` corridor (6 door slots, `apCorDraw`, swipe `apSlotUse`), units `nvu1..nvu6` built by `apUnit` from `AP_MOD` modules + `AK` kits (private copies via `hsRoom` regex `/^nvu\d/`). 1–3 BR: shared lift → corridor → swipe card; 4–5 BR + penthouse: private lift opens straight into the flat (`apEnterUnit`).
- `aptTick(dt)` (called from shopsTick) runs rides, doors, LEDs, day/night window view, unit animations. Test hooks: `_dbg.ap`.
- Note: `apRide(kind,f0,f1,cb)` refuses while `APX.ride` is set.


## Flight film for gate tickets + car fix at Novaterra Airport (2026-12-12, v ap7)
- Cars sank at the airport: `syncCar` put the mesh at y 0 outside inHills. It now also uses heightAt when `inNAP` (inHills itself is unchanged, because it also drives the grass).
- `napFly` (not in multiplayer) plays `flyFilm(to,done)` through the story film player `playFilm`: walk from the gate desk to the jet bridge (attendant line), the plane at the bridge, seated in a cabin set (`flyCab`, built once, floats at y 420 above the departure gate) with the captain's welcome, takeoff on the departure runway, cruise card, landing at the other airport, then the teleport. Hold Space to skip. Ends come from `flySite('nx'|'nv')`; Novaterra uses `NAP.board` (gate 1 desk, inside, door, parked plane). Film state is `NAPFL`. CAST gets `me`, `att`, `pilot`, `pax0..5`.

## CourtDraft: "Khác" court with address (12 Dec 2026)
- index.html (and dev/): `#mCourt` select gains `<option value="other">Khác</option>`; choosing it shows `#mCourtAddr` (max 120 chars) + `#mCourtHint`. Submit requires an address (`#mCourtErr`) and stores it as `court`.
- Match card: Gym/Outdoor show as before; any other court shows the address as a Google Maps search link.
- Dictionary entries added for the new texts. Firestore rules unchanged (court is free text).

## Invite codes · Mã mời bạn bè (Solaria + Rim Rush, 12 Dec 2026, v ref2)
- Owner's rules: one code per account; a code works for one person only; whoever enters a friend's code gets the gift, the code owner gets nothing. An account can enter only one code. Gift: Solaria $80,000 + a 2-bedroom flat at Novaterra Residences; Rim Rush 1,000 diamonds (owner picked).
- Firestore (rules published 12 Dec): `refcodes/{CODE}` {uid,at,by,byAt}, `refowner/{uid}` {code}, `refuse/{uid}` {code,at,city,hoops}. Create code = batch refcodes+refowner; redeem = batch update refcodes.by + create refuse (rules check with getAfter/exists). Claim per game adds `city`/`hoops` once (transaction). Rules tested on the Firestore emulator (all cases).
- index.html: `NexusData.refMine/refStatus/refRedeem/refClaim`; overlay module `window.NexusRef` {open, close, claim(g), REW} (after the Rim Rush launcher), opened by any `[data-nref]` (button on the Solaria start screen). Code = up to 5 letters of the name + 3–4 digits (e.g. SAM123). Fires `nexus-ref` window event after redeem and after sign-in.
- city.js: `refGift()` after the adminGift poller: skips story mode; on claim adds money, first free `s2` unit of `APX.list` to `save.nvApt`, `save.refGift=1`, banner.
- hoops.js: `refGift()` after `saveNow`: +`REW.gems` to `SAVE.dia`, gift popup; menu button `data-a="ref"`.
- Test: `python3 tools/test_ref.py <repo>` (fake Firebase; `fakefb.js` gained `batch()`).

## 12 Dec 2026: Nexus as a phone app (PWA)
- New files: `manifest.webmanifest` (name Nexus, standalone, dark #08090c), `icons/` (icon-192/512, maskable-512, apple-touch-icon 180, logo-256 from the project's nexus-logo), `sw.js` (cache `nexus-v1`: pages network-first so updates still show at once; `?v=` js, three r128 and Google fonts cache-first; version.json, Firebase, music untouched), `pwa.js?v=20261212app1` (`window.NexusPWA.open()`, install guide modal `.pwa-m` with iPhone/Android/Computer tabs, warns about Facebook/Zalo/TikTok in-app browsers, one-time phone banner `.pwa-ban` hidden 14 days via `nexus-pwa-hide`, uses `beforeinstallprompt` for a one-tap "Cài ngay" on Android/Chrome).
- index.html: head meta (manifest, theme-color, apple-mobile-web-app-*), `#appSplash` (shown only in display-mode standalone, removed after load), "Cài app" button in the sidebar footer and a "Cài Nexus lên điện thoại" home card (`data-pwa-install`, hidden when already opened as the app). Old canvas-made apple-touch-icon removed.
- To bust the SW cache for everyone, change `CACHE` in sw.js.
- Follow-up: the owner couldn't find the button, so it is now also in the mobile top bar (lime, icon-only under 420 px) and in the home hero ("Cài app lên điện thoại"). pwa.js?v=20261212app2.
- 12 Dec: the owner's desktop Chrome showed a blank grey "Untitled" page right after release. The service worker is now OFF: sw.js unregisters itself and deletes its cache, pwa.js unregisters any worker. Old full worker saved in git history (commit e0e5165). Install still works from the manifest.

## CourtDraft: contact phone for "Khác" courts (12 Dec 2026)
- `#mPhoneF`/`#mPhone` shows only when `#mCourt` is `other`; required, 9–11 digits (`#mPhoneErr`). Saved as `phone` on the match (Gym/Outdoor send none).
- Match card shows `📞 phone` as a `tel:` link after the court. The hint warns that everyone who sees the game sees the number.

## Skyship Hotel · Khách sạn Skyship 5 sao (Novaterra, 13 Dec 2026, v ht1)
- Owner sent a picture of three towers joined by a boat-shaped roof with an infinity pool. Built on Novaterra's east shore (x 2138..2452, z ≈ -700..-585), east of the Sun Wheel and the fountain lake. Original name "Skyship".
- `HTL` (top of city.js, after `SKYT`): towers `X` [2180,2270,2360], centre line `ZC` -680, deck `YD` 169 (166 m up), hull ends `XA/XB`, half width `htHW(x)`, pool `HTL.P`. `heightAt` returns the deck (pool floor `PF` inside the pool) while `HTL.up`. `htRes` keeps the NV random trees out (filter before the tree meshes).
- Outside: `htBuild()` (right after `napBuild()`), group `HTL.g` in `NVX.grp`: twin-leg glass towers (east leg flares at the foot), podium lobby with sloped glass roof, porte-cochère + door `GDOORS` id `htl` → room `htlobby`, forecourt fountain (`HTL.jets`), palms (`htPalm`), SkyPark hull + plank deck + glass rails, infinity pool (water `HTL.rip`, caustics `HTL.caus`), loungers, 3 lift houses `HTL.lifts`, Sky Bar, Cloud Dining, 2 hot tubs, east observation deck (rope at `HTL.OBS`), telescopes. Colliders `HTL.cols` are off while up. Map: `htMap` in `nvMap`; POI pushed to `NVX.pois`.
- Interiors (block before the Residences logic): `htlobby` (60×44×16 m: reception under a gold SKYSHIP wall, 6 lifts left, Lobby Lounge bar + grand piano right, fountain with a gold-bead rain sculpture, galleries, concierge), `htlift` (glass back wall; `htView` scrolls the view texture `HTL.lvT` + shaft stripes `HTL.ls` while riding), `htcor` (8 key-card doors), rooms `htr1..htr4` made by `apUnit(t,cx,HT_CFG[t],HTL.T[t])` (apUnit now takes optional cfg/type). New modules `AP_MOD.minibar` (room service $80) and `AP_MOD.dining`.
- Rooms `HTL.T`: dl Deluxe $5,000, cl Club Suite $12,000, sk Sky Suite $20,000 (private lift), pr Presidential $50,000 (floor 54, butler). Price per night; `save.htl={t,f,no,left}` (game hours left; check-out at 12:00 noon, `htTick` counts down, `htSleep` skips to 8 AM). Reception shop `SHOPS.htdesk` (book/extend, free show rooms `SHOPS.httour`, SkyPark observation ticket $500 `HTL.tk` session-only, check out). Key card animation `htCard`.
- Lifts: `htRide(f0,f1,cb)` (reuses `apHud/apHum/apDing/apPick`), `htLobbyLift`, `htCorLift`, `htRoomDoor`, `htArrive`. SkyPark: `htToSky(i,obs)` puts the player on the real roof (`HTL.up`), `htClamp` keeps them on the deck/out of the lift houses (obs ticket: east deck only), `htSwim` = pool swimming (Space/C/Shift, climb out on any side but the infinity edge), `htOption` (lifts down, bar, dinner, hot tubs, loungers, telescopes), `seaCamFx` tints the camera blue under the pool water, fog pushed back while up. Safety `htUpOff` when far, in a car, dead.
- Test hooks `_dbg.ht`. Tested headless (three r128 from npm + Playwright) and on /dev/.

## Real-view windows · Kính nhìn ra ngoài thật (v ht2)
- Hotel rooms (htr1-4), Novaterra flats (nvu1-6) and the hotel lift cabin (htlift, now glass on 3 sides) show the real city instead of a painted picture.
- `PORT` (top, after HTL): list of window planes (`PORT.add(mesh,room,{glass|over})`), ShaderMaterial sampling `PORT.rt` in screen space.
- `portAnchor()` maps the room to a world spot: hotel rooms = west face of tower 1 at floor `save.htl.f` (tours: mid floor), lift = outside tower 1 west face, height from `HTL.lfl` (set in htView), flats = north face of tower A/B (`NVA.pt` = podium top, floor u.f; tours = top floor of that type).
- `portTick()` runs before `PP.render()` in frame: every 2nd frame (mobile 3rd, 0.35 res) renders the scene from the matching outdoor camera (kept just outside the glass, `wd`), with NVX/NAP groups shown, outdoor sun/hemi (`PORT.si/hi` stashed before interiorLights), longer fog, shadow map not re-rendered. Low graphics (no PP) keeps the painted views.

## Metro M1 · Tàu điện ngầm Nexus City ⇄ Novaterra (13 Dec 2026, v mt2)
- Owner asked: tunnel entrances all over both cities going down to one central station per city; one line only, new ⇄ old city; ticket 1k ($1,000).
- `METRO` (declared just before `function z1_(R)`): `price`, `tk` (session ticket), `ride`, `st` (stations by room id), `ent.nx/ent.nv` (street entrances {x,z,h,n()}), `gz` (gate line z).
- Rooms: `mnx` (cx 16300) and `mnv` (cx 16450) built by `mtStation(id,cx,city)`: train of 3 cars behind platform screen doors (one collider, board at the door gaps `S.gaps` via `mtBoard`), platform with pillars/benches/signs, fare gates (barrier colliders `S.bars` + paddles `S.pads`, open with a ticket or from the platform side, `metroTick`), concourse with 4 ticket machines + ticket office (`mtBuy`), stair tunnels and line map at the front. Front door = `R.doorTo` → shop `SHOPS.mexit` (pick any street exit of that city; item 0 = most central).
- Train car room `mtrain` (cx 16700, `mtTrainRoom`): seats, poles, scrolling tunnel windows (`METRO.tw/te` offsets), LED sign `mtLed`. Ride 22 s (Space / jump ×6), HUD via `apHud`, hum `apHum`; `mtArrive(to)` puts you on the other platform and sets `P.outside` to that city's main exit.
- Street entrances: `metroBuild()` (called right after `htBuild()`): glass kiosks with METRO canopy + totem, merged per material; colliders 'o'; `GDOORS` id `mt<city><i>`. Nexus City: 4 parks + sidewalk spots (t=0.5 of block sides, free-checked with resolve/GDOORS/shops), spread by farthest-point → 11. Novaterra: beside roads (not mtn/hill/bridge), flat, off-road, no trees → 9, in `NVX.grp`. POIs: `poiList` (nx) and `NVX.pois` (nv).
- Hooks: `aptTick` calls `metroTick`; `_dbg.metro`.

## Metro M1 v2 (13 Dec 2026, v mt3)
- Owner asked: walk through the tunnel to the main station (far entrances = long walk, signs, flat moving walkways); grander station; nicer train that arrives/waits/opens doors; sit and look at the dark tunnel with lights; ~30 s ride.
- Street entrance GDOORS now carry `go` (interactOption calls `gd.go(gd)` when set) → `mtToTunnel(ent,false)`. Each entrance has `ent.L` = clamp(0.35 × distance to the hub (nx `SP.parkMain`, nv `NV.D`), 30, 380) m.
- Tunnel rooms `mtunnx` (cx 16900) / `mtunnv` (16950), 404 m long, built by `mtTunnel`: station end at z0 (act → station front), street stairs group `U.stairs` + act `U.upAct` moved to `METRO.tun.z` (= z0+L); `metroTick` clamps P.z there, runs the two travelators `U.belts` (right → station, left → street, +4.5 m/s) and moves the 3 room lights with the player. Signs every 25 m with the distance, posters. `mtUp()` = exitInterior (P.outside = that entrance).
- Station now 90×52×14 (`mtStation`): gold ribs/pillars, marble, giant screen on the front wall, 6 ticket machines, office with 2 clerks, 9 fare gates (`S.gz`), escalator portals. `SHOPS.mexit` → `mtToTunnel(e,true)` (starts at the station end of that exit's tunnel).
- Train `mtTrain(dest)`: own group per station, 3 cars, lit windows texture `mtWinTex`, sliding doors (`mtDoorsSet`), PSD glass doors `S.psd` slide with it. Cycle in `mtTrainTick`: gone (`METRO.TG` 16 s) → in (6 s) → stop: opening `TO`, open `TW` 28 s, closing `TC` → out (7 s). Departure boards `S.boards` (`mtBoard2`). Board only while open (`mtBoard`, `mtBoardTxt`).
- Ride `METRO.RIDE` 30 s, player is seated (`sitDown` on `mtrain` seats). `mtArrive` puts you on the other platform with that train open for a few seconds.

## Lotus Wave Bridge to Novaterra Airport (2026-12-13, v br1)
- The causeway over the water (local z −800..A.z0) is now a thin slab on lotus-cap piers with a tunnel of twisting ribbon arches (TorusGeometry half rings, radius 14.5..20.5 following a sine wave, teal/gold light strips), two curved sail masts with cable fans in the middle (colliders at the mast bases, outside the deck), glowing edge fascia and a "CẦU SÓNG SEN / LOTUS WAVE BRIDGE" sign under the arch. Block sits right before the landside block in napBuild.

## Golden Dragon Bridge (2026-12-13, v br2)
- Owner disliked the Lotus Wave arches. The over-water causeway now carries a gold dragon (TubeGeometry along a 6-hump curve on the median, red fins, glowing belly, tail curling up at the island end, head with horns/whiskers/green eyes and a glowing pearl at the airport end). Feet and a low median wall have colliders (lanes stay free). Sign "CẦU RỒNG VÀNG / GOLDEN DRAGON BRIDGE" at the island end. Block sits before the landside block in napBuild.

## 13 Dec 2026 · Meltdown real people + livery fix on real-model cars
- Owner: make people (player, passers-by) look real like a big 3D city game, Meltdown only (other tiers unchanged), keep bought clothes/jewellery working, fix paint styles.
- `models/people.bin` (1.3 MB): male + female bodies built offline from the MakeHuman base mesh, macro targets and default rig weights (all CC0, credit in `models/CREDITS.txt`). Re-posed arms-down, skinned to the game's own 15 joints, toes replaced by a lofted shoe, Taubin-smoothed "clothed" positions (no nipples/toes under clothes), three index sets (full 24k tris for the player, crowd 8.5k, far 2.7k). Per-vertex part/t/flag (lips, brows, scalp hair, beard, iris/pupil, nails), cylindrical UVs, arm weight. Build scripts were in /tmp (not in repo): bake = MakeHuman obj + targets.npz from the `makehuman` PyPI wheel + `default.mhskel`/`default_weights.mhw`.
- city.js `MELTDOWN REAL PEOPLE` block right before `function makeHuman`: `RHUM` {on: INSANE && !MOBILE}, `rhParse`, `rhGeo(D,look,full)` (paints shirt/jacket/trousers/shorts/skirt/shoes/hair/beard/lips/nails from the look, soft hems, inflated cloth), `rhIdx` (shared index buffers), `rhRig` (same groups as the old human: hips, spine, head, arm/el/wr, leg/kn/an, positions from the MakeHuman joints), `rhBind` (THREE.Skeleton over those Groups, so every existing pose drives the skin), `rhTexMat` (bought tops/bottoms: CLW canvases mixed in a shader via attribute `cw`), `makeHumanReal` (hair pieces/cap/sunglasses from HG2 scaled into `hs`, CLW.dress accessories re-fitted with `rhMeasure`), `rhLoad` (0.6 s after start) → `rhSwapAll` (rebuilds the player, replaces walking peds, empties `humanPool`), `rhTick` (in step next to xmTick: far bodies use the 2.7k mesh, shadows only within 30 m).
- `makeHuman(o)` starts with `if(RHUM.D&&!o.noReal)return makeHumanReal(o)`. `rebuildPlayer` sets `RHUM.full` for the full-detail body. `CLW` now also exports `canvasFor`. `_dbg.rh`.
- Measured on the owner's computer (built-in browser, Meltdown): 15.0 fps old people vs 14.8 fps real people (64 NPCs).
- Livery fix: on the real glTF supercars the paint styles used each panel's own node space. `rcarPrep` now bakes Paint* meshes into the car frame (`RCAR.lvBox`), `rcarApply`/`liveryOn` use that box.
- Not done: no free realistic car models with a usable licence were found on reachable hosts, so other car types keep the built-in bodies.
- Fix (same day, v rp4): skirt colour no longer paints the wrists (skirt band now skips arm vertices).

- rp5 (13 Dec 2026): Meltdown real-model cars lost body panels. Cause: concept.glb uses normalized Int16 (quantized) positions; the Paint* bake in rcarPrep applied matrixWorld to raw ints. Bake now converts position/normal to Float32 with denormalization first.

## Mobile driving pad (13 Dec 2026, v 20261213dp1)
- On mobile, in a car, boat, plane or helicopter the round joystick hides (`.nc-joy`) and `.nc-dp` shows: left ▲▼ (`DP.L`, gas / heli climb, label GA/LÊN), right ◀▶ (`DP.X`, steer). Planes and helis also get right ▲▼ (`DP.V`, nose pitch / heli forward) via class `.nc-dr.sky`.
- `dpadTick()` runs at the top of `playerUpdate`, picks the mode (car/sky/heli/''), calls `DP.set(mode)` on change, and writes `joy.x/joy.y` so all vehicle code works unchanged. Plane `inp.thr` and heli `climb` add `DP.L`.
- Passenger rides (tour, train) show neither pad nor joystick change (mode '').

## Duplicate accounts in Firebase Auth fixed (13 Dec 2026)
- Cause: every device opens the site as an anonymous Firebase user (reads need `signedIn()`). Signing in left that anonymous user behind, so each device added a row in Firebase Authentication.
- index.html `NexusData` (and dev/): `onU` (auth handler, also exposed as `onUser`), `anonTok(cu)`, `dropAnon(tok)` (REST `accounts:delete` with the anonymous user's idToken, so the new sign-in is untouched).
  - `signUpEmail`: anonymous user is upgraded in place with `linkWithCredential` (same uid).
  - `signInGoogle`: `linkWithPopup` (or `linkWithRedirect` if popups are blocked); if the Google account already exists (`auth/credential-already-in-use`), sign in with `e.credential` and delete the anonymous user. `getRedirectResult` handles the redirect case on reload.
  - `signInEmail`: after a successful sign-in the old anonymous user is deleted. Wrong password keeps it.
- Tested against the real Firebase project from a local copy (sign up keeps the uid, sign in deletes the old anonymous user, wrong password keeps it); test accounts deleted afterwards. Google popup path not tested (needs a real Google sign-in).
- Old leftover rows marked anonymous in the Firebase console can be deleted by hand; visitors who never sign in still appear as anonymous rows, which is normal.

## CommsHub: gọi thoại và gọi video (13/12/2026)
- Khối `COMMSHUB CALLS` trong `index.html` (ngay sau `renderChans();hubStart();`). WebRTC nối thẳng hai máy, STUN của Google, chưa có TURN (một số mạng 4G/trường học chặn thì báo "Không kết nối được").
- Nút gọi thoại / gọi video hiện ở đầu khung chat khi mở tin nhắn riêng (`#chCalls`, chỉ phòng `dm`). Nhóm chat chưa gọi được.
- Tín hiệu dùng lại cây RTDB có sẵn, không đổi luật: `lz/inv/call_<uid>` (đổ chuông), `lz/m/call_<id>` {from,to,v,st,offer,answer,ci,ce,cf,ef}. st: ring → ok | no | busy | miss | end. Chỉ người đã có tin nhắn riêng với mình mới gọi được.
- Hàm chính: `callStart`, `callWatch`/`callRing` (nhận cuộc gọi ở mọi trang của web), `callAnswer`, `callDecline`, `callEnd` (người gọi ghi "📞 Cuộc gọi video · 2:35" hoặc "📞 Cuộc gọi nhỡ" vào tin nhắn riêng). Màn hình `#callUI`: tắt mic, tắt camera, đổi camera trước/sau (điện thoại), kết thúc. Chuông bằng WebAudio, không có file.
- Test: `window.NexusCall._dbg.dbg` = {uid, fake, trust} cho phép giả mic/camera và gọi giữa hai danh tính ẩn danh trong cùng một trang (đã thử trên /dev/: gọi đến, nghe bằng video, tắt camera, cúp máy hai chiều, gọi thoại đi; nút dọn sạch sau 4 s).
- Sửa "bận" (13/12): hai người gọi nhau cùng lúc thì người có uid lớn hơn nhường và nhận cuộc kia (`'glare'` trong `callRing`, không ghi cuộc gọi nhỡ). Bên nghe bấm Nghe máy thì hiện ngay nút Kết thúc (trước đây kẹt nếu chưa trả lời ô hỏi quyền micro, lần sau báo bận). Nghe/từ chối ở tab khác thì tab này thôi đổ chuông.
- TURN (13/12): chủ web tạo tài khoản Metered (app `thenexusvn`, gói Free Trial 500 MB/tháng). Link lấy máy chủ nằm ở `window.NEXUS_TURN.url` trong `firebase-config.js`; `callIce()` tải nó (cache 1 giờ, chờ tối đa 4 s, lỗi thì chỉ dùng STUN). Chỉ cuộc gọi nào không nối thẳng được mới đi qua relay và tốn dung lượng. Video gọi ở 640×480, 24 hình/giây để tiết kiệm. Đã thử trên /dev/ với chế độ chỉ-relay: nối được.
- ExpressTURN (14/12): Cloudflare cần thẻ nên bỏ (Worker mẫu vẫn ở `tools/turn-worker.js` nếu sau này có thẻ). Chủ web tạo ExpressTURN miễn phí 1000 GB/tháng: `NEXUS_TURN.servers` (free.expressturn.com:3478 UDP/TCP, tài khoản cố định, nằm công khai trong firebase-config.js). `callIce()` dùng nó trước; Metered chỉ còn giữ đường `turns:…:443` làm đường cuối cho mạng chặn cổng 3478. Đã thử /dev/ chỉ-relay: nối qua ExpressTURN.

## Rim Rush: easier defence, 50/50 layup, posterizer taunts (14 Dec 2026)
- `hoops.js` (`?v=20261214def1`). `hum(p)` = not AI: human defenders get easier steals and blocks.
  - `doSteal`: reach 2.1 m (was 1.7), base chance .30 (was .18), smaller penalty vs dribble moves, cap .88; steal cooldown .75 s.
  - Pass interception radius .95 m, chance stl/230. `doRel` block: range +.45 m, chance ×1.35, counts as jumping from y>.12, cap .9.
- New key **K** / touch "Lên rổ 50/50": `startDrive(p, random<.5?'lay':'upd')`. Act `upd` (up-and-under): pump fake (cues AI to jump), steps under to the other side, layup with `p.uad` (block ×.3, contest ×.5, +6% make). Online: `rel` event carries `u`.
- Posterizer: `posterize(p,rx)` after a made human dunk with an opponent within 1.55 m. Victim `poster=true`, stun 3.2 s, lying pose in `pose()`; dunker's `drop` lands over them, then one taunt act `tpat` (head rub) / `tkick` (stomp) / `ttoss` (host `tossStep` throws the ball away). fx `pz_*`, dead time 3.6 s. Online: stun event `pz`, snapshot `pz`. New acts appended to `ACTDUR` (codes stay compatible).
- Follow-up (`?v=20261214def2`): K is always up-and-under (no 50/50). For Kobe only, K = `startFade(p)`: fadeaway shot with `p.sure` (no block, pr=1). Online `rel` carries `su`; host only honours it for Kobe.
- Follow-up (`?v=20261214def3`): Kobe fadeaway limited to 4 per match (`p.fades`), after that K = up-and-under.
- Follow-up (`?v=20261214def4`): Kobe fadeaway limit is now 5 per match.
- Follow-up (`?v=20261214def5`): Kobe fadeaway limit back to 4 per match.

## Rim Rush: smoother ball (14 Dec 2026, `?v=20261214ball1`)
- `doRel` flight: made shots from an angle can bank (`f.bank`, 40% jumpers, 60% layups): leg 1 to the glass, `SFX.board`, leg 2 into the rim (second `fly` net event).
- Misses aim at a contact point on the rim tube (`hit:'rim'`) or the glass (`hit:'board'`) and hand off to loose-ball physics with the flight's own velocity, so the bounce is real. `B.noIn` (.9 s) stops a planned miss from dropping in.
- Flight keeps `B.vx/vy/vz`; the `net` state keeps falling speed and eases to the centre (no snap). `goNet` seeds vy.
- `ballRender` spins the ball from its motion (roll on floor, backspin in the air) with `rotateOnWorldAxis`.
- Online: host `g` snapshot sends `vx/vy/vz`; `ballClient` predicts the loose ball between updates (`NET.gT`).
- Legend difficulty (`?v=20261214leg1`): DIFF[3] acc 1.3, react .03, stl .62, spd 1.16, cont 1.3, move .92, blk 1.45, sig .02; AI steal ×1.55, pass picks ×1.75; vs Legend AI your steals ×.65 and blocks ×.7.
- New players (`?v=20261214hero1`): lamelo (new ability `dime`: passes cannot be picked off, +18% on shots off them), bramah (fly), luka (fade), morant (stride), wemby (quake). Upgrades max 7 (`UCOST` 7 entries, `UMAX`).

## Game shop replaces subscriptions (14 Dec 2026, `?v=20261214shop1`)
- Owner: no more subscriptions. 7-Vault, CourtDraft, SonicDeck (upload limit now 100 for all, `UPLIM`), CommsHub, Loopy are free. Nexus Pro / Vault+ / Premium UI removed; view id `pro` kept but is now "Cửa hàng" (`#shopPage`).
- Catalog in index.html module `window.NexusShop` {open(id|'rr'|'lz'|'sol'), ITEMS, TIERS, owned}: `all` Nexus Infinity 500k (all 3 packs), `rr_pack` 259k (1,700 💎 + Secret player), `lz_pack` 259k (1,700 💎 + every gun skin), `sol_pack` 300k ($1M + p_aero + p_neon, never the story legend). Top-ups `rr_d*`/`lz_d*` 200/500/900/1000/2000 💎 = 19k/35k/55k/70k/109k; `sol_c*` same prices for $200k…$2M. Any `[data-shop="id"]` opens the buy dialog.
- No payment gateway: Buy = `NexusData.addOrder` → `orders/{id}` {uid,name,item,price,st:'new',at}. Admin page card `#adOrders`: "Đã nhận tiền · Kích hoạt" → `grantOrder` writes `entitlements/{uid}` (rr/lz/sol/all true, rrDia/lzDia/solCash summed) and order st 'done'. Games call `NexusData.buyClaim('hoops'|'lastzone'|'city')` (transaction on `paidclaim/{uid}`, amounts only grow) and `NexusData.packs()` (admin = all true).
- firestore.rules: entitlements writable by isAdmin(); new `orders`, `paidclaim`. OWNER MUST PASTE the new rules in the Firebase console.
- hoops.js: hero `secret` "Bí Mật" (`lock:1`, stats forced max in `effStats`, never picked by AI, locked tiles `data-buy="rr_pack"`, `secretOk()`), F = `startMeteor` → act `meteor` (appended to ACTDUR so ACODES stay compatible) → `meteorRel` (unblockable, banks off glass, `fx('shatter')` → `shatterBoard`, then 10 pts, `fx('meteor')`), once per match (`p.metUsed`). Fire ball + shards in `fxTick` (`fireT`, `FL`, `SH`, `fireLight`). Menu "💎 Mua kim cương" → `showShop`. `paidGift()` claims diamonds.
- lastzone.js: `TOPUP` new prices, `openTopup` buttons use data-shop, `paidGift()` adds diamonds and every skin when the pack is owned.
- city.js: `paidGift()` after refGift: pack → cars into garage once (`save.solPack`), cash via buyClaim. Solaria start screen button `data-shop="sol"`.

## 14 Dec 2026: CommsHub side list scrolls
- The left list in CommsHub (channels + "Your messages") could not scroll when there were many chats.
- CSS only in index.html: `.hub` gets `grid-template-rows:minmax(0,1fr)`, `.chans` gets `min-height:0;overflow-y:auto`, `.chans>*{flex-shrink:0}`. Mobile keeps the horizontal row (`overflow-y:hidden`).

## Live online status (14 Dec 2026)
- Owner: green dot / "online" lagged ~2 min after leaving. Now instant via Realtime Database.
- index.html (NexusData, after `cloudInit`): `RTP` (`window._rtp`), `rtpStart`, `rtpUser`, `rtpPut`. Each visible tab writes `lz/q/on_<uid>_<tab>` = {u,o:1}, then `onDisconnect().remove()`. Hidden tab (visibilitychange) or `pagehide` removes it; visible again writes it back. Reader: `lz/q` orderByKey startAt 'on_' → `state.onlineSet` + emits `online` and `onlineSet`.
- Reuses the existing lz/q rule (u = own uid), so no rules change. Rows have no `t`/`g`, so Last Zone queue and Rim Rush lobby skip them.
- First write retries up to 5 times (auth race); after that falls back to the old Firestore `presence` heartbeat (which now also writes t=0 on hide/pagehide).
- CommsHub `hubStart` now follows `ND.on('onlineSet')` instead of polling Firestore every 60 s.
- Tested on /dev/: hide → row gone, show → back, close tab → row gone in ~0.5 s.

## 14 Dec 2026 · Graphics switch from the pause menu applies right away
- Owner: picking Meltdown in the pause menu did nothing until they quit and pressed Go to city again.
- index.html (city launcher): `setGfx` now sets `gfxDirty` to whether the choice differs from `gfxBuilt` and shows a bilingual hint in `#cStatus`. `resume()` reloads like `langDirty` when `gfxDirty` (calls `game.stop()` first, which writes the save, then boots back into the same mode via `nexus-city-boot`). `begin()` now always calls `game.stop()` before its reload so progress is saved.
- Tested on /dev/: Good → pause → Meltdown → Resume reloads into Meltdown at the same spot.

## Shop payment choice: QR transfer or cash (14 Dec 2026)
- Buy → `step` 'pay' (choose) → 'bank' or 'cash' in the NexusShop dialog (`payHTML`, `placeOrder`, `follow` uses `NexusData.watchOrder`). Every order gets `code` NX+6 (`mkCode`) and `method`.
- Bank: VietQR image `img.vietqr.io/image/{bank}-{acc}-compact2.png?amount&addInfo=code` from `window.NEXUS_BANK` {bank,acc,name} in firebase-config.js (empty acc = bank option says closed). Dialog flips to ✅ when the order turns 'done'.
- Auto activation: `tools/pay-worker.js` (Cloudflare Worker) receives SePay webhooks (header `Apikey SEPAY_API_KEY`), finds the NX code, checks amount ≥ price, signs in as the bot account (BOT_EMAIL/BOT_PASSWORD secrets) and commits entitlements + order st 'done'. firestore.rules `isBot()` needs the bot UID pasted in.
- Cash: form (pack prefilled, full name, email, place, time) → order fields full/email/place/when; admin rows show them; buttons "OK · Đã nhận tiền" (grantOrder) and "Cancel".

## Rim Rush: new shot meter (14 Dec 2026, `?v=20261214shot1`)
- `startGather`: bar speed `spd = 1 + clamp((dist-1.5)/7.5,0,1)` (up to 2x from ~9 m; gather `dur = ACTDUR.gather/spd`). Green zone centre `a.gz` is random on the bar (width unchanged: `shotWindow/ACTDUR.gather`). `gatherFill(a)` = t/dur.
- `releaseGather`: green = |fill - gz| < width. `doRel`: a human (`hum(p)`) green jumper sets `p.sure` → no block, always in. AI keeps the old +.24 green bonus; AI release time `gz*dur + gauss*sig/spd`, so AI accuracy is unchanged. `IDEAL` no longer used.
- Meter HUD draws fill and the green zone from `gz`. Help text for J updated.
- Follow-up (`?v=20261214shot2`): the bar ping-pongs while J is held (`gatherFill` = triangle wave of t/dur). Humans auto-release after 4×dur (two up-down trips); AI still releases on the first pass.
- Follow-up (`?v=20261214shot3`): owner asked for a mobile-basketball-style meter instead. Bar fills once (no ping-pong, no distance speed-up), green zone fixed near the top (`GZ=.8`), human green still = sure basket. Release grade note in `meterFlash(g,off,wf)`: Perfect / slightly early / early / slightly late / late. Off-timing hurts more: `pr*=(.25+.85*q)` (was .5+.6q).
- Follow-up (`?v=20261214shot4`, owner picked): `greenW(p)` = green width; shrinks past 7.2 m (to ×.45) and with the closest defender within 2.3 m (up to ×.4). Human green is a sure basket only if no defender within 1.1 m; otherwise normal make/block rules (green +.24).
- Follow-up (`?v=20261214shot5`, anti-spam): each shot bar speed `rnd(.88,1.15)` and green centre `rnd(.7,.88)`; human green width ×.65; consecutive green 3s (`p.g3`, set in `releaseGather`) shrink the 3-pt green ×.72 each (min .35); humans' off-green jumpers `pr*=.1+.8q` (AI keeps .25+.85q).

## Rim Rush: Tournament, Contest, Wardrobe, 4-minute matches (14 Dec 2026, `?v=20261214mode1`)
- All matches 4 min (`beginMatch` clock 240; online too).
- Wardrobe (menu "Tủ đồ"): `FITS` (20 outfits, 100–400 💎, painted by `fitPaint`/`fitTex`, menu thumbnails `fitImg`). Save `SAVE.fits` (owned) + `SAVE.fit` (worn), `myFit()`. `makeBody(hero,col,trim,fit)`, `newPlayer({fit})`; only your own player in single, tournament and contest (online keeps team kits).
- Tournament (menu "Giải đấu"): `showTour`, `tourStart`, `tourPlay`, `tourAfter(win)` (called in `finish` via `G.tour`). 8 teams, QF/SF/Final at DIFF 1/2/3 (`TDIFF`), opponent upgrades rise. Cups `SAVE.cups[fmt].{g,s,b}` (gold = champion 300 💎, silver = lost final 150, bronze = lost semi 75); `cupsHTML()` trophy room 12 slots. Run in progress `SAVE.tour` {fmt,r,opp}.
- Contest (menu "Contest · Thi tài"): `showContest`, `startContest('dunk'|'3pt')` builds a 1-player match with `G.mode` + `G.C`; `contestTick` replaces `rules`, `contestKey` replaces `humanKey`, `score()` hooks to `contestScore`, `outOfBounds` ignored, `contestEnd` (ranking vs 3 simulated rivals, diamonds, records `SAVE.best3`/`SAVE.bestDk`).
  - 3-point: `RACKS` (5 racks, rack meshes `rackBuild/rackShow`), 70 s, money ball (5th) = 2; player locked in place; anti-spam 3-pt streak shrink off in contest.
  - Dunk: `DST` 10 styles on keys J K L O U I Y R T V (`DKEY`); make chance by difficulty and dunk stat (`G.C.make`, forced in `doRel`), drive from any range, free-throw dunk takes off at 4.6 m. Poses in `pose()` case 'dnk' by `p.dsty`; `ballFollow` one-hand / between-the-legs; `DST.turn` adds to `p.f` after reverse/540. 5 judges `judges()`, repeat −6, new +2.
- `setControls(mode)` swaps help bar and touch buttons (touch buttons now use event delegation on `.sz-tb`).
- Follow-up (`?v=20261214mode2`): cup rewards raised to gold 1000, silver 500, bronze 250 💎 (`CUPS`).

## Rim Rush: more dunks, smoother dunks, harder 3-point contest (16 Dec 2026, `?v=20261216dunk1`)
- Owner: more dunk styles in the dunk contest, all dunks nicer and smoother, 3-point contest harder.
- 8 new `DST` styles (18 total): pump E, back B, elbow G, self N (ball off the backboard, path in `ballFollow`), scorp Z, w360 X, g360 Q, s720 F. `DST.air` = longer flight per style. Touch grid `.sz-tb.dk` (5 columns, smaller) toggled in `setControls`. Keys b n x z q added to preventDefault.
- Dunk motion: `dnkPlan(p,d)` gives every dunk a crouch (`ld` fraction, 0.12 in games, 0.2 in contest); contest dunks are longer (`.8+d*.1` × air) with `cine:1`. `dnkV(a)` = flight progress after the crouch. Takeoff leg drive, spins use smootherstep `sm()`, arc `top*(1-(1-v)^2)+bump`. Hang longer in contest (elbow hang dips). Drop falls with gravity, then new act `land` (appended to ACTDUR so ACODES stay compatible) bends the knees.
- Contest only: slow motion near the slam (`slowMo(dt)`, `TS`, scales matchStep dt in `step`), side camera near the rim in `camStep` (always on the +z side so it never swings across the court), help bar hidden while dunking. Joint smoothing faster (24) during cine acts.
- 3-point contest: 60 s (was 70). `startGather`: bar faster (1.02–1.25 + 0.06 per rack), green centre 0.62–0.9. `greenW` ×0.62, −5% per rack, ×0.88 per green streak (min 0.55). Green is no longer a sure basket in contest: `doRel` pr = 0.78 + sh3/600 on green, max 0.3 off green. Rivals `.42+sh3/300` per ball. Perfect-timing bot test: 22/23 green, 25 points, did not finish the 5th rack.

## 2026-12-17 — Multiplayer jitter buffer (owner: "multiplayer keeps stuttering")
- Cause: snapshots were stamped with their *arrival* time, so Firebase delivery jitter (bunched/late updates) became motion jitter, and the fixed 60/90 ms delay often ran out (extrapolate then snap back).
- Both games: senders add `pt` (own `performance.now()`) to every pose (city.js mpTick `d.pt`, lastzone.js `MP.sref.set`). `snapTime(o,pt)` maps it to local time with the smallest seen offset (slow drift follow) and tracks lateness `o.jit`. `snapPush(o,x,y,z,h,t)` takes that time, drops out-of-order, tracks send gap `o.gap`. `snapAt(o,min)` uses an adaptive eased delay `o.dl` = gap*1.3 + jit*1.2 + 10 (min 35 for players, 50 for world ghosts, max 320); late extrapolation eases out over 200 ms then holds. Old clients without `pt` fall back to arrival time.
- World ghosts (traffic/peds) use the owner's mapped time of the update that carried the new `w` (`o.wlt`).
- Host hysteresis: you stay a guest until the host is > 0.95·cull away (was flip at 0.8 both ways), so traffic isn't wiped and respawned repeatedly.
- Test (simulated 45 Hz, 40 ms + jitter): remote speed std-dev 7.8 → 0.13 m/s, delay ~120 ms.

## 2026-12-17 — Rim Rush online smoothness (owner: "1v1 online is unplayable, too laggy")
- hoops.js netTick: player state `/s/{sid}` and host game state `/g` now 30 Hz (was 12) with sender clock `pt`; box scores every 15th `/g` write (~2 s).
- Same jitter buffer as city.js (`snapTime`, `snapPush`, `snapAt`) copied above `const NET`. `moveStep` for `ctrl==='net'` draws from `snapAt(p,35)` (falls back to the old lerp toward nx/nz). `teleport` and `lineUp` clear `p.sb` so old snapshots don't drag a player back.
- Loose ball on clients (`ballClient`): buffered host ball snapshots in `NET.bs` instead of velocity extrapolation + lerp. Flights (`fly` events) unchanged.

- 2026-12-17 later: owner asked for ~50 Hz. hoops.js netTick now `+1/50`, box scores every 25th /g write.

## Rim Rush buzzer and sounds (17 Dec 2026)
- A shot started before the game clock hits 0 (gather, jumper, layup, dunk, drive) still goes up and counts; the end of game waits up to 3 s for it (`shotLive`, `SHOTK`). After 0 no new action can start (`buzzed()` in `canAct`). Same for the 3-point contest.
- At 0: arena horn `SFX.buzzer`, red LED frame round both backboards (`hoop.led`), red edge flash `.sz-bzr`, red clock (`.clk.red`, also last 5 s). Runs in `bzTick` on host and online guests. Made shot released with <1 s left pops "BUZZER BEATER!" (`fx('bzb')`, uses `B.fl.clockLeft`).
- Sounds: last-5-second ticks, richer bounce/swish/rim/backboard, shot release, catch on pass and rebound, crowd murmur loop and rhythmic clapping when the other team has the ball (`ambTick`).

## Rim Rush: up-and-under hook with slow motion (17 Dec 2026, `?v=20261217uau1`)
- Owner: K up and under; when it works, slow motion, camera zoom, a hook finish, and the opponent online sees it too.
- `pose()` case 'upd': second half is now a hook (left arm sweeps out and over, knee drive, torso turn).
- `doRel`: made up-and-under layup (`hook`) flies on a higher arc (dur .5, arc .8, no bank) and calls `fx('uau',p)` (sent to guests via the normal host fx event).
- `fx` case 'uau' sets `UAU` {g,p,t,sd,rx}; `uauTick` (real time) runs it ~2 s; `slowMo` gives TS .28 for 1.45 s; `camStep` close baseline camera on the shooter's finishing side; `.sz-cine` letterbox; help bar hidden. Normal games only (not contests).
- Online guests: `ballClient` flight time now subtracts `SLOWLOST` (real time lost to slow motion) so the ball stays in step with the slowed host. `_dbg.UAU`, `_dbg.TS` for tests.

## Rim Rush: fashion shop (tops, bottoms, shoes, hair) (17 Dec 2026, `?v=20261217shop1`)
- Wardrobe screen rebuilt as a shop: tabs Áo / Quần / Giày / Tóc (10 each, 190–450 💎) + old 20 outfit sets (`FITS`). Code block `FASHION SHOP` in hoops.js.
- Data: `CLT`, `CLB`, `CLS`, `CLH` (map `CLMAP`), save `SAVE.cl={own:[ids],w:{t,b,s,h}}` (`clSave`, `clWorn`). A worn piece replaces that part of a worn set; wearing a set clears worn top/bottom. "Bộ mặc định" clears all.
- `myLook()` = {f,t,b,s,h}; `makeBody(hero,col,trim,lk)` takes a look (or an old FITS object) and calls `dressBody` (sleeves, hood, long shorts/tights/pants, detailed `shoeBuild`, `hairBuild` styles). Textures `clPaint` (seeded), `topMats`, `botMats`, `legMat`, `shoeMats`.
- Worn everywhere: single, tournament, contest, online lobby and online matches (`lookCode()` in lobby queue `lk`, copied into match players, `lookParse`). Online players in their own clothes get a team-coloured ring under them.
- UI: `showWardrobe(tab)`, `clClick` (data-clt / data-cli / data-clb), 3D try-on preview `PV`/`pvTick` (drag to turn, wheel zoom, camera focuses the part), 3D thumbnails `thumb(id)`.

## 2026-12-17 — Rim Rush: realistic dunk motion (owner: "dunk contest looks jerky and fake", `?v=20261217dunk2`)
- Joints use critically damped springs (`JS`, SmoothDamp) during `DNKA` acts (dnk, hang, drop, land) and 0.35 s after (`p.dsm`, `p.sprOn`); no run hip-bob during dunks. Measured joint jerk ~3–4× lower.
- `dnk` horizontal path: hermite with start slope `a.m0` from the run-up speed (`sp0` in drive, max 2.9), end speed 0; drive→dnk calls `actStep` once so there is no frozen frame at take-off.
- `dnk` vertical: one gravity arc peaking above the rim (`Hp`=top+.32 contest, +.2 long game dunks), lands on the rim with downward speed `a.vy`.
- `hang`: rim catches the fall (`vy*.5*t*e^-7t`), legs swing forward and settle (pendulum); arms reach forward to the rim front. Rim bends: hoop `rim`, `rb`/`rbv`/`hold` spring in `hoopTick` (rotates about the back bracket, net follows), impulse at hang start. `hoopTick` now gets slow-mo dt.
- `drop` duration from height (gravity); contest `land` 0.5 s with impact-then-recover knees.
- Contest slow-mo ramps softer (in 4.5/s, out 2.6/s, TS .3 from v>.5, .4 through hang); dunk camera pushes in with slow-mo and smooths in real time.
- `_dbg` gained `startContest`, `contestKey`, `hoops`.

## Rim Rush sound fix (17 Dec 2026)
- Owner heard no sound at all (Mac). `ac()` now resumes any non-running state (Safari "interrupted") and plays one silent sample on creation to unlock WebKit; any tap on the page while the game runs calls `ac()`.
- New in-match speaker button `.sz-snd` (top right): shows 🔇 + "Tap for sound" if the audio engine is not running, red when muted. M key / button now show a note (`sndNote`), since a stray M press used to mute silently and the mute is saved (`SAVE.vol`).

## Rim Rush realistic sounds (17 Dec 2026)
- Sample-style sounds built once into buffers (`SYN`: dribble, pat, swish, rattle, squeak), played by `sbPlay(k,vol,rate)` with a gym echo (`gym()` convolver). Volume falls off with camera distance (`vAt`).
- Dribble now sounds on every floor hit (old code only caught every other bounce) plus a soft palm pat at the top. Loose-ball bounces use the same sound.
- Sneaker squeak (`squeakP`, 0.3 s cooldown per player) on spin/crossover/step-back/behind-the-back, and on hard stops or sharp cuts at speed (`p.cutOn` in `moveStep`, also for online players).
- Swish on makes and in the 3-point contest; net rattle on dunks.

## Rim Rush: pro arena, tunnel walk-out, handshake (17 Dec 2026, `?v=20261217arena4`)
- Owner asked for an NBA-style arena (original look, no NBA logos/names). Block `PRO ARENA` in hoops.js (inserted after `buildHoop(1);buildHoop(-1);`): `PRO` = rounded seating bowl (`loop()`, lower 14 rows + suites/LED ribbon + upper bowl), instanced fans (body, head+hair vertex-coloured, seated vs standing with signs `SG`), bobbing in the shader (`bobify`, `BOB` uniforms; `crowd.cheer` drives it), glossy maple floor (`floorTex`, PMREM env + half-res mirror pass `RF` on desktop), LED baseline boards and scorer's table, benches, photographers, ceiling lamps, centre-hung video board using `jumbo.tex`, padded stanchions + shot clocks (`h.pro`), warm spot lights `PRO.spots`, two player tunnels at x=±19.2, z=`TUNZ` (-5.2).
- `SAVE.arena`: 0 classic, anything else pro (default pro). `applyArena()` toggles classic objects `CLSO` (court, outer, `crowdC.g`, `jumbo.box`, `CLSL`, `h.cls`) and lights (`hemi`, `sun`, `fill`, `amb`). Picker in Single player screen (`data-set="arena"`) and menu button `data-a="arena"`. `crowd` is now a dispatcher over `crowdC` (classic) and `PRO`.
- Block `MATCH CINEMATICS` (before main loop): `cineInit()` from `beginMatch` (not contests) sets `G.cine` and `G.introT=introLen(n)`; `cineIntro` places players as a pure function of intro time (tunnel → celebrate `CSTY` styles via `p.icp` pose override in `pose()` → jog to line-up), team 0 then team 1; camera via `CCAM` (camStep). Lower third `.sz-intro`, skip button `.sz-skip`/Space/Enter (`skipIntro`, single only). Online: `createMatch` t0 now +intro length, guests count `introT` down locally.
- `cineOutro`: after the final buzzer (1.7 s celebrate) players pair up at half court and shake hands; host `rules()` waits `G.hsEnd` before `finish()`.
- `_dbg` gained `PRO`, `applyArena`, `skipIntro`, `CCAM`.

## 17 Dec 2026: Rim Rush one "Player" screen
- Menu: removed the "Upgrade players" button; the "Players" button is now "Cầu thủ / Player" (small text: count · upgrades).
- `showHeroes()` now just calls `showUpgrade()`; `showUpgrade` header is "Cầu thủ / Player" with the merged intro text (skills, upgrades, Secret player). `data-a="upgrade"` still works.
- hoops.js?v=20261217player1.

- 17 Dec 2026 later (`?v=20261217arena5`): owner asked to remove the arena picker from the Single player screen (the menu button `data-a="arena"` stays).
- Same day (`?v=20261217arena6`): long menu screens were cut off at the top (flex centring). `.sz-scr` now align-items:flex-start and `.sz-box` margin:auto 0, so the 1v1/2v2 row shows and scrolls.

## Rim Rush: real net and shot endings (17 Dec 2026)
- Net is now a tiny cloth (12 strings x 6 knots): `netBuild`, `netSim` (called from `hoopTick`), `netDraw`, `netKick`, `netFlip`. The ball pushes the knots; when the ball drops out of the bottom the net whips up, harder on a clean swish (no rim/glass touch in the last 0.7 s, tracked in `h.lastHit`).
- Shot endings: `shotPlan(p,type,made,d,q,cont,green,human)` returns the first target plus a list of hops (`B.fl.seq`). Makes: swish, glass (old bank path), rattle 1-3 times then in, roll round the rim then in. Misses: clank 1-3 times then out, glass then rim then out, roll round and out, airball (fx 'airball'). Each hop goes to guests as a 'fly' message with `s` = contact kind, so guests hear rim/glass via `hitFx`.
- `SFX.roll` = soft tick of the ball rolling on the rim. `_dbg` gained `doRel`, `shotPlan`, `setOwner`.

## 18 Dec 2026 — Rim Rush online: second player could not get into the match (`?v=20261218join1`)
- Owner: "two people walk into the 1v1 ring, only one gets in, or the screen goes black".
- Cause: the host wrote its 50 Hz game state to `lz/m/{mid}/g`, which overwrote the match marker `g:'bb'`. Anyone whose `joinMatch` read the match after the host's first write saw `m.g!=='bb'` and silently stayed in the lobby, while the host played against a ghost.
- Fix (hoops.js): host state now at `lz/m/{mid}/gs` (writer in `netTick`, reader in `joinMatch`); `joinMatch` also accepts an object `g` and removes its own `lz/q` row before reading. Client intro wait clamped to `introLen(mode)+4` s (a bad clock can no longer hold the dark tunnel intro). `lineUp` sets `ny`/`nf` for remote players. `_dbg.renderer` added.
- Tested with a fake RTDB (Playwright, 2 and 4 pages, 80–140 ms latency): 1v1 and 2v2 all players join and see each other move.

## 2026-12-18 — Rim Rush: real contest leaderboards (owner: "show real high scores of people with an account, not fake ones", `?v=20261218lb1`)
- Fake rivals removed from both contests (`rivalsPick` no longer used). Opponent slot on the scoreboard is now the player's own record (`KỶ LỤC`/BEST) for dunk too.
- `contestEnd`: no place ranking; diamonds = 20 + 60 on a new personal record + score part (3pt ×2, dunk /10). Shows the real leaderboard card.
- Block `REAL LEADERBOARD` (before `contestEnd`): Firestore `rrlb/{uid}` {name, dk (dunk best), k3 (3pt best), at}. `lbLoad(k)` top 20 by field, `lbSubmit(k)` transaction keeps the higher score, `lbHTML(k)` card, `lbPaint/lbRefresh`, `showBoard(k)` (Contest menu → 🏆 Leaderboard, tabs dunk/3pt), `lbAct` (click actions `lbsend`, `lbgoogle` = `NexusData.signInGoogle()` then auto-post, `lbsignin` = `#sign-in`). Guests (anonymous) see "sign in to post". Repaints on `NexusData.on('user')` (`lbOff` in destroy).
- firestore.rules: new `match /rrlb/{uid}` (read all; write own doc, `poster()` = real account not banned, keys name/dk/k3/at, dk int 0–250, k3 int 0–30). Tested on the emulator. OWNER MUST ADD THIS BLOCK in the Firebase console (live rules may hold the real bot UID, so add the block instead of pasting the whole file).
- Follow-up (`?v=20261218lb2`): a new record auto-posts for signed-in players (`contestEnd` → `lbAct('lbsend')`). `lbLoad` also reads the player's own `rrlb` doc (`LB.mine`) and raises local `SAVE.bestDk/best3` to it, so a new device shows the account's record.

## Rim Rush: real swish and rim sounds (19 Dec 2026)
- Owner asked for a real net swish and real ball-on-rim sound from the internet.
- New folder `sfx/` (and `dev/sfx/`): `swish1-3.mp3`, `rim1-5.mp3`, all CC0 from Freesound, trimmed, de-noised and normalised. Sources in `sfx/CREDITS.txt`.
- hoops.js: `SFX_BASE` (folder next to hoops.js), `REAL` (clip lists), `realLoad(a)` fetches and decodes them on the first sound (called from `ac()`). They fill `SB.swish` (replacing the synth swish) and `SB.rimr`. `SFX.rim()` plays `sbPlay('rimr',.55,…)` once loaded, else the old synth tone. Synth stays as fallback.
- hoops.js?v=20261219sw1. Tested locally in headless Chromium: made shots played the recorded swish, misses the recorded rim hits.
- Update (19 Dec, sw2): owner wanted ONE swish (the crispest) and ONE rim sound, higher and metallic (the old one sounded like wood). Now `sfx/swish.mp3` (716930, small 7 kHz lift) and `sfx/rim.mp3` (406490 metal hoop pipe hit, high-passed at 700 Hz, 0.9 s ring). Played at a fixed rate 1. Old swish1-3/rim1-5 removed.

## Rim Rush: bank shot on B (19 Dec 2026, `?v=20261219bank1`)
- Owner asked for a shot that goes off the backboard. New key **B** (touch button "Đập bảng / Bank"): same hold-and-release meter as J, sets `p.bankW`.
- `doRel` reads it as `bk` (jump shots only): a make always takes the existing `bank` flight (also from three); a miss calls `shotPlan(...,bk)`, which skips airballs and forces the glass-then-rim miss. Small chance tweak when not green: ×1.08 from the wing under 7 m, ×0.85 beyond 7.5 m, else ×0.95.
- Online guests send `bk` in the `rel` message. Pop "ĐẬP BẢNG VÀO! / OFF THE GLASS!" on my made bank. Added to `HELP`, `TB_DEF` and the touch bar.
- Dev sim: 20 B shots from the wing, every one hit the glass (15 made banks, 4 glass misses).

### Update (same day, `?v=20261219bank2`): owner meant a random outcome, not a key
- B key, its help line and touch button removed (`p.bankW`, `bk` net field and shotPlan `bk` param gone).
- In `doRel`, a made shot now goes off the glass as one of the normal outcomes: jump shot from the wing (|z|>1.1, under 6.8 m) 35%, other 2s 15%, threes 12% wing / 5% straight; layups from the side 60% as before. Pop "ĐẬP BẢNG VÀO!" on my made banks.
- Dev sim, 39 J shots from the wing: 10 banks, 11 swishes, plus rattles, rolls, glass misses and an airball.

## Rim Rush: live commentator voice (19 Dec 2026, `?v=20261219cm1`)
- Owner asked for a lively play-by-play voice in every mode that calls players by name ("Curry makes the shot... boom").
- Voice: recorded offline with Kokoro TTS (blend am_fenrir .6 + am_eric .4), three energy levels (faster, higher pitch, presence EQ, compression, loudness-normalised). Sprites in `sfx/cm/` (and `dev/sfx/cm/`): `gen.mp3` (general lines) + one per hero id (~31 lines each: ann, rel3, relj, drive, make, three, lay, dunk, block, steal, ankle, fire, bring, poster, uau, bzb, mvp, reb). Index `CMI` {sprite:{key:[[start,len]]}} is embedded in hoops.js. Generator scripts are not in the repo (lines list was in /tmp/cm/lines.py).
- Block `COMMENTATOR` (before `function step`): `CM` state, `cmLoad` (fetches gen + the heroes in the match on match start), `cmSay(sprite,key,pr,{chain,age,delay,alt})` with priorities (bigger play cuts in, results chain after "X, for three..."), `cmFx(kind,p)` called at the top of `fx()` (so online guests hear host events), `cmJudge` (dunk contest scores), `cmTick` in `step()` (walk-out announcements per team, tip-off, ties / lead changes / runs / blowout, 30 s and 10 s left in close games, filler when quiet, 3pt contest end).
- New fx kinds: `rel` (jump shot release, from `doRel`) and `drv` (from `startDrive`); old guests ignore them.
- In-match 🎙️ button `.sz-cmb` (`data-a="cm"`) under the sound button toggles `SAVE.cm` (0 = off); it glows while the commentator talks. Respects mute (`VOL`).
- `_dbg` gained `CM`, `cmFx`, `cmSay`.

### Update (19 Dec 2026, `?v=20261219cm2`): expressive voice, more lines
- Owner: "too few lines, voice has no emotion". All clips re-recorded with Chatterbox TTS (Resemble AI, CPU, exaggeration .55/.85/1.15 by energy, voice cloned from a Kokoro male reference so no real person's voice). Pitch range roughly doubled vs Kokoro.
- 450 recorded lines: `gen` 129 (many variants per key: r3, rj, rmiss, blk, stl, dnk, hype x18, pass, ank, fire, uau…) + 20 per hero (ann, rel3, relj, drive, make, three, lay, dunk, block, steal, fire, poster, bzb, mvp). Every clip was checked with Whisper; bad ones re-recorded or dropped.
- Logic: hero keys ankle/bring/reb/uau removed (general `ank`, `uau`, `hype` used instead); dunks/blocks/steals mix hero and general lines; new fx-less `cmFx('ast')` from `score()` adds "Great pass!" after assists.

## Thông báo nhỏ tin nhắn và cuộc gọi (19/12/2026)
- Khối `MINI PINGS` trong `index.html` (ngay trước `COMMSHUB CALLS`). Ô nhỏ hình viên thuốc ở giữa phía trên màn hình (`.nxp`, z-index 2147483600, nằm trên cả game).
- `hubPing()` chạy mỗi lần danh sách phòng (`rooms`) đổi: tin mới của người khác trong tin nhắn riêng hoặc nhóm → `pingMsg(r)` (ảnh đại diện, tên, nội dung, tiếng "bíp" nhẹ, tự ẩn sau 5 s, tối đa 3 ô). Không báo lần tải đầu, không báo khi đang mở đúng phòng đó trong CommsHub, bỏ qua dòng ghi cuộc gọi trừ "Cuộc gọi nhỡ". Bấm ô: ngoài game thì mở phòng chat, trong game thì chỉ đóng.
- Cuộc gọi đến: `callRing` gọi `pingCall()` thay cho màn hình đổ chuông toàn màn hình khi `pingAway()` (đang chơi game `#gwrap`/`.city` hoặc không ở mục CommsHub). Nút đỏ từ chối, nút xanh nghe (`callAnswer(CALL.v)`), bấm vào tên mở màn hình gọi đầy đủ. `callEnd` gọi `pingCallOff()`.
- Test: `window.NexusPing.msg(...)`, `NexusPing.call()` với `NexusCall._dbg` đặt sẵn st 'in'.

## 19 Dec 2026: CommsHub message status (Đang gửi / Đã gửi / Đã xem / Gửi không được)
- Block `MESSAGE STATUS` in `index.html` (just before `COMMSHUB CALLS`). Only in private chats and groups (`HUB.roomCur`), not public channels.
- `sendRoom` now makes the doc id first and keeps `HUB.out[mid]={room,text,t,fail}` until the write is done. `openRoom` listens with `includeMetadataChanges` and marks `_p` (pending write), `createdAt` uses `serverTimestamps:'estimate'`.
- `mstOf(m,r)`: fail (rejected, or pending > `MST_SLOW` 25 s) → "Gửi không được · Thử lại"; pending → "Đang gửi…"; else "Đã xem" if another member's seen time ≥ createdAt, else "Đã gửi". Sent/seen shows only under my last message; sending/failed under each one. A rejected message stays in the chat (input no longer refilled); Thử lại deletes the old doc and sends again.
- Seen times: Realtime Database `lz/m/seen_<roomId>/<uid>` = server time (`mstMark` when the chat is open and visible, `mstWatch` listens). No rules change needed (same open tree as calls). Old app versions do not write seen.
- English via the dictionary: Sending… / Sent / Seen / Couldn’t send / Retry.
- Test: `python3 tools/test_msgstatus.py .` (fakefb.js now has pending/reject modes, orderBy, metadata and a small fake Realtime Database).

## 20 Dec 2026 — Online dot stuck for days ("nagger")
- Owner saw one account "Online now" for 3–4 days. Cause: a presence row `lz/q/on_<uid>_<tab>` could be orphaned if the connection dropped after `set` but before `onDisconnect().remove()` registered (rules forbid registering it first). Also an always-visible open tab counted as online forever.
- index.html (`RTP`): rows now carry `a` = server time, refreshed every 60 s by `rtpPut`. `rtpCount()` (reader, rerun every 30 s, uses `.info/serverTimeOffset` in `RTP.so`) only counts rows with `a` newer than 3 min (`RTP_STALE`) and removes the user's own stale rows. Rows without `a` (old clients / orphans) are ignored.
- Idle: no pointer/key/touch/wheel/scroll for 15 min (`RTP_IDLE`) and no playing video/audio (`rtpMedia`) sets `RTP.idle` → row removed until activity. Firestore fallback heartbeat also skips while idle.

## Rim Rush: J block run-in, fouls and free throws (20 Dec 2026, `?v=20261220jb1`)
- Owner: Space still jumps to block; J with the ball shoots, J without the ball near the ball handler (≤4.8 m) = the player runs in (act `jrun`, appended to `ACTDUR`) and jumps. Block `J BLOCK + FREE THROWS` (before `human input`).
- Outcomes rolled on the host (`jbRoll`, odds `jbOdds`): block 19% + 5.5% per Defense upgrade level (`p.up[3]`, locked hero = max), the rest split evenly between whiff (`jbmiss`), foul and hezi. `jbArrive` → hezi: `jbHezi` (handler crosses over, defender stunned 1.9 s, fx `hezi`); else jump with `a.jb`, resolved at the jump peak by `jbHit` (block knocks the ball loose). Online guests send `{k:'jb',w}`; host `jbNet`.
- Foul: `startFT(shooter,fouler)` → phase `'ft'`, `G.FT={p,n:2,st:'call'|'set'|'aim'|'fly'}`, fx `foul` (`SFX.foul` 3-blast whistle, referee `refShow/refTick/refBuild`: striped shirt, fist up, points; `G.ftP` for guests). After 1.6 s `ftLine` lines everyone up on the lane, camera goes behind the shooter (`camStep` branch). Shooter holds J (`ftKey`, fixed green `.075` in `greenW`); AI shoots itself; net players time out after 8 s. `doRel` → `ftRel` (1 point, `type:'ft'`), `score` → `ftScore`. Last FT sets phase back to live (miss = live rebound, make = inbound by the other team). Clock stops during FTs. AI/human ticks freeze in `'ft'`.
- `_dbg` gained `jbOdds, jbRoll, startJBlock, ftLine, startFT, REF`; set `G.jbForce='blk'|'miss'|'foul'|'hezi'` to force an outcome when testing.

## Icons: CourtDraft basketball, TheArena gamepad (20 Dec 2026)
- `index.html` + `dev/index.html`: redrew the SVG symbols `i-trophy` (now a basketball) and `i-game` (now a proper gamepad with grips). Both are used only by the CourtDraft / TheArena nav, home cards and section eyebrows.
- Follow-up: `i-trophy` is now a filled 3D basketball (own gradient `gBall` + clip `cBall`, explicit fill/stroke so it ignores the stroke-only icon CSS). `i-vault` is now an open book.
- Owner asked for no colour: `i-trophy` ball now uses `currentColor` (fill at .22 opacity, seams and outline in currentColor) plus the white-to-black `gBall` shading overlay, so it looks 3D in whatever colour the icon is drawn.

## 20 Dec 2026: CommsHub public channels cut to 2
- `const CH` in index.html now has 2 channels: `chung` shown as `cộng-đồng` / "community" (dictionary entry), and `game` shown as `games`. Each entry has a display name `n`; ids stay the same so old Firestore messages in `channels/chung` and `channels/game` stay.
- Removed: hỏi-bài, bóng-rổ, âm-nhạc (their old messages stay in Firestore, just not shown).

## Home page: What's new today (20 Dec 2026)
- Owner: drop "Live now" and "Most played on SonicDeck", keep the invite card, move Areas to the bottom, add a "What's new" list of today's updates that disappears after the day.
- Home order now: hero, `#wnList` ("Có gì mới hôm nay"/"What's new today"), invite card, install card, Areas. `renderHome` only fills the stats now.
- Data: `whatsnew.json` (list of `{d:'YYYY-MM-DD' Vietnam date, tm:'HH:MM', vi, en, dvi?, den?, img?}`). The page shows only entries whose `d` is today in Asia/Ho_Chi_Minh, newest first, reloads every 10 min, redraws on `nexus-lang`. Image click opens it full size.
- `tools/bump.py` now appends the release note to `whatsnew.json` automatically (drops entries older than 2 days). Extra flags: `--chi-tiet "vi" "en"` (one-line detail), `--anh whatsnew/pic.jpg` (put pictures in `whatsnew/`), `--khong-moi` (skip What's new for tiny internal fixes). Write notes short and in plain words: they are shown to players.
- Update (same day): owner wants each entry to last exactly 24 h, not until midnight. Entries are now `{at: epoch ms, vi, en, dvi?, den?, img?}`; the page shows `now-at<24h`, newest first, label "HH:MM · DD/MM" (Vietnam time), redraws every minute. Heading is "Có gì mới"/"What's new". bump.py writes `at` and keeps 2 days of history.

## 20 Dec 2026: The 7-Vault AI assistants (Atlas + Lumi)
- New file `vault-ai.js` (loaded deferred from index.html, `?v=20261220ai3`). Mounts into `#vaiRoot`, which replaced the "In progress" placeholder in the vault view. The old paper list stays hidden below it.
- AI runs through Puter.js (`https://js.puter.com/v2/`, loaded lazily): user-pays, each student signs in to a free Puter account once (gate button calls `puter.auth.signIn()`). No API key anywhere. Free allowance per user per month; video uses it up fast.
- `BOTS.atlas`: IB tutor (MYP/DP/IGCSE programme switch, answer first then working then exam tip, LaTeX via KaTeX 0.16.9 from cdnjs, photo of homework via image_url message parts). Uses the newest `claude-opus-*` from `puter.ai.listModels()` (`pickModel`, cached a day in `nexus-ai-models`; today Claude Opus 5.5).
- `BOTS.lumi`: fun friend on newest `claude-sonnet-*` (Sonnet 5.5). Makes media by writing `[[IMAGE: …]]` / `[[VIDEO: …]]` tags that `splitTags` turns into `puter.ai.txt2img` (gpt-image-2.6-flare, medium) / `puter.ai.txt2vid` (default model, 5 s 720p, fallback kling-4.0-flash). Voice call overlay (`startCall`): browser SpeechRecognition (vi-VN/en-US) → chat with voice prompt → `puter.ai.txt2speech` OpenAI gpt-4o-mini-tts (coral female / ash male), fallback speechSynthesis.
- Chats saved in localStorage `nexus-ai-atlas` / `nexus-ai-lumi` (last 60, media URLs expire so they show "Tạo lại").
- UI strings: Vietnamese source plus entries merged into `NexusI18n.D` at the top of vault-ai.js. Test hooks: `NexusVaultAI._dbg` (cur, md, splitTags, pickModel), `window.__vaiSkipGate=true` skips the sign-in gate for mocked tests.
- Real AI answers were not tried (needs a Puter sign-in); UI, model pick, markdown/math, image tag and call screen were checked on /dev/ with a stubbed `puter.ai.chat`.
- 20 Dec: owner renamed the study bot to "Altas" (all 'Atlas' in vault-ai.js, home card, whatsnew). ?v=20261220ai4.
- 20 Dec: 'can't chat' fix: doSignIn() uses puter.auth.signIn({attempt_temp_user_creation:true}) (guest account, no signup), Send/Call also start sign-in from the click, signInErr() explains popup blocked / window closed / in-app browsers (Zalo, FB...), errors show their code. ?v=20261220ai5.

## 20 Dec 2026: 7-Vault AI moved off Puter to the owner's own Gemini server
- Owner rejected Puter (third-party sign-in) and chose free Gemini for both bots. Puter code is gone from `vault-ai.js`.
- Server: folder `ai-server/` (Vercel project, Root Directory `ai-server`, env `GEMINI_API_KEY`; optional `DAILY_LIMIT_ALTAS/LUMI/TTS`, `ALLOWED_ORIGINS`, `FIREBASE_PROJECT`). Routes: `api/chat.js` (streams plain text, header `X-Model`, picks newest `gemini-*-flash` via the models list, falls back to flash-lite on 429), `api/tts.js` (Gemini Flash TTS via the Interactions API, fallback generateContent AUDIO; voices Leda/Puck for Lumi, Kore/Charon for Altas; returns WAV), `api/health.js`. System prompts live in `api/_prompts.js`. Every call needs the visitor's Firebase ID token (anonymous counts), checked with jose against project nexus-4012e. Per-user daily limits in memory.
- Client: `window.NEXUS_AI_URL` in firebase-config.js (empty = "AI đang được cài đặt"). `vault-ai.js` `api()`, `ask()`, `payload()`, `idToken()`. Lumi no longer makes images/videos (Gemini image/video are paid only); the call screen still uses browser speech recognition + `/api/tts`.
- Not live until the owner creates the Gemini key and the Vercel project, then the URL is pasted into NEXUS_AI_URL (root and dev firebase-config.js).
- 20 Dec: owner wants the engine hidden. No model name in the UI or response headers (X-Model removed); prompts (_prompts.js) say they are Altas/Lumi built by the Nexus team and never name an outside AI company; privacy reminder line under the chat box and in prompts. ?v=20261220g2.

## 20 Dec 2026: 7-Vault AI runs on-device (no outside AI company)
- Gemini dropped (its API terms bar apps aimed at under-18s); owner wants no Claude/Gemini/Puter. `ai-server/` deleted, `NEXUS_AI_URL` removed.
- `vault-ai.js` now runs an open model in the browser: WebLLM 0.2.89 from esm.run, engine in a module worker `vault-ai-worker.js` (`CreateWebWorkerMLCEngine`). Models Qwen3.5 (Apache 2.0): tiers `TIERS` max 4B (2.4 GB) / mid 2B (1.1 GB) / min 0.8B (0.45 GB), q4f16 if the GPU has shader-f16 else q4f32. Default: desktop with 8 GB+ → 4B, else 2B; phones → 2B or 0.8B. Choice in localStorage `nexus-ai-tier`; `nexus-ai-on` makes it auto-load next visit when the model is cached (`autoStart`).
- One shared engine `E` for both bots (`startEngine`, `ask` streams with `extra_body.enable_thinking=false`, `<think>` stripped). Prompts in `sysPrompt()` (short: 4k context), history trimmed by characters in `history()`.
- Setup card (`setupCard`) shows the tier choice and a progress bar; "🧠" chip in the composer reopens it. No WebGPU → message to use recent Chrome/Edge/Safari.
- Photo attach removed (text-only model). Voice: browser speech recognition + device speechSynthesis voices.
- Tested on /dev/ (Mac, Apple GPU): 0.8B loads in ~10 s, answers in Vietnamese but got the quadratic wrong; 4B got it right with clean steps in ~30 s.

## 20 Dec 2026: Lumi draws pictures on-device
- New module worker `vault-img-worker.js`: Transformers.js 4.3.2 (jsdelivr) with `onnx-community/Janus-Pro-1B-ONNX` (MIT code, DeepSeek model licence; about 2.5 GB, 384×384 pictures, about 12–15 s each on an Apple GPU) and an image safety check `onnx-community/nsfw_image_detection-ONNX` (Falconsai, Apache 2.0, blocks above 0.35). SD-Turbo was skipped: non-commercial licence.
- `vault-ai.js`: `IMG` state, `imgStart`, `imgGen`, `englishPrompt` (Qwen rewrites Vietnamese ideas into an English prompt), `BAD` word filter (vi+en) on the idea and the prompt. Lumi's prompt makes it write `[[IMAGE: …]]`; the 🎨 Vẽ button (`cur.draw`) forces a picture, falling back to the user's own words. `mediaBox` asks once before the 2.4 GB download (`nexus-ai-img-on` remembers it), shows progress, stores the picture as a JPEG data URL in the chat.
- 20 Dec: added TIERS 'ultra' Qwen3.5-9B (5 GB, ~6.4 GB VRAM) as an opt-in fourth brain; defaults unchanged (tierDefault never picks it). Tier grid now 2×2.
- 20 Dec: Lumi lookups. `plan()` (regex gate + one short Qwen call returning JSON {wiki, weather}), `wiki()` (vi/en Wikipedia search + intro extracts, CORS origin=*), `weather()` (Open-Meteo geocoding + forecast, no key), `lookup()`; facts go in as a second system message, sources shown as 🔎 links (msg.src). Lumi's prompt also gets the current date/time. Only keywords leave the device; owner approved. Turn off with localStorage nexus-ai-lookup=0. Logic tested with mocked fetch; live test cut short (owner's computer went offline).
- 20 Dec: `ABBR` slang/abbreviation table (VN, EN, KR, TH, CN, JP, FR, ES, PT, ID, DE) + `abbrNote()` adds the meanings of abbreviations found in the latest message to the system prompt (single letters only when the language fits; IB terms skipped for Altas). Lumi's lookup gate `plan()` widened (more topic words, proper nouns).

## 7-Vault: lookup fix (k3)
- `ask()` in vault-ai.js: looked-up facts are now appended to `msgs[0].content` (WebLLM allows only one system message, first). Before, Lumi failed with SystemMessageOrderError whenever Wikipedia/weather found something.
- Altas card: removed the old "send homework photos" text (photo attach was removed); now "Hiểu từ viết tắt".
- k4: facts prompt says 'theo Wikipedia' only for wiki facts, 'theo dự báo thời tiết' for weather.
- k5: `ask()` strips Chinese/Japanese/Korean characters from replies unless the user's message is about those languages (`cl()`); Lumi prompt forbids them. `plan()` keeps a weather lookup only if the message matches `WXQ`. `[[IMAGE]]` tags start a drawing only if the user's message matches `WANT` (draw/vẽ/hình/ảnh…); drawing rule in the prompt says "only when clearly asked".
- k6: built-in knowledge `KB` (ISHCMC, IB, MYP, DP, PYP, TOK, EE, CAS, Nexus apps) + `kbNote()` appended to the system prompt for both bots in `ask()`. `termOf()` pulls the term out of "X là gì / what is X"; `lookup()` searches Wikipedia for that exact term first (skipped when KB covers it), then falls back to the planner's keywords. Before, the planner turned "ishcmc là gì" into "Ho Chi Minh City".

## 7-Vault: smoother, livelier Lumi (k8)
- Chat: `reply()` has a typewriter (`tick`, `full`/`vis`/`streaming`) that reveals streamed text smoothly; `fillA` adds a blinking `.vai-cur` cursor while live; bubbles fade in (`vaiIn`).
- Lumi prompt: reacts with feeling first, commentator-style hype when exciting, gentle when sad; real questions get full answers (max_tokens 600 chat, 180 voice). Voice prompt starts with a 2–5 word emotional reaction.
- Voice: `SpeakQ(male,onIdle)` speaks sentence by sentence while the answer is still generating (`feed(text,final)`), each sentence with `emo()` rate/pitch; `pickVoice()` prefers natural/neural device voices by gender. `fallbackTTS` (Listen button, greeting) uses it too. Tapping during speech aborts generation (`cur.abort`) and listens.
- `lookup()` skips the planner call when `termOf()` found a "X là gì" term (faster). KB: IB programme names glossed in Vietnamese.

## 7-Vault: no more 10 s freeze, natural voice in VI/EN/KO (k9)
- Freeze cause: every question did a full re-read (prefill) of the whole chat. WebLLM only reuses its KV cache when the new messages extend the previous conversation exactly; the old planner call (a separate conversation) and the per-turn changes to the system prompt (time, facts, abbreviations, KB) reset it every time.
- Fix: `plan()` no longer calls the model (heuristics: `WXQ`, `cityOf`, `keywords`, `STOP`). The system prompt is now stable; per-turn notes go into the user message as `m.ctx` (saved, built once in `ask()`), the model's raw reply is saved as `m.raw`, and `history()` replays both exactly. History is trimmed in big steps from a sticky start (`cur.hs`) so the prefix stays the same between turns.
- Natural voice: new `vault-tts-worker.js` runs the open model Supertonic 3 (Supertone, OpenRAIL-M, 31 languages incl. vi/en/ko) with onnxruntime-web 1.22.0 (WASM/CPU, so it does not fight the LLM for the GPU). Files from huggingface.co/Supertone/supertonic-3 (~400 MB, cached in Cache Storage `nexus-voice-v1`). Pipeline ported from the `supertonic` Python package (NFKD text → unicode_indexer ids with `<lang>` tags → duration_predictor → text_encoder → 5 denoise steps of vector_estimator → vocoder, 44.1 kHz). Voices F1 / M1.
- vault-ai.js: `V` state, `vStart`, `vSay`, `vLang` (Hangul→ko, Vietnamese letters→vi, else en), `vPlay` (WebAudio), `vStop` (called by `stopSpeak`). `SpeakQ` uses it when ready (speed from `emo()`), else device voices. Call overlay: language buttons (`data-l` vi/en/ko → SpeechRecognition lang, saved as `cur.data.clang`, Korean greeting) and a "Bật giọng thật" button (`data-a=hq`, one-time download; remembered with `nexus-ai-voice-hq`).
- Lumi prompt: replies in Vietnamese, English or Korean.
- Tested headless with a fake LLM and the real voice model: Korean speech in → reply → natural voice played sentence by sentence → listening again. Whisper read the Vietnamese sample back word for word.
- m1: measured on the owner's PC (4B brain: prefill ~125 tok/s, decode ~11 tok/s). KV reuse only works when the saved assistant text is the exact streamed output, including the empty `<think>\n\n</think>\n\n` block, so `m.raw` now stores the raw stream (220 ms to first token vs 4.5 s when stripped). Lumi gets frequency/presence penalty (stops repeating loops). `plan()` skips lookups for jokes/stories/riddles.
- Follow-up (`?v=20261220jb2`): owner said blocks were too strong. `jbOdds`: block 15% + 4% per Defense level (max 43%); foul = (1-block)/3 + 8% (36% at level 0); whiff and hezi split the rest (24% each at level 0).

## 7-Vault: phone-call Lumi (m7)
- Natural voice is cached (Cache Storage `nexus-voice-v1`); opening it from cache still takes ~10 s on the owner's PC, so it now starts in the background 1.5 s after Lumi opens (when `nexus-ai-voice-hq` is set) and the button says "Đang mở giọng thật..." (not "tải") unless it really downloads (`V.net`). `navigator.storage.persist()` is requested. Worker loads files in parallel, `graphOptimizationLevel:'basic'`, posts `timing`.
- Listening (`startCall` → `listen`): `continuous=true`, results accumulate across browser restarts, end of turn by `endDelay(text)` (≈4.2 s after a trailing connector like "thì/mà/là/ừm", 1.5 s after a question/request particle like "không/nhé/đi/với/?", else 2.6 s). Tapping the circle (`call.finish`) answers at once.
- Speaking: overlay shows only status, no reply text. `SpeakQ.pushAudio`; fillers made once per call language with the natural voice (`FILL`, `prepFill`, `fillerFor`): "Ừm..."/"À..." when nothing is queued after 550 ms, "Anh/Chị đợi em xíu nha, để em kiểm tra!" when a lookup starts. First spoken chunk splits at an early comma; later chunks at commas after 18 chars or spaces after 70. Speed 1.25 (1.35 excited, 1.12 sad). Model may write `<laugh>`/`<sigh>` (spoken by Supertonic, stripped from chat by `splitTags(text)`; `splitTags(text,true)` keeps them).
- Warm-up: at call start a hidden exchange (`hide:1`, user "📞" + one-word greeting, `ask.maxT=24`) makes the model read the chat while the greeting plays; `think()` waits for it (`call.warming`).
- Addressing: voice pitch from a parallel mic stream (`pitchOn`/`f0`/`pitchGet`, stored as `um.hz`); `ask()` adds an addressing note: elder cues ("bà đây", "cháu ơi", "ba của…") set `cur.data.addr` (bà/ông/chú/cô + cháu, reset per call); else male → anh/em, female → chị/em.
- Altas also gets Wikipedia/weather lookups unless the message looks like maths. `plan()` stricter: real capital letters (`\p{Lu}`), fewer trigger words, no lookups for jokes/feelings.
- Tested on the owner's PC with a simulated microphone: grandma test answered with "bà/cháu"; filler sound plays at once after the person finishes.

## 7-Vault: one assistant named Altas (n1)
- Owner asked to remove the separate tutor and merge everything into one AI named **Altas**. Internally it is still the former Lumi (`BOTS.lumi`, key `'lumi'`, storage `nexus-ai-lumi`), so its chats, voice call, drawing, lookups and natural voice carry over; `BOTS.atlas` aliases it and `open()` always opens `'lumi'`. The old tutor chat (`nexus-ai-altas`) is no longer shown.
- One system prompt: friend personality + a STUDY MODE block (Đáp án / Cách làm / Mẹo ăn điểm, IB criteria, LaTeX, rubric marking, programme). Programme picker (MYP/DP/IGCSE/Khác) shown in the chat header.
- `ask()`: `tut` (maths/homework/IB words, not in calls) → temperature 0.3, max 1500 tokens, no repetition penalties; otherwise 0.8 / 600.
- Every user-visible "Lumi" in vault-ai.js is now "Altas" (Korean 알타스). Home page shows one card; index.html card text updated.

## 7-Vault: barge-in and tidier answers (n2)
- Fix: after the merge (n1) the 📞 call button was missing (the header showed the programme picker instead). Both are shown now and `startCall` is always bound.
- Barge-in: while Altas speaks (`set('speak')`), `startBarge()` runs a second SpeechRecognition. It ignores Altas's own voice coming back through the speakers by comparing words with `call.spoken` (filler lines + reply so far): leading own words are dropped, and it needs ≥2 new words with ≤60 % overlap. Then it stops speech/generation and calls `listen(seed)` with the new words.
- End of turn: 3 s of silence (4.5 s after a trailing connector like "thì/mà/ừm"); tap the circle to answer at once.
- No lookups for questions about the assistant itself ("bạn tên gì", "what's your name"...); `qw` needs a capital letter mid-sentence. Facts note now says use them only if they directly answer, never mention them otherwise. Prompt: "Answer exactly what was asked".

## 7-Vault: many chats (n3)
- ☰ button (`data-a=side`) in the chat header opens a left drawer (`.vai-side`, `drawSide()`, `toggleSide()`, scrim closes it) listing chats newest first with title (first visible user message) and age (`ago()`); click opens it, 🗑 (shown on hover, always on touch) deletes (`chatDel`), ＋ Mới starts a new chat. The header ＋ Mới also starts a new chat instead of clearing.
- Storage: index `nexus-ai-chats` = [{id,t,at}] (max 40), each chat in `nexus-ai-chat-<id>`, current in `nexus-ai-chat-cur`. `chatList()` migrates the old single chat `nexus-ai-lumi` once. `save()` now also keeps `hide`, `ctx`, `raw`, `hz`, `clang` so hidden call warm-ups stay hidden after reload and the exact history replays. `chatTouch()` adds a chat to the list only once it has a visible message. New chats copy programme/voice/language from the current chat.
- `open(cid, side)` replaces `open(id)`; `cur.cid`, `cur.side`.

## Vault AI n4 — attach pictures & files (2026-12-20)
- Composer ＋ button (hidden file input), drag & drop onto `.vai-comp` (class `drop`), paste images. Max 4 files, 25 MB each.
- `addFiles`/`drawFiles`/`readDoc`/`unzipText`/`thumbOf` in vault-ai.js. PDF via pdfjs-dist 4.10.38 (12 pages/6000 chars), .docx via built-in unzip, text/code read directly.
- Pictures: new `vault-see-worker.js` (Transformers.js 4.3.2 + Florence-2-base-ft, MIT): MORE_DETAILED_CAPTION + OCR, posts `seen`. WebGPU fp16/q4, WASM q8. `seeStart`/`seeImage`. One-time ~300 MB download, all on device.
- File contents go to the model as hidden notes (`um.att`, 3200 chars cap); bubble shows thumbnails/chips (`um.files`). Can send files without text.

## Vault AI n7 — no more freezing (2026-12-20)
- Owner's Mac (Apple GPU, 16 GB) runs the 4B brain at ~12 tok/s and froze while the natural voice (ONNX, 4 threads) loaded at the same time.
- `vLater()`: natural voice preload now waits until the brain is ready and idle for 3 s (was 1.5 s after opening).
- `ask()`: 15 ms pause per streamed chunk on max/ultra tiers (WebLLM worker streaming is pull-based, so the GPU gets breaks). Chit-chat max_tokens 600 → 450.
- `slowTip()`: once (`nexus-ai-slowtip`), if decoding < 15 tok/s on Strong/Ultra, a tip offers switching to Balanced (2B).
- Note: WebLLM ignores `prefill_chunk_size` in chatOpts (it comes from the compiled model metadata).

## Vault AI n8 — call tweaks (2026-12-20)
- Call end of turn: `endDelay` 3000 → 2000 ms (3500 after connector words).
- `termOf()` no longer returns a term for questions about the people in the chat ("bạn tên gì", "what is your name"): pronoun check, skipped when the text has quotes. This stopped the "đợi em xíu, để em kiểm tra" filler + Wikipedia lookup on simple questions.

## Vault AI p6 — root cause of freezes and "dumb" answers (2026-12-20)
Measured on the owner's Mac (built-in browser, Balanced 2B): 20–23 tok/s, page smooth.
- Freeze cause: the natural voice (Supertonic, ~1 GB in memory once opened) auto-loaded in text chat after the first answer. Now it opens only in calls (`startCall` → `vStart`) and is freed 90 s after a call ends (`vFree`, `V.idleT`). `vLater` removed.
- Dumb answers cause: long system prompt + format rules ("Đáp án first", numbered steps) + unrelated history made the 2B brain solve 3x-5=10 wrong ~50%. Minimal prompt: 6/6 right.
  - `sysPrompt(bot,voice,prog,study)`: study = one-line tutor prompt; chat = short friend prompt.
  - `TUT` regex (top-level). Study questions: `history(voice,true)` sends only this question (+ previous one if it was homework too), no Wikipedia/time notes for maths.
  - Time note only when the question is about time/date (or in calls). Lookup note shortened, mentions only the matching source.
  - `loopy()`/`unloop()` stop "Đáp án: 8" repeat loops; repetition_penalty 1.05 in chat; temperature 0.7 chat / 0.2 study.
- 10 ms pause per streamed chunk (WebLLM worker streaming is pull-based) so the GPU gets breaks.

## Vault AI p8 — no more copy-paste replies (2026-12-20)
- Owner saw the 2B brain answer every message with "..., vậy mà vậy? 😄" (it copied its own earlier replies) and "Ch". Reproduced on device in call mode.
- Call prompt shortened (one VOICE CALL paragraph, "never repeat earlier replies"; addressing comes from the hidden note).
- `history()`: small brains (min/mid) see at most 10 messages in chat, 8 in calls; the start moves in half-window steps so the KV cache is still reused most turns.

## Vault AI q3 — calls cut off mid-sentence (2026-12-20)
- Simulated calls on the owner's Mac (fake SpeechRecognition, real brain + real voice) since the built-in browser blocks the mic.
- Barge-in was too eager: the mic hears Altas on speakers, STT mishears accents, the echo filter missed → Altas stopped itself. `startBarge`: 1.5 s grace, accents ignored when comparing with `call.spoken`, needs 3+ new words (5 if not final).
- Voice worker (`vault-tts-worker.js?v=3`): priority queue `Q.hi`/`Q.lo` with a macrotask yield between jobs; fillers are `lo` (`vSay(...,lo)`), so replies no longer wait ~5 s behind filler synthesis.
- `termOf`: "... tên" questions and elder pronouns (cô, chú, bác, ông, bà, cháu, con, ơi) are never looked up.
- Finding: Balanced (2B) gives nonsense in calls ("Cô ấy tên là Lý Nhã Kỳ"); Strong (4B) answers naturally at ~12 tok/s on the Mac. `slowTip` now only fires below 6 tok/s.

## Vault AI q4 — adaptive GPU throttle (2026-12-21)
- Owner: Strong (4B) lags the Mac, Balanced (2B) is too dumb. Chose: keep Strong, slow down when the screen stutters.
- `ask()`: rAF watcher during streaming (`fm`); a frame gap > 45 ms raises the per-chunk rest (×1.6+6, cap 90 ms chat / 35 ms call); smooth frames bring it back down (×0.93, min 4 ms). No frames for 600 ms (window hidden) → rest 4. Last value kept in `E.rest`. Works because WebLLM's worker streaming is pull-based (the GPU idles while we rest).
- Not measured on a visible screen yet: the owner's Mac was not drawing the pane during the test.

## Vault AI q5 — talk-over off by default (2026-12-21)
- Calls still cut off mid-sentence on the owner's Mac (speakers): the mic hears Altas and the barge-in stops it. Voice barge-in is now off unless `nexus-ai-barge` is set via the new call button "🎧 Nói chen" (meant for headphones). Tapping the circle always interrupts.

## Vault AI q6 (2026-12-21)
- Removed the "🎧 Nói chen" button; voice barge-in is always off (`startBarge` returns unless `ask.barge`). Tap the circle to interrupt.

## Nexus Striker: new 3D football game (21 Dec 2026, `football.js?v=20261221fb1`)
- Owner asked for a 1:1 copy of a commercial football app. Built an ORIGINAL game instead: made-up clubs (Nexus places), made-up player names, own card shape and UI. No real clubs, leagues, players or logos.
- `football.js` → `window.NexusStriker.create({view,hudRoot,mobile,playerName,onSave})`. Launcher `window.NexusStrikerUI` in index.html (overlay `#ns`, button `[data-striker]`, cover art `data-art="striker"`). Save key `nexus-striker-save`.
- Match: 11v11, 4-3-3 (`F433`), pitch 104x68 (`PL`,`PW`). Key functions: `startMatch`, `kickoff`, `restart` (throw/corner/goal kick), `passTo`, `shoot` (keeper save roll decided at the kick), `tryTackle`, `aiStep`, `aiOwner`, `aiGK`, `ballStep`, `rules` (posts, goals, out of play), `finish` (coins, league ladder, Winter Cup).
- Meta: `CLUBS` (8-club league ladder), `WCUP` (3-match Winter Cup, prize = Winter card 86), `PACKS` (coins only, no real money), training `trainCost` (+1 all stats, max +5), `sellVal`, squad screen with position penalty `fitPen`, `autoXI`.
- Controls: WASD, Shift sprint, J/Space pass or tackle, L through ball or slide, K hold shoot (switch when defending), Q switch, Esc pause. Mobile: joystick + 4 buttons.
- `_dbg.sim(sec)` plays AI vs AI fast for balance checks (about 4–6 shots and 1–2 goals per 4-minute match).

## Football game renamed to Golazo (21 Dec 2026, `football.js?v=20261221fb2`)
- Owner picked the name **Golazo**. Only shown text changed (`GAME`, menu title, ad boards, welcome popup, Arena card, cover art, aria labels). Code names `NexusStriker`, `NexusStrikerUI`, `[data-striker]`, `#ns` and save key `nexus-striker-save` kept so saves stay.

## TheArena grid layout (21 Dec 2026)
- The owner did not want one game per row. CSS only, scoped to `[data-view=arena]` in index.html (after `.feature h2{font-size:34px}`): `.wrap` widens to 1480px and becomes an auto-fill grid (min 460px per card, so 2 columns on laptops, 1 on phones); each `.feature` card stacks the cover image above the text, buttons line up at the bottom.
- Follow-up (`?v=20261221ft1`): owner said the shooter was hidden at the bottom of the screen during free throws. FT camera now 5.4 m back, 3.5 m up, looking at a point between shooter and rim (shooter whole body in the lower half); help bar hidden during `ft`.
- Follow-up (`?v=20261221ft2`): owner said almost every J jump was a foul. Foul = (1-block)/3 - 6% (22% at level 0, 13% at max); whiff and hezi 31% each at level 0; block unchanged (15% + 4%/level).
- Follow-up (`?v=20261221ft3`): owner set the odds. Block 15% → 35% and foul 22% → 15% linearly from Defense level 0 to 7 (`lv=level/UMAX`); whiff and hezi split the rest equally.
- Follow-up (`?v=20261221ai1`): owner asked bots in single player and tournament to use the J block on the human too. In `aiTick` (offline, not contests): a defender within 3.2 m of a human ball handler calls `startJBlock` at a rate per second by difficulty (.05/.09/.13/.18, ×6 while the human is gathering a shot), one bot at a time, every 4 s at most (`G.jbAiT`). Same outcomes (bots use their own Defense level: 1). Fouls give the human 2 free throws. `jbmiss` pops "X nhảy chặn hụt!" for a bot.
- Follow-up (`?v=20261221ct1`): owner got fouls without touching anyone. `jbArrive`: if still >1.6 m away after the run-in, plain jump, no roll ("Xa quá"). In the air the defender drifts toward the handler (to .7 m). `jbHit` re-checks distance at the peak: foul only within 1.05 m (defender snapped to .62 m, thud sound), block within 1.6 m, else whiff. Table odds unchanged when close.

## Vault AI q7 — call replies cut to "Em" (2026-12-21)
- Cause: the hint says "tap the circle when you are done"; a late tap (after the 2 s auto-finish) landed in 'think' and cancelled the answer (`cur.abort`). Now a tap in 'think' is ignored and a tap in 'speak' only interrupts after 1.5 s (`call.speakT` set in `set('speak')`).
- Choppy speech: big brains write slower than Altas talks. In calls the reply is now spoken once fully written (fillers cover the wait); no GPU rest in calls.

## Vault AI r1 — Altas Online (Groq free tier) prepared (2026-12-21)
- Owner chose: free Groq API, fall back to on-device when it fails or runs out.
- `tools/altas-cloud/worker.js`: Cloudflare Worker relay. Secret `GROQ_KEY` (owner sets it in Cloudflare, never in repo). Checks Origin (thenexusvn.github.io) + Firebase ID token (project nexus-4012e, RS256 via Google JWKs), ~60 requests/person/hour, model `qwen/qwen3.8-27b` (env MODEL), fallback `openai/gpt-oss-120b`, streams SSE back.
- vault-ai.js: `CLOUD_URL = window.NEXUS_AI_URL` (empty = off). `cloudOn()` = URL set + signed in + not paused (`CLOUD.until` after 429/401/errors) + `nexus-ai-cloud` != 0. `aiReady()` replaces E.state checks. `cloudAsk()` parses SSE; `ask()` tries cloud first, then on-device (`startEngine` only on fallback). Brain button shows "☁️ Online". autoStart waits 3 s for sign-in and skips loading the on-device brain when online works. Call warm-up skipped online.
- To switch on: set `window.NEXUS_AI_URL='https://<worker>.workers.dev'` (URL is not secret).

## Vault AI r2 (2026-12-21)
- Altas Online switched on: `CLOUD_URL` = https://altas.nexus-altas.workers.dev (owner renamed the workers.dev subdomain so it carries no personal name).

## Altas Online r3 (21/12)
- Worker (tools/altas-cloud/worker.js): Qwen 3.8 thinks by default; with hidden reasoning it ate the 160/700-token budget, gave empty replies, and the client silently fell back to the on-device brain. Now sends `reasoning_effort:'none'` for chat/calls, `'default'` (+3000 tokens) only when the client sends `think:true` (homework). Fallback gpt-oss gets `reasoning_effort low/medium, include_reasoning:false`. Errors include `detail`; responses carry `x-altas-model` (exposed via CORS). Sam must paste the new worker.js into Cloudflare and Deploy.
- vault-ai.js: `cloudAsk` sends `think`, records `CLOUD.last` (status/model/detail, in `_dbg.CLOUD`); empty cloud reply counts as failure; `cloudFail` toasts on any error, not only 429.

## Altas Online r4 (21/12)
- Verified end to end in the browser: replies come from Groq `qwen/qwen3.8-27b` (~1 s, engine stays off), `_dbg.CLOUD.last.model`.
- `sysPrompt` now wraps `sysPrompt0`: when `cloudOn()`, it appends a richer tutor block (no greeting, answer first, explain, check) or a smarter/funnier friend block. On-device prompts unchanged.

## Altas Online r5 (21/12)
- `lookup()`: when `cloudOn()`, Wikipedia is skipped unless the question asks about recent things (mới nhất, hiện nay, tin tức, 2024+, latest, news...). Weather lookups stay. Every wiki lookup is capped at 3.5 s.

## Altas calls r6 (21/12)
- First ~0.5 s of each spoken reply was lost ("That's awesome" → "...esome"): the audio output (esp. Bluetooth) sleeps in silence. `vPlay` now awaits `AudioContext.resume()`, starts a near-silent 30 Hz keep-alive (`vKeep`, stopped in `vFree`), and adds a 0.35 s lead-in when the voice was idle >1.5 s.
- r7: still clipped on Sam's Mac. Checked the TTS output itself: speech starts cleanly at 0.2 s, so synthesis is fine. Now `startCall` creates/resumes `V.ac` and starts `vKeep` on the tap, and the idle lead-in is 0.6 s.
- r8: Sam's screenshot showed "🧠 Ultra" (cloud off) and cut on-device replies. Likely cause: Groq per-minute limits (429) put Altas on the device brain for 30 min. Now `cloudWait(e)` reads Groq's 429 text: per-minute → wait seconds and retry the cloud up to 3 times inside `ask`; per-day → 30 min; user-limit → until the next hour. The brain button flips to ☁️ Online when a request uses the cloud. Worker: on any failure (incl. 429) tries the fallback model (separate quota); per-user cap 150/h. Sam must redeploy worker.js.
- r9: Cut replies ("Chào", "Em") reproduced with Groq: the model copies earlier cut-off replies in the chat history. `history()` now drops assistant replies of ≤4 words with no ending punctuation/emoji (and the question before them), except the live last one.
- r10: cut-off filter widened: any assistant reply under 60 chars with no ending punctuation/emoji.
- r11: call replies cut to "Em"/"Chào" came from the circle tap (the hint says tap when done talking; a late tap landed in think/speak and set `cur.abort`, which stops the cloud stream after its first word). The tap now only stops the voice and listens again; the text always finishes. `think()` waits for a cloud reply instead of aborting it; after `ask`, `if(q.stop)return` so a stopped reply is not read out. Simulated a call with fake SpeechRecognition and taps every 0.5 s: full replies.
- r12: fixed TDZ bug from r5 (`const wiki=...wiki0` shadowing inside lookup) → renamed to `wk`. It broke every question that reached a Wikipedia lookup.

## Altas Online web search s1 (22/12)
- Worker: if the request has `search:true`, it first asks `openai/gpt-oss-120b` with Groq's built-in `tools:[{type:'browser_search'}]` (non-streaming), returns the answer as one SSE chunk plus `altas_sources` (from `executed_tools[].search_results.results`), header `x-altas-model: …+search`. Any failure → normal answer path. Needs redeploy by Sam.
- vault-ai.js: `lookup()` with `cloudOn()` sets `lookup.search=true` for facts/places/people/news (instead of Wikipedia) and shows "Altas đang tìm trên mạng..."; `cloudAsk` reads `altas_sources` into `CLOUD.srcs` → `ask.srcs` (shown as sources). Cloud prompts now say: answer precisely from search, say plainly when unsure.
- s2: search requests now append a system note (current Vietnam time + 'ALWAYS use browser_search, never rely on memory for changing facts, never say you have no internet'); without it GPT-OSS often skipped the search. `cl0` strips GPT-OSS citation marks 【…】. Friend prompt says it can search the web.
- s4: Vietnamese speech: `vParts(text,'vi')` splits a sentence into Vietnamese and foreign runs (ASCII words that are not Vietnamese syllables, digits+letters like V60; leading/trailing lowercase Vietnamese-looking words stay vi), each run is synthesized with its own language (en speed ≤1.1) and played in order, pieces trimmed by `vTrim`. `viNums` says 8am-11pm, 60-150k, 2tr, 50.000đ the Vietnamese way.
- s5: Sam wanted one Vietnamese voice with a Vietnamese accent, not an English voice. Foreign runs from `vParts` are now rewritten for speech only with `viSayWord` (dictionary `VI_EN`: coffee→cóp phi, the→đờ…; acronyms → Vietnamese letter names `VI_LET`; V60 → vi sáu mươi; else rough sound-alike `viRule`) and read by the Vietnamese voice. Chat text keeps the real spelling.
- Worker: third fallback `openai/gpt-oss-20b` (env FALLBACK2) for normal answers and for web search (after gpt-oss-120b). Free plan is ~100 requests/200K tokens per day per model now, so 3 models ≈ 300/day. PER_USER_HOUR stays 150 (Sam's call).
- Worker: PER_USER_HOUR 30.
- Worker: 4th fallback Gemma 4 26B on Workers AI (`env.AI.run('@cf/google/gemma-4-26b-a4b-it')`, non-streaming → one SSE chunk), only if the binding AI exists. Free 10,000 neurons/day.

## Altas versions 1.0-5.0 (b1, 22 Dec 2026)
- Picker (`setupCard`) now lists `BRAINS`: a5 Qwen 3.8 27B, a4 GPT-OSS 120B (+search), a3 GPT-OSS 20B (+search), a2 Gemma 4 26B (Cloudflare, Wikipedia lookups via `webOn()`), a1 on-device (the old size tiers show under it). Stored in `nexus-ai-brain`; `brainOf()`, `brainLabel()`.
- No silent switching: `cloudOn()` = chosen version is online + signed in. `cloudAsk` sends `brain`. On a long 429, `cloudFail` sets `CLOUD.block[k]` and `ask` answers with `limitText()` (wait N min or switch). Those notices have `m.lim` and stay out of `history()`.
- Worker: per-person 30/hour per version (`uid:brain:hour`), each version uses only its own model; search: a4→120B, a3→20B, a5→120B then 20B, a2 none. Errors return `retry` seconds (hour, or 00:00 UTC for Gemma). Old pages (no `brain`) keep the old chain. Sam must paste the new worker.js.
- Gemma (a2): sends chat_template_kwargs.enable_thinking=false unless think (it took 10-14 s thinking for 'hi'); retries plain if refused.
- b2: ask() retries a 429 up to 3 times when the wait is ≤60 s (status "Altas đang đợi lượt"), other errors only once; `CLOUD.log` keeps the last 20 failures. Worker Gemma: max_tokens +1500, tries enable_thinking/reasoning_effort, strips thought tags, and reports finish_reason/usage when empty.

## Golazo big update (22 Dec 2026, `football.js?v=20261222fb3`)
- Owner asked for an exact copy of a commercial football app again. Kept Golazo original (own names, card shapes, UI) and added the asked-for features.
- Goal net: cloth of knots (`buildGoal`, `NETS`, `netHit` pushes knots with the ball in sub-steps and pulls the ball back, `netSim` springs + stretch limit, `netDraw`). Bulges about 0.6 m on a hard shot. `netSnd` sound.
- Stadium: two sloped crowd tiers per side (`tier`, `standSide`), LED band, roof light strip, corner flags, sky gradient, ACES tone mapping, sun shadows on desktop (`HQ`, follows the camera). Phones keep blob shadows.
- Players: rounded limbs with knees and elbows, shirt numbers (`buildPlayer(card,kit,num)`), kick swing (`kickA`), block stance, skill spin.
- Controls: 5 context buttons + sprint (`act(b,down)`, `PADL`, `padTick`, `.pad`). Attack: J pass, K shoot, L through, I lob/cross, O skill. Defend: J tackle, K switch, L slide, I block (hold; shots near you get blocked via `ball.blk`), O press (`M.pressT`). Same pad on touch.
- Celebrations: `goal()` sets `M.cel` (spin, slide, plane, fist), `celStep`, `celPose`, close camera, confetti, crowd jiggle. Any button skips after 1.5 s.
- Cards: fixed catalogue `CAT` (344 made-up players, 9 types incl. Rising Star, Star of the Week, Hero, Legend, Winter), `drawCat`, new `PACKS` incl. daily free pack (`save.freeDay`), walk-out reveal for 82+ cards, album screen `album()`.

## Golazo graphics pass (22 Dec 2026, `football.js?v=20261222fb4`)
- Owner again asked for a 1:1 copy of a commercial football app, graphics first. Kept it original; improved genre-generic visuals only.
- TV camera: lower and closer (H 11.5, D 19.5) with ball lead; option `save.cam` 'tv' / 'wide' in Match settings.
- Players: `faceMat` (face drawn on the head texture, front of a sphere is u=.25), `shirtMat` (printed kit with side stripes, collar, number front and back; front of a cylinder is u=0), ears, MeshStandardMaterial on desktop (`HQ`).
- Smoother run: body bob, lean with speed, sprint arm swing, idle breathing.
- Grass blade strokes, standard material pitch on desktop, 4 corner floodlight towers.

## Golazo stadiums and walk-out (22 Dec 2026, `football.js?v=20261222fb5`)
- Owner asked for real player and club names: not done (public site, needs licences). Instead a player rename (Training screen) and a club name (Match settings), both saved only on the device (`save.club`, card `n`).
- 8 original stadiums `STADIUMS` (arena, sun, dome, lantern, harbour, cloud, steel, snow) built by `buildStadium(i)` into the `stadium` group: sky, sun/hemi light, 1–3 crowd tiers, roof type (strip, none, dome, tile, cantilever, truss), crowd colours, mowing (`pitchTexFor`: stripes, checker, circles, diag, stand shadow band on day grounds), LED colours, extras (lanterns, cranes and sea, hills, snowfall `snowFx`). Clubs have a home ground (`st`), league away games use it, Winter Cup uses the ice palace, settings pick your home ground (`save.stad`).
- Tunnel under the far main stand. Pre-match `startIntro`/`introStep`/`endIntro`: lines in the tunnel, walk out, captains shake hands (`p.shake`), any button or "Kick off" skips. Off switch `save.intro`.
- Shirt back shows the surname over the number (`shirtMat(kit,num,nm)`).

## 22 Dec 2026: Golazo removed
The owner decided the football game was not a good fit and asked to remove it from the site. Removed `football.js` and `dev/football.js`, the Golazo card in TheArena, the `#ns` overlay and the `NexusStrikerUI` launcher (in both index.html and dev/index.html). Other launchers still guard `if(window.NexusStrikerUI)`, which is now always false. The cover-art branch `k==='striker'` and a few dictionary entries are left as harmless dead code. The old save key `nexus-striker-save` may still sit in players' browsers; nothing reads it. To bring the game back, restore from commit 877a7ed.

## Rim Rush: online 3-point duel (22 Dec 2026, `?v=20261222duel2`)
- Owner: a new ring in the online lobby for exactly two players; one shoots the 3-point contest while the other watches from a wide view, then swap, handshake, more diamonds for the higher score, record goes on the contest leaderboard, with commentary.
- Lobby: `RINGS` has a 4th ring (n:4, pink), `ringNeed`, `ringName`. `createMatch` writes `mode:1, duel:1`; `joinMatch` starts `beginMatch({mode:'3pt', duel:{}, …})` + `duelInit`.
- Block `ONLINE 3-POINT DUEL` (before the main loop): phases intro (normal tunnel walk-out) → `dready` → `live` → `dshow` → again for player 2 → `over` (normal `cineOutro` handshake) → `duelEnd`. All timed on `netNow()`.
- `G.host` = "I am the current shooter": the shooter's device runs ball, clock and score, and writes `/gs` (extra fields dn turn, dr rack, db ball, dh hits "1011…"). Turn results in `lz/m/{mid}/d/{0|1}` {s,t,ff?}; `x/{sid}`=1 when a player quits (onDisconnect). Silent for 20 s = left. If the opponent leaves you still get your turn and win.
- Team 1 shoots at the other basket (`rackBuild(-1)` mirrors the racks). Watcher: `duelCam` (C = side view), `duelHud` (25 balls, score to beat), `D.slide` shows rack changes as a run. Commentary `duelCm`, new fx kinds `c3make`, `c3money`, `dlead`, `dtie`.
- Diamonds `duelGems`: win 100 + 2/point, tie or opponent left 60 + 2/point (a win after they leave still pays this), loss 30 + 1/point, +60 new record. The record is saved and posted when your own turn ends (`duelRecord`).
- Tested with a fake two-page database (full match, quit, dropped shooter, silent player, tie, phone size) and once on the real database on /dev/.

## Safer handling of outside data (22 Dec 2026, city/lastzone/hoops `?v=20261222s1`)
- Everything that comes from another player or user is treated as plain text: `mpName` (lastzone), `netBox` (hoops, numbers only), `mpSet` (city, cleans `d.n`). Keep this rule for any new field read from the database.
- Always `esc()` ids as well as names when building HTML.
- The 7-Vault viewer takes the file type from the file itself and only opens photos and PDF.
- Admin orders show the real price from `ITEMS` and warn when an order says something else. `tools/pay-worker.js` uses its own price table (`priceOf`): change it together with `ITEMS`/`TIERS`.
- CommsHub: private chats must be of type `dm` with two members; the call screen shows the caller's profile name.

## Firebase rules (published by the owner 22 Dec 2026)
- `firestore.rules` and `database.rules.json` match what is live. Any later change must be pasted in the Firebase console by the owner.
- Shop prices are also listed in `priceOf()` in `firestore.rules`: when `ITEMS`/`TIERS` in index.html change, update it (and `tools/pay-worker.js`), or new orders are refused.
- Realtime Database: `lz/inv/call_*` and `lz/m/call_*` are only for the two people in the call; `lz/m/seen_*/{uid}` is written only by that user.

## Rim Rush: Christmas menu music (22 Dec 2026, `?v=20261222mus2`)
- `music/rimrush-giang-sinh.mp3` (124 s loop, 94 bpm boom-bap in F), rendered by `tools/music/rimrush_xmas.py` (numpy, scipy, ffmpeg). Own verse, hooks from Jingle Bells and Deck the Halls (both public domain), all sounds synthesised. Change the mix in `LV`, the order in `SECT`.
- hoops.js: `MUS`, `musWant` (menu screens only: no match, sound on, tab visible), `musPlay`, `musTick` (fades, called from `bzTick`), `musStop` (game closed or tab hidden). Volume .42. Button 🎵 in the top bar, action `mus`, saved as `SAVE.mus` (0 = off).
- When the Christmas theme ends (`NexusXmas.on` false, after 6 Jan) the menu plays the Nexus Original `buzzer-beater.mp3` instead.
- Do not fetch a new `?v=` address before the publish is live: the browser then keeps the old file under it.

## Rim Rush: old 3-point records above 20 cleared (22 Dec 2026, `?v=20261222rec1`)
- Owner: scores above 20 come from before the harder contest (16 Dec), remove them and keep the latest round. On 22 Dec only the owner's row (25) was above 20; their latest round was 15. The game does not store past rounds.
- `loadSave`: once per device (`SAVE.r3v`), `best3` > 20 becomes 0; the account's record then comes back from the leaderboard (`lbSync` on game start and sign-in).
- Leaderboard: `lbOld` = `k3` > 20 posted before `R3CUT` (22 Dec 2026 15:00 UTC). Everyone sees it as `R3OLD` (15), and the row itself is rewritten when its owner opens Rim Rush signed in (`lbLoad`, `lbSubmit`). New scores above 20 count as normal.

## Rim Rush: live crowd and 50 new commentator lines (22 Dec 2026, `?v=20261222cr1`)
- Owner: fans should cheer and scream on baskets, be unhappy about fouls, go quiet at tense moments; 50 more commentator lines.
- `sfx/crowd.mp3` (real CC0 recordings, sources in `sfx/CREDITS.txt`), index `CWI` {roar, cheer, boo, ooh, aww, bed}. State `CRD` (not `CW`, that is the court width). Sound part (`cwLoad/cwPlay/cwCut/cwStop`) sits before the styles block; match part (`cwFx`, `cwTick`) sits before COMMENTATOR, inside `create`.
- `cwFx(kind,p)` runs in `fx()` right after `cmFx`, on host and online guests. The crowd backs the local player's team (online: each player hears their own fans); contests are neutral. During that call `SFX.cheer/ooh` stay silent and `crowd.cheer` is scaled by `CRD.k` (fans jump less when the other team scores). If the file is not loaded the old synth sounds play.
- `cwTick` sets the murmur (`bed`): louder in the last 30 s of a close game, hush on big shots (`CRD.hush`), low after a three or dunk by the visitors (`CRD.low`), near silence on our free throws, boos during theirs, walk-out roar or boos. Everything drops while the commentator talks.
- Commentator: 50 new lines in `sfx/cm/gen2.mp3` (`CMI.gen2`), same Chatterbox voice cloned from gen.mp3. `cmClip('gen',key)` treats gen and gen2 as one pool. New keys: `foul`, `ftset`, `ftin`, `ftno`, `hush`.
- `_dbg` gained `fx, CRD, cwFx, cwPlay, cwTick, CWI`.

## Rim Rush: new touch buttons for phone and iPad (22 Dec 2026, `?v=20261222tb1`)
- Owner: touch buttons like a mobile MOBA (one big button in the corner, the rest in arcs), every computer key included, not too big and not too small.
- hoops.js block `TOUCH BUTTONS`: `TIC` (own drawn SVG icons), `TB_DEF()` / `TB_DK()` (match keys / 18 contest dunks: key, label, icon, colour, ring), `tbSet(mode)` builds them (called from `setControls`), `tbLay` sizes and places them (scale `--s`, rings `RR`/`SZ`, hud classes `mob` and `pt` = narrow portrait), `tbTick` runs from `hudStep` (dims buttons that do nothing right now, Shoot turns into Block and Pass into Call without the ball, skill cooldown, used dunks get a tick).
- Sprint is a tap on/off switch next to the joystick. New touch buttons: pause (`data-a="pause"`) and camera (`cam`). Fingers are tracked by pointer capture, so a held shot survives the thumb sliding off.
- The online lobby now shows the joystick on touch screens (before, phones could not walk to a ring). Touch controls hide behind the pause menu. The pause menu can hide the button names.
- iPad is detected even when it reports itself as a Mac.
- Smallest move button is 42 px on small phones, plus a 4 px invisible edge (36 px plus a larger hit area for pause/camera). Checked at 844x340, 667x320, 390x740, 360x600, 1180x780 and 820x1100: no overlaps.

## Progress sync between devices for Rim Rush, Legends, Story mode (23 Dec 2026, hoops/moba `?v=20261223sy1`)
- Owner: Rim Rush progress was missing on the phone. Cause: only `lastzone` and `city` were in `SAVEKEYS`; Rim Rush, Nexus Legends and Solaria Story mode were saved only in the browser.
- index.html (NexusData, before `syncAccount`): `XKEYS` = hoops, moba, story, legend, stored in `saves/{uid}` as `{t,v,d}`. `xPlan` decides per game (take, upload or merge with `XMERGE`) by comparing with the last common copy in localStorage `nexus-sync-base`; `xSync` runs it in a transaction, `xQueue` after each save. A device with no common copy merges, so an empty phone cannot wipe a full save. `XNORM.hoops` drops old 3-point records above 20.
- `NexusData.pull()` runs on focus, on coming back to the tab, on opening a game and on Resume in Solaria after 30 s of pause. It also brings newer Solaria and Last Zone saves; `NexusCity.busy` / `NexusLastZone.busy` protect a game being played. Solaria: `fresh` = newer save found while paused, Resume then reloads the city with it. hoops.js and moba.js have `reload()`.
- **Needs the new `firestore.rules` published by the owner** (`/saves/{uid}` now also allows hoops, moba, story, legend). Until then `xOff`: nothing uploaded, nothing local removed, old keys keep working.
- Sign-out removes a game from the device only when the account has the same copy.
- Still per device on purpose: graphics and sound settings, Altas chats, SonicDeck files added from the device, read marks in CommsHub.
- Tests: `node tools/test_sync2.js dev` and `node tools/test_sync2.js dev <three.min.js r128>`.

## Altas chats follow the account (23 Dec 2026, vault-ai `?v=20261223sy2`)
- vault-ai.js block `chats follow the account`: private docs `aichats/{uid}/c/{chat id}` {t,d,at}; `synRun` (reads only what is new by server time, then uploads), `synSoon` after each save, `synNow` on focus and sign-in. Local state `nexus-ai-sync`. Newest version of a chat wins, deletes travel as `d:''`.
- Altas 1.0 promises that messages never leave the device: only chats held with an online version sync by themselves (`d.on=1`, `synMark`). Older chats and 1.0 chats go up only when the person presses "☁ Lưu vào tài khoản" in the chat list (`synBar`, `synAll`). Keep this rule.
- Sign-out removes chats that are on the account from the device. Privacy policy text updated (vi + en).
- **Needs `firestore.rules` with `/aichats`** published by the owner; until then chats stay on the device.
- Test with several accounts: `node tools/test_accounts.js dev`.
- `?v=20261223sy3`: `synBar` always shows a status box in the chat list (signed out, server refused = rules not published, only on this device, saving, saved, network error) with a retry button (`SYN.off`, `SYN.err`).

## Leftover Vietnamese in English mode (23 Dec 2026, moba `?v=20261223en1`)
- `NexusI18n.t` trims text before the lookup, so a dictionary key must never start or end with a space (" · 1 lần" never matched). Added about 40 missing entries: moderation notices, invite code errors, guest card, admin orders, chat labels.
- `NexusReopen` (index.html, before the Legends launcher): Legends, Last Zone and Rim Rush keep the language they were built in. After a language change, reopening the game reloads the page and goes straight back into it (`mark`, `stale`, `boot`; sessionStorage `nexus-game-boot`). Solaria already did this with `langDirty`.
- Legends bot names now have English versions (`BOTNAMES`).
- Kept in Vietnamese on purpose: song titles and artists, the "Tiếng Việt" button, bánh mì, phở, Đà Nẵng, the name Vương.

## Rim Rush: green shot sounds (23 Dec 2026, hoops `?v=20261223gr1`)
- Owner supplied 5 clips, trimmed and levelled to about -14 LUFS as `sfx/green/1..5.mp3`. They are not CC0 (see `sfx/CREDITS.txt`).
- Block `GREEN SOUNDS` in hoops.js: `grLoad` (match start, from `cwTick`), `grPlay` (random, never the same twice in a row), `grOn`, `grStop`. Played from `releaseGather` for the local player only, in every mode.
- While it plays: crowd master gain goes to 0 (`cwTick`), clapping and synth cheers are skipped, the commentator is cut. `cmSay` queues results until the clip ends and drops small talk (priority under 1.6). Ball, rim, net and whistle sounds stay.

## 2026-12-23 — Rim Rush online: ball and moves smooth again (owner: "người và banh giật giật, banh bay ra bay vô")
- Measured with a 2-client harness (two SlamZone instances in iframes + in-memory fake RTDB with in-order jittery delivery, render stubbed): ball on the non-host jumped back and forth at the end of every flight (analytic `fly` path drawn live, then the buffered stream ~120 ms behind), remote move animations skipped (act progress set raw from each packet), and stamps used `performance.now()` mid-frame (alternating speed).
- `fNow()` = frame clock `last`; used for `pt` stamps, `snapAt`, `netAct`.
- `ballClient`: non-host draws the ball purely from the host stream `NET.bs` (snapAt, 50 Hz, includes flights, rim rattles, bounces). Owner history `NET.bs.ob` sampled on the same delayed timeline; a ball in my own hands is drawn at once (`g.o===me.sid`). `NET.flight` ignored when the stream is there. `bs.tp=1.5`: snapAt does not interpolate across a teleport (rack reset etc.).
- Duel (/gs in `duelInit`) feeds the same buffer + owner history; `NET.bs` resets when the shooter (`g.dn`) changes.
- Remote moves: `p.ab` history of [time, act code, progress]; `netAct(p)` in moveStep plays the move on the delayed timeline, progress never goes backwards.
- Teleports (`teleport`, `lineUp`) mark `p.tpT/tpX/tpZ`; onS ignores that player's old-spot packets for up to 1.5 s. Players get `p.tp=2`.
- Jitter buffer in hoops.js tuned to `late>o.jit?.15:.015` and `jit*1.6+10` (city.js/lastzone.js unchanged).

## 2026-12-23: Nexus is for everyone, not one school (owner changed strategy)
- All visible school/study wording replaced (vi + en, page text and `NexusI18n` dictionary): home, CourtDraft, Loopy, CommsHub, SonicDeck, placeholders, sign-in, welcome screens, terms (updated 23/12/2026). New text must never assume the reader is a student. The welcome send-off no longer mentions teachers.
- Home stat "Bài thi lưu trữ" became "Bài nhạc" (`NexusSongCount` = catalogue + shared songs).
- Six Nexus Originals were retitled; mp3 file names and keys are unchanged.
- Altas: IB tutor wording, the MYP/DP/IGCSE picker and the school lines in the prompts are gone; it still solves problems. loopyfx `score7` is now "Khi nào bạn giàu?" (id kept).
- Shop: cash removed. "Mua" goes straight to a bank order (`placeOrder('bank')`); an unpaid order for the same item is reused. While `NEXUS_BANK.acc` is empty the buyer sees "Đã gửi yêu cầu mua" with the order code and the admin messages them. Old cash orders still show in the admin list.
- Kept on purpose: the high school building in Solaria's city, the hidden old Vault markup, unused dictionary entries.

## Rim Rush: fewer, smaller touch buttons with drag moves (23 Dec 2026, `?v=20261223tb2`)
- Owner: the 22 Dec buttons covered the phone screen. Now 5 buttons on the right (2-3 without the ball) and the joystick; each button holds several moves: tap, or press and drag up / left / down / right. This replaces the ring layout, `TIC` icons stay.
- hoops.js: `TB_DEF` (shot, pass, lay, drib, skill), `TB_DK` (18 contest dunks in 4 buttons), fields `a:{t,u,l,d,r}`; `tbDraw` (button plus drag bubbles `.p`), `tbLay`, `tbTick` (changes `a` by situation: steal / jump / call without the ball, hides what cannot be used), pointer code at the end of the touch block.
- Match map: Layup (up dunk, left up-under), Cross (up spin, left behind the back, down step-back), Pass, without the ball Steal (up jump) or Call (up jump). Shoot has no drag, because a held shot must survive a sliding thumb.
- A drag acts once it passes 20 px. Holding over 0.5 s (event time, so slow frames do not count) without dragging only shows the moves. Sprint = joystick pushed past its edge (the run button is gone).

## 2026-12-23: The 7-Vault is now "Altas" and opens straight into the chat (`vault-ai.js?v=20261223al1`)
- Owner asked to drop the name "The 7-Vault". Sidebar, home button and card, page title, feedback list, terms, Altas's own prompt and the Solaria billboard now say Altas. Internal ids keep "vault" (`#vault`, `data-nav="vault"`, file names, storage keys).
- Logo: `.altas-ic` in index.html (colour ball plus the `i-spark` AI spark).
- vault-ai.js: the intro page `home()` and the "Quay lại" button are gone; boot calls `open()`. `onShow()` scrolls and focuses when `#vault` is shown (the chat is built while hidden). A `NexusData` 'user' listener redraws when sign-in changes `aiReady()`. After sign-out the synced chats are removed first, then a new chat opens.

## 2026-12-23: CourtDraft is now the #courtdraft public channel in CommsHub (`vault-ai.js?v=20261223cd1`)
- Owner asked to drop the CourtDraft area and put it in CommsHub's public channels with its basketball logo. Sidebar link, home card, `courtdraft` view and feedback option are gone; texts say "5 khu vực".
- index.html: `CH` has `{id:'courtdraft',ball:1}`; `chLabel(c)` draws the `i-trophy` ball and "#courtdraft"; messages live in `channels/courtdraft` (existing Firestore rule covers it).
- The channel has two tabs, `#cdTabs` (`cdTab` 'chat' / 'match', `cdSync()` called at the end of `renderChat`). The match list and form (`#matches`, `#newMatch`, same ids and data) moved into `#cdPane`.
- Old `#courtdraft` links still work: `route()` opens the channel and changes the address to `#commshub`.

## 2026-12-23: App-style interface on phones and iPads (`touch.css` + `touch.js`, `?v=20261223t2`)
- Owner asked for a TikTok / Facebook / Instagram style interface on every touch screen; computers keep the old layout. A script in `<head>` puts `touch` on `<html>` when the main pointer is coarse (or iPadOS). All CSS is under `html.touch`; touch.js returns at once without it.
- Bottom tabs (`TABS`): Home, Loopy, Game, Music, Chat, Me. Top bar changes per area (`sync()`): menu, title, "+" (`create()` sheet), search (`search()`), Altas. `<html>` also gets `v-<view>`.
- New view `#me` (`#meRoot`, `me()`), touch only; on a computer `#me` shows home. Home gets `.th` (shortcuts, ask Altas, game cards); the hero and area cards are hidden and the `.stats` node moves into `.th`.
- `open(name,close)` / `back()`: every layer (menu, sheet, search, player, conversation) adds a history entry, so the phone's Back closes it. Use `go(hash,then)` to leave a layer.
- Music: list first, full-screen player (`np-open`), small player `.mini` above the tabs (`song()` mirrors `#npTitle` and `#playBtn`). Under 1000 px only.
- Chat under 700 px: list, then conversation (`chat-open`). index.html calls `window.nexusTouch.chatOpen/chatClose` from `openRoom`, `leaveRoom` and the `#courtdraft` route; `NexusHub.leaveRoom` stops a closed room from being marked read.
- `#ltTabs` is moved into the top bar on touch. `kb` class hides the tabs while typing.
- After changing touch.css or touch.js: copy both to `dev/` and bump their `?v=` in both index files.

## 2026-12-23: Phone interface, owner feedback (`touch.css` / `touch.js` `?v=20261223t3`)
- Conversation was wider than the iPhone screen: `.chat` had no `minmax(0,1fr)` column and the wide "delete conversation" button pushed it out. On touch that button (`#chLeave`) is hidden; `.ch-more` ("...") opens a sheet that asks twice.
- What's New is one button (`.wn-b`, `news()`) that opens `#wnList` under it. Computers still see the full list.
- Tab names are the area names: Nexus, Loopy, TheArena, SonicDeck, CommsHub, Tôi. Text size scales with the screen width.
- The round shortcuts and the "ask Altas" box are gone; `hello()` is one slim greeting with a line that changes daily (`SAY`).
- The menu button and side menu are gone on touch; everything in it is on the Me page.
- Later the same day (`?v=20261223t4`): the Altas button in the top bar shows its small name beside the logo (`.t-al`).

## 2026-12-23: Blurry, stretched picture on phones (city.js `?v=20261223ph2`, lastzone.js and hoops.js `ph1`)
- Cause 1: phones often report the new view size after the `resize` event when turned, so the canvas stayed at the old shape and was stretched. `fitView()` (called in `frame`) compares the view size every frame and calls `resize()`.
- Cause 2: phones drew at pixel ratio 1 (1.5 in Rim Rush). `PHONE` (= mobile and short screen side < 600) now uses min(2, DPR) plus antialias; `adapt` steps down to 1.5, then 1.25 if still very slow, on phones. Tablets and computers keep their old settings.
- Solaria and Last Zone HUD on phones: class `ph` on `.nc` / `.lz`, with one CSS block per orientation. Tablets do not get it. Rim Rush buttons unchanged.

## New Nexus logo (23 Dec 2026)
- Owner's pick: tilted cartoon lime N with dark outline on a purple sunburst, small violet dot (#ad8dff) at the top right. The "nexus" wordmark (`.wm`) is unchanged.
- Source: `icons/nexus.svg`. PNGs `icons/nexus-192/512/256`, `nexus-maskable-512` (N at 75% for the safe area), `nexus-touch-180` (full bleed, iOS rounds it). The old file names (icon-192, icon-512, maskable-512, apple-touch-icon, logo-256) hold the same new art for cached pages and installed apps.
- index.html: `.logo-ic` and `.onb-logo` are now `<img>` of nexus.svg (no more inline svg, so the admin gold and Christmas red recolours of the icon are gone; the santa hat stays). Favicon, `#appSplash`, pwa.js and the manifest use the new files with `?v=20261223logo`; change that `?v=` when the art changes.
- Drafts: project files `nexus-logo-game/` (final in `chot-cham-nho/`).

## 2026-12-23: People panel on phones and iPads (`?v=20261223t5`)
- Owner: the friends list was hard to read. On touch `renderPeople` uses `pplTouch(list)` in index.html: one 62 px line per person, grouped into friend requests, friends and everyone else; my own row is left out. Each tab shows only its own control: tap a row to message, tick a row for a group, or add / accept.
- Removing a friend moved from "×" to the "..." sheet in touch.js (`data-pmore`), which asks twice and calls `NexusHub.unfriend`. The search box no longer opens the keyboard by itself on touch.
- Computers still use the old rows.

## Loopy studio on phones (23/12/2026, `touch.css?v=20261223t6`)
- `#ltStudio` gets class `cam` / `edit` / `rec` from `stMode()`; `data-row` (`stRail()`) picks the game or colour filter row. Touch layout is at the end of `touch.css`; PC keeps the two-column panel.
- The camera `<video>` is never hidden: `#stCv` covers it only after the first real frame (`cvon`). `camShot()` = filter samples, `recShot()` = cover; recordings no longer go through `probe()` when the canvas was recorded.
- Safari cannot filter on canvas (`CVF` false): the look is CSS, and the chosen filter is saved with the post.
- Closing while recording throws the take away. `touch.js` makes the studio a layer, so Back closes it.

## Desky: 10 small 2D games (23 Dec 2026, `desky.js?v=20261223a`)
- Owner asked for one more game in TheArena, "Desky" (written like "desktop"), holding 10 light 2D time-killers. Names and art are our own (no Flappy Bird / Chrome dino copies).
- `desky.js` = canvas 2D only, no three.js. `window.Desky.create({root,onExit,onSave})`; launcher in index.html is `window.NexusDesky` (`#dk`, `[data-desky]`, `#dkRec`). Cover art: `drawArtHD` key `desky`. Phone home card and search: `GM` / `PLACES` in touch.js. Snow is hidden while `#dk` is open (xmas.js).
- `GAMES` entries (`id`): bee, dino, race, marble (hex-grid shooter), drop (merge bubbles 2..2048, own circle physics `step`), snake, brick, tower, num (4x4 merge), space. Each has `icon(c)` (200x200) and `make(E)` returning `{update,draw,down,move,up,swipe,key,anim?,dbg?}`.
- Engine `E`: logical size 400 x 560-820 (`wide` games use 720x400 in landscape), `layer`/`sprite` pre-render to offscreen canvases (that is what keeps it smooth), `add`/`set` score, `puff`, `float`, `over`. Time steps are at most 1/60 s; pixel ratio is capped at 2.
- Phone Back goes game, Desky menu, TheArena (`push`/`popstate`, state `{dk:n}`). Leaving the tab pauses.
- Save: localStorage `desky-save` `{best,plays,mute}`, on this device only. To sync it with the account, add `desky` to `XKEYS`/`XMAX`/`XMERGE` and to `/saves/{uid}` in firestore.rules (the owner must publish the rules).
- Test hooks: `NexusDesky.game._dbg` (`openGame(id)`, `start()`, `tick(dt)`, `paint()`, `E`, `G.dbg`).

## TheArena: 2 games per row on phones (24 Dec 2026)
- touch.css, after the `[data-view=arena] .feature .btn` rule: grid `minmax(150px,1fr)` with gap 12px, smaller chip/h2/text/button, `.sol-wm2` 110px, `.sol-slogan` 12px, description `align-self:start` so the 2-line clamp is not stretched by the grid row. touch.css `?v=20261224a`.
- Follow-up: cards made a bit bigger (page side padding 10px, gap 10px, h2 21px, text 14px, button 46px). touch.css `?v=20261224b`.

## Solaria: Lunara Tunnel + The Séraphine resort island (24 Dec 2026, `city.js?v=20261224isl1`)
- Owner asked for a Thủ Thiêm style tunnel you really drive through, from Novaterra under the sea to a resort island. Names: Hầm / Đảo **Lam Nguyệt** (Lunara), resort **The Séraphine** (6 stars).
- `TUN` = tunnel (path `pts`, `tnY` depth, `tnQ(x,z)` lookup, 962 m, 4 lanes, lowest road -14.3). `TUN.on` = the player is inside: `heightAt`, `resolve` (`tnRes`), `camUpdate` (`tnCam`) then use the tunnel, not the sea above. Traffic and other players inside are hidden while you are outside (`tnHid`). Mouths: (1732,-470) off the riverside boulevard, (1420,370) on the island. (`TN` was already the tennis object.)
- Holes so nothing cuts through the tube: `tnHole` (land meshes), `RS.holes` in the water shader, a `discard` in `hillMat` (its ring passes there at y -2).
- `RS` = island, centre (1420,600), ground grid `RS.G`/`rsH`, `rsBuild` (after `metroBuild`), `rsTick` per frame, `RS.near` group only under 760 m. Materials go through `rsMat`: fog is capped (`RS.fogU`) so the island shows from both cities. Colliders with `pw` keep NPCs and cars out of pools.
- Stay: `save.rs` `{k:'v'|'h',t,i,f,no,left}`; 30 villas `RS.villas`, prices `RS.V` ($25k/40k/65k for 2/3/4 bedrooms), tower rooms `RS.T` ($7k/15k/28k/60k). `rsBook`, `rsVillaDoor`, `rsEnter`, `rsLobbyLift`; shops `rsdesk`, `rstour`; rooms `rslobby`, `rsv2-4`, `rsr1-4`. Lift and corridor are the Skyship ones with `HTL.rs=true` (`hS()` = the active stay).
- Fun: `rsSlideGo(i)`/`rsSlide` (4 slides along curves, best speed in `save.rsBest`), `rsSwim` (pools, lazy river current), `rsRideGo('car'|'drop'|'ship')`, trampolines, bars, restaurant, spa: all in `RS.spots` and `rsOption`.
- Map `NVMB.z1` is now 900 (island drawn by `rsMap`); GPS goes through the tunnel (`rsRoute`). Tests: `_dbg.rs`.

## Solaria: no more white glare indoors (24 Dec 2026, `city.js?v=20261224lux1`)
- Owner: rooms, the tunnel and lit places burned to plain white on all four graphics levels. Causes: night exposure (1.3) and the low night glow threshold also applied indoors, the outdoor sky photo lit the rooms, and 3 lamps overlapped on white floors.
- `LUX` = `{ex: outdoor exposure, in: 0..1 indoors, env: dim indoor reflection, hold: the sky while indoors}`. `interiorLights` sets exposure .92 in closed rooms, `envIn(e)` swaps `scene.environment` (malls: none; `envIn()` puts the sky back), `lampK(R)` weakens a room's lamps when floor or walls would get too much light (cap .62 for `R.bright`, .72 others, .9 on phones). So a new room can use any `R.lights`.
- Tunnel: `LUX.in=TUN.k`, weaker lamps. `portTick` draws the outside with the outdoor exposure and sky.
- Final pass (`PP`): glow depends on `LUX.in`, is weaker on already bright pixels, and a soft shoulder rolls off highlights. Night exposure outdoors is 1.18.
- Test: put `P` in each of `ROOMS` at 4:10 and 12:00 and count pixels over 240; it was up to 17%, now under 0.5%.

## 2026-12-24 — Rim Rush online: write backlog fix (owner: worse than ever, players teleport, ball hangs in the air)
- Cause (reproduced in the 2-client harness once the fake RTDB got an uplink byte limit, write acks and random 0.3–0.9 s link stalls): the host made two `.set()` writes per tick at 50 Hz with no limit, so on a real link the queue grew; the other screen got old data in bursts (freeze → teleport) and the ball, drawn only from the stream since 23/12, froze in the air when updates stopped. Non-host saw 79 player teleports in 40 s; now about 10.
- netTick: one `update()` on `lz/m/{mid}` per tick (`s/{sid}` + `gs` for the host), at most 3 unacknowledged (`NET.pend`, reset after 1.5 s). Slow links send fewer but fresh updates.
- `netSend` stamps every event with `pt` (frame clock); `fly` keeps it (`NET.flight.pt`).
- ballClient: if the stream is >30 ms late, draw the known flight on the stream timeline (`fl.pt+bs.off`), else keep the ball moving under gravity from its last two samples; after a gap the ball glides to the new spot (k 16/s) instead of jumping.
- moveStep (net players): if the buffered spot is >0.6 m away, glide (k 12/s) instead of teleporting.
- Harness lives only in /tmp (fakedb.js, run.js REAL=1); rebuild from this note if needed.

## Desky: leaderboards and skins (24 Dec 2026, `desky.js` + new `desky-art.js`, both `?v=20261224a`)
- Every Desky game has a Leaderboard button (top 10). Bee, dino, race, snake, space also have a Skin button with two tabs (character / map, 10 each); tower has 10 stacks only. Marble, drop, brick and num have no skins (owner's choice). All skins are free.
- `desky-art.js` (`window.DeskyArt`) must load before `desky.js`: drawing helpers, `BEES`, `DINOS`, `WD` worlds (`BMAP`, `DMAP`, `PIPE`), `CARS`, `ROADS`, `SNAKES`, `FIELDS`, `STACKS`, `SHIPS`, `SKY`, and `SKINS[game].a/.b` with 120x120 previews. Skins never change hit boxes. In a game the picks are `E.skin.a` and `E.skin.b`; saved in `desky-save.skin`.
- Leaderboard: Firestore `dklb/{uid}` `{name,at,<game id>:best}`, rules in `firestore.rules` (the owner must publish them in the Firebase console; until then the board says it could not load). `lbNote` counts only rounds that end while a real account is signed in, never guests; `lbPush` sends in a transaction and keeps unsent scores in `save.lb` / `save.sent`. Older bests made before this release are not posted, because nobody knows which account made them.
- Rules were tested with the Firestore emulator (member yes; guest, other account, banned, too-high or non-number scores no).

## Desky: gems, prices and daily missions (24 Dec 2026, `desky.js?v=20261224b`)
- Gems ("ngọc") exist only in Desky and cannot be bought with money. `reward()`: 1 per 10 s of active play (max 60; 15 s without touching the game stops the clock), up to 60 for the score (`GOOD` = a good score = 15), +25 for beating a record (+10 for the first score). Paid out in `keep()`, also when a round is left early.
- `PRICE.a` (skins, 0-1500) and `PRICE.b` (maps, 0-1200), by position in the list; item 0 is free. `owns`, `buy`, `purchase`; `skinOf` falls back to item 0 when the pick is not owned. Games without skins stay without them (owner's choice, same day).
- 11th tile = Missions (`missions(day)`, `missionsView`, `claim`): visit gift plus 4 that change daily, chosen from the date, never the same two days in a row. Progress in `save.day`.
- Account sync: Firestore `dksave/{uid}` `{d,w,at}` (own rules block, must be published by the owner). `mergeSave(a,b,base)` counts what each side earned or spent. If it is refused, everything stays on the device and Rim Rush / Solaria saves are untouched. `account()` keeps a separate save per account on one device (`desky-save:<uid>`).

## Rim Rush: bigger, higher touch controls on iPad only (24 Dec 2026, `?v=20261224tab1`)
- Owner: on iPad the stick and buttons were too small and too close to the bottom; iPhone and laptop are fine, do not change them.
- hoops.js: `tbTab()` = short side of the view 600 px or more. Then `tbS()` is 1.5 to 1.8 (phones .88 to 1.15) and `tbLay` lifts everything by `--up` (15% of the height, 90 to 170 px) and in by `--sd` (12 px). Sprint starts at 80% of the bigger stick. Tune the iPad there.
- iPad fix (24 Dec): auto-fill left empty tracks so cards filled half the iPad. touch.css now has `@media (min-width:700px)` 2 columns and `(min-width:1000px)` 4 columns with bigger text; phones (<700px) unchanged. touch.css `?v=20261224i`.

## Google search (24 Dec 2026)
- The app is one address with `#` views, so Google sees only one page. New small real pages: `/solaria/`, `/rim-rush/`, `/last-zone/`, `/desky/`, all generated by `tools/seo_pages.py` (edit `PAGES`, run it; it also writes `sitemap.xml`). Share pictures 1200x630 in `seo/`. `robots.txt` points to the sitemap.
- index.html and dev/index.html heads: longer `<title>`, description, canonical to the root (also on dev, so dev is not listed as a copy), `og:` tags, WebSite JSON-LD (site name Nexus). The home title is also in `titles.home` in `route()` and in the dictionary `D`: change all of them together.
- Home has a `.gamelinks` row linking to the four pages (Google needs real links).
- Google Search Console: verified with the root file `googlea8024af386d65834.html`. Never delete or change it, or the site loses verification.

## Phones: games fill the screen and play sideways by themselves (24 Dec 2026, `gamefit.js?v=20261224a`, hoops `?v=20261224fit1`)
- Owner: Rim Rush had dark strips left and right on iPhone, the scoreboard was too big, and Rim Rush, Solaria and Last Zone should turn sideways on opening and back upright on leaving. Desky stays upright, iPad and computers are untouched.
- New `gamefit.js` (phones only, short side under 600 px) watches the `hidden` attribute of `#city`, `#lz`, `#sz`; the launchers and games were not changed for it.
- Strips = notch safe areas: `viewport-fit=cover` is set only while one of these games is open. `--gf` keeps buttons off the notch (same on both sides, so the crosshair stays centred); full-screen layers are listed there and stretch back out. A new full-screen layer inside a game HUD must be added to that list.
- Android: full screen + `screen.orientation.lock('landscape')`. iPhone has no lock, so while the phone is upright the game layer gets a CSS turn (`gf-rot`); it goes away when the browser itself turns. While turned: pointer positions and `getBoundingClientRect` inside the game are converted, vw/vh are swapped and width/orientation media rules are re-evaluated (all undone afterwards). Boxes added to `body` (shop, gifts) stay upright.
- Rim Rush phones: hud class `ph` = smaller scoreboard, smaller announcement text.

## Rim Rush: the dunk button plays 5 random dunks (24 Dec 2026, hoops `?v=20261224dk5`)
- Owner: in matches the dunk button only had one basic dunk. Now it picks one of 5 at random, never the same twice in a row: off the backboard, 360, between the legs, windmill, tomahawk. `GDK` (style: shortest flight in seconds), `gdPick(p)`, set in `startDrive`. Only for the human player; bots keep the basic dunk. Make and block chances are unchanged (`contestCue` waits for the longer flight). Take-off from 2.9 m so the move happens in the air. The contest is unchanged.
- `ballFollow` now wraps `ballFollow0`: in match dunks the ball glides from the dribble into the hands and between the hands and the leg pass. In matches the backboard toss starts after the crouch.
- Online: during `dnk` the pose packet also carries `d` (style) and `du` (duration); `onS` checks them, `netAct` plays them, so both screens show the same dunk. Old clients just see the basic dunk.
- `pose` drops the windmill arm's extra full turn once the dunk ends (also for remote players).
- Checked with single-player frames of all 5 and a 2-client harness with an in-memory database (host and guest).
- Follow-up (24 Dec 2026, `?v=20261224jbn1`): online check. Host fouling a guest worked; a guest fouling the host (or another guest) almost never counted, because the host saw the guest ~0.3 m behind where the guest landed, so the 1.05 m contact check turned it into a whiff. Guest `jb` now carries its own x,z; `jbNet` passes that distance (minus .25 m) to `jbHit(o,h,out,dn)`. Tested with 2 and 4 game copies sharing an in-memory Realtime Database (1v1 both directions, 2v2 guest fouls guest): foul, free throws, camera and score match on every screen.
- Follow-up (24 Dec 2026, `?v=20261224ft4`): owner said free throws were too easy. Only in phase `ft`: meter 30% faster (`FTSPD` 1.3, green spot varies), green = three-point window `(.03+sh3/1800)/gather*.6` (~.044, was .075); non-green chance `(.1+sh3/215)*(.25+.85q)`; bots `.1+sh3/215` clamped .25–.62 (sim: 16/40). In-game shots near the line unchanged.

## Admin orders list, and bought items survive an older save (24 Dec 2026, city and lastzone `?v=20261224shop1`)
- Admin card is now "Đơn hàng" (`.ord-card`, `#adOrders`, `adRender`): two buttons (`data-ord-tab` new/old, `adTab`) and every order (up to 2000) as customer, pack + game, price, order code, time, status. The customer name (`data-ord-who`) opens CommsHub with that account's profile card (`NexusHub.card`). OK / Cancel stay on waiting orders and still need two taps. The payment method is no longer shown, except on old cash orders.
- Packs go to the account id (`uid`) stored in the order, never to a name.
- Fixed: diamonds / dollars could vanish when the buyer had the game open on two devices. One device took them, the other saved its older copy over it (Last Zone and Solaria keep the newest save). Now the save carries `shopGot` (total bought so far that is inside this save) and `buyClaim(game,got)` pays the difference between `entitlements` and `shopGot`, so an older save gets the missing part again and nobody gets it twice. Saves without `shopGot` fall back to `paidclaim`. Rim Rush merges saves, so it did not need it. After a claim the save is uploaded at once.
- Tested with the real Firebase SDK against the Firestore/Auth emulators with the repo's rules: approve while the buyer is offline, claim on another device, same display name, double approval, and both devices open (old code lost 500 diamonds, new code keeps them) with the real Last Zone, Rim Rush and Solaria.

## Customer page "Đơn hàng của bạn" and Nexus Admin chat (24 Dec 2026, touch.js `?v=20261224ord1`)
- New view `#orders` (`#myOrders`, `myRender`): the customer's own orders with the same row as the admin list (`ordRow(o,adm)`), "how do orders work", and a Nexus Admin card (`data-ord-chat`, `chatAdmin`) that opens a private CommsHub chat. Entry: `#sideOrders` in the side menu, and a row on the phone's Me page.
- Not for the admin account: the entry is hidden, `#orders` goes to `#admin`, the admin cannot buy, and the admin's own old test orders are left out of the admin list.
- Shop page: "Mua thế nào?" keeps only the text, no order rows.
- Which account is the admin: `config/support {uid}`, written once by the admin's browser the first time it opens the site after this release (`NexusData.support`). Only the uid, never the email. Until then the chat button says the admin cannot be reached yet. If the admin account ever changes, delete that document in the Firebase console. In chats the other side shows as "Nexus Admin" (`roomTitle`).

## Customers cancel their own waiting order (24 Dec 2026)
- `#orders`: small "Huỷ đơn" button (`data-ord-cancel`, two taps) on orders with st 'new' only. `NexusData.cancelOrder(id,by)` is a transaction and writes `st:'cancel'`, `cby` ('user' or 'admin') and `cat`. Labels: admin sees "Khách đã huỷ" / "Admin đã huỷ", the customer sees "Bạn đã huỷ" / "Admin đã huỷ". Older cancelled orders have no `cby` and count as admin (only the admin could cancel then).
- `grantOrder` refuses a cancelled order.
- `firestore.rules` changed (`/orders/{id}` update): OWNER MUST PUBLISH. Until then the button says to message the Nexus Admin and nothing changes. Tested on the emulator with old and new rules.
- "Cửa hàng" in step 1 of the how-to links to `#pro`.

## Rim Rush: every player has their own F, Kobe's K is a real fadeaway, Secret player's meter (25 Dec 2026, hoops `?v=20261225ab1`)
- Secret player: hold F = `startMeteor` sets act `gather` with `met:1` (same white meter, class `.sz-meter.met`), tiny green `METW=.02` (half width) that ignores distance and defenders, bar fills in `METD=1` s. `releaseMeteor`: green = the old Fire Meteor (act `meteor`, 10 points), anything else = `shoot` with `mm` (always misses). Cooldown 60 s from the press, no limit per match. On touch the skill button gets `hold:1` for this player only.
- Kobe: K = `startFade` (act `kfd`, 1.9 s: half-turn step, stop, full spin, fade back), all match, only within `KFMAX` 5.6 m. Can miss (about 85-90% open, `kf` branch in `doRel`). A make calls fx `kfd` = film (`UAU.k='f'`, own camera, `UAU.x` = extra seconds). His F is unchanged and has no glow, as the owner asked. Other players: K is still up-and-under.
- No two players share a skill now: Shaq `quake` (sure dunk + nearby opponents fall, `quakeFx`), Wembanyama `alien` (block reach +1 m, x2, `jbOdds` +.3, longer arms), Morant `lift` (high dunk, sure, posterizes within 2.8 m), Giannis `stride` (as before), Bramah `show` (`SHOWD` dunks, 3 points), Jordan `fly` (as before), Luka `step` (`stepOn`: longer step-back, wide green, unblockable). Upgraded: LeBron `tank` runs people over (`tankHit`), Kyrie chains moves, LaMelo shoots better in 1v1.
- `buffSet` starts a skill; the `ab` event now goes to everyone so all screens show the glow (`auraTick`, colours `AURC`). Remote players' skills now expire on the host (before, they never did). `rel` carries `kf` and `mm`.

## Solaria: Leaderboard Plaza on Lunara Island (25 Dec 2026, city `?v=20261225ld1`)
- Owner: a new place on the resort island called "leaderboard" with a big LED screen, live online ranking of Solaria only: top 20 by total time played and top 20 by money.
- `LDB` (settings, state), logic block `LEADERBOARD PLAZA` before `rsBuild`, build block `Leaderboard Plaza` inside `rsBuild`. Plaza at island offset u -88, v -112 (left of the turning circle), screen 22 x 12.4 m, one canvas (`ldPaint`) redrawn only when its text changes. E = `ldOpen` shows the same canvas full screen (E / tap closes). Map point in `NVX.pois`, spot kind `lead`.
- Data: Firestore `sollb/{uid}` `{name,t,m,at}`; t = seconds played in every mode, m = `save.money` of the free/online save (Story money is not used). Real accounts only, no guests. `ldTick` (in `frame`) counts only while not paused and stops after 5 minutes without input. Unsent seconds wait in localStorage `nexus-city2-lbt`; `ldPush` sends about once a minute (25 s near the plaza, at least 21 s apart). `ldListen` runs only within 150 m of the plaza.
- Time played was never recorded before this release, so everyone starts from 0. A first write can carry at most 6 hours.
- `firestore.rules` has a new `/sollb/{uid}` block: OWNER MUST PUBLISH. Until then the screen says it is not connected. The rules let t grow no faster than real time. Tested on the emulator.
- Tests: `_dbg.ld`. After teleporting P, let the camera settle before a screenshot: the sky dome follows the camera, and a lagging dome shows as a big black hole.

## Settings page, light look, time used (25 Dec 2026, `settings.js?v=20261225set1`, touch.js and xmas.js same `?v=`)
- Owner: remove Altas and Invite friends from the phone's Me tiles, add Settings there and on computers, with a light/dark background, "time used" for the whole of Nexus, and a few useful extras. Altas stays in the phone's top bar; sharing stays on the computer's side menu.
- New `settings.js` fills two views: `#settings` (`#setRoot`, `settings()`) and `#time` (`#timeRoot`, `time()`). Entries: side menu, Me tile, phone search. Settings: time used, break reminder (off/30/60 min, `rest()`), background (light/dark/auto), text size (CSS zoom), language, Christmas snow and lights (`no-snow` class, site only, games keep theirs), account, install, check for updates, feedback, terms.
- Light look = class `light` on `<html>` (set early in the head of index.html, then `look()`). It overrides the colour variables on `body`. Everything in `ISLE` (games, video players, calls, welcome screens, shop box) keeps the dark variables. New full-screen dark layers must be added to `ISLE`; new site CSS should use the variables, not fixed white text.
- Time used: `tick()` every 5 s counts only while the page is visible and there was input in the last 5 minutes (or music, a video or a call is running), into `area()`. localStorage `nexus-time:<uid|guest>`; guest time moves to the account at sign-in; `nexus-time-at` stops two tabs counting double. Nothing was recorded before this release, so everyone starts at 0.
- Account sync: Firestore `usage/{uid}/d/{device}` `{d,at}`, each browser writes only its own document (`push`, every 5 min and when hidden), `pull` adds up the others. `firestore.rules` has the new block: OWNER MUST PUBLISH. Until then each device shows only its own time and says so. Rules tested on the emulator. The privacy text mentions it.

## Introduction page, language button and English on Google (25 Dec 2026)
- Owner: Google must show English for the home page and every game page; a Tiếng Việt / English button on each; a scrolling introduction page only on the very first visit to the main address, with Sign in and Sign up at the top.
- `#intro` in index.html (own style and script, just before `.app`). Text is English in the file so Google reads English; `data-vi` holds the Vietnamese and `draw()` swaps it. The head script adds class `intro` to `<html>` when there is no `nexus-onb-v1`, no `#view` in the address, and no `nexus-intro` yet (sessionStorage `nexus-intro`='1' keeps it on a reload until a button is pressed). `?welcome=1` skips it.
- Buttons `data-intro="in|up|terms"` call `NexusIntro`, which hands over to the welcome screens (`begin(k)`). Sign up = Get started, terms, account, profile. Sign in = account, then terms (`next()`), and an account that already has a name and avatar skips the profile step.
- Default language: new visitors get `nexus-lang`='en'; people from before (has `nexus-onb-v1` or `nexus-terms`) keep 'vi'. Do not change the default back to Vietnamese: Google renders the page as a new visitor.
- Titles and descriptions in the head are English; `titles.home` stays Vietnamese and is translated by `D`. Keep the English title in the head equal to the one in `D`.
- Game pages: `tools/seo_pages.py` now has (English, Vietnamese) pairs. Pictures `seo/desky-en.jpg`, `seo/last-zone-2.jpg`, `seo/app-*.jpg` are real screenshots.
- `html.intro` also holds back the Christmas card (xmas.js) and the install banner (pwa.js).
- Follow-up (`?v=20261225ab2`, owner: the F meter looked bigger than the 3-point one, wants it harder): `.sz-meter.met` has the normal meter size, red fill, green line drawn on top. `METW=.016`, `METD=.8` s (about 26 ms to hit; a three is about 95 ms). `releaseMeteor` adds the time since the last frame, so slow screens can still hit it.

## More pictures for Google Images (25 Dec 2026)
- Owner: Google Images showed too few Nexus pictures. `tools/seo_pages.py`: `SHOTS` (gallery per page, English and Vietnamese caption, file `seo/nexus-<name>.jpg`), `PHONE`, `pics(p)`; new pages `/altas/`, `/sonicdeck/`, `/commshub/` (`app=1`, `go` = where the button leads). `sitemap.xml` now lists every picture (`image:image`). Needs Pillow for the sizes.
- Links to the new pages: `.gamelinks` on the home page and the footer of `#intro`.
- Real screenshots only, taken as a guest with no players' data. Rim Rush shots were taken with the names on the jerseys switched off, so no real person's name is in the pictures. No Loopy page yet: it would need videos whose owners agree to be shown.

## Account page spilled out of its card (25 Dec 2026)
- Owner's iPad: name box, avatars and Sign out ran past the right edge. Cause: the nine avatar buttons in `.acct-grid` could not shrink below emoji + padding (394 px in a 354 px column), which widened the whole card's grid. Computers had it too; phones (6 per row) mostly did not.
- Fix in index.html CSS: `minmax(0,1fr)` columns on `.signin`, `.si-box`, `.acct`, `.acct-grid`, and no padding on the avatar buttons. `.signin .logo` is `justify-self:center`, so the Christmas hat sits on the logo again.

## New admin account, Nexus logo avatar (26 Dec 2026)
- The admin moved to the new Nexus email in `NEXUS_ADMIN_EMAILS` (firebase-config.js, `?v=20261226adm1`) and `isAdmin()` (firestore.rules). The old account is an ordinary customer. OWNER MUST PUBLISH the rules (`bao-mat/6-…` in the project files); until then the server still treats the old account as admin and refuses the new one. The contact address in the Terms (vi and en) changed too.
- `config/support` now follows the admin: `supSet` (index.html) replaces the uid when the signed-in admin is a different account, one try per account and visit.
- Avatar `a91` (`NEXUS_ADMIN_AV`, `NEXUS_ADMIN_BG`, `icons/nexus-av-192.png`): the Nexus logo, first in the avatar picker for the admin only. `setProfile` and the `/profiles` rule refuse it for everyone else.
- Checked with the fake Firebase (both accounts) and the rules emulator.

## Admin label in the people list (26 Dec 2026)
- Owner: in the CommsHub people list (Direct message, Create group chat, Add friend) only The Nexus admin account says ADMIN. The rest is unchanged: Online now, Friends, Guest, and nothing for a signed-in account.
- `isAdm(uid)` (index.html, before `renderPeople`): own row uses `ND.admin`, everyone else is compared with `ND.support` (`config/support`). Used in `renderPeople` and `pplTouch` (`em.adm`). A name such as "Admin" never gives the label.
- The You / Guest labels no longer stretch across the row (`.ppl-nm>…{justify-self:start}`).

## Home page on computers now matches iPad and phone (26 Dec 2026, `?v=20261226home1`)
- Owner: make the computer home page the same as on iPad and phone (greeting, quick games, What's New as a button that opens, share).
- New `home.js` (loaded just before `touch.js`, on every device) holds what used to be the home part of touch.js: `hello()`, `SAY`, `GM`, `draw()`, `paint()`, `news()`. touch.js only calls `window.nexusHome.paint()`.
- Home rules in `touch.css` no longer have `html.touch`. Computer-only sizes are at the end under `html:not(.touch)`: 4 games in a row, 2 per row at 1240 px or less. The hero, "Khu vực" cards and section titles stay in index.html (stats are moved out of the hero) but are hidden everywhere.
- The computer sidebar is unchanged. After changing home.js: copy it to `dev/` and bump its `?v=` in both index files.
- Follow-up (26 Dec 2026, owner: "Friends" showed twice): the chip beside the ✕ is gone in `renderPeople`; the word stays under the name. An online friend reads "Online now · Friends" in the Direct message and Add friend tabs, because the chip was the only sign of friendship there.

## SonicDeck plays with the screen off (26 Dec 2026)
- Owner: music should go on when the phone's screen is off, like Spotify. Works for file songs (Nexus Originals, Community files, files on this device): `msSync`, `msPos` (index.html, after the `audio` listeners) set the Media Session, so the lock screen shows the song and play / pause / previous / next / seek.
- NOT for YouTube songs, on purpose: YouTube's developer policies (III.I, background players) forbid playing from a player that is not on screen, and forbid separating the audio. Do not add workarounds. `#pnote` says so on phones and iPads.
- `stepTo` / `stepPlay` pick the next song. On a touch device with the page hidden they pass over YouTube songs. Computers keep the old behaviour, because "hidden" there is mostly another tab.
- Checked in Chromium with a simulated hidden page, not on a real locked iPhone. Known iOS risk: WebKit bug 261858 (Nexus opened from the Home Screen icon may stop at the end of a song; Safari itself is fine).

## Ourbi: raise one pet together (26 Dec 2026, `?v=20261226ob1`)
- Owner: a new section, like CommsHub on the left (2 people or a group) and like Talking Tom on the right. An egg hatches as people talk, then the pet grows from age 0 to 100. It must not look or feel like streaks. SonicDeck stays as it is.
- Files: `ourbi.js` (`window.NexusOurbi`: lists, create flow, house, shop, wish, milestones, live lobby), `ourbi3d.js` (`window.Ourbi3D`: `makePet`, `room`, `egg`, `walk`, `Stage`), `ourbi-games.js` (`window.OurbiGames`: 5 small games in `LIST` / `make`, 2 online games in `live`), `ourbi.css`. The launcher near the end of index.html loads them only when `#ourbi` opens; version = `window.OURBI_V`. Copy all four to `dev/`.
- Data: no rules change. A pet chat is a group room `rooms/ob_<id>`; CommsHub skips ids that start with `ob_`. `last` = the pet's state packed by `enc` / `dec` (80 characters at most), always written through `mut()` (transaction). What people did today = create-only docs `messages/e<day>_<kind>_<uid>`. The live lobby is RTDB `lz/m/ob_<id>`.
- Growth: `award()` counts a task only when 2 or more different people did it that day (Vietnam time for all). `fold()` banks finished days into `pts`. `need(age)=20a+a²`. Points: hi 10, each small game 12, 5 minutes 25, online game 80, shared wish 100 (4 pieces, 2 per person at most). Skipping days never lowers the age.
- Looks change at 10 / 25 / 50 / 80 (`LOOKS`, `levelOf`). Milestones every 10 years are in the list in ourbi.js.
- Gotchas: the first animation frame can have a clock earlier than `Stage.start()`, so dt is clamped at 0 (the pet turned inside out before). `.ob-g` uses `overflow:clip` and the class `talk` (a global `.chat` rule exists).
- Checked with the Firebase emulators and this repo's rules, 2 or 3 pretend users, on computer, iPhone and iPad sizes. Not checked on the real database with real accounts, nor on a real phone.

## Ourbi: live to 200, the diary and the goodbye (27 Dec 2026, `?v=20261227ob2`)
- Owner: the game must last years, each year of age slower than the one before (5 to 8 days on average), and at 200 a sad story, then a new baby. They asked for a better idea than plain death.
- Growth: `need(a)=195a+5a²`, `TOP=200`. A good day is about 200 points (275 at most), so 1 good day per age at the start, 6 at age 100, 11 at the end; about 1,195 good days in all, 869 at the very fastest.
- Old pets keep their age: `v1` states hold points on the old curve; `grown()` counts days up to `D0` the old way, then `conv()`. New points are saved with `OFF` added so a page still open on the old version cannot wipe them. Do not remove `OFF`, `D0` or `conv`.
- State: `gen` = pets already said goodbye to, packed in the last field as `col+7*gen`. Every device's `seen` record is per generation (`seen`, `setSeen`).
- Story: `STORY` = 22 diary pages by age (button Nhật ký). Milestones 110 to 200 are in `MILE`: fireworks and lanterns (`walk().firework / lantern`), Star hill (`walk('hill')`), `sing()`, a sixth look (elder, age 150), two fur colours, two hats. `WEAR`: only add at the end.
- Goodbye at 200, never automatic: 2 people hold its hand on the same day (`e<day>_bye_<uid>`), then `goBye()` saves `messages/z_mem<gen>` (create only) and starts a new egg in one transaction. Coins, house, food and clothes stay. `genWatch()` / `begin()` play the scene once on every device (`playBye`, `Ourbi3D.farewell`), also for people who come back later. The bird that drops the next egg is the old pet, and the new pet has a star mark in its colour (`mark`).
- The new pet is "Bé thứ N" until the chat's owner names it (`names._pg` = generation the name belongs to).
- Checked with the emulators and pretend users only (computer and iPhone size).

## Ourbi milestones are a road the pet walks (27 Dec 2026, `?v=20261227ob3`)
- Owner: the Milestones screen should be a picture with a road, text at the stops, and the pet walking along it (they sent a picture of a hills map with an egg, shadows of animals, a big button and a progress bar). Drawn from scratch, nothing copied.
- New file `ourbi-map.js` (`window.OurbiMap.open`), loaded by `engine()`, opened by `mapOpen()` / closed by `mapClose()` in ourbi.js. Copy it to `dev/` too. The list of stops is still `MILE`; the map grows with it.
- One SVG as wide as the house: meadow (0 to 50), beach, clouds, sunset, night hills, Star hill at 200. `at(s)` gives a point on the road. Locked stops are dark shapes (`DARK` = other icon where the emoji is a full square), `LOOKS` = faint shapes of later looks.
- The pet starts where this device last saw it (`seen().ms`) and walks to today's age, with a sign at every new stop. Its picture comes from `Ourbi3D.portrait` (a small extra renderer that is thrown away). The 3D house is paused while the map is open.
- Gotcha: `.ob u` in ourbi.css is a global green dot, so `<u>` needs its own width and height.
- Follow-up (27 Dec 2026, `?v=20261227ob4`): your own chat bubbles in Ourbi had dark text on a dark bubble (CSS specificity, `.ob-ms .m.me span`). Owner confirmed: Ourbi chats and CommsHub chats stay fully separate, both ways. Keep it so.

## Home shows your small Ourbi pets (27 Dec 2026, `?v=20261227ob5`)
- Owner: remove the big Ourbi card on the home page (all devices) and put each of your pets there, small, with its name on top. A tap opens that pet's house.
- `pets()` in home.js fills `.ob-hp` (styles in ourbi.css). No pet yet: one small egg "Nuôi một bé" (phones have no other Ourbi button on the home page). An unhatched pet shows as an egg.
- `window.loadOurbi()` (index.html, Ourbi launcher) loads ourbi.js once for both pages. New in ourbi.js: `card(room)`, `pic(key)`, `draw(card)`, `visit(roomId)`.
- The pictures come from `Ourbi3D.portrait` and are kept in localStorage `nexus-ourbi-pics` (24 at most, by look, colour and clothes), so three.js is only loaded on the home page when a pet's look is new.

## Ourbi: the pet falls ill, and the hospital (27 Dec 2026, `?v=20261227ob6`)
- Owner: a day on which only ONE person of the group looked after the pet makes it ill the next day (green face, it says so). Then: Go out, hospital, pay coins, and cure it by hand. Only from age 10, because Go out unlocks at 10.
- `fold()` decides it when it banks finished days: `carers(evs,day).size===1`, age >= `SICK` (10), more than 1 member, days after `D0` only. A day with nobody at all does not make it ill. `fold()` now reads the finished days fresh from the server first.
- State: a 13th field `sk` = the day it fell ill (0 = healthy), shared by the group. It loses no age and cannot die. `ill()`, `tooIll()` (blocks mini games, playing together, singing, dancing, strolls), `sickWatch()` opens the card once per illness on each device.
- Way there: `goWalk('hosp')` = Candy Street with arrows to the hospital at x = `HX` (ourbi3d.js), `onDoor` starts `goClinic()`.
- New file `ourbi-clinic.js` (`OurbiClinic.make`), copy it to `dev/` too: hold the thermometer, tap on the heartbeat, catch 9 germs, pour medicine to the green line. A miss only means trying again. `heal()` takes `FEE` = 80 coins at the end, or whatever is left if the group has less, so nobody is stuck.
- The ill look is `makePet({sick:true})`: green fur, ice bag, thermometer, sweat, cough. The home page picture turns green too.
- Checked with the emulators and pretend users only (computer and iPhone size).

## Google page for Ourbi (27 Dec 2026)
- `/ourbi/`, made by `tools/seo_pages.py` like the other parts (`PAGES`, `SHOTS`, `PHONE`; new optional key `where` = text of "Where can I play?"). Linked from "About each part" on the home page and the footer of `#intro`. Also in `sitemap.xml`.
- Pictures `seo/ourbi.jpg`, `seo/nexus-ourbi-*.jpg`, `seo/app-ourbi.jpg` are drawn by the real game with a test pet, no players' data.

## SonicDeck removed (27 Dec 2026)
- Owner's request: the music area is gone everywhere (sidebar, phone tabs now 5, "+" sheet, search, home card and "Bài nhạc" number, intro page, About each part, terms, titles, Altas knowledge, Google pages, sitemap, pictures, Solaria billboard now OURBI). Do not mention it in new text. Older sections of this file about it are history only.
- Intro page: Ourbi took its place in "What is Nexus?" and "More than games".
- Old links: `#sonicdeck` opens Home (`route()`); `/sonicdeck/index.html` is a noindex page that sends people to `/`. Keep that file so old Google results do not hit a 404.
- Kept: `NexusSynth` + `NexusTracks` in index.html (Solaria car radio), `music/buzzer-beater.mp3` and `rimrush-giang-sinh.mp3` (Rim Rush). The other files in `music/` are no longer used by the site.
- Kept data: Firestore `songs` and `stats/tracks`, uploaded files, their rules. Nothing was deleted. `num()` in settings.js counts old minutes of a removed area under Home.
- `seo/nexus-altas-ai-assistant.jpg` and `nexus-commshub-chat.jpg` retaken with the new sidebar. Old test pictures in the root and `tools/test_sd.py` deleted.

## Ourbi tab on phones and iPads (27 Dec 2026)
- `TABS` in touch.js has 6 again: Nexus, Loopy, TheArena, Ourbi, CommsHub, Me. Ourbi is no longer a `sub` page, so it has no back arrow and lights its own tab.
- Owner asked to delete the songs people had uploaded. Checked the live Firestore the same day: the `songs` collection is already empty, so nothing was deleted. `stats/tracks` (old play counters) remains; the rules let nobody delete it from the site. Cloudinary cannot be checked from here.

## Altas and questions about Nexus itself (27 Dec 2026, vault-ai `?v=20261227nx1`)
- Bug: "Nexus dc tạo từ khi nào" was sent to the web search, which found other products called Nexus and answered 2023.
- `NEXUS_RE`, `NOT_OURS` (Google Nexus, Lexus...), `NX_MORE` (short follow-ups like "ai tạo ra vậy"), `aboutNexus(text,prev)`: when true, `lookup()` never searches the web or Wikipedia, and `kbNote()` adds the Nexus entry of `KB`.
- That entry now has the start date and tells Altas to say it does not know instead of guessing. Keep it up to date when areas change: it is all Altas knows about Nexus.
- Start date used: 24 Nov 2026, the first commit and creation date of this repo. The earlier draft at v0-thenexus.vercel.app shows no date; only the owner knows it.

## Basketball matches: no phone number, the host accepts players (27 Dec 2026)
- Owner's request: no phone numbers anywhere (legal risk), no Gym/Outdoor choice, a full name and a court address are required, and another way to avoid scams. The live `matches` collection was empty that day, so no old phone number was stored.
- Form: `#mName #mTime #mFull #mAddr #mArea`. `hasPhone()` refuses a phone number typed into a box. One error line `#mErr`.
- Data: `matches/{id}` is public `{name,time,area,n,hostUid,hostName,A,B,uids,createdAt}`. Full name + address are in `matches/{id}/priv/info` `{full,addr}`, readable only by the host, accepted players (`uids`) and the admin. Requests: `matches/{id}/req/{uid}` `{name,team,st:'wait'|'no',at}`.
- NexusData: `createMatch(m,priv)`, `askTeam`, `unaskTeam`, `acceptReq`, `denyReq`, `dropPlayer` (leave or host removes), `shuffleMatch`, `deleteMatch` (also deletes priv and req). `mxSync()` keeps the listeners, results in `state.mx[id]={priv,reqs,my}`, events `matchx`, `matchreq`.
- Card: `privHTML`, `reqHTML`, `teamHTML`; "Nhắn chủ trận" and "Báo cáo" (chat with the Nexus Admin, text already typed) use `cdChat()`.
- `firestore.rules` changed (`/matches/{id}` and its `priv`, `req`): OWNER MUST PUBLISH. Until then posting and asking to join answer "Mục trận đấu đang được cập nhật". The new rules also refuse matches that carry a phone or a public address.
- Privacy text (vi + en) says who sees the name and address.
- Checked with the Firestore/Auth emulators: rules, and three pretend users through post, ask, accept, decline, leave, message, cancel.

## First-time tutorial in Rim Rush, Last Zone and Solaria (27 Dec 2026, `?v=20261227tut1`)
- Owner's request: the first time anyone opens each game, a tutorial runs that cannot be skipped; every control is practised; everybody does it once, old players too; never again afterwards. The old Solaria Tutorial button and its skip are gone.
- `tutorial.js` = shared guide `window.NexusTut` `{V,make,done,ready}`: card, ring and finger on the button to press, keycaps on computers. Step fields: `t,d,m,k,tg,ok,tick,put,info,hold,sw,cp`. Progress is kept per player in `nexus-tut-step:<sz|lz|city>:<uid>`, so leaving midway resumes.
- Done = `tutv` in each game's save (`slamzone-save`, `lastzone-save`, `nexus-city2-save`), synced with the account. Raise `V` to make everybody do it again.
- hoops.js: `tutSteps`, `tutSkills`, `startTut`, `tutHit`. lastzone.js: `TUT`, `tutSteps`, `startTut`, `tutStep`. city.js: `tut`, `tutSteps`, `tutStart`, `tutFrame`, `tutIs` (blocks other actions), `tutSave`/`tutBK` (lent guns and parachute are never saved).
- index.html city launcher: `begin(mode)` runs the tutorial in the free city first, then `tutDone()` opens the mode that was picked.
- New control in a game = add a step for it. Also new: Last Zone map has a Close button and gun boxes can be tapped on touch; Solaria's map buttons are now at the top of the side list.
- Phones and iPads (`?v=20261227dim1`): `.ntut-dim` in tutorial.js darkens everything except the button to press (hole with a huge box-shadow, moved by `place()`). A finger held longer than 0.35 s lightens it (`lite`) so the game stays visible while driving or aiming. No dimming on the "look around" steps, and never on computers.

## Table 13 / Bàn Số 13: new horror game in The Arena, the WHOLE story, LIVE for everyone since 28 Dec 2026 (`?v=20261228t13e`, index.html and dev/ are the same)
- Owner's request: first-person horror for 1 to 4 people that replaced Last Zone. Two modes: Sợ Xỉu / Dead Scared and Cười Xỉu / Dead Funny. No microphone. No gore.
- `table13.js` (`window.Table13.create`), launcher `NexusTable13`, overlay `#t13`, save `t13-save` (this device only). Files in `/t13/` (people, props, pictures, sounds, all free to use: `t13/CREDITS.txt`), made by `tools/t13/people.py`, `props.mjs`, `surfaces.py`.
- Story steps in `STEP`: phone, look, serve, eat, faint, drag, cab, ho (locked room), end. `go(step)`, `at(t,fn)`, `ready()`; the host sends `go` when everybody is ready.
- Owner's rule: the invitation, the dragging and the drive are FILMS (nobody plays the chef, no chat screen). `film(1/0)` = black bars, Skip button, no controls; `view3(from,to,lens,tilt)` = camera. The invitation plays in the alley `buildHem`.
- Rooms: `buildQuan`, `buildCab`, `buildHo`, `buildHem` into `W3`. `World.build` works out the light once per vertex at load; only one lamp per room has a moving shadow. A material name ending in `~` gets no moving shadow. `advance()` is one frame; `frame()` lowers the picture size on slow machines.
- Locked room rules: `hostHo` (chef states in `G.c.s`: away, near, peek, open, walk, lean, out, grab), `botHo` (Khoa calm, My careful, Tú reckless), `hoMe`, `watchAll`, `caught`, `jump`. 3 shared lives.
- Online: Realtime Database `lz/m/t13_<code>` (pl, meta, s, h, e) with the rules that are already published. Open rooms are listed under `lz/q/<sid>` without the field `t`, so Last Zone's queue does not count them. If the host leaves, the next person runs the chef (`gone`).
- Test: `NexusTable13.game._dbg` (`P,G,step,go,send,advance,x('any inner name')`).
- Story steps after the locked room (`nextOf`): `end` (door opens) → `lo` (slaughterhouse) → `xe` (film, out of the gate) → `duong` (night road, his truck) → `don` (police, questions `ASK`) → `ket` (last film, "to be continued", result box).
- `lo`: world `buildLo`, tables `RM` rooms, `DR` doors (lock p = power, k = key), `HIDE` cupboards, `SPOT` search places, `OIL`. Shared state `G.L` (made in `loInit` from the seed, so every device has the same hiding places and code `G.code`). Everything a player does is `send({k:'lo',a,i})` → `loEv`. Order: phones, 3 fuses, power, key in the cold room, his room, code = people in 4 of the 12 photos (`boardDraw`), crank, chain jams at 50 % (oil), out.
- The chef there: `hostLo` (states count, pat, look, inv, sear, go, lean, chase, grab), eyes `seesHim`, ears `heard`, long walks `W3.lo.path` go door to door. Friends: `botLo`; they are never caught and find at most one fuse. Numbers for difficulty are in `sp`, `seesHim`, `idle` and `calm`.
- `duong`: `buildDuong`, `hostRoad` (wait, warn, car, foot, grab), `TRIG` = where the truck comes, `covered` = hidden behind a bush. `don`: `buildDon`, officer `COP` = new person `t13/p-cop.*` (tools/t13/people.py). 0 lives: funny starts the same step again, scared goes back to `ho`.
- Two surprises (owner's choice; the friends are always true friends): (1) middle: there are TWO chefs, twins. Opening his room (`G.L.dr[9]`) starts the film `STEP.doi`, then `lo` goes on (`G.back`, `G.L.tw=1`). State of the second one is `G.c2` (sent online like `G.c`), body `CHEF2`; `chefs()`, `closest(p)`, `other(c)`, `twin(fn)` (runs drawing code for the second body), `brain(c,dt)` = one chef's thinking, `seeChef` = his looks. Only one hunts at a time, and both are softer after the film (`g.tw` factors in `brain`). (2) end: the officer is their brother. `family()` takes the picture once with the real models, `famShow(clean,sec)` shows it (scratched in his room, clean at the station), film `STEP.ket`.
- iPad and other tablets: class `pad` on `.t13` (touch screen whose short side is 600 or more) = bigger joystick and buttons; phones keep `ph`.

## Last Zone removed, Table 13 takes its place (28 Dec 2026, `?v=20261228nolz`)
- Owner's request: the battle royale game is gone everywhere (`lastzone.js`, arena card, home and phone lists, search, intro page, About each part, shop, terms, titles, Christmas cards, tutorial, Altas knowledge, Google pages, sitemap, pictures, README, old `tools/lz*`). Do not mention it in new text. Older sections of this file about it are history only.
- Table 13 / Bàn Số 13 has its own Google page `/table-13/` (`tools/seo_pages.py`; new optional key `name_vi` = Vietnamese name of a part). Pictures `seo/table-13.jpg`, `seo/nexus-table-13-*.jpg` are taken from the real game, no story spoilers.
- `/last-zone/index.html` is a noindex page that sends people to `/`. Keep it so old Google results do not hit a 404.
- Shop: the pack and diamonds of the removed game are no longer sold. Nexus Infinity = Rim Rush + Solaria, still 500,000 VND (59,000 cheaper than one by one). Old orders for it still show as "Đồ của game đã gỡ" and can only be cancelled, not activated.
- Kept on purpose: `lastzone`, `lz_*` names in `firestore.rules` and `tools/pay-worker.js`. `saves/{uid}` documents still hold a `lastzone` field, and the rule `hasOnly([...])` would refuse every save of those accounts if the name was taken out. No rules to publish. The Realtime Database tree `lz/` is shared by Rim Rush, Table 13, calls and online presence: never delete it.
- Kept data: players' old saves and purchases on the server.
- Deleted `tools/build_artifact.py` and `tools/test_sync.py` (built on the old game); use `tools/test_sync2.js`.

## Nexus Infinity 499,000 VND (28 Dec 2026, hoops `?v=20261228p499`)
- Price in `ITEMS.all` (index.html), hoops.js shop, `firestore.rules` `priceOf`, `tools/pay-worker.js`. 60,000 cheaper than one by one.
- The published rules may still demand 500,000: `placeOrder` tries 499,000 first and, if refused, stores the order with `OLD_ALL` (500000). Customers and the admin always see 499,000 (`priceOk`). Once the owner publishes the new rules this fallback is no longer needed.

## New cover pictures for Rim Rush, Solaria and Desky (28 Dec 2026)
- Owner's request: the other three covers should look as good as the Table 13 one. `covers/rim-rush.webp`, `covers/solaria.webp`, `covers/desky.webp` (1520x856) are rendered in Blender (Cycles). The arena and the skyline of Novaterra are exported from the real games; the people are the bodies of `models/people.bin`, the car is `models/concept.glb` (credit in `models/CREDITS.txt`), the Desky toys were modelled for the picture.
- `drawArtHD` in index.html loads all four covers from files (`pic` map). The old canvas drawings of `city`, `hoops`, `desky` are gone. Home cards (`data-c`) copy the same picture.
- Google and link previews: `seo/rim-rush.jpg`, `seo/solaria.jpg`, `seo/desky.jpg` are new (`seo/desky-en.jpg` is the same picture, kept for old links). They are used with `?v=2` so caches fetch the new one: raise it when a picture changes (`tools/seo_pages.py` and the intro in index.html).
- README on GitHub shows the four covers. No title is written on the pictures, because the cards already put the name on top.
- Table 13, the second chef (`?v=20261228t13f`): the owner asked for a bloody, scarier look for him only; the white chef stays as he was. New person `t13/p-chef2.*` (`tools/t13/people.py <assets> chef2`; blood is painted in 3D by `posmap`, `noise3`, `bleed`, `blood`). In the game: `person('chef2')` = apron on the hips and a cleaver, pictures drawn by `gore('apron'|'blade')`; how he moves: `butcher(run,look)`, `twitch()`. They are brothers, no longer twins.

## Ourbi room designs (28 Dec 2026, `?v=20261228rm1`)
- Owner: every room needs more, very pretty designs, 5 or 6 from cheap to dear. New file `ourbi-rooms.js` (`OurbiRooms.TH`, 6 designs x 5 rooms): Treehouse 300, Candy house 600, Lantern town 1000, Under the sea 1600, Spaceship 2400, Royal palace 3600. The 4 older ones stay (in `room()` of ourbi3d.js). Copy the new file to `dev/` too.
- `RD` = names, prices, ages, by design number; `DES` = order in the shop. Only add designs at the end, the number is stored in `house[]`.
- Bought designs are messages `z_rm_<room>_<design>` (create only, text `🔨 name #k`, k = old upgrade level that room already had). `ownR(room,design)`, `kept(room)`. The 80 characters of `last` had no space left for this.
- Any design in any order. "Sửa phòng" opens a picture list, a tap tries it on in the 3D house (`A.prev`, `tryRoom`, `tryBar`), `useRoom` buys or switches. `showing(room)` = what is on screen.
- Shop pictures `/ourbi-rooms/<room>-<0..9>.jpg` (400x267) are stills of the real scenes without the pet. Redo them when a design changes.
- Fixed: a sleeping pet's head went through the headboard (`sleepPose`).
- Checked with the emulators and pretend users only (computer and iPhone size).

- Table 13, the middle surprise is now played, not a film (`?v=20261228t13g`; owner's request: no cut away from the game). `STEP.doi` and `G.back` are gone. In `lo`: goal "look at the picture on his desk" → event `fm` starts the clock `G.L.sc` (sent online); under 20 = whistling comes closer, everybody shares cupboard `SCH` (11); 20 to `SCEND` = `scene(dt)` seen through the slits by each player, `sceneLamp`, `hostSc` counts and then sets `G.L.tw=1` and both chefs in the corridor. `SC()` = scene is running (nobody can be caught, no leaving the cupboard). `hint(dt)` = the second one crosses the far end of the corridor once after the power is back. The key pad waits until the scene has been seen.

## Nexus logo on the Nexus Admin contact card (28 Dec 2026)
- `#orders`, `.ord-adm .crown` is now `<img src="/icons/nexus.svg">` instead of the ♛ crown.

## One download button (28 Dec 2026, `?v=20261228dl3`)
- Owner: one download icon, always in the bar, only in that one place on every device, no pop-ups. The install banner (`.pwa-ban`, `maybeBanner`) and every "Cài app" button (home hero, home card, menu, Me page, Settings) are gone. Do not add them back.
- Phones and iPads: `.t-dl` in the top bar (`tr` in touch.js) on every page. Altas has its own bar, so `.vai-dl` (vault-ai.js) stands in its right corner. Hidden only where the bar is hidden (open conversation, games). Computers: `.dl-b` in `.side-top`, next to the logo; in the top bar when the window is 860 px or narrower.
- It also shows in the installed app (no more `.pwa-standalone`). A click opens the same guide (`NexusPWA.open`): iPhone and iPad, Android, computer.
- `beforeinstallprompt` is still caught so the browser shows no banner of its own.
- Same day (`touch.js?v=20261228bar1`), owner: the "+" button and its Create sheet (`create()`) are gone from the top bar; order from the left is download, search, Altas at the right edge. Loopy keeps its "+" because it is the way to post a video on touch screens.

## Skyship Hotel, see-through from behind fixed (29 Dec 2026, `city.js?v=20261229ht1`)
- `htBuild`: the podium had no back face, so from behind you looked through the hall. Added a glass back wall at `z1` (`pg.quad`, normal -z) with white columns and beams.
- `prism` (the flared east leg, below y 64) had no inner west face, which left a see-through slit next to the dark core. Added that face. Colliders unchanged.

## Solaria: cars leave the ground, real suspension per car (29 Dec 2026, `city.js?v=20261229fly1`)
- Owner: cars must not be glued to the ground; off a cliff or a crest they hang in the air on their own momentum (not steerable like a plane), land, and the springs bounce. Cheap cars jolt, good cars ride like a flying carpet.
- `carPose(c)` = ground pose [y, pitch, roll] (used by `syncCar`). `carAir(c,dt)` runs after `carStep` for the player's car, police and knocked parked cars: state `c.fl`, height `c.air` (m above the ground; `c.y` is still only the road level). Gravity `CG_AIR` 11.5. `carStep`: no engine, brakes, steering or grip while `c.air>.14`. City and road traffic (`trafficAI`, `nvAI`) stays on the ground.
- `RIDE` / `rideQ` 0..1 per car type sets spring, damper, travel and body isolation in `susStep`; `sp.ld` = extra travel after a landing. New car type = add it to `RIDE`. `roughAmp`/`roughH`: small bumps off the paved roads (.05 m, off-road park .085 m).
- Mountain guard rails (`rl:1` colliders) still stop cars on the ground; a car more than .8 m up passes over them. Multiplayer: field `ca` = height in the air.
- Tests: `_dbg.fly`.

## Solaria: road up to Novaterra Peak rebuilt (29 Dec 2026, `city.js?v=20261229rd1`)
- Owner's screenshot: grass over the asphalt, a broken corner and a height step where the avenue met the mountain spiral. Cause: the avenue followed the raised mountain foot (about y 12) while the spiral starts at y 4, and the two met at about 95°.
- `eastC` / `EASTR` (road `east`): swings north, then bends (R 42) into the spiral along its own direction, stays at y 3 and eases into the 10 % climb, width tapers 16 to 13 (`w1`). `OFFR` (road `off`, to the mud park) now forks off that bend.
- `eastLots`, `offLots`, `oldNear`: the old road lines, used only for the building lots. All 276 buildings stay in place because the seeded random order does not change. Keep them if the roads change again.
- All Novaterra roads: asphalt has 5 height points across (`BK5`), lines take their height from it (`yOn`), the drawn ground sinks .35 m under roads (driving height unchanged), kerbs and edge lines stop where they cross another road (`over`).
- `nat`: the foot of the mountain no longer dips below the plain (it made false ponds on the map).

## Solaria: Nexus High School, five floors you can walk into (29 Dec 2026, `city.js?v=20261229sch1`)
- Owner: every school door opened the shared flat room; wanted a huge 5-floor school with every facility. All 10 doors in the school block now have room `'school'` (door loop, `SP.schoolB`). The building outside grew from 3 to 5 floors; the loop still uses the old height, so every other door in the city is unchanged.
- `SCH` + `schBuild()`: 120 x 68 m per floor, 6 m floors, room at x 18600, built on the first visit (about 0.6 s behind the fade) into its own group `SCH.g` (shell + one group per floor, `schTick` shows only the needed floors). Room list = `U` (`[floor, band, x0, x1, type, name, colour, opts]`, bands B / F / W / E), furniture = `T_[type]` drawn in the room frame `mk(F)`.
- Walking: `schGround` (in `HGROUND.school`) sets `HLV` to the floor 0..4 or `'r0'..'r3'` on the stairs. `SCHL` is the default `hl` that `addCol` gives colliders while the school is being built. Lifts: `SHOPS.schlift` / `schLift(k)`. Pool: `SCH.POOL` on floor 2. The basketball hall uses the normal hoops with `inside:'school'` (`bbNearHoop` now also checks the height).
- Lessons: `SCH_QZ` (9 subjects, 5 questions each), `schQuiz(sub)`, $20 per right answer, paid once per question per session.
- `textTex` now squeezes text that is wider than its sign, so signs are no longer cut off at both ends (school name board).
- Tests: `_dbg.sch`.

## Solaria: real telescopes, airport no longer cut up from the Skyship (29 Dec 2026, `city.js?v=20261229scp1`)
- Owner: the telescopes on the Skyship's bow must really show the airport and the city; without them the airport looked cut into pieces.
- Cut pieces, two causes: (1) the SkyPark rail and deck edge were axis-aligned steps at the pointed bow, so loose rail bars hung in front of the view. Now `dg` / `tr` quads follow the hull line. (2) runway, apron, grass and markings lie 2-9 cm apart and fought in depth from far away. `lay(m,k)` in `napBuild` gives each ground layer a polygonOffset (grass 1, apron 2, asphalt 3, lines 4). A new ground layer there must use it too, or the grass hides it.
- `lensTick()` (called by `camUpdate`) sets near / far / fov: normal .2 / 2800 / 60, on the SkyPark 1 / 9000, telescope 20 / 14000. `FARSEA` = big sea plane to the horizon, only visible from up there. Fog on the SkyPark is pushed out (`wildUpdate`).
- `SCP`, `scopeOpen(x,y,z,yaw,hide,ok)`, `scopeCam`, `scopeKey`, `scopeOff`, targets `SCPT` (keys 1-5). Mouse / WASD / drag to look, wheel / + - / pinch to zoom, E to stop. `hide` is the building you stand on. Also works at the telescopes on the observation floors of both sky towers (`twrOption`).
- City traffic and people still only exist near the player, so far streets look empty through the telescope.
- Tests: `_dbg.scp`.

## Table 13: nicer picture and the ghost of group 7 (t13i, 29/12/2026)
- Picture: `lit` writes the view distance into alpha (`DZ`, 1 = 40 m) when `XF` (half-float targets). `fixBlend(scene)` keeps see-through things from touching alpha: every new transparent material must be in the scene before `goWorld`. `extra(cam)` runs `mX` (half size: soft corner shadows + wet floor reflections, only `XON` = iPad/desktop, first thing switched off when slow) and `mV` (light in dusty air from `W.key`, `W.torch`; all tiers, 7/11/16 steps). Per world: `World` option `air`, `fogk`, `wet`.
- Look: `stainTex(k)`, `wordTex`, `stain`, `words` = old blood and words; mesh names `s...`, shown only in Dead Scared by `scareSet`. Hanging bundles, ropes, hooks, darker brick (`brickd`).
- Ghost (`MA`, `t13/p-ma.*` from `people.py <assets> ma`, body `maMake`): only Dead Scared, only on the screen of the one who sees her, never takes a life, never while a chef is near. `ghLo` kinds `end` (corridor), `back` (behind you), `slit` (cupboard), `face` (phone dies; max 2); `ghHo` locked room corner; `ghRoad` lightning on the road. `stepData.gh/gw/gk/gl`, `G.gn/gf`.
- New sounds: scream boom whisp0 whisp1 cry knock moan scrat (all CC0, see t13/CREDITS.txt).

## Table 13: Lily (Linh) of group 7 (t13j, 29/12/2026)
- Story: she held the roll door so her three friends got out. She only scares people (Dead Scared) or does silly things (Dead Funny); she never takes a life.
- Phones: `PHS` = 9 hiding places, `G.L.pi` picks one from the seed and moves on every `loInit`. `phLo(dt)` = glowing bag, 3D buzz, the phone in the hand. Bots fetch it after 62 s. Goal hint names the room after 75 s.
- Video: first pick-up per game (`G.vseen`) plays `t13/linh-<scared|funny>.mp4/.webm` as a `VideoTexture` on `handPhone()`; `vidStart/vidStop`, sounds and lines by `VT`; play goes on meanwhile. `vidPrime` starts it once inside a real touch. Safe fallback: seeks by hand when autoplay is refused.
- Dead Scared: after the first scare `memoStart()` shows her message (voice m1); wall words key `e`. Dead Funny: `ghFun(dt)` kinds sign, dance, tight (cupboard), hat, slip, mimic; wall words key `fn`, shown only there by `scareSet`.
- New step `linh` between `lo` and `xe`: she drops the door in front of the chef, smiles, waves, `puff()`.
- `LINH` = `t13/p-linh.bin` with My's textures. Voices `t13/v/<vi|en>-<key>.mp3` (`VOK`, `vo(key)`), only the current language loads.

## Table 13: smarter friends, Lily's story film, harder scares (t13k, 29/12/2026)
- Friends (solo): `botLo/botJob` split up, search every spot, fix the power, open his room, enter the code, fetch oil, crank, lure the chef off (`G.lure`). With an idle player they finish the slaughterhouse in about 8 minutes. The picture (`fm`) waits for the human within 5 m.
- Film: 51 s (`VLEN`), timeline `VT`: group 7 eats, faints, locked up, runs, three get out, the door falls, the chef gets Lily (knife up, then black: keep it non-graphic), she wakes as a ghost, groups 8 to 12, then she whispers. All explanation lives here: `memoStart`, kind `sign` and `lnSign` are gone.
- `pauseLo(dt)` replaces the whole step while the phone is up (`d.vw>0||d.vd>=0`): nobody moves. Skip after 4 s only with one human. `subLow` moves the lines under the phone.
- Dead Scared `ghLo`: kinds end, rush, back, drop (upside down), slit, face, plus `d.pop` while searching. Every kind ends in `shriek()` + `maFace(t)`; gap 9 to 20 s; `hush(T)` = silence first. Still local, never a life, never while a chef is near.
- Dead Funny `ghFun`: new kinds peek, gym, moon, ride, boo, horse; gap 4 to 10 s; `G.gl` = last kinds, not repeated.

## Table 13: the upper floor and two missions (t13l, 29/12/2026)
- Everything stays one flat x/z plan: upstairs is the same plane moved `U=40` m east. The staircase exists twice (rooms `s0`, `s1`); `stairWarp` moves a walker between the copies on the landing, `floorFix` for bots/chefs, `gy(x,z)` = floor height, `w.path` crosses by itself, `w.fp` = path grid per floor. `twoFloors(w)` puts lower meshes on layer 1 and upper on layer 2; `upLook` draws one floor at a time, so the second floor does not add to the frame.
- Rooms `lau`, `bed`, `cam`, `los`, `ban` in `buildUp(w,o)`. Doors: 13 = stairs (opens with power), 22/23 = banquet (opens with the code).
- Order: phones, fuses, power, **alarm** (`G.L.al` 3 switch bits, `cw` = who sits at the cameras; a switch works only with a watcher), key, his room, picture, code, **banquet** (`mi` found, `pd` placed, `G.gs` = groups of the 4 things, clues in `guestBook`), crank `hk`, fall `fa` (`faLo`, `FALL`), oil, crank, door.
- Events `cw cx lv pl fa` in `upEv`; goals `upGoal`; camera view `camLo/camView`; bots `botUp`. If the host leaves during the fall the next host ends it (`G.fQ`).
- Chef can nap in bed (`slp`), Lily has upstairs scares (apron, stair rail). Voices `k7 k8`.
- Measured with friends on autopilot and no deaths: slaughterhouse about 14 min; the whole story about 25 min.

## Table 13: calmer scares, Lily's six jokes, no floor collapse (t13m, 30/12/2026)
- Owner's rules: Dead Scared keeps every kind of scare, one about every minute (`maGone(rnd(50,70))`; small noises `d.amb` 45 to 70 s; `G.hoT`, `G.rg` space the ones in the locked room and on the road).
- The collapse after the banquet is gone (`faLo`, event `fa`). `pd===15` sets `hk` and `fa`; everybody walks down the stairs.
- Dead Funny `ghFun`: only the owner's six jokes: `fart` (corridor), `tight` (a cupboard interior `W.cub` far away at `CUB`, `EARP` keeps the ears in the real one), `vat` (own camera `q.fn` in `d.jump`, at most every 95 s and never near a chef), `eyes` (chef state `'blind'` in `brain`, host only, `G.L.ey` max 2 per run, everybody sees it), `dress` (once, changing room; ALWAYS fully clothed: pajamas and curlers `lnPj`), `thung` (box). `lnGone` cleans everything up. Do not bring the old antics back.
- Voices `q1..q8` in `t13/v/`.

## Table 13: Lily's new voice (t13n, 30/12/2026)
- The owner found the Supertonic voice unreal. New set in `t13/v2/{vi,en}-<key>.mp3` (keys in `VOK`): Vietnamese VieNeu-TTS v3 Turbo, preset "Thục Đoan" (southern, `pip install vieneu`, CPU, about real time); English Chatterbox (`chatterbox-tts`, needs `setuptools<81`) with a pitched Kokoro `af_heart` clip as reference, exaggeration .45 to 1. Several takes per line, best one by speech recognition, DNSMOS and pitch range. Level: mean about -17 dB.
- New keys `n7`, `n7f` (last line of the film is its own file). No more pitch change (`r`) on her lines. English lines use contractions. Keep subtitles and recordings the same text.
- `t13/v/` is the old set, no longer used by new pages.

## Table 13: scares as often as before (t13o, 30/12/2026)
- The owner tried one scare a minute (t13m) and asked for the old pace back. All timing of t13m is undone: `maGone(rnd(9,20))` after a scare, first one after 7 to 9 s, `d.amb` 8 to 17 s (locked room 9 to 17 s), no `G.hoT` / `G.rg`. This replaces the "one about every minute" rule of the t13m section. Lily's six jokes, no floor collapse and the new voice stay.

## Table 13: random scares, brighter Dead Scared (t13p2, 30/12/2026)
- The owner wants nobody to be able to guess the next scare, in both modes. `lnGap()` gives the wait after every scare or joke: bursts (`G.bu`, 1.5 to 6 s apart), normal (12 to 42 s) or long (60 to 125 s, never two in a row, `G.lg`). About 14 in 7 minutes, between 8 and 22. First one after 4 to 30 s. The cupboard joke keeps a long wait that was already running. Replaces the timing of t13m and t13o; `d.amb` stays at the t13o values.
- Dead Scared is about a quarter brighter (`kA`, `kB`, phone light, `FX.ex`); Dead Funny light is unchanged.

## Table 13: brighter Dead Funny (t13q, 30/12/2026)
- Dead Funny is about a fifth brighter overall and its darkest parts about half brighter (`kA` 3.5 in `lookLo`, 2.9 in `goWorld`, `kB`, phone light, `FX.ex` 1.74). Dead Scared stays at the t13p2 values; only the back door scene (`STEP.linh`) got the same small lift. Compared at all three picture tiers (phone low, iPad mid, computer high): no tier is darker than the others.

## Altas remembers the old Nexus projects (30 Dec 2026, vault-ai `?v=20261230old1`)
- Owner's request: Altas said Last Zone never existed. It must remember removed projects and say they are gone. This overrides "do not mention it in new text" for Altas's own knowledge only; the rest of the site still does not mention them.
- `PAST_RE` + `pastNexus(text,prev)` add a second Nexus entry of `KB` (old projects, dates from the git history). It is only sent when the question names one or asks about old projects. The main entry keeps a one-line list.
- When something is removed or renamed: move it to the `PAST_RE` entry with its dates, and add its name to `NEXUS_RE` so it is never searched on the web.
- Also corrected in the main entry: Nexus Legends was still listed as playable, Rim Rush was missing, Nexus City is now Solaria.

## Altas knows its own birthday (30 Dec 2026, vault-ai `?v=20261230born1`)
- Bug: "ý là bạn dc thành lập khi nào" got "no information, ask in #courtdraft". `SELF_RE` in `aboutNexus()` now catches questions about Altas's own age, birth and maker, plus "còn bạn?" right after a Nexus question.
- The main `KB` entry holds the opening dates of every area (Vietnam time, from the git history). Altas: AI from 20 Dec 2026 (tutor + Lumi, merged the same evening), The 7-Vault renamed Altas 23 Dec. New area or game = add its date there.
- When Altas does not know, it says so and no longer sends people to a CommsHub channel.
- `history()`: built-in knowledge is sent only with the newest question (`ctxOf`, `noKb`). Before, copies on old questions filled the 6000-character limit and Altas lost the earlier chat.

## Solaria: Galaxy Square · Quảng trường Ngân Hà (Novaterra, 30 Dec 2026, `city.js?v=20261230sq1`)
- Owner: a huge walking street like Nguyễn Huệ on an empty spot in Novaterra, trees, a long wide paved avenue to walk and take photos, and in the middle a very realistic big 3D billboard like the ones in China. Name chosen by Claude.
- Place: free strip between the coast road and the north road, x 1401..1467, z -1655 up to the ring road (`sqS(x)` = curved south edge), round plaza R 46 at (1434,-1482). `SQ` (constants, after `HTL`), `sqIn(x,z,m)`; random trees inside are filtered out, no building moved. The drawn ground sinks .4 m there, walking height stays 3.
- `sqBuild()` runs after `metroBuild()` (so the metro entrances stay where they are). Groups `SQ.g` (always) and `SQ.near` (trees, flowers; hidden beyond 560 m). Merged per material. Bollards along the ring road keep cars out.
- Billboard: `sqAdBuild` makes a separate scene `SQ.ad.sc`; `sqAdTick()` (in `frame`, before `PP.render`) draws it from the player's own camera into `SQ.ad.rt`, cropped with `setViewOffset` to the billboard; the screen shader projects each point with the same matrix `vp`. So it is a real window with depth from every side, and things in front of the white frame seem to come out. Not drawn when out of view, far or indoors.
- Films of `SQ_LEN` 15 s (first five; see the next section for the rest) (`show({g,k,r,kI,t(t)})`): whale, golden dragon, starship, supercar (`makeCar('p_aero')`), cube wall. The clock is `wNow()`, so everybody sees the same film. New film = another `show(...)`. People look up at the screen, so floors are never visible: tilt things towards the viewer.
- `sqTick` = fountains (`SQ.jets`), lights, strollers (`SQ.peds`). `sqOption` = E: photo spots, 4 kiosks, benches. Photo: `sqPhoto` → `sqPhotoCam` (3-2-1, 4 poses) → `sqSnap` (print with a save button). Map: `sqMap`.
- Tests: `_dbg.sq` (`SQ.clock=seconds` freezes the film). Tested headless (low, mid, phone size) and on /dev/ with an empty profile, not on the owner's computer (it was offline), so the frame rate there is not measured.

## Solaria: ads for Nexus and its games on the billboard (30 Dec 2026, `city.js?v=20261230sq2`)
- Five more films in `sqAdBuild` (block "the films about Nexus itself"): Rim Rush, Table 13, Desky, Solaria, Nexus web. The loop is now ten films (150 s), one art film then one of ours; the order is the last line of that block (`A.shows=[0,5,1,6,…]`).
- `show({g,c,mk,…})`: `c` = the film's colour (replaces `SQ_COL`), `mk()` = loads its pictures the first time (called 7 s before the film by `sqAdTick`). Helpers: `poster` (game cover as backdrop, `/covers/*.webp`, `/t13/cover.webp`), `title(g,name,y,z,w,opts,subtitle,suby)`, `vm` (merged vertex-colour mesh).
- A new game = copy one block, add it to the order line, and add a card in the Nexus web film (`cs`). A removed game must leave both places. No blood in the Table 13 film.

## Solaria: cable car from Nexus City up to Cloud Peak · Đỉnh Mây (30 Dec 2026, `city.js?v=20261230cb1`)
- Owner: a cable car station in the OLD Nexus City (not Novaterra), buy a ticket inside, two lines (up and down) between the city and a high mountain with its own station, realistic, with jolts.
- Place: block 7,0 (the north park, its trees are left out, the metro entrance stays) → straight north along x = 32 over the expressway → a new 177 m peak at (32,-1360) (`PL.cable` + a bump in `wildBuild`). Snow above about 100 m on all wild mountains (`SNW`, vertex colours above 1 to cancel the green grass texture).
- `CBL` (constants, state), `cblBuild()` runs after `metroBuild()`. One building made twice in local space (x right, z back), the top one turned 180°. Pylons `CBL.tw`, rope height table `CBL.Yt` / `cblY(b)` (b = metres from the bottom wheel).
- 30 cabins on one time table: `cblQ(t)` (slow round the wheel, speed up, cruise 9 m/s, slow down), `cblAt(i,o)`. InstancedMesh per material (`CBL.im`). In multiplayer `CBL.T` follows `wNow()` modulo one cabin gap, so cabins line up for everybody.
- Swing: `cblSwing` (pendulum fed by acceleration, pylons, gusts and weather), `cblJolt` (sound + bump for the rider: grip, tower, slow, dock).
- Player: `cblGround` (upstairs floor, steps and escalators), colliders `CBL.col` / `CBL.plinth` switch by level in `cblTick`, `cblOption` = E: buy (one way $40, return $70, `save.cbl` = rides left), step in, change view, step out, telescope. A ride counts when the cabin leaves the station. `cblCam` = both riding views, `cblFog` = clearer air up high. GPS to the peak leads to the bottom station.
- Also fixed: other players standing on a hill were drawn at twice the height (`mpTick`).
- Tests: `_dbg.cbl`. Tested headless (low, mid, phone size) and on /dev/ with an empty profile; not on the owner's computer, and multiplayer not with two real players.

## Table 13: friends no longer stand inside each other (31 Dec 2026, `table13.js?v=20261231t13r`)
- Bug: in the locked room every bot cutting the same person walked to the same point (`front(P[t],.62)`), so 2 or 3 bodies stood on top of the player and the screen showed the inside of a head.
- `cutSpot(b,t)`: alone = in front; with others or a human near = left, right, then front. The side is kept in `b.cs`.
- `inEye(p)` (used in `people()`): a standing friend within 0.36 m of the camera is not drawn while playing (`look`, `ho`, `lo`, `duong`), never in films or when caught.
- Tests: 6 headless locked-room runs, 3 full games to the ending, and the published /dev/ page. Not tested with real players online.

## Solaria: cable car tickets cost more (31 Dec 2026, `city.js?v=20261231cb2`)
- Owner: $70 one way, $120 return (was $40 / $70). Prices are `CBL.ONE` and `CBL.RET`; the desk signs and prompts read them.

## Big map: name and progress readable (31 Dec 2026, `city.js?v=20261231mh1`)
- Owner could not read "Nexus City / Explored / Diamonds / Nexus gems" over the snow on the map. `mapHead()` (called early in `drawBigMap`) now writes them in the empty dark strip right of the map; when the strip is narrow (Novaterra) the name sits on a dark plate at the top right, over the sea.
- Tested headless with the published dev file (Vietnamese and English, both cities), not on the owner's computer.
- Follow-up (`city.js?v=20261231mh2`): owner asked to remove the "Bấm vào một điểm trên bản đồ…" help paragraph from the map side panel (`.nc-side`).
- Follow-up (`city.js?v=20261231mh3`): owner disliked the empty black column. `MAPX1` now makes `mapBg` square, so the east side shows sea, the bridge up to an arrow at the edge, the piers (`PADS`) and the west shore of the resort island (`rsMap`), all drawn once in `mapCur`. `mapHead(g,MB,oy)` is a small dark card at the top right on both maps; the canvas background is sea blue.

## Foot of the Novaterra bridge (2026-12-31, city.js?v=20261231br1)
- Owner: cars sank into the asphalt at the Nexus end. Cause: the drawn deck was .3 m high from s 47, but `heightAt` stayed 0 until s 60, then jumped (cars were thrown up to 1.6 m).
- `brFoot(s)` is now the only height there (`brY` from s 39, deck mesh = `brY`+.07): 6 % ramp to 1.5 m, crest at s 63..66, long climb to 8 m at s 270. The mesh starts at s 32 under the ground ring.
- `brBob` (called in `carAir`): the body dips at the foot both ways and lifts on the crest.
- `brQ`: the arc counts only from angle 0 (there was a small bump at s 130 going down).
- Railings start at s 47 with end posts, have two separate faces and a cap (they flickered), and block from the beach side (`addCol` boxes on the straight part). Piers start at s 108.
- Tested headless with the published dev file: sedan at 7, 15, 28 and 60 m/s up, and 15, 28 and 60 down. Not on the owner's computer.

## Walk round the car to the driver's door (31 Dec 2026)
- Before: from the passenger side the character walked straight through the car to the driver's door.
- `enterPath(c)` returns waypoints in car space (`carW2L`/`L2W`, +x driver's side, +z bonnet): straight to the door if `segBox` finds nothing in between, otherwise round the bonnet or the boot, whichever is shorter. A route through a wall or another car costs extra, so the free side wins. `startEnter` stores it in `P.seq.path`; the `walk` phase of `seqUpdate` follows it at 4.6 m/s.
- `seqUpdate` now takes the height from `hwySurf` on the expressway.
- Unchanged: motorbikes, and cars whose driver's door is blocked (`startEnter` returns false), still board at once.
- Tested headless on /dev/: sports, limo and bus from every side, with a building or a car blocking one end.

## First person on C, with an interior for every vehicle (31 Dec 2026, `city.js` + `cabin.js` `?v=20261231pov2`)
- C no longer recentres the camera. It switches first / third person: `FPV.foot` on foot, `FPV.veh` in vehicles, both start in third person each session. Phones have a "Góc nhìn / View" button. Swimming keeps C = dive; in the cable car C switches the cabin view.
- `cabin.js` (`window.NexusCabin.create`) builds the interiors: `car` (28 configs in `CARS`, tier 1 to 5: dearer cars get more), `bike`, `plane` (cessna, heli, sjet, jet; the sightseeing airliner reuses `jet`), `boat` (y1 to y5), `gun` (close-up gun on foot). Origin = the driver's eye, -z forward. Each group has `tick(state)` and `dispose()`. A new car needs an entry in `CARS`; its size comes from `dims(type,CAR_T[type],seat)`.
- `city.js`, block "FIRST PERSON": `fpMode` (what you are in, null = normal camera only), `fpKey`, `fpEnter` / `fpLeave`, `fpCam` (first line of `camUpdate`), `fpState` (values for the dials), `fpMirror` (live mirrors, not on low or phones, off when slow).
- `fpSkin`: the vehicle's own meshes go to layer 1 and copies without the triangles in `fpZone` are drawn instead. `fpLeave` puts everything back.
- Rain and snow nearer than `FPV.near` are not drawn, so a closed cabin stays dry.
- Tested headless (all vehicles, passenger seat, sightseeing flight, phone button) and the published /dev/ page on the owner's computer. Real frame rate was not measured; one frame costs about 25-30 % more than third person there.

## Real dials and screens in every cabin (31 Dec 2026, `city.js` + `cabin.js` `?v=20261231gau2`)
- Speed dial: `face(topSpeed)` in `cabin.js` picks the end of the scale just above what that vehicle can reach (`tuneStats`), so slow cars have a small dial (van 140) and fast cars a big one (hyper 320, Legend 600); tuning a car makes it grow. Rev counter: `RV` = [end of dial, red line] per car, never above 8. Bike to 12, boats in knots (`BR`, `knots`), planes in knots / feet / N1, helicopter rotor and torque.
- `fpLive(dt,m)` in `city.js` runs in every vehicle, also in third person: revs with gears, engine and oil temperature, boost, G, trip, fuel (`o._fu`, only shown, never stops a car; fills at `SP.gas`). `fpState` passes it all to the screens.
- Screens: `fpMap` draws the real city map turned with the vehicle (route, waypoint, places); `fpRadio` gives the song that plays, its position and its spectrum (`NexusSynth.levels`); two clocks: city time (same as the HUD) and the real time of the computer; `outTemp` / `skyWord` for the weather. In R the centre screen shows the live rear picture (not on low or phones). The echo sounder draws the sea floor under the boat.
- R (radio) now also works in boats and planes; it stops when you leave.
- Tested headless and on the published /dev/ page (dials, clock, song and map checked there; the moving bars were not, sound was off).

## Fuel and petrol stations (31 Dec 2026, `city.js?v=20261231xang1`)
- Cars and motorbikes only; planes, helicopters and boats never run dry. Block "FUEL AND PETROL STATIONS" just before `interactOption`; test hooks in `_dbg.fuel`.
- `c._fu` (0..1) is the tank, `fuelCap` = 100 L for premium, sports, super, hyper and legend, 50 L for the rest. Always read with `fuelOf`, write with `fuelSet`: owned cars keep it in `save.garage[i].fu`, the first car in `save.homeFu`, street cars start at 35-95 %. `p_volt` counts in kWh.
- `fuelTick` (in `step`) burns 50 L in about 16 km flat out, warns at 15 % and 5 % (and sets a waypoint if there is none). At 0 the car rolls to a stop (`dry` in `playerUpdate`) and E runs `fuelTow`: car and player to a free bay of the nearest station.
- At a pump: `fuelTake` (nozzle and hose), `fuelOpen` (litres panel), `fuelPay`, `fuelDone`. No free automatic filling any more.
- Price: `gasPrice()` 10-20 dollars a litre, new every game day (`save.gasDay`; in multiplayer from the shared clock). `gasPaint` draws it on every price tower and pump.
- Stations: `SP.gasL` (23: 9 in the Nexus grid, 4 in the countryside, 9 in Novaterra, 1 on the resort island), map icon `'gas'`. City blocks in `GASB` and lots near `GSP` gave up their building, but all their random numbers are still drawn (`SP.gasGh`, `MUTE`), so every other building, door and shop stays where it was.
- Tested headless and on the published /dev/ page on the owner's computer.

## Driver's eye height and wider cabin view (31 Dec 2026, `city.js` and `cabin.js?v=20261231eye1`)
- `cabin.js`: table `EYE` (metres above the road, one number per car type) feeds `dims`: race and hyper cars 1.02-1.15, normal cars 1.3-1.5, SUV, van, pickup and jeep 1.8-2.24. Add a number there for each new car; without one it falls back to the seat height + 0.77.
- `city.js`: `fpEnter` sets `FPV.fov=74` (was 68) and `FPV.back=.06` for cars (eye 6 cm further back; `fpCam` fades it out when looking sideways). The floating power tag of your own car is hidden in first person (`tuneTick`, `tuneRemote`).
- Testing on a hand-made page: the canvas needs CSS `width:100%;height:100%`, otherwise you only see its top-left corner.
- Tested headless (12 car types) and on the published /dev/ page (Nexus Drift RS).

## Readable cabin screens (31 Dec 2026, `city.js` and `cabin.js?v=20261231chu1`)
- Old problem: text on the screens was about 5 pixels tall. RULE now: text on a cabin screen is at least about .0145 m tall (11 pixels in a 760 pixel window), so few and big items. Long names slide (`roll`) instead of shrinking.
- `screen(w,h,pw,ph,draw,hz)`: w x h are only layout units; the canvas gets as many pixels as the screen covers (`PXM`, set by `NexusCabin…px()` from `fpEnter`).
- Bigger panels: centre screen .29-.44 m wide (`sc3`, `sX`: a little to the right and turned to the driver), cluster .33 m, steering wheels at least .2 m radius with the hands lower so they do not cover the dials. Boat screens stand up (`up`, `st`).
- Dials (`dial`): numbers .25 of the radius, every second mark when there are many. `CLUS`, `SCR`, `pfd`, `nd`, `eng`, `engH`, `gauge6` redrawn.
- Looked at all 28 car types, motorbike, 3 aircraft types, helicopter and 5 boats headless; Nexus Drift RS and sedan on the published /dev/ page.

## Mountain homes · Nhà trên núi (31 Dec 2026, `city.js?v=20261231nui1`)
- Owner: the houses on the hill next to the mud park in Novaterra (Lookout Hill, `NV.HC`) can now be bought and lived in, $200k to $1M, from a shabby cabin to a super villa.
- `HN` (top of `city.js`): `K` = six kinds (name, contents, `gar`), `L` = the 32 houses (also pushed into `HOUSES`, with `nv:1`, `nt` kind, `room:'hsn'+kind`), `por` = porches and ramps the player walks on (`hnPor`, used in `nvH`). Saves keep `hn1`..`hn32` in `save.houses`.
- `HN.lots` is a FIXED table (place, size, kind, price): the house number is the place in the list, the same on phones and computers. Never reorder it.
- Outside: `hnBuild` in the NVX build (merged meshes, sale boards in one texture painted by `HN.paint`, gate at the foot of the road). `hnYard` keeps trees out and opens the guard rail. The old random draws stay, so the rest of the city did not move.
- Inside: "MOUNTAIN HOMES (interiors)": rooms `hsn0`..`hsn5` (x 18200-18494). 2 to 5 are made by `apUnit`; new modules `AP_MOD.gar` and `AP_MOD.show` (turntable with your best car). Windows show the real view (`hnAnchor`). `hnCur()` = the house you are in; `hnTour` = free look before buying.
- House safes, robberies and garages use `H.room||H.id` now. Selling works from the bag like other houses.
- Tested headless: walking from the road to all 32 doors, buying, going in and out of the six kinds, tour, garage and driving out, night, story mode and mobile build. Test hooks `_dbg.hn`.

## Quan Am Pagoda · Chùa Quan Âm (31 Dec 2026, `city.js?v=20261231chua3`)
- Owner: remove the mud park in Novaterra, build a big Vietnamese pagoda with three halls there. RULE from the owner: this place is sacred, keep it serious and respectful (no jokes, no fights, no money).
- `CHU` (constants after `sqIn`): own frame, origin = middle of the main hall, +z = front (east, to the sea), +x = north; `chW(lx,lz)` to the world, `chL(x,z)` back. `chIn`, `chH` (platform and stair heights, used in `heightAt`), `chHall` (which hall).
- `chBuild` (right after `sqBuild()`): `roof` (curved tier with raised corners), `hall(h,xs,zs,opts)` for all three halls, gate, bell and drum pavilions, lotus pond, burner, altar, trees. Merged per material; interiors use a soft light of their own (`chFill` in the shader) because the roof shades them.
- Statues: `models/quan-am-ngoi.bin` (7 m, seated, main hall) and `models/quan-am-dung.bin` (pond), CC-BY 4.0, credit in `models/CREDITS.txt`; format and loader in `chStatue`.
- Halls: main (worship), left (−x) monks' house, right (+x) vegetarian dining hall (free meal, `CHU.serve`).
- People: `chPlan` / `chPeople` / `chAnim`, kept in `CHU.ppl`, NOT in `npcs`, so nobody can hit them. Poses: `chArm` (two-bone reach for a wrist), `chPalms`, `chPose` (stand to kneel), `chLay` (full bow).
- E: `chOption` → `chPray(spot)` (list of phases), `chPrayStep`, `chPrayCam`; two spots in `CHU.sp` (yard burner, main altar). E again stops. Weapons are put away and punches are off inside the walls.
- Mud physics (`nvMud`), mud colours and mud furniture are gone; their random draws are kept, checked: all buildings, trees, doors and petrol stations are where they were. The road "off" is now "Đường vào chùa" and ends at a car park.
- `chRoof`: camera under a hall roof, so no rain or snow falls there.
- Tested headless: low, mid, Meltdown and phone builds, day and night, walking in, stairs, walls, both prayers to the end, bell, drum, meal.

## Mỗi căn nhà sang một thiết kế riêng + 4 sảnh khách sạn (31/12/2026, ?v=20261231home2)
- `DZ` kit (just before `/* the six interiors */` in city.js): `dzTex` (lazy textures), `DZX` (texture makers), `DZA` (actions), `dzFrame`, `dzRoom(id,cx,{W,D,h,z,s,m})`, `DZ.wall/bend/glass/ceil/door/lamp/rug/art/bed/sofa/seat/table/kit/isl/tub/…`. `dzB(C)` binds the kit to a room (`$`).
- One plan per home in `DZP`: nvu1-6 (Japanese, Scandinavian, loft, 70s, bamboo, cyber), htr1-4 (captain, deco, clouds, baroque), rsv2-4 (Santorini, riad, Indochine), rsr1-4 (sea shell, surf, Roman baths, moon), hsn2-5 (cottage, chalet, concrete, supercar), hs3-5 (50s diner, Bauhaus, Miami).
- u = from left wall, v = from window wall (0) to entrance (D); h quarter turns, 0 faces the door.
- Hotel lobbies: rooms `lbnv lbcl lbsm lbcp` (`lbRent`, `lbDesk`, `lbStaff`, `LBN` names). Generic downtown hotels still use room `hotel`. `robShops(list)` registers the robberies.
- ITX entries take `e` (self glow) for ceilings, leaves and white parts.
- `apUnit`, `AP_CFG`, `HT_CFG` are no longer used by any room and can be removed later.

## Solaria: passenger view in the tunnel, live plane speed (1 Jan 2027, `city.js?v=20270101ride1`)
- Riding in a friend's car kept `P.y=0`, so in the Lunara Tunnel (road at -14.3) the camera looked up at the ceiling, and on the expressway deck (9.5) it sat under the road. `mpRideY(o)` now gives the real height of the friend's car (deck/wet `o.y`, else `heightAt`, plus `o.air`); used in `mpTick` and `mpRideOff` (you get out on the road, not 14 m above it). `playerUpdate` returns early while `P.ride`, so a passenger no longer walks, swims or falls.
- `hudUpdate` only redraws when `key` changes, and the key had no flight values: speed, height and throttle froze in planes, tours and freefall. The key now holds them (`FPl`).
- Test: `NexusCity2.create({mode:'multi',mp:{db:<fake ref>,uid,name}})`, feed `child_changed` with a friend `{c:'sedan',x,z,y,h}`, set `P.ride`; replace `renderer.render` with a no-op so the loop runs fast headless.

## Solaria: ramps at both ends of every bridge, suspension that is never a flying carpet (1 Jan 2027, `city.js?v=20270101cau1`)
- Owner: every bridge must slope up from the street and down again at both ends; the car dips there, little when slow, a lot when fast. Fancy cars must still rock a little, cheap ones much more.
- `brgH(d,L)` = ramp shape (8 % straight, rounded crest, 1.2 m high, `BRG`). Used in `heightAt` by `rvH` (the 15 river bridges and the expressway ground ring over the river), `cwH` (causeway to Nexus Airport), `napHump` (Golden Dragon Bridge), `nvbY` (canal bridges in Novaterra, `NVBD`). The sea bridge has `brFoot(s,A,E,T)` at both ends (`brY`). Meshes follow with `brgPath` + `brgSkin` (long box along a path). A new bridge should use these too.
- `carPose` now also covers the river bridges, the causeway and Nexus Airport (cars there used to sit .35 m too low).
- `susStep`: any change of road slope (`c.gp` from `carPose`) kicks the body by speed × slope change, for your car and for traffic (replaces `brBob`). `sway` (`sp.ph`): every moving car floats, rocks and rolls a little. Low `rideQ` = worn dampers, longer travel, more roll; high `rideQ` = calmer, but road isolation `sky` is at most 62 % (was 90 %).
- Tested headless (4 to 6 car types, 22 to 100 km/h, 20 to 144 fps, traffic, walking, phone build) and on the published /dev/ page in the owner's built-in browser; not driven by hand. Building and door positions unchanged.

## Solaria: turn signals and manual gears, sports cars only (1 Jan 2027, `city.js?v=20270101xinhan1`, `cabin.js` same tag)
- Cars: the keys of `SPX` (coupe, muscle, sports, super, hyper, legend, p_drift, p_storm, p_shark, p_neon, p_aero), which also holds the tick sound of each. To add a car, add a line there. `spCar()` = your car if it is one of them (never in the tutorial).
- In those cars the arrow keys do NOT steer (`ak` in `playerUpdate`), W A S D does. `spKey` / `spUp`: ← → toggle `c.sig` (-1, 0, 1); ↑ ↓ held for .6 s = `spToggle` (`c.man`), tapped = `spShift` (`c.gr`).
- Physics: `spThr` (rev limiter, weak pull in too high a gear), `spBrk` (engine braking); downshifts that would over-rev are refused; gear goes back to 1 when you stop. `spRpm` feeds the engine sound and the dials. Well-timed shifts are as fast as the automatic.
- `spUpdate(dt)` from `frame`: blink, sound, hold timer, phone buttons; clears everything when you leave the car. `spLamps`: amber lamps made on first use (rays find the skin of the Meltdown model). `spHud`: arrows and M + gear next to the speed.
- Cabin: `clu()` in cabin.js wraps every cluster: green arrows, M + gear, and the on/off message (`s.sig`, `s.man`, `s.msg`).
- Phone and iPad: `.nc-sps` (signals) above ◀ ▶, `.nc-spg` (+ −) beside the pedals.
- Friends in multiplayer do not see your signals yet. Tested headless on PC, phone and iPad sizes and on the published /dev/ page; the sounds were not heard by ear.

## Solaria: few touch buttons like Rim Rush, exhaust that follows the gear (1 Jan 2027, `city.js?v=20270101nut1`)
- Phones and iPads: the old grid of 10 buttons and the 4 small signal / gear buttons are gone. `MB` + `mbDefs()` (what is shown now, positions from the right / bottom edge), `mbDraw`, `mbLay`, `mbDo(key,on)`, `mbInit` (touch), `mbTick` (from `frame`). Tap = main action, hold shows petals, drag to use one. To add an action: a petal in `mbDefs` and a line in `mbDo`.
- On foot: punch / shoot, jump (drag left = block, aim, dive), more (map, bag, view). In a car: brake, get out, more (map, radio, bag, view), and `sport` in sports cars (left / right = signals, up / down = gears, tap = gear up, hold .7 s = manual on / off). `car` and `act` (E) only show when there is something to do. Hidden in minigames (`HP.on`, `MG.on`), which have their own buttons.
- Running: push the stick past its ring (`tb.sprint`), no Run button. iPads have class `tab` on `.nc`: map top left. Tutorial steps point at the new buttons (`mo('map')` = first More, then the petal).
- Exhaust in manual mode: `SPX[type].x` per car; `spLoud` (1st gear 2-3x the automatic, top gear about a third, silent for a moment on an upshift), `spPops`, extra tailpipe note `LOOPS.xo/xf/xg`. Automatic mode sounds as before.
- Loudness per gear measured headless with an AnalyserNode for all 11 cars; not heard by ear. Touch tested with real touch events at iPhone 13, iPhone SE and iPad Mini sizes.

## Solaria: one How to Play button (1 Jan 2027, index.html only)
- Owner: the long list of keys on the start and pause screens is gone. One glowing button (`.c-howbtn`, `[data-howto]`, in `#cNew` and `#cResume`) opens `#cHow`.
- The script is just before the gamefit.js tag in index.html: `PC` = keyboard rows, `TC` = touch rows (same `(pointer:coarse)` test as the game). Text is `[vi, en]` per row, follows the site language. A new control in city.js needs a row here (and a tutorial step).
- While the list is open it swallows key presses, so P does not resume the game behind it; Esc closes it.
- Corrected against `onKey`: 1 = fists, 2 = gun (again = next gun), 3 = parachute; the old list said 1-4 switch weapon.
- Tested headless with real clicks and taps (PC, iPhone both ways, iPad; vi and en), also on the published /dev/. Pause screen opened without a running game.

## Solaria: much harsher suspension, three families (2 Jan 2027, `city.js?v=20270102soc1`)
- Owner: still far too smooth. Cheap and stolen cars must jolt hard, luxury cars softer but still jolting, sports and race cars extremely stiff and rough.
- `RIDE` = `cheap` (default), `lux`, `sport`, `bike` with all spring numbers; `RIDE_T` maps car types to a family; `rideOf(c)`. A new luxury or sports car must be added to `RIDE_T`. `rideQ` is now only how well a landing is swallowed.
- `roadGrain(x,z)`: the roughness of every road, also good asphalt, felt under each wheel (size `road` per family). Before, paved roads were perfectly flat. Wheels show only 35 % of it, so they do not float.
- `sh` = steady camera shake for your own car. To make it all softer or harder: `road`, then `kick` (bridges) and `sh`.
- Tested headless (14 to 216 km/h, 20 to 144 fps, traffic, bridge) and on the published /dev/ page in the owner's built-in browser; not driven by hand.

## Solaria: cars turn in gradually (2 Jan 2027, `city.js?v=20270102str1`)
- Owner: a car snapped fully over in under 1 s, and a tap swerved far too much at speed. Cars only; bikes, planes, helicopters and boats stay as they were.
- `ownSteer` + `STR` (just above `carStep`): only for `P.car` and not a bike. The wheel needs about 2 s to full lock (`T0` slow, `T1` from 43 km/h), returns in `back` s; `yaw`, `v`, `p` cap the turning speed by car speed. The handbrake still turns in 1.7x faster. Traffic and police keep the old steering.
- `c.sv` = angle shown on the front wheels and the cabin steering wheel; `c.steer` is the real, smaller angle.
- Measured: 90 degrees in 2.2 s at 20 and 60 km/h, 2.7 s at 110 (before 1.5, 0.8, 0.6). A 0.2 s tap at 60 km/h is 2 degrees (before 25). To tune: `T1` for how slowly it turns in, `yaw` for how tight.
- Tested headless (20 and 60 fps) and on the published /dev/ page; not driven by hand.

## Solaria: cars turn in a little faster (2 Jan 2027, `city.js?v=20270102str2`)
- Owner: the first version was too slow and the car hit walls; only a little faster, not like the old one. Only `STR` changed: T0 1, T1 1.35, back .3, yaw 1.9, v 50.
- Measured: 90 degrees in 1.6 s at 60 km/h and 1.8 s at 110 (the section above had 2.3 and 2.7, the original 0.8 and 0.6). A 0.2 s tap at 60 km/h is 3.5 degrees.

## Solaria: suspension eased (2 Jan 2027, `city.js?v=20270102soc2`)
- Owner: cheap cars were now too harsh, make them a little softer; sports cars must be harsh in a sporty way, not like a clunker; luxury in between, still felt.
- Only the numbers in `RIDE` changed. `cheap` about 35 % gentler than `soc1`, still the loosest. `sport`: same stiffness, much more damping (C 14), so short hard taps and no bouncing. `lux` calmer than cheap, never flat. Keep the order cheap > lux in movement, sport smallest but hardest.

## Solaria: cars steer quicker, most of all at speed (2 Jan 2027, `city.js?v=20270102str3`)
- Owner: still waited too long for the turn and hit walls at speed. Only `STR` changed: T0 .7, T1 .8, back .22, yaw 2.3, v 100.
- Measured, 90 degrees: 1.1 s at 60 km/h, 1.15 at 110, 1.3 at 200, 1.7 at 350 (str2 had 1.6, 1.8 and 2.3 at 200). The very first version the owner called too fast had 0.8, 0.6 and 0.6. A 0.2 s tap is 5 to 6 degrees (first version 25 to 39).

## Solaria start screen: real faces for Joseph and Oscar (2 Jan 2027)
- Owner: remove the intro text above the character cards and show the characters' faces instead of colour blocks. The paragraph in `#cNew` (and its dictionary entry) is gone; `.c-char .sw` is now an `<img>` (`covers/joseph.webp`, `covers/oscar.webp`, 480 px, bump their `?v=` when replaced).
- The portraits are Blender (Cycles) renders of MakeHuman heads dressed like `CHARS` (denim jacket + white tee + stubble, ponytail + red top), with generated hair strands. Build scripts: project files `mat-joseph-oscar/nguon/` (data: Ubuntu package `makehuman-data`). The 3D characters in the game are unchanged.

## Flat roads, marked bad stretches, softer cars (2 Jan 2027, `city.js?v=20270102duong1`)
- `roadQ(x,z)` 0..1 multiplies `roadGrain`: `RQ0`=.18 on nearly every road, up to 1 on `BADR` stretches, gravel and high mountain roads, .6 on country roads (`rgs()` map for hills and wilds, road kind `mtn`/`hill` in Novaterra), 1 off the road. Smoothed per car in `sp.rq` (`susStep`); also scales sway and camera shake. Deck of the expressway is always `RQ0`.
- `buildRoadWear`: 8 bad city stretches (40 m, torn asphalt overlay, signs "ĐƯỜNG XẤU" / "ĐANG SỬA ĐƯỜNG", cones when `fix`) hold most potholes, holes and swells. Other streets: rare shallow potholes; signed speed humps kept. Ring, deck and joints milder.
- `RIDE`: cheap, lux and sport one step softer; bike unchanged.

## Solaria: sports and quick cars steer quicker and tighter (2 Jan 2027, `city.js?v=20270102str4`)
- Owner: ordinary cars fine, but sports and race cars still turned far too late, pulling away and at speed. Cause: all cars had the same steering, and sports cars cover 2 to 3 times the distance while the wheel winds over.
- `sportK(c)` = 1 for the `sport` family in `RIDE_T`, otherwise from `spec.acc` (16 to 30), so the quick luxury cars (p_classic, p_royal, p_titan, p_raptor) get it too. `SPS` = what those cars get at 1: `T` times quicker wheel, own `yaw` and `v`, `lock` times more lock when slow. Ordinary cars still use `STR` alone.
- Measured by driving 28 car types with the throttle held (walls off): 90 degrees from standstill .8 to 1 s (before 1.15), at 120 to 250 km/h .8 to .95 s (before 1.2 to 1.5). Distance needed about half. Ordinary cars unchanged at 1.1 to 1.35 when moving.

## Speed humps, yellow rumble strips, softer sports cars (2 Jan 2027, `city.js?v=20270102go1`)
- `HUMPS`: fixed list of the 64 speed humps (x, z, 1 = street along x). They used to come from the random stream, so changing potholes moved them; (-350,192) is the one in front of the spawn house. Height .16 (was .1).
- `susStep`: every axle that crosses a `hump` or `strip` gets a push that grows with speed; your own car also loses up to 10 % speed per axle on a hump.
- `buildStrips()` (before CHRISTMAS, after Novaterra is built): rows of six yellow lines (`STRIPS`, RF type `strip`) on the expressway deck and ground ring, sea bridge, airport causeway, country roads and Novaterra's main roads. Sound `sfx('strip')`.
- `RIDE.sport` softer.

## Real people in Ultra and Meltdown (2 Jan 2027)
- New `people.js` (`NXPeople`) + `models/people/` (MakeHuman, CC0): one body per sex, ~70 face/body shapes mixed per person, skins, hair, clothes. Loaded only when `RHUM.on` (= `ULTRA`); Smooth and Good never fetch it and keep `makeHuman`'s simple people. `models/people.bin` (old Meltdown body) is no longer used.
- city.js block "REAL PEOPLE": `rhLoad`, `rhKeep`/`rhAdopt` (people made before the load get the body in place, same joints), `rhDress` (caps, glasses, badges, belts, jewellery from measures), `rhOutfit` (shop clothes), `rhDrivers`.
- Looks: `o.who` = fixed face (`WHO` in people.js: joseph, oscar, jonathan, philip, mike, henry, rio, michael, han, vuong); `o.job` = face/build/hair by job (`ROLE`: cop, guard, monk, chef, butler, nurse...); `o.fs` = face seed (same seed, same face; `seedLook` sets it so online players agree).
- Bodies are built a step at a time, nearest first (`tick`), with 3 detail levels; `fist` closes hands for guns and punches. After changing people.js or the data, raise `V` in `rhLoad`.
- Bake scripts: project files `solaria-nguoi-that/bake-scripts.tgz`.

## Airport interiors (city.js block "AIRPORT INTERIORS (TRM)", after `buildStrips();`)
- Everything inside both terminals. Exteriors, columns and roofs are still built by the Nexus airport block and `napBuild`; the old desks, seats, cafés and jet bridges there were removed.
- `trmKit` = building kit (merged per material, all sign text on one atlas), `trmParts` = pieces (check-in, kiosks, security lanes, escalators `esc`, walkways `walk`, carousels, toilets, shops, lounge, seats), `trmBridge` = jet bridge, `trmNexus` / `trmNova` = the two layouts. State: `TRM.A.nx`, `TRM.A.nv` (ramps, belts, decks, spots, seats, routes, movers...).
- Floors: `trmMat` with a box gives reflections fitted to the room; `trmEnv` photographs the hall once per day/night (off on phones and low graphics). Nexus = ivory, navy and gold; Novaterra = emerald lotus. Novaterra floor is `NAP.y+.13` (the ground plate is at .07).
- Standing: `trmGround` (called in `playerUpdate`), HLV 2 while on a ramp, `trmCam` in `camUpdate`, `trmOption` in `interactOption`, `trmTick` in `step`. The Nexus gates are upstairs (`AIR.deckY`).
- People: `trmPeople` (walkers on `routes`), `trmCrewTick` (cleaners, robot), `trmSlots`/`trmBakeTick` (seated people and staff, simplified and merged; real people on Ultra through `trmReal`).
- Sounds: `trmChime`, `trmAnnounce`, `trmSound`. Trip: `save.trmPass` (ticket bought at a kiosk), `trmBagDrop`, `trmArrived`, `trmClaim`, `trmLounge`.

## Chuyến bay thật (2027-01-02, city.js?v=20270102fly1)
- Khối `FLT` / `flt*` nằm ngay sau khối TRM. Thay phim `napFly` cho khách thường (hàm `napFly` vẫn còn cho chỗ khác gọi).
- Vé lưu ở `save.trmTk={to,cls:'e'|'b',seat,gate,hour,no}`; giá `FLT.price` (1000/3000). `save.trmPass` cũ được hoàn tiền trong `fltTick`.
- Lịch bay thật: `fltNext(id,n,min)`, mỗi giờ game 1 chuyến, Nexus cửa 1/2, Novaterra cửa 10/12. `trmFidsDraw`, loa `TRMPA` và quầy đều đọc từ đây.
- Mua vé `fltShop` / `fltBuy` (qua `openShop('trmkiosk')`), thẻ `trmCard`, dòng nhắc trên màn hình `fltChip`.
- Máy bay có khoang: `fltBuild` (thân có lỗ cửa sổ, cửa), đậu bằng `fltDock`; sàn `fltGround`, va chạm `fltSolid`/`fltClamp`, camera `fltFree`. Cờ `FLTIN` = đang đi trong khoang, `FLTFL` = đang bay (chặn `banner`).
- Trạng thái `FLT.st`: dock → seat → fly → arr. Đường bay `fltRoute`, chạy bằng `fltStep`, camera `fltCam` (E đổi 3 góc, F bay luôn/tới nơi luôn, Space đứng dậy khi đang chờ).
- Ống lồng: `trmBridge` nhận `info.n`, vách phía máy bay mở thành khung cửa. Cửa 10 và 12 không có xe phục vụ.
- `_dbg.flt` có đủ hàm để thử.

## Solaria: film look for Ultra and Meltdown (2 Jan 2027, `city.js?v=20270102rtx1`)
- Owner: Good and Smooth must not change at all; Ultra and Meltdown get PBR materials, golden hour sun, soft shadows, GPU particles, planar reflection, motion blur and a colour grade.
- Everything is behind `XQ` (= `ULTRA && !MOBILE`, computers only). Smooth and Good were compared with the old file with the same random seed: 0 different pixels in 4 scenes each. Keep it that way: any new look goes behind `XQ`.
- `XFX` block (after the renderer): `XU` shared uniforms, `XL` golden colours, `xGold(h)`. Soft shadows = contact-hardening `getShadow`; the `T.ShaderChunk` text is swapped only inside this renderer's `render`, so Rim Rush and the others keep theirs.
- Golden hour: in `todApply` (`gd`), about 15:30-19:30 and after sunrise; lower sun, warm light. The clock and multiplayer time are the same as before.
- `XF` block (before PP): `mirror` (water and `ASPH` material patch), `pickY` (height of the mirror: sea .02, river -1.6, lake, canal 2.2, or null), `reflect(y)` (second small picture every 2nd frame, 3rd on slow computers; far, tiny and very dense things left out), `detail`/`dress` (concrete relief on plain coloured buildings), particles `emit`/`cars2`/`hit`/`crash`, GPU rain, splashes and dust motes, `snap` (shadow texels), `blur` (motion blur matrices).
- `XU.wet` rises with rain and dries slowly, so puddles stay for a while. Mirror roads are only the flat streets of Nexus City.
- PP: `velP` + `mblur` (own car stays sharp; off indoors, in films, planes, boats, rides and with reduced motion), `GD`/`gradeTick` (grades day, gold, night, rain, room), `film`.
- `RFAC` photo walls now also on Ultra, which keeps its own wall colours (`rfDraw`); `pbrAO` multiplies the occlusion photo into the ground photos.
- Tests: `_dbg.xf` {XF,XU,XL,frame}. `XF.fdt` fixes the blur time step for screenshots. Checked headless only (software rendering), real frame rate on the owner's computer not measured.

## Flat roads with single dips and rises (2 Jan 2027, `city.js?v=20270102phang1`)
- `RQ0`=0: no grain at all on normal roads, sway almost off. Bad stretches, country, gravel and mountain roads keep theirs (`roadQ`).
- `buildDips()` (after `buildStrips`): about 420 single shallow dips (dark patch) and low rises (light patch), RF type `dip` (h<0 sinks, h>0 rises), list `DIPS`, fixed seed. Most sit under one wheel track, so the car leans; `RIDE` decides how much. City, expressway deck and ring, sea bridge, causeway, country roads, Novaterra. Never near humps, strips, river bridges or bad stretches.

## Reversing camera with steering lines (2 Jan 2027, `city.js` and `cabin.js?v=20270102lui1`)
- It had vanished on 31 Dec because the centre screens were enlarged and the old picture stayed behind them. Now `RQ` in `car()` (cabin.js) is the place of the centre screen and the camera always sits on it: move or resize a screen with `sc3` and the camera follows. p_classic has no screen, so a small one pops up in reverse; `tall` uses the upper part, `full` (p_neon) a part near the driver.
- `rearCam` (cabin.js): wide lens with a slight bend, guide lines (`way`, `pro`) drawn on the road along the real path of the car's tail; red to .9 m, yellow to 1.9 m, green to 3.6 m. `s.rc.cv` = tan(`c.steer`)/2.7, the same turn as in `carStep`: change one, change the other. Checked against real driving: .2 to .4 m off after 3 m at full lock.
- `fpRear` (city.js): own camera low on the tail, 24 pictures a second (12 on Smooth, phones or slow computers), only while reversing. `F.rv` switches on when rolling back, stays on up to 10 s while standing, off when driving on.
- `fpSky`: sky in the mirrors and the camera has the colour of the horizon (it was black).
