import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/windows-frame-audit.json"),
  main = await read("packages/health-codec/evidence/audits/windows-input-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "source-implemented");
assert.equal(main.status, "implemented");
assert.equal(main.selectedBaselineComplete, true);
assert.equal(main.completedWorkItems, 2);
assert.ok(main.workItems.every((w) => w.status === "implemented"));
assert.deepEqual(
  a.source,
  await read(
    "packages/health-codec/src/integrations/windows-haptics/frame-source.json",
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
assert.equal(a.validation.focusedTests, 20);
assert.equal(a.validation.windowsTests, 50);
assert.equal(a.validation.affectedTests, 95);
assert.equal(a.validation.commonFactoryBindings, 320);
const sdk = a.validation.sdk;
assert.equal(sdk.sdkCompiled, true);
assert.equal(sdk.owner.ownerVectors, 40);
assert.equal(sdk.wire.wireVectors, 45);
assert.equal(sdk.frame.frameVectors, 18);
assert.equal(sdk.frame.realThreadPool, true);
assert.equal(sdk.frame.sdkAndDeliveryOnInputThread, true);
assert.equal(sdk.webview2.sdkCompiled, true);
assert.equal(sdk.webview2.demoCompiled, true);
assert.equal(sdk.webview2.runtimeExecuted, false);
assert.equal(sdk.webview2.sdkShipped, false);
assert.equal(sdk.runtimeCompatibilityValidated, false);
assert.equal(sdk.frameworkFacadeUnificationWarning, true);
for (const r of [a.validation.browser, a.validation.installed.proof]) {
  for (const k of [
    "fixtureOnly",
    "realMessageChannel",
    "webViewBootstrap",
    "readyHandshake",
    "concreteWebViewType",
    "exactNativeTicks",
    "noSetupOutput",
    "nativeClosureAbortsOwner",
    "explicitFreshOffer",
    "noPlaybackReplay",
  ])
    assert.equal(r[k], true, k);
  for (const k of [
    "windowsSdkRuntimeExecuted",
    "physicalOutput",
    "optionalBackendInstalled",
  ])
    assert.equal(r[k], false, k);
}
for (const k of [
  "desktopWindowBootstrap",
  "crossOriginIframeCannotArm",
  "explicitFreshOffer",
  "noPlaybackReplay",
  "nativeClosureAbortsOwner",
])
  assert.equal(a.validation.window[k], true, k);
assert.equal(a.validation.window.webView2RuntimeExecuted, false);
assert.equal(a.validation.installed.offlineTarballInstall, "passed");
assert.deepEqual(a.validation.installed.installedPackages, ["health-codec"]);
assert.equal(a.validation.installed.workspaceLinks, false);
assert.equal(a.validation.installed.optionalBackendsInstalled, false);
assert.equal(a.validation.installed.proof.strictInstalledDeclarations, true);
assert.equal(a.validation.demo.appAssetsPrepared, true);
assert.equal(a.validation.demo.native.developmentRunnablePrepared, true);
assert.equal(a.validation.demo.appLaunched, false);
assert.equal(a.validation.sourceArchive.sourceOnly, true);
assert.equal(a.validation.sourceArchive.sdkIncluded, false);
assert.equal(a.validation.sourceArchive.compiledBinariesIncluded, false);
assert.equal(a.validation.bundle.modules.length, 5);
assert.ok(a.validation.bundle.bytes < 40000);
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
        "automaticReplay",
        "idlePolling",
        "unsafeGlobalNativeObject",
        "completionInvented",
        "coreNativeDependency",
      ].includes(k),
      k,
    );
assert.deepEqual(main.finalReview, a);
assert.deepEqual(parent.windowsHaptics, main);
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
console.log(
  JSON.stringify({
    priority: 10,
    target: "Windows final source review",
    windowsSteps: "2/2",
    platformRoutes: parent.completedPlatformRoutes + "/8",
    windowsTests: 50,
    affectedTests: 95,
    nativeChecks: 103,
    windowsRuntime: false,
    next: parent.next,
  }),
);
