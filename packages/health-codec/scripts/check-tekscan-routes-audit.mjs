import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const core = new URL("../", import.meta.url),
  root = new URL("../../../", import.meta.url),
  json = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await json("evidence/audits/tekscan-step2-audit.json", core),
  b = await json("docs/health-codec-integration-backlog.json");
assert.equal(a.completedSteps, 2);
assert.equal(a.totalSteps, 3);
assert.equal(
  a.validation.parserRegressions +
    a.validation.newCoreDeviceConfigurationTests +
    a.validation.newNodeWorkerHttpLifecycleTests,
  30,
);
assert.equal(a.validation.totalFocusedTests, 30);
assert.deepEqual(a.common.routes, ["profile", "activity", "pressure"]);
assert.equal(a.common.profileConsumesFrames, false);
for (const k of [
  "rawReferencesShared",
  "concreteNativeHints",
  "sourceDriftFenced",
  "lateSetupFenced",
  "finiteFrameStreams",
  "oneExclusiveCursor",
])
  assert.equal(a.common[k], true, k);
for (const k of [
  "emptyDeviceSetup",
  "registrationInert",
  "readOnlyRegularFile",
  "fdIdentitySizeMtimeCheckedPerRange",
  "workerMetadataSentOnce",
  "oneWorker",
  "noIdleFrameReads",
  "normalCloseAcknowledged",
  "forcedTerminationAwaitsExit",
])
  assert.equal(a.native[k], true, k);
assert.equal(a.native.maxPending, 1);
assert.equal(a.native.optionalBackendDependencies, 0);
assert.equal(a.native.physicalTeardownLatencyGuarantee, false);
assert.equal(a.transport.arbitraryRemotePaths, false);
assert.equal(a.transport.arbitraryNativeCommands, false);
assert.equal(a.resources.totalProcessRamBoundClaim, false);
const p = a.validation.actualBrowserHttp;
for (const k of [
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
  assert.equal(p[k], true, k);
assert.equal(p.source, "authorized-owner");
assert.equal(p.unit, "PSI");
assert.equal(p.profileRows, 2);
for (const k of [
  "strictCoreAndNodeHints",
  "independentReferenceRegression",
  "acknowledgedWorkerCleanup",
  "forcedAbortAndDeadlineExitChecked",
  "readonlyFileHashUnchanged",
  "isolatedCoreNodeInstall",
])
  assert.equal(a.validation[k], true, k);
assert.equal(a.validation.referenceFrames, 514);
assert.equal(a.validation.referenceCells, 500556);
assert.equal(a.validation.optionalBackendsInstalled, 0);
assert.equal(a.validation.workspaceLinks, false);
assert.equal(a.validation.physicalHardware, false);
const t = b.priority_plan.priorities
  .find((p) => p.number === 8)
  .targets.find((t) => t.id === "tekscan");
assert.deepEqual(
  t.increments.slice(0, 2).map((x) => x.status),
  ["implemented", "implemented"],
);
assert.ok(b.tekscan_direct_work.completedSteps >= 2);
for (const path of [
  "docs/device-coverage-inventory.json",
  "docs/device-api-progress.json",
  "docs/health-codec-typed-unified-progress.json",
])
  assert.deepEqual(
    (await json(path)).tekscan_direct_work,
    b.tekscan_direct_work,
  );
for (const path of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(path, root));
const pkg = await json("package.json", core),
  node = await json("packages/health-codec-node/package.json");
assert.ok(pkg.exports["./files/tekscan"]);
assert.ok(node.exports["./tekscan"]);
assert.ok(pkg.files.includes("evidence/audits/tekscan-step2-audit.json"));
assert.deepEqual(pkg.dependencies ?? {}, {});
const guide = await readFile(new URL("docs/motion/TEKSCAN.md", core), "utf8");
for (const text of [
  "selected step 2/3",
  "health-codec-node/tekscan",
  "tekscanMovieDevice",
  "getPressure",
  "getProfile",
  "getActivity",
  "workerExited",
  "start({})",
  "connectHealthServer",
  "object-reference deduplication",
])
  assert.ok(guide.includes(text), text);
console.log(
  JSON.stringify({
    selectedStep: "2/3",
    focusedTests: 30,
    strictHints: true,
    actualBrowserWorkerHttp: true,
    sharedNativeFrame: true,
    acknowledgedAndForcedExit: true,
    readonlyFile: true,
    mirrors: 4,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
