#!/usr/bin/env python3
"""Independent RDKit checks of the JavaScript-generated peptide structures.

Run: python tests/chemistry_test.py
Requires RDKit, Node.js. Reference structures come from MolFromSequence,
not from GENLAB's sidechain table. Histidine tautomer equivalence is checked
separately from stereochemistry. No browser dependency is required.
"""
from collections import Counter
import json
from pathlib import Path
import subprocess

from rdkit import Chem, rdBase
from rdkit.Chem import rdMolDescriptors


ROOT = Path(__file__).resolve().parents[1]
CASES = json.loads(subprocess.check_output(
    ['node', str(ROOT / 'tests' / 'chemistry-inputs.mjs')], text=True, cwd=ROOT))
BACKBONE = Chem.MolFromSmarts('[N]-[C;X4]-[C;X3](=[O;X1])')
PEPTIDE = Chem.MolFromSmarts('[C;X4]-[C;X3](=[O;X1])-[N]-[C;X4]-[C;X3](=[O;X1])')
FORMULAS = {
    'MA': 'C8H16N2O3S',
    'AGF': 'C14H19N3O4',
    'NDQE': 'C18H28N6O11',
    'IT': 'C10H20N2O4',
    'PPG': 'C12H19N3O4',
}


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def ordered_backbone(mol, sequence):
    matches = mol.GetSubstructMatches(BACKBONE)
    require(len(matches) == len(sequence), f'{sequence}: ambiguous/missing backbone residues')
    by_n = {match[0]: match for match in matches}
    carbonyls = {match[2] for match in matches}
    starts = [match for match in matches if not any(
        atom.GetIdx() in carbonyls for atom in mol.GetAtomWithIdx(match[0]).GetNeighbors())]
    require(len(starts) == 1, f'{sequence}: expected one free N terminus')
    ordered = []
    current = starts[0]
    while current:
        require(current not in ordered, f'{sequence}: unexpected cyclic backbone')
        ordered.append(current)
        next_residues = [by_n[atom.GetIdx()] for atom in mol.GetAtomWithIdx(current[2]).GetNeighbors()
                         if atom.GetIdx() in by_n]
        require(len(next_residues) <= 1, f'{sequence}: branched backbone')
        current = next_residues[0] if next_residues else None
    require(len(ordered) == len(sequence), f'{sequence}: disconnected backbone')
    return ordered


def histidine_normalized_smiles(mol, sequence):
    """Normalize only the two neutral imidazole proton positions, keeping stereo.

    Whole-peptide tautomer enumeration creates combinatorial amide/enol states
    and may hit RDKit's enumeration limits. This deliberately narrow operation
    touches only the two N hydrogens of each mapped, aromatic histidine ring.
    Atom connectivity, every other bond/proton, and all stereotags are retained.
    """
    copied = Chem.Mol(mol)
    for residue, (n_idx, alpha_idx, carbonyl_idx, _) in zip(sequence, ordered_backbone(copied, sequence)):
        if residue != 'H':
            continue
        beta = [atom for atom in copied.GetAtomWithIdx(alpha_idx).GetNeighbors()
                if atom.GetIdx() not in (n_idx, carbonyl_idx)]
        require(len(beta) == 1, f'{sequence}: ambiguous histidine beta carbon')
        anchors = [atom for atom in beta[0].GetNeighbors() if atom.GetIdx() != alpha_idx]
        require(len(anchors) == 1, f'{sequence}: ambiguous histidine ring attachment')
        anchor_idx = anchors[0].GetIdx()
        rings = [ring for ring in copied.GetRingInfo().AtomRings() if anchor_idx in ring and len(ring) == 5]
        require(len(rings) == 1, f'{sequence}: missing/ambiguous five-membered histidine ring')
        atoms = [copied.GetAtomWithIdx(idx) for idx in rings[0]]
        require(all(atom.GetIsAromatic() and atom.GetFormalCharge() == 0 for atom in atoms),
                f'{sequence}: expected neutral aromatic histidine ring')
        require(Counter(atom.GetAtomicNum() for atom in atoms) == Counter({6: 3, 7: 2}),
                f'{sequence}: expected imidazole, not another heterocycle')
        nitrogens = [atom for atom in atoms if atom.GetAtomicNum() == 7]
        require(sum(atom.GetTotalNumHs() for atom in nitrogens) == 1,
                f'{sequence}: incorrect neutral imidazole proton count')
        adjacent = [atom for atom in nitrogens if copied.GetBondBetweenAtoms(anchor_idx, atom.GetIdx())]
        require(len(adjacent) == 1, f'{sequence}: incorrect histidine substitution position')
        for atom in nitrogens:
            atom.SetNumExplicitHs(0 if atom.GetIdx() == adjacent[0].GetIdx() else 1)
            atom.SetNoImplicit(True)
    Chem.SanitizeMol(copied)
    return Chem.MolToSmiles(copied, isomericSmiles=True)


