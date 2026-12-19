import {Matrix4,Vector3} from 'three';
import {teresMedialGlide as chart} from './shoulder-teres-major-glide-data.mjs?v=46b';

const wcache=new WeakMap(),point=new Vector3(),delta=new Vector3(),back=new Matrix4();
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const tangent=(a,b)=>a*b>0?2*a*b/(a+b):0;
function bind(e){
 const s=e.surface;
 if(!s||s.rest.length!==chart.count||chart.check.some(([i,x,y,z])=>s.rest[i].distanceToSquared(point.set(x,y,z))>1e-12))return null;
 return chart.weights.map(row=>Float64Array.from(row,(v,i)=>s.anchor[i]?0:v/100000));
}
function sample(keys,a){
 let i=keys.findIndex(k=>k[0]>=a)-1;
 i=Math.min(keys.length-2,Math.max(0,i));
 const left=keys[i],right=keys[i+1],h=right[0]-left[0],t=clamp((a-left[0])/h);
 const p=keys[i-1],q=keys[i+2],out=[];
 for(let j=1;j<4;j++){
  const diff=right[j]-left[j],s=diff/h;
  const m=p?tangent((left[j]-p[j])/(left[0]-p[0]),s)*h:0;
  const n=q?tangent(s,(q[j]-right[j])/(q[0]-right[0]))*h:0;
  out.push(left[j]+diff*t*t*(3-2*t)+m*t*(1-t)**2-n*t*t*(1-t));
 }
 return out;
}
// A small swept contact correction of the free major belly, not a new
// attachment or a depth/render-order trick. Replays the audited motion
// independently of muscle visibility, leaving the accepted LAT mesh intact.
export function poseShoulderTeresMajorGlide(e,key){
 if(e.name!=='Teres major muscle.r'||!key.startsWith('shoulder|flex|'))return;
 const a=Number(key.split('|')[2]),keys=chart.keys;
 if(!(a>keys[0][0]&&a<=keys.at(-1)[0]))return;
 if(!wcache.has(e))wcache.set(e,bind(e));
 const weight=wcache.get(e);if(!weight)return;
 const [start,stop]=chart.handoff, blend=smooth((a-start)/(stop-start));
 const d=sample(keys,a);delta.set(...d).multiplyScalar(.001);
 if(delta.lengthSq()===0)return;
 for(const [k,part] of e.parts.entries()){
  const map=e.surface.maps[k],p=part.geometry.getAttribute('position'),M=part.mesh.matrixWorld;
  back.copy(M).invert();let dirty=false;
  for(let j=0;j<map.length;j++){
   const h=map[j],w=weight[0][h]*(1-blend)+weight[1][h]*blend;if(w===0)continue;
   point.fromBufferAttribute(p,j).applyMatrix4(M).addScaledVector(delta,w).applyMatrix4(back);
   p.setXYZ(j,point.x,point.y,point.z);dirty=true;
  }
  if(dirty){
   p.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
  }
 }
}
