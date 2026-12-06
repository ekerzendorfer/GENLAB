# GENLAB V0.2a.1 – Prüfstand der Basisfassung

**Stand: 6. Dezember 2026 · Autorenabnahme noch offen**

- [Basisversion mit TC5b öffnen](https://raw.githack.com/ekerzendorfer/GENLAB/538d85854d0ecf4bd62dd153a2ab3d9712c94b72/versions/v0.2a.1/index.html?example=tc5b)
- [Autorenabnahme mit konkreter Bedienfolge](ABNAHME.html)
- [GPL-Fold-Notebook V0.1 in Colab](https://colab.research.google.com/github/ekerzendorfer/GENLAB/blob/b22d4e094f1e9b08c88ce9f531a47f677e4e5e65/notebooks/GPL_ColabFold_V0_1.ipynb)

Die App ist ausschließlich auf dem Entwicklungsbranch
`dev/genlab-v0.2a.1` vorbereitet. Der feste App-Prüfstand ist Commit
`538d85854d0ecf4bd62dd153a2ab3d9712c94b72`. Die freigegebene Startdatei auf
`main` und die archivierten Originalfassungen bleiben unverändert.

## Umfang

Die Basis ergänzt den bestehenden GENLAB-Kern um:

- TC5b als geprüftes Beispiel mit 20 AS und ausdrücklich synthetischer Codonfolge;
- schematische RNA mit Codonzuordnung und Markierung des Aminosäureeintrags;
- Protein-Einbuchstabencode und einzelnes Protein-FASTA im gemeinsamen Eingang;
- vollständige Sequenzansicht ab 31 AS bei unveränderter 30-AS-Zeichnungsgrenze;
- gesicherte Ausgangssequenz A, Arbeitssequenz B und drei TC5b-Basenaustausche;
- experimentelle TC5b-Referenz, PDB 1L2Y / Kette A / NMR-Modell 1;
- Import geprüfter GPL-Ergebnisdateien mit Sequenz- und PDB-Zuordnung;
- vorbereitete Cα-Ausrichtung für KI A gegen Experiment und KI A gegen KI B;
- kopierbares Forschungsprotokoll und Verknüpfungen zu Hub und Notebook.

Die 3D-Ansicht und die tatsächliche GPU-Ausführung haben gesonderte, unten
ausgewiesene Prüfgrenzen. Die Basis wird nicht als vollständiger vorbereiteter
KI-Lernweg bezeichnet.

## Automatisierte Prüfungen

| Prüfbereich | Ergebnis | Aussage |
|---|---|---|
| Bestehender GENLAB-Kern | **14 Prüfgruppen bestanden** | Codonübersetzung, Validierung und bisherige Kernregeln bleiben erhalten. |
| Erweiterung V0.2a.1 | **20 Prüfgruppen bestanden** | Protein/FASTA, RNA-Zuordnung, TC5b und Mutationsfolgen, Strukturimport sowie mathematische Ausrichtung wurden geprüft. |
| Zustandswechsel und asynchroner Import | **7 Prüfgruppen bestanden** | Ältere Dateilesungen überschreiben keine neueren Importe; A/B bleiben getrennt; Ansichts- und Herkunftsangaben folgen der tatsächlichen Sequenz. |
| Notebook | **8 Prüfgruppen bestanden** | Notebookaufbau, Eingabeprüfung, eindeutige Rangdateiwahl, PDB/pLDDT-Konsistenz und GPL-Exportvertrag wurden geprüft. |

Reproduzierbare Aufrufe im Repository:

```bash
GENLAB_HTML=versions/v0.2a.1/index.html node --test tests/core.test.mjs
node --test tests/v0.2a.1/research.test.mjs
node --test tests/v0.2a.1/import-race.test.mjs
python -m unittest discover -s tests/notebook -v
python docs/tc5b/validate_case.py
```

Die Erweiterungstests lesen den tatsächlich ausgelieferten Code aus
`versions/v0.2a.1/index.html`. Der vorhandene Übersetzungs-/Chemiekern und die
bisherige Layoutlogik werden dort mit V0.1a.1 auf Bytegleichheit verglichen.

Künstliche PDB-Koordinaten in Logiktests sind ausdrücklich **Testdaten**. Sie
werden nicht als Faltungsergebnisse gespeichert oder für den Unterricht
bereitgestellt. Ein bestandener Parser- oder Mathematiktest ersetzt keinen
echten GPU-Lauf und keine visuelle 3D-Geräteprüfung.

## Browserprüfung

In der Entwicklungsprüfung im Browser wurden folgende Abläufe geprüft:

- RNA-Codonzuordnung und zugehörige Sequenzmarkierung;
- die drei vorbereiteten Mutationen: synonym, W6G und vorzeitiger Stopp;
- Protein-Einbuchstabencode und FASTA;
- Wechsel zwischen 30-AS-Zeichnung und vollständiger 31-AS-Sequenzansicht;
- sichtbare Fehlerbehandlung ungültiger Eingaben;
- Forschungsprotokoll und Kopierablauf.

Die Abnahmeanleitung wurde als Webseite geöffnet. Ihre Kopiertaste meldete
Erfolg, beim Einfügen in einen anderen Tab lieferte die Cloud-Zwischenablage
jedoch noch den vorherigen Inhalt. Die Anleitung markiert den gewählten
Beispieltext daher zusätzlich und nennt dauerhaft den manuellen Kopierweg.
Die tatsächliche Zwischenablagenübernahme dieser Abnahmevorlagen bleibt Teil
der Prüfung im Autorenbrowser; sie wird hier nicht als erfolgreich vermerkt.

Die Autorenabnahme wiederholt die wesentlichen Abläufe in acht überschaubaren
Bediengruppen. Sie enthält zusätzlich die Fenster-/Linkprüfung und die
ausdrückliche 3D-Geräteprüfung.

### Noch offen: experimentelle 3D-Ansicht auf dem Gerät

Die Cloud-Browserumgebung konnte keinen WebGL-Kontext bereitstellen. Die App
enthält dafür eine verständliche Rückmeldung; die Sequenzarbeit bleibt nutzbar.
Eine erfolgreiche Moleküldarstellung, Bedienung und Darstellungsumschaltung
wird für diese Umgebung **nicht als bestanden behauptet**.

Die neue WebGL-Ersatzmeldung wurde im Browser tatsächlich ausgelöst und geprüft.
Der zusätzliche Importtest verwendet den echten Controller mit verzögerten
Dateilesungen, aber ersetzten DOM-/WebGL-Ausgaben; er ist kein visueller 3D-Test.

**Punkt 6 der Autorenabnahme ist daher erforderlich:** experimentelle Struktur
öffnen, drehen/zoomen, die drei Darstellungen wechseln und wieder einpassen.
Bei fehlender Darstellung bleibt dieser Punkt offen oder wird als nicht
bestanden gemeldet.

## Wissenschaftliche Zuordnung

TC5b-Ausgangsfolge:

```text
NLYIQWLKDGGPSSGRPPPS
```

Die vollständig gespeicherte experimentelle Originalquelle und die geprüfte
Auswahl liegen unter `data/tc5b/`. Referenz ist
[RCSB/PDB 1L2Y](https://www.rcsb.org/structure/1L2Y), Kette A, Modell 1 aus einem
Ensemble von 38 NMR-Modellen. Modell 1 ist eine festgelegte Auswahl und kein
Qualitätsrang. Die B-Faktoren der experimentellen Datei werden nicht als
pLDDT ausgelegt.

Die synthetische DNA codiert im Fragmentmodus genau TC5b und einen folgenden
Stopp. Sie wird nicht als natürliches TC5b-Gen ausgegeben. Die drei Beispiele
ändern jeweils genau eine Base dieser Ausgangsfolge:

| Fall | DNA-Änderung | Übersetzungsfolge |
|---|---|---|
| Synonym | Base 3: T → C; AAT → AAC | Asn bleibt Asn; 20 AS unverändert. |
| W6G | Base 16: T → G; TGG → GGG | Trp6 wird Gly; weiterhin 20 AS. |
| W6* | Base 17: G → A; TGG → TAG | Stopp vor Rest 6; Produktfolge NLYIQ, 5 AS. |

Die Variante W6G ist eine Forschungsfrage. Ihre tatsächliche Struktur,
Stabilität oder Funktion wird nicht aus der Übersetzung abgeleitet. Die
experimentelle Ausgangsstruktur wird bei einer Änderung der Arbeitssequenz
weiterhin ausdrücklich als Ausgangsreferenz bezeichnet.

## Notebook und echter KI-Vergleich

Das Notebook ist auf ColabFold-Commit
`eb061aa6706959fdffe15e86d27ca08083d6ed8d` abgestimmt. Installationsweg,
Batch-Schnittstelle, Rangkennungen und erzeugte Dateinamen wurden gegen dessen
offizielle Quellen geprüft. Die Colab-Umgebung einschließlich JAX und die
öffentlichen MSA-Datenbanken sind dadurch nicht vollständig eingefroren.

**Ein vollständiger GPU-Lauf ist noch offen.** Die automatisierten Tests
belegen den Eingabe-/Exportvertrag, nicht eine bereits erfolgreiche
Vorhersage. Der optionale Fold-Test F in der Abnahme beschreibt den echten
Durchlauf für A und W6G sowie die Prüfung des anschließenden JSON-Imports.

Es liegen **keine vorgehaltenen echten KI-Modelle für A und B** vor. Deshalb
ist ein vollständiger, ohne neuen Fold-Lauf verfügbarer A/B-Strukturvergleich
noch nicht fertig und wird mit der Basisabnahme nicht freigegeben.

## Hub und Veröffentlichungsumfang

Die Hub-Vorschau liegt vorübergehend im GENLAB-Entwicklungsbranch unter
`previews/gpl-v0.1a/`. Das bestehende Repository
`ekerzendorfer/GEN-PROTEINWERKSTATT` ist noch leer; seine erste Veröffentlichung
auf `main` folgt erst nach Autorenabnahme. Es wurde kein neues Repository
angelegt. Die bestehenden PROTEINLABOR- und COX-LAB-Anwendungen gehören nicht
zu den Änderungen dieser GENLAB-Basis.

## Freigabestatus

- Technische Logik-/Notebooktests: bestanden wie oben ausgewiesen.
- Sequenzbezogene Browserprüfungen: durchgeführt.
- 3D-Geräteprüfung: **offen**, Autorenabnahme Punkt 6.
- Echte Colab-GPU-Läufe und realer A/B-Importdurchlauf: **offen**, Fold-Test F.
- Autorenfreigabe für GENLAB V0.2a.1 als Basis: **offen**.
- Vollständiger vorbereiteter KI-Lernweg ohne neuen Fold-Lauf: **noch nicht freigabefähig**.
