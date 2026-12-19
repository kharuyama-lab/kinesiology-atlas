import {Quaternion,Vector3} from 'three';

// Source-preserving follower for the pinned atlas's long tendons. Separate
// connected distal slips are transported along their OWN finger, not along
// one centerline aimed at the nearest global endpoint. Coordinates are rest
// world metres, derived from the atlas contact-region meshes. This is a
// geometric tendon glide, not a tension or patient-specific strain model.
const digitNames=['second','third','fourth','fifth'];
const proximal='Lunate bone.r',palm='Third metacarpal bone.r';
const bands=[
 [[-.29613,.77326,.03582],[-.30832,.73662,.05369],[-.31563,.71988,.07167]],
 [[-.27502,.77372,.03788],[-.28113,.73198,.06119],[-.28468,.71040,.08076]],
 [[-.25536,.77752,.03729],[-.25681,.73943,.05874],[-.25787,.71910,.07953]],
 [[-.23790,.78624,.03892],[-.23309,.75289,.05708],[-.23011,.73609,.06989]]
];
const names=new Set(['Flexor digitorum profundus.r','Humero-ulnar head of flexor digitorum superficialis.r']);
const clamp=(v,lo=0,hi=1)=>Math.min(hi,Math.max(lo,v));
const smooth=v=>{const t=clamp(v);return t*t*(3-2*t);};
const vec=a=>new Vector3(...(a||[]));
const sampleWrist=[.904,.892,.880,.868,.856,.844];
const station=(p,c,d)=>(p.x-c.x)*d.x+(p.y-c.y)*d.y+(p.z-c.z)*d.z;
const sumLength=points=>points.reduce((s,p,i)=>s+(i?p.distanceTo(points[i-1]):0),0);

function gatesAt(point,lane){
 const knots=lane.points;
 const gates=[];
 for(let i=0;i<lane.chain.length-1;i++){
  const c=knots[i],d=lane.directions[i],w=lane.spreads[i];
  let t=smooth((station(point,c,d)-lane.ends[i]+2*w)/(2*w));
  if(i>0)t=Math.min(t,gates[i-1]);
  gates.push(t);
 }
 return gates;
}
function pointBinding(point,lane=null,retinacularHold=false){
 // The retinacular span follows the distal forearm, proximal row, then
 // whole palm. Leave generous overlap so neighboring rings cannot pinch.
 const forearm=smooth((.900-point.y)/.075);
 // FDP routes through the proximal flexor tunnel close to fixed distal
 // radius. Keep that occupied band with the forearm until the tunnel exit;
 // otherwise the wrist pivot swings it through radius on palmar flexion
 // and anterior to FDS on extension. Fade out before the palmar split.
 const radialSupport=retinacularHold?
  .66*smooth((point.y-.850)/.013)*smooth((.903-point.y)/.021):
  0;
 const load=forearm*(1-radialSupport);
 const carpal=smooth((.870-point.y)/.050);
 const wrist=[1-load,load*(1-carpal),load*carpal];
 return {wrist,gates:lane?gatesAt(point,lane):null,lane};
}
function frameBlend(weighted,reference,q,d,inverse,out,point,tmp){
 let qx=0,qy=0,qz=0,qw=0,dx=0,dy=0,dz=0,dw=0;
 for(const [frame,t] of weighted){
  if(t<=1e-7)continue;
  const a=frame.q,b=frame.d,w=a.dot(reference)<0?-t:t;
  qx+=a.x*w;qy+=a.y*w;qz+=a.z*w;qw+=a.w*w;
  dx+=b.x*w;dy+=b.y*w;dz+=b.z*w;dw+=b.w*w;
 }
 const k=1/Math.hypot(qx,qy,qz,qw);
 q.set(qx*k,qy*k,qz*k,qw*k);
 d.set(dx*k,dy*k,dz*k,dw*k).multiply(inverse.set(-q.x,-q.y,-q.z,q.w));
 return out.copy(point).applyQuaternion(q).add(tmp.set(2*d.x,2*d.y,2*d.z));
}
function follow(field,binding,point,out){
 const {q,d,tmp,inverse}=field;
 return frameBlend(binding.weights,binding.dominant.q,q,d,inverse,out,point,tmp);
}
function buildBinding(field,point,lane=null){
 const basis=pointBinding(point,lane,field.retinacularHold);
 const [w0,w1,w2]=basis.wrist,g=basis.gates;
 const weights=[[field.frames[0],w0],[field.frames[1],w1]];
 if(g?.length){
  weights.push([lane.chain[0],w2*(1-g[0])]);
  for(let i=0;i<g.length;i++)weights.push([lane.chain[i+1],w2*(g[i]-(g[i+1]||0))]);
 }else weights.push([field.frames[2],w2]);
 const dominant=weights.reduce((best,now)=>now[1]>best[1]?now:best,weights[0])[0];
 const y=point.y;
 const release=smooth((field.startY-y)/.115),handoff=smooth((y-.819)/.078);
 return {weights,dominant,glide:release*handoff};
}
function guideAt(points,y){
 const near=points.filter(p=>Math.abs(p.y-y)<.004);
 if(near.length<3)return null;
 return near.reduce((a,p)=>a.add(p),vec()).multiplyScalar(1/near.length);
}

