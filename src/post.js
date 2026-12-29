import * as THREE from 'three';
export function buildPost(r){
  const rt=new THREE.WebGLRenderTarget(4,4,{samples:4,depthBuffer:true});rt.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);rt.texture.generateMipmaps=false;
  const mk=()=>{const t=new THREE.WebGLRenderTarget(4,4,{depthBuffer:false});t.texture.generateMipmaps=false;return t;};const b1=mk(),b2=mk();
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),sc=new THREE.Scene(),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quad.frustumCulled=false;sc.add(quad);
  const V='out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';const M=(f,un)=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:V,fragmentShader:'precision highp float;in vec2 u;layout(location=0) out vec4 o;\n'+f,uniforms:un,depthTest:false,depthWrite:false});
  const br=M(`uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0);for(int j=0;j<2;j++)for(int i=0;i<2;i++){vec3 s=texture(t,u+(vec2(i,j)*2.-1.)*px).rgb;c+=s;}c*=.25;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.80,1.,l),1.);}`,{t:{value:null},px:{value:new THREE.Vector2()}});
  const bl=M(`uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture(t,u).rgb*.204;c+=(texture(t,u+d*1.41).rgb+texture(t,u-d*1.41).rgb)*.304;c+=(texture(t,u+d*3.3).rgb+texture(t,u-d*3.3).rgb)*.094;o=vec4(c,1.);}`,{t:{value:null},d:{value:new THREE.Vector2()}});
  // motion blur follows the camera's own movement and leaves the rider (alpha 0) crisp
  const fin=M(`uniform sampler2D t,b;uniform highp sampler2D dz;uniform mat4 iVP,pVP;uniform vec2 px;uniform vec3 foc,cp;uniform float mb,gold,fade,tm,snow;
  float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  void main(){vec4 c0=texture(t,u);vec3 c=c0.rgb;if(mb>0.&&c0.a>.5){float z=texture(dz,u).r;vec4 w=iVP*vec4(vec3(u,z)*2.-1.,1.);w/=w.w;vec4 q=pVP*w;vec2 v=(u-(q.xy/q.w*.5+.5))*mb;float L=length(v*vec2(px.y/px.x,1.));{float dc=length(w.xyz-cp);v*=smoothstep(48.,9.,dc)*smoothstep(.1,3.4,length(w.xz-foc.xz));L=length(v*vec2(px.y/px.x,1.));}v*=min(1.,.05/max(L,1e-5));if(L>.0012){float j=hs(gl_FragCoord.xy)-.5;vec3 s=c;float n=1.;for(int i=0;i<10;i++){float k=(float(i)+.5+j)/10.-.5;vec4 x=texture(t,u+v*k);float a=step(.5,x.a);s+=x.rgb*a;n+=a;}c=s/n;}}
   vec3 g=texture(b,u).rgb;c+=g*mix(.34,.20,snow)*(1.-c*.5);
   float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.04);{float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)),st=(mx-mn)/max(mx,.001);c=mix(vec3(l),c,1.-.30*smoothstep(.72,1.,st)*smoothstep(.35,.8,mx));}c=mix(c,c*c*(3.-2.*c),.22);c+=vec3(.012,.012,.030)*(1.-l)*(1.-gold)+vec3(.05,.018,-.02)*gold*(l+.2);
   vec2 q2=u-.5;c*=1.-dot(q2,q2)*.28;c+=(hs(gl_FragCoord.xy+tm)-.5)/255.;o=vec4(mix(c,vec3(.98,.965,.93),fade),1.);}`,{t:{value:rt.texture},b:{value:b1.texture},dz:{value:rt.depthTexture},iVP:{value:new THREE.Matrix4()},pVP:{value:new THREE.Matrix4()},px:{value:new THREE.Vector2()},mb:{value:1},foc:{value:new THREE.Vector3()},cp:{value:new THREE.Vector3()},gold:{value:0},snow:{value:0},fade:{value:0},tm:{value:0}});
  const draw=(m,t)=>{quad.material=m;r.setRenderTarget(t);r.render(sc,cam);};
  return {rt,fin,async compile(){for(const m of[br,bl,fin]){quad.material=m;await r.compileAsync(sc,cam);}},size(w,h){rt.setSize(w,h);b1.setSize(w>>2,h>>2);b2.setSize(w>>2,h>>2);br.uniforms.px.value.set(1/w,1/h);fin.uniforms.px.value.set(1/w,1/h);},samples(n){if(rt.samples!==n){rt.samples=n;rt.dispose();}},
   run(){br.uniforms.t.value=rt.texture;draw(br,b1);for(const s of[1,2.4]){bl.uniforms.t.value=b1.texture;bl.uniforms.d.value.set(s/b1.width,0);draw(bl,b2);bl.uniforms.t.value=b2.texture;bl.uniforms.d.value.set(0,s/b1.height);draw(bl,b1);}draw(fin,null);}};
}
