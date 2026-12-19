import {Box3,Matrix4,Ray,Triangle,Vector3} from 'three';

const STATIONS=30;
const mean=points=>points.reduce((p,q)=>p.add(q),new Vector3()).divideScalar(points.length);
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
const tri=new Triangle(), hit=new Vector3();

function createTree(faces){
 const box=new Box3().makeEmpty();
 for(const f of faces)box.union(f.box);
 if(faces.length<=12)return {box,faces};
 const size=box.getSize(new Vector3()),axis=size.x>size.y&&size.x>size.z?0:size.y>size.z?1:2;
 faces.sort((a,b)=>a.box.getCenter(new Vector3()).getComponent(axis)-b.box.getCenter(new Vector3()).getComponent(axis));
 const m=faces.length>>1;
 return {box,a:createTree(faces.slice(0,m)),b:createTree(faces.slice(m))};
}
function createShell(entry){
 const parts=entry.parts.map(part=>({part,p:part.points.map(p=>p.clone())}));
 const faces=[];
 for(const {part,p} of parts){
  const index=part.geometry.index;
  for(let i=0;i<(index?index.count:p.length)-2;i+=3){
   const a=p[index?index.getX(i):i],b=p[index?index.getX(i+1):i+1],c=p[index?index.getX(i+2):i+2];
   if(a===b||a===c||b===c)continue;
   faces.push({a,b,c,box:new Box3().setFromPoints([a,b,c])});
  }
 }
 return {parts,tree:createTree(faces)};
}
function refit(shell){
 for(const {part,p} of shell.parts){
  const attr=part.geometry.getAttribute('position'),matrix=part.mesh.matrixWorld;
  for(let i=0;i<p.length;i++)p[i].fromBufferAttribute(attr,i).applyMatrix4(matrix);
 }
 const visit=node=>{
  node.box.makeEmpty();
  if(node.faces)for(const {a,b,c} of node.faces)node.box.expandByPoint(a).expandByPoint(b).expandByPoint(c);
  else{visit(node.a);visit(node.b);node.box.union(node.a.box).union(node.b.box);}
 };
 visit(shell.tree);
}
// Outermost hit on the current indexed deep geometry; no centerline envelope.
function surfaceHeight(shell,point,direction,range=.036){
 const ray=new Ray(point.clone().addScaledVector(direction,range),direction.clone().negate());
 let near=range*1.6;
 const visit=n=>{
  if(!ray.intersectsBox(n.box))return;
  if(n.faces){
   for(const {a,b,c} of n.faces){tri.set(a,b,c);if(ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit))near=Math.min(near,hit.distanceTo(ray.origin));}
  }else{visit(n.a);visit(n.b);}
 };
 visit(shell.tree);
 return near===range*1.6?-Infinity:range-near;
}

export function bindSartoriusLayers(ribbon,follower){
 const shells=ribbon.layers.flatMap(([name,lo,hi])=>{
  const target=follower.active.find(e=>e.name===name);
  return target?[{...createShell(target),lo,hi}]:[];
 });
 const femur=follower.surface('Femur.r'),bone=follower.frames.get('Femur.r');
 if(!femur||!bone)return null;
 const minimum=.389,maximum=ribbon.origin-.002,span=maximum-minimum;
 const sampleIndex=p=>clamp((p.y-minimum)/span)*STATIONS;
 const entry=follower.active.find(e=>e.femoralRibbon===ribbon);
 const stations=Array.from({length:STATIONS+1},()=>[]);
 for(const part of entry.parts)for(let i=0;i<part.points.length;i++){
  const p=part.points[i];if(p.y<minimum||p.y>maximum||part.pins[i]?.w>.9999)continue;
  stations[Math.round(sampleIndex(p))].push({part,i,p});
 }
 const sections=stations.map((refs,j)=>{
  if(!refs.length)return null;
  const centroid=mean(refs.map(r=>r.p)),closest=femur.nearestLocal(centroid.clone().applyMatrix4(bone.inverse)).point.applyMatrix4(bone.rest);
  const ray=centroid.clone().sub(closest);ray.y=0;
  if(ray.lengthSq()<1e-8)return null;ray.normalize();
  // Sample distinct cross-section positions, including the innermost side.
  refs.sort((a,b)=>a.p.dot(ray)-b.p.dot(ray));
  const direction=ray.clone().cross(new Vector3(0,1,0)).normalize();
  const lateral=refs.slice().sort((a,b)=>a.p.dot(direction)-b.p.dot(direction));
  const witnesses=[refs[0],refs[Math.floor(refs.length*.18)],lateral[0],lateral.at(-1)];
  for(let i=0;i<refs.length;i+=Math.max(1,Math.ceil(refs.length/18)))witnesses.push(refs[i]);
  const y=minimum+span*j/STATIONS,frontShare=smooth((y-.49)/.11)*.88;
  const neutralAbductionRay=ray.clone().lerp(new Vector3(0,0,1),frontShare).normalize();
  const unique=[...new Set(witnesses)].map(w=>({
   ...w,gaps:shells.map(shell=>w.p.y<shell.lo||w.p.y>shell.hi?null:surfaceHeight(shell,w.p,ray)),
   abductionGaps:entry.femoralRibbon.abduction?shells.map(shell=>w.p.y<shell.lo||w.p.y>shell.hi?null:surfaceHeight(shell,w.p,neutralAbductionRay)):null
  }));
  return {ray,probes:unique};
 });
 return {entry,shells,sections,sampleIndex,min:minimum,max:maximum};
}

