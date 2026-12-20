import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/android-vibrator-audit.json"),
  main = await read("packages/health-codec/evidence/audits/android-haptics-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "source-implemented");
assert.deepEqual(
  a.source,
  await read(
    "packages/health-codec/src/integrations/android-haptics/vibrator-source.json",
  ),
);
assert.equal(a.validation.focusedTests, 46);
assert.equal(a.validation.affectedTests, 97);
assert.equal(a.validation.commonFactoryBindings, 318);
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
for (const k of ["sdkCompiled", "dexCompiled"])
  assert.equal(a.validation.sdk[k], true, k);
for (const k of [
  "androidRuntimeExecuted",
  "physicalAndroid",
  "gradleLibraryBuild",
])
  assert.equal(a.validation.sdk[k], false, k);
assert.equal(a.validation.sdk.directVibrator.sdkConstants, 20);
assert.equal(a.validation.sdk.directVibrator.sdkConstantValuesMatch, true);
assert.equal(
  a.validation.sdk.directVibrator.primitiveAndDelayMinimumSdksMatch,
  true,
);
for (const p of [a.validation.browser, a.validation.installed.proof]) {
  for (const k of [
    "fixtureOnly",
    "inertRegistration",
    "noSetupOutput",
    "allSelectedEffectShapes",
    "nativeSupportCodesPreserved",
    "android30ReliabilityPreserved",
    "nativeZeroDurationPreserved",
    "commonCommands",
    "concreteNativeApi",
    "stopRetainsSession",
    "cancelBeforeRelease",
    "noCompletionInvented",
    "nativeClocksSeparate",
  ])
    assert.equal(p[k], true, k);
  for (const k of [
    "nativeAndroidRuntime",
    "physicalAndroid",
    "optionalBackendInstalled",
  ])
    assert.equal(p[k], false, k);
}
assert.equal(a.validation.installed.offlineTarballInstall, "passed");
assert.deepEqual(a.validation.installed.installedPackages, ["health-codec"]);
assert.equal(a.validation.installed.optionalBackendsInstalled, false);
assert.equal(a.validation.installed.workspaceLinks, false);
assert.equal(a.validation.installed.proof.strictInstalledDeclarations, true);
assert.deepEqual(
  a.validation.bundle.modules.slice().sort(),
  [
    "dist/api/index.js",
    "dist/local/haptics-owner.js",
    "dist/local/haptics-cue-session.js",
    "dist/local/android-vibrator.js",
    "dist/local/android-haptics-error.js",
  ].sort(),
);
assert.ok(a.validation.bundle.bytes < 40000);
for (const k of [
  "androidSDK",
  "nativePackage",
  "otherIntegrations",
  "node",
  "capacitor",
])
  assert.equal(a.validation.bundle[k], false, k);
assert.equal(a.validation.sourceArchive.sourceOnly, true);
assert.equal(a.validation.sourceArchive.sdkIncluded, false);
assert.equal(a.validation.sourceArchive.compiledBinariesIncluded, false);
for (const k of [
  "boundedRequestSnapshots",
  "separatePolicySnapshot",
  "mandatoryNativeAuthorization",
  "receiverDeadline",
  "lifecycleEpochFence",
  "exactSessionCleanup",
  "globalDirectTargetLease",
  "nativeCancelBeforeRelease",
  "cancelFailureQuarantine",
  "fullNativeWorkerEscape",
  "attributesNamespacesSeparate",
])
  assert.equal(a.source.contract[k], true, k);
for (const k of [
  "completion",
  "stockViewFrameChannelSupportsActuator",
  "coreNativeDependency",
  "automaticReplay",
  "idlePolling",
])
  assert.equal(a.source.contract[k], false, k);
assert.deepEqual(a.source.contract.effectSupportCodes, {
  unknown: 0,
  yes: 1,
  no: 2,
});
assert.equal(a.source.contract.sdk30IndividualPrimitiveResultsReliable, false);
assert.ok(main.completedWorkItems >= 3);
assert.equal(
  main.workItems.find((w) => w.id === "vibrator-effects").status,
  "implemented",
);
assert.deepEqual(main.vibrator, a);
assert.deepEqual(parent.androidHaptics, main);
assert.ok(parent.completedPlatformRoutes >= 6);
for (const n of [
  "health-codec-integration-backlog",
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + n + ".json")).browser_haptics_work,
    parent,
  );
const native = await read("packages/health-codec-android-haptics/source.json");
for (const [p, h] of Object.entries(native.ownedSourceHashes))
  assert.equal(
    createHash("sha256")
      .update(
        await readFile(
          new URL("packages/health-codec-android-haptics/" + p, root),
        ),
      )
      .digest("hex"),
    h,
    p,
  );
assert.doesNotMatch(
  await readFile(
    new URL(
      "packages/health-codec-android-haptics/src/main/AndroidManifest.xml",
      root,
    ),
    "utf8",
  ),
  /uses-permission/,
);
assert.match(
  await readFile(
    new URL(
      "packages/health-codec-android-haptics/example/vibrator/AndroidManifest.xml",
      root,
    ),
    "utf8",
  ),
  /android.permission.VIBRATE/,
);
console.log(
  JSON.stringify({
    priority: 10,
    target: "Android direct vibrator",
    status: a.status,
    focusedTests: 46,
    affectedTests: 97,
    androidSteps: "3/6",
    sdkCompiled: true,
    androidRuntime: false,
    physicalOutput: false,
    next: parent.next,
  }),
);
