import {ankleLigamentBase as ankleCachedLigamentBase} from './ankle-ligament-base.js';
import {collectLayerCandidates,expandLayerFootprint} from './ankle-layer-clearance.js';
import {stableContactAudit,stableLayerAudit,stableLigamentAudit} from './ankle-contact-audit.js';
import {AnkleMotionCache} from './ankle-motion-cache.js';
import {createAnkleSupplements} from './ankle-supplements.js';
import {AnkleMuscleFollower} from './ankle-muscle-follow.js';
import {ankleRetinacula,ankleRetinaculumNames,ankleRetinaculumColors} from '../config/ankle-retinacula.js';
import {AnkleRetinaculumFollower} from './ankle-retinaculum-follow.js';
import {ankleMuscleNames,ankleStaticMuscles} from '../config/ankle-muscles.js';
import {BoneSurface} from './bone-surface.js';
import {ankleTensionCues,ankleTensionAppearance} from './ankle-ligament-presentation.js';
import {AnkleLigamentFollower} from './ankle-ligament-follow.js';
import {ankleLigamentColors} from '../config/ankle-ligaments.js';
import {AnkleMotion,ankleRanges,ankleKinds} from './ankle-motion.js';
import {MODEL_REVISION,MODEL_ASSETS} from '../config/model-assets.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {KNEE,KNEE_REVIEW} from '../config/knee.js';
import {teachingLigamentTendency} from './kinematics.js';
import {muscleColors,fasciaColors,tendonColors,tendonSheathColors,aponeurosisColors,spinalLigamentColors,hipLigamentColors} from './palette.js';
import {hipPose,hipRanges,hipMuscleAction,hipLigamentScore} from './hip-motion.js';
import {muscleGroups,spinalRegionMuscleGroups} from './muscle-groups.js';
import {splitObliqueAponeurosis} from './abdominal-wall.js';
import {kneePose} from './joint-motion.js';
import {ligamentEngagement,ligamentAppearance} from './ligament-presentation.js';
import {TissueFollower} from './tissue-follow.js';
import {LigamentFollower,kneeLigamentBones} from './ligament-follow.js';
import {MeniscusFollower} from './meniscus-follow.js';
import {PatellaTracker} from './patella-track.js';
import {buildKneeContact} from './knee-contact.js';
import {advancePlayback,playbackSpeed} from './playback.js';
import {estimateCondyleAxis} from './knee-calibration.js';
import {SpinalArticulation,spinalRange,spinalRegions,spinalStructureVisible,isSpinalHeadStructure,spinalSegmentAngles} from './spinal-motion.js';
import {SpinalTissueFocus,SPINAL_DEMO_JOINT,SPINAL_DEMO_DISC} from './spinal-tissue-focus.js';

import {tissues,tissueByName,nextVisibility,relevant,focusStates,englishName,japaneseName,bulkGroup} from './anatomy.js';

const $=id=>document.getElementById(id);const host=$('canvasHost');
const scene=new THREE.Scene();scene.background=new THREE.Color('#081320');
const camera=new THREE.PerspectiveCamera(38,1,.002,100000);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'default'});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));host.appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.09;
scene.add(new THREE.HemisphereLight(0xcee5fc,0x425b77,2));
for(const [pos,intensity] of [[[4,7,8],2.05],[[-5,3,-7],1.2]]){let l=new THREE.DirectionalLight(0xffffff,intensity);l.position.set(...pos);scene.add(l)}
const loader=new GLTFLoader();const draco=new DRACOLoader();
draco.setDecoderPath(new URL('../vendor/three/draco/',import.meta.url).href);loader.setDRACOLoader(draco);
const localPreview=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const ligamentReview=new URLSearchParams(location.search).get('review')==='ligaments';
const muscleReview=new URLSearchParams(location.search).get('review')==='muscles';
const boneReview=ligamentReview||new URLSearchParams(location.search).get('review')==='knee';
// Student entry uses the same condylar frame accepted in the review build.
const axisTrial=new URLSearchParams(location.search).get('axis')!=='legacy';
const coupledMotion=new URLSearchParams(location.search).get('motion')!=='fixed';
const kneeBasePosition=new THREE.Vector3();
// A femoral observation anchor: do not chase the translating tibia with the camera.
function kneeObservation(){return kneeBasePosition.clone().applyQuaternion(rig.hip.quaternion).add(rig.hip.position);}
const patellaTrial=axisTrial&&new URLSearchParams(location.search).get('patella')==='arc';
const BASES=[...(localPreview||new URLSearchParams(location.search).has('localModels')?['.cache/']:[]),`https://raw.githubusercontent.com/nqwrc/3d-anatomy/${MODEL_REVISION}/public/models/`,'https://nqwrc.github.io/3d-anatomy/models/'];
const assets=['skeletal','joints','muscular'];const modelSources=new Map(),liveRoots=[];const registered=new Map(),originalMaterials=new Map(),category=new Map(),meshInfo=new Map(),visibleStates=new Map();
let poseTarget=null;
let patellaState='fade';
let boneState='on';
let renderedMeniscusActive=0;
const renderedAngles={flex:0,rot:0,valgus:0};let renderedScrew=0;
let mode='anatomy',focus='body',motion='flex',motionValue=90,activeSelection=null;
let renderedMuscleListFocus=null;
let spinalRegion='neck',breathEffort='quiet';const spinalValues={flex:0,rot:0,side:0,breath:0};
let spinalLigamentState='fade',spinalDiscState='fade',spinalTissueIsolation=false,spinalTissueReturnState=null;
const ankleLigamentFollower=new AnkleLigamentFollower();
const ankleMuscleFollower=new AnkleMuscleFollower();
const ankleRetinaculumFollower=new AnkleRetinaculumFollower();
const ankleRig=new AnkleMotion(),ankleValues={flex:0,invert:0,adduct:0,compound:0},axisStates={knee:false,ankle:true};
const ankleSolve=new URLSearchParams(location.search).has('ankle-solve');let ankleMotionCache=null;let ankleCacheLoad=null;let ankleBakeBusy=false;let ankleFrameMs=0;let ankleTotalFrameMs=0;
let ankleCalibration=null;const jointDetailStates={hip:{muscle:true,ligament:true},knee:{muscle:true,ligament:true},ankle:{muscle:false,ligament:false}};
const kneeValues={flex:90,rot:0,stress:0},hipValues={flex:0,abd:0,rot:0};
let motionValues=kneeValues;const savedMotion={hip:'flex',knee:'flex',ankle:'flex',spinal:'flex'};const selectedMuscleGroup={hip:null,knee:null,ankle:null,spinal:null};
let playing=false,playDirection=1,modeTransition=false;
let hipWorldPoint=null,kneeWorldPoint=null,kneeModelReady=false,sideSign=1,fullBox=null,kneeScale=1,modelLoaded=false,patellaBasePosition=new THREE.Vector3();
let landmarkReview=null;
let condyleReview=null,activeFlexAxis=[1,0,0];
let kneeContactModel=null,renderedContact=null;
const tissueStates=focusStates('body');const spinalBoneStates=new Map();
const bulkStates={bone:'on',connective:'on',muscle:'on'};
const bodyStates=new Map();
const materialPalette={bone:0xe6e0d5,patella:0xe3ecf1,acl:0xec739b,pcl:0xb88add,mcl:0x53c9a3,lcl:0xf1b96b,meniscus:0x79b6df,muscle:0xc98283};
const rig={hip:new THREE.Group(),knee:new THREE.Group(),patella:new THREE.Group()};
const spinalArticulation=new SpinalArticulation(scene);
const spinalMuscleNames=new Set();
const spinalTissueFocus=new SpinalTissueFocus(scene);
const tissueFollower=new TissueFollower();
const ligamentFollower=new LigamentFollower();
const meniscusFollower=new MeniscusFollower();
const patellaTracker=new PatellaTracker();
scene.add(rig.hip);
const axisGroup=new THREE.Group();scene.add(axisGroup);axisGroup.visible=false;

function diagnostics(s){$('diagnostics').textContent=s}
function status(s){$('modelStatus').textContent=s}
function zaName(n){return typeof n.userData?.za_name==='string'?n.userData.za_name.trim():''}
function nearestNamed(mesh){for(let p=mesh;p;p=p.parent){const nm=zaName(p);if(nm)return nm}return ''}
function classify(name,sys){if(ankleRetinaculumNames.has(name))return 'ligament';if(sys==='skeletal')return 'bone';const declared=tissueByName.get(name)?.[2];if(declared)return declared;if(sys==='muscular')return 'muscle';if(/intervertebral disc/i.test(name))return 'disc';return name.toLowerCase().includes('meniscus')?'meniscus':'ligament'}
function isTracked(name,sys){return sys==='skeletal'||tissueByName.has(name)}
function register(root,sys){let n=0;root.traverse(obj=>{const name=zaName(obj);if(name&&isTracked(name,sys)&&!registered.has(name)){registered.set(name,obj);category.set(name,classify(name,sys));n++;}});return n;}
function ancestryDepth(n){let k=0;for(let p=n.parent;p;p=p.parent)k++;return k}
function flatten(){scene.updateMatrixWorld(true);for(let obj of [...registered.values()].sort((a,b)=>ancestryDepth(b)-ancestryDepth(a))){if(obj.parent!==scene)scene.attach(obj)}scene.updateMatrixWorld(true)}
function getMeshes(name){const root=registered.get(name),meshes=[];if(!root)return meshes;root.traverse(o=>{if(o.isMesh&&nearestNamed(o)===name)meshes.push(o)});return meshes;}
function baseMaterial(name){const kind=category.get(name);let color=materialPalette.bone;if(name==='Patella.r')color=materialPalette.patella;
 if(kind==='muscle')color=muscleColors[name]??materialPalette.muscle;if(kind==='tendon')color=tendonColors[name]??0xd8cbb2;if(kind==='tendonSheath')color=tendonSheathColors[name]??0xb9c8cf;if(kind==='aponeurosis')color=aponeurosisColors[name]??0xd0c4ae;if(kind==='meniscus')color=materialPalette.meniscus;
 if(kind==='fascia')color=fasciaColors[name]??0xc7bda9;
 if(spinalLigamentColors[name])color=spinalLigamentColors[name];if(hipLigamentColors[name])color=hipLigamentColors[name];if(ankleLigamentColors[name])color=ankleLigamentColors[name];if(ankleRetinaculumColors[name])color=ankleRetinaculumColors[name];
 if(name.includes('Anterior cruciate'))color=materialPalette.acl;
 if(name.includes('Posterior cruciate'))color=materialPalette.pcl;
 if(name.includes('tibial collateral'))color=materialPalette.mcl;
 if(name.includes('Fibular collateral'))color=materialPalette.lcl;
 return new THREE.MeshStandardMaterial({color,roughness:.83,side:THREE.DoubleSide});}
function assignMaterials(){for(const name of registered.keys()){
  const m=baseMaterial(name);originalMaterials.set(name,m);for(const obj of getMeshes(name)){
    // Each displayed anatomical structure has its own visual material.
    obj.userData.atlasSourceMaterialName=obj.material?.name||'';obj.material=m;obj.userData.atlasName=name;meshInfo.set(obj,name);obj.visible=false;
  }
}}
function visibility(name,state){visibleStates.set(name,state);const mat=originalMaterials.get(name);if(!mat)return;
 mat.opacity=state==='fade'?.3:1;mat.transparent=state==='fade';mat.depthWrite=state!=='fade';
 for(const obj of getMeshes(name))obj.visible=state!=='off'&&!(focus==='spinal'&&obj.userData.spinalKinesiologyExclude);}
