import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/android-envelope-audit.json"),
  main = await read("packages/health-codec/evidence/audits/android-haptics-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "source-implemented");
assert.deepEqual(
  a.source,
  await read(
    "packages/health-codec/src/integrations/android-haptics/envelope-source.json",
  ),
);
assert.equal(a.validation.focusedTests, 37);
assert.equal(a.validation.affectedTests, 165);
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
assert.equal(sdk.sdkApi, "37.2");
for (const k of ["sdkCompiled", "dexCompiled"]) assert.equal(sdk[k], true, k);
for (const k of [
  "androidRuntimeExecuted",
  "physicalAndroid",
  "gradleLibraryBuild",
])
  assert.equal(sdk[k], false, k);
assert.equal(sdk.jvmNativeNumberVectors, 12);
assert.equal(sdk.jvmActuatorLeaseVectors, 10);
assert.equal(sdk.envelopesTimeline.publicSignatures, 31);
assert.equal(sdk.envelopesTimeline.timelineMinimumSdkFull, 3700002);
assert.equal(sdk.envelopesTimeline.presetAndMinorConstants, 4);
assert.equal(sdk.envelopesTimeline.minorApiMetadataChecked, true);
for (const p of [a.validation.browser, a.validation.installed.proof]) {
  for (const k of [
    "fixtureOnly",
    "noSetupOutput",
    "minorSdk372",
    "bothEnvelopeShapes",
    "allTimelineBuilderMethods",
    "nativeRepeatingEnvelope",
    "orderedFrequencySamples",
    "nativeNaNInfinityPreserved",
    "nativeNullRangePreserved",
    "nativeNullProfilePreserved",
    "nativeDurationNanosPreserved",
    "unsupportedPresetDurationOmitted",
    "commonCommands",
    "managerTargetQueries",
    "sharedCanonicalError",
    "noCompletionInvented",
  ])
    assert.equal(p[k], true, k);
  for (const k of [
    "nativeAndroidRuntime",
    "physicalAndroid",
    "optionalBackendInstalled",
  ])
    assert.equal(p[k], false, k);
  assert.equal(p.manager.canonicalActuatorError, true);
  assert.equal(p.directVibrator.cancelBeforeRelease, true);
}
assert.equal(a.validation.installed.offlineTarballInstall, "passed");
assert.deepEqual(a.validation.installed.installedPackages, ["health-codec"]);
assert.equal(a.validation.installed.optionalBackendsInstalled, false);
assert.equal(a.validation.installed.workspaceLinks, false);
assert.equal(a.validation.installed.proof.strictInstalledDeclarations, true);
for (const [key, entry, max] of [
  ["direct", "android-vibrator", 40000],
  ["manager", "android-vibrator-manager", 45000],
]) {
  const b = a.validation.bundles[key];
  assert.deepEqual(
    b.modules.slice().sort(),
    [
      "dist/api/index.js",
      "dist/local/haptics-owner.js",
      "dist/local/haptics-cue-session.js",
      "dist/local/android-haptics-error.js",
      "dist/local/" + entry + ".js",
    ].sort(),
  );
  assert.ok(b.bytes < max);
  for (const k of [
    "androidSDK",
    "nativePackage",
    "otherIntegrations",
    "node",
    "capacitor",
  ])
    assert.equal(b[k], false, k);
}
assert.equal(a.validation.sourceArchive.sourceOnly, true);
assert.equal(a.validation.sourceArchive.sdkIncluded, false);
assert.equal(a.validation.sourceArchive.compiledBinariesIncluded, false);
for (const k of [
  "minorSdkSnapshot",
  "capabilitiesAndSnapshotsMinorConsistent",
  "canonicalEffectTree",
  "bothNativeEnvelopeBuilders",
  "nativeTimelineCopyConstructor",
  "nativeTimelinePreset",
  "nativeTimelineEnvelope",
  "nativeTimelineEventCopy",
  "nativeTimelineRepeatLast",
  "noInventedEventAccessors",
  "nativePresetSupportAndEstimatedDuration",
  "nativeDurationSecondsNanosPreserved",
  "unsupportedDurationOmitted",
  "nativeFrequencyInterpolationAndRanges",
  "nativeSparseOrderPreserved",
  "nativeNullsPreserved",
  "unsafeLongCanonicalDecimal",
  "basicExplicitZeroEnd",
  "waveformEndpointUnchanged",
  "nativeDefaultsOmitted",
  "hardwareMaxSizeNotDtoLimit",
  "noWaveformFallbackInvented",
  "basicTimelineFallbackNotSuppressed",
  "nativeTimingAndAnchoringValidation",
  "privateRequestSnapshot",
  "nativeWorker",
  "sharedActuatorLease",
  "nativeOutputAcknowledgementNotCompletion",
])
  assert.equal(a.source.contract[k], true, k);
for (const k of [
  "completion",
  "jsInterpolation",
  "jsScheduling",
  "automaticReplay",
  "coreNativeDependency",
  "stockViewFrameChannelSupportsActuator",
])
  assert.equal(a.source.contract[k], false, k);
assert.deepEqual(a.source.contract.nativeFloatMarkers, [
  "NaN",
  "Infinity",
  "-Infinity",
]);
assert.equal(a.source.sdkAcquisition.workspaceOnly, true);
assert.equal(a.source.sdkAcquisition.installedSdkReplaced, false);
assert.equal(a.source.sdkAcquisition.shipped, false);
assert.equal(main.completedWorkItems, 6);
assert.equal(
  main.workItems.find((w) => w.id === "envelopes-timeline").status,
  "implemented",
);
assert.deepEqual(main.envelopes, a);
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
    target: "Android envelope/frequency/timeline",
    status: a.status,
    focusedTests: 37,
    affectedTests: 165,
    androidSteps: "5/6",
    sdkCompiled: true,
    androidRuntime: false,
    next: parent.next,
  }),
);
