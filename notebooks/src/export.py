from google.colab import files

if not globals().get("gpl_last_run"):
    raise RuntimeError("Noch kein vollständig geprüftes Ergebnis. Bitte Schritt 3 abschließen.")
current = snapshot_input()
finished = gpl_last_run["request"]
if any(current[key] != finished[key] for key in ("sequence", "label", "msaMode")):
    raise RuntimeError("Die Eingabe wurde seit dem Lauf verändert. Bitte Schritt 3 für diese Eingabe erneut ausführen.")
gpl_current_result = gpl_last_run["package"]
result_snapshot = gpl_last_run


def ensure_current_result():
    now = snapshot_input()
    if not gpl_current_result or any(now[key] != finished[key] for key in ("sequence", "label", "msaMode")):
        raise RuntimeError("Eingabe geändert. Bitte zuerst die neue Sequenz berechnen.")


def download_package(_):
    ensure_current_result()
    files.download(str(result_snapshot["path"]))


def download_pdb(_):
    ensure_current_result()
    files.download(str(result_snapshot["pdbPath"]))


with gpl_export_output:
    clear_output(wait=True)
    package = result_snapshot["package"]
    display(HTML(f"<h3>{escape(package['label'])}</h3><p><b>KI-Vorhersage · Rang 1 nach mittlerem pLDDT</b><br>"
                 f"{len(package['sequence'])} Aminosäuren · mittlerer pLDDT {package['confidence']['meanPlddt']:.2f}<br>"
                 f"<code>{escape(package['sequence'])}</code></p>"))
    try:
        import py3Dmol
        view = py3Dmol.view(width=640, height=440)
        view.addModel(package["model"]["text"], "pdb")
        view.setStyle({}, {"cartoon": {"color": "#17a398"}, "stick": {"radius": 0.12}})
        for pos, value in enumerate(package["confidence"]["plddt"], start=1):
            color = "#0053d6" if value >= 90 else "#65cbf3" if value >= 70 else "#ffdb13" if value >= 50 else "#ff7d45"
            view.setStyle({"resi": pos}, {"cartoon": {"color": color}, "stick": {"radius": 0.12, "color": color}})
        view.setBackgroundColor("white")
        view.zoomTo()
        view.show()
    except Exception as exc:
        print("Die 3D-Anzeige konnte nicht geöffnet werden. Das geprüfte Ergebnis kann trotzdem übernommen werden.")
        print(type(exc).__name__ + ": " + str(exc))
    display(HTML("<p><b>pLDDT:</b> Dunkelblau ≥90 · Hellblau 70–&lt;90 · Gelb 50–&lt;70 · Orange &lt;50.<br>"
                 "Die Farben zeigen das Vertrauen des Modells, keine experimentell gemessene Stabilität. "
                 "Rang 1 ist das am höchsten bewertete Modell dieses Laufs.</p>"))
    get_package = widgets.Button(description="GPL-Ergebnis herunterladen", button_style="success",
                                  layout=widgets.Layout(width="250px"))
    get_pdb = widgets.Button(description="Nur PDB herunterladen", layout=widgets.Layout(width="220px"))
    get_package.on_click(download_package)
    get_pdb.on_click(download_pdb)
    display(widgets.HBox([get_package, get_pdb]))
    serialized = result_snapshot["path"].read_text(encoding="utf-8")
    safe_text = escape(serialized)
    ident = "gpl_" + package["provenance"]["jobId"]
    display(HTML(f'''<details><summary><b>Download klappt nicht? Ergebnistext kopieren</b></summary>
      <p>Der folgende Text ist dieselbe vollständige GPL-Datei. Im GENLAB „Ein berechnetes Ergebnis übernehmen“ öffnen, dann „Alternativ: Ergebnistext aus dem Notebook einfügen“ und „Ergebnistext prüfen &amp; übernehmen“ wählen.
      Falls die Kopiertaste gesperrt ist: in das Textfeld klicken, Strg+A und Strg+C verwenden.</p>
      <button type="button" onclick="(async () =&gt; {{ const t=document.getElementById('{ident}');
      try {{ await navigator.clipboard.writeText(t.value); this.textContent='Ergebnis kopiert'; }}
      catch(e) {{ t.focus(); t.select(); this.textContent='Jetzt Strg+C drücken'; }} }})()">GPL-Ergebnis kopieren</button>
      <textarea id="{ident}" readonly style="display:block;width:100%;height:130px;margin-top:8px;box-sizing:border-box"
      aria-label="Vollständiger GPL-Ergebnistext">{safe_text}</textarea></details>'''))
    display(HTML("<p><b>Zurück im GENLAB:</b> die passende Ausgangssequenz oder Variante auswählen und die "
                 "<code>.gpl.json</code>-Datei laden beziehungsweise den Ergebnistext einfügen. "
                 "Die App prüft die Sequenzzuordnung erneut. Für einen A/B-Vergleich beide Ergebnisse getrennt sichern.</p>"))
    print("Datei in Colab:", result_snapshot["path"])
    print("Ersatzweg: linkes Ordnersymbol → content/gpl_runs → obiger Job → .gpl.json → Download.")
display(gpl_export_output)
