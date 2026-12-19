import {Quaternion,Vector3} from 'three';
const H='Humerus.r',U='Ulna.r',R='Radius.r';
const BR='Brachioradialis muscle.r';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
const nativePivot=new Vector3(-.2225,1.102,-.0355);
const controls={
 [BR]:{kind:'flexor',mix:.85},
 'Superficial head of pronator teres.r':{kind:'oblique',mix:.79},
};
const stations=44;
const arc=p=>{const a=[0];for(let i=1;i<p.length;i++)a.push(a.at(-1)+p[i].distanceTo(p[i-1]));return a;};
function atArc(a,target){
 let lo=0,hi=a.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(a[m]<=target)lo=m;else hi=m;}
 return lo+clamp((target-a[lo])/Math.max(1e-7,a[hi]-a[lo]));
}
function sample(row,index,out){
 const t=clamp(index,0,row.length-1),i=Math.min(row.length-2,Math.floor(t));
 return out.copy(row[i]).lerp(row[i+1],t-i);
}
function tangent(points,j,out){
 return out.copy(points[Math.min(points.length-1,j+1)]).sub(points[Math.max(0,j-1)]).normalize();
}
// Reserve the measured upper and lower source tendon spans. Absorb remaining
// excursion over the muscle belly, not at the native material seam.
export function elbowMaterialArc(rest,posed,prox,dist,station){
 if(!(rest>0&&posed>0))return station;
 prox=Math.min(prox,rest*.36);dist=Math.min(dist,rest*.62);
 const reserves=prox+dist;
 const minimumBelly=Math.min(posed*.53,(rest-reserves)*.58);
 const reserveScale=Math.min(1,(posed-minimumBelly)/Math.max(.0001,reserves));
 const from=prox*reserveScale,to=dist*reserveScale;
 if(station<=prox)return station*reserveScale;
 if(station>=rest-dist)return posed-(rest-station)*reserveScale;
 const x=(station-prox)/Math.max(.0001,rest-reserves);
 const len=posed-from-to;
 // Smooth the tangent across the muscle-tendon interfaces.
 const slope=clamp(reserveScale*(rest-reserves)/Math.max(.0001,len),.1,2.8);
 return from+len*(x+(slope-1)*x*(1-x)*(1-2*x));
}
export const elbowMaterialActive=key=>Boolean(key?.startsWith('elbow|flex|')&&Number(key.split('|')[2])>0);
export function captureElbowMaterial(entry,follower){
 const frames=follower.frames,profile=controls[entry.name],upper=frames.get(H),lower=frames.get(U);
 if(!profile||!upper||!lower||!entry.parts.length)return null;
 const native=entry.parts.map(part=>({
  part,params:Array.from(part.stations,t=>t*stations), posed:new Float64Array(part.points.length*3)
 }));
 const sections=Array.from({length:stations+1},()=>[]);
 // Use indexed triangle intersections at the same rest material planes for
 // both primitives. This captures the drawn tendon and belly, not a guide.
 for(const piece of native){
  const {part,params}=piece,ix=part.geometry.index;
  if(!ix)continue;
  for(let n=0;n<ix.count;n+=3){
   const ids=[ix.getX(n),ix.getX(n+1),ix.getX(n+2)],z=ids.map(i=>params[i]);
   for(let j=Math.max(1,Math.ceil(Math.min(...z)));j<=Math.min(stations-1,Math.floor(Math.max(...z)));j++){
    const edges=[];
    for(let k=0;k<3;k++){
     const l=(k+1)%3;if((z[k]<=j&&z[l]>j)||(z[l]<=j&&z[k]>j))edges.push([ids[k],ids[l],(j-z[k])/(z[l]-z[k])]);
    }
    if(edges.length===2){
     const x=part.points[edges[0][0]].clone().lerp(part.points[edges[0][1]],edges[0][2]);
     const y=part.points[edges[1][0]].clone().lerp(part.points[edges[1][1]],edges[1][2]);
     const w=x.distanceTo(y);
     if(w>1e-8)sections[j].push({piece,edges,w,x:x.add(y).multiplyScalar(.5)});
    }
   }
  }
 }
 const centers=sections.map((section,j)=>{
  if(!section.length)return sample(entry.rest,j/stations*(entry.rest.length-1),new Vector3());
  let total=0;const p=new Vector3();
  for(const e of section){p.addScaledVector(e.x,e.w);total+=e.w;}
  return p.divideScalar(total);
 });
 centers[0].copy(entry.from.p);centers[stations].copy(entry.to.p);
 // Ignore anatomical outlines here; centroid roughness is triangulation
 // density noise. The actual mesh offsets keep the original local contours.
 for(let pass=0;pass<3;pass++)for(let j=1;j<stations;j++)centers[j].lerp(centers[j-1].clone().lerp(centers[j+1],.5),.17);
 // Compile the same measured triangle-line integral into its vertex
 // coefficients; no per-frame edge interpolation or matrix lookup is needed.
 const centroidWeights=sections.map(row=>{
  const groups=new Map();let total=0;
  for(const {piece,edges,w} of row){
   const m=groups.get(piece)||new Map();groups.set(piece,m);total+=w;
   for(const [i,k,t] of edges){
    m.set(i,(m.get(i)||0)+w*.5*(1-t));
    m.set(k,(m.get(k)||0)+w*.5*t);
   }
  }
  return [...groups].map(([piece,m])=>({posed:piece.posed,rows:Float64Array.from([...m].flatMap(([i,w])=>[3*i,w/total]))}));
 });
 const ar=arc(centers),isBelly=sections.map(row=>row.some(x=>!x.piece.part.tendon));
 const first=isBelly.findIndex(Boolean),last=isBelly.lastIndexOf(true),length=ar.at(-1);
 const prox=first>0?ar[first]:entry.fractions[0]*length,dist=last>0?length-ar[last]:entry.fractions[1]*length;
 return {entry,upper,lower,centroidWeights,centers,native,ar,prox,dist,profile,cortices:[H,U,R].map(n=>({frame:frames.get(n),surface:follower.surface(n),cache:new WeakMap()})).filter(v=>v.frame&&v.surface)};
}
export function poseElbowMaterial(chart,key){
 if(!chart||!elbowMaterialActive(key))return;
 const angle=Number(key.split('|')[2]),{entry,upper,lower,centroidWeights,centers,native,ar,prox,dist,profile}=chart;
 const out=new Vector3(),scratch=new Vector3(),c=new Vector3(),D=new Vector3(),n=new Vector3(),h=new Vector3(),r=new Vector3();
 const matrices=new Map(native.map(({part,posed})=>{
  const m=part.mesh.matrixWorld,attr=part.geometry.attributes.position;
  for(let i=0;i<attr.count;i++)scratch.fromBufferAttribute(attr,i).applyMatrix4(m).toArray(posed,3*i);
  return [part,{inv:m.clone().invert(),attr,posed}];
 }));
 const raw=centroidWeights.map((groups,j)=>{
  if(!groups.length)return sample(entry.pose.points,j/stations*(entry.pose.points.length-1),new Vector3());
  let x=0,y=0,z=0;
  for(const {posed,rows} of groups)for(let k=0;k<rows.length;k+=2){
   const i=rows[k],w=rows[k+1];x+=posed[i]*w;y+=posed[i+1]*w;z+=posed[i+2]*w;
  }
  return new Vector3(x,y,z);
 });
 raw[0].copy(entry.from.p).applyMatrix4(entry.frameFrom.delta);if(entry.partner)raw[stations].copy(entry.pose.points.at(-1));else raw[stations].copy(entry.to.p).applyMatrix4(entry.frameTo.delta);
 const coords=raw.map(p=>p.clone());
 const phase=smooth(angle/26),hinge=nativePivot.clone().applyMatrix4(upper.delta);
 const p0=raw[0],p1=raw.at(-1),chord=p1.clone().sub(p0).normalize();
 const directRotation=new Quaternion().setFromUnitVectors(entry.axis,chord);
 const toward=hinge.clone().sub(p0).addScaledVector(chord,-hinge.clone().sub(p0).dot(chord)).normalize();
 for(let j=1;j<stations;j++){
  const y=centers[j].y,t=j/stations;
  const close=profile.kind==='dorsal'||profile.kind==='volar';
  if(close){
   // Distal tissue travels with the radius and ulna in a pure elbow bend.
   // Limit joint-excursion remapping to the actual proximal crossing.
   h.copy(centers[j]).applyMatrix4(lower.delta);
   coords[j].lerp(h,phase*.89*smooth((1.067-y)/.080));
  }
  if(profile.kind==='wrap'){
   const apron=smooth((1.195-y)/.072)*smooth((y-1.076)/.067);
   out.copy(p0).lerp(p1,t);
   // Maintain a posterior route, but do not amplify its natural stand-off
   // beyond the excursion needed to pass the moving olecranon.
   coords[j].lerp(out,phase*.16*apron);
  }
  if(entry.name===BR||profile.kind==='oblique'){
   // Replace the old posed BR hump with a short continuous course.
   // Keep a portion of its native curvature, and glide toward the
   // anterolateral forearm bed without bending at a fixed shoulder station.
   const regular=smooth((t-.10)/.27)*smooth((.96-t)/.26);
   h.copy(centers[j]).sub(out.copy(centers[0]).lerp(centers[stations],t)).applyQuaternion(directRotation);
   out.copy(p0).lerp(p1,t).addScaledVector(h,profile.kind==='oblique'?.52:.29).addScaledVector(toward,(profile.kind==='oblique'?-.005:.012)*regular);
   coords[j].lerp(out,phase*.97);
  }
 }
 for(let pass=0;pass<6;pass++){
  const old=coords.map(p=>p.clone());
  for(let j=1;j<stations;j++){
   const src=centers[j],focus=profile.kind==='wrap'?smooth((1.21-src.y)/.08):
    profile.kind==='dorsal'||profile.kind==='volar'?smooth((1.23-src.y)/.11):1;
   coords[j].lerp(out.copy(old[j-1]).lerp(old[j+1],.5),phase*.35*focus);
  }
 }
 const proxFixed=7,distFixed=33,brTrack=entry.name===BR;
 if(brTrack){
  const lateral=new Vector3(-.029,.006,-.003).normalize();
  const a=centers[proxFixed].clone().applyMatrix4(upper.delta),b=centers[distFixed].clone().applyMatrix4(lower.delta);
  const u=centers[proxFixed].clone().sub(centers[proxFixed-1]).applyQuaternion(upper.q).normalize();
  const w=centers[distFixed+1].clone().sub(centers[distFixed]).applyQuaternion(lower.q).normalize();
  const direct=a.distanceTo(b);
  const c=a.clone().addScaledVector(u,direct*.28),d=b.clone().addScaledVector(w,-direct*.28);
  for(let j=0;j<=stations;j++){
   const v=(j-proxFixed)/(distFixed-proxFixed);
   if(v<=0)h.copy(centers[j]).applyMatrix4(upper.delta);
   else if(v>=1)h.copy(centers[j]).applyMatrix4(lower.delta);
   else{
    const g=1-v;
    h.copy(a).multiplyScalar(g*g*g).addScaledVector(c,3*g*g*v).addScaledVector(d,3*g*v*v).addScaledVector(b,v*v*v);
    h.addScaledVector(lateral,.011*Math.sin(Math.PI*v)**2);
   }
   coords[j].lerp(h,phase*.86);
  }
 }
 const posed=arc(coords),target=coords.map((_,j)=>{
  if(!brTrack)return atArc(posed,elbowMaterialArc(ar.at(-1),posed.at(-1),prox,dist,ar[j]));
  if(j<=proxFixed||j>=distFixed)return j;
  const len0=ar[distFixed]-ar[proxFixed],len=posed[distFixed]-posed[proxFixed];
  const z=elbowMaterialArc(len0,len,0,Math.min(dist,len0*.36),ar[j]-ar[proxFixed]);
  return j+(atArc(posed,posed[proxFixed]+z)-j)*phase;
 });
 const restLo=entry.axis,baseQ=new Quaternion().setFromUnitVectors(restLo,chord),Qs=[];
 for(let j=0;j<=stations;j++){
  const w=target[j],i=Math.min(stations,Math.round(w));
  tangent(coords,i,D);if(D.lengthSq()<.1)D.copy(chord);
  const q=new Quaternion().setFromUnitVectors(r.copy(restLo).applyQuaternion(baseQ),D).multiply(baseQ);
  if(brTrack){
   q.slerp(upper.q,phase*(1-smooth((j-proxFixed)/6)));
   q.slerp(lower.q,phase*smooth((j-distFixed+6)/6));
  }
  Qs.push(q);
 }
 const q=new Quaternion(),local=new Vector3(),sourceLocal=new Vector3();
 const bones=chart.cortices.map(b=>({...b,toLocal:b.frame.o.matrixWorld.clone().invert()}));
 function allowed(part,i,bone,p){
  const {frame,surface,toLocal,cache}=bone;local.copy(p).applyMatrix4(toLocal);
  if(!surface.tree.box.containsPoint(local)||!surface.insideLocal(local))return true;
  let values=cache.get(part);if(!values){values=new Float64Array(part.points.length).fill(NaN);cache.set(part,values);}
  let value=values[i];if(Number.isNaN(value)){
   sourceLocal.copy(part.points[i]).applyMatrix4(frame.inverse);
   value=surface.insideLocal(sourceLocal)?surface.nearestLocal(sourceLocal).distance:0;values[i]=value;
  }
  return surface.nearestLocal(local).distance<=value+.00085;
 }
 for(const {part,params} of native){
  const {inv,attr,posed:sourcePose}=matrices.get(part);
  for(let i=0;i<params.length;i++){
   const t=clamp(params[i]/stations),pin=part.pins[i];if(pin?.w>.9999)continue;
   const y=part.points[i].y;
   const weight=(brTrack?phase*.78*smooth((t-.005)/.052)*smooth((.999-t)/.06):phase*profile.mix*smooth((t-.02)/.18)*smooth((.99-t)/.15))*(1-(pin?.w||0));
   if(weight<1e-8)continue;
   const j=Math.min(stations-1,Math.floor(params[i])),u=params[i]-j;
   const c0=sample(centers,params[i],c),idx=target[j]+(target[j+1]-target[j])*u;
   q.copy(Qs[j]).slerp(Qs[j+1],u);
   out.copy(part.points[i]).sub(c0).applyQuaternion(q).add(sample(coords,idx,n));
   scratch.fromArray(sourcePose,3*i);
   const adjust=(profile.kind==='dorsal'||profile.kind==='volar')?1-.82*smooth((1.006-y)/.060):1;
   out.lerp(scratch,1-weight*adjust);
   // The already solved native-side course is the fallback direction at
   // cortical borders. Retreat along the displacement, never eject a
   // vertex arbitrarily to the opposite side of a narrow bone.
   if(y>.952&&y<1.302&&out.distanceToSquared(scratch)>1.2e-7)for(const bone of bones){
    if(allowed(part,i,bone,out))continue;
    let lo=0,hi=1;
    for(let k=0;k<4;k++){
     const u=(lo+hi)*.5;
     if(allowed(part,i,bone,D.copy(scratch).lerp(out,u)))lo=u;else hi=u;
    }
    out.lerp(scratch,1-lo);
   }
   out.applyMatrix4(inv);attr.setXYZ(i,out.x,out.y,out.z);
  }
  attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
 }
}
