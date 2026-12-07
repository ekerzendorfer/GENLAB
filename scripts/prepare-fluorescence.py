"""Curate the reporter and aligned educational views from U55762.1, 4EUL and 1BFP.
Usage: python scripts/prepare-fluorescence.py U55762.gb 4EUL.pdb 1BFP.pdb
Requires numpy. Only the EGFP CDS and the structural selections enter the exercise.
"""
from pathlib import Path
import json
import re
import sys
import numpy as np

out = Path(__file__).resolve().parents[1] / 'previews/gpl-v0.1g/fluoreszenz'
record, green, blue = [Path(p).read_text() for p in sys.argv[1:]]
assert 'U55762.1' in record and 'CDS             679..1398' in record
dna = ''.join(re.findall('[acgt]+', record.split('ORIGIN')[1])).upper()[678:1398]
protein = ''.join(re.search(r'/translation="([^"]+)', record)[1].split())
# GFP nomenclature Y66; the extra N-terminal Val in this EGFP record shifts the index.
index = 66
assert protein[index-1:index+2] == 'TYG' and dna[3*index:3*index+3] == 'TAC'
variant = protein[:index] + 'H' + protein[index+1:]

def read_structure(text, component):
    trace, atoms, edges = {}, {}, set()
    for line in text.splitlines():
        if line.startswith(('ATOM  ', 'HETATM')) and line[21] == 'A' and line[16] in ' A':
            n = int(line[22:26])
            name = line[12:16].strip()
            xyz = np.array([float(line[start:start+8]) for start in (30, 38, 46)])
            if line.startswith('ATOM') and name == 'CA':
                trace[n] = xyz
            if line[17:20] == component and n == 66:
                atoms[int(line[6:11])] = (name, line[76:78].strip(), xyz)
        elif line.startswith('CONECT'):
            start, *ends = map(int, line[6:].split())
            edges.update(tuple(sorted((start, end))) for end in ends)
    assert len(trace) > 210 and len(atoms) >= 19
    return trace, atoms, sorted((a,b) for a,b in edges if a in atoms and b in atoms)

a = read_structure(green, 'CRO')
b = read_structure(blue, 'IIC')
pairs = sorted(a[0].keys() & b[0].keys())
target, moving = [np.array([trace[i] for i in pairs]) for trace in (a[0], b[0])]
c1, c2 = target.mean(axis=0), moving.mean(axis=0)
u, _, vt = np.linalg.svd((moving-c2).T @ (target-c1))
rot = u @ np.diag([1,1,np.linalg.det(u @ vt)]) @ vt
residual = np.sqrt(np.mean(np.sum(((moving-c2) @ rot - (target-c1))**2, axis=1)))
assert 0 < residual < 2
# Face the Tyr aromatic ring toward the class in the shared initial view.
ring = {name:xyz for name,_,xyz in a[1].values()}
unit = lambda x: x / np.linalg.norm(x)
x_axis = unit(ring['CZ'] - ring['CG2'])
z_axis = unit(np.cross(x_axis, ring['CD1'] - ring['CG2']))
basis = np.column_stack((x_axis, np.cross(z_axis, x_axis), z_axis))
origin = np.mean([atom[2] for atom in a[1].values()], axis=0)

def pack(structure, align):
    trace, atoms, edges = structure
    def coords(xyz):
        return np.round((align(xyz)-origin) @ basis, 3).tolist()
    ids = list(atoms)
    return dict(trace=[[n,*coords(x)] for n,x in trace.items()],
                atoms=[[name,element,*coords(x)] for name,element,x in atoms.values()],
                bonds=[[ids.index(i),ids.index(j)] for i,j in edges])

data = dict(dna=dna, sequence=protein, index=index,
            structures=[pack(a,lambda p:p),pack(b,lambda p:(p-c2)@rot+c1)],
            alignedPairs=len(pairs), rmsd=round(residual,3))
(out/'case-data.js').write_text('const reporter = '+json.dumps(data,separators=(',',':'))+';\n')
for label,sequence in [('A_EGFP',protein),('B_Y66H',variant)]:
    (out/(label+'.fasta')).write_text('>'+label+' U55762.1 reporter\n'+'\n'.join(sequence[i:i+60] for i in range(0,len(sequence),60))+'\n')
entry = dict(raw=dna, alphabet='DNA', mode='cds', frame=1)
work = dict(schema='gpl-free-work',version=1,draft=entry,input=entry,
            edit=dict(level='base',op='replace',pos=index*3+1,value='C'),step=2,
            view='',folds={},refs={})
(out/'EGFP.gpl-work.json').write_text(json.dumps(work,indent=2)+'\n')
