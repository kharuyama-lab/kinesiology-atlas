import {Matrix4,Vector3} from 'three';
const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
const p=new Vector3(),target=new Vector3(),inv=new Matrix4();
// Let the native free distal aponeurosis glide into the humeral groove
// with the upper arm. The longer distal muscle belly between the blade
// and this sleeve absorbs excursion; no local posterior fill is added.
export function guideShoulderLatissimus(entry,angle){
 if(!angle)return;
 const arm=entry.frameTo;if(!arm)return;
 const phase=smooth(Math.abs(angle)/14);
 for(const part of entry.parts){
  const a=part.geometry.attributes.position,world=part.mesh.matrixWorld;inv.copy(world).invert();
  let changed=false;
  for(let i=0;i<a.count;i++){
   const s=part.points[i],pin=part.pins[i];
   if(pin?.w>.9999)continue;
   const support=smooth((s.y-1.256)/.070)*smooth((-s.x-.119)/.050)*smooth((s.z+.073)/.048);
   if(support<1e-7)continue;
   const gain=.63*phase*support*(1-(pin?.w||0));
   p.fromBufferAttribute(a,i).applyMatrix4(world);
   target.copy(s).applyMatrix4(arm.delta);
   p.lerp(target,gain).applyMatrix4(inv);a.setXYZ(i,p.x,p.y,p.z);changed=true;
  }
  if(changed){a.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}

export const latDeepGuide='Long head of triceps brachii.r';
export const latSleeveNeighbors=['Coracobrachialis muscle.r','Clavicular part of deltoid muscle.r','Acromial part of deltoid muscle.r','Scapular spinal part of deltoid muscle.r'];
const X=-.248,Y=1.158,D=.004,NX=47,NY=50;
const zNear=new Float32Array(NX*NY),zFar=zNear.slice();
const zCorr=zNear.slice(),zCorrBack=zNear.slice(),zDelt=zNear.slice(),zDeltBack=zNear.slice();
const local=new Matrix4(),toSource=new Matrix4(),rb=new Vector3(),rl=new Vector3(),goal=new Vector3();
function captureBand(mesh,m,front=zNear,back=zFar){
 const a=mesh.geometry.attributes.position,idx=mesh.geometry.index,v=new Float32Array(a.count*3);
 for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(m);v[3*i]=(p.x-X)/D;v[3*i+1]=(p.y-Y)/D;v[3*i+2]=p.z;}
 for(let i=0;i<(idx?.count||a.count);i+=3){
  const u=(idx?idx.getX(i):i)*3,w=(idx?idx.getX(i+1):i+1)*3,last=(idx?idx.getX(i+2):i+2)*3;
  const ax=v[u],ay=v[u+1],bx=v[w],by=v[w+1],cx=v[last],cy=v[last+1],ux=bx-ax,uy=by-ay,vx=cx-ax,vy=cy-ay,div=ux*vy-uy*vx;
  if(Math.abs(div)<1e-8)continue;
  for(let y=Math.max(0,Math.ceil(Math.min(ay,by,cy)));y<=Math.min(NY-1,Math.floor(Math.max(ay,by,cy)));y++)
   for(let x=Math.max(0,Math.ceil(Math.min(ax,bx,cx)));x<=Math.min(NX-1,Math.floor(Math.max(ax,bx,cx)));x++){
    const i=(x-ax)*vy-(y-ay)*vx,j=ux*(y-ay)-uy*(x-ax),s=i/div,t=j/div;
    if(s<0||t<0||s+t>1)continue;
    const j0=y*NX+x,z=v[u+2]+s*(v[w+2]-v[u+2])+t*(v[last+2]-v[u+2]);
    front[j0]=Math.max(front[j0],z);back[j0]=Math.min(back[j0],z);
   }
 }
}
function bandAt(q,front=zNear,back=zFar,penetration=false){
 const ux=(q.x-X)/D,uy=(q.y-Y)/D,x=Math.floor(ux),y=Math.floor(uy);
 if(x<0||x>=NX-1||y<0||y>=NY-1)return 0;
 const dx=ux-x,dy=uy-y,k=y*NX+x,ids=[k,k+1,k+NX,k+NX+1],ws=[(1-dx)*(1-dy),dx*(1-dy),(1-dx)*dy,dx*dy];
 let n=0,a=0,b=0;
 for(let i=0;i<4;i++)if(Number.isFinite(front[ids[i]])){n+=ws[i];a+=ws[i]*front[ids[i]];b+=ws[i]*back[ids[i]];}
 if(n<1e-8)return 0;
 a/=n;b/=n;
 if(penetration)return Math.max(0,Math.min(a-q.z,q.z-b))*smooth((n-.10)/.78);
 // A valid collision requires both actual underside and upper surface.
 return Math.max(0,a-q.z+.0012)*smooth((q.z-b+.004)/.006)*smooth((n-.10)/.78);
}
const zone=s=>smooth((-s.x-.099)/.042)*smooth((s.y-1.219)/.048)
 *smooth((1.345-s.y)/.037)*smooth((s.z+.096)/.044);
// Positively direct the distal sleeve in the humerus' anatomical anterior
// direction. Neighbor vertices share a source cross-section excursion,
// so muscle contact deflects the whole local fan gradually.
const limitCharts=new WeakMap();
export function avoidShoulderLatTriceps(entry,arm,deep,neighbors,motion,angle,surface){
 if(!angle||!deep?.length)return;
 toSource.copy(arm.delta).invert();zNear.fill(-Infinity);zFar.fill(Infinity);
 for(const mesh of deep)captureBand(mesh,local.multiplyMatrices(toSource,mesh.matrixWorld));
 zCorr.fill(-Infinity);zCorrBack.fill(Infinity);zDelt.fill(-Infinity);zDeltBack.fill(Infinity);
 for(const [i,meshes] of neighbors.entries())for(const mesh of meshes){
  captureBand(mesh,local.multiplyMatrices(toSource,mesh.matrixWorld),i===0?zCorr:zDelt,i===0?zCorrBack:zDeltBack);
 }
 const external=motion==="rot"?smooth((angle-36)/23):0;
 const energy=new Float64Array(11),norm=new Float64Array(11),shifts=new Float32Array(11);
 const station=s=>Math.min(10,Math.max(0,(s.y-1.227)/.010));
 for(const part of entry.parts){
  const a=part.geometry.attributes.position,world=part.mesh.matrixWorld;local.multiplyMatrices(toSource,world);
  for(let i=0;i<a.count;i+=2){
   const s=part.points[i];if(part.pins[i]?.w>.9999||zone(s)<.12)continue;
   p.fromBufferAttribute(a,i).applyMatrix4(local);
   const dv=bandAt(p),u=station(s),g=zone(s);
   for(let j=Math.max(0,Math.ceil(u-2));j<=Math.min(10,Math.floor(u+2));j++){
    const c=g*smooth((2-Math.abs(u-j))/2);
    energy[j]+=c*dv**5;norm[j]+=c;
   }
  }
 }
 for(let j=0;j<11;j++)shifts[j]=Math.min(.016+.003*external,Math.pow(energy[j]/(norm[j]+.40),.2)*1.15);
 const phase=smooth(Math.abs(angle)/15),c=entry.surface;
 if(!c)return;
 let field=limitCharts.get(c);
 if(!field){
  const n=c.rest.length,move=new Float32Array(n),crossings=[];
  const eligible=Float32Array.from(c.rest,(s,i)=>c.anchor[i]?0:zone(s));
  const edge=new Float32Array(c.neighbors.length);
  for(let j=0;j<n;j++){
   if(eligible[j]>1e-6)crossings.push(j);
   for(let k=c.starts[j];k<c.starts[j+1];k++)edge[k]=.36*c.rest[j].distanceTo(c.rest[c.neighbors[k]]);
  }
  field={move,eligible,crossings,edge};
  limitCharts.set(c,field);
 }
 const {move,eligible,crossings,edge}=field;
 move.fill(0);
 for(const j of crossings){
  const t=station(c.rest[j]),k=Math.min(9,Math.floor(t)),u=smooth(t-k);
  move[j]=(.60+.21*external)*eligible[j]*phase*(shifts[k]*(1-u)+shifts[k+1]*u);
 }
 const boneInv=surface?.bone.matrixWorld.clone().invert();
 for(let j=0;j<entry.parts.length;j++){
  const part=entry.parts[j],a=part.geometry.attributes.position,world=part.mesh.matrixWorld,m=c.maps[j];
  local.multiplyMatrices(toSource,world);
  for(let i=0;i<a.count;i++){
   const h=m[i],dz=move[h];if(dz<1e-6)continue;
   p.fromBufferAttribute(a,i).applyMatrix4(local);goal.copy(p);goal.z+=dz;goal.x-=.43*dz;
   const baseCorr=bandAt(p,zCorr,zCorrBack,true),baseDelt=bandAt(p,zDelt,zDeltBack,true);
   const neighborDepth=(at)=>Math.max(bandAt(at,zCorr,zCorrBack,true)-baseCorr,bandAt(at,zDelt,zDeltBack,true)-baseDelt);
   if(neighborDepth(goal)>.0007){
    let low=0,high=1;
    for(let k=0;k<7;k++){
     const mid=(low+high)*.5;
     if(neighborDepth(target.copy(p).lerp(goal,mid))>.0007)high=mid;else low=mid;
    }
    goal.lerp(p,1-low);
   }
   if(surface&&boneInv){
    rb.copy(p).applyMatrix4(arm.delta).applyMatrix4(boneInv);
    rl.copy(goal).applyMatrix4(arm.delta).applyMatrix4(boneInv);
    const prev=surface.insideLocal(rb)?surface.distanceLocal(rb):0;
    if(surface.tree.box.containsPoint(rl)&&surface.insideLocal(rl)&&surface.distanceLocal(rl)>prev+.0005){
     let low=0,high=1;
     for(let k=0;k<7;k++){
      const t=(low+high)*.5;
      target.copy(rb).lerp(rl,t);
      if(surface.tree.box.containsPoint(target)&&surface.insideLocal(target)&&surface.distanceLocal(target)>prev+.0005)high=t;else low=t;
     }
     goal.lerp(p,1-low);
    }
   }
   move[h]=Math.min(move[h],(goal.z-p.z)*(1-(part.pins[i]?.w||0)));
  }
 }
 // Blend any collision retreat into the existing sleeve's whole cross-
 // section, avoiding independent hard clamps on neighboring vertices.
 for(let pass=0;pass<5;pass++){
  for(const j of crossings)for(let k=c.starts[j];k<c.starts[j+1];k++)move[j]=Math.min(move[j],move[c.neighbors[k]]+edge[k]);
  for(let v=crossings.length-1;v>=0;v--){
   const j=crossings[v];
   for(let k=c.starts[j];k<c.starts[j+1];k++)move[j]=Math.min(move[j],move[c.neighbors[k]]+edge[k]);
  }
 }
 for(let j=0;j<entry.parts.length;j++){
  const part=entry.parts[j],a=part.geometry.attributes.position,world=part.mesh.matrixWorld,m=c.maps[j];
  inv.copy(world).invert();local.multiplyMatrices(toSource,world);
  let changed=false;
  for(let i=0;i<a.count;i++){
   const dz=move[m[i]];if(dz<1e-6)continue;
   goal.fromBufferAttribute(a,i).applyMatrix4(local);goal.z+=dz;goal.x-=.43*dz;
   goal.applyMatrix4(arm.delta).applyMatrix4(inv);a.setXYZ(i,goal.x,goal.y,goal.z);changed=true;
  }
  if(changed){a.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}

// Squeeze only the free axillary cross-section at a real neighbor overlap.
// The far wall stays in place, so the correction cannot simply push the
// entire sleeve through its opposite neighbor. Positive thickness retained.
const latFront=zNear.slice(),latBack=zNear.slice();
const squeezeBack=zNear.slice(),squeezeFront=zNear.slice();
const filteredBack=zNear.slice(),filteredFront=zNear.slice();
const weldPush=new WeakMap();
const latMask=r=>smooth((r.y-1.218)/.042)*smooth((1.350-r.y)/.038)*
 smooth((-r.x-.101)/.042)*smooth((r.z+.111)/.048);
function queryChart(q,back,front){
 const u=(q.x-X)/D,v=(q.y-Y)/D,i=Math.floor(u),j=Math.floor(v);
 if(i<0||j<0||i+1>=NX||j+1>=NY)return null;
 const x=u-i,y=v-j,k=j*NX+i;
 const keys=[k,k+1,k+NX,k+NX+1],weight=[(1-x)*(1-y),x*(1-y),(1-x)*y,x*y];
 let n=0,a=0,b=0,c=0,d=0;
 for(let z=0;z<4;z++){
  const t=keys[z],w=weight[z];
  if(!Number.isFinite(latFront[t]))continue;
  n+=w;a+=latBack[t]*w;b+=latFront[t]*w;
  c+=back[t]*w;d+=front[t]*w;
 }
 if(n<.2)return null;
 return [a/n,b/n,c/n,d/n,smooth((n-.2)/.7)];
}
export function compressShoulderSleeve(entry,follower,motion,angle){
 if(!entry?.surface||(!['flex','abd'].includes(motion))||angle<=0)return;
 const arm=entry.frameTo,c=entry.surface;
 const find=n=>follower.active.find(e=>e.name===n);
 const tri=find(latDeepGuide),delt=latSleeveNeighbors.slice(1).map(find).filter(Boolean);
 if(!tri||!delt.length||!arm)return;
 toSource.copy(arm.delta).invert();
 for(const b of [latFront,zNear,zDelt])b.fill(-Infinity);
 for(const b of [latBack,zFar,zDeltBack])b.fill(Infinity);
 squeezeBack.fill(0);squeezeFront.fill(0);filteredBack.fill(0);filteredFront.fill(0);
 const raster=(e,hi,lo)=>{for(const p of e.parts)captureBand(p.mesh,local.multiplyMatrices(toSource,p.mesh.matrixWorld),hi,lo);};
 raster(entry,latFront,latBack);raster(tri,zNear,zFar);
 for(const e of delt)raster(e,zDelt,zDeltBack);
 for(let j=0;j<latFront.length;j++){
  const a=latBack[j],b=latFront[j],thick=b-a;
  if(!Number.isFinite(thick)||thick<.0026)continue;
  const t=(a+b)*.5;
  if(zNear[j]-a>.0006&&b-zFar[j]>.001&&t>(zFar[j]+zNear[j])*.5-.004)
   squeezeBack[j]=Math.min(.006,thick*.42,zNear[j]-a)*smooth((t-zFar[j]+.001)/.005);
  if(b-zDeltBack[j]>.0006&&zDelt[j]-a>.002&&t<(zDelt[j]+zDeltBack[j])*.5-.001)
   squeezeFront[j]=Math.min(.004,thick*.33,b-zDeltBack[j])*smooth((zDelt[j]-t)/.007);
 }
 for(let y=2;y<NY-2;y++)for(let x=2;x<NX-2;x++){
  const ix=y*NX+x;let sa=0,sb=0,na=0,nb=0,w=0;
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
   const j=ix+dy*NX+dx,s=(3-Math.abs(dy))*(3-Math.abs(dx));
   sa+=s*squeezeBack[j];sb+=s*squeezeFront[j];w+=s;
   na=Math.max(na,squeezeBack[j]);nb=Math.max(nb,squeezeFront[j]);
  }
  filteredBack[ix]=.54*na+.46*sa/w;filteredFront[ix]=.52*nb+.48*sb/w;
 }
 let cache=weldPush.get(c);
 if(!cache){
  cache={sum:new Float32Array(c.rest.length),count:new Uint16Array(c.rest.length)};
  weldPush.set(c,cache);
 }
 const {sum,count}=cache;sum.fill(0);count.fill(0);
 const bone=follower.surface('Humerus.r'),boneInv=bone?.bone.matrixWorld.clone().invert();
 const phase=smooth(angle/17);
 for(const [k,part] of entry.parts.entries()){
  const a=part.geometry.attributes.position,map=c.maps[k];local.multiplyMatrices(toSource,part.mesh.matrixWorld);
  for(let i=0;i<a.count;i++){
   const j=map[i],support=latMask(c.rest[j]);if(c.anchor[j]||support<1e-5)continue;
   p.fromBufferAttribute(a,i).applyMatrix4(local);
   const v=queryChart(p,filteredBack,filteredFront);if(!v)continue;
   const [lo,hi,ba,fr,w]=v,thick=hi-lo;
   if(thick<.0017)continue;
   const t=smooth((p.z-lo)/thick),total=(ba+fr)||1;
   const ratio=Math.min(1,thick*.35/total);
   let d=((1-t)*ba-t*fr)*ratio*support*w*phase*(1-(part.pins[i]?.w||0));
   if(Math.abs(d)<1e-6)continue;
   if(boneInv){
    rb.copy(p).applyMatrix4(arm.delta).applyMatrix4(boneInv);
    rl.copy(p);rl.z+=d;rl.applyMatrix4(arm.delta).applyMatrix4(boneInv);
    if(bone.tree.box.containsPoint(rl)&&bone.insideLocal(rl)){
     const old=bone.insideLocal(rb)?bone.distanceLocal(rb):0,newD=bone.distanceLocal(rl);
     if(newD>old+.00045)d*=Math.min(1,.0003/Math.max(1e-6,newD-old));
    }
   }
   sum[j]+=d;count[j]++;
  }
 }
 for(const [k,part] of entry.parts.entries()){
  const a=part.geometry.attributes.position,map=c.maps[k];local.multiplyMatrices(toSource,part.mesh.matrixWorld);inv.copy(local).invert();
  let changed=false;
  for(let i=0;i<a.count;i++){
   const j=map[i],d=sum[j]/Math.max(1,count[j]);if(Math.abs(d)<1e-6)continue;
   p.fromBufferAttribute(a,i).applyMatrix4(local);p.z+=d;p.applyMatrix4(inv);
   a.setXYZ(i,p.x,p.y,p.z);changed=true;
  }
  if(changed){a.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}
// Share a smooth gliding field across the cranial end of the free distal
// belly in shallow flexion. Origin, insertion and loose tendon vertices
// do not participate; seam duplicates use the same welded weight.
const fieldTrial=new WeakMap(),distalShift=new Vector3();
export function glideShallowFlexLatissimus(e,motion,angle){
 if(!e?.surface||motion!=='flex'||angle<=12||angle>=38)return;
 const phase=smooth((angle-12)/11)*smooth((38-angle)/8);
 if(!phase)return;
 const c=e.surface;let b=fieldTrial.get(c);
 if(!b){
  b=Float64Array.from(c.rest,(s,j)=>c.anchor[j]?0:smooth(1-Math.hypot((s.x+.156)/.060,(s.y-1.246)/.036,(s.z+.055)/.055))*
   smooth((s.y-1.215)/.040)*smooth((-s.x-.087)/.035));
  for(const [k,part] of e.parts.entries())for(let i=0;i<part.points.length;i++)if(part.tendon||part.pins[i]?.w>.9999)b[c.maps[k][i]]=0;
  fieldTrial.set(c,b);
 }
 distalShift.set(.008,0,0).applyQuaternion(e.frameTo.q).multiplyScalar(phase);
 if(distalShift.lengthSq()<1e-12)return;
 for(const [k,part] of e.parts.entries()){
  const a=part.geometry.attributes.position,m=part.mesh.matrixWorld;inv.copy(m).invert();
  for(let i=0;i<a.count;i++){
   const w=b[c.maps[k][i]];if(w<1e-6)continue;
   p.fromBufferAttribute(a,i).applyMatrix4(m).addScaledVector(distalShift,w).applyMatrix4(inv);a.setXYZ(i,p.x,p.y,p.z);
  }
  a.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
 }
}
