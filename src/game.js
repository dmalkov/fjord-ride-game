import * as THREE from 'three';import {U,clamp,lerp,sm} from './common.js';import {loops} from './paths.js';import {land} from './land.js';import {plants} from './plants.js';import {buildAudio} from './audio.js';import {FALLS} from './falls.js';import {year,setYear,toward,seasonName} from './season.js';
const $=i=>document.getElementById(i),ex=(k,dt)=>1-Math.exp(-k*dt),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const C=(r,g,b)=>new THREE.Color(r,g,b);
// the whole day, left to right on the slider. nt grades daylight down to night; the moon takes over from the sun at MOON
const DAY={el:46,sun:C(1.18,1.08,.86),sky:C(.42,.56,.74),shade:C(.30,.42,.62),haze:C(.47,.66,.88),top:C(.045,.215,.46),mid:C(.17,.42,.67),low:C(.62,.80,.93),lit:C(1.05,1.035,1.0),cm:C(.93,.935,.95),cs:C(.60,.72,.88),g:0,nt:C(1,1,1),e:.511};
const SKY=[
 {...DAY,u:0,el:13,az:62,sun:C(1.22,.92,.76),sky:C(.50,.54,.74),shade:C(.40,.42,.64),haze:C(.80,.74,.82),top:C(.13,.28,.54),mid:C(.44,.54,.76),low:C(1.0,.82,.74),lit:C(1.08,.92,.84),cm:C(.93,.78,.80),cs:C(.58,.58,.78),g:.55,nt:C(.88,.90,.98),e:.80},
 {...DAY,u:.10,el:27,az:104,sun:C(1.20,1.06,.84),haze:C(.60,.72,.88),mid:C(.24,.48,.72),low:C(.80,.86,.92),g:.12,e:.80},
 {...DAY,u:.20,el:49,az:190,e:.72},{...DAY,u:.30,az:294.25},
 {u:.46,el:32,az:294.25,sun:C(1.22,1.05,.77),sky:C(.42,.52,.70),shade:C(.32,.38,.58),haze:C(.62,.70,.82),top:C(.05,.20,.47),mid:C(.24,.43,.69),low:C(.84,.82,.80),lit:C(1.05,.97,.84),cm:C(.88,.79,.74),cs:C(.56,.60,.76),g:.42,nt:C(1,1,1),e:.641},
 {u:.60,el:21,az:294.25,sun:C(1.27,1.0,.70),sky:C(.55,.55,.70),shade:C(.45,.43,.62),haze:C(.86,.74,.72),top:C(.13,.24,.50),mid:C(.47,.48,.68),low:C(1.0,.80,.64),lit:C(1.08,.93,.76),cm:C(.95,.77,.74),cs:C(.62,.57,.75),g:1,nt:C(1,1,1),e:.771},
 {u:.71,el:11,az:298,sun:C(1.10,.66,.52),sky:C(.52,.52,.76),shade:C(.42,.42,.70),haze:C(.50,.42,.58),top:C(.055,.11,.31),mid:C(.22,.24,.48),low:C(.88,.52,.44),lit:C(.92,.62,.60),cm:C(.55,.44,.58),cs:C(.28,.30,.50),g:.75,nt:C(.60,.58,.72),e:.80},
 {u:.79,el:7,az:300,sun:C(.9,.8,.9),sky:C(.46,.54,.78),shade:C(.36,.44,.72),haze:C(.17,.23,.38),top:C(.018,.045,.14),mid:C(.055,.11,.25),low:C(.26,.27,.42),lit:C(.44,.46,.62),cm:C(.24,.28,.43),cs:C(.12,.16,.29),g:.1,nt:C(.30,.36,.54),e:.80},
 {u:.90,el:23.5,az:-21,sun:C(1.02,1.08,1.16),sky:C(.42,.54,.76),shade:C(.32,.42,.66),haze:C(.095,.175,.30),top:C(.010,.026,.078),mid:C(.022,.062,.155),low:C(.075,.165,.28),lit:C(.30,.38,.52),cm:C(.15,.21,.32),cs:C(.11,.165,.275),g:0,nt:C(.245,.335,.52),e:.80}];
