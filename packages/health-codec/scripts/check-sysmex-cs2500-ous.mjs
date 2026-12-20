import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url);
const read = async (p, base = core) =>
  JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/sysmex-cs2500-ous-audit.json");
const meta = await read("src/integrations/sysmex-cs2500/profiles/ous302.json");
const b = await read("docs/health-codec-integration-backlog.json", root);
assert.equal(a.status, "implemented");
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.ok(a.increments.every((i) => i.status === "implemented"));
assert.equal(a.selectedProfile, meta.profile);
assert.equal(a.source.sha256, meta.sha256);
assert.equal(a.source.pages, 74);
assert.equal(a.source.bodyDate, "2020-11-18");
assert.equal(a.source.fieldMappings, 125);
assert.equal(a.source.resultHintOverrides, 6);
assert.equal(a.source.fieldPositionsSharedWithUs, true);
assert.equal(meta.evaluationParameters.length, 11);
assert.equal(meta.plateletAssays.length, 29);
assert.equal(
  new Set(meta.evaluationParameters.map((p) => p.parameter)).size,
  11,
);
assert.equal(new Set(meta.plateletAssays.map((p) => p.code)).size, 29);
assert.equal(
  a.source.independentCoordinateProof.coordinateMatchedMaximumRows,
  29,
);
assert.equal(
  a.source.independentCoordinateProof.coordinateMatchedEvaluationUnits,
  11,
);
assert.equal(a.source.independentCoordinateProof.sha256, meta.sha256);
const c = a.contract,
  v = a.validation;
for (const k of [
  "explicitProfileRequired",
  "oneCursor",
  "typedConcretePort",
  "unknownResultsPreserved",
  "codeLessLevels",
])
  assert.equal(c[k], true, k);
for (const k of [
  "headerDetectsRegion",
  "headerDetectsFirmware",
  "repeatedIdentifiersMerged",
  "nativeUnitsConverted",
  "nativeClocksConverted",
  "referenceUnitsReplaceNative",
  "automaticFileAccess",
  "automaticWrites",
  "backgroundReads",
  "allModelAssurance",
])
  assert.equal(c[k], false, k);
assert.equal(v.coreTests, 117);
assert.equal(v.nodeTests, 24);
assert.equal(v.totalFocusedTests, 141);
assert.equal(v.skipped, 0);
assert.equal(v.longWindow.reports, 4097);
assert.equal(v.longWindow.nativeFrames, 73746);
assert.equal(v.longWindow.hostReads, 257);
assert.equal(v.longWindow.lastHostWireEventIndex, 81938);
assert.equal(v.longWindow.closedScratchCapacityBytes, 0);
assert.equal(v.longWindow.extraRead, false);
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
for (const p of [
  v.actualBrowserWorker,
  v.isolatedCoreInstall.proof,
  v.isolatedCoreNodeInstall.proof,
]) {
  assert.deepEqual(p.ous, {
    explicitProfile: true,
    codeLessLevels: true,
    rawCurveReferences: true,
    commonDevice: true,
  });
  assert.equal(p.common.scratchReleased, true);
  assert.equal(p.deviceOpened, false);
}
for (const p of [v.isolatedCoreInstall, v.isolatedCoreNodeInstall]) {
  assert.equal(p.offlineTarballInstall, "passed");
  assert.equal(p.workspaceLinks, false);
  assert.equal(p.optionalBackendsInstalled, false);
}
assert.deepEqual(v.isolatedCoreInstall.installedPackages, ["health-codec"]);
assert.deepEqual(v.isolatedCoreNodeInstall.installedPackages, [
  "health-codec",
  "health-codec-node",
]);
assert.equal(v.physicalHardware, false);
assert.equal(v.newRuntimeDependencies, 0);
for (const n of [
  "health-codec-integration-backlog",
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + n + ".json", root)).sysmex_cs2500_ous_work,
    a,
  );
const t = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "analyzers");
assert.equal(
  t.model_groups.find((m) => m.id === "sysmex-cs2500-ous302").status,
  "implemented",
);
// Completed profile evidence remains valid as later model groups advance.
assert.notEqual(t.active_model_group, "sysmex-cs2500-ous302");
const pkg = await read("package.json");
for (const p of [
  "docs/clinical/SYSMEX-CS2500-OUS.md",
  "evidence/audits/sysmex-cs2500-ous-audit.json",
  "src/integrations/sysmex-cs2500/profiles/ous302.json",
])
  assert.ok(pkg.files.includes(p), p);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const ref of a.implementationRefs) await stat(new URL(ref, root));
for (const p of [
  "dist/integrations/sysmex-cs2500/profiles.d.ts",
  "dist/integrations/sysmex-cs2500/platelets.d.ts",
  "dist/integrations/sysmex-cs2500/ous-reference.d.ts",
])
  await stat(new URL(p, core));
console.log(
  JSON.stringify({
    profile: a.selectedProfile,
    steps: "3/3",
    focusedChecks: v.totalFocusedTests,
    nextModel: t.active_model_group,
    optionalBackends: 0,
    physicalAcceptance: false,
  }),
);
