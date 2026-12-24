import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('desktop dock toggles accessibility and layout independently of mobile and model state',()=>{
 const attrs=new Map(), classes=new Set(), listeners={};
 const toggle={setAttribute:(k,v)=>attrs.set(k,v),addEventListener:(name,fn)=>listeners[name]=fn,focus(){}};
 const sidebar={contains:()=>false}, topbar={contains:()=>false};
 const desktop={matches:true,addEventListener:(name,fn)=>listeners[name]=fn};
 const document={getElementById:id=>id==='desktopPanelToggle'?toggle:sidebar,querySelector:()=>topbar,body:{classList:{toggle:(name,value)=>value?classes.add(name):classes.delete(name)}}};
 vm.runInNewContext(readFileSync(new URL('../src/panel-dock.js',import.meta.url),'utf8'),{document,matchMedia:()=>desktop});
 assert.equal(attrs.get('aria-expanded'),'true'); assert.equal(classes.size,0);
 listeners.click(); assert.equal(attrs.get('aria-expanded'),'false'); assert.equal(toggle.title,'操作パネルを開く');assert.ok(classes.has('desktop-panel-collapsed'));
 desktop.matches=false; listeners.change();assert.equal(classes.size,0);assert.equal(attrs.get('aria-expanded'),'true');listeners.click();assert.equal(classes.size,0);
 desktop.matches=true; listeners.change();assert.ok(classes.has('desktop-panel-collapsed'));listeners.click();assert.equal(classes.size,0);assert.equal(attrs.get('aria-expanded'),'true');
 assert.equal(toggle.title,'操作パネルを折り畳む');
});
