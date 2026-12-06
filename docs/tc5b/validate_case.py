"""Independent checks of the checked-in TC5b teaching data; no network/GPU."""

import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "data" / "tc5b"
CASE = json.loads((DATA / "case.json").read_text(encoding="utf-8"))

# NCBI standard-code reference order; independent of the GENLAB implementation.
# https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi#SG1
AMINO_ACIDS = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG"
BASE_1 = "TTTTTTTTTTTTTTTTCCCCCCCCCCCCCCCCAAAAAAAAAAAAAAAAGGGGGGGGGGGGGGGG"
BASE_2 = "TTTTCCCCAAAAGGGGTTTTCCCCAAAAGGGGTTTTCCCCAAAAGGGGTTTTCCCCAAAAGGGG"
BASE_3 = "TCAG" * 16
CODE = {a + b + c: aa for a, b, c, aa in zip(BASE_1, BASE_2, BASE_3, AMINO_ACIDS)}
RESIDUES = dict(zip("ALA ARG ASN ASP CYS GLN GLU GLY HIS ILE LEU LYS MET PHE PRO SER THR TRP TYR VAL".split(), "ARNDCQEGHILKMFPSTWYV"))


def translate(dna):
    translated = []
    for offset in range(0, len(dna) - 2, 3):
        aa = CODE[dna[offset:offset + 3]]
        if aa == "*":
            return "".join(translated), offset + 1, dna[offset + 3:]
        translated.append(aa)
    return "".join(translated), None, ""


def main():
    checks = []
    original = (DATA / CASE["experimental"]["originalPath"]).read_bytes()
    selected = (DATA / CASE["experimental"]["path"]).read_bytes()
    assert hashlib.sha256(original).hexdigest() == CASE["experimental"]["originalSha256"]
    assert hashlib.sha256(selected).hexdigest() == CASE["experimental"]["sha256"]
    checks.append("Original- und Auswahl-SHA256 stimmen")

    original_lines = original.decode("ascii").splitlines()
    selected_lines = selected.decode("ascii").splitlines()
    original_model1 = []
    active = False
    for line in original_lines:
        if line.startswith("MODEL "):
            active = int(line[10:14]) == 1
        elif line.startswith("ENDMDL"):
            active = False
        elif active and line.startswith(("ATOM  ", "TER   ")) and line[21] == "A":
            original_model1.append(line)
    selected_atoms = [line for line in selected_lines if line.startswith(("ATOM  ", "TER   "))]
    assert selected_atoms == original_model1
    assert [line for line in selected_lines if line.startswith("HELIX ")] == [line for line in original_lines if line.startswith("HELIX ")]
    assert sum(line.startswith("MODEL ") for line in original_lines) == 38
    assert sum(line.startswith("MODEL ") for line in selected_lines) == 1
    checks.append("Auswahl exakt Modell 1/Kette A; ATOM-/TER-Zeilen unverändert; Original enthält 38 Modelle")

    cas = [line for line in selected_atoms if line.startswith("ATOM  ") and line[12:16].strip() == "CA"]
    pdb_sequence = "".join(RESIDUES[line[17:20].strip()] for line in cas)
    entity = json.loads((DATA / "1L2Y_rcsb_entity_1.json").read_text())
    assert pdb_sequence == CASE["sequence"] == entity["entity_poly"]["pdbx_seq_one_letter_code_can"] == "NLYIQWLKDGGPSSGRPPPS"
    assert len(cas) == 20
    assert [int(line[22:26]) for line in cas] == list(range(1, 21))
    assert {line[21] for line in cas} == {"A"}
    checks.append("20 Cα-Reste und PDB-/RCSB-/Beispielsequenz identisch")

    dna = CASE["syntheticCodingDna"]
    assert len(dna) == 63
    assert CASE["rna"] == dna.replace("T", "U")
    assert CASE["translationMode"] == "fragment" and CASE["frame"] == 1
    assert translate(dna) == (CASE["sequence"], 61, "")
    checks.append("63 nt ergeben 20 AS und Stopp ab Base 61; RNA stimmt")

    expected = {
        "w6g": (16, "TGG", "GGG", "NLYIQGLKDGGPSSGRPPPS", 61),
        "n1-synonymous": (3, "AAT", "AAC", "NLYIQWLKDGGPSSGRPPPS", 61),
        "w6-stop": (17, "TGG", "TAG", "NLYIQ", 16),
    }
    for variant in CASE["variants"]:
        position, before, after, sequence, stop = expected[variant["id"]]
        variant_dna = variant["syntheticCodingDna"]
        differences = [n + 1 for n, (a, b) in enumerate(zip(dna, variant_dna)) if a != b]
        assert len(variant_dna) == len(dna) and differences == [position]
        assert variant["nucleotidePosition"] == position
        assert variant["referenceCodon"] == before and variant["variantCodon"] == after
        result, stop_position, remainder = translate(variant_dna)
        assert result == sequence == variant["sequence"] and stop_position == stop
        assert variant["rna"] == variant_dna.replace("T", "U")
        if variant["id"] == "w6-stop":
            assert remainder == dna[18:] and len(remainder) == 45
        assert variant["predictions"] == []
        checks.append(f"{variant['id']}: genau eine Base geändert, Codon/Protein/Stopp korrekt")
    assert CASE["predictions"] == [] and CASE["predictionStatus"] == "pending_real_colabfold_runs"
    checks.append("Experimentelle Quelle und noch fehlende Vorhersagen ausdrücklich getrennt")
    print(json.dumps({"status": "passed", "checks": checks}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
