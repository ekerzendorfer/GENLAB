"""Pure input/export helpers embedded into the GPL notebook; no Colab dependency."""
import base64
import hashlib
import json
import math
import re
from pathlib import Path

GPL_NOTEBOOK_VERSION = "0.1.3"
COLABFOLD_REVISION = "eb061aa6706959fdffe15e86d27ca08083d6ed8d"
COLABFOLD_REPOSITORY = "https://github.com/sokrypton/ColabFold"
TC5B_A = "NLYIQWLKDGGPSSGRPPPS"
TC5B_B = "NLYIQGLKDGGPSSGRPPPS"
CANONICAL = set("ACDEFGHIKLMNPQRSTVWY")
MAX_RESIDUES = 500  # Arbeitsgrenze dieses Basisnotebooks, keine biologische Grenze.
AA3 = dict(zip(
    "ALA CYS ASP GLU PHE GLY HIS ILE LYS LEU MET ASN PRO GLN ARG SER THR VAL TRP TYR".split(),
    "ACDEFGHIKLMNPQRSTVWY"))


def parse_protein_input(text):
    """One canonical protein sequence; normalize whitespace and case only."""
    if not isinstance(text, str):
        raise ValueError("Bitte eine Proteinsequenz oder ein einzelnes Protein-FASTA eingeben.")
    lines = [line.strip() for line in text.strip().splitlines() if line.strip()]
    if not lines:
        raise ValueError("Die Sequenz fehlt.")
    header = None
    if lines[0].startswith(">"):
        header = lines.pop(0)[1:].strip()
        if not header:
            raise ValueError("Die FASTA-Kopfzeile benötigt einen Namen nach >.")
    if any(line.startswith(">") for line in lines):
        raise ValueError("Bitte genau einen FASTA-Eintrag verwenden. A und B werden getrennt berechnet.")
    raw_sequence = "".join("".join(lines).split())
    if not raw_sequence:
        raise ValueError("Die Proteinsequenz fehlt nach der FASTA-Kopfzeile.")
    bad = [(i + 1, char) for i, char in enumerate(raw_sequence)
           if not char.isascii() or char.upper() not in CANONICAL]
    if bad:
        details = ", ".join(f"{char!r} an Position {pos}" for pos, char in bad[:8])
        raise ValueError("Nur die 20 üblichen Aminosäuren im Einbuchstabencode sind erlaubt: " + details +
                         ". Stopps, Lücken, Zahlen und : für Komplexe bitte nicht übernehmen.")
    sequence = raw_sequence.upper()
    if len(sequence) > MAX_RESIDUES:
        raise ValueError(f"Dieses Basisnotebook ist auf {MAX_RESIDUES} Aminosäuren pro Einzelkette begrenzt. "
                         "Die Eingabe wurde nicht gekürzt.")
    return {"sequence": sequence, "header": header,
            "inputFormat": "protein-fasta" if header is not None else "protein-sequence"}


def read_sequence_upload(upload):
    """Read either ipywidgets 7 (dict) or 8 (tuple) upload data."""
    files = list(upload.values()) if isinstance(upload, dict) else list(upload)
    if len(files) != 1:
        raise ValueError("Bitte genau eine Sequenzdatei auswählen.")
    content = files[0]["content"]
    if len(content) > 65536:
        raise ValueError("Die Sequenzdatei ist zu groß (maximal 64 KiB).")
    try:
        text = bytes(content).decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise ValueError("Bitte eine UTF-8-Textdatei mit der Sequenz auswählen.") from exc
    parse_protein_input(text)
    return text


def initial_input(encoded):
    """Decode optional GENLAB data as JSON. Never evaluate labels as Python."""
    if not encoded:
        return "", ""
    payload = json.loads(base64.b64decode(encoded, validate=True).decode("utf-8"))
    sequence = parse_protein_input(payload["sequence"])["sequence"]
    label = payload["label"]
    if not isinstance(label, str) or not label.strip() or len(label.splitlines()) != 1:
        raise ValueError("Die übergebene Sequenz benötigt einen einzeiligen Namen.")
    return sequence, label


def pdb_chain_sequence(pdb_text):
    """Strict assignment for one complete, canonical ColabFold monomer."""
    if not isinstance(pdb_text, str) or not pdb_text.strip():
        raise ValueError("Das PDB-Modell fehlt.")
    model_count = 0
    all_residues = set()
    ca = {}
    chains = set()
    for line in pdb_text.splitlines():
        if line.startswith("MODEL "):
            model_count += 1
            if model_count > 1:
                raise ValueError("Das GPL-Ergebnis darf nur ein Strukturmodell enthalten.")
        if not line.startswith("ATOM  "):
            if line.startswith("HETATM"):
                raise ValueError("Dieses Einzelketten-Notebook exportiert keine HETATM-Reste oder Liganden.")
            continue
        if len(line) < 66:
            raise ValueError("Unvollständige ATOM-Zeile im PDB-Modell.")
        if line[16:17].strip():
            raise ValueError("Dieses Einzelmodell darf keine alternativen Atomlagen enthalten.")
        resn = line[17:20].strip()
        if resn not in AA3:
            raise ValueError("Nichtkanonischer Rest im PDB-Modell: " + resn)
        chain = line[21:22]
        key = (chain, line[22:26].strip(), line[26:27])
        chains.add(chain)
        all_residues.add(key)
        if line[12:16].strip() != "CA":
            continue
        if key in ca:
            raise ValueError("Mehrdeutige CA-Atome im PDB-Modell.")
        try:
            coords = [float(line[a:b]) for a, b in ((30, 38), (38, 46), (46, 54))]
            confidence = float(line[60:66])
        except ValueError as exc:
            raise ValueError("Ungültige Koordinaten oder Vertrauenswerte im PDB-Modell.") from exc
        if not all(math.isfinite(x) for x in coords) or not math.isfinite(confidence):
            raise ValueError("Nichtendliche Zahlen im PDB-Modell.")
        if not 0 <= confidence <= 100:
            raise ValueError("PDB-pLDDT außerhalb von 0 bis 100.")
        ca[key] = (AA3[resn], confidence)
    if len(chains) != 1 or not ca:
        raise ValueError("Erwartet wird genau eine vollständige Proteinkette.")
    if set(ca) != all_residues:
        raise ValueError("Mindestens einem Rest fehlt das CA-Atom; keine vollständige Sequenzzuordnung.")
    return "".join(item[0] for item in ca.values()), [item[1] for item in ca.values()]


