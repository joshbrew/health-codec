import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
const root = new URL("../../../", import.meta.url),
  read = async (p) => JSON.parse(await readFile(new URL(p, root), "utf8")),
  hash = async (p) =>
    createHash("sha256")
      .update(await readFile(new URL(p, root)))
      .digest("hex"),
  a = await read("packages/health-codec/evidence/audits/capacitor-haptics-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "implemented");
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.validation.focusedTests, 37);
assert.equal(a.validation.affectedTests, 130);
assert.equal(a.validation.strictConsumerHints, true);
assert.equal(a.validation.publishedSdkTypes, true);
assert.equal(a.validation.commonFactoryBindings, 311);
assert.deepEqual(
  a.source,
  await read(
    "packages/health-codec/src/integrations/capacitor-haptics/source.json",
  ),
);
assert.equal(a.source.contractVersion, "8.0.2");
assert.equal(a.source.sources.length, 13);
assert.ok(
  a.source.sources.every(
    (s) => /^[a-f0-9]{40}$/.test(s.ref) && s.url.includes(s.ref),
  ),
);
const c = a.source.coverage;
assert.equal(c.methods.length, 6);
assert.equal(c.defaultVibrateMs, 300);
assert.equal(c.webZeroVibrateMs, 300);
assert.equal(c.nativePhysicalStop, false);
assert.equal(c.selectionEndIsPhysicalStop, false);
assert.equal(c.durationCompletion, false);
assert.equal(c.physicalCapacitor, false);
assert.equal(c.hardwareAvailability, "unknown");
for (const [p, h] of Object.entries({
  ...a.runtimeContractHashes,
  ...a.sourceManifestHashes,
}))
  assert.equal(await hash(p), h, p);
for (const p of a.implementationRefs) await stat(new URL(p, root));
for (const [k, v] of Object.entries(a.contract))
  assert.equal(
    v,
    !["physicalStop", "physicalCapacitor", "sdkDependency"].includes(k),
    k,
  );
const proof = (p) => {
  for (const k of [
    "inertRegistration",
    "setupHasNoOutput",
    "allSixMethods",
    "rawAcknowledgementsAndPlugin",
    "noPhysicalStopInvented",
    "selectionCleanupDistinct",
    "lateSelectionQuarantined",
    "ownedCleanup",
  ])
    assert.equal(p[k], true, k);
  assert.equal(p.optionalBackendsInstalled, false);
  assert.equal(p.physicalCapacitor, false);
};
proof(a.validation.browser);
for (const k of [
  "actualWindow",
  "publishedWebSdk",
  "publishedProxyLazy",
  "allPositivePatternsIntercepted",
  "nativeVoidRetainedWhenBrowserFalse",
  "zeroWouldVibrate300",
])
  assert.equal(a.validation.browser[k], true, k);
assert.equal(a.validation.browser.sdkVersion, "8.0.2");
assert.equal(a.validation.browser.coreVersion, "8.0.0");
const i = a.validation.installed;
assert.equal(i.offlineTarballInstall, "passed");
assert.deepEqual(i.installedPackages, ["health-codec"]);
assert.equal(i.optionalBackendsInstalled, false);
assert.equal(i.workspaceLinks, false);
proof(i.proof);
assert.equal(i.proof.strictInstalledDeclarations, true);
const b = a.validation.bundle;
assert.deepEqual(
  b.modules.slice().sort(),
  [
    "dist/api/index.js",
    "dist/local/capacitor-haptics.js",
    "dist/local/haptics-owner.js",
  ].sort(),
);
assert.ok(b.bytes < 24000);
for (const k of [
  "otherHapticDrivers",
  "sdk",
  "otherIntegrations",
  "optionalBackend",
  "node",
  "workerRuntime",
])
  assert.equal(b[k], false, k);
assert.deepEqual(parent.capacitorHaptics, a);
assert.ok(parent.completedPlatformRoutes >= 4);
for (const inc of parent.increments.slice(0, 2))
  assert.equal(
    inc.substeps.find((s) => s.id === "capacitor-haptics").status,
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
assert.ok(pkg.exports["./local/capacitor-haptics"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
assert.equal(a.source.distribution.upstreamImplementationCopied, false);
assert.equal(a.source.distribution.automaticSdkInstall, false);
const icon = (
  await read("packages/health-codec/assets/icons/source-manifest.json")
).find((i) => i.file === "capacitor-haptics.svg");
assert.equal(icon.license, "CC0-1.0");
assert.equal(
  await hash("packages/health-codec/assets/icons/capacitor-haptics.svg"),
  icon.sha256,
);
console.log(
  JSON.stringify({
    priority: 10,
    target: "browser-mobile-haptics",
    completedRoute: "capacitor-haptics",
    platformRoutes:
      parent.completedPlatformRoutes + "/" + parent.totalPlatformRoutes,
    focusedTests: 37,
    affectedTests: 130,
    physicalCapacitor: false,
    next: parent.next,
  }),
);
