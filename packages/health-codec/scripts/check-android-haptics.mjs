import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/android-haptics-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "implemented");
assert.equal(a.viewFeedbackSourceImplemented, true);
assert.equal(a.completedWorkItems, 6);
assert.equal(a.totalWorkItems, 6);
assert.equal(a.physicalAndroid, false);
assert.equal(a.androidRuntimeExecuted, false);
assert.equal(a.validation.focusedTests, 29);
assert.equal(a.validation.transportFocusedTests, 22);
assert.equal(a.validation.vibratorFocusedTests, 46);
assert.equal(a.validation.managerFocusedTests, 31);
assert.equal(a.validation.envelopeFocusedTests,37);
assert.equal(a.validation.affectedTests, 188);
assert.equal(a.validation.commonFactoryBindings, 319);
assert.deepEqual(
  a.source,
  await read(
    "packages/health-codec/src/integrations/android-haptics/source.json",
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
for (const p of [a.validation.browser, a.validation.installed.proof]) {
  for (const k of [
    "fixtureOnly",
    "inertRegistration",
    "noSetupOutput",
    "all21PublicCues",
    "nativeZeroFalseAliasPreserved",
    "commonCommands",
    "rawBridgeExtensions",
    "noStopInvented",
    "nativeEnvelopeFixture",
    "receiverDeadline",
    "nativeClocksRetained",
  ])
    assert.equal(p[k], true, k);
  assert.equal(p.nativeAndroidRuntime, false);
  assert.equal(p.physicalAndroid, false);
  assert.equal(p.optionalBackendInstalled, false);
}
assert.equal(a.validation.installed.offlineTarballInstall, "passed");
assert.deepEqual(a.validation.installed.installedPackages, ["health-codec"]);
assert.equal(a.validation.installed.optionalBackendsInstalled, false);
assert.equal(a.validation.installed.workspaceLinks, false);
assert.equal(a.validation.installed.proof.strictInstalledDeclarations, true);
const sdk = a.validation.sdk;
for (const k of ["sdkCompiled", "dexCompiled", "allSdkConstantValuesMatch"])
  assert.equal(sdk[k], true, k);
for (const k of [
  "androidRuntimeExecuted",
  "physicalAndroid",
  "gradleLibraryBuild",
])
  assert.equal(sdk[k], false, k);
assert.equal(sdk.minSdk, 26);
assert.equal(sdk.publicCueConstants, 21);
assert.equal(sdk.nativeFlagConstants, 2);
assert.equal(a.validation.sourceArchive.sourceOnly, true);
assert.equal(a.validation.sourceArchive.sdkIncluded, false);
assert.equal(a.validation.sourceArchive.compiledBinariesIncluded, false);
assert.deepEqual(
  a.validation.bundle.modules.slice().sort(),
  [
    "dist/api/index.js",
    "dist/local/haptics-owner.js",
    "dist/local/haptics-cue-session.js",
    "dist/local/android-view-feedback.js",
  ].sort(),
);
assert.ok(a.validation.bundle.bytes < 20000);
for (const k of [
  "androidSDK",
  "nativePackage",
  "otherIntegrations",
  "node",
  "capacitor",
  "ahap",
])
  assert.equal(a.validation.bundle[k], false, k);
for (const k of [
  "receiverDeadline",
  "nativeWallAndUptimeSeparate",
  "lifecycleEpochFence",
  "exactSessionCleanup",
  "nativeRequestSnapshot",
  "mandatoryNativeAuthorization",
  "injectedTransport",
  "sharedCueOwner",
])
  assert.equal(a.source.contract[k], true, k);
for (const k of [
  "physicalStop",
  "completion",
  "unsafeGlobalInterfaceInstalled",
  "automaticReplay",
  "coreNativeDependency",
])
  assert.equal(a.source.contract[k], false, k);
assert.deepEqual(parent.androidHaptics, a);
assert.ok(parent.completedPlatformRoutes >= 6);
for (const inc of parent.increments.slice(0, 2))
  assert.equal(
    inc.substeps.find((s) => s.id === "android-haptics").status,
    "implemented",
  );
assert.equal(
  a.workItems.find((w) => w.id === "native-frame-transport").status,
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
    target: "Android/Wear haptics",
    viewFeedback: "implemented",
    sdkCompiled: true,
    dexCompiled: true,
    runtimeExecuted: false,
    physicalAndroid: false,
    focusedTests: 29,
    platformRoutes: parent.completedPlatformRoutes + "/8",
    next: parent.next,
  }),
);
