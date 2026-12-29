import * as THREE from 'three';
// Colours are authored in display space (painted look), so colour management stays out of the way.
THREE.ColorManagement.enabled=false;
export const U={
  uTime:{value:0},uSun:{value:new THREE.Vector3(-.7,.6,-.3).normalize()},uSunE:{value:.5},
  uSunCol:{value:new THREE.Color(1.18,1.08,.86)},uSkyCol:{value:new THREE.Color(.42,.56,.74)},uHaze:{value:new THREE.Color(.47,.66,.88)},
  uShade:{value:new THREE.Color(.30,.42,.62)},uGold:{value:0},
  uNearH:{value:null},uNearN:{value:null},uPath:{value:null},uFarN:{value:null},uMeadow:{value:null},uDirt:{value:null},uRock:{value:null},
  uShadow:{value:null},uShadow2:{value:null},uShadowM2:{value:new THREE.Matrix4()},uShadowM:{value:new THREE.Matrix4()},uShadowOn:{value:1},uShadowPx:{value:1/2048},uCam:{value:new THREE.Vector3()},uFocus:{value:new THREE.Vector3()},uFwd:{value:new THREE.Vector2(0,-1)},
  uNT:{value:new THREE.Color(1,1,1)},uNight:{value:0},uStar:{value:0},uAur:{value:0},uAurT:{value:null},uLamp:{value:0},uLampP:{value:new THREE.Vector3()},uLampD:{value:new THREE.Vector3(0,0,-1)},uTailP:{value:new THREE.Vector3()},uWhA:{value:new THREE.Vector3(0,9,0)},uWhB:{value:new THREE.Vector3(0,9,1)},uWin:{value:0},
  // seasons. uSea: snow lying in the valley, autumn colour, bare branches, fresh spring green. uSeb: height of the snow line, dry grass, blossom, meadow flowers
  uSea:{value:new THREE.Vector4(0,0,0,0)},uSeb:{value:new THREE.Vector4(500,0,0,1)},
  uClipY:{value:-1e4},uHazeK:{value:1},uCO:{value:59.15}
};
export const NEAR={x:-512,z:-420,n:1024,c:1},FAR={x:-5120,z:-7000,n:1024,c:10};
export const COMMON=/*glsl*/`
precision highp float;precision highp int;precision highp sampler2DShadow;
uniform float uTime,uSunE,uGold,uShadowOn,uShadowPx,uHazeK;uniform vec3 uSun,uSunCol,uSkyCol,uHaze,uShade,uCam,uFocus;uniform vec2 uFwd;uniform float uCO,uNight,uStar,uAur,uLamp,uWin;uniform vec3 uNT,uLampP,uLampD,uTailP,uWhA,uWhB;
uniform vec4 uSea,uSeb;uniform highp sampler2D uNearH;uniform sampler2D uNearN,uPath,uFarN,uMeadow,uDirt,uRock;uniform highp sampler2DShadow uShadow,uShadow2;uniform mat4 uShadowM,uShadowM2;
#define sat(x) clamp(x,0.,1.)
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.3)*.15+vn(p*8.3+1.7)*.08;}
vec2 nuv(vec2 w){return (w-vec2(-512.,-420.))/1024.;}
float hAt(vec2 w){vec2 p=clamp(w-vec2(-512.,-420.)-.5,vec2(0.),vec2(1022.));ivec2 i=ivec2(p);vec2 f=p-vec2(i);
 return mix(mix(texelFetch(uNearH,i,0).r,texelFetch(uNearH,i+ivec2(1,0),0).r,f.x),mix(texelFetch(uNearH,i+ivec2(0,1),0).r,texelFetch(uNearH,i+ivec2(1,1),0).r,f.x),f.y);}
// how white a tree, roof or fence at this spot is: the snow line comes down the mountain in tongues, the same ones the ground shows
float snowK(vec2 w,float H){if(uSeb.x>470.)return 0.;return smoothstep(0.,110.,H+(fbm(w*.0062+2.)-.5)*300.-uSeb.x-30.)*smoothstep(470.,380.,uSeb.x);}
const vec3 SNOW=vec3(.90,.935,.985);
// slow cloud shadows drifting over everything
float cloudSh(vec2 w){vec2 p=w*.00165+vec2(uTime*.0035,uTime*.0012)+vec2(uCO,0.);float n=vn(p*2.)*.6+vn(p*4.7+3.)*.28+vn(p*11.)*.12;return smoothstep(.665,.53,n);}
float horizonSh(float hz){return smoothstep(-.012,.02,uSunE-hz);}
float mapFar(vec3 w){vec3 p=(uShadowM2*vec4(w,1.)).xyz;float e=max(abs(p.x-.5),abs(p.y-.5));if(e>.495||p.z>1.)return 1.;p.z-=.0016;float o=1./2048.;float s=texture(uShadow2,p+vec3(o,o,0))+texture(uShadow2,p+vec3(-o,o,0))+texture(uShadow2,p+vec3(o,-o,0))+texture(uShadow2,p+vec3(-o,-o,0));return mix(s*.25,1.,smoothstep(.42,.49,e));}
float mapSh(vec3 w,float bias){if(uShadowOn<.5)return mapFar(w);vec4 q=uShadowM*vec4(w,1.);vec3 p=q.xyz;float e=max(abs(p.x-.5),abs(p.y-.5));if(e>.49||p.z>1.)return mapFar(w);p.z-=bias;float s=0.;float o=uShadowPx*1.1;
 s+=texture(uShadow,p)*2.;s+=texture(uShadow,p+vec3(o,o,0));s+=texture(uShadow,p+vec3(-o,o,0));s+=texture(uShadow,p+vec3(o,-o,0));s+=texture(uShadow,p+vec3(-o,-o,0));s/=6.;
 return e>.40?mix(s,mapFar(w),smoothstep(.40,.485,e)):s;}
// snow stays white in warm light and its shade is a clear, pale blue
vec3 snowLit(float lit,float ao){vec3 a=mix(uShade,uSkyCol,.55);a=mix(a,vec3(dot(a,vec3(.34,.33,.33))),.22)*vec3(1.16,1.17,1.20);vec3 s=mix(uSunCol,vec3(dot(uSunCol,vec3(.34,.33,.33))),.46)*.875;return mix(a*(.50+.60*ao),s,lit)+vec3(.09,.035,.0)*lit*(1.-lit);}
// Night is graded from the day-lit colour, so every surface can also answer to the bicycle lamp with its true paint.
vec3 lampLit(vec3 c,vec3 w){if(uLamp<.01)return vec3(0.);vec3 d=w-uLampP;float L=length(d);float a=dot(d/max(L,.01),uLampD);float s=smoothstep(.915,.995,a)*.62*smoothstep(1.,9.,L)+smoothstep(.60,.975,a)*.30;s*=smoothstep(.3,2.6,L)*smoothstep(64.,16.,L)/(1.+.0028*L*L);
 vec3 r=w-uTailP;return c*(vec3(1.50,1.20,.76)*s+vec3(.48,.030,.018)*exp(-dot(r,r)*1.5)+vec3(.13,.10,.06)*exp(-dot(d,d)*.35))*uLamp;}
vec3 nightLit(vec3 c,vec3 w){if(uNight<.001)return c*uNT;return c*uNT+lampLit(c,w)+c*vec3(.004,.060,.036)*uAur*(.8+.2*sin(uTime*.23));}
vec3 hazeOnly(vec3 c,vec3 w){vec3 d=w-uCam;float L=length(d);float hh=exp(-max(0.,(w.y+uCam.y)*.5)*.0011);float f=1.-exp(-pow(L*.00021*uHazeK,1.18)*mix(.62,1.,hh));f*=.96;
 float s=pow(sat(dot(d/L,uSun)),5.);vec3 hc=mix(uHaze,uSunCol*vec3(.86,.80,.74),s*(.18+.34*uGold)*(1.-.86*uNight));c=mix(c,hc,f);float lo=exp(-max(w.y,0.)*.0105)*smoothstep(700.,3800.,L)*.60;return mix(c,mix(hc,vec3(1.)*(1.-.72*uNight),.22),lo);}
vec3 haze(vec3 c,vec3 w){return hazeOnly(nightLit(c,w),w);}
// two-tone painted light: cool shade, warm sun, soft terminator
vec3 lightUp(vec3 alb,float lit,float ao){vec3 sh=alb*mix(uShade,uSkyCol,ao)*(.55+.75*ao);vec3 su=alb*uSunCol;return mix(sh,su,lit)+alb*alb*uSunCol*.12*lit*(1.-lit)*4.;}
`;
export const mat=(vs,fs,o={})=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...U,...(o.uniforms||{})},defines:o.defines||{},vertexShader:COMMON+vs,fragmentShader:COMMON+'layout(location=0) out vec4 o_;\n'+fs,side:o.side??THREE.FrontSide,transparent:!!o.transparent,depthWrite:o.depthWrite??true,depthTest:o.depthTest??true,alphaToCoverage:!!o.a2c,polygonOffset:!!o.po,polygonOffsetFactor:o.po||0,polygonOffsetUnits:o.po||0,blending:o.blending??THREE.NormalBlending});
export const rng=(s)=>()=>{s=Math.imul(s,1664525)+1013904223|0;return ((s>>>8)&0xffffff)/16777216;};
export const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
export const lerp=(a,b,t)=>a+(b-a)*t;export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const LAYER={REFL:1,SHADOW:2};
