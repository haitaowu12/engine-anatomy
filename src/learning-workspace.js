import {nodeValue,SOURCES} from './manifest.js';
import {interfaceRoute,isPhysicalNode} from './installation.js';
import {diagramNodeIds} from './system-diagram.js';
import {H175_COMPONENTS} from './h175-state.js';
import {STUDY_LINKS} from './study-navigation.js';
export {STUDY_LINKS} from './study-navigation.js';

// This map is consumed by the learner's navigation and by the coverage check.
// Topic scope follows the existing model, component catalogue and sources.
export const LEARNING_AREAS = Object.freeze([
  {id:'energy',name:'Air → heat → work',paths:['gas-path','energy','compression','combustion','turbines','bypass']},
  {id:'mechanical',name:'Shafts, gears & supports',paths:['spools','reduction','bearings','freewheel','accessories']},
  {id:'control',name:'Control & evidence',paths:['control','sensing','pitch','rotor-pitch']},
  {id:'services',name:'Services & operating sequence',paths:['fuel','oil','breather','ignition','start','shutdown','health']},
  {id:'inspection',name:'Construction & inspection',paths:['construction']},
  {id:'aircraft',name:'Engine in the aircraft',paths:['aircraft']}
]);

export function additionalLearningPaths(m){
  const fan=m.kind==='turbofan',prop=m.kind==='turboprop',heli=m.kind==='helicopter';
  const g=fan?'hp.shaft':'gg.shaft',p=fan?'lp.shaft':'power.shaft',load=fan?'fan.rotor':prop?'propeller':'rotor';
  const componentSteps=ids=>ids.map(id=>{const n=m.nodes.find(n=>n.id===id);return [id,n.name,n.explanation];});
  return [
    {id:'energy',title:'Where does the fuel energy go?',source:'cycle',steps:[
      ['compressor.rotor','Compression consumes shaft work','The compressor needs a driving turbine. Compare compressor work with gas-generator or HP turbine work; the difference also supplies accessories, losses and changes in shaft speed.'],
      ['combustor.liner','Fuel adds heat to the gas','Fuel flow supplies chemical energy. The simplified heat balance raises calculated T4 above compressor-delivery T3 while accounting for a combustor pressure loss. This is not a measured thermocouple temperature.'],
      ['gg.rotor','The first turbine pays for compression','The gas-generator or HP turbine extracts work from the hot gas. Trace its shaft back to the compressor; gas energy is converted to mechanical power.'],
      ['power.rotor','The second turbine drives another load',fan?'The LP turbine supplies the fan and LP compressor on their independent shaft. Read the two shaft-power balances separately.':'The free turbine supplies the output shaft, gearbox and external load. Gas transfers energy between the two turbines without a mechanical link between their shafts.'],
      [load,'Inspect useful output',fan?'The fan adds energy to both the core and bypass air. Thrust depends on outgoing and incoming momentum; it is not the same quantity as shaft power.':'The load absorbs torque at a rotational speed. Power is torque multiplied by angular speed; a governor can hold speed while torque and power change.'],
      ['exhaust','Keep the remaining energy in view','The exhaust carries gas energy and momentum out of the boundary. The displayed shaft bars balance individual shafts; they are not a complete fuel-energy efficiency or loss breakdown.']
    ]},
    {id:'turbines',title:'How hot gas becomes shaft work',source:'engine',steps:[
      ['turbine.vanes','Fixed vanes direct the gas','Nozzle guide vanes turn and accelerate the gas toward the rotor. They stay attached to the structure while the rotor turns.'],
      ['turbine.hpt.disc','The disc transmits blade loads','The turbine blades transfer torque into their disc and shaft. Open the hot section to distinguish the rotating disc from stationary vanes and casing.'],
      [g,'Follow the compressor-driving shaft','The turbine and compressor connected to this shaft share one angular speed. The other spool can turn at a different speed.'],
      ['power.rotor','A second rotor extracts more work',fan?'The LP turbine drives the fan and booster through a separate inner shaft.':'The free power turbine drives the external load through its independent shaft.'],
      ['exhaust','Expansion continues to the outlet','Read the downstream calculated gas temperature. The hot-section construction is source-backed, while the numerical expansion and efficiency values belong to the synthetic teaching model.']
    ]},
    {id:'control',title:'Request, feedback, command and response',source:prop?'prop':'fuel',steps:[
      ['demand','Identify what is being requested',heli?'Collective changes rotor blade pitch and its equivalent load. The engine controller responds to the resulting speed error; it is not a collective actuator.':prop?'The engine loop receives a requested turbine-side torque. The propeller-speed loop has a separate objective.':'The teaching controller maps thrust demand to an N1 reference. It regulates that speed reference; aircraft acceleration is outside the model.'],
      [prop?'torque':'speed.p','Read the actual feedback',prop?'Compare actual turbine-side torque with the torque request. A normal propeller-speed indication alone cannot establish that torque is available.':'The governed shaft-speed pickup supplies the actual value used to form the speed error.'],
      ['controller','Separate the request from the allowed command','The controller forms a fuel request. Fuel, temperature and speed constraints can reduce the permitted command. The active limit reports the binding controller condition.'],
      ['fmu','The fuel actuator takes time','Actual metered fuel follows the permitted command with a modeled lag. Compare command and actual flow, then advance a fixed amount of simulated time.'],
      ['power.rotor','Gas energy changes shaft torque','Fuel changes gas energy. Each shaft accelerates according to its own turbine torque minus resisting torque and losses.'],
      [prop?'prop.governor':load,prop?'Follow the separate pitch governor':'Close the loop',prop?'The propeller governor changes pitch to hold propeller speed. That action is distinct from the engine fuel loop controlling torque.':'The changed load and shaft speed feed back into the next control response. Use the linked experiment to compare recovery with an active limit.']
    ]},
    {id:'sensing',title:'What each indication does—and does not—prove',source:'stations',steps:[
      ...componentSteps(['speed.g','speed.p']),
      ['temperature','A downstream probe is not calculated T4','The displayed probe belongs to its stated downstream station and has a 0.5 s response lag. Calculated turbine-inlet T4 is hotter and is a different model quantity.'],
      ['pressure','Total pressure belongs to a station','P3 is compressor-delivery total pressure. It is displayed for comparison, but this simple PI controller does not use it as its active feedback variable.'],
      ['inlet.sensor','Prescribed inlet conditions are a boundary','Inlet total temperature and pressure are independent prescribed inputs here. The airspeed input changes the momentum estimate without solving inlet ram recovery.'],
      ['torque','Read torque together with speed','Torque and angular speed combine to produce shaft power. A speed percentage identifies a reference-normalized speed, not a power percentage.'],
      ['cockpit','Compare the quantities before drawing a conclusion','Speed, torque, gas temperature and active limit describe different parts of the engine response. Health indications in other routes are explanatory, not simulated fault measurements.']
    ]},
    {id:'bearings',title:'How a rotating shaft is supported',source:'lubrication',steps:componentSteps(['bearing.front.inner','bearing.front.outer','bearing.front.rolling','bearing.power','seal.front','seal.hot'])},
    {id:'accessories',title:'What else does the compressor spool drive?',source:'engine',steps:[
      ['accessory','Trace power away from the main gas path','The accessory drive takes mechanical power from the compressor-driving spool. Its loads therefore enter that spool’s balance, rather than the external-load shaft balance.'],
      ...componentSteps(['fuel.pump','oil.pressure','electrical']),
      ['starter','Starting reverses the source of driving energy','During start, the starter supplies the accessory drive and compressor spool. In a running engine, the turbine supplies them. The operating experiment calculates an aggregate accessory extraction; it does not solve individual pump or generator performance.']
    ]},
    ...(heli?[{id:'rotor-pitch',title:'Collective, swashplate and rotor load',source:'collective',steps:[
      ...componentSteps(['pitch.control','swashplate']),
      ['rotor','Pitch changes the load on the shaft','Collective moves all blade roots toward a greater pitch. The synthetic model uses this input to change equivalent rotor resistance; it does not solve blade-element aerodynamics or helicopter attitude.'],
      ['speed.p','Load changes precede the engine response','Increased resistance initially changes shaft acceleration and speed. The engine governor uses Np error to request fuel. It does not command the pilot’s swashplate.'],
      ['tail.drive','Follow the second mechanical branch','The transmission also drives the tail rotor through the tail shaft and right-angle gearbox. This model shows the drive connection and chosen ratios without solving anti-torque balance.']
    ]}]:[]),
    {id:'breather',title:'Separate oil return from vented air',source:'lubrication',steps:[
      ['bearings','Start at the bearing compartment','Oil lubricates the bearing while air passes through the compartment. Trace the scavenge return separately from compartment breathing.'],
      ['oil.breather','Separate entrained oil from air','The breather separates oil from the air/oil mixture. The following two destinations are different branches, not one combined outlet.'],
      ['oil.tank','Return recovered oil','Recovered oil returns toward the reservoir. It is not discharged with the vented air.'],
      ['oil.vent','Vent the separated air','The air outlet is a distinct endpoint. This circuit explains the arrangement; it does not calculate oil pressure, aeration or a failure response.']
    ]},
    {id:'ignition',title:'Electrical supply → spark → continuous flame',source:'ignition',steps:[
      ...componentSteps(['electric.battery','electric.bus','ignition.exciter']),
      ['igniter','Ignition establishes or restores the flame','The igniter supplies a spark for starting or relight. The running gas turbine burns continuously in the combustor; it is not a piston engine firing once per cycle.']
    ]},
    {id:'health',title:'Monitoring, services and availability boundaries',source:'monitoring',steps:[
      ['electrical','Power supply and information have different roles','The accessory-driven generator supplies electrical services. Its indicated extraction is an aggregate assumption here, not a voltage-regulation or failure calculation.'],
      ['oil','Service health supports the mechanism','Oil supplies lubrication and carries heat from bearings and gears. The oil system is explained as connected equipment; no pressure or temperature fault is injected.'],
      ['vibration','Monitoring is not automatically control feedback','The vibration pickup sends information to the cockpit/monitoring path in this configuration. It is not an input to the teaching fuel governor.'],
      ['chip','Debris evidence has a different meaning','A chip detector supports inspection and investigation of ferrous debris. This page does not synthesize a debris quantity or diagnose a failed bearing.'],
      ['channels','Availability needs more than two boxes','Controller channels, sensors, wiring, supplies and changeover logic affect availability. The model represents one running control channel and explains redundancy without claiming a fault-tolerant simulation.'],
      ['bleed','Optional geometry and bleed change the boundary','Real engine arrangements can include bleed and variable stators. They are identified here but are not hidden variables in the simplified compressor calculation.'],
      ['cockpit','Keep measured, calculated and explanatory evidence separate','Use each component’s quantity, units and source. A plausible animated machine does not turn an unsolved health branch into a measured condition.']
    ]},
    {id:'aircraft',title:'Connect the engine to its aircraft',source:heli?'helicopter':'forces',steps:[
      ['airframe','Establish the installation boundary',heli?'The engine supplies shaft power; the helicopter drivetrain and rotor use it. Aircraft attitude and flight dynamics are not solved.':'The engine supplies propulsion while the wing produces lift. A useful thrust estimate is not a simulated aircraft trajectory.'],
      ['airframe.mounts','Find where loads enter the structure','The engine deck or pylon supports the installed engine and transfers loads into the airframe. The illustrated geometry explains placement, not structural stress or certified mount loads.'],
      [load,heli?'Rotor pitch controls the aerodynamic load':prop?'Propeller torque and pitch act together':'Separate fan work from thrust',heli?'Collective changes blade pitch and the equivalent rotor load. The engine governor then responds to speed error.':prop?'The shaft delivers torque through the gearbox. Blade angle sets part of the propeller loading; angle of attack also depends on the local airflow.':'The fan accelerates a large air stream. Core and bypass momentum contributions both enter the simplified thrust estimate.'],
      [heli?'tail.rotor':'wing',heli?'Follow the tail-rotor drive':'Separate lift from propulsion',heli?'The same transmission also drives the tail rotor. Trace the mechanical route; this teaching model aggregates the aerodynamic resistance and does not solve yaw.':'The wing’s lift role is distinct from propeller or jet thrust. The engine experiment does not calculate the wing’s lift or aircraft acceleration.'],
      ['airframe.nacelle','Compare the illustrative and material studies','The detailed hardware benches and whole-aircraft references are not all the same engine configuration. Use the study links and read the configuration difference before transferring a stage count or control claim.']
    ]},
    {id:'construction',title:'Open every modeled assembly in context',source:'engine',steps:m.recipes.map(r=>[r.target,r.name,r.note])},
    ...(!fan?[{id:'reduction',title:'How the gearbox trades speed for torque',source:'gearing',steps:[
      ...componentSteps(['reduction.sun','reduction.ring','reduction.planets','reduction.carrier']),
      [load,'Compare input and output speeds',`The illustrative fixed-ring planetary reduction is ${heli?'12':'10'}:1. The driven load therefore turns more slowly than the power shaft. These chosen tooth counts are not a manufacturer gearbox reconstruction.`]
    ]}]:[{id:'bypass',title:'Follow core and bypass air separately',source:'fan',steps:[
      ['fan.rotor','One fan supplies two paths','The fan raises pressure in the full incoming air stream. The core compressor receives only the part that enters the core.'],
      ['lpc.rotor','Follow the core branch','The booster and HP compressor act on core air. Bypass air does not pass through the combustor.'],
      ['bypass','Follow the bypass branch','The bypass duct carries fan air around the core to its nozzle. Its mass flow is calculated from the LP-spool speed in this teaching model.'],
      [p,'Find the turbine that pays for fan work','The LP turbine drives the fan and booster on the same direct-drive shaft. It is independent of the HP spool.'],
      ['exhaust','Compare the two thrust contributions','The experiment adds ideal core and bypass momentum contributions. The CFM56-5C material study has a mixer and common exhaust, so its hardware layout is not a literal picture of these separate-nozzle equations.']
    ]}])
  ];
}

