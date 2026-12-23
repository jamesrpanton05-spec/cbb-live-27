# Rights and asset register

Status as of Dec 22, 2026. **Nothing marked "not cleared" should appear in a sold, sponsored or ad-supported version.** The game is free for now, but being free doesn't by itself clear trademarks or likenesses.

| Asset | Source | Status |
|---|---|---|
| Three.js r180 (`lib/`) | three.js authors | MIT, cleared (`lib/THREE-LICENSE`) |
| Game code | Written for CBBQuant in ChatGPT | Owned by CBBQuant |
| `athlete.glb` | Retargeted MakeHuman base mesh (file metadata: "MakeHuman CC0 retarget") | Cleared, but keep the MakeHuman source files (see export checklist) |
| Fonts (`fonts/*.woff2`) | Anton, Barlow, Barlow Condensed | SIL Open Font License, cleared |
| Key art and menu tiles (`img/cover.webp`, `today.webp`, `eras.webp`, `modes.webp`, `trophy.webp`) | Unknown. The Getty-watermarked trophy photo was removed; the Tournament tile now uses the gold trophy from `modes.webp`. The cover shows an Illinois #24 jersey. | **Not cleared.**  |
| School logo sheets and court crests (`colleges*.webp`, `img/court/`) | School trademarks | **Not cleared** (needs CLC/school licensing) |
| NCAA, March Madness and Final Four marks on the Detroit floor (`img/detroit.webp`, floor art) | NCAA trademarks | **Not cleared** |
| Arena photos (`img/arenas/`) | Press, ticketing and university pages (credits are in `venues.js`). The game's own data says "commercial clearance pending". | **Not cleared.** Replace them with modeled arenas. |
| Player portraits (`img/players/`) and hotlinks to ESPN/NBA CDNs | ESPN, NBA.com, Sports Reference, university sites | **Not cleared** |
| Real player names and stats | Public statistics. Names and likenesses in a game require NIL consent. | **Not cleared** for names and likenesses. Stats themselves are fine. |
| Songs (`audio/*.mp3`) | Unknown | **Check** (see export checklist) |
| CBBQuant data (TAR, pTAR, efficiency) | cbbquant.com | Owned by CBBQuant |

**Owner decision, Dec 22, 2026:** keep the original faces, logos, uniforms, arenas and menu art in the game despite the open rights above.

## Path to a cleanly licensed showcase

1. Ship a **"Showcase (licensed-safe)" mode**: Illinois vs Purdue *styled* teams with school colors but no logos, generic numbers instead of real names, and a modeled State Farm–style bowl in place of the photo.
2. Keep the real-team mode behind a "fan edition, non-commercial" label until rights are secured, or partner with the schools through their licensing agent.
3. Replace each "not cleared" row with CC0 or original work and update this table in the same commit.
