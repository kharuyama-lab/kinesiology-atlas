// Distribute transport from source cortex contact into the adjoining belly.
// Welding is limited to one primitive so duplicated seam vertices agree.
export function buildPsoasOriginField(rest,index,pins,stations){
 const n=rest.length/3,ids=new Map(),points=[],weld=new Int32Array(n);
 for(let i=0;i<n;i++){
  const p=rest.subarray(i*3,i*3+3),key=Array.from(p,x=>Math.round(x*1e6)).join(',');
  if(!ids.has(key)){ids.set(key,points.length);points.push(p);}
  weld[i]=ids.get(key);
 }
 const bands=stations.filter(s=>s.level!=='Femur'),columns=bands.length;
 if(!columns)return null;
 const col=new Map(bands.map((s,k)=>[stations.indexOf(s),k])),size=points.length;
 const cutoff=Math.min(...bands.map(s=>s.boneRest.y))-.055;
 const fixed=new Int16Array(size);fixed.fill(-2);
 for(let j=0;j<size;j++)if(points[j][1]<=cutoff)fixed[j]=-1;
 for(let i=0;i<n;i++)if(pins[i]>=0)fixed[weld[i]]=col.get(pins[i])??-1;
 const rings=Array.from({length:size},()=>new Set());
 for(let i=0;i+2<(index?.count??n);i+=3){
  const a=weld[index?index.getX(i):i],b=weld[index?index.getX(i+1):i+1],c=weld[index?index.getX(i+2):i+2];
  for(const [u,v] of [[a,b],[b,c],[c,a]])if(u!==v){rings[u].add(v);rings[v].add(u);}
 }
 let current=new Float32Array(size*columns),next=current.slice();
 const live=[];
 for(let i=0;i<size;i++){
  if(fixed[i]>=0){current[i*columns+fixed[i]]=1;next[i*columns+fixed[i]]=1;}
  if(fixed[i]!==-2)continue;
  const rows=[...rings[i]].map(j=>{
   const a=points[i],b=points[j];
   return [j,1/Math.max(.001,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]))];
  });
  const total=rows.reduce((sum,row)=>sum+row[1],0);
  if(total>0)live.push([i,rows.map(([j,w])=>[j,w/total])]);
 }
 for(let pass=0;pass<100;pass++){
  for(const [i,rows] of live)for(let k=0;k<columns;k++){
   let v=0;for(const [j,w] of rows)v+=w*current[j*columns+k];
   next[i*columns+k]=v;
  }
  [current,next]=[next,current];
 }
 const weights=new Float32Array(n*columns);
 for(let i=0;i<n;i++)weights.set(current.subarray(weld[i]*columns,(weld[i]+1)*columns),i*columns);
 return {weights,anchors:bands.map(s=>s.index)};
}
