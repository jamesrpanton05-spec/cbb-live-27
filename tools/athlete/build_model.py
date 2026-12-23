"""Builds game/athlete9.bin: the Version 9 basketball player.

One adult male athletic body with four head shapes, a jersey and shorts cut from the same surface,
high-top sneakers with socks, eyes and seven hairstyles, all skinned to a 23-bone skeleton.
Everything comes from MakeHuman's CC0 library. Skin under the uniform is not included."""
import sys; from pathlib import Path
import cv2
from makehuman import *
from makehuman import _bm,_b
from simplify import simplify
GAME=Path(__file__).resolve().parents[2]/'game'
NB=13380
B=['hips','spine','chest','neck','head']+[p+s for s in 'LR' for p in ('cla','arm','fore','hand','fing')]+[p+s for s in 'LR' for p in ('thigh','shin','foot','toe')]
PAR=dict(spine='hips',chest='spine',neck='chest',head='neck');
for s in 'LR': PAR.update({'cla'+s:'chest','arm'+s:'cla'+s,'fore'+s:'arm'+s,'hand'+s:'fore'+s,'fing'+s:'hand'+s,'thigh'+s:'hips','shin'+s:'thigh'+s,'foot'+s:'shin'+s,'toe'+s:'foot'+s})
def bone_of(n):
    b,_,s=n.partition('.')
    for k,v in (('root','hips'),('pelvis','hips'),('spine05','hips'),('spine04','spine'),('spine03','spine'),('spine02','chest'),('spine01','chest'),('breast','chest'),('neck','neck')):
        if b.startswith(k): return v
    for k,v in (('clavicle','cla'),('shoulder','cla'),('upperarm','arm'),('lowerarm','fore'),('wrist','hand'),('metacarpal','hand'),('finger1','hand'),('finger','fing'),('upperleg','thigh'),('lowerleg','shin'),('foot','foot'),('toe','toe')):
        if b.startswith(k): return v+s
    return 'head'
HEAD={'hips':'root','spine':'spine04','chest':'spine02','neck':'neck01','head':'head'}
for s in 'LR':
    for k,v in (('cla','clavicle'),('arm','upperarm01'),('fore','lowerarm01'),('hand','wrist'),('fing','finger3-1'),('thigh','upperleg01'),('shin','lowerleg01'),('foot','foot'),('toe','toe3-1')): HEAD[k+s]=v+'.'+s
bones=_bm['bones'];mapb=np.array([B.index(bone_of(b['name'])) for b in bones])
W=np.zeros((len(BASE),len(B)))
o=_b['wOff'].astype(int);vi=np.repeat(np.arange(len(BASE)),np.diff(o));np.add.at(W,(vi,mapb[_b['wBone']]),_b['wVal']);W/=np.maximum(W.sum(1,keepdims=True),1e-9)

fit_={'armslegs/l-lowerleg-muscle-incr':.35,'armslegs/r-lowerleg-muscle-incr':.35,'torso/torso-vshape-incr':.35}
have=lambda d:{k:v for k,v in d.items() if k in _tm_t}
from makehuman import _tm; _tm_t=_tm['targets']
FACE=[dict(afr=.78,cau=.12,asi=.10),dict(afr=.5,cau=.38,asi=.12),dict(afr=.06,cau=.9,asi=.04),dict(afr=.12,cau=.25,asi=.63)]
EXTRA=[{'head/head-square':.35,'chin/chin-width-incr':.25},{'head/head-oval':.5},{'chin/chin-width-incr':.3,'nose/nose-width1-decr':.2},{'head/head-round':.3}]
base=athlete(.4,.45,.15,extra=have(fit_));low=base[:NB,1].min();K=6.38/(base[:NB,1].max()-low)
norm=lambda V:(V-np.array([0,low,0]))*K
V=norm(base)
variants=[]
for f,e in zip(FACE,EXTRA):
    X=norm(athlete(**f,extra=have({**fit_,**e})));w=np.clip(W[:,B.index('head')]+.0*W[:,3],0,1)[:,None]
    neckshift=0;variants.append(V*(1-w)+X*w)
jn=lambda k,Y:Y[np.array(_bm['joints'][next(b['head'] for b in bones if b['name']==HEAD[k])])].mean(0)
J=np.array([jn(k,V) for k in B]); j=lambda k:J[B.index(k)]
print({k:np.round(j(k),2).tolist() for k in ('hips','spine','chest','neck','head','armL','foreL','handL','thighL','shinL','footL','toeL')})

