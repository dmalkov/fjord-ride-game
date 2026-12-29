import * as THREE from 'three';import {REST} from './rest.js';import {U,mat,rng,lerp,clamp,sm,LAYER} from './common.js';import {land} from './land.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const VS=(hull)=>/*glsl*/`in vec3 aCol;in vec4 aUV;out vec3 vC,vN,vW;out vec4 vA;
#ifdef WORLD
out float vS;
#else
in vec3 aP2,aN2;uniform float uFat;
#endif
void main(){vA=aUV;
#ifdef WORLD
 vec3 P0=position,N0=normal;
#else
 vec3 P0=mix(position,aP2,uFat),N0=mix(normal,aN2,uFat);
#endif
 vC=aCol;float hw=(aUV.z>2.5&&aUV.z<3.5)?aUV.y*aUV.y*.0075:0.;vec3 n=normalize(mat3(modelMatrix)*N0);vec4 w=modelMatrix*vec4(P0,1.);
#ifdef WORLD
 vS=snowK(w.xz,w.y);if(aUV.z>29.5&&aUV.z<30.5){float k=smoothstep(0.,1.,uSea.x*1.35-.35*h1(floor(w.xz*.06)));w.y+=aUV.x*k-(1.-k)*.07;}
 if(aUV.z>16.5&&aUV.z<17.5)w.y-=2.7*smoothstep(.25,.95,max(uSea.z,uSea.w)); // the hay is only out from summer to autumn
#endif
w.x+=hw*sin(uTime*9.+position.y*40.+position.x*25.);w.y+=hw*.7*sin(uTime*12.3+position.x*50.);${hull?'float d=length(w.xyz-uCam);w.xyz+=n*(.00062*d+.0006)*step(aUV.w,.5);w.xyz+=normalize(w.xyz-uCam)*.012;':''}vN=n;vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
// aUV: x around, y along, z part id, w no-outline flag
const FS=/*glsl*/`in vec3 vC,vN,vW;in vec4 vA;
void main(){vec3 n=normalize(vN);vec3 v=normalize(uCam-vW);if(dot(n,v)<0.)n=-n*.6+v*.2;n=normalize(n);float part=floor(vA.z+.5),snw=0.;vec3 c=vC;float gloss=0.,wrapK=.0;float occ=1.,fo=0.;vec3 em=vec3(0.);
 if(part==1.){ // shirt: yoke seam, centre pleat, stitched hem
  float y=vA.y,x=vA.x;float px=fwidth(y)*1.2;float yo=smoothstep(.006+px,.0,abs(y-.80-.012*cos(x*6.283*2.)));float back=smoothstep(.30,.18,abs(x-.25));occ-=.30*yo*back;float pl=smoothstep(.02,.0,abs(abs(x-.25)-.016))*smoothstep(.62,.80,y)*step(y,.80);occ-=.16*pl;float hem=smoothstep(.004+px,.0,abs(y-.035));occ-=.22*hem;
  float bx=x-.25;vec2 p1=vec2(abs(bx)*15.+y*9.,y*1.9-abs(bx)*3.+sign(bx)*4.);float k1=smoothstep(.80,.45,y);fo=(vn(p1)-vn(p1+vec2(.38,.05)))*1.0*k1*smoothstep(.0,.13,abs(bx));vec2 p2=vec2(bx*22.+sin(y*5.)*.8,y*1.3);fo+=(vn(p2+9.)-vn(p2+9.+vec2(.35,0.)))*.85*smoothstep(.45,.05,y);vec2 p3=vec2((abs(bx)-.20)*16.,y*15.);fo+=(vn(p3+3.)-vn(p3+3.+vec2(.2,.3)))*1.15*smoothstep(.55,.74,y)*smoothstep(.08,.18,abs(bx));occ*=.95+.09*fbm(vec2(x*16.,y*7.+x*5.));}
 else if(part==18.){vec2 p1=vec2(vA.x*6.283,vA.y*9.);p1=vec2(sin(p1.x)*1.5+p1.y*.5,p1.y+cos(p1.x)*1.2);fo=(vn(p1*1.3)-vn(p1*1.3+vec2(.25,.32)))*1.15*smoothstep(.12,.5,vA.y);}
 else if(part==19.){float sd=step(.53,vA.x)*step(vA.x,.97);occ-=.35*(smoothstep(.02,.0,abs(vA.x-.53))+smoothstep(.02,.0,abs(vA.x-.97)));float lc=step(.42,vA.y)*step(vA.y,.70)*smoothstep(.07,.05,abs(vA.x-.25));float ln=step(.5,fract(vA.y*26.));c=mix(c,vec3(.95,.93,.88),lc*ln*(1.-sd));occ-=.10*sd*step(.5,fract(vA.y*30.));}
 else if(part==2.){float hem=smoothstep(.02,.0,abs(vA.y-.94));occ-=.28*hem;float s=smoothstep(.012,.0,abs(fract(vA.x+.5)-.5));occ-=.3*s;vec2 p1=vec2(vA.x*9.+vA.y*2.,vA.y*4.);fo=(vn(p1)-vn(p1+vec2(.28,.22)))*.75;}
 else if(part==3.){float st=sin(vA.x*6.283*22.)*.5+.5;c*=.80+.32*st*smoothstep(1.,.2,vA.y)+.05;gloss=.18;}
 else if(part==4.){vec2 q=vA.xy*vec2(26.,10.);float ro=floor(q.y);float we=sin((q.x+mod(ro,2.)*.5)*6.283)*.5+.5;float g=smoothstep(.0,.25,fract(q.y))*smoothstep(1.,.75,fract(q.y));c*=.42+.78*(.35+.65*we)*g;}
 else if(part==5.)gloss=.85;
 else if(part==20.){float t=vA.x*110.;c*=.72+.45*smoothstep(.25,.4,abs(fract(t)-.5));gloss=.06;}
 else if(part==21.){gloss=.5;c*=.75+.55*pow(1.-abs(dot(n,v)),2.)+.25;occ=1.12;if(c.r>.8&&c.g<.3)em=vec3(1.,.10,.05)*uLamp*1.2;else if(vC.g>.9)em=vec3(1.,.93,.75)*uLamp*1.4;}
 else if(part==22.){c*=.80+.25*sin(vA.y*150.);gloss=.05;}
 else if(part==6.){wrapK=.12;}
 else if(part==24.){c=mix(c,vec3(.115,.115,.12)*(.9+.2*step(.5,fract(vA.x*140.))),FATK);}
 else if(part==23.){c*=.70+.42*(.5+.5*cos(vA.x*6.283))*(.75+.25*cos(vA.y*6.283));wrapK=.15;}
 else if(part==7.){float s=smoothstep(.10,.04,abs(vA.y-.12));c=mix(c,vec3(.93,.90,.84),s);}
 float nl=dot(n,uSun)+fo;occ*=1.+fo*.35;float hz=texture(uNearN,nuv(vW.xz)).z;float sh=horizonSh(hz)*mix(.40,1.,cloudSh(vW.xz))*(mapSh(vW+n*.03,.0005)*.28+.18*(mapSh(vW+n*.03+vec3(.16,.0,.05),.0005)+mapSh(vW+n*.03+vec3(-.14,.06,.08),.0005)+mapSh(vW+n*.03+vec3(.04,.15,-.12),.0005)+mapSh(vW+n*.03+vec3(-.03,-.13,.12),.0005)));
 float lit=smoothstep(-.06-wrapK,.34,nl)*sh;float up=n.y*.5+.5;
 vec3 shade=c*mix(vec3(.40,.43,.52),uSkyCol*1.05,up)*.98+c*vec3(.16,.17,.08)*(1.-up)*sh;if(part==6.)shade=c*vec3(.66,.52,.52)*(.75+.35*up);
 vec3 col=mix(shade,c*uSunCol,lit)*occ;
SNOWCOL if(part==6.)col+=vec3(.20,.05,.02)*lit*(1.-lit)*1.6;
 vec3 h=normalize(v+uSun);col+=uSunCol*gloss*pow(sat(dot(n,h)),40.)*sh*.9;vec3 rf=reflect(-v,n);col=mix(col,mix(vec3(.30,.36,.30),mix(uHaze,uSkyCol*.7,sat(rf.y)),smoothstep(-.1,.15,rf.y))*(.6+.5*c),gloss*.45);
 float rim=pow(1.-sat(dot(n,v)),3.);col+=uSunCol*c*rim*.55*smoothstep(-.3,.5,dot(n,uSun)+.2)*sh;col+=uSkyCol*rim*.05;
 o_=vec4(haze(col,vW)+em,0.);}`;
const FSR='uniform float uFat;'+FS.replace('SNOWCOL','').replace('FATK','smoothstep(.15,.8,uFat)');
const OL=/*glsl*/`in vec3 vC,vN,vW;in vec4 vA;void main(){o_=vec4(haze(vC*vec3(.50,.46,.50)*mix(.8,1.1,uSkyCol.b),vW),0.);}`;
const WPARTS=/*glsl*/`
 else if(part==8.){ // painted clapboard
  float w=vA.x*5.6,id=floor(w),f=fract(w);float px=fwidth(w);float g=smoothstep(.10+px,.02,f)*smoothstep(1.4,.35,px);occ*=1.-.34*g;c*=.95+.09*h1(vec2(id,3.))+.08*(vn(vec2(id*7.,vA.y*2.2))-.5);c=mix(c,c*vec3(.72,.66,.62),smoothstep(.9,0.,vA.y)*.35*vn(vec2(w*2.,vA.y*6.)));}
 else if(part==9.){ // slate / pantile rows
  float r=vA.y*4.2,id=floor(r),x=vA.x*5.+mod(id,2.)*.5;float px=fwidth(r);float e=smoothstep(.0,.22,fract(r));float k=smoothstep(1.1,.35,px);occ*=mix(.88,.60+.40*e,k);occ*=mix(1.,.86+.14*smoothstep(0.,.12,fract(x)),k);c*=.82+.36*h1(vec2(floor(x),id));c=mix(c,vec3(.36,.40,.22),.35*smoothstep(.55,.8,vn(vA.xy*1.3)));}
 else if(part==10.){float l=texture(uMeadow,vA.xy*.22).r;float p=vn(vA.xy*.9);c=mix(vec3(.20,.31,.09),mix(vec3(.60,.62,.22),vec3(.44,.58,.16),p),sat(l*1.25-.05+.2*(p-.5)));}
 else if(part==11.){vec3 q=texture(uRock,vA.xy*.32).rgb;vec2 b=vA.xy*vec2(1.7,2.6);b.x+=mod(floor(b.y),2.)*.5+.2*h1(floor(b.yy));vec2 f=fract(b);float j=smoothstep(.0,.13,f.x)*smoothstep(.0,.16,f.y);c*=(.55+.7*q.x)*(.75+.4*h1(floor(b)))*mix(.45,1.,j);}
 else if(part==12.){vec3 r=reflect(-v,n);c=mix(vec3(.10,.15,.20),vec3(.62,.76,.88),smoothstep(-.1,.7,r.y+.25*vn(vA.xy*3.)));gloss=.55;vec2 f=abs(vA.xy-.5);float cu=step(.20,f.x)*step(vA.y,.98);c=mix(c,vec3(.90,.89,.84),cu*.55);em=uWin*vec3(1.,.66,.27)*(.62+.5*vn(vW.xz*.16+vW.y*.4))*(1.-.34*cu)*(.72+.42*vn(vA.xy*vec2(3.,2.)+vW.xz));em*=smoothstep(.22,.42,vn(floor(vW.xz*.09+.5)*1.7+floor(vW.y*.33)));}
 else if(part==13.){float g=vn(vec2(vA.x*14.,vA.y*3.))*.5+vn(vec2(vA.x*40.,vA.y*5.))*.5;c*=.66+.62*g;c=mix(c,vec3(.45,.50,.26),.35*smoothstep(.62,.8,vn(vA.xy*2.7+vW.xz))*sat(n.y));}
 else if(part==14.){vec3 b=pow(abs(n),vec3(4.));b/=b.x+b.y+b.z;vec3 q=texture(uRock,vW.zy*.33).rgb*b.x+texture(uRock,vW.xz*.33).rgb*b.y+texture(uRock,vW.xy*.33).rgb*b.z;c=mix(vec3(.30,.31,.33),vec3(.78,.76,.72),sat(q.x*1.2-.1));n=normalize(n+vec3(q.y-.5,0.,q.z-.5)*1.3);float ms=smoothstep(.50,.72,n.y*.75+vn(vW.xz*2.1+vW.y)*.45+q.x*.12-.14);vec3 mc=mix(vec3(.26,.29,.07),vec3(.66,.60,.16),vn(vW.xz*9.+vW.y*5.));c=mix(c,mc,ms*.92);occ*=.55+.55*q.x+.25*ms;occ=min(occ,1.05);}
 else if(part==15.){float w=vA.x*4.6;float f=fract(w);float px=fwidth(w);occ*=1.-.55*smoothstep(.10+px,.03,f)*smoothstep(1.2,.4,px);c*=.80+.35*h1(vec2(floor(w),1.))+.15*(vn(vec2(w*3.,vA.y*5.))-.5);}
 else if(part==17.){float a=vn(vec2(vA.x*90.,vA.y*9.)),b=vn(vec2(vA.x*31.,vA.y*4.)+7.);c*=.55+.45*a+.4*b;c=mix(c,vec3(.45,.52,.20),.35*smoothstep(.5,.8,vn(vW.xz*.7)));wrapK=.1;}
 else if(part==16.){c*=.86+.2*vn(vW.xz*22.+vW.y*17.);wrapK=.15;}
`;
// snow on everything that faces up: roofs, sills, rails, boulders, boats
const WSNOW=/*glsl*/`
 if(part==30.){snw=1.;c=SNOW*.93*(.97+.06*vn(vW.xz*7.));gloss=0.;occ=1.;wrapK=.10;}
 else if(vS>.0&&part!=12.){float m=smoothstep(.40,.72,n.y+(vn(vW.xz*2.3+vW.y)-.5)*.40+(vn(vW.xz*11.+vW.y*7.)-.5)*.22)*vS*(part==16.?.45:1.);if(part==10.)m=vS;c=mix(c,SNOW*.93,m);occ=mix(occ,1.,m);gloss*=1.-m;snw=m;}
`;
let WM=null;export const worldMat=()=>WM||(WM=mat(VS(false),FS.replace('FATK','0.').replace('in vec3 vC,vN,vW;','in float vS;in vec3 vC,vN,vW;').replace('SNOWCOL','if(snw>0.)col=mix(col,SNOW*snowLit(lit,.45+.55*up),snw);').replace("float nl=dot(n,uSun)+fo;",WPARTS+WSNOW+"float nl=dot(n,uSun)+fo;").replace("o_=vec4(haze(col,vW)+em,0.);","o_=vec4(haze(col,vW)+em,1.);"),{defines:{WORLD:1},side:THREE.DoubleSide}));
const FAT={value:0},COLD={value:0};let RM,BM;export const riderMat=()=>RM||(RM=mat(VS(false),FSR,{uniforms:{uFat:FAT},side:THREE.DoubleSide}));
const SKVS=/*glsl*/`in vec4 aB,aW,aX;uniform mat4 uB[16];uniform float uWind,uCold;out vec3 vN,vW,vR,vCl;out vec2 vT;out float vAo,vEx;flat out int vP;
void main(){mat4 m=uB[int(aB.x+.5)]*aW.x+uB[int(aB.y+.5)]*aW.y+uB[int(aB.z+.5)]*aW.z+uB[int(aB.w+.5)]*aW.w;vec3 p=position;vR=p;vP=int(aX.y*255.+.5);vCl=vec3(0.);for(int i=0;i<4;i++){float b=aB[i]+.5,k=aW[i];if(b>4.&&b<8.)vCl.x+=k;else if(b>8.&&b<12.)vCl.y+=k;else if(b>14.)vCl.z+=k;}if(vP==2)p+=normal*uCold*(vCl.x*.011+vCl.y*.013+vCl.z*.0045);if(vP==0)p+=normal*uCold*.004;vAo=aX.x;vEx=aX.z;vT=uv;
 // the loose shirt tail lifts and flutters
 if(vP==0){float h=smoothstep(1.24,1.04,p.y)*smoothstep(.26,.38,p.z),w=uWind;p.z+=h*(.004+.018*w+.007*w*sin(uTime*13.+p.x*22.)+.006*w*sin(uTime*8.3+p.x*9.));p.y+=h*w*(.006+.008*sin(uTime*10.7+p.x*17.));float b=smoothstep(1.12,1.26,p.y)*smoothstep(1.50,1.38,p.y)*smoothstep(.20,.30,p.z);p.z+=b*w*(.004+.003*sin(uTime*15.+p.y*30.+p.x*11.));}
 vec4 q=modelMatrix*(m*vec4(p,1.));vN=normalize(mat3(modelMatrix)*(mat3(m)*normal));vW=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;
 // keep the shirt tail in front of the shorts, and the shorts in front of the leg, where they touch
 float k=vP==0?.022*smoothstep(1.22,1.14,position.y):vP==1?.011:0.;if(k>0.){vec4 g=projectionMatrix*viewMatrix*vec4(q.xyz-normalize(q.xyz-uCam)*k,1.);gl_Position.z=g.z/g.w*gl_Position.w;}}`;
const SKFS=/*glsl*/`in vec3 vN,vW,vR,vCl;in vec2 vT;in float vAo,vEx;flat in int vP;uniform float uCold;uniform sampler2D uRid,uRidN;
void main(){vec4 tx=texture(uRid,vT);vec3 tn=texture(uRidN,vec2(vT.x*2.-1.,vT.y*2.)).xyz*2.-1.;vec3 dx=dFdx(vW),dy=dFdy(vW);vec2 ux=dFdx(vT),uy=dFdy(vT);
 if(vP==5&&tx.a<.42)discard;if(vP==7&&tx.a<(vEx>.5?.62:.30))discard;if(vP==6&&tx.a<.5)discard;
 vec3 n=normalize(vN),v=normalize(uCam-vW),c=tx.rgb;float gloss=0.,wrapK=0.,occ=1.,sp=30.;if(!gl_FrontFacing)n=-n;
 float cw=0.;if(uCold>.0){if(vP==5&&vR.y>1.735-.02*vR.z&&uCold>.5)discard;cw=step((vP==0?(vR.y-1.)*.7+.25:vCl.x>.3||vCl.z>.3?.25+length(vR-vec3(sign(vR.x)*.184,1.486,.087))*.9:(1.15-vR.y)*.9)+.03*vn(vR.xy*90.+vR.z*70.),uCold*1.12);}
 if(vP<2){ // cloth: folds from the normal sheet
  float det=ux.x*uy.y-ux.y*uy.x;vec3 T=(dx*uy.y-dy*ux.y)*sign(det),B=(dy*ux.x-dx*uy.x)*sign(det);T-=n*dot(T,n);B-=n*dot(B,n);float tl=length(T),bl=length(B);if(tl>1e-9&&bl>1e-9)n=normalize(n*max(tn.z,.2)+T/tl*tn.x*1.15-B/bl*tn.y*1.15);if(!gl_FrontFacing)c*=.55;}
 else if(vP==2){wrapK=.13;gloss=.05;sp=18.;c=mix(c,vec3(.215,.140,.092),vEx);}
 else if(vP==4){gloss=.02;}
 else if(vP==5){wrapK=.10;}
 else if(vP==6){gloss=.4;sp=60.;}
 else if(vP==8){c=vec3(.30,.19,.12);gloss=.12;}
 else if(vP==9){float r=length(vT-.5)*2.;vec2 q=vT-.5;c=vec3(.93,.92,.88);float an=atan(q.y,q.x);c=mix(c,vec3(.16),step(.74,r)*step(r,.90)*step(.965,cos(an*12.)));c=mix(c,vec3(.12),step(length(vec2(q.x*9.,q.y-.13)),.16)+step(length(vec2(q.y*9.,q.x-.10)),.13));if(r>1.02||r>.99)c=vec3(.74,.76,.78);gloss=.45;}
 // winter clothes: a red wool jumper with a white and navy yoke, dark trousers, mittens
 if(cw>.0){bool sl=vP==2&&vCl.x>.45&&vCl.x>=vCl.z,lg=vP==2&&vCl.y>.40,hd=vP==2&&vCl.z>.45&&vCl.z>vCl.x;float fw=length(fwidth(vR));
  if(vP==0||sl){gloss=0.;wrapK=.12;vec2 k;if(sl)k=vec2(atan(vR.z-.08,vR.y-1.3)*.05,length(vR-vec3(sign(vR.x)*.184,1.486,.087)));else k=vec2(atan(vR.x,vR.z-.08+.0)*.17,1.50-vR.y);
   vec2 g=k/.0125,id=floor(g),f=fract(g);float fx=abs(mod(id.x,8.)-4.);float r=id.y;c=vec3(.66,.085,.075);vec3 wh=vec3(.94,.92,.87),nv=vec3(.075,.13,.25);
   float b0=sl?6.:4.;float q=r-b0;if(q>=0.&&q<13.){float dz=abs(q-6.);c=q<1.||q>11.?wh:q<2.||q>10.?nv:nv;if(q>=2.&&q<=10.){if(abs(dz-(4.-fx))<.5||(dz<.5&&fx<1.5)||(dz>3.5&&fx>3.5))c=wh;else if(dz+fx>5.5)c=vec3(.66,.085,.075);}}
   else if(q>=13.){if(mod(id.x,4.)<.5&&mod(id.y,6.)<.5||mod(id.x+2.,4.)<.5&&mod(id.y+3.,6.)<.5)c=wh;}
   if(vP==0&&vR.y<1.12)c=mix(nv,nv*1.6,step(.5,fract(g.x)));
   float st=smoothstep(.0045,.0015,fw);c*=mix(1.,.80+.34*sin(f.y*3.1416)*(.7+.3*abs(f.x*2.-1.)),st);}
  else if(vP==3||vP==4){float l=dot(c,vec3(.33));c=mix(vec3(.10,.055,.035),vec3(.34,.20,.12),l*1.3);gloss=.10;}
  else if(vP==1||lg){c=vec3(.115,.135,.185)*(.92+.16*vn(vR.xy*60.));wrapK=.06;gloss=.03;float se=smoothstep(.004,.001,abs(vR.x-sign(vR.x)*.205));c*=1.+.25*se;}
  else if(hd){c=vec3(.115,.13,.18);wrapK=.08;gloss=.02;c*=.85+.3*vn(vR.xz*260.);}}
 float ao=vAo;float nl=dot(n,uSun);float hz=texture(uNearN,nuv(vW.xz)).z;float sh=horizonSh(hz)*mix(.40,1.,cloudSh(vW.xz));
 vec3 q0=vW+normalize(vN)*.022;float ms=mapSh(q0,.0004)*.34+.165*(mapSh(q0+vec3(.13,.0,.05),.0004)+mapSh(q0+vec3(-.11,.05,.07),.0004)+mapSh(q0+vec3(.03,.12,-.10),.0004)+mapSh(q0+vec3(-.03,-.10,.10),.0004));sh*=ms;
 float lit=smoothstep(-.10-wrapK,.60,nl)*sh*smoothstep(.02,.40,ao);float up=n.y*.5+.5;occ*=.50+.53*ao;
 vec3 amb=mix(vec3(.40,.42,.48),uSkyCol*1.12,up)+vec3(.17,.17,.08)*(1.-up)*(.35+.65*sh);bool sk=vP==2&&!(cw>.0&&(vCl.x>.45||vCl.y>.40||vCl.z>.45));vec3 shade=c*amb;if(sk)shade=c*mix(vec3(.62,.50,.48),vec3(.74,.66,.67),up)*(.84+.3*up)*mix(vec3(1.),uSkyCol/vec3(.42,.56,.74),.5);
 vec3 col=mix(shade,c*uSunCol*(sk?.90:1.),lit)*occ;if(sk)col+=vec3(.16,.04,.015)*lit*(1.-lit)*1.4*ao*(1.-vEx);
 vec3 h=normalize(v+uSun);col+=uSunCol*gloss*pow(sat(dot(n,h)),sp)*sh;if(vP==5)col+=uSunCol*c*pow(sat(1.-abs(dot(normalize(vec3(0.,1.,.3)-n*n.y),h))),6.)*.9*sh*sat(nl+.2);float rim=pow(1.-sat(dot(n,v)),3.2);col+=uSunCol*c*rim*(.6+(sk?.3:0.))*smoothstep(-.35,.45,nl+.15)*sh*ao;col+=uSkyCol*c*rim*.35*ao*up;
 o_=vec4(haze(col,vW),0.);}`;
const bodyMat=()=>BM||(BM=mat(SKVS,SKFS,{uniforms:{uB:{value:Array.from({length:16},()=>new THREE.Matrix4())},uWind:{value:0},uCold:COLD,uRid:{value:null},uRidN:{value:null}},side:THREE.DoubleSide}));
const addMesh=(par,g,g2=g)=>{g.setAttribute('aP2',g2.attributes.position);g.setAttribute('aN2',g2.attributes.normal);if(g2.attributes.position.count!==g.attributes.position.count)console.error('bike shapes differ',g.attributes.position.count,g2.attributes.position.count);const m=new THREE.Mesh(g,riderMat());m.frustumCulled=false;m.layers.enable(LAYER.SHADOW);par.add(m);return m;};
// ---------- static mesh builder for the bicycle ----------
export class Build{constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.i=[];}
  add(g,col,part=0,no=0,m){g=g.index?g:g;if(m)g.applyMatrix4(m);const o=this.p.length/3,P=g.attributes.position,N=g.attributes.normal,T=g.attributes.uv;for(let i=0;i<P.count;i++){this.p.push(P.getX(i),P.getY(i),P.getZ(i));this.n.push(N.getX(i),N.getY(i),N.getZ(i));this.c.push(...col);this.u.push(T?T.getX(i):0,T?T.getY(i):0,part,no);}const I=g.index;if(I)for(let i=0;i<I.count;i++)this.i.push(o+I.getX(i));else for(let i=0;i<P.count;i++)this.i.push(o+i);return this;}
  tube(pts,r,col,part=5,o={}){const c=pts.length===2?new THREE.LineCurve3(pts[0],pts[1]):new THREE.CatmullRomCurve3(pts,!!o.closed,'centripetal');return this.add(new THREE.TubeGeometry(c,o.seg||(pts.length===2?1:pts.length*5),r,o.rad||8,!!o.closed),col,part,o.no||0);}
  ball(p,r,col,part=5,s=V(1,1,1)){return this.add(new THREE.SphereGeometry(r,12,9),col,part,0,new THREE.Matrix4().compose(p,new THREE.Quaternion(),s));}
  cyl(a,b,r,col,part=5,r2=r,seg=14){const d=b.clone().sub(a),l=d.length();const g=new THREE.CylinderGeometry(r2,r,l,seg);return this.add(g,col,part,0,new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1)));}
  geo(){const g=new THREE.BufferGeometry();const f=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));f('position',this.p,3);f('normal',this.n,3);f('aCol',this.c,3);f('aUV',this.u,4);g.setIndex(this.i);return g;}}
