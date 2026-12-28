import {guideForearmRotation} from './forearm-rotation-v100.js';
import {shortenLateFlexBelly} from './shoulder-short-belly-v87.js';
import {seatLateFlexShortHead} from './shoulder-short-late-v86.js';
import {seatHighFlexShortHead} from './shoulder-short-underpass-v85.js';
import {seatAnteriorFlexBelly} from './shoulder-anterior-flex.js';
import {posePosteriorDeltoidAbduction} from './shoulder-posterior-abduction.js';
import {drawLatMotion,restoreLatMotion} from './shoulder-lat-motion-layer-v80.js';
import {applyPairedReference,restorePairedReference} from './shoulder-lat-paired-review.js?v=63v';
import {stretchShoulderFlexLatBelly} from './shoulder-flex-lat-belly.js?v=52d';
import {settleAbductionLat,settleAbductionTeres,applyShoulderLatFootprint} from './shoulder-abduction-surface.js?v=lat-order-59d';
import {posePosteriorDeltoidEnvelope} from './shoulder-posterior-envelope.js?v=50c';
import {poseFlexPosteriorContact} from './shoulder-flex-posterior-contact.js?v=49b';
import {poseShoulderTeresMajorGlide} from './shoulder-teres-major-glide.js?v=46b';
import {drawLateralLat,restoreLateralLat,releaseLateralLat} from './shoulder-latissimus-lateral.mjs?v=38c';
import {beginLatBatch,finishLatBatch} from './shoulder-latissimus-medial-batch.mjs';
import {settleBrachialisBed} from './elbow-brachialis-bed.js';
import {flexorContactNames,flexorContactAngle,settleElbowFlexorContact} from './elbow-flexor-contact.js';
import {giveBrachioradialisRadialRoom} from './elbow-br-radial-room.js';
import {settleShortBicepsFlex} from './shoulder-short-biceps-flex.js';
import {clavicularPectoral,settleDeltopectoralGroove} from './shoulder-deltopectoral-contact.js';
import {applyShoulderDistalTrajectory} from './shoulder-latissimus-distal-trajectory.js';
import {hasScapularLatContinuum} from './scapular-latissimus-rotation.js';
import {guideShoulderLatissimus,avoidShoulderLatTriceps,compressShoulderSleeve,latDeepGuide,latSleeveNeighbors} from './shoulder-latissimus-glide.js';
import {setupTricepsTrack,poseTricepsFamily} from "./elbow-triceps-track.js";
import {compactExtensorGuide} from "./elbow-compact-extensor.js";
import {captureElbowMaterial,poseElbowMaterial} from "./elbow-material-stations.js";
import {shiftLatAxillaryTurnGuarded} from './shoulder-latissimus-axilla.js';
import {pectoralNames,posePectoralMantle} from './shoulder-pectoral-mantle.js';
import {shoulderBiceps,setupShoulderBiceps,poseShoulderBiceps,settleProximalBicepsTendon} from "./shoulder-biceps-groove.js";
import {deltoidDeepNames,settleDeltoidMantle} from './shoulder-deltoid-layer.js';
import {isScapularRhomboid,poseScapularRhomboid} from './scapular-rhomboid-course.js';
import {poseTransverseTrapeziusUp} from './scapular-transverse-trapezius.js';
import {preserveShoulderLatCollar} from './shoulder-latissimus-collar.js';
import {poseShoulderLatissimusSheet} from './shoulder-latissimus-sheet.js';
import {refineLatAxillaryWrap} from './shoulder-latissimus-axillary-wrap.js?v=53c';
import {settleFlexLatContact} from './shoulder-latissimus-flex-contact.js?v=43a';
import {settleScapularSurfaceOrder as settleNearShoulder,settleShoulderExtensionLat} from './shoulder-latissimus-near.js';
import {deltoidNames,poseDeltoidShell,captureDeltoidFootprints} from './shoulder-deltoid-shell.js';
import {anchorShoulderSpineOrigins} from './shoulder-spine-anchors.js';
import {captureFplThenar,applyFplThenar} from './wrist-fpl-thenar.js';
import {setupElbowFlex,poseElbowFlex,elbowFlexGuides} from "./elbow-flex-course.js";
import {fixScapularMedialOrigins,settleScapularSurfaceOrder,scapularOrderUnderlay,scapularOrderOverlay} from './scapular-surface-order.js';
import {setupFirstCompartment,poseFirstCompartment} from './wrist-first-compartment.js';
import {captureSartoriusAbduction,fitSartoriusAbduction,moveSartoriusAbduction} from './sartorius-abduction.js';
import {poseFlexorBelly} from './wrist-flexor-belly.js';
import {setupDorsalTransport,poseDorsalTransport} from './wrist-dorsal-transport.js';
import {eplChartName,setupEplChart,poseEplChart} from './wrist-epl-course.js';
import {fdpGraspPalmRecess} from './wrist-fdp-palm.js';
import {buildWristSlipTransport,updateWristSlipTransport,wristSlipPoint,buildSlipHinges,relaxSlipHinges,useFlexorTunnelTransport} from './wrist-slip-transport.js';
import {captureSartoriusChart,fitSartoriusChart,shiftSartoriusChart,ribbonWeight} from './sartorius-chart.js';
import {bindSartoriusLayers,applySartoriusLayers} from './sartorius-layer.js';
import {MuscleSurfaceField} from './muscle-surface-field.js';
import {Box3,Matrix4,Quaternion,Vector3} from 'three';
import {BoneSurface} from './bone-surface-upper.js';
import {buildAdductorOriginField,applyAdductorOriginField} from './hip-adductor-origin-continuity.js';
import {bindGracilisLayer,applyGracilisLayer} from './hip-gracilis-layer.js';
import {applyAdductorRotationLayer} from './hip-adductor-rotation-layer.js';

// A geometric excursion model, not a measurement of force, strain or activation.
// Bone-space attachment vertices and material seams are captured in the source
// pose. The joint rotation is never written into a short band of muscle vertices.
const count=28;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const smooth=v=>{const t=clamp(v);return t*t*(3-2*t);};
const vector=()=>new Vector3();
const mean=points=>points.reduce((v,q)=>v.add(q),vector()).divideScalar(Math.max(1,points.length));
const pos=(m,i)=>vector().fromBufferAttribute(m.geometry.getAttribute('position'),i).applyMatrix4(m.matrixWorld);
const sample=(points,t,out)=>{const x=clamp(t)*count,i=Math.min(count-1,Math.floor(x));return out.copy(points[i]).lerp(points[i+1],x-i);};
const arc=points=>{const a=[0];for(let i=1;i<points.length;i++)a.push(a[i-1]+points[i].distanceTo(points[i-1]));return a;};
function atLength(table,s){
 let a=0,b=count;
 while(b-a>1){const m=(b+a)>>1;if(table[m]<=s)a=m;else b=m;}
 return (a+clamp((s-table[a])/Math.max(1e-10,table[b]-table[a])))/count;
}
function tangent(a,t,out){
 const i=Math.max(0,Math.min(count,Math.round(t*count)));
 return out.copy(a[Math.min(count,i+1)]).sub(a[Math.max(0,i-1)]).normalize();
}
function sites(points,origins,insertions,surface,hint={}){
 const near=(p,bones)=>{
  let d=Infinity,name=null;
  for(const bone of bones){const q=surface(bone,p,d);if(q<d){d=q;name=bone;}}
  return {d,name};
 };
 const shared=origins.some(b=>insertions.includes(b));
 const measured=points.map(p=>({p,origin:near(p,origins),insertion:near(p,insertions)}));
 const guess=(side,other)=>{
  const target=hint[side]?new Vector3(...hint[side]):null;
  const fits=measured.map(row=>{
   const {p}=row,attachment=row[side];
   const opposite=shared?0:Math.min(.06,row[other].d);
   return {p,name:attachment.name,d:attachment.d,score:attachment.d-(opposite||0)*.17+(target?p.distanceTo(target)*.65:0)};
  }).sort((a,b)=>a.score-b.score);
  const best=fits[0],band=fits.filter(f=>f.score<=best.score+.004).slice(0,Math.max(6,Math.ceil(points.length*.045)));
  return {p:mean(band.map(f=>f.p)),bone:best.name,fit:best.d};
 };
 return [guess('origin','insertion'),guess('insertion','origin')];
}
function centers(points,from,to,axis){
 const span=Math.max(.001,to.p.clone().sub(from.p).dot(axis));
 const offset=points.map(p=>[p,p.clone().sub(from.p).dot(axis)/span]);
 let c=Array.from({length:count+1},(_,i)=>{
  const t=i/count,m=from.p.clone().lerp(to.p,t),v=vector();let n=0;
  for(const [p,s] of offset){
   const w=Math.max(0,1-Math.abs(s-t)/.09);if(w){v.addScaledVector(p,w);n+=w;}
  }
  if(n===0)return m;
  v.divideScalar(n).sub(m);
  // Keep the station sequence monotone along the muscle's main extent.
  v.addScaledVector(axis,-v.dot(axis));
  return m.add(v);
 });
 c[0].copy(from.p);c[count].copy(to.p);
 for(let pass=0;pass<4;pass++)c=c.map((p,i)=>i===0||i===count?p:p.clone().multiplyScalar(.5).addScaledVector(c[i-1],.25).addScaledVector(c[i+1],.25));
 return c;
}
// Exactly preserve tendon arclength while putting excursion into the muscle
// belly. The line's neutral coordinates are used regardless of camera or FPS.
export function excursionStation(s,rest,posed,prox,dist){
 const ratio=clamp(posed*.985/Math.max(prox+dist,1e-10));
 const proximal=prox*ratio,distal=dist*ratio;
 const belly=Math.max(0,posed-proximal-distal);
 if(s<prox)return s*proximal/Math.max(prox,1e-10);
 if(s>rest-dist)return posed-(rest-s)*distal/Math.max(dist,1e-10);
 return proximal+belly*clamp((s-prox)/Math.max(1e-10,rest-prox-dist));
}
function runPoint(frame,p,out){return out.copy(p).applyMatrix4(frame.delta);}
function meshPoints(mesh){mesh.updateWorldMatrix(true,false);const a=mesh.geometry.getAttribute('position');return Array.from({length:a.count},(_,i)=>pos(mesh,i));}
const blended=(a,b,t,out)=>out.copy(a).lerp(b,t);
function isTendon(mesh){return /tendon|aponeurosis/i.test(mesh.userData.atlasSourceMaterialName||mesh.material?.name||'');}

