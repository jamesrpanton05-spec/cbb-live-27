# CBB LIVE 27

**Powered by CBBQuant · Every Court. Every Team. Every Moment.**

Free browser college basketball game. Its permanent home is **https://play.cbbquant.com**, and it runs on CBBQuant's live TAR, pTAR and player data.

This repository is deliberately separate from `cbbquant`. It has its own deploys and workflows and only ever *reads* cbbquant.com's public JSON, so nothing here can break the analytics site, its data pipeline or the Instagram automation.

## Layout

```
game/        The deployable site (static files, Three.js r180). Published as-is to GitHub Pages.
tools/       build-feed.mjs (CBBQuant data bridge), check-assets.mjs (pre-deploy and rights check)
tools/art/   Generators for all art and audio: crests, arena renders, key art, crowd and music
docs/        ASSESSMENT.md, RIGHTS_AND_ASSETS.md
.github/     pages.yml (deploy), data-sync.yml (daily data)
```

Git history: the first commit is the game recovered from the original site, the second adds the CBBQuant integration. Third-party media was stripped from both before the repository was made public.

## Deployment

Every push to `main` that touches `game/` runs **Deploy play.cbbquant.com**, which checks the assets and publishes `game/` to GitHub Pages (Settings → Pages → Source: GitHub Actions). DNS for the custom domain is one record at Namecheap: `CNAME  play  →  jamesrpanton05-spec.github.io`.

## Art and audio

All images and sounds are original and reproducible:

```
python3 tools/art/crests.py     # 48 team badges
python3 tools/art/arenas.py     # 50 venue backdrops, rendered by the game engine
python3 tools/art/keyart.py     # lobby cover and mode tiles
python3 tools/art/audio.py      # crowd bed, cheer, chant, four instrumentals
```

They need Chrome, ffmpeg, and `pip install playwright pillow numpy scipy`.

## Data connection

`Sync CBBQuant data` runs daily at 6:41 AM Central, after cbbquant.com's 5:07 AM pipeline. It reads `https://cbbquant.com/data.json` and `players.json` and rewrites:

- `game/feed.js`: each playable team's efficiency, pace, four factors, **TAR and TAR rank**, record, and every player's usage, ORtg, shooting, **pTAR** and BPM
- `game/rosters.json`: current-season points, rebounds, assists, 3P% and attempts, minutes, games and pTAR for players CBBQuant tracks (matched by ESPN id)

Each run validates the data before writing. If cbbquant.com is unavailable or a check fails, nothing is committed and the game keeps its last good data. In the game, Roster → Sources shows the data date, the TAR rank and a link to the team's cbbquant.com page.

To run it locally: `node tools/build-feed.mjs --src https://cbbquant.com` (or `--src /path/to/cbbquant`).

## Develop

```
cd game && python3 -m http.server 8000     # open http://localhost:8000
node tools/check-assets.mjs                 # run before committing
```

## Illinois vs Purdue showcase: next steps

Priority order. Each step ships on its own and works within free tooling.

1. **Presentation:** a State Farm Center–style modeled bowl (Blender kit, baked lighting) in place of the photo backdrop, an Illinois floor with an orange-and-blue apron, a CBBQuant broadcast scorebug showing live TAR and pTAR, and a pre-game matchup card from the daily projection.
2. **Players:** a mid-poly MakeHuman/MPFB2 body with 3–4 head variants and normal-mapped jerseys, plus basketball mocap (Anderson Rohr's free basketball pack, Quaternius locomotion) on a blend tree with foot locking.
3. **Gameplay:** team tendencies from CBBQuant (pace, 3PA rate, TO%, ORB%) feeding the CPU's play calling, a rhythm-based shot meter tuned on the exported test harness, and difficulty presets.
4. **Rendering:** an optional `WebGPURenderer` path, KTX2 textures and Draco meshes, and the simulation moved to a Web Worker.
5. **Expansion:** only after the showcase is polished, the other 46 recovered programs, then all 365 teams through generated rosters from `players.json`.

See `docs/ASSESSMENT.md` for the inspection, the NBA 2K26 benchmark and the engine comparison.
