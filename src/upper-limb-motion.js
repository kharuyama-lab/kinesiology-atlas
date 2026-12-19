import {Box3, Group, Matrix4, Quaternion, Vector3} from 'three';
import {upperMotions} from '../config/upper-limb.js';
import {shoulderGirdleElevation} from './shoulder-girdle-elevation.js';

const V=(x,y,z)=>new Vector3(x,y,z),Q=()=>new Quaternion();
const degrees=Math.PI/180;
const x=V(-1,0,0),y=V(0,1,0),z=V(0,0,-1);
const turn=(axis,angle)=>Q().setFromAxisAngle(axis,angle*degrees);
const clamp=(t,lo=0,hi=1)=>Math.max(lo,Math.min(hi,t));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const digits=['first','second','third','fourth','fifth'];
const met=d=>d[0].toUpperCase()+d.slice(1)+' metacarpal bone.r';
const ph=(level,d)=>level+' phalanx of '+d+' finger of hand.r';
const carpalA=['Scaphoid','Lunate','Triquetrum','Pisiform'].map(n=>n+' bone.r');
const carpalB=['Trapezium','Trapezoid','Capitate','Hamate'].map(n=>n+' bone.r');
const carpal=[...carpalA,...carpalB];
const clav='Clavicle.r',scap='Scapula.r',hum='Humerus.r',rad='Radius.r',uln='Ulna.r',sternum='Manubrium of sternum',mid='Body of sternum';
const clavAxisP=V(-.01666,1.39948,.03947),acP=V(-.15085,1.41547,-.03835),ghP=V(-.16029,1.38687,-.03005);
// Fitted medially facing proximal humeral surface of the pinned atlas mesh.
const abductionHeadCenter=V(-.16752,1.38266,-.02683);
const elbowM=V(-.208,1.099,-.034),elbowL=V(-.237,1.105,-.037);
const rHead=V(-.238,1.088,-.031),uFovea=V(-.246,.864,.014);
const wristP=V(-.264,.850,.019);
const fingerNames=digits.flatMap(d=>[met(d),ph('Proximal',d),ph('Middle',d),ph('Distal',d)]);
const hand=[...carpal,...fingerNames],limb=[clav,scap,hum,rad,uln,...hand];
const thorax=[sternum,mid,'Vertebra C7','Vertebra T1','Vertebra T3','Vertebra T7','Vertebra T12','Second rib.r','Fourth rib.r','Sixth rib.r'];

export function upperPose(region,kind,value){
 const motion=upperMotions[region]?.find(m=>m.id===kind);
 const v=motion&&Number.isFinite(value)?clamp(value,motion.min,motion.max):0;
 const rot={clavicle:Q(),scapula:Q(),humerus:Q(),elbow:Q(),radius:Q(),proximalCarpal:Q(),distalCarpal:Q(),fingers:0};
 let elevation=0,retraction=0,posteriorClavicle=0,up=0,tilt=0,scapProtract=0,surfaceAxis=0;
 if(region==='scapularGirdle'){
  if(kind==='scapTilt'){elevation=v;up=.48*v;tilt=.18*v;}
  if(kind==='scapGlide'){retraction=-v;scapProtract=1.12*v;tilt=-.12*v;}
  if(kind==='scapRotate'){up=v;const t=v/48;elevation=6*t;retraction=10*t;posteriorClavicle=28*t;tilt=16*t;}
 }
 if(region==='shoulder'){
  if(kind==='flex'||kind==='abd'){
   const t=clamp((v-25)/125);
   const girdle=shoulderGirdleElevation(kind,v);
   if(girdle)[elevation,retraction,posteriorClavicle,scapProtract,up,tilt,surfaceAxis]=girdle;
   rot.humerus.copy(turn(kind==='flex'?x:z,v));
   if(kind==='abd')rot.humerus.multiply(turn(V(0,-1,0),32*t));
  }
  if(kind==='rot'){const axis=V(-.062,-.278,-.004).normalize();rot.humerus.copy(turn(axis,v));rot.elbow.copy(turn(elbowL.clone().sub(elbowM).normalize(),80));}
 }
 if(region==='shoulder'||region==='scapularGirdle'){
  rot.clavicle.copy(turn(y,-retraction)).multiply(turn(z,elevation))
   .multiply(turn(acP.clone().sub(clavAxisP).normalize(),posteriorClavicle));
  const scapularWorld=surfaceAxis===0
   ?turn(y,scapProtract).multiply(turn(x,tilt)).multiply(turn(z,up))
   :turn(y,scapProtract+surfaceAxis).multiply(turn(z,up))
      .multiply(turn(x,tilt)).multiply(turn(y,-surfaceAxis));
  rot.scapula.copy(rot.clavicle).invert().multiply(scapularWorld);
  if(region==='shoulder')rot.humerus.premultiply(scapularWorld.invert());
 }
 if(region==='elbow'){
  if(kind==='flex')rot.elbow.copy(turn(elbowL.clone().sub(elbowM).normalize(),v));
  // Keep the reference ulna still. The radius, including its head, turns
  // about the line to the distal ulnar head; the hand follows the radius.
  if(kind==='forearm')rot.radius.copy(turn(uFovea.clone().sub(rHead).normalize(),-v));
 }
 if(region==='wristHand'){
  const distal=V(-.0055,-.0386,.0057).normalize();
  const radial=V(-.0256,.00975,-.0025).addScaledVector(distal,-V(-.0256,.00975,-.0025).dot(distal)).normalize();
  const palmar=radial.clone().cross(distal).normalize(),axis=kind==='deviation'?palmar:radial;
  if(kind==='flex'||kind==='deviation'){
   const proximalShare=kind==='flex'?(v>=0?.47:.56):.30;
   rot.proximalCarpal.copy(turn(axis,v*proximalShare));
   if(kind==='deviation')rot.proximalCarpal.multiply(turn(radial,-.25*v));
   rot.distalCarpal.copy(rot.proximalCarpal).invert().multiply(turn(axis,v));
  }
  if(kind==='grasp')rot.fingers=v;
 }
 return rot;
}

