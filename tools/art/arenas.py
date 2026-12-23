"""Renders every venue backdrop from the game's own 3D engine to game/img/arenas/<n>.webp
(0-47 home courts, 48 neutral site, 49 national finals), plus img/stands.webp."""
import sys
from playwright.sync_api import sync_playwright
from lib import GAME, browser, hooked, image, serve
from scene import JS

def main(only=None):
    jobs = [(i, i, 0) for i in range(48)] + [(48, 0, 1), (49, 0, 2)]
    cam = [-41, 23, 21, 9, 3.4, -6.5, 60]
    with sync_playwright() as p:
        b = browser(p); base = serve(); (GAME / 'img/arenas').mkdir(parents=True, exist_ok=True)
        for n, home, kind in jobs:
            if only and n not in only: continue
            pg = b.new_page(viewport={'width': 1200, 'height': 720}); hooked(pg); pg.goto(base)
            cams = [cam] + ([[0, 13, 4, 0, 14, -40, 50]] if n == 48 else [])
            out = pg.evaluate(JS, dict(home=home, away=12 if home != 12 else 0, kind=kind, cams=cams, setup=''))
            image(out[0]).save(GAME / f'img/arenas/{n}.webp', quality=74, method=6)
            if n == 48: image(out[1]).crop((0, 90, 1200, 560)).save(GAME / 'img/stands.webp', quality=72, method=6)
            pg.close(); print(n, end=' ', flush=True)
        b.close()
if __name__ == '__main__': main({int(x) for x in sys.argv[1:]} or None)
