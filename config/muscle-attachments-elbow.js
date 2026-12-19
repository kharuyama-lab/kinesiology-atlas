// Right elbow / forearm anatomy for the pinned ATLASCEND Z-Anatomy model.
// Origin and insertion are anatomical attachment structures. Hints and via
// points are approximate neutral world-space metres derived from the decoded
// GLB surface, not coordinates transferred from a cadaver or a measured path.
// In particular, the GLB's separate "Tendon" primitive is better evidence for
// what is depicted than a tendon length or fraction taken from another model.
export const ELBOW_MUSCLE_REFERENCES=Object.freeze({
 elbowArchitecture:'https://pubmed.ncbi.nlm.nih.gov/7334026/',
 elbowMomentArms:'https://pubmed.ncbi.nlm.nih.gov/7775488/',
 upperLimbModel:'https://pubmed.ncbi.nlm.nih.gov/16078622/',
 bicepsDistal:'https://pubmed.ncbi.nlm.nih.gov/21698491/',
 bicepsDistalContinuity:'https://pubmed.ncbi.nlm.nih.gov/34973425/',
 tricepsDistal:'https://pubmed.ncbi.nlm.nih.gov/30675548/',
 tricepsHistology:'https://pubmed.ncbi.nlm.nih.gov/31993688/',
 elbowLandmarks:'https://pmc.ncbi.nlm.nih.gov/articles/PMC10585480/'
});
const H='Humerus.r',U='Ulna.r',R='Radius.r',S='Scapula.r',P='Pisiform bone.r';
const metacarpal=n=>n+' metacarpal bone.r';
const fingers=['second','third','fourth','fifth'];
const phalanges=level=>fingers.map(d=>level+' phalanx of '+d+' finger of hand.r');
const middleFingers=phalanges('Middle');
const distalFingers=phalanges('Distal');
const via=(bone,point)=>({bone,point});
const joint=(origin,insertion,options={})=>Object.freeze({origin,insertion,...options});
const hint=(origin,insertion)=>({origin,insertion});
const join=(muscle,point)=>({muscle,point});

