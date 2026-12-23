# Asset permissions and release clearance

The working record of who owns what in CBB LIVE 27, and what must happen before a **commercial or officially licensed release** (sales, ads, sponsors, app stores). `RIGHTS_AND_ASSETS.md` keeps the history. This is a working list, not legal advice.

**Current status:** free, unofficial, no revenue. By the owner's decision (Dec 22, 2026) the original faces, logos, uniforms, arenas and menu art stay in the game while the rows marked OPEN are unresolved. Any rights holder can ask for removal; each row says what to swap.

## Cleared for any use, including commercial

| Asset | Files | Source | Terms |
|---|---|---|---|
| Player bodies, heads, skin, eyes, hair, sneakers | `athlete9.bin`, `img/athlete/` | MakeHuman, via npm `ara3d-data` 1.4.0 | CC0 1.0. No credit required |
| Player movement | `motion9.bin` | CMU Graphics Lab Motion Capture Database, BVH conversion by B. Hahne | Free for commercial products. The raw motion may not be resold on its own. Credit requested (shown in Roster > Sources) |
| Jersey and shorts shapes, court, roof, crowd, nets | code, `tools/athlete/` | Made for CBB LIVE | Owned |
| Version 8 player | `athlete.glb` | MakeHuman base, per file metadata | CC0 |
| Fonts | `fonts/` | Anton, Barlow, Barlow Condensed | SIL OFL 1.1 |
| three.js | `lib/` | three.js authors | MIT |
| Ratings and statistics | `feed.js`, `rosters.json` | CBBQuant | Owned; statistics are facts |

## OPEN: needs permission before a commercial release

| Asset | Files | Who controls it | Path to clear it | Swap if asked |
|---|---|---|---|---|
| School names, logos, colors as branding, uniforms | `img/colleges*.webp`, `img/court/`, jerseys | Each school, mostly through CLC or its own licensing office | License, or fictional teams | Lettered team badges |
| Player names and likenesses | `rosters.json`, 3D look from `looks.json` | Each player (NIL), or a group license | Group NIL license or opt-in | Position and number only |
| Player headshots | `img/players/` | ESPN, NBA, schools, archives | Licensed photo feed (planned for CBBQuant) | Jersey cards (already built) |
| Arena photos | `img/arenas/` | Photographers, schools, agencies | License or own photos | In-engine renders |
| Arena names | `venues.js` | Schools and naming-rights sponsors | License | City names |
| NCAA, March Madness, Final Four | `img/detroit.webp`, `art.js` | NCAA | License | "National Finals" |
| Cover and mode art | `img/cover.webp`, `today`, `eras`, `modes`, `trophy` | Unknown; shows real players and uniforms | Find the generation records (see `CHATGPT_EXPORT_CHECKLIST.md`), then player and school rights | In-engine renders |
| Menu songs | `audio/afterhours`, `pressure`, `blacktop`, `northend` | Unknown | Find the generation records | Commission or CC0 music |
| Crowd sounds | `audio/2111`, `438`, `3022` | Mixkit, per the original code | Confirm the Mixkit sound license text | Own recordings |

## Rules for new assets

1. Read the license itself, not a summary. It must allow commercial use and redistribution inside a game.
2. Add the row here in the same commit as the file.
3. No watermarked images. No ripped models, animations or audio from other games.
4. Free sources only. No paid services.
