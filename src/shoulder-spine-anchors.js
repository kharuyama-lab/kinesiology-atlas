import {Matrix4,Vector3} from 'three';

export const shoulderSpineSheets=new Set([
 'Ascending part of trapezius muscle.r','Transverse part of trapezius muscle.r','Descending part of trapezius muscle.r',
 'Rhomboid major muscle.r','Rhomboid minor muscle.r','Latissimus dorsi muscle.r'
]);
const original=new Vector3(),current=new Vector3(),inverse=new Matrix4();
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const profile=new WeakMap();
function weight(part,entry){
 let a=profile.get(part);if(a)return a;
 const collar=entry.name.startsWith('Latissimus')?.015:entry.name.startsWith('Rhomboid')?.013:.015;
 const span=entry.name.startsWith('Latissimus')?.055:entry.name.startsWith('Rhomboid')?.035:.047;
 a=new Float32Array(part.points.map((v,i)=>{
  const pin=part.pins[i];
  if(pin?.w>.9999&&pin.frame===entry.frameTo&&-v.x>collar)return 0;
  // All structures are carried by the right thoracic origin. The native
  // aponeurotic edge spans many heights; do not use a single point pin.
  return 1-ease((-v.x-collar)/span);
 }));
 profile.set(part,a);return a;
}
export function anchorShoulderSpineOrigins(entry){
 if(!shoulderSpineSheets.has(entry.name))return;
 for(const part of entry.parts){
  const weights=weight(part,entry),p=part.geometry.getAttribute('position'),world=part.mesh.matrixWorld;inverse.copy(world).invert();
  let dirty=false;
  for(let i=0;i<p.count;i++){
   const w=weights[i];if(w<=0)continue;
   current.fromBufferAttribute(p,i).applyMatrix4(world);
   original.copy(part.points[i]).applyMatrix4(entry.frameFrom.delta);
   if(current.distanceToSquared(original)<1e-14)continue;
   current.lerp(original,w).applyMatrix4(inverse);p.setXYZ(i,current.x,current.y,current.z);dirty=true;
  }
  if(dirty){p.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}
