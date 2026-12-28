import {opponensName,wristRetinaculumName,StaticOpponensOrigin,OpponensWristFollower} from './opponens-origin.js?release=opponens-origin-r1';
import {hasForearmRotation,prepareForearmRotation} from './forearm-rotation-v100.js';
import {prepareLatMotion,makeLatOutlineGuides} from './shoulder-lat-motion-layer-v80.js';
import {preparePairedReference} from './shoulder-lat-paired-review.js?v=63v';
import {readStartupView} from './startup-view.js';
import {HipLigamentDynamics} from './hip-ligament-dynamics.js';
import {HIP_LIGAMENT_ATTACHMENTS} from '../config/muscle-attachments-hip.js';
import {MuscleCourseFollower} from './muscle-course-forearm-v100.js?v=0.4.3';
import {HipFascialDynamics} from './hip-fascial-dynamics.js';
import {attachmentNames,attachmentRegions,registeredLayers} from '../config/muscle-attachments.js';
import {UpperLimbArticulation} from './upper-limb-motion.js';
import {upperMotions,upperNames} from '../config/upper-limb.js';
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
import {muscleGroups,spinalRegionMuscleGroups,presetMuscleState,muscleGroupButtonLabels} from './muscle-groups.js';
import {renderSpinalMusclePanel,spinalMuscleSideLabel,spinalMuscleBulkNames} from './spinal-muscle-panel.js';
import {spinalDisplayGroup,spinalDisplayNames,spinalDisplayRows,spinalDisplayState,setSpinalDisplayState,spinalConnectiveDefault,isSpinalCartilage} from './spinal-display-controls.js';
import {splitObliqueAponeurosis} from './abdominal-wall.js';
import {kneePose} from './joint-motion.js';
import {ligamentEngagement,ligamentAppearance} from './ligament-presentation.js';
import {TissueFollower} from './tissue-follow.js';
import {LigamentFollower,kneeLigamentBones} from './ligament-follow.js';
import {MeniscusFollower} from './meniscus-follow.js';
import {PatellaTracker} from './patella-track.js';
import {buildKneeContact} from './knee-contact.js';
import {advancePlayback,advanceShoulderElevation,playbackSpeed} from './playback.js';
import {estimateCondyleAxis} from './knee-calibration.js';
import {SpinalArticulation,spinalRange,spinalRegions,spinalStructureVisible,isSpinalHeadStructure,spinalSegmentAngles} from './spinal-motion.js';
import {SpinalTissueFocus,SPINAL_DEMO_JOINT,SPINAL_DEMO_DISC} from './spinal-tissue-focus.js';

import {tissues,tissueByName,nextVisibility,relevant,focusStates,englishName,japaneseName,bulkGroup} from './anatomy.js';

const $=id=>document.getElementById(id);const host=$('canvasHost');
const scene=new THREE.Scene();scene.background=new THREE.Color('#081320');
const camera=new THREE.PerspectiveCamera(38,1,.002,100000);
const latComparisonCamera=new THREE.OrthographicCamera();
let upperRenderDirty=true,upperLastDraw=-Infinity;
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'default'});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));host.appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.09;
controls.addEventListener('change',()=>{upperRenderDirty=true;});
scene.add(new THREE.HemisphereLight(0xcee5fc,0x425b77,2));
for(const [pos,intensity] of [[[4,7,8],2.05],[[-5,3,-7],1.2]]){let l=new THREE.DirectionalLight(0xffffff,intensity);l.position.set(...pos);scene.add(l)}
const loader=new GLTFLoader();const draco=new DRACOLoader();
draco.setDecoderPath(new URL('../vendor/three/draco/',import.meta.url).href);loader.setDRACOLoader(draco);
const localPreview=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const reviewKind=new URLSearchParams(location.search).get('review');
// lat-motion links from the accepted review now open the normal controls.
const approvedLatReview=reviewKind==='lat-motion'||reviewKind==='shoulder-muscles'
 ||document.querySelector('meta[name="atlascend-review"]')?.content==='shoulder-muscles';
const axillaMotionReview=reviewKind==='lat-isolated';
const axillaReview=axillaMotionReview||reviewKind==='lat-endpoint';
let latOutlines=new Map(),latOutlinesVisible=false,latOutlineView='lateral';
let latLayerInspection=axillaMotionReview&&new URLSearchParams(location.search).get('layers')==='1';
const latUnderlayNames=new Set([
 'Iliocostalis lumborum muscle.r','Iliocostalis thoracis muscle.r','Longissimus thoracis muscle.r','Spinalis thoracis muscle.r',
 'Rhomboid major muscle.r','Rhomboid minor muscle.r','Infraspinatus muscle.r','Teres minor muscle.r','Teres major muscle.r',
 'Serratus anterior muscle.r','Serratus posterior inferior muscle.r','Serratus posterior superior muscle.r',
 'External intercostal muscles.r','External abdominal oblique muscle.r',
]);
const layerLat='Latissimus dorsi muscle.r';
const launchView=readStartupView(new URLSearchParams(location.search));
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
// The review package can carry the exact pinned inputs beside the app.
 // Unbundled builds keep the original upstream fallbacks.
const bundledModels=document.querySelector('meta[name="atlascend-bundled-models"]')?.content===MODEL_REVISION;
const BASES=[...(bundledModels?[`assets/models/${MODEL_REVISION}/`]:[]),...(localPreview||new URLSearchParams(location.search).has('localModels')?['.cache/']:[]),`https://raw.githubusercontent.com/nqwrc/3d-anatomy/${MODEL_REVISION}/public/models/`,'https://nqwrc.github.io/3d-anatomy/models/'];
const assets=['skeletal','joints','muscular'];const modelSources=new Map(),liveRoots=[];const registered=new Map(),originalMaterials=new Map(),category=new Map(),meshInfo=new Map(),visibleStates=new Map();
let poseTarget=null;
let patellaState='fade';
let boneState='on';
let renderedMeniscusActive=0;
const renderedAngles={flex:0,rot:0,valgus:0};let renderedScrew=0;
let mode='anatomy',focus='body',focusView='regional',motion='flex',motionValue=90,activeSelection=null;
let renderedMuscleListFocus=null;
let spinalRegion='neck',breathEffort='quiet';const spinalValues={flex:0,rot:0,side:0,breath:0},spinalDemoValues={flex:0,rot:0,side:0};
let spinalDiscState='fade',spinalTissueIsolation=false,spinalTissueReturnState=null;
const ankleLigamentFollower=new AnkleLigamentFollower();
const ankleMuscleFollower=new AnkleMuscleFollower();
const ankleRetinaculumFollower=new AnkleRetinaculumFollower();
const ankleRig=new AnkleMotion(),ankleValues={flex:0,invert:0,adduct:0,compound:0},axisStates={knee:false,ankle:true};
const ankleSolve=new URLSearchParams(location.search).has('ankle-solve');let ankleMotionCache=null;let ankleCacheLoad=null;let ankleBakeBusy=false;let ankleFrameMs=0;let ankleTotalFrameMs=0;
let ankleCalibration=null;const jointDetailStates={hip:{muscle:false,ligament:false},knee:{muscle:false,ligament:false},ankle:{muscle:false,ligament:false},spinal:{muscle:false,ligament:false}};
const kneeValues={flex:90,rot:0,stress:0},hipValues={flex:0,abd:0,rot:0};
let motionValues=kneeValues;const savedMotion={hip:'flex',knee:'flex',ankle:'flex',spinal:'flex'};const selectedMuscleGroup={hip:null,knee:null,ankle:null,spinal:null};
let playing=false,playDirection=1,modeTransition=false,playbackRate='normal';
let hipWorldPoint=null,kneeWorldPoint=null,kneeModelReady=false,sideSign=1,fullBox=null,kneeScale=1,modelLoaded=false,patellaBasePosition=new THREE.Vector3();
let landmarkReview=null;
let condyleReview=null,activeFlexAxis=[1,0,0];
let kneeContactModel=null,renderedContact=null;
const tissueStates=focusStates('body');const spinalBoneStates=new Map();
const bulkStates={bone:'on',connective:'on',muscle:'on'};
const bulkCycleCursor={bone:null,connective:null,muscle:null};
const bodyStates=new Map();
const upperBoneStates=new Map();
const materialPalette={bone:0xe6e0d5,patella:0xe3ecf1,acl:0xec739b,pcl:0xb88add,mcl:0x53c9a3,lcl:0xf1b96b,meniscus:0x79b6df,muscle:0xc98283};
const upperMusclePalette=[0xc24f62,0xd37c44,0xb99632,0x6f983b,0x338b82,0x347cac,0x5c69b2,0x8666b1,0xac5b89,0x2878a8,0x879a50,0xd06b63,0x367f74,0xa27b51,0x627c9d,0xc16466];
const upperLimbMuscleColors=new Map(tissues.filter(([, ,kind,tags])=>kind==='muscle'&&tags.split(' ').some(tag=>['scapularGirdle','shoulder','elbow','wristHand'].includes(tag))).map(([name],index)=>[name,upperMusclePalette[index%upperMusclePalette.length]]));
const upperLigamentPalette=[0x88b9cf,0xc7a26c,0xa38bc4,0x6eaa9c,0xd49a89,0x7b9ec0];
const upperLimbLigamentColors=new Map(tissues.filter(([, ,kind,tags])=>kind==='ligament'&&tags.split(' ').some(tag=>['scapularGirdle','shoulder','elbow','wristHand'].includes(tag))).map(([name],index)=>[name,upperLigamentPalette[index%upperLigamentPalette.length]]));
const rig={hip:new THREE.Group(),knee:new THREE.Group(),patella:new THREE.Group()};
const spinalArticulation=new SpinalArticulation(scene);
const upperArticulation=new UpperLimbArticulation(scene,{visibleLigamentsOnly:true});
const spinalMuscleNames=new Set();
const spinalTissueFocus=new SpinalTissueFocus(scene);
const tissueFollower=new TissueFollower();
const muscleCourse=new MuscleCourseFollower();
const hipFascia=new HipFascialDynamics(),hipLigaments=new HipLigamentDynamics();
let loadingForearm=false;
let latCourseLoad=null;
function warmApprovedShoulder(){
 return latCourseLoad??=prepareLatMotion().then(()=>{
  muscleCourse.axillaMotionReview=true;
  if(focus==='shoulder'&&mode==='kinesiology'){
   for(const e of muscleCourse.active)for(const p of e.parts)p.version=null;
   muscleCourse.key=null;muscleCourseFrame();upperRenderDirty=true;
  }
 }).catch(e=>{latCourseLoad=null;console.warn('Shoulder course data unavailable',e);throw e;});
}
function warmForearm(){
 if(loadingForearm||hasForearmRotation())return;
 loadingForearm=true;
 prepareForearmRotation().then(()=>{
  loadingForearm=false;
  if(focus!=='elbow'||mode!=='kinesiology'||motion!=='forearm')return;
  for(const e of muscleCourse.active)for(const p of e.parts)p.version=null;
  muscleCourse.key=null;muscleCourseFrame();upperRenderDirty=true;
 }).catch(e=>{loadingForearm=false;console.warn('Could not load forearm deformation',e);});
}
const staticOpponens=new StaticOpponensOrigin();
const wristOpponens=new OpponensWristFollower();
function muscleCourseFrame(){
 wristOpponens.restore();
 const region=mode==='kinesiology'&&Object.hasOwn(attachmentRegions,focus)?focus:null;
 if(!region){if(muscleCourse.region)muscleCourse.deactivate();if(staticOpponens.show(mode==='anatomy'))upperRenderDirty=true;return;}
 if(staticOpponens.show(false))upperRenderDirty=true;
 muscleCourse.activate(region,attachmentRegions[region],tissues,registeredLayers[region],courseLigaments[region]);
 const angle=region==='hip'?rig.hip.quaternion.toArray().map(x=>x.toFixed(5)).join(','):motionValue.toFixed(2);
 muscleCourse.update(region+'|'+motion+'|'+angle);
 if(region==='wristHand'&&wristOpponens.apply(motion+'|'+motionValue))upperRenderDirty=true;
}
const courseLigaments=Object.fromEntries(Object.keys(attachmentRegions).map(region=>[region,tissues.filter(([n, ,kind,tags])=>kind==='ligament'&&n!==wristRetinaculumName&&tags.split(' ').includes(region)).map(([n])=>n)]));
const hipPassiveNames=['Iliotibial tract.r',...Object.keys(HIP_LIGAMENT_ATTACHMENTS)];
const hipMuscleExclusions={has:name=>hipPassiveNames.includes(name)||muscleCourse.ownedNames.has(name)};
const ligamentFollower=new LigamentFollower();
const meniscusFollower=new MeniscusFollower();
const patellaTracker=new PatellaTracker();
scene.add(rig.hip);
const axisGroup=new THREE.Group();scene.add(axisGroup);axisGroup.visible=false;
const hipAxisGroup=new THREE.Group();scene.add(hipAxisGroup);hipAxisGroup.visible=false;let hipAxisOn=false,hipAxisLastBuild=0;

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
function baseMaterial(name){const kind=category.get(name),upperMuscleColor=kind==='muscle'?upperLimbMuscleColors.get(name):undefined;let color=materialPalette.bone;if(name==='Patella.r')color=materialPalette.patella;
 if(kind==='muscle')color=upperMuscleColor??muscleColors[name]??materialPalette.muscle;if(kind==='ligament'&&upperLimbLigamentColors.has(name))color=upperLimbLigamentColors.get(name);if(kind==='tendon')color=name==='Tendon of extensor digitorum longus.r'?muscleColors['Extensor digitorum longus.r']:(tendonColors[name]??0xd8cbb2);if(kind==='tendonSheath')color=tendonSheathColors[name]??0xb9c8cf;if(kind==='aponeurosis')color=aponeurosisColors[name]??0xd0c4ae;if(kind==='meniscus')color=materialPalette.meniscus;
 if(kind==='fascia')color=fasciaColors[name]??0xc7bda9;
 if(spinalLigamentColors[name])color=spinalLigamentColors[name];if(hipLigamentColors[name])color=hipLigamentColors[name];if(ankleLigamentColors[name])color=ankleLigamentColors[name];if(ankleRetinaculumColors[name])color=ankleRetinaculumColors[name];
 if(name.includes('Anterior cruciate'))color=materialPalette.acl;
 if(name.includes('Posterior cruciate'))color=materialPalette.pcl;
 if(name.includes('tibial collateral'))color=materialPalette.mcl;
 if(name.includes('Fibular collateral'))color=materialPalette.lcl;
 return new THREE.MeshStandardMaterial({color,emissive:upperMuscleColor??0x000000,emissiveIntensity:upperMuscleColor?.16:0,roughness:.83,side:THREE.DoubleSide});}
