# GPL-ColabFold V0.1.3

**Freier Durchlauf für eine eigene Proteinkette.** Öffne das [Notebook V0.1.3](GPL_ColabFold_V0_1_3.ipynb) oder lade im GENLAB die für Form A oder B ausgefüllte Notebook-Kopie herunter und öffne sie in Colab über **Datei → Notebook hochladen**. In der allgemeinen Version startet Zelle 1 mit **Eigene Sequenz**. Füge einzelne FASTA oder Einbuchstabencode ein oder wähle **FASTA laden**. **Sequenz prüfen** zeigt Name, Länge und die vollständige Sequenz. Eine FASTA-Kopfzeile liefert automatisch den Namen, sofern das Namensfeld leer ist. Die Arbeitsgrenze beträgt 500 Aminosäuren.

Nach der Eingabe die Zellen 2 bis 4 ausführen und **GPL-Ergebnis herunterladen** wählen. Für B erst das A-Ergebnis sichern, dann im bereits angezeigten Eingabefeld B einfügen oder laden, erneut prüfen und die Zellen 3 und 4 in derselben GPU-Sitzung wiederholen. A und B jeweils dem passenden GENLAB-Feld zuordnen.

## Vorversion V0.1.2

[Notebook V0.1.2 öffnen](GPL_ColabFold_V0_1_2.ipynb). Neben TC5b und W6G stehen die Ausgangsformen GB1 (1PGA, Kette A, 56 AS) und Ubiquitin (1UBQ, Kette A, 76 AS) zur Auswahl. Je Beispiel die GPL-Ergebnisdatei in Zelle 4 sichern. In derselben GPU-Sitzung für das nächste Beispiel die Auswahl wechseln und Zellen 3 und 4 erneut ausführen.

## Vorversion V0.1.1

Das [Notebook GPL_ColabFold_V0_1_1.ipynb](GPL_ColabFold_V0_1_1.ipynb) berechnet eine
einzelne Peptid-/Proteinkette und gibt das nach mittlerem pLDDT am höchsten
bewertete Modell als **eine GPL-Ergebnisdatei** zurück. Ein ZIP-Archiv ist dafür
nicht erforderlich. Die beiden TC5b-Autorenläufe sind im GENLAB-Beispiel dokumentiert.

## Kleine Korrektur V0.1.1

Die Rückmeldung aus der ersten Erprobung betrifft ein fehlendes `nvidia-smi`
in Zelle 2. Die Vorbereitung stoppt dann vor Installation und Berechnung.
V0.1.1 ergänzt die genaue GPU-Auswahl und die Wiederholungsfolge, verkürzt die
Fehlerkette für diesen erwartbaren Fall und löscht vor jeder Prüfung einen
eventuell alten Bereitschaftsstatus. Die Berechnungseinstellungen bleiben
unverändert. [V0.1](GPL_ColabFold_V0_1.ipynb) bleibt als Original erhalten.

## Bedienung für den ersten Durchlauf mit V0.1.1 oder V0.1.2

1. Das Notebook in Google Colab öffnen. Falls erforderlich, mit dem eigenen
   Google-Konto anmelden. Unter **Laufzeit → Laufzeittyp ändern → Hardwarebeschleuniger**
   eine **T4 GPU** oder eine andere angebotene NVIDIA-GPU wählen und speichern.
   Nach dem Wechsel die Zellen **1 und 2 erneut** ausführen.
2. Bei **1 · Sequenz auswählen oder einfügen** das Dreieck links drücken.
   Die Auswahl bleibt auf **TC5b · Ausgangsform A**. Erwartet werden **20 AS** und
   `NLYIQWLKDGGPSSGRPPPS`. **Sequenz prüfen** zeigt diese Angaben erneut.
3. Die Methode auf **Standard: verwandte Sequenzen suchen (MMseqs2)** belassen.
   Für einen späteren B-Vergleich muss dieselbe Methode verwendet werden.
4. **2 · GPU prüfen und ColabFold vorbereiten** ausführen. Erwartet werden ein
   GPU-Name und nach der Installation die Meldung **Bereit**. Fehlt die GPU,
   wird die Berechnung mit einer verständlichen Meldung angehalten.
5. **3 · Struktur vorhersagen** ausführen. Installation, Parameterdownload,
   Suche und Vorhersage können dauern. Colab offen lassen. Erst nach
   **Vorhersage abgeschlossen** mit Schritt 4 fortfahren.
6. **4 · Rang-1-Modell ansehen** ausführen. Die Struktur und ihre pLDDT-Farben
   erscheinen. **GPL-Ergebnis herunterladen** erzeugt genau eine `.gpl.json`.
   **Nur PDB herunterladen** ist ein zusätzlicher Export ohne alle Metadaten.