const LOOK={
  'gas-path':'Follow the highlighted part and compare the gas stations before and after heat addition.',
  energy:'Read the shaft-power balance with the selected component. The bars do not form a whole-engine efficiency chart.',
  compression:'Open the casing and distinguish rotating blades, fixed vanes and their supporting disc.',
  combustion:'Open the casing, then the liner. Keep fuel, primary air, cooling and dilution roles distinct.',
  turbines:'Compare fixed vanes with the rotor and the shaft receiving its work.',
  spools:'Trace one shaft at a time; parts on the same shaft share speed, independent shafts need not.',
  reduction:'Inspect the fixed ring, input sun and output carrier; compare shaft and load speed.',
  bearings:'Open the support and identify which race rotates. Rolling-element motion is not calculated.',
  freewheel:'Distinguish the gas-driven free turbine from the mechanical overrunning clutch.',
  accessories:'Trace mechanical extraction from the compressor spool, then distinguish starting energy from running accessory load.',
  control:'Follow command, feedback and energy along their different connections.',
  sensing:'Compare the selected reading with its station, units, origin and role.',
  pitch:'Compare engine torque feedback with the separate propeller-speed and pitch loop.',
  'rotor-pitch':'Move from collective and its linkage to resisting rotor load, then trace the engine’s speed-feedback response.',
  fuel:'Trace metered fuel to the injectors, then inspect the pump-bypass return branch.',
  oil:'Follow pressure supply, bearing feed and scavenge return. These are distinct circuit segments.',
  breather:'Trace both destinations: recovered oil returns, separated air vents.',
  ignition:'Trace electrical energy through the exciter to the igniter; continuous combustion is a separate process.',
  start:'Follow the explanatory start sequence. Running-engine values are hidden; no startup calculation is being performed.',
  shutdown:'Follow the explanatory shutdown sequence. Running-engine values are hidden; no numerical coast-down is being performed.',
  health:'Inspect each information or service branch and its stated modeling boundary; no fault diagnosis is simulated.',
  aircraft:'Keep engine output, aircraft force and structural support separate while comparing the three installations.',
  construction:'Use the named assembly positions to reveal the same connected parts, then reassemble.',
  bypass:'Trace the separate streams and compare mass flow and momentum contributions from the same state.'
};

