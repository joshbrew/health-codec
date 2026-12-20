import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/android-view-transport-audit.json"),
  main = await read("packages/health-codec/evidence/audits/android-haptics-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "source-implemented");
assert.equal(a.validation.focusedTests, 22);
assert.equal(a.validation.affectedTests, 51);
assert.equal(a.androidRuntimeExecuted, false);
assert.equal(a.physicalAndroid, false);
assert.deepEqual(
  a.source,
  await read(
    "packages/health-codec/src/integrations/android-haptics/transport-source.json",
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
    "realMessageChannel",
    "readyHandshake",
    "tokenArmRequired",
    "forgedTokenIgnored",
    "noSetupOutput",
    "rawReceiptPreserved",
    "nativeClosureAbortsOwner",
    "canonicalPortIdentity",
  ])
    assert.equal(p[k], true, k);
  assert.equal(p.nativeAndroidRuntime, false);
  assert.equal(p.optionalBackendInstalled, false);
}
for (const k of [
  "desktopWindowBootstrap",
  "realTransferredMessagePort",
  "crossOriginIframeCannotArm",
  "explicitFreshNativeOffer",
  "noPlaybackReplay",
  "nativeClosureAbortsOwner",
])
  assert.equal(a.validation.window[k], true, k);
assert.equal(a.validation.installed.offlineTarballInstall, "passed");
assert.deepEqual(a.validation.installed.installedPackages, ["health-codec"]);
assert.equal(a.validation.installed.optionalBackendsInstalled, false);
assert.equal(a.validation.installed.workspaceLinks, false);
assert.equal(a.validation.installed.proof.strictInstalledDeclarations, true);
assert.equal(a.validation.sdk.sdkCompiled, true);
assert.equal(a.validation.sdk.dexCompiled, true);
assert.equal(a.validation.sdk.androidRuntimeExecuted, false);
assert.equal(a.validation.sdk.jvmJsonVectors, 23);
assert.equal(a.validation.sdk.jvmOriginVectors, 14);
assert.equal(a.validation.demo.appAssetsPrepared, true);
assert.equal(a.validation.demo.gradleLibraryBuild, false);
assert.equal(a.validation.sourceArchive.sourceOnly, true);
assert.ok(a.validation.bundle.bytes < 35000);
assert.deepEqual(
  a.validation.bundle.modules.slice().sort(),
  [
    "dist/api/index.js",
    "dist/local/haptics-owner.js",
    "dist/local/haptics-cue-session.js",
    "dist/local/android-view-feedback.js",
    "dist/local/haptics-port.js",
  ].sort(),
);
for (const k of ["androidSDK", "nativePackage", "otherIntegrations", "node"])
  assert.equal(a.validation.bundle[k], false, k);
assert.ok(main.completedWorkItems >= 2);
assert.equal(
  main.workItems.find((w) => w.id === "native-frame-transport").status,
  "implemented",
);
assert.deepEqual(main.transport, a);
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
console.log(
  JSON.stringify({
    priority: 10,
    target: "Android/WebView transport",
    status: "source-implemented",
    focusedTests: 22,
    affectedTests: 51,
    sdkCompiled: true,
    runtimeExecuted: false,
    androidSteps: "2/6",
    next: parent.next,
  }),
);
