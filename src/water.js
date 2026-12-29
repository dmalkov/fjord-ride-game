import * as THREE from 'three';import {U,mat,LAYER} from './common.js';import {tex} from './land.js';
export async function buildWater(scene){
  const rip=await tex('assets/ripple.webp',{aniso:8});
  const rt=new THREE.WebGLRenderTarget(512,512,{samples:0,generateMipmaps:false});rt.texture.minFilter=rt.texture.magFilter=THREE.LinearFilter;
  const RM={value:new THREE.Matrix4()};
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),mat(`out vec3 vW;void main(){vW=vec3(position.x*9000.,0.,position.z*9000.-2800.);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,/*glsl*/`
  in vec3 vW;uniform sampler2D uRip,uRef;uniform mat4 uRM;uniform vec3 uDeep,uShal;
  vec3 rp(vec2 p){return texture(uRip,p).rgb;}
  void main(){vec2 w=vW.xz;vec3 v=uCam-vW;float L=length(v);v/=L;float t=uTime;
   // three ripple scales, faded before they can alias
   float f1=exp(-L*.028),f2=exp(-L*.0065),f3=exp(-L*.0014);
   vec2 a=(rp(w*.21+vec2(t*.031,t*.022)).xy+rp(w.yx*.17-vec2(t*.026,-t*.019)).xy-1.);
   vec2 b=(rp(w*.043+vec2(t*.009,t*.012)).xy+rp(w.yx*.037+vec2(-t*.010,t*.008)).xy-1.);
   vec2 c=(rp(w*.0083+vec2(t*.0022,t*.0031)).xy+rp(w.yx*.0071-vec2(t*.0027,0.)).xy-1.);
   // long glassy lanes and breeze-roughened patches
   float lane=smoothstep(.40,.64,fbm(vec2(w.x*.0032+w.y*.0011,w.y*.0105)+vec2(t*.004,-t*.006)));
   float br=mix(.32,1.,lane);vec2 n=(a*.055*f1+b*.050*f2+c*.032*f3)*br+c*.006;
   vec3 N=normalize(vec3(n.x,1.,n.y));float vy=max(v.y,.012);
   vec4 q=uRM*vec4(vW,1.);vec2 uv=q.xy/q.w;vec2 o=vec2(n.x*.42,n.y*.85)*min(1.,18./L+.30);float s=.010*br*min(1.,L/120.);
   vec3 R=(texture(uRef,uv+o).rgb*.4+texture(uRef,uv+o*1.7+vec2(0.,s)).rgb*.25+texture(uRef,uv+o*.4-vec2(0.,s)).rgb*.2+texture(uRef,uv+o*2.4+vec2(0.,s*2.4)).rgb*.15);
   float F=.035+.965*pow(1.-sat(dot(N,v)),4.2);F=mix(F,1.,.13);F=min(F,.90-.10*lane);
   float dp=clamp(-texture(uPath,nuv(w)).z,0.,20.);if(abs(w.x)>505.||w.y<-412.)dp=20.;
   float sh=horizonSh(texture(uFarN,(w-vec2(-5120.,-7000.))/10240.).z)*mix(.45,1.,cloudSh(w));
   vec3 body=mix(uShal,uDeep,1.-exp(-dp*.24));body*=mix(.62,1.,sh)*uNT;
   vec3 col=mix(body,R,F);col+=vec3(.05,.08,.10)*lane*smoothstep(80.,900.,L)*.5*(1.-.85*uNight);
   // sun glitter
   vec3 H=normalize(uSun+v);float gl=pow(sat(dot(normalize(vec3(n.x*3.,1.,n.y*3.)),H)),420.);float tw=step(.62,rp(w*.33+t*.05).z)*f2+.15;col+=uSunCol*gl*tw*sh*1.5;
   vec2 sq=w*.55+vec2(t*.10,-t*.07);float tw2=rp(sq*.31).z*rp(sq.yx*.23+.4-t*.013).z;col+=uSunCol*vec3(.95,.97,1.)*smoothstep(.40,.52,tw2)*(.25+.75*lane)*sh*smoothstep(6.,40.,L)*smoothstep(900.,120.,L)*.55*(1.-.86*uNight);
   // lapping edge
   float e=dp+(.5-rp(w*.12+t*.02).z)*.10;float foam=smoothstep(.13,.02,abs(e-.10-.05*sin(t*.8+w.x*.2+w.y*.13)))*step(dp,1.2);col=mix(col,vec3(.90,.95,.97)*mix(.6,1.,sh)*uNT*1.3,foam*.55);
   // ice: snow-covered shelf frozen to the shore, a cracked rim, then loose pans drifting off it
   if(uSea.x>.02&&dp<9.){float bn=vn(w*.045+3.)*1.9+vn(w*.21)*.6;float edge=(1.1+bn)*uSea.x*1.35;vec2 q=w*.42+vec2(vn(w*.3),vn(w*.3+9.))*.9,id=floor(q);float d1=9.,d2=9.;vec2 ci=id;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=id+vec2(i,j),o=h22(g)*.8+.1+.04*sin(t*.5+h1(g)*6.3);float e=length(q-g-o);if(e<d1){d2=d1;d1=e;ci=g;}else if(e<d2)d2=e;}
    float r=h1(ci+5.),cr=d2-d1,out_=dp-edge,px=fwidth(q.x)+fwidth(q.y);float gap=mix(.015,.26,smoothstep(-.7,1.3,out_));float pan=smoothstep(gap,gap+.05+px,cr)*step(r,smoothstep(2.3,-.3,out_)*1.15);float solid=smoothstep(-.3,-1.,out_);float k=max(solid,pan)*smoothstep(420.,160.,L+0.)+solid*smoothstep(160.,420.,L);k=sat(k)*smoothstep(.0,.25,uSea.x);
    float snw=smoothstep(.30,.55,vn(w*.33+r*3.)+.45*solid);vec3 ia=mix(vec3(.46,.62,.72),SNOW*.97,snw)*(.94+.08*r);ia*=1.-.30*(1.-smoothstep(.0,.05+px,cr))*(1.-.93*solid);float rim=smoothstep(gap+.16,gap+.05,cr)*(1.-solid);ia=mix(ia,vec3(.86,.93,.98),rim*.5);
    vec3 il=ia*snowLit(smoothstep(-.02,.42,uSun.y)*sh*mapSh(vW,.0008),1.);col=mix(col,nightLit(il,vW),k);}
   o_=vec4(hazeOnly(col,vW)+lampLit(vec3(.10,.13,.14),vW),1.);}`,{uniforms:{uRip:{value:rip},uRef:{value:rt.texture},uRM:RM,uDeep:{value:new THREE.Color(.012,.165,.35)},uShal:{value:new THREE.Color(.12,.50,.52)}}}));
  m.frustumCulled=false;m.renderOrder=5;scene.add(m);
  const vc=new THREE.PerspectiveCamera();const B=new THREE.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);const fw=new THREE.Vector3(),t=new THREE.Vector3(),up=new THREE.Vector3();
  m.userData={rt,mat:m.material,render(r,cam,scene,land){
    const p=cam.position;cam.getWorldDirection(fw);vc.position.set(p.x,-p.y,p.z);up.set(0,1,0).applyQuaternion(cam.quaternion);vc.up.set(-up.x,up.y,-up.z);t.set(p.x+fw.x,-p.y-fw.y,p.z+fw.z);vc.up.set(up.x,-up.y,up.z).negate();vc.lookAt(t);
    vc.projectionMatrix.copy(cam.projectionMatrix);vc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);vc.updateMatrixWorld();vc.matrixWorldInverse.copy(vc.matrixWorld).invert();
    RM.value.copy(B).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
    // oblique near clip at the surface
    const pl=new THREE.Vector4(0,1,0,.08),n=new THREE.Vector3(0,1,0).transformDirection(vc.matrixWorldInverse),pt=new THREE.Vector3(0,-.08,0).applyMatrix4(vc.matrixWorldInverse);pl.set(n.x,n.y,n.z,-pt.dot(n));
    const e=vc.projectionMatrix.elements,q=new THREE.Vector4((Math.sign(pl.x)+e[8])/e[0],(Math.sign(pl.y)+e[9])/e[5],-1,(1+e[10])/e[14]);pl.multiplyScalar(2/pl.dot(q));e[2]=pl.x;e[6]=pl.y;e[10]=pl.z+1;e[14]=pl.w;vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
    land.update(vc,3);const c0=U.uCam.value.clone();U.uCam.value.copy(vc.position);const so=U.uShadowOn.value;U.uShadowOn.value=0;vc.layers.set(LAYER.REFL);m.visible=false;r.setRenderTarget(rt);r.clear();r.render(scene,vc);r.setRenderTarget(null);m.visible=true;U.uCam.value.copy(c0);U.uShadowOn.value=so;}};
  return m;
}
