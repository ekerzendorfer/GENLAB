# TC5b: fachliche Grundlage des ersten GPL-Beispiels

**Datenstand: 6. Dezember 2026 · vorbereiteter Entwicklungsstand.**

## Was im Paket vorliegt

Die experimentelle Referenz ist [PDB 1L2Y](https://www.rcsb.org/structure/1L2Y):
TC5b, Kette A, 20 Aminosäuren, bestimmt mit Lösungs-NMR. Das Original enthält
38 eingereichte Modelle. Für den Einstieg ist Modell 1 ausgewählt; seine
Koordinaten wurden unverändert übernommen. Die Auswahl ist kein Qualitätsrang.
Das Ensemble beschreibt auch keine bekannten Gleichgewichtshäufigkeiten.

Die Sequenz lautet `NLYIQWLKDGGPSSGRPPPS`. TC5b ist ein künstlich entwickeltes
Miniprotein. Die Primärveröffentlichung beschreibt die Einbettung des
Tryptophan-Seitenrests in eine Umgebung aus Prolinresten:
[Neidigh et al. (2002), DOI 10.1038/nsb798](https://doi.org/10.1038/nsb798).

## Synthetisches Codierungsbeispiel

```text
AAT CTG TAT ATT CAA TGG CTG AAA GAT GGT GGT CCT TCT TCT GGT CGT CCT CCT CCT TCT TAA
```

Das sind 60 codierende Basen und ein abschließendes TAA. Die mRNA ergibt sich
für dieses **codierende DNA-Fragment in 5′→3′-Richtung** durch T→U. Diese
Codonwahl ist eine mögliche synthetische Codierung, kein nachgewiesenes
natürliches Gen. Mehrere Codons können dieselbe Aminosäure codieren; Referenz:
[NCBI-Standardcode, Tabelle 1](https://www.ncbi.nlm.nih.gov/Taxonomy/Utils/wprintgc.cgi#SG1).

Der Fragmentmodus erhält Asn an Position 1. Es wird kein Methionin ergänzt.
Die Zeichnung des Peptids ist das vorhandene formale GENLAB-Modell; sie ist
keine Berechnung von Protonierung, Faltung oder ribosomaler Synthesedynamik.

## Drei vorbereitete Sequenzänderungen

| Fall | Eingriff in der synthetischen DNA | Ergebnis |
|---|---|---|
| W6G | Base 16 T→G; TGG→GGG | `NLYIQGLKDGGPSSGRPPPS` |
| Synonym N1 | Base 3 T→C; AAT→AAC | unveränderte Proteinsequenz |
| W6* | Base 17 G→A; TGG→TAG | `NLYIQ`; Stopp beginnt ab Base 16 |

W6G ist eine **Forschungsvariante**: Der große aromatische Seitenrest von Trp
wird durch Gly ersetzt. Die App darf daraus eine Hypothese ableiten, aber
keine gemessene Mutantenstruktur oder gesicherte Funktionswirkung behaupten.

Eine publizierte Molekulardynamikstudie untersucht W6G und berichtet eine
ausgeprägte Destabilisierung im verwendeten Simulationsmodell. Dieser Befund
ist weder eine experimentelle W6G-Struktur noch eine ColabFold-Vorhersage:
[Wu et al., The Trp-cage miniprotein with single-site mutations](https://www.sciencedirect.com/science/article/abs/pii/S2210271X11003136).

Der synonyme Fall erhält denselben Proteineingang für die Strukturvorhersage.
Mögliche Wirkungen auf RNA oder Translation werden hier nicht berechnet.
Beim Stoppfall liefert das Übersetzungsmodell fünf Aminosäuren; es sagt nicht
voraus, ob dieses Produkt in einer Zelle stabil vorliegt.

## Status der KI-Vorhersagen

**In diesem Paket befinden sich noch keine KI-Vorhersagen.** `predictions`
bleibt bewusst leer. Vor dem vollständigen vorbereiteten KI-Vergleich sind
echte Läufe für Ausgangssequenz und W6G mit dokumentierten Einstellungen
erforderlich. Die experimentelle Referenz wird nicht als KI-Ergebnis verwendet.

Eine veröffentlichte AF2-Vorhersage von TC5b wurde in einer anderen Studie
beschrieben. Sie ersetzt nicht die Prüfung unseres Notebooks und liefert
keinen passenden Ausgangs-/W6G-Vergleich:
[Spiwok et al. (2022), DOI 10.3389/fmolb.2022.878133](https://www.frontiersin.org/journals/molecular-biosciences/articles/10.3389/fmolb.2022.878133/full).

## Dateien und reproduzierbare Prüfung

Die Dateien liegen unter `data/tc5b/`:

- `1L2Y_original.pdb`: unveränderte RCSB-Originaldatei mit dem gesamten Ensemble.
- `1L2Y_model1_chainA.pdb`: ausdrücklich ausgewähltes Modell; Atom-/TER-Zeilen und deponierte HELIX-Angaben unverändert.
- `1L2Y_rcsb_entry.json` und `1L2Y_rcsb_entity_1.json`: Originalantworten der RCSB-Daten-API.
- `case.json`: Sequenzen, Herkunft, Restzuordnung, Varianten, Prüfsummen und Quellen.
- `TC5b.fasta` und `TC5b_W6G.fasta`: Proteinsequenzen für die Erprobung.
- `curate.py`: reproduziert die Auswahl und das Beispiel aus der geprüften Originaldatei.

```bash
python data/tc5b/curate.py
python docs/tc5b/validate_case.py
```

Die zweite Prüfung verwendet unabhängig vom App-Code die NCBI-Referenzzeile
des Standardcodes. Sie prüft Prüfsummen, unveränderte Koordinaten, Restzuordnung,
Sequenzidentität, RNA, die drei einzelnen Basenänderungen und den Stoppabschnitt.