function assignMaterials(){for(const name of registered.keys()){
  const m=baseMaterial(name);originalMaterials.set(name,m);for(const obj of getMeshes(name)){
    // Each displayed anatomical structure has its own visual material.
    obj.userData.atlasSourceMaterialName=obj.material?.name||'';obj.material=m;if(upperLimbMuscleColors.has(name)){obj.material.color.setHex(upperLimbMuscleColors.get(name));obj.material.vertexColors=false;obj.material.needsUpdate=true;}obj.userData.atlasName=name;meshInfo.set(obj,name);obj.visible=false;
  }
}}
function visibility(name,state){visibleStates.set(name,state);const mat=originalMaterials.get(name);if(!mat)return;
 mat.opacity=state==='fade'?.3:1;mat.transparent=state==='fade';mat.depthWrite=state!=='fade';
 for(const obj of getMeshes(name))obj.visible=state!=='off'&&!(focus==='spinal'&&obj.userData.spinalKinesiologyExclude);}
function updateVisibility(){upperRenderDirty=true;
 for(const name of registered.keys()){
  const kind=category.get(name);
  let state;
  if(name===wristRetinaculumName&&(mode!=='anatomy'||focus!=='wristHand'))state='off';
  else if(modeSideIsOff(name,kind))state='off';
  // Joint view filters to the focused joint, but must not override each
  // structure's ON/Fade/OFF state. Previously this branch forced every
  // matching structure ON, so the Hip bone control appeared to work in the
  // regional view and then contradicted it in Joint structures view.
  else if(axillaMotionReview&&latLayerInspection&&focus==='shoulder'&&motion==='abd'&&kind==='muscle')
   state=name===layerLat?'fade':latUnderlayNames.has(name)?'on':'off';
  else if(!focusViewIncludes(name,kind))state='off';
  else if(isUpperFocus(focus))state=kind==='bone'?(upperBoneStates.get(name)??(upperBoneDefaultState(name,focus))):(relevant(name,focus)?(tissueStates.get(name)||'off'):'off');
  else if(focus==='body')state=bodyStates.get(name)||'on';
  else if(focus==='spinal'&&spinalTissueIsolation){
   if(kind==='bone')state=/^Vertebra T[567]$/.test(name)?boneState:'off';
   else if(kind==='disc')state=/^Intervertebral disc T[56]-T[67]$/.test(name)?spinalDiscState:'off';
   else state='off';
  }else if(focus==='spinal'&&kind==='bone'&&/cartilage/i.test(name))state=isSpinalCartilage(name)?spinalDiscState:'off';
  else if(focus==='spinal'&&kind==='bone'&&!spinalStructureVisible(name))state='off';
  else if(focus==='spinal'&&kind==='bone')state=spinalBoneStates.get(name)||boneState;
  // The Hip focus control is a global skeleton visibility control. Preserve
  // individual Fade states while ON, but OFF must hide every bone in this
  // focus, including contextual bones whose bodyStates entry is still ON.
  else if(focus==='hip'&&kind==='bone')state=boneState==='off'?'off':bodyStates.get(name)||boneState;
  else if(focus==='spinal'&&kind==='disc')state=spinalDiscState;
  else if(kind==='bone')state=boneState==='off'?'off':name==='Patella.r'?(patellaState==='off'?'off':boneState==='fade'||patellaState==='fade'?'fade':'on'):boneState;
  else state=relevant(name,focus)?tissueStates.get(name)||'off':'off';
  visibility(name,state);
 }
 spinalTissueFocus.setDisplay(spinalTissueIsolation,'on');
 for(const button of document.querySelectorAll('[data-bulk]')){const group=button.dataset.bulk,states=new Set([...registered.keys()].filter(n=>bulkGroup(n,category.get(n))===group&&!modeSideIsOff(n,category.get(n))&&focusViewIncludes(n,category.get(n))&&(focus==='body'||(isUpperFocus(focus)?category.get(n)==='bone'||relevant(n,focus):relevant(n,focus)))).map(n=>visibleStates.get(n)||'off'));const state=states.size>1?'mixed':[...states][0]||'on';bulkStates[group]=state;button.dataset.state=state;button.querySelector('small').textContent=state==='fade'?'Fade':state==='mixed'?'Mixed':state.toUpperCase();}
  for(const row of document.querySelectorAll('[data-body-tissue]')){const name=row.dataset.bodyTissue,state=visibleStates.get(name)||'off';row.dataset.state=state;row.querySelector('small').textContent=state==='fade'?'Fade':state.toUpperCase();}
  if(activeUpper())upperArticulation.refreshVisibility();
  syncTissueUI();syncSpinalTissueControls();syncBodyListFocus();
 $('boneVisibility').dataset.state=boneState;$('boneVisibility').querySelector('small').textContent=boneState==='fade'?'Fade':boneState.toUpperCase();
 $('patellaVisibility').dataset.state=patellaState;$('patellaVisibility').querySelector('small').textContent=patellaState==='fade'?'Fade':patellaState.toUpperCase();
 const retState=new Set([...ankleRetinaculumNames].map(n=>tissueStates.get(n)||'off'));const ret=retState.size===1?[...retState][0]:'mixed';$('retinaculumVisibility').dataset.state=ret;$('retinaculumVisibility').querySelector('small').textContent=ret==='fade'?'Fade':ret.toUpperCase();syncJointPresets();syncFocusBoneControl();syncAnatomyAxisControls();if(activeSelection)highlightSelected(activeSelection);
}
const upperFocuses=new Set(Object.keys(upperMotions));
const upperValues=Object.fromEntries(Object.entries(upperMotions).map(([region,motions])=>[region,Object.fromEntries(motions.map(m=>[m.id,0]))]));
function activeUpper(){return mode==='kinesiology'&&isUpperFocus(focus);}
function upperMotionControl(){return upperMotions[focus]?.find(m=>m.id===motion);}
function isUpperFocus(value){return upperFocuses.has(value);}
function hasOppositeTissue(name){if(name==='Iliocostalis colli muscle.r')return tissueByName.has('Iliocostalis colli muscle');if(name.endsWith('.r'))return tissueByName.has(name.replace(/\.r$/i,'.l'));if(name.endsWith('.l'))return tissueByName.has(name.replace(/\.l$/i,'.r'));return false;}
function displayTissueName(name,label,kind){if(focus==='spinal'&&kind==='muscle')return spinalMuscleSideLabel(name,label);if(focus==='spinal'&&spinalDisplayGroup(kind))return label.replace(/[（(](?:右|左)[）)]$/,'');if(focus==='body')return label.replace(/\s*\((?:right|left)\)$/i,'').replace(/[\uFF08(](?:\u53F3|\u5DE6)[\uFF09)]$/,'');const japanese=label.replace(/[\uFF08(](?:\u53F3|\u5DE6)[\uFF09)]$/,'').replace(/\s*\((?:right|left)\)$/i,'');if(japanese!==label)return japanese;if(name.endsWith('.r')&&(!hasOppositeTissue(name)||mode==='anatomy'||focus!=='spinal'))return label.replace(/\s+\(right\)$/i,'');if(name.endsWith('.l')&&(mode==='anatomy'||focus!=='spinal'))return label.replace(/\s+\(left\)$/i,'');return label;}
function upperThoraxContextBone(name){return /^(?:Vertebra T\d+|(?:Body of sternum|Manubrium of sternum|Sternum|Xiphoid process)|(?:Costal cartilage of )?\w+ rib)(?:\.[rl])?$/i.test(name);}
function modeSideIsOff(name,kind){
 // Spinal is bilateral in BOTH modes; generic Mode 1/upper-limb right-only rules do not apply.
 if(focus==='spinal')return false;
 if(kind==='bone'||!(/\.l$/i.test(name)||name==='Iliocostalis colli muscle'))return false;
 if(mode==='anatomy'||activeUpper())return true;
 if(kind!=='muscle')return false;
 const tags=tissueByName.get(name)?.[3].split(' ')||[];
 return !(mode==='kinesiology'&&tags.includes('spinal'));
}
function upperBoneRelevant(name,region){
 const n=name.replace(/\.[rl]$/i,'');
 if(region==='scapularGirdle')return /^(Clavicle|Scapula|Sternum|Body of sternum|Manubrium of sternum|Xiphoid process|\w+ rib|Costal cartilage of \w+ rib|Vertebra T\d+)$/.test(n);
 if(region==='shoulder')return /^(Clavicle|Scapula|Humerus)$/.test(n);
 if(region==='elbow')return /^(Humerus|Radius|Ulna)$/.test(n);
 if(region==='wristHand')return /^(Radius|Ulna|(?:Capitate|Hamate|Lunate|Pisiform|Scaphoid|Trapezium|Trapezoid|Triquetrum) bone|.*(?:carpal|metacarpal|phalanx of \w+ finger of hand).*)$/i.test(n);
 return false;
}
function upperBoneDefaultState(name,region){return region==='scapularGirdle'&&upperThoraxContextBone(name)?'fade':upperBoneRelevant(name,region)?'on':'fade';}
function jointOnlyStructure(name,kind){
 if(kind!=='bone'){
  if(!relevant(name,focus))return false;
  return focus==='spinal'||!name.endsWith('.l');
 }
 if(isUpperFocus(focus))return upperBoneRelevant(name,focus)&&(!/\.(?:l)$/i.test(name))&&(/\.(?:r)$/i.test(name)||focus==='scapularGirdle'&&upperThoraxContextBone(name)&&!name.endsWith('.l'));
 if(focus==='spinal')return /^(?:Vertebra [CTL]\d+|Hip bone|Sacrum|Coccyx|(?:Costal cartilage of )?(?:First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth|Eleventh|Twelfth) rib|(?:Body of sternum|Manubrium of sternum|Sternum|Xiphoid process))(?:\.[rl])?$/i.test(name);
 if(focus==='hip')return /^(?:Hip bone\.r|Femur\.r|Vertebra L[1-5]|Sacrum)$/.test(name);
 if(focus==='knee')return /^(?:Femur|Tibia|Fibula|Patella)\.r$/.test(name);
 if(focus==='ankle')return /\.(?:r)$/i.test(name)&&/^(?:Tibia|Fibula|Talus|Calcaneus|Navicular bone|Cuboid bone|.*cuneiform bone|.*tarsal bone|.*metatarsal bone|.*phalanx of .* foot)/i.test(name);
 return false;
}
function focusViewIncludes(name,kind){return focus==='body'||focusView!=='joint'||jointOnlyStructure(name,kind);}
function syncFocusViewUI(){const controls=$('focusViewControls');controls.hidden=focus==='body';for(const button of controls.querySelectorAll('[data-focus-view]')){const selected=button.dataset.focusView===focusView;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));}}
function setFocusView(view){focusView=view==='joint'?'joint':'regional';syncFocusViewUI();syncTissueUI();syncBodyListFocus();updateVisibility();}
function jointGroupNames(group){
 if(group==='bone')return [...registered.keys()].filter(name=>category.get(name)==='bone'&&(
  isUpperFocus(focus)?upperBoneRelevant(name,focus):
  focus==='spinal'?spinalStructureVisible(name)&&!/cartilage/i.test(name):
  focus==='hip'?hipJointBoneNames().includes(name):
  focus==='knee'?/^(?:Femur|Tibia|Fibula|Patella)\.r$/.test(name):
  focus==='ankle'?/^(?:Tibia|Fibula|Talus|Calcaneus|Navicular bone|Cuboid bone|.*cuneiform bone|.*tarsal bone|.*metatarsal bone|.*phalanx of .* foot)\.r$/i.test(name):false
 )&&focusViewIncludes(name,'bone'));
 return tissues.filter(([name])=>registered.has(name)&&(!activeUpper()||!modeSideIsOff(name,category.get(name)))&&relevant(name,focus)&&(bulkGroup(name,category.get(name))===group||focus==='ankle'&&group==='muscle'&&name==='Tendon of extensor digitorum longus.r')&&!ankleRetinaculumNames.has(name)&&focusViewIncludes(name,category.get(name))).map(([name])=>name);
}
function spinalGroupDisplayState(group){
 const names=spinalDisplayNames(tissues,group,registered);
 return spinalDisplayState(names,tissueStates);
}
function spinalRowState(row){return spinalDisplayState(JSON.parse(row.dataset.spinalMembers||'[]'),tissueStates);}
function setSpinalRowState(row,state){
 for(const name of JSON.parse(row.dataset.spinalMembers||'[]'))tissueStates.set(name,state);
 updateVisibility();
}
function makeSpinalRowButton(row){
 const b=document.createElement('button');b.type='button';b.dataset.spinalRow='true';b.dataset.spinalMembers=JSON.stringify(row.names||[]);
 const title=document.createElement('span');title.textContent=row.label;const state=document.createElement('small');b.append(title,state);
 b.addEventListener('click',()=>{const current=spinalRowState(b);setSpinalRowState(b,nextVisibility(current==='mixed'?'on':current));});
 return b;
}
function syncSpinalTissueControls(){
 const spinal=focus==='spinal';
 $('spinalTissueControls').hidden=!spinal||spinalTissueIsolation;
 $('generalConnectiveHeading').hidden=spinal;
 $('ligamentDetails').hidden=spinal;
 if(spinal)$('connectivePanel').hidden=spinalTissueIsolation;
 for(const b of document.querySelectorAll('[data-spinal-display]')){
  const group=b.dataset.spinalDisplay,state=spinalGroupDisplayState(group),active=state===b.dataset.displayState;
  b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active));
  b.disabled=group==='ligament'&&!spinalDisplayNames(tissues,group,registered).length;
 }
 for(const row of document.querySelectorAll('[data-spinal-row]')){const state=spinalRowState(row);row.dataset.state=state;row.querySelector('small').textContent=state==='fade'?'Fade':state==='mixed'?'Mixed':state.toUpperCase();}
}
function spinalMotionBounds(){const box=new THREE.Box3();if(spinalTissueIsolation){for(const name of ['Vertebra T5','Vertebra T6','Vertebra T7','Intervertebral disc T5-T6',SPINAL_DEMO_DISC]){const b=worldBox(name);if(b)box.union(b)}for(const entry of spinalTissueFocus.entries){if(!entry.mesh.visible)continue;entry.mesh.updateWorldMatrix(true,false);box.union(new THREE.Box3().setFromObject(entry.mesh));}}else for(const name of spinalFocusNames(spinalRegion)){const b=worldBox(name);if(b)box.union(b)}return box;}
function frameSpinalDemoJoint(){if(!modelLoaded)return;const box=spinalMotionBounds();if(box.isEmpty())return;const center=box.getCenter(new THREE.Vector3()),extent=box.getSize(new THREE.Vector3()).length();frame(center,extent*.98);setView('back');}
function setSpinalTissueGroup(group,state){
 if(focus!=='spinal')return;
 if(group==='disc'){spinalDiscState=state;updateVisibility();spinalArticulation.lastPoseKey=null;updatePose();return;}
 if(group==='ligament'||group==='surrounding'){setSpinalDisplayState(tissues,group,state,tissueStates,registered);updateVisibility();return;}
 if(group!=='demo')return;
 const entering=state==='on'&&!spinalTissueIsolation,leaving=state!=='on'&&spinalTissueIsolation;
 if(entering)spinalTissueReturnState={region:spinalRegion,mode,motion,motionValue,values:{...spinalValues},breathEffort};
 spinalTissueIsolation=state==='on';
 if(entering){setPlaying(false);spinalRegion='trunk';breathEffort='quiet';Object.assign(spinalDemoValues,{flex:0,rot:0,side:0});motionValues=spinalDemoValues;motion='flex';motionValue=0;setMode('kinesiology');updateModeUI();updateVisibility();spinalArticulation.lastPoseKey=null;setMotion('flex');modeTransition=false;}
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
 else if(leaving){spinalArticulation.lastPoseKey=null;updatePose();frameFocus('spinal',mode==='kinesiology'?spinalRegion:null);}
}
 for(const button of document.querySelectorAll('[data-spinal-display]'))button.addEventListener('click',()=>setSpinalTissueGroup(button.dataset.spinalDisplay,button.dataset.displayState));
 for(const button of document.querySelectorAll('[data-spinal-detail]')){const detail=$(button.dataset.spinalDetail);button.addEventListener('click',()=>{detail.open=!detail.open;});detail.addEventListener('toggle',()=>button.setAttribute('aria-expanded',String(detail.open)));}
