from datetime import datetime, timezone
import time
import uuid

if not globals().get("GPL_READY_REVISION") or globals().get("GPL_READY_REVISION") != globals().get("COLABFOLD_REVISION"):
    raise RuntimeError("Bitte zuerst Schritt 2 erfolgreich abschließen.")
request = snapshot_input()
gpl_last_run = None
gpl_current_result = None
with gpl_export_output:
    clear_output(wait=True)
    print("Die neue Vorhersage läuft. Noch kein neues Ergebnis verfügbar.")
sequence = request["sequence"]
settings = {
    "modelType": "alphafold2_ptm", "msaMode": request["msaMode"], "templates": False,
    "numModels": 5, "numRecycles": 3, "recycleEarlyStopTolerance": 0.0,
    "numSeeds": 1, "randomSeed": 0, "dropout": False,
    "numRelax": 0, "rankBy": "plddt", "modelOrder": [1, 2, 3, 4, 5],
    "maxMsa": "auto", "useFastKernels": False,
}
started_at = datetime.now(timezone.utc).isoformat()
fingerprint = hashlib.sha256(sequence.encode("ascii")).hexdigest()
jobname = "gpl_" + fingerprint[:12] + "_" + uuid.uuid4().hex[:8]
result_dir = Path("/content/gpl_runs") / jobname
result_dir.mkdir(parents=True, exist_ok=False)
(result_dir / "input.fasta").write_text(f">{jobname}\n{sequence}\n", encoding="utf-8")
(result_dir / "gpl_request.json").write_text(json.dumps({"request": request, "settings": settings,
    "startedAt": started_at, "colabfoldRevision": COLABFOLD_REVISION}, indent=2, ensure_ascii=False), encoding="utf-8")
print(f"Starte {request['label']} · {len(sequence)} Aminosäuren")
print("Job:", jobname)
print("Fünf Modelle · Rangfolge nach mittlerem pLDDT · keine Strukturvorlagen · keine Relaxierung")
if request["msaMode"] == "mmseqs2_uniref_env":
    print("Die Sequenz wird an den öffentlichen MMseqs2-Dienst übermittelt. Suchdienst und Colab bestimmen die Wartezeit mit.")
else:
    print("Nur Einzel-Sequenz: keine Suche verwandter Sequenzen. Diesen Modus auch für den Vergleichspartner verwenden.")
print("Colab offen lassen. Erst nach „Vorhersage abgeschlossen“ mit Schritt 4 fortfahren.")

from colabfold.download import download_alphafold_params
from colabfold.batch import run
from colabfold.utils import setup_logging
setup_logging(result_dir / "log.txt")
parameter_dir = Path("/content")
download_alphafold_params(settings["modelType"], parameter_dir)
timer = time.monotonic()
results = run(
    queries=[(jobname, sequence, None, None)], result_dir=result_dir,
    num_models=5, is_complex=False, model_type="alphafold2_ptm",
    msa_mode=request["msaMode"], use_templates=False, custom_template_path=None,
    num_recycles=3, recycle_early_stop_tolerance=0.0,
    model_order=[1, 2, 3, 4, 5], num_seeds=1, random_seed=0,
    num_relax=0, use_dropout=False, use_fast_kernels=False,
    data_dir=parameter_dir, keep_existing_results=False, rank_by="plddt",
    pair_mode="unpaired", pairing_strategy="greedy", stop_at_score=100.0,
    zip_results=False, save_all=False, save_recycles=False, max_msa=None,
    use_cluster_profile=True, calc_extra_ptm=False, dpi=120,
    user_agent=f"gpl-colabfold-notebook/{GPL_NOTEBOOK_VERSION}",
)
tag, pdb_path, scores_path = select_rank_one(result_dir, jobname, results)
completed_at = datetime.now(timezone.utc).isoformat()
versions = {}
for package in ("colabfold", "alphafold-colabfold", "jax", "jaxlib", "numpy", "dm-haiku", "py3Dmol"):
    try:
        versions[package] = metadata.version(package)
    except metadata.PackageNotFoundError:
        versions[package] = "nicht ermittelt"
msa_files = {}
for msa_path in sorted(result_dir.glob("*.a3m")):
    msa_files[msa_path.name] = hashlib.sha256(msa_path.read_bytes()).hexdigest()
provenance = {
    "kind": "colabfold", "software": "ColabFold", "version": metadata.version("colabfold"),
    "revision": COLABFOLD_REVISION, "repository": COLABFOLD_REPOSITORY,
    "notebookVersion": GPL_NOTEBOOK_VERSION, "createdAt": completed_at,
    "startedAt": started_at, "settings": settings, "packages": versions,
    "gpu": gpu_name, "python": sys.version.split()[0], "jobId": jobname,
    "msaFilesSha256": msa_files,
    "msaDatabaseVersion": "Der öffentliche Suchdienst liefert hier keine fest gepinnte Datenbankversion.",
    "inputFormat": request["inputFormat"],
}
package = build_gpl_result(sequence, request["label"], pdb_path.read_text(encoding="utf-8"),
                           json.loads(scores_path.read_text(encoding="utf-8")), provenance, tag)
output_path = result_dir / (jobname + ".gpl.json")
output_path.write_text(json.dumps(package, ensure_ascii=False, indent=2, allow_nan=False), encoding="utf-8")
gpl_last_run = {"request": request, "package": package, "path": output_path,
                "pdbPath": pdb_path, "resultDir": result_dir,
                "elapsedSeconds": round(time.monotonic() - timer, 1)}
print("Vorhersage abgeschlossen. Rang 1, Modellsequenz und Vertrauenswerte wurden geprüft.")
print("Mittlerer pLDDT:", package["confidence"]["meanPlddt"])
print("Jetzt Schritt 4 ausführen. Die gemessene Zeit dieses Laufs ist keine Laufzeitgarantie für weitere Versuche.")
