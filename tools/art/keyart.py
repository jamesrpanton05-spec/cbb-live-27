"""Renders the lobby key art and mode tiles from the engine: cover, today, eras, modes, trophy.
Key art uses an anonymous #27, never a real player's name or number."""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
from playwright.sync_api import sync_playwright
from lib import GAME, browser, hooked, image, serve
from scene import JS

RUN = 'const inp={x:0,z:0,sprint:false};for(let i=0;i<1500&&s.wait;i++)s.step(.01,inp);'
ANON = 'for(const t of s.sides)for(const p of t){p.card=null;p.pos="CBB LIVE"}s.sides[0].forEach((p,i)=>p.number=[27,5,3,44,20][i]);'
DUNK = RUN + ANON + '''const h=s.human;s.owner=h;h.angle=Math.PI/2-.12;s.beginShot(h,3.6,true);s.release(true);s.step(.01,inp);
 h.x=40.15;h.z=.35;h.y=3.35;h.pose='dunk';h.jump=.55;h.gait=.75;h.step=1.25;h.vx=9;h.angle=Math.PI/2-.12;s.flight.from=h
 s.ball.x=41.25;s.ball.y=11.55;s.ball.z=.75;s.ball.spin=.6
 let k=0;for(const p of s.sides.flat())if(p!==h){p.x=30-k*2.5;p.z=(k%2?-1:1)*(6+k);p.vx=5;p.gait=.6;p.step=k;k++}
 const d=s.sides[1][3];d.x=43.4;d.z=-3.4;d.angle=-1.3;d.guard=.8;d.gait=.2'''
FACE = RUN + ANON + '''const [a,b]=[s.sides[0],s.sides[1]];s.owner=a[0];s.ball.x=.9;s.ball.y=3;s.ball.z=.95
 const P=[[0,0,0],[-3.2,-2.2,.25],[3.2,-2.4,-.25],[-6,-5,.4],[6,-5,-.4]];a.forEach((p,i)=>{p.x=P[i][0];p.z=P[i][1];p.angle=P[i][2];p.vx=p.vz=0;p.gait=0;p.guard=i?.35:0})
 b.forEach((p,i)=>{p.x=-22+i*3;p.z=-18})'''
ERAS = RUN + ANON + '''const [a,b]=[s.sides[0][0],s.sides[1][0]];for(const p of s.sides.flat()){p.x=0;p.z=-20;p.vx=p.vz=p.gait=0}
 a.x=-2.1;a.z=0;a.angle=.75;b.x=2.1;b.z=0;b.angle=-.75;b.guard=.15;s.owner=a;s.ball.x=-.9;s.ball.y=2.6;s.ball.z=1.5'''
TROPHY = r'''async ()=>{
 const T=await import('./lib/three.module.min.js');const c=document.createElement('canvas');c.width=900;c.height=640
 const r=new T.WebGLRenderer({canvas:c,antialias:true,preserveDrawingBuffer:true});r.setSize(900,640,false);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.15
 const s=new T.Scene();s.background=new T.Color('#07090f')
 // Soft studio environment so the metal has something to reflect.
 const e=new T.Scene();const wall=(col,x,y,z,w,h)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(...col),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)}
 wall([9,7.5,5.5],-6,5,4,4,5);wall([6,3,1.4],7,1,2,2,8);wall([2,3,6],-7,-1,-4,3,8);wall([10,9.5,8.5],0,8,0,7,3);wall([.12,.1,.12],0,-6,0,30,30);wall([.1,.1,.14],0,0,-12,30,20)
 s.environment=new T.PMREMGenerator(r).fromScene(e,.03).texture
 const gold=new T.MeshStandardMaterial({color:'#f2b13e',metalness:1,roughness:.2}),dark=new T.MeshStandardMaterial({color:'#15181f',metalness:.3,roughness:.35}),orange=new T.MeshStandardMaterial({color:'#ff5b18',metalness:.35,roughness:.4})
 const add=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);s.add(o);return o}
 add(new T.CylinderGeometry(1.35,1.5,.55,8),dark,0,-2.3);add(new T.CylinderGeometry(1.28,1.28,.12,8),orange,0,-1.97)
 add(new T.LatheGeometry([[.95,-1.9],[.6,-1.75],[.28,-1.3],[.2,-.7],[.3,-.25],[.75,.05],[1.12,.5],[1.24,1.05],[1.16,1.1],[1.02,.6],[.6,.25],[0,.2]].map(p=>new T.Vector2(...p)),64),gold)
 const ball=add(new T.SphereGeometry(.98,48,32),gold,0,1.5)
 const seam=new T.MeshStandardMaterial({color:'#5b3208',metalness:.8,roughness:.45})
 for(const [a,b] of [[0,0],[Math.PI/2,0],[0,Math.PI/2]]){const o=add(new T.TorusGeometry(.985,.022,8,80),seam,0,1.5);o.rotation.set(a,b+.35,.2)}
 for(const k of [-1,1]){const h=add(new T.TorusGeometry(.62,.07,12,40,Math.PI*1.15),gold,k*1.2,.35);h.rotation.z=k===1?-1.7:1.7-Math.PI*.15}
 const cam=new T.PerspectiveCamera(34,900/640,.1,50);cam.position.set(1.4,.9,9.2);cam.lookAt(0,-.05,0);r.render(s,cam)
 return c.toDataURL('image/png')
}'''

