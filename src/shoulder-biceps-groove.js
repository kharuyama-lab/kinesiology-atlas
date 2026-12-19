import {Matrix4,Quaternion,Vector3} from 'three';
export const shoulderBiceps='Long head of biceps brachii.r';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{const t=clamp(x);return t*t*(3-2*t);};
// Native longitudinal cross-section centers (neutral atlas metres), traced
// from the superior glenoid turn onto the intertubercular sulcus. The
// groove carries the route transversely; tendon material can still glide.
// Lamplot et al., PMID 33110926, describes passive shoulder excursion.
const positions=[
 [-.1427,1.396,-.039],[-.147,1.3985,-.0335],[-.1525,1.4023,-.0254],
 [-.158,1.4046,-.0187],[-.164,1.4056,-.0139],[-.17,1.4034,-.0124],
 [-.176,1.3985,-.0091],[-.1817,1.3942,-.0084],[-.183,1.385,-.0104],
 [-.1836,1.375,-.0108],[-.1838,1.366,-.0111],[-.1835,1.352,-.0132],
 [-.182,1.339,-.0146],[-.184,1.329,-.0141],[-.1847,1.319,-.0133],[-.184,1.306,-.014],[-.190,1.282,-.017]
].map(p=>new Vector3(...p));
const length=[0];for(let j=1;j<positions.length;j++)length.push(length[j-1]+positions[j].distanceTo(positions[j-1]));
function station(p){
 let best=null;
 const v=new Vector3(),q=new Vector3(),e=new Vector3();
 for(let j=0;j<positions.length-1;j++){
  const a=positions[j],b=positions[j+1];e.copy(b).sub(a);
  const t=clamp(v.copy(p).sub(a).dot(e)/e.lengthSq()),at=q.copy(a).lerp(b,t),d=at.distanceToSquared(p);
  if(!best||d<best.d)best={j,t,d,o:p.clone().sub(at)};
 }
 return best;
}
function tan(points,j,out){return out.copy(points[Math.min(j+1,points.length-1)]).sub(points[Math.max(0,j-1)]).normalize();}
export function setupShoulderBiceps(entry,follower){
 const hum=follower.frames.get('Humerus.r'),scap=follower.frames.get('Scapula.r');
 if(!hum||!scap)return null;
 const pick=entry.parts.map(part=>({part,rows:part.points.map((p,i)=>p.y>1.233&&part.pins[i]?.w!==1?station(p):null)}));
 const humeralSurface=follower.surface('Humerus.r');
 const sourceToHumerus=hum.o.matrixWorld.clone().invert();
 const sourceClearance=humeralSurface?positions.map(p=>humeralSurface.nearestLocal(p.clone().applyMatrix4(sourceToHumerus)).distance):[];
 return {hum,scap,pick,sourceClearance,cortex:[['Humerus.r',hum],['Scapula.r',scap]].map(([name,frame])=>({frame,surface:follower.surface(name)})).filter(x=>x.surface)};
}
export function shoulderBicepsMotion(key){
 if(!key?.startsWith('shoulder|'))return null;
 const [,motion,x]=key.split('|'),angle=Number(x);
 return (motion==='flex'||motion==='abd'||motion==='rot')&&Number.isFinite(angle)&&angle!==0?{motion,angle}:null;
}
export function poseShoulderBiceps(entry,key){
 const bind=entry.shoulderBiceps,pose=bind&&shoulderBicepsMotion(key);
 if(!pose)return;
 const {motion,angle}=pose;
 const {hum,scap,pick,cortex}=bind,phase=ease(Math.abs(angle)/20);
 const points=[],frames=[],v=new Vector3(),p=new Vector3(),out=new Vector3(),c=new Vector3(),q=new Vector3(),d=new Vector3(),u=new Vector3(),s=new Vector3(),tmp=new Quaternion(),inv=new Matrix4();
 const start=positions[0].clone().applyMatrix4(scap.delta),end=positions[7].clone().applyMatrix4(hum.delta);
 // Return the native transverse curve at rest. Length change of each
 // free section is carried gradually by the musculotendinous junction.
 for(let j=0;j<positions.length;j++){
  const a=positions[j];
  if(j>=7){points.push(a.clone().applyMatrix4(hum.delta));continue;}
  const t=length[j]/length[7];
  const correction=a.clone().sub(v.copy(positions[0]).lerp(positions[7],t));
  tmp.copy(scap.q).slerp(hum.q,ease(t));
  points.push(start.clone().lerp(end,t).add(correction.applyQuaternion(tmp)));
 }
 const bones=cortex.map(b=>({...b,inverse:b.frame.o.matrixWorld.clone().invert()}));
 // Resolve the free tendon center—not individual skin vertices—on the
 // exterior. Fixed glenoid and true groove stations are never displaced.
 for(let j=1;j<7;j++){
  for(const {frame,surface,inverse} of bones){
   q.copy(points[j]).applyMatrix4(inverse);
   if(surface.tree.box.distanceToPoint(q)>.004)continue;
   const h=surface.nearestLocal(q);if(h.distance>.0025&&!surface.insideLocal(q))continue;
   h.triangle.getNormal(d).multiplyScalar(surface.normalSign);
   v.copy(h.point).addScaledVector(d,.0026).applyMatrix4(frame.o.matrixWorld);
   points[j].lerp(v,.86);
  }
 }
 for(let pass=0;pass<2;pass++)for(let j=1;j<7;j++)points[j].lerp(v.copy(points[j-1]).lerp(points[j+1],.5),.15);
 // Close the extra separation of the proximal groove entry as the
 // shoulder elevates. The glenoid-side turn and the fixed humeral
 // guide are left intact: only appose the segment between them.
 const collar=points.map(()=>new Vector3());
 if(angle>0&&['flex','abd'].includes(motion)){
  const bone=bones.find(b=>b.frame===hum);
  if(bone)for(let j=2;j<=7;j++){
   const {surface,inverse,frame}=bone;
   q.copy(points[j]).applyMatrix4(inverse);
   const h=surface.nearestLocal(q);
   const n=[.16,.93,.96,.93,.70,.22][j-2]*phase;
   const target=Math.max(.0029,Math.min(.005,bind.sourceClearance[j]+.00025));
   if(h.distance>target&&!surface.insideLocal(q)){
    c.copy(h.point).sub(q).normalize();
    q.addScaledVector(c,Math.min(.013,h.distance-target)*n);
    collar[j].copy(q.applyMatrix4(frame.o.matrixWorld)).sub(points[j]);
   }
  }
 }
 bind.collar=collar;
 for(let j=0;j<positions.length;j++){
  const base=scap.q.clone().slerp(hum.q,ease(length[j]/length[7]));
  frames.push(new Quaternion().setFromUnitVectors(tan(positions,j,u).applyQuaternion(base),tan(points,j,s)).multiply(base));
 }
 const slide=motion==='flex'?Math.sin(angle*Math.PI/180)*.005:0;
 for(const {part,rows} of pick){
  const attr=part.geometry.attributes.position,m=part.mesh.matrixWorld;inv.copy(m).invert();let dirty=false;
  for(let i=0;i<rows.length;i++){
   const r=rows[i],pin=part.pins[i],rest=part.points[i];if(!r||pin?.w>.9999)continue;
   const weight=phase*ease((rest.y-1.233)/.085)*(1-(pin?.w||0));if(weight<1e-6)continue;
   const {j,t,o}=r;tmp.copy(frames[j]).slerp(frames[j+1],t);
   out.copy(o).applyQuaternion(tmp).add(c.copy(points[j]).lerp(points[j+1],t));
   if(j<4)out.lerp(c.copy(rest).applyMatrix4(scap.delta),ease((rest.x+.1515)/.006));
   if(j>=8)out.copy(rest).applyMatrix4(hum.delta);
   else if(j===7)out.lerp(c.copy(rest).applyMatrix4(hum.delta),ease(t));
   if(j>=7)out.addScaledVector(d.set(0,1,0).applyQuaternion(hum.q),slide*ease((rest.y-1.291)/.033)*ease((1.403-rest.y)/.016));
   p.fromBufferAttribute(attr,i).applyMatrix4(m).lerp(out,weight);
   if(motion==='rot'&&angle< -24){
    const wrap=ease((-angle-24)/18)*ease((rest.y-1.223)/.020)*ease((1.273-rest.y)/.023)*ease((-rest.x-.198)/.018);
    p.addScaledVector(d.set(-.64,.02,.77).applyQuaternion(hum.q),wrap*.0048*(1-(pin?.w||0)));
   }else if(motion==='flex'&&angle< -20){
    const cap=ease((-angle-20)/14)*ease((rest.y-1.392)/.010)*ease((-.151-rest.x)/.011)*ease((rest.x+.177)/.009);
    p.addScaledVector(d.set(0,1,.16).applyQuaternion(hum.q),cap*.0015*(1-(pin?.w||0)));
   }
   p.applyMatrix4(inv);
   attr.setXYZ(i,p.x,p.y,p.z);dirty=true;
  }
  if(dirty){attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}

// Apply the new collar after the original deltoid mantle has been posed,
// so deep tendon apposition cannot indirectly move any other tissue.
export function settleProximalBicepsTendon(entry,key){
 const bind=entry.shoulderBiceps,pose=bind&&shoulderBicepsMotion(key),collar=bind?.collar;
 if(!pose||pose.angle<=0||pose.motion==='rot'||!collar?.some(v=>v.lengthSq()>1e-10))return;
 const p=new Vector3(),offset=new Vector3(),u=new Vector3(),v=new Vector3(),inv=new Matrix4();
 for(const {part,rows} of bind.pick){
  const attr=part.geometry.attributes.position,m=part.mesh.matrixWorld;
  inv.copy(m).invert();let changed=false;
  for(let i=0;i<rows.length;i++){
   const r=rows[i],pin=part.pins[i];if(!r||r.j<1||r.j>7||pin?.w>.9999)continue;
   const j=r.j,t=r.t,t2=t*t,t3=t2*t;
   const a=collar[j],b=collar[j+1],before=collar[Math.max(0,j-1)],after=collar[j+2];
   u.copy(b).sub(before).multiplyScalar(.5);
   v.copy(after).sub(a).multiplyScalar(.5);
   offset.copy(a).multiplyScalar(2*t3-3*t2+1).addScaledVector(u,t3-2*t2+t)
    .addScaledVector(b,3*t2-2*t3).addScaledVector(v,t3-t2);
   if(offset.lengthSq()<1e-10)continue;
   p.fromBufferAttribute(attr,i).applyMatrix4(m).addScaledVector(offset,1-(pin?.w||0)).applyMatrix4(inv);
   attr.setXYZ(i,p.x,p.y,p.z);changed=true;
  }
  if(changed){attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}
