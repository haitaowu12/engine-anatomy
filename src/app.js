import {createPlantRunner,plantDefaults,observePlant} from './plants.js';
import {transitionInspection} from './inspection.js';
import {buildManifest,GROUPS,SOURCES,nodeValue} from './manifest.js';
import {resolveLesson,resetLearning,inspectionPresentation} from './learning-state.js';
import {ancestors} from './anatomy.js';
import {isPhysicalNode,interfaceRoute} from './installation.js';
import {systemDiagramHTML,diagramNodeIds} from './system-diagram.js';
import {learningPaths,COMPARISONS,ALTERNATIVES,relationHTML,alternativeDiagram,powerBalance} from './learning.js';
import {scenarios,trialInputs,lessonSteps,phaseFor,nearGovernedEquilibrium} from './lessons.js';
import {PREDICTION_CHECKPOINT,createTrialPrediction,predictionChoices} from './trial-prediction.js';
import {LEARNING_AREAS,lessonPlan,lessonEvidence,compareLesson,STUDY_LINKS} from './learning-workspace.js';
import {contextualStudyHref} from './study-navigation.js';
import {H175_COMPONENTS} from './h175-state.js';
const $=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const aboutRequested=location.hash==='#about';
let kind=['helicopter','turboprop','turbofan'].includes(params.get('engine'))?params.get('engine'):'helicopter';
let manifest=buildManifest(kind),runner=createPlantRunner(kind),inputs=plantDefaults(kind),selected=manifest.initial,scene,paused=false,overlay='anatomy',preset='installed',scenario='increase',active=false,phase=0,history=[],sample=0,lastFrame=null,lastUI=0,booting=false,failed=false,shaftChoice='all';
let lessonPause=null;
let workspacePlan=null,lessonConnectionsKey='',studyLinksKey='';
const prediction=createTrialPrediction();
let predictionRenderKey='',checkpointReached=false;
let browserGroup='',chainKey='',inspection=0,pausedBeforeInspection=false,recipe='engine',circuit='fuel',relationKey='',paths=[],learningPath='gas-path',lessonStep=0,lessonPlaying=false,lastLesson=0,activity='component',diagramKey='',userMotionPreference=false,presetCutaways={installed:true,section:true,aircraft:false};
const groupNames={air:'Gas path',drive:'Shafts & loads',control:'Control & sensors',airframe:'Aircraft',service:'Services'};
function renderBrowser(group){if(!$('assembly-groups').children.length)$('assembly-groups').innerHTML=GROUPS.map(([id])=>`<button data-group-choice="${id}" aria-pressed="false">${groupNames[id]}</button>`).join('');for(const b of $('assembly-groups').children)b.setAttribute('aria-pressed',String(b.dataset.groupChoice===group));if(browserGroup!==group){$('component-choice').innerHTML=manifest.assemblies.filter(a=>a.group===group).map(a=>`<optgroup label="${a.name}">${manifest.nodes.filter(n=>n.parent===a.id).map(n=>`<option value="${n.id}">${n.name}</option>`).join('')}</optgroup>`).join('');browserGroup=group;}if(manifest.nodes.find(n=>n.id===selected)?.group===group)$('component-choice').value=selected;}
const originalRoute=new URLSearchParams(location.search);
const motionQuery=matchMedia('(prefers-reduced-motion: reduce)');$('motion').checked=motionQuery.matches;motionQuery.addEventListener('change',e=>{$('motion').checked=e.matches;syncMotionControls();});
const typeColor={mechanical:'Mechanical',gas:'Gas / heat',signal:'Information',electrical:'Electrical power',actuation:'Actuator command',fuel:'Fuel energy',service:'Service',load:'Resisting load'};
function treeHTML(){return GROUPS.map(([id,label])=>`<details class="tree-group" data-group="${id}" ${id==='air'||id==='drive'?'open':''}><summary>${label}</summary><div>${manifest.assemblies.filter(a=>a.group===id).map(a=>`<div class="tree-assembly"><p>${a.name}</p>${manifest.nodes.filter(n=>n.parent===a.id).map(n=>`<button class="tree-node" data-node="${n.id}" aria-pressed="${n.id===selected}" style="padding-left:${12+ancestors(manifest,n.id).length*16}px">${n.name}</button>`).join('')}</div>`).join('')}</div></details>`).join('');}
function select(id,{fromLesson=false}={}){if(lessonPlaying&&!fromLesson)stopWalkthrough();const n=manifest.nodes.find(n=>n.id===id);if(!n)return;selected=id;scene?.select(id);$('workbench').dataset.selected=id;const link=new URLSearchParams(location.search);link.set('component',id);historyReplace(link);if(n.representation==='interface'&&!fromLesson){const route=interfaceRoute(manifest,id);if(route.circuit){circuit=route.circuit;$('service-circuit').value=circuit;scene?.setCircuit?.(circuit);}setOverlay(route.lens);}else if(!fromLesson&&['control','services'].includes(overlay)&&!diagramNodeIds(manifest,overlay,circuit).has(id)){const route=interfaceRoute(manifest,id);if(overlay==='services'&&route.lens==='services'){circuit=route.circuit;$('service-circuit').value=circuit;scene?.setCircuit?.(circuit);setOverlay('services');}else setOverlay('anatomy');}if(!fromLesson&&n.preferredPreset&&!['control','services'].includes(overlay)&&preset!==n.preferredPreset)setPreset(n.preferredPreset);$('parent-component').disabled=!n.parentNodeId;$('parent-component').dataset.parent=n.parentNodeId||'';
 for(const b of document.querySelectorAll('.tree-node')){b.setAttribute('aria-pressed',String(b.dataset.node===id));if(b.dataset.node===id)b.closest('details').open=true;}
 renderBrowser(n.group);$('breadcrumb').innerHTML=`<span>${groupNames[n.group]}</span>`+ancestors(manifest,id).map(parent=>`<span aria-hidden="true"> › </span><button data-node="${parent}">${manifest.nodes.find(p=>p.id===parent).name}</button>`).join('')+`<span aria-hidden="true"> › </span><strong aria-current="page">${n.name}</strong>`;const siblings=manifest.nodes.filter(p=>p.group===n.group),index=siblings.findIndex(p=>p.id===id);$('component-prev').disabled=index<=0;$('component-next').disabled=index>=siblings.length-1;
 $('part-name').textContent=n.name;$('part-fidelity').textContent=n.fidelity;$('part-explanation').textContent=n.explanation;
 $('signal-quantity').textContent=n.quantity||'Component state';$('signal-nature').textContent=n.nature||n.motion;
 $('signal-meta').innerHTML=[['Location',n.location],['Representation',n.representation==='interface'?'Aircraft-side interface; use the system diagram':n.locationNote],['Role',n.role],['Units',n.units],['Motion',n.motion],['Origin',n.origin&&manifest.nodes.find(x=>x.id===n.origin)?.name],['To',n.destination&&manifest.nodes.find(x=>x.id===n.destination)?.name]].filter(x=>x[1]).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
 const related=manifest.edges.filter(e=>e.from===id||e.to===id);$('connections').innerHTML=related.map(e=>{const incoming=e.to===id,other=manifest.nodes.find(n=>n.id===(incoming?e.from:e.to));return `<button class="connection" data-node="${other.id}"><small>${incoming?'FROM':'TO'} · ${typeColor[e.type].toUpperCase()} · ${e.simulated?'SIMULATED':'EXPLAINED'}</small>${other.name} ${incoming?'←':'→'}<span>${e.label}</span></button>`;}).join('')||'<p class="fine">Explore its parent assembly and the gas or shaft lens.</p>';
 const src=SOURCES[n.source];$('part-source').href=src.url;$('part-source').textContent=src.title+' ↗';
 if($('components-dialog').open){$('components-dialog').close();if(matchMedia('(max-width:700px)').matches){const inspector=document.querySelector('.inspector');inspector.style.scrollMarginTop='16px';inspector.scrollIntoView({block:'start',behavior:'instant'});}}syncRepresentation();updateUI();
}
const physicalLensHelp={
 anatomy:'Select a part to read about it. Use Focus for a closer view.',
 shafts:'Follow the cyan and amber shafts. Each shaft connects parts that turn together.',
 gas:'Follow the markers from the intake through the engine. Their speed indicates relative flow.'
};
function setOverlay(value){overlay=value;shaftChoice='all';if(['control','services'].includes(value)&&!diagramNodeIds(manifest,value,circuit).has(selected)){const id=value==='control'?'controller':({fuel:'fuel.filter',oil:'oil.pressure',breather:'oil.breather',start:'starter',ignition:'ignition.exciter'})[circuit];select(id,{fromLesson:true});}document.querySelectorAll('button[data-overlay]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.overlay===value)));scene?.setOverlay(value);$('shaft-routes').hidden=value!=='shafts';$('shaft-inset').hidden=value!=='shafts'||kind==='helicopter';$('circuit-tools').hidden=value!=='services';relationKey='';
 $('lens-help').textContent=({...physicalLensHelp,control:'Select a node to distinguish demand, feedback, commands, energy and the mechanical response.',services:'Follow the numbered circuit. Dashed cards are aircraft-side boundaries; inspect engine hardware from a solid card.'})[value];
 $('scene-legend').innerHTML=value==='control'?'<span><i class="violet"></i>Information</span><span><i class="amber"></i>Fuel</span><span><i style="background:#e9b1db"></i>Actuation</span>':value==='services'?'<span><i class="green"></i>Electrical / service</span><span><i class="violet"></i>Health information</span>':value==='gas'?'<span><i class="amber"></i>Core gas path</span>'+(kind==='turbofan'?'<span><i></i>Bypass air</span>':''):`<span><i></i>${kind==='turbofan'?'HP · N2':'Ng shaft'}</span><span><i class="amber"></i>${kind==='turbofan'?'LP · N1':'Np → load'}</span>`;$('scene-legend').innerHTML+='<span class="motion-scale">Rotation 250× slower · schematic scale</span>';syncRepresentation();saveRoute();
}
function setPreset(value){preset=value;scene?.setPreset(value);if(!inspection){const open=presetCutaways[value];$('cutaway').setAttribute('aria-pressed',String(open));scene?.setCutaway(open);}document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===value)));syncRepresentation();saveRoute();}
const aircraftReferences={
 helicopter:{study:'turboshaft',name:'Airbus H175',note:'The H175 uses two PT6C-67E engines. Engine assembly opens the separate teaching model.'},
 turboprop:{study:'turboprop',name:'Dash 8-300',note:'The Dash 8-300 uses PW123-family engines. Engine assembly opens the separate teaching model.'},
 turbofan:{study:'turbofan',name:'Airbus A340-300',note:'The A340-300 has four CFM56-5C engines. The engine explorer uses a separate two-spool teaching model.'}
};
let aircraftStyle='drawn';
function syncAircraftStyle(diagram){
 const aircraft=!diagram&&preset==='aircraft',realistic=aircraft&&overlay==='anatomy'&&aircraftStyle==='realistic';
 const frame=$('realistic-aircraft'),reference=aircraftReferences[kind];
 $('aircraft-style').hidden=!aircraft;
 for(const button of $('aircraft-style').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.aircraftStyle===(realistic?'realistic':'drawn')));
 frame.hidden=!realistic;
 if(realistic&&frame.dataset.kind!==kind){
  frame.dataset.kind=kind;frame.title=reference.name+' realistic 3D view';
  frame.src='./studies/'+reference.study+'-study.html?embed=aircraft';
 }else if(frame.dataset.kind&&frame.dataset.kind!==kind){
  frame.removeAttribute('src');delete frame.dataset.kind;
 }
 $('scene-stage').classList.toggle('realistic-mode',realistic);
 $('canvas-host').hidden=diagram||realistic;
 $('cutaway').hidden=realistic;
 for(const id of ['orbit','zoom-in','zoom-out','camera-reset'])$(id).disabled=!realistic&&$('canvas-host').dataset.geometry!=='true';
 if(realistic){
  $('scene-title').textContent=reference.name;
  $('lens-help').textContent='Drag to orbit. Scroll or use + and − to zoom.';
  $('scene-kicker').textContent='WHOLE AIRCRAFT / REALISTIC';
  $('render-status').textContent='Interactive model';
  $('force-note').textContent=reference.note;
 }else {
  $('render-status').textContent=$('canvas-host').dataset.geometry==='true'?($('motion').checked?'Motion reduced':'Interactive model'):'2D schematic';
  if(!diagram)$('lens-help').textContent=physicalLensHelp[overlay];
  if(aircraft){
   $('scene-title').textContent=({helicopter:'Helicopter installation',turboprop:'Twin-engine turboprop installation',turbofan:'Twin-engine jet installation'})[kind];
   $('scene-kicker').textContent='WHOLE AIRCRAFT / SCHEMATIC';
   $('force-note').textContent=({helicopter:'Follow the teaching engine’s shaft power through the gearbox to the main and tail rotors.',turboprop:'Follow the highlighted teaching engine to its reduction gearbox and propeller.',turbofan:'Follow the highlighted teaching engine’s core and bypass air paths to the exhaust.'})[kind];
  }
 }
 return realistic;
}
function syncRepresentation(){const diagram=['control','services'].includes(overlay),physical=isPhysicalNode(manifest.nodes.find(n=>n.id===selected)),geometry=$('canvas-host').dataset.geometry==='true';$('diagram-host').hidden=!diagram;$('scene-stage').classList.toggle('diagram-mode',diagram);document.querySelector('.camera-tools').hidden=diagram;document.querySelector('.inspection-tools').hidden=diagram;document.querySelector('.part-actions').hidden=diagram;$('scene-legend').hidden=diagram;$('force-note').hidden=diagram||preset!=='aircraft';const node=manifest.nodes.find(n=>n.id===selected),recipeDef=manifest.recipes.find(r=>r.id===node?.recipe),canInspect=physical&&recipeDef&&(node.group!=='airframe'||['propeller','prop.hub'].includes(node.id));$('inspect-selected').disabled=!geometry||!canInspect;$('inspect-selected').textContent=canInspect?'Open '+recipeDef.name.toLowerCase():'No opening sequence';$('focus-part').disabled=!geometry||!physical;$('isolate').disabled=!geometry||!physical;$('scene-title').textContent=diagram?(overlay==='control'?(kind==='turboprop'?'Separate engine and propeller control loops.':'Demand, feedback and engine response.'):({fuel:'Fuel supply and metering.',oil:'Pressure supply, scavenge and return.',breather:'Air separation and recovered oil.',start:'Starting energy and command.',ignition:'Ignition energy to the igniter.'})[circuit]):manifest.title;if(diagram){$('shaft-inset').hidden=true;$('scene-kicker').textContent=overlay==='services'?'SERVICE CIRCUIT':'ENGINE CONTROL';}else $('scene-kicker').textContent=({aircraft:'WHOLE AIRCRAFT',installed:'ENGINE ASSEMBLY',section:'SHAFT SECTION'})[preset];const realistic=syncAircraftStyle(diagram);if(realistic){document.querySelector('.inspection-tools').hidden=true;document.querySelector('.part-actions').hidden=true;$('scene-legend').hidden=true;$('shaft-inset').hidden=true;}updateDiagram();}
function updateDiagram(){if(!['control','services'].includes(overlay))return;const sequence=activity==='walkthrough'&&!!workspacePlan?.sequence,key=[kind,overlay,circuit,selected,sequence].join(':');if(key===diagramKey)return;diagramKey=key;$('diagram-host').innerHTML=systemDiagramHTML(manifest,overlay,circuit,selected,{sequence});}
$('diagram-host').addEventListener('click',e=>{if(e.target.closest('#diagram-inspect')){navigate(()=>{setOverlay('anatomy');setPreset('installed');if(activity!=='walkthrough')showStudyPanel('component');scene?.focus();updateUI();});}const jump=e.target.closest('[data-circuit-jump]');if(jump)navigate(()=>{circuit=jump.dataset.circuitJump;$('service-circuit').value=circuit;scene?.setCircuit?.(circuit);setOverlay('services');select(manifest.circuits[circuit][0]);});});
$('motion').addEventListener('change',()=>{userMotionPreference=true;syncMotionControls();if($('scene-stage').classList.contains('colorfigures-mode'))$('render-status').textContent=$('motion').checked?'Motion reduced':'Interactive model';});
for(const [id,direction]of [['component-prev',-1],['component-next',1]])$(id).addEventListener('click',()=>navigate(()=>{const n=manifest.nodes.find(n=>n.id===selected),siblings=manifest.nodes.filter(p=>p.group===n.group),next=siblings[siblings.findIndex(p=>p.id===selected)+direction];if(next){showStudyPanel('component');select(next.id);}}));
function buildArchitecture(){lessonPause=null;workspacePlan=null;prediction.invalidate();checkpointReached=false;setInspection(0,false);presetCutaways={installed:true,section:true,aircraft:false};failed=false;browserGroup='';manifest=buildManifest(kind);runner=createPlantRunner(kind);inputs=plantDefaults(kind);selected=manifest.initial;history=[];sample=0;active=false;phase=0;scenario='increase';$('scene-event').hidden=true;lastFrame=null;paused=false;
 $('scene-title').textContent=manifest.title;$('component-search').value='';$('component-results').hidden=true;
 $('shaft-inset').innerHTML=`<span>TRANSVERSE SHAFT SECTION</span><svg viewBox="0 0 170 90" aria-label="Independent concentric shafts with radial clearance"><path d="M70 18A27 27 0 1 0 70 72" fill="none" stroke="#77cde1" stroke-width="9"/><circle cx="58" cy="45" r="11" fill="#e7af6c"/><path d="M65 22H105M69 45H105" stroke="#a1b6b5" fill="none"/><text x="111" y="25" fill="#77cde1">${kind==='turbofan'?'HP':'Ng'}</text><text x="111" y="48" fill="#e7af6c">${kind==='turbofan'?'LP':'Np'}</text></svg><small>Radial clearance exaggerated.<br>Separate shafts, separate speeds.</small>`;$('mobile-tree').innerHTML=treeHTML();$('scenario').innerHTML=scenarios[kind].map(([id,name])=>`<option value="${id}">${name}</option>`).join('');
 $('shaft-routes').innerHTML=`<button data-shaft="all">Both shafts</button>`+manifest.shafts.map(s=>`<button data-shaft="${s.id}">${s.name} →</button>`).join('')+'<button id="frame-route">Frame full route ↗</button>';
 document.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.kind===kind)));
 $('airspeed-field').hidden=kind==='helicopter';$('airspeed').min=kind==='turbofan'?'60':'45';$('airspeed').max=kind==='turbofan'?'160':'100';$('demand-label').textContent=kind==='helicopter'?'Collective / equivalent load':kind==='turboprop'?'Requested shaft torque':'Thrust request';
 $('speed-chart-title').textContent=kind==='turbofan'?'LP / fan speed and N1 reference · %':'Power-shaft speed and reference · %';$('speed-legend').textContent=kind==='turbofan'?'N1':'Np';
 scene?.load(manifest);$('frame-route').disabled=$('canvas-host').dataset.geometry!=='true';$('isolate').setAttribute('aria-pressed','false');$('cutaway').setAttribute('aria-pressed','true');scene?.setCutaway(true);scene?.setIsolated(false);
 buildLearning();setOverlay('anatomy');setPreset('installed');select(selected);syncControls();setPaused(false);addSample(runner.state,observePlant(kind,runner.state,inputs));updateUI();
}
function syncControls(){$('demand').value=Math.round(inputs.demand*100);$('ceiling').value=Math.round(inputs.fuelLimit*100);$('ambient').value=inputs.ambientT;$('demand-out').textContent=Math.round(inputs.demand*100)+'%';$('ceiling-out').textContent=Math.round(inputs.fuelLimit*100)+'%';$('ambient-out').textContent=inputs.ambientT+' K';$('airspeed').value=inputs.airspeed;$('airspeed-out').textContent=inputs.airspeed+' m/s';}
function setPaused(value){paused=value;$('pause').setAttribute('aria-pressed',String(value));$('pause').textContent=value?'Resume':'Pause';lastFrame=null;}
function setInspection(value,resume=true){const lessonHoldsPause=lessonPause!==null&&activity==='walkthrough';const nextState=transitionInspection({amount:inspection,paused:lessonHoldsPause?lessonPause:paused,pausedBeforeInspection},value,resume),next=nextState.amount;pausedBeforeInspection=nextState.pausedBeforeInspection;inspection=next;setPaused(lessonHoldsPause||nextState.paused);
 $('inspection').value=String(Math.round(next*100));const presentation=inspectionPresentation(manifest,recipe,next);$('inspection').setAttribute('aria-valuetext',presentation.aria);$('inspection-output').textContent=presentation.label;$('inspection-reset').disabled=!next;
 $('inspection-note').textContent=presentation.note;
 $('pause').disabled=next>0||lessonHoldsPause;$('cutaway').disabled=next>0||$('canvas-host').dataset.geometry!=='true';scene?.setInspection?.(next);
}
function resetTrial(){prediction.invalidate();checkpointReached=false;setInspection(0,false);failed=false;runner.reset();inputs=plantDefaults(kind);active=false;history=[];sample=0;phase=0;lastFrame=null;syncControls();setPaused(false);$('scene-event').hidden=true;scene?.setEventHighlight?.(null);addSample(runner.state,observePlant(kind,runner.state,inputs));updateUI();}
function runTrial({still=false}={}){const choice=prediction.choice;showStudyPanel('experiment');lessonPlaying=false;$('lesson-play').textContent='Play walkthrough';$('lesson-play').setAttribute('aria-pressed','false');resetTrial();if(choice!==null)prediction.choose(kind,choice);scenario=$('scenario').value;Object.assign(inputs,trialInputs(kind,scenario));prediction.start({kind,scenario,inputs});active=true;syncControls();$('scene-event').hidden=false;setOverlay('control');const first=lessonSteps(kind,scenario,observePlant(kind,runner.state,inputs))[0];select(first.node);scene?.setEventHighlight?.(first.node);if(still){runner.advance(PREDICTION_CHECKPOINT,inputs,(s,d)=>{sample++;if(sample%12===0)addSample(s,d);});checkpointReached=true;setPaused(true);}updateUI();if(!still)$('workbench').scrollIntoView({block:'start',behavior:'instant'});document.querySelector('.inspector').scrollTop=0;}
function updatePrediction(d){
 const key=kind+':'+scenario,options=$('prediction-options');
 if(predictionRenderKey!==key){$('prediction-question').textContent=kind==='turboprop'?'At 30 seconds, does normal speed prove the torque request is met?':'At 30 seconds, will the governed speed reach its request?';options.innerHTML=predictionChoices(kind).map(([value,label])=>`<label><input type="radio" name="trial-prediction" value="${value}"><span>${label}</span></label>`).join('');predictionRenderKey=key;}
 const result=prediction.inspect({kind,scenario,inputs},runner.state,d);
 options.disabled=prediction.running;
 for(const input of options.querySelectorAll('input'))input.checked=input.value===prediction.choice;
 $('prediction-result').hidden=!result;
 const feedback=result?(!result.atCheckpoint?'Current observation. Inspect the 30 s checkpoint again to compare your prediction.':result.correct===null?'Compare the observation with your expectation.':result.correct?'Your prediction matches this checkpoint.':'The observation differs from your prediction.') :prediction.running?'Observe the response. The trial pauses at 30 seconds.':prediction.choice?'Prediction selected. Run the trial or inspect the checkpoint.':'Choose a prediction if you want, or go straight to the observation.';
 if($('prediction-feedback').textContent!==feedback)$('prediction-feedback').textContent=feedback;
 if(result){$('prediction-time').textContent=`Observed at ${result.time.toFixed(1)} s`;$('prediction-outcome').textContent=result.title;$('prediction-readings').replaceChildren(...result.readings.map(row=>{const line=document.createElement('div'),term=document.createElement('dt'),value=document.createElement('dd');term.textContent=row.name;value.textContent=row.actual+' · '+(row.name==='Active limit'?row.target:'target '+row.target);line.append(term,value);return line;}));$('prediction-explanation').textContent=result.explanation;$('prediction-bands').textContent=result.bands+(result.balanced?' Both shaft torque balances are within 1% of their driving torque.':' Shaft acceleration is still present; this is a transient checkpoint.');}
 $('prediction-retry').hidden=!prediction.running;
}
function addSample(s,d){history.push({t:s.t,speed:d.np,reference:d.speedReference,drive:d.qPower,load:d.qLoad+d.lossQ});history=history.filter(p=>p.t>=s.t-30);}
function chart(id,keys,min,max,unit){const now=runner.state.t;let h='';for(let i=0;i<4;i++){const y=12+i*34,v=max-(max-min)*i/3;h+=`<line x1="45" x2="580" y1="${y}" y2="${y}" stroke="#414248" stroke-dasharray="3 5"/><text x="36" y="${y+3}" text-anchor="end">${unit==='%'?(v*100).toFixed(0):v.toFixed(0)}</text>`;}
 for(let i=0;i<4;i++)h+=`<text x="${45+i*178}" y="138" text-anchor="middle">−${30-i*10}s</text>`;
 keys.forEach((key,j)=>{const p=history.map((p,i)=>`${i?'L':'M'}${(45+(p.t-now+30)/30*535).toFixed(2)},${(12+(max-p[key])/(max-min)*102).toFixed(2)}`).join('');h+=`<path d="${p}" fill="none" stroke="${j?'#91a09b':unit==='%'?'#77cde1':'#e7af6c'}" stroke-width="2" ${j?'stroke-dasharray="5 4"':''}/>`;});
 if(active&&now<=30){const x=45+(30-now)/30*535;h+=`<line x1="${x}" x2="${x}" y1="10" y2="115" stroke="#bd9d72" stroke-width="1"/><text x="${x}" y="9" text-anchor="middle">input</text>`;}
 $(id).innerHTML=h;
}
function updateStory(d){const steps=lessonSteps(kind,scenario,d),next=phaseFor(kind,scenario,runner.state,d,active);if(next!==phase){phase=next;scene?.setEventHighlight?.(active?steps[phase].node:null);}
 $('lesson-title').textContent=scenarios[kind].find(x=>x[0]===scenario)[1]+'.';$('trial-time').textContent=active?'t + '+runner.state.t.toFixed(1)+' s':paused?'PAUSED':'READY';
 const key=kind+':'+scenario;if(chainKey!==key){$('guided-trial').append($('current-step-story'));$('causal-chain').innerHTML=steps.map((s,i)=>`<div class="causal-step" data-step="${i}"><button data-node="${s.node}" aria-label="Locate step ${i+1}: ${s.short}"><span>0${i+1}</span><strong>${s.short}</strong></button></div>`).join('');chainKey=key;}
 for(const row of $('causal-chain').children){const current=Number(row.dataset.step)===phase;row.classList.toggle('current',current);if(current)row.firstElementChild.setAttribute('aria-current','step');else row.firstElementChild.removeAttribute('aria-current');if(current&&$('current-step-story').parentElement!==row)row.append($('current-step-story'));}
 const step=steps[phase];$('story-title').textContent=step.title;$('story-copy').textContent=step.body;$('story-locate').dataset.node=step.node;
 const s=runner.state,tail=kind==='turboprop'?`pitch ${d.bladeAngle.toFixed(1)}° · torque error ${d.controlError.toFixed(1)} N·m`:kind==='turbofan'?`N1 ref ${(d.speedReference*100).toFixed(1)}% · ${d.thrust.toFixed(0)} N thrust estimate`:`Δ torque ${d.netP.toFixed(1)} N·m · ${(d.thrust/1000).toFixed(1)} kN ideal-hover estimate`;
 $('story-values').textContent=`${kind==='turbofan'?'N1':'Np'} ${(d.np*100).toFixed(1)}% · fuel ${s.fuel.toFixed(4)} kg/s · ${tail}`;
 $('trial-status').textContent=inspection?'Inspection · running model paused':paused?'Model paused':d.limit!=='None'?d.limit+' active':active?nearGovernedEquilibrium(kind,d)?'Near governed equilibrium':'Transient response':nearGovernedEquilibrium(kind,d)?'Settled / free exploration':'Free exploration · transient';
 $('event-label').textContent=scenario==='accessory'?'Accessory extraction +30 kW':kind==='helicopter'?`Collective equivalent 35 → ${Math.round(inputs.demand*100)}%`:kind==='turboprop'?`Torque request 288 → ${(800*inputs.demand+8).toFixed(0)} N·m`:`N1 reference 81 → ${(d.speedReference*100).toFixed(0)}%`;
}
function updateUI(){if(!runner)return;$('return-view').disabled=$('canvas-host').dataset.focused!=='true';const s=runner.state,d=observePlant(kind,s,inputs),n=manifest.nodes.find(n=>n.id===selected);if(n)$('signal-value').textContent=nodeValue(n,s,d,inputs);
 $('scene-values').innerHTML=`<span><small>${kind==='turbofan'?'LP SHAFT · N1':'POWER SHAFT · NP'}</small><b>${(d.np*100).toFixed(1)}%</b></span><span><small>${kind==='turbofan'?'HP SHAFT · N2':'GAS GENERATOR · NG'}</small><b>${(d.ng*100).toFixed(1)}%</b></span><span><small>ACTUAL FUEL</small><b>${(s.fuel*1000).toFixed(1)} g/s</b></span><span><small>${kind==='turbofan'?'THRUST ESTIMATE':kind==='turboprop'?'PROP THRUST EST.':'LOAD POWER'}</small><b>${kind==='helicopter'?(d.outputW/1000).toFixed(0)+' kW':d.thrust.toFixed(0)+' N'}</b></span>`;
 if(overlay==='gas')$('scene-values').innerHTML=`<span><small>CORE AIR MASS FLOW</small><b>${d.air.toFixed(2)} kg/s</b></span><span><small>COMPRESSOR EXIT · T3</small><b>${d.t3.toFixed(0)} K</b></span><span><small>CALCULATED T4</small><b>${d.t4.toFixed(0)} K</b></span><span><small>${kind==='turbofan'?'BYPASS MASS FLOW':'GAS EXIT · T6'}</small><b>${kind==='turbofan'?d.bypass.toFixed(2)+' kg/s':d.t6.toFixed(0)+' K'}</b></span>`;
 $('workbench').dataset.state=JSON.stringify(activity==='walkthrough'&&workspacePlan?.sequence?{kind,mode:'explanatory-sequence',lesson:learningPath,stage:lessonStep+1,paused}:{kind,mode:'synthetic-running-model',time:s.t,ng:d.ng,np:d.np,reference:d.speedReference,fuel:s.fuel,command:d.command,torque:d.qPower,load:d.qLoad,limit:d.limit,beta:s.beta,pitch:d.bladeAngle,thrust:d.thrust,phase,paused});
 updateRelations(d);updateDiagram();updateStory(d);updatePrediction(d);updateLessonWorkspace(d);if($('speed-chart').closest('details').open){const speedMin=Math.min(kind==='turbofan'?.6:.8,...history.map(p=>Math.floor(Math.min(p.speed,p.reference)*10)/10-.02));const speedMax=Math.max(1.15,...history.map(p=>Math.ceil(Math.max(p.speed,p.reference)*10)/10+.02));chart('speed-chart',['speed','reference'],speedMin,speedMax,'%');const max=Math.max(600,Math.ceil(Math.max(...history.map(p=>Math.max(p.drive,p.load)))/200)*200);chart('torque-chart',['drive','load'],0,max,'N·m');}
}
async function boot(){if(booting)return;booting=true;const cameraIds=['focus-part','return-view','orbit','zoom-in','zoom-out','camera-reset','cutaway','isolate','frame-route'];for(const id of cameraIds)$(id).disabled=true;let geometry=false;
 try{if(params.get('render')==='schematic')throw new Error('Schematic mode selected');const {createAtlasRenderer}=await import('./renderer.js');
  scene=createAtlasRenderer($('canvas-host'),manifest,inspectSceneComponent);if(!userMotionPreference){$('motion').checked=true;syncMotionControls();}$('render-status').textContent=$('motion').checked?'Motion reduced':'Interactive model';$('scene-stage').classList.add('colorfigures-mode');
  geometry=true;
 }catch(error){$('canvas-host').replaceChildren();const {createSchematic}=await import('./schematic.js');scene=createSchematic($('canvas-host'),manifest,inspectSceneComponent);$('scene-stage').classList.add('schematic-mode');$('render-status').textContent='2D schematic';if(params.get('render')!=='schematic')console.warn('Geometry renderer unavailable; the semantic learning model remains usable.',error.message);}
 $('canvas-host').dataset.geometry=String(geometry);scene.select(selected);scene.setOverlay(overlay);scene.setPreset(preset);scene.setCutaway?.(presetCutaways[preset]);scene.setRecipe?.(recipe);scene.setInspection?.(inspection);scene.setCircuit?.(circuit);scene.setQuality?.($('quality').value);$('inspection').disabled=!geometry;$('inspect-selected').disabled=!geometry;$('inspection-recipe').disabled=!geometry;$('quality').disabled=!geometry;if(overlay==='shafts')scene.traceShaft(shaftChoice);if(geometry)for(const id of cameraIds)$(id).disabled=id==='return-view';if(inspection)$('cutaway').disabled=true;booting=false;syncRepresentation();
}
function inspectComponent(id){navigate(()=>{showStudyPanel('component');select(id);});}
function inspectSceneComponent(id){if(activity==='walkthrough')navigate(()=>locateLessonPart(id));else inspectComponent(id);}
function revealModel(){if(matchMedia('(max-width:700px)').matches)document.querySelector('.scene-stage').scrollIntoView({block:'start',behavior:'instant'});}
document.addEventListener('click',e=>{if(e.target.closest('#frame-route')){scene?.focusRoute?.();return;}const node=e.target.closest('[data-node]');if(node){const experimentStep=Boolean(e.target.closest('#story-locate,.causal-chain'));if(experimentStep){navigate(()=>select(node.dataset.node));revealModel();}else if(activity==='walkthrough'&&e.target.closest('#diagram-host,#relation-panel,#canvas-host'))inspectSceneComponent(node.dataset.node);else inspectComponent(node.dataset.node);return;}const shaft=e.target.closest('[data-shaft]');if(shaft){setOverlay('shafts');shaftChoice=shaft.dataset.shaft;const s=manifest.shafts.find(s=>s.id===shaftChoice);if(s)select(s.id==='hp'?'hp.shaft':s.id==='lp'?'lp.shaft':s.id==='gg'?'gg.shaft':'power.shaft');scene?.traceShaft(shaftChoice);if(s)$('lens-help').textContent=s.route.map(id=>manifest.nodes.find(n=>n.id===id).name).join(' → ');}});
function changeKind(value){
 if(value===kind)return;
 const concept=manifest.nodes.find(n=>n.id===selected)?.concept,previousOverlay=overlay,previousPreset=preset,previousCircuit=circuit,previousPath=learningPath,previousStep=lessonStep,previousPart=paths.find(p=>p.id===learningPath)?.steps[lessonStep][0],previousPaused=lessonPause??(inspection>0?pausedBeforeInspection:paused);
 kind=value;const q=new URLSearchParams(location.search);q.set('engine',kind);historyReplace(q);buildArchitecture();setPaused(previousPaused);
 const equivalent=manifest.nodes.find(n=>n.concept===concept);if(equivalent)select(equivalent.id);
 if(activity==='walkthrough'){
  const compared=compareLesson(paths,previousPath,previousStep,previousPart);learningPath=compared.path;lessonStep=compared.step;$('learning-path').value=learningPath;showLesson(true);
  $('lesson-context-note').textContent=(compared.partPreserved?'The same topic and matching part are selected.':compared.preserved?'The same topic is selected. The previous part is absent here, so an available stage is shown.':'That topic is specific to the previous architecture; this architecture starts with its gas path.')+' The model starts at this architecture’s own running baseline.';
 }else{circuit=previousCircuit;$('service-circuit').value=circuit;scene?.setCircuit?.(circuit);setOverlay(previousOverlay);setPreset(previousPreset);}
 $('workbench').scrollIntoView({block:'start',behavior:'instant'});
}
for(const b of document.querySelectorAll('[data-kind]'))b.addEventListener('click',()=>navigate(()=>changeKind(b.dataset.kind)));
for(const b of document.querySelectorAll('button[data-overlay]'))b.addEventListener('click',()=>navigate(()=>setOverlay(b.dataset.overlay)));for(const b of document.querySelectorAll('[data-preset]'))b.addEventListener('click',()=>navigate(()=>setPreset(b.dataset.preset)));
$('focus-part').addEventListener('click',()=>{
 const node=manifest.nodes.find(n=>n.id===selected);
 if(kind==='helicopter'&&preset==='aircraft'&&overlay==='anatomy'&&!inspection&&!presetCutaways.aircraft&&node?.group!=='airframe')$('cutaway').click();
 scene?.focus();revealModel();
});$('return-view').addEventListener('click',()=>{scene?.returnView();revealModel();});function aircraftCamera(action,fallback){
 const frame=$('realistic-aircraft');
 if(frame.hidden)fallback();
 else frame.contentWindow.postMessage({type:'engine-anatomy-aircraft-camera',action},location.origin);
}
$('aircraft-style').addEventListener('click',event=>{
 const button=event.target.closest('[data-aircraft-style]');
 if(button)navigate(()=>{
  aircraftStyle=button.dataset.aircraftStyle;
  if(aircraftStyle==='realistic'&&overlay!=='anatomy')setOverlay('anatomy');
  else syncRepresentation();
 });
});
$('orbit').addEventListener('click',()=>aircraftCamera('orbit',()=>scene?.orbit(-Math.PI/8)));
$('zoom-in').addEventListener('click',()=>aircraftCamera('in',()=>scene?.zoom(1.25)));
$('zoom-out').addEventListener('click',()=>aircraftCamera('out',()=>scene?.zoom(.8)));
$('camera-reset').addEventListener('click',()=>aircraftCamera('reset',()=>scene?.resetCamera()));
for(const [id,method]of [['isolate','setIsolated'],['cutaway','setCutaway']])$(id).addEventListener('click',()=>{const v=$(id).getAttribute('aria-pressed')!=='true';$(id).setAttribute('aria-pressed',String(v));scene?.[method](v);if(id==='cutaway')presetCutaways[preset]=v;if(id==='isolate')revealModel();});
$('scenario').addEventListener('change',()=>{prediction.invalidate();scenario=$('scenario').value;active=false;phase=0;scene?.setEventHighlight?.(null);$('scene-event').hidden=true;updateUI();});$('run-trial').addEventListener('click',()=>runTrial());$('pause').addEventListener('click',()=>{setPaused(!paused);updateUI();});$('reset').addEventListener('click',resetTrial);
$('prediction-options').addEventListener('change',event=>{if(event.target.name==='trial-prediction'){prediction.choose(kind,event.target.value);updateUI();}});
$('inspect-checkpoint').addEventListener('click',()=>runTrial({still:true}));
$('prediction-retry').addEventListener('click',()=>{resetTrial();$('prediction-options').querySelector('input').focus();});
for(const [id,key,scale]of [['demand','demand',.01],['ceiling','fuelLimit',.01],['ambient','ambientT',1],['airspeed','airspeed',1]])$(id).addEventListener('input',e=>{prediction.invalidate();inputs[key]=Number(e.target.value)*scale;active=false;phase=0;$('scene-event').hidden=true;scene?.setEventHighlight?.(null);syncControls();updateUI();});
$('inspection').addEventListener('input',e=>{setInspection(Number(e.target.value)/100);updateUI();});$('inspection-reset').addEventListener('click',()=>{setInspection(0);updateUI();});
$('components-open').addEventListener('click',()=>$('components-dialog').showModal());$('components-close').addEventListener('click',()=>$('components-dialog').close());$('sources-open').addEventListener('click',()=>$('sources-dialog').showModal());$('model-open').addEventListener('click',()=>$('sources-dialog').showModal());$('sources-close').addEventListener('click',()=>$('sources-dialog').close());
$('source-list').innerHTML=Object.values(SOURCES).map(s=>`<div class="source-item"><a href="${s.url}" target="_blank" rel="noreferrer">${s.title} ↗</a><small>${s.scope}</small></div>`).join('');
for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
document.addEventListener('visibilitychange',()=>{lastFrame=null;if(document.hidden)stopWalkthrough();});
$('canvas-host').addEventListener('webglcontextlost',e=>{e.preventDefault();scene?.dispose();scene=null;params.set('render','schematic');booting=false;boot();},{capture:true,once:true});

