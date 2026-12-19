// Compare every muscle-belly pose against the same world-space 150° lines.
// Only the narrowly marked insertion connector gets a separate allowance.
const at=(axis,y)=>{
 const a=Math.min(axis.n-1,Math.max(0,(y-axis.start)/axis.pitch)),i=Math.min(axis.n-2,Math.floor(a)),t=a-i;
 const data=axis.cross;
 return [(data[2*i]+t*(data[2*i+2]-data[2*i]))*1e-5,(data[2*i+1]+t*(data[2*i+3]-data[2*i+1]))*1e-5];
};
const monotone=(u,v)=>u*v>0?2*u*v/(u+v):0;
export function boundsForFrame(guide,j,t){
 const f=guide.mouth,h=3*t*t-2*t*t*t,g0=t*t*t-2*t*t+t,g1=t*t*t-t*t;
 const mouth=f[j].map((p,k)=>{
  const q=f[j+1][k],d=q-p,m=j>0?monotone(p-f[j-1][k],d):d,n=j<f.length-2?monotone(d,f[j+2][k]-q):d;
  return p+h*d+g0*m+g1*n;
 });
 return {guide,mouth};
}
export function boundsAtHeight(s,y,bridge=0){
 const [x,z]=at(s.guide,y);
 return [x-s.mouth[0]*bridge,z-s.mouth[1]*bridge];
}
