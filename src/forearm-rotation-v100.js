import {Matrix4,Vector3} from 'three';
import {hasForearmRotation,prepareForearmRotation,guideForearmRotation as guideBaseline} from './forearm-rotation-v98.js';
export {hasForearmRotation,prepareForearmRotation};

const inv=new Matrix4(), current=new Vector3(), source=new Vector3();
const smooth=x=>{const t=Math.min(1,Math.max(0,x));return t*t*t*(10+t*(-15+6*t));};
export function guideForearmRotation(entry,key){
 const applied=guideBaseline(entry,key);
 if(entry.name!=='Brachioradialis muscle.r'||!key.startsWith('elbow|forearm|'))return applied;
 const angle=Number(key.split('|')[2]);
 if(!(angle>0&&angle<=145)||!entry.frameFrom?.delta)return applied;
 const humerus=entry.frameFrom.delta;
 // The humeral fibers keep the neutral surface in the humerus frame,
 // not a different deformation per pose. Only the adjoining elbow strip
 // smoothly hands off to the existing forearm deformation. Both the
 // muscle and the humeral tendon use this same map at their seam.
 for(const [i,part] of entry.parts.entries()){
  if(!part.points?.length)continue;
  const pos=part.geometry.getAttribute('position'), map=entry.surface.maps[i];
  inv.copy(part.mesh.matrixWorld).invert();
  let changed=false;
  for(let j=0;j<pos.count;j++){
   const rest=part.points[j];
   if(rest.y<=1.120||part.pins[j]?.w>.9999||entry.surface.anchor[map[j]])continue;
   const w=smooth((rest.y-1.120)/.022);
   current.fromBufferAttribute(pos,j);
   source.copy(rest).applyMatrix4(humerus).applyMatrix4(inv);
   current.lerp(source,w);
   pos.setXYZ(j,current.x,current.y,current.z);changed=true;
  }
  if(changed){pos.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
 return true;
}
