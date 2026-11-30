import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

/** Load the actual application code; no duplicate translator or SMILES builder. */
export function loadCore(htmlPath = process.env.GENLAB_HTML) {
  const source = htmlPath || fileURLToPath(new URL('../versions/v0.1a/index.html', import.meta.url));
  const html = fs.readFileSync(source, 'utf8');
  const script = html.match(/<script\b(?=[^>]*\bid=["']genlab-core["'])[^>]*>([\s\S]*?)<\/script>/i);
  if (!script) throw new Error(`genlab-core script not found in ${source}`);
  const context = vm.createContext({});
  vm.runInContext(script[1], context, { filename: source, timeout: 2500 });
  if (!context.GenlabCore) throw new Error('GenlabCore is not exported');
  return context.GenlabCore;
}
