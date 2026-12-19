import {Matrix4,Vector3} from 'three';
import {sampleRotationMode} from './scapular-latissimus-rotation.js';
import {shoulderDistalModes as chart} from './shoulder-latissimus-distal-data.js';
const tmp=new Vector3(),inv=new Matrix4(),cache=new WeakMap();
const decode=s=>{
 const b=atob(s),res=new Int16Array(b.length/2);
 for(let j=0;j<res.length;j++)res[j]=b.charCodeAt(j*2)|(b.charCodeAt(j*2+1)<<8);
 return res;
};
let ids,modes,packedRest;
function bind(e){
 const rs=e.surface?.rest;
 if(rs?.length!==chart.vertices)return null;
 ids??=decode(chart.ids);modes??=chart.modes.map(decode);packedRest??=decode(chart.rest);
 const columns=new Int32Array(rs.length).fill(-1);
 for(let i=0;i<ids.length;i++){
  const p=rs[ids[i]],j=i*3;
  if(Math.max(Math.abs(p.x-packedRest[j]/20000),Math.abs(p.y-packedRest[j+1]/20000),Math.abs(p.z-packedRest[j+2]/20000))>.000035)return null;
  if(!e.surface.anchor[ids[i]])columns[ids[i]]=j;
 }
 return {columns,offset:new Float32Array(ids.length*3),factors:new Float64Array(modes.length)};
}
export function applyShoulderDistalTrajectory(entry,motion,angle){
 const curve=chart.motion[motion];
 if(!entry||!curve||angle<curve.min||angle>curve.max)return false;
 if(angle===0)return true;
 if(!cache.has(entry))cache.set(entry,bind(entry));
 const state=cache.get(entry);if(!state)return false;
 const {columns,offset,factors}=state,x=(angle-curve.min)/curve.step,x0=-curve.min/curve.step;
 for(let k=0;k<factors.length;k++)factors[k]=(sampleRotationMode(curve.time[k],x)-sampleRotationMode(curve.time[k],x0))*chart.scale[k];
 for(let j=0;j<offset.length;j++){
  let v=0;for(let k=0;k<factors.length;k++)v+=modes[k][j]*factors[k];
  offset[j]=v;
 }
 for(const [k,part] of entry.parts.entries()){
  const map=entry.surface.maps[k],attr=part.geometry.getAttribute('position'),m=part.mesh.matrixWorld;
  inv.copy(m).invert();
  for(let i=0;i<map.length;i++){
   const j=columns[map[i]];if(j<0)continue;
   tmp.fromBufferAttribute(attr,i).applyMatrix4(m);
   tmp.x+=offset[j];tmp.y+=offset[j+1];tmp.z+=offset[j+2];tmp.applyMatrix4(inv);
   attr.setXYZ(i,tmp.x,tmp.y,tmp.z);
  }
  attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
 }
 return true;
}
