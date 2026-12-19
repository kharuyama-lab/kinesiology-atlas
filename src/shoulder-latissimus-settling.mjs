import {latSettlingData} from './shoulder-latissimus-settling-data.mjs';

const charts=new Map();
function decode(text,Type){
 const str=atob(text),b=new Uint8Array(str.length);
 for(let i=0;i<str.length;i++)b[i]=str.charCodeAt(i);
 return new Type(b.buffer);
}

export function latSettlingFrame(mode,angle,parts){
 const raw=latSettlingData[mode];
 if(!raw||raw.counts.length!==parts.length||!parts.every((p,j)=>p.geometry.attributes.position.count===raw.counts[j]))return null;
 let c=charts.get(mode);
 if(!c){
  const ids=decode(raw.ids,Uint16Array),delta=decode(raw.delta,Int16Array);
  c={ids,delta};charts.set(mode,c);
 }
 let lo=0;
 while(lo<raw.keys.length-2&&raw.keys[lo+1]<angle)lo++;
 const t=(angle-raw.keys[lo])/(raw.keys[lo+1]-raw.keys[lo]);
 return {ids:c.ids,delta:c.delta,k0:3*c.ids.length*lo,k1:3*c.ids.length*(lo+1),t};
}