function hipJointBoneNames(){return [...registered.keys()].filter(name=>category.get(name)==='bone'&&/^(?:Hip bone\.r|Femur\.r|Vertebra L[1-5]|Sacrum)$/.test(name));}
 function focusBoneState(){let names=[];if(isUpperFocus(focus))names=[...registered.keys()].filter(n=>category.get(n)==='bone'&&upperBoneRelevant(n,focus));else if(focus==='spinal')names=[...registered.keys()].filter(n=>category.get(n)==='bone'&&spinalStructureVisible(n)&&!/cartilage/i.test(n));else if(focus==='hip')names=hipJointBoneNames();const states=new Set(names.map(n=>isUpperFocus(focus)?upperBoneStates.get(n)??upperBoneDefaultState(n,focus):focus==='spinal'?spinalBoneStates.get(n)||boneState:focus==='hip'?bodyStates.get(n)||boneState:boneState));return states.size===1?[...states][0]||'on':'mixed';}
 function syncFocusBoneControl(){const button=$('focusBoneToggle');if(!button)return;const state=focusBoneState();button.dataset.state=state;button.querySelector('small').textContent=state==='fade'?'Fade':state==='mixed'?'Mixed':state.toUpperCase();}
 $('focusBoneToggle').addEventListener('click',()=>{const current=focusBoneState(),next=nextVisibility(current==='mixed'?'on':current);if(isUpperFocus(focus))cycleBulk('bone');else setJointGroup('bone',next);syncFocusBoneControl();});
function syncAnatomyAxisControls(){const spinal=focus==='spinal',hip=focus==='hip';$('spinalStructureToggle').hidden=!spinal;$('spinalDiscToggle').hidden=!spinal;$('spinalStructureToggle').dataset.state=spinalTissueIsolation?'on':'off';$('spinalStructureToggle').querySelector('small').textContent=spinalTissueIsolation?'ON':'OFF';$('spinalDiscToggle').dataset.state=spinalDiscState;$('spinalDiscToggle').querySelector('small').textContent=spinalDiscState==='fade'?'Fade':spinalDiscState==='mixed'?'Mixed':spinalDiscState.toUpperCase();$('hipAxisVisibility').hidden=!hip;$('hipAxisVisibility').dataset.state=hipAxisOn?'on':'off';$('hipAxisVisibility').querySelector('small').textContent=hipAxisOn?'ON':'OFF';hipAxisGroup.visible=hip&&hipAxisOn;}
$('spinalStructureToggle').addEventListener('click',()=>{setSpinalTissueGroup('demo',spinalTissueIsolation?'off':'on');syncAnatomyAxisControls();});
$('spinalDiscToggle').addEventListener('click',()=>{setSpinalTissueGroup('disc',nextVisibility(spinalDiscState));syncAnatomyAxisControls();});
$('hipAxisVisibility').addEventListener('click',()=>{hipAxisOn=!hipAxisOn;syncAnatomyAxisControls();if(hipAxisOn)buildHipAxes();});
function syncJointPresets(){for(const button of document.querySelectorAll('[data-joint-bulk]')){const group=button.dataset.jointBulk,names=jointGroupNames(group),states=group==='connective'&&focus==='spinal'?new Set([spinalGroupDisplayState('ligament'),spinalGroupDisplayState('surrounding')]):new Set(names.map(name=>group==='bone'?(visibleStates.get(name)||'off'):(tissueStates.get(name)||'off'))),active=states.size===1&&states.has(button.dataset.displayState);button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));button.disabled=focus==='body'||!names.length;}}
function setJointGroup(group,state){if(focus==='body')return;if(focus==='spinal'&&group==='connective'){setSpinalDisplayState(tissues,'ligament',state,tissueStates,registered);setSpinalDisplayState(tissues,'surrounding',state,tissueStates,registered);updateVisibility();return;}if(group==='bone'){boneState=state;patellaState=state;if(focus==='spinal')spinalBoneStates.clear();if(focus==='hip')for(const name of hipJointBoneNames())bodyStates.set(name,state);}else{for(const name of jointGroupNames(group))tissueStates.set(name,state);if(group==='muscle'){selectedMuscleGroup[focus]=null;for(const button of $('muscleGroups').children)button.classList.remove('selected');}if(focus==='ankle')syncAnkleMuscleTendons();}updateVisibility();if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});}
for(const button of document.querySelectorAll('[data-joint-bulk]'))button.addEventListener('click',e=>{e.preventDefault();setJointGroup(button.dataset.jointBulk,button.dataset.displayState);});
function cycleBodyStructure(name){const kind=category.get(name),group=bulkGroup(name,kind);bulkCycleCursor[group]=null;if(isUpperFocus(focus)){const current=kind==='bone'?(upperBoneStates.get(name)??(upperBoneDefaultState(name,focus))):(tissueStates.get(name)||'off'),value=nextVisibility(current);if(kind==='bone')upperBoneStates.set(name,value);else tissueStates.set(name,value);updateVisibility();if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});return;}const value=nextVisibility(bodyStates.get(name)||'on');bodyStates.set(name,value);if(name==='Patella.r')patellaState=value;if(tissueByName.has(name))tissueStates.set(name,value);updateVisibility();if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});}
function cycleSpinalBone(name){if(isSpinalCartilage(name))spinalDiscState=nextVisibility(spinalDiscState);else spinalBoneStates.set(name,nextVisibility(spinalBoneStates.get(name)||boneState));updateVisibility();if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});}
function cycleTissue(name){
 if(focus==='spinal'&&category.get(name)==='disc'){spinalDiscState=nextVisibility(spinalDiscState);updateVisibility();if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});return;}
 if(focus==='spinal'&&spinalDisplayGroup(category.get(name))){
  const group=spinalDisplayGroup(category.get(name)),row=spinalDisplayRows(tissues,group,registered).find(r=>r.names.includes(name));
  if(row){const current=spinalDisplayState(row.names,tissueStates),next=nextVisibility(current==='mixed'?'on':current);for(const n of row.names)tissueStates.set(n,next);updateVisibility();if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});return;}
 }
 bulkCycleCursor[bulkGroup(name,category.get(name))]=null;if(['muscle','tendon','aponeurosis','fascia'].includes(category.get(name))){selectedMuscleGroup[focus]=null;for(const b of $('muscleGroups').querySelectorAll('[data-muscle-group]'))b.classList.remove('selected');}const target=focus==='ankle'&&name==='Tendon of extensor digitorum longus.r'?'Extensor digitorum longus.r':name;tissueStates.set(target,nextVisibility(tissueStates.get(target)));if(focus==='ankle'&&(ankleCalfMuscleNames.has(target)||target==='Extensor digitorum longus.r'))syncAnkleMuscleTendons();updateVisibility();if(focus==='spinal')updatePose();if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});}
