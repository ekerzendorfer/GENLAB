# GPL · Eine Sequenz vorhersagen und zurück ins GENLAB bringen

**ColabFold-Notebook V0.1.2 · TC5b, GB1 und Ubiquitin · Erprobungsfassung**

Vier Schritte: **1 Sequenz wählen → 2 Laufzeit vorbereiten → 3 vorhersagen → 4 ansehen und übernehmen.**

Dieses Notebook untersucht **eine einzelne Peptid-/Proteinkette pro Lauf**. Die TC5b-Ausgangssequenz A (20 Aminosäuren) und die Forschungsvariante W6G (B) sind vorbelegt. W6G ersetzt Tryptophan an Position 6 durch Glycin. Ihre tatsächliche Struktur oder biologische Wirkung wird hier **nicht als bekannt vorausgesetzt**.

**Für GB1 und Ubiquitin** sind die Aminosäurefolgen der jeweiligen experimentellen Referenz hinterlegt. Wähle zuerst **GB1 · 1PGA · A (56 AS)**. Sichere nach der Berechnung die GPL-Datei. Wähle dann im selben Auswahlfeld **Ubiquitin · 1UBQ · A (76 AS)** und führe nur die Zellen 3 und 4 erneut aus. So erhältst du für jedes Protein ein eigenes Ausgangsmodell.

## So beginnst du

1. Falls Colab fragt, mit dem eigenen Google-Konto anmelden. Unter **Laufzeit → Laufzeittyp ändern → Hardwarebeschleuniger** eine **T4 GPU** oder eine andere angebotene NVIDIA-GPU wählen und **Speichern**. Nach einem Wechsel der Laufzeit **Zelle 1 und Zelle 2 erneut ausführen**. Warte in Zelle 2 auf **„Bereit“**, bevor du die Berechnung startest.
2. Die vier nummerierten Codezellen nacheinander mit dem Dreieck links ausführen. In Schritt 1 die Sequenz auswählen oder eine eigene Proteinsequenz bzw. ein FASTA mit genau einem Eintrag einfügen.
3. **Schritt 3 startet die eigentliche Berechnung.** Dabei wird die Sequenz im Standardmodus an den öffentlichen MMseqs2-Dienst zur Suche verwandter Sequenzen übermittelt. Verwende hier Unterrichts- oder andere öffentlich verwendbare Sequenzen.
4. In Schritt 4 **„GPL-Ergebnis herunterladen“** wählen. Es entsteht **eine `.gpl.json`-Datei, kein ZIP**. Sie enthält das ausgewählte Modell, seine Sequenz, Vertrauenswerte und Herkunft. Alternativ lässt sich derselbe Ergebnistext kopieren.

**Für den Vergleich A/B:** Zuerst A berechnen und sichern, anschließend im bereits angezeigten Dropdown **TC5b · W6G B** wählen und **Schritt 3 und 4 erneut** ausführen. Die Sequenz wird beim Auswählen geprüft. **Zelle 1 dabei nicht erneut starten:** Sie setzt die Auswahl wieder auf A zurück. Schritt 2 ist in derselben Laufzeit nur einmal nötig. Für beide Läufe dieselbe Suchmethode verwenden.

**Wenn Zelle 2 „nvidia-smi fehlt“ meldet:** Die aktuelle Sitzung stellt das NVIDIA-Abfrageprogramm nicht bereit; häufig ist noch eine CPU-Laufzeit verbunden. Prüfe die Hardwarewahl wie oben. Die Installation und Faltung haben zu diesem Zeitpunkt noch nicht begonnen. Eine eingetragene GPU-Voreinstellung im Notebook garantiert keine tatsächlich zugeteilte GPU.

**Was das Ergebnis bedeutet:** ColabFold sagt eine mögliche räumliche Struktur voraus; es simuliert nicht den zeitlichen Faltungsweg. Ausgegeben wird das unter den berechneten Modellen **nach mittlerem pLDDT am höchsten bewertete Modell**. pLDDT beschreibt das lokale Modellvertrauen. Es ist kein Messwert für Stabilität oder biologische Funktion. Ähnliche Modelle vor/nach einer Mutation schließen eine biologische Wirkung nicht aus.

Diese Erprobungsfassung wurde auf Notebook-Struktur, die gepinnte ColabFold-Schnittstelle und die Validierung/Exportlogik geprüft. Für TC5b und W6G liegen Autorenläufe aus V0.1.1 vor. Die beiden neuen Beispiele sind zur Berechnung vorbereitet. Colab-GPU und der Suchdienst können zeitweise nicht verfügbar sein; vorbereitete Unterrichtsmodelle bleiben deshalb ein eigener, notwendiger Bestandteil des Lernwegs.
