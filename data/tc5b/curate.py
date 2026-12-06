"""Rebuild the GPL TC5b case from the untouched RCSB PDB download.

No network access and no structural prediction are performed by this script.
Run from any working directory with Python 3.
"""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
SEQUENCE = "NLYIQWLKDGGPSSGRPPPS"
CODONS = "AAT CTG TAT ATT CAA TGG CTG AAA GAT GGT GGT CCT TCT TCT GGT CGT CCT CCT CCT TCT TAA".split()
DNA = "".join(CODONS)
ORIGINAL_SHA256 = "5d1bbb545a312dfff1ae1e64b6d8addecb2f561ddc4011aeb5bee9d1dfcd4438"
THREE_TO_ONE = dict(zip(
    "ALA ARG ASN ASP CYS GLN GLU GLY HIS ILE LEU LYS MET PHE PRO SER THR TRP TYR VAL".split(),
    "ARNDCQEGHILKMFPSTWYV",
))


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def model_atoms(lines: list[str], model: int) -> list[str]:
    selected = []
    current = None
    for line in lines:
        if line.startswith("MODEL "):
            current = int(line[10:14])
        elif line.startswith("ENDMDL"):
            current = None
        elif current == model and line.startswith(("ATOM  ", "TER   ")) and line[21:22] == "A":
            selected.append(line)
    return selected


def residue_sequence(atom_lines: list[str]) -> str:
    residues = {}
    for line in atom_lines:
        if line.startswith("ATOM  "):
            key = (line[21], int(line[22:26]), line[26])
            name = line[17:20].strip()
            assert key not in residues or residues[key] == name, "Conflicting residue names"
            residues[key] = name
    assert list(residues) == [("A", n, " ") for n in range(1, 21)], "Unexpected residue mapping"
    return "".join(THREE_TO_ONE[value] for value in residues.values())


def make_variant(identifier: str, label: str, nucleotide_position: int, from_base: str,
                 to_base: str, aa_change: str, sequence: str, outcome: str,
                 question: str, interpretation: str) -> dict:
    assert DNA[nucleotide_position - 1] == from_base
    variant_dna = DNA[:nucleotide_position - 1] + to_base + DNA[nucleotide_position:]
    codon_index = (nucleotide_position - 1) // 3
    return {
        "id": identifier,
        "label": label,
        "nucleotidePosition": nucleotide_position,
        "from": from_base,
        "to": to_base,
        "residuePosition": codon_index + 1,
        "referenceCodon": DNA[codon_index * 3:codon_index * 3 + 3],
        "variantCodon": variant_dna[codon_index * 3:codon_index * 3 + 3],
        "aaChange": aa_change,
        "outcome": outcome,
        "sequence": sequence,
        "syntheticCodingDna": variant_dna,
        "rna": variant_dna.replace("T", "U"),
        "epistemicStatus": "hypothesis" if outcome == "missense" else "sequence_consequence",
        "structuralStatus": "same_protein_sequence" if outcome == "synonymous" else "not_predicted",
        "learningQuestion": question,
        "interpretation": interpretation,
        "predictions": [],
    }


