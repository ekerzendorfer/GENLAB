import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {loadCore} from '../load-core.mjs';

const core = loadCore('versions/v0.2a.4/index.html');
const {syntheticCodingDna:dna} = JSON.parse(readFileSync('data/tc5b/case.json'));
const translate = input => core.translate(input, {alphabet:'DNA', mode:'fragment', frame:1});

test('same site and same Gly6, with different outcomes for codon 7', () => {
    assert.equal(dna.slice(15,18), 'TGG');
    const deletion = translate(dna.slice(0,15)+dna.slice(16));
    const exchange = translate(dna.slice(0,15)+'G'+dna.slice(16));
    assert.equal(exchange.rna.slice(15,21), 'GGGCUG');
    assert.equal(exchange.sequence, 'NLYIQGLKDGGPSSGRPPPS');
    assert.equal(deletion.rna.slice(15,21), 'GGCUGA');
    assert.equal(deletion.sequence, 'NLYIQG');
    assert.equal(deletion.stop.index, 6);
    assert.equal(deletion.afterStop.length, 41);
    assert.equal(deletion.remainder, '');
});

test('insertion puts the old stop across two groups and leaves one untranslated base', () => {
    const insertion = translate(dna.slice(0,15)+'T'+dna.slice(15));
    assert.equal(insertion.rna.slice(15,24), 'UUGGCUGAA');
    assert.equal(insertion.sequence, 'NLYIQLAERWWSFFWSSSSFL');
    assert.equal(insertion.rna.slice(-4), 'UUAA');
    assert.equal(insertion.stop, null);
    assert.equal(insertion.remainder, 'A');
});