T,TU=tris(None,_b['faceVerts'],_b['faceUVs']);k=(T<NB).all(1);T,TU=T[k],TU[k];UV=_b['uvs'].reshape(-1,2)
def normals(P,T):
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);N=np.zeros_like(P)
    for i in range(3): np.add.at(N,T[:,i],n)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
def smooth(X,T,it,mask=None,lam=.6):
    e=np.unique(np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1),axis=0);X=X.copy()
    for _ in range(it):
        S=np.zeros_like(X);c=np.zeros(len(X));np.add.at(S,e[:,0],X[e[:,1]]);np.add.at(S,e[:,1],X[e[:,0]]);np.add.at(c,e[:,0],1);np.add.at(c,e[:,1],1);ok=c>0
        Y=X.copy();Y[ok]=X[ok]*(1-lam)+lam*S[ok]/c[ok,None]
        X=Y if mask is None else np.where(mask[:,None],Y,X)
    return X
P=V[:NB];w=W[:NB];N=normals(P,T)
idx={b:i for i,b in enumerate(B)};armw=sum(w[:,idx[a+s]] for a in ('arm','fore','hand','fing') for s in 'LR');headw=w[:,idx['head']]
shy=j('armL')[1];hipy=j('thighL')[1];waist=hipy+.36;knee=j('shinL')[1];hem=knee+.30
C=np.array([0,j('neck')[1],j('neck')[2]])
torso=np.abs(P[:,0])<.35;crotch=P[torso&(P[:,1]>knee+.8)&(P[:,1]<hipy+.2),1].min()
print('waist %.2f hem %.2f knee %.2f crotch %.2f shoulder %.2f'%(waist,hem,knee,crotch,shy))
# ---- jersey: hangs straight from the chest
jm=(armw<.93)&(headw<.4)&(P[:,1]>waist-.42)
Js=smooth(P+N*.055,T,6,jm)
cz=np.interp(P[:,1],[waist-.4,waist+.6,shy],[j('hips')[2],j('spine')[2],j('chest')[2]])
def hang(X,axisx,axisz,top,fr,ease,cond):
    th=np.arctan2(X[:,0]-axisx,X[:,2]-axisz);r=np.hypot(X[:,0]-axisx,X[:,2]-axisz);bins=48;q=((th/np.pi+1)*bins/2).astype(int)%bins
    band=cond&(np.abs(X[:,1]-top)<.16);R=np.array([r[band&(q==b)].max() if (band&(q==b)).any() else 0 for b in range(bins)])
    for _ in range(60):
        z=R==0
        if not z.any(): break
        R=np.where(z,np.maximum(np.roll(R,1),np.roll(R,-1)),R)
    for _ in range(3): R=(np.roll(R,1)+2*R+np.roll(R,-1))/4
    want=np.interp(((th/np.pi+1)*bins/2-.5)%bins,np.arange(-1,bins+1),np.r_[R[-1],R,R[0]])
    m=cond&(X[:,1]<top);g=np.maximum(r+ease,want*fr(X[:,1]));s=np.where(m,g/np.maximum(r,1e-6),1);Y=X.copy();Y[:,0]=axisx+(X[:,0]-axisx)*s;Y[:,2]=axisz+(X[:,2]-axisz)*s;return Y
chesty=shy-.52
Js=hang(Js,0*cz,cz,chesty,lambda y:np.interp(y,[waist-.3,waist+.25,chesty],[.80,.86,.97]),.0,jm&(armw<.5))
Js=smooth(Js,T,3,jm)
# ---- shorts: a loose tube round each thigh, waistband on the hips
legw=w[:,idx['thighL']]+w[:,idx['thighR']]
sm=(P[:,1]<waist+.16)&(P[:,1]>hem-.25)&(armw<.1)
S=smooth(P+N*.085,T,5,sm)
for s in 'LR':
    a,b=j('thigh'+s),j('shin'+s);t=np.clip((P[:,1]-a[1])/(b[1]-a[1]),-.2,1.2);ax=a+(b-a)*t[:,None]
    c=sm&(np.sign(P[:,0])==np.sign(a[0]))&(P[:,1]<crotch+.35)
    S=np.where(c[:,None],hang(S,ax[:,0],ax[:,2],crotch-.05,lambda y:np.interp(y,[hem-.2,crotch],[1.13,1.02]),.04,c),S)
