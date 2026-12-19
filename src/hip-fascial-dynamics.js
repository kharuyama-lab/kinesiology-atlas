import {Matrix4,Quaternion,Vector3} from 'three';
import {HIP_ITB_FRAMES} from '../config/muscle-attachments-hip.js';

const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const femurKneeAbove=.445,tibiaBelow=.411;
// The lateral thigh is carried by the femur; do not expand or shorten this
// passive band to mimic a muscle. Only short junctions around the ends bend.
// Those flexural transition stations are not a tension/strain measure.
export function hipFascialWeights(y){
 const {pelvisFixedAbove,thighCarrierBelow}=HIP_ITB_FRAMES;
 if(y>=pelvisFixedAbove)return [1,0,0];
 if(y>thighCarrierBelow){
  const thigh=smooth((pelvisFixedAbove-y)/(pelvisFixedAbove-thighCarrierBelow));
  return [1-thigh,thigh,0];
 }
 if(y>=femurKneeAbove)return [0,1,0];
 if(y>tibiaBelow){
  const shin=smooth((femurKneeAbove-y)/(femurKneeAbove-tibiaBelow));
  return [0,1-shin,shin];
 }
 return [0,0,1];
}


// C1 longitudinal transport, rigid outside the belly. The integral of the
// acceleration ramps is known, so the fascial junction still meets its target
// exactly and only the middle strip absorbs the available shortening.
export function hipTensorStation(s,L,span,prox=.032,dist=.010){
 if(s<=prox)return s;
 if(s>=L-dist)return span-(L-s);
 const width=L-prox-dist,t=s-prox,ramp=Math.min(.009,width*.2);
 const effective=width-ramp,k=(span-prox-dist-ramp)/effective;
 const integral=x=>x*x*x-.5*x*x*x*x;
 const area=t<ramp?ramp*integral(t/ramp):t>width-ramp?effective-ramp*integral((width-t)/ramp):t-ramp*.5;
 // Analytic derivative is bounded below by k for the atlas motion range.
 return prox+t+(k-1)*area;
}

function node(points,level=0){
 if(!points.length)return null;
 const axis=level%3;
 points.sort((a,b)=>a.p.getComponent(axis)-b.p.getComponent(axis));
 const j=points.length>>1;
 return {axis,ref:points[j],left:node(points.slice(0,j),level+1),right:node(points.slice(j+1),level+1)};
}
function nearest(tree,point,result){
 if(!tree)return;
 const d=tree.ref.p.distanceToSquared(point);
 if(d<result.d){result.d=d;result.ref=tree.ref;}
 const delta=point.getComponent(tree.axis)-tree.ref.p.getComponent(tree.axis);
 nearest(delta<0?tree.left:tree.right,point,result);
 if(delta*delta<result.d)nearest(delta<0?tree.right:tree.left,point,result);
}
const frame=bone=>{
 if(!bone)return null;
 bone.updateWorldMatrix(true,false);
 return {bone,inverse:bone.matrixWorld.clone().invert(),delta:new Matrix4(),q:new Quaternion(),d:new Quaternion(),t:new Vector3()};
};
function applyPose(p,frames,w,out,rotation,dual,inv,t){
 const q0=frames[w[0]>0?0:w[1]>0?1:2].q;
 rotation.set(0,0,0,0);dual.set(0,0,0,0);
 for(let k=0;k<3;k++)if(w[k]){
  const {q,d}=frames[k],f=w[k]*(q.dot(q0)<0?-1:1);
  rotation.set(rotation.x+f*q.x,rotation.y+f*q.y,rotation.z+f*q.z,rotation.w+f*q.w);
  dual.set(dual.x+f*d.x,dual.y+f*d.y,dual.z+f*d.z,dual.w+f*d.w);
 }
 const len=1/rotation.length();
 rotation.set(rotation.x*len,rotation.y*len,rotation.z*len,rotation.w*len);
 dual.set(dual.x*len,dual.y*len,dual.z*len,dual.w*len).multiply(inv.copy(rotation).conjugate());
 return out.copy(p).applyQuaternion(rotation).add(t.set(2*dual.x,2*dual.y,2*dual.z));
}
const tensorFront=p=>smooth((p.z+.023)/.030);
const tensorFade=y=>smooth((.9295-y)/.0455);
const tensorFlexion=q=>smooth(-q.x/.085);
function tensorBandWeights(p,w,femur){
 const lost=w[1]*tensorFront(p)*(1-tensorFade(p.y))*tensorFlexion(femur.q);
 return [w[0]+lost,w[1]-lost,w[2]];
}
function lateralJunctionWrap(src,femur,out){
 const bend=smooth((-femur.q.x-.36)/.46);
 const along=smooth((src.y-.752)/.064)*smooth((.929-src.y)/.072);
 const side=smooth((-.098-src.x)/.030);
 return out.set(-.016,-.003,.005).applyQuaternion(femur.q).multiplyScalar(bend*along*side*tensorFront(src));
}
const TFL_START = new Vector3(-.126,.9295,.034);
const TFL_STOP = new Vector3(-.142,.809,.025);
const TFL_AXIS = TFL_STOP.clone().sub(TFL_START).normalize();
const TFL_LENGTH = TFL_START.distanceTo(TFL_STOP);

