import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/android-final-audit.json"),
  main = await read("packages/health-codec/evidence/audits/android-haptics-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "source-implemented");
assert.equal(main.status, "implemented");
assert.equal(main.selectedBaselineComplete, true);
assert.equal(main.completedWorkItems, 6);
assert.equal(main.workItems.length, 6);
assert.ok(main.workItems.every((w) => w.status === "implemented"));
assert.equal(a.validation.focusedTests, 23);
assert.equal(a.validation.affectedTests, 188);
assert.equal(a.validation.jsonConsumerRegressionTests, 13);
assert.equal(a.validation.commonFactoryBindings, 319);
assert.deepEqual(
  a.source,
  await read(
    "packages/health-codec/src/integrations/android-haptics/final-source.json",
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
const sdk = a.validation.sdk;
assert.equal(sdk.sdkApi, "37.2");
assert.equal(sdk.sdkCompiled, true);
assert.equal(sdk.dexCompiled, true);
for (const k of [
  "androidRuntimeExecuted",
  "physicalAndroid",
  "gradleLibraryBuild",
])
  assert.equal(sdk[k], false, k);
assert.equal(sdk.jvmJsonVectors, 23);
assert.equal(sdk.jvmOriginVectors, 14);
assert.equal(sdk.jvmActuatorLeaseVectors, 10);
assert.equal(sdk.jvmNativeNumberVectors, 12);
assert.equal(sdk.jvmWireVectors, 24);
assert.equal(sdk.jvmActuatorWorkerVectors, 8);
assert.equal(sdk.workerTestsUseIsolatedAbiShims, true);
for (const r of [a.validation.browser, a.validation.installed.proof]) {
  for (const k of [
    "fixtureOnly",
    "realMessageChannel",
    "bothActuatorProtocols",
    "noSetupOutput",
    "allEffectFamilies",
    "largeWaveform",
    "managerParallelTargets",
    "allNativeQueries",
    "nativeFloatMarkers",
    "nativeNullsAndOrder",
    "nativeDurationNanos",
    "exactNativeClose",
    "nativeHostRetained",
    "canonicalSharedTransport",
  ])
    assert.equal(r[k], true, k);
  for (const k of [
    "nativeAndroidRuntime",
    "physicalAndroid",
    "optionalBackendInstalled",
  ])
    assert.equal(r[k], false, k);
}
for (const k of [
  "desktopWindowBootstrap",
  "realTransferredMessagePort",
  "bothActuatorProtocols",
  "crossOriginIframeCannotArm",
  "largeWaveform",
  "explicitFreshNativeOffer",
  "noPlaybackReplay",
  "nativeClosureAbortsOwner",
])
  assert.equal(a.validation.window[k], true, k);
assert.equal(a.validation.installed.offlineTarballInstall, "passed");
assert.deepEqual(a.validation.installed.installedPackages, ["health-codec"]);
assert.equal(a.validation.installed.workspaceLinks, false);
assert.equal(a.validation.installed.optionalBackendsInstalled, false);
assert.equal(a.validation.installed.proof.strictInstalledDeclarations, true);
assert.equal(a.validation.demo.appAssetsPrepared, true);
assert.deepEqual(a.validation.demo.assets, [
  "index.html",
  "demo.js",
  "actuator.html",
  "actuator.js",
]);
assert.equal(a.validation.demo.gradleLibraryBuild, false);
for (const b of Object.values(a.validation.bundles)) {
  for (const k of [
    "androidSDK",
    "nativePackage",
    "otherIntegrations",
    "node",
    "capacitor",
    "backendInstalled",
  ])
    assert.equal(b[k], false, k);
  assert.ok(b.bytes < 150000);
}
assert.deepEqual(
  a.validation.bundles.transport.modules.slice().sort(),
  [
    "dist/local/android-haptics-error.js",
    "dist/local/haptics-port.js",
    "dist/local/android-actuator-transport.js",
  ].sort(),
);
assert.equal(a.validation.sourceArchive.sourceOnly, true);
assert.equal(a.validation.sourceArchive.sdkIncluded, false);
assert.equal(a.validation.sourceArchive.compiledBinariesIncluded, false);
for (const [k, v] of Object.entries(a.source.contract))
  if (typeof v === "boolean")
    assert.equal(
      v,
      ![
        "automaticReplay",
        "idlePolling",
        "coreNativeDependency",
        "completionInvented",
        "unsafeGlobalJavaInterface",
      ].includes(k),
      k,
    );
assert.deepEqual(main.finalReview, a);
assert.deepEqual(parent.androidHaptics, main);
assert.ok(parent.completedPlatformRoutes >= 6);
for (const inc of parent.increments.slice(0, 2))
  assert.equal(
    inc.substeps.find((s) => s.id === "android-haptics").status,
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
const native = await read("packages/health-codec-android-haptics/source.json");
assert.equal(native.selectedBaselineComplete, true);
assert.deepEqual(native.workItems, main.workItems);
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
    target: "Android final review",
    status: a.status,
    androidSteps: "6/6",
    platformRoutes: parent.completedPlatformRoutes + "/8",
    focusedTests: 23,
    totalAndroidTests: 188,
    nativeJvmVectors: 91,
    androidRuntime: false,
    next: parent.next,
  }),
);