def grade(im, contrast=1.1, color=1.12): return ImageEnhance.Color(ImageEnhance.Contrast(im).enhance(contrast)).enhance(color)
def save(im, name, q=82): im.convert('RGB').save(GAME / f'img/{name}.webp', quality=q, method=6)

def cover(im):
    w, h = im.size; im = grade(im)
    x = np.linspace(0, 1, w)[None, :, None]; y = np.linspace(0, 1, h)[:, None, None]
    base = np.asarray(im).astype(np.float32)
    # Orange slash with a halftone edge behind the logo side, fading into the render.
    m = Image.new('L', (w, h)); d = ImageDraw.Draw(m)
    d.polygon([(int(w*.30), h), (int(w*.50), 0), (int(w*.585), 0), (int(w*.40), h)], fill=255)
    d.polygon([(int(w*.43), h), (int(w*.615), 0), (int(w*.628), 0), (int(w*.447), h)], fill=200)
    yy, xx = np.mgrid[0:h, 0:w]; dots = (np.sin(xx*.42)*np.sin(yy*.42) > -.1 + .9*np.abs(np.linspace(-1, 1, h))[:, None]).astype(np.float32)
    slash = np.asarray(m.filter(ImageFilter.GaussianBlur(1.2)))[..., None]/255*(.62+.38*dots[..., None])
    lum = base.mean(2, keepdims=True)/255
    fade = np.clip((x-.30)/.26, 0, 1); fade = fade*fade*(3-2*fade)
    out = base*(.10+.90*fade)+np.array([9, 10, 14])*(1-fade)
    out = out*(1-slash*.55)+np.array([255, 91, 24])*slash*(.42+.5*lum)
    out *= 1-.45*np.clip((y-.62)/.38, 0, 1)
    out += np.random.default_rng(27).normal(0, 3.2, (h, w, 1))
    return Image.fromarray(np.clip(out, 0, 255).astype('uint8'))

with sync_playwright() as p:
    b = browser(p); base = serve()
    def shot(size, cams, setup, home=0, away=12, kind=0):
        pg = b.new_page(viewport={'width': size[0], 'height': size[1]}); hooked(pg); pg.goto(base)
        out = [image(u) for u in pg.evaluate(JS, dict(home=home, away=away, kind=kind, cams=cams, setup=setup))]; pg.close(); return out
    a, hoop = shot((1672, 941), [[36.2, 4.4, 10.8, 37.3, 8.0, 0, 50], [36.9, 7.3, 4.6, 41.6, 10.3, .1, 44]], DUNK)
    save(cover(a), 'cover'); save(grade(hoop).resize((1100, 619)), 'modes')
    save(grade(shot((1280, 800), [[0, 4.4, 11.5, 0, 4.6, 0, 44]], FACE)[0]), 'today')
    e = grade(shot((1280, 800), [[0, 4.9, 8.6, 0, 5.2, 0, 44]], ERAS, home=60, away=0, kind=1)[0])
    g = np.asarray(e.convert('L')).astype(np.float32)[..., None]/255*np.array([255, 214, 160]); n = np.asarray(e).astype(np.float32)
    mask = np.clip((np.arange(e.width)-e.width*.5)/14+.5, 0, 1)[None, :, None]
    save(Image.fromarray((g*(1-mask)+n*mask).astype('uint8')), 'eras')
    pg = b.new_page(); pg.goto(base); t = image(pg.evaluate(TROPHY)); save(t, 'trophy'); b.close()
