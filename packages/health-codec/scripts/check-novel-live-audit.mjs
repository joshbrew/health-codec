import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/novel-live-audit.json", core),
  b = await read("docs/health-codec-integration-backlog.json"),
  v = a.validation,
  w = b.novel_live_work;
assert.equal(a.status, "partial_gated");
assert.equal(a.selectedCompletedSteps, 3);
assert.equal(a.totalSelectedSteps, 3);
assert.equal(a.directNovelProtocolsImplemented, 0);
assert.equal(a.analogRecipeImplemented, true);
assert.equal(a.newPublicFactories, 0);
assert.equal(a.newPublicImports, 0);
assert.equal(
  v.newRecipeTests +
    v.relatedCorePhidgetNovelTests +
    v.relatedRecordedWorkerHttpTests,
  58,
);
assert.equal(v.totalFocusedTests, 58);
assert.equal(v.strictCoreAndNodeHints, true);
assert.equal(v.syntheticSdk, true);
assert.equal(v.vendorSdkExecuted, false);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.workspaceLinks, false);
assert.equal(v.isolatedCoreNodeInstall, true);
for (const k of [
  "hostAddressPinned",
  "hostCalibrationPinned",
  "rawVolts",
  "negativeZero",
  "rangeExcursionsPreserved",
  "nonfinitePreserved",
  "clockUnspecified",
  "hostReceiptTimes",
  "sourcePinned",
  "ungrantedCommandBlocked",
  "syntheticSdk",
])
  assert.equal(v.actualBrowserHttp[k], true, k);
assert.equal(a.composition.publicFactory, "phidgetDevice");
assert.equal(a.composition.adcKind, "VoltageInput");
assert.equal(a.composition.calibrationRequired, true);
assert.equal(a.composition.automaticPhysicalCalibration, false);
assert.equal(a.composition.configuresNovelSensor, false);
assert.equal(a.composition.ownsNovelTransport, false);
assert.equal(a.composition.rangeClipping, false);
assert.equal(a.composition.sdkLoadedAtRegistration, false);
assert.equal(a.composition.newRuntimeDependencies, 0);
assert.equal(w.completedSteps, 3);
assert.equal(w.adapterImplemented, false);
assert.equal(w.analogCompositionImplemented, true);
assert.equal(w.scope, a.scope);
assert.deepEqual(w.validation, v);
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
]) {
  const d = await read("docs/" + name + ".json");
  assert.deepEqual(d.novel_live_work, w);
  assert.deepEqual(d.moticon_direct_work, b.moticon_direct_work);
}
const p = b.priority_plan.priorities.find((p) => p.number === 8),
  t = p.targets.find((t) => t.id === "novel-live");
assert.equal(t.status, "partial_gated");
assert.deepEqual(
  t.increments.map((i) => i.status),
  ["implemented", "implemented", "implemented"],
);
assert.deepEqual(t.remaining, a.remaining);
for (const id of [
  "novel-pedar-direct-contract",
  "novel-loadsol-direct-contract",
  "novel-loadapp-digital-network",
  "novel-current-export-controls",
])
  assert.ok(b.priority_plan.access_followups.some((f) => f.id === id));
for (const ref of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(ref, root));
const pkg = await read("package.json", core);
assert.deepEqual(pkg.dependencies ?? {}, {});
for (const f of ["docs/motion/NOVEL-LIVE.md", "evidence/audits/novel-live-audit.json"])
  assert.ok(pkg.files.includes(f));
assert.ok(
  (await read("packages/health-codec-node/package.json")).scripts[
    "test:novel-embd"
  ],
);
const guide = await readFile(new URL("docs/motion/NOVEL-LIVE.md", core), "utf8");
for (const text of [
  "zero direct Novel digital",
  "5new recipe tests",
  "53related",
  "synthetic SDK",
  "host-confirmed",
  "nativeValues",
  "Moticon",
  "priority1",
])
  assert.ok(guide.includes(text), text);
console.log(
  JSON.stringify({
    novelSelectedReview: "3/3",
    overall: "partial_gated",
    directNovelDigitalProtocols: 0,
    testedAnalogRecipe: true,
    newRecipeTests: 5,
    relatedTests: 53,
    mirrors: 4,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
