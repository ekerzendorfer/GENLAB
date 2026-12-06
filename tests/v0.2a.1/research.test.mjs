import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import test from 'node:test';

const root = fileURLToPath(new URL('../../', import.meta.url));
const releasePath = path.join(root, 'versions/v0.2a.1/index.html');
const html = fs.readFileSync(releasePath, 'utf8');
const previous = fs.readFileSync(path.join(root, 'versions/v0.1a.1/index.html'), 'utf8');
const tc5b = JSON.parse(fs.readFileSync(path.join(root, 'data/tc5b/case.json'), 'utf8'));
const experimentalPdb = fs.readFileSync(path.join(root, 'data/tc5b', tc5b.experimental.path), 'utf8');

function script(source, id) {
  const found = source.match(new RegExp(`<script\\b(?=[^>]*\\bid=["']${id}["'])[^>]*>([\\s\\S]*?)<\\/script>`, 'i'));
  assert.ok(found, `The application must contain script ${id}`);
  return found[1];
}

// Test the code actually shipped in the versioned app, not copies of its logic.
const context = vm.createContext({});
for (const id of ['genlab-core', 'genlab-research-core', 'genlab-fit']) {
  vm.runInContext(script(html, id), context, { filename: `${releasePath}#${id}`, timeout: 2500 });
}
const C = context.GenlabCore;
const R = context.GenlabResearchCore;
const F = context.GenlabFit;
assert.ok(C && R && F, 'All public logic modules must be exported');

// Cross-realm values are converted only for equality assertions.
const plain = value => JSON.parse(JSON.stringify(value));
const clone = value => structuredClone(value);
function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}
const baseline = () => C.translate(tc5b.syntheticCodingDna, { alphabet: 'DNA', mode: 'fragment', frame: 1 });
const close = (actual, expected, tolerance = 1e-10) => assert.ok(
  Math.abs(actual - expected) <= tolerance,
  `Expected ${actual} to be within ${tolerance} of ${expected}`,
);

const NAMES = {
  A: 'ALA', C: 'CYS', D: 'ASP', E: 'GLU', F: 'PHE', G: 'GLY', H: 'HIS',
  I: 'ILE', K: 'LYS', L: 'LEU', M: 'MET', N: 'ASN', P: 'PRO', Q: 'GLN',
  R: 'ARG', S: 'SER', T: 'THR', V: 'VAL', W: 'TRP', Y: 'TYR',
};

/**
 * Artificial PDB-format fixtures ONLY. These coordinates are invented test data,
 * not a prediction, experiment, protein conformation, or downloadable result.
 * They exist only in this test process and are never saved as scientific files.
 */
function artificialAtom({ serial, aa, residueNumber, point, b = 90, chain = 'A', name = 'CA' }) {
  const fields = Array(80).fill(' ');
  const put = (start, width, value) => {
    const text = String(value);
    assert.ok(text.length <= width, 'Fixture field must fit PDB columns');
    fields.splice(start, width, ...text.padEnd(width));
  };
  put(0, 6, 'ATOM  ');
  put(6, 5, String(serial).padStart(5));
  put(12, 4, name.padStart(4));
  put(17, 3, NAMES[aa]);
  put(21, 1, chain);
  put(22, 4, String(residueNumber).padStart(4));
  for (const [offset, coordinate] of [[30, point.x], [38, point.y], [46, point.z]]) {
    put(offset, 8, coordinate.toFixed(3).padStart(8));
  }
  put(54, 6, '  1.00');
  put(60, 6, b.toFixed(2).padStart(6));
  put(76, 2, ' C');
  return fields.join('');
}

