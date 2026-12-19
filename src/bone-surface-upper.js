import {Box3,Vector3,Triangle,Ray} from 'three';
const scratch=new Vector3();
function node(faces){const box=new Box3();for(const f of faces)box.union(f.box);if(faces.length<=10)return {box,faces};const size=box.getSize(new Vector3()),axis=size.x>=size.y&&size.x>=size.z?'x':size.y>=size.z?'y':'z';faces.sort((a,b)=>a.center[axis]-b.center[axis]);const m=Math.floor(faces.length/2);return {box,left:node(faces.slice(0,m)),right:node(faces.slice(m))};}
export class BoneSurface{
 constructor(bone,meshes){this.bone=bone;bone.updateWorldMatrix(true,false);const inverse=bone.matrixWorld.clone().invert(),faces=[];for(const mesh of meshes){mesh.updateWorldMatrix(true,false);const a=mesh.geometry.attributes.position,index=mesh.geometry.index,transform=inverse.clone().multiply(mesh.matrixWorld),count=index?index.count:a.count;for(let i=0;i+2<count;i+=3){const p=[0,1,2].map(k=>new Vector3().fromBufferAttribute(a,index?index.getX(i+k):i+k).applyMatrix4(transform)),triangle=new Triangle(...p);if(triangle.getArea()<1e-14)continue;const box=new Box3().setFromPoints(p);faces.push({triangle,box,center:box.getCenter(new Vector3())});}}if(!faces.length)throw Error('No bone surface triangles');this.tree=node(faces);this.faces=faces;this.refresh();}
 refresh(){this.bone.updateWorldMatrix(true,false);this.world=this.bone.matrixWorld.clone();this.inverse=this.world.clone().invert();if(this.normalSign===undefined){let volume=0;for(const f of this.faces)volume+=f.triangle.a.dot(new Vector3().crossVectors(f.triangle.b,f.triangle.c));this.normalSign=Math.sign(volume)||1;}}
 nearestLocal(point){return this.closestLocal(point,Infinity,true);}
 distanceLocal(point,max=Infinity){return this.closestLocal(point,max,false);}
 closestLocal(point,max,withPoint){
  const closest=withPoint?new Vector3():null;
  let triangle=null,best2=(max+1e-9)**2;
  const visit=(n,lower)=>{
   if(lower*lower>best2)return;
   if(n.faces){
    for(const f of n.faces){
     f.triangle.closestPointToPoint(point,scratch);
     const d=point.distanceToSquared(scratch);
     if(d<best2){best2=d;triangle=f.triangle;closest?.copy(scratch);}
    }
   }else{
    const dl=n.left.box.distanceToPoint(point),dr=n.right.box.distanceToPoint(point);
    if(dl<dr){visit(n.left,dl);visit(n.right,dr);}else{visit(n.right,dr);visit(n.left,dl);}
   }
  };
  visit(this.tree,this.tree.box.distanceToPoint(point));
  const distance=triangle?Math.sqrt(best2):Infinity;
  return withPoint?{point:closest,triangle,surface:this,distance}:distance;
 }
 nearest(world){const p=world.clone().applyMatrix4(this.inverse),hit=this.nearestLocal(p);return {...hit,local:hit.point.clone(),point:hit.point.clone().applyMatrix4(this.world),bone:this.bone};}
 insideLocal(point,direction=null){if(!this.tree.box.containsPoint(point))return false;const ray=new Ray(point,direction||new Vector3(1,.37139,.52917).normalize()),distances=[],hit=new Vector3();const visit=n=>{if(!ray.intersectsBox(n.box))return;if(n.faces){for(const f of n.faces)if(ray.intersectTriangle(f.triangle.a,f.triangle.b,f.triangle.c,false,hit)){const d=hit.distanceTo(point);if(d>1e-8)distances.push(d);}}else{visit(n.left);visit(n.right);}};visit(this.tree);distances.sort((a,b)=>a-b);let count=0,previous=-Infinity;for(const d of distances)if(d-previous>1e-7){count++;previous=d;}return count%2===1;}
 insideLocalStable(point){if(!this.tree.box.containsPoint(point))return false;let votes=0;for(const direction of [[1,.37139,.52917],[.21731,1,.41357],[.41953,.23317,1],[-1,.61319,.28741],[.33721,-1,.71933]])if(this.insideLocal(point,new Vector3(...direction).normalize()))votes++;return votes>=3;}
 signedDistance(world){const local=world.clone().applyMatrix4(this.inverse),hit=this.nearestLocal(local);return (this.insideLocal(local)?-1:1)*hit.distance;}
}
export function nearestBone(point,surfaces){let best=null;for(const s of surfaces){const hit=s.nearest(point);if(!best||hit.distance<best.distance)best=hit;}return best;}
