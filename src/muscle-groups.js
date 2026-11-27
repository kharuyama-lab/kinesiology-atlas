import {hipMuscleGroups} from './hip-motion.js';
const knee={flex:{label:'屈曲',names:['Long head of biceps femoris.r','Short head of biceps femoris.r','Semitendinosus muscle.r','Semimembranosus muscle.r','Sartorius muscle.r','Gracilis muscle.r','Popliteus muscle.r','Medial head of gastrocnemius.r','Lateral head of gastrocnemius.r','Calcaneal tendon.r']},ext:{label:'伸展',names:['Rectus femoris muscle.r','Vastus medialis muscle.r','Vastus lateralis muscle.r','Vastus intermedius muscle.r']},ir:{label:'内旋',names:['Semitendinosus muscle.r','Semimembranosus muscle.r','Sartorius muscle.r','Gracilis muscle.r','Popliteus muscle.r']},er:{label:'外旋',names:['Long head of biceps femoris.r','Short head of biceps femoris.r']}};
const ankle={
 dorsiflex:{label:'背屈筋群',title:'背屈 / Dorsiflexion',names:['Tibialis anterior muscle.r','Extensor hallucis longus.r','Extensor digitorum longus.r','Tendon of extensor digitorum longus.r','Fibularis tertius muscle.r']},
 plantarflex:{label:'底屈筋群',title:'底屈 / Plantarflexion',names:['Medial head of gastrocnemius.r','Lateral head of gastrocnemius.r','Soleus muscle.r','Plantaris muscle.r','Calcaneal tendon.r','Tibialis posterior muscle.r','Fibularis longus muscle.r','Fibularis brevis muscle.r','Flexor hallucis longus.r','Flexor digitorum longus.r']},
 pronation:{label:'回内筋群',title:'回内筋群（外転・外返し） / Pronation',names:['Fibularis longus muscle.r','Fibularis brevis muscle.r','Fibularis tertius muscle.r','Extensor digitorum longus.r','Tendon of extensor digitorum longus.r']},
 supination:{label:'回外筋群',title:'回外筋群（内転・内返し） / Supination',names:['Tibialis anterior muscle.r','Tibialis posterior muscle.r','Flexor hallucis longus.r','Flexor digitorum longus.r','Extensor hallucis longus.r']}
};
const both=names=>names.flatMap(name=>name==='Psoas major.r'?[name]:name.endsWith('.r')?[name==='Iliocostalis colli muscle.r'?'Iliocostalis colli muscle':name.replace(/\.r$/,'.l'),name]:[name]);
const side=(names,suffix)=>names.map(name=>name==='Iliocostalis colli muscle.r'&&suffix==='l'?'Iliocostalis colli muscle':name.endsWith('.r')?name.replace(/\.r$/,'.'+suffix):name);
const makeGroup=(key,label,title,names)=>[key,{label,title,names}];
const cervicalFlexors=['Rectus anterior capitis muscle.r','Longus capitis muscle.r','Longus colli muscle.r','Scalenus anterior muscle.r','Scalenus medius muscle.r','Sternocleidomastoid muscle.r'];
const cervicalExtensors=['Iliocostalis colli muscle.r','Splenius capitis muscle.r','Splenius colli muscle.r','Longissimus capitis muscle.r','Longissimus colli muscle.r','Spinalis capitis muscle.r','Spinalis colli muscle.r','Semispinalis colli muscle.r','Multifidus colli muscle.r','Rectus posterior major capitis muscle.r','Rectus posterior minor capitis muscle.r','Obliquus superior capitis muscle.r','Obliquus inferior capitis muscle.r','Descending part of trapezius muscle.r'];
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
 const add=group=>{result[group[0]]=group[1];};
 if(region==='neck'){
  if(motion==='flex'){
   add(makeGroup('spinal-action-neck-flex','頸部屈筋群','頸部屈曲筋群 / Cervical flexors',both(cervicalFlexors)));
   add(makeGroup('spinal-action-neck-ext','頸部伸筋群','頸部伸展筋群 / Cervical extensors',both(cervicalExtensors)));
  }else if(motion==='side'){
   for(const s of ['l','r'])add(makeGroup('spinal-action-neck-side-'+s,s==='r'?'右頸部側屈筋群':'左頸部側屈筋群','同側側屈筋群 / Ipsilateral lateral flexors',side([...cervicalFlexors,'Rectus lateralis capitis muscle.r','Scalenus posterior muscle.r',...cervicalExtensors],s)));
  }else if(motion==='rot'){
   for(const s of ['l','r']){const op=s==='r'?'l':'r';add(makeGroup('spinal-action-neck-rot-'+s,s==='r'?'右回旋筋群':'左回旋筋群','同側の板状筋・後頭下筋、対側の胸鎖乳突筋など / Ipsilateral splenius and suboccipitals; contralateral SCM',[
    ...side(['Splenius capitis muscle.r','Splenius colli muscle.r','Longus capitis muscle.r','Rectus posterior major capitis muscle.r','Obliquus inferior capitis muscle.r'],s),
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
export const muscleGroups={hip:hipMuscleGroups,knee,ankle,spinal};
