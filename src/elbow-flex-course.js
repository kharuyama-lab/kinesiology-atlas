import {Matrix4,Vector3,Quaternion} from 'three';
const H='Humerus.r',U='Ulna.r',R='Radius.r';
export const BR='Brachioradialis muscle.r';
const anteriorElbow=new Set(['Long head of biceps brachii.r','Short head of biceps brachii.r','Brachialis muscle.r']);
// Source-space transition starts on humerus and ends on the forearm shaft.
const groups={
 'Long head of triceps brachii.r':[1.225,1.093],
 'Lateral head of triceps brachii.r':[1.220,1.092],
 'Medial head of triceps brachii.r':[1.202,1.090],
 'Anconeus muscle.r':[1.119,1.070],
 'Supinator.r':[1.110,1.072],
 'Extensor carpi radialis longus.r':[1.129,.986],
 'Extensor carpi radialis brevis.r':[1.125,.988],
 'Extensor digitorum.r':[1.128,.970],
 'Humeral head of extensor carpi ulnaris.r':[1.126,.979],
 'Ulnar head of extensor carpi ulnaris.r':[1.116,1.054],
};
const s=v=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
// Midpoint of the existing elbow rig's epicondylar landmarks.
const pivot=new Vector3(-.2225,1.102,-.0355);
export function elbowChartActive(key){return Boolean(key?.startsWith('elbow|flex|')&&Number(key.split('|')[2])>0);}
export function elbowFlexGuides(entry,key){
 if(!elbowChartActive(key))return entry.vias;
 if(entry.name===BR)return [];
 if(entry.name==='Long head of biceps brachii.r')return entry.vias.slice(0,1);
 return entry.vias;
}
export function setupElbowFlex(e,follower){
 if(e.name!==BR&&!groups[e.name]&&!anteriorElbow.has(e.name))return null;
 const upper=follower.frames.get(H),lower=follower.frames.get(U);
 if(!upper||!lower)return null;
 const welded=new Map();
 for(const part of e.parts||[])for(let i=0;i<part.points.length;i++){
  const p=part.points[i],key=[p.x,p.y,p.z].map(n=>Math.round(n*1e5)).join(',');
  const group=welded.get(key)||[];if(!welded.has(key))welded.set(key,group);
  group.push({part,i,pin:part.pins[i]?.w||0});
 }
 const seamGroups=[...welded.values()].filter(g=>g.length>1).map(g=>g.sort((a,b)=>b.pin-a.pin));
 const zone=groups[e.name],isBR=e.name===BR,forearmExtensor=/extensor/i.test(e.name);
 // The radial and common extensor channels remain distinct from the
 // shorter posterior hinge wrapping of triceps and anconeus.
 const share=(e.name.startsWith('Extensor carpi radialis')?.40:
  e.name==='Extensor digitorum.r'?.63:
  e.name==='Humeral head of extensor carpi ulnaris.r'?.65:
  e.name==='Anconeus muscle.r'?1:.76)*(forearmExtensor?.58:e.name.includes('triceps')?.65:1);
 return {upper,lower,seamGroups,zone,isBR,forearmExtensor,share,
  cortices:[H,U,R].map(n=>({surface:follower.surface(n),frame:follower.frames.get(n),sourceDepth:new WeakMap()})).filter(c=>c.surface&&c.frame)};
}
export function poseElbowFlex(e,key,{deferVisual=false}={}){
 const chart=e.elbowFlex;if(!chart||!elbowChartActive(key))return;
 const {upper,lower,cortices,zone,isBR,forearmExtensor,share}=chart;
 const angle=Number(key.split('|')[2]),phase=s(angle/12),front= s((angle-12)/85),q=new Quaternion(),v=new Vector3(),p=new Vector3(),local=new Vector3(),check=new Vector3(),dir=new Vector3(),nearest=new Vector3(),inv=new Matrix4();
 const bones=cortices.map(c=>({...c,inv:c.frame.o.matrixWorld.clone().invert()}));
 const center=pivot.clone().applyMatrix4(upper.delta);
 const a=isBR?e.from.p.clone().applyMatrix4(e.frameFrom.delta):null;
 const b=isBR?e.to.p.clone().applyMatrix4(e.frameTo.delta):null;
 const turn=isBR?new Quaternion().setFromUnitVectors(e.axis,b.clone().sub(a).normalize()):null;
 const cord=isBR?b.clone().sub(a).normalize():null;
 const bed=isBR?center.clone().sub(a):null;
 if(bed)bed.addScaledVector(cord,-bed.dot(cord)).normalize();
 const brForward=new Vector3(0,0,1).applyQuaternion(upper.q);
 for(const part of e.parts){
  const attr=part.geometry.getAttribute('position');inv.copy(part.mesh.matrixWorld).invert();
  for(let i=0;i<attr.count;i++){
   const pin=part.pins[i],rest=part.points[i];
   if(pin?.w>.9999)continue;
   p.fromBufferAttribute(attr,i).applyMatrix4(part.mesh.matrixWorld);
   if(zone){
    const w=s((zone[0]-rest.y)/(zone[0]-zone[1]));
    q.copy(upper.q).slerp(lower.q,w);
    v.copy(rest).sub(pivot).applyQuaternion(q).add(center);
    p.lerp(v,phase*share);
    // The forearm shaft and wrist stay together in pure elbow flexion.
    // Concentrate deformation near the joint instead of making the whole
    // forearm perform a partial hinge rotation.
    if(forearmExtensor){
     v.copy(rest).applyMatrix4(lower.delta);
     p.lerp(v,phase*s((1.069-rest.y)/.058));
    }
   }else if(isBR){
    const width=s((1.188-rest.y)/.060)*s((rest.y-.945)/.065);
    const t=part.stations[i];
    // Use a material station on the endpoint chord. Preserve the native
    // transverse contour instead of bunching material into a short arc.
    v.copy(rest).sub(e.from.p).addScaledVector(e.axis,-t*e.span).applyQuaternion(turn);
    v.addScaledVector(a,1-t).addScaledVector(b,t);
    const free=s((t-.05)/.17)*s((.99-t)/.12)*(1-(pin?.w||0));
    p.lerp(v,phase*free*0.79);
    p.addScaledVector(bed,front*.008*s((t-.21)/.19)*s((.79-t)/.21)*(1-(pin?.w||0)));
    p.addScaledVector(brForward,front*width*(1-(pin?.w||0))*0.002);
   }
   // Keep the proximal radial extensor just lateral to the epicondyle.
   // Brachialis ends on ulna, so its free tendon passes on the ulnar
   // side of the radius. Blend the entire free cross-section, not pins.
   if(e.name==='Extensor carpi radialis longus.r'){
    const rad=s((rest.y-1.090)/.020)*s((1.138-rest.y)/.022)*
      s((-rest.x-.231)/.018)*s((angle-3)/17)*(1-s((angle-60)/24));
    p.addScaledVector(v.set(-1,0,0).applyQuaternion(upper.q),.0017*rad*(1-(pin?.w||0)));
   }
   if(e.name==='Brachialis muscle.r'&&part.tendon){
    const ulna=s((rest.y-1.065)/.020)*s((1.111-rest.y)/.019)*
      s((-rest.x-.219)/.013)*s((angle-4)/17)*(1-s((angle-102)/14));
    p.addScaledVector(v.set(1,.55,.48).normalize().applyQuaternion(upper.q),.00225*ulna*(1-(pin?.w||0)));
   }
   // Remove new penetration without erasing contact present in the source.
   for(const {surface,frame,inv:toLocal,sourceDepth:cache} of bones){
    if(rest.y<.80||rest.y>1.29)continue;
    local.copy(p).applyMatrix4(toLocal);
    if(!surface.tree.box.containsPoint(local)||!surface.insideLocal(local))continue;
    let depths=cache.get(part);
    if(!depths){depths=new Float64Array(attr.count).fill(NaN);cache.set(part,depths);}
    let sourceDepth=depths[i];
    if(Number.isNaN(sourceDepth)){
     check.copy(rest).applyMatrix4(frame.inverse);
     sourceDepth=surface.insideLocal(check)?surface.nearestLocal(check).distance:0;
     depths[i]=sourceDepth;
    }
    const hit=surface.nearestLocal(local);
    if(hit.distance<=sourceDepth+.0009)continue;
    dir.copy(hit.point).sub(local).normalize();
    nearest.copy(hit.point).addScaledVector(dir,-sourceDepth+.0003).applyMatrix4(frame.o.matrixWorld);
    p.lerp(nearest,phase);
   }
   v.copy(p).applyMatrix4(inv);attr.setXYZ(i,v.x,v.y,v.z);
  }
 }
 // One source point can have separate material and normal vertices. A
 // minute rounding difference near a cortical edge must not send them
 // to opposite sides. A hard-pinned representative always takes priority.
 for(const [first,...copies] of chart.seamGroups){
  const {part,i}=first;
  p.fromBufferAttribute(part.geometry.getAttribute('position'),i).applyMatrix4(part.mesh.matrixWorld);
  for(const ref of copies){
   if(ref.pin>.9999)continue;
   const a=ref.part.geometry.getAttribute('position');
   v.copy(p).applyMatrix4(inv.copy(ref.part.mesh.matrixWorld).invert());
   a.setXYZ(ref.i,v.x,v.y,v.z);
  }
 }
 for(const part of e.parts){
  if(deferVisual)continue;
  part.geometry.getAttribute('position').needsUpdate=true;
  part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
 }
}
