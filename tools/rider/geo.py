# small mesh helpers: topological mesh with per-corner uv
import numpy as np, scipy.sparse as sp
class M:
    def __init__(s,v,F,T,uv,W,part):s.v=np.array(v,float);s.F=[list(map(int,f)) for f in F];s.T=[list(map(int,t)) for t in T];s.uv=np.array(uv,float);s.W=np.array(W,float);s.part=part;s.tag=np.zeros(len(s.v))
    def copy(s):
        m=M(s.v,s.F,s.T,s.uv,s.W,s.part);m.tag=s.tag.copy();return m
    def keep(s,fn):
        k=[i for i,f in enumerate(s.F) if fn(f)];s.F=[s.F[i] for i in k];s.T=[s.T[i] for i in k];return s
    def clean(s):
        u=np.unique([i for f in s.F for i in f]);r=-np.ones(len(s.v),int);r[u]=np.arange(len(u));s.v=s.v[u];s.W=s.W[u];s.tag=s.tag[u];s.F=[[int(r[i]) for i in f] for f in s.F]
        u=np.unique([i for f in s.T for i in f]);r=-np.ones(len(s.uv),int);r[u]=np.arange(len(u));s.uv=s.uv[u];s.T=[[int(r[i]) for i in f] for f in s.T];return s
    def tri(s):
        F=[];T=[]
        for f,t in zip(s.F,s.T):
            for i in range(1,len(f)-1):
                q=[f[0],f[i],f[i+1]]
                if len(set(q))==3:F.append(q);T.append([t[0],t[i],t[i+1]])
        return np.array(F),np.array(T)
    def adj(s,sharp=False):
        a=[];b=[]
        for f in s.F:
            for i in range(len(f)):a.append(f[i]);b.append(f[(i+1)%len(f)])
        a,b=np.array(a),np.array(b);n=len(s.v);A=sp.coo_matrix((np.ones(len(a)*2),(np.r_[a,b],np.r_[b,a])),(n,n)).tocsr();A.data[:]=1
        d=np.maximum(np.asarray(A.sum(1)).ravel(),1);return sp.diags(1/d)@A
    def normals(s,v=None):
        v=s.v if v is None else v;F,_=s.tri();n=np.cross(v[F[:,1]]-v[F[:,0]],v[F[:,2]]-v[F[:,0]]);N=np.zeros_like(v)
        for k in range(3):np.add.at(N,F[:,k],n)
        return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
    def boundary(s):
        c={}
        for f in s.F:
            for i in range(len(f)):
                e=(f[i],f[(i+1)%len(f)]);c[e]=1
        return [e for e in c if (e[1],e[0]) not in c]
    def subdiv(s):
        # Catmull-Clark; uv linear
        nv=len(s.v);E={};fv=[];X=[s.v];WW=[s.W];TG=[s.tag]
        fc=np.array([s.v[f].mean(0) for f in s.F]);fw=np.array([s.W[f].mean(0) for f in s.F]);ft=np.array([s.tag[f].mean() for f in s.F]);nf=len(s.F)
        ef={}
        for i,f in enumerate(s.F):
            for k in range(len(f)):ef.setdefault(tuple(sorted((f[k],f[(k+1)%len(f)]))),[]).append(i)
        el=list(ef);eid={e:nv+nf+i for i,e in enumerate(el)};ea=np.array(el);mid=(s.v[ea[:,0]]+s.v[ea[:,1]])/2;ep=mid.copy()
        for i,e in enumerate(el):
            if len(ef[e])==2:ep[i]=(mid[i]*2+fc[ef[e][0]]+fc[ef[e][1]])/4
        Fv=np.zeros((nv,3));cF=np.zeros(nv);R=np.zeros((nv,3));cR=np.zeros(nv);B=np.zeros((nv,3));cB=np.zeros(nv)
        for i,f in enumerate(s.F):
            for a in f:Fv[a]+=fc[i];cF[a]+=1
        for i,e in enumerate(el):
            for a in e:
                R[a]+=mid[i];cR[a]+=1
                if len(ef[e])!=2:B[a]+=mid[i];cB[a]+=1
        n=np.maximum(cF,1)[:,None];p=(Fv/n+2*R/np.maximum(cR,1)[:,None]+(n-3)*s.v)/n;b=cB>0;p[b]=(B[b]/cB[b][:,None]+s.v[b])/2;u=cF==0;p[u]=s.v[u]
        F2=[];T2=[];uv=list(s.uv);tm={}
        for i,(f,t) in enumerate(zip(s.F,s.T)):
            c=len(uv);uv.append(s.uv[t].mean(0));K=len(f);me=[]
            for k in range(K):
                q=tuple(sorted((t[k],t[(k+1)%K])))
                if q not in tm:tm[q]=len(uv);uv.append((s.uv[q[0]]+s.uv[q[1]])/2)
                me.append(tm[q])
            for k in range(K):
                F2.append([f[k],eid[tuple(sorted((f[k],f[(k+1)%K])))],nv+i,eid[tuple(sorted((f[k-1],f[k])))]]);T2.append([t[k],me[k],c,me[k-1]])
        m=M(np.r_[p,fc,ep],F2,T2,uv,np.r_[s.W,fw,(s.W[ea[:,0]]+s.W[ea[:,1]])/2],s.part);m.tag=np.r_[s.tag,ft,(s.tag[ea[:,0]]+s.tag[ea[:,1]])/2];return m
    def clip(s,d):
        # keep d<0, cut cleanly where the field crosses zero. d per vertex
        v=list(s.v);W=list(s.W);tg=list(s.tag);uv=list(s.uv);cv={};ct={};F=[];T=[]
        for f,t in zip(s.F,s.T):
            D=[d[i] for i in f]
            if max(D)<0:F.append(f);T.append(t);continue
            if min(D)>=0:continue
            o=[];q=[]
            for k in range(len(f)):
                a,b=f[k],f[(k+1)%len(f)];ta,tb=t[k],t[(k+1)%len(f)]
                if d[a]<0:o.append(a);q.append(ta)
                if (d[a]<0)!=(d[b]<0):
                    lo,hi=(a,b) if a<b else (b,a);r=d[lo]/(d[lo]-d[hi]);e=(lo,hi)
                    if e not in cv:cv[e]=len(v);v.append(s.v[lo]*(1-r)+s.v[hi]*r);W.append(s.W[lo]*(1-r)+s.W[hi]*r);tg.append(s.tag[lo]*(1-r)+s.tag[hi]*r)
                    te=(ta,tb) if a<b else (tb,ta)
                    if te not in ct:ct[te]=len(uv);uv.append(s.uv[te[0]]*(1-r)+s.uv[te[1]]*r)
                    o.append(cv[e]);q.append(ct[te])
            if len(o)>2:F.append(o);T.append(q)
        s.v=np.array(v);s.W=np.array(W);s.tag=np.array(tg);s.uv=np.array(uv);s.F=F;s.T=T;return s.clean()