7. Wenn der Download scheitert, **Download klappt nicht? Ergebnistext kopieren**
   öffnen. Die Kopiertaste verwendet die Zwischenablage. Falls diese gesperrt ist,
   in das Textfeld klicken und **Strg+A, Strg+C** verwenden. Der Text entspricht
   derselben vollständigen GPL-Datei. Alternativ über das Colab-Ordnersymbol die
   `.gpl.json` im angezeigten Jobordner herunterladen.
8. Für Variante B oben **TC5b · W6G B** wählen. Erwartet
   werden `NLYIQGLKDGGPSSGRPPPS`, weiterhin 20 AS, genau eine Änderung **W6G**.
   Das vorherige A-Ergebnis zuerst sichern. **Schritt 3 und 4 erneut** ausführen;
   Schritt 2 ist in derselben Laufzeit nicht nochmals erforderlich.
   **Zelle 1 dabei nicht erneut starten:** Sie würde die Auswahl wieder auf A setzen.

Die Eingabe akzeptiert auch Protein-Einbuchstabencode und FASTA mit genau einem
Eintrag. DNA/RNA wird zuvor im GENLAB übersetzt. Die Notebook-Arbeitsgrenze beträgt
500 AS pro Einzelkette; sie ist keine biologische Grenze. Ungültige Zeichen,
Stopps, Lücken und Komplex-Trennzeichen werden gemeldet und nicht still entfernt.

## Wissenschaftliche Einordnung

