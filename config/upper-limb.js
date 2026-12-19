// Excursions from the atlas asset's resting pose, not normative ROM or a
// patient-specific model. Positive directions are shared by labels and rig.
const motion=(id,jp,en,min,max,negative,positive,speed=44)=>({id,jp,en,min,max,negative,positive,speed});
export const upperMotions={
 scapularGirdle:[
  motion('scapTilt','挙上・下制','Elevation / Depression',-8,18,'下制','挙上',15),
  motion('scapGlide','外転・内転','Protraction / Retraction',-15,22,'内転','外転',20),
  motion('scapRotate','上方・下方回旋','Upward / Downward rotation',-10,48,'下方回旋','上方回旋',25)],
 shoulder:[
  motion('flex','屈曲・伸展','Flexion / Extension',-35,150,'伸展','屈曲',56),
  motion('abd','外転・内転','Abduction / Adduction',0,150,'下垂位','外転',56),
  motion('rot','内旋・外旋','Internal / External rotation',-45,65,'内旋','外旋',44)],
 elbow:[
  motion('flex','屈曲・伸展','Flexion / Extension',0,120,'基準位','屈曲',54),
  motion('forearm','回内・回外','Pronation / Supination',0,145,'回外位','回内',50)],
 wristHand:[
  motion('flex','掌屈・背屈','Flexion / Extension',-55,65,'背屈','掌屈',48),
  motion('deviation','橈屈・尺屈','Radial / Ulnar deviation',-18,28,'橈屈','尺屈',23),
  motion('grasp','手指の屈曲・伸展','Finger flexion / extension',0,75,'基準位','屈曲',38)]
};
export const upperNames={
 scapularGirdle:'肩甲帯運動 / Scapular girdle motion',
 shoulder:'肩関節運動 / Shoulder motion',
 elbow:'肘・前腕の運動 / Elbow & forearm motion',
 wristHand:'手関節・手指の運動 / Wrist & hand motion'
};
