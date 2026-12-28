# Nexus quick reference (upload this to the Project)

Short map of the code, so a new chat does not have to read the 870 KB `city.js`. Line numbers drift, so search for the **search string** with grep. Full history is in `HANDOFF-CLAUDE-CHAT.md` (grep it, do not read it whole).

## Site
- Repo `thenexusvn/thenexusvn.github.io` serves https://thenexusvn.github.io (GitHub Pages, push to `main`, about 1 min). The preview copy is `/dev/`.
- **`index.html`** (450 KB):
  - The whole app: sections Home, Altas (`#vault`), CourtDraft, TheArena, CommsHub, Loopy, Pro and sign-in.
  - i18n: `NexusI18n`. Its dictionary `D` also translates every canvas `fillText`.
  - Data layer: `NexusData` (Firebase project `nexus-4012e`, with a localStorage fallback).
  - Game launchers: `ensure()` loads `city.js?v=…`.
- **`city.js`**: Nexus City. One IIFE, `window.NexusCity2={create}`. Everything lives inside `create(opts)`.
- **`table13.js`** + `t13/`: Bàn Số 13 / Table 13, first-person horror, `window.Table13`. **`hoops.js`**: Rim Rush. **`moba.js`**: Nexus Legends 5v5.
- **`touch.css` + `touch.js`**: the phone and iPad interface (bottom tabs, Me page, search). Only active when `<html>` has class `touch`.
- **`tools/bump.py "vi" "en"`**: writes a new build id plus `version.json`, which shows the "There's an update" card. Tests live in `tools/test_*.py`.
- **`firebase-config.js`**: `NEXUS_FIREBASE_CONFIG` and `NEXUS_ADMIN_EMAILS`. Keep the admin list in sync with `isAdmin()` in `firestore.rules`.

## Releasing a city.js change
1. `node --check city.js`
2. `cp city.js dev/city.js`, then bump `city.js?v=YYYYMMDDx` in `dev/index.html` and test on `/dev/`.
3. Bump the same `?v=` in `index.html`, then run `python3 tools/bump.py "…" "…"`.
4. Append a section to the HANDOFF, then commit and push.

## Testing Nexus City in the built-in browser
- Open `https://thenexusvn.github.io/dev/?t=<now>`.
- In the page: load three r128 from cdnjs, then load `city.js?v=<now>`.
- Create a full-screen div and call `NexusCity2.create({view,hudRoot,char:'joseph',gfx:'mid',mode:'free',onSave:()=>{},onMenu:()=>{},onStory:()=>{}})`, then `g.start();g.stop();`.
- Drive it by hand through `g._dbg`. It has `step(dt)`, `P`, `cars`, `keys` (add `'w'`), `newCar`, `toggleCar`, `camera`, `render`, `heightAt`, `resolve`, `ROOMS`, `GDOORS`, `enterInterior`, `rw` (road wear and accidents), `film`, and more.
- **Screenshots:** set `camera.position`, then `lookAt`, `updateMatrixWorld`, `render()`, and screenshot the tab.
- **Saves:** back up the `nexus-city*` localStorage keys before testing and restore them afterwards.
- **Coding in browser_repl:** use new `var` names on each call, because `let`/`const` redeclarations fail.

