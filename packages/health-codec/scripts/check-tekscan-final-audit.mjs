import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const core = new URL("../", import.meta.url),
  root = new URL("../../../", import.meta.url);
const json = async (p, base = root) =>
  JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await json("evidence/audits/tekscan-final-audit.json", core),
  b = await json("docs/health-codec-integration-backlog.json");
assert.equal(a.priority, 8);
assert.equal(a.target, "tekscan");
assert.equal(a.status, "partial_gated");
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
const v = a.validation;
assert.equal(
  v.parserRegressions +
    v.newCoreDeviceConfigurationTests +
    v.newCoreFinalTests +
    v.newNodeWorkerHttpLifecycleTests,
  34,
);
assert.equal(v.totalFocusedTests, 34);
assert.equal(v.structuralFrames, 8192);
assert.equal(v.referenceFrames, 514);
assert.equal(v.referenceCells, 500556);
for (const key of [
  "strictCoreAndNodeHints",
  "independentReferenceRegression",
  "structuralSharedNativeReferences",
  "structuralZeroIdleReads",
  "acknowledgedWorkerCleanup",
  "forcedAbortAndDeadlineExitChecked",
  "readonlyFileHashUnchanged",
  "isolatedCoreNodeInstall",
])
  assert.equal(v[key], true, key);
for (const key of [
  "physicalHardware",
  "currentVendorRecording",
  "workspaceLinks",
  "structuralPhysicalHardware",
])
  assert.equal(v[key], false, key);
assert.equal(v.optionalBackendsInstalled, 0);
for (const key of [
  "customConnectorGeometryFenced",
  "customConnectorFrameRangeFenced",
  "customConnectorCompletionTypeFenced",
  "oneExclusiveCursor",
  "rawReferencesShared",
  "sourceDriftFenced",
])
  assert.equal(a.common[key], true, key);
for (const key of [
  "actualBrowserReadonlyHttp",
  "sharedFrame",
  "nativeB",
  "negativeZero",
  "nan",
  "infinity",
  "bigintExact",
  "blank",
  "missingElapsed",
  "finiteLastFrame",
])
  assert.equal(v.actualBrowserHttp[key], true, key);
assert.ok(v.actualBrowserHttp.browserVersion);
assert.equal(v.coreBrowserRegression.nativeBlobInput, true);
assert.equal(v.coreBrowserRegression.unicodeMetadata, true);
assert.equal(a.native.maxPending, 1);
assert.equal(a.native.optionalBackendDependencies, 0);
assert.equal(a.resources.totalProcessRamBoundClaim, false);
assert.equal(a.native.physicalTeardownLatencyGuarantee, false);
assert.equal(a.modelMatrix.length, 9);
assert.equal(a.modelMatrix.filter((m) => m.implemented).length, 2);
assert.equal(a.remaining.length, 4);
const work = b.tekscan_direct_work;
assert.equal(work.status, a.status);
assert.equal(work.completedSteps, 3);
assert.equal(work.scope, a.scope);
assert.deepEqual(work.validation, v);
for (const p of [
  "docs/device-coverage-inventory.json",
  "docs/device-api-progress.json",
  "docs/health-codec-typed-unified-progress.json",
])
  assert.deepEqual((await json(p)).tekscan_direct_work, work);
const t = b.priority_plan.priorities
  .find((p) => p.number === 8)
  .targets.find((t) => t.id === "tekscan");
assert.equal(t.status, "partial_gated");
assert.deepEqual(
  t.increments.map((i) => i.status),
  ["implemented", "implemented", "implemented"],
);
assert.deepEqual(t.remaining, a.remaining);
for (const id of [
  "tekscan-live-sdk",
  "tekscan-fsx-drt",
  "tekscan-current-export-models",
])
  assert.ok(
    b.priority_plan.access_followups.some(
      (f) => f.id === id && f.status === "partial_gated",
    ),
  );
for (const p of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(p, root));
const pkg = await json("package.json", core),
  manifest = await json("src/integrations/tekscan/integration.json", core);
for (const p of ["docs/motion/TEKSCAN-AUDIT.md", "evidence/audits/tekscan-final-audit.json"])
  assert.ok(pkg.files.includes(p));
assert.equal(manifest.guide, "../../../docs/motion/TEKSCAN-AUDIT.md");
assert.equal(manifest.routes[0].status, a.scope);
assert.ok(pkg.scripts["test:tekscan"].includes("tekscan-final.test.mjs"));
assert.ok(
  (await readFile(new URL("scripts/test.mjs", core), "utf8")).includes(
    "tests/tekscan-final.test.mjs",
  ),
);
assert.deepEqual(pkg.dependencies ?? {}, {});
const guide = await readFile(new URL("docs/motion/TEKSCAN-AUDIT.md", core), "utf8");
for (const text of [
  "3/3",
  "partial/contract-gated",
  "34 focused tests",
  "8192",
  "500556",
  "readonly",
  "DRT/.FSX",
  "Bertec",
  "priority1",
])
  assert.ok(guide.includes(text), text);
console.log(
  JSON.stringify({
    selectedBaseline: "3/3",
    overall: a.status,
    focusedTests: 34,
    structuralFrames: 8192,
    referenceFrames: 514,
    referenceCells: 500556,
    actualBrowserWorkerHttp: true,
    mirrors: 4,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
