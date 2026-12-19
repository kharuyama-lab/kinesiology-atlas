// Coalesce derived render metadata updates during one native LAT update.
const states=new WeakMap();
const methods=['computeVertexNormals','computeBoundingBox','computeBoundingSphere'];
export function beginLatBatch(entry,level=1){
 if(!entry)return null;
 const list=[];
 for(const p of entry.parts){
  const g=p.geometry;
  let s=states.get(g);
  if(!s){
   s={on:false,wanted:0,level:0,fn:methods.map(k=>g[k]),g};
   for(let i=0;i<methods.length;i++)g[methods[i]]=function(){
     if(!s.on||i>=s.level)return s.fn[i].call(this);
     s.wanted|=1<<i;
   };
   states.set(g,s);
  }
  s.on=true;s.wanted=0;s.level=level;list.push(s);
 }
 return list;
}
export function finishLatBatch(list){
 if(!list)return;
 for(const s of list){
   s.on=false;
   for(let i=0;i<methods.length;i++)if(s.wanted&(1<<i)){s.fn[i].call(s.g);}
 }
}

