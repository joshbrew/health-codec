import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, b = core) =>
    JSON.parse(await readFile(new URL(p, b), "utf8"));
const a = await read("evidence/audits/ringconn-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  pkg = await read("package.json");
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.selectedBaselineComplete, true);
assert.ok(a.increments.every((i) => i.status === "implemented"));
for (const k of [
  "directBleImplemented",
  "vendorCloudImplemented",
  "csvImplemented",
  "physicalRingAccepted",
  "healthKitPlatformValidated",
])
  assert.equal(a[k], false);
const c = a.contract;
for (const k of [
  "explicitPublisherSelection",
  "canonicalScopedCursors",
  "unalteredNativePage",
  "concreteNativeApi",
  "typedSkinDeltas",
  "optionalBaseline",
  "nativeSkinFeatureGate",
  "wholePagePointBudget",
  "inertConstruction",
  "optInPermissions",
  "noAutomaticPolling",
])
  assert.equal(c[k], true);
assert.deepEqual(c.defaultMetrics, ["sleep", "heartRate"]);
assert.equal(c.healthConnectRecordFamilies, 33);
assert.equal(c.skinAsCoreTemperature, false);
assert.equal(c.recordRetargetRejected,true);
const v = a.validation;
assert.equal(v.newJsTests, 12);
assert.equal(v.affectedJsTests, 52);
assert.equal(v.totalJsTests, 64);
assert.equal(v.nativeSdk.tests, 2);
assert.equal(v.appBridgeSmoke.tests, 3);
assert.equal(v.totalFocusedAndAffected, 69);
for (const p of [v.nativeSdk, v.appBridgeSmoke]) {
  assert.equal(p.failures, 0);
  assert.equal(p.errors, 0);
  assert.equal(p.skipped, 0);
}
assert.equal(v.browser.actualModuleWorker, true);
assert.equal(v.http.authenticatedWorkerHttp, true);
assert.equal(v.http.typedSkinDeltas, true);
assert.equal(v.installed.offlineTarballInstall, "passed");
assert.deepEqual(v.installed.installedPackages, ["health-codec"]);
assert.equal(v.installed.optionalBackendsInstalled, false);
for (const k of ["otherDeviceProfiles", "nativeBackends", "capacitorRuntime"])
  assert.equal(v.bundle[k], false);
for (const [path, expected] of Object.entries(a.runtimeContractHashes))
  assert.equal(
    createHash("sha256")
      .update(await readFile(new URL(path, root)))
      .digest("hex"),
    expected,
    path,
  );
for (const name of [
  "health-codec-integration-backlog",
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + name + ".json", root)).ringconn_work,
    a,
  );
assert.ok(pkg.exports["./local/ringconn"]);
assert.ok(pkg.files.includes("evidence/audits/ringconn-audit.json"));
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
assert.equal(
  b.priority_plan.priorities
    .find((p) => p.number === 10)
    .targets.find((t) => t.id === "ringconn").status,
  "implemented",
);
assertPriorityReached(b.priority_plan, 10);
for (const path of a.implementationRefs) await stat(new URL(path, root));
console.log(
  JSON.stringify({
    priority: 10,
    candidate: "ringconn",
    selectedPhoneStoreScope: "3/3",
    checks: 69,
    physicalRing: false,
    directBle: false,
    vendorCloud: false,
    next: b.priority_plan.active_target,
  }),
);
