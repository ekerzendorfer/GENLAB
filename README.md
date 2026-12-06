# GENLAB – vom genetischen Code zum Peptid

> **Entwicklung zur Autorenabnahme: V0.2a.1 · 6. Dezember 2026.**
> [Neue GENLAB-Basis mit TC5b öffnen](https://raw.githack.com/ekerzendorfer/GENLAB/dev/genlab-v0.2a.1/versions/v0.2a.1/index.html?example=tc5b)
> · [Geführte Abnahme im Browser](https://raw.githack.com/ekerzendorfer/GENLAB/dev/genlab-v0.2a.1/docs/v0.2a.1/ABNAHME.html)
> · [GPL-Hub V0.1a](https://raw.githack.com/ekerzendorfer/GENLAB/dev/genlab-v0.2a.1/previews/gpl-v0.1a/index.html)
> · [GPL-Fold-Notebook V0.1](https://colab.research.google.com/github/ekerzendorfer/GENLAB/blob/b22d4e094f1e9b08c88ce9f531a47f677e4e5e65/notebooks/GPL_ColabFold_V0_1.ipynb).
>
> Die neue Fassung liegt ausschließlich im Entwicklungsstrang. `index.html` und
> die freigegebenen Fassungen bleiben erhalten. Die nachstehende bisherige
> Bedienbeschreibung bezieht sich weiterhin auf V0.1a.1.

**V0.1a.1 · vom Autor abgenommen · 30. November 2026**

Browserbasiertes Einzeldatei-Labor für den Biologie- und Chemieunterricht (SEK I/II).
Es verbindet den genetischen Standardcode mit der chemischen Struktur kurzer Peptide.

## Versionsstand

| Stand | Einstieg | Status |
|---|---|---|
| **V0.2a.1** | [Neue Basis](versions/v0.2a.1/index.html) · [Prüfung](docs/v0.2a.1/PRUEFUNG.md) | **Zur Autorenabnahme; noch nicht auf main veröffentlicht** |
| **V0.1a.1** | [GENLAB öffnen](https://ekerzendorfer.github.io/GENLAB/) · [Versionslink](https://ekerzendorfer.github.io/GENLAB/versions/v0.1a.1/) | **Vom Autor abgenommen und freigegeben** |
| V0.1a | [Vorherige Version](https://ekerzendorfer.github.io/GENLAB/versions/v0.1a/) | Unverändert erhalten |
| Bestehendes Original | [Archiv öffnen](https://ekerzendorfer.github.io/GENLAB/versions/original-765e2b9/) | Bytegleich erhalten |

## Neue Forschungsbasis V0.2a.1

- Ein gemeinsames Feld für Protein-Einbuchstabencode und einen FASTA-Eintrag;
  umschaltbare Textform und automatisch ergänztes Protein-FASTA. DNA und RNA
  bleiben ausdrücklich auswählbare Eingabearten.
- Schematische RNA mit Codonzuordnung. Die chemische Peptidzeichnung bleibt auf
  30 Aminosäuren begrenzt; ab 31 erscheint die vollständige Folge im
  Dreibuchstabencode. Es erfolgt keine Kürzung.
- TC5b als durchgängiges Beispiel: 20 Aminosäuren, eine ausdrücklich synthetische
  Codonfolge, gesicherte Ausgangssequenz A und getrennte Arbeitssequenz B.
  Vorbereitet sind eine synonyme Änderung, W6G und ein vorzeitiger Stopp.
- Die experimentelle Referenz 1L2Y (Kette A, Modell 1 aus 38 NMR-Modellen) liegt
  mit nachvollziehbarer Herkunft im Repository. Sie wird nicht als KI-Ergebnis
  oder als Struktur einer Mutation bezeichnet.
- Einzelne GPL-Ergebnisdateien oder kopierte Ergebnistexte aus dem neuen
  Notebook werden gegen die tatsächliche Proteinsequenz in den PDB-Koordinaten
  geprüft. Passende A-/B-Modelle können starr ausgerichtet verglichen werden.
- Ein einfaches Forschungsprotokoll hält Vermutung, Beobachtung und Begründung
  zusammen mit Sequenzen und Modellangaben fest.

**Noch offen:** Ein realer GPU-Durchlauf des neuen Notebooks und die Kuratierung
der TC5b-/W6G-Vorhersagen. Erst danach kann der vollständige vorbereitete
KI-Strukturvergleich ohne eigenen Fold-Lauf freigegeben werden. Die 3D-Ansicht
benötigt WebGL und bleibt Teil der Autorenprüfung am Zielgerät.

Die Hub-Dateien liegen zur gemeinsamen Prüfung vorübergehend unter
`previews/gpl-v0.1a/`. Das bestehende, noch leere Repository
`GEN-PROTEINWERKSTATT` wird vor der Autorenfreigabe nicht auf `main` initialisiert.
Die spätere Abtrennung des Sequenzbereichs aus PROTEINLABOR ist ein eigener
kleiner Entwicklungsschritt. PROTEINLABOR und COX-LAB wurden hier nicht verändert.

**Entwicklungsquellen:** `src/v0.2a.1/`; Aufbau mit
`python scripts/build-v0.2a.1.py`. Das Ergebnis bleibt eine portable HTML-Datei.
Die übernommenen Chemie- und Layoutkerne sind bytegleich mit V0.1a.1.
[TC5b-Daten und Fachprüfung](docs/tc5b/README.md).

## In drei Schritten beginnen

1. **Codierende DNA**, **Fragment** und **Leserahmen 1** wählen.
2. Links bei Methionin **ATG**, bei Alanin **GCT** und bei Stopcodons **TAA** anklicken.
3. Eingabe `ATG GCT TAA`, Ausgabe **Met–Ala**, eine Peptidbindung und den separat
   ausgewiesenen Stop vergleichen. Mit **PNG herunterladen** die Zeichnung sichern.

## V0.1a.1: Codon-Eingabe und Prolin-Darstellung

Alle 61 Aminosäurecodons sind einzeln anklickbar; die drei Stopcodons stehen separat.
Ein Klick fügt genau das gewählte Codon an der Cursorposition ein oder ersetzt die
Textauswahl. Alle übrigen Zeichen bleiben erhalten. Zum Austausch eines Codons
bitte das ganze Triplett markieren. Bei Bedarf werden Leerzeichen ergänzt; ein
Cursor innerhalb eines Tripletts wird nicht automatisch verschoben.

Im mRNA-Modus zeigen die Schaltflächen U statt T und fügen RNA-Codons ein.
Ein Wechsel des Eingabetyps schreibt bestehenden Text nicht um. Auf schmalen
Fenstern ist **Aminosäuren & Codons** aufklappbar.

Die nach Autorenrückmeldung ergänzte Korrektur der 2D-Koordinaten trennt die
geprüften aufeinanderfolgenden Prolinreste. Chemischer Graph und SMILES bleiben
unverändert; die stereochemischen Keile werden nach der Neuanordnung bestimmt.
Bei erkannten verbleibenden engen Stellen einzelner Prolin-Mischpeptide erscheint
ein Hinweis. Eine generell überlappungsfreie Darstellung jedes Peptids wird nicht
zugesichert. [Prüfprotokoll](docs/V0.1a.1_PROLIN_PRUEFUNG.md).

Der Autor hat die Eingabehilfe, die korrigierte Prolin-Anordnung und den PNG-Export
geprüft und GENLAB ausdrücklich abgenommen. [Autorenabnahme](docs/V0.1a.1_ABNAHME.md).

Für den späteren geführten Unterrichtsweg ist das vom Autor genannte Repository
[GEN-PROTEINWERKSTATT](https://github.com/ekerzendorfer/GEN-PROTEINWERKSTATT) vorgemerkt.
Der [dokumentierte Planungsstand](docs/GEN_PROTEINWERKSTATT_ANBINDUNG.md) hält den
direkten ColabFold-Zugang und die noch abzustimmende Anbindung fest.

Die Startdatei `index.html` und `versions/v0.1a.1/index.html` enthalten dieselbe
freigegebene Einzeldatei. Das Original aus dem Ausgangscommit
`765e2b9b04602d1168e94e225587f2dfff26f0aa` liegt unter
`versions/original-765e2b9/index.html` (unveränderter Git-Blob
`1f89b6e5a768312d2a1a8f2deb9789859ba9fcae`).

**Dokumentation:** [Aktuelle Autorenabnahme](docs/V0.1a.1_ABNAHME.md) ·
[Fachprüfung, Quellen und Testprotokoll](docs/V0.1a_PRUEFUNG.md) ·
[Änderungsprotokoll](CHANGELOG.md) ·
[Übergabe für den Artikelchat](docs/GENLAB_V0.1a.1_Artikel_Uebergabe.md).

## Fachliche Basis aus V0.1a

- Explizite Tabelle aller 64 Codons des genetischen Standardcodes, NCBI-Tabelle 1.
  Die bisherige Codonzuordnung war bereits korrekt und wurde vollständig gegengeprüft.
- Explizite standardisierte Drei-Buchstaben-Codes, insbesondere Asn/Asp und Gln/Glu.
- Korrekte zusätzliche Stereozentren von L-Ile und L-Thr; Prüfung der gesamten
  Aminosäurebibliothek und repräsentativer Peptide mit RDKit.
- Getrennte Eingabe von codierender DNA (5′→3′) und mRNA (5′→3′), Leserahmen 1–3.
  Nur Leerraum und Groß-/Kleinschreibung werden normalisiert. Ungültige Zeichen
  werden mit Position gemeldet, nicht entfernt.
- Fragmentmodus ohne Startpflicht sowie Prüfung einer vollständigen CDS mit
  ausdrücklich vereinfachter ATG/AUG-Startregel. Stop, Folgeabschnitt und
  unvollständige Endcodons bleiben sichtbar. Ungültige CDS erzeugen keine Exporte.
- Sequenz und echtes FASTA getrennt kopieren; FASTA- und PNG-Download.
  Klare Rückmeldung und manueller Ersatzweg bei gesperrter Zwischenablage.
- Textübersetzung funktioniert auch bei Ausfall der Zeichenbibliothek.
  Eingabeänderungen entfernen alte Ergebnisse und Exportfreigaben sofort.
- Nach Autorenprüfung nachgebessert: getrennte, lesbare Ile–Thr-Zeichnung,
  geometrischer Zoom und auf den tatsächlichen Inhalt zugeschnittene PNGs.

## Nutzung

Die Datei `versions/v0.1a.1/index.html` herunterladen und in einem aktuellen Browser
öffnen. Alternativ im Repository lokal starten:

```bash
python -m http.server 8000
```

Dann `http://localhost:8000/` öffnen. Für die 2D-Zeichnung wird
SmilesDrawer 2.0.1 über das CDN unpkg geladen. Übersetzung, Sequenz, FASTA und
SMILES benötigen keine laufende externe Berechnung. Es gibt kein Backend,
keinen API-Key und keinen automatischen Sequenzupload.

**Strukturansicht:** „Vergrößern +“ vergrößert um den Faktor 1,6 pro Klick;
„Einpassen“ zeigt die ganze Struktur. Lange Ketten lassen sich innerhalb des
Strukturfensters scrollen. PNG-Download und Bildkopie enthalten immer die gesamte
Zeichnung im aktuellen Maßstab, auch außerhalb des sichtbaren Scrollbereichs.
Der Export entfernt leere Flächen und ergänzt rundum 16 Pixel weißen Rand.

### Synthetische Eingabebeispiele

| DNA, Fragmentmodus, Leserahmen 1 | Ergebnis |
|---|---|
| `ATG GCT TAA` | Met–Ala, Stop TAA, eine Peptidbindung |
| `AAT GAT CAA GAA` | Asn–Asp–Gln–Glu |
| `ATT ACT` | L-Ile–L-Thr |
| `CCT CCG GGT` | Pro–Pro–Gly |
| `CCC CCC CCC CCC CCC` | Fünf aufeinanderfolgende Prolinreste |

## Modellgrenzen

Die Übersetzung und SMILES-Konstruktion sind regelbasiert. Sie sagen keine
Proteinfaltung voraus. Der ColabFold-Link öffnet bewusst einen externen Dienst;
die App sendet ihm keine Sequenz. Kurze Übungspeptide sind kein verlässliches
Beispiel einer stabilen Proteinfaltung.

Gezeichnet werden lineare Peptide mit freiem N- und C-Terminus und formal
neutralen Gruppen. Das ist eine Zeichenkonvention, keine Berechnung der
vorherrschenden Protonierung bei einem bestimmten pH. Histidin verwendet eine
neutrale Imidazol-Tautomerform. C–H-Bindungen werden implizit dargestellt;
Keil- und gestrichelte Bindungen zeigen die Stereochemie. Die formale Bilanz von n−1 H₂O für n Aminosäuren
beschreibt die Zusammensetzung, nicht den ribosomalen Synthesemechanismus.

Die 2D-Ansicht und der SMILES-Export sind auf 30 Aminosäuren begrenzt. Längere
Sequenzen bleiben bis zur Eingabegrenze von 30.000 Basen vollständig in Text und
FASTA verfügbar. Es erfolgt keine stille Kürzung. Alternative Initiationscodons,
Spleißen, RNA-Editing, besondere Rekodierungen und andere genetische Codes sind
nicht Teil des vereinfachten CDS-Modells.

## Entwicklung und Tests

HTML/CSS/JavaScript bleiben in einer einzelnen Datei. Der reine Logikkern ist
innerhalb dieser Datei als `genlab-core` markiert und wird von den Tests direkt
geladen; es gibt keine separate, möglicherweise abweichende Testimplementierung.

```bash
GENLAB_HTML=versions/v0.1a.1/index.html node --test tests/core.test.mjs
python tests/chemistry_test.py
```

Die chemische Prüfung benötigt Python mit RDKit. Ihre Referenzstrukturen stammen
unabhängig aus `MolFromSequence`; Codontests verwenden die NCBI-Referenzzeile.
Weitere Testhinweise stehen im [Prüfprotokoll](docs/V0.1a_PRUEFUNG.md).
Die folgenden älteren Prüfstände sind weiterhin auf die archivierte V0.1a bezogen.
Für deren 12 Browser-Prüfgruppen zusätzlich `http://localhost:8000/tests/browser.html`
öffnen und „Browserprüfung starten“ wählen. Der Prüfstand testet auch kontrolliert
verzögerte Bildberechnungen und ausgefallene externe Bibliotheksaufrufe.
Für die drei ergänzenden Darstellungsgruppen `http://localhost:8000/tests/rendering.html`
öffnen: IT-Textüberlappung, pixelgetreuer PNG-Zuschnitt einschließlich Bildkopie,
30-Ala-Zoom und Rückkehr zur Einpassansicht. Zusätzlich wurde die Struktur visuell geprüft.

Für V0.1a.1 `tests/codons.html` und `tests/proline.html` öffnen. Dokumentiert sind
sechs Codon-Browsergruppen, 32 zusätzliche Prolin-Geometriefälle (alle P2–P30
plus drei Mischfälle) und 44 unabhängige chemische Rekonstruktionen der
gezeichneten Stereochemie. Die 14 Kerngruppen wurden mit V0.1a.1 erneut geprüft;
die 435 Strukturvergleiche der Basisrevision bleiben Nachweis des bytegleichen
Chemiekerns. Die Protokolle unterscheiden übernommene und erneut ausgeführte Tests.
Die Stereo-Rekonstruktion benötigt das Originalpaket SmilesDrawer 2.0.1 und
Python/RDKit; der Aufruf steht im Prolin-Prüfprotokoll.

Kleine versionierte Schritte: vorbereiten, fachlich prüfen, Autorenabnahme,
anschließend ausdrückliche Freigabe für `main`. Keine Änderungen an PROTEINLABOR,
Hub oder COX-LAB sind Bestandteil dieses Schritts.

## Credits

- Konzept und ursprüngliche Erstellung: **Mag. Erich Kerzendorfer**, unterstützt
  von **Google Gemini Pro**.
- Fachliche und technische Revisionen V0.1a/V0.1a.1: in Zusammenarbeit mit **ChatGPT**.
- 2D-Zeichnung: [SmilesDrawer](https://github.com/reymond-group/smilesDrawer) 2.0.1.

Die ursprüngliche README bezeichnet das Projekt als MIT-lizenziert.
