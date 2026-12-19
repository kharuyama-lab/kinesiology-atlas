import {Matrix4,Vector3} from 'three';
const p=new Vector3(),inv=new Matrix4(),cache=new WeakMap();
const s=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};

function pinCollar(e){
 const c=e.surface;let w=cache.get(c);if(w)return w;
 const fixed=Uint8Array.from(c.anchor,Boolean),bins=new Map(),h=.016,key=(i,j,k)=>i+','+j+','+k;
 for(const [k,part] of e.parts.entries())for(let i=0;i<c.maps[k].length;i++)
  if((part.pins[i]?.w||0)>1e-6)fixed[c.maps[k][i]]=1;
 for(const [i,r] of c.rest.entries())if(fixed[i]){
  const k=key(Math.floor(r.x/h),Math.floor(r.y/h),Math.floor(r.z/h));
  if(!bins.has(k))bins.set(k,[]);bins.get(k).push(r);
 }
 w=Float32Array.from(c.rest,(r,i)=>{
  if(fixed[i])return 0;
  const a=Math.floor(r.x/h),b=Math.floor(r.y/h),c=Math.floor(r.z/h);let best=h*h;
  for(let x=a-1;x<=a+1;x++)for(let y=b-1;y<=b+1;y++)for(let z=c-1;z<=c+1;z++)
   for(const q of (bins.get(key(x,y,z))??[]))best=Math.min(best,r.distanceToSquared(q));
  const u=-r.x,y=r.y,z=r.z;
  const ribBed=Math.exp(-(((u-(.103+.265*(y-1.100)))/.020)**2)-(((z+.050)/.030)**2))*s((y-1.050)/.026)*s((1.265-y)/.025);
  return s(Math.sqrt(best)/h)*(1-.91*ribBed);
 });
 cache.set(c,w);return w;
}

// Transport the free lower sheet towards the moving axilla, with the
// thoracolumbar attachment and the accepted upper and distal margins fixed.
// A depth-only squeeze would not reproduce the stretch of the belly.
export function stretchShoulderFlexLatBelly(entry,angle){
 if(!entry?.surface||!(angle>5&&angle<=150))return;
 const c=entry.surface,collar=pinCollar(entry),gain=s((angle-5)/130);
 for(const [k,part] of entry.parts.entries()){
  const a=part.geometry.attributes.position,M=part.mesh.matrixWorld,map=c.maps[k];inv.copy(M).invert();
  let dirty=false;
  for(let i=0;i<a.count;i++){
   const w0=gain*collar[map[i]];if(!w0)continue;
   p.fromBufferAttribute(a,i).applyMatrix4(M);
   const u=-p.x,y=p.y,z=p.z;if(u<=.034||u>=.181||y<=1.030||y>=1.280||z>=-.018)continue;
   const L=s((u-.083)/.045)*s((.181-u)/.023)*s((y-1.055)/.062)*s((1.245-y)/.065);
   const B=s((u-.034)/.066)*s((.161-u)/.043)*s((y-1.030)/.084)*s((1.280-y)/.052);
   const w=w0*s((-.018-z)/.027);if(!L&&!B)continue;
   p.x-=w*(.010*B+.004*L);
   p.y+=w*.018*L;
   p.z+=w*.002*L;
   p.applyMatrix4(inv);a.setXYZ(i,p.x,p.y,p.z);dirty=true;
  }
  if(dirty){a.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}
