import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/apple-appkit-audit.json"),
  apple = await read("packages/health-codec/evidence/audits/apple-haptics-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "source-implemented");
assert.equal(a.nativeCompiled, false);
assert.equal(a.physicalAppKit, false);
assert.equal(a.validation.focusedTests, 23);
assert.equal(a.validation.commonFactoryBindings, 315);
assert.deepEqual(
  a.source,
  await read(
    "packages/health-codec/src/integrations/apple-haptics/appkit-source.json",
  ),
);
assert.equal(a.source.sources.length, 11);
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
    "allThreePatterns",
    "allThreeTimings",
    "hostUserActionPolicyFixture",
    "noAuthorizationOnQueries",
    "commonCommands",
    "rawBridgeExtensions",
    "noStopInvented",
    "webKitProtocolFixture",
  ])
    assert.equal(p[k], true, k);
  assert.equal(p.nativeAppKit, false);
  assert.equal(p.optionalBackendInstalled, false);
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
    "dist/local/apple-appkit.js",
  ].sort(),
);
assert.ok(a.validation.bundle.bytes < 20000);
for (const k of [
  "coreHaptics",
  "uikit",
  "watchkit",
  "ahap",
  "capacitor",
  "otherIntegrations",
  "appleSDK",
  "nativePackage",
  "node",
])
  assert.equal(a.validation.bundle[k], false, k);
assert.equal(a.source.contract.nativeUserActionCallbackRequired, true);
assert.equal(a.source.contract.authorizationOnQueries, false);
assert.equal(a.source.contract.nativeAlignmentFilter, true);
assert.equal(a.source.contract.asynchronousFilterCoordinates, false);
assert.equal(a.source.contract.outputStop, "unsupported");
assert.equal(a.validation.sourceArchive.sourceOnly, true);
assert.deepEqual(apple.appKitFeedback, a);
assert.deepEqual(parent.appleHaptics, apple);
assert.ok(parent.completedPlatformRoutes >= 5);
assert.equal(
  apple.workItems
    .find((w) => w.id === "apple-feedback-routes")
    .substeps.find((s) => s.id === "appkit").status,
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
    target: "AppKit",
    status: "source-implemented",
    nativeCompiled: false,
    physicalAppKit: false,
    focusedTests: 23,
    factories: 315,
    next: parent.next,
  }),
);
