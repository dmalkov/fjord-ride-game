import sys,json;sys.path.insert(0,'/tmp/rb')
from man import *
from geo import *
from scipy.spatial import cKDTree
from scipy.optimize import minimize
S=.0912
flip=np.array([-1,1,-1.])*S;Y0=8.385*S      # soles at y=0, facing -z, metres
to=lambda p:p*flip+[0,Y0,0]
Jm=lambda n,e='head':to(J(n,e))
def mk(p,part,Wb=None):return M(to(p['v']),p['F'],p['T'],p['uv'],weights(p) if Wb is None else Wb,part)
raw=body();suit=fit('outfit_male_casualsuit03');shoe=fit('shoes_shoes05');hair=fit('hair_short02');eyes=fit('eyes_high-poly');brow=fit('eyebrows_eyebrow001');lash=fit('eyelashes_eyelashes01')
BO=mk(raw,2)
bodyfull=BO.copy()
ID={n:i for i,n in enumerate(BN)}
# ---- fields for cutting, measured along the limbs in the A pose
side=lambda v:np.where(v[:,0]<0,0,1)           # 0 = person's left (-x), MakeHuman .L
def limb(v,a,b):
    out=np.zeros(len(v))
    for k,s in enumerate('LR'):
        A=Jm(a+'.'+s);B=Jm(b+'.'+s);d=nrm(B-A);t=(v-A)@d;out=np.where(side(v)==k,t,out)
    return out
thigh=lambda v:limb(v,'upperleg01','lowerleg01');fore=lambda v:limb(v,'lowerarm01','wrist')
LT=np.linalg.norm(Jm('upperleg01.L')-Jm('lowerleg01.L'));LS=np.linalg.norm(Jm('foot.L')-Jm('lowerleg01.L'))
LU=np.linalg.norm(Jm('upperarm01.L')-Jm('lowerarm01.L'));LF=np.linalg.norm(Jm('wrist.L')-Jm('lowerarm01.L'));print('thigh,shin,upper,fore',LT,LS,LU,LF)
CUTL=LT-.105;CUTS=.055
# split suit into shirt and jeans by connected pieces
su=mk(suit,0);n=len(su.v)
import scipy.sparse.csgraph as cg
A=su.adj();nc,lab=cg.connected_components(A);
jean=np.zeros(n,bool)
for c in range(nc):
    q=lab==c
    if su.v[q][:,1].min()<.5:jean|=q
shirt=su.copy().keep(lambda f:not jean[f[0]]).clean();jeans=su.copy().keep(lambda f:jean[f[0]]).clean();jeans.part=1
shirt=shirt.subdiv();jeans=jeans.subdiv();print('shirt',len(shirt.v),'jeans',len(jeans.v))
armw=lambda m:m.W[:,[i for i,b in enumerate(BN) if b[:-2] in('lowerarm01','lowerarm02','wrist') or b.startswith(('meta','finger'))]].sum(1)
N=jeans.normals()
def hem(m,t,r=.010,depth=.02,out=.0):
    # turn the cut edge inwards so cloth has thickness; tag marks the inner side
    b=m.boundary();ids=sorted({i for e in b for i in e if t[i]>-.004});sx=set(ids);nn=m.normals();r1={};r2={};v=list(m.v);W=list(m.W);tg=list(m.tag);dirn=m._dir
    for i in ids:
        r1[i]=len(v);v.append(m.v[i]-nn[i]*.0032+dirn(i)*.0006);W.append(m.W[i]);tg.append(m.tag[i])
        r2[i]=len(v);v.append(m.v[i]-nn[i]*.0040-dirn(i)*depth);W.append(m.W[i]);tg.append(m.tag[i])
    uvi={}
    for f,t_ in zip(m.F,m.T):
        for a,b_ in zip(f,t_):uvi[a]=b_
    for a,b_ in b:
        if a in sx and b_ in sx:
            for x,y in((lambda i:i,r1.get),(r1.get,r2.get)):m.F.append([b_,a,y(a),y(b_)] if x(a)==a else [x(b_),x(a),y(a),y(b_)]);m.T.append([uvi[b_],uvi[a],uvi[a],uvi[b_]])
    m.v=np.array(v);m.W=np.array(W);m.tag=np.array(tg);m.ring=[(i,r1[i],r2[i]) for i in ids];return m