function artificialFoldFixture(sequence = 'ACDE') {
  const plddt = [...sequence].map((_, i) => 80 + i % 15 + 0.123);
  const atoms = [...sequence].map((aa, i) => artificialAtom({
    serial: i + 1, aa, residueNumber: i + 1, b: plddt[i],
    point: { x: i % 3, y: Math.floor(i / 3), z: i % 2 },
  }));
  return {
    schema: 'gpl-fold-result', schemaVersion: 1,
    label: 'TEST ONLY: artificial parser fixture, not a fold prediction',
    sequence,
    provenance: { kind: 'colabfold', testFixtureOnly: true },
    model: {
      format: 'pdb', rank: 1, relaxed: false,
      text: ['TITLE     TEST ONLY - ARTIFICIAL PARSER FIXTURE', 'MODEL        1', ...atoms, 'ENDMDL', 'END', ''].join('\n'),
    },
    confidence: { plddt },
  };
}

function replaceFirstAtom(pdb, edit, predicate = () => true) {
  let changed = false;
  const edited = pdb.split('\n').map(line => {
    if (!changed && line.startsWith('ATOM  ') && predicate(line)) {
      changed = true;
      return edit(line);
    }
    return line;
  }).join('\n');
  assert.ok(changed, 'Fixture edit must change an atom');
  return edited;
}

test('released translation/chemistry and layout scripts remain byte-identical to V0.1a.1', () => {
  assert.equal(script(html, 'genlab-core'), script(previous, 'genlab-core'));
  assert.equal(script(html, 'genlab-layout'), script(previous, 'genlab-layout'));
});

test('plain protein and one FASTA record normalize to one sequence without inventing RNA', () => {
  for (const raw of [
    ' nly iqw\nlkdggpssgrppps\t',
    '>TC5b source=PDB:1L2Y\nNLYIQW\nLKDGGPSSGRPPPS\n',
    '\r\n>TC5b\r\nNLYIQWLKDGGPSSGRPPPS\r\n',
  ]) {
    const result = R.parseProtein(raw);
    assert.equal(result.ok, true);
    assert.equal(result.sequence, tc5b.sequence);
    assert.equal(result.alphabet, 'PROTEIN');
    assert.equal(result.rna, '');
    assert.deepEqual(plain(R.codonMap(result)), []);
    assert.equal(result.sequence3.split('–').length, 20);
  }
  assert.equal(R.parseProtein('ACGT').sequence, 'ACGT', 'The explicit protein input does not guess a DNA molecule type');
});

test('ambiguous, invalid and Unicode-lookalike protein inputs are rejected without exporting a replacement sequence', () => {
  const invalid = [
    'MA*', 'MA-', 'MA2', 'MAX', 'MAB', 'MAJ', 'MAO', 'MAU', 'MAZ',
    'MſA', 'MıA', 'MKA', 'MßA', 'MΑA', 'M\u200bA', 'M\u0000A',
    '>one\nAAA\n>two\nCCC', '>\nAAA', 'AAA\n>two\nCCC',
  ];
  for (const raw of invalid) {
    const result = R.parseProtein(raw);
    assert.equal(result.ok, false, JSON.stringify(raw));
    assert.equal(result.sequence, '', JSON.stringify(raw));
    assert.ok(result.errors.length > 0, JSON.stringify(raw));
    assert.throws(() => R.makeFasta(result), /gültige Proteinsequenz/);
  }
  const shortS = R.parseProtein('MſA');
  assert.equal(shortS.invalid[0].character, 'ſ');
  assert.equal(shortS.invalid[0].sequencePosition, 2);
});

test('empty input, empty FASTA body and the maximum protein length have distinct safe outcomes', () => {
  const empty = R.parseProtein(' \n\t');
  assert.equal(empty.ok, false);
  assert.equal(empty.empty, true);
  const emptyFasta = R.parseProtein('>TC5b\n');
  assert.equal(emptyFasta.ok, false);
  assert.match(emptyFasta.errors.join(' '), /fehlt die Sequenz/);
  const maximum = R.parseProtein('A'.repeat(10000));
  assert.equal(maximum.ok, true);
  assert.equal(maximum.sequence.length, 10000);
  const tooLong = R.parseProtein('A'.repeat(10001));
  assert.equal(tooLong.ok, false);
  assert.equal(tooLong.sequence, '');
  assert.match(tooLong.errors.join(' '), /10\.000/);
  assert.throws(() => R.makeFasta(tooLong), /gültige Proteinsequenz/);
});

