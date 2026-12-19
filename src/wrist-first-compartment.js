import {Quaternion,Vector3} from 'three';

// First dorsal compartment: separate native EPB and APL meshes following
// the same region of the wrist, not the EPL's third-compartment pulley.
// Rest guides below come from the atlas tendon sections. They do not imply
// a precise subject-specific pulley or physiological force/strain.
const R='Radius.r',M='First metacarpal bone.r',P='Proximal phalanx of first finger of hand.r';
const v=(x,y,z)=>new Vector3(x,y,z);
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
// In extension the native APL stays close to the radius farther along the
// first compartment. Delay axial rotation of the free section while keeping
// both bone-fixed ends, the slide and the center curve exactly as before.
export function firstCompartmentTwist(name,t,angle){
 const delay=name==='Abductor pollicis longus.r'&&angle<0?.8*smooth(-angle/.8):0;
 return smooth(t-delay*t*(1-t));
}
const descriptors={
 'Extensor pollicis brevis.r':{
  A:v(-.2784,.8753,.0003),B:v(-.3162,.8194,.0392),
  T:v(-.007,-.010,.005),U:v(-.009,-.010,.007),last:P,clearance:.0025,originFree:.922,junction:.883,excursion:.0035
 },
 'Abductor pollicis longus.r':{
  A:v(-.2822,.878,.0051),B:v(-.2943,.848,.0232),
  T:v(-.005,-.010,.005),U:v(-.005,-.010,.009),last:M,clearance:.0018,originFree:.999,junction:.901,excursion:.0015
 }
};
export function setupFirstCompartment(name,frames){
 const d=descriptors[name];if(!d)return null;
 const radius=frames.get(R),thumb=frames.get(d.last);
 if(!radius||!thumb)return null;
 return {d,radius,thumb};
}
function curve(a,b,d,e,t,scale,out){
 const f=1-t;
 return out.copy(a).multiplyScalar(f*f*(1+2*t)).addScaledVector(b,t*t*(3-2*t))
  .addScaledVector(d,f*f*t*scale).addScaledVector(e,-t*t*f*scale);
}
export function poseFirstCompartment(entry,motion){
 const {d,radius,thumb}=entry.firstWrist;
 const A=d.A.clone().applyMatrix4(radius.delta),B=d.B.clone().applyMatrix4(thumb.delta);
 const T0=d.T.clone().normalize(),U0=d.U.clone().normalize();
 const T=T0.clone().applyQuaternion(radius.q),U=U0.clone().applyQuaternion(thumb.q);
 const len=d.A.distanceTo(d.B),span=A.distanceTo(B),effective=Math.min(len*1.35,Math.max(len*.63,span));
 const q=new Quaternion(),p=new Vector3(),base=new Vector3(),rest=new Vector3(),dorsal=v(-.83,0,-.55).normalize();
 const amount=radius.q.angleTo(thumb.q),rawRatio=Math.min(1,amount/1.13);
 // Register extensor stretch along the free longitudinal belly in
 // sagittal wrist movement only. No hand-tuned deformation for deviation,
 // the native separate paths do that by their ordinary guide transport.
 const turn=thumb.q.clone().multiply(radius.q.clone().invert());
 const angle=motion==='flex'?-2*Math.asin(Math.max(-1,Math.min(1,turn.x))):0;
 const slide=d.excursion*Math.max(-1,Math.min(1,angle/(65*Math.PI/180)));
 for(const part of entry.parts){
  const attr=part.geometry.getAttribute('position'),inv=part.mesh.matrixWorld.clone().invert();
  for(let i=0;i<attr.count;i++){
   const src=part.points[i],pin=part.pins[i],y=src.y;
   if(pin?.w>.9999)p.copy(src).applyMatrix4(pin.frame.delta);
   else if(y>=d.A.y)p.copy(src).applyMatrix4(radius.delta);
   else if(y<=d.B.y)p.copy(src).applyMatrix4(thumb.delta);
   else{
    const t=(d.A.y-y)/(d.A.y-d.B.y);
    curve(d.A,d.B,T0,U0,t,len,rest);curve(A,B,T,U,t,effective,base);
    base.addScaledVector(dorsal,d.clearance*rawRatio*16*t*t*(1-t)*(1-t));
    p.copy(src).sub(rest).applyQuaternion(q.copy(radius.q).slerp(thumb.q,firstCompartmentTwist(entry.name,t,angle))).add(base);
   }
   if(!(pin?.w>.9999)&&y>d.A.y&&y<d.originFree){
    const w=smooth((d.originFree-y)/(d.originFree-d.junction))*smooth((y-d.A.y)/(d.junction-d.A.y));
    p.addScaledVector(T,slide*w);
   }
   p.applyMatrix4(inv);attr.setXYZ(i,p.x,p.y,p.z);
  }
  attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
 }
}
