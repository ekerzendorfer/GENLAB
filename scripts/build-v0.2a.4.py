"""Add the optional TC5b frameshift exercise to the reviewed classroom layout."""
from pathlib import Path

root = Path(__file__).resolve().parents[1]
src = root / 'src/v0.2a.4'
page = (root / 'versions/v0.2a.3/index.html').read_text()
page = page.replace('V0.2a.3', 'V0.2a.4').replace('GENLAB_v0.2a.3_', 'GENLAB_v0.2a.4_')
page = page.replace('../../previews/gpl-v0.1c/', '../../previews/gpl-v0.1c.1/')

def insert(anchor, extra):
    global page
    assert page.count(anchor) == 1, anchor
    page = page.replace(anchor, extra + anchor)

insert('  </div>\n  <div class="tc-station" id="tcStep4">', (src/'addon.html').read_text())
insert("        $('tcSetB').disabled=!canMutate;", "        $('tcFrameContinue').disabled=!canMutate;\n")
insert('    tcPlot();', (src/'addon.js').read_text())
insert('</style>', """
#tcFrameAddon {background:white;border:1px solid #c5d7d9;border-radius:6px;padding:10px 12px}
#tcFrameAddon fieldset {margin:12px 0;padding:8px 12px;border:1px solid #c5d7d9}
#tcFrameAddon fieldset label {display:block;padding:4px 0}
#tcFrameAddon table {width:auto;min-width:min(100%,32rem)}
#tcFrameAddon td,#tcFrameAddon thead th {text-align:center}
#tcFrameAddon tbody th {text-align:left}
#tcFrameRna,#tcFramePeptide {display:block;overflow-wrap:anywhere}
""")
def save(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content)

save(root/'versions/v0.2a.4/index.html', page)
hub = (root/'previews/gpl-v0.1c/index.html').read_text()
hub = hub.replace('0.1c', '0.1c.1').replace('v0.2a.3/', 'v0.2a.4/')
save(root/'previews/gpl-v0.1c.1/index.html', hub)