const TEAL=[.13,.31,.36],STEEL=[.70,.73,.75],DARK=[.11,.11,.12],LEATHER=[.52,.28,.14],WICK=[.60,.41,.23],CHROME=[.78,.80,.82];
const RW=.345,HR=V(0,RW,.53),HF=V(0,RW,-.60),BB=V(0,.30,.07),SEAT=V(0,.955,.30),HT0=V(0,.66,-.40),HT1=V(0,.93,-.31);
const CREAM=[.93,.89,.78],BRASS=[.86,.68,.36],RUB=[.13,.13,.135],TAN=[.70,.54,.35];
// every part of the bicycle is built twice from the same steps, slim and fat, so the shader can swell one into the other
function wheel(front,F){const b=new Build(),R=new THREE.Matrix4().makeRotationY(Math.PI/2);const tr=F?.0465:.0185,rim=F?RW-.093:RW-.0445,hw=F?.066:.044;
  // tyre: tan wall with a black, blocked tread
  b.add(new THREE.TorusGeometry(RW-tr-.0015,tr,16,72),TAN,24,0,R);{const g=new THREE.TorusGeometry(RW-(F?.0455:.0165),F?.0455:.0170,16,72),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),r=Math.hypot(x,y),z=P.getZ(i);P.setXYZ(i,x,y,z*(r<RW-(F?.034:.010)?.97:1.06));}b.add(g,RUB,20,0,R);}
  // tread blocks: they stand up on the fat tyre and stay hidden inside the slim one
  for(let i=0;i<58;i++)for(let k=0;k<4;k++){const u=(k-1.5)*.52+(i&1?.13:-.13),a=(i+(k&1)*.5)/58*6.2832,q=F?1:.02,rr0=F?.0462:.004,g=new THREE.BoxGeometry(.0165*q,.0075*q,.0155*q);const m=new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(0,RW-(F?.0462:.018),0)).multiply(new THREE.Matrix4().makeRotationZ(-u)).multiply(new THREE.Matrix4().makeTranslation(0,rr0,0));b.add(g,[.095,.095,.10],0,0,m);}
  {const g=new THREE.TorusGeometry(rim,F?.0105:.0085,8,72);g.scale(1,1,F?3.3:1.5);b.add(g,STEEL,5,0,R);}b.add(new THREE.TorusGeometry(rim-.011,F?.006:.0032,5,72),CHROME,5,0,R);
  const hr=front?.017:.030;b.cyl(V(-hw,0,0),V(hw,0,0),front?.0135:.020,CHROME,5,front?.0135:.020,20);for(const s of[-1,1]){const h=F?.046:.024;b.cyl(V(s*h,0,0),V(s*(h+.0035),0,0),hr+.012,CHROME,5,hr+.012,24);b.cyl(V(s*hw,0,0),V(s*(hw+.016),0,0),.0085,STEEL,5,.0085,8);b.ball(V(s*(hw+.018),0,0),.008,CHROME);}
  for(let i=0;i<36;i++){const a=i/36*6.2832,s=i&1?1:-1,k=((i>>1)&1?1:-1)*1.05,h=F?.0478:.0258,e=rim-.0075,x=F?.012:.002;b.tube([V(s*h,Math.sin(a+k)*(hr+.008),Math.cos(a+k)*(hr+.008)),V(s*x,Math.sin(a)*e,Math.cos(a)*e)],.00115,[.52,.54,.56],0,{rad:3});b.ball(V(s*x,Math.sin(a)*(e+.002),Math.cos(a)*(e+.002)),.0024,BRASS,0);}
  b.tube([V(0,-(rim-.005),0),V(0,-(rim-.040),0)],.0028,BRASS,5);for(const a of[1.1,4.24])b.add(new THREE.BoxGeometry(.006,.026,.066),[.96,.62,.14],5,0,new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(0,0,F?RW*.50:RW*.60)));return b.geo();}
