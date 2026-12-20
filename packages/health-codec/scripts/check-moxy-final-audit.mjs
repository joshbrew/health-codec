import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const core = new URL("../", import.meta.url),
  workspace = new URL("../../../", import.meta.url),
  json = async (url) => JSON.parse(await readFile(url, "utf8"));
const a = await json(new URL("evidence/audits/moxy-final-audit.json", core)),
  previous = await json(new URL("evidence/audits/moxy-step2-audit.json", core)),
  b = await json(
    new URL("docs/health-codec-integration-backlog.json", workspace),
  );
assert.equal(a.status, "partial_gated");
assert.equal(a.completedSteps, 3);
assert.equal(a.adapterImplemented, true);
assert.deepEqual(a.selectedRoute, previous.public);
assert.deepEqual(a.resources, previous.resources);
assert.equal(
  a.validation.codecTests +
    a.validation.sessionTests +
    a.validation.newResourceTests,
  36,
);
assert.equal(a.validation.totalFocusedTests, 36);
assert.equal(a.validation.fullChunkBytes, 1048576);
assert.equal(a.validation.fullChunkCompleteFrames, 52428);
assert.equal(a.validation.completedSuffixFrames, 1);
assert.equal(a.validation.lateReadEmitsFrames, 0);
assert.equal(a.validation.lateCompletionDoesNotReleaseQuarantine, true);
assert.equal(a.validation.totalProcessRamBoundClaim, false);
assert.equal(a.validation.physicalHardware, false);
assert.equal(a.validation.optionalBackendsInstalled, 0);
assert.equal(a.modelBoundaries.length, 8);
assert.equal(a.followups.length, 2);
for (const f of a.followups) {
  assert.equal(f.status, "access_gated");
  assert.equal(
    b.priority_plan.access_followups.find((x) => x.id === f.id).evidence_ref,
    "packages/health-codec/evidence/audits/moxy-final-audit.json",
  );
}
const p7 = b.priority_plan.priorities.find((p) => p.number === 7),
  m = p7.targets.find((t) => t.id === "moxy"),
  art = p7.targets.find((t) => t.id === "artinis-depth");
assert.equal(m.status, "partial_gated");
assert.deepEqual(
  m.increments.map((x) => x.status),
  ["implemented", "implemented", "implemented"],
);
assert.ok(art);
assert.equal(b.moxy_direct_work.completedSteps, 3);
for (const path of [
  "docs/device-coverage-inventory.json",
  "docs/device-api-progress.json",
  "docs/health-codec-typed-unified-progress.json",
]) {
  const mirror = await json(new URL(path, workspace));
  assert.deepEqual(mirror.moxy_direct_work, b.moxy_direct_work);
  assert.deepEqual(mirror.artinis_direct_work, b.artinis_direct_work);
}
for (const path of [
  ...a.implementationRefs,
  ...m.implementation_refs,
  ...art.implementation_refs,
])
  await stat(new URL(path, workspace));
const meta = await json(
    new URL("src/integrations/moxy/integration.json", core),
  ),
  pkg = await json(new URL("package.json", core));
assert.equal(meta.guide, "../../../docs/optical/MOXY-AUDIT.md");
assert.ok(pkg.files.includes("docs/optical/MOXY-AUDIT.md"));
assert.ok(pkg.files.includes("evidence/audits/moxy-final-audit.json"));
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.match(
  await readFile(new URL("docs/optical/MOXY-AUDIT.md", core), "utf8"),
  /Overall Moxy remains partial\/contract-gated/,
);
console.log(
  JSON.stringify({
    selectedBaseline: "3/3",
    overall: "partial_gated",
    focusedTests: 36,
    modelBoundaries: 8,
    followups: 2,
    mirrors: 4,
    next: "Artinis",
    physicalHardware: false,
  }),
);
