import {Matrix4,Vector3} from 'three';
import {sampleRotationMode} from './scapular-latissimus-rotation.js';
import {shoulderDorsalModes as data} from './shoulder-latissimus-dorsal-data.js';
const lookup=new WeakMap(),temp=new Vector3(),inv=new Matrix4();
const unpack=s=>{
 const b=atob(s),a=new Int16Array(b.length/2);
 for(let j=0;j<a.length;j++)a[j]=b.charCodeAt(j*2)|(b.charCodeAt(j*2+1)<<8);
 return a;
};
let rest,modes;
function bind(e){
 const source=e.surface?.rest;if(source?.length!==data.vertices)return null;
 rest??=unpack(data.rest);modes??=data.modes.map(unpack);
 // Body asset/vertex ordering guard; a different GLB still takes the existing
 // guide and never receives offsets trained against the wrong muscle.
 for(let i=0;i<source.length;i++){
  const p=source[i],j=i*3;
  if(Math.max(Math.abs(p.x-rest[j]/20000),Math.abs(p.y-rest[j+1]/20000),Math.abs(p.z-rest[j+2]/20000))>.000035)return null;
 }
 return {offset:new Float32Array(source.length),factors:new Float64Array(modes.length)};
}
export function applyShoulderDorsalTrajectory(entry,motion,angle){
 const curve=data.motion[motion];if(!entry||!curve||angle<curve.min||angle>curve.max)return false;
 if(!lookup.has(entry))lookup.set(entry,bind(entry));
 const state=lookup.get(entry);if(!state)return false;
 const {factors,offset}=state;
 const t=(angle-curve.min)/curve.step,t0=-curve.min/curve.step;
 for(let k=0;k<factors.length;k++)
  factors[k]=(sampleRotationMode(curve.time[k],t)-sampleRotationMode(curve.time[k],t0))*data.scale[k];
 for(let i=0;i<offset.length;i++){
  let z=0;for(let k=0;k<factors.length;k++)z+=factors[k]*modes[k][i];
  const w=Math.min(1,Math.max(0,-z/.00025));offset[i]=Math.min(0,z)*w*w*(3-2*w); // only dorsal separation; never shove through the blade
 }
 for(const [k,part] of entry.parts.entries()){
  const map=entry.surface.maps[k],attr=part.geometry.attributes.position,m=part.mesh.matrixWorld;
  inv.copy(m).invert();
  for(let i=0;i<map.length;i++){
   const j=map[i],dz=offset[j];
   if(Math.abs(dz)<1e-6||entry.surface.anchor[j])continue;
   temp.fromBufferAttribute(attr,i).applyMatrix4(m);temp.z+=dz;temp.applyMatrix4(inv);
   attr.setXYZ(i,temp.x,temp.y,temp.z);
  }
  attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
 }
 return true;
}