export function useFlexorTunnelTransport(field,key){
 // Grasp already follows the separate phalangeal slips. Keep that route:
 // the palm-side flexor tunnel is not the Camper chiasm in the fingers.
 return Boolean(field&&typeof key==='string'&&(key.startsWith('wristHand|flex|')||key.startsWith('wristHand|deviation|')));
}

export function buildWristSlipTransport(route,frames){
 if(!names.has(route.name))return null;
 const f=['Radius.r',proximal,palm].map(name=>frames.get(name));if(f.some(x=>!x))return null;
 const field={frames:f,retinacularHold:route.name==='Flexor digitorum profundus.r',parts:new Map(),q:new Quaternion(),d:new Quaternion(),inverse:new Quaternion(),tmp:vec(),startY:route.from.p.y-.016,glide:0,lanes:[]};
 for(const [i,digit] of digitNames.entries()){
  const mc=frames.get(digit[0].toUpperCase()+digit.slice(1)+' metacarpal bone.r');
  const ph=['Proximal','Middle','Distal'].map(k=>frames.get(k+' phalanx of '+digit+' finger of hand.r'));
  if(!mc||ph.some(x=>!x))return null;
  const points=bands[i].map(vec),base=vec([points[0].x,.815,points[0].z-.023]);
  const lead=points[0].clone().sub(base).normalize();
  const dirs=[
   lead.clone().add(points[1].clone().sub(points[0]).normalize()).normalize(),
   points[2].clone().sub(points[0]).normalize(),
   points[2].clone().sub(points[1]).normalize()
  ];
  const distal=route.name==='Flexor digitorum profundus.r';
  field.lanes.push({digit,chain:[mc,...ph.slice(0,distal?3:2)],points,directions:dirs,spreads:[.024,.023,.018],ends:[.018,.013,.011]});
 }
 const byDigit=new Map(field.lanes.map(lane=>[lane.digit,lane]));
 // Define one coherent terminal blend per slip using all of that slip's
 // existing bone-conforming supports. A sparse exact pin must not pull an
 // otherwise stationary triangle through its immediate neighbor.
 for(const part of route.parts)part.points.forEach((p,i)=>{
  const lane=byDigit.get(part.branches?.[i]?.bone?.match(/of (\w+) finger/)?.[1]);
  if(!lane)return;
  const pin=part.pins[i];
  if(!pin||pin.w<.9999)return;
  const idx=lane.chain.indexOf(pin.frame)-1;
  for(let j=0;j<=idx;j++)lane.ends[j]=Math.min(lane.ends[j],station(p,lane.points[j],lane.directions[j])-.001);
 });
 for(const part of route.parts){
  const values=part.points.map((p,i)=>buildBinding(field,p,byDigit.get(part.branches?.[i]?.bone?.match(/of (\w+) finger/)?.[1])));
  field.parts.set(part,values);
 }
 const main=route.parts.filter(p=>p.tendon).flatMap(p=>p.points);
 field.guide=sampleWrist.map(y=>guideAt(main,y)).filter(Boolean).map(p=>({p,binding:buildBinding(field,p)}));
 field.slips=route.parts.flatMap(part=>(part.slips||[]).map(slip=>{
  const digit=slip.at(-1)?.binding?.bone?.match(/of (\w+) finger/)?.[1];
  return slip.map(({p})=>({p,binding:buildBinding(field,p,byDigit.get(digit))}));
 }));
 field.neutralGuide=sumLength(field.guide.map(x=>x.p));
 field.neutralSlips=field.slips.map(guide=>sumLength(guide.map(x=>x.p)));
 field.glideAxis=vec([0,-1,.12]).normalize();
 return field;
}

