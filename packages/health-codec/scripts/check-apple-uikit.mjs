import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/apple-uikit-audit.json"),
  apple = await read("packages/health-codec/evidence/audits/apple-haptics-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "source-implemented");
assert.equal(a.nativeCompiled, false);
assert.equal(a.physicalUIKit, false);
assert.equal(a.validation.focusedTests, 26);
assert.equal(a.validation.commonFactoryBindings, 313);
assert.deepEqual(
  a.source,
  await read(
    "packages/health-codec/src/integrations/apple-haptics/uikit-source.json",
  ),
);
assert.equal(a.source.sources.length, 14);
assert.ok(
  a.source.sources.every(
    (s) =>
      s.url
        .toLowerCase()
        .startsWith("https://developer.apple.com/documentation/uikit/") &&
      /^[a-f0-9]{64}$/.test(s.sha256),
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
    "allFourFamilies",
    "allFiveStyles",
    "allThreeNotifications",
    "canvasBothEvents",
    "locationsAndZeroPreserved",
    "capabilityGates",
    "commonCommands",
    "rawBridgeExtensions",
    "noStopInvented",
    "webKitProtocolFixture",
  ])
    assert.equal(p[k], true, k);
  assert.equal(p.nativeUIKit, false);
  assert.equal(p.optionalBackendInstalled, false);
}
assert.equal(a.validation.installed.offlineTarballInstall, "passed");
assert.equal(a.validation.installed.optionalBackendsInstalled, false);
assert.equal(a.validation.installed.workspaceLinks, false);
assert.deepEqual(a.validation.installed.installedPackages, ["health-codec"]);
assert.equal(a.validation.installed.proof.strictInstalledDeclarations, true);
assert.deepEqual(
  a.validation.bundle.modules.slice().sort(),
  [
    "dist/api/index.js",
    "dist/local/haptics-owner.js",
    "dist/local/haptics-cue-session.js",
    "dist/local/apple-uikit.js",
  ].sort(),
);
assert.ok(a.validation.bundle.bytes < 22000);
for (const k of [
  "coreHaptics",
  "ahap",
  "capacitor",
  "otherIntegrations",
  "appleSDK",
  "nativePackage",
  "node",
])
  assert.equal(a.validation.bundle[k], false, k);
assert.equal(a.source.contract.modernAPIVersion, "17.5");
assert.equal(a.source.contract.outputStop, "unsupported");
assert.equal(a.source.contract.maxGenerators, 8);
assert.equal(a.validation.sourceArchive.sourceOnly, true);
assert.equal(a.validation.sourceArchive.compiled, false);
assert.deepEqual(apple.uikitFeedback, a);
assert.deepEqual(parent.appleHaptics, apple);
assert.ok(parent.completedPlatformRoutes >= 5);
assert.equal(
  apple.workItems
    .find((w) => w.id === "apple-feedback-routes")
    .substeps.find((s) => s.id === "uikit").status,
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
const pkg = await read("packages/health-codec/package.json");
assert.ok(pkg.exports["./local/apple-uikit"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
console.log(
  JSON.stringify({
    priority: 10,
    target: "apple-uikit",
    status: "source-implemented",
    nativeCompiled: false,
    physicalUIKit: false,
    focusedTests: 26,
    factories: 313,
    platformRoutes: parent.completedPlatformRoutes + "/8",
    next: parent.next,
  }),
);