## city.js map (search strings)
| Area | Search for |
|---|---|
| Grid, constants | `CELL=64`, `N=14`, `HALF=448`, `RW=14`, `LANE=3.5`; `road(i)`, `BK(i,j)`, `blockAt`, `inCut`, `district` |
| Terrain | `function heightAt`, `HGRID`, `function wildBuild`, `inHills`, `beachH`, `shoreE` |
| Colliders | `function addCol` (t:'b'/'c', off, lv, hl), `function resolve(`, `query(`; `HLV` = height level (0 ground, 1 expressway deck) |
| Text, signs | `function textTex`, `function sign(`, `makeTex`, `buildVC` (merged vertex-colour mesh), `GB` (geometry builder: tri/quad) |
| Houses for sale | `const HOUSES` (hs1..hs6), `function buildMansion`, garden room `hs6g`, `function houseTick`, `HANIM`, `function runAnim` (spin, spinX, uv, fire, fish, sway, swayY…) |
| Interiors | `function room(` (rooms sit far away at x 3000–10300), `itb`/`ibox`/`cyl`/`sph`/`glow`/`chair`/`sofa`/`act`/`extra`/`plant`/`iwin`/`pframe`, `ITX` textures, `IE` ceiling lamps, `R.lights`; `function enterInterior` |
| Shops, food | `function openShop`, `SHOPS`, `function food(`, `SHOPS 2` (malls, robberies) |
| Cafés | `CAFÉS: five` (cafe1..5 at x 10000+60i, menus `SHOPS.cafeN`, street side takes over 'flat' doors, `SP.cafes`) |
| Cars | `CAR_T=` (specs), `const CAR_BODY`, `const PREM` (10 premium cars, PKMH speeds), `function makeCar`, `function carExtras` (police, ambulance, hyper…), `function newCar`, `function syncCar`, `function carStep`, `function toggleCar`, `function parkedPhysics`, `REV` (SPACE rev ≥300 km/h) |
| Suspension | `function susStep` (4 corner springs K 105 C 11, 7 cm travel limit, sampled under each wheel with `roadOff`) |
| Road wear | `ROAD WEAR`: `RF` list, `rfH`, `roadOff(x,z,lv)` (kerb +.25 via `onWalk`), potholes, holes, swells, humps (`rfHumpAhead`), deck joints |
| Expressway | `NEXUS EXPRESSWAY`: `HWY` {D:HALF+20, R 46, Y 9.5, W 12, RB 4.35}, `hwyAt`, `hwySD`, `ringS`, `rampAt`, `rampY`, `hwySurf`, `carY`, `buildHighway`, `function hwyAI`, `function hwyTick` |
| Accidents | `EXPRESSWAY ACCIDENTS`: `ACC`, `accStart`, `accTick` (called from hwyTick), police plus `'ambulance'` type |
| City traffic | `function trafficAI`, `lanePt`, `policeAI` |
| Garage | `mygarage` (x 7500), `GAR`, `garDrive`, `ownCar`; admin gift `adminGift` |
| Skyship Hotel (Novaterra) | `HTL`, `htBuild`, `SKYSHIP HOTEL (interiors)`, `htTick`, `htSwim`, `SHOPS.htdesk`, `_dbg.ht` |
| Real-view windows (hotel rooms, flats, glass lift) | `PORT`, `portAnchor`, `portTick`, `_dbg.port` |
| Story | `function stTowerTick` (Uncle Philip twist, finale), `STORY FILM`, `filmTwist` |
| Multiplayer | `MPGUEST`, `mpWorld`, `function snapPush` (25 Hz, 90 ms delay) |
| Misc | `function sfx(` (sounds), `function poiList` (map points), `THE SECRET JET`, `function step(` (main loop), `let save=` (save object), `_dbg:{` (test hooks) |

## Latest state (7 Dec 2026)
- **Expressway:**
  - The elevated ring has 6 lanes and 2-lane ramps on every side.
  - The terrain is flattened around it.
- **Road wear:**
  - About 230 potholes, 35 holes, 60 swells and 105 speed humps with warning signs.
  - Steel joints on the deck.
- **Suspension:** recalmed after the owner said the car kept lifting its nose. Further tuning depends on feedback.
- **Accidents:** an expressway accident every 2.5–4.5 min near the ring. Police and an ambulance come and then leave.
- **Cafés:** 5 cafés. Signs switch to English.
- **Not yet seen in-game after the last edits:**
  - The speed hump seen from the driver's seat.
  - The police and ambulance leaving.
  - The café menu position.
  - The new suspension.
