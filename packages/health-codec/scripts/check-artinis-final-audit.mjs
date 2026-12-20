import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const core = new URL("../", import.meta.url),
  workspace = new URL("../../../", import.meta.url),
  json = async (u) => JSON.parse(await readFile(u, "utf8"));
const a = await json(new URL("evidence/audits/artinis-final-audit.json", core)),
  prev = await json(new URL("evidence/audits/artinis-step2-audit.json", core)),
  b = await json(
    new URL("docs/health-codec-integration-backlog.json", workspace),
  );
assert.equal(a.status, "partial_gated");
assert.equal(a.completedSteps, 3);
assert.deepEqual(a.selectedNative, prev.native);
assert.deepEqual(a.selectedRecording, prev.recording);
assert.equal(a.modelBoundaries.length, 9);
assert.equal(a.followups.length, 2);
const v = a.validation,
  p = v.actualBrowserNativeGateway;
assert.equal(v.historicalRouteTests + v.newFinalTests, 39);
assert.equal(v.totalFocusedTests, 39);
assert.equal(v.actualNativeCloseAcknowledged, true);
assert.equal(v.physicalHardware, false);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(p.actualBrowserGateway, true);
assert.equal(p.rawChannels, 2);
assert.equal(p.selectedChannels, 1);
assert.deepEqual(p.values, [0, 123.25, -1]);
assert.equal(p.timestamps.length, 3);
for (const k of [
  "nan",
  "infinity",
  "typed",
  "sameSelectedArray",
  "xml",
  "clockEvidence",
])
  assert.equal(p[k], true);
assert.equal(p.setupWaveformPulls, 0);
assert.equal(p.idleExtraPulls, 0);
assert.equal(a.resources.structuralFrames, 16384);
assert.equal(a.resources.dataOnlyGatewaySettings, true);
assert.equal(a.resources.lateReadyFenced, true);
assert.equal(a.resources.totalProcessRamBoundClaim, false);
const p7 = b.priority_plan.priorities.find((p) => p.number === 7),
  art = p7.targets.find((t) => t.id === "artinis-depth"),
  nirx = p7.targets.find((t) => t.id === "nirx-depth");
assert.equal(art.status, "partial_gated");
assert.deepEqual(
  art.increments.map((x) => x.status),
  ["implemented", "implemented", "implemented"],
);
assert.ok(nirx);
assert.equal(b.artinis_direct_work.completedSteps, 3);
for (const f of a.followups) {
  assert.equal(f.status, "access_gated");
  assert.equal(
    b.priority_plan.access_followups.find((x) => x.id === f.id).evidence_ref,
    "packages/health-codec/evidence/audits/artinis-final-audit.json",
  );
}
for (const path of [
  "docs/device-coverage-inventory.json",
  "docs/device-api-progress.json",
  "docs/health-codec-typed-unified-progress.json",
]) {
  const mirror = await json(new URL(path, workspace));
  assert.deepEqual(mirror.artinis_direct_work, b.artinis_direct_work);
  assert.deepEqual(mirror.nirx_direct_work, b.nirx_direct_work);
}
for (const path of [
  ...a.implementationRefs,
  ...art.implementation_refs,
  ...nirx.implementation_refs,
])
  await stat(new URL(path, workspace));
const meta = await json(
    new URL("src/integrations/artinis/integration.json", core),
  ),
  pkg = await json(new URL("package.json", core));
assert.equal(meta.guide, "../../../docs/optical/ARTINIS-AUDIT.md");
assert.ok(pkg.files.includes("docs/optical/ARTINIS-AUDIT.md"));
assert.ok(pkg.files.includes("evidence/audits/artinis-final-audit.json"));
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.match(
  await readFile(new URL("docs/optical/ARTINIS-AUDIT.md", core), "utf8"),
  /Overall Artinis remains partial\/contract-gated/,
);
console.log(
  JSON.stringify({
    selectedBaseline: "3/3",
    overall: "partial_gated",
    focusedTests: 39,
    actualBrowserNativeGateway: true,
    acknowledgedNativeClose: true,
    mirrors: 4,
    next: "NIRx",
    physicalHardware: false,
  }),
);
