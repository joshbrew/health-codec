import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { checkDatexAuditState } from "./datex-audit-state.mjs";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/datex-final-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.ge_bedside_work,
  v = a.validation,
  c = a.contract;
assert.equal(a.status, "implemented");
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.finalAuditComplete, true);
assert.equal(a.completedSteps, 3);
assert.equal(a.step3CompletedParts, 3);
assert.ok(a.step3Parts.every((p) => p.status === "implemented"));
for (const k of [
  "newPublicImports",
  "newIntegrationFolders",
  "newRuntimeDependencies",
])
  assert.equal(a[k], 0, k);
assert.equal(c.closeReceiptsFrozen, true);
assert.equal(c.lateAcquisitionReadyAndCloseMustSettle, true);
assert.equal(c.failedSetupWithForcedReceiptRetiresServerSession, true);
assert.equal(c.nativeRequestAcknowledged, false);
assert.equal(c.nativeAcquisitionStopped, false);
assert.equal(c.backgroundReads, false);
assert.equal(c.hardwareOrClinicalAcceptanceClaimed, false);
assert.equal(c.quarantineExpiryConfirmsHardwareStop, false);
assert.equal(c.serverQuarantineMs, 130000);
assert.equal(v.sustainedNativeRecords, 65537);
assert.equal(v.nativeCounterWraps, 256);
assert.equal(v.datexAndSharedApiCoreTests, 136);
assert.equal(v.nodeTests, 30);
assert.equal(v.focusedDatexApiServerTests, 166);
assert.equal(v.additionalSharedByteOwnerTests, 142);
assert.equal(v.totalFocusedTests, 308);
assert.equal(
  v.focusedDatexApiServerTests + v.additionalSharedByteOwnerTests,
  v.totalFocusedTests,
);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.strictPublicCoreAndNodeHints, true);
for (const [k, sha] of [
  [
    "independentWire",
    "7040f9de0eca95f0702f43d8e4f85336044ed42ced9c92fe39c74aed53fd2ba8",
  ],
  [
    "independentPhysiology",
    "e056540e695a5e011a3b8ad9d46fa11897bce51f0ddf2703f44c3549b777c125",
  ],
  [
    "independentRequests",
    "63ac78f77b36e5ecbd0aba1e91d863a11aee3bfb9e0eb752caecce4a17ae9457",
  ],
])
  assert.equal(v[k].sha256, sha);
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
assert.equal(v.actualBrowserWorker.nativeWindow.nativeWindowRecords, 1025);
assert.equal(v.actualBrowserWorker.nativeWindow.frozenCleanupReceipt, true);
assert.equal(v.actualBrowserWorker.serial.cleanClose, true);
assert.equal(v.actualBrowserHttpWorker.acquisitionWorkerHttp, true);
for (const [key, packages] of [
  ["isolatedCoreInstall", ["health-codec"]],
  ["isolatedCoreNodeInstall", ["health-codec", "health-codec-node"]],
]) {
  const i = v[key];
  assert.equal(i.offlineTarballInstall, "passed");
  assert.deepEqual(i.installedPackages, packages);
  assert.equal(i.workspaceLinks, false);
  assert.equal(i.optionalBackendsInstalled, false);
}
assert.equal(
  v.isolatedCoreInstall.proof.nativeWindow.nativeWindowRecords,
  1025,
);
assert.equal(v.isolatedCoreInstall.proof.serial.activeStartupAndStop, true);
const cases = v.isolatedCoreNodeInstall.proof.resourceCases;
assert.deepEqual(
  cases.map((c) => c.failure),
  ["none", "stop", "startup"],
);
assert.equal(cases[0].confirmedHandoff, true);
assert.ok(
  cases
    .slice(1)
    .every((c) => c.forcedEndpointRetained && c.crossSubjectPhysicalLease),
);
assert.equal(a.modelMatrix.length, 6);
assert.equal(a.sourceReview.fullManufacturerRecordSpecificationRead, false);
assert.equal(a.sourceReview.manufacturerCollectManual.retrieved, true);
assert.equal(a.sourceReview.manufacturerCollectManual.fullManualRead, false);
assert.equal(
  a.sourceReview.manufacturerGatewayCompatibilityPdf.retrieved,
  false,
);
assert.ok(a.remaining.length >= 3);
const target = await checkDatexAuditState(b, w, read);
assert.equal(
  target.other_model_audits.find((m) => m.id === "draeger-bedside-models")
    .status,
  b.draeger_bedside_work?.status ?? "in_progress",
);
assert.equal(
  target.other_model_audits.find((m) => m.id === "mindray-bedside-models")
    .status,
  b.mindray_bedside_work?.status ??
    (b.draeger_bedside_work?.status === "partial_gated"
      ? "in_progress"
      : "queued"),
);
assert.ok(["in_progress", "partial_gated"].includes(target.status));
assert.equal(w.scope, a.scope);
assert.deepEqual(w.validation, v);
assert.equal(w.next, a.next);
assert.deepEqual(w.remaining, a.remaining);
for (const p of a.implementationRefs) await stat(new URL(p, root));
const pkg = await read("package.json", core);
for (const f of ["docs/clinical/DATEX-AUDIT.md", "evidence/audits/datex-final-audit.json"])
  assert.ok(pkg.files.includes(f));
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
console.log(
  JSON.stringify({
    priority: 9,
    completedFamily: "GE / Datex selected legacy software baseline",
    selectedBaseline: "3/3",
    step3Parts: "3/3",
    focusedDatexApiServerTests: 166,
    sharedByteOwnerRegressions: 142,
    totalChecks: 308,
    activeFamily: target.other_model_audits.find(
      (m) => m.id === target.active_model_audit,
    )?.name,
    bedsideGroup: target.status,
    physicalHardware: false,
    optionalBackends: 0,
  }),
);
