import {Vector3,Matrix3,Matrix4} from 'three';
import {wrapChart as chart} from './shoulder-latissimus-axillary-wrap-data.mjs?v=45d';
import {earlyGuard} from './shoulder-latissimus-axillary-early-guard.mjs?v=45e';

const point=new Vector3(),shift=new Vector3(),rotation=new Matrix3(),inv=new Matrix4(),cache=new WeakMap();
let ids,shape,anchors,footprint;
let guardIDs,guardShape,guardMap,guardD;
function read(data, Type){
 const src=atob(data),buffer=new Uint8Array(src.length);
 for(let i=0;i<src.length;i++)buffer[i]=src.charCodeAt(i);
 const out=new Type(src.length/2),view=new DataView(buffer.buffer);
 for(let i=0;i<out.length;i++)out[i]=Type===Uint16Array?view.getUint16(i*2,true):view.getInt16(i*2,true);
 return out;
}
function bind(entry){
 const c=entry.surface;
 if(c.rest.length!==chart.length||chart.origin.some(([i,x,y,z])=>c.rest[i].distanceToSquared(point.set(x,y,z))>1e-12))return null;
 ids??=read(chart.ids,Uint16Array);shape??=read(chart.shape,Int16Array);
 anchors??=read(chart.anchors,Uint16Array);footprint??=read(chart.footprint,Int16Array);
 const map=new Int32Array(chart.length).fill(-1),boneMap=new Int32Array(chart.length).fill(-1),d=new Float32Array(ids.length*3);
 for(let j=0;j<ids.length;j++)map[ids[j]]=3*j;
 for(let j=0;j<anchors.length;j++)if(c.anchor[anchors[j]]===entry.frameTo)boneMap[anchors[j]]=3*j;
 return {map,boneMap,d};
}
function tangent(a,b){return a*b>0?2*a*b/(a+b):0;}
function sample({d},a){
 const x=(a-chart.min)*2,last=chart.steps-2,i=Math.min(last,Math.floor(x)),t=x-i,k=i*d.length,l=k+d.length;
 const h=t*t*(3-2*t),h0=t*(1-t)*(1-t),h1=-t*t*(1-t);
 for(let j=0;j<d.length;j++){
  const y=shape[k+j],z=shape[l+j],s=z-y;
  const p=i===0?0:tangent(y-shape[k+j-d.length],s);
  const q=i===last?0:tangent(s,shape[l+j+d.length]-z);
  d[j]=(y+s*h+p*h0+q*h1)/chart.gain;
 }
}
function prepareEarly(angle){
 const E=earlyGuard;
 if(angle<=E.min||angle>=E.max)return false;
 if(!guardMap){
  guardIDs=read(E.ids,Uint16Array);guardShape=read(E.shape,Int16Array);
  guardMap=new Int32Array(chart.length).fill(-1);guardD=new Float32Array(guardIDs.length*3);
  for(let j=0;j<guardIDs.length;j++)guardMap[guardIDs[j]]=3*j;
 }
 const x=(angle-E.min)/E.interval,i=Math.floor(x),t=x-i,n=guardD.length,
       k=i*n,k1=k+n,last=Math.round((E.max-E.min)/E.interval)-1;
 const h=t*t*(3-2*t),h0=t*(1-t)*(1-t),h1=-t*t*(1-t);
 for(let j=0;j<n;j++){
  const a=guardShape[k+j],b=guardShape[k1+j],s=b-a;
  const p=i===0?0:tangent(a-guardShape[k+j-n],s);
  const q=i===last?0:tangent(s,guardShape[k1+j+n]-b);
  guardD[j]=(a+s*h+p*h0+q*h1)/E.gain;
 }
 return true;
}
export function refineLatAxillaryWrap(entry,motion,angle){
 if(motion!=='flex'||angle<chart.min||angle>150||!entry.surface)return;
 if(!cache.has(entry.surface))cache.set(entry.surface,bind(entry));
 const state=cache.get(entry.surface);
 if(!state)return;
 sample(state,angle);
 const early=prepareEarly(angle);
 const {map,boneMap,d}=state,c=entry.surface;
 rotation.setFromMatrix4(entry.frameTo.delta);
 for(const [k,part] of entry.parts.entries()){
  const local=c.maps[k],v=part.geometry.attributes.position,M=part.mesh.matrixWorld;inv.copy(M).invert();
  let dirty=false;
  for(let i=0;i<local.length;i++){
   const h=local[i],j=map[h],b=boneMap[h],e=early?guardMap[h]:-1;
   if(j<0&&b<0&&e<0)continue;
   if(b>=0)shift.set(footprint[b],footprint[b+1],footprint[b+2]).multiplyScalar(1e-5).applyMatrix3(rotation);
   else shift.set(0,0,0);
   if(c.anchor[h]!==entry.frameTo&&j>=0){shift.x+=d[j];shift.y+=d[j+1];shift.z+=d[j+2];}
   if(c.anchor[h]!==entry.frameTo&&e>=0){shift.x+=guardD[e];shift.y+=guardD[e+1];shift.z+=guardD[e+2];}
   if(shift.lengthSq()===0)continue;
   point.fromBufferAttribute(v,i).applyMatrix4(M);
   point.add(shift);
   point.applyMatrix4(inv);v.setXYZ(i,point.x,point.y,point.z);
   dirty=true;
  }
  if(dirty){v.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}