def limbdir(m,a,b):
    D=[nrm(Jm(b+'.'+s)-Jm(a+'.'+s)) for s in 'LR'];return lambda i:D[0 if m.v[i,0]<0 else 1]
# shorts
jeans.v+=N*.0020;jeans.clip(thigh(jeans.v)-CUTL);
tt=(thigh(jeans.v)-CUTL*.45)/(CUTL*.55);tt=np.clip(tt,0,1);nn=jeans.normals();jeans.v+=nn*(tt*.006)[:,None]   # a little flare
jeans._dir=limbdir(jeans,'upperleg01','lowerleg01');hem(jeans,thigh(jeans.v)-CUTL)
# shirt: rolled sleeves with a doubled cuff
aw=armw(shirt);f=np.where(aw>.02,fore(shirt.v),-1.);shirt.v+=shirt.normals()*.0015
shirt.tag=f;base=shirt.copy();shirt.clip(shirt.tag-CUTS+.004)
cuffs=[]
for off,a0,a1 in((.0052,CUTS-.046,CUTS),(.0092,CUTS-.040,CUTS-.003)):
    c=base.copy();c.clip(c.tag-a1);c.clip(a0-c.tag);nn=c.normals();c.v+=nn*off
    # close both edges down to the sleeve
    b=c.boundary();ids=sorted({i for e in b for i in e});r={};v=list(c.v);W=list(c.W);tg=list(c.tag);uvi={}
    for f_,t_ in zip(c.F,c.T):
        for a,q in zip(f_,t_):uvi[a]=q
    for i in ids:r[i]=len(v);v.append(c.v[i]-nn[i]*(off+.002));W.append(c.W[i]);tg.append(c.tag[i])
    for a,q in b:c.F.append([q,a,r[a],r[q]]);c.T.append([uvi[q],uvi[a],uvi[a],uvi[q]])
    c.v=np.array(v);c.W=np.array(W);c.tag=np.array(tg);cuffs.append(c)
shirt._dir=lambda i:np.array([0,-1.,0]);hem(shirt,np.where(shirt.v[:,1]<1.0,0,-1.),depth=.012)
shirt.tag[:]=0
for c in cuffs:c.tag[:]=1
# ---- body: drop what the clothes cover
dl=np.zeros(len(BO.v),bool);dl[suit['dele']]=1
th=thigh(BO.v);aw=armw(BO);fo=np.where(aw>.02,fore(BO.v),-1.)
dl&=~((th>CUTL-.05)&(BO.v[:,1]<Jm('upperleg01.L')[1]-.12));dl&=~(fo>CUTS-.05)
SOCK=.142
SH=mk(shoe,4);SH._dir=lambda i:np.array([0,1.,0]);SH.clip(SH.v[:,1]-SOCK);hem(SH,SH.v[:,1]-SOCK+.002,depth=.012)
skin=BO.copy();skin.keep(lambda f:not dl[f].all()).clean();skin.clip(SOCK-.015-skin.v[:,1])
# watch on the left wrist
w=bodyfull.copy();w.keep(lambda f:w.v[f[0],0]<-.2);w.clean();f=limb(w.v,'lowerarm01','wrist');c0=LF-.030;w.tag=f;w.clip(w.tag-c0-.008);w.clip(c0-.008-w.tag);nn=w.normals();b=w.boundary();ids=sorted({i for e in b for i in e});
Wmean=w.W.mean(0);w.v+=nn*.0028;v=list(w.v);W_=list(w.W);r={};uvi={}
for f_,t_ in zip(w.F,w.T):
    for a,q in zip(f_,t_):uvi[a]=q
