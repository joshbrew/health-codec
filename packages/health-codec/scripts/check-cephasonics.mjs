import { assertPriorityReached } from './assert-priority-reached.mjs';
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
const root = new URL("../../../", import.meta.url),
  core = new URL("../", import.meta.url),
  read = async (p, b = core) =>
    JSON.parse(await readFile(new URL(p, b), "utf8"));
const a = await read("evidence/audits/cephasonics-audit.json"),
  b = await read("docs/health-codec-integration-backlog.json", root),
  s = await read("src/integrations/cephasonics/source.json"),
  m = await read("src/integrations/cephasonics/integration.json"),
  pkg = await read("package.json");
assert.equal(a.status, "partial_gated");
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.codecImplemented, true);
assert.equal(a.directAccessImplemented, false);
assert.equal(a.nativeSdkImplemented, false);
assert.equal(a.usServerImplemented, false);
assert.equal(
  a.source.manifestSha256,
  createHash("sha256")
    .update(
      await readFile(new URL("src/integrations/cephasonics/source.json", core)),
    )
    .digest("hex"),
);
assert.equal(s.upstream.commit, "d960f9d344a60430ef2c24e62f67ac7331e092e1");
assert.equal(a.source.primaryFiles, 10);
assert.equal(s.runtimeUpstreamCode, false);
assert.equal(s.directAccess.implemented, false);
assert.equal(m.access.kind, "decoder");
assert.equal(m.commonHandles.length, 0);
const c = a.contract;
assert.equal(c.channels, 64);
assert.equal(c.packedBits, 12);
assert.deepEqual(c.physicalBlocks, [0, 32, 16, 48]);
assert.equal(c.rawSnapshot, true);
assert.equal(c.explicitOutputReuse, true);
assert.equal(c.overlapSafe, true);
assert.equal(c.fullOutputBackingBudgeted, true);
assert.equal(c.sharedBuffers, false);
assert.equal(c.timestampsInvented, false);
assert.equal(c.platformAssembly, false);
assert.equal(c.automaticDeviceAccess, false);
const v = a.validation;
assert.equal(v.focusedTests, 10);
assert.equal(v.skipped, 0);
assert.equal(v.strictBuildAndHints, true);
assert.equal(v.allSigned12Patterns, 4096);
assert.equal(v.allPhysicalChannels, 64);
assert.equal(v.streamWindow.packets, 4097);
assert.equal(v.streamWindow.cachedHistory, 0);
assert.equal(v.reference.pinnedUpstreamKernelExecuted, true);
assert.equal(v.reference.kernelExpressionsChanged, false);
assert.equal(v.reference.frames, 8);
assert.equal(v.reference.values, 312896);
assert.equal(v.reference.vendorSdk, false);
assert.equal(v.reference.cudaRuntime, false);
assert.equal(v.reference.sourceBundled, false);
assert.equal(v.browserWorker.actualModuleWorker, true);
assert.equal(v.browserWorker.explicitOutputReuse, true);
assert.equal(v.isolatedInstall.offlineTarballInstall, "passed");
assert.deepEqual(v.isolatedInstall.installedPackages, ["health-codec"]);
assert.equal(v.isolatedInstall.optionalBackendsInstalled, false);
assert.equal(v.selectedBundle.nativeSdk, false);
assert.equal(v.selectedBundle.cudaBackend, false);
assert.equal(v.selectedBundle.upstreamRuntimeCode, false);
assert.equal(v.physicalHardware, false);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
assert.ok(pkg.exports["./local/cephasonics"]);
assert.deepEqual(b.cephasonics_work, a);
for (const n of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + n + ".json", root)).cephasonics_work,
    a,
  );
const candidate = b.ultrasound_candidate_audit.candidates.find(
  (c) => c.id === "cephasonics",
);
assert.equal(candidate.implemented, false);
assert.equal(candidate.implementation_status, "partial_gated");
assert.equal(candidate.completed_steps, 3);
assert.equal(candidate.physical_acceptance, false);
assertPriorityReached(b.priority_plan, 9);
const t = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "ultrasound-exporters");
// Later candidates can advance without invalidating this completed source audit.
assert.ok(
  b.ultrasound_candidate_audit.candidates.some(
    (c) => c.id === t.active_candidate,
  ),
);
assert.equal(b[t.work_ref]?.candidate, t.active_candidate);
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    priority: 9,
    candidate: "cephasonics",
    selectedDecoderAudit: "3/3",
    directAccess: "gated",
    focusedTests: 10,
    referenceValues: 312896,
    upstreamRuntime: false,
    activeCandidate: t.active_candidate,
  }),
);
