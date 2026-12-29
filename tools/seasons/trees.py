# Draws assets/winter.webp: leafless trees and a shrub with snow lying on the branches.
# Channels: R snow, G paint lightness, B bark (0 birch white .. 1 dark twig), A coverage. Cells: 2x2, trees stand on the lower edge.
# Usage: python3 trees.py ../../assets/winter.webp
import sys,math,random
import numpy as np
from PIL import Image,ImageDraw
C=1024;SS=2;N=C*SS
def tree(seed,kind):
    R=random.Random(seed);segs=[]
    def limb(x,y,a,L,w,lev,birch):
        n=max(4,int(L/(16*SS)));px,py=x,y;kids=[]
        droop=(.0,.012,.045,.075)[min(lev,3)]*(1.0 if birch else .35);st=L/n
        for i in range(n):
            t=(i+1)/n;a+=R.gauss(0,.045+.03*lev)
            # branches first reach up, then hang
            if lev>0:a+=(droop*(2.2*t-.5))*(1 if math.cos(a)*1>0 else -1)
            if lev==0:a=-math.pi/2+math.sin(i*.55+seed)*.018
            qx,qy=px+math.cos(a)*st,py+math.sin(a)*st;w0=w*(1-.80*(i/n)),w*(1-.80*t)
            segs.append((px,py,qx,qy,max(1.5,w0[0]),max(1.4,w0[1]),lev));px,py=qx,qy;kids.append((px,py,a,t))
        return kids
    birch=kind!='round'
    if kind=='shrub':
        for i in range(17):
            a=-math.pi/2+R.uniform(-1.05,1.05);L=N*R.uniform(.20,.36)*(1-.25*abs(a+math.pi/2))
            for (x,y,b,t) in limb(N/2+R.uniform(-1,1)*N*.05,N-2,a,L,7*SS,1,False):
                if t>.2:
                    for s in(-1,1):
                        if R.random()<.8:
                            for (x2,y2,b2,t2) in limb(x,y,b+s*R.uniform(.35,.8),L*.36*(1.15-t),2.6*SS,2,False):
                                if R.random()<.6:limb(x2,y2,b2+R.choice((-1,1))*R.uniform(.4,.8),L*.12,1.5*SS,3,False)
        return segs
    H=N*.90;trunk=limb(N/2,N,-math.pi/2,H,(17 if birch else 21)*SS,0,birch);side=1
    for (x,y,a,t) in trunk:
        if t<(.20 if birch else .24):continue
        k=R.choice((0,1,1,1,2))
        for _ in range(k):
            side=-side;env=(math.sin(min(1,(t-.12)/.88*1.02)*math.pi)**.6 if birch else math.sin(min(1,(t-.1)/.9)*math.pi)**.5)
            L=N*(.27 if birch else .33)*(.35+.65*env)*R.uniform(.5,1.15)*(1.05-.45*t)+N*.02
            spread=(R.uniform(.45,.85) if birch else R.uniform(.55,1.1))*(1.1-.45*t)
            for (x1,y1,a1,t1) in limb(x,y,a+side*spread,L,(6.6 if birch else 8)*SS*(1.15-.75*t),1,birch):
                if t1<.18:continue
                for s in(-1,1):
                    if R.random()<.78:
                        L2=L*.42*(1.15-.6*t1)*R.uniform(.7,1.15)
                        for (x2,y2,a2,t2) in limb(x1,y1,a1+s*R.uniform(.35,.85),L2,2.9*SS,2,birch):
                            if R.random()<.8:
                                a3=a2+R.choice((-1,1))*R.uniform(.3,.8)
                                if birch:a3=a3+(math.pi/2-a3 if math.cos(a3)>0 else math.pi/2-a3)*.30
                                limb(x2,y2,a3,N*R.uniform(.018,.05),1.6*SS,3,birch)
    return segs
def draw(segs,seed):
    R=random.Random(seed+9);A=Image.new('L',(N,N),0);S=Image.new('L',(N,N),0);G=Image.new('L',(N,N),128);B=Image.new('L',(N,N),200)
    da,ds,dg,db=(ImageDraw.Draw(i) for i in(A,S,G,B))
    def ln(d,p,w,c):
        d.line(p,fill=c,width=max(1,round(w)));r=w/2
        if w>4:d.ellipse((p[2]-r,p[3]-r,p[2]+r,p[3]+r),fill=c)
    for (x,y,x1,y1,w,w1,l) in sorted(segs,key=lambda s:-s[6]):
        W=(w+w1)/2;p=(x,y,x1,y1);g=int(255*(.42+.3*R.random()));ln(da,p,W,255);ln(ds,p,W,0);ln(dg,p,W,g);ln(db,p,W,(30 if l==0 else 120 if l==1 else 215))
        if l==0: # lit side and dark bark bands
            o=W*.22;ln(dg,(x-o,y,x1-o,y1),W*.5,225)
            if R.random()<.7:
                yy=(y+y1)/2;h=W*R.uniform(.10,.28);db.ellipse((x-W*.5,yy-h,x+W*R.uniform(.0,.5),yy+h),fill=235)
        # snow lies on whatever is not steep
        hor=abs(x1-x)/max(1e-3,math.hypot(x1-x,y1-y))
        if l and hor>.22:
            sw=max(2.6,W*.62+(3.4,4.6,3.6,2.6)[l]*SS*.62*hor);o=W*.35+sw*.30
            q=(x,y-o,x1,y1-o);ln(da,q,sw,255);ln(ds,q,sw,255);ln(dg,q,sw,int(255*(.78+.22*R.random())))
            ln(dg,(x,y-o+sw*.3,x1,y1-o+sw*.3),max(1,sw*.35),150)
    im=[np.asarray(i.resize((C,C),Image.BOX),np.float32) for i in(S,G,B,A)]
    # bleed paint outwards so thin twigs do not pick up a dark fringe
    from scipy.ndimage import gaussian_filter
    a=im[3]/255;out=[]
    for ch in im[:3]:
        n=np.zeros_like(a);w=np.zeros_like(a)
        for s in(1.2,4,14):
            ga=gaussian_filter(a,s);k=np.clip(1-w,0,1)*np.clip(ga*30,0,1);n+=k*gaussian_filter(ch*a,s)/np.maximum(ga,1e-4);w+=k
        out.append(np.where(a>.95,ch,n/np.maximum(w,1e-4)))
    return np.dstack(out+[np.clip(im[3]*1.25,0,255)]).clip(0,255).astype(np.uint8)
O=np.zeros((2*C,2*C,4),np.uint8)
for i,(s,k) in enumerate(((3,'birch'),(12,'birch'),(5,'round'),(8,'shrub'))):
    O[(i//2)*C:(i//2+1)*C,(i%2)*C:(i%2+1)*C]=draw(tree(s,k),s)
O[:4,:,3]=0;O[C:C+4,:,3]=0;O[:,:3,3]=0;O[:,C-3:C+3,3]=0;O[:,-3:,3]=0
Image.fromarray(O,'RGBA').save(sys.argv[1],quality=80,method=6,exact=True)