def validate_confidence(scores, length, pdb_plddt):
    values = scores.get("plddt") if isinstance(scores, dict) else None
    if not isinstance(values, list) or len(values) != length:
        raise ValueError("Die pLDDT-Liste passt nicht zur Sequenzlänge.")
    if any(isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v)
           or not 0 <= v <= 100 for v in values):
        raise ValueError("Die pLDDT-Liste enthält ungültige Werte.")
    if any(abs(a - b) > 0.051 for a, b in zip(values, pdb_plddt)):
        raise ValueError("PDB und scores.json gehören nicht zu denselben Vertrauenswerten.")
    result = {"metric": "pLDDT", "plddt": values,
              "meanPlddt": round(sum(values) / len(values), 2)}
    if "pae" in scores:
        pae = scores["pae"]
        if not isinstance(pae, list) or len(pae) != length:
            raise ValueError("Die PAE-Matrix passt nicht zur Sequenzlänge.")
        for row in pae:
            if not isinstance(row, list) or len(row) != length:
                raise ValueError("Die PAE-Matrix ist nicht quadratisch.")
            if any(isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v)
                   or v < 0 for v in row):
                raise ValueError("Die PAE-Matrix enthält ungültige Werte.")
        result["pae"] = pae
        result["paeUnit"] = "angstrom"
    return result


def select_rank_one(result_dir, jobname, results):
    """Select only the returned rank of this completed job, without a glob."""
    directory = Path(result_dir)
    ranks = results.get("rank") if isinstance(results, dict) else None
    if not isinstance(ranks, list) or len(ranks) != 1 or not ranks[0]:
        raise ValueError("Die Vorhersage lieferte kein eindeutiges Ergebnis. Bitte das Laufprotokoll prüfen.")
    tag = ranks[0][0]
    if not isinstance(tag, str) or not re.fullmatch(r"rank_001_[A-Za-z0-9_]+", tag):
        raise ValueError("Die ColabFold-Rangkennung ist unerwartet. Kein Ergebnis wird geraten.")
    if not re.fullmatch(r"[A-Za-z0-9_]+", jobname):
        raise ValueError("Ungültiger interner Jobname.")
    if not (directory / (jobname + ".done.txt")).is_file():
        raise ValueError("ColabFold hat den Job nicht vollständig abgeschlossen.")
    pdb_path = directory / f"{jobname}_unrelaxed_{tag}.pdb"
    scores_path = directory / f"{jobname}_scores_{tag}.json"
    if not pdb_path.is_file() or not scores_path.is_file():
        raise ValueError("Zum Rang-1-Modell fehlen PDB oder scores.json.")
    return tag, pdb_path, scores_path


def build_gpl_result(sequence, label, pdb_text, scores, provenance, tag):
    parsed = parse_protein_input(sequence)
    if parsed["sequence"] != sequence:
        raise ValueError("Interner Sequenzfehler: Eingabe ist nicht normalisiert.")
    model_sequence, pdb_plddt = pdb_chain_sequence(pdb_text)
    if model_sequence != sequence:
        raise ValueError("Modell und eingegebene Sequenz stimmen nicht exakt überein. Kein GPL-Export erstellt.")
    confidence = validate_confidence(scores, len(sequence), pdb_plddt)
    required = ("kind", "software", "revision", "createdAt", "settings")
    if not isinstance(provenance, dict) or any(k not in provenance for k in required):
        raise ValueError("Die Herkunftsangaben sind unvollständig.")
    if provenance["kind"] != "colabfold" or provenance["revision"] != COLABFOLD_REVISION:
        raise ValueError("Die dokumentierte Software-Revision passt nicht zu diesem Notebook.")
    return {"schema": "gpl-fold-result", "schemaVersion": 1,
            "sequence": sequence, "label": str(label),
            "sequenceSha256": hashlib.sha256(sequence.encode("ascii")).hexdigest(),
            "provenance": provenance,
            "model": {"format": "pdb", "text": pdb_text, "rank": 1,
                      "rankBy": "mean_plddt", "relaxed": False, "colabfoldTag": tag,
                      "sha256": hashlib.sha256(pdb_text.encode("utf-8")).hexdigest()},
            "confidence": confidence}