test('FASTA round trip keeps the exact sequence and sanitizes a multiline label', () => {
  const sequence = 'ACDEFGHIKLMNPQRSTVWY'.repeat(5);
  const fasta = R.makeFasta(R.parseProtein(sequence), 'Example\n>forged header');
  assert.equal(fasta.split('\n').filter(line => line.startsWith('>')).length, 1);
  assert.match(fasta.split('\n')[0], /source=protein_input/);
  assert.equal(R.parseProtein(fasta).sequence, sequence);
  assert.ok(fasta.trim().split('\n').slice(1).every(line => line.length <= 80));
});

test('the 30/31-AS display boundary never truncates the sequence, translation or FASTA', () => {
  assert.equal(C.MAX_STRUCTURE_RESIDUES, 30);
  for (const length of [30, 31]) {
    const protein = R.parseProtein('A'.repeat(length));
    const translated = C.translate('GCT'.repeat(length) + 'TAA', { alphabet: 'DNA', mode: 'fragment', frame: 1 });
    for (const result of [protein, translated]) {
      assert.equal(result.ok, true);
      assert.equal(result.sequence, 'A'.repeat(length));
      assert.equal(result.sequence3.split('–').length, length);
      assert.equal(R.parseProtein(R.makeFasta(result)).sequence.length, length);
    }
    assert.equal(R.codonMap(translated).length, length + 1);
    assert.equal(R.codonMap(translated).at(-1).three, 'Stopp');
  }
});

test('codon mapping respects all frames, stop codons and untranslated prefix/downstream bases', () => {
  for (const frame of [1, 2, 3]) {
    const prefix = 'C'.repeat(frame - 1);
    const result = C.translate(prefix + 'ATGGCTTAAGG', { alphabet: 'DNA', mode: 'fragment', frame });
    assert.equal(result.sequence, 'MA');
    assert.equal(result.skipped, prefix);
    assert.equal(result.afterStop, 'GG');
    assert.equal(result.remainder, '');
    assert.deepEqual(plain(R.codonMap(result)), [
      { index: 1, basePosition: frame, rna: 'AUG', aa: 'M', three: 'Met' },
      { index: 2, basePosition: frame + 3, rna: 'GCU', aa: 'A', three: 'Ala' },
      { index: 3, basePosition: frame + 6, rna: 'UAA', aa: '*', three: 'Stopp' },
    ]);
    const incomplete = C.translate(prefix + 'ATGGCTG', { alphabet: 'DNA', mode: 'fragment', frame });
    assert.equal(incomplete.sequence, 'MA');
    assert.equal(incomplete.remainder, 'G');
    assert.equal(R.codonMap(incomplete).length, 2, 'A residual base is not a codon');
  }
  const stopOnly = C.translate('TAA', { alphabet: 'DNA', mode: 'fragment', frame: 1 });
  assert.equal(stopOnly.sequence, '');
  assert.deepEqual(plain(R.codonMap(stopOnly)), [{ index: 1, basePosition: 1, rna: 'UAA', aa: '*', three: 'Stopp' }]);
  assert.deepEqual(plain(R.codonMap(C.translate('AT?', {}))), []);
});

test('the three TC5b substitutions preserve A and match the curated nucleotide/codon/protein outcomes', () => {
  const a = deepFreeze(baseline());
  const snapshot = JSON.stringify(a);
  assert.equal(a.sequence, tc5b.sequence);
  assert.equal(a.stop.position, 61);
  for (const variant of tc5b.variants) {
    const { raw, result } = R.substituteBase(a, variant.nucleotidePosition, variant.to);
    assert.equal(raw, variant.syntheticCodingDna);
    assert.equal(result.ok, true);
    assert.equal(result.sequence, variant.sequence);
    const comparison = R.compareSequences(a, result);
    assert.equal(comparison.kind, variant.outcome);
    assert.equal(comparison.basePosition, variant.nucleotidePosition);
    assert.equal(comparison.before.replaceAll('U', 'T'), variant.referenceCodon);
    assert.equal(comparison.after.replaceAll('U', 'T'), variant.variantCodon);
    assert.equal(JSON.stringify(a), snapshot, 'A must not be changed by constructing B');
    if (variant.id === 'w6-stop') {
      assert.equal(result.stop.position, 16);
      assert.equal(result.sequence.length, 5);
      assert.equal(result.afterStop, a.normalized.slice(18));
      assert.equal(result.afterStop.length, 45);
    }
  }
});

