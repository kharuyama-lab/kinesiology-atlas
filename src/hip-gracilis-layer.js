import {Vector3,Matrix4} from 'three';
import {gracilisLayerData as data} from './hip-gracilis-layer-data.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
function hash(index){let h=2166136261;for(let i=0;i<index.count;i++)h=Math.imul(h^index.getX(i),16777619)>>>0;return h;}
export function bindGracilisLayer(entry){
 if(entry.name!=='Gracilis muscle.r'||entry.surfaceRegion!=='hip')return null;
 if(entry.parts.length!==data.counts.length||entry.parts.some((p,pi)=>p.points.length!==data.counts[pi]||
  p.pins.filter(x=>x?.w>.9999).length!==data.anchors[pi]||!p.geometry.index||hash(p.geometry.index)!==data.indexHash[pi]||
  data.samples[pi].some(([i,xyz])=>p.points[i].distanceTo(new Vector3(...xyz))>.00003))){
   console.warn('K-004: source mesh differs from reviewed gracilis geometry; original course retained');return null;
 }
 // The surface displacement must taper before reaching a rigid footprint.
 // Nearby free vertices cannot jump away from a fully fixed adjacent edge.
 const anchors=entry.parts.flatMap(p=>p.points.filter((_,i)=>p.pins[i]?.w>.9999));
 return entry.parts.map(p=>Float32Array.from(p.points,(r,i)=>{
  let distance=.016;
  for(const anchor of anchors)distance=Math.min(distance,r.distanceTo(anchor));
  return Math.min(1-(p.pins[i]?.w||0),smooth(distance/.016))*smooth((r.y-.48)/.08)*smooth((.826-r.y)/.028);
 }));
}
export function applyGracilisLayer(entry,weights,key,femoral){
 if(!weights||!key.startsWith('hip|rot|')||!femoral?.q)return;
 const q=femoral.q;if(Math.abs(q.x)>.0001||Math.abs(q.z)>.0001)return;
 // Right-side model: internal axial rotation is negative.
 const angle=-2*Math.atan2(q.y,q.w)*180/Math.PI;
 if(angle>=0)return;
 const t=clamp(angle-data.minAngle,0,data.values.length-1),a=Math.floor(t),b=Math.min(a+1,data.values.length-1),u=t-a;
 const pa=data.values[a],pb=data.values[b],v=new Vector3(),inv=new Matrix4();
 for(const [pi,p] of entry.parts.entries()){
  const attr=p.geometry.attributes.position;let changed=false;inv.copy(p.mesh.matrixWorld).invert();
  for(let i=0;i<attr.count;i++){
   const w=weights[pi][i];if(w<=0)continue;
   v.fromBufferAttribute(attr,i).applyMatrix4(p.mesh.matrixWorld);
   const s=(v.y-data.y0)/data.yStep;if(s<0||s>pa.length-1)continue;
   const j=Math.floor(s),k=Math.min(j+1,pa.length-1),f=s-j;
   const sample=(c)=>((pa[j][c]*(1-f)+pa[k][c]*f)*(1-u)+(pb[j][c]*(1-f)+pb[k][c]*f)*u)*data.scale*w;
   v.x+=sample(0);v.z+=sample(1);v.applyMatrix4(inv);attr.setXYZ(i,v.x,v.y,v.z);changed=true;
  }
  if(changed){attr.needsUpdate=true;p.geometry.computeVertexNormals();p.geometry.computeBoundingBox();p.geometry.computeBoundingSphere();}
 }
}
