import * as THREE from 'three';import {U,NEAR,mat,rng,sm,lerp,clamp,LAYER} from './common.js';import {tex,land} from './land.js';import {clearings} from './sites.js';
// ---------- camera-facing leaf sprites: every tree is many of these around a trunk ----------
const SVS=/*glsl*/`
in vec4 iPos;in vec4 iNrm;in vec4 iTint;out vec2 vU;out vec3 vW,vR,vUp,vF,vN;out vec4 vT;out float vK,vS;uniform vec3 uFace;uniform float uMode;
void main(){float cell=mod(iNrm.w,32.);float cyl=step(31.5,iNrm.w);vec3 c=iPos.xyz;float s=iPos.w;vT=iTint;vS=snowK(c.xz,c.y);
 if(cyl<.5){ // broadleaf: every grove, tree and spray keeps its own calendar
  float rn=fract(iTint.w*7.31),gr=vn(c.xz*.05+31.),tr=vn(c.xz*.16+5.),lum=iTint.g/.46;
  float hi=sat(c.y/260.);
  if(uSea.y>.0){float st=.42*gr+.30*rn+.20*tr-.22*hi+.06;float k=smoothstep(st,st+.28,uSea.y*1.05);float q=vn(c.xz*.13+60.)+(rn-.5)*.22;vec3 g=mix(vec3(.90,.585,.12),vec3(.86,.41,.09),smoothstep(.46,.62,q));g=mix(g,vec3(.70,.17,.09),smoothstep(.66,.76,q));vT.rgb=mix(vT.rgb,g*(.55+.45*lum),k);}
  if(uSea.w>.0){vT.rgb=mix(vT.rgb,vec3(.50,.64,.17)*(.45+.55*lum),uSea.w*.85);}
  if(uSeb.z>.0){float o=smoothstep(.52,.60,vn(c.xz*.034+80.)+.25*(tr-.5))*smoothstep(95.,60.,c.y);float k=o*smoothstep(.35*rn+.35*tr,.35*rn+.35*tr+.3,uSeb.z);vT.rgb=mix(vT.rgb,mix(vec3(.80,.79,.77),vec3(.84,.56,.64),smoothstep(.45,.62,vn(c.xz*.11+90.)))*(.86+.2*rn),k*step(rn,.86));}
  if(uSea.z>.0){float st=.62*rn+.20*gr+.14*tr;float k=smoothstep(st,st+.14,uSea.z*1.1);c.y-=k*s*.9*step(.5,uSea.y);s*=1.-k;}}
 vec3 toC=normalize(uMode>.5?uFace:uCam-c);
 vec3 r=normalize(cross(vec3(0,1,0),toC));vec3 up=mix(normalize(cross(toC,r)),vec3(0,1,0),cyl);float roll=(iTint.w-.5)*.9*(1.-cyl);vec3 r2=r*cos(roll)+up*sin(roll);up=up*cos(roll)-r*sin(roll);r=r2;
 vec2 p=position.xy;float fl=fract(iTint.w*37.)>.5?-1.:1.;vU=(vec2(mod(cell,4.),floor(cell/4.))+vec2(.5+p.x*fl*.5,.5-p.y*.5))/4.;
 float sw=sin(uTime*1.3+c.x*.21+c.z*.17)*.5+sin(uTime*2.7+c.x*.6)*.25;vec3 w=c+r*p.x*s+up*(p.y+cyl)*s;w.x+=sw*.035*s*(cyl>.5?max(0.,p.y+1.)*.3:1.);
 // leaves shiver
 w+=(cyl<.5?1.:0.)*r*sin(uTime*3.1+p.x*4.+c.z)*.012*s;
 if(uMode<.5)w+=toC*(cyl<.5?s*(.42*(1.-abs(p.x))*(1.-abs(p.y))):0.);
 vW=w;vR=r*fl;vUp=up;vF=toC;vN=iNrm.xyz;vK=s;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const SFS=/*glsl*/`