const MOON=.795;
// what the ears need to know about the land
function soundWorld(village){const c=8,x0=-344,z0=-68,nx=87,nz=65,W=[],D=new Float32Array(nx*nz),I=new Int32Array(nx*nz);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i*c,z=z0+j*c;if(land.h(x,z)<.1)W.push([x,z]);}
  for(let p=0;p<nx*nz;p++){const x=x0+(p%nx)*c,z=z0+(p/nx|0)*c;let b=1e9,k=0;for(let q=0;q<W.length;q++){const d=(W[q][0]-x)**2+(W[q][1]-z)**2;if(d<b){b=d;k=q;}}D[p]=Math.sqrt(b);I[p]=k;}
  const T=plants.trees;return {falls:FALLS,trees:T,sheep:village.sheep.map((s,i)=>[s.position.x,s.position.z,i]),around(x,z){const p=clamp(Math.round((x-x0)/c),0,nx-1)+clamp(Math.round((z-z0)/c),0,nz-1)*nx,w=W[I[p]];let n=0;for(const t of T){const d=(t[0]-x)**2+(t[1]-z)**2;if(d<1600)n+=1-Math.sqrt(d)/40;}return {trees:clamp(n/7,0,1),wd:D[p]-4,wx:w[0],wz:w[1]};}};}
