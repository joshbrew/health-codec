import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const core = new URL("../", import.meta.url),
  root = new URL("../../../", import.meta.url),
  read = async (p, b = core) =>
    JSON.parse(await readFile(new URL(p, b), "utf8")),
  hash = async (p) =>
    createHash("sha256")
      .update(await readFile(new URL(p, core)))
      .digest("hex");
const a = await read("evidence/audits/telemed-rf-audit.json"),
  source = await read("src/integrations/telemed/rf-source.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  m = await read("src/integrations/telemed/integration.json"),
  pkg = await read("package.json");
assert.equal(a.completedSteps, 2);
assert.equal(a.totalSteps, 3);
assert.equal(a.currentStep, 3);
assert.equal(a.selectedBaselineComplete, false);
assert.equal(a.channelFileImplemented, true);
assert.equal(a.beamformedFileImplemented, true);
for (const k of [
  "nativeWrapperImplemented",
  "windowsComImplemented",
  "androidSdkImplemented",
  "echoWaveAutomationImplemented",
])
  assert.equal(a[k], false);
assert.equal(
  a.rfSource.manifestSha256,
  await hash("src/integrations/telemed/rf-source.json"),
);
assert.equal(
  source.baseManifestSha256,
  await hash("src/integrations/telemed/source.json"),
);
assert.equal(Object.keys(source.recordings).length, 10);
assert.equal(source.archive.bytes, 314520006);
assert.equal(source.vendorCodeExecuted, false);
assert.equal(source.referenceRecordingsBundled, false);
const c = a.rfContract;
assert.deepEqual(c.formats, [
  "RF0001",
  "RF0002",
  "RF0003",
  "RF0004",
  "untagged-rf",
]);
assert.deepEqual(c.source4IqFormats, ["RF0002", "RF0003", "RF0004"]);
assert.equal(c.sampleStorage, "signed16");
assert.equal(c.rowTimestampStorage, "unsigned32");
assert.equal(c.defaultRowTimestampUnit, "unresolved");
assert.equal(c.timestampUnitConversion, false);
assert.equal(c.frameTimestampInvented, false);
assert.equal(c.cachedFrames, 0);
assert.equal(c.cachedIndexEntries, 0);
assert.equal(c.seekComplexity, "linear-header-scan-from-start");
assert.equal(c.untaggedExplicitOnly, true);
assert.equal(c.requestedCountAdvisory, true);
assert.equal(c.perRecordLayout, true);
assert.equal(c.truncatedTailsRejected, true);
const v = a.rfValidation;
assert.equal(v.newFocusedTests, 15);
assert.equal(v.channelRegressions, 14);
assert.equal(v.focusedTests, 29);
assert.equal(v.skipped, 0);
assert.equal(v.strictBuildAndHints, true);
assert.equal(v.allSigned16PatternsPerPlane, 65536);
assert.equal(v.planes, 2);
assert.deepEqual(v.streamWindow, {
  frames: 4097,
  cachedFrames: 0,
  cachedIndexEntries: 0,
});
assert.equal(v.reference.manufacturerRecordings, 10);
assert.equal(v.reference.completeRecordings, 6);
assert.equal(v.reference.truncatedRecordings, 4);
assert.equal(v.reference.frames, 2186);
assert.equal(v.reference.values, 301885978);
assert.equal(v.reference.metadataWords, 752702);
assert.equal(v.reference.allHeaderAndPayloadHashes, true);
assert.equal(v.reference.allSampleSumsAndExtrema, true);
assert.equal(v.reference.vendorCodeExecuted, false);
assert.equal(v.browserWorker.actualModuleWorker, true);
assert.equal(v.browserWorker.planarIq, true);
assert.equal(v.authenticatedGateway.authenticatedWorkerHttp, true);
assert.equal(v.authenticatedGateway.unsignedClocks, true);
assert.equal(v.isolatedInstall.offlineTarballInstall, "passed");
assert.deepEqual(v.isolatedInstall.installedPackages, ["health-codec"]);
assert.equal(v.isolatedInstall.optionalBackendsInstalled, false);
assert.equal(v.selectedBundle.unusedReaderExcluded, true);
assert.equal(v.selectedBundle.otherProfiles, false);
assert.equal(v.selectedBundle.vendorSdk, false);
assert.equal(v.physicalHardware, false);
const current = b.telemed_work;
if (current.completedSteps === 2) assert.deepEqual(current, a);
else {
  assert.ok(current.completedSteps > 2);
  assert.deepEqual(current.rfValidation, v);
  assert.deepEqual(current.rfContract, c);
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
assert.equal(candidate.work_ref, "telemed_work");
assert.deepEqual(candidate.increments, current.increments);
assert.ok(m.commonHandles.some((h) => h.name === "telemedRfDevice"));
assert.ok(m.routes[0].sources.includes("file-input.ts"));
assert.ok(m.routes[0].sources.includes("rf-source.json"));
assert.ok(pkg.exports["./files/telemed"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    priority: 9,
    candidate: "telemed",
    steps: "2/3",
    focusedTests: 29,
    publishedRfValues: v.reference.values,
    truncatedTailsRejected: 4,
    nativeSdk: false,
    next: "public native-wrapper workflow/final audit",
  }),
);