const ankleCalfMuscleNames=new Set(['Medial head of gastrocnemius.r','Lateral head of gastrocnemius.r','Soleus muscle.r']);
function syncAchillesVisibility(){if(focus!=='ankle')return;const states=[...ankleCalfMuscleNames].map(name=>tissueStates.get(name)||'off');tissueStates.set('Calcaneal tendon.r',states.includes('on')?'on':states.includes('fade')?'fade':'off');}
function syncAnkleMuscleTendons(){if(focus!=='ankle')return;tissueStates.set('Tendon of extensor digitorum longus.r',tissueStates.get('Extensor digitorum longus.r')||'off');syncAchillesVisibility();}
function applyMuscleGroup(key,group){
 selectedMuscleGroup[focus]=key;
 for(const [name,,kind] of tissues){
  const managed=focus==='spinal'?kind==='muscle'||kind==='tendon':['muscle','tendon','fascia','aponeurosis'].includes(kind);
  if(!managed)continue;
  tissueStates.set(name,relevant(name,focus)?presetMuscleState(group,name):'off');
 }
 if(focus==='ankle')syncAnkleMuscleTendons();
 if(focus==='hip')tissueStates.set('Iliotibial tract.r','fade');
 updateVisibility();if(focus==='spinal')updatePose();for(const button of $('muscleGroups').querySelectorAll('[data-muscle-group]'))button.classList.toggle('selected',button.dataset.muscleGroup===key);
 if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});
}
function spinalDefaultMuscleState(name,kind,defaultState='on'){
 if(kind!=='muscle')return defaultState;
 if(/^(?:Latissimus dorsi muscle|(?:Ascending|Transverse|Descending) part of trapezius muscle|Sternocleidomastoid muscle|External abdominal oblique muscle|Serratus anterior muscle|Splenius capitis muscle|Splenius colli muscle)\.[lr]$/.test(name))return 'fade';
 return defaultState;
}
function resetSpinalMuscleStates(){for(const [name,,kind] of tissues)if((kind==='muscle'||kind==='tendon')&&relevant(name,'spinal'))tissueStates.set(name,spinalDefaultMuscleState(name,kind));}
function cyclePatella(){patellaState=nextVisibility(focus==='body'?bodyStates.get('Patella.r')||'on':patellaState);bodyStates.set('Patella.r',patellaState);updateVisibility();if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});}
$('muscleDetailToggle').addEventListener('click',()=>{$('muscleDetails').open=!$('muscleDetails').open;});$('muscleDetails').addEventListener('toggle',()=>{$('muscleDetailToggle').setAttribute('aria-expanded',String($('muscleDetails').open));});
$('connectiveDetailToggle').addEventListener('click',()=>{$('ligamentDetails').open=!$('ligamentDetails').open;});$('ligamentDetails').addEventListener('toggle',()=>{$('connectiveDetailToggle').setAttribute('aria-expanded',String($('ligamentDetails').open));});
$('patellaVisibility').addEventListener('click',cyclePatella);
$('retinaculumVisibility').addEventListener('click',()=>{const state=nextVisibility($('retinaculumVisibility').dataset.state);for(const name of ankleRetinaculumNames)tissueStates.set(name,state);updateVisibility();});
$('boneVisibility').addEventListener('click',()=>{boneState=nextVisibility(boneState);updateVisibility();});
 function cycleBulk(group){const previous=bulkCycleCursor[group]??bulkStates[group];bulkStates[group]=previous==='mixed'?'on':nextVisibility(previous);bulkCycleCursor[group]=bulkStates[group];
  const included=name=>(focus==='body'||(isUpperFocus(focus)?(category.get(name)==='bone'||relevant(name,focus)):relevant(name,focus)));
  for(const name of registered.keys())if(bulkGroup(name,category.get(name))===group&&included(name)){if(isUpperFocus(focus)&&group==='bone')upperBoneStates.set(name,bulkStates[group]);else if(isUpperFocus(focus))tissueStates.set(name,bulkStates[group]);else bodyStates.set(name,bulkStates[group]);}
  for(const [name] of tissues)if(bulkGroup(name,category.get(name))===group&&included(name)){if(isUpperFocus(focus))tissueStates.set(name,bulkStates[group]);else bodyStates.set(name,bulkStates[group]);}
 updateVisibility();if(activeSelection)selectStructure(activeSelection,{showFloating:!$('floatingSelection').hidden});
}
function uiBodyLists(){for(const id of ['bodyBoneList','bodyConnectiveList','bodyMuscleList'])$(id).replaceChildren();
 const containers={bone:'bodyBoneList',connective:'bodyConnectiveList',muscle:'bodyMuscleList'};
 for(const [name,kind] of category){const row=document.createElement('button');row.type='button';row.dataset.bodyTissue=name;
  const title=document.createElement('span');title.textContent=kind==='bone'?((japaneseName(name)||englishName(name))+(category.has(name.replace(/\.r$/i,'.l'))?(name.endsWith('.l')?'（左）':'（右）'):'')):displayTissueName(name,japaneseName(name)||englishName(name),kind);const state=document.createElement('small');row.append(title,state);
  const color=muscleColors[name]||upperLimbMuscleColors.get(name)||upperLimbLigamentColors.get(name)||tendonColors[name]||tendonSheathColors[name]||aponeurosisColors[name]||fasciaColors[name]||spinalLigamentColors[name]||hipLigamentColors[name]||ankleLigamentColors[name]||ankleRetinaculumColors[name]||({tendon:0xd8cbb2,tendonSheath:0xb9c8cf,aponeurosis:0xd0c4ae,fascia:0xc7bda9})[kind];if(color)row.style.setProperty('--tissue-color','#'+color.toString(16).padStart(6,'0'));
   row.addEventListener('click',()=>cycleBodyStructure(name));$(containers[bulkGroup(name,kind)]).append(row);
 }
  syncBodyListFocus();

}
function syncBodyListFocus(){for(const row of document.querySelectorAll('[data-body-tissue]')){const name=row.dataset.bodyTissue,kind=category.get(name),upper=isUpperFocus(focus);row.hidden=upper&&(kind==='bone'?(!upperBoneRelevant(name,focus)||/\.l$/i.test(name)):(!relevant(name,focus)||/\.l$/i.test(name)));const label=row.querySelector('span');if(kind==='bone')label.textContent=(japaneseName(name)||englishName(name)).replace(/[（(]右[）)]$/,'').replace(/[（(]左[）)]$/,'');else label.textContent=displayTissueName(name,japaneseName(name)||englishName(name),kind);}}
function spinalBulkMembers(button){return spinalMuscleBulkNames(tissues,button.dataset.spinalBulkRegion,button.dataset.spinalBulkSide,registered);}
function makeSpinalBulkButton(region,side,label){
 const b=document.createElement('button');b.type='button';b.className='spinalBulkButton';b.dataset.spinalBulkRegion=region;b.dataset.spinalBulkSide=side;
 const title=document.createElement('span');title.textContent=label;const state=document.createElement('small');b.append(title,state);
 b.setAttribute('aria-label',label+' 一括表示切替');
 b.addEventListener('click',()=>{const members=spinalBulkMembers(b),current=spinalDisplayState(members,tissueStates),next=current==='mixed'?'on':nextVisibility(current);for(const n of members)tissueStates.set(n,next);selectedMuscleGroup.spinal=null;for(const item of $('muscleGroups').querySelectorAll('[data-muscle-group]'))item.classList.remove('selected');updateVisibility();});
 return b;
}
function syncTissueUI(){for(const b of document.querySelectorAll('[data-spinal-bulk-region]')){const members=spinalBulkMembers(b),state=spinalDisplayState(members,tissueStates);b.dataset.state=state;b.querySelector('small').textContent=state==='fade'?'Fade':state==='mixed'?'Mixed':state.toUpperCase();b.disabled=!members.length;}for(const row of document.querySelectorAll('[data-tissue]')){
 const name=row.dataset.tissue;row.hidden=(activeUpper()||focus==='spinal')&&modeSideIsOff(name,category.get(name))||!relevant(name,focus)||!focusViewIncludes(name,category.get(name));row.dataset.state=tissueStates.get(name)||'off';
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
  const pts=bounds.map(v=>v.clone().applyMatrix4(root.matrixWorld).project(displayCamera()));
  return {x0:Math.min(...pts.map(p=>p.x)),x1:Math.max(...pts.map(p=>p.x)),y0:Math.min(...pts.map(p=>p.y)),y1:Math.max(...pts.map(p=>p.y)),z:pts.reduce((v,p)=>v+p.z,0)/8};};
 const right=[...skeletonBounds.keys()].filter(n=>n.endsWith('.r')&&visibleStates.get(n)!=='off').map(projectBox).filter(Boolean);
 for(const name of skeletonBounds.keys()){if(!name.endsWith('.l'))continue;if(focus==='spinal'&&isSpinalCartilage(name))continue;const l=projectBox(name);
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
function buildHipAxes(){
 const femurRoot=registered.get('Femur.r'),pelvis=worldBox('Hip bone.r');if(!femurRoot||!pelvis)return;
 scene.updateMatrixWorld(true);femurRoot.updateWorldMatrix(true,true);
 const worldToFemur=femurRoot.matrixWorld.clone().invert(),points=[],v=new THREE.Vector3();
 for(const mesh of getMeshes('Femur.r')){mesh.updateWorldMatrix(true,false);const attr=mesh.geometry?.attributes?.position;if(!attr)continue;for(let i=0;i<attr.count;i++){v.fromBufferAttribute(attr,i).applyMatrix4(mesh.matrixWorld).applyMatrix4(worldToFemur);points.push(v.clone());}}
 if(points.length<20)return;
 let minY=Infinity,maxY=-Infinity,minZ=Infinity,maxZ=-Infinity;
 for(const p of points){minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z);}
 const height=maxY-minY;if(height<=0)return;const center=points.reduce((o,p)=>o.add(p),new THREE.Vector3()).multiplyScalar(1/points.length);
 const pelvisCenter=pelvis.getCenter(new THREE.Vector3()).applyMatrix4(worldToFemur),medial=new THREE.Vector3(pelvisCenter.x-center.x,0,pelvisCenter.z-center.z).normalize();if(medial.lengthSq()<.5)medial.set(1,0,0);
 const mean=arr=>arr.reduce((o,p)=>o.add(p),new THREE.Vector3()).multiplyScalar(1/arr.length);
 const shaftBand=(lo,hi)=>points.filter(p=>p.y>=minY+height*lo&&p.y<=minY+height*hi);
 const lowerShaft=shaftBand(.34,.46),upperShaft=shaftBand(.53,.66);if(!lowerShaft.length||!upperShaft.length)return;
 const lowerCenter=mean(lowerShaft),upperCenter=mean(upperShaft),shaftDirection=upperCenter.clone().sub(lowerCenter).normalize();
 const medialOffset=p=>(p.x-center.x)*medial.x+(p.z-center.z)*medial.z;
 const proximal=points.filter(p=>p.y>=maxY-height*.17&&medialOffset(p)>height*.015);
 const headCenter=proximal.length?mean(proximal):upperShaft.reduce((o,p)=>o.add(p),new THREE.Vector3()).multiplyScalar(1/upperShaft.length);
 // Estimate the femoral neck axis from the femoral head centre and the
 // proximal-medial neck surface, then intersect it with the diaphyseal
 // centreline. Keep the shared point on the shaft centreline and inside the
 // proximal femur even when the two sampled centre lines are slightly skew.
 const neckBand=points.filter(p=>p.y>=minY+height*.70&&p.y<=minY+height*.84&&medialOffset(p)>height*.035);
 const neckCenter=neckBand.length>12?mean(neckBand):lowerCenter.clone().addScaledVector(shaftDirection,(minY+height*.82-lowerCenter.y)/(shaftDirection.y||1));
 const neckDirection=headCenter.clone().sub(neckCenter).normalize(),w=lowerCenter.clone().sub(neckCenter),b=shaftDirection.dot(neckDirection),d=shaftDirection.dot(w),e=neckDirection.dot(w),denom=1-b*b;
 let axisIntersection;
 if(denom>1e-4){const shaftT=(b*e-d)/denom;axisIntersection=lowerCenter.clone().addScaledVector(shaftDirection,shaftT);}
 else axisIntersection=lowerCenter.clone().addScaledVector(shaftDirection,(minY+height*.82-lowerCenter.y)/(shaftDirection.y||1));
 const minIntersectionY=minY+height*.70,maxIntersectionY=minY+height*.88;
 if(axisIntersection.y<minIntersectionY||axisIntersection.y>maxIntersectionY)axisIntersection=lowerCenter.clone().addScaledVector(shaftDirection,(minY+height*.82-lowerCenter.y)/(shaftDirection.y||1));
 const finalNeckDirection=headCenter.clone().sub(axisIntersection).normalize();if(finalNeckDirection.lengthSq()<.5)return;
 const distal=points.filter(p=>p.y<=minY+height*.16),posteriorLimit=minZ+(maxZ-minZ)*.18,posterior=distal.filter(p=>p.z<=posteriorLimit);
 const condyleSource=posterior.length>12?posterior:distal;const medialSort=condyleSource.map(p=>({p,s:(p.x-center.x)*medial.x+(p.z-center.z)*medial.z})).sort((a,b)=>a.s-b.s),split=Math.floor(medialSort.length*.5),lateralPts=medialSort.slice(0,split).map(x=>x.p),medialPts=medialSort.slice(split).map(x=>x.p);if(!lateralPts.length||!medialPts.length)return;
 const condyleLateral=mean(lateralPts),condyleMedial=mean(medialPts),condylarDirection=condyleMedial.clone().sub(condyleLateral).normalize();
 for(const child of [...hipAxisGroup.children]){child.geometry?.dispose();if(Array.isArray(child.material))child.material.forEach(m=>m.dispose());else child.material?.dispose();}hipAxisGroup.clear();
 const scale=height,localToWorld=p=>p.applyMatrix4(femurRoot.matrixWorld);
 const line=(name,a,b,color,dashed=false)=>{
  const start=localToWorld(a.clone()),end=localToWorld(b.clone()),delta=end.clone().sub(start),length=delta.length();if(length<1e-5)return;
  const material=new THREE.MeshBasicMaterial({color,depthTest:false,depthWrite:false}),radius=scale*.0018;
  const addSegment=(from,to,index)=>{const vector=to.clone().sub(from),segmentLength=vector.length();if(segmentLength<1e-5)return;const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,segmentLength,8),material);mesh.name=`${name} ${index+1}`;mesh.position.copy(from).add(to).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),vector.normalize());mesh.renderOrder=61;hipAxisGroup.add(mesh);};
  if(!dashed)addSegment(start,end,0);
  else{const unit=delta.normalize(),dash=scale*.028,gap=scale*.018;let cursor=0,index=0;while(cursor<length){const stop=Math.min(cursor+dash,length);addSegment(start.clone().addScaledVector(unit,cursor),start.clone().addScaledVector(unit,stop),index++);cursor=stop+gap;}}
 };
 // Both angle constructions now share the neck-shaft axis intersection.
 // The shaft line continues down the diaphysis; the neck line points toward
 // the centre of the femoral head.
 const shaftA=axisIntersection.clone().addScaledVector(shaftDirection,-scale*.70),shaftB=axisIntersection.clone().addScaledVector(shaftDirection,scale*.12);
 line('Femoral shaft axis (neck-shaft reference)',shaftA,shaftB,0x79d6a1);
 const neckA=neckCenter.clone().addScaledVector(finalNeckDirection,-scale*.18),neckB=neckCenter.clone().addScaledVector(finalNeckDirection,scale*.30);
 line('Femoral neck axis',neckA,neckB,0x72c9ff);
 // Anteversion is a transverse-plane angle. Compare the neck direction
 // projected perpendicular to the shaft with the posterior-condylar axis.
 line('Posterior condylar axis',condyleLateral,condyleMedial,0xffbd72,true);
 const transverseNeck=finalNeckDirection.clone().addScaledVector(shaftDirection,-finalNeckDirection.dot(shaftDirection)).normalize();
 const condylarTransverse=condylarDirection.clone().addScaledVector(shaftDirection,-condylarDirection.dot(shaftDirection)).normalize();
 const anteversionCenter=axisIntersection.clone(),anteversionHalf=scale*.22;
 line('Anteversion projected neck axis',anteversionCenter.clone().addScaledVector(transverseNeck,-anteversionHalf*.18),anteversionCenter.clone().addScaledVector(transverseNeck,anteversionHalf),0x72c9ff);
 line('Anteversion posterior-condylar reference',anteversionCenter.clone().addScaledVector(condylarTransverse,-anteversionHalf),anteversionCenter.clone().addScaledVector(condylarTransverse,anteversionHalf),0xffbd72,true);
 hipAxisLastBuild=performance.now();hipAxisGroup.visible=focus==='hip'&&hipAxisOn;
}
function syncAngleReadout(){
 const shown=spinalTissueIsolation?Math.round(motionValue*10)/10:Math.round(motionValue),breathReadout=breathEffort==='forced'?`${Math.round(Math.abs(motionValue-50)*2)}%`:`${shown}%`,angleReadout=shown===0?'0°':`${shown>0?'+':'−'}${Math.abs(shown)}°`;
 const el=$('angleReadout'),label=focus==='spinal'&&spinalRegion==='thorax'&&motion==='breath'?breathReadout:angleReadout;
 if(el.textContent!==label)el.textContent=label;
}
function updatePose(){upperRenderDirty=true;if(!activeUpper())upperArticulation.apply(null);spinalArticulation.apply(focus==='spinal'&&mode==='kinesiology'?(spinalTissueIsolation?'segment':spinalRegion):'neck',focus==='spinal'&&mode==='kinesiology'?motion:'flex',focus==='spinal'&&mode==='kinesiology'?motionValue:0,breathEffort);if(activeUpper())upperArticulation.apply(focus,motion,motionValue);if(spinalTissueIsolation)spinalTissueFocus.update(motion,motionValue);if(!kneeModelReady)return;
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
 syncAngleReadout();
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
 if(!region)return names.filter(name=>head(name)||cervical(name)||thoracic(name)||lumbar(name)||/^(Sacrum|Coccyx|Hip bone)(\.[rl])?$/i.test(name));
 if(region==='neck')return names.filter(name=>head(name)||cervical(name)||/^Vertebra T[12]$/i.test(name)||shoulder(name));
 if(region==='trunk')return names.filter(name=>thoracic(name)||lumbar(name)||pelvis(name)||ribs(name)||shoulder(name));
 return names.filter(name=>thoracic(name)||ribs(name)||shoulder(name));
}
function upperJointFocus(f){
 const box=name=>{const out=new THREE.Box3();for(const mesh of getMeshes(name)){mesh.updateWorldMatrix(true,false);if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();if(mesh.geometry.boundingBox)out.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));}return out.isEmpty()?null:out;},center=b=>b?.getCenter(new THREE.Vector3())||null;
 const atY=(b,y)=>{const p=center(b);if(p)p.y=y;return p;};
 const avg=points=>{const usable=points.filter(Boolean);return usable.length?usable.reduce((p,q)=>p.add(q),new THREE.Vector3()).multiplyScalar(1/usable.length):null;};
 const humerus=box('Humerus.r'),radius=box('Radius.r'),ulna=box('Ulna.r'),scapula=box('Scapula.r');
 if(f==='scapularGirdle')return {target:center(scapula),extent:.30};
 if(f==='shoulder')return {target:atY(humerus,humerus?.max.y),extent:activeUpper()?.37:.30};
 if(f==='elbow')return {target:avg([atY(humerus,humerus?.min.y),atY(radius,radius?.max.y),atY(ulna,ulna?.max.y)]),extent:.48};
 if(f==='wristHand'){
  const hand=new THREE.Box3();for(const name of registered.keys())if(category.get(name)==='bone'&&name.endsWith('.r')&&/(?:Capitate|Hamate|Lunate|Pisiform|Scaphoid|Trapezium|Trapezoid|Triquetrum) bone|metacarpal bone|phalanx of .* finger of hand/i.test(name)){const b=box(name);if(b)hand.union(b);}
  const wrist=avg([atY(radius,radius?.min.y),atY(ulna,ulna?.min.y),atY(hand,hand?.max.y)]);
  return {target:activeUpper()&&wrist? wrist.lerp(center(hand)||wrist,.48):wrist||center(hand),extent:activeUpper()?.29:.46};
 }
 return null;
}
function frameFocus(f=focus,spinalScope=null){if(!modelLoaded){if(isUpperFocus(f))diagnostics('Upper focus skipped: modelLoaded=false');return;}if(isUpperFocus(f)){const joint=upperJointFocus(f);if(joint?.target){frame(joint.target,joint.extent);return;}const box=new THREE.Box3();for(const [name,kind] of category){if(kind==='bone'?upperBoneRelevant(name,f):relevant(name,f)){const b=worldBox(name);if(b)box.union(b);}}if(!box.isEmpty()){const center=box.getCenter(new THREE.Vector3()),extent=box.getSize(new THREE.Vector3()).length();frame(center,Math.min(extent*.18,.62));}return;}
  if(f==='spinal'){
   if(spinalTissueIsolation){frameSpinalDemoJoint();return;}
   const box=new THREE.Box3();for(const name of spinalFocusNames(spinalScope)){const b=worldBox(name);if(b)box.union(b)}
   if(!box.isEmpty()){const center=box.getCenter(new THREE.Vector3()),extent=box.getSize(new THREE.Vector3()).length();frame(center,extent*.55);}return;
  }
 if(f==='body'&&fullBox){const d=fullBox.getSize(new THREE.Vector3()).length();frame(hipWorldPoint,d*.65);return;}
 if(f==='knee'&&kneeWorldPoint){frame(kneeModelReady?kneeObservation():kneeWorldPoint,kneeScale*3.1);return;}
 if(f==='ankle'&&ankleRig.ready){frame(ankleRig.center(),.21);return;}
 if(f==='hip'&&hipWorldPoint){frame(hipWorldPoint,kneeScale*4.2);return;}
}
function setFocus(f){if(f==='shoulder'&&modelLoaded)warmApprovedShoulder().catch(()=>{});if(f==='elbow'&&modelLoaded&&mode==='kinesiology')warmForearm();for(const group of Object.keys(bulkCycleCursor))bulkCycleCursor[group]=null;if(focus==='spinal'&&f!=='spinal'){spinalTissueIsolation=false;spinalTissueReturnState=null;}if(jointDetailStates[focus])for(const kind of ['muscle','ligament'])jointDetailStates[focus][kind]=$(kind+'Details').open;if(jointDetailStates[f])for(const kind of ['muscle','ligament'])$(kind+'Details').open=jointDetailStates[f][kind];if(focus in axisStates)axisStates[focus]=$('axisToggle').checked;if(f in axisStates)$('axisToggle').checked=axisStates[f];if(f!=='body')selectedMuscleGroup[f]=null;if(focus!=='body')savedMotion[focus]=motion;if(f==='spinal'){spinalArticulation.lastPoseKey=null;spinalBoneStates.clear();spinalRegion='neck';breathEffort='quiet';spinalDiscState='fade';spinalTissueIsolation=false;spinalTissueReturnState=null;Object.assign(spinalValues,{flex:0,rot:0,side:0,breath:50});savedMotion.spinal='flex';}if(isUpperFocus(f))upperBoneStates.clear();if(f==='body')focusView='regional';focus=f;syncFocusViewUI();if(f==='ankle'&&modelLoaded&&!ankleSolve)loadAnkleCache();motionValues=f==='ankle'?ankleValues:f==='hip'?hipValues:f==='spinal'?spinalValues:upperValues[f]||kneeValues;renderedMeniscusActive=mode==='kinesiology'&&f==='knee'?1:0;activeSelection=null;$('selectedStructure').textContent='Click a structure';$('floatingSelection').hidden=true;
 for(const el of document.querySelectorAll('[data-focus]'))el.classList.toggle('selected',el.dataset.focus===f);syncBodyListFocus();
 for(const [name,defaultState] of focusStates(f)){const kind=category.get(name);const state=f==='spinal'?(spinalConnectiveDefault(kind)??spinalDefaultMuscleState(name,kind,defaultState)):f==='ankle'&&['ligament','tendonSheath'].includes(kind)&&defaultState==='on'?'fade':defaultState;const addedCooperator=f==='shoulder'&&/^(Serratus anterior|(?:Ascending|Descending|Transverse) part of trapezius)/.test(name);const upperDefault=addedCooperator?'off':isUpperFocus(f)&&(kind==='ligament'||kind==='muscle'&&/latissimus dorsi|trapezius/i.test(name))?'fade':state;tissueStates.set(name,boneReview&&f==='knee'?(kind==='meniscus'||ligamentReview&&name in kneeLigamentBones?'on':'off'):upperDefault);}
 if(f!=='body'&&!(boneReview&&f==='knee'))tissueStates.set('Iliotibial tract.r','fade');
 if(f==='body'){axisStates.knee=false;axisStates.ankle=true;boneState='on';patellaState='fade';$('axisToggle').checked=false;bodyStates.clear();for(const name of registered.keys()){const kind=category.get(name);bodyStates.set(name,kind==='fascia'||kind==='tendonSheath'?'off':kind==='aponeurosis'?'fade':'on');}Object.assign(bulkStates,{bone:'on',connective:'mixed',muscle:'on'});document.querySelectorAll('[data-body-details]').forEach(el=>el.open=false);Object.assign(kneeValues,{flex:90,rot:0,stress:0});Object.assign(hipValues,{flex:0,abd:0,rot:0});Object.assign(ankleValues,{flex:0,invert:0,adduct:0,compound:0});savedMotion.ankle='flex';savedMotion.hip=savedMotion.knee='flex';setMotion('flex');}
 updateModeUI();setMotion(f==='body'?'flex':f==='spinal'&&spinalRegion==='thorax'?'breath':(savedMotion[f]||upperMotions[f]?.[0].id||'flex'));updatePose();updateVisibility();
 // Focus is an intentional framing operation; frame the target pose rather than an intermediate tween.
 if(poseTarget){Object.assign(renderedAngles,poseTarget.angles);renderedScrew=poseTarget.screw;rig.hip.quaternion.copy(poseTarget.hip);rig.knee.quaternion.copy(poseTarget.knee);rig.knee.position.copy(poseTarget.kneePosition);rig.patella.position.copy(poseTarget.patella);rig.patella.quaternion.copy(poseTarget.patellaRotation);modeTransition=false;scene.updateMatrixWorld(true);}
 if(f!=='ankle'){ankleRig.value=ankleRig.target=0;ankleRig.update(0,false,false);}
 frameFocus(f,f==='spinal'&&mode==='kinesiology'?spinalRegion:null);if(f==='scapularGirdle')setView('back');else if(activeUpper()&&f==='elbow')setView('lateral');
}
function syncPlayMotionUI(){const button=$('playMotion'),label=!playing?'Auto':playbackRate==='normal'?'Fast':'Pause',description=!playing?'Start automatic motion at normal speed':playbackRate==='normal'?'Increase motion to fast speed (2×)':'Pause automatic motion';button.textContent=label;button.title=description;button.setAttribute('aria-label',description);button.setAttribute('aria-pressed',String(playing));button.dataset.stage=!playing?'stopped':playbackRate;}
function setPlaying(value){playing=value;if(!value)playbackRate='normal';if(value&&poseTarget&&(rig.hip.quaternion.angleTo(poseTarget.hip)>.001||rig.knee.quaternion.angleTo(poseTarget.knee)>.001))modeTransition=true;syncPlayMotionUI();}
function cyclePlaybackStage(){if(!playing){playbackRate='normal';setPlaying(true);}else if(playbackRate==='normal'){playbackRate='fast';syncPlayMotionUI();}else setPlaying(false);}
function setMotion(m){if(m==='forearm'&&focus==='elbow'&&modelLoaded)warmForearm();setPlaying(false);playDirection=1;motion=m;motionValue=motionValues[m];
 if(axillaMotionReview&&focus==='shoulder')for(const n of ['motionSlider','playMotion','resetPose'])$(n).disabled=m!=='abd';
 for(const el of document.querySelectorAll('[data-motion]'))el.classList.toggle('selected',el.dataset.motion===m);
 const sl=$('motionSlider');const ranges={flex:[...KNEE.flexionRange,90,'伸展 / Extension 0°',`屈曲 / Flexion ${KNEE.flexionRange[1]}°`],rot:[-15,30,0,'内旋 / Internal 15°','外旋 / External 30°'],stress:[-3,3,0,'内反 / Varus 3°','外反 / Valgus 3°']};
 const spinal=[...spinalRange(spinalTissueIsolation?'segment':spinalRegion,m),0],spinalLabels=m==='breath'?['呼気 / Expiration','吸気 / Inspiration']:m==='flex'?[`${Math.abs(spinal[0])}° 伸展 / Extension`,`${spinal[1]}° 屈曲 / Flexion`]:m==='rot'?['左回旋 / Left rotation','右回旋 / Right rotation']:['左側屈 / Left lateral flexion','右側屈 / Right lateral flexion'];
  const u=upperMotionControl();const v=u?[u.min,u.max,0,u.negative,u.positive]:focus==='spinal'?[spinal[0],spinal[1],0,spinalLabels[0],spinalLabels[1]]:(focus==='ankle'?ankleRanges:focus==='hip'?hipRanges:ranges)[m];sl.min=v[0];sl.max=v[1];sl.step='.1';sl.value=motionValue;sl.setAttribute('aria-label',focus==='spinal'&&spinalRegion==='thorax'?'Breathing phase':'Joint angle');$('negativeLabel').textContent=v[3].replace(/ \/ [A-Za-z]+ /,' ');$('positiveLabel').textContent=v[4].replace(/ \/ [A-Za-z]+ /,' ');updatePose();if(focus==='spinal'&&mode==='kinesiology'&&modelLoaded)frameFocus('spinal',spinalRegion)}
