import {ankleLigaments} from '../config/ankle-ligaments.js';
import {ankleMuscles,ankleStaticMuscles} from '../config/ankle-muscles.js';
import {ankleRetinacula} from '../config/ankle-retinacula.js';
// Names checked against GLB extras.za_name, 2026-10-30.
const spinalLigaments=[
 ['Anterior longitudinal ligament','前縦靭帯'],
 ['Posterior longitudinal ligament','後縦靭帯'],
 ['Interspinous ligaments','棘間靭帯'],
 ['Intertransverse ligament','横突間靭帯'],
 ['Ligamenta flava','黄色靭帯'],
 ['Supraspinous ligament','棘上靭帯'],
 ['Nuchal ligament','項靭帯'],
 ['Costotransverse ligament.l','肋横突靭帯（左）'],
 ['Costotransverse ligament.r','肋横突靭帯（右）'],
 ['Intra-articular ligament of head of rib','肋骨頭関節内靭帯'],
 ['Intra-articular ligament of head of rib.r','肋骨頭関節内靭帯（右）'],
 ['Radiate ligament of head of rib.l','肋骨頭放射状靭帯（左）'],
 ['Radiate ligament of head of rib.r','肋骨頭放射状靭帯（右）']
];
const spinalDiscs=['C2-C3','C3-C4','C4-C5','C5-C6','C6-C7','C7-T1','T1-T2','T2-T3','T3-T4','T4-T5','T5-T6','T6-T7','T7-T8','T8-T9','T9-T10','T10-T11','T11-T12','T12-L1','L1-L2','L2-L3','L3-L4','L4-L5','L5-S1']
 .map(level=>[`Intervertebral disc ${level}`,`椎間板 ${level}`,'disc','spinal']);
