import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url);
const read = async (p, base = root) =>
  JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/moticon-endpoint-step1-audit.json", core),
  v = a.validation;
assert.equal(a.completedSteps, 1);
assert.equal(a.totalSteps, 3);
assert.equal(a.rawEndpointCoreImplemented, true);
for (const k of [
  "directBleImplemented",
  "protobufSchemasIncluded",
  "nodeTcpListenerImplemented",
])
  assert.equal(a[k], false, k);
assert.equal(a.contract.payload, "opaque-protobuf");
assert.equal(a.contract.schema, "not-provided");
assert.equal(a.contract.maxWorkspaceBytes, 65537);
assert.equal(a.contract.canonicalCrossIntegrationByteLease, true);
assert.equal(a.contract.newRuntimeDependencies, 0);
assert.deepEqual(a.contract.commonGetters, ["activity", "profile"]);
assert.equal(v.newFocusedTests + v.relatedTests, 60);
assert.equal(v.totalFocusedTests, 60);
assert.equal(v.strictCoreAndNodeHints, true);
assert.equal(v.isolatedCoreInstall, true);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.physicalHardware, false);
assert.equal(v.vendorSdkExecuted, false);
for (const k of [
  "actualModuleWorker",
  "opaqueSchema",
  "noProfilePulls",
  "allMessagesRetained",
  "sharedPayload",
  "exactBytes",
  "hostReceipt",
  "localOrder",
  "coalescedDemand",
  "activityRawIdentity",
  "sourcePinned",
  "portClosed",
  "workspaceFreed",
  "nativeAcquisitionNotClaimed",
])
  assert.equal(v.actualBrowserWorker[k], true, k);
assert.equal(v.independentFramingReference.messages, 512);
assert.equal(v.independentFramingReference.synthetic, true);
assert.equal(v.independentFramingReference.originalDeviceCapture, false);
assert.equal(
  v.independentFramingReference.sha256,
  "8263b8fe06127a77251fdddda6bb266c60e77d00ec1177266671def725f2b08b",
);
const b = await read("docs/health-codec-integration-backlog.json"),
  w = b.moticon_direct_work;
assert.ok(w.completedSteps >= 1);
assert.equal(w.rawEndpointCoreImplemented, true);
if (w.completedSteps === 1) {
  assert.equal(w.scope, a.scope);
  assert.deepEqual(w.validation, v);
} else
  assert.equal(
    w.step1Audit,
    "packages/health-codec/evidence/audits/moticon-endpoint-step1-audit.json",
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
assert.equal(t.increments[0].status, "implemented");
if (w.completedSteps === 1) assert.deepEqual(t.remaining, a.remaining);
for (const p of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(p, root));
const pkg = await read("package.json", core);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.ok(pkg.exports["./local/moticon-endpoint"]);
for (const f of ["docs/motion/MOTICON-ENDPOINT.md", "evidence/audits/moticon-endpoint-step1-audit.json"])
  assert.ok(pkg.files.includes(f));
const c = await read("evidence/coverage/moticon-coverage.json", core);
assert.ok(c.publicImports.includes("health-codec/local/moticon-endpoint"));
const text = await readFile(new URL("docs/motion/MOTICON-ENDPOINT.md", core), "utf8");
for (const s of ["opaque protobuf", "step2", "16", "44", "512"])
  assert.ok(text.includes(s), s);
console.log(
  JSON.stringify({
    moticonSelectedStep: "1/3",
    opaqueEndpointCore: true,
    directBle: false,
    sensorSchemas: false,
    nodeListener: false,
    newTests: 16,
    relatedTests: 44,
    mirrors: 4,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
