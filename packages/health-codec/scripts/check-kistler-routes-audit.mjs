import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/kistler-step2-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  v = a.validation,
  w = b.kistler_direct_work;
assert.equal(a.completedSteps, 2);
assert.equal(a.totalSteps, 3);
assert.equal(v.parserTests + v.newCommonTests + v.newNodeTests, 33);
assert.equal(v.totalFocusedTests, 33);
for (const k of [
  "fullMatrixReferencesShared",
  "rangesReferencesShared",
  "oneExclusiveCursor",
  "finiteStreams",
  "fullRawBackedMetadataAtSetup",
  "criticalIdentityPerBatch",
  "exactPlanarRangesPerBatch",
  "boundedOrdinaryBuffers",
  "concreteNativeHints",
  "lateSetupClosed",
])
  assert.equal(a.common[k], true, k);
for (const k of [
  "unitInference",
  "unitConversion",
  "calibration",
  "signChange",
  "timestampSynthesis",
  "profileConsumesRows",
  "nativeReadInterleavingAccepted",
])
  assert.equal(a.common[k], false, k);
assert.equal(a.common.stride, "batch.rows");
assert.equal(a.common.layout, "channel-major");
for (const k of [
  "emptyStartup",
  "readonlyFdIdentitySizeMtimeChecks",
  "metadataSentOnce",
  "ownedArraysTransferred",
  "normalCloseAcknowledged",
  "forcedCloseAwaitsActualExit",
  "sharedLifecycleWithAmtiTekscan",
])
  assert.equal(a.native[k], true, k);
assert.equal(a.native.channelReadsInsideOneOperation, 8);
assert.equal(a.native.maxPending, 1);
assert.equal(a.native.perChannelMatrixCopies, 0);
assert.equal(a.native.optionalBackendDependencies, 0);
assert.equal(a.native.totalProcessRamBoundClaim, false);
for (const k of [
  "actualBrowserReadonlyHttp",
  "sharedMatrix",
  "sharedHeader",
  "nativeNaN",
  "negativeZero",
  "infinity",
  "nanPayload",
  "all16Slots",
  "finiteLastBatch",
  "hostFixedBatchRows",
  "ungrantedCommandBlocked",
])
  assert.equal(v.actualBrowserHttp[k], true, k);
assert.equal(v.actualBrowserHttp.source, "authorized-owner");
assert.equal(v.actualBrowserHttp.layout, "channel-major");
assert.equal(v.actualBrowserHttp.stride, 2);
for (const k of [
  "strictCoreAndNodeHints",
  "acknowledgedServerCleanup",
  "readonlyHashUnchanged",
  "forcedAbortDeadlineAndReopen",
  "isolatedCoreNodeInstall",
])
  assert.equal(v[k], true, k);
assert.equal(v.reference.cells, 4000);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.workspaceLinks, false);
assert.equal(v.physicalHardware, false);
assert.ok(w.completedSteps >= 2);
if (w.completedSteps === 2) {
  assert.equal(w.scope, a.scope);
  assert.deepEqual(w.validation, v);
}
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + name + ".json")).kistler_direct_work,
    w,
  );
const t = b.priority_plan.priorities
  .find((p) => p.number === 8)
  .targets.find((t) => t.id === "kistler");
assert.deepEqual(
  t.increments.slice(0, 2).map((i) => i.status),
  ["implemented", "implemented"],
);
if (w.completedSteps === 2) assert.deepEqual(t.remaining, a.remaining);
for (const p of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(p, root));
const pkg = await read("package.json", core);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.ok(pkg.files.includes("docs/motion/KISTLER-ROUTES.md"));
assert.ok(pkg.files.includes("evidence/audits/kistler-step2-audit.json"));
assert.ok(
  (await read("packages/health-codec-node/package.json")).exports["./kistler"],
);
const guide = await readFile(new URL("docs/motion/KISTLER-ROUTES.md", core), "utf8");
for (const text of [
  "step2/3",
  "33 focused Kistler tests",
  "channel-major",
  "fileClosed",
  "stride",
  "priority1",
  "DataServer COM",
])
  assert.ok(guide.includes(text), text);
console.log(
  JSON.stringify({
    kistlerSelectedStep: "2/3",
    focusedTests: 33,
    sharedNativePlanarMatrix: true,
    actualBrowserHttp: true,
    ownedTransfers: true,
    mirrors: 4,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
