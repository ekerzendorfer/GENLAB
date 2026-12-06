import ipywidgets as widgets
from IPython.display import display, HTML, clear_output
from html import escape
try:
    from google.colab import output as colab_output
    colab_output.enable_custom_widget_manager()
except ImportError:
    pass

examples = {
    "TC5b · Ausgangsform A": (TC5B_A, "TC5b Ausgangsform A"),
    "TC5b · W6G B": (TC5B_B, "TC5b W6G – Forschungsvariante B"),
    "GB1 · 1PGA · A (56 AS)": (
        "MTYKLILNGKTLKGETTTEAVDAATAEKVFKQYANDNGVDGEWTYDDATKTFTVTE",
        "GB1 · Ausgangsform · 1PGA Kette A",
    ),
    "Ubiquitin · 1UBQ · A (76 AS)": (
        "MQIFVKTLTGKTITLEVEPSDTIENVKAKIQDKEGIPPDQQRLIFAGKQLEDGRTLSDYNIQKESTLHLVLRLRGG",
        "Ubiquitin · Ausgangsform · 1UBQ Kette A",
    ),
}
# Filled by the GENLAB download. Only the base64 data literal varies between copies.
GPL_TRANSFER_B64 = ""
initial_sequence, initial_label = initial_input(GPL_TRANSFER_B64)
custom_case = "Eigene Sequenz"
case_choice = widgets.Dropdown(options=[custom_case, *examples],
                               description="Auswahl:", layout=widgets.Layout(width="100%"))
sequence_input = widgets.Textarea(value=initial_sequence, description="Sequenz:",
                                  placeholder="Einbuchstabencode oder >FASTA-Name und Sequenz",
                                  layout=widgets.Layout(width="100%", height="105px"))
upload_input = widgets.FileUpload(accept=".fa,.faa,.fasta,.txt", multiple=False, description="FASTA laden")
label_input = widgets.Text(value=initial_label, description="Name:",
                           placeholder="Optional · sonst gilt der Name aus der FASTA-Kopfzeile",
                           layout=widgets.Layout(width="100%"))
msa_choice = widgets.Dropdown(options=[
    ("Standard: verwandte Sequenzen suchen (MMseqs2)", "mmseqs2_uniref_env"),
    ("Nur die eingegebene Sequenz (ohne MMseqs2-Suche)", "single_sequence")],
    value="mmseqs2_uniref_env", description="Methode:", layout=widgets.Layout(width="100%"))
check_button = widgets.Button(description="Sequenz prüfen", button_style="info")
input_status = widgets.Output()
gpl_export_output = widgets.Output()
gpl_last_run = None
gpl_current_result = None
_changing_example = False


def snapshot_input():
    parsed = parse_protein_input(sequence_input.value)
    parsed["label"] = label_input.value.strip() or parsed["header"] or "Eigene Sequenz"
    parsed["msaMode"] = msa_choice.value
    return parsed


def check_input(_=None):
    with input_status:
        clear_output(wait=True)
        try:
            request = snapshot_input()
            print(f"Geprüft: {len(request['sequence'])} Aminosäuren · {request['label']}")
            print(request["sequence"])
            if request["sequence"] == TC5B_B:
                print("W6G ist eine Forschungsvariante. Eine biologische Wirkung wird hier nicht behauptet.")
            if len(request["sequence"]) < 20:
                print("Kurze Übungspeptide besitzen nicht zwingend eine einzelne stabile Faltung. Ergebnis vorsichtig deuten.")
            print("A und B bitte mit derselben Methode berechnen. Änderungen erfordern einen neuen Lauf in Schritt 3.")
        except ValueError as exc:
            print("Bitte korrigieren:", exc)


def invalidate_input(change):
    global gpl_current_result
    gpl_current_result = None
    with gpl_export_output:
        clear_output(wait=True)
        print("Eingabe oder Methode geändert. Für ein neues Ergebnis Schritt 3 und 4 erneut ausführen.")
    if _changing_example:
        return
    if change["owner"] is sequence_input:
        pasted_header = change["new"].lstrip().startswith(">")
        if case_choice.value != custom_case or pasted_header or label_input.value == initial_label:
            # A pasted FASTA supplies its own name, including when switching from A to B.
            set_case(custom_case, change["new"], "")
    with input_status:
        clear_output(wait=True)
        print("Eingabe geändert – bitte mit „Sequenz prüfen“ kontrollieren.")


def set_case(choice, text, label):
    global _changing_example, gpl_current_result
    gpl_current_result = None
    _changing_example = True
    try:
        case_choice.value = choice
        sequence_input.value = text
        label_input.value = label
    finally:
        _changing_example = False


def choose_example(change):
    if _changing_example:
        return
    choice = change["new"]
    text, label = examples.get(choice, ("", ""))
    set_case(choice, text, label)
    check_input()


def load_upload(change):
    if not change["new"]:
        return
    try:
        text = read_sequence_upload(change["new"])
    except ValueError as exc:
        set_case(custom_case, "", "")
        with input_status:
            clear_output(wait=True)
            print("Datei nicht übernommen:", exc)
    else:
        set_case(custom_case, text, "")
        check_input()


upload_input.observe(load_upload, names="value")
case_choice.observe(choose_example, names="value")
for control in (sequence_input, label_input, msa_choice):
    control.observe(invalidate_input, names="value")
check_button.on_click(check_input)
display(HTML("<p><b>Protein-Eingang:</b> Einbuchstabencode oder ein Protein-FASTA. "
             "DNA/RNA bitte zuvor im GENLAB übersetzen. Die Arbeitsgrenze dieses Notebooks beträgt 500 Aminosäuren.</p>"))
display(widgets.VBox([case_choice, sequence_input, upload_input, label_input, msa_choice, check_button, input_status]))
if initial_sequence:
    check_input()
else:
    with input_status:
        print("Füge deine Sequenz ein, lade eine FASTA-Datei oder wähle ein Beispiel. Drücke dann „Sequenz prüfen“.")
