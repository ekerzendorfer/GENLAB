#!/usr/bin/env python3
"""Build a separate TC5b review version without rewriting the accepted base."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'src/v0.2a.2'
FOLD = ROOT / 'data/tc5b/fold'
TARGET = ROOT / 'versions/v0.2a.2/index.html'
page = (ROOT / 'versions/v0.2a.1/index.html').read_text(encoding='utf-8')


def swap(old, new):
    global page
    if page.count(old) != 1:
        raise ValueError(f'Expected exactly one occurrence of {old[:140]!r}, got {page.count(old)}')
    page = page.replace(old, new)


def src(path):
    return (SRC / path).read_text(encoding='utf-8')


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def pack(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')


swap('GENLAB V0.2a.1 – Sequenz, RNA und TC5b','GENLAB V0.2a.2 – TC5b erforschen')
swap('V0.2a.1 · Basis zur Autorenabnahme','V0.2a.2 · TC5b-Lernweg zur Autorenabnahme')
swap('GENLAB V0.2a.1 · Forschungsprotokoll','GENLAB V0.2a.2 · Forschungsprotokoll')
swap('GENLAB_v0.2a.1_Peptid.fasta','GENLAB_v0.2a.2_Peptid.fasta')
swap('<a href="#inputHeading">1 Sequenz', '<a href="#tc5bGuide">TC5b-Lernweg</a><a href="#inputHeading">1 Sequenz')
swap('</style>',src('guide.css')+'\n</style>')
swap('  <details><summary>Was kann diese Basisfassung schon?</summary><div class="details-content">\n    <p>RNA-Schema, Übersetzung, 2D-Peptid, drei Mutationsbeispiele und die experimentelle TC5b-Referenz lassen sich ohne Colab-Lauf untersuchen. Für einen KI-Vergleich können echte Ergebnisse aus dem neuen GPL-Notebook importiert werden.</p>\n    <p><strong>Vorbereitete KI-Vorhersagen stehen noch aus.</strong> Die NMR-Referenz wird nicht als KI-Ergebnis ausgegeben. Ein vollständig vorbereiteter Vergleich von Ausgangsform und W6G folgt nach den überprüften Fold-Läufen.</p>\n  </div></details>', 
     '  <p class="hint">Der geführte TC5b-Lernweg nutzt gespeicherte Vorhersagen. Eigene Fold-Läufe sind eine optionale Vertiefung.</p>')
swap('<span class="badge">Basis zur Autorenabnahme</span>','<span class="badge">TC5b · Vorbereitete Daten</span>')
swap('            <section class="card" aria-labelledby="inputHeading">',src('guide.html')+'\n            <section class="card" aria-labelledby="inputHeading">')
swap('  <div id="researchViewer" class="model-view">','''  <div class="tc-probe">
    <label><input id="tcMarkSix" type="checkbox"> Cα an Position 6 markieren (TC5b oder W6G)</label>
    <p><label><input id="tcColorConfidence" type="checkbox" disabled> Einzelnes vorbereitetes 3D-KI-Modell nach pLDDT färben</label></p>
    <p class="hint">Magenta markiert das Cα-Atom, nicht die Seitenkette. In Überlagerungen unterscheiden Farben die Modelle; pLDDT-Farben sind in den einzelnen KI-Ansichten verfügbar.</p>
    <p id="tcColorKey" hidden>Dunkelblau ≥90 · hellblau 70–&lt;90 · gelb 50–&lt;70 · orange &lt;50.</p>
    <button id="tcShowConfidence" class="btn-secondary">pLDDT-Diagramm des vorbereiteten Paars öffnen</button>
  </div>
  <div id="tcGeometry" class="message" aria-live="polite" hidden></div>
  <div id="researchViewer" class="model-view">''')
swap('  <div id="modelMetadata" class="model-metadata"></div>', '  <div id="modelMetadata" class="model-metadata"></div>\n'+src('confidence.html'))
swap("    const GROUP_SIZE = 60;", "    const GROUP_SIZE = 60;\n"+src('guide.js'))
bundle = {'A': read_json(FOLD/'TC5b_A.gpl.json'), 'B': read_json(FOLD/'TC5b_W6G_B.gpl.json'), 'metrics': read_json(FOLD/'comparison.json')}
swap('<script id="tc5b-pdb" type="application/json">','<script id="tc5b-fold-pair" type="application/json">'+pack(bundle)+'</script>\n<script id="tc5b-pdb" type="application/json">')
swap("    function loadTc5b() {","    function loadTc5b() {\n        study.tcExample=true;")
swap("        if(study.models.A?.sequence===state.result.sequence) return study.models.A;",
     "        const prepared=tcPreparedB(), a=modelA();\n        if(prepared) return prepared;\n        if(a?.sequence===state.result.sequence) return a;")
swap("const a=study.models.A,b=currentModelB(), oneChange=", "const a=modelA(),b=currentModelB(), oneChange=")
swap("        renderRna(result); updateModelOptions();","        renderRna(result); updateModelOptions(); tcSyncGuide();")
swap("    function modelLayer(text,color,fit) {","    function modelLayer(text,color,fit,source) {")
swap("        model.setStyle({elem:'H'},{});\n        return model;","        model.setStyle({elem:'H'},{});\n        tcStyleLayer(model,source); tcDrawMarker(source,fit);\n        return model;")
swap("return slot+': '+model.sequence.length", "return slot+' · '+(tcIsCurated(model)?'Vorbereiteter Autorenlauf':'Eigener Import')+': '+model.sequence.length")
swap("const mode=$('modelMode').value, a=study.models.A,b=currentModelB();","""const mode=$('modelMode').value, a=modelA(),b=currentModelB();
        $('tcColorConfidence').disabled=!tcIsCurated(mode==='A'?a:mode==='B'?b:null);
        $('tcColorKey').hidden=$('tcColorConfidence').disabled||!$('tcColorConfidence').checked;""")
swap("        try {\n            await load3DLibrary();","        try {\n            tcGeometry(mode,a,b);\n            await load3DLibrary();")
swap("const experimental=studyCore.parsePdb(experimentPdb);","const experimental=tcExperiment;")
swap("modelLayer(experimentPdb,0x4c6470);addLegend", "modelLayer(experimentPdb,tcLayerColors.experiment,null,tcExperiment);addLegend")
swap("modelLayer(m.model.text,mode==='A'?0x2674ab:0x289d66);addLegend('KI · '+mode,mode==='A'?'#2674ab':'#289d66');", 
     "modelLayer(m.model.text,tcLayerColors[mode],null,m); if($('tcColorKey').hidden) addLegend('KI · '+mode,mode==='A'?'#2674ab':'#c3651e');")
swap("modelLayer(experimentPdb,0x4c6470); modelLayer(a.model.text,0x2674ab,fit);", "modelLayer(experimentPdb,tcLayerColors.experiment,null,tcExperiment); modelLayer(a.model.text,tcLayerColors.A,fit,a);")
swap("modelLayer(a.model.text,0x2674ab); modelLayer(b.model.text,0x289d66,fit);", "modelLayer(a.model.text,tcLayerColors.A,null,a); modelLayer(b.model.text,tcLayerColors.B,fit,b);")
swap("addLegend('KI A','#2674ab');addLegend('KI B','#289d66');","addLegend('KI A','#2674ab');addLegend('KI B','#c3651e');")
swap("        study.models[slot]=model; updateModelOptions(); study.viewerRequested=true;","        study.models[slot]=model; updateModelOptions(); study.viewerRequested=true;\n        const assignedA=modelA();")
swap("slot==='B'&&study.models.A&&study.models.A.sequence.length===model.sequence.length&&[...model.sequence].filter((aa,i)=>aa!==study.models.A.sequence[i]).length<=1","slot==='B'&&assignedA&&assignedA.sequence.length===model.sequence.length&&[...model.sequence].filter((aa,i)=>aa!==assignedA.sequence[i]).length<=1")
swap("            'Modelldaten: '+$('modelMetadata').textContent,'',","            'Modelldaten: '+$('modelMetadata').textContent,\n            'Geometrischer Vergleich: '+$('tcGeometry').textContent,'',")
swap("                    fallback.textContent=explanation; $('researchViewer').replaceChildren(fallback);",
     "                    fallback.textContent=explanation; $('researchViewer').replaceChildren(fallback);\n                    $('tcColorConfidence').disabled=true; $('tcColorKey').hidden=true;\n                    try {tcFallback(mode,a,b,explanation);} catch (_) { /* Keep the error message. */ }")
links=read_json(ROOT/'src/v0.2a.1/links.json')
new_links=read_json(SRC/'links.json')
swap(links['hub'],new_links['hub'])
swap(links['notebook'],new_links['notebook'])
TARGET.parent.mkdir(parents=True,exist_ok=True)
TARGET.write_text(page,encoding='utf-8')
print(f'Built {TARGET.relative_to(ROOT)} ({len(page.encode())} bytes)')
