        // Entries in a pair always follow the same order as the comparison selector.
        // An explicitly selected comparison stays active when viewing either member alone.
        let comparisonKeys=[];
        const compareButtons = [...$('wfPairControls').querySelectorAll('button')];
        for(const button of compareButtons) button.addEventListener('click',()=>{
            $('wfWhich').value=button.value;
            showModels();
        });
        function displayComparison(items,keys) {
            $('wfPairControls').hidden=true;
            if(!keys.length) { comparisonKeys=[];viewer.show([]);return; }
            const all=Object.keys(items);
            if(keys.length===2) comparisonKeys=keys;
            else if(!comparisonKeys.includes(keys[0]) || !comparisonKeys.every(key=>items[key]) || comparisonKeys.length<2) {
                const group=keys[0].slice(0,2);
                const partner=all.find(key=>key!==keys[0] && key.startsWith(group))
                    || all.find(key=>key!==keys[0] && items[key].slot===items[keys[0]].slot)
                    || all.find(key=>key!==keys[0]);
                comparisonKeys=all.filter(key=>key===keys[0] || key===partner);
            }
            const scene=comparisonKeys.map(key=>items[key]);
            if(scene.length===1) {viewer.show(scene);return;}
            const only=keys.length===1 ? comparisonKeys.indexOf(keys[0]) : null;
            let warning;
            try {
                const pairs=api.mapping(scene[0],scene[1],work.a,work.b);
                warning=viewer.show(scene,pairs,only);
            } catch(error) {
                if(only===null) throw error;
                viewer.show([scene[only]]);
                warning=error.message;
            }
            if(!warning) {
                const controls=$('wfPairControls');
                const values=[...comparisonKeys,comparisonKeys.join('+')];
                const labels=['Nur '+scene[0].label,'Nur '+scene[1].label,'Beide'];
                compareButtons.forEach((button,i)=>{
                    button.value=values[i];
                    button.textContent=labels[i];
                    button.setAttribute('aria-pressed',String(values[i]===$('wfWhich').value));
                });
                controls.hidden=false;
            }
            if(only!==null) $('wfMapHint').textContent+=' '+(warning
                ? 'Einzelansicht in eigenen Koordinaten. '+warning
                : 'Gemeinsame Ausrichtung mit '+scene[1-only].label+'. Beim Umschalten bleiben Blickrichtung und Maßstab erhalten.');
        }
