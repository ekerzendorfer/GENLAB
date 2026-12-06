# Änderungsprotokoll

## V0.2a.1 – 06.12.2026 – Basis zur Autorenabnahme

- Gemeinsame Protein-/FASTA-Eingabe und synchronisierte FASTA-Ausgabe.
- RNA-Schema mit Ribose-/Phosphat-Rückgrat, Codons und zugeordneten Resten.
- Vollständige Sequenzansicht ab 31 AS bei erhaltener 30-AS-Zeichengrenze.
- TC5b-Fall mit synthetischer DNA, gesichertem A, Arbeitssequenz B sowie
  synonymem Austausch, W6G und vorzeitigem Stopp.
- Originale 1L2Y-Daten, geprüfte Auswahl von NMR-Modell 1/Kette A und
  strikte Trennung von Experiment, KI-Vorhersage und Sequenzschluss.
- Sicherer Import einzelner GPL-Ergebnisse aus dem vereinfachten Notebook;
  echte PDB-Sequenz, Modellvertrauen und Zuordnung werden geprüft.
- Starre Ausrichtung passender Modelle, Forschungsprotokoll und verständlicher
  Ersatzhinweis bei fehlendem WebGL.
- Vereinfachtes GPL-Fold-Notebook V0.1 mit vier Schritten und Export ohne ZIP.
- GPL-Hub V0.1a als vorübergehende Vorschau im Entwicklungsbranch.

Diese Fassung ist noch nicht vom Autor abgenommen. Die aktive Startdatei und
alle bisher freigegebenen Fassungen bleiben unverändert. Ein echter GPU-Lauf,
die Geräteabnahme der 3D-Ansicht und die vorbereiteten TC5b-/W6G-KI-Ergebnisse
stehen aus. Dokumentation: `docs/v0.2a.1/` und `notebooks/`.

## V0.1a.1 – 30.11.2026 – freigegeben: Codon-Eingabe und Prolin-Darstellung

- Alle Codons der Aminosäureliste einzeln anklickbar; drei Stopcodons separat.
- Einfügen an der Cursorposition oder Ersetzen der ausdrücklichen Textauswahl.
  Vorhandene Zeichen außerhalb der Auswahl bleiben erhalten.
- Passende DNA-/mRNA-Beschriftung und Einfügung; bestehende Eingabe wird bei
  einem Moduswechsel nicht automatisch umgeschrieben.
- Aufklappbare Codonliste auch auf schmalen Fenstern.
- Unveränderter Übersetzungs-/Chemiekern und Export; gleiche Validierung
  bei Codonklick und manuellem Tippen.
- Nach Autorenrückmeldung: überlagerte Prolinringe durch Korrektur der
  2D-Koordinaten voneinander trennen. Vollständige Ringabschnitte werden bewegt;
  chemischer Graph und SMILES bleiben gleich. Stereoannotation erfolgt danach.
- Erkannte verbleibende enge Stellen bei einzelnen Mischpeptiden werden angezeigt.
  Die Korrektur ist keine Berechnung einer räumlichen Proteinfaltung.
- Direkter ColabFold-Link erhalten; vom Autor erfolgreich getesteten Notebook-Zugang
  und vorgesehenes Repository GEN-PROTEINWERKSTATT im Planungsstand dokumentiert.

Datei: `versions/v0.1a.1/index.html`, identisch zur aktiven `index.html`.
Der Autor hat die Codon-Eingabehilfe, die korrigierte Prolin-Anordnung und
den PNG-Export geprüft und GENLAB ausdrücklich abgenommen. Die README
beschreibt diesen freigegebenen Stand. Vorherige Version und Original bleiben
erhalten. Abnahme: `docs/V0.1a.1_ABNAHME.md`.
Prüfung: 14/14 Kerngruppen; bestehende 6/6 Codon-Browsergruppen;
32/32 zusätzliche Geometriefälle im Browser (alle P2–P30 plus drei Mischfälle);
44/44 chemische Prüfungen der tatsächlichen Zeichenkoordinaten und Keile.
Fünf CCC-Klicks, P5/P8/P24/P30, Vergrößerung und weißer PNG-Zuschnitt zusätzlich geprüft.
Einzelheiten und Grenzen: `docs/V0.1a.1_PROLIN_PRUEFUNG.md`.

## V0.1a – 30.11.2026 – freigegebene Revision

