import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, b = core) =>
    JSON.parse(await readFile(new URL(p, b), "utf8"));
const a = await read("evidence/audits/clarius-cast-receive-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  m = await read("src/integrations/clarius/integration.json"),
  pkg = await read("package.json");
assert.equal(a.completedSteps, 2);
assert.equal(a.currentStep, 3);
assert.equal(a.castReceiveContractImplemented, true);
assert.equal(a.nativeHostBindingImplemented, false);
assert.equal(a.castLiveImplemented, false);
assert.equal(a.solumLiveImplemented, false);
assert.equal(a.selectedBaselineComplete, false);
assert.equal(a.previousAudit, "packages/health-codec/evidence/audits/clarius-step2-audit.json");
assert.equal(a.sdkRelease.available, true);
const c = a.receiveContract;
assert.equal(c.headerVersion, "13.1.0");
assert.equal(c.initializationCallbacks, 9);
assert.equal(c.fields, 49);
assert.equal(c.tgcSlots, 10);
assert.equal(c.synchronousCallbackOwnership, true);
assert.equal(c.imageCopies, 1);
assert.equal(c.inventedSpectralClock, false);
assert.equal(c.hostOwnsNativeThreading, true);
assert.equal(c.coreForcedClose, false);
const v = a.receiveValidation;
assert.equal(v.focusedTests, 14);
assert.equal(v.skipped, 0);
assert.equal(v.strictBuildAndHints, true);
assert.equal(v.streamWindow.events, 4097);
assert.equal(v.streamWindow.cachedHistory, 0);
assert.equal(v.sourceLayout.nativeFields, 49);
assert.equal(v.sourceLayout.compilerAbiTest, false);
assert.equal(v.sourceLayout.proseVersion, "12");
assert.equal(v.sourceLayout.headerVersion, "13.1.0");
assert.equal(v.browserWorker.actualModuleWorker, true);
assert.equal(v.authenticatedGateway.authenticatedWorkerHttp, true);
assert.equal(v.isolatedCoreInstall.offlineTarballInstall, "passed");
assert.deepEqual(v.isolatedCoreInstall.installedPackages, ["health-codec"]);
assert.equal(v.selectedBundle.otherDeviceProfiles, false);
assert.equal(v.selectedBundle.hardwareSdk, false);
assert.equal(v.selectedBundle.ffiBackend, false);
assert.equal(v.nativeSdkExecuted, false);
assert.equal(v.physicalHardware, false);
const current = b.clarius_work;
if (current.finalAudit)
  assert.equal(
    current.receiveAudit,
    "packages/health-codec/evidence/audits/clarius-cast-receive-audit.json",
  );
else assert.deepEqual(current, a);
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + n + ".json", root)).clarius_work,
    current,
  );
assert.ok(m.commonHandles.some((h) => h.name === "clariusCastDevice"));
assert.ok(
  m.routes.some((r) => r.entrypoints.includes("health-codec/local/clarius")),
);
assert.ok(pkg.exports["./local/clarius"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    priority: 9,
    candidate: "clarius",
    completedSteps: "2/3",
    receiveAdapter: true,
    nativeSdkBinding: false,
    focusedTests: 14,
    sourceFields: 49,
    physicalHardware: false,
  }),
);
