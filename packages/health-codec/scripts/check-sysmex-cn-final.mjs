import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const core = new URL("../", import.meta.url),
  root = new URL("../../../", import.meta.url),
  read = async (p, base = core) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/sysmex-cn-final-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  w = b.sysmex_cn_work,
  c = a.contract,
  v = a.validation;
assert.equal(a.status, "implemented");
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.finalAuditImplemented, true);
assert.ok(a.increments.every((i) => i.status === "implemented"));
assert.equal(c.ownDataStartupSignal, true);
assert.equal(c.inheritedStartupSignalRejected, true);
assert.equal(c.modelSpecificDemoSourceLabel, true);
assert.equal(c.returnedFramesIsolatedFromUnreadSuffix, true);
assert.equal(c.lateAcceptanceCannotAckAfterClose, true);
assert.equal(c.closedWireAndRecordScratchReleased, true);
assert.equal(c.nativeAcquisitionStopped, false);
assert.equal(c.sourceBoundary.documentRevision, "9.03");
assert.equal(c.sourceBoundary.documentBodyDate, "2025-12-08");
assert.equal(c.sourceBoundary.documentPages, 171);
assert.equal(c.sourceBoundary.all171PagesFullyAudited, false);
assert.equal(c.sourceBoundary.physicalFirmwareDetected, false);
assert.equal(c.sourceBoundary.regionDetected, false);
assert.equal(c.sourceBoundary.allModelAssurance, false);
assert.equal(v.newCoreTests, 5);
assert.equal(v.newNodeTests, 3);
assert.equal(v.coreTests, 152);
assert.equal(v.nodeTests, 29);
assert.equal(v.totalFocusedTests, 181);
assert.equal(v.skipped, 0);
assert.equal(v.strictPublicCoreAndNodeHints, true);
assert.equal(v.listenerFailedBindAbortRebind, true);
assert.equal(v.returnedFrameMutationIsolated, true);
assert.equal(v.lateAcceptanceCannotAckAfterClose, true);
assert.equal(v.forcedReceiptImmutable, true);
assert.deepEqual(v.longWindow, {
  reports: 8193,
  nativeFrames: 98316,
  hostReads: 482,
  lastHostWireEventIndex: 114700,
  sourceFrameSequenceWraps: 8193,
  wireScratchCapacityBytes: 135,
  recordScratchCapacityBytes: 128,
  closedScratchCapacityBytes: 0,
  unreadFinalEotBytes: 1,
  sourceAndReceiptClockDecreasesPreserved: true,
  historyCache: false,
  extraRead: false,
  rawSourceWrites: 0,
});
assert.equal(v.independentByteReference.independentPythonVectors, 128);
assert.equal(v.sourceTableProof.coordinateMatchedAssays, 90);
assert.equal(v.sourceTableProof.coordinateMatchedEvaluationUnits, 20);
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
for (const p of [
  v.actualBrowserWorker,
  v.isolatedCoreInstall.proof,
  v.isolatedCoreNodeInstall.proof,
]) {
  assert.equal(p.common.scratchReleased, true);
  assert.equal(p.common.startupCancellation, true);
  assert.equal(p.deviceOpened, false);
  assert.equal(p.optionalBackendsInstalled, 0);
}
assert.equal(v.isolatedCoreNodeInstall.proof.actualAcceptedTcp, true);
assert.deepEqual(v.isolatedCoreInstall.installedPackages, ["health-codec"]);
assert.deepEqual(v.isolatedCoreNodeInstall.installedPackages, [
  "health-codec",
  "health-codec-node",
]);
for (const p of [v.isolatedCoreInstall, v.isolatedCoreNodeInstall]) {
  assert.equal(p.offlineTarballInstall, "passed");
  assert.equal(p.workspaceLinks, false);
  assert.equal(p.optionalBackendsInstalled, false);
}
assert.equal(v.selectedBrowserBundle.unusedReferencesRemoved, true);
assert.equal(v.selectedBrowserBundle.unusedTransportsRemoved, true);
assert.equal(
  v.selectedBrowserBundle.selectedCommonFeed.otherDeviceProfiles,
  false,
);
assert.equal(v.selectedBrowserBundle.selectedCommonFeed.optionalBackends, 0);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.newRuntimeDependencies, 0);
assert.deepEqual(w, a);
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + n + ".json", root)).sysmex_cn_work, w);
const target = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "analyzers");
assert.equal(target.status, "implemented");
assert.equal(target.selected_baseline_complete, true);
assert.ok(target.model_groups.every((m) => m.status === "implemented"));
assert.equal(
  target.model_groups.find((m) => m.id === "sysmex-cn903").completed_steps,
  3,
);
const pkg = await read("package.json");
assert.ok(pkg.files.includes("docs/clinical/SYSMEX-CN-AUDIT.md"));
assert.ok(pkg.files.includes("evidence/audits/sysmex-cn-final-audit.json"));
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const ref of a.implementationRefs) await stat(new URL(ref, root));
console.log(
  JSON.stringify({
    profile: a.selectedProfile,
    steps: "3/3",
    focusedChecks: 181,
    longWindowReports: 8193,
    closedScratchCapacityBytes: 0,
    laboratoryAnalyzerSelectedGroups: "complete",
    activePriority: b.priority_plan.active_priority,
    activeTarget: b.priority_plan.active_target,
    optionalBackends: 0,
    physicalAcceptance: false,
  }),
);
