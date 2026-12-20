import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/kistler-step1-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  w = b.kistler_direct_work;
assert.equal(a.completedSteps, 1);
assert.equal(a.totalSteps, 3);
assert.equal(a.validation.focusedTests, 13);
assert.equal(a.validation.reference.rows, 500);
assert.equal(a.validation.reference.cells, 4000);
for (const k of [
  "everyHeaderFieldCompared",
  "everyCellCompared",
  "exactRangeBytesCompared",
  "originalPolarity",
  "multiDeviceFileRejected",
  "independentPythonStdlib",
])
  assert.equal(a.validation.reference[k], true, k);
for (const k of [
  "nativeBlob",
  "channelMajor",
  "sharedHeader",
  "all16Slots",
  "negativeZero",
  "nan",
  "infinity",
  "nanPayload",
  "finiteEof",
  "authorizedSource",
])
  assert.equal(a.validation.actualBrowser[k], true, k);
assert.equal(a.validation.strictConsumerHints, true);
assert.equal(a.validation.isolatedCoreInstall, true);
assert.equal(a.validation.optionalBackendsInstalled, 0);
assert.equal(a.validation.workspaceLinks, false);
assert.equal(a.validation.vendorCodeExecuted, false);
assert.equal(a.validation.physicalHardware, false);
assert.equal(a.contract.channels, 8);
assert.equal(a.contract.headerMaxBytes, 65536);
assert.equal(a.contract.optionalBackendDependencies, 0);
for (const k of [
  "unitInference",
  "calibration",
  "timestampSynthesis",
  "multiDeviceAccepted",
  "peakRamClaim",
])
  assert.equal(a.contract[k], false, k);
assert.ok(w.completedSteps >= 1);
if (w.completedSteps === 1) {
  assert.equal(w.scope, a.scope);
  assert.deepEqual(w.validation, a.validation);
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
assert.equal(t.increments[0].status, "implemented");
if (w.completedSteps === 1) assert.deepEqual(t.remaining, a.remaining);
for (const ref of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(ref, root));
const pkg = await read("package.json", core);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.ok(pkg.exports["./files/kistler"]);
for (const p of ["docs/motion/KISTLER.md", "evidence/audits/kistler-step1-audit.json"])
  assert.ok(pkg.files.includes(p));
for (const s of a.sources.filter((s) => s.file)) {
  assert.match(s.sha256, /^[0-9a-f]{64}$/);
  assert.equal(s.executed, false);
  assert.equal(s.packaged, false);
}
const guide = await readFile(new URL("docs/motion/KISTLER.md", core), "utf8");
for (const s of [
  "step1/3",
  "13 focused tests",
  "channel-major",
  "4000",
  "hostSourceClosed:false",
  "16MiB",
  "step2/3",
])
  assert.ok(guide.includes(s), s);
console.log(
  JSON.stringify({
    kistlerSelectedStep: "1/3",
    focusedTests: 13,
    referenceRows: 500,
    referenceCells: 4000,
    mirrors: 4,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
