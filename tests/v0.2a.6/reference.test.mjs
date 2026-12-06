import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {loadCore} from '../load-core.mjs';

const gb1 = read('data/gb1/1PGA.pdb','utf8');
const core = loadCore('versions/v0.2a.5/index.html');
function api(overrides) {
    const context = {GenlabCore:core,TextDecoder,...overrides};
    runInNewContext(read('src/v0.2a.1/research-core.js','utf8'),context);
    runInNewContext(read('src/v0.2a.6/reference.js','utf8'),context);
    return context.FreeReference;
}
const {parse} = api();
const first = source => parse(source).chains[0];
const seq = 'MTYKLILNGKTLKGETTTEAVDAATAEKVFKQYANDNGVDGEWTYDDATKTFTVTE';

test('legacy RCSB coordinates exclude solvent and retain protein annotations and numbering',()=>{
    const result = parse(gb1), [chain] = result.chains;
    assert.equal(result.method,'X-RAY DIFFRACTION');
    assert.equal(result.pdbId,'1PGA');
    assert.equal(chain.id,'A');
    assert.equal(chain.sequence,seq);
    assert.equal(chain.pdb.sequence,seq);
    assert.equal(chain.sequenceSource,'SEQRES');
    assert.equal(chain.positions[55],55);
    assert.equal(chain.missingCount,0);
    assert.match(chain.model.text,/^HELIX /m);
    assert.doesNotMatch(chain.model.text,/HETATM/);
});
test('NMR uses only first experimental conformer',()=>{
    const r = parse(read('data/tc5b/1L2Y_original.pdb','utf8'));
    assert.equal(r.modelNumber,1);
    assert.equal(r.modelCount,38);
    assert.equal(r.chains[0].pdb.ca.length,20);
});
test('missing unique position is omitted from paired C-alpha indices',()=>{
    const drop = gb1.split('\n').filter(l=>!(l.startsWith('ATOM  ')&&Number(l.slice(22,26))===2)).join('\n');
    const chain=first(drop);
    assert.equal(chain.missingCount,1);
    assert.equal(chain.sequence,seq);
    assert.deepEqual(Array.from(chain.positions.slice(0,3)),[0,2,3]);
});
test('ambiguous gap or inconsistent SEQRES prevents an arbitrary fit',()=>{
    const drop = gb1.split('\n').filter(l=>!(l.startsWith('ATOM  ')&&Number(l.slice(22,26))===16)).join('\n');
    assert.throws(()=>parse(drop),/eindeutig/);
    const changed = gb1.replace('MET THR TYR LYS','MET VAL TYR LYS');
    assert.throws(()=>parse(changed),/widersprechen/);
});
test('altloc coordinates consistently choose one conformer',()=>{
    const firstCA=gb1.split('\n').find(l=>l.startsWith('ATOM  ')&&l.slice(12,16).trim()==='CA');
    const alt=(id,x)=>firstCA.slice(0,16)+id+firstCA.slice(17,30)+x+firstCA.slice(38);
    const input=gb1.replace(firstCA,[alt('B','  88.000'),alt('A','  77.000')].join('\n'));
    const chain=first(input);
    assert.equal(chain.hasAlt,true);
    assert.equal(chain.pdb.ca[0].x,77);
    assert.equal(chain.pdb.ca[0].line[16],' ');
});
test('chains selected separately; computational PDBs cannot be tagged as experimental solely by file name',()=>{
    const line=gb1.split('\n').find(l=>l.startsWith('ATOM  ')&&l.slice(12,16).trim()==='CA');
    const two=gb1+'\n'+line.slice(0,21)+'B'+line.slice(22);
    assert.deepEqual(Array.from(parse(two).chains,c=>c.id),['A','B']);
    const predicted=JSON.parse(read('data/gb1/GB1.gpl.json','utf8'));
    assert.throws(()=>parse(predicted.model.text),/EXPDTA/);
    assert.throws(()=>parse(gb1.replace('X-RAY DIFFRACTION','THEORETICAL MODEL')),/EXPDTA/);
});
test('PDB-code normalization, response-size checks, and transfer through the owned signal',async()=>{
    const controller=new AbortController();
    const seen=[];
    const service=api({fetch:async(url,options)=>{seen.push({url,options});return new Response(gb1);}});
    assert.equal(await service.fetchPdb(' 1pga ',controller.signal),gb1);
    assert.equal(seen[0].url,'https://files.rcsb.org/download/1PGA.pdb');
    assert.equal(seen[0].options.signal,controller.signal);
    await assert.rejects(()=>service.fetchPdb('../1PGA'),/Vierstelligen/);
    assert.equal(seen.length,1);
    const oversized=api({fetch:async()=>new Response('',{headers:{'Content-Length':'8000000'}})});
    await assert.rejects(()=>oversized.fetchPdb('1PGA'),/6 MB/);
});
