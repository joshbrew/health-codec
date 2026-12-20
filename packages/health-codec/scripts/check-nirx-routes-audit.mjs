import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const core = new URL("../", import.meta.url),
  root = new URL("../../../", import.meta.url);
const json = async (path, base = root) =>
  JSON.parse(await readFile(new URL(path, base), "utf8"));
const a = await json("evidence/audits/nirx-step2-audit.json", core),
  b = await json("docs/health-codec-integration-backlog.json");
assert.equal(a.completedSteps, 2);
assert.equal(a.totalSteps, 3);
assert.equal(
  a.validation.newCoreRouteTests +
    a.validation.newNodeNativeGatewayTests +
    a.validation.newNodeRecordingHttpTests,
  13,
);
assert.equal(
  a.validation.artinisCoreRouteResourceRegressions +
    a.validation.artinisNodeNativeRecordingHttpRegressions,
  20,
);
assert.equal(a.validation.totalFocusedTests, 33);
for (const k of ["emptySetup", "publisherPinsPreserved"])
  assert.equal(a.native[k], true);
assert.equal(a.native.backendLoadedOnImport, false);
assert.equal(a.gateway.dataOnlySnapshot, true);
assert.equal(a.gateway.inletHintsOnly, true);
for (const k of [
  "expectedSubjectIdRequired",
  "nativeApiSubjectScoped",
  "hostPathAndLimitsFixed",
  "readonlyWorker",
  "optionalHdf5Lazy",
  "finiteNoPrefetch",
  "rawTimeUnitsAndProcessedTypesPreserved",
])
  assert.equal(a.recording[k], true, k);
assert.equal(a.recording.arbitraryNativeOtherSubjectAccess, false);
assert.equal(a.recording.nativeFolderOrNirsParser, false);
assert.deepEqual(a.shared.pinnedFamilies, ["Artinis", "NIRx"]);
assert.deepEqual(a.shared.recordingFamilies, ["Artinis", "OBELAB", "NIRx"]);
for (const [proof, vendor, software] of [
  [a.validation.actualBrowser, "NIRx", "Aurora"],
  [a.validation.artinisBrowserRegression, "Artinis", "OxySoft"],
]) {
  assert.equal(proof.actualBrowserGateway, true);
  assert.equal(proof.vendor, vendor);
  assert.equal(proof.software, software);
  assert.deepEqual(proof.values, [0, 123.25, -1]);
  assert.equal(proof.timestamps.length, 3);
  for (const k of [
    "nan",
    "infinity",
    "typed",
    "sameSelectedArray",
    "xml",
    "clockEvidence",
  ])
    assert.equal(proof[k], true, k);
  assert.equal(proof.setupWaveformPulls, 0);
  assert.equal(proof.idleExtraPulls, 0);
  assert.equal(proof.physicalHardware, false);
}
for (const k of [
  "strictCoreAndNodeHints",
  "nativeCloseAcknowledged",
  "actualReadonlyHdf5Worker",
  "authenticatedWorkerHttp",
  "fileHashUnchanged",
  "offlineCoreNodeInstall",
])
  assert.equal(a.validation[k], true, k);
assert.equal(a.validation.forcedNativeClose, false);
assert.equal(a.validation.workspaceLinks, false);
assert.equal(a.validation.optionalBackendsInstalledByProof, 0);
assert.equal(a.validation.vendorRecording, false);
const t = b.priority_plan.priorities
  .find((p) => p.number === 7)
  .targets.find((t) => t.id === "nirx-depth");
assert.deepEqual(
  t.increments.slice(0, 2).map((x) => x.status),
  ["implemented", "implemented"],
);
assert.ok(b.nirx_direct_work.completedSteps >= 2);
for (const path of [
  "docs/device-coverage-inventory.json",
  "docs/device-api-progress.json",
  "docs/health-codec-typed-unified-progress.json",
])
  assert.deepEqual((await json(path)).nirx_direct_work, b.nirx_direct_work);
for (const path of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(path, root));
const pkg = await json("package.json", core),
  node = await json("packages/health-codec-node/package.json");
for (const entry of ["./local/nirx", "./files/nirx"])
  assert.ok(pkg.exports[entry]);
for (const entry of ["./nirx", "./nirx/snirf"]) assert.ok(node.exports[entry]);
assert.ok(pkg.files.includes("evidence/audits/nirx-step2-audit.json"));
assert.deepEqual(pkg.dependencies ?? {}, {});
const guide = await readFile(new URL("docs/optical/NIRX.md", core), "utf8");
for (const text of [
  "evidence/audits/nirx-step2-audit.json",
  "nirxGatewayDevice",
  "health-codec-node/nirx/snirf",
  "SubjectID",
  "EOF",
  "BigInt",
  ".hdr/.wlX/.evt/.probeInfo.mat/.nirs",
  "lastCloseResult",
  "start({})",
])
  assert.ok(guide.includes(text), text);
console.log(
  JSON.stringify({
    completedSteps: 2,
    newNirxTests: 13,
    artinisRegressions: 20,
    actualBrowserNativeGateway: true,
    readonlyWorkerHttp: true,
    offlineCoreNodeInstall: true,
    mirrors: 4,
    physicalHardware: false,
  }),
);
