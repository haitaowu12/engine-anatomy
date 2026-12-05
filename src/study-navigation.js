export const STUDY_LINKS=Object.freeze({
  helicopter:{href:'./studies/turboshaft-study.html',title:'XT700 material study',note:'XT700 bench; whole-aircraft reference H175 uses PT6C-67E. This workbench uses a generic free-turbine plant.'},
  turboprop:{href:'./studies/turboprop-study.html',title:'PT6A-100 material study',note:'Reverse-flow PT6A-100 hardware with hydromechanical control; electronic trial loops are a separate teaching model. Dash 8-300 reference uses PW123.'},
  turbofan:{href:'./studies/turbofan-study.html',title:'CFM56-5C material study',note:'Mixer and common-exhaust hardware; the teaching plant uses separate ideal core and bypass nozzle estimates.'}
});

// The return context is a query for this app, never an arbitrary redirect URL.
export function engineReturnQuery(raw,kind='helicopter'){
  const source=new URLSearchParams(raw||''),result=new URLSearchParams();
  const choices={engine:['helicopter','turboprop','turbofan'],activity:['component','walkthrough','experiment'],lens:['anatomy','shafts','gas','control','services'],view:['installed','section','aircraft'],circuit:['fuel','oil','breather','start','ignition'],aircraftStyle:['drawn','realistic'],render:['schematic']};
  for(const [key,values]of Object.entries(choices))if(values.includes(source.get(key)))result.set(key,source.get(key));
  for(const key of ['component','lesson'])if(/^[a-z0-9.-]{1,80}$/.test(source.get(key)||''))result.set(key,source.get(key));
  if(/^\d{1,3}$/.test(source.get('step')||''))result.set('step',source.get('step'));
  if(!result.has('engine'))result.set('engine',choices.engine.includes(kind)?kind:'helicopter');
  if(!result.has('activity')){result.set('activity','walkthrough');result.set('lesson','construction');result.set('step','0');}
  return result.toString();
}
export function contextualStudyHref(href,query,kind='helicopter'){
  return href+(href.includes('?')?'&':'?')+'return='+encodeURIComponent(engineReturnQuery(query,kind));
}

export function bindStudyReturn(document,location){
  const script=document.getElementById('study-return-script');
  if(!script||document.getElementById('return-engine-lesson'))return;
  const params=new URLSearchParams(location.search);if(params.get('embed')==='aircraft')return;
  const kind=script.dataset.engine,query=engineReturnQuery(params.get('return'),kind);
  const inStudies=script.dataset.study==='material',base=inStudies?'../index.html':'./index.html';
  const nav=document.createElement('nav');nav.className='study-return';nav.setAttribute('aria-label','Return to engine learning');
  const link=document.createElement('a');link.id='return-engine-lesson';link.href=base+'?'+query;link.textContent='← Return to the selected engine lesson';nav.append(link);
  const note=document.createElement('p');note.textContent=inStudies?STUDY_LINKS[kind].note:'This construction-toy mechanism uses an electric motor and selected mechanical drives. It is separate from the gas-turbine model and the real H175 installation.';nav.append(note);
  const anchor=document.querySelector(inStudies?'.lab-title':'.intro');
  if(anchor)anchor.before(nav);else document.body.prepend(nav);
  const style=document.createElement('style');style.textContent='.study-return{box-sizing:border-box;padding:12px 20px;font:14px/1.5 system-ui,sans-serif;border-bottom:1px solid #85857e55}.study-return a{display:inline-block;padding:8px 0;color:inherit;text-underline-offset:4px}.study-return p{max-width:80ch;margin:4px 0 8px;opacity:.8}.study-return a:focus-visible{outline:3px solid #ba7748;outline-offset:4px}';document.head.append(style);
  for(const a of document.querySelectorAll('a[href]')){
    if(a.classList.contains('study-continue')){a.href=base+'?'+query+'&render=schematic';continue;}
    const url=new URL(a.getAttribute('href'),location.href);
    if(url.origin===location.origin&&/\/(?:turboshaft|turboprop|turbofan)-study\.html$|\/h175\.html$/.test(url.pathname)){
      url.searchParams.set('return',query);a.href=url.href;
    }
  }
}

if(typeof document!=='undefined')bindStudyReturn(document,location);
