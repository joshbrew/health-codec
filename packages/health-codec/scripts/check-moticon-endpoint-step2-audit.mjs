import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url);
const read = async (p, base = root) =>
  JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/moticon-endpoint-step2-audit.json", core),
  v = a.validation;
assert.equal(a.completedSteps, 2);
assert.equal(a.totalSteps, 3);
assert.equal(a.nodeTcpListenerImplemented, true);
assert.equal(a.rawEndpointCoreImplemented, true);
assert.equal(a.directBleImplemented, false);
assert.equal(a.protobufSchemasIncluded, false);
assert.equal(v.newNodeTests + v.relatedNodeTests + v.relatedCoreTests, 86);
assert.equal(v.totalFocusedTests, 86);
assert.equal(v.strictCoreAndNodeHints, true);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.physicalHardware, false);
assert.equal(v.syntheticPhone, true);
assert.equal(v.realPhone, false);
const browser = v.actualBrowserWorkerHttp;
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
  "syntheticPhone",
])
  assert.equal(browser[k], true, k);
const installed = v.isolatedCoreNodeInstall;
assert.equal(installed.offlineTarballInstall, "passed");
assert.equal(installed.workspaceLinks, false);
assert.equal(installed.optionalBackendsInstalled, false);
assert.deepEqual(installed.installedPackages, [
  "health-codec",
  "health-codec-node",
]);
for (const k of [
  "actualTcpListener",
  "authenticatedWorkerHttp",
  "syntheticPhone",
  "exactAllEnvelopeBytes",
  "typedRawPayload",
  "emptyEnvelopePreserved",
  "sourcePinned",
  "localOrder",
  "hostReceiptOnly",
  "hostPolicyPinned",
  "ungrantedWriteRejected",
  "reopen",
  "canonicalWireOnly",
])
  assert.equal(installed.proof[k], true, k);
for (const k of [
  "readOnly",
  "noIdleDelivery",
  "allEnvelopesRetained",
  "drainCoreEnvelopesAfterFin",
  "canonicalByteOwner",
  "closeAcknowledgesListenerAndAllSockets",
])
  assert.equal(a.contract[k], true, k);
assert.equal(a.contract.protobuf, "opaque");
assert.equal(a.contract.nativeTools, ".api");
assert.equal(a.contract.jsPacketQueue, 0);
assert.equal(a.contract.newRuntimeDependencies, 0);
assert.equal(a.contract.implicitDownloads, 0);
assert.equal(a.contract.nativeAcquisitionStopped, false);
const b = await read("docs/health-codec-integration-backlog.json"),
  w = b.moticon_direct_work;
assert.ok(w.completedSteps >= 2);
assert.equal(w.nodeTcpListenerImplemented, true);
if (w.completedSteps === 2) {
  assert.equal(w.scope, a.scope);
  assert.deepEqual(w.validation, v);
} else
  assert.equal(
    w.step2Audit,
    "packages/health-codec/evidence/audits/moticon-endpoint-step2-audit.json",
  );
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + name + ".json")).moticon_direct_work,
    w,
  );
const t = b.priority_plan.priorities
  .find((p) => p.number === 8)
  .targets.find((t) => t.id === "moticon-live");
assert.ok(["in_progress", "partial_gated"].includes(t.status));
assert.equal(t.increments[1].status, "implemented");
if (w.completedSteps === 2) assert.deepEqual(t.remaining, a.remaining);
for (const p of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(p, root));
const pkg = await read("package.json", core),
  node = await read("packages/health-codec-node/package.json");
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(node.dependencies ?? {}, {});
assert.equal(
  node.exports["./moticon/endpoint"].import,
  "./src/moticon-endpoint.mjs",
);
for (const p of [
  "docs/motion/MOTICON-ENDPOINT-TCP.md",
  "evidence/audits/moticon-endpoint-step2-audit.json",
])
  assert.ok(pkg.files.includes(p));
assert.ok(node.files.includes("src") && node.files.includes("examples"));
const guide = await readFile(new URL("docs/motion/MOTICON-ENDPOINT-TCP.md", core), "utf8");
for (const s of [
  "17 new",
  "69related",
  "opaque",
  "partialBytes",
  "soft",
  "Step3/3",
  "priority1",
])
  assert.ok(guide.includes(s), s);
console.log(
  JSON.stringify({
    moticonSelectedStep: "2/3",
    incomingTcp: true,
    canonicalWorkerHttp: true,
    newTests: 17,
    relatedTests: 69,
    mirrors: 4,
    sensorSchemas: false,
    directBle: false,
    physicalHardware: false,
    optionalBackendsInstalled: 0,
  }),
);
