import sys;sys.path.insert(0,'/tmp/rb')
from man import *
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
T='a/textures/';rs=np.random.RandomState(3)
im=lambda f,s,m='RGB':np.asarray(Image.open(T+f).convert(m).resize((s,s),Image.LANCZOS),np.float32)/255
def noise(n,sg,seed=0):
    x=nd.gaussian_filter(np.random.RandomState(seed).randn(n,n).astype(np.float32),sg,mode='wrap');return x/x.std()
def rast(F,T_,uv,s,sel):
    d=Image.new('L',(s,s));q=ImageDraw.Draw(d)
    for f,t in zip(F,T_):
        if sel(f):q.polygon([(uv[i][0]*s,(1-uv[i][1])*s) for i in t],fill=255)
    return np.asarray(d)>0
def dil(c,m,n=14):# bleed colour past the island edges
    i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);return c[i[0],i[1]]
out=np.zeros((2048,2048,4),np.float32);out[...,3]=1
# skin: slightly warmer and lighter, evened out
sk=im('skin_young_caucasian_male_bare.jpg',1024);sk=np.clip(sk*[.965,.945,.93],0,1);
# only face, neck, forearms, hands and lower legs are ever seen: flatten the rest of the sheet to plain skin
keep=np.zeros((1024,1024),np.float32);k_=1024/966
for x0,y0,x1,y1 in((612,170,966,840),(0,120,112,215),(625,120,735,215),(115,600,330,850),(395,600,620,850),(345,765,745,966)):keep[int(y0*k_):int(y1*k_),int(x0*k_):int(x1*k_)]=1
keep[int(720*k_):,int(938*k_):]=0;keep=nd.gaussian_filter(keep,7)[...,None];base=np.median(sk[int(140*k_):int(200*k_),int(20*k_):int(100*k_)].reshape(-1,3),0)
sk=sk*keep+base*(1-keep);out[:1024,:1024,:3]=sk
# clothes
s=1024;su=fit('outfit_male_casualsuit03');A=None
import scipy.sparse as sp,scipy.sparse.csgraph as cg
a=[];b=[]
for f in su['F']:
    for i in range(len(f)):a.append(f[i]);b.append(f[(i+1)%len(f)])
nv=len(su['v']);nc,lab=cg.connected_components(sp.coo_matrix((np.ones(len(a)),(a,b)),(nv,nv)));low={c for c in range(nc) if su['v'][lab==c][:,1].min()<-3.5}
jm=rast(su['F'],su['T'],su['uv'],s,lambda f:lab[f[0]] in low);sm=rast(su['F'],su['T'],su['uv'],s,lambda f:lab[f[0]] not in low)
nm=im('outfit_male_casualsuit03_normal.jpg',s)
sh=np.ones((s,s,3),np.float32)*[.455,.475,.315];sh*=(1+.022*noise(s,1.1,1)+.020*noise(s,9,2)+.018*noise(s,34,5))[...,None]
yy,xx=np.mgrid[:s,:s];sh*=(1+.028*np.sin(xx*2.1)*np.sin(yy*2.1))[...,None]
d=nd.distance_transform_edt(sm);seam=np.exp(-(d/1.5)**2)*.30+np.exp(-((d-6)/.9)**2)*.13*(np.sin((xx+yy)*1.1)>-.3);sh*=(1-seam)[...,None]
# placket line and buttons (positions from the pattern piece)
bt=[(234,1270),(233,1331),(236,1388),(236,1450),(239,1511),(240,1575)];k=2048/1932
for x,y in bt:
    X=(x*k)*.5;Y=((y-966)*k+1250)*.5;r=np.hypot(xx-X,yy-Y);sh=np.where((r<4.6)[...,None],sh*.62,sh);q=(r<3.7)[...,None];sh=np.where(q,np.array([.80,.76,.64])*(1-.25*(r>2.7)[...,None]),sh);h=(np.hypot(abs(xx-X)-.9,yy-Y)<.7)[...,None];sh=np.where(h,.35,sh)
je=im('outfit_male_casualsuit03.jpg',s).mean(2);bl=nd.gaussian_filter(np.where(jm,je,0),14)/np.maximum(nd.gaussian_filter(jm.astype(np.float32),14),1e-3)
dt=np.clip(je/np.maximum(bl,.05),.55,1.35);na=np.array([.160,.185,.262])*(1+.6*(dt-1))[...,None]*(1+.02*noise(s,1,7))[...,None]
d=nd.distance_transform_edt(jm);na*=(1-np.exp(-(d/1.5)**2)*.25)[...,None]
cl=np.where(jm[...,None],na,sh);cl=dil(cl,jm|sm);out[:1024,1024:,:3]=cl
# fold normals: a separate file, flat outside the pieces
nn=np.where((jm|sm)[...,None],nm,[.5,.5,1.]);nn=dil(nn,nd.binary_erosion(jm|sm,iterations=2))
Image.fromarray((np.clip(nn,0,1)*255).astype(np.uint8)).save('rider_n.webp',quality=88)
# hair: neutral warm brown
h=im('hair_short02.png',1024,'RGBA');L=h[...,:3].mean(2);m=h[...,3]>.35;L=L/L[m].mean();hc=np.clip(np.array([.315,.205,.135])*np.clip(L,.3,2.1)[...,None]**1.12*[1,1,1],0,1);hc=dil(hc,m);out[1024:,:1024,:3]=hc;out[1024:,:1024,3]=h[...,3]
# shoes: plain tan canvas, cream sole and laces, drawn on the pattern
n=1024;C=np.ones((n,n,3),np.float32)*[.66,.47,.29];C*=(1+.03*noise(n,1.2,11)+.03*noise(n,20,12))[...,None];yy,xx=np.mgrid[:n,:n];C*=(1+.05*np.sin(xx*1.3)*np.sin(yy*1.3))[...,None]
kk=1024/966
def poly(pts,w=0):
    d=Image.new('L',(n,n));q=ImageDraw.Draw(d);P_=[(x*kk,y*kk) for x,y in pts]
    q.polygon(P_,fill=255) if w==0 else q.line(P_,fill=255,width=int(w),joint='curve');return np.asarray(d)>0