function tendonPortion(all,from,axis,span,explicit){

 const body=[],tendon=[];
 for(const part of all)for(let i=0;i<part.points.length;i+=3){
   const p=part.points[i],station=p.clone().sub(from).dot(axis)/span;
   (part.tendon?tendon:body).push(station);
 }
 if(!tendon.length||!body.length){const fallback=explicit||[0,0];return fallback.map(v=>clamp(v,0,.48));}
 body.sort((a,b)=>a-b);tendon.sort((a,b)=>a-b);
 const quant=(arr,f)=>arr[Math.floor((arr.length-1)*f)];
 const low=quant(body,.035),hi=quant(body,.965),tendonLow=quant(tendon,.10),tendonHi=quant(tendon,.90);
 // This uses the genuine source material boundary. An interior aponeurosis
 // overlapping the belly does not falsely make either terminal length rigid.
 return [tendonLow<low-.022?clamp(low,0,.36):0,tendonHi>hi+.022?clamp(1-hi,0,.55):0];
}

function transportBranch(branch,point,q,dual,inverse,shift,out){
 const {a,b,w}=branch,weight=a.q.dot(b.q)<0?-w:w,keep=1-w;
 q.set(keep*a.q.x+weight*b.q.x,keep*a.q.y+weight*b.q.y,keep*a.q.z+weight*b.q.z,keep*a.q.w+weight*b.q.w);
 const k=1/q.length();q.set(q.x*k,q.y*k,q.z*k,q.w*k);
 dual.set(k*(keep*a.d.x+weight*b.d.x),k*(keep*a.d.y+weight*b.d.y),k*(keep*a.d.z+weight*b.d.z),k*(keep*a.d.w+weight*b.d.w)).multiply(inverse.copy(q).conjugate());
 return out.copy(point).applyQuaternion(q).add(shift.set(2*dual.x,2*dual.y,2*dual.z));
}

