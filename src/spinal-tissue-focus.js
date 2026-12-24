import * as THREE from 'three';

export const SPINAL_DEMO_JOINT='T6-T7';
export const SPINAL_DEMO_DISC='Intervertebral disc T6-T7';

const LEVEL_LIGAMENTS=[
  'Anterior longitudinal ligament',
  'Posterior longitudinal ligament',
  'Interspinous ligaments',
  'Ligamenta flava',
  'Supraspinous ligament',
  'Intertransverse ligament'
];
const CONTINUOUS_LIGAMENTS=new Set(['Anterior longitudinal ligament','Posterior longitudinal ligament','Supraspinous ligament']);
const LIGAMENT_COLORS=new Map([
  ['Anterior longitudinal ligament',0xd1a486],['Posterior longitudinal ligament',0x8ea9c8],
  ['Interspinous ligaments',0xd6a4b2],['Ligamenta flava',0xe6c84f],
  ['Supraspinous ligament',0x91bcae],['Intertransverse ligament',0xb6a0d5]
]);

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

function clipAtY(polygon,bound,keepAbove){
  const result=[];if(!polygon.length)return result;
  const inside=point=>keepAbove?point.y>=bound:point.y<=bound;
  for(let i=0;i<polygon.length;i++){
    const current=polygon[i],next=polygon[(i+1)%polygon.length],currentInside=inside(current),nextInside=inside(next);
    if(currentInside)result.push(current);
    if(currentInside!==nextInside){const t=(bound-current.y)/(next.y-current.y),point=current.clone().lerp(next,t);point.y=bound;result.push(point);}
  }
  return result;
}

function subsetWorldGeometry(source,lo,hi,includeAll=false){
  const sourceGeometry=source.geometry,position=sourceGeometry.getAttribute('position');
  if(!position)return null;
  source.updateWorldMatrix(true,false);
  const index=sourceGeometry.index,positions=[],normals=[],normal=sourceGeometry.getAttribute('normal'),normalMatrix=new THREE.Matrix3().getNormalMatrix(source.matrixWorld);
  const count=index?index.count:position.count;
  for(let i=0;i+2<count;i+=3){
    const ids=index?[index.getX(i),index.getX(i+1),index.getX(i+2)]:[i,i+1,i+2];
    const a=new THREE.Vector3().fromBufferAttribute(position,ids[0]).applyMatrix4(source.matrixWorld);
    const b=new THREE.Vector3().fromBufferAttribute(position,ids[1]).applyMatrix4(source.matrixWorld);
    const c=new THREE.Vector3().fromBufferAttribute(position,ids[2]).applyMatrix4(source.matrixWorld);
    const triangleNormals=ids.map(id=>normal?new THREE.Vector3().fromBufferAttribute(normal,id).applyMatrix3(normalMatrix).normalize():null);
    if(includeAll){positions.push(...a.toArray(),...b.toArray(),...c.toArray());for(const n of triangleNormals)normals.push(...(n||new THREE.Vector3()).toArray());continue;}
    // Keep the requested segment of each full-column ligament surface.
    const centroidY=(a.y+b.y+c.y)/3;
    if(centroidY<lo-.006||centroidY>hi+.006)continue;
    const clipped=clipAtY(clipAtY([a,b,c],lo,true),hi,false);
    for(let j=1;j+1<clipped.length;j++){
      positions.push(...clipped[0].toArray(),...clipped[j].toArray(),...clipped[j+1].toArray());
      const faceNormal=clipped[j].clone().sub(clipped[0]).cross(clipped[j+1].clone().sub(clipped[0])).normalize();
      for(let k=0;k<3;k++)normals.push(...faceNormal.toArray());
    }
  }
  if(!positions.length)return null;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  if(normals.some(value=>value!==0))geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));else geometry.computeVertexNormals();geometry.computeBoundingSphere();
  return geometry;
}

function transverseTip(name,side,targetY,worldBox,getMeshes){
  const box=worldBox(name);if(!box)return null;
  const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
  const points=[];
  for(const mesh of getMeshes(name)){
    mesh.updateWorldMatrix(true,false);const position=mesh.geometry.getAttribute('position');if(!position)continue;
    for(let i=0;i<position.count;i++)points.push(new THREE.Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld));
  }
  if(!points.length)return null;
  // Transverse processes project laterally from the posterior arch. Restrict
  // the search to that posterior half and to the process height before taking
  // the lateral tip; otherwise the vertebral-body wall can win the X search.
  let candidates=points.filter(p=>Math.abs(p.y-targetY)<=Math.max(size.y*.2,.002)&&p.z<=center.z+size.z*.08);
  if(!candidates.length)candidates=points.filter(p=>Math.abs(p.y-targetY)<=Math.max(size.y*.2,.002));
  if(!candidates.length)candidates=points;
  candidates.sort((a,b)=>side*(b.x-a.x));
  const outermost=side*candidates[0].x,tolerance=Math.max(size.x*.025,.001);
  const selected=candidates.filter(p=>side*p.x>=outermost-tolerance).slice(0,32);
  return selected.reduce((sum,p)=>sum.add(p),new THREE.Vector3()).multiplyScalar(1/selected.length);
}

