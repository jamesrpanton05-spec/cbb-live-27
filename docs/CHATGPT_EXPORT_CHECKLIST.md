# What to export from ChatGPT

The live website gave us all of the game's runtime code. These items **were never published**, so only the ChatGPT project has them. In ChatGPT, download the project's full file tree (or ask it for a zip of the whole workspace), then add everything to this repository under `source/` exactly as exported.

## Required

1. **`pipeline/` folder**, especially `pipeline/mesh.py`. `kit.js` reads "the validated, packed Blender interchange subset emitted by pipeline/mesh.py". Without this, the athlete model can't be rebuilt or improved.
2. **Blender and MakeHuman sources** behind `athlete.glb`: `.blend`, `.mhm`, `.fbx` or `.bvh` files and any retarget scripts.
3. **Automated tests**: the 13 gameplay scripts and the headless match runner (1,000 matches, scripted controller vs CPU) described in `showcase.html`.
4. **Data builders**: whatever produced `feed.js`, `rosters.json`, `data.js` (classic seasons) and the `img/players/*.webp` portraits. `tools/build-feed.mjs` now replaces the `feed.js` and current-roster refresh, but the classic-season and portrait builders are still needed.

## Needed for rights clearance

5. **Generation records** for `img/cover.webp`, `today.webp`, `eras.webp`, `modes.webp`, `trophy.webp`, `colleges.webp`, `colleges2.webp`, the court crests and the four songs (`afterhours`, `pressure`, `blacktop`, `northend`). For each one, note whether it was AI-generated (and the tool), licensed (and the license), or taken from the web (and the URL).
6. Any notes on where the arena photos and the "gettyimages"-watermarked tile art came from.

## Nice to have

7. The conversation's change log or version history (Version 1–8 of the showcase), for context on design decisions.

When the files are in `source/`, open a chat with Claude, add the `cbb-live-27` repository, and ask it to wire `pipeline/mesh.py` and the tests into GitHub Actions.
