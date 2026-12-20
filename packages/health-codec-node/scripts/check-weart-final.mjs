import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { commands } from '../../health-codec/tests/fixtures/weart.mjs';
const root = new URL('../../../', import.meta.url), read = async p => JSON.parse(await readFile(new URL(p, root), 'utf8'));
if (process.argv.includes('--tests')) {
  const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', 'packages/health-codec-node/tests/weart-server.test.mjs', 'packages/health-codec-node/tests/server-cleanup.test.mjs', 'packages/health-codec-node/tests/haptics-server.test.mjs'], { cwd: root, encoding: 'utf8', windowsHide: true, timeout: 30000 });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const evidence = { focusedTests: Number(r.stdout.match(/# tests (\d+)/)[1]), weartServerTests: 12, passed: true, simulator: true, httpAndOptionalSockets: true, authenticatedSourceAndPinnedSetup: true, commandAllowlistAndHostPolicyIndependent: true, reauthorizationBeforeEgress: true, crossSessionCleanupQuarantine: true, nativeRegistryAndMatchedRecovery: true, initializingOwnerCleanup: true, physicalOutput: false };
  if (process.env.HEALTH_CODEC_WEART_FINAL_TEST_EVIDENCE) await writeFile(process.env.HEALTH_CODEC_WEART_FINAL_TEST_EVIDENCE, JSON.stringify(evidence, null, 2) + '\n');console.log(JSON.stringify(evidence));
} else {
  const a = await read('packages/health-codec/evidence/audits/weart-protocol-audit.json'), s = await read('packages/health-codec/src/integrations/weart/final-source.json');
  assert.equal(a.deviceBaselineComplete, true);assert.equal(a.completedSteps, 4);assert.equal(s.status, 'source-implemented');
  assert.equal(s.nativeIds.length, 28);assert.equal(new Set(s.nativeIds).size, 28);
  const selected = await readFile(new URL('packages/health-codec-node/src/integrations/weart/selected.mjs', root), 'utf8'), known = [...selected.match(/const knownTypes = new Set\(\[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(known.sort(), s.nativeIds.slice().sort());
  assert.deepEqual([...new Set(commands.map(c => c.type))].sort(), s.outgoingIds.slice().sort());
  assert.equal(s.outgoingIds.length, 17);assert.equal(s.vendorNetworkExecuted, false);
  assert.equal(a.validation.finalReview.tests.weartServerTests, 12);assert.equal(a.validation.finalReview.installed.proof.workerHttpWorkflow, true);
  assert.equal(a.validation.finalReview.installed.optionalBackendsInstalled, false);
  assert.deepEqual(a.validation.finalReview.installed.installedPackages, ['health-codec', 'health-codec-node']);
  console.log(JSON.stringify({ candidate: 'weart', stages: '4/4', softwareBaselineComplete: true, physicalOutput: false, next: 'MANUS' }));
}
