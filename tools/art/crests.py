"""Draws the original CBB LIVE team crests to game/img/court/<id>.webp.

One house design for every team: an angled badge with a ball seam, the team
abbreviation and the team's colors. No school marks are used or imitated."""
from playwright.sync_api import sync_playwright
from lib import GAME, browser, image, serve

JS = r'''async ()=>{
 const {current}=await import('./data.js')
 for(const [n,f] of [['Heavy','heavy'],['Anton','display']]){const x=new FontFace(n+'X','url(fonts/'+f+'.woff2)');await x.load();document.fonts.add(x)}
 const lum=h=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);return .3*r+.59*g+.11*b}
 return current.map(t=>{
  const S=384,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d')
  x.translate(S/2,S/2)
  const badge=k=>{const p=[[-150,-128],[128,-150],[172,-20],[118,142],[-10,172],[-140,132],[-172,4]];x.beginPath();p.forEach(([a,b],i)=>x[i?'lineTo':'moveTo'](a*k,b*k));x.closePath()}
  x.lineJoin='round'
  let trim=t.trim;if(Math.abs(lum(trim)-lum(t.color))<.22)trim=lum(t.color)>.5?'#101420':'#f5f2ea'
  badge(1);x.fillStyle='#0d1018';x.fill();x.lineWidth=22;x.strokeStyle='#f5f2ea';x.stroke()
  badge(.965);x.fillStyle=trim;x.fill()
  badge(.87);x.fillStyle=t.color;x.fill();x.save();x.clip()
  x.strokeStyle='#ffffff2e';x.lineWidth=9
  x.beginPath();x.arc(0,0,190,0,7);x.moveTo(-200,0);x.lineTo(200,0);x.moveTo(0,-200);x.lineTo(0,200);x.stroke()
  for(const s of [-1,1]){x.beginPath();x.arc(s*205,0,140,0,7);x.stroke()}
  const g=x.createLinearGradient(0,-150,0,150);g.addColorStop(0,'#ffffff30');g.addColorStop(.5,'#fff0');g.addColorStop(1,'#00000050');x.fillStyle=g;x.fillRect(-200,-200,400,400)
  x.restore()
  const n=t.abbr.length;let size=n>=5?132:n===4?150:n===3?186:216
  x.textAlign='center';x.textBaseline='middle'
  do{x.font=size+'px HeavyX';size-=4}while(x.measureText(t.abbr).width>268)
  x.lineWidth=26;x.strokeStyle='#0d1018';x.strokeText(t.abbr,-4,10);x.fillStyle='#fffdf6';x.fillText(t.abbr,-4,10)
  x.fillStyle=trim;x.beginPath();x.moveTo(-88,92);x.lineTo(84,78);x.lineTo(80,92);x.lineTo(-92,106);x.fill()
  return c.toDataURL('image/png')
 })
}'''
with sync_playwright() as p:
    b = browser(p); pg = b.new_page(); pg.goto(serve() + 'showcase.html')
    out = GAME / 'img/court'; out.mkdir(parents=True, exist_ok=True)
    for i, u in enumerate(pg.evaluate(JS)):
        image(u).save(out / f'{i}.webp', quality=88, method=6)
    print(i + 1, 'crests'); b.close()
