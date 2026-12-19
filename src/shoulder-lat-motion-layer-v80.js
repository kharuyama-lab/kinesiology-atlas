// One borrowed pair of indexed meshes across the whole abduction, bound
// to the original two materials. Only the opt-in motion review loads it.
import {boundsForFrame,boundsAtHeight} from './shoulder-lat-motion-limit.js?v=73a';
import {BufferGeometry,BufferAttribute,Matrix4,Box3,Vector3,Sphere,DynamicDrawUsage,Line,LineDashedMaterial} from 'three';
let motion,limit,comparisonLines;
const states=new WeakMap(), inv=new Matrix4();
function decode(s,int){
 const bytes=Uint8Array.from(atob(s),x=>x.charCodeAt(0));
 const d=new DataView(bytes.buffer);
 return (int?Int16Array:Uint16Array).from({length:bytes.length/2},(_,i)=>int?d.getInt16(i*2,true):d.getUint16(i*2,true));
}
function decodeFloat(s){
 const bytes=Uint8Array.from(atob(s),x=>x.charCodeAt(0)), d=new DataView(bytes.buffer);
 return Float32Array.from({length:bytes.length/4},(_,i)=>d.getFloat32(i*4,true));
}
export async function prepareLatMotion(){
 if(motion)return;
 const [{latMotion},{axillaEnvelope:e}]=await Promise.all([import('./shoulder-lat-motion-review-data.mjs?v=73a'),import('./shoulder-lat-motion-envelope-v80.mjs')]);
 const cross=decode(e.limit,true);
 limit={cross,n:cross.length/2,start:e.y0,pitch:e.dz,pivot:e.pivot,foot:e.foot,static:e.static,mouth:e.mouth?.map(p=>p.map(n=>n*.001)),bridge:e.bridge?.map(s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0))),collar:e.collar.map(s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0))),resid:e.resid.map(s=>decode(s,true)),upper:e.upperSync?.map(s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)))};
 if(e.flow){
  const f=e.flow;
  limit.flow={...f,data:decode(f.data,true),weight:f.weight.map(s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0)))};
 }
 if(e.timeFair){
  const {step,unit,count,parts:source,lower}=e.timeFair;
  const parts=source.map(([ids,raw],i)=>{
   const lookup=new Int32Array(latMotion.groups[0][i][2]).fill(-1),actual=decode(ids,false);
   for(let j=0;j<actual.length;j++)lookup[actual[j]]=j*count*3;
   return {lookup,delta:decode(raw,true)};
  });
  limit.timeFair={step,unit,count,parts,lower};
 }
 const slide=(field,stride=1,group=0)=>{
  if(!field)return null;
  const {count,parts}=field;
  return {count,parts:parts.map(([ids,raw],i)=>{
   const lookup=new Int32Array(latMotion.groups[group][i][2]).fill(-1),ix=decode(ids,false);
   for(let j=0;j<ix.length;j++)lookup[ix[j]]=j*count*stride;
   return {lookup,delta:decode(raw,true),stride};
  })};
 };
 limit.abductionCourse=slide(e.abductionCourse);
 limit.dorsalSeat=slide(e.dorsalSeat);
 limit.thoracicLayer=slide(e.thoracicLayer,2);
 if(e.wrapTransfer)limit.wrapTransfer=e.wrapTransfer.groups.map((parts,i)=>slide({count:e.wrapTransfer.count,parts},e.wrapTransfer.stride??2,i));
 if(e.distalCollar)limit.distalCollar={parts:e.distalCollar.parts.map(([w,p])=>({weights:decode(w,false),neutral:decodeFloat(p)}))};
 comparisonLines=e.guideLines;
 motion={...latMotion,groups:latMotion.groups.map(p=>p.map(([a,b,n])=>({count:n,v:decode(a,true),indices:decode(b,false)})))};
}
export function makeLatOutlineGuides(){
 if(!comparisonLines)return new Map();
 const map=new Map();
 for(const [i,view] of ['front','lateral'].entries()){
  const geo=new BufferGeometry(),pos=new BufferAttribute(new Float32Array(comparisonLines[i]),3);
  geo.setAttribute('position',pos);
  const material=new LineDashedMaterial({color:0x7de8fa,dashSize:.004,gapSize:.002,depthTest:false,transparent:true,opacity:.95});
  const line=new Line(geo,material);line.computeLineDistances();line.renderOrder=200;line.visible=false;
  map.set(view,line);
 }
 return map;
}
export function restoreLatMotion(e){
 const stored=states.get(e);if(!stored)return;
 for(const [j,p] of e.parts.entries())if(p.mesh.geometry===stored[j].geo)p.mesh.geometry=p.geometry;
}
const tangent=(a,b)=>a*b>0?2*a*b/(a+b):0;
export function drawLatMotion(e,angle,applyFlow=true){
 if(!motion||!e)return;
 const group=e.name==='Latissimus dorsi muscle.r'?0:1,parts=motion.groups[group];
 if(e.parts.length!==parts.length)throw Error('Abduction surface parts do not match.');
 let plan=states.get(e);
 if(!plan){
  plan=parts.map(({count,indices,v})=>{
   const geo=new BufferGeometry(),position=new BufferAttribute(new Float32Array(count*3),3).setUsage(DynamicDrawUsage);
   geo.setIndex(new BufferAttribute(indices,1));geo.setAttribute('position',position);
   const box=new Box3(),q=new Vector3();
   for(let j=0;j<v.length;j+=3)box.expandByPoint(q.set(motion.center[0]+1e-5*v[j],motion.center[1]+1e-5*v[j+1],motion.center[2]+1e-5*v[j+2]));
   return {geo,position,sphere:box.getBoundingSphere(new Sphere())};
  });
  states.set(e,plan);
 }
 const a=Math.min(motion.count-1,Math.max(0,angle/motion.step)),j=Math.min(motion.count-2,Math.floor(a)),t=a-j,t2=t*t,t3=t2*t;
 const h=3*t2-2*t3,g0=t3-2*t2+t,g1=t3-t2;
 const envelope=group===0&&angle<150?boundsForFrame(limit,j,t):null;
 let flow;
 if(applyFlow && group===0 && angle>0 && angle<150 && limit.flow){
  const {data,axis,stations,weight}=limit.flow;
  const interpolate=(l,r,a,b)=>l+h*(r-l)+g0*tangent(l-a,r-l)+g1*tangent(r-l,b-r);
  const ra=Math.max(0,j-1),rb=Math.min(motion.count-1,j+2),n=stations*3;
  const lo=interpolate(axis[j][0],axis[j+1][0],axis[ra][0],axis[rb][0])*1e-5;
  const hi=interpolate(axis[j][1],axis[j+1][1],axis[ra][1],axis[rb][1])*1e-5;
  const p=new Float32Array(n);
  for(let l=0;l<n;l++)p[l]=interpolate(data[j*n+l],data[(j+1)*n+l],data[ra*n+l],data[rb*n+l])*1e-5;
  flow={p,stations,lo,hi,weight};
 }
 let timeFair;
 if(applyFlow && group===0 && angle>0 && angle<150 && limit.timeFair){
  const {step,unit,count,parts,lower}=limit.timeFair;
  const a=angle/step,j=Math.min(count-2,Math.floor(a)),t=a-j,t2=t*t,t3=t2*t;
  timeFair={j,h:3*t2-2*t3,g0:t3-2*t2+t,g1:t3-t2,
    lower:((1-t)*lower[j]+t*lower[j+1])*1e-5+.004,unit,count,parts};
 }
 let stance=0;
 const slide=applyFlow && (group===0||limit.wrapTransfer) && angle>0 && angle<150;
 if(slide){
  const j=Math.min(149,Math.floor(angle)),v=angle-j,v2=v*v,v3=v2*v;
  stance={j,h:3*v2-2*v3,g0:v3-2*v2+v,g1:v3-v2};
 }
 const correction=(part,vertex,axis=0)=>{
  const base=part.lookup[vertex];if(base<0)return 0;
  const {j,h,g0,g1}=stance, {delta:d,stride:s}=part, i=base+s*j+axis,u=d[i],v=d[i+s],step=v-u;
  const before=j>0?tangent(u-d[i-s],step):0, after=j<149?tangent(step,d[i+2*s]-v):0;
  return (u+h*step+g0*before+g1*after)*1e-5;
 };
 const inset=.00018*Math.min(1,Math.max(0,150-angle)/.8);
 for(const [k,{geo,position,sphere}] of plan.entries()){
  const p=e.parts[k];inv.copy(p.mesh.matrixWorld).invert();const M=inv.elements;
  const {v,count}=parts[k],n=count*3,left=j*n,right=left+n;
  const anchored=applyFlow&&group===0&&angle>0?limit.distalCollar?.parts[k]:null;
  const get=(l)=>{
   const i=l+left,r=l+right,P=v[i],Q=v[r],d=Q-P;
   const v0=j>0?tangent(P-v[i-n],d):d;
   const v1=j<motion.count-2?tangent(d,v[r+n]-Q):d;
   return (P+h*d+g0*v0+g1*v1)*1e-5;
  };
  for(let i=0;i<n;i+=3){
   const vertex=i/3, w=anchored?anchored.weights[vertex]/65535.:1.;
   if(w===0.){
    const q=anchored.neutral,x=q[i],y=q[i+1],z=q[i+2];
    position.array[i]=M[0]*x+M[4]*y+M[8]*z+M[12];
    position.array[i+1]=M[1]*x+M[5]*y+M[9]*z+M[13];
    position.array[i+2]=M[2]*x+M[6]*y+M[10]*z+M[14];
    continue;
   }
   let x=get(i)+motion.center[0],z=get(i+2)+motion.center[2],y=get(i+1)+motion.center[1];
   if(envelope&&limit.collar[k][vertex]&&!limit.upper?.[k][vertex]){
    const [u,w]=boundsAtHeight(envelope,y,(limit.bridge?.[k][vertex]??0)/255),r=limit.resid[k],compliance=limit.collar[k][vertex]/255;
    x+=compliance*(Math.max(0,u+r[2*vertex]*1e-5-x)+inset);
    z+=compliance*(Math.max(0,w+r[2*vertex+1]*1e-5-z)+inset);
   }
   if(flow && y>flow.lo && y<flow.hi && flow.weight[k][vertex]){
    const q=(flow.stations-1)*(y-flow.lo)/(flow.hi-flow.lo);
    const j0=Math.min(flow.stations-2,Math.floor(q)),t=q-j0;
    const a=3*j0,p=flow.p;
    const read=(l)=>{
     const u=p[a+l],v=p[a+l+3],d=v-u;
     const left=j0>0?tangent(u-p[a+l-3],d):d;
     const right=j0<flow.stations-2?tangent(d,p[a+l+6]-v):d;
     return u+(3*t*t-2*t*t*t)*d+(t*t*t-2*t*t+t)*left+(t*t*t-t*t)*right;
    };
    const edge=read(0),width=Math.max(.009,read(1)),flare=read(2);
    if(flare>0 && x>edge){
     const r=Math.min(1,(x-edge)/width);
     // The mapping is monotone in x: the rim and the endpoints never cross.
     x-=flare*r*r*(3-2*r)*flow.weight[k][vertex]/255;
    }
   }
   if(timeFair && y>timeFair.lower){
    const {j,h,g0,g1,unit,count,parts}=timeFair;
    const k0=parts[k].lookup[vertex];
    if(k0>=0){
     const d=parts[k].delta;
     const start=k0+3*j;
     const next=j<count-2,prev=j>0;
     const sample=(s)=>{
      const q=start+s,p=d[q],r=d[q+3],v=r-p;
      const a=prev?tangent(p-d[q-3],v):v;
      const b=next?tangent(v,d[q+6]-r):v;
      return (p+h*v+g0*a+g1*b)*unit;
     };
     x+=sample(0);y+=sample(1);z+=sample(2);
    }
   }
   if(stance && group===0){
    if(angle>19 && angle<108 && limit.abductionCourse)x+=correction(limit.abductionCourse.parts[k],vertex);
    if(y>1.144 && limit.dorsalSeat)z+=correction(limit.dorsalSeat.parts[k],vertex);
    if(y>1.144 && angle<118 && limit.thoracicLayer){
     const p=limit.thoracicLayer.parts[k];
     x+=correction(p,vertex);z+=correction(p,vertex,1);
    }
   }
   if(w<1.){
    const q=anchored.neutral;
    x=q[i]+w*(x-q[i]);
    y=q[i+1]+w*(y-q[i+1]);
    z=q[i+2]+w*(z-q[i+2]);
   }
   if(stance && limit.wrapTransfer){
    const field=limit.wrapTransfer[group].parts[k];
    x+=correction(field,vertex);
    if(field.stride===3){y+=correction(field,vertex,1);z+=correction(field,vertex,2);}else z+=correction(field,vertex,1);
   }
   position.array[i]=M[0]*x+M[4]*y+M[8]*z+M[12];position.array[i+1]=M[1]*x+M[5]*y+M[9]*z+M[13];position.array[i+2]=M[2]*x+M[6]*y+M[10]*z+M[14];
  }
  position.needsUpdate=true;geo.computeVertexNormals();
  (geo.boundingSphere??=new Sphere()).copy(sphere).applyMatrix4(inv);
  p.mesh.geometry=geo;
 }
 if(typeof document!=='undefined')document.documentElement.dataset[group===0?'latMotionAngle':'teresMotionAngle']=String(angle);
}
