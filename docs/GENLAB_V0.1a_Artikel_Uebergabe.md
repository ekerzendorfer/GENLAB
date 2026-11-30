# GENLAB V0.1a – Übergabe für „CHEMIE mit KI“, Teil 3

**Stand:** 30.11.2026 · **Freigegebene Veröffentlichungsfassung:** GENLAB V0.1a.
Diese Zusammenfassung ist zur Weitergabe durch den Autor nach Abschluss der
Veröffentlichung bestimmt. Es erfolgt kein automatischer Versand an andere Chats.

## Links und Freigabestand

- **Aktiver Einstieg / stabiles Artikelziel:** https://ekerzendorfer.github.io/GENLAB/
- **Version V0.1a:** https://ekerzendorfer.github.io/GENLAB/versions/v0.1a/
- **Unverändertes Original:** https://ekerzendorfer.github.io/GENLAB/versions/original-765e2b9/
- **Repository:** https://github.com/ekerzendorfer/GENLAB

Der Autor bestätigte die Abnahmepunkte 1–3, 5–12 und 14 sowie die 30-AS-Grenze.
Er gab die Veröffentlichung auf `main` unter der Bedingung frei, IT-Überlagerung,
PNG-Weißränder und Langkettenzoom zu beheben. Alle drei Bedingungen sind durch
die abschließende Entwicklungsprüfung erfüllt. **Eine erneute persönliche
Autorenprüfung der Nachbesserungen wird nicht behauptet.**

## Für den Artikel belastbar verfügbar

GENLAB übersetzt einen **codierenden DNA-Strang oder mRNA, jeweils 5′→3′**, nach
dem explizit hinterlegten genetischen Standardcode. Es zeigt die Aminosäuresequenz
mit korrekten Ein- und Drei-Buchstaben-Codes sowie die regelbasiert konstruierte
2D-Struktur kurzer Peptide. Ungültige Zeichen werden mit Position gemeldet und
nicht still entfernt. Stopcodon, Folgeabschnitt und unvollständige Codons sind
sichtbar; Fragmentübersetzung und Prüfung einer vollständigen CDS sind getrennt.

**Chemisch korrigiert und geprüft:** L-Ile besitzt beide festgelegten Zentren
(2S,3S), L-Thr entsprechend (2S,3R). Die 20 Aminosäurebausteine und repräsentative
Peptidkombinationen wurden unabhängig mit RDKit gegengeprüft. Die ursprüngliche
Codonzuordnung war bereits korrekt; die explizite Tabelle verbessert deren
Nachvollziehbarkeit. Tatsächliche Fehler betrafen unter anderem die abgeleiteten
Drei-Buchstaben-Codes und die fehlenden zweiten Stereozentren.

Sequenz, FASTA mit Header, SMILES und PNG lassen sich exportieren. Die Zeichnung
unterstützt geometrischen Zoom **Faktor 1,6** und **Einpassen**. PNG und Bildkopie
enthalten denselben verlustfrei zugeschnittenen Molekülinhalt mit **16 Pixel
weißem Rand**. Bis 30 Aminosäuren wird die vollständige 2D-Struktur erzeugt;
längere Sequenzen bleiben vollständig als Text und FASTA verfügbar.

## Geeignete Beispiele und Abbildung

| Zweck | Synthetische Eingabe im Fragmentmodus | Belastbare Ausgabe |
|---|---|---|
| Kompakte Brücke vom Codon zum Peptid | `ATG GCT TAA` | Met–Ala; 1 Peptidbindung; Stop separat |
| Eindeutige Aminosäurekürzel | `AAT GAT CAA GAA` | Asn–Asp–Gln–Glu |
| Stereochemische Vertiefung | `ATT ACT` | L-Ile–L-Thr; 4 definierte Stereozentren |

Für eine übersichtliche Artikelabbildung eignet sich **Met–Ala** mit Eingabe,
Sequenz und Struktur. **Ile–Thr** ist eine zusätzliche Möglichkeit, wenn die
fachliche Kontrolle KI-unterstützt entwickelter Programme thematisiert wird.
Die Beispiele sind synthetisch und keine referenzierten natürlichen Gene.

## Modellgrenzen für die redaktionelle Darstellung

- **Übersetzung und Strukturkonstruktion sind regelbasiert**, keine
  KI-Proteinstrukturvorhersage. Der ColabFold-Link öffnet einen externen Dienst;
  er überträgt keine Sequenz automatisch.
- Die Zeichnung beschreibt ein lineares Peptid mit freien Termini und formal
  neutralen Gruppen. Sie berechnet weder pH-abhängige Protonierung noch Faltung.
- Die Angabe von n−1 H₂O ist eine formale Zusammensetzungsbilanz; sie stellt
  nicht den ribosomalen Reaktionsmechanismus dar.
- Die CDS-Prüfung verwendet bewusst ATG/AUG als Start und einen terminalen Stop.
  Alternative biologische Starts, Spleißen und abweichende genetische Codes
  werden nicht modelliert.
- Eine automatisch gezeichnete 2D-Formel liefert keine Aussage über eine stabile
  Proteinstruktur oder biologische Funktion.

## Prüfnachweis und Abgrenzung

**14/14 Core-Testgruppen, 435/435 chemische Strukturen, 12/12 bisherige
Browsergruppen und 3/3 gezielte Darstellungsgruppen bestanden.** Die abschließenden
Chrome-Prüfungen betreffen App-Commit
`a03d63aa84bf7f1d4ed029ae3cd2b01fd5cccfa2`; IT wurde zusätzlich visuell geprüft
und ein echter PNG-Download geöffnet. Einzelheiten stehen in der
[Autorenabnahme](V0.1a_ABNAHME.md) und im
[Prüfprotokoll](V0.1a_PRUEFUNG.md).

Dieser Stand umfasst ausschließlich die Revision GENLAB V0.1a.
PROTEINLABOR V0.1b/V0.2, ein zentraler Hub und geführte Forschungswege sind damit
nicht als fertiggestellt auszuweisen. COX-LAB bleibt ein eigener Entwicklungsstrang.

**Fachreferenzen:** [NCBI Standardcode](https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi#SG1),
[IUPAC/IUB Aminosäurekürzel](https://iupac.qmul.ac.uk/AminoAcid/tab1.html),
[ChEBI L-Ile](https://www.ebi.ac.uk/chebi/CHEBI:17191),
[ChEBI L-Thr](https://www.ebi.ac.uk/chebi/CHEBI:16857).
