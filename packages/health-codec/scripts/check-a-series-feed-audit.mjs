import { assertPriorityReached } from './assert-priority-reached.mjs';
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/mindray-a-series-feed-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.ventilator_work,
  v = a.validation;
assert.equal(a.completedSteps, 1);
assert.equal(a.currentStep, 2);
assert.equal(a.step2Part, "c-ethernet");
assert.equal(a.step2PartImplemented, false);
assert.equal(a.ethernetFeedImplemented, true);
assert.equal(a.rawSerialFeedImplemented, false);
assert.equal(a.commonDeviceImplemented, true);
assert.equal(a.liveTransportImplemented, true);
assert.equal(a.selectedBaselineComplete, false);
assert.deepEqual(
  a.increments[1].substeps.map((s) => s.status),
  ["implemented", "implemented", "in_progress"],
);
assert.deepEqual(
  a.increments[1].substeps[2].substeps.map((s) => s.status),
  ["implemented", "queued"],
);
assert.equal(a.contract.canonicalPullPublicImport, "health-codec/api/local");
assert.equal(a.contract.explicitEof, true);
assert.equal(a.contract.readPreparseMessageReused, true);
assert.equal(a.contract.closeReceiptPreserved, true);
assert.equal(a.contract.automaticIoOrAck, false);
assert.equal(a.contract.automaticDeviceWrites, false);
assert.equal(a.contract.skippedAlertReports, false);
assert.equal(v.totalFocusedTests, 215);
assert.equal(v.coreTests, 174);
assert.equal(v.nodeTests, 41);
assert.equal(v.skipped, 0);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
for (const key of [
  "realTcp",
  "verifiedMutualTls",
  "workerHttp",
  "nativeAdoption",
  "strictPublicCoreAndNodeHints",
])
  assert.equal(v[key], true);
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
for (const key of [
  "singleCursor",
  "explicitEof",
  "rawIdentity",
  "awaitedCallback",
  "closeReceipt",
])
  assert.equal(v.actualBrowserWorker.common[key], true);
for (const [key, names] of [
  ["isolatedCoreInstall", ["health-codec"]],
  ["isolatedNodeInstall", ["health-codec", "health-codec-node"]],
]) {
  const p = v[key];
  assert.equal(p.offlineTarballInstall, "passed");
  assert.deepEqual(p.installedPackages, names);
  assert.equal(p.workspaceLinks, false);
  assert.equal(p.optionalBackendsInstalled, false);
}
assert.equal(v.isolatedNodeInstall.proof.rawIdentity, true);
assert.equal(v.isolatedNodeInstall.proof.explicitEof, true);
assert.equal(v.isolatedCoreInstall.proof.common.closeReceipt, true);
if (w.audit === "packages/health-codec/evidence/audits/mindray-a-series-feed-audit.json") {
  for (const key of [
    "scope",
    "increments",
    "validation",
    "remaining",
    "next",
    "step2Part",
    "step2PartImplemented",
    "ethernetFeedImplemented",
    "rawSerialFeedImplemented",
    "commonDeviceImplemented",
    "liveTransportImplemented",
  ])
    assert.deepEqual(w[key], a[key]);
} else {
  assert.equal(
    w.ethernetFeedAudit,
    "packages/health-codec/evidence/audits/mindray-a-series-feed-audit.json",
  );
  assert.equal(w.ethernetFeedImplemented, true);
}
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + name + ".json")).ventilator_work, w);
const target = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "ventilators");
if (w.audit === "packages/health-codec/evidence/audits/mindray-a-series-feed-audit.json")
  assert.deepEqual(target.increments, a.increments);
else
  assert.deepEqual(
    target.increments[1].substeps[2].substeps[0],
    a.increments[1].substeps[2].substeps[0],
  );
if (!w.selectedBaselineComplete)
  assertPriorityReached(b.priority_plan, 9);
if (!w.selectedBaselineComplete)
  assert.equal(b.priority_plan.active_target, "ventilators");
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    priority: 9,
    step2cEthernet: "implemented",
    evidence: "historical-step2c-ethernet",
    rawSerialFeed: "pending",
    focusedChecks: 215,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
