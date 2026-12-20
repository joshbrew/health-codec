import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const core = new URL("../", import.meta.url),
  workspace = new URL("../../../", import.meta.url),
  json = async (u) => JSON.parse(await readFile(u, "utf8"));
const a = await json(new URL("evidence/audits/artinis-step2-audit.json", core)),
  b = await json(
    new URL("docs/health-codec-integration-backlog.json", workspace),
  );
assert.equal(a.completedSteps, 2);
assert.equal(a.status, "in_progress");
const v = a.validation;
assert.equal(
  v.newCoreRouteTests +
    v.sharedCoreRecordingRegressions +
    v.newNodeNativeGatewayTests +
    v.newNodeRecordingHttpTests +
    v.sharedNodeRecordingRegressions,
  34,
);
assert.equal(v.totalFocusedTests, 34);
assert.equal(v.actualReadonlyHdf5Worker, true);
assert.equal(v.gatewayBrowserCodeInOwnedNodeWorker, true);
assert.equal(v.physicalHardware, false);
assert.equal(v.vendorRecording, false);
assert.equal(a.native.emptySetup, true);
assert.equal(a.native.backendLoadedOnImport, false);
assert.equal(a.gateway.actualBrowserUdpClaim, false);
assert.equal(a.recording.nativeApiSubjectScoped, true);
assert.equal(a.recording.proprietaryFormatClaim, false);
assert.equal(a.shared.canonicalSnirfErrorIdentity, true);
const t = b.priority_plan.priorities
  .find((p) => p.number === 7)
  .targets.find((t) => t.id === "artinis-depth");
assert.deepEqual(
  t.increments.slice(0, 2).map((x) => x.status),
  ["implemented", "implemented"],
);
assert.ok(b.artinis_direct_work.completedSteps >= 2);
for (const path of [
  "docs/device-coverage-inventory.json",
  "docs/device-api-progress.json",
  "docs/health-codec-typed-unified-progress.json",
])
  assert.deepEqual(
    (await json(new URL(path, workspace))).artinis_direct_work,
    b.artinis_direct_work,
  );
for (const path of [...a.implementationRefs, ...t.implementation_refs])
  await stat(new URL(path, workspace));
const cp = await json(new URL("package.json", core)),
  np = await json(
    new URL("packages/health-codec-node/package.json", workspace),
  );
assert.ok(cp.exports["./files/artinis"]);
assert.ok(np.exports["./artinis"]);
assert.ok(np.exports["./artinis/snirf"]);
assert.ok(cp.files.includes("evidence/audits/artinis-step2-audit.json"));
assert.deepEqual(cp.dependencies ?? {}, {});
const guide = await readFile(new URL("docs/optical/ARTINIS.md", core), "utf8");
for (const s of [
  "selected baseline 2/3",
  "health-codec-node/artinis",
  "artinisGatewayDevice",
  "health-codec/files/artinis",
  "SubjectID",
])
  assert.ok(guide.includes(s), s);
console.log(
  JSON.stringify({
    completedSteps: 2,
    focusedTests: 34,
    hostPinnedNativeGateway: true,
    subjectScopedRecordings: true,
    mirrors: 4,
    optionalBackendDownloads: 0,
    physicalHardware: false,
  }),
);