function updateVisibility(){
 for(const name of registered.keys()){
  const kind=category.get(name);
  let state;
  if(focus==='body')state=bodyStates.get(name)||'on';
  else if(focus==='spinal'&&spinalTissueIsolation){
   if(kind==='bone')state=/^Vertebra T[567]$/.test(name)?boneState:'off';
   else if(kind==='disc')state=spinalDiscState;
   else state='off';
  }else if(focus==='spinal'&&kind==='bone'&&!spinalStructureVisible(name))state='off';
  else if(focus==='spinal'&&kind==='bone')state=spinalBoneStates.get(name)||boneState;
  else if(focus==='spinal'&&kind==='disc')state=spinalDiscState;
  else if(kind==='bone')state=boneState==='off'?'off':name==='Patella.r'?(patellaState==='off'?'off':boneState==='fade'||patellaState==='fade'?'fade':'on'):boneState;
  else state=relevant(name,focus)?tissueStates.get(name)||'off':'off';
  visibility(name,state);
 }
 spinalTissueFocus.setDisplay(spinalTissueIsolation,spinalLigamentState);
 for(const button of document.querySelectorAll('[data-bulk]')){const group=button.dataset.bulk,states=new Set([...registered.keys()].filter(n=>bulkGroup(n,category.get(n))===group).map(n=>bodyStates.get(n)||'on'));const state=states.size>1?'mixed':[...states][0]||'on';bulkStates[group]=state;button.dataset.state=state;button.querySelector('small').textContent=state==='fade'?'Fade':state==='mixed'?'Mixed':state.toUpperCase();}
 for(const row of document.querySelectorAll('[data-body-tissue]')){const state=bodyStates.get(row.dataset.bodyTissue)||'on';row.dataset.state=state;row.querySelector('small').textContent=state==='fade'?'Fade':state.toUpperCase();}
 syncTissueUI();syncSpinalTissueControls();
 $('boneVisibility').dataset.state=boneState;$('boneVisibility').querySelector('small').textContent=boneState==='fade'?'Fade':boneState.toUpperCase();
 $('patellaVisibility').dataset.state=patellaState;$('patellaVisibility').querySelector('small').textContent=patellaState==='fade'?'Fade':patellaState.toUpperCase();
 const retState=new Set([...ankleRetinaculumNames].map(n=>tissueStates.get(n)||'off'));const ret=retState.size===1?[...retState][0]:'mixed';$('retinaculumVisibility').dataset.state=ret;$('retinaculumVisibility').querySelector('small').textContent=ret==='fade'?'Fade':ret.toUpperCase();syncJointPresets();if(activeSelection)highlightSelected(activeSelection);
}
function jointGroupNames(group){return tissues.filter(([name])=>registered.has(name)&&relevant(name,focus)&&bulkGroup(name,category.get(name))===group&&!ankleRetinaculumNames.has(name)).map(([name])=>name);}
function syncSpinalTissueControls(){for(const button of document.querySelectorAll('[data-spinal-tissue]')){const state=button.dataset.spinalTissue==='disc'?spinalDiscState:spinalLigamentState,active=state===button.dataset.displayState;button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));}}
function spinalMotionBounds(){const box=new THREE.Box3();if(spinalTissueIsolation){for(const name of ['Vertebra T5','Vertebra T6','Vertebra T7',SPINAL_DEMO_DISC]){const b=worldBox(name);if(b)box.union(b)}for(const entry of spinalTissueFocus.entries){if(!entry.mesh.visible)continue;entry.mesh.updateWorldMatrix(true,false);box.union(new THREE.Box3().setFromObject(entry.mesh));}}else for(const name of spinalFocusNames(spinalRegion)){const b=worldBox(name);if(b)box.union(b)}return box;}
function frameSpinalDemoJoint(){if(!modelLoaded)return;const box=spinalMotionBounds();if(box.isEmpty())return;const center=box.getCenter(new THREE.Vector3()),extent=box.getSize(new THREE.Vector3()).length();frame(center,extent*.98);setView('back');}
function trackSpinalMotionFocus(){if(!modelLoaded||focus!=='spinal'||mode!=='kinesiology')return;const box=spinalMotionBounds();if(box.isEmpty())return;const delta=box.getCenter(new THREE.Vector3()).sub(controls.target);camera.position.add(delta);controls.target.add(delta);controls.update();}
function setSpinalTissueGroup(group,state){
 if(focus!=='spinal')return;
 if(group==='disc'){spinalDiscState=state;updateVisibility();return;}
 const entering=state==='on'&&!spinalTissueIsolation,leaving=state!=='on'&&spinalTissueIsolation;
 if(entering)spinalTissueReturnState={region:spinalRegion,mode,motion,motionValue,values:{...spinalValues},breathEffort};
 spinalLigamentState=state;spinalTissueIsolation=state==='on';
 if(entering){setMode('kinesiology');spinalRegion='trunk';breathEffort='quiet';motionValues=spinalValues;spinalValues.flex=0;savedMotion.spinal='flex';updateModeUI();setMotion('flex');}
 if(leaving){
  const previous=spinalTissueReturnState;spinalTissueReturnState=null;
  spinalRegion=previous?.region||'trunk';breathEffort=previous?.breathEffort||'quiet';
  if(previous?.values)Object.assign(spinalValues,previous.values);
  motionValues=spinalValues;savedMotion.spinal=previous?.motion||'flex';
  if(previous?.mode)setMode(previous.mode);
  updateModeUI();setMotion(previous?.motion||'flex');
 }
 updateVisibility();
 if(spinalTissueIsolation)frameSpinalDemoJoint();
 else if(leaving)frameFocus('spinal',mode==='kinesiology'?spinalRegion:null);
}
for(const button of document.querySelectorAll('[data-spinal-tissue]'))button.addEventListener('click',()=>setSpinalTissueGroup(button.dataset.spinalTissue,button.dataset.displayState));
function syncJointPresets(){for(const button of document.querySelectorAll('[data-joint-bulk]')){const group=button.dataset.jointBulk,names=jointGroupNames(group),states=group==='bone'?new Set(focus==='spinal'?[...registered.keys()].filter(n=>category.get(n)==='bone'&&spinalStructureVisible(n)).map(n=>spinalBoneStates.get(n)||boneState):[boneState,patellaState]):new Set(names.map(name=>tissueStates.get(name)||'off')),active=states.size===1&&states.has(button.dataset.displayState);button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));button.disabled=focus==='body'||group!=='bone'&&!names.length;}}
function setJointGroup(group,state){if(focus==='body')return;if(group==='bone'){boneState=state;patellaState=state;if(focus==='spinal')spinalBoneStates.clear();}else{for(const name of jointGroupNames(group))tissueStates.set(name,state);if(group==='muscle'){selectedMuscleGroup[focus]=null;for(const button of $('muscleGroups').children)button.classList.remove('selected');}}updateVisibility();if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});}
for(const button of document.querySelectorAll('[data-joint-bulk]'))button.addEventListener('click',e=>{e.preventDefault();setJointGroup(button.dataset.jointBulk,button.dataset.displayState);});
function cycleBodyStructure(name){const value=nextVisibility(bodyStates.get(name)||'on');bodyStates.set(name,value);if(name==='Patella.r')patellaState=value;if(tissueByName.has(name))tissueStates.set(name,value);updateVisibility();if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});}
function cycleSpinalBone(name){spinalBoneStates.set(name,nextVisibility(spinalBoneStates.get(name)||boneState));updateVisibility();if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});}
function cycleTissue(name){if(['muscle','tendon','aponeurosis','fascia'].includes(category.get(name))){selectedMuscleGroup[focus]=null;for(const b of $('muscleGroups').querySelectorAll('[data-muscle-group]'))b.classList.remove('selected');}tissueStates.set(name,nextVisibility(tissueStates.get(name)));updateVisibility();if(focus==='spinal')updatePose();if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});}
function applyMuscleGroup(key,group){
 selectedMuscleGroup[focus]=key;
 for(const [name,,kind] of tissues){
  const managed=focus==='spinal'?kind==='muscle'||kind==='tendon':['muscle','tendon','fascia','aponeurosis'].includes(kind);
  if(!managed)continue;
  const included=group.names.includes(name);
  tissueStates.set(name,relevant(name,focus)&&included?(group.fadeNames||[]).includes(name)?'fade':'on':'off');
 }
 if(focus==='hip')tissueStates.set('Iliotibial tract.r','fade');
 updateVisibility();if(focus==='spinal')updatePose();for(const button of $('muscleGroups').querySelectorAll('[data-muscle-group]'))button.classList.toggle('selected',button.dataset.muscleGroup===key);
 if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});
}
function spinalDefaultMuscleState(name,kind,defaultState='on'){
 if(kind!=='muscle')return defaultState;
 if(/^(?:Latissimus dorsi muscle|(?:Ascending|Transverse|Descending) part of trapezius muscle)\.r$/.test(name))return 'off';
 if(/^(?:Latissimus dorsi muscle|(?:Ascending|Transverse|Descending) part of trapezius muscle|Sternocleidomastoid muscle|External abdominal oblique muscle|Serratus anterior muscle|Splenius capitis muscle|Splenius colli muscle)\.[lr]$/.test(name))return 'fade';
 return defaultState;
}
function resetSpinalMuscleStates(){for(const [name,,kind] of tissues)if((kind==='muscle'||kind==='tendon')&&relevant(name,'spinal'))tissueStates.set(name,spinalDefaultMuscleState(name,kind));}
function cyclePatella(){patellaState=nextVisibility(focus==='body'?bodyStates.get('Patella.r')||'on':patellaState);bodyStates.set('Patella.r',patellaState);updateVisibility();if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});}
$('muscleDetailToggle').addEventListener('click',()=>{$('muscleDetails').open=!$('muscleDetails').open;});$('muscleDetails').addEventListener('toggle',()=>{$('muscleDetailToggle').setAttribute('aria-expanded',String($('muscleDetails').open));});
$('patellaVisibility').addEventListener('click',cyclePatella);
$('retinaculumVisibility').addEventListener('click',()=>{const state=nextVisibility($('retinaculumVisibility').dataset.state);for(const name of ankleRetinaculumNames)tissueStates.set(name,state);updateVisibility();});
$('boneVisibility').addEventListener('click',()=>{boneState=nextVisibility(boneState);updateVisibility();});
function cycleBulk(group){bulkStates[group]=nextVisibility(bulkStates[group]);
 for(const name of registered.keys())if(bulkGroup(name,category.get(name))===group)bodyStates.set(name,bulkStates[group]);
 for(const [name] of tissues)if(bulkGroup(name,category.get(name))===group)tissueStates.set(name,bulkStates[group]);
 updateVisibility();if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});
}
function uiBodyLists(){for(const id of ['bodyBoneList','bodyConnectiveList','bodyMuscleList'])$(id).replaceChildren();
 const containers={bone:'bodyBoneList',connective:'bodyConnectiveList',muscle:'bodyMuscleList'};
 for(const [name,kind] of category){const row=document.createElement('button');row.type='button';row.dataset.bodyTissue=name;
  const title=document.createElement('span');title.textContent=(japaneseName(name)||englishName(name))+(kind==='bone'&&/\.[rl]$/.test(name)?(name.endsWith('.l')?'（左）':'（右）'):'');const state=document.createElement('small');row.append(title,state);
  const color=muscleColors[name]||tendonColors[name]||tendonSheathColors[name]||aponeurosisColors[name]||fasciaColors[name]||spinalLigamentColors[name]||hipLigamentColors[name]||ankleLigamentColors[name]||ankleRetinaculumColors[name]||({tendon:0xd8cbb2,tendonSheath:0xb9c8cf,aponeurosis:0xd0c4ae,fascia:0xc7bda9})[kind];if(color)row.style.setProperty('--tissue-color','#'+color.toString(16).padStart(6,'0'));
  row.addEventListener('click',()=>cycleBodyStructure(name));$(containers[bulkGroup(name,kind)]).append(row);
 }
}
function syncTissueUI(){for(const row of document.querySelectorAll('[data-tissue]')){
 const name=row.dataset.tissue;row.hidden=!relevant(name,focus);row.dataset.state=tissueStates.get(name)||'off';
 row.querySelector('small').textContent=registered.has(name)?(row.dataset.state==='fade'?'Fade':row.dataset.state.toUpperCase()):'Unavailable';
 row.disabled=!registered.has(name);
}}
// Fade only when left geometry overlaps the right skeleton in screen space and is nearer.
// Skeleton meshes remain in the scene and visible throughout.
const skeletonBounds=new Map();
const jointSurfaces={femur:[],tibia:[]};
function captureJointSurfaces(){for(const [key,name,proximal] of [['femur','Femur.r',false],['tibia','Tibia.r',true]]){
 const box=worldBox(name),cut=(box.max.y-box.min.y)*.2,vertices=[];
 for(const mesh of getMeshes(name)){mesh.updateWorldMatrix(true,false);const p=new THREE.Vector3(),a=mesh.geometry.attributes.position;for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);if(proximal?p.y>=box.max.y-cut:p.y<=box.min.y+cut)vertices.push({mesh,index:i});}}
 const step=Math.max(1,Math.ceil(vertices.length/600));jointSurfaces[key]=vertices.filter((_,i)=>i%step===0);
}}
function fadeLeftSkeleton(){
 const projectBox=name=>{const bounds=skeletonBounds.get(name);if(!bounds)return null;const root=registered.get(name);root.updateWorldMatrix(true,false);
  const pts=bounds.map(v=>v.clone().applyMatrix4(root.matrixWorld).project(camera));
  return {x0:Math.min(...pts.map(p=>p.x)),x1:Math.max(...pts.map(p=>p.x)),y0:Math.min(...pts.map(p=>p.y)),y1:Math.max(...pts.map(p=>p.y)),z:pts.reduce((v,p)=>v+p.z,0)/8};};
 const right=[...skeletonBounds.keys()].filter(n=>n.endsWith('.r')&&visibleStates.get(n)!=='off').map(projectBox).filter(Boolean);
 for(const name of skeletonBounds.keys()){if(!name.endsWith('.l'))continue;const l=projectBox(name);
  const overlap=right.some(r=>l.z<r.z&&l.x0<r.x1&&l.x1>r.x0&&l.y0<r.y1&&l.y1>r.y0);
  const mat=originalMaterials.get(name),fade=overlap||visibleStates.get(name)==='fade';mat.opacity=fade?.3:1;mat.transparent=fade;mat.depthWrite=!fade;
 }
}
function worldBox(name){const obj=registered.get(name);return obj?new THREE.Box3().setFromObject(obj):null;}
function isolateRectusAbdominis(){
 for(const side of ['l','r']){const rectusBounds=worldBox(`Rectus abdominis muscle.${side}`);if(!rectusBounds)continue;
  for(const muscle of ['External abdominal oblique','Internal abdominal oblique']){const name=`${muscle} muscle.${side}`,root=registered.get(name);if(!root)continue;
   for(const mesh of getMeshes(name)){const split=splitObliqueAponeurosis(mesh,rectusBounds);if(!split)continue;mesh.geometry=split.muscleGeometry;mesh.geometry.computeVertexNormals();split.aponeurosisGeometry.dispose();}
  }
 }
}
const tempV=new THREE.Vector3();
function nearBoneEnd(name,frac,nearMax){const obj=registered.get(name),b=worldBox(name);if(!obj||!b)return null;
 const minY=b.min.y,maxY=b.max.y,cut=(maxY-minY)*frac;let x=0,z=0,y=0,count=0;
 obj.updateWorldMatrix(true,true);for(const mesh of getMeshes(name)){
  const a=mesh.geometry.attributes.position,step=Math.max(1,Math.floor(a.count/4200));
  for(let i=0;i<a.count;i+=step){tempV.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);if(nearMax?(tempV.y>=maxY-cut):(tempV.y<=minY+cut)){x+=tempV.x;y+=tempV.y;z+=tempV.z;count++}}
 }
 return count?new THREE.Vector3(x/count,y/count,z/count):b.getCenter(new THREE.Vector3());}
