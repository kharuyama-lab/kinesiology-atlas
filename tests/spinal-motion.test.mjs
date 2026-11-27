import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {SpinalArticulation,spinalRange,spinalSegmentAngles,spinalStructureVisible,isSpinalHeadStructure,isSpinalUpperLimbStructure} from '../src/spinal-motion.js';
function total(map){return [...map.values()].reduce((sum,value)=>sum+value,0);}
function fixture(){
  const scene=new THREE.Scene(),registered=new Map(),category=new Map();
  const add=(name,y,x=0,z=0)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(.3,.3,/rib\./i.test(name)?1.2:.3),new THREE.MeshBasicMaterial());mesh.position.set(x,y,z);scene.add(mesh);registered.set(name,mesh);category.set(name,'bone');return mesh;};
  add('Sacrum',0);
  for(let i=1;i<=5;i++)add(`Vertebra L${i}`,i);
  for(let i=1;i<=12;i++){const level=5+i;add(`Vertebra T${i}`,level);for(const side of ['l','r'])add(`${['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth','Eleventh','Twelfth'][i-1]} rib.${side}`,level-.2,side==='r'?-1:1,1.2);}
  for(let i=1;i<=7;i++)add(`Vertebra C${i}`,17+i,i===4?.25:0);
  add('Axis (C2)',25);add('Atlas (C1)',26);add('Occipital bone',27);add('Frontal bone',28);add('Lower first molar tooth.r',28.1,.1);add('Lower lateral incisor.r',28.1,.15);add('Upper first premolar.l',28.1,-.15);add('Nasal septal cartilage',28.2,.1);
  for(const side of ['r','l']){const cartilage=new THREE.Mesh(new THREE.BoxGeometry(1,.3,.3),new THREE.MeshBasicMaterial());cartilage.position.set(side==='r'?-.5:.5,5.8,1.2);scene.add(cartilage);const name=`Costal cartilage of first rib.${side}`;registered.set(name,cartilage);category.set(name,'bone');}
  add('Anterior cells of ethmoid bone.l',28.15,.1);add('Manubrium of sternum',6.4);add('Body of sternum',6.2);add('Xiphoid process',6);add('Clavicle.r',17,1);add('Scapula.r',16,1);add('Humerus.r',15,2);add('Radius.r',14,2.2);add('Scaphoid bone.r',13,2.3);add('Distal phalanx of first finger of hand.r',12,2.5);
  category.set('Nasal septal cartilage','ligament');
  return {scene,registered,category};
}
test('teaching totals distribute across the intended vertebral levels',()=>{
  assert.equal(total(spinalSegmentAngles('trunk','flex',85)),85);
  assert.equal(total(spinalSegmentAngles('trunk','flex',-35)),-35);
  assert.equal(total(spinalSegmentAngles('trunk','rot',45)),45);
  assert.equal(spinalSegmentAngles('thorax','flex',35).size,0);
  const neckRotation=spinalSegmentAngles('neck','rot',80);
  assert.equal(total(neckRotation),80);
  assert.ok(neckRotation.get('C1-C2')>neckRotation.get('C2-C3'));
  const neckFlexion=spinalSegmentAngles('neck','flex',60);
  assert.equal(neckFlexion.get('C0-C1'),Math.max(...neckFlexion.values()));
  assert.equal(spinalSegmentAngles('thorax','flex',35).size,0);
  assert.deepEqual(spinalRange('trunk','flex'),[-35,85]);
  assert.deepEqual(spinalRange('thorax','breath'),[0,100]);
  assert.equal(spinalStructureVisible('Humerus.r'),true);
  assert.equal(spinalStructureVisible('Scapula.r'),true);
  assert.equal(spinalStructureVisible('Clavicle.r'),true);
  assert.equal(spinalStructureVisible('Thyroid cartilage'),false);
  assert.equal(isSpinalHeadStructure('Lower first molar tooth.r'),true);assert.equal(isSpinalHeadStructure('Lower lateral incisor.r'),true);assert.equal(isSpinalHeadStructure('Upper first premolar.l'),true);
  assert.equal(isSpinalHeadStructure('Nasal septal cartilage'),true);
  assert.equal(isSpinalHeadStructure('Anterior cells of ethmoid bone.l'),true);
  assert.equal(isSpinalUpperLimbStructure('Humerus.r'),true);
  assert.equal(isSpinalUpperLimbStructure('Radius.r'),true);
  assert.equal(isSpinalUpperLimbStructure('Scaphoid bone.r'),true);
  assert.equal(isSpinalUpperLimbStructure('Distal phalanx of first finger of hand.r'),true);
});
test('neck, thorax and trunk act on separate levels and reset to the neutral model',()=>{
  const {scene,registered,category}=fixture(),worldBox=name=>registered.has(name)?new THREE.Box3().setFromObject(registered.get(name)):null;
  const getMeshes=name=>registered.has(name)?[registered.get(name)]:[];
  const rig=new SpinalArticulation(scene);assert.equal(rig.prepare({registered,worldBox,category,getMeshes}),true);scene.updateMatrixWorld(true);
  const base=name=>new THREE.Box3().setFromObject(registered.get(name)).getCenter(new THREE.Vector3());
  const close=(a,b)=>a.distanceTo(b)<1e-7;
  const c4=base('Vertebra C4'),t4=base('Vertebra T4'),l4=base('Vertebra L4'),rib=base('First rib.r'),rib12=base('Twelfth rib.r'),tooth=base('Lower first molar tooth.r'),incisor=base('Lower lateral incisor.r'),premolar=base('Upper first premolar.l'),noseCartilage=base('Nasal septal cartilage'),ethmoidCells=base('Anterior cells of ethmoid bone.l'),humerus=base('Humerus.r'),radius=base('Radius.r'),hand=base('Distal phalanx of first finger of hand.r');
  rig.apply('neck','rot',45);assert.equal(close(c4,base('Vertebra C4')),false);assert.equal(close(t4,base('Vertebra T4')),true);assert.equal(close(rib,base('First rib.r')),true);assert.equal(close(tooth,base('Lower first molar tooth.r')),false);assert.equal(close(incisor,base('Lower lateral incisor.r')),false);assert.equal(close(premolar,base('Upper first premolar.l')),false);assert.equal(close(noseCartilage,base('Nasal septal cartilage')),false);assert.equal(close(ethmoidCells,base('Anterior cells of ethmoid bone.l')),false);assert.equal(close(humerus,base('Humerus.r')),true);
  rig.apply('trunk','flex',45);assert.equal(close(l4,base('Vertebra L4')),false);assert.equal(close(t4,base('Vertebra T4')),false);assert.equal(close(base('Scapula.r'),new THREE.Vector3(1,16,0)),false);assert.equal(close(humerus,base('Humerus.r')),false);assert.equal(close(radius,base('Radius.r')),false);assert.equal(close(hand,base('Distal phalanx of first finger of hand.r')),false);
  rig.apply('thorax','breath',100);assert.equal(close(l4,base('Vertebra L4')),true);assert.equal(close(t4,base('Vertebra T4')),true);assert.equal(close(rib,base('First rib.r')),false);
  rig.apply('trunk','side',20);assert.equal(close(rib12,base('Twelfth rib.r')),false);
  rig.clear();assert.equal(close(c4,base('Vertebra C4')),true);assert.equal(close(t4,base('Vertebra T4')),true);assert.equal(close(l4,base('Vertebra L4')),true);assert.equal(close(rib,base('First rib.r')),true);assert.equal(close(rib12,base('Twelfth rib.r')),true);
});
test('lumbar rotatores bind to their local lumbar vertebrae, including L4',()=>{
  const {scene,registered,category}=fixture(),worldBox=name=>registered.has(name)?new THREE.Box3().setFromObject(registered.get(name)):null,getMeshes=name=>registered.has(name)?[registered.get(name)]:[];
  registered.get('Vertebra L4').geometry=new THREE.BoxGeometry(.3,.3,.3,8,8,8);
  const pelvis=new THREE.Mesh(new THREE.BoxGeometry(.8,.5,.5,8,8,8),new THREE.MeshBasicMaterial());pelvis.position.set(.1,.15,0);scene.add(pelvis);registered.set('Hip bone.r',pelvis);category.set('Hip bone.r','bone');
  const rotatores=new THREE.Group();scene.add(rotatores);const lumbarFibers=new THREE.Mesh(new THREE.BoxGeometry(.02,.08,.02),new THREE.MeshBasicMaterial());lumbarFibers.position.set(.16,4,0);rotatores.add(lumbarFibers);const pelvicFibers=new THREE.Mesh(new THREE.BoxGeometry(.03,.04,.03),new THREE.MeshBasicMaterial());pelvicFibers.position.set(-.076,.15,-.21);rotatores.add(pelvicFibers);registered.set('Rotatores.r',rotatores);category.set('Rotatores.r','muscle');
  const rig=new SpinalArticulation(scene);assert.equal(rig.prepare({registered,worldBox,category,getMeshes}),true);
  const binding=rig.muscleBindings.find(item=>item.name==='Rotatores.r');assert.ok(binding,'the L4 rotatores mesh receives a motion binding');
  assert.ok(binding.anchors.some(anchor=>anchor.level==='L4'),'the L4 rotatores attachment uses the L4 frame');
  const pelvicBinding=rig.muscleBindings.find(item=>item.name==='Rotatores.r'&&item.mesh===pelvicFibers);assert.ok(pelvicBinding,'the separate pelvic rotatores end receives its own binding');assert.ok(pelvicBinding.anchors.some(anchor=>anchor.level==='Pelvis'),'the posterior pelvic rotatores end is attached to the hip bone');
  assert.ok(pelvicBinding.pelvicContactWeights.some((weight,index)=>weight>.99&&pelvicBinding.pelvicContactIndices[index]>=0),'the pelvic insertion has a constrained contact band');
  const attribute=binding.geometry.getAttribute('position'),before=rotatores.localToWorld(new THREE.Vector3(attribute.getX(0),attribute.getY(0),attribute.getZ(0)));rig.apply('trunk','flex',85);scene.updateMatrixWorld(true);const moved=binding.geometry.getAttribute('position'),after=rotatores.localToWorld(new THREE.Vector3(moved.getX(0),moved.getY(0),moved.getZ(0)));
  assert.notEqual(before.distanceTo(after),0,'the local rotatores bundle follows lumbar flexion');
});
test('psoas stays on lumbar and femoral frames without a false pelvic anchor',()=>{
  const {scene,registered,category}=fixture(),worldBox=name=>registered.has(name)?new THREE.Box3().setFromObject(registered.get(name)):null,getMeshes=name=>registered.has(name)?[registered.get(name)]:[];
  const femur=new THREE.Mesh(new THREE.BoxGeometry(.25,.7,.25,8,8,8),new THREE.MeshBasicMaterial());femur.position.set(-.3,.3,0);scene.add(femur);registered.set('Femur.r',femur);category.set('Femur.r','bone');
  const psoas=new THREE.Mesh(new THREE.BoxGeometry(.08,4.5,.08,4,40,4),new THREE.MeshBasicMaterial());psoas.position.set(-.1,2.5,0);scene.add(psoas);registered.set('Psoas major.r',psoas);category.set('Psoas major.r','muscle');
  const rig=new SpinalArticulation(scene);assert.equal(rig.prepare({registered,worldBox,category,getMeshes}),true);
  const binding=rig.muscleBindings.find(item=>item.name==='Psoas major.r');assert.ok(binding,'psoas receives a motion binding');
  assert.ok(binding.anchors.some(anchor=>anchor.level==='Femur'));assert.ok(binding.anchors.some(anchor=>anchor.level==='L4'));assert.ok(['L1','L2','L3','L4','L5'].every(level=>binding.anchors.some(anchor=>anchor.level===level)),'the full muscle piece follows every lumbar body origin across its extent');assert.ok(binding.anchors.every(anchor=>anchor.level!=='Pelvis'&&anchor.level!=='S1'));
  assert.ok(binding.psoasPath.length>2,'psoas follows a continuous ordered lumbar-to-femoral path');
  rig.apply('trunk','flex',85);scene.updateMatrixWorld(true);const attribute=binding.geometry.getAttribute('position'),point=new THREE.Vector3(),expected=new THREE.Vector3();let attachedVertices=0;
  for(let i=0;i<attribute.count;i++){const weight=binding.pelvicContactWeights[i],index=binding.pelvicContactIndices[i];if(weight<.999999||index<0)continue;expected.fromArray(binding.restWorld,i*3).applyMatrix4(binding.anchors[index].delta);point.fromBufferAttribute(attribute,i).applyMatrix4(binding.mesh.matrixWorld);assert.ok(point.distanceTo(expected)<1e-5,'psoas contact vertex '+i+' weight '+weight+' misses its bone frame by '+point.distanceTo(expected));attachedVertices++;}
  assert.ok(attachedVertices>0,'the lumbar and femoral contact bands are constrained');
});
test('quiet and forced breathing move lower ribs laterally with distinct excursion',()=>{
  const {scene,registered,category}=fixture(),worldBox=name=>registered.has(name)?new THREE.Box3().setFromObject(registered.get(name)):null,getMeshes=name=>registered.has(name)?[registered.get(name)]:[];
  const rig=new SpinalArticulation(scene);assert.equal(rig.prepare({registered,worldBox,category,getMeshes}),true);scene.updateMatrixWorld(true);
  const center=name=>new THREE.Box3().setFromObject(registered.get(name)).getCenter(new THREE.Vector3());
  const ribLevels=['','First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth'];
  const width=number=>Math.abs(center(ribLevels[number]+' rib.r').x-center(ribLevels[number]+' rib.l').x);
  rig.apply('thorax','breath',50);const restWidth=width(8),resting=['First rib.r','Costal cartilage of first rib.r','Manubrium of sternum','Vertebra T4'].map(center);
  rig.apply('thorax','breath',0);const quietExpirationWidth=width(8);assert.ok(quietExpirationWidth<restWidth,'quiet expiration narrows the lower rib cage');
  rig.apply('thorax','breath',100);const quietInspirationWidth=width(8);assert.ok(quietInspirationWidth>restWidth,'quiet inspiration expands the lower rib cage laterally');
  assert.notEqual(center('First rib.r').distanceTo(resting[0]),0);assert.notEqual(center('Costal cartilage of first rib.r').distanceTo(resting[1]),0);assert.notEqual(center('Manubrium of sternum').distanceTo(resting[2]),0);assert.equal(center('Vertebra T4').distanceTo(resting[3]),0);
  rig.apply('thorax','breath',0,'forced');assert.ok(width(8)<quietExpirationWidth,'forced expiration narrows more than quiet expiration');
  rig.apply('thorax','breath',100,'forced');assert.ok(width(8)>quietInspirationWidth,'forced inspiration expands more than quiet inspiration');
  rig.apply('thorax','breath',50,'forced');assert.ok(Math.abs(width(8)-restWidth)<1e-7,'mid-breath is the neutral position in either breathing mode');
  rig.apply('thorax','breath',50);['First rib.r','Costal cartilage of first rib.r','Manubrium of sternum','Vertebra T4'].forEach((name,i)=>assert.ok(center(name).distanceTo(resting[i])<1e-7));
});
test('sternocostal and costovertebral cartilage endpoints stay on their moving frames',()=>{
  const {scene,registered,category}=fixture(),worldBox=name=>registered.has(name)?new THREE.Box3().setFromObject(registered.get(name)):null,getMeshes=name=>registered.has(name)?[registered.get(name)]:[];
  const originalGeometry=new Map(['r','l'].map(side=>{const name=`Costal cartilage of first rib.${side}`;return [name,registered.get(name).geometry];}));
  const rig=new SpinalArticulation(scene);assert.equal(rig.prepare({registered,worldBox,category,getMeshes}),true);scene.updateMatrixWorld(true);
  const verifyEndpoint=(side,which)=>{
    const name=`Costal cartilage of first rib.${side}`,object=registered.get(name),binding=rig.cartilageBindings.find(entry=>entry.meshes.some(mesh=>mesh.object===object)),mesh=binding.meshes.find(entry=>entry.object===object),outward=side==='r'?-1:1,sternumX=rig.sternumPivot.getWorldPosition(new THREE.Vector3()).x,attribute=object.geometry.getAttribute('position');
    let index=0,score=which==='sternum'?Infinity:-Infinity;for(let i=0;i<mesh.restWorldPositions.length/3;i++){const projection=(mesh.restWorldPositions[i*3]-sternumX)*outward;if(which==='sternum'?projection<score:projection>score){score=projection;index=i;}}
    const basePoint=new THREE.Vector3().fromArray(mesh.restWorldPositions,index*3),frame=which==='sternum'?rig.sternumPivot:binding.rib,restInverse=which==='sternum'?binding.restSternumInverse:binding.restRibInverse,expected=basePoint.clone().applyMatrix4(frame.matrixWorld.clone().multiply(restInverse)),actual=object.localToWorld(new THREE.Vector3(attribute.getX(index),attribute.getY(index),attribute.getZ(index)));
    assert.ok(actual.distanceTo(expected)<1e-6,`${side} ${which} cartilage endpoint remains attached to its frame`);
  };
  for(const side of ['r','l']){verifyEndpoint(side,'sternum');verifyEndpoint(side,'rib');}
  rig.apply('thorax','breath',100);scene.updateMatrixWorld(true);for(const side of ['r','l']){verifyEndpoint(side,'sternum');verifyEndpoint(side,'rib');}
  rig.apply('thorax','breath',50);scene.updateMatrixWorld(true);for(const side of ['r','l']){verifyEndpoint(side,'sternum');verifyEndpoint(side,'rib');}
  rig.clear();for(const side of ['r','l']){const name=`Costal cartilage of first rib.${side}`;assert.equal(registered.get(name).geometry,originalGeometry.get(name));}
});