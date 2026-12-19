import {Matrix4,Quaternion,Vector3} from 'three';
import {BoneSurface} from './bone-surface.js';
import {HIP_LIGAMENT_ATTACHMENTS} from '../config/muscle-attachments-hip.js';

const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const frame=bone=>{
 bone.updateWorldMatrix(true,false);
 return {bone,restInverse:bone.matrixWorld.clone().invert(),delta:new Matrix4(),q:new Quaternion(),d:new Quaternion(),t:new Vector3()};
};
function refresh(f,scale){
 f.bone.updateWorldMatrix(true,false);f.delta.multiplyMatrices(f.bone.matrixWorld,f.restInverse);
 f.delta.decompose(f.t,f.q,scale);
 f.d.set(f.t.x*.5,f.t.y*.5,f.t.z*.5,0).multiply(f.q);
}
// Each ligament has its own pelvic and femoral attachment neighbourhoods.
// The end collars move exactly with the bone, independently of the free strip.
export function hipLigamentFemoralWeight(station){
 return smooth((station-.13)/.74);
}
function segmentPose(p,origin,insertion,w,out,q,d,qi,v){
 const u=1-w,f=w*(origin.q.dot(insertion.q)<0?-1:1);
 q.set(origin.q.x*u+insertion.q.x*f,origin.q.y*u+insertion.q.y*f,origin.q.z*u+insertion.q.z*f,origin.q.w*u+insertion.q.w*f);
 const n=1/q.length();q.set(n*q.x,n*q.y,n*q.z,n*q.w);
 d.set((origin.d.x*u+insertion.d.x*f)*n,(origin.d.y*u+insertion.d.y*f)*n,(origin.d.z*u+insertion.d.z*f)*n,(origin.d.w*u+insertion.d.w*f)*n).multiply(qi.copy(q).conjugate());
 return out.copy(p).applyQuaternion(q).add(v.set(2*d.x,2*d.y,2*d.z));
}
export class HipLigamentDynamics{
 constructor(){this.clear();}
 clear(){this.entries=[];this.frames=new Map();this.key=null;this.colliders=[];this.report=[];}
 prepare({registered,getMeshes}){
  this.clear();
  for(const [name,def] of Object.entries(HIP_LIGAMENT_ATTACHMENTS)){
   const prox=def.origin[0],dist=def.insertion[0],a=registered.get(prox),b=registered.get(dist);
   if(!a||!b)continue;
   const start=new Vector3(...def.hint.origin),end=new Vector3(...def.hint.insertion),chord=end.clone().sub(start),length2=chord.lengthSq();
   const getFrame=(n,o)=>{if(!this.frames.has(n))this.frames.set(n,frame(o));return this.frames.get(n);};
   const origin=getFrame(prox,a),insertion=getFrame(dist,b);
   for(const mesh of getMeshes(name)){
    mesh.updateWorldMatrix(true,false);const attr=mesh.geometry.getAttribute('position'),rest=[],weights=[];
    for(let i=0;i<attr.count;i++){
     const p=new Vector3().fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld);
     weights.push(hipLigamentFemoralWeight(p.clone().sub(start).dot(chord)/length2));rest.push(p);
    }
    this.entries.push({name,mesh,rest,weights,origin,insertion,version:null});
   }
  }
  for(const [n,f] of this.frames){
   const m=getMeshes(n);if(!m.length)continue;
   try{this.colliders.push({n,s:new BoneSurface(f.bone,m),frame:f});}catch{}
  }
  return this.entries.length;
 }
 update(active,{all=false}={}){
  if(!active){this.key=null;return;}
  if(!this.entries.length)return;
  const v=new Vector3(),p=new Vector3(),local=new Matrix4(),tmp=new Vector3(),q=new Quaternion(),d=new Quaternion(),qi=new Quaternion();
  for(const f of this.frames.values())refresh(f,v);
  const key=[...this.frames.values()].map(f=>f.delta.elements.map(x=>x.toFixed(6)).join(',')).join('|');
  if(key===this.key&&!this.entries.some(e=>(all||e.mesh.visible)&&e.version!==key))return;
  this.key=key;
  for(const c of this.colliders)c.s.refresh();
  const neutral=[...this.frames.values()].every(f=>f.t.lengthSq()<1e-10&&Math.abs(f.q.w)>.9999999);
  this.report=[];
  for(const e of this.entries){
   if(!all&&!e.mesh.visible||e.version===key)continue;
   e.mesh.updateWorldMatrix(true,false);local.copy(e.mesh.matrixWorld).invert();const a=e.mesh.geometry.getAttribute('position');
   let n0=0,n1=0,corrected=0,maxPush=0;
   for(let i=0;i<a.count;i++){
    const rest=e.rest[i],w=e.weights[i];if(w===0)n0++;if(w===1)n1++;
    segmentPose(rest,e.origin,e.insertion,w,p,q,d,qi,v);
    if(!neutral&&w>0&&w<1)for(const c of this.colliders){
     tmp.copy(p).applyMatrix4(c.s.inverse);
     if(!c.s.tree.box.containsPoint(tmp)||!c.s.insideLocal(tmp))continue;
     const base=rest.clone().applyMatrix4(c.frame.restInverse);
     const hit=c.s.nearestLocal(tmp),restOverlap=c.s.insideLocal(base)?c.s.nearestLocal(base).distance:0;
     // A mesh may start slightly inside the bone at its true attachment.
     // Correct only additional penetration, and taper out at both ends.
     const extra=hit.distance-restOverlap;if(extra<.0004||hit.distance<1e-8)continue;
     const bump=Math.min(.018,extra*smooth((extra-.0004)/.0012))*Math.min(1,4*Math.min(w,1-w));
     const outward=hit.point.clone().sub(tmp).normalize().transformDirection(c.s.world);
     p.addScaledVector(outward,bump);corrected++;maxPush=Math.max(maxPush,bump);
    }
    p.applyMatrix4(local);a.setXYZ(i,p.x,p.y,p.z);
   }
   a.needsUpdate=true;e.mesh.geometry.computeVertexNormals();e.mesh.geometry.computeBoundingBox();e.mesh.geometry.computeBoundingSphere();
   e.version=key;this.report.push({name:e.name,originVertices:n0,insertionVertices:n1,corrected,maxPush});
  }
 }
 audit(){return this.report;}
}