// Every shipping route declares its presentation and numerical boundary. A new
// topic must make these decisions explicitly instead of inheriting a gas view.
const PRESENTATIONS=Object.freeze({
  'gas-path':{lens:'gas',motion:'Step gas and shaft motion · 0.5 s'},
  energy:{lens:'gas',motion:'Advance the shaft-work balance · 0.5 s'},
  compression:{lens:'anatomy',motion:'Step rotor against fixed vanes · 0.5 s'},
  combustion:{lens:'anatomy',motion:'Step continuous gas flow · 0.5 s'},
  turbines:{lens:'anatomy',motion:'Step turbine and shaft · 0.5 s'},
  bypass:{lens:'gas',motion:'Step core and bypass flow · 0.5 s'},
  spools:{lens:'shafts',motion:'Step the independent shafts · 0.5 s'},
  reduction:{lens:'shafts',motion:'Step input sun and output carrier · 0.5 s'},
  freewheel:{lens:'shafts',motion:'Step the engaged powered drive · 0.5 s'},
  accessories:{lens:'shafts',motion:'Step the accessory-loaded spool · 0.5 s'},
  bearings:{lens:'anatomy',qualitative:true},
  control:{lens:'control',motion:'Step fuel and feedback · 0.5 s'},
  sensing:{lens:'control',motion:'Step readings and probe lag · 0.5 s'},
  pitch:{lens:'control',motion:'Step torque and blade pitch · 0.5 s'},
  'rotor-pitch':{lens:'anatomy',motion:'Step rotor and pitch linkage · 0.5 s'},
  fuel:{lens:'services',circuit:'fuel',qualitative:true,motion:'Step actual fuel metering · 0.5 s'},
  oil:{lens:'services',circuit:'oil',qualitative:true},
  breather:{lens:'services',circuit:'breather',qualitative:true},
  ignition:{lens:'services',circuit:'ignition',qualitative:true},
  start:{lens:'services',sequence:true,qualitative:true},
  shutdown:{lens:'services',sequence:true,qualitative:true},
  health:{lens:'anatomy',qualitative:true},
  construction:{lens:'anatomy',qualitative:true},
  aircraft:{lens:'anatomy',motion:'Step the propulsion mechanism · 0.5 s'}
});
const SEQUENCE_CIRCUITS=Object.freeze({
  start:{'electric.battery':'start','starter.supply':'start',starter:'start','ignition.exciter':'ignition','injector.tip':'fuel','gg.rotor':'start'},
  shutdown:{'fuel.shutoff':'fuel','combustor.liner':'fuel','gg.rotor':'start','oil.scavenge':'oil'}
});

