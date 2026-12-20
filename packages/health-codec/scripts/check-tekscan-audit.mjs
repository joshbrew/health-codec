import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const core = new URL("../", import.meta.url),
  root = new URL("../../../", import.meta.url),
  json = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await json("evidence/audits/tekscan-step1-audit.json", core),
  b = await json("docs/health-codec-integration-backlog.json");
assert.equal(a.priority, 8);
assert.equal(a.completedSteps, 1);
assert.equal(a.totalSteps, 3);
assert.equal(a.validation.newFocusedTests, 15);
assert.equal(a.validation.referenceFrames, 514);
assert.equal(a.validation.referenceCells, 500556);
assert.equal(a.validation.referenceFiles, 2);
assert.equal(a.validation.everyCellCompared, true);
assert.equal(a.validation.independentPythonStdlib, true);
assert.equal(
  a.validation.reference.reduce((n, r) => n + r.frames, 0),
  514,
);
assert.equal(
  a.validation.reference.reduce((n, r) => n + r.cells, 0),
  500556,
);
for (const ref of a.validation.reference) {
  assert.match(ref.gitBlob, /^[a-f0-9]{40}$/);
  assert.match(ref.sha256, /^[a-f0-9]{64}$/);
  assert.match(ref.nativeRowsSha256, /^[a-f0-9]{64}$/);
  assert.equal(ref.numericCells + ref.statusCells, ref.cells);
  assert.equal(ref.transformations, 0);
  assert.equal(ref.everyCellCompared, true);
}
for (const k of [
  "originalBAndBlankPreserved",
  "rawRowAndHeaderSpellingPreserved",
  "originalUnitsPreserved",
  "missingTimeNotSynthesized",
  "finiteTerminatorAndEof",
])
  assert.equal(a.contract[k], true, k);
for (const k of [
  "mirrorOrRotationApplied",
  "calibrationApplied",
  "inactiveCellsRemoved",
  "nodeFacade",
  "commonGetPressureFacade",
  "sdkBinding",
  "fsxParser",
])
  assert.equal(a.contract[k], false, k);
assert.deepEqual(a.contract.expectedPins, [
  "version",
  "hardware",
  "sensorType",
]);
assert.equal(a.resources.optionalBackendDependencies, 0);
assert.equal(a.resources.retainedMatrices, 1);
assert.equal(a.resources.lookaheadFrameHeaders, 1);
assert.equal(a.resources.totalProcessRamBoundClaim, false);
const p = a.validation.actualBrowser;
for (const k of [
  "nativeBlobInput",
  "unicodeMetadata",
  "nativeB",
  "negativeZero",
  "nan",
  "infinity",
  "bigintExact",
  "blank",
  "missingElapsed",
  "eof",
])
  assert.equal(p[k], true, k);
assert.equal(p.nativeUnit, "PSI");
assert.equal(p.explicitElapsed, 0);
assert.equal(p.zero, 0);
assert.equal(a.validation.strictCoreHints, true);
assert.equal(a.validation.isolatedCoreOnlyInstall, true);
assert.equal(a.validation.workspaceLinks, false);
assert.equal(a.validation.optionalBackendsInstalled, 0);
assert.equal(a.validation.vendorSdkExecuted, false);
assert.equal(a.validation.physicalHardware, false);
const t = b.priority_plan.priorities
  .find((p) => p.number === 8)
  .targets.find((t) => t.id === "tekscan");
assert.equal(t.increments[0].status, "implemented");
assert.ok(b.tekscan_direct_work.completedSteps >= 1);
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
const pkg = await json("package.json", core);
assert.ok(pkg.exports["./files/tekscan"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
for (const path of ["docs/motion/TEKSCAN.md", "evidence/audits/tekscan-step1-audit.json"])
  assert.ok(pkg.files.includes(path));
const guide = await readFile(new URL("docs/motion/TEKSCAN.md", core), "utf8");
for (const text of [
  "selected step 1/3",
  "openTekscanMovie",
  "host",
  "B",
  "No PSI-to-kPa conversion",
  "readonly TekscanCell[]",
  "514 frames",
  "500556 cells",
  "step2",
])
  assert.ok(guide.includes(text), text);
console.log(
  JSON.stringify({
    selectedStep: "1/3",
    focusedTests: 15,
    referenceFrames: 514,
    referenceCells: 500556,
    nativeUnitsAndStatusPreserved: true,
    actualBrowserWorker: true,
    strictHints: true,
    mirrors: 4,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
