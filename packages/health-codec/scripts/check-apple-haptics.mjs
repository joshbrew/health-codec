import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/apple-haptics-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "implemented");
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.ahapCodecComplete, true);
assert.equal(a.nativePlayback, false);
assert.equal(a.validation.focusedTests, 20);
assert.equal(a.validation.strictConsumerHints, true);
const source = await read(
  "packages/health-codec/src/integrations/apple-haptics/source.json",
);
assert.deepEqual(a.source, source);
assert.ok(source.sources.length >= 18);
assert.ok(
  source.sources.every(
    (s) =>
      s.url.startsWith("https://developer.apple.com/documentation/") &&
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
    "exactText",
    "negativeZero",
    "immutableNativeJson",
    "futureFields",
    "noAssetAccess",
    "noNativePlayback",
  ])
    assert.equal(p[k], true, k);
}
assert.equal(a.validation.installed.offlineTarballInstall, "passed");
assert.equal(a.validation.installed.optionalBackendsInstalled, false);
assert.equal(a.validation.installed.workspaceLinks, false);
assert.deepEqual(a.validation.installed.installedPackages, ["health-codec"]);
assert.equal(a.validation.installed.proof.strictInstalledDeclarations, true);
assert.deepEqual(a.validation.bundle.modules.slice().sort(), [
  "dist/files/ahap-json.js",
  "dist/files/ahap.js",
]);
assert.ok(a.validation.bundle.bytes < 20000);
for (const k of [
  "sdk",
  "node",
  "otherIntegrations",
  "nativePlayback",
  "workerRuntime",
])
  assert.equal(a.validation.bundle[k], false);
assert.deepEqual(parent.appleHaptics, a);
assert.ok(parent.completedPlatformRoutes >= 5);
for (const inc of parent.increments.slice(0, 2))
  assert.equal(
    inc.substeps.find((s) => s.id === "apple-haptics").status,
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
const backlog = await read("docs/health-codec-integration-backlog.json");
assertPriorityReached(backlog.priority_plan, 10);
const pkg = await read("packages/health-codec/package.json");
assert.ok(pkg.exports["./files/ahap"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
const manifest = await read(
  "packages/health-codec/src/integrations/apple-haptics/integration.json",
);
assert.equal(manifest.commonHandles[0].name, "appleHapticsDevice");
assert.equal(a.nativeBridgeSourceImplemented, true);
assert.equal(a.nativeCompiled, false);
assert.equal(a.physicalApple, false);
const native = a.coreHaptics;
assert.equal(native.sourceArchive.sourceOnly, true);
assert.equal(native.sourceArchive.sdk, false);
assert.equal(native.sourceArchive.compiled, false);
assert.equal(native.sourceArchive.published, false);
assert.equal(native.status, "source-implemented");
assert.equal(native.focusedTests, 23);
assert.equal(native.affectedTests, 43);
assert.equal(native.nativeCompiled, false);
assert.equal(native.physicalApple, false);
for (const p of [native.browser, native.installed.proof]) {
  for (const k of [
    "fixtureOnly",
    "noSetupOutput",
    "advancedPlayerCommands",
    "rawNativeBridge",
    "ownedCallbacks",
    "commonCommands",
    "webKitProtocolFixture",
  ])
    assert.equal(p[k], true, k);
  assert.equal(p.nativeApple, false);
  assert.equal(p.optionalBackendInstalled, false);
}
assert.equal(native.installed.offlineTarballInstall, "passed");
assert.equal(native.installed.optionalBackendsInstalled, false);
assert.equal(native.installed.workspaceLinks, false);
assert.deepEqual(native.installed.installedPackages, ["health-codec"]);
assert.equal(native.installed.proof.strictInstalledDeclarations, true);
assert.deepEqual(
  native.bundle.modules.slice().sort(),
  [
    "dist/api/index.js",
    "dist/files/ahap-json.js",
    "dist/files/ahap.js",
    "dist/local/apple-haptics.js",
    "dist/local/haptics-owner.js",
  ].sort(),
);
assert.ok(native.bundle.bytes < 40000);
for (const k of [
  "appleSDK",
  "nativePackage",
  "otherHapticDrivers",
  "otherIntegrations",
  "node",
])
  assert.equal(native.bundle[k], false, k);
assert.equal(a.validation.commonFactoryBindings, 316);
assert.equal(a.validation.affectedTests, 163);
assert.equal(native.source.commands.length, 17);
assert.equal(native.source.nativeCompiled, false);
console.log(
  JSON.stringify({
    priority: 10,
    target: "apple-haptics",
    ahap: "implemented",
    nativePlayback: "source-only;SDK-build/output-unverified",
    sourceSnapshots: source.sources.length,
    focusedTests: 20,
    platformRoutes: parent.completedPlatformRoutes + "/8",
    mirrors: "current",
  }),
);
