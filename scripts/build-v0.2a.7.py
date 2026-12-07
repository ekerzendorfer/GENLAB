"""Add the prepared ubiquitin example to the existing comparison and free-workflow views."""
import hashlib
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
def read(path):
    return (root / path).read_text(encoding="utf-8")
def once(s, old, new):
    if s.count(old) != 1:
        raise ValueError(f"Unexpected build marker: {old[:90]}")
    return s.replace(old, new)

def build_lab():
    path = root / 'data/ubiquitin'
    pdb = (path/'1UBQ.pdb').read_bytes()
    if hashlib.sha256(pdb).hexdigest() != 'd4a6812d8951cf6594e6a0763f089e35f5a80b62acb3c117b2c5565228a7b161':
        raise ValueError('Check the experimental 1UBQ reference before rebuilding.')
    fold = json.loads((path/'Ubiquitin.gpl.json').read_text())
    for key, text in [(fold['sequenceSha256'], fold['sequence']), (fold['model']['sha256'], fold['model']['text'])]:
        if key != hashlib.sha256(text.encode()).hexdigest():
            raise ValueError('Fold data checksum mismatch.')
    data = json.dumps(dict(reference=pdb.decode('ascii'),fold=fold),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    s = read('versions/v0.2a.6/index.html').replace('V0.2a.6','V0.2a.7').replace('GENLAB_v0.2a.6_', 'GENLAB_v0.2a.7_').replace('gpl-v0.1e/','gpl-v0.1f/').replace('Eigene Sequenz, TC5b und GB1','Eigene Sequenz, TC5b, GB1 und Ubiquitin')
    s = once(s,'<script id="gb1-data"','<template id="ubiPanelTemplate">'+read('src/v0.2a.7/ubiquitin-panel.html')+'</template>\n<script type="application/json" id="ubiData">'+data+'</script>\n<script id="gb1-data"')
    s = once(s,'    function startGb1(sequenceOnly) {', '''    function readUbiquitin() {
        const bundle = JSON.parse($('ubiData').textContent);
        const parsed = FreeReference.parse(bundle.reference);
        const chain = FreeWorkflow.reference(parsed,'A',bundle.fold.sequence);
        return {bundle, chain, method:parsed.method};
    }
    function startPreparedProtein(sequenceOnly, ubiquitin=false) {
        if(ubiquitin) $('gb1Panel').replaceWith($('ubiPanelTemplate').content.cloneNode(true));''')
    s = once(s,"const bundle = JSON.parse($('gb1-data').textContent);", """const sample = ubiquitin ? readUbiquitin() : null;
        const bundle = sample ? sample.bundle : JSON.parse($('gb1-data').textContent);
        const referenceText = sample ? sample.chain.model.text : bundle.reference;""")
    s = once(s,"const reference = studyCore.parsePdb(bundle.reference);","const reference = sample ? sample.chain.pdb : studyCore.parsePdb(referenceText);")
    s = once(s,"'>GB1_1PGA_Kette_A\\n' + reference.sequence","(ubiquitin ? '>Ubiquitin_1UBQ_Kette_A\\n' : '>GB1_1PGA_Kette_A\\n') + reference.sequence")
    s = once(s,"text:bundle.reference, points:reference.ca","text:referenceText, points:reference.ca")
    s = once(s,"position.value = '30';","position.value = ubiquitin ? '76' : '30';")
    s = once(s,"if (chosenExample === 'gb1' || chosenExample === 'gb1-sequence')", "if (chosenExample === 'ubiquitin') { startPreparedProtein(false,true); return; }\n    if (chosenExample === 'gb1' || chosenExample === 'gb1-sequence')")
    s = once(s,"startGb1(chosenExample === 'gb1-sequence');","startPreparedProtein(chosenExample === 'gb1-sequence');")
    s = once(s,'        writeInput(initial);', '''        if(new URLSearchParams(location.search).get('example')==='ubiquitin') {
            const {bundle,chain,method}=readUbiquitin();
            const input={...defaultInput, alphabet:'PROTEIN', raw:'>Ubiquitin_1UBQ_Kette_A\\n'+chain.sequence};
            const raw=JSON.stringify(bundle.fold);
            work.a=api.baseline(input);
            work.folds.A={raw,checked:api.fold(raw,work.a.sequence)};
            work.refs.A={raw:bundle.reference,chain,method};
            writeInput(input);
            go(3,'kiA+exA',false);
            notice('Ubiquitin ist als Form A mit KI-Modell und experimenteller Referenz 1UBQ geladen. In Schritt 4 kannst du eine Variante anlegen.');
            return;
        }
        writeInput(initial);''')
    return s

if __name__ == '__main__':
    out = root/'versions/v0.2a.7/index.html'
    out.parent.mkdir(parents=True,exist_ok=True)
    out.write_text(build_lab(),encoding='utf-8')
