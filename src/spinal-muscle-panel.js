// Anatomical laterality is a property of the named source mesh, not its current
// screen position. The left iliocostalis colli has a historical unsuffixed ID.
export function spinalMuscleSide(name){
 if(name==='Iliocostalis colli muscle')return 'l';
 return name.match(/\.([lr])$/i)?.[1]?.toLowerCase()||null;
}
export function spinalMuscleBase(name){return name.replace(/\.[lr]$/i,'');}
export function spinalMuscleLabel(label){return label.replace(/[（(](?:右|左)[）)]$/,'').replace(/\s*\((?:right|left)\)$/i,'');}
export function spinalMuscleSideLabel(name,label){
 const base=spinalMuscleLabel(label),side=spinalMuscleSide(name);
 return side?base+(side==='l'?'（左）':'（右）'):base;
}
export function spinalMuscleRegion(name){
 if(/capitis|colli|scalen|sternocleidomastoid|rectus anterior capitis|rectus lateralis capitis|obliquus .*capitis/i.test(name))return 'neck';
 if(/diaphragm|intercostal|transversus thoracis|serratus posterior/i.test(name))return 'thorax';
 if(/rectus abdominis|abdominal oblique|transversus abdominis|psoas|quadratus lumborum/i.test(name))return 'abdomen';
 if(/trapezius|rhomboid|latissimus|serratus anterior/i.test(name))return 'shoulder';
 if(/pubococcygeus|iliococcygeus|coccygeus|pelvic floor/i.test(name))return 'pelvic';
 if(/iliocostalis|longissimus|spinalis|semispinalis|multifidus|rotatores|interspinal|intertransvers|erector spinae/i.test(name))return 'back';
 return 'other';
}
const regions=[['neck','頸部 / Neck'],['back','背部・脊柱 / Back & spine'],['thorax','胸郭 / Thorax'],['abdomen','腹部 / Abdomen'],['shoulder','肩甲帯 / Shoulder girdle'],['pelvic','骨盤底 / Pelvic floor'],['other','その他 / Other']];
export function spinalMuscleRows(tissues){
 const groups=new Map(regions.map(([key,label])=>[key,{key,label,rows:new Map()}]));
 for(const item of tissues){
  const [name,jp,kind,tags]=item;
  if(kind!=='muscle'||!tags.split(' ').includes('spinal'))continue;
  const group=groups.get(spinalMuscleRegion(name)),base=spinalMuscleBase(name),side=spinalMuscleSide(name)||'single';
  if(!group.rows.has(base))group.rows.set(base,{base,label:spinalMuscleLabel(jp),l:null,r:null,single:null});
  const row=group.rows.get(base);
  if(row[side])throw Error('Duplicate spinal muscle side: '+name);
  row[side]=item;
 }
 return [...groups.values()].map(g=>({...g,rows:[...g.rows.values()]})).filter(g=>g.rows.length);
}
// Exactly the same component is used in the application and the UI test.
export function spinalMuscleBulkNames(tissues,region='all',side='all',available){
 return tissues.filter(([name,,kind,tags])=>kind==='muscle'&&tags.split(' ').includes('spinal')&&(region==='all'||spinalMuscleRegion(name)===region)&&(side==='all'||spinalMuscleSide(name)===side)&&(!available||available.has(name))).map(([name])=>name);
}
export function renderSpinalMusclePanel(container,tissues,{bilateral=true,makeButton,makeBulkButton,masterContainer=container,doc=container.ownerDocument}={}){
 const groups=spinalMuscleRows(tissues);
 if(makeBulkButton){
  const master=doc.createElement('div');master.className='spinalSideRow spinalSideHeader spinalSideMaster';
  const title=doc.createElement('span');title.textContent='全筋 / All muscles';master.append(title);
  master.append(makeBulkButton('all','r','右 R'));
  if(bilateral)master.append(makeBulkButton('all','l','左 L'));
  masterContainer.append(master);
 }
 for(const group of groups){
  const section=doc.createElement('section');section.className='spinalAnatomicalMuscleGroup';section.dataset.region=group.key;section.setAttribute('aria-label',group.label);
  const heading=doc.createElement('div');heading.className='spinalAnatomicalMuscleHeading';
  if(makeBulkButton){heading.className+=' spinalSideRow spinalRegionBulk';heading.append(makeBulkButton(group.key,'all',group.label),makeBulkButton(group.key,'r','右 R'));if(bilateral)heading.append(makeBulkButton(group.key,'l','左 L'));}
  else heading.textContent=group.label;
  section.append(heading);
  const list=doc.createElement('div');list.className='spinalSideList';list.dataset.bilateral=String(bilateral);
  const header=doc.createElement('div');header.className='spinalSideRow spinalSideHeader';
  for(const text of bilateral?['筋 / Muscle','右 R','左 L']:['筋 / Muscle','右 R']){const cell=doc.createElement('span');cell.textContent=text;header.append(cell);}
  if(!makeBulkButton)list.append(header);
  for(const row of group.rows){
   const line=doc.createElement('div');line.className='spinalSideRow';line.dataset.muscleBase=row.base;
   const title=doc.createElement('span');title.className='spinalSideName';title.textContent=row.label;line.append(title);
   const sides=row.single?['single']:bilateral?['r','l']:['r'];
   for(const side of sides){
    const item=row[side];
    if(!item){const empty=doc.createElement('span');empty.className='spinalSideMissing';empty.textContent='–';empty.setAttribute('aria-label','モデルなし');line.append(empty);continue;}
    const button=makeButton(...item);
    button.classList.add('spinalSideControl');button.dataset.anatomicalSide=side;
    button.setAttribute('aria-label',spinalMuscleSideLabel(item[0],item[1]));
    button.title=spinalMuscleSideLabel(item[0],item[1]);
    if(side==='single')button.classList.add('spinalSideSingle');
    line.append(button);
   }
   list.append(line);
  }
  section.append(list);container.append(section);
 }
}
