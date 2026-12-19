import {Quaternion, Vector3} from 'three';
const H='Humerus.r', U='Ulna.r', R='Radius.r';
const pivot=new Vector3(-.2225,1.102,-.0355);
const hingeRange={
 'Brachialis muscle.r':[1.148,1.067],
 'Extensor carpi radialis longus.r':[1.151,1.066],
 'Extensor carpi radialis brevis.r':[1.126,1.082],
 'Extensor digitorum.r':[1.112,1.072],
};
const smooth=t=>{const u=Math.min(1,Math.max(0,t));return u*u*(3-2*u);};
export function compactExtensorGuide(f,e,points){
 const z=hingeRange[e.name];if(!z||!f.key.startsWith('elbow|flex|')||Number(f.key.split('|')[2])===0)return null;
 const angle=Number(f.key.split('|')[2]);
 const upper=f.frames.get(H),lower=f.frames.get(U);
 const phase=smooth(angle/14)*(e.name==='Brachialis muscle.r'?1-smooth((angle-80)/31):1);
 if(phase<1e-7)return null;
 const Q=new Quaternion(),A=points[0],B=points.at(-1),center=pivot.clone().applyMatrix4(upper.delta),old=e.rest;
 const n=points.length-1,start=A.clone().sub(old[0].clone().applyMatrix4(upper.delta)),end=B.clone().sub(old[n].clone().applyMatrix4(lower.delta));
 const routed=old.map((p,i)=>{
  if(i===0)return A.clone();
  if(i===n)return B.clone();
  const w=smooth((z[0]-p.y)/(z[0]-z[1]));
  Q.copy(upper.q).slerp(lower.q,w);
  return p.clone().sub(pivot).applyQuaternion(Q).add(center).addScaledVector(start,(1-w)**3).addScaledVector(end,(i/n)**4*w);
 });
 const usable=f.compactElbowBones??=[H,U,R].map(name=>({s:f.surface(name),b:f.frames.get(name)})).filter(c=>c.s&&c.b);
 const bones=usable.map(({s,b})=>({s,b,worldToBone:b.o.matrixWorld.clone().invert()}));
 const p=new Vector3(),ref=new Vector3(),dir=new Vector3();
 const onHinge=i=>old[i].y>=z[1]-.028&&old[i].y<=z[0]+.005;
 for(let iter=0;iter<7;iter++){
  const prev=routed.map(p=>p.clone());
  for(let i=1;i<n;i++){
   if(!onHinge(i))continue;
   if(iter)routed[i].lerp(prev[i-1].lerp(prev[i+1],.5),.28);
   for(const {s,b,worldToBone} of bones){
    p.copy(routed[i]).applyMatrix4(worldToBone);
    if(s.tree.box.distanceToPoint(p)>.016)continue;
    ref.copy(old[i]).applyMatrix4(b.inverse);
    const g=s.nearestLocal(ref),v=s.nearestLocal(p);
    if(g.distance>.036)continue;
    const wasInside=s.insideLocal(ref),inside=s.insideLocal(p),need=wasInside?-g.distance:Math.min(.009,g.distance*.72),have=inside?-v.distance:v.distance;
    if(have>need)continue;
    // Favor the source cortical side when deeply inside; never flip the
    // wrapper to the joint interior solely when a nearest triangle changes.
    dir.copy(inside?v.point:p).sub(inside?p:v.point).normalize();
    if(dir.lengthSq()<.1)continue;
    p.addScaledVector(dir,Math.min(.014,need-have)).applyMatrix4(b.o.matrixWorld);
    routed[i].copy(p);
   }
  }
 }
 return points.map((p,i)=>p.clone().lerp(routed[i],phase));
}
