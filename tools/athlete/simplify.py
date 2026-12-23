"""Edge-collapse simplification that keeps original vertices, so a lighter index list can share the same buffers."""
import heapq,numpy as np
def simplify(P,T,target,keepw=None):
    """P: positions, T: triangles over welded positions. Collapses u->v onto existing vertices by quadric error."""
    T=T.copy();n=len(P);Q=np.zeros((n,4,4));nm=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);ar=np.linalg.norm(nm,axis=1);nm/=ar[:,None]+1e-12
    pl=np.c_[nm,-(nm*P[T[:,0]]).sum(1)];K=pl[:,:,None]*pl[:,None,:]*ar[:,None,None]
    for i in range(3): np.add.at(Q,T[:,i],K)
    e=np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1);u,c=np.unique(e,axis=0,return_counts=True);lock=np.zeros(n,bool);lock[u[c==1].reshape(-1)]=True
    vt=[set() for _ in range(n)]
    for t,(a,b,d) in enumerate(T): vt[a].add(t);vt[b].add(t);vt[d].add(t)
    H=np.c_[P,np.ones(n)];alive=np.ones(len(T),bool);ver=np.zeros(n,int);w=np.ones(n) if keepw is None else keepw
    def cost(a,b): q=Q[a]+Q[b];return float(H[b]@q@H[b])*w[a]+1e-7*((P[a]-P[b])**2).sum()
    heap=[]
    def push(a,b):
        for x,y in ((a,b),(b,a)):
            if not lock[x]: heapq.heappush(heap,(cost(x,y),x,y,ver[x],ver[y]))
    for a,b in u: push(a,b)
    left=len(T);tl=[list(t) for t in T]
    while left>target and heap:
        c_,a,b,va,vb=heapq.heappop(heap)
        if va!=ver[a] or vb!=ver[b] or ver[a]<0: continue
        ok=True
        for t in vt[a]:
            if b in tl[t]: continue
            o=[P[x] for x in tl[t]];m=[P[b] if x==a else P[x] for x in tl[t]];n0=np.cross(o[1]-o[0],o[2]-o[0]);n1=np.cross(m[1]-m[0],m[2]-m[0])
            if n0@n1<.2*np.linalg.norm(n0)*np.linalg.norm(n1)+1e-14: ok=False;break
        if not ok: continue
        for t in list(vt[a]):
            if b in tl[t]:
                alive[t]=False;left-=1
                for x in tl[t]: vt[x].discard(t)
            else: tl[t][tl[t].index(a)]=b;vt[b].add(t)
        Q[b]+=Q[a];ver[a]=-1;ver[b]+=1;vt[a].clear();nb={x for t in vt[b] for x in tl[t]}-{b}
        for x in nb: push(x,b) if False else (heapq.heappush(heap,(cost(b,x),b,x,ver[b],ver[x])) if not lock[b] else None,heapq.heappush(heap,(cost(x,b),x,b,ver[x],ver[b])) if not lock[x] else None)
    return np.array([tl[t] for t in range(len(T)) if alive[t]])
