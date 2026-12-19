import {applyShoulderDorsalTrajectory} from './shoulder-latissimus-dorsal-trajectory.js';
import {Matrix4, Vector3} from 'three';

const lowerTrap='Ascending part of trapezius muscle.r';
const midTrap='Transverse part of trapezius muscle.r';
const upperTrap='Descending part of trapezius muscle.r';
const rhomboid='Rhomboid major muscle.r';
const lat='Latissimus dorsi muscle.r';
const taper=(x)=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
const to=new Vector3(),back=new Matrix4();

// Per-segment source attachment: the medial edge is not a single origin
// point. Scan the actual welded source fan at every vertebral height, and
// fix both its native material margin and the adjoining belly collar.
const medialChart=new WeakMap();
const medialPolicy={
 [lowerTrap]:{collar:.017,span:.080},
 [midTrap]:{collar:.017,span:.080},
 [upperTrap]:{collar:.018,span:.075},
 [rhomboid]:{collar:.014,span:.035},
 'Rhomboid minor muscle.r':{collar:.012,span:.033},
 [lat]:{collar:.025,span:.079}
};
function segmentOriginChart(entry,frames){
 const chart=entry.surface,policy=medialPolicy[entry.name];
 if(!chart||!policy)return null;
 const {rest}=chart,step=.008;
 const y0=Math.min(...rest.map(p=>p.y))-.004,n=2+Math.ceil((Math.max(...rest.map(p=>p.y))-y0)/step),bands=new Float32Array(n).fill(-Infinity);
 const candidates=entry.def.origin.map(name=>frames.get(name)).filter(Boolean).map(frame=>{
  const p=new Vector3().setFromMatrixPosition(frame.rest);
  return {frame,y:p.y};
 });
 for(const p of rest){
  const j=Math.round((p.y-y0)/step);
  if(p.x>-.035)for(let k=Math.max(0,j-1);k<=Math.min(n-1,j+1);k++)bands[k]=Math.max(bands[k],p.x);
 }
 const rows=Array.from(bands,(x,j)=>{
  if(!Number.isFinite(x))return [-.011,0];
  let sum=0,N=0;
  for(let k=Math.max(0,j-2);k<=Math.min(n-1,j+2);k++)if(Number.isFinite(bands[k])){
   const w=1/(1+(k-j)*(k-j));sum+=w*bands[k];N+=w;
  }
  return [sum/N,1];
 });
 const fixed=rest.map(p=>{
  const y=Math.max(0,Math.min(n-1.0001,(p.y-y0)/step)),j=Math.floor(y),u=y-j;
  const edge=rows[j][0]*(1-u)+rows[j+1][0]*u;
  const support=rows[j][1]*(1-u)+rows[j+1][1]*u;
  const d=Math.max(0,edge-p.x-policy.collar);
  let w=(1-taper(d/policy.span))*taper(support);
  // For latissimus, the thoracolumbar sheet is fixed caudally, but true
  // free-side humeral insertion has an independent carrier.
  if(entry.name===lat){
   const low=(1-taper((p.y-1.010)/.073));
   w=Math.max(low,w*taper((1.348-p.y)/.053));
  }
  if(w<1e-6)return null;
  let nearest=candidates[0];
  for(const q of candidates)if(Math.abs(q.y-p.y)<Math.abs(nearest.y-p.y))nearest=q;
  return {w,frame:nearest?.frame||entry.frameFrom};
 });
 medialChart.set(entry,fixed);return fixed;
}
export function fixScapularMedialOrigins(entries,motion,angle,frames){
 if(angle===0)return;
 const stable=new Vector3();
 for(const entry of entries){
  const collar=medialChart.get(entry)??segmentOriginChart(entry,frames);
  if(!collar)continue;
  for(let pi=0;pi<entry.parts.length;pi++){
   const part=entry.parts[pi],v=part.geometry.attributes.position,world=part.mesh.matrixWorld,map=entry.surface.maps[pi];
   back.copy(world).invert();let changed=false;
   for(let i=0;i<map.length;i++){
    const h=map[i],pin=entry.surface.anchor[h],lock=collar[h];
    if(!lock||pin)continue;
    to.fromBufferAttribute(v,i).applyMatrix4(world);
    stable.copy(entry.surface.rest[h]).applyMatrix4(lock.frame.delta);
    to.lerp(stable,lock.w).applyMatrix4(back);v.setXYZ(i,to.x,to.y,to.z);changed=true;
   }
   if(changed){v.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
  }
 }
}

const step=.004;
const x0=-.345,y0=.95,NX=94,NY=155;
class DorsalField{
 constructor(){this.values=new Float32Array(NX*NY);}
 reset(){this.values.fill(Infinity);}
 add(mesh,geometry=mesh.geometry,weights){
  const attr=geometry.getAttribute('position'),index=geometry.index,len=index?.count??attr.count;
  const coords=new Float32Array(attr.count*3),p=new Vector3();
  for(let i=0;i<attr.count;i++){
   p.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld);
   coords[3*i]=(p.x-x0)/step;coords[3*i+1]=(p.y-y0)/step;coords[3*i+2]=p.z;
  }
  for(let i=0;i+2<len;i+=3){
   const a=(index?index.getX(i):i)*3,b=(index?index.getX(i+1):i+1)*3,c=(index?index.getX(i+2):i+2)*3;
   const ax=coords[a],ay=coords[a+1],bx=coords[b],by=coords[b+1],cx=coords[c],cy=coords[c+1],ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,det=ux*vy-uy*vx;
   if(Math.abs(det)<1e-7||weights&&Math.max(weights[a/3],weights[b/3],weights[c/3])<.70)continue;
   const x1=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x2=Math.min(NX-1,Math.floor(Math.max(ax,bx,cx)));
   const y1=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y2=Math.min(NY-1,Math.floor(Math.max(ay,by,cy)));
   for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
    const u=((x-ax)*vy-(y-ay)*vx)/det,v=(ux*(y-ay)-uy*(x-ax))/det;
    if(u<0||v<0||u+v>1||weights&&weights[a/3]*(1-u-v)+weights[b/3]*u+weights[c/3]*v<.70)continue;
    const depth=coords[a+2]*(1-u-v)+coords[b+2]*u+coords[c+2]*v,k=y*NX+x;
    if(depth<this.values[k])this.values[k]=depth;
   }
  }
 }
 sample(x,y){
  const gx=(x-x0)/step,gy=(y-y0)/step,i=Math.floor(gx),j=Math.floor(gy);
  this.coverage=0;
  if(i<0||j<0||i>=NX-1||j>=NY-1)return Infinity;
  const u=gx-i,v=gy-j,k=j*NX+i,a=this.values;
  let w=0,z=0,q,r;
  q=a[k];if(Number.isFinite(q)){r=(1-u)*(1-v);w+=r;z+=q*r;}
  q=a[k+1];if(Number.isFinite(q)){r=u*(1-v);w+=r;z+=q*r;}
  q=a[k+NX];if(Number.isFinite(q)){r=(1-u)*v;w+=r;z+=q*r;}
  q=a[k+NX+1];if(Number.isFinite(q)){r=u*v;w+=r;z+=q*r;}
  if(w<1e-5)return Infinity;
  this.coverage=taper(w);return z/w;
 }
}
const field=new DorsalField();
const layerWork=new WeakMap();
function layerArrays(e){
 const chart=e.surface;if(!chart)return null;
 let w=layerWork.get(chart);
 if(!w){
  const n=chart.rest.length;
  w={need:new Float32Array(n),taper:new Float32Array(n),a:new Float32Array(n),b:new Float32Array(n)};
  layerWork.set(chart,w);
 }
 return w;
}
function applyPosteriorOffset(e,w){
 const {maps,starts,neighbors,weights,mass,anchor}=e.surface,origin=medialChart.get(e);
 let {a,b}=w;const {need,taper}=w;
 a.set(need);
 for(let pass=0;pass<7;pass++){
  for(let i=0;i<a.length;i++){
   if(anchor[i]||origin?.[i]?.w>.99999||taper[i]===0||starts[i]===starts[i+1]){b[i]=0;continue;}
   let mean=0;
   for(let j=starts[i];j<starts[i+1];j++)mean+=weights[j]*a[neighbors[j]];
   mean/=mass[i];
   b[i]=Math.max(need[i]*.66,mean*.92)*taper[i];
  }
  const swap=a;a=b;b=swap;
 }
 for(let pi=0;pi<e.parts.length;pi++){
  const part=e.parts[pi],world=part.mesh.matrixWorld,map=maps[pi],v=part.geometry.getAttribute('position');
  back.copy(world).invert();
  for(let i=0;i<map.length;i++){
   const shift=a[map[i]];if(shift<1e-6)continue;
   to.fromBufferAttribute(v,i).applyMatrix4(world);to.z-=shift;to.applyMatrix4(back);v.setXYZ(i,to.x,to.y,to.z);
  }
 }
}

