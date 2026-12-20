import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/android-manager-audit.json"),
  main = await read("packages/health-codec/evidence/audits/android-haptics-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "source-implemented");
assert.deepEqual(
  a.source,
  await read(
    "packages/health-codec/src/integrations/android-haptics/manager-source.json",
  ),
);
assert.equal(a.validation.focusedTests, 31);
assert.equal(a.validation.affectedTests, 128);
assert.equal(a.validation.commonFactoryBindings, 319);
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
const sdk = a.validation.sdk;
for (const k of ["sdkCompiled", "dexCompiled"]) assert.equal(sdk[k], true, k);
for (const k of [
  "androidRuntimeExecuted",
  "physicalAndroid",
  "gradleLibraryBuild",
])
  assert.equal(sdk[k], false, k);
assert.equal(sdk.jvmActuatorLeaseVectors, 10);
assert.equal(sdk.vibratorManager.minimumSdk, 31);
assert.equal(sdk.vibratorManager.publicSignatures, 8);
assert.equal(sdk.vibratorManager.managerAttributesOverloadSdk31, true);
assert.equal(sdk.vibratorManager.sharedDirectManagerLease, true);
assert.equal(sdk.vibratorManager.runtimeExecuted, false);
for (const p of [a.validation.browser, a.validation.installed.proof]) {
  for (const k of [
    "fixtureOnly",
    "inertRegistration",
    "noSetupOutput",
    "enumeratedZeroIdPreserved",
    "orderedParallelTargets",
    "allMotorsNativeShape",
    "managerAttributesSdk31",
    "nativeSupportCodesPreserved",
    "nativeZeroDurationPreserved",
    "defaultCompositeIdPreserved",
    "commonCommands",
    "concreteNativeApi",
    "stopRetainsSession",
    "cancelBeforeRelease",
    "noCompletionInvented",
    "nativeClocksSeparate",
    "canonicalActuatorError",
  ])
    assert.equal(p[k], true, k);
  for (const k of [
    "nativeAndroidRuntime",
    "physicalAndroid",
    "optionalBackendInstalled",
  ])
    assert.equal(p[k], false, k);
  assert.equal(p.directVibrator.allSelectedEffectShapes, true);
  assert.equal(p.directVibrator.cancelBeforeRelease, true);
}
assert.equal(a.validation.installed.offlineTarballInstall, "passed");
assert.deepEqual(a.validation.installed.installedPackages, ["health-codec"]);
assert.equal(a.validation.installed.optionalBackendsInstalled, false);
assert.equal(a.validation.installed.workspaceLinks, false);
assert.equal(a.validation.installed.proof.strictInstalledDeclarations, true);
assert.equal(
  a.validation.installed.proof.directVibrator.strictInstalledDeclarations,
  true,
);
assert.deepEqual(
  a.validation.bundle.modules.slice().sort(),
  [
    "dist/api/index.js",
    "dist/local/haptics-owner.js",
    "dist/local/haptics-cue-session.js",
    "dist/local/android-haptics-error.js",
    "dist/local/android-vibrator-manager.js",
  ].sort(),
);
assert.ok(a.validation.bundle.bytes < 45000);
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
  "enumeratedIdsOnly",
  "zeroIdPreserved",
  "defaultCompositeIdPreserved",
  "privateOpenedTargetSet",
  "snapshotDoesNotRebaseTargets",
  "topologyChecksBeforeAndAfterPolicy",
  "nativeSdkTopologyRaceStillPossible",
  "canonicalEffectDto",
  "canonicalPerTargetCapabilities",
  "canonicalRuntimeErrorIdentity",
  "canonicalNativeActuatorWorker",
  "sharedDirectManagerLease",
  "globalConservativeProcessScope",
  "reservedCloseSlot",
  "coalescedLifecycleSlot",
  "boundedRequestSnapshots",
  "separatePolicySnapshot",
  "admissionEpochThroughConstruction",
  "mandatoryNativeAuthorization",
  "receiverDeadline",
  "exactSessionCleanup",
  "nativeCancelBeforeRelease",
  "cancelFailureQuarantine",
  "fullNativeWorkerEscape",
])
  assert.equal(a.source.contract[k], true, k);
for (const k of [
  "completion",
  "stockViewFrameChannelSupportsActuator",
  "audioAttributesConverted",
  "coreNativeDependency",
  "automaticReplay",
  "idlePolling",
])
  assert.equal(a.source.contract[k], false, k);
assert.ok(main.completedWorkItems >= 4);
assert.equal(
  main.workItems.find((w) => w.id === "multi-vibrator").status,
  "implemented",
);
assert.deepEqual(main.manager, a);
assert.deepEqual(parent.androidHaptics, main);
assert.ok(parent.completedPlatformRoutes >= 6);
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
console.log(
  JSON.stringify({
    priority: 10,
    target: "Android multi-vibrator manager",
    status: a.status,
    focusedTests: 31,
    affectedTests: 128,
    androidSteps: "4/6",
    sdkCompiled: true,
    androidRuntime: false,
    next: parent.next,
  }),
);
