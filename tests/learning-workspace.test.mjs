import test from 'node:test';
import assert from 'node:assert/strict';
import {buildManifest} from '../src/manifest.js';
import {learningPaths} from '../src/learning.js';
import {LEARNING_AREAS,lessonPlan,lessonEvidence,learningCoverage,compareLesson} from '../src/learning-workspace.js';
import {createPlantRunner,plantDefaults,observePlant} from '../src/plants.js';
import {diagramNodeIds,systemDiagramHTML} from '../src/system-diagram.js';

for(const kind of ['helicopter','turboprop','turbofan']){
 test(kind+': the topic inventory covers every lens, service circuit and authored inspection',()=>{
  const m=buildManifest(kind),paths=learningPaths(m),coverage=learningCoverage(m,paths),runner=createPlantRunner(kind),u=plantDefaults(kind),d=observePlant(kind,runner.state,u);
  const required=['gas-path','energy','compression','combustion','turbines','spools','bearings','accessories','control','sensing','fuel','oil','breather','ignition','start','shutdown','health','construction','aircraft'];
  for(const id of required)assert.ok(paths.some(p=>p.id===id),kind+' needs '+id);
  assert.equal(coverage.areas.length,6);assert.ok(coverage.areas.every(a=>a.paths.length));
  assert.equal(new Set(paths.map(p=>p.id)).size,paths.length);
  assert.equal(coverage.componentCoverage.length,m.nodes.length);
  assert.deepEqual(new Set(paths.find(p=>p.id==='construction').steps.map(s=>s[0])),new Set(m.recipes.map(r=>r.target)));
  const lenses=new Set(),circuits=new Set();
  for(const p of paths)for(let i=0;i<p.steps.length;i++){
   const plan=lessonPlan(m,p,i);lenses.add(plan.lens);if(plan.circuit)circuits.add(plan.circuit);
   assert.ok(LEARNING_AREAS.some(a=>a.paths.includes(p.id)));assert.ok(plan.look&&plan.source?.url);
   if(['control','services'].includes(plan.lens))assert.ok(diagramNodeIds(m,plan.lens,plan.circuit).has(plan.selected));
   for(const item of lessonEvidence(m,plan,runner.state,d,u))assert.doesNotMatch(JSON.stringify(item),/undefined|NaN|Infinity/);
   if(plan.sequence){assert.equal(plan.supportsTime,false);assert.doesNotMatch(systemDiagramHTML(m,plan.lens,plan.circuit,plan.selected,{sequence:true}),/Calculated response/);}
  }
  assert.deepEqual(lenses,new Set(['gas','anatomy','shafts','control','services']));
  assert.deepEqual(circuits,new Set(['fuel','oil','breather','start','ignition']));
  assert.throws(()=>lessonPlan(m,{id:'unreviewed-topic',steps:[['inlet']]},0),/Unsupported learning path/);
 });
 test(kind+': accessory extraction and shaft losses are distinct observations of the same balance',()=>{
  const m=buildManifest(kind),path=learningPaths(m).find(p=>p.id==='accessories'),r=createPlantRunner(kind),u=plantDefaults(kind),base=observePlant(kind,r.state,u),loaded=observePlant(kind,r.state,{...u,accessoryW:30000});
  assert.equal(loaded.accessoryPowerW-base.accessoryPowerW,30000);assert.equal(loaded.gasShaftLossW,base.gasShaftLossW);
  assert.ok(Math.abs(loaded.qGLoad*r.state.wg-loaded.accessoryPowerW-loaded.gasShaftLossW)<1e-7);
  const rows=lessonEvidence(m,lessonPlan(m,path,0),r.state,loaded,u);
  assert.equal(rows.find(x=>x.name==='Aggregate accessory extraction').value,(loaded.accessoryPowerW/1000).toFixed(1)+' kW');
  assert.equal(rows.find(x=>x.name==='Lumped shaft losses').value,(loaded.gasShaftLossW/1000).toFixed(1)+' kW');
 });
}

test('architecture comparison retains matching components despite different stage counts',()=>{
 const paths=learningPaths(buildManifest('turbofan'));
 const combustor=compareLesson(paths,'gas-path',2,'combustor.liner');
 assert.equal(combustor.path,'gas-path');assert.equal(combustor.step,3);assert.equal(combustor.partPreserved,true);
 const output=compareLesson(paths,'construction',5,'reduction');assert.equal(output.preserved,true);assert.equal(output.partPreserved,false);
 const freewheel=compareLesson(paths,'freewheel',1,'freewheel');assert.equal(freewheel.path,'gas-path');assert.equal(freewheel.step,0);assert.equal(freewheel.preserved,false);
});