// A single material frame for the whole belly avoids the "fan fold"
// caused by independently pitching thick cross-sections along a curved guide.
// The guide still sets each material station's translation and excursion.
function coherentFrame(sourceAxis,posedAxis,originFrame){
 const start=sourceAxis.clone().applyQuaternion(originFrame.q);
 return new Quaternion().setFromUnitVectors(start,posedAxis).multiply(originFrame.q);
}
function sameFrame(a,b){
 if(!a||!b)return false;
 const u=a.delta.elements,v=b.delta.elements;
 return u.every((n,i)=>Math.abs(n-v[i])<1e-6);
}
function preventBacktracking(points){
 const first=points[0],last=points[count],axis=last.clone().sub(first),length=axis.length();
 if(length<.003)return;
 axis.divideScalar(length);
 const gap=length/count*.39;
 const stations=points.map(p=>p.clone().sub(first).dot(axis));
 const span=length-gap*count;
 // Weighted isotonic projection, with endpoints fixed. Translate each section
 // along the chord as one piece rather than folding it to satisfy a guide.
 const blocks=[];
 for(let i=1;i<count;i++){
  const v=clamp(stations[i]-i*gap,0,span);
  blocks.push({lo:i,hi:i,mean:v,n:1});
  while(blocks.length>1&&blocks.at(-2).mean>blocks.at(-1).mean){
   const b=blocks.pop(),a=blocks.at(-1);
   a.mean=(a.mean*a.n+b.mean*b.n)/(a.n+b.n);a.n+=b.n;a.hi=b.hi;
  }
 }
 for(const b of blocks)for(let i=b.lo;i<=b.hi;i++)points[i].addScaledVector(axis,i*gap+b.mean-stations[i]);
}
export class MuscleCourseFollower{
 constructor(){this.entries=new Map();this.frames=new Map();this.surfaces=new Map();this.sourceBounds=new Map();this.sourceDistancePoint=vector();this.active=[];this.ownedNames=new Set();this.diagnostics={};this.sources=new Map();this.ligamentSites=new Map();}
 prepare(data){this.clear();this.data=data;for(const [n,o] of data.registered){if(data.category?.get(n)!=='bone'&&!/ligament|fascia|aponeurosis/i.test(n))continue;o.updateWorldMatrix(true,false);this.frames.set(n,{o,rest:o.matrixWorld.clone(),inverse:o.matrixWorld.clone().invert(),delta:new Matrix4()});}
  for(const name of data.names??[]){const parts=data.getMeshes(name).map(mesh=>({mesh,base:mesh.geometry,points:meshPoints(mesh),tendon:isTendon(mesh)}));if(parts.length)this.sources.set(name,parts);}
  for(const name of data.ligaments??[]){
   const samples=[];for(const m of data.getMeshes(name)){
    m.updateWorldMatrix(true,false);const a=m.geometry.getAttribute('position'),s=Math.max(1,Math.ceil(a.count/110));
    for(let i=0;i<a.count;i+=s)samples.push({m,i,p:pos(m,i)});
   }
   if(samples.length)this.ligamentSites.set(name,samples);
  }
 }
 clear(){this.deactivate();for(const e of this.entries.values())for(const m of e?.parts||[])m.geometry.dispose();this.entries.clear();this.frames.clear();this.surfaces.clear();this.sourceBounds.clear();this.sources.clear();this.ligamentSites.clear();this.ownedNames.clear();this.diagnostics={};}
 surface(n){
  if(!this.surfaces.has(n)){
   const f=this.frames.get(n),meshes=this.data.getMeshes(n);let s=null;
   if(f&&meshes.length){try{s=new BoneSurface(f.o,meshes);}catch{}}
   this.surfaces.set(n,s);
  }
  return this.surfaces.get(n);
 }
 // Bounds are expressed in the same bone-local source coordinates as the
 // triangles; a transformed mesh bounding box is conservative for every pose.
 sourceBound(n,f){
  if(this.sourceBounds.has(n))return this.sourceBounds.get(n);
  const box=new Box3(),local=new Matrix4(),inverse=f.o.matrixWorld.clone().invert();
  for(const mesh of this.data.getMeshes(n)){
   mesh.updateWorldMatrix(true,false);
   if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
   if(mesh.geometry.boundingBox)box.union(mesh.geometry.boundingBox.clone().applyMatrix4(local.multiplyMatrices(inverse,mesh.matrixWorld)));
  }
  this.sourceBounds.set(n,box);return box;
 }
 sourceDistance(n,p,max=Infinity){
  const f=this.frames.get(n);if(!f)return Infinity;
  const local=this.sourceDistancePoint.copy(p).applyMatrix4(f.inverse);
  if(Number.isFinite(max)&&this.sourceBound(n,f).distanceToPoint(local)>max+1e-9)return Infinity;
  const s=this.surface(n);
  return s?s.distanceLocal(local,max):Infinity;
 }
 build(name,def){
  if(!def)return null;
  const a=(def.originCarriers||def.origin).filter(n=>this.frames.has(n)),b=(def.insertionCarriers||def.insertion).filter(n=>this.frames.has(n)),cloud=[];
  if(!a.length||!b.length)return null;
  const parts=(this.sources.get(name)||[]).map(p=>({...p,geometry:p.base.clone(),version:0}));
  for(const part of parts)for(let i=0;i<part.points.length;i+=Math.max(1,Math.ceil(part.points.length/380)))cloud.push(part.points[i]);
  if(!cloud.length){for(const part of parts)part.geometry.dispose();return null;}
  const junction=def.sharedInsertion?.point||def.junction&&def.hint?.insertion;
  const [from,to]=sites(cloud,a,b,(bone,p,max)=>this.sourceDistance(bone,p,max),{...def.hint,...(junction?{insertion:junction}:{})});
  if(junction){const near=new Vector3(...junction);const realistic=cloud.slice().sort((a,b)=>a.distanceToSquared(near)-b.distanceToSquared(near)).slice(0,8);to.p.copy(mean(realistic));}
  const axis=to.p.clone().sub(from.p),span=axis.length();
  if(!from.bone||!to.bone||span<.002){for(const part of parts)part.geometry.dispose();return null;}
  axis.divideScalar(span);
  const rest=centers(cloud,from,to,axis),arcs=arc(rest),L=arcs[count];
  const fractions=tendonPortion(parts,from.p,axis,span,def.tendon);
  const boneOrder=[...new Set([...a,...b,...(def.obstacles||[]),...(def.via||[]).map(x=>x.bone)])].filter(n=>this.frames.has(n));
  const vias=(def.via||[]).filter(v=>this.frames.has(v.bone)).map(v=>{
   const point=new Vector3(...v.point),t=clamp(point.clone().sub(from.p).dot(axis)/span,.07,.93),i=Math.round(t*count);
   return {i,frame:this.frames.get(v.bone),p:rest[i]};
  }).sort((a,b)=>a.i-b.i).filter((v,i,arr)=>i===0||v.i-arr[i-1].i>=3);
  const frameFrom=this.frames.get(from.bone),frameTo=this.frames.get(to.bone);
  const palmFrame=this.frames.get('Third metacarpal bone.r');
  const route={name,parts,def,junction:def.sharedInsertion?.muscle||def.junction,from,to,axis,span,rest,arcs,L,fractions,vias,frameFrom,frameTo,palmFrame,clearances:[],layers:[],stats:null};
  const hints=[];
  for(let i=3;i<count-2;i+=3){
   let best=null;for(const n of boneOrder){
    const s=this.surface(n),f=this.frames.get(n);if(!s)continue;
    const local=rest[i].clone().applyMatrix4(f.inverse);
    if(s.tree.box.distanceToPoint(local)>.045)continue;
    const hit=s.nearestLocal(local);
    if(hit.distance>.036||best&&hit.distance>best.depth||s.insideLocal(local))continue;
    const out=local.clone().sub(hit.point).normalize();
    if(out.lengthSq()<.5)continue;
    best={i,n,s,f,local,depth:hit.distance,out,contact:hit.point};
   }
   if(best)hints.push(best);
  }
  route.clearances=hints;
  route.overLigament=[];
  for(const c of hints){
   const p=rest[c.i],deep=c.contact.clone().applyMatrix4(c.f.rest),
    out=c.out.clone().transformDirection(c.f.rest);
   for(const name of def.ligaments||this.regionLigaments||[]){
    const matches=this.ligamentSites.get(name);if(!matches)continue;
    let best=null,bestD=.026**2;
    for(const m of matches){const d=m.p.distanceToSquared(p);if(d<bestD){best=m;bestD=d;}}
    if(!best)continue;
    const h=best.p.clone().sub(deep).dot(out),gap=p.clone().sub(best.p).dot(out);
    // Only bind a documented ligament if it is actually interposed in
    // this resting neighborhood. Do not treat every overlapping AABB as a layer.
    if(h>-.004&&gap>.003&&gap<.023){route.overLigament.push({c,best,gap,name});break;}
   }
  }
  const branchBones=b.length>1&&def.branch?b.map(bone=>{
   const digit=bone.match(/of (\w+) finger/)?.[1];
   const mc=digit?digit[0].toUpperCase()+digit.slice(1)+' metacarpal bone.r':bone;
   const candidates=digit?['Proximal','Middle','Distal'].map(k=>k+' phalanx of '+digit+' finger of hand.r'):[];
   const stop=candidates.indexOf(bone),chain=[mc,...candidates.slice(0,stop+1)].filter(n=>this.frames.has(n));
   return {bone,frame:this.frames.get(bone),center:branchCenter(this.frames.get(bone),this.surface(bone)),chain};
  }):null;
  for(const part of parts){
   part.stations=new Float32Array(part.points.length);part.reference=new Float32Array(part.points.length*3);part.pins=new Array(part.points.length);part.branches=branchBones?new Array(part.points.length):null;
   for(let i=0;i<part.points.length;i++){
    const p=part.points[i],t=clamp(p.clone().sub(from.p).dot(axis)/span);
    part.stations[i]=t;
    const broad=def.footprint?.(p);
    if(broad||t<=.15||t>=.85&&!junction){
     const origin=broad?broad==='origin':t<=.15,list=origin?a:b;
     let d=Infinity,bone=null;for(const n of list){const x=this.sourceDistance(n,p,d);if(x<d){d=x;bone=n;}}
     const w=broad?smooth((.009-d)/.003):smooth((.14-Math.min(t,1-t))/.055);
     const fit=origin?from.fit:to.fit,limit=broad?.009:clamp(fit+.004,.004,.012);
     if(bone&&d<=limit)part.pins[i]={frame:this.frames.get(bone),w};
    }
   }
   if(branchBones){
    bindBranches(part,branchBones,def.branchBelowY,def.branchKind==='whole-components');
    for(let i=0;i<part.branches.length;i++){
     const branch=part.branches[i];if(!branch)continue;
     const p=part.points[i],d=branch.chain.map(n=>({f:this.frames.get(n),d:this.sourceDistance(n,p)})).sort((a,b)=>a.d-b.d);
     if(!d.length)continue;
     const first=d[0],second=d[1]||first;
     const w=first===second?0:smooth((first.d/(first.d+second.d+1e-9)-.12)/.76);
     part.branches[i]={a:first.f,b:second.f,w,bone:branch.bone,blend:def.branchKind==='whole-components'?1:smooth(((def.branchBelowY||.835)-p.y)/.012)};
    }
    if(def.branchKind!=='whole-components'&&part.tendon)part.slips=(part.branchGroups||[]).map(ids=>{
     const sorted=ids.filter(i=>part.branches[i]?.a).sort((a,b)=>part.points[b].y-part.points[a].y);
     const n=Math.min(7,Math.floor(sorted.length/8));
     return Array.from({length:n},(_,j)=>{
      const ids=sorted.slice(Math.floor(j*sorted.length/n),Math.floor((j+1)*sorted.length/n));
      const p=mean(ids.map(i=>part.points[i]));
      const nearest=ids.reduce((a,b)=>part.points[a].distanceToSquared(p)<part.points[b].distanceToSquared(p)?a:b);
      return {p,binding:part.branches[nearest]};
     });
    }).filter(p=>p.length>=3);
   }
  }
  const snapped=p=>p.toArray().map(c=>Math.round(c*1e5)).join(',');
  const seams=new Set(parts.filter(p=>p.tendon).flatMap(p=>p.points.map(snapped)));
  for(const p of parts)if(!p.tendon)p.seam=new Uint8Array(p.points.map(v=>Number(seams.has(snapped(v)))));
  if(def.femoralRibbon){
   const origin=Math.min(...parts.flatMap(p=>p.points.filter((_,i)=>p.pins[i]?.w>.9999&&p.pins[i].frame===frameFrom).map(p=>p.y)),from.p.y);
   route.femoralRibbon={frame:this.frames.get(def.femoralRibbon.carrier),origin,span:def.femoralRibbon.span,layers:def.femoralRibbon.layers,frontLift:def.femoralRibbon.frontLift,bridgeLift:def.femoralRibbon.bridgeLift};
   if(def.femoralRibbon.arc)route.femoralRibbon.chart=captureSartoriusChart(parts,route.femoralRibbon);
   if(def.femoralRibbon.abduction)route.femoralRibbon.abduction=captureSartoriusAbduction(route);
  }
  route.eplChart=this.region==='wristHand'&&name===eplChartName?setupEplChart(this.frames):null;
  route.firstWrist=this.region==='wristHand'?setupFirstCompartment(name,this.frames):null;
  route.dorsalTransport=this.region==='wristHand'?setupDorsalTransport(route,this.frames):null;
  route.elbowFlex=this.region==='elbow'?setupElbowFlex(route,this):null;
  route.elbowMaterial=this.region==="elbow"?captureElbowMaterial(route,this):null;
  route.tricepsTrack=this.region==="elbow"?setupTricepsTrack(route,this):null;
  route.shoulderBiceps=this.region==="shoulder"&&name===shoulderBiceps?setupShoulderBiceps(route,this):null;
  if(this.region==='wristHand')route.fplThenar=captureFplThenar(route,this.frames);
  if(this.region==='shoulder'&&deltoidNames.has(name))captureDeltoidFootprints(route,this);
  route.surfaceRegion=this.region;route.surface=(route.eplChart||route.femoralRibbon||route.dorsalTransport||route.firstWrist)?null:new MuscleSurfaceField(parts);
  route.adductorOriginField=buildAdductorOriginField(route);
  route.gracilisLayer=bindGracilisLayer(route);
  if(this.region==='wristHand'){
   route.wristSlips=buildWristSlipTransport(route,this.frames);
   if(route.wristSlips)route.wristSlips.hinges=buildSlipHinges(parts);
  }
  return route;
 }
 activate(region,definitions,tissues,pairs=[],ligaments=[]){
  if(this.region===region)return;
  this.deactivate();this.region=region;this.regionLigaments=ligaments;
  for(const [name,,kind,tags] of tissues){
   if(!tags.split(' ').includes(region)||!['muscle','tendon'].includes(kind)||!definitions[name])continue;
   const key=region+'|'+name;
   if(!this.entries.has(key))this.entries.set(key,this.build(name,definitions[name]));
   const e=this.entries.get(key);
   if(e){for(const p of e.parts){p.base=p.mesh.geometry;p.mesh.geometry=p.geometry;}this.active.push(e);this.ownedNames.add(name);}
  }
  for(const e of this.active)if(e.femoralRibbon?.layers)e.femoralRibbon.surfaces??=bindSartoriusLayers(e.femoralRibbon,this);
  const byName=new Map(this.active.map(e=>[e.name,e]));
  for(const e of this.active)e.partner=byName.get(e.junction);
  // Store verified neutral deep-to-superficial ordering locally.
  for(const [deep,surface] of pairs){
   const a=byName.get(deep),b=byName.get(surface);if(!a||!b)continue;
   for(let i=4;i<count-2;i+=4){
    const p=b.rest[i];let j=0,d=Infinity;
    for(let k=1;k<count;k++){const distance=p.distanceTo(a.rest[k]);if(distance<d){d=distance;j=k;}}
    if(d>.047||d<.004||b.layers.some(x=>x.i===i&&x.other===a))continue;
    b.layers.push({i,j,other:a,d,normal:p.clone().sub(a.rest[j]).normalize()});
   }
  }
 }
 deactivate(){for(const e of this.active){releaseLateralLat(e);for(const p of e.parts)p.mesh.geometry=p.base;}this.active=[];this.ownedNames.clear();this.region=null;this.key=null;}
 update(key,{all=false}={}){
  if(!this.active.length)return;
  const dirty=key!==this.key;if(!dirty&&!this.active.some(e=>e.parts.some(p=>p.mesh.visible&&p.version!==key)))return;
  const latNative=this.region==='shoulder'?this.active.find(e=>e.name==='Latissimus dorsi muscle.r'):null;
  const [,latMotion,latAmount]=latNative?key.split('|'):[];
  const latAngle=Number(latAmount);
  const bakedAxilla=Boolean(this.axillaMotionReview&&latNative&&latMotion==='abd');
  const lateralActive=!bakedAxilla&&Boolean(latNative)&&(latMotion==='flex'||latMotion==='abd')&&latAngle>0&&latAngle<=150;
  let settleAbdLat=null;
  if(latNative){restoreLatMotion(latNative);restorePairedReference(latNative);restoreLateralLat(latNative);}
  const teresNative=latNative?this.active.find(e=>e.name==='Teres major muscle.r'):null;
  const teresReview=this.endpointReview||bakedAxilla?teresNative:null;
  if(teresNative){restoreLatMotion(teresNative);restorePairedReference(teresNative);}
  // A hidden approved mesh was restored to its base. Do not mark it
  // current: showing it again without moving the slider must redraw it.
  if(bakedAxilla&&!all)for(const entry of [latNative,teresReview])for(const p of entry?.parts??[])if(!p.mesh.visible)p.version=null;
  const latBatch=lateralActive?beginLatBatch(latNative,3):null;
  try{
  this.key=key;
  const scale=vector(),translation=vector();
  for(const f of this.frames.values()){
   f.delta.multiplyMatrices(f.o.matrixWorld,f.inverse);
   f.q||=new Quaternion();f.d||=new Quaternion();
   f.delta.decompose(translation,f.q,scale);
   f.d.set(translation.x*.5,translation.y*.5,translation.z*.5,0).multiply(f.q);
  }
  for(const e of this.active)e.pose=null;
  for(const e of this.active)if(!e.partner)e.pose=this.pose(e);
  for(const e of this.active)if(!e.pose)e.pose=this.pose(e);
  for(const e of this.active)this.layer(e);
  const shoulderLat='Latissimus dorsi muscle.r',shoulderLatVisible=this.region==='shoulder'&&this.active.some(e=>e.name===shoulderLat&&e.parts.some(p=>all||p.mesh.visible));
  const positiveShoulderContact=key.startsWith('shoulder|flex|')||key.startsWith('shoulder|abd|');
  const pectoralContactWanted=positiveShoulderContact&&Number(key.split('|')[2])>0&&
   this.active.some(e=>e.name===clavicularPectoral&&e.parts.some(p=>(all||p.mesh.visible)&&p.version!==key));
  const shell=this.region==='shoulder'&&/^shoulder\|(flex|rot|abd)\|/.test(key)&&this.active.some(e=>deltoidNames.has(e.name)&&e.parts.some(p=>(all||p.mesh.visible||shoulderLatVisible||pectoralContactWanted)&&p.version!==key))
  const shellAbduction=shell&&key.startsWith('shoulder|abd|');
  const pectoralWanted=this.region==='shoulder'&&this.active.some(e=>pectoralNames.has(e.name)&&e.parts.some(p=>all||p.mesh.visible));
  const pectoralUpdated=pectoralWanted?new Set():null;
  const layerDemand=new Set(),updatedRibbons=[],scapUpdated=this.region==='scapularGirdle'?new Set():null;
  let magnusUpdated=null,gracilisUpdated=null;
  let shoulderLatUpdated=null,longShoulderUpdated=null,shortShoulderUpdated=null,teresMajorUpdated=null;
  const scapularRotation=key?.startsWith('scapularGirdle|scapRotate|')&&Number(key.split('|')[2])!==0;
  const coherentRhomboid=key.startsWith('scapularGirdle|')&&Number(key.split('|')[2])!==0;
  if(pectoralContactWanted&&shell)for(const name of deltoidNames)layerDemand.add(name);
  if(shellAbduction)layerDemand.add('Acromial part of deltoid muscle.r');
  if(pectoralWanted)for(const n of pectoralNames)layerDemand.add(n);
  if(shell)for(const n of deltoidDeepNames)layerDemand.add(n);
  for(const e of this.active)if(e.femoralRibbon&&e.parts.some(p=>all||p.mesh.visible))for(const [name] of e.femoralRibbon.layers||[])layerDemand.add(name);
  if(scapUpdated&&this.active.some(e=>scapularOrderOverlay.includes(e.name)&&e.parts.some(p=>all||p.mesh.visible))){
   for(const name of scapularOrderUnderlay)layerDemand.add(name);
   if(key.startsWith('scapularGirdle|scapRotate|')&&Number(key.split('|')[2])>0)layerDemand.add('Serratus anterior muscle.r');
   if(this.active.some(e=>scapularOrderOverlay.slice(1).includes(e.name)&&e.parts.some(p=>all||p.mesh.visible)))layerDemand.add(scapularOrderOverlay[0]);
  }
  if(shoulderLatVisible){for(const name of scapularOrderUnderlay)layerDemand.add(name);layerDemand.add(latDeepGuide);for(const n of latSleeveNeighbors)layerDemand.add(n);}
  const elbowContact=this.region==='elbow'&&flexorContactAngle(key)>0&&flexorContactAngle(key)<33?flexorContactNames.map(n=>this.active.find(e=>e.name===n)).filter(Boolean):[];
  const finishElbowContact=elbowContact.length===2&&elbowContact.some(e=>e.parts.some(p=>(all||p.mesh.visible)&&p.version!==key));
  if(finishElbowContact)for(const e of elbowContact)layerDemand.add(e.name);
  const triceps=this.region==='elbow'&&key.startsWith('elbow|flex|')&&+key.split('|')[2]>8?
   this.active.filter(e=>e.tricepsTrack):[];
  const finishTriceps=triceps.some(e=>e.parts.some(p=>(all||p.mesh.visible)&&p.version!==key));
  if(finishTriceps)for(const e of triceps)layerDemand.add(e.name);
  for(const e of this.active){
   if(!e.parts.some(p=>(all||p.mesh.visible||layerDemand.has(e.name))&&p.version!==key))continue;
   if(e.adductorOriginField)magnusUpdated=e;
   if(e.gracilisLayer)gracilisUpdated=e;
   if(bakedAxilla&&(e===latNative||e===teresReview)){for(const p of e.parts)p.version=all||p.mesh.visible?key:null;continue;}
   if(shoulderLatVisible&&e.name===shoulderLat)shoulderLatUpdated=e;
   if(this.region==='shoulder'&&e.name==='Teres major muscle.r')teresMajorUpdated=e;
   scapUpdated?.add(e.name);
   if(pectoralWanted&&pectoralNames.has(e.name))pectoralUpdated.add(e.name);
   const rigid=sameFrame(e.frameFrom,e.frameTo)&&(!e.partner||sameFrame(e.frameFrom,e.partner.frameTo))&&e.vias.every(v=>sameFrame(e.frameFrom,v.frame))&&e.parts.every(p=>
    p.pins.every(pin=>!pin||sameFrame(e.frameFrom,pin.frame))&&(!p.branches||p.branches.every(b=>!b||sameFrame(e.frameFrom,b.a)&&sameFrame(e.frameFrom,b.b))));
   const flexorTunnel=useFlexorTunnelTransport(e.wristSlips,key);
   if(flexorTunnel)e.pose.branchExcursion=updateWristSlipTransport(e.wristSlips);
   for(const p of e.parts){this.deform(e,p,rigid,flexorTunnel);p.version=key;}
   if(e.eplChart)poseEplChart(e);
   else if(e.firstWrist)poseFirstCompartment(e,key.split('|')[1]);
   else if(e.dorsalTransport)poseDorsalTransport(e);
   else if(e.femoralRibbon)updatedRibbons.push(e.femoralRibbon);
   else if(!rigid){
    if(flexorTunnel){
     relaxSlipHinges(e.wristSlips,e.parts);
     for(const p of e.parts){p.geometry.attributes.position.needsUpdate=true;p.geometry.computeVertexNormals();p.geometry.computeBoundingBox();p.geometry.computeBoundingSphere();}
    }else if(!(scapularRotation&&e.name===shoulderLat&&hasScapularLatContinuum(e))&&!(coherentRhomboid&&isScapularRhomboid(e))&&(!(shell&&deltoidNames.has(e.name))||shellAbduction&&e.name==='Acromial part of deltoid muscle.r'))e.surface.solve(e,{passes:e.def.branch?18:23,guide:e.def.branch?.085:.035});
    if(e.name==='Flexor digitorum profundus.r'&&key.startsWith('wristHand|grasp|')){
     const angle=Number(key.split('|')[2]);
     if(angle>44&&angle<75){
      const p=vector(),back=new Matrix4();
      for(const part of e.parts){
       const attr=part.geometry.getAttribute('position'),m=part.mesh.matrixWorld;back.copy(m).invert();
       let changed=false;
       for(let i=0;i<attr.count;i++){
        const depth=fdpGraspPalmRecess(part.points[i],angle);
        if(depth<=1e-8||part.pins[i]?.w>.9999)continue;
        p.fromBufferAttribute(attr,i).applyMatrix4(m);p.z-=depth;p.applyMatrix4(back);attr.setXYZ(i,p.x,p.y,p.z);
        changed=true;
       }
       if(changed){attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
      }
     }
    }
   }
   poseElbowFlex(e,key,{deferVisual:Boolean(e.elbowMaterial||(finishTriceps&&e.tricepsTrack))});
   poseElbowMaterial(e.elbowMaterial,key);
   giveBrachioradialisRadialRoom(e,this,key);
   if(!finishElbowContact)settleBrachialisBed(e,this,key);
   poseShoulderBiceps(e,key);
   if(this.region==='shoulder'&&e.name===shoulderBiceps)longShoulderUpdated=e;
   if(this.region==='shoulder'&&e.name==='Short head of biceps brachii.r')shortShoulderUpdated=e;
   if(this.region==='wristHand'){settleRadialExtensors(e,key);settleUlnarExtensor(e,key);}
   if(e.fplThenar&&!rigid)applyFplThenar(e.fplThenar,key);
   if(this.region==='shoulder')anchorShoulderSpineOrigins(e);
   const forearmBellyShift=poseFlexorBelly(e,key,this.active);
   if(forearmBellyShift)e.stats.forearmBellyShift=forearmBellyShift;
   guideForearmRotation(e,key);
  }
  if(magnusUpdated)applyAdductorOriginField(magnusUpdated,magnusUpdated.adductorOriginField,key);
  if(finishElbowContact){settleElbowFlexorContact(this,key,elbowContact);settleBrachialisBed(elbowContact[0],this,key);}
  if(finishTriceps)poseTricepsFamily(triceps.map(e=>e.tricepsTrack),key);
  if(pectoralUpdated?.size)posePectoralMantle(this,key,pectoralUpdated);
  if(shell){
   poseDeltoidShell(this,key);settleDeltoidMantle(this,key);
   if(shellAbduction){
    const posterior=this.active.find(e=>e.name==='Scapular spinal part of deltoid muscle.r');
    posePosteriorDeltoidAbduction(posterior,key);
   }
  }
  if(pectoralUpdated?.has(clavicularPectoral))settleDeltopectoralGroove(this,key);
  if(longShoulderUpdated)settleProximalBicepsTendon(longShoulderUpdated,key);
  if(shortShoulderUpdated)settleShortBicepsFlex(shortShoulderUpdated,key);
  if(scapUpdated?.size){
   const [,motion,amount]=key.split('|'),angle=Number(amount),updated=this.active.filter(e=>scapUpdated.has(e.name));
   fixScapularMedialOrigins(updated.filter(e=>!poseScapularRhomboid(e,motion,angle)),motion,angle,this.frames);
   poseTransverseTrapeziusUp(updated,motion,angle,this.frames);
   settleScapularSurfaceOrder(this.active,this.data.getMeshes,motion,angle,scapUpdated);
  }
  if(shoulderLatUpdated){
   const [,motion,amount]=key.split('|'),angle=Number(amount),names=new Set([shoulderLat]);
   if(motion==='flex'&&angle>0){
    poseShoulderLatissimusSheet(this.active,angle);
   }else settleNearShoulder(this.active,this.data.getMeshes,motion,angle,names);
   if(motion!=='flex'||angle<=0)preserveShoulderLatCollar(shoulderLatUpdated,motion,angle);
   if(motion==='abd'&&angle>0)shiftLatAxillaryTurnGuarded(shoulderLatUpdated,motion,angle,this.surface('Humerus.r'));
   if(!applyShoulderDistalTrajectory(shoulderLatUpdated,motion,angle)){
    guideShoulderLatissimus(shoulderLatUpdated,angle);
    avoidShoulderLatTriceps(shoulderLatUpdated,shoulderLatUpdated.frameTo,this.data.getMeshes(latDeepGuide),latSleeveNeighbors.map(n=>this.data.getMeshes(n)),motion,angle,this.surface('Humerus.r'));
   }
   compressShoulderSleeve(shoulderLatUpdated,this,motion,angle);
   if(motion==='flex'&&angle>0)settleFlexLatContact(shoulderLatUpdated,this,angle);
   anchorShoulderSpineOrigins(shoulderLatUpdated);
   refineLatAxillaryWrap(shoulderLatUpdated,motion,angle);
   if(motion==='abd'||motion==='rot')applyShoulderLatFootprint(shoulderLatUpdated,motion==='rot');
   if(motion==='flex'&&angle<0)settleShoulderExtensionLat(shoulderLatUpdated,this.active,this.data.getMeshes,angle);
   if(motion==='flex'&&angle>0){
    poseFlexPosteriorContact(shoulderLatUpdated,key);
    stretchShoulderFlexLatBelly(shoulderLatUpdated,angle);
   }
  }
  if(teresMajorUpdated){
   poseShoulderTeresMajorGlide(teresMajorUpdated,key);
   poseFlexPosteriorContact(teresMajorUpdated,key);
   if(!this.endpointReview&&!bakedAxilla)settleAbductionTeres(teresMajorUpdated,key);
  }
  if(shell&&key.startsWith('shoulder|flex|')){
   const rear=this.active.find(e=>e.name==='Scapular spinal part of deltoid muscle.r');
   if(!posePosteriorDeltoidEnvelope(rear,key))poseFlexPosteriorContact(rear,key);
  }
  settleAbdLat=shoulderLatVisible?latNative:null;
  for(const ribbon of updatedRibbons)applySartoriusLayers(ribbon.surfaces);
  if(magnusUpdated)applyAdductorRotationLayer(magnusUpdated,key,this.frames.get('Femur.r'));
  if(gracilisUpdated)applyGracilisLayer(gracilisUpdated,gracilisUpdated.gracilisLayer,key,this.frames.get('Femur.r'));
  // Last pass: the two chosen bellies are the only writes; no adjacent
  // deltoid, cuff, other pectoral heads, or biceps long head is refit.
  if(key.startsWith('shoulder|flex|')){
   seatAnteriorFlexBelly(shortShoulderUpdated,key);
   seatHighFlexShortHead(shortShoulderUpdated,key);
   seatLateFlexShortHead(shortShoulderUpdated,key);
   shortenLateFlexBelly(shortShoulderUpdated,key);
   if(pectoralUpdated?.has(clavicularPectoral))seatAnteriorFlexBelly(this.active.find(e=>e.name===clavicularPectoral),key);
  }
  }finally{finishLatBatch(latBatch);}
  if(lateralActive&&latMotion!=='flex')drawLateralLat(latNative,this.frames.get('Scapula.r'),latMotion,latAngle);
  if(bakedAxilla){if(settleAbdLat)drawLatMotion(settleAbdLat,latAngle);if(teresReview?.parts.some(p=>all||p.mesh.visible))drawLatMotion(teresReview,latAngle);return;}
  if(settleAbdLat&&latMotion==='abd'){
   if(this.endpointReview)applyPairedReference(settleAbdLat,key);
   else settleAbductionLat(settleAbdLat,key);
  }
  if(teresReview)applyPairedReference(teresReview,key);
 }
 pose(e){
  const resolvedEnd=e.def.branch&&e.palmFrame?e.palmFrame:e.frameTo;
  const knots=[{i:0,frame:e.frameFrom,p:e.from.p},...elbowFlexGuides(e,this.key),{i:count,frame:resolvedEnd,p:e.to.p}];
  const points=[];
  for(let k=0;k<knots.length-1;k++){
   const l=knots[k],r=knots[k+1],P=runPoint(l.frame,l.p,vector()),Q=runPoint(r.frame,r.p,vector());
   if(r.i===count&&e.partner?.pose){
    const a=e.partner;let best=0;for(let i=1;i<=count;i++)if(a.rest[i].distanceToSquared(e.to.p)<a.rest[best].distanceToSquared(e.to.p))best=i;
    Q.copy(e.to.p).add(a.pose.points[best].clone().sub(a.rest[best]));
   }
   const u=r.p.clone().sub(l.p).normalize(),v=Q.clone().sub(P).normalize();
   const rq=new Quaternion().setFromUnitVectors(u,v);
   for(let i=l.i;i<=r.i;i++){
    const t=(i-l.i)/(r.i-l.i);
    const offset=e.rest[i].clone().sub(blended(l.p,r.p,t,vector())).applyQuaternion(rq);
    points[i]=blended(P,Q,t,vector()).add(offset);
   }
  }
  const compact=compactExtensorGuide(this,e,points);
  if(compact)return this.finishPose(e,{points:compact,maxClearanceCorrection:0,layerCorrection:0,ligamentCorrection:0,branchExcursion:0});
  let branchExcursion=0;
  if(this.region==='wristHand'&&this.key.includes('|grasp|')){
   const shifts=[],q=new Quaternion(),d=new Quaternion(),inv=new Quaternion(),p=vector(),prev=vector(),tmp=vector();
   for(const part of e.parts)for(const slip of part.slips||[]){
    let initial=0,posed=0;
    slip.forEach((sample,i)=>{
     transportBranch(sample.binding,sample.p,q,d,inv,tmp,p);
     if(i){initial+=sample.p.distanceTo(slip[i-1].p);posed+=p.distanceTo(prev);}
     prev.copy(p);
    });
    if(initial>.012)shifts.push(posed-initial);
   }
   if(shifts.length){
    shifts.sort((a,b)=>a-b);
    // Distal wrapping changes free course length with the wrist held still.
    // Keep that excursion in the muscular span, not in a single end vertex.
    branchExcursion=clamp(shifts[shifts.length>>1],-.010,.010);
   }
  }
  const corrections=Array.from({length:count+1},()=>vector());
  let max=0;
  for(const c of e.clearances){
   const surface=c.contact.clone().applyMatrix4(c.f.o.matrixWorld);
   const normal=c.out.clone().transformDirection(c.f.o.matrixWorld);
   const offset=points[c.i].clone().sub(surface),depth=offset.dot(normal);
   const tangential=offset.addScaledVector(normal,-depth).length();
   // Follow the same cortical side between poses; switching to whichever
   // triangle is closest at the current angle can abruptly flip the force.
   const width=clamp(e.span*.30,.026,.064);
   if(tangential>=width)continue;
   const cushion=Math.min(c.depth*.72,.016);
   if(depth>=cushion)continue;
   const move=Math.min(.023,cushion-depth)*smooth((width-tangential)/(width*.52))*smooth((cushion-depth)/.006);
   max=Math.max(max,move);
   this.addCorrection(corrections,c.i,normal.multiplyScalar(move),6);
  }
  let ligamentCorrection=0;
  for(const l of e.overLigament){
   const under=pos(l.best.m,l.best.i),out=l.c.out.clone().transformDirection(l.c.f.o.matrixWorld);
   const d=points[l.c.i].clone().sub(under),gap=d.dot(out);
   const lateral=d.clone().addScaledVector(out,-gap).length();
   if(lateral>.027||gap>=l.gap*.55)continue;
   const value=Math.min(.018,(l.gap*.55-gap)*smooth((.027-lateral)/.009));
   this.addCorrection(corrections,l.c.i,out.multiplyScalar(value),5);
   ligamentCorrection=Math.max(ligamentCorrection,value);
  }
  for(let i=1;i<count;i++)points[i].add(corrections[i]);
  // Smooth the change of the source course, not the source anatomy itself.
  // This prevents station-by-station artifacts without flattening a real turn.
  const material=points.map((p,i)=>p.clone().sub(e.rest[i]));
  for(let k=0;k<2;k++)for(let i=1;i<count;i++)if(!e.vias.some(v=>v.i===i))material[i].lerp(material[i-1].clone().lerp(material[i+1],.5),.26);
  for(let i=1;i<count;i++)points[i].copy(e.rest[i]).add(material[i]);
  return this.finishPose(e,{points,maxClearanceCorrection:max,layerCorrection:0,ligamentCorrection,branchExcursion});
 }
 finishPose(e,pose){
  const points=pose.points;
  // Resolve concentrated corners as a smooth span (never by adding a
  // repeated sinusoid). Native rest curvature is not a penalty.
  for(let pass=0;pass<38;pass++){
   let worst=0;const old=points.map(p=>p.clone());
   for(let i=1;i<count;i++){
    const u=old[i].clone().sub(old[i-1]),v=old[i+1].clone().sub(old[i]);
    if(u.lengthSq()<1e-11||v.lengthSq()<1e-11)continue;
    const sourceTurn=e.rest[i].clone().sub(e.rest[i-1]).angleTo(e.rest[i+1].clone().sub(e.rest[i]));
    const limit=Math.max(.48,sourceTurn+.31),over=u.angleTo(v)-limit;
    if(over<=0)continue;
    worst=Math.max(worst,over);
    points[i].lerp(old[i-1].clone().lerp(old[i+1],.5),Math.min(.6,.24+over*.28));
   }
   if(worst<.008)break;
  }
  preventBacktracking(points);
  let table=arc(points),length=table[count];
  const rigid=e.L*(e.fractions[0]+e.fractions[1]);
  const target=rigid+(e.L-rigid)*.17;
  if(length<target&&target>.006){
   // A tendon that wraps remains a smooth bow on the route's existing side.
   // Root solve *one* distributed displacement, not alternating bends.
   const axis=points[count].clone().sub(points[0]).normalize(),mid=points[count>>1];
   let side=mid.clone().sub(points[0].clone().lerp(points[count],.5));
   side.addScaledVector(axis,-side.dot(axis));
   if(side.lengthSq()<1e-8){side=e.rest[count>>1].clone().sub(e.rest[0].clone().lerp(e.rest[count],.5));side.addScaledVector(axis,-side.dot(axis));}
   if(side.lengthSq()>1e-8){
    side.normalize();const old=points.map(p=>p.clone());
    let lo=0,hi=Math.min(.038,e.L*.32);
    const move=a=>{for(let i=1;i<count;i++)points[i].copy(old[i]).addScaledVector(side,a*Math.sin(Math.PI*i/count)**1.7);return arc(points);};
    for(let i=0;i<10;i++){const h=(lo+hi)/2;if(move(h)[count]<target)lo=h;else hi=h;}
    table=move(hi);length=table[count];
   }
  }
  pose.arc=table;pose.L=length;return pose;
 }
 addCorrection(arr,index,v,spread){
  for(let i=Math.max(1,index-spread+1);i<Math.min(count,index+spread);i++)arr[i].addScaledVector(v,smooth(1-Math.abs(index-i)/spread)*smooth(Math.min(i,count-i)/4));
 }
 layer(e){
  if(!e.layers.length)return;
  const correction=Array.from({length:count+1},()=>vector());
  for(const l of e.layers){
   const deep=l.other.pose.points[l.j],superficial=e.pose.points[l.i];
   const oldAxis=tangent(l.other.rest,l.j/count,vector()),newAxis=tangent(l.other.pose.points,l.j/count,vector());
   const out=l.normal.clone().applyQuaternion(new Quaternion().setFromUnitVectors(oldAxis,newAxis));
   const delta=superficial.clone().sub(deep),depth=delta.dot(out);
   if(delta.length()>.069||depth>=l.d*.70)continue;
   const amount=Math.min(.022,l.d*.70-depth)*smooth((.069-delta.length())/.023);
   this.addCorrection(correction,l.i,out.multiplyScalar(amount),5);e.pose.layerCorrection=Math.max(e.pose.layerCorrection,amount);
  }
  for(let i=1;i<count;i++)e.pose.points[i].add(correction[i]);
  this.finishPose(e,e.pose);
 }
 deform(e,p,rigid,flexorTunnel=false){
  const q=new Quaternion(),dq=new Quaternion(),inverseQ=new Quaternion(),center=vector(),source=vector(),out=vector(),pos0=vector(),pos1=vector(),srcDir=vector(),dstDir=vector(),corr=vector(),local=p.mesh.matrixWorld.clone().invert(),attr=p.geometry.getAttribute('position');
  const pose=e.pose,prox=e.L*e.fractions[0],dist=e.L*e.fractions[1];
  const endpoint=pose.points[0].distanceTo(e.rest[0])+pose.points[count].distanceTo(e.rest[count]);
  const rest=!p.branches&&endpoint<1e-8&&pose.points.every((p,i)=>p.distanceToSquared(e.rest[i])<1e-14);
  const map=new Array(count+1),rot=new Array(count+1),xcenter=new Array(count+1);
  const belly=e.L-prox-dist,tendonScale=clamp(pose.L*.985/Math.max(prox+dist,1e-10)),poseBelly=Math.max(pose.L-(prox+dist)*tendonScale,.001);
  const radial=Math.sqrt(clamp(belly/poseBelly,.65,1.55));
  const axis=pose.points[count].clone().sub(pose.points[0]).normalize();
  const fullRotation=coherentFrame(e.axis,axis.lengthSq()>.5?axis:e.axis,e.frameFrom);
  if(!flexorTunnel)for(let i=0;i<=count;i++){
   const t=i/count,s=e.arcs[i],bellyPart=clamp((s-prox)/Math.max(.001,belly));
   // A nearly linear excursion across the belly, continuing as a slide
   // in the free tendon and handed over smoothly to the actual digit slip.
   const wristReturn=1-smooth((t-.77)/.23);
   const u=atLength(pose.arc,clamp(excursionStation(s,e.L,pose.L,prox,dist)+pose.branchExcursion*bellyPart*wristReturn,0,pose.L));
   map[i]=u;xcenter[i]=sample(pose.points,u,vector());
   rot[i]=fullRotation;
  }
  const transportRibbon=e.femoralRibbon?(point,w,target)=>transportBranch({a:e.frameFrom,b:e.femoralRibbon.frame,w},point,q,dq,inverseQ,corr,target):null;
  if(e.femoralRibbon?.chart)fitSartoriusChart(e,transportRibbon);
  if(e.femoralRibbon?.abduction)fitSartoriusAbduction(e,transportRibbon);
  for(let i=0;i<attr.count;i++){
   if(rigid){runPoint(e.frameFrom,p.points[i],out);}
   else if(e.femoralRibbon){
    const ribbon=e.femoralRibbon,foot=p.pins[i],point=p.points[i];
    const t=clamp((ribbon.origin-point.y)/ribbon.span),weight=ribbonWeight(t);
    if(foot?.w>.9999)runPoint(foot.frame,point,out);
    else if(!moveSartoriusAbduction(e,point,out,transportRibbon)){
     transportBranch({a:e.frameFrom,b:ribbon.frame,w:weight},point,q,dq,inverseQ,corr,out);
     const flex=smooth((-ribbon.frame.q.x-.28)/.44);
     if(ribbon.chart&&flex>0)shiftSartoriusChart(ribbon.chart,t,out,pos0,pos1,flex);
     // At high flexion, the proximal ribbon goes around two distinct
     // neighbouring contours: the medial/superior rectus shoulder and
     // the free proximal tendon below the rigid ASIS collar. Directions
     // are expressed in the pelvis frame, not relative to the camera.
     if(ribbon.bridgeLift){
      const phase=smooth((-ribbon.frame.q.x-.53)/.277);
      const ridge=smooth((point.y-.754)/.069)*smooth((.905-point.y)/.065);
      out.addScaledVector(corr.set(.74,.52,-.419).applyQuaternion(e.frameFrom.q),phase*ridge*ribbon.bridgeLift);
     }
     if(ribbon.frontLift){
      const flexPeak=smooth((-ribbon.frame.q.x-.68)/.139);
      const freeArc=smooth((point.y-.877)/.024)*smooth((ribbon.origin-point.y)/.018);
      const lift=flexPeak*freeArc*ribbon.frontLift;
      out.addScaledVector(corr.set(-.010,.858,-.514).applyQuaternion(e.frameFrom.q),lift);
     }
    }
   }
   else if(rest){out.copy(p.points[i]);}
   else if(flexorTunnel){
    wristSlipPoint(e.wristSlips,p,i,out);
    out.toArray(p.reference,i*3);
    const pin=p.pins[i];
    if(pin?.w>.9999)runPoint(pin.frame,p.points[i],out);
   }else{
    const t=p.stations[i],x=t*count,j=Math.min(count-1,Math.floor(x)),u=x-j;
    blended(xcenter[j],xcenter[j+1],u,center);sample(e.rest,t,source);
    const blend=smooth((t-e.fractions[0])/.23)*smooth((1-e.fractions[1]-t)/.23)*.36;
    // Identical centre displacement at the genuine material seam. Tendon
    // maintains local cross-section; only interior belly gets radial change.
    out.copy(p.points[i]).sub(source);
    if(blend>0){const along=out.dot(e.axis);out.multiplyScalar(1+(radial-1)*blend).addScaledVector(e.axis,along*(1-radial)*blend);}
    q.copy(rot[j]).slerp(rot[j+1],u);
    out.applyQuaternion(q).add(center);
    const branch=p.branches?.[i];if(branch){
     transportBranch(branch,p.points[i],q,dq,inverseQ,corr,pos1);
     out.lerp(pos1,branch.blend);
    }
    out.toArray(p.reference,i*3);
    const pin=p.pins[i];
    if(pin)out.lerp(runPoint(pin.frame,p.points[i],pos0),pin.w);
   }
   if(rigid||rest)out.toArray(p.reference,i*3);
   out.applyMatrix4(local);
   attr.setXYZ(i,out.x,out.y,out.z);
  }
  if(rigid||e.femoralRibbon){attr.needsUpdate=true;p.geometry.computeVertexNormals();p.geometry.computeBoundingBox();p.geometry.computeBoundingSphere();}
  e.stats={name:e.name,sourceLength:e.L,posedLength:pose.L,proxTendon:prox,distTendon:dist,minimumTendonScale:tendonScale,bellyRatio:poseBelly/Math.max(belly,1e-8),clearanceCorrection:pose.maxClearanceCorrection,layerCorrection:pose.layerCorrection,ligamentCorrection:pose.ligamentCorrection,ligamentSupports:e.overLigament.length,branchExcursion:pose.branchExcursion,wristSlips:e.wristSlips?.slips.length,pins:e.parts.reduce((n,m)=>n+m.pins.filter(Boolean).length,0),originError:e.from.fit,insertionError:e.to.fit};
 }
 snapshot(){return this.active.map(e=>e.stats||{name:e.name,unrendered:true});}
}

function branchCenter(f,s){return s?s.tree.box.getCenter(vector()).applyMatrix4(f.rest):vector().setFromMatrixPosition(f.rest);}
function bindBranches(part,bones,cut,whole=false){
 // Same welded vertex ids at material seams, with a per-component digit
 // assignment distal to the palm; never assign adjacent slip vertices
 // independently to unrelated fingers when the source has separate slips.
 const points=part.points;if(!points.length)return;
 const ys=points.map(p=>p.y).sort((a,b)=>a-b),limit=cut??ys[Math.floor(ys.length*.40)];
 const parent=Array.from({length:points.length},(_,i)=>i),valid=points.map(p=>p.y<=limit);
 const root=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;};
 const join=(a,b)=>{if(valid[a]&&valid[b])parent[root(a)]=root(b);};
 const byPoint=new Map();
 for(let i=0;i<points.length;i++)if(valid[i]){
  const key=points[i].toArray().map(c=>Math.round(c*1e6)).join(',');
  if(byPoint.has(key))join(i,byPoint.get(key));else byPoint.set(key,i);
 }
 const ix=part.base.index;
 for(let i=0;i<(ix?ix.count:points.length)-2;i+=3){
  const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,c=ix?ix.getX(i+2):i+2;
  join(a,b);join(b,c);join(a,c);
 }
 const groups=new Map();
 for(let i=0;i<points.length;i++)if(valid[i]){const r=root(i);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(i);}
 const components=[...groups.values()].map(ids=>({ids,p:mean(ids.map(i=>points[i]))})).sort((a,b)=>a.p.x-b.p.x);
 const significant=components.filter(c=>c.ids.length>=Math.max(6,points.length*.006));
 part.branchGroups=significant.map(c=>c.ids);
 for(const {ids,p} of components){
  const digit=significant.findIndex(c=>c.ids===ids);
  const best=significant.length===bones.length&&digit!==-1?bones[digit]:bones.reduce((a,b)=>p.distanceToSquared(a.center)<p.distanceToSquared(b.center)?a:b);
  for(const i of ids)part.branches[i]=best;
 }
}