def verify_cip(mol, sequence):
    Chem.AssignStereochemistry(mol, cleanIt=True, force=True)
    centers = Chem.FindMolChiralCenters(mol, includeUnassigned=True, includeCIP=True)
    require(all(cip != '?' for _, cip in centers), f'{sequence}: unspecified stereocenter {centers}')
    require(len(centers) == len(sequence) - sequence.count('G') + sequence.count('I') + sequence.count('T'),
            f'{sequence}: wrong number of stereocenters {centers}')
    for residue, (n_idx, alpha_idx, carbonyl_idx, _) in zip(sequence, ordered_backbone(mol, sequence)):
        alpha = mol.GetAtomWithIdx(alpha_idx)
        if residue == 'G':
            require(not alpha.HasProp('_CIPCode'), f'{sequence}: glycine must be achiral')
        else:
            require(alpha.HasProp('_CIPCode'), f'{sequence}: missing alpha stereochemistry')
            expected = 'R' if residue == 'C' else 'S'
            require(alpha.GetProp('_CIPCode') == expected,
                    f'{sequence}: {residue} alpha expected {expected}, got {alpha.GetProp("_CIPCode")}')
        if residue in 'IT':
            beta = [atom for atom in alpha.GetNeighbors() if atom.GetIdx() not in (n_idx, carbonyl_idx)]
            require(len(beta) == 1, f'{sequence}: ambiguous {residue} beta carbon')
            expected = 'S' if residue == 'I' else 'R'
            require(beta[0].HasProp('_CIPCode') and beta[0].GetProp('_CIPCode') == expected,
                    f'{sequence}: {residue} beta expected {expected}')
    return Counter(cip for _, cip in centers)


def run():
    tautomer_equivalences = 0
    for case in CASES:
        sequence, smiles = case['sequence'], case['smiles']
        mol = Chem.MolFromSmiles(smiles)
        reference = Chem.MolFromSequence(sequence, flavor=0)
        require(mol is not None and reference is not None, f'{sequence}: unparsable molecule')
        require(len(Chem.GetMolFrags(mol)) == 1, f'{sequence}: disconnected fragments')
        require(Chem.GetFormalCharge(mol) == 0, f'{sequence}: expected neutral drawing convention')
        formula = rdMolDescriptors.CalcMolFormula(mol)
        require(formula == rdMolDescriptors.CalcMolFormula(reference), f'{sequence}: wrong formula {formula}')
        if sequence in FORMULAS:
            require(formula == FORMULAS[sequence], f'{sequence}: independently calculated formula differs')
        require(verify_cip(mol, sequence) == verify_cip(reference, sequence), f'{sequence}: CIP reference mismatch')
        require(len(mol.GetSubstructMatches(PEPTIDE)) == len(sequence) - 1,
                f'{sequence}: wrong number of backbone peptide bonds')
        canonical = Chem.MolToSmiles(mol, isomericSmiles=True)
        ref_canonical = Chem.MolToSmiles(reference, isomericSmiles=True)
        if canonical != ref_canonical:
            require('H' in sequence, f'{sequence}: unexpected isomeric connectivity difference')
            require(histidine_normalized_smiles(mol, sequence) == histidine_normalized_smiles(reference, sequence),
                    f'{sequence}: connectivity differs even after histidine tautomer normalization')
            tautomer_equivalences += 1
        if sequence == 'PPG':
            require(rdMolDescriptors.CalcNumRings(mol) == 2, 'PPG: expected two proline rings')
    counts = Counter(len(case['sequence']) for case in CASES)
    print(json.dumps({
        'status': 'PASS',
        'rdkit_version': rdBase.rdkitVersion,
        'structures_checked': len(CASES),
        'free_amino_acids': counts[1],
        'dipeptides': counts[2],
        'longer_peptides': sum(count for length, count in counts.items() if length > 2),
        'histidine_tautomer_equivalences': tautomer_equivalences,
        'fixed_formula_fixtures': FORMULAS,
        'checks': ['formula', 'connectivity', 'neutral charge', 'free termini',
                   'ordered alpha/beta CIP', 'no unspecified stereocenters', 'backbone peptide bonds'],
    }, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    run()
