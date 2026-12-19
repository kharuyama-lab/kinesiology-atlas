import {Matrix4,Vector3} from 'three';
import {deltoidNames} from './shoulder-deltoid-shell.js';

export const deltoidDeepNames=['Supraspinatus muscle.r','Infraspinatus muscle.r','Subscapularis muscle.r','Teres minor muscle.r','Long head of biceps brachii.r','Short head of biceps brachii.r','Coracobrachialis muscle.r'];
const M=64,N=36,Y=1.282,D=.004,TAU=2*Math.PI;
const wrap=i=>((i%M)+M)%M;
const smooth=x=>{const u=Math.max(0,Math.min(1,x));return u*u*(3-2*u);};
const cx=y=>-.203+(y-1.25)*.238,cz=y=>-.033+(y-1.25)*.055;
const w=new Vector3(),p=new Vector3(),inverse=new Matrix4(),transform=new Matrix4(),toSource=new Matrix4(),toPose=new Matrix4();
const cache=new WeakMap();
function raster(geometry,points,position,m,target){
 const index=geometry.index,rows=position?.count||points.length,cols=new Float32Array(rows*3);
 for(let j=0;j<rows;j++){
  if(points)p.copy(points[j]);else p.fromBufferAttribute(position,j).applyMatrix4(m);
  const x=p.x-cx(p.y),z=p.z-cz(p.y),k=j*3;
  cols[k]=(Math.atan2(z,x)+TAU)%TAU*M/TAU;cols[k+1]=(p.y-Y)/D;cols[k+2]=Math.hypot(x,z);
 }
 const n=index?.count||rows;
 for(let j=0;j<n;j+=3){
  const a=(index?index.getX(j):j)*3,b=(index?index.getX(j+1):j+1)*3,c=(index?index.getX(j+2):j+2)*3;
  const A=cols[a],Ay=cols[a+1],B=cols[b]+M*Math.round((A-cols[b])/M),By=cols[b+1],C=cols[c]+M*Math.round((A-cols[c])/M),Cy=cols[c+1];
  const u=B-A,v=By-Ay,x=C-A,y=Cy-Ay,det=u*y-v*x;if(Math.abs(det)<1e-6)continue;
  for(let t=Math.ceil(Math.min(A,B,C));t<=Math.floor(Math.max(A,B,C));t++)for(let h=Math.max(0,Math.ceil(Math.min(Ay,By,Cy)));h<=Math.min(N-1,Math.floor(Math.max(Ay,By,Cy)));h++){
   const dx=t-A,dy=h-Ay,l=(dx*y-dy*x)/det,k=(u*dy-v*dx)/det;
   if(l<0||k<0||l+k>1)continue;
   const r=cols[a+2]+l*(cols[b+2]-cols[a+2])+k*(cols[c+2]-cols[a+2]);
   const ix=h*M+wrap(t);if(r>target[ix])target[ix]=r;
  }
 }
}
const chart=()=>new Float32Array(M*N);
function build(entries,deep){
 const near=chart(),below=chart(),native=chart(),f=chart(),g=chart();
 for(const e of entries)for(const part of e.parts)raster(part.base,part.points,null,null,near);
 for(const e of deep)for(const part of e.parts)raster(part.base,part.points,null,null,below);
 for(let k=0;k<native.length;k++){const gap=near[k]-below[k];native[k]=below[k]&&gap>.0004&&gap<.032?1:0;}
 // Nearest bins can move across a source patch when the mantle rotates.
 // Permit neighboring support while leaving the medial open side unfilled.
 for(let y=1;y<N-1;y++)for(let x=0;x<M;x++){
  let n=0;for(let dy=-2;dy<=2;dy++)for(let dx=-3;dx<=3;dx++)if(y+dy>=0&&y+dy<N)n+=native[(y+dy)*M+wrap(x+dx)];
  f[y*M+x]=smooth(n/9);
 }
 native.set(f);const c={native,near,below,f,g};cache.set(entries[0],c);return c;
}
function sample(arr,x,y){
 const u=Math.floor(x),v=Math.max(0,Math.min(N-2,Math.floor(y))),tx=x-u,ty=Math.max(0,Math.min(1,y-v));
 const j=wrap(u),k=wrap(u+1);
 return (arr[v*M+j]*(1-tx)+arr[v*M+k]*tx)*(1-ty)+(arr[(v+1)*M+j]*(1-tx)+arr[(v+1)*M+k]*tx)*ty;
}
// Subdeltoid bursa lies between deltoid and cuff (cadaver dissection
// PMID 11370137; histological study PMC9005683). Keep only vertices in
// the local native mantle and leave true acromial/deltoid tuberosity
// footprints untouched. No renderer depth tricks or tissue visibility edits.
export function settleDeltoidMantle(follower,key){
 const [,motion,v]=key.split('|'),angle=Number(v);
 if(!['flex','abd','rot'].includes(motion)||angle===0)return;
 const entries=follower.active.filter(e=>deltoidNames.has(e.name));
 const deep=follower.active.filter(e=>deltoidDeepNames.includes(e.name));
 const arm=follower.frames.get('Humerus.r');if(!arm||!entries.length||!deep.length)return;
 const c=cache.get(entries[0])??build(entries,deep),{native,near,below,f,g}=c;
 near.fill(0);below.fill(0);f.fill(0);g.fill(0);toSource.copy(arm.delta).invert();toPose.copy(arm.delta);
 for(const [list,t] of [[entries,near],[deep,below]])for(const e of list)for(const part of e.parts){
  transform.multiplyMatrices(toSource,part.mesh.matrixWorld);
  raster(part.geometry,null,part.geometry.attributes.position,transform,t);
 }
 for(let y=1;y<N-1;y++)for(let x=0;x<M;x++){
  const j=y*M+x;
  if(near[j]>.010&&below[j]>.010&&native[j]>.05)f[j]=Math.min(.022,Math.max(0,below[j]-near[j]+.002))*native[j];
 }
 // Coherent regional clearance must not create a thin raised ridge.
 // Spread the requested offset across neighboring stations and angular
 // sectors before applying any displacement to the native mantle.
 for(let y=1;y<N-1;y++)for(let x=0;x<M;x++){
  let sum=0,m=0,w=0;
  for(let dy=-3;dy<=3;dy++)for(let dx=-4;dx<=4;dx++){
   if(y+dy<0||y+dy>=N)continue;
   const taper=(4-Math.abs(dy))*(5-Math.abs(dx));
   const v=f[(y+dy)*M+wrap(x+dx)];m=Math.max(m,v);sum+=v*taper;w+=taper;
  }
  g[y*M+x]=.48*m+.52*sum/w;
 }
 for(let pass=0;pass<3;pass++){
  for(let y=1;y<N-1;y++)for(let x=0;x<M;x++){
   const j=y*M+x,l=y*M+wrap(x-1),r=y*M+wrap(x+1);
   f[j]=(.40*g[j]+.15*(g[l]+g[r]+g[j-M]+g[j+M]));
  }
  if(pass<2)g.set(f);
 }
 const phase=smooth(Math.abs(angle)/14);
 for(const e of entries)for(const part of e.parts){
  const world=part.mesh.matrixWorld,attr=part.geometry.attributes.position;inverse.copy(world).invert();transform.multiplyMatrices(toSource,world);
  let changed=false;
  for(let i=0;i<attr.count;i++){
   const pin=part.pins[i],s=part.points[i];if(pin?.w>.9999)continue;
   const clavicular=e.name==='Clavicular part of deltoid muscle.r'
    ?1-smooth((s.y-1.398)/.014)*smooth((s.x+.185)/.023):1;
   const posterior=e.name==='Scapular spinal part of deltoid muscle.r'
    ?1-smooth((s.x+.185)/.017)*smooth((-.060-s.z)/.025)*smooth((1.353-s.y)/.018):1;
   const collar=smooth((s.y-1.278)/.037)*smooth((1.433-s.y)/.025)*smooth((-s.x-.107)/.036)*clavicular*posterior;
   if(collar<1e-5)continue;
   w.fromBufferAttribute(attr,i).applyMatrix4(transform);
   const x=w.x-cx(w.y),z=w.z-cz(w.y),r=Math.hypot(x,z),y=(w.y-Y)/D;
   if(r<.012||y<1||y>N-2)continue;
   const az=(Math.atan2(z,x)+TAU)%TAU*M/TAU;
   const dr=phase*collar*(1-(pin?.w||0))*sample(f,az,y);
   if(dr<1e-6)continue;
   w.x+=dr*x/r;w.z+=dr*z/r;w.applyMatrix4(toPose).applyMatrix4(inverse);attr.setXYZ(i,w.x,w.y,w.z);changed=true;
  }
  if(changed){attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}
