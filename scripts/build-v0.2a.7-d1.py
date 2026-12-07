"""Small viewer revision based on the Ubiquitin preview."""
from pathlib import Path

root = Path(__file__).resolve().parents[1]
src = root / 'src/v0.2a.7-d1'
lab = (root/'versions/v0.2a.7/index.html').read_text()
def replace_once(before, after):
    global lab
    if lab.count(before) != 1:
        raise ValueError(before[:100])
    lab=lab.replace(before,after)
replace_once((root/'src/v0.2a.6/viewer.js').read_text(),(src/'viewer.js').read_text())
replace_once('        function showModels() {',(src/'comparison.js').read_text()+'        function showModels() {')
replace_once('viewer.show(selected, selected.length===2 ? api.mapping(selected[0],selected[1],work.a,work.b) : null);','displayComparison(items,keys);')
replace_once('<select id="wfWhich"></select>', """<select id="wfWhich"></select>
        <div id="wfPairControls" class="btn-group" role="group" aria-label="Ansichten desselben Strukturpaars" hidden>
          <button type="button" class="btn-secondary"></button>
          <button type="button" class="btn-secondary"></button>
          <button type="button" class="btn-secondary"></button>
        </div>""")
replace_once('</style>', '#wfPairControls[hidden]{display:none} #wfPairControls button[aria-pressed="true"]{background:#175c58;color:white}\n</style>')
lab=lab.replace('gpl-v0.1f/', 'gpl-v0.1f-d1/')
lab=lab.replace('V0.2a.7','V0.2a.7-D1').replace('GENLAB_v0.2a.7_', 'GENLAB_v0.2a.7-D1_')
dest = root/'versions/v0.2a.7-d1'
dest.mkdir(exist_ok=True,parents=True)
(dest/'index.html').write_text(lab)

hub=(root/'previews/gpl-v0.1f/index.html').read_text()
hub=hub.replace('versions/v0.2a.7/', 'versions/v0.2a.7-d1/').replace('V0.1f ·', 'V0.1f-D1 ·').replace("version: '0.1f'","version: '0.1f-D1'")
hub_dir=root/'previews/gpl-v0.1f-d1'
hub_dir.mkdir(exist_ok=True,parents=True)
(hub_dir/'index.html').write_text(hub)
