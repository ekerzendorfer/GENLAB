/* Controller regression checks for asynchronous imports and invalidation.
 * Coordinates and pLDDT below are synthetic TEST DATA created only in memory.
 * No fixture is an experimental measurement or an AI prediction.
 * The real research controller is evaluated; only DOM/WebGL output is stubbed.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const source=fs.readFileSync(path.join(root,'src/v0.2a.1/research-ui.js'),'utf8');
const researchCore=fs.readFileSync(path.join(root,'src/v0.2a.1/research-core.js'),'utf8');
const html=fs.readFileSync(path.join(root,'versions/v0.2a.1/index.html'),'utf8');
const baseCore=html.match(/<script id="genlab-core"[^>]*>([\s\S]*?)<\/script>/)[1];
const tc5b=JSON.parse(fs.readFileSync(path.join(root,'data/tc5b/case.json'),'utf8'));

class Element {
  constructor(){this.value='';this.textContent='';this.hidden=false;this.disabled=false;this.files=[];this.options=[];this.handlers={};}
  addEventListener(type,fn){this.handlers[type]=fn;}
  replaceChildren(...children){this.children=children;}
  append(...children){this.children=(this.children||[]).concat(children);}
  setAttribute(){}
  querySelectorAll(){return [];}
}

function fixture(sequence,label){
  const names={N:'ASN',L:'LEU',Y:'TYR',G:'GLY'};
  const pad=(v,n)=>String(v).padStart(n,' ');
  const lines=[...sequence].map((aa,index)=>{
    const i=index+1;
    return 'ATOM  '+pad(i,5)+'  CA  '+names[aa]+' A'+pad(i,4)+'    '+
      [i*3.1,index%2,index*0.7].map(v=>pad(v.toFixed(3),8)).join('')+
      pad('1.00',6)+pad('80.00',6)+'           C';
  });
  return {schema:'gpl-fold-result',schemaVersion:1,sequence,label:'SYNTHETIC TEST ONLY · '+label,
    provenance:{kind:'colabfold',software:'SYNTHETIC TEST ONLY'},
    model:{format:'pdb',text:lines.join('\n')+'\nEND\n',rank:1,relaxed:false},
    confidence:{plddt:[...sequence].map(()=>80)}};
}

function pendingFile(packet){
  const text=JSON.stringify(packet);
  let resolve,reject;
  const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
  return {file:{size:text.length,text:()=>promise},finish:()=>resolve(text),fail:()=>reject(new Error('synthetic old read failed'))};
}

function harness(){
  const elements=new Map();
  const $=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
  $('tc5b-data').textContent=JSON.stringify(tc5b);
  $('tc5b-pdb').textContent=JSON.stringify('');
  $('modelSlot').value='A';
  $('modelMode').value='experiment';
  $('modelMode').options=['experiment','A','B','A-experiment','A-B'].map(value=>({value,disabled:false}));
  $('mutationBase').options=['A','C','G','T'].map(value=>({value,textContent:value}));
  $('inputType').value='PROTEIN';
  const state={result:null};
  const outputs=[];
  const context=vm.createContext({$,state,document:{createElement:()=>new Element(),querySelectorAll:()=>[]},
    message:(id,text)=>{$(id).textContent=text;},
    processInput:()=>{},copyText:()=>{},download:()=>{},
    __renders:outputs});
  vm.runInContext(baseCore,context);
  vm.runInContext(researchCore,context);
  context.core=context.GenlabCore;
  state.result=context.GenlabResearchCore.parseProtein('NLY');
  vm.runInContext(source+`
    renderModelView=()=>{__renders.push({mode:$('modelMode').value,A:study.models.A?.label,B:study.models.B?.label});};
    renderRna=()=>{};
    globalThis.__review={study,readFoldFile,saveBaseline,updateResearch};
  `,context);
  const api=context.__review;
  api.study.baseline={...state.result,raw:'NLY'};
  api.study.lastCurrentSequence='NLY';
  return {api,$,context,state,outputs,
    start(file,slot='A'){$('modelSlot').value=slot;$('foldFile').files=[file];return api.readFoldFile();},
    paste(packet,slot='A'){$('modelSlot').value=slot;$('foldPaste').value=JSON.stringify(packet);$('btnImportPaste').handlers.click();}};
}

test('newer file wins even if an older file finishes last, separately for A and B',async()=>{
  for(const slot of ['A','B']){
    const h=harness(),old=pendingFile(fixture('NLY','old')),fresh=pendingFile(fixture('NLY','new'));
    const oldRead=h.start(old.file,slot),freshRead=h.start(fresh.file,slot);
    fresh.finish();await freshRead;
    assert.match(h.api.study.models[slot].label,/new$/);
    old.finish();await oldRead;
    assert.match(h.api.study.models[slot].label,/new$/);
    assert.equal(h.outputs.length,1);
  }
});

test('pasted result invalidates a pending older file for the same slot',async()=>{
  const h=harness(),old=pendingFile(fixture('NLY','old file'));
  const oldRead=h.start(old.file,'A');
  h.paste(fixture('NLY','pasted new'),'A');
  old.finish();await oldRead;
  assert.match(h.api.study.models.A.label,/pasted new$/);
  assert.equal(h.outputs.length,1);
});

test('a stale read error cannot overwrite a successful newer import message',async()=>{
  const h=harness(),old=pendingFile(fixture('NLY','old'));
  const oldRead=h.start(old.file,'A');
  h.paste(fixture('NLY','new'),'A');
  const success=h.$('importStatus').textContent;
  old.fail();await oldRead;
  assert.equal(h.$('importStatus').textContent,success);
  assert.match(success,/übernommen/);
});

test('A and B import tickets do not cancel each other',async()=>{
  const h=harness(),a=pendingFile(fixture('NLY','A')),b=pendingFile(fixture('NLY','B'));
  const readingA=h.start(a.file,'A'),readingB=h.start(b.file,'B');
  b.finish();await readingB;a.finish();await readingA;
  assert.match(h.api.study.models.A.label,/A$/);
  assert.match(h.api.study.models.B.label,/B$/);
});

test('changing B away and back invalidates a pending B read without relying on final sequence identity',async()=>{
  const h=harness(),old=pendingFile(fixture('NLY','old'));
  const reading=h.start(old.file,'B');
  h.state.result=h.context.GenlabResearchCore.parseProtein('NLG');h.api.updateResearch(h.state.result);
  h.state.result=h.context.GenlabResearchCore.parseProtein('NLY');h.api.updateResearch(h.state.result);
  old.finish();await reading;
  assert.equal(h.api.study.models.B,null);
});

test('saving A clears obsolete models, refreshes the view even with unchanged working sequence, and invalidates reads',async()=>{
  const h=harness();
  h.api.study.models.A={sequence:'NLG',label:'obsolete A'};
  h.api.study.models.B={sequence:'NLY',label:'obsolete B'};
  h.api.study.viewerRequested=true;
  h.$('modelMode').value='A-B';
  const old=pendingFile(fixture('NLY','pending'));
  const reading=h.start(old.file,'B');
  h.api.saveBaseline();
  assert.equal(h.api.study.baseline.sequence,'NLY');
  assert.equal(h.api.study.models.A,null);assert.equal(h.api.study.models.B,null);
  assert.equal(h.outputs.length,1);
  assert.equal(h.outputs[0].mode,'experiment');
  old.finish();await reading;
  assert.equal(h.api.study.models.B,null);
});

test('TC5b-specific provenance text changes with the actual working sequence',()=>{
  const h=harness();
  h.$('inputType').value='DNA';
  h.state.result=h.context.GenlabCore.translate(tc5b.syntheticCodingDna,{alphabet:'DNA',mode:'fragment',frame:1});
  h.api.updateResearch(h.state.result);
  assert.equal(h.$('caseNotice').textContent,tc5b.nucleotideExplanation);
  h.$('inputType').value='PROTEIN';
  h.state.result=h.context.GenlabResearchCore.parseProtein('NLY');h.api.updateResearch(h.state.result);
  assert.match(h.$('caseNotice').textContent,/Protein-Eingabe: 3 Aminosäuren/);
  assert.doesNotMatch(h.$('caseNotice').textContent,/60 codierende|63 Eingabebasen/);
});
