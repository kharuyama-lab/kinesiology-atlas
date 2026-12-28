import {hipMuscleGroups} from './hip-motion.js';
const knee={flex:{label:'屈曲',names:['Long head of biceps femoris.r','Short head of biceps femoris.r','Semitendinosus muscle.r','Semimembranosus muscle.r','Sartorius muscle.r','Gracilis muscle.r','Popliteus muscle.r','Medial head of gastrocnemius.r','Lateral head of gastrocnemius.r','Calcaneal tendon.r']},ext:{label:'伸展',names:['Rectus femoris muscle.r','Vastus medialis muscle.r','Vastus lateralis muscle.r','Vastus intermedius muscle.r']},ir:{label:'内旋',names:['Semitendinosus muscle.r','Semimembranosus muscle.r','Sartorius muscle.r','Gracilis muscle.r','Popliteus muscle.r']},er:{label:'外旋',names:['Long head of biceps femoris.r','Short head of biceps femoris.r']}};
const ankle={
 dorsiflex:{label:'背屈筋群',title:'背屈 / Dorsiflexion',names:['Tibialis anterior muscle.r','Extensor hallucis longus.r','Extensor digitorum longus.r','Fibularis tertius muscle.r']},
 plantarflex:{label:'底屈筋群',title:'底屈 / Plantarflexion',names:['Medial head of gastrocnemius.r','Lateral head of gastrocnemius.r','Soleus muscle.r','Plantaris muscle.r','Calcaneal tendon.r','Tibialis posterior muscle.r','Fibularis longus muscle.r','Fibularis brevis muscle.r','Flexor hallucis longus.r','Flexor digitorum longus.r']},
 pronation:{label:'回内筋群',title:'回内筋群（外転・外返し） / Pronation',names:['Fibularis longus muscle.r','Fibularis brevis muscle.r','Fibularis tertius muscle.r','Extensor digitorum longus.r']},
 supination:{label:'回外筋群',title:'回外筋群（内転・内返し） / Supination',names:['Tibialis anterior muscle.r','Tibialis posterior muscle.r','Flexor hallucis longus.r','Flexor digitorum longus.r','Extensor hallucis longus.r']}
};
const upperLimb={
 scapularGirdle:{
  elevation:{label:'挙上',title:'肩甲骨挙上 / Scapular elevation',names:['Descending part of trapezius muscle.r','Levator scapulae.r']},
  depression:{label:'下制',title:'肩甲骨下制 / Scapular depression',names:['Ascending part of trapezius muscle.r','Pectoralis minor muscle.r','Latissimus dorsi muscle.r']},
  protraction:{label:'外転',title:'肩甲骨外転 / Scapular protraction',names:['Serratus anterior muscle.r','Pectoralis minor muscle.r']},
  retraction:{label:'内転',title:'肩甲骨内転 / Scapular retraction',names:['Rhomboid major muscle.r','Rhomboid minor muscle.r','Transverse part of trapezius muscle.r']},
  upwardRotation:{label:'上方回旋',title:'肩甲骨上方回旋 / Scapular upward rotation',names:['Ascending part of trapezius muscle.r','Descending part of trapezius muscle.r','Serratus anterior muscle.r']},
  downwardRotation:{label:'下方回旋',title:'肩甲骨下方回旋 / Scapular downward rotation',names:['Rhomboid major muscle.r','Rhomboid minor muscle.r','Levator scapulae.r','Pectoralis minor muscle.r']}
 },
 shoulder:{
  flex:{label:'屈曲',title:'肩関節屈曲 / Shoulder flexion',names:['Clavicular part of deltoid muscle.r','Clavicular head of pectoralis major muscle.r','Coracobrachialis muscle.r','Long head of biceps brachii.r','Short head of biceps brachii.r']},
  ext:{label:'伸展',title:'肩関節伸展 / Shoulder extension',names:['Scapular spinal part of deltoid muscle.r','Latissimus dorsi muscle.r','Teres major muscle.r','Long head of triceps brachii.r']},
  abd:{label:'外転',title:'肩関節外転 / Shoulder abduction',names:['Acromial part of deltoid muscle.r','Supraspinatus muscle.r']},
  add:{label:'内転',title:'肩関節内転 / Shoulder adduction',names:['Clavicular head of pectoralis major muscle.r','Sternocostal head of pectoralis major muscle.r','Latissimus dorsi muscle.r','Teres major muscle.r']},
  er:{label:'外旋',title:'肩関節外旋 / Shoulder external rotation',names:['Infraspinatus muscle.r','Teres minor muscle.r']},
  ir:{label:'内旋',title:'肩関節内旋 / Shoulder internal rotation',names:['Subscapularis muscle.r','Clavicular head of pectoralis major muscle.r','Sternocostal head of pectoralis major muscle.r','Latissimus dorsi muscle.r','Teres major muscle.r']}
 },
 elbow:{
  flex:{label:'屈曲',title:'肘関節屈曲 / Elbow flexion',names:['Long head of biceps brachii.r','Short head of biceps brachii.r','Brachialis muscle.r','Brachioradialis muscle.r']},
  ext:{label:'伸展',title:'肘関節伸展 / Elbow extension',names:['Long head of triceps brachii.r','Lateral head of triceps brachii.r','Medial head of triceps brachii.r','Anconeus muscle.r']},
  pronation:{label:'回内',title:'前腕回内 / Forearm pronation',names:['Deep head of pronator teres.r','Superficial head of pronator teres.r','Pronator quadratus.r']},
  supination:{label:'回外',title:'前腕回外 / Forearm supination',names:['Supinator.r','Long head of biceps brachii.r','Short head of biceps brachii.r']}
 },
 wristHand:{
  wristFlex:{label:'手関節屈曲',title:'手関節屈曲 / Wrist flexion',names:['Flexor carpi radialis.r','Humeral head of flexor carpi ulnaris.r','Ulnar head of flexor carpi ulnaris.r','Palmaris longus muscle.r']},
  wristExt:{label:'手関節伸展',title:'手関節伸展 / Wrist extension',names:['Extensor carpi radialis longus.r','Extensor carpi radialis brevis.r','Humeral head of extensor carpi ulnaris.r','Ulnar head of extensor carpi ulnaris.r']},
  fingerFlex:{label:'手指屈曲',title:'手指屈曲 / Finger flexion',names:['Humero-ulnar head of flexor digitorum superficialis.r','Radial head of flexor digitorum superficialis.r','Flexor digitorum profundus.r','Flexor pollicis longus.r','Deep head of flexor pollicis brevis.r','Superficial head of flexor pollicis brevis.r','Flexor digiti minimi of hand.r']},
  fingerMcpExt:{label:'MP伸展',title:'MP関節伸展 / Metacarpophalangeal extension',names:['Extensor digitorum.r','Extensor indicis.r','Extensor digiti minimi.r','Extensor pollicis longus.r','Extensor pollicis brevis.r']},
  fingerIpExt:{label:'IP伸展',title:'虫様筋・骨間筋はMP屈曲を補助しつつIP関節を伸展 / Lumbricals and interossei extend the IP joints while assisting MP flexion',names:['Extensor digitorum.r','Extensor indicis.r','Extensor digiti minimi.r','Extensor pollicis longus.r','Lumbrical muscles of hand.r','Dorsal interossei muscles of hand.r','Palmar interossei muscles.r']},
  intrinsic:{label:'手内筋',title:'手内筋群 / Intrinsic hand muscles',names:['Abductor pollicis brevis.r','Abductor digiti minimi of hand.r','Opponens pollicis muscle.r','Oblique head of adductor pollicis.r','Transverse head of adductor pollicis.r','Opponens digiti minimi muscle of hand.r','Dorsal interossei muscles of hand.r','Palmar interossei muscles.r','Lumbrical muscles of hand.r']}
 }
};
const both=names=>names.flatMap(name=>name.endsWith('.r')?[name==='Iliocostalis colli muscle.r'?'Iliocostalis colli muscle':name.replace(/\.r$/,'.l'),name]:[name]);
const side=(names,suffix)=>names.map(name=>name==='Iliocostalis colli muscle.r'&&suffix==='l'?'Iliocostalis colli muscle':name.endsWith('.r')?name.replace(/\.r$/,'.'+suffix):name);
const makeGroup=(key,label,title,names)=>[key,{label,title,names}];
const cervicalFlexors=['Rectus anterior capitis muscle.r','Longus capitis muscle.r','Longus colli muscle.r','Scalenus anterior muscle.r','Scalenus medius muscle.r','Sternocleidomastoid muscle.r'];
const cervicalExtensors=['Iliocostalis colli muscle.r','Splenius capitis muscle.r','Splenius colli muscle.r','Longissimus capitis muscle.r','Longissimus colli muscle.r','Spinalis capitis muscle.r','Spinalis colli muscle.r','Semispinalis colli muscle.r','Multifidus colli muscle.r','Rectus posterior major capitis muscle.r','Rectus posterior minor capitis muscle.r','Obliquus superior capitis muscle.r','Obliquus inferior capitis muscle.r','Descending part of trapezius muscle.r','Levator scapulae.r'];
const trunkFlexors=['Rectus abdominis muscle.r','External abdominal oblique muscle.r','Internal abdominal oblique muscle.r','Psoas major.r'];
const trunkExtensors=['Iliocostalis lumborum muscle.r','Iliocostalis thoracis muscle.r','Longissimus thoracis muscle.r','Spinalis thoracis muscle.r','Semispinalis thoracis muscle.r','Multifidus thoracis muscle.r','Multifidus lumborum muscle.r','Rotatores.r','Interspinales thoracis muscles.r','Interspinales lumborum muscles.r'];
const coreNames=['Diaphragm','Transversus abdominis muscle.r','Multifidus thoracis muscle.r','Multifidus lumborum muscle.r','Multifidus colli muscle.r','Pubococcygeus muscle.r','Iliococcygeus muscle.r','Coccygeus muscle.r'];
const spinal={
 iliocostalis:{label:'腸肋筋',names:both(['Iliocostalis lumborum muscle.r','Iliocostalis thoracis muscle.r','Iliocostalis colli muscle.r'])},
 longissimus:{label:'最長筋',names:both(['Longissimus thoracis muscle.r','Longissimus colli muscle.r','Longissimus capitis muscle.r'])},
 spinalis:{label:'棘筋',names:both(['Spinalis thoracis muscle.r','Spinalis colli muscle.r','Spinalis capitis muscle.r'])},
 transversospinalis:{label:'横突棘筋群',names:both(['Semispinalis thoracis muscle.r','Semispinalis colli muscle.r','Multifidus thoracis muscle.r','Multifidus lumborum muscle.r','Multifidus colli muscle.r','Rotatores.r'])},
 segmental:{label:'短分節筋群',names:both(['Interspinales thoracis muscles.r','Interspinales lumborum muscles.r','Interspinales colli muscles.r','Dorsal parts of lateral intertransversarii lumborum muscles.r','Ventral parts of lateral intertransversarii lumborum muscles.r'])},
 abdominal:{label:'腹壁筋群',names:both(['Rectus abdominis muscle.r','External abdominal oblique muscle.r','Internal abdominal oblique muscle.r','Transversus abdominis muscle.r','Psoas major.r'])},
 thoracic:{label:'呼吸・胸郭筋群',names:both(['Diaphragm','External intercostal muscles.r','Internal intercostal muscles.r','Innermost intercostal muscles.r','Transversus thoracis muscle.r','Serratus anterior muscle.r','Serratus posterior superior muscle.r','Serratus posterior inferior muscle.r'])},
 cervical:{label:'頸部筋群',names:both(['Scalenus anterior muscle.r','Scalenus medius muscle.r','Scalenus posterior muscle.r','Rectus anterior capitis muscle.r','Rectus lateralis capitis muscle.r','Longus capitis muscle.r','Longus colli muscle.r','Splenius capitis muscle.r','Splenius colli muscle.r','Sternocleidomastoid muscle.r'])},
 suboccipital:{label:'後頭下筋群',names:both(['Rectus posterior major capitis muscle.r','Rectus posterior minor capitis muscle.r','Obliquus superior capitis muscle.r','Obliquus inferior capitis muscle.r'])},
 scapular:{label:'肩甲骨周囲筋群',names:both(['Rhomboid major muscle.r','Rhomboid minor muscle.r','Latissimus dorsi muscle.r','Ascending part of trapezius muscle.r','Transverse part of trapezius muscle.r','Descending part of trapezius muscle.r','Serratus anterior muscle.r'])},
 pelvicFloor:{label:'骨盤底筋群',names:both(['Pubococcygeus muscle.r','Iliococcygeus muscle.r','Coccygeus muscle.r'])}
};
export function spinalMotionMuscleGroups(region,motion,value,effort='quiet'){
 const result={};
 const add=([key,g])=>{
  const accessory={
   'spinal-action-neck-flex':['Scalenus anterior muscle.r','Scalenus medius muscle.r'],
   'spinal-action-neck-ext':['Descending part of trapezius muscle.r','Levator scapulae.r'],
   'spinal-action-forced-inspiration':['Scalenus anterior muscle.r','Scalenus medius muscle.r','Sternocleidomastoid muscle.r','Serratus anterior muscle.r','Serratus posterior superior muscle.r']
  };
  if(accessory[key])g.fadeNames=both(accessory[key]);
  if(key==='spinal-action-neck-ext')g.note='僧帽筋・肩甲挙筋は肩甲帯が固定されたときの条件付きの寄与です。';
  if(key==='spinal-action-forced-inspiration')g.note='補助吸気筋の寄与は呼吸負荷や肩甲帯固定の条件によって変化します。';
  result[key]=g;
 };
 if(region==='neck'){
  if(motion==='flex'){
   add(makeGroup('spinal-action-neck-flex','頸部屈筋群','頸部屈曲筋群 / Cervical flexors',both(cervicalFlexors)));
   add(makeGroup('spinal-action-neck-ext','頸部伸筋群','頸部伸展筋群 / Cervical extensors',both(cervicalExtensors)));
  }else if(motion==='side'){
   for(const s of ['l','r'])add(makeGroup('spinal-action-neck-side-'+s,s==='r'?'右頸部側屈筋群':'左頸部側屈筋群','同側側屈筋群 / Ipsilateral lateral flexors',side([...cervicalFlexors,'Rectus lateralis capitis muscle.r','Scalenus posterior muscle.r',...cervicalExtensors],s)));
  }else if(motion==='rot'){
   for(const s of ['l','r']){const op=s==='r'?'l':'r';add(makeGroup('spinal-action-neck-rot-'+s,s==='r'?'右回旋筋群':'左回旋筋群','同側の板状筋・後頭下筋、対側の胸鎖乳突筋など / Ipsilateral splenius and suboccipitals; contralateral SCM',[
    ...side(['Splenius capitis muscle.r','Splenius colli muscle.r','Longus capitis muscle.r','Rectus posterior major capitis muscle.r','Obliquus inferior capitis muscle.r','Levator scapulae.r'],s),
    ...side(['Sternocleidomastoid muscle.r','Scalenus anterior muscle.r','Longus colli muscle.r'],op)
   ]));}
  }
 }else if(region==='trunk'){
  if(motion==='flex'){
   add(makeGroup('spinal-action-trunk-flex','体幹屈筋群','腹壁と大腰筋など / Trunk flexors',both(trunkFlexors)));
   add(makeGroup('spinal-action-trunk-ext','体幹伸筋群','脊柱起立筋・横突棘筋など / Trunk extensors',both(trunkExtensors)));
  }else if(motion==='side'){
   for(const s of ['l','r'])add(makeGroup('spinal-action-trunk-side-'+s,s==='r'?'右体幹側屈筋群':'左体幹側屈筋群','同側の腰方形筋・腹斜筋・脊柱起立筋など / Ipsilateral trunk lateral flexors',side(['Quadratus lumborum muscle.r','External abdominal oblique muscle.r','Internal abdominal oblique muscle.r','Iliocostalis lumborum muscle.r','Iliocostalis thoracis muscle.r','Longissimus thoracis muscle.r','Dorsal parts of lateral intertransversarii lumborum muscles.r','Ventral parts of lateral intertransversarii lumborum muscles.r'],s)));
  }else if(motion==='rot'){
   for(const s of ['l','r']){const op=s==='r'?'l':'r';add(makeGroup('spinal-action-trunk-rot-'+s,s==='r'?'右回旋筋群':'左回旋筋群','対側の外腹斜筋、同側の内腹斜筋と深層回旋筋 / Contralateral external oblique, ipsilateral internal oblique and deep rotators',[
    ...side(['External abdominal oblique muscle.r'],op),...side(['Internal abdominal oblique muscle.r'],s),...both(['Multifidus thoracis muscle.r','Multifidus lumborum muscle.r','Rotatores.r','Semispinalis thoracis muscle.r'])
   ]));}
  }
 }else if(region==='thorax'&&motion==='breath'){
  add(makeGroup('spinal-action-quiet-inspiration','安静吸気筋群','横隔膜・外肋間筋 / Quiet inspiratory muscles',both(['Diaphragm','External intercostal muscles.r'])));
  add(makeGroup('spinal-action-quiet-expiration','安静呼気','安静呼気は主に受動的 / Quiet expiration is primarily passive',[]));
  add(makeGroup('spinal-action-forced-inspiration','努力吸気筋群','横隔膜・外肋間筋・斜角筋・胸鎖乳突筋など / Forced inspiratory muscles',both(['Diaphragm','External intercostal muscles.r','Scalenus anterior muscle.r','Scalenus medius muscle.r','Scalenus posterior muscle.r','Sternocleidomastoid muscle.r','Serratus posterior superior muscle.r','Serratus anterior muscle.r'])));
  add(makeGroup('spinal-action-forced-expiration','努力呼気筋群','内肋間筋・腹壁筋群 / Forced expiratory muscles',both(['Internal intercostal muscles.r','Rectus abdominis muscle.r','External abdominal oblique muscle.r','Internal abdominal oblique muscle.r','Transversus abdominis muscle.r'])));
 }
 if(region==='thorax')result.core=makeGroup('spinal-core','脊柱安定化筋群 / Core muscles','横隔膜・腹横筋・骨盤底筋群・多裂筋 / Diaphragm, transversus abdominis, pelvic floor and multifidus',both(coreNames))[1];
 return result;
}
export function spinalRegionMuscleGroups(region,effort='quiet'){
 if(region==='neck')return {
  ...spinalMotionMuscleGroups('neck','flex',0,effort),
  ...spinalMotionMuscleGroups('neck','side',0,effort),
  ...spinalMotionMuscleGroups('neck','rot',0,effort)
 };
 if(region==='trunk')return {
  ...spinalMotionMuscleGroups('trunk','flex',0,effort),
  ...spinalMotionMuscleGroups('trunk','side',0,effort),
  ...spinalMotionMuscleGroups('trunk','rot',0,effort)
 };
 return spinalMotionMuscleGroups('thorax','breath',50,effort);
}
export const muscleGroups={hip:hipMuscleGroups,knee,ankle,spinal,...upperLimb};

