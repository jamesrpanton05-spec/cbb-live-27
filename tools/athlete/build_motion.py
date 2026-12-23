"""Builds game/motion9.bin: basketball motion capture fitted to the Version 9 skeleton.

Source: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), BVH conversion by B. Hahne,
free for commercial use. Set CMU_BVH to its data/ folder. Movement loops are cut where the pose
repeats best; every loop starts on the left foot strike so they blend in step."""
import json,os,struct,sys;from pathlib import Path
import numpy as np;from scipy.spatial.transform import Rotation as R
from bvh import load
S=os.environ.get('CMU_BVH','/home/claude/src/cmu-mocap/data').rstrip('/')
GAME=Path(__file__).resolve().parents[2]/'game';raw=(GAME/'athlete9.bin').read_bytes();hdr=json.loads(raw[8:8+struct.unpack('<I',raw[4:8])[0]])
B=hdr['bones'];PAR=hdr['parent'];J=np.array(hdr['rest']);I=B.index
SRC={'hips':'Hips','spine':'Spine','chest':'Spine1','neck':'Neck1','head':'Head'}
for s,n in (('L','Left'),('R','Right')):
    for a,b in (('cla','Shoulder'),('arm','Arm'),('fore','ForeArm'),('hand','Hand'),('fing','FingerBase'),('thigh','UpLeg'),('shin','Leg'),('foot','Foot'),('toe','ToeBase')): SRC[a+s]=n+b
TIP={'arm':'fore','fore':'hand','cla':'arm','thigh':'shin','shin':'foot'}
def between(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);c=np.cross(a,b);q=np.r_[c,1+a@b];return R.from_quat(q/np.linalg.norm(q))
def fitted(f):
    n,P,Q,dt=load(f'{S}/{f[:3]}/{int(f[:3]):02d}_{f[4:]}.bvh' if int(f[:3])<100 else f'{S}/{f[:3]}/{f}.bvh');ix=n.index;out=np.zeros((len(P)-1,len(B),4))
    k=(J[I('thighL')][1]-J[I('footL')][1])/(P[0,ix('LeftUpLeg'),1]-P[0,ix('LeftFoot'),1]);al={}
    for b in B:
        a=SRC[b];al[b]=R.identity();h=b[:-1]
        if h in TIP and b[-1] in 'LR': t=TIP[h]+b[-1];al[b]=between(J[I(t)]-J[I(b)],P[0,ix(SRC[t])]-P[0,ix(a)])
        elif h=='hand' and b[-1] in 'LR': al[b]=al['fore'+b[-1]]
    for i,b in enumerate(B):
        q=Q[ix('LeftHand' if b=='fingL' else 'RightHand' if b=='fingR' else SRC[b])];out[:,i]=(q[1:]*q[0].inv()*(al['fore'+b[-1]] if b[:-1]=='fing' else al[b])).as_quat()
    return out,P[1:,ix('Hips')]*k,dt
def fk(q,h):
    pos=np.zeros((len(q),len(B),3));pos[:,0]=h
    for i in range(1,len(B)): pos[:,i]=pos[:,PAR[i]]+R.from_quat(q[:,PAR[i]]).apply(J[i]-J[PAR[i]])
    return pos
def yaw(q,h,a):
    r=R.from_euler('y',a);s=q.shape;return (r*R.from_quat(q.reshape(-1,4))).as_quat().reshape(s),r.apply(h)
def cont(q):
    q=q.copy()
    for t in range(1,len(q)): q[t]*=np.where((q[t]*q[t-1]).sum(-1)<0,-1,1)[:,None]
    return q
def resamp(q,h,ts):
    q=cont(q);a=np.clip(np.floor(ts).astype(int),0,len(q)-2);f=np.clip(ts-a,0,1);r=q[a]*(1-f)[:,None,None]+q[a+1]*f[:,None,None];return r/np.linalg.norm(r,axis=-1,keepdims=True),h[a]*(1-f)[:,None]+h[a+1]*f[:,None]
LOW=[I('footL'),I('footR')];TOE=[I('toeL'),I('toeR')]
def ground(q,h):
    """Drop the body so the lower foot is on the floor: the game adds jump height itself."""
    p=fk(q,h);low=np.minimum(p[:,LOW,1].min(1)-J[I('footL')][1],p[:,TOE,1].min(1)-J[I('toeL')][1]);return low
