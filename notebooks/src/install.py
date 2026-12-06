import os
import sys
import subprocess
import importlib.metadata as metadata

if "COLABFOLD_REVISION" not in globals():
    raise RuntimeError("Bitte zuerst Schritt 1 ausführen.")
try:
    gpu_check = subprocess.run(["nvidia-smi", "--query-gpu=name", "--format=csv,noheader"],
                               capture_output=True, text=True, timeout=15, check=True)
    gpu_name = gpu_check.stdout.strip()
    if not gpu_name:
        raise RuntimeError("Kein GPU-Name gemeldet.")
except (OSError, subprocess.SubprocessError, RuntimeError) as exc:
    raise RuntimeError("Keine GPU verfügbar. In Colab: Laufzeit → Laufzeittyp ändern → GPU. "
                       "Wenn keine GPU zugeteilt wird, später erneut versuchen oder das vorbereitete GENLAB-Beispiel verwenden.") from exc
print("Zugewiesene GPU:", gpu_name)


def installed_commit():
    try:
        dist = metadata.distribution("colabfold")
        direct = json.loads(dist.read_text("direct_url.json") or "{}")
        return direct.get("vcs_info", {}).get("commit_id")
    except (metadata.PackageNotFoundError, ValueError):
        return None


if installed_commit() != COLABFOLD_REVISION:
    if "colabfold" in sys.modules or "colabfold.batch" in sys.modules:
        raise RuntimeError("Eine andere ColabFold-Version ist bereits geladen. Bitte eine neue Laufzeit starten "
                           "und dieses Notebook von Schritt 1 an ausführen.")
    print("Installiere ColabFold aus der festgelegten Quellcode-Revision. Das kann einige Minuten dauern.")
    subprocess.run([sys.executable, "-m", "pip", "install", "--quiet", "--no-warn-script-location",
                    "--upgrade", f"colabfold[alphafold-minus-jax] @ git+{COLABFOLD_REPOSITORY}@{COLABFOLD_REVISION}"], check=True)
if installed_commit() != COLABFOLD_REVISION:
    raise RuntimeError("Die installierte ColabFold-Revision konnte nicht bestätigt werden.")
try:
    import jax
    gpu_devices = [device for device in jax.devices() if device.platform == "gpu"]
except Exception as exc:
    raise RuntimeError("JAX konnte die Colab-GPU nicht verwenden. Bitte eine neue GPU-Laufzeit starten "
                       "und die Schritte 1 und 2 wiederholen. Die Fehlermeldung für die Erprobung aufbewahren.") from exc
if not gpu_devices:
    raise RuntimeError("Die GPU ist vorhanden, aber JAX verwendet sie nicht. Bitte eine neue GPU-Laufzeit starten.")
GPL_READY_REVISION = COLABFOLD_REVISION
print("Bereit: ColabFold", metadata.version("colabfold"), "· JAX", metadata.version("jax"))
print("Die Abhängigkeiten folgen der aktuellen Colab-Umgebung; ihre tatsächlichen Versionen werden im Ergebnis gespeichert.")
print("Jetzt Schritt 3 starten. Die Modellparameter werden beim ersten Lauf zusätzlich heruntergeladen.")
