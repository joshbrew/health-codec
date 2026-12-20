import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
const core = new URL("../", import.meta.url),
  root = new URL("../../../", import.meta.url),
  read = async (p, base = core) =>
    JSON.parse(await readFile(new URL(p, base), "utf8")),
  a = await read("evidence/audits/interson-final-audit.json"),
  old = await read("evidence/audits/interson-step2-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  pkg = await read("package.json"),
  npkg = await read("../health-codec-node/package.json");
assert.equal(a.status, "partial_gated");
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.selectedBaselineComplete, true);
assert.ok(a.increments.every((i) => i.status === "implemented"));
for (const key of [
  "source",
  "contract",
  "validation",
  "commonContract",
  "gatewayContract",
  "sourceValidation",
])
  assert.deepEqual(a[key], old[key]);
for (const key of ["directAccessImplemented", "nativeSdkImplemented"])
  assert.equal(a[key], false);
for (const key of [
  "rfCodecImplemented",
  "commonSourceImplemented",
  "gatewayReceiveImplemented",
])
  assert.equal(a[key], true);
const c = a.finalContract;
for (const key of [
  "lowLevelBusyPreservesActiveRead",
  "perReadAbortListener",
  "header2MetadataPreserved",
  "duplicateOpaqueMetadataPreserved",
  "nativeGeometryUnmodified",
  "fullUnsignedClockPreserved",
  "optionalNodeBuiltinsOnly",
  "separateLocalAndRpcBudgets",
  "hostOwnsCrossDefinitionResources",
])
  assert.equal(c[key], true);
for (const key of [
  "acquisitionClockInferred",
  "physicalCalibrationInferred",
  "browserRawTcp",
  "sdkLoaded",
  "sdkRedistributed",
  "autoReconnect",
])
  assert.equal(c[key], false);
assert.equal(c.controlWrites, 0);
for (const [path, expected] of Object.entries(c.runtimeContractHashes))
  assert.equal(
    createHash("sha256")
      .update(await readFile(new URL(path, root)))
      .digest("hex"),
    expected,
    path,
  );
const v = a.finalValidation;
assert.equal(v.addedTcpTests, 2);
assert.equal(v.coreAndAffectedTests, 100);
assert.equal(v.tcpAndAffectedTests, 22);
assert.equal(v.totalFocusedAndAffected, 122);
assert.equal(v.skipped, 0);
assert.equal(v.strictBuildAndHints, true);
assert.equal(v.reference.sourceHashesChecked, 38);
assert.equal(v.reference.frames, 2);
assert.equal(v.reference.samples, 753664);
assert.equal(v.reference.metadataEntries, 22);
assert.equal(v.reference.actualLoopbackTcp, true);
assert.equal(v.reference.controlWrites, 0);
assert.equal(v.reference.cleanClose, true);
assert.equal(v.reference.vendorSdk, false);
assert.equal(v.authenticatedGateway.authenticatedWorkerHttp, true);
for (const proof of [v.isolatedCoreInstall, v.isolatedGatewayInstall]) {
  assert.equal(proof.offlineTarballInstall, "passed");
  assert.equal(proof.optionalBackendsInstalled, false);
  assert.equal(proof.workspaceLinks, false);
}
assert.equal(v.browserWorker.actualModuleWorker, true);
assert.equal(v.selectedBundle.decoderOnlyBytes, 2083);
assert.equal(v.selectedBundle.optionalBackends, false);
assert.equal(v.physicalHardware, false);
assert.equal(a.gatedCandidates.length, 12);
assert.equal(new Set(a.gatedCandidates.map((c) => c.id)).size, 12);
for (const name of [
  "health-codec-integration-backlog",
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + name + ".json", root)).interson_work,
    a,
  );
const candidate = b.ultrasound_candidate_audit.candidates.find(
  (c) => c.id === "interson",
);
assert.equal(candidate.completed_steps, 3);
assert.equal(candidate.selected_baseline_complete, true);
assert.equal(candidate.implemented, false);
assert.equal(candidate.implementation_status, "partial_gated");
const p9 = b.priority_plan.priorities.find((p) => p.number === 9);
assert.equal(p9.status, "partial_gated");
assert.equal(
  p9.targets.find((t) => t.id === "ultrasound-exporters").status,
  "partial_gated",
);
assertPriorityReached(b.priority_plan, 9);
assert.ok(pkg.files.includes("evidence/audits/interson-final-audit.json"));
assert.ok(pkg.exports["./local/interson"] && npkg.exports["./interson"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const path of a.implementationRefs) await stat(new URL(path, root));
console.log(
  JSON.stringify({
    priority: 9,
    candidate: "interson",
    selectedScope: "3/3",
    overall: "partial_gated",
    directUsb: false,
    tests: 122,
    referenceSamples: 753664,
    activePriority: b.priority_plan.active_priority,
    next: b.priority_plan.active_target,
  }),
);
