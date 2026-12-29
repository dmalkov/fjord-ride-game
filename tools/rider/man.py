import sys,os;sys.path.insert(0,'/tmp/rb')
from build1 import *
from PIL import Image
MT='/tmp/mha/mh/makehuman-master/makehuman/data/targets/'
def add(n,w=1.):
    f=MT+n+'.target'
    if not os.path.exists(f):f=MT+n.replace('/male-young-','/universal-male-young-')+'.target'
    d=np.array([l.split() for l in open(f) if l.strip() and not l.startswith(('#','"'))],float)
    if len(d)<1:print('empty',f);return
    P[d[:,0].astype(int)]+=d[:,1:]*w
def both(n,w):add(n.replace('@','l'),w);add(n.replace('@','r'),w)
add('macrodetails/caucasian-male-young',1.)
U='macrodetails/universal-male-young-%s-%s'
add(U%('averagemuscle','averageweight'),.72);add(U%('maxmuscle','averageweight'),.28)
H='macrodetails/height/male-young-%s-averageweight-maxheight'
add(H%'averagemuscle',.28)
# a pleasant, relaxed face
for n,w in [('head/head-oval',.35),('head/head-age-incr',.12),('chin/chin-width-incr',.12),('chin/chin-prominent-incr',.15),('chin/chin-bones-incr',.25),
  ('nose/nose-scale-horiz-decr',.15),('nose/nose-point-up',.1),('mouth/mouth-angles-up',.35),('mouth/mouth-scale-horiz-incr',.15),('neck/neck-scale-horiz-incr',.1),
  ('expression/units/caucasian/mouth-corner-puller',.28),('expression/units/caucasian/eye-left-slit',.12),('expression/units/caucasian/eye-right-slit',.12)]:add(n,w)
both('cheek/@-cheek-bones-incr',.15);both('ears/@-ear-wing-decr',.3)
def fit(f):
    m,a=load('proxies/'+f+'.pack');r=a['refs'].reshape(-1,3).astype(int);w=a['weights'].reshape(-1,3);o=a['offsets'].reshape(-1,3)
    s=np.array([abs(P[i,k]-P[j,k])/d for k,(i,j,d) in enumerate(m['scale'])]) if m.get('scale') else np.ones(3)
    v=(P[r]*w[...,None]).sum(1)+o*s
    fs=a['faceSizes'].astype(int);st=np.concatenate([[0],np.cumsum(fs)]);
    F=[a['faceVerts'][st[i]:st[i+1]].astype(int) for i in range(len(fs))];T=[a['faceUVs'][st[i]:st[i+1]].astype(int) for i in range(len(fs))]
    return dict(name=f,v=v,F=F,T=T,uv=a['uvs'].reshape(-1,2),ref=r,rw=w,dele=a['deleteVerts'].astype(int),mat=m.get('material'))
def body():
    fv=B['faceVerts'].reshape(-1,4).astype(int);ft=B['faceUVs'].reshape(-1,4).astype(int);k=(fv<13380).all(1);fv,ft=fv[k],ft[k]
    n=np.arange(len(P));return dict(name='body',v=P.copy(),F=list(fv),T=list(ft),uv=B['uvs'].reshape(-1,2),ref=np.stack([n]*3,1),rw=np.tile([1.,0,0],(len(P),1)),dele=np.zeros(0,int),mat=None)
# dense MakeHuman bone weights per base vertex
nb=len(bm['bones']);W=np.zeros((len(P),nb));o=B['wOff']
for i in range(len(P)):
    q=slice(o[i],o[i+1]);np.add.at(W[i],B['wBone'][q],B['wVal'][q])
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
def weights(p):
    w=(W[p['ref']]*np.clip(p['rw'],0,None)[...,None]).sum(1);return w/np.maximum(w.sum(1,keepdims=True),1e-9)
BN=[b['name'] for b in bm['bones']]
def J(n,e='head'):return P[bm['joints'][n+'____'+e]].mean(0)