def join(ms,part=None):
    v=[];W=[];uv=[];tg=[];F=[];T=[];o=0;ou=0
    for m in ms:
        v.append(m.v);W.append(m.W);uv.append(m.uv);tg.append(m.tag);F+=[[i+o for i in f] for f in m.F];T+=[[i+ou for i in f] for f in m.T];o+=len(m.v);ou+=len(m.uv)
    r=M(np.concatenate(v),F,T,np.concatenate(uv),np.concatenate(W),ms[0].part if part is None else part);r.tag=np.concatenate(tg);return r
def mush(m,rest,posed,it=10,lam=1.):
    # delta mush: smooth the posed shape, then put back the detail lost by smoothing the rest shape
    A=m.adj();bd=np.zeros(len(m.v),bool)
    for a,b in m.boundary():bd[a]=bd[b]=1
    def sm(x):
        for _ in range(it):x=x+lam*np.where(bd[:,None],0,(A@x-x)*.8)
        return x
    def fr(x):
        n=m.normals(x);nb=np.zeros(len(x),int)
        t=np.zeros_like(x);t[e0]=x[e1]-x[e0];t-=n*(t*n).sum(1,keepdims=True);t/=np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-12);return np.stack([t,n,np.cross(t,n)],2)
    e={}
    for f in m.F:
        for i in range(len(f)):e.setdefault(f[i],f[(i+1)%len(f)])
    e0=np.array(list(e));e1=np.array([e[i] for i in e0])
    rs=sm(rest);ps=sm(posed);d=np.einsum('nji,nj->ni',fr(rs),rest-rs);return ps+np.einsum('nij,nj->ni',fr(ps),d)
def rotax(a,t):
    a=np.asarray(a,float);a=a/np.linalg.norm(a);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def xf(R,p,q):# rotate R about p, move p to q
    G=np.eye(4);G[:3,:3]=R;G[:3,3]=np.asarray(q)-R@np.asarray(p);return G
def ap(G,p):return G[:3,:3]@np.asarray(p)+G[:3,3]
def nrm(a):a=np.asarray(a,float);return a/np.linalg.norm(a)
def fr2(d,r):# columns: r', d, r'xd
    d=nrm(d);r=nrm(np.asarray(r)-d*np.dot(r,d));return np.stack([r,d,np.cross(r,d)],1)
