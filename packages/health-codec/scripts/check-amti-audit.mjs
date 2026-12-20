import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const core = new URL("../", import.meta.url),
  root = new URL("../../../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/amti-step1-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json");
assert.equal(a.completedSteps, 1);
assert.equal(a.totalSteps, 3);
assert.equal(a.validation.newFocusedTests, 15);
const r = a.validation.reference;
assert.equal(r.rows, 1000);
assert.equal(r.channels, 6);
assert.equal(r.cells, 6000);
assert.equal(r.everyCellCompared, true);
assert.equal(r.everyNativeHeaderFieldCompared, true);
assert.equal(r.rawBytesCompared, true);
assert.equal(r.transformations, 0);
assert.match(r.gitBlob, /^[a-f0-9]{40}$/);
assert.match(r.sha256, /^[a-f0-9]{64}$/);
for (const k of [
  "fullNativeHeaderFields",
  "all32NativeVectorSlots",
  "rawReservedAndStringTailsPreserved",
  "originalFloat64Values",
  "originalIeeePayloadBytes",
  "sourceFromAuthorization",
  "exactFileSizeRequired",
  "oneExclusiveCursor",
  "finiteEofWithoutIo",
])
  assert.equal(a.contract[k], true, k);
for (const k of [
  "sourceFromParticipantText",
  "unitInferred",
  "calibrationApplied",
  "coordinateTransform",
  "rowTimestampsSynthesized",
  "commonHandles",
  "nodeFacade",
  "sdkBinding",
  "deviceUsbProtocol",
])
  assert.equal(a.contract[k], false, k);
for (const k of [
  "nativeBlob",
  "twoNativeHeaders",
  "latin1",
  "all32Slots",
  "negativeZero",
  "nan",
  "infinity",
  "nanPayload",
  "lastFrame",
  "eof",
  "authorizedSource",
])
  assert.equal(a.validation.actualBrowser[k], true, k);
assert.equal(a.resources.optionalBackendDependencies, 0);
assert.equal(a.resources.totalProcessRamBoundClaim, false);
assert.equal(a.validation.isolatedCoreOnlyInstall, true);
assert.equal(a.validation.workspaceLinks, false);
assert.equal(a.validation.vendorCodeExecuted, false);
assert.equal(a.validation.physicalHardware, false);
const work = b.amti_direct_work;
assert.ok(work.completedSteps >= 1);
if (work.completedSteps === 1) {
  assert.equal(work.scope, a.scope);
  assert.deepEqual(work.validation, a.validation);
}
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + name + ".json")).amti_direct_work,
    work,
  );
const t = b.priority_plan.priorities
  .find((p) => p.number === 8)
  .targets.find((t) => t.id === "amti");
assert.equal(t.increments[0].status, "implemented");
if (work.completedSteps === 1) assert.deepEqual(t.remaining, a.remaining);
for (const p of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(p, root));
const pkg = await read("package.json", core);
assert.ok(pkg.exports["./files/amti"]);
for (const p of ["docs/motion/AMTI.md", "evidence/audits/amti-step1-audit.json"])
  assert.ok(pkg.files.includes(p));
assert.deepEqual(pkg.dependencies ?? {}, {});
const guide = await readFile(new URL("docs/motion/AMTI.md", core), "utf8");
for (const text of [
  "step1/3",
  "bsf105-968-948-le",
  "6000",
  "Latin1",
  "hostSourceClosed:false",
  "SDK1.3",
  "priority1",
])
  assert.ok(guide.includes(text), text);
console.log(
  JSON.stringify({
    amtiSelectedStep: "1/3",
    focusedTests: 15,
    referenceRows: 1000,
    referenceCells: 6000,
    completeNativeHeaders: true,
    actualBrowserWorker: true,
    mirrors: 4,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
