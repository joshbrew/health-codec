import assert from "node:assert/strict";
import { assertPriorityReached } from "./assert-priority-reached.mjs";
import { readFile, stat } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { encodeNirsitByteMarker } from "../dist/local/obelab.js";
const root = new URL("../", import.meta.url),
  workspace = new URL("../../", root);
const read = async (base, path) =>
  JSON.parse(await readFile(new URL(path, base), "utf8"));
const a = await read(root, "evidence/audits/obelab-final-audit.json"),
  previous = await read(root, "evidence/audits/obelab-step2-audit.json");
assert.equal(a.completedSteps, 3);
assert.equal(a.totalSteps, 3);
assert.equal(a.status, "partial_gated");
assert.deepEqual(a.sources.slice(0, 5), previous.sources);
assert.equal(a.sources.length, 6);
assert.deepEqual(
  a.historicalEvidence.step2InstalledPackageProof,
  previous.installedPackageProof,
);
assert.equal(
  a.validation.currentCoreChecks +
    a.validation.currentNodeChecks +
    a.validation.resourceProofs +
    a.validation.offlineTarballChecks,
  36,
);
assert.equal(a.validation.totalFocusedChecksThisIncrement, 36);
for (const key of [
  "physicalHardware",
  "actualBrowserEngine",
  "vendorRecording",
])
  assert.equal(a.validation[key], false);
const proof = a.installedPackageProof;
assert.equal(proof.offlineTarballInstall, "passed");
assert.deepEqual(proof.installedPackages, [
  "health-codec",
  "health-codec-node",
]);
assert.equal(proof.optionalBackendsInstalled, false);
assert.equal(proof.workspaceLinks, false);
assert.equal(proof.proof.byteMarkerWithoutBackend, true);
assert.equal(proof.proof.nativeBackendLoaded, false);
assert.deepEqual([...encodeNirsitByteMarker(255)], [255]);
assert.throws(() => encodeNirsitByteMarker(0), RangeError);
const r = a.resourceProof;
assert.equal(r.controlledBackend.readinessWaveformReads, 0);
assert.equal(r.controlledBackend.postEofIdleReads, 0);
assert.equal(r.controlledBackend.waveformReads, 3);
assert.equal(r.controlledBackend.backendCloses, 1);
assert.deepEqual(r.actualHdf5Worker.rangeBlocks, [64, 64, 33]);
assert.equal(r.actualHdf5Worker.maxReturnedSampleBytes, 512);
assert.equal(r.actualHdf5Worker.otherSubjectDenied, true);
assert.equal(r.actualHdf5Worker.readOnlyHashUnchanged, true);
assert.equal(r.actualHdf5Worker.closed, true);
assert.equal(r.denseThroughputOrTotalRamClaim, false);
assert.equal(r.vendorRecording, false);
assert.ok(r.actualHdf5Worker.eventLoopHeartbeats > 0);
assert.equal(a.followups.length, 6);
for (const f of a.followups) {
  assert.equal(f.status, "access_gated");
  assert.ok(f.next_requirement);
}
for (const p of a.implementationRefs)
  assert.ok((await stat(new URL(p, workspace))).isFile(), p);
const pkg = await read(root, "package.json");
for (const p of ["docs/optical/OBELAB-AUDIT.md", "evidence/audits/obelab-final-audit.json"])
  assert.ok(pkg.files.includes(p));
let hashed = 0;
if (process.argv.includes("--sources")) {
  const folder = process.argv[process.argv.indexOf("--sources") + 1];
  assert.ok(folder);
  for (const s of a.sources) {
    assert.ok(!s.file.includes(".."));
    const b = await readFile(resolve(folder, s.file));
    assert.equal(b.length, s.bytes);
    assert.equal(createHash("sha256").update(b).digest("hex"), s.sha256);
    assert.equal(s.executed, false);
    assert.equal(s.packaged, false);
    hashed++;
  }
}
let mirrors = 0;
if (process.argv.includes("--work-state")) {
  const paths = [
    "health-codec-integration-backlog",
    "device-coverage-inventory",
    "device-api-progress",
    "health-codec-typed-unified-progress",
  ];
  const docs = await Promise.all(
      paths.map((p) => read(workspace, "docs/" + p + ".json")),
    ),
    w = docs[0].obelab_direct_work;
  for (const d of docs) {
    assert.deepEqual(d.obelab_direct_work, w);
    assert.deepEqual(d.hamamatsu_direct_work, docs[0].hamamatsu_direct_work);
  }
  assert.equal(w.completedSteps, 3);
  assert.equal(w.status, a.status);
  assert.deepEqual(w.validation, a.validation);
  assert.deepEqual(w.resourceProof, r);
  assert.deepEqual(w.installedPackageProof, proof);
  const plan = docs[0].priority_plan,
    p = plan.priorities.find((p) => p.number === 7),
    o = p.targets.find((t) => t.id === "obelab");
  assertPriorityReached(plan, 7);
  assert.equal(o.status, "partial_gated");
  assert.ok(o.increments.every((x) => x.status === "implemented"));
  for (const f of a.followups)
    assert.deepEqual(
      plan.access_followups.find((x) => x.id === f.id),
      f,
    );
  mirrors = docs.length;
}
console.log(
  JSON.stringify({
    selectedSteps: "3/3",
    status: a.status,
    focusedChecks: 36,
    hashedSources: hashed,
    workStateMirrors: mirrors,
    physicalHardware: false,
    vendorRecording: false,
  }),
);
