import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {loadCore} from '../load-core.mjs';

test('Ubiquitin preview contains the original fold and compares all 76 observed Cα atoms of chain A',()=>{
    const page='versions/v0.2a.7/index.html';
    const html=read(page,'utf8');
    const data=JSON.parse(html.match(/<script type="application\/json" id="ubiData">([^<]+)<\/script>/)[1]);
    assert.deepEqual(data.fold,JSON.parse(read('data/ubiquitin/Ubiquitin.gpl.json','utf8')));
    assert.equal(data.reference,read('data/ubiquitin/1UBQ.pdb','utf8'));
    const ctx={GenlabCore:loadCore(page)};
    for(const file of ['v0.2a.1/research-core.js','v0.2a.1/fit.js','v0.2a.6/reference.js','v0.2a.6/workflow-core.js'])
        runInNewContext(read('src/'+file,'utf8'),ctx);
    const parsed=ctx.FreeReference.parse(data.reference);
    assert.equal(parsed.pdbId,'1UBQ');
    const chain=ctx.FreeWorkflow.reference(parsed,'A',data.fold.sequence);
    const prediction=ctx.GenlabResearchCore.validateFoldResult(data.fold,chain.sequence);
    const fit=ctx.GenlabFit.computeRigidFit(chain.pdb.ca,prediction.pdb.ca);
    assert.equal(fit.count,76);
    assert.equal(fit.rmsd.toFixed(3),'0.800');
    assert.equal(fit.residuals[29].toFixed(3),'0.252');
    assert.equal(fit.residuals[75].toFixed(3),'4.004');
});