function buildTree(points,depth=0){
 if(!points.length)return null;
 const axis=depth%3;
 points.sort((a,b)=>a.getComponent(axis)-b.getComponent(axis));
 const i=points.length>>1;
 return {point:points[i],axis,left:buildTree(points.slice(0,i),depth+1),right:buildTree(points.slice(i+1),depth+1)};
}
function nearest(node,p,best=Infinity){
 if(!node)return best;
 const a=node.axis,d=p.getComponent(a)-node.point.getComponent(a);
 best=Math.min(best,node.point.distanceToSquared(p));
 best=nearest(d<0?node.left:node.right,p,best);
 return d*d<best?nearest(d<0?node.right:node.left,p,best):best;
}
function cloud(meshes,limit=1300){
 const result=[];
 for(const m of meshes){
  m.updateWorldMatrix(true,false);
  const a=m.geometry.getAttribute('position'),step=Math.max(1,Math.ceil(a.count/limit));
  for(let i=0;i<a.count;i+=step)result.push(new Vector3().fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld));
 }
 return result;
}
const center=points=>points.reduce((sum,p)=>sum.add(p),V(0,0,0)).divideScalar(points.length||1);
function digitPivot(a,b){
 if(!a?.length||!b?.length)return null;
 const ca=center(a),cb=center(b),axis=cb.clone().sub(ca).normalize();
 const cap=(points,origin,direction)=>{
  const sorted=points.map(p=>[p.clone().sub(origin).dot(direction),p]).sort((l,r)=>r[0]-l[0]);
  return center(sorted.slice(0,Math.max(4,Math.ceil(sorted.length*.16))).map(x=>x[1]));
 };
 const pivot=cap(a,ca,axis).lerp(cap(b,cb,axis.clone().negate()),.5);
 return {pivot,direction:axis,axis:V(-1,0,0).addScaledVector(axis,axis.x).normalize()};
}
function requestedBones(name){
 if(/sternoclavicular|Interclavicular/.test(name))return [sternum,clav];
 if(/acromioclavicular|Conoid ligament|Trapezoid ligament/.test(name))return [clav,scap];
 if(/Glenoid labrum/.test(name))return [scap];
 if(/glenohumeral|Coracohumeral/.test(name))return [scap,hum];
 if(/Transverse humeral/.test(name))return [hum];
 if(/Annular ligament/.test(name))return [uln];
 if(/^Radial collateral ligament\.r/.test(name))return [hum,uln];
 if(/^Ulnar collateral ligament\.r/.test(name))return [hum,uln];
 if(/radio-ulnar/.test(name))return [uln,rad];
 if(/radiocarpal|Radial collateral ligament of wrist/.test(name))return [rad,...carpalA];
 if(/Radioscaphocapitate/.test(name))return [rad,carpalA[0],carpalB[2]];
 if(/Ulnar collateral ligament of wrist|Ulnotriquetral|Ulnolunate|Ulnocapitate/.test(name))return [uln,carpalA[1],carpalA[2],carpalB[2]];
 if(/Pisotriquetral/.test(name))return [carpalA[3],carpalA[2]];
 if(/Radiate carpal/.test(name))return carpal;
 if(/Rhomboid|Levator scapulae|Serratus anterior|Pectoralis minor/.test(name))return [...thorax,scap];
 if(/trapezius/i.test(name))return [...thorax,scap,clav];
 if(/Subclavius/.test(name))return [sternum,'First rib.r',clav];
 if(/Latissimus|pectoral.*major/i.test(name))return [...thorax,clav,hum];
 if(/Clavicular part of deltoid/.test(name))return [clav,hum];
 if(/deltoid|Supraspinatus|Infraspinatus|Subscapularis|Teres |Coracobrachialis/.test(name))return [scap,hum];
 if(/head of biceps brachii/.test(name))return [scap,rad,hum];
 if(/Long head of triceps brachii/.test(name))return [scap,hum,uln];
 if(/triceps|Brachialis|Anconeus/.test(name))return [hum,uln];
 if(/Brachioradialis/.test(name))return [hum,rad];
 if(/pronator teres|Supinator/i.test(name))return [hum,uln,rad];
 if(/Pronator quadratus/.test(name))return [uln,rad];
 if(/carpi radialis|Palmaris longus/.test(name))return [hum,rad,...carpal,...digits.slice(1,3).map(met)];
 if(/carpi ulnaris/.test(name))return [hum,uln,carpalA[3],carpalB[1],met('fifth')];
 if(/interossei|Lumbrical/.test(name))return fingerNames;
 if(/pollicis|pollicis brevis/.test(name))return [uln,rad,carpalB[0],met('first'),ph('Proximal','first'),ph('Distal','first')];
 if(/digiti minimi/.test(name))return [hum,uln,carpalB[1],met('fifth'),ph('Proximal','fifth'),ph('Middle','fifth'),ph('Distal','fifth')];
 if(/digitorum|indicis/.test(name))return [hum,uln,rad,...fingerNames.filter(n=>!/first/i.test(n))];
 return limb;
}
function fingerLigamentPair(name,p,joints){
 const level=name.includes('metacarpophalangeal')?'mp':null;
 let best=null,d=Infinity;
 for(const j of joints)if(level?j.level===level:j.level!=='mp'){
  const q=p.distanceToSquared(j.pivot);if(q<d){d=q;best=j;}
 }
 return best?[best.before,best.after]:null;
}
function boneFrame(obj){
 obj.updateWorldMatrix(true,false);
 return {obj,inv:obj.matrixWorld.clone().invert(),q:Q(),d:Q(),matrix:new Matrix4(),translation:V(0,0,0)};
}
function refreshFrame(f){
 f.obj.updateWorldMatrix(true,false);f.matrix.multiplyMatrices(f.obj.matrixWorld,f.inv);
 f.matrix.decompose(f.translation,f.q, V(1,1,1));
 f.d.set(f.translation.x*.5,f.translation.y*.5,f.translation.z*.5,0).multiply(f.q);
}
function skin(point,a,b,w,q,d,t,inv){
 const sign=a.q.dot(b.q)<0?-1:1,h=1-w,j=w*sign;
 q.set(a.q.x*h+b.q.x*j,a.q.y*h+b.q.y*j,a.q.z*h+b.q.z*j,a.q.w*h+b.q.w*j);
 const n=1/Math.hypot(q.x,q.y,q.z,q.w);
 q.set(q.x*n,q.y*n,q.z*n,q.w*n);
 d.set((a.d.x*h+b.d.x*j)*n,(a.d.y*h+b.d.y*j)*n,(a.d.z*h+b.d.z*j)*n,(a.d.w*h+b.d.w*j)*n);
 d.multiply(inv.copy(q).conjugate());t.set(2*d.x,2*d.y,2*d.z);point.applyQuaternion(q).add(t);
}

