// A continuous deformation field for the native psoas mesh. The vertebral
// surface contact vertices are fixed to their actual bone; all other vertices
// are carried by a smooth convex combination of neighboring bone frames.
// The distal end goes to the femoral carrier, including the overlap with the
// separate distal primitive. Coincident source vertices share one field.
export function buildPsoasOriginField(rest,index,pins,stations,anchors){
 const n=rest.length/3,columns=stations.length,ids=new Map(),points=[],weld=new Int32Array(n);
 if(!columns)return null;
 for(let i=0;i<n;i++){
  const p=rest.subarray(i*3,i*3+3),key=Array.from(p,x=>Math.round(x*1e6)).join(',');
  if(!ids.has(key)){ids.set(key,points.length);points.push(p);}
  weld[i]=ids.get(key);
 }
 const size=points.length,fixed=new Int16Array(size).fill(-1),rings=Array.from({length:size},()=>new Set());
 const sorted=stations.map((station,k)=>({k,y:station.level==='Femur'?station.rest.y:anchors[station.index].center.y})).sort((a,b)=>a.y-b.y);
 const femur=sorted.find(row=>stations[row.k].level==='Femur');
 // Build the smooth long-range field in rest coordinates, not in the
 // deformed pose. Adjacent lumbar frames are continuously interpolated.
 const base=new Float32Array(size*columns);
 for(let j=0;j<size;j++){
  const y=points[j][1];
  if(y<=sorted[0].y){base[j*columns+sorted[0].k]=1;if(femur&&sorted[0]===femur)fixed[j]=femur.k;}
  else if(y>=sorted.at(-1).y)base[j*columns+sorted.at(-1).k]=1;
  else{
   let hi=1;while(hi<sorted.length&&sorted[hi].y<y)hi++;
   const a=sorted[hi-1],b=sorted[hi],t=Math.max(0,Math.min(1,(y-a.y)/Math.max(b.y-a.y,1e-9))),u=t*t*(3-2*t);
   base[j*columns+a.k]=1-u;base[j*columns+b.k]=u;
  }
 }
 for(let i=0;i<n;i++)if(pins[i]>=0)fixed[weld[i]]=pins[i];
 for(let i=0;i+2<(index?.count??n);i+=3){
  const a=weld[index?index.getX(i):i],b=weld[index?index.getX(i+1):i+1],c=weld[index?index.getX(i+2):i+2];
  for(const [u,v] of [[a,b],[b,c],[c,a]])if(u!==v){rings[u].add(v);rings[v].add(u);}
 }
 // Where adjacent vertebrae meet, an edge cannot rigidly belong to
 // both bones. Keep the unambiguous contact interiors fixed, but release a
 // narrow geodesic interface band around conflicting pins so the tissue
 // between vertebral sites can stretch smoothly (including disc-level
 // transitions). No vertex is smoothed in the time domain.
 const width=.006,dist=new Float64Array(size).fill(Infinity),queue=[];
 for(let j=0;j<size;j++)if(fixed[j]>=0&&[...rings[j]].some(i=>fixed[i]>=0&&fixed[i]!==fixed[j])){
   dist[j]=0;queue.push(j);
 }
 // Small mesh; a bounded repeated relaxation is sufficient (no per-frame
 // computation). Distances are from conflict edges only.
 for(let head=0;head<queue.length;head++){
   const j=queue[head],a=points[j];
   for(const i of rings[j]){const b=points[i],d=dist[j]+Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);if(d<width&&d+1e-9<dist[i]){dist[i]=d;queue.push(i);}}
 }
 for(let j=0;j<size;j++)if(dist[j]<width)fixed[j]=-1;
 for(let i=0;i<n;i++)if(pins[i]>=0&&fixed[weld[i]]<0)pins[i]=-1;
 let current=base.slice(),next=base.slice();const live=[];
 for(let j=0;j<size;j++){
  if(fixed[j]>=0){for(let k=0;k<columns;k++)current[j*columns+k]=next[j*columns+k]=k===fixed[j]?1:0;continue;}
  const rows=[...rings[j]].map(i=>{const a=points[j],b=points[i];return [i,1/Math.max(.0003,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]))];}),total=rows.reduce((sum,row)=>sum+row[1],0);
  if(total>0)live.push([j,rows.map(([i,w])=>[i,w/total])]);
 }
 // Smooth the correction over the connected surface, with a small
 // regularizer toward the broad anatomical field (not world-space rest).
 const regularization=.025;
 for(let pass=0;pass<100;pass++){
  for(const [j,rows] of live)for(let k=0;k<columns;k++){
   let v=0;for(const [i,w] of rows)v+=w*current[i*columns+k];
   next[j*columns+k]=(1-regularization)*v+regularization*base[j*columns+k];
  }
  [current,next]=[next,current];
 }
 const weights=new Float32Array(n*columns);
 for(let i=0;i<n;i++)weights.set(current.subarray(weld[i]*columns,(weld[i]+1)*columns),i*columns);
 return {weights,anchors:stations.map(s=>s.index)};
}
