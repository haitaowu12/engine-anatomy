import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPlantRunner,plantDefaults,observePlant} from '../src/plants.js';
import {trialInputs,lessonSteps} from '../src/lessons.js';
import {createTrialPrediction,predictionChoices,PREDICTION_CHECKPOINT} from '../src/trial-prediction.js';

// Exercise the shipping trial/event functions, replacing only rendering and
// browser layout. This detects wiring errors; it is not a rendered UI test.
const source=readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
const markup=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
function block(start,end){const a=source.indexOf(start),b=source.indexOf(end,a+start.length);assert.ok(a>=0&&b>a);return source.slice(a,b);}
const code=[
  block('function setPaused(','function setInspection('),
  block('function resetTrial(','function chart('),
  block("$('scenario').addEventListener(","$('inspection').addEventListener("),
  block('function frame(now)','requestAnimationFrame(frame);\n\n')
].join('\n');

function harness(kind='turboprop'){
  class Element extends EventTarget{
    constructor(id=''){super();this.id=id;this.value='';this.hidden=false;this.disabled=false;this.checked=false;this.children=[];this.attributes=new Map();this.dataset={};this.scrollTop=0;}
    set innerHTML(html){this.children=[...html.matchAll(/<input type="radio" name="trial-prediction" value="([^"]+)"/g)].map(([,value])=>Object.assign(new Element(),{name:'trial-prediction',value}));}
    setAttribute(key,value){this.attributes.set(key,String(value));}
    getAttribute(key){return this.attributes.get(key);}
    querySelectorAll(selector){assert.equal(selector,'input');return this.children;}
    querySelector(selector){return this.querySelectorAll(selector)[0];}
    append(...nodes){this.children.push(...nodes);}
    replaceChildren(...nodes){this.children=nodes;}
    scrollIntoView(){}
    focus(){this.focused=true;}
    click(){if(!this.disabled)this.dispatchEvent(new Event('click'));}
  }
  const nodes=new Map([...markup.matchAll(/\bid="([^"]+)"/g)].map(([,id])=>[id,new Element(id)]));
  const $=id=>{assert.ok(nodes.has(id),`Missing shipping element ${id}`);return nodes.get(id);};
  const document={hidden:false,createElement:()=>new Element(),querySelector:selector=>{assert.equal(selector,'.inspector');return $('selected-component');}};
  const deps={createPlantRunner,plantDefaults,observePlant,trialInputs,lessonSteps,createTrialPrediction,predictionChoices,PREDICTION_CHECKPOINT,$,document};
  return new Function(...Object.keys(deps),'kind',`
    let runner=createPlantRunner(kind),inputs=plantDefaults(kind),scenario='increase',active=false,paused=false,
      failed=false,history=[],sample=0,phase=0,lastFrame=null,lessonPlaying=false,checkpointReached=false,
      predictionRenderKey='',lastUI=0,selected=null;
    const prediction=createTrialPrediction(),scene=null,requestAnimationFrame=()=>{};
    function setInspection(){} function syncControls(){} function showStudyPanel(){} function setOverlay(){}
    function select(id){selected=id;} function advanceWalkthrough(){}
    function updateUI(){updatePrediction(observePlant(kind,runner.state,inputs));}
    ${code}
    $('scenario').value='increase';updateUI();
    return {element:$,
      choose(value){const e=new Event('change');Object.defineProperty(e,'target',{value:{name:'trial-prediction',value}});$('prediction-options').dispatchEvent(e);},
      scenario(value){$('scenario').value=value;$('scenario').dispatchEvent(new Event('change'));},
      input(id,value){$(id).value=String(value);$(id).dispatchEvent(new Event('input'));},
      tick:frame, state(){return {state:runner.state,observed:observePlant(kind,runner.state,inputs),paused,active,selected,choice:prediction.choice,checkpointReached};}
    };
  `)(...Object.values(deps),kind);
}

test('real trial controls expose a wrong prediction, reset it, and inspect the correct model without animation',()=>{
  const h=harness();h.scenario('limit');h.choose('met');h.element('inspect-checkpoint').click();
  assert.match(h.element('prediction-feedback').textContent,/differs/);
  assert.match(h.element('prediction-outcome').textContent,/speed recovers.*torque remains unmet/);
  assert.equal(h.element('prediction-result').hidden,false);
  assert.equal(h.element('prediction-options').disabled,true);
  assert.equal(h.state().paused,true);assert.ok(Math.abs(h.state().state.t-30)<1e-8);
  assert.ok(h.state().observed.controlError>200);
  h.element('prediction-retry').click();
  assert.equal(h.element('prediction-result').hidden,true);
  assert.equal(h.element('prediction-options').disabled,false);
  assert.equal(h.element('prediction-options').children[0].focused,true);
  h.choose('speed-only');h.element('inspect-checkpoint').click();
  assert.match(h.element('prediction-feedback').textContent,/matches/);
});

test('real input, case and reset controls remove the prior visible verdict',()=>{
  for(const change of [h=>h.input('demand',70),h=>h.input('ceiling',75),h=>h.input('ambient',305),h=>h.input('airspeed',85),h=>h.scenario('accessory'),h=>h.element('reset').click()]){
    const h=harness();h.choose('met');h.element('inspect-checkpoint').click();
    assert.equal(h.element('prediction-result').hidden,false);
    change(h);
    assert.equal(h.element('prediction-result').hidden,true);
    assert.equal(h.state().choice,null);assert.equal(h.element('prediction-options').disabled,false);
  }
});

test('animated Run pauses at the exact checkpoint and Resume remains usable',()=>{
  const h=harness('helicopter');h.choose('met');h.element('run-trial').click();
  assert.equal(h.state().paused,false);assert.equal(h.element('prediction-result').hidden,true);
  h.tick(1000);h.tick(5000);h.tick(50000);
  assert.ok(Math.abs(h.state().state.t-30)<1e-8);
  assert.equal(h.state().paused,true);assert.equal(h.state().checkpointReached,true);
  assert.match(h.element('prediction-feedback').textContent,/matches/);
  h.element('pause').click();h.tick(51000);h.tick(52000);
  assert.ok(h.state().state.t>30.9);assert.equal(h.state().paused,false);
  assert.match(h.element('prediction-feedback').textContent,/Current observation/);
  assert.doesNotMatch(h.element('prediction-feedback').textContent,/prediction matches/);
});

test('both Run and motion-free inspection work without answering a prediction',()=>{
  for(const button of ['run-trial','inspect-checkpoint']){
    const h=harness('turbofan');h.element(button).click();
    assert.equal(h.state().active,true);assert.equal(h.state().choice,null);
    if(button==='inspect-checkpoint')assert.match(h.element('prediction-feedback').textContent,/Compare the observation/);
  }
});