export function lessonPlan(m,lesson,index){
  const presentation=PRESENTATIONS[lesson.id];
  if(!presentation)throw new RangeError('Unsupported learning path: '+lesson.id);
  const i=Math.max(0,Math.min(lesson.steps.length-1,Math.trunc(index)||0));
  const selected=lesson.steps[i][0],node=m.nodes.find(n=>n.id===selected);
  if(!node)throw new RangeError('Lesson selects a missing component: '+selected);
  let lens=presentation.lens,preset=node.group==='airframe'?'aircraft':'installed',circuit=presentation.circuit||null;
  if(presentation.sequence){
    circuit=SEQUENCE_CIRCUITS[lesson.id][selected];
    if(!circuit)throw new RangeError('Sequence component has no declared circuit: '+selected);
  }
  if(lesson.id==='oil'&&selected==='oil.breather')circuit='breather';
  if(lesson.id==='health')lens=['channels','cockpit','vibration','chip'].includes(selected)?'control':'anatomy';
  if(lesson.id==='aircraft')preset='aircraft';
  if(node.representation==='interface'&&!['control','services'].includes(lens)){
    const route=interfaceRoute(m,selected);lens=route.lens;circuit=route.circuit||null;
  }
  if(lens==='control'&&!diagramNodeIds(m,lens,circuit).has(selected))lens=node.shaft?'shafts':'anatomy';
  if(lens==='services'&&!diagramNodeIds(m,lens,circuit).has(selected))throw new RangeError('Component is outside its declared circuit: '+lesson.id+'/'+selected);
  const recipe=lesson.id==='construction'?m.recipes[i]:m.recipes.find(r=>r.id===node.recipe);
  const shaft=lesson.id==='accessories'?m.shafts[0]:m.shafts.find(s=>s.id===node.shaft);
  const qualitative=!!presentation.qualitative,sequence=!!presentation.sequence;
  return {path:lesson.id,index:i,selected,lens,preset,circuit,shaft:lens==='shafts'?shaft?.id||'all':null,
    recipe:isPhysicalNode(node)&&recipe&&(node.group!=='airframe'||['propeller','prop.hub'].includes(selected))?recipe:null,qualitative,sequence,
    look:LOOK[lesson.id],source:SOURCES[lesson.id==='construction'?node.source:lesson.source],
    connections:m.edges.filter(e=>e.from===selected||e.to===selected),
    supportsTime:!!presentation.motion,motion:presentation.motion||(sequence?'Advance the explanatory stage':'Inspect and trace'),
    experiment:!!presentation.motion};
}

