import * as THREE from 'three';import {U,mat} from './common.js';
// What the air shows of the bicycle lamps: a soft beam ahead and a glow around the red glass behind.
export function buildLamps(scene){
  const add=(g,vs,fs,o)=>{const m=mat(vs,fs,{transparent:true,depthWrite:false,side:THREE.DoubleSide});m.blending=THREE.CustomBlending;m.blendSrc=THREE.OneFactor;m.blendDst=THREE.OneFactor;m.blendSrcAlpha=THREE.ZeroFactor;m.blendDstAlpha=THREE.OneFactor;const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=o;q.onBeforeRender=()=>{};scene.add(q);return q;};
  const cone=new THREE.CylinderGeometry(1,1,1,40,12,true);
  const beam=add(cone,`out vec3 vW,vN;out float vT;void main(){float t=position.y+.5;vT=t;vec3 d=uLampD,r=normalize(cross(d,vec3(0,1,0))),u=cross(r,d);float R=.035+1.55*t;vec3 n=r*position.x+u*position.z;vN=n;vW=uLampP+d*t*9.+n*R;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
   `in vec3 vW,vN;in float vT;void main(){vec3 v=normalize(uCam-vW);float e=abs(dot(normalize(vN),v));float a=pow(e,1.7)*pow(1.-vT,2.2)*smoothstep(.0,.03,vT)*.12*(.75+.5*vn(vW.xz*.9+vW.y+uTime*.25));o_=vec4(vec3(1.,.86,.60)*a*uLamp,0.);}`,21);
  const q=new THREE.PlaneGeometry(1,1);const glow=(P,s,push,col)=>add(q,`out vec2 vU;void main(){vU=position.xy*2.;vec3 c=${P};vec3 f=normalize(uCam-c),r=normalize(cross(vec3(0,1,0),f)),u=cross(f,r);vec3 w=c+f*${push}+(r*position.x+u*position.y)*${s};gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
   `in vec2 vU;void main(){float l=length(vU);float a=pow(max(0.,1.-l),2.6)*.75+.5*smoothstep(.16,.02,l);o_=vec4(${col}*a*uLamp,0.);}`,22);
  const g=[beam,glow('uTailP','.62','.05','vec3(1.,.13,.07)'),glow('uLampP','.70','.02','vec3(1.,.86,.62)*.8')];
  for(const m of g){const f=m.material;m.onBeforeRender=()=>{};}scene.onBeforeRender=()=>{const v=U.uLamp.value>.01;for(const m of g)m.visible=v;};
}
