    // The curated datasets use the same validation as the manual import.
    const tcBundle = JSON.parse($('tc5b-fold-pair').textContent);
    const tcVariant = tc5b.variants.find(v=>v.id==='w6g');
    const tcModels = {
        A: studyCore.validateFoldResult(tcBundle.A,tc5b.sequence),
        B: studyCore.validateFoldResult(tcBundle.B,tcVariant.sequence)
    };
    const tcMetrics = tcBundle.metrics;
    const tcExperiment = studyCore.parsePdb(experimentPdb);
    const tcNumber = (n,d=2)=>n.toLocaleString('de-AT',{minimumFractionDigits:d,maximumFractionDigits:d});
    const tcLayerColors = {A:0x2674ab,B:0xc3651e,experiment:0x4c6470};
    const tcIsCurated = m=>m===tcModels.A||m===tcModels.B;
    const tcPreparedA = ()=>study.tcExample && study.baseline?.sequence===tcModels.A.sequence ? tcModels.A:null;
    const tcPreparedB = ()=>tcPreparedA() && state.result?.ok && state.result.sequence===tcModels.B.sequence ? tcModels.B:null;
    const modelA = ()=>study.models.A || tcPreparedA();

    function tcSyncGuide() {
        const a=Boolean(tcPreparedA()), b=Boolean(tcPreparedB());
        const baseline=study.baseline;
        const canMutate=a && baseline?.rna && baseline.frame===1 && baseline.mode==='fragment'
            && baseline.normalized.replace(/U/g,'T')===tc5b.syntheticCodingDna;
        $('tcShowA').disabled=!a;
        $('tcSetB').disabled=!canMutate;
        $('tcShowAB').disabled=!b;
        $('tcGuideStatus').textContent=b?'Die passende W6G-Sequenz ist eingesetzt. Jetzt kannst du beide vorbereiteten Modelle vergleichen.'
            :canMutate?'A ist bereit. Setze für den A/B-Vergleich zuerst W6G als Arbeitssequenz B ein.'
            :'Lade in Station 1 das TC5b-Beispiel, um die vorbereiteten Daten zuzuordnen.';
    }
    function tcOpen(target) {
        const anchor=$(target);
        anchor.scrollIntoView({block:'start'});
    }
    function tcView(mode) {
        if(!tcPreparedA() || (mode==='A-B'&&!tcPreparedB())) return;
        // An explicit guided comparison uses the curated pair, not previous user imports.
        study.importRevision.A++; study.importRevision.B++;
        study.models.A=null; study.models.B=null;
        if(mode==='A-B') $('tcConfidence').hidden=false;
        $('tcMarkSix').checked=true;
        updateModelOptions();
        $('modelMode').value=mode;
        study.viewerRequested=true;
        renderModelView();
        tcOpen('modelSection');
    }

    function tcSvg(svg,tag,attributes,value) {
        const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
        for(const [name,v] of Object.entries(attributes)) el.setAttribute(name,String(v));
        if(value!==undefined) el.textContent=value;
        svg.append(el);
        return el;
    }
    function tcPlot() {
        const svg=$('tcChart'), tbody=$('tcValues'), control=$('tcPosition');
        const x=i=>54+i*29, y=q=>188-1.6*q;
        tcSvg(svg,'rect',{x:x(5)-10,y:28,width:20,height:160,fill:'#fff0d6'});
        tcSvg(svg,'text',{x:14,y:16,fill:'#294651','font-size':14},'pLDDT');
        for(const v of [0,25,50,70,90,100]) {
            tcSvg(svg,'line',{x1:46,x2:619,y1:y(v),y2:y(v),stroke:'#d9e3e7'});
            tcSvg(svg,'text',{x:40,y:y(v)+4,'text-anchor':'end',fill:'#294651','font-size':13},v);
        }
        for(const [i,aa] of [...tcModels.A.sequence].entries()) {
            const row=document.createElement('tr');
            if(i===5) row.dataset.mutation='';
            const b=tcModels.B.sequence[i];
            const o=document.createElement('option');
            o.value=i+1;o.textContent=(i+1)+' · '+aa+(aa===b?'':' → '+b);control.append(o);
            [i+1,aa,tcNumber(tcModels.A.confidence.plddt[i]),b,tcNumber(tcModels.B.confidence.plddt[i])].forEach((value,k)=>{
                const cell=document.createElement(k===0?'th':'td');if(!k)cell.scope='row';cell.textContent=value;row.append(cell);
            });
            tbody.append(row);
            tcSvg(svg,'text',{x:x(i),y:209,'text-anchor':'middle',fill:'#294651','font-size':14},i+1);
        }
        tcSvg(svg,'text',{x:335,y:230,'text-anchor':'middle',fill:'#294651','font-size':14},'Position in der Aminosäurefolge');
        for(const slot of ['A','B']) {
            const q=tcModels[slot].confidence.plddt;
            const attrs={points:q.map((v,i)=>x(i)+','+y(v)).join(' '),fill:'none',stroke:slot==='A'?'#185e92':'#9e4b10','stroke-width':3};
            if(slot==='B') attrs['stroke-dasharray']='7 4';
            tcSvg(svg,'polyline',attrs);
        }
        const cursor=tcSvg(svg,'line',{y1:28,y2:188,stroke:'#364952','stroke-dasharray':'3 3'});
        const dots=['#185e92','#9e4b10'].map(fill=>tcSvg(svg,'circle',{r:5,fill,stroke:'white','stroke-width':2}));
        function readPosition() {
            const i=Number(control.value)-1;
            const a=tcModels.A,b=tcModels.B,qa=a.confidence.plddt[i],qb=b.confidence.plddt[i];
            cursor.setAttribute('x1',x(i));cursor.setAttribute('x2',x(i));
            dots.forEach((dot,j)=>{dot.setAttribute('cx',x(i));dot.setAttribute('cy',y(j?qb:qa));});
            $('tcPositionReadout').textContent='Position '+(i+1)+' · A '+a.sequence[i]+': '+tcNumber(qa)+' · B '+b.sequence[i]+': '+tcNumber(qb);
        }
        control.value='6';control.addEventListener('change',readPosition);readPosition();
        $('tcConfidenceMeans').textContent='Mittlerer pLDDT · A: '+tcNumber(tcMetrics.uploads.A.meanPlddt)+' · B: '+tcNumber(tcMetrics.uploads.B.meanPlddt);
    }
    function tcGeometry(mode,a,b) {
        const panel=$('tcGeometry');
        panel.hidden=true;panel.textContent='';
        if(mode==='A-experiment' && a) {
            const r=globalThis.GenlabFit.computeRigidFit(tcExperiment.ca,a.pdb.ca);
            panel.textContent=r.count+' Cα-Paare · KI A ↔ NMR-Modell 1 · RMSD '+tcNumber(r.rmsd,3)+' Å.';
            if(a===tcModels.A) panel.textContent+=' Gegen alle 38 NMR-Modelle: '+tcNumber(tcMetrics.aVsAllNmr.min)+'–'+tcNumber(tcMetrics.aVsAllNmr.max)+' Å (Median '+tcNumber(tcMetrics.aVsAllNmr.median)+' Å).';
        } else if(mode==='A-B' && a && b) {
            const r=globalThis.GenlabFit.computeRigidFit(a.pdb.ca,b.pdb.ca);
            panel.textContent=r.count+' Cα-Paare · RMSD '+tcNumber(r.rmsd,3)+' Å. '+(a===b
                ?'Identische Folge; dasselbe Modell wird wiederverwendet.'
                :'Abstand zwischen zwei Vorhersagen. Daraus folgt kein experimenteller Nachweis eines Mutationseffekts.');
        }
        panel.hidden=!panel.textContent;
    }
    function tcPlddtColor(q) {
        return q>=90?0x1856b3:q>=70?0x63baf2:q>=50?0xffd034:0xd67427;
    }
    function tcStyleLayer(model,source) {
        if(!source || !tcIsCurated(source) || !$('tcColorConfidence').checked || $('tcColorConfidence').disabled) return;
        const style=$('modelStyle').value;
        source.confidence.plddt.forEach((q,i)=>{
            const color=tcPlddtColor(q), sel={resi:i+1};
            const stick={radius:style==='stick'?.16:style==='sphere'?.14:.09,color};
            model.setStyle(sel,style==='cartoon'?{cartoon:{color,thickness:.35},stick}
                :style==='sphere'?{stick,sphere:{color,scale:.24}}:{stick});
        });
        model.setStyle({elem:'H'},{});
    }
    function tcDrawMarker(source,fit) {
        if(!$('tcMarkSix').checked || !source || (source!==tcExperiment&&!tcIsCurated(source))) return;
        const atom=(source.pdb||source).ca[5];
        const [x,y,z]=fit?globalThis.GenlabFit.transformFitPoint(atom,fit):[atom.x,atom.y,atom.z];
        study.viewer.addSphere({center:{x,y,z},radius:.58,color:0xbd217c});
    }
    function tcFallback(mode,a,b,explanation) {
        const panel=$('researchViewer');
        const layers=[];
        const add=(source,color,label,fit)=>{
            if(source) layers.push({color,label,coords:(source.pdb||source).ca.map(point=>fit
                ?globalThis.GenlabFit.transformFitPoint(point,fit):[point.x,point.y,point.z])});
        };
        if(mode==='experiment'||mode==='A-experiment') add(tcExperiment,'#4c6470','Experiment');
        if(mode==='A'||mode==='A-B'||mode==='A-experiment') add(a,'#2674ab','KI A',mode==='A-experiment'&&a
            ?globalThis.GenlabFit.computeRigidFit(tcExperiment.ca,a.pdb.ca):null);
        if(mode==='B'||mode==='A-B') add(b,'#9e4b10','KI B',mode==='A-B'&&a&&b
            ?globalThis.GenlabFit.computeRigidFit(a.pdb.ca,b.pdb.ca):null);
        if(!layers.length) return;
        panel.replaceChildren();
        const box=document.createElement('div');box.className='tc-fallback';
        const note=document.createElement('p');note.textContent=explanation+' Hier siehst du stattdessen eine Projektion des Cα-Rückgrats.';
        const label=document.createElement('label');label.textContent='Projektion ';
        const select=document.createElement('select');select.setAttribute('aria-label','Projektion des Cα-Rückgrats');
        for(const plane of ['XY','XZ','YZ']){
            const option=document.createElement('option');option.value=plane;option.textContent=plane;select.append(option);
        }
        label.append(select);
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('viewBox','0 0 480 218');svg.setAttribute('role','img');
        svg.setAttribute('aria-label','Zweidimensionale Projektion der ausgerichteten Cα-Koordinaten');
        box.append(note,label,svg);panel.append(box);
        function draw() {
            const ix='XYZ'.indexOf(select.value[0]),iy='XYZ'.indexOf(select.value[1]);
            const all=layers.flatMap(l=>l.coords);
            const xs=all.map(p=>p[ix]),ys=all.map(p=>p[iy]);
            const lowX=Math.min(...xs),highX=Math.max(...xs),lowY=Math.min(...ys),highY=Math.max(...ys);
            const k=Math.min(424/Math.max(1,highX-lowX),164/Math.max(1,highY-lowY));
            const point=p=>[240+(p[ix]-(lowX+highX)/2)*k,97-(p[iy]-(lowY+highY)/2)*k];
            svg.replaceChildren();
            layers.forEach(({color,label,coords},index)=>{
                const points=coords.map(point);
                tcSvg(svg,'polyline',{points:points.map(p=>p.join(',')).join(' '),fill:'none',stroke:color,'stroke-width':3,
                    'stroke-linecap':'round','stroke-linejoin':'round',...(index?{'stroke-dasharray':'7 4'}:{})});
                if($('tcMarkSix').checked&&(mode==='experiment'||mode==='A-experiment'||(a===tcModels.A&&b===tcModels.B)||tcIsCurated(mode==='A'?a:mode==='B'?b:null))){
                    const [cx,cy]=points[5];tcSvg(svg,'circle',{cx,cy,r:5,fill:'#bd217c',stroke:'white','stroke-width':1});
                }
                tcSvg(svg,'text',{x:18+index*120,y:203,fill:color,'font-size':15,'font-weight':700},label);
            });
        }
        select.addEventListener('change',draw);draw();
    }
    $('tcStart').addEventListener('click',()=>{loadTc5b();tcOpen('rnaSection');});
    $('tcShowA').addEventListener('click',()=>tcView('A-experiment'));
    $('tcSetB').addEventListener('click',()=>{applyPreset('w6g');tcOpen('rnaSection');});
    $('tcShowAB').addEventListener('click',()=>tcView('A-B'));
    $('tcShowConfidence').addEventListener('click',()=>{$('tcConfidence').hidden=false;tcOpen('tcConfidence');});
    for(const id of ['tcColorConfidence','tcMarkSix']) $(id).addEventListener('change',()=>{if(study.viewerRequested)renderModelView();});
    tcPlot();
