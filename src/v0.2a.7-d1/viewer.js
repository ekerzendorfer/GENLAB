(() => {
    'use strict';
    const slots = ['#176e72', '#ac4b17'];

    function fitLayers(layers, pairs) {
        if (layers.length !== 2) return null;
        const [target, moving] = layers.map(layer => layer.pdb);
        if (pairs == null) {
            if (!target.sequence || target.sequence !== moving.sequence ||
                target.sequence.length !== target.ca.length || moving.sequence.length !== moving.ca.length)
                throw new Error('Für diese beiden Ketten fehlt eine eindeutige Zuordnung der Sequenzpositionen.');
            pairs = target.ca.map((_, i) => [i, i]);
        }
        if (!Array.isArray(pairs)) throw new Error('Die Restzuordnung ist ungültig.');
        const a = [], b = [];
        let lastA = -1, lastB = -1;
        for (const pair of pairs) {
            if (!Array.isArray(pair) || pair.length !== 2) throw new Error('Die Restzuordnung ist unvollständig.');
            const [i, j] = pair;
            if (!Number.isInteger(i) || i <= lastA || i >= target.ca.length ||
                !Number.isInteger(j) || j <= lastB || j >= moving.ca.length)
                throw new Error('Die Restzuordnung muss beide Ketten eindeutig in Sequenzrichtung durchlaufen.');
            a.push(target.ca[i]);
            b.push(moving.ca[j]);
            lastA = i;
            lastB = j;
        }
        return globalThis.GenlabFit.computeRigidFit(a, b);
    }

    function init(load3DLibrary) {
        const el = id => document.getElementById(id);
        const shell = el('fvShell'), stage = el('fvStage'), canvas = el('fvCanvas'), svg = el('fvSvg');
        const style = el('fvStyle'), plane = el('fvPlane'), fitButton = el('fvFit'), retry = el('fvRetry');
        const status = el('fvStatus'), metrics = el('fvMetrics'), legend = el('fvLegend');
        let viewer = null, layers = [], models = [], fit = null, request = 0;
        let only = null, mappingKey = '', renderedAnchor = null;
        const visible = i => only === null || only === i;

        function mode(has3D) {
            canvas.hidden = !has3D;
            svg.hidden = has3D;
            svg.style.display = has3D ? 'none' : 'block';
            style.disabled = !has3D;
            fitButton.disabled = !has3D;
            el('fvPlaneLabel').hidden = has3D;
        }

        function project() {
            if (!layers.length) return;
            const [u,v] = [...plane.value].map(axis => 'XYZ'.indexOf(axis));
            const traces = layers.map((layer, index) => layer.pdb.ca.map(atom =>
                index === 1 ? globalThis.GenlabFit.transformFitPoint(atom, fit) : [atom.x, atom.y, atom.z]));
            let xmin=Infinity, ymin=Infinity, xmax=-Infinity, ymax=-Infinity;
            for (const trace of traces) for (const xyz of trace) {
                xmin = Math.min(xmin, xyz[u]); xmax = Math.max(xmax, xyz[u]);
                ymin = Math.min(ymin, xyz[v]); ymax = Math.max(ymax, xyz[v]);
            }
            const scale = 358 / Math.max(1, xmax-xmin, ymax-ymin);
            svg.replaceChildren();
            svg.setAttribute('aria-label', 'Cα-Rückgrat · '+plane.value+'-Projektion');
            traces.forEach((trace,index) => {
                if (!visible(index)) return;
                const color = layers[index].color;
                let path = '', last = null;
                for (const xyz of trace) {
                    const x = 200 + (xyz[u]-(xmin+xmax)/2)*scale;
                    const y = 200 - (xyz[v]-(ymin+ymax)/2)*scale;
                    // Do not draw a pseudo-bond across an unresolved backbone gap.
                    const connected = last && Math.hypot(xyz[0]-last[0],xyz[1]-last[1],xyz[2]-last[2]) < 4.5;
                    path += (connected ? 'L' : 'M')+x.toFixed(2)+' '+y.toFixed(2)+' ';
                    if (!connected) {
                        const dot = document.createElementNS(svg.namespaceURI, 'circle');
                        dot.setAttribute('cx',x); dot.setAttribute('cy',y); dot.setAttribute('r','2.3');
                        dot.setAttribute('fill',color); svg.append(dot);
                    }
                    last = xyz;
                }
                const line = document.createElementNS(svg.namespaceURI, 'path');
                line.setAttribute('d',path); line.setAttribute('fill','none'); line.setAttribute('stroke',color);
                line.setAttribute('stroke-width',index ? '2.7' : '4');
                line.setAttribute('stroke-linejoin','round'); line.setAttribute('stroke-linecap','round');
                if (index) line.setAttribute('stroke-dasharray','7 4');
                svg.append(line);
            });
        }

        function applyStyle() {
            models.forEach((model, i) => {
                const color = layers[i].color;
                if (!visible(i)) {model.hide();return;}
                model.show();
                const paint = layers.length === 2 && only === null ? {color} :
                    {colorscheme:{...globalThis.$3Dmol.elementColors.Jmol, C:color}};
                // A short peptide or Cα-only trace can lack a drawable ribbon.
                const sticks = {stick:{...paint, radius:.16}};
                const appearance = style.value === 'sphere'
                    ? {stick:{...paint,radius:.12},sphere:{...paint,scale:.23}}
                    : style.value === 'stick' ? sticks : {cartoon:{color}, line:{color,linewidth:1}};
                model.setStyle({}, appearance);
                model.setStyle({elem:'H'}, {});
                if (layers[i].pdb.ca.length < 3 || layers[i].pdb.atoms?.every(atom=>atom.name==='CA')) {
                    model.addStyle({atom:'CA'},{sphere:{color,radius:.38}});
                }
            });
            viewer.render();
        }

        async function render3D() {
            const ticket = ++request;
            retry.hidden = true;
            status.textContent = 'Cα-Projektion · Die 3D-Ansicht wird geladen.';
            try {
                await load3DLibrary();
                if (ticket !== request) return;
                const previousView = viewer && renderedAnchor === layers[0].pdb ? viewer.getView() : null;
                mode(true);
                if (!viewer) viewer = globalThis.$3Dmol.createViewer(canvas,{backgroundColor:'#ffffff',antialias:true});
                else viewer.removeAllModels();
                models = layers.map((layer,index) => {
                    const model = viewer.addModel(layer.model.text, 'pdb');
                    if (index) for (const atom of model.selectedAtoms({})) {
                        [atom.x, atom.y, atom.z] = globalThis.GenlabFit.transformFitPoint(atom, fit);
                    }
                    return model;
                });
                viewer.resize();
                if (previousView) viewer.setView(previousView);
                else viewer.zoomTo();
                renderedAnchor=layers[0].pdb;
                applyStyle();
                status.textContent = '3D-Ansicht · Ziehen zum Drehen, Mausrad zum Zoomen.';
            } catch {
                if (ticket !== request) return;
                viewer = null; models = []; renderedAnchor=null; canvas.replaceChildren();
                mode(false); project(); retry.hidden = false;
                status.textContent = '3D steht hier gerade nicht zur Verfügung. Die Projektion zeigt das Cα-Rückgrat. '+
                    (layers.length === 2 ? 'Beide Modelle verwenden denselben Maßstab. Die zweite Kette ist gestrichelt.' : '');
            }
        }

        function resetScene() {
            request++;
            layers=[]; models=[]; fit=null; only=null; mappingKey='';
            if (viewer) viewer.removeAllModels();
            renderedAnchor=null;
            mode(false); retry.hidden=true; metrics.hidden=true;
            legend.replaceChildren(); svg.replaceChildren(); status.textContent='';
        }

        function show(nextLayers, pairs, visibleIndex=null) {
            shell.hidden = !nextLayers.length;
            if (!nextLayers.length) {resetScene();return;}
            if (nextLayers.length>2 || nextLayers.some(layer=>!layer?.pdb?.ca?.length || !layer?.model?.text)
                || (visibleIndex!==null && (!Number.isInteger(visibleIndex) || !nextLayers[visibleIndex]))) {
                resetScene();stage.hidden=true;status.textContent='Wähle ein geladenes Modell oder zwei Modelle zum Vergleich.';return;
            }
            const key=JSON.stringify(pairs ?? null);
            const sameScene=nextLayers.length===layers.length && key===mappingKey &&
                nextLayers.every((layer,i)=>layer.pdb===layers[i].pdb && layer.model===layers[i].model &&
                    layer.label===layers[i].label && (layer.color || slots[i])===layers[i].color);
            if (!sameScene) {
                try {fit=fitLayers(nextLayers,pairs);}
                catch(error) {
                    if (visibleIndex!==null) {
                        show([nextLayers[visibleIndex]]);
                        return error.message;
                    }
                    resetScene();stage.hidden=true;
                    status.textContent=error.message+' Du kannst die Modelle einzeln ansehen.';
                    return error.message;
                }
                layers=nextLayers.map((layer,i)=>({...layer,color:layer.color || slots[i]}));
                mappingKey=key;
                models=[];mode(false);retry.hidden=true;
            }
            only=visibleIndex;
            stage.hidden=false;
            legend.replaceChildren();
            layers.forEach((layer,i)=>{
                if (!visible(i)) return;
                const label=document.createElement('span'), dot=document.createElement('span');
                dot.className='legend-dot';dot.style.backgroundColor=layer.color;
                label.append(dot,document.createTextNode(layer.label));legend.append(label);
            });
            metrics.hidden=!(fit && only===null);
            if (!metrics.hidden) {
                const n=fit.count, counts=layers.map(layer=>layer.pdb.ca.length);
                metrics.textContent=n+' Cα-Paare · RMSD '+fit.rmsd.toLocaleString('de-AT',{minimumFractionDigits:3,maximumFractionDigits:3})+
                    ' Å. Die erste Kette enthält '+counts[0]+', die zweite '+counts[1]+' beobachtete Cα-Atome. Die Ausrichtung nutzt die '+n+' zugeordneten Paare.';
            }
            // Both the Cα projection and the 3D camera use the extent of the fitted pair.
            project();
            if (!sameScene) render3D();
            else if (viewer && models.length) applyStyle();
        }
        style.addEventListener('change',()=>{if(viewer) applyStyle();});
        plane.addEventListener('change',project);
        fitButton.addEventListener('click',()=>{
            if(viewer && models.length) {
                models.forEach(model=>model.show());
                viewer.zoomTo();
                applyStyle();
            }
        });
        retry.addEventListener('click',render3D);
        if(typeof ResizeObserver !== 'undefined') new ResizeObserver(()=>{
            if(viewer && !shell.hidden && !canvas.hidden && stage.clientWidth && stage.clientHeight) {
                viewer.resize();viewer.render();
            }
        }).observe(stage);
        return {show};
    }

    globalThis.FreeViewer = Object.freeze({init, fitLayers});
})();
