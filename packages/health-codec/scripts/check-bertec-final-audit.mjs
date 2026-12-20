import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const core = new URL("../", import.meta.url),
  root = new URL("../../../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/bertec-final-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json");
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.status, "partial_gated");
assert.equal(a.selectedBaselineComplete, true);
const v = a.validation;
assert.equal(
  v.coreTests + v.existingNodeTests + v.newControlTests + v.newNodeFinalTests,
  42,
);
assert.equal(v.totalFocusedTests, 42);
assert.equal(v.sharedProcessRegressions, 5);
assert.equal(v.structuralBatches, 4096);
for (const key of [
  "structuralOnly",
  "sharedNativeArrayReferences",
  "zeroIdlePulls",
  "registryPendingSetupCleanup",
  "failedLaunchOwnershipFenced",
  "readOverlapAndAbort",
  "requiredNativeMetadata",
  "strictCoreAndNodeHints",
  "acknowledgedBrowserServerCleanup",
  "isolatedCoreNodeInstall",
])
  assert.equal(v[key], true, key);
for (const key of [
  "physicalHardware",
  "physicalSynchronizedTiming",
  "vendorDllExecuted",
  "workspaceLinks",
])
  assert.equal(v[key], false, key);
assert.equal(v.optionalBackendsInstalled, 0);
for (const key of [
  "actualBrowserWorkerHttp",
  "ungrantedNativeCommandBlocked",
  "exactUInt64",
  "nanPayload",
  "negativeZero",
  "infinity",
  "pinStatus",
])
  assert.equal(v.actualBrowserHttp[key], true, key);
assert.equal(v.actualBrowserHttp.nativeChannels, 38);
assert.equal(v.actualBrowserHttp.syncMode, 32);
assert.equal(v.actualBrowserHttp.averaging, 5);
assert.ok(v.actualBrowserHttp.browserVersion);
assert.equal(v.actualBrowserCodec.actualModuleWorker, true);
assert.equal(v.actualBrowserCodec.exactFloatWords, true);
assert.equal(a.native.registryUsesActualExitOwner, true);
assert.equal(a.native.actualExitAwaited, true);
assert.equal(a.native.optionalBackendDependenciesAdded, 0);
assert.equal(a.resources.maxRawBatchBytes, 256 * (8 + 168 * 32));
assert.equal(a.resources.maxRawCapacityBytes, 8192 * (8 + 168 * 32));
assert.equal(a.resources.totalProcessRamBoundClaim, false);
assert.equal(a.resources.maxPending, 1);
assert.equal(a.server.forcedWorkerKillProvesNativeExit, false);
assert.equal(a.server.workerCleanupBudgetMs, 3000);
const work = b.bertec_direct_work;
assert.equal(work.completedSteps, 3);
assert.equal(work.scope, a.scope);
assert.deepEqual(work.validation, v);
for (const p of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + p + ".json")).bertec_direct_work,
    work,
  );
const t = b.priority_plan.priorities
  .find((p) => p.number === 8)
  .targets.find((t) => t.id === "bertec-depth");
assert.equal(t.status, a.status);
assert.deepEqual(
  t.increments.map((i) => i.status),
  ["implemented", "implemented", "implemented"],
);
assert.deepEqual(t.remaining, a.remaining);
for (const id of [
  "bertec-generated-clock-output",
  "bertec-layout-processing",
  "bertec-calibration-logs",
  "bertec-server-cleanup-budgets",
])
  assert.ok(b.priority_plan.access_followups.some((f) => f.id === id));
for (const p of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(p, root));
const pkg = await read("package.json", core);
for (const p of ["docs/motion/BERTEC-AUDIT.md", "evidence/audits/bertec-final-audit.json"])
  assert.ok(pkg.files.includes(p));
assert.ok(pkg.scripts["test:bertec"].includes("bertec-final.test.mjs"));
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.equal(
  (await read("src/integrations/bertec/integration.json", core)).guide,
  "../../../docs/motion/BERTEC-AUDIT.md",
);
const guide = await readFile(new URL("docs/motion/BERTEC-AUDIT.md", core), "utf8");
for (const text of [
  "3/3",
  "partial/gated",
  "42 focused Bertec tests",
  "4096",
  "actual process exit",
  "AMTI",
  "priority1",
  "quarantines",
])
  assert.ok(guide.includes(text), text);
console.log(
  JSON.stringify({
    selectedBertecControls: "3/3",
    overall: a.status,
    focusedTests: 42,
    sharedProcessRegressions: 5,
    structuralBatches: 4096,
    actualBrowserWorkerHttp: true,
    actualExitCleanupOwner: true,
    mirrors: 4,
    optionalBackendDependenciesAdded: 0,
    physicalHardware: false,
  }),
);
