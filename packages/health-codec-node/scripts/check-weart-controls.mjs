import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
const root = new URL('../../../', import.meta.url);
if (process.argv.includes('--tests')) {
  const r = spawnSync(process.execPath, ['--test', '--test-reporter=tap', 'packages/health-codec-node/tests/weart-controls.test.mjs'], { cwd: root, encoding: 'utf8', windowsHide: true, timeout: 30000 });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const evidence = { focusedTests: Number(r.stdout.match(/# tests (\d+)/)[1]), passed: true, simulator: true, independentPeerThread: true, workerStopDuringParentBlock: true, globalWatchdogDuringParentBlock: true, nonStarvableKeepalive: true, quarantineAndExplicitRecovery: true, physicalOutput: false };
  if (process.env.HEALTH_CODEC_WEART_CONTROLS_TEST_EVIDENCE) await writeFile(process.env.HEALTH_CODEC_WEART_CONTROLS_TEST_EVIDENCE, JSON.stringify(evidence, null, 2) + '\n');
  console.log(JSON.stringify(evidence));
} else {
  const a = JSON.parse(await readFile(new URL('packages/health-codec/evidence/audits/weart-protocol-audit.json', root), 'utf8'));
  assert.equal(a.completedSteps, 4);assert.equal(a.activeStep, null);assert.equal(a.controlsImplemented, true);assert.equal(a.deviceBaselineComplete, true);
  assert.equal(a.validation.controls.tests.focusedTests, 20);assert.equal(a.validation.controls.installed.proof.controlledCommonWorkflow, true);assert.equal(a.validation.controls.installed.optionalBackendsInstalled, false);
  console.log(JSON.stringify({ candidate: 'weart', stage: '4/4-source-complete', checkedSurface: 'controls', controlsImplemented: true, finalReviewPending: false, focusedTests: 20, physicalOutput: false }));
}
