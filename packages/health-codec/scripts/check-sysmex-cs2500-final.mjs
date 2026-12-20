import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = core) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/sysmex-cs2500-final-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  w = b.sysmex_cs2500_work,
  v = a.validation,
  c = a.contract;
assert.equal(a.status, "implemented");
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.finalAuditImplemented, true);
assert.ok(a.increments.every((i) => i.status === "implemented"));
assert.equal(c.sourceBoundary.documentRegion, "US");
assert.equal(c.sourceBoundary.documentRevision, "3.01");
assert.equal(c.sourceBoundary.physicalFirmwareDetected, false);
assert.equal(c.sourceBoundary.allModelAssurance, false);
assert.deepEqual(c.startupRequest.fields, ["signal"]);
assert.equal(c.startupRequest.retargeting, false);
assert.equal(c.closedWireAndRecordScratchReleased, true);
assert.equal(c.lateAcquiredIdentityReleased, false);
assert.equal(c.hostWireEventIndexIsDeviceSequence, false);
assert.equal(c.nativeAcquisitionStopped, false);
assert.equal(v.newCoreTests, 7);
assert.equal(v.newNodeTests, 3);
assert.equal(v.coreTests, 104);
assert.equal(v.nodeTests, 23);
assert.equal(v.totalFocusedTests, 127);
assert.equal(v.skipped, 0);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.strictPublicCoreAndNodeHints, true);
assert.equal(v.throwingClosedGetterBounded, true);
assert.equal(v.listenerFailedBindAbortRebind, true);
assert.equal(v.immutableLateSocketReceipt, true);
assert.deepEqual(v.longWindow, {
  reports: 8193,
  nativeFrames: 73737,
  hostReads: 265,
  lastHostWireEventIndex: 90121,
  sourceFrameSequenceWraps: 8193,
  wireScratchCapacityBytes: 135,
  recordScratchCapacityBytes: 128,
  sourceReceiptClockDecreasesPreserved: true,
  historyCache: false,
  extraRead: false,
  rawSourceWrites: 0,
});
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
assert.equal(v.actualBrowserWorker.common.scratchReleased, true);
assert.equal(v.actualBrowserWorker.common.startupCancellation, true);
assert.equal(v.actualBrowserWorker.deviceOpened, false);
for (const [key, packages] of [
  ["isolatedCoreInstall", ["health-codec"]],
  ["isolatedCoreNodeInstall", ["health-codec", "health-codec-node"]],
]) {
  const p = v[key];
  assert.equal(p.offlineTarballInstall, "passed");
  assert.deepEqual(p.installedPackages, packages);
  assert.equal(p.workspaceLinks, false);
  assert.equal(p.optionalBackendsInstalled, false);
  assert.equal(p.proof.common.scratchReleased, true);
  assert.equal(p.proof.common.startupCancellation, true);
}
assert.equal(v.isolatedCoreNodeInstall.proof.actualAcceptedTcp, true);
assert.equal(v.selectedBrowserBundle.otherDeviceProfiles, false);
assert.equal(v.selectedBrowserBundle.optionalBackends, 0);
assert.equal(v.selectedBrowserBundle.unusedTransportsRemoved, true);
for (const key of [
  "scope",
  "status",
  "completedSteps",
  "currentStep",
  "selectedBaselineComplete",
  "finalAuditImplemented",
  "sourceAudit",
  "feedAudit",
  "increments",
  "validation",
  "remaining",
  "next",
])
  assert.deepEqual(w[key], a[key]);
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + n + ".json", root)).sysmex_cs2500_work,
    w,
  );
const t = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "analyzers");
assert.equal(
  t.model_groups.find((m) => m.id === "sysmex-cs2500-us301").status,
  "implemented",
);
assert.deepEqual(w.increments, a.increments);
const pkg = await read("package.json"),
  catalog = await read("integration-catalog.json"),
  m = await read("src/integrations/sysmex-cs2500/integration.json");
assert.equal(
  b.current_coverage.integrationFolders,
  catalog.integrations.length,
);
assert.equal(
  b.current_coverage.publicImports,
  Object.values(pkg.exports).filter(
    (e) => e.import?.endsWith(".js") && !e.import.startsWith("./dist/workers/"),
  ).length,
);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
assert.ok(pkg.files.includes("evidence/audits/sysmex-cs2500-final-audit.json"));
assert.equal(m.commonHandles[0].name, "sysmexCs2500Device");
for (const ref of a.implementationRefs) await stat(new URL(ref, root));
console.log(
  JSON.stringify({
    profile: a.selectedProfile,
    steps: "3/3",
    focusedChecks: 127,
    longWindowReports: 8193,
    closedScratchCapacityBytes: 0,
    nextModel: t.active_model_group,
    optionalBackends: 0,
    physicalAcceptance: false,
  }),
);
