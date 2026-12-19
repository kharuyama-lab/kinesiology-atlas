import {Matrix4,Quaternion,Vector3} from 'three';

const major='Rhomboid major muscle.r',minor='Rhomboid minor muscle.r';
const courses=new WeakMap(),step=.004;
const clamp=(t,lo=0,hi=1)=>Math.max(lo,Math.min(hi,t));
const taper=t=>{const u=clamp(t);return u*u*(3-2*u);};
const med=new Vector3(),dist=new Vector3(),nativeCenter=new Vector3(),posedCenter=new Vector3();
const normal=new Vector3(),q=new Vector3(),inverse=new Matrix4();
export const isScapularRhomboid=e=>e.name===major||e.name===minor;
function boundary(chart,entry){
 const slope=entry.axis.y/entry.axis.x,section=p=>p.y-slope*p.x;
 const pts=chart.rest,pins=[],bands=pts.map(section);
 for(let i=0;i<pts.length;i++)if(chart.anchor[i]===entry.frameTo)pins.push([pts[i],bands[i]]);
 const start=Math.min(...bands)-step,rows=[];
 const num=3+Math.ceil((Math.max(...bands)-start)/step);
 for(let i=0;i<num;i++){
  const label=start+i*step;
  // Fit the native scapular insertion edge along the oblique material
  // bands, not at one fixed x coordinate across this broad fan.
  let weightedX=0,weight=0;
  for(const [p,b] of pins){
   const db=(b-label)/.010,w=1/(1+db**4);
   weightedX+=w*p.x;weight+=w;
  }
  const x0=-.0125,x1=Math.min(x0-.024,weight?weightedX/weight+.004:entry.to.p.x+.003);
  let z0=0,z1=0,a=0,b=0;
  for(let j=0;j<pts.length;j++){
   const p=pts[j],v=(bands[j]-label)/.010;
   if(Math.abs(v)>2.4)continue;
   const u=(p.x-x0)/.006,k=(p.x-x1)/.006;
   const w0=Math.exp(-(u*u+v*v)),w1=Math.exp(-(k*k+v*v));
   z0+=w0*p.z;z1+=w1*p.z;a+=w0;b+=w1;
  }
  const from=new Vector3(x0,label+slope*x0,z0/Math.max(a,1e-8));
  const to=new Vector3(x1,label+slope*x1,z1/Math.max(b,1e-8));
  if(a<.01)from.z=entry.from.p.z;
  if(b<.01)to.z=entry.to.p.z;
  rows.push({from,to,posedA:new Vector3(),posedB:new Vector3(),rotation:new Quaternion()});
 }
 for(let k=0;k<4;k++){
  const old=rows.map(r=>[r.from.clone(),r.to.clone()]);
  for(let i=1;i<rows.length-1;i++){
   rows[i].from.z=(old[i-1][0].z+2*old[i][0].z+old[i+1][0].z)*.25;
   for(const axis of ['x','z'])rows[i].to[axis]=(old[i-1][1][axis]+2*old[i][1][axis]+old[i+1][1][axis])*.25;
   rows[i].to.y=start+i*step+slope*rows[i].to.x;
  }
 }
 const stations=bands.map((b,i)=>{
  const s=clamp((b-start)/step,0,num-1.00001),j=Math.floor(s),f=s-j;
  const x1=(1-f)*rows[j].to.x+f*rows[j+1].to.x;
  return {j,f,t:clamp((pts[i].x+.0125)/(x1+.0125))};
 });
 return {rows,stations};
}
const axis0=new Vector3(),axis1=new Vector3(),r0=new Vector3(),r1=new Vector3(),mix=new Quaternion();
function updateChains(chart,entry){
 for(const r of chart.rows){
  r.posedA.copy(r.from).applyMatrix4(entry.frameFrom.delta);
  r.posedB.copy(r.to).applyMatrix4(entry.frameTo.delta);
  axis0.subVectors(r.to,r.from).normalize();
  axis1.subVectors(r.posedB,r.posedA).normalize();
  r.rotation.setFromUnitVectors(axis0,axis1);
 }
}
function pointOnFan(p,s,rows,entry){
 const {j,f,t}=s,a=rows[j],b=rows[j+1];
 if(t<=0)return q.copy(p).applyMatrix4(entry.frameFrom.delta);
 if(t>=1)return q.copy(p).applyMatrix4(entry.frameTo.delta);
 nativeCenter.copy(a.from).lerp(b.from,f);
 r0.copy(a.to).lerp(b.to,f);nativeCenter.lerp(r0,t);
 posedCenter.copy(a.posedA).lerp(b.posedA,f);
 r1.copy(a.posedB).lerp(b.posedB,f);posedCenter.lerp(r1,t);
 mix.copy(a.rotation).slerp(b.rotation,f);
 q.copy(p).sub(nativeCenter).applyQuaternion(mix).add(posedCenter);
 // A short corotating thickness collar prevents a discontinuity where
 // the continuous belly meets each actual broad, bone-bound margin.
 if(t<.13)q.lerp(med.copy(p).applyMatrix4(entry.frameFrom.delta),1-taper(t/.13));
 if(t>.87)q.lerp(dist.copy(p).applyMatrix4(entry.frameTo.delta),1-taper((1-t)/.13));
 return q;
}
export function poseScapularRhomboid(entry,motion,angle){
 if(!['scapTilt','scapGlide','scapRotate'].includes(motion)||angle===0||!isScapularRhomboid(entry)||!entry.surface)return false;
 let chart=courses.get(entry);
 if(!chart){chart=boundary(entry.surface,entry);courses.set(entry,chart);}
 updateChains(chart,entry);
 for(let k=0;k<entry.parts.length;k++){
  const p=entry.parts[k],a=p.geometry.getAttribute('position'),world=p.mesh.matrixWorld,map=entry.surface.maps[k];
  inverse.copy(world).invert();
  for(let i=0;i<a.count;i++){
   const h=map[i],native=entry.surface.rest[h],fixed=entry.surface.anchor[h];
   if(fixed)q.copy(native).applyMatrix4(fixed.delta);
   else {
    const station=chart.stations[h];
    pointOnFan(native,station,chart.rows,entry);
    // In positive protraction the long lower fan wraps gently around the
    // convex posterior thorax. Both faces of each section take the same
    // shallow lift; it vanishes smoothly at both real bony footprints.
    if(entry.name===major&&motion==='scapGlide'&&angle>0){
     const arc=Math.sin(Math.PI*station.t);
     q.z-=.0045*taper((angle-4)/16)*arc*arc;
    }
   }
   q.applyMatrix4(inverse);a.setXYZ(i,q.x,q.y,q.z);
  }
  a.needsUpdate=true;p.geometry.computeVertexNormals();p.geometry.computeBoundingBox();p.geometry.computeBoundingSphere();
 }
 return true;
}