export const ELBOW_MUSCLE_ATTACHMENTS=Object.freeze({
 // Long head: supraglenoid origin / groove / proximal, posterior-ulnar part
 // of the radial tuberosity. Keep the long proximal tendon in the groove and
 // the long distal tendon on the anterior side of the elbow (not through the
 // trochlea) as it approaches the radius.
 'Long head of biceps brachii.r':joint([S],[R],{
  hint:hint([-.1447,1.3952,-.0371],[-.2355,1.0645,-.0185]),
  via:[via(H,[-.1828,1.3817,-.0107]),via(H,[-.2208,1.1127,-.0164])]
 }),
 // Short head originates at coracoid; its distal footprint is the more
 // anteroinferior part of the tuberosity. This mesh stops at the common distal
 // pathway rather than modeling a separate tendon to bone.
 'Short head of biceps brachii.r':joint([S],[R],{
  hint:hint([-.1407,1.3945,-.0047],[-.2358,1.054,-.0166]),
  sharedInsertion:join('Long head of biceps brachii.r',[-.2151,1.1269,-.0145])
 }),
 // Ulna, not radius: coronoid process and ulnar tuberosity.
 'Brachialis muscle.r':joint([H],[U],{
  hint:hint([-.2076,1.2539,-.0294],[-.2219,1.0642,-.0297]),
  via:[via(H,[-.219,1.1116,-.0229])]
 }),
 // Long head is the only triceps head crossing the shoulder. Long and lateral
 // heads feed the superficial olecranon attachment; medial head inserts deep.
 'Long head of triceps brachii.r':joint([S],[U],{
  hint:hint([-.1419,1.3501,-.0488],[-.2137,1.1018,-.0549]),
  via:[via(H,[-.2097,1.1435,-.0646])]
 }),
 'Lateral head of triceps brachii.r':joint([H],[U],{
  hint:hint([-.1926,1.3207,-.0381],[-.2236,1.1036,-.0539]),
  via:[via(H,[-.2169,1.1448,-.0629])]
 }),
 'Medial head of triceps brachii.r':joint([H],[U],{
  hint:hint([-.1894,1.2855,-.038],[-.2047,1.0948,-.0483]),
  via:[via(H,[-.219,1.1297,-.0527])]
 }),
 'Anconeus muscle.r':joint([H],[U],{
  hint:hint([-.2311,1.1138,-.0523],[-.221,1.067,-.052])
 }),
 // Lateral supracondylar ridge to distal lateral radius just proximal to styloid.
 'Brachioradialis muscle.r':joint([H],[R],{
  hint:hint([-.2175,1.1999,-.0437],[-.2864,.8668,.0182]),
  via:[via(H,[-.250,1.110,-.025])]
 }),
 'Deep head of pronator teres.r':joint([U],[R],{
  hint:hint([-.2122,1.0782,-.0261],[-.2624,.9894,-.0148])
 }),
 'Superficial head of pronator teres.r':joint([H],[R],{
  hint:hint([-.203,1.1017,-.0218],[-.2619,.9931,-.0163])
 }),
 'Pronator quadratus.r':joint([U],[R],{
  hint:hint([-.2381,.9101,.0063],[-.2696,.8849,.0158])
 }),
 // Capsuloligamentous attachments are not separate moving bones; the bony
 // origins represent the lateral epicondyle and the ulnar supinator crest.
 'Supinator.r':joint([H,U],[R]),
 // Forearm flexors and extensors are included because they are already in
 // the elbow focus. These insertions move with the hand in forearm rotation.
 'Flexor carpi radialis.r':joint([H],[metacarpal('Second')],{
  hint:{insertion:[-.2771,.8332,.0306]}
 }),
 'Humeral head of flexor carpi ulnaris.r':joint([H],[P],{
  hint:{insertion:[-.2436,.8474,.0334]}
 }),
 'Ulnar head of flexor carpi ulnaris.r':joint([U],[P],{
  sharedInsertion:join('Humeral head of flexor carpi ulnaris.r',[-.235,.886,.0134])
 }),
 // Flexor retinaculum is a further soft-tissue attachment. Stabilize the
 // untracked palmar aponeurosis endpoint using a hand carrier, not an
 // anatomical insertion into the metacarpal.
 'Palmaris longus muscle.r':joint([H],['Palmar aponeurosis.r'],{
  hint:{insertion:[-.250,.783,.048]},insertionCarriers:[metacarpal('Third')]
 }),
 'Extensor carpi radialis longus.r':joint([H],[metacarpal('Second')],{
  hint:{insertion:[-.2844,.8316,.0179]}
 }),
 'Extensor carpi radialis brevis.r':joint([H],[metacarpal('Third')],{
  hint:{insertion:[-.2724,.830,.0129]}
 }),
 'Humeral head of extensor carpi ulnaris.r':joint([H],[metacarpal('Fifth')],{
  sharedInsertion:join('Ulnar head of extensor carpi ulnaris.r',[-.2413,.8467,.0157])
 }),
 'Ulnar head of extensor carpi ulnaris.r':joint([U],[metacarpal('Fifth')],{
  hint:{insertion:[-.242,.8316,.0221]}
 }),
 'Humero-ulnar head of flexor digitorum superficialis.r':joint([H,U],middleFingers),
 'Radial head of flexor digitorum superficialis.r':joint([R],middleFingers,{
  sharedInsertion:join('Humero-ulnar head of flexor digitorum superficialis.r',[-.2551,.8681,.0288])
 }),
 // Through the extensor expansion: central slips end on middle phalanges,
 // lateral bands reunite at the distal phalanges. Preserve the separate digits.
 'Extensor digitorum.r':joint([H],[...middleFingers,...distalFingers])
});
