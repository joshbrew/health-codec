import assert from 'node:assert/strict';
import test from 'node:test';
import { checkPackedExportTargets, packageExportInventory } from '../../health-codec/scripts/package-export-inventory.mjs';

const exports = {
  '.': { types: './dist/index.d.ts', import: './dist/index.js' },
  './worker': { types: './dist/workers/example.d.ts', import: './dist/workers/example.js' },
};
const packed = ['dist/index.d.ts', 'dist/index.js', 'dist/workers/example.d.ts', 'dist/workers/example.js']
  .map(path => ({ path }));

test('packed export validation includes declarations and workers excluded from the inert import sweep', () => {
  assert.equal(packageExportInventory(exports).inertImports, 1);
  assert.equal(checkPackedExportTargets('fixture', exports, packed).length, 4);
  for (const [path, expected] of [
    ['dist/index.d.ts', /fixture export \. \(types\) is missing/],
    ['dist/workers/example.js', /fixture export \.\/worker \(import\) is missing/],
  ]) {
    assert.throws(() => checkPackedExportTargets('fixture', exports, packed.filter(file => file.path !== path)), expected);
  }
});

test('an unchanged number of packed files cannot hide an export pointing to an invalid target', () => {
  assert.throws(() => checkPackedExportTargets('fixture', {
    ...exports, './worker': { ...exports['./worker'], import: './dist/../index.js' },
  }, packed), /Invalid package target/);
});
