/* Inserted inside the established DOMContentLoaded controller by the builder. */
    const studyCore = globalThis.GenlabResearchCore;
    const tc5b = JSON.parse($('tc5b-data').textContent);
    const experimentPdb = JSON.parse($('tc5b-pdb').textContent);
    const study = {baseline:null, models:{A:null,B:null}, selectedCodon:0, rnaPage:0,
      viewer:null, viewerRequested:false, renderRevision:0, libraryPromise:null, lastCurrentSequence:null,
      importRevision:{A:0,B:0}};
    const GROUP_SIZE = 60;

    function spanText(className,text) {
        const node=document.createElement('span'); node.className=className; node.textContent=text; return node;
    }
    function readout(node,record) {
        node.textContent=record && record.ok ? record.sequence.length+' AS · '+record.sequence : 'Keine gültige Sequenz.';
    }
    function setWorkingRecord(record,raw) {
        $('inputType').value=record.alphabet;
        if(record.alphabet!=='PROTEIN') {
            $('translationMode').value=record.mode; $('readingFrame').value=String(record.frame);
        }
        $('dnaInput').value=raw===undefined?record.raw:raw;
        study.rnaPage=0; processInput();
    }
    function saveBaseline() {
        if(!state.result?.ok || !state.result.sequence) return;
        const previous=study.models.A;
        study.baseline={...state.result,raw:$('dnaInput').value};
        study.models.A=previous?.sequence===study.baseline.sequence?previous:null;
        study.models.B=null;
        study.importRevision.A++; study.importRevision.B++;
        updateResearch(state.result);
        if(study.viewerRequested) renderModelView();
        message('mutationStatus','Ausgangssequenz A gesichert. Änderungen der Eingabe verändern A nicht.');
    }
    function loadTc5b() {
        $('inputType').value='DNA'; $('translationMode').value='fragment'; $('readingFrame').value='1';
        $('dnaInput').value=tc5b.syntheticCodingDnaGrouped;
        study.selectedCodon=0; study.rnaPage=0; processInput(); saveBaseline();
        $('caseNotice').textContent=tc5b.nucleotideExplanation;
        message('mutationStatus','TC5b als Ausgangssequenz A gesichert: 20 Aminosäuren. Wähle eine Variante; jeder vorbereitete Eingriff beginnt bei A.');
    }
    function renderRna(result) {
        $('rnaGrid').replaceChildren(); $('rnaPager').hidden=true;
        $('rnaRemainder').textContent='';
        if(!result?.ok || !result.rna) {
            message('rnaStatus',result?.ok && result.alphabet==='PROTEIN'
                ? 'Zu dieser Proteinsequenz wurde keine RNA eingegeben. Die ursprünglichen Codons sind aus der Aminosäurefolge nicht eindeutig bestimmbar.'
                : 'Für die RNA-Zuordnung wird eine gültige DNA- oder RNA-Eingabe benötigt.');
            return;
        }
        const entries=studyCore.codonMap(result), pages=Math.max(1,Math.ceil(entries.length/GROUP_SIZE));
        study.rnaPage=Math.min(study.rnaPage,pages-1);
        const shown=entries.slice(study.rnaPage*GROUP_SIZE,(study.rnaPage+1)*GROUP_SIZE);
        for(const entry of shown) {
            const button=document.createElement('button'); button.type='button';
            button.className='codon-unit'+(entry.aa==='*'?' stop-unit':'');
            button.dataset.codonIndex=entry.index;
            button.setAttribute('aria-pressed',String(study.selectedCodon===entry.index));
            button.setAttribute('aria-label','Codon '+entry.index+': '+entry.rna+' → '+entry.three+', Basen '+entry.basePosition+' bis '+(entry.basePosition+2));
            const number=document.createElement('small'); number.textContent='Codon '+entry.index+' · Base '+entry.basePosition;
            const triplet=spanText('rna-triplet','');
            for(const [offset,base] of [...entry.rna].entries()) {
                const nucleotide=spanText('nucleotide','');
                const terminal=entry.basePosition+offset===result.rna.length;
                if(terminal) nucleotide.classList.add('rna-terminal');
                nucleotide.append(spanText('rna-base base-'+base.toLowerCase(),base),spanText('rna-ribose','R'));
                if(!terminal) nucleotide.append(spanText('rna-phosphate','P'));
                triplet.append(nucleotide);
            }
            button.append(number,triplet,spanText('rna-residue','↓ '+entry.three+(entry.aa==='*'?'':' · '+entry.index)));
            button.addEventListener('click',()=>selectCodon(entry));
            $('rnaGrid').append(button);
        }
        message('rnaStatus',entries.length
            ? 'Wähle ein Codon: Die zugehörige Position der Aminosäurefolge wird hervorgehoben. Stopps erhalten keinen Aminosäurerest.'
            : 'Im gewählten Leserahmen liegt noch kein vollständiges Codon vor.');
        $('rnaRemainder').textContent=[
            result.skipped?'Vor dem Leserahmen nicht übersetzt: '+result.skipped.replace(/T/g,'U'):'',
            result.remainder?'Unvollständiges Endcodon: '+result.remainder.replace(/T/g,'U'):'',
            result.afterStop?'Nach dem ersten Stopp: '+result.afterStop.length+' Basen; vollständig in „Normalisierte Sequenz, mRNA und Stop-/Restabschnitte“.':''
        ].filter(Boolean).join(' · ');
        if(pages>1) {
            $('rnaPager').hidden=false; $('rnaPageLabel').textContent='Codons '+(study.rnaPage*GROUP_SIZE+1)+'–'+Math.min((study.rnaPage+1)*GROUP_SIZE,entries.length)+' von '+entries.length;
            $('rnaPrev').disabled=study.rnaPage===0; $('rnaNext').disabled=study.rnaPage===pages-1;
        }
    }
    function selectCodon(entry) {
        study.selectedCodon=entry.index;
        for(const button of $('rnaGrid').querySelectorAll('[data-codon-index]')) button.setAttribute('aria-pressed',String(Number(button.dataset.codonIndex)===entry.index));
        for(const tile of document.querySelectorAll('[data-sequence-position]')) tile.classList.toggle('residue-selected',Number(tile.dataset.sequencePosition)===entry.index && entry.aa!=='*');
        message('rnaStatus','Codon '+entry.index+' · RNA '+entry.rna+' · Basen '+entry.basePosition+'–'+(entry.basePosition+2)+' → '+(entry.aa==='*'?'Stopp, kein Aminosäurerest.':entry.three+' an Peptidposition '+entry.index+'.'));
    }
    function renderSequenceOutput(result) {
        $('out3').replaceChildren();
        [...result.sequence].forEach((aa,i)=>{
            if(i) $('out3').append(document.createTextNode('–'));
            const item=spanText('sequence-aa',core.AA[aa].three); item.dataset.sequencePosition=i+1;
            $('out3').append(item);
        });
        $('syncedFasta').value=result.sequence?studyCore.makeFasta(result):'';
    }
    function renderLongSequence(result) {
        $('chemCanvas').hidden=true; $('sequenceCanvas').hidden=false;
        $('sequenceCanvas').replaceChildren();
        const heading=document.createElement('h3'); heading.textContent=result.sequence.length+' Aminosäuren · Sequenzansicht';
        const hint=document.createElement('p'); hint.className='hint'; hint.textContent='Die chemische Zeichnung endet bei 30 Aminosäuren. Hier bleibt die vollständige Kette sichtbar; die Nummern zählen ab dem N-Terminus.';
        const grid=document.createElement('div'); grid.className='residue-grid';
        [...result.sequence].forEach((aa,i)=>{
            const tile=spanText('residue-tile',''); tile.dataset.sequencePosition=i+1;
            const number=document.createElement('small'); number.textContent=i+1;
            tile.append(number,document.createTextNode(core.AA[aa].three)); grid.append(tile);
        });
        $('sequenceCanvas').append(heading,hint,grid);
    }
    function currentModelB() {
        if(!state.result?.ok || !state.result.sequence) return null;
        if(study.models.B?.sequence===state.result.sequence) return study.models.B;
        if(study.models.A?.sequence===state.result.sequence) return study.models.A;
        return null;
    }
    function updateModelOptions() {
        const a=study.models.A,b=currentModelB(), oneChange=a&&b&&a.sequence.length===b.sequence.length&&[...a.sequence].filter((aa,i)=>aa!==b.sequence[i]).length<=1;
        const available={experiment:true,A:Boolean(a),B:Boolean(b),'A-experiment':Boolean(a&&a.sequence===tc5b.sequence),'A-B':Boolean(oneChange)};
        for(const option of $('modelMode').options) option.disabled=!available[option.value];
        if(!available[$('modelMode').value]) $('modelMode').value='experiment';
    }
    function updateResearch(result) {
        const sequence=result?.ok?result.sequence:null;
        const changed=sequence!==study.lastCurrentSequence;
        if(changed) study.importRevision.B++;
        if(study.models.B && study.models.B.sequence!==sequence) study.models.B=null;
        study.lastCurrentSequence=sequence;
        let caseNotice='Du kannst mit einer eigenen DNA-, RNA- oder Proteinsequenz arbeiten. Der Eingabetyp bleibt ausdrücklich wählbar.';
        if(result?.ok && result.rna && result.frame===1 && result.mode==='fragment') {
            const dna=result.normalized.replace(/U/g,'T');
            if(dna===tc5b.syntheticCodingDna) caseNotice=tc5b.nucleotideExplanation;
            else {
                const variant=tc5b.variants.find(v=>v.syntheticCodingDna===dna);
                if(variant) caseNotice='Veränderte synthetische TC5b-Codierung. Sie ist kein nachgewiesenes natürliches Gen. Die Arbeitssequenz enthält '+result.sequence.length+' Aminosäuren.';
            }
        } else if(result?.ok && result.alphabet==='PROTEIN') {
            caseNotice='Protein-Eingabe: '+result.sequence.length+' Aminosäuren. Die ursprüngliche DNA oder RNA ist aus dieser Folge nicht eindeutig rekonstruierbar.';
        }
        $('caseNotice').textContent=caseNotice;
        $('syncedFasta').value=result?.ok&&result.sequence?studyCore.makeFasta(result):'';
        $('proteinFormatButtons').hidden=$('inputType').value!=='PROTEIN';
        $('btnAsPlain').disabled=!result?.ok; $('btnAsFasta').disabled=!result?.ok;
        $('btnSaveA').disabled=!result?.ok||!result.sequence;
        $('btnRestoreA').disabled=!study.baseline;
        $('btnCopyA').disabled=!study.baseline?.sequence;
        $('btnCopyB').disabled=!result?.ok||!result.sequence;
        readout($('baselineSequence'),study.baseline); readout($('variantSequence'),result);
        const known=Boolean(study.baseline?.rna);
        $('btnApplyMutation').disabled=!known;
        $('mutationPosition').disabled=!known; $('mutationBase').disabled=!known;
        const rna=study.baseline?.alphabet==='RNA', lastBase=rna?'U':'T';
        const fourth=$('mutationBase').options[3]; fourth.value=lastBase; fourth.textContent=lastBase;
        $('mutationPosition').max=study.baseline?.normalized.length||1;
        const tcBase=known&&study.baseline.normalized.replace(/U/g,'T')===tc5b.syntheticCodingDna&&study.baseline.frame===1&&study.baseline.mode==='fragment';
        ['btnSynonymous','btnW6G','btnEarlyStop'].forEach(id=>$(id).disabled=!tcBase);
        const comparison=study.baseline?studyCore.compareSequences(study.baseline,result):null;
        message('mutationStatus',comparison?comparison.text+(comparison.before?'\nRNA-Codon '+comparison.codonIndex+': '+comparison.before+' → '+comparison.after+' · geänderte Base '+comparison.basePosition:''):'Sichere eine gültige Ausgangssequenz A, um Änderungen zu vergleichen.',comparison?.kind==='invalid'?'warning':'');
        renderRna(result); updateModelOptions();
        if(changed && study.viewerRequested) renderModelView();
    }
    function applyBaseMutation(position,replacement) {
        try {
            const applied=studyCore.substituteBase(study.baseline,position,replacement);
            setWorkingRecord(study.baseline,applied.raw.match(/.{1,3}/g).join(' '));
            const entry=studyCore.codonMap(state.result).find(x=>position>=x.basePosition&&position<x.basePosition+3);
            if(entry) selectCodon(entry);
        } catch(error) {message('mutationStatus',error.message,'error');}
    }
    function applyPreset(id) {
        const variant=tc5b.variants.find(v=>v.id===id);
        const replacement=study.baseline?.alphabet==='RNA'?variant.to.replace(/T/g,'U'):variant.to;
        applyBaseMutation(variant.nucleotidePosition,replacement);
    }
    function load3DLibrary() {
        if(globalThis.$3Dmol) return Promise.resolve();
        if(study.libraryPromise) return study.libraryPromise;
        study.libraryPromise=new Promise((resolve,reject)=>{
            const script=document.createElement('script');
            script.src='https://cdn.jsdelivr.net/npm/3dmol@3.0.0/build/3Dmol-min.js';
            script.integrity='sha256-qIbiSUQxDOqBEZFSCe+ywSRuMnhYqJitVqyQ/MwxQFM=';
            script.crossOrigin='anonymous';
            const timer=setTimeout(()=>{script.remove();study.libraryPromise=null;reject(new Error('Die 3D-Bibliothek ist nicht erreichbar. Die Sequenzarbeit bleibt verfügbar; erneut auf die Struktur-Schaltfläche klicken.'));},15000);
            script.onload=()=>{clearTimeout(timer);globalThis.$3Dmol?resolve():reject(new Error('3D-Bibliothek konnte nicht initialisiert werden.'));};
            script.onerror=()=>{clearTimeout(timer);study.libraryPromise=null;reject(new Error('Die 3D-Bibliothek konnte nicht geladen werden. Bitte erneut versuchen.'));};
            document.head.append(script);
        });
        return study.libraryPromise;
    }
    function clearModelDisplay() {
        study.renderRevision++;
        if(study.viewer) {study.viewer.removeAllModels();study.viewer.removeAllShapes();study.viewer.removeAllLabels();study.viewer.render();}
        $('modelLegend').replaceChildren(); $('modelMetadata').textContent=''; $('btnFit3D').disabled=true;
    }
    function addLegend(label,color) {
        const text=document.createElement('span'), dot=spanText('legend-dot',''); dot.style.backgroundColor=color;
        text.append(dot,document.createTextNode(label)); $('modelLegend').append(text);
    }
    function modelLayer(text,color,fit) {
        const model=study.viewer.addModel(text,'pdb');
        if(fit) for(const atom of model.selectedAtoms({})) {
            const p=globalThis.GenlabFit.transformFitPoint(atom,fit);
            atom.x=p[0];atom.y=p[1];atom.z=p[2];
        }
        const palette=Object.assign({},$3Dmol.elementColors.Jmol,{C:color}), style=$('modelStyle').value;
        if(style==='cartoon') model.setStyle({}, {cartoon:{color:color,thickness:.35},stick:{radius:.09,colorscheme:palette}});
        else if(style==='sphere') model.setStyle({}, {stick:{radius:.14,colorscheme:palette},sphere:{scale:.24,colorscheme:palette}});
        else model.setStyle({}, {stick:{radius:.16,colorscheme:palette}});
        model.setStyle({elem:'H'},{});
        return model;
    }
    function metadataFor(model,slot) {
        const provenance=model.provenance||{}, settings=provenance.settings||{};
        return slot+': '+model.sequence.length+' AS · Rang '+model.model.rank+' · mittleres pLDDT '+model.meanPlddt.toFixed(1)+' / 100\n'+
            'Herkunft laut Datei: '+(provenance.software||'ColabFold')+' · '+(provenance.createdAt||provenance.created_at||'Datum nicht angegeben')+'\n'+
            'Software-Revision: '+(provenance.revision||provenance.colabfold_commit||'nicht angegeben')+'\n'+
            'Einstellungen: '+JSON.stringify(settings);
    }
    async function renderModelView() {
        if(!study.viewerRequested) return;
        clearModelDisplay(); const ticket=study.renderRevision;
        const mode=$('modelMode').value, a=study.models.A,b=currentModelB();
        message('modelStatus','3D-Ansicht wird vorbereitet …');
        try {
            await load3DLibrary();
            if(ticket!==study.renderRevision) return;
            if(!study.viewer) {
                $('researchViewer').replaceChildren();
                const probe=document.createElement('canvas');
                const gl=probe.getContext('webgl')||probe.getContext('experimental-webgl');
                if(!gl) throw new Error('Die 3D-Ansicht benötigt WebGL. Dieser Browser stellt es derzeit nicht bereit. Bitte einen Browser mit aktivierter Hardwarebeschleunigung verwenden. Sequenz, RNA-Schema und Mutationsvergleich bleiben verfügbar.');
                gl.getExtension('WEBGL_lose_context')?.loseContext();
                study.viewer=$3Dmol.createViewer($('researchViewer'),{backgroundColor:'#ffffff',antialias:true});
                if(!study.viewer) throw new Error('Die 3D-Ansicht konnte nicht initialisiert werden.');
            }
            const experimental=studyCore.parsePdb(experimentPdb);
            let fit=null, description='',meta='';
            if(mode==='experiment') {
                modelLayer(experimentPdb,0x4c6470);addLegend('Experiment · TC5b', '#4c6470');
                description='Experimentelle TC5b-Struktur: 1L2Y · Kette A · NMR-Modell 1 · 20 AS.';
                meta='Diese Referenz beschreibt TC5b. Sie wird auch bei veränderter Arbeitssequenz als Ausgangsreferenz bezeichnet. Für W6G wird daraus keine Mutantenstruktur erzeugt.';
            } else if(mode==='A' || mode==='B') {
                const m=mode==='A'?a:b; if(!m) throw new Error('Für diese Sequenz ist noch kein passendes KI-Modell geladen.');
                modelLayer(m.model.text,mode==='A'?0x2674ab:0x289d66);addLegend('KI · '+mode,mode==='A'?'#2674ab':'#289d66');
                description='Vorhersage für '+mode+' · tatsächliche Modellsequenz passt exakt.';meta=metadataFor(m,mode);
                if(mode==='B'&&a===b) description+=' Identische Aminosäurefolge: Das Modell von A wird wiederverwendet.';
            } else if(mode==='A-experiment') {
                if(!a || a.sequence!==tc5b.sequence) throw new Error('Die experimentelle Referenz passt nur zur vollständigen TC5b-Ausgangssequenz.');
                fit=globalThis.GenlabFit.computeRigidFit(experimental.ca,a.pdb.ca);
                modelLayer(experimentPdb,0x4c6470); modelLayer(a.model.text,0x2674ab,fit);
                addLegend('Experiment','#4c6470');addLegend('KI A','#2674ab');
                description='KI A am Experiment ausgerichtet: '+fit.count+' Cα-Paare · RMSD '+fit.rmsd.toFixed(3)+' Å.';
                meta=metadataFor(a,'A')+'\nReferenz: 1L2Y / A / Modell 1. Keine Auswahl nach kleinstem RMSD.';
            } else if(mode==='A-B') {
                if(!a||!b||a.sequence.length!==b.sequence.length||[...a.sequence].filter((aa,i)=>aa!==b.sequence[i]).length>1) throw new Error('Die Basisversion überlagert gleiche Sequenzen oder genau einen Aminosäureaustausch gleicher Länge.');
                fit=globalThis.GenlabFit.computeRigidFit(a.pdb.ca,b.pdb.ca);
                modelLayer(a.model.text,0x2674ab); modelLayer(b.model.text,0x289d66,fit);
                addLegend('KI A','#2674ab');addLegend('KI B','#289d66');
                description='KI B an KI A ausgerichtet: '+fit.count+' Cα-Paare · RMSD '+fit.rmsd.toFixed(3)+' Å. Dies ist ein Modellvergleich, kein Funktionstest.';
                if(a===b) description='Identische Aminosäurefolge: A und B verwenden dasselbe Modell. Es liegt kein unabhängiger zweiter Lauf vor.';
                meta=metadataFor(a,'A')+'\n\n'+metadataFor(b,'B');
            }
            study.viewer.resize(); study.viewer.zoomTo(); study.viewer.render();
            $('btnFit3D').disabled=false;message('modelStatus',description);$('modelMetadata').textContent=meta;
        } catch(error) {
            if(ticket===study.renderRevision) {
                const explanation=error?.message||String(error)||'Die 3D-Ansicht konnte nicht aufgebaut werden.';
                message('modelStatus',explanation,'error');
                if(!study.viewer) {
                    const fallback=document.createElement('p'); fallback.className='model-placeholder';
                    fallback.textContent=explanation; $('researchViewer').replaceChildren(fallback);
                }
            }
        }
    }
    function importFoldText(text,slot,expected) {
        if(typeof text!=='string'||text.length>10*1024*1024) throw new Error('Ergebnisdatei ist zu groß (höchstens 10 MiB).');
        const current=slot==='A'?study.baseline?.sequence:(state.result?.ok?state.result.sequence:null);
        if(current!==expected) throw new Error('Die zugehörige Sequenz wurde während des Imports verändert. Bitte erneut importieren.');
        const model=studyCore.validateFoldResult(JSON.parse(text),current);
        study.models[slot]=model; updateModelOptions(); study.viewerRequested=true;
        $('modelMode').value=slot==='A'&&model.sequence===tc5b.sequence?'A-experiment':slot==='B'&&study.models.A&&study.models.A.sequence.length===model.sequence.length&&[...model.sequence].filter((aa,i)=>aa!==study.models.A.sequence[i]).length<=1?'A-B':slot;
        message('importStatus','Ergebnis für '+slot+' übernommen: '+model.sequence.length+' AS. Sequenz und PDB-Koordinaten stimmen überein.');
        renderModelView();
    }
    async function readFoldFile() {
        const file=$('foldFile').files[0];if(!file)return;
        const slot=$('modelSlot').value,expected=slot==='A'?study.baseline?.sequence:(state.result?.ok?state.result.sequence:null);
        const ticket=++study.importRevision[slot];
        try {
            if(!expected) throw new Error('Bitte zuerst die passende Ausgangs- oder Arbeitssequenz festlegen.');
            if(file.size>10*1024*1024) throw new Error('Ergebnisdatei ist zu groß (höchstens 10 MiB).');
            const text=await file.text();
            if(ticket!==study.importRevision[slot]) return;
            importFoldText(text,slot,expected);
        } catch(error) {if(ticket===study.importRevision[slot]) message('importStatus','Import nicht übernommen: '+error.message,'error');}
        if(ticket===study.importRevision[slot]) $('foldFile').value='';
    }
    function protocolText() {
        const current=state.result?.ok?state.result:null, comparison=study.baseline&&current?studyCore.compareSequences(study.baseline,current):null;
        return ['GENLAB V0.2a.1 · Forschungsprotokoll','',
            'Ausgangssequenz A: '+(study.baseline?.sequence||'nicht gesichert'),
            'Arbeitssequenz B: '+(current?.sequence||'ungültig oder leer'),
            'Vergleich: '+(comparison?.text||'noch offen'),
            'Ansicht: '+$('modelStatus').textContent,
            'Modelldaten: '+$('modelMetadata').textContent,'',
            'MEINE VERMUTUNG',$('noteHypothesis').value,'',
            'MEINE BEOBACHTUNG',$('noteObservation').value,'',
            'MEINE BEGRÜNDUNG / OFFENE FRAGEN',$('noteConclusion').value,'',
            'Experimentelle TC5b-Referenz: https://www.rcsb.org/structure/1L2Y (Kette A, Modell 1).',
            'KI-Modelle sind Vorhersagen. Sequenzunterschiede allein belegen keine Funktionsänderung.'].join('\n');
    }
    $('btnLoadTc5b').addEventListener('click',loadTc5b);
    $('btnSaveA').addEventListener('click',saveBaseline);
    $('btnRestoreA').addEventListener('click',()=>{if(study.baseline)setWorkingRecord(study.baseline);});
    $('btnCopyA').addEventListener('click',()=>{if(study.baseline)copyText(studyCore.makeFasta(study.baseline,'A'),'FASTA von A');});
    $('btnCopyB').addEventListener('click',()=>{if(state.result?.ok&&state.result.sequence)copyText(studyCore.makeFasta(state.result,'B'),'FASTA von B');});
    $('btnSynonymous').addEventListener('click',()=>applyPreset('n1-synonymous'));
    $('btnW6G').addEventListener('click',()=>applyPreset('w6g'));
    $('btnEarlyStop').addEventListener('click',()=>applyPreset('w6-stop'));
    $('btnApplyMutation').addEventListener('click',()=>applyBaseMutation(Number($('mutationPosition').value),$('mutationBase').value));
    $('rnaPrev').addEventListener('click',()=>{study.rnaPage--;renderRna(state.result);});
    $('rnaNext').addEventListener('click',()=>{study.rnaPage++;renderRna(state.result);});
    $('btnAsPlain').addEventListener('click',()=>{if(state.result?.ok){$('dnaInput').value=state.result.sequence;processInput();}});
    $('btnAsFasta').addEventListener('click',()=>{if(state.result?.ok){$('dnaInput').value=studyCore.makeFasta(state.result);processInput();}});
    $('btnShowExperiment').addEventListener('click',()=>{study.viewerRequested=true;$('modelMode').value='experiment';renderModelView();});
    ['modelMode','modelStyle'].forEach(id=>$(id).addEventListener('change',()=>{study.viewerRequested=true;renderModelView();}));
    $('btnFit3D').addEventListener('click',()=>{if(study.viewer){study.viewer.resize();study.viewer.zoomTo();study.viewer.render();}});
    $('foldFile').addEventListener('change',readFoldFile);
    $('btnImportPaste').addEventListener('click',()=>{
        const slot=$('modelSlot').value,expected=slot==='A'?study.baseline?.sequence:state.result?.sequence;
        study.importRevision[slot]++;
        try{importFoldText($('foldPaste').value,slot,expected);}catch(error){message('importStatus','Import nicht übernommen: '+error.message,'error');}
    });
    $('btnCopyProtocol').addEventListener('click',async()=>{
        const text=protocolText();
        try{await navigator.clipboard.writeText(text);message('protocolStatus','Forschungsprotokoll kopiert.');}
        catch(error){$('protocolFallback').value=text;$('protocolFallback').hidden=false;$('protocolFallback').focus();$('protocolFallback').select();message('protocolStatus','Automatisches Kopieren ist gesperrt. Den markierten Text mit Strg+C beziehungsweise ⌘C kopieren.');}
    });
    $('btnDownloadProtocol').addEventListener('click',()=>{download(new Blob([protocolText()],{type:'text/plain;charset=utf-8'}),'GENLAB_Forschungsprotokoll.txt');message('protocolStatus','Textdownload gestartet. Alternativ „Protokoll kopieren“ verwenden.');});
    if(typeof ResizeObserver!=='undefined') new ResizeObserver(()=>{if(study.viewer){study.viewer.resize();study.viewer.render();}}).observe($('researchViewer'));
