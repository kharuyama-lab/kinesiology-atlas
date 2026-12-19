// Reviewed right Hip landmarks in neutral atlas-world metres, using the
// pinned Z-Anatomy mesh. The coordinates locate footprint neighbourhoods,
// not new vertices or patient-specific moment arms.
//
// References: Arnold et al. (2010), https://pmc.ncbi.nlm.nih.gov/articles/PMC2903973/
// (joint-crossing musculotendinous paths and physiological wrapping); Mikula
// et al. (2017), https://pmc.ncbi.nlm.nih.gov/articles/PMC5347434/ (ligamentum teres).
// Where the mesh has a separate Tendon primitive, prefer its boundary to
// the illustrative fractions below. Do not use a muscle-scale factor on
// a tendon or a ligament.
const P='Hip bone.r', F='Femur.r', S='Sacrum', T='Tibia.r', B='Fibula.r', K='Patella.r';
const L=['Vertebra T12','Vertebra L1','Vertebra L2','Vertebra L3','Vertebra L4','Vertebra L5'];
const point=(bone,x,y,z)=>({bone,point:[x,y,z]});
const path=(origin,insertion,o,i,route=[])=>({
 origin:Array.isArray(origin)?origin:[origin],insertion:Array.isArray(insertion)?insertion:[insertion],
 hint:{origin:o,insertion:i},...(route.length?{via:route}:{})
});
// First-order proximal and distal free-course proportions. Only assign
// them where an identifiable transition is present in the source.
const tendons=(def,prox,dist)=>({...def,tendon:[prox,dist]});
export const HIP_MUSCLE_ATTACHMENTS={
 'Gluteus maximus muscle.r':{
  ...path([P,S],F,[-.046,.928,-.076],[-.113,.740,-.020],[point(F,-.129,.850,-.048)]),
  // The landmark denotes the femoral portion. The superficial fibers
  // attach to the iliotibial tract rather than exclusively to femur.
  fasciaInsertion:{structure:'Iliotibial tract.r',carrier:F,point:[-.132,.820,-.044]}
 },
 'Gluteus medius muscle.r':tendons(path(P,F,[-.089,.956,-.031],[-.133,.846,-.031]),0,.20),
 'Gluteus minimus muscle.r':path(P,F,[-.102,.922,-.001],[-.135,.855,-.019]),
 'Iliacus muscle.r':tendons(path(P,F,[-.108,.965,.016],[-.094,.780,-.019],[
  point(P,-.081,.873,.030)
 ]),0,.23),
 'Psoas major.r':tendons(path(L,F,[-.025,1.112,-.009],[-.096,.785,-.027],[
  // Pelvic brim, anterior to the head; the femoral end turns to the lesser trochanter.
  point(P,-.058,.893,.028)
 ]),0,.27),
 'Piriformis muscle.r':path(S,F,[-.032,.911,-.060],[-.126,.858,-.022],[
  point(P,-.064,.879,-.067)
 ]),
 'Obturator internus.r':tendons(path(P,F,[-.034,.836,-.002],[-.114,.848,-.018],[
  // Inside pelvis -> lesser sciatic notch -> medial greater trochanter.
  point(P,-.056,.852,-.054)
 ]),0,.43),
 'Obturator externus.r':path(P,F,[-.032,.841,.025],[-.118,.833,-.024],[
  point(F,-.094,.827,-.030)
 ]),
 'Superior gemellus muscle.r':tendons(path(P,F,[-.049,.873,-.047],[-.123,.852,-.012]),0,.19),
 'Inferior gemellus muscle.r':tendons(path(P,F,[-.064,.832,-.059],[-.123,.851,-.013]),0,.19),
 'Quadratus femoris muscle.r':path(P,F,[-.063,.814,-.030],[-.119,.831,-.033]),
 'Adductor brevis.r':path(P,F,[-.030,.838,.037],[-.089,.670,-.003]),
 'Adductor longus.r':tendons(path(P,F,[-.020,.840,.052],[-.075,.582,-.003]),.20,0),
 'Adductor magnus.r':tendons(path(P,F,[-.029,.813,.008],[-.040,.468,-.025]),0,.09),
 '(Adductor minimus).r':path(P,F,[-.022,.828,.024],[-.096,.726,-.010]),
 'Pectineus muscle.r':tendons(path(P,F,[-.028,.842,.055],[-.095,.735,.002]),0,.08),
 'Rectus femoris muscle.r':tendons(path(P,T,[-.108,.913,.012],[-.081,.377,.002],[
  point(F,-.104,.785,.025),point(K,-.080,.451,.012)
 ]),.095,.13),
 'Long head of biceps femoris.r':tendons(path(P,B,[-.061,.818,-.055],[-.122,.397,-.048],[
  point(F,-.113,.469,-.044)
 ]),.095,.17),
 'Semitendinosus muscle.r':tendons(path(P,T,[-.049,.811,-.052],[-.061,.353,-.024],[
  point(F,-.041,.479,-.064)
 ]),.09,.28),
 'Semimembranosus muscle.r':tendons(path(P,T,[-.045,.801,-.036],[-.056,.388,-.025],[
  point(F,-.049,.470,-.061)
 ]),.105,.16),
 'Sartorius muscle.r':{
  ...tendons(path(P,T,[-.118,.945,.055],[-.066,.350,-.011]),.13,.19),
  obstacles:[F],
  // Local neutral shell neighbors, not a single global thigh layer stack.
  // The sartorius roofs the adductor canal over AL/AM (cadaver + micro-CT,
  // https://pmc.ncbi.nlm.nih.gov/articles/PMC10244601/). The source-specific
  // bands below include a glide margin around observed neutral witnesses.
  // The positive abduction excursion is resolved separately from the
  // passive flexion/rotation field. Centerline and tendon transitions refer
  // to the actual source material (lower-limb model: Arnold et al. above).
  femoralRibbon:{carrier:F,span:.208,arc:true,abduction:true,frontLift:.006,bridgeLift:.009,layers:[
   ['Rectus femoris muscle.r',.68,.929],['Adductor longus.r',.57,.80],
   ['Adductor magnus.r',.43,.71],['Pectineus muscle.r',.72,.87],
   ['Gracilis muscle.r',.385,.71]
  ]}
 },
 'Gracilis muscle.r':tendons(path(P,T,[-.016,.834,.040],[-.061,.345,-.018],[
  point(F,-.031,.454,-.034)
 ]),.12,.18),
 // Not a direct femoral insertion. Anchor the distal fascial interface
 // to the same thigh frame as the adjacent moving ITB in Hip mode.
 'Tensor fasciae latae.r':{
  ...tendons(path(P,F,[-.126,.956,.034],[-.142,.807,.025],[
   point(F,-.142,.870,.020)
  ]),.06,0),
  sharedInsertion:{point:[-.142,.807,.025]},
  fasciaInsertion:{structure:'Iliotibial tract.r',carrier:F,point:[-.142,.870,.020]}
 }
};
export const HIP_LIGAMENT_ATTACHMENTS={
 'Descending part of iliofemoral ligament.r':path(P,F,[-.095,.882,.016],[-.094,.812,-.006]),
 'Transverse part of iliofemoral ligament.r':path(P,F,[-.098,.885,.011],[-.116,.844,.005]),
 'Ischiofemoral ligament.r':path(P,F,[-.083,.856,-.034],[-.117,.854,-.009]),
 'Pubofemoral ligament.r':path(P,F,[-.061,.850,.012],[-.090,.809,-.015])
};
// Source assets available if the existing catalog is ever expanded. The
// transverse acetabular ligament bridges the acetabular notch and therefore
// belongs to one pelvic frame, not the moving femoral frame.
export const HIP_ADDITIONAL_LIGAMENTS=[
 ['Ligament of head of femur.r','大腿骨頭靭帯','ligament','hip'],
 ['Transverse acetabular ligament.r','寛骨臼横靭帯','ligament','hip']
];
export const HIP_ITB_FRAMES={
 name:'Iliotibial tract.r',origin:P,carrier:F,insertion:T,
 originHint:[-.126,.987,-.011],insertionHint:[-.097,.397,-.006],
 // Upper ITB can glide across the lateral hip, rather than having a
 // fictional hard insertion on the proximal femur; mid-thigh follows femur.
 pelvisFixedAbove:.966, thighCarrierBelow:.700
};