function fender(b,c,a0,a1,F){const P=[],n=26,w=F?.004:.029,r0=F?RW-.045:RW+.020;const g=new THREE.BufferGeometry(),pos=[],nor=[],uv=[],ix=[];for(let i=0;i<=n;i++){const a=lerp(a0,a1,i/n);for(let k=0;k<=6;k++){const t=k/6*2-1,r=r0+(F?.002:.012)*(1-t*t);const y=Math.sin(a),z=Math.cos(a);pos.push(t*w,c.y+y*r,c.z+z*r);const nx=t*.75,q=Math.sqrt(1-nx*nx);nor.push(nx,y*q,z*q);uv.push(0,0);}}for(let i=0;i<n;i++)for(let k=0;k<6;k++){const a=i*7+k;ix.push(a,a+1,a+7,a+1,a+8,a+7);}g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);b.add(g,CHROME,5);}
const t1=V(),t2=V(),t3=V();
function ik(a,c,l1,l2,pole,out){const d=t1.copy(c).sub(a);let L=d.length();const m=(l1+l2)*.998;if(L>m){d.multiplyScalar(m/L);L=m;}d.normalize();const k=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-k*k));const p=t2.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();return out.copy(a).addScaledVector(d,k).addScaledVector(p,h);}
const loadTex=async(u,mip)=>{const t=await new THREE.TextureLoader().loadAsync(u);t.flipY=false;t.anisotropy=8;t.premultiplyAlpha=false;return t;};
export async function loadRider(){const bu=bodyMat().uniforms;[bu.uRid.value,bu.uRidN.value]=await Promise.all([loadTex('assets/rider.webp'),loadTex('assets/rider_n.webp')]);const t=atob((await (await fetch('assets/rider.json')).json()).b64),u8=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u8[i]=t.charCodeAt(i);const b=u8.buffer;const h=new Int32Array(b,0,2),n=h[0],m=h[1];const D=new DataView(b,8,n*24),P=new Float32Array(n*3),N=new Int8Array(n*4),X=new Uint8Array(n*4),B=new Uint8Array(n*4),W=new Uint8Array(n*4),Q=new Uint16Array(n*2),u=new Uint8Array(b,8,n*24);for(let i=0;i<n;i++){const o=i*24;P[i*3]=D.getInt16(o,true)/16000;P[i*3+1]=D.getInt16(o+2,true)/16000+1;P[i*3+2]=D.getInt16(o+4,true)/16000;X[i*4]=u[o+6];X[i*4+1]=u[o+7];X[i*4+2]=u[o+11];Q[i*2]=D.getUint16(o+20,true);Q[i*2+1]=D.getUint16(o+22,true);for(let k=0;k<4;k++){N[i*4+k]=u[o+8+k];B[i*4+k]=u[o+12+k];W[i*4+k]=u[o+16+k];}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));const na=new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(N,4),3,0,true);g.setAttribute('normal',na);g.setAttribute('uv',new THREE.BufferAttribute(Q,2,true));g.setAttribute('aX',new THREE.BufferAttribute(X,4,true));g.setAttribute('aB',new THREE.BufferAttribute(B,4,false));g.setAttribute('aW',new THREE.BufferAttribute(W,4,true));g.setIndex(new THREE.BufferAttribute(new Uint32Array(b.slice(8+n*24)),1));return g;}
export function buildRider(scene,bodyGeo){
  const root=new THREE.Group(),lean=new THREE.Group();root.add(lean);scene.add(root);
  // frame: lugged tubes with cream lining
  const HTr=(x,y,z)=>V(x,y,z).sub(HT0);const frame0=F=>{const f=new Build(),w=F?.021:0;const st=V(0,.86,.275),lug=(p,q,r,k=.055)=>{const d=q.clone().sub(p).normalize();f.cyl(p,p.clone().addScaledVector(d,k),r*1.16,TEAL,5,r*1.10,16);f.cyl(p.clone().addScaledVector(d,k-.001),p.clone().addScaledVector(d,k+.004),r*1.09,CREAM,5,r*1.06,16);};
  const D0=V(0,.690,-.392),D1=V(0,.845,-.338),ST1=V(0,.605,.170);
  f.tube([D0,BB],.0205,TEAL,5,{rad:14});const tt=[D1,V(0,.735,-.18),V(0,.655,.0),ST1];f.tube(tt,.0155,TEAL,5,{rad:14,seg:24});f.tube([BB,st],.0170,TEAL,5,{rad:14});lug(D0,BB,.0205);lug(BB,D0,.0205,.045);lug(BB,st,.0170,.05);lug(D1,tt[1],.0155,.05);f.cyl(V(0,.585,.1625),V(0,.628,.178),.0196,TEAL,5,.0196,16);
  f.cyl(HT0.clone().add(V(0,-.025,-.008)),HT1,.0215,TEAL,5,.0215,18);for(const t of[-.02,1])f.cyl(HT0.clone().lerp(HT1,t).add(V(0,-.007,0)),HT0.clone().lerp(HT1,t).add(V(0,.007,.002)),.0265,CHROME,5,.0265,18);f.add(new THREE.CylinderGeometry(.013,.013,.004,18),BRASS,5,0,new THREE.Matrix4().makeRotationX(Math.PI/2-.3).setPosition(0,.80,-.3755));
  f.cyl(V(-.040-w*.7,.30,.07),V(.040+w*.7,.30,.07),.0245,TEAL,5,.0245,18);f.cyl(st.clone().add(V(0,-.02,-.004)),st.clone().add(V(0,.012,.002)),.0215,CHROME,5,.0215,14);f.cyl(st,SEAT.clone().add(V(0,-.035,0)),.0125,CHROME);f.cyl(V(-.022,.862,.292),V(.022,.862,.292),.005,STEEL);
  for(let k=0;k<2;k++)f.tube([V(0,.44,.107+k*0),V(0,.442,.108)],.018,CREAM); // pinstripe band
  for(const s of[-1,1]){f.tube([V(s*(.022+w*.6),.302,.10),V(s*(F?.066:.042),.310,F?.19:.24),V(s*(.056+w),RW-.005,.525)],.0098,TEAL,5,{rad:10});f.tube([V(s*.015,.805,.262),V(s*(F?.066:.040),.62,.365),V(s*(.056+w),RW+.010,.525)],.0080,TEAL,5,{rad:10});f.add(new THREE.BoxGeometry(.006,.040,.048),CHROME,5,0,new THREE.Matrix4().makeTranslation(s*(.058+w),RW,.530));
    // mudguard stays; the fat bike rides without guards, so they fold into the axle
    f.tube(F?[V(s*.079,RW,.530),V(s*.079,RW+.004,.532),V(s*.079,RW+.008,.534)]:[V(s*.060,RW,.545),V(s*.050,.50,.70),V(s*.032,.60,.80)],.0030,CHROME);f.tube(F?[V(s*.079,RW,.530),V(s*.079,RW-.004,.532),V(s*.079,RW-.008,.534)]:[V(s*.060,RW-.012,.545),V(s*.050,.345,.72),V(s*.032,.42,.893)],.0030,CHROME);}
  {const a=.030+w*1.0,c=.031+w*.9;f.tube([V(-a,.705,.319),V(a,.705,.319)],.0070,TEAL);f.tube([V(-c,.305,.150),V(c,.305,.150)],.0070,TEAL);}
  fender(f,HR,-.36,2.95,F);
  // tail light on the mudguard, red glass in a chrome shell
  {const p=F?V(0,.700,.722):V(0,.565,.835),m=new THREE.Matrix4().makeRotationX(F?0:-.55).setPosition(p.x,p.y,p.z+.03);f.add(new THREE.BoxGeometry(.048,.070,.022),CHROME,5,0,m.clone());f.add(new THREE.BoxGeometry(.040,.060,.012),[.88,.09,.06],21,0,m.clone().multiply(new THREE.Matrix4().makeTranslation(0,0,.014)));}
  // rear rack: slim, two rails
  for(const s of[-1,1]){f.tube([V(s*.058,.735,.300),V(s*.060,.742,.42),V(s*.060,.742,.70),V(s*.040,.742,.735),V(0,.742,.742)],.0052,CHROME,5,{rad:8});f.tube([V(s*(.058+w),RW+.012,.535),V(s*(.062+w*.8),.56,.585),V(s*.060,.738,.62)],.0044,CHROME);f.tube([V(s*.018,.742,.33),V(s*.018,.742,.735)],.0038,CHROME);}for(const z of[.36,.47,.58,.69])f.tube([V(-.060,.742,z),V(.060,.742,z)],.0042,CHROME);
  // sprung leather saddle
  {const g=new THREE.SphereGeometry(1,36,20),P=g.attributes.position;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),t=(z+1)/2,w=lerp(.019,.100,sm(.22,.78,t))*(1-.12*sm(.86,1,t));const top=.022+.012*sm(.7,1,t)+.006*sm(.2,0,t);P.setXYZ(i,x*w*(y<0?1.02:1),y>0?y*top-.010*Math.exp(-x*x*9)*sm(.35,.7,t)*y:y*lerp(.020,.044,sm(.2,.8,t))*(.35+.65*Math.abs(x)),z*.148);}g.computeVertexNormals();f.add(g,LEATHER,7,0,new THREE.Matrix4().makeRotationX(.03).setPosition(0,SEAT.y+.004,SEAT.z+.015));
    for(let i=0;i<7;i++){const a=(i/6-.5)*2.3;f.ball(V(Math.sin(a)*.082,SEAT.y+.012+Math.cos(a)*.006,SEAT.z+.118+Math.cos(a)*.034),.0048,BRASS,5,V(1,.8,1));}
    for(const s of[-1,1]){const q=[];for(let i=0;i<=60;i++){const a=i/60*6.2832*4.5;q.push(V(s*.050+Math.cos(a)*.0155,SEAT.y-.078+i/60*.060,SEAT.z+.098+Math.sin(a)*.0155));}f.tube(q,.0034,CHROME,5,{seg:150,rad:6});f.tube([V(s*.012,SEAT.y-.040,SEAT.z-.105),V(s*.024,SEAT.y-.058,SEAT.z),V(s*.050,SEAT.y-.080,SEAT.z+.098)],.0040,CHROME);}}
  // drivetrain: chain, half guard, kickstand
  {const cp=[];const r1=.083,r2=.036,c1=BB,c2=HR,cx=F?.012:0,x=.050+cx;for(let i=0;i<=10;i++){const a=-Math.PI/2+i/10*Math.PI;cp.push(V(x,c2.y+Math.sin(a)*r2,c2.z+Math.cos(a)*r2));}for(let i=0;i<=14;i++){const a=Math.PI/2+i/14*Math.PI;cp.push(V(x,c1.y+Math.sin(a)*r1,c1.z+Math.cos(a)*r1));}f.tube(cp,.0036,[.30,.29,.28],20,{closed:true,seg:120,rad:6});f.cyl(V(.046+cx,HR.y,HR.z),V(.053+cx,HR.y,HR.z),.036,STEEL,5,.036,20);
    const sh=new THREE.Shape();sh.moveTo(-.105,-.02);sh.absarc(0,0,.105,Math.PI,Math.PI*.40,true);sh.lineTo(.44,.092);sh.lineTo(.47,.075);sh.lineTo(.44,.060);sh.lineTo(.09,.030);sh.absarc(0,0,.075,.35,Math.PI-.15,false);const g=new THREE.ExtrudeGeometry(sh,{depth:.005,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:2,curveSegments:24});f.add(g,TEAL,5,0,new THREE.Matrix4().makeRotationY(-Math.PI/2).setPosition(.066+cx,BB.y,BB.z));}
  f.tube([V(-.030-w,.285,.16),V(-.055-w,.262,.30),V(-.062-w,.250,.46)],.0072,CHROME,5,{rad:8});f.ball(V(-.062-w,.249,.468),.010,RUB,0);
  // brake cable along the down tube
  f.tube([V(.016,.80,-.355),V(.026,.69,-.33),V(.024,.50,-.13),V(.024,.335,.05)],.0026,[.10,.10,.11],0,{rad:5});
  return f.geo();};addMesh(lean,frame0(0),frame0(1));
  // front assembly turns about the head tube
  const steer=new THREE.Group();const ax=HT1.clone().sub(HT0).normalize();steer.position.copy(HT0);lean.add(steer);const rel=HTr;const front0=F=>{const S=new Build(),w=F?.021:0;
  for(const s of[-1,1]){S.tube([rel(s*(F?.066:.034),.655,-.404),rel(s*(F?.068:.044),.585,-.428),rel(s*(F?.072:.050),.46,-.500),rel(s*(.056+w),RW,-.60)],.0108,TEAL,5,{rad:12});S.add(new THREE.BoxGeometry(.006,.030,.034),CHROME,5,0,new THREE.Matrix4().makeTranslation(s*(.058+w),RW-HT0.y,-.60-HT0.z));
    const ga=V(s*.105,-.016,.062).normalize(),gp=(t,f=0,u=0)=>rel(s*.305,1.035,-.235).addScaledVector(ga,t).add(V(s*f*.5,u,-f*.86));
    S.tube([rel(0,1.015,-.288),rel(s*.05,1.018,-.312),rel(s*.11,1.034,-.322),rel(s*.175,1.047,-.306),gp(-.070),gp(-.02),gp(.066)],.0112,CHROME,5,{rad:12,seg:44});S.cyl(gp(-.062),gp(.066),.0158,[.40,.23,.13],22,.0165,18);S.cyl(gp(.064),gp(.072),.0180,CHROME,5,.0170,18);
    // brake lever, bracket and cable
    S.cyl(gp(-.090),gp(-.070),.0162,CHROME,5,.0162,14);S.tube([gp(-.080,.012,-.004),gp(-.066,.040,-.012),gp(-.02,.056,-.018),gp(.052,.054,-.020)],.0042,CHROME,5,{rad:8});S.tube([gp(-.086,.014,.004),rel(s*.15,1.075,-.385),rel(s*.05,1.00,-.41),rel(s*.016,.80,-.40)],.0026,[.10,.10,.11],0,{rad:5});}
  {const a=F?.074:.036;S.cyl(rel(-a,.655,-.404),rel(a,.655,-.404),F?.0155:.0125,TEAL,5,F?.0155:.0125,12);}S.cyl(HT1.clone().sub(HT0),rel(0,1.020,-.286),.0125,CHROME);S.cyl(rel(0,1.000,-.294),rel(0,1.030,-.283),.0185,CHROME,5,.0185,14);
  {const p=rel(.112,1.064,-.322);S.add(new THREE.SphereGeometry(.0275,20,10,0,6.2832,0,Math.PI/2),BRASS,5,0,new THREE.Matrix4().makeTranslation(p.x,p.y,p.z));S.cyl(p.clone().add(V(0,-.022,0)),p,.008,CHROME);S.ball(p.clone().add(V(0,.028,0)),.0055,CHROME);}
  // headlamp
  S.add(new THREE.SphereGeometry(.040,24,14),CHROME,5,0,new THREE.Matrix4().compose(rel(0,.735,-.500),new THREE.Quaternion(),V(1,1,1.15)));S.add(new THREE.CircleGeometry(.034,24),[1,.96,.82],21,0,new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0,.735-HT0.y,-.545-HT0.z));S.tube([rel(0,.735,-.47),rel(0,.70,-.42)],.006,CHROME);
  // wicker basket (open box with a rolled rim) and letters
  {const w0=.125,w1=.175,d0=.095,d1=.135,y0=.80,y1=1.045,zc=-.545;const P=[],N=[],T=[],I=[];const cor=(t,k)=>{const w=lerp(w0,w1,t),d=lerp(d0,d1,t),n=40,a=k/n*6.28318,p=.32;const c=Math.cos(a),s=Math.sin(a);return V(Math.sign(c)*Math.pow(Math.abs(c),p)*w,lerp(y0,y1,t),zc+Math.sign(s)*Math.pow(Math.abs(s),p)*d);};for(let j=0;j<=6;j++)for(let k=0;k<=40;k++){const p=cor(j/6,k);P.push(p.x-HT0.x,p.y-HT0.y,p.z-HT0.z);const a=k/40*6.28318;const nn=V(Math.cos(a),-.2,Math.sin(a)).normalize();N.push(nn.x,nn.y,nn.z);T.push(k/40,j/6);}for(let j=0;j<6;j++)for(let k=0;k<40;k++){const a=j*41+k;I.push(a,a+41,a+1,a+1,a+41,a+42);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));g.setIndex(I);S.add(g,WICK,4);
    for(const t of[0,1]){const q=[];for(let k=0;k<40;k+=2)q.push(cor(t,k).sub(HT0));S.tube(q,t?.011:.008,[.66,.46,.27],4,{closed:true,seg:60,rad:6});}S.add(new THREE.BoxGeometry(.23,.01,.17),[.36,.24,.13],0,0,new THREE.Matrix4().makeTranslation(0,y0-HT0.y+.005,zc-HT0.z));}
  {const n=20;const g=new THREE.BufferGeometry();fender(S,V(0,RW-HT0.y,-.60-HT0.z),.55,3.35,F);for(const s of[-1,1])S.tube(F?[rel(s*.079,RW,-.600),rel(s*.079,RW+.004,-.602),rel(s*.079,RW+.008,-.604)]:[rel(s*.060,RW,-.595),rel(s*.050,.47,-.82),rel(s*.032,.52,-.905)],.0030,CHROME);}
  return S.geo();};addMesh(steer,front0(0),front0(1));{ // a picnic: folded blanket, a loaf and a thermos
   const q=new Build(),o=rel(0,.86,-.545);const bl=new THREE.SphereGeometry(1,18,12);bl.scale(.135,.055,.10);bl.translate(o.x-.01,o.y+.05,o.z);q.add(bl,[.72,.20,.16],2);const lo=new THREE.CapsuleGeometry(.034,.17,6,12);lo.rotateZ(1.25);lo.translate(o.x+.03,o.y+.135,o.z+.03);q.add(lo,[.80,.55,.27],0);const th=new THREE.CylinderGeometry(.032,.032,.20,14);th.rotateX(.18);th.translate(o.x-.075,o.y+.12,o.z-.03);q.add(th,[.20,.42,.40],5);const cp=new THREE.CylinderGeometry(.033,.033,.05,14);cp.rotateX(.18);cp.translate(o.x-.075,o.y+.235,o.z-.009);q.add(cp,[.88,.86,.80],5);addMesh(steer,q.geo());}
  const rw=new THREE.Group(),fw=new THREE.Group();rw.position.copy(HR);fw.position.copy(HF).sub(HT0);addMesh(rw,wheel(false,0),wheel(false,1));addMesh(fw,wheel(true,0),wheel(true,1));lean.add(rw);steer.add(fw);
  // cranks
  const cr=new THREE.Group();cr.position.copy(BB);lean.add(cr);const crank0=F=>{const K=new Build(),x=F?.012:0;{const g=new THREE.TorusGeometry(.080,.0042,6,56);K.add(g,STEEL,20,0,new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(.050+x,0,0));}K.add(new THREE.TorusGeometry(.066,.0055,6,48),CHROME,5,0,new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(.050+x,0,0));for(let i=0;i<5;i++){const a=i*1.2566+.3;K.tube([V(.052+x,Math.sin(a)*.015,Math.cos(a)*.015),V(.050+x,Math.sin(a)*.074,Math.cos(a)*.074)],.0062,CHROME,5,{rad:8});}
  for(const s of[1,-1]){K.tube([V(s*(.050+x),0,0),V(s*(.072+x*.6),s*.05,0),V(s*(.080+x*.2),s*.168,0)],.0088,CHROME,5,{rad:10});K.cyl(V(s*(.046+x),0,0),V(s*(.066+x),0,0),.0165,CHROME,5,.0145,16);K.cyl(V(s*.072,s*.168,0),V(s*.090,s*.168,0),.0085,CHROME);}return K.geo();};addMesh(cr,crank0(0),crank0(1));
  const ped=[1,-1].map(s=>{const b=new Build();b.add(new THREE.BoxGeometry(.084,.010,.018),RUB,20,0,new THREE.Matrix4().makeTranslation(0,0,.026));b.add(new THREE.BoxGeometry(.084,.010,.018),RUB,20,0,new THREE.Matrix4().makeTranslation(0,0,-.026));b.cyl(V(-.040,0,0),V(.044,0,0),.0065,CHROME);for(const e of[-1,1]){b.add(new THREE.BoxGeometry(.005,.014,.070),CHROME,5,0,new THREE.Matrix4().makeTranslation(e*.041,0,0));b.add(new THREE.BoxGeometry(.050,.009,.003),[.98,.60,.12],21,0,new THREE.Matrix4().makeTranslation(0,0,e*.0365));}const g=new THREE.Group();addMesh(g,b.geo());lean.add(g);return g;});
  const bm=bodyMat(),UB=bm.uniforms.uB.value;const RPH=V(...REST.head);const body=new THREE.Mesh(bodyGeo,bm);body.frustumCulled=false;body.layers.enable(LAYER.SHADOW);lean.add(body);
  const head=new THREE.Group();lean.add(head);
  // woollen hat with a bobble, and a scarf; both sit in head space (origin at the head joint)
  const wool=new THREE.Group();head.add(wool);wool.visible=false;{const q=new Build(),o=V(0,1.768,.032).sub(RPH),g=new THREE.SphereGeometry(1,40,16,0,6.2832,0,1.72),P=g.attributes.position,T=g.attributes.uv;for(let i=0;i<P.count;i++){const y=P.getY(i),k=y>0?1+.05*Math.pow(y,2):1;P.setXYZ(i,P.getX(i)*.098*k,y*.138+(y>.8?.012*(y-.8)*5:0),P.getZ(i)*.118*k);T.setXY(i,T.getX(i)*44,T.getY(i)*22);}g.computeVertexNormals();const tilt=new THREE.Matrix4().makeRotationX(.14).setPosition(o.x,o.y,o.z);q.add(g,[.66,.085,.075],23,0,tilt);
    {const c=new THREE.CylinderGeometry(1,1,1,40,3,true),P=c.attributes.position,T=c.attributes.uv;for(let i=0;i<P.count;i++){const y=P.getY(i),b=1+.045*(1-4*y*y);P.setXYZ(i,P.getX(i)*.102*b,y*.052-.004,P.getZ(i)*.122*b);T.setXY(i,T.getX(i)*36,.5);}c.computeVertexNormals();q.add(c,[.93,.91,.86],23,0,tilt);}
    {const p=new THREE.SphereGeometry(.036,18,14),P=p.attributes.position,T=p.attributes.uv;for(let i=0;i<P.count;i++){const k=1+.10*Math.sin(P.getX(i)*330)*Math.sin(P.getY(i)*290+1)*Math.sin(P.getZ(i)*310+2);P.setXYZ(i,P.getX(i)*k,P.getY(i)*k,P.getZ(i)*k);T.setXY(i,0,0);}p.computeVertexNormals();p.translate(0,.166,.006);q.add(p,[.95,.94,.90],23,0,tilt);}
    {const s=new THREE.TorusGeometry(.069,.027,14,40),T=s.attributes.uv;for(let i=0;i<T.count;i++)T.setXY(i,T.getX(i)*30,T.getY(i)*8);s.scale(1,1,1.15);q.add(s,[.93,.91,.86],23,0,new THREE.Matrix4().makeRotationX(Math.PI/2-.42).setPosition(V(0,1.590,.088).sub(RPH)));}addMesh(wool,q.geo());}
  // ---------- pose ----------
  const st8={ph:0,wh:0,lean:0,steer:0,lookY:0,effort:.4,hx:0};const X0=V(1,0,0),Yv=V(0,1,0);
  const noise1=t=>Math.sin(t*1.7)*.5+Math.sin(t*2.9+1.3)*.3+Math.sin(t*4.7+.4)*.2;
  const pedal=(s,ph)=>{const a=ph+(s>0?0:Math.PI);return V(s*.118,BB.y+Math.cos(a)*.168,BB.z-Math.sin(a)*.168);};
  const RP={};for(const k in REST)if(Array.isArray(REST[k]))RP[k]=V(...REST[k]);
  // orthonormal frame from a segment and a hinge reference
  const fA=V(),fB=V(),fC=V();const frame=(o,to,ref,out)=>{fA.copy(to).sub(o).normalize();fB.copy(ref).addScaledVector(fA,-ref.dot(fA)).normalize();fC.copy(fA).cross(fB);return out.makeBasis(fB,fA,fC).setPosition(o);};
  const hinge=(a,k,c)=>V().copy(k).sub(a).cross(V().copy(c).sub(k)).normalize();
  const inv=[];{const m=new THREE.Matrix4();const X=V(1,0,0);const put=(i,o,to,ref)=>{inv[i]=frame(o,to,ref,m).clone().invert();};
    for(const q of[0,1]){const ha=hinge(RP['sh'+q],RP['el'+q],RP['wr'+q]),hl=hinge(RP['hip'+q],RP['knee'+q],RP['ank'+q]);put(4+q,RP['sh'+q],RP['el'+q],ha);put(6+q,RP['el'+q],RP['wr'+q],ha);put(8+q,RP['hip'+q],RP['knee'+q],hl);put(10+q,RP['knee'+q],RP['ank'+q],hl);const t=REST.tilt,ft=V(0,-Math.sin(t),-Math.cos(t));put(12+q,RP['ank'+q],RP['ank'+q].clone().add(ft),X);}}
  const M0=new THREE.Matrix4(),hc=RP.head.clone().sub(RP.neck);const set=(i,o,to,ref)=>{UB[i].multiplyMatrices(frame(o,to,ref,M0),inv[i]);};
  // turn a rest-pose bone by q about its joint and move that joint to p; joint() carries a rest point along with it
  const setQ=(i,rest,p,q)=>UB[i].makeRotationFromQuaternion(q).setPosition(V().copy(rest).applyQuaternion(q).negate().add(p));const joint=(i,k)=>RP[k].clone().applyMatrix4(UB[i]);
  const HB=new THREE.Matrix4(),E0=new THREE.Euler(),bend=(t,roll)=>new THREE.Quaternion().setFromEuler(E0.set(-t,0,roll,'ZXY'));
  const kn=V(),pole=V(),Xx=V(1,0,0);
  function pose(dt,s){const S8=st8,tm=U.uTime.value;S8.ph=s.ph;const std=s.stand||0,dip=s.dip||0;S8.wh+=s.speed*dt/RW;bm.uniforms.uWind.value=clamp(s.speed/14,0,1.15);
    root.position.set(s.x,s.y,s.z);root.rotation.set(0,0,0);root.rotation.order='YXZ';root.rotation.y=-s.yaw;root.rotation.x=s.pitch;const ph=S8.ph,sn=Math.sin(ph);lean.rotation.z=-s.lean;
    steer.quaternion.setFromAxisAngle(ax,-s.steer);rw.rotation.x=-S8.wh;fw.rotation.x=-S8.wh;cr.rotation.x=-ph;
    const fwd=.045*s.eff+.035+(s.tuck||0)*.085+dip*.35-std*.02,roll=sn*.012*s.eff;
    const pel=V(sn*.003*s.eff,RP.pel.y+.085*std+Math.abs(sn)*.022*std-dip,RP.pel.z-.115*std),br=Math.sin(tm*2.1);
    const th=(fwd-.053)*2.4,sx=-s.lean*.05;setQ(0,RP.pel,pel,bend(th*.35,roll));const s1=joint(0,'s1');s1.x+=sx*.2;setQ(1,RP.s1,s1,bend(th*.7+br*.004,roll*.3));const s2=joint(1,'s2');s2.x+=sx*.35;setQ(2,RP.s2,s2,bend(th+br*.008,-roll*.6));const nk=joint(2,'neck');
    S8.lookY=lerp(S8.lookY,s.look,1-Math.exp(-dt*4));head.rotation.order='YXZ';head.rotation.set(-.02+.008*noise1(tm*.35)+s.nod+(s.tuck||0)*.10,-S8.lookY,s.lean*.62-sn*.03*std);
    setQ(3,RP.neck,nk,head.quaternion);head.position.copy(hc).applyQuaternion(head.quaternion).add(nk);HB.compose(steer.position,steer.quaternion,steer.scale).multiply(M0.makeTranslation(-HT0.x,-HT0.y,-HT0.z));
    [1,-1].forEach((sd,q)=>{
      const p=pedal(sd,ph);ped[q].position.copy(p);const a=ph+(sd>0?0:Math.PI),tilt=.16+.21*Math.sin(a+.5);ped[q].rotation.x=-tilt*.7;
      const ft=V(0,-Math.sin(tilt),-Math.cos(tilt)),fu=V(0,Math.cos(tilt),-Math.sin(tilt)),ank=p.clone().addScaledVector(fu,REST.AH).addScaledVector(ft,-REST.AB),hip=joint(0,'hip'+q);ank.x=sd*REST.PX;pole.set(sd*.12,.35,-1);ik(hip,ank,REST.LT,REST.LS,pole,kn);const h=hinge(hip,kn,ank);set(8+q,hip,kn,h);set(10+q,kn,ank,h);set(12+q,ank,ft.add(ank),Xx);
      // shoulders follow the chest; hands stay on the bar
      const sh=joint(2,'sh'+q),wr=RP['wr'+q].clone().applyMatrix4(HB);UB[14+q].copy(HB);pole.set(sd*.55,-.9+.35*std,.25);ik(sh,wr,REST.LU,REST.LF,pole,kn);const ha=hinge(sh,kn,wr);set(4+q,sh,kn,ha);set(6+q,kn,wr,ha);});
    // lamps: where they are and where the beam points
    root.updateMatrixWorld(true);for(const [u,z] of[[U.uWhA,HR.z],[U.uWhB,HF.z]]){const w=u.value.set(0,0,z).applyMatrix4(lean.matrixWorld);w.y-=land.any(w.x,w.z);}
    U.uLampP.value.set(0,.735,-.57).sub(HT0).applyMatrix4(steer.matrixWorld);U.uLampD.value.set(0,-.082,-1).transformDirection(steer.matrixWorld);U.uTailP.value.set(0,lerp(.565,.700,FAT.value),lerp(.90,.775,FAT.value)).applyMatrix4(lean.matrixWorld);
  }
  // 0 the slim summer bike and shirt sleeves, 1 the fat bike and woollens
  const dress=(fat,cold)=>{FAT.value=fat;COLD.value=cold;wool.visible=cold>.02;const k=sm(.35,1,cold);wool.scale.setScalar(Math.max(.01,k));};
  return {root,pose,dress,st:st8,steer,head,lean};
}