def main() -> None:
    original = (HERE / "1L2Y_original.pdb").read_bytes()
    assert sha256(original) == ORIGINAL_SHA256, "Original RCSB bytes changed; review source before recuration"
    lines = original.decode("ascii").splitlines()
    models = [int(line[10:14]) for line in lines if line.startswith("MODEL ")]
    assert models == list(range(1, 39)), "Expected 38 consecutively numbered NMR models"
    for model in models:
        assert residue_sequence(model_atoms(lines, model)) == SEQUENCE

    atoms = model_atoms(lines, 1)
    atom_count = sum(line.startswith("ATOM  ") for line in atoms)
    ca_count = sum(line.startswith("ATOM  ") and line[12:16].strip() == "CA" for line in atoms)
    assert ca_count == 20
    header = [
        "HEADER    DE NOVO PROTEIN                         25-FEB-02   1L2Y",
        "TITLE     TC5B: MODEL 1 CHAIN A SELECTED FROM PDB 1L2Y",
        "EXPDTA    SOLUTION NMR",
        "REMARK 900 SELECTED FOR GPL TEACHING; ORIGINAL HAS 38 NMR MODELS.",
        "REMARK 900 SOURCE HTTPS://FILES.RCSB.ORG/DOWNLOAD/1L2Y.PDB",
        "REMARK 900 ATOM AND TER RECORDS PRESERVED; NO COORDINATES MODIFIED.",
        "REMARK 900 MODEL 1 IS AN EXPLICIT REFERENCE CHOICE, NOT A RANKING.",
    ]
    seqres = [line for line in lines if line.startswith("SEQRES") and line[11] == "A"]
    helices = [line for line in lines if line.startswith("HELIX ") and line[19] == "A" and line[31] == "A"]
    selected = ("\n".join(header + seqres + helices + ["MODEL        1"] + atoms + ["ENDMDL", "END"]) + "\n").encode("ascii")
    selected_path = HERE / "1L2Y_model1_chainA.pdb"
    selected_path.write_bytes(selected)

    case = {
        "schema": "gpl-case",
        "schemaVersion": 1,
        "caseVersion": "0.1.0",
        "id": "tc5b",
        "title": "Trp-cage / TC5b",
        "status": "sequence-and-experimental-reference",
        "sequence": SEQUENCE,
        "length": len(SEQUENCE),
        "syntheticCodingDna": DNA,
        "syntheticCodingDnaGrouped": " ".join(CODONS),
        "rna": DNA.replace("T", "U"),
        "codingNucleotideCount": 60,
        "inputNucleotideCount": 63,
        "terminalStopCodon": "TAA",
        "translationMode": "fragment",
        "frame": 1,
        "geneticCode": 1,
        "nucleotideProvenance": "synthetic_example",
        "nucleotideExplanation": "Diese Codonfolge ist eine mögliche synthetische Codierung der TC5b-Sequenz. Sie ist kein nachgewiesenes natürliches Gen. Der Fragmentmodus erhält den N-terminalen Asn-Rest ohne zusätzliches Methionin. 60 codierende Basen plus TAA ergeben 63 Eingabebasen.",
        "experimental": {
            "kind": "experimental",
            "pdbId": "1L2Y",
            "chain": "A",
            "model": 1,
            "method": "SOLUTION NMR",
            "path": selected_path.name,
            "format": "pdb",
            "sha256": sha256(selected),
            "source": "https://www.rcsb.org/structure/1L2Y",
            "downloadUrl": "https://files.rcsb.org/download/1L2Y.pdb",
            "originalPath": "1L2Y_original.pdb",
            "originalSha256": ORIGINAL_SHA256,
            "retrievedDate": "2026-12-06",
            "entryVersion": "1.5",
            "entryRevisionDate": "2024-05-08",
            "ensembleModelCount": 38,
            "depositedResidueCount": 20,
            "modeledResidueCount": 20,
            "coordinateAtomCountIncludingHydrogens": atom_count,
            "caAtomCount": ca_count,
            "sequence": SEQUENCE,
            "residueMap": [{"sequencePosition": n, "chain": "A", "residueNumber": n, "insertionCode": ""} for n in range(1, 21)],
            "selectionExplanation": "Modell 1 aus dem eingereichten NMR-Ensemble. Die Auswahl ist kein Qualitätsrang; die 38 Modelle sind keine gemessenen Gleichgewichtshäufigkeiten. Die Koordinaten wurden unverändert übernommen.",
            "confidenceExplanation": "Experimentelle NMR-Referenz. Die B-Faktor-Spalte wird nicht als pLDDT interpretiert.",
        },
        "predictions": [],
        "predictionStatus": "pending_real_colabfold_runs",
        "variants": [
            make_variant("w6g", "W6G · Trp wird Gly", 16, "T", "G", "W6G", "NLYIQGLKDGGPSSGRPPPS", "missense",
                         "Welche Folgen könnte der Ersatz des großen Trp-Seitenrests durch Gly für die räumliche Anordnung haben?",
                         "Forschungsvariante. Die Übersetzungsänderung ist festgelegt; Struktur und Stabilität werden hier nicht als experimentell bestimmt behauptet. Ähnliche KI-Modelle würden eine biologische Wirkung nicht ausschließen."),
            make_variant("n1-synonymous", "Synonym · Asn bleibt Asn", 3, "T", "C", "N1=", SEQUENCE, "synonymous",
                         "Warum bleibt die Aminosäurefolge trotz verändertem Codon gleich?",
                         "Identische Proteinsequenz. Ein Proteinstrukturmodell kann weiterverwendet werden. Mögliche Wirkungen auf RNA oder Translation werden in diesem Modell nicht berechnet."),
            make_variant("w6-stop", "W6* · vorzeitiger Stopp", 17, "G", "A", "W6*", "NLYIQ", "nonsense",
                         "An welcher Stelle endet die Übersetzung, und welche Basen bleiben danach unübersetzt?",
                         "Das Übersetzungsmodell endet vor Position 6. Es sagt nicht voraus, wie viel dieses kurzen Produkts in einer Zelle entsteht oder ob es stabil gefaltet vorliegt."),
        ],
        "sources": [
            {"id": "rcsb-1l2y", "kind": "experimental_structure", "url": "https://www.rcsb.org/structure/1L2Y", "doi": "10.2210/pdb1L2Y/pdb"},
            {"id": "neidigh-2002", "kind": "primary_research", "title": "Designing a 20-residue protein", "doi": "10.1038/nsb798", "url": "https://doi.org/10.1038/nsb798"},
            {"id": "ncbi-code-1", "kind": "reference", "url": "https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi#SG1"},
        ],
    }
    (HERE / "case.json").write_text(json.dumps(case, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (HERE / "TC5b.fasta").write_text(">TC5b_A source=PDB:1L2Y chain=A length=20\n" + SEQUENCE + "\n", encoding="ascii")
    (HERE / "TC5b_W6G.fasta").write_text(">TC5b_W6G_B source=synthetic_variant_of_TC5b length=20 structure=not_predicted\nNLYIQGLKDGGPSSGRPPPS\n", encoding="ascii")
    print(json.dumps({"selectedBytes": len(selected), "selectedSha256": sha256(selected), "atomCount": atom_count, "caCount": ca_count, "allModelsChecked": len(models), "sequence": SEQUENCE}, ensure_ascii=False))


if __name__ == "__main__":
    main()
