import assert from 'node:assert/strict';
import test from 'node:test';
import { loadCore } from './load-core.mjs';

const core = loadCore();
const fragment = raw => core.translate(raw, { alphabet: 'DNA', mode: 'fragment', frame: 1 });
const cds = raw => core.translate(raw, { alphabet: 'DNA', mode: 'cds', frame: 1 });
const rejected = result => {
  assert.equal(result.ok, false);
  assert.equal(result.sequence, '', 'Invalid input must never expose an exportable peptide');
  assert.ok(result.errors.length > 0);
};

test('all 64 DNA codons agree with the independent NCBI standard-code reference', () => {
  // NCBI transl_table=1; ordering is first/second/third base T,C,A,G.
  // https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi#SG1
  const reference = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';
  const codons = [];
  for (const a of 'TCAG') for (const b of 'TCAG') for (const c of 'TCAG') codons.push(a + b + c);
  assert.equal(Object.keys(core.CODON_TABLE).length, 64);
  for (const [i, codon] of codons.entries()) {
    assert.equal(core.CODON_TABLE[codon], reference[i], codon);
    const result = fragment(codon);
    assert.equal(result.ok, true, codon);
    assert.equal(result.sequence, reference[i] === '*' ? '' : reference[i], codon);
    assert.equal(Boolean(result.stop), reference[i] === '*', codon);
  }
});

test('20 standard three-letter names are explicit and unambiguous', () => {
  // IUPAC/IUBMB amino-acid nomenclature, table 1.
  const reference = {
    A: 'Ala', R: 'Arg', N: 'Asn', D: 'Asp', C: 'Cys', Q: 'Gln', E: 'Glu', G: 'Gly',
    H: 'His', I: 'Ile', L: 'Leu', K: 'Lys', M: 'Met', F: 'Phe', P: 'Pro', S: 'Ser',
    T: 'Thr', W: 'Trp', Y: 'Tyr', V: 'Val'
  };
  assert.deepEqual(Object.keys(core.AA).sort(), Object.keys(reference).sort());
  for (const [code, three] of Object.entries(reference)) assert.equal(core.AA[code].three, three);
  const result = fragment('AAT GAT CAA GAA');
  assert.equal(result.sequence, 'NDQE');
  assert.deepEqual(result.sequence3.match(/[A-Z][a-z]{2}/g), ['Asn', 'Asp', 'Gln', 'Glu']);
});

test('the handover fixtures translate to exactly the expected peptide', () => {
  for (const [dna, expected] of [
    ['ATG GCT TAA', 'MA'], ['GCT GGT TTT', 'AGF'], ['AAT GAT CAA GAA', 'NDQE'],
    ['ATT ACT', 'IT'], ['CCT CCG GGT', 'PPG']
  ]) {
    const result = fragment(dna);
    assert.equal(result.ok, true, dna);
    assert.equal(result.sequence, expected, dna);
  }
  assert.equal(fragment('ATG GCT TAA').stop.codon, 'TAA');
});

test('translation stops at the first stop and retains the downstream sequence', () => {
  const result = fragment('ATG TAA GCT TGA');
  assert.equal(result.sequence, 'M');
  assert.equal(result.stop.codon, 'TAA');
  assert.equal(result.stop.position, 4);
  assert.equal(result.afterStop, 'GCTTGA');
  assert.equal(result.sequence.includes('*'), false);
});

test('only whitespace and letter case are normalized; input errors are never deleted', () => {
  const result = fragment('  atg\t gct\n taa\r\n');
  assert.equal(result.ok, true);
  assert.equal(result.normalized, 'ATGGCTTAA');
  assert.equal(result.sequence, 'MA');
  for (const invalid of ['ATG NAA GCT', 'ATG-AAA', '>test\nATG', 'ATG1GCT', 'ATG\u200bGCT', 'ATGßGCT']) {
    rejected(fragment(invalid));
  }
  const badBase = fragment('ATG NAA GCT').invalid[0];
  assert.equal(badBase.character, 'N');
  assert.equal(badBase.sequencePosition, 4);
  assert.equal(badBase.inputPosition, 5);
  rejected(fragment('ATG TAA NNN')); // A stop must not hide invalid input after it.
});

