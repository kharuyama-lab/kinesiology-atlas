import {Matrix3,Matrix4,Vector3} from 'three';
import {posteriorAbduction as data} from './shoulder-posterior-abduction-data-v83.mjs';

const cache=new WeakMap(),worldToLocal=new Matrix4(),direction=new Matrix3(),v=new Vector3();
let indices,rest,values;
function decode(text,Type){
 const s=Uint8Array.from(atob(text),x=>x.charCodeAt(0)),r=new DataView(s.buffer),b=Type.BYTES_PER_ELEMENT;
 const a=new Type(s.length/b);
 for(let i=0;i<a.length;i++)a[i]=b===4?r.getInt32(i*b,true):Type===Uint16Array?r.getUint16(i*b,true):r.getInt16(i*b,true);
 return a;
}
function bind(entry){
 const f=entry.surface;
 if(!f?.rest?.length)return null;
 indices??=decode(data.indices,Uint16Array);rest??=decode(data.rest,Int32Array);values??=decode(data.delta,Int16Array);
 const lookup=new Int32Array(f.rest.length).fill(-1);
 if(f.rest.length===data.size&&data.checks.every(([i,x,y,z])=>f.rest[i].distanceToSquared(v.set(x,y,z))<1.e-12)){
  indices.forEach((i,k)=>{if(!f.anchor[i])lookup[i]=3*k;});
 }else{
  // Match the baked field by rest/material position if Draco yields a
  // different index order in a browser. Never use a pose-space remap.
  const h=.000018,key=(x,y,z)=>[x,y,z].join(','),bins=new Map(),seen=new Set();
  for(let j=0;j<indices.length;j++){
   const t=3*j,k=key(...rest.subarray(t,t+3).map(q=>Math.floor(q/(1.e7*h))));
   if(!bins.has(k))bins.set(k,[]);
   bins.get(k).push(j);
  }
  for(let i=0;i<f.rest.length;i++){
   if(f.anchor[i])continue;
   const r=f.rest[i],a=Math.floor(r.x/h),b=Math.floor(r.y/h),c=Math.floor(r.z/h);
   let best=-1,bestD=h*h;
   for(let x=a-1;x<=a+1;x++)for(let y=b-1;y<=b+1;y++)for(let z=c-1;z<=c+1;z++)for(const j of bins.get(key(x,y,z))??[]){
    const d=r.distanceToSquared(v.fromArray(rest,j*3).multiplyScalar(1.e-7));
    if(d<bestD){best=j;bestD=d;}
   }
   if(best>=0){lookup[i]=best*3;seen.add(best);}
  }
  if(seen.size<.985*indices.length)return null;
 }
 return {lookup,sample:new Float32Array(indices.length*3)};
}
const tangent=(x,y)=>x*y>0?2*x*y/(x+y):0;
function sample(s,angle){
 const amount=angle/data.step,idx=Math.min(data.count-2,Math.floor(amount)),t=amount-idx;
 const n=s.length,h=t*t*(3-2*t),f=t*(1-t)**2,g=-t*t*(1-t),a=idx*n,b=a+n;
 for(let i=0;i<n;i++){
  const x=values[a+i],y=values[b+i],d=y-x;
  const u=idx>0?tangent(x-values[a+i-n],d):0,w=idx<data.count-2?tangent(d,values[b+i+n]-y):0;
  s[i]=(x+h*d+f*u+g*w)*data.unit;
 }
}
export function posePosteriorDeltoidAbduction(entry,key){
 if(!entry||!key.startsWith('shoulder|abd|'))return false;
 const angle=Number(key.split('|')[2]);if(!(angle>0&&angle<=150))return false;
 if(!cache.has(entry))cache.set(entry,bind(entry));
 const state=cache.get(entry);if(!state)return false;
 const {lookup,sample:s}=state;sample(s,angle);
 for(const [j,part] of entry.parts.entries()){
  const attr=part.geometry.getAttribute('position'),map=entry.surface.maps[j];
  worldToLocal.copy(part.mesh.matrixWorld).invert();direction.setFromMatrix4(worldToLocal);
  let changed=false;
  for(let i=0;i<attr.count;i++){
   const k=lookup[map[i]];
   if(k<0||part.pins[i]?.w>.9999)continue;
   v.fromArray(s,k);
   if(data.absolute){
    v.set(v.x+rest[k]*1.e-7,v.y+rest[k+1]*1.e-7,v.z+rest[k+2]*1.e-7).applyMatrix4(worldToLocal);
    attr.setXYZ(i,v.x,v.y,v.z);
   }else{
    v.applyMatrix3(direction);
    attr.setXYZ(i,attr.getX(i)+v.x,attr.getY(i)+v.y,attr.getZ(i)+v.z);
   }
   changed=true;
  }
  if(changed){attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
 return true;
}
