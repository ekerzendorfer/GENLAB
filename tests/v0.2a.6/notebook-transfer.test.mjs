import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const sandbox = { btoa, TextEncoder };
runInNewContext(read('../../src/v0.2a.6/notebook-transfer.js'), sandbox);
const { withSequence } = sandbox.FreeNotebook;
const template = JSON.parse(read('../../notebooks/GPL_ColabFold_V0_1_3.ipynb'));

test('A and B copies carry independent data and Python reads their exact values', () => {
    const original = JSON.stringify(template);
    for (const expected of [
        { sequence: 'NLYIQWLKDGGPSSGRPPPS', label: 'Form A · Prüfung 🧪' },
        { sequence: 'NLYIQGLKDGGPSSGRPPPS', label: `Form B "x" + '__import__' # </script>` },
    ]) {
        const filled = withSequence(template, expected);
        const source = filled.cells.find(cell => cell.id === 'gpl-input').source;
        const templateSource = template.cells.find(cell => cell.id === 'gpl-input').source;
        assert.equal(source.filter((line,i) => line !== templateSource[i]).length, 1);
        assert.equal(source.join('').includes(expected.label), false);
        const payload = source.filter(line => /^GPL_TRANSFER_B64 = "[A-Za-z0-9+/]+=*"\n$/.test(line));
        assert.equal(payload.length, 1);
        const pure = source.join('').split('# GPL_PURE_BEGIN\n')[1].split('# GPL_PURE_END')[0];
        const py = spawnSync('python', ['-c', pure + '\n' + payload[0] +
            'print(json.dumps(initial_input(GPL_TRANSFER_B64)))'], {encoding: 'utf8'});
        assert.equal(py.status, 0, py.stderr);
        assert.deepEqual(JSON.parse(py.stdout), [expected.sequence, expected.label]);
    }
    assert.equal(JSON.stringify(template), original);
});

test('rejects invalid labels, ambiguous sequences and incompatible notebooks', () => {
    for (const sequence of ['', 'A*G', 'AA\n', 'A'.repeat(501)]) {
        assert.throws(() => withSequence(template, {sequence, label:'A'}));
    }
    assert.throws(() => withSequence(template, {sequence:'AG', label:'Form\nB'}));
    assert.throws(() => withSequence({cells: []}, {sequence:'AG', label:'A'}));
    const filled = withSequence(template, {sequence:'AG', label:'A'});
    assert.throws(() => withSequence(filled, {sequence:'GG', label:'B'}));
});
