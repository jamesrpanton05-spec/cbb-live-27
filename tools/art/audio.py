"""Synthesizes every CBB LIVE sound file from scratch: crowd bed, cheer, chant, four instrumentals."""
import subprocess, tempfile, wave
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100; OUT = Path(__file__).resolve().parents[2] / 'game/audio'; rng = np.random.default_rng(27)
def bp(x, lo, hi, n=2): return sosfilt(butter(n, [lo, hi], 'band', fs=SR, output='sos'), x, axis=0)
def lp(x, f, n=2): return sosfilt(butter(n, f, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, f, n=2): return sosfilt(butter(n, f, 'high', fs=SR, output='sos'), x, axis=0)
def write(name, x, kbps=112):
    x = np.tanh(x/np.abs(x).max()*1.25)*.86
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        w = wave.open(t.name, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', t.name, '-b:a', f'{kbps}k', '-map_metadata', '-1', str(OUT/f'{name}.mp3')], check=True)
    print(name, round(len(x)/SR, 1), 's')

def smooth(n, hz): # slow random curve, 0..1
    k = max(4, int(n/SR*hz)+3); return np.interp(np.linspace(0, k-1, n), np.arange(k), rng.random(k))
def voices(sec, count, f0=(110, 330), vowel=((700, 1150), (550, 950), (450, 850)), length=(.5, 1.8), rise=0):
    """Many short sung-vowel voices: pulse trains through two formants, panned across the stands."""
    n = int(sec*SR); out = np.zeros((n, 2))
    for form in vowel:
        bus = np.zeros((n, 2))
        for _ in range(count//len(vowel)):
            d = int(rng.uniform(*length)*SR); s = rng.integers(0, max(1, n-d)); f = rng.uniform(*f0)
            t = np.arange(d)/SR; fr = f*(1+rise*np.minimum(t/.4, 1)+.02*np.sin(2*np.pi*rng.uniform(4, 6)*t+rng.random()*6))
            ph = np.cumsum(fr)/SR; v = (2*(ph % 1)-1)*np.sin(np.pi*np.arange(d)/d)**.7
            pan = rng.random(); bus[s:s+d, 0] += v*np.sqrt(1-pan)*rng.uniform(.3, 1); bus[s:s+d, 1] += v*np.sqrt(pan)*rng.uniform(.3, 1)
        out += bp(bus, form[0]*.8, form[0]*1.25)+.55*bp(bus, form[1]*.85, form[1]*1.2)+.12*bp(bus, 2300, 3100)
    return out/np.abs(out).max()
def hall(x, sec=1.5):
    n = int(sec*SR); ir = rng.normal(size=(n, 2))*np.exp(-np.arange(n)/SR*4.2)[:, None]; ir = lp(ir, 4200); ir /= np.sqrt((ir**2).sum(0))
    wet = np.stack([fftconvolve(x[:, i], ir[:, i])[:len(x)] for i in (0, 1)], 1); return .55*x+.6*wet
def noise(sec): return rng.normal(size=(int(sec*SR), 2))
def loopable(x, f=1.0):
    k = int(f*SR); r = np.linspace(0, 1, k)[:, None]; y = x[:-k].copy(); y[:k] = y[:k]*np.sqrt(r)+x[-k:]*np.sqrt(1-r); return y
def claps(sec, rate):
    n = int(sec*SR); x = np.zeros((n, 2)); burst = np.exp(-np.arange(900)/130)
    for s in rng.integers(0, n-900, int(sec*rate)): x[s:s+900, rng.integers(0, 2)] += rng.normal(size=900)*burst*rng.random()
    return bp(x, 900, 5200)/2.2

def bed():
    L = 17; x = .5*hall(voices(L, 700))+.16*bp(noise(L), 250, 1400)/.3*(.7+.3*smooth(L*SR, 1.5))[:, None]+.05*claps(L, 90); write('bed', loopable(x))
def cheer():
    L = 13; n = L*SR; env = np.minimum(np.arange(n)/SR/.35, 1)*(.55+.45*np.exp(-np.arange(n)/SR/5))
    x = hall(voices(L, 1300, (170, 520), ((800, 1250), (650, 1080), (900, 1500)), (.6, 2.4), .25))+.22*bp(noise(L), 600, 3800)+.35*claps(L, 420); write('cheer', x*env[:, None])
def chant(): # Two-syllable crowd chant with a stomp, stomp, clap under it
    L = 8.4; n = int(L*SR); x = .12*voices(L, 200); beat = 1.05
    for b in range(8):
        s = int(b*beat*SR)
        for off, f, v in ((0, (150, 260), .42), (.42, (190, 330), .5)):
            seg = voices(v, 90, f, ((600, 1000), (420, 1900)), (v*.8, v*.98)); a = s+int(off*SR); m = min(len(seg), n-a)
            if m > 0: x[a:a+m] += seg[:m]*.8
        for off, kind in ((0, 0), (.26, 0), (.52, 1)):
            a = s+int(off*SR); m = min(9000, n-a)
            if m > 0: x[a:a+m] += (claps(9000/SR, 3000)[:m]*np.exp(-np.arange(m)/2600)[:, None]*.6) if kind else (np.sin(2*np.pi*62*np.arange(m)/SR)*np.exp(-np.arange(m)/3000))[:, None]*.6
    write('chant', hall(x, 1.1))

def midi(m): return 440*2**((m-69)/12)
def track(name, bpm, root, prog, bars, lead, swing=0, four=False, bright=1.0):
    q = 60/bpm; total = int((bars*4*q+1.5)*SR); mix = np.zeros((total, 2)); duck = np.ones(total)
    def put(x, t, g=1, pan=.5):
        a = int(t*SR); m = min(len(x), total-a)
        if m > 0: mix[a:a+m] += x[:m, None]*g*np.array([np.sqrt(1-pan), np.sqrt(pan)])*1.4
    T = lambda s: np.arange(int(s*SR))/SR
    kick = np.sin(2*np.pi*(48*T(.4)+26*(1-np.exp(-T(.4)*32))))*np.exp(-T(.4)*8); clk = rng.normal(size=300)*np.exp(-np.arange(300)/50); kick[:300] += .25*clk
    clap = bp(rng.normal(size=int(.25*SR)), 900, 6000)*np.exp(-T(.25)*22); hat = hp(rng.normal(size=int(.08*SR)), 7500)*np.exp(-T(.08)*70); ohat = hp(rng.normal(size=int(.3*SR)), 7000)*np.exp(-T(.3)*14)
    def saw(f, s, cut, det=.006): t = T(s); return lp(sum(2*((f*(1+d)*t+p) % 1)-1 for d, p in ((-det, .1), (0, .4), (det, .8)))/3, cut)
    def bass(f, s): t = T(s); return np.tanh(2.2*np.sin(2*np.pi*f*t))*np.minimum(1, (s-t)*30)*np.minimum(1, t*200)
    def pluck(f, s, cut): t = T(s); return saw(f, s, cut, .003)*np.exp(-t*7)
    st = q/4
    for bar in range(bars):
        t0 = bar*4*q; sec = bar/bars; full = .12 <= sec < .5 or .58 <= sec < .94; c = prog[bar % len(prog)]
        chord = [root+12+c+i for i in ((0, 3, 7, 10) if c in (0, 5, 7) else (0, 4, 7, 11))]
        for n in chord:
            pad = saw(midi(n), 4*q, 900*bright+500*np.sin(sec*6)**2)*np.minimum(1, np.minimum(T(4*q)*6, (4*q-T(4*q))*6)); put(pad, t0, .055, .25+.5*((n*7) % 5)/4)
        ks = [0, 4, 8, 12] if four else [[0, 6, 10], [0, 3, 10, 14]][bar % 2]
        if full or sec < .12 and bar % 2:
            for k in ks: put(kick, t0+k*st, .85); a = int((t0+k*st)*SR); m = min(9000, total-a); duck[a:a+m] = np.minimum(duck[a:a+m], .45+.55*np.linspace(0, 1, m))
        if full:
            for k in (4, 12): put(clap, t0+k*st, .42)
            for k in range(16):
                if k % 2 == 0 or rng.random() < .35: put(hat, t0+(k+(swing if k % 2 else 0))*st, .16+.1*(k % 4 == 2), .62)
            put(ohat, t0+14*st, .13, .4)
            for k, l, o in ((0, 3, 0), (3, 2, 0), (6, 3, 0), (10, 2, 12), (12, 3, 0)): put(bass(midi(root-12+c+o), l*st*.95), t0+k*st, .34)
        if sec >= .2:
            for k, deg in lead[bar % len(lead)]: put(pluck(midi(root+24+deg), .55, 3200*bright), t0+k*st, .2, .5+.3*np.sin(k+bar)); put(pluck(midi(root+24+deg), .5, 2000), t0+(k+3)*st, .07, .8 if k % 2 else .2)
        if bar % 8 == 7: r = T(2*q); put(hp(rng.normal(size=len(r)), 2500)*(r/r[-1])**2, t0+2*q, .11)
    mix = mix*(.35+.65*duck[:, None]); mix = .9*mix+.18*hall(mix, 1.0); f = int(1.5*SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]; write(name, mix, 128)

OUT.mkdir(parents=True, exist_ok=True); bed(); cheer(); chant()
track('afterhours', 142, 45, [0, 0, -4, -2], 40, [[(0, 0), (3, 3), (6, 7), (10, 10), (14, 7)], [(0, 12), (4, 10), (7, 7), (11, 3)], [(0, 8), (3, 7), (6, 3), (12, 0)], [(2, 5), (6, 7), (10, 3)]])
track('pressure', 130, 43, [0, -4, 5, 7], 36, [[(0, 7), (2, 7), (5, 10), (8, 12)], [(0, 8), (6, 7), (12, 3)], [(0, 5), (3, 8), (8, 12), (14, 10)], [(0, 7), (4, 11), (8, 14)]], four=True, bright=1.25)
track('blacktop', 148, 41, [0, 0, 5, -2], 40, [[(0, 0), (6, 0), (8, 3), (14, 5)], [(2, 7), (8, 5), (11, 3)], [(0, 12), (6, 8), (12, 5)], [(0, 10), (4, 5), (10, 2)]], swing=.18, bright=.85)
track('northend', 114, 46, [0, -5, -4, -2], 32, [[(0, 12), (4, 10), (8, 7)], [(2, 7), (6, 3), (12, 2)], [(0, 3), (4, 7), (10, 8)], [(0, 10), (8, 14)]], swing=.24, bright=.75)