S[:,0]=np.where(sm&(P[:,1]<crotch),np.sign(P[:,0])*np.maximum(np.abs(S[:,0]),.02),S[:,0])
S=smooth(S,T,5,sm)
def pick(mask): k=mask[T].all(1);return T[k],TU[k]
tj,_x=pick(jm&(P[:,1]>waist-.2));ts,_x=pick(sm)
# ---- skin: drop what the uniform and shoes always cover
armN=np.array([.92,.25,0]);side=np.sign(P[:,0])
d_arm=((P-np.stack([side*abs(j('armL')[0]),np.full(NB,shy),np.full(NB,j('armL')[2])],1))*np.stack([side*armN[0],np.full(NB,armN[1]),np.zeros(NB)],1)).sum(1)
NECK=(C+np.array([0,.10,.17]),np.array([.46,.50,.44]));d_neck=np.linalg.norm((P-NECK[0])/NECK[1],axis=1)
covered=(P[:,1]>hem+.22)&(P[:,1]<shy+.35)&(armw<.6)&((P[:,1]<chesty-.35)|((d_arm<-.24)&(d_neck>1.32)))
ankle=j('footL')[1]+.05;covered|=P[:,1]<ankle+.0
kk=~covered[T].all(1);tb,tbu=T[kk],TU[kk]
parts={}
def weld(tri,tuv,uv):
    key=tri.reshape(-1).astype(np.int64)*1000003+(tuv.reshape(-1) if tuv is not None else 0);u,first,inv=np.unique(key,return_index=True,return_inverse=True)
    return tri.reshape(-1)[first],(uv[tuv.reshape(-1)[first]] if tuv is not None else None),inv.reshape(-1,3)
def top4(w):
    i=np.argsort(-w,1)[:,:4];v=np.take_along_axis(w,i,1);v/=v.sum(1,keepdims=True);q=np.round(v*255).astype(int);q[:,0]+=255-q.sum(1);return i.astype(np.uint8),q.astype(np.uint8)
def add(name,pos,tri,wt,uv=None,rest=None,extra=None):
    n=normals(pos,tri);si,sw=top4(wt);d=dict(p=pos.astype('<f4'),n=np.round(n*127).astype(np.int8),si=si,sw=sw,i=tri.reshape(-1).astype('<u4' if len(pos)>65535 else '<u2'))
    if uv is not None: d['uv']=uv.astype('<f4')
    if rest is not None: d['r']=rest.astype('<f4')
    if extra: d.update(extra)
    parts[name]=d;print(name,len(pos),'verts',len(tri),'tris')
v,uv,tri=weld(tb,tbu,UV)
# masks painted per vertex: beard, scalp, brow
hv=variants[1][:NB];hy=j('head')[1];jaw=headw>.4
mouth=hv[jaw&(np.abs(hv[:,0])<.03)];front=hv[jaw,2].max();topy=hv[jaw,1].max();chin=hv[jaw&(hv[:,2]>front-.35),1].min();fh=topy-chin
yy=(hv[:,1]-chin)/fh;zz=(front-hv[:,2])/fh;xx=np.abs(hv[:,0])/fh
beard=np.clip((.30-yy-.0)/.07,0,1)*np.clip((yy+.10)/.06,0,1);side_b=np.clip((.47-yy)/.05,0,1)*np.clip((xx-.235)/.03,0,1)*np.clip((.52-zz)/.05,0,1)*np.clip((yy+.1)/.06,0,1)
beard=np.maximum(beard*np.clip((.62-zz)/.08,0,1),side_b)
lips=np.exp(-((yy-.215)/.028)**2-(xx/.10)**4);beard*=1-np.clip(lips*1.3,0,1);beard*=1-np.clip((yy-.27)/.03,0,1)*np.clip((.20-xx)/.05,0,1)
hairline=.80-.10*np.clip((xx-.16)/.08,0,1)-.30*np.clip((zz-.42)/.12,0,1)-.22*np.clip((zz-.75)/.15,0,1)
scalp=np.clip((yy-hairline)/.035,0,1);ear=np.clip((xx-.325)/.02,0,1)*np.clip((.62-yy)/.02,0,1);scalp*=1-ear
m=np.stack([beard*jaw,scalp*jaw],1);m=smooth(np.c_[m,m[:,:1]],T,1)[:,:2]
heads=[(X[:NB][v]-P[v]) for X in variants]
add('body',P[v],tri,w[v],uv,extra=dict(m=np.round(m[v]*255).astype(np.uint8),**{f'h{i}':np.round(h*8000).astype('<i2') for i,h in enumerate(heads)}))
def lighter(name,ratio,guard=None):
    d=parts[name];p=d['p'].astype(float);t=d['i'].reshape(-1,3).astype(int);u,first,inv=np.unique(np.round(p,5),axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1)
    s=simplify(u,inv[t],int(len(t)*ratio),guard(u) if guard else None)
    # Back to split vertices: prefer the copy whose texture coordinate matches the triangle's neighbours.
    from collections import defaultdict
    cp=defaultdict(list);[cp[a].append(i) for i,a in enumerate(inv)];uv=d.get('uv');out=[]
    for a in s:
        if uv is None: out.append([cp[x][0] for x in a]);continue
        best=min(((sum(np.abs(uv[i]-uv[j]).sum() for i,j in ((i0,i1),(i1,i2),(i2,i0))),(i0,i1,i2)) for i0 in cp[a[0]] for i1 in cp[a[1]] for i2 in cp[a[2]]),key=lambda z:z[0]);out.append(best[1])
    d['l']=np.array(out).reshape(-1).astype('<u2');print('  light',name,len(out),'tris')