// Source footprint neighbourhood masks for broad (not single-ended) muscle
// origins/insertions. Surface proximity remains required after the mask test.
// The candidate ranges are deliberately narrower than the whole muscle.
export const HIP_MUSCLE_FOOTPRINTS={
 'Psoas major.r':p=>p.y>.977?'origin':p.y<.803?'insertion':null,
 'Iliacus muscle.r':p=>p.y>.907?'origin':p.y<.808?'insertion':null,
 'Gluteus medius muscle.r':p=>p.y>.912?'origin':p.y<.871?'insertion':null,
 'Gluteus minimus muscle.r':p=>p.y>.887?'origin':p.y<.865?'insertion':null,
 'Obturator internus.r':p=>p.x>-.058&&p.z>-.041?'origin':p.x<-.101?'insertion':null,
 'Adductor brevis.r':p=>p.y<.761&&p.z<.004?'insertion':null,
 'Adductor longus.r':p=>p.y<.730&&p.z<.002?'insertion':null,
 'Adductor magnus.r':p=>p.y<.725&&p.z<-.008?'insertion':null,
 'Rectus femoris muscle.r':p=>p.y>.881?'origin':null,
 'Gluteus maximus muscle.r':p=>p.y>.853&&p.z<-.056&&p.x>-.077?'origin':p.y<.791&&p.z>-.037?'insertion':null,
 'Piriformis muscle.r':p=>p.x>-.052&&p.y>.883?'origin':p.x<-.113?'insertion':null
};
for(const [name,footprint] of Object.entries(HIP_MUSCLE_FOOTPRINTS))HIP_MUSCLE_ATTACHMENTS[name].footprint=footprint;

// Local layer comparisons, deep structure first. Do not treat structures
// that cross anatomically as a global depth stack (e.g. obturator internus
// and its companion gemelli are not parallel stacked sheets).
export const HIP_LAYER_PAIRS=[
 ['Gluteus minimus muscle.r','Gluteus medius muscle.r'],
 ['Gluteus medius muscle.r','Gluteus maximus muscle.r'],
 ['Piriformis muscle.r','Gluteus maximus muscle.r'],
 ['Obturator internus.r','Gluteus maximus muscle.r'],
 ['Quadratus femoris muscle.r','Gluteus maximus muscle.r'],
 ['Adductor magnus.r','Adductor brevis.r'],
 ['Adductor brevis.r','Adductor longus.r'],
 ['Iliacus muscle.r','Rectus femoris muscle.r'],
 ['Rectus femoris muscle.r','Sartorius muscle.r'],
 ['Adductor longus.r','Sartorius muscle.r'],
 ['Adductor magnus.r','Sartorius muscle.r'],
 ['Gluteus minimus muscle.r','Tensor fasciae latae.r']
];