function prepareRig(){
  const fem=worldBox('Femur.r'),tib=worldBox('Tibia.r');if(!fem||!tib){diagnostics('Femur or tibia not found');return;}
  const femDist=nearBoneEnd('Femur.r',KNEE.centerEstimate.distalFemurFraction,false),tibProx=nearBoneEnd('Tibia.r',KNEE.centerEstimate.proximalTibiaFraction,true);
  // The center is a diagnostic estimate; locked model calibration must occur before release.
  const k=femDist.clone().lerp(tibProx,KNEE.centerEstimate.tibiaBlend);const hb=fem.getSize(new THREE.Vector3());
  const hf=KNEE.hipEstimateFractions;const h=new THREE.Vector3(fem.min.x+hb.x*hf[0],fem.min.y+hb.y*hf[1],fem.min.z+hb.z*hf[2]);
  // Independent review candidate only. A mesh-end centroid is NOT a validated attachment.
  // Keep the current pivot unchanged until anatomical review; export the comparison for QA.
  const medial=nearBoneEnd('Superficial part of tibial collateral ligament.r',.2,true);
  const lateral=nearBoneEnd('Fibular collateral ligament.r',.2,true);
  if(medial&&lateral){const candidate=medial.clone().lerp(lateral,.5),flexAxis=medial.clone().sub(lateral).normalize();if(flexAxis.x<0)flexAxis.negate();
   const tibialAxis=tibProx.clone().sub(nearBoneEnd('Tibia.r',.11,false)).normalize();
   landmarkReview={status:'REVIEW ONLY — mesh-end estimates',method:'proximal 20% centroids of superficial MCL and LCL meshes',medial:medial.toArray(),lateral:lateral.toArray(),center:candidate.toArray(),flexAxis:flexAxis.toArray(),tibialAxis:tibialAxis.toArray(),distanceFromCurrent:candidate.distanceTo(k)};
  }else landmarkReview=null;
  const points=[];for(const mesh of getMeshes('Femur.r')){const a=mesh.geometry.attributes.position;mesh.updateWorldMatrix(true,false);for(let i=0;i<a.count;i++)points.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).toArray());}
  condyleReview=estimateCondyleAxis(points);activeFlexAxis=[1,0,0];if(condyleReview)condyleReview.previousCenter=k.toArray();
  if(axisTrial){if(!condyleReview)throw Error('Condyle trial could not be estimated');k.fromArray(condyleReview.center);activeFlexAxis=[...condyleReview.flexAxis];}
  if(!condyleReview)throw Error('Condylar geometry unavailable for contact review');
  kneeContactModel=buildKneeContact(points,k,activeFlexAxis,condyleReview);
  hipWorldPoint=h.clone();kneeWorldPoint=k.clone();sideSign=Math.sign(fem.getCenter(new THREE.Vector3()).x-(worldBox('Femur.l')?.getCenter(new THREE.Vector3()).x||0))||1;
  const bsize=fem.getSize(new THREE.Vector3());kneeScale=Math.max(bsize.x,bsize.y*.20,bsize.z);
  rig.hip.position.copy(h);rig.hip.quaternion.identity();rig.hip.updateWorldMatrix(true,true);
  for(const name of ['Femur.r','Tibia.r','Fibula.r','Patella.r']){
    const o=registered.get(name);if(o)rig.hip.attach(o);
  }
  scene.add(rig.knee);rig.knee.position.copy(k);rig.hip.attach(rig.knee);
  kneeBasePosition.copy(rig.knee.position);
  for(const name of ['Tibia.r','Fibula.r']){const obj=registered.get(name);if(obj)rig.knee.attach(obj)}
  // Keep the entire right distal skeleton attached to the tibia.
  for(const [name,kind] of category){if(kind==='bone'&&name.endsWith('.r')&&!['Tibia.r','Fibula.r','Patella.r','Femur.r'].includes(name)){
    const box=worldBox(name);if(box&&box.max.y<tib.min.y+kneeScale*.2)rig.knee.attach(registered.get(name));
  }}
  for(const [name,,kind,joints] of tissues)if(kind==='ligament'&&joints==='knee'&&registered.has(name))rig.hip.attach(registered.get(name));
  // Tibia is the support frame; the separate follower supplies relative excursion.
  for(const name of ['Medial meniscus.r','Lateral meniscus.r']){const obj=registered.get(name);if(obj)rig.knee.attach(obj)}
  scene.add(rig.patella);rig.patella.position.copy(k);rig.hip.attach(rig.patella);
  if(registered.get('Patella.r'))rig.patella.attach(registered.get('Patella.r'));
  patellaBasePosition.copy(rig.patella.position);
  patellaTracker.prepare({getMeshes,knee:rig.knee,flexAxis:activeFlexAxis});
  scene.add(axisGroup);axisGroup.position.copy(k);rig.hip.attach(axisGroup);

  meniscusFollower.prepare({getMeshes,knee:rig.knee,referenceContacts:kneeContactModel.profiles});
  buildAxis();kneeModelReady=true;updatePose();
  diagnostics('Provisional hip and knee centers. Tissue motion is uncalibrated.');
}
const axisReference=new THREE.Group();rig.hip.add(axisReference);
// Central shaft bands exclude the femoral head and articular ends.
function shaftGuide(name,parent){
 const points=[];for(const mesh of getMeshes(name)){mesh.updateWorldMatrix(true,false);const a=mesh.geometry.attributes.position;for(let i=0;i<a.count;i++)points.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld));}
 const lo=Math.min(...points.map(p=>p.y)),hi=Math.max(...points.map(p=>p.y)),length=hi-lo;
 const centroid=f=>{const band=points.filter(p=>Math.abs((p.y-lo)/length-f)<.06);return band.reduce((v,p)=>v.add(p),new THREE.Vector3()).multiplyScalar(1/band.length);};
 const low=centroid(.32),high=centroid(.68),direction=high.clone().sub(low).normalize();
 return [parent.worldToLocal(low.clone().addScaledVector(direction,-length*.4)),parent.worldToLocal(high.clone().addScaledVector(direction,length*.28))];
}
function buildAxis(){axisReference.clear();axisGroup.clear();const l=Math.max(kneeScale*1.35,.001);

 const line=(group,name,points,color,dashed=false)=>{const mat=dashed?new THREE.LineDashedMaterial({color,dashSize:kneeScale*.045,gapSize:kneeScale*.025,depthTest:false,depthWrite:false}):new THREE.LineBasicMaterial({color,depthTest:false,depthWrite:false});const o=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),mat);o.name=name;o.computeLineDistances();o.renderOrder=60;group.add(o);};

 // Fixed femoral condylar reference: projected onto the floor plane.
 const ml=new THREE.Vector3(...activeFlexAxis);ml.y=0;ml.normalize();
 const shaft=shaftGuide('Tibia.r',rig.knee),si=shaft[1].clone().sub(shaft[0]).normalize();
 const tibML=ml.clone().addScaledVector(si,-ml.dot(si)).normalize();
 const ap=new THREE.Vector3().crossVectors(tibML,si).normalize();
 // The motion pivot lies in the femoral condyles; the display triad belongs
 // at the proximal tibia, with that offset rotated together with the bone.
 const tibialOrigin=rig.knee.worldToLocal(nearBoneEnd('Tibia.r',.08,true));
 const tibialThrough=(direction,extent)=>through(direction,extent).map(p=>p.add(tibialOrigin));
 const through=(direction,extent)=>[direction.clone().multiplyScalar(-extent),direction.clone().multiplyScalar(extent)];
 line(axisGroup,'SI tibia',tibialThrough(si,l*.85),0x75d69c);
 line(axisGroup,'ML tibia',tibialThrough(tibML,l*.7),0x65caff);
 line(axisGroup,'AP tibia',tibialThrough(ap,l*.55),0xffbd72);
 line(axisReference,'SI femur',shaftGuide('Femur.r',rig.hip),0x75d69c,true);
 line(axisReference,'ML femur',through(ml,l*.7).map(p=>p.add(kneeBasePosition)),0x65caff,true);

}
function updatePose(){spinalArticulation.apply(focus==='spinal'&&mode==='kinesiology'?spinalRegion:'neck',focus==='spinal'&&mode==='kinesiology'?motion:'flex',focus==='spinal'&&mode==='kinesiology'?motionValue:0,breathEffort);const localDemoAngle=spinalSegmentAngles(spinalRegion,motion,motionValue).get(SPINAL_DEMO_JOINT)||0;spinalTissueFocus.update(motion,localDemoAngle);trackSpinalMotionFocus();if(!kneeModelReady)return;
 const moving=mode==='kinesiology'&&focus==='knee';
 const pose=kneePose(focus!=='knee'?'flex':motion,motionValue,sideSign,{anatomy:!moving,flexAxis:activeFlexAxis,coupled:coupledMotion,contactModel:kneeContactModel});const flex=pose.angles.flex;
 if(mode==='kinesiology'&&focus==='hip')pose.hip.copy(hipPose(motion,motionValue,sideSign));
 if(moving&&!patellaTrial)$('stageBadge').textContent=coupledMotion?'Joint Kinesiology · Knee':'Fixed axis · Comparison';
 const patellar=patellaTracker.pose(flex),patellaPosition=patellaBasePosition.clone().add(patellar.translation);
 const patellaRotation=patellar.rotation;
 if(patellaTrial){patellaPosition.copy(patellaBasePosition);patellaRotation.setFromAxisAngle(new THREE.Vector3(...activeFlexAxis),flex*KNEE_REVIEW.patellaArcFraction*Math.PI/180);}
 poseTarget={hip:pose.hip,knee:pose.knee,kneePosition:kneeBasePosition.clone().add(pose.translation),angles:pose.angles,screw:pose.coupledAxial,instantaneous:pose.instantaneous,extrapolated:pose.extrapolated,patella:patellaPosition,patellaRotation};
 if(focus==='ankle')ankleRig.set(motion,motionValue,mode==='kinesiology');else ankleRig.set('flex',0,false);
 const axisOn=$('axisToggle').checked;
 $('axisVisibility').dataset.state=axisOn?'on':'off';$('axisVisibility').querySelector('small').textContent=axisOn?'ON':'OFF';$('axisVisibility').setAttribute('aria-pressed',String(axisOn));
 axisGroup.visible=axisOn&&moving;
 axisReference.visible=axisOn&&moving;
 if(!boneReview){const p=teachingLigamentTendency(motion,motionValue);
 const markup=['mcl','lcl','acl','pcl'].map(key=>`<div class="ligItem"><strong>${key.toUpperCase()}</strong><span>${({'強調':'Emphasized','通常':'Baseline','角度依存':'Angle dependent','弛緩傾向':'Reduced restraint'})[p[key]]||'Baseline'}</span></div>`).join('');if($('ligamentStatus').innerHTML!==markup)$('ligamentStatus').innerHTML=markup;}
 const shown=Math.round(motionValue),breathReadout=breathEffort==='forced'?`${Math.round(Math.abs(motionValue-50)*2)}%`:`${shown}%`;
 $('angleReadout').textContent=focus==='ankle'?Math.abs(shown)+'°':motion==='stress'?(motionValue<0?'内反 ':motionValue>0?'外反 ':'')+Math.abs(shown)+'°':
   focus==='spinal'?spinalRegion==='thorax'&&motion==='breath'?breathReadout:`${motionValue>0?'+':''}${shown}°`:motion==='rot'?(motionValue<0?'内旋 ':motionValue>0?'外旋 ':'')+Math.abs(shown)+'°':`${Math.round(focus==='hip'?motionValue:flex)}°`;
}
function frame(target,extent){const d=Math.max(extent,.02);controls.target.copy(target);camera.position.copy(target).add(new THREE.Vector3(d*.5,d*.32,d*2.45));camera.near=Math.max(.0001,d/1500);camera.far=Math.max(1000,d*200);camera.updateProjectionMatrix();controls.update()}
function spinalFocusNames(region){
 const names=[...registered.keys()];
 const head=name=>isSpinalHeadStructure(name);
 const cervical=name=>/^(Atlas \(C1\)|Axis \(C2\)|Vertebra C\d+)$/i.test(name);
 const thoracic=name=>/^Vertebra T\d+$/i.test(name);
 const lumbar=name=>/^Vertebra L\d+$/i.test(name);
 const pelvis=name=>/^(Sacrum|Coccyx|Hip bone)(\.[lr])?$/i.test(name);
 const ribs=name=>/rib/i.test(name)||/sternum/i.test(name);
 const shoulder=name=>/^(Clavicle|Scapula)\./i.test(name);
 if(!region)return names.filter(name=>head(name)||cervical(name)||thoracic(name)||lumbar(name)||/^(Sacrum|Coccyx)$/i.test(name));
 if(region==='neck')return names.filter(name=>head(name)||cervical(name)||/^Vertebra T[12]$/i.test(name)||shoulder(name));
 if(region==='trunk')return names.filter(name=>thoracic(name)||lumbar(name)||pelvis(name)||ribs(name)||shoulder(name));
 return names.filter(name=>thoracic(name)||ribs(name)||shoulder(name));
}
function frameFocus(f=focus,spinalScope=null){if(!modelLoaded)return;
  if(f==='spinal'){
   if(spinalTissueIsolation){frameSpinalDemoJoint();return;}
   const box=new THREE.Box3();for(const name of spinalFocusNames(spinalScope)){const b=worldBox(name);if(b)box.union(b)}
   if(!box.isEmpty()){const center=box.getCenter(new THREE.Vector3()),extent=box.getSize(new THREE.Vector3()).length();frame(center,extent*.82);}return;
  }
 if(f==='body'&&fullBox){const d=fullBox.getSize(new THREE.Vector3()).length();frame(hipWorldPoint,d*.65);return;}
 if(f==='knee'&&kneeWorldPoint){frame(kneeModelReady?kneeObservation():kneeWorldPoint,kneeScale*3.1);return;}
 if(f==='ankle'&&ankleRig.ready){frame(ankleRig.center(),.21);return;}
 if(f==='hip'&&hipWorldPoint){frame(hipWorldPoint,kneeScale*4.2);return;}
}
function setFocus(f){if(focus==='spinal'&&f!=='spinal'){spinalTissueIsolation=false;spinalTissueReturnState=null;spinalLigamentState='fade';}if(jointDetailStates[focus])for(const kind of ['muscle','ligament'])jointDetailStates[focus][kind]=$(kind+'Details').open;if(jointDetailStates[f])for(const kind of ['muscle','ligament'])$(kind+'Details').open=jointDetailStates[f][kind];if(focus in axisStates)axisStates[focus]=$('axisToggle').checked;if(f in axisStates)$('axisToggle').checked=axisStates[f];if(f!=='body')selectedMuscleGroup[f]=null;if(focus!=='body')savedMotion[focus]=motion;if(f==='spinal'){spinalBoneStates.clear();spinalRegion='neck';breathEffort='quiet';spinalLigamentState='fade';spinalDiscState='fade';spinalTissueIsolation=false;spinalTissueReturnState=null;Object.assign(spinalValues,{flex:0,rot:0,side:0,breath:50});savedMotion.spinal='flex';}focus=f;if(f==='ankle'&&modelLoaded&&!ankleSolve)loadAnkleCache();motionValues=f==='ankle'?ankleValues:f==='hip'?hipValues:f==='spinal'?spinalValues:kneeValues;renderedMeniscusActive=mode==='kinesiology'&&f==='knee'?1:0;activeSelection=null;$('selectedStructure').textContent='Click a structure';$('floatingSelection').hidden=true;
 for(const el of document.querySelectorAll('[data-focus]'))el.classList.toggle('selected',el.dataset.focus===f);
 for(const [name,defaultState] of focusStates(f)){const kind=category.get(name);const state=f==='spinal'?(kind==='disc'?spinalDiscState:['ligament','fascia','aponeurosis','tendonSheath'].includes(kind)?spinalLigamentState:spinalDefaultMuscleState(name,kind,defaultState)):f==='ankle'&&['ligament','tendonSheath'].includes(kind)&&defaultState==='on'?'fade':defaultState;tissueStates.set(name,boneReview&&f==='knee'?(kind==='meniscus'||ligamentReview&&name in kneeLigamentBones?'on':'off'):state);}
 if(f!=='body'&&!(boneReview&&f==='knee'))tissueStates.set('Iliotibial tract.r','fade');
 if(f==='body'){axisStates.knee=false;axisStates.ankle=true;boneState='on';patellaState='fade';$('axisToggle').checked=false;bodyStates.clear();for(const name of registered.keys()){const kind=category.get(name);bodyStates.set(name,['fascia','aponeurosis','tendonSheath'].includes(kind)?'fade':'on');}Object.assign(bulkStates,{bone:'on',connective:'mixed',muscle:'on'});document.querySelectorAll('[data-body-details]').forEach(el=>el.open=false);Object.assign(kneeValues,{flex:90,rot:0,stress:0});Object.assign(hipValues,{flex:0,abd:0,rot:0});Object.assign(ankleValues,{flex:0,invert:0,adduct:0,compound:0});savedMotion.ankle='flex';savedMotion.hip=savedMotion.knee='flex';setMotion('flex');}
 updateModeUI();setMotion(f==='body'?'flex':f==='spinal'&&spinalRegion==='thorax'?'breath':savedMotion[f]);updatePose();updateVisibility();
 // Focus is an intentional framing operation; frame the target pose rather than an intermediate tween.
 if(poseTarget){Object.assign(renderedAngles,poseTarget.angles);renderedScrew=poseTarget.screw;rig.hip.quaternion.copy(poseTarget.hip);rig.knee.quaternion.copy(poseTarget.knee);rig.knee.position.copy(poseTarget.kneePosition);rig.patella.position.copy(poseTarget.patella);rig.patella.quaternion.copy(poseTarget.patellaRotation);modeTransition=false;scene.updateMatrixWorld(true);}
 if(f!=='ankle'){ankleRig.value=ankleRig.target=0;ankleRig.update(0,false,false);}
 frameFocus(f,f==='spinal'&&mode==='kinesiology'?spinalRegion:null);
}
function setPlaying(value){playing=value;if(value&&poseTarget&&(rig.hip.quaternion.angleTo(poseTarget.hip)>.001||rig.knee.quaternion.angleTo(poseTarget.knee)>.001))modeTransition=true;$('playMotion').textContent=value?'Pause':'Auto';$('playMotion').setAttribute('aria-pressed',String(value));}
function setMotion(m){setPlaying(false);playDirection=1;motion=m;motionValue=motionValues[m];
 for(const el of document.querySelectorAll('[data-motion]'))el.classList.toggle('selected',el.dataset.motion===m);
 const sl=$('motionSlider');const ranges={flex:[...KNEE.flexionRange,90,'伸展 / Extension 0°',`屈曲 / Flexion ${KNEE.flexionRange[1]}°`],rot:[-15,30,0,'内旋 / Internal 15°','外旋 / External 30°'],stress:[-3,3,0,'内反 / Varus 3°','外反 / Valgus 3°']};
 const spinal=[...spinalRange(spinalRegion,m),0],spinalLabels=m==='breath'?['呼気 / Expiration','吸気 / Inspiration']:m==='flex'?[`${Math.abs(spinal[0])}° 伸展 / Extension`,`${spinal[1]}° 屈曲 / Flexion`]:m==='rot'?['左回旋 / Left rotation','右回旋 / Right rotation']:['左側屈 / Left lateral flexion','右側屈 / Right lateral flexion'];
  const v=focus==='spinal'?[spinal[0],spinal[1],0,spinalLabels[0],spinalLabels[1]]:(focus==='ankle'?ankleRanges:focus==='hip'?hipRanges:ranges)[m];sl.min=v[0];sl.max=v[1];sl.step='.1';sl.value=motionValue;sl.setAttribute('aria-label',focus==='spinal'&&spinalRegion==='thorax'?'Breathing phase':'Joint angle');$('negativeLabel').textContent=v[3].replace(/ \/ [A-Za-z]+ /,' ');$('positiveLabel').textContent=v[4].replace(/ \/ [A-Za-z]+ /,' ');updatePose();if(focus==='spinal'&&mode==='kinesiology'&&modelLoaded)frameFocus('spinal',spinalRegion)}
