import {Matrix4,Vector3} from 'three';

// Keep the three individually selectable source heads as a shared pectoral
// fan. Correct their displacements, never weld unlike source meshes.
const clav='Clavicular head of pectoralis major muscle.r';
const stern='Sternocostal head of pectoralis major muscle.r';
const abd='(Abdominal part of pectoralis major muscle).r';
export const pectoralNames=new Set([clav,stern,abd]);
const taper=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
const point=new Vector3(),back=new Matrix4(),cache=new WeakMap();
const cell=.012,hash=(a,b,c)=>a+','+b+','+c;
function indexed(e){
 const {rest}=e.surface,grid=new Map();
 for(let i=0;i<rest.length;i++){
  const p=rest[i],s=hash(Math.floor(p.x/cell),Math.floor(p.y/cell),Math.floor(p.z/cell));
  if(!grid.has(s))grid.set(s,[]);grid.get(s).push(i);
 }
 return grid;
}
function adjacent(e,g,grid){
 const r=g.surface.rest;
 return e.surface.rest.map(p=>{
  const x=Math.floor(p.x/cell),y=Math.floor(p.y/cell),z=Math.floor(p.z/cell),best=[];
  for(let a=x-2;a<=x+2;a++)for(let b=y-2;b<=y+2;b++)for(let c=z-2;c<=z+2;c++)for(const i of grid.get(hash(a,b,c))||[]){
   const d=p.distanceToSquared(r[i]);if(d>.0007||best.length===6&&d>best.at(-1)[0])continue;
   best.push([d,i]);best.sort((a,b)=>a[0]-b[0]);if(best.length>6)best.pop();
  }
  if(!best.length)return null;
  let sum=0;
  const items=best.map(([d,i])=>{const w=1/(d+.000008);sum+=w;return [i,w];});
  for(const item of items)item[1]/=sum;
  return {items,w:taper((.026-Math.sqrt(best[0][0]))/.023)};
 });
}
function rows(e){
 // Material rows are the actual caudal rim of the native sternocostal head.
 const groups=Array.from({length:22},()=>[]);
 for(let i=0;i<e.surface.rest.length;i++){
  const p=e.surface.rest[i],j=Math.floor((-p.x-.033)/.008);
  if(groups[j])groups[j].push(i);
 }
 return groups.map(g=>{
  g.sort((i,j)=>e.surface.rest[i].y-e.surface.rest[j].y);
  return g.slice(0,Math.max(1,Math.floor(g.length*.18)));
 });
}
function bind(follower,entries){
 const c=entries.map(e=>({e,grid:indexed(e),old:new Float32Array(e.surface.rest.length*3),before:new Float32Array(e.surface.rest.length*3),delta:new Float32Array(e.surface.rest.length*3),work:new Float32Array(e.surface.rest.length*3),next:new Float32Array(e.surface.rest.length*3),count:new Uint16Array(e.surface.rest.length)}));
 for(let i=0;i<c.length;i++)c[i].neighbors=c.map((b,j)=>Math.abs(i-j)===1?adjacent(c[i].e,b.e,b.grid):null);
 const s={c,lowerRows:rows(entries[1])};cache.set(follower,s);return s;
}
function offsets(c,partIndex){
 const {e,old,before,count}=c;old.fill(0);count.fill(0);
 for(let a=0;a<e.parts.length;a++){
  const p=e.parts[a],v=p.geometry.attributes.position,map=e.surface.maps[a];
  for(let i=0;i<map.length;i++){
   const j=map[i],q=e.surface.rest[j],k=3*j;
   point.fromBufferAttribute(v,i).applyMatrix4(p.mesh.matrixWorld);
   old[k]+=point.x-q.x;old[k+1]+=point.y-q.y;old[k+2]+=point.z-q.z;count[j]++;
  }
 }
 for(let i=0;i<count.length;i++){const d=1/Math.max(1,count[i]);old[3*i]*=d;old[3*i+1]*=d;old[3*i+2]*=d;}
 before.set(old);
 // The proximal shelves follow their own thoracic or clavicular frame.
 // In particular the lower sheet must not be lifted from its costal floor.
 for(let i=0;i<count.length;i++){
  if(e.surface.anchor[i])continue;
  const p=e.surface.rest[i];
  const w=partIndex===0?taper((p.x+.062)/.028):partIndex===1?taper((p.x+.064)/.038):
   taper((p.x+.104)/.032)*taper((1.281-p.y)/.035);
  if(w<1e-5)continue;
  point.copy(p).applyMatrix4(e.frameFrom.delta).sub(p);
  const j=3*i;old[j]+=(point.x-old[j])*w;old[j+1]+=(point.y-old[j+1])*w;old[j+2]+=(point.z-old[j+2])*w;
 }
}
function lowerTransport(box){
 return box.lowerRows.map(row=>{
  const source=box.c[1].old,a=[0,0,0];
  for(const i of row)for(let n=0;n<3;n++)a[n]+=source[3*i+n]/row.length;
  return row.length?a:null;
 });
}
function sampleRow(row,x){
 const k=Math.max(0,Math.min(row.length-1.00001,(-x-.037)/.008)),j=Math.floor(k),f=taper(k-j);
 const a=row[j]||row[j+1],b=row[j+1]||a;
 return a&&b?[a[0]*(1-f)+b[0]*f,a[1]*(1-f)+b[1]*f,a[2]*(1-f)+b[2]*f]:null;
}
function smoothMantleDisplacement(b){
 const c=b.e.surface,{delta}=b,anchor=c.anchor,weights=c.weights,starts=c.starts,neighbors=c.neighbors;
 let a=b.work,n=b.next;
 a.set(delta);
 // Integrate displacement, not posed positions: the source striations
 // and the topological seams of each belly/tendon remain independent.
 for(let step=0;step<14;step++){
  for(let i=0;i<c.rest.length;i++){
   const q=3*i;
   if(anchor[i]||starts[i]===starts[i+1]){n[q]=n[q+1]=n[q+2]=0;continue;}
   let x=0,y=0,z=0;
   for(let j=starts[i];j<starts[i+1];j++){const k=3*neighbors[j],w=weights[j];x+=w*a[k];y+=w*a[k+1];z+=w*a[k+2];}
   const w=.83/c.mass[i];
   n[q]=x*w+.17*delta[q];n[q+1]=y*w+.17*delta[q+1];n[q+2]=z*w+.17*delta[q+2];
  }
  const swap=a;a=n;n=swap;
 }
 return a;
}
export function posePectoralMantle(follower,key,updated){
 const angle=Number(key.split('|')[2]);
 if(!key.startsWith('shoulder|')||!angle||!updated.size)return;
 const entries=[clav,stern,abd].map(n=>follower.active.find(e=>e.name===n));
 if(entries.some(e=>!e?.surface))return;
 let box=cache.get(follower);
 if(!box||box.c.some((b,i)=>b.e!==entries[i]))box=bind(follower,entries);
 for(let i=0;i<box.c.length;i++)offsets(box.c[i],i);
 const row=lowerTransport(box);
 for(let i=0;i<box.c.length;i++){
  const b=box.c[i],{e,old,before,delta,neighbors}=b,c=e.surface;delta.fill(0);
  if(!updated.has(e.name))continue;
  for(let v=0;v<c.rest.length;v++){
   if(c.anchor[v])continue;
   const r=c.rest[v],k=3*v;
   const width=taper((-r.x-.032)/.043)*taper((r.x+.198)/.029);
   delta[k]=old[k]-before[k];delta[k+1]=old[k+1]-before[k+1];delta[k+2]=old[k+2]-before[k+2];
   if(width<1e-5)continue;
   let wsum=0,s0=0,s1=0,s2=0;
   if(i===2){
    const from=sampleRow(row,r.x);
    if(from){
     const w=.37*width*taper((1.317-r.y)/.040)*taper((-r.x-.101)/.029);
     s0+=w*(from[0]-old[k]);s1+=w*(from[1]-old[k+1]);s2+=w*(from[2]-old[k+2]);wsum+=w;
    }
   }
   for(let j=0;j<box.c.length;j++){
    const near=neighbors[j]?.[v];if(!near)continue;
    const w=.55*width*near.w,rr=box.c[j].old;
    for(const [h,weight] of near.items){const f=w*weight,q=3*h;s0+=f*(rr[q]-old[k]);s1+=f*(rr[q+1]-old[k+1]);s2+=f*(rr[q+2]-old[k+2]);}
    wsum+=w;
   }
   const n=1/Math.max(1,wsum);
   delta[k]+=s0*n;delta[k+1]+=s1*n;delta[k+2]+=s2*n;
  }
  const offset=smoothMantleDisplacement(b);
  for(let j=0;j<e.parts.length;j++){
   const p=e.parts[j],v=p.geometry.attributes.position,map=c.maps[j],world=p.mesh.matrixWorld;
   back.copy(world).invert();
   for(let n=0;n<v.count;n++){
    const q=map[n]*3,r=c.rest[map[n]];
    if(offset[q]===0&&offset[q+1]===0&&offset[q+2]===0)continue;
    // Keep the existing course where it has reached the humeral cortex.
    // On the lower sheet, prevent the new collar from recessing into the
    // underlying sixth costal cartilage.
    const distal=i===1?taper((r.x+.185)/.021):1;
    const rib=i===2?taper((r.x+.094)/.020)*taper((1.238-r.y)/.020)*taper((r.z-.090)/.013):0;
    point.fromBufferAttribute(v,n).applyMatrix4(world);
    point.x+=offset[q]*distal;point.y+=offset[q+1]*distal;point.z+=offset[q+2]*distal*(offset[q+2]<0?1-rib:1);point.applyMatrix4(back);v.setXYZ(n,point.x,point.y,point.z);
   }
   v.needsUpdate=true;p.geometry.computeVertexNormals();p.geometry.computeBoundingBox();p.geometry.computeBoundingSphere();
  }
 }
}
