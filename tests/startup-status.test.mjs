import assert from 'node:assert/strict';
class El {constructor(){this.hidden=false;this.inert=false;this.attrs={};this.children=[];this.textContent=''} setAttribute(k,v){this.attrs[k]=v} replaceChildren(){this.children=[]} append(...xs){this.children.push(...xs)} addEventListener(k,f){this[k]=f}}
function setup(){const els=Object.fromEntries(['loadOverlay','modelStatus','startupDetail','diagnostics','.layout','.topbar'].map(k=>[k,new El()]));
 els['.layout'].inert=els['.topbar'].inert=true;
 globalThis.document={getElementById:k=>els[k],querySelector:k=>els[k],createElement:()=>new El()};globalThis.location={search:'',reload:()=>{}};
 return els}
let els=setup();let api=await import('../src/startup-status.js?t=1');
api.setStartupDetail('準備');assert.equal(els.startupDetail.textContent,'準備');
api.stageStatus('Loading');assert(els.modelStatus.hidden);
api.ready();assert.equal(els.modelStatus.textContent,'Ready');assert(els.modelStatus.hidden&&els.loadOverlay.hidden&&!els['.layout'].inert&&!els['.topbar'].inert);
api.stageStatus('Loading');assert.equal(els.modelStatus.textContent,'読み込み中 / Loading');assert(!els.modelStatus.hidden&&els.loadOverlay.hidden);
api.stageStatus('Ready');assert(els.modelStatus.hidden);
api.failStartup('later');assert(els.loadOverlay.hidden);
els=setup();api=await import('../src/startup-status.js?t=2');
api.failStartup(new Error('WebGL unavailable'));assert(!els.loadOverlay.hidden&&els['.layout'].inert);assert.equal(els.modelStatus.textContent,'Load failed');assert.equal(els.loadOverlay.attrs.role,'alert');assert.equal(els.diagnostics.textContent,'WebGL unavailable');assert(els.loadOverlay.children.some(e=>e.textContent==='再読み込み / Retry'));

