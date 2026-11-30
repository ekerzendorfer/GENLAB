import { loadCore } from './load-core.mjs';

const core = loadCore();
const alphabet = 'ACDEFGHIKLMNPQRSTVWY';
const cases = new Set(alphabet);
for (const a of alphabet) for (const b of alphabet) cases.add(a + b);
for (const seq of [
  'MA', 'AGF', 'NDQE', 'IT', 'PPG', 'PPP', 'PWP', 'WPP', 'HPH', 'TITI',
  alphabet, [...alphabet].reverse().join(''), 'P'.repeat(30), 'W'.repeat(30),
  'G'.repeat(30), 'I'.repeat(30), 'T'.repeat(30)
]) cases.add(seq);

process.stdout.write(JSON.stringify([...cases].map(sequence => ({ sequence, smiles: core.buildSmiles(sequence) }))));