function spinalMuscleGroupSection(key){
 if(key.includes('neck'))return ['頸部筋群 / Neck muscles','neck'];
 if(key.includes('trunk'))return ['体幹筋群 / Trunk muscles','trunk'];
 if(key.includes('quiet-')||key.includes('forced-')||key==='spinal-core')return ['胸郭・呼吸筋群 / Thoracic and respiratory muscles','thorax'];
 return ['体幹筋群 / Trunk muscles','trunk'];
}
function appendMuscleGroupButton(parent,key,group){
 const button=document.createElement('button');button.type='button';button.dataset.muscleGroup=key;button.classList.toggle('selected',selectedMuscleGroup[focus]===key);button.textContent=group.label;button.title=group.title||'';
 button.addEventListener('click',()=>applyMuscleGroup(key,group));parent.append(button);
}
function updateModeUI(){
 if(renderedMuscleListFocus!==focus){uiMuscleList(focus==='spinal');renderedMuscleListFocus=focus;}
 $('muscleDetails').open=focus!=='spinal';
 $('muscleGroups').replaceChildren();
  const spinalGroups=focus==='spinal'&&mode==='kinesiology'?spinalRegionMuscleGroups(spinalRegion,breathEffort):null;
 const spinalAnatomy=focus==='spinal'&&mode==='anatomy';$('muscleGroups').hidden=spinalAnatomy;$('muscleGroups').dataset.layout=spinalGroups?(Object.keys(spinalGroups).length===1?'spinal-single':'spinal-pair'):'';
  const groupSet=spinalAnatomy?{}:spinalGroups||muscleGroups[focus]||{};
 if(spinalGroups){
  const sections=new Map();for(const [key,group] of Object.entries(groupSet)){const [label,sectionKey]=spinalMuscleGroupSection(key);if(!sections.has(sectionKey))sections.set(sectionKey,{label,groups:[]});sections.get(sectionKey).groups.push([key,group]);}
  for(const {label,groups} of sections.values()){
   const section=document.createElement('section');section.className='spinalMuscleGroupSection';section.setAttribute('aria-label',label);
   const heading=document.createElement('div');heading.className='spinalMuscleGroupHeading';heading.textContent=label;section.append(heading);
   const buttons=document.createElement('div');buttons.className='spinalMuscleGroupButtons';buttons.setAttribute('role','group');buttons.setAttribute('aria-label',label);
   if(groups.length===1)buttons.dataset.count='1';for(const [key,group] of groups)appendMuscleGroupButton(buttons,key,group);section.append(buttons);$('muscleGroups').append(section);
  }
 }else for(const [key,group] of Object.entries(groupSet))appendMuscleGroupButton($('muscleGroups'),key,group);

 const moving=mode==='kinesiology',spinalMotion=focus==='spinal';$('spinalRegionSelector').hidden=!(moving&&spinalMotion);$('breathEffortToggle').hidden=!(moving&&spinalMotion&&spinalRegion==='thorax');for(const b of document.querySelectorAll('[data-breath-effort]'))b.classList.toggle('selected',b.dataset.breathEffort===breathEffort);
 for(const b of document.querySelectorAll('[data-spinal-region]'))b.classList.toggle('selected',b.dataset.spinalRegion===spinalRegion);
 const kinds=spinalMotion?spinalRegion==='thorax'?[]:[['flex','屈曲・伸展','Flexion / Extension'],['rot','体軸回旋','Axial rotation'],['side','側屈','Lateral flexion']]:focus==='ankle'?ankleKinds:focus==='hip'?[['flex','屈曲・伸展','Flexion / Extension'],['abd','外転・内転','Abduction / Adduction'],['rot','内旋・外旋','Rotation']]:[['flex','屈曲・伸展','Flexion / Extension'],['rot','内旋・外旋','Rotation'],['stress','内反・外反','Varus / Valgus']];
 document.querySelectorAll('[data-motion]').forEach((b,i)=>{b.hidden=!kinds[i];if(!kinds[i])return;b.dataset.motion=kinds[i][0];b.querySelector('span').textContent=kinds[i][1];b.querySelector('small').textContent=kinds[i][2];b.classList.toggle('selected',b.dataset.motion===motion);});
 $('motionSection').querySelector('.smallhead').textContent=spinalMotion?'脊柱運動 / Spinal motion':focus==='ankle'?'足関節運動 / Ankle motion':focus==='hip'?'股関節運動 / Hip motion':'膝関節運動 / Knee motion';
 $('sidebar').dataset.joint=focus;
$('jointConnectiveLabel').textContent=focus==='hip'?'靭帯 / Ligaments':'Connective tissues';

 $('bodyDisplay').hidden=focus!=='body';$('spinalDisplay').hidden=focus!=='spinal';$('patellaDisplay').hidden=focus!=='knee';$('hipBoneDisplay').hidden=focus!=='hip';$('patellaVisibility').hidden=focus!=='knee';$('axisVisibility').hidden=focus!=='knee';document.querySelectorAll('.jointDisplay').forEach(el=>el.hidden=focus==='body'||focus==='spinal'||boneReview&&focus==='knee');
 $('retinaculumVisibility').hidden=focus!=='ankle';$('jointConnectiveLabel').textContent='結合組織 / Connective tissues';$('hipBoneDisplay').hidden=focus!=='hip';$('ligamentList').hidden=false;if(focus==='ankle'){document.querySelectorAll('.jointDisplay').forEach(el=>el.hidden=true);$('patellaDisplay').hidden=false;$('patellaVisibility').hidden=true;$('axisVisibility').hidden=false;$('ligamentList').closest('.jointDisplay').hidden=false;$('jointConnectiveLabel').textContent='靭帯・腱 / Ligaments & tendons';$('muscleList').closest('.jointDisplay').hidden=false;}syncJointPresets();
 if(focus==='spinal')$('muscleList').closest('.jointDisplay').hidden=false;
 if(ligamentReview&&focus==='knee')$('ligamentList').closest('.jointDisplay').hidden=false;
 $('ligamentTendency').hidden=boneReview||focus!=='knee';$('axisLabel').title=focus==='ankle'?'選択した運動の回転軸 / Rotation axis for the selected motion (teaching reference).':'Femur: fixed shaft and horizontal condylar reference (dashed). Tibia: three axes sharing one origin (solid). Shaft estimates; FTA is not calibrated.';
 $('motionSection').hidden=!(moving&&focus!=='body');
 $('playMotion').hidden=!(moving&&focus!=='body');
 $('sectionEyebrow').textContent=moving?'MODE 2':'MODE 1';
 $('sectionTitle').textContent=({body:'Whole Body',hip:'股関節 / Hip',knee:'膝関節 / Knee',ankle:'足関節 / Ankle',spinal:'脊柱 / Spinal'})[focus];
 $('stageBadge').textContent=moving?(focus==='spinal'?(spinalTissueIsolation?'T6–T7 · Intervertebral segment':`Segmental Kinesiology · ${spinalRegions.find(r=>r.id===spinalRegion)?.en||'Spinal'}`):focus==='ankle'?'Joint Kinesiology · Ankle':focus==='knee'?(patellaTrial?'Patella arc test · Rejected':coupledMotion?'Joint Kinesiology · Knee':'Fixed axis · Comparison'):'Joint Kinesiology · Hip'):'Anatomy';
}
function setMode(m){if(mode===m)return;if(focus==='spinal'&&m==='anatomy'&&spinalTissueIsolation){spinalTissueIsolation=false;spinalTissueReturnState=null;spinalLigamentState='fade';}mode=m;modeTransition=true;
 for(const el of document.querySelectorAll('[data-mode]'))el.classList.toggle('selected',el.dataset.mode===m);
 if(focus==='spinal'&&m==='anatomy'){selectedMuscleGroup.spinal=null;resetSpinalMuscleStates();updateVisibility();}
 updateModeUI();updatePose();if(focus==='spinal'&&modelLoaded)frameFocus('spinal',m==='kinesiology'?spinalRegion:null);
 // Deliberately preserve camera, focus, selection, tissue states and common UI.
}
function setView(v){if(!modelLoaded)return;const target=controls.target.clone(),d=Math.max(camera.position.distanceTo(target),.01);
 const dirs={front:[0,0,1],back:[0,0,-1],lateral:[sideSign,0,0],medial:[-sideSign,0,0],iso:[sideSign*.8,.4,1]};camera.position.copy(target).add(new THREE.Vector3(...dirs[v]).normalize().multiplyScalar(d));camera.up.set(0,1,0);controls.update();}
 function spinalMuscleRegion(name){
  if(/capitis|colli|scalen|sternocleidomastoid|rectus anterior capitis|rectus lateralis capitis|obliquus .*capitis/i.test(name))return 'neck';
  if(/diaphragm|intercostal|transversus thoracis|serratus posterior/i.test(name))return 'thorax';
  if(/rectus abdominis|abdominal oblique|transversus abdominis|psoas|quadratus lumborum/i.test(name))return 'abdomen';
  if(/trapezius|rhomboid|latissimus|serratus anterior/i.test(name))return 'shoulder';
  if(/pubococcygeus|iliococcygeus|coccygeus|pelvic floor/i.test(name))return 'pelvic';
  if(/iliocostalis|longissimus|spinalis|semispinalis|multifidus|rotatores|interspinal|intertransvers|erector spinae/i.test(name))return 'back';
  return 'other';
 }
 function makeTissueButton(name,jp,kind){
  const b=document.createElement('button');b.type='button';b.dataset.tissue=name;
  const title=document.createElement('span');title.textContent=jp;const state=document.createElement('small');b.append(title,state);
  const color=muscleColors[name]||tendonColors[name]||tendonSheathColors[name]||aponeurosisColors[name]||fasciaColors[name]||hipLigamentColors[name]||ankleLigamentColors[name]||({tendon:0xd8cbb2,tendonSheath:0xb9c8cf,aponeurosis:0xd0c4ae,fascia:0xc7bda9})[kind];if(color)b.style.setProperty('--tissue-color','#'+color.toString(16).padStart(6,'0'));
  b.addEventListener('click',()=>cycleTissue(name));return b;
 }
 function uiMuscleList(groupSpinal=false){
  const muscleList=$('muscleList'),ligamentList=$('ligamentList');muscleList.replaceChildren();ligamentList.replaceChildren();
  if(groupSpinal){
   const regions=[['neck','頸部 / Neck'],['back','背部・脊柱 / Back & spine'],['thorax','胸郭 / Thorax'],['abdomen','腹部 / Abdomen'],['shoulder','肩甲帯 / Shoulder girdle'],['pelvic','骨盤底 / Pelvic floor'],['other','その他 / Other']];
   const groups=new Map(regions.map(([key,label])=>[key,{label,items:[]} ]));
   for(const [name,jp,kind] of tissues){if(ankleRetinaculumNames.has(name))continue;if(kind==='muscle')groups.get(spinalMuscleRegion(name)).items.push([name,jp,kind]);else ligamentList.append(makeTissueButton(name,jp,kind));}
   for(const [key,{label,items}] of groups){if(!items.length)continue;const section=document.createElement('section');section.className='spinalAnatomicalMuscleGroup';const heading=document.createElement('div');heading.className='spinalAnatomicalMuscleHeading';heading.textContent=label;section.append(heading);const list=document.createElement('div');list.className='tissueList';for(const item of items)list.append(makeTissueButton(...item));section.append(list);muscleList.append(section);}
   return;
  }
  for(const [name,jp,kind] of tissues){if(ankleRetinaculumNames.has(name))continue;(kind==='muscle'?muscleList:ligamentList).append(makeTissueButton(name,jp,kind));}
 }
