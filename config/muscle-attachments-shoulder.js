// Right-side attachment registry for the pinned Z-Anatomy/BodyParts3D asset.
// Bone names are the actual GLB keys. Points are neutral atlas world metres;
// hints identify representative portions of broad footprints, not point origins.
// Inspect both the muscle and Tendon primitives under each GLB named node.
// Route fractions are visual controls based on belly/tendon extents, not strain.
// The short biceps head joins the common path rather than visibly extending a
// separate distal tendon to the radius in the source asset.
// References: pectoral insertion PMC7256899; teres/latissimus footprints
// PMC5382588; triceps tendon PMID 20056450; pectoral-bicipital route PMC7402753.
const scap='Scapula.r', clav='Clavicle.r', hum='Humerus.r';
const rad='Radius.r', uln='Ulna.r', sternum='Manubrium of sternum';
const body='Body of sternum', occiput='Occipital bone';
const t=(a,b)=>Array.from({length:b-a+1},(_,i)=>`Vertebra T${i+a}`);
const l=(a,b)=>Array.from({length:b-a+1},(_,i)=>`Vertebra L${i+a}`);
const ordinal=['First','Second','Third','Fourth','Fifth','Sixth','Seventh','Eighth','Ninth','Tenth','Eleventh','Twelfth'];
const ribs=(a,b)=>ordinal.slice(a-1,b).map(n=>`${n} rib.r`);
const cart=(a,b)=>ordinal.slice(a-1,b).map(n=>`Costal cartilage of ${n.toLowerCase()} rib.r`);
const arr=v=>Array.isArray(v)?v:[v];
const via=(bone,point)=>({bone,point});
const ends=(origin,insertion,o,i,tendon=[0,0],guides=[])=>({
 origin:arr(origin),insertion:arr(insertion),hint:{origin:o,insertion:i},
 tendon,...(guides.length?{via:guides}:{})
});
const radialTuberosity=[-.2354,1.0633,-.0183];
const medialOlecranon=[-.2124,1.1010,-.0549];
const lateralOlecranon=[-.2237,1.1035,-.0538];
const coracoid=[-.1408,1.3948,-.0044];

