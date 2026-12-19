import {Quaternion,Vector3} from 'three';
import {buildSlipHinges,relaxSlipHinges} from './wrist-slip-transport.js';

// These extensor tendons retain their visible source geometry. Compartments
// IV (EDC/EIP) and V (EDM) are separate beneath the dorsal retinaculum.
// A fixed forearm span is handed to the carpal rows before fitting the
// phalangeal slips, so finger motion cannot lift the retinacular span.
// Anatomical reference: https://pmc.ncbi.nlm.nih.gov/articles/PMC4579750/
const controls={
 'Extensor digitorum.r':{base:'Radius.r',row:'Lunate bone.r',palm:3,prox:.865},
 'Extensor indicis.r':{base:'Radius.r',row:'Lunate bone.r',palm:2,prox:.863,digit:'second',depth:3},
 'Extensor digiti minimi.r':{base:'Ulna.r',row:'Triquetrum bone.r',palm:5,prox:.864,digit:'fifth',depth:1}
};
const digits=['first','second','third','fourth','fifth'];
const met=d=>d[0].toUpperCase()+d.slice(1)+' metacarpal bone.r';
const ph=(s,d)=>s+' phalanx of '+d+' finger of hand.r';
// Atlas joint centers: material-coordinate transitions, not free-space anchors.
const yj={second:[.77326,.73662,.71988],third:[.77372,.73198,.71040],fourth:[.77752,.73943,.71910],fifth:[.78624,.75289,.73609]};
const vec=()=>new Vector3(),quat=()=>new Quaternion();
const smooth=x=>{const t=Math.min(1,Math.max(0,x));return t*t*(3-2*t);};
function blend(weights,point,out,q,d){
 let qx=0,qy=0,qz=0,qw=0,dx=0,dy=0,dz=0,dw=0;
 const ref=weights.reduce((a,b)=>b[1]>a[1]?b:a)[0].q;
 for(const [frame,amount] of weights){
  if(amount<=1e-7)continue;
  const a=frame.q,b=frame.d,k=a.dot(ref)<0?-amount:amount;
  qx+=a.x*k;qy+=a.y*k;qz+=a.z*k;qw+=a.w*k;
  dx+=b.x*k;dy+=b.y*k;dz+=b.z*k;dw+=b.w*k;
 }
 const l=1/Math.hypot(qx,qy,qz,qw);
 q.set(qx*l,qy*l,qz*l,qw*l);
 d.set(dx*l,dy*l,dz*l,dw*l).multiply(q.conjugate());
 out.copy(point).applyQuaternion(q.conjugate());
 out.x+=2*d.x;out.y+=2*d.y;out.z+=2*d.z;return out;
}
export function setupDorsalTransport(route,frames){
 const policy=controls[route.name];if(!policy)return null;
 const get=n=>frames.get(n);
 const main=[get(policy.base),get(policy.row),get(met(digits[policy.palm-1]))];
 if(main.some(p=>!p))return null;
 const lanes=new Map(Object.entries(yj).map(([digit,issues])=>[digit,{
  frames:[get(met(digit)),...['Proximal','Middle','Distal'].slice(0,policy.depth||2).map(k=>get(ph(k,digit)))],
  ends:issues.map(y=>y-.013)
 }]));
 function identify(part,i){return policy.digit||part.branches?.[i]?.bone?.match(/of (\w+) finger/)?.[1];}
 for(const part of route.parts)part.points.forEach((p,i)=>{
  const lane=lanes.get(identify(part,i)),pin=part.pins[i];
  if(!lane||!(pin?.w>.9999))return;
  const idx=lane.frames.indexOf(pin.frame);
  for(let j=0;j<idx;j++)lane.ends[j]=Math.max(lane.ends[j],p.y);
 });
 const terms=new Map();
 for(const part of route.parts){
  const bindings=part.points.map((p,i)=>{
   const lane=lanes.get(identify(part,i)),axial=p.y;
   const hand=smooth((policy.prox-axial)/.038),palm=smooth((.853-axial)/.035);
   const weights=[[main[0],1-hand],[main[1],hand*(1-palm)]];
   const h=hand*palm;
   if(lane&&lane.frames.every(Boolean)&&axial<.808){
    const t=smooth((.808-axial)/.017);
    weights.push([main[2],h*(1-t)]);
    const gate=lane.frames.slice(1).map((f,j)=>smooth((lane.ends[j]+.029-axial)/.029));
    for(let j=1;j<gate.length;j++)gate[j]=Math.min(gate[j-1],gate[j]);
    weights.push([lane.frames[0],h*t*(1-gate[0])]);
    for(let j=0;j<gate.length;j++)weights.push([lane.frames[j+1],h*t*(gate[j]-(gate[j+1]||0))]);
   }else weights.push([main[2],h]);
   return weights;
  });
  terms.set(part,bindings);
 }
 return {terms,hinges:buildSlipHinges(route.parts)};
}
export function poseDorsalTransport(route){
 const {terms}=route.dorsalTransport,out=vec(),q=quat(),d=quat();
 for(const [part,bindings] of terms){
  const attr=part.geometry.getAttribute('position'),inverse=part.mesh.matrixWorld.clone().invert();
  for(let i=0;i<attr.count;i++){
   const point=part.points[i],pin=part.pins[i];
   if(pin?.w>.9999)out.copy(point).applyMatrix4(pin.frame.delta);
   else blend(bindings[i],point,out,q,d);
   out.applyMatrix4(inverse);attr.setXYZ(i,out.x,out.y,out.z);
  }
 }
 relaxSlipHinges(route.dorsalTransport,route.parts);
 for(const [p] of terms){p.geometry.attributes.position.needsUpdate=true;p.geometry.computeVertexNormals();p.geometry.computeBoundingBox();p.geometry.computeBoundingSphere();}
}
