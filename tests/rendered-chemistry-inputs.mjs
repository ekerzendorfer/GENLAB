import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { loadCore } from './load-core.mjs';

/**
 * Reconstruct the actual SmilesDrawer 2.0.1 graph around the app's layout hook.
 * No second SMILES builder or copy of the layout implementation is used.
 *
 * From the repository root:
 * SMILESDRAWER_SOURCE=/path/to/smiles-drawer/package/src \
 * GENLAB_HTML=versions/v0.1a.1/index.html \
 * node tests/rendered-chemistry-inputs.mjs | python tests/rendered_chemistry_test.py
 *
 * Requires an extracted smiles-drawer@2.0.1 package and Python RDKit.
 * The source package is a test dependency, not part of the application.
 */
if (!process.env.GENLAB_HTML || !process.env.SMILESDRAWER_SOURCE) {
  throw new Error('Set GENLAB_HTML to the app under review and SMILESDRAWER_SOURCE to smiles-drawer@2.0.1/package/src.');
}
const htmlPath = path.resolve(process.env.GENLAB_HTML);
const sourceDir = path.resolve(process.env.SMILESDRAWER_SOURCE);
const require = createRequire(import.meta.url);
const pkg = JSON.parse(fs.readFileSync(path.join(sourceDir, '../package.json'), 'utf8'));
if (pkg.name !== 'smiles-drawer' || pkg.version !== '2.0.1') {
  throw new Error(`Expected smiles-drawer@2.0.1; got ${pkg.name}@${pkg.version}.`);
}
const DrawerBase = require(path.join(sourceDir, 'DrawerBase.js'));
const Parser = require(path.join(sourceDir, 'Parser.js'));
const html = fs.readFileSync(htmlPath, 'utf8');
const layoutScript = html.match(/<script\b(?=[^>]*\bid=["']genlab-layout["'])[^>]*>([\s\S]*?)<\/script>/i);
if (!layoutScript) throw new Error('The tested app has no genlab-layout script.');
const context = vm.createContext({ performance });
vm.runInContext(layoutScript[1], context, { filename: htmlPath, timeout: 2500 });
const layout = context.GenlabLayout;
if (typeof layout?.install !== 'function') {
  throw new Error('The layout script must export GenlabLayout.install(preprocessor).');
}
const core = loadCore(htmlPath);
const sha256 = text => crypto.createHash('sha256').update(text).digest('hex');
const sequences = [
  'PPP', 'PPPPP', 'P'.repeat(8), 'P'.repeat(9), 'P'.repeat(12),
  'P'.repeat(24), 'P'.repeat(25), 'P'.repeat(26), 'P'.repeat(27),
  'P'.repeat(28), 'P'.repeat(30),
  'IT', 'IPTP', 'CPC', 'PCP', 'CPPC',
  'PICPT', 'PITCPT', 'WPPW', 'HPH', 'PPG', 'ACDEFGHIKLMNPQRSTVWY'
];

function graphData(drawer) {
  return {
    vertices: drawer.graph.vertices.map(vertex => ({
      id: vertex.id,
      element: vertex.value.element,
      drawn: vertex.value.isDrawn,
      x: vertex.position.x,
      y: vertex.position.y,
      // This flag locates the narrow wedge endpoint, as SvgWrapper does.
      // No L/R, S/R, @/@@, CIP or other configuration is exported here.
      stereo: Boolean(vertex.value.isStereoCenter),
      charge: vertex.value.bracket?.charge || 0
    })),
    edges: drawer.graph.edges.map(edge => ({
      source: edge.sourceId,
      target: edge.targetId,
      type: edge.bondType,
      wedge: edge.wedge
    }))
  };
}

function draw(smiles, applyFix) {
  const drawer = new DrawerBase({
    bondLength: 20, explicitHydrogens: false, compactDrawing: false,
    isomeric: true, experimentalSSSR: true, overlapResolutionIterations: 6
  });
  let layoutContext = null;
  if (applyFix) {
    // App and test deliberately use the same installer. Its timing relative
    // to native secondary overlaps and stereo annotation is part of the test.
    layoutContext = layout.install(drawer);
  }
  drawer.initDraw(Parser.parse(smiles), 'light', false);
  drawer.processGraph();
  return { ...graphData(drawer), layoutReport: layoutContext?.report || null };
}

const cases = sequences.map(sequence => {
  const smiles = core.buildSmiles(sequence);
  return { sequence, smiles, before: draw(smiles, false), after: draw(smiles, true) };
});
process.stdout.write(JSON.stringify({
  appPath: htmlPath,
  appSha256: sha256(html),
  layoutSha256: sha256(layoutScript[1]),
  smilesDrawerVersion: pkg.version,
  cases
}));
