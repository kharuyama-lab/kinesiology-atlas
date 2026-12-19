import {Matrix4,Vector3} from 'three';
const primaryBeds=new WeakMap(),earlyBeds=new WeakMap(),clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{const t=clamp(x);return t*t*t*(10+t*(-15+6*t));};
const pos=new Vector3(),out=new Vector3(),a0=new Vector3(),a1=new Vector3(),mid=new Vector3(),d=new Vector3();
const inverse=new Matrix4();
function makeField(entry, follower, early){
 const c=entry.surface;
 const w=Float32Array.from(c.rest,r=>smooth(1-(early?Math.hypot((r.x+.233)/.029,(r.y-1.170)/.057,(r.z+.047)/.027):Math.hypot((r.x+.233)/.033,(r.y-1.172)/.105,(r.z+.036)/.057))));
 const allowed=new Uint8Array(w.length).fill(1);
 for(const [k,part] of entry.parts.entries())for(let i=0;i<part.points.length;i++){
  if(part.tendon||part.pins[i]?.w>.9999)allowed[c.maps[k][i]]=0;
 }
 for(let i=0;i<w.length;i++)if(!allowed[i])w[i]=0;
 const edge=new Float32Array(c.neighbors.length);
 for(let i=0;i<w.length;i++)for(let j=c.starts[i];j<c.starts[i+1];j++)edge[j]=.19*c.rest[i].distanceTo(c.rest[c.neighbors[j]]);
 const bones=['Humerus.r','Ulna.r','Radius.r'].map(n=>[follower.frames.get(n),follower.surface(n),new Matrix4()]).filter(([f,s])=>f&&s);
 return {w,edge,bones,g:new Float64Array(w.length)};
}
// Carry the free belly as one smooth oblique bed around the fixed proximal radial apron.
// The pinned tissue, all tendon material, and their duplicated seam vertices stay fixed.
export function settleBrachialisBed(entry,follower,key){
 if(entry.name!=='Brachialis muscle.r'||!entry.surface||!key?.startsWith('elbow|flex|'))return;
 const angle=Number(key.split('|')[2]),rise=smooth((angle-12)/8),turn=smooth((angle-58)/23);
 const early=smooth((angle-1)/3.6)*smooth((6.2-angle)/2.2), central=smooth((angle-56)/5)*smooth((73-angle)/5);
 const terminal=smooth((angle-102)/10)*smooth((120-angle)/4);
 const initial=smooth((angle-2)/4)*smooth((16-angle)/4), deep=smooth((angle-64)/19);
 if(!rise&&!initial&&!deep&&!early)return;
 const hum=follower.frames.get('Humerus.r');if(!hum)return;
 const c=entry.surface,dirty=new Set();
 let field=primaryBeds.get(c);if(!field){field=makeField(entry,follower,false);primaryBeds.set(c,field);}
 if(rise){
  d.set(.003*(1-turn),0,.003+.0017*central+(.003-.00035*smooth((angle-111)/4)*smooth((120-angle)/3))*turn).applyQuaternion(hum.q).multiplyScalar(rise);
  applyBed(entry,c,field,dirty);
 }
 // Small proximal soft-tissue glide where the previous bed is deliberately inactive.
 if(initial||early){
  let upper=earlyBeds.get(c);if(!upper){upper=makeField(entry,follower,true);earlyBeds.set(c,upper);}
  if(early)d.set(.002*initial+.00285*early,.001*initial+.00055*early,.0026*initial+.00225*early).applyQuaternion(hum.q);
  else d.set(.002,.001,.0026).applyQuaternion(hum.q).multiplyScalar(initial);
  applyBed(entry,c,upper,dirty);
 }
 // The long flexor bed transitions into deeper contact progressively, not at a discrete pose.
 if(deep){
  d.set(.002+.0017*terminal,0,.006*(1-.30*smooth((angle-103)/17))+.0011*terminal).applyQuaternion(hum.q).multiplyScalar(deep);
  applyBed(entry,c,field,dirty);
 }
 for(const part of dirty){part.geometry.attributes.position.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
}
function applyBed(entry,c,field,dirty){
 const {w,edge,bones,g}=field;
 const mag=d.length();g.set(w);
 for(const [f,,mat] of bones)mat.copy(f.o.matrixWorld).invert();
 for(const [k,part] of entry.parts.entries()){
  const a=part.geometry.attributes.position,m=part.mesh.matrixWorld,map=c.maps[k];
  for(let i=0;i<a.count;i++){
   const s=map[i],gain=g[s];if(gain<1e-6||part.pins[i]?.w>.9999)continue;
   pos.fromBufferAttribute(a,i).applyMatrix4(m);out.copy(pos).addScaledVector(d,gain);
   for(const [,bone,mat] of bones){
    a1.copy(out).applyMatrix4(mat);
    if(!bone.tree.box.containsPoint(a1)||!bone.insideLocal(a1))continue;
    a0.copy(pos).applyMatrix4(mat);
    const old=bone.tree.box.containsPoint(a0)&&bone.insideLocal(a0)?bone.distanceLocal(a0):0;
    const limit=Math.max(old,Math.min(.00096,old+.00018));
    if(bone.distanceLocal(a1)<=limit)continue;
    let lo=0,hi=1;
    for(let j=0;j<7;j++){
     const t=(lo+hi)*.5;mid.copy(a0).lerp(a1,t);
     if(bone.insideLocal(mid)&&bone.distanceLocal(mid)>limit)hi=t;else lo=t;
    }
    g[s]=Math.min(g[s],gain*lo);
   }
  }
 }
 // Suppress abrupt differences where the cortex limits one vertex more than its neighbors.
 for(let pass=0;pass<3;pass++)for(const dir of [1,-1])
  for(let i=dir===1?0:g.length-1;i>=0&&i<g.length;i+=dir)
   for(let j=c.starts[i];j<c.starts[i+1];j++)g[i]=Math.min(g[i],g[c.neighbors[j]]+edge[j]/mag);
 for(const [k,part] of entry.parts.entries()){
  const a=part.geometry.attributes.position,m=part.mesh.matrixWorld,map=c.maps[k];
  inverse.copy(m).invert();let moved=false;
  for(let i=0;i<a.count;i++){
   const gain=g[map[i]];if(gain<1e-6)continue;
   pos.fromBufferAttribute(a,i).applyMatrix4(m).addScaledVector(d,gain).applyMatrix4(inverse);
   a.setXYZ(i,pos.x,pos.y,pos.z);moved=true;
  }
  if(moved)dirty.add(part);
 }
}
