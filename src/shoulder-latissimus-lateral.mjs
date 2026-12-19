// Keep the free medial lip level with its neutral thoracic material reference.
// The axillary turn still blends into the humeral insertion at the moving bone.
// Coordinates in meters; model-right/lateral is -X.
import {Matrix4,Vector3,DynamicDrawUsage} from 'three';
import {latSettlingFrame} from './shoulder-latissimus-settling.mjs';

const cache=new WeakMap();
const THORAX_LOW=1.233, STEP=.008, SLOTS=42;
// Inferior angle landmark in the neutral, registered scapula mesh.
const inferior=new Vector3(-.0935,1.2543,-.1011);
const neutralX=-inferior.x;
const identity=new Matrix4(), point=new Vector3(), inverse=new Matrix4();

const clip=(t)=>Math.max(0,Math.min(1,t));
function ease(t){t=clip(t);return t*t*(3-2*t);}
function boundary(bin,g){
 const j=Math.max(0,Math.min(SLOTS-2,Math.floor(g))), t=clip(g-j);
 const a=bin[j], b=bin[j+1];
 return Number.isFinite(a)&&Number.isFinite(b)?a+(b-a)*t:Math.max(a,b);
}

export function restoreLateralLat(entry){
 for(const p of entry.parts)if(cache.has(p))p.mesh.geometry=p.geometry;
}

export function releaseLateralLat(entry){
 for(const p of entry.parts){
  const st=cache.get(p);
  if(st){st.render.dispose();cache.delete(p);}
 }
}

function edgeWeight(x,y){
 const medial=ease((x-.021)/.048), toInsertion=ease((.166-x)/.022);
 const freeSurface=ease((y-1.105)/.129);
 return medial*toInsertion*freeSurface;
}