function highlightSelected(name){for(const [k,m] of originalMaterials){const picked=k===name&&visibleStates.get(k)!=='off';m.emissive.setHex(picked?0x2e7baa:0x000000);m.emissiveIntensity=picked?.12:0;}}
let selectionPoint=null;
function positionSelection(){const el=$('floatingSelection');if(el.hidden||!selectionPoint)return;
 const viewport=$('viewport').getBoundingClientRect(),gap=14,pad=8;
 let x=selectionPoint.x+gap,y=selectionPoint.y+gap;
 if(x+el.offsetWidth>viewport.width-pad)x=selectionPoint.x-el.offsetWidth-gap;
 if(y+el.offsetHeight>viewport.height-pad)y=selectionPoint.y-el.offsetHeight-gap;
 el.style.left=Math.max(pad,Math.min(x,viewport.width-el.offsetWidth-pad))+'px';
 el.style.top=Math.max(pad,Math.min(y,viewport.height-el.offsetHeight-pad))+'px';
}
function selectStructure(name,{point=null,showFloating=true}={}){activeSelection=name;highlightSelected(name);
 if(point){const rect=$('viewport').getBoundingClientRect();selectionPoint={x:point.x-rect.left,y:point.y-rect.top};}
 $('hoverPopup').hidden=true;
 for(const id of ['selectedStructure','floatingSelection']){const el=$(id);el.replaceChildren();
  const title=document.createElement('div');title.className='selectedName';title.textContent=japaneseName(name)||englishName(name);el.append(title);
  if(id==='floatingSelection'){const en=document.createElement('div');en.className='selectedEnglish';en.textContent=englishName(name);el.append(en);}
  if(name==='Patella.r'||focus==='body'||focus==='spinal'&&category.get(name)==='bone'||category.get(name)!=='bone'){const button=document.createElement('button');const state=name==='Patella.r'?(focus==='body'?bodyStates.get(name)||'on':patellaState):focus==='body'?bodyStates.get(name)||'on':focus==='spinal'&&category.get(name)==='bone'?spinalBoneStates.get(name)||boneState:tissueStates.get(name)||'off';button.textContent=state==='fade'?'Fade':state.toUpperCase();button.title='Selected structure only';button.addEventListener('click',()=>name==='Patella.r'?cyclePatella():focus==='body'?cycleBodyStructure(name):focus==='spinal'&&category.get(name)==='bone'?cycleSpinalBone(name):cycleTissue(name));el.append(button);}
  else {const label=document.createElement('small');label.textContent='Skeleton · ON';el.append(label);}
 }
 $('floatingSelection').hidden=!showFloating;positionSelection();
}
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let mouseDown=null;
function hitAt(x,y){const r=renderer.domElement.getBoundingClientRect();pointer.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);
 raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(scene.children,true);
 for(const hit of hits){const o=hit.object;if(meshInfo.has(o)&&o.visible)return meshInfo.get(o)}return null;
}
renderer.domElement.addEventListener('pointerdown',e=>{mouseDown={x:e.clientX,y:e.clientY,t:performance.now()}});
renderer.domElement.addEventListener('pointerup',e=>{if(!mouseDown)return;const dist=Math.hypot(e.clientX-mouseDown.x,e.clientY-mouseDown.y);if(dist<9&&performance.now()-mouseDown.t<550){const name=hitAt(e.clientX,e.clientY);if(name)selectStructure(name,{point:{x:e.clientX,y:e.clientY}});else $('floatingSelection').hidden=true;}mouseDown=null});
renderer.domElement.addEventListener('pointermove',e=>{if(e.buttons){$('hoverPopup').hidden=true;if(mouseDown&&Math.hypot(e.clientX-mouseDown.x,e.clientY-mouseDown.y)>=9)$('floatingSelection').hidden=true;return}
 const name=hitAt(e.clientX,e.clientY),axis=focus==='ankle'?ankleRig.hoverAxis(raycaster):null,tip=$('hoverPopup');if(!axis&&(!name||(! $('floatingSelection').hidden&&name===activeSelection))){tip.hidden=true;return}
 tip.hidden=false;tip.replaceChildren();let strong=document.createElement('strong');strong.textContent=axis?axis[0]:japaneseName(name)||englishName(name);let sub=document.createElement('small');sub.textContent=axis?axis[1]:name.replace(/\.[rl]$/,'');tip.append(strong,sub);if(!axis&&ankleLigamentFollower.cues?.[name]){const cue=ankleLigamentFollower.cues[name],note=document.createElement('span');note.style.cssText='display:block;font-size:11px;margin-top:4px';note.textContent=cue.engagement>.1?(cue.basis==='restraint'?'制動への関与（切離試験に基づく模式表示）':'緊張傾向（文献に基づく模式表示）'):cue.slack>.1?'相対的に低緊張（たるみは模式表示）':'強調なし（弛緩の判定ではありません）';tip.append(note);}else if(!axis&&focus==='ankle'&&mode==='kinesiology'&&ankleLigamentColors[name]){const note=document.createElement('span');note.style.cssText='display:block;font-size:11px;margin-top:4px';note.textContent='この運動の緊張判定は未設定';tip.append(note);}
 const b=$('viewport').getBoundingClientRect();tip.style.left=Math.min(e.clientX-b.left+12,b.width-220)+'px';tip.style.top=Math.max(10,e.clientY-b.top-48)+'px';
});
renderer.domElement.addEventListener('pointerleave',()=>{$('hoverPopup').hidden=true});
function size(){const w=host.clientWidth,h=host.clientHeight;if(w<1||h<1)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);positionSelection()}
new ResizeObserver(size).observe(host);size();
uiMuscleList(focus==='spinal');renderedMuscleListFocus=focus;
for(const b of document.querySelectorAll('[data-bulk]'))b.addEventListener('click',()=>cycleBulk(b.dataset.bulk));
for(const b of document.querySelectorAll('[data-mode]'))b.addEventListener('click',()=>setMode(b.dataset.mode));
for(const b of document.querySelectorAll('[data-focus]'))b.addEventListener('click',()=>setFocus(b.dataset.focus));
for(const b of document.querySelectorAll('[data-spinal-region]'))b.addEventListener('click',()=>{spinalTissueIsolation=false;spinalTissueReturnState=null;spinalLigamentState='fade';selectedMuscleGroup.spinal=null;resetSpinalMuscleStates();spinalRegion=b.dataset.spinalRegion;breathEffort='quiet';spinalValues.flex=spinalValues.rot=spinalValues.side=0;spinalValues.breath=spinalRegion==='thorax'?50:0;motionValues=spinalValues;const nextMotion=spinalRegion==='thorax'?'breath':'flex';savedMotion.spinal=nextMotion;updateModeUI();setMotion(nextMotion);updateVisibility();frameFocus('spinal',spinalRegion);});
for(const b of document.querySelectorAll('[data-view]'))b.addEventListener('click',()=>setView(b.dataset.view));
for(const b of document.querySelectorAll('[data-motion]'))b.addEventListener('click',()=>setMotion(b.dataset.motion));
for(const b of document.querySelectorAll('[data-breath-effort]'))b.addEventListener('click',()=>{breathEffort=b.dataset.breathEffort;spinalValues.breath=50;motionValues=spinalValues;updateModeUI();setMotion('breath',true);});
$('axisToggle').addEventListener('change',updatePose);
$('axisVisibility').addEventListener('click',()=>{$('axisToggle').checked=!$('axisToggle').checked;updatePose();});
 $('motionSlider').addEventListener('input',e=>{setPlaying(false);motionValue=+e.target.value;motionValues[motion]=motionValue;updatePose()});
