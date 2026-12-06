import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const page=read('versions/v0.2a.2/index.html','utf8');
const previous=read('versions/v0.2a.1/index.html','utf8');
const script=(html,id)=>html.match(new RegExp('<script id="'+id+'"[^>]*>([\\s\\S]*?)</script>'))[1];
const context={};
for(const id of ['genlab-core','genlab-research-core','genlab-fit']) runInNewContext(script(page,id),context);
const {validateFoldResult,parsePdb}=context.GenlabResearchCore;
const {computeRigidFit}=context.GenlabFit;
const bundle=JSON.parse(script(page,'tc5b-fold-pair'));
const experiment=parsePdb(JSON.parse(script(page,'tc5b-pdb')));
const verify=(slot,sequence)=>validateFoldResult(bundle[slot],sequence);
const digest=x=>createHash('sha256').update(x).digest('hex');
const A='NLYIQWLKDGGPSSGRPPPS',B='NLYIQGLKDGGPSSGRPPPS';

test('released translation and coordinate-layout cores remain byte-identical',()=>{
    for(const id of ['genlab-core','genlab-layout','genlab-research-core','genlab-fit'])
        assert.equal(script(page,id),script(previous,id));
});
test('embedded exports match the original payloads and pinned checksums',()=>{
    const metrics=JSON.parse(read('data/tc5b/fold/comparison.json'));
    assert.deepEqual(bundle.metrics,metrics);
    for(const slot of ['A','B']){
        const meta=metrics.uploads[slot],file=read('data/tc5b/fold/'+meta.file);
        assert.equal(digest(file),meta.fileSha256);
        assert.deepEqual(bundle[slot],JSON.parse(file));
        assert.equal(digest(bundle[slot].model.text),meta.pdbSha256);
        assert.equal(digest(bundle[slot].sequence),bundle[slot].sequenceSha256);
    }
});
test('the real A/B pair preserves the single W6G substitution and rejects wrong slots',()=>{
    const a=verify('A',A),b=verify('B',B);
    assert.deepEqual([...a.sequence].flatMap((res,i)=>res===b.sequence[i]?[]:[i+1]),[6]);
    assert.throws(()=>verify('B',A),/Sequenz passt nicht/);
    assert.throws(()=>verify('B','NLYIQ'),/Sequenz passt nicht/);
    assert.throws(()=>verify('B','NLYIQALKDGGPSSGRPPPS'),/Sequenz passt nicht/);
    assert.deepEqual(a.provenance.settings,b.provenance.settings);
    assert.ok(Math.abs(a.meanPlddt-94.885)<1e-10);
    assert.ok(Math.abs(b.meanPlddt-65.7885)<1e-10);
});
test('rendering fit agrees with independent SVD on the real datasets',()=>{
    const a=verify('A',A),b=verify('B',B);
    for(const [ref,mobile,expected] of [[experiment,a.pdb,bundle.metrics.aVsNmrModel1],[a.pdb,b.pdb,bundle.metrics.aVsB]]){
        const result=computeRigidFit(ref.ca,mobile.ca);
        assert.equal(result.count,20);
        assert.ok(Math.abs(result.rmsd-expected)<1e-6);
    }
    assert.equal(bundle.metrics.aVsNmrByModel.length,38);
    assert.equal(bundle.metrics.nmrPairs,703);
});
