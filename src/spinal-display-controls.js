// Local teaching view is independent. Costal cartilage and discs share the
// top control; surrounding tissues contains fascia and other soft tissue.
export const SPINAL_SURROUNDING_KINDS=new Set(['fascia','aponeurosis','tendonSheath']);
export function spinalDisplayGroup(kind){
 return kind==='ligament'?'ligament':SPINAL_SURROUNDING_KINDS.has(kind)?'surrounding':null;
}
export function spinalDisplayNames(tissues,group,available){
 return tissues.filter(([name,,kind,tags])=>tags.split(' ').includes('spinal')&&spinalDisplayGroup(kind)===group&&(!available||available.has(name))).map(([name])=>name);
}
export function spinalDisplayState(names,states){
 const values=new Set(names.map(n=>states.get(n)||'off'));
 return values.size>1?'mixed':[...values][0]||'off';
}
export function setSpinalDisplayState(tissues,group,state,states,available){
 if(!['on','fade','off'].includes(state)||!['ligament','surrounding'].includes(group))return;
 for(const n of spinalDisplayNames(tissues,group,available))states.set(n,state);
}
export function spinalConnectiveDefault(kind){
 return kind==='ligament'||kind==='disc'?'fade':SPINAL_SURROUNDING_KINDS.has(kind)?'off':null;
}

// One named row per ligament/fascial structure. Right and left source IDs
// remain exact and are switched together, rather than duplicating their labels.
export function spinalDisplayRows(tissues,group,available){
 const names=new Set(spinalDisplayNames(tissues,group,available)),rows=new Map();
 for(const [name,jp,,] of tissues){
  if(!names.has(name))continue;
  const base=name.replace(/\.[rl]$/i,''),label=jp.replace(/[（(](?:右|左)[）)]$/,'').replace(/\s*\((?:right|left)\)$/i,'');
  if(!rows.has(base))rows.set(base,{base,label,names:[]});
  rows.get(base).names.push(name);
 }
 return [...rows.values()];
}
export function isSpinalCartilage(name){return /^Costal cartilage of \w+ rib\.[rl]$/i.test(name);}