edge=poly([(35,320),(105,520),(180,690),(270,830),(335,900),(400,942),(505,962),(560,945),(650,880),(720,790),(800,610),(870,450),(932,290)],3);D=nd.distance_transform_edt(~edge)
def mix(m,c,sd=1.2):
    global C
    a_=nd.gaussian_filter(m.astype(np.float32),sd)[...,None];C=C*(1-a_)+np.asarray(c)*a_*(C*0+1)
def line(m,k):# dark seam round a shape
    global C
    e=m^nd.binary_erosion(m,iterations=3);C*=(1-k*nd.gaussian_filter(e.astype(np.float32),1.)[...,None])
heel=poly([(0,200),(240,250),(215,420),(110,560),(0,560)])|poly([(1000,200),(735,230),(735,430),(850,560),(1000,560)]);mix(heel,[.53,.36,.21]);line(heel,.35)
toe=poly([(250,960),(240,800),(330,745),(420,722),(530,722),(620,745),(720,800),(740,960)]);mix(toe,[.70,.51,.33]);line(toe,.35)
ton=poly([(330,470),(565,470),(545,600),(520,715),(420,715),(395,600)]);mix(ton,[.74,.56,.38]);line(ton,.45)
for i in range(6):
    y=505+i*37;w=112-i*9;x=470;l=poly([(x-w,y+7),(x,y-3),(x+w,y+7)],17);sd=nd.shift(nd.gaussian_filter(l.astype(np.float32),4),(5,0),order=0);C*=(1-.35*sd)[...,None];mix(l,[.92,.88,.79],.8)
    for q in(-1,1):e=np.hypot(xx-(x+q*w)*kk,yy-(y+7)*kk);C=np.where((e<7)[...,None],[.80,.66,.40],C);C=np.where((e<3.4)[...,None],.2,C)
col=poly([(150,250),(240,440),(330,470),(565,470),(650,430),(780,240),(560,160),(250,160)]);mix(col,[.50,.35,.21])
C=np.where((D<50)[...,None],np.array([.91,.87,.77])*(1+.02*noise(n,2,14))[...,None],C);C=np.where((abs(D-52)<3)[...,None],C*.55,C);C=np.where((abs(D-30)<2)[...,None],[.62,.30,.20],C)
so=poly([(200,0),(966,0),(966,205),(640,215),(560,240),(420,275),(300,272),(235,230),(200,150)]);C=np.where(so[...,None],np.array([.62,.47,.32])*(1-.18*(np.sin(xx*.35)>.3))[...,None],C)
sx=poly([(735,815),(966,815),(966,966),(735,966)]);C=np.where(sx[...,None],np.array([.90,.885,.84])*(1-.10*(np.sin(xx*.9)>.2))[...,None],C)
Image.fromarray((np.clip(C,0,1)*255).astype(np.uint8)).save('/tmp/shots/shoe.png')
sm_=lambda x,s:np.asarray(Image.fromarray((np.clip(x,0,1)*255).astype(np.uint8)).resize((s,s),Image.LANCZOS),np.float32)/255
out[1024:1536,1024:1536,:3]=sm_(C,512)
e=im('eyes_blue.png',512,'RGBA');e[...,:3]=np.where((e[...,3]>.5)[...,None],e[...,:3],.7);sat=e[...,:3].max(2)-e[...,:3].min(2);g=e[...,:3]*.5+e[...,:3].mean(2,keepdims=True)*.5;e3=np.where((sat>.2)[...,None],g*1.1,np.clip(e[...,:3]*1.12,0,.93));out[1024:1536,1536:,:3]=e3;out[1024:1536,1536:,3]=e[...,3]
b_=im('eyebrows_eyebrow001.png',512,'RGBA');out[1536:,1024:1536,:3]=np.array([.25,.165,.11]);out[1536:,1024:1536,3]=np.clip(b_[...,3]*1.15,0,1)
l=im('eyelashes_eyelashes01.png',512,'RGBA');out[1536:,1536:,:3]=[.12,.08,.06];out[1536:,1536:,3]=l[...,3]
# small solid patches in the spare corner of the eye tile: strap, dial
Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8),'RGBA').save('rider.webp',quality=90,method=6,exact=True)
Image.fromarray((np.clip(out[...,:3],0,1)*255).astype(np.uint8)).save('/tmp/shots/atlas.png')
