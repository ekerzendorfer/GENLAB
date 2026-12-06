"""Generate the classroom layout using the reviewed V0.2a.2 page."""
from pathlib import Path

root = Path(__file__).resolve().parents[1]
src = root / 'src/v0.2a.3'
page = (root / 'versions/v0.2a.2/index.html').read_text()
notebook = 'https://colab.research.google.com/github/ekerzendorfer/GENLAB/blob/ce12f5c01cf2e639c17e13c9327122c089753442/notebooks/GPL_ColabFold_V0_1_2.ipynb'

def replace(old, new):
    global page
    assert page.count(old) == 1, old
    page = page.replace(old, new)

page = page.replace('V0.2a.2', 'V0.2a.3').replace('GENLAB_v0.2a.2_Peptid','GENLAB_v0.2a.3_Peptid')
replace('https://raw.githack.com/ekerzendorfer/GENLAB/preview-tc5b-v0.2a.2/previews/gpl-v0.1b/index.html','../../previews/gpl-v0.1c/index.html')
replace('https://colab.research.google.com/github/ekerzendorfer/GENLAB/blob/401bd73d7f2ad112d14be0612a39d30a4c8b5826/notebooks/GPL_ColabFold_V0_1_1.ipynb',notebook)
replace('</style>',(src/'workspace.css').read_text()+'</style>')
replace('<section id="tc5bGuide"','<section hidden id="tc5bGuide"')
replace('<a href="#tc5bGuide">TC5b-Lernweg','<a href="?example=tc5b#tc5bGuide" target="_blank" rel="noopener">TC5b-Lernweg ↗')
replace('<nav class="tc-steps"', '''<p class="tc-guide-exit"><a href="#inputHeading">Alle Laborbereiche mit der aktuellen Sequenz anzeigen</a> · <a href="?mode=free#inputHeading" target="_blank" rel="noopener">Leeres GEN-LAB öffnen ↗</a></p>
  <nav class="tc-steps"''')
replace('<div class="btn-group"><a href="#protocolHeading" class="btn-link btn-secondary">Vermutung notieren</a>', '<div id="tcHypothesisSlot"></div><div class="btn-group">')
replace('<a href="#protocolHeading" class="btn-link btn-secondary">Forschungsprotokoll öffnen</a>', '<p>Deine Vermutung aus Station 3 steht bereits im Protokoll darunter.</p>')
replace('  <p class="hint">Die experimentelle TC5b-Referenz', '  <div class="model-workspace"><div class="model-controls">\n  <p class="hint">Die experimentelle TC5b-Referenz')
replace('  <div id="researchViewer"','  </div><div class="model-display">\n  <div id="researchViewer"')
replace('  <div id="modelMetadata"','  </div></div>\n  <div id="modelMetadata"')
replace('  <div id="modelMetadata" class="model-metadata"></div>', '  <details><summary>Herkunft und Recheneinstellungen</summary><div id="modelMetadata" class="model-metadata"></div></details>')
replace('TC5b laden und RNA ansehen</button>', 'TC5b laden und RNA ansehen</button> <label><input id="showPeptide1" type="checkbox"> Auch die 2D-Peptidstruktur zeigen</label>')
replace('W6G einsetzen und RNA ansehen</button></div>', 'W6G einsetzen und RNA ansehen</button></div><label><input id="showPeptide3" type="checkbox"> Auch die 2D-Peptidstruktur zeigen</label>')
replace('        </main>', '''<nav hidden id="stationFooter" class="card tc-progress" aria-label="Station wechseln">
  <a id="stationBack" class="btn-link btn-secondary">← Vorherige Station</a>
  <a id="stationReturn">Zum aktuellen Auftrag</a>
  <a id="stationNext" class="btn-link btn-example">Nächste Station →</a>
</nav>
        </main>''')
replace("        tcOpen('modelSection');","        if (!station) tcOpen('modelSection');")
replace("if(new URLSearchParams(location.search).get('example')==='tc5b') loadTc5b();", (src/'workspace.js').read_text()+"""
    if (new URLSearchParams(location.search).get('example') === 'tc5b') {
        loadTc5b();
        if (!location.hash) showStation(1,false);
        else followStation();
    } else {
        followStation();
    }""")
target = root / 'versions/v0.2a.3/index.html'
target.parent.mkdir(exist_ok=True)
target.write_text(page)
