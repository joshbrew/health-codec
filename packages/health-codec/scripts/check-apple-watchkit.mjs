import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8"));
const a = await read("packages/health-codec/evidence/audits/apple-watchkit-audit.json"),
  apple = await read("packages/health-codec/evidence/audits/apple-haptics-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "source-implemented");
assert.equal(a.nativeCompiled, false);
assert.equal(a.physicalWatchKit, false);
assert.equal(a.validation.focusedTests, 27);
assert.equal(a.validation.commonFactoryBindings, 314);
assert.deepEqual(
  a.source,
  await read(
    "packages/health-codec/src/integrations/apple-haptics/watchkit-source.json",
  ),
);
assert.equal(a.source.sources.length, 15);
assert.ok(
  a.source.sources.every(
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
    "fixtureOnly",
    "inertRegistration",
    "noSetupOutput",
    "all14NamedCues",
    "stopCueNotCancellation",
    "heartRatePolicyFixture",
    "nativeClocksRetained",
    "receiverDeadlineForwarded",
    "commonCommands",
    "rawBridgeExtensions",
    "phoneRelayProtocolFixture",
  ])
    assert.equal(p[k], true, k);
  assert.equal(p.nativeWatchKit, false);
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
    "dist/local/apple-watchkit.js",
  ].sort(),
);
assert.ok(a.validation.bundle.bytes < 20000);
for (const k of [
  "coreHaptics",
  "uikit",
  "ahap",
  "capacitor",
  "otherIntegrations",
  "appleSDK",
  "nativePackage",
  "node",
])
  assert.equal(a.validation.bundle[k], false, k);
const c = a.source.contract;
assert.equal(c.cueCount, 14);
assert.equal(c.heartRateStateCallbackRequired, true);
assert.equal(c.defaultHeartRateInterruptionAllowed, false);
assert.equal(c.watchBrowser, false);
assert.equal(c.outputStop, "unsupported");
assert.equal(c.hardRealtimeExpiry, false);
assert.equal(a.validation.sourceArchive.sourceOnly, true);
assert.equal(a.validation.sourceArchive.compiled, false);
assert.deepEqual(apple.watchKitFeedback, a);
assert.deepEqual(parent.appleHaptics, apple);
assert.ok(parent.completedPlatformRoutes >= 5);
assert.equal(
  apple.workItems
    .find((w) => w.id === "apple-feedback-routes")
    .substeps.find((s) => s.id === "watchkit").status,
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
assert.ok(pkg.exports["./local/apple-watchkit"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
console.log(
  JSON.stringify({
    priority: 10,
    target: "WatchKit",
    status: "source-implemented",
    nativeCompiled: false,
    physicalWatchKit: false,
    focusedTests: 27,
    factories: 314,
    platformRoutes: parent.completedPlatformRoutes + "/8",
    next: parent.next,
  }),
);
