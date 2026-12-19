import {Matrix4,Quaternion,Ray,Vector3} from 'three';
export const deltoidNames=new Set(['Clavicular part of deltoid muscle.r','Acromial part of deltoid muscle.r','Scapular spinal part of deltoid muscle.r']);
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
const p=new Vector3(),other=new Vector3(),dir=new Vector3(),origin=new Vector3(),pinPoint=new Vector3(),boneP=new Vector3(),inv=new Matrix4(),armInv=new Matrix4(),toWorld=new Matrix4();
const rot=new Quaternion(),delta=new Quaternion();

const tables=new WeakMap(),bindings=new WeakMap(),ray=new Ray(),hit=new Vector3();
const Y0=1.248,DY=.003,NY=58,NA=56,TAU=2*Math.PI;
const xc=y=>-.203+(y-1.25)*.238;
const zc=y=>-.033+(y-1.25)*.055;
function radiusChart(cortex,arm){
 let tab=tables.get(cortex);if(tab)return tab;
 const r0=new Vector3(),v=new Vector3(),n=cortex.tree;
 tab=new Float32Array(NY*NA);
 for(let j=0;j<NY;j++){
  const y=Y0+j*DY;
  for(let i=0;i<NA;i++){
   const a=i*TAU/NA,c=Math.cos(a),s=Math.sin(a);
   r0.set(xc(y)+.060*c,y,zc(y)+.060*s).applyMatrix4(arm.inverse);
   v.set(-c,0,-s).transformDirection(arm.inverse);
   ray.set(r0,v);let near=.060;
   const visit=b=>{
    if(!ray.intersectsBox(b.box))return;
    if(b.faces){for(const face of b.faces){
     const t=face.triangle,res=ray.intersectTriangle(t.a,t.b,t.c,false,hit);
     if(res)near=Math.min(near,res.distanceTo(r0));
    }}else{visit(b.left);visit(b.right);}
   };
   visit(n);tab[j*NA+i]=.060-near;
  }
 }
 tables.set(cortex,tab);return tab;
}
function radialDepth(q,tab){
 const y=q.y,j=Math.min(NY-2,Math.max(0,Math.floor((y-Y0)/DY))),v=smooth((y-Y0)/DY-j);
 const x=q.x-xc(y),z=q.z-zc(y),r=Math.hypot(x,z),a=(Math.atan2(z,x)+TAU)%TAU*NA/TAU,k=Math.floor(a),u=smooth(a-k),m=(k+1)%NA;
 const sample=(x,y)=>tab[x*NA+y];
 return (sample(j,k)*(1-u)+sample(j,m)*u)*(1-v)+(sample(j+1,k)*(1-u)+sample(j+1,m)*u)*v-r;
}
const lift=d=>.5*(Math.hypot(d+.002,.003)+d+.002);
export function captureDeltoidFootprints(e,follower){
 for(const part of e.parts){
  if(bindings.has(part))continue;
  // GLTFLoader can sanitize Object3D.name; anatomical registry keys live on the route.
  const origin=e.frameFrom,distal=e.frameTo,sc=follower.surface(e.from.bone),hc=follower.surface(e.to.bone);
  const a=new Float32Array(part.points.length),b=new Float32Array(a.length);
  for(let i=0;i<a.length;i++){
   const s=part.points[i],u=part.stations[i];
   if(sc&&u<.22){const d=sc.nearestLocal(boneP.copy(s).applyMatrix4(origin.inverse)).distance;
    a[i]=smooth((.025-d)/.0238)*smooth((.22-u)/.175);
   }
   if(hc&&u>.73){const d=hc.nearestLocal(boneP.copy(s).applyMatrix4(distal.inverse)).distance;
    b[i]=smooth((.018-d)/.0168)*smooth((u-.73)/.17);
   }

  }
  bindings.set(part,{a,b});
 }
}
// The three teaching color regions share a coherent surface mantle.
// Keep the source footprint frames and pins (see cadaver study PMC3042752). A relative
// rotation about the humeral head transports the mantle instead of sliding
// the three color boundaries along three independently fitted centerlines.
export function poseDeltoidShell(follower,key){
 const [,motion,amount]=key.split('|');
 if(!['flex','rot','abd'].includes(motion))return false;
 const scap=follower.frames.get('Scapula.r'),arm=follower.frames.get('Humerus.r'),clav=follower.frames.get('Clavicle.r');
 if(!scap||!arm||!clav)return false;
 const cortex=follower.surface('Humerus.r');
 if(!cortex)return false;
 armInv.copy(arm.delta).invert();toWorld.copy(arm.delta);
 const tab=radiusChart(cortex,arm);
 const isAbd=motion==='abd'&&+amount>0;
 const middle=follower.active.find(e=>e.name==='Acromial part of deltoid muscle.r');
 const srcCore=[];
 if(isAbd&&middle)for(const part of middle.parts){
  const g=part.geometry.getAttribute('position');
  const coords=new Float32Array(g.count*3);
  for(let i=0;i<g.count;i++)p.fromBufferAttribute(g,i).applyMatrix4(part.mesh.matrixWorld).toArray(coords,i*3);
  srcCore.push(coords);
 }
 const center=origin.set(-.16029,1.38687,-.03005);

 for(const e of follower.active){
  if(!deltoidNames.has(e.name))continue;
  for(const part of e.parts){
   const v=part.geometry.getAttribute('position'),{a,b}=bindings.get(part);inv.copy(part.mesh.matrixWorld).invert();
   for(let i=0;i<v.count;i++){
    const source=part.points[i],pin=part.pins[i];
    if(!+amount){p.copy(source);}
    else if(pin?.w>.9999){p.copy(source).applyMatrix4(pin.frame.delta);}
    else{
     const longitudinal=smooth((1.419-source.y)/.139);
     const medial=smooth((-source.x-.117)/.068);
     const h0=longitudinal*(1-(1-medial)*smooth((source.y-1.309)/.063));
     const flex=motion==='flex'?smooth((+amount-8)/95)*smooth((source.z+.091)/.040):0;
     const h=h0+.58*flex*h0*(1-h0);
     // Limit flexion's excess belly bow with a smooth soft-tissue carrier;
     // the actual glenohumeral pivot/bones and known footprints do not move.
     const guide=pinPoint.copy(center);guide.z-=.019*flex;
     const front=smooth((source.z+.045)/.047)*smooth((source.x+.182)/.061);
     p.copy(source).applyMatrix4(scap.delta).lerp(other.copy(source).applyMatrix4(clav.delta),front);
     dir.copy(guide).applyMatrix4(scap.delta).lerp(other.copy(guide).applyMatrix4(clav.delta),front);
     rot.copy(scap.q).slerp(clav.q,front);
     delta.copy(arm.q).multiply(rot.invert());
     p.sub(dir).applyQuaternion(rot.identity().slerp(delta,h)).add(dir.lerp(other.copy(guide).applyMatrix4(arm.delta),h));
     const w0=a[i],w1=b[i];
     if(w0)p.lerp(pinPoint.copy(source).applyMatrix4(e.frameFrom.delta),w0);
     if(w1)p.lerp(pinPoint.copy(source).applyMatrix4(arm.delta),w1);
     // Native cortical envelope in humeral coordinates. Correct radius, not
     // nearest-triangle normal: all heads share a smooth, monotone field.
     boneP.copy(p).applyMatrix4(armInv);
     const y=boneP.y,x=boneP.x-xc(y),z=boneP.z-zc(y),r=Math.hypot(x,z);
     if(r>1e-5&&y>Y0&&y<Y0+(NY-1)*DY){
      const bore=lift(radialDepth(boneP,tab)),native=lift(radialDepth(source,tab));
      const w=smooth((y-Y0)/.024)*smooth((Y0+(NY-1)*DY-y)/.012)*smooth(Math.abs(+amount)/9);
      const d=(motion==='abd'?.98:.87)*Math.max(0,bore-native)*w*(1-Math.max(w0,w1));
      boneP.x+=d*x/r;boneP.z+=d*z/r;p.copy(boneP).applyMatrix4(toWorld);
     }
    }
    p.applyMatrix4(inv);v.setXYZ(i,p.x,p.y,p.z);
   }
   v.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();part.version=key;
  }
 }
 if(isAbd&&middle)restoreAbductionBulk(follower,middle,srcCore,+amount);
 return true;
}

