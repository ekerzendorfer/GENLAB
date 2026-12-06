"""Build the versioned GB1 route and its hub, keeping the reviewed TC5b route."""
import hashlib
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
src = root / 'src/v0.2a.5'
data = root / 'data/gb1'

def write(name, text):
    path = root / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text)

def subst(text, old, new):
    assert text.count(old) == 1, old[:100]
    return text.replace(old, new)

fold = json.loads((data/'GB1.gpl.json').read_text())
raw = (data/'1PGA.pdb').read_bytes()
assert hashlib.sha256(raw).hexdigest() == '908f8dbf3bb7567f36eec4683eb8cfab5ac0c011dfee1b9c940cab7f482bc841'
assert hashlib.sha256(fold['model']['text'].encode()).hexdigest() == fold['model']['sha256']
assert hashlib.sha256(fold['sequence'].encode()).hexdigest() == fold['sequenceSha256']
reference = [s for s in raw.decode('ascii').splitlines() if s.startswith(('HELIX ', 'SHEET ')) or
             (s.startswith('ATOM  ') and s[21] == 'A')]
bundle = json.dumps({'reference':'\n'.join(reference)+'\nEND\n','fold':fold},ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')

page=(root/'versions/v0.2a.4/index.html').read_text().replace('V0.2a.4','V0.2a.5').replace('GENLAB_v0.2a.4_','GENLAB_v0.2a.5_').replace('gpl-v0.1c.1/','gpl-v0.1d/')
page=page.replace('TC5b-Lernweg zur Autorenabnahme','TC5b und GB1').replace('V0.2a.5 – TC5b erforschen','V0.2a.5 – TC5b und GB1 erforschen')
page=subst(page,'<main id="main">','<main id="main">\n'+(src/'gb1.html').read_text())
page=subst(page,'<script id="tc5b-data"', '<script id="gb1-data" type="application/json">'+bundle+'</script>\n<script id="tc5b-data"')
page=subst(page,'</style>', '''
.gb1-case #sidebar,.gb1-case .research-nav,.gb1-case #main > :not(#gb1Panel) {display:none}
.gb1-case #main {width:100%}
#gb1Panel {container-type:inline-size}
#gb1Panel .model-workspace {margin-top:16px}
#gb1Viewer svg {width:100%;height:100%;display:block}
#gb1Panel .gb1-ref {color:#176e72}
#gb1Panel .gb1-ki {color:#a84914}
#gb1Panel #sequenceCanvas {min-height:0}
#gb1Panel label {display:block;margin-bottom:8px}
</style>''')
old="    if (new URLSearchParams(location.search).get('example') === 'tc5b') {"
page=subst(page,old,(src/'gb1.js').read_text()+"""
    const chosenExample = new URLSearchParams(location.search).get('example');
    if (chosenExample === 'gb1' || chosenExample === 'gb1-sequence') {
        startGb1(chosenExample === 'gb1-sequence');
        if (chosenExample === 'gb1') return;
    } else if (chosenExample === 'tc5b') {""")
write('versions/v0.2a.5/index.html',page)

hub=(root/'previews/gpl-v0.1c.1/index.html').read_text().replace('0.1c.1','0.1d').replace('TC5b und freies Labor','TC5b und GB1')
hub=hub.replace('../../docs/v0.2a.4/ABNAHME.html','../../docs/v0.2a.5/ABNAHME.html')
hub=hub.replace('v0.2a.4/index.html?mode=free','v0.2a.5/index.html?mode=free')
start='TC5b mit vorbereiteten Daten erforschen ↗</a>'
gb1='<a class="button secondary" href="../../versions/v0.2a.5/index.html?example=gb1" target="_blank" rel="noopener noreferrer">GB1 mit dem Experiment vergleichen ↗</a>'
hub=subst(hub,start,start+gb1)
hub=subst(hub,'Weitere Ausgangsmodelle selbst berechnen','Weitere Proteine untersuchen')
hub=subst(hub,'Jedes ergibt ein eigenes Modell für den späteren Vergleich mit der experimentellen Struktur.', 'Für GB1 kannst du den vorbereiteten Vergleich direkt öffnen.')
hub=subst(hub,'Eine kompakte Domäne mit Helix und β-Faltblatt.</p></div><span class="badge">Im Notebook wählbar</span>', 'Eine kompakte Domäne mit Helix und β-Faltblatt.</p><a href="../../versions/v0.2a.5/index.html?example=gb1">KI und Experiment vergleichen ↗</a></div><span class="badge">Ohne eigenen Fold-Lauf</span>')
write('previews/gpl-v0.1d/index.html',hub)
