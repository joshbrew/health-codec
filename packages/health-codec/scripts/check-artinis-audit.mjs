import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const root = new URL("../", import.meta.url),
  workspace = new URL("../../../", import.meta.url),
  json = async (url) => JSON.parse(await readFile(url, "utf8"));
const a = await json(new URL("evidence/audits/artinis-step1-audit.json", root)),
  b = await json(
    new URL("docs/health-codec-integration-backlog.json", workspace),
  );
assert.equal(a.completedSteps, 1);
assert.equal(a.status, "in_progress");
assert.equal(
  a.validation.newTests + a.validation.sharedNirsAndObelabRegressions,
  38,
);
assert.equal(a.contract.labelMeaningInference, false);
assert.equal(a.contract.firmwareAttestation, false);
assert.equal(a.resources.maxPublisherChannels, 4096);
assert.equal(a.resources.maxPublisherTextCodeUnits, 131072);
assert.equal(a.resources.addedWaveformCopies, 0);
assert.equal(a.validation.physicalHardware, false);
const target = b.priority_plan.priorities
  .find((p) => p.number === 7)
  .targets.find((t) => t.id === "artinis-depth");
assert.equal(target.increments[0].status, "implemented");
assert.ok(b.artinis_direct_work.completedSteps >= 1);
for (const p of [
  "docs/device-coverage-inventory.json",
  "docs/device-api-progress.json",
  "docs/health-codec-typed-unified-progress.json",
])
  assert.deepEqual(
    (await json(new URL(p, workspace))).artinis_direct_work,
    b.artinis_direct_work,
  );
for (const path of [...a.implementationRefs, ...target.implementation_refs])
  await stat(new URL(path, workspace));
const pkg = await json(new URL("package.json", root));
assert.ok(pkg.exports["./local/artinis"]);
assert.ok(pkg.files.includes("docs/optical/ARTINIS.md"));
assert.ok(pkg.files.includes("evidence/audits/artinis-step1-audit.json"));
assert.deepEqual(pkg.dependencies ?? {}, {});
const guide = await readFile(new URL("docs/optical/ARTINIS.md", root), "utf8");
for (const text of [
  "selected baseline 1/3",
  "artinisDevice",
  "artinisConfig",
  "validateDescriptor",
  "131072",
  "unannounced change",
  "No waveform copies",
])
  assert.ok(guide.includes(text), text);
console.log(
  JSON.stringify({
    completedSteps: 1,
    focusedChecks: 38,
    strictObservedPublisher: true,
    guessingLabels: false,
    mirrors: 4,
    physicalHardware: false,
  }),
);
