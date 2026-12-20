import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/apple-gamecontroller-audit.json"),
  apple = await read("packages/health-codec/evidence/audits/apple-haptics-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "source-implemented");
assert.equal(a.nativeCompiled, false);
assert.equal(a.physicalGameController, false);
assert.equal(a.validation.focusedTests, 22);
assert.equal(a.validation.totalAppleTests, 141);
assert.equal(a.validation.commonFactoryBindings, 316);
assert.deepEqual(
  a.source,
  await read(
    "packages/health-codec/src/integrations/apple-haptics/gamecontroller-source.json",
  ),
);
assert.equal(a.source.sources.length, 12);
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
for (const proof of [a.validation.browser, a.validation.installed.proof]) {
  for (const k of [
    "fixtureOnly",
    "inertRegistration",
    "noSetupOutput",
    "unknownControllerAudio",
    "exactLocalityIds",
    "allCorePlayerControls",
    "commonCommands",
    "rawBridgeExtensions",
    "passiveInventory",
    "webKitProtocolFixture",
  ])
    assert.equal(proof[k], true, k);
  assert.equal(proof.nativeGameController, false);
  assert.equal(proof.optionalBackendInstalled, false);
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
    "dist/files/ahap-json.js",
    "dist/files/ahap.js",
    "dist/local/haptics-owner.js",
    "dist/local/apple-haptics.js",
    "dist/local/apple-gamecontroller.js",
  ].sort(),
);
assert.ok(a.validation.bundle.bytes < 45000);
for (const k of [
  "appleSDK",
  "nativePackage",
  "otherHapticDrivers",
  "otherIntegrations",
  "node",
])
  assert.equal(a.validation.bundle[k], false, k);
assert.equal(a.source.contract.engineFallback, false);
assert.equal(a.source.contract.hostHardwareCapabilities, false);
assert.equal(a.source.contract.fullNativeControllerAccess, true);
assert.equal(a.source.contract.fullNativePlayerAccess, true);
assert.equal(a.validation.sourceArchive.sourceOnly, true);
assert.deepEqual(apple.gameControllerHaptics, a);
assert.deepEqual(parent.appleHaptics, apple);
assert.ok(parent.completedPlatformRoutes >= 5);
assert.equal(
  apple.workItems
    .find((w) => w.id === "apple-feedback-routes")
    .substeps.find((s) => s.id === "gamecontroller").status,
  "implemented",
);
assert.equal(
  apple.workItems.find((w) => w.id === "apple-final-review").status,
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
    target: "GameController",
    status: "source-implemented",
    nativeCompiled: false,
    physicalGameController: false,
    focusedTests: 22,
    factories: 316,
    next: parent.next,
  }),
);
