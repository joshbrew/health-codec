import assert from 'node:assert/strict';
import {readFile, stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {assertPriorityReached} from './assert-priority-reached.mjs';

const root = new URL('../../../', import.meta.url);
const read = async path => JSON.parse(await readFile(new URL(path, root), 'utf8'));
const audit = await read('packages/health-codec/evidence/audits/wearable-haptics-audit.json');
assert.equal(audit.status, 'selected-source-review-complete');
assert.equal(audit.routes.length, 8);
assert.equal(audit.routes.filter(route => route.selectedBaselineComplete).length, 6);
assert.equal(audit.physicalOutput, false);
assert.equal(audit.vendorRuntimeExecuted, false);
assert.equal(audit.optionalBackendsInstalled, false);
assert.equal(audit.validation.newOwnershipTests, 6);
assert.equal(audit.validation.failed, 0);
assert.equal(audit.validation.skippedInReportedPasses, 0);
for (const [path, hash] of Object.entries(audit.runtimeContractHashes)) {
  assert.equal(createHash('sha256').update(await readFile(new URL(path, root))).digest('hex'), hash, path);
}
for (const route of audit.routes) {
  assert.ok(route.ownershipScope && route.runtimeGate && route.serverBoundary);
  for (const path of route.refs) await stat(new URL(path, root));
}
for (const name of ['health-codec-integration-backlog', 'device-coverage-inventory', 'device-api-progress', 'health-codec-typed-unified-progress']) {
  const progress = await read('docs/' + name + '.json');
  assert.deepEqual(progress.wearable_haptics_work.finalReview, audit, name);
  assert.equal(progress.wearable_haptics_work.completedSelectedVendorRoutes, 6);
  assert.equal(progress.wearable_haptics_work.totalCandidates, 8);
}
const backlog = await read('docs/health-codec-integration-backlog.json');
const plan = backlog.priority_plan;
assertPriorityReached(plan, 10);
const {targets} = plan.priorities.find(priority => priority.number === 10);
const target = targets.find(target => target.id === 'wearable-actuator-haptics');
assert.equal(target.status, 'partial_gated');
assert.equal(target.increments.at(-1).status, 'implemented');
if (plan.active_priority === 10) {
  const next = targets.findIndex(target => target.id === 'force-feedback-haptics');
  assert.ok(next >= 0 && targets.findIndex(target => target.id === plan.active_target) >= next);
}
const pkg = await read('packages/health-codec/package.json');
assert.ok(pkg.files.includes('docs/haptics/WEARABLE-HAPTICS.md'));
assert.ok(pkg.files.includes('evidence/audits/wearable-haptics-audit.json'));
console.log(JSON.stringify({priority: 10, reviewedRoutes: 8, selectedSoftwareBaselines: 6, vendorGated: 2,
  newOwnershipTests: 6, passed: audit.validation.passed, physicalOutput: false, next: plan.active_target}));
