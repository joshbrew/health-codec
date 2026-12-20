import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const core = new URL("../", import.meta.url),
  workspace = new URL("../../../", import.meta.url),
  json = async (u) => JSON.parse(await readFile(u, "utf8"));
const a = await json(new URL("evidence/audits/nirx-step1-audit.json", core)),
  b = await json(
    new URL("docs/health-codec-integration-backlog.json", workspace),
  );
assert.equal(a.completedSteps, 1);
assert.equal(a.status, "in_progress");
assert.equal(
  a.validation.newNirxTests +
    a.validation.artinisProfileRouteResourceRegressions,
  33,
);
assert.equal(a.validation.totalFocusedTests, 33);
assert.equal(a.contract.nativeValueSubstitution, false);
assert.equal(a.contract.labelMeaningInference, false);
assert.equal(a.contract.publisherFieldsDeepReadonly, true);
assert.deepEqual(a.contract.software, ["NIRStar", "Aurora"]);
assert.equal(a.resources.maxPublisherChannels, 4096);
assert.equal(a.resources.maxPublisherTextCodeUnits, 131072);
assert.deepEqual(a.resources.sharedFamilies, ["Artinis", "NIRx"]);
assert.equal(a.validation.actualBrowser.frames, 4096);
assert.equal(a.validation.actualBrowser.idleReads, 0);
assert.equal(a.validation.artinisNativeCloseAcknowledged, true);
assert.equal(a.validation.physicalHardware, false);
const t = b.priority_plan.priorities
  .find((p) => p.number === 7)
  .targets.find((t) => t.id === "nirx-depth");
assert.equal(t.increments[0].status, "implemented");
assert.ok(b.nirx_direct_work.completedSteps >= 1);
for (const p of [
  "docs/device-coverage-inventory.json",
  "docs/device-api-progress.json",
  "docs/health-codec-typed-unified-progress.json",
])
  assert.deepEqual(
    (await json(new URL(p, workspace))).nirx_direct_work,
    b.nirx_direct_work,
  );
for (const path of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(path, workspace));
const pkg = await json(new URL("package.json", core));
assert.ok(pkg.exports["./local/nirx"]);
assert.ok(pkg.files.includes("docs/optical/NIRX.md"));
assert.ok(pkg.files.includes("evidence/audits/nirx-step1-audit.json"));
assert.deepEqual(pkg.dependencies ?? {}, {});
const guide = await readFile(new URL("docs/optical/NIRX.md", core), "utf8");
for (const text of [
  "selected baseline 1/3",
  "nirxConfig",
  "nirxDevice",
  "NIRStar",
  "Aurora",
  "saturation",
  "sign-in",
  "131072",
])
  assert.ok(guide.includes(text), text);
console.log(
  JSON.stringify({
    completedSteps: 1,
    focusedTests: 33,
    sharedPublisherValidation: true,
    sourceVersionAndSaturationBoundaries: true,
    mirrors: 4,
    physicalHardware: false,
  }),
);
