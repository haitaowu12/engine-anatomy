import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlantRunner,observePlant,plantDefaults} from '../src/plants.js';
import {trialInputs} from '../src/lessons.js';
import {PREDICTION_CHECKPOINT,assessTrialOutcome,createTrialPrediction,predictionChoices} from '../src/trial-prediction.js';

function trial(kind,scenario) {
  const runner=createPlantRunner(kind),inputs={...plantDefaults(kind),...trialInputs(kind,scenario)};
  runner.advance(PREDICTION_CHECKPOINT,inputs);
  return {context:{kind,scenario,inputs},state:runner.state,observed:observePlant(kind,runner.state,inputs)};
}

for(const kind of ['helicopter','turboprop','turbofan'])for(const scenario of ['increase','limit','accessory']) {
  test(`${kind} ${scenario}: prediction is checked against the running plant at 30 s`,()=>{
    const {context,state,observed}=trial(kind,scenario),session=createTrialPrediction();
    session.choose(kind,'met');session.start(context);
    const result=session.inspect(context,state,observed);
    assert.equal(result.correct,scenario!=='limit');
    assert.equal(result.outcome,scenario==='limit'?(kind==='turboprop'?'speed-only':'below'):'met');
    assert.ok(result.balanced,'the checkpoint reaches the declared near-balance criterion');
    assert.equal(result.readings[0].actual,(observed.np*100).toFixed(1)+'%');
    assert.equal(result.readings.at(-1).actual,observed.limit);
    if(kind==='turboprop'&&scenario==='limit'){
      assert.ok(Math.abs(observed.np-1)<.001);
      assert.ok(observed.controlError>200);
      assert.match(result.explanation,/hold speed while the engine misses the torque request/);
    }
    if(kind==='turbofan'&&scenario==='limit')assert.equal(result.readings.at(-1).actual,'N2 target','the active limit is not guessed from the trial name');
  });
}

test('classification follows observed values, including altered parameters, rather than a preset answer',()=>{
  const {observed}=trial('turboprop','limit');
  assert.equal(assessTrialOutcome('turboprop',observed).outcome,'speed-only');
  assert.equal(assessTrialOutcome('turboprop',{...observed,controlError:0}).outcome,'met');
  assert.equal(assessTrialOutcome('turboprop',{...observed,np:.97}).outcome,'off-speed');
  const fan=trial('turbofan','increase').observed;
  const overspeed=assessTrialOutcome('turbofan',{...fan,np:fan.speedReference+.02});
  assert.equal(overspeed.outcome,'above');
  assert.match(overspeed.explanation,/outside the requested speed band/);
});

test('a late or early observation is never stored as a permanent pass',()=>{
  const {context,state,observed}=trial('turbofan','increase'),session=createTrialPrediction();
  session.choose('turbofan','met');session.start(context);
  assert.equal(session.inspect(context,{...state,t:29},observed),null,'elapsed time must reach the checkpoint');
  assert.equal(session.inspect(context,state,observed).correct,true);
  const later=session.inspect(context,{...state,t:31},{...observed,np:.7});
  assert.equal(later.correct,null,'a 30-second forecast is not graded against a different time');
  assert.equal(later.atCheckpoint,false);assert.equal(later.outcome,'below','current evidence is recomputed without retaining the earlier pass');
});

test('a changed architecture, case or input invalidates the prediction and assessment',()=>{
  const {context,state,observed}=trial('turboprop','increase');
  for(const change of [{...context,kind:'helicopter'},{...context,scenario:'limit'},
    {...context,inputs:{...context.inputs,demand:.7}},
    {...context,inputs:{...context.inputs,fuelLimit:.72}},
    {...context,inputs:{...context.inputs,ambientT:318}},
    {...context,inputs:{...context.inputs,airspeed:95}}]){
    const session=createTrialPrediction();session.choose('turboprop','met');session.start(context);
    assert.equal(session.inspect(context,state,observed).correct,true);
    assert.equal(session.inspect(change,state,observed),null);
    assert.equal(session.choice,null);assert.equal(session.running,false);
  }
});

test('optional prediction leaves observation available and cannot be changed after seeing the response',()=>{
  const {context,state,observed}=trial('helicopter','limit'),session=createTrialPrediction();
  session.start(context);
  assert.equal(session.inspect(context,state,observed).correct,null);
  assert.equal(session.choose('helicopter','below'),false);
  session.invalidate();assert.equal(session.inspect(context,state,observed),null);
  assert.equal(session.choose('helicopter','below'),true);session.start(context);
  assert.equal(session.inspect(context,state,observed).correct,true);
});

test('the motion-free checkpoint and animated frame sequence use the same plant trajectory',()=>{
  const kind='turboprop',u={...plantDefaults(kind),...trialInputs(kind,'limit')};
  const direct=createPlantRunner(kind),animated=createPlantRunner(kind);
  direct.advance(30,u);
  for(let i=0;i<1800;i++)animated.advance(1/60,u);
  assert.deepEqual(animated.state,direct.state);
  assert.deepEqual(assessTrialOutcome(kind,observePlant(kind,animated.state,u)),assessTrialOutcome(kind,observePlant(kind,direct.state,u)));
});

test('invalid observations cannot produce a learner success',()=>{
  const d=trial('helicopter','increase').observed;
  assert.throws(()=>assessTrialOutcome('helicopter',{...d,np:NaN}),RangeError);
  assert.throws(()=>predictionChoices('piston'),RangeError);
});
