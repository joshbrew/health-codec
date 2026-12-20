import { checkDatexAuditState } from "./datex-audit-state.mjs";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/datex-step2-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.ge_bedside_work,
  v = a.validation;
assert.equal(a.completedSteps, 2);
assert.equal(a.currentStep, 3);
assert.equal(a.commonDeviceImplemented, true);
assert.equal(a.authorizedFeedImplemented, true);
assert.equal(a.activeStartupImplemented, false);
assert.equal(a.liveTransportImplemented, false);
assert.equal(a.newRuntimeDependencies, 0);
assert.equal(a.newPublicImports, 0);
assert.equal(a.contract.physiologicalEnvelopeBytes, 278);
assert.equal(a.contract.physiologicalPayloadBytes, 270);
assert.deepEqual(a.contract.classFooterBits, [8, 11]);
assert.deepEqual(a.contract.legacyClasses, ["basic", "ext1", "ext2", "ext3"]);
for (const k of [
  "canonicalApi",
  "canonicalByteOwner",
  "canonicalPullDevice",
  "oneDemandCursor",
  "nativePerRecordClock",
  "unknownClassBodyPreserved",
])
  assert.equal(a.contract[k], true, k);
for (const k of [
  "extraFrameQueue",
  "backgroundPolling",
  "automaticWrites",
  "nativeAcquisitionStopped",
  "unitsOrValidityInferred",
])
  assert.equal(a.contract[k], false, k);
assert.equal(v.newCoreTests, 25);
assert.equal(v.newHttpTests, 1);
assert.equal(v.coreTests, 61);
assert.equal(v.nodeTests, 4);
assert.equal(v.totalFocusedTests, 65);
assert.equal(v.strictPublicCoreAndNodeHints, true);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
const r = v.independentPhysiologyReference;
assert.equal(r.independentPackets, 64);
assert.equal(r.physiologicalSubrecords, 256);
assert.equal(r.fieldAssertions, 15296);
assert.equal(r.rawViewAssertions, 3136);
assert.equal(r.referenceRuntimeExecuted, false);
assert.equal(
  r.sha256,
  "e056540e695a5e011a3b8ad9d46fa11897bce51f0ddf2703f44c3549b777c125",
);
assert.equal(v.independentWaveformReference.signedWords, 65536);
for (const proof of [v.actualBrowserWorker, v.actualBrowserWorkerHttp])
  assert.equal(proof.actualModuleWorker, true);
assert.equal(v.actualBrowserWorker.oneRead, true);
assert.equal(v.actualBrowserWorker.profileNoPull, true);
assert.equal(v.actualBrowserWorker.confirmedCleanup, true);
assert.equal(v.actualBrowserWorkerHttp.acquisitionWorkerHttp, true);
assert.equal(v.actualBrowserWorkerHttp.hostPinnedSource, true);
const i = v.isolatedCoreNodeInstall;
assert.equal(i.offlineTarballInstall, "passed");
assert.deepEqual(i.installedPackages, ["health-codec", "health-codec-node"]);
assert.equal(i.optionalBackendsInstalled, false);
assert.equal(i.workspaceLinks, false);
for (const k of [
  "authenticatedWorkerHttp",
  "hostPinnedSource",
  "typedNativeNumeric",
  "typedWaveforms",
  "nativeReferenceGraph",
  "dualNativeClocks",
  "oneCursor",
  "ungrantedWritesRejected",
  "reopen",
  "confirmedCleanup",
])
  assert.equal(i.proof[k], true, k);
if (w.controlWireImplemented)
  assert.equal(w.commonAudit, "packages/health-codec/evidence/audits/datex-step2-audit.json");
else {
  assert.equal(w.scope, a.scope);
  assert.deepEqual(w.validation, v);
}
await checkDatexAuditState(b, w, read);
for (const p of a.implementationRefs) await stat(new URL(p, root));
const pkg = await read("package.json", core);
for (const f of ["docs/clinical/DATEX-COMMON.md", "evidence/audits/datex-step2-audit.json"])
  assert.ok(pkg.files.includes(f));
assert.deepEqual(pkg.dependencies ?? {}, {});
console.log(
  JSON.stringify({
    priority: 9,
    activeFamily: "GE / Datex",
    historicalIncrement: "2/3",
    next: "exact model/startup and final resource audit",
    focusedChecks: 65,
    newChecks: 26,
    independentScalarFields: 15296,
    mirrors: 4,
    activeStartup: false,
    physicalHardware: false,
    optionalBackends: 0,
  }),
);