const pairedSpinalMuscles=entries=>entries.flatMap(([name,jp])=>{
 if(!name.endsWith('.r'))return [[name,jp,'muscle','spinal']];
 const left=name==='Iliocostalis colli muscle.r'?'Iliocostalis colli muscle':name.replace(/\.r$/i,'.l');
 return [[left,`${jp}（左）`,'muscle','spinal'],[name,`${jp}（右）`,'muscle','spinal']];
});
const spinalErectors=[
 ['Iliocostalis lumborum muscle.r','腸肋筋（腰部）'],
 ['Iliocostalis thoracis muscle.r','腸肋筋（胸部）'],
['Iliocostalis colli muscle.r','腸肋筋（頸部）'],
 ['Longissimus thoracis muscle.r','最長筋（胸部）'],
 ['Longissimus colli muscle.r','最長筋（頸部）'],
 ['Longissimus capitis muscle.r','最長筋（頭部）'],
 ['Spinalis thoracis muscle.r','棘筋（胸部）'],
 ['Spinalis colli muscle.r','棘筋（頸部）'],
 ['Spinalis capitis muscle.r','棘筋（頭部）']
];
const spinalGirdleMuscles=[
 ['Latissimus dorsi muscle.r','広背筋'],
 ['Ascending part of trapezius muscle.r','僧帽筋・上行部'],
 ['Transverse part of trapezius muscle.r','僧帽筋・横行部'],
 ['Descending part of trapezius muscle.r','僧帽筋・下行部']
];
const spinalFascia=[
 ['Anterior layer of thoracolumbar fascia.r','胸腰筋膜・前葉','fascia','spinal'],
 ['Middle layer of thoracolumbar fascia.r','胸腰筋膜・中葉','fascia','spinal'],
 ['Posterior layer of thoracolumbar fascia.r','胸腰筋膜・後葉','fascia','spinal']
];
const pairedSpinalFascia=entries=>entries.flatMap(([name,jp,kind,focus])=>[[name.replace(/\.r$/i,'.l'),jp+'（左）',kind,focus],[name,jp+'（右）',kind,focus]]);
const bodyFascia=[
 ['Antebrachial fascia.r','前腕筋膜','fascia','body'],
 ['Brachial fascia.r','上腕筋膜','fascia','body'],
 ['Crural fascia.r','下腿筋膜','fascia','body'],
 ['Deltoid fascia.r','三角筋筋膜','fascia','body'],
 ['Dorsal fascia of hand.r','手背筋膜','fascia','body'],
 ['Fascia lata.r','大腿筋膜','fascia','body'],
 ['Masseteric fascia.r','咬筋筋膜','fascia','body'],
 ['Piriformis fascia.r','梨状筋筋膜','fascia','body'],
 ['Popliteal fascia.r','膝窩筋膜','fascia','body'],
 ['Superficial layer of temporal fascia.r','側頭筋膜・浅葉','fascia','body']
];
const bodyTendonSheaths=[
 ['Common flexor tendon sheath.r','総指屈筋腱鞘','tendonSheath','body'],
 ['Tendon sheath - abd. pollicis longus - ext. pollicis brevis.r','長母指外転筋・短母指伸筋腱鞘','tendonSheath','body'],
 ['Tendon sheath of extensor digitorum and extensor indicis.r','総指伸筋・示指伸筋腱鞘','tendonSheath','body'],
 ['Tendon sheath of extensors carpi radialis.r','橈側手根伸筋腱鞘','tendonSheath','body'],
 ['Synovial sheaths of digits of hand.r','手指腱鞘','tendonSheath','body'],
 ['Cruciform part of fibrous sheath of digit of hand.r','手指腱鞘・十字部','tendonSheath','body']
];
const bodyTendonsAndAponeuroses=[
 ['Intermediate tendon of digastric muscle.r','顎二腹筋中間腱','tendon','body'],
 ['Common tendinous ring.r','総腱輪','tendon','body'],
 ['Epicranial aponeurosis.r','帽状腱膜','aponeurosis','body'],
 ['Palmar aponeurosis.r','手掌腱膜','aponeurosis','body'],
 ['Plantar aponeurosis.r','足底腱膜','aponeurosis','body'],
 ['Tendinous arch of levator ani.r','肛門挙筋腱弓','aponeurosis','body']
];
const ankleTendonSheaths=[
 ['Tendon sheath of extensor digitorum longus.r','長趾伸筋腱鞘','tendonSheath','ankle'],
 ['Tendon sheath of tibialis anterior.r','前脛骨筋腱鞘','tendonSheath','ankle'],
 ['Common tendon sheath of fibularis muscles.r','腓骨筋共通腱鞘','tendonSheath','ankle'],
 ['Plantar tendon sheath of fibularis longus muscle.r','長腓骨筋足底腱鞘','tendonSheath','ankle'],
 ['Tendon sheath of flexor digitorum longus.r','長趾屈筋腱鞘','tendonSheath','ankle'],
 ['Tendon sheath of flexor hallucis longus.r','長母趾屈筋腱鞘','tendonSheath','ankle'],
 ['Tendon sheath of tibialis posterior muscle.r','後脛骨筋腱鞘','tendonSheath','ankle']
];
const spinalTrunkMuscles=[
 ['Semispinalis thoracis muscle.r','半棘筋（胸部）'],
 ['Semispinalis colli muscle.r','半棘筋（頸部）'],
 ['Multifidus thoracis muscle.r','多裂筋（胸部）'],
 ['Multifidus lumborum muscle.r','多裂筋（腰部）'],
 ['Multifidus colli muscle.r','多裂筋（頸部）'],
 ['Rotatores.r','回旋筋'],
 ['Interspinales thoracis muscles.r','棘間筋（胸部）'],
 ['Interspinales lumborum muscles.r','棘間筋（腰部）'],
 ['Interspinales colli muscles.r','棘間筋（頸部）'],
 ['Dorsal parts of lateral intertransversarii lumborum muscles.r','横突間筋（腰部背側部）'],
 ['Ventral parts of lateral intertransversarii lumborum muscles.r','横突間筋（腰部腹側部）'],
 ['Serratus posterior superior muscle.r','上後鋸筋'],
 ['Serratus posterior inferior muscle.r','下後鋸筋'],
 ['External intercostal muscles.r','外肋間筋'],
 ['Internal intercostal muscles.r','内肋間筋'],
 ['Innermost intercostal muscles.r','最内肋間筋'],
 ['Transversus thoracis muscle.r','胸横筋'],
 ['Serratus anterior muscle.r','前鋸筋'],
 ['Diaphragm','横隔膜'],
 ['Sternocleidomastoid muscle.r','胸鎖乳突筋'],
 ['Rectus abdominis muscle.r','腹直筋'],
 ['External abdominal oblique muscle.r','外腹斜筋'],
 ['Internal abdominal oblique muscle.r','内腹斜筋'],
 ['Transversus abdominis muscle.r','腹横筋'],
 ['Quadratus lumborum muscle.r','腰方形筋'],
];
const spinalAdditionalMuscles=[
 ['Scalenus anterior muscle.r','前斜角筋'],['Scalenus medius muscle.r','中斜角筋'],['Scalenus posterior muscle.r','後斜角筋'],
 ['Longus capitis muscle.r','頭長筋'],['Longus colli muscle.r','頸長筋'],
 ['Rectus anterior capitis muscle.r','前頭直筋'],['Rectus lateralis capitis muscle.r','外側頭直筋'],
 ['Rectus posterior major capitis muscle.r','大後頭直筋'],['Rectus posterior minor capitis muscle.r','小後頭直筋'],
 ['Obliquus superior capitis muscle.r','上頭斜筋'],['Obliquus inferior capitis muscle.r','下頭斜筋'],
 ['Splenius capitis muscle.r','頭板状筋'],['Splenius colli muscle.r','頸板状筋'],
 ['Rhomboid major muscle.r','大菱形筋'],['Rhomboid minor muscle.r','小菱形筋'],
 ['Pubococcygeus muscle.r','恥骨尾骨筋'],['Iliococcygeus muscle.r','腸骨尾骨筋'],['Coccygeus muscle.r','尾骨筋']
];
const spinalPelvicLigaments=[
 ['Anterior sacro-iliac ligament.l','前仙腸靭帯（左）'],['Anterior sacro-iliac ligament.r','前仙腸靭帯（右）'],
 ['Posterior sacro-iliac ligament.l','後仙腸靭帯（左）'],['Posterior sacro-iliac ligament.r','後仙腸靭帯（右）'],
 ['Interosseous sacro-iliac ligament.l','骨間仙腸靭帯（左）'],['Interosseous sacro-iliac ligament.r','骨間仙腸靭帯（右）'],
 ['Iliolumbar ligament.l','腸腰靭帯（左）'],['Iliolumbar ligament.r','腸腰靭帯（右）'],
 ['Sacrospinous ligament.l','仙棘靭帯（左）'],['Sacrospinous ligament.r','仙棘靭帯（右）'],
 ['Sacrotuberous ligament.l','仙結節靭帯（左）'],['Sacrotuberous ligament.r','仙結節靭帯（右）'],
 ['Superior pubic ligament','恥骨上靭帯'],['Inferior pubic ligament','恥骨下靭帯'],
 ['Inguinal ligament.l','鼠径靭帯（左）'],['Inguinal ligament.r','鼠径靭帯（右）']
].map(([name,jp])=>[name,jp,'ligament','spinal']);
export const tissues = [
 ...spinalLigaments.map(([name,jp])=>[name,jp,'ligament','spinal']),
 ...spinalDiscs,
 ...pairedSpinalMuscles(spinalErectors),
 ...pairedSpinalMuscles(spinalGirdleMuscles),
 ...pairedSpinalMuscles(spinalTrunkMuscles),
 ...pairedSpinalMuscles(spinalAdditionalMuscles),
 ["Levator scapulae.l","肩甲挙筋（左）","muscle","body"],["Levator scapulae.r","肩甲挙筋（右）","muscle","body"],
 ...spinalPelvicLigaments,
 ...pairedSpinalFascia(spinalFascia),
 ...ankleTendonSheaths,
 ...bodyTendonSheaths,
 ...bodyTendonsAndAponeuroses,
 ...bodyFascia,
 ...ankleLigaments.map(([name,jp])=>[name,jp,'ligament','ankle']),
 ...ankleRetinacula.map(([name,jp])=>[name,jp,'ligament','ankle']),
 ...ankleMuscles.filter(([name])=>!/gastrocnemius|Calcaneal tendon/.test(name)).map(([name,jp])=>[name,jp,/tendon/i.test(name)?'tendon':'muscle','ankle']),
 ...ankleStaticMuscles.map(([name,jp])=>[name,jp,'muscle','ankle']),
 ['Rectus femoris muscle.r','大腿直筋','muscle','hip knee'],
 ['Vastus medialis muscle.r','内側広筋','muscle','knee'],
 ['Vastus lateralis muscle.r','外側広筋','muscle','knee'],
 ['Vastus intermedius muscle.r','中間広筋','muscle','knee'],
 ['Long head of biceps femoris.r','大腿二頭筋長頭','muscle','hip knee'],
 ['Short head of biceps femoris.r','大腿二頭筋短頭','muscle','knee'],
 ['Semitendinosus muscle.r','半腱様筋','muscle','hip knee'],
 ['Semimembranosus muscle.r','半膜様筋','muscle','hip knee'],
 ['Sartorius muscle.r','縫工筋','muscle','hip knee'],
 ['Gracilis muscle.r','薄筋','muscle','hip knee'],
 ['Popliteus muscle.r','膝窩筋','muscle','knee'],
 ['Calcaneal tendon.r','アキレス腱','tendon','knee ankle'],
 ['Medial head of gastrocnemius.r','腓腹筋内側頭','muscle','knee ankle'],
 ['Lateral head of gastrocnemius.r','腓腹筋外側頭','muscle','knee ankle'],
 ['Gluteus maximus muscle.r','大殿筋','muscle','hip'],
 ['Gluteus medius muscle.r','中殿筋','muscle','hip'],
 ['Gluteus minimus muscle.r','小殿筋','muscle','hip'],
 ['Iliacus muscle.r','腸骨筋','muscle','hip'],
 ['Psoas major.r','大腰筋','muscle','hip spinal'],
 ['Piriformis muscle.r','梨状筋','muscle','hip'],
 ['Obturator internus.r','内閉鎖筋','muscle','hip'],
 ['Obturator externus.r','外閉鎖筋','muscle','hip'],
 ['Superior gemellus muscle.r','上双子筋','muscle','hip'],
 ['Inferior gemellus muscle.r','下双子筋','muscle','hip'],
 ['Quadratus femoris muscle.r','大腿方形筋','muscle','hip'],
 ['Adductor brevis.r','短内転筋','muscle','hip'],
 ['Adductor longus.r','長内転筋','muscle','hip'],
 ['Adductor magnus.r','大内転筋','muscle','hip'],
 ['Tensor fasciae latae.r','大腿筋膜張筋','muscle','hip knee'],
 ['(Adductor minimus).r','小内転筋','muscle','hip'],
 ['Iliotibial tract.r','腸脛靭帯','muscle','hip knee'],
 ['Pectineus muscle.r','恥骨筋','muscle','hip'],
 ['Anterior cruciate ligament.r','前十字靭帯','ligament','knee'],
 ['Posterior cruciate ligament.r','後十字靭帯','ligament','knee'],
 ['Superficial part of tibial collateral ligament.r','内側側副靭帯・浅層','ligament','knee'],
 ['Deep part of tibial collateral ligament.r','内側側副靭帯・深層','ligament','knee'],
 ['Fibular collateral ligament.r','外側側副靭帯','ligament','knee'],
 ['Medial meniscus.r','内側半月板','meniscus','knee'],
 ['Lateral meniscus.r','外側半月板','meniscus','knee'],
 ['Descending part of iliofemoral ligament.r','腸骨大腿靭帯・下行部','ligament','hip'],
 ['Transverse part of iliofemoral ligament.r','腸骨大腿靭帯・横行部','ligament','hip'],
 ['Ischiofemoral ligament.r','坐骨大腿靭帯','ligament','hip'],
 ['Pubofemoral ligament.r','恥骨大腿靭帯','ligament','hip']
];
export const tissueByName=new Map(tissues.map(t=>[t[0],t]));
export const nextVisibility=state=>({on:'fade',fade:'off',off:'on'})[state]||'on';
export const bulkGroup=(name,kind)=>/cartilage|intervertebral disc/i.test(name)||['ligament','disc','meniscus','tendon','tendonSheath','aponeurosis','fascia'].includes(kind)?'connective':kind==='bone'?'bone':'muscle';
export const relevant=(name,focus)=>focus==='body'||tissueByName.get(name)?.[3].split(' ').includes(focus)||false;
export function focusStates(focus){return new Map(tissues.map(([name])=>[name,relevant(name,focus)?'on':'off']));}
export function englishName(name){return name.replace(/\.[rl]$/,'');}
const boneJP={Incus:'砧骨',Malleus:'槌骨',Stapes:'鐙骨',Calcaneus:'踵骨','Cuboid bone':'立方骨','Intermediate cuneiform bone':'中間楔状骨','Lateral cuneiform bone':'外側楔状骨','Medial cuneiform bone':'内側楔状骨','Navicular bone':'舟状骨',Talus:'距骨',Femur:'大腿骨',Fibula:'腓骨',Patella:'膝蓋骨',Tibia:'脛骨','Hip bone':'寛骨','Capitate bone':'有頭骨','Hamate bone':'有鉤骨',Humerus:'上腕骨','Lunate bone':'月状骨','Pisiform bone':'豆状骨',Radius:'橈骨','Scaphoid bone':'舟状骨','Trapezium bone':'大菱形骨','Trapezoid bone':'小菱形骨','Triquetrum bone':'三角骨',Ulna:'尺骨',Clavicle:'鎖骨',Scapula:'肩甲骨','Ethmoid bone':'篩骨','Frontal bone':'前頭骨','Inferior nasal concha bone':'下鼻甲介','Lacrimal bone':'涙骨',Maxilla:'上顎骨','Nasal bone':'鼻骨','Occipital bone':'後頭骨','Palatine bone':'口蓋骨','Parietal bone':'頭頂骨','Sphenoid bone':'蝶形骨','Temporal bone':'側頭骨',Vomer:'鋤骨','Zygomatic bone':'頬骨','Hyoid bone':'舌骨',Mandible:'下顎骨','Arytenoid cartilage':'披裂軟骨','Corniculate cartilage':'小角軟骨','Cricoid cartilage':'輪状軟骨','Thyroid cartilage':'甲状軟骨','Lateral process of nasal septal cartilage':'鼻中隔軟骨外側突起','Major alar cartilage':'大鼻翼軟骨','Nasal septal cartilage':'鼻中隔軟骨','Body of sternum':'胸骨体','Manubrium of sternum':'胸骨柄','Xiphoid process':'剣状突起','Atlas (C1)':'環椎','Axis (C2)':'軸椎',Coccyx:'尾骨',Sacrum:'仙骨','Sesamoid bones of foot':'足の種子骨','Anterior cells of ethmoid bone':'前篩骨蜂巣','Middle cells of ethmoid bone':'中篩骨蜂巣','Posterior cells of ethmoid bone':'後篩骨蜂巣','Sinus of frontal bone':'前頭洞','Sinus of sphenoid bone':'蝶形骨洞'};
const ordinals=['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'];
export function japaneseName(name){
 const en=englishName(name);if(tissueByName.has(name))return tissueByName.get(name)[1];if(boneJP[en])return boneJP[en];
 let m=en.match(/^(First|Second|Third|Fourth|Fifth) meta(carpal|tarsal) bone$/);if(m)return `第${ordinals.indexOf(m[1].toLowerCase())+1}${m[2]==='carpal'?'中手':'中足'}骨`;
 m=en.match(/^(Distal|Middle|Proximal) phalanx of (\w+) finger of (hand|foot)$/);if(m)return `${m[3]==='hand'?'手':'足'}第${ordinals.indexOf(m[2])+1}指${{Distal:'末節',Middle:'中節',Proximal:'基節'}[m[1]]}骨`;
 m=en.match(/^(?:Costal cartilage of )?(\w+) rib$/i);if(m)return `第${ordinals.indexOf(m[1].toLowerCase())+1}${en.startsWith('Costal')?'肋軟骨':'肋骨'}`;
 m=en.match(/^Vertebra ([CTL])(\d+)$/);if(m)return `第${m[2]}${{C:'頸椎',T:'胸椎',L:'腰椎'}[m[1]]}`;
 m=en.match(/^(Lower|Upper) (?:(first|second) )?(canine|lateral incisor|medial incisor|molar tooth|premolar)$/);if(m)return `${m[1]==='Lower'?'下顎':'上顎'}${m[2]?`第${ordinals.indexOf(m[2])+1}`:''}${{'canine':'犬歯','lateral incisor':'側切歯','medial incisor':'中切歯','molar tooth':'大臼歯','premolar':'小臼歯'}[m[3]]}`;
 return '';
}
