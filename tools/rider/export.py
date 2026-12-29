import sys;sys.path.insert(0,'/tmp/rb')
import numpy as np,pickle,json,base64,struct
from geo import *
from PIL import Image
from scipy.spatial import cKDTree
import bpy
from mathutils.bvhtree import BVHTree
D=pickle.load(open('/tmp/rb/bake.pkl','rb'));P=D['parts'];BN=D['BN'];R=D['R']
OUT=sys.argv[1]
# MakeHuman bones -> the game's 16 bones
C=np.zeros((len(BN),16))
for i,b in enumerate(BN):
    q=0 if b.endswith('.R') else 1;n=b.split('.')[0]
    if n in('root','pelvis','spine05'):C[i,0]=1
    elif n=='spine04':C[i,[0,1]]=.5
    elif n=='spine03':C[i,1]=1
    elif n=='spine02':C[i,[1,2]]=.5
    elif n in('spine01','clavicle','breast'):C[i,2]=1
    elif n=='shoulder01':C[i,2]=.6;C[i,4+q]=.4
    elif n.startswith('upperarm'):C[i,4+q]=1
    elif n=='lowerarm01':C[i,6+q]=1
    elif n=='lowerarm02':C[i,6+q]=.75;C[i,14+q]=.25
    elif n=='wrist' or n.startswith(('metacarpal','finger')):C[i,14+q]=1
    elif n.startswith('upperleg'):C[i,8+q]=1
    elif n.startswith('lowerleg'):C[i,10+q]=1
    elif n=='foot' or n.startswith('toe'):C[i,12+q]=1
    elif n=='neck01':C[i,2]=.7;C[i,3]=.3
    elif n=='neck02':C[i,2]=.3;C[i,3]=.7
    else:C[i,3]=1
TILE=dict(skin=(0,0,1024),shirt=(1024,0,1024),cuff1=(1024,0,1024),cuff2=(1024,0,1024),shorts=(1024,0,1024),shoe=(1024,1024,512),hair=(0,1024,1024),eyes=(1536,1024,512),brow=(1024,1536,512),lash=(1536,1536,512),strap=(0,0,1024),dial=(0,0,1024))
PID=dict(skin=2,shirt=0,cuff1=0,cuff2=0,shorts=1,shoe=4,hair=5,eyes=6,brow=7,lash=7,strap=8,dial=9)
# occluders for baked shading
V=[];F=[];o=0
for k,m in P.items():
    if k in('lash','brow','eyes'):continue
    f,_=m.tri();V.append(m.p);F.append(f+o);o+=len(m.p)
V=np.concatenate(V);F=np.concatenate(F);bv=BVHTree.FromPolygons(V.tolist(),F.tolist())
n=40;i=np.arange(n)+.5;ph=np.arccos(1-2*i/n);th=np.pi*(1+5**.5)*i;S=np.stack([np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)],1)
def ao(p,nn,far=.28,off=.0035):
    r=np.zeros(len(p))
    for j in range(len(p)):
        d=S@nn[j];s=S[d>.08];w=d[d>.08];h=0;o_=(p[j]+nn[j]*off).tolist()
        for q,ww in zip(s,w):
            t=bv.ray_cast(o_,q.tolist(),far)[3]
            if t is not None:h+=ww*(1-(t/far)**1.5)
        r[j]=1-h/w.sum()
    return r
hr=P['hair'];hs=np.asarray(Image.open('/tmp/rb/rider.webp'))[...,3]
ht,hT=hr.tri();cen=hr.p[ht].mean(1);cu=hr.uv[hT].mean(1);a=hs[np.clip(1024+((1-cu[:,1])*1024).astype(int),0,2047),np.clip((cu[:,0]*1024).astype(int),0,1023)]>150;hk=cKDTree(cen[a])
buf=[];ix=[];o=0
for k,m in P.items():
    f,t=m.tri();A=ao(m.p,m.n) if k not in('eyes','brow','lash') else np.ones(len(m.p))
    if k in('hair','skin'):
        for _ in range(2):A=.5*A+.5*(m.adj()@A)
    ex=np.zeros(len(m.p))
    if k=='skin':
        d,_=hk.query(m.p);ex=np.clip((.016-d)/.007,0,1)*(m.p[:,1]>1.6)
        for _ in range(1):ex=.5*ex+.5*(m.adj()@ex)
    if k=='lash':ex=np.ones(len(m.p))
    W=m.W@C;top=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,top,1);w/=w.sum(1,keepdims=True);w=np.round(w*255).astype(int);w[:,0]+=255-w.sum(1)
    x,y,sz=TILE[k];O={};vi=[];ui=[]
    for ff,tt in zip(f,t):
        for p_,q in zip(ff,tt):
            if (p_,q) not in O:O[(p_,q)]=len(vi);vi.append(p_);ui.append(q)
            ix.append(O[(p_,q)]+o)
    vi=np.array(vi);uv=m.uv[np.array(ui)];uv=np.stack([(x+np.clip(uv[:,0],0,1)*sz)/2048,(y+(1-np.clip(uv[:,1],0,1))*sz)/2048],1)
    if k=='dial':uv=m.uv[np.array(ui)]
    b=np.zeros(len(vi),dtype=[('p','<i2',3),('ao','u1'),('part','u1'),('n','i1',3),('ex','u1'),('b','u1',4),('w','u1',4),('uv','<u2',2)])
    q=m.p[vi].copy();q[:,1]-=1;b['p']=np.round(q*16000);b['ao']=np.round(np.clip(A[vi],0,1)*255);b['part']=PID[k];b['n']=np.round(m.n[vi]*127);b['ex']=np.round(ex[vi]*255);b['b']=top[vi];b['w']=w[vi];b['uv']=np.round(np.clip(uv,0,1)*65535);buf.append(b);o+=len(vi)
b=np.concatenate(buf);assert b.itemsize==24;raw=struct.pack('<ii',len(b),len(ix))+b.tobytes()+np.array(ix,'<u4').tobytes()
json.dump({'b64':base64.b64encode(raw).decode()},open(OUT+'/assets/rider.json','w'));print('verts',len(b),'tris',len(ix)//3)
R={k:(np.round(v,5).tolist() if hasattr(v,'tolist') else round(float(v),5)) for k,v in R.items()}
open(OUT+'/src/rest.js','w').write('// joints of the rider in his rest pose, written by tools/rider/export.py\nexport const REST='+json.dumps(R,separators=(',',':'))+';\n')
import shutil;shutil.copy('/tmp/rb/rider.webp',OUT+'/assets/rider.webp');shutil.copy('/tmp/rb/rider_n.webp',OUT+'/assets/rider_n.webp')
