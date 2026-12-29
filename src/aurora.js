// Northern lights: curtains marched through the upper air into a small panorama, then shared by the sky, the fjord's reflection and the snow.
import * as THREE from 'three';import {U} from './common.js';
export function buildAurora(r){
  const rt=new THREE.WebGLRenderTarget(1280,288,{depthBuffer:false});rt.texture.wrapS=THREE.RepeatWrapping;rt.texture.generateMipmaps=false;U.uAurT.value=rt.texture;
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),sc=new THREE.Scene();const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,uniforms:{t:U.uTime},vertexShader:'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:/*glsl*/`precision highp float;in vec2 u;uniform float t;layout(location=0) out vec4 o;
  float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
  void main(){float az=(u.x-.5)*6.28318,el=u.y*u.y*1.5708;vec3 d=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));vec3 c=vec3(0.);
   if(d.y>.03){float jt=h1(gl_FragCoord.xy);const int N=34;for(int i=0;i<N;i++){float k=(float(i)+jt)/float(N),h=1.+1.25*k*k+.10*k;vec2 p=d.xz/d.y*h;
     // slow folds bend each curtain; three run roughly east to west, one behind another
     vec2 w=p+vec2(vn(p*.42+vec2(t*.020,3.))-.5,vn(p*.42+vec2(9.,-t*.026))-.5)*2.6+vec2(vn(p*1.15+vec2(t*.05,0.))-.5,vn(p*1.15+vec2(4.,t*.045))-.5)*.62;
     float s=w.y*.62+w.x*.13+40.;float id=floor(s),f=abs(fract(s)-.5);float ln=exp(-f*f*620.)+.22*exp(-f*f*60.);
     float pat=smoothstep(.34,.72,vn(vec2(w.x*.34+id*7.3+t*.035,id*3.1+t*.02)));
     float ray=.35+1.1*pow(vn(vec2(w.x*7.+id*13.+t*.30,id+t*.10)),1.6)*(.6+.8*vn(vec2(w.x*21.-t*.5,id*5.)));
     float e=smoothstep(0.,.07,k)*exp(-k*3.6)*1.35+.10*exp(-k*1.2)*ray;
     vec3 q=mix(vec3(.16,1.,.50),vec3(.12,.72,.78),smoothstep(.10,.42,k));q=mix(q,vec3(.62,.22,.86),smoothstep(.30,.95,k));q=mix(vec3(.75,.30,.55),q,smoothstep(.0,.06,k));
     c+=q*ln*pat*ray*e;}
     c*=.235*smoothstep(.05,.24,d.y)*(.45+.55*smoothstep(-.9,.5,-d.z));c*=.80+.20*sin(t*.23+az*2.);}
   c=1.-exp(-c*1.5);o=vec4(c,1.);}`});
  const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);q.frustumCulled=false;sc.add(q);
  // it drifts slowly, so a sixth of the sky is redrawn each frame; a jump in time redraws it all
  const K=6;let k=0,last=-9;rt.scissorTest=true;const ac=r.autoClear;return ()=>{const w=rt.width/K,all=Math.abs(U.uTime.value-last)>.5;last=U.uTime.value;if(all)rt.scissor.set(0,0,rt.width,rt.height);else rt.scissor.set(Math.floor(k*w),0,Math.ceil(w)+1,rt.height);k=(k+1)%K;r.autoClear=false;r.setRenderTarget(rt);r.render(sc,cam);r.setRenderTarget(null);r.autoClear=ac;};
}
