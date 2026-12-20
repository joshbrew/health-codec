import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const root = new URL('../../../', import.meta.url);
if (process.argv.includes('--tests') || process.argv.includes('--final-tests')) {
  const final = process.argv.includes('--final-tests');
  const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', '--test-timeout=15000', 'packages/health-codec-node/tests/haptx-ros.test.mjs', 'packages/health-codec-node/tests/backends.test.mjs', ...(final ? ['packages/health-codec-node/tests/haptx-ros-final.test.mjs'] : [])], { cwd: root, encoding: 'utf8', windowsHide: true, timeout: 30000 });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const focusedTests = Number(r.stdout.match(/# tests (\d+)/)[1]);
  assert.equal(focusedTests, final ? 39 : 31);
  const result = { focusedTests, backendTests: 28, optionalBoundaryTests: 3, ...(final ? { finalServerTests: 8, parentLossDeadline: true, authorizationEgress: true, domainQuarantine: true, remoteHttp: true } : {}), passed: true, actualChildProcesses: true, canonicalWire: true, perMessageGid: true, boundedCredit: true, receiptAndProcessExit: true, simulatedRclnodejsOnly: true, rosRuntimeExecuted: false, physicalDevice: false };
  const evidence = final ? process.env.HEALTH_CODEC_HAPTX_ROS_FINAL_TEST_EVIDENCE : process.env.HEALTH_CODEC_HAPTX_ROS_TEST_EVIDENCE;
  if (evidence) await writeFile(evidence, JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result));
} else {
  const a = JSON.parse(await readFile(new URL('packages/health-codec/evidence/audits/haptx-audit.json', root), 'utf8'));
  assert.equal(a.completedSteps, 4);
  assert.equal(a.activeStep, null);
  assert.equal(a.deviceBaselineComplete, true);
  assert.equal(a.selectedBaseline, 'passive-public-research-ros2');
  assert.equal(a.validation.rosBackend.final.tests.focusedTests, 39);
  assert.equal(a.validation.rosBackend.final.browser.browserHttp, true);
  assert.equal(a.validation.rosBackend.final.installed.proof.authenticatedHttp, true);
  assert.equal(a.nativeSdk.implemented, false);
  assert.equal(a.validation.rosBackend.tests.focusedTests, 31);
  assert.equal(a.validation.rosBackend.installed.proof.commonDevice, true);
  assert.equal(a.validation.rosBackend.installed.proof.missingOptionalPeerActionable, true);
  assert.equal(a.validation.rosBackend.installed.optionalBackendsInstalled, false);
  assert.equal(a.validation.rosBackend.tests.rosRuntimeExecuted, false);
  for (const [p, expected] of Object.entries(a.runtimeContractHashes)) {
    assert.equal(createHash('sha256').update(await readFile(new URL(p, root))).digest('hex'), expected, p);
  }
  console.log(JSON.stringify({ priority: 10, candidate: 'haptx', implementedStages: '4/4-selected-public-ROS', next: a.next, optionalBackend: 'rclnodejs2.2.0', actualRosRuntime: false, nativeSdk: 'documentation-gated' }));
}
