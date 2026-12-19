import {Matrix4,Vector3} from 'three';

const transverse='Transverse part of trapezius muscle.r';
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const plans=new WeakMap();
const p=new Vector3(),r=new Vector3(),back=new Matrix4();
const axis=new Vector3(),cRay=new Vector3(),dRay=new Vector3(),target=new Vector3(),shift=new Vector3(),temp=new Vector3();
function plan(e,frames){
 const {rest,anchor,maps}=e.surface,scap=frames.get('Scapula.r'),clav=frames.get('Clavicle.r');
 if(!scap||!clav)return null;
 const n=rest.length,owners=[],mask=new Float32Array(n),carrier=new Float32Array(n);
 for(let k=0;k<n;k++){
  const w=smooth((-rest[k].x-.080)/.040)*smooth((rest[k].z+.080)/.030);
  if(w>1e-6&&!anchor[k]){owners.push(k);mask[k]=w;}
  carrier[k]=smooth((rest[k].z+.073)/.031);
 }
 const edges=new Map(),hinges=[];
 for(let j=0;j<e.parts.length;j++){
  const index=e.parts[j].geometry.index,map=maps[j];
  if(!index)continue;
  for(let i=0;i<index.count;i+=3){
   const ids=[map[index.getX(i)],map[index.getX(i+1)],map[index.getX(i+2)]];
   if(ids.some(h=>rest[h].x>-.090))continue;
   for(let k=0;k<3;k++){
    let a=ids[k],b=ids[(k+1)%3],c=ids[(k+2)%3];if(a===b||a===c||b===c)continue;
    if(a>b)[a,b]=[b,a];
    const id=a+','+b,row=edges.get(id);
    if(row)row.push([a,b,c]);else edges.set(id,[[a,b,c]]);
   }
  }
 }
 for(const pair of edges.values()){
  if(pair.length!==2)continue;
  let [[a,b,c],[,,d]]=pair;
  if(c===d||!anchor[a]&&!anchor[b]&&!anchor[c]&&!anchor[d])continue;
  if(anchor[d]&&!anchor[c])[c,d]=[d,c];
  if(anchor[d]||!mask[d])continue;
  axis.copy(rest[b]).sub(rest[a]);if(axis.lengthSq()<.0006**2)continue;axis.normalize();
  cRay.copy(rest[c]).sub(rest[a]);cRay.addScaledVector(axis,-cRay.dot(axis));
  dRay.copy(rest[d]).sub(rest[a]);dRay.addScaledVector(axis,-dRay.dot(axis));
  if(cRay.lengthSq()<.00035**2||dRay.lengthSq()<.00035**2)continue;
  cRay.normalize();dRay.normalize();const dot=cRay.dot(dRay);if(dot>-.57)continue;
  const signed=Math.atan2(axis.dot(temp.crossVectors(cRay,dRay)),dot);
  hinges.push({a,b,c,d,signed});
 }
 const row={scap,clav,hinges,pos:rest.map(()=>new Vector3()),force:rest.map(()=>new Vector3()),hits:new Float32Array(n),seed:new Float64Array(n*3),a:new Float64Array(n*3),b:new Float64Array(n*3),base:new Float64Array(n*3),owners,mask,carrier,count:new Uint8Array(n)};
 plans.set(e,row);return row;
}

