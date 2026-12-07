import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {loadCore} from '../load-core.mjs';

const base = new URL('../../previews/gpl-v0.1g/fluoreszenz/',import.meta.url);
const read = path => fs.readFileSync(new URL(path,base),'utf8');
const caseData = vm.runInNewContext(read('case-data.js')+'\nreporter');
const work = JSON.parse(read('EGFP.gpl-work.json'));
const core = loadCore(fileURLToPath(new URL('../../versions/v0.2a.7-d1/index.html',import.meta.url)));
const protein = path => read(path).trim().split('\n').slice(1).join('');

test('both FASTAs agree with GEN-LAB translation of the saved reporter edit',()=>{
  const {input,edit} = work, pos = edit.pos-1;
  assert.equal(pos,198);
  assert.equal(input.raw,caseData.dna);
  assert.equal(input.raw.slice(pos-3,pos+6),'ACCTACGGC');
  const mutant = input.raw.slice(0,pos)+edit.value+input.raw.slice(pos+1);
  const a = core.translate(input.raw,input).sequence;
  const b = core.translate(mutant,input).sequence;
  assert.equal(a.length,239);
  assert.equal(a,caseData.sequence);
  assert.equal(a,protein('A_EGFP.fasta'));
  assert.equal(b,protein('B_Y66H.fasta'));
  assert.deepEqual([...a].flatMap((res,i)=>res===b[i]?[]:[i]),[66]);
  assert.equal(a[66]+b[66],'YH');
});

test('both experimental chromophores retain their distinguishable side rings',()=>{
  for (const [i,names] of [['0',['CG2','CD1','CE1','CZ','CE2','CD2']],['1',['CG2','ND1','CE1','NE2','CD2']]]) {
    const {atoms,bonds,trace}=caseData.structures[i];
    assert.ok(trace.length>210);
    const indices=names.map(n=>atoms.findIndex(([name])=>name===n));
    for (let j=0;j<indices.length;j++) {
      const pair=[indices[j],indices[(j+1)%indices.length]].sort((a,b)=>a-b);
      assert.ok(bonds.some(([a,b])=>a===pair[0]&&b===pair[1]));
    }
  }
  assert.ok(caseData.alignedPairs>210 && caseData.rmsd<2);
});
