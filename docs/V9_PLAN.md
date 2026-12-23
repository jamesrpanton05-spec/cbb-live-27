# Version 9

The original identity stays: real faces, logos, uniforms, arenas and menu art are not to be replaced or redesigned.

Work happens on `v9`. Only `main` deploys, so nothing here reaches players until it is merged.

| Area | Done | Next |
|---|---|---|
| Player models | Rigged human athletes (CC0), four head shapes, skin tone, hair and beard matched to portraits, real jerseys and shorts, sneakers | Eyebrows, tattoos and sleeves, more hairstyles, individual builds |
| Motion capture | Sprint, drive, dribble, jog, walk, backpedal, defensive slides and stance, jumper, free throw, layup/dunk, block | Crossover, spin, stepback, rebound, celebrations, passing |
| Opponents | Drive-and-kick reads by real 3P% and volume, non-shooters pass up threes, glass-crashing by offensive rebound rate | Set plays, post-ups, scouting your tendencies |
| Controls | Early button presses are remembered, sharper cuts and stops | Pass icons, shot feedback |
| Arenas | Upper deck, roof steel and catwalks, center scoreboard everywhere, floor glare fixed | Better crowd models, per-school details, baked lighting |
| Broadcast | Live TAR rank, rating and record | Lower thirds, halftime stats, camera cuts |

Rollback: the `stable-v8` branch is the live Version 8 game. `athlete.glb` and its renderer are kept for Low graphics and as an automatic fallback.

Rebuild the players: `python3 tools/athlete/build_model.py && python3 tools/athlete/build_motion.py` (sources and paths are in each file).
