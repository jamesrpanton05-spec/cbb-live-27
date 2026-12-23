# Rights and asset register

Status as of Dec 22, 2026. `tools/check-assets.mjs` blocks a deploy if an unregistered image, a player portrait or a link to a third-party photo host appears.

## Media: original or openly licensed

| Asset | Source | Status |
|---|---|---|
| Team crests (`img/court/`) | Original badges, `tools/art/crests.py` | Cleared. No school marks used. |
| Arena backdrops (`img/arenas/`), `stands.webp` | Rendered by the game engine, `tools/art/arenas.py` | Cleared |
| Key art and mode tiles (`cover`, `today`, `eras`, `modes`, `trophy`) | Rendered by the game engine with anonymous players, `tools/art/keyart.py` | Cleared |
| Crowd sounds and four instrumentals (`audio/`) | Synthesized, `tools/art/audio.py` | Cleared |
| Fonts: Anton, Barlow, Barlow Condensed | SIL Open Font License 1.1 (from the files' own metadata) | Cleared |
| Three.js r180 (`lib/`) | three.js authors | MIT (`lib/THREE-LICENSE`) |
| `athlete.glb` | Retargeted MakeHuman base mesh (file metadata: "MakeHuman CC0 retarget") | CC0 |
| CBBQuant data | cbbquant.com | Owned by CBBQuant |

## Removed before publication

The Getty-watermarked trophy photo, all other arena and player photos, ESPN/NBA portrait hotlinks, school logo sheets and court logos, NCAA / Final Four / March Madness / Big Ten marks, the original key art, and audio of unconfirmed origin. They were also stripped from git history.

## Still open: names

The game uses real school names, nicknames, venue and court names, and real player names with public statistics. No license covers these. Being free and labeled unofficial (Roster > Sources) lowers the risk but is not clearance. Before any sale, sponsorship or advertising, either license them or switch to generic names.
