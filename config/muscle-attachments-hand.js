// Right upper-limb reference frames for the existing Z-Anatomy atlas meshes.
// Sources: (1) Mirakhorlo et al., A musculoskeletal model of the hand and
// wrist, 2018, PMID 30257101; (2) Kooi et al., Anatomy of the Lumbrical
// Muscles, PMCID PMC11571722; (3) the pinned muscular/skeletal GLB vertices,
// decoded with their node transforms. Points are atlas rest world metres,
// not a claim of empirical attachment footprints. Where the mesh ends at a
// tendon junction or extensor expansion, its carrier is an approximation;
// do not create a missing tendon or stretch the mesh out to the named bone.
const H='Humerus.r', U='Ulna.r', R='Radius.r';
const carpal=name=>name+' bone.r';
const met=ordinal=>ordinal[0].toUpperCase()+ordinal.slice(1)+' metacarpal bone.r';
const ph=(level,ordinal)=>level+' phalanx of '+ordinal+' finger of hand.r';
const fingers=['second','third','fourth','fifth'];
const [MC1, MC2, MC3, MC4, MC5]=['first',...fingers].map(met);
const p1=ph('Proximal','first'), d1=ph('Distal','first'), p5=ph('Proximal','fifth');
const scaphoid=carpal('Scaphoid'), trapezium=carpal('Trapezium'), trapezoid=carpal('Trapezoid');
const capitate=carpal('Capitate'), pisiform=carpal('Pisiform'), hamate=carpal('Hamate');
const fp=level=>fingers.map(digit=>ph(level,digit));
const wrist=(point,bone=R)=>[{bone,point}];
const row=(origin,insertion,dist,via=[],extra={})=>({
 origin,insertion,tendon:[0,dist],...(via.length?{via}:{}),...extra
});
const branch=(branchBelowY,branchKind='distal-slips')=>({branch:true,branchBelowY,branchKind});
const hint=(origin,insertion)=>({hint:{origin,insertion}});

