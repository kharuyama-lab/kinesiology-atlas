import {Matrix3,Matrix4,Vector3} from 'three';
import {prepareForearmRotation as prepareOriginal,guideForearmRotation as guideOriginal} from './forearm-rotation-v95.js';
let proximalAnteriorNotch=null,loading=null;
export function hasForearmRotation(){return proximalAnteriorNotch!==null;}
export function prepareForearmRotation(){
 return loading??=Promise.all([prepareOriginal(),import('./forearm-proximal-br-data-v96.mjs')])
 .then(([,m])=>{proximalAnteriorNotch=m.proximalAnteriorNotch;}).catch(e=>{loading=null;throw e;});
}

const bound=new WeakMap(),decoded=new Map(),inverse=new Matrix4(),rotation=new Matrix3(),v=new Vector3();
function decode(text,Type){
 const s=Uint8Array.from(atob(text),x=>x.charCodeAt(0)),r=new DataView(s.buffer),b=Type.BYTES_PER_ELEMENT;
 const a=new Type(s.length/b);
 for(let i=0;i<a.length;i++)a[i]=b===4?r.getInt32(i*b,true):Type===Uint16Array?r.getUint16(i*b,true):r.getInt16(i*b,true);
 return a;
}
function plan(entry,data){
 const f=entry.surface;
 if(!f?.rest?.length)return null;
 let packed=decoded.get(data);
 if(!packed){
  packed={indices:decode(data.indices,Uint16Array),rest:decode(data.rest,Int32Array),values:decode(data.delta,Int16Array)};
  decoded.set(data,packed);
 }
 const {indices,rest,values}=packed;
 const map=new Int32Array(f.rest.length).fill(-1);
 if(f.rest.length===data.size&&data.checks.every(([i,x,y,z])=>f.rest[i].distanceToSquared(v.set(x,y,z))<1.e-12)){
  indices.forEach((i,j)=>{if(!f.anchor[i])map[i]=3*j;});
 }else{
  const h=.000018,key=(x,y,z)=>[x,y,z].join(','),bins=new Map(),seen=new Set();
  for(let j=0;j<indices.length;j++){
   const i=j*3,k=key(Math.floor(rest[i]/(1.e7*h)),Math.floor(rest[i+1]/(1.e7*h)),Math.floor(rest[i+2]/(1.e7*h)));
   if(!bins.has(k))bins.set(k,[]);
   bins.get(k).push(j);
  }
  for(const [i,r] of f.rest.entries()){
   if(f.anchor[i])continue;
   const a=Math.floor(r.x/h),b=Math.floor(r.y/h),c=Math.floor(r.z/h);
   let best=-1,min=h*h;
   for(let x=a-1;x<=a+1;x++)for(let y=b-1;y<=b+1;y++)for(let z=c-1;z<=c+1;z++)for(const j of bins.get(key(x,y,z))??[]){
    const d=r.distanceToSquared(v.fromArray(rest,3*j).multiplyScalar(1.e-7));
    if(d<min){best=j;min=d;}
   }
   if(best>=0){map[i]=best*3;seen.add(best);}
  }
  if(seen.size<indices.length*.98)return null;
 }
 return {map,rest,values,sample:new Float32Array(3*indices.length)};
}
const tangent=(x,y)=>x*y>0?2*x*y/(x+y):0;
function sample(out,values,data,a){
 const k=(a-data.start)/data.step,j=Math.min(data.count-2,Math.floor(k)),t=k-j,n=out.length,i=j*n;
 const h=t*t*(3-2*t),f=t*(1-t)**2,g=-t*t*(1-t);
 for(let l=0;l<n;l++){
  const x=values[i+l],y=values[i+n+l],delta=y-x;
  const u=j>0?tangent(x-values[i-n+l],delta):0;
  const v=j<data.count-2?tangent(delta,values[i+2*n+l]-y):0;
  out[l]=(x+h*delta+f*u+g*v)*data.unit;
 }
}
export function guideForearmRotation(entry,key){
 const original=guideOriginal(entry,key);
 if(!proximalAnteriorNotch||entry.name!=='Brachioradialis muscle.r'||!key.startsWith('elbow|forearm|'))return original;
 const data=proximalAnteriorNotch;
 const a=Number(key.split('|')[2]);
 if(!data||!(a>120&&a<=145))return false;
 if(!bound.has(entry))bound.set(entry,plan(entry,data));
 const b=bound.get(entry);if(!b)return false;
 const {map,values,sample:s}=b;
 sample(s,values,data,a);
 for(const [i,p] of entry.parts.entries()){
  const attr=p.geometry.attributes.position,meshMap=entry.surface.maps[i];let moved=false;
  inverse.copy(p.mesh.matrixWorld).invert();
  rotation.setFromMatrix4(inverse);
  for(let j=0;j<attr.count;j++){
   const k=map[meshMap[j]];
   if(k<0||p.pins[j]?.w>.9999)continue;
   v.fromArray(s,k);
   v.applyMatrix3(rotation);
   attr.setXYZ(j,attr.getX(j)+v.x,attr.getY(j)+v.y,attr.getZ(j)+v.z);
   moved=true;
  }
  if(moved){attr.needsUpdate=true;p.geometry.computeVertexNormals();p.geometry.computeBoundingBox();p.geometry.computeBoundingSphere();}
 }
 return true;
}
