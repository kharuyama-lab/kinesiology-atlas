import {endpointFlexReference as priorEndpoint} from './shoulder-lat-endpoint-v56-data.mjs?v=56base';
import {endpointFlexReference} from './shoulder-lat-endpoint-data.mjs?v=lat-order-59d';
import {teresAbdOrder} from './shoulder-teres-abd-order-data.mjs?v=lat-order-59d';
import {Matrix4,Vector3} from 'three';
import {abductionSurface as baked} from './shoulder-abduction-surface-data.mjs?v=51f';
import {terminalFlexTransfer} from './shoulder-lat-terminal-transfer.mjs?v=53g';
import {medialResidual} from './shoulder-lat-medial-residual-data.mjs?v=54a';
import {medialRim} from './shoulder-lat-medial-edge-data.mjs?v=53i';
import {anteriorTendonClearance} from './shoulder-lat-anterior-tendon-data.mjs?v=52d';
import {commonLatStop} from './shoulder-lat-common-footprint-data.mjs?v=52c';
import {axillaryRim} from './shoulder-lat-axillary-rim-data.mjs?v=52b';

const sets=new Map(),bindings=new WeakMap(),rimBindings=new WeakMap(),stopBindings=new WeakMap(),tendonBindings=new WeakMap(),medialBindings=new WeakMap(),residualBindings=new WeakMap(),terminalBindings=new WeakMap(),p=new Vector3(),d=new Vector3(),back=new Matrix4(),rest=new Vector3();
const endpointBindings=new WeakMap(), priorEndpointBindings=new WeakMap(), teresOrderBindings=new WeakMap();
const step=3,unit=.00001,hash=(x,y,z)=>x+','+y+','+z;
function intArray(s,Type){
 const b=atob(s),raw=Uint8Array.from(b,c=>c.charCodeAt(0));
 const view=new DataView(raw.buffer),k=Type.BYTES_PER_ELEMENT,a=new Type(raw.length/k);
 for(let i=0;i<a.length;i++)a[i]=k===4?view.getInt32(i*4,true):view.getInt16(i*2,true);
 return a;
}
function bind(entry,e,stop=false){
 const m=entry.surface;
 if(!e||!m||Math.abs(m.rest.length-e.size)>4)return null;
 if(!sets.has(e))sets.set(e,[intArray(e.coords,Int32Array),intArray(e.corr,Int16Array)]);
 const [coords,values]=sets.get(e),n=coords.length/3,bin=new Map(),h=16;
 for(let i=0;i<n;i++){
  const j=i*3,key=hash(Math.floor(coords[j]/h),Math.floor(coords[j+1]/h),Math.floor(coords[j+2]/h));
  if(!bin.has(key))bin.set(key,[]);bin.get(key).push(i);
 }
 const source=new Int32Array(m.rest.length).fill(-1),used=new Set();
 for(const [i,v] of m.rest.entries()){
  if(m.anchor[i]&&!stop)continue;
  const x=Math.floor(v.x*1e6/h),y=Math.floor(v.y*1e6/h),z=Math.floor(v.z*1e6/h);
  let dist=(10e-6)**2,best=-1;
  for(let a=x-1;a<=x+1;a++)for(let b=y-1;b<=y+1;b++)for(let c=z-1;c<=z+1;c++)
   for(const j of (bin.get(hash(a,b,c))??[])){
    const q=rest.set(coords[3*j]*1e-6,coords[3*j+1]*1e-6,coords[3*j+2]*1e-6).distanceToSquared(v);
    if(q<dist){best=j;dist=q;}
   }
  if(best>=0){source[i]=best;used.add(best);}
 }

 if(used.size<n*.985)return null;
 const parts=entry.parts.map((part,k)=>{
  const vertex=[],commands=[],map=m.maps[k];
  for(let i=0;i<map.length;i++)if(source[map[i]]>=0&&(stop||!(part.pins[i]?.w>.9999))){
   vertex.push(i);commands.push(source[map[i]]*e.dims);
  }
  return [vertex,commands];
 });
 return {parts,values,magnitude:new Float32Array(n*e.dims),stride:n*e.dims,dims:e.dims};
}
const tangent=(a,b)=>a*b>0?2*a*b/(a+b):0;
function apply(entry,angle,table,cache,xOnly=false,frame=null,native=false){
 if(!entry)return;
 if(!cache.has(entry))cache.set(entry,bind(entry,table,native));
 const plan=cache.get(entry);if(!plan)return;
 const {values,magnitude,stride}=plan;
 const last=(table.count??51)-2;
 const a=Math.max(0,Math.min(last+1,(angle-(table.start??0))/(table.step??step)));
 const i=Math.min(last,Math.floor(a)),t=a-i,t2=t*t,t3=t*t*t;
 const k=i*stride,l=k+stride;
 for(let j=0;j<stride;j++){
  const p=values[k+j],q=values[l+j],D=q-p;
  const m=i>0?tangent(p-values[k-stride+j],D):0;
  const n=i<last?tangent(D,values[l+stride+j]-q):0;
  magnitude[j]=unit*(p+D*(3*t2-2*t3)+m*(t3-2*t2+t)+n*(t3-t2));
 }
 for(const [k,part] of entry.parts.entries()){
  const g=part.mesh.geometry;
  // This display mesh is a new copy of the native pose on each update;
  // repeated visibility toggles must not compound the correction.
  if(!native&&g===part.geometry)continue;
  const [vertex,commands]=plan.parts[k],v=g.getAttribute('position'),W=part.mesh.matrixWorld;
  back.copy(W).invert();let moved=false;
  for(let j=0;j<vertex.length;j++){
   const h=commands[j],i=vertex[j];
   if(frame){
    const x=magnitude[h],y=magnitude[h+1],z=magnitude[h+2],m=frame.elements;
    d.set(m[0]*x+m[4]*y+m[8]*z,m[1]*x+m[5]*y+m[9]*z,m[2]*x+m[6]*y+m[10]*z);
   }else if(table.dims===2)d.set(magnitude[h],0,magnitude[h+1]);
   else if(table.dims===3)d.set(magnitude[h],magnitude[h+1],magnitude[h+2]);
   else if(xOnly)d.set(magnitude[h],0,0);else d.set(0,0,magnitude[h]);
   if(d.lengthSq()<1e-12)continue;
   p.fromBufferAttribute(v,i).applyMatrix4(W).add(d).applyMatrix4(back);
   v.setXYZ(i,p.x,p.y,p.z);moved=true;
  }
  if(moved){v.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();}
 }
}
let wholeTarget=null,wholeBins=null;
function bindWholeEndpoint(entry){
 const m=entry.surface,e=endpointFlexReference,h=46;
 if(!m||Math.abs(m.rest.length-e.size)>5)return null;
 if(!wholeTarget){
  wholeTarget=intArray(e.target,Int32Array);
  const src=intArray(e.coords,Int32Array);
  wholeBins=new Map();
  for(let i=0;i<src.length;i+=3){
   const x=src[i],y=src[i+1],z=src[i+2],K=hash(Math.floor(x/h),Math.floor(y/h),Math.floor(z/h));
   if(!wholeBins.has(K))wholeBins.set(K,[]);
   wholeBins.get(K).push([i,x,y,z]);
  }
 }
 const mapp=new Int32Array(m.rest.length).fill(-1);
 let number=0;
 for(let k=0;k<m.rest.length;k++){
  const r=m.rest[k],x=r.x*1e6,y=r.y*1e6,z=r.z*1e6;
  const i=Math.floor(x/h),j=Math.floor(y/h),l=Math.floor(z/h);
  let best=47*47;
  for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++)for(let c=l-1;c<=l+1;c++)
   for(const [vi,X,Y,Z] of wholeBins.get(hash(a,b,c))??[]){
    const v=(x-X)**2+(y-Y)**2+(z-Z)**2;
    if(v<best){best=v;mapp[k]=vi;}
   }
  if(mapp[k]>=0)number++;
 }
 return {maps:m.maps.map(arr=>Int32Array.from(arr,k=>mapp[k])),number,total:m.rest.length};
}
function applyWholeEndpoint(entry,angle){
 if(!endpointBindings.has(entry))endpointBindings.set(entry,bindWholeEndpoint(entry));
 const B=endpointBindings.get(entry);
 if(!B||B.number<B.total*.997)return;
 const s=(angle-135)/15,weight=s*s*(3-2*s);
 let touched=0;
 for(let k=0;k<entry.parts.length;k++){
  const part=entry.parts[k],g=part.mesh.geometry;
  if(g===part.geometry)continue;
  const v=g.getAttribute('position'),W=part.mesh.matrixWorld,map=B.maps[k];
  back.copy(W).invert();
  for(let i=0;i<map.length;i++){
   const j=map[i];if(j<0)continue;
   d.set(wholeTarget[j]*1e-6,wholeTarget[j+1]*1e-6,wholeTarget[j+2]*1e-6);
   p.fromBufferAttribute(v,i).applyMatrix4(W).lerp(d,weight).applyMatrix4(back);
   v.setXYZ(i,p.x,p.y,p.z);touched++;
  }
  v.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 }
 if(typeof document!=='undefined'&&new URLSearchParams(location.search).has('qa')){
  document.documentElement.dataset.latEndpoint=B.number+'/'+B.total;
  document.documentElement.dataset.latApplied=angle+':'+touched;
 }
}
const openAbduction=key=>key.startsWith('shoulder|abd|')?Number(key.split('|')[2]):0;
export function settleAbductionTeres(entry,key){
 const a=openAbduction(key);
 if(entry&&a>135&&a<=150){
  apply(entry,a,teresAbdOrder,teresOrderBindings,false,null,true);
  if(typeof document!=='undefined'&&new URLSearchParams(location.search).has('qa')){
   const b=teresOrderBindings.get(entry);
   document.documentElement.dataset.teresOrder=a+':'+(b?.parts.reduce((n,p)=>n+p[0].length,0)??0);
  }
 }
}
export function settleAbductionLat(entry,key){
 const a=openAbduction(key);
 if(a>0&&a<150&&entry){
  apply(entry,a,baked[entry.name],bindings);
  apply(entry,a,axillaryRim,rimBindings,true);
 }
 if(a>0&&a<=150&&entry?.frameTo?.delta)apply(entry,a,anteriorTendonClearance,tendonBindings,false,entry.frameTo.delta);
 if(a>0&&a<150&&entry)apply(entry,a,medialRim,medialBindings);
 if(a>0&&a<150&&entry)apply(entry,a,medialResidual,residualBindings);
 if(a>111&&a<=150&&entry)apply(entry,a,terminalFlexTransfer,terminalBindings);
 // Establish the final target before editing the trajectory; this small
 // ease-in only avoids a discontinuity when reaching that target.
 if(a>137&&a<=150&&entry)apply(entry,a,priorEndpoint,priorEndpointBindings);
 if(a>135&&a<=150&&entry)applyWholeEndpoint(entry,a);
}


