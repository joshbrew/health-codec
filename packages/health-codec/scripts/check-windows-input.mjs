import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/windows-input-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "implemented");
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.completedWorkItems, 2);
assert.equal(a.totalWorkItems, 2);
assert.equal(a.workItems[0].status, "implemented");
assert.equal(a.workItems[1].status, "implemented");
assert.deepEqual(
  a.source,
  await read(
    "packages/health-codec/src/integrations/windows-haptics/source.json",
  ),
);
for (const [p, h] of Object.entries({
  ...a.runtimeContractHashes,
  ...a.sourceManifestHashes,
}))
  assert.equal(
    createHash("sha256")
      .update(await readFile(new URL(p, root)))
      .digest("hex"),
    h,
    p,
  );
for (const p of a.implementationRefs) await stat(new URL(p, root));
assert.equal(a.validation.focusedTests, 30);
assert.equal(a.validation.commonFactoryBindings, 320);
const sdk = a.validation.sdk;
assert.equal(sdk.sdkCompiled, true);
assert.equal(sdk.sdkVersion, "10.0.28000.0");
assert.equal(sdk.sdkMethods, 11);
assert.equal(sdk.knownWaveformProperties, 19);
assert.equal(sdk.owner.ownerVectors, 40);
assert.equal(sdk.owner.realSessionAndLease, true);
assert.equal(sdk.frameworkFacadeUnificationWarning, true);
for (const k of [
  "windowsSdkRuntimeExecuted",
  "physicalOutput",
  "runtimeCompatibilityValidated",
  "optionalBackendInstalled",
  "sdkDownloaded",
  "binariesShipped",
])
  assert.equal(sdk[k], false, k);
for (const r of [a.validation.browser, a.validation.installed.proof]) {
  for (const k of [
    "fixtureOnly",
    "noSetupOutput",
    "canonicalHostIdentity",
    "nativeExtensionsRetained",
    "allFourOverloads",
    "omittedIntensityDistinctFromZero",
    "fullTimeSpanTicks",
    "signedNativeFeedbackTicks",
    "nativeBooleanFalsePreserved",
    "nativeNullsAndFutureEnum",
    "commonCommands",
    "acknowledgedCleanup",
  ])
    assert.equal(r[k], true, k);
  for (const k of [
    "windowsSdkRuntimeExecuted",
    "physicalOutput",
    "optionalBackendInstalled",
  ])
    assert.equal(r[k], false, k);
}
assert.equal(a.validation.installed.offlineTarballInstall, "passed");
assert.deepEqual(a.validation.installed.installedPackages, ["health-codec"]);
assert.equal(a.validation.installed.workspaceLinks, false);
assert.equal(a.validation.installed.optionalBackendsInstalled, false);
assert.equal(a.validation.installed.proof.strictInstalledDeclarations, true);
assert.equal(a.validation.sourceArchive.sourceOnly, true);
assert.equal(a.validation.sourceArchive.sdkIncluded, false);
assert.equal(a.validation.sourceArchive.compiledBinariesIncluded, false);
assert.ok(a.validation.bundle.bytes < 40000);
assert.equal(a.validation.bundle.modules.length, 5);
for (const k of [
  "windowsSDK",
  "nativePackage",
  "node",
  "otherIntegrations",
  "backendInstalled",
])
  assert.equal(a.validation.bundle[k], false, k);
for (const [k, v] of Object.entries(a.source.contract))
  if (typeof v === "boolean")
    assert.equal(
      v,
      ![
        "coreNativeDependency",
        "automaticReplay",
        "idlePolling",
        "completionInvented",
        
      ].includes(k),
      k,
    );
assert.deepEqual(parent.windowsHaptics, a);
assert.ok(parent.completedPlatformRoutes >= 7);
for (const inc of parent.increments.slice(0, 2))
  assert.equal(
    inc.substeps.find((s) => s.id === "windows-haptics").status,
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
const native = await read("packages/health-codec-windows-haptics/source.json");
assert.deepEqual(native.workItems, a.workItems);
for (const [p, h] of Object.entries(native.ownedSourceHashes))
  assert.equal(
    createHash("sha256")
      .update(
        await readFile(
          new URL("packages/health-codec-windows-haptics/" + p, root),
        ),
      )
      .digest("hex"),
    h,
    p,
  );
console.log(
  JSON.stringify({
    priority: 10,
    target: "Windows input haptics",
    status: "source-stage-implemented",
    windowsSteps: "2/2",
    platformRoutes: parent.completedPlatformRoutes + "/8",
    focusedTests: 30,
    nativeOwnerVectors: 40,
    sdkCompiled: true,
    windowsRuntime: false,
    next: parent.next,
  }),
);
