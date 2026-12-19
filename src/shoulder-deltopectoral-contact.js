import {Matrix4,Vector3} from 'three';

export const clavicularPectoral='Clavicular head of pectoralis major muscle.r';
const anteriorDeltoid='Clavicular part of deltoid muscle.r';
const X=-.317,Y=1.287,D=.004,NX=61,NY=74;
const taper=x=>{const r=Math.max(0,Math.min(1,x));return r*r*(3-2*r);};
const request=new Float32Array(NX*NY),smooth=new Float32Array(NX*NY),
 delHigh=new Float32Array(NX*NY),delLow=new Float32Array(NX*NY),pecHigh=new Float32Array(NX*NY);
const point=new Vector3(),changed=new Vector3(),local=new Vector3(),delta=new Vector3(),
 axis=new Vector3(),outward=new Vector3(),shift=new Vector3();
const space=new Matrix4(),undoSpace=new Matrix4(),toSource=new Matrix4(),inverse=new Matrix4(),humeral=new Matrix4();
const work=new WeakMap();
const patch=p=>taper((-p.x-.099)/.035)*taper((p.x+.198)/.021)*
 taper((p.y-1.312)/.025)*taper((1.416-p.y)/.023);

function raster(entry,high,low=null,masked=false){
 for(const part of entry.parts){
  const p=part.geometry.attributes.position,ind=part.geometry.index,verts=new Float32Array(p.count*4);
  toSource.multiplyMatrices(space,part.mesh.matrixWorld);
  for(let i=0;i<p.count;i++){
   point.fromBufferAttribute(p,i).applyMatrix4(toSource);
   const k=4*i;verts[k]=(point.x-X)/D;verts[k+1]=(point.y-Y)/D;verts[k+2]=point.z;
   verts[k+3]=masked?patch(part.points[i]):1;
  }
  const n=ind?.count??p.count;
  for(let j=0;j<n;j+=3){
   const a=(ind?ind.getX(j):j)*4,b=(ind?ind.getX(j+1):j+1)*4,c=(ind?ind.getX(j+2):j+2)*4;
   if(Math.max(verts[a+3],verts[b+3],verts[c+3])<.34)continue;
   const x=verts[a],y=verts[a+1],u=verts[b]-x,v=verts[b+1]-y,r=verts[c]-x,s=verts[c+1]-y,det=u*s-v*r;
   if(Math.abs(det)<1e-7)continue;
   for(let yy=Math.max(0,Math.ceil(Math.min(y,verts[b+1],verts[c+1])));yy<=Math.min(NY-1,Math.floor(Math.max(y,verts[b+1],verts[c+1])));yy++){
    for(let xx=Math.max(0,Math.ceil(Math.min(x,verts[b],verts[c])));xx<=Math.min(NX-1,Math.floor(Math.max(x,verts[b],verts[c])));xx++){
     const h=((xx-x)*s-(yy-y)*r)/det,k=(u*(yy-y)-v*(xx-x))/det;
     if(h<0||k<0||h+k>1||verts[a+3]*(1-h-k)+verts[b+3]*h+verts[c+3]*k<.34)continue;
     const z=verts[a+2]*(1-h-k)+verts[b+2]*h+verts[c+2]*k,i=yy*NX+xx;
     if(z>high[i])high[i]=z;
     if(low&&z<low[i])low[i]=z;
    }
   }
  }
 }
}
function sample(x,y){
 const gx=(x-X)/D,gy=(y-Y)/D,i=Math.floor(gx),j=Math.floor(gy);
 if(i<0||j<0||i>=NX-1||j>=NY-1)return 0;
 const u=gx-i,v=gy-j,k=j*NX+i;
 return ((1-u)*smooth[k]+u*smooth[k+1])*(1-v)+((1-u)*smooth[k+NX]+u*smooth[k+NX+1])*v;
}
function correctionField(e){
 // Transport each native transverse material section as a whole. A
 // single exposed triangle cannot dimple the belly or separate its
 // opposite side; the section moves on its existing pectoral course.
 const c=e.surface,N=19;let cache=work.get(c);
 if(!cache){cache={indices:Float32Array.from(c.rest,p=>Math.max(0,Math.min(N-1.00001,
   ((p.x-e.from.p.x)*e.axis.x+(p.y-e.from.p.y)*e.axis.y+(p.z-e.from.p.z)*e.axis.z)/e.span*(N-1)))),
   target:new Float32Array(c.rest.length),peak:new Float32Array(N),mean:new Float32Array(N),count:new Float32Array(N),
   a:new Float32Array(N),b:new Float32Array(N)};work.set(c,cache);}
 const {target,indices,peak,mean,count}=cache;target.fill(0);peak.fill(0);mean.fill(0);count.fill(0);
 for(let j=0;j<e.parts.length;j++){
  const part=e.parts[j],a=part.geometry.attributes.position,map=c.maps[j];
  toSource.multiplyMatrices(space,part.mesh.matrixWorld);
  for(let i=0;i<a.count;i++){
   const h=map[i],native=c.rest[h];
   if(c.anchor[h]||patch(native)<.26)continue;
   point.fromBufferAttribute(a,i).applyMatrix4(toSource);
   target[h]=Math.max(target[h],sample(point.x,point.y));
  }
 }
 for(let i=0;i<target.length;i++){
  const q=target[i],f=indices[i],j=Math.floor(f),w=f-j;
  if(q<=1e-6)continue;
  for(const [k,r] of [[j,1-w],[j+1,w]]){peak[k]=Math.max(peak[k],q*r);mean[k]+=q*r;count[k]+=r;}
 }
 let a=cache.a,b=cache.b;
 for(let j=0;j<N;j++)a[j]=(peak[j]*.67+mean[j]/Math.max(1,count[j])*.33);
 for(let pass=0;pass<4;pass++){
  for(let j=0;j<N;j++)b[j]=(.52*a[j]+.24*a[Math.max(0,j-1)]+.24*a[Math.min(N-1,j+1)]);
  const temp=a;a=b;b=temp;
 }
 for(let i=0;i<target.length;i++){const k=indices[i],j=Math.floor(k),w=k-j;target[i]=((1-w)*a[j]+w*a[j+1])*patch(c.rest[i]);}
 return target;
}
function protectHumeralContact(cortex,hum,old){
 local.copy(old).applyMatrix4(humeral);
 if(cortex.tree.box.distanceToPoint(local)>.012)return;
 const hit=cortex.nearestLocal(local);
 if(hit.distance>.012||hit.distance<1e-8)return;
 const inside=cortex.insideLocal(local);
 axis.copy(local).sub(hit.point).normalize();
 if(inside)axis.negate();
 delta.copy(changed).applyMatrix4(humeral).sub(local);
 const projected=delta.dot(axis),room=inside?0:Math.max(0,hit.distance-.00024)*.78;
 if(projected< -room)changed.addScaledVector(outward.copy(axis).transformDirection(hum),-projected-room);
}
export function settleDeltopectoralGroove(follower,key){
 const [,motion,value]=key.split('|'),angle=Number(value);
 // The reviewed internal and external rotations are not touched.
 if((motion!=='flex'&&motion!=='abd')||angle<=0)return;
 const pec=follower.active.find(e=>e.name===clavicularPectoral);
 const delt=follower.active.find(e=>e.name===anteriorDeltoid);
 if(!pec?.surface||!delt?.surface)return;
 const phase=taper(angle/13),c=pec.surface;
 space.copy(pec.frameFrom.delta).invert();undoSpace.copy(pec.frameFrom.delta);
 delHigh.fill(-Infinity);delLow.fill(Infinity);pecHigh.fill(-Infinity);request.fill(0);smooth.fill(0);
 raster(delt,delHigh,delLow);raster(pec,pecHigh,null,true);
 for(let i=0;i<request.length;i++){
  const a=delHigh[i],b=delLow[i],p=pecHigh[i];
  if(!Number.isFinite(a)||!Number.isFinite(b)||!Number.isFinite(p)||a-b<.002)continue;
  // Only a real overlap of posed triangle columns requests clearance.
  // Deltoid stays anterior. Do not pull pectoral through the full
  // thickness of the deltoid or through its own humeral attachment.
  const support=taper((a-b-.0015)/.004)*(1-taper((p-a-.015)/.008));
  const t=Math.max(a-.007,b-.0007);
  request[i]=Math.min(.011,Math.max(0,p-t))*phase*support;
 }
 for(let yy=1;yy<NY-1;yy++)for(let xx=1;xx<NX-1;xx++){
  let sum=0,total=0,peak=0;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   const x=xx+dx,y=yy+dy;if(x<0||x>=NX||y<0||y>=NY)continue;
   const d=request[y*NX+x],w=(3-Math.abs(dx))*(3-Math.abs(dy));
   peak=Math.max(peak,d);sum+=d*w;total+=w;
  }
  smooth[yy*NX+xx]=.55*peak+.45*sum/total;
 }
 const depth=correctionField(pec),cortex=follower.surface('Humerus.r'),hum=pec.frameTo.o.matrixWorld;
 humeral.copy(hum).invert();
 const turn=taper((angle-24)/33),finish=taper((angle-91)/45);
 // A small caudomedial release retains the inter-muscular groove where
 // there is not enough radial room between muscle and humeral cortex.
 shift.set((motion==='abd'?.006:.005)*(1-.55*turn),-(.004+.002*turn)*(1-.7*finish),0)
    .applyQuaternion(pec.frameFrom.q).multiplyScalar(phase);
 const posterior=new Vector3(0,0,-1).transformDirection(undoSpace);
 for(let k=0;k<pec.parts.length;k++){
  const part=pec.parts[k],attr=part.geometry.attributes.position,map=c.maps[k],world=part.mesh.matrixWorld;
  inverse.copy(world).invert();let update=false;
  for(let i=0;i<attr.count;i++){
   const h=map[i],n=c.rest[h];if(c.anchor[h])continue;
   const w=patch(n),z=depth[h];if(w<1e-5&&z<1e-6)continue;
   point.fromBufferAttribute(attr,i).applyMatrix4(world);
   changed.copy(point).addScaledVector(shift,w*taper(z/.005)*.58).addScaledVector(posterior,z);
   if(cortex&&n.x<-.151)protectHumeralContact(cortex,hum,point);
   changed.applyMatrix4(inverse);attr.setXYZ(i,changed.x,changed.y,changed.z);update=true;
  }
  if(update){attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}