// A second depth pass keeps only true posterior source laminae in the
// hierarchy. Use the actual triangle outer surface, not internal vertices;
// translate the complete local column so it does not flatten its thickness.
const lv=new DorsalField(),baseDepth=new DorsalField(),depthShift=new DorsalField();
const transfer=new Float32Array(NX*NY),surfaceWeights=new WeakMap();
function sheetMask(name,p){
 const down=taper((-.043-p.z)/.014);
 if(name===lat)return taper((-.035-p.z)/.014)*taper((1.351-p.y)/.018)*taper((p.x+.191)/.022);
 return down*taper((p.x+.164)/.018);
}
function opacities(e,p){
 let w=surfaceWeights.get(p);
 if(!w){w=Float32Array.from(p.points,x=>sheetMask(e.name,x));surfaceWeights.set(p,w);}
 return w;
}
function loadSheet(field,es){
 field.reset();
 for(const e of es)for(const p of e.parts)field.add(p.mesh,p.geometry,opacities(e,p));
}
function pendingDepth(low,high,cap){
 const req=depthShift.values,under=low.values,top=high.values;
 for(let i=0;i<req.length;i++)req[i]=Number.isFinite(under[i])&&Number.isFinite(top[i])
  ? Math.min(cap,Math.max(0,top[i]-under[i]+.0013))*taper((.032-(top[i]-under[i]))/.011):0;
 transfer.set(req);
 // Spread carefully from intersecting columns to free near neighbours
 // at bounded slope; this is shape-preserving depth transport of the
 // lamina, not a per-vertex snap or a rendering order trick.
 const stepSlope=.00110,diag=stepSlope*Math.SQRT2;
 for(let y=1;y<NY-1;y++)for(let x=1;x<NX-1;x++){
  const i=y*NX+x;
  transfer[i]=Math.max(transfer[i],transfer[i-1]-stepSlope,transfer[i-NX]-stepSlope,transfer[i-NX-1]-diag,transfer[i-NX+1]-diag);
 }
 for(let y=NY-2;y>0;y--)for(let x=NX-2;x>0;x--){
  const i=y*NX+x;
  transfer[i]=Math.max(transfer[i],transfer[i+1]-stepSlope,transfer[i+NX]-stepSlope,transfer[i+NX-1]-diag,transfer[i+NX+1]-diag);
 }
 for(let y=1;y<NY-1;y++)for(let x=1;x<NX-1;x++){
  const i=y*NX+x;
  req[i]=Math.max(req[i],(4*transfer[i]+transfer[i-1]+transfer[i+1]+transfer[i-NX]+transfer[i+NX])*.125);
 }
}
const materialCaps=new WeakMap();
function getCaps(e){
 const c=e.surface;let q=materialCaps.get(c);if(q)return q;
 const n=c.rest.length,edge=new Float32Array(c.neighbors.length),caps=new Float32Array(n),units=new Float32Array(n),d=new Float32Array(n),medi=medialChart.get(e);
 for(let i=0;i<n;i++){
  const r=c.rest[i],allow=sheetMask(e.name,r),spinePin=r.x>-.016,rigid=c.anchor[i]||spinePin||medi?.[i]?.w>.99999;
  units[i]=rigid?0:allow;
  caps[i]=rigid||allow<.015?0:.10;
  for(let j=c.starts[i];j<c.starts[i+1];j++)edge[j]=Math.max(1e-5,r.distanceTo(c.rest[c.neighbors[j]]))*.40;
 }
 // Propagate the zero movement of fixed contacts to their neighbours at
 // bounded slope, in source material coordinates rather than in screen pixels.
 for(let p=0;p<15;p++){
  for(let i=0;i<n;i++)for(let j=c.starts[i];j<c.starts[i+1];j++)caps[i]=Math.min(caps[i],caps[c.neighbors[j]]+edge[j]);
  for(let i=n-1;i>=0;i--)for(let j=c.starts[i];j<c.starts[i+1];j++)caps[i]=Math.min(caps[i],caps[c.neighbors[j]]+edge[j]);
 }
 q={caps,units,edge,d};materialCaps.set(c,q);return q;
}
function applyDepth(e,strength){
 const c=e.surface,{caps,units,edge,d}=getCaps(e);d.fill(0);
 for(let pi=0;pi<e.parts.length;pi++){
  const part=e.parts[pi],a=part.geometry.getAttribute('position'),world=part.mesh.matrixWorld,map=c.maps[pi];
  for(let i=0;i<a.count;i++){
   const h=map[i];if(caps[h]<1e-6)continue;
   to.fromBufferAttribute(a,i).applyMatrix4(world);
   const q=depthShift.sample(to.x,to.y);
   if(!Number.isFinite(q)||q<1e-6)continue;
   d[h]=Math.max(d[h],Math.min(caps[h],q*taper(units[h]/.7)*strength));
  }
 }
 for(let p=0;p<8;p++){
  for(let i=0;i<d.length;i++)for(let j=c.starts[i];j<c.starts[i+1];j++)d[i]=Math.min(caps[i],Math.max(d[i],d[c.neighbors[j]]-edge[j]));
  for(let i=d.length-1;i>=0;i--)for(let j=c.starts[i];j<c.starts[i+1];j++)d[i]=Math.min(caps[i],Math.max(d[i],d[c.neighbors[j]]-edge[j]));
 }
 for(let pi=0;pi<e.parts.length;pi++){
  const part=e.parts[pi],a=part.geometry.getAttribute('position'),world=part.mesh.matrixWorld,map=c.maps[pi];back.copy(world).invert();
  for(let i=0;i<a.count;i++){
   const z=d[map[i]];if(z<1e-6)continue;
   to.fromBufferAttribute(a,i).applyMatrix4(world);to.z-=z;to.applyMatrix4(back);a.setXYZ(i,to.x,to.y,to.z);
  }
  a.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
 }
}
function layerDorsalLaminae(byName,getMeshes,angle,updated){
 const latissimus=byName.get(lat),traps=[lowerTrap,midTrap,upperTrap].map(n=>byName.get(n)).filter(Boolean);
 if(!latissimus)return;
 const gain=taper(Math.abs(angle)/8);
 if(updated.has(lat)){
  baseDepth.reset();
  for(const b of getMeshes('Scapula.r'))baseDepth.add(b);
  for(const n of scapularOrderUnderlay){const e=byName.get(n);if(e)for(const p of e.parts)baseDepth.add(p.mesh,p.geometry);}
  loadSheet(lv,[latissimus]);pendingDepth(baseDepth,lv,.024);applyDepth(latissimus,gain);
 }
 const on=traps.filter(t=>updated.has(t.name));
 if(on.length){
  loadSheet(baseDepth,[latissimus]);loadSheet(lv,traps);
  pendingDepth(baseDepth,lv,.036);
  for(const t of on)applyDepth(t,gain);
 }
}
export const scapularOrderUnderlay=['Rhomboid major muscle.r','Rhomboid minor muscle.r','Infraspinatus muscle.r','Teres major muscle.r','Teres minor muscle.r','Levator scapulae.r'];
export const scapularOrderOverlay=[lat,lowerTrap,midTrap,upperTrap];
export function settleScapularSurfaceOrder(entries,getMeshes,motion,angle,updated){
 if(angle===0||!scapularOrderOverlay.some(n=>updated.has(n)))return;
 const byName=new Map(entries.map(e=>[e.name,e]));
 if(updated.size===1&&updated.has(lat)&&applyShoulderDorsalTrajectory(byName.get(lat),motion,angle))return;
 layerDorsalLaminae(byName,getMeshes,angle,updated);
 for(const e of entries)if(updated.has(e.name)&&scapularOrderOverlay.includes(e.name)){
  for(const p of e.parts){p.geometry.attributes.position.needsUpdate=true;p.geometry.computeVertexNormals();p.geometry.computeBoundingBox();p.geometry.computeBoundingSphere();}
 }
}