// Hip flexion approximation on the atlas. A shorter, nearly straight
// contractile course pulls the anterior origin-side ITB flap with it; the
// base of the long band and the pelvic tendon are not contractile volumes.
function tensorShorteningPose(frames){
 const flex = -2*Math.asin(frames[1].q.x);
 if(flex<=1e-8)return null;
 const mix=.59*smooth(flex/.10);
 const onset=smooth(flex/.10);
 const a=TFL_START.clone().applyMatrix4(frames[0].delta);
 const b=applyPose(TFL_STOP,frames,hipFascialWeights(TFL_STOP.y),new Vector3(),new Quaternion(),new Quaternion(),new Quaternion(),new Vector3());
 b.x-=.009*smooth((flex-.82)/1.10);
 const axis=b.sub(a).normalize();
 const span=TFL_LENGTH*(1-.39*flex/(110*Math.PI/180));
 return {a,axis,span,mix,onset,rotation:new Quaternion().setFromUnitVectors(TFL_AXIS,axis),frames,local:new Vector3(),fixed:new Vector3()};
}
function tensorShorteningPoint(pose,src,out){
 const {a,axis,span,rotation,frames,local,fixed}=pose;
 const s=local.copy(src).sub(TFL_START).dot(TFL_AXIS);
 out.copy(local).addScaledVector(TFL_AXIS,-s).applyQuaternion(rotation).add(a);
 out.addScaledVector(axis,hipTensorStation(s,TFL_LENGTH,span,.005,.007));
 // Keep every modeled true tendon vertex in the source pelvic collar.
 const contractile=smooth((.9295-src.y)/.025);
 return out.lerp(fixed.copy(src).applyMatrix4(frames[0].delta),1-contractile);
}
const BAND_TOP=.795,BAND_LOW=.575;
const BAND_X=-.146,BAND_Z=.018;
const BAND_DOWN=new Vector3(0,-1,0);
const clamp=t=>Math.min(1,Math.max(0,t));
function prepareTensorBand(pose,frames){
 const q=new Quaternion(),d=new Quaternion(),inv=new Quaternion(),t=new Vector3();
 const ref=y=>new Vector3(BAND_X,y,BAND_Z);
 const a=tensorShorteningPoint(pose,ref(BAND_TOP),new Vector3());
 const b=applyPose(ref(BAND_LOW),frames,hipFascialWeights(BAND_LOW),new Vector3(),q,d,inv,t);
 const up=tensorShorteningPoint(pose,ref(BAND_TOP+.003),new Vector3());
 const dirA=a.clone().sub(up).normalize(),dirB=BAND_DOWN.clone().applyQuaternion(frames[1].q);
 const len=a.distanceTo(b);
 const c=a.clone().addScaledVector(dirA,len*.30),e=b.clone().addScaledVector(dirB,-len*.35);
 return {a,b,c,e,dirA,dirB,offset:new Vector3(),endOffset:new Vector3(),axis:new Vector3(),q:new Quaternion(),top:new Vector3()};
}
function tensorBandPoint(field,pose,src,out){
 if(src.y>=BAND_TOP)return tensorShorteningPoint(pose,src,out);
 const {a,b,c,e,dirA,dirB,offset,endOffset,axis,q,top}=field;
 const u=clamp((BAND_TOP-src.y)/(BAND_TOP-BAND_LOW)),w=1-u;
 out.copy(a).multiplyScalar(w*w*w).addScaledVector(c,3*w*w*u).addScaledVector(e,3*w*u*u).addScaledVector(b,u*u*u);
 axis.copy(c).sub(a).multiplyScalar(w*w).addScaledVector(offset.copy(e).sub(c),2*w*u).addScaledVector(offset.copy(b).sub(e),u*u).normalize();
 // Transport the actual top/bottom material sections; the centerline is
 // not allowed to rotate the top strip differently on either side of the seam.
 top.set(src.x,BAND_TOP,src.z);
 tensorShorteningPoint(pose,top,offset).sub(a).applyQuaternion(q.setFromUnitVectors(dirA,axis));
 endOffset.set(src.x-BAND_X,0,src.z-BAND_Z).applyQuaternion(pose.frames[1].q)
  .applyQuaternion(q.setFromUnitVectors(dirB,axis));
 return out.add(offset.lerp(endOffset,smooth(u)));
}
function tensorBranchWeight(src){
 // Leave distal band and deep/posterior fibers independent. Use a long
 // continuous yield in the passive tissue on both sides of the join.
 return smooth((src.z+.078)/.073)*smooth((src.y-.570)/.102)*smooth((.974-src.y)/.025);
}
const attachments={
 'Gluteus maximus muscle.r':{lo:.735,hi:.890,lateral:-.108,exact:.0023,near:.0055},
};
// The gluteus-maximus and TFL insertions do not follow the ITB by taking the
// nearest bone (which loses their common fascial interface). Maintain the
// identified source-mesh contacts and offset to that same strip segment.
export class HipFascialDynamics{
 constructor(){this.clear();}
 clear(){this.band=[];this.contacts=[];this.tfl=[];this.frames=[];this.signature=null;this.active=false;}
 prepare({registered,getMeshes}){
  this.clear();
  this.frames=[HIP_ITB_FRAMES.origin,HIP_ITB_FRAMES.carrier,HIP_ITB_FRAMES.insertion].map(n=>frame(registered.get(n)));
  if(this.frames.some(x=>!x))return false;
  const points=[];
  for(const mesh of getMeshes(HIP_ITB_FRAMES.name)){
   mesh.updateWorldMatrix(true,false);
   const a=mesh.geometry.getAttribute('position'),entry={mesh};
   entry.rest=Array.from({length:a.count},(_,i)=>new Vector3().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld));
   entry.weights=entry.rest.map(p=>hipFascialWeights(p.y));entry.world=entry.rest.map(p=>p.clone());
   for(let i=0;i<entry.rest.length;i++){const p=entry.rest[i];if(p.x<-.107&&p.y>.72&&p.y<.94)points.push({p,entry,i});}
   this.band.push(entry);
  }
  for(const mesh of getMeshes('Tensor fasciae latae.r')){
   mesh.updateWorldMatrix(true,false);const a=mesh.geometry.getAttribute('position');
   this.tfl.push({mesh,rest:Array.from({length:a.count},(_,i)=>new Vector3().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld)),seen:-1});
  }
  const tree=node(points);
  if(tree)for(const [name,{lo,hi,lateral,exact,near}] of Object.entries(attachments)){
   for(const mesh of getMeshes(name)){
    const a=mesh.geometry.getAttribute('position'),pins=[];mesh.updateWorldMatrix(true,false);
    for(let i=0;i<a.count;i++){
     const p=new Vector3().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
     if(p.y<lo||p.y>hi||p.x>lateral)continue;
     const result={d:near*near,ref:null};nearest(tree,p,result);
     if(!result.ref)continue;
     const buffer=Math.min(smooth((p.y-lo)/.012),smooth((hi-p.y)/.018));
     pins.push({i,point:p,weight:buffer*smooth((near-Math.sqrt(result.d))/(near-exact)),owner:result.ref});
    }
    if(pins.length)this.contacts.push({name,mesh,pins,seen:-1});
   }
  }
  return this.band.length>0;
 }
 update(active){
  if(!active){this.active=false;this.signature=null;return;}
  if(!this.band.length)return;
  this.active=true;
  for(const f of this.frames){
   f.bone.updateWorldMatrix(true,false);f.delta.multiplyMatrices(f.bone.matrixWorld,f.inverse);
  }
  const key=this.frames.map(f=>f.delta.elements.map(v=>v.toFixed(6)).join(',')).join('|');
  const changed=this.signature!==key;this.signature=key;
  const q=new Quaternion(),d=new Quaternion(),inv=new Quaternion(),t=new Vector3(),sc=new Vector3();
  const local=new Matrix4(),p=new Vector3(),expected=new Vector3(),pull=new Vector3();
  if(changed){
   for(const f of this.frames){
    f.delta.decompose(f.t,f.q,sc);
    f.d.set(f.t.x*.5,f.t.y*.5,f.t.z*.5,0).multiply(f.q);
   }
   this.tensorPose=this.tfl.length?tensorShorteningPose(this.frames):null;
   const field=this.tensorPose&&prepareTensorBand(this.tensorPose,this.frames);
   for(const e of this.band){
    e.mesh.updateWorldMatrix(true,false);local.copy(e.mesh.matrixWorld).invert();const a=e.mesh.geometry.getAttribute('position');
    for(let i=0;i<a.count;i++){
     const src=e.rest[i],pose=this.tensorPose;
     const femur=this.frames[1],weights=tensorBandWeights(src,e.weights[i],femur);
     applyPose(src,this.frames,weights,e.world[i],q,d,inv,t).add(lateralJunctionWrap(src,femur,pull));
     if(pose){const weight=tensorBranchWeight(src)*pose.mix;
      if(weight>0)e.world[i].lerp(tensorBandPoint(field,pose,src,pull),weight);
     }
     p.copy(e.world[i]).applyMatrix4(local);a.setXYZ(i,p.x,p.y,p.z);
    }
    a.needsUpdate=true;revise(e.mesh.geometry);
   }
  }
  this.updateTensor(changed);
  for(const e of this.contacts){
   const a=e.mesh.geometry.getAttribute('position');if(!e.mesh.visible||!changed&&e.seen===a.version)continue;
   e.mesh.updateWorldMatrix(true,false);local.copy(e.mesh.matrixWorld).invert();
   for(const {i,point,weight,owner} of e.pins){
    applyPose(point,this.frames,owner.entry.weights[owner.i],expected,q,d,inv,t).applyMatrix4(local);
    p.fromBufferAttribute(a,i).lerp(expected,weight);a.setXYZ(i,p.x,p.y,p.z);
   }
   a.needsUpdate=true;e.seen=a.version;revise(e.mesh.geometry);
  }
 }
 updateTensor(changed){
  if(!this.tfl.length||!this.tfl.some(e=>e.mesh.visible&&(changed||e.seen!==e.mesh.geometry.getAttribute('position').version)))return;
  // One longitudinal field for both source mesh primitives. Root collar to
  // TFL/ITB junction, in atlas metres. No independent per-vertex ITB snap.
  const start=new Vector3(-.127,.957,.035),stop=new Vector3(-.142,.809,.025);
  const from=this.frames[0],A=start.clone().applyMatrix4(from.delta);
  const posed=new Vector3(),fq=new Quaternion(),fd=new Quaternion(),fi=new Quaternion(),ft=new Vector3();
  const w=hipFascialWeights(stop.y),D=applyPose(stop,this.frames,w,posed,fq,fd,fi,ft).clone();

  const d=stop.clone().sub(start),L=d.length(),dir=d.clone().normalize(),axis=D.clone().sub(A),span=axis.length();
  const direct=axis.clone().normalize();
  const normal=new Vector3(-1,0,0).addScaledVector(direct,direct.x).normalize();
  const qBase=new Quaternion().setFromUnitVectors(dir,direct);
  const prox=.032,dist=.010;
  const axial=Math.abs(this.frames[1].q.y);
  const rise=Math.min(.010,Math.max(0,(L-span)*.12))+.005*smooth((axial-.10)/.27);
  const tgt=new Vector3(),p=new Vector3(),v=new Vector3(),inv=new Matrix4(),contracted=new Vector3();
  const shortened=this.tensorPose;
  const femur=this.frames[1],baseWrap=new Vector3();
  const sagittal=Math.abs(this.frames[1].q.x);
  const crestClear=new Quaternion().setFromAxisAngle(direct.clone().cross(normal).normalize(),.14*smooth(sagittal/.35));
  for(const e of this.tfl){
   if(!e.mesh.visible)continue;
   e.mesh.updateWorldMatrix(true,false);inv.copy(e.mesh.matrixWorld).invert();const a=e.mesh.geometry.getAttribute('position');
   for(let i=0;i<a.count;i++){
    p.copy(e.rest[i]);const s=p.sub(start).dot(dir);
    const t=(s-prox)/(L-prox-dist);
    const longitudinal=hipTensorStation(s,L,span,prox,dist);
    const blend=Math.max(0,Math.min(1,t)),bow=16*blend*blend*(1-blend)*(1-blend)*rise;
    tgt.copy(p).addScaledVector(dir,-s).applyQuaternion(qBase).add(A);
    tgt.addScaledVector(direct,longitudinal).addScaledVector(normal,bow);
    // The proximal tendon is hip-bone bound in this source model. Transition
    // across the upper belly (not within the tendon) to avoid cutting its edge
    // through the iliac crest during internal rotation.
    const collar=1-smooth((s-prox)/.052);
    const control=Math.max(smooth(axial/.08),smooth(Math.abs(this.frames[1].q.z)/.08));
    if(control*collar>0)tgt.lerp(v.copy(e.rest[i]).applyMatrix4(from.delta),control*collar);
    if(sagittal>0)tgt.lerp(v.copy(tgt).sub(A).applyQuaternion(crestClear).add(A),1-smooth((s-prox)/.048));
    if(shortened){
     const src=e.rest[i],slide=hipFascialWeights(src.y)[1]*tensorFade(src.y);
     applyPose(src,this.frames,[1-slide,slide,0],contracted,fq,fd,fi,ft).add(lateralJunctionWrap(src,femur,baseWrap));
     tgt.lerp(contracted,shortened.onset);
     tgt.lerp(tensorShorteningPoint(shortened,src,contracted),shortened.mix);
    }
    tgt.applyMatrix4(inv);a.setXYZ(i,tgt.x,tgt.y,tgt.z);
   }
   a.needsUpdate=true;e.seen=a.version;revise(e.mesh.geometry);
  }
 }
 audit(){
  return {
   active:this.active,bandVertices:this.band.reduce((n,e)=>n+e.rest.length,0),
   tensorVertices:this.tfl.reduce((n,e)=>n+e.rest.length,0),
   interfaceVertices:this.contacts.map(e=>({name:e.name,total:e.pins.length,exact:e.pins.filter(p=>p.weight>.999).length}))
  };
 }
}
function revise(g){g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();}