function spinalMuscleGroupSection(key){
 if(key.includes('neck'))return ['頸部筋群 / Neck muscles','neck'];
 if(key.includes('trunk'))return ['体幹筋群 / Trunk muscles','trunk'];
 if(key.includes('quiet-')||key.includes('forced-')||key==='spinal-core')return ['胸郭・呼吸筋群 / Thoracic and respiratory muscles','thorax'];
 return ['体幹筋群 / Trunk muscles','trunk'];
}
function appendMuscleGroupButton(parent,key,group){
 const button=document.createElement('button');button.type='button';button.dataset.muscleGroup=key;button.classList.toggle('selected',selectedMuscleGroup[focus]===key);const labels=muscleGroupButtonLabels(key,group);const jp=document.createElement('span');jp.textContent=labels.jp;const en=document.createElement('small');en.textContent=labels.en;button.append(jp,en);
 button.addEventListener('click',()=>applyMuscleGroup(key,group));parent.append(button);
}
function updateModeUI(){
 const muscleListKey=focus==='spinal'?focus+'|'+mode:focus;
 if(renderedMuscleListFocus!==muscleListKey){uiMuscleList(focus==='spinal');renderedMuscleListFocus=muscleListKey;}
 $('muscleDetailToggle').hidden=false;$('muscleDetailToggle').disabled=false;$('muscleDetailToggle').textContent='筋 / Muscles';$('muscleDetailToggle').setAttribute('aria-expanded',String($('muscleDetails').open));$('connectiveDetailToggle').setAttribute('aria-expanded',String($('ligamentDetails').open));
 $('muscleGroups').replaceChildren();
  const spinalGroups=focus==='spinal'?(mode==='kinesiology'?spinalRegionMuscleGroups(spinalRegion,breathEffort):{...spinalRegionMuscleGroups('neck',breathEffort),...spinalRegionMuscleGroups('trunk',breathEffort),...spinalRegionMuscleGroups('thorax',breathEffort)}):null;
  $('muscleGroups').hidden=false;$('muscleGroups').dataset.layout=spinalGroups?(Object.keys(spinalGroups).length===1?'spinal-single':'spinal-pair'):'';
  const groupSet=spinalGroups||muscleGroups[focus]||{};
 if(spinalGroups){
  const sections=new Map();for(const [key,group] of Object.entries(groupSet)){const [label,sectionKey]=spinalMuscleGroupSection(key);if(!sections.has(sectionKey))sections.set(sectionKey,{label,groups:[]});sections.get(sectionKey).groups.push([key,group]);}
  for(const {label,groups} of sections.values()){
   const section=document.createElement('section');section.className='spinalMuscleGroupSection';section.setAttribute('aria-label',label);
   const heading=document.createElement('div');heading.className='spinalMuscleGroupHeading';heading.textContent=label;section.append(heading);
   const buttons=document.createElement('div');buttons.className='spinalMuscleGroupButtons';buttons.setAttribute('role','group');buttons.setAttribute('aria-label',label);
   if(groups.length===1)buttons.dataset.count='1';for(const [key,group] of groups)appendMuscleGroupButton(buttons,key,group);section.append(buttons);$('muscleGroups').append(section);
  }
 }else for(const [key,group] of Object.entries(groupSet))appendMuscleGroupButton($('muscleGroups'),key,group);

 const moving=mode==='kinesiology',spinalMotion=focus==='spinal';$('spinalRegionSelector').hidden=!(moving&&spinalMotion)||spinalTissueIsolation;$('breathEffortToggle').hidden=!(moving&&spinalMotion&&spinalRegion==='thorax');for(const b of document.querySelectorAll('[data-breath-effort]'))b.classList.toggle('selected',b.dataset.breathEffort===breathEffort);
 for(const b of document.querySelectorAll('[data-spinal-region]'))b.classList.toggle('selected',b.dataset.spinalRegion===spinalRegion);
 const kinds=isUpperFocus(focus)?upperMotions[focus].map(m=>[m.id,m.jp,m.en]):spinalMotion?spinalRegion==='thorax'?[]:[['flex','屈曲・伸展','Flexion / Extension'],['rot','体軸回旋','Axial rotation'],['side','側屈','Lateral flexion']]:focus==='ankle'?ankleKinds:focus==='hip'?[['flex','屈曲・伸展','Flexion / Extension'],['abd','外転・内転','Abduction / Adduction'],['rot','内旋・外旋','Rotation']]:[['flex','屈曲・伸展','Flexion / Extension'],['rot','内旋・外旋','Rotation'],['stress','内反・外反','Varus / Valgus']];
 document.querySelectorAll('[data-motion]').forEach((b,i)=>{b.hidden=!kinds[i];if(!kinds[i])return;b.dataset.motion=kinds[i][0];b.querySelector('span').textContent=kinds[i][1];b.querySelector('small').textContent=kinds[i][2];b.classList.toggle('selected',b.dataset.motion===motion);});
 $('motionSection').querySelector('.smallhead').textContent=isUpperFocus(focus)?upperNames[focus]:spinalMotion?(spinalTissueIsolation?'T5–T7 / 分節運動':'脊柱運動 / Spinal motion'):focus==='ankle'?'足関節運動 / Ankle motion':focus==='hip'?'股関節運動 / Hip motion':'膝関節運動 / Knee motion';
 $('sidebar').dataset.joint=focus;
  const labels={body:'靭帯・軟骨 / Ligaments & cartilage',hip:'靭帯 / Ligaments',spinal:'靭帯・周辺組織 / Ligaments & surrounding tissues',knee:'靭帯・半月板 / Ligaments & menisci',ankle:'靭帯・腱 / Ligaments & tendons',scapularGirdle:'靭帯 / Ligaments',shoulder:'靭帯 / Ligaments',elbow:'靭帯 / Ligaments',wristHand:'靭帯 / Ligaments'};$('jointConnectiveLabel').textContent=labels[focus]||'靭帯 / Ligaments';
  const sidebar=$('sidebar'),musclePanel=$('muscleDetails').closest('.jointDisplay'),connectivePanel=$('ligamentDetails').closest('.jointDisplay');
  $('bodyDisplay').hidden=focus!=='body';$('focusBoneDisplay').hidden=focus==='body'||focus==='knee'||focus==='ankle';$('patellaDisplay').hidden=!(focus==='knee'||focus==='ankle');$('patellaVisibility').hidden=focus!=='knee';$('axisVisibility').hidden=!(focus==='knee'||focus==='ankle');$('retinaculumVisibility').hidden=focus!=='ankle';
  musclePanel.hidden=focus==='body'||boneReview&&focus==='knee';connectivePanel.hidden=focus==='body'||boneReview&&focus==='knee';$('ligamentList').hidden=false;connectivePanel.classList.remove('supplementalPanel');
  sidebar.insertBefore($('focusBoneDisplay'),musclePanel);sidebar.insertBefore($('patellaDisplay'),musclePanel);
  if(focus==='spinal'){musclePanel.insertBefore(connectivePanel,$('muscleDetails'));connectivePanel.classList.add('spinalInlineConnective');}
  else{musclePanel.after(connectivePanel);connectivePanel.classList.remove('spinalInlineConnective');}
  if(focus==='spinal'&&spinalTissueIsolation)musclePanel.hidden=true;
  if(focus==='ankle'){musclePanel.hidden=false;connectivePanel.hidden=false;}syncJointPresets();syncFocusBoneControl();syncAnatomyAxisControls();syncSpinalTissueControls();
 if(ligamentReview&&focus==='knee')$('ligamentList').closest('.jointDisplay').hidden=false;
 $('ligamentTendency').hidden=!moving||boneReview||focus!=='knee';$('axisLabel').title=focus==='ankle'?'選択した運動の回転軸 / Rotation axis for the selected motion (teaching reference).':'Femur: fixed shaft and horizontal condylar reference (dashed). Tibia: three axes sharing one origin (solid). Shaft estimates; FTA is not calibrated.';
 $('motionSection').hidden=!(moving&&focus!=='body');
  $('playMotion').hidden=!(moving&&focus!=='body');syncPlayMotionUI();
 $('sectionEyebrow').textContent=moving?'MODE 2':'MODE 1';
 $('sectionTitle').textContent=({body:'Whole Body',hip:'Hip',knee:'Knee',ankle:'Ankle/Foot',spinal:'Spinal',scapularGirdle:'Scapula',shoulder:'Shoulder',elbow:'Elbow',wristHand:'Wrist/Hand'})[focus];
  const stageBadge=$('stageBadge');const spinalSegmentNotice=moving&&focus==='spinal'&&spinalTissueIsolation;const kneeComparisonNotice=moving&&focus==='knee'&&!coupledMotion&&!patellaTrial;const patellaReviewNotice=moving&&focus==='knee'&&patellaTrial;stageBadge.hidden=!(spinalSegmentNotice||kneeComparisonNotice||patellaReviewNotice);stageBadge.textContent=spinalSegmentNotice?'T5–T7 · Intervertebral motion':kneeComparisonNotice?'Fixed axis · Comparison':patellaReviewNotice?'Patella arc test · Rejected':'';
}
function setMode(m){if(mode===m)return;const returningFromDemo=focus==='spinal'&&m==='anatomy'&&spinalTissueIsolation;if(isUpperFocus(focus))setPlaying(false);if(returningFromDemo){const previous=spinalTissueReturnState;spinalTissueIsolation=false;spinalTissueReturnState=null;spinalRegion=previous?.region||'trunk';breathEffort=previous?.breathEffort||'quiet';if(previous?.values)Object.assign(spinalValues,previous.values);motionValues=spinalValues;motion=previous?.motion||'flex';motionValue=motionValues[motion]||0;}mode=m;modeTransition=true;
 for(const el of document.querySelectorAll('[data-mode]'))el.classList.toggle('selected',el.dataset.mode===m);
 if(focus==='spinal'&&m==='anatomy'){selectedMuscleGroup.spinal=null;resetSpinalMuscleStates();updateVisibility();}
 updateModeUI();if(returningFromDemo)setMotion(motion);else updatePose();if(focus==='spinal'||isUpperFocus(focus))updateVisibility();
 // Deliberately preserve camera, focus, selection, tissue states and common UI.
}
const latAxisCheck=new THREE.Vector3();
function displayCamera(){
 if(!latOutlinesVisible||!latOutlines.has(latOutlineView))return camera;
 // Remove perspective ambiguity only while comparing a named silhouette.
 // The outline vertices and every muscle continue to be the actual 3D mesh.
 const d=latAxisCheck.copy(camera.position).sub(controls.target).length();
 latAxisCheck.divideScalar(Math.max(d,.001));
 const aligned=latOutlineView==='front'?latAxisCheck.z>.9999:latAxisCheck.x*sideSign>.9999;
 for(const [name,line] of latOutlines)line.visible=aligned&&name===latOutlineView;
 if(!aligned)return camera;
 const h=d*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/camera.zoom;
 latComparisonCamera.left=-h*camera.aspect;latComparisonCamera.right=h*camera.aspect;
 latComparisonCamera.bottom=-h;latComparisonCamera.top=h;
 latComparisonCamera.near=camera.near;latComparisonCamera.far=camera.far;
 latComparisonCamera.position.copy(camera.position);
 latComparisonCamera.quaternion.copy(camera.quaternion);
 latComparisonCamera.updateMatrixWorld(true);latComparisonCamera.updateProjectionMatrix();
 return latComparisonCamera;
}
function updateLatOutlines(){for(const [name,line] of latOutlines)line.visible=latOutlinesVisible&&latOutlineView===name;upperRenderDirty=true;}
function setView(v){if(!modelLoaded)return;latOutlineView=v;updateLatOutlines();const target=controls.target.clone(),d=Math.max(camera.position.distanceTo(target),.01);
 const dirs={front:[0,0,1],back:[0,0,-1],lateral:[sideSign,0,0],medial:[-sideSign,0,0],iso:[sideSign*.8,.4,1],'br-review':[-.788,0,-.616]};camera.position.copy(target).add(new THREE.Vector3(...dirs[v]).normalize().multiplyScalar(d));camera.up.set(0,1,0);controls.update();}
 function makeTissueButton(name,jp,kind){
  const b=document.createElement('button');b.type='button';b.dataset.tissue=name;
  const title=document.createElement('span');title.textContent=displayTissueName(name,jp,kind);const state=document.createElement('small');b.append(title,state);
  const color=muscleColors[name]||upperLimbMuscleColors.get(name)||upperLimbLigamentColors.get(name)||tendonColors[name]||tendonSheathColors[name]||aponeurosisColors[name]||fasciaColors[name]||hipLigamentColors[name]||ankleLigamentColors[name]||({tendon:0xd8cbb2,tendonSheath:0xb9c8cf,aponeurosis:0xd0c4ae,fascia:0xc7bda9})[kind];if(color)b.style.setProperty('--tissue-color','#'+color.toString(16).padStart(6,'0'));
  b.addEventListener('click',()=>cycleTissue(name));return b;
 }
 function uiMuscleList(groupSpinal=false){
  const muscleList=$('muscleList'),ligamentList=$('ligamentList'),master=$('spinalMuscleBulkMaster');master.replaceChildren();master.hidden=!groupSpinal;muscleList.replaceChildren();ligamentList.replaceChildren();$('spinalLigamentList').replaceChildren();$('spinalSurroundingList').replaceChildren();
  if(groupSpinal){
   renderSpinalMusclePanel(muscleList,tissues,{bilateral:true,makeButton:makeTissueButton,makeBulkButton:makeSpinalBulkButton,masterContainer:master});
   for(const group of ['ligament','surrounding'])for(const row of spinalDisplayRows(tissues,group,registered))$(group==='ligament'?'spinalLigamentList':'spinalSurroundingList').append(makeSpinalRowButton(row));
   return;
  }
  for(const [name,jp,kind] of tissues){if(ankleRetinaculumNames.has(name)||focus==='ankle'&&name==='Tendon of extensor digitorum longus.r')continue;(kind==='muscle'?muscleList:ligamentList).append(makeTissueButton(name,jp,kind));}
 }