// The pinning masks for three long multi-digit muscles should be evaluated on
// the welded source-mesh graph below branchBelowY. Four actual connected
// distal components occur below each cutoff; ordered from radial to ulnar
// (negative to positive X) they correspond to index, middle, ring, little.
export const HAND_MUSCLE_ATTACHMENTS=Object.freeze({
 'Brachioradialis muscle.r':row([H],[R],.30,[],hint([-.2174,1.2064,-.0437],[-.2870,.8646,.0192])),
 'Supinator.r':row([H,U],[R],.06,[],hint([-.2481,1.1116,-.0422],[-.2610,.9923,-.0211])),
 'Deep head of pronator teres.r':row([U],[R],.15,[],hint([-.2159,1.0769,-.0247],[-.2632,.9885,-.0153])),
 'Superficial head of pronator teres.r':row([H],[R],.15,[],hint([-.1975,1.1199,-.0306],[-.2645,.9775,-.0158])),
 'Pronator quadratus.r':row([U],[R],.04,[],hint([-.2355,.9108,.0068],[-.2779,.8784,.0177])),

 // Flexor retinaculum/tunnel course is carried by the distal forearm; use
 // the actual dorsal/palmar and radial/ulnar separation of the mesh tendons.
 'Flexor carpi radialis.r':row([H],[MC2,MC3],.34,wrist([-.2680,.8549,.0344]),hint([-.1930,1.1119,-.0280],[-.2771,.8335,.0309])),
 'Humeral head of flexor carpi ulnaris.r':row([H],[pisiform,MC5],.38,[
  ...wrist([-.2397,.8746,.0183],U),{bone:pisiform,point:[-.2434,.8536,.0308]}
 ],hint([-.1859,1.1028,-.0361],[-.2412,.8349,.0255])),
 // The separate ulnar FCU mesh ends at the common FCU tendon, before the wrist.
 'Ulnar head of flexor carpi ulnaris.r':row([U],[U],.25,[],{
  ...hint([-.2054,1.0988,-.0492],[-.2351,.8855,.0125]),
  junction:'Humeral head of flexor carpi ulnaris.r'
 }),
 // The palmar aponeurosis is not a bony insertion; mid-metacarpals carry it.
 'Palmaris longus muscle.r':row([H],[MC2,MC3,MC4],.59,wrist([-.2594,.8542,.0357]),hint([-.1880,1.1084,-.0276],[-.2667,.7860,.0465])),
 'Humero-ulnar head of flexor digitorum superficialis.r':row([H,U],fp('Middle'),.50,
  wrist([-.2588,.8548,.0321]),branch(.815)),
 // The radial head mesh contributes to the common FDS tendon at the
 // proximal wrist; its continuation is already present in the other mesh.
 'Radial head of flexor digitorum superficialis.r':row([R],[R],.22,[],{
  ...hint([-.2352,1.0462,-.0180],[-.2564,.8658,.0296]),
  junction:'Humero-ulnar head of flexor digitorum superficialis.r'
 }),
 'Flexor digitorum profundus.r':row([U],fp('Distal'),.43,wrist([-.2583,.8549,.0282]),branch(.835)),
 'Flexor pollicis longus.r':row([R],[d1],.46,wrist([-.2715,.8548,.0284]),hint([-.2481,1.0187,-.0128],[-.3226,.7866,.0640])),

 // The unmodified atlas extensor slip geometry determines the distal
 // carrier. ED terminates around the middle-phalangeal extensor expansion;
 // EIP reaches the index DIP and the separate EDM mesh stops near the MCP.
 'Extensor carpi radialis longus.r':row([H],[MC2],.40,wrist([-.2830,.8551,.0107]),hint([-.2294,1.1588,-.0472],[-.2843,.8323,.0174])),
 'Extensor carpi radialis brevis.r':row([H],[MC3],.38,wrist([-.2787,.8560,.0088]),hint([-.2390,1.1339,-.0482],[-.2725,.8294,.0128])),
 'Humeral head of extensor carpi ulnaris.r':row([H],[MC5],.20,wrist([-.2412,.8754,-.0023],U),{
  ...hint([-.2325,1.1275,-.0525],[-.2423,.8463,.0147]),
  junction:'Ulnar head of extensor carpi ulnaris.r'
 }),
 'Ulnar head of extensor carpi ulnaris.r':row([U],[MC5],.43,wrist([-.2377,.8594,.0131],U),
  hint([-.2250,1.0314,-.0308],[-.2417,.8326,.0220])),
 'Extensor digitorum.r':row([H],fp('Middle'),.40,wrist([-.2632,.8547,.0047]),branch(.845)),
 'Extensor indicis.r':row([U],[ph('Distal','second')],.70,wrist([-.2660,.8545,.0071]),
  hint([-.2390,.9166,-.0056],[-.3155,.7177,.0692])),
 'Extensor digiti minimi.r':row([H],[p5],.33,wrist([-.2481,.8557,.0066],U),
  hint([-.2372,1.1047,-.0471],[-.2379,.7755,.0398])),
 'Abductor pollicis longus.r':row([R,U],[MC1],.34,wrist([-.2892,.8603,.0139]),
  {...hint([-.2389,1.0225,-.0294],[-.2970,.8423,.0277]),obstacles:[R,scaphoid,trapezium,MC1]}),
 'Extensor pollicis brevis.r':row([R],[p1],.53,wrist([-.2863,.8597,.0084]),
  {...hint([-.2446,.9444,-.0086],[-.3192,.8121,.0442]),obstacles:[R,scaphoid,trapezium,MC1]}),
 'Extensor pollicis longus.r':row([U],[d1],.47,[
  {bone:R,point:[-.2652,.8740,-.0009]},
  {bone:R,point:[-.2780,.8552,.0059]}
 ],{...hint([-.2338,.9875,-.0258],[-.3287,.7851,.0605]),obstacles:[R,scaphoid,trapezium,MC1,p1]}),

 // Intrinsics: group meshes retain existing distinct source components. For
 // completely separated structures, sort the entire parts rather than
 // classifying independently per vertex; their actual vertex shapes remain.
 'Abductor pollicis brevis.r':row([scaphoid,trapezium],[p1],.13,[],
  hint([-.2778,.8553,.0314],[-.3072,.8233,.0508])),
 'Deep head of flexor pollicis brevis.r':row([trapezoid,capitate],[p1],.11,[],
  hint([-.2794,.8523,.0332],[-.3051,.8280,.0455])),
 'Superficial head of flexor pollicis brevis.r':row([trapezium],[p1],.10,[],
  hint([-.2722,.8433,.0401],[-.3078,.8193,.0522])),
 'Opponens pollicis muscle.r':row([trapezium],[MC1],.06,[],
  hint([-.2752,.8403,.0287],[-.3080,.8190,.0501])),
 'Oblique head of adductor pollicis.r':row([capitate,MC2,MC3],[p1],.23,[],
  hint([-.2727,.8352,.0277],[-.3043,.8135,.0436])),
 'Transverse head of adductor pollicis.r':row([MC3],[p1],.03,[],
  hint([-.2756,.8051,.0325],[-.3084,.8085,.0443])),
 'Abductor digiti minimi of hand.r':row([pisiform],[p5],.08,[],
  hint([-.2421,.8412,.0344],[-.2319,.7818,.0451])),
 'Flexor digiti minimi of hand.r':row([hamate],[p5],.09,[],
  hint([-.2500,.8381,.0327],[-.2352,.7837,.0467])),
 'Opponens digiti minimi muscle of hand.r':row([hamate],[MC5],.01,[],
  hint([-.2506,.8366,.0325],[-.2376,.7960,.0387])),
 'Dorsal interossei muscles of hand.r':row([MC1,MC2,MC3,MC4,MC5],
  [ph('Proximal','second'),ph('Proximal','third'),ph('Proximal','third'),ph('Proximal','fourth')],
  .21,[],{
   ...branch(.86,'whole-components'),
   branchOrigins:[[MC1,MC2],[MC2,MC3],[MC3,MC4],[MC4,MC5]]
  }),
 // Pinned atlas includes only a fifth-finger palmar interosseous component.
 'Palmar interossei muscles.r':row([MC5],[p5],.03,[],
  hint([-.2464,.8133,.0295],[-.2445,.7812,.0439])),
 // Lumbrical biological origins are on FDP tendons, not the metacarpals;
 // those local bone frames are used only as neutral palm carriers.
 'Lumbrical muscles of hand.r':row([MC2,MC3,MC4,MC5],fp('Middle'),.49,[],{
  ...branch(.86,'whole-components'),
  branchOrigins:[[MC2],[MC3],[MC3,MC4],[MC4,MC5]],
  junction:'Flexor digitorum profundus.r'
 })
});