def kit(name,X,tt):
    u,_u,tr=weld(tt,None,None);add(name,X[u],tr,w[u],rest=P[u])
kit('jersey',Js,tj);kit('shorts',S,ts)
def proxy(name,f,Vs,wt=None,scale=None,tex=None):
    m_,a,X=fit(f,Vs/K+np.array([0,low,0]));X=norm(X);r=a['refs'].reshape(-1,3).astype(int);ww=(W[r]*np.maximum(a['weights'].reshape(-1,3),0)[...,None]).sum(1);ww/=ww.sum(1,keepdims=True)
    t,tu=tris(a['faceSizes'],a['faceVerts'],a['faceUVs']);v,uv,tri=weld(t,tu,a['uvs'].reshape(-1,2));add(name,X[v],tri,ww[v],uv);return a
proxy('shoes','shoes_shoes05',V)
for i,X in enumerate(variants): proxy(f'eyes{i}','eyes_low-poly',X)
hw=W[:,idx['head']];Hs=V.copy();hd=np.mean(variants,0)
HAIR=['afro01','short01','short02','short04','braid01','long01','culturalibre_hair_05']
for h in HAIR:
    proxy('hair_'+h,'hair_'+h,hd)
lighter('body',.30,lambda u:np.where((u[:,1]>j('head')[1]-.05),6.,1.)*np.where((np.abs(u[:,0])>1.7),.25,1.));lighter('shoes',.3)
hdr={'bones':B,'parent':[B.index(PAR[b]) if b in PAR else -1 for b in B],'rest':np.round(J,5).tolist(),'height':6.38,'waist':round(float(waist),4),'hem':round(float(hem),4),'shoulder':[round(float(x),4) for x in j('armL')],'neck':[np.round(NECK[0],4).tolist(),NECK[1].tolist()],'crotch':round(float(crotch),4),'thigh':[np.round(j('thighL'),4).tolist(),np.round(j('shinL'),4).tolist()],'hair':HAIR,'parts':{}}
blob=b''
for n,d in parts.items():
    hdr['parts'][n]={}
    for k_,a in d.items():
        a=np.ascontiguousarray(a);blob+=b'\0'*(-len(blob)%4);hdr['parts'][n][k_]=[a.dtype.str.lstrip('<|'),len(blob),a.size,1 if a.ndim==1 else a.shape[1]];blob+=a.tobytes()
hj=json.dumps(hdr,separators=(',',':')).encode();hj+=b' '*(-len(hj)%4)
out=GAME/'athlete9.bin';out.write_bytes(b'CB9M'+struct.pack('<I',len(hj))+hj+blob);print(out.name,out.stat().st_size//1024,'KB')
# ---- textures
tx=GAME/'img/athlete';tx.mkdir(parents=True,exist_ok=True)
def tex(src,dst,size,q=82,alpha=False):
    im=cv2.imread(A+'textures/'+src,cv2.IMREAD_UNCHANGED);im=cv2.resize(im,(size,size),interpolation=cv2.INTER_AREA);cv2.imwrite(str(tx/dst),im,[cv2.IMWRITE_WEBP_QUALITY,q])
for i,r in enumerate(('african','caucasian')): tex(f'skin_young_{r}_male.jpg',f'skin{i}.webp',2048,80)
cat=json.load(open(A+'catalog.json'));get=lambda l,i:next(x for x in cat[l] if x['id']==i)['material']
for h in HAIR: tex(get('hair',h).get('dye') or get('hair',h)['diffuse'],f'hair_{h}.webp',1024 if h!='afro01' else 512)
tex('outfit_shoes05.jpg','shoes.webp',1024);tex('eyes_brown.png','eyes.webp',256)
