import {test} from 'node:test';
import assert from 'node:assert/strict';
import {muscleGroups,spinalRegionMuscleGroups,muscleGroupButtonLabels} from '../src/muscle-groups.js';
test('every muscle group has concise Japanese and English control labels',()=>{
  const regions={...muscleGroups,neck:spinalRegionMuscleGroups('neck'),trunk:spinalRegionMuscleGroups('trunk'),thorax:spinalRegionMuscleGroups('thorax')};
  for(const [focus,groups] of Object.entries(regions))for(const [key,group] of Object.entries(groups)){
    const before=JSON.stringify(group);
    const {jp,en}=muscleGroupButtonLabels(key,group);
    assert.ok(jp&&en,focus+': '+key);
    assert.ok(en.length<35,focus+': '+key);
    assert.equal(JSON.stringify(group),before);
  }
});
