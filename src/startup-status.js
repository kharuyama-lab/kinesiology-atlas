const $=id=>document.getElementById(id);
const overlay=$('loadOverlay'),badge=$('modelStatus');
let initial=true;
export function setStartupDetail(message){
 if(initial){const detail=$('startupDetail');if(detail)detail.textContent=message;}
}
export function ready(){
 initial=false;badge.textContent='Ready';badge.hidden=true;
 overlay.hidden=true;overlay.setAttribute('aria-busy','false');
 document.querySelector('.layout').inert=false;document.querySelector('.topbar').inert=false;
}
export function stageStatus(state){
 badge.textContent=state==='Loading'?'読み込み中 / Loading':state==='Error'?'読み込み失敗 / Error':state;badge.hidden=initial||state==='Ready';
}
export function failStartup(reason,label='読み込みに失敗しました'){
 if(!initial)return;
 badge.textContent='Load failed';badge.hidden=true;
 overlay.hidden=false;overlay.setAttribute('aria-busy','false');overlay.setAttribute('role','alert');
 overlay.replaceChildren();
 const title=document.createElement('strong');title.textContent=label;
 const subtitle=document.createElement('small');subtitle.textContent='Unable to load anatomy models';
 const message=document.createElement('p');message.textContent='通信環境や端末の状態を確認して、再読み込みしてください。';
 const retry=document.createElement('button');retry.textContent='再読み込み / Retry';retry.addEventListener('click',()=>location.reload());
 const detail=document.createElement('details'),summary=document.createElement('summary'),pre=document.createElement('pre');
 summary.textContent='詳細 / Details';pre.textContent=String(reason?.message||reason||'Loading timed out');
 detail.append(summary,pre);overlay.append(title,subtitle,message,retry,detail);
 const diagnostics=$('diagnostics');if(diagnostics)diagnostics.textContent=pre.textContent;
 if(new URLSearchParams(location.search).get('developer')==='1'){
  const recover=document.createElement('button');recover.textContent='開発者用操作 / Diagnostics';recover.addEventListener('click',()=>{
   overlay.hidden=true;document.querySelector('.layout').inert=false;document.querySelector('.topbar').inert=false;
  });overlay.append(recover);
 }
}
