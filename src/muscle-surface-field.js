import {relaxUpperGraph} from './muscle-relaxation-kernel.js';
import {Matrix4,Vector3} from 'three';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Welding is limited to one named source structure. Different muscles or
// branches do not acquire shared constraints merely because they overlap.
export class MuscleSurfaceField{
 constructor(parts){
  this.parts=parts;this.maps=[];this.rest=[];this.anchor=[];const index=new Map(),rings=[];
  for(const p of parts){
   const map=new Uint32Array(p.points.length);this.maps.push(map);
   for(let i=0;i<p.points.length;i++){
    const v=p.points[i],key=Math.round(v.x/1e-5)+','+Math.round(v.y/1e-5)+','+Math.round(v.z/1e-5);
    let h=index.get(key);
    if(h===undefined){h=this.rest.length;index.set(key,h);this.rest.push(v);this.anchor.push(null);rings.push(new Set());}
    map[i]=h;
    if(p.pins[i]?.w>.9999)this.anchor[h]??=p.pins[i].frame;
   }
   const g=p.geometry.index,n=g?g.count:p.points.length;
   const connect=(a,b)=>{if(a!==b){rings[a].add(b);rings[b].add(a);}};
   for(let i=0;i+2<n;i+=3){
    const a=map[g?g.getX(i):i],b=map[g?g.getX(i+1):i+1],c=map[g?g.getX(i+2):i+2];
    connect(a,b);connect(b,c);connect(c,a);

   }
  }
  const n=this.rest.length;
  this.starts=new Uint32Array(n+1);this.neighbors=new Uint32Array(rings.reduce((q,r)=>q+r.size,0));
  this.weights=new Float32Array(this.neighbors.length);
  for(let i=0,k=0;i<n;i++){
   this.starts[i]=k;
   for(const j of rings[i]){this.neighbors[k]=j;this.weights[k]=1/Math.max(.0002,this.rest[i].distanceTo(this.rest[j]));k++;}
   this.starts[i+1]=k;
  }
  this.mass=new Float32Array(n);
  this.neighborXYZ=Uint32Array.from(this.neighbors,k=>k*3);
  this.freeXYZ=Uint32Array.from(this.rest.flatMap((_,i)=>!this.anchor[i]&&this.starts[i]!==this.starts[i+1]?[i*3]:[]));
  this.freeVertices=Uint32Array.from(this.freeXYZ,k=>k/3);
  this.invMass=new Float64Array(n);
  this.seed64=new Float64Array(n*3);this.solveInv=new Float64Array(n);this.solveGuide=NaN;
  for(let i=0;i<n;i++){let w=0;for(let k=this.starts[i];k<this.starts[i+1];k++)w+=this.weights[k];this.mass[i]=w||1;this.invMass[i]=1/this.mass[i];}
  this.base=new Float32Array(n*3);this.target=new Float32Array(n*3);
  this.reference=new Float32Array(n*3);this.locked=new Float32Array(n*3);this.anchorWork=new Float32Array(n*3);this.anchorNext=new Float32Array(n*3);this.current=new Float32Array(n*3);this.next=new Float32Array(n*3);this.hits=new Uint8Array(n);this.chart=new Float32Array(n);this.sourceStems=null;this.anchorWeights=null;
 }
 solve(entry,{passes=15,guide=.09}={}){
  const n=this.rest.length;if(n<4)return;
  const restA=entry.from.p,restB=entry.to.p,poseA=entry.pose.points[0],poseB=entry.pose.points.at(-1);
  const axis=entry.axis,U=poseB.clone().sub(poseA),L=U.length();if(L<.002)return;U.divideScalar(L);
  // A positive stretching base, with all anatomy detail in the rest
  // coordinates. It is not a Laplacian-smoothing of the *shape*.
  const Q=entry.frameFrom.q.clone().premultiply(entry.frameFrom.q.clone().setFromUnitVectors(axis.clone().applyQuaternion(entry.frameFrom.q),U));
  const restLength=Math.max(.002,restA.distanceTo(restB)),longitudinal=L/restLength;
  const radial=Math.sqrt(clamp(1/Math.max(.22,longitudinal),.81,1.25));
  const v=new Vector3(),local=new Matrix4();
  if(!this.sourceStems||this.sourceStems.restA!==restA||this.sourceStems.restB!==restB||this.sourceStems.axis!==axis){
   // These are native-coordinate quantities, independent of the posed joints.
   // Keep full precision and do not change the relaxation pass count.
   const sections=new Float64Array(n*4),weights=new Float64Array(this.anchor.filter(Boolean).length*9);
   let anchorWeightOffset=0;
   for(let i=0;i<n;i++){
    v.copy(this.rest[i]).sub(restA);const s=v.dot(axis);this.chart[i]=clamp(s/restLength,0,1);
    v.addScaledVector(axis,-s);const k=i*4;sections[k]=v.x;sections[k+1]=v.y;sections[k+2]=v.z;sections[k+3]=s;
    if(this.anchor[i])for(let j=0;j<9;j++){const d=Math.abs(this.chart[i]-j/8);weights[anchorWeightOffset++]=Math.exp(-(d*d)/.035);}
   }
   this.sourceStems={restA,restB,axis,sections};this.anchorWeights=weights;
  }
  const stem=this.sourceStems.sections;
  for(let i=0;i<n;i++){
   const k=i*4;v.set(stem[k],stem[k+1],stem[k+2]).multiplyScalar(radial).applyQuaternion(Q).addScaledVector(U,stem[k+3]*longitudinal).add(poseA);
   v.toArray(this.base,3*i);
  }
  this.hits.fill(0);this.target.fill(0);this.reference.fill(0);
  for(let pi=0;pi<this.parts.length;pi++){
   const part=this.parts[pi],map=this.maps[pi],attr=part.geometry.getAttribute('position');
   for(let i=0;i<map.length;i++){
    const h=map[i],k=h*3;
    v.fromBufferAttribute(attr,i).applyMatrix4(part.mesh.matrixWorld);
    this.reference[k]+=part.reference[i*3];this.reference[k+1]+=part.reference[i*3+1];this.reference[k+2]+=part.reference[i*3+2];
    this.target[k]+=v.x-this.base[k];this.target[k+1]+=v.y-this.base[k+1];this.target[k+2]+=v.z-this.base[k+2];this.hits[h]++;
   }
  }
  for(let i=0;i<n;i++){
   const k=i*3,w=1/Math.max(1,this.hits[i]);
   this.reference[k]*=w;this.reference[k+1]*=w;this.reference[k+2]*=w;
   if(this.anchor[i]){
    v.copy(this.rest[i]).applyMatrix4(this.anchor[i].delta);
    this.target[k]=v.x-this.base[k];this.target[k+1]=v.y-this.base[k+1];this.target[k+2]=v.z-this.base[k+2];
   }else{
    const scale=1/Math.max(1,this.hits[i]);this.target[k]*=scale;this.target[k+1]*=scale;this.target[k+2]*=scale;
   }
  }
  // Average the guidance across complete material sections before the
  // mesh solve. The individual triangle targets are deliberately not
  // copied into the belly: a whole ring receives the same displacement.
  const B=12,rows=Array.from({length:B+1},()=>[0,0,0,0]);
  for(let i=0;i<n;i++){
   const t=this.chart[i]*B,j=Math.min(B-1,Math.floor(t)),d=t-j,k=i*3;
   const a=rows[j],b=rows[j+1],w=1-d,x=this.target[k],y=this.target[k+1],z=this.target[k+2];
   a[0]+=w*x;a[1]+=w*y;a[2]+=w*z;a[3]+=w;
   b[0]+=d*x;b[1]+=d*y;b[2]+=d*z;b[3]+=d;
  }
  for(let i=0;i<rows.length;i++)for(let c=0;c<3;c++)rows[i][c]/=Math.max(1,rows[i][3]);
  for(let j=0;j<3;j++){
   const old=rows.map(r=>r.slice());
   for(let i=1;i<B;i++)for(let c=0;c<3;c++)rows[i][c]=(old[i-1][c]+2*old[i][c]+old[i+1][c])*.25;
  }
  for(let i=0;i<n;i++){
   if(this.anchor[i])continue;
   const t=this.chart[i]*B,j=Math.min(B-1,Math.floor(t)),d=t-j,k=i*3;
   // The source digital slips already have independent skeleton carriers.
   // Keep their local guide instead of averaging different fingers together.
   const gain=entry.def.branch?.90:.13;
   for(let c=0;c<3;c++){
    const smooth=rows[j][c]*(1-d)+rows[j+1][c]*d;
    this.target[k+c]=smooth+(this.target[k+c]-smooth)*gain;
   }
  }
  let current=this.current,next=this.next;current.set(this.target);next.set(this.target);
  const free=this.freeXYZ,offset=this.neighborXYZ,weights=this.weights,starts=this.starts,invMass=this.invMass,solveInv=this.solveInv,seed=this.seed64;
  if(this.solveGuide!==guide){
   for(let i=0;i<n;i++)solveInv[i]=1/(this.mass[i]*guide+this.mass[i]);
   this.solveGuide=guide;
  }
  for(let f=0;f<free.length;f++){
   const k=free[f],i=k/3,h=this.mass[i]*guide;
   seed[k]=h*this.target[k];seed[k+1]=h*this.target[k+1];seed[k+2]=h*this.target[k+2];
  }
  const upper=entry.surfaceRegion==='elbow'||entry.surfaceRegion==='shoulder'||entry.surfaceRegion==='scapularGirdle';
  if(!upper||!relaxUpperGraph(this,current,solveInv,seed,passes))for(let step=0;step<passes;step++){
   for(let f=0;f<free.length;f++){
    const k=free[f],i=k/3,start=starts[i],end=starts[i+1];
    let x=seed[k],y=seed[k+1],z=seed[k+2];
    for(let j=start;j<end;j++){const p=offset[j],w=weights[j];x+=w*current[p];y+=w*current[p+1];z+=w*current[p+2];}
    const w=solveInv[i];next[k]=x*w;next[k+1]=y*w;next[k+2]=z*w;
   }
   const swap=current;current=next;next=swap;
  }
  if(entry.surfaceRegion==='scapularGirdle'&&!entry.def.branch){
   const b=entry.L,pivot=restA;
   const width=clamp(b*.50,.025,.20);
   const M=Array.from({length:4},()=>Array(7).fill(0));
   let used=0;
   for(let i=0;i<n;i++)if(this.anchor[i]){
    const p=this.rest[i],k=i*3;
    const desired=p.clone().applyMatrix4(this.anchor[i].delta);
    const residual=[desired.x-this.base[k],desired.y-this.base[k+1],desired.z-this.base[k+2]];
    const A=[1,(p.x-pivot.x)/width,(p.y-pivot.y)/width,(p.z-pivot.z)/width];
    for(let q=0;q<4;q++){
     for(let j=0;j<4;j++)M[q][j]+=A[q]*A[j];
     for(let c=0;c<3;c++)M[q][c+4]+=A[q]*residual[c];
    }
    used++;
   }
   if(used>3){
    for(let j=0;j<4;j++)M[j][j]+=used*(j?.055:.12);
    for(let j=0;j<4;j++){
     const factor=M[j][j];
     for(let k=j;k<7;k++)M[j][k]/=factor;
     for(let i=0;i<4;i++)if(i!==j){const s=M[i][j];for(let k=j;k<7;k++)M[i][k]-=s*M[j][k];}
    }
   }
   for(let i=0;i<n;i++){
    const p=this.rest[i],k=i*3,t=this.chart[i],A=[1,(p.x-pivot.x)/width,(p.y-pivot.y)/width,(p.z-pivot.z)/width];
    // A broad muscle uses the common shape map; the real tendon can
    // retain the guided curved course near its bone/joint.
    const nearTendon=t<entry.fractions[0]||t>1-entry.fractions[1];
    const mix=nearTendon?.52:.88;
    for(let c=0;c<3;c++){
     let fitter=0;
     if(used>3)for(let j=0;j<4;j++)fitter+=A[j]*M[j][4+c];
     const shifted=this.base[k+c]+clamp(fitter,-.04,.04)*.80;
     this.reference[k+c]=this.reference[k+c]*(1-mix)+shifted*mix;
    }
   }
  }
  // Extend the attachment corrections as a coherent field before applying
  // any of the remaining surface motion. A constrained and an unconstrained
  // vertex are not patched independently.
  const rowsA=Array.from({length:9},()=>[0,0,0,0]);
  this.locked.fill(0);let anchorWeightOffset=0;
  for(let i=0;i<n;i++)if(this.anchor[i]){
   const k=i*3,v=this.rest[i];const posed=v.clone().applyMatrix4(this.anchor[i].delta);
   this.locked[k]=posed.x-this.reference[k];this.locked[k+1]=posed.y-this.reference[k+1];this.locked[k+2]=posed.z-this.reference[k+2];
   for(let j=0;j<9;j++){
    const w=this.anchorWeights[anchorWeightOffset++];
    const row=rowsA[j];
    row[0]+=this.locked[k]*w;row[1]+=this.locked[k+1]*w;row[2]+=this.locked[k+2]*w;row[3]+=w;
   }
  }
  for(const row of rowsA){const w=Math.max(1e-8,row[3]);for(let c=0;c<3;c++)row[c]=row[c]/w*Math.min(1,w*.015);}
  let anchor=this.anchorWork,other=this.anchorNext;
  for(let i=0;i<n;i++){
   const t=this.chart[i]*8,j=Math.min(7,Math.floor(t)),u=t-j,k=i*3;
   for(let c=0;c<3;c++)anchor[k+c]=this.anchor[i]?this.locked[k+c]:rowsA[j][c]*(1-u)+rowsA[j+1][c]*u;
  }
  other.set(anchor);
  if(!upper||!relaxUpperGraph(this,anchor,invMass,null,23))for(let step=0;step<23;step++){
   for(let f=0;f<free.length;f++){
    const k=free[f],i=k/3,lo=starts[i],hi=starts[i+1];
    let x=0,y=0,z=0;
    for(let j=lo;j<hi;j++){const v=offset[j],w=weights[j];x+=w*anchor[v];y+=w*anchor[v+1];z+=w*anchor[v+2];}
    const inv=invMass[i];other[k]=x*inv;other[k+1]=y*inv;other[k+2]=z*inv;
   }
   const swap=anchor;anchor=other;other=swap;
  }
  for(let k=0;k<anchor.length;k++)this.reference[k]+=anchor[k];
  const delta=this.target;
  for(let k=0;k<delta.length;k++)delta[k]=this.base[k]+current[k]-this.reference[k];
  let gain=1,peakSquared=0;
  for(let i=0;i<n;i++){
   const a=i*3;
   for(let k=starts[i];k<starts[i+1];k++){
    const b=offset[k];if(b<=a)continue;
    const x=this.reference[a]-this.reference[b],y=this.reference[a+1]-this.reference[b+1],z=this.reference[a+2]-this.reference[b+2];
    const lengthSquared=x*x+y*y+z*z;
    if(lengthSquared<.0005*.0005)continue;
    const dx=delta[a]-delta[b],dy=delta[a+1]-delta[b+1],dz=delta[a+2]-delta[b+2];
    peakSquared=Math.max(peakSquared,(dx*dx+dy*dy+dz*dz)/lengthSquared);
   }
  }
  const limit=entry.def.branch?.60:.45;
  if(peakSquared>limit*limit)gain=Math.max(.035,limit/Math.sqrt(peakSquared));
  entry.surfaceGuideGain=gain;
  // The broad lower latissimus sheet remains over its fixed thoracolumbar
  // attachments in a shoulder-only view. Do not propagate the upper arm
  // guide into the ilium; keep the existing axillary path unchanged.
  const lowerLat=entry.name==='Latissimus dorsi muscle.r'&&['scapularGirdle','shoulder'].includes(entry.surfaceRegion);
  const stable=new Vector3();
  for(let pi=0;pi<this.parts.length;pi++){
   const part=this.parts[pi],map=this.maps[pi],attr=part.geometry.getAttribute('position');
   local.copy(part.mesh.matrixWorld).invert();
   for(let i=0;i<map.length;i++){
    const h=map[i],k=h*3;
    v.set(this.reference[k]+gain*delta[k],this.reference[k+1]+gain*delta[k+1],this.reference[k+2]+gain*delta[k+2]);
    if(lowerLat&&!this.anchor[h]){
     const neutral=this.rest[h],t=clamp((neutral.y-.99)/.105,0,1);
     if(t<1)v.lerp(stable.copy(neutral).applyMatrix4(entry.frameFrom.delta),1-t*t*(3-2*t));
    }
    v.applyMatrix4(local);
    attr.setXYZ(i,v.x,v.y,v.z);
   }
   attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
  }
 }
}