// Share the flexion-verified footprint and nearby tendon, attached to
// the humerus in its own frame. Y is not projected onto the screen.
export function applyShoulderLatFootprint(entry,axial=false){
 const T=entry?.frameTo?.delta;if(!T)return;
 if(!stopBindings.has(entry))stopBindings.set(entry,bind(entry,commonLatStop,true));
 const plan=stopBindings.get(entry);if(!plan)return;
 if(axial&&!plan.roll){
  const c=entry.surface,pins=c.rest.filter((_,i)=>c.anchor[i]===entry.frameTo),weights=new Map();
  plan.roll=plan.parts.map(([ids],k)=>Float32Array.from(ids,i=>{
   const h=c.maps[k][i];if(c.anchor[h]===entry.frameTo)return 1;
   if(weights.has(h))return weights.get(h);
   let d=.013**2;for(const q of pins)d=Math.min(d,c.rest[h].distanceToSquared(q));
   const t=Math.max(0,Math.min(1,(Math.sqrt(d)-.001)/.012)),w=1-t*t*(3-2*t);
   weights.set(h,w);return w;
  }));
 }
 const m=T.elements,c=plan.values;
 for(const [k,part] of entry.parts.entries()){
  const g=part.geometry,v=g.getAttribute('position'),W=part.mesh.matrixWorld;
  const [ids,commands]=plan.parts[k];back.copy(W).invert();let moved=false;
  for(let j=0;j<ids.length;j++){
   const i=ids[j],h=commands[j],x=c[h]*unit,y=c[h+1]*unit,z=c[h+2]*unit;
   d.set(m[0]*x+m[4]*y+m[8]*z,m[1]*x+m[5]*y+m[9]*z,m[2]*x+m[6]*y+m[10]*z);
   if(axial)d.multiplyScalar(plan.roll[k][j]);
   if(d.lengthSq()<1e-12)continue;
   p.fromBufferAttribute(v,i).applyMatrix4(W).add(d).applyMatrix4(back);
   v.setXYZ(i,p.x,p.y,p.z);moved=true;
  }
  if(moved){v.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();}
 }
}
