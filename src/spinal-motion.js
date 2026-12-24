import * as THREE from 'three';
import {BoneSurface} from './bone-surface.js';
import {buildPsoasOriginField} from './psoas-origin-field.js';

const VERTEBRAE=[
  ...Array.from({length:5},(_,i)=>({level:`L${5-i}`,bone:`Vertebra L${5-i}`,joint:i===0?'L5-S1':`L${5-i}-L${6-i}`})),
  ...Array.from({length:12},(_,i)=>({level:`T${12-i}`,bone:`Vertebra T${12-i}`,joint:i===0?'T12-L1':`T${12-i}-T${13-i}`})),
  ...Array.from({length:5},(_,i)=>({level:`C${7-i}`,bone:`Vertebra C${7-i}`,joint:i===0?'C7-T1':`C${7-i}-C${8-i}`})),
  {level:'C2',bone:'Axis (C2)',joint:'C2-C3'},
  {level:'C1',bone:'Atlas (C1)',joint:'C1-C2'}
];

// The atlanto-occipital joint receives the largest single flexion/extension
// share, as emphasized in the course material and the user's review.
const CERVICAL_FLEX_WEIGHTS=[.28,.14,.08,.12,.14,.12,.08,.04];
const CERVICAL_SIDE_WEIGHTS=[.08,.1,.1,.14,.17,.17,.14,.1];
const CERVICAL_ROT_WEIGHTS=[.04,.56,.1,.08,.07,.06,.05,.04];
const THORACIC_FLEX_WEIGHTS=[.04,.04,.05,.05,.06,.07,.08,.08,.09,.11,.14,.19];
const LUMBAR_FLEX_WEIGHTS=[.16,.18,.2,.22,.24];
const THORACIC_ROT_WEIGHTS=[.04,.05,.06,.07,.08,.1,.12,.12,.12,.1,.08,.06];
const LUMBAR_ROT_WEIGHTS=[.1,.14,.2,.25,.35];

function addWeighted(out,levels,total,weights){
  const sum=weights.reduce((a,b)=>a+b,0)||1;
  levels.forEach((level,i)=>out.set(level,(out.get(level)||0)+total*(weights[i]||0)/sum));
}

/**
 * Returns relative intervertebral rotations in degrees for the selected region.
 * Whole-region values follow the supplied teaching material where specified;
 * per-level weights are intentionally reviewable educational estimates.
 */
export function spinalSegmentAngles(region,motion,value){
  const out=new Map();
  const cervical=['C0-C1','C1-C2','C2-C3','C3-C4','C4-C5','C5-C6','C6-C7','C7-T1'];
  const thoracic=Array.from({length:12},(_,i)=>i===11?'T12-L1':`T${i+1}-T${i+2}`);
  const lumbar=['L1-L2','L2-L3','L3-L4','L4-L5','L5-S1'];
  if(region==='segment'){
    // Both visible intervertebral joints participate; T7 is the fixed
    // caudal reference. Split the displayed combined angle in the same
    // proportions as the established trunk segment distribution.
    if(['flex','rot','side'].includes(motion)){
      const [min,max]=spinalRange('segment',motion),local=THREE.MathUtils.clamp(value,min,max);
      const endpoint=spinalRange('trunk',motion)[local<0?0:1],weights=spinalSegmentAngles('trunk',motion,endpoint);
      const a=weights.get('T5-T6')||0,b=weights.get('T6-T7')||0,total=a+b||1;
      out.set('T5-T6',local*a/total);out.set('T6-T7',local*b/total);
    }
  }else if(region==='neck'){
    const weights=motion==='rot'?CERVICAL_ROT_WEIGHTS:motion==='side'?CERVICAL_SIDE_WEIGHTS:CERVICAL_FLEX_WEIGHTS;
    addWeighted(out,cervical,value,weights);
  }else if(region==='thorax'){
    // Thorax focus is reserved for respiration; the spine stays neutral.
  }else if(region==='trunk'){
    if(motion==='flex'){
      const t=value>=0?value*(35/85):value*(20/35),l=value>=0?value*(50/85):value*(15/35);
      addWeighted(out,thoracic,t,THORACIC_FLEX_WEIGHTS);addWeighted(out,lumbar,l,LUMBAR_FLEX_WEIGHTS);
    }else if(motion==='rot'){
      addWeighted(out,thoracic,value*(25/45),THORACIC_ROT_WEIGHTS);addWeighted(out,lumbar,value*(20/45),LUMBAR_ROT_WEIGHTS);
    }else{
      addWeighted(out,thoracic,value*.52,THORACIC_FLEX_WEIGHTS);addWeighted(out,lumbar,value*.48,LUMBAR_FLEX_WEIGHTS);
    }
  }
  return out;
}

const HEAD_PATTERN=/^(Occipital|Frontal|Parietal|Temporal|Sphenoid|Ethmoid|Anterior cells of ethmoid|Middle cells of ethmoid|Posterior cells of ethmoid|Zygomatic|Maxilla|Mandible|Nasal|Palatine|Vomer|Lacrimal|Inferior nasal concha|Sinus of frontal|Sinus of sphenoid|Incus|Malleus|Stapes|(?:Lower|Upper) .*(?:tooth|canine|incisor|premolar|molar)|Lateral process of nasal septal cartilage|Major alar cartilage|Nasal septal cartilage)/i;
const LARYNGEAL_PATTERN=/^(Hyoid bone|Arytenoid cartilage|Corniculate cartilage|Cricoid cartilage|Thyroid cartilage)/i;
const SHOULDER_GIRDLE_PATTERN=/^(Clavicle|Scapula)\./i;
const RIB_CAGE_PATTERN=/^(.*rib|.*sternum)/i;
const PELVIC_STATIC_LIGAMENT_PATTERN=/(sacro-iliac|iliolumbar|sacrospinous|sacrotuberous|pubic ligament|inguinal ligament)/i;
const SPINAL_MUSCLE_PATTERN=/^(Iliocostalis|Longissimus|Spinalis|Semispinalis|Multifidus|Rotatores|Interspinales|Dorsal parts of lateral intertransversarii|Ventral parts of lateral intertransversarii|Rectus abdominis|External abdominal oblique|Internal abdominal oblique|Transversus abdominis|Quadratus lumborum|Psoas major|Serratus anterior|Serratus posterior|External intercostal|Internal intercostal|Innermost intercostal|Transversus thoracis|Diaphragm|Sternocleidomastoid|Latissimus dorsi|.*part of trapezius|Scalenus|Longus capitis|Longus colli|Rectus (?:anterior|lateralis|posterior .*?) capitis|Obliquus .*capitis|Splenius|Rhomboid|Anterior layer of thoracolumbar fascia|Middle layer of thoracolumbar fascia|Posterior layer of thoracolumbar fascia|Iliopsoas fascia|Investing abdominal fascia|Transversalis fascia|Diaphragmatic fascia|Superficial investing cervical fascia|Pectoral fascia|Clavipectoral fascia)/i;
const UPPER_LIMB_PATTERN=/^(?:Humerus|Radius|Ulna|(?:Capitate|Hamate|Lunate|Pisiform|Scaphoid|Trapezium|Trapezoid|Triquetrum) bone)(?:\.[lr])?$|^(?:First|Second|Third|Fourth|Fifth) metacarpal bone\.[lr]$|^(?:Proximal|Middle|Distal) phalanx of .*finger of hand\.[lr]$/i;

export function isSpinalHeadStructure(name){return HEAD_PATTERN.test(name);}
export function isSpinalUpperLimbStructure(name){return UPPER_LIMB_PATTERN.test(name);}

export function spinalStructureVisible(name){return !LARYNGEAL_PATTERN.test(name);}
function tissueByNameHasSpinalMuscle(name){return SPINAL_MUSCLE_PATTERN.test(name);}
function refreshSpinalAnchors(anchors,updated=new Set()){for(const anchor of anchors){if(updated.has(anchor))continue;updated.add(anchor);anchor.object.updateWorldMatrix(true,false);anchor.delta.multiplyMatrices(anchor.object.matrixWorld,anchor.restInverse);anchor.normalDelta.getNormalMatrix(anchor.delta);}}

function educationalMuscleStrain(name,region,motion,value){
  if(!value)return 0;
  const neck=region==='neck',side=name.match(/\.([lr])$/i)?.[1]?.toLowerCase();
  if(motion==='flex'){
    const limit=neck?60:(value<0?35:85),phase=Math.max(-1,Math.min(1,value/limit));
    if(neck&&/sternocleidomastoid/i.test(name))return Math.abs(phase)*.1;
    const extensors=/iliocostalis|longissimus|spinalis|semispinalis|multifidus|rotatores|interspinales|splenius|quadratus lumborum/i.test(name);
    const flexors=neck?/longus capitis|longus colli|scalenus|rectus anterior capitis/i.test(name):/rectus abdominis|external abdominal oblique|internal abdominal oblique|transversus abdominis|psoas major/i.test(name);
    if(extensors)return -phase*.035;
    if(flexors)return phase*.03;
  }
  if(motion==='rot'&&!neck){
    const phase=Math.max(-1,Math.min(1,value/45)),turnRight=phase>0;
    if(/external abdominal oblique/i.test(name))return (side===(turnRight?'l':'r')?1:-1)*Math.abs(phase)*.035;
    if(/internal abdominal oblique/i.test(name))return (side===(turnRight?'r':'l')?1:-1)*Math.abs(phase)*.035;
    if(/multifidus|rotatores/i.test(name)&&side)return (side===(turnRight?'l':'r')?1:-1)*Math.abs(phase)*.028;
    if(/longissimus|iliocostalis|quadratus lumborum/i.test(name)&&side)return (side===(turnRight?'r':'l')?1:-1)*Math.abs(phase)*.02;
  }
  if(motion==='side'&&!neck){
    const phase=Math.max(-1,Math.min(1,value/40)),bendRight=phase>0;
    const lateral=/external abdominal oblique|internal abdominal oblique|quadratus lumborum|iliocostalis|longissimus|multifidus|lateral intertransversarii/i.test(name);
    if(lateral&&side)return (side===(bendRight?'r':'l')?1:-1)*Math.abs(phase)*.03;
  }
  return 0;
}

