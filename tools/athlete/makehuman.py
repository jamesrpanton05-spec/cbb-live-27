"""Reads the CC0 MakeHuman character library as packaged in the npm package ara3d-data 1.4.0.
Get it with `npm pack ara3d-data@1.4.0`, unpack it, and set MH_ASSETS to package/assets/."""
import gzip,json,os,struct,numpy as np
A=os.environ.get('MH_ASSETS','/home/claude/src/ara/package/assets/').rstrip('/')+'/'
def pack(f):
    b=gzip.decompress(open(A+f,'rb').read());n=struct.unpack('<I',b[4:8])[0];h=json.loads(b[8:8+n]);o=8+n;o+=-o%4
    T={'Uint32Array':'<u4','Float32Array':'<f4','Uint8Array':'u1','Uint16Array':'<u2','Int16Array':'<i2','Int32Array':'<i4','Int8Array':'i1'}
    return h['meta'],{a['name']:np.frombuffer(b,T[a['type']],a['length'],o+a['offset']) for a in h['arrays']},(o,len(b),h['arrays'])
_bm,_b,_=pack('base.pack');BASE=_b['positions'].reshape(-1,3).astype(np.float64)
_tm,_t,_=pack('targets.pack')
def target(n):
    o,l,s=_tm['targets'][n];g=lambda c:np.cumsum(_t[c+'lo'][o:o+l].astype(np.uint16)|(_t[c+'hi'][o:o+l].astype(np.uint16)<<8),dtype=np.uint16).view(np.int16).astype(float)*s
    return np.cumsum(_t['idx'][o:o+l].astype(int)),np.stack([g('x'),g('y'),g('z')],1)
def shape(d):
    v=BASE.copy()
    for n,w in d.items():
        i,x=target(n);np.add.at(v,i,x*w)
    return v
def athlete(afr=.5,cau=.35,asi=.15,muscle=.8,weight=.3,height=.75,extra={}):
    d={}
    for r,w in (('african',afr),('caucasian',cau),('asian',asi)): d[f'macrodetails/{r}-male-young']=w
    for m,mw in (('maxmuscle',muscle),('averagemuscle',1-muscle)):
        for k,kw in (('minweight',weight),('averageweight',1-weight)):
            d[f'macrodetails/universal-male-young-{m}-{k}']=mw*kw
            d[f'macrodetails/height/male-young-{m}-{k}-maxheight']=mw*kw*height
    d.update(extra);return shape(d)
def fit(f,V):
    m,a,_=pack('proxies/'+f+'.pack');r=a['refs'].reshape(-1,3).astype(int);w=a['weights'].reshape(-1,3);o=a['offsets'].reshape(-1,3).astype(float)
    s=[abs(V[p][k]-V[q][k])/d for k,(p,q,d) in enumerate(m['scale'])]
    return m,a,(V[r]*w[...,None]).sum(1)+o*np.array(s)
def tris(sizes,fv,fu):
    if sizes is None: sizes=np.full(len(fv)//4,4)
    o=np.r_[0,np.cumsum(sizes.astype(int))][:-1];g=lambda a,k:a[o[sizes>k[-1]][:,None]+np.array(k)]
    return np.concatenate([g(fv,[0,1,2]),g(fv,[0,2,3])]).astype(int),np.concatenate([g(fu,[0,1,2]),g(fu,[0,2,3])]).astype(int)
__all__=[k for k in dir() if not k.startswith('__')]