$('assembly-groups').addEventListener('click',e=>{const b=e.target.closest('[data-group-choice]');if(!b)return;const n=manifest.nodes.find(n=>n.group===b.dataset.groupChoice);if(n)inspectComponent(n.id);});
$('component-choice').addEventListener('change',e=>{navigate(()=>{showStudyPanel('component');select(e.target.value);});});
$('component-search').addEventListener('input',e=>{const q=e.target.value.trim().toLocaleLowerCase(),results=$('component-results');results.hidden=!q;if(!q){$('component-search-status').textContent='';return;}const terms=q.split(/\s+/),matches=manifest.nodes.filter(n=>terms.every(term=>(n.name+' '+n.assembly+' '+groupNames[n.group]+' '+n.explanation).toLocaleLowerCase().includes(term)));$('component-search-status').textContent=matches.length+' matching component'+(matches.length===1?'':'s');results.replaceChildren();for(const n of matches){const b=document.createElement('button');b.type='button';b.dataset.node=n.id;b.textContent=n.name+' · '+n.assembly;results.append(b);}if(!matches.length){const p=document.createElement('p');p.textContent='No matching components.';results.append(p);}});
$('component-results').addEventListener('click',e=>{if(e.target.closest('[data-node]')){$('component-results').hidden=true;$('component-search').value='';$('component-choice').focus();}});
$('component-results').addEventListener('keydown',e=>{if(e.key==='Escape'){$('component-results').hidden=true;$('component-search').focus();return;}const buttons=[...$('component-results').querySelectorAll('button')],index=buttons.indexOf(document.activeElement);let next;if(e.key==='ArrowDown')next=Math.min(buttons.length-1,index+1);else if(e.key==='ArrowUp')next=Math.max(0,index-1);else if(e.key==='Home')next=0;else if(e.key==='End')next=buttons.length-1;if(next!==undefined){e.preventDefault();buttons[next]?.focus();}});
$('component-search').addEventListener('keydown',e=>{if(e.key==='Escape'){$('component-results').hidden=true;}else if(['ArrowDown','Enter'].includes(e.key)&&!$('component-results').hidden){const first=$('component-results').querySelector('button');if(first){e.preventDefault();if(e.key==='Enter')first.click();else first.focus();}}});
document.addEventListener('click',e=>{if(!e.target.closest('.component-search'))$('component-results').hidden=true;});
const narrowQuery=matchMedia('(max-width:900px)');function positionTrialControls(){const actions=document.querySelector('.part-actions'),camera=document.querySelector('.camera-tools');if(narrowQuery.matches){$('mobile-trial-slot').append($('trial-controls'));camera.prepend(actions);}else{$('guided-trial').insertBefore($('trial-controls'),$('causal-chain'));$('scene-stage').insertBefore(actions,$('canvas-host'));}}narrowQuery.addEventListener('change',positionTrialControls);positionTrialControls();


