// A small, local FDP correction inside the shared palmar compartment, before
// Camper's chiasm. The deployed digital solution and all endpoints stay in
// place. Neutral/source and full-grasp positions are unmodified.
const center=[-.25665,.82746,.03135];
const radii=[.012,.014,.009];
const smooth=v=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};

export function fdpGraspPalmRecess(rest,angle){
 if(angle<=44||angle>=75)return 0;
 const dx=(rest.x-center[0])/radii[0],dy=(rest.y-center[1])/radii[1],dz=(rest.z-center[2])/radii[2];
 const r=dx*dx+dy*dy+dz*dz;
 return .00034*smooth(1-r)*smooth((angle-44)/11)*smooth((75-angle)/8);
}
