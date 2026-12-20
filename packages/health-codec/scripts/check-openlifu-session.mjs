import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, b = core) =>
    JSON.parse(await readFile(new URL(p, b), "utf8"));
const a = await read("evidence/audits/openlifu-step2-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  m = await read("src/integrations/openlifu/integration.json"),
  pkg = await read("package.json");
assert.equal(a.completedSteps, 2);
assert.equal(a.currentStep, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.selectedBaselineComplete, false);
assert.equal(a.commonDeviceImplemented, true);
assert.equal(a.liveTransportImplemented, true);
assert.equal(a.fileImporterImplemented, false);
assert.equal(a.source.sdkCommit, "85240fce9d9712a5510423ceca77741481758295");
assert.equal(
  a.source.sourceManifestSha256,
  createHash("sha256")
    .update(
      await readFile(new URL("src/integrations/openlifu/source.json", core)),
    )
    .digest("hex"),
);
const c = a.contract;
assert.equal(c.componentQueryCombinations, 23);
assert.equal(c.distinctCommandOpcodes, 21);
for (const k of [
  "setupSendsBytes",
  "arbitraryCommandSender",
  "actuation",
  "automaticPolling",
  "backgroundReader",
  "prefetch",
  "retries",
  "automaticFallback",
  "nativeClocksInvented",
  "nativeAcquisitionStopped",
])
  assert.equal(c[k], false, k);
for (const k of [
  "fixedEmptyPayloadReadRequests",
  "componentOutputHints",
  "allQueryOutputsNonNever",
  "unmatchedCallbackAwaited",
  "sharedOwnerAndQuarantine",
  "nativePortToolsPreserved",
  "hostSourcePinned",
  "closeReleasesScratch",
])
  assert.equal(c[k], true, k);
assert.deepEqual(c.queryCorrelation, ["id", "command"]);
assert.deepEqual(c.commonMetrics, ["temperature", "profile"]);
assert.equal(c.defaultUnmatchedPacketBudget, 64);
const v = a.validation;
assert.equal(v.newSessionTests, 20);
assert.equal(v.totalFocusedTests, 37);
assert.equal(v.sharedRegressions, 120);
assert.equal(v.skipped, 0);
assert.equal(v.fullBuildAndStrictHints, true);
assert.equal(v.querySourceReference.sourceAstPairs, 23);
assert.equal(v.querySourceReference.queryVectors, 230);
assert.equal(v.querySourceReference.pureUpstreamPacketClassExecuted, true);
assert.equal(v.querySourceReference.hardwareSdkImported, false);
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
assert.equal(v.actualBrowserWorker.commonTemperature, true);
assert.equal(v.authenticatedGateway.authenticatedWorkerHttp, true);
assert.equal(v.authenticatedGateway.actualTcp, true);
assert.equal(v.authenticatedGateway.hostOwnerAndEndpointPinned, true);
assert.equal(v.authenticatedGateway.cleanWorkerClose, true);
assert.equal(v.isolatedCoreInstall.offlineTarballInstall, "passed");
assert.deepEqual(v.isolatedCoreInstall.installedPackages, ["health-codec"]);
assert.equal(v.isolatedCoreInstall.optionalBackendsInstalled, false);
assert.equal(v.selectedAccessBundle.otherDeviceProfiles, false);
assert.equal(v.selectedAccessBundle.optionalBackends, 0);
assert.equal(v.selectedCodecBundle.deviceIo, false);
assert.equal(v.physicalHardware, false);
const w = b.openlifu_work;
if (w.completedSteps === 2) assert.deepEqual(w, a);
else
  assert.ok(
    w.implementationRefs.includes(
      "packages/health-codec/evidence/audits/openlifu-step2-audit.json",
    ),
  );
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + n + ".json", root)).openlifu_work, w);
assert.ok(
  m.commonHandles.some(
    (h) =>
      h.name === "openLifuDevice" && h.import === "health-codec/local/openlifu",
  ),
);
assert.equal(
  m.guide,
  w.completedSteps === 2
    ? "../../../docs/imaging/OPENLIFU-SERIAL.md"
    : "../../../docs/imaging/OPENLIFU-AUDIT.md",
);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const p of a.implementationRefs) await stat(new URL(p, root));
for (const p of ["docs/imaging/OPENLIFU-SERIAL.md", "evidence/audits/openlifu-step2-audit.json"])
  assert.ok(pkg.files.includes(p));
const target = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "ultrasound-exporters");
if (w.completedSteps === 2) {
  assert.equal(target.active_candidate, "openwater-openlifu");
  assert.equal(target.work_ref, "openlifu_work");
}
const candidate = b.ultrasound_candidate_audit.candidates.find(
  (c) => c.id === "openwater-openlifu",
);
assert.equal(candidate.completed_steps, w.completedSteps);
assert.equal(candidate.implemented, w.completedSteps === 3);
console.log(
  JSON.stringify({
    candidate: "openwater-openlifu",
    steps: "2/3",
    componentQueries: 23,
    newSessionTests: 20,
    focusedTests: 37,
    sharedRegressions: 120,
    queryReferenceVectors: 230,
    commonFactory: "openLifuDevice",
    optionalBackends: 0,
    physicalHardware: false,
  }),
);
