import {Vector3,Matrix3,Matrix4} from 'three';
export const opponensName='Opponens pollicis muscle.r';
export const wristRetinaculumName='Flexor retinaculum of wrist.r';

const form=[-5.677077932399945, -7.080262594447055, 12.072952202246595, -0.35051156813702666, -0.17585438275150694, 0.30699155069405837, 822.3859915851272, 841.9562948031559, -2.866207395236674, 0.626037928137024];

// Only the original surface is moved. One broad origin-to-shaft blend in
// anatomical space, with no replacement topology, section rings or splices.
export function staticOpponensPoint(x,y,z,out){
 const [dx,dy,dz,rx,az,ay,start,end,mx,my]=form;
 const a=x*1000,b=-z*1000,c=y*1000;
 if(c<=start)return out.set(x,y,z);
 let s=Math.min(1,(c-start)/(end-start));s=s*s*(3-2*s);
 const u=a+273,m=4*s*(1-s);
 return out.set((a+s*(dx+rx*u)+m*mx)/1000,(c+s*(dz+az*u))/1000,-(b+s*(dy+ay*u)+m*my)/1000);
}
export class StaticOpponensOrigin{
 constructor(){this.parts=[];this.corrected=false;}
 prepare(meshes){
  this.dispose();
  const p=new Vector3(),w=new Vector3(),q=new Vector3(),sample=new Vector3(),n=new Vector3(),outN=new Vector3();
  const ax=new Vector3(),ay=new Vector3(),az=new Vector3(),c1=new Vector3(),c2=new Vector3(),c3=new Vector3();
  for(const mesh of meshes){
   mesh.updateWorldMatrix(true,false);
   const world=mesh.matrixWorld,inverse=world.clone().invert();
   const raw=mesh.geometry,edited=raw.clone(),a=edited.attributes.position,norm=edited.attributes.normal;
   function local(v,out){
    w.copy(v).applyMatrix4(world);
    return staticOpponensPoint(w.x,w.y,w.z,out).applyMatrix4(inverse);
   }
   for(let i=0;i<a.count;i++){
    p.fromBufferAttribute(a,i);w.copy(p).applyMatrix4(world);
    if(w.y*1000<=form[6])continue;
    local(p,q);a.setXYZ(i,q.x,q.y,q.z);
    // Push forward each original normal with the cofactor of the deformation.
    // This retains the source's smooth shading and vertex splits.
    if(norm){
     const h=.00003;
     local(sample.copy(p).setX(p.x+h),ax).sub(q);
     local(sample.copy(p).setY(p.y+h),ay).sub(q);
     local(sample.copy(p).setZ(p.z+h),az).sub(q);
     n.fromBufferAttribute(norm,i);
     c1.crossVectors(ay,az);c2.crossVectors(az,ax);c3.crossVectors(ax,ay);
     outN.copy(c1).multiplyScalar(n.x).addScaledVector(c2,n.y).addScaledVector(c3,n.z).normalize();
     norm.setXYZ(i,outN.x,outN.y,outN.z);
    }
   }
   a.needsUpdate=true;if(norm)norm.needsUpdate=true;
   edited.computeBoundingBox();edited.computeBoundingSphere();
   this.parts.push({mesh,raw,edited});
  }
 }
 show(corrected){
  if(this.corrected===corrected||!this.parts.length)return false;
  for(const {mesh,raw,edited} of this.parts)mesh.geometry=corrected?edited:raw;
  this.corrected=corrected;return true;
 }
 dispose(){
  for(const {mesh,raw,edited} of this.parts){if(mesh.geometry===edited)mesh.geometry=raw;edited.dispose();}
  this.parts=[];this.corrected=false;
 }
}

// The existing Wrist/Hand motion rig carries trapezium and MC1
// together. Use its exact distal carpal transform, not a new contraction,
// synthetic muscle or a new CMC movement. Keep the generic course running
// unchanged so all surrounding tissues retain their original playback.
export class OpponensWristFollower{
 constructor(){
  this.parts=[];this.frame=null;this.frameInverse=new Matrix4();this.delta=new Matrix4();
  this.local=new Matrix4();this.normal=new Matrix3();this.point=new Vector3();this.version=null;
 }
 prepare(parts,carrier){
  this.dispose();
  if(!carrier)return;
  this.frame=carrier;carrier.updateWorldMatrix(true,false);this.frameInverse.copy(carrier.matrixWorld).invert();
  this.parts=parts.map(({mesh,edited})=>{
   mesh.updateWorldMatrix(true,false);
   return {mesh,rest:edited,restWorld:mesh.matrixWorld.clone(),geometry:edited.clone(),base:null};
  });
 }
 restore(){
  for(const p of this.parts)if(p.base){if(p.mesh.geometry===p.geometry)p.mesh.geometry=p.base;p.base=null;}
 }
 apply(version){
  if(!this.frame||!this.parts.length)return false;
  const changed=this.version!==version;
  if(changed){
   this.frame.updateWorldMatrix(true,false);this.delta.multiplyMatrices(this.frame.matrixWorld,this.frameInverse);
   for(const p of this.parts){
    p.mesh.updateWorldMatrix(true,false);
    const local=this.local.copy(p.mesh.matrixWorld).invert().multiply(this.delta).multiply(p.restWorld);
    const norm=this.normal.getNormalMatrix(local),v=this.point,a=p.geometry.attributes.position,base=p.rest.attributes.position;
    const normals=p.geometry.attributes.normal,restNormals=p.rest.attributes.normal;
    for(let i=0;i<a.count;i++){
     v.fromBufferAttribute(base,i).applyMatrix4(local);a.setXYZ(i,v.x,v.y,v.z);
     if(normals&&restNormals){v.fromBufferAttribute(restNormals,i).applyNormalMatrix(norm);normals.setXYZ(i,v.x,v.y,v.z);}
    }
    a.needsUpdate=true;if(normals)normals.needsUpdate=true;
    p.geometry.computeBoundingBox();p.geometry.computeBoundingSphere();
   }
   this.version=version;
  }
  for(const p of this.parts)if(p.mesh.geometry!==p.geometry){p.base=p.mesh.geometry;p.mesh.geometry=p.geometry;}
  return changed;
 }
 dispose(){
  this.restore();for(const p of this.parts)p.geometry.dispose();
  this.parts=[];this.frame=null;this.version=null;
 }
}
