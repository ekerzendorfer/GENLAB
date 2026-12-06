/* Experimental PDB input for the free single-chain comparison. */
(() => {
    'use strict';
    const MAX_BYTES = 6_000_000;
    const methods = new Set([
        'X-RAY DIFFRACTION', 'NEUTRON DIFFRACTION', 'ELECTRON MICROSCOPY',
        'ELECTRON CRYSTALLOGRAPHY', 'SOLUTION NMR', 'SOLID-STATE NMR',
        'FIBER DIFFRACTION', 'POWDER DIFFRACTION', 'SOLUTION SCATTERING',
        'EPR', 'FLUORESCENCE TRANSFER', 'INFRARED SPECTROSCOPY'
    ]);
    const letters = new Map(Object.entries(GenlabCore.AA).map(([one, aa]) => [aa.three.toUpperCase(),one]));

    // An observed residue may be paired only if its earliest and latest possible
    // positions in the declared sequence agree. Repeated motifs can be ambiguous.
    function matchingPositions(observed, full) {
        const positions = [];
        let cursor = 0;
        for (const aa of observed) {
            cursor = full.indexOf(aa, cursor);
            if (cursor < 0) throw new Error('Die Koordinaten widersprechen der SEQRES-Folge.');
            positions.push(cursor++);
        }
        cursor = full.length;
        for (let i=observed.length-1; i>=0; i--) {
            cursor = full.lastIndexOf(observed[i], cursor-1);
            if (cursor !== positions[i]) throw new Error('Fehlende Koordinaten lassen sich in der SEQRES-Folge nicht eindeutig zuordnen.');
        }
        return positions;
    }

    function readChain(id, lines, seqRecords, annotations) {
        const residues = new Map();
        for (const line of lines) {
            const key = line.slice(22,27);
            const res = line.slice(17,20).trim();
            if (!letters.has(res)) throw new Error('Die Kette enthält einen nicht unterstützten Rest ('+res+').');
            if (!residues.has(key)) residues.set(key,{res,atoms:[]});
            const entry = residues.get(key);
            if (entry.res !== res) throw new Error('Mehrere Restarten an derselben Koordinatenposition.');
            entry.atoms.push(line);
        }
        const coordinateLines = [];
        const observedIndices = [];
        let observedOrder = '';
        let hasAlt = false;
        for (const {res,atoms} of residues.values()) {
            observedOrder += letters.get(res);
            const altIds = [...new Set(atoms.map(line=>line[16]).filter(alt=>alt!==' '))].sort();
            const caAlts = atoms.filter(line=>line.slice(12,16).trim()==='CA').map(line=>line[16]);
            // Select one conformer per residue (A, then alphabetically). Shared
            // atoms have a blank altLoc. Never combine complementary A/B atoms.
            const preferred = altIds.find(alt=>caAlts.includes(alt)) || altIds[0];
            const selected = atoms.filter(line=>line[16]===' ' || line[16]===preferred);
            if (altIds.length) hasAlt = true;
            const names = selected.map(line=>line.slice(12,16).trim());
            if (new Set(names).size!==names.length) throw new Error('Doppelte Atomnamen in einer Restlage.');
            if (!names.includes('CA')) continue;
            observedIndices.push(observedOrder.length-1);
            for (const line of selected) coordinateLines.push(line.slice(0,16)+' '+line.slice(17));
        }
        if (!coordinateLines.length) throw new Error('Keine Proteinreste mit Cα-Koordinaten.');
        let sequence = observedOrder;
        if (seqRecords.length) {
            const n = Number(seqRecords[0].slice(13,17));
            const names = [];
            for (const [i,line] of seqRecords.entries()) {
                if (Number(line.slice(7,10))!==i+1 || Number(line.slice(13,17))!==n)
                    throw new Error('Die SEQRES-Einträge sind unvollständig oder widersprüchlich.');
                names.push(...line.slice(19,70).trim().split(/\s+/));
            }
            if (names.length!==n || names.some(name=>!letters.has(name)))
                throw new Error('SEQRES ist unvollständig oder enthält nicht unterstützte Reste.');
            sequence = names.map(name=>letters.get(name)).join('');
        }
        const seqIndices = matchingPositions(observedOrder,sequence);
        const positions = observedIndices.map(index=>seqIndices[index]);
        const text = [...annotations,...coordinateLines,'TER','END',''].join('\n');
        const pdb = GenlabResearchCore.parsePdb(text);
        return {id,sequence,model:{text},pdb,positions,missingCount:sequence.length-pdb.ca.length,
            sequenceSource:seqRecords.length?'SEQRES':'ATOM',hasAlt};
    }

    function parse(text) {
        if (typeof text!=='string' || !text.length || text.length>MAX_BYTES)
            throw new Error('Eine PDB-Datei mit höchstens 6 MB auswählen.');
        const lines = text.split(/\r?\n/);
        const listed = lines.filter(line=>line.startsWith('EXPDTA')).map(line=>line.slice(10).trim()).join(' ');
        const techniques = listed.split(';').map(m=>m.trim().toUpperCase());
        if (!listed || techniques.some(m=>!methods.has(m)))
            throw new Error('Für die experimentelle Referenz wird eine PDB-Datei mit dokumentierter Messmethode (EXPDTA) benötigt.');
        const pdbId = (lines.find(line=>line.startsWith('HEADER')) || '').slice(62,66).trim();
        const models = lines.filter(line=>line.startsWith('MODEL '));
        let coords = lines;
        if (models.length) {
            const start = lines.indexOf(models[0]);
            const boundary = lines.findIndex((line,i)=>i>start && line.startsWith('ENDMDL'));
            if (boundary<0 || lines.slice(start+1,boundary).some(line=>line.startsWith('MODEL ')))
                throw new Error('Das erste PDB-Strukturmodell ist unvollständig.');
            coords = lines.slice(start+1,boundary);
        }
        const byChain = new Map();
        for (const line of coords) {
            if (!line.startsWith('ATOM  ')) continue;
            const id = line.slice(21,22).trim();
            if (!byChain.has(id)) byChain.set(id,[]);
            byChain.get(id).push(line);
        }
        const chains = [], warnings = [];
        const seqres = lines.filter(line=>line.startsWith('SEQRES'));
        const annotations = lines.filter(line=>line.startsWith('HELIX ')||line.startsWith('SHEET '));
        for (const [id,atoms] of byChain) {
            const records=seqres.filter(line=>line.slice(11,12).trim()===id);
            const sameChain=annotations.filter(line=>line.startsWith('HELIX ')
                ? line.slice(19,20).trim()===id && line.slice(31,32).trim()===id
                : line.slice(21,22).trim()===id && line.slice(32,33).trim()===id);
            try { chains.push(readChain(id,atoms,records,sameChain)); }
            catch (error) { warnings.push('Kette '+(id||'(ohne Kennung)')+' · '+error.message); }
        }
        if (!chains.length) throw new Error(warnings.join(' ') || 'Keine nutzbare Protein-Kette in dieser PDB-Datei.');
        return {chains,method:techniques.join(' / '),pdbId,modelNumber:models.length?Number(models[0].slice(10,14)):1,
            modelCount:models.length||1,warnings};
    }

    async function fetchPdb(code, signal) {
        const id = String(code).trim().toUpperCase();
        if (!/^[0-9][A-Z0-9]{3}$/.test(id)) throw new Error('Vierstelligen PDB-Code eingeben, z. B. 1PGA.');
        const url='https://files.rcsb.org/download/'+id+'.pdb';
        const response=await fetch(url,{signal,credentials:'omit'});
        if (!response.ok) throw new Error('PDB-Datei für '+id+' nicht abrufbar. Eintrag und Verfügbarkeit im PDB-Format prüfen oder eine PDB-Datei hochladen.');
        const limitError=()=>new Error('Der PDB-Eintrag überschreitet die Arbeitsgrenze von 6 MB.');
        if (Number(response.headers.get('Content-Length'))>MAX_BYTES) throw limitError();
        const reader=response.body.getReader(), decoder=new TextDecoder();
        let size=0, contents='';
        try {
            for (;;) {
                const {done,value}=await reader.read();
                if (done) break;
                size+=value.byteLength;
                if (size>MAX_BYTES) {await reader.cancel();throw limitError();}
                contents+=decoder.decode(value,{stream:true});
            }
            return contents+decoder.decode();
        } finally {reader.releaseLock();}
    }

    globalThis.FreeReference=Object.freeze({parse,fetchPdb});
})();