$('start-learning').addEventListener('click',()=>{navigate(()=>{setInspection(0);learningPath='gas-path';lessonStep=0;$('learning-path').value=learningPath;showStudyPanel('walkthrough');});$('workbench').scrollIntoView({block:'start',behavior:'instant'});$('learning-path').focus({preventScroll:true});});
function syncWalkthroughControls(){const count=paths.find(p=>p.id===learningPath)?.steps.length||0,complete=count>0&&lessonStep===count-1,reduced=$('motion').checked;$('lesson-play').textContent=lessonPlaying?'Pause walkthrough':complete?'Replay walkthrough':'Play walkthrough';$('lesson-play').setAttribute('aria-pressed',String(lessonPlaying));$('lesson-play').disabled=reduced;$('lesson-playback-note').hidden=!reduced;$('lesson-play').title=reduced?'Reduced motion is on. Choose a named step or use Previous and Next.':'Advance through the named steps';}
function stopWalkthrough(){lessonPlaying=false;syncWalkthroughControls();}
function syncMotionControls(){if($('motion').checked)stopWalkthrough();else syncWalkthroughControls();}
function advanceWalkthrough(now){if(!lessonPlaying||document.hidden||$('motion').checked)return;const lesson=paths.find(p=>p.id===learningPath);if(!lesson)return;const words=lesson.steps[lessonStep][2].trim().split(/\s+/).length,hold=Math.max(6000,words*250);if(now-lastLesson<hold)return;lastLesson=now;if(lessonStep<lesson.steps.length-1){lessonStep++;showLesson(true);}else stopWalkthrough();}