export function buildGame(G){
  const {cam,rider,village}=G,A=buildAudio(soundWorld(village));G.A=A;const S={mode:'title',x:0,z:0,y:0,yaw:0,v:0,steer:0,lean:0,ph:1,phT:1,pow:0,cv:0,acc:0,air:false,loop:1,last:0,idx:[0,0],lat:.64,dir:1,cad:0,eff:.4,done:0,tod:.30,t:0,dist:0,pitch:0,look:0,nod:0,hold:false,ix:0,iy:0,off:0,fov:58,camYaw:0,camY:0,cd:5.2,intro:0,lapHint:0,shake:0};G.S=S;
  const L0=loops[1];const place=(l,i,lat=.64)=>{const L=loops[l];S.loop=l;S.x=L.X[i]-L.TZ[i]*lat;S.z=L.Z[i]+L.TX[i]*lat;S.yaw=Math.atan2(L.TX[i],-L.TZ[i]);S.y=land.h(S.x,S.z);S.idx=[near(0,true),near(1,true)];S.camYaw=S.yaw;S.camY=S.y;S.dir=1;S.gy=undefined;S.vy=0;S.air=false;S.camG=undefined;};G.place=place;
  function near(l,all){const L=loops[l];let b=1e9,bi=S.idx?S.idx[l]:0;const i0=all?0:bi-14,i1=all?L.n:bi+15;for(let k=i0;k<i1;k++){const i=(k+L.n)%L.n,d=(L.X[i]-S.x)**2+(L.Z[i]-S.z)**2;if(d<b){b=d;bi=i;}}if(!all&&b>2500)return near(l,true);return bi;}
  // signed offset, positive to the rider's right when heading along the loop
  const offs=(l)=>{const L=loops[l],i=S.idx[l];return (S.x-L.X[i])*-L.TZ[i]+(S.z-L.Z[i])*L.TX[i];};
  // Tap rate says how hard he is riding, never a shove: rate -> effort (legs take a moment) -> force at the rear wheel -> speed.
  // Rolling and air resistance per kg on packed gravel. Coasting only ever loses speed to these, hills and the brake.
  const ROLL=.13,AERO=.0036,drag=v=>ROLL*Math.min(1,v*2)+AERO*v*v+.05*Math.max(0,v-14.5)**2;
  // cruising speed (m/s) each tap rate can hold on the flat: 1/s 15 km/h, 2 24, 4 38, 6 48, 8 55
  const cruise=r=>17.6*(1-Math.exp(-r*.265));
  const taps=[];G.tap=()=>{if(S.mode==='title')return;taps.push(S.t);if(taps.length>9)taps.shift();S.hint=0;};
  const rate=()=>{while(taps.length&&S.t-taps[0]>2.6)taps.shift();const n=taps.length;if(!n)return 0;const since=S.t-taps[n-1];if(n<2)return since<1.1?1:0;const gap=(taps[n-1]-taps[0])/(n-1);return since>Math.max(.45,gap*2.1)?0:1/Math.max(.09,gap,since*.75);};
  function step(dt){
    S.t+=dt;U.uTime.value+=dt;const ride=S.mode!=='title';
    S.idx[0]=near(0);S.idx[1]=near(1);let o=[Math.abs(offs(0)),Math.abs(offs(1))];
    const together=Math.hypot(loops[0].X[S.idx[0]]-loops[1].X[S.idx[1]],loops[0].Z[S.idx[0]]-loops[1].Z[S.idx[1]])<1.2;
    const other=1-S.loop;if(!together&&o[other]<o[S.loop]-.7)S.loop=other;
    // left alone, the bike takes the other way round each time
    if(together){if(!S.flip&&S.idx[S.loop]>30&&S.idx[S.loop]<120&&S.went){S.loop=1-S.last;S.flip=1;}}else{S.flip=0;S.last=S.loop;S.went=1;}
    const L=loops[S.loop],i=S.idx[S.loop];let hx=Math.sin(S.yaw),hz=-Math.cos(S.yaw);const al=L.TX[i]*hx+L.TZ[i]*hz;if(S.dir>0&&al<-.3)S.dir=-1;else if(S.dir<0&&al>.3)S.dir=1;
    const latR=offs(S.loop)*S.dir,offp=land.path(S.x,S.z);S.off=offp;
    const man=clamp(S.ix,-1,1);if(Math.abs(man)>.15&&offp<4)S.lat=clamp(latR,-1.2,1.2);else S.lat=lerp(S.lat,S.lat<0?-.64:.64,ex(.6,dt));
    const la=Math.round(clamp(3+S.v*.62,4,12)),j=(i+S.dir*la+L.n*2)%L.n;const tx=L.X[j]-L.TZ[j]*S.lat*S.dir,tz=L.Z[j]+L.TX[j]*S.lat*S.dir;const want=wrap(Math.atan2(tx-S.x,-(tz-S.z))-S.yaw),d=Math.hypot(tx-S.x,tz-S.z);let kA=2*Math.sin(clamp(want,-1.2,1.2))/Math.max(4,d);
    let as=1-Math.min(1,Math.abs(man)*1.6);if(offp>9)as*=sm(40,14,offp)*.35+.65*sm(16,34,offp);if(offp>22)as=Math.max(as,sm(22,30,offp));
    const kM=man*.20/(1+S.v*.075);const kmax=Math.min(.24,11.5/Math.max(9,S.v*S.v));const k=clamp(kM+kA*as,-kmax,kmax);S.steer=lerp(S.steer,Math.atan(k*1.13)*1.15,ex(8,dt));
    // ---- speed: strokes push, air and gravel hold back, hills do the rest
    const gh=(x,z)=>land.h(x,z);const gr=(gh(S.x+hx*1.6,S.z+hz*1.6)-gh(S.x-hx*1.6,S.z-hz*1.6))/3.2;S.gr=lerp(S.gr??0,gr,ex(9,dt));const grass=offp>1.9;
    S.rate=lerp(S.rate??0,ride?rate():0,ex(7,dt));S.pow=lerp(S.pow,S.rate,ex(S.rate>S.pow?3.6:3.4,dt));
    if(ride){if(!S.air){const br=S.iy>.3?clamp((S.iy-.3)*2,0,1):0;const vc=cruise(S.pow),P=vc*drag(vc),pull=S.pow<.05?0:Math.min(P/Math.max(S.v,.8),.75+.17*S.pow);let acc=pull*(1-br)-drag(S.v)-(grass?.22+.03*S.v:0)-S.gr*(S.gr<0?6.5:3.6)-br*4.6;
      // low gear: while he is pedalling, even the steep climb keeps rolling
      if(S.pow>.5&&!br)acc=Math.max(acc,(1.1+.5*S.pow-S.v)*.9);
      // reads the bends ahead and scrubs just enough speed to carve them
      if(offp<5)for(const q of[4,9,15,22,30]){const u=(i+S.dir*(q-4)+L.n*2)%L.n,w=(i+S.dir*(q+4)+L.n*2)%L.n,bend=Math.abs(wrap(Math.atan2(L.TX[w],-L.TZ[w])-Math.atan2(L.TX[u],-L.TZ[u])))/8,v2=8.4/Math.max(.004,bend)+2*5.2*Math.max(0,q-4);if(S.v*S.v>v2)acc=Math.min(acc,-Math.min(7.5,(S.v*S.v-v2)*.35+1.5));}
      S.acc=lerp(S.acc,acc,ex(7,dt));S.v+=S.acc*dt;}if(S.v<=0){S.v=0;S.acc=Math.max(0,S.acc);}S.v=Math.min(S.v,18);}else{S.v=0;}
    S.yaw=wrap(S.yaw+(S.air?.85:1)*S.v*Math.tan(S.steer/1.15)/1.13*dt);
    let nx=S.x+Math.sin(S.yaw)*S.v*dt,nz=S.z-Math.cos(S.yaw)*S.v*dt;
    const push=(cx,cz,r)=>{const dx=nx-cx,dz=nz-cz,q=Math.hypot(dx,dz);if(q<r){nx=cx+dx/q*r;nz=cz+dz/q*r;const a=Math.atan2(dx,-dz),e=wrap(a-S.yaw);S.yaw+=Math.sign(e||1)*Math.min(2.6*dt,Math.abs(e));S.v*=1-1.6*dt;}};
    if(S.v<1.2&&S.rate>.8)S.stuck=(S.stuck||0)+dt;else S.stuck=Math.max(0,(S.stuck||0)-dt*.6);const ghost=S.stuck>.9;if(ghost)S.yaw+=clamp(want,-1,1)*3*dt;
    for(const h of village.houses){const c=Math.cos(h[2]),s=Math.sin(h[2]);const dx=nx-h[0],dz=nz-h[1];if(dx*dx+dz*dz>400)continue;let u=dx*c-dz*s,w=dx*s+dz*c;const a=h[4]/2+.7,b=h[5]/2+.7+(h[3]==='church'?1.6:0);if(Math.abs(u)<a&&Math.abs(w)<b){const side=a-Math.abs(u)<b-Math.abs(w);if(side)u=(Math.sign(u)||1)*a;else w=(Math.sign(w)||1)*b;nx=h[0]+u*c+w*s;nz=h[1]-u*s+w*c;const ox=side?Math.sign(u)*c:Math.sign(w)*s,oz=side?-Math.sign(u)*s:Math.sign(w)*c,e=wrap(Math.atan2(ox,-oz)-S.yaw);S.yaw+=Math.sign(e||1)*Math.min(2.6*dt,Math.abs(e));S.v*=1-2*dt;}}
    if(!ghost)for(const t of plants.trees)if(Math.abs(t[0]-nx)<2&&Math.abs(t[1]-nz)<2)push(t[0],t[1],.75);
    {const h=land.h(nx,nz);if(h<.75){const n=land.n(nx,nz,2);nx-=n[0]*(.75-h)*2.2;nz-=n[2]*(.75-h)*2.2;const a=Math.atan2(-n[0],n[2]),e=wrap(a-S.yaw);S.yaw+=clamp(e,-1,1)*3*dt;S.v*=1-1.8*dt;}}
    const mv=Math.hypot(nx-S.x,nz-S.z);S.dist+=mv;S.x=nx;S.z=nz;hx=Math.sin(S.yaw);hz=-Math.cos(S.yaw);
    // ---- wheels, crests and flight
    const hf=gh(S.x+hx*.6,S.z+hz*.6),hb=gh(S.x-hx*.53,S.z-hz*.53),ground=(hf*.53+hb*.6)/1.13,gp=Math.atan2(hf-hb,1.13);S.fz=lerp(S.fz??ground,ground,ex(30,dt));
    if(S.gy===undefined)S.gy=ground;const gv=dt>0?clamp((ground-S.gy)/dt,-7,5):0;S.gy=ground;
    if(S.air){S.vy-=7.4*dt;S.y+=S.vy*dt;S.airT+=dt;S.pitch=lerp(S.pitch,clamp(Math.atan2(S.vy,Math.max(4,S.v))*.8,-.5,.35),ex(3.2,dt));
      if(S.y<=ground){const hit=clamp(gv-S.vy,0,9);S.y=ground;S.air=false;S.dipV=(S.dipV||0)+hit*.34;S.shake=Math.min(1,hit*.16);if(S.airT>.22){A.land(hit);G.fx.burst(S.x-hx*.4,S.y,S.z-hz*.4,Math.round(5+hit*2.4),[hx*S.v,hz*S.v]);buzz(18);if(S.airT>.6){S.best=Math.max(S.best||0,S.airT);say(S.airT.toFixed(1)+' s','in the air');}}S.vy=gv;}}
    else{const by=S.y+(S.vy||0)*dt-3.7*dt*dt;if(ride&&S.v>7.5&&by>ground+.0035&&(S.vy||0)>-3.5){S.air=true;S.airT=0;S.y=by;S.vy-=7.4*dt;}else{S.y=ground;S.vy=lerp(S.vy||0,gv,ex(40,dt));S.pitch=lerp(S.pitch,gp,ex(18,dt));}}
    for(let q=0;q<3;q++){const d=dt/3;S.dipV=(S.dipV||0)-(S.dip||0)*150*d-(S.dipV||0)*25*d;S.dip=clamp((S.dip||0)+S.dipV*d,-.02,.14);}S.shake*=Math.exp(-5*dt);
    const rough=S.air?0:(grass?.007:.0012)*Math.min(1.4,S.v/5);const by=Math.sin(S.dist*2.1)*rough+Math.sin(S.dist*3.7+1)*rough*.5;
    S.lean=lerp(S.lean,clamp(Math.atan(S.v*S.v*Math.tan(S.steer/1.15)/1.13/9.8)*.92,-.52,.52),ex(4.5,dt));
    // cranks: the chain ties them to the back wheel, lowest gear 2.3 m a turn, so they start slow and wind up; he shifts to hold a comfortable
    // cadence that rises with effort. Stop pedalling and the freewheel lets them roll on to level pedals while the wheels keep turning.
    {const on=S.pow>.35&&!(S.iy>.3),rem=Math.PI-(((S.ph-Math.PI/2)%Math.PI)+Math.PI)%Math.PI;
      const want=on?Math.min(.62+.155*S.pow,S.v/2.3+.12)*6.2832:(rem<.03||rem>Math.PI-.12)?0:Math.min(Math.max(S.cv,1.1),rem*3.2);
      S.cv=lerp(S.cv,want,ex(on?3:6,dt));const p0=S.ph;S.ph+=S.cv*dt;S.coast=!on;if(on&&Math.floor(S.ph/Math.PI)!==Math.floor(p0/Math.PI))A.stroke(S.v,S.pow);}
    S.eff=lerp(S.eff,clamp(S.pow*.13+.1,.1,1),ex(1.5,dt));S.tuck=lerp(S.tuck||0,clamp((S.v-8)/8,0,1)*.8,ex(1.2,dt));
    S.look=clamp(want*.7+S.steer*.8,-.6,.6)+Math.sin(S.t*.31)*.10*(S.v<9?1:.2);
    // the tyres press a few millimetres into the dust
    rider.pose(dt,{x:S.x,y:S.y+by-(S.air?0:.006+.016*S.fat),z:S.z,yaw:S.yaw,pitch:S.pitch,lean:S.lean,steer:S.steer,speed:S.v,ph:S.ph,eff:S.eff,look:S.look,nod:-.10*S.tuck,tuck:S.tuck,dip:S.dip});
    U.uFocus.value.set(S.x,ground,S.z);U.uFwd.value.set(Math.sin(S.camYaw),-Math.cos(S.camYaw));
    season(dt);village.update(U.uTime.value,dt);G.fx.update(dt,S);day(dt);camera(dt,L,i,k);G.weather.update(dt,S);A.tick(dt,{season:year,speed:S.v,gravel:!grass,coast:S.coast,air:S.air,x:S.x,z:S.z,yaw:S.camYaw,...S.sky});
    S.top=Math.max(S.top||0,S.v);
  }
  // the season glides to wherever the slider is put: quick enough to follow a finger, slow enough that a jump plays out as a change of season
  S.sea=.42;S.fat=0;function season(dt){const T=S.forceY??S.userY??.42;let d=toward(S.sea,T);if(S.forceY!==undefined)S.sea=T;else if(Math.abs(d)>1e-4){const w=clamp(d*1.9,-.105,.105);S.seaV=lerp(S.seaV||0,w,ex(3.5,dt));S.sea+=S.seaV*dt;if(S.sea>1)S.sea-=1;if(S.sea<0)S.sea+=1;}else S.seaV=0;
    if(S.sea!==year.u||S.fat0===undefined){S.fat0=1;setYear(S.sea);}// the change of bike and clothes is one short move, never left half done
    const f=year.line<-40?1:0,c=year.line<10?1:0,mv=(k,t,r)=>S.forceY!==undefined?t:clamp(t,k-dt*r,k+dt*r);S.fk=mv(S.fk||0,f,.8);S.ck=mv(S.ck||0,c,.9);S.fat=sm(0,1,S.fk);rider.dress(S.fat,sm(0,1,S.ck));
    const n=seasonName(S.sea);if(n!==S.season){if(S.season&&S.mode==='ride'&&S.userY!==undefined)say(n,NOTE[n]);S.season=n;$('sname').textContent=n;$('year').dataset.s=n;}}
  const NOTE={Winter:'fat tires on',Spring:'blossom along the fjord',Summer:'long green days',Autumn:'the birches turn gold'};
  const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n);}catch(_){}};
  // the light drifts between midday and golden evening on its own until the slider is touched; then it stays where it is put
  function day(dt){const T=S.forceT??S.userT??(.45-.15*Math.cos(Math.max(0,S.dist-350)/2600*Math.PI*2));S.tod=lerp(S.tod,T,ex(S.userT===undefined?.5:5,dt));setDay(S.tod);
    const want=S.lampOn?S.tod>.715:S.tod>.735;if(want!==!!S.lampOn){S.lampOn=want;S.lampT=0;if(S.mode!=='title')A.lamp(want);}S.lampT=(S.lampT||0)+dt;
    // filament flutter, then steady
    const q=S.lampT,on=q<.08?.7:q<.15?.1:q<.22?.8:q<.27?.4:1;U.uLamp.value=S.lampOn?on*sm(.70,.80,S.tod)*.5+on*.5:Math.max(0,U.uLamp.value-dt*5);G.dial?.(S.tod);}
  const TC=new THREE.Color(),WC={d:G.water.material.uniforms.uDeep.value,s:G.water.material.uniforms.uShal.value};
  const setDay=G.setDay=u=>{let i=0;while(i<SKY.length-2&&u>SKY[i+1].u)i++;const a=SKY[i],b=SKY[i+1],f=sm(a.u,b.u,u),m=(t,k)=>t.copy(a[k]).lerp(b[k],f);m(U.uSkyCol.value,'sky');m(U.uSunCol.value,'sun').lerp(U.uSkyCol.value,1-sm(.004,.07,Math.abs(u-MOON)));m(U.uShade.value,'shade');m(U.uHaze.value,'haze');m(U.uNT.value,'nt');const s=G.sky.userData;m(s.uTop.value,'top');m(s.uMid.value,'mid');m(s.uLow.value,'low');m(s.uCLit.value,'lit');m(s.uCMid.value,'cm');m(s.uCSh.value,'cs');U.uGold.value=lerp(a.g,b.g,f);G.sunE=lerp(a.e,b.e,f);
    const moon=u>MOON,N=SKY[SKY.length-1];// each season has its own light: low and peach over blue snow in winter, honey in autumn, rinsed and clear in spring
    const W=year.winter,Q=year.gold,F=year.green,dy=1-sm(.64,.80,u),mid=sm(.06,.22,u)*(1-sm(.42,.62,u)),fl=year.flakes*sm(.3,1,year.flakes),mx=(c,r,g,b,k)=>{if(k>.001)c.lerp(TC.setRGB(r,g,b),k);};
    if(W+Q+F>.001){const s=G.sky.userData,wd=W*dy;
      mx(U.uSunCol.value,1.22,1.06,.90,.85*W*mid);mx(U.uShade.value,.42,.52,.74,.75*wd);mx(U.uSkyCol.value,.50,.62,.82,.65*wd);mx(U.uHaze.value,.76,.80,.91,.62*W*mid);mx(s.uTop.value,.075,.25,.54,.7*W*mid);mx(s.uMid.value,.36,.57,.82,.75*W*mid);mx(s.uLow.value,1.0,.86,.80,.80*W*mid);mx(s.uCLit.value,1.08,.96,.88,.7*W*mid);mx(s.uCMid.value,.90,.86,.90,.6*W*mid);
      mx(U.uSunCol.value,1.27,1.02,.70,.75*Q*mid*(1-W));mx(U.uHaze.value,.70,.70,.74,.55*Q*mid*(1-W));mx(s.uLow.value,.95,.85,.72,.7*Q*mid*(1-W));mx(s.uMid.value,.28,.48,.70,.5*Q*mid*(1-W));mx(U.uHaze.value,.50,.74,.94,.35*F*mid);
      // while it snows the light goes soft and grey
      if(fl>.01){U.uSunCol.value.lerp(U.uSkyCol.value,.34*fl*dy);mx(U.uHaze.value,.74,.79,.87,.6*fl*dy);mx(s.uTop.value,.36,.46,.60,.55*fl*dy);mx(s.uMid.value,.60,.68,.79,.6*fl*dy);mx(s.uLow.value,.84,.85,.88,.5*fl*dy);}
      U.uNT.value.multiplyScalar(1+.22*W*(1-dy));}
    U.uHazeK.value=1+.45*Q*dy+1.6*fl;{const k=W;WC.d.setRGB(lerp(.012,.030,k),lerp(.165,.130,k),lerp(.35,.255,k));WC.s.setRGB(lerp(.12,.13,k),lerp(.50,.36,k),lerp(.52,.44,k));}
    const low=moon?1:1-.53*W-.22*Q;G.sun(Math.max(moon?0:6.5,(moon?N.el:lerp(a.el,i===SKY.length-2?a.el:b.el,f))*low),moon?N.az:lerp(a.az,i===SKY.length-2?a.az:b.az,f));
    U.uNight.value=sm(.72,.87,u);U.uStar.value=sm(.735,.88,u);U.uAur.value=sm(.81,.94,u);U.uWin.value=Math.max(sm(.67,.77,u),.62*W);S.sky={day:1-sm(.60,.75,u),night:sm(.74,.86,u),dusk:sm(.54,.63,u)*(1-sm(.73,.81,u)),dawn:1-sm(.04,.16,u),aurora:U.uAur.value};};
  // ---- camera ----
  const tgt=new THREE.Vector3(),pos=new THREE.Vector3();
  function camera(dt,L,i,k){
    const port=cam.aspect<1;const j=(i+S.dir*11+L.n*2)%L.n;const ahead=S.off<6?wrap(Math.atan2(L.TX[j]*S.dir,-L.TZ[j]*S.dir)-S.yaw):0;const wy=S.yaw+clamp(ahead,-.7,.7)*.30;S.camYaw+=wrap(wy-S.camYaw)*ex(2.8,dt);
    const it=S.mode==='title'?1:0;S.intro=lerp(S.intro,it,ex(1.3,dt));const e=S.intro,sp=S.spd=lerp(S.spd||0,clamp((S.v-3)/12,0,1),ex(1.8,dt));
    // dolly zoom: the lens widens as he speeds up while the camera closes in, so he keeps his size and the fjord stretches away
    const f0=port?60:46,f=lerp(f0+sp*(port?22:26),port?56:44,e);S.fov=lerp(S.fov,f,ex(2.6,dt));if(Math.abs(cam.fov-S.fov)>.01){cam.fov=S.fov;cam.updateProjectionMatrix();}
    const base=port?2.62:2.42,D=lerp(base/Math.tan(S.fov*Math.PI/360)*(1+.10*sp),port?4.7:5.6,e)+(S.dz||0)*.6;
    // slow drift plus a swing to the outside of each bend: near, middle and far slide past each other
    S.swing=lerp(S.swing||0,clamp(S.lean*1.15,-.5,.5)+Math.sin(S.t*.19)*.17+Math.sin(S.t*.083+1)*.10,ex(1.5,dt));const h=lerp(lerp(2.05,1.42,sp),2.45,e)+Math.sin(S.t*.11)*.16*(1-e);
    const face=lerp(S.camYaw,.015+.03*Math.sin(S.t*.22),e*(S.mode==='title'?1:0)+(S.mode==='title'?0:e*.0));const orb=face-S.swing*(1-e);S.camY=lerp(S.camY,S.y,ex(S.air?8.5:12,dt));
    const sx=Math.sin(orb),sz=-Math.cos(orb),rx=-sz,rz=sx;const side=lerp(port?-.18:-.62,port?-.30:-1.2,e);
    pos.set(S.x-sx*D+rx*side,0,S.z-sz*D+rz*side);const g=Math.max(land.h(pos.x,pos.z),land.h(S.x-sx*D*.5,S.z-sz*D*.5)-.3);S.camG=lerp(S.camG??g,g,ex(6,dt));pos.y=Math.max(S.camY+h,S.camG+.95);
    const hh=Math.sin(S.t*1.1)*.012+Math.sin(S.t*2.3)*.006,ss=S.shake*.03;pos.y+=hh*Math.min(1,S.v/4)+Math.sin(S.t*47)*ss;pos.x+=Math.sin(S.t*39+1)*ss*.7;
    cam.position.copy(pos);const slope=(land.h(S.x+sx*16,S.z+sz*16)-S.y)/16;S.cp=lerp(S.cp??0,clamp(slope,-.3,.25)*(slope>0?.12:.40),ex(2,dt));
    // look past him down the track, not at him, so the swing reads against the mountains
    const la=11,fx=Math.sin(lerp(orb,S.camYaw,.62*(1-e))),fz=-Math.cos(lerp(orb,S.camYaw,.62*(1-e)));tgt.set(S.x+fx*la+rx*side*.5,S.camY+lerp(port?1.36:1.22,1.50,e)+S.cp*la,S.z+fz*la+rz*side*.5);
    cam.up.set(0,1,0);cam.lookAt(tgt);cam.rotateZ(-S.lean*.30);}
  // ---- interface ----
  let toastT;const say=(a,b)=>{const t=$('toast');t.querySelector('b').textContent=a;t.querySelector('span').textContent=b;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),2600);};
  let hv=-1;G.marks=()=>{const k=Math.round(S.v*3.6);if(k!==hv){hv=k;$('kmh').textContent=k;}if(S.mode==='ride'){S.hint=(S.hint||0)+1/60;$('hint').classList.toggle('on',S.hint>(S.dist<30?.6:5)&&S.v<3);}};
  function start(){if(S.mode!=='title')return;S.mode='ride';S.hint=0;A.start();document.body.className='ride';}
  $('go').addEventListener('click',start);$('cr').addEventListener('click',()=>$('credits').showModal());$('credits').addEventListener('click',e=>{if(e.target===$('credits'))$('credits').close();});
  const bell=()=>{A.bell();village.startle(S.x,S.z);$('bell').classList.remove('ring');void $('bell').offsetWidth;$('bell').classList.add('ring');};$('bell').addEventListener('pointerdown',e=>{e.stopPropagation();bell();});
  const snd=$('snd');snd.addEventListener('click',()=>{A.start();const o=A.toggle();snd.setAttribute('aria-pressed',o);snd.classList.toggle('off',!o);});
  // time of day
  const tod=$('tod'),NAMES=[[.06,'Sunrise'],[.2,'Morning'],[.4,'Midday'],[.54,'Afternoon'],[.68,'Golden evening'],[.8,'Dusk'],[2,'Night']];let held=false,dv=-1;
  tod.addEventListener('input',()=>{held=true;S.userT=tod.value/1000;tod.setAttribute('aria-valuetext',NAMES.find(n=>S.userT<n[0])[1]);});for(const e of['change','pointerup','pointercancel'])tod.addEventListener(e,()=>{held=false;tod.blur();});
  G.dial=u=>{const v=Math.round(u*1000);if(v===dv)return;dv=v;if(!held&&S.userT===undefined)tod.value=v;$('dial').style.setProperty('--n',sm(.66,.84,u).toFixed(3));};
  // time of year
  const yr=$('yr');let heldY=false,yv=-1;yr.addEventListener('input',()=>{heldY=true;S.userY=yr.value/1000;yr.setAttribute('aria-valuetext',seasonName(S.userY));});for(const e of['change','pointerup','pointercancel'])yr.addEventListener(e,()=>{heldY=false;yr.blur();});
  document.addEventListener('visibilitychange',()=>A.pause(document.hidden));
  // any finger down is a stroke; a finger that slides also steers, so you can steer with one thumb and pedal with the other
  const cv=G.r.domElement,F=new Map();cv.addEventListener('pointerdown',e=>{if(S.mode==='title')return;F.set(e.pointerId,{x:e.clientX,y:e.clientY,s:false});G.tap();try{cv.setPointerCapture(e.pointerId);}catch(_){}});
  cv.addEventListener('pointermove',e=>{const f=F.get(e.pointerId);if(!f)return;const r=Math.min(innerWidth,460)*.24,dx=e.clientX-f.x,dy=e.clientY-f.y;if(!f.s&&Math.hypot(dx,dy)>12){f.s=true;}if(f.s){S.tx=clamp(dx/r,-1,1);S.ty=clamp(dy/(r*1.1),-1,1);if(Math.abs(dx)>r)f.x=e.clientX-Math.sign(dx)*r;}});
  const up=e=>{const f=F.get(e.pointerId);F.delete(e.pointerId);if(f&&f.s)S.tx=S.ty=0;};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('contextmenu',e=>e.preventDefault());
  const K={};addEventListener('keydown',e=>{if(e.repeat||e.target===tod||e.target===yr||$('credits').open)return;K[e.code]=1;if(['Space','ArrowUp','KeyW'].includes(e.code)){e.preventDefault();if(S.mode==='title')start();else G.tap();}if(e.code==='KeyB')bell();if(e.code==='Enter'&&S.mode==='title')start();});addEventListener('keyup',e=>{K[e.code]=0;});addEventListener('blur',()=>{for(const k in K)K[k]=0;F.clear();S.tx=S.ty=0;});
  const input=dt=>{let x=S.tx||0,y=S.ty||0;const kx=(K.ArrowRight||K.KeyD?1:0)-(K.ArrowLeft||K.KeyA?1:0);if(kx)x=kx;if(K.ArrowDown||K.KeyS)y=1;const dz=v=>Math.sign(v)*Math.max(0,Math.abs(v)-.12)/.88;S.ix=lerp(S.ix,dz(x),ex(kx?6:14,dt));S.iy=y>0?y:0;};
  G.step=dt=>{if(!G.auto)input(dt);step(dt);G.marks();};G.start=start;G.say=say;
  place(1,24);for(let i=0;i<40;i++)step(.05);S.t=0;
}
