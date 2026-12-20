import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, base = core) =>
    JSON.parse(await readFile(new URL(p, base), "utf8"));
const a = await read("evidence/audits/openlifu-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  s = await read("src/integrations/openlifu/source.json"),
  pkg = await read("package.json");
assert.equal(a.completedSteps, 1);
assert.equal(a.totalSteps, 3);
assert.equal(a.currentStep, 2);
assert.equal(a.nativeCodecImplemented, true);
assert.equal(a.commonDeviceImplemented, false);
assert.equal(a.liveTransportImplemented, false);
assert.equal(a.fileImporterImplemented, false);
assert.equal(a.selectedBaselineComplete, false);
assert.equal(a.source.sdkCommit, s.sdk.commit);
assert.equal(s.sdk.commit, "85240fce9d9712a5510423ceca77741481758295");
assert.equal(
  a.source.planningCommit,
  "b344092119936e8daa2f14e37f52ea02477637bd",
);
assert.equal(a.source.sdkLicense, "Apache-2.0");
assert.equal(a.source.sdkPythonRequirement, ">=3.12");
assert.equal(a.source.planningPythonRequirement, ">=3.10");
assert.equal(a.source.upstreamSourceBundled, false);
assert.equal(
  a.source.manifestSha256,
  createHash("sha256")
    .update(
      await readFile(new URL("src/integrations/openlifu/source.json", core)),
    )
    .digest("hex"),
);
assert.equal(s.observations.flatMap((o) => o.commands).length, 21);
assert.equal(new Set(s.observations.flatMap((o) => o.commands)).size, 21);
assert.equal(a.contract.selectedResponseOpcodes, 21);
assert.equal(a.contract.packetOverheadBytes, 12);
assert.equal(a.contract.defaultMaxPayloadBytes, 4096);
assert.equal(a.contract.ownedBufferSnapshots, true);
assert.equal(a.contract.commandSender, false);
assert.equal(a.contract.deviceIo, false);
assert.equal(a.contract.floatRounding, false);
assert.equal(a.contract.nativeFloatBitsPreserved, true);
const v = a.validation;
assert.equal(v.totalFocusedTests, 17);
assert.equal(v.skipped, 0);
assert.equal(v.strictComponentAndOutputHints, true);
assert.equal(v.independentReference.packets, 512);
assert.equal(v.independentReference.exactBytes, 1062319);
assert.equal(v.independentReference.pureUpstreamPacketClassExecuted, true);
assert.equal(v.independentReference.hardwareSdkImported, false);
assert.equal(v.streamWindow.packets, 65537);
assert.equal(v.streamWindow.closedScratchCapacityBytes, 0);
assert.equal(v.streamWindow.historyCache, false);
assert.equal(v.actualBrowserWorker.actualModuleWorker, true);
assert.equal(v.actualBrowserWorker.unroundedFloat, true);
assert.equal(v.actualBrowserWorker.deviceOpened, false);
assert.equal(v.isolatedCoreInstall.offlineTarballInstall, "passed");
assert.deepEqual(v.isolatedCoreInstall.installedPackages, ["health-codec"]);
assert.equal(v.isolatedCoreInstall.optionalBackendsInstalled, false);
assert.equal(v.isolatedCoreInstall.workspaceLinks, false);
assert.equal(v.selectedBrowserBundle.contributingModules, 1);
assert.equal(v.selectedBrowserBundle.deviceIo, false);
assert.equal(v.physicalHardware, false);
const w = b.openlifu_work;
if (w.completedSteps === 1) assert.deepEqual(w, a);
else assert.equal(w.sourceAudit, "packages/health-codec/evidence/audits/openlifu-audit.json");
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual((await read("docs/" + n + ".json", root)).openlifu_work, w);
const candidate = b.ultrasound_candidate_audit.candidates.find(
  (c) => c.id === "openwater-openlifu",
);
assert.equal(candidate.work_ref, "openlifu_work");
assert.ok(
  candidate.implementation_refs.includes("packages/health-codec/docs/imaging/OPENLIFU.md"),
);
assert.ok(pkg.exports["./local/openlifu"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const p of [
  "docs/imaging/OPENLIFU.md",
  "evidence/audits/openlifu-audit.json",
  "src/integrations/openlifu/source.json",
  "src/integrations/openlifu/NOTICE.md",
])
  assert.ok(pkg.files.includes(p));
for (const p of a.implementationRefs) await stat(new URL(p, root));
for (const p of [
  "dist/local/openlifu.js",
  "dist/local/openlifu.d.ts",
  "dist/integrations/openlifu/types.d.ts",
])
  await stat(new URL(p, core));
console.log(
  JSON.stringify({
    candidate: a.candidate,
    steps: "1/3",
    focusedTests: 17,
    referencePackets: 512,
    selectedResponseOpcodes: 21,
    nativeDriver: false,
    optionalBackends: 0,
    physicalAcceptance: false,
  }),
);
