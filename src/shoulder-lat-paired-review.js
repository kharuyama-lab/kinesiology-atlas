// Fixed-pose review only. Pair the existing flexion-derived latissimus
// with compressed teres major while leaving both attachment sets fixed.
import {BufferGeometry,BufferAttribute,Matrix4,Vector3} from 'three';
let target;
const converted=new WeakMap();
const point=new Vector3(),inverse=new Matrix4();
function decode(s,T){
 const raw=Uint8Array.from(atob(s),c=>c.charCodeAt(0)),d=new DataView(raw.buffer);
 return T.from({length:raw.length/2},(_,i)=>T===Int16Array?d.getInt16(i*2,true):d.getUint16(i*2,true));
}
export async function preparePairedReference(){
 if(!target)target=(await import('./shoulder-lat-paired-review-data.mjs?v=63v')).pairedReference;
}
export function restorePairedReference(e){
 const prior=converted.get(e);
 if(!prior)return;
 for(const [i,p] of e.parts.entries())if(p.mesh.geometry===prior[i])p.mesh.geometry=p.geometry;
}
export function applyPairedReference(e,pose){
 if(!target||!pose.startsWith('shoulder|abd|')||Number(pose.split('|')[2])!==150)return;
 const index=e.name==='Latissimus dorsi muscle.r'?0:1,parts=target.groups[index];
 if(e.parts.length!==parts.length)throw new Error('Unexpected native axillary surfaces.');
 let surfaces=converted.get(e);
 if(!surfaces){
  surfaces=parts.map(([positions,indices],i)=>{
   const m=e.parts[i].mesh;
   inverse.copy(m.matrixWorld).invert();
   const source=decode(positions,Int16Array),coords=new Float32Array(source.length),c=target.center;
   for(let j=0;j<source.length;j+=3)point.set(c[0]+source[j]*1e-5,c[1]+source[j+1]*1e-5,c[2]+source[j+2]*1e-5).applyMatrix4(inverse).toArray(coords,j);
   const g=new BufferGeometry();
   g.setAttribute('position',new BufferAttribute(coords,3));g.setIndex(new BufferAttribute(decode(indices,Uint16Array),1));
   g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
  });
  converted.set(e,surfaces);
 }
 for(const [i,part] of e.parts.entries())part.mesh.geometry=surfaces[i];
 if(typeof document!=='undefined')document.documentElement.dataset[index===0?'latContactVertices':'teresContactVertices']=String(surfaces.reduce((n,g)=>n+g.attributes.position.count,0));
}
