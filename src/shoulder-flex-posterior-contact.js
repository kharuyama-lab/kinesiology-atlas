import {Matrix3,Matrix4,Vector3} from 'three';
import {flexPosteriorContact} from './shoulder-flex-posterior-contact-data.mjs?v=47b';
import {flexSurfacePolish} from './shoulder-flex-surface-polish-data.mjs?v=48c';
import {flexNaturalPosterior} from './shoulder-flex-natural-posterior-data.mjs?v=49b';

const cache=new WeakMap(),point=new Vector3(),move=new Vector3(),inv=new Matrix4(),rotation=new Matrix3();
function read(str,Type){
 const raw=atob(str),bytes=Uint8Array.from(raw,s=>s.charCodeAt(0));
 const result=new Type(bytes.length/2),view=new DataView(bytes.buffer);
 for(let j=0;j<result.length;j++)result[j]=Type===Uint16Array?view.getUint16(2*j,true):view.getInt16(2*j,true);
 return result;
}
function bind(e,c){
 const s=e.surface;
 if(!c||!s)return null;
 const ids=read(c.ids,Uint16Array),q=read(c.q,Int16Array),map=new Int32Array(s.rest.length).fill(-1);
 // The Draco CLI and browser GLTF pipeline can round one weld differently.
 // Match the same source material position rather than treating welded
 // slot numbers as renderer-independent. Reject incomplete material matches.
 const ordered=s.rest.length===c.size&&c.check.every(([i,x,y,z])=>point.set(x,y,z).distanceToSquared(s.rest[i])<=1e-12);
 if(ordered){
  for(let i=0;i<ids.length;i++)if(!s.anchor[ids[i]])map[ids[i]]=i*3;
 }else{
  const cell=new Map(),step=.000016,limit=step*step;
  const id=(x,y,z)=>x+','+y+','+z;
  for(let i=0;i<c.material.length;i++){
   const [x,y,z]=c.material[i].map(v=>v/1e7);
   const k=id(Math.floor(x/step),Math.floor(y/step),Math.floor(z/step));
   if(!cell.has(k))cell.set(k,[]);
   cell.get(k).push([i,x,y,z]);
  }
  const used=new Set();
  for(const [i,p] of s.rest.entries()){
   if(s.anchor[i])continue;
   const u=Math.floor(p.x/step),v=Math.floor(p.y/step),w=Math.floor(p.z/step);
   let best=limit,j=-1;
   for(let a=u-1;a<=u+1;a++)for(let b=v-1;b<=v+1;b++)for(let c=w-1;c<=w+1;c++){
    const row=cell.get(id(a,b,c));if(!row)continue;
    for(const [k,x,y,z] of row){const d=point.set(x,y,z).distanceToSquared(p);if(d<best){j=k;best=d;}}
   }
   if(j>=0){map[i]=3*j;used.add(j);}
  }
  if(used.size<ids.length*.985)return null;
 }
 return {q,map,d:new Float32Array(3*ids.length),chart:c};
}
const hs=(a,b)=>a*b>0?2*a*b/(a+b):0;
function sample({q,d,chart:c},angle){
 const t0=(angle-c.start)/c.step,i=Math.min(c.steps-2,Math.max(0,Math.floor(t0))),t=t0-i,len=d.length,k=i*len,z=k+len;
 const a=t*t*(3-2*t),b=t*(1-t)**2,c0=-t*t*(1-t);
 for(let j=0;j<len;j++){
  const x=q[k+j],y=q[z+j],u=y-x;
  const p=i>0?hs(u,x-q[k+j-len]):0;
  const r=i<c.steps-2?hs(u,q[z+j+len]-y):0;
  d[j]=(x+a*u+b*p+c0*r)*c.unit;
 }
}
// This correction moves geometry only. Apply after the native muscle
// shell and the approved LAT course so the other tissues and visibility
// cannot change when the reviewer toggles these two structures.
export function poseFlexPosteriorContact(entry,key){
 if(!entry||!key.startsWith('shoulder|flex|'))return;
 const angle=Number(key.split('|')[2]);if(!(angle>0&&angle<=150))return;
 if(!cache.has(entry))cache.set(entry,[
  bind(entry,flexPosteriorContact[entry.name]),bind(entry,flexSurfacePolish[entry.name]),
  bind(entry,flexNaturalPosterior[entry.name])
 ].filter(Boolean));
 const tracks=cache.get(entry);if(!tracks.length)return;
 for(const s of tracks)sample(s,angle);
 for(const [k,part] of entry.parts.entries()){
  const a=part.geometry.getAttribute('position'),local=entry.surface.maps[k];
  inv.copy(part.mesh.matrixWorld).invert();rotation.setFromMatrix4(inv);
  let change=false;
  for(let i=0;i<a.count;i++){
   if(part.pins[i]?.w>.9999)continue;
   move.set(0,0,0);
   for(const s of tracks){
    const j=s.map[local[i]];if(j<0)continue;
    move.x+=s.d[j];move.y+=s.d[j+1];move.z+=s.d[j+2];
   }
   if(move.lengthSq()===0)continue;
   move.applyMatrix3(rotation);
   point.fromBufferAttribute(a,i).add(move);a.setXYZ(i,point.x,point.y,point.z);change=true;
  }
  if(change){
   a.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
  }
 }
}
