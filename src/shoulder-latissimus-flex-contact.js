import {Matrix4,Vector3} from 'three';
import {pressureChart} from './shoulder-latissimus-flex-pressure.mjs?v=43a';
const point=new Vector3(),bed=new Vector3(),inv=new Matrix4();
const clip=x=>Math.min(1,Math.max(0,x));
const ease=x=>{x=clip(x);return x*x*(3-2*x);};
const thoracicSupport=new WeakMap();
function transportFlexLat(entry,angle){
 const c=entry.surface;let stay=thoracicSupport.get(c);
 if(!stay){
  stay=Float32Array.from(c.rest,({x,y,z})=>ease((x+.181)/.048)*ease((-.040-z)/.036)*ease((y-1.103)/.067));
  for(const [k,p] of entry.parts.entries())for(let i=0;i<p.points.length;i++){
   const h=c.maps[k][i];
   if(c.anchor[h]||p.pins[i]?.w>0)stay[h]=0;
  }
  thoracicSupport.set(c,stay);
 }
 const chart=c;
 // The source sheet already rests against the thoracic bed. Reuse
 // its own depth rather than adding a second "shoulder landmark" lift.
 const amount=ease(angle/14);
 for(const [k,p] of entry.parts.entries()){
  const a=p.geometry.attributes.position,m=p.mesh.matrixWorld,map=chart.maps[k];
  inv.copy(m).invert();
  for(let i=0;i<a.count;i++){
   const w=stay[map[i]]*amount;if(w<=0)continue;
   point.fromBufferAttribute(a,i).applyMatrix4(m);
   bed.copy(p.points[i]).applyMatrix4(entry.frameFrom.delta);
   point.x+=(bed.x-point.x)*w*.87;
   point.y+=(bed.y-point.y)*w;
   point.z+=(bed.z-point.z)*w*.99;
   point.applyMatrix4(inv);a.setXYZ(i,point.x,point.y,point.z);
  }
 }

}
function decode(value,Type){
 const b=atob(value),bytes=Uint8Array.from(b,c=>c.charCodeAt(0)),res=new Type(bytes.length/2);
 const v=new DataView(bytes.buffer);
 for(let i=0;i<res.length;i++)res[i]=Type===Uint16Array?v.getUint16(2*i,true):v.getInt16(2*i,true);
 return res;
}
const replay=new WeakMap();
let ids,coords;
function bindReplay(e){
 const c=e.surface,Q=pressureChart;
 if(c.rest.length!==Q.n||Q.checks.some(([i,x,y,z])=>c.rest[i].distanceToSquared(point.set(x,y,z))>1e-12))return null;
 ids??=decode(Q.ids,Uint16Array);coords??=decode(Q.coords,Int16Array);
 const u=new Int32Array(Q.n).fill(-1);
 for(let j=0;j<ids.length;j++)u[ids[j]]=2*j;
 for(const [k,p] of e.parts.entries()){
  const map=c.maps[k];
  for(let i=0;i<map.length;i++)if(p.pins[i]?.w>0||c.anchor[map[i]])u[map[i]]=-1;
 }
 return {u,d:new Float32Array(2*ids.length)};
}
// Shape-preserving cubic; bounded between consecutive physical solutions.
function tangent(a,b){return a*b>0?2*a*b/(a+b):0;}
function sample(state,angle){
 const t=angle*2,j=Math.min(pressureChart.steps-2,Math.floor(t)),u=t-j;
 const count=state.d.length,k=j*count,last=(pressureChart.steps-1)*count;
 const a=Math.max(0,k-count),b=k+count,c=Math.min(last,b+count);
 const h0=u*u*(3-2*u),h1=u*(u-1)*(u-1),h2=u*u*(u-1);
 for(let i=0;i<count;i++){
  const y=coords[k+i],z=coords[b+i],d=z-y;
  const q=j===0?0:tangent(y-coords[a+i],d);
  const r=b===last?0:tangent(d,coords[c+i]-z);
  state.d[i]=(y+h0*d+h1*q+h2*r)/pressureChart.m;
 }
}
export function settleFlexLatContact(entry,_follower,angle){
 if(angle<=0||angle>150||!entry?.surface)return;
 transportFlexLat(entry,angle);
 const chart=entry.surface;
 if(!replay.has(chart))replay.set(chart,bindReplay(entry));
 const state=replay.get(chart);if(state)sample(state,angle);
 for(const [k,p] of entry.parts.entries()){
  const a=p.geometry.attributes.position,m=p.mesh.matrixWorld,map=chart.maps[k];
  inv.copy(m).invert();
  if(state)for(let i=0;i<a.count;i++){
   const j=state.u[map[i]];if(j<0)continue;
   const dx=state.d[j],dz=state.d[j+1];if(!dx&&!dz)continue;
   point.fromBufferAttribute(a,i).applyMatrix4(m);
   point.x+=dx;point.z+=dz;point.applyMatrix4(inv);a.setXYZ(i,point.x,point.y,point.z);
  }
  a.needsUpdate=true;p.geometry.computeVertexNormals();p.geometry.computeBoundingBox();p.geometry.computeBoundingSphere();
 }
}
