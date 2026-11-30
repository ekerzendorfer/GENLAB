"""Validate displayed 2D geometry and wedges independently with RDKit.

Input is JSON from rendered-chemistry-inputs.mjs on stdin (or a file argument).
Only visible atoms, 2D positions and visible wedge directions are interpreted.
Original SMILES chirality is used solely as the final independent reference.
No original configuration tags are copied into the reconstructed molecule.
"""
import json
import math
import sys
from pathlib import Path

from rdkit import Chem, rdBase
from rdkit.Chem import rdMolDescriptors
from rdkit.Geometry import Point3D


def canonical(mol):
    return Chem.MolToSmiles(mol, isomericSmiles=True)


def reconstruct(graph, invert_first_wedge=False):
    vertices = {a['id']: a for a in graph['vertices'] if a['drawn']}
    mol = Chem.RWMol()
    ids = {}
    for vertex_id, atom_data in vertices.items():
        atom = Chem.Atom(atom_data['element'])
        atom.SetFormalCharge(int(atom_data.get('charge', 0)))
        ids[vertex_id] = mol.AddAtom(atom)

    wedge_inverted = False
    bond_types = {
        '-': Chem.BondType.SINGLE, '=': Chem.BondType.DOUBLE,
        '#': Chem.BondType.TRIPLE, ':': Chem.BondType.AROMATIC
    }
    for edge in graph['edges']:
        first, second = edge['source'], edge['target']
        if first not in ids or second not in ids:
            continue  # Implicit, non-displayed hydrogen vertices.
        direction = None
        wedge = edge['wedge']
        if wedge:
            assert wedge in ('up', 'down'), f'Unknown wedge: {wedge}'
            # Match SvgWrapper.drawWedge()/drawDashedWedge(): the narrow end
            # is the right endpoint if it is chiral, otherwise the left one.
            right, left = ((first, second) if vertices[first]['x'] >= vertices[second]['x']
                           else (second, first))
            center = right if vertices[right]['stereo'] else left
            assert vertices[center]['stereo'], 'Visible wedge has no chiral endpoint.'
            if second == center:
                first, second = second, first
            if invert_first_wedge and not wedge_inverted:
                wedge = 'down' if wedge == 'up' else 'up'
                wedge_inverted = True
            direction = Chem.BondDir.BEGINWEDGE if wedge == 'up' else Chem.BondDir.BEGINDASH
        mol.AddBond(ids[first], ids[second], bond_types[edge['type']])
        if direction is not None:
            mol.GetBondBetweenAtoms(ids[first], ids[second]).SetBondDir(direction)

    mol = mol.GetMol()
    conformer = Chem.Conformer(mol.GetNumAtoms())
    conformer.Set3D(False)
    for vertex_id, atom_data in vertices.items():
        assert math.isfinite(atom_data['x']) and math.isfinite(atom_data['y'])
        # SVG y grows downward; a Cartesian MolBlock y grows upward.
        conformer.SetAtomPosition(ids[vertex_id], Point3D(atom_data['x'] / 20, -atom_data['y'] / 20, 0))
    mol.AddConformer(conformer)
    Chem.SanitizeMol(mol)
    Chem.AssignChiralTypesFromBondDirs(mol, confId=0, replaceExistingTags=True)
    Chem.AssignStereochemistry(mol, cleanIt=True, force=True)
    if invert_first_wedge:
        assert wedge_inverted, 'Negative control found no visible wedge to invert.'
    return mol


def check_invariants(case):
    before, after = case['before'], case['after']
    assert len(before['vertices']) == len(after['vertices']), 'Atom count changed.'
    assert [(e['source'], e['target'], e['type']) for e in before['edges']] == [
        (e['source'], e['target'], e['type']) for e in after['edges']
    ], 'Chemical graph changed.'
    b = {a['id']: a for a in before['vertices']}
    a = {a['id']: a for a in after['vertices']}
    for vertex_id in b:
        for key in ('element', 'charge', 'drawn', 'stereo'):
            assert b[vertex_id][key] == a[vertex_id][key], f'Atom property {key} changed.'
    max_bond_length_change = 0
    for edge in before['edges']:
        first, second = edge['source'], edge['target']
        length_before = math.hypot(b[first]['x'] - b[second]['x'], b[first]['y'] - b[second]['y'])
        length_after = math.hypot(a[first]['x'] - a[second]['x'], a[first]['y'] - a[second]['y'])
        max_bond_length_change = max(max_bond_length_change, abs(length_before - length_after))
    assert max_bond_length_change < 1e-7, f'Bond length changed by {max_bond_length_change}.'
    return max_bond_length_change


payload = json.loads(Path(sys.argv[1]).read_text() if len(sys.argv) > 1 else sys.stdin.read())
assert payload['smilesDrawerVersion'] == '2.0.1'
print(f"App SHA-256: {payload['appSha256']}")
print(f"Layout SHA-256: {payload['layoutSha256']}")
print(f"SmilesDrawer {payload['smilesDrawerVersion']}; RDKit {rdBase.rdkitVersion}")
passed = 0
max_bond_change = 0
for case in payload['cases']:
    reference = Chem.MolFromSmiles(case['smiles'])
    assert reference is not None
    expected = canonical(reference)
    max_bond_change = max(max_bond_change, check_invariants(case))
    for stage in ('before', 'after'):
        actual_mol = reconstruct(case[stage])
        actual = canonical(actual_mol)
        assert actual == expected, f"{case['sequence']} {stage}: displayed stereochemistry differs.\nExpected: {expected}\nActual: {actual}"
        assert rdMolDescriptors.CalcMolFormula(actual_mol) == rdMolDescriptors.CalcMolFormula(reference)
        assert not any(cip == '?' for _, cip in Chem.FindMolChiralCenters(actual_mol, includeUnassigned=True))
        molblock = Chem.MolToMolBlock(actual_mol, includeStereo=True)
        reread = Chem.MolFromMolBlock(molblock, removeHs=False, sanitize=True)
        assert reread is not None and canonical(reread) == expected, f"{case['sequence']} {stage}: MolBlock roundtrip failed."
        passed += 1
        label = f"P{len(case['sequence'])}" if set(case['sequence']) == {'P'} else case['sequence']
        print(f"PASS {label} {stage}: 2D wedges, CIP, formula and MolBlock roundtrip")

# Ensure this procedure detects an actual graphical stereochemical inversion.
control = payload['cases'][0]
inverted = reconstruct(control['after'], invert_first_wedge=True)
assert canonical(inverted) != canonical(Chem.MolFromSmiles(control['smiles'])), 'Negative control did not detect an inverted wedge.'
print('PASS negative control: inverted visible wedge detected')
print(f'PASS graph and bond lengths unchanged; maximum deviation {max_bond_change:.3g}')
print(f'Passed {passed}/{2 * len(payload["cases"])} rendered chemistry checks.')
