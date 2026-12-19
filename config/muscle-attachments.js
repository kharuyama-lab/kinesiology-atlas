import {SHOULDER_MUSCLE_ATTACHMENTS,SHOULDER_LAYER_PAIRS} from './muscle-attachments-shoulder.js';
import {ELBOW_MUSCLE_ATTACHMENTS} from './muscle-attachments-elbow.js';
import {HAND_MUSCLE_ATTACHMENTS} from './muscle-attachments-hand.js';
import {HIP_MUSCLE_ATTACHMENTS,HIP_LAYER_PAIRS} from './muscle-attachments-hip.js';

const holdJunctions=base=>Object.fromEntries(Object.entries(base).map(([name,def])=>[name,def.sharedInsertion?def:{
 ...def,...(name==='Short head of biceps brachii.r'?{sharedInsertion:{muscle:'Long head of biceps brachii.r',point:[-.2151,1.1269,-.0145]}}:{})
}]));
const shoulder=holdJunctions(SHOULDER_MUSCLE_ATTACHMENTS);
const elbow={...HAND_MUSCLE_ATTACHMENTS,...ELBOW_MUSCLE_ATTACHMENTS};
for(const name of ['Extensor digitorum.r','Humero-ulnar head of flexor digitorum superficialis.r'])elbow[name]={...elbow[name],...HAND_MUSCLE_ATTACHMENTS[name]};
export const attachmentRegions={scapularGirdle:shoulder,shoulder,elbow,wristHand:HAND_MUSCLE_ATTACHMENTS,hip:HIP_MUSCLE_ATTACHMENTS};
export const attachmentNames=new Set(Object.values(attachmentRegions).flatMap(r=>Object.keys(r)));
const elbowLayers=[
 ['Brachialis muscle.r','Long head of biceps brachii.r'],
 ['Brachialis muscle.r','Short head of biceps brachii.r'],
 ['Supinator.r','Brachioradialis muscle.r'],
 ['Medial head of triceps brachii.r','Long head of triceps brachii.r'],
 ['Medial head of triceps brachii.r','Lateral head of triceps brachii.r']
];
const handLayers=[
 ['Flexor digitorum profundus.r','Humero-ulnar head of flexor digitorum superficialis.r'],
 ['Flexor digitorum profundus.r','Radial head of flexor digitorum superficialis.r'],
 ['Flexor pollicis longus.r','Flexor carpi radialis.r'],
 ['Opponens pollicis muscle.r','Abductor pollicis brevis.r']
];
export const registeredLayers={scapularGirdle:SHOULDER_LAYER_PAIRS,shoulder:SHOULDER_LAYER_PAIRS,elbow:elbowLayers,wristHand:handLayers,hip:HIP_LAYER_PAIRS};
