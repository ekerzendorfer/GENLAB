## Quellen, Nachvollziehbarkeit und Grenzen

- Grundlage: [offizielles ColabFold-Notebook, feste Revision](https://github.com/sokrypton/ColabFold/blob/eb061aa6706959fdffe15e86d27ca08083d6ed8d/AlphaFold2.ipynb) und [zugehörige Batch-Schnittstelle](https://github.com/sokrypton/ColabFold/blob/eb061aa6706959fdffe15e86d27ca08083d6ed8d/colabfold/batch.py).
- Methode: [Mirdita et al., ColabFold, Nature Methods 2022](https://doi.org/10.1038/s41592-022-01488-1).
- Experimentelle TC5b-Referenz: [PDB 1L2Y, Kette A, 20 AS, Lösungs-NMR](https://www.rcsb.org/structure/1L2Y). Das dortige NMR-Modell ist **keine KI-Vorhersage** und wird hier nicht als solche verwendet.
- GB1-Domäne, 56 Aminosäuren. [Röntgenstruktur 1PGA](https://www.rcsb.org/structure/1PGA) · [Sequenz der Kette A](https://www.rcsb.org/fasta/entry/1PGA/display).
- Ubiquitin, 76 Aminosäuren. [Röntgenstruktur 1UBQ](https://www.rcsb.org/structure/1UBQ) · [Sequenz der Kette A](https://www.rcsb.org/fasta/entry/1UBQ/display).
- Modellgrenzen: [EMBL-EBI: Stärken und Grenzen von AlphaFold2](https://www.ebi.ac.uk/training/online/courses/alphafold/an-introductory-guide-to-its-strengths-and-limitations/strengths-and-limitations-of-alphafold/).
- Ressourcen: [Google-Colab-FAQ](https://research.google.com/colaboratory/faq.html).
- Vollständige ursprüngliche Bedienoberfläche: [offizielles ColabFold-Notebook](https://colab.research.google.com/github/sokrypton/ColabFold/blob/main/AlphaFold2.ipynb).

**Reproduzierbarkeit:** Der ColabFold-Quellcode ist auf den angegebenen Commit festgelegt. Die Colab-Laufzeit und ihre Abhängigkeiten sowie die öffentlichen MSA-Datenbanken sind dadurch nicht vollständig eingefroren. Die tatsächlich verwendeten Paketversionen, Recheneinstellungen, Zeitpunkte und Prüfsummen der MSA-Dateien werden im GPL-Ergebnis festgehalten. Bei einem Vergleich gleiche Einstellungen verwenden; auch dann können erneut gestartete Läufe abweichen.

**Umfang:** Einzelketten mit den 20 kanonischen Aminosäuren; Arbeitsgrenze 500 AS. Keine Komplexe, Wirkstoffmoleküle, Disulfidvorgaben oder Strukturvorlagen. Kein automatischer Nachweis von Mutationseffekten.

**Credits:** GPL-Unterrichtsablauf: Mag. Erich Kerzendorfer, in Zusammenarbeit mit ChatGPT. Berechnung: ColabFold/AlphaFold2; Darstellung: py3Dmol/3Dmol.js. ColabFold ist MIT-lizenziert (Copyright 2021 Sergey Ovchinnikov); der vollständige Lizenztext liegt in `notebooks/COLABFOLD_LICENSE.txt`. AlphaFold2-Code und Modellparameter haben eigene Lizenzen, siehe [AlphaFold](https://github.com/google-deepmind/alphafold#license).