const extensionBed=new WeakMap(),extensionTarget=new Vector3(),extensionLocal=new Matrix4(),extensionClearance=new Vector3();
export function settleShoulderExtensionLat(entry,entries,getMeshes,angle){
 if(!(angle<0)||!entry?.surface)return;
 let parts=extensionBed.get(entry);
 if(!parts){
  parts=entry.parts.map((part,k)=>{
   const map=entry.surface.maps[k],ids=[],blend=[],roundTip=[];
   for(let i=0;i<part.points.length;i++){
    const r=part.points[i],pin=part.pins[i]?.w||0;
    if(pin>.9999||entry.surface.anchor[map[i]])continue;
    const fan=taper((-r.x-.139)/.048)*taper((r.y-1.227)/.097);
    const sleeve=fan*taper((r.z+.076)/.040);
    const distal=1-taper((r.distanceTo(entry.to.p)-.029)/.041);
    // Maintain the native bend around the axillary/triceps passage.
    // Only the rear sheet is carried by the ribs; this small proximal
    // turning band must not be pulled into the moving triceps.
    const axilla=taper((-r.x-.144)/.011)*taper((r.x+.187)/.014)*
      taper((r.y-1.278)/.021)*taper((1.348-r.y)/.020)*
      taper((r.z+.084)/.023)*taper((-.031-r.z)/.017);
    // Under the scapular tip a little of the native clearance must be
    // retained instead of pressing the sheet against the posterior bone.
    const tip=.22*Math.exp(-(((r.x+.082)/.015)**2+((r.y-1.277)/.018)**2+((r.z+.109)/.018)**2));
    const w=(1-pin)*.995*(1-Math.max(sleeve,distal,axilla,tip));
    if(w<=1e-6)continue;
    ids.push(i);blend.push(w);
    roundTip.push(taper(1-Math.hypot((r.x+.083)/.020,(r.y-1.276)/.017,(r.z+.112)/.019)));
   }
   return {ids,blend,roundTip};
  });
  extensionBed.set(entry,parts);
 }
 const support=taper(-angle/8),tipClear=.00125*taper((-angle-5)/1.5)*taper((11+angle)/1.5);
 for(const [k,part] of entry.parts.entries()){
  const a=part.geometry.getAttribute('position'),{ids,blend,roundTip}=parts[k];
  if(!ids.length)continue;
  extensionLocal.multiplyMatrices(back.copy(part.mesh.matrixWorld).invert(),entry.frameFrom.delta);
  const e=back.elements;extensionClearance.set(-e[8]*tipClear,-e[9]*tipClear,-e[10]*tipClear);
  for(let j=0;j<ids.length;j++){
   const i=ids[j],w=support*blend[j];if(w<1e-6)continue;
   extensionTarget.copy(part.points[i]).applyMatrix4(extensionLocal);
   to.fromBufferAttribute(a,i).lerp(extensionTarget,w).addScaledVector(extensionClearance,roundTip[j]);
   a.setXYZ(i,to.x,to.y,to.z);
  }
 }
 // A second surface check only changes shallow extension. Keep it in
 // that range rather than rerasterizing the same bed at deep extension.
 if(angle>-10)layerDorsalLaminae(new Map(entries.map(e=>[e.name,e])),getMeshes,angle,new Set([lat]));
 else for(const {geometry:g} of entry.parts){
  g.attributes.position.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 }
}
