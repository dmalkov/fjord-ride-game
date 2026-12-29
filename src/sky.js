import * as THREE from 'three';import {U,mat,LAYER} from './common.js';import {tex} from './land.js';
export async function buildSky(scene){
  const T={};await Promise.all(['tower','bank','puff','strip','scrap','scrap2','cirrus'].map(async n=>T[n]=await tex(`assets/${n}.webp`,{clamp:n!=='cirrus',aniso:2})));
  const g=new THREE.Group();scene.add(g);
  const UT={uTop:{value:new THREE.Color(.045,.215,.46)},uMid:{value:new THREE.Color(.17,.42,.67)},uLow:{value:new THREE.Color(.62,.80,.93)},uCLit:{value:new THREE.Color(1.03,1.0,.95)},uCMid:{value:new THREE.Color(.93,.935,.95)},uCSh:{value:new THREE.Color(.60,.72,.86)}};g.userData=UT;
  const dome=new THREE.Mesh(new THREE.SphereGeometry(9000,48,32),mat(`out vec3 vD;void main(){vD=position;gl_Position=(projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.)).xyww;}`,/*glsl*/`
  in vec3 vD;uniform vec3 uTop,uMid,uLow;uniform sampler2D uCir,uAurT;
  vec3 stars(vec3 d){vec3 a=abs(d);vec2 q=a.x>a.y&&a.x>a.z?d.yz/a.x+vec2(sign(d.x)*3.,0.):a.y>a.z?d.xz/a.y+vec2(9.,0.):d.xy/a.z+vec2(sign(d.z)*3.+20.,5.);vec3 o=vec3(0.);for(int k=0;k<2;k++){vec2 g=q*(k==0?26.:58.)+float(k)*17.;vec2 id=floor(g),f=g-id-.5;vec2 r=h22(id+3.);float b=h1(id+7.7);vec2 e=f-(r-.5)*.7;float px=max(length(fwidth(d))*(k==0?26.:58.)*.62,k==0?.030:.045);float m=pow(b,k==0?5.:7.)*(k==0?1.15:.62);float tw=.78+.22*sin(uTime*(2.+3.*r.x)+r.y*40.);o+=mix(vec3(.75,.85,1.),vec3(1.,.90,.76),r.x*r.x)*m*tw*smoothstep(px*1.5,px*.35,length(e));}
   float mw=exp(-pow(dot(d,normalize(vec3(.62,.35,.55)))*3.6,2.));o+=vec3(.10,.13,.20)*mw*(.25+.9*fbm(d.xz*4.+d.y*3.))*.55;return o;}
  void main(){vec3 d=normalize(vD);float e=max(d.y,-.02);vec3 c=mix(uLow,uMid,smoothstep(0.,.20,e));c=mix(c,uTop,smoothstep(.12,.72,e));
  float s=sat(dot(d,uSun));c+=uSunCol*(pow(s,6.)*.10+pow(s,60.)*.22+pow(s,900.)*.8)*vec3(1.,.93,.8)*mix(vec3(1.),vec3(.16,.22,.32),uNight);c=mix(c,uSunCol*vec3(.98,.72,.48),uGold*pow(sat(dot(normalize(d.xz),normalize(uSun.xz))*.5+.5),2.5)*smoothstep(.42,.0,e)*.75);
  vec2 q=d.xz/(max(d.y,.0)+.16);float ci=texture(uCir,q*.10+vec2(.12+uTime*.00035,.30)).r*.75+texture(uCir,q.yx*.17+vec2(uTime*.0005,.62)).r*.35;ci*=smoothstep(.06,.24,d.y);c=mix(c,mix(vec3(.93,.96,1.),uSunCol,.35)*mix(vec3(1.),vec3(.12,.16,.25),uNight),sat(ci)*.40*(1.-.55*uNight));
  if(uStar>.01){float hz=smoothstep(.02,.26,d.y);vec3 A=vec3(0.);if(uAur>.01&&d.y>.0)A=texture(uAurT,vec2(atan(d.x,-d.z)/6.28318+.5,sqrt(asin(min(d.y,1.))/1.5708))).rgb*uAur;
   vec3 mx=cross(d,uSun);float mr=length(mx),mo=uNight*step(0.,dot(d,uSun))*smoothstep(.0172,.0162,mr);c+=stars(d)*uStar*hz*(1.-mo)*(1.-.6*sat(A.g));c+=A;
   if(mo>0.){vec2 q=mx.xy/.0172;float cr=fbm(q*2.6+4.);c=mix(c,vec3(.96,.95,.88)*(.74+.30*smoothstep(.35,.62,cr)),mo*smoothstep(.78,.98,uNight));}}
  o_=vec4(c,1.);}`,{side:THREE.BackSide,depthWrite:false,uniforms:{...UT,uCir:{value:T.cirrus},uAurT:U.uAurT}}));
  dome.renderOrder=-100;dome.frustumCulled=false;dome.layers.enable(LAYER.REFL);g.add(dome);
  const cvs=`out vec2 vU;out vec3 vD;uniform vec4 uPl;uniform vec2 uSz;uniform float uFlip,uDrift,uR;
  void main(){float a=uPl.x+position.x*uSz.x*.5+uDrift*uTime;float y=uPl.y+(position.y*.5+.5)*uSz.y;vec3 d=vec3(sin(a),tan(y),-cos(a));vU=vec2(uFlip>0.?position.x*.5+.5:.5-position.x*.5,.5-position.y*.5);vD=d;gl_Position=(projectionMatrix*viewMatrix*vec4(d*uR+vec3(0.,-60.,60.),1.)).xyww;}`;
  const cfs=/*glsl*/`in vec2 vU;in vec3 vD;uniform sampler2D uT;uniform vec3 uCLit,uCMid,uCSh,uLow;uniform vec4 uFx;
  void main(){vec2 u=vU;float wb=.0011;u+=vec2(vn(vU*9.+uTime*.03),vn(vU*9.+5.-uTime*.025))*wb*uFx.y;vec4 t=texture(uT,u);float a=t.a;if(uFx.w<.5)a=smoothstep(.05,1.,a)*.86;if(a<.004)discard;
  float s=t.r*1.04,g=t.g;vec3 sh=uCSh*(.60+.62*g);vec3 c=mix(sh,uCMid,smoothstep(.04,.40,s));c=mix(c,uCLit,smoothstep(.34,.80,s));c*=.86+.17*g;
  c+=uSunCol*.10*smoothstep(.75,.98,g)*s; // bright rims
  vec3 d=normalize(vD);float hz=smoothstep(uFx.x,0.,d.y);c=mix(c,uLow*1.02,hz*uFx.z);a*=mix(1.,smoothstep(-.002,.075,d.y),uFx.w);
  c=mix(c,c*uSunCol/max(uSunCol.r,1.),.4-.3*uGold);c*=.97;c*=mix(1.,.84+.12*s,uNight);a*=1.-.14*uNight;o_=vec4(c,a);}`;
  const pg=new THREE.PlaneGeometry(2,2,24,1);const D=Math.PI/180;
  // name, azimuth (0 = north, + = east), elevation of base, width, height (degrees), flip, haze height, haze amount
  const L=[['strip',0,-.4,88,7.6,1,.10,.55],['strip',88,-.4,88,7,-1,.10,.55],['strip',176,-.4,88,8,1,.1,.55],['strip',264,-.4,88,7,-1,.1,.55],
   ['bank',-27,6.5,28,11,1,.17,.45],['bank',29,7,30,12,1,.18,.45],['puff',17,9,10,9,1,.18,.4],
   ['bank',-9,7.5,26,10,-1,.16,.5],['tower',2.5,5.6,26,16.5,1,.16,.45],
   ['bank',98,1,60,27,1,.22,.5],['tower',139,1,40,33,1,.2,.45],['bank',186,.6,64,27,-1,.22,.5],['puff',160,4,18,15,-1,.2,.4],['tower',-128,.6,42,32,-1,.22,.5],['bank',-88,.8,52,22,-1,.22,.5],
   ['scrap',-8,14.5,8,4.2,1,.1,0],['scrap2',-13,20,10,5.4,1,.1,0],['scrap2',-3,18.5,5,2.8,-1,.1,0],['scrap',-5,11,5,2.4,-1,.1,0],['scrap2',15,21,8,4.5,-1,.1,0],['scrap',-28,16,10,5,-1,.1,0],['scrap2',-31,35,14,8,1,.1,0],['scrap',36,38,16,9,-1,.1,0],['scrap2',24,47,9,5,-1,.1,0],['scrap2',-8,51,12,7,1,.1,0],['scrap',80,34,15,8,1,.1,0],['scrap2',120,40,16,9,-1,.1,0],['scrap',-80,36,15,8,-1,.1,0],['scrap2',-120,30,15,8,1,.1,0],['scrap',175,42,16,9,1,.1,0]];
  L.forEach(([n,az,el,w,h,f,hh,ha],i)=>{const m=new THREE.Mesh(pg,mat(cvs,cfs,{transparent:true,depthWrite:false,uniforms:{...UT,uT:{value:T[n]},uPl:{value:new THREE.Vector4(az*D,el*D,0,0)},uSz:{value:new THREE.Vector2(w*D,h*D)},uFlip:{value:f},uR:{value:n.startsWith('scrap')?1500+((i*37)%5)*260:n==='strip'?9000:n==='puff'?3400:5200},uDrift:{value:n.startsWith('scrap')?.0004:.00012},uFx:{value:new THREE.Vector4(hh,n==='strip'?.4:1,ha,n.startsWith('scrap')?0:1)}}}));m.renderOrder=-90+i;m.frustumCulled=false;m.layers.enable(LAYER.REFL);g.add(m);});
  return g;
}