export function lessonEvidence(m,plan,s,d,u){
  const node=m.nodes.find(n=>n.id===plan.selected),items=[];
  if(plan.sequence)return [{name:'Sequence state',value:'Explanatory stage '+(plan.index+1),note:'Startup and shutdown are not solved. Running-engine readings are hidden.',kind:'explanatory'}];
  items.push({name:node.name,value:plan.qualitative?'Inspect the connection and construction':nodeValue(node,s,d,u),note:[node.nature||node.fidelity,node.motion].filter(Boolean).join(' · '),kind:plan.qualitative?'explanatory':'component'});
  if(plan.path==='energy')items.push({name:'Added combustion heat',value:(d.heat/1000).toFixed(1)+' kW',note:'Synthetic heat balance; not a fuel-efficiency breakdown.'},
    {name:'Compressor work / first-turbine work',value:(d.compressorW/1000).toFixed(1)+' / '+(d.gTurbineW/1000).toFixed(1)+' kW',note:'Accessories, losses and shaft acceleration explain the difference.'});
  if(['gas-path','combustion','turbines'].includes(plan.path))items.push({name:'Calculated T3 → T4 → exit',value:[d.t3,d.t4,d.t6].map(v=>v.toFixed(0)+' K').join(' → '),note:'Total gas temperatures at different stations; not a measured probe trace.'});
  if(['spools','freewheel','reduction'].includes(plan.path))items.push({name:'Independent shaft speeds',value:(d.ng*100).toFixed(1)+'% '+(m.kind==='turbofan'?'N2':'Ng')+' · '+(d.np*100).toFixed(1)+'% '+(m.kind==='turbofan'?'N1':'Np'),note:'Each percentage uses its own reference speed.'});
  if(plan.path==='reduction')items.push({name:'Power shaft → driven load',value:s.wp.toFixed(1)+' → '+d.rotorOmega.toFixed(1)+' rad/s',note:'Rigid illustrative reduction; gearbox loads and losses are not independently solved.'});
  if(['control','pitch','fuel','rotor-pitch'].includes(plan.path))items.push({name:'Fuel command → metered fuel',value:(d.command*1000).toFixed(2)+' → '+(s.fuel*1000).toFixed(2)+' g/s',note:'Only metered fuel is calculated; upstream pump and supply performance is not solved.'},{name:'Active controller limit',value:d.limit,note:'Computed from the current control state.'});
  if(plan.path==='accessories')items.push({name:'Aggregate accessory extraction',value:(d.accessoryPowerW/1000).toFixed(1)+' kW',note:'Applied to the compressor-driving spool; individual service performance is not solved.'},{name:'Lumped shaft losses',value:(d.gasShaftLossW/1000).toFixed(1)+' kW',note:'This separate speed-dependent term combines with accessory extraction in the resisting shaft load.'});
  if(plan.path==='sensing')items.push({name:'Calculated T4 / downstream probe',value:d.t4.toFixed(0)+' / '+s.probe.toFixed(0)+' K',note:'Different stations and quantities; the probe has a modeled response lag.'});
  if(plan.path==='bypass')items.push({name:'Core / bypass air',value:d.air.toFixed(2)+' / '+d.bypass.toFixed(2)+' kg/s',note:'Derived from the current HP and LP spool speeds.'},{name:'Core / bypass thrust estimate',value:d.coreThrust.toFixed(0)+' / '+d.bypassThrust.toFixed(0)+' N',note:'Separate ideal-nozzle momentum estimates; synthetic boundary conditions.'});
  if(plan.path==='aircraft')items.push({name:m.kind==='helicopter'?'Ideal hover-force estimate':'Propulsion estimate',value:(d.thrust/1000).toFixed(2)+' kN',note:'This value does not simulate aircraft acceleration, attitude or structural load.'});
  return items.map(item=>({...item,kind:item.kind||'calculated'}));
}