export function updateWristSlipTransport(field){
 const estimate=(guide,initial)=>sumLength(guide.map(x=>follow(field,x.binding,x.p,vec())))-initial;
 const wrist=field.guide.length>=4?estimate(field.guide,field.neutralGuide):0;
 const digits=field.slips.map((guide,i)=>estimate(guide,field.neutralSlips[i])).filter(Number.isFinite).sort((a,b)=>a-b);
 const digit=digits.length?(digits[(digits.length-1)>>1]+digits[digits.length>>1])*.5:0;
 // Gliding through the flexor/extensor retinacular span transfers the route
 // excursion to the musculotendinous junction. Terminals do not slide on bone.
 field.glide=.007*Math.tanh((wrist+digit)*.70/.007);
 return field.glide;
}

export function wristSlipPoint(field,part,i,out){
 const b=field.parts.get(part)[i],point=part.points[i];
 follow(field,b,point,out);
 if(Math.abs(field.glide)>1e-8&&b.glide>0)out.addScaledVector(field.glideAxis,field.glide*b.glide);
 return out;
}

// A few local folds remain possible at high flexion because an inner
// tendon edge may enter a very acute neutral mesh facet. Relax only those
// hinges; opposite vertices rotate about the existing shared edge, rather
// than averaging bone-positioned closures into the rest of the tendon.
export function buildSlipHinges(parts){
 const pos=[],indices=[],map=new Map(),pins=[],edges=new Map();
 for(const p of parts){
  const ids=new Uint32Array(p.points.length);
  for(let i=0;i<ids.length;i++){
   const x=p.points[i],key=x.toArray().map(n=>Math.round(n*1e5)).join(',');
   let k=map.get(key);
   if(k===undefined){k=pos.length;map.set(key,k);pos.push(x);pins.push(false);}
   ids[i]=k;pins[k]||=p.pins[i]?.w>.9999;
  }
  indices.push(ids);
  const index=p.base.getIndex();
  const edge=(a,b,c)=>{
   if(a===b||b===c||a===c)return;
   const m=Math.min(a,b),n=Math.max(a,b),key=m+'|'+n;
   if(!edges.has(key))edges.set(key,{a:m,b:n,faces:[]});
   edges.get(key).faces.push([c,a===m]);
  };
  for(let i=0;i+2<(index?.count??ids.length);i+=3){
   const a=ids[index?.getX(i)??i],b=ids[index?.getX(i+1)??i+1],c=ids[index?.getX(i+2)??i+2];
   edge(a,b,c);edge(b,c,a);edge(c,a,b);
  }
 }
 const hinges=[];
 for(const {a,b,faces} of edges.values()){
  if(faces.length!==2||faces[0][0]===faces[1][0]||faces[0][1]===faces[1][1])continue;
  const c=faces[0][0],d=faces[1][0];
  if(pins[c]&&pins[d])continue;
  const axis=pos[b].clone().sub(pos[a]),L=axis.length();
  if(L<.00024)continue;
  axis.divideScalar(L);
  const u=pos[c].clone().sub(pos[a]),v=pos[d].clone().sub(pos[a]);
  u.addScaledVector(axis,-u.dot(axis));v.addScaledVector(axis,-v.dot(axis));
  const h=u.length(),j=v.length();
  if(Math.min(h,j)<.00016||Math.min(h,j)*L<3.2e-8)continue;
  u.divideScalar(h);v.divideScalar(j);
  if(u.dot(v)>-.64)continue;
  hinges.push({a,b,c,d,h,j});
 }
 return {pos,pins,hinges,indices};
}

