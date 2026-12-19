import {Matrix4,Quaternion,Vector3} from 'three';

export const fplThenarName='Flexor pollicis longus.r';
const smooth=v=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
// The distal tendon takes the native passage round the ulnar edge of the
// trapezium, deep to opponens and superficial FPB. This atlas shows the
// documented variant deep to the deep FPB head as well (PMCID PMC6346359).
// Preserve that passage as the thenar bones rotate; leave the muscle belly
// and terminal thumb trajectory on their existing excursion solution.
export function fplThenarWeights(y){
 return {
  guide:smooth((.869-y)/.022)*smooth((y-.798)/.021),
  carpus:smooth((.864-y)/.030),
  thumb:smooth((.818-y)/.020)
 };
}
export function captureFplThenar(entry,frames){
 if(entry.name!==fplThenarName)return null;
 const carriers=['Lunate bone.r','First metacarpal bone.r','Proximal phalanx of first finger of hand.r'].map(n=>frames.get(n));
 if(carriers.some(b=>!b))return null;
 const rows=[];
 for(const part of entry.parts)if(part.tendon){
  for(let i=0;i<part.points.length;i++){
   const p=part.points[i],w=fplThenarWeights(p.y);
   if(w.guide>1e-7&&!(part.pins[i]?.w>.9999))rows.push({part,i,p,w});
  }
 }
 return {rows,carriers};
}
export function applyFplThenar(chart,key){
 if(!chart?.rows.length)return;
 const [,motion,text]=key.split('|'),angle=Number(text);
 const phase=motion==='grasp'?.46*smooth((angle-33)/18):0;
 const flex=motion==='flex'&&angle>10;
 if(!phase&&!flex)return;
 const [carpus,palm,thumb]=chart.carriers,cInv=new Matrix4();
 const p=new Vector3(),t=new Vector3(),a=new Vector3(),b=new Vector3(),q=new Quaternion();
 let last=null,attr,matrix;
 const finalize=part=>{
  if(!part)return;
  const g=part.geometry;g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 };
 for(const row of chart.rows){
  const {part,i,p:rest,w}=row;
  if(part!==last){
   finalize(last);last=part;attr=part.geometry.attributes.position;matrix=part.mesh.matrixWorld;cInv.copy(matrix).invert();
  }
  p.fromBufferAttribute(attr,i).applyMatrix4(matrix);
  if(flex){
   const field=(x,y,z,rx,ry,rz)=>smooth(1-((rest.x-x)/rx)**2-((rest.y-y)/ry)**2-((rest.z-z)/rz)**2);
   const opponens=field(-.28214,.83789,.03308,.010,.012,.008)*smooth((angle-10)/12)*smooth((53-angle)/14);
   const deepFPB=field(-.27305,.85258,.02980,.008,.009,.007)*smooth((angle-48)/12);
   const amount=.00080*opponens+.00080*deepFPB;
   if(amount>1e-8){p.addScaledVector(t.set(0,0,1).applyQuaternion(palm.q),-amount).applyMatrix4(cInv);attr.setXYZ(i,p.x,p.y,p.z);}
   continue;
  }
  // Interpolate the actual carrier transforms, not a camera direction.
  a.setFromMatrixPosition(carpus.delta);b.setFromMatrixPosition(palm.delta);
  a.lerp(b,w.carpus);q.copy(carpus.q).slerp(palm.q,w.carpus);
  b.setFromMatrixPosition(thumb.delta);a.lerp(b,w.thumb);q.slerp(thumb.q,w.thumb);
  t.copy(rest).applyQuaternion(q).add(a);
  if(t.distanceToSquared(rest)<1e-16&&p.distanceToSquared(rest)<1e-12)continue;
  const band=smooth((.856-rest.y)/.009)*smooth((rest.y-.824)/.010);
  p.lerp(t,w.guide*phase*band).applyMatrix4(cInv);attr.setXYZ(i,p.x,p.y,p.z);
 }
 finalize(last);
}
