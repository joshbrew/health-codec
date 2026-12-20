import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/amti-step2-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json");
assert.equal(a.completedSteps, 2);
assert.equal(a.totalSteps, 3);
const v = a.validation;
assert.equal(v.parserTests + v.newCommonTests + v.newNodeTests, 33);
assert.equal(v.totalFocusedTests, 33);
assert.equal(v.relatedTekscanWorkerRegressions, 10);
for (const k of [
  "stridedNativeMatrix",
  "fullMatrixReferencesShared",
  "oneExclusiveCursor",
  "finiteStreams",
  "criticalSourceHeaderIdentityFenced",
  "exactProgressAndGeometryFenced",
  "concreteNativeHints",
  "lateSetupClosed",
])
  assert.equal(a.common[k], true, k);
assert.equal(a.common.profileConsumesRows, false);
assert.equal(a.common.unitInference, false);
assert.equal(a.common.unitConversion, false);
for (const k of [
  "emptyStartup",
  "readonlyFdIdentitySizeMtimeChecks",
  "metadataSentOnce",
  "ownedArraysTransferred",
  "normalCloseAcknowledged",
  "forcedCloseAwaitsActualExit",
  "sharedLifecycleWithTekscan",
])
  assert.equal(a.native[k], true, k);
assert.equal(a.native.maxPending, 1);
assert.equal(a.native.perColumnMatrixCopies, 0);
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
  "all32Slots",
  "finiteLastBatch",
  "hostFixedBatchRows",
  "ungrantedCommandBlocked",
])
  assert.equal(v.actualBrowserHttp[k], true, k);
assert.equal(v.actualBrowserHttp.source, "authorized-owner");
assert.equal(v.actualBrowserHttp.declaredForceUnit, "lbf");
assert.equal(v.actualBrowserHttp.nativeUnitFlag, 1);
for (const k of [
  "strictCoreAndNodeHints",
  "readonlyHashUnchanged",
  "forcedAbortDeadlineAndReopen",
  "isolatedCoreNodeInstall",
  "acknowledgedServerCleanup",
])
  assert.equal(v[k], true, k);
assert.equal(v.reference.cells, 6000);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.workspaceLinks, false);
assert.equal(v.physicalHardware, false);
const work = b.amti_direct_work;
assert.ok(work.completedSteps >= 2);
if (work.completedSteps === 2) {
  assert.equal(work.scope, a.scope);
  assert.deepEqual(work.validation, v);
}
for (const p of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + p + ".json")).amti_direct_work, work);
const t = b.priority_plan.priorities
  .find((p) => p.number === 8)
  .targets.find((t) => t.id === "amti");
assert.deepEqual(
  t.increments.slice(0, 2).map((i) => i.status),
  ["implemented", "implemented"],
);
if (work.completedSteps === 2) assert.deepEqual(t.remaining, a.remaining);
for (const p of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(p, root));
const pkg = await read("package.json", core),
  node = await read("packages/health-codec-node/package.json");
assert.ok(pkg.files.includes("docs/motion/AMTI-ROUTES.md"));
assert.ok(pkg.files.includes("evidence/audits/amti-step2-audit.json"));
assert.ok(node.exports["./amti"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
const guide = await readFile(new URL("docs/motion/AMTI-ROUTES.md", core), "utf8");
for (const text of [
  "step2/3",
  "amtiBsfDevice",
  "stride",
  "33 focused AMTI tests",
  "fileClosed",
  "Fixed metadata",
  "Tekscan",
  "priority1",
])
  assert.ok(guide.includes(text), text);
console.log(
  JSON.stringify({
    amtiSelectedStep: "2/3",
    focusedTests: 33,
    relatedTekscanWorkerRegressions: 10,
    sharedNativeMatrix: true,
    actualBrowserHttp: true,
    ownedArrayTransfers: true,
    acknowledgedAndForcedExit: true,
    mirrors: 4,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