for i in ids:r[i]=len(v);v.append(w.v[i]-nn[i]*.004);W_.append(w.W[i])
for a,q in b:w.F.append([q,a,r[a],r[q]]);w.T.append([uvi[q],uvi[a],uvi[a],uvi[q]])
w.v=np.array(v);w.W=np.tile(Wmean,(len(v),1));w.tag=np.zeros(len(v));w.part=8
hd=nrm(np.mean([Jm(f'finger{k}-1.L') for k in(3,4)],0)-Jm('wrist.L'));ac=nrm(Jm('finger5-1.L')-Jm('finger2-1.L'))
back=nrm(np.cross(hd,ac));
pc=Jm('finger3-2.L')+Jm('finger3-3.L')-2*Jm('finger3-1.L')
if np.dot(back,Jm('finger3-3.L')-Jm('finger3-1.L')-hd*np.dot(hd,Jm('finger3-3.L')-Jm('finger3-1.L')))>0:back=-back
print('back of hand',back)
fd=nrm(Jm('wrist.L')-Jm('lowerarm01.L'));bk=nrm(back-fd*np.dot(back,fd));C=w.v.mean(0);top=C+bk*(((w.v-C)@bk).max())
fc=fr2(bk,fd);vv=[];FF=[]
prof=[(.0165,-.003),(.0175,.001),(.0175,.0055),(.0160,.0072),(.0145,.0074),(.0143,.0066)];n=28
for rad,h in prof:
    for k in range(n):a=k/n*6.28318;vv.append(top+fc@np.array([np.cos(a)*rad,h,np.sin(a)*rad]))
for j in range(len(prof)-1):
    for k in range(n):FF.append([j*n+k,j*n+(k+1)%n,(j+1)*n+(k+1)%n,(j+1)*n+k][::-1])
FF.append([(len(prof)-1)*n+k for k in range(n)][::-1])
dial=M(vv,FF,FF,np.zeros((len(vv),2)),np.tile(Wmean,(len(vv),1)),9)
a=dial.v.mean(0);t_,_=dial.tri();vol=np.einsum('ij,ij->',np.cross(dial.v[t_[:,1]]-dial.v[t_[:,0]],dial.v[t_[:,2]]-dial.v[t_[:,0]]),dial.v[t_[:,0]]-a)
if vol<0:dial.F=[f[::-1] for f in dial.F];dial.T=dial.F
hi=json.load(open('/tmp/rb/dialuv.json')) if 0 else None
dial.uv=np.array([[.5+.5*np.dot(p-top,fc[:,0])/.0145,.5+.5*np.dot(p-top,fc[:,2])/.0145] for p in dial.v])
HA=mk(hair,5);_t=cKDTree(bodyfull.v);_n=bodyfull.normals()
_d,_i=_t.query(HA.v,k=6);_w=1/np.maximum(_d,1e-4)**2;_w/=_w.sum(1,keepdims=True);_b=(bodyfull.v[_i]*_w[...,None]).sum(1);_f=HA.v-_b;HA.v=_b+_f*np.where(np.linalg.norm(_f,axis=1)>.004,.74,1)[:,None]
parts=dict(skin=skin,shirt=shirt,cuff1=cuffs[0],cuff2=cuffs[1],shorts=jeans,shoe=SH,hair=HA,eyes=mk(eyes,6),brow=mk(brow,7),lash=mk(lash,7),strap=w,dial=dial)
parts['lash'].tag[:]=1;parts['strap'].part=8
hW=np.zeros(len(BN));hW[ID['head']]=1
for k in('hair','eyes','brow','lash'):parts[k].W=np.tile(hW,(len(parts[k].v),1))
for k,m in parts.items():print(k,len(m.v),len(m.F))
# shorts hang from the thigh; the shin must not drag their hem
for s_ in 'LR':
    for k in('01','02'):
        j=ID['lowerleg'+k+'.'+s_];jeans.W[:,ID['upperleg02.'+s_]]+=jeans.W[:,j];jeans.W[:,j]=0
# ---------- riding pose ----------
G={}
def par(b):return next(x for x in bm['bones'] if x['name']==b).get('parent')
Rx=lambda t:rotax([1,0,0],-t)               # lean forward (towards -z)
deg=np.pi/180
hips=(Jm('upperleg01.L')+Jm('upperleg01.R'))/2
HIP=np.array([0,1.060,.275]);LEAN=[12,16,20,24]
G['root']=xf(Rx(LEAN[0]*deg),hips,HIP)
for b,l in(('spine05',LEAN[0]+1),('spine04',LEAN[1]-2),('spine03',LEAN[1]+1),('spine02',LEAN[2]),('spine01',LEAN[3]-2)):
    p=par(b) or 'root';G[b]=xf(Rx(l*deg),Jm(b),ap(G[p if p in G else 'root'],Jm(b)))