export function learningCoverage(m,paths){
  return {kind:m.kind,components:m.nodes.length,areas:LEARNING_AREAS.map(area=>({...area,paths:area.paths.filter(id=>paths.some(p=>p.id===id))})),
    routes:paths.map(p=>({id:p.id,area:LEARNING_AREAS.find(a=>a.paths.includes(p.id))?.id,steps:p.steps.map((_,i)=>{
      const plan=lessonPlan(m,p,i);return {component:plan.selected,lens:plan.lens,circuit:plan.circuit,recipe:plan.recipe?.id||null,motion:plan.motion,supportsTime:plan.supportsTime,qualitative:plan.qualitative,sequence:plan.sequence,source:plan.source.url,connections:plan.connections.map(e=>({from:e.from,to:e.to,type:e.type,simulated:e.simulated}))};})})),
    inspections:m.recipes.map(r=>r.id),circuits:Object.keys(m.circuits),
    materialStudy:STUDY_LINKS[m.kind],h175:H175_COMPONENTS.map(p=>({id:p.id,name:p.name,boundary:p.boundary,source:p.source})),
    componentCoverage:m.nodes.map(n=>({id:n.id,assembly:n.assembly,group:n.group,representation:n.representation,source:n.source,recipe:m.recipes.some(r=>r.id===n.recipe)?n.recipe:null,walkthroughs:paths.filter(p=>p.steps.some(s=>s[0]===n.id)).map(p=>p.id),inspector:true}))};
}

export function compareLesson(paths,path,index,component){
  const same=paths.find(p=>p.id===path),lesson=same||paths.find(p=>p.id==='gas-path');
  if(!lesson)throw new RangeError('Comparison architecture has no opening lesson');
  const matching=lesson.steps.findIndex(step=>step[0]===component);
  const step=same?(matching>=0?matching:Math.min(Math.max(0,Math.trunc(index)||0),lesson.steps.length-1)):0;
  return {path:lesson.id,step,selected:lesson.steps[step][0],preserved:!!same,partPreserved:!!same&&matching>=0};
}