$('playMotion').addEventListener('click',()=>setPlaying(!playing));
$('resetPose').addEventListener('click',()=>{motionValues[motion]=focus==='spinal'&&motion==='breath'?50:focus==='hip'||focus==='ankle'||focus==='spinal'?0:motion==='flex'?90:0;setMotion(motion)});
$('mobilePanel').addEventListener('click',()=>{$('sidebar').classList.toggle('collapsed');size()});
if(matchMedia('(max-width:740px)').matches)$('sidebar').classList.add('collapsed');
async function tagModelSource(name,root,data){
 if(!globalThis.crypto?.subtle)throw Error('Open this lesson over HTTPS or localhost to verify models.');
 const digest=await crypto.subtle.digest('SHA-256',data),hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 if(data.byteLength!==MODEL_ASSETS[name]?.bytes||hash!==MODEL_ASSETS[name]?.sha256)throw Error(name+'.glb does not match the reviewed model version.');
 root.userData.atlasSourceHash=hash;
}
async function loadOne(name){const errs=[];for(const base of BASES){try{
 const url=new URL(base+name+'.glb',location.href),controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);let response;
 try{response=await fetch(url,{signal:controller.signal});if(!response.ok)throw Error('HTTP '+response.status);var data=await response.arrayBuffer();}finally{clearTimeout(timer);}
 let decodeTimer;const gltf=await Promise.race([loader.parseAsync(data,new URL('.',url).href),new Promise((_,reject)=>{decodeTimer=setTimeout(()=>reject(Error('Model decoding timed out')),15000);})]).finally(()=>clearTimeout(decodeTimer));
 await tagModelSource(name,gltf.scene,data);modelSources.set(name,gltf.scene);return name+': loaded';
 }catch(err){errs.push((new URL(base,location.href)).hostname+': '+String(err.message||err).slice(0,80))}}
 throw Error(`${name}.glb — ${errs.join(' / ')}`)}
async function afterLoad(){
 // Rebuild from pristine sources so manual retries cannot accumulate rotations or duplicate meshes.
 ankleMotionCache?.dispose();ankleMotionCache=null;ankleCacheLoad=null;ankleRetinaculumFollower.clear();ankleMuscleFollower.clear();ankleLigamentFollower.clear();ankleRig.clear();spinalTissueFocus.clear();spinalArticulation.clear();spinalMuscleNames.clear();poseTarget=null;modelLoaded=false;kneeModelReady=false;tissueFollower.clear();ligamentFollower.clear();meniscusFollower.clear();
 for(const obj of registered.values())obj.removeFromParent();for(const root of liveRoots)root.removeFromParent();liveRoots.length=0;
 for(const m of originalMaterials.values())m.dispose();
 registered.clear();originalMaterials.clear();category.clear();meshInfo.clear();visibleStates.clear();skeletonBounds.clear();
 rig.hip.quaternion.identity();rig.knee.quaternion.identity();rig.patella.quaternion.identity();
 for(const [sys,source] of modelSources){const root=source.clone(true);root.traverse(o=>{if(o.isMesh)o.visible=false});scene.add(root);liveRoots.push(root);register(root,sys);}
 if(!registered.has('Femur.r')||!registered.has('Tibia.r'))throw Error('Femur.r / Tibia.r not found');
 flatten();isolateRectusAbdominis();const supplementBones=new Map();for(const [name,obj] of registered)if(/^(Tibia|Fibula|Talus|Calcaneus|Navicular bone|Cuboid bone|.*cuneiform bone|.*metatarsal bone)\.r$/.test(name))supplementBones.set(name,new BoneSurface(obj,getMeshes(name)));for(const e of createAnkleSupplements(supplementBones)){e.mesh.removeFromParent();scene.add(e.mesh);registered.set(e.name,e.mesh);category.set(e.name,'ligament');}assignMaterials();const allBones=[...registered.keys()].filter(n=>category.get(n)==='bone');fullBox=new THREE.Box3();for(const nm of allBones){const b=worldBox(nm);if(b)fullBox.union(b)}
 prepareRig();spinalArticulation.prepare({registered,worldBox,category,getMeshes});spinalMuscleNames.clear();for(const binding of spinalArticulation.muscleBindings)spinalMuscleNames.add(binding.name);spinalTissueFocus.prepare({registered,getMeshes,worldBox,articulation:spinalArticulation,meshInfo,materialFor:name=>originalMaterials.get(name)?.clone()||new THREE.MeshStandardMaterial({color:0xe3d0b2,roughness:.83,side:THREE.DoubleSide})});if(!ankleCalibration){const response=await fetch('config/ankle.json');if(!response.ok)throw Error('Ankle configuration unavailable');ankleCalibration=await response.json();}ankleRig.prepare({registered,parent:rig.knee,calibration:ankleCalibration});for(const [name] of ankleStaticMuscles)if(registered.has(name))ankleRig.mt.attach(registered.get(name));scene.updateMatrixWorld(true);captureJointSurfaces();ligamentFollower.prepare({getMeshes,sourceHash:modelSources.get('joints')?.userData.atlasSourceHash,bones:{femur:registered.get('Femur.r'),'Tibia.r':registered.get('Tibia.r'),'Fibula.r':registered.get('Fibula.r')}});tissueFollower.prepare({tissues,getMeshes,hipCenter:hipWorldPoint,kneeCenter:kneeWorldPoint});ankleLigamentFollower.prepare({getMeshes,registered});ankleMuscleFollower.prepare({getMeshes,registered,ligamentFollower:ankleLigamentFollower});ankleRetinaculumFollower.prepare({getMeshes,muscleFollower:ankleMuscleFollower});if(!ankleSolve){ankleMotionCache=new AnkleMotionCache(ankleLigamentFollower,ankleMuscleFollower,ankleRetinaculumFollower,{audit:new URLSearchParams(location.search).has('qa')});if(new URLSearchParams(location.search).get('focus')==='ankle')await ankleMotionCache.load();}uiBodyLists();modelLoaded=true;
 for(const name of allBones){const root=registered.get(name);root.updateWorldMatrix(true,true);const box=new THREE.Box3();
  for(const mesh of getMeshes(name)){mesh.geometry.computeBoundingBox();const mb=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);box.union(mb);}
  const inv=root.matrixWorld.clone().invert();const corners=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])corners.push(new THREE.Vector3(x,y,z).applyMatrix4(inv));skeletonBounds.set(name,corners);
 }
 updateVisibility();setFocus('body');
 if(new URLSearchParams(location.search).get('focus')==='ankle'){setFocus('ankle');setMode('kinesiology');}
  if(new URLSearchParams(location.search).get('focus')==='spinal'){setFocus('spinal');setMode('kinesiology');}
 if(boneReview||muscleReview){setFocus('knee');setMode('kinesiology');updatePose();setView('lateral');}
 $('loadOverlay').hidden=true;status('Ready');diagnostics(`Structures: ${registered.size}; bones: ${allBones.length}\nProvisional centers and axes — not calibrated.\nScrew-home and patellar tracking are illustrative.`);
}
async function boot(){status('Loading');
 const results=await Promise.allSettled(assets.map(loadOne));
 const got=results.filter(r=>r.status==='fulfilled').map(r=>r.value);
 const errs=results.filter(r=>r.status==='rejected').map(r=>String(r.reason));
 if(modelSources.has('skeletal')){
  try{await afterLoad();diagnostics(got.join('\n')+'\n'+(errs.length?'Unavailable assets:\n'+errs.join('\n')+'\n':'')+$('diagnostics').textContent)}
  catch(e){status('Initialization failed');const overlay=$('loadOverlay'),heading=document.createElement('strong'),detail=document.createElement('small');heading.textContent='3D initialization failed';detail.textContent=String(e?.stack||e);detail.style.cssText='max-width:min(90vw,720px);max-height:45vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;text-align:left';overlay.replaceChildren(heading,detail);diagnostics(String(e?.stack||e));console.error(e)}
 }else{
  status('Load failed');$('loadOverlay').innerHTML='<strong>Bone models unavailable</strong><small>See Diagnostics or load GLB files</small>';
  diagnostics(errs.join('\n')||'Femur.r / Tibia.r not found');
 }
}
$('manualFiles').addEventListener('change',async e=>{try{for(const f of e.target.files){const system=f.name.toLowerCase().replace(/\.glb$/,'');if(!assets.includes(system))continue;const data=await f.arrayBuffer(),gltf=await loader.parseAsync(data,'');await tagModelSource(system,gltf.scene,data);modelSources.set(system,gltf.scene)}await afterLoad()}catch(err){diagnostics(String(err));console.error(err)}});
let lastTick=performance.now();
function tick(now=performance.now()){const frameStarted=performance.now();requestAnimationFrame(tick);const dt=Math.min((now-lastTick)/1000,.05);lastTick=now;
 const advancing=playing&&!modeTransition&&mode==='kinesiology'&&focus!=='body'&&modelLoaded;
  if(advancing){const slider=$('motionSlider'),next=advancePlayback(motionValue,playDirection,dt,+slider.min,+slider.max,focus==='ankle'?12:focus==='hip'?42:focus==='spinal'?18:playbackSpeed[motion]);motionValue=next.value;playDirection=next.direction;motionValues[motion]=motionValue;slider.value=motionValue;updatePose();}
 if(poseTarget){const before=kneeObservation();const t=1-Math.exp(-dt*10);rig.hip.quaternion.slerp(poseTarget.hip,t);
  // Interpolate angles, then re-evaluate the coupled path; never interpolate
  // translations independently of rotation or show a target axis on a lagging bone.
  for(const key of ['flex','rot','valgus'])renderedAngles[key]+= (poseTarget.angles[key]-renderedAngles[key])*(advancing?1:t);
  renderedScrew+=(poseTarget.screw-renderedScrew)*(advancing?1:t);
  const drawn=kneePose(focus!=='knee'?'flex':motion,motionValue,sideSign,{flexAxis:activeFlexAxis,coupled:coupledMotion,anglesOverride:renderedAngles,coupledRotationOverride:renderedScrew,contactModel:kneeContactModel});renderedContact=drawn;
  rig.knee.quaternion.copy(drawn.knee);rig.knee.position.copy(kneeBasePosition).add(drawn.translation);
  const neutral=Math.abs(renderedAngles.rot)+Math.abs(renderedAngles.valgus)<1e-8?drawn:kneePose(focus!=='knee'?'flex':motion,motionValue,sideSign,{flexAxis:activeFlexAxis,coupled:coupledMotion,anglesOverride:{flex:renderedAngles.flex,rot:0,valgus:0},coupledRotationOverride:renderedScrew,contactModel:kneeContactModel,diagnostic:false});
  renderedMeniscusActive+=((mode==='kinesiology'&&focus==='knee'?1:0)-renderedMeniscusActive)*(advancing?1:t);
  meniscusFollower.update(renderedAngles.flex,{pose:drawn,neutral,active:renderedMeniscusActive});
  if(!patellaTrial){const p=patellaTracker.pose(renderedAngles.flex);rig.patella.position.copy(patellaBasePosition).add(p.translation);rig.patella.quaternion.copy(p.rotation);}else{rig.patella.position.lerp(poseTarget.patella,t);rig.patella.quaternion.slerp(poseTarget.patellaRotation,t);}axisGroup.position.copy(rig.knee.position);axisGroup.quaternion.copy(rig.knee.quaternion);

  // Follow the moving right knee without changing the user's viewing direction, zoom or pan offset.
  if(modelLoaded&&focus==='knee'){const delta=kneeObservation().sub(before);camera.position.add(delta);controls.target.add(delta);}
  if(modeTransition&&rig.hip.quaternion.angleTo(poseTarget.hip)<.001&&rig.knee.quaternion.angleTo(poseTarget.knee)<.001&&rig.knee.position.distanceTo(poseTarget.kneePosition)<.00001)modeTransition=false;
 }
 ankleRig.update(dt,focus==='ankle',$('axisToggle').checked);scene.updateMatrixWorld(true);ligamentFollower.update();ankleLigamentFollower.cues=ankleTensionCues(ankleRig.kind,ankleRig.value,focus==='ankle'&&mode==='kinesiology',ankleRig.stAxis);if(ankleSolve&&!ankleBakeBusy)ankleLigamentFollower.update(dt);if(focus!=='ankle')ankleMuscleFollower.update(false);tissueFollower.update(rig.hip.quaternion,rig.knee.quaternion,now,{excludeNames:focus==='ankle'?ankleMuscleNames:focus==='spinal'?spinalMuscleNames:null,kneeActive:renderedMeniscusActive,flexion:renderedAngles.flex,translation:rig.knee.position.clone().sub(kneeBasePosition),patellaRotation:rig.patella.quaternion,patellaTranslation:rig.patella.position.clone().sub(patellaBasePosition)});const ankleStarted=performance.now();if(focus==='ankle'&&ankleMotionCache)ankleMotionCache.update(ankleRig.kind,ankleRig.value);if(focus==='ankle'&&ankleSolve&&!ankleBakeBusy){ankleMuscleFollower.forcedTendonNames=ankleRetinaculumFollower.requiredTendons();ankleMuscleFollower.update(true);}if(ankleSolve&&!ankleBakeBusy||focus!=='ankle')ankleRetinaculumFollower.update(focus==='ankle');if(focus!=='ankle'&&ankleMotionCache)ankleMotionCache.reset();ankleFrameMs=performance.now()-ankleStarted;updateMusclePresentation(now);controls.update();scene.updateMatrixWorld(true);updateLigamentPresentation(now);fadeLeftSkeleton();renderer.render(scene,camera);ankleTotalFrameMs=performance.now()-frameStarted;
}tick();boot();
// Read-only snapshots use ?qa; offline geometry generation uses ?ankle-solve.
if(new URLSearchParams(location.search).has('qa'))window.atlasAnkleStateQA=()=>({...ankleRig.snapshot(),ligamentSettling:!!ankleLigamentFollower.settling,retinaculumSettling:!!ankleMotionCache?.retAsync?.pendingWork,retinaculumError:ankleMotionCache?.retAsync?.error});
if(new URLSearchParams(location.search).has('qa'))window.atlasQA=()=>({modelRevision:MODEL_REVISION,modelHashes:Object.fromEntries([...modelSources].map(([name,root])=>[name,root.userData.atlasSourceHash])),mode,focus,patellaState,patellaNDC:worldBox('Patella.r')?.getCenter(new THREE.Vector3()).project(camera).toArray(),renderedMeniscusActive,contactStatus:kneeContactModel?.status,contacts:renderedContact?.contacts,menisci:meniscusFollower.snapshot(),coupledAxial:renderedScrew,renderedAngles:{...renderedAngles},coupledMotion,kneeTranslation:rig.knee.position.clone().sub(kneeBasePosition).toArray(),instantaneous:renderedContact?.instantaneous,extrapolated:poseTarget?.extrapolated,axisTrial,patellaTrial,condyleReview,activeFlexAxis:[...activeFlexAxis],patellaRotation:rig.patella.quaternion.toArray(),patellaCenter:worldBox('Patella.r')?.getCenter(new THREE.Vector3()).toArray(),playing,playDirection,followers:tissueFollower.snapshot(),bodyStates:Object.fromEntries(bodyStates),bulkStates:{...bulkStates},landmarkReview,landmarkNDC:landmarkReview?new THREE.Vector3(...landmarkReview.center).sub(hipWorldPoint).applyQuaternion(rig.hip.quaternion).add(hipWorldPoint).project(camera).toArray():null,motion,motionValue,motionValues:{...motionValues},calibration:{status:KNEE.status,hipCenter:hipWorldPoint?.toArray(),kneeCenter:kneeWorldPoint?.toArray(),axes:{flex:[...activeFlexAxis],axial:[0,1,0],stress:[0,0,1]},sideSign},camera:camera.position.toArray(),target:controls.target.toArray(),states:Object.fromEntries(tissueStates),tissueMeshes:tissues.map(([n])=>({name:n,meshIds:getMeshes(n).map(m=>m.uuid),group:bulkGroup(n,category.get(n)),color:originalMaterials.get(n)?.color.getHex(),count:getMeshes(n).length,visible:getMeshes(n).every(m=>m.visible),opacity:originalMaterials.get(n)?.opacity})),ankleLigaments:ankleLigamentFollower.snapshot(),ankleLigamentAudit:stableLigamentAudit(ankleLigamentFollower),ankle:ankleRig.snapshot(),focusNDC:(focus==='ankle'?ankleRig.center():focus==='knee'?kneeObservation():hipWorldPoint?.clone())?.project(camera).toArray(),bones:[...category].filter(([,k])=>k==='bone').map(([n])=>({name:n,group:bulkGroup(n,category.get(n)),visible:getMeshes(n).every(m=>m.visible),opacity:originalMaterials.get(n).opacity})),registered:[...registered.keys()],hip:rig.hip.quaternion.toArray(),knee:rig.knee.quaternion.toArray()});