- **A:** TC5b-Ausgangssequenz passend zur experimentellen Referenz
  [PDB 1L2Y, Kette A](https://www.rcsb.org/structure/1L2Y).
- **B:** W6G als Forschungsvariante. Das Notebook enthält keine Behauptung über
  ihre tatsächliche Faltung, Stabilität oder Funktion.
- Es werden fünf unrelaxierte AlphaFold2-pTM-Monomermodelle mit einem Seed und
  drei Recycles berechnet. Rang 1 bedeutet **höchster mittlerer pLDDT dieses
  Laufs**, nicht experimentell bestätigte Richtigkeit.
- pLDDT ist lokales Modellvertrauen. Ähnliche Vorhersagen vor und nach einer
  Mutation schließen eine biologische Wirkung nicht aus. Eine Vorhersage ist
  keine Simulation des zeitlichen Faltungswegs.
- Das Notebook enthält **keine vorgetäuschten, vorab berechneten Ergebnisse**.
  Vorbereitete echte Modelle müssen nach erfolgreichen Läufen getrennt geprüft
  und in die Unterrichtsanwendung übernommen werden.

## Datenfluss und Reproduzierbarkeit

Erst Schritt 3 startet die Vorhersage. Im Standardmodus wird die Proteinsequenz
an den öffentlichen MMseqs2-Dienst zur Suche verwandter Sequenzen gesendet.
Der Modus **Nur die eingegebene Sequenz** überspringt diese Suche und verändert
die Eingangsgrundlage des Modells; er muss bei Vergleichen entsprechend gleich
gewählt und dokumentiert werden. Google Drive wird nicht eingebunden.

ColabFold ist auf Commit
`eb061aa6706959fdffe15e86d27ca08083d6ed8d` (V1.6.3) festgelegt. Installation und
`run()`-Aufruf wurden gegen das offizielle Notebook und `colabfold/batch.py`
dieser Revision geprüft. Die Colab-Laufzeit, weitere Python-Abhängigkeiten und
die öffentlichen Suchdatenbanken sind damit nicht vollständig eingefroren.
Tatsächliche Paketversionen, GPU, Zeitpunkte, Einstellungen und MSA-Prüfsummen
werden im Ergebnis gespeichert. GPU-Verfügbarkeit und Laufzeit sind nicht
garantiert.

## GPL-Ergebnisformat 1

Die Einzelfile-Ausgabe enthält:

```text
schema: "gpl-fold-result"
schemaVersion: 1
sequence: normalisierte Proteinsequenz
label: lesbarer Name
sequenceSha256: Prüfsumme der Sequenz
provenance:
  kind: "colabfold"
  software: "ColabFold"
  revision: feste Quellcode-Revision
  createdAt: ISO-Zeitpunkt
  settings: tatsächlich verwendete Recheneinstellungen
  packages, gpu, python, jobId, msaFilesSha256: weitere Laufangaben
model:
  format: "pdb"
  text: vollständiger unrelaxierter PDB-Text
  rank: 1
  rankBy: "mean_plddt"
  relaxed: false
  colabfoldTag, sha256: genaue Auswahl und Prüfsumme
confidence:
  metric: "pLDDT"
  plddt: ein Wert je Aminosäure
  meanPlddt: Mittelwert
  pae: optionale quadratische Matrix
  paeUnit: "angstrom", wenn PAE enthalten ist
```

Der Export liest Rang 1 aus der **Rückgabe des aktuellen abgeschlossenen Jobs**.
Er verwendet die exakten PDB-/Scores-Dateinamen und prüft den Abschlussmarker.
Es gibt keine Suche nach einem zufällig passenden älteren Ergebnis.
Die aus den PDB-CA-Atomen rekonstruierte vollständige Einzelkette muss exakt zur
Eingabe passen. Auch Anzahl, Wertebereich und Übereinstimmung der pLDDT-Werte
zwischen PDB und Scores-Datei werden geprüft. Eine geänderte Eingabe sperrt die
Übernahme des alten Modells als neues Ergebnis.

Die Herkunftsangaben beschreiben den Lauf; sie sind keine digitale Signatur.
Der GENLAB-Import muss Sequenz und Daten erneut validieren.

## Ausgeführte Prüfungen und offene Abnahme

Für V0.1.1 bestanden **zehn Offline-Testgruppen**, direkt gegen den
im Notebook eingebetteten Logikkern:

1. Notebook-Struktur, Python-Syntax, vier Codezellen, leere Ausgaben und identischer Neubau.
2. Einbuchstabencode/FASTA sowie die exakte TC5b-W6G-Sequenzänderung.
3. Fehlerhafte/multiple Eingaben ohne stille Reparatur oder Kürzung.
4. PDB-Sequenz, einzelne Kette, Einzelmodell und gültige Vertrauenswerte.
5. Exportvertrag und exakte Sequenz-/Herkunftszuordnung.
6. Ablehnung falscher pLDDT-/PAE-Werte, Längen und nichtendlicher Zahlen.
7. Auswahl genau des zurückgegebenen abgeschlossenen Rang-1-Modells.
8. Gepinnte Einzelketten-Berechnung ohne ZIP und ohne Ergebniswiederverwendung.
9. Fehlendes GPU-Abfrageprogramm: verständliche Meldung, gelöschter alter
   Bereitschaftsstatus, keine Installation und weiterhin gesperrte Vorhersage.
10. Fehlgeschlagene, leere oder abgebrochene GPU-Abfrage gibt keinen alten
    Bereitschaftsstatus wieder frei.

Die Testkoordinaten sind ausdrücklich synthetische Testdaten und werden nicht als
wissenschaftliche Beispiele ausgeliefert.

**Noch offen:** frische Colab-GPU-Installation, echter A-Lauf, echter B-Lauf,
3D-Anzeige, Download/Zwischenablage im Colab-Browser und Übernahme der echten
Ergebnisse in die GENLAB-Vorschau. Erst danach kann die vollständige Rechenkette
als praktisch geprüft bezeichnet werden.

## Entwicklung

Das `.ipynb` ist selbstständig: Es lädt keine Begleitdateien aus diesem Repository
zur Ausführung nach. Seine lesbaren Quellen liegen unter `notebooks/src/`.

```bash
python notebooks/build_notebook.py
python tests/notebook/test_notebook.py
```

## Quellen und Credits

- [Offizielles Notebook, feste Revision](https://github.com/sokrypton/ColabFold/blob/eb061aa6706959fdffe15e86d27ca08083d6ed8d/AlphaFold2.ipynb)
- [Offizielle Batch-Schnittstelle, feste Revision](https://github.com/sokrypton/ColabFold/blob/eb061aa6706959fdffe15e86d27ca08083d6ed8d/colabfold/batch.py)
- [ColabFold-Methodenpublikation](https://doi.org/10.1038/s41592-022-01488-1)
- [EMBL-EBI: Grenzen von AlphaFold2](https://www.ebi.ac.uk/training/online/courses/alphafold/an-introductory-guide-to-its-strengths-and-limitations/strengths-and-limitations-of-alphafold/)
- [Google-Colab-FAQ](https://research.google.com/colaboratory/faq.html)
- [Vollständiges originales ColabFold-Notebook](https://colab.research.google.com/github/sokrypton/ColabFold/blob/main/AlphaFold2.ipynb)

Unterrichtskonzept: Mag. Erich Kerzendorfer. GPL-Anpassung in Zusammenarbeit mit
ChatGPT. ColabFold: MIT-Lizenz, Copyright 2021 Sergey Ovchinnikov; siehe
[COLABFOLD_LICENSE.txt](COLABFOLD_LICENSE.txt). AlphaFold2-Code und Parameter
besitzen eigene Lizenzen. Darstellung mit py3Dmol/3Dmol.js.