function ligamentBand(start,end){
  const geometry=new THREE.BufferGeometry(),positions=[],indices=[],axis=end.clone().sub(start).normalize();
  let u=axis.clone().cross(new THREE.Vector3(0,0,1));if(u.lengthSq()<1e-8)u=axis.clone().cross(new THREE.Vector3(0,1,0));u.normalize();const v=axis.clone().cross(u).normalize();
  const rings=10,sides=7;
  for(let r=0;r<=rings;r++){
    const t=r/rings,center=start.clone().lerp(end,t).add(v.clone().multiplyScalar(.001*Math.sin(Math.PI*t))),radius=.00035+.00105*Math.sin(Math.PI*t);
    for(let s=0;s<sides;s++){const a=2*Math.PI*s/sides,p=center.clone().addScaledVector(u,Math.cos(a)*radius).addScaledVector(v,Math.sin(a)*radius*.68);positions.push(...p.toArray());}
  }
  for(let r=0;r<rings;r++)for(let s=0;s<sides;s++){const a=r*sides+s,b=r*sides+(s+1)%sides,c=(r+1)*sides+(s+1)%sides,d=(r+1)*sides+s;indices.push(a,b,d,b,c,d);}
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();return geometry;
}

function makeIntertransverseBands(worldBox,getMeshes){
  const t6=worldBox('Vertebra T6'),t7=worldBox('Vertebra T7');if(!t6||!t7)return [];
  // Select the transverse-process level itself on both vertebrae. Offsetting
  // these searches toward opposite ends of each vertebra can pick the body or
  // spinous process instead of the transverse process.
  const y6=t6.getCenter(new THREE.Vector3()).y,y7=t7.getCenter(new THREE.Vector3()).y,bands=[];
  for(const side of [-1,1]){
    const a=transverseTip('Vertebra T6',side,y6,worldBox,getMeshes),b=transverseTip('Vertebra T7',side,y7,worldBox,getMeshes);
    if(a&&b)bands.push(ligamentBand(a,b));
  }
  return bands;
}

