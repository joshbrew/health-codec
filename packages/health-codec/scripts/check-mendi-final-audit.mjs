import assert from "node:assert/strict";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
const root = new URL("../", import.meta.url),
  workspace = new URL("../../", root),
  read = async (base, p) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read(root, "evidence/audits/mendi-final-audit.json"),
  previous = await read(root, "evidence/audits/mendi-step2-audit.json"),
  pkg = await read(root, "package.json");
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.status, "partial_gated");
assert.equal(a.adapterImplemented, true);
assert.deepEqual(a.sources, previous.sources);
assert.deepEqual(
  a.historicalEvidence.step2InstalledPackageProof,
  previous.installedPackageProof,
);
const v = a.validation;
assert.deepEqual(
  [
    v.coreCodecChecks,
    v.existingSessionChecks,
    v.newFinalRegressions,
    v.sharedGattRegressionChecks,
  ],
  [24, 23, 8, 18],
);
assert.equal(
  v.coreCodecChecks +
    v.existingSessionChecks +
    v.newFinalRegressions +
    v.sharedGattRegressionChecks +
    v.resourceProofs +
    v.actualBrowserWorkerProofs +
    v.authenticatedWorkerHttpProofs +
    v.offlineTarballChecks,
  77,
);
assert.equal(v.totalFocusedChecksThisIncrement, 77);
assert.equal(v.strictCoreAndNodeHints, true);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
const r = a.resourceProof,
  n = r.native,
  c = r.common;
assert.equal(r.syntheticStructuralGatt, true);
assert.equal(r.physicalHardware, false);
assert.equal(r.totalProcessRamBoundClaim, false);
assert.equal(r.physicalBleThroughputClaim, false);
assert.equal(r.realTimeLatencyGuarantee, false);
assert.equal(n.frames, 100000);
assert.equal(n.comparedNativeValues, 1600000);
assert.equal(n.totalRawBytes, 9100000);
assert.equal(n.rawBytesPerFrame, 91);
assert.equal(n.peakOutstandingReadings, 1);
assert.equal(n.peakRetainedAccountingBytes, 6235);
assert.equal(n.readinessWaveformReads, 0);
assert.equal(n.idleExtraGattReads, 0);
assert.equal(n.waveformPollingCalls, 0);
assert.equal(n.afterPumpOutstanding, 0);
assert.equal(n.afterPumpAccountingBytes, 0);
assert.equal(n.postStopAdditionalReadings, 0);
assert.equal(n.firstRawUnchanged, true);
assert.ok(n.eventLoopHeartbeats > 0);
assert.equal(n.close.forced, false);
assert.equal(n.close.linkClosed, true);
assert.equal(c.frames, 4096);
assert.equal(c.peakBufferedReadings, 2);
assert.equal(c.afterReturnBufferedReadings, 0);
assert.equal(c.afterReturnRetainedBytes, 0);
assert.equal(c.afterReturnNativeOutstanding, 0);
assert.equal(c.opticalEnableDisableWrites, 2);
assert.equal(c.acknowledgedUnsubscribes, 1);
assert.equal(c.postReturnAdditionalReadings, 0);
assert.equal(c.stopReceipt.opticalDisableWriteCompleted, true);
assert.equal(c.stopReceipt.nativeAcquisitionStopped, false);
assert.equal(c.close.forced, false);
assert.equal(a.browserProof.actualModuleWorker, true);
assert.equal(a.browserProof.physicalHardware, false);
assert.equal(a.httpProof.authenticatedWorkerHttp, true);
assert.equal(a.httpProof.unregisteredControlForbidden, true);
assert.equal(a.httpProof.cleanHostClose, true);
const p = a.installedPackageProof;
assert.equal(p.offlineTarballInstall, "passed");
assert.deepEqual(p.installedPackages, ["health-codec", "health-codec-node"]);
assert.equal(p.optionalBackendsInstalled, false);
assert.equal(p.workspaceLinks, false);
assert.equal(p.proof.installedCommonAndNativeSession, true);
assert.equal(p.proof.cleanClose, true);
assert.equal(p.proof.physicalHardware, false);
assert.equal(a.followups.length, 2);
for (const f of a.followups) {
  assert.equal(f.status, "access_gated");
  assert.ok(f.url && f.next_requirement);
}
for (const f of ["docs/optical/MENDI-AUDIT.md", "evidence/audits/mendi-final-audit.json"])
  assert.ok(pkg.files.includes(f));
for (const f of a.implementationRefs)
  assert.ok((await stat(new URL(f, workspace))).isFile(), f);
let hashed = 0;
if (process.argv.includes("--sources")) {
  const folder = process.argv[process.argv.indexOf("--sources") + 1];
  assert.ok(folder);
  for (const s of a.sources) {
    assert.ok(!s.file.includes(".."));
    const b = await readFile(resolve(folder, s.file));
    assert.equal(b.length, s.bytes);
    assert.equal(createHash("sha256").update(b).digest("hex"), s.sha256);
    assert.equal(s.executed, false);
    assert.equal(s.packaged, false);
    hashed++;
  }
}
let mirrors = 0;
if (process.argv.includes("--work-state")) {
  const docs = await Promise.all(
      [
        "health-codec-integration-backlog",
        "device-coverage-inventory",
        "device-api-progress",
        "health-codec-typed-unified-progress",
      ].map((p) => read(workspace, "docs/" + p + ".json")),
    ),
    w = docs[0].mendi_direct_work;
  for (const d of docs) {
    assert.deepEqual(d.mendi_direct_work, w);
    assert.deepEqual(d.moxy_direct_work, docs[0].moxy_direct_work);
  }
  assert.equal(w.completedSteps, 3);
  assert.equal(w.status, "partial_gated");
  assert.deepEqual(w.validation, v);
  assert.deepEqual(w.resourceProof, r);
  assert.deepEqual(w.installedPackageProof, p);
  const plan = docs[0].priority_plan,
    target = plan.priorities
      .find((p) => p.number === 7)
      .targets.find((t) => t.id === "mendi");
  assertPriorityReached(plan, 7);
  assert.equal(target.status, "partial_gated");
  assert.ok(target.increments.every((i) => i.status === "implemented"));
  for (const f of a.followups)
    assert.deepEqual(
      plan.access_followups.find((x) => x.id === f.id),
      f,
    );
  mirrors = docs.length;
}
console.log(
  JSON.stringify({
    selectedSteps: "3/3",
    status: a.status,
    focusedChecks: 77,
    hashedSources: hashed,
    workStateMirrors: mirrors,
    syntheticFrames: n.frames,
    commonFrames: c.frames,
    physicalHardware: false,
  }),
);