test('synonymous sequence reuses the same model association while a missense sequence rejects it', () => {
  const a = baseline();
  const synonymous = R.substituteBase(a, 3, 'C').result;
  const missense = R.substituteBase(a, 16, 'G').result;
  const fixture = artificialFoldFixture(a.sequence);
  assert.equal(R.validateFoldResult(fixture, synonymous.sequence).pdb.sequence, a.sequence);
  assert.throws(() => R.validateFoldResult(fixture, missense.sequence), /Sequenz passt nicht/);
  assert.equal(R.compareSequences(a, synonymous).kind, 'synonymous');
  assert.deepEqual(plain(R.compareSequences(a, synonymous).aminoChanges), []);
});

test('base substitutions reject invalid positions, same bases and protein-only input', () => {
  const a = baseline();
  for (const position of [0, -1, 1.5, 64, NaN]) {
    assert.throws(() => R.substituteBase(a, position, 'G'), /Basenposition/);
  }
  assert.throws(() => R.substituteBase(a, 1, 'A'), /bereits diese Base/);
  assert.throws(() => R.substituteBase(a, 1, 'U'), /Molekültyp/);
  assert.throws(() => R.substituteBase(R.parseProtein(tc5b.sequence), 1, 'G'), /bekannte DNA- oder RNA/);
  const rna = C.translate(tc5b.rna, { alphabet: 'RNA', mode: 'fragment', frame: 1 });
  assert.equal(R.substituteBase(rna, 16, 'G').result.sequence, 'NLYIQGLKDGGPSSGRPPPS');
  assert.throws(() => R.substituteBase(rna, 16, 'T'), /Molekültyp/);
  const framed = C.translate('CATGGCTTAAC', { alphabet: 'DNA', mode: 'fragment', frame: 2 });
  assert.equal(R.compareSequences(framed, R.substituteBase(framed, 1, 'G').result).kind, 'outside');
  assert.equal(R.compareSequences(framed, R.substituteBase(framed, 11, 'G').result).kind, 'outside');
});

test('the real selected 1L2Y model has an unambiguous exact sequence and twenty Cα atoms', () => {
  const model = R.parsePdb(experimentalPdb);
  assert.equal(model.sequence, tc5b.sequence);
  assert.equal(model.chain, 'A');
  assert.equal(model.ca.length, 20);
  assert.equal(model.atoms.length, 304);
  assert.equal(model.residues.length, 20);
  assert.ok(model.ca.every(atom => atom.name === 'CA'));
});

test('PDB import rejects duplicate/missing Cα, alternate locations and unsupported residues', () => {
  const firstCa = experimentalPdb.split('\n').find(line => line.startsWith('ATOM  ') && line.slice(12, 16).trim() === 'CA');
  assert.throws(() => R.parsePdb(experimentalPdb.replace('ENDMDL', `${firstCa}\nENDMDL`)), /Mehrere Cα/);
  assert.throws(() => R.parsePdb(experimentalPdb.replace(firstCa + '\n', '')), /genau ein Cα/);
  assert.throws(() => R.parsePdb(replaceFirstAtom(experimentalPdb, line => line.slice(0, 16) + 'A' + line.slice(17))), /Alternative Atomlagen/);
  assert.throws(() => R.parsePdb(replaceFirstAtom(experimentalPdb, line => line.slice(0, 17) + 'MSE' + line.slice(20))), /nicht unterstützten Aminosäurerest/);
});