for b,l in(('neck01',21),('neck02',13),('neck03',6),('head',1)):p=par(b);G[b]=xf(Rx(l*deg),Jm(b),ap(G[p],Jm(b)))
# bars: centre of each grip, its direction (outwards) and radius
GC=np.array([.305,1.035,-.235]);GA=nrm([.105,-.016,.062]);GR=.0165
def ik(a,c,l1,l2,pole):
    d=c-a;L=np.linalg.norm(d);
    if L>(l1+l2)*.998:print('  overreach',L,l1+l2);L=(l1+l2)*.998
    d=nrm(d);k=(l1*l1-l2*l2+L*L)/(2*L);h=np.sqrt(max(0,l1*l1-k*k));p=nrm(pole-d*np.dot(pole,d));return a+d*k+p*h
R={}
for q,s,sd in((0,'R',1),(1,'L',-1)):
    m=np.array([sd,1,1.])
    cl='clavicle.'+s;G[cl]=G['spine01']@xf(rotax([0,1,0],sd*9*deg),Jm(cl),Jm(cl))
    sh=ap(G[cl],Jm('upperarm01.'+s))
    # hand
    wr=Jm('wrist.'+s);kn=np.mean([Jm(f'finger{k}-1.{s}') for k in(2,3,4,5)],0);acr=nrm(Jm('finger5-1.'+s)-Jm('finger2-1.'+s));hd=nrm(kn-wr)
    A=fr2(hd,acr);ga=GA*m;up=nrm(np.array([0,1,0])-ga*ga[1]);fw=nrm(np.cross(up,ga)*(1));fw=fw if fw[2]<0 else -fw
    d=nrm(fw*np.cos(9*deg)-ga*np.sin(9*deg)-up*.22);Bf=fr2(d,ga);RH=Bf@A.T
    c=GC*m;knT=c+up*.0275-fw*.004;G['wrist.'+s]=xf(RH,kn,knT);wT=ap(G['wrist.'+s],wr)
    el=ik(sh,wT,LU,LF,np.array([sd*.55,-.9,.25]))
    hA=nrm(np.cross(Jm('lowerarm01.'+s)-Jm('upperarm01.'+s),wr-Jm('lowerarm01.'+s)));hB=nrm(np.cross(el-sh,wT-el))
    print(s,'elbow deg',np.degrees(np.arccos(np.dot(nrm(el-sh),nrm(wT-el)))),'sh',sh.round(3),'el',el.round(3),'wr',wT.round(3))
    U=fr2(el-sh,hB)@fr2(Jm('lowerarm01.'+s)-Jm('upperarm01.'+s),hA).T;F_=fr2(wT-el,hB)@fr2(wr-Jm('lowerarm01.'+s),hA).T
    from scipy.spatial.transform import Rotation as Ro,Slerp
    def mid(a,b,t):r=Ro.from_matrix([a,b]);return Slerp([0,1],r)(t).as_matrix()
    def untwist(P_,C_,ax,t): # share of C's twist about the bone axis, relative to P
        dR=C_@P_.T;v=Ro.from_matrix(dR).as_quat();a=nrm(ax);tw=2*np.arctan2(np.dot(v[:3],a),v[3]);tw=(tw+np.pi)%(2*np.pi)-np.pi;return tw*t,tw
    ch=G[cl][:3,:3]
    G['shoulder01.'+s]=xf(mid(ch,U,.42),Jm('upperarm01.'+s),sh)
    t,tw=untwist(ch,U,el-sh,1);print('   upper twist',np.degrees(tw))
    G['upperarm01.'+s]=xf(U,Jm('upperarm01.'+s),sh);G['upperarm02.'+s]=G['upperarm01.'+s]
    t,tw=untwist(F_,RH,wT-el,1);print('   wrist twist',np.degrees(tw))
    G['lowerarm01.'+s]=xf(rotax(wT-el,tw*.25)@F_,Jm('lowerarm01.'+s),el);G['lowerarm02.'+s]=xf(rotax(wT-el,tw*.7)@F_,Jm('lowerarm01.'+s),el)
    for k in(1,2,3,4):G[f'metacarpal{k}.{s}']=G['wrist.'+s]
    fr_=.0085
    def segd(p,e):# least distance from grip axis
        t=np.linspace(0,1,9)[:,None];x=p+(e-p)*t-c;x=x-np.outer(x@ga,ga);return np.linalg.norm(x,axis=1).min()
    for k in(2,3,4,5):
        p=ap(G['wrist.'+s],Jm(f'finger{k}-1.{s}'));phi=np.arctan2(.22,1);rr=GR+(.0085 if k<5 else .0075)
        for j in(1,2,3):
            a_=Jm(f'finger{k}-{j}.{s}');b_=Jm(f'finger{k}-{j}.{s}','tail');L=np.linalg.norm(b_-a_);prev=phi
            dir_=lambda f:nrm(fw*np.cos(f)-up*np.sin(f)-ga*np.sin(9*deg)*max(0,np.cos(f))*.6)
            while phi<prev+95*deg and segd(p,p+dir_(phi+.02)*L)>rr:phi+=.02
            fa=nrm(b_-a_);RR=fr2(dir_(phi),ga)@fr2(fa,acr).T;G[f'finger{k}-{j}.{s}']=xf(RR,a_,p);p=p+dir_(phi)*L
    # thumb: search for a relaxed wrap under the grip
    T=[Jm(f'finger1-{j}.{s}') for j in(1,2,3)]+[Jm('finger1-3.'+s,'tail')];p0=ap(G['wrist.'+s],T[0]);d0=[RH@nrm(T[j+1]-T[j]) for j in range(3)];Ls=[np.linalg.norm(T[j+1]-T[j]) for j in range(3)]
    def th_(x):
        P_=[p0]
        for j in range(3):P_.append(P_[-1]+nrm(d0[j]+x[j*3:j*3+3])*Ls[j])
        return P_
    def cost(x):
        P_=th_(x);e=0
        for j,(t_w,r_) in enumerate(((.3,.024),(1,.0275),(1,.0265))):
            y=P_[j+1]-c;y=y-ga*(y@ga);e+=t_w*(np.linalg.norm(y)-r_)**2*4e3
            sdx=segd(P_[j],P_[j+1]);e+=max(0,.0245-sdx)**2*4e4
        y=P_[3]-(c-ga*.050-up*.018+fw*.019);e+=(y@y)*1500;return e+.02*(x@x)
    x=minimize(cost,np.zeros(9),method='BFGS').x;P_=th_(x);
    for j in range(3):
        o=nrm(T[j+1]-T[j]);n_=nrm(P_[j+1]-P_[j]);dd=RH@o;ax=np.cross(dd,n_);sn=np.linalg.norm(ax);RT=rotax(ax,np.arctan2(sn,dd@n_)) if sn>1e-6 else np.eye(3);G[f'finger1-{j+1}.{s}']=xf(RT@RH,T[j],P_[j])
    # leg
    hip=ap(G['root'],Jm('upperleg01.'+s));tilt=.16;fu=np.array([0,np.cos(tilt),-np.sin(tilt)]);ft=np.array([0,-np.sin(tilt),-np.cos(tilt)])
    AH=Jm('foot.'+s)[1]+.006;AB=.112;PEDX=.124
    an=np.array([sd*PEDX,.300,.07])+fu*AH-ft*AB
    kn_=ik(hip,an,LT,LS,np.array([sd*.12,.35,-1.]));hB=nrm(np.cross(kn_-hip,an-kn_))
    fo_=Jm('toe2-1.'+s)-Jm('foot.'+s);fo_[1]=0;fo_=nrm(fo_);hA=nrm(np.cross(np.array([0,1,0]),fo_))  # knee hinge follows the foot direction in the A pose
    hk=nrm(hA*.6+nrm(np.array([-1,0,0]))*.4)*(1 if hA[0]<0 else -1)
    print('   knee deg',np.degrees(np.arccos(np.dot(nrm(kn_-hip),nrm(an-kn_)))),'hinge',hB.round(2),hk.round(2))
    U=fr2(kn_-hip,hB)@fr2(Jm('lowerleg01.'+s)-Jm('upperleg01.'+s),hk).T;F_=fr2(an-kn_,hB)@fr2(Jm('foot.'+s)-Jm('lowerleg01.'+s),hk).T
    G['upperleg01.'+s]=G['upperleg02.'+s]=xf(U,Jm('upperleg01.'+s),hip);G['lowerleg01.'+s]=G['lowerleg02.'+s]=xf(F_,Jm('lowerleg01.'+s),kn_)
    toe=nrm([sd*.09,-np.sin(tilt),-np.cos(tilt)]);G['foot.'+s]=xf(fr2(toe,[1,0,0])@fr2(fo_,[1,0,0]).T,Jm('foot.'+s),an)
    sg=str(q);R.update({'hip'+sg:hip,'knee'+sg:kn_,'ank'+sg:an,'sh'+sg:sh,'el'+sg:el,'wr'+sg:wT})