const jointCenter=(lower,upper,worldBox)=>{
  const a=worldBox(lower),b=worldBox(upper);
  if(a&&b)return a.getCenter(new THREE.Vector3()).lerp(b.getCenter(new THREE.Vector3()),.5);
  if(a)return a.getCenter(new THREE.Vector3());if(b)return b.getCenter(new THREE.Vector3());return null;
};

const RIB_WORDS=['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'];
function ribNumber(name){
  const match=name.match(/\b(\d{1,2}|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)\b/i);
  if(!match)return null;const value=match[1].toLowerCase();if(/^\d+$/.test(value))return +value;
  return RIB_WORDS.indexOf(value)+1;
}

function nearestSurfacePoint(name,target,getMeshes){
  const points=[];
  for(const mesh of getMeshes(name)){mesh.updateWorldMatrix(true,false);const a=mesh.geometry.attributes.position;if(!a)continue;const step=Math.max(1,Math.floor(a.count/2500));for(let i=0;i<a.count;i+=step)points.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld));}
  if(!points.length)return null;
  points.sort((a,b)=>a.distanceToSquared(target)-b.distanceToSquared(target));
  const count=Math.min(points.length,Math.max(8,Math.ceil(points.length*.008)));return points.slice(0,count).reduce((sum,p)=>sum.add(p),new THREE.Vector3()).multiplyScalar(1/count);
}

function sampleWorldPoints(name,getMeshes,limit=900){
  return getMeshes(name).flatMap(mesh=>sampleObjectWorldPoints(mesh,limit));
}

function sampleObjectWorldPoints(root,limit=320){
  const points=[];root.updateWorldMatrix(true,true);root.traverse(mesh=>{if(!mesh.isMesh||!mesh.geometry?.getAttribute('position'))return;const a=mesh.geometry.attributes.position,step=Math.max(1,Math.floor(a.count/limit));for(let i=0;i<a.count;i+=step)points.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld));});return points;
}

function spatialTree(points,depth=0){if(!points.length)return null;const axis=depth%3;points.sort((a,b)=>a.getComponent(axis)-b.getComponent(axis));const middle=points.length>>1;return {point:points[middle],axis,left:spatialTree(points.slice(0,middle),depth+1),right:spatialTree(points.slice(middle+1),depth+1)};}
function nearestTreePoint(node,point,best={point:null,distance:Infinity}){if(!node)return best;const d=node.point.distanceToSquared(point);if(d<best.distance)best={point:node.point,distance:d};const delta=point.getComponent(node.axis)-node.point.getComponent(node.axis),near=delta<0?node.left:node.right,far=delta<0?node.right:node.left;best=nearestTreePoint(near,point,best);if(delta*delta<best.distance)best=nearestTreePoint(far,point,best);return best;}
function nearestSurfacePair(first,secondTree,center=null){
  if(!first.length||!secondTree)return null;
  let nearestFirst=first[0],nearestSecond=null,best=Infinity;
  for(const p of first){
    const candidate=nearestTreePoint(secondTree,p);
    // Keep repeated vertebral attachments distributed along the muscle's
    // length. A pure nearest-surface search can map several adjacent bones to
    // the same small patch and fold the mesh around that artificial hinge.
    const locality=center?p.distanceToSquared(center):0;
    const score=candidate.distance+locality*.12;
    if(score<best){best=score;nearestFirst=p;nearestSecond=candidate.point;}
  }
  return nearestSecond?{muscle:nearestFirst.clone(),bone:nearestSecond.clone()}:null;
}

function closestSurfaceMidpoint(aName,bName,getMeshes){
  const a=sampleWorldPoints(aName,getMeshes),b=sampleWorldPoints(bName,getMeshes);if(!a.length||!b.length)return null;
  const nearest=[];for(const p of a){let best=null,distance=Infinity;for(const q of b){const d=p.distanceToSquared(q);if(d<distance){distance=d;best=q;}}if(best)nearest.push({distance,point:p.clone().add(best).multiplyScalar(.5)});}
  nearest.sort((x,y)=>x.distance-y.distance);const count=Math.min(nearest.length,Math.max(16,Math.ceil(nearest.length*.02)));
  return nearest.slice(0,count).reduce((sum,item)=>sum.add(item.point),new THREE.Vector3()).multiplyScalar(1/count);
}

function ribBoneName(number,side){return `${RIB_WORDS[number-1][0].toUpperCase()+RIB_WORDS[number-1].slice(1)} rib.${side}`;}