// ECRL/ECRB cross the dorsal radius via the second retinacular compartment.
// https://pmc.ncbi.nlm.nih.gov/articles/PMC2664178/
// Ease the native tendon section in the radial groove, distributing the
// correction across whole material bands. The muscle belly, metacarpal pins,
// opposite motions, and other compartments keep their existing transport.
function settleRadialExtensors(entry,key){
 const long=entry.name==='Extensor carpi radialis longus.r';
 if(!long&&entry.name!=='Extensor carpi radialis brevis.r')return;
 const [,motion,amount]=key.split('|');
 if(motion!=='flex'&&motion!=='deviation')return;
 const angle=Number(amount),deviation=motion==='deviation';
 const gain=deviation?smooth(angle/25):smooth(angle/45);
 if(gain===0)return;
 const center=long?(deviation ? .878 : .868):.872;
 const shift=vector().set(deviation ? .00045 : -.0011,0,deviation ? -.00305 : long ? -.0033 : -.0030);
 const p=vector(),inverse=new Matrix4();
 for(const part of entry.parts){
  if(!part.tendon)continue;
  const attr=part.geometry.getAttribute('position'),world=part.mesh.matrixWorld;
  inverse.copy(world).invert();
  let changed=false;
  for(let i=0;i<attr.count;i++){
   if(part.pins[i]?.w>.9999)continue;
   const y=part.points[i].y;
   const start=long?(deviation ? .030 : .028):.026;
   const weight=smooth((y-(center-start))/(long ? .018 : .019))*smooth(((center+.044)-y)/.023);
   // Rejoin the lateral radius above the sloped groove during ulnar deviation.
   const lip=deviation&&long?smooth((y-.895)/.011)*smooth((.935-y)/.019):0;
   if(weight===0&&lip===0)continue;
   p.fromBufferAttribute(attr,i).applyMatrix4(world).addScaledVector(shift,weight*gain);
   p.x-=lip*gain*.00055;
   p.applyMatrix4(inverse);
   attr.setXYZ(i,p.x,p.y,p.z);changed=true;
  }
  if(changed){attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}


// In the sixth dorsal compartment the common ECU tendon slides in the
// ulnar groove, with modest ulnar excursion during wrist flexion.
// https://pubmed.ncbi.nlm.nih.gov/41071141/
// The distal sheath continues close to the triquetrum and should not be
// mistaken for a rigid extension of the tendon. PMID 33846027.
function settleUlnarExtensor(entry,key){
 const humeral=entry.name==='Humeral head of extensor carpi ulnaris.r';
 if(!humeral&&entry.name!=='Ulnar head of extensor carpi ulnaris.r')return;
 const [,motion,value]=key.split('|'),angle=Number(value);
 const flex=motion==='flex'?smooth(angle/55):0;
 const radial=motion==='deviation'?smooth(-angle/18):0;
 if(!flex&&!radial)return;
 const dir=vector().set(.0044*flex+.0011*radial,-.00028*flex,.0012*flex+.0004*radial);
 const p=vector(),back=new Matrix4(),distal=vector().set(.0013,0,-.0012),merge=vector().set(.00055,0,0.0019);
 for(const part of entry.parts){
  const attr=part.geometry.getAttribute('position'),world=part.mesh.matrixWorld;
  back.copy(world).invert();
  let changed=false;
  for(let i=0;i<attr.count;i++){
   const y=part.points[i].y,pin=part.pins[i]?.w||0;
   if(pin>.9999)continue;
   // Apply a continuous band to both material primitives, including
   // their common myotendinous boundary, so the seam cannot open.
   const center=radial?.875:.860;
   const band=smooth((y-center+0.028)/0.02)*smooth((center+.043-y)/.017);
   const crossing=radial*smooth((y-.826)/.015)*smooth((.867-y)/.017);
   // Blend the short proximal head into the common distal tendon.
   const mergeBlend=humeral?flex*smooth((y-.833)/.008)*smooth((.858-y)/.014):0;
   if(band<1e-8&&crossing<1e-8&&mergeBlend<1e-8)continue;
   p.fromBufferAttribute(attr,i).applyMatrix4(world)
    .addScaledVector(dir,band).addScaledVector(distal,crossing).addScaledVector(merge,mergeBlend).applyMatrix4(back);
   attr.setXYZ(i,p.x,p.y,p.z);changed=true;
  }
  if(changed){attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}