test('RNA is explicit and is never silently accepted as DNA (or vice versa)', () => {
  rejected(fragment('AUG GCU UAA'));
  const rna = core.translate('aug gcu uaa', { alphabet: 'RNA', mode: 'cds', frame: 1 });
  assert.equal(rna.ok, true);
  assert.equal(rna.sequence, 'MA');
  rejected(core.translate('ATG GCT TAA', { alphabet: 'RNA', mode: 'fragment', frame: 1 }));
  assert.equal(fragment('ATG GCT TAA').rna, 'AUGGCUUAA');
});

test('frames 1, 2 and 3 are deliberate and discarded prefixes stay visible', () => {
  for (const [raw, frame, prefix] of [['AATGGCTTAA', 2, 'A'], ['CCATGGCTTAA', 3, 'CC']]) {
    const result = core.translate(raw, { alphabet: 'DNA', mode: 'cds', frame });
    assert.equal(result.ok, true);
    assert.equal(result.sequence, 'MA');
    assert.equal(result.skipped, prefix);
  }
});

test('incomplete fragment codons remain visible but are not translated', () => {
  for (const [raw, remainder] of [['ATGG', 'G'], ['ATGGC', 'GC']]) {
    const result = fragment(raw);
    assert.equal(result.ok, true);
    assert.equal(result.sequence, 'M');
    assert.equal(result.remainder, remainder);
    assert.ok(result.warnings.length > 0);
  }
});

test('strict complete-CDS mode validates start, stop, frame length and trailing sequence', () => {
  assert.equal(cds('ATG GCT TAA').sequence, 'MA');
  assert.equal(cds('ATG TGA').sequence, 'M');
  assert.equal(cds('ATG TAG').sequence, 'M');
  for (const invalid of ['GCT GGT TTT', 'TTG GCT TAA', 'CTG GCT TAA', 'ATG GCT', 'ATGG', 'ATG TAA GCT', 'ATG TAA G']) {
    rejected(cds(invalid));
  }
  const stopped = cds('ATG TAA GCT');
  assert.equal(stopped.stop.codon, 'TAA');
  assert.equal(stopped.afterStop, 'GCT');
});

test('empty input never leaves a reusable sequence', () => {
  for (const raw of ['', ' \t\n']) {
    const result = fragment(raw);
    assert.equal(result.ok, false);
    assert.equal(result.sequence, '');
  }
});

test('sequences beyond the drawing limit retain their complete translation and FASTA', () => {
  const count = core.MAX_STRUCTURE_RESIDUES + 1;
  const result = fragment('GCT'.repeat(count));
  assert.equal(result.ok, true);
  assert.equal(result.sequence, 'A'.repeat(count));
  const fasta = core.makeFasta(result.sequence);
  assert.equal(fasta.split(/\r?\n/).filter(line => !line.startsWith('>')).join(''), 'A'.repeat(count));
});

test('over-limit input is rejected rather than truncated', () => {
  assert.ok(Number.isInteger(core.MAX_BASES));
  rejected(fragment('A'.repeat(core.MAX_BASES + 1)));
});

test('FASTA exports contain a single real header, canonical residues and wrapped full sequence', () => {
  const sequence = 'ACDEFGHIKLMNPQRSTVWY'.repeat(10);
  const fasta = core.makeFasta(sequence);
  const lines = fasta.trim().split(/\r?\n/);
  assert.match(lines[0], /^>\S+/);
  assert.equal(lines.filter(line => line.startsWith('>')).length, 1);
  assert.equal(lines.slice(1).join(''), sequence);
  assert.ok(lines.slice(1).every(line => line.length <= 80));
  assert.match(lines.slice(1).join(''), /^[ACDEFGHIKLMNPQRSTVWY]+$/);
});

test('SMILES and FASTA builders reject invalid residue strings', () => {
  for (const sequence of ['', '*', 'AX', 'MA*', 'MU', 'MB', 'M-J', 'M A', '>M', 'M\nA']) {
    assert.throws(() => core.buildSmiles(sequence), undefined, `SMILES: ${JSON.stringify(sequence)}`);
    assert.throws(() => core.makeFasta(sequence), undefined, `FASTA: ${JSON.stringify(sequence)}`);
  }
});
