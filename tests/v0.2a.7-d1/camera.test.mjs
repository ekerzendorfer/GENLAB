import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';

function harness() {
    const node=(tag='div')=>({tag,style:{},handlers:{},children:[],
        replaceChildren(...v){this.children=v;},append(...v){this.children.push(...v);},
        setAttribute(k,v){this[k]=v;},addEventListener(k,f){this.handlers[k]=f;}});
    const ids=new Map(), get=id=>{if(!ids.has(id))ids.set(id,node());return ids.get(id);};
    get('fvPlane').value='XY';
    const models=[], renderer={zooms:0,removeAllModels(){models.length=0;},resize(){},render(){},
        zoomTo(){this.zooms++;},getView(){return [];},setView(){},
        addModel(){const model={show(){this.visible=true;},hide(){this.visible=false;},
            selectedAtoms(){return [];},setStyle(){}};models.push(model);return model;}};
    const ctx={document:{getElementById:get,createTextNode:v=>v,createElement:node,createElementNS:(_,tag)=>node(tag)},
        $3Dmol:{elementColors:{Jmol:{}},createViewer:()=>renderer}};
    for(const file of ['src/v0.2a.1/fit.js','src/v0.2a.7-d1/viewer.js'])runInNewContext(read(file,'utf8'),ctx);
    return {get,models,renderer,viewer:ctx.FreeViewer.init(async()=>{})};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const source=[[0,0,0],[1,1,1],[2,1,0],[1,2,-1]];
const layer=(label,coords)=>({label,model:{text:label},pdb:{sequence:'AGLT',ca:coords.map(([x,y,z])=>({x,y,z}))}});
const pair=[layer('A',source),layer('B',source.map(([x,y,z],i)=>[-y+14,x-6,z+(i===2?1:0)]))];
const mapped=[[0,0],[1,1],[2,2],[3,3]];

test('paired singles and overlay share transformed coordinates, scale and camera before and after a delayed load',async()=>{
    const {get,viewer,models,renderer}=harness();
    const paths=()=>get('fvSvg').children.filter(e=>e.tag==='path').map(e=>e.d);
    viewer.show(pair,mapped,1);
    const b=paths()[0];
    viewer.show(pair,mapped,0); // switches before creation of the WebGL scene
    const a=paths()[0];
    await tick();
    assert.deepEqual(models.map(m=>m.visible),[true,false]);
    viewer.show(pair,mapped);
    assert.deepEqual(paths(),[a,b]);assert.equal(get('fvMetrics').hidden,false);
    viewer.show(pair,mapped,1);
    assert.deepEqual(paths(),[b]);assert.deepEqual(models.map(m=>m.visible),[false,true]);
    assert.equal(get('fvMetrics').hidden,true);assert.equal(renderer.zooms,1);
    get('fvFit').handlers.click();assert.equal(renderer.zooms,2);
    assert.deepEqual(models.map(m=>m.visible),[false,true]);
});
test('insufficient correspondence still permits each individual model and clears the old fit',async()=>{
    const {get,viewer}=harness();
    viewer.show(pair,mapped);await tick();
    const warning=viewer.show(pair,[[0,0],[1,1]],1);await tick();
    assert.match(warning,/drei/);assert.equal(get('fvStage').hidden,false);
    assert.equal(get('fvMetrics').hidden,true);
    viewer.show(pair,[[0,0],[1,1]]);assert.equal(get('fvStage').hidden,true);
    viewer.show([]);assert.equal(get('fvShell').hidden,true);
});