/** Creates a local T6-T7 teaching view from the full-length source meshes. */
export class SpinalTissueFocus{
  constructor(scene){this.scene=scene;this.entries=[];this.ready=false;this.upper=null;this.lower=null;this.upperRestInverse=null;this.lowerRestInverse=null;this.worldBox=null;this.restJointCenter=null;}
  clear(){
    for(const entry of this.entries){entry.mesh.removeFromParent();entry.geometry.dispose();entry.material.dispose();this.meshInfo?.delete(entry.mesh);}
    this.entries.length=0;this.ready=false;this.top=this.upper=this.lower=null;this.upperRestInverse=this.lowerRestInverse=null;this.worldBox=null;this.restJointCenter=null;
  }
  prepare({registered,getMeshes,worldBox,articulation,materialFor,meshInfo}){
    this.clear();
    this.meshInfo=meshInfo;
    const top=articulation.pivots.get('T5-T6'),upper=articulation.pivots.get('T6-T7'),lower=articulation.pivots.get('T7-T8');
    const t5=worldBox('Vertebra T5'),t6=worldBox('Vertebra T6'),t7=worldBox('Vertebra T7');
    if(!top||!upper||!lower||!t5||!t6||!t7)return false;
    this.scene.updateMatrixWorld(true);
    const upperCenter=t6.getCenter(new THREE.Vector3()).y,lowerCenter=t7.getCenter(new THREE.Vector3()).y;
    const contextHi=t5.getCenter(new THREE.Vector3()).y,contextLo=t7.getCenter(new THREE.Vector3()).y;
    const jointCenter=(upperCenter+lowerCenter)*.5,interspaceHalfWidth=Math.abs(upperCenter-lowerCenter)*.24;
    const hi=jointCenter+interspaceHalfWidth,lo=jointCenter-interspaceHalfWidth;
    this.top=top;this.upper=upper;this.lower=lower;this.topRestInverse=top.matrixWorld.clone().invert();this.upperCenter=upperCenter;this.topCenter=contextHi;this.worldBox=worldBox;this.restJointCenter=t6.getCenter(new THREE.Vector3()).add(t7.getCenter(new THREE.Vector3())).multiplyScalar(.5);
    this.upperRestInverse=upper.matrixWorld.clone().invert();this.lowerRestInverse=lower.matrixWorld.clone().invert();
    const names=LEVEL_LIGAMENTS;
    for(const name of names){
      if(!registered.has(name))continue;
      for(const source of getMeshes(name)){
        // Keep the selected T6-T7 level central, with T5 and T7 as context.
        // Segmental ligaments (especially ligamenta flava) repeat at every
        // interlaminar space, so a two-level window makes that anatomy visible.
        // The selected T6-T7 portion still follows its own adjacent vertebrae;
        // the T5-T6 context follows the cranial segment as a whole.
        const [bandLo,bandHi]=[contextLo,contextHi];
        const geometry=subsetWorldGeometry(source,bandLo,bandHi);
        if(!geometry)continue;
        const attribute=geometry.getAttribute('position'),rest=[];
        const normalAttribute=geometry.getAttribute('normal');
        for(let i=0;i<attribute.count;i++){
          const point=new THREE.Vector3().fromBufferAttribute(attribute,i);
          const weight=clamp((point.y-lowerCenter)/(upperCenter-lowerCenter||1),0,1);
          const normal=normalAttribute?new THREE.Vector3().fromBufferAttribute(normalAttribute,i):new THREE.Vector3(0,1,0);
          rest.push([point,weight,normal,clamp((point.y-upperCenter)/(contextHi-upperCenter||1),0,1)]);
        }
        const mesh=new THREE.Mesh(geometry,materialFor(name));mesh.name=`${name} · T6-T7 focus`;mesh.frustumCulled=false;mesh.renderOrder=3;this.scene.add(mesh);
        mesh.userData.atlasName=name;meshInfo?.set(mesh,name);
        this.entries.push({name,kind:'ligament',mesh,geometry,rest,material:mesh.material,source});
      }
    }
    if(!registered.has('Intertransverse ligament')){
      for(const geometry of makeIntertransverseBands(worldBox,getMeshes)){
        const attribute=geometry.getAttribute('position'),rest=[];
        for(let i=0;i<attribute.count;i++){
          const point=new THREE.Vector3().fromBufferAttribute(attribute,i),weight=clamp((point.y-lowerCenter)/(upperCenter-lowerCenter||1),0,1);
          rest.push([point,weight,new THREE.Vector3(0,0,1),0]);
        }
        const name='Intertransverse ligament',mesh=new THREE.Mesh(geometry,materialFor(name));mesh.name=`${name} · T6-T7 focus`;mesh.frustumCulled=false;mesh.renderOrder=3;this.scene.add(mesh);
        mesh.userData.atlasName=name;meshInfo?.set(mesh,name);this.entries.push({name,kind:'ligament',mesh,geometry,rest,material:mesh.material});
      }
    }
    this.ready=this.entries.length>0;
    this.update();return this.ready;
  }
  update(motion='flex',value=0){
    if(!this.entries.length||!this.upper||!this.lower)return;
    this.scene.updateMatrixWorld(true);
    const upperDelta=this.upper.matrixWorld.clone().multiply(this.upperRestInverse);
    const lowerDelta=this.lower.matrixWorld.clone().multiply(this.lowerRestInverse);
    const topDelta=this.top.matrixWorld.clone().multiply(this.topRestInverse);
    for(const entry of this.entries){
      const attribute=entry.geometry.getAttribute('position'),normalAttribute=entry.geometry.getAttribute('normal');let sum=0;
      const upperNormalMatrix=new THREE.Matrix3().getNormalMatrix(upperDelta),lowerNormalMatrix=new THREE.Matrix3().getNormalMatrix(lowerDelta),topNormalMatrix=new THREE.Matrix3().getNormalMatrix(topDelta);
      for(let i=0;i<attribute.count;i++){
        const [rest,weight,restNormal,topWeight]=entry.rest[i],a=rest.clone().applyMatrix4(lowerDelta),b=rest.clone().applyMatrix4(upperDelta);
        a.lerp(b,weight);if(topWeight>0)a.lerp(rest.clone().applyMatrix4(topDelta),topWeight);
        attribute.setXYZ(i,a.x,a.y,a.z);sum+=a.distanceTo(rest);
        if(normalAttribute){const nb=restNormal.clone().applyMatrix3(upperNormalMatrix),nl=restNormal.clone().applyMatrix3(lowerNormalMatrix),na=nl.lerp(nb,weight);if(topWeight>0)na.lerp(restNormal.clone().applyMatrix3(topNormalMatrix),topWeight);na.normalize();normalAttribute.setXYZ(i,na.x,na.y,na.z);}
      }
      attribute.needsUpdate=true;if(normalAttribute)normalAttribute.needsUpdate=true;entry.geometry.computeBoundingSphere();
      // Keep the anatomy color stable. The current model does not calculate
      // ligament strain, so motion is shown by attachment-following only.
      entry.material.emissive.setHex(LIGAMENT_COLORS.get(entry.name)||0xbba98d);entry.material.emissiveIntensity=.025;
      entry.material.color.setHex(LIGAMENT_COLORS.get(entry.name)||0xcab99f);
      entry.engagement=0;entry.meanDisplacement=sum/Math.max(1,attribute.count);
    }
  }
  setDisplay(isolation,ligamentState){
    for(const entry of this.entries){
      const state=ligamentState;
      entry.mesh.visible=isolation&&state!=='off';
      entry.material.opacity=state==='fade'?.34:1;entry.material.transparent=state==='fade';entry.material.depthWrite=state!=='fade';
    }
  }
  isFocusedName(name){return this.entries.some(entry=>entry.name===name);}
  engagementSnapshot(){return this.entries.filter(entry=>entry.kind==='ligament').map(({name,engagement,meanDisplacement})=>({name,engagement,meanDisplacement}));}
}
