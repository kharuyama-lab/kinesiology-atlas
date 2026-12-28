import {Vector3,Matrix4} from 'three';
import {adductorRotationData as posterior} from './hip-adductor-rotation-data.js';
import {adductorAnteriorRotationData as anterior} from './hip-adductor-anterior-rotation-data.js';
const decoded=new Map();
function values(data){if(!decoded.has(data)){const bytes=Uint8Array.from(atob(data.data),c=>c.charCodeAt(0)),view=new DataView(bytes.buffer);decoded.set(data,Int16Array.from({length:bytes.length/2},(_,i)=>view.getInt16(i*2,true)));}return decoded.get(data);}
export function applyAdductorRotationLayer(entry,key,femoral){
 // K-001's verified source fingerprint also protects this indexed field;
 // neither accepted flexion nor abduction uses these corrections.
 if(!entry.adductorOriginField||!key.startsWith('hip|rot|')||!femoral?.q)return;
 const q=femoral.q;if(Math.abs(q.x)>.0001||Math.abs(q.z)>.0001)return;
 const angle=-2*Math.atan2(q.y,q.w)*180/Math.PI;
 if(Math.abs(angle)<1e-8)return;
 const data=angle<0?anterior:posterior;
 const t=Math.max(0,Math.min(data.frames-1,angle-data.minAngle)),lo=Math.floor(t),hi=Math.min(lo+1,data.frames-1),u=t-lo;
 const stride=data.ids.length*3,buf=values(data),v=new Vector3(),delta=new Vector3(),inverses=entry.parts.map(p=>p.mesh.matrixWorld.clone().invert());
 // Free anterior/posterior surface follows the femur more closely while the broad
 // fixed insertion and ischial footprint are retained exactly.
 for(let j=0;j<data.ids.length;j++){
  const [pi,i]=data.ids[j],p=entry.parts[pi];
  if(!p||i>=p.points.length||p.pins[i]?.w>.9999)continue;
  const attr=p.geometry.attributes.position,k=lo*stride+3*j,l=hi*stride+3*j;
  delta.set((buf[k]*(1-u)+buf[l]*u)*data.scale,(buf[k+1]*(1-u)+buf[l+1]*u)*data.scale,(buf[k+2]*(1-u)+buf[l+2]*u)*data.scale);
  v.fromBufferAttribute(attr,i).applyMatrix4(p.mesh.matrixWorld).add(delta).applyMatrix4(inverses[pi]);attr.setXYZ(i,v.x,v.y,v.z);
 }
 for(const p of entry.parts){p.geometry.attributes.position.needsUpdate=true;p.geometry.computeVertexNormals();p.geometry.computeBoundingBox();p.geometry.computeBoundingSphere();}
}