if(new URLSearchParams(location.search).has('qa'))window.atlasSurfaceQA=()=>Object.fromEntries(Object.entries(jointSurfaces).map(([key,vertices])=>[key,vertices.map(({mesh,index})=>new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,index).applyMatrix4(mesh.matrixWorld).toArray())]));
if(new URLSearchParams(location.search).has('qa'))window.atlasMeshQA=name=>{
 if(!['Femur.r','Tibia.r','Fibula.r','Patella.r','Medial meniscus.r','Lateral meniscus.r',...Object.keys(kneeLigamentBones)].includes(name))return null;
 return getMeshes(name).map(mesh=>{mesh.updateWorldMatrix(true,false);const positions=[],a=mesh.geometry.attributes.position;for(let i=0;i<a.count;i++)positions.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld).toArray());return {positions,indices:mesh.geometry.index?Array.from(mesh.geometry.index.array):null};});
};

if(new URLSearchParams(location.search).has('qa'))window.atlasContactQA=()=>kneeContactModel;
if(new URLSearchParams(location.search).has('qa'))window.atlasTrackingQA=()=>patellaTracker.snapshot();
if(new URLSearchParams(location.search).has('qa'))window.atlasMeniscusSupportQA=()=>({surface:meniscusFollower.surface,entries:meniscusFollower.entries.map(e=>({name:e.name,points:e.points.map(p=>p.toArray()),offsets:e.offsets,loadWeights:e.loadWeights}))});

if(new URLSearchParams(location.search).has('qa'))window.atlasAxisQA=()=>({visible:axisGroup.visible&&axisReference.visible,names:[...axisGroup.children,...axisReference.children].map(o=>o.name),segments:[...axisGroup.children,...axisReference.children].map(o=>{const a=o.geometry.attributes.position;return [0,1].map(i=>o.localToWorld(new THREE.Vector3().fromBufferAttribute(a,i)).toArray())}),directions:[...axisGroup.children,...axisReference.children].map(o=>{const a=o.geometry.attributes.position;return new THREE.Vector3().fromBufferAttribute(a,1).sub(new THREE.Vector3().fromBufferAttribute(a,0)).normalize().applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())).toArray()})});

if(new URLSearchParams(location.search).has('qa'))window.atlasLigamentQA=()=>({entries:ligamentFollower.snapshot(),bindings:ligamentFollower.entries.map(e=>({name:e.name,proximal:e.pinned.proximal.map(i=>({index:i,expected:e.rest[i].clone().applyMatrix4(e.femur.matrixWorld).toArray()})),distal:e.pinned.distal.map(i=>({index:i,expected:e.rest[i].clone().applyMatrix4(e.femRest).applyMatrix4(e.distalRestInverse).applyMatrix4(e.distal.matrixWorld).toArray()}))}))});

function updateLigamentPresentation(now){
 for(const [name,color] of Object.entries(ankleLigamentColors)){
  const mat=originalMaterials.get(name);if(!mat)continue;
  const cue=ankleLigamentFollower.cues?.[name],g=cue?.engagement||0,state=visibleStates.get(name);
  const appearance=ankleTensionAppearance(g,now,state);
  mat.color.setHex(color).offsetHSL(0,appearance.saturation,0).multiplyScalar(1-appearance.darkening);
  mat.emissive.setHex(color);mat.emissiveIntensity=appearance.glow;
  if(activeSelection===name&&state!=='off')mat.emissiveIntensity+=.065;
 }

 const active=mode==='kinesiology'&&focus==='knee',scores=ligamentEngagement(renderedAngles);
 for(const name of Object.keys(kneeLigamentBones)){
  const mat=originalMaterials.get(name);if(!mat)continue;
  const key=name.startsWith('Anterior')?'acl':name.startsWith('Posterior')?'pcl':name.startsWith('Fibular')?'lcl':'mcl',base=new THREE.Color(materialPalette[key]),state=visibleStates.get(name);
  mat.color.copy(base);mat.emissive.setHex(0);mat.emissiveIntensity=0;
  if(active&&state!=='off'){
   const appearance=ligamentAppearance(scores[key],now,state);
   mat.color.lerp(new THREE.Color(0xe0e7ed),appearance.paleness);mat.opacity=appearance.opacity;mat.transparent=mat.opacity<.995;mat.depthWrite=mat.opacity>.96;
   mat.emissive.copy(base);mat.emissiveIntensity=appearance.glow;
  }else{mat.opacity=state==='fade'?.3:1;mat.transparent=state==='fade';mat.depthWrite=state!=='fade';}
  if(activeSelection===name&&state!=='off'){mat.emissive.lerp(new THREE.Color(0x2e7baa),.12);mat.emissiveIntensity+=.065;}
 }
}
if(new URLSearchParams(location.search).has('qa'))window.atlasPresentationQA=()=>({boneState,scores:ligamentEngagement(renderedAngles),materials:Object.fromEntries(Object.keys(kneeLigamentBones).map(name=>{const m=originalMaterials.get(name);return [name,{opacity:m?.opacity,color:m?.color.toArray(),glow:m?.emissiveIntensity,visible:getMeshes(name).some(mesh=>mesh.visible)}];}))});
if(new URLSearchParams(location.search).has('qa'))window.atlasSpinalTrackingQA=()=>{const rows=[];for(const binding of spinalArticulation.muscleBindings){const a=binding.geometry.getAttribute('position');if(!a)continue;let total=0,max=0,n=0,attachmentError=0,worstAttachment='';const step=Math.max(1,Math.floor(a.count/160)),p=new THREE.Vector3(),rest=new THREE.Vector3(),expected=new THREE.Vector3();for(let i=0;i<a.count;i+=step){p.fromBufferAttribute(a,i).applyMatrix4(binding.mesh.matrixWorld);const d=p.distanceTo(rest.fromArray(binding.restWorld,i*3));total+=d;max=Math.max(max,d);n++;}for(let j=0;j<binding.attachmentPoints.length;j++){let closest=0,best=Infinity;for(let i=0;i<a.count;i++){const d=rest.fromArray(binding.restWorld,i*3).distanceToSquared(binding.attachmentPoints[j]);if(d<best){best=d;closest=i;}}const anchor=binding.anchors[j];expected.copy(binding.boneAttachmentPoints[j]).applyMatrix4(anchor.delta);p.fromBufferAttribute(a,closest).applyMatrix4(binding.mesh.matrixWorld);const gap=p.distanceTo(expected);if(gap>attachmentError){attachmentError=gap;worstAttachment=anchor.level;}}rows.push({name:binding.name,visible:binding.mesh.visible,samples:n,meanWorldDisplacement:total/Math.max(n,1),maxWorldDisplacement:max,maxAttachmentError:attachmentError,worstAttachment,pinRadius:binding.pinRadius});}return {ready:spinalArticulation.ready,bindingMeshes:rows.length,muscles:[...new Set(rows.map(x=>x.name))].length,rows};};
// Report displacement of the actual, uniquely pinned endpoint relative to
// its own bone-following trajectory. Distance to a bone's surface at runtime
// includes any pre-existing model gap and is not a tracking-error metric.
if(new URLSearchParams(location.search).has('qa'))window.atlasSpinalTrackingQA=()=>{scene.updateMatrixWorld(true);const rows=[];for(const b of spinalArticulation.muscleBindings){const a=b.geometry.getAttribute('position');if(!a)continue;let total=0,max=0,n=0,maxDrift=0,meanContactGap=0,samples=0;const p=new THREE.Vector3(),rest=new THREE.Vector3(),expected=new THREE.Vector3();const step=Math.max(1,Math.floor(a.count/160));for(let i=0;i<a.count;i+=step){p.fromBufferAttribute(a,i).applyMatrix4(b.mesh.matrixWorld);const d=p.distanceTo(rest.fromArray(b.restWorld,i*3));total+=d;max=Math.max(max,d);n++;}for(let j=0;j<b.anchors.length;j++){const i=b.attachmentVertices?.[j]??-1;if(i<0)continue;const anchor=b.anchors[j];p.fromBufferAttribute(a,i).applyMatrix4(b.mesh.matrixWorld);expected.fromArray(b.restWorld,i*3).applyMatrix4(anchor.delta);maxDrift=Math.max(maxDrift,p.distanceTo(expected));rest.fromArray(b.restWorld,i*3);meanContactGap+=rest.distanceTo(b.boneAttachmentPoints[j]);samples++;}rows.push({name:b.name,mesh:b.mesh.uuid,visible:b.mesh.visible,meanWorldDisplacement:total/Math.max(n,1),maxWorldDisplacement:max,attachmentTrackingError:maxDrift,meanRestContactGap:meanContactGap/Math.max(samples,1),attachmentSamples:samples});}return {ready:spinalArticulation.ready,bindingMeshes:rows.length,muscles:[...new Set(rows.map(x=>x.name))].length,rows};};
 if(new URLSearchParams(location.search).has('qa'))window.atlasSpinalAttachmentQA=()=>{scene.updateMatrixWorld(true);return spinalArticulation.muscleBindings.map(binding=>({name:binding.name,mesh:binding.mesh.name,anchors:binding.anchors.map((anchor,j)=>{const vertex=binding.attachmentVertices?.[j]??-1;if(vertex<0)return {level:anchor.level,vertex};const current=binding.geometry.getAttribute('position'),actual=new THREE.Vector3().fromBufferAttribute(current,vertex).applyMatrix4(binding.mesh.matrixWorld),expected=new THREE.Vector3().fromArray(binding.restWorld,vertex*3).applyMatrix4(anchor.delta),rest=new THREE.Vector3().fromArray(binding.restWorld,vertex*3),restTarget=binding.attachmentPoints[j].clone(),weights=[];for(let k=0;k<binding.influences;k++)weights.push({level:binding.anchors[binding.indices[vertex*binding.influences+k]]?.level,weight:binding.weights[vertex*binding.influences+k]});return {level:anchor.level,vertex,restGap:rest.distanceTo(restTarget),boneGap:restTarget.distanceTo(binding.boneAttachmentPoints[j]),motionGap:actual.distanceTo(expected),weights};})}));};