for b in BN:
    x=b
    while x not in G:x=par(x) or 'root'
    G[b]=G[x]
R['pel']=HIP;R['s1']=ap(G['spine04'],Jm('spine03'));R['s2']=ap(G['spine02'],Jm('spine01'));R['neck']=ap(G['neck01'],Jm('neck01'));R['head']=ap(G['head'],Jm('head'));R['tilt']=.16
R['AH']=AH;R['AB']=AB;R['PX']=PEDX;R['LT']=LT;R['LS']=LS;R['LU']=LU;R['LF']=LF;R['top']=ap(G['head'],Jm('head')+[0,.2,0])
GG=np.stack([G[b] for b in BN])
def lbs(m):
    h=np.c_[m.v,np.ones(len(m.v))];Mx=np.tensordot(m.W,GG,1);return np.einsum('nij,nj->ni',Mx,h)[:,:3]
bodyfull.F=[f for f in bodyfull.F];bp=mush(bodyfull,bodyfull.v,lbs(bodyfull),12);bn=bodyfull.normals(bp)
P_={}
allrest={k:m.v.copy() for k,m in parts.items()}
def push(v,ref,rn,gap,rad=.035,A=None,it=3):
    t=cKDTree(ref)
    for _ in range(it):
        d,i=t.query(v,k=4);w=1/np.maximum(d,1e-4);w/=w.sum(1,keepdims=True);sdv=(((v[:,None]-ref[i])*rn[i]).sum(2)*w).sum(1);nn=(rn[i]*w[...,None]).sum(1);nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9)
        x=np.where(d[:,0]<rad,np.maximum(0,gap-sdv),0)
        if A is not None:
            for _ in range(2):x=np.maximum(x,A@x)
        v=v+nn*x[:,None]
    return v