export function drawLateralLat(entry,scapula,mode,angle){
 if(!scapula||angle<=0)return;
 point.copy(inferior).applyMatrix4(scapula.delta);
 const tipX=-point.x,tipY=point.y;
 const travel=Math.max(0,tipX-neutralX);

 const R0=.027, DS=.004, RS=36;
 const ridge=new Float64Array(RS).fill(-Infinity), lift=new Float64Array(RS);
 const profile=new Float32Array(SLOTS).fill(-Infinity);
 let terminal=Infinity;
 const parts=[];
 for(const p of entry.parts){
  let st=cache.get(p);
  if(!st){
    st={render:p.geometry.clone(),xy:new Float64Array(p.geometry.attributes.position.count*3)};
    st.render.attributes.position.setUsage(DynamicDrawUsage);
    st.render.attributes.normal.setUsage(DynamicDrawUsage);
    cache.set(p,st);
  }
  const {xy}=st,native=p.geometry.attributes.position;
  const m=p.mesh.matrixWorld, same=m.equals(identity);
  parts.push([p,st,m,same]);
  for(let i=0;i<native.count;i++){
   const j=i*3;
   if(same){xy[j]=-native.array[j];xy[j+1]=native.array[j+1];xy[j+2]=native.array[j+2];}
   else{point.fromBufferAttribute(native,i).applyMatrix4(m);xy[j]=-point.x;xy[j+1]=point.y;xy[j+2]=point.z;}
   const x=xy[j],y=xy[j+1];
   if(p.pins[i]?.w>0&&p.pins[i].frame===entry.frameTo)terminal=Math.min(terminal,y);
   const b=Math.floor((y-THORAX_LOW)/STEP);
   if(b>=0&&b<SLOTS)profile[b]=Math.max(profile[b],x);
  }
 }
 if(!Number.isFinite(terminal))return;
 for(const [p] of parts){
  for(let i=0;i<p.points.length;i++){
   const q=p.points[i],k=Math.floor((-q.x-R0)/DS);
   if(k>=0&&k<RS&&!p.pins[i]?.w)ridge[k]=Math.max(ridge[k],q.y);
  }
 }
 for(const [p,st] of parts){
  for(let i=0;i<p.points.length;i++){
   const q=p.points[i],k=Math.floor((-q.x-R0)/DS);
   if(k<0||k>=RS||p.pins[i]?.w||q.y<ridge[k]-.008)continue;
   lift[k]=Math.max(lift[k],st.xy[3*i+1]-q.y);
  }
 }
 const envelopes=lift.slice();
 for(let j=1;j<RS-1;j++)envelopes[j]=(.18*lift[j-1]+.64*lift[j]+.18*lift[j+1]);
 const envelope=new Float32Array(SLOTS);
 for(let j=0;j<SLOTS;j++){
  const L=profile[Math.max(0,j-1)],R=profile[Math.min(SLOTS-1,j+1)];
  const c=profile[j];
  envelope[j]= Number.isFinite(c)?(.65*c+.175*(Number.isFinite(L)?L:c)+.175*(Number.isFinite(R)?R:c))-(mode==='abd'?.036:.024):-Infinity;
 }
 const gain=(mode==='abd'?.70:.85)*ease(travel/.080);
 const start=Math.max(THORAX_LOW,tipY-.026);
 const peak=start+.075;
 const smoothing=latSettlingFrame(mode,angle,entry.parts);
 let meshOffset=0;
 for(const [p,st,m,same] of parts){
  const baseIndex=meshOffset;meshOffset+=p.geometry.attributes.position.count;
  if(!p.mesh.visible)continue;
  const {xy,render}=st, native=p.geometry.attributes.position, out=render.attributes.position;
  if(!same)inverse.copy(m).invert();
  out.array.set(native.array);
  let moved=false;
  for(let i=0;i<native.count;i++){
   const j=i*3,x=xy[j],y=xy[j+1];
   if(p.pins[i]?.w>0)continue;
   const rest=p.points[i], rX=-rest.x, rY=rest.y;
   // Track the same material lip, not an apparent edge at a changing height.
   // Float the unpinned axillary transition to the rising, fixed insertion.
   const sleeve=ease((rest.z+.085)/.014)*ease((rX-.123)/.023);
   const free=edgeWeight(rX,rY)*(1-.97*sleeve);
   const excess=Math.max(0,y-rY);
   const station=Math.max(0,Math.min(RS-2,(rX-R0)/DS-.5)),k=Math.floor(station), u=station-k;
   const delta=envelopes[k]*(1-u)+envelopes[k+1]*u;
   const rim=ease((rY-ridge[k]+.034)/.030);
   const transport=free*(.78*delta+.22*Math.min(delta,excess))*(.80+.20*rim);
   // Compare the same free-edge material in every pose. Y of the actual
   // lip is fixed; the neighboring tissue eases into the corrected course.
   const medialLip=ease((rX-.052)/.016)*ease((.151-rX)/.012)
      *ease((rY-(1.254+.261*rX)+.023)/.016)*(1-sleeve);
   const correction=transport+(excess-transport)*medialLip;
   const y1=y-correction;
   const side=free*travel*(mode==='abd'?.13:.30)*ease((rY-1.177)/.087);
   let transverse=0;
   if(y>start&&y<terminal-.005&&x>.012){
   // Retain the lateral contact strip at the axillary turn. Around the
   // scapular tip preserve the tangent where true depth contact is possible;
   // no condition forces the projection of the tip to be covered by LAT.
   const dy=y-tipY;
   const axillary=mode==='abd'?.023*ease((dy-.060)/.037)*ease((.208-dy)/.040):0;
   const tipContact=mode==='abd'?.015*ease((travel-.043)/.030)
         *ease((dy+.013)/.018)*ease((.047-dy)/.028)
         *ease((x-tipX+.067)/.041):0;
   const w=boundary(envelope,(y-THORAX_LOW)/STEP-.5)-x-axillary-tipContact;
   if(w>0){
    const tension=gain*ease((y-start)/(peak-start))*ease((terminal-.005-y)/.054)*ease((x-.012)/.050);
    transverse=tension*w*w/(w+.029)*(.090/(.090+w*.48));
   }}
   const displacement=Math.max(transverse,.60*side);
   if(displacement<1e-7&&correction<1e-7)continue;
   if(same){out.array[j]=-(x+displacement);out.array[j+1]=y1;}
   else {point.set(-(x+displacement),y1,xy[j+2]).applyMatrix4(inverse);out.setXYZ(i,point.x,point.y,point.z);}
   moved=true;
  }
  if(smoothing){
   const {ids,delta,k0,k1,t}=smoothing;
   for(let k=0;k<ids.length;k++){
    const i=ids[k]-baseIndex;
    if(i<0)continue;
    if(i>=native.count)break;
    if(p.pins[i]?.w>0)continue;
    const a=k0+k*3,b=k1+k*3;
    const x=(delta[a]+t*(delta[b]-delta[a]))/100000;
    const y=(delta[a+1]+t*(delta[b+1]-delta[a+1]))/100000;
    const z=(delta[a+2]+t*(delta[b+2]-delta[a+2]))/100000;
    if(!x&&!y&&!z)continue;
    const j=i*3;
    if(same){out.array[j]+=x;out.array[j+1]+=y;out.array[j+2]+=z;}
    else {
     point.fromBufferAttribute(out,i).applyMatrix4(m);
     point.x+=x;point.y+=y;point.z+=z;
     point.applyMatrix4(inverse);out.setXYZ(i,point.x,point.y,point.z);
    }
    moved=true;
   }
  }
  if(moved){
   out.needsUpdate=true;
   render.computeVertexNormals();render.computeBoundingBox();render.computeBoundingSphere();
   p.mesh.geometry=render;
  }
 }
}