export class SpinalArticulation{
  constructor(scene){this.scene=scene;this.pivots=new Map();this.ribPivots=new Map();this.ribSides=new Map();this.cartilageBindings=[];this.tissueBindings=[];this.muscleBindings=[];this.sternumPivot=null;this.root=null;this.attached=[];this.ready=false;this.lastPoseKey=null;}
  clear(){
    for(const group of this.pivots.values())group.quaternion.identity();
    for(const group of this.ribPivots.values())group.quaternion.identity();this.sternumPivot?.quaternion.identity();
    this.scene.updateMatrixWorld(true);
    for(const binding of this.cartilageBindings)for(const mesh of binding.meshes)mesh.object.geometry=mesh.originalGeometry;
    this.cartilageBindings.length=0;
    for(const binding of this.tissueBindings){binding.mesh.geometry=binding.originalGeometry;binding.geometry.dispose();}
    for(const binding of this.muscleBindings){binding.mesh.geometry=binding.originalGeometry;binding.geometry.dispose();}
    this.tissueBindings.length=0;this.muscleBindings.length=0;this.lastPoseKey=null;
    for(const obj of this.attached)if(obj.parent)this.scene.attach(obj);
    this.attached.length=0;this.pivots.clear();this.ribPivots.clear();this.ribSides.clear();this.sternumPivot=null;this.root?.removeFromParent();this.root=null;this.ready=false;
  }
  prepare({registered,worldBox,category,getMeshes}){
    this.clear();
    const available=VERTEBRAE.filter(v=>registered.has(v.bone));
    if(!available.some(v=>v.level==='T1')||!available.some(v=>v.level==='L1'))return false;
    const sacrum=worldBox('Sacrum');const anchor=jointCenter('Vertebra L5','Sacrum',worldBox)||sacrum?.getCenter(new THREE.Vector3());
    if(!anchor)return false;
    this.root=new THREE.Group();this.root.position.copy(anchor);this.scene.add(this.root);
    let parent=this.root;
    for(const vertebra of available){
      let lower=vertebra.level==='C1'?'Occipital bone':vertebra.level==='C2'?'Atlas (C1)':
        vertebra.level==='C3'?'Axis (C2)':
        vertebra.level==='T1'?'Vertebra C7':
        vertebra.level==='L1'?'Vertebra T12':
        vertebra.level==='L5'?'Sacrum':
        vertebra.level[0]==='L'?`Vertebra L${+vertebra.level.slice(1)+1}`:
        vertebra.level[0]==='T'?`Vertebra T${+vertebra.level.slice(1)+1}`:`Vertebra C${+vertebra.level.slice(1)+1}`;
      const pivot=jointCenter(lower,vertebra.bone,worldBox)||worldBox(vertebra.bone)?.getCenter(new THREE.Vector3());
      if(!pivot)continue;
      const group=new THREE.Group();group.position.copy(pivot);this.scene.add(group);this.scene.updateMatrixWorld(true);
      group.attach(registered.get(vertebra.bone));parent.attach(group);this.attached.push(registered.get(vertebra.bone));
      this.pivots.set(vertebra.joint,group);parent=group;
    }
    // Put each rib and its costal cartilage on an individual costovertebral pivot.
    for(const [name,obj] of registered){
      if(category.get(name)!=='bone'||!/rib/i.test(name)||/^Costal cartilage/i.test(name))continue;
      const n=ribNumber(name);if(!n)continue;
      const joint=n===12?'T12-L1':`T${n}-T${n+1}`;
      const vertebra=this.pivots.get(joint),box=worldBox(name);if(!vertebra||!box)continue;
      const target=worldBox(`Vertebra T${n}`)?.getCenter(new THREE.Vector3())||box.getCenter(new THREE.Vector3());
      const head=nearestSurfacePoint(name,target,getMeshes)||box.getCenter(new THREE.Vector3());
      const group=new THREE.Group();group.position.copy(head);this.scene.add(group);this.scene.updateMatrixWorld(true);group.attach(obj);vertebra.attach(group);
      this.ribPivots.set(name,group);this.attached.push(obj);
      const center=box.getCenter(new THREE.Vector3());this.ribSides.set(name,center.x>=head.x?1:-1);
    }
    for(const [name,obj] of registered){
      if(category.get(name)!=='bone'||!/^Costal cartilage .*rib/i.test(name))continue;
      const n=ribNumber(name),side=name.match(/\.([lr])$/i)?.[1]?.toLowerCase();if(!n||!side)continue;
      const rib=this.ribPivots.get(ribBoneName(n,side));if(rib){rib.attach(obj);this.attached.push(obj);}
    }
    const thoracicPivot=this.pivots.get('T2-T3'),sternumAnchor=jointCenter('Manubrium of sternum','Body of sternum',worldBox);
    if(thoracicPivot&&sternumAnchor){this.sternumPivot=new THREE.Group();this.sternumPivot.position.copy(sternumAnchor);this.scene.add(this.sternumPivot);this.scene.updateMatrixWorld(true);thoracicPivot.attach(this.sternumPivot);for(const name of ['Manubrium of sternum','Body of sternum','Xiphoid process']){const obj=registered.get(name);if(obj){this.sternumPivot.attach(obj);this.attached.push(obj);}}}
    if(this.sternumPivot){this.scene.updateMatrixWorld(true);for(const [name,obj] of registered){if(category.get(name)!=='bone'||!/^Costal cartilage .*rib/i.test(name))continue;const n=ribNumber(name),side=name.match(/\.([lr])$/i)?.[1]?.toLowerCase(),rib=n&&side?this.ribPivots.get(ribBoneName(n,side)):null;if(rib){const binding=createCartilageBinding(obj,rib,this.sternumPivot);if(binding)this.cartilageBindings.push(binding);}}}
    const upperThoracic=this.pivots.get('T1-T2');
    if(upperThoracic)for(const [name,obj] of registered){if(SHOULDER_GIRDLE_PATTERN.test(name)||isSpinalUpperLimbStructure(name)){upperThoracic.attach(obj);this.attached.push(obj);}}
    const atlasPivot=this.pivots.get('C1-C2');
    const headCenter=closestSurfaceMidpoint('Occipital bone','Atlas (C1)',getMeshes)||jointCenter('Occipital bone','Atlas (C1)',worldBox);
    if(atlasPivot&&headCenter){
      const headPivot=new THREE.Group();headPivot.position.copy(headCenter);this.scene.add(headPivot);this.scene.updateMatrixWorld(true);
      atlasPivot.attach(headPivot);
      // Face structures can be classified as cartilage/connective tissue by
      // the asset pipeline. They still belong to the skull's rigid head group.
      for(const [name,obj] of registered){if(isSpinalHeadStructure(name)){headPivot.attach(obj);this.attached.push(obj);}}
      this.pivots.set('C0-C1',headPivot);
    }
    // Laryngeal structures are not skull contents: leaving them unparented
    // makes them remain at their original world coordinates while the neck
    // flexes. Couple this educationally to the lower cervical frame. Swallowing
    // and independent hyoid motion are outside this model's scope.
    const larynxFrame=this.pivots.get('C4-C5'),larynxCenter=worldBox('Thyroid cartilage')?.getCenter(new THREE.Vector3())||worldBox('Cricoid cartilage')?.getCenter(new THREE.Vector3())||worldBox('Hyoid bone')?.getCenter(new THREE.Vector3());
    if(larynxFrame&&larynxCenter){const group=new THREE.Group();group.position.copy(larynxCenter);this.scene.add(group);this.scene.updateMatrixWorld(true);larynxFrame.attach(group);for(const [name,obj] of registered)if(LARYNGEAL_PATTERN.test(name)){group.attach(obj);this.attached.push(obj);}}
    this.scene.updateMatrixWorld(true);
    this.prepareTissueBindings(available,registered,category);
    this.prepareMuscleBindings(available,registered,category,getMeshes);
    this.ready=true;return true;
  }
  apply(region,motion,value,breathingEffort='quiet'){
    if(!this.ready)return;
    const poseKey=`${region}|${motion}|${Math.round(value*1000)}|${breathingEffort}`;if(poseKey===this.lastPoseKey)return;this.lastPoseKey=poseKey;
    for(const group of this.pivots.values())group.quaternion.identity();
    for(const group of this.ribPivots.values())group.quaternion.identity();this.sternumPivot?.quaternion.identity();
    const angles=spinalSegmentAngles(region,motion,value);
    const axis=motion==='rot'?new THREE.Vector3(0,1,0):motion==='side'?new THREE.Vector3(0,0,1):new THREE.Vector3(1,0,0);
    for(const [joint,degrees] of angles){const group=this.pivots.get(joint);if(group)group.quaternion.setFromAxisAngle(axis,degrees*Math.PI/180);}
    if(region==='thorax'&&motion==='breath'){
      const normalized=Math.max(0,Math.min(1,value/100));
      const phase=(normalized-.5)*2;
      const excursion=breathingEffort==='forced'?1.6:1;
      for(const [name,group] of this.ribPivots){const n=ribNumber(name);if(!n)continue;const side=this.ribSides.get(name)||1;
        const pump=(n<=6?3.2:n<=10?1.4:.5)*phase*excursion,bucket=(n>=7&&n<=10?4:n>=5?1.4:.6)*phase*excursion;
        const pumpQ=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-pump*Math.PI/180);
        const bucketQ=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),side*bucket*Math.PI/180);group.quaternion.copy(bucketQ).multiply(pumpQ);
      }
      if(this.sternumPivot)this.sternumPivot.quaternion.setFromAxisAngle(new THREE.Vector3(1,0,0),-3.5*phase*excursion*Math.PI/180);
    }
    this.scene.updateMatrixWorld(true);
    if(region!=='segment'){this.updateCartilages();this.updateMuscles(region,motion,value,breathingEffort);}
    this.updateTissues();this.scene.updateMatrixWorld(true);
    // The isolated demonstration shows only bones, discs, and clipped
    // ligaments. Hidden whole-body muscle/fascia deformation is not needed.
  }
  prepareTissueBindings(available,registered,category){
    const levels=available.map(v=>{
      const object=registered.get(v.bone),box=worldBoxFromObject(object);
      return object&&box?{level:v.level,object,center:box.getCenter(new THREE.Vector3()),restInverse:object.matrixWorld.clone().invert()}:null;
    }).filter(Boolean);
    const sacrum=registered.get('Sacrum'),sacrumBox=worldBoxFromObject(sacrum);
    if(sacrum&&sacrumBox)levels.push({level:'S1',object:sacrum,center:sacrumBox.getCenter(new THREE.Vector3()),restInverse:sacrum.matrixWorld.clone().invert()});
    // Cervical ligaments that reach the occiput need the same C0-C1 pivot as
    // the skull. Without this upper anchor, the nuchal ligament is weighted
    // from C1 downward and its cranial attachment is left behind as the head
    // extends or flexes.
    const head=this.pivots.get('C0-C1');
    if(head)levels.push({level:'C0',object:head,center:head.getWorldPosition(new THREE.Vector3()),restInverse:head.matrixWorld.clone().invert()});
    levels.sort((a,b)=>b.center.y-a.center.y);
    if(levels.length<2)return;
    const anchors=levels.map(level=>({...level,delta:new THREE.Matrix4(),normalDelta:new THREE.Matrix3()}));
    for(const [name,root] of registered){if(!['disc','ligament'].includes(category.get(name))||PELVIC_STATIC_LIGAMENT_PATTERN.test(name))continue;root.traverse(mesh=>{
      if(!mesh.isMesh||!mesh.geometry?.getAttribute('position'))return;
      mesh.updateWorldMatrix(true,false);
      const originalGeometry=mesh.geometry,geometry=originalGeometry.clone(),position=geometry.getAttribute('position'),normals=geometry.getAttribute('normal');
      const restWorld=new Float32Array(position.count*3),restNormals=normals?new Float32Array(position.count*3):null,weights=new Uint16Array(position.count),upper=new Uint8Array(position.count);
      const normalMatrix=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
      for(let i=0;i<position.count;i++){
        const point=new THREE.Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);restWorld.set(point.toArray(),i*3);
        if(normals){const n=new THREE.Vector3().fromBufferAttribute(normals,i).applyMatrix3(normalMatrix).normalize();restNormals.set(n.toArray(),i*3);}
        let hi=0;
        while(hi<anchors.length-1&&point.y<anchors[hi+1].center.y)hi++;
        const low=Math.min(hi+1,anchors.length-1),a=anchors[hi],b=anchors[low];
        const span=a.center.y-b.center.y,t=span>1e-8?Math.max(0,Math.min(1,(a.center.y-point.y)/span)):0;
        upper[i]=hi;weights[i]=Math.round(t*65535);
      }
      mesh.geometry=geometry;
      this.tissueBindings.push({mesh,originalGeometry,geometry,anchors,restWorld,restNormals,weights,upper});
    });}
  }
  updateTissues(){
    const updated=new Set();
    for(const binding of this.tissueBindings){if(!binding.mesh.visible)continue;
      const {mesh,geometry,anchors,restWorld,restNormals,weights,upper}=binding,position=geometry.getAttribute('position'),normal=geometry.getAttribute('normal');
      refreshSpinalAnchors(anchors,updated);
      const inverseObject=mesh.matrixWorld.clone().invert(),inverseNormal=new THREE.Matrix3().getNormalMatrix(inverseObject),point=new THREE.Vector3(),aPoint=new THREE.Vector3(),bPoint=new THREE.Vector3();
      for(let i=0;i<position.count;i++){
        const lo=upper[i],hi=Math.min(lo+1,anchors.length-1),t=weights[i]/65535;
        point.fromArray(restWorld,i*3);aPoint.copy(point).applyMatrix4(anchors[lo].delta);bPoint.copy(point).applyMatrix4(anchors[hi].delta);aPoint.lerp(bPoint,t).applyMatrix4(inverseObject);position.setXYZ(i,aPoint.x,aPoint.y,aPoint.z);
        if(normal&&restNormals){const na=new THREE.Vector3().fromArray(restNormals,i*3).applyMatrix3(anchors[lo].normalDelta),nb=new THREE.Vector3().fromArray(restNormals,i*3).applyMatrix3(anchors[hi].normalDelta);na.lerp(nb,t).normalize().applyMatrix3(inverseNormal).normalize();normal.setXYZ(i,na.x,na.y,na.z);}
      }
      position.needsUpdate=true;if(normal)normal.needsUpdate=true;geometry.computeBoundingSphere();
    }
  }
  prepareMuscleBindings(available,registered,category,getMeshes){
    const boneSurfaceCache=new Map(),psoasBoneSurfaces=new Map();
    const vertebral=[];
    for(const v of available){const object=registered.get(v.bone),box=worldBoxFromObject(object);if(!object||!box)continue;vertebral.push({level:v.level,object,center:box.getCenter(new THREE.Vector3()),restInverse:object.matrixWorld.clone().invert(),delta:new THREE.Matrix4(),normalDelta:new THREE.Matrix3()});}
    const sacrum=registered.get('Sacrum'),sacrumBox=worldBoxFromObject(sacrum);
    if(sacrum&&sacrumBox)vertebral.push({level:'S1',object:sacrum,center:sacrumBox.getCenter(new THREE.Vector3()),restInverse:sacrum.matrixWorld.clone().invert(),delta:new THREE.Matrix4(),normalDelta:new THREE.Matrix3()});
    const head=this.pivots.get('C0-C1'),occiput=registered.get('Occipital bone');if(head)vertebral.push({level:'C0',object:head,surfaceObject:occiput,center:head.getWorldPosition(new THREE.Vector3()),restInverse:head.matrixWorld.clone().invert(),delta:new THREE.Matrix4(),normalDelta:new THREE.Matrix3()});
    const pelvicAnchors=[];for(const side of ['l','r'])for(const boneName of [`Hip bone.${side}`,`Femur.${side}`]){const object=registered.get(boneName),box=worldBoxFromObject(object);if(object&&box){const center=box.getCenter(new THREE.Vector3());if(boneName.startsWith('Femur')){const size=box.getSize(new THREE.Vector3());center.y=box.max.y-size.y*.12;center.x+=side==='r'?size.x*.22:-size.x*.22;}pelvicAnchors.push({level:boneName.startsWith('Hip')?'Pelvis':'Femur',side,object,surfaceObject:object,center,restInverse:object.matrixWorld.clone().invert(),delta:new THREE.Matrix4(),normalDelta:new THREE.Matrix3()});}}
    const ribAnchors=[];
    for(const [name,object] of this.ribPivots){const n=ribNumber(name),side=name.match(/\.([lr])$/i)?.[1]?.toLowerCase();if(!n||!side)continue;const center=object.getWorldPosition(new THREE.Vector3());ribAnchors.push({level:`R${n}`,side,object,surfaceObject:registered.get(name),center,restInverse:object.matrixWorld.clone().invert(),delta:new THREE.Matrix4(),normalDelta:new THREE.Matrix3()});}
    const sternumAnchors=[];
    if(this.sternumPivot){const center=this.sternumPivot.getWorldPosition(new THREE.Vector3());sternumAnchors.push({level:'Sternum',object:this.sternumPivot,surfaceObject:this.sternumPivot,center,restInverse:this.sternumPivot.matrixWorld.clone().invert(),delta:new THREE.Matrix4(),normalDelta:new THREE.Matrix3()});}
    const upperAnchors=[];
    for(const side of ['l','r'])for(const boneName of [`Clavicle.${side}`,`Scapula.${side}`,`Humerus.${side}`]){const object=registered.get(boneName),box=worldBoxFromObject(object);if(object&&box)upperAnchors.push({level:boneName,side,object,surfaceObject:object,center:box.getCenter(new THREE.Vector3()),restInverse:object.matrixWorld.clone().invert(),delta:new THREE.Matrix4(),normalDelta:new THREE.Matrix3()});}
    for(const [name,root] of registered){if(!['muscle','fascia','aponeurosis'].includes(category.get(name))||!tissueByNameHasSpinalMuscle(name))continue;
       const side=name.match(/\.([lr])$/i)?.[1]?.toLowerCase();let anchors=vertebral;
       // Generic region limits are defaults only. Dedicated attachment maps
       // below replace these limits and retain every listed rib/vertebral site.
       if(/lumborum|lateral intertransversarii/i.test(name))anchors=vertebral.filter(a=>a.level==='S1'||/^L[1-5]$/.test(a.level)||a.level==='T12');
       else if(/rotatores/i.test(name)){
         const posteriorPelvis=pelvicAnchors.filter(a=>a.side===side&&a.level==='Pelvis').map(anchor=>{
           const box=worldBoxFromObject(anchor.object);if(!box)return anchor;
           const size=box.getSize(new THREE.Vector3()),center=anchor.center.clone();
           center.z=box.min.z+size.z*.08;
           center.x+=side==='r'?-size.x*.22:size.x*.22;
           return {...anchor,center};
         });
         anchors=[...vertebral.filter(a=>a.level==='C7'||/^T\d+$/.test(a.level)||/^L[1-5]$/.test(a.level)),...posteriorPelvis];
       }
       else if(/thoracis/i.test(name))anchors=vertebral.filter(a=>/^T\d+$/.test(a.level)||a.level==='C7'||a.level==='L1');
       else if(/colli/i.test(name))anchors=vertebral.filter(a=>/^C\d+$/.test(a.level)||a.level==='T1');
       else if(/capitis/i.test(name))anchors=vertebral.filter(a=>/^C\d+$/.test(a.level)||a.level==='C0');
      if(/rectus abdominis/i.test(name))anchors=[...ribAnchors.filter(a=>a.side===side&&/^R([5-7])$/.test(a.level)),...sternumAnchors,...pelvicAnchors.filter(a=>a.side===side&&a.level==='Pelvis')];
      else if(/external abdominal oblique muscle/i.test(name))anchors=[...ribAnchors.filter(a=>a.side===side&&/^R([5-9]|1[0-2])$/.test(a.level)),...pelvicAnchors.filter(a=>a.side===side&&a.level==='Pelvis')];
      else if(/internal abdominal oblique muscle/i.test(name))anchors=[...ribAnchors.filter(a=>a.side===side&&/^R(10|11|12)$/.test(a.level)),...pelvicAnchors.filter(a=>a.side===side&&a.level==='Pelvis')];
      else if(/transversus abdominis/i.test(name))anchors=[...ribAnchors.filter(a=>a.side===side&&/^R([7-9]|1[0-2])$/.test(a.level)),...pelvicAnchors.filter(a=>a.side===side&&a.level==='Pelvis')];
      else if(/investing abdominal fascia|transversalis fascia/i.test(name))anchors=[...vertebral.filter(a=>/^T([5-9]|1[0-2])$/.test(a.level)||/^L[1-5]$/.test(a.level)||a.level==='S1'),...ribAnchors.filter(a=>(!side||a.side===side)&&a.level!=='R1'&&a.level!=='R2'&&a.level!=='R3'&&a.level!=='R4'),...pelvicAnchors.filter(a=>(!side||a.side===side)&&a.level==='Pelvis')];
      else if(/superficial investing cervical fascia/i.test(name))anchors=[...vertebral.filter(a=>/^C\d+$/.test(a.level)||a.level==='C0'||a.level==='T1'),...upperAnchors.filter(a=>a.side===side&&(a.level===`Clavicle.${side}`||a.level===`Scapula.${side}`))];
      else if(/clavipectoral fascia/i.test(name))anchors=[...sternumAnchors,...upperAnchors.filter(a=>a.side===side&&(a.level===`Clavicle.${side}`||a.level===`Scapula.${side}`))];
      else if(/pectoral fascia/i.test(name))anchors=[...vertebral.filter(a=>/^T[1-7]$/.test(a.level)),...ribAnchors.filter(a=>a.side===side&&/^R[1-7]$/.test(a.level)),...sternumAnchors,...upperAnchors.filter(a=>a.side===side&&(a.level===`Clavicle.${side}`||a.level===`Scapula.${side}`))];
      else if(/scalenus/i.test(name))anchors=[...vertebral.filter(a=>/^C[2-7]$/.test(a.level)||a.level==='T1'),...ribAnchors.filter(a=>a.side===side&&/^R[12]$/.test(a.level))];
      else if(/rhomboid/i.test(name))anchors=[...vertebral.filter(a=>a.level==='C7'||/^T[1-5]$/.test(a.level)),...upperAnchors.filter(a=>a.side===side&&a.level===`Scapula.${side}`)];
      else if(/thoracolumbar fascia|iliopsoas fascia/i.test(name))anchors=[...vertebral.filter(a=>/^T([7-9]|1[0-2])$/.test(a.level)||/^L[1-5]$/.test(a.level)||a.level==='S1'),...pelvicAnchors.filter(a=>a.side===side&&a.level==='Pelvis'),...ribAnchors.filter(a=>a.side===side&&a.level==='R12')];
      else if(/quadratus lumborum/i.test(name))anchors=[...vertebral.filter(a=>a.level==='S1'||a.level==='T12'||/^L[1-5]$/.test(a.level)),...ribAnchors.filter(a=>a.side===side&&a.level==='R12'),...pelvicAnchors.filter(a=>a.side===side&&a.level==='Pelvis')];
       else if(/psoas major/i.test(name)){
         // Match psoas origins to the actual nearest vertebral surface. Do
         // not infer anterior/posterior from a world-axis bounding box.
         anchors=[...vertebral.filter(a=>a.level==='T12'||/^L[1-5]$/.test(a.level)),...pelvicAnchors.filter(a=>a.side===side&&a.level==='Femur')];
       }
      else if(/external intercostal|internal intercostal|innermost intercostal/i.test(name))anchors=ribAnchors.filter(a=>a.side===side);
      else if(/transversus thoracis/i.test(name))anchors=[...ribAnchors.filter(a=>a.side===side&&/^R[2-6]$/.test(a.level)),...sternumAnchors];
      else if(/serratus anterior/i.test(name))anchors=[...ribAnchors.filter(a=>a.side===side&&/^R([1-8])$/.test(a.level)),...upperAnchors.filter(a=>a.side===side&&a.level===`Scapula.${side}`)];
       else if(/serratus posterior superior/i.test(name))anchors=[...vertebral.filter(a=>a.level==='C7'||/^T[1-4]$/.test(a.level)),...ribAnchors.filter(a=>a.side===side&&/^R[2-5]$/.test(a.level))];
      else if(/serratus posterior inferior/i.test(name))anchors=[...vertebral.filter(a=>a.level==='L1'||a.level==='L2'||/^T(11|12)$/.test(a.level)),...ribAnchors.filter(a=>a.side===side&&/^R(9|10|11|12)$/.test(a.level))];
      else if(/sternocleidomastoid/i.test(name))anchors=[...vertebral.filter(a=>a.level==='C0'),...sternumAnchors,...upperAnchors.filter(a=>a.side===side&&a.level===`Clavicle.${side}`)];
      else if(/rectus .*capitis|obliquus .*capitis/i.test(name))anchors=vertebral.filter(a=>a.level==='C0'||a.level==='C1'||a.level==='C2');
      else if(/longus capitis/i.test(name))anchors=vertebral.filter(a=>a.level==='C0'||/^C[3-6]$/.test(a.level));
      else if(/spinalis capitis/i.test(name))anchors=vertebral.filter(a=>a.level==='C0'||a.level==='C7'||a.level==='T1');
      else if(/splenius capitis/i.test(name))anchors=vertebral.filter(a=>a.level==='C0'||a.level==='C7'||/^T[1-3]$/.test(a.level));
      else if(/longissimus capitis/i.test(name))anchors=vertebral.filter(a=>a.level==='C0'||/^C[4-7]$/.test(a.level)||/^T[1-5]$/.test(a.level));
      else if(/semispinalis capitis/i.test(name))anchors=vertebral.filter(a=>a.level==='C0'||/^C[4-7]$/.test(a.level)||/^T[1-6]$/.test(a.level));
      else if(/^Diaphragm|^Diaphragmatic fascia/i.test(name))anchors=[...vertebral.filter(a=>a.level==='T12'||/^L[1-3]$/.test(a.level)),...ribAnchors.filter(a=>/^R(7|8|9|10|11|12)$/.test(a.level)),...sternumAnchors];
      else if(/latissimus dorsi/i.test(name))anchors=[...vertebral.filter(a=>/^T([7-9]|1[0-2])$/.test(a.level)||/^L[1-5]$/.test(a.level)||a.level==='S1'),...ribAnchors.filter(a=>a.side===side&&/^R(9|10|11|12)$/.test(a.level)),...pelvicAnchors.filter(a=>a.side===side&&a.level==='Pelvis'),...upperAnchors.filter(a=>a.side===side&&a.level===`Humerus.${side}`)];
      else if(/trapezius/i.test(name))anchors=[...vertebral.filter(a=>a.level==='C0'||/^C[1-7]$/.test(a.level)||/^T(1[0-2]|[1-9])$/.test(a.level)),...upperAnchors.filter(a=>a.side===side&&(a.level===`Scapula.${side}`||a.level===`Clavicle.${side}`))];
       else if(/iliocostalis colli/i.test(name))anchors=[...vertebral.filter(a=>/^C[4-6]$/.test(a.level)),...ribAnchors.filter(a=>a.side===side&&/^R[3-6]$/.test(a.level))];
       else if(/iliocostalis thoracis/i.test(name))anchors=ribAnchors.filter(a=>a.side===side&&/^R(?:[1-9]|1[0-2])$/.test(a.level));
       else if(/iliocostalis lumborum/i.test(name))anchors=[...vertebral.filter(a=>a.level==='S1'||/^L[1-5]$/.test(a.level)||a.level==='T12'),...pelvicAnchors.filter(a=>a.side===side&&a.level==='Pelvis'),...ribAnchors.filter(a=>a.side===side&&/^R([7-9]|1[0-2])$/.test(a.level))];
       else if(/longissimus colli/i.test(name))anchors=vertebral.filter(a=>/^C[2-6]$/.test(a.level)||/^T[1-5]$/.test(a.level));
       else if(/longissimus thoracis/i.test(name))anchors=[...vertebral.filter(a=>a.level==='S1'||/^L[1-5]$/.test(a.level)||/^T\d+$/.test(a.level)),...pelvicAnchors.filter(a=>a.side===side&&a.level==='Pelvis'),...ribAnchors.filter(a=>a.side===side&&/^R([2-9]|1[0-2])$/.test(a.level))];
       else if(/semispinalis colli/i.test(name))anchors=vertebral.filter(a=>/^C[2-5]$/.test(a.level)||/^T[1-6]$/.test(a.level));
       else if(/semispinalis thoracis/i.test(name))anchors=vertebral.filter(a=>a.level==='C6'||a.level==='C7'||/^T\d+$/.test(a.level));
       else if(/splenius colli/i.test(name))anchors=vertebral.filter(a=>/^C[1-3]$/.test(a.level)||/^T[3-6]$/.test(a.level));
      else if(/multifidus lumborum/i.test(name))anchors=[...vertebral.filter(a=>a.level==='S1'||/^L[1-5]$/.test(a.level)),...pelvicAnchors.filter(a=>a.side===side&&a.level==='Pelvis')];
      anchors=[...new Set(anchors)];if(anchors.length<2)continue;
       const attachmentSampleLimit=/psoas major/i.test(name)?6000:500;
       const boneSamples=new Map();for(const anchor of anchors){const mastoidInsertion=/sternocleidomastoid|splenius capitis|longissimus capitis/i.test(name)&&anchor.level==='C0',surface=mastoidInsertion?(registered.get('Temporal bone')||anchor.surfaceObject||anchor.object):(anchor.surfaceObject||anchor.object),cached=boneSurfaceCache.get(surface);if(!cached||cached.limit<attachmentSampleLimit){const samples=sampleObjectWorldPoints(surface,attachmentSampleLimit);boneSurfaceCache.set(surface,{samples,tree:spatialTree([...samples]),limit:attachmentSampleLimit});}boneSamples.set(anchor.object,boneSurfaceCache.get(surface));}
       const muscleMeshes=[];root.traverse(mesh=>{if(!mesh.isMesh||!mesh.geometry?.getAttribute('position'))return;mesh.updateWorldMatrix(true,false);const samples=sampleObjectWorldPoints(mesh,attachmentSampleLimit);if(samples.length)muscleMeshes.push({mesh,samples});});
      const groupSamples=muscleMeshes.flatMap(item=>item.samples);if(!groupSamples.length)continue;
      const groupExtent=new THREE.Box3().setFromPoints(groupSamples).getSize(new THREE.Vector3()).length();
      const groupPairs=anchors.map(anchor=>nearestSurfacePair(groupSamples,boneSamples.get(anchor.object)?.tree,anchor.center)||{muscle:anchor.center.clone(),bone:anchor.center.clone()});
      const groupGapLimit=/psoas major|rotatores/i.test(name)?Math.max(groupExtent*.18,.045):THREE.MathUtils.clamp(groupExtent*.12,.018,.04);
      let groupAnchorIndices=groupPairs.map((pair,i)=>({i,gap:pair.muscle.distanceTo(pair.bone)})).filter(item=>item.gap<=groupGapLimit).map(item=>item.i);
      if(groupAnchorIndices.length<2){const nearest=groupPairs.map((pair,i)=>({i,gap:pair.muscle.distanceTo(pair.bone)})).sort((a,b)=>a.gap-b.gap);groupAnchorIndices=nearest.filter(item=>item.gap<=Math.max(groupExtent*.22,.045)).slice(0,2).map(item=>item.i);}
      // Connected fragments of a named muscle share the same attachment
      // field, but a separate anatomical head must not inherit another head's
      // insertion. Filter pairings by whether this mesh actually reaches the
      // source attachment region; use the shared field only as a continuity
      // fallback when a fragment has fewer than two local anchors.
      for(const {mesh,samples} of muscleMeshes){
        let allPairs=groupPairs;
        let meshAnchorIndices=groupAnchorIndices;
        if(/sternocleidomastoid/i.test(name)){
          // The sternal and clavicular heads are separate source components.
          // Recompute their closest surface attachments independently so one
          // head cannot inherit the other head's caudal insertion.
          allPairs=anchors.map((anchor,i)=>nearestSurfacePair(samples,boneSamples.get(anchor.object)?.tree,anchor.center)||groupPairs[i]);
          meshAnchorIndices=allPairs.map((pair,i)=>({i,gap:pair.muscle.distanceTo(pair.bone)})).filter(item=>item.gap<=.018).map(item=>item.i);
          if(meshAnchorIndices.length<2){allPairs=groupPairs;meshAnchorIndices=groupAnchorIndices;}
        }
        const extent=groupExtent;
        const localSupport=Math.max(extent*.035,.008);
        if(!/sternocleidomastoid/i.test(name)){
          // Resolve each disconnected mesh against its own surface. Reusing
          // the group-level endpoint can assign the pelvic origin to another
          // fragment, leaving the actual attachment mesh with no pelvic frame.
          if(/psoas major/i.test(name)){
            // Psoas has a series of separate vertebral origins. A global
            // nearest-pair search can map adjacent vertebrae to the same
            // source patch, so measure each origin only against the part of
            // the muscle at that vertebral level.
            const lumbar=anchors.map((anchor,index)=>({anchor,index})).filter(x=>/^(?:T12|L[1-5])$/.test(x.anchor.level)).sort((a,b)=>b.anchor.center.y-a.anchor.center.y);
            const muscleBounds=new THREE.Box3().setFromPoints(samples);
            const spacings=lumbar.slice(1).map((x,i)=>Math.abs(lumbar[i].anchor.center.y-x.anchor.center.y)).filter(x=>x>1e-5).sort((a,b)=>a-b);
            const halfBand=(spacings.length?spacings[Math.floor(spacings.length/2)]:.03)*.58;
            allPairs=anchors.map((anchor,i)=>{
              if(/^(?:T12|L[1-5])$/.test(anchor.level)){
                const row=lumbar.findIndex(x=>x.index===i),previous=row>0?lumbar[row-1].anchor.center.y:anchor.center.y+halfBand*2,next=row>=0&&row<lumbar.length-1?lumbar[row+1].anchor.center.y:anchor.center.y-halfBand*2;
                const upper=row===0?anchor.center.y+halfBand:(previous+anchor.center.y)*.5;
                const lower=row===lumbar.length-1?anchor.center.y-halfBand:(anchor.center.y+next)*.5;
                const levelSamples=samples.filter(p=>p.y<=upper+.006&&p.y>=lower-.006);
                return nearestSurfacePair(levelSamples,boneSamples.get(anchor.object)?.tree,anchor.center)||groupPairs[i];
              }
              return nearestSurfacePair(samples,boneSamples.get(anchor.object)?.tree,anchor.center)||groupPairs[i];
            });
            meshAnchorIndices=allPairs.map((pair,i)=>({i,gap:pair.muscle.distanceTo(pair.bone)})).filter(item=>item.gap<=groupGapLimit).map(item=>item.i);
            const margin=Math.max(extent*.08,.025);
            meshAnchorIndices=meshAnchorIndices.filter(i=>{
              const anchor=anchors[i];
              if(/^(?:T12|L[1-5])$/.test(anchor.level))return anchor.center.y>=muscleBounds.min.y-margin&&anchor.center.y<=muscleBounds.max.y+margin;
              return anchor.level==='Femur';
            });
          }else{
            allPairs=anchors.map((anchor,i)=>nearestSurfacePair(samples,boneSamples.get(anchor.object)?.tree,anchor.center)||groupPairs[i]);
            meshAnchorIndices=allPairs.map((pair,i)=>({i,gap:pair.muscle.distanceTo(pair.bone)})).filter(item=>item.gap<=groupGapLimit).map(item=>item.i);
          }
          meshAnchorIndices=meshAnchorIndices.filter(i=>{
            const target=allPairs[i].muscle;let nearest=Infinity;
            for(const p of samples)nearest=Math.min(nearest,p.distanceTo(target));
            return nearest<=Math.max(localSupport,.018);
          });
        }
        if(/psoas major/i.test(name)&&meshAnchorIndices.length===0){
          // The source GLB splits the psoas into a lumbar belly and a separate
          // distal fragment. That fragment sits below L5 and belongs to the
          // femoral insertion. The generic proximity gate can reject this
          // short fragment even though it is the same psoas insertion, leaving
          // the entire mesh unbound and frozen while the femur moves.
          const femurIndex=anchors.findIndex(anchor=>anchor.level==='Femur'),caudalLumbar=anchors.filter(anchor=>/^(?:T12|L[1-5])$/.test(anchor.level)).reduce((lowest,current)=>!lowest||current.center.y<lowest.center.y?current:lowest,null),fragmentBounds=new THREE.Box3().setFromPoints(samples);
          if(femurIndex>=0&&caudalLumbar&&fragmentBounds.max.y<caudalLumbar.center.y-.035){
            const femurPair=nearestSurfacePair(samples,boneSamples.get(anchors[femurIndex].object)?.tree,anchors[femurIndex].center),femurGap=femurPair?.muscle.distanceTo(femurPair.bone)??Infinity;
            if(femurPair&&femurGap<=Math.max(groupGapLimit,.09)){allPairs[femurIndex]=femurPair;meshAnchorIndices=[femurIndex];}
          }
        }
        if(!/sternocleidomastoid/i.test(name)&&meshAnchorIndices.length===0){
          // A GLB muscle can be split into several disconnected meshes. If a
          // small cranial fragment reaches only C0, falling back to every
          // anchor in the full muscle group can pull that fragment toward
          // distant C7/T1 and visibly detach it from the occiput. Keep a single
          // real local attachment when present; otherwise only accept the
          // nearest anchor when this fragment is itself close to that site.
          const nearest=allPairs.map((pair,i)=>({i,distance:pair.muscle.distanceTo(pair.bone)})).sort((a,b)=>a.distance-b.distance)[0];
          if(nearest&&nearest.distance<=Math.max(groupGapLimit,.045))meshAnchorIndices=[nearest.i];
        }
        if(!meshAnchorIndices.length)continue;
        const meshAnchors=meshAnchorIndices.map(i=>anchors[i]),attachmentPairs=meshAnchorIndices.map(i=>allPairs[i]),attachmentPoints=attachmentPairs.map(pair=>pair.muscle.clone()),boneAttachmentPoints=attachmentPairs.map(pair=>pair.bone.clone());
        const originalGeometry=mesh.geometry,geometry=originalGeometry.clone(),position=geometry.getAttribute('position');let normals=geometry.getAttribute('normal'),restNormals=normals?new Float32Array(position.count*3):null;const restWorld=new Float32Array(position.count*3),influences=Math.min(6,meshAnchors.length),indices=new Uint8Array(position.count*influences),weights=new Float32Array(position.count*influences),normalMatrix=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld),candidateIndices=new Int16Array(influences),candidateScores=new Float32Array(influences),point=new THREE.Vector3(),pelvicContactIndices=new Int16Array(position.count),pelvicContactWeights=new Float32Array(position.count),pelvicContactTargets=new Float32Array(position.count*3);pelvicContactIndices.fill(-1);let psoasEndpoints=null,psoasPinnedTargets=null;
        const attachmentSigma=Math.max(extent*.035,.008);
         const anchorSpacing=meshAnchors.map((anchor,i)=>{let nearest=Infinity;for(let j=0;j<meshAnchors.length;j++)if(i!==j)nearest=Math.min(nearest,anchor.center.distanceTo(meshAnchors[j].center));return nearest;}).filter(Number.isFinite).sort((a,b)=>a-b);
         const medianSpacing=anchorSpacing.length?anchorSpacing[Math.floor(anchorSpacing.length/2)]:extent*.18;
         const fieldSigma=Math.max(extent*.025,Math.min(medianSpacing*1.35,extent*.18),.004);
        let psoasPinnedStations=null,psoasOriginField=null;
        for(let i=0;i<position.count;i++){
          const point=new THREE.Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
          restWorld.set(point.toArray(),i*3);
          if(normals){const n=new THREE.Vector3().fromBufferAttribute(normals,i).applyMatrix3(normalMatrix).normalize();restNormals.set(n.toArray(),i*3);}
        }
        {
          const psoas=/psoas major/i.test(name);
        const attachmentSurfaceAnchors=meshAnchors.map((anchor,index)=>({anchor,index})).filter(x=>psoas?(/^(?:T12|L[1-5]|Femur)$/.test(x.anchor.level)):/rotatores/i.test(name)?x.anchor.level==='Pelvis':x.anchor.level==='Pelvis'||x.anchor.level==='S1');
          if(psoas){
            // Fix only the local vertebral origin patches and femoral
            // insertion. The muscle belly between those patches stays at rest.
            const lumbar=attachmentSurfaceAnchors.filter(({anchor})=>/^(?:T12|L[1-5])$/.test(anchor.level)),femur=attachmentSurfaceAnchors.find(({anchor})=>anchor.level==='Femur');
            if(lumbar.length){
              // Use the actual cranial vertebral contact as the proximal axis
              // origin. A mesh's highest vertex can be an unrelated bulge and
              // shifts the lumbar station bands away from their bone levels.
              const cranialLumbar=lumbar.reduce((cranial,current)=>current.anchor.center.y>cranial.anchor.center.y?current:cranial,lumbar[0]);
              const originRest=attachmentPoints[cranialLumbar.index].clone();
              // The source can split the lumbar origin and femoral insertion
              // into different meshes. The origin must still be pinned when
              // this mesh has lumbar anchors but no femoral anchor. Use L5 as
              // the caudal axis reference for that origin-only fragment.
              const caudalLumbar=lumbar.reduce((caudal,current)=>current.anchor.center.y<caudal.anchor.center.y?current:caudal,lumbar[0]);
              const insertionRest=(femur?attachmentPoints[femur.index]:attachmentPoints[caudalLumbar.index]).clone(),axis=new THREE.Vector3().subVectors(insertionRest,originRest),lengthSq=Math.max(axis.lengthSq(),1e-10);
              // `index` above addresses the complete spinal anchor array,
              // while this binding stores only `meshAnchors`. Resolve the
              // station back to the binding-local index before storing it;
              // otherwise every psoas station can drive from the wrong bone.
              const stations=[...lumbar,...(femur?[{...femur}]:[])].map(({anchor})=>{
                const index=meshAnchors.indexOf(anchor);if(index<0)return null;
                return {index,level:anchor.level,rest:attachmentPoints[index].clone(),boneRest:boneAttachmentPoints[index].clone()};
              }).filter(Boolean);
              for(const station of stations)station.t=THREE.MathUtils.clamp(station.rest.clone().sub(originRest).dot(axis)/lengthSq,0,1);
              stations.sort((a,b)=>a.t-b.t);
              psoasEndpoints={stations,originRest,insertionRest,axis,lengthSq};
              // Find the original contact patches against the triangles of
              // the binding-local bone, not a single sampled point or a
              // station index in a different anchor array.
              psoasPinnedStations=new Int16Array(position.count);psoasPinnedStations.fill(-1);psoasPinnedTargets=new Float32Array(restWorld);
              const rows=stations.map((station,k)=>{
                const anchor=meshAnchors[station.index],object=anchor.surfaceObject||anchor.object;
                if(!psoasBoneSurfaces.has(object)){
                  const meshes=[];object.traverse(o=>{if(o.isMesh&&o.geometry?.getAttribute('position'))meshes.push(o);});
                  if(meshes.length)psoasBoneSurfaces.set(object,new BoneSurface(object,meshes));
                }
                return {station,k,anchor,surface:psoasBoneSurfaces.get(object)};
              }).filter(row=>row.surface);
              const candidates=rows.map(()=>[]),seam=new Map();
              for(let i=0;i<position.count;i++){
                point.fromArray(restWorld,i*3);let best=-1,distance=Infinity;
                for(let j=0;j<rows.length;j++){
                  const row=rows[j];
                  if(row.station.level==='Femur'&&point.distanceTo(row.station.rest)>Math.max(.024,extent*.06))continue;
                  const d=row.surface.nearest(point).distance;
                  if(d<distance){distance=d;best=j;}
                }
                if(best>=0)candidates[best].push({i,distance});
              }
              for(let j=0;j<rows.length;j++){
                const r=rows[j],sample=candidates[j];if(!sample.length)continue;
                const min=Math.min(...sample.map(x=>x.distance));
                // Preserve real source cortex contacts; the larger fixture
                // meshes require a proportional tolerance, but in the native
                // metre-scale human model this is limited to 3.5 mm.
                const tolerance=Math.max(.0035,extent*.002);
                const threshold=Math.max(tolerance,min+Math.min(.0035,extent*.002));
                for(const {i,distance} of sample)if(distance<=threshold){
                  psoasPinnedStations[i]=r.k;
                }
              }
              // Weld duplicate seam vertices before the deformation field.
              for(let i=0;i<position.count;i++)if(psoasPinnedStations[i]>=0){
                const key=Array.from(restWorld.subarray(i*3,i*3+3),v=>Math.round(v*1e6)).join(',');
                seam.set(key,psoasPinnedStations[i]);
              }
              for(let i=0;i<position.count;i++){
                const key=Array.from(restWorld.subarray(i*3,i*3+3),v=>Math.round(v*1e6)).join(',');
                if(seam.has(key))psoasPinnedStations[i]=seam.get(key);
              }
              psoasOriginField=buildPsoasOriginField(restWorld,geometry.index,psoasPinnedStations,stations,meshAnchors);
            }else if(femur){const index=meshAnchors.indexOf(femur.anchor);psoasEndpoints={originIndices:[],originBonePoints:[],insertionIndex:index,insertionRest:attachmentPoints[index].clone(),insertionBoneRest:boneAttachmentPoints[index].clone()};}
          }else if(attachmentSurfaceAnchors.length){
            const contactSources=attachmentSurfaceAnchors.map(({anchor,index})=>({index,anchor,tree:boneSamples.get(anchor.object)?.tree,minDistance:Infinity})).filter(x=>x.tree);
            for(const source of contactSources)for(let i=0;i<position.count;i++){
              point.fromArray(restWorld,i*3);const nearest=nearestTreePoint(source.tree,point);
              if(nearest.point)source.minDistance=Math.min(source.minDistance,Math.sqrt(nearest.distance));
            }
            for(let i=0;i<position.count;i++){
              point.fromArray(restWorld,i*3);let bestWeight=0,bestDistance=Infinity,bestIndex=-1;
              for(const source of contactSources){
                if(!Number.isFinite(source.minDistance))continue;
                const nearest=nearestTreePoint(source.tree,point);if(!nearest.point)continue;const distance=Math.sqrt(nearest.distance);
                const localFullBand=source.minDistance+(/rotatores/i.test(name)?.008:.004),localFadeBand=source.minDistance+(/rotatores/i.test(name)?.024:.016);
                const t=THREE.MathUtils.clamp((distance-localFullBand)/(localFadeBand-localFullBand),0,1),weight=distance<=localFullBand?1:1-t*t*(3-2*t);
                if(weight>bestWeight+1e-4||(Math.abs(weight-bestWeight)<=1e-4&&distance<bestDistance)){bestWeight=weight;bestDistance=distance;bestIndex=source.index;}
              }
              if(bestIndex>=0&&bestWeight>1e-5){pelvicContactIndices[i]=bestIndex;pelvicContactWeights[i]=bestWeight;pelvicContactTargets.set(point.toArray(),i*3);}
              else pelvicContactTargets.set(point.toArray(),i*3);
            }
          }
        }
        const attachmentVertices=new Int32Array(attachmentPoints.length),usedVertices=new Set();
        for(let a=0;a<attachmentPoints.length;a++){
          let closest=-1,best=Infinity;
          const target=attachmentPoints[a];
          for(let i=0;i<position.count;i++){
            if(usedVertices.has(i))continue;const dx=restWorld[i*3]-target.x,dy=restWorld[i*3+1]-target.y,dz=restWorld[i*3+2]-target.z,d=dx*dx+dy*dy+dz*dz;
            if(d<best){best=d;closest=i;}
          }
          if(closest<0)continue;
          usedVertices.add(closest);attachmentVertices[a]=closest;
        }
        // Attachment vertices are sampled after the smooth pelvic gap
        // correction, so their rest pose and transform weights agree.
        for(let i=0;i<position.count;i++){
          point.fromArray(restWorld,i*3);
          if(/psoas major/i.test(name)){for(let k=0;k<influences;k++){indices[i*influences+k]=0;weights[i*influences+k]=0;}continue;}
          candidateScores.fill(-1);
          for(let a=0;a<meshAnchors.length;a++){
            const centerDistance=point.distanceToSquared(meshAnchors[a].center);
            const attachmentDistance=point.distanceToSquared(attachmentPoints[a]);
            const attachmentBoost=5000*Math.exp(-attachmentDistance/(2*attachmentSigma*attachmentSigma));
             const score=(1+attachmentBoost)/(centerDistance+fieldSigma*fieldSigma);
            for(let k=0;k<influences;k++)if(score>candidateScores[k]){for(let move=influences-1;move>k;move--){candidateScores[move]=candidateScores[move-1];candidateIndices[move]=candidateIndices[move-1];}candidateScores[k]=score;candidateIndices[k]=a;break;}
          }
          let total=0;
          for(let k=0;k<influences;k++){indices[i*influences+k]=candidateIndices[k];weights[i*influences+k]=Math.max(0,candidateScores[k]);total+=weights[i*influences+k];}
          if(total>0)for(let k=0;k<influences;k++)weights[i*influences+k]/=total;
        }
        // The SCM is a two headed muscle with a shared cranial insertion.
        // Treating its skull, sternum, and clavicle as three equivalent local
        // skinning anchors makes the neck belly inherit whichever nearby bone
        // happens to win at each vertex. That field creates local bulges and
        // folds at end range. Build two continuous fascicle paths instead:
        // mastoid-to-manubrium and mastoid-to-medial-clavicle. Every vertex is
        // transported along the complete path, with smoothly varying endpoint
        // transforms; this preserves the source shape and makes shortening or
        // lengthening follow the actual attachment spacing across the whole
        // head, rather than compressing a local patch.
        let scmPairs=null,neckPath=null;
        if(/sternocleidomastoid/i.test(name)){
          const cranial=meshAnchors.findIndex(a=>a.level==='C0');
          const caudal=meshAnchors.map((a,i)=>({i,level:a.level})).filter(x=>x.level==='Sternum'||/^Clavicle\./.test(x.level));
          if(cranial>=0&&caudal.length){
            scmPairs=caudal.map(({i})=>{
              const start=attachmentPoints[i],end=attachmentPoints[cranial],axis=end.clone().sub(start),length=axis.length(),lengthSq=Math.max(axis.lengthSq(),1e-10);
              return {startIndex:i,endIndex:cranial,start:start.clone(),end:end.clone(),axis,length,lengthSq,sigma:Math.max(extent*.07,.006),branchSigma:Math.max(extent*.08,.006)};
            });
          }
        }
        if(!scmPairs&&/capitis|colli/i.test(name)){
          // Long and short neck muscles attach across an ordered series of
          // cervical levels. Distance-to-pivot weighting lets a posterior
          // muscle belly jump between non-adjacent vertebrae as the neck bends.
          // Use only neighboring levels along its cranio-caudal route so the
          // occipital end stays with C0 and the rest follows the spine smoothly.
          neckPath=meshAnchors.map((anchor,index)=>({index,y:anchor.center.y})).sort((a,b)=>a.y-b.y);
        }
         // A broad, normalized influence field lets every vertex follow nearby
         // vertebrae while preserving a continuous whole-muscle shape. Attachment
         // proximity biases the field toward the correct bone without pinning a
         // single vertex or creating a hard crease.
        const bounds=new THREE.Box3().setFromPoints(samples);
        mesh.geometry=geometry;this.muscleBindings.push({name,mesh,originalGeometry,geometry,anchors:meshAnchors,restWorld,restNormals,influences,indices,weights,attachmentPoints,boneAttachmentPoints,attachmentVertices,attachmentSigma,fieldSigma,restBounds:bounds,scmPairs,neckPath,psoasEndpoints,psoasPinnedStations,psoasPinnedTargets,psoasOriginField,pelvicContactIndices,pelvicContactWeights,pelvicContactTargets,pinnedVertices:new Int32Array(0),pinRadius:0});
      }
    }
  }
  updateMuscles(region='neck',motion='flex',value=0,breathingEffort='quiet'){
    const updated=new Set();
    // Keep hidden muscles pose-correct too; switching one ON mid-motion must
    // reveal it at the current vertebral/rib pose, not at its neutral pose.
    for(const binding of this.muscleBindings){
      const {mesh,geometry,anchors,restWorld,restNormals,influences,indices,weights}=binding,position=geometry.getAttribute('position'),normal=geometry.getAttribute('normal');refreshSpinalAnchors(anchors,updated);
       const inverseObject=mesh.matrixWorld.clone().invert(),inverseNormal=new THREE.Matrix3().getNormalMatrix(inverseObject),point=new THREE.Vector3(),transformed=new THREE.Vector3(),anchorPoint=new THREE.Vector3(),cranialPoint=new THREE.Vector3(),pairProjection=new THREE.Vector3(),radial=new THREE.Vector3(),currentAxis=new THREE.Vector3(),currentStart=new THREE.Vector3(),currentEnd=new THREE.Vector3(),normalWorld=new THREE.Vector3(),normalLocal=new THREE.Vector3(),anchorNormal=new THREE.Vector3(),cranialNormal=new THREE.Vector3(),blendPosition=new THREE.Vector3(),blendNormal=new THREE.Vector3(),caudalRotation=new THREE.Quaternion(),cranialRotation=new THREE.Quaternion(),blendRotation=new THREE.Quaternion(),matrixPosition=new THREE.Vector3(),matrixScale=new THREE.Vector3();
       const diaphragm=/^Diaphragm$/i.test(binding.name)&&region==='thorax'&&motion==='breath'?Math.max(-1,Math.min(1,(value-50)/50))*.018*(breathingEffort==='forced'?1.6:1):0;
      const psoas=/psoas major/i.test(binding.name),psoasEndpoints=binding.psoasEndpoints,psoasStationFrames=psoasEndpoints?.stations?.map(station=>{const delta=anchors[station.index].delta,position=station.boneRest.clone().applyMatrix4(delta),rotation=new THREE.Quaternion(),scale=new THREE.Vector3();delta.decompose(new THREE.Vector3(),rotation,scale);return {station,position,rotation};})||[],psoasSingleAnchor=psoas&&!psoasStationFrames.length&&Number.isInteger(psoasEndpoints?.insertionIndex)?anchors[psoasEndpoints.insertionIndex]:null;
      for(let i=0;i<position.count;i++){
         // Transform this vertex through each nearby attachment's complete
         // bone delta, then blend the resulting positions. Averaging rotations
         // and translations separately creates a synthetic pivot that belongs
         // to no vertebra and can send the middle of a muscle off its route.
         point.fromArray(restWorld,i*3);blendPosition.set(0,0,0);blendNormal.set(0,0,0);
         let usedScmPath=false;
         if(binding.scmPairs?.length){
           // Scale the whole fascicle between its moving attachment sites.
           // Preserve the source radial contour and interpolate end rotations,
           // but derive every point's axial position from the same normalized
           // rest coordinate. This prevents local compression, arching, and
           // folding when the head and thorax move relative to one another.
           let pairTotal=0;
           for(const pair of binding.scmPairs){
             const t=THREE.MathUtils.clamp(pairProjection.copy(point).sub(pair.start).dot(pair.axis)/pair.lengthSq,0,1),u=t*t*(3-2*t);
             pairProjection.copy(pair.start).addScaledVector(pair.axis,t);const distanceSq=point.distanceToSquared(pairProjection),branchDistanceSq=point.distanceToSquared(pair.start),score=Math.exp(-distanceSq/(2*pair.sigma*pair.sigma)-(branchDistanceSq*(1-u))/(2*pair.branchSigma*pair.branchSigma));
             if(score<1e-8)continue;
             const caudal=anchors[pair.startIndex],cranial=anchors[pair.endIndex];
             currentStart.copy(pair.start).applyMatrix4(caudal.delta);currentEnd.copy(pair.end).applyMatrix4(cranial.delta);currentAxis.subVectors(currentEnd,currentStart);
             caudal.delta.decompose(matrixPosition,caudalRotation,matrixScale);cranial.delta.decompose(matrixPosition,cranialRotation,matrixScale);blendRotation.slerpQuaternions(caudalRotation,cranialRotation,u);
             radial.copy(point).sub(pairProjection).applyQuaternion(blendRotation);
             anchorPoint.copy(currentStart).addScaledVector(currentAxis,t).add(radial);
             blendPosition.addScaledVector(anchorPoint,score);pairTotal+=score;
             if(normal&&restNormals){anchorNormal.fromArray(restNormals,i*3).applyQuaternion(blendRotation);blendNormal.addScaledVector(anchorNormal,score);}
           }
           if(pairTotal>0){blendPosition.multiplyScalar(1/pairTotal);blendNormal.multiplyScalar(1/pairTotal);usedScmPath=true;}
         }
         if(!usedScmPath&&binding.neckPath?.length){
           const path=binding.neckPath;let upper=0;while(upper<path.length&&path[upper].y<point.y)upper++;
           const low=path[Math.max(0,upper-1)],high=path[Math.min(path.length-1,upper)];
           if(low.index===high.index){const anchor=anchors[low.index];anchorPoint.copy(point).applyMatrix4(anchor.delta);blendPosition.copy(anchorPoint);if(normal&&restNormals)blendNormal.fromArray(restNormals,i*3).applyMatrix3(anchor.normalDelta);}
           else{const span=Math.max(high.y-low.y,1e-8),t=THREE.MathUtils.clamp((point.y-low.y)/span,0,1),u=t*t*(3-2*t),a=anchors[low.index],b=anchors[high.index];anchorPoint.copy(point).applyMatrix4(a.delta);cranialPoint.copy(point).applyMatrix4(b.delta);blendPosition.copy(anchorPoint).lerp(cranialPoint,u);if(normal&&restNormals){anchorNormal.fromArray(restNormals,i*3).applyMatrix3(a.normalDelta);cranialNormal.fromArray(restNormals,i*3).applyMatrix3(b.normalDelta);blendNormal.copy(anchorNormal).lerp(cranialNormal,u);}}
           usedScmPath=true;
         }
         const psoasPin=binding.psoasPinnedStations?.[i]??-1;
         if(psoas){
           const field=binding.psoasOriginField;transformed.copy(point);
           if(field){
             transformed.set(0,0,0);
             for(let k=0;k<field.anchors.length;k++){
               const weight=field.weights[i*field.anchors.length+k];if(!weight)continue;
               const anchor=anchors[field.anchors[k]];
               anchorPoint.copy(point).applyMatrix4(anchor.delta);transformed.addScaledVector(anchorPoint,weight);
               if(normal&&restNormals){anchorNormal.fromArray(restNormals,i*3).applyMatrix3(anchor.normalDelta);blendNormal.addScaledVector(anchorNormal,weight);}
             }
           }else if(normal&&restNormals)blendNormal.fromArray(restNormals,i*3);
         }
         else if(!usedScmPath)for(let k=0;k<influences;k++){
           const weight=weights[i*influences+k];if(!weight)continue;
           const anchor=anchors[indices[i*influences+k]];
           anchorPoint.copy(point).applyMatrix4(anchor.delta);blendPosition.addScaledVector(anchorPoint,weight);
           if(normal&&restNormals){anchorNormal.fromArray(restNormals,i*3).applyMatrix3(anchor.normalDelta);blendNormal.addScaledVector(anchorNormal,weight);}
         }
         if(!psoas)transformed.copy(blendPosition);
        if(psoasSingleAnchor){
          // A source psoas can contain a separate distal mesh fragment with
          // only the femoral attachment. Previously that fragment received no
          // station frames and stayed frozen in world space while the femur
          // moved. Carry the fragment rigidly with its sole bone anchor.
          transformed.copy(point).applyMatrix4(psoasSingleAnchor.delta);if(normal&&restNormals)blendNormal.fromArray(restNormals,i*3).applyMatrix3(psoasSingleAnchor.normalDelta);
        }else if(psoas&&psoasPin>=0){
          const frame=psoasStationFrames[psoasPin];
          transformed.fromArray(binding.psoasPinnedTargets,i*3).applyMatrix4(anchors[frame.station.index].delta);if(normal&&restNormals)blendNormal.fromArray(restNormals,i*3).applyQuaternion(frame.rotation);
        }
        const pelvicWeight=binding.pelvicContactWeights?.[i]||0,pelvicIndex=binding.pelvicContactIndices?.[i]??-1;
        if(!psoas&&pelvicWeight>0&&pelvicIndex>=0){
          const contactTarget=binding.pelvicContactTargets?.subarray(i*3,i*3+3);
          if(psoas&&contactTarget){anchorPoint.fromArray(contactTarget);transformed.copy(anchorPoint.applyMatrix4(anchors[pelvicIndex].delta));}
          else{anchorPoint.copy(point).applyMatrix4(anchors[pelvicIndex].delta);transformed.lerp(anchorPoint,pelvicWeight);}
          if(normal&&restNormals){anchorNormal.fromArray(restNormals,i*3).applyMatrix3(anchors[pelvicIndex].normalDelta);if(psoas)blendNormal.copy(anchorNormal);else blendNormal.lerp(anchorNormal,pelvicWeight);}
        }
        if(diaphragm){
          // Inspiration flattens the dome: the central tendon descends while
          // the peripheral rim remains attached to ribs, sternum, and lumbar
          // crura. A broad smooth radial field avoids a local crease.
          const b=binding.restBounds,cx=(b.min.x+b.max.x)*.5,cz=(b.min.z+b.max.z)*.5,rx=Math.max((b.max.x-b.min.x)*.68,.01),rz=Math.max((b.max.z-b.min.z)*.68,.01);
          const dx=(point.x-cx)/rx,dz=(point.z-cz)/rz,r2=dx*dx+dz*dz,falloff=Math.max(0,1-r2);let edgeDistance=Infinity;
          for(const attachment of binding.attachmentPoints)edgeDistance=Math.min(edgeDistance,point.distanceTo(attachment));
          const edgeBlend=THREE.MathUtils.clamp(edgeDistance/Math.max(binding.attachmentSigma*1.5,.012),0,1),attachmentGuard=edgeBlend*edgeBlend*(3-2*edgeBlend);
          transformed.y-=diaphragm*falloff*falloff*attachmentGuard;
        }
        transformed.applyMatrix4(inverseObject);position.setXYZ(i,transformed.x,transformed.y,transformed.z);
         if(normal&&restNormals){
           normalWorld.copy(blendNormal).normalize();
          normalLocal.copy(normalWorld).normalize().applyMatrix3(inverseNormal).normalize();normal.setXYZ(i,normalLocal.x,normalLocal.y,normalLocal.z);
        }
      }
      position.needsUpdate=true;if(normal)normal.needsUpdate=true;geometry.computeBoundingSphere();
    }
  }
  updateCartilages(){
    for(const binding of this.cartilageBindings){
      const ribDelta=binding.rib.matrixWorld.clone().multiply(binding.restRibInverse),sternumDelta=this.sternumPivot.matrixWorld.clone().multiply(binding.restSternumInverse);
      for(const mesh of binding.meshes){
        const position=mesh.object.geometry.getAttribute('position'),inverseObject=mesh.object.matrixWorld.clone().invert(),point=new THREE.Vector3(),ribPoint=new THREE.Vector3();
        for(let i=0;i<position.count;i++){
          point.fromArray(mesh.restWorldPositions,i*3).applyMatrix4(sternumDelta);ribPoint.fromArray(mesh.restWorldPositions,i*3).applyMatrix4(ribDelta);
          point.lerp(ribPoint,mesh.ribWeights[i]).applyMatrix4(inverseObject);position.setXYZ(i,point.x,point.y,point.z);
        }
        position.needsUpdate=true;mesh.object.geometry.computeVertexNormals();mesh.object.geometry.computeBoundingSphere();
      }
    }
  }
}

