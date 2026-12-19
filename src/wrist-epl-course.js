import {Quaternion,Vector3} from 'three';

// The native dorsal EPL course changes direction beside Lister's tubercle
// before crossing to the thumb. Model the fixed radial pulley and distal
// thumb transport separately rather than drawing a free tendon chord.
// https://pmc.ncbi.nlm.nih.gov/articles/PMC11775041/
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
const R='Radius.r',M='First metacarpal bone.r',P='Proximal phalanx of first finger of hand.r',D='Distal phalanx of first finger of hand.r';
export const eplChartName='Extensor pollicis longus.r';
export function setupEplChart(frames){
 const a=[R,M,P,D].map(n=>frames.get(n));
 return a.every(Boolean)?{a}:null;
}
const a0=new Vector3(-.2707,.8649,.0005),b0=new Vector3(-.3200,.8105,.0425);
const t0=new Vector3(-.008,-.012,.004).normalize(),t1=new Vector3(-.008,-.010,.007).normalize();
const dorsal=new Vector3(-.62,0,-.78).normalize();
function curve(a,b,d,e,t,scale,out){
 const v=1-t;
 return out.copy(a).multiplyScalar(v*v*(1+2*t)).addScaledVector(b,t*t*(3-2*t))
  .addScaledVector(d,v*v*t*scale).addScaledVector(e,-t*t*v*scale);
}
export function poseEplChart(entry){
 const {a}=entry.eplChart,[radius,met,p1,tip]=a;
 const A=a0.clone().applyMatrix4(radius.delta),B=b0.clone().applyMatrix4(met.delta);
 const T=t0.clone().applyQuaternion(radius.q),U=t1.clone().applyQuaternion(met.q);
 const length=a0.distanceTo(b0),posed=A.distanceTo(B),q=new Quaternion(),v=new Vector3(),p=new Vector3(),base=new Vector3(),from=new Vector3();
 const amount=radius.q.angleTo(met.q),rot=met.q.clone().multiply(radius.q.clone().invert());
 for(const part of entry.parts){
  const attr=part.geometry.getAttribute('position'),worldToLocal=part.mesh.matrixWorld.clone().invert();
  for(let i=0;i<attr.count;i++){
   const src=part.points[i],pin=part.pins[i],y=src.y;
   if(pin?.w>.9999)p.copy(src).applyMatrix4(pin.frame.delta);
   else if(y>=a0.y)p.copy(src).applyMatrix4(radius.delta);
   else if(y<=b0.y){
    p.copy(src).applyMatrix4(met.delta);
    const proximal=smooth((.805-y)/.014),distal=smooth((.798-y)/.009);
    if(proximal>0)p.lerp(v.copy(src).applyMatrix4(p1.delta),proximal);
    if(distal>0)p.lerp(v.copy(src).applyMatrix4(tip.delta),distal);
   }else{
    const t=(a0.y-y)/(a0.y-b0.y),k=16*t*t*(1-t)*(1-t);
    curve(a0,b0,t0,t1,t,length,from);
    curve(A,B,T,U,t,Math.min(length*1.20,posed),base);
    base.addScaledVector(dorsal,(.004+.004*smooth(-rot.x/.38))*Math.min(1,amount/1.1)*k);
    q.copy(radius.q).slerp(met.q,smooth(t));
    p.copy(src).sub(from).applyQuaternion(q).add(base);
   }
   p.applyMatrix4(worldToLocal);attr.setXYZ(i,p.x,p.y,p.z);
  }
  attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
 }
}
