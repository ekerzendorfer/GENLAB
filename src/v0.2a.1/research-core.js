/* GENLAB V0.2a.1: sequence input, codon mapping and strict model association.
 * The released translator, stereochemistry and drawing layout are reused unchanged.
 */
(() => {
  'use strict';
  const core = globalThis.GenlabCore;
  const MAX_RESIDUES = 10000;
  const AMINO = /^[ACDEFGHIKLMNPQRSTVWY]$/;
  function parseProtein(raw) {
    const r = {ok:false, sequence:'', sequence3:'', normalized:'', rna:'', alphabet:'PROTEIN',
      mode:'protein', frame:1, skipped:'', remainder:'', afterStop:'', stop:null,
      warnings:[], errors:[], invalid:[], empty:false, header:''};
    if (typeof raw !== 'string' || raw.length > 100000) {r.errors.push('Eingabe zu groß: höchstens 10.000 Aminosäuren.'); return r;}
    const lines = raw.trim().split(/\r?\n/);
    if (lines[0]?.startsWith('>')) {
      r.header = lines.shift().slice(1).trim();
      if (!r.header) r.errors.push('Die FASTA-Kopfzeile benötigt einen Namen nach >.');
      if (lines.some(line=>line.trim().startsWith('>'))) r.errors.push('Bitte genau eine Proteinsequenz einfügen. Mehrere FASTA-Einträge werden nicht zusammengefügt.');
    }
    let position = 0;
    for (const char of lines.join('\n')) {
      if (/\s/u.test(char)) continue;
      position++;
      if (!/^[A-Za-z]$/.test(char) || !AMINO.test(char.toUpperCase())) {
        if (r.invalid.length < 8) r.invalid.push({character:char, sequencePosition:position});
      }
      r.normalized += char.toUpperCase();
    }
    if (r.invalid.length) r.errors.push('Ungültige Proteinzeichen: '+r.invalid.map(e=>`„${e.character}“ an Position ${e.sequencePosition}`).join('; ')+'. Erlaubt sind die 20 Standardaminosäuren; keine Ziffern, Bindestriche oder Stopzeichen.');
    if (position > MAX_RESIDUES) r.errors.push('Maximal 10.000 Aminosäuren. Die Sequenz wurde nicht gekürzt.');
    if (!r.normalized) {r.empty = true; if(r.header) r.errors.push('Unter der FASTA-Kopfzeile fehlt die Sequenz.'); return r;}
    if (r.errors.length) return r;
    r.ok = true; r.sequence = r.normalized;
    r.sequence3 = [...r.sequence].map(aa=>core.AA[aa].three).join('–');
    return r;
  }
  function makeFasta(result, label='Arbeitssequenz') {
    if (!result?.ok || !result.sequence || !/^[ACDEFGHIKLMNPQRSTVWY]+$/.test(result.sequence)) throw new Error('Keine gültige Proteinsequenz.');
    const safeLabel = String(label).replace(/[^A-Za-z0-9_.-]/g,'_').slice(0,80) || 'Sequenz';
    const origin = result.alphabet === 'PROTEIN' ? 'source=protein_input' : `source=${result.alphabet.toLowerCase()}_input frame=${result.frame} mode=${result.mode} genetic_code=1`;
    return `>GENLAB_v0_2a_1_${safeLabel} ${origin} length=${result.sequence.length}\n${result.sequence.match(/.{1,80}/g).join('\n')}\n`;
  }
  function codonMap(result) {
    if (!result?.ok || !result.rna) return [];
    const offset = result.frame - 1, count = result.sequence.length + Number(Boolean(result.stop));
    return Array.from({length:count},(_,i)=>({index:i+1, basePosition:offset+i*3+1,
      rna:result.rna.slice(offset+i*3,offset+i*3+3), aa:result.sequence[i] || '*',
      three:result.sequence[i] ? core.AA[result.sequence[i]].three : 'Stopp'}));
  }
  function substituteBase(record, position, replacement) {
    if (!record?.ok || !['DNA','RNA'].includes(record.alphabet)) throw new Error('Für einen Basenaustausch wird eine bekannte DNA- oder RNA-Ausgangssequenz benötigt.');
    if (!Number.isInteger(position) || position < 1 || position > record.normalized.length) throw new Error('Basenposition außerhalb der Ausgangssequenz. Gezählt wird ab 1 ohne Leerraum.');
    const letter = String(replacement).toUpperCase();
    if (!(record.alphabet === 'RNA' ? /^[ACGU]$/ : /^[ACGT]$/).test(letter)) throw new Error('Die neue Base passt nicht zum gewählten Molekültyp.');
    if (record.normalized[position-1] === letter) throw new Error('An dieser Position steht bereits diese Base. Bitte eine andere wählen.');
    const raw = record.normalized.slice(0,position-1)+letter+record.normalized.slice(position);
    return {raw, result:core.translate(raw,{alphabet:record.alphabet,mode:record.mode,frame:record.frame})};
  }
  function compareSequences(a,b) {
    if (!a?.ok || !b?.ok) return {kind:'invalid', text:'Für den Vergleich müssen beide Sequenzen gültig sein.'};
    const aminoChanges = [];
    for(let i=0;i<Math.max(a.sequence.length,b.sequence.length);i++) if(a.sequence[i]!==b.sequence[i]) aminoChanges.push(i+1);
    const knownBases = a.rna && b.rna && a.frame === b.frame && a.mode === b.mode;
    if (knownBases && a.rna.length === b.rna.length) {
      const positions=[];
      for(let i=0;i<a.rna.length;i++) if(a.rna[i]!==b.rna[i]) positions.push(i);
      if(positions.length===1) {
        const p=positions[0], codonIndex=Math.floor((p-a.frame+1)/3), start=a.frame-1+codonIndex*3;
        if(codonIndex>=0 && codonIndex<a.sequence.length) {
          const before=a.rna.slice(start,start+3), after=b.rna.slice(start,start+3);
          const aaBefore=core.CODON_TABLE[before.replace(/U/g,'T')], aaAfter=core.CODON_TABLE[after.replace(/U/g,'T')];
          const kind=aaAfter==='*'?'nonsense':aaBefore===aaAfter?'synonymous':'missense';
          return {kind, aminoChanges, basePosition:p+1,codonIndex:codonIndex+1,before,after,aaBefore,aaAfter,
            text:kind==='synonymous'?'Synonyme Änderung: Die Aminosäuresequenz bleibt gleich. Ein vorhandenes Modell von A passt auch zu dieser Sequenz.':kind==='nonsense'?`Vorzeitiger Stopp: Die Übersetzung endet nach ${b.sequence.length} Aminosäuren. Die folgenden Basen bleiben sichtbar, aber unübersetzt.`:`Missense: ${core.AA[aaBefore].three} → ${core.AA[aaAfter].three} an Position ${codonIndex+1}. Daraus allein folgt keine Aussage über Stabilität oder Funktion.`};
        }
        return {kind:'outside',aminoChanges,text:'Eine Base außerhalb des zuvor übersetzten Abschnitts wurde geändert. Die Folgen werden anhand der gesamten Übersetzung angezeigt.'};
      }
    }
    if(!aminoChanges.length) return {kind:'same',aminoChanges,text:'A und die Arbeitssequenz enthalten dieselbe Aminosäurefolge.'};
    return {kind:'sequence',aminoChanges,text:`Die Aminosäurefolge unterscheidet sich: A ${a.sequence.length} AS, Arbeitssequenz ${b.sequence.length} AS. Die Änderung ist nicht als einzelner Basenaustausch zugeordnet.`};
  }
  const THREE_TO_ONE = Object.fromEntries(Object.entries(core.AA).map(([one,a])=>[a.three.toUpperCase(),one]));
  function pdbNumber(field) {
    const text=field.trim();
    return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?$/.test(text) ? Number(text) : NaN;
  }
  function parsePdb(text) {
    if (typeof text!=='string' || !text || text.length>6000000) throw new Error('PDB-Daten fehlen oder sind zu groß.');
    const residues=new Map(),chains=new Set(),atoms=[];
    let modelCount=0;
    for(const line of text.split(/\r?\n/)) {
      if(line.startsWith('MODEL ')) {if(++modelCount>1) throw new Error('Bitte genau ein PDB-Modell importieren.');}
      if(line.startsWith('HETATM')) throw new Error('Das GPL-Einzelkettenformat unterstützt keine zusätzlichen HETATM-Reste oder Liganden.');
      if(!line.startsWith('ATOM  ')) continue;
      const resname=line.slice(17,20).trim(), aa=THREE_TO_ONE[resname];
      if(!aa) throw new Error('Die PDB-Datei enthält einen nicht unterstützten Aminosäurerest: '+resname);
      const alt=line.slice(16,17); if(alt.trim()) throw new Error('Alternative Atomlagen werden im Fold-Import dieser Basisversion nicht unterstützt.');
      const chain=line.slice(21,22), key=chain+':'+line.slice(22,27), name=line.slice(12,16).trim();
      const xyz=[line.slice(30,38),line.slice(38,46),line.slice(46,54)].map(pdbNumber);
      if(!xyz.every(Number.isFinite)) throw new Error('Die PDB-Datei enthält ungültige Atomkoordinaten.');
      const atom={name,resname,aa,chain,key,x:xyz[0],y:xyz[1],z:xyz[2],b:pdbNumber(line.slice(60,66)),line};
      chains.add(chain); if(chains.size>1) throw new Error('Bitte ein Einzelketten-Modell importieren. Mehrere Ketten werden nicht zusammengefügt.');
      if(!residues.has(key)) residues.set(key,{aa,key,ca:null});
      const residue=residues.get(key);
      if(residue.aa!==aa) throw new Error('Widersprüchliche Restnamen innerhalb einer PDB-Position.');
      if(name==='CA') {if(residue.ca) throw new Error('Mehrere Cα-Atome für denselben Rest.');residue.ca=atom;}
      atoms.push(atom);
    }
    const list=[...residues.values()];
    if(!list.length || list.some(r=>!r.ca)) throw new Error('Jeder Aminosäurerest benötigt genau ein Cα-Atom.');
    return {sequence:list.map(r=>r.aa).join(''),ca:list.map(r=>r.ca),atoms,residues:list,chain:[...chains][0]};
  }
  function validateFoldResult(value,expectedSequence) {
    if(!value || value.schema!=='gpl-fold-result' || value.schemaVersion!==1) throw new Error('Kein unterstütztes GPL-Fold-Ergebnis (Schema 1). Bitte im GPL-Notebook exportieren.');
    if(typeof expectedSequence!=='string' || !expectedSequence) throw new Error('Bitte zuerst die passende Ausgangs- oder Variantensequenz festlegen.');
    if(value.sequence!==expectedSequence) throw new Error(`Sequenz passt nicht zur gewählten Zuordnung (${expectedSequence.length} AS erwartet). Das Modell wurde nicht übernommen.`);
    if(value.provenance?.kind!=='colabfold' || value.model?.format!=='pdb' || typeof value.model?.relaxed!=='boolean' || !Number.isInteger(value.model?.rank) || value.model.rank<1) throw new Error('Herkunft oder Modellangaben fehlen im GPL-Ergebnis.');
    const pdb=parsePdb(value.model.text);
    if(pdb.sequence!==expectedSequence) throw new Error('Die tatsächliche PDB-Sequenz stimmt nicht mit dem Ergebnistext und der Arbeitssequenz überein.');
    const plddt=value.confidence?.plddt;
    if(!Array.isArray(plddt) || plddt.length!==expectedSequence.length || !plddt.every(x=>typeof x==='number' && Number.isFinite(x) && x>=0 && x<=100)) throw new Error('pLDDT muss für jeden Rest einen gültigen Wert zwischen 0 und 100 enthalten.');
    if(pdb.ca.some((atom,i)=>!Number.isFinite(atom.b) || Math.abs(atom.b-plddt[i])>0.11)) throw new Error('pLDDT-Angaben und Werte in der Vorhersagedatei stimmen nicht überein.');
    const pae=value.confidence?.pae;
    if(pae!==undefined && (!Array.isArray(pae)||pae.length!==expectedSequence.length||pae.some(row=>!Array.isArray(row)||row.length!==expectedSequence.length||row.some(x=>typeof x!=='number'||!Number.isFinite(x)||x<0)))) throw new Error('Die PAE-Matrix ist unvollständig oder ungültig.');
    return {...value,pdb,meanPlddt:plddt.reduce((a,b)=>a+b,0)/plddt.length};
  }
  globalThis.GenlabResearchCore=Object.freeze({MAX_RESIDUES,parseProtein,makeFasta,codonMap,substituteBase,compareSequences,parsePdb,validateFoldResult});
})();