// Classroom display categories, not activation or force estimates.
// Support is a conditional direct action. Cooperation is a distinct
// scapular/stabilizing role shown at the same opacity, not a GH action.
function roles(group,{fade=[],cooperation=[],note=''}={}){
 group.fadeNames=[...new Set([...(group.fadeNames||[]),...fade,...cooperation])];
 group.cooperationNames=[...new Set(cooperation)];
 group.names=[...new Set([...group.names,...group.fadeNames])];
 if(note)group.note=note;
}
const apply=(region,def)=>{for(const [key,opts] of Object.entries(def))roles(region[key],opts);};
const elevationCooperation=['Serratus anterior muscle.r','Descending part of trapezius muscle.r','Ascending part of trapezius muscle.r','Transverse part of trapezius muscle.r'];
const biceps=['Long head of biceps brachii.r','Short head of biceps brachii.r'];
const cUlnar=['Humeral head of flexor carpi ulnaris.r','Ulnar head of flexor carpi ulnaris.r'];
const eUlnar=['Humeral head of extensor carpi ulnaris.r','Ulnar head of extensor carpi ulnaris.r'];
const digitalFlex=['Humero-ulnar head of flexor digitorum superficialis.r','Radial head of flexor digitorum superficialis.r','Flexor digitorum profundus.r','Flexor pollicis longus.r'];
const digitalExt=['Extensor digitorum.r','Extensor indicis.r','Extensor digiti minimi.r','Extensor pollicis longus.r','Extensor pollicis brevis.r'];
const intrinsicIp=['Lumbrical muscles of hand.r','Dorsal interossei muscles of hand.r','Palmar interossei muscles.r'];

