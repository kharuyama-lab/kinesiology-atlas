import {Matrix4,Vector3} from 'three';
const m=new Matrix4(),a=new Vector3(),offset=new Vector3();
const e=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};

// The native latissimus fan turns anteromedially around the long triceps
// head near the humerus. Keep the thoracic sheet on its existing carrier
// and preserve the axillary material patch as a whole.
// Source dissection: PMID 19377654 and PMID 16818978.
const turnFields=new WeakMap();
const boneInv=new Matrix4(),local0=new Vector3(),local1=new Vector3(),probe=new Vector3(),dlocal=new Vector3();
function allowableTurn(surface,w,base,step){
 const old=surface.tree.box.containsPoint(base)&&surface.insideLocal(base)?surface.distanceLocal(base):0;
 const limit=old+.00055;
 probe.copy(base).addScaledVector(step,w);
 if(!surface.tree.box.containsPoint(probe)||!surface.insideLocal(probe)||surface.distanceLocal(probe)<=limit)return w;
 let lo=0,hi=w;
 for(let i=0;i<8;i++){
  const t=.5*(lo+hi);probe.copy(base).addScaledVector(step,t);
  if(surface.tree.box.containsPoint(probe)&&surface.insideLocal(probe)&&surface.distanceLocal(probe)>limit)hi=t;else lo=t;
 }
 return lo;
}
export function shiftLatAxillaryTurnGuarded(entry,motion,angle,surface){
 if(motion!=='abd'||angle<=0||!surface)return;
 const gain=e((angle-8)/55)*(1-.70*e((angle-123)/24)),c=entry.surface;
 let t=turnFields.get(c);
 if(!t){
  const n=c.rest.length;
  const weights=new Float64Array(n),w=new Float64Array(n), slope=new Float64Array(c.neighbors.length);
  for(let j=0;j<n;j++){
   const p=c.rest[j],dx=(p.x+.159)/.050,dy=(p.y-1.284)/.075,dz=(p.z+.061)/.058;
   weights[j]=c.anchor[j]?0:e(1-Math.hypot(dx,dy,dz))*e((-.024-p.z)/.031);
   for(let k=c.starts[j];k<c.starts[j+1];k++)slope[k]=Math.max(1e-6,p.distanceTo(c.rest[c.neighbors[k]]))*27;
  }
  const vertices=c.maps.map(a=>Uint32Array.from(Array.from(a.keys()).filter(i=>weights[a[i]]>1e-5)));
  t={weights,w,slope,vertices};turnFields.set(c,t);
 }
 const {weights,w,slope,vertices}=t;
 for(let i=0;i<w.length;i++)w[i]=gain*weights[i];
 offset.set(.025,-.001,.0195);
 boneInv.copy(entry.frameTo.o.matrixWorld).invert();
 dlocal.copy(offset).applyMatrix4(boneInv).sub(local0.set(0,0,0).applyMatrix4(boneInv));
 for(let j=0;j<entry.parts.length;j++){
  const part=entry.parts[j],ids=c.maps[j],attr=part.geometry.getAttribute('position'),world=part.mesh.matrixWorld;
  for(const i of vertices[j]){
   const id=ids[i];if(w[id]<1e-5)continue;
   a.fromBufferAttribute(attr,i).applyMatrix4(world).applyMatrix4(boneInv);
   local1.copy(a).addScaledVector(dlocal,w[id]);
   if(surface.tree.box.containsPoint(local1))w[id]=Math.min(w[id],allowableTurn(surface,w[id],a,dlocal));
  }
 }
 // Share a bound with neighboring material instead of clipping single vertices.
 for(let p=0;p<3;p++){
  for(let i=0;i<w.length;i++)for(let j=c.starts[i];j<c.starts[i+1];j++)w[i]=Math.min(w[i],w[c.neighbors[j]]+slope[j]);
  for(let i=w.length-1;i>=0;i--)for(let j=c.starts[i];j<c.starts[i+1];j++)w[i]=Math.min(w[i],w[c.neighbors[j]]+slope[j]);
 }
 for(let j=0;j<entry.parts.length;j++){
  const part=entry.parts[j],ids=c.maps[j],attr=part.geometry.getAttribute('position'),world=part.mesh.matrixWorld;m.copy(world).invert();
  let changed=false;
  for(const i of vertices[j]){
   const id=ids[i],t=w[id];if(t<1e-5)continue;
   a.fromBufferAttribute(attr,i).applyMatrix4(world).addScaledVector(offset,t).applyMatrix4(m);attr.setXYZ(i,a.x,a.y,a.z);
  }
  attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
 }
}
