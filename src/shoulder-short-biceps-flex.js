import {Matrix4,Vector3} from 'three';

const shortHead='Short head of biceps brachii.r';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const point=new Vector3(),back=new Matrix4();
// A small, broad torso-frame underpass behind the anterior deltoid, only
// during the interval where the native short head visibly crosses it.
// The coracoid footprint and shared distal insertion stay in their
// original frames. The offset is distributed across both native primitives.
export function settleShortBicepsFlex(entry,key){
 if(entry.name!==shortHead||!key.startsWith('shoulder|flex|'))return;
 const angle=Number(key.split('|')[2]);
 const amplitude=.009*smooth((angle-83)/23)*smooth((145-angle)/24);
 if(!Number.isFinite(amplitude)||amplitude<1e-6)return;
 for(const part of entry.parts){
  const m=part.mesh.matrixWorld,a=part.geometry.attributes.position;
  back.copy(m).invert();let dirty=false;
  for(let i=0;i<a.count;i++){
   const pin=part.pins[i],r=part.points[i];
   const d=amplitude*smooth((r.y-1.217)/.094)*smooth((1.393-r.y)/.038)*(1-(pin?.w||0));
   if(d<1e-6)continue;
   point.fromBufferAttribute(a,i).applyMatrix4(m);
   point.x+=d*.28;point.z-=d;point.applyMatrix4(back);
   a.setXYZ(i,point.x,point.y,point.z);dirty=true;
  }
  if(dirty){a.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}
