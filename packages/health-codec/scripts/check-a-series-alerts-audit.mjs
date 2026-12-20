import { assertPriorityReached } from './assert-priority-reached.mjs';
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import {
  mindrayAseriesCatalog,
  findMindrayAseriesTerms,
} from "../dist/clinical/mindray-a-series.js";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/mindray-a-series-alerts-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.ventilator_work,
  pkg = await read("package.json", core),
  c = a.contract,
  v = a.validation;
assert.equal(a.priority, 9);
assert.equal(a.target, "ventilators");
assert.equal(a.completedSteps, 1);
assert.equal(a.totalSteps, 3);
assert.equal(a.currentStep, 2);
assert.equal(a.step2Part, "b");
assert.equal(a.step2PartImplemented, true);
for (const key of [
  "nativeObservationsImplemented",
  "waveformSemanticsImplemented",
  "metricCatalogImplemented",
  "alertSemanticsImplemented",
  "sourceAuditImplemented",
  "passiveCodecImplemented",
])
  assert.equal(a[key], true);
for (const key of [
  "commonDeviceImplemented",
  "liveTransportImplemented",
  "selectedBaselineComplete",
])
  assert.equal(a[key], false);
assert.deepEqual(
  a.increments[1].substeps.map((s) => s.status),
  ["implemented", "implemented", "queued"],
);
assert.equal(
  a.observationAudit,
  "packages/health-codec/evidence/audits/mindray-a-series-observations-audit.json",
);
assert.deepEqual(c.messageTypes, ["ORU^R01^ORU_R01", "ORU^R40^ORU_R40"]);
assert.equal(c.alertProfileIdentifier, "IHE_PCD_ACM_001");
assert.equal(c.alertProfileOid, "1.3.6.1.4.1.19376.1.6.1.4.1");
assert.equal(c.sharedNativeProjection, true);
assert.equal(c.alertFacets, 7);
assert.equal(c.maxInactivationRepetitions, 3);
assert.equal(c.parentAlertField, "OBR-29.2 EI subcomponents");
assert.equal(c.optionalPatientAssociation, true);
for (const key of [
  "messageIdSubstitutedForAlertId",
  "crossMessageAlarmState",
  "clinicalTriggerImplementation",
  "unknownEnumMeaningInferred",
  "catalogImplicitNormalization",
  "automaticIoOrAck",
])
  assert.equal(c[key], false);
assert.equal(c.catalogAmbiguitiesPreserved, true);
assert.equal(c.catalogFunctionalTerms, 286);
assert.equal(c.catalogSourceRows, 342);
assert.equal(mindrayAseriesCatalog.length, 286);
assert.equal(
  findMindrayAseriesTerms({
    kind: "alert-event",
    identifier: "30714",
    path: "1.14.0.30714",
  }).length,
  2,
);
assert.equal(v.newCoreTests, 23);
assert.equal(v.relatedCoreTests, 141);
assert.equal(v.coreTests, 164);
assert.equal(v.nodeTests, 32);
assert.equal(v.totalFocusedTests, 196);
assert.equal(v.skipped, 0);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.strictPublicCoreAndNodeHints, true);
const source = v.sourceCatalogReference;
assert.equal(source.functionalTerms, 286);
assert.equal(source.sourceRows, 342);
assert.equal(source.independentPdfExtraction, true);
assert.equal(source.vendorRuntimeExecuted, false);
assert.equal(source.kinds.measurement, 47);
assert.equal(source.kinds.setting, 28);
assert.equal(source.kinds.waveform, 12);
assert.equal(source.kinds["threshold-source"], 40);
assert.equal(source.kinds["alert-event"], 108);
assert.equal(source.kinds["ventilation-mode-value"], 17);
const proof = (p) => {
  for (const key of [
    "nativeR40",
    "optionalPatient",
    "repeatedStates",
    "nativeCorrelation",
    "ambiguousCandidates",
  ])
    assert.equal(p.alerts[key], true);
  assert.equal(p.alerts.catalogTerms, 286);
  assert.equal(p.alerts.commonDevice, false);
  assert.equal(p.deviceOpened, false);
  assert.equal(p.observations.exactAmplitude, true);
};
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
proof(v.actualBrowserWorker);
const install = v.isolatedCoreInstall;
assert.equal(install.offlineTarballInstall, "passed");
assert.deepEqual(install.installedPackages, ["health-codec"]);
assert.equal(install.optionalBackendsInstalled, false);
assert.equal(install.workspaceLinks, false);
proof(install.proof);
assert.equal(
  a.sourceReview.manufacturerGuide.sha256,
  "8b62be1e9707df50c950212a05898e053fe9eb9e5142212879a0c68bebb64990",
);
assert.equal(
  a.sourceReview.manufacturerGuide.functionalProtocolFactsTranscribed,
  true,
);
assert.equal(
  a.sourceReview.manufacturerGuide.triggerDescriptionsRedistributed,
  false,
);
assert.equal(a.sourceReview.manufacturerGuide.fullRead, false);
if (w.audit === "packages/health-codec/evidence/audits/mindray-a-series-alerts-audit.json") {
  for (const key of [
    "scope",
    "increments",
    "validation",
    "remaining",
    "next",
    "observationAudit",
    "metricCatalogImplemented",
    "alertSemanticsImplemented",
    "step2Part",
    "step2PartImplemented",
  ])
    assert.deepEqual(w[key], a[key]);
} else {
  assert.equal(
    w.alertCatalogAudit,
    "packages/health-codec/evidence/audits/mindray-a-series-alerts-audit.json",
  );
  assert.equal(w.alertSemanticsImplemented, true);
  assert.equal(w.metricCatalogImplemented, true);
}
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + name + ".json")).ventilator_work, w);
const target = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "ventilators");
if (w.audit === "packages/health-codec/evidence/audits/mindray-a-series-alerts-audit.json")
  assert.deepEqual(target.increments, a.increments);
else
  assert.deepEqual(
    target.increments[1].substeps.slice(0, 2),
    a.increments[1].substeps.slice(0, 2),
  );
assert.equal(
  target.status,
  w.selectedBaselineComplete ? "implemented" : "in_progress",
);
if (!w.selectedBaselineComplete)
  assertPriorityReached(b.priority_plan, 9);
if (!w.selectedBaselineComplete)
  assert.equal(b.priority_plan.active_target, "ventilators");
assert.ok(pkg.files.includes("evidence/audits/mindray-a-series-alerts-audit.json"));
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    priority: 9,
    selectedBaseline: "A-Series03.03.00",
    mainSteps: "1/3",
    step2a: "implemented",
    step2b: "implemented",
    evidence: "historical-step2b",
    catalogTerms: 286,
    focusedChecks: 196,
    next: "2c authorized common/native feeds",
    physicalHardware: false,
    optionalBackends: 0,
  }),
);
