import { checkDatexAuditState } from "./datex-audit-state.mjs";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/datex-step3-active-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.ge_bedside_work,
  v = a.validation,
  c = a.contract;
assert.equal(a.priority, 9);
assert.equal(a.target, "bedside-monitors");
assert.equal(a.selectedProfile, "ge-datex");
assert.equal(a.completedSteps, 2);
assert.equal(a.currentStep, 3);
assert.equal(a.step3CompletedParts, 2);
assert.equal(a.step3TotalParts, 3);
assert.deepEqual(
  a.step3Parts.map((p) => p.status),
  ["implemented", "implemented", "in_progress"],
);
for (const k of [
  "controlWireImplemented",
  "activeStartupImplemented",
  "liveTransportImplemented",
])
  assert.equal(a[k], true, k);
for (const k of [
  "newPublicImports",
  "newIntegrationFolders",
  "newRuntimeDependencies",
])
  assert.equal(a[k], 0, k);
assert.equal(c.mode, "active-host-reviewed-requests");
assert.equal(c.readiness, "host-writes-completed");
assert.equal(c.planCommandsPerPhase, 8);
assert.equal(c.maxDeclaredWaveformSamplesPerSecond, 600);
for (const k of [
  "nativeRequestAcknowledged",
  "nativeAcquisitionStopped",
  "backgroundReads",
  "implicitPrerequisiteRequests",
  "lateStopContinuationAllowed",
  "modelOrFirmwareAutoDetection",
  "measuredWaveformRateInferred",
])
  assert.equal(c[k], false, k);
assert.equal(c.extraFrameQueues, 0);
assert.equal(c.maxWaveformRequests, 1);
assert.equal(c.rawIoTrackedAfterDeadline, true);
assert.equal(c.forcedReceiptPreservedOnFailedSetup, true);
assert.equal(c.totalCleanupDefaultMs, 2000);
assert.equal(v.newDatexCoreTests, 30);
assert.equal(v.newSharedCoreTests, 1);
assert.equal(v.newNodeTests, 3);
assert.equal(v.coreTests, 126);
assert.equal(v.nodeTests, 27);
assert.equal(v.totalFocusedTests, 153);
assert.equal(v.coreTests + v.nodeTests, v.totalFocusedTests);
assert.equal(v.strictPublicCoreAndNodeHints, true);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
assert.equal(v.actualBrowserWorker.activeStartupAndStop, true);
assert.equal(v.actualBrowserWorker.exactUartSettings, true);
assert.equal(v.actualBrowserHttpWorker.acquisitionWorkerHttp, true);
for (const [key, packages] of [
  ["isolatedCoreInstall", ["health-codec"]],
  ["isolatedCoreNodeInstall", ["health-codec", "health-codec-node"]],
]) {
  const i = v[key];
  assert.equal(i.offlineTarballInstall, "passed");
  assert.deepEqual(i.installedPackages, packages);
  assert.equal(i.optionalBackendsInstalled, false);
  assert.equal(i.workspaceLinks, false);
}
assert.equal(v.isolatedCoreInstall.proof.activeStartupAndStop, true);
assert.equal(v.isolatedCoreInstall.proof.cleanClose, true);
assert.equal(v.isolatedCoreNodeInstall.proof.clean.confirmedCleanup, true);
assert.equal(
  v.isolatedCoreNodeInstall.proof.forced.forcedReceiptPreserved,
  true,
);
assert.equal(
  v.isolatedCoreNodeInstall.proof.startupFailure.failedSetupReceiptPreserved,
  true,
);
if (w.finalAuditComplete)
  assert.equal(
    w.activeAudit,
    "packages/health-codec/evidence/audits/datex-step3-active-audit.json",
  );
else {
  assert.equal(w.scope, a.scope);
  assert.deepEqual(w.validation, v);
  assert.equal(w.audit, "packages/health-codec/evidence/audits/datex-step3-active-audit.json");
}
await checkDatexAuditState(b, w, read);
for (const p of a.implementationRefs) await stat(new URL(p, root));
const pkg = await read("package.json", core);
for (const f of ["docs/clinical/DATEX-ACTIVE.md", "evidence/audits/datex-step3-active-audit.json"])
  assert.ok(pkg.files.includes(f));
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
console.log(
  JSON.stringify({
    priority: 9,
    activeFamily: "GE / Datex",
    historicalIncrement: "2/3",
    step3Parts: "2/3",
    activeCoordinator: "implemented",
    focusedChecks: 153,
    mirrors: 4,
    next: "final model/resource/long-window audit",
    physicalHardware: false,
    optionalBackends: 0,
  }),
);
