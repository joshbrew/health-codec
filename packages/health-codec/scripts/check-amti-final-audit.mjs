import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url);
const read = async (p, base = root) =>
  JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/amti-final-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json");
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.status, "partial_gated");
const v = a.validation;
assert.equal(
  v.parserTests +
    v.newCommonTests +
    v.newNodeTests +
    v.finalCoreTests +
    v.finalNodeTests,
  39,
);
assert.equal(v.totalFocusedTests, 39);
assert.equal(v.relatedTekscanWorkerRegressions, 10);
assert.equal(v.structuralCommonBatches, 4096);
assert.deepEqual(
  [
    v.syntheticWorker.rows,
    v.syntheticWorker.scalarCells,
    v.syntheticWorker.batches,
  ],
  [8192, 49152, 64],
);
for (const k of [
  "singleWorker",
  "rawHashMatches",
  "sourceHashUnchanged",
  "abortAdmittedReadExitAndReopen",
])
  assert.equal(v.syntheticWorker[k], true, k);
assert.equal(v.syntheticWorker.idlePulls, 0);
assert.equal(v.syntheticWorker.hardwareBenchmark, false);
assert.equal(v.syntheticWorker.peakRamMeasured, false);
for (const k of [
  "rawBackedFullMetadataAtSetup",
  "countAndHeaderAllocationFence",
  "criticalIdentityPerBatch",
  "sharedBuffersRejected",
  "hostErrorOffsetSanitized",
])
  assert.equal(a.finalHardening[k], true, k);
assert.equal(a.finalHardening.backingBytesPerBatchArray, 16777216);
assert.equal(a.finalHardening.allMetadataRecheckedEveryBatch, false);
for (const k of [
  "actualBrowserReadonlyHttp",
  "sharedMatrix",
  "sharedHeader",
  "nanPayload",
  "all32Slots",
  "ungrantedCommandBlocked",
  "hostFixedBatchRows",
])
  assert.equal(v.actualBrowserHttp[k], true, k);
assert.equal(v.actualBrowserBlob.nativeBlob, true);
assert.equal(v.actualBrowserBlob.eof, true);
assert.equal(v.reference.cells, 6000);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.workspaceLinks, false);
assert.equal(v.physicalHardware, false);
assert.equal(v.vendorSdkExecuted, false);
const work = b.amti_direct_work;
assert.equal(work.completedSteps, 3);
assert.equal(work.status, a.status);
assert.equal(work.scope, a.scope);
assert.deepEqual(work.validation, v);
for (const p of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + p + ".json")).amti_direct_work, work);
const plan = b.priority_plan,
  p = plan.priorities.find((p) => p.number === 8),
  t = p.targets.find((t) => t.id === "amti");
assert.equal(t.status, "partial_gated");
assert.deepEqual(
  t.increments.map((i) => i.status),
  ["implemented", "implemented", "implemented"],
);
assert.deepEqual(t.remaining, a.remaining);
assert.ok(p.targets.some((t) => t.id === "kistler"));
for (const id of [
  "amti-direct-sdk",
  "amti-other-exports-calibration",
  "amti-server-cleanup-budgets",
])
  assert.ok(plan.access_followups.find((f) => f.id === id));
for (const path of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(path, root));
const pkg = await read("package.json", core);
for (const file of ["docs/motion/AMTI-AUDIT.md", "evidence/audits/amti-final-audit.json"])
  assert.ok(pkg.files.includes(file));
assert.ok(pkg.scripts["test:amti"].includes("amti-final.test.mjs"));
assert.ok(
  (await read("packages/health-codec-node/package.json")).scripts[
    "test:amti"
  ].includes("amti-final.test.mjs"),
);
assert.deepEqual(pkg.dependencies ?? {}, {});
const guide = await readFile(new URL("docs/motion/AMTI-AUDIT.md", core), "utf8");
for (const text of [
  "39 focused AMTI tests",
  "4096",
  "8192",
  "partial / contract-gated",
  "SharedArrayBuffer",
  "16MiB",
  "priority1",
  "Kistler",
  "3s/5s",
])
  assert.ok(guide.includes(text), text);
console.log(
  JSON.stringify({
    amtiSelectedBaseline: "3/3",
    overall: "partial_gated",
    focusedTests: 39,
    relatedTekscanTests: 10,
    mirrors: 4,
    next: "priority8/Kistler1/3",
    physicalHardware: false,
  }),
);
