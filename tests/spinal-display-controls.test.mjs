import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tissues,relevant,focusStates} from '../src/anatomy.js';
import {spinalMuscleBulkNames,spinalMuscleRows,spinalMuscleSide} from '../src/spinal-muscle-panel.js';
import {spinalDisplayNames,spinalDisplayRows,spinalDisplayState,setSpinalDisplayState,spinalConnectiveDefault,isSpinalCartilage} from '../src/spinal-display-controls.js';

test('both sides of spinal muscles are registered, and right-only hip remains unchanged',()=>{
 const r=spinalMuscleBulkNames(tissues,'all','r'),l=spinalMuscleBulkNames(tissues,'all','l');
 assert.equal(r.length,56);assert.equal(l.length,56);assert.equal(spinalMuscleBulkNames(tissues).length,113);
 assert.equal(spinalMuscleRows(tissues).flatMap(g=>g.rows).length,57);
 assert.ok(r.includes('Psoas major.r')&&l.includes('Psoas major.l'));assert.equal(relevant('Psoas major.l','hip'),false);
 assert.equal(spinalMuscleSide('Iliocostalis colli muscle'),'l');
 assert.ok(spinalMuscleBulkNames(tissues,'shoulder','r').every(n=>spinalMuscleSide(n)==='r'));
 assert.ok(spinalMuscleBulkNames(tissues,'neck','all').every(n=>r.includes(n)||l.includes(n)));
});
test('surrounding tissues are paired and independent from ligament and disc states',()=>{
 const names=spinalDisplayNames(tissues,'surrounding'),states=focusStates('spinal');
 assert.equal(names.length,18);assert.equal(spinalDisplayRows(tissues,'surrounding').length,10);
 for(const [n,,k] of tissues)if(relevant(n,'spinal'))states.set(n,spinalConnectiveDefault(k)??'on');
 assert.equal(spinalDisplayState(names,states),'off');
 for(const state of ['on','fade','off']){setSpinalDisplayState(tissues,'surrounding',state,states);assert.equal(spinalDisplayState(names,states),state);assert.equal(spinalDisplayState(spinalDisplayNames(tissues,'ligament'),states),'fade');assert.equal(states.get('Intervertebral disc T6-T7'),'fade');}
 assert.equal(isSpinalCartilage('Costal cartilage of first rib.r'),true);assert.equal(isSpinalCartilage('Costal cartilage of first rib.l'),true);assert.equal(isSpinalCartilage('Thyroid cartilage'),false);
});
