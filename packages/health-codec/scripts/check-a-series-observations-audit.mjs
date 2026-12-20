import { assertPriorityReached } from './assert-priority-reached.mjs';
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/mindray-a-series-observations-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.ventilator_work,
  pkg = await read("package.json", core);
assert.equal(a.priority, 9);
assert.equal(a.target, "ventilators");
assert.equal(a.completedSteps, 1);
assert.equal(a.totalSteps, 3);
assert.equal(a.currentStep, 2);
assert.equal(a.step2Part, "a");
assert.equal(a.step2PartImplemented, true);
for (const key of [
  "nativeObservationsImplemented",
  "waveformSemanticsImplemented",
  "sourceAuditImplemented",
  "passiveCodecImplemented",
])
  assert.equal(a[key], true);
for (const key of [
  "alertSemanticsImplemented",
  "commonDeviceImplemented",
  "liveTransportImplemented",
  "selectedBaselineComplete",
])
  assert.equal(a[key], false);
assert.equal(
  a.step1Audit,
  "packages/health-codec/evidence/audits/mindray-a-series-step1-audit.json",
);
assert.deepEqual(
  a.increments[1].substeps.map((s) => s.status),
  ["implemented", "queued", "queued"],
);
const c = a.contract,
  v = a.validation;
assert.equal(c.profile, "a-series-dsp-03.03.00");
assert.equal(c.messageType, "ORU^R01^ORU_R01");
assert.equal(c.version, "2.6");
assert.equal(c.transport, "ethernet");
assert.equal(c.typedObxFields, 20);
assert.equal(c.waveService, "CONTINUOUS WAVEFORM");
assert.equal(c.rateIdentifier, "0");
assert.equal(c.rateReferenceText, "MDC_ATTR_SAMP_RATE");
assert.equal(c.eventIdentifier, "0");
assert.equal(c.eventReferenceText, "MDC_ATTR_EVENT");
assert.equal(c.resolutionIdentifier, "2327");
assert.equal(c.invalidIdentifier, "262196");
assert.equal(c.maxSamples, 262144);
assert.equal(c.maxTotalSamples, 1048576);
assert.equal(c.genericPcdRulesUnchanged, true);
assert.equal(c.automaticIoOrAck, false);
assert.equal(c.automaticSampleClock, false);
assert.equal(c.automaticFloatConversion, false);
assert.equal(c.waveSampleIntegerAssumed, false);
assert.equal(c.serialPayloadInterpretation, "opaque");
assert.equal(v.newCoreTests, 20);
assert.equal(v.relatedCoreTests, 121);
assert.equal(v.coreTests, 141);
assert.equal(v.nodeTests, 32);
assert.equal(v.totalFocusedTests, 173);
assert.equal(v.skipped, 0);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.strictPublicCoreAndNodeHints, true);
const proof = (p) => {
  for (const key of [
    "ethernetNative",
    "blankInvalidPreserved",
    "codeZeroMetadata",
    "exactAmplitude",
    "rawByteOwnership",
  ])
    assert.equal(p.observations[key], true);
  assert.equal(p.observations.commonDevice, false);
  assert.equal(p.deviceOpened, false);
};
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
proof(v.actualBrowserWorker);
assert.equal(v.isolatedCoreInstall.offlineTarballInstall, "passed");
assert.deepEqual(v.isolatedCoreInstall.installedPackages, ["health-codec"]);
assert.equal(v.isolatedCoreInstall.workspaceLinks, false);
assert.equal(v.isolatedCoreInstall.optionalBackendsInstalled, false);
proof(v.isolatedCoreInstall.proof);
assert.equal(
  a.sourceReview.manufacturerGuide.sha256,
  "8b62be1e9707df50c950212a05898e053fe9eb9e5142212879a0c68bebb64990",
);
assert.deepEqual(
  a.sourceReview.manufacturerGuide.visualPages1Based,
  [11, 23, 33, 34, 35, 49, 50],
);
assert.equal(a.sourceReview.manufacturerGuide.fullRead, false);
if (
  w.audit === "packages/health-codec/evidence/audits/mindray-a-series-observations-audit.json"
) {
  for (const key of [
    "scope",
    "increments",
    "validation",
    "remaining",
    "next",
    "step1Audit",
    "nativeObservationsImplemented",
    "waveformSemanticsImplemented",
    "alertSemanticsImplemented",
    "step2Part",
    "step2PartImplemented",
  ])
    assert.deepEqual(w[key], a[key]);
} else {
  assert.equal(
    w.observationAudit,
    "packages/health-codec/evidence/audits/mindray-a-series-observations-audit.json",
  );
  assert.equal(w.nativeObservationsImplemented, true);
  assert.equal(w.waveformSemanticsImplemented, true);
}
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + name + ".json")).ventilator_work, w);
const t = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "ventilators");
if (
  w.audit === "packages/health-codec/evidence/audits/mindray-a-series-observations-audit.json"
)
  assert.deepEqual(t.increments, a.increments);
else assert.deepEqual(t.increments[1].substeps[0], a.increments[1].substeps[0]);
assert.equal(
  t.status,
  w.selectedBaselineComplete ? "implemented" : "in_progress",
);
if (!w.selectedBaselineComplete)
  assert.equal(b.priority_plan.active_target, "ventilators");
if (!w.selectedBaselineComplete)
  assertPriorityReached(b.priority_plan, 9);
assert.ok(pkg.files.includes("evidence/audits/mindray-a-series-observations-audit.json"));
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    priority: 9,
    selectedBaseline: "A-Series03.03.00",
    completedSteps: "1/3",
    step2a: "implemented",
    evidence: "historical-step2a",
    next: "2b alerts/catalog,2c authorized common/native feeds",
    focusedChecks: 173,
    physicalHardware: false,
    optionalBackends: 0,
  }),
);