function releaseLessonPause(){if(lessonPause===null)return;const restore=lessonPause;lessonPause=null;if(inspection>0){pausedBeforeInspection=restore;setPaused(true);}else setPaused(restore);}
function showStudyPanel(panel){if(panel!=='walkthrough'){stopWalkthrough();releaseLessonPause();$('pause').disabled=inspection>0;}activity=panel;$('workbench').dataset.activity=panel;for(const b of document.querySelectorAll('[data-study]'))b.setAttribute('aria-pressed',String(b.dataset.study===panel));$('selected-component').hidden=panel!=='component';$('mechanism-panel').hidden=panel!=='walkthrough';$('guided-trial').hidden=panel!=='experiment';$('mobile-trial-slot').hidden=panel!=='experiment';$('model-input-panel').hidden=panel!=='experiment';$('model-plot-panel').hidden=panel!=='experiment';syncLessonVisibility();if(panel==='walkthrough'&&paths.length)showLesson(true);saveRoute();updateUI();}
 for(const b of document.querySelectorAll('[data-study]'))b.addEventListener('click',()=>navigate(()=>showStudyPanel(b.dataset.study)));document.querySelector('.trial-jump').addEventListener('click',()=>navigate(()=>showStudyPanel('experiment')));
 function historyReplace(q){window.history.replaceState(null,'','?'+q+location.hash);}