clips={}
def cycle(name,f,lo,hi,d,span=(0,99),N=24,bounce=False):
    q,h,dt=fitted(f);a0,b0=int(span[0]/dt),min(len(q)-1,int(span[1]/dt));p=fk(q,h);rel=p-p[:,:1]*np.array([1,0,1]);best=None
    legs=[I(x) for x in ('shinL','shinR','footL','footR','toeL','toeR','handL','handR','head')];v=np.gradient(rel,dt,axis=0)
    for a in range(a0,b0):
        for b in range(a+int(lo/dt),min(b0,a+int(hi/dt))+1):
            c=np.abs(rel[a][legs]-rel[b][legs]).mean()+.05*np.abs(v[a][legs]-v[b][legs]).mean()
            if best is None or c<best[0]: best=(c,a,b)
    c,a,b=best;vel=(h[b]-h[a])/((b-a)*dt);vel[1]=0;sp=np.linalg.norm(vel)
    if d is not None: q,h=yaw(q,h,np.arctan2(d[0],d[1])-np.arctan2(vel[0],vel[2]))
    ts=np.linspace(a,b,N+1);q,h=resamp(q,h,ts);tr=h[-1]-h[0];h=h-np.outer(np.linspace(0,1,N+1),[tr[0],0,tr[2]]);h[:,[0,2]]-=h[:-1,[0,2]].mean(0)
    # close the loop
    q=cont(q);e=np.where((q[-1]*q[0]).sum(-1)<0,-1,1)[:,None]*q[0]-q[-1];w=np.linspace(0,1,N+1)[:,None,None];q=q+e*w;q/=np.linalg.norm(q,axis=-1,keepdims=True);h=h+(h[0]-h[-1])*w[:,:,0];q,h=q[:-1],h[:-1]
    low=ground(q,h);h[:,1]-=np.minimum(low.min(),0)+max(0,np.percentile(low,20));
    p=fk(q,h);dd=np.array([0,0,1.]) if d is None else np.array([d[0],0,d[1]]);s=int(np.argmax((p[:,I('footL')]-p[:,0])@dd));q,h=np.roll(q,-s,0),np.roll(h,-s,0)
    clips[name]=dict(q=q,h=h,loop=1,dur=(b-a)*dt,stride=sp*(b-a)*dt);print(f'{name:12s} {f} err {c:.3f} dur {(b-a)*dt:.2f}s speed {sp:.1f} ft/s stride {sp*(b-a)*dt:.1f}')
def hold(name,f,span,N=30):
    q,h,dt=fitted(f);a,b=int(span[0]/dt),min(len(q)-1,int(span[1]/dt));q,h=q[a:b],h[a:b];fw=R.from_quat(q[:,0]).apply([0,0,1]).mean(0);q,h=yaw(q,h,-np.arctan2(fw[0],fw[2]))
    ts=np.r_[np.linspace(0,len(q)-1,N//2+1),np.linspace(len(q)-1,0,N//2+1)[1:-1]];q,h=resamp(q,h,ts);h[:,[0,2]]-=h[:,[0,2]].mean(0);h[:,1]-=ground(q,h);clips[name]=dict(q=q,h=h,loop=1,dur=2*(b-a)*dt,stride=0);print(name,f,'hold')
def move(name,f,span,mark):
    """One-shot action. mark: the key moment (release or apex) in seconds from the file start."""
    q,h,dt=fitted(f);a,b=int(span[0]/dt),min(len(q)-1,int(span[1]/dt));m=int(mark/dt)-a;q,h=q[a:b],h[a:b]
    fw=R.from_quat(q[max(0,m-3):m+3,I('chest')]).apply([0,0,1]).mean(0);q,h=yaw(q,h,-np.arctan2(fw[0],fw[2]));low=ground(q,h);h[:,[0,2]]-=h[m,[0,2]];air=np.maximum(low-np.percentile(low,15),0);h[:,1]-=low;h[:,[0,2]]*=.0
    clips[name]=dict(q=cont(q),h=h,loop=0,dur=(b-a)*dt,mark=m*dt,stride=0);print(name,f,'len %.2f mark %.2f jump %.2f'%((b-a)*dt,m*dt,air.max()))
def key(f):
    q,h,dt=fitted(f);p=fk(q,h);t=np.arange(len(q))*dt;hr=p[:,I('handR'),1]-p[:,I('head'),1];hl=p[:,I('handL'),1]-p[:,I('head'),1]
    print(f,'peak hip t=%.2f y=%.2f'%(t[h[:,1].argmax()],h[:,1].max()),'hands over head:',[(round(float(x),2)) for x in t[(hr>.3)][:1]],[(round(float(x),2)) for x in t[(hr>.3)][-1:]],'max R %.2f at %.2f, L %.2f at %.2f'%(hr.max(),t[hr.argmax()],hl.max(),t[hl.argmax()]))
if __name__=='__main__':
    if len(sys.argv)>1:
        for f in sys.argv[1:]: key(f)
        sys.exit()
    cycle('walk','006_01',.7,1.4,(0,1));cycle('jog','016_35',.5,.9,(0,1));cycle('run','009_01',.45,.8,(0,1));cycle('sprint','102_10',.4,.75,(0,1))
    cycle('dribble','006_02',.7,1.4,(0,1),(1.6,4.8));cycle('drive','102_06',.4,.75,(0,1));cycle('back','006_06',.6,1.3,(0,-1),(.6,3.4))
    cycle('slideL','102_28',.35,.9,(1,0),(1.3,2.4));cycle('slideR','102_28',.35,.9,(-1,0),(2.7,3.9))
    hold('stand','118_02',(5.0,5.7));hold('ready','102_20',(.9,1.6));hold('guard','102_24',(2.1,2.6))
    move('jumper','124_05',(2.5,4.5),3.52);move('freethrow','124_04',(3.3,5.3),4.45);move('layup','124_06',(2.35,4.4),3.43);move('leap','013_39',(.9,2.3),1.6)
    N=0;blob=b'';head={}
    for n,c in clips.items():
        q=c.pop('q');h=c.pop('h');f=len(q);a=np.round(q*32767).astype('<i2').tobytes()+np.round(h*2000).astype('<i2').tobytes();a+=b'\0'*(-len(a)%4);head[n]={**{k:round(float(v),4) for k,v in c.items()},'n':f,'at':len(blob)};blob+=a
    j=json.dumps(head,separators=(',',':')).encode();j+=b' '*(-len(j)%4);(GAME/'motion9.bin').write_bytes(b'CB9A'+struct.pack('<I',len(j))+j+blob);print('motion9.bin',(len(blob)+len(j))//1024,'KB',len(clips),'clips')
