import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { boundaryPackages, declarationResolutionModes, isBoundaryImport, packageExportInventory, packageExportTargets } from './package-export-inventory.mjs';

const core = new URL('../', import.meta.url);
const docs = new URL('../../docs/', core);
const integrations = new URL('src/integrations/', core);
const reportPath = 'packages/health-codec/evidence/reports/package-boundary-evidence.json';
const evidenceFields = new Set(['archiveBoundary', 'archiveEvidence', 'packageBoundaryEvidence', 'packageEvidence']);
const report = JSON.parse(await readFile(new URL('evidence/reports/package-boundary-evidence.json', core), 'utf8'));
assert.equal(report.installedPackages, boundaryPackages.length);
assert.equal(report.optionalBackends, 0);
assert.equal(report.implicitDownloads, 0);
for (const field of ['imports', 'httpHosts', 'explicitMissingBackendChecks']) {
  assert.ok(Number.isSafeInteger(report[field]) && report[field] > 0, `Missing package-boundary result: ${field}`);
}
assert.deepEqual(Object.keys(report.exportInventory ?? {}).sort(), boundaryPackages, 'Missing package export inventory');
assert.deepEqual(Object.keys(report.verifiedExportTargets ?? {}).sort(), boundaryPackages, 'Missing tarball export target results');
let imports = 0;
let declarationImports = 0;
const browserWorkerEntries = [];
for (const name of boundaryPackages) {
  const manifest = JSON.parse(await readFile(new URL(`../${name}/package.json`, core), 'utf8'));
  const current = packageExportInventory(manifest.exports);
  assert.deepEqual(report.exportInventory[name], current, `Package exports changed for ${name}. Refresh the report using docs/start/BACKENDS.md.`);
  const targets = packageExportTargets(manifest.exports);
  assert.equal(report.verifiedExportTargets[name], targets.length, `Package export target count changed for ${name}`);
  declarationImports += targets.filter(({ condition }) => condition === 'types').length;
  imports += current.inertImports;
  for (const [subpath, target] of Object.entries(manifest.exports)) {
    if (target.import && !isBoundaryImport(target)) browserWorkerEntries.push(name + (subpath === '.' ? '' : subpath.slice(1)));
  }
}
assert.equal(report.imports, imports);
assert.deepEqual(report.strictDeclarations, { imports: declarationImports, moduleResolution: declarationResolutionModes },
  'Missing strict installed declaration verification. Refresh the report using docs/start/BACKENDS.md.');
assert.deepEqual(report.browserWorkers?.publicEntries, browserWorkerEntries.sort(),
  'Missing installed browser worker verification. Refresh the report using docs/start/BACKENDS.md.');

let references = 0;
function checkReferences(value, file) {
  if (!value || typeof value !== 'object') return;
  for (const [key, child] of Object.entries(value)) {
    if (evidenceFields.has(key) && typeof child === 'string') {
      assert.doesNotMatch(child, /(?:^|[/\\])health-codec-boundaries-[^/\\]+[/\\]evidence\.json$/i, `${file.pathname} uses temporary package evidence`);
      if (child === reportPath) references++;
    }
    checkReferences(child, file);
  }
}

const folders = [core, docs];
for (const entry of await readdir(integrations, { withFileTypes: true })) {
  if (entry.isDirectory()) folders.push(new URL(`${entry.name}/`, integrations));
}
for (const folder of folders) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue;
    const file = new URL(entry.name, folder);
    const text = await readFile(file, 'utf8');
    if (!text.includes('health-codec-boundaries-') && !text.includes(reportPath)) continue;
    checkReferences(JSON.parse(text.replace(/^\uFEFF/, '')), file);
  }
}
assert.ok(references > 0, 'Expected references to the shared package-boundary report');
console.log(JSON.stringify({ packageBoundaryEvidence: 'checked', references }));
