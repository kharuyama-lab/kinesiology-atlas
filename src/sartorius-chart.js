import {Vector3} from 'three';

const N=24;
const clip=(t,a=0,b=1)=>Math.max(a,Math.min(b,t));
export function ribbonWeight(t){
 t=clip(t);const e=.17;
 return t<e?t*t/(2*e*(1-e)):t>1-e?1-(1-t)**2/(2*e*(1-e)):(t-e/2)/(1-e);
}
const segment=(a,t,out)=>{
 const x=clip(t)*N,j=Math.min(N-1,Math.floor(x));
 return out.copy(a[j]).lerp(a[j+1],x-j);
};
export function captureSartoriusChart(parts,ribbon){
 const pts=parts.flatMap(p=>p.points),r=ribbon.origin,w=ribbon.span;
 const rest=Array.from({length:N+1},(_,i)=>{
  const y=r-i/N*w,v=new Vector3();let total=0;
  for(const p of pts){const a=Math.max(0,1-Math.abs(y-p.y)/.015);if(a){v.addScaledVector(p,a);total+=a;}}
  if(total)v.divideScalar(total);
  v.y=y;return v;
 });
 for(let iter=0;iter<2;iter++){
  const old=rest.map(p=>p.clone());
  for(let i=1;i<N;i++)rest[i].lerp(old[i-1].lerp(old[i+1],.5),.36);
 }
 return {rest,pose:[],raw:[],arc:[]};
}
export function fitSartoriusChart(entry,transform){
 const d=entry.femoralRibbon.chart;
 if(!d)return;
 const {rest,pose,raw,arc}=d;
 for(let i=0;i<=N;i++){
  pose[i]=transform(rest[i],ribbonWeight(i/N),pose[i]||new Vector3());
  (raw[i]??=new Vector3()).copy(pose[i]);
 }
 const first=pose[0],last=pose[N],chord=last.clone().sub(first),span=chord.length();
 if(span<1e-6)return;
 chord.divideScalar(span);
 // Isotonic projection on the attachment chord guards against a local
 // reversal when the hip bends over the proximal thigh. Preserve transverse
 // curvature and both ends, then space material stations by current arc.
 const minimum=span/N*.24,max=span-minimum*N,blocks=[];
 for(let i=1;i<N;i++){
  const s=pose[i].clone().sub(first).dot(chord),x=clip(s-i*minimum,0,max);
  blocks.push({start:i,end:i,total:x,count:1});
  while(blocks.length>1&&blocks.at(-2).total/blocks.at(-2).count>blocks.at(-1).total/blocks.at(-1).count){
   const b=blocks.pop(),a=blocks.at(-1);a.end=b.end;a.total+=b.total;a.count+=b.count;
  }
 }
 for(const b of blocks)for(let i=b.start;i<=b.end;i++){
  const s=pose[i].clone().sub(first).dot(chord);
  pose[i].addScaledVector(chord,i*minimum+b.total/b.count-s);
 }
 arc[0]=0;for(let i=1;i<=N;i++)arc[i]=arc[i-1]+pose[i].distanceTo(pose[i-1]);
}
export function shiftSartoriusChart(chart,t,out,a,b,strength){
 if(t<=0||t>=1||!chart.arc[N])return out;
 const distance=chart.arc[N]*t;
 let lo=0,hi=N;while(hi-lo>1){const mid=(hi+lo)>>1;if(chart.arc[mid]<distance)lo=mid;else hi=mid;}
 const beat=(lo+clip((distance-chart.arc[lo])/Math.max(1e-8,chart.arc[hi]-chart.arc[lo])))/N;
 // Keep the adjacent fixed and bone-following regions tangent to this bridge.
 const s=x=>{x=clip(x);return x*x*(3-2*x);};
 const blend=strength*s(t/.13)*s((1-t)/.13);
 segment(chart.pose,beat,a).sub(segment(chart.raw,t,b));
 return out.addScaledVector(a,blend);
}
