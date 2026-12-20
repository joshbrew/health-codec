import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/kistler-final-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  v = a.validation,
  w = b.kistler_direct_work;
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.status, "partial_gated");
assert.equal(
  v.parserTests +
    v.newCommonTests +
    v.newNodeTests +
    v.finalCoreTests +
    v.finalNodeTests,
  38,
);
assert.equal(v.totalFocusedTests, 38);
assert.equal(v.structuralCommonBatches, 4096);
assert.deepEqual(
  [
    v.syntheticWorker.rows,
    v.syntheticWorker.scalarCells,
    v.syntheticWorker.batches,
  ],
  [8192, 65536, 64],
);
for (const k of [
  "singleWorker",
  "everyScalarCompared",
  "everyPlanarRangeCompared",
  "rawHashMatches",
  "sourceHashUnchanged",
  "abortAdmittedReadExitAndReopen",
])
  assert.equal(v.syntheticWorker[k], true, k);
assert.equal(v.syntheticWorker.idlePulls, 0);
assert.equal(v.syntheticWorker.hardwareBenchmark, false);
assert.equal(v.syntheticWorker.peakRamMeasured, false);
assert.equal(a.finalHardening.tableDimensionSlots, 2);
assert.equal(a.finalHardening.deviceStringSlots, 3);
assert.equal(a.finalHardening.maxDeviceStringLength, 255);
assert.equal(a.finalHardening.customStringIteratorsInvoked, false);
assert.equal(a.finalHardening.criticalIdentityBoundedBeforeExpansion, true);
assert.equal(a.finalHardening.rawViewCapturedOnceAtSetup, true);
assert.equal(a.finalHardening.allMetadataRecheckedEveryBatch, false);
for (const k of [
  "actualBrowserReadonlyHttp",
  "sharedMatrix",
  "sharedHeader",
  "nanPayload",
  "all16Slots",
  "finiteLastBatch",
  "hostFixedBatchRows",
  "ungrantedCommandBlocked",
])
  assert.equal(v.actualBrowserHttp[k], true, k);
assert.equal(v.reference.cells, 4000);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.workspaceLinks, false);
assert.equal(v.physicalHardware, false);
assert.equal(v.vendorSdkExecuted, false);
assert.equal(v.isolatedCoreNodeInstall, true);
assert.equal(w.completedSteps, 3);
assert.equal(w.status, a.status);
assert.equal(w.scope, a.scope);
assert.deepEqual(w.validation, v);
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
]) {
  const d = await read("docs/" + name + ".json");
  assert.deepEqual(d.kistler_direct_work, w);
  assert.deepEqual(d.novel_live_work, b.novel_live_work);
}
const p = b.priority_plan.priorities.find((p) => p.number === 8),
  t = p.targets.find((t) => t.id === "kistler");
assert.equal(t.status, "partial_gated");
assert.deepEqual(
  t.increments.map((i) => i.status),
  ["implemented", "implemented", "implemented"],
);
assert.deepEqual(t.remaining, a.remaining);
assert.ok(p.targets.some((t) => t.id === "novel-live"));
for (const id of [
  "kistler-direct-com",
  "kistler-device-local-ethernet",
  "kistler-other-exports-calibration",
  "kistler-server-cleanup-budgets",
])
  assert.ok(b.priority_plan.access_followups.some((f) => f.id === id));
for (const path of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(path, root));
const pkg = await read("package.json", core);
assert.deepEqual(pkg.dependencies ?? {}, {});
for (const f of ["docs/motion/KISTLER-AUDIT.md", "evidence/audits/kistler-final-audit.json"])
  assert.ok(pkg.files.includes(f));
assert.ok(pkg.scripts["test:kistler"].includes("kistler-final.test.mjs"));
assert.ok(
  (await read("packages/health-codec-node/package.json")).scripts[
    "test:kistler"
  ].includes("kistler-final.test.mjs"),
);
const guide = await readFile(new URL("docs/motion/KISTLER-AUDIT.md", core), "utf8");
for (const s of [
  "38 focused Kistler tests",
  "4096",
  "8192",
  "65536",
  "partial / contract-gated",
  "3s/5s",
  "priority1",
  "Novel live access",
])
  assert.ok(guide.includes(s), s);
console.log(
  JSON.stringify({
    kistlerSelectedBaseline: "3/3",
    overall: "partial_gated",
    focusedTests: 38,
    mirrors: 4,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
