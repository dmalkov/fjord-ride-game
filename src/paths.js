// The two riding loops. They share the first descent, then split at the shore. x = east, z = south (metres).
const shared=[[0,330],[2,300],[12,262],[2,222],[-22,186],[-26,150],[-12,118],[-24,88]];
const west=[[-58,62],[-108,54],[-160,36],[-208,8],[-256,2],[-294,28],[-302,76],[-276,124],[-230,162],[-196,212],[-156,268],[-104,322],[-52,356],[-14,358]];
const east=[[6,68],[50,60],[98,50],[142,28],[186,6],[234,6],[270,34],[284,80],[264,130],[224,170],[190,212],[166,258],[124,308],[72,350],[24,364]];
function closed(P,step){ // centripetal-ish Catmull-Rom, resampled to even spacing
  const n=P.length,raw=[];
  for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],d=P[(i+2)%n];
    for(let k=0;k<40;k++){const t=k/40,t2=t*t,t3=t2*t;
      raw.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3)));}}
  raw.push(raw[0]);let L=0;const cum=[0];for(let i=1;i<raw.length;i++){L+=Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]);cum.push(L);}
  const m=Math.round(L/step),X=new Float32Array(m),Z=new Float32Array(m);let j=0;
  for(let i=0;i<m;i++){const s=i*L/m;while(cum[j+1]<s)j++;const f=(s-cum[j])/(cum[j+1]-cum[j]);X[i]=raw[j][0]+(raw[j+1][0]-raw[j][0])*f;Z[i]=raw[j][1]+(raw[j+1][1]-raw[j][1])*f;}
  return {n:m,step:L/m,len:L,X,Z};
}
export const loops=[closed([...shared,...west],1),closed([...shared,...east],1)];
for(const L of loops){L.TX=new Float32Array(L.n);L.TZ=new Float32Array(L.n);for(let i=0;i<L.n;i++){const a=(i+L.n-1)%L.n,b=(i+1)%L.n;let x=L.X[b]-L.X[a],z=L.Z[b]-L.Z[a];const l=Math.hypot(x,z);L.TX[i]=x/l;L.TZ[i]=z/l;}}
