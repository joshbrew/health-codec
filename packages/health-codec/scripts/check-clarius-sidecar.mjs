import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url);
const read = async (p, b = core) =>
  JSON.parse(await readFile(new URL(p, b), "utf8"));
const a = await read("evidence/audits/clarius-step2-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  m = await read("src/integrations/clarius/integration.json"),
  pkg = await read("package.json");
assert.equal(a.completedSteps, 2);
assert.equal(a.totalSteps, 3);
assert.equal(a.currentStep, 3);
assert.equal(a.selectedBaselineComplete, false);
for (const key of [
  "sidecarImplemented",
  "imuImplemented",
  "tgcImplemented",
  "nativeRawImplemented",
  "commonDeviceImplemented",
])
  assert.equal(a[key], true);
for (const key of ["castLiveImplemented", "solumLiveImplemented"])
  assert.equal(a[key], false);
assert.equal(a.sourceAudit, "packages/health-codec/evidence/audits/clarius-step1-audit.json");
for (const [key, path] of [
  ["sourceManifestSha256", "source.json"],
  ["sidecarManifestSha256", "sidecar-source.json"],
])
  assert.equal(
    a.source[key],
    createHash("sha256")
      .update(await readFile(new URL("src/integrations/clarius/" + path, core)))
      .digest("hex"),
  );
const c = a.contract;
for (const key of [
  "completeNativeRecord",
  "unknownFieldsPreserved",
  "sourceTextPreserved",
  "exactIntegerTimestamps",
  "concreteSourceToolsPreserved",
  "wholeOperationDeadlines",
  "awaitedCallback",
  "oneRecordPerGetter",
  "sharedOwnedFileLifecycle",
])
  assert.equal(c[key], true);
for (const key of [
  "assumedEpoch",
  "unitConversion",
  "quaternionNormalization",
  "temperatureUnitAssumed",
  "emptyTgcFallback",
  "prefetch",
  "generalYamlLoader",
  "hardwareSdk",
])
  assert.equal(c[key], false);
assert.equal(c.cachedRecords, 0);
assert.equal(c.lazySetupBytes, 0);
assert.deepEqual(c.commonMetrics.imu, [
  "events",
  "accelerometer",
  "gyroscope",
  "magnetometer",
]);
const v = a.validation;
assert.equal(v.focusedTests, 31);
assert.equal(v.rawTests + v.sidecarTests, 31);
assert.equal(v.skipped, 0);
assert.equal(v.strictBuildAndHints, true);
assert.deepEqual(v.streamWindow, { records: 4097, cachedRecords: 0 });
assert.equal(v.manufacturerReference.manufacturerSidecars, 7);
assert.equal(v.manufacturerReference.imuRecords, 141);
assert.equal(v.manufacturerReference.tgcRecords, 37);
assert.equal(v.manufacturerReference.geometryLines, 960);
assert.equal(v.manufacturerReference.independentYamlParser, true);
assert.equal(v.manufacturerReference.referenceFilesBundled, false);
assert.equal(v.browserWorker.actualModuleWorker, true);
assert.equal(v.browserWorker.completeImuFields, true);
assert.equal(v.authenticatedGateway.authenticatedWorkerHttp, true);
assert.equal(v.authenticatedGateway.hostSourceAndUnitPolicyPinned, true);
assert.equal(v.isolatedCoreInstall.offlineTarballInstall, "passed");
assert.deepEqual(v.isolatedCoreInstall.installedPackages, ["health-codec"]);
assert.equal(v.selectedBundle.raw.rawSelectIncludesYamlParser, false);
for (const bundle of Object.values(v.selectedBundle)) {
  assert.equal(bundle.otherDeviceProfiles, false);
  assert.equal(bundle.hardwareSdk, false);
  assert.equal(bundle.yamlBackend, false);
}
assert.equal(v.physicalHardware, false);
assert.equal(v.newRuntimeDependencies, 0);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const file of [
  "docs/imaging/CLARIUS-SIDECARS.md",
  "evidence/audits/clarius-step2-audit.json",
  "src/integrations/clarius/sidecar-source.json",
])
  assert.ok(pkg.files.includes(file));
assert.ok(m.commonHandles.some((h) => h.name === "clariusSidecarDevice"));
assert.ok(m.routes.some((r) => r.sources.includes("sidecar-reader.ts")));
const current = b.clarius_work;
if (current.finalAudit)
  assert.equal(
    current.sidecarAudit,
    "packages/health-codec/evidence/audits/clarius-step2-audit.json",
  );
else if (current.receiveAudit)
  assert.equal(
    current.previousAudit,
    "packages/health-codec/evidence/audits/clarius-step2-audit.json",
  );
else assert.deepEqual(current, a);
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + n + ".json", root)).clarius_work,
    current,
  );
const candidate = b.ultrasound_candidate_audit.candidates.find(
  (c) => c.id === "clarius",
);
assert.equal(candidate.completed_steps, current.completedSteps);
assert.equal(candidate.implemented, current.selectedBaselineComplete);
assert.equal(candidate.work_ref, "clarius_work");
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    candidate: "clarius",
    steps: "2/3",
    focusedTests: 31,
    publishedSidecars: 7,
    nativeUnits: true,
    liveSdk: false,
    physicalHardware: false,
  }),
);