export function relaxSlipHinges(field,parts){
 const {pos,pins,hinges,indices}=field.hinges,points=pos.map(()=>null);
 for(const [pi,p] of parts.entries()){
  const a=p.geometry.attributes.position,ids=indices[pi],matrix=p.mesh.matrixWorld;
  for(let i=0;i<ids.length;i++)if(!points[ids[i]]||p.pins[i]?.w>.9999)points[ids[i]]=vec().fromBufferAttribute(a,i).applyMatrix4(matrix);
 }
 const before=points.map(p=>p.clone()),changes=points.map(()=>vec()),hits=new Float32Array(points.length);
 const e=vec(),u=vec(),v=vec(),cross=vec(),weight=vec(),tmp=vec();
 const cap=.00065;
 for(let pass=0;pass<7;pass++){
  hits.fill(0);for(const c of changes)c.set(0,0,0);let changed=false;
  for(const pair of hinges){
   const {a,b,c,d}=pair;
   e.subVectors(points[b],points[a]);if(e.lengthSq()<4e-9)continue;e.normalize();
   u.subVectors(points[c],points[a]);v.subVectors(points[d],points[a]);
   u.addScaledVector(e,-u.dot(e));v.addScaledVector(e,-v.dot(e));
   const r=u.length(),t=v.length();if(r<1e-7||t<1e-7)continue;
   const dot=u.dot(v)/(r*t);
   if(dot<Math.cos(1.89))continue; // no change to correctly wrapped, smooth surfaces
   const angle=Math.acos(clamp(dot,-1,1)),axisSign=cross.crossVectors(u,v).dot(e)/(r*t);
   const severity=1.89-angle,active=smooth(severity/.36);
   const sign=axisSign/Math.hypot(axisSign,.10);
   const turn=severity*.40*active;
   const move=(i,w,n,orientation,restAltitude)=>{
    if(pins[i])return;
    const a=tmp.copy(w).applyAxisAngle(e,orientation*turn).addScaledVector(w,-1);
    const deficit=clamp(restAltitude*.48-n,0,.00048)*.35*active;
    if(deficit>0)a.addScaledVector(weight.copy(w).normalize(),deficit);
    changes[i].add(a);hits[i]+=active;changed=true;
   };
   move(c,u,r,-sign,pair.h);move(d,v,t,sign,pair.j);
  }
  if(!changed)break;
  for(let i=0;i<points.length;i++)if(hits[i]){
   points[i].addScaledVector(changes[i],1/Math.max(1,hits[i]));
   const d=tmp.subVectors(points[i],before[i]),L=d.length();
   if(L>cap)points[i].copy(before[i]).addScaledVector(d,cap/L);
  }
 }
 for(const [pi,p] of parts.entries()){
  const a=p.geometry.attributes.position,ids=indices[pi],local=p.mesh.matrixWorld.clone().invert();
  for(let i=0;i<ids.length;i++){tmp.copy(before[ids[i]]).lerp(points[ids[i]],.20).applyMatrix4(local);a.setXYZ(i,tmp.x,tmp.y,tmp.z);}
 }
}
