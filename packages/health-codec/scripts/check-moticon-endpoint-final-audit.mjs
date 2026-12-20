import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url);
const read = async (p, base = root) =>
  JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/moticon-endpoint-final-audit.json", core),
  v = a.validation;
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.status, "partial_gated");
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.nodeTcpListenerImplemented, true);
assert.equal(a.rawEndpointCoreImplemented, true);
assert.equal(a.directBleImplemented, false);
assert.equal(a.protobufSchemasIncluded, false);
assert.equal(a.newPublicImports, 0);
assert.equal(a.newRuntimeDependencies, 0);
assert.equal(a.implicitDownloads, 0);
assert.equal(v.newFinalTests + v.relatedNodeTests + v.relatedCoreTests, 92);
assert.equal(v.totalFocusedTests, 92);
assert.equal(v.strictCoreAndNodeHints, true);
assert.equal(v.physicalHardware, false);
assert.equal(v.realPhone, false);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.closeBeforeFailedBindAcknowledged, true);
assert.equal(v.ipv6CanonicalLiteral, true);
assert.equal(v.idleAbortWorkspaceFreed, true);
assert.equal(v.fixedPortPartialAbortReopenCycles, 12);
assert.equal(v.backpressure.syntheticEnvelopes, 4096);
assert.equal(v.backpressure.wireBytes, 499592);
assert.equal(v.backpressure.originalDeviceCapture, false);
for (const k of [
  "everyRawEnvelopeCompared",
  "concatenatedHashMatched",
  "noIdleChunkDelivery",
  "observedNodeBufferWithin65536",
  "finDrained",
])
  assert.equal(v.backpressure[k], true, k);
assert.equal(
  v.backpressure.expectedSha256,
  "50f62ce34396f30bba84a2971f47db0a26225cb4810752a58a26f339e9851f80",
);
for (const k of [
  "actualModuleWorker",
  "actualTcpListener",
  "authenticatedWorkerHttp",
  "opaqueSchema",
  "exactBytes",
  "typedPayload",
  "allEnvelopesRetained",
  "sourcePinned",
  "localOrder",
  "hostReceipt",
])
  assert.equal(v.actualBrowserWorkerHttp[k], true, k);
assert.equal(v.isolatedCoreNodeInstall.offlineTarballInstall, "passed");
assert.equal(v.isolatedCoreNodeInstall.workspaceLinks, false);
assert.equal(v.isolatedCoreNodeInstall.optionalBackendsInstalled, false);
assert.deepEqual(
  v.isolatedCoreNodeInstall.proof.workerShutdown,
  v.actualServerWorkerShutdown,
);
for (const k of [
  "actualServerWorkerShutdown",
  "pendingReadSettled",
  "actualListenerPortRebound",
])
  assert.equal(v.actualServerWorkerShutdown[k], true, k);
assert.equal(v.actualServerWorkerShutdown.forced, false);
assert.equal(a.contract.nativeTools, ".api");
assert.equal(a.contract.payload, "opaque-protobuf");
assert.equal(a.contract.physicalAcquisitionStopClaim, false);
const b = await read("docs/health-codec-integration-backlog.json"),
  w = b.moticon_direct_work;
assert.equal(w.completedSteps, 3);
assert.equal(w.selectedBaselineComplete, true);
assert.equal(w.status, "partial_gated");
assert.equal(w.scope, a.scope);
assert.deepEqual(w.validation, v);
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
]) {
  const j = await read("docs/" + name + ".json");
  assert.deepEqual(j.moticon_direct_work, w);
  assert.deepEqual(j.bedside_monitor_work, b.bedside_monitor_work);
}
const p = b.priority_plan.priorities.find((p) => p.number === 8),
  t = p.targets.find((t) => t.id === "moticon-live");
assert.equal(p.status, "partial_gated");
assert.equal(t.status, "partial_gated");
assert.ok(
  p.targets.every((t) => ["partial_gated", "access_gated"].includes(t.status)),
);
assert.deepEqual(
  t.increments.map((i) => i.status),
  ["implemented", "implemented", "implemented"],
);
assert.deepEqual(t.remaining, a.remaining);
for (const f of a.followups)
  assert.deepEqual(
    b.priority_plan.access_followups.find((x) => x.id === f.id),
    f,
  );
for (const ref of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(ref, root));
const pkg = await read("package.json", core),
  node = await read("packages/health-codec-node/package.json");
for (const f of [
  "docs/motion/MOTICON-ENDPOINT-AUDIT.md",
  "evidence/audits/moticon-endpoint-final-audit.json",
])
  assert.ok(pkg.files.includes(f));
assert.ok(
  node.scripts["test:moticon-endpoint"].includes(
    "moticon-endpoint-final.test.mjs",
  ),
);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(node.dependencies ?? {}, {});
const coverage = await read("evidence/coverage/moticon-coverage.json", core);
assert.equal(coverage.endpointSelectedBaselineComplete, true);
assert.equal(coverage.endpointOverallStatus, "partial_gated");
const guide = await readFile(
  new URL("docs/motion/MOTICON-ENDPOINT-AUDIT.md", core),
  "utf8",
);
for (const s of [
  "3/3",
  "partial/contract-gated",
  "Six new",
  "86related",
  "499,592",
  "priority1",
  "priority9",
  "common.proto/service.proto",
])
  assert.ok(guide.toLowerCase().includes(s.toLowerCase()), s);
console.log(
  JSON.stringify({
    moticonSelectedBaseline: "3/3",
    overall: "partial_gated",
    newFinalTests: 6,
    relatedTests: 86,
    stressFrames: 4096,
    wireBytes: 499592,
    mirrors: 4,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
