import {Quaternion,Vector3} from 'three';
import {ribbonWeight} from './sartorius-chart.js';

const N=88;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=x=>{const t=clamp(x);return t*t*(3-2*t);};
const arc=pts=>{const out=[0];for(let i=1;i<=N;i++)out.push(out[i-1]+pts[i].distanceTo(pts[i-1]));return out;};
const at=(points,t,out)=>{const v=clamp(t)*N,i=Math.min(N-1,Math.floor(v));return out.copy(points[i]).lerp(points[i+1],v-i);};
const scalar=(points,t)=>{const v=clamp(t)*N,i=Math.min(N-1,Math.floor(v));return points[i]+(points[i+1]-points[i])*(v-i);};
const param=(a,s)=>{
 let lo=0,hi=N;while(hi-lo>1){const m=(lo+hi)>>1;if(a[m]>s)hi=m;else lo=m;}
 return (lo+clamp((s-a[lo])/Math.max(1e-8,a[hi]-a[lo])))/N;
};
const axial=(points,t,out,b)=>at(points,t+.007,out).sub(at(points,t-.007,b)).normalize();
function sectionAt(parts,y){
 const c=new Vector3();let n=0;
 for(const part of parts){
  const index=part.base.index;
  for(let i=0;i<index.count-2;i+=3){
   const ids=[index.getX(i),index.getX(i+1),index.getX(i+2)],ends=[];
   for(let j=0;j<3;j++){
    const a=part.points[ids[j]],b=part.points[ids[(j+1)%3]];
    if((a.y<y)!==(b.y<y))ends.push(a.clone().lerp(b,(y-a.y)/(b.y-a.y)));
   }
   if(ends.length===2){const d=ends[0].distanceTo(ends[1]);c.addScaledVector(ends[0],d*.5).addScaledVector(ends[1],d*.5);n+=d;}
  }
 }
 if(n>1e-8)c.divideScalar(n);
 c.y=y;return c;
}
export function captureSartoriusAbduction(entry){
 const body=entry.parts.filter(p=>!p.tendon),belly=body.flatMap(p=>p.points);
 const tip=entry.parts.flatMap(p=>p.points.filter((_,i)=>p.pins[i]?.w>.9999&&p.pins[i].frame===entry.frameTo));
 if(!belly.length||!tip.length)return null;
 const upper=entry.femoralRibbon.origin,lower=Math.max(...tip.map(p=>p.y));
 const span=upper-lower;if(span<.1)return null;
 const t=y=>(upper-y)/span;
 const start=t(Math.max(...belly.map(p=>p.y))),end=t(Math.min(...belly.map(p=>p.y)));
 const rest=Array.from({length:N+1},(_,i)=>sectionAt(entry.parts,upper-span*i/N));
 for(let pass=0;pass<3;pass++){
  const old=rest.map(p=>p.clone());
  for(let j=1;j<N;j++)rest[j].lerp(old[j-1].lerp(old[j+1],.5),.42);
 }
 const r=arc(rest),px=scalar(r,start),dx=r[N]-scalar(r,end);
 if(!(px>0&&dx>0&&px+dx<r[N]))return null;
 return {upper,lower,span,start,end,px,dx,rest,r,pose:[],a:[],q:new Quaternion(),carry:new Quaternion(),scratch:Array.from({length:7},()=>new Vector3()),active:false};
}
export function fitSartoriusAbduction(entry,transform){
 const {femoralRibbon:b}=entry,d=b.abduction;
 if(!d)return;
 // The atlas exposes one Hip motion at a time. Do not replace the tested
 // flexion/rotation/adduction mappings, or the exact neutral GLB.
 const joint=b.frame.q,phase=Math.max(0,-joint.z);
 d.strength=ease(phase/.035)*(1-ease(Math.hypot(joint.x,joint.y)/.16));
 d.active=d.strength>1e-8;
 if(!d.active)return;
 const {rest,pose,upper,span}=d;
 for(let i=0;i<=N;i++)pose[i]=transform(rest[i],ribbonWeight(span*i/(N*b.span)),pose[i]||new Vector3());
 const bridge=clamp((upper-.429)/span),base=rest[N],end=pose[N];
 const ra=base.clone().sub(rest[0]),pa=end.clone().sub(pose[0]);
 ra.z=0;pa.z=0;
 d.q.setFromUnitVectors(ra.normalize(),pa.normalize());
 const start=pose[0].clone(),m=new Vector3(),wanted=new Vector3();
 for(let i=1;i<N&&i/N<bridge;i++){
  const f=i/N;
  m.copy(rest[i]).sub(rest[0]).addScaledVector(base.clone().sub(rest[0]),-f).applyQuaternion(d.q);
  wanted.copy(start).lerp(end,f).add(m);
  wanted.z=pose[i].z;
  const retain=ease(f/.09)*ease((bridge-f)/.135);
  pose[i].lerp(wanted,retain);
 }
 d.a=arc(pose);
 // Treat the neighbouring source material primitives as a single skin,
 // but allocate longitudinal excursion to the belly, not the tendons.
 d.l=d.a[N];d.bodyRest=d.r[N]-d.px-d.dx;d.body=Math.max(.07,d.l-d.px-d.dx);
}
export function moveSartoriusAbduction(entry,point,out,transport){
 const d=entry.femoralRibbon.abduction;
 if(!d?.active||point.y>=d.upper||point.y<=d.lower)return false;
 const t=(d.upper-point.y)/d.span,s=scalar(d.r,t);
 const length=s<d.px?s:s>d.r[N]-d.dx?d.l-(d.r[N]-s):d.px+d.body*(s-d.px)/d.bodyRest;
 const p=param(d.a,length),[C,P,a,b,c,z0,z1]=d.scratch;
 at(d.rest,t,C);at(d.pose,p,P);
 axial(d.rest,t,a,z0);axial(d.pose,p,b,z1);
 d.carry.copy(entry.frameFrom.q).slerp(entry.femoralRibbon.frame.q,ribbonWeight((d.upper-point.y)/entry.femoralRibbon.span));
 d.q.setFromUnitVectors(c.copy(a).applyQuaternion(d.carry),b).multiply(d.carry);
 c.copy(point).sub(C);
 // Thickness changes across the same material stations on both materials,
 // with the tendon sections and the attachment collars held at 1×.
 const inBelly=ease((s-d.px)/.041)*ease((d.r[N]-d.dx-s)/.041);
 const bulk=(Math.sqrt(clamp(d.bodyRest/d.body,.82,1.52))-1)*inBelly;
 const along=a.dot(c);
 c.multiplyScalar(1+bulk).addScaledVector(a,-along*bulk);
 out.copy(c.applyQuaternion(d.q)).add(P);
 const collars=d.strength*ease((d.upper-point.y)/.041)*ease((point.y-d.lower)/.033);
 if(collars<1){
  transport(point,ribbonWeight((d.upper-point.y)/entry.femoralRibbon.span),z0);
  out.lerp(z0,1-collars);
 }
 return true;
}
