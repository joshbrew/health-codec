import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, b = core) =>
    JSON.parse(await readFile(new URL(p, b), "utf8"));
const a = await read("evidence/audits/clarius-step1-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  s = await read("src/integrations/clarius/source.json"),
  m = await read("src/integrations/clarius/integration.json"),
  pkg = await read("package.json");
assert.equal(a.completedSteps, 1);
assert.equal(a.totalSteps, 3);
assert.equal(a.currentStep, 2);
assert.equal(a.selectedBaselineComplete, false);
assert.equal(a.nativeRawImplemented, true);
assert.equal(a.castLiveImplemented, false);
assert.equal(a.solumLiveImplemented, false);
assert.equal(a.sidecarImplemented, false);
assert.equal(
  a.source.sourceManifestSha256,
  createHash("sha256")
    .update(
      await readFile(new URL("src/integrations/clarius/source.json", core)),
    )
    .digest("hex"),
);
assert.equal(
  s.repositories.research.commit,
  "f6b475cd66c987fc918e86f0f8f496e920e30222",
);
assert.equal(Object.keys(s.repositories).length, 4);
assert.ok(
  Object.values(s.repositories).every((r) => r.license === "BSD-3-Clause"),
);
assert.ok(s.findings.some((f) => f.id === "magnetometer-units-conflict"));
assert.equal(s.routes.cast.implemented, false);
assert.equal(s.routes.solum.implemented, false);
const c = a.contract;
assert.equal(c.headerBytes, 20);
assert.equal(c.timestampBytes, 8);
assert.equal(c.idBasedSemantics, false);
assert.equal(c.prefetch, false);
assert.equal(c.cachedFrames, 0);
assert.equal(c.randomAccess, true);
assert.equal(c.concreteSourceToolsPreserved, true);
assert.equal(c.sharedOwnedFileLifecycle, true);
assert.equal(c.archiveBackend, false);
const v = a.validation;
assert.equal(v.focusedTests, 16);
assert.equal(v.skipped, 0);
assert.equal(v.allSigned16Patterns, 65536);
assert.equal(v.streamWindow.frames, 32769);
assert.equal(v.manufacturerReference.recordings, 96);
assert.equal(v.manufacturerReference.frames, 144);
assert.equal(v.manufacturerReference.samples, 6878);
assert.equal(v.manufacturerReference.manufacturerReaderExecuted, true);
assert.equal(v.manufacturerReference.hardwareSdkImported, false);
assert.equal(v.browserWorker.actualModuleWorker, true);
assert.equal(v.browserWorker.commonImaging, true);
assert.equal(v.authenticatedGateway.authenticatedWorkerHttp, true);
assert.equal(v.authenticatedGateway.typedValuesAndRawPreserved, true);
assert.equal(v.authenticatedGateway.sharedSampleBufferAcrossHttp, false);
assert.equal(v.isolatedCoreInstall.offlineTarballInstall, "passed");
assert.deepEqual(v.isolatedCoreInstall.installedPackages, ["health-codec"]);
assert.equal(v.isolatedCoreInstall.optionalBackendsInstalled, false);
assert.equal(v.selectedBundle.otherDeviceProfiles, false);
assert.equal(v.selectedBundle.hardwareSdk, false);
assert.equal(v.physicalHardware, false);
const w = b.clarius_work;
if (w.completedSteps === 1) assert.deepEqual(w, a);
else
  assert.equal(w.sourceAudit, "packages/health-codec/evidence/audits/clarius-step1-audit.json");
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + n + ".json", root)).clarius_work, w);
const candidate = b.ultrasound_candidate_audit.candidates.find(
  (c) => c.id === "clarius",
);
assert.equal(candidate.work_ref, "clarius_work");
assert.equal(candidate.completed_steps, w.completedSteps);
assert.ok(m.commonHandles.some((h) => h.name === "clariusRawDevice"));
assert.ok(pkg.exports["./files/clarius"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    candidate: "clarius",
    steps: "1/3",
    focusedTests: 16,
    manufacturerRecordings: 96,
    nativeRawPlayback: true,
    liveSdk: false,
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
