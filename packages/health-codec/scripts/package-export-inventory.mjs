import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

export const boundaryPackages = Object.freeze(['health-codec', 'health-codec-node', 'health-codec-zepp']);
export const declarationResolutionModes = Object.freeze(['NodeNext', 'Bundler']);

export function isBoundaryImport(target) {
  return typeof target?.import === 'string' && !target.import.includes('/workers/');
}

/** Enumerate concrete targets, including declaration and worker files. */
export function packageExportTargets(exports) {
  const targets = [];
  for (const [subpath, conditions] of Object.entries(exports)) {
    assert.ok(!subpath.includes('*'), `Wildcard export requires its own package check: ${subpath}`);
    assert.ok(conditions && typeof conditions === 'object' && !Array.isArray(conditions), `Expected a condition map for ${subpath}`);
    for (const [condition, target] of Object.entries(conditions)) {
      assert.equal(typeof target, 'string', `Expected a concrete target for ${subpath} (${condition})`);
      const path = target.slice(2);
      assert.ok(target.startsWith('./') && !/[\\%*?#:]/.test(path) &&
        path.split('/').every(segment => segment && segment !== '.' && segment !== '..'),
      `Invalid package target for ${subpath} (${condition}): ${target}`);
      targets.push({ subpath, condition, path });
    }
  }
  return targets;
}

/** npm's pack file list uses package-relative paths without a leading './'. */
export function checkPackedExportTargets(name, exports, packedFiles) {
  const files = new Set(packedFiles.map(file => file.path));
  const targets = packageExportTargets(exports);
  for (const { subpath, condition, path } of targets) {
    assert.ok(files.has(path), `${name} export ${subpath} (${condition}) is missing from its tarball: ${path}`);
  }
  return targets;
}

/** Ignore JSON formatting and subpath order. Keep the order of conditions within each export. */
export function packageExportInventory(exports) {
  const entries = Object.keys(exports).sort().map(key => [key, exports[key]]);
  return {
    exports: entries.length,
    inertImports: entries.filter(([, target]) => isBoundaryImport(target)).length,
    sha256: createHash('sha256').update(JSON.stringify(entries)).digest('hex'),
  };
}