function saveRoute(){const q=new URLSearchParams(location.search);q.set('engine',kind);q.set('component',selected);q.set('lens',overlay);q.set('view',preset);if(aircraftStyle==='realistic')q.set('aircraftStyle',aircraftStyle);else q.delete('aircraftStyle');q.set('activity',activity);if(overlay==='services')q.set('circuit',circuit);else q.delete('circuit');if(activity==='walkthrough'){q.set('lesson',learningPath);q.set('step',String(lessonStep));}else{q.delete('lesson');q.delete('step');}historyReplace(q);syncStudyLinks(q);}
function navigate(action){const before=location.href;action();saveRoute();const after=location.href;if(before!==after){window.history.replaceState(null,'',before);window.history.pushState(null,'',after);}}
function applyRoute(q){aircraftStyle=q.get('aircraftStyle')==='realistic'?'realistic':'drawn';const targetKind=['helicopter','turboprop','turbofan'].includes(q.get('engine'))?q.get('engine'):kind;if(targetKind!==kind){const restorePause=lessonPause??(inspection>0?pausedBeforeInspection:paused);kind=targetKind;buildArchitecture();setPaused(restorePause);}if(manifest.nodes.some(n=>n.id===q.get('component')))select(q.get('component'));if(manifest.circuits[q.get('circuit')]){circuit=q.get('circuit');$('service-circuit').value=circuit;scene?.setCircuit?.(circuit);}if(['anatomy','shafts','gas','control','services'].includes(q.get('lens')))setOverlay(q.get('lens'));if(['aircraft','installed','section'].includes(q.get('view')))setPreset(q.get('view'));if(paths.some(p=>p.id===q.get('lesson'))){learningPath=q.get('lesson');$('learning-path').value=learningPath;lessonStep=Math.max(0,Math.min(paths.find(p=>p.id===learningPath).steps.length-1,Number(q.get('step'))||0));}if(['component','walkthrough','experiment'].includes(q.get('activity')))showStudyPanel(q.get('activity'));saveRoute();}
window.addEventListener('popstate',()=>applyRoute(new URLSearchParams(location.search)));

