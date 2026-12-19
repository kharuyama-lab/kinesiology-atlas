import {Vector3} from 'three';
const strength={
 'Long head of triceps brachii.r':.79,
 'Lateral head of triceps brachii.r':.65,
 'Medial head of triceps brachii.r':.58,
};
const N=24,low=1.085,high=1.238,step=(high-low)/N;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>{const a=clamp(x);return a*a*(3-2*a);};
const sectionOf=p=>clamp((high-p.y)/step,0,N);
const arc=p=>{const d=[0];for(let i=1;i<p.length;i++)d.push(d[i-1]+p[i].distanceTo(p[i-1]));return d;};
function sample(points,j,out){
 const u=clamp(j,0,N),k=Math.min(N-1,Math.floor(u));return out.copy(points[k]).lerp(points[k+1],u-k);
}
export function setupTricepsTrack(entry,follower){
 const gain=strength[entry.name];if(!gain)return null;
 const parts=entry.parts.map(part=>({part,t:Float64Array.from(part.points,sectionOf),posed:new Float64Array(part.points.length*3)}));
 const sections=Array.from({length:N+1},()=>[]);
 const a=new Vector3(),b=new Vector3();
 for(const row of parts){
  const {part,t}=row,ix=part.geometry.index;if(!ix)continue;
  for(let j=0;j<ix.count;j+=3){
   const ids=[ix.getX(j),ix.getX(j+1),ix.getX(j+2)],v=ids.map(i=>t[i]);
   for(let k=Math.max(1,Math.ceil(Math.min(...v)));k<=Math.min(N-1,Math.floor(Math.max(...v)));k++){
    const hits=[];for(let m=0;m<3;m++){const n=(m+1)%3;if((v[m]<k&&v[n]>=k)||(v[n]<k&&v[m]>=k))hits.push([ids[m],ids[n],(k-v[m])/(v[n]-v[m])]);}
    if(hits.length!==2)continue;
    a.copy(part.points[hits[0][0]]).lerp(part.points[hits[0][1]],hits[0][2]);
    b.copy(part.points[hits[1][0]]).lerp(part.points[hits[1][1]],hits[1][2]);
    const w=a.distanceTo(b);if(w>1e-7)sections[k].push({row,hits,w});
   }
  }
 }
 const native=[],weights=sections.map((sample,j)=>{
  let mass=0;const groups=new Map(),p=new Vector3();
  for(const {row,hits,w} of sample){
   const m=groups.get(row)||new Map();groups.set(row,m);mass+=w;
   for(const[i,k,t]of hits){
    m.set(i,(m.get(i)||0)+w*.5*(1-t));m.set(k,(m.get(k)||0)+w*.5*t);
    p.addScaledVector(row.part.points[i],w*.5*(1-t)).addScaledVector(row.part.points[k],w*.5*t);
   }
  }
  native[j]=mass?p.divideScalar(mass):null;
  return [...groups].map(([r,m])=>({r,rows:Float64Array.from([...m].flatMap(([i,w])=>[3*i,w/mass]))}));
 });
 for(let j=0;j<=N;j++)if(!native[j]){
  let i=j+1,k=j-1;while(i<=N&&!native[i])i++;while(k>=0&&!native[k])k--;
  native[j]=i<=N&&k>=0?native[k].clone().lerp(native[i],(j-k)/(i-k)):
   i<=N?native[i].clone().setY(high-j*step):native[k]?.clone().setY(high-j*step)||entry.to.p.clone();
 }
 const restArc=arc(native);
 const firstSoft=sections.findLastIndex(row=>row.some(x=>!x.row.part.tendon));
 const tendonTail=firstSoft>0?restArc[N]-restArc[firstSoft]:.035;
 const bones=['Humerus.r','Ulna.r'].map(n=>({frame:follower.frames.get(n),surface:follower.surface(n),cache:new WeakMap()})).filter(x=>x.frame&&x.surface);
 return {entry,gain,parts,native,weights,bones,restArc,tendonTail};
}
function fitTricepsTrack(chart,key){
 if(!chart||!key?.startsWith('elbow|flex|'))return;
 const angle=+key.split('|')[2];if(!(angle>0))return;
 const {entry,gain,parts,native,weights,restArc,tendonTail}=chart;
 const phase=ease((angle-8)/72),p=new Vector3(),q=new Vector3(),u=new Vector3(),v=new Vector3(),h=new Vector3(),local=new Vector3(),delta=new Vector3();
 if(!phase)return;
 for(const row of parts){
  const {part,posed}=row;row.attr=part.geometry.attributes.position;row.m=part.mesh.matrixWorld;row.inv=row.m.clone().invert();
  for(let i=0;i<row.attr.count;i++)p.fromBufferAttribute(row.attr,i).applyMatrix4(row.m).toArray(posed,3*i);
 }
 const raw=weights.map((groups,j)=>{
  if(!groups.length){
   const blend=ease((1.112-native[j].y)/.026);
   return native[j].clone().applyMatrix4(entry.frameFrom.delta).lerp(native[j].clone().applyMatrix4(entry.frameTo.delta),blend);
  }
  let x=0,y=0,z=0;
  for(const {r:{posed},rows} of groups)for(let k=0;k<rows.length;k+=2){
   const i=rows[k],w=rows[k+1];x+=posed[i]*w;y+=posed[i+1]*w;z+=posed[i+2]*w;
  }
  return new Vector3(x,y,z);
 });
 const A=raw[3],B=raw[N-2],axis=B.clone().sub(A).normalize();
 const move=raw.map((point,j)=>{
  const f=ease((j-3)/4)*ease((N-2-j)/4);
  if(!f)return new Vector3();
  u.copy(point).sub(A);v.copy(u).addScaledVector(axis,-u.dot(axis));v.x*=.22;
  if(v.length()>.016)v.setLength(.016);
  return v.clone().multiplyScalar(-gain*phase*f);
 });
 const goals=raw.map((p,j)=>p.clone().add(move[j]));
 for(let pass=0;pass<3;pass++){
  const prior=goals.map(p=>p.clone());
  for(let j=4;j<N-2;j++)goals[j].lerp(p.copy(prior[j-1]).lerp(prior[j+1],.5),.19*phase);
 }
 const rawArc=arc(raw),wish=arc(goals),lo=3,hi=N-2;
 const sourceLen=restArc[hi]-restArc[lo],poseLen=wish[hi]-wish[lo],freeTendon=Math.min(tendonTail,sourceLen*.48);
 for(let j=lo+1;j<hi;j++){
  const goal=restArc[j]-restArc[lo],ratio=clamp((goal)/(Math.max(.001,sourceLen-freeTendon)));
  const a=goal<sourceLen-freeTendon?(poseLen-freeTendon)*ratio:poseLen-(sourceLen-goal);
  const nonContractile=clamp(a+wish[lo],wish[lo],wish[hi]);
  let k=lo;while(k<hi-1&&wish[k+1]<nonContractile)k++;
  const f=(nonContractile-wish[k])/Math.max(1e-7,wish[k+1]-wish[k]);
  sample(goals,k+f,q);move[j].copy(goals[j]).lerp(q,ease((j-lo)/3)*ease((hi-j)/3)*phase*.43).sub(raw[j]);
 }
 return move;
}
export function poseTricepsFamily(charts,key){
 if(!charts.length)return;
 const proposals=charts.map(c=>fitTricepsTrack(c,key));if(!proposals[0])return;
 // A shared displacement field honors the adjacent superficial and deep
 // head geometry while replacing their common posterior sweep.
 const common=proposals[0].map((_,j)=>{
  const q=new Vector3();
  for(const row of proposals)q.add(row[j]);
  return q.multiplyScalar(.88/proposals.length);
 });
 // Limit the spatial slope of a correction, so its individual material
 // sections cannot pile up beside the olecranon as they change direction.
 const slope=new Vector3(),cut=.00145;
 for(let pass=0;pass<3;pass++){
  for(let j=4;j<N-2;j++){
   slope.copy(common[j]).sub(common[j-1]);
   if(slope.lengthSq()>cut*cut)common[j].copy(common[j-1]).add(slope.setLength(cut));
  }
  for(let j=N-3;j>3;j--){
   slope.copy(common[j]).sub(common[j+1]);
   if(slope.lengthSq()>cut*cut)common[j].copy(common[j+1]).add(slope.setLength(cut));
  }
 }
 for(const chart of charts)applyTricepsTrack(chart,common);
}
function applyTricepsTrack(chart,move){
 const p=new Vector3(),q=new Vector3(),v=new Vector3(),h=new Vector3(),local=new Vector3(),delta=new Vector3(),lo=3,hi=N-2;
 const {parts}=chart,bones=chart.bones.map(b=>({...b,inv:b.frame.o.matrixWorld.clone().invert()}));
 function allowed(row,i,bone,z){
  const {frame,surface,inv,cache}=bone;local.copy(z).applyMatrix4(inv);
  if(!surface.tree.box.containsPoint(local)||!surface.insideLocal(local))return true;
  let rows=cache.get(row.part);if(!rows){rows=new Float64Array(row.attr.count).fill(NaN);cache.set(row.part,rows);}
  let source=rows[i];if(Number.isNaN(source)){
   h.copy(row.part.points[i]).applyMatrix4(frame.inverse);
   source=surface.insideLocal(h)?surface.nearestLocal(h).distance:0;rows[i]=source;
  }
  return surface.nearestLocal(local).distance<=source+.00085;
 }
 for(const row of parts){
  const {part,t,posed,attr,inv}=row;
  for(let i=0;i<t.length;i++){
   const pin=part.pins[i];if(t[i]<=lo||t[i]>=hi||pin?.w>.9999)continue;
   sample(move,t[i],delta).multiplyScalar(1-(pin?.w||0));
   if(delta.lengthSq()<4e-9)continue;
   v.fromArray(posed,3*i);p.copy(v).add(delta);
   for(const b of bones){
    if(allowed(row,i,b,p))continue;
    let lo=0,hi=1;
    for(let round=0;round<4;round++){
     const x=(lo+hi)*.5;
     if(allowed(row,i,b,q.copy(v).lerp(p,x)))lo=x;else hi=x;
    }
    p.lerp(v,1-lo);
   }
   p.applyMatrix4(inv);attr.setXYZ(i,p.x,p.y,p.z);
  }
  attr.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
 }
}
