/* Prepare a standalone copy of the GPL notebook for the selected GENLAB form. */
(function (root) {
  "use strict";

  function withSequence(notebookJSON, { sequence, label }) {
    if (typeof sequence !== "string" || !/^[ACDEFGHIKLMNPQRSTVWY]{1,500}$/u.test(sequence)
        || sequence.trim() !== sequence) {
      throw new Error("Das Notebook benötigt eine geprüfte Einzelkette mit 1–500 Aminosäuren.");
    }
    if (typeof label !== "string" || !label.trim() || /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/u.test(label)) {
      throw new Error("Die Sequenz benötigt einen einzeiligen Namen.");
    }
    const notebook = JSON.parse(JSON.stringify(notebookJSON));
    const inputCell = notebook.cells.find(cell => cell.id === "gpl-input" && cell.cell_type === "code");
    const marker = 'GPL_TRANSFER_B64 = ""\n';
    const markerIndex = inputCell?.source?.indexOf(marker) ?? -1;
    if (markerIndex < 0 || inputCell.source.lastIndexOf(marker) !== markerIndex) {
      throw new Error("Diese Notebook-Vorlage unterstützt die Sequenzübernahme nicht.");
    }

    // The UTF-8 bytes are opaque data in a fixed Python literal, including names with quotes or emoji.
    const bytes = new TextEncoder().encode(JSON.stringify({ sequence, label: label.trim() }));
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    inputCell.source[markerIndex] = 'GPL_TRANSFER_B64 = "' + btoa(binary) + '"\n';
    return notebook;
  }

  root.FreeNotebook = Object.freeze({ withSequence });
})(globalThis);
