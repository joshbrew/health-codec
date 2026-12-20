import { assertPriorityReached } from './assert-priority-reached.mjs';
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, b = core) =>
    JSON.parse(await readFile(new URL(p, b), "utf8"));
const a = await read("evidence/audits/clarius-final-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  m = await read("src/integrations/clarius/integration.json");
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.nativeHostBindingImplemented, true);
assert.equal(a.castLiveImplemented, true);
assert.equal(a.solumLiveImplemented, false);
assert.ok(a.increments.every((i) => i.status === "implemented"));
assert.equal(a.sourceAudit, "packages/health-codec/evidence/audits/clarius-step1-audit.json");
assert.equal(a.sidecarAudit, "packages/health-codec/evidence/audits/clarius-step2-audit.json");
assert.equal(
  a.receiveAudit,
  "packages/health-codec/evidence/audits/clarius-cast-receive-audit.json",
);
const c = a.nativeContract;
assert.equal(c.structs, 8);
assert.equal(c.fields, 69);
assert.equal(c.canonicalWire, "health-wire-v1");
assert.equal(c.wireMaxBytes, 50331648);
assert.equal(c.callbackQueueReservations, true);
assert.equal(c.immediateFaultNotification, true);
assert.equal(c.mainThreadNativeCleanup, true);
assert.equal(c.nativeForcedClose, true);
assert.equal(c.noBackgroundDrain, true);
assert.equal(c.noImplicitControls, true);
assert.equal(c.vendorPython, false);
assert.equal(c.selectedRuntimeVersionQuery, null);
const v = a.nativeValidation;
assert.equal(v.focusedTests, 36);
assert.equal(v.nativeTests + v.sharedTests + v.callbackRegressions, 36);
assert.equal(v.skipped, 0);
assert.equal(v.strictBuildAndHints, true);
assert.equal(v.layout.nativeStructures, 8);
assert.equal(v.layout.nativeFieldOffsets, 69);
assert.equal(v.layout.sizeAlignmentAndOffsetFacts, 85);
assert.equal(v.vendorSdk.actualVendorSdk, true);
assert.equal(v.vendorSdk.initialized.initStatus, 0);
assert.equal(v.vendorSdk.initialized.destroyStatus, 0);
assert.equal(v.vendorSdk.endpointContacted, false);
assert.equal(v.vendorSdk.physicalProbe, false);
assert.equal(v.vendorAsset.publisherDigestMatched, true);
assert.equal(v.vendorAsset.headersMatchedPinnedSource, true);
assert.equal(v.browserWorker.actualModuleWorker, true);
assert.equal(v.browserWorker.demandDrivenSource, true);
assert.equal(v.authenticatedGateway.compiledNativeCallbackPeer, true);
assert.equal(v.authenticatedGateway.cleanProcessExit, true);
assert.equal(v.isolatedInstall.offlineTarballInstall, "passed");
assert.deepEqual(v.isolatedInstall.installedPackages, [
  "health-codec",
  "health-codec-node",
]);
assert.equal(v.isolatedInstall.optionalBackendsInstalled, false);
assert.equal(v.vendorSdkDistributed, false);
assert.equal(v.physicalHardware, false);
assert.equal(v.liveEndpointAcceptance, false);
for (const bundle of Object.values(v.selectedBundles)) {
  assert.equal(bundle.hardwareSdk, false);
  assert.equal(bundle.otherDeviceProfiles, false);
  assert.equal(bundle.optionalBackend, false);
}
assert.deepEqual(b.clarius_work, a);
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
]) {
  const mirror = await read("docs/" + n + ".json", root);
  assert.deepEqual(mirror.clarius_work, a);
  assert.deepEqual(mirror.cephasonics_work, b.cephasonics_work);
}
const candidate = b.ultrasound_candidate_audit.candidates.find(
  (c) => c.id === "clarius",
);
assert.equal(candidate.implemented, true);
assert.equal(candidate.completed_steps, 3);
assert.equal(candidate.physical_acceptance, false);
assertPriorityReached(b.priority_plan, 9);
const target = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "ultrasound-exporters");
assert.ok(
  b.ultrasound_candidate_audit.candidates.some(
    (c) => c.id === target.active_candidate,
  ),
);
assert.ok(b[target.work_ref]);
for (const name of [
  "clariusRawDevice",
  "clariusSidecarDevice",
  "clariusCastDevice",
  "clariusCastSourceDevice",
  "clariusCastNativeDevice",
])
  assert.ok(m.commonHandles.some((h) => h.name === name));
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    priority: 9,
    completed: "Clarius selected baseline3/3",
    focusedTests: 36,
    nativeFields: 69,
    realSdkInitDestroy: true,
    physicalAcceptance: false,
    next: target.active_candidate,
  }),
);