test('PDB import rejects HETATM, additional models and additional protein chains', () => {
  const firstAtom = experimentalPdb.split('\n').find(line => line.startsWith('ATOM  '));
  const hetatm = 'HETATM' + firstAtom.slice(6, 21) + 'B' + firstAtom.slice(22);
  assert.throws(() => R.parsePdb(experimentalPdb.replace('ENDMDL', `${hetatm}\nENDMDL`)), /HETATM/);
  assert.throws(() => R.parsePdb(experimentalPdb + '\nMODEL        2\nENDMDL\n'), /genau ein PDB-Modell/);
  const chainB = firstAtom.slice(0, 21) + 'B' + firstAtom.slice(22);
  assert.throws(() => R.parsePdb(experimentalPdb.replace('ENDMDL', `${chainB}\nENDMDL`)), /Mehrere Ketten/);
});

test('PDB coordinate fields must contain complete finite numbers', () => {
  for (const field of [' 1.0junk', '        ', '     NaN', 'Infinity', '   1e309']) {
    const edited = replaceFirstAtom(experimentalPdb, line => line.slice(0, 30) + field + line.slice(38));
    assert.throws(() => R.parsePdb(edited), /ungültige Atomkoordinaten/, JSON.stringify(field));
  }
  assert.throws(() => R.parsePdb(''), /PDB-Daten/);
  assert.throws(() => R.parsePdb('HEADER only\nEND\n'), /genau ein Cα/);
});

test('GPL result validation compares target, declared sequence and actual PDB residues', () => {
  const fixture = artificialFoldFixture('ACDE');
  const accepted = R.validateFoldResult(fixture, 'ACDE');
  assert.equal(accepted.pdb.sequence, 'ACDE');
  close(accepted.meanPlddt, 81.623);
  assert.throws(() => R.validateFoldResult(fixture, 'ACDF'), /Sequenz passt nicht/);
  const wrongPdb = clone(fixture);
  wrongPdb.model.text = replaceFirstAtom(wrongPdb.model.text, line => line.slice(0, 17) + 'PHE' + line.slice(20));
  assert.throws(() => R.validateFoldResult(wrongPdb, 'ACDE'), /tatsächliche PDB-Sequenz/);
  assert.throws(() => R.validateFoldResult({ ...fixture, schemaVersion: 2 }, 'ACDE'), /Schema 1/);
  assert.throws(() => R.validateFoldResult({ ...fixture, provenance: { kind: 'experimental' } }, 'ACDE'), /Herkunft/);
});

test('GPL confidence requires one finite pLDDT per residue and agreement with PDB Cα fields', () => {
  const fixture = artificialFoldFixture('ACDE');
  for (const invalid of [-1, 101, NaN, Infinity, '90', null]) {
    const edited = clone(fixture);
    edited.confidence.plddt[0] = invalid;
    assert.throws(() => R.validateFoldResult(edited, 'ACDE'), /pLDDT/, String(invalid));
  }
  const short = clone(fixture);
  short.confidence.plddt.pop();
  assert.throws(() => R.validateFoldResult(short, 'ACDE'), /pLDDT/);
  const disagreement = clone(fixture);
  disagreement.confidence.plddt[0] = 50;
  assert.throws(() => R.validateFoldResult(disagreement, 'ACDE'), /stimmen nicht überein/);
  for (const field of ['      ', ' 90bad']) {
    const edited = clone(fixture);
    edited.model.text = replaceFirstAtom(edited.model.text, line => line.slice(0, 60) + field + line.slice(66));
    assert.throws(() => R.validateFoldResult(edited, 'ACDE'), /pLDDT/);
  }
});