// Let the existing endpoints determine the actual excursion. Regularize the
// lateral free aponeurosis in a moving material frame: it may glide against
// the scapular/clavicular surface, but not crease on one triangle between
// pinned and free parts. Cadaver fascicles: Johnson et al., PMID 23916077.
export function poseTransverseTrapeziusUp(entries,motion,angle,frames){
 if(motion!=='scapRotate'||angle<=0)return;
 const e=entries.find(e=>e.name===transverse);if(!e?.surface)return;
 const row=plans.get(e)??plan(e,frames);if(!row)return;
 const {rest,maps,starts,neighbors,weights,mass}=e.surface,{scap,clav,seed,base,owners,mask,carrier,count,hinges,pos,force,hits}=row;
 let {a,b}=row;const amount=smooth(angle/11);
 seed.fill(0);count.fill(0);
 for(let k=0;k<rest.length;k++){
  const s=rest[k];p.copy(s).applyMatrix4(scap.delta).lerp(r.copy(s).applyMatrix4(clav.delta),carrier[k]);p.toArray(base,k*3);
 }
 for(let j=0;j<e.parts.length;j++){
  const part=e.parts[j],v=part.geometry.getAttribute('position'),map=maps[j];
  for(let i=0;i<map.length;i++){
   const h=map[i],k=h*3;
   p.fromBufferAttribute(v,i).applyMatrix4(part.mesh.matrixWorld);
   seed[k]+=p.x-base[k];seed[k+1]+=p.y-base[k+1];seed[k+2]+=p.z-base[k+2];count[h]++;
  }
 }
 for(let k=0;k<count.length;k++)if(count[k]>1){const j=k*3,w=1/count[k];seed[j]*=w;seed[j+1]*=w;seed[j+2]*=w;}
 a.set(seed);b.set(seed);
 for(let j=0;j<18;j++){
  for(const k of owners){
   const i=k*3,g=.09+.7*(1-mask[k]);let x=0,y=0,z=0;
   for(let t=starts[k];t<starts[k+1];t++){const v=neighbors[t]*3,w=weights[t];x+=w*a[v];y+=w*a[v+1];z+=w*a[v+2];}
   const w=(1-g)/mass[k];b[i]=seed[i]*g+w*x;b[i+1]=seed[i+1]*g+w*y;b[i+2]=seed[i+2]*g+w*z;
  }
  const next=a;a=b;b=next;
 }
 for(let k=0;k<rest.length;k++){
  const j=k*3;pos[k].set(base[j]+seed[j]+.45*mask[k]*(a[j]-seed[j]),base[j+1]+seed[j+1]+.45*mask[k]*(a[j+1]-seed[j+1]),base[j+2]+seed[j+2]+.45*mask[k]*(a[j+2]-seed[j+2]));
 }
 for(let pass=0;pass<5;pass++){
  hits.fill(0);for(const f of force)f.set(0,0,0);
  for(const {a,b,c,d,signed} of hinges){
   axis.copy(pos[b]).sub(pos[a]);if(axis.lengthSq()<.0006**2)continue;axis.normalize();
   cRay.copy(pos[c]).sub(pos[a]);cRay.addScaledVector(axis,-cRay.dot(axis));
   dRay.copy(pos[d]).sub(pos[a]);const axial=dRay.dot(axis);dRay.addScaledVector(axis,-axial);
   const u=cRay.length(),v=dRay.length();if(u<.00025||v<.00025)continue;
   cRay.multiplyScalar(1/u);dRay.multiplyScalar(1/v);
   const w=smooth((cRay.dot(dRay)+.65)/.70);if(w<1e-6)continue;
   target.copy(pos[a]).addScaledVector(axis,axial).addScaledVector(cRay.applyAxisAngle(axis,signed),v);
   shift.copy(target).sub(pos[d]).clampLength(0,.0016).multiplyScalar(w*.68);
   force[d].add(shift);hits[d]+=w;
  }
  for(const k of owners){
   const n=hits[k];if(n)pos[k].addScaledVector(force[k],1/Math.max(1,n));
  }
 }
 for(let j=0;j<e.parts.length;j++){
  const part=e.parts[j],attr=part.geometry.getAttribute('position'),world=part.mesh.matrixWorld,map=maps[j];back.copy(world).invert();
  for(let i=0;i<attr.count;i++){
   const h=map[i],k=h*3,w=mask[h]*amount;if(w<1e-7)continue;
   p.fromBufferAttribute(attr,i).applyMatrix4(world);
   p.x+=w*(pos[h].x-base[k]-seed[k]);p.y+=w*(pos[h].y-base[k+1]-seed[k+1]);p.z+=w*(pos[h].z-base[k+2]-seed[k+2]);p.applyMatrix4(back);
   attr.setXYZ(i,p.x,p.y,p.z);
  }
 }
}
