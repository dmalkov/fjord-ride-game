import * as THREE from 'three';import {U,NEAR,FAR,mat,sm,clamp,lerp,LAYER} from './common.js';import {loops} from './paths.js';import {FALLS} from './falls.js';
async function img(url){const r=await fetch(url);const b=await r.blob();return createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'});}
export async function tex(url,o={}){const b=await img(url);const t=new THREE.Texture(b);t.flipY=false;t.premultiplyAlpha=false;t.wrapS=t.wrapT=o.clamp?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=o.aniso||1;t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;return t;}
async function px(url){const b=await img(url);const c=document.createElement('canvas');c.width=b.width;c.height=b.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);return g.getImageData(0,0,c.width,c.height).data;}
export const land={};
const bil=(A,G,x,z)=>{const n=G.n;x=clamp((x-G.x)/G.c-.5,0,n-1.001);z=clamp((z-G.z)/G.c-.5,0,n-1.001);const i=x|0,j=z|0,u=x-i,v=z-j,p=j*n+i;return lerp(lerp(A[p],A[p+1],u),lerp(A[p+n],A[p+n+1],u),v);};
// what you stand on: the ground plus whatever snow lies on it. land.depth is set by the season
land.depth=0;land.h=(x,z)=>bil(land.H,NEAR,x,z)+(land.depth>0?land.depth*bil(land.K,NEAR,x,z):0);land.hf=(x,z)=>bil(land.F,FAR,x,z);
land.any=(x,z)=>x>-505&&x<505&&z>-413&&z<597?land.h(x,z):land.hf(x,z);
land.n=(x,z,e=1)=>{const a=land.any(x-e,z)-land.any(x+e,z),b=land.any(x,z-e)-land.any(x,z+e);const l=Math.hypot(a,b,2*e);return [a/l,2*e/l,b/l];};
land.path=(x,z)=>bil(land.D,NEAR,x,z); // distance to the nearest path centre
export async function loadLand(tick){let got=0;
  const [nh,na,fh,fa]=await Promise.all(['near_h.png','near_ao.webp','far_h.png','far_ao.webp'].map(f=>px('assets/'+f).then(v=>{tick(.18+.05*++got,2);return v;})));
  const dec=(h,a,G,s)=>{const n=G.n,N=n*n,H=new Float32Array(N),T=new Uint8Array(N*4);for(let i=0;i<N;i++)H[i]=(h[i*4]*256+h[i*4+1])/s-70;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const p=j*n+i,l=H[j*n+Math.max(0,i-1)],r=H[j*n+Math.min(n-1,i+1)],u=H[Math.max(0,j-1)*n+i],d=H[Math.min(n-1,j+1)*n+i];const x=(l-r)/(2*G.c),z=(u-d)/(2*G.c),L=1/Math.hypot(x,z,1);T[p*4]=127.5+127*x*L;T[p*4+1]=127.5+127*z*L;T[p*4+2]=h[p*4+2];T[p*4+3]=a[p*4];}return [H,T];};
  const [H,NT]=dec(nh,na,NEAR,90),[F,FT]=dec(fh,fa,FAR,30);land.H=H;land.F=F;land.NT=NT;
  const n=1024,D=new Float32Array(n*n).fill(60),P=new Uint16Array(n*n*4),S=[new Float32Array(n*n).fill(60),new Float32Array(n*n).fill(60)];
  loops.forEach((L,k)=>{const A=S[k],B=new Float32Array(n*n).fill(60);for(let i=0;i<L.n;i++){const cx=L.X[i]-NEAR.x-.5,cz=L.Z[i]-NEAR.z-.5,tx=L.TX[i],tz=L.TZ[i];for(let j=Math.max(0,Math.ceil(cz-24));j<=Math.min(n-1,cz+24);j++)for(let q=Math.max(0,Math.ceil(cx-24));q<=Math.min(n-1,cx+24);q++){const dx=q-cx,dz=j-cz,d=Math.hypot(dx,dz),p=j*n+q;if(d<B[p]){B[p]=d;const side=dx*-tz+dz*tx;A[p]=d>2.2?Math.sign(side)*d:side;}}}
    for(let p=0;p<n*n;p++)D[p]=Math.min(D[p],Math.abs(A[p]));});
  land.D=D;
  // how deep snow drifts here at midwinter: packed flat on the track, soft banks beside it, thin at the water's edge
  const K=new Float32Array(n*n);{const G=11,nv=(x,y)=>{const a=Math.sin(x*127.1+y*311.7)*43758.5453;return a-Math.floor(a);},vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=sm(0,1,x-i),v=sm(0,1,y-j);return lerp(lerp(nv(i,j),nv(i+1,j),u),lerp(nv(i,j+1),nv(i+1,j+1),u),v);};for(let j=0;j<n;j++)for(let i=0;i<n;i++){const p=j*n+i,d=D[p];K[p]=sm(1.75,3.3,d)*sm(.3,1.3,H[p])*(.20+.26*vn(i/G,j/G)+.10*vn(i/4.3,j/4.3)+.12*Math.exp(-(((d-3.1)/1.1)**2)));}}land.K=K;
  const hf=THREE.DataUtils.toHalfFloat;for(let p=0;p<n*n;p++){P[p*4]=hf(S[0][p]);P[p*4+1]=hf(S[1][p]);P[p*4+2]=hf(clamp(H[p],-20,20));P[p*4+3]=hf(K[p]);}
  land.P=P;
  const dt=(d,f,t,lin,int)=>{const x=new THREE.DataTexture(d,n,n,f,t);x.internalFormat=int;x.minFilter=x.magFilter=lin?THREE.LinearFilter:THREE.NearestFilter;x.wrapS=x.wrapT=THREE.ClampToEdgeWrapping;x.needsUpdate=true;return x;};
  U.uNearH.value=dt(H,THREE.RedFormat,THREE.FloatType,false,'R32F');U.uNearN.value=dt(NT,THREE.RGBAFormat,THREE.UnsignedByteType,true,'RGBA8');U.uPath.value=dt(P,THREE.RGBAFormat,THREE.HalfFloatType,true,'RGBA16F');
  const fn=dt(FT,THREE.RGBAFormat,THREE.UnsignedByteType,true,'RGBA8');fn.generateMipmaps=true;fn.minFilter=THREE.LinearMipmapLinearFilter;U.uFarN.value=fn;land.farH=dt(F,THREE.RedFormat,THREE.FloatType,false,'R32F');
  tick(.44,2);const T=await Promise.all([['meadow'],['dirt'],['rock']].map(([f])=>tex(`assets/${f}.webp`,{aniso:8})));[U.uMeadow.value,U.uDirt.value,U.uRock.value]=T;
}
// ---------- ground shader ----------
export const GROUND=/*glsl*/`
vec3 grassCol(vec2 w,float lum,float pat){ // pat: 0 lush .. 1 dry hay
 vec3 d=mix(vec3(.16,.25,.09),vec3(.25,.27,.11),pat),m=mix(vec3(.38,.46,.17),vec3(.52,.50,.22),pat),l=mix(vec3(.62,.66,.30),vec3(.78,.71,.40),pat);
 vec3 g=lum<.5?mix(d,m,lum*2.):mix(m,l,lum*2.-1.);
 // straw in autumn and after the thaw, juicy green in spring
 if(uSeb.y>.0){float k=sat(uSeb.y*1.5-.5*vn(w*.06+40.));vec3 s=mix(vec3(.24,.17,.08),mix(vec3(.55,.43,.21),vec3(.85,.71,.42),sat(lum*2.-1.)),sat(lum*2.));s=mix(s,s*vec3(1.05,.80,.62),smoothstep(.45,.75,vn(w*.035+8.)));g=mix(g,s,k*(.80-.25*(1.-pat)));}
 return mix(g,g*vec3(.98,1.17,.72)+vec3(.0,.03,.0),uSea.w);}
float patch_(vec2 w){return smoothstep(.42,.72,fbm(w*.021+4.));}
`;
const gvs=/*glsl*/`
in vec3 iOff;uniform highp sampler2D uH;uniform vec3 uGrid;out vec3 vW;out float vSk;
void main(){vec2 g=position.xz*iOff.z+iOff.xy;ivec2 c=clamp(ivec2(g+.5),ivec2(0),ivec2(1023));float h=texelFetch(uH,c,0).r;vec2 w=uGrid.xy+(vec2(c)+.5)*uGrid.z;
#ifndef FARM
 h+=uSea.x*texelFetch(uPath,c,0).w;
#else
 vec2 q=abs(w-vec2(0.,92.));if(q.x<490.&&q.y<490.)h-=30.;
#endif
 vSk=position.y;h-=position.y*iOff.z*uGrid.z*1.5;vW=vec3(w.x,h,w.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
const gfs=GROUND+/*glsl*/`
in vec3 vW;in float vSk;uniform float uClipY;
vec3 tri(vec3 p,vec3 n,float s){vec3 b=pow(abs(n),vec3(4.));b/=b.x+b.y+b.z;p*=s;return texture(uRock,p.zy).rgb*b.x+texture(uRock,p.xz).rgb*b.y+texture(uRock,p.xy).rgb*b.z;}
void main(){if(vW.y<uClipY)discard;vec2 w=vW.xz;float dist=length(vW-uCam);
#ifdef FARM
 vec4 t=texture(uFarN,(w-vec2(-5120.,-7000.))/10240.);
#else
 vec4 t=texture(uNearN,nuv(w));
#endif
 vec3 N;N.xz=t.xy*2.-1.;N.y=sqrt(max(.02,1.-dot(N.xz,N.xz)));N=normalize(N);float ao=t.w;float hz=t.z;
 float slope=N.y,H=vW.y;
 vec4 pt=texture(uPath,nuv(w));float outP=max(abs(w.x)-332.,max(w.y-432.,-60.-w.y));float wild=smoothstep(-10.,30.,outP);
 // detail
 float big=fbm(w*.0062+2.),mid=fbm(w*.045);
 vec3 mdA=texture(uMeadow,w*.23).rgb,mdB=texture(uMeadow,w*.043+.3).rgb;float near=smoothstep(70.,8.,dist);
 float cl1=vn(w*.62),cl2=vn(w*.21+7.);float tus=smoothstep(.35,.75,cl1*.6+cl2*.55);float lum=mix(mdB.x*.62+mid*.30+(tus-.5)*.26*smoothstep(420.,120.,dist),mdA.x*.62+mdB.x*.36+(tus-.5)*.14,near*.8);lum-=.10*smoothstep(30.,12.,dist);
 float pat=patch_(w)*.85*(1.-wild*.4);
 // farm fields: mown hay strips and lush paddocks
 float field=0.;
#ifndef FARM
 {vec2 fw=w+vec2(vn(w*.03),vn(w*.03+9.))*9.;vec2 id=floor(fw/vec2(52.,38.));float fh=h1(id+3.);vec2 fe=abs(fract(fw/vec2(52.,38.))-.5)*vec2(52.,38.);float ed=min(26.-fe.x,19.-fe.y);field=step(.62,fh)*smoothstep(.0,1.2,ed)*smoothstep(4.5,9.,min(abs(pt.x),abs(pt.y)))*(1.-wild)*smoothstep(2.,6.,H);
  float rows=.5+.5*sin((fh>.76?fw.x:fw.y)*2.2);lum=mix(lum,.45+.2*mdB.x+.18*rows*smoothstep(160.,40.,dist)+.1*mid,field*.8);pat=mix(pat,fh>.76?.42:.08,field);}
#endif
 vec3 alb=grassCol(w,sat(lum),pat);float bumpy=0.;vec3 n=N;
 n.xz+=(vec2(mdB.x,mdA.x)-.45)*.22*(1.-near*.5);n.xz+=(vec2(vn(w*.62+vec2(.35,0.)),vn(w*.62+vec2(0.,.35)))-cl1)*.55*smoothstep(300.,90.,dist)*(1.-near);
 // forest canopy tint on the wild slopes
 float fcr=0.;float forest=wild*smoothstep(430.,300.,H+big*160.)*smoothstep(.52,.72,slope+mid*.15)*smoothstep(.33,.52,big+.12*mid)*smoothstep(1.,5.,H);
 if(forest>.01){float c1=texture(uMeadow,w*.0105).y,cc=vn(w*.16),c2=vn(w*.31+5.);float lf=texture(uMeadow,w*.052).x;float cr=cc*.45+c2*.25+lf*.45-.06;vec3 fc=mix(vec3(.08,.16,.09),vec3(.27,.36,.13),smoothstep(.25,.8,cr));fcr=cr;
  if(uSea.y>.0){float q=vn(w*.02+60.);vec3 ac=mix(vec3(.30,.16,.05),mix(vec3(.72,.48,.12),vec3(.66,.26,.09),smoothstep(.52,.75,q)),smoothstep(.2,.8,cr));fc=mix(fc,ac,smoothstep(.0,.35,uSea.y*1.3-vn(w*.011+31.))*(1.-uSea.z)*smoothstep(.62,.38,vn(w*.016+3.)));}
  fc=mix(fc,mix(vec3(.17,.15,.15),vec3(.36,.32,.30),cr),uSea.z*.6);fc=mix(fc,fc*vec3(1.05,1.25,.8)+vec3(.02,.05,0.),uSea.w);
  alb=mix(alb,fc*(.75+.5*c1),forest);n.xz+=forest*(vec2(vn(w*.16+vec2(.9,0.)),vn(w*.16+vec2(0.,.9)))-cc)*1.1;ao=mix(ao,ao*(.6+.6*cr),forest);}
 // rock: steep ground, benches, crags
 float rk=smoothstep(.77,.64,slope+(mid-.5)*.34+(texture(uRock,w*.03).x-.45)*.22)*wild;float crag=smoothstep(.63,.75,fbm(w*.011+9.))*wild*smoothstep(260.,520.,H);rk=max(rk,crag*.8);
 if(rk>.01){vec3 rA=tri(vW*vec3(1.,.8,1.)+17.,N,.0105),rB=tri(vW,N,.036),rC=tri(vW*vec3(1.,.7,1.),N,.0034);float far=smoothstep(3200.,500.,dist);vec3 rD=tri(vW,N,.16);float nr=smoothstep(900.,120.,dist);vec3 r=rC*.40+rA*.36+mix(rA,rB,nr)*.16+mix(rB,rD,nr)*.08;r.x=(r.x-.45)*2.1+.47;float strat=.5+.5*sin(H*.075+fbm(w*.01)*7.);
  vec3 rc=mix(vec3(.25,.27,.31),vec3(.66,.64,.62),sat(r.x*1.15-.08+.12*strat));rc=mix(rc,rc*vec3(1.02,.97,.91),big);float wet=smoothstep(.55,.75,fbm(vec2((w.x+w.y)*.05,H*.004+w.x*.01)));rc*=1.-.28*wet;float moss=smoothstep(.60,.72,slope+(rA.x-.45)*.55+(rB.x-.45)*.30*nr+mid*.28)*smoothstep(700.,350.,H);rc=mix(rc,vec3(.25,.36,.13)*(.6+r.x*.7),moss*.85);
  alb=mix(alb,rc,rk);n+=rk*(vec3(r.y-.5,0.,r.z-.5)*3.2)*(.55+.45*far);ao=mix(ao,ao*(.62+.6*r.x),rk);}
 // alpine heath fades grass to olive and grey
 float alp=smoothstep(300.,620.,H+mid*120.);alb=mix(alb,mix(vec3(.38,.42,.20),vec3(.50,.49,.42),mdB.x),alp*(1.-rk)*.8);
 if(uSeb.y>.0){float a2=smoothstep(110.,420.,H+mid*160.)*(1.-rk)*(1.-forest)*uSeb.y;alb=mix(alb,mix(mix(vec3(.42,.17,.08),vec3(.62,.24,.10),mdB.x),mix(vec3(.60,.42,.14),vec3(.74,.55,.24),mdB.x),smoothstep(.40,.62,vn(w*.013)+.25*(mdB.x-.5))),a2*.85*wild);}
 float wk=smoothstep(480.,120.,uSeb.x);
 float sn=smoothstep(uSeb.x,uSeb.x+100.,H+(big-.5)*300.+(mid-.5)*110.-hz*160.+N.x*70.+wk*((vn(w*.33)-.5)*60.+(mdA.x-.5)*50.*near))*smoothstep(mix(.60,.40,wk),mix(.70,.60,wk),slope+(mid-.5)*.16+(.62-ao)*.55+wk*(texture(uRock,w*.021).x-.45)*.30);
 float wn=sn*wk*(1.-forest*.62*smoothstep(.42,.74,fcr));sn*=1.-wk;
 alb=mix(alb,vec3(.95,.97,1.),sn);n=mix(n,N,sn*.8);
 // shore stones
 float shore=smoothstep(1.35,.45,H+mid*.9-.3);if(shore>.0){vec3 s=texture(uRock,w*.14).rgb;alb=mix(alb,mix(vec3(.26,.27,.25),vec3(.62,.60,.55),s.x)*mix(1.,.55,smoothstep(.35,.08,H)),shore);n.xz+=(s.yz-.5)*shore;}
#ifndef FARM
 // cart track: two worn wheel ruts, grass crown between
 {float d=min(abs(pt.x),abs(pt.y));if(d<4.){vec3 dt=texture(uDirt,w*.36).rgb,db=texture(uDirt,w*.083+.4).rgb;float ed=(mdA.x-.42)*.75+(.5-dt.x)*.5*near+(vn(w*1.7)-.5)*.55+(vn(w*.5)-.5)*.35;
  float trk=smoothstep(1.36,1.02,d+ed*.55);float fork=smoothstep(.12,.5,abs(abs(pt.x)-abs(pt.y)))*smoothstep(4.6,3.2,max(abs(pt.x),abs(pt.y)));float crown=(1.-fork)*smoothstep(.32,.13,d+ed*.36)*smoothstep(.30,.62,fbm(w*.12+3.)+.12);
  float g=sat(trk-crown*.92);vec3 dc=mix(vec3(.46,.41,.37),vec3(.93,.87,.80),sat(.10+dt.x*.92+(db.x-.55)*.70+.02));dc*=1.-.16*exp(-pow((d-.64)/.22,2.));
  alb=mix(alb,dc,g);n=normalize(mix(n,N,g*.85));n.xz-=(dt.yz-.5)*g*1.25*near;ao=mix(ao,ao*(.8+.35*dt.x),g);
  float rim=smoothstep(2.0,1.2,d)*(1.-g);alb=mix(alb,alb*vec3(.86,.88,.8),rim*.5);}}
#endif
 // far flowers as flecks of paint
 {float fl=texture(uMeadow,w*.21+.17).z*smoothstep(110.,20.,dist)*(1.-wild)*(1.-field)*smoothstep(2.2,3.4,min(abs(pt.x),abs(pt.y)))*smoothstep(.42,.6,fbm(w*.05+20.))*uSeb.w;float k=h1(floor(w*2.));vec3 fc=k<.45?vec3(.98,.98,.94):k<.75?vec3(1.,.84,.18):vec3(.66,.50,.92);alb=mix(alb,fc,sat(fl*1.4));}
#ifndef FARM
 // fallen leaves, thickest under the trees and swept to the edges of the track
 if(uSea.y*uSea.z>.0||uSea.y>.3){float pd=min(abs(pt.x),abs(pt.y));float dn=smoothstep(.42,.70,vn(w*.075+12.)*.7+.3*vn(w*.6))*.75+.35*smoothstep(.45,1.1,pd)*smoothstep(2.2,1.2,pd);dn*=smoothstep(.35,1.,uSea.y)*(.35+.65*uSea.z)*smoothstep(75.,25.,dist)*(1.-wild)*smoothstep(1.2,2.,H)*step(uSeb.x,460.);
  for(int i=0;i<2;i++){vec2 q=w*(i==0?6.5:9.)+float(i)*17.;vec2 id=floor(q),r=h22(id+3.);if(h1(id+9.)<dn*.72){vec2 e=q-id-.5-(r-.5)*.4;float a=r.x*6.28;e=mat2(cos(a),sin(a),-sin(a),cos(a))*e;float k=smoothstep(1.,.75,length(e*vec2(2.6,4.4)));float t=fract(r.y*7.);vec3 lc=t<.55?vec3(.92,.68,.16):t<.82?vec3(.88,.44,.10):vec3(.66,.16,.09);alb=mix(alb,lc*(.75+.4*r.x),k);}}}
#endif
 float spk=0.,trw=0.;
 if(wk>0.){float l=dot(alb,vec3(.3,.55,.15));alb=mix(alb,l*vec3(1.02,1.,1.03),wk*.62);}
 if(wn>.003){ // winter: soft drifts, a packed track, frost that glints
  float pd=9.;vec3 sc=SNOW;vec3 sN=N;vec2 g=vec2(vn(w*.19+vec2(.6,0.))-vn(w*.19-vec2(.6,0.)),vn(w*.19+vec2(0.,.6))-vn(w*.19-vec2(0.,.6)));vec2 g2=vec2(vn(w*vec2(.9,.5)+vec2(.5,0.))-vn(w*vec2(.9,.5)),vn(w*vec2(.9,.5)+vec2(0.,.5))-vn(w*vec2(.9,.5)));
  float fl=smoothstep(900.,60.,dist);sN.xz-=(g*.42*fl+g2*.22*smoothstep(90.,15.,dist))*(1.-rk*.6);
  sc*=.965+.07*mdB.x*near;
#ifndef FARM
  pd=min(abs(pt.x),abs(pt.y));vec3 dt=texture(uDirt,w*.36).rgb;trw=smoothstep(1.62,1.18,pd+(vn(w*1.7)-.5)*.35);float rut=exp(-pow((pd-.64)/.20,2.));
  sc=mix(sc,vec3(.83,.895,.975)*(.93+.12*dt.x)*(1.-.09*rut),trw);sN.xz=mix(sN.xz,N.xz-(dt.yz-.5)*.55*near-vec2(g2)*.12,trw);
  wn*=1.-trw*smoothstep(.55,.0,uSea.x)*smoothstep(.42,.60,dt.x*.4+vn(w*.45)*.6+.10*rut);
#endif
  wn*=smoothstep(.02,.26,H+(mdA.x-.5)*.25);
  alb=mix(alb,sc,wn);n=normalize(mix(n,normalize(sN),wn));ao=mix(ao,sat(ao*1.15+.08),wn);
  if(dist<34.){vec3 v=normalize(uCam-vW),hv=normalize(v+uSun);for(int i=0;i<2;i++){vec2 q=w*(i==0?62.:30.);vec2 id=floor(q),r=h22(id),f=q-id-.5-(r-.5)*.6;vec3 fn=normalize(vec3(r.x-.5,.55,r.y-.5));float s=smoothstep(.9945,.9995,dot(fn,hv)*.5+.5);float px=length(fwidth(q));spk+=s*smoothstep(.30,.08,length(f)/(max(1.,px*1.2)))*smoothstep(1.3,.4,px)*(i==0?1.:.8);}spk*=wn*(1.-trw*.6);}
 }
 n=normalize(n);float nl=dot(n,uSun);float lit=smoothstep(-.02,.62,nl)*smoothstep(-.04,.14,dot(N,uSun));lit=mix(lit,smoothstep(-.03,.40,nl),wn);
 float sh=horizonSh(hz)*mix(.44,1.,cloudSh(w));
#ifndef FARM
 sh*=mapSh(vW+N*.03,.00007);
#endif
 vec3 c=lightUp(alb,lit*sh,sat(ao*1.15));c+=vec3(.10,.15,.22)*sn*(1.-lit*sh);{float L=lit*sh;c=mix(c,alb*snowLit(L,ao),wn);c+=uSunCol*spk*sh*1.1;}
 // sun through grass tips
 float bk=pow(sat(dot(normalize(vW-uCam),uSun)),3.);c+=vec3(.30,.30,.05)*bk*lit*sh*(1.-rk)*(1.-sn)*(1.-wn)*.5;
 c+=vec3(.12,.10,.05)*sn*lit*sh;
 // where the tyres meet the track: a tight dark touch under each wheel and a faint pool beneath the bike (uWh.y is the gap to the ground)
 if(dist<30.){vec2 ax=normalize(uWhB.xz-uWhA.xz),pe=vec2(-ax.y,ax.x);float k=0.;for(int i=0;i<2;i++){vec3 q=i==0?uWhA:uWhB;vec2 d=w-q.xz,e=vec2(dot(d,ax),dot(d,pe));e*=e;k=max(k,(.62*exp(-e.x/.014-e.y/.0011)+.34*exp(-e.x/.075-e.y/.012))*exp(-max(q.y,0.)*9.));}
  vec2 d=w-(uWhA.xz+uWhB.xz)*.5,e=vec2(dot(d,ax),dot(d,pe));e*=e;k+=.16*exp(-e.x/.42-e.y/.05)*exp(-max(uWhA.y,0.)*3.);c*=1.-min(k,.85);}
 o_=vec4(haze(c,vW),1.);}`;
function gridGeo(k){ // k cells with a skirt
  const m=k+3,V=[],I=[];for(let j=0;j<m;j++)for(let i=0;i<m;i++){const sk=(i==0||j==0||i==m-1||j==m-1)?1:0;V.push(clamp(i-1,0,k),sk,clamp(j-1,0,k));}
  for(let j=0;j<m-1;j++)for(let i=0;i<m-1;i++){const a=j*m+i,b=a+1,c=a+m,d=c+1;if((i+j)&1)I.push(a,c,b,b,c,d);else I.push(a,c,d,a,d,b);}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setIndex(I);return g;}
const mkInst=(geo,cap,m)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(cap*3),3);a.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('iOff',a);geo.instanceCount=0;const o=new THREE.Mesh(geo,m);o.frustumCulled=false;o.layers.enable(LAYER.REFL);return o;};
export function buildLand(scene){
  const nm=mat(gvs,gfs,{uniforms:{uH:U.uNearH,uGrid:{value:new THREE.Vector3(NEAR.x,NEAR.z,1)}}}),fm=mat(gvs,gfs,{defines:{FARM:1},uniforms:{uH:{value:land.farH},uGrid:{value:new THREE.Vector3(FAR.x,FAR.z,10)}}});
  const C=32,lods=[1,2,4,8];const NM=lods.map(s=>mkInst(gridGeo(C/s),1024,nm));NM.forEach(o=>scene.add(o));
  // chunk bounds for culling
  const B=[];for(let j=0;j<32;j++)for(let i=0;i<32;i++){let lo=1e9,hi=-1e9;for(let q=0;q<=C;q+=4)for(let p=0;p<=C;p+=4){const h=land.H[Math.min(1023,j*C+q)*1024+Math.min(1023,i*C+p)];lo=Math.min(lo,h);hi=Math.max(hi,h);}if(hi<-1.5)continue;const nf=FALLS.some(f=>Math.abs(NEAR.x+i*C+16-f[2])<60&&Math.abs(NEAR.z+j*C+16-f[1])<60);B.push({i:i*C,j:j*C,nf,box:new THREE.Box3(new THREE.Vector3(NEAR.x+i*C-1,lo-8,NEAR.z+j*C-1),new THREE.Vector3(NEAR.x+i*C+C+1,hi+2,NEAR.z+j*C+C+1))});}
  const FM=lods.map(s=>mkInst(gridGeo(C/s),1024,fm));FM.forEach(o=>scene.add(o));const FB=[];
  for(let j=0;j<32;j++)for(let i=0;i<32;i++){const cx=FAR.x+(i*C+16)*10,cz=FAR.z+(j*C+16)*10;let lo=1e9,hi=-1e9;for(let q=0;q<=C;q+=2)for(let p=0;p<=C;p+=2){const h=land.F[Math.min(1023,j*C+q)*1024+Math.min(1023,i*C+p)];lo=Math.min(lo,h);hi=Math.max(hi,h);}if(hi<-1)continue;if(Math.abs(cx)<300&&Math.abs(cz-92)<300)continue;const d=Math.hypot(cx,cz-100);const nf=FALLS.some(f=>Math.abs(cx-f[2])<260&&Math.abs(cz-f[1])<260);FB.push({i:i*C,j:j*C,l:d<1500||nf?0:d<3600?1:2,box:new THREE.Box3(new THREE.Vector3(cx-170,lo-60,cz-170),new THREE.Vector3(cx+170,hi+10,cz+170))});}
  const fr=new THREE.Frustum(),M=new THREE.Matrix4(),v=new THREE.Vector3();
  land.update=(cam,lodK=1)=>{M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(M);const cnt=[0,0,0,0],cf=[0,0,0];
    for(const b of B){if(!fr.intersectsBox(b.box))continue;const d=b.box.distanceToPoint(cam.position)*lodK;const l=d<55?0:d<150?1:d<330||b.nf?2:3;NM[l].geometry.attributes.iOff.setXYZ(cnt[l]++,b.i,b.j,lods[l]);}
    for(const b of FB){if(!fr.intersectsBox(b.box))continue;const l=Math.min(2,b.l+(lodK>1.5?1:0));FM[l].geometry.attributes.iOff.setXYZ(cf[l]++,b.i,b.j,lods[l]);}
    NM.forEach((o,k)=>{o.geometry.instanceCount=cnt[k];o.geometry.attributes.iOff.needsUpdate=true;o.visible=cnt[k]>0;});FM.forEach((o,k)=>{o.geometry.instanceCount=cf[k]||0;o.geometry.attributes.iOff.needsUpdate=true;o.visible=cf[k]>0;});};
}
