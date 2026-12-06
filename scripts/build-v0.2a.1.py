#!/usr/bin/env python3
"""Build the portable review page from the preserved V0.1a.1 plus research parts."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'src/v0.2a.1'
TARGET = ROOT / 'versions/v0.2a.1/index.html'
page = (ROOT / 'versions/v0.1a.1/index.html').read_text()

def replace(old, new, count=1):
    global page
    if page.count(old) != count:
        raise RuntimeError(f'Expected {count} occurrence(s): {old[:90]!r}; found {page.count(old)}')
    page = page.replace(old, new)

replace('GENLAB V0.1a.1 – vom genetischen Code zum Peptid', 'GENLAB V0.2a.1 – Sequenz, RNA und TC5b')
replace('V0.1a.1 · freigegeben', 'V0.2a.1 · Basis zur Autorenabnahme')
replace('</style>', (SOURCE/'research.css').read_text()+'\n</style>')
replace('    </header>', '''        <nav class="research-nav" aria-label="Forschungsbereiche">
            <a href="#inputHeading">1 Sequenz</a><a href="#rnaSection">2 RNA</a><a href="#outputHeading">3 Peptid</a><a href="#mutationSection">4 Mutation</a><a href="#modelSection">5 Struktur</a>
        </nav>
    </header>''')
replace('        <main id="main">', '        <main id="main">\n'+(SOURCE/'intro.html').read_text())
replace('<option value="RNA">mRNA · 5′ → 3′</option>', '<option value="RNA">mRNA · 5′ → 3′</option>\n<option value="PROTEIN">Protein · Einbuchstabencode oder FASTA</option>')
replace('                <p class="hint" id="inputHelp">', '''                <div id="proteinFormatButtons" class="btn-group" hidden>
                    <button id="btnAsPlain" class="btn-secondary" disabled>Als Einbuchstabencode anzeigen</button>
                    <button id="btnAsFasta" class="btn-secondary" disabled>Als FASTA anzeigen</button>
                </div>
                <p class="hint" id="inputHelp">''')
replace('            <section class="card" aria-labelledby="outputHeading">', (SOURCE/'rna.html').read_text()+'\n            <section class="card" aria-labelledby="outputHeading">')
replace('2. Struktur &amp; Daten', '3. Peptid · Struktur &amp; Sequenz')
replace('<canvas id="chemCanvas" role="img" aria-label="2D-Struktur des übersetzten Peptids"></canvas>', '<canvas id="chemCanvas" role="img" aria-label="2D-Struktur des übersetzten Peptids"></canvas>\n<div id="sequenceCanvas" class="sequence-canvas" hidden></div>')
replace('                <div id="exportStatus" class="message"', '''                <details><summary>FASTA der aktuellen Proteinsequenz</summary>
                  <p class="hint">Dieses FASTA wird automatisch aus der gültigen Arbeitssequenz ergänzt. Es enthält keine erfundene DNA- oder RNA-Herkunft.</p>
                  <textarea id="syncedFasta" class="synced-fasta" readonly aria-label="Automatisch ergänztes Protein-FASTA"></textarea>
                </details>
                <div id="exportStatus" class="message"''')
replace('            <section class="card model-note" aria-labelledby="modelHeading">', (SOURCE/'study.html').read_text()+'\n            <section class="card model-note" aria-labelledby="modelHeading">')
replace('Längere übersetzte Sequenzen bleiben vollständig als Text und FASTA verfügbar. Es erfolgt keine stille Kürzung. Eingaben sind auf 30.000 Basen begrenzt.', 'Ab 31 Aminosäuren zeigt das Strukturfenster die vollständige Folge im Dreibuchstabencode. FASTA bleibt vollständig. Es erfolgt keine stille Kürzung. Eingaben sind auf 30.000 Basen beziehungsweise 10.000 Aminosäuren begrenzt; das vereinfachte Fold-Notebook besitzt eine eigene Arbeitsgrenze von 500 Aminosäuren.')

data = json.loads((ROOT/'data/tc5b/case.json').read_text())
pdb = (ROOT/'data/tc5b/1L2Y_model1_chainA.pdb').read_text()
def safe_json(value):
    return json.dumps(value,ensure_ascii=False).replace('<','\\u003c')

fit = (SOURCE/'fit.js').read_text()
injected = ('<script id="tc5b-data" type="application/json">'+safe_json(data)+'</script>\n'
    +'<script id="tc5b-pdb" type="application/json">'+safe_json(pdb)+'</script>\n'
    +'<script id="genlab-research-core">\n'+(SOURCE/'research-core.js').read_text()+'\n</script>\n'
    +'<script id="genlab-fit">\n'+fit+'\n</script>\n')
replace("<script>\ndocument.addEventListener('DOMContentLoaded', () => {", injected+"<script>\ndocument.addEventListener('DOMContentLoaded', () => {")
replace("        state.result = null;", "        state.result = null;\n        $('chemCanvas').hidden=false; $('sequenceCanvas').hidden=true; $('syncedFasta').value='';")
replace("        const rna = $('inputType').value === 'RNA';", """        const rna = $('inputType').value === 'RNA';
        const protein = $('inputType').value === 'PROTEIN';
        $('translationMode').disabled=protein; $('readingFrame').disabled=protein;
        for(const button of $('aa-list').querySelectorAll('button')) button.disabled=protein;""")
replace("        $('inputLabel').textContent = rna ?", """        if(protein) {
            $('inputLabel').textContent='Proteinsequenz · Einbuchstabencode oder ein FASTA-Eintrag';
            $('dnaInput').placeholder='NLYIQWLKDGGPSSGRPPPS oder >Name und Sequenz';
            $('inputHelp').textContent='Beide Formate werden erkannt. Leerraum und Groß-/Kleinschreibung werden normalisiert; Fehlerzeichen werden nicht entfernt.';
            $('modeHelp').textContent='Die 20 Standardaminosäuren sind erlaubt. Eine Proteinsequenz enthält keine eindeutig rekonstruierbaren ursprünglichen Codons.';
            $('codonAlphabet').textContent='Codon-Eingabe im DNA-/RNA-Modus verfügbar'; return;
        }
        $('codonAlphabet').textContent=rna?'Standardcode · mRNA 5′ → 3′':'Standardcode · DNA 5′ → 3′';
        $('inputLabel').textContent = rna ?""")
replace("        const result = core.translate($('dnaInput').value, {", "        const result = $('inputType').value==='PROTEIN' ? studyCore.parseProtein($('dnaInput').value) : core.translate($('dnaInput').value, {")
replace("        state.result = result;", "        state.result = result;\n        study.selectedCodon=0;\n        updateResearch(result);")
replace("        const baseText = result.mode === 'cds' ? 'CDS-Prüfung bestanden (vereinfachte Startregel).' : 'Fragmentübersetzung.';", "        const baseText = result.alphabet==='PROTEIN' ? 'Proteinsequenz geprüft · '+(result.header?'FASTA':'Einbuchstabencode')+'.' : result.mode === 'cds' ? 'CDS-Prüfung bestanden (vereinfachte Startregel).' : 'Fragmentübersetzung.';")
replace("        message('statusMsg', baseText + stopText +", "        message('statusMsg', baseText + (result.alphabet==='PROTEIN'?'':stopText) +")
replace("        $('out3').textContent = result.sequence3;", "        renderSequenceOutput(result);")
replace("            message('drawingStatus', `Die vollständige Sequenz enthält ${count} Aminosäuren. Die 2D-Ansicht und SMILES sind auf ${core.MAX_STRUCTURE_RESIDUES} Aminosäuren begrenzt. Text und FASTA enthalten alle ${count} Aminosäuren. Für eine Strukturformel bitte ein kurzes Fragment eingeben.`, 'warning');\n            resetCanvas('Lange Sequenz: vollständiger Text- und FASTA-Export verfügbar.');", "            message('drawingStatus', 'Sequenzansicht ab 31 Aminosäuren. Alle '+count+' Reste bleiben erhalten. Die chemische Zeichnung und SMILES sind bis 30 AS verfügbar.');\n            renderLongSequence(result);")
replace("            ? core.makeFasta(state.result.sequence, state.result) : '';", "            ? studyCore.makeFasta(state.result) : '';")
replace("    function insertCodon(dnaCodon) {", "    function insertCodon(dnaCodon) {\n        if($('inputType').value==='PROTEIN') return;")
replace("    $('dnaInput').addEventListener('input', processInput);", (SOURCE/'research-ui.js').read_text()+"\n    $('dnaInput').addEventListener('input', processInput);")
replace("    processInput();\n    loadDrawingLibrary();", "    processInput();\n    if(new URLSearchParams(location.search).get('example')==='tc5b') loadTc5b();\n    loadDrawingLibrary();")
page = page.replace('GENLAB_v0.1a_Peptid.fasta','GENLAB_v0.2a.1_Peptid.fasta')
links_path=SOURCE/'links.json'
if links_path.exists():
    links=json.loads(links_path.read_text())
    page=page.replace('__GPL_HUB_URL__',links['hub']).replace('__COLAB_NOTEBOOK_URL__',links['notebook'])
TARGET.parent.mkdir(parents=True,exist_ok=True)
TARGET.write_text(page)
print(f'Built {TARGET.relative_to(ROOT)} ({len(page.encode())} bytes)')
