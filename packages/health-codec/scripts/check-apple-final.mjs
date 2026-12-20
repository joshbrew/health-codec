import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/apple-final-audit.json"),
  apple = await read("packages/health-codec/evidence/audits/apple-haptics-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "source-implemented");
assert.equal(a.selectedSourceBaselineComplete, true);
assert.equal(a.nativeCompiled, false);
assert.equal(a.physicalApple, false);
assert.equal(a.validation.focusedTests, 22);
assert.equal(a.validation.totalAppleTests, 163);
assert.equal(a.validation.commonFactoryBindings, 316);
assert.deepEqual(
  a.source,
  await read(
    "packages/health-codec/src/integrations/apple-haptics/final-source.json",
  ),
);
for (const [p, h] of Object.entries({
  ...a.runtimeContractHashes,
  ...a.sourceManifestHashes,
  ...a.source.ownedSourceHashes,
}))
  assert.equal(
    createHash("sha256")
      .update(await readFile(new URL(p, root)))
      .digest("hex"),
    h,
    p,
  );
for (const p of a.implementationRefs) await stat(new URL(p, root));
for (const p of [a.validation.browser, a.validation.installed.proof]) {
  for (const k of [
    "fixtureOnly",
    "noSetupOutput",
    "setupSignalValidation",
    "operationSignalValidation",
    "callbacksSnapshotted",
    "asyncCallbackErrorsIsolated",
    "malformedCloseQuarantined",
    "canonicalCoreControllerError",
  ])
    assert.equal(p[k], true, k);
  assert.equal(p.nativeApple, false);
  assert.equal(p.optionalBackendInstalled, false);
  assert.equal(p.routes.length, 5);
}
assert.equal(a.validation.installed.offlineTarballInstall, "passed");
assert.deepEqual(a.validation.installed.installedPackages, ["health-codec"]);
assert.equal(a.validation.installed.optionalBackendsInstalled, false);
assert.equal(a.validation.installed.workspaceLinks, false);
assert.equal(a.validation.installed.proof.strictInstalledDeclarations, true);
assert.equal(a.validation.sourceArchive.sourceOnly, true);
assert.equal(a.validation.sourceArchive.compiled, false);
assert.equal(Object.keys(a.validation.bundles).length, 5);
for (const bundle of Object.values(a.validation.bundles)) {
  for (const k of ["appleSDK", "nativePackage", "otherIntegrations", "node"])
    assert.equal(bundle[k], false, k);
  assert.ok(bundle.bytes < 45000);
}
assert.equal(a.source.nativeTestCases, 4);
assert.equal(a.source.nativeTestsExecuted, false);
for (const c of [
  "sharedCloseReceipt",
  "stopFailureQuarantine",
  "oneShotFactoryPrevalidation",
  "nativePlayerShutdownFence",
  "documentGenerationFence",
  "exactStaleSessionCleanup",
  "signalValidationBeforeNativeWork",
  "asyncCallbackErrorIsolation",
  "malformedCloseQuarantine",
  "concreteCapabilityTypeInference",
])
  assert.equal(a.source.contract[c], true, c);
assert.equal(apple.status, "implemented");
assert.equal(apple.selectedBaselineComplete, true);
assert.equal(apple.validation.affectedTests, 163);
assert.deepEqual(apple.finalReview, a);
assert.deepEqual(parent.appleHaptics, apple);
assert.ok(parent.completedPlatformRoutes >= 5);
assert.equal(
  apple.workItems.find((w) => w.id === "apple-final-review").status,
  "implemented",
);
for (const inc of parent.increments.slice(0, 2))
  assert.equal(
    inc.substeps.find((s) => s.id === "apple-haptics").status,
    "implemented",
  );
for (const name of [
  "health-codec-integration-backlog",
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + name + ".json")).browser_haptics_work,
    parent,
  );
console.log(
  JSON.stringify({
    priority: 10,
    target: "Apple final review",
    status: "source-implemented",
    nativeCompiled: false,
    physicalApple: false,
    focusedTests: 22,
    totalAppleTests: 163,
    platformRoutes: parent.completedPlatformRoutes + "/8",
    next: parent.next,
  }),
);
