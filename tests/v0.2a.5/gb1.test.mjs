import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
const page=read('versions/v0.2a.5/index.html','utf8');
const script=id=>page.match(new RegExp('<script id="'+id+'"[^>]*>([\\s\\S]*?)</script>'))[1];
const context={};
for(const id of ['genlab-core','genlab-research-core','genlab-fit']) runInNewContext(script(id),context);
const seq='MTYKLILNGKTLKGETTTEAVDAATAEKVFKQYANDNGVDGEWTYDDATKTFTVTE';
const data=JSON.parse(script('gb1-data'));
const hash=text=>createHash('sha256').update(text).digest('hex');
test('curated chain, original upload and 56 uniquely numbered pairs',()=>{
    const source=read('data/gb1/1PGA.pdb','utf8');
    assert.equal(hash(source),'908f8dbf3bb7567f36eec4683eb8cfab5ac0c011dfee1b9c940cab7f482bc841');
    const original=read('data/gb1/GB1.gpl.json','utf8');
    assert.equal(hash(original),'f2dc3d5e4e1b07ffd66dc98bb85c42d948cabe48ecd3283fe73bbac6c2592212');
    assert.deepEqual(data.fold,JSON.parse(original));
    assert.deepEqual(data.reference.split('\n').filter(l=>l.startsWith('ATOM  ')),source.split('\n').filter(l=>l.startsWith('ATOM  ')&&l[21]==='A'));
    const a=context.GenlabResearchCore.parsePdb(data.reference);
    const b=context.GenlabResearchCore.validateFoldResult(data.fold,seq);
    assert.equal(a.sequence,seq);
    for(const pdb of [a,b.pdb]){
        assert.equal(pdb.chain,'A');
        assert.equal(pdb.ca.length,56);
        assert.ok(pdb.ca.every((atom,i)=>+atom.line.slice(22,26)===i+1));
    }
    const fit=context.GenlabFit.computeRigidFit(a.ca,b.pdb.ca);
    assert.equal(fit.count,56);
    // Independent SVD over every C-alpha pair.
    for(const [x,y] of [[fit.rmsd,.313221234],[fit.residuals[29],.18393742],[fit.residuals[55],.58938966],[b.meanPlddt,96.80160714]]) assert.ok(Math.abs(x-y)<1e-7);
});