function highlightSelected(name){upperRenderDirty=true;for(const [k,m] of originalMaterials){if(!m.emissive)continue;const picked=k===name&&visibleStates.get(k)!=='off';m.emissive.setHex(picked?0x2e7baa:0x000000);m.emissiveIntensity=picked?.12:0;}}
let selectionPoint=null;
function positionSelection(){const el=$('floatingSelection');if(el.hidden||!selectionPoint)return;
 const viewport=$('viewport').getBoundingClientRect(),gap=14,pad=8;
 let x=selectionPoint.x+gap,y=selectionPoint.y+gap;
 if(x+el.offsetWidth>viewport.width-pad)x=selectionPoint.x-el.offsetWidth-gap;
 if(y+el.offsetHeight>viewport.height-pad)y=selectionPoint.y-el.offsetHeight-gap;
 el.style.left=Math.max(pad,Math.min(x,viewport.width-el.offsetWidth-pad))+'px';
 el.style.top=Math.max(pad,Math.min(y,viewport.height-el.offsetHeight-pad))+'px';
}
function selectStructure(name,{point=null,showFloating=true}={}){upperRenderDirty=true;activeSelection=name;highlightSelected(name);
 if(point){const rect=$('viewport').getBoundingClientRect();selectionPoint={x:point.x-rect.left,y:point.y-rect.top};}
 $('hoverPopup').hidden=true;
 for(const id of ['selectedStructure','floatingSelection']){const el=$(id);el.replaceChildren();
  const title=document.createElement('div');title.className='selectedName';title.textContent=displayTissueName(name,japaneseName(name)||englishName(name),category.get(name));el.append(title);
  if(id==='floatingSelection'){const en=document.createElement('div');en.className='selectedEnglish';en.textContent=englishName(name);el.append(en);}
  if(name==='Patella.r'||focus==='body'||focus==='spinal'&&category.get(name)==='bone'||category.get(name)!=='bone'){const button=document.createElement('button');const kind=category.get(name),state=name==='Patella.r'?(focus==='body'?bodyStates.get(name)||'on':patellaState):isUpperFocus(focus)?kind==='bone'?(upperBoneStates.get(name)??(upperBoneDefaultState(name,focus))):(tissueStates.get(name)||'off'):focus==='body'?bodyStates.get(name)||'on':focus==='spinal'&&kind==='bone'?(isSpinalCartilage(name)?spinalDiscState:spinalBoneStates.get(name)||boneState):focus==='spinal'&&kind==='disc'?spinalDiscState:tissueStates.get(name)||'off';button.textContent=state==='fade'?'Fade':state.toUpperCase();button.title='Selected structure only';button.addEventListener('click',()=>name==='Patella.r'?cyclePatella():focus==='body'?cycleBodyStructure(name):focus==='spinal'&&category.get(name)==='bone'?cycleSpinalBone(name):cycleTissue(name));el.append(button);}
  else {const label=document.createElement('small');label.textContent='Skeleton · ON';el.append(label);}
 }
 $('floatingSelection').hidden=!showFloating;positionSelection();
}
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let mouseDown=null;
const pickTargets=[];
function hitAt(x,y){const r=renderer.domElement.getBoundingClientRect();pointer.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);
 // These are the only meshes the old hover/click filter could ever
 // return. Exclude hidden geometry before triangle intersections, not after.
 raycaster.setFromCamera(pointer,displayCamera());pickTargets.length=0;
 for(const mesh of meshInfo.keys())if(mesh.visible)pickTargets.push(mesh);
 const hits=raycaster.intersectObjects(pickTargets,false);
 return hits.length?meshInfo.get(hits[0].object):null;
}
renderer.domElement.addEventListener('pointerdown',e=>{mouseDown={x:e.clientX,y:e.clientY,t:performance.now()}});
renderer.domElement.addEventListener('pointerup',e=>{if(!mouseDown)return;const dist=Math.hypot(e.clientX-mouseDown.x,e.clientY-mouseDown.y);if(dist<9&&performance.now()-mouseDown.t<550){const name=hitAt(e.clientX,e.clientY);if(name)selectStructure(name,{point:{x:e.clientX,y:e.clientY}});else $('floatingSelection').hidden=true;}mouseDown=null});
renderer.domElement.addEventListener('pointermove',e=>{if(e.buttons){$('hoverPopup').hidden=true;if(mouseDown&&Math.hypot(e.clientX-mouseDown.x,e.clientY-mouseDown.y)>=9)$('floatingSelection').hidden=true;return}
 const name=hitAt(e.clientX,e.clientY),axis=focus==='ankle'?ankleRig.hoverAxis(raycaster):null,tip=$('hoverPopup');if(!axis&&(!name||(! $('floatingSelection').hidden&&name===activeSelection))){tip.hidden=true;return}
 tip.hidden=false;tip.replaceChildren();let strong=document.createElement('strong');strong.textContent=axis?axis[0]:displayTissueName(name,japaneseName(name)||englishName(name),category.get(name));let sub=document.createElement('small');sub.textContent=axis?axis[1]:name.replace(/\.[rl]$/,'');tip.append(strong,sub);if(!axis&&ankleLigamentFollower.cues?.[name]){const cue=ankleLigamentFollower.cues[name],note=document.createElement('span');note.style.cssText='display:block;font-size:11px;margin-top:4px';note.textContent=cue.engagement>.1?(cue.basis==='restraint'?'制動への関与（切離試験に基づく模式表示）':'緊張傾向（文献に基づく模式表示）'):cue.slack>.1?'相対的に低緊張（たるみは模式表示）':'強調なし（弛緩の判定ではありません）';tip.append(note);}else if(!axis&&focus==='ankle'&&mode==='kinesiology'&&ankleLigamentColors[name]){const note=document.createElement('span');note.style.cssText='display:block;font-size:11px;margin-top:4px';note.textContent='この運動の緊張判定は未設定';tip.append(note);}
 const b=$('viewport').getBoundingClientRect();tip.style.left=Math.min(e.clientX-b.left+12,b.width-220)+'px';tip.style.top=Math.max(10,e.clientY-b.top-48)+'px';
});
renderer.domElement.addEventListener('pointerleave',()=>{$('hoverPopup').hidden=true});
function size(){upperRenderDirty=true;const w=host.clientWidth,h=host.clientHeight;if(w<1||h<1)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);positionSelection()}
new ResizeObserver(size).observe(host);size();
uiMuscleList(focus==='spinal');renderedMuscleListFocus=focus;
for(const b of document.querySelectorAll('[data-bulk]'))b.addEventListener('click',()=>cycleBulk(b.dataset.bulk));
for(const b of document.querySelectorAll('[data-mode]'))b.addEventListener('click',()=>setMode(b.dataset.mode));
for(const b of document.querySelectorAll('[data-focus]'))b.addEventListener('click',()=>setFocus(b.dataset.focus));
for(const b of document.querySelectorAll('[data-focus-view]'))b.addEventListener('click',()=>setFocusView(b.dataset.focusView));
for(const b of document.querySelectorAll('[data-spinal-region]'))b.addEventListener('click',()=>{spinalTissueIsolation=false;spinalTissueReturnState=null;selectedMuscleGroup.spinal=null;resetSpinalMuscleStates();spinalRegion=b.dataset.spinalRegion;breathEffort='quiet';spinalValues.flex=spinalValues.rot=spinalValues.side=0;spinalValues.breath=spinalRegion==='thorax'?50:0;motionValues=spinalValues;const nextMotion=spinalRegion==='thorax'?'breath':'flex';savedMotion.spinal=nextMotion;updateModeUI();setMotion(nextMotion);updateVisibility();frameFocus('spinal',spinalRegion);});
for(const b of document.querySelectorAll('[data-view]'))b.addEventListener('click',()=>setView(b.dataset.view));
for(const b of document.querySelectorAll('[data-motion]'))b.addEventListener('click',()=>setMotion(b.dataset.motion));
for(const b of document.querySelectorAll('[data-breath-effort]'))b.addEventListener('click',()=>{breathEffort=b.dataset.breathEffort;spinalValues.breath=50;motionValues=spinalValues;updateModeUI();setMotion('breath',true);});
$('axisToggle').addEventListener('change',updatePose);
$('axisVisibility').addEventListener('click',()=>{$('axisToggle').checked=!$('axisToggle').checked;updatePose();});
 $('motionSlider').addEventListener('input',e=>{setPlaying(false);motionValue=+e.target.value;motionValues[motion]=motionValue;updatePose()});
