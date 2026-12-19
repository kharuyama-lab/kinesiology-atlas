import {Matrix4,Vector3} from 'three';
const name='Latissimus dorsi muscle.r';
const p=new Vector3(),target=new Vector3(),worldToMesh=new Matrix4();
const smooth=x=>{const v=Math.max(0,Math.min(1,x));return v*v*(3-2*v);};
// The thoracic sheet follows the thorax, not the distal end of a single
// centerline. Only the source's superolateral fan hands off to the arm.
export function poseShoulderLatissimusSheet(entries,angle){
 if(angle===0)return;
 const e=entries.find(e=>e.name===name);if(!e)return;
 const activation=smooth(Math.abs(angle)/9);
 for(const part of e.parts){
  const attr=part.geometry.getAttribute('position'),world=part.mesh.matrixWorld;worldToMesh.copy(world).invert();
  for(let i=0;i<attr.count;i++){
   const v=part.points[i],pin=part.pins[i];
   if(pin?.w>.9999)continue;
   // The pale inferior aponeurosis and caudal attachments remain as in the
   // existing reviewed build. Only the dorsal portion of the broad belly is
   // modeled here, behind the blade and periscapular muscles.
   // The native posterior sheet is carried by the thoracic wall, with
   // gradual motion into the axillary turn. Damp transport of that same
   // material section in all directions, not its rendered depth only.
   const cuff=smooth((-v.x-.145)/.031)*smooth((v.y-1.289)/.035)*smooth((v.z+.072)/.046);
   const dorsal=smooth((v.x+.219)/.091)*smooth((v.y-1.015)/.100)*(1-.27*smooth((v.y-1.256)/.090)*smooth((-v.x-.112)/.085))*(1-cuff);
   if(dorsal<1e-6)continue;
   p.fromBufferAttribute(attr,i).applyMatrix4(world);
   target.copy(v).applyMatrix4(e.frameFrom.delta);
   p.lerp(target,dorsal*.98*activation*(1-(pin?.w||0)));
   p.applyMatrix4(worldToMesh);attr.setXYZ(i,p.x,p.y,p.z);
  }
  attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
 }
}

// Around the lateral rim at high flexion, slide the complete posterior
// lamina over the deep muscle contour. It is not a renderer depth override.
// The weak forward sleeve near the humeral insertion is intentionally excluded.
export function settleLatissimusFlexEdge(entry,angle){
 const gain=smooth((angle-70)/23)*smooth((147-angle)/21);
 if(!gain)return;
 const center=1.311+(angle-85)*.00026;
 for(const part of entry.parts){
  const attr=part.geometry.getAttribute('position'),world=part.mesh.matrixWorld;worldToMesh.copy(world).invert();
  let changed=false;
  for(let i=0;i<attr.count;i++){
   const native=part.points[i],pin=part.pins[i]?.w||0;
   if(native.x>-.030||pin>.99999)continue;
   const rear=smooth((-.046-native.z)/.041);
   if(rear<1e-5)continue;
   p.fromBufferAttribute(attr,i).applyMatrix4(world);
   const u=(p.x+.150)/.033,v=(p.y-center)/.046;
   const amount=.0135*gain*smooth(1-Math.hypot(u,v))*rear*(1-pin);
   if(amount<1e-6)continue;
   p.z-=amount;p.applyMatrix4(worldToMesh);attr.setXYZ(i,p.x,p.y,p.z);changed=true;
  }
  if(changed){attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}