for k,m in parts.items():
    if k in('hair','eyes','brow','lash','dial','strap'):p=lbs(m)
    else:p=mush(m,m.v,lbs(m),{'skin':12,'shirt':26,'shorts':26,'shoe':4,'sock':8}.get(k,3))
    P_[k]=p
# skin comes from the whole body so cut edges sit exactly where it does
t=cKDTree(bodyfull.v);d,i=t.query(parts['skin'].v);q=d<1e-6;P_['skin'][q]=bp[i[q]]
P_['shorts']=push(P_['shorts'],bp,bn,.005,A=parts['shorts'].adj())
sn_=parts['shorts'].normals(P_['shorts'])
m=parts['shirt'];ring=np.array(m.ring);free=np.ones(len(m.v),bool);free[ring[:,1:].ravel()]=0
# hang the shirt over the shorts: push out, then smooth, treating the hem as one line
core=m.copy();core.F=[f for f in m.F if free[f].all()];core.T=[t for f,t in zip(m.F,m.T) if free[f].all()]
A=core.adj();bd=core.boundary();import scipy.sparse as sp
e=np.array(bd);nv=len(m.v);BA=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(nv,nv)).tocsr();on=np.asarray(BA.sum(1)).ravel()>0;BA=sp.diags(1/np.maximum(np.asarray(BA.sum(1)).ravel(),1))@BA
low=np.clip((1.09-m.v[:,1])/.10,0,1)*(m.tag==0)*free;hemv=np.zeros(nv,bool);hemv[ring[:,0]]=1
p=P_['shirt'];outn=parts['shorts'].normals(P_['shorts'])
sf=np.unique([i for f in parts['shorts'].F for i in f])
for it in range(14):
    q=push(p,bp,bn,.007,it=1);q=push(q,P_['shorts'],outn,.009,rad=.035,it=1);p=np.where(free[:,None],q,p)
    a_=(A@p);b_=(BA@p);s_=np.where(on[:,None],np.where(hemv[:,None],b_,p),a_);p=p+(s_-p)*(low*.55)[:,None]
