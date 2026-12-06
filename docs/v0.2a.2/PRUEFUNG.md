# TC5b-Lernweg · GENLAB V0.2a.2 und GPL V0.1b

## Daten und Rechenweg

Die beiden GPL-Ergebnisdateien sind bytegleiche Kopien der vom Autor am
6. Dezember 2026 bereitgestellten Exporte. Das eingebettete PDB stimmt in beiden
Fällen bytegenau mit dem jeweils separat gelieferten PDB überein. Die separat
gelieferten PDBs werden daher nicht redundant mitgeführt. Die Prüfsummen der
Exporte und Koordinaten stehen in [comparison.json](../../data/tc5b/fold/comparison.json).

Beide Läufe nutzen Notebook V0.1.1, ColabFold 1.6.3, AlphaFold2-pTM, dieselben
Paketversionen, eine Tesla T4, MMseqs2, fünf Modelle, drei Recycles, Seed 0,
keine Templates und keine Relaxierung. Sie liefern je das nach mittlerem
pLDDT ranghöchste Modell. A stammt aus Modellnetz 5, B aus Modellnetz 1.
Die MSA ist sequenzabhängig; identische Einstellungen bedeuten keine identische
MSA. Die übrigen vier Modelle je Lauf sind in diesen Exporten nicht enthalten.

| Geprüfter Vergleich | Ergebnis |
|---|---:|
| A · 20 AS · mittlerer pLDDT | 94,885 |
| B · 20 AS · mittlerer pLDDT | 65,7885 |
| A gegen B · Cα-RMSD | 3,102383 Å |
| A gegen 1L2Y / Kette A / Modell 1 · Cα-RMSD | 0,691757 Å |
| A gegen jedes der 38 1L2Y-Modelle · Minimum / Median / Maximum | 0,445498 / 0,809469 / 1,208638 Å |
| 703 Paarvergleiche innerhalb von 1L2Y · Minimum / Median / Maximum | 0,224513 / 0,657914 / 1,386933 Å |

Pro Paar werden die 20 entsprechenden Cα-Atome durch eine eigene starre
Drehung und Verschiebung ausgerichtet. Keine Ausreißer werden herausgeschnitten.
Die Auswertung verwendet eine unabhängige SVD (NumPy). Das GENLAB richtet zur
Anzeige per Quaternionen aus und wird gegen diese Zahlen geprüft. Die 3D-Ansicht
zeigt bewusst Modell 1; daraus wird kein experimentell privilegiertes Modell.
Die 38 NMR-Konformere sind keine Zeitserie und keine 38 unabhängigen Messungen.
Ein Rückgratvergleich erfasst zudem nicht alle Seitenkettenlagen. Die gute
Übereinstimmung von A ist eine Referenzprüfung, kein unabhängiger Blindtest.

Das pLDDT-Diagramm vergleicht dieselben beiden Rang-1-Modelle. Für B liegt in
diesem Lernweg keine experimentelle Struktur vor. Niedrigeres Modellvertrauen
ist kein Nachweis einer Entfaltung oder einer bestimmten Stabilitätsänderung.
Die PAE-Daten bleiben in den Originaldateien erhalten; eine Heatmap ist
in dieser Version nicht erforderlich.

## Fachquellen

- [1L2Y · experimentelle NMR-Angaben](https://www.rcsb.org/experimental/1L2Y).
- [Neidigh, Fesinmeyer und Andersen · Designing a 20-residue protein](https://doi.org/10.1038/nsb798).
  Die Originalarbeit beschreibt den hydrophoben Trp-Käfig und die Anordnung
  der Seitenketten um Trp6.
- [Barua et al. · The Trp-cage: optimizing the stability of a globular miniprotein](https://pmc.ncbi.nlm.nih.gov/articles/PMC3166533/).
  Behandelt experimentelle Befunde zu anderen Austauschen an Trp6 (W6F und W6H).
- [Wu et al. · The Trp-cage miniprotein with single-site mutations](https://www.sciencedirect.com/science/article/abs/pii/S2210271X11003136).
  Untersucht unter anderem W6G mit Molekulardynamik. Das ist keine
  experimentelle Bestätigung des hier gezeigten W6G-Modells.
- [EMBL-EBI · Stärken und Grenzen von AlphaFold](https://www.ebi.ac.uk/training/online/courses/alphafold/an-introductory-guide-to-its-strengths-and-limitations/strengths-and-limitations-of-alphafold/).

## Reproduzieren

```bash
python scripts/check-tc5b-fold.py
python scripts/build-v0.2a.2.py
GENLAB_HTML=versions/v0.2a.2/index.html node --test tests/core.test.mjs tests/v0.2a.1/*.test.mjs tests/v0.2a.2/*.test.mjs
```

Der optionale Parameter `--upload-dir` des Auswertungsskripts prüft zusätzlich
die vom Autor separat gelieferten PDB-Dateien. Die Testdatei V0.2a.2 überprüft
Originaldaten, eingebettete Datensätze, Sequenzzuordnung und Fit-Übereinstimmung.

## Ergebnis der Entwicklungsprüfung

45 JavaScript-Testgruppen und 10 Notebook-Testgruppen bestanden. Die neue
Prüffassung wurde vom Hub aus im Browser geöffnet. Geprüft wurden UGG → Trp,
W6G und GGG → Gly, beide geometrischen Vergleiche, 20 Diagramm-Einzelwerte,
Positionswechsel, Protokollkopie, die Sperre von B beim vorzeitigen Stopp und
die Wiederverwendung desselben Modells nach synonymem Austausch. Die beiden
bestehenden CA2-Ziele blieben gleich. Für die Abnahme ist eine direkt lesbare
[HTML-Anleitung](ABNAHME.html) vorhanden.

Der Prüf-Browser stellt kein WebGL bereit. Für beide Vergleiche wurden je zwei
Cα-Kurven in der SVG-Ersatzansicht dargestellt; der Wechsel XY → XZ ändert die
Projektion wie vorgesehen. Die Werte im Diagramm, die Zuordnung und die
RMSD-Ausgabe benötigen kein WebGL. Drehen, Einpassen, 3D-Restmarkierung und
pLDDT-Färbung im Molekül bleiben Prüfungen am Zielgerät.
