"""Reproduce the curated comparisons from the original GPL exports and 1L2Y."""
import argparse
import hashlib
import itertools
import json
import re
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data/tc5b'
FOLD = DATA / 'fold'
SEQS = {'A': 'NLYIQWLKDGGPSSGRPPPS', 'B': 'NLYIQGLKDGGPSSGRPPPS'}
AA = dict(zip('ALA CYS ASP GLU PHE GLY HIS ILE LYS LEU MET ASN PRO GLN ARG SER THR VAL TRP TYR'.split(),
              'ACDEFGHIKLMNPQRSTVWY', strict=True))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def ca(pdb, expected):
    rows = [r for r in pdb.splitlines() if r.startswith('ATOM  ') and r[12:16].strip() == 'CA']
    require(len(rows) == len(expected) and ''.join(AA[r[17:20].strip()] for r in rows) == expected, 'Cα sequence mismatch')
    require(len({r[21] for r in rows}) == 1 and [int(r[22:26]) for r in rows] == list(range(1, len(rows)+1)),
            'Unexpected PDB residue correspondence')
    xyz = np.array([[float(r[i:i+8]) for i in (30,38,46)] for r in rows])
    require(np.isfinite(xyz).all(), 'Invalid coordinates')
    return xyz, np.array([float(r[60:66]) for r in rows])


def rmsd(reference, mobile):
    a, b = reference-reference.mean(axis=0), mobile-mobile.mean(axis=0)
    u, _, vt = np.linalg.svd(b.T @ a)
    rotation = u @ np.diag([1, 1, np.linalg.det(u @ vt)]) @ vt
    return float(np.sqrt(np.mean(np.sum((b @ rotation - a)**2, axis=1))))


def distribution(values):
    return {k: round(float(op(values)), 6) for k, op in (('min', min), ('median', np.median), ('max', max))}


def analyze(pdb_uploads=None):
    arrays, runs, bundle = {}, {}, {}
    for slot, filename in [('A','TC5b_A.gpl.json'), ('B','TC5b_W6G_B.gpl.json')]:
        raw = (FOLD / filename).read_bytes()
        run = json.loads(raw)
        runs[slot] = run
        seq, model = run['sequence'], run['model']
        require(run['schema'] == 'gpl-fold-result' and run['schemaVersion'] == 1, 'Invalid GPL format')
        require(model['rank'] == 1 and model['format'] == 'pdb' and model['relaxed'] is False, 'Unexpected model format or rank')
        require(seq == SEQS[slot] and sha(seq.encode()) == run['sequenceSha256'], 'Invalid sequence/checksum')
        pdb = model['text'].encode()
        require(sha(pdb) == model['sha256'], 'Invalid PDB checksum')
        if pdb_uploads:
            match = list(pdb_uploads.glob(run['provenance']['jobId'] + '_unrelaxed_*.pdb'))
            require(len(match) == 1 and match[0].read_bytes() == pdb, 'Separate uploaded PDB differs')
        arrays[slot], b = ca(model['text'], seq)
        q, pae = np.asarray(run['confidence']['plddt']), np.asarray(run['confidence']['pae'])
        require(q.shape == (20,) and np.isfinite(q).all() and (q >= 0).all() and (q <= 100).all()
                and np.allclose(q, b, atol=0.005, rtol=0), 'pLDDT mismatch')
        require(pae.shape == (20, 20) and np.isfinite(pae).all() and (pae >= 0).all(), 'PAE mismatch')
        bundle[slot] = {'file': filename, 'fileSha256': sha(raw), 'pdbSha256': sha(pdb),
                        'meanPlddt': round(float(q.mean()), 6), 'meanPae': round(float(pae.mean()), 6)}
    a, b = (runs[slot]['provenance'] for slot in ('A','B'))
    for key in ('settings', 'revision', 'version', 'notebookVersion', 'gpu', 'packages'):
        require(a[key] == b[key], 'A/B setting mismatch: '+key)
    require(a['kind'] == b['kind'] == 'colabfold', 'Unexpected prediction provenance')
    original = (DATA / '1L2Y_original.pdb').read_bytes()
    require(sha(original) == '5d1bbb545a312dfff1ae1e64b6d8addecb2f561ddc4011aeb5bee9d1dfcd4438', '1L2Y source changed')
    models = [(int(n), ca(p, SEQS['A'])[0]) for n,p in
              re.findall(r'^MODEL\s+(\d+)[^\n]*\n(.*?)^ENDMDL', original.decode(), re.M | re.S)]
    require([n for n,_ in models] == list(range(1,39)), 'Expected all 38 1L2Y models')
    selected = ca((DATA / '1L2Y_model1_chainA.pdb').read_text(), SEQS['A'])[0]
    require(np.array_equal(selected, models[0][1]), 'Selected model is not 1L2Y model 1')
    per_model = [{'model': n, 'caRmsd': round(rmsd(p, arrays['A']), 6)} for n,p in models]
    pairwise = [rmsd(a, b) for (_,a),(_,b) in itertools.combinations(models,2)]
    return {'units': 'Å', 'caPairs': 20, 'uploads': bundle,
            'aVsB': round(rmsd(arrays['A'], arrays['B']), 6),
            'aVsNmrModel1': per_model[0]['caRmsd'],
            'aVsAllNmr': distribution([m['caRmsd'] for m in per_model]),
            'nmrInternalPairwise': distribution(pairwise), 'nmrPairs': len(pairwise),
            'aVsNmrByModel': per_model}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--upload-dir', type=Path, help='Also verify both uploaded, separate PDBs')
    parser.add_argument('--write', action='store_true', help='Update versioned metrics after validation')
    args = parser.parse_args()
    output = analyze(args.upload_dir)
    target = FOLD / 'comparison.json'
    if args.write:
        target.write_text(json.dumps(output, ensure_ascii=False, indent=2)+'\n')
    else:
        require(json.loads(target.read_text()) == output, 'Versioned comparison is out of sync')
    print(json.dumps({k:v for k,v in output.items() if k != 'aVsNmrByModel'}, indent=2, ensure_ascii=False))
