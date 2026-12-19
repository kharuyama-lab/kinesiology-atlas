import test from 'node:test';
import assert from 'node:assert/strict';
import {muscleGroups,presetMuscleState,spinalRegionMuscleGroups} from '../src/muscle-groups.js';
import {relevant} from '../src/anatomy.js';
test('all displayed action groups resolve to current focus tissue inventory',()=>{
 for(const f of ['scapularGirdle','shoulder','elbow','wristHand','hip','knee','ankle']){
  for(const [id,g] of Object.entries(muscleGroups[f])){
   for(const name of g.names)assert.ok(relevant(name,f),f+'/'+id+': '+name);
   for(const name of g.fadeNames||[])assert.equal(presetMuscleState(g,name),'fade',name);
   for(const name of g.cooperationNames||[])assert.ok(g.fadeNames.includes(name),name);
  }
 }
});
test('prime, conditional, and passive visual categories remain distinct',()=>{
 const {shoulder,elbow,wristHand}=muscleGroups;
 assert.equal(presetMuscleState(shoulder.abd,'Acromial part of deltoid muscle.r'),'on');
 assert.equal(presetMuscleState(shoulder.abd,'Scapular spinal part of deltoid muscle.r'),'fade');
 assert.ok(shoulder.abd.cooperationNames.includes('Serratus anterior muscle.r'));
 assert.equal(presetMuscleState(elbow.pronation,'Pronator quadratus.r'),'on');
 assert.equal(presetMuscleState(elbow.pronation,'Flexor carpi radialis.r'),'fade');
 for(const role of [elbow.pronation,elbow.supination]){
  assert.equal(presetMuscleState(role,'Brachioradialis muscle.r'),'fade');
  assert.equal(presetMuscleState(role,'Extensor digitorum.r'),'off');
 }
 assert.equal(presetMuscleState(wristHand.fingerFlex,'Lumbrical muscles of hand.r'),'fade');
 assert.equal(presetMuscleState(wristHand.fingerMcpExt,'Lumbrical muscles of hand.r'),'off');
 assert.equal(presetMuscleState(spinalRegionMuscleGroups('thorax')['spinal-action-forced-inspiration'],'Sternocleidomastoid muscle.r'),'fade');
});
