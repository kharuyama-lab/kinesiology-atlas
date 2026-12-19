import {Matrix4,Vector3} from 'three';

const muscles=new Set([
 'Flexor digitorum profundus.r',
 'Humero-ulnar head of flexor digitorum superficialis.r',
 'Radial head of flexor digitorum superficialis.r'
]);
const smooth=v=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));

// Illustrative excursion from the pinned atlas, not an EMG or force model.
// Both superficial heads share a tendon; the same axial map is used for the
// occupied FDP/FDS forearm layers instead of independently bowing each mesh.
// The free tunnel exit/palm and independent digital slips remain untouched.
export const FLEXOR_SLEEVE_END=.842;
export function flexorBellyExcursion(name,key){
 if(!muscles.has(name)||typeof key!=='string')return 0;
 const [region,mode,value]=key.split('|'),v=Number(value);
 if(region!=='wristHand'||!Number.isFinite(v))return 0;
 if(mode==='flex'){
  const arc=Math.sin(clamp(v,-55,65)*Math.PI/180);
  return arc*(.01185+.00348*arc);
 }
 if(mode==='grasp')return .011*Math.sin(clamp(v,0,75)*Math.PI/150);
 return 0;
}
export function flexorBellyWeight(y){
 return smooth((y-FLEXOR_SLEEVE_END)/.037)*smooth((1.055-y)/.128);
}
// Fade into the measured native attachment samples across the whole adjacent
// group. A hard pinned/unpinned boundary would otherwise fold real triangles
// as the muscle belly moves, even though the exact bone pins never move.
function attachmentWeights(entry,neighborhood){
 const anchors=(neighborhood||[entry]).filter(e=>muscles.has(e.name))
  .flatMap(e=>e.parts.flatMap(p=>p.points.filter((_,i)=>p.pins[i]?.w>.9999)));
 return entry.parts.map(p=>Float32Array.from(p.points.map(v=>{
  if(!flexorBellyWeight(v.y))return 0;
  let d=.026**2;
  for(const a of anchors){
   const y=v.y-a.y;if(y*y>=d)continue;
   d=Math.min(d,v.distanceToSquared(a));
   if(d===0)break;
  }
  return smooth((Math.sqrt(d)-.001)/.025);
 })));
}
export function poseFlexorBelly(entry,key,neighborhood){
 const delta=flexorBellyExcursion(entry.name,key);
 if(delta===0)return 0;
 const p=new Vector3(),inverse=new Matrix4();
 const weights=entry.flexorFootprint??=attachmentWeights(entry,neighborhood);
 for(const [pi,part] of entry.parts.entries()){
  const geometry=part.geometry,attr=geometry.getAttribute('position'),m=part.mesh.matrixWorld;
  inverse.copy(m).invert();let changed=false;
  for(let i=0;i<attr.count;i++){
   const source=part.points[i];
   const x=(source.x+.238)/.014,y=(source.y-.934)/.030,z=(source.z-.002)/.014;
   // Preserve the native FDP wrap at the ulnar cortex on lengthening.
   // This local taper fixes the observed distal excursion into the shaft
   // without lifting the deep flexor toward the overlying FDS layer.
   const cortex=delta<0?smooth(1-x*x-y*y-z*z):0;
   const weight=flexorBellyWeight(source.y)*(1-.84*cortex)*weights[pi][i];
   if(weight<=1e-8||part.pins[i]?.w>.9999)continue;
   p.fromBufferAttribute(attr,i).applyMatrix4(m);
   p.y+=delta*weight;
   p.applyMatrix4(inverse);attr.setXYZ(i,p.x,p.y,p.z);
   changed=true;
  }
  if(changed){
   attr.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  }
 }
 return delta;
}