export function applySartoriusLayers(data){
 if(!data)return;
 const {entry,shells,sections,sampleIndex,min,max}=data;
 // No artificial reset at anatomical rest and no influence outside the ribbon.
 if(entry.femoralRibbon.frame.q.angleTo(entry.frameFrom.q)<1e-7)return;
 for(const shell of shells)refit(shell);
 const q=entry.femoralRibbon.frame.q,out=new Vector3();
 const abduction=entry.femoralRibbon.abduction?.active?smooth(-q.z/.09)*entry.femoralRibbon.abduction.strength:0;
 const directions=sections.map((s,i)=>{
  if(!s)return null;
  const normal=new Vector3();
  for(let k=Math.max(0,i-3);k<=Math.min(STATIONS,i+3);k++)if(sections[k])normal.addScaledVector(sections[k].ray,4-Math.abs(i-k));
  normal.normalize();
  const extent=max-min,y=min+extent*i/STATIONS,pelvicShare=smooth((y-.775)/.142)*smooth((-q.x-.45)/.41)*.37;
  const dir=normal.clone().applyQuaternion(q).lerp(normal,pelvicShare).normalize();
  if(abduction>0){
   const anterior=new Vector3(0,0,1).applyQuaternion(entry.frameFrom.q);
   dir.lerp(anterior,smooth((y-.49)/.11)*.88*abduction).normalize();
  }
  return dir;
 });
 let values=Float64Array.from(sections.map((s,j)=>{
  if(!s)return 0;
  const dir=directions[j];let depth=0;
  for(const w of s.probes){
   out.fromBufferAttribute(w.part.geometry.getAttribute('position'),w.i).applyMatrix4(w.part.mesh.matrixWorld);
   for(let k=0;k<shells.length;k++){
    if(w.gaps[k]===null)continue;
    const height=surfaceHeight(shells[k],out,dir,k===0?.05:.036);
    if(!Number.isFinite(height))continue;
    // Subtract any native overlap. A surface that only becomes adjacent
    // during motion may touch but is not allowed to cover the ribbon.
    let gap=Number.isFinite(w.gaps[k])?Math.max(-.002,Math.min(.012,w.gaps[k])):-.003;
    if(abduction&&w.abductionGaps){
     const d=w.abductionGaps[k],g=Number.isFinite(d)?Math.max(-.002,Math.min(.012,d)):-.003;
     gap+=(g-gap)*abduction;
    }
    const rest=gap;
    depth=Math.max(depth,height-rest+.0016);
   }
  }
  const neutralFade=entry.femoralRibbon.abduction?.active?smooth(-q.z/.053):1;
  return clamp(depth,0,.043)*neutralFade;
 }));
 // Use a smooth conservative envelope of neighboring demands rather
 // than smoothing individual contact vertices toward the interior.
 const required=values.slice(),rowSpan=(max-min)/STATIONS;
 for(let i=0;i<=STATIONS;i++){
  for(let j=0;j<=STATIONS;j++)
   values[i]=Math.max(values[i],required[j]-.41*rowSpan*Math.abs(j-i));
 }
 for(let pass=0;pass<3;pass++){
  const copy=values.slice();
  for(let j=1;j<STATIONS;j++)values[j]=Math.max(required[j]*.92,copy[j]*.64+(copy[j-1]+copy[j+1])*.18);
 }
 const shift=new Vector3(),a=new Vector3(),b=new Vector3(),v=new Vector3(),inv=new Matrix4(),v0=new Vector3();
 for(const part of entry.parts){
  const attr=part.geometry.getAttribute('position');inv.copy(part.mesh.matrixWorld).invert();
  for(let i=0;i<part.points.length;i++){
   const p=part.points[i],y=p.y;if(y<min||y>max||part.pins[i]?.w>.9999)continue;
   const t=sampleIndex(p),j=Math.min(STATIONS-1,Math.floor(t)),w=t-j;
   a.copy(directions[j]||directions[j+1]||v0).multiplyScalar(values[j]);
   b.copy(directions[j+1]||directions[j]||v0).multiplyScalar(values[j+1]);
   shift.copy(a).lerp(b,w).multiplyScalar(smooth((y-min)/.036)*smooth((max-y)/.028));
   v.fromBufferAttribute(attr,i).applyMatrix4(part.mesh.matrixWorld).add(shift).applyMatrix4(inv);
   attr.setXYZ(i,v.x,v.y,v.z);
  }
  attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
 }
}
