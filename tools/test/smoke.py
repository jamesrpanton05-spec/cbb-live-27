"""Headless smoke test: every screen, every mode, a real shot, full simulated games. Exits 1 on any error.
Usage: python3 tools/test/smoke.py [--url https://...] [--shots DIR]"""
import argparse, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from lib import browser, serve
a = argparse.ArgumentParser(); a.add_argument('--url'); a.add_argument('--shots'); a = a.parse_args()
base = a.url or serve(); errors = []; external = set()
GAMES = r'''async n=>{
 const {Match}=await import('./sim.js');const {teams,defaultSettings}=await import('./data.js');const {ready}=await import('./players.js');await ready
 const {venue}=await import('./venues.js');const out=[]
 for(let k=0;k<n;k++){
  const A=teams[k*7%48],B=teams[(k*7+12)%48],s=new Match(A,B,{...defaultSettings,minutes:5},0,()=>{});s.venue=venue(A,0);s.attendance=1
  let t=0,ends=0,held=0
  while(t++<400000){
   const o=s.off===0&&s.owner===s.human,q=s.charge
   if(o&&!q&&s.phase==='play'&&s.clock<18-(t%7))s.press('shoot',{x:0,z:0})
   if(q&&!s.off&&q.t>=q.ideal)s.lift()
   const far=s.human.x*s.d<26
   s.step(.01,{x:o&&far?.8*s.d:0,z:o?.25*Math.sin(t/90):0,sprint:false})
   const b=s.ball;if(![b.x,b.y,b.z].every(Number.isFinite))throw Error('ball position lost')
   if(s.end==='final')break
   if(s.end){ends++;s.resumeHalf()}
  }
  out.push([A.abbr,s.stats[0].score,B.abbr,s.stats[1].score,s.end])
 }
 return out}'''
with sync_playwright() as p:
    b = browser(p)
    def page(w, h, **k):
        pg = b.new_context(viewport={'width': w, 'height': h}, **k).new_page()
        pg.on('pageerror', lambda e: errors.append('page error: ' + str(e)))
        pg.on('console', lambda m: errors.append('console: ' + m.text) if m.type == 'error' else None)
        pg.on('response', lambda r: errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        pg.on('request', lambda r: external.add(r.url) if r.url.startswith('http') and not r.url.startswith(base) else None)
        pg.goto(base); pg.wait_for_timeout(1200); return pg
    n = [0]
    def snap(pg, name):
        if a.shots: Path(a.shots).mkdir(parents=True, exist_ok=True); n[0] += 1; pg.screenshot(path=f'{a.shots}/{n[0]:02d}-{name}.jpg', type='jpeg', timeout=120000)
    pg = page(1280, 720); act = lambda s: pg.click(f'[data-action={s}]', timeout=60000)
    snap(pg, 'lobby'); pg.click('[data-action=mode][data-index="0"]'); pg.wait_for_timeout(700); snap(pg, 'setup')
    act('forecast'); pg.wait_for_timeout(500); snap(pg, 'forecast'); act('close')
    act('lineup0'); pg.wait_for_timeout(700); snap(pg, 'roster'); pg.click('[data-action=detail]'); pg.wait_for_timeout(300); snap(pg, 'card'); act('close'); act('sources'); act('close'); act('back')
    for kind in range(4):
        pg.click(f'[data-action=setCourt][data-index="{kind}"]'); act('go'); pg.wait_for_selector('#scene canvas', timeout=90000); pg.wait_for_timeout(1500)
        if kind == 0:
            pg.wait_for_function("document.querySelector('.matchIntro')?.hidden&&document.querySelector('#shot').textContent!==''", timeout=120000); pg.wait_for_timeout(6000)
            pg.keyboard.down('d'); pg.wait_for_timeout(1500); pg.keyboard.down('j'); pg.wait_for_timeout(600); snap(pg, 'shot'); pg.keyboard.up('j'); pg.keyboard.up('d'); pg.wait_for_timeout(2500)
        snap(pg, f'court{kind}'); pg.keyboard.press('Escape'); pg.wait_for_timeout(600); act('quit'); pg.wait_for_timeout(300)
        if pg.locator('[data-action=leave]').count(): act('leave')
        pg.wait_for_timeout(500)
    act('back')
    # Matchups: random by default, favorite is always home, hand-picked teams stay
    home = lambda: pg.eval_on_selector_all('.teamtile', 'e=>e.map(x=>x.dataset.abbr)')
    def visits(mode, n):
        out = []
        for _ in range(n): pg.reload(); pg.wait_for_timeout(350); pg.click(f'[data-action=mode][data-index="{mode}"]'); pg.wait_for_timeout(120); out.append(home())
        return out
    for mode in (0, 1):
        v = visits(mode, 8)
        if len({x[0] for x in v}) < 3 or any(x[0] == x[1] for x in v): errors.append(f'mode {mode} is not random: {v}')
    fav = home()[0]; pg.click(f'[data-action=favorite][data-school="{fav}"]')
    for mode in (0, 1):
        v = visits(mode, 6)
        if {x[0] for x in v} != {fav} or any(x[1] == fav for x in v): errors.append(f'favorite {fav} not home in mode {mode}: {v}')
    print('favorite', fav, 'era opponents', [x[1] for x in v]); snap(pg, 'favorite')
    act('team1'); pg.click('.picker >> nth=3'); a1 = home(); act('back'); pg.click('[data-action=mode][data-index="1"]'); pg.wait_for_timeout(200)
    if home() != a1: errors.append('hand-picked matchup was lost')
    act('lineup0'); pg.wait_for_timeout(300); snap(pg, 'favorite-roster'); act('favorite'); act('back')
    if pg.evaluate("localStorage.getItem('cbbLive.1.favorite')") != 'null': errors.append('favorite not removed')
    act('back'); pg.click('[data-action=mode][data-index="1"]'); pg.wait_for_timeout(500); snap(pg, 'era'); act('back')
    pg.click('[data-action=mode][data-index="2"]'); pg.wait_for_timeout(500); snap(pg, 'bracket'); act('back')
    pg.click('[data-action=mode][data-index="3"]'); pg.wait_for_selector('#scene canvas', timeout=90000); pg.wait_for_timeout(2500); snap(pg, 'shootaround')
    m = page(390, 844, has_touch=True, is_mobile=True); snap(m, 'phone'); m.click('[data-action=mode][data-index="0"]'); m.wait_for_timeout(700); snap(m, 'phone-setup')
    assets = m.evaluate("async()=>{const u=[];const {arenas,portraits}=await import('./assets.js');for(const i of arenas)u.push('img/arenas/'+i+'.webp');for(const x of portraits)u.push('img/players/'+x+'.webp');for(let i=0;i<48;i++)u.push('img/court/'+i+'.webp');for(const a of ['2111','3022','438','afterhours'])u.push('audio/'+a+'.mp3');return (await Promise.all(u.map(async x=>[x,(await fetch(x)).status]))).filter(x=>x[1]!==200)}")
    errors += [f'missing {x}' for x in assets]
    games = m.evaluate(GAMES, 6)
    for g in games:
        print('full game', *g)
        if g[4] != 'final' or g[1] + g[3] < 10: errors.append(f'game did not finish or nobody scored: {g}')
    b.close()
print('external requests:', external or 'none')
print('\n'.join(errors) or 'smoke test passed'); sys.exit(bool(errors))
