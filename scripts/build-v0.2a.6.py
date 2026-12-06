"""Build the free GENLAB workflow and its Hub preview from their reviewed predecessors."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src/v0.2a.6"
NOTEBOOK = "GPL_ColabFold_V0_1_3.ipynb"
NOTEBOOK_REVISION = "preview-freier-durchlauf-v0.2a.6"
NOTEBOOK_URL = (
    "https://colab.research.google.com/github/ekerzendorfer/GENLAB/blob/"
    + NOTEBOOK_REVISION + "/notebooks/" + NOTEBOOK
)


def read(path):
    return path.read_text(encoding="utf-8")


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"Expected a single build marker: {old[:90]}")
    return text.replace(old, new)


def build_lab():
    page = read(ROOT / "versions/v0.2a.5/index.html")
    page = page.replace("V0.2a.5", "V0.2a.6").replace("GENLAB_v0.2a.5_", "GENLAB_v0.2a.6_")
    page = page.replace("gpl-v0.1d/", "gpl-v0.1e/")
    page = replace_once(page, "V0.2a.6 – TC5b und GB1 erforschen", "V0.2a.6 – Eigene Sequenz, TC5b und GB1")
    page = replace_once(page, "V0.2a.6 · TC5b und GB1", "V0.2a.6 · Eigene Sequenz, TC5b und GB1")
    template = read(SRC / "workflow.html")
    workflow = replace_once(template, "__FREE_VIEWER__", read(SRC / "viewer.html"))
    page = replace_once(page, '<main id="main">', '<main id="main">\n' + workflow)
    link = '<a id="wfFromLab" href="?mode=workflow">Freier Durchlauf mit eigener Sequenz</a>'
    page = replace_once(page, '<a href="#inputHeading">1 Sequenz</a>', link + '<a href="#inputHeading">1 Sequenz</a>')
    page = replace_once(page, "</style>", read(SRC / "workflow.css") + "\n</style>")

    notebook = json.loads(read(ROOT / "notebooks" / NOTEBOOK))
    safe_json = json.dumps(notebook, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    additions = [f'<script type="application/json" id="wfNotebook">{safe_json}</script>']
    for ident, filename in [
        ("wfCore", "workflow-core.js"),
        ("wfReference", "reference.js"),
        ("wfViewer", "viewer.js"),
        ("wfTransfer", "notebook-transfer.js"),
    ]:
        code = read(SRC / filename)
        if "</script" in code.lower():
            raise ValueError(f"Embedded script contains an HTML end tag: {filename}")
        additions.append(f'<script id="{ident}">\n{code}\n</script>')

    # The free workflow accepts single-record DNA/RNA FASTA in the typing preview
    # and when securing A. Existing worksheet modes keep their original input contract.
    old = "        const result = $('inputType').value==='PROTEIN' ? studyCore.parseProtein($('dnaInput').value) : core.translate($('dnaInput').value, {"
    new = """        const nucleotideTranslator = document.body.classList.contains('wf-open')
            ? globalThis.FreeWorkflow.nucleotidePreview : core.translate;
        const result = $('inputType').value==='PROTEIN' ? studyCore.parseProtein($('dnaInput').value) : nucleotideTranslator($('dnaInput').value, {"""
    page = replace_once(page, old, new)
    controller = "<script>\ndocument.addEventListener('DOMContentLoaded', () => {"
    page = replace_once(page, controller, "\n".join(additions) + "\n" + controller)
    entry = "    const chosenExample = new URLSearchParams(location.search).get('example');"
    route = """
    if (new URLSearchParams(location.search).get('mode') === 'workflow') {
        startFreeWorkflow();
        loadDrawingLibrary();
        return;
    }
"""
    page = replace_once(page, entry, read(SRC / "workflow-ui.js") + "\n" + route + entry)
    style, rest = page.split("</style>", 1)
    style = "\n".join(line.rstrip() for line in style.split("\n"))
    return (style + "</style>" + rest).replace("__FOLD_NOTEBOOK_URL__", NOTEBOOK_URL)


def build_hub():
    hub = read(ROOT / "previews/gpl-v0.1d/index.html").replace("0.1d", "0.1e")
    hub = replace_once(hub, "V0.1e · TC5b und GB1", "V0.1e · Freier Durchlauf")
    hub = replace_once(hub, "../../docs/v0.2a.5/ABNAHME.html", "../../versions/v0.2a.6/Abnahme.html")
    # Relative links work both on GitHub Pages and in a local copy of this version.
    hub = hub.replace("../../versions/v0.2a.5/", "../../versions/v0.2a.6/")
    tc5b_url = "../../versions/v0.2a.6/index.html?example=tc5b#tc5bGuide"
    tc5b_link = 'data-link="genlab" href="#link-status"'
    hub = replace_once(hub, tc5b_link, f'href="{tc5b_url}"')
    hub = replace_once(hub, "      genlab: new URL('../../versions/v0.2a.4/index.html?example=tc5b#tc5bGuide', location.href).href,\n", "")
    old_notebook = (
        "https://colab.research.google.com/github/ekerzendorfer/GENLAB/blob/"
        "ce12f5c01cf2e639c17e13c9327122c089753442/notebooks/GPL_ColabFold_V0_1_2.ipynb"
    )
    hub = replace_once(hub, old_notebook, NOTEBOOK_URL)
    hub = replace_once(hub, "Die Vorschau-Verknüpfungen zu GENLAB und Notebook benötigen JavaScript; die Quellen- und PROTEINLABOR-Links funktionieren weiterhin.",
                       "Die Labore und das Notebook benötigen zur Ausführung JavaScript.")
    marker = '      <div class="workspace">'
    card = '''      <section class="side-card" aria-labelledby="own-sequence-heading" style="margin-bottom:22px">
        <h2 id="own-sequence-heading">Ein eigenes Peptid oder Protein untersuchen</h2>
        <p>Baue deine Sequenz aus Codons auf oder importiere sie als FASTA. Der freie Durchlauf begleitet dich beim ersten ColabFold-Lauf und beim Öffnen deines Modells. Danach kannst du eine experimentelle Struktur hinzufügen oder eine Variante berechnen und beide Modelle vergleichen.</p>
        <a class="button" href="../../versions/v0.2a.6/index.html?mode=workflow">Freien Durchlauf starten →</a>
      </section>
'''
    return replace_once(hub, marker, card + marker)


if __name__ == "__main__":
    write(ROOT / "versions/v0.2a.6/index.html", build_lab())
    write(ROOT / "previews/gpl-v0.1e/index.html", build_hub())
