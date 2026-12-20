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
  a = await read("packages/health-codec/evidence/audits/web-vibration-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "implemented");
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.validation.focusedTests, 32);
assert.equal(a.validation.strictConsumerHints, true);
assert.equal(a.validation.commonFactoryBindings, 310);
assert.deepEqual(
  a.source,
  await read(
    "packages/health-codec/src/integrations/web-vibration/source.json",
  ),
);
assert.equal(a.source.sources.length, 4);
assert.ok(
  a.source.sources
    .filter((s) => s.ref)
    .every((s) => /^[a-f0-9]{40}$/.test(s.ref) && s.url.includes(s.ref)),
);
assert.equal(a.source.sources[0].version, "CRD-vibration-20260521");
const c = a.source.coverage;
assert.equal(c.nativeResult, "synchronous boolean");
assert.equal(c.nativeStopPattern, 0);
assert.equal(c.w3cPatternEntries, 10);
assert.equal(c.chromiumPatternEntries, 99);
assert.equal(c.nativeSegmentCapMs, 10000);
assert.equal(c.reconstructsAppliedPattern, false);
assert.equal(c.completionEvents, false);
assert.equal(c.amplitudeControl, false);
assert.equal(c.hardwareAvailability, "unknown");
assert.equal(c.physicalVibration, false);
for (const [p, h] of Object.entries({
  ...a.runtimeContractHashes,
  ...a.sourceManifestHashes,
}))
  assert.equal(await hash(p), h, p);
for (const p of a.implementationRefs) await stat(new URL(p, root));
for (const [k, v] of Object.entries(a.contract))
  assert.equal(
    v,
    ![
      "reconstructsAppliedPattern",
      "hardwareDetection",
      "physicalVibration",
    ].includes(k),
    k,
  );
const proof = (p) => {
  for (const k of [
    "inertRegistration",
    "setupHasNoOutput",
    "patternsAndTrailingPausePreserved",
    "nativeBooleanNotCompletion",
    "rawNavigatorAndCapabilities",
    "referenceLimitsSeparate",
    "explicitZeroCancellation",
    "ownedCleanup",
  ])
    assert.equal(p[k], true, k);
  assert.equal(p.optionalBackendsInstalled, false);
  assert.equal(p.physicalVibration, false);
};
proof(a.validation.browser);
assert.equal(a.validation.browser.actualWindow, true);
assert.equal(a.validation.browser.injectedPositivePatterns, true);
assert.equal(
  a.validation.browser.nativeZeroOnly.positivePatternRequested,
  false,
);
assert.equal(a.validation.browser.workerAcquisition, false);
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
    "dist/local/web-vibration.js",
    "dist/local/haptics-owner.js",
  ].sort(),
);
assert.ok(b.bytes < 20000);
for (const k of [
  "otherHapticDrivers",
  "otherIntegrations",
  "optionalBackend",
  "node",
  "workerRuntime",
])
  assert.equal(b[k], false, k);
assert.deepEqual(parent.webVibration, a);
assert.ok(parent.completedPlatformRoutes >= 3);
for (const inc of parent.increments.slice(0, 2))
  assert.equal(
    inc.substeps.find((s) => s.id === "web-vibration").status,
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
assert.equal(
  backlog.priority_plan.priorities
    .find((p) => p.number === 10)
    .targets.find((t) => t.id === "browser-mobile-haptics").work_ref,
  "browser_haptics_work",
);
const pkg = await read("packages/health-codec/package.json");
assert.ok(pkg.exports["./local/web-vibration"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
assert.deepEqual(a.source.distribution.runtimeDependencies, []);
assert.deepEqual(a.source.distribution.optionalDependencies, []);
assert.equal(a.source.distribution.upstreamImplementationCopied, false);
const icon = (
  await read("packages/health-codec/assets/icons/source-manifest.json")
).find((i) => i.file === "web-vibration.svg");
assert.equal(icon.license, "CC0-1.0");
assert.equal(
  await hash("packages/health-codec/assets/icons/web-vibration.svg"),
  icon.sha256,
);
console.log(
  JSON.stringify({
    priority: 10,
    target: "browser-mobile-haptics",
    completedRoute: "web-vibration",
    platformRoutes:
      parent.completedPlatformRoutes + "/" + parent.totalPlatformRoutes,
    focusedTests: 32,
    physicalVibration: false,
    next: parent.next,
  }),
);