q=push(p,P_['shorts'],outn,.007,rad=.035,it=1);p=np.where(free[:,None],q,p)
nn=core.normals(p);inn=(A@p)-p;inn/=np.maximum(np.linalg.norm(inn,axis=1,keepdims=True),1e-9)
for i,r,r_ in m.ring:p[r]=p[i]-nn[i]*.003;p[r_]=p[i]-nn[i]*.004+inn[i]*.010
P_['shirt']=p
# where shirt lies on shorts it moves with them, evenly along the hem
d,i=cKDTree(P_['shorts']).query(p,k=3);w=1/np.maximum(d,1e-4);w/=w.sum(1,keepdims=True);W2=(parts['shorts'].W[i]*w[...,None]).sum(1);k_=(np.clip((.035-d[:,0])/.02,0,1)*np.clip((1.07-m.v[:,1])/.06,0,1))[:,None]
for _ in range(3):k_=.5*k_+.5*(m.adj()@k_)
m.W=m.W*(1-k_)+W2*k_
AA=m.adj();lw=(np.clip((1.16-m.v[:,1])/.09,0,1)*(m.tag==0))[:,None]
for _ in range(90):m.W=m.W+(AA@m.W-m.W)*lw*.8
m.W/=m.W.sum(1,keepdims=True)
for k in P_:parts[k].p=P_[k];parts[k].n=parts[k].normals(P_[k])
for m in parts.values():m.__dict__.pop('_dir',None)
import pickle;pickle.dump(dict(parts=parts,R=R,BN=BN,GC=GC,GA=GA,bodyA=bodyfull.v,bodyP=bp),open('/tmp/rb/bake.pkl','wb'))
json.dump({k:(np.round(v,5).tolist() if hasattr(v,'tolist') else v) for k,v in R.items()},open('/tmp/rb/rest.json','w'));print({k:np.round(v,3) for k,v in R.items()})
print('body lowest seat y',bp[(abs(bp[:,0])<.08)&(bp[:,2]>.2)][:,1].min())
TX='/a/textures/'
tex=dict(skin=(TX+'skin_young_caucasian_male_bare.jpg',0),shirt=(TX+'outfit_male_casualsuit03_dye.jpg',0),cuff1=(None,0),cuff2=(None,0),shorts=(TX+'outfit_male_casualsuit03.jpg',0),sock=(None,0),shoe=(TX+'outfit_shoes05.jpg',0),hair=(TX+'hair_short02.png',1),eyes=(TX+'eyes_blue.png',1),brow=(TX+'eyebrows_eyebrow001.png',1),lash=(TX+'eyelashes_eyelashes01.png',1),strap=(None,0),dial=(None,0))
def exp(m,v,k):
    F,T=m.tri();O={};vi=[];ui=[];I=[]
    for f,t in zip(F,T):
        for a,b in zip(f,t):
            if (a,b) not in O:O[(a,b)]=len(vi);vi.append(a);ui.append(b)
            I.append(O[(a,b)])
    nn=m.normals(v);return dict(name=k,p=v[vi].round(5).ravel().tolist(),n=nn[vi].round(4).ravel().tolist(),u=m.uv[ui].round(5).ravel().tolist(),i=I,t=tex[k][0],a=tex[k][1])
json.dump([exp(m,m.v,k) for k,m in parts.items()],open('/tmp/rb/a.json','w'));json.dump([exp(m,m.p,k) for k,m in parts.items()],open('/tmp/rb/r.json','w'))
