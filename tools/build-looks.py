#!/usr/bin/env python3
"""Reads each portrait in game/img/players and writes game/looks.json, so the 3D player matches
the photo: {id: [skin, hair, hairHeight 0-9, long 0/1, beard 0-9]}. Rerun after adding portraits.
Portraits that can't be read reliably are left out and keep the default look."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
GAME = Path(__file__).resolve().parents[1] / 'game'
hexc = lambda c: '#%02x%02x%02x' % tuple(int(max(0, min(255, v))) for v in c)
lum = lambda a: a @ np.array([.3, .59, .11])

def mask(im):
    a = np.asarray(im.convert('RGBA')).astype(np.float32)
    if (a[..., 3] < 40).mean() > .1: return a[..., :3], a[..., 3] > 180
    rgb = a[..., :3]; edge = np.concatenate([rgb[:6].reshape(-1, 3), rgb[:60, :6].reshape(-1, 3), rgb[:60, -6:].reshape(-1, 3)])
    if edge.std(0).max() > 14: return rgb, None      # busy background
    return rgb, np.abs(rgb - np.median(edge, 0)).max(-1) > 34

def look(f, share=0):
    rgb, m = mask(Image.open(f))
    if m is None: return None
    h, w = m.shape; width = m.sum(1); rows = np.where(width > w*.05)[0]
    if len(rows) < h*.5: return None
    top = rows[0]; span = slice(top+int(h*.22), top+int(h*.72)); neck = span.start+int(np.argmin(width[span])); H = neck-top
    if share: H = int(h*share); neck = top+H     # long hair hides the neck: use the usual head size
    if not h*.25 < H < h*.75: return None
    cx = int(np.mean([np.where(m[y])[0].mean() for y in range(top+H//3, top+2*H//3)])); fw = np.median(width[top+H//3:top+2*H//3])
    if not .4*H < fw < (1.9 if share else 1.5)*H: return None
    def patch(y0, y1, hw): 
        r = (slice(top+int(H*y0), top+int(H*y1)), slice(max(0, int(cx-fw*hw)), int(cx+fw*hw))); return rgb[r][m[r]]
    face = patch(.55, .78, .2)
    if len(face) < 80: return None
    L = lum(face); face = face[(L > np.percentile(L, 40)) & (L < np.percentile(L, 92))]; skin = np.median(face, 0)
    r, g, b = skin
    if not (r > g > b*.95 and 35 < lum(skin) < 235): return None
    hair = patch(.02, .13, .22); hl = lum(hair)
    if len(hair) < 30: return None
    hairc = np.median(hair, 0)
    col = rgb[top:neck, cx-6:cx+7].mean(1); near = np.abs(col-skin).max(1) < 42
    run = next((i for i in range(len(near)-5) if near[i:i+5].all()), int(H*.25)); tall = run/H
    if np.abs(hairc-skin).max() < 30: tall = 0            # shaved head
    def flank(a, b):
        r = slice(top+int(H*.72), top+int(H*1.0)); c = slice(max(0, int(cx+fw*a)), int(cx+fw*b)); px, on = rgb[r, c], m[r, c]
        return on.size and (on & (np.abs(px-hairc).max(-1) < 55)).mean() > .45
    long = tall > 0 and flank(-.56, -.36) and flank(.36, .56)
    chin = patch(.86, .95, .13); beard = np.clip((1-lum(np.median(chin, 0))/lum(skin)-.12)/.5, 0, 1) if len(chin) > 20 else 0
    # Studio light is bright; bring tones to the arena's range.
    return [hexc(skin*np.array([.9, .93, .84])), hexc(hairc*.9), int(np.clip((tall-.08)/.3*9, 0, 9)), int(long), int(round(beard*9))]

out = {}; files = sorted((GAME/'img/players').glob('*.webp'))
for f in files:
    try: v = look(f) or look(f, .5)
    except Exception as e: v = None
    if v: out[f.stem] = v
(GAME/'looks.json').write_text(json.dumps(out, separators=(',', ':')))
print(f'build-looks: {len(out)}/{len(files)} players matched')
