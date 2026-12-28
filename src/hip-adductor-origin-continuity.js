import {Vector3} from 'three';
import {adductorOriginData as field} from './hip-adductor-origin-data.js';
let decoded=null;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function values(){if(!decoded){const bytes=Uint8Array.from(atob(field.data),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer);decoded=Int16Array.from({length:bytes.length/2},(_,i)=>view.getInt16(i*2,true));}return decoded;}
function hashIndices(index){let h=2166136261;for(let i=0;i<index.count;i++)h=Math.imul(h^index.getX(i),16777619)>>>0;return h;}
export function buildAdductorOriginField(entry){
 if(entry.name!=='Adductor magnus.r'||entry.surfaceRegion!=='hip'||!entry.surface)return null;
 if(entry.parts.length!==field.counts.length||entry.parts.some((p,pi)=>p.points.length!==field.counts[pi]||
  p.pins.filter(x=>x?.w>.9999).length!==field.anchors[pi]||!p.geometry.index||hashIndices(p.geometry.index)!==field.indexHash[pi]||
  field.samples[pi].some(([i,xyz])=>p.points[i].distanceTo(new Vector3(...xyz))>.00003))){
  console.warn('K-001: source mesh differs from reviewed geometry; original course retained');return null;
 }
 if(field.ids.some(([pi,i])=>entry.parts[pi].pins[i]?.w>.9999)){
  console.warn('K-001: attachment changed; original course retained');return null;
 }
 // Immutable, pose-independent source correspondence.
 return {ids:field.ids,parts:entry.parts};
}
export function applyAdductorOriginField(entry,prepared,key){
 if(!prepared||!key.startsWith('hip|flex|'))return;
 const q=entry.frameTo.q;
 if(!q||Math.abs(q.y)>.0001||Math.abs(q.z)>.0001)return;
 const angle=clamp(-2*Math.atan2(q.x,q.w)*180/Math.PI,0,field.frames-1);
 if(angle<=0)return;
 const lo=Math.floor(angle),hi=Math.min(lo+1,field.frames-1),u=angle-lo;
 const data=values(),stride=prepared.ids.length*3,v=new Vector3(),correction=new Vector3();
 // Adjacent 1-degree frames are temporally regularized as a complete
 // 0–110 degree sequence. Apply only to the source-connected free region;
 // origin/insertion anchors, static anatomy and other motions are untouched.
 const inverses=entry.parts.map(p=>p.mesh.matrixWorld.clone().invert());
 for(let j=0;j<prepared.ids.length;j++){
  const [pi,i]=prepared.ids[j],p=entry.parts[pi],a=p.geometry.attributes.position,k=lo*stride+3*j,l=hi*stride+3*j;
  correction.set(...[0,1,2].map(c=>(data[k+c]*(1-u)+data[l+c]*u)*field.scale));
  v.fromBufferAttribute(a,i).applyMatrix4(p.mesh.matrixWorld).add(correction).applyMatrix4(inverses[pi]);
  a.setXYZ(i,v.x,v.y,v.z);
 }
 for(const p of entry.parts){p.geometry.attributes.position.needsUpdate=true;p.geometry.computeVertexNormals();p.geometry.computeBoundingBox();p.geometry.computeBoundingSphere();}
}
