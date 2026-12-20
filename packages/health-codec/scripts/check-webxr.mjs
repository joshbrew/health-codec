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
  a = await read("packages/health-codec/evidence/audits/webxr-audit.json"),
  parent = await read("packages/health-codec/evidence/audits/browser-haptics-audit.json");
assert.equal(a.status, "implemented");
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.validation.focusedTests, 30);
assert.equal(a.validation.affectedTestsRerun, 61);
assert.equal(a.validation.commonFactoryBindings, 309);
assert.deepEqual(
  a.source,
  await read("packages/health-codec/src/integrations/webxr/source.json"),
);
assert.equal(a.source.sources.length, 7);
assert.ok(
  a.source.sources.every(
    (s) => /^[a-f0-9]{40}$/.test(s.ref) && s.url.includes(s.ref),
  ),
);
const c = a.source.coverage;
assert.equal(c.chromiumXrActuator, "nullptr");
assert.equal(c.endsHostSession, false);
assert.equal(c.borrowedSession, true);
assert.equal(c.pulseImpliesDurationComplete, false);
assert.equal(c.assumedHeadsetSupport, false);
assert.equal(c.navigatorFallback, false);
assert.deepEqual(c.pulseStopRequest, [0, 0]);
assert.equal(c.physicalXr, false);
for (const [p, h] of Object.entries({
  ...a.runtimeContractHashes,
  ...a.sourceManifestHashes,
}))
  assert.equal(await hash(p), h, p);
for (const p of a.implementationRefs) await stat(new URL(p, root));
for (const [k, v] of Object.entries(a.contract))
  assert.equal(
    v,
    !["endsHostSession", "physicalXr", "universalHeadsetSupport"].includes(k),
    k,
  );
const proof = (p) => {
  for (const k of [
    "inertRegistration",
    "setupHasNoOutput",
    "explicitPulseAndEffect",
    "nativeBooleanAndEnumDistinct",
    "anonymousIdentityAndRawInput",
    "borrowedSessionNeverEnded",
    "sessionVisibilityAndCleanup",
    "oneSharedActuatorLeasePool",
  ])
    assert.equal(p[k], true, k);
  assert.equal(p.optionalBackendsInstalled, false);
  assert.equal(p.physicalXr, false);
};
proof(a.validation.browser);
assert.equal(a.validation.browser.actualWindow, true);
assert.equal(a.validation.browser.borrowedSessionFixture, true);
assert.equal(a.validation.browser.injectedActuator, true);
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
    "dist/local/webxr.js",
    "dist/local/haptics-owner.js",
  ].sort(),
);
assert.ok(b.bytes < 24000);
for (const k of [
  "gamepadDriver",
  "otherIntegrations",
  "optionalBackend",
  "node",
  "workerRuntime",
])
  assert.equal(b[k], false, k);
assert.deepEqual(parent.webxr, a);
assert.ok(parent.completedPlatformRoutes >= 2);
for (const increment of parent.increments.slice(0, 2))
  assert.equal(
    increment.substeps.find((s) => s.id === "webxr-haptics").status,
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
assert.ok(pkg.exports["./local/webxr"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
const icon = (
  await read("packages/health-codec/assets/icons/source-manifest.json")
).find((i) => i.file === "webxr.svg");
assert.equal(icon.license, "CC0-1.0");
assert.equal(
  await hash("packages/health-codec/assets/icons/webxr.svg"),
  icon.sha256,
);
console.log(
  JSON.stringify({
    priority: 10,
    target: "browser-mobile-haptics",
    completedRoute: "webxr-haptics",
    platformRoutes:
      parent.completedPlatformRoutes + "/" + parent.totalPlatformRoutes,
    focusedTests: 30,
    affectedTests: 61,
    physicalXr: false,
    next: parent.next,
  }),
);
