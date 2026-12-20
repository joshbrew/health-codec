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
  a = await read("packages/health-codec/evidence/audits/gamepad-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "implemented");
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.parentTarget, "browser-mobile-haptics");
assert.equal(a.validation.focusedTests, 31);
assert.equal(a.validation.strictConsumerHints, true);
assert.equal(a.validation.commonFactoryBindings, 309);
assert.deepEqual(
  a.source,
  await read("packages/health-codec/src/integrations/gamepad/source.json"),
);
assert.deepEqual(a.source.coverage.effects, ["dual-rumble", "trigger-rumble"]);
assert.deepEqual(a.source.coverage.chromiumAdditionalResults, [
  "invalid-parameter",
  "not-supported",
]);
assert.ok(
  a.source.sources.every(
    (s) => /^[a-f0-9]{40}$/.test(s.ref) && s.url.includes(s.ref),
  ),
);
for (const [p, h] of Object.entries({
  ...a.runtimeContractHashes,
  ...a.sourceManifestHashes,
}))
  assert.equal(await hash(p), h, p);
for (const p of a.implementationRefs) await stat(new URL(p, root));
for (const [k, v] of Object.entries(a.contract))
  assert.equal(v, !["physicalGamepad", "webxrImplemented"].includes(k), k);
const proof = (p) => {
  for (const k of [
    "inertRegistration",
    "setupHasNoOutput",
    "explicitDualAndTrigger",
    "nativeReceiptsAndRawProfile",
    "unknownCapabilityMetadata",
    "pendingPlayFenced",
    "ownedResetAndCleanup",
  ])
    assert.equal(p[k], true, k);
  assert.equal(p.optionalBackendsInstalled, false);
  assert.equal(p.physicalGamepad, false);
};
proof(a.validation.browser);
assert.equal(a.validation.browser.actualWindow, true);
assert.equal(a.validation.browser.nativeWindowDiscovery, true);
assert.equal(a.validation.browser.injectedActuator, true);
assert.equal(a.validation.browser.workerAcquisition, false);
const installed = a.validation.installed;
assert.equal(installed.offlineTarballInstall, "passed");
assert.deepEqual(installed.installedPackages, ["health-codec"]);
assert.equal(installed.optionalBackendsInstalled, false);
assert.equal(installed.workspaceLinks, false);
proof(installed.proof);
assert.equal(installed.proof.strictInstalledDeclarations, true);
const bundle = a.validation.bundle;
assert.ok(bundle.bytes < 20000);
assert.deepEqual(
  bundle.modules.slice().sort(),
  [
    "dist/api/index.js",
    "dist/local/gamepad.js",
    "dist/local/haptics-owner.js",
  ].sort(),
);
for (const k of [
  "otherIntegrations",
  "optionalBackend",
  "cloud",
  "node",
  "workerRuntime",
])
  assert.equal(bundle[k], false, k);
assert.deepEqual(parent.gamepad, a);
assert.ok(parent.completedPlatformRoutes >= 1);
assert.equal(parent.totalPlatformRoutes, 8);
assert.equal(
  parent.increments[0].substeps.find((s) => s.id === "gamepad").status,
  "implemented",
);
assert.equal(
  parent.increments[1].substeps.find((s) => s.id === "gamepad").status,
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
const b = await read("docs/health-codec-integration-backlog.json");
assertPriorityReached(b.priority_plan, 10);
const target = b.priority_plan.priorities
  .find((p) => p.number === 10)
  .targets.find((t) => t.id === "browser-mobile-haptics");
assert.equal(target.work_ref, "browser_haptics_work");
assert.deepEqual(target.increments, parent.increments);
const p = await read("packages/health-codec/package.json");
assert.ok(p.exports["./local/gamepad"]);
assert.deepEqual(p.dependencies ?? {}, {});
assert.deepEqual(p.optionalDependencies ?? {}, {});
const icon = (
  await read("packages/health-codec/assets/icons/source-manifest.json")
).find((i) => i.file === "gamepad.svg");
assert.equal(icon.license, "CC0-1.0");
assert.equal(
  await hash("packages/health-codec/assets/icons/gamepad.svg"),
  icon.sha256,
);
console.log(
  JSON.stringify({
    priority: 10,
    target: "browser-mobile-haptics",
    completedRoute: "gamepad",
    platformRoutes:
      parent.completedPlatformRoutes + "/" + parent.totalPlatformRoutes,
    focusedChecks: 31,
    physicalGamepad: false,
    next: parent.next,
  }),
);