apply(upperLimb.scapularGirdle,{
 elevation:{fade:['Rhomboid major muscle.r','Rhomboid minor muscle.r']},
 depression:{fade:['Latissimus dorsi muscle.r'],note:'広背筋は上肢が固定された条件などで肩甲帯の下制を補助します。'},
 protraction:{fade:['Pectoralis minor muscle.r']},
 retraction:{fade:['Ascending part of trapezius muscle.r','Descending part of trapezius muscle.r']},
 upwardRotation:{cooperation:['Transverse part of trapezius muscle.r']},
 downwardRotation:{}
});
apply(upperLimb.shoulder,{
 flex:{fade:['Coracobrachialis muscle.r',...biceps,'Acromial part of deltoid muscle.r','Supraspinatus muscle.r','Subscapularis muscle.r','Infraspinatus muscle.r','Sternocostal head of pectoralis major muscle.r'],cooperation:elevationCooperation,note:'腱板・大胸筋胸肋部の補助は線維と挙上角度によります。僧帽筋・前鋸筋は肩甲帯の協調筋です。'},
 ext:{fade:['Long head of triceps brachii.r','Teres minor muscle.r','Infraspinatus muscle.r','Sternocostal head of pectoralis major muscle.r'],note:'大胸筋胸肋部は挙上位から戻す方向、棘下筋は主に下部線維の寄与です。'},
 abd:{fade:['Clavicular part of deltoid muscle.r','Scapular spinal part of deltoid muscle.r','Infraspinatus muscle.r','Teres minor muscle.r','Subscapularis muscle.r','Clavicular head of pectoralis major muscle.r'],cooperation:elevationCooperation,note:'三角筋後部や腱板の補助の向き・大きさは角度と線維で変わります。僧帽筋・前鋸筋は肩甲帯の協調筋です。'},
 add:{fade:['Clavicular head of pectoralis major muscle.r','Coracobrachialis muscle.r','Long head of triceps brachii.r']},
 er:{fade:['Scapular spinal part of deltoid muscle.r','Supraspinatus muscle.r'],note:'棘上筋の回旋作用は線維・肢位によって変わります。'},
 ir:{fade:['Clavicular part of deltoid muscle.r']}
});
apply(upperLimb.elbow,{
 flex:{fade:['Superficial head of pronator teres.r','Extensor carpi radialis longus.r','Flexor carpi radialis.r','Supinator.r'],note:'円回内筋は上腕頭、回外筋は上腕骨起始部の条件依存の寄与です。'},
 ext:{fade:['Anconeus muscle.r']},
 pronation:{fade:['Brachioradialis muscle.r','Flexor carpi radialis.r',...cUlnar,...eUlnar],cooperation:['Anconeus muscle.r'],note:'腕橈骨筋は肢位により中間位へ戻す方向を補助。尺側手根屈筋・伸筋の寄与は終末域などに限定。肘筋は尺骨の制御。'},
 supination:{fade:['Brachioradialis muscle.r',...cUlnar,...eUlnar],note:'腕橈骨筋は肢位により中間位へ戻す方向を補助し、尺側手根屈筋・伸筋の寄与は終末域などに限られます。'}
});
Object.assign(upperLimb.wristHand,{
 wristRadial:{label:'橈屈',title:'手関節橈屈 / Radial deviation',names:['Flexor carpi radialis.r','Extensor carpi radialis longus.r','Extensor carpi radialis brevis.r']},
 wristUlnar:{label:'尺屈',title:'手関節尺屈 / Ulnar deviation',names:[...cUlnar,...eUlnar]}
});
apply(upperLimb.wristHand,{
 wristFlex:{fade:['Palmaris longus muscle.r',...digitalFlex]},
 wristExt:{fade:digitalExt},
 wristRadial:{fade:['Abductor pollicis longus.r','Extensor pollicis brevis.r']},
 wristUlnar:{},
 fingerFlex:{fade:intrinsicIp,cooperation:['Extensor carpi radialis longus.r','Extensor carpi radialis brevis.r',...eUlnar],note:'虫様筋・骨間筋が屈曲を補助するのはMP関節。手関節伸筋は握りの固定・安定化で、指の屈曲筋ではありません。'},
 fingerMcpExt:{},
 fingerIpExt:{note:'虫様筋・骨間筋はIP伸展に協調して作用し、MPでは屈曲方向です。'}
});
apply(knee,{
 flex:{fade:['Sartorius muscle.r','Gracilis muscle.r','Popliteus muscle.r','Medial head of gastrocnemius.r','Lateral head of gastrocnemius.r','Plantaris muscle.r','Calcaneal tendon.r'],note:'腓腹筋・足底筋は二関節筋で、踵骨腱は付随表示です。'},
 ir:{fade:['Sartorius muscle.r','Gracilis muscle.r','Popliteus muscle.r'],note:'下腿の回旋は屈曲位での作用を示します。'},
 er:{note:'下腿の回旋は屈曲位での作用を示します。'}
});
apply(ankle,{
 dorsiflex:{fade:['Fibularis tertius muscle.r','Extensor hallucis longus.r','Extensor digitorum longus.r']},
 plantarflex:{fade:['Plantaris muscle.r','Calcaneal tendon.r','Tibialis posterior muscle.r','Fibularis longus muscle.r','Fibularis brevis muscle.r','Flexor hallucis longus.r','Flexor digitorum longus.r'],note:'踵骨腱は筋の収縮部ではなく付随表示です。'},
 pronation:{fade:['Fibularis tertius muscle.r','Extensor digitorum longus.r'],note:'主に外返し成分を示します。回内は複合運動です。'},
 supination:{fade:['Flexor hallucis longus.r','Flexor digitorum longus.r','Extensor hallucis longus.r'],note:'主に内返し成分を示します。回外は複合運動です。'}
});
export const muscleActionLegend='ON＝主作用筋／Fade＝補助作用・協調（角度・肢位・負荷によって変化）。非表示は「作用しない」という意味ではありません。';
export function presetMuscleState(group,name){return !group?.names.includes(name)?'off':group.fadeNames?.includes(name)?'fade':'on';}


