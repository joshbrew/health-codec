import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/bertec-controls-audit.json", core),
  baseline = await read("evidence/coverage/bertec-coverage.json", core),
  b = await read("docs/health-codec-integration-backlog.json");
assert.equal(a.completedSteps, 2);
assert.equal(a.totalSteps, 3);
assert.equal(a.target, "bertec-depth");
assert.deepEqual(a.sourceAudit, baseline.sourceAudit);
assert.equal(
  a.validation.coreTests +
    a.validation.existingNodeTests +
    a.validation.newControlTests,
  36,
);
assert.equal(a.validation.totalFocusedTests, 36);
for (const key of [
  "strictCoreAndNodeHints",
  "allSelectedSyncModes",
  "hostSelectionImmutable",
  "nativePreflightAndUnsupportedHardware",
  "settingsAndControlReadbackMismatch",
  "preExposureSettingsDrift",
  "nativeSignedErrorStatus",
  "negativeNativeNoise",
  "blockedStartupDeadline",
  "actualChildExitAndReopen",
  "authenticatedAcquisitionWorkerHttp",
  "isolatedCoreNodeInstall",
])
  assert.equal(a.validation[key], true, key);
for (const key of [
  "workspaceLinks",
  "vendorDllExecuted",
  "physicalHardware",
  "physicalSynchronizedTiming",
])
  assert.equal(a.validation[key], false, key);
assert.equal(a.validation.optionalBackendsInstalled, 0);
assert.equal(a.native.optionalBackendDependenciesAdded, 0);
assert.deepEqual(a.startup.syncModes, [0, 1, 3, 5, 6, 32, 33, 34, 35]);
assert.deepEqual(a.startup.auxModes, [0, 32, 33, 34, 35]);
assert.deepEqual(a.native.commandsAdded, [
  "currentControl",
  "settings",
  "zeroLevelNoise",
  "frequencyGenerationLimits",
]);
assert.equal(a.native.actualExitAwaited, true);
assert.equal(a.native.serialLeaseReleasedAfterActualExit, true);
assert.equal(a.native.closeBudgetIsTotalExitGuarantee, false);
assert.equal(a.startup.liveReconfiguration, false);
assert.equal(a.startup.internalGeneratorModes, false);
assert.equal(a.startup.subsetMasks, false);
const work = b.bertec_direct_work;
assert.ok(work.completedSteps >= 2);
if (work.completedSteps === 2) {
  assert.equal(work.scope, a.scope);
  assert.deepEqual(work.validation, a.validation);
}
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
assert.deepEqual(
  t.increments.slice(0, 2).map((i) => i.status),
  ["implemented", "implemented"],
);
if (work.completedSteps === 2) assert.deepEqual(t.remaining, a.remaining);
for (const p of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(p, root));
const pkg = await read("package.json", core);
for (const p of ["docs/motion/BERTEC-CONTROLS.md", "evidence/audits/bertec-controls-audit.json"])
  assert.ok(pkg.files.includes(p));
const node = await read("packages/health-codec-node/package.json");
assert.ok(node.scripts["test:bertec"].includes("bertec-controls.test.mjs"));
const guide = await readFile(new URL("docs/motion/BERTEC-CONTROLS.md", core), "utf8");
for (const text of [
  "step2/3",
  "EXTUNCONTROLLED",
  "zeroLevelNoise",
  "4096",
  "36 focused tests",
  "actual process exit",
  "priority1",
])
  assert.ok(guide.includes(text), text);
assert.deepEqual(pkg.dependencies ?? {}, {});
console.log(
  JSON.stringify({
    selectedControls: "2/3",
    focusedTests: 36,
    syncModes: 9,
    auxModes: 5,
    addedNativeDiagnostics: 4,
    actualExitAwaited: true,
    mirrors: 4,
    optionalDependenciesAdded: 0,
    physicalHardware: false,
  }),
);