in vec2 vU;in vec3 vW,vR,vUp,vF,vN;in vec4 vT;in float vK,vS;uniform sampler2D uAt;uniform float uMode;uniform vec2 uFade;
void main(){vec4 t=texture(uAt,vU);vec2 dx=dFdx(vU)*2048.,dy=dFdy(vU)*2048.;float mip=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));float a=t.a*(1.+mip*.28);
 if(uMode>.5){if(a<.5)discard;o_=vec4(1.);return;}
 float d=length(vW-uCam);float nf=smoothstep(uFade.x,uFade.y,d);
 a=(a-.5)/max(fwidth(a),.06)+.5;a*=1.;if(nf<1.&&h1(floor(gl_FragCoord.xy))>nf)discard;if(a<.08)discard;
 vec2 q=t.xy*2.-1.;float nz=sqrt(max(.05,1.-dot(q,q)));vec3 n=normalize(vR*q.x+vUp*q.y+vF*nz);n=normalize(mix(n,vN,length(vN)>.1?.46:0.));
 float ao=sat(t.z*1.62);float nl=dot(n,uSun);float hzn=abs(vW.x)<505.&&vW.z>-412.&&vW.z<598.?texture(uNearN,nuv(vW.xz)).z:texture(uFarN,(vW.xz-vec2(-5120.,-7000.))/10240.).z;
 float sh=horizonSh(hzn-vK*.004)*mix(.46,1.,cloudSh(vW.xz))*mapSh(vW+uSun*.5,.0012);
 float lit=smoothstep(-.12,.66,nl)*sat(ao*1.35-.12);
 vec3 base=vT.rgb;float sw=0.;if(vS>.0){float hq=vn(vU*vec2(150.,190.)+vT.w*50.);sw=smoothstep(.16,.44,q.y*.62+(ao-.55)*.55+(hq-.5)*.34+vS*.30-.08)*smoothstep(0.,.5,vS+(hq-.5)*.4);base=mix(base,base*vec3(.72,.86,1.05),vS);base=mix(base,vec3(.82,.85,.90),sw);ao=mix(ao,max(ao,.62),sw);}vec3 dark=base*vec3(.40,.54,.62)+vec3(0.,.008,.03),mid=base,hi=base*vec3(1.27,1.34,1.45)+vec3(.05,.055,.03);
 float vol=.62+.62*smoothstep(-.75,.85,n.y+vN.y*.6);dark*=vol*uSkyCol/vec3(.42,.56,.74);mid*=mix(.8,1.08,vol-.5);vec3 c=mix(dark*(.30+.98*ao),mid*(.62+.45*ao),smoothstep(.02,.45,lit)*mix(.35,1.,sh));c=mix(c,hi*mix(vec3(1.),vec3(.76,.80,.84),sw)*uSunCol*(.58+.40*ao),smoothstep(mix(.45,.20,sw),mix(.98,.70,sw),lit)*sh);
 if(sw>0.)c=mix(c,vec3(.93,.95,.985)*snowLit(smoothstep(.10,.62,lit)*sh,ao),sw*.85);
 // leaves glow when the sun is behind them
 float bk=pow(sat(-dot(vF,uSun)),2.5);c+=base*vec3(1.05,1.15,.55)*bk*sh*.30*ao*(1.-sw);c+=uSkyCol*.05*ao*sat(n.y);
 o_=vec4(haze(c,vW),sat(a));}`;
export const plants={};
// ---------- leafless trees with snow on the branches: one painted tree each, standing where the leaves were ----------
const BVS=/*glsl*/`
in vec4 iPos;in vec4 iNrm;in vec4 iTint;out vec2 vU,vQ;out vec3 vW,vR,vF;out vec4 vT;out float vS,vA;uniform vec3 uFace;uniform float uMode;
void main(){float cell=mod(iNrm.w,4.);vec3 c=iPos.xyz;float st=.30*vn(c.xz*.05+31.)+.25*vn(c.xz*.16+5.);vA=smoothstep(st*.6,st*.6+.40,uSea.z);float s=iPos.w*mix(.9,1.,vA)*step(.01,vA);vec3 toC=uMode>.5?uFace:uCam-c;toC.y=0.;toC=normalize(toC);
 vec3 r=vec3(toC.z,0.,-toC.x);float fl=fract(iTint.w*37.)>.5?-1.:1.;vec2 p=position.xy;vQ=vec2(p.x*.5+.5,p.y*.5+.5);vU=(vec2(mod(cell,2.),floor(cell/2.))+vec2(.5+p.x*fl*.498,.5-p.y*.498))/2.;
 vec3 w=c+r*p.x*s+vec3(0.,(p.y+1.)*s,0.);w.x+=sin(uTime*1.1+c.x*.21+c.z*.17)*.010*s*(p.y+1.);
 vS=snowK(c.xz,c.y);vR=r*fl;vF=toC;vT=iTint;vT.w=iNrm.x;vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const BFS=/*glsl*/`
in vec2 vU,vQ;in vec3 vW,vR,vF;in vec4 vT;in float vS,vA;uniform sampler2D uAt;uniform float uMode;
void main(){vec4 t=texture(uAt,vU);vec2 dx=dFdx(vU)*2048.,dy=dFdy(vU)*2048.;float mip=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));float a=t.a*(1.-.80*smoothstep(.2,.7,t.r)*(1.-vS))*(1.+mip*mix(.34,.62,vS));
 if(vT.w>.5&&t.b<.32&&vQ.y<.58)discard;
 if(uMode>.5){if(a*vA<.5)discard;o_=vec4(1.);return;}
 float d=length(vW-uCam);a=(a-.5)/max(fwidth(a),.06)+.5;a=sat(a)*smoothstep(0.,1.,vA*1.6-h1(floor(gl_FragCoord.xy))*.6);float nf=smoothstep(.5,2.,d);if(nf<1.&&h1(floor(gl_FragCoord.xy)+3.)>nf)discard;if(a<.08)discard;
 float sn=smoothstep(.25,.75,t.r)*vS;vec3 bark=mix(vec3(.80,.78,.74),vec3(.47,.42,.38),smoothstep(.1,.8,t.b))*(.45+.75*t.g)*mix(vec3(1.),vT.rgb,.5);vec3 alb=mix(bark,SNOW*(.72+.28*t.g),sn);
 // the crown is lit like a rounded volume so a wood of them still has shape
 vec3 n=normalize(vF*.75+vR*(vQ.x-.5)*2.1+vec3(0.,.35+(vQ.y-.5)*.9,0.));float nl=dot(n,uSun);
 float hz=abs(vW.x)<505.&&vW.z>-412.&&vW.z<598.?texture(uNearN,nuv(vW.xz)).z:texture(uFarN,(vW.xz-vec2(-5120.,-7000.))/10240.).z;float sh=horizonSh(hz-.02)*mix(.46,1.,cloudSh(vW.xz))*mix(1.,mapSh(vW+uSun*.8,.0012),.75);
 float lit=smoothstep(-.35,.55,nl)*sh*(.62+.38*t.g);vec3 c=alb*snowLit(lit,.55+.5*vQ.y);
 float bk=pow(sat(-dot(vF,uSun)*.5+.5),3.);c+=uSunCol*alb*bk*sh*.22;
 o_=vec4(haze(c,vW),sat(a));}`;
class Sprites{constructor(at){this.d=[];this.at=at;}
  add(x,y,z,s,nx,ny,nz,cell,tint,r){this.d.push([x,y,z,s,nx,ny,nz,cell,tint[0],tint[1],tint[2],r]);}
  build(scene,o={}){const S=o.sector||128,m=new Map();for(const p of this.d){const k=Math.floor(p[0]/S)+','+Math.floor(p[2]/S);(m.get(k)||m.set(k,[]).get(k)).push(p);}
    const qp=o.flat?new THREE.PlaneGeometry(2,2):new THREE.PlaneGeometry(2,2,2,2);const mk=(mode)=>mat(o.bare?BVS:SVS,o.bare?BFS:SFS,{a2c:mode===0,side:THREE.DoubleSide,uniforms:{uAt:{value:this.at},uMode:{value:mode},uFace:U.uSun,uFade:{value:new THREE.Vector2(...(o.fade||[.5,1.6]))}}});const M=o.mat||mk(0),MS=mk(1);this.mat=M;const G=[];if(o.mats)o.mats(M,MS);
    for(const a of m.values()){const g=new THREE.InstancedBufferGeometry();g.setIndex(qp.index);g.setAttribute('position',qp.attributes.position);const n=a.length,A=new Float32Array(n*4),B=new Float32Array(n*4),C=new Float32Array(n*4),bx=new THREE.Box3(),v=new THREE.Vector3();a.forEach((p,i)=>{A.set(p.slice(0,4),i*4);B.set(p.slice(4,8),i*4);C.set(p.slice(8,12),i*4);bx.expandByPoint(v.set(p[0],p[1],p[2]));});g.setAttribute('iPos',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('iNrm',new THREE.InstancedBufferAttribute(B,4));g.setAttribute('iTint',new THREE.InstancedBufferAttribute(C,4));g.instanceCount=n;g.boundingBox=bx;g.boundingSphere=bx.getBoundingSphere(new THREE.Sphere());g.boundingSphere.radius+=20;
      const q=new THREE.Mesh(g,M);if(o.refl!==false)q.layers.enable(LAYER.REFL);if(o.shadow){const s=new THREE.Mesh(g,MS);s.layers.set(LAYER.SHADOW);scene.add(s);if(o.bare)G.push(s);}scene.add(q);G.push(q);}return G;}}
export const Spr=Sprites;
const BIRCH=[[.37,.46,.17],[.42,.49,.18],[.33,.43,.17],[.44,.49,.18]],SPR=[[.12,.22,.14],[.14,.25,.14],[.11,.20,.15]],ROW=[[.29,.41,.14],[.32,.43,.13]],BUSH=[[.28,.46,.12],[.34,.50,.13]];
export async function buildPlants(scene,q){
  const wt=await tex('assets/winter.webp',{clamp:true,aniso:4}),at=await tex('assets/foliage.webp',{clamp:true,aniso:4}),fl=await tex('assets/flora.webp',{clamp:true,aniso:4});plants.at=at;
  const R=rng(77),pick=a=>a[(R()*a.length)|0],WN=new Sprites(wt),WF=new Sprites(wt),R2=rng(311),N=new Sprites(at),NF=new Sprites(at),trunks=[];
  const free=(x,z,r)=>{for(const c of clearings)if((x-c[0])**2+(z-c[1])**2<(c[2]+r)**2)return false;return true;};
  const taken=[];
  const broad=(x,z,s,near)=>{const y=land.h(x,z),t=pick(R()<.7?BIRCH:ROW),H=s*rr(1.0,1.25);function rr(a,b){return a+(b-a)*R();}
    trunks.push([x,y,z,H,s,R(),near]);{const k=.8+.4*R2();WN.add(x,y-.15,z,H*.53,near?1:0,0,0,(R2()*3)|0,[k,k,k],R2());}const n=near?Math.round(17+s*1.0):8,T=near?N:NF;const cy=y+H*.60;for(let i=0;i<n;i++){const u=R()*2-1,th=R()*6.283,q=Math.sqrt(1-u*u);const rr0=Math.pow(R(),.42);const wx=s*.36*(1-.32*Math.max(0,u)),dx=Math.cos(th)*q*rr0*wx,dz=Math.sin(th)*q*rr0*wx,dy=u*H*.36*rr0;const l=Math.hypot(dx,dy*.8,dz)||1;const sz=s*(near?.20:.30)*(.8+.5*R());const k=.86+.28*R();T.add(x+dx,cy+dy,z+dz,sz,dx/l*.9,dy*.8/l*.9+.18,dz/l*.9,(R()*4)|0,[t[0]*k,t[1]*k,t[2]*k],R());}};
  const spruce=(x,z,s)=>{const y=land.any(x,z),t=pick(SPR),k=.85+.4*R();N.add(x,y-s*.05,z,s*.5,0,0,0,32+[8,9,15][(R()*3)|0],[t[0]*k,t[1]*k,t[2]*k],R());};
  const bush=(x,z,s)=>{const y=land.h(x,z),t=pick(BUSH);WN.add(x,y-.1,z,s*(.95+.4*R2()),0,0,0,3,[1,1,1],R2());const n=3+(R()*3|0);for(let i=0;i<n;i++){const a=R()*6.28,d=s*.45*R();N.add(x+Math.cos(a)*d,y+s*(.28+.3*R()),z+Math.sin(a)*d,s*(.45+.25*R()),Math.cos(a)*.6,.6,Math.sin(a)*.6,R()<.5?7:(R()*4)|0,t,R());}};
  plants.broad=broad;plants.bush=bush;plants.spruce=spruce;
  // hand-placed trees that frame the opening view
  broad(-5.6,296.6,8.6,true);for(const [x,y,z,s,c,r] of[[-3.5,5.3,298.2,1.9,12,.62],[-3.1,4.3,297.2,1.5,13,.55],[-2.6,6.0,296.2,1.8,12,.4],[-3.9,3.7,299.4,1.2,13,.7]])N.add(x,land.h(-5.6,296.6)+y,z,s,0,.2,0,c,[.44,.52,.17],Math.floor(r*13)/13+.02);broad(-20,256,8.5,true);broad(-25,264,8,true);broad(-17,248,7,true);
  let tries=0,cnt=0;while(tries++<26000&&cnt<1150){const x=-360+R()*720,z=-40+R()*490;const h=land.h(x,z);if(h<1.6)continue;const d=land.path(x,z);if(d<5.5||!free(x,z,3))continue;
    const f=noise(x*.013,z*.013)*.62+noise(x*.045+9,z*.045)*.38;const edge=Math.max(Math.abs(x)-260,z-395)/60;let den=sm(.50,.66,f+clamp(edge,0,1.2)*.34);
    if(Math.abs(x+4)<34+(330-z)*.62&&z>62&&z<345){den*=z<150?.22:.08;if(Math.abs(x-2)<20+(330-z)*.06)den=0;} // keep the view down the hill open
    if(R()>den)continue;let ok=true;for(let i=taken.length-1;i>=0&&i>taken.length-900;i--){const t=taken[i];if((t[0]-x)**2+(t[1]-z)**2<t[2]*t[2]){ok=false;break;}}if(!ok)continue;
    const con=noise(x*.02+40,z*.02)+edge*.2;const s=con>.56?10+R()*8:7+R()*5;taken.push([x,z,con>.56?3.6:4.8]);if(con>.56)spruce(x,z,s);else{broad(x,z,s,d<30);const m=(R()*2.6)|0;for(let k=0;k<m;k++){const a=R()*6.28,q=s*(.32+.22*R()),X=x+Math.cos(a)*q,Z=z+Math.sin(a)*q;if(land.path(X,Z)>5&&land.h(X,Z)>1.4&&free(X,Z,2)){broad(X,Z,s*(.55+.4*R()),d<30);taken.push([X,Z,3.4]);}}}if(R()<.35)bush(x+3*R(),z+3*R(),1.4+R()*1.6);cnt++;}
  // shrubs along the shore and the track
  for(let i=0;i<900;i++){const x=-330+R()*660,z=-30+R()*420,h=land.h(x,z),d=land.path(x,z);if(h<1||d<4.2||!free(x,z,1))continue;if(h<3.5?R()<.5:R()<.16)bush(x,z,.9+R()*1.7);}
  plants.bare=[...WN.build(scene,{sector:128,shadow:true,flat:true,bare:true})];
  N.build(scene,{sector:96,shadow:true});NF.build(scene,{sector:128,shadow:true,flat:true});plants.trees=taken;
  // wild forest beyond, thinning with height
  const F=new Sprites(at);let m=0;const big=(x,z)=>fbmGL(x*.0062+2,z*.0062+2);
  for(let i=0;i<150000&&m<q.forest;i++){const far=R();const r=300+Math.pow(far,.8)*2300,a=R()*6.283;const x=Math.cos(a)*r,z=60+Math.sin(a)*r*1.0;if(Math.abs(x)<318&&z>-50&&z<436)continue;const h=land.any(x,z);if(h<2||h>470)continue;const n=land.n(x,z,6);if(n[1]<.57)continue;const b=big(x,z),lim=sm(450,300,h+b*160)*sm(.30,.46,b+.1*R())*sm(.55,.72,n[1])*sm(.40,.58,noise(x*.017+5,z*.017)*.62+noise(x*.06,z*.06+8)*.38);if(R()>lim)continue;
    if(z<-1500&&R()<.4)continue;m++;const s=(9+R()*8)*(r>900?1.35:1);const sp=R()<.12+.76*sm(.40,.58,noise(x*.011+60,z*.011))+.25*sm(80,260,h);const t=sp?pick(SPR):pick(ROW),k=.8+.4*R();if(sp)F.add(x,h-s*.06,z,s*.5,0,0,0,32+[8,9,15][(R()*3)|0],[t[0]*k,t[1]*k,t[2]*k],R());else{{const k=.75+.4*R2();WF.add(x,h-.3,z,s*(.50+.12*R2()),0,0,0,(R2()*3)|0,[k,k,k],R2());}for(let q=0;q<2;q++){const w=s*(.42-.12*q+.14*R()),a=R()*6.28,e=q*s*.16,X=x+Math.cos(a)*e,Z=z+Math.sin(a)*e,Y=q?land.any(X,Z):h;F.add(X,Y+w*.36+q*s*.30,Z,w,n[0]*.5,q?.95:.05,n[2]*.5,(R()*4)|0,[t[0]*k*.76,t[1]*k*.78,t[2]*k*.84],R());}}}
  // thick woods on the slopes just behind the farms
  for(let i=0,c=0;i<60000&&c<q.woods;i++){const side=R();let x,z;if(side<.40){x=322+R()*210;z=-380+R()*860;}else if(side<.80){x=-322-R()*210;z=-380+R()*860;}else{x=-330+R()*660;z=438+R()*150;}const h=land.any(x,z);if(h<1.6||h>165)continue;const n=land.n(x,z,4);if(n[1]<.48)continue;const g=noise(x*.021+11,z*.021)*.6+noise(x*.07,z*.07)*.4;if(R()>sm(.30,.48,g)*sm(165,90,h))continue;c++;const s=8+R()*8,sp=noise(x*.016+60,z*.016)>.47,t=sp?pick(SPR):pick(ROW),k=.72+.42*R();if(sp)F.add(x,h-s*.06,z,s*.5,0,0,0,32+[8,9,15][(R()*3)|0],[t[0]*k,t[1]*k,t[2]*k],R());else {{const k=.75+.4*R2();WF.add(x,h-.3,z,s*(.50+.12*R2()),0,0,0,(R2()*3)|0,[k,k,k],R2());}for(let e=0;e<3;e++){const w=s*(.42-.07*e+.10*R()),a=R()*6.28,o=(e?1:0)*s*.13;F.add(x+Math.cos(a)*o,h+w*.35+e*s*.19,z+Math.sin(a)*o,w,n[0]*.5,[-.15,.45,1][e],n[2]*.5,(R()*4)|0,[t[0]*k*.84,t[1]*k*.86,t[2]*k*.9],R());}}}
  F.build(scene,{flat:true,sector:420,fade:[0,.1]});plants.bare.push(...WF.build(scene,{flat:true,sector:420,bare:true}));plants.bare.forEach(m=>m.visible=false);
  buildTrunks(scene,trunks);buildGrass(scene,fl,q);
}
const hsh=(x,y)=>{let a=(x*.1031)%1,b=(y*.1031)%1,c=(x*.1031)%1;a-=Math.floor(a);b-=Math.floor(b);c-=Math.floor(c);const d=a*(b+33.33)+b*(c+33.33)+c*(a+33.33);a+=d;b+=d;c+=d;const v=(a+b)*c;return v-Math.floor(v);};
export function noise(x,y){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return lerp(lerp(hsh(i,j),hsh(i+1,j),u),lerp(hsh(i,j+1),hsh(i+1,j+1),u),v);}
export const fbmGL=(x,y)=>noise(x,y)*.5+noise(x*2.03+7.1,y*2.03+7.1)*.27+noise(x*4.1+3.3,y*4.1+3.3)*.15+noise(x*8.3+1.7,y*8.3+1.7)*.08;
function buildTrunks(scene,T){const P=[],N=[],I=[],S=7,K=4;for(let k=0;k<=K;k++)for(let i=0;i<=S;i++){const a=i/S*6.2832;P.push(Math.cos(a),k/K,Math.sin(a));N.push(Math.cos(a),0,Math.sin(a));}for(let k=0;k<K;k++)for(let i=0;i<S;i++){const a=k*(S+1)+i,b=a+S+1;I.push(a,b,a+1,b,b+1,a+1);}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);const A=[],B=[];const R=rng(5);
  for(const [x,y,z,H,s,r,near] of T){A.push(x,y-.2,z,H*.86);B.push(s*.0165,r,(r-.5)*.8,0);for(let i=0;i<(near?5:0);i++){const a=R()*6.28,h=.32+.2*R();A.push(x+(r-.5)*.8*H*.86*h*h*.25,y+H*h,z,H*.24);B.push(s*.008,a/6.2832,1.5,1);}}
  g.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(A),4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(B),4));g.instanceCount=A.length/4;
  const vs=`in vec4 iA;in vec4 iB;out vec3 vW,vN;out vec2 vL;out float vR;void main(){float t=position.y;float r=iB.x*(1.-.62*t)*(1.+.55*exp(-t*26.)*(1.-iB.w));float a=iB.y*6.2832;vec2 d=vec2(cos(a),sin(a));vec3 p=vec3(position.x*r,t*iA.w,position.z*r);float b=iB.z*t*t*.25*iA.w*(1.-smoothstep(0.,.8,uSea.z));if(iB.w>.5){b=t*iA.w*.75;r*=1.-smoothstep(.1,.4,uSea.z);}p.xz+=d*b;p.y*=iB.w>.5?.72:1.;vW=p+iA.xyz;vN=normal;vL=vec2(atan(position.z,position.x)/6.2832,p.y);vR=iB.y;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
  const fs=`in vec3 vW,vN;in vec2 vL;in float vR;void main(){float b=vn(vec2(vL.x*9.,vL.y*7.));float ban=smoothstep(.60,.70,vn(vec2(vL.x*5.+vR*9.,vL.y*8.5+vR*40.)))*smoothstep(.30,.5,vn(vec2(vL.x*4.,vL.y*1.3+vR*7.)));ban=max(ban,smoothstep(.55,.0,vL.y)*.75*b);vec3 c=mix(vec3(.80,.79,.74),vec3(.23,.21,.20),ban);c=mix(c,vec3(.36,.30,.24),vR>.62?1.:0.);c*=.78+.4*b;c=mix(c,SNOW,smoothstep(.62,.86,vN.x*.5+.5+(b-.5)*.5)*uSea.x*.85);c=mix(c,SNOW,smoothstep(.55,.25,vL.y+(b-.5)*.3)*uSea.x);float nl=dot(normalize(vN),uSun);float sh=mapSh(vW+vN*.05,.0012)*horizonSh(texture(uNearN,nuv(vW.xz)).z)*mix(.4,1.,cloudSh(vW.xz));o_=vec4(haze(lightUp(c,smoothstep(-.05,.6,nl)*sh,.55),vW),1.);}`;
  const m=new THREE.Mesh(g,mat(vs,fs));m.frustumCulled=false;m.layers.enable(LAYER.REFL);m.layers.enable(LAYER.SHADOW);scene.add(m);}
// ---------- meadow: real blades near the rider, sprites of flowers and tall grass around ----------
function buildGrass(scene,fl,q){
  const R=rng(9);const WR=/*glsl*/`
  uniform float uP;uniform vec2 uR;vec2 gC(){return uFocus.xz+uFwd*uP*.29;}vec2 wrapP(vec2 u,out vec2 id){vec2 b=u*uP;id=floor((gC()-b)/uP+.5);return b+id*uP;}
  float wind(vec2 w){float g=vn(w*.055-vec2(uTime*.55,uTime*.33));return smoothstep(.25,.85,g)*1.1+.22*sin(uTime*2.6+w.x*.9+w.y*.7);}`;
  const blade=(count,P,near,wide,tall,per)=>{const V=[],A=[],I=[];let n=0;for(let b=0;b<per;b++){const a=R()*6.283,d=Math.sqrt(R())*wide*2.6,h=.62+.55*R(),l=R(),segs=near?3:2;for(let s=0;s<=segs;s++){const t=s/segs;if(s===segs){V.push(Math.cos(a)*d,t,Math.sin(a)*d);A.push(0,h,l,a);n++;}else{for(const e of[-1,1]){V.push(Math.cos(a)*d,t,Math.sin(a)*d);A.push(e*(1-t*.55),h,l,a);n++;}}}
      const o=n-(segs*2+1);for(let s=0;s<segs-1;s++)I.push(o+s*2,o+s*2+1,o+s*2+2,o+s*2+1,o+s*2+3,o+s*2+2);I.push(o+(segs-1)*2,o+(segs-1)*2+1,o+segs*2);}
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('aB',new THREE.Float32BufferAttribute(A,4));g.setIndex(I);const C=new Float32Array(count*4);const k=Math.ceil(Math.sqrt(count));for(let i=0;i<count;i++){C[i*4]=((i%k)+R())/k;C[i*4+1]=(Math.floor(i/k)+R())/k;C[i*4+2]=R();C[i*4+3]=R();}g.setAttribute('iC',new THREE.InstancedBufferAttribute(C,4));g.instanceCount=count;
    const m=new THREE.Mesh(g,mat(WR+/*glsl*/`
    in vec4 aB,iC;out vec3 vW;out float vT,vL,vPat;out vec3 vN;uniform vec2 uWT;
    void main(){vec2 id;vec2 b=wrapP(iC.xy,id);float d=length(b-gC());vec4 pt=texture(uPath,nuv(b));float pd=min(abs(pt.x),abs(pt.y));vec2 rn=h22(id+iC.zw*91.);
     float keep=smoothstep(1.12,1.72,pd+(rn.x-.5)*.6);float fk=smoothstep(.12,.5,abs(abs(pt.x)-abs(pt.y)))*smoothstep(4.6,3.2,max(abs(pt.x),abs(pt.y)));float cr=(1.-fk)*smoothstep(.38,.18,pd)*step(.22,vn(b*.12+3.)*.7+rn.y*.45);float sc=max(keep,cr*.68);
     vec4 nt=texture(uNearN,nuv(b));vec2 nn=nt.xy*2.-1.;float h=hAt(b);sc*=smoothstep(1.,1.7,h)*smoothstep(.62,.45,length(nn));
     float dn=length(b-uFocus.xz-uFwd*8.);sc*=smoothstep(uR.y,uR.y*.8,d+rn.x*uR.y*.12)*(uR.x<.1?1.:smoothstep(uR.x*.75,uR.x*1.1,dn+rn.x*uR.x*.2)*smoothstep(10.,14.,length(b-uCam.xz)));
     vec2 fw=b+vec2(vn(b*.03),vn(b*.03+9.))*9.;float fh=h1(floor(fw/vec2(52.,38.))+3.);float mown=step(.62,fh)*smoothstep(4.5,7.,pd);sc*=mix(1.,.62,mown);
     float pch=.62+.75*smoothstep(.3,.75,vn(b*.16+2.));sc*=1.-uSea.x*step(.06,rn.y);sc*=1.-.30*max(uSea.w*step(.25,uSeb.y),0.);float H=uWT.y*aB.y*sc*pch*(.75+.5*iC.w)*mix(1.,.72,smoothstep(2.2,1.2,pd));
     float t=position.y;vec2 dir=vec2(cos(aB.w+iC.z*6.283),sin(aB.w+iC.z*6.283));float wd=wind(b);float bend=(.24+.5*aB.z)*t*t;vec2 lean=dir*bend*H+vec2(.75,.3)*wd*H*.42*t*t;
     vec3 toC=normalize(vec3(uCam.x-b.x,0.,uCam.z-b.y));vec3 sd=vec3(-toC.z,0.,toC.x);float rs=iC.z*6.283;mat2 M=mat2(cos(rs),sin(rs),-sin(rs),cos(rs));vec2 of=M*position.xz;
     vec3 w=vec3(b.x+of.x,0.,b.y+of.y);w.y=h-dot(of,nn)/max(.5,sqrt(1.-dot(nn,nn)))-.03;w.xz+=lean;w.y+=H*t*(1.-.30*bend-.10*wd*t);w+=sd*aB.x*uWT.x*(.7+.6*iC.w)*step(.02,sc)*min(1.,sc*1.3)*(1.+d*.012);
     // the wheels press a lane through the crown
     vW=w;vT=t;vL=aB.z*.5+iC.w*.5;vPat=patch_(b)*(1.-mown)+mown*.6;vN=normalize(vec3(nn.x,sqrt(1.-dot(nn,nn)),nn.y));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`.replace('void main()',`vec3 grassCol(vec2 w,float l,float p);float patch_(vec2 w){return smoothstep(.42,.72,fbm(w*.021+4.));}\nvoid main()`).replace('vec3 grassCol(vec2 w,float l,float p);',''),GRC+/*glsl*/`
    in vec3 vW,vN;in float vT,vL,vPat;void main(){float lum=${near?'.20+.50*vT':'.34+.34*vT'}+(vL-.5)*${near?'.42':'.26'}+(fbm(vW.xz*.045)-.5)*.35;vec3 alb=grassCol(vW.xz,sat(lum),sat(vPat*.8+(vL-.5)*.3));
     float nl=dot(vN,uSun);float hz=texture(uNearN,nuv(vW.xz)).z;float sh=horizonSh(hz)*mix(.38,1.,cloudSh(vW.xz))*mapSh(vW,.0008);float lit=smoothstep(-.02,.62,nl)*(.55+.45*vT);
     {float f=snowK(vW.xz,vW.y);alb=mix(alb,SNOW,f*smoothstep(.55,.1,vT)*.8);}vec3 c=lightUp(alb,lit*sh,${near?'.35+.6*vT':'.55+.4*vT'});vec3 v=normalize(vW-uCam);float bk=pow(sat(dot(v,uSun)*.6+.4),2.);c+=alb*mix(vec3(1.1,1.0,.2),vec3(1.1,.75,.3),uSeb.y)*bk*vT*vT*sh*.75;c+=uSunCol*.05*vT*vT*vT*sh;o_=vec4(haze(c,vW),1.);}`,{side:THREE.DoubleSide,uniforms:{uP:{value:P},uR:{value:near?new THREE.Vector2(0,P*.5):new THREE.Vector2(11,P*.5)},uWT:{value:new THREE.Vector2(near?.011:.026,tall)}}}));m.frustumCulled=false;scene.add(m);return m;};
  plants.blades=[blade(q.g1,31,true,.10,.31,11),blade(q.g2,130,false,.34,.46,9)];
  // flower and tall-grass sprites, clustered into drifts
  const spr=(count,P,rmax,size)=>{const qg=new THREE.PlaneGeometry(1,1,2,3);qg.translate(0,.5,0);const g=new THREE.InstancedBufferGeometry();g.setIndex(qg.index);g.setAttribute('position',qg.attributes.position);const C=new Float32Array(count*4),k=Math.ceil(Math.sqrt(count));for(let i=0;i<count;i++){C[i*4]=((i%k)+R())/k;C[i*4+1]=(Math.floor(i/k)+R())/k;C[i*4+2]=R();C[i*4+3]=R();}g.setAttribute('iC',new THREE.InstancedBufferAttribute(C,4));g.instanceCount=count;
    const m=new THREE.Mesh(g,mat(WR+/*glsl*/`
    in vec4 iC;out vec2 vU;out vec3 vW,vN;out float vY;void main(){vec2 id;vec2 b=wrapP(iC.xy,id);float d=length(b-gC());vec2 rn=h22(id*3.1+iC.zw*57.);vec4 pt=texture(uPath,nuv(b));float pd=min(abs(pt.x),abs(pt.y));float h=hAt(b);vec4 nt=texture(uNearN,nuv(b));vec2 nn=nt.xy*2.-1.;
     float drift=vn(b*.045+11.)*.65+vn(b*.15+30.)*.35;float typ=vn(b*.028+70.)+(rn.x-.5)*.30;float hot=exp(-dot(b-vec2(-3.4,291.6),b-vec2(-3.4,291.6))*.75)+exp(-dot(b-vec2(5.4,293.),b-vec2(5.4,293.))*.30);drift+=hot*.6;typ=mix(typ,.1,sat(hot*2.));float edge=smoothstep(7.5,2.4,pd);
     float cell;float k=drift+edge*.10;float fr=rn.y;float s=${size.toFixed(2)};
     if(k>.60){cell=typ<.40&&k>.655?(rn.x<.62?0.:1.):typ<.58?2.:typ<.70?6.:3.;s*=cell<1.5?1.12:.92;if(fr<.30&&cell<1.5){cell=4.;s*=.62;}}else if(k>.50&&fr>.45){cell=fr>.94?7.:fr>.80?2.:3.;s*=cell>6.5?1.35:.85;}else{cell=fr>.80?5.:4.;s*=fr>.80?1.05:.62;if(fr<.42)s*=0.;}
     float keep=smoothstep(1.45,2.0,pd+(rn.x-.5)*.5)*smoothstep(1.2,2.,h)*smoothstep(.5,.35,length(nn))*smoothstep(uR.y,uR.y*.8,d+rn.x*uR.y*.12);
     vec2 fw=b+vec2(vn(b*.03),vn(b*.03+9.))*9.;keep*=1.-step(.62,h1(floor(fw/vec2(52.,38.))+3.))*smoothstep(4.5,6.,pd);{bool bl=cell<3.5||cell>5.5;if(bl)s*=smoothstep(rn.x*.7,rn.x*.7+.3,uSeb.w);else s*=1.-smoothstep(rn.x*.6,rn.x*.6+.4,uSea.x);}s*=step(.05,keep)*mix(.4,1.,keep)*(.78+.44*iC.w);
     vec3 toC=normalize(vec3(uCam.x-b.x,0.,uCam.z-b.y));vec3 sd=vec3(toC.z,0.,-toC.x)*(iC.z>.5?1.:-1.);float t=position.y;vec3 w=vec3(b.x,h-.06*s,b.y)+sd*position.x*s+vec3(0,1,0)*t*s-toC*t*s*.12;float wd=wind(b);w.xz+=vec2(.75,.3)*wd*.17*s*t*t;w.y-=wd*.03*s*t*t;
     vU=(vec2(mod(cell,4.),floor(cell/4.))+vec2(position.x*.985+.5,1.-t*.985-.006))*vec2(.25,.5);vW=w;vY=t;vN=normalize(vec3(nn.x,sqrt(1.-dot(nn,nn)),nn.y));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,/*glsl*/`
    in vec2 vU;in vec3 vW,vN;in float vY;uniform sampler2D uAt;void main(){vec4 t=texture(uAt,vU);vec2 dx=dFdx(vU)*vec2(2048.,1024.),dy=dFdy(vU)*vec2(2048.,1024.);float mip=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));float a=t.a*(1.+mip*.35);a=(a-.45)/max(fwidth(a),.08)+.5;float nf=smoothstep(1.,2.2,length(vW-uCam));if(nf<1.&&h1(floor(gl_FragCoord.xy))>nf)discard;if(a<.08)discard;
     vec3 alb=t.rgb;float gr=smoothstep(.0,.12,alb.g-max(alb.r*.98,alb.b));alb=mix(alb,alb*vec3(1.28,1.2,.95)+vec3(.05,.05,.0),gr);{float l=dot(alb,vec3(.3,.6,.1));alb=mix(alb,mix(vec3(.24,.17,.09),vec3(.74,.60,.37),sat(l*1.35)),uSeb.y*gr*.9);alb=mix(alb,SNOW,snowK(vW.xz,vW.y)*smoothstep(.35,.8,vY)*.35);alb=mix(alb,alb*vec3(1.,1.14,.75),uSea.w*gr);}float nl=dot(vN,uSun);float hz=texture(uNearN,nuv(vW.xz)).z;float sh=horizonSh(hz)*mix(.38,1.,cloudSh(vW.xz))*mapSh(vW,.0010);float lit=smoothstep(-.1,.55,nl)*(.6+.4*vY);vec3 c=lightUp(alb,lit*sh,.45+.5*vY);
     vec3 v=normalize(vW-uCam);c+=alb*vec3(.9,.85,.5)*pow(sat(dot(v,uSun)*.6+.4),2.)*vY*sh*.45;o_=vec4(haze(c,vW),sat(a));}`,{a2c:true,side:THREE.DoubleSide,uniforms:{uAt:{value:fl},uP:{value:P},uR:{value:new THREE.Vector2(0,rmax)}}}));m.frustumCulled=false;scene.add(m);return m;};
  plants.flowers=[spr(q.f1,40,20,.62),spr(q.f2,190,95,.95)];
}
import {GROUND} from './land.js';const GRC=GROUND.replace(/float patch_[^\n]*\n/,'');
