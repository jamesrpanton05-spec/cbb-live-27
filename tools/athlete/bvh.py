"""Minimal BVH reader. Returns joint names, world rotations (quaternion xyzw) and positions per frame."""
import numpy as np
from scipy.spatial.transform import Rotation as Rot
def load(path,step=4):
    L=open(path).read().split('\n');names=[];par=[];off=[];ch=[];st=[];i=0;end=False
    while 'MOTION' not in L[i]:
        t=L[i].split()
        if t and t[0] in('ROOT','JOINT'): names.append(t[1]);par.append(st[-1] if st else -1);off.append(None);ch.append([]);cur=len(names)-1
        elif t and t[0]=='End': end=True
        elif t and t[0]=='{': st.append(-2 if end else cur)
        elif t and t[0]=='}':
            if st.pop()==-2: end=False
        elif t and t[0]=='OFFSET' and not end: off[cur]=[float(x) for x in t[1:]]
        elif t and t[0]=='CHANNELS': ch[cur]=t[2:]
        i+=1
    n=int(L[i+1].split()[1]);dt=float(L[i+2].split()[2]);M=np.array([[float(x) for x in l.split()] for l in L[i+3:i+3+n]]);M=np.r_[M[:1],M[1::step]]
    P=np.zeros((len(M),len(names),3));Q=[None]*len(names);k=0
    for j,c in enumerate(ch):
        loc=np.tile(off[j],(len(M),1)).astype(float);rot=''.join(x[0] for x in c if x.endswith('rotation'));ang=[]
        for x in c:
            if x.endswith('position'): loc[:,'XYZ'.index(x[0])]=M[:,k]+(0 if par[j]<0 else off[j]['XYZ'.index(x[0])])*(par[j]>=0)
            else: ang.append(M[:,k])
            k+=1
        r=Rot.from_euler(rot.upper(),np.stack(ang,1),degrees=True)
        if par[j]<0: Q[j]=r;P[:,j]=loc
        else: Q[j]=Q[par[j]]*r;P[:,j]=P[:,par[j]]+Q[par[j]].apply(loc)
    return names,P,Q,dt*step
