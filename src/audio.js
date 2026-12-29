// Birds, sheep, bells, insects, water and the handlebar bell are recordings from assets/sounds (credits in CREDITS.md there); the bike itself and the piano are synthesised.
// Everything is laid out in the world: falls, shore, trees, sheep and birds have places, and you hear them from the saddle.
// There is no wind: no breeze, no rushing air, no leaf hiss. Speed only drives the tyres on gravel and the freewheel.
const SR=44100,PI2=Math.PI*2,R=Math.random,rr=(a,b)=>a+(b-a)*R(),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
// ---------- raw material, baked once ----------
const B={};
const seam=(d,k)=>{const n=d.length-k,o=d.slice(0,n);for(let i=0;i<k;i++){const t=i/k;o[i]=d[i]*Math.sqrt(t)+d[n+i]*Math.sqrt(1-t);}return o;};
const brown=s=>{const n=(s+.5)*SR|0,d=new Float32Array(n);let l=0;for(let i=0;i<n;i++){l=l*.997+(R()*2-1)*.05;d[i]=l;}return seam(d,SR*.5|0);};
const bake=[
 ['brL',()=>brown(5.3)],
 // tyres: a soft, low roll with a few dull grains in it, never sharp cracks
 ['gravel',()=>{const L=4.3,n=(L+.5)*SR|0,d=new Float32Array(n);let l=0;for(let i=0;i<n;i++){l+=((R()*2-1)-l)*.22;d[i]=l*.03;}for(let q=0;q<L*90;q++){const i0=R()*n|0,f=rr(350,1300),a=Math.pow(R(),2)*.14+.03,m=rr(.002,.009)*SR|0;let y1=0,y2=0;const w=PI2*f/SR,r=.965,b1=2*r*Math.cos(w),b2=-r*r;for(let i=0;i<m*3&&i0+i<n;i++){const x=(R()*2-1)*Math.exp(-i/m*3);const y=x*.25+b1*y1+b2*y2;y2=y1;y1=y;d[i0+i]+=y*a*.5;}}return seam(d,SR*.5|0);}],
 ['swish',()=>{const L=3.7,n=(L+.5)*SR|0,d=new Float32Array(n);for(let q=0;q<L*46;q++){const i0=R()*n|0,m=rr(.03,.12)*SR|0,a=rr(.1,.5),k=rr(.25,.6);let l=0;for(let i=0;i<m&&i0+i<n;i++){const x=R()*2-1;l+=(x-l)*k;d[i0+i]+=(x-l)*a*Math.sin(Math.PI*i/m)*.5;}}return seam(d,SR*.5|0);}],
 ['tick',()=>{const n=.03*SR|0,d=new Float32Array(n);for(let i=0;i<n;i++){const t=i/SR;d[i]=(Math.sin(PI2*3150*t)*.5+Math.sin(PI2*4870*t)*.35+(R()*2-1)*.5)*Math.exp(-t*420)*Math.min(1,i/8);}return d;}]
];
let bk=0;export function bakeSome(ms=6){const t=performance.now();while(bk<bake.length&&performance.now()-t<ms){const [k,f]=bake[bk++];B[k]=f();}return bk>=bake.length;}
// ---------- recordings: how many takes there are of each ----------
const TAKES={redwing:4,chaffinch:4,greattit:4,blackbird:6,robin:5,lark:2,gull:3,oyster:2,sheepbell:3,baa:3};
const LOOPS=['lap','falls','cricketA','cricketB'];
// who sings when: [bird, how often]. and how: [level, shortest pause, longest pause between phrases]
const DAY=[['redwing',2.4],['chaffinch',3],['greattit',2.4],['robin',1],['blackbird',1],['lark',.8]],DUSK=[['blackbird',4],['robin',2.4],['redwing',2],['greattit',.6]];
const SINGS={redwing:[.42,4,9],chaffinch:[.36,4,9],greattit:[.34,3,7],blackbird:[.44,2.5,6],robin:[.36,3,6],lark:[.2,.5,2]};
const FILES=[...Object.entries(TAKES).flatMap(([k,n])=>Array.from({length:n},(_,i)=>k+i)),...LOOPS,'bikebell','bee'],raw={};
let fetching;export const fetchSounds=()=>fetching||(fetching=Promise.all(FILES.map(k=>fetch(`assets/sounds/${k}.mp3`).then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>{raw[k]=b;}).catch(()=>{}))));
// smooth wandering value 0..1
const wander=(seed)=>{const h=i=>{const s=Math.sin(i*127.1+seed*311.7)*43758.5453;return s-Math.floor(s);};return t=>{const i=Math.floor(t),u=t-i,k=u*u*(3-2*u);return h(i)*(1-k)+h(i+1)*k;};};
export function buildAudio(world){
  let c,mst,dry,rev,on=true,V={},live=[],choir=[],bufs={},next=0,step=0,mus,time=0,tkNext=0,tm={bird:1.5,gull:5,bell:2,baa:14,bee:9},env={trees:0},envT=0;
  const w1=wander(1),w2=wander(2),w3=wander(3),w4=wander(4),w5=wander(5),w6=wander(6);
  const buf=k=>{if(bufs[k]||!B[k])return bufs[k];const b=c.createBuffer(1,B[k].length,SR);b.getChannelData(0).set(B[k]);return bufs[k]=b;};
  const loop=(k,F,pan=0,out=dry)=>{const s=c.createBufferSource();s.buffer=buf(k);s.loop=true;let n=s;const f=F.map(([t,fr,q=.7,g=0])=>{const x=c.createBiquadFilter();x.type=t;x.frequency.value=fr;x.Q.value=q;x.gain.value=g;n.connect(x);n=x;return x;});const g=c.createGain();g.gain.value=0;n.connect(g);const p=c.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(out);s.start(c.currentTime,R()*3);return {s,f,g,p};};
  const take=k=>k+(R()*TAKES[k]|0);
  // recordings arrive after the page does, so each one joins in once it is decoded. mp3 pads both ends of a file, so loops are cut back and cross-faded into themselves
  const decode=async()=>{await fetchSounds();await Promise.all(Object.keys(raw).map(k=>new Promise(res=>c.decodeAudioData(raw[k].slice(0),b=>{if(LOOPS.includes(k)){const e=.08*b.sampleRate|0,d=seam(b.getChannelData(0).slice(e,b.length-e),b.sampleRate*.6|0);b=c.createBuffer(1,d.length,b.sampleRate);b.getChannelData(0).set(d);}bufs[k]=b;res();},()=>res()))));wire();};
  const G=(v,x,tc=.25)=>v&&v.g.gain.setTargetAtTime(x,c.currentTime,tc),Fq=(v,i,x,tc=.25)=>v.f[i].frequency.setTargetAtTime(x,c.currentTime,tc);
  // where a spot in the world sits around the rider's head
  const hear=(x,z,s)=>{const dx=x-s.x,dz=z-s.z,d=Math.hypot(dx,dz)||1,rx=Math.cos(s.yaw),rz=Math.sin(s.yaw);return {d,pan:clamp((dx*rx+dz*rz)/d*Math.min(1,d/8),-1,1)*.85};};
  // a one-off sound that keeps its place while you ride past
  const spot=(k,x,z,vol,ref,s,o={})=>{if(live.length>13||!buf(k))return;const n=c.createBufferSource();n.buffer=buf(k);n.playbackRate.value=o.rate||1;const lp=c.createBiquadFilter();lp.type='lowpass';lp.Q.value=.3;const g=c.createGain(),p=c.createStereoPanner(),w=c.createGain();n.connect(lp).connect(g).connect(p).connect(dry);p.connect(w).connect(rev);const L={x,z,vol,ref,near:o.near||0,lp,g,p,w,end:c.currentTime+n.buffer.duration/(o.rate||1)+.1+(o.at||0)};place(L,s,0);n.start(c.currentTime+(o.at||0));live.push(L);};
  const place=(L,s,tc)=>{const h=hear(L.x,L.z,s),t=c.currentTime,air=L.near?75:170;h.d=Math.max(h.d,L.near);const g=L.vol*L.ref/(L.ref+h.d),set=(p,v)=>tc?p.setTargetAtTime(v,t,tc):p.setValueAtTime(v,t);set(L.g.gain,g);set(L.p.pan,h.pan);set(L.lp.frequency,clamp(15000*Math.exp(-h.d/air),1400,14000));set(L.w.gain,clamp(.12+h.d/190,.12,.9));};
  const note=(f,t,v,dur=3.2)=>{for(const [m,a,d] of[[1,1,1],[2.001,.26,.5],[3.003,.07,.25]]){const o=c.createOscillator(),g=c.createGain();o.frequency.value=f*m;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v*a,t+.016);g.gain.exponentialRampToValueAtTime(.0001,t+dur*d);o.connect(g);g.connect(mus);o.start(t);o.stop(t+dur*d+.05);}};
  const hz=n=>440*Math.pow(2,(n-69)/12),CH=[[50,57,62,66],[47,54,62,66],[43,50,59,62],[45,52,61,64],[50,57,62,69],[42,49,57,64],[43,50,59,66],[45,52,57,64],/* second verse, played a little lighter */[47,54,59,66],[43,50,62,67],[50,57,66,69],[45,52,61,69],[47,54,62,66],[43,50,59,62],[40,47,55,64],[45,52,61,64]],SC=[74,76,78,81,83,86,88,90];
  const hit=(k,v,t,rate=1,f=0)=>{const n=c.createBufferSource(),g=c.createGain();n.buffer=buf(k);n.playbackRate.value=rate;g.gain.value=v;if(f){const x=c.createBiquadFilter();x.type='lowpass';x.frequency.value=f;n.connect(x).connect(g);}else n.connect(g);g.connect(dry);n.start(t);};
  const wire=()=>{const L=(k,...a)=>bufs[k]?loop(k,...a):null;
    V.lapL=L('lap',[['lowpass',6000,.4]]);V.lapR=L('lap',[['lowpass',6000,.4]]);if(V.lapR)V.lapR.s.playbackRate.value=.91;
    V.falls=world.falls.map(f=>({f,w:L('falls',[['highpass',90,.5],['lowpass',2500,.4]])}));
    V.crick=L('cricketA',[['highpass',1500,.5]],-.6);V.crick2=L('cricketB',[['highpass',1500,.5]],.7);};
  const A={get ctx(){return c;},V,
    start(ctx){if(c){if(c.state==="suspended"&&!c.startRendering)c.resume();return;}try{c=ctx||new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}while(!bakeSome(1e4));
      mst=c.createGain();mst.gain.value=on?.9:0;const cp=c.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=3;cp.attack.value=.02;cp.release.value=.3;{const h=c.createBiquadFilter();h.type='highpass';h.frequency.value=62;h.Q.value=.6;const h2=c.createBiquadFilter();h2.type='highpass';h2.frequency.value=48;mst.connect(h).connect(h2).connect(cp).connect(c.destination);}dry=c.createGain();dry.connect(mst);
      // open valley: a sparse, dark tail, not a hall
      rev=c.createConvolver();const L=3.4,ib=c.createBuffer(2,c.sampleRate*L,c.sampleRate);for(let k=0;k<2;k++){const d=ib.getChannelData(k);let l=0;for(let i=0;i<d.length;i++){const u=i/d.length;l+=((R()*2-1)-l)*(.55-.42*u);d[i]=l*Math.pow(1-u,3.2)*(R()<.12+.88*Math.min(1,u*5)?1:0)*.55;}}rev.buffer=ib;const rg=c.createGain();rg.gain.value=.55;rev.connect(rg).connect(mst);
      mus=c.createGain();mus.gain.value=.62;mus.connect(mst);const ms=c.createGain();ms.gain.value=.5;mus.connect(ms).connect(rev);
      V.tyre=loop('gravel',[['lowpass',5200,.4]]);V.hum=loop('brL',[['bandpass',105,1.2]]);V.grass=loop('swish',[['highpass',900,.4]]);
      A.ready=decode();
      next=c.currentTime+1.5;tkNext=c.currentTime;},
    toggle(){on=!on;if(mst)mst.gain.setTargetAtTime(on?.9:0,c.currentTime,.08);return on;},get on(){return on;},
    pause(p){if(c&&c.suspend&&c.state!=='closed')p?c.suspend():c.resume();},
    bell(){if(!c||!on||!bufs.bikebell)return;const n=c.createBufferSource(),g=c.createGain();n.buffer=bufs.bikebell;g.gain.value=.30;n.connect(g);g.connect(dry);g.connect(rev);n.start();},
    // the chain taking up each push of the pedal
    stroke(v,p=3){if(!c||!on)return;hit('swish',.012*Math.min(1,.3+p*.1),c.currentTime,.55+.05*R(),1500);},
    lamp(o){if(!c||!on)return;const t=c.currentTime;hit('tick',.35,t,.5,2600);hit('tick',.2,t+.035,.72,3000);},
    land(k){if(!c||!on)return;const t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(105,t);o.frequency.exponentialRampToValueAtTime(42,t+.16);g.gain.setValueAtTime(Math.min(.3,.08+k*.07),t);g.gain.exponentialRampToValueAtTime(.0001,t+.24);o.connect(g).connect(dry);o.start(t);o.stop(t+.26);},
    tick(dt,s){if(!c||!on)return;const t=c.currentTime,v=s.speed,D=s.day,N=s.night,K=s.dusk;time+=dt;
      // birds are at their loudest in spring, thin out in autumn, and only a great tit or two is left in the snow. crickets and bees need warmth
      const Y=s.season||{},wi=Y.winter||0,cool=Math.max(wi,Y.gold||0,(Y.green||0)*.8),song=(1+.5*(Y.green||0))*(1-.6*(Y.gold||0))*(1-.82*wi);
      // what is around here
      envT-=dt;if(envT<0){envT=.4;env=world.around(s.x,s.z);env.pan=env.wd>0?hear(env.wx,env.wz,s).pan:0;}
      const gr=s.air?0:sm(.2,5,v);G(V.tyre,gr*(s.gravel?.075:.03)*(1-.55*(s.season?.snow||0))*(.8+.4*w6(time*2.3)),.10);V.tyre.s.playbackRate.setTargetAtTime(.62+v*.042,t,.2);Fq(V.tyre,0,(900+v*70)*(1-.45*(s.season?.snow||0)),.2);G(V.hum,s.air?0:.025*sm(1,12,v),.2);G(V.grass,s.air||s.gravel?0:.14*sm(.3,7,v)*(1-.7*(s.season?.snow||0)),.12);V.grass.s.playbackRate.setTargetAtTime(.7+v*.04,t,.2);
      // freewheel pawls, spaced by how fast the wheel turns
      if(tkNext<t)tkNext=t;if(s.coast&&v>.5&&!s.air){const gap=1/(v/2.15*17);while(tkNext<t+.11){hit('tick',.030*rr(.7,1.1)*(1-.35*sm(4,14,v)),tkNext,rr(.96,1.05));tkNext+=gap*rr(.985,1.015);}}
      // ---- water: the falls are heard near their own shore, riding or resting; from far off a steady roar just reads as wind
      for(const {f,w} of V.falls||[]){if(!w)continue;const h=hear(f[2],f[1],s),g=(1-.6*(Y.snow||0))*Math.sqrt(f[5]/150)*45/(h.d+60)*Math.exp(-Math.max(0,h.d-350)/180);G(w,.7*g*(.9+.2*w3(time*.6+f[0])),.4);Fq(w,1,clamp(5200*Math.exp(-h.d/520),620,4500),.5);w.p.pan.setTargetAtTime(h.pan*.7,t,.25);}
      const sh=Math.exp(-Math.max(0,env.wd)/24);if(V.lapL){const f=500+900*sh;G(V.lapL,.10*sh*(1-.6*(Y.snow||0)),.4);G(V.lapR,.07*sh*(1-.6*(Y.snow||0)),.4);Fq(V.lapL,0,f,.4);Fq(V.lapR,0,f*.8,.4);V.lapL.p.pan.setTargetAtTime(clamp(env.pan-.12,-1,1),t,.3);V.lapR.p.pan.setTargetAtTime(clamp(env.pan+.12,-1,1),t,.3);}
      // ---- small life
      const quiet=(1-.35*clamp(v/14,0,1))*(1-sm(.1,.7,cool));G(V.crick,.055*N*(1-.6*sh)*quiet,.6);G(V.crick2,.040*N*(1-.6*sh)*quiet,.6);
      for(let i=live.length-1;i>=0;i--){const L=live[i];if(L.end<t){live.splice(i,1);continue;}place(L,s,.08);}
      const pickSpot=(near,far)=>{for(let q=0;q<14;q++){const T=world.trees[R()*world.trees.length|0],dx=T[0]-s.x,dz=T[1]-s.z,d=Math.hypot(dx,dz);if(d>near&&d<far&&(dx*Math.sin(s.yaw)-dz*Math.cos(s.yaw))>-d*.5)return T;}const b=s.yaw+rr(-1.4,1.4),d=rr(near,far);return [s.x+Math.sin(b)*d,s.z-Math.cos(b)*d];};
      // birdsong: a bird picks a tree and sings from it, phrase, pause, phrase, while others answer from further off. busiest at first light, blackbirds and robins take the evening, silent at night
      const busy=(D*(1+.8*s.dawn)+K*.7)*song;tm.bird-=dt*busy;
      if(tm.bird<0&&choir.length<1+Math.round(1.6*busy)){tm.bird=rr(1.5,5);const Q=wi>.6?[['greattit',1]]:K>.4||s.dawn>.6?DUSK:DAY;let q=R()*Q.reduce((m,x)=>m+x[1],0),k=Q[0][0];for(const [n,w] of Q){if((q-=w)<0){k=n;break;}}
        if(!choir.some(o=>o.k===k)){const T=k==='lark'?[s.x+rr(-90,90),s.z+rr(-90,90)]:pickSpot(35,115);choir.push({k,x:T[0],z:T[1],n:2+R()*4|0,at:0,rate:rr(.985,1.015),last:-1});}}
      for(let i=choir.length-1;i>=0;i--){const o=choir[i];o.at-=dt;if(o.at>0)continue;if(!o.n--||busy<.05||Math.hypot(o.x-s.x,o.z-s.z)>160){choir.splice(i,1);continue;}
        const [vol,lo,hi]=SINGS[o.k];let j=R()*TAKES[o.k]|0;if(j===o.last)j=(j+1)%TAKES[o.k];o.last=j;const f=buf(o.k+j);spot(o.k+j,o.x,o.z,vol,26,s,{rate:o.rate,near:40});o.at=(f?f.duration:2)+rr(lo,hi);}
      tm.gull-=dt*(D+.6*K);if(tm.gull<0){tm.gull=rr(12,30);const o=[[60,20],[205,-60],[-140,-20],[-30,-90],[-10,110]][R()*5|0];spot(take(R()<.7?'gull':'oyster'),o[0]+rr(-50,50),o[1]+rr(-40,40),.22,60,s,{rate:rr(.98,1.02),near:50});}
      tm.bell-=dt;if(tm.bell<0){tm.bell=rr(1.5,5)*(1+2*N);const p=world.sheep[R()*world.sheep.length|0];if(p&&Math.hypot(p[0]-s.x,p[1]-s.z)<150){spot('sheepbell'+(p[2]%TAKES.sheepbell),p[0],p[1],.13*rr(.6,1),17,s,{rate:rr(.97,1.03)});}}
      tm.baa-=dt*(D+K);if(tm.baa<0){tm.baa=rr(14,34);const p=world.sheep[R()*world.sheep.length|0];if(p&&Math.hypot(p[0]-s.x,p[1]-s.z)<120)spot(take('baa'),p[0],p[1],.19,22,s,{rate:rr(.92,1.08)});}
      // a bumblebee now and then, crossing from one side to the other
      tm.bee-=dt*D*(v<9?1:.3)*(1-sm(.1,.6,Math.max(wi,Y.gold||0)));if(tm.bee<0){tm.bee=rr(18,40);if(bufs.bee){const n=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner(),l=bufs.bee.duration,d=R()<.5?-1:1;n.buffer=bufs.bee;g.gain.value=.06;p.pan.setValueAtTime(-.9*d,t);p.pan.linearRampToValueAtTime(.9*d,t+l);n.connect(g).connect(p).connect(dry);n.start(t);}}
      // a sparse piano far back in the mix, sparser still at night. it never rests: two verses follow each other for as long as the ride lasts
      if(next<t)next=t+.05;while(next<t+1.2){const bar=(step>>3)%16,q=step&7,ch=CH[bar],b=.40+.08*N,k=bar<8?1:.82;if(q===0)note(hz(ch[0]),next,.075*k,4.6);if(q===2&&N<.5)note(hz(ch[1]),next,.034*k,3);if(q===4)note(hz(ch[2]),next,.038*k,3.2);if(q===6&&N<.5)note(hz(ch[3]),next,.030*k,3);if(bar%8>1&&R()<.13)note(hz(SC[R()*8|0]),next+R()*.02,.034+.016*R(),3);next+=b;step++;}}};
  return A;}
