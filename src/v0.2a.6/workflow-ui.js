    // Keep an ordinary blank start; transfer only an explicit click from the lab.
    const transferKey='genlab-free-input-v1';
    const fromLab=$('wfFromLab');
    if(fromLab) fromLab.addEventListener('click',()=>{
        try {
            sessionStorage.setItem(transferKey,JSON.stringify({raw:$('dnaInput').value,alphabet:$('inputType').value,
                mode:$('translationMode').value,frame:Number($('readingFrame').value)}));
            fromLab.href='?mode=workflow&from=lab';
        } catch { fromLab.href='?mode=workflow'; }
    });
    function startFreeWorkflow() {
        const api = globalThis.FreeWorkflow;
        const viewer = globalThis.FreeViewer.init(load3DLibrary);
        const defaultInput = {raw:'', alphabet:'DNA', mode:'fragment', frame:1};
        const blank = () => ({a:null, b:null, folds:{}, refs:{}});
        let work = blank(), currentStep = 1, pendingRef = null, refTicket = 0, resumeTicket = 0;
        const foldTicket = {A:0, B:0};
        const app = $('wf');
        app.hidden = false;
        document.body.classList.add('wf-open');
        $('wfEntry').append($('inputHeading').closest('section'));
        $('wfPreview').append($('rnaSection'), $('outputHeading').closest('section'));
        $('wfVisual').addEventListener('toggle', () => { if ($('wfVisual').open) scheduleDrawing('fit'); });
        const notice = (text, error=false) => {
            $('wfNotice').textContent = text;
            $('wfNotice').classList.toggle('error',error);
        };
        function readInput() {
            return {raw:$('dnaInput').value,alphabet:$('inputType').value,mode:$('translationMode').value,frame:Number($('readingFrame').value)};
        }
        function writeInput(input) {
            $('inputType').value=input.alphabet; $('translationMode').value=input.mode;
            $('readingFrame').value=String(input.frame); $('dnaInput').value=input.raw; processInput();
        }
        const form = slot => slot === 'A' ? work.a : work.b;
        const sameSequence = () => Boolean(work.b?.sequence && work.a?.sequence===work.b.sequence);
        function checkedFold(slot) {
            return work.folds[slot]?.checked || (sameSequence() ? work.folds[slot==='A'?'B':'A']?.checked : null);
        }
        function progress() {
            const description = ['A', 'B'].filter(slot=>form(slot)).map(slot=>{
                const seq = form(slot).sequence;
                return slot+' · '+seq.length+' AS'+(checkedFold(slot)?' · KI-Modell geladen':'')+(work.refs[slot]?' · Experiment geladen':'');
            });
            $('wfProgress').textContent = description.join('   |   ') || 'Noch keine Ausgangssequenz festgelegt.';
        }
        function activeFold() { return currentStep===4 ? 'B' : 'A'; }
        function foldForm() {
            const slot=activeFold(), seq=form(slot)?.sequence || '';
            (slot==='B' ? $('wfDockB') : $('wfDockA')).append($('wfFold'));
            $('wfFold').hidden = !seq;
            $('wfFoldName').textContent = 'Form '+slot+' in ColabFold berechnen';
            $('wfFasta').value = seq ? '>GPL_Form_'+slot+'\n'+seq.match(/.{1,70}/g).join('\n') : '';
        }
        function syncEdit() {
            const protein = $('wfLevel').value==='protein', op=$('wfOp').value;
            const source = protein ? work.a?.sequence : work.a?.normalized;
            const size = source?.length;
            if($('wfEditSource')) $('wfEditSource').textContent=source ? 'Ausgangsform A · '+(protein?'Protein':work.a.alphabet)+' · '+source : '';
            $('wfPos').max=String((size||0)+(op==='insert'?1:0));
            $('wfLetter').disabled=op==='delete';
            $('wfLetter').placeholder=protein?'z. B. G':(work.a?.alphabet==='RNA'?'A, C, G, U':'A, C, G, T');
        }
        function refreshVariant() {
            const b=work.b;
            $('wfBInfo').textContent = b ? ['Form B · '+b.sequence.length+' AS', b.sequence || 'Keine übersetzte Aminosäure.', b.stop ? 'Stoppcodon '+b.stop.codon+' an Codonposition '+(b.stop.index+1) : '', b.remainder ? 'Restbasen '+b.remainder : '', b.warning || '', sameSequence() ? 'Die Aminosäurefolge ist identisch. Ein vorhandenes KI-Modell kann für beide Formen angezeigt werden.' : ''].filter(Boolean).join(' · ') : 'Wähle die Änderung an Form A und übernimm sie als Form B.';
            const base = $('wfLevel').querySelector('[value="base"]');
            base.disabled=!work.a || work.a.alphabet==='PROTEIN';
            if(base.disabled && $('wfLevel').value==='base') $('wfLevel').value='protein';
            syncEdit();
        }
        function layers() {
            const items={};
            for(const slot of ['A','B']) {
                const f=checkedFold(slot), r=work.refs[slot];
                if(f) items['ki'+slot]={slot,meanPlddt:f.meanPlddt,label:'KI '+slot,color:slot==='A'?'#14678b':'#b45309',model:f.model,pdb:f.pdb};
                if(r) items['ex'+slot]={slot,method:r.method,label:'Experiment '+slot+' · Kette '+(r.chain.id.trim()||'ohne Kennung'),color:slot==='A'?'#367244':'#865392',model:r.chain.model,pdb:r.chain.pdb,positions:r.chain.positions};
            }
            return items;
        }
        function showModels() {
            const items=layers(), keys=$('wfWhich').value.split('+').filter(k=>items[k]);
            const selected=keys.map(k=>items[k]);
            $('wfMapHint').textContent = selected.length===2 ?
              'Die Ausrichtung nutzt räumlich zugeordnete Cα-Atome. Ein Unterschied zwischen zwei Modellen allein belegt keine Änderung der Funktion.' :
              selected.length===1 ? 'Drehe das Modell oder wechsle die Darstellung.' : 'Sobald du ein KI-Modell oder eine experimentelle Struktur lädst, erscheint sie hier.';
            for(const item of selected) {
                if(Number.isFinite(item.meanPlddt)) $('wfMapHint').textContent+=' '+item.label+' · mittlerer pLDDT '+item.meanPlddt.toLocaleString('de-AT',{maximumFractionDigits:1})+'/100 (lokales Modellvertrauen).';
                if(item.method) $('wfMapHint').textContent+=' '+item.label+' · '+item.method+'.';
            }
            try {viewer.show(selected, selected.length===2 ? api.mapping(selected[0],selected[1],work.a,work.b) : null);}
            catch(e){viewer.show([]);notice(e.message,true);}
        }
        function refreshModels(preferred) {
            const select=$('wfWhich'), old=select.value, items=layers(), keys=Object.keys(items);
            select.replaceChildren();
            for(const id of keys) select.add(new Option(items[id].label,id));
            for(let i=0;i<keys.length;i++) for(let j=i+1;j<keys.length;j++)
                select.add(new Option(items[keys[i]].label+' ↔ '+items[keys[j]].label,keys[i]+'+'+keys[j]));
            if(!keys.length) select.add(new Option('Noch kein Modell geladen',''));
            select.disabled=!keys.length;
            for(const choice of [preferred,old]) if(choice && [...select.options].some(o=>o.value===choice)) { select.value=choice;break; }
            showModels();
        }
        function refreshRef() {
            $('wfRefSlot').querySelector('[value="B"]').disabled=!work.b?.sequence;
            if($('wfRefSlot').value==='B' && !work.b?.sequence) $('wfRefSlot').value='A';
            $('wfRefChoice').hidden=!pendingRef?.parsed.chains.length;
        }
        function go(n, preferred, focus=true) {
            if(n!==1 && !work.a) n=1;
            currentStep=n; document.body.dataset.wfStep=String(n);
            for(let i=1;i<=4;i++) $('wfStep'+i).hidden=i!==n;
            app.querySelectorAll('[data-wf-step]').forEach(button=>{
                const index=Number(button.dataset.wfStep);
                button.disabled=index!==1 && !work.a;
                if(index===n) button.setAttribute('aria-current','step'); else button.removeAttribute('aria-current');
            });
            refreshVariant(); foldForm(); refreshRef(); progress();
            if(n===3) refreshModels(preferred);
            if(focus) {
                const heading=$('wfStep'+n).querySelector('h2,h3');
                if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
                app.scrollIntoView({block:'start'});
            }
        }
        const on = (id,kind,fn) => $(id).addEventListener(kind,fn);
        function act(fn) {return async () => {try {await fn();} catch(e){notice(e.message || 'Die Aktion ist fehlgeschlagen.',true);}};}
        async function readFile(file,limit) {
            if(!file) return null;
            if(file.size>limit) throw new Error('Diese Datei ist zu groß (höchstens '+Math.round(limit/1048576)+' MiB).');
            return file.text();
        }
        function onFile(id,limit,handler,context=()=>null) {
            on(id,'change',act(async()=>{
                const file=$(id).files[0]; $(id).value='';
                if(!file) return;
                const current=context(), raw=await readFile(file,limit);
                await handler(raw,current);
            }));
        }
        app.querySelectorAll('[data-wf-step],[data-wf-go]').forEach(button=>button.addEventListener('click',()=>{notice('');go(Number(button.dataset.wfStep||button.dataset.wfGo));}));
        onFile('wfSeqFile',1048576,(raw,owner)=>{
            if(owner!==work || currentStep!==1) return;
            const input={...defaultInput,alphabet:'PROTEIN',raw};
            api.baseline(input);writeInput(input);notice('Proteinsequenz eingelesen. Prüfe die Eingabe und übernimm sie als A.');
        },()=>work);
        on('wfSetA','click',act(()=>{
            const a=api.baseline(readInput());
            const unchanged=work.a && ['alphabet','mode','frame','normalized'].every(k=>a[k]===work.a[k]);
            if(!unchanged) {
                if((work.b || work.refs.A || work.folds.A) && !window.confirm('Ausgangsform A ersetzen? Die bisherige Variante und die zugeordneten Strukturen werden aus diesem Durchlauf entfernt.')) return;
                work=blank();refTicket++;pendingRef=null;$('wfRefInfo').textContent='';
            }
            work.a=a;notice('Form A übernommen · '+a.sequence.length+' Aminosäuren.'); go(2);
        }));
        on('wfSetB','click',act(()=>{
            const spec={level:$('wfLevel').value,op:$('wfOp').value,pos:Number($('wfPos').value),value:$('wfLetter').value.trim().toUpperCase()};
            const b=api.edit(work.a,spec);
            if(work.b && JSON.stringify(work.b.spec)!==JSON.stringify(b.spec) && (work.folds.B || work.refs.B)) {
                if(!window.confirm('Form B ersetzen und ihre bisherigen Strukturen entfernen?')) return;
            }
            if(work.b?.sequence!==b.sequence) {delete work.folds.B;delete work.refs.B;}
            work.b=b;refreshVariant();foldForm();progress();refreshRef();
            notice(b.warning || (b.sequence?'Form B übernommen.':'Form B ergibt kein faltbares Peptid.'));
        }));
        for(const id of ['wfLevel','wfOp']) on(id,'change',syncEdit);
        on('wfWhich','change',showModels);on('wfGoB','click',()=>{notice('');go(4);});
        on('wfCopy','click',act(async()=>{
            try {await navigator.clipboard.writeText($('wfFasta').value); notice('FASTA in die Zwischenablage kopiert.');}
            catch { $('wfFasta').focus();$('wfFasta').select();notice('FASTA ist markiert. Kopiere mit Strg+C oder ⌘C.'); }
        }));
        on('wfDownload','click',()=>download(new Blob([$('wfFasta').value+'\n'],{type:'text/plain;charset=utf-8'}),'GPL_Form_'+activeFold()+'.fasta'));
        on('wfPrefilled','click',act(()=>{
            const slot=activeFold(), sequence=form(slot)?.sequence;
            if(!sequence) throw new Error('Zuerst eine übersetzbare Sequenz für diese Form festlegen.');
            const template=JSON.parse($('wfNotebook').textContent);
            const notebook=globalThis.FreeNotebook.withSequence(template,{sequence,label:'GPL Form '+slot});
            download(new Blob([JSON.stringify(notebook)],{type:'application/x-ipynb+json'}),'GPL_Form_'+slot+'_ColabFold.ipynb');
            notice('Das Notebook enthält Form '+slot+'. Öffne es in Colab über Datei → Notebook hochladen und starte Zelle 1.');
        }));
        onFile('wfResult',10*1048576,(raw,ctx)=>{
            if(ctx.target!==form(ctx.slot) || ctx.owner!==work || ctx.ticket!==foldTicket[ctx.slot]) return;
            const checked=api.fold(raw,ctx.target.sequence);
            work.folds[ctx.slot]={raw,checked};
            notice('KI-Modell '+ctx.slot+' mit '+checked.pdb.ca.length+' geprüften Cα-Positionen geladen.');
            const view=ctx.slot==='B' && checkedFold('A')?'kiA+kiB':'ki'+ctx.slot;
            go(3,view);
        },()=>{const slot=activeFold();return {owner:work,slot,target:form(slot),ticket:++foldTicket[slot]};});
        function offerReference(raw,ticket) {
            if(ticket!==refTicket) return;
            const parsed=globalThis.FreeReference.parse(raw);
            pendingRef={raw,parsed};
            const select=$('wfChain');select.replaceChildren();
            for(const chain of parsed.chains) select.add(new Option('Kette '+(chain.id||'ohne Kennung')+' · '+chain.sequence.length+' AS',chain.id));
            const best=parsed.chains.find(c=>c.sequence===form($('wfRefSlot').value)?.sequence);
            if(best) select.value=best.id;
            $('wfRefInfo').textContent=[parsed.pdbId,parsed.method,'Modell '+parsed.modelNumber+' von '+parsed.modelCount,...parsed.warnings].filter(Boolean).join(' · ');
            refreshRef();notice('Experiment gelesen. Wähle die passende Kette und ordne sie einer Form zu.');
        }
        let controller;
        function beginReference() {
            if(controller) controller.abort();
            pendingRef=null;refreshRef();$('wfRefInfo').textContent='';return ++refTicket;
        }
        onFile('wfPdb',6*1048576,offerReference,beginReference);
        on('wfFetch','click',act(async()=>{
            const ticket=beginReference();
            controller=new AbortController();
            const request=controller;
            notice('Experimentelle Struktur wird von der PDB geladen …');
            const timeout=setTimeout(()=>request.abort(),25000);
            try {offerReference(await globalThis.FreeReference.fetchPdb($('wfCode').value,request.signal),ticket);}
            catch(e){if(ticket===refTicket) throw new Error(e.name==='AbortError'?'Der PDB-Abruf hat zu lange gedauert. Versuche es erneut oder lade eine PDB-Datei.':e.message+' Alternativ kannst du die PDB-Datei hochladen.');}
            finally{clearTimeout(timeout);}
        }));
        on('wfUseRef','click',act(()=>{
            if(!pendingRef) throw new Error('Zuerst eine experimentelle PDB-Struktur laden.');
            const slot=$('wfRefSlot').value, chain=api.reference(pendingRef.parsed,$('wfChain').value,form(slot)?.sequence);
            work.refs[slot]={raw:pendingRef.raw,chain,method:pendingRef.parsed.method};
            const other='ki'+slot, ref='ex'+slot;
            notice('Experiment '+slot+' zugeordnet · '+pendingRef.parsed.method+' · '+chain.pdb.ca.length+' beobachtete Cα-Atome.');
            progress();refreshModels(checkedFold(slot)?other+'+'+ref:ref);
        }));

        function extractInput(record) {
            return record && {raw:record.raw,alphabet:record.alphabet,mode:record.mode,frame:record.frame};
        }
        on('wfSave','click',act(()=>{
            const data={schema:'gpl-free-work',version:1,draft:readInput(),input:extractInput(work.a),edit:work.b?.spec||null,step:currentStep,view:$('wfWhich').value,folds:{},refs:{}};
            for(const slot of ['A','B']) {
                if(work.folds[slot]) data.folds[slot]=work.folds[slot].raw;
                if(work.refs[slot]) data.refs[slot]={raw:work.refs[slot].raw,id:work.refs[slot].chain.id};
            }
            download(new Blob([JSON.stringify(data)],{type:'application/json'}),'GENLAB_Durchlauf.gpl-work.json');
            notice('Arbeitsstand gespeichert. Diese Datei kannst du beim nächsten Mal über „Arbeitsstand öffnen“ laden.');
        }));
        function validInput(input) {
            return input && typeof input.raw==='string' && input.raw.length<=100000 &&
                ['PROTEIN','DNA','RNA'].includes(input.alphabet) &&
                ['cds','fragment','protein'].includes(input.mode) && [1,2,3].includes(input.frame);
        }
        onFile('wfResume',64*1048576,(raw,ticket)=>{
            if(ticket!==resumeTicket) return;
            const data=JSON.parse(raw);
            if(data?.schema!=='gpl-free-work' || data.version!==1 || !validInput(data.draft))
                throw new Error('Bitte einen in diesem Durchlauf gespeicherten Arbeitsstand auswählen (.gpl-work.json).');
            const next=blank();
            if(data.input) {
                if(!validInput(data.input)) throw new Error('Die gespeicherte Ausgangseingabe ist ungültig.');
                next.a=api.baseline(data.input);
            }
            if(data.edit) next.b=api.edit(next.a,data.edit);
            for(const slot of ['A','B']) {
                const expected=slot==='A'?next.a?.sequence:next.b?.sequence;
                if(data.folds?.[slot]!=null) next.folds[slot]={raw:data.folds[slot],checked:api.fold(data.folds[slot],expected)};
                if(data.refs?.[slot]!=null) {
                    const {raw,id}=data.refs[slot], parsed=globalThis.FreeReference.parse(raw);
                    next.refs[slot]={raw,method:parsed.method,chain:api.reference(parsed,id,expected)};
                }
            }
            if((work.a || readInput().raw) && !window.confirm('Den aktuellen Durchlauf durch diesen geprüften Arbeitsstand ersetzen?')) return;
            work=next; beginReference();
            writeInput(data.draft);
            if(next.b) {
                const spec=next.b.spec;
                $('wfLevel').value=spec.level;$('wfOp').value=spec.op;$('wfPos').value=String(spec.pos);$('wfLetter').value=spec.value||'';
            }
            const n=[1,2,3,4].includes(data.step)?data.step:1;
            go(n,data.view);notice('Arbeitsstand wiederhergestellt. Geladene Strukturen stehen wieder für den Vergleich bereit.');
        },()=>++resumeTicket);
        let initial=defaultInput;
        if(new URLSearchParams(location.search).get('from')==='lab') {
            try {
                const transferred=JSON.parse(sessionStorage.getItem(transferKey));
                sessionStorage.removeItem(transferKey);
                if(validInput(transferred)) initial=transferred;
            } catch { /* The free form also works without browser storage. */ }
        }
        writeInput(initial);
        go(1,null,false);
    }
