import assert from "node:assert/strict";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
import { readFile, stat } from "node:fs/promises";
import { intellivueMetadataDefinitions } from "../dist/clinical/intellivue.js";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/intellivue-step2-data-audit.json", core),
  v = a.validation;
assert.equal(a.completedSteps, 1);
assert.equal(a.currentStep, 2);
assert.equal(a.step2DataImplemented, true);
assert.equal(a.commonDeviceImplemented, false);
assert.equal(a.liveTransportImplemented, false);
assert.equal(a.newImports, 0);
assert.equal(a.newRuntimeDependencies, 0);
assert.equal(a.implicitDownloads, 0);
assert.deepEqual(
  a.step2Parts.map((p) => p.status),
  ["implemented", "in_progress", "queued"],
);
assert.equal(Object.keys(intellivueMetadataDefinitions).length, 53);
assert.equal(a.contract.decodedAttributeIds, 68);
assert.equal(v.newDataTests + v.relatedCodecTests, 32);
assert.equal(v.totalFocusedTests, 32);
assert.equal(v.strictCoreAndNodeHints, true);
assert.equal(v.physicalHardware, false);
assert.equal(v.patientCapture, false);
assert.equal(v.optionalBackendsInstalled, 0);
const ref = v.independentMetadataReference;
assert.equal(ref.syntheticPackets, 128);
assert.equal(ref.nativeAlarmEntries, 384);
assert.equal(ref.rawBytes, 19712);
assert.equal(
  ref.sha256,
  "ecc10d235c01587d32c90a00da595b807cabd6e41a4f361f6022af78b5f39c69",
);
assert.equal(ref.allScalarFieldsCompared, true);
assert.equal(ref.exactCodeUnits, true);
assert.equal(ref.synthetic, true);
assert.equal(ref.vendorCodeExecuted, false);
assert.equal(v.decimalRegressionVectors, 3072);
for (const k of [
  "actualModuleWorker",
  "metadataDefinitions",
  "alarmFields",
  "exactUtf16",
  "linkedPackets",
  "trackerFreed",
])
  assert.equal(v.actualBrowserWorker[k], true, k);
assert.equal(v.isolatedCoreInstall.offlineTarballInstall, "passed");
assert.equal(v.isolatedCoreInstall.workspaceLinks, false);
assert.equal(v.isolatedCoreInstall.optionalBackendsInstalled, false);
assert.deepEqual(v.isolatedCoreInstall.installedPackages, ["health-codec"]);
assert.equal(v.isolatedCoreInstall.proof.metadataDefinitions, 53);
for (const k of ["allMetadataLayouts", "linkedTransaction", "trackerFreed"])
  assert.equal(v.isolatedCoreInstall.proof[k], true, k);
assert.equal(a.contract.trackerDefaultTransactions, 4);
assert.equal(a.contract.trackerDefaultFrames, 64);
assert.equal(a.contract.trackerDefaultBytes, 1048576);
assert.equal(a.contract.trackerDefaultLifetimeMs, 15000);
for (const k of [
  "patientIdentityInferred",
  "alarmSeverityInferred",
  "calibrationApplied",
  "decoderHiddenTransactionCache",
  "trackerBackgroundTimer",
  "sourceClockAlignment",
  "commandsIssued",
])
  assert.equal(a.contract[k], false, k);
const b = await read("docs/health-codec-integration-backlog.json"),
  w = b.bedside_monitor_work;
assert.equal(
  w.completedSteps,
  w.selectedBaselineComplete ? 3 : w.liveTransportImplemented ? 2 : 1,
);
assert.equal(w.currentStep, w.liveTransportImplemented ? 3 : 2);
assert.equal(w.step2DataImplemented, true);
if (!w.commonDeviceImplemented) {
  assert.equal(w.scope, a.scope);
  if (!w.liveTransportImplemented) assert.deepEqual(w.step2Parts, a.step2Parts);
  assert.deepEqual(w.validation, v);
} else
  assert.equal(
    w.dataAudit,
    "packages/health-codec/evidence/audits/intellivue-step2-data-audit.json",
  );
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + name + ".json")).bedside_monitor_work,
    w,
  );
const t = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "bedside-monitors");
assertPriorityReached(b.priority_plan, 9);
assert.ok(
  t.status === "in_progress" ||
    (w.selectedBaselineComplete && t.status === "partial_gated"),
);
assert.deepEqual(
  t.increments.map((p) => p.status),
  w.liveTransportImplemented
    ? [
        "implemented",
        "implemented",
        w.selectedBaselineComplete ? "implemented" : "in_progress",
      ]
    : ["implemented", "in_progress", "queued"],
);
if (!w.commonDeviceImplemented) {
  assert.deepEqual(t.increments[1].substeps, w.step2Parts);
  assert.deepEqual(t.remaining, a.remaining);
}
for (const ref of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(ref, root));
const p = await read("package.json", core);
assert.deepEqual(p.dependencies ?? {}, {});
for (const f of ["docs/clinical/INTELLIVUE-METADATA.md", "evidence/audits/intellivue-step2-data-audit.json"])
  assert.ok(p.files.includes(f));
const guide = await readFile(new URL("docs/clinical/INTELLIVUE-METADATA.md", core), "utf8");
for (const s of [
  "Native-attribute/linked tracking",
  "68documented",
  "16new",
  "16existing",
  "128synthetic",
  "384alarm",
  "19,712",
  "Middle Name",
  "Encounter ID",
  "priority1",
])
  assert.ok(guide.includes(s), s);
console.log(
  JSON.stringify({
    priority: 9,
    selected: "IntelliVue step2 in progress",
    nativeDataAndLinkedPart: "implemented",
    attributeIds: 68,
    newTests: 16,
    relatedTests: 16,
    independentPackets: 128,
    alarmEntries: 384,
    mirrors: 4,
    commonDevice: false,
    liveTransport: false,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
