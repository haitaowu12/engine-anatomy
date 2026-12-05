import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {engineReturnQuery,contextualStudyHref,bindStudyReturn,STUDY_LINKS} from '../src/study-navigation.js';
import {addStudyNavigation} from '../scripts/study-navigation.mjs';

const context='engine=turboprop&activity=walkthrough&lesson=oil&step=4&component=oil.scavenge&lens=services&circuit=oil&view=installed';
test('every material and H175 entry round-trips its selected engine, topic, stage and circuit',()=>{
 for(const href of [...Object.values(STUDY_LINKS).map(s=>s.href),'./h175.html?part=rotor']){
  const entered=new URL(contextualStudyHref(href,context),'https://example.test/engine-anatomy/index.html');
  const returned=new URLSearchParams(engineReturnQuery(entered.searchParams.get('return')));
  for(const [key,value]of new URLSearchParams(context))assert.equal(returned.get(key),value);
  if(href.includes('h175'))assert.equal(entered.searchParams.get('part'),'rotor');
 }
 assert.equal(new URLSearchParams(engineReturnQuery('https://untrusted.test/','turbofan')).get('engine'),'turbofan');
 assert.ok(!engineReturnQuery('engine=turbofan&redirect=https://untrusted.test/').includes('untrusted'));
});

test('material-study packaging preserves each complete existing page and adds a versioned return module',()=>{
 for(const kind of ['turboshaft','turboprop','turbofan']){
  const original=readFileSync(new URL('../design/realistic-engine/'+kind+'-study.html',import.meta.url),'utf8');
  const result=addStudyNavigation(original,kind,'123456abcdef');
  assert.equal(result.replace(/<script type="module" id="study-return-script"[^>]*><\/script>/,''),original);
  assert.match(result,/src="\.\.\/src\/study-navigation.js\?v=123456abcdef"/);
  assert.equal(addStudyNavigation(result,kind),result);
 }
});

function page({embed=false}={}){
 const elements=[];
 class Element{
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.id='';this.href='';this.className='';this.classList={contains:name=>this.className.split(' ').includes(name)};elements.push(this);}
  append(...items){this.children.push(...items);}prepend(item){this.children.unshift(item);}before(item){this.beforeElement=item;}
  setAttribute(key,value){this[key]=value;}getAttribute(key){return this[key];}
 }
 const script=new Element('script');script.id='study-return-script';script.dataset={engine:'turboprop',study:'material'};
 const anchor=new Element('h1'),fallback=new Element('a'),next=new Element('a'),h175=new Element('a');
 fallback.className='study-continue';fallback.href='../index.html?engine=turboprop&render=schematic';next.href='turbofan-study.html';h175.href='../h175.html?part=drive';
 const document={head:new Element('head'),body:new Element('body'),createElement:tag=>new Element(tag),getElementById:id=>elements.find(e=>e.id===id),querySelector:()=>anchor,querySelectorAll:()=>elements.filter(e=>e.tag==='a'&&e.href)};
 const location=new URL('https://example.test/engine-anatomy/studies/turboprop-study.html?'+(embed?'embed=aircraft':'return='+encodeURIComponent(context)));
 return {document,location,elements,fallback,next,h175};
}
test('the rendered return control, renderer-failure exit and onward study links retain context',()=>{
 const p=page();bindStudyReturn(p.document,p.location);
 const returned=p.document.getElementById('return-engine-lesson');assert.ok(returned);
 for(const target of [returned.href,p.fallback.href]){
  const params=new URL(target,p.location).searchParams;
  for(const [key,value]of new URLSearchParams(context))assert.equal(params.get(key),value);
 }
 assert.equal(new URL(p.fallback.href,p.location).searchParams.get('render'),'schematic');
 for(const target of [p.next.href,p.h175.href])assert.equal(new URL(target).searchParams.get('return'),engineReturnQuery(context));
 const count=p.elements.length;bindStudyReturn(p.document,p.location);assert.equal(p.elements.length,count,'Binding is idempotent');
});
test('embedded realistic aircraft retain their existing viewport without study navigation',()=>{
 const p=page({embed:true});bindStudyReturn(p.document,p.location);assert.equal(p.document.getElementById('return-engine-lesson'),undefined);
});