function buildLearning(){paths=learningPaths(manifest);const initial=resetLearning(manifest,paths,learningPath);learningPath=initial.path;lessonStep=initial.step;lessonPlaying=false;recipe=initial.recipe;relationKey='';$('learning-path').innerHTML=LEARNING_AREAS.map(area=>`<optgroup label="${area.name}">${area.paths.map(id=>paths.find(p=>p.id===id)).filter(Boolean).map(p=>`<option value="${p.id}">${p.title}</option>`).join('')}</optgroup>`).join('');$('learning-path').value=learningPath;$('inspection-recipe').innerHTML=manifest.recipes.map(r=>`<option value="${r.id}">${r.name}</option>`).join('');$('inspection-recipe').value=recipe;setInspection(0,false);$('lesson-context-note').textContent='';$('lesson-play').textContent='Play walkthrough';$('lesson-play').setAttribute('aria-pressed','false');showLesson(false);}
function showLesson(locate){
 const resolved=resolveLesson(paths,learningPath,lessonStep);learningPath=resolved.path;lessonStep=resolved.step;const lesson=resolved.lesson,step=lesson.steps[lessonStep];workspacePlan=lessonPlan(manifest,lesson,lessonStep);
 $('lesson-step-title').textContent=step[1];$('lesson-step-body').textContent=step[2];$('lesson-progress').textContent='Step '+(lessonStep+1)+' of '+lesson.steps.length;$('lesson-back').disabled=lessonStep===0;$('lesson-next').disabled=lessonStep===lesson.steps.length-1;
 const rail=$('lesson-step-list'),railKey=kind+':'+lesson.id;if(rail.dataset.lesson!==railKey){rail.dataset.lesson=railKey;rail.innerHTML=lesson.steps.map((s,i)=>`<button data-lesson-step="${i}" aria-current="${i===lessonStep?'step':'false'}"><span aria-hidden="true">${i+1}</span><strong>${s[1]}</strong></button>`).join('');}for(const button of rail.querySelectorAll('[data-lesson-step]'))button.setAttribute('aria-current',Number(button.dataset.lessonStep)===lessonStep?'step':'false');syncWalkthroughControls();
 $('lesson-scope').textContent=workspacePlan.sequence?'This is an explanatory sequence. The running model is held, its readings are hidden, and no startup or coast-down calculation is performed.':workspacePlan.qualitative?'Trace and inspect the connected equipment. Read each observation’s stated basis; unmodeled service or health behavior is not inferred from moving parts.':'The observations and geometry share the synthetic running model. Freeze it, advance a fixed interval, or compare the same topic in another architecture.';
 $('lesson-source').href=workspacePlan.source.url;$('lesson-source').textContent=workspacePlan.source.title+' ↗';$('lesson-compare-kind').value=kind;$('lesson-experiment').hidden=!workspacePlan.experiment;
 $('lesson-action-status').textContent='';
 if(locate){
  active=false;$('scene-event').hidden=true;scene?.setEventHighlight?.(null);
  if(workspacePlan.sequence){if(lessonPause===null)lessonPause=inspection>0?pausedBeforeInspection:paused;setPaused(true);$('pause').disabled=true;}else{releaseLessonPause();$('pause').disabled=inspection>0;}
  if(workspacePlan.circuit){circuit=workspacePlan.circuit;$('service-circuit').value=circuit;scene?.setCircuit?.(circuit);}
  setOverlay(workspacePlan.lens);setPreset(workspacePlan.preset);select(step[0],{fromLesson:true});
  if(workspacePlan.recipe){recipe=workspacePlan.recipe.id;$('inspection-recipe').value=recipe;scene?.setRecipe?.(recipe);setInspection(inspection);}
  if(workspacePlan.shaft){shaftChoice=workspacePlan.shaft;scene?.traceShaft?.(shaftChoice);}
  scene?.setEventHighlight?.(step[0]);relationKey='';
 }
 syncLessonVisibility();updateUI();
}
function syncLessonVisibility(){
 const visible=activity==='walkthrough',sequence=visible&&!!workspacePlan?.sequence;
 $('lesson-observation').hidden=!visible;$('scene-values').hidden=sequence;
 $('workbench').dataset.observationMode=sequence?'explanatory-sequence':'synthetic-running-model';
 if(sequence){$('signal-value').textContent='Not calculated during this explanatory sequence';$('relation-panel').hidden=true;}
}
const learningText=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function updateLessonWorkspace(d){
 syncLessonVisibility();if(activity!=='walkthrough'||!workspacePlan)return;
 const n=manifest.nodes.find(n=>n.id===selected),plan={...workspacePlan,selected},def=manifest.recipes.find(r=>r.id===n.recipe),canInspect=isPhysicalNode(n)&&def&&(n.group!=='airframe'||['propeller','prop.hub'].includes(n.id));
 $('lesson-observation-mode').textContent=plan.sequence?'EXPLANATORY SEQUENCE':plan.qualitative?'INSPECT · TRACE · COMPARE':'INSPECT · STEP · COMPARE';$('lesson-observation-title').textContent=n.name;$('lesson-look').textContent=plan.look;
 $('lesson-selected-copy').hidden=selected===workspacePlan.selected;$('lesson-selected-copy').textContent=n.explanation;$('lesson-recenter').hidden=selected===workspacePlan.selected;
 $('lesson-freeze').hidden=!plan.supportsTime;$('lesson-freeze').disabled=inspection>0||plan.sequence;$('lesson-freeze').textContent=paused?($('motion').checked?'Run readings · motion reduced':'Run the model'):'Freeze the model';$('lesson-freeze').setAttribute('aria-pressed',String(paused));
 $('lesson-motion-step').hidden=!plan.supportsTime;$('lesson-motion-step').disabled=inspection>0||plan.sequence;$('lesson-motion-step').textContent=plan.motion;
 $('lesson-current-state').textContent=plan.sequence?'Stage '+(plan.index+1)+' · no numerical sequence':plan.supportsTime?(paused?'Paused checkpoint':'Running')+' · t = '+runner.state.t.toFixed(1)+' s · synthetic model':inspection?'Static assembly inspection':'Connections and construction · no service or fault simulation';
 $('lesson-assembly').hidden=!canInspect;
 if(canInspect){$('lesson-open-first').textContent=def.stages[0];$('lesson-open-second').textContent=def.stages[1];for(const [id,amount]of [['lesson-assembled',0],['lesson-open-first',.5],['lesson-open-second',1]]){$(id).setAttribute('aria-pressed',String(inspection===amount&&recipe===def.id));$(id).disabled=$('canvas-host').dataset.geometry!=='true';}}
 $('lesson-evidence').innerHTML=lessonEvidence(manifest,plan,runner.state,d,inputs).map(item=>`<div><dt>${learningText(item.name)}</dt><dd>${learningText(item.value)}<small>${learningText(item.note)}</small></dd></div>`).join('');
 const key=kind+':'+selected;if(key!==lessonConnectionsKey){lessonConnectionsKey=key;const edges=manifest.edges.filter(e=>e.from===selected||e.to===selected);$('lesson-connections').innerHTML=edges.map(e=>{const other=manifest.nodes.find(p=>p.id===(e.from===selected?e.to:e.from));return `<button data-lesson-node="${other.id}"><span>${e.from===selected?'To':'From'} ${learningText(other.name)}</span><small>${typeColor[e.type]} · ${e.simulated?'modeled connection':'explanatory connection'} · ${learningText(e.label)}</small></button>`;}).join('')||'<p class="fine">Use the named assembly positions to inspect how this part fits.</p>';}
 const source=SOURCES[n.source];$('lesson-part-source').href=source.url;$('lesson-part-source').textContent='Selected component: '+source.title+' ↗';
}
function locateLessonPart(id){
 const n=manifest.nodes.find(n=>n.id===id);if(!n)return;stopWalkthrough();
 const diagram=['control','services'].includes(overlay),inDiagram=diagram&&diagramNodeIds(manifest,overlay,circuit).has(id);
 if((n.representation==='interface'&&!inDiagram)||(diagram&&!inDiagram)){const route=interfaceRoute(manifest,id);if(route.circuit){circuit=route.circuit;$('service-circuit').value=circuit;scene?.setCircuit?.(circuit);}setOverlay(route.lens);}
 if(n.group==='airframe'&&!['control','services'].includes(overlay))setPreset('aircraft');
 select(id,{fromLesson:true});scene?.setEventHighlight?.(id);updateUI();
}
function inspectLessonAssembly(amount){
 const n=manifest.nodes.find(n=>n.id===selected),def=manifest.recipes.find(r=>r.id===n.recipe);if(!isPhysicalNode(n)||!def||$('canvas-host').dataset.geometry!=='true')return;
 stopWalkthrough();recipe=def.id;$('inspection-recipe').value=recipe;scene?.setRecipe?.(recipe);
 if(amount){const id=selected;setOverlay('anatomy');setPreset('installed');select(id,{fromLesson:true});}
 setInspection(amount);scene?.focus?.();updateUI();$('lesson-action-status').textContent=amount?def.stages[amount<=.5?0:1]+'. The connected mechanism is held still.':'Reassembled. The model’s previous running or paused state has been restored.';
}
function stepLessonModel(){
 if(!workspacePlan?.supportsTime||workspacePlan.sequence||inspection>0)return;
 stopWalkthrough();setPaused(true);active=false;prediction.invalidate();runner.advance(.5,inputs,(s,d)=>{sample++;if(sample%12===0)addSample(s,d);});updateUI();$('lesson-action-status').textContent='Advanced exactly 0.5 s to a paused checkpoint. The displayed pose and readings use that same state.';
}
function syncStudyLinks(query=new URLSearchParams(location.search)){
 const key=kind+':'+query;if(key===studyLinksKey)return;studyLinksKey=key;
 $('lesson-study-links').innerHTML=Object.entries(STUDY_LINKS).map(([engine,study])=>`<li><a href="${learningText(contextualStudyHref(study.href,query,kind))}">${learningText(study.title)}${engine===kind?' · current architecture':''} →</a><small>${learningText(study.note)}</small></li>`).join('');
 $('lesson-h175-links').innerHTML=H175_COMPONENTS.map(p=>`<li><a href="${learningText(contextualStudyHref('./h175.html?part='+p.id,query,kind))}">${learningText(p.short||p.name)} →</a></li>`).join('');
}
function updateRelations(d){if(activity==='walkthrough'&&workspacePlan?.sequence){$('relation-panel').hidden=true;return;}const key=kind+':'+overlay+':'+circuit+':'+selected;$('relation-panel').hidden=['control','services'].includes(overlay);if(key!==relationKey){$('relation-panel').innerHTML=relationHTML(manifest,overlay,circuit,selected);relationKey=key;}for(const el of $('relation-panel').querySelectorAll('[data-station]'))el.textContent=Number.isFinite(d[el.dataset.station])?d[el.dataset.station].toFixed(0)+' K':'Not solved';if(overlay==='gas'){const balances=powerBalance(d,runner.state),max=Math.max(...balances.flatMap(b=>[b.drive,b.resist]));for(const b of balances)for(const key of ['drive','resist','kinetic']){const field=$('relation-panel').querySelector('[data-power-value="'+b.id+'-'+key+'"]');if(field)field.textContent=(b[key]/1000).toFixed(1)+' kW';const bar=$('relation-panel').querySelector('[data-power-bar="'+b.id+'-'+key+'"]');if(bar)bar.style.width=(100*b[key]/max)+'%';}}}
$('learning-path').addEventListener('change',e=>navigate(()=>{stopWalkthrough();$('lesson-context-note').textContent='';learningPath=e.target.value;lessonStep=0;showLesson(true);}));
$('lesson-back').addEventListener('click',()=>navigate(()=>{stopWalkthrough();lessonStep=Math.max(0,lessonStep-1);showLesson(true);}));$('lesson-next').addEventListener('click',()=>navigate(()=>{stopWalkthrough();lessonStep=Math.min(paths.find(p=>p.id===learningPath).steps.length-1,lessonStep+1);showLesson(true);}));
$('lesson-play').addEventListener('click',()=>{if($('motion').checked)return;lessonPlaying=!lessonPlaying;if(lessonPlaying){if(lessonStep===paths.find(p=>p.id===learningPath).steps.length-1)lessonStep=0;lastLesson=performance.now();showLesson(true);}syncWalkthroughControls();});
$('lesson-step-list').addEventListener('click',e=>{const b=e.target.closest('[data-lesson-step]');if(b)navigate(()=>{stopWalkthrough();lessonStep=Number(b.dataset.lessonStep);showLesson(true);});});
$('lesson-connections').addEventListener('click',e=>{const b=e.target.closest('[data-lesson-node]');if(b)navigate(()=>locateLessonPart(b.dataset.lessonNode));});
$('lesson-recenter').addEventListener('click',()=>navigate(()=>showLesson(true)));
$('lesson-freeze').addEventListener('click',()=>{if(workspacePlan?.sequence||inspection>0)return;stopWalkthrough();setPaused(!paused);updateUI();$('lesson-action-status').textContent=paused?'The current model state is held. Use the named motion step to advance it.':'The synthetic running model is advancing.';});
$('lesson-motion-step').addEventListener('click',stepLessonModel);
for(const [id,amount]of [['lesson-assembled',0],['lesson-open-first',.5],['lesson-open-second',1]])$(id).addEventListener('click',()=>inspectLessonAssembly(amount));
$('lesson-compare-kind').addEventListener('change',e=>navigate(()=>changeKind(e.target.value)));
$('lesson-compare').addEventListener('click',()=>$('compare-dialog').showModal());
$('lesson-experiment').addEventListener('click',()=>navigate(()=>showStudyPanel('experiment')));
$('inspection-recipe').addEventListener('change',e=>{setInspection(0);recipe=e.target.value;scene?.setRecipe?.(recipe);setInspection(0);const def=manifest.recipes.find(r=>r.id===recipe);select(def.target);scene?.focus();});
$('inspect-selected').addEventListener('click',()=>{const n=manifest.nodes.find(n=>n.id===selected);if(!isPhysicalNode(n))return;if(!$('realistic-aircraft').hidden)navigate(()=>setPreset('installed'));setInspection(0);recipe=manifest.recipes.some(r=>r.id===n.recipe)?n.recipe:'engine';$('inspection-recipe').value=recipe;scene?.setRecipe?.(recipe);select(manifest.recipes.find(r=>r.id===recipe).target);setInspection(.5);setOverlay('anatomy');scene?.focus();});
$('parent-component').addEventListener('click',()=>{const parent=$('parent-component').dataset.parent;if(parent)inspectComponent(parent);});
$('service-circuit').addEventListener('change',e=>navigate(()=>{showStudyPanel('component');circuit=e.target.value;scene?.setCircuit?.(circuit);relationKey='';select(manifest.circuits[circuit][0]);setOverlay('services');}));
$('quality').addEventListener('change',e=>scene?.setQuality?.(e.target.value));
$('comparison-table').innerHTML='<div class="comparison-scroll"><table><thead><tr><th>Question</th><th>Turboshaft / helicopter</th><th>Turboprop / propeller aircraft</th><th>Direct-drive turbofan</th></tr></thead><tbody>'+COMPARISONS.map(r=>'<tr>'+r.map((v,i)=>'<'+(i?'td':'th')+'>'+v+'</'+(i?'td':'th')+'>').join('')+'</tr>').join('')+'</tbody></table></div>';
$('architecture-alternatives').innerHTML='<h3>Other engine layouts</h3>'+ALTERNATIVES.map(a=>`<article><h4>${a.title}</h4>${alternativeDiagram(a.id)}<div class="alternative-pair"><div>${a.a}</div><div>${a.b}</div></div><p>${a.text}</p><a href="${SOURCES[a.source].url}" target="_blank" rel="noreferrer">Read the source ↗</a></article>`).join('');
$('compare-open').addEventListener('click',()=>$('compare-dialog').showModal());$('compare-close').addEventListener('click',()=>$('compare-dialog').close());

buildArchitecture();applyRoute(originalRoute);boot();
function frame(now){advanceWalkthrough(now);const elapsed=lastFrame===null?0:Math.max(0,(now-lastFrame)/1000);lastFrame=now;
 if(!paused&&!document.hidden&&!failed){try{const remaining=active&&!checkpointReached?Math.max(0,PREDICTION_CHECKPOINT-runner.state.t):Infinity;runner.advance(Math.min(elapsed,remaining),inputs,(s,d)=>{sample++;if(sample%12===0)addSample(s,d);});if(active&&!checkpointReached&&runner.state.t>=PREDICTION_CHECKPOINT-1e-8){checkpointReached=true;setPaused(true);}}catch(error){failed=true;setPaused(true);$('trial-status').textContent=error.message;}}
 const d=observePlant(kind,runner.state,inputs);if(!$('canvas-host').hidden)scene?.render(runner.state,d,inputs,$('motion').checked&&!paused);if(now-lastUI>140){updateUI();lastUI=now;}requestAnimationFrame(frame);}
requestAnimationFrame(frame);


if(aboutRequested)$('sources-dialog').showModal();