export const SHOULDER_MUSCLE_ATTACHMENTS={
 'Rhomboid major muscle.r':ends(t(2,5),scap,[-.002,1.361,-.100],[-.0692,1.3114,-.1071]),
 'Rhomboid minor muscle.r':ends(['Vertebra C7','Vertebra T1'],scap,[-.0015,1.4484,-.0716],[-.0616,1.3705,-.0990]),
 'Latissimus dorsi muscle.r':ends([...t(7,12),...l(1,5),'Sacrum','Hip bone.r',...ribs(9,12)],hum,[-.002,1.173,-.094],[-.1783,1.3208,-.0239],[0,.12],[via(hum,[-.1661,1.2895,-.0402])]),
 'Ascending part of trapezius muscle.r':ends(t(5,12),scap,[-.001,1.216,-.097],[-.1169,1.3890,-.0869]),
 'Transverse part of trapezius muscle.r':ends(['Vertebra C7',...t(1,4)],[scap,clav],[-.004,1.420,-.085],[-.1527,1.4080,-.0625]),
 'Descending part of trapezius muscle.r':ends([occiput,...[2,3,4,5,6,7].map(n=>n===2?'Axis (C2)':`Vertebra C${n}`)],clav,[-.007,1.548,-.072],[-.1024,1.4199,-.0225]),
 'Serratus anterior muscle.r':ends(ribs(1,9),scap,[-.1155,1.3391,-.0084],[-.0801,1.3107,-.0984]),
 'Subclavius muscle.r':ends([...ribs(1,1),...cart(1,1)],clav,[-.0337,1.3879,.0450],[-.0860,1.4069,.0055],[.15,.02]),
 'Levator scapulae.r':ends(['Atlas (C1)','Axis (C2)','Vertebra C3','Vertebra C4'],scap,[-.0265,1.4925,-.0225],[-.0752,1.4033,-.0830],[.04,.03]),
 'Acromial part of deltoid muscle.r':ends(scap,hum,[-.1690,1.4119,-.0372],[-.2099,1.2703,-.0249],[.04,.08]),
 'Clavicular part of deltoid muscle.r':ends(clav,hum,[-.1179,1.4162,-.0152],[-.2035,1.2882,-.0181],[.04,.07]),
 'Scapular spinal part of deltoid muscle.r':ends(scap,hum,[-.1200,1.3843,-.0885],[-.2113,1.2631,-.0344],[.05,.08]),
 'Supraspinatus muscle.r':ends(scap,hum,[-.1171,1.3905,-.0680],[-.1919,1.3960,-.0205],[0,.19],[via(scap,[-.151,1.404,-.045])]),
 'Infraspinatus muscle.r':ends(scap,hum,[-.0956,1.3526,-.0894],[-.1837,1.3865,-.0390],[0,.14],[via(scap,[-.151,1.384,-.069])]),
 'Subscapularis muscle.r':ends(scap,hum,[-.0994,1.3487,-.0718],[-.1662,1.3809,-.0032],[0,.10],[via(scap,[-.140,1.375,-.018])]),
 'Teres minor muscle.r':ends(scap,hum,[-.1182,1.3187,-.0789],[-.1939,1.3810,-.0301],[0,.13],[via(scap,[-.151,1.352,-.067])]),
 'Teres major muscle.r':ends(scap,hum,[-.1034,1.2653,-.0967],[-.1770,1.3340,-.0182],[0,.14],[via(scap,[-.149,1.303,-.051])]),
 'Clavicular head of pectoralis major muscle.r':ends(clav,hum,[-.0613,1.4013,.0324],[-.1949,1.3168,-.0155],[0,.12],[via(hum,[-.1801,1.3465,-.0057])]),
 'Sternocostal head of pectoralis major muscle.r':ends([sternum,body,...cart(2,6)],hum,[-.0156,1.2961,.0985],[-.1876,1.3329,-.0151],[0,.16],[via(hum,[-.1673,1.3248,.0063])]),
 // The abdominal part takes origin in external oblique fascia; the costal
 // cartilage frames stand in for the fixed thoracic origin of that fascia.
 '(Abdominal part of pectoralis major muscle).r':ends(cart(6,7),hum,[-.0635,1.1940,.1061],[-.1821,1.3403,-.0158],[.10,.24],[via(hum,[-.1476,1.3100,.0226])]),
 'Pectoralis minor muscle.r':ends(ribs(3,5),scap,[-.1055,1.3024,.0545],[-.1302,1.3955,-.0040],[0,.09]),
 'Long head of biceps brachii.r':ends(scap,rad,[-.1443,1.3952,-.0376],radialTuberosity,[.23,.17],[
  via(hum,[-.1800,1.3940,-.0088]),via(hum,[-.1829,1.3813,-.0107]),via(hum,[-.1836,1.3525,-.0132])
 ]),
 'Short head of biceps brachii.r':ends(scap,rad,coracoid,radialTuberosity,[.19,.24],[
  via(scap,[-.1562,1.3766,-.0029]),via(hum,[-.1686,1.3548,-.0124])
 ]),
 'Coracobrachialis muscle.r':ends(scap,hum,[-.1389,1.3893,-.0041],[-.1932,1.2441,-.0317],[.06,.15],[via(scap,[-.143,1.366,-.009])]),
 'Lateral head of triceps brachii.r':ends(hum,uln,[-.1867,1.3476,-.0365],lateralOlecranon,[.12,.13],[via(hum,[-.2207,1.1349,-.0610])]),
 'Long head of triceps brachii.r':ends(scap,uln,[-.1412,1.3490,-.0501],medialOlecranon,[.10,.12],[
  via(scap,[-.1567,1.3268,-.0537]),via(hum,[-.2076,1.1343,-.0619])
 ])
};

// Local order of overlying structures; no pair is imposed between distinct
// spatial regions. Matching meshes are only compared where their surfaces meet.
export const SHOULDER_LAYER_PAIRS=[
 ['Rhomboid minor muscle.r','Transverse part of trapezius muscle.r'],
 ['Rhomboid major muscle.r','Ascending part of trapezius muscle.r'],
 ['Levator scapulae.r','Descending part of trapezius muscle.r'],
 ['Supraspinatus muscle.r','Acromial part of deltoid muscle.r'],
 ['Infraspinatus muscle.r','Scapular spinal part of deltoid muscle.r'],
 ['Teres minor muscle.r','Scapular spinal part of deltoid muscle.r'],
 ['Pectoralis minor muscle.r','Sternocostal head of pectoralis major muscle.r'],
 ['Coracobrachialis muscle.r','Short head of biceps brachii.r']
];
