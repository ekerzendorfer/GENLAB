    function renderFrameAddon() {
        const original = tc5b.syntheticCodingDna;
        const before = original.slice(0, 15);
        const after = original.slice(16);
        const deletion = document.querySelector('input[name="tcFrameEdit"]:checked').value === 'deletion';
        const chosen = deletion ? before + after : before + 'T' + original.slice(15);
        const translate = dna => core.translate(dna, {alphabet:'DNA', mode:'fragment', frame:1});
        const result = translate(chosen);
        const variants = [
            ['A · TC5b', translate(original)],
            ['B · W6G', translate(before + 'G' + after)],
            [deletion ? 'Deletion' : 'Insertion', result],
        ];
        const rows = $('tcFrameRows');
        rows.replaceChildren();
        for (const [label, translated] of variants) {
            const row = rows.insertRow();
            const header = document.createElement('th');
            header.scope = 'row';
            header.textContent = label;
            row.append(header);
            const codons = studyCore.codonMap(translated);
            for (const index of [4, 5, 6, 7]) {
                const codon = codons[index];
                const cell = row.insertCell();
                const triplet = translated.rna.slice(3*index, 3*index+3);
                const code = document.createElement('samp');
                code.textContent = triplet;
                cell.append(code, document.createElement('br'), codon ? codon.three : 'unübersetzt');
                if (codon?.aa === '*') cell.className = 'stop-cell';
            }
        }
        const groups = result.rna.match(/.{1,3}/g);
        $('tcFrameRna').textContent = groups.join(' · ');
        $('tcFramePeptide').textContent = result.sequence3;
        $('tcFrameResult').textContent = result.stop
            ? 'Nach '+result.sequence.length+' Aminosäuren endet die Übersetzung am Stoppcodon '+groups[result.stop.index]+' (Codon '+(result.stop.index+1)+'). Die folgenden Basen werden nicht übersetzt.'
            : 'Im vorliegenden Ausschnitt sind '+result.sequence.length+' Aminosäuren übersetzbar. Am Ende bleibt die einzelne Base '+result.remainder+'. Ein Stoppcodon fehlt im neuen Raster. Die endgültige Kettenlänge ist offen.';
    }
    $('tcFrameAddon').addEventListener('change', renderFrameAddon);
    $('tcFrameContinue').addEventListener('click', () => {
        if (!tcPreparedB()) applyPreset('w6g');
        location.hash = 'tcStep4';
    });
    renderFrameAddon();
