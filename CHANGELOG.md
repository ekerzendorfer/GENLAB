# Änderungsprotokoll

## V0.1a.1 – 30.11.2026 – Prüffassung: Codon-Eingabehilfe

- Alle Codons der Aminosäureliste einzeln anklickbar; drei Stopcodons separat.
- Einfügen an der Cursorposition oder Ersetzen der ausdrücklichen Textauswahl.
  Vorhandene Zeichen außerhalb der Auswahl bleiben erhalten.
- Passende DNA-/mRNA-Beschriftung und Einfügung; bestehende Eingabe wird bei
  einem Moduswechsel nicht automatisch umgeschrieben.
- Aufklappbare Codonliste auch auf schmalen Fenstern.
- Unveränderter Übersetzungs-/Chemiekern, Zeichner und Export; gleiche Validierung
  bei Codonklick und manuellem Tippen.

Datei: `versions/v0.1a.1/index.html`. Die aktive V0.1a bleibt bis zur Autorenfreigabe
unverändert. Kompakte Abnahme: `docs/V0.1a.1_ABNAHME.md`.
Prüfung: 14/14 Kerngruppen und 6/6 gezielte Browsergruppen bestanden;
echte Klicks, Auswahlersatz, Enter-Aktivierung und schmale Palette zusätzlich geprüft.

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