test('optional PAE is either omitted or a full finite nonnegative square matrix', () => {
  const fixture = artificialFoldFixture('ACDE');
  assert.doesNotThrow(() => R.validateFoldResult(fixture, 'ACDE'));
  const valid = clone(fixture);
  valid.confidence.pae = Array.from({ length: 4 }, (_, i) => Array.from({ length: 4 }, (_, j) => Math.abs(i - j)));
  assert.doesNotThrow(() => R.validateFoldResult(valid, 'ACDE'));
  const invalidMatrices = [null, [], [[0]], Array.from({ length: 4 }, () => [0, 0, 0])];
  for (const invalid of [NaN, Infinity, -0.1, '1']) {
    const matrix = clone(valid.confidence.pae);
    matrix[1][2] = invalid;
    invalidMatrices.push(matrix);
  }
  for (const pae of invalidMatrices) {
    const edited = clone(fixture);
    edited.confidence.pae = pae;
    assert.throws(() => R.validateFoldResult(edited, 'ACDE'), /PAE/);
  }
});

const tetrahedron = [
  { x: 0, y: 0, z: 0 },
  { x: 2, y: 0, z: 0 },
  { x: 0, y: 3, z: 0 },
  { x: 0, y: 0, z: 5 },
];

function determinant3(m) {
  return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1])
    - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0])
    + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
}

test('rigid fit removes known translation and proper rotation without changing input coordinates', () => {
  const reference = deepFreeze(clone(tetrahedron));
  for (const moving of [
    tetrahedron.map(p => ({ x: p.x + 10, y: p.y - 4, z: p.z + 7 })),
    tetrahedron.map(p => ({ x: -p.y + 10, y: p.x - 4, z: p.z + 7 })),
    tetrahedron.map(p => ({ x: p.z - 8, y: p.x + 2, z: p.y + 1 })),
  ]) {
    deepFreeze(moving);
    const refBefore = JSON.stringify(reference), movingBefore = JSON.stringify(moving);
    const fit = F.computeRigidFit(reference, moving);
    assert.equal(fit.count, 4);
    close(fit.rmsd, 0, 1e-9);
    close(determinant3(fit.rotation), 1, 1e-9);
    moving.forEach((point, i) => {
      const transformed = F.transformFitPoint(point, fit);
      close(transformed[0], reference[i].x, 1e-9);
      close(transformed[1], reference[i].y, 1e-9);
      close(transformed[2], reference[i].z, 1e-9);
    });
    assert.equal(JSON.stringify(reference), refBefore);
    assert.equal(JSON.stringify(moving), movingBefore);
  }
});

test('rigid fit cannot hide a tetrahedral reflection or a change in scale', () => {
  const reflection = tetrahedron.map(p => ({ x: -p.x, y: p.y, z: p.z }));
  const mirrorFit = F.computeRigidFit(tetrahedron, reflection);
  assert.ok(mirrorFit.rmsd > 0.1, 'A noncoplanar mirror image must not fit exactly by a proper rotation');
  close(determinant3(mirrorFit.rotation), 1, 1e-9);
  const scaled = tetrahedron.map(p => ({ x: 2 * p.x, y: 2 * p.y, z: 2 * p.z }));
  assert.ok(F.computeRigidFit(tetrahedron, scaled).rmsd > 0.1, 'The alignment must not rescale coordinates');
});

test('rigid fit rejects underdetermined, collinear and nonfinite coordinate pairs', () => {
  assert.throws(() => F.computeRigidFit(tetrahedron.slice(0, 2), tetrahedron.slice(0, 2)), /mindestens drei/);
  assert.throws(() => F.computeRigidFit(tetrahedron, tetrahedron.slice(0, 3)), /mindestens drei/);
  const line = [0, 1, 2, 3].map(x => ({ x, y: 2 * x, z: -x }));
  assert.throws(() => F.computeRigidFit(line, line), /auf einer Linie/);
  const identical = Array.from({ length: 3 }, () => ({ x: 1, y: 1, z: 1 }));
  assert.throws(() => F.computeRigidFit(identical, identical), /keine räumliche Ausrichtung/);
  for (const bad of [NaN, Infinity]) {
    const moving = clone(tetrahedron);
    moving[1].z = bad;
    assert.throws(() => F.computeRigidFit(tetrahedron, moving), /ungültige Koordinaten/);
  }
});
