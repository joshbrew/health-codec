import { assertPriorityReached } from './assert-priority-reached.mjs';
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/mindray-a-series-step1-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.ventilator_work,
  c = a.contract,
  v = a.validation,
  pkg = await read("package.json", core);
assert.equal(a.completedSteps, 1);
assert.equal(a.totalSteps, 3);
assert.equal(a.currentStep, 2);
assert.equal(a.sourceAuditImplemented, true);
assert.equal(a.passiveCodecImplemented, true);
assert.equal(a.commonDeviceImplemented, false);
assert.equal(a.liveTransportImplemented, false);
assert.equal(a.selectedBaselineComplete, false);
assert.deepEqual(
  a.increments.map((i) => i.status),
  ["implemented", "in_progress", "queued"],
);
assert.equal(a.newPublicImports, 1);
assert.equal(a.newRuntimeDependencies, 0);
assert.equal(c.profile, "a-series-dsp-03.03.00");
assert.equal(c.crcPolynomial, 0x1021);
assert.equal(c.crcReflectedPolynomial, 0x8408);
assert.equal(c.crcInitial, 0);
assert.equal(c.crcFinalXor, 0);
assert.equal(c.crcCheck123456789, 0x2189);
assert.equal(c.crcTextCharacters, 4);
assert.equal(c.framingOverheadBytes, 7);
assert.equal(c.maxPayloadBytes, 16777212);
assert.equal(c.serialPayloadInterpretation, "opaque");
assert.equal(c.ethernetSerialCrcSuffix, false);
assert.equal(c.automaticIoOrAck, false);
assert.equal(c.profileDetectsModel, false);
assert.equal(c.serialDefaults.baudRate, 115200);
const source = a.sourceReview.manufacturerGuide;
assert.equal(
  source.sha256,
  "8b62be1e9707df50c950212a05898e053fe9eb9e5142212879a0c68bebb64990",
);
assert.equal(source.bodySoftware, "03.03.00");
assert.equal(source.document, "046-012418-00(3.0)");
assert.equal(source.fullRead, false);
assert.equal(source.manufacturerCodeOrTableCopied, false);
assert.equal(source.manufacturerManualRedistributed, false);
assert.deepEqual(source.visualPages1Based, [11, 23, 49, 50]);
assert.equal(v.newCoreTests, 16);
assert.equal(v.coreTests, 121);
assert.equal(v.nodeTests, 32);
assert.equal(v.totalFocusedTests, 153);
assert.equal(v.strictPublicCoreAndNodeHints, true);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.independentEncoding.twoByteInputs, 65536);
assert.equal(v.independentEncoding.wireVectors, 256);
assert.equal(
  v.independentEncoding.crcSha256,
  "ed3a0b02921489641595bdf49a777194ea719aefcdef504f7fed3b1061386101",
);
assert.equal(v.independentEncoding.vendorRuntimeExecuted, false);
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
assert.equal(v.actualBrowserWorker.zeroSeededCrc, true);
assert.equal(v.actualBrowserWorker.corruptionRejected, true);
assert.equal(v.actualBrowserWorker.deviceOpened, false);
const install = v.isolatedCoreInstall;
assert.equal(install.offlineTarballInstall, "passed");
assert.deepEqual(install.installedPackages, ["health-codec"]);
assert.equal(install.workspaceLinks, false);
assert.equal(install.optionalBackendsInstalled, false);
assert.equal(install.proof.serialCrcSuffix, true);
assert.equal(install.proof.ownedNativeViews, true);
assert.equal(install.proof.deviceOpened, false);
// Historical step1 evidence remains fixed as later increments advance the live queue.
if (w.audit === "packages/health-codec/evidence/audits/mindray-a-series-step1-audit.json") {
  assert.equal(w.scope, a.scope);
  assert.equal(
    w.audit,
    "packages/health-codec/evidence/audits/mindray-a-series-step1-audit.json",
  );
  assert.deepEqual(w.validation, v);
  assert.deepEqual(w.increments, a.increments);
  assert.deepEqual(w.remaining, a.remaining);
  assert.equal(w.next, a.next);
} else {
  assert.equal(
    w.step1Audit,
    "packages/health-codec/evidence/audits/mindray-a-series-step1-audit.json",
  );
  assert.equal(w.sourceAuditImplemented, true);
  assert.equal(w.passiveCodecImplemented, true);
}
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + n + ".json")).ventilator_work, w);
const p = b.priority_plan.priorities.find((p) => p.number === 9),
  target = p.targets.find((t) => t.id === "ventilators");
if (!w.selectedBaselineComplete)
  assertPriorityReached(b.priority_plan, 9);
if (!w.selectedBaselineComplete)
  assert.equal(b.priority_plan.active_target, "ventilators");
assert.equal(
  target.status,
  w.selectedBaselineComplete ? "implemented" : "in_progress",
);
// Later selected increments can advance;the historical source/framing evidence remains fixed above.
assert.deepEqual(target.increments[0], a.increments[0]);
assert.equal(target.increments[1].id, a.increments[1].id);
assert.ok(["in_progress", "implemented"].includes(target.increments[1].status));
assert.equal(
  p.targets.find((t) => t.id === "bedside-monitors").status,
  "partial_gated",
);
assert.ok(pkg.exports["./clinical/mindray-a-series"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const f of ["docs/clinical/MINDRAY-A-SERIES.md", "evidence/audits/mindray-a-series-step1-audit.json"])
  assert.ok(pkg.files.includes(f));
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    priority: 9,
    activeTarget: "ventilator/anesthesia observations",
    selectedBaseline: "Mindray A-Series DSP03.03.00",
    step: "1/3",
    evidence: "historical-step1",
    serialFraming: "implemented",
    deviceHandle: false,
    focusedChecks: 153,
    independentCrcInputs: 65536,
    next: "typed message semantics and authorized common/native feeds",
    physicalHardware: false,
    optionalBackends: 0,
  }),
);