$('playMotion').addEventListener('click',cyclePlaybackStage);
$('resetPose').addEventListener('click',()=>{motionValues[motion]=focus==='spinal'&&motion==='breath'?50:focus==='hip'||focus==='ankle'||focus==='spinal'||isUpperFocus(focus)?0:motion==='flex'?90:0;setMotion(motion)});
$('mobilePanel').addEventListener('click',()=>{$('sidebar').classList.toggle('collapsed');size()});
if(matchMedia('(max-width:740px)').matches)$('sidebar').classList.add('collapsed');
async function modelHash(name,data){
 if(!globalThis.crypto?.subtle)throw Error('Open this lesson over HTTPS or localhost to verify models.');
 const digest=await crypto.subtle.digest('SHA-256',data),hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 if(data.byteLength!==MODEL_ASSETS[name]?.bytes||hash!==MODEL_ASSETS[name]?.sha256)throw Error(name+'.glb does not match the reviewed model version.');
 return hash;
}
async function tagModelSource(name,root,data){root.userData.atlasSourceHash=await modelHash(name,data);}
async function loadOne(name){const errs=[];for(const base of BASES){try{
 const url=new URL(base+name+'.glb',location.href),controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);let response;
 try{response=await fetch(url,{signal:controller.signal});if(!response.ok)throw Error('HTTP '+response.status);var data=await response.arrayBuffer();}finally{clearTimeout(timer);}
 const hash=await modelHash(name,data);
 let decodeTimer;const gltf=await Promise.race([loader.parseAsync(data,new URL('.',url).href),new Promise((_,reject)=>{decodeTimer=setTimeout(()=>reject(Error('Model decoding timed out')),15000);})]).finally(()=>clearTimeout(decodeTimer));
 gltf.scene.userData.atlasSourceHash=hash;modelSources.set(name,gltf.scene);return name+': loaded';
 }catch(err){errs.push((new URL(base,location.href)).hostname+': '+String(err.message||err).slice(0,80))}}
 throw Error(`${name}.glb — ${errs.join(' / ')}`)}
