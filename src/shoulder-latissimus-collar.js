import {Matrix4,Vector3} from 'three';
const p=new Vector3(),inv=new Matrix4();
function ease(v){v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);}
function bell(a,lo,hi,margin){return ease((a-lo+margin)/margin)*ease((hi+margin-a)/margin);}
function neighbourhood(v,cx,cy,cz,sx,sy,sz){
 const x=(v.x-cx)/sx,y=(v.y-cy)/sy,z=(v.z-cz)/sz;
 return ease(1-Math.min(1,Math.sqrt(x*x+y*y+z*z)));
}
// Small smoothly spread adjustments on the native dorsal sheet near
// the moving inferior angle; the anterior humeral turn is not changed.
export function preserveShoulderLatCollar(entry,kind,angle){
 const flex=kind==='flex'?bell(angle,87,111,17):0;
 const abd=kind==='abd'?ease((angle-136)/13):0;
 const rot=kind==='rot'?ease((angle-19)/10):0;
 if(Math.max(flex,abd,rot)===0)return;
 for(const part of entry.parts){
  const a=part.geometry.attributes.position,world=part.mesh.matrixWorld;inv.copy(world).invert();
  let changed=false;
  for(let i=0;i<a.count;i++){
   const v=part.points[i],pin=part.pins[i];if(v.x>=-.015||pin?.w>.9999)continue;
   const lift=(flex*.0104*neighbourhood(v,-.148,1.294,-.079,.036,.035,.037)
     +abd*.0115*neighbourhood(v,-.142,1.195,-.066,.035,.053,.045)
     +rot*(.0140*neighbourhood(v,-.147,1.287,-.085,.034,.043,.037)
       +.0044*neighbourhood(v,-.082,1.276,-.117,.035,.046,.033)))*(1-(pin?.w||0));
   if(lift<1e-6)continue;
   p.fromBufferAttribute(a,i).applyMatrix4(world);p.z-=lift;p.applyMatrix4(inv);a.setXYZ(i,p.x,p.y,p.z);changed=true;
  }
  if(changed){a.needsUpdate=true;part.geometry.computeVertexNormals();part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 }
}
