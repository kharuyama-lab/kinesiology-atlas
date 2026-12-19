import {Matrix3,Matrix4,Vector3} from 'three';
import {posteriorEnvelope as E} from './shoulder-posterior-envelope-data.mjs?v=50c';
const cache=new WeakMap(),pos=new Vector3(),target=new Vector3(),frame=new Matrix4(),back=new Matrix4(),normalMatrix=new Matrix3();
let ids,baked;
function read(s,Type){
 const src=atob(s),v=Uint8Array.from(src,s=>s.charCodeAt(0));
 const a=new Type(v.length/2),view=new DataView(v.buffer);
 for(let i=0;i<a.length;i++)a[i]=Type===Uint16Array?view.getUint16(2*i,true):view.getInt16(2*i,true);
 return a;
}
const id=(x,y,z)=>x+','+y+','+z;
function bind(entry){
 const f=entry.surface;
 if(!f||!f.rest?.length)return null;
 ids??=read(E.ids,Uint16Array);
 baked??=read(E.pos,Int16Array);
 const idx=new Int32Array(f.rest.length).fill(-1),rest=new Float64Array(ids.length*3);
 for(let j=0;j<ids.length;j++)for(let k=0;k<3;k++)rest[3*j+k]=E.rest[j][k]/1e7;
 if(f.rest.length===E.size&&E.checks.every(([i,x,y,z])=>f.rest[i].distanceToSquared(pos.set(x,y,z))<1e-12)){
  for(let j=0;j<ids.length;j++)if(!f.anchor[ids[j]])idx[ids[j]]=3*j;
 }else{
  // The browser and command-line meshes can differ by one weld.
  const map=new Map(),h=.000016,v=new Set();
  for(let j=0;j<ids.length;j++){
   const k=id(Math.floor(rest[3*j]/h),Math.floor(rest[3*j+1]/h),Math.floor(rest[3*j+2]/h));
   if(!map.has(k))map.set(k,[]);
   map.get(k).push(j);
  }
  for(const [i,r] of f.rest.entries()){
   if(f.anchor[i])continue;
   const x=Math.floor(r.x/h),y=Math.floor(r.y/h),z=Math.floor(r.z/h);
   let best=-1,dist=h*h;
   for(let a=x-1;a<=x+1;a++)for(let b=y-1;b<=y+1;b++)for(let c=z-1;c<=z+1;c++)for(const j of (map.get(id(a,b,c))??[])){
    const d=pos.fromArray(rest,j*3).distanceToSquared(r);
    if(d<dist){best=j;dist=d;}
   }
   if(best>=0){idx[i]=3*best;v.add(best);}
  }
  if(v.size<ids.length*.985)return null;
 }
 return {idx,rest,sample:new Float64Array(rest.length),normals:new Float64Array(f.rest.length*3),world:new Float64Array(f.rest.length*3)};
}
function tangent(x,y){return x*y>0?2*x*y/(x+y):0;}
function interpolate(s,a){
 const v=a/E.step,i=Math.min(E.steps-2,Math.floor(v)),t=v-i,n=s.sample.length,k=i*n,l=k+n;
 const h=t*t*(3-2*t),f=t*(1-t)**2,g=-t*t*(1-t);
 for(let j=0;j<n;j++){
  const x=baked[k+j],y=baked[l+j],d=y-x;
  const u=i>0?tangent(x-baked[k+j-n],d):0;
  const w=i<E.steps-2?tangent(d,baked[l+j+n]-y):0;
  s.sample[j]=s.rest[j]+(x+h*d+f*u+g*w)*E.unit;
 }
}
function weldNormals(entry,s){
 const c=entry.surface,N=s.normals,Q=s.world;N.fill(0);
 for(const [k,p] of entry.parts.entries()){
  const map=c.maps[k],a=p.geometry.attributes.position,T=p.mesh.matrixWorld;
  for(let j=0;j<a.count;j++)pos.fromBufferAttribute(a,j).applyMatrix4(T).toArray(Q,3*map[j]);
 }
 for(const [k,p] of entry.parts.entries()){
  const map=c.maps[k],i=p.geometry.index,a=p.geometry.attributes.position;
  const n=i?.count??a.count;
  for(let j=0;j+2<n;j+=3){
   const k0=3*map[i?i.getX(j):j],k1=3*map[i?i.getX(j+1):j+1],k2=3*map[i?i.getX(j+2):j+2];
   const a0=Q[k1]-Q[k0],a1=Q[k1+1]-Q[k0+1],a2=Q[k1+2]-Q[k0+2];
   const b0=Q[k2]-Q[k0],b1=Q[k2+1]-Q[k0+1],b2=Q[k2+2]-Q[k0+2];
   const x=a1*b2-a2*b1,y=a2*b0-a0*b2,z=a0*b1-a1*b0;
   N[k0]+=x;N[k0+1]+=y;N[k0+2]+=z;N[k1]+=x;N[k1+1]+=y;N[k1+2]+=z;N[k2]+=x;N[k2+1]+=y;N[k2+2]+=z;
  }
 }
 for(const [k,p] of entry.parts.entries()){
  const map=c.maps[k],a=p.geometry.attributes.normal;
  if(!a){p.geometry.computeVertexNormals();continue;}
  normalMatrix.setFromMatrix4(p.mesh.matrixWorld).transpose();
  for(let i=0;i<a.count;i++){
   pos.fromArray(N,3*map[i]).applyMatrix3(normalMatrix);
   if(pos.lengthSq()<1e-23)continue;
   pos.normalize();a.setXYZ(i,pos.x,pos.y,pos.z);
  }
  a.needsUpdate=true;
 }
}
// A single repeatable geometric trajectory replaces the stacked
// positive-flex posterior deltoid corrections. Origin and insertion
// pins still follow their own bone transforms exactly.
export function posePosteriorDeltoidEnvelope(entry,key){
 if(!entry||!key.startsWith('shoulder|flex|'))return false;
 const a=Number(key.split('|')[2]);if(!(a>0&&a<=150))return false;
 if(!cache.has(entry))cache.set(entry,bind(entry));
 const s=cache.get(entry);if(!s)return false;
 interpolate(s,a);
 const phase=Math.min(1,a/12),g=phase*phase*(3-2*phase),f=entry.surface;
 for(const [k,p] of entry.parts.entries()){
  const map=f.maps[k],v=p.geometry.attributes.position;
  frame.multiplyMatrices(back.copy(p.mesh.matrixWorld).invert(),entry.frameTo.delta);
  let changed=false;
  for(let i=0;i<v.count;i++){
   const j=s.idx[map[i]];if(j<0||p.pins[i]?.w>.9999)continue;
   target.fromArray(s.sample,j).applyMatrix4(frame);
   if(g<1)target.lerp(pos.fromBufferAttribute(v,i),1-g);
   v.setXYZ(i,target.x,target.y,target.z);changed=true;
  }
  if(changed){v.needsUpdate=true;p.geometry.computeBoundingBox();p.geometry.computeBoundingSphere();}
 }
 weldNormals(entry,s);
 return true;
}