async function afterLoad(){
 // Rebuild from pristine sources so manual retries cannot accumulate rotations or duplicate meshes.
 wristOpponens.dispose();staticOpponens.dispose();
 ankleMotionCache?.dispose();ankleMotionCache=null;ankleCacheLoad=null;ankleRetinaculumFollower.clear();ankleMuscleFollower.clear();ankleLigamentFollower.clear();ankleRig.clear();spinalTissueFocus.clear();muscleCourse.clear();hipFascia.clear();hipLigaments.clear();upperArticulation.clear();spinalArticulation.clear();spinalMuscleNames.clear();poseTarget=null;modelLoaded=false;kneeModelReady=false;tissueFollower.clear();ligamentFollower.clear();meniscusFollower.clear();
 for(const obj of registered.values())obj.removeFromParent();for(const root of liveRoots)root.removeFromParent();liveRoots.length=0;
 for(const m of originalMaterials.values())m.dispose();
 registered.clear();originalMaterials.clear();category.clear();meshInfo.clear();visibleStates.clear();skeletonBounds.clear();
 rig.hip.quaternion.identity();rig.knee.quaternion.identity();rig.patella.quaternion.identity();
 for(const [sys,source] of modelSources){const root=source.clone(true);root.traverse(o=>{if(o.isMesh)o.visible=false});scene.add(root);liveRoots.push(root);register(root,sys);}
 if(!registered.has('Femur.r')||!registered.has('Tibia.r'))throw Error('Femur.r / Tibia.r not found');
 flatten();isolateRectusAbdominis();const supplementBones=new Map();for(const [name,obj] of registered)if(/^(Tibia|Fibula|Talus|Calcaneus|Navicular bone|Cuboid bone|.*cuneiform bone|.*metatarsal bone)\.r$/.test(name))supplementBones.set(name,new BoneSurface(obj,getMeshes(name)));for(const e of createAnkleSupplements(supplementBones)){e.mesh.removeFromParent();scene.add(e.mesh);registered.set(e.name,e.mesh);category.set(e.name,'ligament');}assignMaterials();const allBones=[...registered.keys()].filter(n=>category.get(n)==='bone');fullBox=new THREE.Box3();for(const nm of allBones){const b=worldBox(nm);if(b)fullBox.union(b)}
 prepareRig();spinalArticulation.prepare({registered,worldBox,category,getMeshes});upperArticulation.prepare({registered,getMeshes,tissues:tissues.filter(([n])=>n!==wristRetinaculumName)});spinalMuscleNames.clear();for(const binding of spinalArticulation.muscleBindings)spinalMuscleNames.add(binding.name);spinalTissueFocus.prepare({registered,getMeshes,worldBox,articulation:spinalArticulation,meshInfo,materialFor:name=>originalMaterials.get(name)?.clone()||new THREE.MeshStandardMaterial({color:0xe3d0b2,roughness:.83,side:THREE.DoubleSide})});if(!ankleCalibration){const response=await fetch('config/ankle.json');if(!response.ok)throw Error('Ankle configuration unavailable');ankleCalibration=await response.json();}ankleRig.prepare({registered,parent:rig.knee,calibration:ankleCalibration});for(const [name] of ankleStaticMuscles)if(registered.has(name))ankleRig.mt.attach(registered.get(name));scene.updateMatrixWorld(true);captureJointSurfaces();ligamentFollower.prepare({getMeshes,sourceHash:modelSources.get('joints')?.userData.atlasSourceHash,bones:{femur:registered.get('Femur.r'),'Tibia.r':registered.get('Tibia.r'),'Fibula.r':registered.get('Fibula.r')}});tissueFollower.prepare({tissues,getMeshes,hipCenter:hipWorldPoint,kneeCenter:kneeWorldPoint,sharedGeometryMeshes:new Set(spinalArticulation.muscleBindings.filter(b=>/^Psoas major\./i.test(b.name)).map(b=>b.mesh))});muscleCourse.prepare({registered,category,getMeshes,names:attachmentNames,ligaments:new Set(Object.values(courseLigaments).flat())});hipFascia.prepare({registered,getMeshes});hipLigaments.prepare({registered,getMeshes});ankleLigamentFollower.prepare({getMeshes,registered});ankleMuscleFollower.prepare({getMeshes,registered,ligamentFollower:ankleLigamentFollower});ankleRetinaculumFollower.prepare({getMeshes,muscleFollower:ankleMuscleFollower});if(!ankleSolve){ankleMotionCache=new AnkleMotionCache(ankleLigamentFollower,ankleMuscleFollower,ankleRetinaculumFollower,{audit:new URLSearchParams(location.search).has('qa')});if(launchView.focus==='ankle')await ankleMotionCache.load();}staticOpponens.prepare(getMeshes(opponensName));wristOpponens.prepare(staticOpponens.parts,registered.get('Trapezium bone.r'));uiBodyLists();renderedMuscleListFocus=null;modelLoaded=true;
 for(const name of allBones){const root=registered.get(name);root.updateWorldMatrix(true,true);const box=new THREE.Box3();
  for(const mesh of getMeshes(name)){mesh.geometry.computeBoundingBox();const mb=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);box.union(mb);}
  const inv=root.matrixWorld.clone().invert();const corners=[];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])corners.push(new THREE.Vector3(x,y,z).applyMatrix4(inv));skeletonBounds.set(name,corners);
 }
 // Mount one intended view, rather than rendering a temporary body and then
 // re-running the focus/mode work for an old query parameter.
 if(launchView.focus==='shoulder'&&!axillaReview){
  await warmApprovedShoulder().catch(()=>{});
  const p=new URLSearchParams(location.search), requested=p.get('motion'), start=p.get('start');
  if(requested==='flex'||requested==='abd'){
   savedMotion.shoulder=requested;
   if(start!==null&&/^\d{1,3}$/.test(start))upperValues.shoulder[requested]=Math.min(150,Number(start));
  }
 }
 if(axillaReview){
  if(axillaMotionReview)await prepareLatMotion();else await preparePairedReference();
  muscleCourse.endpointReview=true;muscleCourse.axillaMotionReview=axillaMotionReview;
  const requestedStart=new URLSearchParams(location.search).get('start');
  upperValues.shoulder.abd=axillaMotionReview&&requestedStart!==null&&/^\d{1,3}$/.test(requestedStart)?Math.min(150,Number(requestedStart)):axillaMotionReview?90:150;
  upperValues.shoulder.flex=150;
 }
 if(launchView.mode==='kinesiology'&&launchView.focus==='elbow'){
  const p=new URLSearchParams(location.search),start=p.get('start');
  if(p.get('motion')==='forearm'){
   await prepareForearmRotation().catch(e=>console.warn('Could not load forearm deformation',e));
   savedMotion.elbow='forearm';
   if(start!==null&&/^\d{1,3}$/.test(start))upperValues.elbow.forearm=Math.min(145,Number(start));
  }
 }
 setMode(launchView.mode);setFocus(launchView.focus);
 if(!axillaReview&&['shoulder','elbow'].includes(launchView.focus)){
  const view=new URLSearchParams(location.search).get('view');
  if(view==='br-humeral'&&launchView.focus==='elbow'&&motion==='forearm'){
   frame(new THREE.Vector3(-.232,1.146,-.032),.064);setView('br-review');
   const stamp=document.createElement('div');
   stamp.textContent='腕橈骨筋・上腕骨側 v100';
   stamp.style.cssText='position:fixed;left:1rem;bottom:1rem;padding:.25rem .55rem;background:#182633;color:#fff;font:12px system-ui;border-radius:.25rem;pointer-events:none;z-index:25';
   document.body.append(stamp);
  }
  else if(view==='br-review'&&launchView.focus==='elbow'&&motion==='forearm')setView(view);
  else if(['front','back','lateral','medial','iso'].includes(view))setView(view);
 }
 if(axillaReview){
  setMotion('abd');
  const pair=new Set(['Latissimus dorsi muscle.r','Teres major muscle.r']);
  const disposition=new Map([...tissueStates]);
  for(const n of pair){disposition.set(n,'on');tissueStates.set(n,'on');}
  updateVisibility();frame(new THREE.Vector3(-.13,1.30,-.055),.38);setView('lateral');
  for(const b of document.querySelectorAll('[data-mode],[data-focus],[data-motion=rot]'))b.disabled=true;
  for(const n of ['motionSlider','playMotion','resetPose'])$(n).disabled=!axillaMotionReview||motion!=='abd';
  const section=$('motionSection'),info=document.createElement('div'),label=document.createElement('p'),toggle=document.createElement('button');
  info.style.cssText='margin:.45rem 0 .6rem;font-size:.8rem;color:#d9eaf5';
  label.style.cssText='margin:0 0 .45rem';label.textContent=axillaMotionReview?'外転0–150°：起始側は初期形状／上腕骨に近い停止側が追従':'外転150°：接触調整／屈曲150°：参照';
  toggle.type='button';toggle.textContent='広背筋・大円筋だけ表示';toggle.setAttribute('aria-pressed','false');
  let isolated=false,layerButton;
  const resetLayerLabel=()=>{
   if(!layerButton)return;
   layerButton.textContent=latLayerInspection?'通常表示に戻す':'下層筋を確認';
   layerButton.setAttribute('aria-pressed',String(latLayerInspection));
  };
  toggle.addEventListener('click',()=>{
   if(latLayerInspection){latLayerInspection=false;resetLayerLabel();}
   isolated=!isolated;
   for(const [n,st] of disposition)if(category.get(n)==='muscle')tissueStates.set(n,pair.has(n)?'on':isolated?'off':st);
   toggle.textContent=isolated?'他の筋を表示':'広背筋・大円筋だけ表示';
   toggle.setAttribute('aria-pressed',String(isolated));updateVisibility();
  });
  info.append(label,toggle);
  if(axillaMotionReview){
   for(const line of latOutlines.values()){line.removeFromParent();line.geometry.dispose();line.material.dispose();}
   latOutlines=makeLatOutlineGuides();
   for(const line of latOutlines.values())scene.add(line);
   const outline=document.createElement('button');
   outline.type='button';outline.style.marginLeft='.3rem';
   outline.textContent='150°の輪郭を重ねる';outline.setAttribute('aria-pressed','false');
   outline.addEventListener('click',()=>{
    latOutlinesVisible=!latOutlinesVisible;
    outline.setAttribute('aria-pressed',String(latOutlinesVisible));
    outline.textContent=latOutlinesVisible?'輪郭線を非表示':'150°の輪郭を重ねる';
    if(latOutlinesVisible)setView(latOutlines.has(latOutlineView)?latOutlineView:'lateral');
    else updateLatOutlines();
   });
   info.append(outline);
   layerButton=document.createElement('button');layerButton.type='button';
   layerButton.style.marginLeft='.3rem';
   layerButton.title='広背筋を半透明にして、脊柱起立筋・肩甲骨周囲の筋を表示';
   layerButton.addEventListener('click',()=>{
    if(isolated)toggle.click();
    latLayerInspection=!latLayerInspection;
    resetLayerLabel();updateVisibility();
   });
   resetLayerLabel();info.append(layerButton);
   const cut=document.createElement('a');cut.href='./review/lat-teres-superficial.html';cut.target='_blank';cut.rel='noopener';
   cut.textContent='広背筋と大円筋の層を比較';cut.style.cssText='display:inline-block;margin:.45rem 0 0 .3rem;color:#bde9ff';
   info.append(cut);
  }
  section.append(info);
 }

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
let lastTick=performance.now(),lastMusclePresentation=-Infinity,lastLigamentPresentation=-Infinity,lastSkeletonFade=-Infinity;
function tick(now=performance.now()){const frameStarted=performance.now();requestAnimationFrame(tick);const dt=Math.min((now-lastTick)/1000,.05);lastTick=now;
 const localLigamentDemo=focus==='spinal'&&spinalTissueIsolation&&modelLoaded;const advancing=playing&&(!modeTransition||localLigamentDemo)&&mode==='kinesiology'&&focus!=='body'&&modelLoaded;
  if(advancing){const slider=$('motionSlider'),baseSpeed=upperMotionControl()?.speed??(focus==='ankle'?24:focus==='hip'?72:focus==='spinal'?(spinalTissueIsolation?Math.max(.6,(+slider.max-+slider.min)/3):45):playbackSpeed[motion]),advance=focus==='shoulder'&&(motion==='flex'||motion==='abd')?advanceShoulderElevation:advancePlayback,next=advance(motionValue,playDirection,dt,+slider.min,+slider.max,baseSpeed*(playbackRate==='fast'?2:1));motionValue=next.value;playDirection=next.direction;motionValues[motion]=motionValue;slider.value=motionValue;if(activeUpper()){upperArticulation.apply(focus,motion,motionValue);syncAngleReadout();}else updatePose();}
 if(localLigamentDemo){controls.update();scene.updateMatrixWorld(true);renderer.render(scene,displayCamera());return;}
 if(poseTarget){const before=kneeObservation();const t=1-Math.exp(-dt*22);rig.hip.quaternion.slerp(poseTarget.hip,t);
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
 ankleRig.update(dt,focus==='ankle',$('axisToggle').checked);scene.updateMatrixWorld(true);if(hipAxisOn&&focus==='hip'&&now-hipAxisLastBuild>120)buildHipAxes();ligamentFollower.update();ankleLigamentFollower.cues=ankleTensionCues(ankleRig.kind,ankleRig.value,focus==='ankle'&&mode==='kinesiology',ankleRig.stAxis);if(ankleSolve&&!ankleBakeBusy)ankleLigamentFollower.update(dt);if(focus!=='ankle')ankleMuscleFollower.update(false);hipLigaments.update(mode==='kinesiology'&&focus==='hip');muscleCourseFrame();tissueFollower.update(rig.hip.quaternion,rig.knee.quaternion,now,{excludeNames:focus==='ankle'?ankleMuscleNames:focus==='spinal'?spinalMuscleNames:focus==='hip'&&mode==='kinesiology'?hipMuscleExclusions:null,kneeActive:renderedMeniscusActive,flexion:renderedAngles.flex,translation:rig.knee.position.clone().sub(kneeBasePosition),patellaRotation:rig.patella.quaternion,patellaTranslation:rig.patella.position.clone().sub(patellaBasePosition)});hipFascia.update(mode==='kinesiology'&&focus==='hip');const ankleStarted=performance.now();if(focus==='ankle'&&ankleMotionCache)ankleMotionCache.update(ankleRig.kind,ankleRig.value);if(focus==='ankle'&&ankleSolve&&!ankleBakeBusy){ankleMuscleFollower.forcedTendonNames=ankleRetinaculumFollower.requiredTendons();ankleMuscleFollower.update(true);}if(ankleSolve&&!ankleBakeBusy||focus!=='ankle')ankleRetinaculumFollower.update(focus==='ankle');if(focus!=='ankle'&&ankleMotionCache)ankleMotionCache.reset();ankleFrameMs=performance.now()-ankleStarted;if(now-lastMusclePresentation>=33){updateMusclePresentation(now);lastMusclePresentation=now;}const cameraChanged=controls.update();scene.updateMatrixWorld(true);if(now-lastLigamentPresentation>=50){updateLigamentPresentation(now);lastLigamentPresentation=now;}if(now-lastSkeletonFade>=100){fadeLeftSkeleton();lastSkeletonFade=now;}
 // Keep rendering every moving frame; simply skip redundant identical
 // paints on the stationary landing view and upper focuses.
 const stationaryPreview=focus==='body'||activeUpper();
 if(!stationaryPreview||!modelLoaded||advancing||modeTransition||cameraChanged||upperRenderDirty||now-upperLastDraw>320){
  renderer.render(scene,displayCamera());upperLastDraw=now;upperRenderDirty=false;
 }
 ankleTotalFrameMs=performance.now()-frameStarted;
}tick();boot();
// Read-only snapshots use ?qa; offline geometry generation uses ?ankle-solve.
if(new URLSearchParams(location.search).has('qa'))window.atlasMuscleCourseQA=()=>({region:muscleCourse.region,tissues:muscleCourse.snapshot(),hipFascia:hipFascia.audit(),hipLigaments:hipLigaments.audit()});
if(new URLSearchParams(location.search).has('qa'))window.atlasUpperQA=()=>upperArticulation.snapshot();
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
if(new URLSearchParams(location.search).has('qa'))window.atlasSpinalPsoasPathQA=()=>spinalArticulation.muscleBindings.filter(b=>/psoas major/i.test(b.name)).map(b=>{const counts=new Map(b.anchors.map((a,i)=>[a.level,{level:a.level,contactVertices:0,meanContactWeight:0}]));for(let i=0;i<b.pelvicContactIndices.length;i++){const j=b.pelvicContactIndices[i],entry=[...counts.values()][j];if(j>=0&&entry){entry.contactVertices++;entry.meanContactWeight+=b.pelvicContactWeights[i];}}for(const entry of counts.values())entry.meanContactWeight/=Math.max(entry.contactVertices,1);return {mesh:b.mesh.name,path:b.psoasPath?.map(p=>({level:b.anchors[p.index]?.level,y:p.point.y,point:p.point.toArray()})),contactCoverage:[...counts.values()]};});
if(new URLSearchParams(location.search).has('qa'))window.atlasSpinalPsoasSurfaceQA=()=>{scene.updateMatrixWorld(true);const rows=[];for(const b of spinalArticulation.muscleBindings.filter(x=>/psoas major/i.test(x.name))){const pos=b.geometry.getAttribute('position'),byLevel=new Map();for(let i=0;i<b.pelvicContactIndices.length;i++){const j=b.pelvicContactIndices[i],level=b.anchors[j]?.level;if(j<0||!level||b.pelvicContactWeights[i]<.999)continue;const entry=byLevel.get(level)||[];entry.push(i);byLevel.set(level,entry);}for(const [level,indices] of byLevel){const boneName=/^(?:T\d+|L\d+)$/.test(level)?`Vertebra ${level}`:level==='Femur'?`Femur.${b.name.endsWith('.r')?'r':'l'}`:null,bone=boneName&&registered.get(boneName);if(!bone)continue;const surface=[];bone.updateWorldMatrix(true,true);bone.traverse(o=>{if(!o.isMesh||!o.geometry?.getAttribute('position'))return;const a=o.geometry.getAttribute('position');for(let k=0;k<a.count;k++)surface.push(new THREE.Vector3().fromBufferAttribute(a,k).applyMatrix4(o.matrixWorld));});const gaps=[],targetGaps=[],residuals=[],p=new THREE.Vector3(),target=new THREE.Vector3();for(const i of indices){p.fromBufferAttribute(pos,i).applyMatrix4(b.mesh.matrixWorld);target.fromArray(b.pelvicContactTargets,i*3).applyMatrix4(b.anchors[b.pelvicContactIndices[i]].delta);let nearest=Infinity,nearestTarget=Infinity;for(const q of surface){nearest=Math.min(nearest,p.distanceTo(q));nearestTarget=Math.min(nearestTarget,target.distanceTo(q));}gaps.push(nearest);targetGaps.push(nearestTarget);residuals.push(p.distanceTo(target));}const stats=a=>{a.sort((x,y)=>x-y);return {median:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)],max:a.at(-1)}};rows.push({mesh:b.mesh.name,level,count:gaps.length,actualGap:stats(gaps),targetGap:stats(targetGaps),vertexToTarget:stats(residuals)});}}return rows;};
if(new URLSearchParams(location.search).has('qa'))window.atlasSpinalPsoasEndpointQA=()=>{scene.updateMatrixWorld(true);return spinalArticulation.muscleBindings.filter(b=>/psoas major/i.test(b.name)).map(b=>{const ep=b.psoasEndpoints;if(!ep?.stations)return {mesh:b.mesh.name,hasStations:false};const pos=b.geometry.getAttribute('position'),nearestVertex=target=>{let index=-1,distance=Infinity;const p=new THREE.Vector3();for(let i=0;i<b.restWorld.length/3;i++){p.fromArray(b.restWorld,i*3);const d=p.distanceToSquared(target);if(d<distance){distance=d;index=i;}}return index;};return {mesh:b.mesh.name,stations:ep.stations.map(s=>{const index=nearestVertex(s.rest),actual=new THREE.Vector3().fromBufferAttribute(pos,index).applyMatrix4(b.mesh.matrixWorld),target=s.boneRest.clone().applyMatrix4(b.anchors[s.index].delta),q=new THREE.Quaternion(),scale=new THREE.Vector3();b.anchors[s.index].delta.decompose(new THREE.Vector3(),q,scale);return {level:s.level,vertexGap:actual.distanceTo(target),rotationDegrees:THREE.MathUtils.radToDeg(2*Math.acos(Math.min(1,Math.abs(q.w)))),target:target.toArray()};})};});};
if(new URLSearchParams(location.search).has('qa'))window.atlasSpinalPsoasPinDistributionQA=()=>spinalArticulation.muscleBindings.filter(b=>/psoas major/i.test(b.name)).map(b=>{const counts=new Map((b.psoasEndpoints?.stations||[]).map((station,index)=>[index,{level:station.level,vertices:0}]));let rest=0;for(const station of b.psoasPinnedStations||[]){if(station<0)rest++;else if(counts.has(station))counts.get(station).vertices++;}return {mesh:b.mesh.name,total:b.restWorld.length/3,pinned:b.psoasPinnedStations?.length??0,rest,byStation:[...counts.values()]};});
if(new URLSearchParams(location.search).has('qa'))window.atlasSpinalPsoasRenderQA=()=>['Psoas major.l','Psoas major.r'].flatMap(n=>getMeshes(n)).map(mesh=>({name:mesh.name,uuid:mesh.uuid,type:mesh.type,visible:mesh.visible,spinalGeometryAttached:spinalArticulation.muscleBindings.some(b=>b.mesh===mesh&&b.geometry===mesh.geometry),geometryId:mesh.geometry.uuid,skinned:mesh.isSkinnedMesh,hasSkeleton:!!mesh.skeleton,morphPositionCount:mesh.geometry.morphAttributes.position?.length??0,morphInfluences:mesh.morphTargetInfluences?Array.from(mesh.morphTargetInfluences):null,frustumCulled:mesh.frustumCulled,material:Array.isArray(mesh.material)?mesh.material.map(m=>({color:m.color?.getHexString(),transparent:m.transparent,opacity:m.opacity,side:m.side})):({color:mesh.material?.color?.getHexString(),transparent:mesh.material?.transparent,opacity:mesh.material?.opacity,side:mesh.material?.side})}));
if(new URLSearchParams(location.search).has('qa'))window.atlasSpinalPsoasGeometryQA=()=>{scene.updateMatrixWorld(true);const levels=['T12','L1','L2','L3','L4','L5'],sample=root=>{const out=[];root.updateWorldMatrix(true,true);root.traverse(o=>{if(!o.isMesh||!o.geometry?.getAttribute('position'))return;const a=o.geometry.getAttribute('position'),step=Math.max(1,Math.floor(a.count/650));for(let i=0;i<a.count;i+=step)out.push(new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld));});return out;},closest=(a,b)=>{let gap=Infinity,ap=null,bp=null;for(const p of a)for(const q of b){const d=p.distanceToSquared(q);if(d<gap){gap=d;ap=p;bp=q;}}return {gap:Math.sqrt(gap),muscle:ap?.toArray(),bone:bp?.toArray()};};return getMeshes('Psoas major.r').map(mesh=>{const points=sample(mesh),box=new THREE.Box3().setFromPoints(points);return {mesh:mesh.name,vertices:mesh.geometry.getAttribute('position').count,bounds:{min:box.min.toArray(),max:box.max.toArray()},nearestByLevel:levels.map(level=>{const bone=registered.get(`Vertebra ${level}`);return {level,...(bone?closest(points,sample(bone)):{gap:null})};})};});};
if(new URLSearchParams(location.search).has('qa'))window.atlasSpinalPsoasSurfaceDistanceQA=()=>{scene.updateMatrixWorld(true);const output=[];for(const b of spinalArticulation.muscleBindings.filter(x=>/psoas major/i.test(x.name)&&x.psoasEndpoints?.stations?.length>1)){const pos=b.geometry.getAttribute('position'),stations=b.psoasEndpoints.stations,axis=b.psoasEndpoints.axis,origin=b.psoasEndpoints.originRest,lengthSq=b.psoasEndpoints.lengthSq,muscleByStation=stations.map((station,index)=>{const lower=index===0?0:(stations[index-1].t+station.t)*.5,upper=index===stations.length-1?1:(station.t+stations[index+1].t)*.5,bonePoints=[];station&&b.anchors[station.index].object.updateWorldMatrix(true,true);b.anchors[station.index].object.traverse(o=>{if(!o.isMesh||!o.geometry?.getAttribute('position'))return;const a=o.geometry.getAttribute('position'),step=Math.max(1,Math.floor(a.count/600));for(let k=0;k<a.count;k+=step)bonePoints.push(new THREE.Vector3().fromBufferAttribute(a,k).applyMatrix4(o.matrixWorld));});const gaps=[],rest=new THREE.Vector3(),current=new THREE.Vector3(),q=new THREE.Vector3();for(let i=0;i<pos.count;i++){rest.fromArray(b.restWorld,i*3);const t=THREE.MathUtils.clamp(q.subVectors(rest,origin).dot(axis)/lengthSq,0,1);if(t<lower||t>upper)continue;current.fromBufferAttribute(pos,i).applyMatrix4(b.mesh.matrixWorld);let best=Infinity;for(const surface of bonePoints)best=Math.min(best,current.distanceTo(surface));gaps.push(best);}gaps.sort((a,c)=>a-c);const at=p=>gaps.length?gaps[Math.min(gaps.length-1,Math.floor((gaps.length-1)*p))]:null;return {level:station.level,vertices:gaps.length,boneSamples:bonePoints.length,minGap:at(0),p05Gap:at(.05),p50Gap:at(.5)};});output.push({mesh:b.mesh.name,stations:muscleByStation});}return output;};
 if(new URLSearchParams(location.search).has('qa'))window.atlasSpinalAttachmentAuditQA=()=>{scene.updateMatrixWorld(true);const rows=[];for(const b of spinalArticulation.muscleBindings){const a=b.geometry.getAttribute('position'),p=new THREE.Vector3(),rest=new THREE.Vector3(),expected=new THREE.Vector3();for(let j=0;j<b.anchors.length;j++){const i=b.attachmentVertices?.[j]??-1;if(i<0)continue;rest.fromArray(b.restWorld,i*3);const restGap=rest.distanceTo(b.attachmentPoints[j]);if(restGap>.02)continue;const anchor=b.anchors[j];expected.copy(rest).applyMatrix4(anchor.delta);p.fromBufferAttribute(a,i).applyMatrix4(b.mesh.matrixWorld);rows.push({name:b.name,level:anchor.level,restGap,motionGap:p.distanceTo(expected)});}}return rows;};


function updateMusclePresentation(now){
 for(const [name,,kind] of tissues){const hipLig=!!hipLigamentColors[name];if(kind!=='muscle'&&!hipLig)continue;const mat=originalMaterials.get(name);if(!mat)continue;const state=visibleStates.get(name),base=new THREE.Color(upperLimbMuscleColors.get(name)||muscleColors[name]||hipLigamentColors[name]);let action=0,glow=0;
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

if(new URLSearchParams(location.search).has('qa'))window.atlasSpinalDemoQA=()=>({isolation:spinalTissueIsolation,slider:[+$('motionSlider').min,+$('motionSlider').max],pose:motionValue,angle:motion,spinalPivots:[...spinalArticulation.pivots].map(([joint,p])=>({joint,rotation:THREE.MathUtils.radToDeg(p.quaternion.angleTo(new THREE.Quaternion()))})),visibleBones:[...registered.keys()].filter(n=>category.get(n)==='bone'&&getMeshes(n).some(m=>m.visible)),camera:camera.position.toArray(),target:controls.target.toArray()});
