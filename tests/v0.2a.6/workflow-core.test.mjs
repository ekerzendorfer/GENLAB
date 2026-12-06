import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {loadCore} from '../load-core.mjs';

const context = {GenlabCore:loadCore('versions/v0.2a.5/index.html')};
for (const path of ['src/v0.2a.1/research-core.js', 'src/v0.2a.6/reference.js', 'src/v0.2a.6/workflow-core.js'])
    runInNewContext(read(path, 'utf8'), context);
const {baseline, nucleotidePreview, edit, fold, reference, mapping} = context.FreeWorkflow;
const plain = x => JSON.parse(JSON.stringify(x));
const protein = raw => baseline({raw, alphabet:'PROTEIN'});
const dna = (raw, frame=1) => baseline({raw, alphabet:'DNA', frame});
const change = (a, level, op, pos, value) => edit(a, {level, op, pos, value});

test('single-entry FASTA for each alphabet, reading frame, stop, and limits', () => {
    assert.equal(protein('>My peptide\naG l').sequence, 'AGL');
    const a = dna('>My DNA\na ATG \ngct TaA', 2);
    assert.equal(a.sequence, 'MA');
    assert.equal(a.stop.position, 8);
    assert.equal(a.normalized, 'AATGGCTTAA');
    assert.equal(baseline({raw:'>mRNA\nAUG gcc',alphabet:'RNA'}).sequence, 'MA');
    assert.throws(() => dna('>x\nATG\n>y\nGGC'), /genau einen/);
    assert.throws(() => protein('>x\nCF\n>y\nAA'), /genau eine/);
    assert.throws(() => dna('TAA'), /keine Aminosäurefolge/);
    assert.throws(() => baseline({raw:'ATG',alphabet:'RNA'}), /Ungültige Zeichen/);
    assert.equal(protein('G'.repeat(500)).sequence.length, 500);
    assert.throws(() => protein('G'.repeat(501)), /500/);
    assert.throws(() => change(protein('G'.repeat(500)), 'protein', 'insert', 501, 'G'), /500/);
});
test('typing preview and accepted A use the same DNA/RNA FASTA and report malformed records', () => {
    for (const [alphabet, raw] of [['DNA','>Form A\rA ATG GCT TAA'], ['RNA','>Form B\nA AUG GCU UAA']]) {
        const options = {alphabet, frame:2, mode:'fragment'};
        assert.equal(nucleotidePreview(raw,options).sequence,'MA');
        assert.deepEqual(plain(baseline({raw, ...options})),plain({...nucleotidePreview(raw,options),raw}));
        for (const broken of ['>\nA','>nur Kopf','>A\nA\n>B\nC']) {
            const result = nucleotidePreview(broken,options);
            assert.equal(result.ok,false);
            assert.equal(result.empty,false);
            assert.throws(() => baseline({raw:broken, ...options}), {message:result.errors[0]});
        }
        assert.equal(nucleotidePreview('',options).empty,true);
    }
});
test('protein edit mappings retain exact positional origin across repeated residues and terminal indels', () => {
    const a = protein('GGA');
    const b = change(a, 'protein', 'insert', 2, 'G');
    assert.equal(b.sequence,'GGGA');
    assert.deepEqual(plain(b.pairs), [[0,0],[1,2],[2,3]]);
    assert.deepEqual(plain(change(a, 'protein','delete', 1).pairs), [[1,0],[2,1]]);
    assert.equal(change(a,'protein','insert',4,'H').sequence, 'GGAH');
    assert.deepEqual(plain(change(a, 'protein','replace',3,'W').pairs), [[0,0],[1,1],[2,2]]);
    assert.equal(change(dna('ATGGGC'), 'protein','delete',1).alphabet, 'PROTEIN');
    assert.match(change(protein('A'),'protein','delete',1).warning, /kein/);
    assert.throws(() => change(a,'base','replace',1,'U'), /DNA oder RNA/);
    assert.throws(() => change(a,'protein','replace',1,'G'), /anderes/);
    assert.throws(() => change(a,'protein','delete',0), /Position/);
});
test('single-base substitution, nonsense, stop loss, frame shift, trailing changes and same-frame modified codon', () => {
    const a = dna('ATGCAAGGTTAAT');
    const earlyStop = change(a, 'base','replace',4,'T');
    assert.equal(earlyStop.sequence, 'M');
    assert.equal(earlyStop.stop.position,4);
    assert.deepEqual(plain(earlyStop.pairs), [[0,0]]);
    const missense = change(a, 'base','replace',5,'C');
    assert.equal(missense.sequence, 'MPG');
    assert.deepEqual(plain(missense.pairs), [[0,0],[1,1],[2,2]]);
    const noStop = change(a, 'base','replace',10,'C');
    assert.equal(noStop.sequence, 'MQGQ');
    assert.deepEqual(plain(noStop.pairs), [[0,0],[1,1],[2,2]]);
    assert.equal(noStop.remainder, 'T');
    assert.deepEqual(plain(change(a,'base','insert',5,'C').pairs), [[0,0]]);
    assert.deepEqual(plain(change(a,'base','delete',7).pairs), [[0,0],[1,1]]);
    assert.deepEqual(plain(change(a,'base','delete',12).pairs), [[0,0],[1,1],[2,2]]);
    assert.deepEqual(plain(change(dna('AATGCAAGGT',2),'base','insert',1,'C').pairs), []);
    const broken = change(baseline({raw:'ATGTAA',alphabet:'DNA',mode:'cds'}), 'base','replace',1,'C');
    assert.equal(broken.sequence, '');
    assert.match(broken.warning,/CDS/);
});
test('fold validates the exact peptide and experimental chain (not scaffold name)', () => {
    const json = read('data/tc5b/fold/TC5b_A.gpl.json','utf8');
    const sequence = JSON.parse(json).sequence;
    assert.equal(fold(json,sequence).pdb.ca.length,sequence.length);
    assert.throws(() => fold(json,'GG'), /Sequenz passt nicht/);
    assert.throws(() => fold('ATOM  ',sequence), /GPL-JSON/);
    const parsed = context.FreeReference.parse(read('data/tc5b/1L2Y_original.pdb','utf8'));
    assert.equal(reference(parsed,'A',sequence).pdb.ca.length,sequence.length);
    assert.throws(() => reference(parsed,'B',sequence),/Proteinkette/);
    assert.throws(() => reference(parsed,'A','GG'),/Sequenz/);
});
test('fit maps intersection in either order and across gaps, including unpairable first-codon indel', () => {
    const a = protein('GAAG'), b = change(a,'protein','insert',3,'Q');
    const layer = (slot, n, positions) => ({slot, positions, pdb:{ca:Array.from({length:n}, () => ({}))}});
    const fullA = layer('A',4), partialA = layer('A',3,[0,2,3]), partialB = layer('B',4,[0,1,2,4]);
    assert.deepEqual(plain(mapping(partialA,partialB,a,b)), [[0,0],[2,3]]);
    assert.deepEqual(plain(mapping(partialB,partialA,a,b)), [[0,0],[3,2]]);
    assert.deepEqual(plain(mapping(partialA,fullA,a,b)), [[0,0],[1,2],[2,3]]);
    const nt = dna('ATGCAAGGTTAAT'), shifted = change(nt,'base','delete',1);
    assert.deepEqual(plain(mapping(layer('A',3),layer('B',shifted.sequence.length),nt,shifted)), []);
    assert.throws(() => mapping(layer('A',2),partialB,a,b), /unvollständig/);
});
