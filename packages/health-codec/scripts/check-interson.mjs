import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const core = new URL("../", import.meta.url),
  root = new URL("../../../", import.meta.url),
  read = async (p, b = core) =>
    JSON.parse(await readFile(new URL(p, b), "utf8"));
const a = await read("evidence/audits/interson-step1-audit.json"),
  s = await read("src/integrations/interson/source.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  m = await read("src/integrations/interson/integration.json"),
  pkg = await read("package.json");
assert.equal(a.completedSteps, 1);
assert.equal(a.totalSteps, 3);
assert.equal(a.currentStep, 2);
assert.equal(a.selectedBaselineComplete, false);
assert.equal(a.rfCodecImplemented, true);
assert.equal(a.directAccessImplemented, false);
assert.equal(a.commonSourceImplemented, false);
assert.equal(a.nativeSdkImplemented, false);
assert.equal(
  a.source.manifestSha256,
  createHash("sha256")
    .update(
      await readFile(new URL("src/integrations/interson/source.json", core)),
    )
    .digest("hex"),
);
assert.equal(s.repositories.length, 3);
assert.equal(Object.keys(s.files).length, 38);
assert.equal(s.upstreamCodeExecuted, false);
assert.equal(s.upstreamCodeBundled, false);
assert.equal(s.contracts["seemore-sdk1-rf"].bytes, 987136);
assert.equal(s.contracts["simpli-array-sdk2-rf"].bytes, 520192);
const c = a.contract;
assert.equal(c.function, "decodeIntersonRf");
assert.equal(c.explicitSourceSelection, true);
assert.equal(c.arrayUpperBytesPreserved, true);
assert.equal(c.rawSnapshot, true);
assert.equal(c.singleBufferOnLittleEndianHost, true);
assert.equal(c.frameTimestampInvented, false);
assert.equal(c.nativeConnection, false);
assert.equal(c.sampleStorage, "signed16");
assert.equal(c.maxRetainedBytes, 4194304);
const v = a.validation;
assert.equal(v.focusedTests, 8);
assert.equal(v.skipped, 0);
assert.equal(v.allSigned16Patterns, 65536);
assert.equal(v.strictBuildAndHints, true);
assert.equal(v.reference.values, 753664);
assert.equal(v.reference.allSamplesCompared, true);
assert.equal(v.reference.upstreamCodeExecuted, false);
assert.equal(v.browserWorker.actualModuleWorker, true);
assert.equal(v.browserWorker.nativeConnection, false);
assert.equal(v.isolatedInstall.offlineTarballInstall, "passed");
assert.deepEqual(v.isolatedInstall.installedPackages, ["health-codec"]);
assert.equal(v.isolatedInstall.optionalBackendsInstalled, false);
assert.equal(v.selectedBundle.otherProfiles, false);
assert.equal(v.selectedBundle.optionalBackends, false);
assert.equal(v.physicalHardware, false);
const current = b.interson_work;
if (current.completedSteps === 1) assert.deepEqual(current, a);
else {
  assert.ok(current.completedSteps > 1);
  assert.equal(
    current.sourceAudit,
    "packages/health-codec/evidence/audits/interson-step1-audit.json",
  );
}
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + name + ".json", root)).interson_work,
    current,
  );
const candidate = b.ultrasound_candidate_audit.candidates.find(
  (c) => c.id === "interson",
);
assert.equal(candidate.completed_steps, current.completedSteps);
assert.equal(candidate.work_ref, "interson_work");
assert.equal(candidate.implemented, false);
assert.ok(m.routes[0].entrypoints.includes("health-codec/local/interson"));
if (current.completedSteps === 1) {
  assert.equal(m.access.kind, "decoder");
  assert.deepEqual(m.commonHandles, []);
} else assert.ok(m.commonHandles.some((h) => h.name === "intersonRfDevice"));
assert.ok(pkg.exports["./local/interson"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    priority: 9,
    candidate: "interson",
    step1: "source audit/passive RF codec",
    steps: "1/3",
    focusedTests: 8,
    referenceValues: 753664,
    directUsb: false,
    next: "common/source receive workflow",
  }),
);
