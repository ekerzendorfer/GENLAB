'use strict';
const byId = id => document.getElementById(id);
const steps = [...document.querySelectorAll('main > section')];
function showStation(moveFocus) {
  const panel = steps.find(s => '#'+s.id === location.hash) || steps[0];
  for (const step of steps) step.hidden = step !== panel;
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === '#'+panel.id) link.setAttribute('aria-current','step');
    else link.removeAttribute('aria-current');
  }
  if (panel.id === 'struktur') redrawGfp();
  if (moveFocus) panel.querySelector('h2').focus({preventScroll:true});
}
showStation(false);
addEventListener('hashchange', () => showStation(true));

let edited = false;
byId('edit').onclick = () => {
  edited = !edited;
  byId('topBase').textContent = edited ? 'C' : 'T';
  byId('bottomBase').textContent = edited ? 'G' : 'A';
  byId('edit').textContent = edited ? 'Ausgangsform wiederherstellen' : 'Dokumentierten Edit ausführen';
  byId('editState').textContent = edited ? ' Form B · DNA geändert' : ' Ausgangsform A';
  for (const id of ['rna','aa','check']) byId(id).disabled = !edited;
  byId('rna').value = byId('aa').value = '';
  byId('feedback').textContent = '';
};
function checkPrediction() {
  const rna = byId('rna').value, aa = byId('aa').value;
  if (!rna || !aa) return 'Wähle zuerst ein mRNA-Codon und eine Aminosäure.';
  if (rna !== 'CAC') return 'Lies den oberen DNA-Strang in 5′→3′-Richtung. In der mRNA steht U überall dort, wo die codierende DNA ein T enthält.';
  if (aa !== 'Histidin') return 'CAC stimmt. Schau in der Ablesehilfe nach, welche Aminosäure zu diesem Codon gehört.';
  return 'Richtig. In Form B führt CAC zu Histidin. Aus Thr–Tyr–Gly wird Thr–His–Gly. Erst neu gebildete und gereifte Proteinmoleküle tragen den veränderten Chromophor.';
}
byId('check').onclick = () => { byId('feedback').textContent = checkPrediction(); };
for (const id of ['rna','aa']) byId(id).onchange = () => {byId('feedback').textContent = '';};
byId('whole').textContent = 'Codierende DNA · 5′ → 3′ · einschließlich Stoppcodon\n'+reporter.dna.match(/.{1,60}/g).join('\n')+'\n\nProtein A · 239 Aminosäuren\n'+reporter.sequence.match(/.{1,60}/g).join('\n');

function detector(id, active) {
  byId(id).className = 'lamp'+(active ? ' '+id : '');
  byId(id === 'green' ? 'gs' : 'bs').textContent = active === null ? '–' : (active ? 'Signal' : 'kein Signal');
}
function prepareCell() {
  const n = Number(byId('copies').value);
  byId('copyLabel').textContent = ['Genkopien A + A','Genkopien A + B','Genkopien B + B'][n];
  detector('green',null); detector('blue',null);
  byId('signal').textContent = 'Vor der Messung: In welchen Kanälen erwartest du ein Signal?';
}
byId('copies').onchange = prepareCell;
byId('measure').onclick = () => {
  const n = Number(byId('copies').value);
  detector('green',n < 2); detector('blue',n > 0);
  byId('signal').textContent = ['Beide Genkopien liefern grünes Protein. Im Diagramm liegt die Zelle unten rechts.',
    'Eine Kopie liefert grünes, die andere blaues Protein. Beide Detektoren sprechen an. Die Zelle liegt oben rechts.',
    'Beide Kopien liefern blaues Protein. Nach Abbau des alten grünen Proteins liegt die Zelle oben links.'][n];
};
prepareCell();
