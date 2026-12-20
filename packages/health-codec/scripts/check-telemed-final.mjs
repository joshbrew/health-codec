import { assertPriorityReached } from './assert-priority-reached.mjs';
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
const a = await read("evidence/audits/telemed-final-audit.json"),
  old = await read("evidence/audits/telemed-rf-audit.json"),
  s = await read("src/integrations/telemed/native-source.json"),
  contract = await read(
    "../health-codec-node/src/integrations/telemed/wrapper-contract.json",
  ),
  b = await read("docs/health-codec-integration-backlog.json", root),
  pkg = await read("package.json"),
  npkg = await read("../health-codec-node/package.json"),
  m = await read("src/integrations/telemed/integration.json");
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.selectedBaselineComplete, true);
assert.equal(a.status, "partial_gated");
assert.equal(a.channelFileImplemented, true);
assert.equal(a.beamformedFileImplemented, true);
assert.equal(a.nativeInspectionImplemented, true);
for (const k of [
  "nativeWrapperImplemented",
  "windowsComImplemented",
  "androidSdkImplemented",
  "echoWaveAutomationImplemented",
])
  assert.equal(a[k], false);
assert.deepEqual(a.validation, old.validation);
assert.deepEqual(a.rfValidation, old.rfValidation);
assert.deepEqual(a.contract, old.contract);
assert.deepEqual(a.rfContract, old.rfContract);
assert.ok(a.increments.every((i) => i.status === "implemented"));
assert.equal(
  a.nativeSource.manifestSha256,
  await hash("src/integrations/telemed/native-source.json"),
);
assert.equal(
  s.baseManifestSha256,
  await hash("src/integrations/telemed/source.json"),
);
assert.equal(Object.keys(s.files).length, 15);
assert.equal(s.expectedExports.length, 63);
assert.equal(s.knownArtifacts.length, 2);
assert.equal(new Set(s.knownArtifacts.map((a) => a.sha256)).size, 1);
assert.deepEqual(contract.expectedExports, s.expectedExports);
assert.deepEqual(
  contract.knownArtifacts,
  s.knownArtifacts.map(({ id, sha256, bytes }) => ({ id, sha256, bytes })),
);
const c = a.nativeContract;
assert.equal(c.function, "inspectTelemedWrapper");
assert.equal(c.inspectionOnly, true);
assert.equal(c.libraryLoaded, false);
assert.equal(c.nativeDeviceAccess, false);
assert.equal(c.liveBackendImplemented, false);
assert.equal(c.runtimeVersionGetter, false);
assert.equal(c.acquisitionClockAvailable, false);
assert.equal(c.implicitScanStart, "mixer_control_function");
assert.equal(c.findings.length, 6);
assert.equal(c.maxFileBytes, 67108864);
assert.equal(c.maxFunctions, 4096);
assert.equal(c.maxAsciiBytes, 256);
const v = a.nativeValidation;
assert.equal(v.focusedTests, 9);
assert.equal(v.skipped, 0);
assert.equal(v.strictHints, true);
assert.equal(v.reference.sourceFilesHashChecked, 15);
assert.equal(v.reference.independentStdlibPeReader, true);
assert.equal(v.reference.namedExports, 63);
assert.equal(v.reference.uniqueDllSnapshots, 1);
assert.equal(v.reference.libraryLoaded, false);
assert.equal(v.isolatedInstall.offlineTarballInstall, "passed");
assert.deepEqual(v.isolatedInstall.installedPackages, [
  "health-codec",
  "health-codec-node",
]);
assert.equal(v.isolatedInstall.optionalBackendsInstalled, false);
assert.equal(v.physicalHardware, false);
assert.deepEqual(b.telemed_work, a);
for (const name of [
  "device-coverage-inventory",
  "device-api-progress",
  "health-codec-typed-unified-progress",
])
  assert.deepEqual(
    (await read("docs/" + name + ".json", root)).telemed_work,
    a,
  );
const candidate = b.ultrasound_candidate_audit.candidates.find(
  (c) => c.id === "telemed",
);
assert.equal(candidate.completed_steps, 3);
assert.equal(candidate.implemented, false);
assert.equal(candidate.implementation_status, "partial_gated");
assert.equal(candidate.selected_baseline_complete, true);
const t = b.priority_plan.priorities
  .find((p) => p.number === 9)
  .targets.find((t) => t.id === "ultrasound-exporters");
assert.ok(
  b.ultrasound_candidate_audit.candidates.some(
    (c) => c.id === t.active_candidate,
  ),
);
assert.equal(b[t.work_ref]?.candidate, t.active_candidate);
assertPriorityReached(b.priority_plan, 9);
assert.ok(
  m.routes.some((r) =>
    r.entrypoints.includes("health-codec-node/telemed-inspect"),
  ),
);
assert.ok(npkg.exports["./telemed-inspect"]);
assert.deepEqual(pkg.dependencies ?? {}, {});
assert.deepEqual(pkg.optionalDependencies ?? {}, {});
for (const p of a.implementationRefs) await stat(new URL(p, root));
console.log(
  JSON.stringify({
    priority: 9,
    candidate: "telemed",
    selectedRecordingInspectionAudit: "3/3",
    liveNativeAccess: false,
    inspectorFocusedTests: 9,
    exports: 63,
    libraryLoaded: false,
    activeCandidate: t.active_candidate,
  }),
);