export class UpperLimbArticulation{
 constructor(scene,{visibleLigamentsOnly=false}={}){this.scene=scene;this.visibleLigamentsOnly=visibleLigamentsOnly;this.groups={};this.parents=new Map();this.bindings=new Map();this.frames=new Map();this.samples=new Map();this.entriesByRegion=new Map();this.digitJoints=[];this.poseKey=null;this.active=null;this.ready=false;}
 clear(){
  this.restore();
  if(this.groups.humerus&&this.humeralRestPosition)this.groups.humerus.position.copy(this.humeralRestPosition);
  for(const group of Object.values(this.groups))group.quaternion.identity();
  for(const j of this.digitJoints)j.group.quaternion.identity();
  this.scene.updateMatrixWorld(true);
  for(const [obj,parent] of this.parents)if(obj.parent&&parent)parent.attach(obj);
  for(const group of Object.values(this.groups))group.removeFromParent();
  for(const entry of this.bindings.values())entry.geometry.dispose();
  this.groups={};this.parents.clear();this.bindings.clear();this.frames.clear();this.samples.clear();this.entriesByRegion.clear();this.digitJoints=[];this.poseKey=null;this.active=null;this.ready=false;
 }
 group(parent,point){
  const g=new Group();g.position.copy(point);this.scene.add(g);parent.attach(g);return g;
 }
 attach(g,name){
  const obj=this.data.registered.get(name);
  if(obj){this.parents.set(obj,obj.parent);g.attach(obj);}
 }
 prepare(data){
  this.clear();this.data=data;
  const parent=data.registered.get(clav)?.parent;
  if(!parent||[scap,hum,rad,uln,...carpalA,carpalB[2]].some(k=>!data.registered.has(k)))return;
  const g=this.groups;
  g.clavicle=this.group(parent,clavAxisP);this.attach(g.clavicle,clav);
  g.scapula=this.group(g.clavicle,acP);this.attach(g.scapula,scap);
  g.humerus=this.group(g.scapula,ghP);this.humeralRestPosition=g.humerus.position.clone();this.attach(g.humerus,hum);
  g.elbow=this.group(g.humerus,elbowM.clone().lerp(elbowL,.5));this.attach(g.elbow,uln);
  g.radius=this.group(g.elbow,rHead);this.attach(g.radius,rad);
  g.proximalCarpal=this.group(g.radius,wristP);for(const n of carpalA)this.attach(g.proximalCarpal,n);
  g.distalCarpal=this.group(g.proximalCarpal,wristP);for(const n of [...carpalB,...digits.map(met)])this.attach(g.distalCarpal,n);
  for(const digit of digits){
   let parent=g.distalCarpal,before=met(digit);
   for(const [level,after] of [['mp',ph('Proximal',digit)],...(digit==='first'?[]:[['pip',ph('Middle',digit)]]),[digit==='first'?'ip':'dip',ph('Distal',digit)]]){
    const joint=digitPivot(this.points(before),this.points(after));if(!joint)continue;
    if(digit==='first'){const palm=center(this.points(met('fifth'))).sub(joint.pivot);joint.axis.copy(joint.direction).cross(palm).normalize();}
    const group=this.group(parent,joint.pivot);this.attach(group,after);
    this.digitJoints.push({...joint,level,digit,before,after,group});
    parent=group;before=after;
   }
  }
  this.scene.updateMatrixWorld(true);
  for(const n of [...limb,...thorax,'First rib.r']){const obj=data.registered.get(n);if(obj){this.frames.set(n,boneFrame(obj));this.points(n);}}
  this.ready=true;
 }
 points(name){
  let e=this.samples.get(name);
  if(!e){e={points:cloud(this.data.getMeshes(name))};this.samples.set(name,e);}
  return e.points;
 }
 tree(name){
  const p=this.points(name),e=this.samples.get(name);
  return e.tree??=buildTree(p.slice());
 }
 bind(name,mesh){
  let entry=this.bindings.get(mesh);if(entry)return entry;
  const original=mesh.geometry,geometry=original.clone(),positions=original.getAttribute('position');
  const world=new Float32Array(positions.count*3),weights=new Float32Array(positions.count);
  const first=[],second=[],p=V(0,0,0);
  mesh.updateWorldMatrix(true,false);
  const valid=requestedBones(name).filter(n=>this.frames.has(n));
  const finger=/interphalangeal ligaments|metacarpophalangeal ligaments/.test(name);
  for(let i=0;i<positions.count;i++){
   p.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);p.toArray(world,i*3);
   const names=finger?fingerLigamentPair(name,p,this.digitJoints)||valid:valid;
   let a=null,b=null,da=Infinity,db=Infinity;
   for(const n of names){const d=nearest(this.tree(n),p);if(d<da){b=a;db=da;a=n;da=d;}else if(d<db){b=n;db=d;}}
   first.push(this.frames.get(a));second.push(this.frames.get(b||a));
   if(a&&b){
    const d1=Math.sqrt(da),d2=Math.sqrt(db),ratio=d1/Math.max(1e-8,d1+d2);
    // Sharper blending next to the attachment footprints; mid-substance
    // moves gradually. This is a surface follower, not a strain model.
    const edge=.19;
    weights[i]=smooth((ratio-edge)/(1-2*edge));
   }
  }
  entry={name,mesh,original,geometry,world,weights,first,second,version:null};this.bindings.set(mesh,entry);return entry;
 }
 regionEntries(region){
  let entries=this.entriesByRegion.get(region);
  if(entries)return entries;
  entries=[];
  for(const [name,,kind,tags] of this.data.tissues){
   if(!tags.split(' ').includes(region)||!name.endsWith('.r')||kind!=='ligament')continue;
   for(const mesh of this.data.getMeshes(name)){const e=this.bind(name,mesh);if(e.first.some(Boolean))entries.push(e);}
  }
  this.entriesByRegion.set(region,entries);return entries;
 }
 restore(){
  if(this.active)for(const e of this.entriesByRegion.get(this.active)||[])e.mesh.geometry=e.original;
 }
 apply(region,kind,value){
  if(!this.ready)return;
  const next=upperMotions[region]?region:null,key=next?next+'|'+kind+'|'+value:'rest';
  if(key===this.poseKey)return;
  if(next!==this.active){
   this.restore();
   this.active=next;
   if(next)for(const e of this.regionEntries(next))e.mesh.geometry=e.geometry;
  }
  this.poseKey=key;
  const pose=upperPose(next,kind,value);
  for(const [name,group] of Object.entries(this.groups))group.quaternion.copy(pose[name]);
  // Keep the calibrated base frame for every other focus and motion.
  // Rotating around a displaced center adds (I-R) delta in scapular
  // coordinates. Fade the correction in from rest; never detach tissues.
  const humeral=this.groups.humerus;
  humeral.position.copy(this.humeralRestPosition);
  if(next==='shoulder'&&kind==='abd'&&Number.isFinite(value)){
   const offset=abductionHeadCenter.clone().sub(ghP).multiplyScalar(smooth((value-24)/52));
   humeral.position.add(offset).sub(offset.clone().applyQuaternion(pose.humerus));
  }
  for(const j of this.digitJoints){
   const f=j.digit==='first'?(j.level==='mp'?.38:.52):j.level==='mp'?.84:j.level==='pip'?1:.76;
   j.group.quaternion.setFromAxisAngle(j.axis,pose.fingers*f*degrees);
  }
  // Only the clavicle hierarchy changed during the upper-limb pose.
  // Unchanged attachment frames and hidden ligament meshes can wait.
  if(this.visibleLigamentsOnly)this.groups.clavicle.updateWorldMatrix(true,true);
  else this.scene.updateMatrixWorld(true);
  if(!next)return;
  for(const f of this.frames.values())refreshFrame(f);this.refreshVisibility();
 }
 refreshVisibility(){
  if(!this.active)return;
  const p=V(0,0,0),q=Q(),d=Q(),t=V(0,0,0),qi=Q(),local=new Matrix4();
  for(const e of this.regionEntries(this.active)){
   if(e.version===this.poseKey||this.visibleLigamentsOnly&&!e.mesh.visible)continue;
   e.version=this.poseKey;local.copy(e.mesh.matrixWorld).invert();const a=e.geometry.getAttribute('position');
   for(let i=0;i<a.count;i++){
    p.fromArray(e.world,i*3);
    if(e.first[i])skin(p,e.first[i],e.second[i],e.weights[i],q,d,t,qi);
    p.applyMatrix4(local);a.setXYZ(i,p.x,p.y,p.z);
   }
   a.needsUpdate=true;e.geometry.computeVertexNormals();e.geometry.computeBoundingBox();e.geometry.computeBoundingSphere();
  }
 }
 snapshot(){
  const bones=Object.fromEntries(limb.map(n=>[n,this.data?.registered.get(n)?.matrixWorld.toArray()]));
  const ligaments=(this.entriesByRegion.get(this.active)||[]).map(e=>{
   const attr=e.geometry.getAttribute('position'),m=e.mesh.matrixWorld,p=V(0,0,0);
   const positions=Array.from({length:attr.count},(_,i)=>p.fromBufferAttribute(attr,i).applyMatrix4(m).toArray());
   return {name:e.name,visible:e.mesh.visible,opacity:e.mesh.material.opacity,positions};
  });
  return {ready:this.ready,region:this.active,bones,ligaments,digitJoints:this.digitJoints.map(j=>[j.digit,j.level,j.group.quaternion.toArray()])};
 }
}
