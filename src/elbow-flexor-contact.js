import {Matrix4,Vector3} from 'three';
export const flexorContactNames=['Brachialis muscle.r','Brachioradialis muscle.r'];
const lat=new Vector3(-.029,.006,-.003).normalize(),up=new Vector3(0,1,0).addScaledVector(lat,-lat.y).normalize(),front=new Vector3().crossVectors(up,lat);
const c=new Vector3(-.2225,1.102,-.0355);
const W=51,H=63,D=.00275,Y=-.033,Z=-.039;
const sat=x=>Math.max(0,Math.min(1,x));
const sm=x=>{x=sat(x);return x*x*(3-2*x);};
const cache=new WeakMap();
const grid=()=>[new Float32Array(W*H),new Float32Array(W*H)];
export const flexorContactAngle=key=>key?.startsWith('elbow|flex|')?Number(key.split('|')[2]):0;
function project(p,o){p.sub(c);o[0]=(p.dot(front)-Z)/D;o[1]=(p.dot(up)-Y)/D;o[2]=p.dot(lat);}
function raster(e,inv,out){
 const p=new Vector3(),m=new Matrix4(),tmp=[0,0,0];
 const [lo,hi]=out;lo.fill(Infinity);hi.fill(-Infinity);
 for(const part of e.parts){
  // The free distal tendon has no place in the proximal shared bed.
  if(part.tendon)continue;
  m.multiplyMatrices(inv,part.mesh.matrixWorld);
  const a=part.geometry.attributes.position,ind=part.geometry.index,n=ind?.count||a.count;
  const uv=new Float32Array(a.count*3);
  for(let i=0;i<a.count;i++){project(p.fromBufferAttribute(a,i).applyMatrix4(m),tmp);uv.set(tmp,3*i);}
  for(let j=0;j<n;j+=3){
   const i0=(ind?ind.getX(j):j)*3,i1=(ind?ind.getX(j+1):j+1)*3,i2=(ind?ind.getX(j+2):j+2)*3;
   const x=uv[i0],y=uv[i0+1],u=uv[i1]-x,v=uv[i1+1]-y,r=uv[i2]-x,s=uv[i2+1]-y,det=u*s-v*r;
   if(Math.abs(det)<1e-6)continue;
   const xa=Math.max(0,Math.ceil(x+Math.min(0,u,r))),xb=Math.min(W-1,Math.floor(x+Math.max(0,u,r)));
   const ya=Math.max(0,Math.ceil(y+Math.min(0,v,s))),yb=Math.min(H-1,Math.floor(y+Math.max(0,v,s)));
   for(let l=ya;l<=yb;l++)for(let k=xa;k<=xb;k++){
    const t=((k-x)*s-(l-y)*r)/det,f=(u*(l-y)-v*(k-x))/det;if(t<0||f<0||t+f>1)continue;
    const z=uv[i0+2]+t*(uv[i1+2]-uv[i0+2])+f*(uv[i2+2]-uv[i0+2]),q=l*W+k;
    if(z>hi[q])hi[q]=z;if(z<lo[q])lo[q]=z;
   }
  }
 }
}
function sample(a,x,y){
 const k=Math.floor(x),l=Math.floor(y);if(k<0||l<0||k+1>=W||l+1>=H)return null;
 const dx=x-k,dy=y-l;let sum=0,w=0;
 for(let j=0;j<2;j++)for(let i=0;i<2;i++){
  const p=a[(l+j)*W+k+i],t=(i?dx:1-dx)*(j?dy:1-dy);
  if(Number.isFinite(p)){sum+=p*t;w+=t;}
 }
 return w>.4?sum/w:null;
}
function shellField(pair,inv,beds){
 for(let j=0;j<2;j++)raster(pair[j],inv,beds[j]);
 const [med,rad]=beds,fo=new Float32Array(W*H),diff=new Float32Array(W*H);
 for(let i=0;i<W*H;i++){
  const gap=med[1][i]-rad[0][i],h=Math.min(med[1][i],rad[1][i])-Math.max(med[0][i],rad[0][i]);
  if(h<=.0001||!Number.isFinite(h)||med[0][i]>=rad[1][i])continue;
  const w1=med[1][i]-med[0][i],w2=rad[1][i]-rad[0][i];
  if(w1<.002||w2<.002||gap>.024)continue;
  fo[i]=Math.min(.011,Math.max(0,gap)+.00035);
 }
 // Low-frequency contact envelope on the same sectional plane, not a
 // per-face displacement spike. Empty areas are not fabricated as tissue.
 for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){
  let sum=0,n=0,max=0;
  for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++)if(i+a>=0&&i+a<W&&j+b>=0&&j+b<H){
   const w=(3-Math.abs(a))*(3-Math.abs(b)),p=fo[(j+b)*W+i+a];sum+=p*w;n+=w;max=Math.max(max,p);
  }
  diff[j*W+i]=max*.53+sum/n*.47;
 }
 return diff;
}
export function settleElbowFlexorContact(follower,key,pair){
 const angle=flexorContactAngle(key);if(!(angle>0&&angle<33)||pair.length!==2)return;
 const arm=follower.frames.get('Humerus.r');if(!arm)return;
 let beds=cache.get(follower);
 if(!beds||beds.arm!==arm){
  beds={arm,grids:[grid(),grid()],bones:['Humerus.r','Ulna.r','Radius.r'].map(n=>[follower.frames.get(n),follower.surface(n)]).filter(([f,s])=>f&&s)};
  cache.set(follower,beds);
 }
 const phase=sm(angle/14)*sm((33-angle)/9),inv=arm.delta.clone().invert(),tm=new Matrix4(),back=new Matrix4();
 const gap=shellField(pair,inv,beds.grids),p=new Vector3(),q=new Vector3(),rib=new Vector3(),r=new Vector3(),uv=[0,0,0];
 const bones=beds.bones.map(([f,s])=>[s,f.o.matrixWorld.clone().invert().multiply(arm.delta)]);
 for(let j=0;j<2;j++){
  const [lo,hi]=beds.grids[j],changedParts=new Set();
  for(const part of pair[j].parts){
   if(part.tendon)continue;
   const a=part.geometry.attributes.position;
   tm.multiplyMatrices(inv,part.mesh.matrixWorld);back.copy(tm).invert();let changed=false;
   for(let i=0;i<a.count;i++){
    const src=part.points[i],pin=part.pins[i]?.w||0;
    if(pin>.9999||src.y<1.096||src.y>1.253)continue;
    p.fromBufferAttribute(a,i).applyMatrix4(tm);project(q.copy(p),uv);
    const [x,y,z]=uv,L=sample(lo,x,y),U=sample(hi,x,y);
    if(L===null||U===null||U-L<.0018)continue;
    const contact=sample(gap,x,y);if(!(contact>.0003))continue;
    const seam=j===0?(z-L)/(U-L):(U-z)/(U-L);
    const inner=sm((seam-.34)/.64);
    const taper=sm((src.y-1.096)/.044)*sm((1.253-src.y)/.037);
    const d=phase*inner*taper*(1-pin)*Math.min(contact*(j===0?.60:.48),(U-L)*.34);
    if(d<1e-6)continue;
    q.copy(p).addScaledVector(lat,j===0?-d:d);
    let alpha=1;
    for(const [surface,pose] of bones){
     r.copy(q).applyMatrix4(pose);
     if(!surface.tree.box.containsPoint(r)||!surface.insideLocal(r))continue;
     const b=surface.distanceLocal(r);rib.copy(p).applyMatrix4(pose);
     const a=surface.insideLocal(rib)?surface.distanceLocal(rib):0;
     if(b>a+.0003)alpha=Math.min(alpha,.0003/(b-a));
    }
    if(alpha<.001)continue;
    p.lerp(q,alpha).applyMatrix4(back);a.setXYZ(i,p.x,p.y,p.z);changed=true;
   }
   if(changed)changedParts.add(part);
  }
  if(!changedParts.size)continue;
  // A welded source material point may have both belly and tendon
  // primitives. The untouched tendon (or exact bone pin) owns the seam;
  // equivalent free belly duplicates share the same posed point.
  for(const group of pair[j].elbowFlex?.seamGroups||[]){
   if(!group.some(h=>changedParts.has(h.part)))continue;
   const owner=group.find(h=>h.pin>.9999)||group.find(h=>h.part.tendon);
   if(owner)p.fromBufferAttribute(owner.part.geometry.attributes.position,owner.i).applyMatrix4(owner.part.mesh.matrixWorld);
   else{
    p.set(0,0,0);
    for(const h of group)p.add(q.fromBufferAttribute(h.part.geometry.attributes.position,h.i).applyMatrix4(h.part.mesh.matrixWorld));
    p.multiplyScalar(1/group.length);
   }
   for(const h of group){
    if(h.pin>.9999||h.part.tendon)continue;
    q.copy(p).applyMatrix4(back.copy(h.part.mesh.matrixWorld).invert());
    h.part.geometry.attributes.position.setXYZ(h.i,q.x,q.y,q.z);changedParts.add(h.part);
   }
  }
  for(const part of changedParts){
   part.geometry.attributes.position.needsUpdate=true;
   part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
  }
 }
}
