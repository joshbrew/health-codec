import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, b = core) =>
    JSON.parse(await readFile(new URL(p, b), "utf8"));
const a = await read("evidence/audits/openlifu-final-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  m = await read("src/integrations/openlifu/integration.json"),
  pkg = await read("package.json"),
  s = await read("src/integrations/openlifu/exports-source.json");
assert.equal(a.status, "implemented");
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.fileImporterImplemented, true);
assert.ok(a.increments.every((i) => i.status === "implemented"));
assert.equal(a.source.sdkCommit, "85240fce9d9712a5510423ceca77741481758295");
assert.equal(
  a.source.planningCommit,
  "b344092119936e8daa2f14e37f52ea02477637bd",
);
assert.equal(
  a.source.exportManifestSha256,
  createHash("sha256")
    .update(
      await readFile(
        new URL("src/integrations/openlifu/exports-source.json", core),
      ),
    )
    .digest("hex"),
);
assert.equal(s.models.length, 19);
assert.equal(Object.keys(s.files).length, 24);
assert.equal(s.license, "Apache-2.0");
assert.equal(a.source.planningRuntimeImported, false);
const c = a.contract;
assert.equal(c.jsonKinds.length, 10);
assert.equal(c.indexKeys.length, 10);
assert.equal(c.modelFieldSets, 19);
assert.equal(c.declaredModelFields, 146);
for (const k of [
  "migrationAliases",
  "defaultsInjected",
  "nativeDatesParsed",
  "unitsConverted",
  "applicationRolesGranted",
  "automaticBinaryDecode",
  "automaticFilesystemOrNetworkAccess",
  "planningExecution",
  "actuation",
  "automaticPolling",
  "logHistory",
])
  assert.equal(c[k], false, k);
for (const k of [
  "unknownsPreserved",
  "rawTextPreserved",
  "nonfiniteTokensPreserved",
  "knownFieldsShapeChecked",
  "binaryReferencesOnly",
  "logLineEndingsPreserved",
  "documentReferenceReleasedOnClose",
])
  assert.equal(c[k], true, k);
assert.equal(c.unsafeIntegers, "bigint");
const v = a.validation;
assert.equal(v.totalFocusedTests, 50);
assert.equal(v.newExportTests, 13);
assert.equal(v.sharedJsonRegressions, 97);
assert.equal(v.sourceFieldAndRunReference.modelFieldSets, 19);
assert.equal(v.sourceFieldAndRunReference.expectedFields, 146);
assert.equal(v.sourceFieldAndRunReference.runVectors, 256);
assert.equal(v.sourceFieldAndRunReference.pureUpstreamRunClassExecuted, true);
assert.equal(v.sourceFieldAndRunReference.planningRuntimeImported, false);
assert.equal(v.strictBuildAndHints, true);
assert.equal(v.browserWorker.actualModuleWorker, true);
assert.equal(v.browserWorker.losslessIntegersAndNonfinite, true);
assert.equal(v.authenticatedGateway.authenticatedWorkerHttp, true);
assert.equal(v.authenticatedGateway.nativeBigintAndNaN, true);
assert.equal(v.isolatedCoreInstall.offlineTarballInstall, "passed");
assert.deepEqual(v.isolatedCoreInstall.installedPackages, ["health-codec"]);
assert.equal(v.isolatedCoreInstall.optionalBackendsInstalled, false);
for (const x of Object.values(v.selectedExportBundles)) {
  assert.equal(x.otherDeviceProfiles, false);
  assert.equal(x.uartClient, false);
  assert.equal(x.planningRuntime, false);
  assert.equal(x.optionalBackends, 0);
}
assert.equal(v.physicalHardware, false);
assert.deepEqual(b.openlifu_work, a);
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + n + ".json", root)).openlifu_work, a);
const candidate = b.ultrasound_candidate_audit.candidates.find(
  (c) => c.id === "openwater-openlifu",
);
assert.equal(candidate.implemented, true);
assert.equal(candidate.completed_steps, 3);
assert.equal(candidate.physical_acceptance, false);
const t = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "ultrasound-exporters");
assert.ok(
  t.implementation_refs.includes(
    "packages/health-codec/evidence/audits/openlifu-final-audit.json",
  ),
);
assert.ok(
  m.commonHandles.some(
    (h) =>
      h.name === "openLifuExportDevice" &&
      h.import === "health-codec/files/openlifu",
  ),
);
assert.equal(m.guide, "../../../docs/imaging/OPENLIFU-AUDIT.md");
assert.ok(pkg.exports["./files/openlifu"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    candidate: "openwater-openlifu",
    steps: "3/3",
    selectedBaselineComplete: true,
    nativeJsonKinds: 10,
    modelFields: 146,
    focusedTests: 50,
    sharedJsonRegressions: 97,
    next: "clarius",
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