if(new URLSearchParams(location.search).has('qa'))window.atlasSpinalBindingQA=()=>{scene.updateMatrixWorld(true);return spinalArticulation.muscleBindings.filter(b=>/Rectus abdominis|External abdominal oblique/.test(b.name)).map(b=>({name:b.name,mesh:b.mesh.uuid,anchors:b.anchors.map((anchor,j)=>{const vertex=b.pinnedVertices?.[j]??-1;if(vertex<0)return {level:anchor.level,vertex};const p=new THREE.Vector3().fromArray(b.restWorld,vertex*3),restBone=b.boneAttachmentPoints[j],restTarget=b.attachmentPoints[j],expected=restBone.clone().applyMatrix4(anchor.delta),rendered=new THREE.Vector3().fromBufferAttribute(b.geometry.getAttribute('position'),vertex).applyMatrix4(b.mesh.matrixWorld),sum=new THREE.Vector3(),w=[];for(let k=0;k<b.influences;k++){const weight=b.weights[vertex*b.influences+k],index=b.indices[vertex*b.influences+k];w.push([index,weight]);if(weight)sum.add(new THREE.Vector3().copy(p).applyMatrix4(b.anchors[index].delta).multiplyScalar(weight));}return {level:anchor.level,vertex,weightRows:w,restSurfaceGap:restBone.distanceTo(restTarget),attachmentDrift:rendered.distanceTo(expected),rendered:rendered.toArray()};})}));};
if(new URLSearchParams(location.search).has('qa'))window.atlasSpinalBindingDetailsQA=(query='')=>{scene.updateMatrixWorld(true);return spinalArticulation.muscleBindings.filter(b=>!query||b.name.toLowerCase().includes(query.toLowerCase())).map(b=>{const box=new THREE.Box3(),p=new THREE.Vector3();for(let i=0;i<b.restWorld.length;i+=3)box.expandByPoint(p.fromArray(b.restWorld,i));return {name:b.name,mesh:b.mesh.uuid,vertices:b.restWorld.length/3,bounds:{min:box.min.toArray(),max:box.max.toArray()},anchors:b.anchors.map((a,j)=>({level:a.level,side:a.side,contactGap:b.attachmentPoints[j].distanceTo(b.boneAttachmentPoints[j]),contact:b.attachmentPoints[j].toArray(),bone:b.boneAttachmentPoints[j].toArray(),vertex:b.attachmentVertices[j]}))};});};
 if(new URLSearchParams(location.search).has('qa'))window.atlasSpinalAttachmentAuditQA=()=>{scene.updateMatrixWorld(true);const rows=[];for(const b of spinalArticulation.muscleBindings){const a=b.geometry.getAttribute('position'),p=new THREE.Vector3(),rest=new THREE.Vector3(),expected=new THREE.Vector3();for(let j=0;j<b.anchors.length;j++){const i=b.attachmentVertices?.[j]??-1;if(i<0)continue;rest.fromArray(b.restWorld,i*3);const restGap=rest.distanceTo(b.attachmentPoints[j]);if(restGap>.02)continue;const anchor=b.anchors[j];expected.copy(rest).applyMatrix4(anchor.delta);p.fromBufferAttribute(a,i).applyMatrix4(b.mesh.matrixWorld);rows.push({name:b.name,level:anchor.level,restGap,motionGap:p.distanceTo(expected)});}}return rows;};

function updateMusclePresentation(now){
 for(const [name,,kind] of tissues){const hipLig=!!hipLigamentColors[name];if(kind!=='muscle'&&!hipLig)continue;const mat=originalMaterials.get(name);if(!mat)continue;const state=visibleStates.get(name),base=new THREE.Color(muscleColors[name]||hipLigamentColors[name]);let action=0,glow=0;
 if(mode==='kinesiology'&&focus==='hip'){if(hipLig){const score=hipLigamentScore(name,motion,motionValue);mat.color.copy(base).lerp(new THREE.Color(0xe0e7ed),.46*(1-score));glow=(.06*score+.69*score**2.3)*(.85+.15*Math.sin(now*.004));}else action=hipMuscleAction(name,motion,motionValue);}
 else if(mode==='kinesiology'&&focus==='knee'&&kind==='muscle'){
 const ext=/Rectus femoris|Vastus/.test(name),flex=/biceps femoris|Semitendinosus|Semimembranosus|Sartorius|Gracilis|gastrocnemius|Popliteus/.test(name);
 const rotation=/Short head of biceps|Long head of biceps/.test(name)?1:/Semitendinosus|Semimembranosus|Sartorius|Gracilis|Popliteus/.test(name)?-1:0;
 action=motion==='flex'?(ext?-1:flex?1:0)*renderedAngles.flex/120:motion==='rot'?rotation*renderedAngles.rot/(renderedAngles.rot<0?15:30):0;
 }
 if(!hipLig||focus!=='hip'||mode!=='kinesiology'){mat.color.copy(base).lerp(new THREE.Color(0xf1f1ef),.38*Math.max(0,-action)).multiplyScalar(1-.18*Math.max(0,action));glow=.13*Math.max(0,action);}
 mat.opacity=state==='fade'?.3:1;mat.transparent=state==='fade';mat.depthWrite=state!=='fade';mat.emissive.copy(base);mat.emissiveIntensity=state==='off'?0:glow*(state==='fade'?.2:1);
 if(activeSelection===name&&state!=='off'){mat.emissive.lerp(new THREE.Color(0x2e7baa),.12);mat.emissiveIntensity+=.065;}
 }
}

if(new URLSearchParams(location.search).has('qa'))window.atlasMuscleGeometryQA=()=>({hipCenter:hipWorldPoint.toArray(),kneeCenter:kneeWorldPoint.toArray(),routes:tissueFollower.routeAudit(),surfaceLayers:tissueFollower.layerAudit(),curves:tissueFollower.curveAudit(),entries:tissueFollower.audit()});

if(new URLSearchParams(location.search).has('qa'))window.atlasPickQA=name=>{const r=renderer.domElement.getBoundingClientRect();scene.updateMatrixWorld(true);for(const mesh of getMeshes(name)){if(!mesh.visible)continue;const a=mesh.geometry.attributes.position,idx=mesh.geometry.index,n=idx?idx.count:a.count,p=new THREE.Vector3();for(let i=0;i+2<n;i+=Math.max(3,Math.ceil(n/900/3)*3)){p.set(0,0,0);for(let k=0;k<3;k++)p.add(new THREE.Vector3().fromBufferAttribute(a,idx?idx.getX(i+k):i+k));p.multiplyScalar(1/3).applyMatrix4(mesh.matrixWorld).project(camera);if(Math.abs(p.x)>.98||Math.abs(p.y)>.98||p.z>1)continue;const x=r.left+(p.x+1)*r.width/2,y=r.top+(1-p.y)*r.height/2;if(hitAt(x,y)===name)return {x,y,name};}}return null;};

if(new URLSearchParams(location.search).has("qa"))window.atlasMuscleFrameQA=name=>({angle:renderedAngles.flex,playDirection,playing,...tissueFollower.surfaceFrame(name)});

if(new URLSearchParams(location.search).has('qa'))window.atlasAnkleTensionQA=()=>({cues:ankleLigamentFollower.cues,materials:Object.fromEntries(Object.keys(ankleLigamentColors).map(n=>[n,{glow:originalMaterials.get(n)?.emissiveIntensity,color:originalMaterials.get(n)?.color.toArray(),emissive:originalMaterials.get(n)?.emissive.toArray(),opacity:originalMaterials.get(n)?.opacity}]))});

if(new URLSearchParams(location.search).has('qa'))window.atlasAnkleMuscleQA=()=>{ankleMotionCache?.refreshReadouts();return ankleMuscleFollower.audit();};
if(new URLSearchParams(location.search).has('qa'))window.atlasAnkleMuscleGeometryQA=name=>ankleMuscleFollower.geometry(name);
if(new URLSearchParams(location.search).has('qa'))window.atlasAnkleCalfContactQA=()=>ankleMuscleFollower.calfContactAudit();
if(new URLSearchParams(location.search).has('qa'))window.atlasAnkleMuscleContactQA=names=>stableContactAudit(ankleMuscleFollower,names);
if(new URLSearchParams(location.search).has('qa'))window.atlasAnkleAchillesQA=()=>ankleMuscleFollower.achilles?.snapshot();
if(new URLSearchParams(location.search).has('qa'))window.atlasAnkleStaticMuscleQA=()=>ankleStaticMuscles.map(([name])=>({name,matrix:registered.get(name)?.matrixWorld.toArray(),frame:ankleRig.mt.matrixWorld.toArray(),meshes:getMeshes(name).map(mesh=>({visible:mesh.visible,positions:Array.from(mesh.geometry.attributes.position.array)}))}));

if(new URLSearchParams(location.search).has('qa'))window.atlasAnkleExcursionQA=()=>ankleMuscleFollower.excursionAudit();
if(new URLSearchParams(location.search).has('qa'))window.atlasAnkleRetinaculumQA=()=>ankleRetinaculumFollower.snapshot();
if(new URLSearchParams(location.search).has('qa'))window.atlasAnkleLayerQA=()=>{ankleMotionCache?.refreshAudit();return {muscles:stableLayerAudit(ankleMuscleFollower),retinacula:ankleRetinaculumFollower.audit()};};
if(new URLSearchParams(location.search).has('qa'))window.atlasAnkleLigamentGeometryQA=name=>ankleLigamentFollower.entries.filter(e=>e.name===name).map(e=>({positions:(ankleMotionCache?Array.from({length:e.mesh.geometry.attributes.position.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(e.mesh.geometry.attributes.position,i).applyMatrix4(e.mesh.matrixWorld)):e.positions).map(p=>p.toArray()),filter:e.filterInfo,routeHeight:e.routeHeight,localWrap:e.localWrap,base:(ankleMotionCache?ankleCachedLigamentBase(e):e.previousBase).map(p=>p.toArray()),anchors:[...e.anchors.keys()]}));

if(new URLSearchParams(location.search).has('qa'))window.atlasAnklePerformanceQA=()=>({updateMs:ankleFrameMs,totalFrameMs:ankleTotalFrameMs,cacheMs:ankleMotionCache?.updateMs,timings:ankleMotionCache?.timings,workerMs:ankleMotionCache?.retAsync?.workerMs,workerError:ankleMotionCache?.retAsync?.error,cached:!!ankleMotionCache,vertices:ankleMotionCache?.stride/3});
if(ankleSolve)window.atlasBakeAnkle=(kind,value)=>{ankleBakeBusy=true;ankleRig.kind=kind;ankleRig.value=ankleRig.target=value;ankleRig.update(1,true,false);scene.updateMatrixWorld(true);ankleLigamentFollower.cues=ankleTensionCues(kind,value,true,ankleRig.stAxis);ankleLigamentFollower.poseKey=null;ankleLigamentFollower.update(1);for(const e of [...ankleMuscleFollower.entries,...ankleMuscleFollower.staticEntries,...ankleRetinaculumFollower.entries])e.mesh.visible=true;ankleMuscleFollower.last=null;ankleMuscleFollower.forcedTendonNames=ankleRetinaculumFollower.requiredTendons();ankleMuscleFollower.update(true);ankleRetinaculumFollower.lastVersion=null;ankleRetinaculumFollower.update(true);for(const sheet of ankleMuscleFollower.layerSheets){sheet.update();expandLayerFootprint(sheet,.0005);}for(const e of [...ankleMuscleFollower.entries,...ankleMuscleFollower.staticEntries])collectLayerCandidates(e);const entries=[...ankleLigamentFollower.entries,...ankleMuscleFollower.entries,...ankleMuscleFollower.staticEntries,...ankleRetinaculumFollower.entries];return {entries:entries.map(e=>({name:e.name,length:e.mesh.geometry.attributes.position.array.length})),positions:entries.flatMap(e=>Array.from(e.mesh.geometry.attributes.position.array))};};





function loadAnkleCache(){if(!ankleMotionCache||ankleMotionCache.ready)return;if(!ankleCacheLoad){$('modelStatus').textContent='Loading';ankleCacheLoad=ankleMotionCache.load().then(()=>{$('modelStatus').textContent='Ready';}).catch(error=>{$('modelStatus').textContent='Error';console.error(error);});}}

if(ankleSolve)window.atlasBakeAnkleContacts=()=>[...ankleLigamentFollower.entries,...ankleMuscleFollower.entries,...ankleMuscleFollower.staticEntries,...ankleRetinaculumFollower.entries].map(e=>e.layerCandidates?{vertices:[...e.layerCandidates.vertices],faces:[...e.layerCandidates.faces]}:null);

if(new URLSearchParams(location.search).has('qa'))window.atlasAnkleCacheLayout=()=>ankleMotionCache.entries.map(e=>Array.from(e.mesh.geometry.index.array));
