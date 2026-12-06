import os
import sys
import subprocess
import importlib.metadata as metadata

# A repeated preparation must never retain an earlier successful GPU check.
GPL_READY_REVISION = None
gpu_name = None

if "COLABFOLD_REVISION" not in globals():
    raise RuntimeError("Bitte zuerst Schritt 1 ausführen.")
try:
    gpu_check = subprocess.run(["nvidia-smi", "--query-gpu=name", "--format=csv,noheader"],
                               capture_output=True, text=True, timeout=15, check=True)
    gpu_name = gpu_check.stdout.strip()
    if not gpu_name:
        raise RuntimeError("Kein GPU-Name gemeldet.")
except FileNotFoundError:
    raise RuntimeError(
        "GPU-Laufzeit noch nicht eingerichtet: In dieser Sitzung fehlt nvidia-smi, "
        "das Abfrageprogramm für NVIDIA-GPUs. In Colab: Laufzeit → Laufzeittyp ändern → "
        "Hardwarebeschleuniger → T4 GPU (oder eine andere angebotene NVIDIA-GPU) → Speichern. "
        "Danach Zelle 1 und Zelle 2 erneut ausführen. Erst wenn ‚Bereit‘ erscheint, Zelle 3 starten. "
        "Falls Colab derzeit keine GPU zuteilt, den Fold-Lauf später versuchen. "
        "Sequenz, RNA-Schema und experimentelle TC5b-Referenz bleiben im GENLAB zugänglich."
    ) from None
except (OSError, subprocess.SubprocessError, RuntimeError) as exc:
    raise RuntimeError("Die NVIDIA-GPU konnte nicht bestätigt werden. In Colab: Laufzeit → Laufzeittyp ändern → "
                       "Hardwarebeschleuniger → T4 GPU (oder eine andere angebotene NVIDIA-GPU) → Speichern. "
                       "Danach Zelle 1 und Zelle 2 erneut ausführen. Falls bereits eine GPU gewählt ist, "
                       "die folgende technische Fehlermeldung für die Erprobung aufbewahren.") from exc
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
