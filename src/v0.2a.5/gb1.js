    function startGb1(sequenceOnly) {
        const bundle = JSON.parse($('gb1-data').textContent);
        const reference = studyCore.parsePdb(bundle.reference);
        const prediction = studyCore.validateFoldResult(bundle.fold, reference.sequence);
        $('inputType').value = 'PROTEIN';
        $('dnaInput').value = '>GB1_1PGA_Kette_A\n' + reference.sequence;
        processInput();
        if (sequenceOnly) {
            allTools();
            $('inputHeading').scrollIntoView();
            return;
        }

        document.body.classList.add('gb1-case');
        $('gb1Panel').hidden = false;
        $('gb1SequenceSlot').append($('sequenceCanvas'));
        $('gb1Mean').textContent = tcNumber(prediction.meanPlddt);
        const fit = GenlabFit.computeRigidFit(reference.ca, prediction.pdb.ca);
        const layers = [
            {id:'ref', color:'#176e72', text:bundle.reference, points:reference.ca.map(p=>[p.x,p.y,p.z])},
            {id:'ki', color:'#ba571c', text:prediction.model.text, points:prediction.pdb.ca.map(p=>GenlabFit.transformFitPoint(p,fit))}
        ];
        const panel = $('gb1Viewer'), position = $('gb1Position'), mode = $('gb1Mode');
        let viewer;
        for (const [i, aa] of [...reference.sequence].entries()) position.add(new Option((i+1)+' · '+core.AA[aa].three,i+1));
        position.value = '30';
        $('gb1Geometry').textContent = fit.count+' Cα-Paare · RMSD '+tcNumber(fit.rmsd,3)+' Å';
        const selectedLayers = () => layers.filter(layer=>mode.value==='both'||layer.id===mode.value);

        function projection() {
            const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
            svg.setAttribute('viewBox','0 0 360 360');
            svg.setAttribute('role','img');
            svg.setAttribute('aria-label','Projektion der Cα-Kette auf die XY-Ebene');
            const points = layers.flatMap(layer=>layer.points);
            const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
            const xmin=Math.min(...xs), xmax=Math.max(...xs), ymin=Math.min(...ys), ymax=Math.max(...ys);
            const scale=314/Math.max(xmax-xmin,ymax-ymin);
            const project=([x,y])=>[180+(x-(xmin+xmax)/2)*scale,180-(y-(ymin+ymax)/2)*scale];
            for (const layer of selectedLayers()) {
                const xy=layer.points.map(project);
                tcSvg(svg,'polyline',{points:xy.map(p=>p.join(',')).join(' '),fill:'none',stroke:layer.color,
                    'stroke-width':layer.id==='ref'?4:2.5,'stroke-dasharray':layer.id==='ki'?'6 3':'none'});
                if(mode.value==='both') {
                    const [cx,cy]=xy[Number(position.value)-1];
                    tcSvg(svg,'circle',{cx,cy,r:layer.id==='ref'?6:3,fill:layer.color,stroke:'white','stroke-width':1});
                }
            }
            panel.replaceChildren(svg);
        }
        function update() {
            const both=mode.value==='both', i=Number(position.value)-1;
            $('gb1Geometry').hidden=!both;
            $('gb1Probe').hidden=!both;
            $('gb1Distance').textContent='Position '+(i+1)+' · Abstand der Cα-Atome '+tcNumber(fit.residuals[i],3)+' Å · pLDDT im KI-Modell '+tcNumber(prediction.confidence.plddt[i])+'.';
            if (!viewer) {projection();return;}
            for (const layer of layers) {
                if (both||mode.value===layer.id) layer.model.show();
                else layer.model.hide();
            }
            viewer.removeAllShapes();
            if (both) for (const layer of layers) {
                const [x,y,z]=layer.points[i];
                viewer.addSphere({center:{x,y,z},radius:.58,color:layer.color});
            }
            viewer.render();
        }
        mode.addEventListener('change',update);
        position.addEventListener('change',update);
        update();
        $('gb1ViewInfo').textContent='Cα-Projektion · Die räumliche Ansicht wird geladen.';
        async function open3D() {
            try {
                await load3DLibrary();
                panel.replaceChildren();
                viewer=$3Dmol.createViewer(panel,{backgroundColor:'#ffffff',antialias:true});
                for (const layer of layers) {
                    const model=viewer.addModel(layer.text,'pdb');
                    if(layer.id==='ki') for(const atom of model.selectedAtoms({})) {
                        [atom.x,atom.y,atom.z]=GenlabFit.transformFitPoint(atom,fit);
                    }
                    model.setStyle({}, {cartoon:{color:layer.color}});
                    layer.model=model;
                }
                viewer.zoomTo(); update();
                $('gb1Fit').hidden=false;
                $('gb1Fit').addEventListener('click',()=>{viewer.zoomTo();viewer.render();});
                if(typeof ResizeObserver!=='undefined') new ResizeObserver(()=>{viewer.resize();viewer.render();}).observe(panel);
                $('gb1ViewInfo').textContent='3D-Ansicht · Ziehen zum Drehen, Mausrad zum Zoomen. In der Überlagerung markieren Kugeln die gewählte Position.';
            } catch {
                viewer=null; update();
                $('gb1ViewInfo').textContent='2D-Projektion des Cα-Rückgrats · Experiment durchgezogen, KI gestrichelt. Die Abstände werden in drei Dimensionen berechnet.';
            }
        }
        open3D();
    }
