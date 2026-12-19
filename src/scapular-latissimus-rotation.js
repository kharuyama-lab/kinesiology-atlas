import {Matrix4, Vector3} from 'three';
import {rotationChart} from './scapular-latissimus-rotation-data.js';
const bindings=new WeakMap();
const p=new Vector3(),m=new Matrix4();
function packedQ(raw){
 const b=atob(raw),a=new Int16Array(b.length/2);
 for(let i=0;i<a.length;i++)a[i]=(b.charCodeAt(i*2)|b.charCodeAt(i*2+1)<<8);
 return a;
}
let data;
const key=p=>p.map(v=>Math.round(v*20000)).join(',');
function bind(entry){
 const {rest}=entry.surface;
 if(rest.length!==rotationChart.vertices)return null;
 if(!data){
  const a=packedQ(rotationChart.rest),offset=[];
  const grid=new Map();
  for(let i=0;i<a.length;i+=3){
   const x=a[i],y=a[i+1],z=a[i+2],k=[x,y,z].join(',');
   if(!grid.has(k))grid.set(k,[]);
   grid.get(k).push(i/3);
   offset.push([x/20000,y/20000,z/20000]);
  }
  data={grid,offset,components:rotationChart.components.map(packedQ)};
 }
 // Decode only for this exact pinned rest mesh, not alternate user assets.
 const order=new Uint32Array(rest.length),seen=new Set();
 let direct=true;
 for(let i=0;i<rest.length;i++){
  const p=rest[i],o=data.offset[i];
  if(Math.abs(p.x-o[0])>.000034||Math.abs(p.y-o[1])>.000034||Math.abs(p.z-o[2])>.000034){direct=false;break;}
  order[i]=i;
 }
 if(!direct)for(let i=0;i<rest.length;i++){
  const p=rest[i],ids=data.grid.get(key(p.toArray()))||[];
  const j=ids.find(k=>!seen.has(k));if(j===undefined)return null;
  seen.add(j);order[i]=j;
 }
 return {order,factors:new Float64Array(data.components.length),coords:new Float32Array(rest.length*3)};
}
export function sampleRotationMode(values,x){
 const last=values.length-1,i=Math.min(last-1,Math.floor(Math.max(0,x))),t=x-i;
 const a=values[i],b=values[i+1];
 const da=(b-values[Math.max(0,i-1)])*(i===0?1:.5);
 const db=(values[Math.min(last,i+2)]-a)*(i===last-1?1:.5);
 return a+(da+((3*(b-a)-2*da-db)+(2*(a-b)+da+db)*t)*t)*t;
}
export function hasScapularLatContinuum(entry){
 if(!entry.surface)return false;
 if(!bindings.has(entry))bindings.set(entry,bind(entry));
 return Boolean(bindings.get(entry));
}
export function poseScapularLatContinuum(entry,angle,origin){
 if(!Number.isFinite(angle)||angle<rotationChart.min||angle>rotationChart.max||!hasScapularLatContinuum(entry))return false;
 const state=bindings.get(entry);
 const {order,coords,factors}=state,{rest,maps,anchor}=entry.surface;
 const t=(angle-rotationChart.min)/rotationChart.step;
 for(let k=0;k<factors.length;k++)factors[k]=(sampleRotationMode(rotationChart.time[k],t)-sampleRotationMode(rotationChart.time[k],-rotationChart.min/rotationChart.step))*rotationChart.scale[k];
 for(let i=0;i<rest.length;i++){
  const v=rest[i],j=order[i]*3;let x=v.x,y=v.y,z=v.z;
  for(let k=0;k<factors.length;k++){
   const a=data.components[k],w=factors[k];
   x+=w*a[j];y+=w*a[j+1];z+=w*a[j+2];
  }
  coords[i*3]=x;coords[i*3+1]=y;coords[i*3+2]=z;
 }
 for(const [k,part] of entry.parts.entries()){
  const a=part.geometry.getAttribute('position'),map=maps[k];m.copy(part.mesh.matrixWorld).invert();
  for(let i=0;i<a.count;i++){
   const j=map[i];
   const bone=anchor[j]||(origin?.[j]?.w>.99999?origin[j].frame:null);
   if(bone)p.copy(rest[j]).applyMatrix4(bone.delta);
   else p.fromArray(coords,j*3);
   p.applyMatrix4(m);a.setXYZ(i,p.x,p.y,p.z);
  }
  a.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
 }
 return true;
}