Ausgangscommit `765e2b9b04602d1168e94e225587f2dfff26f0aa`.
Einzeldatei `versions/v0.1a/index.html`, identisch zur aktiven `index.html`.
Original bytegleich unter `versions/original-765e2b9/index.html` archiviert.

### Fachlich korrigiert

- Standardisierte Drei-Buchstaben-Codes ersetzen aus deutschen Namen abgeleitete Kürzel.
- L-Ile/L-Thr erhalten das fehlende zweite Stereozentrum. RDKit bestätigt die
  absoluten Konfigurationen auch innerhalb von Peptiden.
- Eingabefehler mit Position melden; keine stille Zeichenentfernung.
- Restbasen, Stopcodon und nicht übersetzten Folgeabschnitt ausweisen.
- FASTA mit gültigem Header von reiner Sequenz unterscheiden.

### Explizit gemacht und abgesichert

- Alle 64 Standardcodons explizit hinterlegt und dargestellt. Die ursprüngliche
  Zuordnung war bereits korrekt. Auch das ursprüngliche GENLAB stoppte am ersten
  Stopcodon; neu sind die sichtbaren Stop-/Restangaben.
- DNA/mRNA, Leserahmen 1–3, Fragmentmodus und strikte vollständige CDS-Prüfung
  mit vereinfachter ATG/AUG-Startregel.
- Neutrale Strukturkonvention, freie Termini, formale Wasserbilanz und Grenzen
  kurzer Peptide als Modelle einer Proteinfaltung erläutert.
- Keine alte Ausgabe oder Exportfreigabe nach Eingabe-/Moduswechsel.
- 30-AS-Grenze für 2D/SMILES, vollständiger Text-/FASTA-Export längerer Sequenzen;
  30.000-Basen-Grenze ohne stille Kürzung.
- Nichtblockierendes Laden der Zeichenbibliothek, Fehlerhinweis und erneuter
  Ladeversuch; Clipboard-Ersatzweg, FASTA-/PNG-Download.
- Bestehende Oberfläche responsiv angepasst; keine Framework-Migration.
- Tatsächlich unterstützte Schriftoptionen für Elementsymbole verwenden.
  Bildexport erst nach fertiger Rasterung freigeben; verspätete alte Bild-Callbacks
  dürfen keine neuere oder ungültige Eingabe überschreiben.

### Nachbesserungen aus der Autorenabnahme

- Ile–Thr: implizite C–H-Bindungen verhindern die beanstandete Überlagerung.
  Stereochemische Keile bleiben sichtbar; die geprüften SMILES bleiben gleich.
- Rechteckige SVG-Grenzen statt quadratischer Einpassung verhindern die starke
  Verkleinerung langer linearer Ketten.
- „Vergrößern +“ skaliert tatsächlich um 1,6 pro Klick; „Einpassen“ stellt die
  vollständige Ansicht wieder her. Große Zeichnungen bleiben im eigenen Fenster scrollbar.
- PNG-Download und Bildkopie schneiden leere Flächen ab. Alle nichtweißen
  Rasterpixel bleiben bei gleichem Maßstab erhalten, mit 16 Pixel weißem Rand.
  Der Export umfasst auch den Inhalt außerhalb des sichtbaren Scrollausschnitts.

### Prüfung und Freigabe

14 Logiktestgruppen einschließlich aller 64 Codons; 435 RDKit-Strukturvergleiche
(20 freie Aminosäuren, 400 Dipeptide, 15 längere Peptide).
12 Browser-Prüfgruppen einschließlich schmaler Ansichten, Bibliotheksfehlern,
Clipboard-Ersatzweg und verzögerter Rasterung erneut bestanden. Drei zusätzliche
Darstellungsgruppen für IT, PNG/Bildkopie und 30-Ala-Zoom bestanden;
IT und lange Kette zusätzlich visuell geprüft. Browserbefunde und
Quellen: `docs/V0.1a_PRUEFUNG.md`.

Der Autor bestätigte die fachlichen Abnahmepunkte und gab die Veröffentlichung
auf `main` unter der Bedingung frei, die drei Anzeigeprobleme zu beheben.
Die Nachbesserungen wurden technisch und visuell geprüft; diese Freigabebedingung
ist damit erfüllt. Eine zusätzliche persönliche Prüfung der Nachbesserungen
durch den Autor wird nicht behauptet. Der Freigabeverlauf steht in
`docs/V0.1a_ABNAHME.md`.

PROTEINLABOR, zentrale Werkstatt und Forschungswege werden anschließend separat
entwickelt. COX-LAB wurde nicht geändert.
