import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
const fitSource=read('src/v0.2a.1/fit.js','utf8');
const source=read('src/v0.2a.6/viewer.js','utf8');
const A=[[0,0,0],[1,1,1],[2,1,0],[1,2,-1]];
const layer=(sequence,points,label=sequence)=>({label,model:{text:'PDB fixture'},pdb:{
    sequence,ca:points.map(([x,y,z])=>({x,y,z}))
}});
const api=ctx=>{runInNewContext(fitSource,ctx);runInNewContext(source,ctx);return ctx.FreeViewer;};
const other = A.map(([x,y,z])=>[-y+6,x-2,z+5]);
test('fit all positions for exact sequence; pair a known inserted residue explicitly',()=>{
    const a=layer('AGLT',A), b=layer('AGLT',other), insert=layer('AGHLT',[...other.slice(0,2),[99,99,-12],...other.slice(2)]);
    const {fitLayers}=api({});
    assert.ok(fitLayers([a,b]).rmsd < 1e-10);
    assert.throws(()=>fitLayers([a,insert]),/Zuordnung/);
    const fit=fitLayers([a,insert],[[0,0],[1,1],[2,3],[3,4]]);
    assert.equal(fit.count,4);
    assert.ok(fit.rmsd < 1e-10);
});
test('unavailable, ambiguous and nonmonotone correspondences cannot yield a score',()=>{
    const a=layer('AGLT',A), b=layer('AGLT',other);
    const {fitLayers}=api({});
    for(const bad of [[[0,0],[1,1]],[[0,0],[1,0],[2,1]],[[0,2],[1,1],[2,3]],
        [[0,0],[1,1],[4,2]],[[0,0],[1,'1'],[2,2]],[[0,0],[1],[2,2]]])
        assert.throws(()=>fitLayers([a,b],bad));
    assert.throws(()=>fitLayers([a,layer('AGLT',other.slice(0,3))]),/Zuordnung/);
});

function dom() {
    class Element {
        constructor(tag='div') {this.tag=tag;this.children=[];this.style={};this.handlers={};this.attributes={};}
        addEventListener(action, callback) {this.handlers[action]=callback;}
        setAttribute(name,value) {this.attributes[name]=String(value);}
        append(...nodes) {this.children.push(...nodes);}
        replaceChildren(...nodes) {this.children=nodes;}
    }
    const ids=new Map();
    const get=id=>{
        if(!ids.has(id)) ids.set(id,new Element());
        return ids.get(id);
    };
    get('fvPlane').value='XY';get('fvStyle').value='cartoon';
    return {get,document:{getElementById:get,createTextNode:text=>({text}),createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag)}};
}

test('projection stays usable on WebGL failure and clears old results on invalid/empty input',async()=>{
    const {get,document}=dom();
    let pending;
    const viewer=api({document}).init(()=>new Promise((resolve,reject)=>{pending=reject;}));
    const a=layer('AGLT',A), b=layer('AGLT',other);
    viewer.show([a,b]); pending(new Error('WebGL unavailable')); await Promise.resolve();
    await new Promise(resolve=>setImmediate(resolve));
    const paths=()=>get('fvSvg').children.filter(el=>el.tag==='path');
    assert.equal(paths().length,2);
    const xy=paths()[0].attributes.d;
    get('fvPlane').value='XZ';get('fvPlane').handlers.change();
    assert.notEqual(paths()[0].attributes.d,xy);
    assert.match(get('fvMetrics').textContent,/4 Cα-Paare/);
    assert.equal(get('fvStyle').disabled,true);
    viewer.show([a,b],[[0,0],[1,0],[2,2]]);
    assert.equal(get('fvStage').hidden,true);
    assert.equal(get('fvMetrics').hidden,true);
    viewer.show([]);assert.equal(get('fvShell').hidden,true);
});

test('stale async load cannot overwrite a more recent selection',async()=>{
    const {get,document}=dom();
    let reject;
    const viewer=api({document}).init(()=>new Promise((_r,j)=>{reject=j;}));
    viewer.show([layer('AGLT',A)]);
    viewer.show([]);
    reject(new Error('old error'));await new Promise(r=>setImmediate(r));
    assert.equal(get('fvStatus').textContent,'');
    assert.equal(get('fvSvg').children.length,0);
});

test('all three WebGL styles render; a style change preserves the current zoom',async()=>{
    const {get,document}=dom();
    let zooms=0, renders=0;
    const applied=[];
    const model={selectedAtoms:()=>[],setStyle:(selection,style)=>{
        if(!Object.keys(selection).length) applied.push(style);
    }};
    const renderer={addModel:()=>model,removeAllModels(){},resize(){},
        zoomTo(){zooms++;},render(){renders++;}};
    const viewer=api({document,$3Dmol:{elementColors:{Jmol:{N:'blue'}},createViewer:()=>renderer}}).init(async()=>{});
    viewer.show([layer('AGLT',A)]);
    await new Promise(resolve=>setImmediate(resolve));
    assert.ok(applied.at(-1).cartoon);
    assert.ok(!get('fvCanvas').hidden);
    get('fvStyle').value='stick';get('fvStyle').handlers.change();
    assert.ok(applied.at(-1).stick);
    assert.equal(applied.at(-1).sphere,undefined);
    get('fvStyle').value='sphere';get('fvStyle').handlers.change();
    assert.ok(applied.at(-1).stick && applied.at(-1).sphere);
    assert.equal(zooms,1);
    get('fvFit').handlers.click();assert.equal(zooms,2);assert.ok(renders>=4);
});