// Concise bilingual button labels, shared by every Focus. These labels do
// not change the muscles in a preset or its ON/Fade/OFF classification.
const actionEnglish=Object.freeze({
 flex:'Flexion',ext:'Extension',abd:'Abduction',add:'Adduction',ir:'Internal rotation',er:'External rotation',
 elevation:'Elevation',depression:'Depression',protraction:'Protraction',retraction:'Retraction',
 upwardRotation:'Upward rotation',downwardRotation:'Downward rotation',
 pronation:'Pronation',supination:'Supination',dorsiflex:'Dorsiflexion',plantarflex:'Plantarflexion',
 wristFlex:'Wrist flexion',wristExt:'Wrist extension',fingerFlex:'Finger flexion',
 fingerMcpExt:'MP extension',fingerIpExt:'IP extension',intrinsic:'Hand intrinsics',
 wristRadial:'Radial deviation',wristUlnar:'Ulnar deviation',
 'spinal-action-neck-flex':'Cervical flexors','spinal-action-neck-ext':'Cervical extensors',
 'spinal-action-neck-side-r':'Right lateral flexors','spinal-action-neck-side-l':'Left lateral flexors',
 'spinal-action-neck-rot-r':'Right rotators','spinal-action-neck-rot-l':'Left rotators',
 'spinal-action-trunk-flex':'Trunk flexors','spinal-action-trunk-ext':'Trunk extensors',
 'spinal-action-trunk-side-r':'Right lateral flexors','spinal-action-trunk-side-l':'Left lateral flexors',
 'spinal-action-trunk-rot-r':'Right rotators','spinal-action-trunk-rot-l':'Left rotators',
 'spinal-action-quiet-inspiration':'Quiet inspiration','spinal-action-quiet-expiration':'Quiet expiration',
 'spinal-action-forced-inspiration':'Forced inspiration','spinal-action-forced-expiration':'Forced expiration',
 core:'Core muscles',
 iliocostalis:'Iliocostalis',longissimus:'Longissimus',spinalis:'Spinalis',
 transversospinalis:'Transversospinales',segmental:'Segmental muscles',abdominal:'Abdominal muscles',
 thoracic:'Respiratory muscles',cervical:'Neck muscles',suboccipital:'Suboccipital muscles',
 scapular:'Scapular muscles',pelvicFloor:'Pelvic floor muscles'
});
export function muscleGroupButtonLabels(key,group){
 const [jp,existingEnglish]=group.label.split(' / ');
 const compactHipRotation=hipMuscleGroups[key]===group?({er:'Ext. rot.',ir:'Int. rot.'}[key]):undefined;
 return {jp,en:compactHipRotation||actionEnglish[key]||existingEnglish||''};
}
