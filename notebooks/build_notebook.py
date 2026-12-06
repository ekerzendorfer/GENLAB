"""Rebuild the self-contained Colab notebook from its reviewable sources."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
NOTEBOOK_NAME = "GPL_ColabFold_V0_1_2.ipynb"


def read(name):
    return (SRC / name).read_text(encoding="utf-8")


def cell(kind, source, ident):
    result = {"cell_type": kind, "id": ident, "metadata": {"id": ident},
              "source": source.splitlines(keepends=True)}
    if kind == "code":
        result.update(execution_count=None, outputs=[])
        result["metadata"]["cellView"] = "form"
    return result


def build():
    pure = "# GPL_PURE_BEGIN\n" + read("core.py") + "# GPL_PURE_END\n"
    return {
        "nbformat": 4, "nbformat_minor": 5,
        "metadata": {"colab": {"name": NOTEBOOK_NAME, "provenance": []},
                     "kernelspec": {"name": "python3", "display_name": "Python 3"},
                     "language_info": {"name": "python"}, "accelerator": "GPU"},
        "cells": [
            cell("markdown", read("intro.md"), "gpl-intro"),
            cell("code", "#@title 1 · Sequenz auswählen oder einfügen\n" + pure + read("input.py"), "gpl-input"),
            cell("code", "#@title 2 · GPU prüfen und ColabFold vorbereiten (einmal pro Laufzeit)\n" + read("install.py"), "gpl-install"),
            cell("code", "#@title 3 · Struktur vorhersagen (startet die Berechnung)\n" + read("predict.py"), "gpl-predict"),
            cell("code", "#@title 4 · Rang-1-Modell ansehen und ein GPL-Ergebnis übernehmen\n" + read("export.py"), "gpl-export"),
            cell("markdown", read("sources.md"), "gpl-sources"),
        ],
    }


if __name__ == "__main__":
    target = ROOT / NOTEBOOK_NAME
    target.write_text(json.dumps(build(), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(target)
