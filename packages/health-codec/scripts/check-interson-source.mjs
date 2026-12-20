import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const core = new URL("../", import.meta.url),
  root = new URL("../../../", import.meta.url),
  read = async (p, b = core) =>
    JSON.parse(await readFile(new URL(p, b), "utf8"));
const a = await read("evidence/audits/interson-step2-audit.json"),
  old = await read("evidence/audits/interson-step1-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  m = await read("src/integrations/interson/integration.json"),
  pkg = await read("package.json"),
  npkg = await read("../health-codec-node/package.json");
assert.equal(a.completedSteps, 2);
assert.equal(a.totalSteps, 3);
assert.equal(a.currentStep, 3);
assert.equal(a.selectedBaselineComplete, false);
assert.equal(a.commonSourceImplemented, true);
assert.equal(a.gatewayReceiveImplemented, true);
assert.equal(a.directAccessImplemented, false);
assert.equal(a.nativeSdkImplemented, false);
assert.equal(a.sourceAudit, "packages/health-codec/evidence/audits/interson-step1-audit.json");
assert.deepEqual(a.source, old.source);
assert.deepEqual(a.validation, old.validation);
assert.deepEqual(a.contract, old.contract);
const c = a.commonContract;
assert.deepEqual(c.metrics, ["imaging", "events", "profile"]);
assert.equal(c.concreteSourceTools, true);
assert.equal(c.profileConsumesFrame, false);
assert.equal(c.nativeDtoSnapshot, true);
assert.equal(c.aliasedBackingCopiedOnce, true);
assert.equal(c.fullBackingBudgeted, true);
assert.equal(c.sourceClockConverted, false);
assert.equal(c.maxNativeBytes, 16777216);
assert.equal(c.maxNativeNodes, 16384);
assert.equal(c.maxNativeDepth, 16);
assert.equal(c.sharedOwnedInputLifecycle, true);
assert.equal(c.fileErrorPolicyPreserved, true);
assert.equal(c.upstreamUnconfirmedCleanupPreserved, true);
assert.equal(c.sameDefinitionReopenBlockedUntilCleanupConfirmed, true);
assert.equal(c.lateCleanupConfirmation, true);
assert.equal(c.cachedFrames, 0);
assert.equal(c.prefetch, false);
const g = a.gatewayContract;
assert.equal(g.selectedScalar, "int16");
assert.equal(g.fullFrameOnly, true);
assert.equal(g.setupRetargetAllowed, false);
assert.equal(g.bigEndianPixelsNormalized, true);
assert.equal(g.originalWireAndEndianPreserved, true);
assert.equal(g.unselectedMessagesAreEvents, true);
assert.equal(g.controlWrites, 0);
assert.equal(g.sdkLoaded, false);
assert.equal(g.provenanceInferredFromName, false);
const v = a.sourceValidation;
assert.equal(v.newCoreTests, 16);
assert.equal(v.newTcpTests, 8);
assert.equal(v.newFocusedTests, 24);
assert.equal(v.affectedRegressions, 96);
assert.equal(v.totalFocusedAndAffected, 120);
assert.equal(v.skipped, 0);
assert.equal(v.strictBuildAndHints, true);
assert.equal(v.streamWindow.rfFrames, 129);
assert.equal(v.browserWorker.actualModuleWorker, true);
assert.equal(v.browserWorker.ownedNativeDto, true);
assert.equal(v.authenticatedGateway.authenticatedWorkerHttp, true);
assert.equal(v.authenticatedGateway.actualLoopbackTcp, true);
for (const [proof, names] of [
  [v.isolatedCoreInstall, ["health-codec"]],
  [v.isolatedGatewayInstall, ["health-codec", "health-codec-node"]],
]) {
  assert.equal(proof.offlineTarballInstall, "passed");
  assert.deepEqual(proof.installedPackages, names);
  assert.equal(proof.optionalBackendsInstalled, false);
  assert.equal(proof.workspaceLinks, false);
}
assert.equal(v.selectedBundle.decoderOnlyBytes, 2083);
assert.equal(v.selectedBundle.otherProfiles, false);
assert.equal(v.selectedBundle.optionalBackends, false);
assert.equal(v.physicalHardware, false);
const current = b.interson_work;
if (current.completedSteps === 2) assert.deepEqual(current, a);
else {
  assert.ok(current.completedSteps > 2);
  assert.deepEqual(current.sourceValidation, v);
  assert.deepEqual(current.commonContract, c);
}
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + name + ".json", root)).interson_work,
    current,
  );
const candidate = b.ultrasound_candidate_audit.candidates.find(
  (c) => c.id === "interson",
);
assert.equal(candidate.completed_steps, current.completedSteps);
assert.equal(candidate.work_ref, "interson_work");
assert.equal(candidate.implemented, false);
for (const name of ["intersonRfDevice", "intersonOpenIgtLinkDevice"])
  assert.ok(m.commonHandles.some((h) => h.name === name));
assert.ok(pkg.exports["./local/interson"]);
assert.ok(npkg.exports["./interson"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    priority: 9,
    candidate: "interson",
    steps: "2/3",
    commonSource: true,
    receiveOnlyGateway: true,
    newFocusedTests: 24,
    affectedRegressions: 96,
    directUsb: false,
    next: "final resource/clock/package audit",
  }),
);
