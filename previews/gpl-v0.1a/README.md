# GEN-PROTEINLABOR · GPL

**V0.1a · Basisfassung zur Autorenprüfung · 6. Dezember 2026**

Gemeinsamer Einstieg in drei Forschungswege für den Biologie- und Chemieunterricht
der AHS-Sekundarstufe II. Das bestehende Repository heißt weiterhin
`GEN-PROTEINWERKSTATT`; der sichtbare Name lautet **GEN-PROTEINLABOR**, kurz **GPL**.

## Stand dieser Fassung

| Forschungsweg | Ziel | Einstieg |
|---|---|---|
| 1 · Vom Codon zur Peptidkette | TC5b, RNA-Codon-Zuordnung, Sequenzänderung und experimentelle Referenz | Neue GENLAB-Basis V0.2a.1 |
| 2 · Wie bindet ein Hemmstoff? | Acetazolamid in der CA2-Bindungstasche | PROTEINLABOR V0.2b.3, Bereich „Struktur & Funktion“ |
| 3 · Was verändert eine Mutation? | Experimentelle Strukturen von CA2 und H94N vergleichen | PROTEINLABOR V0.2b.3, Bereich „Strukturvergleich“ |

Der Hub ist eine eigenständige, responsive `index.html`. Er enthält eine klare
Auswahl der drei Wege, konkrete Startanweisungen sowie eine kurze Einordnung von
regelbasierter Übersetzung, KI-Vorhersage und experimentellen Daten.

**Noch kein vollständiger vorbereiteter KI-Durchlauf:** Für TC5b sind echte,
geprüfte Vorhersagen der Ausgangssequenz und einer Variante noch erforderlich.
Die Hub-Texte weisen diesen Entwicklungsstand sichtbar aus. Experimentelle Daten
werden nicht als KI-Ergebnisse ausgegeben. Ein eigener ColabFold-Lauf ist für
die bestehenden CA2-/H94N-Lernwege nicht erforderlich.

GB1 (56 AS, 1PGA) und Ubiquitin (76 AS, 1UBQ) erscheinen als angekündigte
Erweiterungen mit Quellenlinks. Sie werden noch nicht als fertige Lernwege angeboten.

## Bedienung

1. Einen der drei Lernwege auswählen.
2. Die kurze Abfolge im geöffneten Abschnitt lesen.
3. Das jeweilige Labor in einem neuen Tab öffnen.
4. Den beschriebenen Bereich im Labor wählen und dort weiterarbeiten.

Die Auswahl verwendet `#weg-1`, `#weg-2` oder `#weg-3`. Ein direkter Aufruf und
die Zurück-/Vorwärts-Navigation des Browsers zeigen den entsprechenden Abschnitt.
Der Hub speichert keine Sequenzen, Lernnotizen oder persönlichen Daten. Das
Öffnen eines Labors überträgt keine frei eingegebene Sequenz. Der GENLAB-Link
wählt das bekannte TC5b-Beispiel über `?example=tc5b` aus. Dabei ist die
Ausgangssequenz A bereits gesichert. Die drei Beispiele „Synonym: Asn bleibt
Asn“, „Missense: W6G“ und „Vorzeitiger Stopp: W6*“ gehen jeweils von dieser
Ausgangssequenz aus. Vor der experimentellen Betrachtung führt der Hub über
„Ausgangssequenz A wieder einsetzen“ zurück zur ursprünglichen Peptidfolge.

PROTEINLABOR V0.2b.3 unterstützt keinen Hub-Parameter für die automatische
Bereichsauswahl. Deshalb stehen die tatsächlichen Bedienschritte explizit im Hub.
Die Aufteilung des bisherigen PROTEINLABOR-Sequenzbereichs ist ein separater
Entwicklungsschritt; der Hub verändert dessen Code nicht.

## Links und Fassungen

Alle veränderlichen Labor-/Notebookziele stehen zentral im `GPL_CONFIG`-Objekt am
Ende von `index.html`. Die beiden Vorschauziele sind eingetragen:

- [GENLAB V0.2a.1 mit TC5b](https://raw.githack.com/ekerzendorfer/GENLAB/dev/genlab-v0.2a.1/versions/v0.2a.1/index.html?example=tc5b)
- [GPL-Fold-Notebook V0.1 in Colab](https://colab.research.google.com/github/ekerzendorfer/GENLAB/blob/b22d4e094f1e9b08c88ce9f531a47f677e4e5e65/notebooks/GPL_ColabFold_V0_1.ipynb)

Das Notebookziel ist auf den Commit `b22d4e094f1e9b08c88ce9f531a47f677e4e5e65`
festgelegt. Das GENLAB-Ziel folgt während der Entwicklung dem Branch
`dev/genlab-v0.2a.1`. Der URL-Zusatz `?example=tc5b` startet das geprüfte Beispiel.
Ungültige beziehungsweise noch nicht konfigurierte Ziele würden sichtbar
gesperrt; die Seite erlaubt hier ausschließlich absolute HTTPS-Verknüpfungen.

### Vorübergehende Hub-Vorschau

Das vorhandene Zielrepository `ekerzendorfer/GEN-PROTEINWERKSTATT` ist noch leer;
auf `main` wird vor der Autorenabnahme kein erster Commit veröffentlicht. Für
die gemeinsame Prüfung werden diese vier Hub-Dateien deshalb vorübergehend im
**GENLAB-Entwicklungsbranch unter `previews/gpl-v0.1a/`** bereitgestellt:

- [GPL-Hub V0.1a – Entwicklungsvorschau](https://raw.githack.com/ekerzendorfer/GENLAB/dev/genlab-v0.2a.1/previews/gpl-v0.1a/index.html)
- [GPL-Hub V0.1a – Autorenabnahme](https://raw.githack.com/ekerzendorfer/GENLAB/dev/genlab-v0.2a.1/previews/gpl-v0.1a/docs/V0.1a_ABNAHME.html)

Die beiden HTML-Dateien, diese README und das Prüfprotokoll entsprechen den
Dateien für das bestehende Hub-Repository. Nach der Autorenabnahme können sie
dorthin übernommen und die endgültigen Laborziele aktualisiert werden. Der
vorübergehende Vorschauort ändert weder den Namen GPL noch die geplante Trennung
von Hub und Laboren. Es wird kein neues Repository angelegt.

- GENLAB: vorhandenes Repository `ekerzendorfer/GENLAB`
- PROTEINLABOR: festgelegte Version `versions/v0.2b.3/`
- Neues GPL-Notebook: im GENLAB-Repository
- Vollständiges ColabFold-Notebook: optionaler Originalzugang bleibt erhalten

Externe Links öffnen einen neuen Tab mit `noopener noreferrer`. Die PDB-Quellen
sind direkt erreichbar. Die Hub-Seite benötigt selbst keine externen Bibliotheken,
Schriften, Analysedienste oder Rechenressourcen.

## Lokal ansehen

Im Repository:

```bash
python -m http.server 8000
```

Danach `http://localhost:8000/` öffnen. Die Labore und Quellen benötigen für ihren
Aufruf Internetzugang. Die Hub-Datei selbst funktioniert auch direkt als lokale
HTML-Datei; die sichtbaren Labor-Verknüpfungen werden dann ebenfalls ins Web geöffnet.

## Abnahme und Entwicklung

- [Klickbare Autorenabnahme](docs/V0.1a_ABNAHME.html)
- [Technische Prüfung und offene Grenzen](docs/V0.1a_PRUEFUNG.md)

Diese Fassung wird auf einem Entwicklungsbranch vorbereitet. Die
Veröffentlichung auf `main` folgt erst nach ausdrücklicher Autorenfreigabe.
Es wird kein neues Repository angelegt. COX-LAB bleibt ein getrennter Arbeitsstrang.

## Fachliche Grundlagen

- [TC5b, PDB 1L2Y](https://www.rcsb.org/structure/1L2Y): Kette A, 20 AS, Lösungs-NMR.
- [GB1, PDB 1PGA](https://www.rcsb.org/structure/1PGA): Kette A, 56 AS, Röntgenstruktur.
- [Ubiquitin, PDB 1UBQ](https://www.rcsb.org/structure/1UBQ): Kette A, 76 AS, Röntgenstruktur.
- [CA2/AZM, PDB 3HS4](https://www.rcsb.org/structure/3HS4).
- [H94N, PDB 2H4N](https://www.rcsb.org/structure/2H4N).
- [NCBI: genetischer Standardcode](https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi#SG1).
- [EMBL-EBI: Möglichkeiten und Grenzen von AlphaFold](https://www.ebi.ac.uk/training/online/courses/alphafold/an-introductory-guide-to-its-strengths-and-limitations/strengths-and-limitations-of-alphafold/).
- [RCSB: experimentelle und berechnete Strukturen](https://www.rcsb.org/docs/general-help/computed-structure-models-and-rcsborg).

Konzept: **Mag. Erich Kerzendorfer**. Technische und didaktische Entwicklung in
Zusammenarbeit mit ChatGPT.
