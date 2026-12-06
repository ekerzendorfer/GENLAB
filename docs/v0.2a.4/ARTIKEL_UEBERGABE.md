# CHEMIE mit KI · Teil 3 · Forschungsweg 1

**Stand für die Redaktion:** Der Autor hat den freiwilligen Zusatzversuch zur Leserasterverschiebung am 6. Dezember 2026 abgenommen. Der folgende Text und die Abbildung beziehen sich auf die versionsfeste GEN-LAB-Fassung V0.2a.4.

## Textvorschlag

Wie weit reicht die Wirkung eines einzigen Buchstabens? Im GEN-LAB verfolgen Schüler:innen die Übersetzung einer synthetisch gewählten Codonfolge für das Miniprotein Trp-cage (TC5b). An Position 6 steht das RNA-Codon UGG für Tryptophan. Ein Basenaustausch macht daraus GGG, und die Kette erhält dort Glycin. Beide Peptide sind 20 Aminosäuren lang. Wird an derselben Stelle eine Base gelöscht, entsteht ebenfalls Glycin. Der Unterschied zeigt sich erst beim Weiterlesen: Im verschobenen Raster folgt UGA, und die Übersetzung endet nach sechs Aminosäuren.

Für den räumlichen Vergleich stehen zwei vorbereitete ColabFold-Modelle und eine experimentelle NMR-Struktur der Ausgangsform bereit. Schüler:innen richten zuerst die Vorhersage der Ausgangsform an der experimentellen Referenz aus. Anschließend vergleichen sie diese Vorhersage mit jener der W6G-Variante. Der genetische Code legt den Austausch eindeutig fest. Die Überlagerung zeigt, wie weit die beiden berechneten Rückgrate auseinanderliegen. Ob die Mutation das Peptid unter bestimmten Bedingungen destabilisiert, bleibt eine experimentelle Frage.

## Druckfähige Abbildung

![Überlagerung der beiden Cα-Rückgrate mit Markierung an Position 6](TC5b_W6G_Artikel.svg)

**Bildlegende zur Vektorgrafik:** Räumlich ausgerichtete Cα-Rückgrate der zwei ColabFold-Modelle, auf eine gemeinsame Ebene projiziert. Durchgezogenes Blau zeigt TC5b, gestricheltes Orange W6G. Die Ziffern markieren die beiden Cα-Atome an Position 6. Der RMSD von 3,102 Å bezieht sich auf den räumlichen Vergleich aller 20 Positionen.

## Alternative für einen Screenshot aus der App

[Station 3 des abgenommenen Stands öffnen](https://raw.githack.com/ekerzendorfer/GENLAB/f914101b87559f22f154a3a316d9cea29cdd0ae1/versions/v0.2a.4/index.html?example=tc5b#tcStep3). „W6G einsetzen und RNA ansehen“ wählen, danach „4 · Modelle vergleichen“. Für den Screenshot beide Rückgrate und die Legende im Ausschnitt lassen.

**Bildlegende zum Screenshot:** Zwei KI-Vorhersagen für das 20-Reste-Miniprotein TC5b. Blau zeigt die Ausgangsform, Orange die W6G-Variante. Die magentafarbene Markierung kennzeichnet jeweils das Cα-Atom an Position 6. Nach Ausrichtung aller 20 Cα-Paare beträgt der RMSD 3,102 Å. Die experimentelle NMR-Referenz der Ausgangsform wird in einem eigenen Vergleich untersucht.

**Zahlen für die Redaktion:** Ausgangsmodell gegen Modell 1 aus dem NMR-Ensemble 1L2Y: 0,692 Å Cα-RMSD. Gegen alle 38 NMR-Modelle: 0,445–1,209 Å. Mittlerer pLDDT der beiden Vorhersagen: 94,89 (TC5b) und 65,79 (W6G). pLDDT beschreibt lokales Modellvertrauen. Für die W6G-Variante wird hier keine experimentelle Struktur verwendet.

[Experimentelle Referenz 1L2Y](https://www.rcsb.org/structure/1L2Y) · [Originalarbeit zu TC5b](https://doi.org/10.1038/nsb798) · [Dokumentation der Modelle und Ausrichtung](../v0.2a.2/PRUEFUNG.md)
