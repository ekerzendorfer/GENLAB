# Änderungsprotokoll

## V0.1a – 30.11.2026 – Prüffassung, Autorenfreigabe ausständig

Ausgangscommit `765e2b9b04602d1168e94e225587f2dfff26f0aa`.
Neue Einzeldatei `versions/v0.1a/index.html`; Original `index.html` unverändert.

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

### Prüfung und Freigabegrenze

14 Logiktestgruppen einschließlich aller 64 Codons; 435 RDKit-Strukturvergleiche
(20 freie Aminosäuren, 400 Dipeptide, 15 längere Peptide).
12 Browser-Prüfgruppen einschließlich schmaler Ansichten, Bibliotheksfehlern,
Clipboard-Ersatzweg und verzögerter Rasterung bestanden. Browserbefunde und
Quellen: `docs/V0.1a_PRUEFUNG.md`.

Noch keine Veröffentlichung auf `main`. PROTEINLABOR, zentrale Werkstatt und
Forschungswege folgen nach diesem Abnahmeschritt. COX-LAB wurde nicht geändert.