function worldBoxFromObject(object){
  if(!object)return null;
  const box=new THREE.Box3();object.updateWorldMatrix(true,true);object.traverse(mesh=>{if(!mesh.isMesh||!mesh.geometry) return;mesh.geometry.computeBoundingBox();if(mesh.geometry.boundingBox)box.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));});
  return box.isEmpty()?null:box;
}

function createCartilageBinding(object,rib,sternum){
  const meshes=[];object.traverse(mesh=>{if(!mesh.isMesh||!mesh.geometry?.getAttribute('position'))return;const originalGeometry=mesh.geometry;mesh.geometry=originalGeometry.clone();const position=mesh.geometry.getAttribute('position'),restWorldPositions=new Float32Array(position.count*3),ribWeights=new Float32Array(position.count),restObjectMatrix=mesh.matrixWorld.clone(),sternumCenter=sternum.getWorldPosition(new THREE.Vector3()),ribCenter=rib.getWorldPosition(new THREE.Vector3()),outward=Math.sign(ribCenter.x-sternumCenter.x)||1;let min=Infinity,max=-Infinity;
    const points=[];for(let i=0;i<position.count;i++){const p=new THREE.Vector3(position.getX(i),position.getY(i),position.getZ(i)).applyMatrix4(restObjectMatrix);points.push(p);restWorldPositions.set(p.toArray(),i*3);const projection=(p.x-sternumCenter.x)*outward;min=Math.min(min,projection);max=Math.max(max,projection);}
    const span=Math.max(max-min,1e-8);for(let i=0;i<points.length;i++){const p=points[i],t=Math.max(0,Math.min(1,((p.x-sternumCenter.x)*outward-min)/span));ribWeights[i]=t*t*(3-2*t);}
    meshes.push({object:mesh,originalGeometry,restWorldPositions,ribWeights});
  });
  if(!meshes.length)return null;
  return {rib,restRibInverse:rib.matrixWorld.clone().invert(),restSternumInverse:sternum.matrixWorld.clone().invert(),meshes};
}

export const spinalRegions=[
  {id:'neck',jp:'頸部（頸椎）',en:'Neck · Cervical spine'},
  {id:'trunk',jp:'体幹（胸腰椎）',en:'Trunk · Thoracolumbar spine'},
  {id:'thorax',jp:'胸郭',en:'Thoracic spine · Rib cage'}
];

export function spinalRange(region,motion){
  if(region==='segment'){
    // Use the already established distribution of trunk ROM to derive the
    // combined local T5–T7 ROM. The slider displays this local angle.
    if(!['flex','rot','side'].includes(motion))return [0,0];
    return spinalRange('trunk',motion).map(v=>{const levels=spinalSegmentAngles('trunk',motion,v);return Math.round(((levels.get('T5-T6')||0)+(levels.get('T6-T7')||0))*10)/10;});
  }
  if(region==='thorax'&&motion==='breath')return [0,100];
  if(motion==='flex'){
    if(region==='trunk')return [-35,85];
    if(region==='thorax')return [-20,35];
    return [-60,60];
  }
  if(motion==='rot')return region==='neck'?[-80,80]:region==='thorax'?[-25,25]:[-45,45];
  return region==='trunk'?[-40,40]:region==='thorax'?[-20,20]:[-40,40];
}
