import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
const core = new URL("../", import.meta.url),
  root = new URL("../../../", import.meta.url),
  json = async (p, base = root) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await json("evidence/audits/nirx-final-audit.json", core),
  previous = await json("evidence/audits/nirx-step2-audit.json", core),
  b = await json("docs/health-codec-integration-backlog.json");
assert.equal(a.status, "partial_gated");
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.deepEqual(a.selectedNative, previous.native);
assert.deepEqual(a.selectedGateway, previous.gateway);
assert.deepEqual(a.selectedRecording, previous.recording);
assert.equal(a.modelBoundaries.length, 11);
assert.equal(a.followups.length, 3);
assert.equal(a.implementationFollowups.length, 1);
assert.equal(a.implementationFollowups[0].status, "queued");
assert.match(a.implementationFollowups[0].reason, /not an access gate/);
for (const f of a.followups) {
  assert.equal(f.status, "access_gated");
  assert.equal(
    b.priority_plan.access_followups.find((x) => x.id === f.id).evidence_ref,
    "packages/health-codec/evidence/audits/nirx-final-audit.json",
  );
}
const v = a.validation,
  p = v.actualBrowserNativeGateway,
  s = v.actualStructuralBrowser;
assert.equal(v.historicalRouteTests + v.newFinalTests, 40);
assert.equal(v.newFinalCoreTests + v.newSharedNativePinTests, 7);
assert.equal(v.totalFocusedTests, 40);
assert.equal(p.vendor, "NIRx");
assert.equal(p.software, "Aurora");
assert.equal(p.actualBrowserGateway, true);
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
  assert.equal(p[k], true, k);
for (const proof of [p, s]) {
  assert.equal(proof.physicalHardware, false);
  assert.equal(proof.setupWaveformPulls ?? proof.setupReads, 0);
  assert.equal(proof.idleExtraPulls ?? proof.idleReads, 0);
}
assert.equal(s.frames, 16384);
assert.equal(s.closes, 1);
assert.equal(s.rawChannels, 4);
assert.equal(s.selectedChannels, 2);
assert.equal(s.nativeLossUnknown, true);
for (const k of [
  "strictCoreAndNodeHints",
  "actualNativeCloseAcknowledged",
  "actualReadonlyHdf5Worker",
  "authenticatedWorkerHttp",
  "fileHashUnchanged",
  "offlineCoreNodeInstall",
])
  assert.equal(v[k], true, k);
assert.equal(v.forcedNativeClose, false);
assert.equal(v.optionalBackendsInstalled, 0);
assert.equal(v.workspaceLinks, false);
assert.equal(v.vendorRecording, false);
for (const k of [
  "gatewayControlCharactersRejected",
  "nativeUidOwnDataProperty",
  "dataOnlyGatewaySettings",
  "lateReadyFenced",
])
  assert.equal(a.resources[k], true, k);
assert.equal(a.resources.physicalModelProfilesAdded, 0);
assert.equal(a.resources.totalProcessRamBoundClaim, false);
assert.equal(a.resources.physicalThroughputClaim, false);
assert.ok(
  a.sources.some((x) => x.version === "NIRStar14.1 revision15,2015-06-23"),
);
assert.ok(a.sources.some((x) => x.version === "3.0.1.108"));
const p7 = b.priority_plan.priorities.find((x) => x.number === 7),
  target = p7.targets.find((x) => x.id === "nirx-depth"),
  next = b.priority_plan.priorities
    .find((x) => x.number === 8)
    .targets.find((x) => x.id === "tekscan");
assert.equal(p7.status, "partial_gated");
assert.equal(target.status, "partial_gated");
assert.deepEqual(
  target.increments.map((x) => x.status),
  ["implemented", "implemented", "implemented"],
);
assert.ok(next);
assert.equal(b.nirx_direct_work.completedSteps, 3);
assert.equal(
  b.nirx_direct_work.audit,
  "packages/health-codec/evidence/audits/nirx-final-audit.json",
);
for (const path of [
  "docs/device-coverage-inventory.json",
  "docs/device-api-progress.json",
  "docs/health-codec-typed-unified-progress.json",
])
  assert.deepEqual((await json(path)).nirx_direct_work, b.nirx_direct_work);
for (const path of [
  ...a.implementationRefs,
  ...target.implementation_refs,
  ...next.implementation_refs,
])
  await stat(new URL(path, root));
const meta = await json("src/integrations/nirx/integration.json", core),
  pkg = await json("package.json", core);
assert.equal(meta.guide, "../../../docs/optical/NIRX-AUDIT.md");
for (const path of ["docs/optical/NIRX-AUDIT.md", "evidence/audits/nirx-final-audit.json"])
  assert.ok(pkg.files.includes(path));
assert.deepEqual(pkg.dependencies ?? {}, {});
const guide = await readFile(new URL("docs/optical/NIRX-AUDIT.md", core), "utf8");
for (const text of [
  "Overall NIRx remains partial/contract-gated",
  "queued implementation",
  "NIRScoutX+",
  "WINGS2",
  "16384",
  "40 focused tests",
  "priority 8",
])
  assert.ok(guide.includes(text), text);
console.log(
  JSON.stringify({
    selectedBaseline: "3/3",
    overall: "partial_gated",
    focusedTests: 40,
    structuralBrowserFrames: 16384,
    actualBrowserNativeGateway: true,
    nativeCloseAcknowledged: true,
    publicOlderReader: "queued_not_access_gated",
    mirrors: 4,
    nextPriority: 8,
    next: "Tekscan",
    physicalHardware: false,
  }),
);
