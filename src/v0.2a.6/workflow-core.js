/* Sequence and residue correspondence for the free single-chain workflow. */
(() => {
    'use strict';
    const research = globalThis.GenlabResearchCore;
    const alphabetChars = {DNA: /^[ACGT]$/, RNA: /^[ACGU]$/, PROTEIN: /^[ACDEFGHIKLMNPQRSTVWY]$/};

    function nucleotideInput(raw) {
        if (typeof raw !== 'string') throw new Error('Eine Sequenz eingeben oder eine FASTA-Datei wählen.');
        const lines = raw.trim().split(/\r\n|[\r\n]/);
        if (!lines[0].startsWith('>')) return raw;
        if (!lines.shift().slice(1).trim()) throw new Error('Die FASTA-Kopfzeile benötigt einen Namen.');
        if (lines.some(line => line.trim().startsWith('>'))) throw new Error('Bitte genau einen FASTA-Eintrag auswählen.');
        const content = lines.join('\n');
        if (!content.trim()) throw new Error('Nach der FASTA-Kopfzeile fehlt die Sequenz.');
        return content;
    }

    function nucleotidePreview(raw, options) {
        let content;
        try {
            content = nucleotideInput(raw);
        } catch (error) {
            return {...GenlabCore.translate('', options), ok: false, empty: false, errors: [error.message]};
        }
        return GenlabCore.translate(content, options);
    }

    function checkLength(sequence) {
        if (sequence.length > 500) throw new Error('Für den freien Fold-Durchlauf sind höchstens 500 Aminosäuren vorgesehen.');
    }

    function baseline({raw, alphabet = 'PROTEIN', mode = 'fragment', frame = 1}) {
        if (!Object.hasOwn(alphabetChars, alphabet)) throw new Error('Den Eingabetyp Protein, DNA oder RNA wählen.');
        const result = alphabet === 'PROTEIN' ? research.parseProtein(raw)
            : nucleotidePreview(raw, {alphabet, mode, frame});
        if (!result.ok || !result.sequence) {
            throw new Error(result.errors.join(' ') || 'Die Eingabe ergibt noch keine Aminosäurefolge.');
        }
        checkLength(result.sequence);
        return {...result, raw};
    }

    function edit(a, {level, op, pos, value = ''}) {
        if (!a?.sequence) throw new Error('Zuerst die Ausgangssequenz A festlegen.');
        if (!['protein', 'base'].includes(level) || !['insert', 'delete', 'replace'].includes(op))
            throw new Error('Änderungsebene und Änderungsart wählen.');
        const baseEdit = level === 'base';
        if (baseEdit && !['DNA', 'RNA'].includes(a.alphabet))
            throw new Error('Für eine Basenänderung wird die ursprüngliche DNA oder RNA benötigt.');
        const alphabet = baseEdit ? a.alphabet : 'PROTEIN';
        const source = baseEdit ? a.normalized : a.sequence;
        const max = source.length + Number(op === 'insert');
        if (!Number.isInteger(pos) || pos < 1 || pos > max)
            throw new Error(`Die Position muss eine ganze Zahl zwischen 1 und ${max} sein.`);
        const symbol = op === 'delete' ? '' : String(value).trim().toUpperCase();
        if (op !== 'delete' && !alphabetChars[alphabet].test(symbol))
            throw new Error(`Ein einzelnes gültiges Zeichen für ${alphabet} wählen.`);
        const index = pos - 1;
        if (op === 'replace' && symbol === source[index]) throw new Error('Für den Austausch ein anderes Zeichen wählen.');
        const raw = source.slice(0, index) + symbol + source.slice(index + Number(op !== 'insert'));
        const result = baseEdit ? GenlabCore.translate(raw, {alphabet, mode: a.mode, frame: a.frame}) : research.parseProtein(raw);
        checkLength(result.sequence);
        const warning = result.errors.join(' ') || (result.sequence ? '' : 'Die Änderung ergibt kein übersetzbares Peptid.');

        // For each B position identify the source position in A. A replacement
        // retains its site; a newly inserted symbol has no corresponding site.
        const origin = j => {
            if (j < index || op === 'replace') return j;
            if (op === 'delete') return j + 1;
            return j === index ? -1 : j - 1;
        };
        const pairs = [];
        for (let j = 0; j < result.sequence.length; j++) {
            let i = origin(j);
            if (baseEdit) {
                // Pair codons only when all three original sites in the original
                // reading frame remain together. This excludes every shifted codon.
                const offset = a.frame - 1;
                const start = offset + 3*j;
                const first = origin(start);
                i = (first - offset) / 3;
                if (!Number.isInteger(i) || origin(start + 1) !== first + 1 || origin(start + 2) !== first + 2) continue;
            }
            if (i >= 0 && i < a.sequence.length) pairs.push([i, j]);
        }
        return {...result, raw, warning, pairs, spec: {level, op, pos, value: symbol}};
    }

    function fold(rawJsonText, sequence) {
        if (typeof rawJsonText !== 'string' || rawJsonText.length > 10 * 1024 * 1024)
            throw new Error('Eine GPL-JSON-Ergebnisdatei mit höchstens 10 MiB wählen.');
        let payload;
        try { payload = JSON.parse(rawJsonText); }
        catch { throw new Error('Die Datei enthält kein lesbares GPL-JSON-Ergebnis. Im Notebook die Datei .gpl.json herunterladen.'); }
        return research.validateFoldResult(payload, sequence);
    }

    function reference(parsed, chainId, sequence) {
        const chain = parsed?.chains?.find(entry => entry.id === chainId);
        if (!chain) throw new Error('Eine importierte Proteinkette auswählen.');
        if (chain.sequence !== sequence) throw new Error('Die Sequenz der gewählten Referenzkette stimmt nicht mit der zugeordneten Form überein.');
        return chain;
    }

    // Positions from the reference importer map observed C-alpha atoms to the
    // full sequence. Intersect both observed sets with the known A/B edit map.
    function mapping(left, right, a, b) {
        function indices(layer) {
            const full = layer.slot === 'A' ? a?.sequence : layer.slot === 'B' ? b?.sequence : null;
            if (!full) throw new Error('Die Struktur ist keiner gültigen Arbeitssequenz zugeordnet.');
            const positions = layer.positions ?? layer.pdb.ca.map((_, i) => i);
            if (positions.length !== layer.pdb.ca.length || (!layer.positions && positions.length !== full.length))
                throw new Error('Die Zuordnung der Cα-Koordinaten zur Arbeitssequenz ist unvollständig.');
            const map = new Map();
            positions.forEach((position, i) => {
                if (!Number.isInteger(position) || position < 0 || position >= full.length || (i && position <= positions[i-1]))
                    throw new Error('Die Referenzpositionen sind widersprüchlich.');
                map.set(position, i);
            });
            return map;
        }
        const leftIndex = indices(left), rightIndex = indices(right);
        if (left.slot === right.slot) {
            return [...leftIndex].filter(([p]) => rightIndex.has(p)).map(([p, i]) => [i, rightIndex.get(p)]);
        }
        if (!Array.isArray(b?.pairs)) throw new Error('Die Herkunft der gemeinsamen Sequenzpositionen fehlt.');
        const result = [];
        for (const [posA, posB] of b.pairs) {
            const i = leftIndex.get(left.slot === 'A' ? posA : posB);
            const j = rightIndex.get(right.slot === 'A' ? posA : posB);
            if (i !== undefined && j !== undefined) result.push([i, j]);
        }
        return result;
    }

    globalThis.FreeWorkflow = Object.freeze({baseline, nucleotidePreview, edit, fold, reference, mapping});
})();
