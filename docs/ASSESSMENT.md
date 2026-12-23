# CBB LIVE 27: inspection and technical assessment

*Prepared Dec 22, 2026 from the live build at `cbb-live.sparklingcroft128.chatgpt.site`, inspected in a real browser.*

## 1. What the live game is

**This is a real 3D game, not a mock-up.** It's a five-on-five college basketball game written as plain JavaScript ES modules. There's no framework, no bundler and no build step. Rendering uses unmodified **Three.js r180** (WebGL 2). The published files are the readable source, not a minified bundle, so the game can be recovered and maintained directly.

| Area | What is there | Files |
|---|---|---|
| Menus and UI | Lobby with four modes (Play Now, Era vs Era, Tournament, Shootaround), team select, lineups, roster cards, settings, controls, records saved on the device | `main.js`, `ui.js`, `players.js`, `*.css` |
| Teams and data | 108 team-seasons (48 current 2026-27 programs plus historical seasons), 1,153 player entries, 50 venues | `data.js`, `rosters.json`, `venues.js`, `buildings.js` |
| CBBQuant link | A **baked snapshot** of cbbquant.com `data.json` and `players.json` from Dec 16, 2026 (efficiency, pace, four factors and player usage/ORtg). It was never updated after that. | `feed.js` |
| Match engine | Possession-level simulation, positional AI, help defense and screens, NCAA 2026-27 rules (shot clock, fouls, bonus, alternating arrow), ball flight with rim/backboard contact | `sim.js`, `ai.js`, `competition.js`, `official.js`, `physics.js` |
| Fast forecast | A separate statistical model that runs 500 simulated games in the "Simulate" button | `forecast.js` |
| 3D presentation | Clear-coat hardwood with a planar reflection pass, shadow maps, ACES tone mapping and bloom, tiered bowl with an instanced crowd, light rigs, Verlet-simulated net, broadcast and follow cameras, replay | `three.js`, `court.js`, `renderer.js`, `bowl.js`, `net.js`, `canvas.js`, `replay.js` |
| Players | One low-poly athlete mesh (1,905 vertices) labeled "MakeHuman CC0 retarget". Bodies are scaled per player from height and weight. Jerseys and skin are painted procedurally. Movement uses procedural poses and IK, **not motion capture**. | `athlete.glb`, `athlete.js`, `rig.js`, `pose.js`, `kit.js` |
| Audio | Synthesized SFX (Web Audio), two sampled crowd/whistle clips, four soundtrack songs | `audio.js`, `audio/*.mp3` |

The game also includes `showcase.html`, a "Showcase beta, Version 8" test report for Illinois vs Purdue. It cites 13 automated gameplay scripts and 1,000 headless matches.

**Bug found and fixed:** at the broadcast camera's height, the overhead light rigs on the camera's side of the floor drew as big white slabs across the hardwood. You can see this on the live site. They're now hidden from the main camera (`renderer.js`).

## 2. Can the complete source be recovered?

**Mostly yes, from the website alone, but not completely.**

Recovered byte for byte from the live site and committed as the first commit of this repository:

- every code module (33 JS files, 5 stylesheets, `index.html`, `showcase.html`) and both Three.js builds (checked against the official npm r180 package)
- `athlete.glb`, `rosters.json`, all fonts, menu art, all 48 court crests and both logo sheets
- arena photos for State Farm Center, Mackey Arena, the neutral site and Ford Field
- the 31 Illinois and Purdue portraits, three audio clips and the lobby song

Not yet copied, because of the size limits on the browser route used here: 46 other arena photos, about 1,120 portraits and three songs. The **Import legacy assets** workflow copies them from the old site in one run. Until then the game falls back to a generic arena photo and jersey art.

**Not on the website at all. Export these from ChatGPT** (see `CHATGPT_EXPORT_CHECKLIST.md`):

- `pipeline/mesh.py`, the Blender pipeline that `kit.js` says produces the packed athlete format, plus any `.blend` and MakeHuman source files
- the 13 automated gameplay test scripts and the headless 1,000-match harness that `showcase.html` reports on
- whatever script generated `feed.js`, `rosters.json` and the roster portraits (this repo now has its own replacement: `tools/build-feed.mjs`)
- the original prompts and generators for the key art, the logo sheets and the four songs, plus any record of their license or source

## 3. Benchmark against NBA 2K26

NBA 2K26's headline technology is **ProPLAY**: animation built from real NBA game footage, extended in 2K26 with a machine-learning "Motion Engine" that pose-matches the lower body to remove foot sliding. Its AI runs plays, freelances and drive-and-kicks, helps and doubles on defense, and has 10 new difficulty variables. Shooting uses rhythm/tempo timing.

| Dimension | NBA 2K26 | CBB LIVE 27 today | Achievable in a free browser build |
|---|---|---|---|
| Player models | Scanned faces, thousands of bespoke heads and bodies | One shared low-poly CC0 body, no faces | Mid-poly rigged CC0/MakeHuman bodies with a few head variants and normal-mapped jerseys |
| Animation | ML motion matching on large mocap libraries | Procedural poses and IK | Blend trees over a few hundred mocap clips, with root motion and foot locking |
| Arenas | Fully modeled arenas | Generic procedural bowl plus a photo backdrop | Modular bowl with per-school colors, floor and banners. Photo backdrops only where licensed. |
| Lighting | Baked GI plus real-time | Shadow map, planar reflection, bloom | Baked light probes and lightmaps from Blender plus real-time shadows. WebGPU path later. |
| AI | Multi-phase offense and defense | Positional AI with screens and help | Utility AI that uses CBBQuant tendencies (pace, 3PA rate, TO%) per team. This is a real differentiator. |
| Presentation | TV package | Scorebug, broadcast cam, replays | Broadcast package driven by CBBQuant stats (live TAR, pTAR and projections in the scorebug) |

