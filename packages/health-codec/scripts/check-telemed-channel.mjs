import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, b = core) =>
    JSON.parse(await readFile(new URL(p, b), "utf8"));
const a = await read("evidence/audits/telemed-channel-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  s = await read("src/integrations/telemed/source.json"),
  m = await read("src/integrations/telemed/integration.json"),
  pkg = await read("package.json");
assert.equal(a.completedSteps, 1);
assert.equal(a.totalSteps, 3);
assert.equal(a.currentStep, 2);
assert.equal(a.selectedBaselineComplete, false);
assert.equal(a.channelFileImplemented, true);
for (const key of [
  "beamformedFileImplemented",
  "nativeWrapperImplemented",
  "windowsComImplemented",
  "androidSdkImplemented",
])
  assert.equal(a[key], false);
assert.equal(
  a.source.manifestSha256,
  createHash("sha256")
    .update(
      await readFile(new URL("src/integrations/telemed/source.json", core)),
    )
    .digest("hex"),
);
assert.equal(Object.keys(s.archives).length, 4);
assert.equal(Object.keys(s.files).length, 9);
assert.equal(Object.keys(s.recordings).length, 3);
assert.equal(s.routes.channelFile.implemented, true);
assert.equal(s.routes.wrapper.implemented, false);
const c = a.contract;
assert.equal(c.signature, "CH0001");
assert.equal(c.prefixBytes, 54);
assert.equal(c.nativeScalarWords, 12);
assert.equal(c.frameTimestampInvented, false);
assert.equal(c.compoundReconstruction, false);
assert.equal(c.cachedFrames, 0);
assert.equal(c.framePrefetch, false);
assert.equal(c.headerOnlySetup, true);
assert.equal(c.concreteSourceTools, true);
assert.equal(c.sharedOwnedFileLifecycle, true);
assert.equal(c.pulsePairWordsUnmerged, true);
const v = a.validation;
assert.equal(v.focusedTests, 14);
assert.equal(v.skipped, 0);
assert.equal(v.strictBuildAndHints, true);
assert.equal(v.allSigned16Patterns, 65536);
assert.equal(v.streamWindow.frames, 4097);
assert.equal(v.reference.manufacturerRecordings, 3);
assert.equal(v.reference.values, 97363200);
assert.equal(v.reference.metadataWords, 68960);
assert.equal(v.reference.allMetadataAndPayloadHashes, true);
assert.equal(v.reference.manufacturerMatlabExecuted, false);
assert.equal(v.browserWorker.actualModuleWorker, true);
assert.equal(v.authenticatedGateway.authenticatedWorkerHttp, true);
assert.equal(v.isolatedInstall.offlineTarballInstall, "passed");
assert.deepEqual(v.isolatedInstall.installedPackages, ["health-codec"]);
assert.equal(v.isolatedInstall.optionalBackendsInstalled, false);
assert.equal(v.selectedBundle.vendorSdk, false);
assert.equal(v.selectedBundle.otherProfiles, false);
assert.equal(v.physicalHardware, false);
// This audit is immutable step1 evidence; later increments own current work state.
const current = b.telemed_work;
if (current.completedSteps === 1) assert.deepEqual(current, a);
else {
  assert.ok(current.completedSteps > a.completedSteps);
  assert.equal(
    current.sourceAudit,
    "packages/health-codec/evidence/audits/telemed-channel-audit.json",
  );
  assert.deepEqual(current.validation, a.validation);
  assert.deepEqual(current.contract, a.contract);
}
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + n + ".json", root)).telemed_work,
    current,
  );
const candidate = b.ultrasound_candidate_audit.candidates.find(
  (c) => c.id === "telemed",
);
assert.equal(candidate.completed_steps, current.completedSteps);
assert.equal(candidate.implemented, false);
assert.equal(candidate.work_ref, "telemed_work");
assert.ok(m.commonHandles.some((h) => h.name === "telemedChannelDevice"));
assert.ok(pkg.exports["./files/telemed"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    priority: 9,
    candidate: "telemed",
    steps: "1/3",
    focusedTests: 14,
    publishedChannelValues: 97363200,
    nativeSdk: false,
    next: "beamformed RF/IQ recording formats",
  }),
);
