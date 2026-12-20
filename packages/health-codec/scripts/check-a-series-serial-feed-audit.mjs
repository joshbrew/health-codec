import { assertPriorityReached } from './assert-priority-reached.mjs';
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read(
    "packages/health-codec/evidence/audits/mindray-a-series-serial-feed-audit.json",
  ),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.ventilator_work,
  v = a.validation,
  c = a.contract;
assert.equal(a.completedSteps, 2);
assert.equal(a.totalSteps, 3);
assert.equal(a.currentStep, 3);
assert.equal(a.selectedBaselineComplete, false);
assert.equal(a.rawSerialFeedImplemented, true);
assert.equal(a.ethernetFeedImplemented, true);
assert.equal(a.step2PartImplemented, true);
assert.deepEqual(
  a.increments.map((s) => s.status),
  ["implemented", "implemented", "in_progress"],
);
assert.deepEqual(
  a.increments[1].substeps.map((s) => s.status),
  ["implemented", "implemented", "implemented"],
);
assert.deepEqual(
  a.increments[1].substeps[2].substeps.map((s) => s.status),
  ["implemented", "implemented"],
);
assert.equal(c.serialPortOwner, "health-codec/local/byte-session");
assert.deepEqual(c.serialCommonGetters, ["events"]);
for (const key of [
  "serialWrites",
  "serialMeasurementSemantics",
  "serialSyntheticEof",
  "serialSuccessorPredecode",
  "serialFrameQueue",
  "serialNativeAcquisitionStopped",
])
  assert.equal(c[key], false);
assert.equal(c.serialPayloadOpaque, true);
assert.equal(c.startupReceiptOnError, true);
assert.equal(v.newCoreTests, 19);
assert.equal(v.sharedRegressionTests, 64);
assert.equal(v.coreTests, 257);
assert.equal(v.nodeTests, 41);
assert.equal(v.totalFocusedTests, 298);
assert.equal(v.skipped, 0);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
for (const key of [
  "strictPublicCoreAndNodeHints",
  "canonicalCrossIntegrationPortLease",
  "wholeReadDeadline",
  "idleAbortReleasesBuffers",
  "forcedLateIoQuarantined",
  "startupCloseReceiptPreserved",
  "readOnlyWebSerialAdapter",
  "zeroSerialWrites",
])
  assert.equal(v[key], true);
const proof = (p) => {
  for (const key of [
    "commonEvents",
    "opaquePayload",
    "coalescedSingleRead",
    "awaitedCallback",
    "zeroWrites",
    "cleanupReceipt",
  ])
    assert.equal(p.serialFeed[key], true);
  assert.equal(p.serialFeed.physicalHardware, false);
  assert.equal(p.deviceOpened, false);
};
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
proof(v.actualBrowserWorker);
assert.equal(v.isolatedCoreInstall.offlineTarballInstall, "passed");
assert.deepEqual(v.isolatedCoreInstall.installedPackages, ["health-codec"]);
assert.equal(v.isolatedCoreInstall.optionalBackendsInstalled, false);
assert.equal(v.isolatedCoreInstall.workspaceLinks, false);
proof(v.isolatedCoreInstall.proof);
if (
  w.audit === "packages/health-codec/evidence/audits/mindray-a-series-serial-feed-audit.json"
) {
  for (const key of [
    "scope",
    "completedSteps",
    "currentStep",
    "increments",
    "validation",
    "remaining",
    "next",
    "ethernetFeedAudit",
    "rawSerialFeedImplemented",
    "step2PartImplemented",
  ])
    assert.deepEqual(w[key], a[key]);
} else {
  assert.equal(
    w.serialFeedAudit,
    "packages/health-codec/evidence/audits/mindray-a-series-serial-feed-audit.json",
  );
  assert.equal(w.rawSerialFeedImplemented, true);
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
if (!w.selectedBaselineComplete)
  assert.deepEqual(target.increments, a.increments);
else assert.deepEqual(target.increments.slice(0, 2), a.increments.slice(0, 2));
if (!w.selectedBaselineComplete)
  assertPriorityReached(b.priority_plan, 9);
if (!w.selectedBaselineComplete)
  assert.equal(b.priority_plan.active_target, "ventilators");
for (const p of a.implementationRefs) await stat(new URL(p, root));
const pkg = await read("packages/health-codec/package.json");
assert.ok(pkg.files.includes("evidence/audits/mindray-a-series-serial-feed-audit.json"));
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
console.log(
  JSON.stringify({
    priority: 9,
    selectedBaseline: "A-Series",
    steps: "2/3",
    evidence: "historical-step2c-serial",
    serialRawFeed: "implemented",
    focusedChecks: 298,
    next: "final model/resource/lifecycle audit",
    physicalHardware: false,
    optionalBackends: 0,
  }),
);