**Realistic target:** a polished, stylized-realistic browser game in the space between 2K and a web game, with data depth 2K doesn't have. Matching 2K26 visually would take a studio and paid scanning and mocap. No free browser stack closes that gap.

## 4. Engine evaluation

| Option | Browser delivery | Hosting cost | Fit |
|---|---|---|---|
| **Three.js (current)** | Native. WebGL 2 now, WebGPURenderer with automatic WebGL 2 fallback. | Free (GitHub Pages) | **Recommended.** The whole game already runs on it, and r180 already ships the WebGPU renderer. |
| Babylon.js 8 | Native, with mature WebGPU, an inspector and physics plugins | Free | A strong engine, but switching means rewriting the renderer, cameras and athlete code for little gain. |
| WebGPU (directly) | A browser API, not an engine. Chrome/Edge, Firefox on Windows and Apple Silicon Macs, and Safari 26 support it. | — | Use it through Three.js `WebGPURenderer`, not hand-written. |
| Blender | Not a runtime. It's the asset tool. | Free | **Recommended as the content pipeline:** players, arena kits and baked lighting, exported as glTF/GLB with Draco/KTX2 compression. |
| Unreal Engine 5 | No official web export. The browser route is Pixel Streaming, where a cloud GPU streams video per player. | Paid GPU-hours per concurrent player | **Not recommended.** It breaks the free-to-host requirement and the instant browser play. |

**Recommended architecture:** Blender (assets, baked lighting) → glTF/GLB with Draco and KTX2 → Three.js r180+ game. Keep the current WebGL 2 renderer, with an optional `WebGPURenderer` path for capable browsers. Run the simulation in a Web Worker and use a fixed-step update separate from rendering. Host static files only on GitHub Pages at play.cbbquant.com. Pull data daily from cbbquant.com's published JSON. **Cost: $0.**

## 5. Free, appropriately licensed resources

Use only items whose license allows commercial use and redistribution inside a game. Record each one in `RIGHTS_AND_ASSETS.md` when you add it.

- **Bodies:** MakeHuman / MPFB2 for Blender (CC0 exports; this is where the current athlete comes from). Quaternius Universal Base Characters (CC0).
- **Animation:** Quaternius Universal Animation Library 1 and 2 (CC0, 130+ clips in GLB; locomotion, but no basketball-specific moves). Anderson Rohr's "Free mocap pack 09: Basketball" (23 clips at 60 fps: dribbles, passes, layups, dunks, free throws, threes, blocks; free for commercial use, no attribution required). Mixamo is free to use in games under Adobe's terms, but raw files can't be redistributed in a public repo. Check its current FAQ before using it.
- **Avoid:** Ready Player Me. Netflix acquired it in December 2025 and the public avatar service was shut down.
- **Materials and lighting:** Poly Haven (CC0 HDRIs, wood and fabric textures) and ambientCG (CC0) for hardwood, seats and HDR lighting.
- **Arenas:** build them as modular Blender kits (bowl tiers, rafters, videoboard). Don't ship press photos.

## 6. Rights to resolve before commercial use

Recorded in `RIGHTS_AND_ASSETS.md`. In short: school names, logos and courts, NCAA and Final Four marks, player names and likenesses, ESPN/NBA-sourced portraits, and the arena photos (the game's own data labels them "commercial clearance pending") are **not cleared**. The menu tiles also include a "gettyimages" watermark. Official college basketball game licensing went to 2K in 2025 after schools declined EA's proposal. Keep the game free and non-commercial until these are cleared, or switch to fictional teams.

## Sources

- [NBA 2K26 Courtside Report: Gameplay](https://nba.2k.com/2k26/courtside-report/gameplay/)
- [WebGPU is now supported in major browsers (web.dev)](https://web.dev/blog/webgpu-supported-major-browsers)
- [WebGPU baseline and Three.js (VR.org)](https://vr.org/articles/webgpu-baseline-2026-three-js-webxr-default)
- [Announcing Babylon.js 8.0](https://blogs.windows.com/windowsdeveloper/2025/03/27/announcing-babylon-js-8-0/)
- [Unreal Engine HTML5 export status](https://www.summerengine.com/make-great-games/unreal-engine-html5-export.md) and [Epic: Pixel Streaming overview](https://dev.epicgames.com/documentation/unreal-engine/overview-of-pixel-streaming-in-unreal-engine)
- [Quaternius Universal Animation Library 2](https://quaternius.com/packs/universalanimationlibrary2.html)
- [Free basketball mocap pack (80.lv)](https://80.lv/articles/get-this-free-pack-of-motion-capture-data-for-creating-basketball-player-animations)
- [Netflix acquires Ready Player Me (TechCrunch)](https://techcrunch.com/2025/12/19/netflix-acquires-gaming-avatar-maker-ready-player-me/)
- [EA withdraws college basketball proposal; schools choose 2K (On3)](https://www.on3.com/news/ea-sports-withdraws-college-basketball-video-game-proposal-schools-elect-to-work-with-2k)