// Preserve the source acromial cap, and make its neighbors follow the *same*
// nudged volume field. The core is not blended per vertex independently of
// bordering subdivisions. Long wavelengths avoid a ridge at the source seam.
const bulkInfluences=new WeakMap();
function restoreAbductionBulk(follower,middle,native,angle){
 const xmin=-.255,ymin=1.245,zmin=-.115,step=.011,X=20,Y=19,Z=17,NN=X*Y*Z;
 const d=new Float32Array(NN*4),xx=new Vector3(),yy=new Vector3(),t=new Vector3();
 const index=(x,y,z)=>4*((z*Y+y)*X+x);
 const fac=(q,m,N)=>Math.min(N-2,Math.max(0,Math.floor((q-m)/step)));
 let plan=bulkInfluences.get(middle);
 if(!plan){
  plan=middle.parts.map(part=>{
   const ids=[],starts=[0],cells=[],weights=[];
   for(let i=0;i<part.points.length;i++){
    const s=part.points[i],pin=part.pins[i];
    if(pin?.w>.9999||s.y<1.309)continue;
    const sourceW=smooth((s.y-1.304)/.04)*smooth((1.441-s.y)/.022);
    if(sourceW<.05)continue;
    const x=fac(s.x,xmin,X),y=fac(s.y,ymin,Y),z=fac(s.z,zmin,Z);
    ids.push(i);
    for(let u=Math.max(0,x-2);u<Math.min(X,x+4);u++)for(let v=Math.max(0,y-2);v<Math.min(Y,y+4);v++)for(let w=Math.max(0,z-2);w<Math.min(Z,z+4);w++){
     const lx=s.x-xmin-u*step,ly=s.y-ymin-v*step,lz=s.z-zmin-w*step;
     cells.push(index(u,v,w));weights.push(sourceW*Math.exp(-(lx*lx+ly*ly+lz*lz)/(.013*.013)));
    }
    starts.push(cells.length);
   }
   return {ids:Uint32Array.from(ids),starts:Uint32Array.from(starts),cells:Uint16Array.from(cells),weights:Float64Array.from(weights)};
  });
  bulkInfluences.set(middle,plan);
 }
 for(let j=0;j<middle.parts.length;j++){
  const part=middle.parts[j],v=part.geometry.getAttribute('position'),old=native[j],{ids,starts,cells,weights}=plan[j],world=part.mesh.matrixWorld;
  for(let row=0;row<ids.length;row++){
   const i=ids[row];
   yy.fromArray(old,i*3).sub(xx.fromBufferAttribute(v,i).applyMatrix4(world));
   for(let k=starts[row];k<starts[row+1];k++){
    const f=weights[k],h=cells[k];d[h]+=f*yy.x;d[h+1]+=f*yy.y;d[h+2]+=f*yy.z;d[h+3]+=f;
   }
  }
 }
 for(let k=0;k<d.length;k+=4){const n=d[k+3]+.33;d[k]/=n;d[k+1]/=n;d[k+2]/=n;}
 for(const e of follower.active){
  if(!deltoidNames.has(e.name))continue;
  for(let pi=0;pi<e.parts.length;pi++){
   const part=e.parts[pi];
   const v=part.geometry.getAttribute('position'),world=part.mesh.matrixWorld;inv.copy(world).invert();
   if(e===middle){
    const coords=native[pi];
    for(let i=0;i<v.count;i++){p.fromArray(coords,i*3).applyMatrix4(inv);v.setXYZ(i,p.x,p.y,p.z);}
    v.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();continue;
   }
   for(let i=0;i<v.count;i++){
    const s=part.points[i],pin=part.pins[i];if(pin?.w>.9999||s.y<1.297)continue;
    const x=fac(s.x,xmin,X),y=fac(s.y,ymin,Y),z=fac(s.z,zmin,Z),fx=smooth((s.x-xmin)/step-x),fy=smooth((s.y-ymin)/step-y),fz=smooth((s.z-zmin)/step-z);
    t.set(0,0,0);
    for(let u=0;u<2;u++)for(let v=0;v<2;v++)for(let w=0;w<2;w++){
     const f=(u?fx:1-fx)*(v?fy:1-fy)*(w?fz:1-fz),k=index(x+u,y+v,z+w);
     t.x+=d[k]*f;t.y+=d[k+1]*f;t.z+=d[k+2]*f;
    }
    const medialCap=1-.58*smooth((s.y-1.396)/.023)*smooth((s.x+.175)/.036);
    const g=1.04*smooth(angle/35)*smooth((s.y-1.297)/.033)*medialCap*(1-(pin?.w||0));
    p.fromBufferAttribute(v,i).applyMatrix4(world).addScaledVector(t,g);
    if(e.name.startsWith('Scapular spinal')){
     const effect=.008*smooth((angle-65)/48)*smooth((s.y-1.29)/.021)*smooth((1.347-s.y)/.03)*smooth((-s.x-.180)/.02)*smooth((s.z+.064)/.032)
      *(1-(pin?.w||0));
     if(effect>0)p.addScaledVector(xx.set(-.951,.21,-.218).transformDirection(toWorld),effect);
    }
    if(e.name.startsWith('Clavicular')){
     const effect=.005*smooth((angle-65)/48)*smooth((s.y-1.394)/.022)*smooth((1.435-s.y)/.018)
      *smooth((s.x+.175)/.023)*smooth((-.13-s.x)/.021)*smooth((s.z+.058)/.027)
      *(1-(pin?.w||0));
     const clav=follower.frames.get('Clavicle.r');
     if(effect>0)p.addScaledVector(xx.set(.013,-.963,.27).transformDirection(clav.delta),effect);
    }
    p.applyMatrix4(inv);v.setXYZ(i,p.x,p.y,p.z);
   }
   v.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
  }
 }
}
