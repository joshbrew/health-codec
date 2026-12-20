import { checkDatexAuditState } from "./datex-audit-state.mjs";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/intellivue-step1-audit.json", core),
  v = a.validation;
assert.equal(a.selectedProfile, "philips-intellivue");
assert.equal(a.completedSteps, 1);
assert.equal(a.totalSteps, 3);
assert.equal(a.passiveCodecImplemented, true);
assert.equal(a.liveTransportImplemented, false);
assert.equal(a.commonDeviceImplemented, false);
assert.equal(a.newRuntimeDependencies, 0);
assert.equal(a.implicitDownloads, 0);
assert.equal(a.contract.decodedAttributeIds.length, 13);
assert.equal(a.contract.passiveOnly, true);
assert.equal(a.contract.defaultMaxPacketBytes, 1380);
assert.equal(a.contract.defaultListItemBudget, 1024);
for (const k of [
  "nresFiniteSentinel",
  "measurementQualityFiltered",
  "waveScaleOrMasksApplied",
  "absoluteTimeUtcInferred",
  "relativeClockAligned",
  "sourceIdentityInferred",
  "commandsIssued",
  "linkedReassembly",
])
  assert.equal(a.contract[k], false, k);
assert.equal(v.focusedTests, 16);
assert.equal(v.strictCoreAndNodeHints, true);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.patientCapture, false);
assert.equal(v.physicalHardware, false);
assert.equal(v.independentReference.decimalVectors, 3072);
assert.equal(v.independentReference.all256Exponents, true);
assert.equal(v.independentReference.syntheticPacketBytes, 135);
assert.equal(v.independentReference.synthetic, true);
assert.equal(v.independentReference.vendorCodeExecuted, false);
for (const k of [
  "actualModuleWorker",
  "exactOwnedBytes",
  "sharedChildViews",
  "nativeQuality",
  "nativeUnit",
  "nativeRelativeClock",
  "invalidAbsoluteClock",
  "decimalValue",
  "nresPreserved",
  "minExponent",
  "contextHandle",
  "synthetic",
])
  assert.equal(v.actualBrowserWorker[k], true, k);
assert.equal(v.isolatedCoreInstall.offlineTarballInstall, "passed");
assert.equal(v.isolatedCoreInstall.workspaceLinks, false);
assert.equal(v.isolatedCoreInstall.optionalBackendsInstalled, false);
assert.deepEqual(v.isolatedCoreInstall.installedPackages, ["health-codec"]);
for (const k of [
  "publicImport",
  "typedRawError",
  "ownedRawBytes",
  "sharedChildViews",
  "nresPreserved",
  "minExponent",
])
  assert.equal(v.isolatedCoreInstall.proof[k], true, k);
const b = await read("docs/health-codec-integration-backlog.json"),
  w = b.bedside_monitor_work;
assert.equal(
  w.completedSteps,
  w.selectedBaselineComplete ? 3 : w.liveTransportImplemented ? 2 : 1,
);
assert.equal(w.selectedProfile, a.selectedProfile);
if (!w.step2DataImplemented) {
  assert.equal(w.scope, a.scope);
  assert.deepEqual(w.validation, v);
} else
  assert.equal(
    w.step1Audit,
    "packages/health-codec/evidence/audits/intellivue-step1-audit.json",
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
assert.ok(['in_progress','partial_gated'].includes(t.status));
assert.equal(t.selected_profile, "philips-intellivue");
assert.deepEqual(
  t.increments.map((i) => i.status),
  w.liveTransportImplemented
    ? [
        "implemented",
        "implemented",
        w.selectedBaselineComplete ? "implemented" : "in_progress",
      ]
    : ["implemented", "in_progress", "queued"],
);
if (!w.step2DataImplemented) assert.deepEqual(t.remaining, a.remaining);
assert.equal(t.other_model_audits.length, 3);
if (b.ge_bedside_work) await checkDatexAuditState(b, b.ge_bedside_work, read);
else assert.ok(t.other_model_audits.every((m) => m.status === "queued"));
for (const p of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(p, root));
const p = await read("package.json", core);
assert.deepEqual(p.dependencies ?? {}, {});
assert.ok(p.exports["./clinical/intellivue"]);
for (const f of ["docs/clinical/INTELLIVUE.md", "evidence/audits/intellivue-step1-audit.json"])
  assert.ok(p.files.includes(f));
const guide = await readFile(new URL("docs/clinical/INTELLIVUE.md", core), "utf8");
for (const s of [
  "step1/3",
  "16focused",
  "3,072",
  "opaque",
  "priority1",
  "No physiological ID",
  "step2",
])
  assert.ok(guide.includes(s), s);
console.log(
  JSON.stringify({
    priority: 9,
    historicalIntellivueStep: "1/3",
    passiveDecoder: true,
    focusedTests: 16,
    independentDecimalVectors: 3072,
    decodedAttributeIds: 13,
    otherModelAuditsQueued: t.other_model_audits.filter(
      (m) => m.status === "queued",
    ).length,
    mirrors: 4,
    liveTransport: false,
    physicalHardware: false,
    optionalBackends: 0,
  }),
);
