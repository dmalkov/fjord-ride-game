import sys;sys.path.insert(0,'/tmp/rb')
from mh import *
bm,B=load('base.pack');tm,tar,to,tb,TT=pack('targets.pack');TG=tm['targets']
C={a['name']:np.frombuffer(tb,TT[a['type']],a['length'],to+a['offset']) for a in tar}
P=B['positions'].reshape(-1,3).astype(np.float64).copy()
idx=C['idx']
def tgt(n,w):
    s,l,k=TG[n];q=slice(s,s+l)
    d=np.stack([(C[c+'lo'][q].astype(np.int32)|(C[c+'hi'][q].astype(np.int32)<<8)) for c in 'xyz'],1);d=np.where(d>32767,d-65536,d)*k
    # 'idx' may be delta coded
    i=idx[s:s+l].astype(np.int64);
    if (np.diff(i)<0).any():i=np.cumsum(i)
    P[i]+=d*w
SET={'macrodetails/caucasian-male-young':1.0}
def find(*k):return [n for n in TG if all(x in n for x in k)]
if __name__=='__main__':
    print(find('male-young-averagemuscle-averageweight')[:12]);print([n for n in TG if n.startswith(('head/','chin/','nose/','eyes/','mouth/','cheek/','neck/','eyebrows/','ears/','torso/','stomach/','forehead/'))])
    s,l,k=TG['macrodetails/caucasian-male-young'];print(idx[s:s+12],l,k)
    print(P[:3],P[:13380].min(0),P[:13380].max(0))
