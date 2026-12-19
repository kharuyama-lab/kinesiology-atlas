import {Matrix4,Vector3} from 'three';
const C=x=>Math.max(0,Math.min(1,x)),S=x=>{let t=C(x);return t*t*t*(t*(t*6-15)+10);};
const state=new WeakMap(),q=new Vector3(),p=new Vector3(),l=new Vector3(),goal=new Vector3();
const inv=new Matrix4(),toBone=new Matrix4(),disp=new Vector3();
const weight=(r,x,y,z,rx,ry,rz)=>S(1-Math.hypot((r.x-x)/rx,(r.y-y)/ry,(r.z-z)/rz));
function map(c){
 const weights=Float32Array.from(c.rest,r=>weight(r,-.233,1.149,-.032,.041,.079,.050));
 return {weights,dx:new Float64Array(weights.length*3),floor:new Float64Array(weights.length),
 slope:Float32Array.from(c.neighbors,(n,k)=>{
  let i=0,j=c.rest.length;while(i+1<j){const m=(i+j)>>1;if(c.starts[m]<=k)i=m;else j=m;}
  return .23*c.rest[i].distanceTo(c.rest[n]);
 })};
}
export function giveBrachioradialisRadialRoom(entry,follower,key){
 if(entry.name!=='Brachioradialis muscle.r'||!entry.surface||!key.startsWith('elbow|flex|'))return;
 const angle=Number(key.split('|')[2]);if(!(angle>0))return;
 const c=entry.surface;
 let cfg=state.get(c);if(!cfg){cfg=map(c);state.set(c,cfg);}
 // The free radial bed faces posterolaterally in the humeral frame.
 // Carry the cross-section there; do not push the entire forearm or
 // peel the proximal anchored surface from the lateral ridge.
 const gain=S((angle-12)/32)*(.72+.28*S((angle-60)/43));
 if(gain<1e-5)return;
 const {weights,dx,floor,slope}=cfg;
 for(let i=0;i<weights.length;i++){
  const j=i*3,w=gain*weights[i];
  disp.set(-.0094,-.0014,-.0082).applyQuaternion(entry.frameFrom.q).multiplyScalar(w);
  disp.toArray(dx,j);floor[i]=c.anchor[i]?0:disp.length();
 }
 for(const hum of ['Humerus.r','Radius.r','Ulna.r'].map(n=>follower.surface(n)).filter(Boolean)){
  toBone.copy(hum.bone.matrixWorld).invert();
  for(const [k,part] of entry.parts.entries()){
   const m=c.maps[k],a=part.geometry.attributes.position,w=part.mesh.matrixWorld;
   for(let i=0;i<m.length;i++){
    const j=m[i],k=j*3,d=floor[j];if(d<1e-5)continue;
    p.fromBufferAttribute(a,i).applyMatrix4(w);q.copy(p).applyMatrix4(toBone);
    if(hum.tree.box.distanceToPoint(q)>.016)continue;
    disp.set(dx[k],dx[k+1],dx[k+2]).multiplyScalar(d/Math.hypot(dx[k],dx[k+1],dx[k+2]));
    goal.copy(p).add(disp).applyMatrix4(toBone);
    if(hum.tree.box.distanceToPoint(goal)>.001||!hum.insideLocal(goal))continue;
    const old=hum.insideLocal(q)?hum.distanceLocal(q):0;
    if(hum.distanceLocal(goal)<=old+.00018)continue;
    let lo=0,hi=1;
    for(let k=0;k<7;k++){
     const t=(lo+hi)*.5;l.copy(q).lerp(goal,t);
     if(hum.insideLocal(l)&&hum.distanceLocal(l)>old+.00018)hi=t;else lo=t;
    }
    floor[j]=d*lo;
   }
  }
 }
 for(let t=0;t<3;t++){
  for(let i=0;i<floor.length;i++)for(let k=c.starts[i];k<c.starts[i+1];k++)floor[i]=Math.min(floor[i],floor[c.neighbors[k]]+slope[k]);
  for(let i=floor.length-1;i>=0;i--)for(let k=c.starts[i];k<c.starts[i+1];k++)floor[i]=Math.min(floor[i],floor[c.neighbors[k]]+slope[k]);
 }
 for(const [k,part] of entry.parts.entries()){
  const m=c.maps[k],a=part.geometry.attributes.position,w=part.mesh.matrixWorld;
  inv.copy(w).invert();let change=false;
  for(let i=0;i<m.length;i++){
   const j=m[i],k=j*3,d=floor[j];if(d<1e-6)continue;
   disp.set(dx[k],dx[k+1],dx[k+2]).normalize().multiplyScalar(d*(1-(part.pins[i]?.w||0)));
   p.fromBufferAttribute(a,i).applyMatrix4(w).add(disp).applyMatrix4(inv);
   a.setXYZ(i,p.x,p.y,p.z);change=true;
  }
  if(change){a.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}
