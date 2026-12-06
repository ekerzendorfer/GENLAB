# GPL · Eine Sequenz vorhersagen und zurück ins GENLAB bringen

**ColabFold-Notebook V0.1.3 · Eigene Sequenz, TC5b, GB1 oder Ubiquitin**

Für jede Form brauchst du eine Proteinsequenz und einen eigenen Lauf. Eine aus dem GENLAB heruntergeladene Notebook-Kopie enthält bereits die ausgewählte Form. Öffne sie in Colab über **Datei → Notebook hochladen**. Beim direkten Öffnen des allgemeinen Notebooks kannst du FASTA einfügen, eine Datei laden oder ein Beispiel auswählen.

1. **Sequenz übernehmen.** Starte Zelle 1 über das Dreieck links. Prüfe bei einer vorbereiteten Kopie die angezeigte Sequenz. Sonst füge unter **Eigene Sequenz** das kopierte FASTA ein oder wähle **FASTA laden**. Auch Einbuchstabencode ist möglich. Der Name aus der FASTA-Kopfzeile wird übernommen. **Sequenz prüfen** zeigt Namen, Länge und Buchstabenfolge. Vergleiche sie mit Form A oder B im GENLAB.
2. **Laufzeit vorbereiten.** Wähle in Colab unter **Laufzeit → Laufzeittyp ändern** eine angebotene NVIDIA-GPU, beispielsweise T4. Ein Laufzeitwechsel leert die Sitzung. Starte danach bei Bedarf wieder mit Zelle 1 und übernimm die Sequenz erneut. Führe Zelle 2 aus und warte auf **Bereit**. Bei einer fehlenden GPU kannst du dieselbe Notebook- oder FASTA-Datei später wieder öffnen.
3. **Modell berechnen.** Starte Zelle 3. Im Standardmodus sendet sie die Proteinsequenz an den öffentlichen MMseqs2-Dienst zur Suche verwandter Sequenzen. Wähle für den Vergleich von A und B dieselbe Methode.
4. **Ergebnis sichern.** Starte Zelle 4 und wähle **GPL-Ergebnis herunterladen**. Die `.gpl.json` enthält Modell, Sequenz, Vertrauenswerte und Herkunft. Lade sie im GENLAB bei der entsprechenden Form (A oder B). Alternativ kannst du das Rang-1-Modell als PDB sichern.

**Zweiter Lauf in derselben GPU-Sitzung.** Sichere zuerst das A-Ergebnis. Wechsle im bereits geöffneten Eingabefeld auf das FASTA von B (Einfügen oder **FASTA laden**), drücke **Sequenz prüfen** und kontrolliere Namen und Länge. Führe jetzt nur Zellen 3 und 4 erneut aus. Wenn du stattdessen eine zweite Notebook-Datei öffnest, kann Colab eine eigene Laufzeit zuweisen.

**Vorgefertigte Beispiele.** Im Auswahlfeld findest du TC5b (A), W6G (B), GB1 und Ubiquitin. W6G ersetzt Tryptophan an Position 6 durch Glycin. GB1 und Ubiquitin entsprechen den Sequenzen von 1PGA bzw. 1UBQ, jeweils Kette A. Für den Unterricht stehen geprüfte Ergebnisse auch im GENLAB bereit.

**Wie lese ich Rang 1?** ColabFold liefert für eine Einzelkette mehrere Strukturvorschläge. Rang 1 hat in diesem Lauf den höchsten mittleren pLDDT. pLDDT beschreibt das lokale Modellvertrauen. Für Aussagen über Faltung in Lösung, Stabilität oder biologische Funktion braucht es zusätzliche experimentelle Befunde. Gerade kurze Peptide können mehrere räumliche Formen annehmen.
